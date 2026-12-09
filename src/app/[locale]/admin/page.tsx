import type { Metadata } from "next";
import { count, desc, eq, sql } from "drizzle-orm";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { Building2, BuildingIcon, CircleOff, Users } from "lucide-react";
import { db } from "@/db";
import { saloons, users } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { PLATFORM_ROLES } from "@/lib/roles";
import { provinceName } from "@/lib/provinces";
import { Link } from "@/i18n/navigation";
import { PageHeader, StatusBadge } from "@/components/ui/page-header";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("dashboard");
  return { title: t("title") };
}

export default async function DashboardPage() {
  const user = await requireUser(PLATFORM_ROLES);
  const [t, locale, format] = await Promise.all([getTranslations(), getLocale(), getFormatter()]);

  const [[saloonStats], [userStats], recent] = await Promise.all([
    db
      .select({
        total: count(),
        active: sql<number>`count(*) filter (where ${saloons.isActive})`.mapWith(Number),
      })
      .from(saloons),
    db.select({ total: count() }).from(users).where(eq(users.role, "system_user")),
    db.select().from(saloons).orderBy(desc(saloons.createdAt)).limit(5),
  ]);

  const stats = [
    { label: t("dashboard.totalSaloons"), value: saloonStats.total, icon: Building2, tone: "bg-primary-50 text-primary" },
    { label: t("dashboard.activeSaloons"), value: saloonStats.active, icon: BuildingIcon, tone: "bg-emerald-50 text-emerald-600" },
    {
      label: t("dashboard.inactiveSaloons"),
      value: saloonStats.total - saloonStats.active,
      icon: CircleOff,
      tone: "bg-slate-100 text-slate-600",
    },
    { label: t("dashboard.systemUsers"), value: userStats.total, icon: Users, tone: "bg-secondary-50 text-secondary-600" },
  ];

  return (
    <>
      <PageHeader title={t("dashboard.title")} description={t("dashboard.welcome", { name: user.firstName })} />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-5">
            <span className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${s.tone}`}>
              <s.icon className="size-6" />
            </span>
            <div className="min-w-0">
              <p className="text-sm leading-snug text-slate-500">{s.label}</p>
              <p className="text-2xl font-bold text-slate-900">{format.number(s.value)}</p>
            </div>
          </div>
        ))}
      </div>

      <section className="card mt-6">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold text-slate-900">{t("dashboard.recentSaloons")}</h2>
          <Link href="/admin/saloons" className="text-sm font-medium text-primary-600 hover:text-primary">
            {t("dashboard.viewAll")}
          </Link>
        </div>
        {recent.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">{t("dashboard.noSaloons")}</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {recent.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-800">{s.name}</p>
                  <p className="truncate text-sm text-slate-500">
                    {[provinceName(s.province, locale), s.phone].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <StatusBadge active={s.isActive} labels={{ active: t("common.active"), inactive: t("common.inactive") }} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
