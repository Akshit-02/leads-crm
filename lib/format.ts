import type { Company } from "./companies";
import type { ListSchema, Row } from "./filters";

const parseUrl = (value: string | null) => {
  try {
    const url = new URL(value ?? "");
    return /^https?:$/.test(url.protocol) ? url : null;
  } catch {
    return null;
  }
};

/** Only http(s) links are ever rendered as links. */
export const safeUrl = (value: string | null) => parseUrl(value)?.href;

export const domainOf = (value: string | null) =>
  parseUrl(value)
    ?.hostname.replace(/^www\./, "")
    .toLowerCase() ?? "";

export const withScheme = (value?: string | null) => {
  const text = value?.trim() ?? "";
  return !text || /^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`;
};

export const formatDate = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "";

export const locationOf = (c: Company) =>
  [c.city, c.state, c.country].filter(Boolean).join(", ");

const csvCell = (value: string) => {
  // Stop spreadsheets from running text as a formula; phone numbers are safe.
  const isPhone = /^\+?[\d\s()-]+$/.test(value);
  const text = /^[=+\-@\t\r]/.test(value) && !isPhone ? `'${value}` : value;
  return `"${text.replace(/"/g, '""')}"`;
};

/** Saves rows of text as a CSV file on the user's device. */
export function downloadCells(filename: string, rows: string[][]) {
  const text = rows.map((cells) => cells.map(csvCell).join(",")).join("\r\n");
  // The byte-order mark makes Excel read the file as UTF-8.
  const blob = new Blob(["\uFEFF" + text], { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export function downloadCsv<T extends Row>(schema: ListSchema<T>, rows: T[]) {
  downloadCells(`${schema.nouns[0]}.csv`, [
    schema.csv.map(([title]) => title),
    ...rows.map((row) => schema.csv.map(([, get]) => get(row) ?? "")),
  ]);
}
