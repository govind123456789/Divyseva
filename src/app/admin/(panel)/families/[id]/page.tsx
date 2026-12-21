import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { addDeceased, createBooking, moderateCondolence, saveMemorial, updateFamily } from "../../../actions";
import { BOOKING_TYPES, REMINDER_LABEL, date, dateTime, deathTithiLabel } from "@/lib/admin";
import { inr, photoUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function FamilyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = await createClient();
  const [{ data: family }, { data: packages }] = await Promise.all([
    db.from("families").select(`*,
      deceased(*, reminders(id, kind, due_date, status), memorials(*, condolences(*))),
      bookings(id, type, status, scheduled_at, amount, advance_paid, deceased_id, packages(name_en))`).eq("id", id).maybeSingle(),
    db.from("packages").select("id, name_en, price").order("sort"),
  ]);
  if (!family) notFound();

  return (
    <div className="space-y-8">
      <form action={updateFamily} className="card grid gap-3 p-5 text-sm sm:grid-cols-3">
        <input type="hidden" name="id" value={family.id} />
        <h1 className="text-2xl font-semibold sm:col-span-3">{family.contact_name}</h1>
        <label>Contact name<input className="input" name="contact_name" defaultValue={family.contact_name} required /></label>
        <label>Phone<input className="input" name="phone" defaultValue={family.phone} required /></label>
        <label>City<input className="input" name="city" defaultValue={family.city ?? ""} /></label>
        <label className="sm:col-span-3">Address<input className="input" name="address" defaultValue={family.address ?? ""} /></label>
        <label className="sm:col-span-3">Notes<textarea className="input" name="notes" rows={2} defaultValue={family.notes ?? ""} /></label>
        <label className="flex items-center gap-2"><input type="checkbox" name="consent_memorial" defaultChecked={family.consent_memorial} /> Family consented to a public memorial page</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="consent_reminders" defaultChecked={family.consent_reminders} /> Family agreed to ritual reminders</label>
        <div className="sm:text-right"><button className="btn btn-primary">Save family</button></div>
      </form>

      <section>
        <h2 className="text-lg font-semibold">Bookings</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {family.bookings?.map((b) => (
            <li key={b.id} className="card flex flex-wrap gap-3 px-4 py-2">
              <span className="font-medium">{b.type}</span><span>{b.packages?.name_en ?? ""}</span>
              <span className="text-muted">{dateTime(b.scheduled_at)}</span><span>{inr(b.amount)} (paid {inr(b.advance_paid)})</span>
              <span className="ml-auto pill">{b.status}</span>
            </li>
          ))}
        </ul>
        <form action={createBooking} className="mt-3 flex flex-wrap items-end gap-2 text-sm">
          <input type="hidden" name="family_id" value={family.id} />
          <label>Type<select className="input py-1" name="type">{BOOKING_TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
          <label>For<select className="input py-1" name="deceased_id"><option value="">—</option>{family.deceased?.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
          <label>Package<select className="input py-1" name="package_id"><option value="">—</option>{packages?.map((p) => <option key={p.id} value={p.id}>{p.name_en} ({inr(p.price)})</option>)}</select></label>
          <label>When<input className="input py-1" type="datetime-local" name="scheduled_at" /></label>
          <label>Amount<input className="input w-28 py-1" type="number" min={0} name="amount" defaultValue={0} /></label>
          <button className="btn btn-ghost btn-md">Add booking</button>
        </form>
        <p className="mt-1 text-xs text-muted">Assign pandits and payment links on the <Link className="underline" href="/admin/bookings">Bookings</Link> page.</p>
      </section>

      {family.deceased?.map((d) => {
        const memorial = d.memorials;
        const photo = photoUrl(d.photo_path);
        return (
          <section key={d.id} className="card space-y-5 p-5">
            <div className="flex flex-wrap items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {photo && <img src={photo} alt="" className="h-16 w-16 rounded-full object-cover" />}
              <div>
                <h2 className="text-xl font-semibold">{d.name} {d.relation && <span className="text-sm font-normal text-muted">({d.relation})</span>}</h2>
                <p className="text-sm text-muted">Died {date(d.death_date)} · Tithi: {deathTithiLabel(d.death_tithi, d.death_amanta_month)}</p>
              </div>
            </div>

            <div>
              <h3 className="font-medium">Ritual reminders</h3>
              <ul className="mt-2 space-y-1 text-sm">
                {d.reminders?.sort((a, b) => a.due_date.localeCompare(b.due_date)).map((r) => (
                  <li key={r.id} className="flex gap-3"><span className="w-28">{date(r.due_date)}</span><span>{REMINDER_LABEL[r.kind]}</span><span className="text-muted">{r.status}</span></li>
                ))}
              </ul>
            </div>

            <form action={saveMemorial} className="space-y-3 border-t border-line pt-4 text-sm">
              <h3 className="font-medium">Memorial page</h3>
              <input type="hidden" name="deceased_id" value={d.id} />
              <input type="hidden" name="name" value={d.name} />
              {memorial && <input type="hidden" name="id" value={memorial.id} />}
              {memorial && (
                <p>Link: <a className="text-accent underline" href={`/hi/memorial/${memorial.slug}`} target="_blank" rel="noreferrer">/hi/memorial/{memorial.slug}</a>
                  {" "}· {memorial.published ? `Published, free until ${date(memorial.expires_at)}` : "Draft"}</p>
              )}
              {!memorial && <label className="block">Name in English, for the link<input className="input" name="name_en" placeholder="e.g. Ramesh Sharma" /></label>}
              <label className="block">Life story<textarea className="input" name="life_story" rows={4} defaultValue={memorial?.life_story ?? ""} /></label>
              <label className="block">Photo<input className="input" type="file" name="photo" accept="image/*" /></label>
              <label className={`flex items-center gap-2 ${family.consent_memorial ? "" : "text-muted"}`}>
                <input type="checkbox" name="published" defaultChecked={memorial?.published} disabled={!family.consent_memorial} />
                Publish {family.consent_memorial ? "" : "(needs family consent, saved above)"}
              </label>
              <button className="btn btn-primary">{memorial ? "Save memorial" : "Create memorial"}</button>
            </form>

            {memorial?.condolences?.length ? (
              <div className="border-t border-line pt-4 text-sm">
                <h3 className="font-medium">Condolences</h3>
                <ul className="mt-2 space-y-2">
                  {memorial.condolences.map((c: { id: string; name: string; message: string; approved: boolean }) => (
                    <li key={c.id} className="flex flex-wrap items-start gap-3 rounded-lg bg-paper p-3">
                      <div className="flex-1"><p>{c.message}</p><p className="text-muted">— {c.name}</p></div>
                      {!c.approved && (
                        <form action={moderateCondolence}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="action" value="approve" /><button className="btn btn-primary btn-sm">Approve</button></form>
                      )}
                      <form action={moderateCondolence}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="action" value="delete" /><button className="btn btn-ghost btn-sm">Delete</button></form>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>
        );
      })}

      <form action={addDeceased} className="card grid gap-3 p-5 text-sm sm:grid-cols-4">
        <h2 className="text-lg font-semibold sm:col-span-4">Record a death</h2>
        <input type="hidden" name="family_id" value={family.id} />
        <label>Name<input className="input" name="name" required /></label>
        <label>Relation to contact<input className="input" name="relation" placeholder="e.g. father" /></label>
        <label>Date of birth<input className="input" type="date" name="birth_date" /></label>
        <label>Date of death<input className="input" type="date" name="death_date" required /></label>
        <p className="text-xs text-muted sm:col-span-3">The tithi is calculated for Chittorgarh sunrise. Terahvi, barsi and Pitru Paksha reminders are created automatically.</p>
        <button className="btn btn-primary">Save</button>
      </form>
    </div>
  );
}
