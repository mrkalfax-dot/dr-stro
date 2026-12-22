import { createEngine } from './engine.js';
import { createTracker, buildPose, POSE, classify, Euro } from './hand.js';
import { createSound } from './sound.js';
const VER = 'v100', $ = s => document.querySelector(s), qs = new URLSearchParams(location.search), TEST = qs.has('test');
const mobile = /iPhone|iPad|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && Math.min(innerWidth, innerHeight) < 900);
const dpr = window.devicePixelRatio || 1, msg = (t, ms = 0) => { const m = $('#msg'); m.textContent = t; m.classList.toggle('on', !!t); clearTimeout(msg.t); if (ms) msg.t = setTimeout(() => m.classList.remove('on'), ms); };

// ---- kalite: cihaz yetişmiyorsa sessizce bir basamak iner ve onu hatırlar
const LAD = [[1.5, 1], [1.25, 1], [1.0, 1], [1.0, .72], [.85, .55], [.7, .4]];
let lv = 0; try { lv = Math.min(LAD.length - 1, +(localStorage.getItem('trz-lv') || 0) || 0); } catch (e) {}
const resOf = l => Math.min(dpr, 2) * LAD[l][0] / 1.5 * (dpr < 1.5 ? 1 : .75);
let E; try { E = createEngine($('#gl'), { count: qs.has('n') ? +qs.get('n') : mobile ? 52000 : 90000, size: mobile ? .0162 : .0142, scale: qs.has('s') ? +qs.get('s') : resOf(lv), keep: TEST }); if (lv && !TEST) E.setCount(E.max * LAD[lv][1]); }
catch (e) { console.error(e); msg('Bu cihaz 3B çizimi açamadı: ' + String(e.message || e).slice(0, 90)); throw e; }
const snd = createSound(), video = $('#cam');

// ---- durum
const st = { J: new Float32Array(63), Q: new Float32Array(63), E: [0, -3, 0], Eq: [0, -3, 0], C: [0, 0, 0], Cq: [0, 0, 0], axis: [0, 1, 0], trail: new Float32Array(96), S: 11, t: 0, form: 0, heat: 0, kick: 0, hold: 1, field: 0, trailW: 0, spin: 0, speed: 0, tight: 1, warm: 0, flash: 0, push: 0, shake: 0, ab: 0, arc: new Float32Array(1800 * 4), arcN: 0 };
const goal = new Float32Array(63); let had = false, ansT = 0; // el ancak model 'yok' dediğinde yok sayılır; okumanın gecikmesi eli düşürmez
const handHere = () => { const n = performance.now(); return seen && (had ? n - ansT < 1500 : n - seenT < 300); };
let live = 'demo', seen = false, seenT = 0, gest = 'none', cand = 'none', candT = 0, charge = 0, slow = 1, fistT = -9, demoT = 0, first = true, arcT = 0;
const trUp = new Float32Array(96), cp = [.0, .05, .05, .05, .05], tp = { x: 0, y: .05, on: false, pose: 'open', hold: 0 }; let raw = null;
const pc = J => [0, 1, 2].map(k => (J[0][k] + J[5][k] + J[9][k] + J[13][k] + J[17][k]) / 5);
function sizeS() { return Math.min(E.cam.viewH * 2.15, E.cam.viewW * 3.15); }
function place(J, cx, cy, cz, rx = 0, ry = 0, rz = 0) {
  const o = pc(J), S = st.S, a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz);
  for (let i = 0; i < 21; i++) { let x = J[i][0] - o[0], y = J[i][1] - o[1], z = J[i][2] - o[2], t; t = y * a - z * b; z = y * b + z * a; y = t; t = x * c + z * d; z = -x * d + z * c; x = t; t = x * e - y * f; y = x * f + y * e; x = t;
    goal[i * 3] = cx + x * S; goal[i * 3 + 1] = cy + y * S; goal[i * 3 + 2] = cz + z * S; }
}
// ---- kameradan gelen el
const fl = Array.from({ length: 66 }, (_, i) => new Euro(i < 63 ? 2.2 : 1.8, i < 63 ? 9 : 2.2)); let lastR = 0;
const trk = createTracker(video, (d, now) => {
  if (!d) { status(); return; }
  raw = d.lm; ansT = now; had = !!(d.lm && d.wl); if (!had) return;
  const dt = Math.min(.2, Math.max(.008, (now - lastR) / 1000)); if (now - lastR > 500) fl.forEach(f => f.reset()); lastR = now;
  const W = d.wl.map((p, i) => [-fl[i * 3].f(p.x, dt), -fl[i * 3 + 1].f(p.y, dt), -fl[i * 3 + 2].f(p.z, dt)]);
  const L = d.lm, asp = trk.aspect(), m = [0, 5, 9, 13, 17]; let ix = 0, iy = 0; for (const k of m) { ix += L[k].x / 5; iy += L[k].y / 5; }
  const D = (a, b) => Math.hypot((L[a].x - L[b].x) * asp, L[a].y - L[b].y), ap = Math.max(D(0, 9), D(5, 17) * 1.35);
  const vw = E.cam.viewW, vh = E.cam.viewH, X = fl[63].f((.5 - ix) * vw * 1.15, dt), Y = fl[64].f((.52 - iy) * vh * .62, dt), Z = fl[65].f(Math.max(-1.2, Math.min(1.3, (ap - .36) * 3.4)), dt);
  place(W, Math.max(-vw * .34, Math.min(vw * .34, X)), Math.max(E.cam.floor + 1.0, Math.min(vh * .27, Y + .1)), Z);
  const g = classify(W); if (g !== cand) { cand = g; candT = now; } seen = true; seenT = now;
});
// ---- jest değişimi
const LABEL = { open: 'Açık el', fist: 'Yumruk', point: 'İşaret', two: 'İki parmak', horns: 'Alan' };
function setGest(g) {
  if (g === gest) return; const p = gest; gest = g; if (p === 'fist') fistT = st.t;
  document.querySelectorAll('#gs button').forEach(b => b.classList.toggle('on', b.dataset.g === g));
  if (g === 'point') for (let i = 0; i < 32; i++) st.trail.set(st.J.subarray(24, 27), i * 3);
}
function burst(k) { st.kick = .45 + .65 * k; st.hold = 0; slow = .16; st.flash = .25 + k * .35; st.pv = 2.2 + 3.2 * k; st.shk = .05 + .07 * k; charge = 0; snd.boom(.5 + .5 * k); if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) {} }

