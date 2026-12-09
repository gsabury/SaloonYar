import type { Metadata } from "next";
import { and, asc, count, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { Plus } from "lucide-react";
import { db } from "@/db";
import { users, type User } from "@/db/schema";
import { requirePermission } from "@/lib/auth";
import { photoUrl } from "@/lib/uploads";
import { Link } from "@/i18n/navigation";
import { Avatar } from "@/components/ui/avatar";
import { PageHeader, StatusBadge } from "@/components/ui/page-header";
import { RowActions } from "@/components/ui/row-actions";
import { DataTable, type Column } from "@/components/data-table/data-table";
import { likePattern, parseListParams, PRINT_LIMIT } from "@/components/data-table/params";
import { deleteUser, setUserActive } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("users");
  return { title: t("title") };
}

const sortColumns = {
  name: users.firstName,
  username: users.username,
  email: users.email,
  status: users.isActive,
  created: users.createdAt,
};

export default async function UsersPage({ searchParams }: PageProps<"/[locale]/admin/users">) {
  await requirePermission("manageSystemUsers");
  const [t, sp] = await Promise.all([getTranslations(), searchParams]);
  const params = parseListParams(sp, {
    sortKeys: Object.keys(sortColumns) as (keyof typeof sortColumns)[],
    defaultSort: "created",
  });

  const filters: SQL[] = [eq(users.role, "system_user")];
  if (params.q) {
    const like = likePattern(params.q);
    filters.push(
      or(ilike(users.firstName, like), ilike(users.lastName, like), ilike(users.username, like), ilike(users.email, like))!,
    );
  }
  if (params.status) filters.push(eq(users.isActive, params.status === "active"));
  const where = and(...filters);
  const order = params.dir === "asc" ? asc : desc;

  const [rows, [{ total }]] = await Promise.all([
    db
      .select()
      .from(users)
      .where(where)
      .orderBy(order(sortColumns[params.sort]), ...(params.sort === "name" ? [order(users.lastName)] : []), desc(users.id))
      .limit(params.print ? PRINT_LIMIT : params.pageSize)
      .offset(params.print ? 0 : (params.page - 1) * params.pageSize),
    db.select({ total: count() }).from(users).where(where),
  ]);

  const statusLabels = { active: t("common.active"), inactive: t("common.inactive") };
  const columns: Column<User>[] = [
    {
      sortKey: "name",
      label: t("users.fullName"),
      cell: (u) => {
        const name = `${u.firstName} ${u.lastName}`;
        return (
          <div className="flex items-center gap-3">
            <Avatar src={photoUrl(u.photo)} name={name} className="size-9 text-sm print:size-7" />
            <span className="font-medium text-slate-800">{name}</span>
          </div>
        );
      },
    },
    {
      sortKey: "username",
      label: t("users.username"),
      className: "hidden sm:table-cell",
      cell: (u) => <bdi dir="ltr">{u.username}</bdi>,
    },
    {
      sortKey: "email",
      label: t("users.email"),
      className: "hidden md:table-cell",
      cell: (u) => <bdi dir="ltr">{u.email}</bdi>,
    },
    {
      sortKey: "status",
      label: t("common.status"),
      cell: (u) => <StatusBadge active={u.isActive} labels={statusLabels} />,
    },
  ];

  return (
    <>
      {!params.print && (
        <PageHeader
          title={t("users.title")}
          actions={
            <Link href="/admin/users/new" className="btn-secondary">
              <Plus className="size-4" />
              {t("users.add")}
            </Link>
          }
        />
      )}

      <DataTable
        title={t("users.title")}
        columns={columns}
        rows={rows}
        rowKey={(u) => u.id}
        total={total}
        params={params}
        searchPlaceholder={t("users.searchPlaceholder")}
        emptyText={t("users.empty")}
        actions={(u) => (
          <RowActions
            editHref={`/admin/users/${u.id}/edit`}
            active={u.isActive}
            onToggle={setUserActive.bind(null, u.id)}
            onDelete={deleteUser.bind(null, u.id)}
            deleteTitle={t("users.deleteTitle")}
            deleteText={t("users.deleteConfirm", { name: `${u.firstName} ${u.lastName}` })}
          />
        )}
      />
    </>
  );
}
