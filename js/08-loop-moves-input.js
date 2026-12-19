// TAARRUZ · loop-moves-input (classic script; shares the page's top-level names with the other js/ files, loaded in order)
'use strict';
// ---------------------------------------------------------------- main loop
let last = 0, lastInteract = performance.now(), idleSkip = false, frameN = 0;
// ---------------------------------------------------------------- hand moves: a real throw, and one power of its own for every gesture
// throw: close the hand, swing and open it (or push the open palm at the screen): a short draw-back, then a comet leaves the hand
// in the swing's direction, as strong as the swing was fast, bends a little toward the seal nearest its line and bursts on impact
const TH = { on: false, fired: false, t: 0, x: 0, y: 0, x0: 0, y0: 0, dx: 0, dy: 1, vx: 0, vy: 0, pw: 0, push: false, tr: [], hits: 0, pierce: 1, lock: null, hitSet: null, blown: false };
const TH_WIND = 0.09;
const MV = { key: 'none', shieldT: -9, rainT: 0, stormT: 0, flapP: 0, flapT: -9, bladeS: -9, beamS: -9, magT: 0, wallS: -9, orb: 0, inflow: 0,
  streaks: [], strikes: [], gusts: [], links: [] };
// fastest swing of the hand in the last 0.4 s, in world units per second
function handVel(now) {
  let best = 0, bx = 0, by = 0, i = hHead;
  for (let n = 0; n < hLen - 2; n++) {
    if (now - hT[i] > 400) break;
    let m = i, k = n;
    while (k < hLen - 1 && hT[i] - hT[m] < 60) { m = (m - 1 + HIST) % HIST; k++; }
    const d = (hT[i] - hT[m]) / 1000;
    if (d > 0.02) { const vx = (hX[i] - hX[m]) / d, vy = (hY[i] - hY[m]) / d, s = Math.hypot(vx, vy); if (s > best) { best = s; bx = vx; by = vy; } }
    i = (i - 1 + HIST) % HIST;
  }
  return [bx, by, best];
}
function throwLaunch(x, y, dx, dy, pw, push = false) {
  if (TH.on && TH.t < 0.3) return;
  if (TH.on) throwEnd();
  const l = Math.hypot(dx, dy) || 1;
  let ux = dx / l, uy = dy / l, lock = null;
  if (gamePlaying()) { // aim help: the seal closest to the line of the throw (the nearest one for a push)
    const cands = game.targets.filter(T => !T.runeOnly); if (game.boss) cands.push(game.boss);
    let bs = 1e9;
    for (const T of cands) {
      const tx = T.x - x, ty = T.y - y, d = Math.hypot(tx, ty) || 1, cs = (tx * ux + ty * uy) / d;
      if (!push && cs < 0.8) continue;
      const s = push ? d : d * (2.2 - 1.2 * cs);
      if (s < bs) { bs = s; lock = T; }
    }
    if (push && lock) { const tx = lock.x - x, ty = lock.y - y, d = Math.hypot(tx, ty) || 1; ux = tx / d; uy = ty / d; }
  }
  if (push && !lock) { const tx = -x * 0.5, ty = halfH * 0.35 - y, d = Math.hypot(tx, ty) || 1; ux = tx / d; uy = ty / d; }
  pw = Math.max(0.15, Math.min(1, pw));
  const sp = (11 + 15 * pw) * worldScale;
  Object.assign(TH, { on: true, fired: false, t: 0, x, y, x0: x, y0: y, dx: ux, dy: uy, vx: ux * sp, vy: uy * sp, pw, push, tr: [], hits: 0, pierce: pw > 0.7 ? 3 : pw > 0.4 ? 2 : 1, lock, hitSet: new Set(), blown: false });
  sndAt = x; whoosh(0.16, 0.1, 380, 1300); whoosh(0.5 + 0.35 * pw, 0.45 + 0.25 * pw, 3600, 190, TH_WIND * 0.8); boom(0.08 + 0.12 * pw, 125); crackle(0.07 + 0.08 * pw, 0.35, 16, 2); blades(0.08 + 0.08 * pw, 5); sndAt = null;
  buzz(Math.round(12 + 20 * pw)); ctl.energy = 1.5; ctl.charge = 0;
}
function throwTick(dt) {
  if (!TH.on) return;
  TH.t += dt;
  if (TH.t < TH_WIND) { const b = Math.sin(TH.t / TH_WIND * Math.PI) * 0.45 * worldScale; TH.x = TH.x0 - TH.dx * b; TH.y = TH.y0 - TH.dy * b; return; } // draw-back
  if (!TH.fired) { TH.fired = true; TH.x = TH.x0; TH.y = TH.y0; TH.tr.length = 0; if (S.shake) FX.shake = Math.max(FX.shake, 0.1 + 0.2 * TH.pw); }
  const L = TH.lock;
  if (L && (L === game.boss || game.targets.includes(L))) {
    const sp = Math.hypot(TH.vx, TH.vy), tx = L.x - TH.x, ty = L.y - TH.y, d = Math.hypot(tx, ty) || 1, k = Math.min(1, dt * (3 + 5 * TH.pw));
    TH.vx += (tx / d * sp - TH.vx) * k; TH.vy += (ty / d * sp - TH.vy) * k;
  } else { TH.lock = null; TH.vy -= (TH.push ? 0 : 1.4) * worldScale * dt; }
  const dr = Math.exp(-dt * 0.5); TH.vx *= dr; TH.vy *= dr;
  TH.x += TH.vx * dt; TH.y += TH.vy * dt;
  TH.tr.push(TH.x, TH.y); if (TH.tr.length > 30) TH.tr.splice(0, 2);
  if (Math.random() < 0.9) { const a = Math.random() * TAU, s = (30 + Math.random() * 90) * fxPr; addSpark(toSX(TH.x), toSY(TH.y), -TH.vx / halfW * 40 * fxPr + Math.cos(a) * s, TH.vy / halfH * 40 * fxPr + Math.sin(a) * s, 0.25 + Math.random() * 0.3, 0.7); }
  if (gamePlaying()) {
    const hr = (0.35 + 0.3 * TH.pw) * worldScale;
    for (const T of game.targets) { if (TH.hitSet.has(T) || Math.hypot(T.x - TH.x, T.y - TH.y) > T.r + hr) continue; TH.hitSet.add(T); throwHit(T, false); if (TH.hits >= TH.pierce) break; }
    const B = game.boss; if (B && !TH.hitSet.has(B) && TH.hits < TH.pierce && Math.hypot(B.x - TH.x, B.y - TH.y) < B.r + hr) { TH.hitSet.add(B); throwHit(B, true); TH.hits = TH.pierce; }
    for (const b of game.bolts) if (b.hp > 0 && Math.hypot(b.x - TH.x, b.y - TH.y) < b.r + hr) { b.hp = 0; impact(b.x, b.y, 'fire', 0.3); }
  }
  if (TH.hits >= TH.pierce) { TH.blown = true; throwEnd(); return; }
  if (Math.abs(TH.x) > halfW * 0.94 || Math.abs(TH.y) > halfH * 0.94 || TH.t > 1.3) throwEnd();
}
function throwHit(T, isB) {
  TH.hits++; const pw = TH.pw;
  if (isB) bossHit(T, 0.04 + 0.06 * pw, 0.5 + 0.5 * pw, TH.push ? 'light' : 'fire');
  else if (T.runeOnly) T.wob = 1;
  else {
    T.wob = 1;
    if (T.armor > 0) { if (pw > 0.45) { T.armor = 0; gamePop(T.x, T.y + T.r, 'zırh kırıldı', '#9fd8ff'); glass(0.2, 1100); } else T.armor = Math.max(0, T.armor - 0.7); }
    else T.hp -= (0.9 + 1.3 * pw) * (game.fx.power > 0 ? 2 : 1);
    T.kbx = TH.vx * 0.12; T.kby = TH.vy * 0.12; T.kbT = 0.3;
  }
  if (TH.hits === 2) gamePop(T.x, T.y - T.r * 1.5, 'delip geçti', '#ffae3a', true);
  if (TH.hits === 3) { gamePop(T.x, T.y - T.r * 1.5, 'üçünü birden!', '#ffd54a', true); addMana(0.08); }
  throwBlast(T.x, T.y, 0.55 + 0.5 * pw, true);
}
function throwBlast(x, y, pw, hit) {
  const col = sealCols();
  fxBurst(x, y, pw); impact(x, y, TH.push ? 'light' : 'fire', 0.5 + 0.7 * pw);
  shock(x, y, (1 + 1.3 * pw) * worldScale, col[1], 0.55); shock(x, y, (0.45 + 0.5 * pw) * worldScale, '#ffffff', 0.3);
  hitstop(hit ? 0.045 + 0.05 * pw : 0.025); FX.flash = Math.max(FX.flash, 0.08 + 0.14 * pw);
  if (S.shake) FX.shake = Math.max(FX.shake, 0.2 + 0.35 * pw);
  sndAt = x; boom(0.28 + 0.35 * pw, hit ? 56 : 74); crackle(0.14 + 0.1 * pw, 0.5, 34, 1.5); if (hit) glass(0.14, 1500); sndAt = null;
  buzz(hit ? [25, 20, 45] : 22);
  const rr = (1 + 1.1 * pw) * worldScale;
  for (let i = 0; i < count; i++) {
    const j = i * 3, dx = pos[j] - x, dy = pos[j + 1] - y, d2 = dx * dx + dy * dy;
    if (d2 < rr * rr) { const d = Math.sqrt(d2) || 1, q = (9 + PA[i] * 16) * worldScale * pw / d; vel[j] += dx * q; vel[j + 1] += dy * q; vel[j + 2] += (PB[i] - 0.5) * 12 * worldScale * pw; }
  }
}
function throwEnd() {
  if (!TH.on) return;
  TH.on = false;
  if (!TH.blown && TH.fired) { const x = Math.max(-halfW * 0.9, Math.min(halfW * 0.9, TH.x)), y = Math.max(-halfH * 0.9, Math.min(halfH * 0.9, TH.y)); throwBlast(x, y, 0.35 + 0.5 * TH.pw, false); }
}

