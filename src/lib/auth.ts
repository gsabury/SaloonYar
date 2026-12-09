import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, sql } from "drizzle-orm";
import { getLocale } from "next-intl/server";
import { db } from "@/db";
import { saloons, sessions, users, type UserRole } from "@/db/schema";
import { redirect } from "@/i18n/navigation";
import { can, type Permission } from "@/lib/roles";

export const SESSION_COOKIE = "sy_session";
const SESSION_DAYS = 7;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  const h = await headers();

  await db.insert(sessions).values({
    id: hashToken(token),
    userId,
    expiresAt,
    userAgent: h.get("user-agent")?.slice(0, 500) ?? null,
    ip: (h.get("x-forwarded-for")?.split(",")[0] ?? "").trim().slice(0, 64) || null,
  });

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.id, hashToken(token)));
  store.delete(SESSION_COOKIE);
}

/** Ends every session of a user, e.g. when they are deactivated or their password changes. */
export async function destroyUserSessions(userId: string): Promise<void> {
  await db.delete(sessions).where(eq(sessions.userId, userId));
}

export type CurrentUser = {
  id: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  username: string;
  photo: string | null;
  saloonId: string | null;
  saloonName: string | null;
};

/**
 * The signed-in user for this request, or null. A user who was deactivated,
 * or whose saloon was deactivated, counts as signed out immediately.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const [row] = await db
    .select({
      id: users.id,
      role: users.role,
      firstName: users.firstName,
      lastName: users.lastName,
      username: users.username,
      photo: users.photo,
      saloonId: users.saloonId,
      saloonName: saloons.name,
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .leftJoin(saloons, eq(saloons.id, users.saloonId))
    .where(
      and(
        eq(sessions.id, hashToken(token)),
        gt(sessions.expiresAt, sql`now()`),
        eq(users.isActive, true),
        sql`(${users.saloonId} is null or ${saloons.isActive} = true)`,
      ),
    )
    .limit(1);

  return row ?? null;
});

async function toLogin(): Promise<never> {
  return redirect({ href: "/login", locale: await getLocale() });
}

/** Use at the top of pages and server actions. Redirects to login when not allowed. */
export async function requireUser(roles?: UserRole[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) return toLogin();
  if (roles && !roles.includes(user.role)) return toLogin();
  return user;
}

export async function requirePermission(permission: Permission): Promise<CurrentUser> {
  const user = await requireUser();
  if (!can(user.role, permission)) return toLogin();
  return user;
}
