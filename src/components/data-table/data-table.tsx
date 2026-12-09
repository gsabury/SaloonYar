import type { ReactNode } from "react";
import { getFormatter, getTranslations } from "next-intl/server";
import { AutoPrint, DataTablePagination, DataTableShell, DataTableToolbar, PrintButton, SortHeader } from "./client";
import type { ListParams } from "./params";

export type Column<T> = {
  /** Sort key understood by the page's query; leave out for columns that cannot be sorted. */
  sortKey?: string;
  label: string;
  cell: (row: T) => ReactNode;
  /** Tailwind classes for both header and cells, e.g. responsive "hidden md:table-cell". */
  className?: string;
};

type Props<T> = {
  title: string;
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  total: number;
  params: ListParams;
  searchPlaceholder: string;
  emptyText: string;
  statusFilter?: boolean;
  /** Edit / delete buttons etc. Never printed. */
  actions?: (row: T) => ReactNode;
};

/**
 * Standard list table: live search, status filter, page size, column sorting,
 * pagination and printing. With ?print=1 it renders a print layout of every matching row.
 */
export async function DataTable<T>(props: Props<T>) {
  const { columns, rows, rowKey, total, params, actions } = props;
  const [t, format] = await Promise.all([getTranslations("common"), getFormatter()]);

  if (params.print) {
    return (
      <div className="print-area">
        <AutoPrint />
        <div className="mb-6 flex items-end justify-between gap-4 border-b border-slate-300 pb-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{props.title}</h1>
            <p className="mt-1 text-sm text-slate-500">
              {t("printedOn", { date: format.dateTime(new Date(), { dateStyle: "medium", timeStyle: "short" }) })} ·{" "}
              {t("records", { count: total })}
            </p>
          </div>
          <PrintButton />
        </div>
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className="border border-slate-300 bg-slate-100 px-2 py-1.5 text-start font-semibold">#</th>
              {columns.map((c) => (
                <th key={c.label} className="border border-slate-300 bg-slate-100 px-2 py-1.5 text-start font-semibold">
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={rowKey(row)} className="break-inside-avoid">
                <td className="border border-slate-300 px-2 py-1.5">{format.number(i + 1)}</td>
                {columns.map((c) => (
                  <td key={c.label} className="border border-slate-300 px-2 py-1.5 align-top">
                    {c.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  const lastPage = Math.max(1, Math.ceil(total / params.pageSize));
  const from = total === 0 ? 0 : (params.page - 1) * params.pageSize + 1;
  const to = Math.min(params.page * params.pageSize, total);

  return (
    <DataTableShell>
      <DataTableToolbar
        q={params.q}
        status={params.status}
        pageSize={params.pageSize}
        searchPlaceholder={props.searchPlaceholder}
        statusFilter={props.statusFilter}
      />

      {rows.length === 0 ? (
        <p className="p-10 text-center text-sm text-slate-500">{props.emptyText}</p>
      ) : (
        <div className="relative overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
              <tr>
                {columns.map((c) => (
                  <th key={c.label} className={`px-4 py-3 text-start font-medium whitespace-nowrap ${c.className ?? ""}`}>
                    {c.sortKey ? <SortHeader column={c.sortKey} label={c.label} sort={params.sort} dir={params.dir} /> : c.label}
                  </th>
                ))}
                {actions && (
                  <th className="px-4 py-3">
                    <span className="sr-only">{t("actions")}</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => (
                <tr key={rowKey(row)} className="hover:bg-slate-50/60">
                  {columns.map((c) => (
                    <td key={c.label} className={`px-4 py-3 text-slate-600 ${c.className ?? ""}`}>
                      {c.cell(row)}
                    </td>
                  ))}
                  {actions && <td className="px-4 py-3">{actions(row)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <DataTablePagination
        page={Math.min(params.page, lastPage)}
        lastPage={lastPage}
        summary={t("showing", { from: format.number(from), to: format.number(to), total: format.number(total) })}
      />
    </DataTableShell>
  );
}
