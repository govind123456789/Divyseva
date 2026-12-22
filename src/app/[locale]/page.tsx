import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { publicClient } from "@/lib/supabase/public";
import { EnquiryForm } from "@/components/EnquiryForm";
import { SITE, inr, waLink } from "@/lib/site";

// Prices refresh every 5 minutes.
export const revalidate = 300;

type Package = { id: string; tier: string; name_hi: string; name_en: string; inclusions_hi: string[]; inclusions_en: string[]; price: number };

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");
  const e = await getTranslations("enquiry");
  const hi = locale === "hi";

  // Without a database (e.g. a build with no Supabase settings) the page still renders,
  // and asks visitors to call for prices instead of showing an empty grid.
  const supabase = publicClient();
  const res = supabase ? await supabase.from("packages").select("*").eq("active", true).order("sort") : null;
  if (res?.error) console.warn("[divya-seva] Could not load packages:", res.error.message);
  const packages = (res?.data ?? []) as Package[];
  const trust = t.raw("trust") as string[];

  return (
    <main>
      <section className="mx-auto max-w-5xl px-4 pb-12 pt-14 text-center">
        <h1 className="font-serif text-3xl font-bold leading-snug sm:text-5xl">{t("tagline")}</h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-muted">{t("sub")}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a className="btn btn-primary btn-lg" href={`tel:${SITE.phone}`}>{t("ctaCall")}</a>
          <a className="btn btn-ghost btn-lg" href={waLink(hi ? "नमस्ते, मुझे सहायता चाहिए।" : "Hello, I need help.")}>{t("ctaWhatsapp")}</a>
        </div>
        <p className="mt-4 text-sm text-muted">● {t("available")}</p>
      </section>

      <section id="packages" className="mx-auto max-w-5xl px-4 py-10">
        <h2 className="font-serif text-2xl font-bold">{t("packagesTitle")}</h2>
        <p className="mt-1 text-muted">{t("packagesSub")}</p>
        {!packages.length && <p className="card mt-6 p-5">{t("pricesOnCall")} <a className="text-accent underline" href={`tel:${SITE.phone}`}>{SITE.phone}</a></p>}
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {packages.map((p) => (
            <div key={p.id} className={`card flex flex-col p-5 ${p.tier === "standard" ? "border-accent" : ""}`}>
              <h3 className="text-lg font-semibold">{hi ? p.name_hi : p.name_en}</h3>
              <p className="mt-2 text-3xl font-bold text-accent">{inr(p.price)}</p>
              <ul className="mt-4 flex-1 space-y-2 text-sm">
                {(hi ? p.inclusions_hi : p.inclusions_en).map((i) => <li key={i} className="flex gap-2"><span className="text-accent">✓</span>{i}</li>)}
              </ul>
              <a href={`?pkg=${p.id}#enquiry`} className="btn btn-ghost mt-5">{t("choose")}</a>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-10">
        <h2 className="font-serif text-2xl font-bold">{t("ritualsTitle")}</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {(["terahvi", "barsi", "memorial"] as const).map((k) => (
            <div key={k} className="card p-5">
              <h3 className="font-semibold">{t(`rituals.${k}.t`)}</h3>
              <p className="mt-2 text-sm text-muted">{t(`rituals.${k}.d`)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-10">
        <h2 className="font-serif text-2xl font-bold">{t("trustTitle")}</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {trust.map((x) => <li key={x} className="card px-4 py-3">{x}</li>)}
        </ul>
      </section>

      <section id="enquiry" className="mx-auto max-w-3xl scroll-mt-20 px-4 py-10">
        <h2 className="mb-4 font-serif text-2xl font-bold">{e("title")}</h2>
        <Suspense>
          <EnquiryForm packages={packages.map((p) => ({ id: p.id, name: `${hi ? p.name_hi : p.name_en} (${inr(p.price)})` }))} />
        </Suspense>
      </section>
    </main>
  );
}
