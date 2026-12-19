// TAARRUZ · runes (classic script; shares the page's top-level names with the other js/ files, loaded in order)
'use strict';
// ---------------------------------------------------------------- arcana v9: runes drawn in the air, five spells, finger slashes, hitstop, shock rings and the game's own drum music
const RUNES = {
  v: { n: 'Bağ Halkaları', d: 'V çiz: her şey birkaç saniye donar', c: '#ff4a5a', cd: 10, p: [-0.5, 0.5, 0, -0.5, 0.5, 0.5] },
  a: { n: 'Alev Okları', d: 'Ters V çiz: mühürlere alev okları uçar', c: '#ff9a2a', cd: 6, p: [-0.5, -0.5, 0, 0.5, 0.5, -0.5] },
  z: { n: 'Şimşek Zinciri', d: 'Z çiz: şimşek beş mühre sıçrar, zırhı kırar', c: '#7ad8ff', cd: 7, p: [-0.5, 0.5, 0.5, 0.5, -0.5, -0.5, 0.5, -0.5] },
  h: { n: 'Ateş Kesiği', d: 'Hızlı yatay çizgi: o hizayı boydan boya keser', c: '#ffd54a', cd: 5, p: [-0.5, 0, 0.5, 0] },
  i: { n: 'Işık Sütunu', d: 'Hızlı dikey çizgi: o hizada ışık yükselir, zırhı kırar', c: '#7dffb0', cd: 5, p: [0, 0.5, 0, -0.5] },
  s: { n: 'Rüzgâr Girdabı', d: 'Ters Z çiz: girdap mühürleri toplar, atışları savurur', c: '#c9b8ff', cd: 8, p: [0.5, 0.5, -0.5, 0.5, 0.5, -0.5, -0.5, -0.5] }
};
const RKEY = { q: 'v', e: 'a', x: 'z', h: 'h', j: 'i', u: 's' };
const RK = Object.keys(RUNES), RN = 32, RNEED = { v: 1, a: 1, z: 2, h: 0, i: 0, s: 2 };
// each rune's element, and colours that stay apart for colour blind eyes (Okabe and Ito)
const RUNE_EL = { v: 'ice', a: 'fire', z: 'bolt', h: 'fire', i: 'light', s: 'wind' };
const CVD_COL = { v: '#cc79a7', a: '#e69f00', z: '#56b4e9', h: '#f0e442', i: '#2fd6a0', s: '#ffffff' };
for (const k in RUNES) RUNES[k].c0 = RUNES[k].c;
function applyCvd() { for (const k in RUNES) RUNES[k].c = S.cvd ? CVD_COL[k] : RUNES[k].c0; }
applyCvd();
function rsmp(P, n = RN) {
  const pts = []; for (let i = 0; i + 1 < P.length; i += 2) pts.push([P[i], P[i + 1]]);
  let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const I = L / (n - 1) || 1, out = [pts[0].slice()]; let D = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d > 0 && D + d >= I) { const u = (I - D) / d, q = [a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1])]; out.push(q); pts.splice(i, 0, q); D = 0; }
    else D += d;
  }
  while (out.length < n) out.push(pts[pts.length - 1].slice());
  return out.slice(0, n);
}
function rnorm(pts) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, cx = 0, cy = 0;
  for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); cx += p[0]; cy += p[1]; }
  cx /= pts.length; cy /= pts.length; const s = Math.max(x1 - x0, y1 - y0) || 1;
  return pts.map(p => [(p[0] - cx) / s, (p[1] - cy) / s]);
}
for (const k of RK) RUNES[k].tpl = rnorm(rsmp(RUNES[k].p));
// guide: the first part of each drawn rune, both ways round, so a half drawn stroke can show the whole rune faintly
function polyCut(p, f) {
  let L = 0; for (let i = 2; i < p.length; i += 2) L += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
  const out = [p[0], p[1]]; let left = L * f;
  for (let i = 2; i < p.length; i += 2) {
    const d = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
    if (d >= left) { const u = left / (d || 1); out.push(p[i - 2] + (p[i] - p[i - 2]) * u, p[i - 1] + (p[i + 1] - p[i - 1]) * u); return out; }
    out.push(p[i], p[i + 1]); left -= d;
  }
  return out;
}
function pbox(p) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); } return [x0, x1, y0, y1]; }
const GUIDE = [];
for (const k of ['v', 'a', 'z', 's']) for (const rev of [false, true]) {
  let p = RUNES[k].p.slice(); if (rev) { const q = []; for (let i = p.length - 2; i >= 0; i -= 2) q.push(p[i], p[i + 1]); p = q; }
  for (const f of [0.5, 0.7, 0.85, 1]) { const cp = polyCut(p, f); GUIDE.push({ k, f, tpl: rnorm(rsmp(cp)), bb: pbox(cp), full: p }); }
}
// best guess for the stroke so far: the rune and its full path placed over the stroke, or null when it is unclear
function runeGuessOf(S2) {
  const rs = rsmp(S2), s = rnorm(rs);
  let best = null, bd = 9, bk2 = 9;
  for (const g of GUIDE) { const d = rdist(s, g.tpl, false); if (d < bd) { if (best && best.k !== g.k) bk2 = bd; bd = d; best = g; } else if (g.k !== best.k && d < bk2) bk2 = d; }
  if (!best || bd > 0.13 || bk2 - bd < 0.025) return null;
  const sb = pbox(S2), gb = best.bb, sw = Math.max(sb[1] - sb[0], sb[3] - sb[2]), gw = Math.max(gb[1] - gb[0], gb[3] - gb[2]) || 1, sc = sw / gw;
  const cx = (sb[0] + sb[1]) / 2, cy = (sb[2] + sb[3]) / 2, gx = (gb[0] + gb[1]) / 2, gy = (gb[2] + gb[3]) / 2, pts = [];
  for (let i = 0; i < best.full.length; i += 2) pts.push(cx + (best.full[i] - gx) * sc, cy + (best.full[i + 1] - gy) * sc);
  return { k: best.k, pts, f: best.f };
}
function rdist(a, b, rev) { let s = 0; for (let i = 0; i < a.length; i++) { const q = b[rev ? b.length - 1 - i : i]; s += Math.hypot(a[i][0] - q[0], a[i][1] - q[1]); } return s / a.length; }
function rshape(r) {
  // straightness and sharp corners of a resampled stroke
  let L = 0; for (let i = 1; i < r.length; i++) L += Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]);
  const ex = r[r.length - 1][0] - r[0][0], ey = r[r.length - 1][1] - r[0][1], st = Math.hypot(ex, ey) / (L || 1);
  let cn = 0, inC = false;
  for (let i = 2; i < r.length - 2; i++) {
    const ax = r[i][0] - r[i - 2][0], ay = r[i][1] - r[i - 2][1], bx = r[i + 2][0] - r[i][0], by = r[i + 2][1] - r[i][1];
    const a = Math.acos(Math.max(-1, Math.min(1, (ax * bx + ay * by) / (Math.hypot(ax, ay) * Math.hypot(bx, by) + 1e-9))));
    if (a > 1.05) { if (!inC) cn++; inC = true; } else if (a < 0.6) inC = false;
  }
  return { st, cn, ang: Math.atan2(ey, ex) };
}
function runeRecog(P) {
  const rs = rsmp(P), sh = rshape(rs), s = rnorm(rs);
  let best = null, bd = 9, second = 9;
  for (const k of RK) { const d = Math.min(rdist(s, RUNES[k].tpl, false), rdist(s, RUNES[k].tpl, true)); if (d < bd) { second = bd; bd = d; best = k; } else if (d < second) second = d; }
  if (!(bd < 0.15 && second - bd > 0.03)) return null;
  if (best === 'h' || best === 'i') {
    const a = Math.abs(Math.atan2(Math.sin(sh.ang * 2), Math.cos(sh.ang * 2))) / 2;
    if (!(sh.st > 0.8 && (best === 'h' ? a < 0.33 : a > Math.PI / 2 - 0.33))) return null;
  } else if (!(sh.cn >= RNEED[best] && sh.cn <= RNEED[best] + 1 && sh.st < 0.8)) return null;
  return best;
}
// a rune as a path: world units, y up, centred on x, y
function pathRune(c, k, x, y, s) { const p = RUNES[k].p; for (let i = 0; i < p.length; i += 2) { const px = x + p[i] * s, py = y - p[i + 1] * s; if (i) c.lineTo(px, py); else c.moveTo(px, py); } }
function runeCols(k) { const c = RUNES[k].c; return [c, c, '#ffffff']; }

