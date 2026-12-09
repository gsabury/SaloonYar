"use client";

import { createContext, useContext, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, LoaderCircle, Printer, Search, X } from "lucide-react";
import { PAGE_SIZES, type SortDir } from "./params";

type Update = Record<string, string | null>;
const Ctx = createContext<{ update: (u: Update, keepPage?: boolean) => void; pending: boolean } | null>(null);

function useTable() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("Data table parts must be inside <DataTableShell>");
  return ctx;
}

/**
 * Holds the table's URL state. Filters, sorting and paging change the query string
 * with a client-side navigation, so only the table data is refetched (no page reload).
 */
export function DataTableShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const [pending, startTransition] = useTransition();

  const update = (u: Update, keepPage = false) => {
    const next = new URLSearchParams(search.toString());
    for (const [k, v] of Object.entries(u)) {
      if (v === null || v === "") next.delete(k);
      else next.set(k, v);
    }
    if (!keepPage) next.delete("page");
    const qs = next.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  };

  return (
    <Ctx.Provider value={{ update, pending }}>
      <div className="card relative overflow-hidden" aria-busy={pending}>
        {pending && <div className="absolute inset-x-0 top-0 z-10 h-0.5 animate-pulse bg-secondary" />}
        {children}
      </div>
    </Ctx.Provider>
  );
}

export function DataTableToolbar({
  q,
  status,
  pageSize,
  searchPlaceholder,
  statusFilter = true,
}: {
  q: string;
  status: string;
  pageSize: number;
  searchPlaceholder: string;
  statusFilter?: boolean;
}) {
  const t = useTranslations("common");
  const { update, pending } = useTable();
  const [text, setText] = useState(q);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const search = useSearchParams();

  useEffect(() => () => clearTimeout(timer.current), []);

  const onType = (value: string) => {
    setText(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => update({ q: value.trim() }), 350);
  };

  const print = () => {
    const params = new URLSearchParams(search.toString());
    params.set("print", "1");
    params.delete("page");
    window.open(`${window.location.pathname}?${params}`, "_blank", "noopener");
  };

  return (
    <div className="flex flex-col gap-3 border-b border-slate-100 p-4 md:flex-row md:items-center">
      <div className="relative flex-1">
        {pending ? (
          <LoaderCircle className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-slate-400" />
        ) : (
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
        )}
        <input
          type="search"
          value={text}
          onChange={(e) => onType(e.target.value)}
          placeholder={searchPlaceholder}
          aria-label={t("search")}
          className="input ps-9 pe-9 [&::-webkit-search-cancel-button]:hidden"
        />
        {text && (
          <button
            type="button"
            onClick={() => onType("")}
            aria-label={t("clear")}
            className="absolute end-2 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded text-slate-400 hover:text-slate-600"
          >
            <X className="size-4" />
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {statusFilter && (
          <select
            value={status}
            onChange={(e) => update({ status: e.target.value })}
            aria-label={t("status")}
            className="input w-auto min-w-32 flex-1 md:flex-none"
          >
            <option value="">{t("allStatuses")}</option>
            <option value="active">{t("active")}</option>
            <option value="inactive">{t("inactive")}</option>
          </select>
        )}
        <label className="flex items-center gap-2 text-sm whitespace-nowrap text-slate-500">
          {t("perPage")}
          <select value={pageSize} onChange={(e) => update({ size: e.target.value })} className="input w-20">
            {PAGE_SIZES.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={print} className="btn-ghost">
          <Printer className="size-4" />
          {t("print")}
        </button>
      </div>
    </div>
  );
}

export function SortHeader({ column, label, sort, dir }: { column: string; label: string; sort: string; dir: SortDir }) {
  const { update } = useTable();
  const active = sort === column;
  const Icon = !active ? ArrowUpDown : dir === "asc" ? ArrowUp : ArrowDown;
  return (
    <button
      type="button"
      onClick={() => update({ sort: column, dir: active && dir === "asc" ? "desc" : "asc" })}
      className={`group inline-flex items-center gap-1.5 uppercase hover:text-slate-800 ${active ? "text-slate-800" : ""}`}
    >
      {label}
      <Icon className={`size-3.5 ${active ? "text-secondary" : "text-slate-300 group-hover:text-slate-500"}`} />
    </button>
  );
}

export function DataTablePagination({ page, lastPage, summary }: { page: number; lastPage: number; summary: string }) {
  const t = useTranslations("common");
  const format = useFormatter();
  const { update } = useTable();
  const go = (p: number) => update({ page: p > 1 ? String(p) : null }, true);

  // Current page, its neighbours, and the first and last pages.
  const pages = [...new Set([1, page - 1, page, page + 1, lastPage])].filter((p) => p >= 1 && p <= lastPage).sort((a, b) => a - b);

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-sm text-slate-500 sm:flex-row">
      <span>{summary}</span>
      {lastPage > 1 && (
        <nav className="flex items-center gap-1" aria-label="Pagination">
          <button type="button" disabled={page <= 1} onClick={() => go(page - 1)} className="icon-btn disabled:opacity-40" aria-label={t("previous")}>
            <ChevronLeft className="size-4 rtl:rotate-180" />
          </button>
          {pages.map((p, i) => (
            <span key={p} className="flex items-center gap-1">
              {i > 0 && p - pages[i - 1] > 1 && <span className="px-1">…</span>}
              <button
                type="button"
                onClick={() => go(p)}
                aria-current={p === page ? "page" : undefined}
                className={`min-w-9 rounded-lg px-2 py-1.5 font-medium transition ${
                  p === page ? "bg-primary text-white" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {format.number(p)}
              </button>
            </span>
          ))}
          <button type="button" disabled={page >= lastPage} onClick={() => go(page + 1)} className="icon-btn disabled:opacity-40" aria-label={t("next")}>
            <ChevronRight className="size-4 rtl:rotate-180" />
          </button>
        </nav>
      )}
    </div>
  );
}

/** Opens the print dialog once the print view has loaded. */
export function AutoPrint() {
  useEffect(() => {
    const id = setTimeout(() => window.print(), 300);
    return () => clearTimeout(id);
  }, []);
  return null;
}

export function PrintButton() {
  const t = useTranslations("common");
  return (
    <button type="button" onClick={() => window.print()} className="btn-primary print:hidden">
      <Printer className="size-4" />
      {t("print")}
    </button>
  );
}
