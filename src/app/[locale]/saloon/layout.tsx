import { getLocale, getTranslations } from "next-intl/server";
import { getBranding } from "@/lib/settings";
import { AdminShell, type NavItem } from "@/components/admin/shell";
import { requireUser } from "@/lib/auth";
import { can, SALOON_ROLES } from "@/lib/roles";
import { photoUrl } from "@/lib/uploads";

/** The saloon panel: used by a saloon's admin and its staff users. */
export default async function SaloonLayout({ children }: LayoutProps<"/[locale]/saloon">) {
  const user = await requireUser(SALOON_ROLES);
  const [t, brand] = await Promise.all([getTranslations(), getBranding(await getLocale())]);

  const nav: NavItem[] = [{ href: "/saloon", label: t("nav.dashboard"), icon: "dashboard", exact: true }];
  if (can(user.role, "manageSaloonUsers")) nav.push({ href: "/saloon/users", label: t("nav.users"), icon: "users" });
  if (can(user.role, "manageCustomers")) nav.push({ href: "/saloon/customers", label: t("nav.customers"), icon: "customers" });
  if (can(user.role, "managePlayers")) nav.push({ href: "/saloon/players", label: t("nav.players"), icon: "players" });

  return (
    <AdminShell
      nav={nav}
      home="/saloon"
      sectionLabel={user.saloonName ?? undefined}
      brand={{ logo: brand.logo, title: brand.title }}
      user={{
        name: `${user.firstName} ${user.lastName}`.trim(),
        roleLabel: t(`roles.${user.role}`),
        photo: photoUrl(user.photo),
      }}
    >
      {children}
    </AdminShell>
  );
}
