// Service worker Koste Cafe. Dibuat ulang setiap "npm run build" dari frontend/sw.template.js.
const PREFIX = 'koste:' + new URL('./', self.location).pathname + ':'
const CACHE = PREFIX + '3c8f2e409b'
const FILES = ['./', 'manifest.json', 'icons/icon-192.png', 'icons/favicon-32.png', 'assets/mark-CCoHLCdD.webp', 'assets/logo-DIMnoXWg.webp', 'assets/index-DpWWp5WN.css', 'assets/index-Di1NURAU.js']
const url = (p) => new URL(p, self.location).href
const HOME = url('./')
const PROFILE = url('api/profile')
const ASSETS = url('assets/')

self.addEventListener('install', (e) => {
  self.skipWaiting()
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(url(f), { cache: 'reload' })))))
})

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== CACHE) await caches.delete(k)
    await self.clients.claim()
  })())
})

/** Ambil dari server; salinan hanya dipakai saat server tidak terjangkau. */
async function networkFirst(request, key) {
  const cache = await caches.open(CACHE)
  try {
    const res = await fetch(request)
    if (res.ok) await cache.put(key, res.clone())
    return res
  } catch (err) {
    const saved = await cache.match(key)
    if (saved) return saved
    throw err
  }
}

self.addEventListener('fetch', (e) => {
  const { request } = e
  if (request.method !== 'GET') return
  const here = request.url.split(/[?#]/)[0]
  if (request.mode === 'navigate' && (here === HOME || here === HOME + 'index.html')) e.respondWith(networkFirst(request, HOME))
  else if (here === PROFILE) e.respondWith(networkFirst(request, PROFILE))
  else if (here.startsWith(ASSETS)) e.respondWith(caches.match(request).then((r) => r || fetch(request)))
  // Selain itu (transaksi, stok, laporan, foto) selalu langsung ke server dan tidak disimpan.
})
