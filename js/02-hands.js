// TAARRUZ · hands (classic script; shares the page's top-level names with the other js/ files, loaded in order)
'use strict';
// ---------------------------------------------------------------- hand tracking
let landmarker = null, camOn = false, stream = null, lastVideoTime = -1, lastDetect = 0, detecting = false;
const video = $('#cam');
let vidScaleX = 1, vidScaleY = 1;
function updateVideoScale() {
  const vw = video.videoWidth || 640, vh = video.videoHeight || 480, A = W / H, B = vw / vh;
  if (B > A) { vidScaleX = A / B; vidScaleY = 1; } else { vidScaleX = 1; vidScaleY = B / A; }
}
function mkHand() {
  return { fx: new OneEuro(), fy: new OneEuro(), fs: new OneEuro(0.8, 0.5), ftx: new OneEuro(1.2, 0.6), fty: new OneEuro(1.2, 0.6), fo: new OneEuro(1.2, 0.3), lmW: new Float32Array(42), conf: 0,
    x: 0, y: 0, size: 0.2, tipX: 0, tipY: 0, midX: 0, midY: 0, open: 1, g: 'palm', cand: '', candN: 0, seen: 0, present: false, ext: [1, 1, 1, 1], thumb: 1, pinch: 0, since: 0, prevSize: 0, grow: 0, pushUntil: 0, roll: 0, tips: new Float32Array(10), tipEm: 0 };
}
const hands = [mkHand(), mkHand()];
let nHands = 0, size0 = 0, lastHandT = 0;
let twoAng = null;

