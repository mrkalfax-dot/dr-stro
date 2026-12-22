import { createEngine } from './engine.js';
import { createTracker, buildPose, POSE, classify, palmDir, fingers, Euro } from './hand.js';
import { createSound } from './sound.js';
const VER = 'v104', $ = s => document.querySelector(s), qs = new URLSearchParams(location.search), TEST = qs.has('test');
const mobile = /iPhone|iPad|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && Math.min(innerWidth, innerHeight) < 900);
const dpr = window.devicePixelRatio || 1, msg = (t, ms = 0) => { const m = $('#msg'); m.textContent = t; m.classList.toggle('on', !!t); clearTimeout(msg.t); if (ms) msg.t = setTimeout(() => m.classList.remove('on'), ms); };

// ---- kalite: cihaz yetişmiyorsa sessizce bir basamak iner ve onu hatırlar
const LAD = [[1.5, 1], [1.5, .82], [1.25, .82], [1.25, .66], [1.0, .66], [.85, .5], [.7, .38]];
let lv = 0; try { lv = Math.min(LAD.length - 1, +(localStorage.getItem('trz-lv') || 0) || 0); } catch (e) {}
const resOf = l => Math.min(dpr, 2) * LAD[l][0] / 1.5 * (dpr < 1.5 ? 1 : .75);
let E; try { E = createEngine($('#gl'), { count: qs.has('n') ? +qs.get('n') : mobile ? 54000 : 100000, size: mobile ? .0166 : .0142, scale: qs.has('s') ? +qs.get('s') : resOf(lv), keep: TEST }); if (lv && !TEST) E.setCount(E.max * LAD[lv][1]); }
catch (e) { console.error(e); msg('Bu cihaz 3B çizimi açamadı: ' + String(e.message || e).slice(0, 90)); throw e; }
const snd = createSound(), video = $('#cam');

