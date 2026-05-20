import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { supabaseServiceRoleKey, supabaseUrl } from "./env";

let cached: SupabaseClient<Database> | null = null;

// Service-role client. Bypasses RLS — never import from a client component.
// The `server-only` import above will refuse to bundle this for the browser.
export function createSupabaseAdminClient(): SupabaseClient<Database> {
  if (cached) return cached;

  cached = createClient<Database>(supabaseUrl(), supabaseServiceRoleKey(), {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
    global: {
      headers: { "X-Client-Info": "d6-tickets-admin" },
    },
  });

  return cached;
}
