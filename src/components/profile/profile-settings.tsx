"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { Info, KeyRound, LoaderCircle } from "lucide-react";
import { changePassword, updateProfile } from "@/lib/profile-actions";
import { Avatar } from "@/components/ui/avatar";
import { Field, FormSection } from "@/components/ui/field";
import { ImagePicker } from "@/components/ui/image-picker";
import { useFormAction } from "@/components/ui/use-form-action";

export type ProfileUser = {
  firstName: string;
  lastName: string;
  email: string | null;
  username: string;
  photoUrl: string | null;
  roleLabel: string;
  memberSince: string;
  lastLogin: string;
};

type Props = { user: ProfileUser; canEditDetails: boolean; /** Who manages the details when the user cannot edit them. */ managedBy: "system" | "saloon" };

export function ProfileSettings({ user, canEditDetails, managedBy }: Props) {
  const t = useTranslations();
  const name = `${user.firstName} ${user.lastName}`.trim();

  return (
    <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
      <aside className="card h-fit overflow-hidden">
        <div className="h-20 bg-gradient-to-br from-primary to-primary-800" />
        <div className="-mt-12 flex flex-col items-center px-5 pb-6 text-center">
          <Avatar src={user.photoUrl} name={name} className="size-24 text-2xl ring-4 ring-white" />
          <p className="mt-3 text-lg font-semibold text-slate-900">{name}</p>
          <span className="mt-1 rounded-full bg-secondary-50 px-2.5 py-0.5 text-xs font-medium text-secondary-700">{user.roleLabel}</span>
        </div>
        <dl className="space-y-3 border-t border-slate-100 p-5 text-sm">
          {[
            [t("profile.username"), <bdi key="u" dir="ltr">{user.username}</bdi>],
            [t("profile.memberSince"), user.memberSince],
            [t("profile.lastLogin"), user.lastLogin],
          ].map(([label, value]) => (
            <div key={String(label)} className="flex justify-between gap-3">
              <dt className="text-slate-500">{label}</dt>
              <dd className="text-end font-medium text-slate-800">{value}</dd>
            </div>
          ))}
        </dl>
      </aside>

      <div className="space-y-6">
        <DetailsForm user={user} canEditDetails={canEditDetails} managedBy={managedBy} />
        <PasswordForm />
      </div>
    </div>
  );
}

function DetailsForm({ user, canEditDetails, managedBy }: Props) {
  const t = useTranslations();
  const { state, onSubmit, pending } = useFormAction(updateProfile);
  const err = state.errors ?? {};

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <ImagePicker
        name="photo"
        removeName="removePhoto"
        current={user.photoUrl}
        label={t("users.photo")}
        hint={t("users.photoHint")}
        chooseLabel={t("users.changePhoto")}
        removeLabel={t("users.removePhoto")}
        error={err.photo}
        placeholder={<Avatar name={`${user.firstName} ${user.lastName}`} className="size-24 text-2xl ring-4 ring-primary-50" />}
      />

      <FormSection title={t("profile.personal")}>
        {canEditDetails ? (
          <>
            <Field name="firstName" label={t("users.firstName")} required error={err.firstName}>
              {(p) => <input {...p} required defaultValue={user.firstName} className="input" />}
            </Field>
            <Field name="lastName" label={t("users.lastName")} required error={err.lastName}>
              {(p) => <input {...p} required defaultValue={user.lastName} className="input" />}
            </Field>
            <Field name="email" label={t("users.email")} error={err.email} className="sm:col-span-2">
              {(p) => <input {...p} type="email" dir="ltr" defaultValue={user.email ?? ""} className="input rtl:text-right" />}
            </Field>
          </>
        ) : (
          <p className="flex items-start gap-2 rounded-lg bg-primary-50 p-3 text-sm text-primary-700 sm:col-span-2">
            <Info className="mt-0.5 size-4 shrink-0" />
            {managedBy === "system" ? t("profile.managedBySystem") : t("profile.managedBySaloon")}
          </p>
        )}
        <div className="flex justify-end sm:col-span-2">
          <button type="submit" disabled={pending} className="btn-primary min-w-28">
            {pending && <LoaderCircle className="size-4 animate-spin" />}
            {pending ? t("common.saving") : t("common.save")}
          </button>
        </div>
      </FormSection>
    </form>
  );
}

function PasswordForm() {
  const t = useTranslations();
  const { state, onSubmit, pending } = useFormAction(changePassword);
  const err = state.errors ?? {};
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) form.current?.reset();
  }, [state]);

  const password = (name: "currentPassword" | "newPassword" | "confirmPassword", autoComplete: string, full = false) => (
    <Field name={name} label={t(`profile.${name}`)} required error={err[name]} className={full ? "sm:col-span-2" : ""}>
      {(p) => <input {...p} type="password" required autoComplete={autoComplete} dir="ltr" className="input rtl:text-right" />}
    </Field>
  );

  return (
    <form ref={form} onSubmit={onSubmit} noValidate>
      <FormSection title={t("profile.security")}>
        <p className="-mt-3 flex items-start gap-2 text-sm text-slate-500 sm:col-span-2">
          <KeyRound className="mt-0.5 size-4 shrink-0 text-secondary" />
          {t("profile.securityHint")}
        </p>
        {password("currentPassword", "current-password", true)}
        {password("newPassword", "new-password")}
        {password("confirmPassword", "new-password")}
        <div className="flex justify-end sm:col-span-2">
          <button type="submit" disabled={pending} className="btn-secondary">
            {pending && <LoaderCircle className="size-4 animate-spin" />}
            {t("profile.changePassword")}
          </button>
        </div>
      </FormSection>
    </form>
  );
}
