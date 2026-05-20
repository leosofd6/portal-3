function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required env var: ${name}`);
  }
  return value;
}

export const supabaseUrl = () => required("NEXT_PUBLIC_SUPABASE_URL");

export const supabasePublishableKey = () =>
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  required("NEXT_PUBLIC_SUPABASE_ANON_KEY");

export const supabaseServiceRoleKey = () =>
  required("SUPABASE_SERVICE_ROLE_KEY");
