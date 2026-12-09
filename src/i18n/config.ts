/**
 * Supported languages. To add a language:
 *   1. Add an entry here.
 *   2. Add messages/<code>.json (copy en.json and translate it).
 *   3. Add the province names for it in src/lib/provinces.ts.
 */
export const languages = [
  { code: "en", name: "English", dir: "ltr" },
  { code: "fa", name: "فارسی", dir: "rtl" },
  { code: "ps", name: "پښتو", dir: "rtl" },
] as const;

export type Locale = (typeof languages)[number]["code"];

export const locales = languages.map((l) => l.code) as Locale[];
export const defaultLocale: Locale = "en";

export function getDirection(locale: string): "ltr" | "rtl" {
  return languages.find((l) => l.code === locale)?.dir ?? "ltr";
}
