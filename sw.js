// TAARRUZ service worker: the game opens offline after the first visit, and this also clears
// whatever an older version of the app left cached on the device.
const V = 'taarruz-r26';
const SHELL = ['./', './index.html', './style.css', './app.js', './hand-worker.js', './logo.svg', './icon-180.png', './icon-192.png', './icon-512.png', './manifest.webmanifest', './lib/three.module.min.js'];
const LIBS = /^https:\/\/(cdn\.jsdelivr\.net|unpkg\.com|storage\.googleapis\.com)\//;
// Oyun açıkken devralmıyoruz (skipWaiting yok): yeni sürüm bir sonraki açılışta geçerli olur,
// böylece oyun ortasında hiçbir şey başa sarmaz. Kendi dosyalarımız zaten ağdan taze geliyor.
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL))); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== 'taarruz-libs').map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  if (LIBS.test(r.url)) {
    e.respondWith(caches.open('taarruz-libs').then(async c => {
      const hit = await c.match(r); if (hit) return hit;
      const res = await fetch(r); if (res && (res.ok || res.type === 'opaque')) c.put(r, res.clone()); return res;
    }));
    return;
  }
  if (new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r, { cache: 'no-cache' }).then(res => { if (res && res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); } return res; })
    .catch(() => caches.open(V).then(c => c.match(r, { ignoreSearch: true })).then(h => h || caches.match('./index.html'))));
});
