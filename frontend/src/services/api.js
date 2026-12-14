import axios from 'axios'
import {
  enqueueOfflineRequest,
  getQueuedRequests,
  removeQueuedRequest,
} from './offlineQueue.js'
import { mockApiRequest } from './mockApi.js'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL
    || import.meta.env.VITE_API_URL
    || 'http://localhost:3000/api/v1',
  headers: { 'Content-Type': 'application/json' },
})

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('hidji_token')

  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`)
  }

  if (config.data instanceof FormData) {
    config.headers.delete('Content-Type')
  }

  return config
})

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

function getErrorMessage(data, fallback) {
  return typeof data?.error?.message === 'string' && data.error.message
    ? data.error.message
    : fallback
}

function getHttpErrorMessage(status, data) {
  const serverMessage = getErrorMessage(data, '')

  if (status === 401) return serverMessage || 'Sesi telah berakhir. Silakan masuk kembali.'
  if (status === 409) return serverMessage || 'Stok atau transaksi mengalami konflik. Muat ulang data lalu coba lagi.'
  if (status === 503) return serverMessage || 'Layanan sementara tidak tersedia. Data terakhir tetap dapat ditampilkan.'
  return serverMessage || `Request gagal (${status}).`
}

function clearStoredSession() {
  localStorage.removeItem('hidji_token')
  localStorage.removeItem('hidji_user')
  window.dispatchEvent(new Event('hidji:unauthorized'))
}

function isDemoSession() {
  const token = localStorage.getItem('hidji_token')
  if (token?.startsWith('demo-')) return true

  try {
    const user = JSON.parse(localStorage.getItem('hidji_user') || 'null')
    return user?.isDemo === true || user?.auth_mode === 'demo'
  } catch {
    return false
  }
}

async function performRequest(endpoint, options = {}) {
  const { headers: customHeaders, body, ...requestOptions } = options
  const headers = customHeaders instanceof Headers
    ? Object.fromEntries(customHeaders.entries())
    : customHeaders

  try {
    const response = await apiClient.request({
      ...requestOptions,
      url: endpoint,
      data: body,
      headers,
    })

    return response.status === 204 ? null : response.data
  } catch (error) {
    if (axios.isCancel(error) || error?.code === 'ERR_CANCELED') {
      throw error
    }

    if (error?.response) {
      const { status, data } = error.response

      if (status === 401 && !isDemoSession()) {
        clearStoredSession()
      }

      throw new ApiError(
        getHttpErrorMessage(status, data),
        { status, code: data?.error?.code, data },
      )
    }

    if (axios.isAxiosError(error)) {
      throw new ApiNetworkError(error)
    }

    throw error
  }
}

export async function apiRequest(endpoint, options = {}) {
  const method = (options.method || 'GET').toUpperCase()
  if (
    USE_MOCK &&
    /^\/(sales|dashboard\/summary|menus|cash\/withdrawals|stock-movements|users(?:\/[^/?]+)?)(?:\?|$)/.test(endpoint)
  ) {
    const result = await mockApiRequest(endpoint, { ...options, method })
    if (result !== null) return result
  }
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
