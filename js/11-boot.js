// TAARRUZ · boot (classic script; shares the page's top-level names with the other js/ files, loaded in order)
'use strict';
// ---------------------------------------------------------------- boot
// harmless browser notices stay quiet; a real error shows once in plain words and the game keeps running
let errT = -1e9;
function showErr(m) {
  m = String(m || '');
  if (!m || /Script error|ResizeObserver|AbortError|play\(\)|interrupted by|NotAllowedError/i.test(m)) return;
  const t = performance.now(); if (t - errT < 15000) return; errT = t;
  try { msg('Bir şey ters gitti ama oyun devam ediyor. Sorun sürerse sayfayı yenile. (' + m.slice(0, 70) + ')', true, 6000); } catch (_) {}
}
window.addEventListener('error', e => showErr(e.message));
window.addEventListener('unhandledrejection', e => showErr((e.reason && e.reason.message) || e.reason));
(async function boot() {
  bookInit();
  // the title and the tab bar go into one block, so nothing can scroll through the gap between them
  document.querySelectorAll('.sheet').forEach(sh => {
    const h = sh.querySelector(':scope > header'); if (!h || sh.querySelector(':scope > .stick')) return;
    const box = document.createElement('div'); box.className = 'stick';
    sh.insertBefore(box, h); box.appendChild(h);
    const tabs = sh.querySelector(':scope > .tabs'); if (tabs) box.appendChild(tabs);
  });
  diagInit();
  buildUI();
  // a new version takes over by itself: the worker is checked on every launch and return, and the page reloads once when it changes
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    const had = !!navigator.serviceWorker.controller; let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloaded) { reloaded = true; location.reload(); } });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => { document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); }); }).catch(e => console.warn('sw', e));
  }
  fxInit();
  let why = '';
  try { await initGL(); } catch (e) { console.warn('WebGL failed, using Canvas2D', e); why = String(e && e.message || e); init2D(why); }
  applyPalette();
  requestAnimationFrame(loop);
  if (renderer) { setTimeout(glSelfTest, 2500); setTimeout(glSelfTest, 9000); }
  window.__kf = { ctl, S, get count() { return count; }, perf, hands, setShape, touch, game, portals, FX };
})();