// one power for every gesture: in the game each does its own job, outside it each still shows its own effect
function mvTargets() { return game.targets.filter(T => !T.runeOnly); }
function mvNearest(x, y) { let b = null, bd = 1e9; for (const T of game.targets) { if (T.runeOnly) continue; const d = Math.hypot(T.x - x, T.y - y); if (d < bd) { bd = d; b = T; } } return b || game.boss || null; }
// a dark bolt sent back as a fire arrow at the nearest seal
function mvParry(b, label) {
  const T = mvNearest(b.x, b.y), dx = T ? T.x - b.x : 0, dy = T ? T.y - b.y : 1, d = Math.hypot(dx, dy) || 1, sp = 8 * worldScale;
  rune.arrows.push({ x: b.x, y: b.y, vx: dx / d * sp, vy: dy / d * sp, tg: T, t: 0.2, tr: [] });
  game.score += 10; addMana(0.06); gamePop(b.x, b.y + 0.35 * worldScale, label, '#ffd08a', true);
  sndAt = b.x; bell(1975.5, 0.09, 0.5); whoosh(0.16, 0.16, 4200, 1600); sndAt = null; hitstop(0.04);
}
function meteor() {
  const ws = worldScale, g = gamePlaying();
  let tx = ctl.cx + (Math.random() - 0.5) * 4 * ws, ty = ctl.cy + (Math.random() - 0.5) * 2.4 * ws, T = null;
  if (g) { const c = mvTargets().filter(o => o.age > 0.3); if (c.length) { T = c[(Math.random() * c.length) | 0]; tx = T.x; ty = T.y; } }
  tx = Math.max(-halfW * 0.92, Math.min(halfW * 0.92, tx)); ty = Math.max(-halfH * 0.85, Math.min(halfH * 0.7, ty));
  MV.streaks.push({ x0: tx + (Math.random() - 0.5) * 1.6 * ws, y0: halfH * 1.05, x1: tx, y1: ty, t: 0, life: 0.2 + Math.random() * 0.08, T, hit: false });
}
function strike() {
  const g = gamePlaying();
  let x = (Math.random() - 0.5) * 1.6 * halfW, y = (Math.random() - 0.4) * 1.2 * halfH, T = null, b = null;
  if (g) {
    if (game.bolts.length && Math.random() < 0.5) { b = game.bolts[(Math.random() * game.bolts.length) | 0]; x = b.x; y = b.y; }
    else { const c = mvTargets(); if (c.length) { T = c[(Math.random() * c.length) | 0]; x = T.x; y = T.y; } else if (game.boss) { T = game.boss; x = T.x; y = T.y; } }
  }
  MV.strikes.push({ x0: x + (Math.random() - 0.5) * 2 * worldScale, y0: halfH * 1.05, x1: x, y1: y, t: 0, life: 0.34 });
  if (b) { b.hp = 0; } else if (T) { if (T === game.boss) bossHit(T, 0.025, 0.4, 'bolt'); else spellHit(T, 0.5, true, 'bolt'); } else impact(x, y, 'bolt', 0.4);
  FX.flash = Math.max(FX.flash, 0.1);
  sndAt = x; zap(0.1); crackle(0.12, 0.22, 26, 2); boom(0.1, 95); sndAt = null;
}
function gust() {
  const ws = worldScale, x = ctl.cx, y = ctl.cy;
  MV.gusts.push({ x, y, t: 0, life: 0.6 });
  for (let k = 0; k < 18 * Math.max(0.4, S.sparks); k++) { const side = k % 2 ? 1 : -1, a = (Math.random() - 0.5) * 1.2 + (side > 0 ? 0 : Math.PI), s = (260 + Math.random() * 300) * fxPr; elemP(toSX(x), toSY(y), Math.cos(a) * s, Math.sin(a) * s, 0.5 + Math.random() * 0.3, 'wind'); }
  sndAt = x; whoosh(0.2, 0.32, 360, 1500); sndAt = null;
  if (!gamePlaying()) return;
  const R2 = 4.6 * ws;
  for (const T of game.targets) {
    const dx = T.x - x, dy = T.y - y, d = Math.hypot(dx, dy) || 1; if (d > R2) continue;
    const f = (1 - d / R2) * 7 * ws; T.kbx = dx / d * f; T.kby = dy / d * f; T.kbT = 0.4; T.wob = 1;
    if (!T.runeOnly && T.armor <= 0) T.hp -= 0.12;
  }
  for (const b of game.bolts) if (b.hp > 0 && Math.hypot(b.x - x, b.y - y) < 3.6 * ws) { b.hp = 0; impact(b.x, b.y, 'wind', 0.3); }
  if (game.boss && Math.hypot(game.boss.x - x, game.boss.y - y) < R2) game.boss.wob = Math.max(game.boss.wob, 0.5);
}
function movesTick(dt, now) {
  throwTick(dt);
  const k = modeKey, g = gamePlaying(), ws = worldScale, cx = ctl.cx, cy = ctl.cy;
  if (k !== MV.key) { MV.key = k; if (k === 'shield') MV.shieldT = time; MV.rainT = 0.12; MV.stormT = 0.3; MV.flapP = (tau * 3.2) % TAU; }
  // knock-back from throws and wing gusts
  if (game.on) { const PB = playBox(), mx = halfW * 0.88; for (const T of game.targets) { if (T.kbT > 0) { T.kbT -= dt; const q = Math.max(0, T.kbT) / 0.4; T.x += T.kbx * q * dt; T.y += T.kby * q * dt; } T.x = Math.max(-mx, Math.min(mx, T.x)); T.y = Math.max(PB.y0, Math.min(PB.y1, T.y)); } }
  if (!dt) return;
  if (k === 'rain') { // shooting stars fall on the seals, one after another
    if ((MV.rainT -= dt) <= 0) { MV.rainT = 0.24 + Math.random() * 0.12; meteor(); }
  } else if (k === 'storm') { // lightning strikes the seals and the boss's shots; the whirl drags every seal around the middle
    if ((MV.stormT -= dt) <= 0) { MV.stormT = 0.55 + Math.random() * 0.35; strike(); }
    if (g) { const a = dt * 0.45, ca = Math.cos(a), sa = Math.sin(a); for (const T of game.targets) { const x = T.x, y = T.y; T.x = x * ca - y * sa; T.y = x * sa + y * ca; } }
  } else if (k === 'wings') { // every beat of the wings is a gust that throws the seals back
    const ph = (tau * 3.2) % TAU, q = Math.PI / 2;
    const crossed = (MV.flapP < q && ph >= q) || (MV.flapP > ph && (ph >= q || MV.flapP < q));
    MV.flapP = ph;
    if (crossed && time - MV.flapT > 0.4) { MV.flapT = time; gust(); }
  } else if (k === 'sword' && g) { // the spinning blade ring cuts what it touches and sends dark bolts back
    const Ro = ctl.ringR * ws * 1.05; let cut = false;
    for (const T of game.targets) {
      const d = Math.hypot(T.x - cx, T.y - cy); if (d > Ro + T.r || time - (T.bladeT || -9) < 0.28) continue;
      T.bladeT = time; T.wob = 1; cut = true;
      if (T.runeOnly) continue;
      if (T.armor > 0) T.armor = Math.max(0, T.armor - 0.35); else T.hp -= 0.32 * (game.fx.power > 0 ? 2 : 1);
      const tx = -(T.y - cy), ty = T.x - cx; rune.cuts.push({ x: T.x, y: T.y, dx: tx, dy: ty, r: T.r, t: 0 });
      sparkLine(T.x - tx * 0.15, T.y - ty * 0.15, T.x + tx * 0.15, T.y + ty * 0.15, 14, 1);
    }
    for (let m = game.bolts.length - 1; m >= 0; m--) { const b = game.bolts[m]; if (b.hp > 0 && Math.hypot(b.x - cx, b.y - cy) < Ro + b.r) { game.bolts.splice(m, 1); mvParry(b, 'geri sekti'); } }
    if (game.boss && Math.hypot(game.boss.x - cx, game.boss.y - cy) < Ro + game.boss.r && time - (game.boss.bladeT || -9) > 0.3) { game.boss.bladeT = time; bossHit(game.boss, 0.008, 0.08, null); cut = true; }
    if (cut && time - MV.bladeS > 0.1) { MV.bladeS = time; bell(2349.3 + Math.random() * 300, 0.05, 0.3); whoosh(0.1, 0.1, 4800, 1800); }
  } else if (k === 'wall' && g) { // the wall of light freezes the seals that touch it and soaks up dark bolts as mana
    const Rw = 1.15 * R * ctl.scale;
    for (const T of game.targets) {
      if (Math.hypot(T.x - cx, T.y - cy) > Rw + T.r || time - (T.wallT || -9) < 1.6) continue;
      T.wallT = time; T.bind = Math.max(T.bind || 0, 1.3); T.wob = 1; impact(T.x, T.y, 'ice', 0.4);
      if (time - MV.wallS > 0.12) { MV.wallS = time; glass(0.12, 2600); }
    }
    for (let m = game.bolts.length - 1; m >= 0; m--) {
      const b = game.bolts[m]; if (b.hp <= 0 || Math.hypot(b.x - cx, b.y - cy) > Rw + b.r) continue;
      game.bolts.splice(m, 1); game.score += 8; addMana(0.07); shock(b.x, b.y, 0.7 * ws, '#9fd8ff', 0.4); gamePop(b.x, b.y, 'emildi', '#9fd8ff');
      sndAt = b.x; glass(0.16, 2100); swell([587.33], 0.04, 0.5); sndAt = null;
    }
  } else if (k === 'palm') { // the chosen shape is a magnet: it pulls power-ups in and slowly fills the mana bar
    MV.orb += dt;
    if (g) {
      addMana(0.012 * dt);
      for (const P of game.pows) { const dx = cx - P.x, dy = cy - P.y, d = Math.hypot(dx, dy) || 1; if (d < 7 * ws) { const s = Math.min(d, 3.2 * ws * dt); P.x += dx / d * s; P.y += dy / d * s; MV.links.push(P.x, P.y); } }
      const Rs = R * ctl.scale; for (const T of game.targets) if (!T.runeOnly && Math.hypot(T.x - cx, T.y - cy) < Rs + T.r) { if (T.armor > 0) T.armor -= dt * 0.5; else T.hp -= dt * 0.6; }
    }
  } else if (k === 'beam' && g) { // the beam between two fingertips burns along its whole length
    let hit = false;
    for (const T of game.targets) { if (T.runeOnly || segDist(T.x, T.y, ctl.bx0, ctl.by0, ctl.bx1, ctl.by1) > T.r * 0.9) continue; hit = true; T.wob = 1; if (T.armor > 0) T.armor -= dt * 1.6; else T.hp -= dt * 2.4 * (game.fx.power > 0 ? 2 : 1); }
    for (const b of game.bolts) if (b.hp > 0 && segDist(b.x, b.y, ctl.bx0, ctl.by0, ctl.bx1, ctl.by1) < b.r * 1.4) { b.hp = 0; hit = true; }
    const B = game.boss; if (B && segDist(B.x, B.y, ctl.bx0, ctl.by0, ctl.bx1, ctl.by1) < B.r) { hit = true; B.wob = Math.max(B.wob, 0.4); if (B.armor > 0) B.armor = Math.max(0, B.armor - dt * 0.25); else B.hp -= dt * 0.03 / B.tough; }
    if (hit && time - MV.beamS > 0.16) { MV.beamS = time; crackle(0.07, 0.14, 10, 1); }
  } else if (k === 'two') { // two hands make a well that pulls the seals in; closed fists crush what it holds
    MV.inflow = Math.min(8, MV.inflow + dt * 40 * Math.max(0.3, S.sparks));
    if (g) {
      const Rg = 5 * ws, pull = ctl.fist > 0.5 ? 1.5 : 0.7;
      for (const T of game.targets) { const dx = cx - T.x, dy = cy - T.y, d = Math.hypot(dx, dy); if (d > Rg || d < 1e-3) continue; T.x += dx * pull * dt; T.y += dy * pull * dt; if (ctl.fist > 0.5 && !T.runeOnly && d < 1.2 * ws) { if (T.armor > 0) T.armor -= dt * 0.8; else T.hp -= dt * 0.9; } }
    }
  } else if (k === 'sigil' && g) { // the mandala dissolves the dark bolts that enter it
    const mR = R * ctl.scale * 1.3;
    for (let m = game.bolts.length - 1; m >= 0; m--) { const b = game.bolts[m]; if (b.hp > 0 && Math.hypot(b.x - cx, b.y - cy) < mR) { game.bolts.splice(m, 1); addMana(0.04); game.score += 6; impact(b.x, b.y, 'light', 0.35); } }
  }
  // meteors land
  for (const s of MV.streaks) if (!s.hit && s.t >= s.life) {
    s.hit = true; impact(s.x1, s.y1, 'light', 0.35);
    if (s.T && game.targets.includes(s.T)) spellHit(s.T, 0.32, false, null);
    sndAt = s.x1; bell(1568 + Math.random() * 700, 0.04, 0.35); crackle(0.05, 0.08, 6, 1); sndAt = null;
  }
}
function movesDraw(c, dt, lw) {
  const sc = sealCols(), m = Math.max(0.25, S.magic), ws = worldScale;
  // the throw: hand draws back, then a comet with a burning tail
  if (TH.on) {
    if (!TH.fired) {
      const u = TH.t / TH_WIND, x = toSX(TH.x0), y = toSY(TH.y0);
      c.beginPath(); c.arc(x, y, toSL(ws * (0.9 - 0.6 * u)), 0, TAU); fireStroke(c, sc, 0.9, lw * 2);
    } else if (TH.tr.length >= 4) {
      const p = new Path2D(), tr = TH.tr; p.moveTo(toSX(tr[0]), toSY(tr[1])); for (let i = 2; i < tr.length; i += 2) p.lineTo(toSX(tr[i]), toSY(tr[i + 1]));
      const w = lw * (2 + 4 * TH.pw);
      c.strokeStyle = sc[0]; c.globalAlpha = 0.3 * m; c.lineWidth = w * 4; c.stroke(p);
      c.strokeStyle = sc[1]; c.globalAlpha = 0.85; c.lineWidth = w * 1.6; c.stroke(p);
      c.strokeStyle = sc[2]; c.globalAlpha = 1; c.lineWidth = w * 0.6; c.stroke(p);
      const x = toSX(TH.x), y = toSY(TH.y), r = toSL(ws * (0.28 + 0.25 * TH.pw)) * (0.9 + 0.2 * Math.random());
      const gg = c.createRadialGradient(x, y, 0, x, y, r * 2.2); gg.addColorStop(0, 'rgba(255,255,255,0.95)'); gg.addColorStop(0.3, sc[1]); gg.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = 0.9; c.fillStyle = gg; c.beginPath(); c.arc(x, y, r * 2.2, 0, TAU); c.fill();
    }
  }
  // shooting stars
  for (let i = MV.streaks.length - 1; i >= 0; i--) {
    const s = MV.streaks[i]; s.t += dt; const u = Math.min(1, s.t / s.life), fade = s.t > s.life ? 1 - (s.t - s.life) / 0.2 : 1;
    if (fade <= 0) { MV.streaks.splice(i, 1); continue; }
    const hx = s.x0 + (s.x1 - s.x0) * u, hy = s.y0 + (s.y1 - s.y0) * u, tu = Math.max(0, u - 0.35);
    c.beginPath(); c.moveTo(toSX(s.x0 + (s.x1 - s.x0) * tu), toSY(s.y0 + (s.y1 - s.y0) * tu)); c.lineTo(toSX(hx), toSY(hy));
    glowStroke(c, '#c8ffe6', 0.9 * fade, lw * 1.6);
    if (s.t <= s.life && Math.random() < 0.7) addSpark(toSX(hx), toSY(hy), (Math.random() - 0.5) * 60 * fxPr, -(40 + Math.random() * 80) * fxPr, 0.3, -0.2);
  }
  // lightning
  for (let i = MV.strikes.length - 1; i >= 0; i--) {
    const s = MV.strikes[i]; s.t += dt; const u = s.t / s.life; if (u >= 1) { MV.strikes.splice(i, 1); continue; }
    c.beginPath(); c.moveTo(toSX(s.x0), toSY(s.y0));
    for (let k = 1; k <= 10; k++) { const v = k / 10, j = k < 10 ? (Math.random() - 0.5) * 0.5 * ws : 0; c.lineTo(toSX(s.x0 + (s.x1 - s.x0) * v + j), toSY(s.y0 + (s.y1 - s.y0) * v)); }
    const a = (1 - u) * (0.6 + 0.4 * Math.random());
    c.strokeStyle = '#3a6cff'; c.globalAlpha = 0.3 * a; c.lineWidth = lw * 8; c.stroke();
    c.strokeStyle = '#9fe6ff'; c.globalAlpha = 0.85 * a; c.lineWidth = lw * 2.6; c.stroke();
    c.strokeStyle = '#ffffff'; c.globalAlpha = a; c.lineWidth = lw * 1.1; c.stroke();
  }
  // wing gusts: two crescents sweep out from the hand
  for (let i = MV.gusts.length - 1; i >= 0; i--) {
    const q = MV.gusts[i]; q.t += dt; const u = q.t / q.life; if (u >= 1) { MV.gusts.splice(i, 1); continue; }
    const x = toSX(q.x), y = toSY(q.y), r = toSL(ws * (0.8 + 3.6 * (1 - Math.pow(1 - u, 2))));
    c.beginPath(); c.arc(x, y, r, -0.9, 0.9); c.moveTo(x - r * Math.cos(0.9), y - r * Math.sin(0.9)); c.arc(x, y, r, Math.PI - 0.9, Math.PI + 0.9);
    fireStroke(c, ['#6a4aff', '#d6c8ff', '#ffffff'], (1 - u) * 0.8, lw * (1 + 2 * (1 - u)));
  }
  // the shape's magnet: thin threads to the power-ups it pulls, and three small moons around the hand
  if (MV.links.length) { c.beginPath(); for (let i = 0; i < MV.links.length; i += 2) { c.moveTo(toSX(ctl.cx), toSY(ctl.cy)); c.lineTo(toSX(MV.links[i]), toSY(MV.links[i + 1])); } c.setLineDash([4 * fxPr, 6 * fxPr]); glowStroke(c, sc[1], 0.5, lw); c.setLineDash([]); MV.links.length = 0; }
  if (modeKey === 'palm' && S.magic > 0.05) {
    const Rr = toSL(R * ctl.scale * 1.2), x = toSX(ctl.cx), y = toSY(ctl.cy);
    for (let k = 0; k < 3; k++) { const a = MV.orb * (1.1 + 0.25 * k) + k * TAU / 3, ox = x + Math.cos(a) * Rr, oy = y + Math.sin(a) * Rr * 0.45; c.beginPath(); c.arc(ox, oy, 3.2 * fxPr, 0, TAU); glowStroke(c, sc[k % 2], 0.85 * m, lw * 2); }
  }
  // two hands: motes stream into the well between them
  if (modeKey === 'two') {
    const x = toSX(ctl.cx), y = toSY(ctl.cy);
    while (MV.inflow >= 1) { MV.inflow--; const a = Math.random() * TAU, r = toSL(ws * (2 + Math.random() * 2.5)); elemP(x + Math.cos(a) * r, y + Math.sin(a) * r, -Math.cos(a) * r / 0.5 - Math.sin(a) * r * 0.8, -Math.sin(a) * r / 0.5 + Math.cos(a) * r * 0.8, 0.45, ctl.fist > 0.5 ? 'fire' : 'wind', true); }
  } else MV.inflow = 0;
}

