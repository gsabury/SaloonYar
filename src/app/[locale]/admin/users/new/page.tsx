import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requirePermission } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { createUser } from "../actions";
import { UserForm } from "../user-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("users");
  return { title: t("add") };
}

export default async function NewUserPage() {
  await requirePermission("manageSystemUsers");
  const t = await getTranslations("users");

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t("add")} />
      <UserForm action={createUser} />
    </div>
  );
}
