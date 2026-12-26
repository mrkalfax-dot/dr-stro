import { createEngine } from './engine.js?v=118';
import { SHAPES, byKey, drawHand } from './ui.js?v=118';
import { createTracker, buildPose, POSE, classify, palmDir, fingers, Euro } from './hand.js?v=118';
import { createSound } from './sound.js?v=118';
const VER = 'v118', $ = s => document.querySelector(s), qs = new URLSearchParams(location.search), TEST = qs.has('test');
const mobile = /iPhone|iPad|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && Math.min(innerWidth, innerHeight) < 900);
const dpr = window.devicePixelRatio || 1, msg = (t, ms = 0) => { const m = $('#msg'); m.textContent = t; m.classList.toggle('on', !!t); clearTimeout(msg.t); if (ms) msg.t = setTimeout(() => m.classList.remove('on'), ms); };

// ---- kalite: cihaz yetişmiyorsa sessizce bir basamak iner ve onu hatırlar
const LAD = [[1.5, 1], [1.5, .82], [1.25, .82], [1.25, .66], [1.0, .66], [.85, .5], [.7, .38]];
let lv = 0; try { lv = Math.max(0, Math.min(LAD.length - 1, parseInt(localStorage.getItem('trz-lv2'), 10) || 0)); } catch (e) {}
const resOf = l => Math.min(dpr, 2) * LAD[l][0] / 1.5 * (dpr < 1.5 ? 1 : .75);
// adresteki deneme ayarları bozuk yazılsa da oyun açılır
const num = (k, lo, hi, d) => { const v = parseFloat(qs.get(k)); return v >= lo && v <= hi ? v : d; };
let E; try { E = createEngine($('#gl'), { count: Math.round(num('n', 500, 400000, mobile ? 54000 : 100000)), size: mobile ? .0166 : .0142, scale: num('s', .02, 4, resOf(lv)), keep: TEST }); if (lv && !TEST) E.setCount(E.max * LAD[lv][1]); }
catch (e) { console.error(e); $('#go').hidden = true; msg('Bu cihaz 3B çizimi açamadı: ' + String(e.message || e).slice(0, 90)); throw e; }
const snd = createSound(), store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }, video = $('#cam');

