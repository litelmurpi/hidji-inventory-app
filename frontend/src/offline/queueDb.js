import { openDB } from 'idb';

const DB_NAME = 'hidji-inventory-offline-db';
const DB_VERSION = 1;
const STORE_NAME = 'pending_mutations';

async function getDb() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'client_request_id' });
      }
    },
  });
}

export function generateClientRequestId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

/**
 * Menyimpan payload mutasi (misalnya /sales atau /stock/closing) ke IndexedDB.
 */
export async function enqueueMutation({ endpoint, method = 'POST', payload }) {
  const db = await getDb();
  const clientRequestId = payload?.client_request_id || generateClientRequestId();

  const entry = {
    client_request_id: clientRequestId,
    endpoint,
    method,
    payload: {
      ...payload,
      client_request_id: clientRequestId,
    },
    created_at: new Date().toISOString(),
  };

  await db.put(STORE_NAME, entry);
  return entry;
}

export async function getPendingMutations() {
  const db = await getDb();
  return db.getAll(STORE_NAME);
}

export async function removeMutation(clientRequestId) {
  const db = await getDb();
  await db.delete(STORE_NAME, clientRequestId);
}

/**
 * Mengirim ulang seluruh item antrean offline secara berurutan saat jaringan kembali online.
 */
export async function syncPendingMutations(apiClient, { useMock = false } = {}) {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      syncedCount: 0,
      remainingCount: (await getPendingMutations()).length,
    };
  }

  const queue = await getPendingMutations();
  let syncedCount = 0;

  for (const item of queue) {
    try {
      if (!useMock) {
        await apiClient.request({
          url: item.endpoint,
          method: item.method,
          data: item.payload,
        });
      }
      await removeMutation(item.client_request_id);
      syncedCount += 1;
    } catch (error) {
      if (error?.isOffline || error?.httpStatus === 0) {
        break;
      }
      // Jika sudah pernah diproses / konflik idempotency (409), bersihkan dari antrean lokal
      if (error?.httpStatus === 409) {
        await removeMutation(item.client_request_id);
      }
    }
  }

  const remainingCount = (await getPendingMutations()).length;
  return { syncedCount, remainingCount };
}
