// Arayüz: hareket listesi ve oyunun kendi el iskeletinden çizilen eller.
import { buildPose, POSE } from './hand.js';

// Sıra, kolaydan zora öneri sırasıdır. ad: şeklin adı, el: nasıl yapılır
export const SHAPES = [
  { k: 'open', ad: 'Büyü halkaları', el: 'Elini aç' },
  { k: 'fist', ad: 'Patlama', el: 'Yumruğunu sık, alev alınca birden aç' },
  { k: 'two', ad: 'Sonsuzluk', el: 'İki parmağını kaldır' },
  { k: 'four', ad: 'Galaksi', el: 'Başparmağını katla, dört parmağını kaldır' },
  { k: 'ball', ad: 'Gezegen', el: 'Avucunu yukarı çevir' },
  { k: 'point', ad: 'Işık izi', el: 'Tek parmağınla havada çiz' },
  { k: 'three', ad: 'Hortum', el: 'Üç parmağını kaldır' },
  { k: 'thumb', ad: 'Uzay yolculuğu', el: 'Yumruğunu sık, başparmağını kaldır' },
  { k: 'shaka', ad: 'Dev dalga', el: 'Başparmağını ve serçe parmağını aç, elini yana eğ' },
  { k: 'duo', ad: 'Zincir', el: 'İki avucunu aç, karşılıklı tut' },
  { k: 'rings', ad: 'Büyük halka', el: 'Zinciri kur, avuçlarını yaklaştır' },
  { k: 'glass', ad: 'Kum saati', el: 'Bir elini öbürünün üstüne getir' },
  { k: 'solar', ad: 'Güneş sistemi', el: 'İki avucunu da yukarı çevir' },
  { k: 'bird', ad: 'Anka', el: 'İki elinde de başparmağınla işaret parmağını birleştir, kanat çırpar gibi oynat' },
  { k: 'sun', ad: 'Güneş', el: 'İki yumruğunu sık, alev alınca birden aç' },
  { k: 'pinch', ad: 'Disk', el: 'Başparmağınla işaret parmağını birleştir' },
  { k: 'horns', ad: 'Manyetik alan', el: 'İşaret ve serçe parmağını kaldır' },
  { k: 'ice', ad: 'Buz', el: 'Elinin sırtını kameraya çevir' }
];
export const byKey = Object.fromEntries(SHAPES.map(s => [s.k, s]));

const lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t), clamp = t => Math.max(0, Math.min(1, t));
// tek el: parçalar arkadan öne çizilir, aralarındaki koyu boşluk parmakları ayırır
function hand(x, P, ox, oy, sc, mir, rx, ry, rz, ink, gap, nails) {
  const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
  const Q = P.map(([a, b, c]) => { b -= .085; let X = a * cy + c * sy, Z = -a * sy + c * cy, Y = b * cx - Z * sx; Z = b * sx + Z * cx; const X2 = X * cz - Y * sz; Y = X * sz + Y * cz; return [ox + X2 * sc * mir, oy - Y * sc, Z]; });
  const kx = (Q[17][0] - Q[5][0]) * .26, ky = (Q[17][1] - Q[5][1]) * .26, WR = [Q[0][0] - kx, Q[0][1] - ky], WL = [Q[0][0] + kx, Q[0][1] + ky]; // bilek
  const w = .0215 * sc, parts = [{ z: -.002, palm: 1 }]; [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]].forEach((f, i) => parts.push({ f, z: (Q[f[2]][2] + Q[f[3]][2]) / 2 - (Q[0][2] + Q[9][2]) / 2 - .006, i })); parts.sort((a, b) => a.z - b.z);
  x.lineCap = x.lineJoin = 'round';
  for (const p of parts) {
    for (const pass of [1, 0]) {
      x.beginPath(); if (p.palm) { [WR, Q[1], Q[5], Q[9], Q[13], Q[17], WL].forEach((v, n) => n ? x.lineTo(v[0], v[1]) : x.moveTo(v[0], v[1])); x.closePath(); } else p.f.forEach((j, n) => n ? x.lineTo(Q[j][0], Q[j][1]) : x.moveTo(Q[j][0], Q[j][1]));
      const lw = p.palm ? w * 1.05 : w * (p.i === 0 ? 1.08 : p.i === 4 ? .86 : 1); if (pass) { x.globalCompositeOperation = 'destination-out'; x.lineWidth = lw + gap * 2; x.strokeStyle = '#000'; x.stroke(); x.globalCompositeOperation = 'source-over'; } else { x.lineWidth = lw; x.strokeStyle = x.fillStyle = ink; if (p.palm) x.fill(); x.stroke(); }
    }
  }
  if (nails) { x.globalCompositeOperation = 'destination-out'; x.lineWidth = w * .40; for (const j of [4, 8, 12, 16, 20]) { const a = Q[j], b = Q[j - 1]; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(lerp(a[0], b[0], .22), lerp(a[1], b[1], .22)); x.stroke(); } x.globalCompositeOperation = 'source-over'; }
  return Q;
}
// avuç yukarı: önden çizilince düz açık el gibi göründüğü için yandan çizilir, üstünde halkalı gezegen durur
function palmUp(x, W, H, g, t, ink, bare) {
  const s = Math.min(W, H) / 100, X = v => W / 2 + (v - 50) * s, Y = v => H / 2 + (v - 50) * s, gap = Math.max(1.5, s * 1.4); x.lineCap = x.lineJoin = 'round'; x.strokeStyle = x.fillStyle = ink;
  const cut = f => { x.globalCompositeOperation = 'destination-out'; f(gap * 2); x.globalCompositeOperation = 'source-over'; f(0); };
  const line = (w, ...p) => cut(e => { x.lineWidth = w * s + e; x.beginPath(); x.moveTo(X(p[0]), Y(p[1])); x.bezierCurveTo(X(p[2]), Y(p[3]), X(p[4]), Y(p[5]), X(p[6]), Y(p[7])); x.stroke(); });
  line(8, 56, 77, 68, 78, 82, 74, 90, 62); // arkadaki parmaklar
  line(9, 52, 80, 66, 83, 79, 79, 86, 68);
  cut(e => { x.lineWidth = 9 * s + e; x.beginPath(); x.moveTo(X(5), Y(80)); x.bezierCurveTo(X(22), Y(78), X(30), Y(74), X(41), Y(76)); x.bezierCurveTo(X(50), Y(77), X(56), Y(79), X(60), Y(82)); x.bezierCurveTo(X(50), Y(92), X(34), Y(91), X(5), Y(90)); x.closePath(); x.fill(); x.stroke(); });
  line(9, 32, 78, 36, 70, 40, 65, 47, 61); // başparmak
  if (bare) return;
  const r = (6 + 10 * g) * s, cx = X(62), cy = Y(48 - 16 * g) + (t === null ? 0 : Math.sin(t * 2.2) * s), rot = -.32, ring = (a, b) => { x.beginPath(); x.ellipse(cx, cy, r * 1.85, r * .52, rot, a, b); x.stroke(); };
  x.globalAlpha = Math.min(1, .25 + g); x.lineWidth = Math.max(1.5, r * .20); ring(Math.PI, Math.PI * 2);
  cut(e => { x.beginPath(); x.arc(cx, cy, r + e / 2, 0, 7); x.fill(); });
  x.globalCompositeOperation = 'destination-out'; x.lineWidth = r * .20 + gap * 2; ring(.12, Math.PI - .12); x.globalCompositeOperation = 'source-over'; x.lineWidth = Math.max(1.5, r * .20); ring(0, Math.PI); x.globalAlpha = 1;
}
// k: şekil, t: saniye (null ise duran çizim)
export function drawHand(c, k, t, ink = '#f2f0f4') {
  const x = c.getContext('2d'), W = c.width, H = c.height; x.clearRect(0, 0, W, H);
  const cyc = t === null ? .6 : (t % 3) / 3, g = t === null ? 1 : ease(clamp((cyc - .08) / .2)) * (1 - ease(clamp((cyc - .86) / .14)));
  if (k === 'ball') { palmUp(x, W, H, g, t, ink); return; }
  if (k === 'solar') { for (const m of [1, -1]) { x.save(); x.translate(W / 2 - m * W * .245, H * .60); x.scale(m * .48, .56); x.translate(-W / 2, -H / 2); palmUp(x, W, H, g, t, ink, 1); x.restore(); } const a = t === null ? .7 : t * 2.2, r = H * .065 * (.4 + .6 * g); x.fillStyle = x.strokeStyle = ink; x.lineWidth = Math.max(1.5, H * .012); x.beginPath(); x.ellipse(W / 2, H * .36, W * .27 * g + 1, H * .10 * g + 1, 0, 0, 7); x.stroke(); for (const [px, py, q] of [[0, 0, r], [Math.cos(a) * W * .27 * g, Math.sin(a) * H * .10 * g, r * .55]]) { x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(W / 2 + px, H * .36 + py, q + H * .014, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over'; x.beginPath(); x.arc(W / 2 + px, H * .36 + py, q, 0, 7); x.fill(); } return; }
  if (k === 'glass') { const P = buildPose(POSE.duo), sc = H * 2.0, d = H * lerp(.12, .315, g); hand(x, P, W * .5, H * .5 - d, sc, 1, 0, .25, -1.45, ink, H * .012); hand(x, P, W * .5, H * .5 + d, sc, -1, 0, .25, -1.45, ink, H * .012); x.globalAlpha = g; x.fillStyle = ink; const a = W * .095, b = H * .125; x.beginPath(); x.moveTo(W / 2 - a, H / 2 - b); x.lineTo(W / 2 + a, H / 2 - b); x.lineTo(W / 2, H / 2); x.lineTo(W / 2 + a, H / 2 + b); x.lineTo(W / 2 - a, H / 2 + b); x.lineTo(W / 2, H / 2); x.closePath(); x.fill(); x.globalAlpha = 1; return; }
  const to = POSE[k === 'rings' ? 'duo' : k === 'bird' ? 'pinch' : k === 'sun' ? 'fist' : k], from = k === 'open' || k === 'duo' || k === 'rings' ? to : k === 'thumb' || k === 'shaka' ? POSE.fist : POSE.open;
  let q = k === 'fist' && t !== null ? ease(clamp((cyc - .05) / .22)) * (1 - ease(clamp((cyc - .66) / .06))) : g; const p = to.map((v, i) => lerp(from[i], v, k === 'fist' && t === null ? 1 : q)), P = buildPose(p), gap = Math.max(1.5, H * .014);
  let sc = H * 4.1, ox = W / 2, oy = H * .52;
  if (k === 'duo' || k === 'rings') { sc = H * 2.9; const d = W * (k === 'duo' ? .27 : lerp(.29, .155, g)); hand(x, P, ox - d, oy, sc, 1, 0, .25, -.10, ink, gap); hand(x, P, ox + d, oy, sc, -1, 0, .25, -.10, ink, gap); return; }
  if (k === 'sun') { sc = H * 2.7; const d = W * .30; for (const m of [1, -1]) hand(x, P, ox - m * d, oy, sc, m, 0, .25, -.08, ink, gap); x.strokeStyle = x.fillStyle = ink;
    if (k === 'sun') { x.globalAlpha = g; x.beginPath(); x.arc(ox, oy, W * .075 * g + 1, 0, 7); x.fill(); x.lineWidth = Math.max(1.5, H * .014); for (let i = 0; i < 8; i++) { const a = i * .785 + (t || 0) * .6; x.beginPath(); x.moveTo(ox + Math.cos(a) * W * .10 * g, oy + Math.sin(a) * W * .10 * g); x.lineTo(ox + Math.cos(a) * W * .135 * g, oy + Math.sin(a) * W * .135 * g); x.stroke(); } x.globalAlpha = 1; }
    return; }
  // anka: altta iki tutam, üstte kanat çırpan kuş
  if (k === 'bird') { for (const m of [1, -1]) hand(x, P, ox - m * W * .25, H * .74, H * 2.25, m, 0, .3, -.12, ink, gap);
    const f = t === null ? .75 : .5 + .5 * Math.sin(t * 5), cy = H * .27, w = W * .36, tip = cy - H * (.02 + .17 * f); x.fillStyle = ink; x.globalAlpha = .35 + .65 * g;
    for (const m of [1, -1]) { x.beginPath(); x.moveTo(ox, cy - H * .035); x.quadraticCurveTo(ox + m * w * .45, cy - H * (.09 + .13 * f), ox + m * w, tip); for (let i = 1; i <= 4; i++) { const u = 1 - i / 4.6, yy = lerp(cy + H * .02, tip, u * u); x.lineTo(ox + m * w * (u + .10), yy + H * .085); x.lineTo(ox + m * w * u, yy + H * .035); } x.lineTo(ox, cy + H * .07); x.closePath(); x.fill(); }
    x.beginPath(); x.ellipse(ox, cy + H * .02, W * .034, H * .085, 0, 0, 7); x.fill(); x.beginPath(); x.arc(ox, cy - H * .085, H * .032, 0, 7); x.fill(); x.beginPath(); x.moveTo(ox + W * .02, cy - H * .105); x.lineTo(ox + W * .085, cy - H * .075); x.lineTo(ox + W * .02, cy - H * .06); x.closePath(); x.fill();
    for (const m of [-1, 0, 1]) { x.beginPath(); x.moveTo(ox - W * .018, cy + H * .08); x.lineTo(ox + m * W * .075 - W * .022, cy + H * .215); x.lineTo(ox + m * W * .075 + W * .022, cy + H * .215); x.lineTo(ox + W * .018, cy + H * .08); x.closePath(); x.fill(); } x.globalAlpha = 1; return; }
  if (k === 'point' && t !== null) { ox += Math.cos(t * 2.4) * W * .08; oy += Math.sin(t * 2.4) * H * .06; }
  if (k === 'open' && t !== null) ox += Math.sin(t * 2.1) * W * .03;
  const m = k === 'ice' ? (t === null ? -1 : Math.cos(Math.PI * g)) : 1;
  hand(x, P, ox, oy, sc, Math.abs(m) < .12 ? .12 * Math.sign(m || 1) : m, 0, k === 'pinch' ? .3 : .12, k === 'thumb' ? -.85 * g : k === 'shaka' && t !== null ? Math.sin(t * 2.1) * .28 * g : 0, ink, gap, k === 'ice' && m < 0);
}
