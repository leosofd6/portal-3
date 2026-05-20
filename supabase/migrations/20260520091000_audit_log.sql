-- ============================================================================
-- Module 11 — Audit log
--
-- Lightweight write-only log of important actions. The application calls
-- logAudit() from server actions; this table is the sink.
--
-- entity is a short string identifying the table/concept ("payment",
-- "event", "club", "member", "executive"). entity_id is the affected row's
-- id (text, so we can also log composite or non-uuid keys when needed).
-- metadata holds any extra context (old/new status, reason, etc).
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.audit_log (
  id bigserial PRIMARY KEY,
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  entity text NOT NULL,
  entity_id text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS audit_log_created_at_idx
  ON public.audit_log (created_at DESC);
CREATE INDEX IF NOT EXISTS audit_log_actor_idx
  ON public.audit_log (actor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS audit_log_entity_idx
  ON public.audit_log (entity, created_at DESC);
