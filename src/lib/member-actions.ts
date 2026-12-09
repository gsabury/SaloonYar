"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getLocale, getTranslations } from "next-intl/server";
import { z } from "zod";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { requirePermission, type CurrentUser } from "@/lib/auth";
import { setFlash } from "@/lib/flash";
import {
  fieldErrors,
  isUniqueViolation,
  isUuid,
  optionalEmail,
  optionalPassword,
  optionalPhone,
  optionalText,
  requiredText,
  USERNAME_RE,
  type ErrorKey,
  type FormState,
} from "@/lib/forms";
import { isMemberKind, MAX_AGE, MEMBER_KINDS, MIN_AGE, type MemberKind } from "@/lib/members";
import { hashPassword } from "@/lib/password";
import { deleteUpload, savePhoto } from "@/lib/uploads";
import { usernameTaken } from "@/lib/usernames";
import { redirect } from "@/i18n/navigation";

/** Checks the kind and the permission, and returns the signed-in saloon staff member. */
async function authorize(kind: MemberKind): Promise<CurrentUser & { saloonId: string }> {
  if (!isMemberKind(kind)) throw new Error("Unknown member kind");
  const me = await requirePermission(MEMBER_KINDS[kind].permission);
  if (!me.saloonId) throw new Error("Saloon staff without a saloon");
  return me as CurrentUser & { saloonId: string };
}

/** Only this saloon's accounts of this kind can be touched. */
const scoped = (kind: MemberKind, saloonId: string, id: string) =>
  and(eq(users.id, id), eq(users.saloonId, saloonId), eq(users.role, MEMBER_KINDS[kind].role));

const usernameField = requiredText(60).pipe(z.string().regex(USERNAME_RE, "invalidUsername"));
const optionalUsername = optionalText(60).pipe(z.string().regex(USERNAME_RE, "invalidUsername").optional());
const optionalAge = z.preprocess(
  (v) => (typeof v === "string" && v.trim() !== "" ? Number(v) : undefined),
  z.number("invalidAge").int("invalidAge").min(MIN_AGE, "invalidAge").max(MAX_AGE, "invalidAge").optional(),
);

const staffSchema = z.object({
  firstName: requiredText(80),
  lastName: requiredText(80),
  username: usernameField,
  email: optionalEmail,
  password: optionalPassword,
});

const memberSchema = z.object({
  fullName: requiredText(160),
  phone: optionalPhone,
  // Like saloons, the phone number is used when no username is given.
  username: optionalUsername,
  age: optionalAge,
  password: optionalPassword,
});

type Values = {
  firstName: string;
  lastName: string;
  username: string;
  email: string | null;
  phone: string | null;
  age: number | null;
  password?: string;
};

/** Validates the form for this kind and maps it onto `users` columns. */
function parse(kind: MemberKind, formData: FormData): { values?: Values; errors: Record<string, ErrorKey> } {
  const input = Object.fromEntries(formData);
  const fields = MEMBER_KINDS[kind];

  if (!fields.fullName) {
    const parsed = staffSchema.safeParse(input);
    if (!parsed.success) return { errors: fieldErrors(parsed.error) };
    const { email, ...rest } = parsed.data;
    return { values: { ...rest, email: email ?? null, phone: null, age: null }, errors: {} };
  }

  const parsed = memberSchema.safeParse(input);
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const { fullName, phone, username, age, password } = parsed.data;
  const login = username ?? phone?.replace(/[\s-]/g, "");
  if (!login) return { errors: { username: "required" } };
  return {
    values: {
      firstName: fullName,
      lastName: "",
      username: login,
      email: null,
      phone: phone ?? null,
      age: fields.age ? (age ?? null) : null,
      password,
    },
    errors: {},
  };
}

function photoFile(formData: FormData): File | null {
  const f = formData.get("photo");
  return f instanceof File && f.size > 0 ? f : null;
}

const listPath = (kind: MemberKind) => `/saloon/${kind}`;