// ---- durum
const st = { J: new Float32Array(126), Q: new Float32Array(126), E: new Float32Array(6), Eq: new Float32Array(6), C: [0, 0, 0], Cq: [0, 0, 0], C2: [0, 0, 0], C2q: [0, 0, 0], axis: [0, 1, 0], trail: new Float32Array(192), tf: 0, bp: [0, 0, 0], bq: [0, 0, 0], ball: 0, fly: 0, br: .1, rel: 1, rv: 0, gap: 9, fk: 'dna', ma: 0, warp: 0, drift: 0, dna: 1, join: 0, jp: 0, hot: 0, pn: [0, 0, 1], fa: new Float32Array(15), fb: new Float32Array(15), fn: 0, hit: [0, 0, 0, 0], jt: new Float32Array(20), jd: new Float32Array(20), S: 11, t: 0, form: 0, form2: 0, two: 0, heat: 0, heat2: 0, kick: 0, kc: [0, 0, 0], hold: 1, field: 0, trailW: 0, pw: 0, pp: [0, 0, 0], tor: 0, ice: 0, pop: 0, gust: [0, 0, 0], spin: 0, speed: 0, tight: 1, warm: 0, flash: 0, push: 0, shake: 0, ab: 0, arc: new Float32Array(1800 * 4), arcN: 0 };
// her el için ayrı kayıt; tek el varken o el hep 0 numaradadır
const newHand = () => ({ goal: new Float32Array(63), gv: new Float32Array(63), fl: Array.from({ length: 66 }, (_, i) => new Euro(i < 63 ? 2.2 : 1.8, i < 63 ? 9 : 2.2)), lastR: 0, seenT: -1e9, had: false, ix: 0, iy: 0, raw: null, face: 0, up: 0, ext: [0, 0, 0, 0, 0], popT: [0, 0, 0, 0, 0], gest: 'none', sc: {}, rd: {}, sure: 'none', unT: 0, lat: 0, dir: 0, charge: 0, fistT: -9, form: 0, C: [0, 0, 0], vel: [0, 0, 0], here: false });
let h = [newHand(), newHand()], ansT = -1e9; // el ancak model 'yok' dediğinde yok sayılır; okumanın gecikmesi eli düşürmez
const handHere = o => { const n = performance.now(); return o.had ? n - ansT < 1500 : n - o.seenT < 300; };
let live = 'demo', gest = 'none', slow = 1, demoT = 0, arcT = 0, iceT = 0, gustT = 0, soloT = 0, seqT = -9, fistSeen = -9, drift = 0, driftT = 0, intentT = 0, gatherT = 9, driftG = '', noteT = 0, jmode = 0, jT = 0, jcd = 0, stick = 0, apartT = 0, fkey = '', fkT = 0, warpOn = 0, trA = 0, trail0 = false, upT = 0, bmode = 0, bT = 0, bcd = 0, bLost = 0, bReady = 0, bTip = 0, vmax = 0, roll = 0;
const tv = new Float32Array(192), cp = [0, .05, .05, .05, .05, 0], tp = { x: 0, y: .05, pose: 'open' };
const pc = J => [0, 1, 2].map(k => (J[0][k] + J[5][k] + J[9][k] + J[13][k] + J[17][k]) / 5);
function sizeS() { return Math.min(E.cam.viewH * 2.15, E.cam.viewW * 3.15) * (1 - .27 * st.two); }
function place(goal, J, cx, cy, cz, rx = 0, ry = 0, rz = 0) {
  const o = pc(J), S = st.S, a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz);
  for (let i = 0; i < 21; i++) { let x = J[i][0] - o[0], y = J[i][1] - o[1], z = J[i][2] - o[2], t; t = y * a - z * b; z = y * b + z * a; y = t; t = x * c + z * d; z = -x * d + z * c; x = t; t = x * e - y * f; y = x * f + y * e; x = t;
    goal[i * 3] = cx + x * S; goal[i * 3 + 1] = cy + y * S; goal[i * 3 + 2] = cz + z * S; }
}
// ---- kameradan gelen eller
const NEED = { open: .10, fist: .13, point: .12, thumb: .26, pinch: .15, two: .17, three: .20, horns: .20, '': .5 };
const PALM = [0, 5, 9, 13, 17];
let n2 = 0; const trk = createTracker(video, (d, now) => {
  if (!d) { status(); return; }
  ansT = now; let L = d.hands.map(x => { let ix = 0, iy = 0; for (const k of PALM) { ix += x.lm[k].x / 5; iy += x.lm[k].y / 5; } return { ...x, ix, iy }; });
  const paired = now - h[0].seenT < 700 && now - h[1].seenT < 700;
  if (L.length > 1) { const z = x => Math.hypot(x.lm[0].x - x.lm[9].x, x.lm[0].y - x.lm[9].y); // aynı el iki kez bulunmuşsa tek sayılır; ikinci el ancak dört okuma üst üste görülünce kabul edilir
    if (Math.hypot(L[0].ix - L[1].ix, L[0].iy - L[1].iy) < Math.max(.09, (paired ? .3 : .6) * Math.max(z(L[0]), z(L[1])))) L = [L[0]]; }
  n2 = L.length > 1 ? n2 + 1 : 0; if (L.length > 1 && !paired && n2 < 4) { const c = now - h[0].seenT < 700 ? h[0] : null; L = [c && Math.hypot(L[1].ix - c.ix, L[1].iy - c.iy) < Math.hypot(L[0].ix - c.ix, L[0].iy - c.iy) ? L[1] : L[0]]; }
  const dist = (a, o) => Math.hypot(a.ix - o.ix, a.iy - o.iy), alive = o => now - o.seenT < 700, to = [null, null];
  if (L.length === 1) to[alive(h[0]) && alive(h[1]) ? (dist(L[0], h[0]) <= dist(L[0], h[1]) ? 0 : 1) : alive(h[1]) && !alive(h[0]) ? 1 : 0] = L[0];
  else if (L.length === 2) { const k = alive(h[0]) ? (dist(L[0], h[0]) <= dist(L[1], h[0]) ? 0 : 1) : alive(h[1]) ? (dist(L[0], h[1]) <= dist(L[1], h[1]) ? 1 : 0) : (L[0].ix > L[1].ix ? 0 : 1); to[0] = L[k]; to[1] = L[1 - k]; }
  to.forEach((x, i) => { h[i].had = !!x; if (x) feed(h[i], x, now); });
});
function feed(o, d, now) {
  const dt = Math.min(.2, Math.max(.008, (now - o.lastR) / 1000)), fl = o.fl; if (now - o.lastR > 500) fl.forEach(f => f.reset()); o.lastR = now; o.raw = d.lm; o.ix = d.ix; o.iy = d.iy;
  const W = d.wl.map((p, i) => [-fl[i * 3].f(p.x, dt), -fl[i * 3 + 1].f(p.y, dt), -fl[i * 3 + 2].f(p.z, dt)]);
  const pd = palmDir(d.wl.map(p => [p.x, p.y, p.z]), d.side), ka = Math.min(1, dt * 7); o.face += (pd[2] - o.face) * ka; o.up += (-pd[1] - o.up) * ka;
  const L = d.lm, asp = trk.aspect(), D = (a, b) => Math.hypot((L[a].x - L[b].x) * asp, L[a].y - L[b].y), ap = Math.max(D(0, 9), D(5, 17) * 1.35);
  const vw = E.cam.viewW, vh = E.cam.viewH, X = fl[63].f((.5 - d.ix) * vw * 1.15, dt), Y = fl[64].f((.52 - d.iy) * vh * .62, dt), Z = fl[65].f(Math.max(-1.2, Math.min(1.3, (ap - .36) * 3.4)), dt), lim = vw * (.34 + .03 * st.two);
  const g0 = o.goal.slice(); place(o.goal, W, Math.max(-lim, Math.min(lim, X)), Math.max(E.cam.floor + 1.0, Math.min(vh * .27, Y + .1)), Z * (1 - .5 * st.two));
  if (dt < .12) for (let i = 0; i < 63; i++) { const v = (o.goal[i] - g0[i]) / dt; o.gv[i] += (Math.max(-14, Math.min(14, v)) - o.gv[i]) * .5; } else o.gv.fill(0);
  ext(o, W);
  // Her okuma bir oydur. Hareket ancak yeterince uzun ve en az iki okuma boyunca net görülünce değişir; tek tük yanlış okuma sayacı silmez, azaltır.
  const g = classify(W), w = Math.min(.09, dt); for (const k in o.sc) if (k !== g) { o.sc[k] *= .45; if (o.sc[k] < .01) { delete o.sc[k]; delete o.rd[k]; } }
  o.sc[g] = Math.min(.8, (o.sc[g] || 0) + w); o.rd[g] = (o.rd[g] || 0) + 1; o.seenT = now; o.lat = Math.min(.09, (trk.lat || 0) / 1000);
  if (g !== o.gest && o.rd[g] > 1 && o.sc[g] >= (NEED[g] || .17)) o.sure = g || (o.sc[''] > .5 ? 'rest' : o.sure); else if (g === o.gest) o.sure = g;
}
// hangi parmak yeni açıldı
function ext(o, W) { const f = fingers(W); for (let i = 0; i < 5; i++) { const on = o.ext[i] ? f[i] > (i ? .35 : .25) : f[i] > (i ? .68 : .75); if (on && !o.ext[i] && st.t - o.popT[i] > .35 && o === h[0] && st.t - fistSeen < 3) jet(i); if (on !== !!o.ext[i]) o.popT[i] = st.t; o.ext[i] = on ? 1 : 0; } }
function jet(i) {
  if (st.form < .95 || st.two > .1 || st.hold < .9 || bmode || st.ball > .1) return; const a = i * 4, T = jv(4 + i * 4), B = jv(2 + i * 4), d = T.map((v, k) => v - B[k]), l = Math.hypot(...d) || 1;
  if (st.jt[a + 3] > 0 && st.jt[a + 3] < .5) return; st.jt.set([...T, .001], a); st.jd.set(d.map((v, k) => v / l + (k === 1 ? .12 : 0)), a); seqT = st.t; snd.pluck(i); done.add('jet');
}
// ---- jest değişimi
const TIP = { ball: 'Avucunu yukarı çevir, alev topu büyüsün. Hazır olunca elini savur', thumb: 'Başparmağını kaldır, uzaya çık', jet: 'Yumruktan parmaklarını tek tek aç', fist: 'Yumruğunu sık, ısınsın. Sonra birden aç', duo: 'İki avucunu aç, sonra birleştirip yavaşça ayır', pinch: 'Başparmağınla işaret parmağını birleştir', three: 'Üç parmağını kaldır, hortum çıksın', ice: 'Elinin sırtını çevir, buz tutsun', two: 'İki parmağını aç, şimşek çaksın', horns: 'İşaret ve serçe parmağını kaldır', point: 'Tek parmağınla havada çiz' }, done = new Set();
let shown = ''; const glog = [];
function show(g) { if (g === shown) return; shown = g; done.add(g); document.querySelectorAll('#gs button').forEach(b => { const on = b.dataset.g === g; b.classList.toggle('on', on); if (on) { const n = $('#gs'); n.scrollTo({ left: b.offsetLeft - n.clientWidth / 2 + b.clientWidth / 2, behavior: 'smooth' }); } }); }
function setGest(o, g) {
  if (g === o.gest) return; const p = o.gest; o.gest = g; if (live === 'cam' && o === h[0]) { glog.push(g + '@' + (performance.now() / 1000).toFixed(1)); if (glog.length > 14) glog.shift(); } if (p === 'fist') o.fistT = st.t; if (o !== h[0]) return; gest = g;
  if (g === 'point') { for (let i = 0; i < 64; i++) st.trail.set(st.J.subarray(24, 27), i * 3); tv.fill(0); }
  if (g === 'pinch' && st.form > .8) snd.suck(); if (g === 'thumb' && st.form > .8 && st.two < .1) snd.throwIt();
  if (p === 'pinch' && st.pw > .55) { st.pop = 1; st.pv = 1.6; snd.pop(); }
}
function burst(o, k) { drift = 1; driftT = 0; intentT = 0; gatherT = 0; driftG = 'open'; noteT = 1.1; st.kick = .45 + .65 * k; st.kc = o.C.slice(); st.hold = 0; slow = .16; st.hot = 1; st.flash = .25 + k * .35; st.pv = 2.2 + 3.2 * k; st.shk = .05 + .07 * k; h[0].charge = h[1].charge = 0; snd.boom(.5 + .5 * k); if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) {} }

