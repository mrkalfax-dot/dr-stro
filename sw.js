// TAARRUZ: ilk açılıştan sonra çevrimdışı da çalışır, eski sürümün artıklarını siler.
// El modeli ve kütüphanesi büyük olduğu için bir kez iner; oyunun kendi dosyaları her açılışta ağdan taze gelir.
const V = 'taarruz-r118', BIG = 'taarruz-mp-1';
const SHELL = ['./', './index.html', './style.css', './main.js', './engine.js', './shaders.js', './hand.js', './sound.js', './hand-worker.js', './ui.js', './yazi/kufam-latin-500-normal.woff2', './yazi/kufam-latin-600-normal.woff2', './yazi/kufam-latin-ext-500-normal.woff2', './yazi/kufam-latin-ext-600-normal.woff2', './icon-180.png', './icon-192.png', './manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))))); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== BIG).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/eski/')) return;
  if (u.pathname.includes('/mp/')) { e.respondWith(caches.open(BIG).then(async c => { const h = await c.match(r); if (h) return h; const q = await fetch(r); if (q.ok && q.status === 200) c.put(r, q.clone()).catch(() => {}); return q; })); return; }
  e.respondWith(fetch(r, { cache: 'no-cache' }).then(q => { if (q.ok) { const k = q.clone(); caches.open(V).then(c => c.put(r, k)).catch(() => {}); } return q; }).catch(() => caches.open(V).then(c => c.match(r).then(h => h || c.match(r, { ignoreSearch: true }))).then(h => h || Response.error())));
});
