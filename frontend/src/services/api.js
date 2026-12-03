import {
  enqueueOfflineRequest,
  getQueuedRequests,
  removeQueuedRequest,
} from './offlineQueue.js'

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1'
).replace(/\/+$/, '')

const OFFLINE_QUEUE_ENDPOINTS = new Set(['/sales', '/stock/closing'])

export class ApiNetworkError extends Error {
  constructor(cause) {
    super('Tidak dapat terhubung ke server.')
    this.name = 'ApiNetworkError'
    this.cause = cause
  }
}

export class ApiError extends Error {
  constructor(message, { status, code, data } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.data = data
  }
}

function getUrl(endpoint) {
  return `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`
}

function getErrorMessage(data, fallback) {
  return typeof data?.error?.message === 'string' && data.error.message
    ? data.error.message
    : fallback
}

async function readResponse(response) {
  if (response.status === 204) return null

  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    return response.json()
  }

  const text = await response.text()
  return text || null
}

function clearStoredSession() {
  localStorage.removeItem('hidji_token')
  localStorage.removeItem('hidji_user')
  window.dispatchEvent(new Event('hidji:unauthorized'))
}

async function performRequest(endpoint, options = {}) {
  const { headers: customHeaders, body, ...requestOptions } = options
  const headers = new Headers(customHeaders)
  const token = localStorage.getItem('hidji_token')
  const isFormData = body instanceof FormData

  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (body !== undefined && !isFormData && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  let response
  try {
    response = await fetch(getUrl(endpoint), {
      ...requestOptions,
      headers,
      body: body !== undefined && typeof body !== 'string' && !isFormData
        ? JSON.stringify(body)
        : body,
    })
  } catch (error) {
    if (error?.name === 'AbortError') throw error
    throw new ApiNetworkError(error)
  }

  const data = await readResponse(response)

  if (response.status === 401) {
    clearStoredSession()
  }

  if (!response.ok) {
    throw new ApiError(
      getErrorMessage(data, `Request gagal (${response.status}).`),
      { status: response.status, code: data?.error?.code, data },
    )
  }

  return data
}

export async function apiRequest(endpoint, options = {}) {
  const method = (options.method || 'GET').toUpperCase()
  const isQueueablePost = method === 'POST' && OFFLINE_QUEUE_ENDPOINTS.has(endpoint)

  if (isQueueablePost && !navigator.onLine) {
    return enqueueOfflineRequest(endpoint, options.body)
  }

  try {
    return await performRequest(endpoint, { ...options, method })
  } catch (error) {
    if (isQueueablePost && error instanceof ApiNetworkError) {
      return enqueueOfflineRequest(endpoint, options.body)
    }

    throw error
  }
}

export async function syncOfflineQueue() {
  const requests = await getQueuedRequests()
  let synced = 0

  for (const request of requests) {
    try {
      await performRequest(request.endpoint, {
        method: request.method,
        body: request.payload,
      })
      await removeQueuedRequest(request.id)
      synced += 1
    } catch (error) {
      if (error instanceof ApiNetworkError) {
        break
      }

      if (!(error instanceof ApiError)) throw error

      console.error(`Offline request ${request.payload.client_request_id} gagal disinkronkan.`, error)
    }
  }

  return { synced, remaining: requests.length - synced }
}
