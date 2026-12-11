const CACHE = 'yiman-v3';
const ASSETS = ['./', './index.html', './quran.json', './quran-kg.json', './icon.svg', './manifest.json'];
const STATIC = /(quran\.json|quran-kg\.json|icon\.svg|manifest\.json)$/;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = e.request.url;
  // Static immutable assets: cache-first (fast, offline).
  if (STATIC.test(url)) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(resp => {
      const cp = resp.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); return resp;
    })));
    return;
  }
  // Everything else (HTML, etc): network-first so updates show, cache fallback offline.
  e.respondWith(
    fetch(e.request).then(resp => {
      const cp = resp.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); return resp;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});
