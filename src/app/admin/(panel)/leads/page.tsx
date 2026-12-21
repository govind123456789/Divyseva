import { createClient } from "@/lib/supabase/server";
import { convertLead, setLeadStatus } from "../../actions";
import { dateTime } from "@/lib/admin";
import { inr } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function Leads() {
  const db = await createClient();
  const { data: leads } = await db.from("leads")
    .select("*, packages(name_en, price)").order("created_at", { ascending: false }).limit(100);

  return (
    <div>
      <h1 className="text-2xl font-semibold">Leads</h1>
      <div className="mt-6 space-y-3">
        {leads?.map((l) => (
          <div key={l.id} id={l.id} className="card scroll-mt-20 p-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-medium">{l.name}</span>
              <a className="text-accent underline" href={`tel:${l.phone}`}>{l.phone}</a>
              <span className="text-sm text-muted">{l.city ?? ""} · {l.service} · {dateTime(l.created_at)}</span>
              <span className="ml-auto pill">{l.status}</span>
            </div>
            {l.packages && <p className="mt-1 text-sm">Package: {l.packages.name_en} ({inr(l.packages.price)})</p>}
            {l.message && <p className="mt-1 text-sm text-muted">{l.message}</p>}
            {l.status !== "converted" && (
              <div className="mt-3 flex flex-wrap items-end gap-2 border-t border-line pt-3">
                <form action={convertLead} className="flex flex-wrap items-end gap-2">
                  <input type="hidden" name="lead_id" value={l.id} />
                  <div>
                    <label className="label text-xs" htmlFor={`amt-${l.id}`}>Amount (₹)</label>
                    <input className="input w-28 py-1" id={`amt-${l.id}`} name="amount" type="number" min={0} defaultValue={l.packages?.price ?? 0} />
                  </div>
                  <div>
                    <label className="label text-xs" htmlFor={`at-${l.id}`}>When</label>
                    <input className="input py-1" id={`at-${l.id}`} name="scheduled_at" type="datetime-local" />
                  </div>
                  <button className="btn btn-primary btn-md">Convert to booking</button>
                </form>
                {(["contacted", "closed"] as const).filter((s) => s !== l.status).map((s) => (
                  <form key={s} action={setLeadStatus}>
                    <input type="hidden" name="id" value={l.id} />
                    <input type="hidden" name="status" value={s} />
                    <button className="btn btn-ghost btn-md">Mark {s}</button>
                  </form>
                ))}
              </div>
            )}
          </div>
        ))}
        {!leads?.length && <p className="text-muted">No leads yet.</p>}
      </div>
    </div>
  );
}
