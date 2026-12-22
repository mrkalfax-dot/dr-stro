// Arayüz: hareket listesi, oyunun kendi el iskeletinden çizilen hareketli eller ve bulunan şekilleri tutan takımyıldız.
import { buildPose, POSE } from './hand.js';

// Sıra, kolaydan zora öneri sırasıdır. ad: şeklin adı, el: nasıl yapılır
export const SHAPES = [
  { k: 'open', ad: 'Büyü halkaları', el: 'Elini aç' },
  { k: 'fist', ad: 'Patlama', el: 'Yumruğunu sık, ısınsın, birden aç' },
  { k: 'two', ad: 'Sonsuzluk', el: 'İki parmağını kaldır' },
  { k: 'four', ad: 'Galaksi', el: 'Başparmağını katla, dört parmağını kaldır' },
  { k: 'ball', ad: 'Gezegen', el: 'Avucunu yukarı çevir' },
  { k: 'point', ad: 'Işık izi', el: 'Tek parmağınla havada çiz' },
  { k: 'three', ad: 'Hortum', el: 'Üç parmağını kaldır' },
  { k: 'thumb', ad: 'Uzay yolculuğu', el: 'Yumruğunu sık, başparmağını kaldır' },
  { k: 'duo', ad: 'Zincir', el: 'İki avucunu aç, karşılıklı tut' },
  { k: 'rings', ad: 'Büyük halka', el: 'Zinciri kur, avuçlarını yaklaştır' },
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
// k: şekil, t: saniye (null ise duran çizim)
export function drawHand(c, k, t, ink = '#f2f0f4') {
  const x = c.getContext('2d'), W = c.width, H = c.height; x.clearRect(0, 0, W, H);
  const cyc = t === null ? .6 : (t % 3) / 3, g = t === null ? 1 : ease(clamp((cyc - .08) / .2)) * (1 - ease(clamp((cyc - .86) / .14)));
  const to = POSE[k === 'rings' ? 'duo' : k], from = k === 'open' || k === 'duo' || k === 'rings' ? to : k === 'thumb' ? POSE.fist : POSE.open;
  let q = k === 'fist' && t !== null ? ease(clamp((cyc - .05) / .22)) * (1 - ease(clamp((cyc - .66) / .06))) : g; const p = to.map((v, i) => lerp(from[i], v, k === 'fist' && t === null ? 1 : q)), P = buildPose(p), gap = Math.max(1.5, H * .014);
  let sc = H * 4.1, ox = W / 2, oy = H * .52;
  if (k === 'duo' || k === 'rings') { sc = H * 2.9; const d = W * (k === 'duo' ? .27 : lerp(.29, .155, g)); hand(x, P, ox - d, oy, sc, 1, 0, .25, -.10, ink, gap); hand(x, P, ox + d, oy, sc, -1, 0, .25, -.10, ink, gap); return; }
  if (k === 'point' && t !== null) { ox += Math.cos(t * 2.4) * W * .08; oy += Math.sin(t * 2.4) * H * .06; }
  if (k === 'open' && t !== null) ox += Math.sin(t * 2.1) * W * .03;
  const m = k === 'ice' ? (t === null ? -1 : Math.cos(Math.PI * g)) : 1;
  hand(x, P, ox, oy - (k === 'ball' ? H * .06 * g : 0), sc, Math.abs(m) < .12 ? .12 * Math.sign(m || 1) : m, k === 'ball' ? -1.12 * g : 0, k === 'pinch' ? .3 : .12, k === 'thumb' ? -.85 * g : 0, ink, gap, k === 'ice' && m < 0);
}

// ---- takımyıldız: 13 yıldız bir el çizer
const SP = buildPose([0, .02, .02, .02, .04, 0]), ST = [0, 2, 4, 5, 8, 9, 12, 13, 16, 17, 20, 6, 10], LN = [[0, 2], [2, 4], [0, 5], [5, 6], [6, 8], [0, 9], [9, 10], [10, 12], [0, 13], [13, 16], [0, 17], [17, 20]];
const KEY = 'taarruz-yildiz'; let lit = {}; try { lit = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
export const found = { has: k => !!lit[k], get n() { return SHAPES.filter(s => lit[s.k]).length; }, add(k) { if (lit[k] || !byKey[k]) return false; lit[k] = 1; try { localStorage.setItem(KEY, JSON.stringify(lit)); } catch (e) {} return true; }, clear() { lit = {}; try { localStorage.removeItem(KEY); } catch (e) {} } };
export function drawStars(c, pop, k) {
  const x = c.getContext('2d'), W = c.width, H = c.height, s = H * 4.35, u = H / 100, at = j => { const f = j ? (j - 1) >> 2 : 0, n = j ? (j - 1) % 4 : 0; return [W * .53 + (SP[j][0] + [-.006, -.007, 0, .008, .017][f] * n * .8) * s * 1.12, H * .95 - SP[j][1] * s]; }; x.clearRect(0, 0, W, H); x.lineCap = 'round';
  const on = j => { const i = ST.indexOf(j); return i >= 0 && lit[SHAPES[i].k]; };
  x.strokeStyle = 'rgba(242,240,244,.10)'; x.lineJoin = 'round'; x.lineWidth = 9 * u; for (const f of [[0, 2, 4], [0, 5, 8], [0, 9, 12], [0, 13, 16], [0, 17, 20]]) { x.beginPath(); f.forEach((j, n) => n ? x.lineTo(...at(j)) : x.moveTo(...at(j))); x.stroke(); }
  for (const [a, b] of LN) { const A = at(a), B = at(b), o = on(a) && on(b); x.strokeStyle = o ? 'rgba(242,240,244,.75)' : 'rgba(242,240,244,.20)'; x.lineWidth = o ? 1.8 * u : 1.3 * u; x.beginPath(); x.moveTo(...A); x.lineTo(...B); x.stroke(); }
  ST.forEach((j, i) => { const [a, b] = at(j), o = lit[SHAPES[i].k], big = k === SHAPES[i].k ? pop : 0; x.fillStyle = o ? '#fff' : 'rgba(242,240,244,.42)'; x.beginPath(); x.arc(a, b, (o ? 4.2 : 2.4) * u, 0, 7); x.fill(); if (big > .01) { x.strokeStyle = `rgba(255,255,255,${big})`; x.lineWidth = 2 * u; x.beginPath(); x.arc(a, b, (5 + 22 * (1 - big)) * u, 0, 7); x.stroke(); } });
}
