// TAARRUZ · core (classic script; shares the page's top-level names with the other js/ files, loaded in order)
'use strict';
// TAARRUZ — el hareketleriyle yönetilen 3D uçan kılıç parçacık motoru

const $ = s => document.querySelector(s);
const TAU = Math.PI * 2;
const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
const MAX = 16000;
const VERSION = 'v29';
const MP_VER = '0.10.18';
const MP_URLS = [
  `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VER}`,
  `https://unpkg.com/@mediapipe/tasks-vision@${MP_VER}`
];
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const THREE_URLS = [
  new URL('lib/three.module.min.js', document.baseURI).href,
  'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js',
  'https://unpkg.com/three@0.170.0/build/three.module.min.js'
];

// ---------------------------------------------------------------- settings
const DEF = { density: isMobile ? 6000 : 9000, size: 1, speed: 1, sens: 1.2, glow: 1, vol: 0.7, music: 0, gmus: 0.6, palette: 0, shape: 0, facing: 'user', mix: false, space: 0.85, magic: 0.85, sparks: 0.8, mcol: 0, shake: true, bloom: 0.55, hand: 'both', cvd: false, flow: 0.75, silent: true, mirror: 0, ghost: true };
let S = { ...DEF };
let hadSaved = false;
try { const raw = localStorage.getItem('kf-settings'); hadSaved = !!raw; Object.assign(S, JSON.parse(raw || '{}')); } catch (e) {}
// people who ask their device for less motion start with no shake, no vibration and a softer flash
const RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
// v7: the camera image is never shown and only the front camera is used
delete S.camOp; S.facing = 'user';
for (const k of ['music', 'sparks', 'gmus']) if (!(S[k] >= 0 && S[k] <= 1)) S[k] = DEF[k];
if (typeof S.shake !== 'boolean') S.shake = true; S.mcol = S.mcol ? 1 : 0;
if (!hadSaved && RM) { S.shake = false; S.bloom = 0.3; }
if (!(S.bloom >= 0 && S.bloom <= 1)) S.bloom = DEF.bloom;
if (!['both', 'one', 'right', 'left'].includes(S.hand)) S.hand = 'both';
S.cvd = !!S.cvd;
// v29: the slow hand tracking that made people lower the particle count is fixed, so the count goes back up once
try { if (hadSaved && !localStorage.getItem('kf-mig29')) { localStorage.setItem('kf-mig29', '1'); if (S.density < DEF.density) S.density = DEF.density; } } catch (e) {}
S.morph = false; S.shuf = !!S.shuf; S.pshuf = !!S.pshuf; if (!S.shuf) S.smix = false; if (!S.pshuf) S.mix = false;
if (!(S.flow >= 0 && S.flow <= 1)) S.flow = DEF.flow;
if (typeof S.silent !== 'boolean') S.silent = true;
if (!(S.mirror >= 0 && S.mirror <= 0.5)) S.mirror = 0;
if (typeof S.ghost !== 'boolean') S.ghost = true;
const save = () => { try { localStorage.setItem('kf-settings', JSON.stringify(S)); } catch (e) {} };

const PALETTES = [
  { name: 'Yeşim', c: ['#5dff7a', '#e6ff4a', '#ffd34a'] },
  { name: 'Altın', c: ['#ffb627', '#ffe27a', '#ff7a2a'] },
  { name: 'Buz', c: ['#4ad8ff', '#a9f0ff', '#6a8cff'] },
  { name: 'Ateş', c: ['#ff4a2a', '#ffb02e', '#ff2a6a'] },
  { name: 'Neon', c: ['#c04aff', '#ff4ad8', '#4af0ff'] },
  { name: 'Gümüş', c: ['#cfe3ff', '#ffffff', '#9fb4ff'] },
  { name: 'Orman', c: ['#2aff9e', '#7affd0', '#b6ff4a'] },
  { name: 'Gökkuşağı', c: ['#ff4a6a', '#4affb0', '#5a8cff'] },
  { name: 'Nebula', c: ['#8a5cff', '#ff6ad5', '#5ad1ff'] },
  { name: 'Mistik', c: ['#ff8a1a', '#ffc45a', '#ff5a1a'] },
  { name: 'Okyanus', c: ['#1ad1c9', '#4a9cff', '#b5fff3'] },
  { name: 'Kan Ayı', c: ['#ff2a3a', '#ff7a8a', '#b01a4a'] },
  { name: 'Şafak', c: ['#ff9ab0', '#ffd1a0', '#a0b8ff'] },
  { name: 'Zümrüt', c: ['#00e68a', '#00b3a0', '#c8ffe8'] },
  { name: 'Ay ışığı', c: ['#e8e6ff', '#a8b8ff', '#ffffff'] },
  { name: 'Siber', c: ['#00ffd5', '#ff00a8', '#fff200'] },
  { name: 'Mor Ateş', c: ['#b44aff', '#ff4ab4', '#ffa04a'] },
  { name: 'Buzul Ateş', c: ['#4ad8ff', '#ff6a2a', '#ffffff'] },
  { name: 'Kozmik', c: ['#ff3b5c','#ff7a2e','#ffc22e','#d6f53a','#5dff6a','#2effb0','#2ee6ff','#3a9cff','#5a5cff','#9a4aff','#e04aff','#ff4ab0'] },
  { name: 'Renk dostu', c: ['#56b4e9', '#e69f00', '#f0e442'] },
  { name: 'Kadim Mühür', c: ['#ffcf5a', '#fff4d0', '#ff8a1a'], need: 3 },
  { name: 'Gölge Yeşim', c: ['#2aff6a', '#b8ff3a', '#0aa86a'], need: 6 },
  { name: 'Yüce Büyücü', c: ['#ff5ad8', '#7ad8ff', '#fff6a0'], need: 10 }
];
const PTYPES = ['Kılıç', 'Yıldız', 'Küre', 'Kıvılcım', 'Rün', 'Kristal'];
function fixLooks() {
  const okList = (a, n, d) => { const r = Array.isArray(a) ? [...new Set(a.map(x => x | 0).filter(x => x >= 0 && x < n))] : []; return r.length ? r : d; };
  if (!(S.palette >= 0 && S.palette < PALETTES.length)) S.palette = 0;
  S.types = okList(S.types, PTYPES.length, [0]);
  S.pals = okList(S.pals, PALETTES.length, [S.palette]);
  if (!S.mix) { S.types = S.types.slice(0, 1); S.pals = S.pals.slice(0, 1); }
  S.palette = S.pals[0];
}
fixLooks();

