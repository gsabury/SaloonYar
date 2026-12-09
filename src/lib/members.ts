import type { UserRole } from "@/db/schema";
import type { Permission } from "@/lib/roles";

/**
 * The kinds of accounts a saloon manages. All of them are rows in `users` with the saloon's id,
 * so one set of pages, forms and actions serves them all.
 */
export const MEMBER_KINDS = {
  users: { role: "saloon_user", permission: "manageSaloonUsers", fullName: false, email: true, phone: false, age: false },
  customers: { role: "customer", permission: "manageCustomers", fullName: true, email: false, phone: true, age: false },
  players: { role: "player", permission: "managePlayers", fullName: true, email: false, phone: true, age: true },
} as const satisfies Record<
  string,
  { role: UserRole; permission: Permission; fullName: boolean; email: boolean; phone: boolean; age: boolean }
>;

export type MemberKind = keyof typeof MEMBER_KINDS;
export type MemberFields = (typeof MEMBER_KINDS)[MemberKind];

export const isMemberKind = (v: unknown): v is MemberKind => typeof v === "string" && Object.hasOwn(MEMBER_KINDS, v);

/** Display name for any account: customers and players keep their full name in first_name. */
export const displayName = (u: { firstName: string; lastName: string }) => `${u.firstName} ${u.lastName}`.trim();

export const MIN_AGE = 4;
export const MAX_AGE = 99;
