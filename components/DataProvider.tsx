"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  addToCampaign,
  createCampaign,
  removeFromCampaign,
  updateCampaign,
  updateCampaignContact,
  type Campaign,
  type CampaignContact,
  type CampaignInput,
} from "@/lib/campaigns";
import {
  createCompany,
  updateCompany,
  type Company,
  type CompanyInput,
} from "@/lib/companies";
import {
  createContact,
  updateContact,
  type Contact,
  type ContactInput,
} from "@/lib/contacts";
import type { CampaignRow, CompanyRow, ContactRow } from "@/lib/lists";
import { rememberChanges } from "@/lib/recentChanges";
import { expireRecords, loadRecords, type RecordKind } from "@/lib/records";
import {
  createSenderEmail,
  updateSenderEmail,
  type SenderEmail,
  type SenderEmailInput,
} from "@/lib/senderEmails";

export interface Store<T, Input> {
  rows: T[];
  /** True until the first load has succeeded or failed. */
  starting: boolean;
  loading: boolean;
  error: string | null;
  /** When the records were read from the database, at the earliest. */
  readAt: string | null;
  /** Reads all records from the database, past the cache, if it can. */
  refresh: () => Promise<boolean>;
  create: (input: Input) => Promise<T>;
  update: (id: string, input: Input) => Promise<T>;
  /** Shows records that were saved elsewhere, such as by an import. */
  merge: (saved: T[]) => void;
}

interface Row {
  id: string;
  createdAt: string | null;
  updatedAt: string | null;
}

/**
 * Keeps later loads from the server's cache in step with a change. The big
 * lists stay cached, and get the change from this browser's own copy.
 */
async function noteChange(kind: RecordKind, saved: Row[]) {
  if (kind === "companies" || kind === "contacts") {
    await rememberChanges(kind, saved);
    return;
  }
  try {
    await expireRecords(kind);
  } catch (e) {
    // The change itself is saved, so this must not look like a failure.
    console.warn("Could not clear the cache", e);
  }
}

/** Loads all records of one kind and keeps them in step with every change. */
function useRows<T extends Row, Input>(
  kind: RecordKind,
  updateOne: (id: string, input: Input) => Promise<T>,
) {
  const [rows, setRows] = useState<T[]>([]);
  const [starting, setStarting] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [readAt, setReadAt] = useState<string | null>(null);

  const load = useCallback(
    async (live: boolean) => {
      setLoading(true);
      try {
        const loaded = await loadRecords<T>(kind, live);
        setRows(loaded.rows);
        setReadAt(loaded.readAt);
        setError(null);
        return true;
      } catch (e) {
        setError((e as Error).message);
        return false;
      } finally {
        setLoading(false);
        setStarting(false);
      }
    },
    [kind],
  );
  const refresh = useCallback(() => load(true), [load]);

  useEffect(() => {
    void load(false);
  }, [load]);

  const update = useCallback(
    async (id: string, input: Input) => {
      const row = await updateOne(id, input);
      setRows((all) => all.map((r) => (r.id === id ? row : r)));
      await noteChange(kind, [row]);
      return row;
    },
    [kind, updateOne],
  );

  const merge = useCallback(
    (saved: T[]) => {
      if (!saved.length) return;
      void noteChange(kind, saved);
      setRows((all) => {
        const byId = new Map(saved.map((row) => [row.id, row]));
        const known = new Set(all.map((row) => row.id));
        return [
          ...saved.filter((row) => !known.has(row.id)).reverse(),
          ...all.map((row) => byId.get(row.id) ?? row),
        ];
      });
    },
    [kind],
  );

  /** Stops showing records that were removed. */
  const drop = useCallback(
    (ids: string[]) => {
      if (!ids.length) return;
      void noteChange(kind, []);
      const gone = new Set(ids);
      setRows((all) => all.filter((row) => !gone.has(row.id)));
    },
    [kind],
  );

  return useMemo(
    () => ({
      rows,
      starting,
      loading,
      error,
      readAt,
      refresh,
      update,
      merge,
      drop,
    }),
    [rows, starting, loading, error, readAt, refresh, update, merge, drop],
  );
}

