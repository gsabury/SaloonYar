"use client";

/* eslint-disable @next/next/no-img-element -- previews of the built-in brand images */
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { LoaderCircle, RotateCcw } from "lucide-react";
import { languages } from "@/i18n/config";
import type { ErrorKey, FormState } from "@/lib/forms";
import { Field, FormSection } from "@/components/ui/field";
import { ImagePicker } from "@/components/ui/image-picker";
import { useFormAction } from "@/components/ui/use-form-action";

type Props = {
  action: (prev: FormState, data: FormData) => Promise<FormState>;
  values: {
    appName: Record<string, string>;
    primaryColor: string;
    secondaryColor: string;
    logoUrl: string | null;
    faviconUrl: string | null;
  };
  defaults: { primaryColor: string; secondaryColor: string; logo: string; favicon: string };
};

const HEX = /^#[0-9a-f]{6}$/i;

export function SettingsForm({ action, values, defaults }: Props) {
  const t = useTranslations();
  const { state, onSubmit, pending } = useFormAction(action);
  const err = state.errors ?? {};
  const [primary, setPrimary] = useState(values.primaryColor);
  const [secondary, setSecondary] = useState(values.secondaryColor);

  // Preview the colors on the whole page while choosing. Leaving the page without
  // saving goes back to the saved colors (after saving, the layout sets the new ones).
  useEffect(() => {
    const root = document.documentElement.style;
    if (HEX.test(primary)) root.setProperty("--brand-primary", primary);
    if (HEX.test(secondary)) root.setProperty("--brand-secondary", secondary);
  }, [primary, secondary]);
  useEffect(() => {
    const root = document.documentElement.style;
    const saved = [root.getPropertyValue("--brand-primary"), root.getPropertyValue("--brand-secondary")];
    return () => {
      root.setProperty("--brand-primary", saved[0]);
      root.setProperty("--brand-secondary", saved[1]);
    };
  }, []);

  const defaultImage = (src: string) => (
    <span className="relative flex size-24 items-center justify-center rounded-2xl bg-white p-2 ring-4 ring-primary-50">
      <img src={src} alt="" className="max-h-full max-w-full object-contain" />
      <span className="absolute -bottom-2 rounded-full bg-slate-700 px-2 py-0.5 text-[10px] text-white">{t("settings.usingDefault")}</span>
    </span>
  );

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <ImagePicker
          name="logo"
          removeName="remove_logo"
          current={values.logoUrl}
          shape="square"
          label={t("settings.logo")}
          hint={t("settings.logoHint")}
          chooseLabel={t("settings.chooseImage")}
          removeLabel={t("settings.removeImage")}
          error={err.logo}
          placeholder={defaultImage(defaults.logo)}
        />
        <ImagePicker
          name="favicon"
          removeName="remove_favicon"
          current={values.faviconUrl}
          shape="square"
          label={t("settings.favicon")}
          hint={t("settings.faviconHint")}
          chooseLabel={t("settings.chooseImage")}
          removeLabel={t("settings.removeImage")}
          error={err.favicon}
          placeholder={defaultImage(defaults.favicon)}
        />
      </div>

      <FormSection title={t("settings.appTitle")}>
        <p className="-mt-3 text-sm text-slate-500 sm:col-span-2">{t("settings.appTitleHint")}</p>
        {languages.map((l) => (
          <Field key={l.code} name={`appName_${l.code}`} label={l.name} required error={err[`appName_${l.code}`]}>
            {(p) => <input {...p} required dir={l.dir} maxLength={60} defaultValue={values.appName[l.code] ?? ""} className="input" />}
          </Field>
        ))}
      </FormSection>

      <FormSection title={t("settings.colors")}>
        <ColorField name="primaryColor" label={t("settings.primaryColor")} hint={t("settings.primaryHint")} value={primary} onChange={setPrimary} error={err.primaryColor} />
        <ColorField name="secondaryColor" label={t("settings.secondaryColor")} hint={t("settings.secondaryHint")} value={secondary} onChange={setSecondary} error={err.secondaryColor} />

        <div className="rounded-xl border border-slate-200 p-4 sm:col-span-2">
          <p className="mb-3 text-xs font-medium tracking-wider text-slate-500 uppercase">{t("settings.preview")}</p>
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-medium text-white">{t("common.save")}</span>
            <span className="flex h-10 items-center rounded-lg bg-secondary px-4 text-sm font-medium text-white">{t("saloons.add")}</span>
            <span className="rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary">{t("common.active")}</span>
            <span className="rounded-full bg-secondary-50 px-3 py-1 text-xs font-medium text-secondary-700">{t("roles.super_admin")}</span>
            <span className="text-sm text-slate-500">{t("settings.previewText")}</span>
          </div>
        </div>

        <div className="sm:col-span-2">
          <button
            type="button"
            onClick={() => {
              setPrimary(defaults.primaryColor);
              setSecondary(defaults.secondaryColor);
            }}
            className="btn-ghost"
          >
            <RotateCcw className="size-4" />
            {t("settings.restoreColors")}
          </button>
        </div>
      </FormSection>

      <div className="flex justify-end">
        <button type="submit" disabled={pending} className="btn-primary min-w-32">
          {pending && <LoaderCircle className="size-4 animate-spin" />}
          {pending ? t("common.saving") : t("common.save")}
        </button>
      </div>
    </form>
  );
}

function ColorField({
  name,
  label,
  hint,
  value,
  onChange,
  error,
}: {
  name: string;
  label: string;
  hint: string;
  value: string;
  onChange: (v: string) => void;
  error?: ErrorKey;
}) {
  return (
    <Field name={name} label={label} hint={hint} error={error}>
      {(p) => (
        <div className="flex gap-2">
          <input
            type="color"
            value={HEX.test(value) ? value : "#000000"}
            onChange={(e) => onChange(e.target.value)}
            aria-label={label}
            className="h-10 w-14 cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
          />
          <input
            {...p}
            value={value}
            onChange={(e) => onChange(e.target.value.trim())}
            dir="ltr"
            maxLength={7}
            spellCheck={false}
            className="input font-mono uppercase rtl:text-right"
          />
        </div>
      )}
    </Field>
  );
}
