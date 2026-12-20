/** Browser-only copy of the last validated work-in-progress GLB. */
const DB_NAME = 'tusjskolen-local-model-v1';
const STORE = 'models';
const KEY = 'active';
// A slow open() may resolve after a newer save or delete in the same tab.
let writeVersion = 0;

export type LocalModel = { blob: Blob; revision: string };

export function localCopy(blob: Blob): LocalModel {
  // Two imports of the same file must be distinguishable, even in different tabs.
  const revision = Array.from(crypto.getRandomValues(new Uint32Array(4)),
    n => n.toString(16).padStart(8, '0')).join('');
  return { blob, revision };
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) {
        request.result.createObjectStore(STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function transaction<T>(mode: 'read' | 'write',
  run: (store: IDBObjectStore, done: (result:T) => void) => void): Promise<T> {
  const version = mode === 'write' ? ++writeVersion : undefined;
  const db = await openDB();
  try {
    if (version !== undefined && version !== writeVersion) {
      throw new DOMException('Nyere modellvalg', 'AbortError');
    }
    return await new Promise<T>((resolve, reject) => {
      // Reading can also assign a revision to an old, unversioned Blob.
      const tx = db.transaction(STORE, 'readwrite');
      let result: T;
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(tx.error);
      run(tx.objectStore(STORE), value => { result = value; });
    });
  } finally {
    db.close();
  }
}

export function readLocalModel(): Promise<LocalModel | null> {
  return transaction('read', (store, done) => {
    const request = store.get(KEY);
    request.onsuccess = () => {
      const saved = request.result;
      if (saved instanceof Blob) {
        const copy = localCopy(saved);
        store.put(copy, KEY);
        done(copy);
      } else done(saved ?? null);
    };
  });
}

export function saveLocalModel(copy: LocalModel): Promise<void> {
  return transaction('write', (store, done) => {
    store.put(copy, KEY);
    done();
  });
}

export function forgetLocalModel(revision: string): Promise<boolean> {
  return transaction('write', (store, done) => {
    const request = store.get(KEY);
    request.onsuccess = () => {
      // The read and conditional delete share the same lock across tabs.
      const matches = request.result?.revision === revision;
      if (matches) store.delete(KEY);
      done(matches);
    };
  });
}
