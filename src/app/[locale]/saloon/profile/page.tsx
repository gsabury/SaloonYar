import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { SALOON_ROLES } from "@/lib/roles";
import { ProfilePage } from "@/components/profile/profile-page";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("profile");
  return { title: t("title") };
}

export default function SaloonProfilePage() {
  return <ProfilePage roles={SALOON_ROLES} />;
}
