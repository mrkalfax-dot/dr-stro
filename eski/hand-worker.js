// El takibi, oyun iş parçacığının dışında.
// Oyun bir kare gönderir ve çizmeye devam eder; nokta bilgileri hazır olunca geri gelir.
// Böylece modelin 25-50 ms'si oyunun karesini hiçbir zaman durdurmaz.
let landmarker = null, stub = 0;

// test vekili: modelin maliyetini taklit eder, böylece boru hattı gerçek model olmadan ölçülebilir
function stubRead(ts) {
  const t0 = performance.now(); while (performance.now() - t0 < stub) {}
  const a = ts / 900, cx = 0.5 + Math.cos(a) * 0.17, cy = 0.5 + Math.sin(a) * 0.17, lm = [];
  for (let i = 0; i < 21; i++) {
    const f = Math.floor((i - 1) / 4), j = (i - 1) % 4;
    lm.push(i === 0 ? { x: cx, y: cy + 0.09, z: 0 }
      : { x: cx + (f - 2) * 0.031, y: cy + 0.055 - (j + 1) * 0.027, z: 0 });
  }
  return { landmarks: [lm], handednesses: [[{ categoryName: 'Right', score: 0.95 }]] };
}

async function load(urls, model, numHands) {
  let lastErr;
  for (const base of urls) {
    try {
      const mod = await import(`${base}/vision_bundle.mjs`);
      const fileset = await mod.FilesetResolver.forVisionTasks(`${base}/wasm`);
      const opts = d => ({ baseOptions: { modelAssetPath: model, delegate: d }, runningMode: 'VIDEO',
        numHands, minHandDetectionConfidence: 0.5, minHandPresenceConfidence: 0.45, minTrackingConfidence: 0.45 });
      try { landmarker = await mod.HandLandmarker.createFromOptions(fileset, opts('GPU')); }
      catch (e) { landmarker = await mod.HandLandmarker.createFromOptions(fileset, opts('CPU')); }
      return;
    } catch (e) { lastErr = e; }
  }
  throw lastErr;
}

self.onmessage = async e => {
  const d = e.data;
  if (d.type === 'init') {
    stub = d.stub || 0;
    if (stub) { self.postMessage({ type: 'ready' }); return; }
    try { await load(d.urls, d.model, d.numHands || 2); self.postMessage({ type: 'ready' }); }
    catch (err) { self.postMessage({ type: 'fail', err: String((err && err.message) || err) }); }
    return;
  }
  if (d.type === 'frame') {
    if (stub) {
      const t0 = performance.now(), r = stubRead(d.ts);
      try { d.bitmap.close(); } catch (x) {}
      self.postMessage({ type: 'res', ts: d.ts, took: performance.now() - t0, landmarks: r.landmarks, handednesses: r.handednesses });
      return;
    }
    if (!landmarker) { try { d.bitmap.close(); } catch (x) {} self.postMessage({ type: 'res', drop: true }); return; }
    const t0 = performance.now();
    let out = null;
    try { out = landmarker.detectForVideo(d.bitmap, d.ts); } catch (err) {}
    try { d.bitmap.close(); } catch (x) {}
    const L = (out && out.landmarks) || [];
    const HD = (out && (out.handednesses || out.handedness)) || [];
    self.postMessage({ type: 'res', ts: d.ts, took: performance.now() - t0,
      landmarks: L.map(l => l.map(p => ({ x: p.x, y: p.y, z: p.z || 0 }))),
      handednesses: HD.map(h => h.map(c => ({ categoryName: c.categoryName, score: c.score }))) });
    return;
  }
  if (d.type === 'stop') { try { landmarker && landmarker.close(); } catch (x) {} landmarker = null; }
};