// ---- şimşek
function bolt(a, b, amp, inten, wd) {
  const n = 14, pts = [], D = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), bow = [0, 1, 2].map(() => (Math.random() - .5) * amp * D * 2); for (let i = 0; i <= n; i++) { const t = i / n, w = Math.sin(t * Math.PI) * amp * D * .45; pts.push([0, 1, 2].map(k => a[k] + (b[k] - a[k]) * t + Math.sin(t * Math.PI) * bow[k] + (Math.random() - .5) * w)); }
  const A = st.arc; for (let i = 0; i < n; i++) { if (st.arcN + 6 > 1800) return; const p = pts[i], q = pts[i + 1]; let x = -(q[1] - p[1]), y = q[0] - p[0]; const l = Math.hypot(x, y) || 1; x *= wd / l; y *= wd / l; const v = [[p, -1], [p, 1], [q, 1], [p, -1], [q, 1], [q, -1]];
    for (const [r, s] of v) { const o = st.arcN++ * 4; A[o] = r[0] + x * s; A[o + 1] = r[1] + y * s; A[o + 2] = r[2]; A[o + 3] = inten + (s < 0 ? .01 : .99); } }
}
const jv = (i, s = 0) => { i = (i + s * 21) * 3; return [st.J[i], st.J[i + 1], st.J[i + 2]]; };
// kalan tek el 1 numaradaysa 0'a geçer
function swap() { h = [h[1], h[0]]; for (const A of [st.J, st.Q]) { const t = A.slice(0, 63); A.copyWithin(0, 63, 126); A.set(t, 63); } for (const A of [st.E, st.Eq]) { const t = A.slice(0, 3); A.copyWithin(0, 3, 6); A.set(t, 3); } [st.C, st.C2] = [st.C2, st.C]; [st.Cq, st.C2q] = [st.C2q, st.Cq]; [st.heat, st.heat2] = [st.heat2, st.heat]; gest = h[0].gest; }

let jhit = null;
// iki el. Gösterilen parmaklar arasında akış, açık avuçlarda sarmal zincir; avuçlar birleşince büyü halkaları doğar,
// eller ayrıldıkça halkalar aralarında gerilir, bırakınca patlar.
function twoHands(both, gap, us, dt, e) {
  jcd -= dt; if (!both) { if (jmode && st.jp > .3) release(); jmode = 0; }
  else if (!jmode) { jT = gap < 1.95 * us && jcd < 0 && st.two > .7 && st.hold === 1 ? jT + dt : 0; if (jT > .22) { jmode = 1; apartT = 0; st.jp = 0; snd.suck(); } }
  else { st.jp = Math.min(1, st.jp + dt / (gap < 2.4 * us ? 1.5 : 4)); apartT = gap > E.cam.viewW * .55 ? apartT + dt : 0; if (apartT > .18 && st.jp > .3) { release(); jmode = 0; } }
  st.join = e(st.join, jmode ? 1 : 0, 3.2); if (!jmode) { st.jp = e(st.jp, 0, 2); if (st.join < .004) st.join = 0; }
  if (!both) return;
  const A = h[0].ext, B = h[1].ext, cnt = x => x[1] + x[2] + x[3] + x[4], full = x => cnt(x) >= 3, none = x => cnt(x) + x[0] === 0; let key = 'dna';
  if (!(full(A) || full(B) || none(A) || none(B))) { const a = [0, 1, 2, 3, 4].filter(i => A[i]), b = [0, 1, 2, 3, 4].filter(i => B[i]); const lo = a.length === 1 && b.length === 1 ? [[a[0], b[0]]] : a.filter(i => b.includes(i)).filter((i, _, all) => all.length < 2 || i > 0 || (A[0] && B[0])).map(i => [i, i]); key = (lo.length ? lo : [[a[0], b[0]]]).map(x => x.join('-')).join(' '); }
  if (key !== st.fk) { fkT = key === fkey ? fkT + dt : 0; fkey = key; if (fkT > .16) st.fk = key; } else fkT = 0;
  const fin = st.fk && st.fk !== 'dna'; if (fin) { const P = st.fk.split(' '); st.fn = P.length; P.forEach((x, i) => { st.fa.set(jv(4 + 4 * +x[0]), i * 3); st.fb.set(jv(4 + 4 * +x[2], 1), i * 3); }); }
  st.dna = e(st.dna, fin ? 0 : 1, 4); if (!fin && st.dna > .998) { st.dna = 1; st.fn = 0; }
}
function release() { jhit = [(st.C[0] + st.C2[0]) / 2, (st.C[1] + st.C2[1]) / 2, .1, .7 + .6 * st.jp]; st.hot = 0; st.rel = 0; jcd = 1.6; jT = 0; st.flash = .22; st.pv = 3.2; st.shk = .07; slow = .3; noteT = .3; snd.boom(.7); snd.glass(); }