// ---- şimşek
function bolt(a, b, amp, inten, wd) {
  const n = 14, pts = [], D = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), bow = [0, 1, 2].map(() => (Math.random() - .5) * amp * D * 2); for (let i = 0; i <= n; i++) { const t = i / n, w = Math.sin(t * Math.PI) * amp * D * .45; pts.push([0, 1, 2].map(k => a[k] + (b[k] - a[k]) * t + Math.sin(t * Math.PI) * bow[k] + (Math.random() - .5) * w)); }
  const A = st.arc; for (let i = 0; i < n; i++) { if (st.arcN + 6 > 1800) return; const p = pts[i], q = pts[i + 1]; let x = -(q[1] - p[1]), y = q[0] - p[0]; const l = Math.hypot(x, y) || 1; x *= wd / l; y *= wd / l; const v = [[p, -1], [p, 1], [q, 1], [p, -1], [q, 1], [q, -1]];
    for (const [r, s] of v) { const o = st.arcN++ * 4; A[o] = r[0] + x * s; A[o + 1] = r[1] + y * s; A[o + 2] = r[2]; A[o + 3] = inten + (s < 0 ? .01 : .99); } }
}
const jv = i => [st.J[i * 3], st.J[i * 3 + 1], st.J[i * 3 + 2]];

