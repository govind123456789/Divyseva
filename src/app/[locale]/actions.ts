"use server";

import { createClient } from "@/lib/supabase/server";

export type FormState = { ok: boolean; error?: boolean; values?: Record<string, string> } | null;

const valuesOf = (f: FormData) => Object.fromEntries([...f.entries()].filter(([, v]) => typeof v === "string")) as Record<string, string>;

async function tryClient() {
  try {
    return await createClient();
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    return null;
  }
}

const SERVICES = ["antim_yatra", "terahvi", "shraddh", "puja", "other"];

function normalisePhone(raw: string) {
  const digits = raw.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

export async function submitEnquiry(_: FormState, form: FormData): Promise<FormState> {
  const name = String(form.get("name") ?? "").trim().slice(0, 120);
  const phone = normalisePhone(String(form.get("phone") ?? ""));
  const service = String(form.get("service") ?? "antim_yatra");
  const packageId = String(form.get("package_id") ?? "") || null;
  if (!name || !phone || !SERVICES.includes(service)) return { ok: false, error: true, values: valuesOf(form) };

  const supabase = await tryClient();
  if (!supabase) return { ok: false, error: true, values: valuesOf(form) };
  const { error } = await supabase.from("leads").insert({
    name,
    phone,
    service,
    package_id: packageId,
    city: String(form.get("city") ?? "").trim().slice(0, 80) || null,
    message: String(form.get("message") ?? "").trim().slice(0, 1000) || null,
  });
  if (error) {
    console.error("lead insert failed", error);
    return { ok: false, error: true, values: valuesOf(form) };
  }
  return { ok: true };
}

export async function submitCondolence(_: FormState, form: FormData): Promise<FormState> {
  const memorialId = String(form.get("memorial_id") ?? "");
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  const message = String(form.get("message") ?? "").trim().slice(0, 1000);
  if (!memorialId || !name || !message) return { ok: false, error: true, values: valuesOf(form) };

  const supabase = await tryClient();
  if (!supabase) return { ok: false, error: true, values: valuesOf(form) };
  const { error } = await supabase.from("condolences").insert({ memorial_id: memorialId, name, message });
  if (error) {
    console.error("condolence insert failed", error);
    return { ok: false, error: true, values: valuesOf(form) };
  }
  return { ok: true };
}
