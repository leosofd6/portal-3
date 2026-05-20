"use server";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { cache } from "@/lib/redis";

export type PublicStats = {
  clubs: number;
  members: number;
  events_this_year: number;
  verified_payments: number;
};

// Lightweight aggregate stats for the homepage hero. Cached aggressively
// because the figures change slowly and the home page is highly cached.
export async function getPublicStats(): Promise<PublicStats> {
  return cache("public:stats", 300, async () => {
    const admin = createSupabaseAdminClient();
    const year = new Date().getUTCFullYear();
    const yearStart = new Date(`${year}-01-01T00:00:00Z`).toISOString();
    const yearEnd = new Date(`${year + 1}-01-01T00:00:00Z`).toISOString();

    // Count-only queries — `head: true` skips returning row data.
    const [clubsRes, membersRes, eventsRes, paymentsRes] = await Promise.all([
      admin
        .from("club_profiles")
        .select("id", { count: "exact", head: true })
        .eq("is_active", true),
      admin
        .from("user_profiles")
        .select("id", { count: "exact", head: true }),
      admin
        .from("district_events")
        .select("id", { count: "exact", head: true })
        .eq("status", "published")
        .gte("event_date", yearStart)
        .lt("event_date", yearEnd),
      admin
        .from("payment_transactions")
        .select("id", { count: "exact", head: true })
        .eq("status", "verified"),
    ]);

    return {
      clubs: clubsRes.count ?? 0,
      members: membersRes.count ?? 0,
      events_this_year: eventsRes.count ?? 0,
      verified_payments: paymentsRes.count ?? 0,
    };
  });
}
