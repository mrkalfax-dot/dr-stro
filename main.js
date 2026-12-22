import { createEngine } from './engine.js';
import { createTracker, buildPose, POSE, classify, facing, Euro } from './hand.js';
import { createSound } from './sound.js';
const VER = 'v101', $ = s => document.querySelector(s), qs = new URLSearchParams(location.search), TEST = qs.has('test');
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
const st = { J: new Float32Array(126), Q: new Float32Array(126), E: new Float32Array(6), Eq: new Float32Array(6), C: [0, 0, 0], Cq: [0, 0, 0], C2: [0, 0, 0], C2q: [0, 0, 0], axis: [0, 1, 0], trail: new Float32Array(96), S: 11, t: 0, form: 0, form2: 0, two: 0, heat: 0, heat2: 0, kick: 0, kc: [0, 0, 0], hold: 1, field: 0, trailW: 0, pw: 0, pp: [0, 0, 0], tor: 0, ice: 0, pop: 0, gust: [0, 0, 0], spin: 0, speed: 0, tight: 1, warm: 0, flash: 0, push: 0, shake: 0, ab: 0, arc: new Float32Array(1800 * 4), arcN: 0 };
// her el için ayrı kayıt; tek el varken o el hep 0 numaradadır
const newHand = () => ({ goal: new Float32Array(63), fl: Array.from({ length: 66 }, (_, i) => new Euro(i < 63 ? 2.2 : 1.8, i < 63 ? 9 : 2.2)), lastR: 0, seenT: -1e9, had: false, ix: 0, iy: 0, raw: null, face: 0, gest: 'none', cand: 'none', candT: 0, charge: 0, fistT: -9, form: 0, C: [0, 0, 0], vel: [0, 0, 0], here: false });
let h = [newHand(), newHand()], ansT = -1e9; // el ancak model 'yok' dediğinde yok sayılır; okumanın gecikmesi eli düşürmez
const handHere = o => { const n = performance.now(); return o.had ? n - ansT < 1500 : n - o.seenT < 300; };
let live = 'demo', gest = 'none', slow = 1, demoT = 0, arcT = 0, iceT = 0, gustT = 0, soloT = 0;
const trUp = new Float32Array(96), cp = [0, .05, .05, .05, .05, 0], tp = { x: 0, y: .05, pose: 'open' };
const pc = J => [0, 1, 2].map(k => (J[0][k] + J[5][k] + J[9][k] + J[13][k] + J[17][k]) / 5);
function sizeS() { return Math.min(E.cam.viewH * 2.15, E.cam.viewW * 3.15) * (1 - .27 * st.two); }
function place(goal, J, cx, cy, cz, rx = 0, ry = 0, rz = 0) {
  const o = pc(J), S = st.S, a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz);
  for (let i = 0; i < 21; i++) { let x = J[i][0] - o[0], y = J[i][1] - o[1], z = J[i][2] - o[2], t; t = y * a - z * b; z = y * b + z * a; y = t; t = x * c + z * d; z = -x * d + z * c; x = t; t = x * e - y * f; y = x * f + y * e; x = t;
    goal[i * 3] = cx + x * S; goal[i * 3 + 1] = cy + y * S; goal[i * 3 + 2] = cz + z * S; }
}
// ---- kameradan gelen eller
const PALM = [0, 5, 9, 13, 17];
const trk = createTracker(video, (d, now) => {
  if (!d) { status(); return; }
  ansT = now; let L = d.hands.map(x => { let ix = 0, iy = 0; for (const k of PALM) { ix += x.lm[k].x / 5; iy += x.lm[k].y / 5; } return { ...x, ix, iy }; });
  if (L.length > 1 && Math.hypot(L[0].ix - L[1].ix, L[0].iy - L[1].iy) < .09) L = [L[0]]; // aynı el iki kez bulunmuş
  const dist = (a, o) => Math.hypot(a.ix - o.ix, a.iy - o.iy), alive = o => now - o.seenT < 700, to = [null, null];
  if (L.length === 1) to[alive(h[0]) && alive(h[1]) ? (dist(L[0], h[0]) <= dist(L[0], h[1]) ? 0 : 1) : alive(h[1]) && !alive(h[0]) ? 1 : 0] = L[0];
  else if (L.length === 2) { const k = alive(h[0]) ? (dist(L[0], h[0]) <= dist(L[1], h[0]) ? 0 : 1) : alive(h[1]) ? (dist(L[0], h[1]) <= dist(L[1], h[1]) ? 1 : 0) : (L[0].ix > L[1].ix ? 0 : 1); to[0] = L[k]; to[1] = L[1 - k]; }
  to.forEach((x, i) => { h[i].had = !!x; if (x) feed(h[i], x, now); });
});
function feed(o, d, now) {
  const dt = Math.min(.2, Math.max(.008, (now - o.lastR) / 1000)), fl = o.fl; if (now - o.lastR > 500) fl.forEach(f => f.reset()); o.lastR = now; o.raw = d.lm; o.ix = d.ix; o.iy = d.iy;
  const W = d.wl.map((p, i) => [-fl[i * 3].f(p.x, dt), -fl[i * 3 + 1].f(p.y, dt), -fl[i * 3 + 2].f(p.z, dt)]);
  o.face += (facing(d.wl.map(p => [p.x, p.y, p.z]), d.side) - o.face) * Math.min(1, dt * 7);
  const L = d.lm, asp = trk.aspect(), D = (a, b) => Math.hypot((L[a].x - L[b].x) * asp, L[a].y - L[b].y), ap = Math.max(D(0, 9), D(5, 17) * 1.35);
  const vw = E.cam.viewW, vh = E.cam.viewH, X = fl[63].f((.5 - d.ix) * vw * 1.15, dt), Y = fl[64].f((.52 - d.iy) * vh * .62, dt), Z = fl[65].f(Math.max(-1.2, Math.min(1.3, (ap - .36) * 3.4)), dt), lim = vw * (.34 + .03 * st.two);
  place(o.goal, W, Math.max(-lim, Math.min(lim, X)), Math.max(E.cam.floor + 1.0, Math.min(vh * .27, Y + .1)), Z * (1 - .5 * st.two));
  const g = classify(W); if (g !== o.cand) { o.cand = g; o.candT = now; } o.seenT = now;
}
// ---- jest değişimi
const TIP = { fist: 'Yumruğunu sık, ısınsın. Sonra birden aç', duo: 'İki elini birden göster, aralarında köprü kurulsun', pinch: 'Başparmağınla işaret parmağını birleştir', three: 'Üç parmağını kaldır, hortum çıksın', ice: 'Elinin sırtını çevir, buz tutsun', two: 'İki parmağını aç, şimşek çaksın', horns: 'İşaret ve serçe parmağını kaldır', point: 'Tek parmağınla havada çiz' }, done = new Set();
let shown = '';
function show(g) { if (g === shown) return; shown = g; done.add(g); document.querySelectorAll('#gs button').forEach(b => { const on = b.dataset.g === g; b.classList.toggle('on', on); if (on) { const n = $('#gs'); n.scrollTo({ left: b.offsetLeft - n.clientWidth / 2 + b.clientWidth / 2, behavior: 'smooth' }); } }); }
function setGest(o, g) {
  if (g === o.gest) return; const p = o.gest; o.gest = g; if (p === 'fist') o.fistT = st.t; if (o !== h[0]) return; gest = g;
  if (g === 'point') for (let i = 0; i < 32; i++) st.trail.set(st.J.subarray(24, 27), i * 3);
  if (g === 'pinch' && st.form > .8) snd.suck();
  if (p === 'pinch' && st.pw > .55) { st.pop = 1; st.pv = 1.6; st.flash = .18; snd.pop(); }
}
function burst(o, k) { st.kick = .45 + .65 * k; st.kc = o.C.slice(); st.hold = 0; slow = .16; st.flash = .25 + k * .35; st.pv = 2.2 + 3.2 * k; st.shk = .05 + .07 * k; h[0].charge = h[1].charge = 0; snd.boom(.5 + .5 * k); if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) {} }

