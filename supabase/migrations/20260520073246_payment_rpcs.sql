-- ============================================================================
-- Module 5 — bulk payments & verification RPCs.
--
-- Three Postgres functions, each wrapping a slice of the payment lifecycle
-- in a transaction so concurrent officers/admins can't race past constraints:
--
--   1. submit_bulk_payment        (officer submits proof for N registrations)
--   2. verify_payment             (district admin verifies)
--   3. reject_payment             (district admin rejects with reason)
--
-- Apply manually before testing payments end-to-end (the server actions call
-- these via supabase.rpc and will return a clean error if absent).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. submit_bulk_payment
--
-- Locks the candidate registrations FOR UPDATE so two officers can't link
-- the same registration to two transactions. Recomputes the total from each
-- registration's is_early_bird tier + the form prices and compares it to the
-- amount the officer entered with a configurable LKR tolerance.
-- ----------------------------------------------------------------------------
-- Drop the prior uuid signature if it exists; CREATE OR REPLACE can't change
-- argument types.
DROP FUNCTION IF EXISTS public.submit_bulk_payment(
  uuid, uuid, uuid[], numeric, text, text, text, text, timestamptz, text, uuid, numeric
);

CREATE OR REPLACE FUNCTION public.submit_bulk_payment(
  p_event_id uuid,
  p_club_id bigint,
  p_registration_ids uuid[],
  p_amount numeric,
  p_currency text,
  p_proof_url text,
  p_method text,
  p_reference text,
  p_paid_at timestamptz,
  p_notes text,
  p_payer uuid,
  p_tolerance numeric
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total numeric := 0;
  v_count int := 0;
  v_expected int := array_length(p_registration_ids, 1);
  v_unit numeric;
  v_transaction_id uuid;
  v_reg record;
BEGIN
  IF v_expected IS NULL OR v_expected = 0 THEN
    RAISE EXCEPTION 'No registrations selected' USING ERRCODE = 'P0001';
  END IF;

  -- Row-lock the candidates, scoped to the right event/club/state.
  -- A registration that's been linked, verified, or moved to another club
  -- silently drops out of the loop, so v_count won't match v_expected.
  FOR v_reg IN
    SELECT er.id, er.is_early_bird,
           erf.ticket_price,
           erf.early_bird_ticket_price
      FROM public.event_registrations er
      JOIN public.event_registration_forms erf ON erf.id = er.registration_form_id
      WHERE er.id = ANY(p_registration_ids)
        AND er.event_id = p_event_id
        AND er.club_id = p_club_id
        AND er.payment_status = 'pending'
        AND er.payment_transaction_id IS NULL
      FOR UPDATE
  LOOP
    v_unit := CASE
      WHEN v_reg.is_early_bird
        AND v_reg.early_bird_ticket_price IS NOT NULL
        AND v_reg.early_bird_ticket_price <> ''
      THEN v_reg.early_bird_ticket_price::numeric
      ELSE v_reg.ticket_price::numeric
    END;
    v_total := v_total + COALESCE(v_unit, 0);
    v_count := v_count + 1;
  END LOOP;

  IF v_count <> v_expected THEN
    RAISE EXCEPTION 'Some registrations are no longer eligible. Refresh and try again.'
      USING ERRCODE = 'P0002';
  END IF;

  -- Total mismatch beyond tolerance is a hard failure.
  IF abs(v_total - p_amount) > p_tolerance THEN
    RAISE EXCEPTION
      'Server-computed total is % %, you entered %. Tolerance is ±%.',
      v_total, p_currency, p_amount, p_tolerance
      USING ERRCODE = 'P0003';
  END IF;

  -- Insert the transaction and link registrations.
  INSERT INTO public.payment_transactions (
    club_id, event_id, payer_id, amount, currency, proof_url,
    status, details
  ) VALUES (
    p_club_id, p_event_id, p_payer, p_amount, p_currency, p_proof_url,
    'pending',
    jsonb_build_object(
      'method', p_method,
      'reference', p_reference,
      'paid_at', p_paid_at,
      'notes', p_notes,
      'registration_ids', to_jsonb(p_registration_ids),
      'server_computed_total', v_total
    )
  )
  RETURNING id INTO v_transaction_id;

  UPDATE public.event_registrations
    SET payment_transaction_id = v_transaction_id,
        payment_status = 'submitted'
    WHERE id = ANY(p_registration_ids);

  RETURN v_transaction_id;
END;
$$;

-- ----------------------------------------------------------------------------
-- 2. verify_payment
--
-- Flips the transaction to 'verified' and every linked registration to
-- 'verified' in one go. Only acts if the transaction is currently 'pending'
-- so double-clicks can't undo a reject.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.verify_payment(
  p_transaction_id uuid,
  p_verifier uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.payment_transactions
    SET status = 'verified',
        verified_by = p_verifier,
        verified_at = now(),
        updated_at = now()
    WHERE id = p_transaction_id
      AND status = 'pending';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Transaction is not in pending state'
      USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.event_registrations
    SET payment_status = 'verified'
    WHERE payment_transaction_id = p_transaction_id;
END;
$$;

-- ----------------------------------------------------------------------------
-- 3. reject_payment
--
-- Flips the transaction to 'rejected' and unlinks every covered registration
-- so officers can resubmit. The reason is appended into details.rejection_reason.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.reject_payment(
  p_transaction_id uuid,
  p_verifier uuid,
  p_reason text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.payment_transactions
    SET status = 'rejected',
        verified_by = p_verifier,
        verified_at = now(),
        updated_at = now(),
        details = COALESCE(details, '{}'::jsonb)
                  || jsonb_build_object('rejection_reason', p_reason)
    WHERE id = p_transaction_id
      AND status = 'pending';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Transaction is not in pending state'
      USING ERRCODE = 'P0001';
  END IF;

  -- Registrations go back to pending so the club officer can re-submit.
  UPDATE public.event_registrations
    SET payment_status = 'pending',
        payment_transaction_id = NULL
    WHERE payment_transaction_id = p_transaction_id;
END;
$$;

-- Useful indexes for the dashboards.
CREATE INDEX IF NOT EXISTS payment_transactions_status_idx
  ON public.payment_transactions (status, created_at DESC);
CREATE INDEX IF NOT EXISTS payment_transactions_club_idx
  ON public.payment_transactions (club_id, created_at DESC);
CREATE INDEX IF NOT EXISTS payment_transactions_event_idx
  ON public.payment_transactions (event_id, created_at DESC);
