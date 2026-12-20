// TAARRUZ service worker: the game opens offline after the first visit.
// Own files: network first so updates arrive, the cache when offline. Libraries and the hand model: cache first, they never change for a pinned version.
const V = 'taarruz-v42';
const SHELL = ['./', './index.html', './style.css', './js/worker-hands.js', './js/01-core.js', './js/02-hands.js', './js/03-render.js', './js/04-sound.js', './js/05-magic.js', './js/06-game.js', './js/07-runes.js', './js/08-loop-moves-input.js', './js/09-ui.js', './js/10-extras.js', './js/11-boot.js', './logo.svg', './icon-180.png', './icon-192.png', './icon-512.png', './manifest.webmanifest', './lib/three.module.min.js'];
const LIBS = /^https:\/\/(cdn\.jsdelivr\.net|unpkg\.com|storage\.googleapis\.com)\//;
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== 'taarruz-libs').map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = r.url;
  if (LIBS.test(u)) {
    e.respondWith(caches.open('taarruz-libs').then(async c => {
      const hit = await c.match(r); if (hit) return hit;
      const res = await fetch(r); if (res && (res.ok || res.type === 'opaque')) c.put(r, res.clone()); return res;
    }));
    return;
  }
  if (new URL(u).origin !== location.origin) return;
  // own files always ask the server first (no stale copy from the browser's own cache), the saved copy only when offline
  e.respondWith(fetch(r, { cache: 'no-cache' }).then(res => { if (res && res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); } return res; })
    .catch(() => caches.open(V).then(c => c.match(r, { ignoreSearch: true })).then(h => h || caches.match('./index.html'))));
});
