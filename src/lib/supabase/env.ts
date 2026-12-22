/** Supabase connection settings. Both must be set wherever the site is built and run. */
export function supabaseEnv(): { url: string; anonKey: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && anonKey ? { url, anonKey } : null;
}

export const MISSING_ENV_MESSAGE =
  "Missing NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY: set them in your hosting settings " +
  "(for Vercel: Settings → Environment Variables) to a hosted Supabase project, then redeploy. See README → Hosting.";

export function requireSupabaseEnv() {
  const env = supabaseEnv();
  if (!env) throw new Error(MISSING_ENV_MESSAGE);
  return env;
}
