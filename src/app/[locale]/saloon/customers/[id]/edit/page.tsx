import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { EditMemberPage } from "@/components/members/member-pages";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("members.customers");
  return { title: t("edit") };
}

export default function Page({ params }: PageProps<"/[locale]/saloon/customers/[id]/edit">) {
  return <EditMemberPage kind="customers" params={params} />;
}
