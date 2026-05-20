-- ============================================================================
-- Module 8 — Publications
--
-- District magazines, newsletters, brochures and reports. Stored PDFs live
-- in the `publications` storage bucket; cover images in `publication-covers`.
-- Both buckets should be public-read so the public detail page can embed
-- them via <object> + <img> without signed URLs.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.publications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL
    CHECK (type IN ('magazine', 'newsletter', 'brochure', 'report', 'other')),
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  pdf_url text NOT NULL,
  cover_image_url text,
  description text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- updated_at trigger (set_updated_at was defined by earlier migrations).
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS publications_set_updated_at ON public.publications;
CREATE TRIGGER publications_set_updated_at
  BEFORE UPDATE ON public.publications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS publications_type_created_at_idx
  ON public.publications (type, created_at DESC);
