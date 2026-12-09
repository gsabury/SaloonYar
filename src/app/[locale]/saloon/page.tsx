import type { Metadata } from "next";
import { and, count, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { getFormatter, getTranslations } from "next-intl/server";
import { Contact, LogIn, Shirt, Users, type LucideIcon } from "lucide-react";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { displayName, MEMBER_KINDS, type MemberKind } from "@/lib/members";
import { can, SALOON_ROLES } from "@/lib/roles";
import { photoUrl } from "@/lib/uploads";
import { Link } from "@/i18n/navigation";
import { Avatar } from "@/components/ui/avatar";
import { PageHeader, StatusBadge } from "@/components/ui/page-header";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("dashboard");
  return { title: t("title") };
}

const KIND_STYLE: Record<MemberKind, { icon: LucideIcon; tone: string; bar: string }> = {
  users: { icon: Users, tone: "bg-primary-50 text-primary", bar: "bg-primary" },
  customers: { icon: Contact, tone: "bg-secondary-50 text-secondary-600", bar: "bg-secondary" },
  players: { icon: Shirt, tone: "bg-emerald-50 text-emerald-600", bar: "bg-emerald-500" },
};

/** Saloon dashboard: totals of the saloon's accounts, recent sign-ins and the newest people. */
export default async function SaloonDashboardPage() {
  const me = await requireUser(SALOON_ROLES);
  const [t, format] = await Promise.all([getTranslations(), getFormatter()]);
  const saloonId = me.saloonId!;

  const kinds = (Object.keys(MEMBER_KINDS) as MemberKind[]).filter((k) => can(me.role, MEMBER_KINDS[k].permission));
  const roles = kinds.map((k) => MEMBER_KINDS[k].role);

  const [byRole, [{ signIns }], recent] = await Promise.all([
    db
      .select({
        role: users.role,
        total: count(),
        active: sql<number>`count(*) filter (where ${users.isActive})`.mapWith(Number),
        newThisMonth: sql<number>`count(*) filter (where ${users.createdAt} >= date_trunc('month', now()))`.mapWith(Number),
      })
      .from(users)
      .where(and(eq(users.saloonId, saloonId), inArray(users.role, roles)))
      .groupBy(users.role),
    db
      .select({ signIns: count() })
      .from(users)
      .where(and(eq(users.saloonId, saloonId), inArray(users.role, roles), gte(users.lastLoginAt, sql`now() - interval '7 days'`))),
    db
      .select()
      .from(users)
      .where(and(eq(users.saloonId, saloonId), inArray(users.role, roles)))
      .orderBy(desc(users.createdAt))
      .limit(6),
  ]);

  const stat = (kind: MemberKind) =>
    byRole.find((r) => r.role === MEMBER_KINDS[kind].role) ?? { total: 0, active: 0, newThisMonth: 0 };
  const kindOf = (role: string) => kinds.find((k) => MEMBER_KINDS[k].role === role)!;
  const statusLabels = { active: t("common.active"), inactive: t("common.inactive") };

  return (
    <>
      <PageHeader title={t("dashboard.title")} description={t("dashboard.welcome", { name: me.firstName })} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kinds.map((kind) => {
          const s = stat(kind);
          const style = KIND_STYLE[kind];
          const pct = s.total ? Math.round((s.active / s.total) * 100) : 0;
          return (
            <Link key={kind} href={`/saloon/${kind}`} className="card group p-5 transition hover:shadow-md">
              <div className="flex items-center gap-4">
                <span className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${style.tone}`}>
                  <style.icon className="size-6" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm text-slate-500">{t(`members.${kind}.title`)}</p>
                  <p className="text-2xl font-bold text-slate-900">{format.number(s.total)}</p>
                </div>
              </div>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div className={`h-full rounded-full ${style.bar}`} style={{ width: `${pct}%` }} />
              </div>
              <div className="mt-2 flex justify-between gap-2 text-xs text-slate-500">
                <span>{t("saloonDashboard.activeOf", { active: s.active, total: s.total })}</span>
                <span>{t("saloonDashboard.newThisMonth", { count: s.newThisMonth })}</span>
              </div>
            </Link>
          );
        })}
        <div className="card p-5">
          <div className="flex items-center gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <LogIn className="size-6 rtl:rotate-180" />
            </span>
            <div className="min-w-0">
              <p className="text-sm text-slate-500">{t("saloonDashboard.signIns")}</p>
              <p className="text-2xl font-bold text-slate-900">{format.number(signIns)}</p>
            </div>
          </div>
          <p className="mt-4 text-xs text-slate-500">{t("saloonDashboard.signInsHint")}</p>
        </div>
      </div>

      <section className="card mt-6">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold text-slate-900">{t("saloonDashboard.recent")}</h2>
        </div>
        {recent.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">{t("saloonDashboard.noneYet")}</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {recent.map((u) => (
              <li key={u.id} className="flex items-center gap-3 px-5 py-3.5">
                <Avatar src={photoUrl(u.photo)} name={displayName(u)} className="size-9 text-sm" />
                <div className="min-w-0 flex-1">
                  <Link href={`/saloon/${kindOf(u.role)}/${u.id}/edit`} className="block truncate font-medium text-slate-800 hover:text-primary">
                    {displayName(u)}
                  </Link>
                  <p className="truncate text-sm text-slate-500">
                    {t(`roles.${u.role}`)} · {format.dateTime(u.createdAt, { dateStyle: "medium" })}
                  </p>
                </div>
                <StatusBadge active={u.isActive} labels={statusLabels} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
