import { CAMPAIGN_CONTACT_FIELDS, CAMPAIGN_FIELDS } from "./campaigns";
import { COMPANY_FIELDS, toCompany, type RawCompany } from "./companies";
import { CONTACT_FIELDS } from "./contacts";
import { recentChanges } from "./recentChanges";
import { SENDER_FIELDS } from "./senderEmails";

/** Every list the app loads, with its field in the API. */
export const RECORDS = {
  companies: { field: "listCompanies", fields: COMPANY_FIELDS },
  contacts: { field: "listContacts", fields: CONTACT_FIELDS },
  senders: { field: "listSenderEmails", fields: SENDER_FIELDS },
  campaigns: { field: "listCampaigns", fields: CAMPAIGN_FIELDS },
  members: { field: "listCampaignContacts", fields: CAMPAIGN_CONTACT_FIELDS },
};
export type RecordKind = keyof typeof RECORDS;

export interface RecordsPage<T> {
  items: T[];
  nextToken: string | null;
  /** When this page was read from the database. */
  readAt: string;
}

interface Dated {
  id: string;
  createdAt: string | null;
  updatedAt: string | null;
}

/** Makes the next load of these records read the database. */
export async function expireRecords(kind: RecordKind) {
  const response = await fetch(`/api/records/${kind}`, { method: "POST" });
  if (!response.ok) {
    throw new Error(`The server responded with status ${response.status}.`);
  }
}

async function loadPage<T>(kind: RecordKind, cursor: string | null) {
  const query = cursor ? `?${new URLSearchParams({ cursor })}` : "";
  const response = await fetch(`/api/records/${kind}${query}`);
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) {
    throw new Error(
      body?.error ?? `The server responded with status ${response.status}.`,
    );
  }
  if (kind === "companies") {
    body.items = (body.items as RawCompany[]).map(toCompany);
  }
  return body as RecordsPage<T>;
}

/**
 * All records of one kind, newest first, from the server's cache or, when
 * `live`, from the database. `readAt` is how old they are at most.
 */
export async function loadRecords<T extends Dated>(
  kind: RecordKind,
  live: boolean,
): Promise<{ rows: T[]; readAt: string }> {
  if (live) await expireRecords(kind);

  const first = await loadPage<T>(kind, null);
  const rows = new Map<string, T>();
  let page = first;
  for (;;) {
    for (const row of page.items) rows.set(row.id, row);
    if (!page.nextToken) break;
    try {
      page = await loadPage<T>(kind, page.nextToken);
    } catch (e) {
      // The cache can hold the start of a list whose next page is gone and can
      // no longer be read from where it left off. Starting over solves that.
      if (live) throw e;
      return loadRecords(kind, true);
    }
  }

  // What was saved in this browser after the cache was filled.
  for (const row of await recentChanges<T>(kind, first.readAt)) {
    const known = rows.get(row.id);
    if (!known || (row.updatedAt ?? "") > (known.updatedAt ?? "")) {
      rows.set(row.id, row);
    }
  }
  return {
    rows: [...rows.values()].sort((a, b) =>
      (b.createdAt ?? "").localeCompare(a.createdAt ?? ""),
    ),
    readAt: first.readAt,
  };
}
