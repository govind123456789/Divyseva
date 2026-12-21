import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

/** Cookie-less anonymous client for cacheable public pages. */
export function publicClient() {
  return createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
}
