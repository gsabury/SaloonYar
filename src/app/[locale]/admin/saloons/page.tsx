import type { Metadata } from "next";
import { and, asc, count, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { Building2, Plus } from "lucide-react";
import { db } from "@/db";
import { saloons, users, type Saloon } from "@/db/schema";
import { requirePermission } from "@/lib/auth";
import { provinceName } from "@/lib/provinces";
import { photoUrl } from "@/lib/uploads";
import { DetailsDialog } from "@/components/ui/details-dialog";
import { Link } from "@/i18n/navigation";
import { PageHeader, StatusBadge } from "@/components/ui/page-header";
import { RowActions } from "@/components/ui/row-actions";
import { DataTable, type Column } from "@/components/data-table/data-table";
import { likePattern, parseListParams, PRINT_LIMIT } from "@/components/data-table/params";
import { deleteSaloon, setSaloonActive } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("saloons");
  return { title: t("title") };
}

const sortColumns = {
  name: saloons.name,
  phone: saloons.phone,
  username: users.username,
  province: saloons.province,
  owner: saloons.ownerFirstName,
  status: saloons.isActive,
  created: saloons.createdAt,
};

type Row = { saloon: Saloon; username: string | null; lastLoginAt: Date | null };

export default async function SaloonsPage({ searchParams }: PageProps<"/[locale]/admin/saloons">) {
  await requirePermission("manageSaloons");
  const [t, locale, format, sp] = await Promise.all([getTranslations(), getLocale(), getFormatter(), searchParams]);
  const params = parseListParams(sp, {
    sortKeys: Object.keys(sortColumns) as (keyof typeof sortColumns)[],
    defaultSort: "created",
  });

  const filters: SQL[] = [];
  if (params.q) {
    const like = likePattern(params.q);
    filters.push(or(ilike(saloons.name, like), ilike(saloons.phone, like), ilike(users.username, like), ilike(saloons.address, like))!);
  }
  if (params.status) filters.push(eq(saloons.isActive, params.status === "active"));
  const where = and(...filters);

  // Each saloon has one login account (saloon_admin); show its username.
  const accountJoin = and(eq(users.saloonId, saloons.id), eq(users.role, "saloon_admin"));
  const order = params.dir === "asc" ? asc : desc;
  const limit = params.print ? PRINT_LIMIT : params.pageSize;

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({ saloon: saloons, username: users.username, lastLoginAt: users.lastLoginAt })
      .from(saloons)
      .leftJoin(users, accountJoin)
      .where(where)
      .orderBy(order(sortColumns[params.sort]), desc(saloons.id))
      .limit(limit)
      .offset(params.print ? 0 : (params.page - 1) * params.pageSize),
    db.select({ total: count() }).from(saloons).leftJoin(users, accountJoin).where(where),
  ]);

  const statusLabels = { active: t("common.active"), inactive: t("common.inactive") };
  const when = (d: Date) => format.dateTime(d, { dateStyle: "medium", timeStyle: "short" });
  const columns: Column<Row>[] = [
    {
      sortKey: "name",
      label: t("saloons.name"),
      cell: ({ saloon: s }) => (
        <div className="flex items-center gap-3">
          <SaloonLogo src={photoUrl(s.logo)} className="size-10 print:size-8" />
          <div className="min-w-0">
            <p className="font-medium whitespace-nowrap text-slate-800">{s.name}</p>
            <p className="max-w-60 truncate text-xs text-slate-500 print:max-w-none print:whitespace-normal">{s.address}</p>
          </div>
        </div>
      ),
    },
    {
      sortKey: "phone",
      label: t("saloons.phone"),
      className: "whitespace-nowrap",
      cell: ({ saloon: s }) => <bdi dir="ltr">{s.phone}</bdi>,
    },
    {
      sortKey: "username",
      label: t("saloons.username"),
      className: "hidden md:table-cell",
      cell: ({ username }) => <bdi dir="ltr">{username}</bdi>,
    },
    {
      sortKey: "province",
      label: t("saloons.province"),
      className: "hidden lg:table-cell",
      cell: ({ saloon: s }) => provinceName(s.province, locale),
    },
    {
      sortKey: "owner",
      label: t("saloons.ownerName"),
      className: "hidden xl:table-cell",
      cell: ({ saloon: s }) => [s.ownerFirstName, s.ownerLastName].filter(Boolean).join(" "),
    },
    {
      sortKey: "status",
      label: t("common.status"),
      cell: ({ saloon: s }) => <StatusBadge active={s.isActive} labels={statusLabels} />,
    },
  ];

  return (
    <>
      {!params.print && (
        <PageHeader
          title={t("saloons.title")}
          actions={
            <Link href="/admin/saloons/new" className="btn-secondary">
              <Plus className="size-4" />
              {t("saloons.add")}
            </Link>
          }
        />
      )}

      <DataTable
        title={t("saloons.title")}
        columns={columns}
        rows={rows}
        rowKey={(r) => r.saloon.id}
        total={total}
        params={params}
        searchPlaceholder={t("saloons.searchPlaceholder")}
        emptyText={t("saloons.empty")}
        actions={({ saloon: s, username, lastLoginAt }) => (
          <RowActions
            before={
              <DetailsDialog
                buttonLabel={t("saloons.view")}
                title={s.name}
                subtitle={provinceName(s.province, locale) || undefined}
                imageUrl={photoUrl(s.logo)}
                placeholder={<SaloonLogo src={null} className="size-20" />}
                badge={<StatusBadge active={s.isActive} labels={statusLabels} />}
                sections={[
                  {
                    title: t("saloons.details"),
                    items: [
                      { label: t("saloons.name"), value: s.name },
                      { label: t("saloons.phone"), value: s.phone, ltr: true },
                      { label: t("saloons.email"), value: s.email, ltr: true },
                      { label: t("saloons.province"), value: provinceName(s.province, locale) },
                      { label: t("saloons.address"), value: s.address, full: true },
                    ],
                  },
                  {
                    title: t("saloons.owner"),
                    items: [
                      { label: t("saloons.ownerName"), value: [s.ownerFirstName, s.ownerLastName].filter(Boolean).join(" ") },
                      { label: t("saloons.ownerPhone"), value: s.ownerPhone, ltr: true },
                      { label: t("saloons.ownerEmail"), value: s.ownerEmail, ltr: true },
                    ],
                  },
                  {
                    title: t("saloons.account"),
                    items: [
                      { label: t("saloons.username"), value: username, ltr: true },
                      { label: t("saloons.lastLogin"), value: lastLoginAt ? when(lastLoginAt) : t("saloons.never") },
                      { label: t("common.createdAt"), value: when(s.createdAt) },
                      { label: t("saloons.updatedAt"), value: when(s.updatedAt) },
                    ],
                  },
                ]}
                footer={
                  <Link href={`/admin/saloons/${s.id}/edit`} className="btn-primary">
                    {t("common.edit")}
                  </Link>
                }
              />
            }
            editHref={`/admin/saloons/${s.id}/edit`}
            active={s.isActive}
            onToggle={setSaloonActive.bind(null, s.id)}
            onDelete={deleteSaloon.bind(null, s.id)}
            deleteTitle={t("saloons.deleteTitle")}
            deleteText={t("saloons.deleteConfirm", { name: s.name })}
          />
        )}
      />
    </>
  );
}

/* eslint-disable @next/next/no-img-element -- logos come from our own authenticated file route */
function SaloonLogo({ src, className }: { src: string | null; className: string }) {
  return src ? (
    <img src={src} alt="" className={`${className} shrink-0 rounded-lg border border-slate-200 bg-white object-contain p-0.5`} />
  ) : (
    <span className={`${className} flex shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-300`}>
      <Building2 className="size-1/2" />
    </span>
  );
}
