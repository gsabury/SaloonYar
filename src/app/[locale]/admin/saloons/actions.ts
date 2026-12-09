"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getLocale, getTranslations } from "next-intl/server";
import { z } from "zod";
import { db } from "@/db";
import { saloons, sessions, users } from "@/db/schema";
import { requirePermission } from "@/lib/auth";
import { setFlash } from "@/lib/flash";
import {
  fieldErrors,
  isUniqueViolation,
  optionalEmail,
  optionalPassword,
  optionalPhone,
  optionalText,
  PHONE_RE,
  requiredText,
  USERNAME_RE,
  isUuid,
  type FormState,
} from "@/lib/forms";
import { DEFAULT_SALOON_PASSWORD, hashPassword } from "@/lib/password";
import { provinceCodes } from "@/lib/provinces";
import { deleteUpload, savePhoto } from "@/lib/uploads";
import { usernameTaken } from "@/lib/usernames";
import { redirect } from "@/i18n/navigation";

const saloonSchema = z.object({
  name: requiredText(150),
  phone: requiredText(30).pipe(z.string().regex(PHONE_RE, "invalidPhone")),
  address: requiredText(500),
  email: optionalEmail,
  province: optionalText(40).refine((v) => !v || provinceCodes.includes(v), "invalidProvince"),
  username: optionalText(60).refine((v) => !v || USERNAME_RE.test(v), "invalidUsername"),
  password: optionalPassword,
  ownerFirstName: optionalText(80),
  ownerLastName: optionalText(80),
  ownerPhone: optionalPhone,
  ownerEmail: optionalEmail,
});

/** Default username is the phone number without spaces or dashes. */
const usernameFromPhone = (phone: string) => phone.replace(/[\s-]/g, "");

async function parse(formData: FormData) {
  return saloonSchema.safeParse(Object.fromEntries(formData));
}

/** Stores an uploaded logo, if one was chosen. */
async function saveLogo(formData: FormData) {
  const file = formData.get("logo");
  if (!(file instanceof File) || file.size === 0) return { path: undefined };
  return savePhoto(file, "saloon-logos");
}

/** Optional fields left empty must be cleared, not skipped, when updating. */
const nullify = <T extends Record<string, unknown>>(o: T) =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v ?? null])) as { [K in keyof T]-?: undefined extends T[K] ? Exclude<T[K], undefined> | null : T[K] };

export async function createSaloon(_prev: FormState, formData: FormData): Promise<FormState> {
  await requirePermission("manageSaloons");
  const t = await getTranslations();

  const parsed = await parse(formData);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: t("errors.fixErrors") };
  const { username: rawUsername, password, ...data } = parsed.data;

  const username = rawUsername ?? usernameFromPhone(data.phone);
  if (await usernameTaken(username)) {
    return { errors: { [rawUsername ? "username" : "phone"]: "usernameTaken" }, message: t("errors.fixErrors") };
  }

  const logo = await saveLogo(formData);
  if ("error" in logo) return { errors: { logo: logo.error }, message: t("errors.fixErrors") };

  const passwordHash = await hashPassword(password ?? DEFAULT_SALOON_PASSWORD);

  try {
    await db.transaction(async (tx) => {
      const [saloon] = await tx.insert(saloons).values({ ...data, logo: logo.path }).returning({ id: saloons.id });
      await tx.insert(users).values({
        saloonId: saloon.id,
        role: "saloon_admin",
        firstName: data.name,
        lastName: "",
        username,
        email: data.email,
        phone: data.phone,
        passwordHash,
      });
    });
  } catch (e) {
    await deleteUpload(logo.path);
    if (isUniqueViolation(e)) return { errors: { username: "usernameTaken" }, message: t("errors.fixErrors") };
    throw e;
  }

  revalidatePath("/[locale]/admin", "layout");
  await setFlash(t("saloons.created"));
  return redirect({ href: "/admin/saloons", locale: await getLocale() });
}

