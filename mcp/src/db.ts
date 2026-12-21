import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../src/lib/supabase/database.types.ts";

const URL = process.env.SUPABASE_URL;
const ANON_KEY = process.env.SUPABASE_ANON_KEY;
const EMAIL = process.env.DIVYA_ADMIN_EMAIL;
const PASSWORD = process.env.DIVYA_ADMIN_PASSWORD;

export function checkEnv(): string | null {
  const missing = Object.entries({ SUPABASE_URL: URL, SUPABASE_ANON_KEY: ANON_KEY, DIVYA_ADMIN_EMAIL: EMAIL, DIVYA_ADMIN_PASSWORD: PASSWORD })
    .filter(([, v]) => !v).map(([k]) => k);
  return missing.length ? `Missing environment variables: ${missing.join(", ")}` : null;
}

// One client for the process. It signs in as a Divya Seva admin, so the database's
// row-level security applies exactly as it does in the admin panel.
let client: SupabaseClient<Database> | null = null;
let signingIn: Promise<SupabaseClient<Database>> | null = null;

export async function db(): Promise<SupabaseClient<Database>> {
  if (client) return client;
  signingIn ??= (async () => {
    const c = createClient<Database>(URL!, ANON_KEY!, { auth: { persistSession: false, autoRefreshToken: true } });
    const { error } = await c.auth.signInWithPassword({ email: EMAIL!, password: PASSWORD! });
    if (error) {
      signingIn = null;
      throw new Error(`Sign-in to Divya Seva failed (${error.message}). Check DIVYA_ADMIN_EMAIL and DIVYA_ADMIN_PASSWORD.`);
    }
    const { data: isAdmin } = await c.rpc("is_admin");
    if (!isAdmin) {
      signingIn = null;
      throw new Error(`${EMAIL} is not a Divya Seva admin. Run scripts/create-admin.mjs for this account first.`);
    }
    client = c;
    return c;
  })();
  return signingIn;
}

/** Turns a Supabase error into a message that says how to recover. */
export function check<T>(res: { data: T; error: { message: string; code?: string } | null }, what: string): T {
  if (res.error) {
    if (res.error.code === "PGRST116") throw new Error(`${what}: no matching record. Check the ID; search or list tools return valid IDs.`);
    if (res.error.code === "22P02") throw new Error(`${what}: the ID is not a valid UUID.`);
    throw new Error(`${what} failed: ${res.error.message}`);
  }
  return res.data;
}

/** Like check(), for queries that must return exactly one row. */
export function checkOne<T>(res: { data: T; error: { message: string; code?: string } | null }, what: string): Exclude<T, null> {
  const data = check(res, what);
  if (data === null) throw new Error(`${what}: no matching record. Check the ID; search or list tools return valid IDs.`);
  return data as Exclude<T, null>;
}
