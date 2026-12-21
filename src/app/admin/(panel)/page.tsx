import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { addDays } from "@/lib/panchang";
import { todayIST, dateTime } from "@/lib/admin";
import { ReminderRow, REMINDER_SELECT, type ReminderWithFamily } from "./ReminderRow";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const db = await createClient();
  const today = todayIST();
  const monthStart = today.slice(0, 8) + "01";

  const [funerals, deceased, memorials, bookings, newLeads, due] = await Promise.all([
    db.from("bookings").select("id", { count: "exact", head: true }).eq("type", "antim_yatra").gte("created_at", monthStart),
    db.from("deceased").select("id", { count: "exact", head: true }),
    db.from("memorials").select("id", { count: "exact", head: true }).eq("published", true),
    db.from("bookings").select("family_id, type"),
    db.from("leads").select("id, name, phone, service, created_at").eq("status", "new").order("created_at", { ascending: false }),
    db.from("reminders").select(REMINDER_SELECT).eq("status", "pending").lte("due_date", addDays(today, 7)).order("due_date"),
  ]);

  // Rebook rate: families with an Antim Yatra booking who booked another ritual too.
  const byFamily = new Map<string, Set<string>>();
  for (const b of bookings.data ?? []) {
    if (!byFamily.has(b.family_id)) byFamily.set(b.family_id, new Set());
    byFamily.get(b.family_id)!.add(b.type);
  }
  const funeralFamilies = [...byFamily.values()].filter((s) => s.has("antim_yatra"));
  const rebooked = funeralFamilies.filter((s) => s.size > 1).length;
  const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) + "%" : "—");

  const kpis = [
    ["Funerals this month", String(funerals.count ?? 0)],
    ["New leads", String(newLeads.data?.length ?? 0)],
    ["Memorial pages", pct(memorials.count ?? 0, deceased.count ?? 0)],
    ["Families who rebooked", pct(rebooked, funeralFamilies.length)],
  ];

  return (
    <div className="space-y-10">
      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {kpis.map(([label, value]) => (
          <div key={label} className="card p-4">
            <p className="text-sm text-muted">{label}</p>
            <p className="mt-1 text-3xl font-bold">{value}</p>
          </div>
        ))}
      </section>

      <section>
        <h2 className="text-lg font-semibold">New leads</h2>
        {newLeads.data?.length ? (
          <ul className="mt-3 space-y-2">
            {newLeads.data.map((l) => (
              <li key={l.id} className="card flex flex-wrap items-center gap-3 px-4 py-3">
                <span className="font-medium">{l.name}</span>
                <a className="text-accent underline" href={`tel:${l.phone}`}>{l.phone}</a>
                <span className="text-sm text-muted">{l.service} · {dateTime(l.created_at)}</span>
                <Link className="btn btn-primary btn-sm ml-auto" href={`/admin/leads#${l.id}`}>Open</Link>
              </li>
            ))}
          </ul>
        ) : <p className="mt-2 text-muted">No new leads.</p>}
      </section>

      <section>
        <h2 className="text-lg font-semibold">Reminders due in the next 7 days</h2>
        {(due.data as unknown as ReminderWithFamily[] | null)?.length ? (
          <table className="mt-3 w-full text-sm">
            <tbody>{(due.data as unknown as ReminderWithFamily[]).map((r) => <ReminderRow key={r.id} r={r} />)}</tbody>
          </table>
        ) : <p className="mt-2 text-muted">Nothing due this week.</p>}
      </section>
    </div>
  );
}
