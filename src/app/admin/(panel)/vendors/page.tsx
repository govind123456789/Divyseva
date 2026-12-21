import { createClient } from "@/lib/supabase/server";
import { addVendor, toggleVendor } from "../../actions";
import { VENDOR_TYPES } from "@/lib/admin";
import { inr } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function Vendors() {
  const db = await createClient();
  const { data: vendors } = await db.from("vendors").select("*").order("type").order("name");
  const pandits = vendors?.filter((v) => v.type === "pandit" && v.active).length ?? 0;

  return (
    <div>
      <h1 className="text-2xl font-semibold">Vendors</h1>
      <p className="mt-1 text-sm text-muted">{pandits} active pandits (target: 15, with 2 backups per area)</p>
      <form action={addVendor} className="mt-4 flex flex-wrap items-end gap-2 text-sm">
        <label>Type<select className="input py-1" name="type">{VENDOR_TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
        <label>Name<input className="input py-1" name="name" required /></label>
        <label>Phone<input className="input py-1" name="phone" required /></label>
        <label>Area<input className="input py-1" name="area" /></label>
        <label>Rate (₹)<input className="input w-24 py-1" name="rate" type="number" min={0} /></label>
        <button className="btn btn-primary btn-md">Add</button>
      </form>
      <table className="mt-6 w-full text-sm">
        <thead className="text-left text-muted"><tr><th className="py-2">Type</th><th>Name</th><th>Phone</th><th>Area</th><th>Rate</th><th></th></tr></thead>
        <tbody>
          {vendors?.map((v) => (
            <tr key={v.id} className={`border-t border-line ${v.active ? "" : "text-muted line-through"}`}>
              <td className="py-2">{v.type}</td><td>{v.name}</td><td><a href={`tel:${v.phone}`}>{v.phone}</a></td>
              <td>{v.area ?? "—"}</td><td>{v.rate ? inr(v.rate) : "—"}</td>
              <td className="text-right">
                <form action={toggleVendor}>
                  <input type="hidden" name="id" value={v.id} />
                  <input type="hidden" name="active" value={String(!v.active)} />
                  <button className="text-xs underline">{v.active ? "Deactivate" : "Activate"}</button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
