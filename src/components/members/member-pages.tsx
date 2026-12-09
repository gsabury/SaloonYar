import { notFound } from "next/navigation";
import { and, asc, count, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { getFormatter, getTranslations } from "next-intl/server";
import { Pencil, Plus } from "lucide-react";
import { db } from "@/db";
import { users, type User } from "@/db/schema";
import { requirePermission } from "@/lib/auth";
import { isUuid } from "@/lib/forms";
import { createMember, deleteMember, setMemberActive, updateMember } from "@/lib/member-actions";
import { displayName, MEMBER_KINDS, type MemberKind } from "@/lib/members";
import { photoUrl } from "@/lib/uploads";
import { Link } from "@/i18n/navigation";
import { Avatar } from "@/components/ui/avatar";
import { DetailsDialog, type DetailItem } from "@/components/ui/details-dialog";
import { PageHeader, StatusBadge } from "@/components/ui/page-header";
import { RowActions } from "@/components/ui/row-actions";
import { DataTable, type Column } from "@/components/data-table/data-table";
import { likePattern, parseListParams, PRINT_LIMIT } from "@/components/data-table/params";
import { MemberForm } from "./member-form";

const sortColumns = {
  name: users.firstName,
  username: users.username,
  email: users.email,
  phone: users.phone,
  age: users.age,
  status: users.isActive,
  created: users.createdAt,
};

/** The saloon's accounts of one kind: data table with live search, sorting, paging and print. */
export async function MemberListPage({
  kind,
  searchParams,
}: {
  kind: MemberKind;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const fields = MEMBER_KINDS[kind];
  const me = await requirePermission(fields.permission);
  const [t, format, sp] = await Promise.all([getTranslations(), getFormatter(), searchParams]);
  const params = parseListParams(sp, {
    sortKeys: Object.keys(sortColumns) as (keyof typeof sortColumns)[],
    defaultSort: "created",
  });

  const filters: SQL[] = [eq(users.saloonId, me.saloonId!), eq(users.role, fields.role)];
  if (params.q) {
    const like = likePattern(params.q);
    filters.push(
      or(
        ilike(users.firstName, like),
        ilike(users.lastName, like),
        ilike(users.username, like),
        ilike(users.email, like),
        ilike(users.phone, like),
      )!,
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
  const when = (d: Date) => format.dateTime(d, { dateStyle: "medium", timeStyle: "short" });
  const ltrCell = (v: string | null) => <bdi dir="ltr">{v}</bdi>;

  const columns: Column<User>[] = [
    {
      sortKey: "name",
      label: fields.fullName ? t("members.fullName") : t("users.fullName"),
      cell: (u) => (
        <div className="flex items-center gap-3">
          <Avatar src={photoUrl(u.photo)} name={displayName(u)} className="size-9 text-sm print:size-7" />
          <span className="font-medium text-slate-800">{displayName(u)}</span>
        </div>
      ),
    },
    { sortKey: "username", label: t("users.username"), className: "hidden sm:table-cell", cell: (u) => ltrCell(u.username) },
  ];
  if (fields.email)
    columns.push({ sortKey: "email", label: t("users.email"), className: "hidden md:table-cell", cell: (u) => ltrCell(u.email) });
  if (fields.phone)
    columns.push({ sortKey: "phone", label: t("members.phone"), className: "hidden md:table-cell", cell: (u) => ltrCell(u.phone) });
  if (fields.age)
    columns.push({
      sortKey: "age",
      label: t("members.age"),
      className: "hidden lg:table-cell",
      cell: (u) => (u.age == null ? "" : format.number(u.age)),
    });
  columns.push({ sortKey: "status", label: t("common.status"), cell: (u) => <StatusBadge active={u.isActive} labels={statusLabels} /> });

  const details = (u: User): DetailItem[] => {
    const items: DetailItem[] = fields.fullName
      ? [{ label: t("members.fullName"), value: u.firstName }]
      : [
          { label: t("users.firstName"), value: u.firstName },
          { label: t("users.lastName"), value: u.lastName },
        ];
    if (fields.phone) items.push({ label: t("members.phone"), value: u.phone, ltr: true });
    if (fields.age) items.push({ label: t("members.age"), value: u.age == null ? null : format.number(u.age) });
    if (fields.email) items.push({ label: t("users.email"), value: u.email, ltr: true });
    return items;
  };

  return (
    <>
      {!params.print && (
        <PageHeader
          title={t(`members.${kind}.title`)}
          actions={
            <Link href={`/saloon/${kind}/new`} className="btn-secondary">
              <Plus className="size-4" />
              {t(`members.${kind}.add`)}
            </Link>
          }
        />
      )}

      <DataTable
        title={t(`members.${kind}.title`)}
        columns={columns}
        rows={rows}
        rowKey={(u) => u.id}
        total={total}
        params={params}
        searchPlaceholder={t(`members.${kind}.searchPlaceholder`)}
        emptyText={t(`members.${kind}.empty`)}
        actions={(u) => (
          <RowActions
            before={
              <DetailsDialog
                buttonLabel={t(`members.${kind}.view`)}
                title={displayName(u)}
                subtitle={t(`roles.${u.role}`)}
                imageUrl={photoUrl(u.photo)}
                placeholder={<Avatar name={displayName(u)} className="size-20 text-2xl" />}
                badge={<StatusBadge active={u.isActive} labels={statusLabels} />}
                sections={[
                  { title: t("members.details"), items: details(u) },
                  {
                    title: t("members.account"),
                    items: [
                      { label: t("users.username"), value: u.username, ltr: true },
                      { label: t("profile.lastLogin"), value: u.lastLoginAt ? when(u.lastLoginAt) : t("saloons.never") },
                      { label: t("common.createdAt"), value: when(u.createdAt) },
                      { label: t("saloons.updatedAt"), value: when(u.updatedAt) },
                    ],
                  },
                ]}
                footer={
                  <Link href={`/saloon/${kind}/${u.id}/edit`} className="btn-primary">
                    <Pencil className="size-4" />
                    {t("common.edit")}
                  </Link>
                }
              />
            }
            editHref={`/saloon/${kind}/${u.id}/edit`}
            active={u.isActive}
            onToggle={setMemberActive.bind(null, kind, u.id)}
            onDelete={deleteMember.bind(null, kind, u.id)}
            deleteTitle={t(`members.${kind}.deleteTitle`)}
            deleteText={t(`members.${kind}.deleteConfirm`, { name: displayName(u) })}
          />
        )}
      />
    </>
  );
}

export async function NewMemberPage({ kind }: { kind: MemberKind }) {
  await requirePermission(MEMBER_KINDS[kind].permission);
  const t = await getTranslations();
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t(`members.${kind}.add`)} />
      <MemberForm kind={kind} action={createMember.bind(null, kind)} />
    </div>
  );
}

export async function EditMemberPage({ kind, params }: { kind: MemberKind; params: Promise<{ id: string }> }) {
  const me = await requirePermission(MEMBER_KINDS[kind].permission);
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const [member] = await db
    .select({
      firstName: users.firstName,
      lastName: users.lastName,
      username: users.username,
      email: users.email,
      phone: users.phone,
      age: users.age,
      photo: users.photo,
    })
    .from(users)
    .where(and(eq(users.id, id), eq(users.saloonId, me.saloonId!), eq(users.role, MEMBER_KINDS[kind].role)))
    .limit(1);
  if (!member) notFound();

  const t = await getTranslations();
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t(`members.${kind}.edit`)} description={displayName(member)} />
      <MemberForm
        kind={kind}
        action={updateMember.bind(null, kind, id)}
        member={{ ...member, photoUrl: photoUrl(member.photo) }}
      />
    </div>
  );
}