// ---------------------------------------------------------------- particle state
const pos = new Float32Array(MAX * 3), vel = new Float32Array(MAX * 3), dirv = new Float32Array(MAX * 3);
const seed = new Float32Array(MAX), PA = new Float32Array(MAX), PB = new Float32Array(MAX), PC = new Float32Array(MAX);
const KK = new Float32Array(MAX), lastF = new Float32Array(MAX).fill(-1);
const SA = new Float32Array(MAX * 3), SB = new Float32Array(MAX * 3);
for (let i = 0; i < MAX; i++) {
  seed[i] = Math.random(); PA[i] = Math.random(); PB[i] = Math.random(); PC[i] = Math.random();
  KK[i] = 9 + 20 * Math.pow(Math.random(), 1.4);
  // sphere orbit basis, axes biased toward the viewer so the ball swirls like a vortex
  let nx = Math.random() * 2 - 1, ny = Math.random() * 2 - 1, nz = Math.random() * 2 - 1;
  const ln = Math.hypot(nx, ny, nz) || 1; nx /= ln; ny /= ln; nz = nz / ln + 0.9;
  const l2 = Math.hypot(nx, ny, nz); nx /= l2; ny /= l2; nz /= l2;
  let rx = Math.abs(nx) < 0.9 ? 1 : 0, ry = Math.abs(nx) < 0.9 ? 0 : 1, rz = 0;
  let ax = ny * rz - nz * ry, ay = nz * rx - nx * rz, az = nx * ry - ny * rx;
  const la = Math.hypot(ax, ay, az); ax /= la; ay /= la; az /= la;
  SA[i * 3] = ax; SA[i * 3 + 1] = ay; SA[i * 3 + 2] = az;
  SB[i * 3] = ny * az - nz * ay; SB[i * 3 + 1] = nz * ax - nx * az; SB[i * 3 + 2] = nx * ay - ny * ax;
  const r = 4 + Math.random() * 8, th = Math.random() * TAU, ph = Math.acos(Math.random() * 2 - 1);
  pos[i * 3] = r * Math.sin(ph) * Math.cos(th); pos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th); pos[i * 3 + 2] = r * Math.cos(ph) - 4;
  dirv[i * 3] = Math.random() - 0.5; dirv[i * 3 + 1] = Math.random() - 0.5; dirv[i * 3 + 2] = Math.random() - 0.5;
}

// ---------------------------------------------------------------- shapes (local, radius ≈ 1)
// each returns a wrap fraction (0..1) for flowing shapes that loop, or -1
const O = [0, 0, 0];
function sphereAt(i, t, r) {
  const th = PC[i] * TAU + t * (0.9 + 0.7 * PA[i]) * 1.2;
  const c = Math.cos(th) * r, s = Math.sin(th) * r, j = i * 3;
  O[0] = SA[j] * c + SB[j] * s; O[1] = SA[j + 1] * c + SB[j + 1] * s; O[2] = SA[j + 2] * c + SB[j + 2] * s;
}
// solid edges and a chaos path for the newer shapes
const CUBE_V = [], CUBE_E = [], TET_V = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]], TET_E = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
const OCT_V = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], OCT_E = [];
for (let k = 0; k < 8; k++) CUBE_V.push([k & 1 ? 1 : -1, k & 2 ? 1 : -1, k & 4 ? 1 : -1]);
for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) { const d = a ^ b; if (d === 1 || d === 2 || d === 4) CUBE_E.push([a, b]); }
for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) if ((a >> 1) !== (b >> 1)) OCT_E.push([a, b]);
for (const v of TET_V) { const l = Math.hypot(v[0], v[1], v[2]); v[0] /= l; v[1] /= l; v[2] /= l; }
// a point on the edge a-b at v, scaled and turned by ry then rx
function edgeP(V, a, b, v, sc, ry, rx) {
  const A = V[a], B = V[b];
  let x = (A[0] + (B[0] - A[0]) * v) * sc, y = (A[1] + (B[1] - A[1]) * v) * sc, z = (A[2] + (B[2] - A[2]) * v) * sc;
  if (ry) { const c = Math.cos(ry), s = Math.sin(ry), t = x * c + z * s; z = -x * s + z * c; x = t; }
  if (rx) { const c = Math.cos(rx), s = Math.sin(rx), t = y * c - z * s; z = y * s + z * c; y = t; }
  O[0] = x; O[1] = y; O[2] = z;
}
const LOR_N = 5000, LOR = new Float32Array(LOR_N * 3 + 3);
(() => { let x = 0.1, y = 0, z = 0; const h = 0.006;
  for (let k = -400; k <= LOR_N; k++) {
    const dx = 10 * (y - x), dy = x * (28 - z) - y, dz = x * y - 8 / 3 * z; x += dx * h; y += dy * h; z += dz * h;
    if (k >= 0) { LOR[k * 3] = x / 21; LOR[k * 3 + 1] = (z - 24) / 21; LOR[k * 3 + 2] = y / 21; }
  } })();
