import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "../actions";

const NAV = [
  ["/admin", "Dashboard"],
  ["/admin/leads", "Leads"],
  ["/admin/bookings", "Bookings"],
  ["/admin/families", "Families"],
  ["/admin/reminders", "Reminders"],
  ["/admin/vendors", "Vendors"],
] as const;

export default async function Panel({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/admin/login?error=notadmin");

  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
          <Link href="/admin" className="font-serif text-lg font-bold text-accent">दिव्य सेवा</Link>
          <nav className="flex flex-wrap gap-1 text-sm">
            {NAV.map(([href, label]) => (
              <Link key={href} href={href} className="rounded-md px-2.5 py-1.5 hover:bg-accent-soft">{label}</Link>
            ))}
          </nav>
          <form action={signOut} className="ml-auto">
            <button className="text-sm text-muted hover:text-ink">Sign out</button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}
