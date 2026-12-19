// TAARRUZ · magic (classic script; shares the page's top-level names with the other js/ files, loaded in order)
'use strict';
// ---------------------------------------------------------------- magic overlay: original mystic seals, portals, spell bursts and the target game
const fxc = document.createElement('canvas'); fxc.id = 'fx';
const stageEl = $('#stage');
let fx = null, fxPr = 1, fxShaking = false, fxQual = isMobile ? 0.75 : 0.85;
const FX = { shake: 0, flash: 0, slow: 0, stop: 0, red: 0, preview: 0, sparks: [] };
function fxInit() { stageEl.appendChild(fxc); fx = fxc.getContext('2d'); fxResize(); ambInit(); }
function fxResize() {
  if (!fx) return;
  const top = Math.min(devicePixelRatio || 1, isMobile ? 1.5 : 2);
  fxPr = Math.max(0.6, Math.min(top, top * fxQual));
  fxc.width = Math.round(W * fxPr); fxc.height = Math.round(H * fxPr);
}
function rng(s) { s = (s >>> 0) || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
function gcd(a, b) { while (b) { const t = a % b; a = b; b = t; } return a; }
const toSX = x => (W / 2 + x / halfW * W / 2) * fxPr, toSY = y => (H / 2 - y / halfH * H / 2) * fxPr, toSL = l => l / halfW * W / 2 * fxPr;

// 48 invented glyphs: strokes on a 3x3 grid, a dot or a small arc
const GLYPHS = (() => {
  const r = rng(77), P = [[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]], out = [];
  for (let g = 0; g < 48; g++) {
    const s = [], n = 2 + Math.floor(r() * 3); let a = Math.floor(r() * 9);
    for (let k = 0; k < n; k++) { let b = Math.floor(r() * 9); if (b === a) b = (b + 4) % 9; s.push(P[a][0], P[a][1], P[b][0], P[b][1]); a = r() < 0.65 ? b : Math.floor(r() * 9); }
    out.push({ s, dot: r() < 0.45 ? P[Math.floor(r() * 9)] : null, arc: r() < 0.3 ? r() * TAU : -1 });
  }
  return out;
})();
function pathGlyph(c, g, x, y, s, a) {
  const ca = Math.cos(a) * s, sa = Math.sin(a) * s, q = g.s;
  for (let k = 0; k < q.length; k += 4) { c.moveTo(x + q[k] * ca - q[k + 1] * sa, y + q[k] * sa + q[k + 1] * ca); c.lineTo(x + q[k + 2] * ca - q[k + 3] * sa, y + q[k + 2] * sa + q[k + 3] * ca); }
  if (g.dot) { const dx = x + (g.dot[0] * ca - g.dot[1] * sa) * 0.5, dy = y + (g.dot[0] * sa + g.dot[1] * ca) * 0.5; c.moveTo(dx + s * 0.18, dy); c.arc(dx, dy, s * 0.18, 0, TAU); }
  if (g.arc >= 0) { const b = g.arc + a; c.moveTo(x + Math.cos(b) * s * 1.25, y + Math.sin(b) * s * 1.25); c.arc(x, y, s * 1.25, b, b + 2.2); }
}
// a seal is a stack of layers: glyph rings, tick rings, polygons, star polygons, orbits, spokes, broken arcs
const SK = ['glyphs', 'ticks', 'ring2', 'poly', 'star', 'orbs', 'spokes', 'arcs', 'glyphs', 'ticks'];
function makeSigil(sd, rich = 1) {
  const r = rng(sd * 7919 + 13), L = [{ k: 'ring', r: 1, sp: 0, ph: 0 }];
  const n = Math.max(3, Math.round((6 + r() * 3) * rich));
  for (let i = 0; i < n; i++) {
    L.push({ k: i === 0 ? 'glyphs' : i === n - 1 ? 'star' : SK[Math.floor(r() * SK.length)], r: 0.94 - i / n * 0.8, n: [3, 4, 5, 6, 8, 12][Math.floor(r() * 6)],
      m: 10 + Math.floor(r() * 16), sp: (0.1 + r() * 0.4) * (i % 2 ? -1 : 1), g: Math.floor(r() * 48), ph: r() * TAU });
  }
  return L;
}
function pathSigil(c, L, x, y, R, t, spin, rot = 0) {
  for (const l of L) {
    const rr = R * l.r, a0 = l.ph + rot + t * l.sp * spin;
    if (rr < 1) continue;
    switch (l.k) {
      case 'ring': c.moveTo(x + rr, y); c.arc(x, y, rr, 0, TAU); break;
      case 'ring2': c.moveTo(x + rr, y); c.arc(x, y, rr, 0, TAU); c.moveTo(x + rr * 0.95, y); c.arc(x, y, rr * 0.95, 0, TAU); break;
      case 'ticks':
        for (let k = 0; k < l.m * 2; k++) { const a = a0 + k * Math.PI / l.m, ln = k % 4 === 0 ? 0.1 : 0.045, ca = Math.cos(a), sa = Math.sin(a); c.moveTo(x + ca * rr, y + sa * rr); c.lineTo(x + ca * rr * (1 - ln), y + sa * rr * (1 - ln)); }
        c.moveTo(x + rr, y); c.arc(x, y, rr, 0, TAU); break;
      case 'glyphs': {
        const s = Math.min(rr * 0.09, rr * TAU / l.m * 0.3);
        for (let k = 0; k < l.m; k++) { const a = a0 + k * TAU / l.m; pathGlyph(c, GLYPHS[(l.g + k) % 48], x + Math.cos(a) * (rr - s * 1.6), y + Math.sin(a) * (rr - s * 1.6), s, a + Math.PI / 2); }
        c.moveTo(x + rr, y); c.arc(x, y, rr, 0, TAU);
        const r2 = rr - s * 3.2; if (r2 > 1) { c.moveTo(x + r2, y); c.arc(x, y, r2, 0, TAU); }
        break;
      }
      case 'poly':
        for (let k = 0; k <= l.n; k++) { const a = a0 + k * TAU / l.n; if (k) c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
        break;
      case 'star': {
        const n = Math.max(5, l.n), st = n === 12 ? 5 : n === 8 ? 3 : 2, g = gcd(n, st);
        for (let s0 = 0; s0 < g; s0++) for (let k = 0; k <= n / g; k++) { const a = a0 + ((s0 + k * st) % n) * TAU / n; if (k) c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
        break;
      }
      case 'rose': { // girih rosette: an n-point star whose points open into kite petals around an inner polygon
        const n = l.n, ri = rr * 0.6, rc2 = rr * 0.36, P = (a, q) => [x + Math.cos(a) * q, y + Math.sin(a) * q];
        for (let k = 0; k < n; k++) {
          const a = a0 + k * TAU / n, h = Math.PI / n, L0 = P(a - h, ri), T = P(a, rr), R0 = P(a + h, ri), C0 = P(a, rc2), C1 = P(a + 2 * h, rc2);
          c.moveTo(L0[0], L0[1]); c.lineTo(T[0], T[1]); c.lineTo(R0[0], R0[1]); c.lineTo(C0[0], C0[1]); c.lineTo(L0[0], L0[1]); c.moveTo(C0[0], C0[1]); c.lineTo(C1[0], C1[1]);
        }
        break;
      }
      case 'hexa':
        for (const f of [1, 0.88]) for (let s0 = 0; s0 < 2; s0++) for (let k = 0; k <= 3; k++) { const a = a0 + s0 * Math.PI / 3 + k * TAU / 3, px = x + Math.cos(a) * rr * f, py = y + Math.sin(a) * rr * f; if (k) c.lineTo(px, py); else c.moveTo(px, py); }
        break;
      case 'orbs':
        for (let k = 0; k < l.n; k++) { const a = a0 + k * TAU / l.n, ox = x + Math.cos(a) * rr, oy = y + Math.sin(a) * rr, orr = R * 0.045; c.moveTo(ox + orr, oy); c.arc(ox, oy, orr, 0, TAU); }
        break;
      case 'spokes':
        for (let k = 0; k < l.n * 2; k++) { const a = a0 + k * Math.PI / l.n, ca = Math.cos(a), sa = Math.sin(a); c.moveTo(x + ca * rr * 0.55, y + sa * rr * 0.55); c.lineTo(x + ca * rr, y + sa * rr); }
        break;
      case 'arcs':
        for (let k = 0; k < l.n; k++) { const a = a0 + k * TAU / l.n; c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); c.arc(x, y, rr, a, a + TAU / l.n * 0.62); }
        break;
    }
  }
}
// how strong the soft halo around bright lines is: Işıma in Ayar, 0.55 gives the old look
function haloK() { return 0.35 + 1.2 * S.bloom; }
function glowStroke(c, col, alpha, w) {
  c.strokeStyle = col;
  c.globalAlpha = Math.min(1, alpha * 0.22 * haloK()); c.lineWidth = w * 3.2; c.stroke();
  c.globalAlpha = Math.min(1, alpha); c.lineWidth = w; c.stroke();
}
// seal colours: a fiery orange spell of sparks, or the particle colours
function sealCols() { return S.mcol ? [magicCol[0], magicCol[1], '#ffffff'] : ['#ff6a12', '#ffae3a', '#fff1c4']; }
// three passes: a wide ember glow, a burning line and a hot white core that flickers a little
function fireStroke(c, cols, alpha, w) {
  const fl = 0.84 + Math.random() * 0.16;
  c.strokeStyle = cols[0]; c.globalAlpha = Math.min(1, alpha * 0.2 * fl * haloK()); c.lineWidth = w * 4.6; c.stroke();
  c.strokeStyle = cols[1]; c.globalAlpha = Math.min(1, alpha * 0.72 * fl); c.lineWidth = w * 1.7; c.stroke();
  c.strokeStyle = cols[2]; c.globalAlpha = Math.min(1, alpha * 0.9); c.lineWidth = w * 0.7; c.stroke();
}

// The player's rings: an Islamic feel without any real words. Bands of invented, meaningless
// calligraphy-like strokes (nesih-like flowing, kufi-like square), star-lattice and rumi vine bands,
// and girih rosettes. No letters or fonts are used, so no band can ever spell a word.
const HAT_LW = [0.085, 0.075, 0.045, 0.055];
const hatCache = new Map(); let hatKey = '', hatBudget = 2;
// strokes for one band in local units: u along the band, v across it (+ is outward), band height 1
function hatStrokes(st, sd, Cu) {
  const r = rng(sd * 6151 + st * 97 + 3), S = [], F = [];
  const ln = (...p) => { const a = []; for (let i = 0; i < p.length; i += 2) a.push([p[i], p[i + 1]]); S.push(a); };
  const curve = (f, a, b, n = 14) => { const a2 = []; for (let i = 0; i <= n; i++) { const q = a + (b - a) * i / n; a2.push(f(q)); } S.push(a2); };
  const dia = (u, v, s) => F.push([[u, v + s], [u + s * 0.8, v], [u, v - s], [u - s * 0.8, v]]);
  const ring = (u, v, rr) => curve(q => [u + Math.cos(q) * rr, v + Math.sin(q) * rr], 0, TAU, 16);
  const rose = (u, v, rr) => { ring(u, v, rr * 0.45); for (let k = 0; k < 8; k++) { const q = k * TAU / 8; dia(u + Math.cos(q) * rr, v + Math.sin(q) * rr, rr * 0.22); } };
  let u = 0.3;
  if (st === 0) { // flowing strokes on a baseline, groups split by small rosettes
    const b = -0.12;
    while (u < Cu - 1.2) {
      const n = 2 + Math.floor(r() * 4);
      for (let k = 0; k < n && u < Cu - 1.2; k++) {
        const t = r(); let w;
        if (t < 0.24) { w = 0.3; ln(u, b, u + w, b); curve(q => [u + 0.12 + Math.sin(q * 1.4) * 0.05, b + q * 0.55], 0, 1, 8); curve(q => [u + 0.12 - (1 - Math.cos(q)) * 0.1, 0.43 + Math.sin(q) * 0.07], 0, Math.PI * 1.3, 8); }
        else if (t < 0.42) { w = 0.26; curve(q => [u + q * w, b + Math.sin(q * Math.PI) * 0.15], 0, 1, 8); }
        else if (t < 0.58) { w = 0.6; curve(q => [u + 0.3 - Math.cos(q) * 0.3, b - Math.sin(q) * 0.3], 0, Math.PI, 14); curve(q => [u + 0.6 + q * 0.12, b + q * 0.2], 0, 1, 4); }
        else if (t < 0.72) { w = 0.32; ln(u, b, u + w, b); ring(u + 0.16, b + 0.11, 0.1); }
        else if (t < 0.86) { w = 0.9; curve(q => [u + q * w, b + (1 - Math.cos(q * Math.PI)) * 0.2 + Math.sin(q * TAU) * 0.06], 0, 1, 18); }
        else { w = 0.35 + r() * 0.35; ln(u, b, u + w, b); }
        if (r() < 0.38) { const m = 1 + Math.floor(r() * 3), up = r() < 0.6, vv = up ? 0.3 : -0.4; for (let j = 0; j < m; j++) dia(u + w * 0.5 + (j - (m - 1) / 2) * 0.11, vv + (j === 2 ? 0.1 : 0), 0.045); }
        if (r() < 0.22) ln(u + w * 0.3, 0.36, u + w * 0.3 + 0.13, 0.44);
        u += w;
      }
      u += 0.18; if (r() < 0.3) { rose(u + 0.2, 0.05, 0.16); u += 0.45; } u += 0.15;
    }
  } else if (st === 1) { // square, angular strokes on a straight line
    const b = -0.32;
    while (u < Cu - 1) {
      const n = 3 + Math.floor(r() * 4), u0 = u;
      for (let k = 0; k < n && u < Cu - 1; k++) {
        const t = r(); let w = 0.22;
        if (t < 0.3) { const hh = 0.35 + r() * 0.35; ln(u, b, u, b + hh, u + 0.09, b + hh); }
        else if (t < 0.5) { ln(u, b, u, b + 0.24, u + 0.22, b + 0.24, u + 0.22, b); w = 0.3; }
        else if (t < 0.68) { ln(u, b, u, b + 0.16, u + 0.14, b + 0.16, u + 0.14, b + 0.32, u + 0.28, b + 0.32); w = 0.34; }
        else if (t < 0.84) { ln(u, b, u, b + 0.62, u + 0.22, b + 0.62, u + 0.22, b + 0.4); w = 0.32; }
        else { ln(u, b, u, b + 0.5); ln(u + 0.12, b, u + 0.12, b + 0.5, u + 0.24, b + 0.5); w = 0.28; }
        u += w + 0.06;
      }
      ln(u0, b, u, b); u += 0.35; if (r() < 0.35) { dia(u, 0.05, 0.1); u += 0.3; }
    }
  } else if (st === 2) { // star lattice: crossing lines with small eight-point stars
    const cw = 1.1, n = Math.max(4, Math.round(Cu / cw)), k0 = Cu / n; u = 0;
    ln(0, 0.46, Cu, 0.46); ln(0, -0.46, Cu, -0.46);
    for (let i = 0; i < n; i++) {
      const x = i * k0; ln(x, 0.46, x + k0 / 2, -0.46, x + k0, 0.46); ln(x, -0.46, x + k0 / 2, 0.46, x + k0, -0.46);
      const sx = x + k0 / 4, s = 0.17; for (const cx of [sx, sx + k0 / 2]) { const P = []; for (let j = 0; j <= 8; j++) { const q = j * 3 * TAU / 8; P.push([cx + Math.cos(q) * s, Math.sin(q) * s]); } S.push(P); }
    }
  } else { // rumi vine: a wave with curling tendrils and small leaves
    const per = 1.5, n = Math.max(3, Math.round(Cu / per)), p = Cu / n;
    curve(q => [q, Math.sin(q / p * TAU) * 0.16], 0, Cu, Math.round(Cu * 10));
    for (let i = 0; i < n * 2; i++) {
      const x0 = (i + 0.25) * p / 2 + p / 4, sgn = i % 2 ? -1 : 1, y0 = Math.sin(x0 / p * TAU) * 0.16;
      curve(q => { const rr = 0.24 * (1 - q / (TAU * 1.25)); return [x0 + 0.24 + Math.cos(Math.PI + q * sgn) * rr * 1.1 - 0.02, y0 + sgn * 0.15 + Math.sin(Math.PI + q) * rr * sgn]; }, 0, TAU * 1.15, 18);
      if (r() < 0.5) { const lx = x0 - 0.18, ly = y0 - sgn * 0.2; curve(q => [lx + Math.cos(q) * 0.1, ly + Math.sin(q) * 0.045 * sgn], 0, TAU, 10); }
    }
  }
  return { S, F, used: Math.max(u, 1) };
}
// one band drawn once into its own canvas and cached by style, seed, size and colours
function hatRing(st, sd, fs, sc) {
  const ck = sc.join(); if (ck !== hatKey) { hatCache.clear(); hatKey = ck; }
  const key = st + '|' + sd + '|' + fs; let cv = hatCache.get(key);
  if (cv) return cv;
  if (hatBudget <= 0) return null; hatBudget--;
  const D = isMobile ? 640 : 1024; cv = document.createElement('canvas'); cv.width = cv.height = D;
  const g = cv.getContext('2d'), rc = D / 2 * 0.86, h = fs * rc * 1.15; cv.rc = rc;
  const Cu = TAU * rc / h, o = hatStrokes(st, sd, Cu), k = st >= 2 ? 1 : Cu / (o.used + 0.3);
  const P = (u, v, du = 0, dv = 0) => { const a = -Math.PI / 2 - (u + du) * k * h / rc, rr = rc + (v + dv) * h; return [D / 2 + Math.cos(a) * rr, D / 2 + Math.sin(a) * rr]; };
  const trace = (du, dv) => {
    g.beginPath();
    for (const s of o.S) {
      for (let i = 0; i < s.length; i++) {
        const p = s[i];
        if (!i) { const q = P(p[0], p[1], du, dv); g.moveTo(q[0], q[1]); continue; }
        const pr = s[i - 1], len = Math.hypot((p[0] - pr[0]) * k, p[1] - pr[1]), m = Math.max(1, Math.ceil(len * h / 5));
        for (let j = 1; j <= m; j++) { const q = P(pr[0] + (p[0] - pr[0]) * j / m, pr[1] + (p[1] - pr[1]) * j / m, du, dv); g.lineTo(q[0], q[1]); }
      }
    }
  };
  const fill = () => { g.beginPath(); for (const f of o.F) f.forEach((p, i) => { const q = P(p[0], p[1]); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); g.fill(); };
  g.lineCap = 'round'; g.lineJoin = 'round';
  const lw = HAT_LW[st] * h, nib = st === 0 ? 0.045 : 0;
  g.shadowColor = sc[0]; g.shadowBlur = h * 0.4; g.strokeStyle = g.fillStyle = sc[1]; g.lineWidth = lw;
  trace(0, 0); g.stroke(); if (nib) { trace(nib, nib); g.stroke(); } fill();
  g.shadowBlur = 0; g.globalAlpha = 0.5; g.strokeStyle = g.fillStyle = sc[2]; g.lineWidth = lw * 0.45;
  trace(0, 0); g.stroke(); fill();
  hatCache.set(key, cv); return cv;
}
function drawSigilText(c, L, x, y, R, t, spin, rot, alpha, sc) {
  if (alpha < 0.004) return;
  for (const l of L) {
    if (l.k !== 'hat') continue;
    const rr = R * l.r; if (rr < 10) continue;
    const cv = hatRing(l.st, l.sd, l.fs, sc); if (!cv) continue;
    const s = rr / cv.rc, d = cv.width * s;
    c.save(); c.globalAlpha = Math.min(1, alpha * (0.9 + Math.random() * 0.1)); c.translate(x, y); c.rotate(l.ph + rot + t * l.sp * spin);
    c.drawImage(cv, -d / 2, -d / 2, d, d); c.restore();
  }
}
// a seal: an outer band of invented strokes, a girih rosette, an inner band or orbs and a small eight-point star
function makeSeal(sd, rich = 1) {
  const r = rng(sd * 104729 + 7), dir = () => (r() < 0.5 ? -1 : 1), A = [0, 1, 3][sd % 3];
  const L = [{ k: 'ring', r: 1, sp: 0, ph: 0 }, { k: 'hat', r: 0.92, st: A, sd: sd % 5, fs: 0.09, sp: (0.18 + r() * 0.25) * dir(), ph: r() * TAU }, { k: 'ring', r: 0.845, sp: 0, ph: 0 },
    { k: r() < 0.5 ? 'ticks' : 'arcs', r: 0.82, m: 24 + Math.floor(r() * 4) * 6, n: 12, sp: (0.2 + r() * 0.3) * dir(), ph: r() * TAU },
    { k: 'rose', r: 0.76, n: [8, 10, 12][Math.floor(r() * 3)], sp: (0.15 + r() * 0.3) * dir(), ph: -Math.PI / 2 }, { k: 'ring', r: 0.44, sp: 0, ph: 0 }];
  if (rich > 1.15) L.push({ k: 'hat', r: 0.335, st: 2, sd: 1, fs: 0.17, sp: (0.5 + r() * 0.4) * dir(), ph: r() * TAU }, { k: 'ring', r: 0.25, sp: 0, ph: 0 });
  else L.push({ k: 'orbs', r: 0.31, n: 8, sp: (0.6 + r() * 0.5) * dir(), ph: r() * TAU });
  L.push({ k: 'star', r: 0.19, n: 8, sp: (0.8 + r() * 0.6) * dir(), ph: -Math.PI / 2 }, { k: 'ring', r: 0.07, sp: 0, ph: 0 });
  return L;
}
// the big mandala between two open hands; the shield seal sits inside it
const MANDALA_L = [
  { k: 'ring', r: 1, sp: 0, ph: 0 }, { k: 'hat', r: 0.935, st: 0, sd: 7, fs: 0.068, sp: 0.18, ph: 0 }, { k: 'ring', r: 0.875, sp: 0, ph: 0 },
  { k: 'ticks', r: 0.865, m: 48, sp: -0.3, ph: 0 }, { k: 'hat', r: 0.8, st: 2, sd: 2, fs: 0.065, sp: -0.24, ph: 0.4 }, { k: 'ring2', r: 0.745, sp: 0, ph: 0 },
  { k: 'orbs', r: 0.665, n: 12, sp: 0.45, ph: 0 }, { k: 'arcs', r: 0.6, n: 12, sp: -0.4, ph: 0 },
  { k: 'hat', r: 0.52, st: 3, sd: 4, fs: 0.09, sp: 0.33, ph: 1.1 }, { k: 'ring', r: 0.465, sp: 0, ph: 0 }
];
const seals = [0, 1, 2].map(k => ({ L: k === 2 ? MANDALA_L : makeSeal(k + 1, 1), a: 0, x: 0, y: 0, t: k * 3, sz: 1, em: 0 }));
// the shield that opens in front of an open hand: a flowing band, a twelve-fold rosette, a square band inside
const SHIELD_L = [
  { k: 'ring', r: 1, sp: 0, ph: 0 }, { k: 'hat', r: 0.925, st: 0, sd: 11, fs: 0.085, sp: 0.32, ph: 0 }, { k: 'ring', r: 0.855, sp: 0, ph: 0 },
  { k: 'ticks', r: 0.84, m: 36, sp: -0.5, ph: 0 }, { k: 'rose', r: 0.79, n: 12, sp: -0.35, ph: -Math.PI / 2 }, { k: 'ring', r: 0.46, sp: 0, ph: 0 },
  { k: 'hat', r: 0.355, st: 1, sd: 3, fs: 0.15, sp: -0.9, ph: 0 }, { k: 'ring', r: 0.27, sp: 0, ph: 0 },
  { k: 'star', r: 0.2, n: 8, sp: 1.2, ph: -Math.PI / 2 }, { k: 'orbs', r: 0.2, n: 8, sp: 1.2, ph: -Math.PI / 2 }, { k: 'ring', r: 0.09, sp: 0, ph: 0 }
];
const SH_R = 0.62; // shield radius as a share of the shape radius, same for particles and overlay
const shield = { a: 0, t: 0, em: 0, tipEm: 0 };
const AMB = [];
function ambInit() {
  AMB.length = 0;
  for (let i = 0; i < 7; i++) AMB.push({ L: makeSeal(40 + i, 1.3), x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, r: 0.22 + Math.random() * 0.45, vx: (Math.random() - 0.5) * 0.012, vy: (Math.random() - 0.5) * 0.012, t: Math.random() * 50 });
}
// sparks: short glowing streaks that cool from white to orange to red
const SPK_MAX = isMobile ? 700 : 1400;
function addSpark(x, y, vx, vy, life, g = 1) { if (FX.sparks.length < SPK_MAX) FX.sparks.push({ x, y, vx, vy, t: 0, life, g, w: (Math.random() - 0.5) * 7 }); }
function emitRing(o, x, y, R, rate, dt, spin = 1) {
  o.em = Math.min(40, (o.em || 0) + dt * rate * S.sparks);
  while (o.em >= 1) {
    o.em--;
    const a = Math.random() * TAU, sp = R * (0.8 + Math.random() * 1.6) + 30 * fxPr;
    addSpark(x + Math.cos(a) * R, y + Math.sin(a) * R, (-Math.sin(a) * spin + Math.cos(a) * 0.35) * sp, (Math.cos(a) * spin + Math.sin(a) * 0.35) * sp, 0.25 + Math.random() * 0.5, 1);
  }
}
// burst of light, shake and sparks for big moments
function fxBurst(x, y, pw = 0.5) {
  if (S.shake) FX.shake = Math.max(FX.shake, 0.2 + pw * 0.55);
  FX.flash = Math.max(FX.flash, 0.12 + 0.35 * pw);
  const sx = toSX(x), sy = toSY(y), n = Math.round((40 + 90 * pw) * Math.max(0.35, S.sparks)), v = Math.min(W, H) * fxPr * (0.6 + pw);
  for (let k = 0; k < n; k++) { const a = Math.random() * TAU, s = v * (0.3 + Math.random() * 0.7); addSpark(sx, sy, Math.cos(a) * s, Math.sin(a) * s, 0.35 + Math.random() * 0.5, 1); }
  buzz(Math.round(15 + 35 * pw));
}
// short vibrations where the phone supports them (Android); iPhone browsers ignore this and stay silent
function buzz(p) { if (S.shake && navigator.vibrate && !document.hidden) { try { navigator.vibrate(p); } catch (e) {} } }

// portals: draw a circle in the air with one finger; inside you see another sky
const portals = [];
let lastPortal = -1e9;
function spawnPortal(x, y, r) {
  if (portals.length >= 5) portals.shift();
  const st = []; for (let k = 0; k < 46; k++) { const a = Math.random() * TAU, d = Math.sqrt(Math.random()); st.push(Math.cos(a) * d, Math.sin(a) * d, 0.4 + Math.random() * 1.2); }
  portals.push({ x, y, r: Math.max(0.4 * worldScale, Math.min(2.4 * worldScale, r * 1.1)), t0: time, life: 8, L: makeSeal((Math.random() * 1e6) | 0, 1), em: 0, st, hue: Math.random() < 0.5 ? '#7ab8ff' : '#c08aff', closed: false });
  portalSound(); if (S.shake) FX.shake = Math.max(FX.shake, 0.35); ctl.energy = Math.max(ctl.energy, 1.1); buzz(30);
  signature(x, y, '#9fc8ff');
}
function detectCircle(now) {
  if (now - lastPortal < 1400 || hLen < 20) return;
  let n = 0, sx = 0, sy = 0, idx = hHead;
  for (let k = 0; k < hLen; k++) { const t = hT[idx]; if (now - t > 1100 || t < lastPortal) break; sx += hX[idx]; sy += hY[idx]; n++; idx = (idx - 1 + HIST) % HIST; }
  if (n < 18) return;
  const cx = sx / n, cy = sy / n; let mr = 0, m2 = 0, sweep = 0, pa = null; idx = hHead;
  for (let k = 0; k < n; k++) {
    const dx = hX[idx] - cx, dy = hY[idx] - cy, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    mr += r; m2 += r * r;
    if (pa !== null) { const d = a - pa; sweep += Math.atan2(Math.sin(d), Math.cos(d)); }
    pa = a; idx = (idx - 1 + HIST) % HIST;
  }
  mr /= n; const sd = Math.sqrt(Math.max(0, m2 / n - mr * mr));
  if (mr > 0.3 * worldScale && sd / mr < 0.3 && Math.abs(sweep) > 5.2) { lastPortal = now; spawnPortal(cx, cy, mr); }
}
