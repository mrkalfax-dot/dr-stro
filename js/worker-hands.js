// TAARRUZ · hand tracking, off the main thread.
// Reading a hand costs 15-60 ms on a phone. Done on the page's own thread that is three or four
// screen refreshes, so every reading is a visible hitch and the game has to choose between a smooth
// picture and a responsive hand. Here it runs beside the page instead, so it can be both.
let landmarker = null, mod = null, fileset = null, del = '';

async function load(bases) {
  let lastErr;
  for (const base of bases) {
    try { const m = await import(`${base}/vision_bundle.mjs`); return { m, wasm: `${base}/wasm` }; }
    catch (e) { lastErr = e; }
  }
  throw lastErr;
}

async function make(model, numHands, delegate) {
  const cv = new OffscreenCanvas(1, 1);   // some browsers refuse to build it without one of our own
  const lm = await mod.HandLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: model, delegate },
    canvas: cv, runningMode: 'VIDEO', numHands,
    minHandDetectionConfidence: 0.55, minHandPresenceConfidence: 0.5, minTrackingConfidence: 0.5
  });
  del = delegate;
  return lm;
}

self.onmessage = async e => {
  const d = e.data;
  try {
    if (d.cmd === 'init') {
      const t0 = performance.now();
      const got = await load(d.bases); mod = got.m;
      fileset = await mod.FilesetResolver.forVisionTasks(got.wasm);
      try { landmarker = await make(d.model, d.numHands, d.delegate); }
      catch (err) { landmarker = await make(d.model, d.numHands, d.delegate === 'GPU' ? 'CPU' : 'GPU'); }
      self.postMessage({ type: 'ready', delegate: del, initMs: performance.now() - t0 });
    } else if (d.cmd === 'frame') {
      if (!landmarker) { d.bitmap.close(); return; }
      const t0 = performance.now();
      const r = landmarker.detectForVideo(d.bitmap, d.ts);
      d.bitmap.close();
      // only the plain numbers travel back
      const landmarks = (r.landmarks || []).map(h => h.map(p => ({ x: p.x, y: p.y, z: p.z || 0 })));
      const handednesses = (r.handednesses || r.handedness || []).map(h => h.map(c => ({ categoryName: c.categoryName, score: c.score })));
      self.postMessage({ type: 'res', landmarks, handednesses, ms: performance.now() - t0, seq: d.seq });
    } else if (d.cmd === 'rebuild') {
      try { if (landmarker) landmarker.close(); } catch (err) {}
      landmarker = await make(d.model, d.numHands, d.delegate);
      self.postMessage({ type: 'ready', delegate: del, initMs: 0 });
    }
  } catch (err) {
    if (d && d.bitmap) { try { d.bitmap.close(); } catch (e2) {} }
    self.postMessage({ type: 'error', msg: String((err && err.message) || err) });
  }
};
