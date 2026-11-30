-- ============================================================================
-- LTT BD V4 — 100% FREE REAL-TIME TELEGRAM ALERTS (Supabase pg_net)
-- ============================================================================
-- SETUP (2 MINUTES, $0/MONTH):
-- 1. Open Telegram, search @BotFather -> send /newbot -> copy the BOT TOKEN.
-- 2. Open your new bot in Telegram and tap START once (or add it to your team group).
-- 3. Search @userinfobot -> tap START -> copy your numeric Chat ID.
-- 4. Replace PASTE_BOT_TOKEN_HERE and PASTE_CHAT_ID_HERE below.
-- 5. Paste this entire file in Supabase -> SQL Editor -> New Query -> Run.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

CREATE OR REPLACE FUNCTION public.ltt_v4_escape_html(input_text TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT replace(replace(replace(COALESCE(input_text, ''), '&', '&amp;'), '<', '&lt;'), '>', '&gt;');
$$;

CREATE OR REPLACE FUNCTION public.ltt_v4_send_telegram(alert_html TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  bot_token TEXT := 'PASTE_BOT_TOKEN_HERE';
  chat_id   TEXT := 'PASTE_CHAT_ID_HERE';
BEGIN
  IF bot_token = 'PASTE_BOT_TOKEN_HERE' OR chat_id = 'PASTE_CHAT_ID_HERE' THEN
    RETURN;
  END IF;

  PERFORM net.http_post(
    url := 'https://api.telegram.org/bot' || bot_token || '/sendMessage',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := jsonb_build_object(
      'chat_id', chat_id,
      'text', alert_html,
      'parse_mode', 'HTML',
      'disable_web_page_preview', false
    )
  );
END;
$$;

-- 1) TRAVELLER JOINED TRIP
CREATE OR REPLACE FUNCTION public.trg_v4_tg_member_joined()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_trip_name TEXT;
  v_phone_digits TEXT;
  v_contact_line TEXT := '';
BEGIN
  SELECT name INTO v_trip_name FROM public.trips WHERE id = NEW.trip_id;
  v_phone_digits := regexp_replace(COALESCE(NEW.contact_info, ''), '[^0-9]', '', 'g');
  IF length(v_phone_digits) >= 7 THEN
    v_contact_line := E'\n📞 Phone: ' || public.ltt_v4_escape_html(NEW.contact_info) ||
      ' (<a href="https://wa.me/' || v_phone_digits || '">WhatsApp</a>)';
  END IF;

  PERFORM public.ltt_v4_send_telegram(
    '👋 <b>New Traveller Joined</b>' || E'\n' ||
    '🧳 <b>Trip:</b> ' || public.ltt_v4_escape_html(COALESCE(v_trip_name, 'LTT BD Trip')) || E'\n' ||
    '👤 <b>Name:</b> ' || public.ltt_v4_escape_html(NEW.display_name) || ' (<code>' || public.ltt_v4_escape_html(NEW.tourist_code) || '</code>)' || E'\n' ||
    '🚌 <b>Group:</b> ' || public.ltt_v4_escape_html(COALESCE(NEW.subgroup_name, 'Main Group')) ||
    v_contact_line
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tg_v4_member_joined ON public.trip_members;
CREATE TRIGGER tg_v4_member_joined
AFTER INSERT ON public.trip_members
FOR EACH ROW EXECUTE FUNCTION public.trg_v4_tg_member_joined();

-- 2) SOS ALERT CREATED (HIGH-PRIORITY WITH GOOGLE MAPS DIRECTIONS + WHATSAPP)
CREATE OR REPLACE FUNCTION public.trg_v4_tg_sos_created()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_trip_name TEXT;
  v_priority_badge TEXT;
  v_phone_digits TEXT;
  v_contact_line TEXT := '';
  v_map_line TEXT := '';
BEGIN
  SELECT name INTO v_trip_name FROM public.trips WHERE id = NEW.trip_id;
  v_priority_badge := CASE NEW.priority
    WHEN 'Critical' THEN '🔴 CRITICAL'
    WHEN 'High' THEN '🟠 HIGH'
    ELSE '🟡 NORMAL'
  END;

  v_phone_digits := regexp_replace(COALESCE(NEW.contact_details, ''), '[^0-9]', '', 'g');
  IF length(v_phone_digits) >= 7 THEN
    v_contact_line := E'\n📞 <b>Contact:</b> ' || public.ltt_v4_escape_html(NEW.contact_details) ||
      ' · <a href="https://wa.me/' || v_phone_digits || '">Message on WhatsApp</a>';
  END IF;

  IF NEW.latitude IS NOT NULL AND NEW.longitude IS NOT NULL THEN
    v_map_line := E'\n📍 <a href="https://www.google.com/maps/dir/?api=1&destination=' ||
      NEW.latitude::TEXT || ',' || NEW.longitude::TEXT ||
      '&travelmode=walking">Open Live Walking Directions on Google Maps</a>';
  END IF;

  PERFORM public.ltt_v4_send_telegram(
    '🚨 <b>SOS EMERGENCY ALERT</b> · ' || v_priority_badge || E'\n' ||
    '🧳 <b>Trip:</b> ' || public.ltt_v4_escape_html(COALESCE(v_trip_name, 'LTT BD Trip')) || E'\n' ||
    '👤 <b>Traveller:</b> ' || public.ltt_v4_escape_html(NEW.passenger_name) || ' (<code>' || public.ltt_v4_escape_html(NEW.tourist_code) || '</code>)' || E'\n' ||
    '🚌 <b>Group:</b> ' || public.ltt_v4_escape_html(COALESCE(NEW.subgroup_name, 'Main Group')) || E'\n' ||
    '⚠️ <b>Reason:</b> ' || public.ltt_v4_escape_html(NEW.category) || E'\n' ||
    '📝 <b>Note:</b> ' || public.ltt_v4_escape_html(COALESCE(NEW.description, 'Immediate assistance requested')) ||
    v_contact_line ||
    v_map_line
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tg_v4_sos_created ON public.assistance_requests;
CREATE TRIGGER tg_v4_sos_created
AFTER INSERT ON public.assistance_requests
FOR EACH ROW EXECUTE FUNCTION public.trg_v4_tg_sos_created();

-- 3) SOS STATUS CHANGED (ACKNOWLEDGED / RESPONDING / RESOLVED)
CREATE OR REPLACE FUNCTION public.trg_v4_tg_sos_updated()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_trip_name TEXT;
  v_icon TEXT;
  v_extra TEXT := '';
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    SELECT name INTO v_trip_name FROM public.trips WHERE id = NEW.trip_id;
    v_icon := CASE
      WHEN NEW.status IN ('Resolved', 'Closed') THEN '✅'
      WHEN NEW.status IN ('Acknowledged', 'Assigned', 'Responding') THEN '🟡'
      ELSE 'ℹ️'
    END;
    IF COALESCE(NEW.assigned_responder, '') <> '' THEN
      v_extra := v_extra || E'\n🛟 <b>Responder:</b> ' || public.ltt_v4_escape_html(NEW.assigned_responder);
    END IF;
    IF COALESCE(NEW.resolution_notes, '') <> '' THEN
      v_extra := v_extra || E'\n📝 <b>Notes:</b> ' || public.ltt_v4_escape_html(NEW.resolution_notes);
    END IF;

    PERFORM public.ltt_v4_send_telegram(
      v_icon || ' <b>SOS Status: ' || public.ltt_v4_escape_html(NEW.status) || '</b>' || E'\n' ||
      '🧳 <b>Trip:</b> ' || public.ltt_v4_escape_html(COALESCE(v_trip_name, 'LTT BD Trip')) || E'\n' ||
      '👤 <b>Traveller:</b> ' || public.ltt_v4_escape_html(NEW.passenger_name) || ' (<code>' || public.ltt_v4_escape_html(NEW.tourist_code) || '</code>)' ||
      v_extra
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tg_v4_sos_updated ON public.assistance_requests;
CREATE TRIGGER tg_v4_sos_updated
AFTER UPDATE ON public.assistance_requests
FOR EACH ROW EXECUTE FUNCTION public.trg_v4_tg_sos_updated();

-- 4) TOURIST CHAT MESSAGE
CREATE OR REPLACE FUNCTION public.trg_v4_tg_group_chat()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_trip_name TEXT;
BEGIN
  IF NEW.sender_role = 'tourist' THEN
    SELECT name INTO v_trip_name FROM public.trips WHERE id = NEW.trip_id;
    PERFORM public.ltt_v4_send_telegram(
      '💬 <b>New Group Chat Message</b>' || E'\n' ||
      '🧳 <b>Trip:</b> ' || public.ltt_v4_escape_html(COALESCE(v_trip_name, 'LTT BD Trip')) || E'\n' ||
      '👤 <b>' || public.ltt_v4_escape_html(NEW.sender_name) || '</b> (<code>' || public.ltt_v4_escape_html(NEW.sender_code) || '</code>): ' ||
      public.ltt_v4_escape_html(NEW.message)
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tg_v4_group_chat ON public.group_messages;
CREATE TRIGGER tg_v4_group_chat
AFTER INSERT ON public.group_messages
FOR EACH ROW EXECUTE FUNCTION public.trg_v4_tg_group_chat();

-- 5) ROLL-CALL "NEEDS HELP" ALERT
CREATE OR REPLACE FUNCTION public.trg_v4_tg_headcount_help()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_trip_name TEXT;
  v_hc_title TEXT;
  v_member_name TEXT;
  v_member_code TEXT;
  v_map_line TEXT := '';
BEGIN
  IF NEW.status = 'needs_help' THEN
    SELECT hs.title, t.name INTO v_hc_title, v_trip_name
    FROM public.headcount_sessions hs
    JOIN public.trips t ON t.id = hs.trip_id
    WHERE hs.id = NEW.session_id;

    SELECT display_name, tourist_code INTO v_member_name, v_member_code
    FROM public.trip_members WHERE id = NEW.member_id;

    IF NEW.latitude IS NOT NULL AND NEW.longitude IS NOT NULL THEN
      v_map_line := E'\n📍 <a href="https://www.google.com/maps?q=' || NEW.latitude::TEXT || ',' || NEW.longitude::TEXT || '">View Location</a>';
    END IF;

    PERFORM public.ltt_v4_send_telegram(
      '🙋 <b>Roll Call: Traveller Needs Help!</b>' || E'\n' ||
      '🧳 <b>Trip:</b> ' || public.ltt_v4_escape_html(COALESCE(v_trip_name, 'LTT BD Trip')) || E'\n' ||
      '📋 <b>Roll Call:</b> ' || public.ltt_v4_escape_html(COALESCE(v_hc_title, 'Headcount')) || E'\n' ||
      '👤 <b>Traveller:</b> ' || public.ltt_v4_escape_html(COALESCE(v_member_name, 'Guest')) || ' (<code>' || public.ltt_v4_escape_html(COALESCE(v_member_code, 'LTT')) || '</code>)' ||
      v_map_line
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tg_v4_headcount_help ON public.headcount_responses;
CREATE TRIGGER tg_v4_headcount_help
AFTER INSERT OR UPDATE ON public.headcount_responses
FOR EACH ROW EXECUTE FUNCTION public.trg_v4_tg_headcount_help();
