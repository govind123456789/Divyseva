import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { createFamily } from "../../actions";
import { date } from "@/lib/admin";

export const dynamic = "force-dynamic";

export default async function Families({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const db = await createClient();
  let query = db.from("families").select("id, contact_name, phone, city, created_at, deceased(name)").order("created_at", { ascending: false }).limit(200);
  if (q) query = query.or(`contact_name.ilike.%${q.replace(/[%,()]/g, "")}%,phone.ilike.%${q.replace(/\D/g, "") || "_none_"}%`);
  const { data: families } = await query;

  return (
    <div>
      <h1 className="text-2xl font-semibold">Families</h1>
      <div className="mt-4 flex flex-wrap gap-4">
        <form className="flex gap-2">
          <input className="input" name="q" defaultValue={q} placeholder="Search name or phone" />
          <button className="btn btn-ghost">Search</button>
        </form>
        <form action={createFamily} className="flex flex-wrap gap-2">
          <input className="input w-40" name="contact_name" required placeholder="Contact name" />
          <input className="input w-36" name="phone" required placeholder="Phone" />
          <input className="input w-32" name="city" placeholder="City" />
          <button className="btn btn-primary">Add family</button>
        </form>
      </div>
      <table className="mt-6 w-full text-sm">
        <thead className="text-left text-muted"><tr><th className="py-2">Contact</th><th>Phone</th><th>City</th><th>Deceased</th><th>Added</th></tr></thead>
        <tbody>
          {families?.map((f) => (
            <tr key={f.id} className="border-t border-line">
              <td className="py-2"><Link className="underline" href={`/admin/families/${f.id}`}>{f.contact_name}</Link></td>
              <td>{f.phone}</td>
              <td>{f.city ?? "—"}</td>
              <td>{f.deceased?.map((d) => d.name).join(", ") || "—"}</td>
              <td>{date(f.created_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
