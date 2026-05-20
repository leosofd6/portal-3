import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@/types/database";
import { supabasePublishableKey, supabaseUrl } from "./env";

// Server Components / Server Actions / Route Handlers.
// In Next.js 16 `cookies()` is async, so this helper is async too.
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(supabaseUrl(), supabasePublishableKey(), {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        // In a Server Component this throws — Supabase tolerates it via try/catch.
        // In a Server Action / Route Handler the writes apply.
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // No-op: cookies cannot be set during pure rendering. The proxy
          // (proxy.ts) keeps the session refreshed for those requests.
        }
      },
    },
  });
}
