/*
 * Cache invalidation policy (#928) — see docs/pwa-cache-policy.md.
 *
 * Every cache this worker owns is named `moistello-<kind>-<version>`, where
 * <version> is the build id passed in the registration URL (`/sw.js?v=<id>`,
 * see src/components/pwa-register.tsx). A new release therefore changes the
 * script URL, the browser installs a fresh worker, and on `activate` every
 * cache with our prefix whose version is not the current one is deleted.
 * Caches that do not carry our prefix belong to someone else and are left alone.
 */
const CACHE_PREFIX = 'moistello-'
const CACHE_VERSION = new URL(self.location.href).searchParams.get('v') || 'dev'
const STATIC_CACHE = `${CACHE_PREFIX}static-${CACHE_VERSION}`
const DYNAMIC_CACHE = `${CACHE_PREFIX}dynamic-${CACHE_VERSION}`
const API_CACHE = `${CACHE_PREFIX}api-${CACHE_VERSION}`
const CURRENT_CACHES = [STATIC_CACHE, DYNAMIC_CACHE, API_CACHE]
// Unprefixed names used before versioned caches existed; always obsolete.
const LEGACY_CACHE = /^(static|dynamic|api)-v\d+$/

/** True for a cache this worker created in an earlier release. */
function isObsoleteCache(name) {
  if (CURRENT_CACHES.includes(name)) return false
  return name.startsWith(CACHE_PREFIX) || LEGACY_CACHE.test(name)
}

// Set self.__DEBUG = true in development to see SW logs.
const DEBUG = false
function swLog(message, ...context) {
  if (DEBUG) {
    self.dispatchEvent(new CustomEvent('moistello:sw-log', {
      detail: { level: 'debug', message, context },
    }))
  }
}

// Static assets to cache on install
const STATIC_ASSETS = [
  '/',
  '/favicon.ico',
  '/offline',
]

self.addEventListener('install', (event) => {
  swLog('Installing service worker')
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch((err) => {
        swLog('Failed to cache some assets:', err)
      })
    })
  )
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  swLog('Activating service worker')
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.filter(isObsoleteCache).map((cacheName) => {
          swLog('Deleting old cache:', cacheName)
          return caches.delete(cacheName)
        })
      )
    }).then(() => {
      return self.clients.claim()
    })
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)

  // Skip non-GET requests
  if (request.method !== 'GET') {
    return
  }

  // Handle API requests separately
  if (url.pathname.startsWith('/api/')) {
    return event.respondWith(networkFirstApi(request))
  }

  // Handle static assets with cache-first strategy
  if (isStaticAsset(url.pathname)) {
    return event.respondWith(cacheFirstStatic(request))
  }

  // Handle dynamic content with network-first strategy
  return event.respondWith(networkFirst(request))
})

/**
 * Cache-first strategy for static assets (CSS, JS, fonts, images)
 */
async function cacheFirstStatic(request) {
  // Look only in this release's static cache so a stale asset from an older
  // release can never be served, even before its cache has been purged.
  const cached = await (await caches.open(STATIC_CACHE)).match(request)
  if (cached) {
    return cached
  }

  try {
    const response = await fetch(request)
    if (!response || response.status !== 200 || response.type !== 'basic') {
      return response
    }

    const responseToCache = response.clone()
    caches.open(STATIC_CACHE).then((cache) => {
      cache.put(request, responseToCache)
    })

    return response
  } catch (err) {
    swLog('Fetch failed, returning offline page:', err)
    return (await caches.match('/')) || new Response('Offline - please check your connection', {
      status: 503,
      statusText: 'Service Unavailable',
      headers: new Headers({
        'Content-Type': 'text/plain',
      }),
    })
  }
}

/**
 * Network-first strategy for dynamic content
 */
async function networkFirst(request) {
  try {
    const response = await fetch(request)
    if (response && response.status === 200) {
      const responseToCache = response.clone()
      caches.open(DYNAMIC_CACHE).then((cache) => {
        cache.put(request, responseToCache)
      })
    }
    return response
  } catch (err) {
    swLog('Network request failed:', err)
    const cached = await caches.match(request)
    if (cached) {
      return cached
    }
    // Serve offline fallback page for navigation requests
    return (await caches.match('/offline')) || new Response('Offline - content not available', {
      status: 503,
      statusText: 'Service Unavailable',
      headers: new Headers({
        'Content-Type': 'text/plain',
      }),
    })
  }
}

/**
 * Network-first strategy for API responses
 * Caches recently viewed circles and other API data
 */
async function networkFirstApi(request) {
  try {
    const response = await fetch(request)
    if (response && response.status === 200) {
      const responseToCache = response.clone()
      caches.open(API_CACHE).then((cache) => {
        cache.put(request, responseToCache)
      })
    }
    return response
  } catch (err) {
    swLog('API request failed:', err)
    const cached = await caches.match(request)
    if (cached) {
      return cached
    }
    return new Response(
      JSON.stringify({ error: 'API unavailable offline' }),
      {
        status: 503,
        statusText: 'Service Unavailable',
        headers: new Headers({
          'Content-Type': 'application/json',
        }),
      }
    )
  }
}

/**
 * Check if a URL is a static asset based on file extension
 */
function isStaticAsset(pathname) {
  const staticExtensions = /\.(js|css|woff|woff2|ttf|eot|svg|png|jpg|jpeg|gif|webp|ico)$/i
  return staticExtensions.test(pathname)
}

// Handle messages from clients
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting()
  }
})
