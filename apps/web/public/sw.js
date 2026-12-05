// Keeps the app usable when the laptop can't be reached: pages and data reads
// are saved as they are fetched and shown again if the laptop doesn't answer.
// Writes are never touched; the app queues those itself (lib/outbox.ts).

const PAGES = 'daily-finance-pages-v2'
const ASSETS = 'daily-finance-assets-v2'
const LIMITS = { [PAGES]: 80, [ASSETS]: 300 }
// The form is what you need with no laptop, so it is saved before anything is visited.
const FORM = '/transactions/new'
// How long to wait for the laptop before showing the saved copy.
const PATIENCE = 3000

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(PAGES)
      .then((cache) => cache.add(FORM))
      // Installed with the laptop out of reach: the first visit saves it instead.
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => !(name in LIMITS))
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting()
  if (event.data?.type === 'QUEUE_CHANGED') {
    event.waitUntil(registerBackgroundSync())
  }
})

self.addEventListener('sync', (event) => {
  if (event.tag === 'daily-finance-outbox') {
    event.waitUntil(syncOpenClients())
  }
})

async function registerBackgroundSync() {
  try {
    if ('sync' in self.registration) {
      await self.registration.sync.register('daily-finance-outbox')
    }
  } catch {
    // Background Sync is optional; the open-app retry loop remains available.
  }
}

async function syncOpenClients() {
  const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
  if (clients.length === 0) return
  clients.forEach((client) => client.postMessage({ type: 'SYNC_OUTBOX' }))
  // Give a visible app time to flush. Retry later if the queue remains.
  await new Promise((resolve) => setTimeout(resolve, 10_000))
  await registerBackgroundSync()
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  // Built files carry a hash in their name, so a saved copy is never stale.
  event.respondWith(
    url.pathname.startsWith('/assets/') ? assetFor(request) : pageFor(event),
  )
})

async function assetFor(request) {
  const cache = await caches.open(ASSETS)
  const saved = await cache.match(request)
  if (saved) return saved
  const response = await fetch(request)
  await keep(ASSETS, request, response)
  return response
}

/** The laptop's answer if it comes in time, otherwise the last copy we saved. */
async function pageFor(event) {
  const { request } = event
  const live = fetch(request)
  // Even a late answer is saved, so the next visit is fresh. Registered before
  // the race below so the copy is taken before the page reads the response.
  event.waitUntil(
    live
      .then((response) => keep(PAGES, request, response))
      .catch(() => undefined),
  )
  try {
    return await Promise.race([live, slow()])
  } catch (error) {
    const cache = await caches.open(PAGES)
    const saved = await cache.match(request)
    if (saved) return saved
    // A page never visited: show the form rather than a browser error.
    if (request.mode === 'navigate') {
      const form = await cache.match(FORM)
      if (form) return form
    }
    throw error
  }
}

function slow() {
  return new Promise((_, reject) =>
    setTimeout(reject, PATIENCE, new Error('slow')),
  )
}

/** Saves a good answer, then drops the oldest copies past the cap. */
async function keep(name, request, response) {
  // A redirect can't be replayed to a page, and errors aren't worth keeping.
  if (!response.ok || response.redirected || response.type !== 'basic') return
  // Cloned before any await: the body can only be read once.
  const copy = response.clone()
  const cache = await caches.open(name)
  await cache.put(request, copy)
  const keys = await cache.keys()
  await Promise.all(
    keys
      .slice(0, Math.max(0, keys.length - LIMITS[name]))
      .map((key) => cache.delete(key)),
  )
}
