// El okuma, oyunun dışında ayrı bir iş parçacığında ve işlemcide (CPU) çalışır.
// Klasik işçi olması şart: kütüphane kendi dosyasını importScripts ile yüklüyor, modül işçisinde bu yasak.
var exports = {}, module = { exports: exports };
importScripts('mp/vision_bundle.js');
var V = module.exports.HandLandmarker ? module.exports : exports, lm = null, last = 0;
onmessage = async function (e) {
  var d = e.data;
  if (d.type === 'init') {
    try {
      lm = await V.HandLandmarker.createFromOptions(
        { wasmLoaderPath: d.base + 'mp/vision_wasm_internal.js', wasmBinaryPath: d.base + 'mp/vision_wasm_internal.wasm' },
        { baseOptions: { modelAssetPath: d.base + 'mp/hand_landmarker.task', delegate: 'CPU' }, runningMode: 'VIDEO', numHands: 1,
          minHandDetectionConfidence: 0.4, minHandPresenceConfidence: 0.4, minTrackingConfidence: 0.4 });
      postMessage({ type: 'ready' });
    } catch (err) { postMessage({ type: 'fail', err: String(err && err.message || err) }); }
    return;
  }
  if (d.type === 'frame') {
    var t0 = performance.now(), r = null, er = '';
    var ts = Math.max(last + 1, d.ts); last = ts;
    try { r = lm.detectForVideo(d.image, ts); } catch (err) { er = String(err && err.message || err); }
    if (d.image.close) d.image.close();
    postMessage({ type: 'res', id: d.id, ms: performance.now() - t0, err: er,
      lm: r && r.landmarks[0] || null, wl: r && r.worldLandmarks[0] || null,
      side: r && r.handednesses && r.handednesses[0] ? r.handednesses[0][0].categoryName : '' });
  }
};
