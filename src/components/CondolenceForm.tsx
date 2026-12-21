"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { submitCondolence, type FormState } from "@/app/[locale]/actions";

export function CondolenceForm({ memorialId }: { memorialId: string }) {
  const t = useTranslations("memorial");
  const [state, action, pending] = useActionState<FormState, FormData>(submitCondolence, null);
  if (state?.ok) return <p className="card p-4 text-ok" role="status">{t("sent")}</p>;
  const v = state?.values ?? {};
  return (
    <form action={action} key={JSON.stringify(v)} className="card space-y-3 p-5">
      <h3 className="font-semibold">{t("write")}</h3>
      <input type="hidden" name="memorial_id" value={memorialId} />
      <div>
        <label className="label" htmlFor="c-name">{t("yourName")}</label>
        <input className="input" id="c-name" name="name" required maxLength={80} defaultValue={v.name} />
      </div>
      <div>
        <label className="label" htmlFor="c-msg">{t("yourMessage")}</label>
        <textarea className="input" id="c-msg" name="message" required rows={3} maxLength={1000} defaultValue={v.message} />
      </div>
      {state?.error && <p className="alert-error" role="alert">{t("error")}</p>}
      <button className="btn btn-primary" disabled={pending}>{t("send")}</button>
    </form>
  );
}
