import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { NewMemberPage } from "@/components/members/member-pages";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("members.customers");
  return { title: t("add") };
}

export default function Page() {
  return <NewMemberPage kind="customers" />;
}
