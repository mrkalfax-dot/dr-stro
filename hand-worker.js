// El okuma, oyunun dışında ayrı bir iş parçacığında ve işlemcide (CPU) çalışır.
// Klasik işçi olması şart: kütüphane kendi dosyasını importScripts ile yüklüyor, modül işçisinde bu yasak.
// İki okuyucu var: tek el için hızlı olanı her karede, iki el arayanı ana oyunun söylediği aralıkla (ayrı iş parçacığında aramak telefonda ikisini de yavaşlatıyor). İkinci el görününce ona geçilir.
var exports = {}, module = { exports: exports };
importScripts('mp/vision_bundle.js');
var V = module.exports.HandLandmarker ? module.exports : exports, one = null, duo = null, last = 0, two = false, miss = 0, scout = 0, had = false;
function make(base, n) {
  return V.HandLandmarker.createFromOptions(
    { wasmLoaderPath: base + 'mp/vision_wasm_internal.js', wasmBinaryPath: base + 'mp/vision_wasm_internal.wasm' },
    { baseOptions: { modelAssetPath: base + 'mp/hand_landmarker.task', delegate: 'CPU' }, runningMode: 'VIDEO', numHands: n,
      minHandDetectionConfidence: 0.4, minHandPresenceConfidence: 0.4, minTrackingConfidence: 0.4 });
}
// ilk okuma en yavaşıdır: boş bir kareyle önceden yapılır, oyunun ortasında takılma olmaz
function isit(o) { try { var c = new OffscreenCanvas(320, 240), x = c.getContext('2d'); x.fillStyle = '#888'; x.fillRect(0, 0, 320, 240); for (var i = 0; i < 2; i++) { last = Math.max(last + 1, performance.now()); o.detectForVideo(c, last); } } catch (e) {} }
onmessage = async function (e) {
  var d = e.data;
  if (d.type === 'init') {
    try { one = await make(d.base, 1); postMessage({ type: 'ready' }); }
    catch (err) { postMessage({ type: 'fail', err: String(err && err.message || err) }); return; }
    isit(one); try { duo = await make(d.base, 2); isit(duo); } catch (err) { duo = null; } // açılamazsa oyun tek elle sürer
    return;
  }
  if (d.type === 'frame') {
    var t0 = performance.now(), r = null, er = '';
    var ts = Math.max(last + 1, d.ts); last = ts;
    var useDuo = duo && (two || ts - scout > (d.scout || 800)), again = 0; if (useDuo) scout = ts;
    try { r = (useDuo ? duo : one).detectForVideo(d.image, ts); } catch (err) { er = String(err && err.message || err); }
    // hızlı harekette el izi kaybolursa sonraki kareyi beklemeden aynı karede yeniden aranır
    if (r && had && !r.landmarks.length) { again = 1; last = ts + 1; try { r = (useDuo ? duo : one).detectForVideo(d.image, last); } catch (err) {} }
    had = !!(r && r.landmarks.length);
    if (useDuo && r) { if (r.landmarks.length > 1) { two = true; miss = 0; } else if (two && ++miss > 8) two = false; }
    if (d.image.close) d.image.close();
    postMessage({ type: 'res', id: d.id, ms: performance.now() - t0, err: er, duo: useDuo ? 1 : 0, again: again,
      hands: r ? r.landmarks.map(function (l, i) { var h = r.handednesses && r.handednesses[i]; return { lm: l, wl: r.worldLandmarks[i], side: h ? h[0].categoryName : '' }; }) : [] });
  }
};