function step(rawDt) {
  slow += (1 - slow) * (1 - Math.exp(-rawDt * 1.7)); const dt = rawDt * slow; st.t += dt; st.S = sizeS(); const now = TEST ? st.t * 1000 : performance.now();
  // elin kaynağı: kamera, dokunma ya da açılıştaki gösteri
  let present = false;
  if (live === 'cam') { present = handHere(); if (present && cand !== gest && performance.now() - candT > (cand === 'fist' || gest === 'fist' ? 70 : 130)) setGest(cand); if (!present && gest !== 'none') setGest('none'); }
  else {
    present = true; let pose = tp.pose;
    if (live === 'demo') { demoT += rawDt; const c = demoT % 17; present = !TEST ? c < 15.4 : true; pose = tp.force || (c < 5 ? 'open' : c < 7.4 ? 'fist' : c < 10.6 ? 'open' : c < 13 ? 'two' : 'open'); }
    const tg = POSE[pose]; for (let i = 0; i < 5; i++) cp[i] += (tg[i] - cp[i]) * (1 - Math.exp(-rawDt * 13));
    const vw = E.cam.viewW, vh = E.cam.viewH, dx = live === 'demo' ? Math.sin(st.t * .5) * vw * .05 : tp.x * vw, dy = live === 'demo' ? vh * .015 : Math.max(E.cam.floor + 1.1, tp.y * vh);
    const br = cp.map((v, i) => v + Math.sin(st.t * 1.3 + i * .9) * .025); place(buildPose(br), dx, dy, 0, -.08 + Math.sin(st.t * .7) * .07, .16 + Math.sin(st.t * .43) * .24 + dx * .12, .10 - dx * .10 + Math.sin(st.t * .6) * .05);
    if (present) setGest(pose); else setGest('none');
  }
  st.Q.set(st.J); st.Cq = st.C.slice(); st.Eq = st.E.slice();
  const k = st.form < .02 ? 1 : 1 - Math.exp(-rawDt * (live === 'cam' ? 30 : 12)); let mv = 0;
  if (present || live !== 'cam') for (let i = 0; i < 63; i++) { const d = (goal[i] - st.J[i]) * k; st.J[i] += d; if (i >= 27 && i < 30) mv += d * d; }
  if (st.form < .02) st.Q.set(st.J);
  st.speed += (Math.sqrt(mv) / Math.max(rawDt, .004) - st.speed) * .25;
  const J = st.J; for (let a = 0; a < 3; a++) st.C[a] = (J[a] + J[15 + a] + J[27 + a] + J[39 + a] + J[51 + a]) / 5; if (st.form < .02) st.Cq = st.C.slice();
  let ax = [0, 1, 2].map(a => J[27 + a] - J[a]); const al = Math.hypot(...ax) || 1; ax = ax.map(v => v / al); for (let a = 0; a < 3; a++) st.axis[a] += ((a === 1 ? .55 : 0) + ax[a] * .6 - st.axis[a]) * (1 - Math.exp(-rawDt * 5));
  const dn = Math.max(.35, ax[1]), L = Math.max(.6, Math.min(2.5, (J[1] - E.cam.floor + .1) / dn)); st.E = [J[0] - ax[0] * L, Math.max(E.cam.floor - .1, J[1] - ax[1] * L), J[2] - ax[2] * L * .6]; if (st.form < .02) st.Eq = st.E.slice();
  // oluşma ve dağılma
  const f0 = st.form; st.form = Math.max(0, Math.min(1, st.form + (present ? rawDt / 1.25 : -rawDt / 1.0))); if (f0 < .05 && st.form >= .05 && present) snd.rise();
  st.hold += ((slow > .5 ? 1 : 0) - st.hold) * (1 - Math.exp(-rawDt * 2.6)); if (st.hold > .97 && slow > .5) st.hold = 1;
  // yumruk ısınır; açılınca patlar
  const charging = gest === 'fist' && present && st.form > .8; charge = Math.max(0, Math.min(1, charge + (charging ? rawDt / 1.7 : -rawDt * .55)));
  if (gest !== 'fist' && gest !== 'none' && st.t - fistT < .5 && charge > .28) burst(charge);
  const e = (a, b, r) => a + (b - a) * (1 - Math.exp(-rawDt * r));
  st.heat = e(st.heat, charge > .02 ? .25 * (charging ? 1 : 0) + charge * .85 : 0, 6); st.warm = e(st.warm, Math.max(charge, st.flash * 1.1), st.flash > .2 ? 9 : 2.0); st.flash *= Math.exp(-rawDt * 2.4);
  st.tight = e(st.tight, charging ? 1 - .34 * charge : gest === 'horns' ? 1.15 : 1, 4); st.field = e(st.field, gest === 'horns' && present ? 1 : 0, gest === 'horns' ? 1.5 : 4); st.trailW = e(st.trailW, gest === 'point' ? 1 : 0, 4);
  st.spin += dt * (1.15 + charge * 3.4 + st.field * 1.0 + Math.min(st.speed, 6) * .16);
  st.pv = (st.pv || 0) * Math.exp(-dt * 2.2); st.push += st.pv * dt; st.push *= Math.exp(-dt * .9); st.shk = (st.shk || 0) * Math.exp(-rawDt * 3.4); st.shake = st.shk + charge * charge * .010; st.ab = .0012 + st.shk * .10;
  // parmak ucunun izi
  const tip = jv(8); for (let i = 0; i < 32; i++) { const o = i * 3, q = i ? o - 3 : -1, r = i ? 1 - Math.exp(-dt * 30) : 1; for (let a = 0; a < 3; a++) st.trail[o + a] += ((i ? st.trail[q + a] : tip[a]) - st.trail[o + a]) * r; }
  // el dururken akış parmağa sarılır, hareket edince peşinden uzar
  for (let i = 0; i < 32; i++) { const w = i / 31 * .82, o = i * 3; for (let a = 0; a < 3; a++) trUp[o + a] = st.trail[o + a] + (st.C[a] - tip[a]) * w; }
  // iki parmak arasında şimşek
  arcT -= rawDt; if (arcT <= 0) { arcT = .045; st.arcN = 0; if (present && st.form > .95 && st.hold > .8) {
    if (gest === 'two') { bolt(jv(8), jv(12), .30, 14, .013); bolt(jv(8), jv(12), .75, 8, .008); bolt(jv(7), jv(11), .6, 5, .006); bolt(jv(8), jv(5), .22, 6, .006); bolt(jv(12), jv(9), .22, 6, .006); bolt(jv(6), jv(4), .4, 4, .005); if (Math.random() < .4) snd.zap(); }
    else if (gest === 'horns') { bolt(jv(8), jv(20), .5, 8, .011); if (Math.random() < .12) snd.zap(); }
    else if (charge > .75) { const a = Math.random() * 21 | 0; bolt(jv(a), [0, 1, 2].map(q => st.C[q] + (Math.random() - .5) * 2.2), .4, 7 * charge | 0, .010); } } }
  const keepTr = st.trail; st.trail = trUp; E.sim(st, Math.max(.001, Math.min(dt, .034))); st.trail = keepTr; st.kick = 0; snd.tick(charging ? charge : charge * .5);
}

