import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requirePermission } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { createSaloon } from "../actions";
import { SaloonForm } from "../saloon-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("saloons");
  return { title: t("add") };
}

export default async function NewSaloonPage() {
  await requirePermission("manageSaloons");
  const t = await getTranslations("saloons");

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={t("add")} />
      <SaloonForm action={createSaloon} />
    </div>
  );
}
