import { defineRouting } from "next-intl/routing";
import { defaultLocale, locales } from "./config";

export const routing = defineRouting({
  locales,
  defaultLocale,
  // English URLs have no prefix (/admin); others do (/fa/admin, /ps/admin).
  localePrefix: "as-needed",
  localeCookie: { name: "SY_LOCALE", maxAge: 60 * 60 * 24 * 365 },
});
