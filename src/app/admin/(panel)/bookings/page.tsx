import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { updateBooking } from "../../actions";
import { dateTime } from "@/lib/admin";
import { inr } from "@/lib/site";

export const dynamic = "force-dynamic";

const STATUSES = ["confirmed", "in_progress", "completed", "cancelled"];

function toLocalInput(ts: string | null) {
  if (!ts) return "";
  return new Date(new Date(ts).getTime() + 330 * 60_000).toISOString().slice(0, 16);
}

export default async function Bookings({ searchParams }: { searchParams: Promise<{ all?: string }> }) {
  const { all } = await searchParams;
  const db = await createClient();
  let q = db.from("bookings")
    .select("*, families(id, contact_name, phone), deceased(name), packages(name_en)")
    .order("scheduled_at", { ascending: true, nullsFirst: true });
  if (!all) q = q.in("status", ["confirmed", "in_progress"]);
  const [{ data: bookings }, { data: vendors }] = await Promise.all([
    q, db.from("vendors").select("id, name, type, area").eq("active", true).order("name"),
  ]);
  const pandits = vendors?.filter((v) => v.type === "pandit") ?? [];
  const transport = vendors?.filter((v) => v.type === "transport") ?? [];

  const VendorSelect = ({ name, list, value }: { name: string; list: typeof pandits; value: string | null }) => (
    <select className="input py-1 text-sm" name={name} defaultValue={value ?? ""}>
      <option value="">—</option>
      {list.map((v) => <option key={v.id} value={v.id}>{v.name}{v.area ? ` (${v.area})` : ""}</option>)}
    </select>
  );

  return (
    <div>
      <div className="flex items-center gap-4">
        <h1 className="text-2xl font-semibold">Bookings</h1>
        <Link className="text-sm underline" href={all ? "/admin/bookings" : "/admin/bookings?all=1"}>{all ? "Show open only" : "Show all"}</Link>
      </div>
      <div className="mt-6 space-y-3">
        {bookings?.map((b) => (
          <form key={b.id} action={updateBooking} className="card p-4">
            <input type="hidden" name="id" value={b.id} />
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-medium">{b.type.replace("_", " ")}</span>
              {b.deceased && <span>· {b.deceased.name}</span>}
              <Link className="text-sm underline" href={`/admin/families/${b.families.id}`}>{b.families.contact_name} · {b.families.phone}</Link>
              <span className="text-sm text-muted">{b.packages?.name_en ?? ""} · {dateTime(b.scheduled_at)}</span>
              {!b.pandit_id || !b.backup_pandit_id ? <span className="pill pill-danger">Needs pandit + backup</span> : null}
            </div>
            <div className="mt-3 grid gap-3 text-sm sm:grid-cols-3 lg:grid-cols-5">
              <label>Status<select className="input py-1" name="status" defaultValue={b.status}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
              <label>When<input className="input py-1" type="datetime-local" name="scheduled_at" defaultValue={toLocalInput(b.scheduled_at)} /></label>
              <label>Pandit<VendorSelect name="pandit_id" list={pandits} value={b.pandit_id} /></label>
              <label>Backup pandit<VendorSelect name="backup_pandit_id" list={pandits} value={b.backup_pandit_id} /></label>
              <label>Transport<VendorSelect name="transport_id" list={transport} value={b.transport_id} /></label>
              <label>Amount (₹)<input className="input py-1" type="number" min={0} name="amount" defaultValue={b.amount} /></label>
              <label>Advance paid (₹)<input className="input py-1" type="number" min={0} name="advance_paid" defaultValue={b.advance_paid} /></label>
              <label className="sm:col-span-2">Razorpay payment link<input className="input py-1" type="url" name="payment_link" defaultValue={b.payment_link ?? ""} placeholder="https://rzp.io/..." /></label>
              <label className="sm:col-span-3 lg:col-span-4">Notes<input className="input py-1" name="notes" defaultValue={b.notes ?? ""} /></label>
              <div className="flex items-end gap-2">
                <button className="btn btn-primary btn-md">Save</button>
                <span className="text-xs text-muted">Due {inr(b.amount - b.advance_paid)}</span>
              </div>
            </div>
          </form>
        ))}
        {!bookings?.length && <p className="text-muted">No bookings.</p>}
      </div>
    </div>
  );
}
