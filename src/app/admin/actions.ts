"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { remindersForDeath } from "@/lib/panchang";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const opt = (f: FormData, k: string) => str(f, k) || null;
const int = (f: FormData, k: string) => {
  const n = parseInt(str(f, k), 10);
  return Number.isFinite(n) ? n : 0;
};

/** Returns a client for a signed-in admin, or sends the visitor to the login page. */
async function adminClient() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/admin/login?error=notadmin");
  return supabase;
}

function check(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

// Auth -------------------------------------------------------------------
export async function signIn(form: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: str(form, "email"), password: str(form, "password") });
  if (error) redirect("/admin/login?error=1");
  redirect("/admin");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

// Leads ------------------------------------------------------------------
export async function setLeadStatus(form: FormData) {
  const db = await adminClient();
  check((await db.from("leads").update({ status: str(form, "status") }).eq("id", str(form, "id"))).error);
  revalidatePath("/admin", "layout");
}

/** Turns an enquiry into a family record and a booking. */
export async function convertLead(form: FormData) {
  const db = await adminClient();
  const leadId = str(form, "lead_id");
  const { data: lead, error } = await db.from("leads").select("*").eq("id", leadId).single();
  check(error);
  if (!lead) throw new Error("Lead not found");

  const { data: family, error: fErr } = await db.from("families")
    .insert({ contact_name: lead.name, phone: lead.phone, city: lead.city })
    .select("id").single();
  check(fErr);
  if (!family) throw new Error("Family not created");

  const type = lead.service === "other" ? "puja" : lead.service;
  check((await db.from("bookings").insert({
    family_id: family.id,
    lead_id: lead.id,
    type,
    package_id: lead.package_id,
    amount: int(form, "amount"),
    scheduled_at: opt(form, "scheduled_at"),
    notes: lead.message,
  })).error);
  check((await db.from("leads").update({ status: "converted" }).eq("id", lead.id)).error);
  revalidatePath("/admin", "layout");
  redirect(`/admin/families/${family.id}`);
}

// Bookings ---------------------------------------------------------------
export async function createBooking(form: FormData) {
  const db = await adminClient();
  const familyId = str(form, "family_id");
  check((await db.from("bookings").insert({
    family_id: familyId,
    deceased_id: opt(form, "deceased_id"),
    type: str(form, "type"),
    package_id: opt(form, "package_id"),
    scheduled_at: opt(form, "scheduled_at"),
    amount: int(form, "amount"),
  })).error);
  const reminderId = opt(form, "reminder_id");
  if (reminderId) check((await db.from("reminders").update({ status: "booked" }).eq("id", reminderId)).error);
  revalidatePath("/admin", "layout");
}

export async function updateBooking(form: FormData) {
  const db = await adminClient();
  check((await db.from("bookings").update({
    status: str(form, "status"),
    scheduled_at: opt(form, "scheduled_at"),
    amount: int(form, "amount"),
    advance_paid: int(form, "advance_paid"),
    payment_link: opt(form, "payment_link"),
    pandit_id: opt(form, "pandit_id"),
    backup_pandit_id: opt(form, "backup_pandit_id"),
    transport_id: opt(form, "transport_id"),
    notes: opt(form, "notes"),
  }).eq("id", str(form, "id"))).error);
  revalidatePath("/admin", "layout");
}

// Families & deceased ----------------------------------------------------
export async function createFamily(form: FormData) {
  const db = await adminClient();
  const { data, error } = await db.from("families").insert({
    contact_name: str(form, "contact_name"),
    phone: str(form, "phone"),
    city: opt(form, "city"),
  }).select("id").single();
  check(error);
  redirect(`/admin/families/${data!.id}`);
}

export async function updateFamily(form: FormData) {
  const db = await adminClient();
  check((await db.from("families").update({
    contact_name: str(form, "contact_name"),
    phone: str(form, "phone"),
    city: opt(form, "city"),
    address: opt(form, "address"),
    notes: opt(form, "notes"),
    consent_memorial: form.get("consent_memorial") === "on",
    consent_reminders: form.get("consent_reminders") === "on",
  }).eq("id", str(form, "id"))).error);
  revalidatePath("/admin", "layout");
}

