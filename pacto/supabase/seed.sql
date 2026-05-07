-- Demo seed: creates fake auth users + profiles for testing
-- Run in Supabase SQL Editor (runs as postgres, bypasses RLS)
-- After running, set your profile destination to one of these cities to see them in discovery:
--   Lisbon, Barcelona, Bali, Tokyo, New York

DO $$
DECLARE
  u1 UUID := '00000000-0000-0000-0000-000000000001';
  u2 UUID := '00000000-0000-0000-0000-000000000002';
  u3 UUID := '00000000-0000-0000-0000-000000000003';
  u4 UUID := '00000000-0000-0000-0000-000000000004';
  u5 UUID := '00000000-0000-0000-0000-000000000005';
  u6 UUID := '00000000-0000-0000-0000-000000000006';
BEGIN

-- ── Insert fake auth users ──────────────────────────────────────────────────
INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data, aud, role)
VALUES
  (u1, 'demo1@pacto.test', crypt('demo1234', gen_salt('bf')), NOW(), NOW(), NOW(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, 'authenticated', 'authenticated'),
  (u2, 'demo2@pacto.test', crypt('demo1234', gen_salt('bf')), NOW(), NOW(), NOW(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, 'authenticated', 'authenticated'),
  (u3, 'demo3@pacto.test', crypt('demo1234', gen_salt('bf')), NOW(), NOW(), NOW(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, 'authenticated', 'authenticated'),
  (u4, 'demo4@pacto.test', crypt('demo1234', gen_salt('bf')), NOW(), NOW(), NOW(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, 'authenticated', 'authenticated'),
  (u5, 'demo5@pacto.test', crypt('demo1234', gen_salt('bf')), NOW(), NOW(), NOW(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, 'authenticated', 'authenticated'),
  (u6, 'demo6@pacto.test', crypt('demo1234', gen_salt('bf')), NOW(), NOW(), NOW(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, 'authenticated', 'authenticated')
ON CONFLICT (id) DO NOTHING;

-- ── Upsert profiles ─────────────────────────────────────────────────────────
INSERT INTO profiles (id, name, age, gender, bio, styles, languages, destination_city, destination_country, date_start, date_end, photo_url, onboarding_complete)
VALUES
  (u1, 'Sofia', 26, 'female',
   'Photographer and coffee addict. Always looking for hidden gems and local spots.',
   ARRAY['Culture','Foodie','Photography'], ARRAY['English','Portuguese'],
   'Lisbon', 'Portugal', '2026-06-01', '2026-06-20',
   'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&q=80',
   true),

  (u2, 'Marco', 29, 'male',
   'Freelance designer, slow traveler. I like markets, museums and good wine.',
   ARRAY['Culture','Luxury','Wellness'], ARRAY['English','Spanish','Italian'],
   'Lisbon', 'Portugal', '2026-06-05', '2026-06-25',
   'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400&q=80',
   true),

  (u3, 'Yuki', 24, 'female',
   'Solo traveler on year 3. Obsessed with street food and sunrise hikes.',
   ARRAY['Adventure','Nature','Budget'], ARRAY['English','Japanese'],
   'Barcelona', 'Spain', '2026-07-01', '2026-07-15',
   'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=400&q=80',
   true),

  (u4, 'Liam', 31, 'male',
   'Remote worker. Looking for someone to explore with between calls.',
   ARRAY['Foodie','Party','Budget'], ARRAY['English'],
   'Barcelona', 'Spain', '2026-07-03', '2026-07-20',
   'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&q=80',
   true),

  (u5, 'Anya', 27, 'female',
   'Yoga teacher and beach lover. Bali is my second home.',
   ARRAY['Wellness','Nature','Luxury'], ARRAY['English','Russian'],
   'Bali', 'Indonesia', '2026-08-01', '2026-08-30',
   'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=400&q=80',
   true),

  (u6, 'Jake', 28, 'male',
   'Surfer and startup guy. Work hard, travel harder.',
   ARRAY['Adventure','Party','Nature'], ARRAY['English'],
   'Bali', 'Indonesia', '2026-08-05', '2026-08-25',
   'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80',
   true)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name, age = EXCLUDED.age, gender = EXCLUDED.gender,
  bio = EXCLUDED.bio, styles = EXCLUDED.styles, languages = EXCLUDED.languages,
  destination_city = EXCLUDED.destination_city, destination_country = EXCLUDED.destination_country,
  date_start = EXCLUDED.date_start, date_end = EXCLUDED.date_end,
  photo_url = EXCLUDED.photo_url, onboarding_complete = EXCLUDED.onboarding_complete;

END $$;
