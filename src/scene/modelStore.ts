/**
 * Stores the currently opened work-in-progress GLB locally in this browser.
 * Never uploads Blender files to a server.
 */
const DB_NAME = 'tusjskolen-local-model-v1';
const STORE = 'models';
const KEY = 'active';
// A slow open() may resolve after a newer save or delete. Only validated
// models enter the write sequence. Failed imports never cancel valid writes.
let writeVersion = 0;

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

async function transaction<T>(mode: IDBTransactionMode, makeRequest: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const version = mode === 'readwrite' ? ++writeVersion : undefined;
  const db = await openDB();
  if (version !== undefined && version !== writeVersion) {
    db.close();
    throw new DOMException('Nyere modellvalg', 'AbortError');
  }
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const request = makeRequest(tx.objectStore(STORE));
    let result: T;
    request.onsuccess = () => { result = request.result; };
    tx.oncomplete = () => { db.close(); resolve(result); };
    tx.onerror = () => { db.close(); reject(tx.error); };
    tx.onabort = () => { db.close(); reject(tx.error); };
  });
}

export async function readLocalModel(): Promise<Blob | null> {
  return (await transaction('readonly', store => store.get(KEY))) as Blob | null ?? null;
}
export async function saveLocalModel(blob: Blob): Promise<void> {
  await transaction('readwrite', store => store.put(blob, KEY));
}
export async function forgetLocalModel(): Promise<void> {
  await transaction('readwrite', store => store.delete(KEY));
}
