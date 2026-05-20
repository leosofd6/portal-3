import "server-only";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type AuditAction =
  | "payment.verify"
  | "payment.reject"
  | "payment.submit"
  | "event.create"
  | "event.update"
  | "event.cancel"
  | "event.publish"
  | "member.create"
  | "member.deactivate"
  | "club.create"
  | "club.update"
  | "executive.assign"
  | "executive.remove"
  | "announcement.create"
  | "announcement.update"
  | "announcement.delete";

export type AuditEntity =
  | "payment"
  | "event"
  | "member"
  | "club"
  | "executive"
  | "announcement";

// Fire-and-forget. Never throws — audit failures must not break the actual
// write that produced them.
export async function logAudit(
  actor: string | null,
  action: AuditAction,
  entity: AuditEntity,
  entityId: string | null,
  metadata: Record<string, unknown> = {},
): Promise<void> {
  try {
    const admin = createSupabaseAdminClient();
    await admin.from("audit_log").insert({
      actor_id: actor,
      action,
      entity,
      entity_id: entityId,
      metadata,
    });
  } catch (error) {
    console.warn("[audit] insert failed", {
      action,
      entity,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}
