import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { MISSING_ENV_MESSAGE, supabaseEnv } from "./env";

/**
 * Cookie-less anonymous client for cacheable public pages.
 * Returns null when Supabase is not configured, so a build without a database still succeeds.
 */
export function publicClient() {
  const env = supabaseEnv();
  if (!env) {
    console.warn(`[divya-seva] ${MISSING_ENV_MESSAGE}`);
    return null;
  }
  return createClient<Database>(env.url, env.anonKey, { auth: { persistSession: false } });
}
