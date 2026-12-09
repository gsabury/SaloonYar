import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requirePermission } from "@/lib/auth";
import { brandingUrl, DEFAULT_SETTINGS, getSettings } from "@/lib/settings";
import { PageHeader } from "@/components/ui/page-header";
import { saveSystemSettings } from "./actions";
import { SettingsForm } from "./settings-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings");
  return { title: t("title") };
}

export default async function SettingsPage() {
  await requirePermission("manageSettings");
  const [t, s] = await Promise.all([getTranslations("settings"), getSettings()]);

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title={t("title")} description={t("description")} />
      <SettingsForm
        action={saveSystemSettings}
        values={{
          appName: s.appName,
          primaryColor: s.primaryColor,
          secondaryColor: s.secondaryColor,
          logoUrl: s.logo ? brandingUrl(s.logo, "") : null,
          faviconUrl: s.favicon ? brandingUrl(s.favicon, "") : null,
        }}
        defaults={{
          primaryColor: DEFAULT_SETTINGS.primaryColor,
          secondaryColor: DEFAULT_SETTINGS.secondaryColor,
          logo: "/brand/logo.png",
          favicon: "/brand/icon.png",
        }}
      />
    </div>
  );
}
