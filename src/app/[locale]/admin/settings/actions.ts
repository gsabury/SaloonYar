"use server";

import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import { locales } from "@/i18n/config";
import { requirePermission } from "@/lib/auth";
import type { ErrorKey, FormState } from "@/lib/forms";
import { getSettings, HEX_COLOR, saveSettings, type SystemSettings } from "@/lib/settings";
import { deleteUpload, savePhoto } from "@/lib/uploads";

const FOLDER = "branding";

/** Handles one image field: a new upload, a "use the default" request, or no change. */
async function imageField(formData: FormData, field: "logo" | "favicon", current: string | null) {
  const file = formData.get(field);
  if (file instanceof File && file.size > 0) {
    const saved = await savePhoto(file, FOLDER);
    if ("error" in saved) return { error: saved.error };
    // Stored as the bare file name; it is served from /api/branding/<name>.
    return { value: saved.path.slice(FOLDER.length + 1) };
  }
  if (formData.get(`remove_${field}`) === "1") return { value: null };
  return { value: current };
}

export async function saveSystemSettings(_prev: FormState, formData: FormData): Promise<FormState> {
  await requirePermission("manageSettings");
  const t = await getTranslations();
  const current = await getSettings();
  const errors: Record<string, ErrorKey> = {};

  const appName: Record<string, string> = {};
  for (const code of locales) {
    const value = String(formData.get(`appName_${code}`) ?? "").trim().slice(0, 60);
    if (!value) errors[`appName_${code}`] = "required";
    appName[code] = value;
  }

  const primaryColor = String(formData.get("primaryColor") ?? "").trim();
  const secondaryColor = String(formData.get("secondaryColor") ?? "").trim();
  if (!HEX_COLOR.test(primaryColor)) errors.primaryColor = "invalidColor";
  if (!HEX_COLOR.test(secondaryColor)) errors.secondaryColor = "invalidColor";

  if (Object.keys(errors).length) return { errors, message: t("errors.fixErrors") };

  const logo = await imageField(formData, "logo", current.logo);
  if ("error" in logo) return { errors: { logo: logo.error! }, message: t("errors.fixErrors") };
  const favicon = await imageField(formData, "favicon", current.favicon);
  if ("error" in favicon) {
    if (logo.value !== current.logo) await deleteUpload(`${FOLDER}/${logo.value}`);
    return { errors: { favicon: favicon.error! }, message: t("errors.fixErrors") };
  }

  const next: Partial<SystemSettings> = {
    appName,
    primaryColor: primaryColor.toLowerCase(),
    secondaryColor: secondaryColor.toLowerCase(),
    logo: logo.value ?? null,
    favicon: favicon.value ?? null,
  };
  await saveSettings(next);

  // Remove files that were replaced or reset to the default.
  if (current.logo && current.logo !== next.logo) await deleteUpload(`${FOLDER}/${current.logo}`);
  if (current.favicon && current.favicon !== next.favicon) await deleteUpload(`${FOLDER}/${current.favicon}`);

  // Every page shows the title, logo and colors.
  revalidatePath("/[locale]", "layout");
  return { ok: true, message: t("settings.saved") };
}
