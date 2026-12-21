import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { todayIST } from "@/lib/admin";
import { addDays } from "@/lib/panchang";
import { ReminderRow, REMINDER_SELECT, type ReminderWithFamily } from "../ReminderRow";

export const dynamic = "force-dynamic";

export default async function Reminders({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const days = Math.min(Math.max(parseInt((await searchParams).days ?? "60", 10) || 60, 1), 400);
  const db = await createClient();
  const { data } = await db.from("reminders").select(REMINDER_SELECT)
    .gte("due_date", addDays(todayIST(), -30)).lte("due_date", addDays(todayIST(), days)).order("due_date");
  const rows = (data ?? []) as unknown as ReminderWithFamily[];

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">Reminders</h1>
        {[30, 60, 180, 400].map((d) => (
          <Link key={d} href={`?days=${d}`} className={`rounded px-2 py-1 text-sm ${d === days ? "bg-accent text-white" : "hover:bg-accent-soft"}`}>Next {d} days</Link>
        ))}
      </div>
      <p className="mt-1 text-sm text-muted">Send each reminder about 7 days early. Tapping WhatsApp opens a prefilled Hindi message to the family.</p>
      {rows.length ? (
        <table className="mt-4 w-full text-sm"><tbody>{rows.map((r) => <ReminderRow key={r.id} r={r} />)}</tbody></table>
      ) : <p className="mt-4 text-muted">No reminders in this period.</p>}
    </div>
  );
}
