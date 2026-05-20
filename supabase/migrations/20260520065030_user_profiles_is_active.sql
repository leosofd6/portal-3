-- ============================================================================
-- Add is_active flag to user_profiles for soft-deletion of club members.
--
-- Module 3 (clubs & member registration) introduces a "Deactivate member"
-- action. The base schema didn't ship with is_active, so this migration adds
-- it. Existing rows are treated as active.
--
-- Review BEFORE applying:
--   1. Confirm no application code already uses a column named `is_active`
--      on user_profiles for some other meaning.
--   2. If you'd prefer NULL=active semantics, drop the `NOT NULL` and `DEFAULT`
--      below — the listing query already tolerates NULL.
--   3. Apply via `supabase db push` or the Supabase Studio SQL editor.
-- ============================================================================

ALTER TABLE public.user_profiles
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

-- Helpful index for the club members listing, which filters by club_id and
-- excludes deactivated rows by default.
CREATE INDEX IF NOT EXISTS user_profiles_club_active_idx
  ON public.user_profiles (club_id, is_active);
