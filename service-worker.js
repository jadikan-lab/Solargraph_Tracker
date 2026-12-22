// Mode hors ligne. vite.config.js remplace __VERSION__ et __ASSETS__ à la construction.
// Les caches sont communs à tous les sites de jadikan-lab.github.io : ne toucher qu'aux nôtres.
const PREFIX = 'solargraph-app-'
const APP_CACHE = PREFIX + '__VERSION__'
const TILE_CACHE = 'solargraph-tiles'
const MAX_TILES = 1500
const TILE_MAX_AGE = 30 * 86400000
const ASSETS = __ASSETS__
const url = (path) => new URL(path, self.registration.scope).href
const ASSET_URLS = new Set(ASSETS.map(url))

self.addEventListener('install', (e) => {
  // Tout ou rien : si un fichier manque, l'ancienne version reste en service.
  e.waitUntil((async () => {
    const cache = await caches.open(APP_CACHE)
    await cache.addAll(ASSETS.map((a) => new Request(url(a), { cache: 'reload' })))
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const names = await caches.keys()
    await Promise.all(names.filter((n) => n.startsWith(PREFIX) && n !== APP_CACHE).map((n) => caches.delete(n)))
    await self.clients.claim()
  })())
})

async function fromApp(path) {
  const cache = await caches.open(APP_CACHE)
  return cache.match(url(path))
}

async function refreshTile(cache, request) {
  const response = await fetch(request)
  if (response.ok) {
    try {
      await cache.put(request, response.clone())
      const keys = await cache.keys()
      if (keys.length > MAX_TILES) await Promise.all(keys.slice(0, 200).map((k) => cache.delete(k)))
    } catch { /* plus de place : la carte marche quand même */ }
  }
  return response
}

async function tile(e) {
  const cache = await caches.open(TILE_CACHE)
  const hit = await cache.match(e.request)
  if (!hit) return refreshTile(cache, e.request)
  const age = Date.now() - Date.parse(hit.headers.get('date') || 0)
  if (!(age < TILE_MAX_AGE)) e.waitUntil(refreshTile(cache, e.request).catch(() => {}))
  return hit
}

self.addEventListener('fetch', (e) => {
  const { request } = e
  if (request.method !== 'GET') return
  const target = new URL(request.url)

  if (target.hostname.endsWith('tile.openstreetmap.org')) return e.respondWith(tile(e))

  if (request.mode === 'navigate') {
    const page = target.origin + target.pathname
    if (page === url('./') || page === url('index.html')) {
      return e.respondWith(fromApp('index.html').then((r) => r || fetch(request)))
    }
    // Ancienne interface : réseau, et la nouvelle si le réseau manque.
    return e.respondWith(fetch(request).catch(async () => (await fromApp('index.html')) || Response.error()))
  }

  if (ASSET_URLS.has(target.origin + target.pathname)) {
    e.respondWith(fromApp(target.pathname).then((r) => r || fetch(request)))
  }
})
