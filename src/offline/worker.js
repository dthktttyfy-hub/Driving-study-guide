// RELEASE and PRECACHE are generated from the exact build assets.
const PREFIX = 'road-ready-sd-'
const CACHE = PREFIX + RELEASE
const resolveAsset = path => new URL(path, self.registration.scope).href
const offlineAssets = new Set(PRECACHE.map(resolveAsset))
const shellURL = resolveAsset('index.html')
// Cloudflare canonicalizes index.html to /. A fetched redirected response cannot
// be returned for a navigation; a fresh Response preserves its bytes, not its URL list.
const navigationResponse = response => {
  const headers = new Headers(response.headers)
  // Fetch already decoded the body; these wire-format headers no longer apply.
  headers.delete('content-encoding')
  headers.delete('content-length')
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers })
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE)
    await cache.addAll(PRECACHE.filter(path => path !== 'index.html').map(path => new Request(resolveAsset(path), { cache: 'reload' })))
    const shell = await fetch(new Request(shellURL, { cache: 'reload' }))
    if (!shell.ok) throw new Error('App shell download failed')
    await cache.put(shellURL, navigationResponse(shell))
    // An installed older worker may still control tabs while this update waits.
    // Repair its existing shell in place, preserving that release's HTML/assets,
    // so even a failed reload can recover before the student applies the update.
    for (const key of await caches.keys()) {
      if (!key.startsWith(PREFIX) || key === CACHE) continue
      const previous = await caches.open(key)
      const oldShell = await previous.match(shellURL)
      if (oldShell?.redirected) await previous.put(shellURL, navigationResponse(oldShell))
    }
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
  if (event.data?.type === 'VERIFY_OFFLINE_CACHE') {
    event.waitUntil(verifyOfflineCache(event.data.repair).then(ready => {
      event.ports[0]?.postMessage({ ready })
    }).catch(() => event.ports[0]?.postMessage({ ready: false })))
  }
})

let repair
async function verifyOfflineCache(download) {
  // Share concurrent checks so a foreground event and Settings use one repair.
  if (repair) await repair
  const cache = await caches.open(CACHE)
  const missing = []
  for (const url of offlineAssets) {
    if (!(await cache.match(url, { ignoreVary: true }))) missing.push(url)
  }
  if (!missing.length) return true
  if (!download) return false
  repair = Promise.all(missing.map(async url => {
    const response = await fetch(new Request(url, { cache: 'reload' }))
    if (!response.ok) throw new Error('Offline asset download failed')
    if (url === shellURL) {
      const html = await response.clone().text()
      // An older worker must not cache a newer release's HTML while an update
      // waits. That shell may reference assets absent from this release, so check
      // the reverse direction: every script and stylesheet the shell loads must be
      // precached here. Lazy chunks load on demand and need not be in the HTML.
      const linked = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)]
        .map(match => match[1].replace(/^\.?\//, '').split('?')[0])
      if (!linked.length || !linked.every(path => PRECACHE.includes(path))) throw new Error('An app update is needed to restore offline study')
      await cache.put(url, navigationResponse(response))
    } else await cache.put(url, response)
  }))
  try { await repair } finally { repair = undefined }
  return verifyOfflineCache(false)
}

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  // Let the browser request the original PDF, including byte ranges for its viewer.
  if (new URL(request.url).pathname.endsWith('.pdf')) return
  if (request.mode === 'navigate') {
    event.respondWith(caches.open(CACHE).then(cache => cache.match(shellURL)).then(async hit => {
      const shell = hit ?? await fetch(request)
      return shell.redirected ? navigationResponse(shell) : shell
    }))
  } else if (offlineAssets.has(request.url)) {
    // These immutable files were fetched by the worker and have one representation for all clients.
    event.respondWith(caches.open(CACHE).then(cache => cache.match(request.url, { ignoreVary: true })).then(hit => hit ?? fetch(request)))
  } else if (new URL(request.url).pathname.includes('/assets/')) {
    event.respondWith(caches.match(request.url, { ignoreVary: true }).then(hit => hit ?? fetch(request)))
  }
})
