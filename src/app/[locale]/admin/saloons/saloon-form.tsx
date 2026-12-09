"use client";

import { useLocale, useTranslations } from "next-intl";
import { Building2, LoaderCircle } from "lucide-react";
import type { Saloon } from "@/db/schema";
import type { FormState } from "@/lib/forms";
import { provinces } from "@/lib/provinces";
import { Link } from "@/i18n/navigation";
import { Field, FormSection } from "@/components/ui/field";
import { ImagePicker } from "@/components/ui/image-picker";
import { useFormAction } from "@/components/ui/use-form-action";

type Props = {
  action: (prev: FormState, data: FormData) => Promise<FormState>;
  saloon?: Saloon;
  username?: string;
  logoUrl?: string | null;
};

export function SaloonForm({ action, saloon, username, logoUrl = null }: Props) {
  const t = useTranslations();
  const locale = useLocale();
  const { state, onSubmit, pending } = useFormAction(action);
  const err = state.errors ?? {};
  const editing = !!saloon;

  const text = (name: keyof Saloon | "username", label: string, opts: { required?: boolean; hint?: string; type?: string; ltr?: boolean; full?: boolean } = {}) => (
    <Field
      name={name}
      label={label}
      required={opts.required}
      hint={opts.hint}
      error={err[name]}
      className={opts.full ? "sm:col-span-2" : ""}
    >
      {(p) => (
        <input
          {...p}
          type={opts.type ?? "text"}
          dir={opts.ltr ? "ltr" : undefined}
          defaultValue={name === "username" ? username : ((saloon?.[name as keyof Saloon] as string | null) ?? "")}
          required={opts.required}
          className={`input ${opts.ltr ? "rtl:text-right" : ""}`}
        />
      )}
    </Field>
  );

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <ImagePicker
        name="logo"
        removeName="removeLogo"
        current={logoUrl}
        shape="square"
        label={t("saloons.logo")}
        hint={t("users.photoHint")}
        chooseLabel={t("saloons.chooseLogo")}
        removeLabel={t("saloons.removeLogo")}
        error={err.logo}
        placeholder={
          <span className="flex size-24 items-center justify-center rounded-2xl bg-primary-50 text-primary-300 ring-4 ring-primary-50">
            <Building2 className="size-10" />
          </span>
        }
      />

      <FormSection title={t("saloons.details")}>
        {text("name", t("saloons.name"), { required: true })}
        {text("phone", t("saloons.phone"), { required: true, type: "tel", ltr: true })}
        {text("email", t("saloons.email"), { type: "email", ltr: true })}
        <Field name="province" label={t("saloons.province")} error={err.province}>
          {(p) => (
            <select {...p} defaultValue={saloon?.province ?? ""} className="input">
              <option value="">{t("saloons.selectProvince")}</option>
              {[...provinces]
                .sort((a, b) => (a[locale as "en"] ?? a.en).localeCompare(b[locale as "en"] ?? b.en, locale))
                .map((pr) => (
                  <option key={pr.code} value={pr.code}>
                    {pr[locale as "en"] ?? pr.en}
                  </option>
                ))}
            </select>
          )}
        </Field>
        <Field name="address" label={t("saloons.address")} required error={err.address} className="sm:col-span-2">
          {(p) => <textarea {...p} rows={2} required defaultValue={saloon?.address ?? ""} className="input" />}
        </Field>
      </FormSection>

      <FormSection title={t("saloons.account")}>
        {text("username", t("saloons.username"), { hint: t("saloons.usernameHint"), ltr: true })}
        <Field
          name="password"
          label={t("saloons.password")}
          hint={editing ? t("saloons.passwordEditHint") : t("saloons.passwordHint")}
          error={err.password}
        >
          {(p) => <input {...p} type="password" autoComplete="new-password" dir="ltr" className="input rtl:text-right" />}
        </Field>
      </FormSection>

      <FormSection title={t("saloons.owner")}>
        {text("ownerFirstName", t("saloons.ownerFirstName"))}
        {text("ownerLastName", t("saloons.ownerLastName"))}
        {text("ownerPhone", t("saloons.ownerPhone"), { type: "tel", ltr: true })}
        {text("ownerEmail", t("saloons.ownerEmail"), { type: "email", ltr: true })}
      </FormSection>

      <div className="flex justify-end gap-3">
        <Link href="/admin/saloons" className="btn-ghost">
          {t("common.cancel")}
        </Link>
        <button type="submit" disabled={pending} className="btn-primary min-w-28">
          {pending && <LoaderCircle className="size-4 animate-spin" />}
          {pending ? t("common.saving") : t("common.save")}
        </button>
      </div>
    </form>
  );
}
