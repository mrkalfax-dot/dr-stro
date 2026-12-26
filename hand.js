// El: kameradan okuma, yumuşatma, jest tanıma ve kamerasız kip için hazır pozlar.
const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
class Euro { constructor(c, b) { this.c = c; this.b = b; this.x = null; this.d = 0; }
  f(v, dt) { if (this.x === null) { this.x = v; return v; } const al = c => 1 / (1 + 1 / (6.2832 * c * dt)); const dv = (v - this.x) / dt; this.d += al(1.2) * (dv - this.d); this.x += al(this.c + this.b * Math.abs(this.d)) * (v - this.x); return this.x; } reset() { this.x = null; this.d = 0; } }

// ---- hazır pozlar (metre; y yukarı, z izleyene doğru)
const MCP = [[-.026, .090, .002], [-.004, .095, .004], [.017, .089, .002], [.036, .077, -.003]], FL = [[.044, .026, .022], [.049, .030, .023], [.045, .028, .023], [.035, .021, .020]], SP = [-.13, -.02, .10, .22];
const TH0 = [[-.024, .020, .010], [-.048, .046, .016], [-.066, .070, .018], [-.080, .094, .016]], TH1 = [[-.022, .022, .014], [-.036, .050, .032], [-.020, .068, .046], [.004, .072, .050]];
export const POSE = { open: [0, .06, .05, .06, .08, 0], fist: [1, 1, 1, 1, 1, 0], point: [.9, .03, 1, 1, 1, 0], two: [.95, .03, .03, 1, 1, 0], horns: [.9, .03, 1, 1, .04, 0], pinch: [.3, .46, .16, .10, .06, 1], three: [1, .03, .02, .04, 1, 0], four: [1, .05, .03, .05, .08, 0], ice: [0, .10, .08, .10, .12, 0], duo: [0, .08, .06, .08, .10, 0], thumb: [0, 1, 1, 1, 1, 0], shaka: [0, 1, 1, 1, .02, 0], ball: [.12, .20, .17, .20, .24, 0] };
export function buildPose(c, o = []) {
  const J = [[0, 0, 0]]; for (let i = 0; i < 4; i++) J.push(TH0[i].map((v, k) => v + (TH1[i][k] - v) * c[0]));
  for (let f = 0; f < 4; f++) { let p = MCP[f].slice(), a = -.06; J.push(p); const s = SP[f] * (1 - c[f + 1] * .8) * (c[1] < .3 && c[2] < .3 && c[3] > .5 ? 1.7 : 1), B = [1.45, 1.75, 1.0];
    for (let k = 0; k < 3; k++) { a += c[f + 1] * B[k] + .05; const L = FL[f][k]; p = [p[0] + Math.sin(s) * Math.cos(a) * L, p[1] + Math.cos(s) * Math.cos(a) * L, p[2] + Math.sin(a) * L]; J.push(p); } }
  if (c[5]) { const t = J[8], m = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k); J[4] = m(J[4], [t[0] - .004, t[1] - .010, t[2] - .004], c[5]); J[3] = m(J[3], m(J[2], J[4], .52).map((v, i) => v + [-.010, .004, .004][i]), c[5]); }
  return J;
}
// ---- jest: her parmak açık, kapalı ya da belirsizdir. Eşikler 1500 gerçek el fotoğrafıyla ölçüldü.
// Emin olunmayan elde '' döner; oyun o an kararını değiştirmez. Gevşek duran el yumruk sayılmaz.
export function classify(w) {
  const bend = (a, b, c) => { const u = [0, 1, 2].map(k => w[b][k] - w[a][k]), v = [0, 1, 2].map(k => w[c][k] - w[b][k]); return (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (Math.hypot(...u) * Math.hypot(...v) + 1e-9); };
  const pc = [0, 1, 2].map(k => (w[0][k] + w[5][k] + w[9][k] + w[13][k] + w[17][k]) / 5), ps = len(w[0], w[9]) + 1e-9, e = [5, 9, 13, 17].map(m => bend(m, m + 1, m + 3)), t = [8, 12, 16, 20].map(i => len(w[i], pc) / ps);
  const o = e.map((x, i) => x > .62 && t[i] > .68), c = e.map((x, i) => x < .34 && t[i] < .66), n = o.filter(Boolean).length;
  if (len(w[4], w[8]) / ps < .45 && e[0] < .88 && t[0] > .5 && [1, 2, 3].filter(i => e[i] > .72 && t[i] > .7).length >= 2) return 'pinch';
  if (c[0] && c[1] && c[2] && c[3]) { const side = len(w[4], w[17]) / (len(w[5], w[17]) + 1e-9), up = len(w[4], w[6]) / ps, st = bend(2, 3, 4);
    if (side > 1.5 && up > .56 && st > .78) return 'thumb'; return Math.max(...t) < .68 && (t[0] + t[1] + t[2] + t[3]) / 4 < .57 && !(side > 1.5 && up > .5) ? 'fist' : ''; }
  if (o[0] && o[1] && o[2] && c[3]) return 'three'; if (n === 4 || (n === 3 && !c.includes(true))) return n === 4 && len(w[4], w[17]) / (len(w[5], w[17]) + 1e-9) < 1.4 && len(w[4], pc) / ps < .7 ? 'four' : 'open'; // başparmak avuca katlıysa dört parmak
  // başparmak ve serçe: yüzük parmağı serçeyle birlikte biraz açılır, ona pay bırakılır. Başparmak yana açık olmalı
  if (o[3] && c[0] && c[1] && e[2] < .50 && t[2] < .72 && len(w[4], w[17]) / (len(w[5], w[17]) + 1e-9) > 1.25 && len(w[4], w[6]) / ps > .42) return 'shaka';
  if (o[0] && o[3] && c[1] && c[2]) return 'horns'; if (o[0] && o[1] && c[2] && c[3]) return 'two'; if (o[0] && c[1] && c[2] && c[3]) return 'point'; return '';
}

// avucun baktığı yön (kameranın ham görüntüsünde: x sağ, y aşağı, z uzağa). Parmaklar yalnızca avuca
// doğru kıvrılır; model sağ-sol eli karıştırırsa kıvrım yönü onu düzeltir.
export function palmDir(w, side) {
  const v = (a, b) => [0, 1, 2].map(k => w[b][k] - w[a][k]), a = v(0, 5), b = v(0, 17); let c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const s = (side === 'Left' ? -1 : 1) / (Math.hypot(...c) + 1e-9); c = c.map(x => x * s);
  let curl = 0; for (const m of [5, 9, 13, 17]) { const f = v(m, m + 3); curl += (f[0] * c[0] + f[1] * c[1] + f[2] * c[2]) / (Math.hypot(...f) + 1e-9) / 4; } return curl < -.32 ? c.map(x => -x) : c;
}
// parmak parmak açıklık: 1 düz, 0 kapalı
export function fingers(w) { const cs = (a, b, c) => { const u = [0, 1, 2].map(k => w[b][k] - w[a][k]), v = [0, 1, 2].map(k => w[c][k] - w[b][k]); return (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (Math.hypot(...u) * Math.hypot(...v) + 1e-9); }; return [(len(w[4], w[17]) / (len(w[5], w[17]) + 1e-9) - 1.05) / .6, ...[5, 9, 13, 17].map(m => cs(m, m + 1, m + 3))]; }
export function createTracker(video, on) {
  const T = { state: 'yok', reads: 0, found: 0, rate: 0, ms: 0, mode: '-', err: '', last: 0, grab: 0, gaps: 0, msH: 0, maxH: 0, again: 0, scout: 1e9 };
  let w = null, busy = false, id = 0, sent = 0, ready = false, running = false, lastVT = -1, main = null, tm = 0;
  const cv = document.createElement('canvas'), cx = cv.getContext('2d', { alpha: false });
  const base = new URL('./', location.href).href;
  const res = d => { busy = false; const now = performance.now(); T.reads++; T.ms += ((d.ms || 0) - T.ms) * .15; if (T.last) { const g = now - T.last; T.rate += (1000 / Math.max(1, g) - T.rate) * .12; if (g > 120) T.gaps++; } T.last = now; if (d.err) T.err = d.err;
    if (d.hands.length) T.found++; if (d.hands.length > 1) T.two = (T.two || 0) + 1; if (d.hands.length) { T.msH += ((d.ms || 0) - T.msH) * (T.msH ? .06 : 1); if (T.found > 20) T.maxH = Math.max(T.maxH * .998, d.ms || 0); } if (d.again) T.again++; T.lat = now - sent; if (running) { on(d, now); pump(); } };
  function boot() {
    if (w || main) return; T.state = 'yükleniyor'; T.err = '';
    try {
      w = new Worker('hand-worker.js?v=117'); T.mode = 'ayrı';
      w.onmessage = e => { const d = e.data; if (d.type === 'ready') { ready = true; T.state = 'hazır'; on(null); } else if (d.type === 'fail') { T.err = d.err; fallback(); } else res(d); };
      w.onerror = e => { T.err = e.message || 'işçi açılamadı'; fallback(); };
      w.postMessage({ type: 'init', base });
    } catch (e) { T.err = String(e); fallback(); }
  }
  // ayrı iş parçacığı açılamazsa aynı model oyunun içinde çalışır
  function fallback() {
    if (main) return; try { w && w.terminate(); } catch (e) {} w = null; busy = false; ready = false; T.mode = 'oyun içi'; main = 'yükleniyor';
    window.exports = {}; const s = document.createElement('script'); s.src = 'mp/vision_bundle.js';
    const fail = () => { main = null; s.remove(); T.state = 'hata'; on(null); }; // sonraki denemede baştan yüklenir
    s.onerror = fail;
    s.onload = async () => { try { const V = window.exports; main = await V.HandLandmarker.createFromOptions({ wasmLoaderPath: base + 'mp/vision_wasm_internal.js', wasmBinaryPath: base + 'mp/vision_wasm_internal.wasm' }, { baseOptions: { modelAssetPath: base + 'mp/hand_landmarker.task', delegate: 'CPU' }, runningMode: 'VIDEO', numHands: 1, minHandDetectionConfidence: .4, minHandPresenceConfidence: .4, minTrackingConfidence: .4 }); ready = true; T.state = 'hazır'; on(null); } catch (e) { T.err = String(e && e.message || e); fail(); } };
    document.head.appendChild(s);
  }
  async function pump() {
    if (!running) return; const now = performance.now();
    if (busy && now - sent > 4000) { busy = false; T.err = 'okuma yanıtsız'; }
    if (!ready || busy || video.readyState < 2 || !video.videoWidth || document.hidden) return;
    if (video.currentTime === lastVT) return; lastVT = video.currentTime;
    const k = 320 / Math.max(video.videoWidth, video.videoHeight), W = Math.round(video.videoWidth * k), H = Math.round(video.videoHeight * k);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    cx.drawImage(video, 0, 0, W, H); busy = true; sent = now; T.grab += (performance.now() - now - T.grab) * .1;
    try {
      if (w) { const b = await createImageBitmap(cv); w.postMessage({ type: 'frame', image: b, ts: now, id: ++id, scout: T.scout }, [b]); }
      else { const t0 = performance.now(), r = main.detectForVideo(cv, now); res({ ms: performance.now() - t0, hands: r.landmarks.map((l, i) => ({ lm: l, wl: r.worldLandmarks[i], side: r.handednesses[i] ? r.handednesses[i][0].categoryName : '' })) }); }
    } catch (e) { busy = false; T.err = String(e && e.message || e); }
  }
  T.boot = boot; T.aspect = () => (cv.width || 4) / (cv.height || 3); T.isReady = () => ready;
  // yeni kare gelir gelmez okunur; tarayıcı bildirmiyorsa sık aralıkla bakılır
  T.start = () => { boot(); if (running) return; running = true; lastVT = -1; tm = setInterval(pump, 8); };
  T.stop = () => { running = false; clearInterval(tm); busy = false; };
  return T;
}
export { Euro, len };