// ---- şimşek
function bolt(a, b, amp, inten, wd) {
  const n = 14, pts = [], D = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), bow = [0, 1, 2].map(() => (Math.random() - .5) * amp * D * 2); for (let i = 0; i <= n; i++) { const t = i / n, w = Math.sin(t * Math.PI) * amp * D * .45; pts.push([0, 1, 2].map(k => a[k] + (b[k] - a[k]) * t + Math.sin(t * Math.PI) * bow[k] + (Math.random() - .5) * w)); }
  const A = st.arc; for (let i = 0; i < n; i++) { if (st.arcN + 6 > 1800) return; const p = pts[i], q = pts[i + 1]; let x = -(q[1] - p[1]), y = q[0] - p[0]; const l = Math.hypot(x, y) || 1; x *= wd / l; y *= wd / l; const v = [[p, -1], [p, 1], [q, 1], [p, -1], [q, 1], [q, -1]];
    for (const [r, s] of v) { const o = st.arcN++ * 4; A[o] = r[0] + x * s; A[o + 1] = r[1] + y * s; A[o + 2] = r[2]; A[o + 3] = inten + (s < 0 ? .01 : .99); } }
}
const jv = (i, s = 0) => { i = (i + s * 21) * 3; return [st.J[i], st.J[i + 1], st.J[i + 2]]; };
// kalan tek el 1 numaradaysa 0'a geçer
function swap() { h = [h[1], h[0]]; for (const A of [st.J, st.Q]) { const t = A.slice(0, 63); A.copyWithin(0, 63, 126); A.set(t, 63); } for (const A of [st.E, st.Eq]) { const t = A.slice(0, 3); A.copyWithin(0, 3, 6); A.set(t, 3); } [st.C, st.C2] = [st.C2, st.C]; [st.Cq, st.C2q] = [st.C2q, st.Cq]; [st.heat, st.heat2] = [st.heat2, st.heat]; gest = h[0].gest; }

