"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Building2, ChevronDown, Contact, LayoutDashboard, LogOut, Menu, Settings, Shirt, UserCog, Users, X } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Logo } from "@/components/logo";
import { Avatar } from "@/components/ui/avatar";
import { logout } from "@/app/[locale]/login/actions";

const icons = { dashboard: LayoutDashboard, saloons: Building2, users: Users, settings: Settings, customers: Contact, players: Shirt };

export type NavItem = { href: string; label: string; icon: keyof typeof icons; exact?: boolean };

type ShellProps = {
  nav: NavItem[];
  user: { name: string; roleLabel: string; photo: string | null };
  brand: { logo: string; title: string };
  /** Where the logo and the profile link go: /admin or /saloon. */
  home: string;
  /** Shown above the menu, e.g. the saloon's name. */
  sectionLabel?: string;
  children: ReactNode;
};

/** Sidebar, top bar and user menu shared by the admin area and the saloon panel. */
export function AdminShell({ nav, user, brand, home, sectionLabel, children }: ShellProps) {
  const t = useTranslations();
  const pathname = usePathname();
  // The drawer remembers the page it was opened on, so it closes itself after navigating.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (value: boolean) => setOpenOn(value ? pathname : null);

  const isActive = (item: NavItem) =>
    item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + "/");

  const sidebar = (
    <nav className="flex h-full flex-col bg-primary text-primary-100">
      <div className="flex items-start gap-2 p-4">
        <Link href={home} className="flex flex-1 justify-center rounded-xl bg-white px-3 py-2.5 shadow-sm">
          <Logo src={brand.logo} alt={brand.title} className="h-16 max-w-full" />
        </Link>
        <button type="button" onClick={() => setOpen(false)} className="icon-btn text-white/70 hover:bg-white/10 hover:text-white lg:hidden" aria-label={t("nav.closeMenu")}>
          <X className="size-5" />
        </button>
      </div>
      <p className="mt-4 px-6 text-xs font-medium tracking-wider text-primary-300 uppercase">{sectionLabel ?? t("nav.management")}</p>
      <ul className="mt-2 space-y-1 px-3">
        {nav.map((item) => {
          const Icon = icons[item.icon];
          const active = isActive(item);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  active ? "bg-white/10 text-white" : "hover:bg-white/5 hover:text-white"
                }`}
              >
                {active && <span className="absolute inset-y-2 start-0 w-1 rounded-full bg-secondary" />}
                <Icon className={`size-5 ${active ? "text-secondary" : ""}`} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );

  return (
    <div className="min-h-dvh lg:ps-64 print:ps-0">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 start-0 z-30 hidden w-64 lg:block print:hidden">{sidebar}</aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 start-0 w-72 max-w-[85%] shadow-xl">{sidebar}</aside>
        </div>
      )}

      <header className="sticky top-0 z-20 flex h-16 print:hidden items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
        <button type="button" onClick={() => setOpen(true)} className="icon-btn lg:hidden" aria-label={t("nav.openMenu")}>
          <Menu className="size-5" />
        </button>
        <div className="flex-1" />
        <LanguageSwitcher />
        <UserMenu user={user} profileHref={`${home}/profile`} />
      </header>

      <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8 print:max-w-none print:p-0">{children}</main>
    </div>
  );
}

function UserMenu({ user, profileHref }: { user: ShellProps["user"]; profileHref: string }) {
  const t = useTranslations("nav");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex items-center gap-2 rounded-lg p-1 pe-2 hover:bg-slate-100"
      >
        <Avatar src={user.photo} name={user.name} className="size-8 text-xs" />
        <span className="hidden text-start sm:block">
          <span className="block text-sm leading-tight font-medium text-slate-800">{user.name}</span>
          <span className="block text-xs leading-tight text-slate-500">{user.roleLabel}</span>
        </span>
        <ChevronDown className="size-4 text-slate-400" />
      </button>
      {open && (
        <div className="absolute end-0 mt-2 w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
          <Link
            href={profileHref}
            onClick={() => setOpen(false)}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
          >
            <UserCog className="size-4" />
            {t("profile")}
          </Link>
          <form action={logout}>
            <button type="submit" className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50">
              <LogOut className="size-4 rtl:rotate-180" />
              {t("logout")}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