// Atış: top elin gittiği yöne, ekranın içinde kalan bir hedefe kavis çizerek uçar ve orada patlar. Uçuş hep gözle izlenecek kadar sürer.
let bAnc = [0, 0, 0], bA = [0, 0, 0], bM = [0, 0, 0], bZ = [0, 0, 0], bDur = .8;
function launch(v) {
  const vw = E.cam.viewW, vh = E.cam.viewH, a = st.bp.slice(); let z;
  // savurma: top yana ve yukarı giderken sahnenin derinine de uçar; el kenarda olsa bile önünde yol kalır
  if (v) { const l = Math.hypot(v[0], v[1]), ux = l > .8 ? v[0] / l : 0, uy = l > .8 ? v[1] / l : 1, cl = (x, m, n) => Math.max(m, Math.min(n, x)), dz = -3.4;
    z = [cl(a[0] + ux * vw * .75, -vw * .46, vw * .46), cl(a[1] + uy * vh * .42 + vh * .05, E.cam.floor + .5, vh * .36), a[2] + dz]; }
  else z = [a[0] * .25, a[1] + (vh * .16 - a[1]) * .7, 2.3];
  bA = a; bZ = z; bM = [0, 1, 2].map(k => (a[k] + z[k]) / 2 + (k === 1 ? .35 + vh * .05 : 0)); const D = Math.hypot(z[0] - a[0], z[1] - a[1], z[2] - a[2]); bDur = Math.max(.6, Math.min(.95, .4 + D * .11));
  bmode = 2; bT = 0; for (let i = 0; i < 64; i++) st.trail.set(a, i * 3); snd.throwIt(); st.pv = 1; st.shk = .03; if (navigator.vibrate) try { navigator.vibrate(35); } catch (x) {}
}

