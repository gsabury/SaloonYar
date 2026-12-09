import "server-only";
import { cache } from "react";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { defaultLocale } from "@/i18n/config";

export type SystemSettings = {
  /** System title per language code. */
  appName: Record<string, string>;
  primaryColor: string;
  secondaryColor: string;
  /** Stored file names in storage/branding, or null for the built-in files. */
  logo: string | null;
  favicon: string | null;
};

export const DEFAULT_SETTINGS: SystemSettings = {
  appName: { en: "SaloonYar", fa: "سالون‌یار", ps: "سالون‌یار" },
  primaryColor: "#0e4579",
  secondaryColor: "#f0910a",
  logo: null,
  favicon: null,
};

export const HEX_COLOR = /^#[0-9a-f]{6}$/i;

/** All settings merged over the defaults. Read once per request. */
export const getSettings = cache(async (): Promise<SystemSettings> => {
  const rows = await db.select().from(settings);
  const stored = Object.fromEntries(rows.map((r) => [r.key, r.value])) as Partial<SystemSettings>;
  return {
    ...DEFAULT_SETTINGS,
    ...stored,
    appName: { ...DEFAULT_SETTINGS.appName, ...(stored.appName ?? {}) },
  };
});

export async function saveSettings(values: Partial<SystemSettings>): Promise<void> {
  await db.transaction(async (tx) => {
    for (const [key, value] of Object.entries(values)) {
      // No row means "use the default".
      if (value === null || value === undefined) {
        await tx.delete(settings).where(eq(settings.key, key));
        continue;
      }
      await tx
        .insert(settings)
        .values({ key, value })
        .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: new Date() } });
    }
  });
}

export function appTitle(s: SystemSettings, locale: string): string {
  return s.appName[locale] || s.appName[defaultLocale] || DEFAULT_SETTINGS.appName[defaultLocale];
}

/** Public URL of a branding file (logos must be visible on the sign-in page too). */
export function brandingUrl(file: string | null, fallback: string): string {
  return file ? `/api/branding/${file}` : fallback;
}

export async function getBranding(locale: string) {
  const s = await getSettings();
  return {
    title: appTitle(s, locale),
    logo: brandingUrl(s.logo, "/brand/logo.png"),
    favicon: brandingUrl(s.favicon, "/brand/icon.png"),
    primaryColor: s.primaryColor,
    secondaryColor: s.secondaryColor,
  };
}

