import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  smallint,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

/**
 * Every account in the system is a row in `users`; `role` says what kind it is.
 *  - super_admin / system_user: platform staff, no saloon.
 *  - saloon_admin / saloon_user / customer / player: belong to a saloon (saloon_id).
 * Customers and players have one full name: it is stored in first_name and last_name is empty.
 * Later sections add their own tables (customers, players, bookings...) that point at users/saloons.
 */
export const userRole = pgEnum("user_role", [
  "super_admin",
  "system_user",
  "saloon_admin",
  "saloon_user",
  "customer",
  "player",
]);

export type UserRole = (typeof userRole.enumValues)[number];

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

export const saloons = pgTable(
  "saloons",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 150 }).notNull(),
    phone: varchar("phone", { length: 30 }).notNull(),
    address: text("address").notNull(),
    email: varchar("email", { length: 150 }),
    province: varchar("province", { length: 40 }),
    ownerFirstName: varchar("owner_first_name", { length: 80 }),
    ownerLastName: varchar("owner_last_name", { length: 80 }),
    ownerPhone: varchar("owner_phone", { length: 30 }),
    ownerEmail: varchar("owner_email", { length: 150 }),
    logo: varchar("logo", { length: 255 }),
    isActive: boolean("is_active").notNull().default(true),
    ...timestamps,
  },
  (t) => [index("saloons_name_idx").on(t.name)],
);

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    saloonId: uuid("saloon_id").references(() => saloons.id, { onDelete: "cascade" }),
    role: userRole("role").notNull(),
    firstName: varchar("first_name", { length: 80 }).notNull(),
    lastName: varchar("last_name", { length: 80 }).notNull(),
    username: varchar("username", { length: 60 }).notNull(),
    email: varchar("email", { length: 150 }),
    phone: varchar("phone", { length: 30 }),
    passwordHash: text("password_hash").notNull(),
    photo: varchar("photo", { length: 255 }),
    /** Players only. */
    age: smallint("age"),
    isActive: boolean("is_active").notNull().default(true),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    // Usernames are unique regardless of letter case.
    uniqueIndex("users_username_lower_idx").on(sql`lower(${t.username})`),
    index("users_saloon_idx").on(t.saloonId),
    index("users_role_idx").on(t.role),
  ],
);

export const sessions = pgTable(
  "sessions",
  {
    // SHA-256 of the cookie token; the raw token is never stored.
    id: varchar("id", { length: 64 }).primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    userAgent: text("user_agent"),
    ip: varchar("ip", { length: 64 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export type Saloon = typeof saloons.$inferSelect;
export type User = typeof users.$inferSelect;

/** System-wide settings as key/value pairs, so new settings need no migration. See src/lib/settings.ts. */
export const settings = pgTable("settings", {
  key: varchar("key", { length: 60 }).primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});