function lmToWorld(lm, out) {
  const mirror = S.facing === 'user';
  let x = mirror ? 1 - lm.x : lm.x;
  // on a tall phone screen the camera picture is cropped hard at the sides; without a cap on that stretch
  // the smallest hand tremor would throw the swords across the screen
  const gx = Math.min(1 / vidScaleX, 1.8), gy = Math.min(1 / vidScaleY, 1.8);
  const sx = (x - 0.5) * gx + 0.5, sy = (lm.y - 0.5) * gy + 0.5;
  rawS[0] = sx; rawS[1] = sy;
  // the stretch from the crop and the sensitivity multiply; together they must never shrink the
  // usable part of the picture to a patch the hand keeps falling out of
  const k = Math.min(S.sens, 2.4 / Math.max(gx, gy));
  out[0] = Math.max(-halfW * 1.15, Math.min(halfW * 1.15, (sx * 2 - 1) * halfW * k));
  out[1] = Math.max(-halfH * 1.15, Math.min(halfH * 1.15, (1 - sy * 2) * halfH * k));
}
const tmp = [0, 0], rawS = [0.5, 0.5];
// which hands to follow: both, only the biggest, or only the right or left one
function pickHands(res, L) {
  if (S.hand === 'one') { let bi = 0, bs = -1; L.forEach((lm, i) => { const s = Math.hypot(lm[9].x - lm[0].x, lm[9].y - lm[0].y); if (s > bs) { bs = s; bi = i; } }); return [L[bi]]; }
  // the hand model expects a mirrored picture; the front camera picture we give it is not mirrored, so its labels are swapped
  const want = S.hand === 'right' ? 'Left' : 'Right', HD = res.handednesses || res.handedness || [];
  const hit = L.filter((lm, i) => { const c = HD[i] && HD[i][0]; return c && c.categoryName === want; }).slice(0, 1);
  if (hit.length) return hit;
  // the label is not always right; rather than lose the hand entirely, follow the biggest one
  let bi = 0, bs = -1; L.forEach((lm, i) => { const s = Math.hypot(lm[9].x - lm[0].x, lm[9].y - lm[0].y); if (s > bs) { bs = s; bi = i; } });
  return [L[bi]];
}
let PRED = 0.03; // seconds of look-ahead, kept in step with how often the hand is actually read
function processLandmarks(res, now) {
  let L = res.landmarks || [];
  if (L.length && S.hand !== 'both') {
    HT.dropT = HT.dropT || 0;
    if (!nHands) { if (!HT.dropT) HT.dropT = now; else if (now - HT.dropT > 4000) { HT.dropT = 0; S.hand = 'both'; save(); if (window.markToggles) window.markToggles(); msg('Elini göremediğim için "Eller" ayarını ikisine birden döndürdüm.', false, 4000); } }
    else HT.dropT = 0;
  }
  if (S.hand !== 'both' && L.length) L = pickHands(res, L);
  const vw = video.videoWidth || 640, vh = video.videoHeight || 480;
  const dist = (a, b) => Math.hypot((a.x - b.x) * vw, (a.y - b.y) * vh);
  const list = L.slice(0, 2).map(lm => {
    const pc = { x: 0, y: 0 }; for (const id of [0, 5, 9, 13, 17]) { pc.x += lm[id].x / 5; pc.y += lm[id].y / 5; }
    return { lm, pc };
  });
  // keep slot assignment stable: sort by mirrored screen x when two hands
  if (list.length === 2) list.sort((a, b) => (S.facing === 'user' ? b.pc.x - a.pc.x : a.pc.x - b.pc.x));
  else if (list.length === 1 && nHands === 2) {
    lmToWorld(list[0].pc, tmp);
    const d0 = Math.hypot(tmp[0] - hands[0].x, tmp[1] - hands[0].y), d1 = Math.hypot(tmp[0] - hands[1].x, tmp[1] - hands[1].y);
    if (d1 < d0) { const h = hands[0]; hands[0] = hands[1]; hands[1] = h; }
  }
  for (let h = 0; h < 2; h++) {
    const hs = hands[h];
    if (h >= list.length) { if (hs.present && now - hs.seen > 350) { hs.present = false; } continue; }
    const { lm, pc } = list[h];
    const dts = hs.present ? (now - hs.seen) / 1000 : 0;
    if (!hs.present) { hs.fx.reset(); hs.fy.reset(); hs.fs.reset(); hs.ftx.reset(); hs.fty.reset(); hs.fo.reset(); hs.since = now; hs.grow = 0; hs.prevSize = 0; }
    lmToWorld(pc, tmp); if (calib.on) calibSample(rawS[0], rawS[1]); hs.fx.f(tmp[0], dts); hs.fy.f(tmp[1], dts); hs.x = hs.fx.ahead(PRED); hs.y = hs.fy.ahead(PRED);
    lmToWorld(lm[8], tmp); hs.ftx.f(tmp[0], dts); hs.fty.f(tmp[1], dts); hs.tipX = hs.ftx.ahead(PRED); hs.tipY = hs.fty.ahead(PRED);
    for (let q = 0; q < 21; q++) { lmToWorld(lm[q], tmp); hs.lmW[q * 2] = tmp[0]; hs.lmW[q * 2 + 1] = tmp[1]; }
    { const hd = res.handedness && res.handedness[(res.landmarks || []).indexOf(lm)]; const sc = hd && hd[0] ? hd[0].score : 0.9; hs.conf += (sc - hs.conf) * 0.3; }
    const m = { x: (lm[8].x + lm[12].x) / 2, y: (lm[8].y + lm[12].y) / 2 }; lmToWorld(m, tmp); hs.midX = tmp[0]; hs.midY = tmp[1];
    for (let f = 0; f < 5; f++) { lmToWorld(lm[4 + f * 4], tmp); hs.tips[f * 2] = tmp[0]; hs.tips[f * 2 + 1] = tmp[1]; }
    // hand roll on screen: wrist to the middle knuckle, 0 when the fingers point up
    { const mir = S.facing === 'user' ? -1 : 1, ra = Math.atan2((lm[9].x - lm[0].x) * vw * mir, -(lm[9].y - lm[0].y) * vh); let dr = ra - hs.roll; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); hs.roll += dr * (hs.present ? 0.35 : 1); }
    const sz = dist(lm[0], lm[9]) / Math.min(vw, vh);
    hs.size = hs.fs.f(sz, dts);
    // push toward the screen: hand size grows fast
    if (hs.prevSize && dts > 0) { const rate = (hs.size - hs.prevSize) / hs.prevSize / dts; hs.grow += (rate - hs.grow) * Math.min(1, dts * 12); }
    hs.prevSize = hs.size;
    // finger extension
    const tips = [8, 12, 16, 20], pips = [6, 10, 14, 18], mcps = [5, 9, 13, 17];
    let open = 0;
    // 3D bend at the finger joints: a straight finger stays "out" even when it points at the camera
    const vec = (a, b) => [(lm[b].x - lm[a].x) * vw, (lm[b].y - lm[a].y) * vh, ((lm[b].z || 0) - (lm[a].z || 0)) * vw];
    const cosv = (u, v) => (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (Math.hypot(u[0], u[1], u[2]) * Math.hypot(v[0], v[1], v[2]) + 1e-6);
    for (let f = 0; f < 4; f++) {
      const dT = dist(lm[0], lm[tips[f]]), dM = dist(lm[0], lm[mcps[f]]), dP = dist(lm[0], lm[pips[f]]);
      const r = dT / Math.max(1, dM);
      const a = vec(mcps[f], pips[f]), b = vec(pips[f], pips[f] + 1), c = vec(pips[f] + 1, tips[f]);
      const straight = Math.min(cosv(a, b), cosv(b, c));
      if (hs.ext[f]) hs.ext[f] = (straight > 0.3 || (r > 1.32 && dT > dP * 1.02)) && !(straight < 0.1 && r < 1.2) ? 1 : 0;
      else hs.ext[f] = (straight > 0.72 && r > 1.05) || (r > 1.5 && dT > dP * 1.02 && straight > 0.4) ? 1 : 0;
      open += Math.max(0, Math.min(1, (r - 1.05) / 0.75));
    }
    hs.open = hs.fo.f(open / 4, dts);
    const [ix, mi, ri, pi] = hs.ext, cnt = ix + mi + ri + pi;
    // thumb out (thumbs up / shaka) and thumb-index pinch (OK sign), with hysteresis
    const hsz = Math.max(1, dist(lm[0], lm[9]));
    const t9 = dist(lm[4], lm[9]) / hsz, t5 = dist(lm[4], lm[5]) / hsz;
    hs.thumb = hs.thumb ? (t9 > 0.55 && t5 > 0.42 ? 1 : 0) : (t9 > 0.68 && t5 > 0.5 ? 1 : 0);
    const pr48 = dist(lm[4], lm[8]) / hsz;
    hs.pinch = hs.pinch ? (pr48 < 0.42 ? 1 : 0) : (pr48 < 0.3 ? 1 : 0);
    let g;
    if (hs.pinch && mi && ri) g = 'ok';
    else if (cnt === 4) g = 'palm';
    else if (ix && mi && ri && !pi) g = hs.thumb ? 'palm' : 'three';
    else if (cnt === 0) g = hs.thumb ? 'thumb' : 'fist';
    else if (!ix && !mi && !ri && pi) g = hs.thumb ? 'shaka' : 'fist';
    else if (ix && !mi && !ri && !pi) g = 'point';
    else if (ix && mi && !ri && !pi) g = 'sword';
    else if (ix && pi && !mi && !ri) g = 'rock';
    else if (cnt >= 3) g = 'palm';
    else g = hs.g;
    hs.feat = handFeat(lm, vw, vh);
    if (TEACH.n) { const k = knnGesture(hs.feat); if (k) g = k; }
    if (TEACH.rec) teachSample(hs.feat);
    // a new gesture must hold steady for a moment before it takes over (longer between look-alike pairs)
    if (!hs.present) { hs.g = g; hs.cand = g; hs.candN = 0; hs.candT = now; }
    else if (g !== hs.g) {
      if (g !== hs.cand) { hs.cand = g; hs.candN = 0; hs.candT = now; }
      hs.candN++;
      const pair = hs.g + '>' + g, tricky = /^(point>fist|fist>point|point>thumb|thumb>point|fist>thumb|thumb>fist|sword>three|three>sword|three>palm|palm>three|ok>palm|palm>ok)$/.test(pair);
      if (hs.candN >= 3 && now - hs.candT >= (tricky ? 280 : 170)) hs.g = g;
    } else { hs.cand = g; hs.candN = 0; hs.candT = now; }
    if (hs.g === 'palm' && hs.grow > 1.3 && now - hs.since > 400 && now > hs.pushUntil) { hs.pushUntil = now + 900; hs.pushFire = true; hs.pushPw = hs.grow; }
    hs.present = true; hs.seen = now;
    if (h === 0) { if (!size0) size0 = sz; else size0 += (sz - size0) * Math.min(1, dts / 7); }
  }
  nHands = (hands[0].present ? 1 : 0) + (hands[1].present ? 1 : 0);
  if (nHands) lastHandT = now;
}