const rune = { on: false, pts: [], tm: [], ax: 0, ay: 0, at: 0, pk: 0, lowT: 0, chk: 0, ts: 0, t0: 0, lastMove: 0, px: 0, py: 0, sp: 0, portal0: -1e9, trail: [], fl: [], cd: {}, fx: [], waves: [], cuts: [], arrows: [], seen: new Set(), told: false, em: 0, slT: 0 };
function hitstop(s) { FX.stop = Math.max(FX.stop || 0, s); }
function shock(x, y, r, col = '#ffae3a', life = 0.55) { if (rune.waves.length < 28) rune.waves.push({ x, y, r, col, t: 0, life }); }
function segDist(px, py, x0, y0, x1, y1) { const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy; let u = l2 ? ((px - x0) * dx + (py - y0) * dy) / l2 : 0; u = Math.max(0, Math.min(1, u)); return Math.hypot(px - x0 - u * dx, py - y0 - u * dy); }
function gamePlaying() { return game.on && game.phase === 'play' && !game.paused && !sheetOpen; }

// the pointing finger (or one finger on the screen) draws a burning line. The rune is read three ways, so a shaky hand never has to freeze:
// while drawing, as soon as the recent stroke matches V, ters V or Z; when the finger slows or rests in a small circle; and when the finger closes
function runeClear(now) { rune.pts = []; rune.tm = []; rune.ts = 0; rune.pk = 0; rune.lowT = 0; rune.guess = null; rune.chg = 0; rune.ax = ctl.cx; rune.ay = ctl.cy; rune.at = now; }
// stop the drawing without a spell: an open hand, a second finger on the screen or the Delete key
function runeCancel(now) {
  if (!rune.on && !rune.pts.length) return;
  const tr = rune.trail; for (let i = 0; i < tr.length; i += 3) { const a = Math.random() * TAU, s = (20 + Math.random() * 60) * fxPr; addSpark(toSX(tr[i].x), toSY(tr[i].y), Math.cos(a) * s, Math.sin(a) * s - 40 * fxPr, 0.4 + Math.random() * 0.3, -0.3); }
  rune.trail.length = 0; rune.on = false; rune.sp = 0; runeClear(now); rune.cancelT = now;
  whoosh(0.12, 0.35, 1800, 500);
}
function handFresh() { return Math.max(hands[0].present ? hands[0].seen : 0, hands[1].present ? hands[1].seen : 0); }
function runeTrack(dt, now) {
  // when the camera loses the hand the point freezes; a frozen point must not read as a finished rune
  const gap = camOn && !touch.active && now >= kb.until ? now - handFresh() : 0;
  if (rune.on && gap > 400) { rune.on = false; rune.sp = 0; runeClear(now); }
  if (gap > 120) { rune.at += dt * 1000; rune.chk = now; while (rune.trail.length && (now - rune.trail[0].t > 550 || rune.trail.length > 160)) rune.trail.shift(); return; }
  const on = modeKey === 'point', x = ctl.cx, y = ctl.cy;
  if (on) {
    if (!rune.on) { rune.on = true; runeClear(now); rune.t0 = now; rune.px = x; rune.py = y; rune.portal0 = lastPortal; rune.chk = now; }
    const d = Math.hypot(x - rune.px, y - rune.py), sp = dt > 0 ? d / dt : 0;
    rune.sp += (sp - rune.sp) * Math.min(1, dt * 10);
    if (now - rune.t0 > 110) {
      const n = rune.pts.length;
      if (!n || Math.hypot(x - rune.pts[n - 2], y - rune.pts[n - 1]) > 0.012 * worldScale) { if (!n) rune.ts = now; rune.pts.push(x, y); rune.tm.push(now); }
      rune.trail.push({ x, y, t: now });
      slashSeg(rune.px, rune.py, x, y, sp);
    }
    rune.px = x; rune.py = y;
    while (rune.tm.length && now - rune.tm[0] > 2600) { rune.tm.shift(); rune.pts.splice(0, 2); }
    if (rune.pts.length) {
      if (Math.hypot(x - rune.ax, y - rune.ay) > 0.14 * worldScale) { rune.ax = x; rune.ay = y; rune.at = now; }
      const ssp = rune.sp / worldScale;
      rune.pk = Math.max(rune.pk * Math.exp(-dt * 0.6), ssp);
      if (rune.pk > 2.2 && ssp < rune.pk * 0.3) rune.lowT += dt * 1000; else rune.lowT = 0;
      if (now - (rune.gT || 0) > 110) { rune.gT = now; runeGuessTick(now); }
      if (now - rune.at > 230) { runeTry(now, true); runeClear(now); }
      else if (now - rune.chk > 80) { rune.chk = now; if (runeTry(now, rune.lowT > 160)) runeClear(now); }
    }
  } else if (rune.on && modeKey === 'shield' && camOn && !touch.active) {
    runeCancel(now); // opening the hand wipes the drawing away
  } else if (rune.on) {
    rune.on = false; rune.sp = 0;
    if (camOn) while (rune.tm.length && now - rune.tm[rune.tm.length - 1] < 170) { rune.tm.pop(); rune.pts.length -= 2; } // drop the curl of the closing finger
    let len = 0; for (let j = 2; j < rune.pts.length; j += 2) len += Math.hypot(rune.pts[j] - rune.pts[j - 2], rune.pts[j + 1] - rune.pts[j - 1]);
    if (!runeTry(now, true) && len > 2.2 * worldScale) runeFizzle();
    runeClear(now);
  }
  while (rune.trail.length && (now - rune.trail[0].t > 550 || rune.trail.length > 160)) rune.trail.shift();
}
// the faint guide and the energy gathering at the fingertip while you draw
function runeGuessTick(now) {
  const P = rune.pts, T = rune.tm, n = T.length; rune.guess = null;
  let i = 0; while (i < n && now - T[i] > 1600) i++;
  if (n - i < 6) return;
  const S2 = P.slice(i * 2); let len = 0;
  for (let j = 2; j < S2.length; j += 2) len += Math.hypot(S2[j] - S2[j - 2], S2[j + 1] - S2[j - 1]);
  rune.chg = Math.min(1, len / (2.6 * worldScale));
  if (len < 0.6 * worldScale) return;
  const g = runeGuessOf(S2); if (g) { rune.guess = g; rune.gLast = g; }
}
// looks at the last 0.7 to 2.6 s of the stroke, longest first, so a Z wins over the line it starts with
function runeTry(now, lines) {
  if (lastPortal > rune.portal0) { rune.portal0 = lastPortal; runeClear(now); return false; }
  const P = rune.pts, T = rune.tm, n = T.length; if (n < 8) return false;
  let prev = -1;
  for (const w of [2600, 1900, 1400, 1000, 700]) {
    let i = 0; while (i < n && now - T[i] > w) i++;
    if (i === prev || n - i < 8) continue; prev = i;
    const S = P.slice(i * 2);
    let len = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let j = 0; j < S.length; j += 2) { if (j) len += Math.hypot(S[j] - S[j - 2], S[j + 1] - S[j - 1]); x0 = Math.min(x0, S[j]); x1 = Math.max(x1, S[j]); y0 = Math.min(y0, S[j + 1]); y1 = Math.max(y1, S[j + 1]); }
    if (len < 1.1 * worldScale || Math.max(x1 - x0, y1 - y0) < 0.8 * worldScale) continue;
    const k = runeRecog(S);
    if (!k) continue;
    if (k === 'h' || k === 'i') { if (!lines || T[n - 1] - T[i] > 1000 || len < 1.6 * worldScale) continue; } // a line has to be a quick flick, so slow aiming never casts
    castRune(k, (x0 + x1) / 2, (y0 + y1) / 2);
    return true;
  }
  return false;
}
function castRune(k, x, y) {
  const R = RUNES[k], g = gamePlaying();
  rune.fl.push({ k, x, y, t: 0 }); if (rune.fl.length > 6) rune.fl.shift();
  let broke = 0;
  if (g) {
    for (const T of game.targets) if (T.rune === k && T.hp > 0) { T.armor = 0; T.hp = 0; T.runeBroke = true; broke++; shock(T.x, T.y, T.r * 3, R.c, 0.6); }
    const B = game.boss;
    if (B && B.rune === k) { B.armor = 0; B.rune = null; B.hp -= 0.08 / B.tough; B.wob = 1; shock(B.x, B.y, B.r * 2.2, R.c, 0.8); gamePop(B.x, B.y - B.r * 1.1, 'zırh çözüldü', R.c, true); broke++; }
    if (broke) { game.runes = (game.runes || 0) + broke; if (game.runes >= 10) earn('rune10'); hitstop(0.07); if (broke >= 3) gamePop(x, y - 0.5 * worldScale, broke + ' mühür birden!', R.c, true); }
  }
  const left = (rune.cd[k] || 0) - time;
  if (left > 0) { if (g && !broke) gamePop(x, y, R.n + ' · ' + Math.ceil(left) + ' sn', 'rgba(255,255,255,0.7)'); runeOkSound(k, broke ? 0.7 : 0.35, g); return; }
  rune.cd[k] = time + (g ? R.cd : 1.2);
  sndAt = x;
  try { SPELL[k](x, y, g); runeOkSound(k, 1, g); } finally { sndAt = null; }
  impact(x, y, RUNE_EL[k], 1.1); buzz(g ? 28 : 18); tutHit('rune');
  ctl.energy = Math.max(ctl.energy, 1.3);
  if (g) { gamePop(x, y + 0.45 * worldScale, R.n, R.c, true); addMana(0.04); rune.seen.add(k); if (rune.seen.size >= 5) earn('spell5'); }
}
function spellHit(T, dmg, strip, el) {
  T.wob = 1; if (el) impact(T.x, T.y, el, 0.5);
  if (T.runeOnly) return;
  if (T.armor > 0) { if (!strip) { T.armor = Math.max(0, T.armor - 0.6); return; } T.armor = 0; gamePop(T.x, T.y + T.r, 'zırh kırıldı', '#9fd8ff'); }
  T.hp -= dmg * (game.fx.power > 0 ? 2 : 1); shock(T.x, T.y, T.r * 2, '#ffe0b0', 0.4);
}
function bossHit(B, dmg, arm, el) {
  B.wob = 1; if (el) impact(B.x, B.y, el, 0.8); shock(B.x, B.y, B.r * 1.4, '#ffe0b0', 0.4);
  if (B.armor > 0) B.armor = Math.max(0, B.armor - arm); else B.hp -= dmg * (game.fx.power > 0 ? 2 : 1) / B.tough;
}
function sparkLine(x0, y0, x1, y1, n, col = 1, up = 0) {
  for (let k = 0; k < n; k++) { const u = Math.random(), x = toSX(x0 + (x1 - x0) * u), y = toSY(y0 + (y1 - y0) * u), a = Math.random() * TAU, s = (60 + Math.random() * 260) * fxPr; addSpark(x, y, Math.cos(a) * s, Math.sin(a) * s - up * fxPr, 0.3 + Math.random() * 0.5, col); }
}
const SPELL = {
  // binding bands: crimson rings lock every seal, bolt and the boss in place
  v(x, y, g) {
    if (g) { let n = 0; for (const T of game.targets) { T.bind = 3.5; if (n++ < 8) impact(T.x, T.y, 'ice', 0.35); } for (const b of game.bolts) b.bind = 3.5; if (game.boss) game.boss.bind = 2.5; earn('bind'); }
    rune.fx.push({ k: 'bind', x, y, t: 0, life: 1.1 });
    FX.slow = Math.max(FX.slow, g ? 0.25 : 1.2); shock(x, y, 2.6 * worldScale, '#ff3a4a', 0.8); bindSound();
  },
  // fire arrows: a fan of homing arrows, one per seal, the rest at the boss
  a(x, y, g) {
    const tg = g ? game.targets.filter(T => !T.runeOnly) : [];
    if (g && game.boss) tg.push(game.boss);
    for (let k = 0; k < 7; k++) { const a = Math.PI / 2 + (k - 3) * 0.3, sp = 7 * worldScale; rune.arrows.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, tg: tg.length ? tg[k % tg.length] : null, t: 0, tr: [] }); }
    arrowSound(); shock(x, y, 1.2 * worldScale, '#ff9a2a');
  },
  // lightning chain: jumps from your finger to the five nearest seals, breaking armour
  z(x, y, g) {
    let cx = ctl.cx, cy = ctl.cy; const pts = [[cx, cy]];
    if (g) {
      const left = game.targets.slice();
      for (let n = 0; n < 5 && left.length; n++) {
        let bi = 0, bd = 1e9; left.forEach((T, i) => { const d = Math.hypot(T.x - cx, T.y - cy); if (d < bd) { bd = d; bi = i; } });
        const T = left.splice(bi, 1)[0]; pts.push([T.x, T.y]); cx = T.x; cy = T.y; spellHit(T, 0.85, true, 'bolt');
      }
      if (game.boss) { pts.push([game.boss.x, game.boss.y]); bossHit(game.boss, 0.05, 0.6, 'bolt'); }
    }
    if (pts.length < 2) for (let n = 0; n < 4; n++) { cx += (Math.random() - 0.5) * 3 * worldScale; cy += (0.6 + Math.random()) * worldScale * (n % 2 ? -1 : 1); pts.push([cx, cy]); }
    rune.fx.push({ k: 'zap', pts, t: 0, life: 0.5 }); FX.flash = Math.max(FX.flash, 0.25); if (S.shake) FX.shake = Math.max(FX.shake, 0.3); zapSound();
  },
  // fire cut: a blade of flame crosses the whole screen at the height you drew it
  h(x, y, g) {
    if (g) {
      const band = 0.5 * worldScale;
      for (const T of game.targets) if (Math.abs(T.y - y) < band + T.r) spellHit(T, 1.1, false, 'fire');
      for (const b of game.bolts) if (Math.abs(b.y - y) < band + b.r) b.hp = 0;
      const B = game.boss; if (B && Math.abs(B.y - y) < band + B.r) bossHit(B, 0.05, 0.5, 'fire');
    }
    rune.fx.push({ k: 'cut', y, t: 0, life: 0.75 }); sparkLine(-halfW, y, halfW, y, Math.round(90 * Math.max(0.4, S.sparks)), 1);
    cutSound(); if (S.shake) FX.shake = Math.max(FX.shake, 0.35);
  },
  // pillar of light: rises where you drew it, breaks armour
  i(x, y, g) {
    if (g) {
      const band = 0.5 * worldScale;
      for (const T of game.targets) if (Math.abs(T.x - x) < band + T.r) spellHit(T, 0.95, true, 'light');
      for (const b of game.bolts) if (Math.abs(b.x - x) < band + b.r) b.hp = 0;
      const B = game.boss; if (B && Math.abs(B.x - x) < band + B.r) bossHit(B, 0.05, 0.8, 'light');
    }
    rune.fx.push({ k: 'pillar', x, t: 0, life: 0.9, em: 0 }); FX.flash = Math.max(FX.flash, 0.2);
    pillarSound(); if (S.shake) FX.shake = Math.max(FX.shake, 0.3);
  },
  // wind vortex: a whirl pulls the seals into a spiral, cuts them and blows the boss's shots away
  s(x, y, g) {
    if (g) {
      const R = 4 * worldScale;
      for (const T of game.targets) if (Math.hypot(T.x - x, T.y - y) < R) { T.wh = 1.3; T.whx = x; T.why = y; spellHit(T, 0.45, false, 'wind'); }
      for (const b of game.bolts) if (Math.hypot(b.x - x, b.y - y) < R) b.hp = 0;
      if (game.boss) bossHit(game.boss, 0.03, 0.3, 'wind');
    }
    rune.fx.push({ k: 'vortex', x, y, t: 0, life: 1.3, em: 0 });
    vortexKick(x, y); windSound(); if (S.shake) FX.shake = Math.max(FX.shake, 0.25);
  }
};
// the particles near the vortex start to spin around it
function vortexKick(x, y) {
  const R = 3.2 * worldScale;
  for (let i = 0; i < count; i++) {
    const j = i * 3, dx = pos[j] - x, dy = pos[j + 1] - y, d = Math.hypot(dx, dy);
    if (d > R || d < 1e-3) continue;
    const f = (1 - d / R) * 10 * worldScale; vel[j] += (-dy / d) * f - dx / d * f * 0.35; vel[j + 1] += (dx / d) * f - dy / d * f * 0.35;
  }
}
// element debris: embers rise, ice shards fall and spin, lightning jitters, wind curls, light floats up
const EL = { fire: ['#ff4a12', '#ffb03a', '#fff1c4'], ice: ['#3a8cff', '#bfeaff', '#ffffff'], bolt: ['#3a6cff', '#9fe6ff', '#ffffff'], wind: ['#6a4aff', '#d6c8ff', '#ffffff'], light: ['#2aff9a', '#c8ffe6', '#ffffff'] };
const EP = [], EP_MAX = isMobile ? 420 : 900;
function elemP(x, y, vx, vy, life, el, straight = false) { if (EP.length < EP_MAX) EP.push({ x, y, vx, vy, t: 0, life, el, r: Math.random() * TAU, s: straight }); }
function impact(wx, wy, el, pw = 1) {
  if (!fx || !EL[el]) return;
  const x = toSX(wx), y = toSY(wy), n = Math.round((12 + 26 * pw) * Math.max(0.35, S.sparks)), v = 230 * fxPr * (0.6 + pw * 0.6);
  for (let k = 0; k < n; k++) { const a = Math.random() * TAU, s = v * (0.3 + Math.random() * 0.8); elemP(x, y, Math.cos(a) * s, Math.sin(a) * s, (el === 'bolt' ? 0.16 : 0.45) + Math.random() * 0.5, el); }
  shock(wx, wy, worldScale * (0.5 + 0.6 * pw), EL[el][1], 0.4);
}
function elemDraw(c, dt, lw) {
  if (!EP.length) return;
  const ps = {}; for (const k in EL) ps[k] = [new Path2D(), new Path2D()];
  const f = fxPr, d = Math.exp(-dt * 2.2);
  for (let i = EP.length - 1; i >= 0; i--) {
    const p = EP[i]; p.t += dt; if (p.t > p.life) { EP[i] = EP[EP.length - 1]; EP.pop(); continue; }
    if (p.s) { /* charge motes fly straight into the fingertip */ }
    else if (p.el === 'fire' || p.el === 'light') { p.vx = p.vx * d + (Math.random() - 0.5) * 320 * f * dt; p.vy = p.vy * d - (p.el === 'fire' ? 330 : 180) * f * dt; }
    else if (p.el === 'ice') { p.vx *= d; p.vy = p.vy * d + 520 * f * dt; p.r += dt * 8; }
    else if (p.el === 'bolt') { p.vx = p.vx * d + (Math.random() - 0.5) * 2600 * f * dt; p.vy = p.vy * d + (Math.random() - 0.5) * 2600 * f * dt; }
    else { const ca = Math.cos(dt * 5), sa = Math.sin(dt * 5), ox = p.vx; p.vx = (ox * ca - p.vy * sa) * d; p.vy = (ox * sa + p.vy * ca) * d; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    const pa = ps[p.el][p.t / p.life < 0.5 ? 0 : 1];
    if (p.el === 'ice') { const s = 3.4 * f, ca = Math.cos(p.r) * s, sa = Math.sin(p.r) * s; pa.moveTo(p.x - ca, p.y - sa); pa.lineTo(p.x - sa * 0.4, p.y + ca * 0.4); pa.lineTo(p.x + ca, p.y + sa); pa.lineTo(p.x + sa * 0.4, p.y - ca * 0.4); pa.closePath(); }
    else { pa.moveTo(p.x, p.y); pa.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); }
  }
  const hk = haloK();
  for (const k in ps) { const cl = EL[k]; for (let b = 0; b < 2; b++) { const p = ps[k][b], a = b ? 0.45 : 1; c.strokeStyle = cl[1]; c.globalAlpha = Math.min(1, 0.28 * a * hk); c.lineWidth = lw * 3.4; c.stroke(p); c.strokeStyle = cl[2]; c.globalAlpha = 0.9 * a; c.lineWidth = lw * 1.1; c.stroke(p); } }
}
// a fast pointing finger is a whip of fire: it cuts the seals and bolts it passes through
function slashSeg(x0, y0, x1, y1, sp) {
  if (!gamePlaying() || sp < 5.5 * worldScale) return;
  const dm = game.fx.power > 0 ? 2 : 1; let hit = false;
  for (const T of game.targets) {
    if (time - (T.slT || -9) < 0.3 || segDist(T.x, T.y, x0, y0, x1, y1) > T.r * 1.05) continue;
    T.slT = time; T.wob = 1; hit = true;
    if (T.armor > 0) { T.armor = Math.max(0, T.armor - 0.5); glass(0.15, 1200); }
    else if (!T.runeOnly) T.hp -= 0.55 * dm;
    rune.cuts.push({ x: T.x, y: T.y, dx: x1 - x0, dy: y1 - y0, r: T.r, t: 0 });
    sparkLine(T.x - (x1 - x0) * 0.3, T.y - (y1 - y0) * 0.3, T.x + (x1 - x0) * 0.3, T.y + (y1 - y0) * 0.3, 24, 1);
  }
  for (const b of game.bolts) if (b.hp > 0 && segDist(b.x, b.y, x0, y0, x1, y1) < b.r * 1.6) { b.hp = 0; hit = true; }
  const B = game.boss;
  if (B && time - (B.slT || -9) > 0.25 && segDist(B.x, B.y, x0, y0, x1, y1) < B.r) {
    B.slT = time; B.wob = Math.max(B.wob, 0.6); hit = true;
    if (B.armor > 0) B.armor = Math.max(0, B.armor - 0.08); else B.hp -= 0.012 * dm / B.tough;
    rune.cuts.push({ x: B.x, y: B.y, dx: x1 - x0, dy: y1 - y0, r: B.r * 0.7, t: 0 });
  }

}
// which seals carry a rune: all of them in Rün Ustası, some from wave 2 in the other modes
function runeAssign(T, Lv) {
  if (T.kind === 'dark') return;
  const m = game.mode, pool = m === 'rune' ? RK.slice(0, Lv >= 4 ? 6 : Lv >= 3 ? 5 : Lv >= 2 ? 4 : 3) : RK;
  const p = m === 'rune' ? 1 : m === 'adv' ? (game.wave >= 2 ? 0.28 : 0) : m === 'time' ? 0.2 : 0.15;
  if (GR() >= p) return;
  T.rune = pool[(GR() * pool.length) | 0];
  if (m === 'rune') { T.runeOnly = true; T.life = Math.max(6.5, 13.5 - 0.45 * Lv); T.vx *= 0.6; T.vy *= 0.6; }
  if (game.phase === 'play') tip('rune', T.x, T.y - T.r * 1.8, RUNES[T.rune].c);
}
function arcanaTick() {
  const B = game.boss;
  if (B && game.on) { if (B.armor > 0.05 && !B.rune) B.rune = RK[(Math.random() * RK.length) | 0]; else if (B.armor <= 0) B.rune = null; }
}

