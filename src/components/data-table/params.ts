export const PAGE_SIZES = [10, 25, 50, 100] as const;
export const DEFAULT_PAGE_SIZE = 10;
/** Upper limit for "print all matching rows". */
export const PRINT_LIMIT = 5000;

export type SortDir = "asc" | "desc";

export type ListParams<S extends string = string> = {
  q: string;
  status: "" | "active" | "inactive";
  page: number;
  pageSize: number;
  sort: S;
  dir: SortDir;
  print: boolean;
};

type SearchParams = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Reads list options from the URL, falling back to safe defaults for anything unexpected. */
export function parseListParams<S extends string>(
  sp: SearchParams,
  opts: { sortKeys: readonly S[]; defaultSort: S; defaultDir?: SortDir },
): ListParams<S> {
  const status = one(sp.status);
  const size = Number(one(sp.size));
  const sort = one(sp.sort) as S;
  const dir = one(sp.dir);

  return {
    q: (one(sp.q) ?? "").trim().slice(0, 100),
    status: status === "active" || status === "inactive" ? status : "",
    page: Math.max(1, Math.floor(Number(one(sp.page))) || 1),
    pageSize: (PAGE_SIZES as readonly number[]).includes(size) ? size : DEFAULT_PAGE_SIZE,
    sort: opts.sortKeys.includes(sort) ? sort : opts.defaultSort,
    dir: dir === "asc" || dir === "desc" ? dir : (opts.defaultDir ?? "desc"),
    print: one(sp.print) === "1",
  };
}

/** Escapes % and _ so the search text is matched literally by ILIKE. */
export const likePattern = (q: string) => `%${q.replace(/[\\%_]/g, "\\$&")}%`;