// ---- durum
const st = { J: new Float32Array(126), Q: new Float32Array(126), E: new Float32Array(6), Eq: new Float32Array(6), C: [0, 0, 0], Cq: [0, 0, 0], C2: [0, 0, 0], C2q: [0, 0, 0], axis: [0, 1, 0], trail: new Float32Array(192), tf: 0, bp: [0, 0, 0], bq: [0, 0, 0], ball: 0, pr: [0, 0, 0], br: .1, rel: 1, rv: 0, gap: 9, fk: 'dna', ma: 0, warp: 0, drift: 0, dna: 1, join: 0, jp: 0, hot: 0, pn: [0, 0, 1], fa: new Float32Array(15), fb: new Float32Array(15), fn: 0, hit: [0, 0, 0, 0], jt: new Float32Array(20), jd: new Float32Array(20), S: 11, t: 0, form: 0, form2: 0, two: 0, heat: 0, heat2: 0, kick: 0, kc: [0, 0, 0], hold: 1, field: 0, trailW: 0, pw: 0, pp: [0, 0, 0], tor: 0, ice: 0, pop: 0, gust: [0, 0, 0], spin: 0, speed: 0, tight: 1, warm: 0, flash: 0, push: 0, shake: 0, ab: 0, fc: [0, 0, 0], gal: 0, inf: 0, mor: 0, sea: 0, sdir: 1, sw: 1, fire: 0, rage: 0, rph: 0, m4: [0, 0, 0, 0], sec: [0, 0], mus: [0, 0, 0], sp: new Float32Array(16) };
// her el için ayrı kayıt; tek el varken o el hep 0 numaradadır
const newHand = () => ({ goal: new Float32Array(63), gv: new Float32Array(63), fl: Array.from({ length: 66 }, (_, i) => new Euro(i < 63 ? 2.2 : 1.8, i < 63 ? 9 : 2.2)), lastR: 0, seenT: -1e9, had: false, ix: 0, iy: 0, raw: null, face: 0, up: 0, ext: [0, 0, 0, 0, 0], popT: [0, 0, 0, 0, 0], gest: 'none', sc: {}, rd: {}, sure: 'none', unT: 0, lat: 0, step: .033, charge: 0, full: false, fistT: -9, pin: false, form: 0, C: [0, 0, 0], vel: [0, 0, 0], here: false });
let h = [newHand(), newHand()], ansT = -1e9; // el ancak model 'yok' dediğinde yok sayılır; okumanın gecikmesi eli düşürmez
const handHere = o => { const n = performance.now(); return o.had ? n - ansT < 1500 : n - o.seenT < 300; };
let live = 'demo', gest = 'none', slow = 1, demoT = 0, iceT = 0, gustT = 0, seqT = -9, fistSeen = -9, drift = 0, driftT = 0, intentT = 0, gatherT = 9, driftG = '', jmode = 0, jcd = 0, stick = 0, fkey = '', fkT = 0, trA = 0, upT = 0, bmode = 0, bLost = 0, bReady = 0, calm = 0, bvel = [0, 0, 0], roll = 0;
const tv = new Float32Array(192), cp = [0, .05, .05, .05, .05, 0], tp = { x: 0, y: .05, pose: 'open' };
const pc = J => [0, 1, 2].map(k => (J[0][k] + J[5][k] + J[9][k] + J[13][k] + J[17][k]) / 5);
function sizeS() { return Math.min(E.cam.viewH * 2.15, E.cam.viewW * 3.15) * (1 - .27 * st.two); }
function place(goal, J, cx, cy, cz, rx = 0, ry = 0, rz = 0) {
  const o = pc(J), S = st.S, a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz);
  for (let i = 0; i < 21; i++) { let x = J[i][0] - o[0], y = J[i][1] - o[1], z = J[i][2] - o[2], t; t = y * a - z * b; z = y * b + z * a; y = t; t = x * c + z * d; z = -x * d + z * c; x = t; t = x * e - y * f; y = x * f + y * e; x = t;
    goal[i * 3] = cx + x * S; goal[i * 3 + 1] = cy + y * S; goal[i * 3 + 2] = cz + z * S; }
}
// ---- kameradan gelen eller
const NEED = { open: .10, fist: .13, point: .12, thumb: .26, pinch: .15, two: .17, three: .20, horns: .20, four: .20, shaka: .22, '': .5 };
const PALM = [0, 5, 9, 13, 17];
let n2 = 0, pairT = 0; const trk = createTracker(video, (d, now) => {
  if (!d) { status(); return; }
  ansT = now; let L = d.hands.map(x => { let ix = 0, iy = 0; for (const k of PALM) { ix += x.lm[k].x / 5; iy += x.lm[k].y / 5; } return { ...x, ix, iy }; });
  const paired = now - h[0].seenT < 700 && now - h[1].seenT < 700;
  if (L.length > 1) { const z = x => Math.hypot(x.lm[0].x - x.lm[9].x, x.lm[0].y - x.lm[9].y); // aynı el iki kez bulunmuşsa tek sayılır; ikinci el ancak dört okuma üst üste görülünce kabul edilir
    if (Math.hypot(L[0].ix - L[1].ix, L[0].iy - L[1].iy) < Math.max(.09, (paired ? .3 : .6) * Math.max(z(L[0]), z(L[1])))) L = [L[0]]; }
  n2 = L.length > 1 ? n2 + 1 : 0; if (L.length > 1 && !paired && n2 < 4) { const c = now - h[0].seenT < 700 ? h[0] : null; L = [c && Math.hypot(L[1].ix - c.ix, L[1].iy - c.iy) < Math.hypot(L[0].ix - c.ix, L[0].iy - c.iy) ? L[1] : L[0]]; }
  const dist = (a, o) => Math.hypot(a.ix - o.ix, a.iy - o.iy), alive = o => now - o.seenT < 700, to = [null, null];
  if (L.length === 1) to[alive(h[0]) && alive(h[1]) ? (dist(L[0], h[0]) <= dist(L[0], h[1]) ? 0 : 1) : alive(h[1]) && !alive(h[0]) ? 1 : 0] = L[0];
  else if (L.length === 2) { const k = alive(h[0]) ? (dist(L[0], h[0]) <= dist(L[1], h[0]) ? 0 : 1) : alive(h[1]) ? (dist(L[0], h[1]) <= dist(L[1], h[1]) ? 1 : 0) : (L[0].ix > L[1].ix ? 0 : 1); to[0] = L[k]; to[1] = L[1 - k]; }
  if (!(to[0] && to[1] && h[0].had && h[1].had)) pairT = now; to.forEach((x, i) => { h[i].had = !!x; if (x) feed(h[i], x, now); });
});
function feed(o, d, now) {
  if (!d.wl.every(p => Number.isFinite(p.x + p.y + p.z)) || !d.lm.every(p => Number.isFinite(p.x + p.y))) return; // bozuk okuma eli kalıcı bozmasın
  const cap = now - (trk.lat || 0), raw = cap - o.lastR, dt = Math.min(.2, Math.max(.008, raw / 1000)), fl = o.fl; if (raw > 500) fl.forEach(f => f.reset()); o.lastR = cap; /* zaman, karenin çekildiği andır */ o.raw = d.lm; o.ix = d.ix; o.iy = d.iy;
  const W = d.wl.map((p, i) => [-fl[i * 3].f(p.x, dt), -fl[i * 3 + 1].f(p.y, dt), -fl[i * 3 + 2].f(p.z, dt)]);
  const pd = palmDir(d.wl.map(p => [p.x, p.y, p.z]), d.side), ka = Math.min(1, dt * 7); o.face += (pd[2] - o.face) * ka; o.up += (-pd[1] - o.up) * ka;
  const L = d.lm, asp = trk.aspect(), D = (a, b) => Math.hypot((L[a].x - L[b].x) * asp, L[a].y - L[b].y), ap = Math.max(D(0, 9), D(5, 17) * 1.35); o.ap = ap; o.edge = L.filter(p => p.x < .01 || p.x > .99 || p.y < .01 || p.y > .99).length;
  const vw = E.cam.viewW, vh = E.cam.viewH, X = fl[63].f((.5 - d.ix) * vw * 1.15, dt), Y = fl[64].f((.52 - d.iy) * vh * .62, dt), Z = fl[65].f(Math.max(-1.2, Math.min(1.3, (ap - .36) * 3.4)), dt), lim = vw * (.34 + .03 * st.two);
  const g0 = o.goal.slice(); place(o.goal, W, Math.max(-lim, Math.min(lim, X)), Math.max(E.cam.floor + 1.0, Math.min(vh * .27, Y + .1)), Z * (1 - .5 * st.two));
  if (raw < 350) { const a = 1 - Math.exp(-dt / .045); for (let i = 0; i < 63; i++) { const v = (o.goal[i] - g0[i]) / dt; o.gv[i] += (Math.max(-14, Math.min(14, v)) - o.gv[i]) * a; } } else o.gv.fill(0); o.step += (dt - o.step) * .2;
  ext(o, W);
  { const l = (i, j) => Math.hypot(W[i][0] - W[j][0], W[i][1] - W[j][1], W[i][2] - W[j][2]), q = l(4, 8) / (l(0, 9) + 1e-9), f = fingers(W); o.pin = q < (o.pin ? .65 : .50) && (f[2] > .45) + (f[3] > .45) + (f[4] > .45) > 1; } // anka için tutam
  // Her okuma bir oydur. Hareket ancak yeterince uzun ve en az iki okuma boyunca net görülünce değişir; tek tük yanlış okuma sayacı silmez, azaltır.
  const g = classify(W), w = Math.min(.09, dt); for (const k in o.sc) if (k !== g) { o.sc[k] *= .45; if (o.sc[k] < .01) { delete o.sc[k]; delete o.rd[k]; } }
  o.sc[g] = Math.min(.8, (o.sc[g] || 0) + w); o.rd[g] = (o.rd[g] || 0) + 1; o.seenT = now; 
  if (g !== o.gest && o.rd[g] > 1 && o.sc[g] >= (NEED[g] || .17)) o.sure = g || (o.sc[''] > .5 ? 'rest' : o.sure); else if (g === o.gest) o.sure = g;
}
// hangi parmak yeni açıldı
function ext(o, W) { const f = fingers(W); for (let i = 0; i < 5; i++) { const on = o.ext[i] ? f[i] > (i ? .35 : .25) : f[i] > (i ? .68 : .75); if (on && !o.ext[i] && st.t - o.popT[i] > .35 && o === h[0] && st.t - fistSeen < 3) jet(i); if (on !== !!o.ext[i]) o.popT[i] = st.t; o.ext[i] = on ? 1 : 0; } }
function jet(i) {
  if (st.form < .95 || st.two > .1 || st.hold < .9 || bmode || st.ball > .1) return; const a = i * 4, T = jv(4 + i * 4), B = jv(2 + i * 4), d = T.map((v, k) => v - B[k]), l = Math.hypot(...d) || 1;
  if (st.jt[a + 3] > 0 && st.jt[a + 3] < .5) return; st.jt.set([...T, .001], a); st.jd.set(d.map((v, k) => v / l + (k === 1 ? .12 : 0)), a); seqT = st.t; snd.pluck(i); done.add('jet');
}
// ---- jest değişimi
const done = new Set();
const glog = [], RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
function setGest(o, g) {
  if (g === o.gest) return; const p = o.gest; o.gest = g; if (live === 'cam' && o === h[0]) { glog.push(g + '@' + (performance.now() / 1000).toFixed(1)); if (glog.length > 14) glog.shift(); } if (p === 'fist') o.fistT = st.t; if (o !== h[0]) return; gest = g; if (g !== 'none' && p !== 'none' && g !== 'fist' && st.form > .9) st.mor = 1;
  chain(g, p);
  if (g === 'point') { for (let i = 0; i < 64; i++) st.trail.set(st.J.subarray(24, 27), i * 3); tv.fill(0); }
  if (p === 'pinch' && st.pw > .55) { st.pop = 1; st.pv = 1.6; snd.pop(); }
}
// gizli şekiller: parmaklar 1-2-3-4 diye açılırsa ejderha, 4-3-2-1 diye kapanırsa kılıç çemberi gelir. Arada kararsız kalan el diziyi bozmaz.
const SEQ = [['point', 'two', 'three', 'four'], ['four', 'three', 'two', 'point']]; let sec = -1, secT = 0; const sq = [[0, -9], [0, -9]];
function chain(g, p) {
  if (g === 'fist') { sec = -1; sq[0][0] = sq[1][0] = 0; return; } if (['horns', 'pinch', 'thumb', 'shaka'].includes(g)) { sq[0][0] = sq[1][0] = 0; if (secT > 2) sec = -1; return; }
  if (live === 'demo' || !SEQ[0].includes(g)) return; if (sec >= 0) { if (secT < 2 || g === SEQ[sec][3]) return; sec = -1; secT = 0; } // başka net bir hareket gizli şekli bitirir
  SEQ.forEach((S, i) => { const q = sq[i]; if (st.t - q[1] > 5) q[0] = 0; if (!q[0] && p === S[0]) q[0] = 1; if (g === S[q[0]]) q[0]++; else if (g !== S[q[0] - 1]) q[0] = g === S[0] ? 1 : 0; q[1] = st.t; if (q[0] === 4) { q[0] = 0; secN = i; } });
}
let secN = -1;
let sunC = [0, 0, 0];
function burst(o, k) { k += .6 * st.rage; drift = 1; driftT = 0; intentT = 0; gatherT = 0; driftG = 'open'; st.kick = .45 + .65 * k; st.kc = o.C.slice(); if (st.m4[3] > .4) { st.kc = sunC.slice(); st.kick *= 1.35; } mode = ''; st.hold = 0; slow = .16; st.hot = 1; st.flash = .25 + k * .35; st.pv = 2.2 + 3.2 * k; st.shk = .05 + .07 * k; h[0].charge = h[1].charge = 0; h[0].full = h[1].full = false; snd.boom(Math.min(1.25, .5 + .5 * k)); discover('fist'); if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) {} }

const jv = (i, s = 0) => { i = (i + s * 21) * 3; return [st.J[i], st.J[i + 1], st.J[i + 2]]; };
// kalan tek el 1 numaradaysa 0'a geçer
function swap() { h = [h[1], h[0]]; for (const A of [st.J, st.Q]) { const t = A.slice(0, 63); A.copyWithin(0, 63, 126); A.set(t, 63); } for (const A of [st.E, st.Eq]) { const t = A.slice(0, 3); A.copyWithin(0, 3, 6); A.set(t, 3); } [st.C, st.C2] = [st.C2, st.C]; [st.Cq, st.C2q] = [st.C2q, st.Cq]; [st.heat, st.heat2] = [st.heat2, st.heat]; gest = h[0].gest; }

