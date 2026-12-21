// Creates (or promotes) an admin user.
// Usage: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/create-admin.mjs email password "Name"
import { createClient } from "@supabase/supabase-js";

const [email, password, name = "Admin"] = process.argv.slice(2);
const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!email || !password || !url || !key) {
  console.error("Usage: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/create-admin.mjs email password [name]");
  process.exit(1);
}

const db = createClient(url, key, { auth: { persistSession: false } });
let { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
if (error && /already/i.test(error.message)) {
  const { data: list } = await db.auth.admin.listUsers();
  data = { user: list.users.find((u) => u.email === email) };
  error = null;
}
if (error || !data?.user) throw error ?? new Error("User not found");
const { error: aErr } = await db.from("admins").upsert({ user_id: data.user.id, name });
if (aErr) throw aErr;
console.log(`Admin ready: ${email}`);