// ---- drawing
function arcanaDraw(dt, now) {
  if (!fx) return;
  arcanaTick();
  const c = fx, w = fxc.width, h = fxc.height, lw = Math.max(1, 1.15 * fxPr), sc = sealCols(), m = Math.max(0.25, S.magic);
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineJoin = 'round';
  // the faint guide: the rune your stroke is turning into, drawn whole and dashed
  { const want = rune.on && rune.guess ? 1 : 0; rune.ga = (rune.ga || 0) + (want - (rune.ga || 0)) * Math.min(1, dt * (want ? 6 : 3));
    const g = rune.guess || rune.gLast;
    if (g && rune.ga > 0.02) {
      c.beginPath(); for (let i = 0; i < g.pts.length; i += 2) { const px = toSX(g.pts[i]), py = toSY(g.pts[i + 1]); if (i) c.lineTo(px, py); else c.moveTo(px, py); }
      c.setLineDash([7 * fxPr, 9 * fxPr]); c.lineDashOffset = -time * 40 * fxPr; glowStroke(c, RUNES[g.k].c, 0.32 * rune.ga * m, lw * 1.5); c.setLineDash([]);
      const ex = toSX(g.pts[g.pts.length - 2]), ey = toSY(g.pts[g.pts.length - 1]); c.beginPath(); c.arc(ex, ey, 5 * fxPr * (1 + 0.25 * Math.sin(time * 8)), 0, TAU); glowStroke(c, RUNES[g.k].c, 0.5 * rune.ga * m, lw * 1.4);
    }
  }
  // charge: while you draw, motes of the guessed element stream into the fingertip
  if (rune.on && rune.chg > 0.15 && rune.trail.length) {
    const hd = rune.trail[rune.trail.length - 1], el = rune.guess ? RUNE_EL[rune.guess.k] : 'fire', hx = toSX(hd.x), hy = toSY(hd.y);
    rune.cem = Math.min(8, (rune.cem || 0) + dt * 55 * rune.chg * Math.max(0.3, S.sparks));
    while (rune.cem >= 1) { rune.cem--; const a = Math.random() * TAU, r = (50 + Math.random() * 40) * fxPr; elemP(hx + Math.cos(a) * r, hy + Math.sin(a) * r, -Math.cos(a) * r / 0.3, -Math.sin(a) * r / 0.3, 0.28, el, true); }
  }
  // the burning line your finger draws
  if (rune.trail.length > 1) {
    const ps = [new Path2D(), new Path2D(), new Path2D()], tr = rune.trail;
    for (let i = 1; i < tr.length; i++) { const age = now - tr[i].t, b = age < 150 ? 0 : age < 330 ? 1 : 2, p = ps[b]; p.moveTo(toSX(tr[i - 1].x), toSY(tr[i - 1].y)); p.lineTo(toSX(tr[i].x), toSY(tr[i].y)); }
    [1, 0.6, 0.28].forEach((a, b) => {
      const p = ps[b], fl = 0.85 + Math.random() * 0.15;
      c.strokeStyle = sc[0]; c.globalAlpha = 0.22 * a * m * fl; c.lineWidth = lw * 10; c.stroke(p);
      c.strokeStyle = sc[1]; c.globalAlpha = 0.8 * a * m * fl; c.lineWidth = lw * 3.4; c.stroke(p);
      c.strokeStyle = sc[2]; c.globalAlpha = 0.95 * a * m; c.lineWidth = lw * 1.3; c.stroke(p);
    });
    const hd = tr[tr.length - 1];
    if (modeKey === 'point' && now - hd.t < 60) {
      rune.em = Math.min(12, rune.em + dt * (30 + Math.min(120, rune.sp / worldScale * 14)) * S.sparks);
      while (rune.em >= 1) { rune.em--; const a = Math.random() * TAU, s = (40 + Math.random() * 160) * fxPr; addSpark(toSX(hd.x), toSY(hd.y), Math.cos(a) * s, Math.sin(a) * s, 0.25 + Math.random() * 0.35, 0.6); }
    }
  }
  // shock rings
  for (let i = rune.waves.length - 1; i >= 0; i--) {
    const q = rune.waves[i]; q.t += dt; const u = q.t / q.life; if (u >= 1) { rune.waves.splice(i, 1); continue; }
    const e = 1 - Math.pow(1 - u, 3); c.beginPath(); c.arc(toSX(q.x), toSY(q.y), Math.max(1, toSL(q.r) * (0.2 + 0.8 * e)), 0, TAU);
    glowStroke(c, q.col, (1 - u) * 0.9, lw * (1 + 3 * (1 - u)));
  }
  // slash marks across the seals you cut
  for (let i = rune.cuts.length - 1; i >= 0; i--) {
    const q = rune.cuts[i]; q.t += dt; if (q.t > 0.3) { rune.cuts.splice(i, 1); continue; }
    const l = Math.hypot(q.dx, q.dy) || 1, ux = q.dx / l, uy = q.dy / l, r = q.r * 1.5, a = 1 - q.t / 0.3;
    c.beginPath(); c.moveTo(toSX(q.x - ux * r), toSY(q.y - uy * r)); c.lineTo(toSX(q.x + ux * r), toSY(q.y + uy * r)); fireStroke(c, ['#ff8a2a', '#ffe08a', '#ffffff'], a, lw * 2.4);
  }
  // spells
  for (let i = rune.fx.length - 1; i >= 0; i--) {
    const q = rune.fx[i]; q.t += dt; const u = q.t / q.life; if (u >= 1) { rune.fx.splice(i, 1); continue; }
    if (q.k === 'bind') {
      const x = toSX(q.x), y = toSY(q.y), Rr = toSL(worldScale * (0.6 + 2.2 * (1 - Math.pow(1 - u, 2))));
      c.beginPath(); for (let k = 0; k < 3; k++) c.ellipse(x, y, Rr, Rr * 0.28, q.t * 2.2 + k * Math.PI / 3, 0, TAU);
      fireStroke(c, ['#8a0018', '#ff3a4a', '#ffd0d0'], (1 - u) * 0.95, lw * 1.6);
      // a ring of frost crystals opens with the bands
      c.beginPath(); for (let k = 0; k < 12; k++) { const a = k * TAU / 12 + q.t * 0.6, r1 = Rr * 0.55, r2 = Rr * 0.8, bx = x + Math.cos(a) * Rr * 0.7, by = y + Math.sin(a) * Rr * 0.7, br = Rr * 0.07;
        c.moveTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); c.lineTo(x + Math.cos(a) * r2, y + Math.sin(a) * r2);
        c.moveTo(bx, by); c.lineTo(bx + Math.cos(a + 0.7) * br, by + Math.sin(a + 0.7) * br); c.moveTo(bx, by); c.lineTo(bx + Math.cos(a - 0.7) * br, by + Math.sin(a - 0.7) * br); }
      glowStroke(c, '#bfeaff', (1 - u) * 0.8, lw * 1.1);
    } else if (q.k === 'vortex') {
      const x = toSX(q.x), y = toSY(q.y), R0 = toSL(worldScale * 2.4), a = u < 0.15 ? u / 0.15 : 1 - (u - 0.15) / 0.85, col = RUNES.s.c;
      c.beginPath();
      for (let arm = 0; arm < 4; arm++) for (let k = 0; k <= 26; k++) { const v = k / 26, ang = arm * TAU / 4 + q.t * 5 + v * 4.2, rr = R0 * (0.1 + v * (0.7 + 0.3 * u)), px = x + Math.cos(ang) * rr, py = y + Math.sin(ang) * rr * 0.85; if (k) c.lineTo(px, py); else c.moveTo(px, py); }
      fireStroke(c, ['#5a3aff', col, '#ffffff'], a * 0.9, lw * 1.3);
      q.em = Math.min(20, q.em + dt * 110 * S.sparks);
      while (q.em >= 1) { q.em--; const an = Math.random() * TAU, rr = R0 * (0.3 + Math.random() * 0.7); elemP(x + Math.cos(an) * rr, y + Math.sin(an) * rr, -Math.sin(an) * 260 * fxPr - Math.cos(an) * 120 * fxPr, Math.cos(an) * 260 * fxPr - Math.sin(an) * 120 * fxPr, 0.5, 'wind'); }
    } else if (q.k === 'zap') {
      c.beginPath();
      for (let s = 1; s < q.pts.length; s++) {
        const [ax, ay] = q.pts[s - 1], [bx, by] = q.pts[s], nx = -(by - ay), ny = bx - ax, nl = Math.hypot(nx, ny) || 1;
        c.moveTo(toSX(ax), toSY(ay));
        for (let k = 1; k <= 9; k++) { const v = k / 9, j = k < 9 ? (Math.random() - 0.5) * 0.35 * worldScale : 0; c.lineTo(toSX(ax + (bx - ax) * v + nx / nl * j), toSY(ay + (by - ay) * v + ny / nl * j)); }
      }
      const a = (1 - u) * (0.7 + 0.3 * Math.random());
      c.strokeStyle = '#3a8cff'; c.globalAlpha = 0.3 * a; c.lineWidth = lw * 9; c.stroke();
      c.strokeStyle = '#9fe6ff'; c.globalAlpha = 0.85 * a; c.lineWidth = lw * 3; c.stroke();
      c.strokeStyle = '#ffffff'; c.globalAlpha = a; c.lineWidth = lw * 1.2; c.stroke();
    } else if (q.k === 'cut') {
      const y = toSY(q.y), head = Math.min(1, q.t / 0.18), a = q.t < 0.18 ? 1 : 1 - (q.t - 0.18) / (q.life - 0.18);
      const gg = c.createLinearGradient(0, y - 40 * fxPr, 0, y + 40 * fxPr); gg.addColorStop(0, 'rgba(255,140,30,0)'); gg.addColorStop(0.5, 'rgba(255,200,90,0.5)'); gg.addColorStop(1, 'rgba(255,140,30,0)');
      c.globalAlpha = a * 0.7; c.fillStyle = gg; c.fillRect(0, y - 40 * fxPr, w * head, 80 * fxPr);
      c.beginPath(); c.moveTo(0, y); c.lineTo(w * head, y); fireStroke(c, ['#ff6a12', '#ffd54a', '#ffffff'], a, lw * 2.6);
    } else if (q.k === 'pillar') {
      const x = toSX(q.x), bw = toSL(0.5 * worldScale), rise = Math.min(1, q.t / 0.2), a = q.t < 0.2 ? 1 : 1 - (q.t - 0.2) / (q.life - 0.2);
      const gg = c.createLinearGradient(x - bw, 0, x + bw, 0); gg.addColorStop(0, 'rgba(60,255,160,0)'); gg.addColorStop(0.5, 'rgba(200,255,230,0.75)'); gg.addColorStop(1, 'rgba(60,255,160,0)');
      c.globalAlpha = a * 0.75; c.fillStyle = gg; c.fillRect(x - bw, h * (1 - rise), bw * 2, h * rise);
      c.beginPath(); c.moveTo(x, h); c.lineTo(x, h * (1 - rise)); glowStroke(c, '#ffffff', a, lw * 2);
      q.em = Math.min(20, q.em + dt * 140 * S.sparks);
      while (q.em >= 1) { q.em--; addSpark(x + (Math.random() - 0.5) * bw * 1.6, h * Math.random(), (Math.random() - 0.5) * 40 * fxPr, -(200 + Math.random() * 400) * fxPr, 0.4 + Math.random() * 0.4, -0.4); }
    }
  }
  // fire arrows
  for (let i = rune.arrows.length - 1; i >= 0; i--) {
    const q = rune.arrows[i];
    if (game.on && game.phase === 'play' && !gamePlaying()) { c.beginPath(); for (let k = 0; k < q.tr.length; k += 2) { const px = toSX(q.tr[k]), py = toSY(q.tr[k + 1]); if (k) c.lineTo(px, py); else c.moveTo(px, py); } fireStroke(c, ['#ff5a12', '#ffae3a', '#fff1c4'], 0.6, lw * 1.8); continue; }
    q.t += dt;
    let T = q.tg; const alive = T && (T === game.boss || game.targets.includes(T));
    if (!alive && game.on && game.phase === 'play') { T = q.tg = game.targets.filter(o => !o.runeOnly).sort((p, r) => Math.hypot(p.x - q.x, p.y - q.y) - Math.hypot(r.x - q.x, r.y - q.y))[0] || game.boss || null; }
    if (T && q.t > 0.18) { const dx = T.x - q.x, dy = T.y - q.y, d = Math.hypot(dx, dy) || 1, sp = 9 * worldScale; q.vx += (dx / d * sp - q.vx) * Math.min(1, dt * 7); q.vy += (dy / d * sp - q.vy) * Math.min(1, dt * 7);
      if (d < T.r * 0.9) { if (T === game.boss) bossHit(T, 0.03, 0.35, 'fire'); else spellHit(T, 0.7, false, 'fire'); fxBurst(q.x, q.y, 0.25); sndAt = q.x; arrowHitSound(); sndAt = null; rune.arrows.splice(i, 1); continue; } }
    q.x += q.vx * dt; q.y += q.vy * dt; q.tr.push(q.x, q.y); if (q.tr.length > 16) q.tr.splice(0, 2);
    if (q.t > 2.6 || Math.abs(q.x) > halfW * 1.3 || Math.abs(q.y) > halfH * 1.3) { rune.arrows.splice(i, 1); continue; }
    c.beginPath(); for (let k = 0; k < q.tr.length; k += 2) { const px = toSX(q.tr[k]), py = toSY(q.tr[k + 1]); if (k) c.lineTo(px, py); else c.moveTo(px, py); }
    fireStroke(c, ['#ff5a12', '#ffae3a', '#fff1c4'], 0.95, lw * 1.8);
    if (Math.random() < 0.6) addSpark(toSX(q.x), toSY(q.y), (Math.random() - 0.5) * 80 * fxPr, (Math.random() - 0.5) * 80 * fxPr, 0.25, 0.5);
  }
  movesDraw(c, dt, lw);
  elemDraw(c, dt, lw);
  tutDraw(c, now, lw);
  handFxDraw(c, now, lw);
  // runes you just cast, shown big and clean for a moment
  for (let i = rune.fl.length - 1; i >= 0; i--) {
    const q = rune.fl[i]; q.t += dt; if (q.t > 0.75) { rune.fl.splice(i, 1); continue; }
    const u = q.t / 0.75; c.beginPath(); pathRune(c, q.k, toSX(q.x), toSY(q.y), toSL(worldScale * (1 + 0.5 * u))); fireStroke(c, runeCols(q.k), (1 - u) * 0.95, lw * 3);
  }
  // game: runes on the seals and the boss, binding bands, the spell bar
  if (game.on && game.phase !== 'menu' && game.phase !== 'off') {
    for (const T of game.targets) {
      const x = toSX(T.x), y = toSY(T.y), Rr = toSL(T.r) * Math.min(1, T.age / 0.4);
      if (Rr < 2) continue;
      if (T.rune) {
        const warn = T.runeOnly && T.age / T.life > 0.72 ? 0.5 + 0.5 * Math.sin(time * 16) : 1;
        c.beginPath(); pathRune(c, T.rune, x, y, Rr * 0.95); fireStroke(c, runeCols(T.rune), 0.95 * warn, lw * 2.6);
        if (T.runeOnly) { c.beginPath(); c.arc(x, y, Rr * 1.42, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0, 1 - T.age / T.life)); glowStroke(c, RUNES[T.rune].c, 0.6, lw * 1.4); }
      }
      if (T.bind > 0) { c.beginPath(); for (let k = 0; k < 3; k++) c.ellipse(x, y, Rr * 1.35, Rr * 0.34, time * 1.6 + k * Math.PI / 3, 0, TAU); fireStroke(c, ['#8a0018', '#ff3a4a', '#ffd0d0'], Math.min(1, T.bind) * 0.9, lw * 1.2);
        c.beginPath(); for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + T.x, r1 = Rr * 0.9, r2 = Rr * 1.22, bx = x + Math.cos(a) * Rr * 1.08, by = y + Math.sin(a) * Rr * 1.08, br = Rr * 0.12; c.moveTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); c.lineTo(x + Math.cos(a) * r2, y + Math.sin(a) * r2); c.moveTo(bx, by); c.lineTo(bx + Math.cos(a + 0.7) * br, by + Math.sin(a + 0.7) * br); c.moveTo(bx, by); c.lineTo(bx + Math.cos(a - 0.7) * br, by + Math.sin(a - 0.7) * br); }
        glowStroke(c, '#bfeaff', Math.min(1, T.bind) * 0.75, lw); }
    }
    for (const b of game.bolts) if (b.bind > 0) { const x = toSX(b.x), y = toSY(b.y), Rr = toSL(b.r) * 1.8; c.beginPath(); c.ellipse(x, y, Rr, Rr * 0.35, time * 2, 0, TAU); c.ellipse(x, y, Rr, Rr * 0.35, time * 2 + Math.PI / 2, 0, TAU); fireStroke(c, ['#8a0018', '#ff3a4a', '#ffd0d0'], Math.min(1, b.bind), lw); }
    const B = game.boss;
    if (B) {
      const x = toSX(B.x), y = toSY(B.y), Rr = toSL(B.r);
      if (B.rune) { const pu = 0.75 + 0.25 * Math.sin(time * 6); c.beginPath(); pathRune(c, B.rune, x, y + Rr * 0.5, Rr * 0.34); fireStroke(c, runeCols(B.rune), pu, lw * 2.4); }
      if (B.bind > 0) { c.beginPath(); for (let k = 0; k < 3; k++) c.ellipse(x, y, Rr * 1.25, Rr * 0.3, time * 1.2 + k * Math.PI / 3, 0, TAU); fireStroke(c, ['#8a0018', '#ff3a4a', '#ffd0d0'], Math.min(1, B.bind), lw * 1.6); }
    }
    // spell bar: the five runes, each with its cooldown
    const n = RK.length, gap = Math.min(54 * fxPr, w / (n + 1)), y0 = h - 58 * fxPr, r0 = 17 * fxPr;
    RK.forEach((k, j) => {
      const x = w / 2 + (j - (n - 1) / 2) * gap, left = Math.max(0, (rune.cd[k] || 0) - time), ready = left <= 0, col = RUNES[k].c;
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.45; c.fillStyle = '#05040a'; c.beginPath(); c.arc(x, y0, r0 * 1.1, 0, TAU); c.fill();
      c.globalCompositeOperation = 'lighter';
      c.beginPath(); c.arc(x, y0, r0, -Math.PI / 2, -Math.PI / 2 + TAU * (ready ? 1 : 1 - left / RUNES[k].cd)); glowStroke(c, col, ready ? 0.9 : 0.4, lw * 1.4);
      c.beginPath(); pathRune(c, k, x, y0, r0 * 0.95); glowStroke(c, ready ? col : '#ffffff', ready ? 1 : 0.3, lw * 1.6);
    });
  }
  c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1;
}

