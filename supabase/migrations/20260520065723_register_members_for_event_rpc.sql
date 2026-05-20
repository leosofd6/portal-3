-- ============================================================================
-- Postgres function: register_members_for_event
--
-- Backs Module 4's bulk-registration server action. Wraps:
--   1. An advisory lock keyed on event_id so two officers can't race past the
--      capacity/per-club checks.
--   2. Idempotency: members already in event_registrations are silently skipped.
--   3. Capacity + max_per_club enforcement against the active form's settings.
--   4. The actual INSERT into event_registrations.
--
-- Returns the rows that were actually inserted so the calling code can enqueue
-- one confirmation email per insert.
--
-- Submissions argument shape (JSONB):
--   - For "shared mode": { "_shared": { ...answers } }
--   - For "per_member"  : { "<user_uuid>": { ...answers }, ... }
-- ============================================================================

-- Drop the prior uuid signature if it exists; CREATE OR REPLACE can't change
-- argument types.
DROP FUNCTION IF EXISTS public.register_members_for_event(
  uuid, uuid, uuid, uuid[], jsonb, boolean, uuid, text, text
);

CREATE OR REPLACE FUNCTION public.register_members_for_event(
  p_event_id uuid,
  p_club_id bigint,
  p_form_id uuid,
  p_member_ids uuid[],
  p_submissions jsonb,
  p_is_early_bird boolean,
  p_actor uuid,
  p_user_agent text,
  p_ip_address text
)
RETURNS TABLE (id uuid, user_id uuid)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_capacity int;
  v_max_per_club int;
  v_eligible uuid[];
  v_current_event_count int;
  v_current_club_count int;
  v_member uuid;
  v_submission jsonb;
  v_inserted uuid;
BEGIN
  -- 1. Acquire an advisory lock for this event for the duration of the txn.
  PERFORM pg_advisory_xact_lock(hashtext('event:' || p_event_id::text));

  -- 2. Confirm the form is active and belongs to the event; read settings.
  SELECT
    NULLIF(settings->>'capacity', '')::int,
    NULLIF(settings->>'max_per_club', '')::int
    INTO v_capacity, v_max_per_club
    FROM public.event_registration_forms
    WHERE id = p_form_id
      AND event_id = p_event_id
      AND is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Active registration form not found for this event'
      USING ERRCODE = 'P0001';
  END IF;

  -- 3. Strip out members already registered for this event.
  SELECT COALESCE(ARRAY_AGG(m ORDER BY m), ARRAY[]::uuid[])
    INTO v_eligible
    FROM (
      SELECT DISTINCT m
        FROM unnest(p_member_ids) AS m
        WHERE NOT EXISTS (
          SELECT 1 FROM public.event_registrations er
            WHERE er.event_id = p_event_id AND er.user_id = m
        )
    ) sub;

  IF v_eligible IS NULL OR array_length(v_eligible, 1) IS NULL THEN
    RETURN; -- everyone was already registered, no-op
  END IF;

  -- 4. Capacity check (global).
  IF v_capacity IS NOT NULL THEN
    SELECT COUNT(*) INTO v_current_event_count
      FROM public.event_registrations
      WHERE event_id = p_event_id;
    IF v_current_event_count + array_length(v_eligible, 1) > v_capacity THEN
      RAISE EXCEPTION 'Capacity exceeded: % seat(s) left, % requested',
        GREATEST(v_capacity - v_current_event_count, 0),
        array_length(v_eligible, 1)
        USING ERRCODE = 'P0002';
    END IF;
  END IF;

  -- 5. Per-club cap.
  IF v_max_per_club IS NOT NULL THEN
    SELECT COUNT(*) INTO v_current_club_count
      FROM public.event_registrations
      WHERE event_id = p_event_id AND club_id = p_club_id;
    IF v_current_club_count + array_length(v_eligible, 1) > v_max_per_club THEN
      RAISE EXCEPTION 'Per-club limit exceeded: % slot(s) left for your club, % requested',
        GREATEST(v_max_per_club - v_current_club_count, 0),
        array_length(v_eligible, 1)
        USING ERRCODE = 'P0003';
    END IF;
  END IF;

  -- 6. Insert one row per eligible member.
  FOREACH v_member IN ARRAY v_eligible LOOP
    v_submission := COALESCE(
      p_submissions -> v_member::text,
      p_submissions -> '_shared',
      '{}'::jsonb
    );

    INSERT INTO public.event_registrations (
      event_id,
      user_id,
      club_id,
      registration_form_id,
      submission_data,
      is_early_bird,
      payment_status,
      user_agent,
      ip_address,
      registered_by
    ) VALUES (
      p_event_id,
      v_member,
      p_club_id,
      p_form_id,
      v_submission,
      p_is_early_bird,
      'pending',
      p_user_agent,
      p_ip_address,
      p_actor
    )
    RETURNING event_registrations.id INTO v_inserted;

    id := v_inserted;
    user_id := v_member;
    RETURN NEXT;
  END LOOP;

  RETURN;
END;
$$;

-- Per-event uniqueness — a member can only be registered once.
-- Module 4's idempotent skip relies on this constraint already existing OR
-- the explicit "not exists" check above. Keep both belts and braces.
CREATE UNIQUE INDEX IF NOT EXISTS event_registrations_event_user_uq
  ON public.event_registrations (event_id, user_id);