const SHAPES = [
  { name: 'Küre', tilt: 0, spin: 0.15, f(i, t) { sphereAt(i, t, 1 - 0.18 * PB[i] * PB[i]); return -1; } },
  { name: 'Kalp', tilt: 0, spin: 0.35, f(i, t) {
    const th = PA[i] * TAU + t * 0.45, s = 0.5 + 0.5 * Math.sqrt(PB[i]), sn = Math.sin(th);
    O[0] = 16 * sn * sn * sn / 16 * s * 1.05;
    O[1] = (13 * Math.cos(th) - 5 * Math.cos(2 * th) - 2 * Math.cos(3 * th) - Math.cos(4 * th)) / 16 * s * 1.05 + 0.12;
    O[2] = (PC[i] - 0.5) * 0.35 * s; return -1; } },
  { name: 'Galaksi', tilt: -1.0, spin: 0, f(i, t) {
    const arm = Math.floor(PB[i] * 3), r = 0.06 + 1.15 * Math.pow(PA[i], 0.75);
    const a = arm * TAU / 3 + r * 3.0 + (PC[i] - 0.5) * (0.9 - r * 0.4) + t * 0.55 / (0.25 + r);
    O[0] = r * Math.cos(a); O[2] = r * Math.sin(a); O[1] = (PC[i] - 0.5) * 0.14 * (1.2 - r); return -1; } },
  { name: 'Hortum', tilt: 0, spin: 0, f(i, t) {
    const h = (PC[i] + t * 0.11) % 1, r = (0.12 + 0.9 * Math.pow(h, 1.3)) * (0.85 + 0.15 * PB[i]);
    const a = PA[i] * TAU + t * 2.2 + h * 7;
    O[0] = r * Math.cos(a); O[2] = r * Math.sin(a); O[1] = (h - 0.5) * 2.3; return h; } },
  { name: 'DNA', tilt: 0, spin: 0.25, f(i, t) {
    const h = (PA[i] + t * 0.07) % 1, y = (h - 0.5) * 2.6, st = PB[i] < 0.4 ? 0 : PB[i] < 0.8 ? 1 : 2;
    const a = y * 3.0 + t * 0.6 + (st === 1 ? Math.PI : 0);
    if (st < 2) { const r = 0.55 + (PC[i] - 0.5) * 0.08; O[0] = r * Math.cos(a); O[2] = r * Math.sin(a); }
    else { const s = PC[i] * 2 - 1; O[0] = 0.55 * Math.cos(a) * s; O[2] = 0.55 * Math.sin(a) * s; }
    O[1] = y; return h; } },
  { name: 'Çiçek', tilt: -0.35, spin: 0, f(i, t) {
    const th = PA[i] * TAU + t * 0.28;
    if (PB[i] < 0.08) { const r = 0.16 * Math.sqrt(PB[i] / 0.08); O[0] = r * Math.cos(th * 5); O[1] = r * Math.sin(th * 5); O[2] = 0.12; return -1; }
    const r = (0.28 + 0.75 * Math.abs(Math.cos(3 * th))) * (0.35 + 0.65 * Math.sqrt(PC[i]));
    O[0] = r * Math.cos(th); O[1] = r * Math.sin(th); O[2] = 0.3 * r * r - 0.1; return -1; } },
  { name: 'Yıldız', tilt: 0, spin: 0.3, f(i, t) {
    const p = ((PA[i] + t * 0.05) % 1) * 10, k = Math.floor(p), fr = p - k;
    const r0 = k % 2 ? 0.42 : 1, r1 = k % 2 ? 1 : 0.42, a0 = k / 10 * TAU + Math.PI / 2, a1 = (k + 1) / 10 * TAU + Math.PI / 2;
    const s = 0.45 + 0.55 * Math.sqrt(PB[i]);
    O[0] = (Math.cos(a0) * r0 * (1 - fr) + Math.cos(a1) * r1 * fr) * s * 1.1;
    O[1] = (Math.sin(a0) * r0 * (1 - fr) + Math.sin(a1) * r1 * fr) * s * 1.1;
    O[2] = (PC[i] - 0.5) * 0.25; return -1; } },
  { name: 'Patlama', tilt: 0, spin: 0.1, f(i, t) {
    const f = (PC[i] + t * 0.32 * (0.7 + 0.6 * PB[i])) % 1, th = PA[i] * TAU, ph = Math.acos(PB[i] * 2 - 1);
    const r = 0.04 + 1.55 * Math.pow(f, 0.8);
    O[0] = r * Math.sin(ph) * Math.cos(th); O[1] = r * Math.sin(ph) * Math.sin(th); O[2] = r * Math.cos(ph); return f; } },
  { name: 'Satürn', tilt: 0.42, spin: 0.12, f(i, t) {
    if (PA[i] < 0.32) { sphereAt(i, t * 0.7, 0.5); return -1; }
    const rr = 0.78 + 0.6 * PB[i], a = PC[i] * TAU + t * 0.55 / rr;
    O[0] = rr * Math.cos(a); O[2] = rr * Math.sin(a); O[1] = Math.sin(PC[i] * 97) * 0.025; return -1; } },
  { name: 'Atom', tilt: 0.25, spin: 0.2, f(i, t) {
    if (PA[i] < 0.12) { sphereAt(i, t * 2, 0.17); return -1; }
    const k = Math.floor(PB[i] * 3), a = PC[i] * TAU + t * 1.7, w = (PB[i] * 3 - k - 0.5) * 0.08;
    const x = Math.cos(a) * (1.05 + w), y = Math.sin(a) * (0.36 + w), rot = k * Math.PI / 3;
    O[0] = x * Math.cos(rot) - y * Math.sin(rot); O[1] = x * Math.sin(rot) + y * Math.cos(rot); O[2] = y * 0.5 * Math.sin(rot + 1); return -1; } },
  { name: 'Sonsuz', tilt: 0, spin: 0.15, f(i, t) {
    const th = PA[i] * TAU + t * 0.55, sn = Math.sin(th), d = 1 + sn * sn;
    const r = 0.13 * Math.sqrt(PB[i]), ph = PC[i] * TAU + t * 2.2;
    O[0] = 1.3 * Math.cos(th) / d; O[1] = 1.3 * sn * Math.cos(th) / d + r * Math.cos(ph); O[2] = r * Math.sin(ph); return -1; } },
  { name: 'Dalga', tilt: 0.75, spin: 0, f(i, t) {
    const f = (PA[i] + t * 0.06) % 1, x = (f - 0.5) * 2.8, z = (PB[i] - 0.5) * 2.0;
    O[0] = x; O[2] = z; O[1] = 0.3 * Math.sin(x * 3 + t * 1.5) * Math.cos(z * 2.2 - t * 0.9) + (PC[i] - 0.5) * 0.04; return f; } }
  ,
  { name: 'Kara Delik', tilt: -1.12, spin: 0, f(i, t) {
    const u = PA[i];
    if (u < 0.68) { const r = 0.3 + 0.95 * Math.pow(PB[i], 1.6), a = PC[i] * TAU + t * 1.3 / Math.pow(r, 1.5); O[0] = r * Math.cos(a); O[2] = r * Math.sin(a); O[1] = ((u * 13.7) % 1 - 0.5) * 0.04 * r; return -1; }
    if (u < 0.84) { const a = PB[i] * TAU + t * 3, r = 0.24 + (PC[i] - 0.5) * 0.015; O[0] = r * Math.cos(a); O[1] = r * Math.sin(a) * 0.95; O[2] = r * Math.sin(a) * 0.3; return -1; }
    const h = (PC[i] + t * 0.35) % 1, sd = PB[i] < 0.5 ? 1 : -1, a = PB[i] * 40 + t * 4 + h * 9, w = 0.025 + 0.11 * h;
    O[0] = Math.cos(a) * w; O[2] = Math.sin(a) * w; O[1] = sd * (0.12 + h * 1.45); return h; } },
  { name: 'Tesserakt', tilt: 0.35, spin: 0.25, f(i, t) {
    const u = PA[i], e = Math.floor(PB[i] * 12) % 12, v = PC[i], E = CUBE_E[e];
    if (u < 0.55) { edgeP(CUBE_V, E[0], E[1], v, 0.72, 0, 0); return -1; }
    if (u < 0.85) { edgeP(CUBE_V, E[0], E[1], v, 0.36, -t * 0.9, t * 0.6); return -1; }
    const k = Math.floor(PB[i] * 8) % 8;
    edgeP(CUBE_V, k, k, 0, 0.72, 0, 0); const ox = O[0], oy = O[1], oz = O[2];
    edgeP(CUBE_V, k, k, 0, 0.36, -t * 0.9, t * 0.6);
    O[0] = ox + (O[0] - ox) * v; O[1] = oy + (O[1] - oy) * v; O[2] = oz + (O[2] - oz) * v; return -1; } },
  { name: 'Piramit', tilt: 0.2, spin: 0.3, f(i, t) {
    if (PA[i] < 0.8) { const E = TET_E[Math.floor(PB[i] * 6) % 6]; edgeP(TET_V, E[0], E[1], PC[i], 0.95, 0, 0); return -1; }
    sphereAt(i, t * 2, 0.16 + 0.08 * Math.sin(t * 3)); O[1] -= 0.08; return -1; } },
  { name: 'Kristal', tilt: 0, spin: 0.4, f(i, t) {
    const E = OCT_E[Math.floor(PB[i] * 12) % 12];
    if (PA[i] < 0.6) { edgeP(OCT_V, E[0], E[1], PC[i], 1.0, 0, 0); O[1] *= 1.35; return -1; }
    if (PA[i] < 0.9) { edgeP(OCT_V, E[0], E[1], PC[i], 0.5, t * 1.3, -t * 0.7); O[1] *= 1.35; return -1; }
    sphereAt(i, t * 3, 0.12); return -1; } },
  { name: 'Simit', tilt: 1.0, spin: 0.2, f(i, t) {
    const a = PA[i] * TAU + t * 0.4, b = PB[i] * TAU + t * 1.4 + a * 2, rr = 0.72 + 0.3 * Math.cos(b);
    O[0] = rr * Math.cos(a); O[2] = rr * Math.sin(a); O[1] = 0.3 * Math.sin(b); return -1; } },
  { name: 'Düğüm', tilt: 0.3, spin: 0.25, f(i, t) {
    const s = PA[i] * TAU + t * 0.35, ph = PB[i] * TAU + t * 2, r = 0.075 * Math.sqrt(PC[i]);
    O[0] = (Math.sin(s) + 2 * Math.sin(2 * s)) / 3 + r * Math.cos(ph); O[1] = (Math.cos(s) - 2 * Math.cos(2 * s)) / 3 + r * Math.sin(ph); O[2] = -Math.sin(3 * s) / 3 + r * Math.cos(ph * 1.3); return -1; } },
  { name: 'Kelebek', tilt: 0, spin: 0, f(i, t) {
    const th = PA[i] * 12 * Math.PI, e = Math.exp(Math.cos(th)) - 2 * Math.cos(4 * th) + Math.pow(Math.sin(th / 12), 5), s = 0.27 * (0.85 + 0.15 * PB[i]);
    const x = Math.sin(th) * e * s, y = Math.cos(th) * e * s, fl = Math.sin(t * 3.2) * 0.9;
    O[0] = x * Math.cos(fl * 0.5); O[1] = y + 0.15; O[2] = -Math.abs(x) * Math.sin(fl * 0.5) + (PC[i] - 0.5) * 0.05; return -1; } },
  { name: 'Lotus', tilt: -0.55, spin: 0.12, f(i, t) {
    const L = Math.floor(PB[i] * 3), n = 8, k = Math.floor(PA[i] * n), ak = k * TAU / n + L * Math.PI / n + t * 0.15;
    const u = (PA[i] * n) % 1, w = (PC[i] - 0.5) * 2 * Math.sin(Math.PI * Math.sqrt(u)) * (0.32 - L * 0.06), len = (1.05 - L * 0.25) * u;
    const lift = 0.15 + L * 0.35, bloom = 0.85 + 0.15 * Math.sin(t * 1.5);
    O[0] = Math.cos(ak) * len * bloom - Math.sin(ak) * w * len; O[1] = Math.sin(ak) * len * bloom + Math.cos(ak) * w * len; O[2] = u * u * lift * 1.2 - 0.2; return -1; } },
  { name: 'Kar Tanesi', tilt: 0, spin: 0.25, f(i, t) {
    const a = Math.floor(PA[i] * 6) * TAU / 6, s = PB[i], c = PC[i], ca = Math.cos(a), sa = Math.sin(a);
    let x, y;
    if (c < 0.5) { x = s * 1.05; y = 0; }
    else { const b0 = c < 0.75 ? 0.4 : 0.7, sd = ((c * 4) % 1) < 0.5 ? 1 : -1, ln = s * (c < 0.75 ? 0.35 : 0.22); x = b0 + ln * 0.5; y = sd * ln * 0.866; }
    const tw = 1 + 0.04 * Math.sin(t * 4 + s * 9);
    O[0] = (x * ca - y * sa) * tw; O[1] = (x * sa + y * ca) * tw; O[2] = (PA[i] * 7 % 1 - 0.5) * 0.06; return -1; } },
  { name: 'Gezegenler', tilt: -0.9, spin: 0, f(i, t) {
    if (PA[i] < 0.24) { sphereAt(i, t * 1.5, 0.2); return -1; }
    const k = Math.floor(PB[i] * 5), rk = 0.42 + k * 0.2;
    if (PC[i] < 0.4) { const a = PC[i] / 0.4 * TAU; O[0] = rk * Math.cos(a); O[2] = rk * Math.sin(a); O[1] = 0; return -1; }
    const ak = t * 0.9 / Math.pow(rk, 1.5) + k * 1.7; sphereAt(i, t * 3, 0.045 + 0.018 * k);
    O[0] += rk * Math.cos(ak); O[2] += rk * Math.sin(ak); return -1; } },
  { name: 'Solucan Deliği', tilt: -0.25, spin: 0, f(i, t) {
    const h = (PC[i] + t * 0.13) % 1, y = (h - 0.5) * 2.4, r = 0.16 + 0.62 * y * y * (0.9 + 0.1 * PB[i]), a = PA[i] * TAU + t * 1.6 + y * 2.5;
    O[0] = r * Math.cos(a); O[2] = r * Math.sin(a); O[1] = y; return h; } },
  { name: 'Kaos', tilt: 0, spin: 0.15, f(i, t) {
    const s = (PA[i] + t * 0.012) % 1, q = s * (LOR_N - 1), k = q | 0, v = q - k, j = k * 3, r = 0.03 * PB[i];
    O[0] = LOR[j] + (LOR[j + 3] - LOR[j]) * v + r * Math.cos(PC[i] * TAU); O[1] = LOR[j + 1] + (LOR[j + 4] - LOR[j + 1]) * v + r * Math.sin(PC[i] * TAU); O[2] = LOR[j + 2] + (LOR[j + 5] - LOR[j + 2]) * v; return s; } },
  { name: 'Göz', tilt: 0, spin: 0, f(i, t) {
    const u = PA[i], b = PB[i];
    if (u < 0.34) { const th = b * TAU, sn = Math.sin(th); O[0] = 1.15 * Math.cos(th); O[1] = 0.55 * sn * Math.sqrt(Math.abs(sn)); O[2] = 0; return -1; }
    if (u < 0.6) { const a = b * TAU + t * 0.5, r = 0.4 * (0.78 + 0.22 * PC[i]); O[0] = Math.cos(a) * r; O[1] = Math.sin(a) * r; O[2] = 0.05; return -1; }
    if (u < 0.72) { const y = (b - 0.5) * 0.5, w = 0.07 * Math.sqrt(Math.max(0, 1 - 16 * y * y)) * (PC[i] * 2 - 1); O[0] = w; O[1] = y; O[2] = 0.08; return -1; }
    const a = b * TAU, f = (PC[i] + t * 0.4) % 1, r = 0.62 + f * 0.95 * (0.6 + 0.4 * Math.abs(Math.cos(a * 6)));
    O[0] = Math.cos(a) * r * 1.2; O[1] = Math.sin(a) * r * 0.85; O[2] = -0.1; return f; } },
  { name: 'Nautilus', tilt: 0, spin: 0.1, f(i, t) {
    if (PB[i] < 0.22) { const k = 1 + Math.floor(PC[i] * 15), th = k * 0.8, r = 0.026 * Math.exp(0.306 * th), v = PA[i]; O[0] = Math.cos(th) * r * v * 0.98; O[1] = Math.sin(th) * r * v * 0.98; O[2] = 0; return -1; }
    const s = (PA[i] + t * 0.03) % 1, th = s * 12.4, r = 0.026 * Math.exp(0.306 * th) * (0.97 + 0.06 * PC[i]);
    O[0] = Math.cos(th) * r - 0.2; O[1] = Math.sin(th) * r; O[2] = (PC[i] - 0.5) * 0.05; return s; } },
  { name: 'Yin Yang', tilt: 0, spin: 0.35, f(i, t) {
    const u = PA[i], b = PB[i] * TAU;
    if (u < 0.4) { O[0] = Math.cos(b); O[1] = Math.sin(b); }
    else if (u < 0.75) { const a = PB[i] * Math.PI, sd = u < 0.575 ? 1 : -1; O[0] = sd * 0.5 * Math.sin(a); O[1] = sd * 0.5 + 0.5 * Math.cos(a); }
    else { const sd = u < 0.875 ? 1 : -1, r = 0.14 * Math.sqrt(PC[i]); O[0] = Math.cos(b) * r; O[1] = sd * 0.5 + Math.sin(b) * r; }
    O[2] = (PC[i] - 0.5) * 0.04; return -1; } },
  { name: 'Hilal', tilt: 0, spin: 0, f(i, t) {
    const a0 = 0.871, b0 = 1.206, u = PA[i], w = Math.pow(PB[i], 0.7), rk = 1 + 0.02 * Math.sin(t * 2 + u * 30);
    const a = a0 + (TAU - 2 * a0) * u, b = b0 + (TAU - 2 * b0) * u;
    const ox = Math.cos(a) * rk, oy = Math.sin(a) * rk, ix = 0.35 + 0.82 * Math.cos(b), iy = 0.82 * Math.sin(b);
    const m = PC[i] < 0.5 ? w * 0.5 : 1 - w * 0.5;
    O[0] = ox + (ix - ox) * m + 0.15; O[1] = oy + (iy - oy) * m; O[2] = (PC[i] - 0.5) * 0.05; return -1; } },
  { name: 'Büyü Çemberi', tilt: 0, spin: 0, f(i, t) {
    const u = PA[i], b = PB[i];
    if (u < 0.3) { const a = b * TAU + t * 0.5, r = 1 + (Math.sin(b * TAU * 24) > 0 ? 0.03 : -0.02); O[0] = Math.cos(a) * r; O[1] = Math.sin(a) * r; }
    else if (u < 0.6) { const sq = u < 0.45 ? 0 : 1, rot = (sq ? -1 : 1) * t * 0.35 + sq * Math.PI / 4, q4 = b * 4, sd = Math.floor(q4), v = q4 - sd, a0 = rot + sd * TAU / 4, a1 = a0 + TAU / 4, s4 = 0.82;
      O[0] = (Math.cos(a0) + (Math.cos(a1) - Math.cos(a0)) * v) * s4; O[1] = (Math.sin(a0) + (Math.sin(a1) - Math.sin(a0)) * v) * s4; }
    else if (u < 0.8) { const a = b * TAU - t * 0.8, r = 0.55; O[0] = Math.cos(a) * r; O[1] = Math.sin(a) * r; }
    else { const k = Math.floor(b * 12), v = b * 12 - k, a = k * TAU / 12 + t * 0.2, r = 0.2 + 0.33 * v; O[0] = Math.cos(a) * r; O[1] = Math.sin(a) * r; }
    O[2] = (PC[i] - 0.5) * 0.03; return -1; } }
];
if (!(S.shape >= 0 && S.shape < SHAPES.length)) S.shape = 0;
// shape mixing: several shapes at once, each with its own share of particles, or an automatic cycle
function fixShapes() {
  const r = Array.isArray(S.shapes) ? [...new Set(S.shapes.map(x => x | 0).filter(x => x >= 0 && x < SHAPES.length))] : [];
  S.shapes = r.length ? r : [S.shape];
  if (!S.smix) S.shapes = S.shapes.slice(0, 1);
  S.shape = S.shapes[0]; S.smix = !!S.smix; S.morph = !!S.morph;
}
fixShapes();
const SH_H = new Float32Array(MAX); for (let i = 0; i < MAX; i++) SH_H[i] = (seed[i] * 53.91 + PA[i] * 17.3 + PB[i] * 3.7) % 1;
const SH_SC = [1, 0.62, 1.3, 0.45, 0.85, 1.15, 0.72, 1.4];
const shRot = new Float32Array(SHAPES.length), MS = new Float32Array(SHAPES.length * 10), actI = [];
const morph = { t: 0, cur: S.shape, k: 0 };
function activeShapes() {
  actI.length = 0;
  if (S.morph) actI.push(morph.cur);
  else for (const k of S.shapes) actI.push(k);
  return actI.length;
}
const shuf = { t: 0 }; let shufPal = null, shufShape = null;
function morphTick(dt) {
  if ((S.shuf || S.pshuf) && (shuf.t += dt) > 8) { shuf.t = 0; if (S.shuf && shufShape) shufShape(); if (S.pshuf && shufPal) shufPal(); whoosh(0.18, 0.8, 400, 2000); }
  if (!S.morph) { morph.t = 0; return; }
  morph.t += dt;
  if (morph.t < 8) return;
  morph.t = 0;
  const list = S.shapes.length > 1 ? S.shapes : SHAPES.map((_, k) => k);
  morph.k = (list.indexOf(morph.cur) + 1) % list.length; morph.cur = list[morph.k];
  lastF.fill(-1); ctl.energy = Math.max(ctl.energy, 1.1);
  whoosh(0.3, 0.9, 400, 2200);
  if (window.__markShape) window.__markShape();
}