let touch = { active: false, x: 0, y: 0, hold: false, rainUntil: 0, throwUntil: 0, release: 0, pts: new Map(), pinch0: 0, ang0: 0, scale: 1, lastTap: 0, downT: 0, moved: false };

let prevAX = 0, prevAY = 0, prevOpen = 1, prevTwoD = 0, lastClap = 0;
const kb = { key: '', until: 0 };
function updateControl(dt, now) {
  let desired = null; // {key,x,y,z,scale,fist,ringR}
  const h0 = hands[0], h1 = hands[1];
  if (camOn && nHands >= 2 && h0.present && h1.present) {
    const dx = h1.x - h0.x, dy = h1.y - h0.y, d = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx);
    if (twoAng !== null) { let da = ang - twoAng; da = Math.atan2(Math.sin(da), Math.cos(da)); ctl.rollV += da / Math.max(dt, 1e-3) * 0.35; ctl.rollV = Math.max(-9, Math.min(9, ctl.rollV)); }
    twoAng = ang;
    const bothFist = h0.g === 'fist' && h1.g === 'fist';
    const open = (h0.open + h1.open) / 2;
    // clap: hands meet fast -> burst
    if (prevTwoD > 0 && dt > 0 && (prevTwoD - d) / dt > 7 * worldScale && d < 1.1 * worldScale && now - lastClap > 900) { lastClap = now; nova(1.2); fxBurst((h0.x + h1.x) / 2, (h0.y + h1.y) / 2, 0.8); releaseSound(0.6); }
    prevTwoD = d;
    if (h0.g === 'palm' && h1.g === 'palm') {
      desired = { key: 'sigil', x: (h0.x + h1.x) / 2, y: (h0.y + h1.y) / 2, z: 0, scale: Math.max(0.35, Math.min(2.6, d / (2 * R) * 1.25)), fist: 0 };
    } else if (h0.g === 'point' && h1.g === 'point') {
      const rp = 1 - Math.exp(-dt * 26);
      ctl.bx0 += (h0.tipX - ctl.bx0) * rp; ctl.by0 += (h0.tipY - ctl.by0) * rp; ctl.bx1 += (h1.tipX - ctl.bx1) * rp; ctl.by1 += (h1.tipY - ctl.by1) * rp;
      desired = { key: 'beam', x: (h0.tipX + h1.tipX) / 2, y: (h0.tipY + h1.tipY) / 2, z: 0, scale: 1, fist: 0 };
    } else desired = { key: 'two', x: (h0.x + h1.x) / 2, y: (h0.y + h1.y) / 2, z: 0, scale: Math.max(0.25, Math.min(3.2, d / (2 * R))) * (bothFist ? 0.45 : 0.75 + 0.35 * open), fist: bothFist ? 1 : 0 };
    const dOpen = Math.abs(open - prevOpen) / Math.max(dt, 1e-3); prevOpen = open;
    ctl.energy = Math.max(ctl.energy, Math.min(1.5, dOpen * 0.35));
  } else if (camOn && nHands >= 1) {
    twoAng = null; prevTwoD = 0;
    const h = h0.present ? h0 : h1;
    const sf = size0 ? Math.max(0.45, Math.min(2.3, Math.pow(h.size / size0, 1.4))) : 1;
    const dOpen = Math.abs(h.open - prevOpen) / Math.max(dt, 1e-3); prevOpen = h.open;
    ctl.energy = Math.max(ctl.energy, Math.min(1.2, dOpen * 0.3));
    if (h.pushFire) { h.pushFire = false; if (h.g === 'palm') throwLaunch(h.x, h.y, 0, 1, 0.5 + Math.min(0.5, (h.pushPw - 1.3) * 0.5), true); }
    if (h.g === 'point') desired = { key: 'point', x: h.tipX, y: h.tipY, z: 0, scale: sf, fist: 0 };
    else if (h.g === 'sword') desired = { key: 'sword', x: h.midX, y: h.midY, z: 0, scale: sf, fist: 0, ringR: 1.05 * sf };
    else if (h.g === 'palm') desired = { key: 'shield', x: h.x, y: h.y, z: 0, scale: sf, fist: 0, ang: -h.roll };
    else if (h.g === 'thumb') desired = { key: 'rain', x: h.x, y: h.y, z: 0, scale: 1, fist: 0 };
    else if (h.g === 'ok') desired = { key: 'wall', x: h.x, y: h.y, z: 0, scale: sf, fist: 0 };
    else if (h.g === 'three') desired = { key: 'wings', x: h.x, y: h.y, z: 0, scale: sf, fist: 0 };
    else if (h.g === 'shaka') desired = { key: 'storm', x: h.x, y: h.y, z: 0, scale: 1, fist: 0 };
    else if (h.g === 'fist') desired = { key: 'fist', x: h.x, y: h.y, z: 0, scale: 0.3 * sf, fist: 1 };
    else desired = { key: 'palm', x: h.x, y: h.y, z: 0, scale: sf * 0.95, fist: 0 }; // rock sign: the chosen shape
  } else if (now < kb.until && !touch.active) {
    twoAng = null;
    desired = { key: kb.key, x: ctl.cx * 0.9, y: ctl.cy * 0.9, z: 0, scale: kb.key === 'fist' ? 0.3 : 1, fist: kb.key === 'fist' ? 1 : 0, ringR: 1.05, ang: 0 };
  } else if (touch.active || now < touch.rainUntil) {
    twoAng = null;
    if (touch.pts.size >= 3) desired = { key: 'storm', x: touch.x, y: touch.y, z: 0, scale: 1, fist: 0 };
    else if (now < touch.rainUntil) desired = { key: 'rain', x: touch.x, y: touch.y, z: 0, scale: 1, fist: 0 };
    else if (touch.pts.size >= 2) desired = { key: game.on && game.phase === 'play' ? 'shield' : 'two', x: touch.x, y: touch.y, z: 0, scale: touch.scale, fist: 0 };
    else if (touch.hold) desired = { key: 'fist', x: touch.x, y: touch.y, z: 0, scale: 0.3, fist: 1 };
    else desired = { key: 'point', x: touch.x, y: touch.y, z: 0, scale: 1, fist: 0 };
  } else if (now - touch.release < 1600) {
    desired = { key: 'palm', x: touch.x, y: touch.y, z: 0, scale: touch.scale, fist: 0, slow: true };
  } else if (camOn && now - lastHandT < 900) {
    desired = null; // brief loss: hold the last pose
  } else {
    twoAng = null;
    const gk = game.on && game.phase === 'play'; desired = { key: 'none', x: gk ? ctl.cx : 0, y: gk ? ctl.cy : 0, z: 0, scale: touch.scale || 1, fist: 0, slow: true };
  }
  // while the look picker is open, the shape floats above it so you see what you pick
  // with the look or the settings panel open, the shape floats above it so every change is visible
  if (desired && (desired.key === 'none' || desired.slow) && sheetOpen && ($('#shPal').classList.contains('show') || $('#shSet').classList.contains('show'))) { desired.y = halfH * 0.42; desired.x = 0; desired.slow = false; }
  if (desired) {
    setModeKey(TH.on ? 'throw' : desired.key);
    const tracked = desired.key !== 'none' && !desired.slow;
    const rp = 1 - Math.exp(-dt * (tracked ? 26 : 2.2));
    ctl.cx += (desired.x - ctl.cx) * rp; ctl.cy += (desired.y - ctl.cy) * rp; ctl.cz += (desired.z - ctl.cz) * rp;
    ctl.scale += (desired.scale - ctl.scale) * (1 - Math.exp(-dt * 9));
    ctl.fist += (desired.fist - ctl.fist) * (1 - Math.exp(-dt * 6));
    if (desired.ringR) ctl.ringR += (desired.ringR - ctl.ringR) * (1 - Math.exp(-dt * 8));
    if (desired.ang !== undefined) { let d = desired.ang - ctl.shAng; d = Math.atan2(Math.sin(d), Math.cos(d)); ctl.shAng += d * (1 - Math.exp(-dt * 10)); }
  }
  // energy from anchor speed
  const vx = (ctl.cx - prevAX) / Math.max(dt, 1e-3), vy = (ctl.cy - prevAY) / Math.max(dt, 1e-3);
  prevAX = ctl.cx; prevAY = ctl.cy;
  const sp = Math.hypot(vx, vy) / worldScale;
  ctl.energy = Math.max(ctl.energy * Math.exp(-dt * 1.4), Math.min(1.5, sp / 9));
  pushHist(now, ctl.cx, ctl.cy, ctl.cz);
  ctl.charge = modeKey === 'fist' ? Math.min(1, ctl.charge + dt / 1.5) : ctl.charge * Math.exp(-dt * 3);
  if (modeKey === 'point') detectCircle(now);
  runeTrack(dt, now);
}

