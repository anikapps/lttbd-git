-- LTT BD — production hardening (idempotent; run AFTER the earlier migrations on an existing project).
-- Brings an existing database to exactly the state described by supabase/schema.sql.

-- 1) Trip status values + single, final capacity ceiling of 200 (supersedes the 500 migration).
ALTER TABLE public.trips DROP CONSTRAINT IF EXISTS trips_status_check;
ALTER TABLE public.trips ADD CONSTRAINT trips_status_check
  CHECK (status IN ('upcoming', 'active', 'completed', 'cancelled', 'archived'));

ALTER TABLE public.trips DROP CONSTRAINT IF EXISTS trips_max_tourists_check;
ALTER TABLE public.trips DROP CONSTRAINT IF EXISTS trips_max_tourists_1_500_check;
UPDATE public.trips SET max_tourists = 200 WHERE max_tourists > 200;
ALTER TABLE public.trips ALTER COLUMN max_tourists SET DEFAULT 200;
ALTER TABLE public.trips ADD CONSTRAINT trips_max_tourists_check CHECK (max_tourists >= 1 AND max_tourists <= 200);
ALTER TABLE public.trips ADD COLUMN IF NOT EXISTS essentials JSONB NOT NULL DEFAULT '{}'::JSONB;
ALTER TABLE public.trips ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;
ALTER TABLE public.trips ALTER COLUMN organizer_contact SET DEFAULT '';

-- 2) Columns the application writes.
ALTER TABLE public.trip_members ADD COLUMN IF NOT EXISTS session_revoked BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.trip_members ADD COLUMN IF NOT EXISTS consent_updated_at TIMESTAMPTZ;
ALTER TABLE public.trip_members ALTER COLUMN sharing_enabled SET DEFAULT FALSE;
ALTER TABLE public.latest_locations ADD COLUMN IF NOT EXISTS location_source TEXT DEFAULT 'gps';
ALTER TABLE public.latest_locations ADD COLUMN IF NOT EXISTS permission_status TEXT DEFAULT 'granted';
ALTER TABLE public.announcements ALTER COLUMN trip_id DROP NOT NULL;
ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS target_member_id UUID;
ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS destinations JSONB NOT NULL DEFAULT '["essentials","notifications","chat"]'::JSONB;
ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;
ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ;

-- 3) Audit trail must outlive trips: drop the FK (it conflicted with the append-only trigger on trip delete).
ALTER TABLE public.audit_logs DROP CONSTRAINT IF EXISTS audit_logs_trip_id_fkey;

-- 4) Integrity + lookup indexes.
DELETE FROM public.passenger_roster a USING public.passenger_roster b
  WHERE a.trip_id = b.trip_id AND a.serial_no = b.serial_no AND a.ctid > b.ctid AND NOT a.is_claimed;
DO $$ BEGIN
  ALTER TABLE public.passenger_roster ADD CONSTRAINT passenger_roster_trip_serial_key UNIQUE (trip_id, serial_no);
EXCEPTION WHEN duplicate_table OR duplicate_object THEN NULL; END $$;
CREATE UNIQUE INDEX IF NOT EXISTS uq_trip_members_roster ON public.trip_members(roster_id) WHERE roster_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_passenger_roster_trip_id ON public.passenger_roster(trip_id);
CREATE INDEX IF NOT EXISTS idx_passenger_roster_passport_hash ON public.passenger_roster(trip_id, passport_hash);
CREATE INDEX IF NOT EXISTS idx_passenger_roster_contact_hash ON public.passenger_roster(trip_id, contact_hash);
CREATE INDEX IF NOT EXISTS idx_assistance_messages_request ON public.assistance_messages(request_id, created_at);
CREATE INDEX IF NOT EXISTS idx_headcount_responses_session ON public.headcount_responses(session_id);
CREATE INDEX IF NOT EXISTS idx_announcements_trip ON public.announcements(trip_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_trip_created ON public.audit_logs(trip_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_organizer_assignments_email ON public.organizer_assignments(lower(admin_email));

-- 5) Capacity guard (200) replacing the earlier 500-based triggers.
CREATE OR REPLACE FUNCTION public.enforce_trip_passenger_capacity()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE trip_capacity INTEGER; current_count INTEGER;
BEGIN
  SELECT max_tourists INTO trip_capacity FROM public.trips WHERE id = NEW.trip_id FOR UPDATE;
  IF trip_capacity IS NULL THEN RAISE EXCEPTION 'Trip not found for passenger record'; END IF;
  IF TG_TABLE_NAME = 'passenger_roster' THEN
    SELECT COUNT(*) INTO current_count FROM public.passenger_roster WHERE trip_id = NEW.trip_id;
  ELSE
    SELECT COUNT(*) INTO current_count FROM public.trip_members WHERE trip_id = NEW.trip_id;
  END IF;
  IF current_count >= LEAST(trip_capacity, 200) THEN
    RAISE EXCEPTION 'Trip passenger capacity of % has been reached', LEAST(trip_capacity, 200) USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS passenger_roster_capacity_guard ON public.passenger_roster;
CREATE TRIGGER passenger_roster_capacity_guard BEFORE INSERT ON public.passenger_roster FOR EACH ROW EXECUTE FUNCTION public.enforce_trip_passenger_capacity();
DROP TRIGGER IF EXISTS trip_members_capacity_guard ON public.trip_members;
CREATE TRIGGER trip_members_capacity_guard BEFORE INSERT ON public.trip_members FOR EACH ROW EXECUTE FUNCTION public.enforce_trip_passenger_capacity();

-- 6) Location retention helper (schedule with pg_cron if available).
CREATE OR REPLACE FUNCTION public.purge_expired_location_history()
RETURNS INTEGER LANGUAGE plpgsql AS $$
DECLARE removed INTEGER;
BEGIN
  DELETE FROM public.location_history h USING public.trips t
  WHERE h.trip_id = t.id AND h.captured_at < NOW() - make_interval(days => GREATEST(t.retention_days, 1));
  GET DIAGNOSTICS removed = ROW_COUNT;
  RETURN removed;
END; $$;

-- 7) Lock the public API surface: server-only access via the service role.
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM anon, authenticated;
GRANT USAGE ON SCHEMA public TO service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;
