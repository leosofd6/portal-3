-- ============================================================================
-- Module 7 — District council schema.
--
-- Four related tables:
--   district_councils                  (one row per year cycle, e.g. 2024-25)
--     │
--     ├── council_member_categories    (e.g. "Top Officers", "Region Chairs")
--     ├── district_council_member_types  (e.g. "District President", "VP")
--     └── district_council_members     (the actual people on the council)
--
-- A member can optionally be linked to a user_profiles row via user_id — that
-- link is what isDistrictOfficer() in lib/auth/session.ts uses to grant
-- officer privileges to council members.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.district_councils (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  start_year smallint NOT NULL,
  end_year smallint NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_year >= start_year),
  CHECK (end_year - start_year <= 2)
);

CREATE INDEX IF NOT EXISTS district_councils_active_year_idx
  ON public.district_councils (is_active, start_year, end_year);

-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.council_member_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  council_id uuid NOT NULL REFERENCES public.district_councils(id) ON DELETE CASCADE,
  name text NOT NULL,
  slug text NOT NULL,
  display_order int NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (council_id, slug)
);

CREATE INDEX IF NOT EXISTS council_categories_order_idx
  ON public.council_member_categories (council_id, display_order);

-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.district_council_member_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  council_id uuid NOT NULL REFERENCES public.district_councils(id) ON DELETE CASCADE,
  type_name text NOT NULL,
  sort int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (council_id, type_name)
);

CREATE INDEX IF NOT EXISTS council_member_types_sort_idx
  ON public.district_council_member_types (council_id, sort);

-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.district_council_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  council_id uuid NOT NULL REFERENCES public.district_councils(id) ON DELETE CASCADE,
  category_id uuid REFERENCES public.council_member_categories(id) ON DELETE SET NULL,
  position_type_id uuid REFERENCES public.district_council_member_types(id) ON DELETE SET NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  name text NOT NULL,
  slug text NOT NULL,
  photo_url text,
  bio text,
  position_title text,
  email text,
  display_order int NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (council_id, slug)
);

CREATE INDEX IF NOT EXISTS council_members_active_idx
  ON public.district_council_members (council_id, is_active);
CREATE INDEX IF NOT EXISTS council_members_category_order_idx
  ON public.district_council_members (category_id, display_order);
CREATE INDEX IF NOT EXISTS council_members_user_idx
  ON public.district_council_members (user_id);

-- ----------------------------------------------------------------------------
-- updated_at triggers across all four tables. set_updated_at was created by
-- the announcements migration, but redefine here so this migration is
-- self-contained.
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS district_councils_set_updated_at ON public.district_councils;
CREATE TRIGGER district_councils_set_updated_at
  BEFORE UPDATE ON public.district_councils
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS council_categories_set_updated_at ON public.council_member_categories;
CREATE TRIGGER council_categories_set_updated_at
  BEFORE UPDATE ON public.council_member_categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS council_member_types_set_updated_at ON public.district_council_member_types;
CREATE TRIGGER council_member_types_set_updated_at
  BEFORE UPDATE ON public.district_council_member_types
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS council_members_set_updated_at ON public.district_council_members;
CREATE TRIGGER council_members_set_updated_at
  BEFORE UPDATE ON public.district_council_members
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Helper: only one council can be active for a given calendar year.
-- The application enforces this on writes; this trigger is belt-and-braces
-- so out-of-band updates can't break the invariant.
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.ensure_no_overlapping_active_council()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_overlap_count int;
BEGIN
  IF NEW.is_active = false THEN
    RETURN NEW;
  END IF;

  SELECT COUNT(*) INTO v_overlap_count
    FROM public.district_councils
    WHERE id <> NEW.id
      AND is_active = true
      AND start_year <= NEW.end_year
      AND end_year >= NEW.start_year;

  IF v_overlap_count > 0 THEN
    RAISE EXCEPTION
      'Another active council overlaps the year range %–%. Archive it first.',
      NEW.start_year, NEW.end_year
      USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS council_no_overlap ON public.district_councils;
CREATE TRIGGER council_no_overlap
  BEFORE INSERT OR UPDATE ON public.district_councils
  FOR EACH ROW EXECUTE FUNCTION public.ensure_no_overlapping_active_council();
