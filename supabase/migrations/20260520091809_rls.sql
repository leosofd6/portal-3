-- ============================================================================
-- Module 11 — Row-Level Security
--
-- READ THIS FIRST.
--
-- The application's server actions use the service-role Supabase client, which
-- BYPASSES RLS entirely. RLS exists here as defence-in-depth for:
--   1. Anyone querying the database with the anon / publishable key directly
--      (e.g. a future Supabase SDK call from the browser, or someone poking
--      around the REST API).
--   2. Any code path we forget to lock down at the application layer.
--
-- Enabling these policies should NOT break the current app because the
-- service-role client bypasses them. But please review each section before
-- applying — your real schema may have columns these policies don't cover.
--
-- Apply via `supabase db push` (after review) or paste into the SQL editor.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Helpers used by multiple policies. SECURITY DEFINER so they can hit the
-- right tables regardless of who's asking.
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.rls_is_district_officer()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_is_admin boolean;
  v_council_member_count int;
  v_year int := extract(year from now())::int;
BEGIN
  IF v_uid IS NULL THEN
    RETURN false;
  END IF;

  SELECT is_admin INTO v_is_admin
    FROM public.user_profiles
    WHERE id = v_uid;
  IF v_is_admin THEN
    RETURN true;
  END IF;

  -- district_councils has no is_active column; the start_year/end_year
  -- window is what defines "currently in office".
  SELECT COUNT(*) INTO v_council_member_count
    FROM public.district_council_members m
    JOIN public.district_councils c ON c.id = m.council_id
    WHERE m.user_id = v_uid
      AND m.is_active = true
      AND c.start_year <= v_year
      AND c.end_year >= v_year;

  RETURN v_council_member_count > 0;
END;
$$;

-- Drop any policies that depend on the helper before dropping the helper,
-- so DROP FUNCTION doesn't fail with "other objects depend on it". CREATE
-- OR REPLACE can't change argument types either, so we drop both possible
-- signatures defensively.
DROP POLICY IF EXISTS user_profiles_select_club ON public.user_profiles;
DROP POLICY IF EXISTS registrations_select_club_officer ON public.event_registrations;
DROP POLICY IF EXISTS payments_select_club_officer ON public.payment_transactions;

DROP FUNCTION IF EXISTS public.rls_is_club_officer_of(uuid);
DROP FUNCTION IF EXISTS public.rls_is_club_officer_of(bigint);

CREATE FUNCTION public.rls_is_club_officer_of(p_club_id bigint)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
      FROM public.club_executives
      WHERE user_id = auth.uid()
        AND club_id = p_club_id
  );
$$;

-- ----------------------------------------------------------------------------
-- user_profiles
-- ----------------------------------------------------------------------------
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS user_profiles_select_own ON public.user_profiles;
CREATE POLICY user_profiles_select_own ON public.user_profiles
  FOR SELECT
  USING (id = auth.uid());

DROP POLICY IF EXISTS user_profiles_select_district ON public.user_profiles;
CREATE POLICY user_profiles_select_district ON public.user_profiles
  FOR SELECT
  USING (public.rls_is_district_officer());

DROP POLICY IF EXISTS user_profiles_select_club ON public.user_profiles;
CREATE POLICY user_profiles_select_club ON public.user_profiles
  FOR SELECT
  USING (
    club_id IS NOT NULL
    AND public.rls_is_club_officer_of(club_id)
  );

DROP POLICY IF EXISTS user_profiles_update_own ON public.user_profiles;
CREATE POLICY user_profiles_update_own ON public.user_profiles
  FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS user_profiles_update_district ON public.user_profiles;
CREATE POLICY user_profiles_update_district ON public.user_profiles
  FOR UPDATE
  USING (public.rls_is_district_officer())
  WITH CHECK (public.rls_is_district_officer());

-- ----------------------------------------------------------------------------
-- club_profiles
-- ----------------------------------------------------------------------------
ALTER TABLE public.club_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS club_profiles_select_public ON public.club_profiles;
CREATE POLICY club_profiles_select_public ON public.club_profiles
  FOR SELECT
  USING (is_active = true);

