"use client";

import { useTranslations } from "next-intl";
import { LoaderCircle } from "lucide-react";
import type { FormState } from "@/lib/forms";
import { MAX_AGE, MEMBER_KINDS, MIN_AGE, type MemberKind } from "@/lib/members";
import { Link } from "@/i18n/navigation";
import { Avatar } from "@/components/ui/avatar";
import { Field, FormSection } from "@/components/ui/field";
import { ImagePicker } from "@/components/ui/image-picker";
import { useFormAction } from "@/components/ui/use-form-action";

export type MemberFormValues = {
  firstName: string;
  lastName: string;
  username: string;
  email: string | null;
  phone: string | null;
  age: number | null;
  photoUrl: string | null;
};

type Props = {
  kind: MemberKind;
  action: (prev: FormState, data: FormData) => Promise<FormState>;
  member?: MemberFormValues;
};

/** Add/edit form for a saloon's users, customers and players. */
export function MemberForm({ kind, action, member }: Props) {
  const t = useTranslations();
  const { state, onSubmit, pending } = useFormAction(action);
  const err = state.errors ?? {};
  const editing = !!member;
  const fields = MEMBER_KINDS[kind];
  const name = member ? `${member.firstName} ${member.lastName}`.trim() : "?";

  const ltrInput = "input rtl:text-right";

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <ImagePicker
        name="photo"
        removeName="removePhoto"
        current={member?.photoUrl ?? null}
        label={t("users.photo")}
        hint={t("users.photoHint")}
        chooseLabel={t("users.changePhoto")}
        removeLabel={t("users.removePhoto")}
        error={err.photo}
        placeholder={<Avatar name={name} className="size-24 text-2xl ring-4 ring-primary-50" />}
      />

      <FormSection title={t("members.details")}>
        {fields.fullName ? (
          <Field name="fullName" label={t("members.fullName")} required error={err.fullName} className="sm:col-span-2">
            {(p) => <input {...p} required maxLength={160} defaultValue={member?.firstName} className="input" />}
          </Field>
        ) : (
          <>
            <Field name="firstName" label={t("users.firstName")} required error={err.firstName}>
              {(p) => <input {...p} required maxLength={80} defaultValue={member?.firstName} className="input" />}
            </Field>
            <Field name="lastName" label={t("users.lastName")} required error={err.lastName}>
              {(p) => <input {...p} required maxLength={80} defaultValue={member?.lastName} className="input" />}
            </Field>
          </>
        )}
        {fields.phone && (
          <Field name="phone" label={t("members.phone")} error={err.phone}>
            {(p) => <input {...p} type="tel" dir="ltr" defaultValue={member?.phone ?? ""} className={ltrInput} />}
          </Field>
        )}
        {fields.age && (
          <Field name="age" label={t("members.age")} error={err.age}>
            {(p) => (
              <input
                {...p}
                type="number"
                inputMode="numeric"
                min={MIN_AGE}
                max={MAX_AGE}
                dir="ltr"
                defaultValue={member?.age ?? ""}
                className={ltrInput}
              />
            )}
          </Field>
        )}
        {fields.email && (
          <Field name="email" label={t("users.email")} error={err.email} className="sm:col-span-2">
            {(p) => <input {...p} type="email" dir="ltr" defaultValue={member?.email ?? ""} className={ltrInput} />}
          </Field>
        )}
      </FormSection>

      <FormSection title={t("members.account")}>
        <Field
          name="username"
          label={t("users.username")}
          required={!fields.fullName}
          hint={fields.fullName ? t("members.usernameHint") : undefined}
          error={err.username}
        >
          {(p) => (
            <input
              {...p}
              required={!fields.fullName}
              dir="ltr"
              autoCapitalize="none"
              spellCheck={false}
              autoComplete="off"
              defaultValue={member?.username}
              className={ltrInput}
            />
          )}
        </Field>
        <Field
          name="password"
          label={t("users.password")}
          required={!editing}
          hint={editing ? t("users.passwordEditHint") : t("members.passwordHint")}
          error={err.password}
        >
          {(p) => <input {...p} type="password" autoComplete="new-password" dir="ltr" className={ltrInput} />}
        </Field>
      </FormSection>

      <div className="flex justify-end gap-3">
        <Link href={`/saloon/${kind}`} className="btn-ghost">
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
