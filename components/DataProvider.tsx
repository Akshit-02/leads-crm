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
  createCompany,
  listCompanies,
  updateCompany,
  type Company,
  type CompanyInput,
} from "@/lib/companies";
import {
  createContact,
  listContacts,
  updateContact,
  type Contact,
  type ContactInput,
} from "@/lib/contacts";
import type { CompanyRow, ContactRow } from "@/lib/lists";

export interface Store<T, Input> {
  rows: T[];
  /** True until the first load has succeeded or failed. */
  starting: boolean;
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  create: (input: Input) => Promise<T>;
  update: (id: string, input: Input) => Promise<T>;
  /** Shows records that were saved elsewhere, such as by an import. */
  merge: (saved: T[]) => void;
}

/** Loads all records of one kind and keeps them in step with every change. */
function useStore<T extends { id: string }, Input>(
  list: () => Promise<T[]>,
  createOne: (input: Input) => Promise<T>,
  updateOne: (id: string, input: Input) => Promise<T>,
): Store<T, Input> {
  const [rows, setRows] = useState<T[]>([]);
  const [starting, setStarting] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await list());
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
      setStarting(false);
    }
  }, [list]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const create = useCallback(
    async (input: Input) => {
      const row = await createOne(input);
      setRows((all) => [row, ...all]);
      return row;
    },
    [createOne],
  );

  const update = useCallback(
    async (id: string, input: Input) => {
      const row = await updateOne(id, input);
      setRows((all) => all.map((r) => (r.id === id ? row : r)));
      return row;
    },
    [updateOne],
  );

  const merge = useCallback((saved: T[]) => {
    setRows((all) => {
      const byId = new Map(saved.map((row) => [row.id, row]));
      const known = new Set(all.map((row) => row.id));
      return [
        ...saved.filter((row) => !known.has(row.id)).reverse(),
        ...all.map((row) => byId.get(row.id) ?? row),
      ];
    });
  }, []);

  return useMemo(
    () => ({ rows, starting, loading, error, reload, create, update, merge }),
    [rows, starting, loading, error, reload, create, update, merge],
  );
}

interface Data {
  companies: Omit<Store<Company, CompanyInput>, "rows"> & {
    rows: CompanyRow[];
  };
  contacts: Omit<Store<Contact, ContactInput>, "rows"> & { rows: ContactRow[] };
}

const Context = createContext<Data | null>(null);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const companies = useStore(listCompanies, createCompany, updateCompany);
  const contacts = useStore(listContacts, createContact, updateContact);

  const value = useMemo(() => {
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
        })),
      },
    };
  }, [companies, contacts]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useData() {
  const value = useContext(Context);
  if (!value) throw new Error("useData needs a DataProvider");
  return value;
}
