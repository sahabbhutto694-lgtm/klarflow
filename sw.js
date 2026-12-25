// __VERSION__ and __ASSETS__ are filled in by scripts/postbuild.js
const CACHE = 'klarflow-d7ab567d42'
const ASSETS = ["/klarflow/","/klarflow/things-3-alternative-windows","/klarflow/offline-daily-planner","/klarflow/time-blocking-app","/klarflow/adhd-friendly-planner","/klarflow/gdpr-safe-productivity-app","/klarflow/theme.js","/klarflow/manifest.json","/klarflow/icon.svg","/klarflow/assets/index-BjV2LAx-.js","/klarflow/assets/index-pRPW3ySo.css","/klarflow/assets/inter-latin-ext-wght-normal-D1UEuuI2.woff2","/klarflow/assets/inter-latin-wght-normal-B-_oQOMI.woff2"]

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('klarflow-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()))
})
self.addEventListener('fetch', (e) => {
  const { request } = e
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== location.origin) return
  if (request.mode === 'navigate') {
    // Network first so updates arrive; cached page or app shell when offline.
    e.respondWith(fetch(request).catch(async () =>
      (await caches.match(url.pathname, { ignoreVary: true })) || caches.match('/klarflow/', { ignoreVary: true })))
    return
  }
  e.respondWith(caches.match(request, { ignoreVary: true }).then((hit) => hit || fetch(request)))
})
