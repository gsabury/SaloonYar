/**
 * Creates the database (if missing) and the Super Admin account from .env.
 * Safe to run again: an existing Super Admin is left as it is.
 *   npm run db:seed
 */
import "dotenv/config";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { eq } from "drizzle-orm";
import { hash } from "@node-rs/argon2";
import { users } from "../src/db/schema";

const url = process.env.DATABASE_URL;
const username = process.env.SUPER_ADMIN_USERNAME;
const password = process.env.SUPER_ADMIN_PASSWORD;
if (!url || !username || !password) throw new Error("Set DATABASE_URL, SUPER_ADMIN_USERNAME and SUPER_ADMIN_PASSWORD in .env");

const client = postgres(url, { max: 1 });
const db = drizzle(client);

const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.role, "super_admin")).limit(1);
if (existing) {
  console.log("Super Admin already exists; nothing to do.");
} else {
  await db.insert(users).values({
    role: "super_admin",
    firstName: "Super",
    lastName: "Admin",
    username,
    passwordHash: await hash(password, { memoryCost: 19456, timeCost: 2, parallelism: 1, outputLen: 32 }),
  });
  console.log(`Super Admin "${username}" created.`);
}
await client.end();
