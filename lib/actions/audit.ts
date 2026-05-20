"use server";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireDistrictOfficer } from "@/lib/auth/session";
import type { AuditAction, AuditEntity } from "@/lib/audit";

export type AuditLogRow = {
  id: string;
  actor_id: string | null;
  actor_name: string | null;
  actor_email: string | null;
  action: AuditAction;
  entity: AuditEntity;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
};

export type AuditFilters = {
  entity?: AuditEntity | "all";
  action?: string;
  actor?: string; // search by actor name/email
  limit?: number;
};

export async function listAuditLog(
  filters: AuditFilters = {},
): Promise<AuditLogRow[]> {
  await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();

  const limit = Math.min(filters.limit ?? 200, 500);
  let query = admin
    .from("audit_log")
    .select("id, actor_id, action, entity, entity_id, metadata, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (filters.entity && filters.entity !== "all") {
    query = query.eq("entity", filters.entity);
  }
  if (filters.action && filters.action !== "") {
    query = query.eq("action", filters.action);
  }

  const { data, error } = await query;
  if (error) {
    console.warn("[audit] list failed", error.message);
    return [];
  }
  const rows = (data ?? []) as Array<{
    id: number;
    actor_id: string | null;
    action: AuditAction;
    entity: AuditEntity;
    entity_id: string | null;
    metadata: Record<string, unknown>;
    created_at: string;
  }>;
  if (rows.length === 0) return [];

  // Hydrate actor profiles in one lookup.
  const actorIds = Array.from(
    new Set(rows.map((r) => r.actor_id).filter((id): id is string => !!id)),
  );
  const actorMap = new Map<
    string,
    { name: string | null; email: string | null }
  >();
  if (actorIds.length > 0) {
    const { data: profiles } = await admin
      .from("user_profiles")
      .select("id, name, email")
      .in("id", actorIds);
    for (const p of (profiles ?? []) as Array<{
      id: string;
      name: string | null;
      email: string | null;
    }>) {
      actorMap.set(p.id, { name: p.name, email: p.email });
    }
  }

  let result = rows.map<AuditLogRow>((r) => ({
    id: String(r.id),
    actor_id: r.actor_id,
    actor_name: r.actor_id ? (actorMap.get(r.actor_id)?.name ?? null) : null,
    actor_email: r.actor_id ? (actorMap.get(r.actor_id)?.email ?? null) : null,
    action: r.action,
    entity: r.entity,
    entity_id: r.entity_id,
    metadata: r.metadata ?? {},
    created_at: r.created_at,
  }));

  if (filters.actor && filters.actor.trim() !== "") {
    const q = filters.actor.trim().toLowerCase();
    result = result.filter(
      (r) =>
        (r.actor_name?.toLowerCase().includes(q) ?? false) ||
        (r.actor_email?.toLowerCase().includes(q) ?? false),
    );
  }

  return result;
}
