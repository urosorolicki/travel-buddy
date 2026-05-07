-- ─── PUSH NOTIFICATION TRIGGERS ──────────────────────────────────────────────
-- These require pg_net extension and the send-push Edge Function to be deployed.
-- Enable pg_net in Supabase Dashboard → Database → Extensions before running this.

-- Trigger: notify recipient when a new message is inserted
CREATE OR REPLACE FUNCTION notify_new_message()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_recipient_id UUID;
  v_sender_name  TEXT;
BEGIN
  -- Find the other user in this match
  SELECT
    CASE WHEN user1_id = NEW.sender_id THEN user2_id ELSE user1_id END
  INTO v_recipient_id
  FROM matches WHERE id = NEW.match_id;

  -- Get sender's name
  SELECT name INTO v_sender_name FROM profiles WHERE id = NEW.sender_id;

  -- Fire the Edge Function asynchronously via pg_net
  PERFORM net.http_post(
    url     := current_setting('app.edge_function_url') || '/send-push',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.service_role_key')
    ),
    body    := jsonb_build_object(
      'type',        'message',
      'recipientId', v_recipient_id,
      'title',       v_sender_name,
      'body',        left(NEW.text, 100)
    )
  );

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_message_inserted
  AFTER INSERT ON messages
  FOR EACH ROW EXECUTE FUNCTION notify_new_message();

-- Trigger: notify both users when a match is created
CREATE OR REPLACE FUNCTION notify_new_match()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_name1 TEXT;
  v_name2 TEXT;
BEGIN
  SELECT name INTO v_name1 FROM profiles WHERE id = NEW.user1_id;
  SELECT name INTO v_name2 FROM profiles WHERE id = NEW.user2_id;

  PERFORM net.http_post(
    url     := current_setting('app.edge_function_url') || '/send-push',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.service_role_key')
    ),
    body    := jsonb_build_object(
      'type',        'match',
      'recipientId', NEW.user1_id,
      'title',       'New match!',
      'body',        'You matched with ' || v_name2 || ' 🎉'
    )
  );

  PERFORM net.http_post(
    url     := current_setting('app.edge_function_url') || '/send-push',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.service_role_key')
    ),
    body    := jsonb_build_object(
      'type',        'match',
      'recipientId', NEW.user2_id,
      'title',       'New match!',
      'body',        'You matched with ' || v_name1 || ' 🎉'
    )
  );

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_match_inserted
  AFTER INSERT ON matches
  FOR EACH ROW EXECUTE FUNCTION notify_new_match();

-- Set the config vars (run this after deploying, replacing with your actual values):
-- ALTER DATABASE postgres SET app.edge_function_url = 'https://<project-ref>.supabase.co/functions/v1';
-- ALTER DATABASE postgres SET app.service_role_key = '<your-service-role-key>';