export async function createMember(kind: MemberKind, _prev: FormState, formData: FormData): Promise<FormState> {
  const me = await authorize(kind);
  const t = await getTranslations();

  const { values, errors } = parse(kind, formData);
  if (!formData.get("password")) errors.password ??= "required";
  if (!values || Object.keys(errors).length) return { errors, message: t("errors.fixErrors") };

  const { password, ...data } = values;
  if (await usernameTaken(data.username)) return { errors: { username: "usernameTaken" }, message: t("errors.fixErrors") };

  let photo: string | undefined;
  const file = photoFile(formData);
  if (file) {
    const saved = await savePhoto(file, "avatars");
    if ("error" in saved) return { errors: { photo: saved.error }, message: t("errors.fixErrors") };
    photo = saved.path;
  }

  try {
    await db.insert(users).values({
      ...data,
      role: MEMBER_KINDS[kind].role,
      saloonId: me.saloonId,
      photo,
      passwordHash: await hashPassword(password!),
    });
  } catch (e) {
    await deleteUpload(photo);
    if (isUniqueViolation(e)) return { errors: { username: "usernameTaken" }, message: t("errors.fixErrors") };
    throw e;
  }

  revalidatePath("/[locale]/saloon", "layout");
  await setFlash(t(`members.${kind}.created`));
  return redirect({ href: listPath(kind), locale: await getLocale() });
}

export async function updateMember(kind: MemberKind, id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const me = await authorize(kind);
  const t = await getTranslations();
  if (!isUuid(id)) return { message: t("errors.notFound") };

  const [existing] = await db.select({ photo: users.photo }).from(users).where(scoped(kind, me.saloonId, id));
  if (!existing) return { message: t("errors.notFound") };

  const { values, errors } = parse(kind, formData);
  if (!values) return { errors, message: t("errors.fixErrors") };
  const { password, ...data } = values;
  if (await usernameTaken(data.username, id)) return { errors: { username: "usernameTaken" }, message: t("errors.fixErrors") };

  let photo = existing.photo;
  const file = photoFile(formData);
  if (file) {
    const saved = await savePhoto(file, "avatars");
    if ("error" in saved) return { errors: { photo: saved.error }, message: t("errors.fixErrors") };
    photo = saved.path;
  } else if (formData.get("removePhoto") === "1") {
    photo = null;
  }

  try {
    await db
      .update(users)
      .set({ ...data, photo, ...(password ? { passwordHash: await hashPassword(password) } : {}) })
      .where(scoped(kind, me.saloonId, id));
  } catch (e) {
    if (photo !== existing.photo) await deleteUpload(photo);
    if (isUniqueViolation(e)) return { errors: { username: "usernameTaken" }, message: t("errors.fixErrors") };
    throw e;
  }

  if (photo !== existing.photo) await deleteUpload(existing.photo);
  // A new password signs the account out everywhere.
  if (password) await db.delete(sessions).where(eq(sessions.userId, id));

  revalidatePath("/[locale]/saloon", "layout");
  await setFlash(t(`members.${kind}.updated`));
  return redirect({ href: listPath(kind), locale: await getLocale() });
}

export async function setMemberActive(kind: MemberKind, id: string, active: boolean): Promise<{ message: string }> {
  const me = await authorize(kind);
  const t = await getTranslations();
  if (!isUuid(id)) return { message: "" };

  await db.update(users).set({ isActive: active }).where(scoped(kind, me.saloonId, id));
  if (!active) await db.delete(sessions).where(eq(sessions.userId, id));

  revalidatePath("/[locale]/saloon", "layout");
  return { message: active ? t(`members.${kind}.activated`) : t(`members.${kind}.deactivated`) };
}

export async function deleteMember(kind: MemberKind, id: string): Promise<{ message: string }> {
  const me = await authorize(kind);
  const t = await getTranslations();
  if (!isUuid(id)) return { message: "" };

  const [deleted] = await db.delete(users).where(scoped(kind, me.saloonId, id)).returning({ photo: users.photo });
  await deleteUpload(deleted?.photo);

  revalidatePath("/[locale]/saloon", "layout");
  return { message: t(`members.${kind}.deleted`) };
}
