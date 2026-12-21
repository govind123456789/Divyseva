import type { Metadata } from "next";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import "../fonts";
import { SITE } from "@/lib/site";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home" });
  return {
    metadataBase: new URL(SITE.url),
    title: { default: locale === "hi" ? `${SITE.nameHi} | ${SITE.name}` : SITE.name, template: `%s | ${SITE.name}` },
    description: t("tagline"),
  };
}

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("nav");
  const f = await getTranslations("footer");
  const other = locale === "hi" ? "en" : "hi";

  return (
    <html lang={locale}>
      <body className="font-sans antialiased">
        <NextIntlClientProvider>
        <header className="border-b border-line bg-card/80 backdrop-blur sticky top-0 z-10">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
            <Link href="/" className="flex items-baseline gap-2">
              <span className="font-serif text-xl font-bold text-accent">{SITE.nameHi}</span>
              <span className="hidden text-sm text-muted sm:inline">{SITE.name}</span>
            </Link>
            <nav className="flex items-center gap-2 text-sm">
              <Link href="/" locale={other} className="rounded-md px-2 py-1 text-muted hover:text-ink">{t("switch")}</Link>
              <a href={`tel:${SITE.phone}`} className="btn btn-primary btn-md">{t("call")}</a>
            </nav>
          </div>
        </header>
        {children}
        <footer className="mt-16 border-t border-line py-8 text-center text-sm text-muted">
          <p>{f("rights")}</p>
          <p className="mt-1"><a href={`tel:${SITE.phone}`}>{SITE.phone}</a></p>
        </footer>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