let jhit = null;
// iki el. Gösterilen parmaklar arasında akış, açık avuçlarda sarmal zincir. Avuçlar yaklaştıkça zincir, mesafeye bağlı olarak
// yavaş yavaş büyü halkalarına dönüşür; uzaklaşınca aynı yoldan geri döner. Halkalar tamken eller hızla ayrılırsa patlar.
let gapV = 0, gapP = 0, full = 0, ref = 0;
// iki elin özel biçimleri: kum saati (eller üst üste), güneş sistemi (iki avuç yukarı), anka (iki elde tutam), güneş (iki yumruk)
const M4 = ['glass', 'solar', 'bird', 'sun']; let mode = '', mCand = '', mT = 0, mA = 0;
function pickMode(both, dt, us, e) {
  let c = ''; const [a, b] = h;
  if (both && !drift) {
    if (live !== 'cam') c = live === 'touch' && tp.m || '';
    else { const up = o => o.up > (mode === 'solar' ? .30 : .50) && o.up > Math.abs(o.face) * (mode === 'solar' ? .45 : .8), dx = Math.abs(st.C[0] - st.C2[0]), dy = Math.abs(st.C[1] - st.C2[1]);
      c = a.gest === 'fist' && b.gest === 'fist' ? 'sun' : a.gest === 'fist' || b.gest === 'fist' ? '' : a.pin && b.pin ? 'bird' : up(a) && up(b) && dy < 1.2 * dx ? 'solar' : dy > (mode === 'glass' ? .8 : 1.5) * dx && dy > 1.5 * us ? 'glass' : ''; } }
  mT = c === mCand ? mT + dt : 0; mCand = c; if (!both) mode = ''; else if (c !== mode && mT > (mode ? .28 : .16)) mode = c;
  M4.forEach((k, i) => { const on = mode === k ? 1 : 0; st.m4[i] = e(st.m4[i], on, on ? 2.6 : 3.6); if (st.m4[i] < .004) st.m4[i] = 0; });
  // elleri direksiyon gibi çevirmek zinciri ve halkaları döndürür
  const an = Math.atan2(st.C2[1] - st.C[1], st.C2[0] - st.C[0]); let d = an - mA; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; mA = an; if (both && st.two > .9) st.spin += Math.max(-.25, Math.min(.25, d)) * 2.6;
}
function twoHands(both, gap, us, dt, e) {
  jcd -= dt; gapV = e(gapV, both && gapP ? (gap - gapP) / Math.max(dt, .004) / us : 0, 14); gapP = both ? gap : 0;
  // ref: ellerin en açık hâli. Eller ondan azıcık yaklaşır yaklaşmaz zincir çözülmeye başlar
  ref = both && !mode && st.two > .92 ? Math.max(ref, Math.min(gap, 6 * us, E.cam.viewW * .86), 3.0 * us) : 0; const far = (ref || 1e-3) * .95, near = Math.min(1.9 * us, far * .60), x = Math.max(0, Math.min(1, (far - gap) / (far - near))), aim = both && !mode && st.two > .6 && jcd < 0 && st.hold === 1 && st.dna > .5 ? x * (1.25 - .25 * x) : 0;
  st.join = e(st.join, aim, both ? 4.5 : 3); if (st.join < .003 && !aim) st.join = 0; jmode = st.join > .35 ? 1 : 0;
  st.jp = e(st.jp, st.join > .8 ? 1 : st.join * .55, st.join > .8 ? .9 : 2.2); full = st.join > .85 && st.jp > .7 ? .6 : Math.max(0, full - dt);
  if (both && full > 0 && gapV > 4.2 && (live !== 'cam' || h[0].had && h[1].had && performance.now() - pairT > 350)) { release(); full = 0; }
  if (!both) return;
  const A = h[0].ext, B = h[1].ext, cnt = x => x[1] + x[2] + x[3] + x[4], many = x => cnt(x) >= 3, none = x => cnt(x) + x[0] === 0; let key = 'dna';
  if (!(many(A) || many(B) || none(A) || none(B))) { const a = [0, 1, 2, 3, 4].filter(i => A[i]), b = [0, 1, 2, 3, 4].filter(i => B[i]); const lo = a.length === 1 && b.length === 1 ? [[a[0], b[0]]] : a.filter(i => b.includes(i)).filter((i, _, all) => all.length < 2 || i > 0 || (A[0] && B[0])).map(i => [i, i]); key = (lo.length ? lo : [[a[0], b[0]]]).map(x => x.join('-')).join(' '); }
  if (key !== st.fk) { fkT = key === fkey ? fkT + dt : 0; fkey = key; if (fkT > .16) st.fk = key; } else fkT = 0;
  const fin = st.fk && st.fk !== 'dna'; if (fin) { const P = st.fk.split(' '); st.fn = P.length; P.forEach((x, i) => { st.fa.set(jv(4 + 4 * +x[0]), i * 3); st.fb.set(jv(4 + 4 * +x[2], 1), i * 3); }); }
  st.dna = e(st.dna, fin ? 0 : 1, 4); if (!fin && st.dna > .998) { st.dna = 1; st.fn = 0; }
}
function release() { jhit = [(st.C[0] + st.C2[0]) / 2, (st.C[1] + st.C2[1]) / 2, .1, .7 + .6 * st.jp]; st.hot = 0; st.rel = 0; jcd = 1.6; st.join = 0; jmode = 0; st.flash = .22; st.pv = 3.2; st.shk = .07; slow = .3; snd.boom(.6); snd.bell(); }