let detMs = 0, detPrev = 0;
const PT = { det: 0, sim: 0, gl: 0, fx: 0 }; // average ms per part of a frame, for the diagnostics
function loop(now) {
  requestAnimationFrame(loop);
  const rawDt = last ? now - last : 16.7;
  idleSkip = !camOn && !touch.active && now - lastInteract > 45000;
  frameN++;
  if (idleSkip && perf.refresh > 60 ? frameN % 4 : idleSkip ? frameN % 2 : 0) return; // save battery when idle
  last = now;
  const dt = Math.min(rawDt, 50) / 1000, sdt = (FX.slow > 0 ? dt * 0.3 : dt) * (FX.stop > 0 ? 0.05 : 1);
  if (FX.slow > 0) FX.slow -= dt;
  if (FX.stop > 0) FX.stop -= dt;
  let q0 = performance.now(); detect(now); let q1 = performance.now(); detMs = q1 - q0; PT.det += (detMs - PT.det) * 0.05;
  updateControl(dt, now);
  q0 = performance.now(); step(sdt, now); q1 = performance.now(); PT.sim += (q1 - q0 - PT.sim) * 0.05;
  gameTick(sdt);
  movesTick(sdt, now);
  q0 = performance.now(); render(); q1 = performance.now(); PT.gl += (q1 - q0 - PT.gl) * 0.05;
  fxDraw(dt, now); q0 = performance.now(); PT.fx += (q0 - q1 - PT.fx) * 0.05;
  audioTick(dt, now);
  perfTick(now, rawDt, detPrev); detPrev = detMs;
}

