-- ============================================================================
-- Module 6 — Announcements
--
-- Stores district-wide announcements that appear on the public homepage
-- (status='published') and as a dismissible banner on the club dashboard.
--
-- The scope mentions content + status + created_at + created_by. We add a
-- title column so the admin list table is scannable.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text NOT NULL,
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'published', 'archived')),
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Bump updated_at on every UPDATE.
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS announcements_set_updated_at ON public.announcements;
CREATE TRIGGER announcements_set_updated_at
  BEFORE UPDATE ON public.announcements
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Index that backs the public listing query (status='published' ORDER BY created_at DESC).
CREATE INDEX IF NOT EXISTS announcements_status_created_at_idx
  ON public.announcements (status, created_at DESC);