function step(rawDt) {
  slow += (1 - slow) * (1 - Math.exp(-rawDt * 1.7)); const dt = rawDt * slow, e = (a, b, r) => a + (b - a) * (1 - Math.exp(-rawDt * r)); st.t += dt; st.S = sizeS();
  // elin kaynağı: kamera, dokunma ya da açılıştaki gösteri
  let iceWant = false;
  if (live === 'cam') {
    const nw = performance.now(); h.forEach(o => { o.here = handHere(o); }); if (h[0].here && h[1].here) { if (st.gap < 2.7 * st.S * .083) stick = nw + 1600; } else if (nw < stick && (h[0].here || h[1].here)) h[0].here = h[1].here = true;
    if (h[1].here && !h[0].here && performance.now() - h[0].seenT > 300) swap();
    const both = h[0].here && h[1].here;
    for (const o of h) { if (!o.here) { setGest(o, 'none'); o.sure = 'none'; o.sc = {}; o.rd = {}; continue; } let c = o.sure; if (both && c !== 'fist' && c !== 'none') c = 'open'; if (!both && st.t - seqT < 1.6 && (c === 'two' || c === 'three' || c === 'four') && (o.sc[c] || 0) < (c === 'two' ? .42 : .75)) c = o.gest; if (bmode === 1 && c !== 'fist') c = 'open'; if (c !== o.gest) setGest(o, c); }
    const icy = !both && h[0].here && (h[0].gest === 'open' || st.ice > .4 && (h[0].gest === 'four' || h[0].gest === 'rest')) && h[0].face > (st.ice > .4 ? .2 : .78); iceT = icy ? Math.min(.8, iceT + rawDt) : st.ice > .4 && h[0].here && h[0].gest !== 'fist' && !both ? iceT - rawDt : 0; iceWant = iceT > .5;
    // avuç yukarı: avuç, kameraya baktığından çok yukarı bakıyor ve el yumruk değil
    const u = h[0]; upT = !both && u.here && u.gest !== 'fist' && u.up > (upT > .2 ? .30 : .52) && u.up > Math.abs(u.face) * (upT > .2 ? .45 : .8) ? upT + rawDt : 0;
  } else {
    let pose = tp.pose, here = true;
    if (live === 'demo') { demoT += rawDt; const c = demoT % 27; here = TEST || c < 25.4; pose = tp.force || (c < 5 ? 'open' : c < 8 ? 'fist' : c < 11 ? 'open' : c < 16.5 ? 'duo' : c < 20.5 ? 'ball' : c < 24.5 ? 'thumb' : 'open'); }
    const duo = pose === 'duo', md = live === 'touch' && duo && tp.m || '', tg = POSE[duo && (tp.dp || { sun: 'fist', bird: 'pinch', solar: 'ball' }[md]) || pose]; upT = pose === 'ball' ? upT + rawDt : 0; for (let i = 0; i < 6; i++) cp[i] += (tg[i] - cp[i]) * (1 - Math.exp(-rawDt * 13));
    const vw = E.cam.viewW, vh = E.cam.viewH, dx = live === 'demo' ? Math.sin(st.t * .5) * vw * .05 : tp.x * vw, dy = live === 'demo' ? vh * .015 : Math.max(E.cam.floor + 1.1, tp.y * vh);
    const br = cp.map((v, i) => i < 5 ? v + Math.sin(st.t * 1.3 + i * .9) * .025 : v), P = buildPose(br), sp = Math.min(vw * .29, 1.75) * (live === 'demo' ? .74 + .26 * Math.cos(Math.max(0, demoT % 27 - 12.2) * 1.5) : Math.max(.36, 1.12 - Math.abs(tp.x) * 2.6)), flip = pose === 'ice' ? 2.75 : 0; st.fl = e(st.fl || 0, flip, 5); st.rx = e(st.rx || 0, pose === 'ball' || md === 'solar' ? -1.12 : 0, 5); st.gx = e(st.gx || 0, md === 'glass' ? 1 : 0, 4); const gx = st.gx, gy = vh * .185 * gx; if (st.form > .9) { ext(h[0], P); h[1].ext = h[0].ext.slice(); }
    place(h[0].goal, P, duo ? -sp * (1 - .72 * gx) : dx, dy - (pose === 'ball' ? vh * .05 : 0) + gy, 0, st.rx - .08 + Math.sin(st.t * .7) * .07, .16 + st.fl + Math.sin(st.t * .43) * .24 * (duo ? .4 : 1) + (duo ? .35 : dx * .12), .10 - dx * .10 + Math.sin(st.t * .6) * .05 - (duo ? .28 + .95 * gx : 0));
    place(h[1].goal, P.map(p => [-p[0], p[1], p[2]]), sp * (1 - .72 * gx), dy + Math.sin(st.t * 1.1) * .05 - gy, 0, st.rx - .08 + Math.sin(st.t * .8) * .07, -.45 + Math.sin(st.t * .5) * .10, .20 + 1.0 * gx);
    h[0].here = here; h[1].here = here && duo; h.forEach(o => setGest(o, !o.here ? 'none' : md === 'sun' ? 'fist' : pose === 'duo' || pose === 'ice' || pose === 'ball' ? 'open' : pose)); iceWant = pose === 'ice';
  }
  // son hareketin kendi şekli kısa süre görünür, ardından gizli şekil belirir; dokuz buçuk saniye kalır
  if (secN >= 0 && (secT += rawDt) > .8) { sec = secN; secN = -1; secT = 0; st.mor = 1; snd.rise(); snd.bell(); }
  if (sec >= 0) { secT += rawDt; iceWant = false; upT = 0; if (secT > 9.5 || drift || h[1].here || !h[0].here || live === 'demo') { sec = -1; secT = 0; st.mor = 1; } }
  for (let i = 0; i < 2; i++) { const on = sec === i ? 1 : 0; st.sec[i] = e(st.sec[i], on, on ? 2.0 : 3.6); if (st.sec[i] < .003) st.sec[i] = 0; }
  { const m = snd.hear(st.sp), on = m ? 1 : 0; st.mus[2] = e(st.mus[2], on, 2.5); if (st.mus[2] < .003) st.mus[2] = 0; st.mus[0] = m ? e(st.mus[0], m[0], m[0] > st.mus[0] ? 26 : 7) : e(st.mus[0], 0, 5); if (st.mus[0] < .002) st.mus[0] = 0; st.mus[1] = m && m[1] && st.hold === 1 && !RM ? .55 + .45 * m[0] : 0; if (m && m[1] && !RM) { st.pv = Math.max(st.pv || 0, .55); st.spin += .10; } }
  const both = h[0].here && h[1].here; if (both && st.two < .02 && h[0].form > .5) snd.rise(); st.two = e(st.two, both ? 1 : 0, both ? 2.4 : 3.6); if (!both && st.two < .004) st.two = 0;
  st.Q.set(st.J); st.Cq = st.C.slice(); st.C2q = st.C2.slice(); st.Eq.set(st.E);
  calm = e(calm, bmode ? 1 : 0, bmode ? 5 : 7);
  h.forEach((o, s) => {
    const age = Math.min(.5, Math.max(0, (performance.now() - o.lastR) / 1000)), lead = live === 'cam' && o.had ? .13 * (1 - Math.exp(-age / .13)) * .9 * (1 - calm) : 0, J = st.J.subarray(s * 63, s * 63 + 63), Q = st.Q.subarray(s * 63, s * 63 + 63), C = s ? st.C2 : st.C, k = o.form < .02 ? 1 : 1 - Math.exp(-rawDt * (live === 'cam' ? Math.max(14, Math.min(30, 1 / Math.max(.02, o.step))) * (1 - .7 * calm) : 12)); let mv = 0, sum = 0;
    if (o.here || live !== 'cam') for (let i = 0; i < 63; i++) { const d = (o.goal[i] + o.gv[i] * lead - J[i]) * k; J[i] += d; sum += J[i]; if (i >= 27 && i < 30) mv += d * d; }
    if (!Number.isFinite(sum)) { o.goal.fill(0); o.gv.fill(0); J.fill(0); Q.fill(0); mv = 0; o.vel.fill(0); C.fill(0); if (!s) st.speed = 0; }
    if (o.form < .02) Q.set(J); if (!s) st.speed += (Math.sqrt(mv) / Math.max(rawDt, .004) - st.speed) * .25;
    const c0 = C.slice(); for (let a = 0; a < 3; a++) { C[a] = (J[a] + J[15 + a] + J[27 + a] + J[39 + a] + J[51 + a]) / 5; o.vel[a] += ((C[a] - c0[a]) / Math.max(rawDt, .004) - o.vel[a]) * .4; } o.C = C.slice(); if (o.form < .02) { if (s) st.C2q = C.slice(); else st.Cq = C.slice(); o.vel.fill(0); }
    let ax = [0, 1, 2].map(a => J[27 + a] - J[a]); const al = Math.hypot(...ax) || 1; ax = ax.map(v => v / al); if (!s) for (let a = 0; a < 3; a++) st.axis[a] += ((a === 1 ? .55 : 0) + ax[a] * .6 - st.axis[a]) * (1 - Math.exp(-rawDt * 5));
    const dn = Math.max(.35, ax[1]), L = Math.max(.6, Math.min(2.5, (J[1] - E.cam.floor + .1) / dn)); st.E.set([J[0] - ax[0] * L, Math.max(E.cam.floor - .1, J[1] - ax[1] * L), J[2] - ax[2] * L * .6], s * 3); if (o.form < .02) st.Eq.set(st.E.subarray(s * 3, s * 3 + 3), s * 3);
    const f0 = o.form; o.form = Math.max(0, Math.min(1, o.form + (o.here ? rawDt / 1.25 : -rawDt / 1.0))); if (!s && f0 < .05 && o.form >= .05 && o.here) snd.rise();
    // yumruk kızarır, kor olur, en son alev alır. Patlama yalnız tam kızardıktan sonra açılınca olur; erken açılırsa el soğur
    o.ch = o.gest === 'fist' && o.here && o.form > .8 && !drift && !jmode; o.charge = Math.max(0, Math.min(1, o.charge + (o.ch ? rawDt / 2.1 : -rawDt * .55))); if (o.charge >= 1) o.full = true; else if (o.charge < .5) o.full = false;
    if (o.gest === 'open' && st.t - o.fistT < .8 && o.full && !bmode && !jmode) burst(o, o.charge);
  });
  st.form = h[0].form; st.form2 = h[1].form; const charge = Math.max(h[0].charge, h[1].charge), charging = h[0].ch || h[1].ch, one = 1 - st.two, G = sec >= 0 ? 'sec' : both || bmode || iceWant && gest !== 'fist' ? 'open' : gest; if (gest === 'fist') fistSeen = st.t;
  // patlamadan sonra parçacıklar uzayda süzülür. Yeni bir hareketten emin olununca 1,02 saniyede, akarak toplanır.
  if (drift) { driftT += rawDt; st.hold = 0; if (driftT > .5 && (gest === 'rest' || gest === 'none')) driftG = ''; const w = upT > .1 || h.find(o => o.here && o.gest !== driftG && o.gest !== 'none' && o.gest !== 'rest'); intentT = w || driftT > 1 && Math.hypot(...h[0].vel) > 1.8 * st.S * .083 ? intentT + rawDt : 0; if (driftT > .6 && intentT > .07 || driftT > 2.6) { drift = 0; gatherT = 0; snd.rise(); } }
  else if (gatherT < 1.02) { gatherT += rawDt; const x = Math.min(1, gatherT / 1.02); st.hold = 1 - (1 - x) * (1 - x); } // ilk karede belli olur, toplam 1,02 sn
  else st.hold = 1;
  st.drift = e(st.drift, drift ? 1 : 0, drift ? 3 : 9);
  const hq = o => o.charge > .02 ? (o.ch ? .25 : 0) + o.charge * .85 : 0; st.heat = e(st.heat, hq(h[0]), 6); st.heat2 = e(st.heat2, hq(h[1]), 6);
  { const f = h.some(o => o.ch && o.charge >= 1); st.rage = f && st.fire > .6 ? Math.min(1, st.rage + rawDt / 4) : Math.max(0, st.rage - rawDt * (h.some(o => o.full) ? .5 : drift ? .35 : 2.5)); st.rph += RM ? 0 : rawDt * (5 + 12 * st.rage); /* son kademe: yumruk tutuldukça alev beyaza, sonra maviye döner, ortam kararıp titrer. Parlama saniyede üçten az atar: ışığa duyarlı gözler için sınır */ st.fire = e(st.fire, f ? 1 : 0, f ? 2.6 : 5); if (st.fire < .003) st.fire = 0; } // alev dilleri yalnız en sonda
  const gap = st.gap = Math.hypot(st.C2[0] - st.C[0], st.C2[1] - st.C[1], st.C2[2] - st.C[2]), us = st.S * .083;
  pickMode(both, rawDt, us, e); if (both) sunC = st.C.map((v, i) => (v + st.C2[i]) / 2); twoHands(both, gap, us, rawDt, e);
  st.warm = e(st.warm, Math.max(charge, st.hot ? st.flash * 1.1 : 0), st.flash > .2 ? 9 : drift ? 3.6 : 2.0); st.flash *= Math.exp(-rawDt * 2.4);
  st.ice = e(st.ice, iceWant && st.form > .8 ? 1 - charge : 0, iceWant ? 2.6 : 3.4); if (iceWant && !st.iceOn && st.form > .8) snd.bell(); st.iceOn = iceWant;
  st.pw = e(st.pw, G === 'pinch' && one > .9 ? 1 : 0, G === 'pinch' ? 3 : 7); st.tor = e(st.tor, G === 'three' && one > .9 ? 1 : 0, G === 'three' ? 1.8 : 3); if (st.tor < .003) st.tor = 0; if (st.pw < .003) st.pw = 0;
  st.tight = e(st.tight, h[0].ch ? 1 - .34 * h[0].charge : 1, 4); st.field = e(st.field, G === 'horns' ? 1 : 0, G === 'horns' ? 1.5 : 4); st.trailW = e(st.trailW, G === 'point' ? 1 : 0, 4);
  st.spin += dt * (1.15 - st.ma * .35 + charge * 3.4 + st.field + st.tor * 1.3 + st.join * st.jp * .7 + st.ma * st.rv * .5 + Math.min(st.speed, 6) * .16);
  st.pv = (st.pv || 0) * Math.exp(-dt * 2.2); st.push += st.pv * dt; st.push *= Math.exp(-dt * .9); st.shk = (st.shk || 0) * Math.exp(-rawDt * 3.4); st.shake = st.shk + charge * charge * .010; st.ab = .0012 + st.shk * .10;
  const t4 = jv(4), t8 = jv(8); st.pp = t4.map((v, i) => (v + t8[i]) / 2);
  // açık elin çevresinde büyü halkaları; bileği çevirmek hızlandırır
  for (let i = 0; i < 5; i++) { const a = i * 4; if (st.jt[a + 3] > 0) { const T = jv(4 + i * 4); for (let k = 0; k < 3; k++) st.jt[a + k] += (T[k] - st.jt[a + k]) * .5; st.jt[a + 3] += dt / 1.05; if (st.jt[a + 3] >= 1) st.jt[a + 3] = 0; } }
  const r5 = Math.atan2(st.J[52] - st.J[16], st.J[51] - st.J[15]); let dr = r5 - roll; if (dr > Math.PI) dr -= 6.2832; if (dr < -Math.PI) dr += 6.2832; roll = r5; const rv = Math.min(8, Math.abs(dr) / Math.max(rawDt, .004)); st.rv = e(st.rv || 0, rv, rv > (st.rv || 0) ? 10 : 1.6);
  const av = (a, b) => [0, 1, 2].map(k => st.J[b * 3 + k] - st.J[a * 3 + k]), p5 = av(0, 5), p17 = av(0, 17); let pn = [p5[1] * p17[2] - p5[2] * p17[1], p5[2] * p17[0] - p5[0] * p17[2], p5[0] * p17[1] - p5[1] * p17[0]]; const pl = (Math.hypot(...pn) || 1) * (pn[2] < 0 ? -1 : 1); for (let k = 0; k < 3; k++) st.pn[k] += (pn[k] / pl - st.pn[k]) * (1 - Math.exp(-rawDt * 6));
  st.ma = e(st.ma, G === 'open' && !both && !bmode && !iceWant ? 1 : 0, 3.2); if (st.ma < .003) st.ma = 0;
  const wp = G === 'thumb' && !both && st.form > .9 && !drift; st.warp = e(st.warp, wp ? 1 : 0, wp ? 1.7 : 2.6); if (st.warp < .003) st.warp = 0; st.shake += st.warp * .004 + st.rage * st.rage * .020 * (.6 + .4 * Math.sin(st.rph));
  // dev dalga: elin üstüne kıvrılır; el hangi yana eğilirse o yana devrilir
  { const on = G === 'shaka' && !both && !drift ? 1 : 0, x = st.J[27] - st.J[0], l = Math.hypot(x, st.J[28] - st.J[1]) || 1; if (Math.abs(x / l) > .22) st.sdir = Math.sign(x); if (!on && st.sea < .02) st.sw = st.sdir; st.sw = e(st.sw, st.sdir, 2.6); st.sea = e(st.sea, on, on ? 1.9 : 3.2); if (st.sea < .003) st.sea = 0; }
  st.bq = st.bp.slice(); st.hit = jhit || [0, 0, 0, 0]; jhit = null; st.rel = e(st.rel, 1, st.hot ? 1.5 : .8); 
  // gezegen: avuç yukarı bakarken üstünde doğar, eli yumuşak bir yayla izler. Elin hareketi onu eğer ve hızlandırır; avuç dönünce parçalar ele döner.
  { const s = st.S * .083, on = upT > .3 && !drift && st.form > .95 && !both;
    if (on && !bmode) { bmode = 1; bReady = 0; bLost = 0; if (st.ball < .02) { st.ball = .01; st.br = .05; bvel = [0, 0, 0]; } done.add('ball'); snd.rise(); }
    if (bmode) { bLost = on ? 0 : bLost + rawDt; if (h[0].gest === 'fist' || both || !h[0].here || bLost > .45) bmode = 0; }
    if (bmode || st.ball > 0) { const tgt = [st.C[0], st.C[1] + .62 * s + st.br * 1.55, st.C[2] + .1 * s], n = Math.max(1, Math.ceil(rawDt / .012)), d = rawDt / n; if (st.ball < .05) st.bp = tgt.slice();
      for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { bvel[k] += ((tgt[k] - st.bp[k]) * 95 - bvel[k] * 17) * d; st.bp[k] += bvel[k] * d; } if (st.ball < .05) st.bq = st.bp.slice();
      st.br = e(st.br, (bmode ? .50 : .22) * s, bmode ? 2.4 : 5); st.pr[0] += rawDt * (.55 + Math.min(4, Math.hypot(bvel[0], bvel[2]) * .8)); st.pr[1] = e(st.pr[1], Math.max(-.6, Math.min(.6, bvel[1] * .10)), 3); st.pr[2] = e(st.pr[2], Math.max(-.7, Math.min(.7, -bvel[0] * .12)), 3);
      if (bmode && !bReady && st.ball > .85) { bReady = 1; snd.bell(); } }
    st.ball = e(st.ball, bmode ? 1 : 0, bmode ? 3.2 : 4); if (!bmode && st.ball < .01) st.ball = 0; }
  // savurma: el hızla geçince parçacıklar o yöne dalga gibi savrulur
  gustT -= rawDt; const v = h[0].vel, vl = Math.hypot(...v); if (vl > 7.5 && gustT < 0 && st.form > .95 && st.hold === 1 && st.pw < .2 && !bmode && st.warp < .1 && st.ball < .05) { const k = Math.min(vl, 14) * .85 / vl; st.gust = v.map(x => x * k); gustT = .8; done.add('gust'); st.pv = Math.max(st.pv, .8); }
  // çizgi: her örnek parmaktan kopar, kendi hızıyla ve hava akımıyla süzülür. El dursa da akış durmaz.
  { const DE = .036, vt = [0, 1, 2].map(a => (t8[a] - (st.t8 || t8)[a]) / Math.max(dt, .004)); trA += dt / DE;
    while (trA >= 1) { trA -= 1; st.trail.copyWithin(3, 0, 189); tv.copyWithin(3, 0, 189); st.trail.set(t8, 3); tv.set(vt.map((x, a) => Math.max(-3, Math.min(3, x * .16)) + (a === 1 ? .42 : 0)), 3); }
    st.trail.set(t8, 0); st.tf = Math.max(.01, trA);
    if (st.trailW > .01) for (let i = 1; i < 64; i++) { const o = i * 3, x = st.trail[o], y = st.trail[o + 1], z = st.trail[o + 2], g = Math.min(1, i / 14) * .55; tv[o] += ((Math.sin(y * 1.7 + st.t * .9) + Math.cos(z * 1.3 + y * .8)) * g - tv[o]) * dt * 1.3; tv[o + 1] += ((Math.sin(x * 1.5 - st.t * .7) * .7 + .55) * g - tv[o + 1]) * dt * 1.1; tv[o + 2] += (Math.sin(x * 1.2 + y * 1.4 + st.t * .6) * g * .7 - tv[o + 2]) * dt * 1.3; for (let a = 0; a < 3; a++) st.trail[o + a] += tv[o + a] * dt; } }
  st.t8 = t8; st.mor = st.mor < .01 ? 0 : st.mor * Math.exp(-rawDt * 3.2);
  // galaksi ve sonsuzluk parmak uçlarının üstünde durur
  { const us = st.S * .083, F = G === 'two' ? [8, 12] : [8, 12, 16, 20], up = G === 'two' || st.inf > st.gal ? .62 : .42, t = [0, 1, 2].map(k => F.reduce((s, i) => s + st.J[i * 3 + k], 0) / F.length + (k === 1 ? up * us : 0)); t[1] = Math.min(t[1], E.cam.viewH * .5 - (G === 'two' ? .75 : 1.35) * us); /* ekrandan taşmasın */ if (st.gal + st.inf < .02) st.fc = t; else st.fc = st.fc.map((x, k) => e(x, t[k], 9));
    const g4 = G === 'four' && !both && !drift ? 1 : 0, g2 = G === 'two' && !both && !drift ? 1 : 0; st.gal = e(st.gal, g4, g4 ? 2.4 : 4); st.inf = e(st.inf, g2, g2 ? 2.8 : 4); if (st.gal < .003) st.gal = 0; if (st.inf < .003) st.inf = 0; }
  // hangi şekil ortada: en belirgin olan. Alttaki şeritte onun eli yanar.
  const now = { open: st.ma * (bmode ? 0 : 1), point: st.trailW, two: st.inf, three: st.tor, four: st.gal, shaka: st.sea, thumb: st.warp, pinch: st.pw, horns: st.field, ball: st.ball, ice: st.ice, ejder: st.sec[0], kilic: st.sec[1], duo: both && !mode ? st.two * st.dna * (1 - st.join) : 0, rings: both && !mode ? st.join : 0, glass: both ? st.m4[0] : 0, solar: both ? st.m4[1] : 0, bird: both ? st.m4[2] : 0, sun: both ? st.m4[3] : 0, fist: charging && mode !== 'sun' || drift ? 1 : 0 };
  let top = 'none', tv0 = .55; for (const k in now) if (now[k] > tv0) { tv0 = now[k]; top = k; } if (!h[0].here && !drift) top = 'none'; onShape(top, tv0, rawDt);
  if (RM) { st.shake = 0; st.ab = 0; slow = 1; }
  E.sim(st, Math.max(.001, Math.min(dt, .034))); st.kick = 0; st.pop = 0; st.gust = [0, 0, 0]; snd.tick(charging ? charge + .32 * st.rage : charge * .5, { open: st.ma * (bmode ? 0 : 1), point: st.trailW, two: st.inf, three: st.tor, four: st.gal, horns: st.field, pinch: st.pw, thumb: st.warp, shaka: st.sea, ball: st.ball, ice: st.ice, dragon: st.sec[0], sword: st.sec[1], glass: st.m4[0], solar: st.m4[1], bird: st.m4[2], dna: both && !mode ? st.two * (1 - st.join) : 0, rings: st.join, drift: st.drift });
}