// ---------------------------------------------------------------- one-euro filter
class OneEuro {
  // tuned in world units (the view is about ±6 wide): steady at rest, near zero lag when the hand moves fast
  constructor(minCut = 1.0, beta = 0.5, dCut = 1.0) { this.mc = minCut; this.b = beta; this.dc = dCut; this.x = null; this.dx = 0; this.v = 0; }
  static a(cut, dt) { const r = TAU * cut * dt; return r / (r + 1); }
  reset() { this.x = null; this.dx = 0; this.v = 0; }
  // a short look ahead along the filtered velocity, only for things that point (never for reading the gesture)
  ahead(t) { return this.x === null ? 0 : this.x + Math.max(-3, Math.min(3, this.v * t)); }
  f(v, dt) {
    if (this.x === null || dt <= 0) { this.x = v; this.dx = 0; return v; }
    const d = (v - this.x) / dt;
    this.dx += OneEuro.a(this.dc, dt) * (d - this.dx);
    const cut = this.mc + this.b * Math.abs(this.dx);
    const x0 = this.x;
    this.x += OneEuro.a(cut, dt) * (v - this.x);
    this.v += ((this.x - x0) / dt - this.v) * 0.35;
    return this.x;
  }
}

// ---------------------------------------------------------------- world / view geometry
let W = innerWidth, H = innerHeight, halfW = 1, halfH = 1, R = 2, worldScale = 1;
const CAM_Z = 12, FOV = 50;
function computeView() {
  W = innerWidth; H = innerHeight;
  halfH = Math.tan(FOV / 2 * Math.PI / 180) * CAM_Z; halfW = halfH * W / H;
  R = Math.min(halfW, halfH) * 0.72; worldScale = Math.min(halfW, halfH) / 2.6;
}
computeView();