DROP POLICY IF EXISTS club_profiles_all_district ON public.club_profiles;
CREATE POLICY club_profiles_all_district ON public.club_profiles
  FOR ALL
  USING (public.rls_is_district_officer())
  WITH CHECK (public.rls_is_district_officer());

-- ----------------------------------------------------------------------------
-- club_executives
-- ----------------------------------------------------------------------------
ALTER TABLE public.club_executives ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS club_executives_select_public ON public.club_executives;
CREATE POLICY club_executives_select_public ON public.club_executives
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.club_profiles cp
        WHERE cp.id = club_executives.club_id
          AND cp.is_active = true
    )
  );

DROP POLICY IF EXISTS club_executives_all_district ON public.club_executives;
CREATE POLICY club_executives_all_district ON public.club_executives
  FOR ALL
  USING (public.rls_is_district_officer())
  WITH CHECK (public.rls_is_district_officer());

-- ----------------------------------------------------------------------------
-- district_events
-- ----------------------------------------------------------------------------
ALTER TABLE public.district_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS district_events_select_public ON public.district_events;
CREATE POLICY district_events_select_public ON public.district_events
  FOR SELECT
  USING (web_publish = true AND status IN ('published', 'closed'));

DROP POLICY IF EXISTS district_events_select_officers ON public.district_events;
CREATE POLICY district_events_select_officers ON public.district_events
  FOR SELECT
  USING (
    public.rls_is_district_officer()
    OR EXISTS (SELECT 1 FROM public.club_executives WHERE user_id = auth.uid())
  );

DROP POLICY IF EXISTS district_events_all_district ON public.district_events;
CREATE POLICY district_events_all_district ON public.district_events
  FOR ALL
  USING (public.rls_is_district_officer())
  WITH CHECK (public.rls_is_district_officer());

-- ----------------------------------------------------------------------------
-- event_registration_forms
-- ----------------------------------------------------------------------------
ALTER TABLE public.event_registration_forms ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS forms_select_public ON public.event_registration_forms;
CREATE POLICY forms_select_public ON public.event_registration_forms
  FOR SELECT
  USING (
    is_active = true
    AND EXISTS (
      SELECT 1 FROM public.district_events e
        WHERE e.id = event_registration_forms.event_id
          AND e.web_publish = true
          AND e.status IN ('published', 'closed')
    )
  );

DROP POLICY IF EXISTS forms_all_district ON public.event_registration_forms;
CREATE POLICY forms_all_district ON public.event_registration_forms
  FOR ALL
  USING (public.rls_is_district_officer())
  WITH CHECK (public.rls_is_district_officer());

-- ----------------------------------------------------------------------------
-- event_registrations — sensitive, lock down hard.
-- ----------------------------------------------------------------------------
ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS registrations_select_own ON public.event_registrations;
CREATE POLICY registrations_select_own ON public.event_registrations
  FOR SELECT
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS registrations_select_club_officer ON public.event_registrations;
CREATE POLICY registrations_select_club_officer ON public.event_registrations
  FOR SELECT
  USING (
    club_id IS NOT NULL
    AND public.rls_is_club_officer_of(club_id)
  );

DROP POLICY IF EXISTS registrations_select_district ON public.event_registrations;
CREATE POLICY registrations_select_district ON public.event_registrations
  FOR SELECT
  USING (public.rls_is_district_officer());

-- No INSERT / UPDATE / DELETE policies — server actions use the service-role
-- client to mutate these rows.

-- ----------------------------------------------------------------------------
-- payment_transactions — even more sensitive.
-- ----------------------------------------------------------------------------
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS payments_select_club_officer ON public.payment_transactions;
CREATE POLICY payments_select_club_officer ON public.payment_transactions
  FOR SELECT
  USING (
    club_id IS NOT NULL
    AND public.rls_is_club_officer_of(club_id)
  );

DROP POLICY IF EXISTS payments_select_district ON public.payment_transactions;
CREATE POLICY payments_select_district ON public.payment_transactions
  FOR SELECT
  USING (public.rls_is_district_officer());

