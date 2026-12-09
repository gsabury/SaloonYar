import { eq } from "drizzle-orm";
import { getFormatter, getTranslations } from "next-intl/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { canEditOwnDetails } from "@/lib/roles";
import { photoUrl } from "@/lib/uploads";
import type { UserRole } from "@/db/schema";
import { PageHeader } from "@/components/ui/page-header";
import { ProfileSettings } from "./profile-settings";

/** Profile settings for whoever is signed in. Used by the admin, saloon and member areas. */
export async function ProfilePage({ roles }: { roles: UserRole[] }) {
  const me = await requireUser(roles);
  const [t, format] = await Promise.all([getTranslations(), getFormatter()]);

  const [user] = await db
    .select({
      firstName: users.firstName,
      lastName: users.lastName,
      email: users.email,
      username: users.username,
      photo: users.photo,
      createdAt: users.createdAt,
      lastLoginAt: users.lastLoginAt,
    })
    .from(users)
    .where(eq(users.id, me.id));

  const date = (d: Date) => format.dateTime(d, { dateStyle: "medium" });

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title={t("profile.title")} description={t("profile.description")} />
      <ProfileSettings
        canEditDetails={canEditOwnDetails(me.role)}
        managedBy={me.role === "saloon_admin" ? "system" : "saloon"}
        user={{
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          username: user.username,
          photoUrl: photoUrl(user.photo),
          roleLabel: t(`roles.${me.role}`),
          memberSince: date(user.createdAt),
          lastLogin: user.lastLoginAt ? format.dateTime(user.lastLoginAt, { dateStyle: "medium", timeStyle: "short" }) : "—",
        }}
      />
    </div>
  );
}