// ---------------------------------------------------------------- control state
const ctl = { mode: 'shape', cx: 0, cy: 0, cz: 0, scale: 1, fist: 0, rollV: 0, roll: 0, rotY: 0, energy: 0.6, charge: 0, ringR: 1, bx0: -1, by0: 0, bx1: 1, by1: 0, shAng: 0 };
let tau = 0, time = 0, count = Math.min(S.density, MAX);
let modeShown = '';
const HIST = 256, hT = new Float64Array(HIST), hX = new Float32Array(HIST), hY = new Float32Array(HIST), hZ = new Float32Array(HIST);
let hHead = 0, hLen = 0;
const G = 56, gX = new Float32Array(G), gY = new Float32Array(G), gZ = new Float32Array(G), STREAM_SPAN = 1.45;

// ---------------------------------------------------------------- UI helpers
let chipT = 0;
function chip(text) { const c = $('#chip'); c.textContent = text; c.classList.add('show'); clearTimeout(chipT); chipT = setTimeout(() => c.classList.remove('show'), 1800); }
let msgT = 0;
function msg(text, err = false, ms = 3800) { const m = $('#msg'); m.textContent = text; m.classList.toggle('err', err); m.classList.add('show'); clearTimeout(msgT); if (ms) msgT = setTimeout(() => m.classList.remove('show'), ms); }
function hideMsg() { $('#msg').classList.remove('show'); }


