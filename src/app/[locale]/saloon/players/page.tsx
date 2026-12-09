import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { MemberListPage } from "@/components/members/member-pages";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("members.players");
  return { title: t("title") };
}

export default function Page({ searchParams }: PageProps<"/[locale]/saloon/players">) {
  return <MemberListPage kind="players" searchParams={searchParams} />;
}
