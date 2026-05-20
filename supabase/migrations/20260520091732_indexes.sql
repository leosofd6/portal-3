-- ============================================================================
-- Module 11 — Consolidated indexes.
--
-- Earlier migrations added several indexes already (payment_transactions.*,
-- announcements, publications, district_council_*, etc). This one ships the
-- ones the scope explicitly calls out that weren't already covered.
--
-- All indexes use IF NOT EXISTS so this migration is safe to re-run.
-- ============================================================================

-- event_registrations.club_id was missing on the base table even though the
-- bulk-register RPC inserts into it. club_profiles.id is bigint, so this
-- matches. The DROP IF EXISTS guards against an earlier run that created
-- the column as uuid before we unified on bigint.
ALTER TABLE public.event_registrations DROP COLUMN IF EXISTS club_id;
ALTER TABLE public.event_registrations
  ADD COLUMN club_id bigint REFERENCES public.club_profiles(id);

-- event_registrations: the heaviest table once registrations start flowing.
CREATE INDEX IF NOT EXISTS event_registrations_event_id_idx
  ON public.event_registrations (event_id);
CREATE INDEX IF NOT EXISTS event_registrations_user_id_idx
  ON public.event_registrations (user_id);
CREATE INDEX IF NOT EXISTS event_registrations_payment_transaction_id_idx
  ON public.event_registrations (payment_transaction_id);
CREATE INDEX IF NOT EXISTS event_registrations_event_payment_status_idx
  ON public.event_registrations (event_id, payment_status);
CREATE INDEX IF NOT EXISTS event_registrations_club_event_idx
  ON public.event_registrations (club_id, event_id);

-- club_executives: the auth helpers query both columns frequently.
CREATE INDEX IF NOT EXISTS club_executives_user_id_idx
  ON public.club_executives (user_id);
CREATE INDEX IF NOT EXISTS club_executives_club_id_idx
  ON public.club_executives (club_id);

-- district_events: web_publish + event_date is the public list path.
CREATE INDEX IF NOT EXISTS district_events_status_event_date_idx
  ON public.district_events (status, event_date);
CREATE INDEX IF NOT EXISTS district_events_web_publish_event_date_idx
  ON public.district_events (web_publish, event_date);