/** Records a death, calculates the tithi and creates the ritual reminders. */
export async function addDeceased(form: FormData) {
  const db = await adminClient();
  const familyId = str(form, "family_id");
  const deathDate = str(form, "death_date");
  const { panchang, reminders } = remindersForDeath(deathDate);

  const { data: dec, error } = await db.from("deceased").insert({
    family_id: familyId,
    name: str(form, "name"),
    relation: opt(form, "relation"),
    birth_date: opt(form, "birth_date"),
    death_date: deathDate,
    death_tithi: panchang.tithi,
    death_amanta_month: panchang.amantaMonth,
  }).select("id").single();
  check(error);
  if (!dec) throw new Error("Record not created");

  check((await db.from("reminders").insert(reminders.map((r) => ({ ...r, deceased_id: dec.id })))).error);
  // Link the family's open Antim Yatra booking to this person.
  check((await db.from("bookings").update({ deceased_id: dec.id })
    .eq("family_id", familyId).eq("type", "antim_yatra").is("deceased_id", null)).error);
  revalidatePath("/admin", "layout");
}

// Memorials --------------------------------------------------------------
function slugify(s: string) {
  const base = s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `${base || "smriti"}-${Math.random().toString(36).slice(2, 7)}`;
}

export async function saveMemorial(form: FormData) {
  const db = await adminClient();
  const deceasedId = str(form, "deceased_id");
  let photoPath: string | undefined;

  const photo = form.get("photo");
  if (photo instanceof File && photo.size > 0) {
    if (!photo.type.startsWith("image/") || photo.size > 5_000_000) throw new Error("Photo must be an image under 5 MB");
    photoPath = `${deceasedId}/${Date.now()}.${photo.type.split("/")[1] ?? "jpg"}`;
    check((await db.storage.from("photos").upload(photoPath, photo, { contentType: photo.type })).error);
    check((await db.from("deceased").update({ photo_path: photoPath }).eq("id", deceasedId)).error);
  }

  const payload = {
    deceased_id: deceasedId,
    life_story: opt(form, "life_story"),
    published: form.get("published") === "on",
  };
  const id = opt(form, "id");
  if (id) {
    check((await db.from("memorials").update(payload).eq("id", id)).error);
  } else {
    check((await db.from("memorials").insert({ ...payload, slug: slugify(str(form, "name_en") || str(form, "name")) })).error);
  }
  revalidatePath("/admin", "layout");
}

export async function moderateCondolence(form: FormData) {
  const db = await adminClient();
  const id = str(form, "id");
  if (str(form, "action") === "delete") check((await db.from("condolences").delete().eq("id", id)).error);
  else check((await db.from("condolences").update({ approved: true }).eq("id", id)).error);
  revalidatePath("/admin", "layout");
}

// Vendors ----------------------------------------------------------------
export async function addVendor(form: FormData) {
  const db = await adminClient();
  check((await db.from("vendors").insert({
    type: str(form, "type"),
    name: str(form, "name"),
    phone: str(form, "phone"),
    area: opt(form, "area"),
    rate: int(form, "rate") || null,
  })).error);
  revalidatePath("/admin/vendors");
}

export async function toggleVendor(form: FormData) {
  const db = await adminClient();
  check((await db.from("vendors").update({ active: str(form, "active") === "true" }).eq("id", str(form, "id"))).error);
  revalidatePath("/admin/vendors");
}

// Reminders --------------------------------------------------------------
export async function setReminderStatus(form: FormData) {
  const db = await adminClient();
  const status = str(form, "status");
  check((await db.from("reminders").update({
    status,
    sent_at: status === "sent" ? new Date().toISOString() : null,
  }).eq("id", str(form, "id"))).error);
  revalidatePath("/admin", "layout");
}
