"use client";

import { useTranslations } from "next-intl";
import { LoaderCircle } from "lucide-react";
import type { FormState } from "@/lib/forms";
import { Link } from "@/i18n/navigation";
import { Avatar } from "@/components/ui/avatar";
import { Field, FormSection } from "@/components/ui/field";
import { ImagePicker } from "@/components/ui/image-picker";
import { useFormAction } from "@/components/ui/use-form-action";

type Props = {
  action: (prev: FormState, data: FormData) => Promise<FormState>;
  user?: { firstName: string; lastName: string; username: string; email: string | null; photoUrl: string | null };
};

export function UserForm({ action, user }: Props) {
  const t = useTranslations();
  const { state, onSubmit, pending } = useFormAction(action);
  const err = state.errors ?? {};
  const editing = !!user;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <ImagePicker
        name="photo"
        removeName="removePhoto"
        current={user?.photoUrl ?? null}
        label={t("users.photo")}
        hint={t("users.photoHint")}
        chooseLabel={t("users.changePhoto")}
        removeLabel={t("users.removePhoto")}
        error={err.photo}
        placeholder={<Avatar name={`${user?.firstName ?? "?"} ${user?.lastName ?? ""}`} className="size-24 text-2xl ring-4 ring-primary-50" />}
      />

      <FormSection title={t("users.title")}>
        <Field name="firstName" label={t("users.firstName")} required error={err.firstName}>
          {(p) => <input {...p} required defaultValue={user?.firstName} className="input" />}
        </Field>
        <Field name="lastName" label={t("users.lastName")} required error={err.lastName}>
          {(p) => <input {...p} required defaultValue={user?.lastName} className="input" />}
        </Field>
        <Field name="username" label={t("users.username")} required error={err.username}>
          {(p) => (
            <input
              {...p}
              required
              dir="ltr"
              autoCapitalize="none"
              spellCheck={false}
              defaultValue={user?.username}
              className="input rtl:text-right"
            />
          )}
        </Field>
        <Field name="email" label={t("users.email")} error={err.email}>
          {(p) => <input {...p} type="email" dir="ltr" defaultValue={user?.email ?? ""} className="input rtl:text-right" />}
        </Field>
        <Field
          name="password"
          label={t("users.password")}
          required={!editing}
          hint={editing ? t("users.passwordEditHint") : undefined}
          error={err.password}
        >
          {(p) => <input {...p} type="password" autoComplete="new-password" dir="ltr" className="input rtl:text-right" />}
        </Field>
      </FormSection>

      <div className="flex justify-end gap-3">
        <Link href="/admin/users" className="btn-ghost">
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
