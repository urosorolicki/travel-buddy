-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─── PROFILES ────────────────────────────────────────────────────────────────
CREATE TABLE profiles (
  id                       UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  name                     TEXT NOT NULL DEFAULT '',
  age                      INTEGER,
  gender                   TEXT CHECK (gender IN ('female', 'male', 'nonbinary')),
  nationality              TEXT DEFAULT '',
  photo_url                TEXT,
  bio                      TEXT DEFAULT '',
  styles                   TEXT[] DEFAULT '{}',
  languages                TEXT[] DEFAULT '{}',
  destination_neighborhood TEXT DEFAULT '',
  destination_city         TEXT DEFAULT '',
  destination_country      TEXT DEFAULT '',
  date_start               DATE,
  date_end                 DATE,
  verified                 BOOLEAN DEFAULT FALSE,
  female_only              BOOLEAN DEFAULT FALSE,
  onboarding_complete      BOOLEAN DEFAULT FALSE,
  push_token               TEXT,
  created_at               TIMESTAMPTZ DEFAULT NOW(),
  updated_at               TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select" ON profiles FOR SELECT USING (true);
CREATE POLICY "profiles_insert" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update" ON profiles FOR UPDATE USING (auth.uid() = id);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO profiles (id) VALUES (NEW.id);
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ─── SWIPES ──────────────────────────────────────────────────────────────────
CREATE TABLE swipes (
  id         UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  swiper_id  UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  swiped_id  UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  direction  TEXT CHECK (direction IN ('left', 'right', 'super')) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(swiper_id, swiped_id)
);

ALTER TABLE swipes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "swipes_insert" ON swipes FOR INSERT WITH CHECK (auth.uid() = swiper_id);
CREATE POLICY "swipes_select" ON swipes FOR SELECT USING (auth.uid() = swiper_id);

-- ─── MATCHES ─────────────────────────────────────────────────────────────────
CREATE TABLE matches (
  id         UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user1_id   UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  user2_id   UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user1_id, user2_id)
);

ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "matches_select" ON matches FOR SELECT
  USING (auth.uid() = user1_id OR auth.uid() = user2_id);
CREATE POLICY "matches_insert" ON matches FOR INSERT WITH CHECK (
  auth.uid() = user1_id OR auth.uid() = user2_id
);

-- Auto-create match when mutual right swipe
CREATE OR REPLACE FUNCTION handle_mutual_match()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  IF NEW.direction IN ('right', 'super') THEN
    IF EXISTS (
      SELECT 1 FROM swipes
      WHERE swiper_id = NEW.swiped_id
        AND swiped_id = NEW.swiper_id
        AND direction IN ('right', 'super')
    ) THEN
      INSERT INTO matches (user1_id, user2_id)
      VALUES (LEAST(NEW.swiper_id, NEW.swiped_id), GREATEST(NEW.swiper_id, NEW.swiped_id))
      ON CONFLICT DO NOTHING;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_swipe_inserted
  AFTER INSERT ON swipes
  FOR EACH ROW EXECUTE FUNCTION handle_mutual_match();

-- ─── MESSAGES ────────────────────────────────────────────────────────────────
CREATE TABLE messages (
  id         UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  match_id   UUID REFERENCES matches(id) ON DELETE CASCADE NOT NULL,
  sender_id  UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  text       TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "messages_select" ON messages FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM matches
    WHERE matches.id = messages.match_id
      AND (matches.user1_id = auth.uid() OR matches.user2_id = auth.uid())
  )
);
CREATE POLICY "messages_insert" ON messages FOR INSERT WITH CHECK (
  auth.uid() = sender_id AND
  EXISTS (
    SELECT 1 FROM matches
    WHERE matches.id = messages.match_id
      AND (matches.user1_id = auth.uid() OR matches.user2_id = auth.uid())
  )
);

-- Enable realtime for messages and matches
ALTER PUBLICATION supabase_realtime ADD TABLE messages;
ALTER PUBLICATION supabase_realtime ADD TABLE matches;

-- ─── STORAGE ─────────────────────────────────────────────────────────────────
INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true)
ON CONFLICT DO NOTHING;

CREATE POLICY "avatars_select" ON storage.objects FOR SELECT USING (bucket_id = 'avatars');
CREATE POLICY "avatars_insert" ON storage.objects FOR INSERT WITH CHECK (
  bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]
);
CREATE POLICY "avatars_update" ON storage.objects FOR UPDATE USING (
  bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]
);