// ---------------------------------------------------------------- input: touch / mouse fallback
function screenToWorld(cx, cy, out) { out[0] = (cx / W * 2 - 1) * halfW; out[1] = (1 - cy / H * 2) * halfH; }
let holdTimer = 0;
function onDown(e) {
  if (e.target.closest && e.target.closest('.bar,.sheet,.intro,.scrim,.menuBtn,.go,.tutBox')) return;
  if (game.paused) { game.paused = false; game.autoP = false; }
  lastInteract = performance.now(); document.body.classList.remove('idle');
  touch.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  const now = performance.now();
  if (touch.pts.size === 1) {
    screenToWorld(e.clientX, e.clientY, tmp); touch.x = tmp[0]; touch.y = tmp[1];
    touch.active = true; touch.hold = false; touch.moved = false; touch.downT = now; touch.sx = e.clientX; touch.sy = e.clientY;
    if (now - touch.lastTap < 320) { touch.rainUntil = now + 1800; touch.lastTap = 0; } else touch.lastTap = now;
    clearTimeout(holdTimer); holdTimer = setTimeout(() => { if (touch.active && !touch.moved) touch.hold = true; }, 320);
  } else if (touch.pts.size === 2) {
    if (rune.on && rune.pts.length) runeCancel(now);
    const [a, b] = [...touch.pts.values()];
    touch.pinch0 = Math.hypot(a.x - b.x, a.y - b.y) || 1; touch.scale0 = touch.scale; touch.ang0 = Math.atan2(b.y - a.y, b.x - a.x);
  }
}
function onMove(e) {
  if (!touch.pts.has(e.pointerId)) return;
  touch.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  lastInteract = performance.now();
  if (touch.pts.size >= 2) {
    const [a, b] = [...touch.pts.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y), ang = Math.atan2(b.y - a.y, b.x - a.x);
    touch.scale = Math.max(0.3, Math.min(3, touch.scale0 * d / touch.pinch0));
    let da = ang - touch.ang0; da = Math.atan2(Math.sin(da), Math.cos(da)); touch.ang0 = ang;
    ctl.rollV = Math.max(-9, Math.min(9, ctl.rollV - da * 25));
    screenToWorld((a.x + b.x) / 2, (a.y + b.y) / 2, tmp); touch.x = tmp[0]; touch.y = tmp[1];
  } else {
    if (Math.hypot(e.clientX - touch.sx, e.clientY - touch.sy) > 10) touch.moved = true;
    screenToWorld(e.clientX, e.clientY, tmp); touch.x = tmp[0]; touch.y = tmp[1];
  }
}
function onUp(e) {
  const now = performance.now();
  if (touch.pts.size === 1 && touch.active && now - touch.downT < 380 && touch.sy - e.clientY > H * 0.16 && Math.abs(e.clientX - touch.sx) < (touch.sy - e.clientY) * 1.2) {
    const ddx = (e.clientX - touch.sx) / W * 2 * halfW, ddy = (touch.sy - e.clientY) / H * 2 * halfH, sp = Math.hypot(ddx, ddy) / Math.max(0.05, (now - touch.downT) / 1000);
    const s0 = [0, 0]; screenToWorld(touch.sx, touch.sy, s0); throwLaunch(s0[0], s0[1], ddx, ddy, 0.3 + sp / worldScale / 14, false); touch.rainUntil = 0; touch.lastTap = 0;
  }
  touch.pts.delete(e.pointerId);
  if (touch.pts.size === 0 && touch.active) { touch.active = false; touch.hold = false; touch.release = performance.now(); clearTimeout(holdTimer); }
}
