"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getLocale, getTranslations } from "next-intl/server";
import { z } from "zod";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { requirePermission } from "@/lib/auth";
import { setFlash } from "@/lib/flash";
import {
  fieldErrors,
  isUniqueViolation,
  isUuid,
  optionalEmail,
  optionalPassword,
  requiredText,
  USERNAME_RE,
  type FormState,
} from "@/lib/forms";
import { hashPassword } from "@/lib/password";
import { deleteUpload, savePhoto } from "@/lib/uploads";
import { usernameTaken } from "@/lib/usernames";
import { redirect } from "@/i18n/navigation";

// Super Admin's users are platform staff (role system_user).
const ROLE = "system_user" as const;

const userSchema = z.object({
  firstName: requiredText(80),
  lastName: requiredText(80),
  username: requiredText(60).pipe(z.string().regex(USERNAME_RE, "invalidUsername")),
  email: optionalEmail,
  password: optionalPassword,
});

function photoFile(formData: FormData): File | null {
  const f = formData.get("photo");
  return f instanceof File && f.size > 0 ? f : null;
}

const managed = (id: string) => and(eq(users.id, id), eq(users.role, ROLE));

export async function createUser(_prev: FormState, formData: FormData): Promise<FormState> {
  await requirePermission("manageSystemUsers");
  const t = await getTranslations();

  const parsed = userSchema.safeParse(Object.fromEntries(formData));
  const errors = parsed.success ? {} : fieldErrors(parsed.error);
  if (parsed.success && !parsed.data.password) errors.password = "required";
  if (!parsed.success || Object.keys(errors).length) return { errors, message: t("errors.fixErrors") };

  const { password, ...data } = parsed.data;
  if (await usernameTaken(data.username)) return { errors: { username: "usernameTaken" }, message: t("errors.fixErrors") };

  let photo: string | undefined;
  const file = photoFile(formData);
  if (file) {
    const saved = await savePhoto(file, "avatars");
    if ("error" in saved) return { errors: { photo: saved.error }, message: t("errors.fixErrors") };
    photo = saved.path;
  }

  try {
    await db.insert(users).values({ ...data, role: ROLE, photo, passwordHash: await hashPassword(password!) });
  } catch (e) {
    await deleteUpload(photo);
    if (isUniqueViolation(e)) return { errors: { username: "usernameTaken" }, message: t("errors.fixErrors") };
    throw e;
  }

  revalidatePath("/[locale]/admin", "layout");
  await setFlash(t("users.created"));
  return redirect({ href: "/admin/users", locale: await getLocale() });
}

export async function updateUser(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  await requirePermission("manageSystemUsers");
  const t = await getTranslations();
  if (!isUuid(id)) return { message: t("errors.notFound") };

  const [existing] = await db.select({ photo: users.photo }).from(users).where(managed(id));
  if (!existing) return { message: t("errors.notFound") };

  const parsed = userSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: t("errors.fixErrors") };
  const { password, ...data } = parsed.data;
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
      .set({
        ...data,
        email: data.email ?? null,
        photo,
        ...(password ? { passwordHash: await hashPassword(password) } : {}),
      })
      .where(managed(id));
  } catch (e) {
    if (photo !== existing.photo) await deleteUpload(photo);
    if (isUniqueViolation(e)) return { errors: { username: "usernameTaken" }, message: t("errors.fixErrors") };
    throw e;
  }

  if (photo !== existing.photo) await deleteUpload(existing.photo);
  // A new password signs the user out everywhere.
  if (password) await db.delete(sessions).where(eq(sessions.userId, id));

  revalidatePath("/[locale]/admin", "layout");
  await setFlash(t("users.updated"));
  return redirect({ href: "/admin/users", locale: await getLocale() });
}

export async function setUserActive(id: string, active: boolean): Promise<{ message: string }> {
  await requirePermission("manageSystemUsers");
  const t = await getTranslations("users");
  if (!isUuid(id)) return { message: "" };

  await db.update(users).set({ isActive: active }).where(managed(id));
  if (!active) await db.delete(sessions).where(eq(sessions.userId, id));

  revalidatePath("/[locale]/admin", "layout");
  return { message: active ? t("activated") : t("deactivated") };
}

export async function deleteUser(id: string): Promise<{ message: string }> {
  await requirePermission("manageSystemUsers");
  const t = await getTranslations("users");
  if (!isUuid(id)) return { message: "" };

  const [deleted] = await db.delete(users).where(managed(id)).returning({ photo: users.photo });
  await deleteUpload(deleted?.photo);

  revalidatePath("/[locale]/admin", "layout");
  return { message: t("deleted") };
}