function step(rawDt) {
  slow += (1 - slow) * (1 - Math.exp(-rawDt * 1.7)); const dt = rawDt * slow, e = (a, b, r) => a + (b - a) * (1 - Math.exp(-rawDt * r)); st.t += dt; st.S = sizeS();
  // elin kaynağı: kamera, dokunma ya da açılıştaki gösteri
  let iceWant = false, poseNow = '';
  if (live === 'cam') {
    const nw = performance.now(); h.forEach(o => { o.here = handHere(o); }); if (h[0].here && h[1].here) { if (st.gap < 2.7 * st.S * .083) stick = nw + 1600; } else if (nw < stick && (h[0].here || h[1].here)) h[0].here = h[1].here = true;
    if (h[1].here && !h[0].here && performance.now() - h[0].seenT > 300) swap();
    const both = h[0].here && h[1].here;
    for (const o of h) { if (!o.here) { setGest(o, 'none'); o.sure = 'none'; o.sc = {}; o.rd = {}; continue; } let c = o.sure; if (both && c !== 'fist' && c !== 'none') c = 'open'; if (!both && st.t - seqT < 1.6 && (c === 'two' || c === 'three') && (o.sc[c] || 0) < (c === 'three' ? .75 : .42)) c = o.gest; if (bmode === 1 && c !== 'fist') c = 'open'; if (c !== o.gest) setGest(o, c); }
    iceT = !both && h[0].here && h[0].gest === 'open' && h[0].face > (st.ice > .4 ? .2 : .78) ? iceT + rawDt : 0; iceWant = iceT > .5;
    // avuç yukarı: avuç, kameraya baktığından çok yukarı bakıyor ve el yumruk değil
    const u = h[0]; upT = !both && u.here && u.gest !== 'fist' && u.up > (upT > .2 ? .30 : .52) && u.up > Math.abs(u.face) * (upT > .2 ? .45 : .8) ? upT + rawDt : 0;
  } else {
    let pose = tp.pose, here = true;
    if (live === 'demo') { demoT += rawDt; const c = demoT % 27; here = TEST || c < 25.4; pose = tp.force || (c < 5 ? 'open' : c < 7.4 ? 'fist' : c < 11 ? 'open' : c < 16.5 ? 'duo' : c < 20.5 ? 'ball' : c < 24.5 ? 'thumb' : 'open'); }
    poseNow = pose; const duo = pose === 'duo', tg = POSE[duo && tp.dp || pose]; upT = pose === 'ball' ? upT + rawDt : 0; for (let i = 0; i < 6; i++) cp[i] += (tg[i] - cp[i]) * (1 - Math.exp(-rawDt * 13));
    const vw = E.cam.viewW, vh = E.cam.viewH, dx = live === 'demo' ? Math.sin(st.t * .5) * vw * .05 : tp.x * vw, dy = live === 'demo' ? vh * .015 : Math.max(E.cam.floor + 1.1, tp.y * vh);
    const br = cp.map((v, i) => i < 5 ? v + Math.sin(st.t * 1.3 + i * .9) * .025 : v), P = buildPose(br), sp = Math.min(vw * .29, 1.75) * (live === 'demo' ? .86 + .14 * Math.sin(st.t * .9) : Math.max(.36, 1.12 - Math.abs(tp.x) * 2.6)), flip = pose === 'ice' ? 2.75 : 0; st.fl = e(st.fl || 0, flip, 5); st.rx = e(st.rx || 0, pose === 'ball' ? -1.12 : 0, 5); if (st.form > .9) { ext(h[0], P); h[1].ext = h[0].ext.slice(); }
    place(h[0].goal, P, duo ? -sp : dx, dy - (pose === 'ball' ? vh * .05 : 0), 0, st.rx - .08 + Math.sin(st.t * .7) * .07, .16 + st.fl + Math.sin(st.t * .43) * .24 * (duo ? .4 : 1) + (duo ? .35 : dx * .12), .10 - dx * .10 + Math.sin(st.t * .6) * .05 - (duo ? .28 : 0));
    place(h[1].goal, P.map(p => [-p[0], p[1], p[2]]), sp, dy + Math.sin(st.t * 1.1) * .05, 0, -.08 + Math.sin(st.t * .8) * .07, -.45 + Math.sin(st.t * .5) * .10, .20);
    h[0].here = here; h[1].here = here && duo; h.forEach(o => setGest(o, !o.here ? 'none' : pose === 'duo' || pose === 'ice' || pose === 'ball' ? 'open' : pose)); iceWant = pose === 'ice';
  }
  const both = h[0].here && h[1].here; if (both && st.two < .02 && h[0].form > .5) snd.rise(); st.two = e(st.two, both ? 1 : 0, both ? 2.4 : 3.6); if (!both && st.two < .004) st.two = 0;
  st.Q.set(st.J); st.Cq = st.C.slice(); st.C2q = st.C2.slice(); st.Eq.set(st.E);
  h.forEach((o, s) => {
    const lead = live === 'cam' && o.had ? Math.min(.085, (performance.now() - o.seenT) / 1000 + o.lat * .8) * .8 : 0, J = st.J.subarray(s * 63, s * 63 + 63), Q = st.Q.subarray(s * 63, s * 63 + 63), C = s ? st.C2 : st.C, k = o.form < .02 ? 1 : 1 - Math.exp(-rawDt * (live === 'cam' ? 30 : 12)); let mv = 0;
    if (o.here || live !== 'cam') for (let i = 0; i < 63; i++) { const d = (o.goal[i] + o.gv[i] * lead - J[i]) * k; J[i] += d; if (i >= 27 && i < 30) mv += d * d; }
    if (o.form < .02) Q.set(J); if (!s) st.speed += (Math.sqrt(mv) / Math.max(rawDt, .004) - st.speed) * .25;
    const c0 = C.slice(); for (let a = 0; a < 3; a++) { C[a] = (J[a] + J[15 + a] + J[27 + a] + J[39 + a] + J[51 + a]) / 5; o.vel[a] += ((C[a] - c0[a]) / Math.max(rawDt, .004) - o.vel[a]) * .4; } o.C = C.slice(); if (o.form < .02) { if (s) st.C2q = C.slice(); else st.Cq = C.slice(); o.vel.fill(0); }
    let ax = [0, 1, 2].map(a => J[27 + a] - J[a]); const al = Math.hypot(...ax) || 1; ax = ax.map(v => v / al); if (!s) for (let a = 0; a < 3; a++) st.axis[a] += ((a === 1 ? .55 : 0) + ax[a] * .6 - st.axis[a]) * (1 - Math.exp(-rawDt * 5));
    const dn = Math.max(.35, ax[1]), L = Math.max(.6, Math.min(2.5, (J[1] - E.cam.floor + .1) / dn)); st.E.set([J[0] - ax[0] * L, Math.max(E.cam.floor - .1, J[1] - ax[1] * L), J[2] - ax[2] * L * .6], s * 3); if (o.form < .02) st.Eq.set(st.E.subarray(s * 3, s * 3 + 3), s * 3);
    const f0 = o.form; o.form = Math.max(0, Math.min(1, o.form + (o.here ? rawDt / 1.25 : -rawDt / 1.0))); if (!s && f0 < .05 && o.form >= .05 && o.here) snd.rise();
    // yumruk ısınır; açılınca patlar
    o.ch = o.gest === 'fist' && o.here && o.form > .8 && !drift && !jmode; o.charge = Math.max(0, Math.min(1, o.charge + (o.ch ? rawDt / 1.7 : -rawDt * .55)));
    if (o.gest === 'open' && st.t - o.fistT < .45 && o.charge > .28 && !bmode && !jmode) burst(o, o.charge);
  });
  st.form = h[0].form; st.form2 = h[1].form; const charge = Math.max(h[0].charge, h[1].charge), charging = h[0].ch || h[1].ch, one = 1 - st.two, G = both || bmode ? 'open' : gest; if (gest === 'fist') fistSeen = st.t;
  // patlamadan sonra parçacıklar uzayda süzülür. Yeni bir hareketten emin olununca 1,02 saniyede, akarak toplanır.
  if (drift) { driftT += rawDt; st.hold = 0; if (driftT > .8 && (gest === 'rest' || gest === 'none')) driftG = ''; const w = upT > .1 || h.find(o => o.here && o.gest !== driftG && o.gest !== 'none' && o.gest !== 'rest'); intentT = w ? intentT + rawDt : 0; if (driftT > 1.5 && (intentT > .28 || driftT > 7)) { drift = 0; gatherT = 0; snd.rise(); }
    noteT -= rawDt; if (noteT < 0) { noteT = .42 + Math.random() * .7; snd.star(); } }
  else if (gatherT < 1.02) { gatherT += rawDt; const x = Math.min(1, gatherT / 1.02); st.hold = x * x * (3 - 2 * x); } else st.hold = 1;
  st.drift = e(st.drift, drift ? 1 : 0, drift ? 2.2 : 5);
  const hq = o => o.charge > .02 ? (o.ch ? .25 : 0) + o.charge * .85 : 0; st.heat = e(st.heat, hq(h[0]), 6); st.heat2 = e(st.heat2, hq(h[1]), 6);
  const gap = st.gap = Math.hypot(st.C2[0] - st.C[0], st.C2[1] - st.C[1], st.C2[2] - st.C[2]), us = st.S * .083;
  twoHands(both, gap, us, rawDt, e);
  st.warm = e(st.warm, Math.max(charge, st.hot ? st.flash * 1.1 : 0, st.ball * .62 * Math.min(1, st.br * 3)), st.flash > .2 ? 9 : 2.0); st.flash *= Math.exp(-rawDt * 2.4);
  st.ice = e(st.ice, iceWant && st.form > .8 ? 1 - charge : 0, iceWant ? 2.6 : 3.4); if (iceWant && !st.iceOn && st.form > .8) snd.glass(); st.iceOn = iceWant;
  st.pw = e(st.pw, G === 'pinch' && one > .9 ? 1 : 0, G === 'pinch' ? 3 : 7); st.tor = e(st.tor, G === 'three' && one > .9 ? 1 : 0, G === 'three' ? 1.8 : 3); if (st.tor < .003) st.tor = 0; if (st.pw < .003) st.pw = 0;
  st.tight = e(st.tight, h[0].ch ? 1 - .34 * h[0].charge : G === 'horns' ? 1.15 : 1, 4); st.field = e(st.field, G === 'horns' ? 1 : 0, G === 'horns' ? 1.5 : 4); st.trailW = e(st.trailW, G === 'point' ? 1 : 0, 4);
  st.spin += dt * (1.15 - st.ma * .35 + charge * 3.4 + st.field + st.tor * 1.3 + st.join * st.jp * .7 + st.ma * st.rv * .5 + Math.min(st.speed, 6) * .16);
  st.pv = (st.pv || 0) * Math.exp(-dt * 2.2); st.push += st.pv * dt; st.push *= Math.exp(-dt * .9); st.shk = (st.shk || 0) * Math.exp(-rawDt * 3.4); st.shake = st.shk + charge * charge * .010; st.ab = .0012 + st.shk * .10;
  const t4 = jv(4), t8 = jv(8); st.pp = t4.map((v, i) => (v + t8[i]) / 2);
  // açık elin çevresinde büyü halkaları; bileği çevirmek hızlandırır
  for (let i = 0; i < 5; i++) { const a = i * 4; if (st.jt[a + 3] > 0) { const T = jv(4 + i * 4); for (let k = 0; k < 3; k++) st.jt[a + k] += (T[k] - st.jt[a + k]) * .5; st.jt[a + 3] += dt / 1.05; if (st.jt[a + 3] >= 1) st.jt[a + 3] = 0; } }
  const r5 = Math.atan2(st.J[52] - st.J[16], st.J[51] - st.J[15]); let dr = r5 - roll; if (dr > Math.PI) dr -= 6.2832; if (dr < -Math.PI) dr += 6.2832; roll = r5; const rv = Math.min(8, Math.abs(dr) / Math.max(rawDt, .004)); st.rv = e(st.rv || 0, rv, rv > (st.rv || 0) ? 10 : 1.6);
  const av = (a, b) => [0, 1, 2].map(k => st.J[b * 3 + k] - st.J[a * 3 + k]), p5 = av(0, 5), p17 = av(0, 17); let pn = [p5[1] * p17[2] - p5[2] * p17[1], p5[2] * p17[0] - p5[0] * p17[2], p5[0] * p17[1] - p5[1] * p17[0]]; const pl = (Math.hypot(...pn) || 1) * (pn[2] < 0 ? -1 : 1); for (let k = 0; k < 3; k++) st.pn[k] += (pn[k] / pl - st.pn[k]) * (1 - Math.exp(-rawDt * 6));
  st.ma = e(st.ma, G === 'open' && !both && !bmode ? 1 : 0, 3.2); if (st.ma < .003) st.ma = 0;
  const wp = G === 'thumb' && !both && st.form > .9 && !drift; st.warp = e(st.warp, wp ? 1 : 0, wp ? 1.7 : 2.6); if (st.warp < .003) st.warp = 0; st.shake += st.warp * .004;
  // alev topu: avuç yukarı bakınca büyür, el savrulunca fırlar, çarptığı yerde patlar
  st.bq = st.bp.slice(); bcd -= rawDt; st.hit = jhit || [0, 0, 0, 0]; jhit = null; st.rel = e(st.rel, 1, st.hot ? 1.5 : .8); const v0 = h[0].vel, v0l = Math.hypot(...v0);
  if (bmode < 2) {
    const s = st.S * .083, on = upT > (live === 'cam' ? .32 : .3) && !drift && bcd < 0 && st.form > .95 && !both;
    if (on && !bmode) { bmode = 1; vmax = 0; bReady = 0; st.ball = Math.max(st.ball, .01); done.add('ball'); st.br = .06; snd.rise(); if (live === 'cam' && bTip < 3) msg('Alev topu büyüyor…', 1600); }
    if (bmode) {
      bLost = on ? 0 : bLost + rawDt; if (st.ball < .05) bAnc = st.C.slice(); bAnc = bAnc.map((x, k) => e(x, st.C[k], 3)); const far = Math.hypot(...st.C.map((x, k) => x - bAnc[k])), tgt = [st.C[0], st.C[1] + .50 * s + st.br * .7, st.C[2]]; st.bp = st.ball < .05 ? tgt : st.bp.map((x, k) => x + (tgt[k] - x) * (1 - Math.exp(-rawDt * 24))); if (st.ball < .05) st.bq = st.bp.slice();
      st.br = e(st.br, (bReady ? .46 + .03 * Math.sin(st.t * 7) : .40) * s, bReady ? 6 : 1.9); vmax = Math.max(vmax * .97, v0l);
      if (!bReady && st.ball > .8 && st.br > .29 * s) { bReady = 1; st.flash = .3; st.pv = .7; snd.glass(); if (navigator.vibrate) try { navigator.vibrate(25); } catch (x) {} if (bTip++ < 3) msg(live === 'cam' ? 'Hazır! Elini savur ya da avucunu ekrana it' : 'Hazır! Parmağını hızla savur', 2600); }
      // iki atış yolu: eli savurmak ya da avucu kameraya doğru itmek
      const swing = v0l > 3.0 && far > .32 * s && (v0l > 5 || v0l < vmax * .97), palm = live === 'cam' && h[0].here && h[0].gest !== 'fist' && h[0].face < -.6 && h[0].up < .34 && bLost > .04;
      if (bReady && (swing || palm)) launch(swing ? v0 : null);
      else if (h[0].gest === 'fist' || both || !h[0].here && bLost > .3 || bLost > .6) { bmode = 0; bReady = 0; }
    }
    if (bmode < 2) { st.ball = e(st.ball, bmode ? 1 : 0, bmode ? 4.5 : 3); if (!bmode && st.ball < .01) st.ball = 0; st.fly = 0; }
  }
  if (bmode === 2) { bT += rawDt; st.fly = Math.min(1, st.fly + rawDt * 9); const k = Math.min(1, bT / bDur), m = 1 - k; st.bp = [0, 1, 2].map(a => m * m * bA[a] + 2 * m * k * bM[a] + k * k * bZ[a]);
    if (k >= 1) { const b = st.bp; st.hit = [b[0], b[1], b[2], 1]; st.hot = 1; st.rel = 0; st.ball = 0; st.fly = 0; bmode = 0; bReady = 0; bcd = 1.1; upT = 0; st.flash = .5; st.pv = 3.4; st.shk = .10; slow = .30; snd.boom(.85); if (navigator.vibrate) try { navigator.vibrate(50); } catch (x) {} } }
  // savurma: el hızla geçince parçacıklar o yöne dalga gibi savrulur
  gustT -= rawDt; const v = h[0].vel, vl = Math.hypot(...v); if (vl > 7.5 && gustT < 0 && st.form > .95 && st.hold === 1 && st.pw < .2 && !bmode && st.warp < .1 && st.ball < .05) { const k = Math.min(vl, 14) * .85 / vl; st.gust = v.map(x => x * k); gustT = .8; done.add('gust'); st.pv = Math.max(st.pv, .8); }
  // çizgi: her örnek parmaktan kopar, kendi hızıyla ve hava akımıyla süzülür. El dursa da akış durmaz.
  if (bmode === 2) { trA += dt / .016; const n = Math.min(3, trA | 0); trA -= trA | 0; for (let q = 0; q < n; q++) { st.trail.copyWithin(3, 0, 189); } st.trail.set(st.bp, 0); st.tf = Math.max(.01, trA); }
  else { const DE = .036, vt = [0, 1, 2].map(a => (t8[a] - (st.t8 || t8)[a]) / Math.max(dt, .004)); trA += dt / DE;
    while (trA >= 1) { trA -= 1; st.trail.copyWithin(3, 0, 189); tv.copyWithin(3, 0, 189); st.trail.set(t8, 3); tv.set(vt.map((x, a) => Math.max(-3, Math.min(3, x * .16)) + (a === 1 ? .42 : 0)), 3); }
    st.trail.set(t8, 0); st.tf = Math.max(.01, trA);
    if (st.trailW > .01) for (let i = 1; i < 64; i++) { const o = i * 3, x = st.trail[o], y = st.trail[o + 1], z = st.trail[o + 2], g = Math.min(1, i / 14) * .55; tv[o] += ((Math.sin(y * 1.7 + st.t * .9) + Math.cos(z * 1.3 + y * .8)) * g - tv[o]) * dt * 1.3; tv[o + 1] += ((Math.sin(x * 1.5 - st.t * .7) * .7 + .55) * g - tv[o + 1]) * dt * 1.1; tv[o + 2] += (Math.sin(x * 1.2 + y * 1.4 + st.t * .6) * g * .7 - tv[o + 2]) * dt * 1.3; for (let a = 0; a < 3; a++) st.trail[o + a] += tv[o + a] * dt; } }
  st.t8 = t8;
  // şimşekler
  const rn = n => Math.random() * n | 0; arcT -= rawDt; if (arcT <= 0) { arcT = .045; st.arcN = 0; if (h[0].here && st.form > .95 && st.hold > .8) {
    if (both) { if (st.join > .5 && st.jp > .5) { for (let i = 0; i < 2; i++) bolt(jv(4 + 4 * rn(5)), st.C.map((c, k) => (c + st.C2[k]) / 2 + (Math.random() - .5) * .5), .25, 4 + st.jp * 5 | 0, .007); if (Math.random() < .12) snd.zap(); } }
    else if (G === 'two') { bolt(jv(8), jv(12), .30, 14, .013); bolt(jv(8), jv(12), .75, 8, .008); bolt(jv(7), jv(11), .6, 5, .006); bolt(jv(8), jv(5), .22, 6, .006); bolt(jv(12), jv(9), .22, 6, .006); bolt(jv(6), jv(4), .4, 4, .005); if (Math.random() < .4) snd.zap(); }
    else if (G === 'horns') { bolt(jv(8), jv(20), .5, 8, .011); if (Math.random() < .12) snd.zap(); }
    else if (G === 'pinch' && st.pw > .7) { for (let i = 0; i < 2; i++) { const a = Math.random() * 6.28; bolt(st.pp, [st.pp[0] + Math.cos(a) * .4, st.pp[1] + Math.sin(a) * .25, st.pp[2] + .1], .5, 6, .006); } }
    else if (h[0].charge > .75) { bolt(jv(rn(21)), st.C.map(c => c + (Math.random() - .5) * 2.2), .4, 7, .010); } } }
  show(!h[0].here ? 'none' : both ? 'duo' : bmode || (live !== 'cam' && poseNow === 'ball') ? 'ball' : G === 'rest' ? 'none' : iceWant && G === 'open' ? 'ice' : G);
  // yeni oyuncuya arada bir denemediği hareketi söyler
  if (live === 'cam' && h[0].here && !TEST) { soloT += rawDt; if (soloT > 13 && charge < .1 && !drift && !bmode) { soloT = 0; const n = Object.keys(TIP).find(k => !done.has(k)); if (n) { msg(TIP[n], 4500); done.add(n); } } }
  E.sim(st, Math.max(.001, Math.min(dt, .034))); st.kick = 0; st.pop = 0; st.gust = [0, 0, 0]; snd.tick(charging ? charge : charge * .5, Math.max(both ? st.two * (.8 + st.join * st.jp * .8) : 0, st.drift), Math.max(st.tor, st.warp), st.ball);
}