-- No write policies. submit/verify/reject go through service-role RPCs.

-- ----------------------------------------------------------------------------
-- announcements
-- ----------------------------------------------------------------------------
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS announcements_select_public ON public.announcements;
CREATE POLICY announcements_select_public ON public.announcements
  FOR SELECT
  USING (status = 'published');

DROP POLICY IF EXISTS announcements_all_district ON public.announcements;
CREATE POLICY announcements_all_district ON public.announcements
  FOR ALL
  USING (public.rls_is_district_officer())
  WITH CHECK (public.rls_is_district_officer());

-- ----------------------------------------------------------------------------
-- publications
-- ----------------------------------------------------------------------------
ALTER TABLE public.publications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS publications_select_public ON public.publications;
CREATE POLICY publications_select_public ON public.publications
  FOR SELECT
  USING (true);  -- All publications are public once they exist.

DROP POLICY IF EXISTS publications_all_district ON public.publications;
CREATE POLICY publications_all_district ON public.publications
  FOR ALL
  USING (public.rls_is_district_officer())
  WITH CHECK (public.rls_is_district_officer());

-- ----------------------------------------------------------------------------
-- district_councils + categories + position_types + members
-- ----------------------------------------------------------------------------
ALTER TABLE public.district_councils ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS councils_select_public ON public.district_councils;
CREATE POLICY councils_select_public ON public.district_councils
  FOR SELECT USING (
    start_year <= extract(year from now())::int
    AND end_year >= extract(year from now())::int
  );
DROP POLICY IF EXISTS councils_all_district ON public.district_councils;
CREATE POLICY councils_all_district ON public.district_councils
  FOR ALL
  USING (public.rls_is_district_officer())
  WITH CHECK (public.rls_is_district_officer());

ALTER TABLE public.council_member_categories ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS categories_select_public ON public.council_member_categories;
CREATE POLICY categories_select_public ON public.council_member_categories
  FOR SELECT
  USING (
    is_active = true
    AND EXISTS (
      SELECT 1 FROM public.district_councils c
        WHERE c.id = council_member_categories.council_id
          AND c.start_year <= extract(year from now())::int
          AND c.end_year >= extract(year from now())::int
    )
  );
DROP POLICY IF EXISTS categories_all_district ON public.council_member_categories;
CREATE POLICY categories_all_district ON public.council_member_categories
  FOR ALL
  USING (public.rls_is_district_officer())
  WITH CHECK (public.rls_is_district_officer());

ALTER TABLE public.district_council_member_types ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS position_types_select_public ON public.district_council_member_types;
CREATE POLICY position_types_select_public ON public.district_council_member_types
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.district_councils c
        WHERE c.id = district_council_member_types.council_id
          AND c.start_year <= extract(year from now())::int
          AND c.end_year >= extract(year from now())::int
    )
  );
DROP POLICY IF EXISTS position_types_all_district ON public.district_council_member_types;
CREATE POLICY position_types_all_district ON public.district_council_member_types
  FOR ALL
  USING (public.rls_is_district_officer())
  WITH CHECK (public.rls_is_district_officer());

ALTER TABLE public.district_council_members ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS council_members_select_public ON public.district_council_members;
CREATE POLICY council_members_select_public ON public.district_council_members
  FOR SELECT
  USING (
    is_active = true
    AND EXISTS (
      SELECT 1 FROM public.district_councils c
        WHERE c.id = district_council_members.council_id
          AND c.start_year <= extract(year from now())::int
          AND c.end_year >= extract(year from now())::int
    )
  );
DROP POLICY IF EXISTS council_members_all_district ON public.district_council_members;
CREATE POLICY council_members_all_district ON public.district_council_members
  FOR ALL
  USING (public.rls_is_district_officer())
  WITH CHECK (public.rls_is_district_officer());

-- ----------------------------------------------------------------------------
-- audit_log
-- ----------------------------------------------------------------------------
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS audit_select_district ON public.audit_log;
CREATE POLICY audit_select_district ON public.audit_log
  FOR SELECT
  USING (public.rls_is_district_officer());

-- Writes only via service role.