export async function updateSaloon(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  await requirePermission("manageSaloons");
  const t = await getTranslations();
  if (!isUuid(id)) return { message: t("errors.notFound") };

  const parsed = await parse(formData);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: t("errors.fixErrors") };
  const { username: rawUsername, password, ...data } = parsed.data;

  const [account] = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.saloonId, id), eq(users.role, "saloon_admin")))
    .limit(1);
  const [exists] = await db.select({ logo: saloons.logo }).from(saloons).where(eq(saloons.id, id));
  if (!exists) return { message: t("errors.notFound") };

  const username = rawUsername ?? usernameFromPhone(data.phone);
  if (await usernameTaken(username, account?.id)) {
    return { errors: { [rawUsername ? "username" : "phone"]: "usernameTaken" }, message: t("errors.fixErrors") };
  }

  const uploaded = await saveLogo(formData);
  if ("error" in uploaded) return { errors: { logo: uploaded.error }, message: t("errors.fixErrors") };
  const logo = uploaded.path ?? (formData.get("removeLogo") === "1" ? null : exists.logo);

  try {
    await db.transaction(async (tx) => {
      await tx.update(saloons).set({ ...nullify(data), logo }).where(eq(saloons.id, id));
      const accountData = {
        username,
        firstName: data.name,
        email: data.email ?? null,
        phone: data.phone,
        ...(password ? { passwordHash: await hashPassword(password) } : {}),
      };
      if (account) {
        await tx.update(users).set(accountData).where(eq(users.id, account.id));
        // A new password signs the saloon out everywhere.
        if (password) await tx.delete(sessions).where(eq(sessions.userId, account.id));
      } else {
        await tx.insert(users).values({
          ...accountData,
          saloonId: id,
          role: "saloon_admin",
          lastName: "",
          passwordHash: accountData.passwordHash ?? (await hashPassword(DEFAULT_SALOON_PASSWORD)),
        });
      }
    });
  } catch (e) {
    if (logo !== exists.logo) await deleteUpload(uploaded.path);
    if (isUniqueViolation(e)) return { errors: { username: "usernameTaken" }, message: t("errors.fixErrors") };
    throw e;
  }
  if (logo !== exists.logo) await deleteUpload(exists.logo);

  revalidatePath("/[locale]/admin", "layout");
  await setFlash(t("saloons.updated"));
  return redirect({ href: "/admin/saloons", locale: await getLocale() });
}

export async function setSaloonActive(id: string, active: boolean): Promise<{ message: string }> {
  await requirePermission("manageSaloons");
  const t = await getTranslations("saloons");
  if (!isUuid(id)) return { message: "" };

  await db.transaction(async (tx) => {
    await tx.update(saloons).set({ isActive: active }).where(eq(saloons.id, id));
    if (!active) {
      // Sign out every account of this saloon right away.
      const accountIds = tx.select({ id: users.id }).from(users).where(eq(users.saloonId, id));
      await tx.delete(sessions).where(inArray(sessions.userId, accountIds));
    }
  });

  revalidatePath("/[locale]/admin", "layout");
  return { message: active ? t("activated") : t("deactivated") };
}

export async function deleteSaloon(id: string): Promise<{ message: string }> {
  await requirePermission("manageSaloons");
  const t = await getTranslations("saloons");
  if (!isUuid(id)) return { message: "" };

  const photos = await db.select({ photo: users.photo }).from(users).where(eq(users.saloonId, id));
  // Accounts and their sessions are removed by the foreign keys (on delete cascade).
  const [deleted] = await db.delete(saloons).where(eq(saloons.id, id)).returning({ logo: saloons.logo });
  await Promise.all([...photos.map((p) => deleteUpload(p.photo)), deleteUpload(deleted?.logo)]);

  revalidatePath("/[locale]/admin", "layout");
  return { message: t("deleted") };
}