function useStore<T extends Row, Input>(
  kind: RecordKind,
  createOne: (input: Input) => Promise<T>,
  updateOne: (id: string, input: Input) => Promise<T>,
): Store<T, Input> {
  const store = useRows(kind, updateOne);
  const { merge } = store;
  const create = useCallback(
    async (input: Input) => {
      const row = await createOne(input);
      merge([row]);
      return row;
    },
    [createOne, merge],
  );
  return useMemo(() => ({ ...store, create }), [store, create]);
}

/** Which contacts are in which campaigns. */
function useMembers() {
  const store = useRows("members", updateCampaignContact);
  const { merge, drop } = store;
  return useMemo(
    () => ({
      ...store,
      add: async (
        campaignId: string,
        contacts: Contact[],
        onProgress?: (count: number) => void,
      ) => {
        const saved: CampaignContact[] = [];
        try {
          await addToCampaign(campaignId, contacts, (batch) => {
            for (const member of batch) saved.push(member);
            onProgress?.(saved.length);
          });
        } finally {
          // All at once, as showing every batch is slow with many contacts.
          merge(saved);
        }
      },
      remove: async (campaignId: string, members: CampaignContact[]) => {
        const removed: string[] = [];
        try {
          await removeFromCampaign(campaignId, members, (ids) => {
            for (const id of ids) removed.push(id);
          });
        } finally {
          drop(removed);
        }
      },
    }),
    [store, merge, drop],
  );
}

interface Data {
  companies: Omit<Store<Company, CompanyInput>, "rows"> & {
    rows: CompanyRow[];
  };
  contacts: Omit<Store<Contact, ContactInput>, "rows"> & { rows: ContactRow[] };
  senders: Store<SenderEmail, SenderEmailInput>;
  campaigns: Omit<Store<Campaign, CampaignInput>, "rows"> & {
    rows: CampaignRow[];
  };
  members: ReturnType<typeof useMembers>;
}

const NONE: Campaign[] = [];

const Context = createContext<Data | null>(null);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const companies = useStore("companies", createCompany, updateCompany);
  const contacts = useStore("contacts", createContact, updateContact);
  const senders = useStore("senders", createSenderEmail, updateSenderEmail);
  const campaigns = useStore("campaigns", createCampaign, updateCampaign);
  const members = useMembers();

  const campaignsOf = useMemo(() => {
    const byId = new Map(campaigns.rows.map((c) => [c.id, c]));
    const result = new Map<string, Campaign[]>();
    for (const { campaignId, contactId } of members.rows) {
      const campaign = byId.get(campaignId);
      if (!campaign) continue;
      const list = result.get(contactId);
      if (list) list.push(campaign);
      else result.set(contactId, [campaign]);
    }
    return result;
  }, [campaigns.rows, members.rows]);

  const campaignRows = useMemo(() => {
    const byId = new Map(
      campaigns.rows.map((c) => [
        c.id,
        {
          ...c,
          senders: senders.rows.filter((s) => c.senderEmailIds?.includes(s.id)),
          contactCount: 0,
          contactedCount: 0,
          repliedCount: 0,
        },
      ]),
    );
    for (const { campaignId, status } of members.rows) {
      const row = byId.get(campaignId);
      if (!row) continue;
      row.contactCount++;
      if (status !== "PENDING") row.contactedCount++;
      if (status === "REPLIED") row.repliedCount++;
    }
    return [...byId.values()];
  }, [campaigns.rows, members.rows, senders.rows]);

  const leads = useMemo(() => {
    const byId = new Map(companies.rows.map((c) => [c.id, c]));
    const counts = new Map<string, number>();
    for (const { companyId } of contacts.rows) {
      counts.set(companyId, (counts.get(companyId) ?? 0) + 1);
    }
    return {
      companies: {
        ...companies,
        rows: companies.rows.map((c) => ({
          ...c,
          contactCount: counts.get(c.id) ?? 0,
        })),
      },
      contacts: {
        ...contacts,
        rows: contacts.rows.map((c) => ({
          ...c,
          company: byId.get(c.companyId),
          campaigns: campaignsOf.get(c.id) ?? NONE,
        })),
      },
    };
  }, [companies, contacts, campaignsOf]);
  const value = useMemo(
    () => ({
      ...leads,
      senders,
      campaigns: { ...campaigns, rows: campaignRows },
      members,
    }),
    [leads, senders, campaigns, campaignRows, members],
  );

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useData() {
  const value = useContext(Context);
  if (!value) throw new Error("useData needs a DataProvider");
  return value;
}