async function loadVision() {
  let lastErr;
  for (const base of MP_URLS) {
    try {
      const mod = await import(`${base}/vision_bundle.mjs`);
      return { mod, wasm: `${base}/wasm` };
    } catch (e) { lastErr = e; }
  }
  throw lastErr;
}
// GPU is tried first unless it was slow to start last time on this device or the address says ?delegate=cpu;
// the landmarker gets its own canvas (needed on some iPhones) and is rebuilt if that canvas loses its GPU context
const HT = { del: '', initMs: 0, ms: 0, errs: 0, lost: false, slowN: 0, rebuilding: false };
// Hand reading beside the page instead of inside it. Everything here is written so that any failure
// ends up back on the page's own thread rather than leaving the player with no hand at all.
const HW = { w: null, ready: false, busy: false, seq: 0, sentAt: 0, dead: false, tried: false };
function wantHands() { return S.hand === 'one' ? 1 : 2; }
function workerStart() {
  if (HW.tried || HW.dead || window.__testVision || typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' || !self.createImageBitmap) return;
  HW.tried = true;
  let w;
  try { w = new Worker('js/worker-hands.js', { type: 'module' }); } catch (e) { HW.dead = true; return; }
  HW.w = w;
  const giveUp = setTimeout(() => { if (!HW.ready) workerDrop('açılmadı'); }, 9000);
  w.onerror = () => workerDrop('hata');
  w.onmessage = ev => {
    const m = ev.data;
    if (m.type === 'ready') { clearTimeout(giveUp); HW.ready = true; HW.busy = false; HT.del = m.delegate; if (m.initMs) HT.initMs = m.initMs; HT.n = 0; HT.ms = 0; prepShow(false); }
    else if (m.type === 'res') {
      HW.busy = false;
      const ms = performance.now() - HW.sentAt; HT.ms = HT.n ? HT.ms + (ms - HT.ms) * 0.15 : ms; HT.n++; HT.errs = 0;
      afterResult(m, performance.now());
    } else if (m.type === 'error') { HW.busy = false; if (!HW.ready || ++HT.errs >= 3) workerDrop('hata: ' + m.msg); }
  };
  const M = lsGet('kf-delms', {});
  const delegate = (M.gpuFail || 0) >= 2 ? 'CPU' : !M.GPU ? 'GPU' : !M.CPU ? (M.GPU < 40 ? 'GPU' : 'CPU') : M.GPU <= M.CPU ? 'GPU' : 'CPU';
  w.postMessage({ cmd: 'init', bases: window.__mpBases || MP_URLS, model: MODEL_URL, numHands: HT.want = wantHands(), delegate });
}
function workerDrop(why) {
  if (HW.w) { try { HW.w.terminate(); } catch (e) {} }
  HW.w = null; HW.ready = false; HW.busy = false; HW.dead = true;
  console.warn('hand worker dropped:', why);
  if (camOn && !landmarker) {
    initHands().then(() => prepShow(false))
      .catch(e => { console.error(e); prepShow(false); msg('El algılama yüklenemedi. İnternet bağlantını kontrol et. Dokunarak oynayabilirsin.', true, 7000); });
  } else prepShow(false);
}
async function initHands(force) {
  // tools/hand-test.py feeds synthetic landmarks through this, so gestures and tracking can be tested without the camera model
  if (window.__testVision) { landmarker = window.__testVision(); HT.del = 'TEST'; HT.errs = 0; HT.lost = false; HT.n = 0; HT.ms = 0; return; }
  const { mod, wasm } = await loadVision();
  const fileset = await mod.FilesetResolver.forVisionTasks(wasm);
  let want = force || (new URLSearchParams(location.search).get('delegate') || '').toUpperCase();
  // the engine is chosen by measurement on this phone: the GPU is tried until it has a time, then the faster one wins
  if (want !== 'CPU' && want !== 'GPU') { const M = lsGet('kf-delms', {}); want = (M.gpuFail || 0) >= 2 ? 'CPU' : !M.GPU ? 'GPU' : !M.CPU ? (M.GPU < 30 ? 'GPU' : 'CPU') : M.GPU <= M.CPU ? 'GPU' : 'CPU'; }
  const mk = async d => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 1;
    cv.addEventListener('webglcontextlost', ev => { ev.preventDefault(); HT.lost = true; });
    const t0 = performance.now();
    const lm = await mod.HandLandmarker.createFromOptions(fileset, { baseOptions: { modelAssetPath: MODEL_URL, delegate: d }, canvas: cv, runningMode: 'VIDEO', numHands: HT.want = (S.hand === 'one' ? 1 : 2),
      minHandDetectionConfidence: 0.55, minHandPresenceConfidence: 0.5, minTrackingConfidence: 0.5 });
    HT.del = d; HT.initMs = performance.now() - t0; return lm;
  };
  try { landmarker = await mk(want); }
  catch (e) { console.warn(want + ' delegate failed', e); if (want === 'GPU') { const M = lsGet('kf-delms', {}); M.gpuFail = (M.gpuFail || 0) + 1; lsSet('kf-delms', M); } landmarker = await mk(want === 'GPU' ? 'CPU' : 'GPU'); }
  // a GPU start that kept the screen waiting for long is remembered, the next launch starts on the CPU
  try { localStorage.removeItem('kf-del'); } catch (e) {}
  HT.errs = 0; HT.lost = false; HT.slowN = 0; HT.n = 0; HT.ms = 0;
}
function retargetHands(why) {
  if (HW.ready && HW.w) { HT.want = wantHands(); HW.busy = false; HW.w.postMessage({ cmd: 'rebuild', model: MODEL_URL, numHands: HT.want, delegate: HT.del || 'GPU' }); if (why) msg(why, false, 2400); return true; }
  return false;
}
async function rebuildHands(d, why) {
  if (!d && retargetHands(why)) return;
  if (HT.rebuilding) return; HT.rebuilding = true;
  try { if (landmarker) landmarker.close(); } catch (e) {}
  landmarker = null;
  prepShow(true);
  try { await initHands(d); prepShow(false); if (why) msg(why, false, 2400); } catch (e) { console.error(e); prepShow(false); msg('El algılama yeniden başlatılamadı. Sayfayı yenile.', true, 6000); }
  HT.rebuilding = false;
}

