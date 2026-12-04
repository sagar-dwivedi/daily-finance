// Keeps the app usable when the laptop can't be reached: every page and data
// read is saved as it is fetched, and shown again if the laptop doesn't answer.
// Writes are never cached; the app queues those itself (lib/outbox.ts).

const CACHE = 'daily-finance-v1'
// How long to wait for the laptop before showing the saved copy.
const PATIENCE = 3000

self.addEventListener('install', () => self.skipWaiting())

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  // Built files have a hash in their name, so a saved copy never goes stale.
  event.respondWith(
    url.pathname.startsWith('/assets/')
      ? cacheFirst(request)
      : networkFirst(request),
  )
})

async function cacheFirst(request) {
  const cache = await caches.open(CACHE)
  return (await cache.match(request)) ?? save(cache, request, fetch(request))
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE)
  try {
    const wait = new Promise((_, reject) =>
      setTimeout(reject, PATIENCE, new Error('slow')),
    )
    return await save(cache, request, Promise.race([fetch(request), wait]))
  } catch (error) {
    const saved = await cache.match(request)
    if (saved) return saved
    // A page never visited before: the entry form is the one that matters offline.
    if (request.mode === 'navigate') {
      const form = await cache.match('/transactions/new')
      if (form) return form
    }
    throw error
  }
}

async function save(cache, request, pending) {
  const response = await pending
  if (response.ok) await cache.put(request, response.clone())
  return response
}
