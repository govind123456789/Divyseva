import Link from "next/link";
import { setReminderStatus } from "../actions";
import { REMINDER_LABEL, date, reminderWhatsApp } from "@/lib/admin";

export type ReminderWithFamily = {
  id: string; kind: string; due_date: string; status: string;
  deceased: { id: string; name: string; death_tithi: number | null; death_amanta_month: number | null;
    families: { id: string; contact_name: string; phone: string; consent_reminders: boolean } };
};

export const REMINDER_SELECT = "id, kind, due_date, status, deceased!inner(id, name, death_tithi, death_amanta_month, families!inner(id, contact_name, phone, consent_reminders))";

export function ReminderRow({ r }: { r: ReminderWithFamily }) {
  const f = r.deceased.families;
  return (
    <tr className="border-t border-line align-top">
      <td className="py-2 pr-3 whitespace-nowrap">{date(r.due_date)}</td>
      <td className="py-2 pr-3">{REMINDER_LABEL[r.kind] ?? r.kind}</td>
      <td className="py-2 pr-3">
        <Link className="underline" href={`/admin/families/${f.id}`}>{r.deceased.name}</Link>
        <div className="text-xs text-muted">{f.contact_name} · {f.phone}</div>
      </td>
      <td className="py-2 pr-3"><span className="pill">{r.status}</span></td>
      <td className="py-2">
        <div className="flex flex-wrap gap-2">
          {f.consent_reminders ? (
            <a className="btn btn-ghost btn-sm" target="_blank" rel="noreferrer"
               href={reminderWhatsApp(f.phone, f.contact_name, r.deceased.name, r.kind, r.due_date, r.deceased.death_tithi, r.deceased.death_amanta_month)}>
              WhatsApp
            </a>
          ) : <span className="text-xs text-muted">No reminder consent</span>}
          {(["sent", "booked", "skipped"] as const).filter((s) => s !== r.status).map((s) => (
            <form key={s} action={setReminderStatus}>
              <input type="hidden" name="id" value={r.id} />
              <input type="hidden" name="status" value={s} />
              <button className="btn btn-ghost btn-sm">Mark {s}</button>
            </form>
          ))}
        </div>
      </td>
    </tr>
  );
}
