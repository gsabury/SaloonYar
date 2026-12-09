import type { UserRole } from "@/db/schema";

/** Platform staff who use the /admin area. */
export const PLATFORM_ROLES: UserRole[] = ["super_admin", "system_user"];

/** Saloon staff who use the /saloon panel. */
export const SALOON_ROLES: UserRole[] = ["saloon_admin", "saloon_user"];

/** Customers and players: they belong to a saloon and use the /me area. */
export const MEMBER_ROLES: UserRole[] = ["customer", "player"];

/** What each role may do. Extend this as new sections add features. */
export const permissions = {
  manageSaloons: ["super_admin", "system_user"],
  manageSystemUsers: ["super_admin"],
  manageSettings: ["super_admin"],
  manageSaloonUsers: ["saloon_admin"],
  manageCustomers: ["saloon_admin", "saloon_user"],
  managePlayers: ["saloon_admin", "saloon_user"],
} satisfies Record<string, UserRole[]>;

export type Permission = keyof typeof permissions;

export function can(role: UserRole, permission: Permission): boolean {
  return (permissions[permission] as UserRole[]).includes(role);
}

/** Where a user lands after signing in. */
export function homePath(role: UserRole): string {
  if (PLATFORM_ROLES.includes(role)) return "/admin";
  if (SALOON_ROLES.includes(role)) return "/saloon";
  if (MEMBER_ROLES.includes(role)) return "/me";
  return "/";
}

/**
 * A saloon's own login mirrors the saloon's name and email, which the system admin manages.
 * Customers' and players' details are managed by their saloon.
 */
export function canEditOwnDetails(role: UserRole): boolean {
  return role !== "saloon_admin" && !MEMBER_ROLES.includes(role);
}

/** Customers and players have one full name instead of first and last names. */
export function usesFullName(role: UserRole): boolean {
  return MEMBER_ROLES.includes(role);
}
