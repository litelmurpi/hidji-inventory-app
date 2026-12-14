import { openDB } from 'idb'

const DATABASE_NAME = 'hidji-offline-queue'
const STORE_NAME = 'requests'
const DATABASE_VERSION = 1

let databasePromise

function getDatabase() {
  if (!databasePromise) {
    databasePromise = openDB(DATABASE_NAME, DATABASE_VERSION, {
      upgrade(database) {
        if (!database.objectStoreNames.contains(STORE_NAME)) {
          database.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true })
        }
      },
    })
  }

  return databasePromise
}

function createRequestId() {
  if (!globalThis.crypto?.randomUUID) {
    throw new Error('Browser ini tidak mendukung pembuatan ID request yang aman.')
  }

  return globalThis.crypto.randomUUID()
}

function toPayload(body) {
  if (typeof body === 'string') {
    return JSON.parse(body)
  }

  if (body && typeof body === 'object' && !(body instanceof FormData)) {
    return body
  }

  throw new TypeError('Request offline harus memiliki body JSON.')
}

export async function enqueueOfflineRequest(endpoint, body) {
  const requestBody = toPayload(body)
  const clientRequestId = requestBody.client_request_id || createRequestId()
  const payload = {
    ...requestBody,
    client_request_id: clientRequestId,
  }
  const database = await getDatabase()

  await database.add(STORE_NAME, {
    endpoint,
    method: 'POST',
    payload,
    queuedAt: new Date().toISOString(),
  })

  return { client_request_id: clientRequestId, queued: true }
}

export async function getQueuedRequests() {
  const database = await getDatabase()
  return database.getAll(STORE_NAME)
}

export async function removeQueuedRequest(id) {
  const database = await getDatabase()
  await database.delete(STORE_NAME, id)
}
