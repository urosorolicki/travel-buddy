-- Add notification preferences column to profiles
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS notification_prefs JSONB
    NOT NULL DEFAULT '{"matches": true, "messages": true}'::jsonb;
