import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requirePermission } from "@/lib/auth";
import { isUuid } from "@/lib/forms";
import { photoUrl } from "@/lib/uploads";
import { PageHeader } from "@/components/ui/page-header";
import { updateUser } from "../../actions";
import { UserForm } from "../../user-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("users");
  return { title: t("edit") };
}

export default async function EditUserPage({ params }: PageProps<"/[locale]/admin/users/[id]/edit">) {
  await requirePermission("manageSystemUsers");
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const [user] = await db
    .select({
      firstName: users.firstName,
      lastName: users.lastName,
      username: users.username,
      email: users.email,
      photo: users.photo,
    })
    .from(users)
    .where(and(eq(users.id, id), eq(users.role, "system_user")))
    .limit(1);
  if (!user) notFound();

  const t = await getTranslations("users");

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t("edit")} description={`${user.firstName} ${user.lastName}`} />
      <UserForm action={updateUser.bind(null, id)} user={{ ...user, photoUrl: photoUrl(user.photo) }} />
    </div>
  );
}
