import { getLocale, getTranslations } from "next-intl/server";
import { getBranding } from "@/lib/settings";
import { AdminShell, type NavItem } from "@/components/admin/shell";
import { requireUser } from "@/lib/auth";
import { can, PLATFORM_ROLES } from "@/lib/roles";
import { photoUrl } from "@/lib/uploads";

export default async function AdminLayout({ children }: LayoutProps<"/[locale]/admin">) {
  const user = await requireUser(PLATFORM_ROLES);
  const [t, brand] = await Promise.all([getTranslations(), getBranding(await getLocale())]);

  const nav: NavItem[] = [{ href: "/admin", label: t("nav.dashboard"), icon: "dashboard", exact: true }];
  if (can(user.role, "manageSaloons")) nav.push({ href: "/admin/saloons", label: t("nav.saloons"), icon: "saloons" });
  if (can(user.role, "manageSystemUsers")) nav.push({ href: "/admin/users", label: t("nav.users"), icon: "users" });
  if (can(user.role, "manageSettings")) nav.push({ href: "/admin/settings", label: t("nav.settings"), icon: "settings" });

  return (
    <AdminShell
      nav={nav}
      brand={{ logo: brand.logo, title: brand.title }}
      home="/admin"
      user={{
        name: `${user.firstName} ${user.lastName}`,
        roleLabel: t(`roles.${user.role}`),
        photo: photoUrl(user.photo),
      }}
    >
      {children}
    </AdminShell>
  );
}