// ---- sounds for the runes and spells
function runeOkSound(k, pw = 1, g = true) {
  if (!sndOK()) return;
  const base = { v: 0, a: 3, z: 5, h: 7, i: 10, s: 2 }[k] || 0;
  if (g) [0, 7, 12, 19].forEach((s, j) => bell(293.66 * NOTE(base + s), 0.06 * pw, 1.1, j * 0.05));
  whoosh(0.28 * pw, 0.45, 300, 2800); crackle(0.12 * pw, 0.4, 24, 1);
}
function slashSound() { whoosh(0.3, 0.14, 4600, 1300); crackle(0.09, 0.1, 8, 1); boom(0.08, 180); }
function bindSound() { boom(0.45, 62); crackle(0.18, 0.9, 50, -0.5); swell([110, 146.83, 164.81], 0.12, 1.6); gmDuck(0.5); }
function arrowSound() { for (let k = 0; k < 4; k++) whoosh(0.2, 0.3, 900, 3800, k * 0.07); crackle(0.12, 0.45, 26, 1); }
function arrowHitSound() { crackle(0.1, 0.12, 10, 1); boom(0.09, 150); }
function zapSound() { crackle(0.32, 0.3, 60, 2); zap(0.14); boom(0.22, 120); gmDuck(0.4); }
function cutSound() { whoosh(0.6, 0.45, 5200, 500); boom(0.28, 90); crackle(0.14, 0.4, 24, 1); gmDuck(0.4); }
function windSound() { whirr(0.32, 1.1); whoosh(0.45, 1.0, 300, 2400); whoosh(0.3, 0.8, 2600, 400, 0.25); swell([146.83, 220, 293.66], 0.08, 1.4); gmDuck(0.4); }
function pillarSound() { swell([220, 329.63, 440, 659.25], 0.13, 1.3); boom(0.45, 58); whoosh(0.4, 0.8, 250, 3800); gmDuck(0.5); }

