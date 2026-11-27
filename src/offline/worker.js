// RELEASE and PRECACHE are generated from the exact build assets.
const PREFIX = 'road-ready-sd-'
const CACHE = PREFIX + RELEASE
const resolveAsset = path => new URL(path, self.registration.scope).href
const offlineAssets = new Set(PRECACHE.map(resolveAsset))

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE)
    await cache.addAll(PRECACHE.map(path => new Request(resolveAsset(path), { cache: 'reload' })))
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter(key => key.startsWith(PREFIX) && key !== CACHE)
    // Keep one prior release so a tab still finishing a session can read its hashed assets.
    await Promise.all(old.slice(0, -1).map(key => caches.delete(key)))
    await self.clients.claim()
  })())
})

self.addEventListener('message', event => {
  if (event.data === 'ACTIVATE_READY_UPDATE') event.waitUntil(self.skipWaiting())
})

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  if (request.mode === 'navigate') {
    event.respondWith(caches.open(CACHE).then(cache => cache.match(resolveAsset('index.html'))).then(hit => hit ?? fetch(request)))
  } else if (offlineAssets.has(request.url)) {
    // These immutable files were fetched by the worker and have one representation for all clients.
    event.respondWith(caches.open(CACHE).then(cache => cache.match(request.url, { ignoreVary: true })).then(hit => hit ?? fetch(request)))
  } else if (new URL(request.url).pathname.includes('/assets/')) {
    event.respondWith(caches.match(request.url, { ignoreVary: true }).then(hit => hit ?? fetch(request)))
  }
})
