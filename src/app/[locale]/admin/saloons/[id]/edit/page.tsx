import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { db } from "@/db";
import { saloons, users } from "@/db/schema";
import { requirePermission } from "@/lib/auth";
import { isUuid } from "@/lib/forms";
import { photoUrl } from "@/lib/uploads";
import { PageHeader } from "@/components/ui/page-header";
import { updateSaloon } from "../../actions";
import { SaloonForm } from "../../saloon-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("saloons");
  return { title: t("edit") };
}

export default async function EditSaloonPage({ params }: PageProps<"/[locale]/admin/saloons/[id]/edit">) {
  await requirePermission("manageSaloons");
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const [row] = await db
    .select({ saloon: saloons, username: users.username })
    .from(saloons)
    .leftJoin(users, and(eq(users.saloonId, saloons.id), eq(users.role, "saloon_admin")))
    .where(eq(saloons.id, id))
    .limit(1);
  if (!row) notFound();

  const t = await getTranslations("saloons");

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={t("edit")} description={row.saloon.name} />
      <SaloonForm
        action={updateSaloon.bind(null, id)}
        saloon={row.saloon} username={row.username ?? ""}
        logoUrl={photoUrl(row.saloon.logo)}
      />
    </div>
  );
}