// ---- kare hızı ve kalite
const fr = []; let lastT = 0, fps = 0, settle = 0, tries = [], locked = TEST;
function govern(d) {
  fr.push(d); if (fr.length < 75) return; const s = fr.slice().sort((a, b) => a - b), m = s[37]; fr.length = 0; fps = 1000 / m; if (settle-- > 0 || locked) return;
  if (m > 20.5 && lv < LAD.length - 1) { tries.push([lv, m]); if (tries.length >= 3 && m > tries[0][1] * .93) { lv = tries[0][0]; locked = true; } else lv++; E.setScale(resOf(lv)); E.setCount(E.max * LAD[lv][1]); settle = 1; try { localStorage.setItem('trz-lv', locked ? 0 : lv); } catch (e) {} }
}
function loop(t) { requestAnimationFrame(loop); if (document.hidden) { lastT = t; return; } const d = Math.min(100, t - lastT || 16); lastT = t; try { step(Math.min(d / 1000, .034)); E.render(st); } catch (e) { if (!loop.e) { loop.e = String(e.message || e); console.error(e); } } govern(d); if ((loop.n = (loop.n || 0) + 1) % 6 === 0) mini(); }

// ---- arayüz
const mc = $('#mini'), mx = mc.getContext('2d'), BN = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 10, 11, 12], [9, 13, 14, 15, 16], [13, 17, 18, 19, 20], [0, 17]];
function mini() { if (live !== 'cam') return; const w = mc.width, h = mc.height, ok = raw && handHere(); mx.clearRect(0, 0, w, h); $('#miniT').textContent = !trk.isReady() ? 'yükleniyor' : ok ? 'el görülüyor' : 'elini göster'; $('#miniB').classList.toggle('ok', !!ok); if (!ok) return;
  mx.lineWidth = 3; mx.lineCap = mx.lineJoin = 'round'; mx.strokeStyle = 'rgba(255,255,255,.85)'; const a = trk.aspect(), k = Math.min(w / a, h), ox = (w - k * a) / 2, oy = (h - k) / 2; for (const b of BN) { mx.beginPath(); b.forEach((i, n) => { const x = ox + (1 - raw[i].x) * k * a, y = oy + raw[i].y * k; n ? mx.lineTo(x, y) : mx.moveTo(x, y); }); mx.stroke(); } }
