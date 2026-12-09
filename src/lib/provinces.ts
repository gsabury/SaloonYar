/** The 34 provinces of Afghanistan. `code` is what is stored in the database. */
export const provinces = [
  { code: "badakhshan", en: "Badakhshan", fa: "بدخشان", ps: "بدخشان" },
  { code: "badghis", en: "Badghis", fa: "بادغیس", ps: "بادغیس" },
  { code: "baghlan", en: "Baghlan", fa: "بغلان", ps: "بغلان" },
  { code: "balkh", en: "Balkh", fa: "بلخ", ps: "بلخ" },
  { code: "bamyan", en: "Bamyan", fa: "بامیان", ps: "باميان" },
  { code: "daykundi", en: "Daykundi", fa: "دایکندی", ps: "دايکندي" },
  { code: "farah", en: "Farah", fa: "فراه", ps: "فراه" },
  { code: "faryab", en: "Faryab", fa: "فاریاب", ps: "فارياب" },
  { code: "ghazni", en: "Ghazni", fa: "غزنی", ps: "غزني" },
  { code: "ghor", en: "Ghor", fa: "غور", ps: "غور" },
  { code: "helmand", en: "Helmand", fa: "هلمند", ps: "هلمند" },
  { code: "herat", en: "Herat", fa: "هرات", ps: "هرات" },
  { code: "jowzjan", en: "Jowzjan", fa: "جوزجان", ps: "جوزجان" },
  { code: "kabul", en: "Kabul", fa: "کابل", ps: "کابل" },
  { code: "kandahar", en: "Kandahar", fa: "قندهار", ps: "کندهار" },
  { code: "kapisa", en: "Kapisa", fa: "کاپیسا", ps: "کاپيسا" },
  { code: "khost", en: "Khost", fa: "خوست", ps: "خوست" },
  { code: "kunar", en: "Kunar", fa: "کنر", ps: "کونړ" },
  { code: "kunduz", en: "Kunduz", fa: "کندز", ps: "کندز" },
  { code: "laghman", en: "Laghman", fa: "لغمان", ps: "لغمان" },
  { code: "logar", en: "Logar", fa: "لوگر", ps: "لوګر" },
  { code: "nangarhar", en: "Nangarhar", fa: "ننگرهار", ps: "ننګرهار" },
  { code: "nimruz", en: "Nimruz", fa: "نیمروز", ps: "نيمروز" },
  { code: "nuristan", en: "Nuristan", fa: "نورستان", ps: "نورستان" },
  { code: "paktia", en: "Paktia", fa: "پکتیا", ps: "پکتيا" },
  { code: "paktika", en: "Paktika", fa: "پکتیکا", ps: "پکتيکا" },
  { code: "panjshir", en: "Panjshir", fa: "پنجشیر", ps: "پنجشير" },
  { code: "parwan", en: "Parwan", fa: "پروان", ps: "پروان" },
  { code: "samangan", en: "Samangan", fa: "سمنگان", ps: "سمنګان" },
  { code: "sar-e-pol", en: "Sar-e Pol", fa: "سرپل", ps: "سرپل" },
  { code: "takhar", en: "Takhar", fa: "تخار", ps: "تخار" },
  { code: "uruzgan", en: "Uruzgan", fa: "ارزگان", ps: "اروزګان" },
  { code: "wardak", en: "Wardak", fa: "میدان وردک", ps: "ميدان وردګ" },
  { code: "zabul", en: "Zabul", fa: "زابل", ps: "زابل" },
] as const;

export const provinceCodes = provinces.map((p) => p.code) as string[];

export function provinceName(code: string | null | undefined, locale: string): string {
  const p = provinces.find((x) => x.code === code);
  if (!p) return "";
  return (p as Record<string, string>)[locale] ?? p.en;
}
