import "server-only";
import { and, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";

/** True if another account already uses this username (letter case ignored). */
export async function usernameTaken(username: string, exceptUserId?: string): Promise<boolean> {
  const [row] = await db
    .select({ id: users.id })
    .from(users)
    .where(
      and(sql`lower(${users.username}) = lower(${username})`, exceptUserId ? ne(users.id, exceptUserId) : undefined),
    )
    .limit(1);
  return !!row;
}