// ---------------------------------------------------------------- simulation step
let modeKey = 'none';
function setModeKey(k) {
  if (k === modeKey) return;
  const prevMode = ctl.mode, prevKey = modeKey;
  modeKey = k;
  const m = MODE_OF[k] || 'shape';
  ctl.mode = m;
  if (m !== prevMode) { lastF.fill(-1); ctl.energy = Math.max(ctl.energy, m === 'rain' || m === 'throw' ? 1.5 : 0.7); }
  if (prevKey === 'fist' && /^(shield|palm|sigil|rain|two|wings)$/.test(k)) {
    const ch = ctl.charge, hv = handVel(performance.now());
    if (camOn && hv[2] > 3.2 * worldScale) throwLaunch(ctl.cx, ctl.cy, hv[0], hv[1], 0.2 + (hv[2] / worldScale - 3.2) / 9 + 0.4 * ch, false); // swung and opened: a throw
    else { nova(0.7 + 1.1 * ch); fxBurst(ctl.cx, ctl.cy, 0.35 + 0.6 * ch); releaseSound(ch); }
    ctl.charge = 0;
  }
  soundForMode(k, prevKey);
  if (k === 'sigil' && performance.now() - (FX.sigT || 0) > 6000) { FX.sigT = performance.now(); signature(ctl.cx, ctl.cy, magicCol[0]); }
  if (k !== prevKey) gstat(k);
}
// gesture key -> motion mode
const MODE_OF = { shield: 'shield', sigil: 'sigil', beam: 'beam', point: 'stream', sword: 'ring', rain: 'rain', throw: 'throw', wall: 'wall', wings: 'wings', storm: 'storm' };
function nova(pw = 1) {
  tutHit('burst');
  // swords burst outward from the hand
  const N = count, cx = ctl.cx, cy = ctl.cy, cz = ctl.cz;
  for (let i = 0; i < N; i++) {
    const j = i * 3; let dx = pos[j] - cx, dy = pos[j + 1] - cy, dz = pos[j + 2] - cz;
    const d = Math.hypot(dx, dy, dz) || 1, q = (14 + PA[i] * 22) * worldScale * pw / d;
    vel[j] += dx * q; vel[j + 1] += dy * q; vel[j + 2] += dz * q;
  }
  ctl.energy = Math.max(ctl.energy, 1.3);
  gameNova(cx, cy, pw);
}

function pushHist(now, x, y, z) {
  hHead = (hHead + 1) % HIST; hT[hHead] = now; hX[hHead] = x; hY[hHead] = y; hZ[hHead] = z; if (hLen < HIST) hLen++;
}
function resampleHist(now) {
  // gX/gY/gZ[k] = anchor position at time now - k*span/(G-1)
  let idx = hHead, n = 0;
  for (let k = 0; k < G; k++) {
    const tt = now - k * STREAM_SPAN / (G - 1) * 1000;
    while (n < hLen - 1) { const p = (idx - 1 + HIST) % HIST; if (hT[p] > tt) { idx = p; n++; } else break; }
    const p = (idx - 1 + HIST) % HIST;
    if (n < hLen - 1 && hT[idx] >= tt) {
      const u = Math.max(0, Math.min(1, (tt - hT[p]) / Math.max(1e-3, hT[idx] - hT[p])));
      gX[k] = hX[p] + (hX[idx] - hX[p]) * u; gY[k] = hY[p] + (hY[idx] - hY[p]) * u; gZ[k] = hZ[p] + (hZ[idx] - hZ[p]) * u;
    } else { gX[k] = hX[idx]; gY[k] = hY[idx]; gZ[k] = hZ[idx]; }
  }
}

