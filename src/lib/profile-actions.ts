"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, destroyUserSessions, requireUser } from "@/lib/auth";
import { fieldErrors, optionalEmail, requiredText, type FormState } from "@/lib/forms";
import { hashPassword, verifyPassword } from "@/lib/password";
import { canEditOwnDetails } from "@/lib/roles";
import { deleteUpload, savePhoto } from "@/lib/uploads";

const detailsSchema = z.object({
  firstName: requiredText(80),
  lastName: requiredText(80),
  email: optionalEmail,
});

/** Lets any signed-in user update their own name, email and photo. */
export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requireUser();
  const t = await getTranslations();

  const changes: Partial<typeof users.$inferInsert> = {};
  if (canEditOwnDetails(me.role)) {
    const parsed = detailsSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return { errors: fieldErrors(parsed.error), message: t("errors.fixErrors") };
    Object.assign(changes, parsed.data, { email: parsed.data.email ?? null });
  }

  const file = formData.get("photo");
  if (file instanceof File && file.size > 0) {
    const saved = await savePhoto(file, "avatars");
    if ("error" in saved) return { errors: { photo: saved.error }, message: t("errors.fixErrors") };
    changes.photo = saved.path;
  } else if (formData.get("removePhoto") === "1") {
    changes.photo = null;
  }

  if (Object.keys(changes).length) {
    await db.update(users).set(changes).where(eq(users.id, me.id));
    if ("photo" in changes && changes.photo !== me.photo) await deleteUpload(me.photo);
  }

  revalidatePath("/[locale]", "layout");
  return { ok: true, message: t("profile.saved") };
}

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "required"),
    newPassword: z.string().min(8, "passwordLength").max(128, "passwordLength"),
    confirmPassword: z.string().min(1, "required"),
  })
  .refine((v) => v.newPassword === v.confirmPassword, { path: ["confirmPassword"], message: "passwordMismatch" });

/** Changes the user's own password after checking the current one, and signs out their other devices. */
export async function changePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requireUser();
  const t = await getTranslations();

  const parsed = passwordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: t("errors.fixErrors") };

  const [row] = await db.select({ hash: users.passwordHash }).from(users).where(eq(users.id, me.id));
  if (!row || !(await verifyPassword(row.hash, parsed.data.currentPassword))) {
    return { errors: { currentPassword: "wrongPassword" }, message: t("errors.fixErrors") };
  }

  await db.update(users).set({ passwordHash: await hashPassword(parsed.data.newPassword) }).where(eq(users.id, me.id));
  // End every session, then start a fresh one here so this device stays signed in.
  await destroyUserSessions(me.id);
  await createSession(me.id);

  return { ok: true, message: t("profile.passwordChanged") };
}
