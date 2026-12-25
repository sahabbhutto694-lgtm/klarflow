// __VERSION__ and __ASSETS__ are filled in by scripts/postbuild.js
const CACHE = 'klarflow-00b8bc6f14'
const ASSETS = ["./","./things-3-alternative-windows.html","./offline-daily-planner.html","./time-blocking-app.html","./adhd-friendly-planner.html","./gdpr-safe-productivity-app.html","./theme.js","./manifest.json","./icon.svg","./assets/index-CWaNyjTi.js","./assets/index-D8TRwijj.css"]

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
    e.respondWith(fetch(request).catch(async () =>
      (await caches.match(request, { ignoreVary: true })) || caches.match(self.registration.scope, { ignoreVary: true })))
    return
  }
  e.respondWith(caches.match(request, { ignoreVary: true }).then((hit) => hit || fetch(request)))
})