// honeycomb cells for the barrier (two rings around a centre cell)
const HEXQ = [], HEXR = [];
for (let q = -2; q <= 2; q++) for (let r = Math.max(-2, -q - 2); r <= Math.min(2, -q + 2); r++) { HEXQ.push(q); HEXR.push(r); }
function step(dt, now) {
  time += dt;
  const e = ctl.energy;
  const flowMul = S.speed * (1 + 1.4 * e) * (1 + 1.8 * ctl.fist);
  tau += dt * flowMul;
  ctl.roll += ctl.rollV * dt; ctl.rollV *= Math.exp(-dt * 1.2);
  morphTick(dt);
  const rad = R * ctl.scale, nAct = activeShapes();
  // one rotation matrix Rz(roll) * Ry(rotY) * Rx(tilt) per active shape, and a size so mixed shapes nest inside each other
  const cz = Math.cos(ctl.roll), sz = Math.sin(ctl.roll);
  for (let k = 0; k < nAct; k++) {
    const sh = SHAPES[actI[k]], o = k * 10;
    shRot[actI[k]] += dt * sh.spin * (1 + e) * S.speed * (k % 2 ? -1 : 1);
    const ry = shRot[actI[k]] + (k ? k * 0.9 : 0), cx = Math.cos(sh.tilt), sx = Math.sin(sh.tilt), cy = Math.cos(ry), sy = Math.sin(ry);
    MS[o] = cz * cy; MS[o + 1] = cz * sy * sx - sz * cx; MS[o + 2] = cz * sy * cx + sz * sx;
    MS[o + 3] = sz * cy; MS[o + 4] = sz * sy * sx + cz * cx; MS[o + 5] = sz * sy * cx - cz * sx;
    MS[o + 6] = -sy; MS[o + 7] = cy * sx; MS[o + 8] = cy * cx;
    MS[o + 9] = rad * (nAct > 1 ? SH_SC[k % SH_SC.length] : 1);
  }
  const mode = ctl.mode, N = count;
  const ax0 = ctl.cx, ay0 = ctl.cy, az0 = ctl.cz;
  const noiseAmp = (0.25 + 3.2 * e) * worldScale;
  const dirA = 1 - Math.exp(-dt * 13);
  const kMul = (mode === 'throw' ? 4 : mode === 'rain' || mode === 'beam' ? 1.6 : mode === 'shield' ? 1.7 : mode === 'storm' ? 1.25 : mode === 'sigil' || mode === 'wall' ? 1.3 : 1) * (0.6 + 0.4 * S.speed);
  const sca = Math.cos(ctl.shAng), ssa = Math.sin(ctl.shAng), rsh = SH_R * rad;
  let wdx = 1, wdy = 0;
  if (mode === 'stream') resampleHist(now);
  const ringR = ctl.ringR * worldScale;
  const tN = time, vMax = mode === 'throw' ? 150 : 50;
  // flow: 0 keeps the old stiff spring, 1 is a loose swarm; the burst and the throw stay fast
  const fl = Math.max(0, Math.min(1, S.flow)), spdM = (mode === 'throw' ? 3.2 : mode === 'rain' || mode === 'beam' || mode === 'storm' ? 1.5 : 1) * (0.55 + 0.45 * S.speed) * (1 + 0.6 * e);
  const flowSp = (1 - fl) * 400 + fl * 30 * worldScale * spdM, flowAcc = (1 - fl) * 9000 + fl * 150 * worldScale * spdM * (1 + ctl.fist);
  for (let i = 0; i < N; i++) {
    const j = i * 3;
    let tx, ty, tz, f = -1;
    if (mode === 'shape') {
      const k = nAct > 1 ? Math.min(nAct - 1, (SH_H[i] * nAct) | 0) : 0, o = k * 10;
      f = SHAPES[actI[k]].f(i, tau);
      const sc = MS[o + 9], lx = O[0] * sc, ly = O[1] * sc, lz = O[2] * sc;
      tx = ax0 + MS[o] * lx + MS[o + 1] * ly + MS[o + 2] * lz;
      ty = ay0 + MS[o + 3] * lx + MS[o + 4] * ly + MS[o + 5] * lz;
      tz = az0 + MS[o + 6] * lx + MS[o + 7] * ly + MS[o + 8] * lz;
    } else if (mode === 'stream') {
      // a long loose ribbon of single swords along the finger's path, thin at the fingertip and wider behind it like a flock
      const d = Math.pow(PC[i], 1.1) * (G - 1), k0 = d | 0, k1 = k0 < G - 1 ? k0 + 1 : k0, u = d - k0;
      const r = (0.05 + 0.75 * PA[i] * (0.2 + 0.8 * PC[i])) * worldScale * ctl.scale;
      const ph = PB[i] * TAU + tN * (2.2 + 3 * PA[i]);
      tx = gX[k0] + (gX[k1] - gX[k0]) * u + Math.cos(ph) * r;
      ty = gY[k0] + (gY[k1] - gY[k0]) * u + Math.sin(ph) * r;
      tz = gZ[k0] + (gZ[k1] - gZ[k0]) * u + Math.sin(ph * 0.7 + PA[i] * 5) * r;
    } else if (mode === 'ring') {
      const rr = (0.18 + 0.85 * Math.sqrt(PA[i])) * ringR;
      const a = PB[i] * TAU + tau * 1.9 / (0.3 + rr / ringR);
      tx = ax0 + Math.cos(a) * rr; ty = ay0 + Math.sin(a) * rr * 0.92; tz = az0 + (PC[i] - 0.5) * 0.35 * ringR + Math.sin(a * 2) * 0.1 * rr;
    } else if (mode === 'rain') { // rain: swords fly from far behind the hand toward the viewer
      f = (PC[i] + tau * 0.42 * (0.75 + 0.5 * PA[i])) % 1;
      const spread = (0.25 + f * f * 7.5) * worldScale;
      tx = ax0 * (1 - f * 0.6) + (PA[i] - 0.5) * spread;
      ty = ay0 * (1 - f * 0.6) + (PB[i] - 0.5) * spread * 1.3;
      tz = -18 + f * 30.5;
    } else if (mode === 'beam') { // beam: swords race between the two fingertips
      f = (PC[i] + tau * 0.55 * (0.7 + 0.6 * PA[i])) % 1;
      const bx = ctl.bx1 - ctl.bx0, by = ctl.by1 - ctl.by0, bl = Math.hypot(bx, by) || 1;
      const nxp = -by / bl, nyp = bx / bl, bulge = Math.sin(f * Math.PI);
      const r = (0.04 + 0.3 * PA[i]) * worldScale * (0.35 + bulge), ph = PB[i] * TAU + tN * (3 + 3 * PA[i]) + f * 9;
      tx = ctl.bx0 + bx * f + nxp * Math.cos(ph) * r; ty = ctl.by0 + by * f + nyp * Math.cos(ph) * r;
      tz = az0 + Math.sin(ph) * r + bulge * 0.4 * worldScale;
    } else if (mode === 'throw') { // throw: the particles pack into a comet head and stream behind it as its tail
      const tr = TH.tr, nt = tr.length >> 1, u = Math.pow(PA[i], 1.7), a = PB[i] * TAU + tN * (6 + 4 * PA[i]);
      if (!TH.fired || nt < 2) { const r = (0.08 + 0.35 * u) * worldScale; tx = TH.x + Math.cos(a) * r; ty = TH.y + Math.sin(a) * r; tz = (PC[i] - 0.5) * 0.3 * worldScale; }
      else {
        const fi = (nt - 1) * (1 - u), k0 = Math.floor(fi), k1 = Math.min(nt - 1, k0 + 1), w = fi - k0, r = (0.05 + 0.5 * u) * worldScale * (0.6 + 0.6 * TH.pw);
        tx = tr[k0 * 2] + (tr[k1 * 2] - tr[k0 * 2]) * w + Math.cos(a) * r; ty = tr[k0 * 2 + 1] + (tr[k1 * 2 + 1] - tr[k0 * 2 + 1]) * w + Math.sin(a) * r; tz = Math.sin(a * 1.3) * r;
      }
    } else if (mode === 'wall') { // barrier: a honeycomb wall of light in front of the hand
      const hsz = 0.25 * rad, cell = Math.min(HEXQ.length - 1, Math.floor(PA[i] * HEXQ.length)), e6 = PB[i] * 6, ed = Math.floor(e6), v = e6 - ed;
      const hx = hsz * 1.732 * (HEXQ[cell] + HEXR[cell] / 2), hy = hsz * 1.5 * HEXR[cell];
      const a0 = ed * Math.PI / 3 + Math.PI / 6, a1 = a0 + Math.PI / 3;
      wdx = Math.cos(a1) - Math.cos(a0); wdy = Math.sin(a1) - Math.sin(a0);
      const lx = hx + hsz * (Math.cos(a0) + wdx * v), ly = hy + hsz * (Math.sin(a0) + wdy * v), d = Math.hypot(hx, hy) / (hsz * 4);
      tx = ax0 + lx; ty = ay0 + ly; tz = az0 + 0.5 + Math.sin(d * 7 - tN * 4) * 0.06 * rad;
    } else if (mode === 'shield') { // open hand: a spell shield of rings, squares and spokes in front of the palm
      const u = PA[i], b = PB[i]; let lx, ly;
      if (u < 0.3) { const a = b * TAU + tau * 1.6, rr = rsh * (1 + (PC[i] - 0.5) * 0.05); lx = Math.cos(a) * rr; ly = Math.sin(a) * rr; }
      else if (u < 0.46) { const a = b * TAU - tau * 0.9, rr = rsh * (0.82 + (Math.sin(b * TAU * 18) > 0 ? 0.03 : -0.03)); lx = Math.cos(a) * rr; ly = Math.sin(a) * rr; }
      else if (u < 0.72) {
        const sq = u < 0.59 ? 0 : 1, rot = -tau * 0.45 + sq * Math.PI / 4, q4 = b * 4, sd = Math.floor(q4), v = q4 - sd, a0 = rot + sd * TAU / 4, a1 = a0 + TAU / 4, s4 = 0.79 * rsh;
        lx = (Math.cos(a0) + (Math.cos(a1) - Math.cos(a0)) * v) * s4; ly = (Math.sin(a0) + (Math.sin(a1) - Math.sin(a0)) * v) * s4;
      } else if (u < 0.83) { const a = b * TAU + tau * 1.2, rr = 0.5 * rsh; lx = Math.cos(a) * rr; ly = Math.sin(a) * rr; }
      else if (u < 0.93) { const q8 = b * 8, sp = Math.floor(q8), v = q8 - sp, a = sp * TAU / 8 + tau * 0.3, rr = rsh * (0.16 + 0.34 * v); lx = Math.cos(a) * rr; ly = Math.sin(a) * rr; }
      else { const a = b * TAU - tau * 2, rr = 0.13 * rsh; lx = Math.cos(a) * rr; ly = Math.sin(a) * rr; }
      const rx = lx * sca - ly * ssa, ry = lx * ssa + ly * sca;
      tx = ax0 + rx; ty = ay0 + ry; tz = az0 + 0.8 + ry * 0.15 + Math.sin(tN * 3 + b * 20) * 0.02 * rsh;
    } else if (mode === 'wings') { // wings: two flapping wings spread from the hand
      const side = PA[i] < 0.5 ? -1 : 1, u = PB[i], v = PC[i];
      const span = 1.3 * rad, bx = (0.12 + u) * span;
      const chord = rad * 0.6 * (1 - 0.65 * u);
      const by = 0.15 * rad - v * chord - u * u * 0.18 * rad;
      const phi = (0.18 + 0.55 * Math.sin(tau * 3.2)) * (0.55 + 0.45 * u);
      tx = ax0 + side * bx * Math.cos(phi); ty = ay0 + by + bx * Math.sin(phi);
      tz = az0 - u * 0.5 * rad - v * 0.15 * rad;
    } else if (mode === 'sigil') { // mandala: counter-rotating rings and two interlaced squares
      const ring = Math.floor(PA[i] * 7);
      if (ring < 5) {
        const rr = (0.34 + ring * 0.19) * rad, a = PB[i] * TAU + tau * (ring % 2 ? -0.5 : 0.42) / (0.6 + ring * 0.2);
        tx = ax0 + Math.cos(a) * rr; ty = ay0 + Math.sin(a) * rr; tz = az0 + (PC[i] - 0.5) * 0.06 * rad + Math.sin(a * 3 + tN) * 0.03 * rad;
      } else {
        const s = 0.78 * rad, rot = ring === 5 ? tau * 0.22 : -tau * 0.22 + Math.PI / 4, u = PB[i] * 4, sd = Math.floor(u), v = u - sd;
        const a0 = rot + sd * TAU / 4, a1 = a0 + TAU / 4;
        tx = ax0 + (Math.cos(a0) + (Math.cos(a1) - Math.cos(a0)) * v) * s; ty = ay0 + (Math.sin(a0) + (Math.sin(a1) - Math.sin(a0)) * v) * s; tz = az0 + (PC[i] - 0.5) * 0.05 * rad;
      }
    } else { // storm: a huge whirl around the viewer that fills the screen
      const zz = -16 + PC[i] * 22 + Math.sin(tN * 0.7 + PA[i] * 6) * 1.2;
      const vis = 0.466 * (CAM_Z - zz), rr = vis * (0.45 + 0.75 * PA[i]);
      const a = PB[i] * TAU + tau * 1.5 / (0.45 + PA[i]);
      tx = ax0 * 0.3 + Math.cos(a) * rr * (halfW / halfH); ty = ay0 * 0.3 + Math.sin(a) * rr; tz = zz;
    }
    let px = pos[j], py = pos[j + 1], pz = pos[j + 2], vx = vel[j], vy = vel[j + 1], vz = vel[j + 2];
    if (f >= 0) {
      const lf = lastF[i];
      lastF[i] = f;
      if (lf >= 0 && f < lf - 0.5) { px = tx; py = ty; pz = tz; pos[j] = px; pos[j + 1] = py; pos[j + 2] = pz; continue; }
    }
    const k = KK[i] * kMul, c = 1.45 * Math.sqrt(k);
    const s = seed[i] * 9;
    const nx = Math.sin(py * 1.7 + tN * 1.3 + s) * noiseAmp, ny = Math.sin(pz * 1.9 + tN * 1.1 + s * 1.3) * noiseAmp, nz = Math.sin(px * 1.5 + tN * 1.7 + s * 0.7) * noiseAmp;
    // swarm steering: each sword wants to fly toward its spot (the spring), but its cruise speed and its turn are capped,
    // so far away it sweeps there on a smooth curve like a flock, and close by it settles exactly like the spring
    let dvx = (tx - px) * k / c, dvy = (ty - py) * k / c, dvz = (tz - pz) * k / c;
    const cs = flowSp * (0.55 + 0.9 * PA[i]) * (0.8 + 0.4 * seed[i]), d2 = dvx * dvx + dvy * dvy + dvz * dvz;
    if (d2 > cs * cs) { const q = cs / Math.sqrt(d2); dvx *= q; dvy *= q; dvz *= q; }
    let ax = (dvx - vx) * c, ay = (dvy - vy) * c, az = (dvz - vz) * c;
    const a2 = ax * ax + ay * ay + az * az, am = flowAcc * (0.7 + 0.6 * PB[i]);
    if (a2 > am * am) { const q = am / Math.sqrt(a2); ax *= q; ay *= q; az *= q; }
    vx += (ax + nx) * dt;
    vy += (ay + ny) * dt;
    vz += (az + nz) * dt;
    const sp2 = vx * vx + vy * vy + vz * vz;
    if (sp2 > vMax * vMax) { const q = vMax / Math.sqrt(sp2); vx *= q; vy *= q; vz *= q; }
    px += vx * dt; py += vy * dt; pz += vz * dt;
    pos[j] = px; pos[j + 1] = py; pos[j + 2] = pz; vel[j] = vx; vel[j + 1] = vy; vel[j + 2] = vz;
    if (mode === 'wall') { const q = 3 / (Math.hypot(wdx, wdy) || 1); vx = wdx * q; vy = wdy * q; vz = 0; }
    dirv[j] += (vx - dirv[j]) * dirA; dirv[j + 1] += (vy - dirv[j + 1]) * dirA; dirv[j + 2] += (vz - dirv[j + 2]) * dirA;
  }
}
