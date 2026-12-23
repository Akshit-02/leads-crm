import { labelOf, type Option, type Status } from "./options";

/** Stands for "this field is empty" in a filter. */
export const NOT_SET = "(none)";

export interface Row {
  id: string;
  name: string | null;
  status: string | null;
  createdAt: string | null;
}

/** A filter that matches a single-value field. */
export interface Facet<T> {
  label: string;
  value: (row: T) => string | null;
  /** What to show for the value, when it is not simply its label. */
  text?: (row: T) => string;
}

/** Describes how a kind of record is searched, filtered and exported. */
export interface ListSchema<T extends Row> {
  path: string;
  /** Plural and singular, lower case. */
  nouns: [string, string];
  statuses: Status[];
  searchHint: string;
  searchText: (row: T) => (string | null)[];
  /** Keyed by URL parameter. Every list has "status". */
  facets: Record<string, Facet<T>> & { status: Facet<T> };
  /** What can be filtered by whether it is there, keyed by URL value. */
  presence: Record<string, { label: string; filled: (row: T) => boolean }>;
  csv: [title: string, get: (row: T) => string | null][];
}

export interface Filters {
  q: string;
  facets: Record<string, string[]>;
  has: string[];
  missing: string[];
  /** Inclusive local dates, YYYY-MM-DD. */
  from: string;
  to: string;
}

export const facetValue = <T>(row: T, facet: Facet<T>) =>
  facet.value(row)?.trim() || NOT_SET;

const textOf = <T>(row: T, facet: Facet<T>, value: string) =>
  value === NOT_SET ? "Not set" : (facet.text?.(row) ?? labelOf(value));

export function facetLabel<T>(rows: T[], facet: Facet<T>, value: string) {
  if (value === NOT_SET) return "Not set";
  const row = facet.text && rows.find((r) => facetValue(r, facet) === value);
  return row ? textOf(row, facet, value) : labelOf(value);
}

export function parseFilters<T extends Row>(
  schema: ListSchema<T>,
  params: URLSearchParams,
): Filters {
  const date = (key: string) => {
    const value = params.get(key) ?? "";
    return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : "";
  };
  const presence = (key: string) =>
    params.getAll(key).filter((v) => Object.hasOwn(schema.presence, v));
  return {
    q: params.get("q") ?? "",
    facets: Object.fromEntries(
      Object.keys(schema.facets).map((key) => [key, params.getAll(key)]),
    ),
    has: presence("has"),
    missing: presence("missing"),
    from: date("from"),
    to: date("to"),
  };
}

export function filtersToParams({
  facets,
  ...rest
}: Partial<Filters>): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...facets, ...rest })) {
    for (const item of [value].flat()) if (item) params.append(key, item);
  }
  return params;
}

export const listHref = (path: string, filters: Partial<Filters>) =>
  `${path}?${filtersToParams(filters)}`;

/** Local calendar date of a timestamp, as YYYY-MM-DD. */
export function localDay(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** `ignore` leaves one facet out, to count what its other values would give. */
export function applyFilters<T extends Row>(
  schema: ListSchema<T>,
  rows: T[],
  filters: Filters,
  ignore?: string,
): T[] {
  const words = filters.q.toLowerCase().split(/\s+/).filter(Boolean);
  const facets = Object.entries(schema.facets).filter(
    ([key]) => key !== ignore && filters.facets[key]?.length,
  );
  return rows.filter((row) => {
    for (const [key, facet] of facets) {
      if (!filters.facets[key].includes(facetValue(row, facet))) return false;
    }
    if (!filters.has.every((key) => schema.presence[key].filled(row)))
      return false;
    if (filters.missing.some((key) => schema.presence[key].filled(row)))
      return false;
    const day = localDay(row.createdAt);
    if (filters.from && day < filters.from) return false;
    if (filters.to && day > filters.to) return false;
    if (!words.length) return true;
    const text = schema
      .searchText(row)
      .filter(Boolean)
      .join("\n")
      .toLowerCase();
    return words.every((word) => text.includes(word));
  });
}

export interface FacetCount extends Option {
  count: number;
}

export function countFacet<T>(rows: T[], facet: Facet<T>): FacetCount[] {
  const counts = new Map<string, FacetCount>();
  for (const row of rows) {
    const value = facetValue(row, facet);
    const entry = counts.get(value);
    if (entry) entry.count++;
    else
      counts.set(value, { value, label: textOf(row, facet, value), count: 1 });
  }
  return [...counts.values()].sort(
    (a, b) =>
      Number(a.value === NOT_SET) - Number(b.value === NOT_SET) ||
      b.count - a.count ||
      a.label.localeCompare(b.label),
  );
}

/** The usual options, followed by any other values already in use. */
export function suggestions<T>(
  rows: T[],
  facet: Facet<T>,
  usual: Option[] = [],
) {
  const known = new Set(usual.map((o) => o.value));
  const used = countFacet(rows, facet).filter(
    (o) => o.value !== NOT_SET && !known.has(o.value),
  );
  return [...usual, ...used.map(({ value, label }) => ({ value, label }))];
}