function status() { const s = trk.state; if (live !== 'cam') return; if (s === 'hata') msg('El okuma açılamadı. Dokunarak oynayabilirsin. (' + trk.err.slice(0, 60) + ')', 8000); else if (s === 'hazır') msg('Elini kameraya göster', 3500); else msg('El okuma hazırlanıyor…'); }
async function goCam() {
  snd.start(); msg('Kamera açılıyor…');
  try { const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } } }); video.srcObject = s; await video.play(); }
  catch (e) { msg(e && e.name === 'NotAllowedError' ? 'Kamera izni verilmedi. Tarayıcı ayarından izin ver ya da dokunarak oyna.' : 'Kamera açılamadı (' + (e && e.name || e) + '). Dokunarak oynayabilirsin.', 7000); return; }
  enter('cam'); trk.start(); status();
}
function enter(m) { live = m; document.body.classList.add('play'); document.body.classList.toggle('cam', m === 'cam'); if (m === 'cam') setGest('none'); else { tp.pose = 'open'; msg('Basılı tut: ısın. Bırak: patlat. Sürükle: taşı.', 5000); } }
$('#goCam').onclick = goCam; $('#goTouch').onclick = () => { snd.start(); enter('touch'); };
$('#bSnd').onclick = () => { $('#bSnd').classList.toggle('off', !snd.toggle()); };
$('#bBack').onclick = () => { trk.stop(); if (video.srcObject) { video.srcObject.getTracks().forEach(t => t.stop()); video.srcObject = null; } live = 'demo'; demoT = 0; tp.x = 0; document.body.classList.remove('play', 'cam'); msg(''); };
document.querySelectorAll('#gs button').forEach(b => b.onclick = () => { if (live === 'touch') tp.pose = b.dataset.g; else msg(b.dataset.h, 3200); });
const cvs = $('#gl'); let pd = null;
cvs.addEventListener('pointerdown', e => { if (live !== 'touch') return; pd = { x: e.clientX, y: e.clientY, m: 0, back: tp.pose === 'fist' ? 'open' : tp.pose }; pd.t = setTimeout(() => { if (pd && pd.m < 14) { pd.f = 1; tp.pose = 'fist'; } }, 160); });
addEventListener('pointermove', e => { if (!pd) return; pd.m += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0); tp.x = Math.max(-.32, Math.min(.32, (e.clientX / innerWidth - .5))); tp.y = Math.max(-.2, Math.min(.27, (.5 - e.clientY / innerHeight) * .7)); });
const up = () => { if (!pd) return; clearTimeout(pd.t); if (pd.f) tp.pose = pd.back; pd = null; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
const diag = () => `TAARRUZ ${VER} · ${new Date().toLocaleString('tr-TR')}\n${navigator.userAgent}\nekran ${innerWidth}×${innerHeight} · oran ${dpr} · ${E.info()}\n${fps.toFixed(0)} fps · ${E.count} parçacık · basamak ${lv}${locked ? ' sabit' : ''}\nel: ${trk.state} · ${trk.mode} · ${trk.rate.toFixed(0)}/sn · ${trk.ms.toFixed(0)} ms · ${trk.found}/${trk.reads} bulundu · video ${video.videoWidth}×${video.videoHeight}\nses ${snd.state} · hata: ${trk.err || loop.e || 'yok'}`;
$('#miniB').onclick = async () => { const d = diag(); try { await navigator.clipboard.writeText(d); msg('Tanı raporu kopyalandı', 2500); } catch (e) { msg(d, 15000); } };
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { E.resize(); settle = 1; }, 150); });
document.addEventListener('visibilitychange', () => { snd.suspend(document.hidden); if (!document.hidden && live === 'cam') video.play().catch(() => {}); });
document.addEventListener('gesturestart', e => e.preventDefault());
let lock; document.addEventListener('pointerup', async () => { try { if (!lock && navigator.wakeLock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => lock = null); } } catch (e) {} });
if ('serviceWorker' in navigator && !TEST) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
window.__t = { st, E, trk, snd, tp, diag, step, POSE, burst, get gest() { return gest; }, get charge() { return charge; }, get live() { return live; }, set live(v) { live = v; }, get cand() { return cand; }, frame(n, dt = 1 / 60) { for (let i = 0; i < n; i++) step(dt); E.render(st); E.gl.finish(); } };
if (!TEST) { requestAnimationFrame(loop); setTimeout(() => trk.boot(), 1200); }
document.body.classList.add('ready');