// ---- kare hızı ve kalite
const fr = []; let lastT = 0, fps = 0, settle = 1, tries = [], locked = TEST, bad = 0, jank = 0, worst = 0, cpu = 0, sd = 16.7, base = 0;
function govern(d) {
  fr.push(d); if (fr.length < 90) return; const s = fr.slice().sort((a, b) => a - b), md = s[45], late = s.filter(x => x > md * 1.7).length / 90; fr.length = 0; fps = 1000 / md; if (settle-- > 0) { worst = 0; return; }
  jank += (late * 100 - jank) * .3; worst = Math.max(worst * .8, s[89]); if (locked) return; if (!base) base = md;
  // ya sürekli yavaş ya da üst üste iki ölçümde sık takılıyor
  bad = md > 20.5 ? bad + 2 : late > .07 ? bad + 1 : 0; if (bad < 2 || lv >= LAD.length - 1) return; bad = 0;
  tries.push([lv, md, late]); const f = tries[0]; if (tries.length >= 4 && md > f[1] * .93 && late > f[2] * .7) { lv = f[0]; locked = true; } else lv++;
  const p = E.scale; if (Math.abs(p - resOf(lv)) > .01) E.setScale(resOf(lv)); E.setCount(E.max * LAD[lv][1]); settle = 1; try { localStorage.setItem('trz-lv', locked ? 0 : lv); } catch (e) {}
}
// Telefon ısınıp el okumayı yavaşlatırsa çizim bir basamak hafifler. Okuma hızlanmazsa eski kaliteye döner ve bir daha denemez.
let hs = 0, hTry = null, hOff = false, hN = 0;
function setLv(l) { lv = l; const p = E.scale; if (Math.abs(p - resOf(lv)) > .01) E.setScale(resOf(lv)); E.setCount(E.max * LAD[lv][1]); settle = 1; }
function easeHand() {
  if (hOff || TEST || live !== 'cam' || st.two > .1 || !h[0].here) return; hs = trk.ms > 38 ? hs + 1 : 0;
  if (hTry) { if (++hN < 7) return; if (trk.ms > hTry.ms * .85) { setLv(hTry.lv); hOff = true; } hTry = null; hs = 0; return; }
  if (hs >= 5 && lv < 4) { hTry = { ms: trk.ms, lv }; hN = 0; setLv(Math.min(LAD.length - 1, lv + 2)); }
}
setInterval(easeHand, 1000);
function loop(t) {
  requestAnimationFrame(loop); if (document.hidden) { lastT = t; return; } const d = Math.min(100, t - lastT || 16); lastT = t;
  sd = d < sd * 1.5 && d > sd * .5 ? sd + (d - sd) * .12 : d; const c0 = performance.now(); // küçük zamanlama titremeleri harekete yansımasın
  try { step(Math.min(sd / 1000, .034)); E.render(st); if ((loop.n = (loop.n || 0) + 1) % 8 === 0) mini(); } catch (e) { if (!loop.e) { loop.e = String(e.message || e); console.error(e); } }
  if (d < sd * .5 || d >= sd * 1.5) sd = 16.7; cpu += (performance.now() - c0 - cpu) * .05; govern(d);
}

