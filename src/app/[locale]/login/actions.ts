"use server";

import { eq, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/db";
import { saloons, users } from "@/db/schema";
import { createSession, destroySession } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/password";
import { clearFailures, isLocked, recordFailure } from "@/lib/rate-limit";
import { homePath } from "@/lib/roles";
import { redirect } from "@/i18n/navigation";

export type LoginState = { error?: string; username?: string };

// Checked against when the username does not exist, so both cases take the same time.
let dummyHash: Promise<string> | undefined;
const getDummyHash = () => (dummyHash ??= hashPassword("not-a-real-password"));

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const t = await getTranslations("auth");
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!username || !password) return { error: t("invalid"), username };

  const ip = ((await headers()).get("x-forwarded-for") ?? "local").split(",")[0].trim();
  const key = `${ip}:${username.toLowerCase()}`;
  if (isLocked(key)) return { error: t("locked"), username };

  const [row] = await db
    .select({
      id: users.id,
      role: users.role,
      passwordHash: users.passwordHash,
      isActive: users.isActive,
      saloonActive: saloons.isActive,
    })
    .from(users)
    .leftJoin(saloons, eq(saloons.id, users.saloonId))
    .where(sql`lower(${users.username}) = lower(${username})`)
    .limit(1);

  const valid = await verifyPassword(row?.passwordHash ?? (await getDummyHash()), password);
  const allowed = row && valid && row.isActive && row.saloonActive !== false;

  if (!allowed) {
    recordFailure(key);
    return { error: t("invalid"), username };
  }

  clearFailures(key);
  await createSession(row.id);
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, row.id));

  return redirect({ href: homePath(row.role), locale: await getLocale() });
}

export async function logout() {
  await destroySession();
  return redirect({ href: "/login", locale: await getLocale() });
}
