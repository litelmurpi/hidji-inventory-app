const CACHE_VERSION = 'hidji-v1'
const APP_SHELL_CACHE = `${CACHE_VERSION}-app-shell`
const API_CACHE = `${CACHE_VERSION}-api`
const APP_SHELL = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/logo-hidji.png',
  '/icons/hidji-192.svg',
  '/icons/hidji-512.svg',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(APP_SHELL_CACHE)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith('hidji-v') && key !== APP_SHELL_CACHE && key !== API_CACHE)
          .map((key) => caches.delete(key)),
      ))
      .then(() => self.clients.claim()),
  )
})

async function networkFirstApi(request) {
  const cache = await caches.open(API_CACHE)

  try {
    const response = await fetch(request)
    if (response.ok) {
      await cache.put(request, response.clone())
    }
    return response
  } catch {
    const cachedResponse = await cache.match(request)
    if (cachedResponse) return cachedResponse

    return new Response(
      JSON.stringify({ error: { message: 'Layanan sementara tidak tersedia. Data terakhir tetap dapat ditampilkan.' } }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      },
    )
  }
}

async function cacheFirst(request) {
  const cachedResponse = await caches.match(request)
  if (cachedResponse) return cachedResponse

  const response = await fetch(request)
  if (response.ok) {
    const cache = await caches.open(APP_SHELL_CACHE)
    await cache.put(request, response.clone())
  }
  return response
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)

  if (request.method !== 'GET') return

  if (url.pathname.startsWith('/api/v1/')) {
    event.respondWith(networkFirstApi(request))
    return
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => {
        const cachedAppShell = await caches.match('/index.html')
        return cachedAppShell || Response.error()
      }),
    )
    return
  }

  if (url.origin === self.location.origin) {
    event.respondWith(cacheFirst(request))
  }
})
