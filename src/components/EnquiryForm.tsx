"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { submitEnquiry, type FormState } from "@/app/[locale]/actions";
import { waLink } from "@/lib/site";

type Pkg = { id: string; name: string };

export function EnquiryForm({ packages }: { packages: Pkg[] }) {
  const t = useTranslations("enquiry");
  const selected = useSearchParams().get("pkg") ?? "";
  const [state, action, pending] = useActionState<FormState, FormData>(submitEnquiry, null);

  if (state?.ok) {
    return (
      <div className="card p-6 text-center" role="status">
        <p className="text-lg font-medium text-ok">{t("thanks")}</p>
        <a className="btn btn-ghost mt-4" href={waLink("नमस्ते, मैंने वेबसाइट पर अनुरोध भेजा है।")}>{t("thanksWa")}</a>
      </div>
    );
  }

  const services = ["antim_yatra", "terahvi", "shraddh", "puja", "other"] as const;
  // React resets the form after each submit; refill it from the returned values on an error.
  const v = state?.values ?? {};
  return (
    <form action={action} key={JSON.stringify(v)} className="card grid gap-4 p-6 sm:grid-cols-2">
      <div>
        <label className="label" htmlFor="name">{t("name")}</label>
        <input className="input" id="name" name="name" required maxLength={120} autoComplete="name" defaultValue={v.name} />
      </div>
      <div>
        <label className="label" htmlFor="phone">{t("phone")}</label>
        <input className="input" id="phone" name="phone" required inputMode="tel" autoComplete="tel" placeholder="98xxxxxxxx" defaultValue={v.phone} />
      </div>
      <div>
        <label className="label" htmlFor="service">{t("service")}</label>
        <select className="input" id="service" name="service" defaultValue={v.service ?? "antim_yatra"}>
          {services.map((s) => <option key={s} value={s}>{t(`services.${s}`)}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="package_id">{t("package")}</label>
        <select className="input" id="package_id" name="package_id" defaultValue={v.package_id ?? selected} key={selected}>
          <option value="">{t("noPackage")}</option>
          {packages.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="city">{t("city")}</label>
        <input className="input" id="city" name="city" maxLength={80} defaultValue={v.city} />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="message">{t("message")}</label>
        <textarea className="input" id="message" name="message" rows={3} maxLength={1000} defaultValue={v.message} />
      </div>
      {state?.error && <p className="alert-error sm:col-span-2" role="alert">{t("error")}</p>}
      <button className="btn btn-primary sm:col-span-2" disabled={pending}>{pending ? "…" : t("submit")}</button>
    </form>
  );
}