// ---- the game's own music: drums and bass only while you play, faster with each wave, heavier at the boss
const gm = { bus: null, next: 0, step: 0, bar: 0, duck: 0, lt: 0 };
const GM_ROOT = [73.42, 58.27, 65.41, 55], GM_CH = [[293.66, 349.23, 440, 587.33], [233.08, 293.66, 349.23, 466.16], [261.63, 329.63, 392, 523.25], [220, 261.63, 329.63, 440]];
function gmDuck(v) { gm.duck = Math.max(gm.duck, v); }
function gmusTick() {
  const c = snd.ctx; if (!c || c.state !== 'running') return;
  const play = game.on && game.phase === 'play' && !game.paused && !sheetOpen && S.gmus > 0;
  if (!gm.bus) { if (!play) return; gm.bus = c.createGain(); gm.bus.gain.value = 0; gm.bus.connect(snd.bus); const wv = c.createGain(); wv.gain.value = 0.16; gm.bus.connect(wv); wv.connect(snd.revIn); }
  const t = c.currentTime, dtc = Math.min(0.2, t - (gm.lt || t)); gm.lt = t; gm.duck *= Math.exp(-dtc * 2.2);
  gm.bus.gain.setTargetAtTime(play ? S.gmus * 0.55 * (1 - 0.55 * gm.duck) : 0, t, play ? 0.08 : 0.25);
  if (!play) { gm.next = 0; return; }
  const boss = !!game.boss, lv = game.level || 1;
  const bpm = Math.min(120, 96 + 1.4 * Math.min(lv, 12) + (boss ? 8 : 0)), sx = 60 / bpm / 4;
  const layer = boss || game.combo >= 10 ? 3 : lv >= 3 || game.combo >= 5 ? 2 : 1;
  if (!gm.next || gm.next < t) { gm.next = t + 0.06; gm.step = 0; }
  while (gm.next < t + 0.14) { gmStep(gm.step, gm.next, layer, boss, sx); gm.next += sx; gm.step = (gm.step + 1) % 16; if (!gm.step) gm.bar++; }
}
function gmStep(s, t, layer, boss, sx) {
  const ch = gm.bar % 4;
  if (s === 0 || s === 8 || (boss && (s === 4 || s === 12)) || (layer >= 2 && s === 10)) gmDrum(t, s % 8 === 0 ? 0.9 : 0.55, 62, 0.34);
  if (s === 6 || s === 14 || (layer >= 3 && (s === 11 || s === 15))) gmDrum(t, 0.32, s === 14 ? 150 : 185, 0.16);
  if (layer >= 2 && s % 2 === 0) gmShake(t, s % 4 === 2 ? 0.12 : 0.05);
  if (s === 0 || s === 3 || s === 8 || s === 11 || (layer >= 2 && s === 14)) gmBass(t, GM_ROOT[ch] * (s === 11 ? 1.5 : 1), sx * 2.2);
  if (layer >= 3 && s % 2 === 0) gmArp(t, GM_CH[ch][(s / 2 + gm.bar) % 4] * 2, 0.045);
  else if (layer >= 2 && (s === 2 || s === 10)) gmArp(t, GM_CH[ch][(s >> 3) % 4] * 2, 0.04);
}
function gmDrum(t, amp, f, dur) {
  const c = snd.ctx, o = c.createOscillator(), g = c.createGain();
  o.frequency.setValueAtTime(f * 1.9, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.03); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(amp, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(gm.bus); o.start(t); o.stop(t + dur + 0.02);
  const s = c.createBufferSource(); s.buffer = snd.nb; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; const g2 = c.createGain();
  g2.gain.setValueAtTime(0.0001, t); g2.gain.exponentialRampToValueAtTime(amp * 0.35, t + 0.002); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
  s.connect(lp); lp.connect(g2); g2.connect(gm.bus); s.start(t, Math.random(), 0.08);
}
function gmShake(t, amp) {
  const c = snd.ctx, s = c.createBufferSource(); s.buffer = snd.nb; const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7000; const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(amp, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  s.connect(hp); hp.connect(g); g.connect(gm.bus); s.start(t, Math.random(), 0.06);
}
function gmBass(t, f, dur) {
  const c = snd.ctx, lp = c.createBiquadFilter(), g = c.createGain(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(700, t); lp.frequency.exponentialRampToValueAtTime(220, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  lp.connect(g); g.connect(gm.bus);
  for (const [ty, mul, a] of [['triangle', 1, 1], ['sine', 0.5, 0.8]]) { const o = c.createOscillator(), og = c.createGain(); o.type = ty; o.frequency.value = f * mul; og.gain.value = a; o.connect(og); og.connect(lp); o.start(t); o.stop(t + dur + 0.02); }
}
function gmArp(t, f, amp) {
  const c = snd.ctx, g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(amp, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); g.connect(gm.bus);
  for (const r of [1, 2.01]) { const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f * r; const og = c.createGain(); og.gain.value = r > 1 ? 0.3 : 1; o.connect(og); og.connect(g); o.start(t); o.stop(t + 0.32); }
}