function detect(now) {
  if (!camOn || video.readyState < 2) return;
  if (HW.ready) {
    // beside the page: a new frame goes as soon as the last answer is back, so the hand is read
    // as fast as the phone can manage without ever holding up the picture
    if (HW.busy) { if (now - HW.sentAt > 4000) workerDrop('yanıt yok'); return; }
    if (now - lastDetect < 22 || video.currentTime === lastVideoTime) return;
    lastVideoTime = video.currentTime; lastDetect = now; HW.busy = true; HW.sentAt = performance.now();
    PRED = Math.min(0.08, Math.max(0.025, HT.ms * 0.0006));
    const vw = video.videoWidth || 320, vh = video.videoHeight || 240, tw = isMobile ? 288 : 384;
    const o = vw > tw ? { resizeWidth: tw, resizeHeight: Math.round(vh * tw / vw), resizeQuality: 'low' } : undefined;
    const send = bm => { if (!HW.w) { bm.close(); return; } HW.bmFail = 0; HW.w.postMessage({ cmd: 'frame', bitmap: bm, ts: HW.seq += 33, seq: HW.seq }, [bm]); };
    createImageBitmap(video, o)
      .catch(() => createImageBitmap(video))      // some browsers refuse the resize options
      .then(send)
      .catch(() => { HW.busy = false; if ((HW.bmFail = (HW.bmFail || 0) + 1) > 5) workerDrop('kare alınamadı'); });
    return;
  }
  if (!landmarker || video.currentTime === lastVideoTime) return;
  // never let tracking eat the frame: a slow engine is asked less often, the filters' look-ahead covers the gap
  const seeking = !nHands && now - (HT.sawT || 0) > 1500;
  const share = HT.ms > 28 ? 3.6 : 2.2;   // a slow engine gets about a quarter of the time, not half
  const gap = seeking ? Math.max(100, HT.ms * 3.6) : Math.max(isMobile ? 28 : 16, HT.ms * share);
  if (now - lastDetect < Math.min(220, gap)) return;
  PRED = Math.min(0.1, Math.max(0.03, (now - lastDetect) * 0.0005));
  lastVideoTime = video.currentTime; lastDetect = now;
  if (HT.lost) { HT.lost = false; rebuildHands('', 'El algılama yeniden başlatıldı.'); return; }
  try {
    const t0 = performance.now();
    const res = landmarker.detectForVideo(video, now);
    const ms = performance.now() - t0; HT.ms = HT.n ? HT.ms + (ms - HT.ms) * 0.1 : ms; HT.errs = 0;
    // after 150 frames this engine's time is stored; if the other engine was never measured on this phone it gets one try now
    if (++HT.n === 150) {
      const M = lsGet('kf-delms', {}); M[HT.del] = Math.round(HT.ms); lsSet('kf-delms', M);
      const other = HT.del === 'GPU' ? 'CPU' : 'GPU';
      if (!M[other] && !(other === 'GPU' && (M.gpuFail || 0) >= 2) && HT.ms > 18) { rebuildHands(other, 'El takibi bu telefonda daha hızlı mı diye diğer motor deneniyor…'); return; }
      if (M[other] && M[other] < HT.ms * 0.8) { rebuildHands(other, 'El takibi daha hızlı motora geçti.'); return; }
    }
    afterResult(res, now);
  } catch (e) { console.warn(e); if (++HT.errs >= 3) { HT.errs = 0; rebuildHands('', 'El algılama yeniden başlatıldı.'); } }
}
// Tracking that keeps getting slower is usually the phone warming up: the graphics engine degrades
// while the processor one stays flat. Three things are tried in turn, cheapest first, before the player
// is ever asked to give something up.
function slowTracking(now) {
  if (++HT.slowN < 90 || now - (HT.fixT || 0) < 20000) return;
  HT.slowN = 0; HT.fixT = now;
  // 1. a smaller camera picture costs nothing visible
  if (!HT.small && stream) {
    HT.small = true;
    const t = stream.getVideoTracks()[0];
    if (t && t.applyConstraints) { t.applyConstraints({ width: { ideal: 256 }, height: { ideal: 192 } }).then(() => setTimeout(updateVideoScale, 300)).catch(() => {}); return; }
  }
  // 2. the engine that was fast when cool may now be the slow one
  const M = lsGet('kf-delms', {}), other = HT.del === 'GPU' ? 'CPU' : 'GPU';
  if ((HT.switches || 0) < 2 && M[other] && M[other] < HT.ms * 0.9 && !(other === 'GPU' && (M.gpuFail || 0) >= 2)) {
    HT.switches = (HT.switches || 0) + 1;
    rebuildHands(other, 'El takibi daha serin çalışan motora geçti.');
    return;
  }
  // 3. only now ask: looking for one hand skips the costly search the model runs while a hand is missing
  if (HT.want === 2 && now - (HT.tipT || 0) > 180000) { HT.tipT = now;
    msg('El takibi bu telefonda ağır çalışıyor. Ayar > El ve ekran > "Eller" düğmesinden "tek"i seçersen oyun belirgin akıcılaşır.', false, 8000); }
}
function afterResult(res, now) {
  processLandmarks(res, now);
  if (HT.ms > 34 && !HW.ready) slowTracking(now); else HT.slowN = 0;
  if (nHands) {
    HT.sawT = now;
    if (S.magic < 0.02 && now - (HT.blindT || 0) > 45000) { HT.blindT = now; msg('Elini görüyorum ama "Büyü halkaları" ayarı kapalı: kalkan, mühür ve mandala çizilmiyor. Ayar > Büyü bölümünden aç.', false, 8000); }
  } else if (HT.sawT === undefined) HT.sawT = now;
  else if (now - HT.sawT > 9000 && now - (HT.hintT || 0) > 30000) { HT.hintT = now;
    msg('Elini göremiyorum. Avuç içini kameraya dönük tut, kolunu uzat, oda aydınlık olsun. Kamera açık ve ' + HT.del + ' motoru çalışıyor.', false, 8000); }
}
let prepGuard = 0;
function prepShow(on) {
  clearTimeout(prepGuard);
  if (on) prepGuard = setTimeout(() => prepShow(false), 16000);   // never leave the player staring at it
  let el = $('#prep');
  if (!el) { el = document.createElement('div'); el.id = 'prep'; el.className = 'prep'; el.innerHTML = '<div class="prepRing"><i></i><i></i><i></i></div><p>Büyü çemberi hazırlanıyor…</p><small>İlk açılışta birkaç saniye sürebilir. Bu arada dokunarak oynayabilirsin.</small>'; document.body.appendChild(el); }
  el.classList.toggle('show', !!on);
  if (on) hideMsg();
}

