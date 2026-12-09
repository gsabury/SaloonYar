import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { MemberListPage } from "@/components/members/member-pages";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("members.customers");
  return { title: t("title") };
}

export default function Page({ searchParams }: PageProps<"/[locale]/saloon/customers">) {
  return <MemberListPage kind="customers" searchParams={searchParams} />;
}
