import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { CondolenceForm } from "@/components/CondolenceForm";
import { Mandana } from "@/components/Mandana";
import { SITE, photoUrl, waLink } from "@/lib/site";

type Memorial = { id: string; slug: string; life_story: string | null; name: string; photo_path: string | null; birth_date: string | null; death_date: string };

async function getMemorial(slug: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("public_memorials").select("*").eq("slug", slug).maybeSingle();
  return data as Memorial | null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const m = await getMemorial(slug);
  if (!m) return {};
  const photo = photoUrl(m.photo_path);
  return {
    title: `${m.name}: विनम्र श्रद्धांजलि`,
    description: m.life_story?.slice(0, 150) ?? undefined,
    openGraph: { title: `${m.name}: विनम्र श्रद्धांजलि`, images: photo ? [photo] : undefined },
    robots: { index: false },
  };
}

function fmt(d: string | null, locale: string) {
  if (!d) return null;
  return new Date(d + "T00:00:00").toLocaleDateString(locale === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "long", year: "numeric" });
}

export default async function MemorialPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const m = await getMemorial(slug);
  if (!m) notFound();
  const t = await getTranslations("memorial");

  const supabase = await createClient();
  const { data: condolences } = await supabase
    .from("condolences").select("id, name, message, created_at")
    .eq("memorial_id", m.id).order("created_at", { ascending: false });

  const photo = photoUrl(m.photo_path);
  const url = `${SITE.url}/${locale}/memorial/${m.slug}`;
  const born = fmt(m.birth_date, locale);

  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <div className="text-center">
        <p className="text-sm uppercase tracking-widest text-muted">{t("inLovingMemory")}</p>
        {/* A generative Mandana, unique to this memorial, framing the portrait. */}
        <div className="relative mx-auto mt-4 aspect-square w-full max-w-[22rem] text-accent">
          <Mandana seed={m.slug} className="absolute inset-0 h-full w-full opacity-80" />
          {photo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt={m.name} className="absolute left-1/2 top-1/2 h-[46%] w-[46%] -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-paper object-cover shadow" />
          )}
        </div>
        <h1 className="mt-4 font-serif text-4xl font-bold">{m.name}</h1>
        <p className="mt-2 text-muted">{born ? `${born} – ` : ""}{fmt(m.death_date, locale)}</p>
        <a className="btn btn-ghost mt-5" href={waLink(`${m.name} – ${t("inLovingMemory")}\n${url}`, "")}>{t("share")}</a>
      </div>

      {m.life_story && <div className="card mt-10 whitespace-pre-line p-6 leading-relaxed">{m.life_story}</div>}

      <section className="mt-10">
        <h2 className="font-serif text-2xl font-bold">{t("condolences")}</h2>
        <div className="mt-4 space-y-3">
          {condolences?.length ? condolences.map((c) => (
            <div key={c.id} className="card p-4">
              <p className="whitespace-pre-line">{c.message}</p>
              <p className="mt-2 text-sm text-muted">— {c.name}</p>
            </div>
          )) : <p className="text-muted">{t("noCondolences")}</p>}
        </div>
        <div className="mt-6"><CondolenceForm memorialId={m.id} /></div>
      </section>
    </main>
  );
}
