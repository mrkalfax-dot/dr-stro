// El okuma, oyunun dışında ayrı bir iş parçacığında ve işlemcide (CPU) çalışır.
// Klasik işçi olması şart: kütüphane kendi dosyasını importScripts ile yüklüyor, modül işçisinde bu yasak.
// Aynı dosyadan iki işçi açılır: biri tek eli her karede okur, ötekisi yanda ikinci eli arar.
var exports = {}, module = { exports: exports };
importScripts('mp/vision_bundle.js');
var V = module.exports.HandLandmarker ? module.exports : exports, lm = null, last = 0;
function make(base, n) {
  return V.HandLandmarker.createFromOptions(
    { wasmLoaderPath: base + 'mp/vision_wasm_internal.js', wasmBinaryPath: base + 'mp/vision_wasm_internal.wasm' },
    { baseOptions: { modelAssetPath: base + 'mp/hand_landmarker.task', delegate: 'CPU' }, runningMode: 'VIDEO', numHands: n,
      minHandDetectionConfidence: 0.4, minHandPresenceConfidence: 0.4, minTrackingConfidence: 0.4 });
}
onmessage = async function (e) {
  var d = e.data;
  if (d.type === 'init') {
    try { lm = await make(d.base, d.n || 1); postMessage({ type: 'ready' }); }
    catch (err) { postMessage({ type: 'fail', err: String(err && err.message || err) }); }
    return;
  }
  if (d.type === 'frame') {
    var t0 = performance.now(), r = null, er = '';
    var ts = Math.max(last + 1, d.ts); last = ts;
    try { r = lm.detectForVideo(d.image, ts); } catch (err) { er = String(err && err.message || err); }
    if (d.image.close) d.image.close();
    postMessage({ type: 'res', id: d.id, ms: performance.now() - t0, err: er,
      hands: r ? r.landmarks.map(function (l, i) { var h = r.handednesses && r.handednesses[i]; return { lm: l, wl: r.worldLandmarks[i], side: h ? h[0].categoryName : '' }; }) : [] });
  }
};