// ---- kare hızı ve kalite
const fr = []; let lastT = 0, fps = 0, settle = 1, tries = [], locked = TEST, bad = 0, jank = 0, worst = 0, cpu = 0, sd = 16.7, base = 0, kept = 0;
function govern(d) {
  fr.push(d); if (fr.length < 90) return; const s = fr.slice().sort((a, b) => a - b), md = s[45], late = s.filter(x => x > md * 1.7).length / 90; fr.length = 0; fps = 1000 / md; if (settle-- > 0) { worst = 0; return; }
  jank += (late * 100 - jank) * .3; worst = Math.max(worst * .8, s[89]); if (locked) return; if (!base) base = md;
  // ya sürekli yavaş ya da üst üste iki ölçümde sık takılıyor
  bad = md > 20.5 ? bad + 2 : late > .07 ? bad + 1 : 0; if (!bad && lv && !kept && md < base * .9) { kept = 1; try { localStorage.setItem('trz-lv2', lv); } catch (e) {} } // işe yaradığı görülen basamak hatırlanır
  if (bad < 2 || lv >= LAD.length - 1) return; bad = 0; kept = 0;
  tries.push([lv, md, late]); const f = tries[0]; if (tries.length >= 4 && md > f[1] * .93 && late >= f[2] * .7) { lv = f[0]; locked = true; } else lv++;
  const p = E.scale; if (Math.abs(p - resOf(lv)) > .01) E.setScale(resOf(lv)); E.setCount(E.max * LAD[lv][1]); settle = 1; try { localStorage.setItem('trz-lv2', 0); } catch (e) {}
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
// İkinci eli aramak bir okumayı iki kat uzatır. Parmak hareketliyken hiç aranmaz, dururken seyrek, avuç açıkken sık aranır.
setInterval(() => { const o = h[0], v = Math.hypot(...o.vel) / (st.S * .083); trk.scout = live !== 'cam' || !o.here || bmode ? 1e9 : o.gest === 'open' || o.gest === 'four' || o.gest === 'rest' ? (v > 2.5 ? 2000 : 800) : v > .5 ? 1e9 : 1500; }, 100);
function loop(t) {
  requestAnimationFrame(loop); if (document.hidden || lostGL) { lastT = t; return; } const d = Math.min(100, t - lastT || 16); lastT = t;
  sd = d < sd * 1.5 && d > sd * .5 ? sd + (d - sd) * .12 : d; const c0 = performance.now(); // küçük zamanlama titremeleri harekete yansımasın
  try { step(Math.min(sd / 1000, .034)); E.render(st); ui(t); } catch (e) { if (!loop.e) { loop.e = String(e.message || e); console.error(e); } }
  if (d < sd * .5 || d >= sd * 1.5) sd = 16.7; cpu += (performance.now() - c0 - cpu) * .05; govern(d);
}

// ---- arayüz: dokunulan hareketin çizimi, elin kameradaki durumu
const hint = $('#hint'), hc = $('#hintC');
let shape = 'none', shT = 0, want = null, wantT = 0, lostT = 0, durT = 0, dur = '', okT = 0;
function onShape(k, v, dt) { if (k !== shape) { shape = k; shT = 0; if (live === 'cam') mark(k); } else shT += dt; if (live === 'demo') return; if (k !== 'none' && k !== 'fist' && v > .82 && shT > .35) discover(k); }
// istenen hareket yapılınca gösterim biter
function discover(k) { if (want === k && !okT) okT = .6; }
// hareketin gösterimi yalnız oyuncu şeritte bir ele dokununca çıkar, kendiliğinden hiçbir şey önerilmez
function ask(k) { want = k; wantT = 0; okT = 0; $('#hintT').textContent = k ? byKey[k].el : ''; hint.classList.toggle('on', !!k); }
let uiL = 0, waitT = 0;
function ui(t) { const dt = Math.min(.2, (t - uiL) / 1000); uiL = t; if (live !== 'cam') return;
  const a = h[0], seen = a.here && a.raw; lostT = seen ? 0 : lostT + dt; let b = '';
  if (trk.isReady()) { if (!seen) b = lostT > 9 ? 'Elini göremiyorum. Işığa dön, avucunu aç.' : lostT > 1.2 ? 'Elini kameraya göster' : ''; else if (a.ap > .66) b = 'Elini biraz uzaklaştır'; else if (a.ap < .09 && a.gest !== 'fist') b = 'Elini biraz yaklaştır'; else if (a.edge > 3 && !h[1].here) b = 'Elini ortaya getir'; }
  else { waitT += dt; b = trk.state === 'hata' ? 'El okuma açılamadı. Geri dönüp yeniden dene ya da dokunarak oyna.' : waitT > 8 ? 'El okuma iniyor. Bu yalnız ilk açılışta olur.' : 'El okuma hazırlanıyor'; }
  document.body.classList.toggle('wait', !trk.isReady());
  durT = b && b === dur ? durT + dt : 0; dur = b; const s = $('#say'); if (b && (durT > .8 || !trk.isReady() || !seen)) { if (s.textContent !== b) s.textContent = b; s.classList.add('on'); } else if (!b) s.classList.remove('on');
  if (okT > 0) { okT -= dt; if (okT <= 0) ask(null); } else if (want) { wantT += dt; if (wantT > 6) ask(null); }
  hint.classList.toggle('hid', !!b && !seen); if (want && hint.classList.contains('on')) drawHand(hc, want, okT ? null : wantT);
}
function status() { if (live === 'cam' && trk.state === 'hata') msg('Neden: ' + (trk.err || 'bilinmiyor').slice(0, 60), 6000); }
// ---- alttaki şerit: her hareketin eli. Kamerada yapılan hareket yanar, dokunulan nasıl yapıldığını gösterir; kamerasız kipte dokunulan seçilir.
const gs = $('#gs');
for (const s of SHAPES) { const b = document.createElement('button'), c = document.createElement('canvas'); b.type = 'button'; b.dataset.g = s.k; b.setAttribute('aria-label', s.el); c.width = c.height = 184; b.append(c); gs.append(b); drawHand(c, s.k, null); b.onclick = () => live === 'touch' ? pick(s.k) : ask(want === s.k ? null : s.k); }
// oyuncu şeridi kaydırırken ya da bir ele uzanırken şerit elinin altından kaçmasın
let gsT = -1e9; const held = () => { gsT = performance.now(); }; gs.addEventListener('pointerdown', held); gs.addEventListener('touchmove', held, { passive: true });
gs.addEventListener('wheel', e => { held(); if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { gs.scrollLeft += e.deltaY * (e.deltaMode ? 30 : 1); e.preventDefault(); } }, { passive: false }); // farenin tekerleği şeridi yana kaydırır
function mark(k) { for (const b of gs.children) { const on = b.dataset.g === k; b.classList.toggle('on', on); if (live === 'touch') b.setAttribute('aria-pressed', on); else b.removeAttribute('aria-pressed'); if (on && (live !== 'cam' || performance.now() - gsT > 3000)) gs.scrollTo({ left: b.offsetLeft - gs.clientWidth / 2 + b.clientWidth / 2, behavior: RM ? 'auto' : 'smooth' }); } }
// kamerasız kipte seçili şekil (sel) yalnız şeritten ya da rakamla değişir; yumruk bırakılınca el önce açılır ki patlasın, sonra seçili şekle döner
let sel = 'open', selT = 0;
const poseOf = k => k === 'rings' || M4.includes(k) ? 'duo' : k;
function squeeze() { clearTimeout(selT); tp.pose = sel === 'sun' ? 'duo' : 'fist'; }
function letGo() { clearTimeout(selT); tp.pose = 'open'; if (sel === 'fist' || sel === 'sun') { sel = 'open'; mark('open'); } if (sel !== 'open') selT = setTimeout(() => { if (live === 'touch') tp.pose = poseOf(sel); }, 900); }
function pick(k) { clearTimeout(selT); sel = k; tp.pose = poseOf(k); tp.m = M4.includes(k) ? k : ''; tp.x = k === 'rings' ? E.cam.viewW > 4 ? .30 : .26 : 0; mark(k); }
// klavye: oklar eli taşır, boşluk yumruk yapar, rakamlar şekil seçer
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'Escape' && (fsOn() || performance.now() - fsT < 500)) return; /* Esc önce tam ekrandan çıkarır */ if (e.key === 'Escape' && $('#mus').classList.contains('on')) { musMenu(false); $('#bMus').focus(); return; } if (e.key === 'Escape' && clean) { setClean(false); return; } if (e.key === 'Escape' && live !== 'demo') { $('#bBack').onclick(); $('#goCam').focus(); return; } if (live !== 'touch' || e.target.closest && e.target.closest('button') && e.key === ' ') return; const d = { ArrowLeft: [-.03, 0], ArrowRight: [.03, 0], ArrowUp: [0, .02], ArrowDown: [0, -.02] }[e.key]; if (d && !(e.target.closest && e.target.closest('#gs'))) { tp.x = Math.max(-.32, Math.min(.32, tp.x + d[0])); tp.y = Math.max(-.2, Math.min(.27, tp.y + d[1])); e.preventDefault(); } else if (e.key === ' ' && !e.repeat) { tp.bk = 1; squeeze(); e.preventDefault(); } else if (/^[1-9]$/.test(e.key)) pick(SHAPES[e.key - 1].k); });
addEventListener('keyup', e => { if (e.key === ' ' && tp.bk) { letGo(); tp.bk = 0; } });
// arama gelmesi gibi bir kesintide kamera kapanırsa oyun kendiliğinden yeniden açar; açamazsa girişe döner
let lostGL = false, camN = 0, reT = -1e9;
video.addEventListener('pause', () => { if (live === 'cam' && !document.hidden && video.srcObject) video.play().catch(() => {}); }); // telefon görüntüyü duraklatırsa sürdür
const camOff = () => { if (video.srcObject) { video.srcObject.getTracks().forEach(t => { t.onended = null; t.stop(); }); video.srcObject = null; } };
async function reCam() { const n = performance.now(); if (n - reT < 3000) { clearTimeout(reCam.t); reCam.t = setTimeout(() => { const k = video.srcObject && video.srcObject.getVideoTracks()[0]; if (live === 'cam' && (!k || k.readyState === 'ended')) reCam(); }, 3100); return; } reT = n; await goCam(); if (live === 'cam' && !$('#introE').hidden) $('#bBack').onclick(); }
const home = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || mobile && matchMedia('(display-mode: fullscreen)').matches; // ana ekrandan açılmış: adres çubuğu yok
async function goCam() {
  const me = ++camN; snd.start(); $('#goCam').disabled = true; $('#goCam').textContent = 'Kamera açılıyor';
  try { if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw Object.assign(new Error(), { name: 'Yok' }); const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } } }); if (me !== camN) { s.getTracks().forEach(t => t.stop()); return; } camOff(); video.srcObject = s; s.getVideoTracks()[0].onended = () => { if (live === 'cam' && !document.hidden) reCam(); }; await video.play(); if (me !== camN) return; }
  catch (e) { if (me !== camN) return; camOff(); const no = e && e.name === 'NotAllowedError', p = $('#introE'); p.textContent = no && home ? 'Kamera izni kapalı. Oyunu tamamen kapatıp yeniden aç, sorulunca Kamera iznini ver. Sorulmuyorsa telefonun ayarlarından izin ver. İstersen dokunarak da oynayabilirsin.' : no ? 'Kamera izni kapalı. Adres çubuğundaki site ayarlarından Kamera iznini aç, sonra yeniden dene. İstersen dokunarak da oynayabilirsin.' : e && e.name === 'Yok' ? 'Bu tarayıcı kamerayı açmıyor. Oyunu Safari ya da Chrome ile aç, istersen dokunarak oyna.' : e && e.name === 'NotFoundError' ? 'Bu cihazda kamera bulunamadı. Dokunarak oynayabilirsin.' : 'Kamera açılamadı. Başka bir uygulama kullanıyor olabilir; onu kapatıp yeniden dene. (' + (e && e.name || e) + ')'; p.hidden = false; $('#goCam').disabled = false; $('#goCam').textContent = 'Yeniden dene'; return; }
  $('#goCam').disabled = false; $('#goCam').textContent = 'Kamerayla başla'; $('#introE').hidden = true;
  enter('cam'); trk.start(); status();
}
function enter(m) { live = m; mark('none'); document.body.classList.add('play'); document.body.classList.toggle('cam', m === 'cam'); document.body.classList.toggle('touch', m === 'touch'); $('#intro').inert = true; ask(null); lostT = 0; waitT = 0; shape = 'none'; if (m === 'cam') { h.forEach(o => { setGest(o, 'none'); o.seenT = -1e9; o.had = false; o.here = false; }); } else { h[0].here = h[1].here = false; pick('open'); msg('Sürükle, elin gelsin. Basılı tut, kızarıp alev alsın. Bırak, patlasın.', 5000); } }
$('#goCam').onclick = goCam; const camReset = () => { camN++; $('#goCam').disabled = false; $('#goCam').textContent = 'Kamerayla başla'; };
$('#goTouch').onclick = () => { camReset(); camOff(); snd.start(); enter('touch'); };
const sndFlip = () => { const on = snd.toggle(); $('#bSnd').classList.toggle('off', !on); $('#bSnd').setAttribute('aria-label', on ? 'Sesi kapat' : 'Sesi aç'); return on; };
$('#bSnd').onclick = () => store('trz-ses', sndFlip() ? 1 : 0); if (store('trz-ses') === '0') sndFlip(); // kapatılan ses sonraki açılışta da kapalı kalır
// ---- gösteri kipi: şerit, düğmeler ve yazılar gizlenir. Ekrana kısa dokununca düğmeler birkaç saniye geri gelir.
let clean = false, pkT = 0; const peek = ms => { clearTimeout(pkT); document.body.classList.toggle('peek', ms > 0); if (ms > 0) pkT = setTimeout(() => document.body.classList.remove('peek'), ms); };
function setClean(v) { clean = v; document.body.classList.toggle('clean', v); const b = $('#bEye'); b.classList.toggle('off', v); b.setAttribute('aria-label', v ? 'Düğmeleri geri getir' : 'Düğmeleri gizle'); peek(0); if (v) { musMenu(false); ask(null); msg('Ekrana dokununca düğmeler geri gelir', 2200); } else msg(''); }
$('#bEye').onclick = () => { setClean(!clean); $('#bEye').blur(); };
{ let q = null; addEventListener('pointerdown', e => { q = { t: performance.now(), x: e.clientX, y: e.clientY }; }); addEventListener('pointerup', e => { if (clean && q && performance.now() - q.t < 300 && Math.hypot(e.clientX - q.x, e.clientY - q.y) < 14 && !(e.target.closest && e.target.closest('button'))) peek(document.body.classList.contains('peek') ? 0 : 4000); q = null; }); }
addEventListener('keydown', e => { if (!clean) return; if (e.key === 'Tab') peek(6000); });
addEventListener('keydown', e => { if ((e.key === 'h' || e.key === 'H') && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && live !== 'demo') setClean(!clean); });
// ---- müzikle oynama
function musMenu(v) { const m = $('#mus'); m.classList.toggle('on', v); m.inert = !v; $('#bMus').setAttribute('aria-expanded', v); }
const musMark = () => { const k = snd.music; $('#bMus').classList.toggle('lit', !!k); $('#musOff').hidden = !k; };
$('#bMus').onclick = () => { musMark(); musMenu(!$('#mus').classList.contains('on')); };
$('#musFile').onclick = () => { snd.start(); $('#musIn').value = ''; $('#musIn').click(); };
const musGo = async (f, bad) => { musMenu(false); const me = ++musGo.n; try { const r = await f(); if (live === 'demo' || me !== musGo.n) { if (live === 'demo') snd.musicOff(); return; } if (r === 'dokun') msg('Şarkı hazır, ekrana dokununca başlar', 5000); } catch (e) { if (live !== 'demo' && me === musGo.n) msg(bad(e), 5000); } musMark(); }; musGo.n = 0;
$('#musIn').onchange = () => { const f = $('#musIn').files[0]; if (f) musGo(() => snd.playFile(f), () => 'Bu dosya çalınamadı. Başka bir şarkı seç.'); };
$('#musMic').onclick = () => musGo(() => snd.listen(), e => e && e.name === 'NotAllowedError' ? 'Mikrofon izni verilmedi. İstersen cihazından şarkı seç.' : 'Mikrofon açılamadı. İstersen cihazından şarkı seç.');
$('#musOff').onclick = () => { musGo.n++; snd.musicOff(); musMark(); musMenu(false); };
addEventListener('pointerdown', e => { if ($('#mus').classList.contains('on') && !(e.target.closest && e.target.closest('#mus,#bMus'))) musMenu(false); });
// tam ekran: bilgisayar, Android ve iPad'de tarayıcının kendi tam ekranı. iPhone web sayfasına bunu vermez; orada ana ekrana ekleme yolu gösterilir.
const fsOn = () => document.fullscreenElement || document.webkitFullscreenElement, fsCan = document.fullscreenEnabled || document.webkitFullscreenEnabled; let fsT = -1e9;
const fsHelp = () => msg('iPhone tam ekranı düğmeyle açtırmıyor. Safari\'de Paylaş simgesine, sonra “Ana Ekrana Ekle”ye dokun. Oyunu oradan açınca adres çubuğu olmaz.', 9000);
async function goFull() {
  if (!fsCan) { fsHelp(); return; }
  try { if (fsOn()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document); else { const r = document.documentElement; await (r.requestFullscreen ? r.requestFullscreen({ navigationUI: 'hide' }) : r.webkitRequestFullscreen()); } } catch (e) { msg('Tam ekran açılamadı', 2500); }
}
const fsMark = () => { const on = !!fsOn(), b = $('#bFull'); fsT = performance.now(); b.classList.toggle('on', on); b.setAttribute('aria-label', on ? 'Tam ekrandan çık' : 'Tam ekran yap'); };
$('#bFull').hidden = fsCan ? mobile && matchMedia('(display-mode: fullscreen)').matches : !/iPhone|iPod/.test(navigator.userAgent) || home; // ana ekrandan açılmışsa zaten çubuksuzdur
$('#bFull').onclick = goFull; for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, fsMark);
addEventListener('keydown', e => { if ((e.key === 'f' || e.key === 'F') && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !$('#bFull').hidden) goFull(); });
$('#bBack').onclick = () => { musGo.n++; snd.musicOff(); musMark(); musMenu(false); if (clean) setClean(false); sec = secN = -1; secT = 0; trk.stop(); camReset(); camOff(); clearTimeout(selT); up(); live = 'demo'; demoT = 0; tp.x = 0; tp.y = .05; tp.m = ''; tp.bk = 0; document.body.classList.remove('play', 'cam', 'touch'); $('#intro').inert = false; ask(null); $('#say').classList.remove('on'); msg(''); };
const cvs = $('#gl'); let pd = null;
// telefon ekran kartını geri alırsa siyah ekranda kalınmaz: geri verildiğinde oyun kendini tazeler
cvs.addEventListener('webglcontextlost', e => { e.preventDefault(); lostGL = true; msg('Görüntü yenileniyor…'); }); cvs.addEventListener('webglcontextrestored', () => location.reload());
addEventListener('pointerup', () => { if (!document.hidden) snd.wake(); if (lostGL) location.reload(); });
cvs.addEventListener('pointerdown', e => { if (live !== 'touch' || pd) return; pd = { id: e.pointerId, m: 0 }; pd.t = setTimeout(() => { if (pd && pd.m < 14) { pd.f = 1; squeeze(); } }, 160); });
addEventListener('pointermove', e => { if (!pd || e.pointerId !== pd.id) return; pd.m += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0); tp.x = Math.max(-.32, Math.min(.32, (e.clientX / innerWidth - .5))); tp.y = Math.max(-.2, Math.min(.27, (.5 - e.clientY / innerHeight) * .7)); });
const up = e => { if (!pd || e && e.pointerId !== undefined && e.pointerId !== pd.id) return; clearTimeout(pd.t); if (pd.f) letGo(); pd = null; };
addEventListener('blur', () => { up(); if (tp.bk) { letGo(); tp.bk = 0; } }); // pencere odağı gidince yumruk takılı kalmasın
addEventListener('pointerup', up); addEventListener('pointercancel', up);
const diag = () => `TAARRUZ ${VER} · ${new Date().toLocaleString('tr-TR')}\n${navigator.userAgent}\nekran ${innerWidth}×${innerHeight} · oran ${dpr} · ${E.info()}\n${fps.toFixed(0)} fps · ${E.count} parçacık · basamak ${lv}${locked ? ' sabit' : ''} · takılma %${jank.toFixed(1)} · en uzun kare ${worst.toFixed(0)} ms · işlemci ${cpu.toFixed(1)} ms\nel: ${trk.state} · ${trk.mode} · ${trk.rate.toFixed(0)}/sn · ${trk.ms.toFixed(0)} ms · kopma ${trk.gaps || 0} · elliyken ${trk.msH.toFixed(0)} ms · en uzun ${trk.maxH.toFixed(0)} ms · yeniden bulma ${trk.again} · hafifletme ${hTry ? 'deneniyor' : hOff ? 'işe yaramadı' : '-'} · kare alma ${trk.grab.toFixed(1)} ms · ${trk.found}/${trk.reads} bulundu · iki el ${trk.two || 0} · video ${video.videoWidth}×${video.videoHeight}\navuç yukarı ${h[0].up.toFixed(2)} · yüz ${h[0].face.toFixed(2)} · son: ${glog.join(' ')}\nses ${snd.state} · hata: ${trk.err || loop.e || 'yok'}`;
// tanı raporu: giriş ekranında oyunun adına basılı tutunca kopyalanır
const copyDiag = async () => { const d = diag(); try { await navigator.clipboard.writeText(d); msg('Tanı raporu kopyalandı', 2500); } catch (e) { msg(d, 15000); } };
{ const t = $('h1'); let t0 = 0; t.addEventListener('pointerdown', () => { t0 = performance.now(); }); t.addEventListener('click', () => { if (performance.now() - t0 > 600) copyDiag(); }); t.addEventListener('contextmenu', e => e.preventDefault()); }
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (E.resize(1)) settle = 1; }, 150); });
document.addEventListener('visibilitychange', () => { snd.suspend(document.hidden); if (!document.hidden && live === 'cam') { const k = video.srcObject && video.srcObject.getVideoTracks()[0]; if (!k || k.readyState === 'ended') reCam(); else video.play().catch(() => {}); } });
document.addEventListener('gesturestart', e => e.preventDefault());
let lock = null; const awake = async () => { if (lock || !navigator.wakeLock) return; lock = 1; try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } catch (e) { lock = null; } };
document.addEventListener('pointerup', awake); document.addEventListener('visibilitychange', () => { if (!document.hidden && live !== 'demo') awake(); }); // geri dönünce dokunmadan da ekran açık kalsın
if ('serviceWorker' in navigator && !TEST) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
// tarayıcı kayıt isteğini askıda bırakabiliyor; yeni sürüm ayrıca istenmezse internetsiz açılışta eski sürüm gelirdi
if ('serviceWorker' in navigator && !TEST) setTimeout(() => navigator.serviceWorker.getRegistration().then(r => r && r.active && r.update()).catch(() => {}), 4000);
window.__t = { st, E, trk, snd, tp, diag, step, POSE, burst, ui, ask, get shape() { return shape; }, get want() { return want; }, get gest() { return gest; }, get charge() { return Math.max(h[0].charge, h[1].charge); }, get h() { return h; }, get live() { return live; }, set live(v) { live = v; }, frame(n, dt = 1 / 60) { for (let i = 0; i < n; i++) step(dt); ui(performance.now()); E.render(st); E.gl.finish(); } };
if (!TEST) { requestAnimationFrame(loop); setTimeout(() => trk.boot(), 1200); }
document.body.classList.add('ready');