// ---- arayüz
const mc = $('#mini'), mx = mc.getContext('2d'), BN = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 10, 11, 12], [9, 13, 14, 15, 16], [13, 17, 18, 19, 20], [0, 17]];
function mini() { if (live !== 'cam') return; const w = mc.width, hh = mc.height, L = h.filter(o => o.raw && handHere(o)), ok = L.length; mx.clearRect(0, 0, w, hh); $('#miniT').textContent = !trk.isReady() ? 'hazırlanıyor' : ok ? (ok > 1 ? 'iki el' : 'el görülüyor') : 'elini göster'; $('#miniB').classList.toggle('ok', !!ok); if (!ok) return;
  mx.lineWidth = 3; mx.lineCap = mx.lineJoin = 'round'; mx.strokeStyle = 'rgba(255,255,255,.85)'; const a = trk.aspect(), k = Math.min(w / a, hh), ox = (w - k * a) / 2, oy = (hh - k) / 2; for (const { raw } of L) for (const b of BN) { mx.beginPath(); b.forEach((i, n) => { const x = ox + (1 - raw[i].x) * k * a, y = oy + raw[i].y * k; n ? mx.lineTo(x, y) : mx.moveTo(x, y); }); mx.stroke(); } }
function status() { const s = trk.state; if (live !== 'cam') return; if (s === 'hata') msg('El okuma açılamadı. Dokunarak oynayabilirsin. (' + trk.err.slice(0, 60) + ')', 8000); else if (s === 'hazır') msg('Elini kameraya göster', 3500); else msg('El okuma hazırlanıyor…'); }
async function goCam() {
  snd.start(); msg('Kamera açılıyor…');
  try { const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } } }); video.srcObject = s; await video.play(); }
  catch (e) { msg(e && e.name === 'NotAllowedError' ? 'Kamera izni verilmedi. Tarayıcı ayarından izin ver ya da dokunarak oyna.' : 'Kamera açılamadı (' + (e && e.name || e) + '). Dokunarak oynayabilirsin.', 7000); return; }
  enter('cam'); trk.start(); status();
}
function enter(m) { live = m; document.body.classList.add('play'); document.body.classList.toggle('cam', m === 'cam'); soloT = 0; if (m === 'cam') { h.forEach(o => { setGest(o, 'none'); o.seenT = -1e9; o.had = false; o.here = false; }); } else { h[0].here = h[1].here = false; tp.pose = 'open'; msg('Basılı tut: ısın. Bırak: patlat. Sürükle: taşı.', 5000); } }
$('#goCam').onclick = goCam; $('#goTouch').onclick = () => { snd.start(); enter('touch'); };
$('#bSnd').onclick = () => { $('#bSnd').classList.toggle('off', !snd.toggle()); };
$('#bBack').onclick = () => { trk.stop(); if (video.srcObject) { video.srcObject.getTracks().forEach(t => t.stop()); video.srcObject = null; } live = 'demo'; demoT = 0; tp.x = 0; document.body.classList.remove('play', 'cam'); msg(''); };
document.querySelectorAll('#gs button').forEach(b => b.onclick = () => { if (live === 'touch') tp.pose = b.dataset.g; else msg(b.dataset.h, 3200); });
const cvs = $('#gl'); let pd = null;
cvs.addEventListener('pointerdown', e => { if (live !== 'touch') return; pd = { x: e.clientX, y: e.clientY, m: 0, back: tp.pose === 'fist' ? 'open' : tp.pose }; pd.t = setTimeout(() => { if (pd && pd.m < 14) { pd.f = 1; tp.pose = 'fist'; } }, 160); });
addEventListener('pointermove', e => { if (!pd) return; pd.m += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0); tp.x = Math.max(-.32, Math.min(.32, (e.clientX / innerWidth - .5))); tp.y = Math.max(-.2, Math.min(.27, (.5 - e.clientY / innerHeight) * .7)); });
const up = () => { if (!pd) return; clearTimeout(pd.t); if (pd.f) tp.pose = pd.back; pd = null; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
const diag = () => `TAARRUZ ${VER} · ${new Date().toLocaleString('tr-TR')}\n${navigator.userAgent}\nekran ${innerWidth}×${innerHeight} · oran ${dpr} · ${E.info()}\n${fps.toFixed(0)} fps · ${E.count} parçacık · basamak ${lv}${locked ? ' sabit' : ''} · takılma %${jank.toFixed(1)} · en uzun kare ${worst.toFixed(0)} ms · işlemci ${cpu.toFixed(1)} ms\nel: ${trk.state} · ${trk.mode} · ${trk.rate.toFixed(0)}/sn · ${trk.ms.toFixed(0)} ms · kopma ${trk.gaps || 0} · kare alma ${trk.grab.toFixed(1)} ms · ${trk.found}/${trk.reads} bulundu · iki el ${trk.two || 0} · video ${video.videoWidth}×${video.videoHeight}\navuç yukarı ${h[0].up.toFixed(2)} · yüz ${h[0].face.toFixed(2)} · son: ${glog.join(' ')}\nses ${snd.state} · hata: ${trk.err || loop.e || 'yok'}`;
// tanı raporu yanlışlıkla kopyalanmasın: kutuya bir saniye basılı tutmak gerekir
$('#miniB').addEventListener('pointerdown', () => { $('#miniB').dataset.t = performance.now(); }); $('#miniB').addEventListener('click', async () => { if (performance.now() - +$('#miniB').dataset.t < 700) return; const d = diag(); try { await navigator.clipboard.writeText(d); msg('Tanı raporu kopyalandı', 2500); } catch (e) { msg(d, 15000); } });
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { E.resize(); settle = 1; }, 150); });
document.addEventListener('visibilitychange', () => { snd.suspend(document.hidden); if (!document.hidden && live === 'cam') video.play().catch(() => {}); });
document.addEventListener('gesturestart', e => e.preventDefault());
let lock; document.addEventListener('pointerup', async () => { try { if (!lock && navigator.wakeLock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => lock = null); } } catch (e) {} });
if ('serviceWorker' in navigator && !TEST) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
window.__t = { launch, st, E, trk, snd, tp, diag, step, POSE, burst, get gest() { return gest; }, get charge() { return Math.max(h[0].charge, h[1].charge); }, get h() { return h; }, get live() { return live; }, set live(v) { live = v; }, frame(n, dt = 1 / 60) { for (let i = 0; i < n; i++) step(dt); E.render(st); E.gl.finish(); } };
if (!TEST) { requestAnimationFrame(loop); setTimeout(() => trk.boot(), 1200); }
document.body.classList.add('ready');
