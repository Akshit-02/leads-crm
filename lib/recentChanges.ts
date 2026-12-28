/**
 * Records saved in this browser, kept in IndexedDB. The server caches companies
 * and contacts for days, and reading them all again after every edit would be
 * slow, so these are laid over the cached lists instead.
 */
interface Saved {
  key: string;
  kind: string;
  row: { id: string; updatedAt: string | null };
}

const STORE = "changes";
/** Allows for clocks that differ between the servers. */
const MARGIN = 60_000;

let database: Promise<IDBDatabase> | undefined;

const open = () =>
  (database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open("leads-crm", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore(STORE, { keyPath: "key" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }));

async function run<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T> | void,
): Promise<T | undefined> {
  const transaction = (await open()).transaction(STORE, mode);
  const request = action(transaction.objectStore(STORE));
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve(request?.result);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

export async function rememberChanges(kind: string, rows: Saved["row"][]) {
  try {
    await run("readwrite", (store) => {
      for (const row of rows)
        store.put({ key: `${kind}/${row.id}`, kind, row });
    });
  } catch (e) {
    // The record itself is saved; only this browser's copy is not.
    console.warn("Could not keep a copy of the change", e);
  }
}

/** The changes made after `since`. Older ones are in the lists and dropped. */
export async function recentChanges<T>(
  kind: string,
  since: string,
): Promise<T[]> {
  try {
    const all =
      (await run<Saved[]>("readonly", (store) => store.getAll())) ?? [];
    const oldest = new Date(since).getTime() - MARGIN;
    const isOld = (s: Saved) =>
      new Date(s.row.updatedAt ?? 0).getTime() < oldest;
    const ofKind = all.filter((s) => s.kind === kind);
    const old = ofKind.filter(isOld);
    if (old.length) {
      await run("readwrite", (store) => {
        for (const { key } of old) store.delete(key);
      });
    }
    return ofKind.filter((s) => !isOld(s)).map((s) => s.row as T);
  } catch (e) {
    console.warn("Could not read earlier changes", e);
    return [];
  }
}