function step(rawDt) {
  slow += (1 - slow) * (1 - Math.exp(-rawDt * 1.7)); const dt = rawDt * slow, e = (a, b, r) => a + (b - a) * (1 - Math.exp(-rawDt * r)); st.t += dt; st.S = sizeS();
  // elin kaynağı: kamera, dokunma ya da açılıştaki gösteri
  let iceWant = false, poseNow = '';
  if (live === 'cam') {
    h.forEach(o => { o.here = handHere(o); }); if (h[1].here && !h[0].here && performance.now() - h[0].seenT > 300) swap();
    const both = h[0].here && h[1].here;
    for (const o of h) { if (!o.here) { setGest(o, 'none'); continue; } let c = o.cand; if (both && c !== 'fist') c = 'open'; if (c !== o.gest && performance.now() - o.candT > (c === 'fist' || o.gest === 'fist' ? 70 : 140)) setGest(o, c); }
    iceT = !both && h[0].here && (h[0].gest === 'open' || h[0].gest === 'fist') && h[0].face > (st.ice > .4 ? .2 : .72) ? iceT + rawDt : 0; iceWant = iceT > .45;
  } else {
    let pose = tp.pose, here = true;
    if (live === 'demo') { demoT += rawDt; const c = demoT % 27; here = TEST || c < 25.4; pose = tp.force || (c < 5 ? 'open' : c < 7.4 ? 'fist' : c < 11 ? 'open' : c < 14 ? 'two' : c < 19.5 ? 'duo' : c < 23 ? 'three' : 'open'); }
    poseNow = pose; const duo = pose === 'duo', tg = POSE[pose]; for (let i = 0; i < 6; i++) cp[i] += (tg[i] - cp[i]) * (1 - Math.exp(-rawDt * 13));
    const vw = E.cam.viewW, vh = E.cam.viewH, dx = live === 'demo' ? Math.sin(st.t * .5) * vw * .05 : tp.x * vw, dy = live === 'demo' ? vh * .015 : Math.max(E.cam.floor + 1.1, tp.y * vh);
    const br = cp.map((v, i) => i < 5 ? v + Math.sin(st.t * 1.3 + i * .9) * .025 : v), P = buildPose(br), sp = Math.min(vw * .29, 1.75) * (live === 'demo' ? .86 + .14 * Math.sin(st.t * .9) : Math.max(.36, 1 - Math.abs(tp.x) * 2)), flip = pose === 'ice' ? 2.75 : 0; st.fl = e(st.fl || 0, flip, 5);
    place(h[0].goal, P, duo ? -sp : dx, dy, 0, -.08 + Math.sin(st.t * .7) * .07, .16 + st.fl + Math.sin(st.t * .43) * .24 * (duo ? .4 : 1) + (duo ? .35 : dx * .12), .10 - dx * .10 + Math.sin(st.t * .6) * .05 - (duo ? .28 : 0));
    place(h[1].goal, P.map(p => [-p[0], p[1], p[2]]), sp, dy + Math.sin(st.t * 1.1) * .05, 0, -.08 + Math.sin(st.t * .8) * .07, -.45 + Math.sin(st.t * .5) * .10, .20);
    h[0].here = here; h[1].here = here && duo; h.forEach(o => setGest(o, !o.here ? 'none' : pose === 'duo' || pose === 'ice' ? 'open' : pose)); iceWant = pose === 'ice';
  }
  const both = h[0].here && h[1].here; if (both && st.two < .02 && h[0].form > .5) snd.rise(); st.two = e(st.two, both ? 1 : 0, both ? 2.4 : 3.6); if (!both && st.two < .004) st.two = 0;
  st.Q.set(st.J); st.Cq = st.C.slice(); st.C2q = st.C2.slice(); st.Eq.set(st.E);
  h.forEach((o, s) => {
    const J = st.J.subarray(s * 63, s * 63 + 63), Q = st.Q.subarray(s * 63, s * 63 + 63), C = s ? st.C2 : st.C, k = o.form < .02 ? 1 : 1 - Math.exp(-rawDt * (live === 'cam' ? 30 : 12)); let mv = 0;
    if (o.here || live !== 'cam') for (let i = 0; i < 63; i++) { const d = (o.goal[i] - J[i]) * k; J[i] += d; if (i >= 27 && i < 30) mv += d * d; }
    if (o.form < .02) Q.set(J); if (!s) st.speed += (Math.sqrt(mv) / Math.max(rawDt, .004) - st.speed) * .25;
    const c0 = C.slice(); for (let a = 0; a < 3; a++) { C[a] = (J[a] + J[15 + a] + J[27 + a] + J[39 + a] + J[51 + a]) / 5; o.vel[a] += ((C[a] - c0[a]) / Math.max(rawDt, .004) - o.vel[a]) * .4; } o.C = C.slice(); if (o.form < .02) { if (s) st.C2q = C.slice(); else st.Cq = C.slice(); o.vel.fill(0); }
    let ax = [0, 1, 2].map(a => J[27 + a] - J[a]); const al = Math.hypot(...ax) || 1; ax = ax.map(v => v / al); if (!s) for (let a = 0; a < 3; a++) st.axis[a] += ((a === 1 ? .55 : 0) + ax[a] * .6 - st.axis[a]) * (1 - Math.exp(-rawDt * 5));
    const dn = Math.max(.35, ax[1]), L = Math.max(.6, Math.min(2.5, (J[1] - E.cam.floor + .1) / dn)); st.E.set([J[0] - ax[0] * L, Math.max(E.cam.floor - .1, J[1] - ax[1] * L), J[2] - ax[2] * L * .6], s * 3); if (o.form < .02) st.Eq.set(st.E.subarray(s * 3, s * 3 + 3), s * 3);
    const f0 = o.form; o.form = Math.max(0, Math.min(1, o.form + (o.here ? rawDt / 1.25 : -rawDt / 1.0))); if (!s && f0 < .05 && o.form >= .05 && o.here) snd.rise();
    // yumruk ısınır; açılınca patlar
    o.ch = o.gest === 'fist' && o.here && o.form > .8; o.charge = Math.max(0, Math.min(1, o.charge + (o.ch ? rawDt / 1.7 : -rawDt * .55)));
    if (o.gest !== 'fist' && o.gest !== 'none' && st.t - o.fistT < .5 && o.charge > .28) burst(o, o.charge);
  });
  st.form = h[0].form; st.form2 = h[1].form; const charge = Math.max(h[0].charge, h[1].charge), charging = h[0].ch || h[1].ch, one = 1 - st.two, G = both ? 'open' : gest;
  st.hold += ((slow > .5 ? 1 : 0) - st.hold) * (1 - Math.exp(-rawDt * 2.6)); if (st.hold > .97 && slow > .5) st.hold = 1;
  const hq = o => o.charge > .02 ? (o.ch ? .25 : 0) + o.charge * .85 : 0; st.heat = e(st.heat, hq(h[0]), 6); st.heat2 = e(st.heat2, hq(h[1]), 6);
  const gap = Math.hypot(st.C2[0] - st.C[0], st.C2[1] - st.C[1], st.C2[2] - st.C[2]), orb = both ? Math.max(0, Math.min(1, (2.0 - gap) / .9)) : 0;
  st.warm = e(st.warm, Math.max(charge, st.flash * 1.1, orb * .55 * st.two), st.flash > .2 ? 9 : 2.0); st.flash *= Math.exp(-rawDt * 2.4);
  st.ice = e(st.ice, iceWant && st.form > .8 ? 1 - charge : 0, iceWant ? 2.6 : 3.4); if (iceWant && !st.iceOn && st.form > .8) snd.glass(); st.iceOn = iceWant;
  st.pw = e(st.pw, G === 'pinch' && one > .9 ? 1 : 0, G === 'pinch' ? 3 : 7); st.tor = e(st.tor, G === 'three' && one > .9 ? 1 : 0, G === 'three' ? 1.8 : 3); if (st.tor < .003) st.tor = 0; if (st.pw < .003) st.pw = 0;
  st.tight = e(st.tight, h[0].ch ? 1 - .34 * h[0].charge : G === 'horns' ? 1.15 : 1, 4); st.field = e(st.field, G === 'horns' ? 1 : 0, G === 'horns' ? 1.5 : 4); st.trailW = e(st.trailW, G === 'point' ? 1 : 0, 4);
  st.spin += dt * (1.15 + charge * 3.4 + st.field + st.tor * 1.3 + orb * 2.2 + Math.min(st.speed, 6) * .16);
  st.pv = (st.pv || 0) * Math.exp(-dt * 2.2); st.push += st.pv * dt; st.push *= Math.exp(-dt * .9); st.shk = (st.shk || 0) * Math.exp(-rawDt * 3.4); st.shake = st.shk + charge * charge * .010; st.ab = .0012 + st.shk * .10;
  const t4 = jv(4), t8 = jv(8); st.pp = t4.map((v, i) => (v + t8[i]) / 2);
  // savurma: el hızla geçince parçacıklar o yöne dalga gibi savrulur
  gustT -= rawDt; const v = h[0].vel, vl = Math.hypot(...v); if (vl > 7.5 && gustT < 0 && st.form > .95 && st.hold === 1 && st.pw < .2) { const k = Math.min(vl, 14) * .85 / vl; st.gust = v.map(x => x * k); gustT = .8; done.add('gust'); st.pv = Math.max(st.pv, .8); }
  // parmak ucunun izi; el dururken akış parmağa sarılır, hareket edince peşinden uzar
  for (let i = 0; i < 32; i++) { const o = i * 3, r = i ? 1 - Math.exp(-dt * 30) : 1; for (let a = 0; a < 3; a++) st.trail[o + a] += ((i ? st.trail[o - 3 + a] : t8[a]) - st.trail[o + a]) * r; }
  for (let i = 0; i < 32; i++) { const w = i / 31 * .82, o = i * 3; for (let a = 0; a < 3; a++) trUp[o + a] = st.trail[o + a] + (st.C[a] - t8[a]) * w; }
  // şimşekler
  const rn = n => Math.random() * n | 0; arcT -= rawDt; if (arcT <= 0) { arcT = .045; st.arcN = 0; if (h[0].here && st.form > .95 && st.hold > .8) {
    if (both && st.form2 > .95) { const q = 3 + orb * 5 | 0; for (let i = 0; i < q; i++) if (Math.random() < .55) bolt(jv(4 + 4 * rn(5)), jv(4 + 4 * rn(5), 1), .20, 5 + orb * 6 | 0, .008); if (Math.random() < .10 + orb * .2) snd.zap(); }
    else if (G === 'two') { bolt(jv(8), jv(12), .30, 14, .013); bolt(jv(8), jv(12), .75, 8, .008); bolt(jv(7), jv(11), .6, 5, .006); bolt(jv(8), jv(5), .22, 6, .006); bolt(jv(12), jv(9), .22, 6, .006); bolt(jv(6), jv(4), .4, 4, .005); if (Math.random() < .4) snd.zap(); }
    else if (G === 'horns') { bolt(jv(8), jv(20), .5, 8, .011); if (Math.random() < .12) snd.zap(); }
    else if (G === 'pinch' && st.pw > .7) { for (let i = 0; i < 2; i++) { const a = Math.random() * 6.28; bolt(st.pp, [st.pp[0] + Math.cos(a) * .4, st.pp[1] + Math.sin(a) * .25, st.pp[2] + .1], .5, 6, .006); } }
    else if (h[0].charge > .75) { bolt(jv(rn(21)), st.C.map(c => c + (Math.random() - .5) * 2.2), .4, 7, .010); } } }
  show(!h[0].here ? 'none' : both ? 'duo' : iceWant && G === 'open' ? 'ice' : G);
  // yeni oyuncuya arada bir denemediği hareketi söyler
  if (live === 'cam' && h[0].here && !TEST) { soloT += rawDt; if (soloT > 13 && charge < .1) { soloT = 0; const n = Object.keys(TIP).find(k => !done.has(k)); if (n) { msg(TIP[n], 4500); done.add(n); } } }
  const keepTr = st.trail; st.trail = trUp; E.sim(st, Math.max(.001, Math.min(dt, .034))); st.trail = keepTr; st.kick = 0; st.pop = 0; st.gust = [0, 0, 0]; snd.tick(charging ? charge : charge * .5, both ? st.two : 0, st.tor);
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
function mini() { if (live !== 'cam') return; const w = mc.width, h = mc.height, L = h.filter(o => o.raw && handHere(o)), ok = L.length; mx.clearRect(0, 0, w, h); $('#miniT').textContent = !trk.isReady() ? 'yükleniyor' : ok ? (ok > 1 ? 'iki el' : 'el görülüyor') : 'elini göster'; $('#miniB').classList.toggle('ok', !!ok); if (!ok) return;
  mx.lineWidth = 3; mx.lineCap = mx.lineJoin = 'round'; mx.strokeStyle = 'rgba(255,255,255,.85)'; const a = trk.aspect(), k = Math.min(w / a, h), ox = (w - k * a) / 2, oy = (h - k) / 2; for (const { raw } of L) for (const b of BN) { mx.beginPath(); b.forEach((i, n) => { const x = ox + (1 - raw[i].x) * k * a, y = oy + raw[i].y * k; n ? mx.lineTo(x, y) : mx.moveTo(x, y); }); mx.stroke(); } }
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
const diag = () => `TAARRUZ ${VER} · ${new Date().toLocaleString('tr-TR')}\n${navigator.userAgent}\nekran ${innerWidth}×${innerHeight} · oran ${dpr} · ${E.info()}\n${fps.toFixed(0)} fps · ${E.count} parçacık · basamak ${lv}${locked ? ' sabit' : ''}\nel: ${trk.state} · ${trk.mode} · ${trk.rate.toFixed(0)}/sn · ${trk.ms.toFixed(0)} ms · ${trk.found}/${trk.reads} bulundu · iki el ${trk.two || 0} · video ${video.videoWidth}×${video.videoHeight}\nses ${snd.state} · hata: ${trk.err || loop.e || 'yok'}`;
$('#miniB').onclick = async () => { const d = diag(); try { await navigator.clipboard.writeText(d); msg('Tanı raporu kopyalandı', 2500); } catch (e) { msg(d, 15000); } };
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { E.resize(); settle = 1; }, 150); });
document.addEventListener('visibilitychange', () => { snd.suspend(document.hidden); if (!document.hidden && live === 'cam') video.play().catch(() => {}); });
document.addEventListener('gesturestart', e => e.preventDefault());
let lock; document.addEventListener('pointerup', async () => { try { if (!lock && navigator.wakeLock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => lock = null); } } catch (e) {} });
if ('serviceWorker' in navigator && !TEST) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
window.__t = { st, E, trk, snd, tp, diag, step, POSE, burst, get gest() { return gest; }, get charge() { return Math.max(h[0].charge, h[1].charge); }, get h() { return h; }, get live() { return live; }, set live(v) { live = v; }, frame(n, dt = 1 / 60) { for (let i = 0; i < n; i++) step(dt); E.render(st); E.gl.finish(); } };
if (!TEST) { requestAnimationFrame(loop); setTimeout(() => trk.boot(), 1200); }
document.body.classList.add('ready');
