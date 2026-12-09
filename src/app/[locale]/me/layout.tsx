import { getLocale, getTranslations } from "next-intl/server";
import { LogOut, UserCog } from "lucide-react";
import { getBranding } from "@/lib/settings";
import { requireUser } from "@/lib/auth";
import { MEMBER_ROLES } from "@/lib/roles";
import { Link } from "@/i18n/navigation";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Logo } from "@/components/logo";
import { logout } from "../login/actions";

/** Simple frame for customers and players; their own features come in later sections. */
export default async function MemberLayout({ children }: LayoutProps<"/[locale]/me">) {
  await requireUser(MEMBER_ROLES);
  const [t, brand] = await Promise.all([getTranslations(), getBranding(await getLocale())]);

  return (
    <div className="min-h-dvh">
      <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
        <Link href="/me">
          <Logo src={brand.logo} alt={brand.title} className="h-11" />
        </Link>
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <Link href="/me/profile" className="btn-ghost" title={t("nav.profile")}>
            <UserCog className="size-4" />
            <span className="hidden sm:inline">{t("nav.profile")}</span>
          </Link>
          <form action={logout}>
            <button type="submit" className="btn-ghost" title={t("nav.logout")}>
              <LogOut className="size-4 rtl:rotate-180" />
              <span className="hidden sm:inline">{t("nav.logout")}</span>
            </button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