async function startCamera() {
  // iPhone home screen apps ask for the camera again on every new stream, so one stream is kept for the whole launch and only paused
  if (stream && stream.getVideoTracks().some(t => t.readyState === 'live')) {
    stream.getVideoTracks().forEach(t => { t.enabled = true; });
    try { await video.play(); } catch (e) {}
    camOn = true; $('#bCam').classList.add('on'); document.body.classList.add('cam');
    if (!landmarker) { try { await initHands(); } catch (e) { console.error(e); camPause(); msg('El algılama yüklenemedi. İnternet bağlantını kontrol et. Dokunarak oynayabilirsin.', true, 7000); return false; } }
    msg('El takibi yeniden açık ✋', false, 1800); return true;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    msg('Bu tarayıcı kameraya erişemiyor. Safari veya Chrome ile, https bağlantısından aç.', true, 6000); return false;
  }
  msg('Kamera açılıyor…', false, 0);
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: S.facing, width: { ideal: isMobile ? 384 : 640 }, height: { ideal: isMobile ? 288 : 480 }, frameRate: { ideal: 30, max: 60 } } });
  } catch (e) {
    const n = e && e.name;
    if (n === 'NotAllowedError' || n === 'SecurityError') msg('Kamera izni verilmedi. Ayarlar > Safari > Kamera bölümünden izin verip tekrar dene. Bu arada dokunarak oynayabilirsin.', true, 8000);
    else if (n === 'NotFoundError' || n === 'OverconstrainedError') msg('Kamera bulunamadı. Dokunarak oynayabilirsin.', true, 6000);
    else if (n === 'NotReadableError') msg('Kamera başka bir uygulama tarafından kullanılıyor.', true, 6000);
    else msg('Kamera açılamadı: ' + (e && e.message || n), true, 6000);
    return false;
  }
  video.srcObject = stream;
  stream.getVideoTracks().forEach(t => t.addEventListener('ended', () => { if (camOn) { stopCamera(); msg('Kamera kapandı. Menüdeki El takibi düğmesiyle yeniden açabilirsin, bu arada dokunarak oynayabilirsin.', true, 7000); } }));
  try { await video.play(); } catch (e) {}
  await new Promise(r => video.readyState >= 2 ? r() : video.addEventListener('loadeddata', r, { once: true }));
  updateVideoScale();
  camOn = true; $('#bCam').classList.add('on'); document.body.classList.add('cam');
  workerStart();
  if (HW.w && !HW.ready) prepShow(true);          // it loads beside us; the ring comes down when it is up
  else if (!landmarker) {
    prepShow(true);
    try { await initHands(); }
    catch (e) { console.error(e); prepShow(false); stopCamera(); msg('El algılama yüklenemedi. İnternet bağlantını kontrol et. Dokunarak oynayabilirsin.', true, 7000); return false; }
    prepShow(false);
  }
  if (!tutMaybe()) msg('Elini kameraya göster ✋', false, 2600);
  return true;
}
// pause hand tracking but keep the stream, so turning it back on never asks for the camera again
function camPause() {
  camOn = false; $('#bCam').classList.remove('on'); document.body.classList.remove('cam');
  if (stream) stream.getVideoTracks().forEach(t => { t.enabled = false; });
  hands.forEach(h => { h.present = false; }); nHands = 0;
}
function stopCamera() {
  camOn = false; $('#bCam').classList.remove('on'); document.body.classList.remove('cam');
  if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
  video.pause(); video.srcObject = null;
  hands.forEach(h => { h.present = false; }); nHands = 0;
}
