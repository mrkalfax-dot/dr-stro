// TAARRUZ · render (classic script; shares the page's top-level names with the other js/ files, loaded in order)
'use strict';
// ---------------------------------------------------------------- particle looks: a type and a colour for every particle, mixable
const ptype = new Float32Array(MAX), pcol = new Float32Array(MAX * 3);
let colTable = ['#ffffff'], byCol = [[]], magicCol = ['#ffb347', '#ffe3a3'], space2D = null;
const par = { x: 0, y: 0 };
function assignLooks() {
  const types = S.types, pals = S.pals.map(p => PALETTES[p]).filter(Boolean), table = [], at = new Map(), lists = [];
  if (!pals.length) pals.push(PALETTES[0]);
  for (let i = 0; i < MAX; i++) {
    ptype[i] = types[Math.floor(((PB[i] * 97.31) % 1) * types.length)] || 0;
    const p = pals[Math.floor(((PC[i] * 61.7) % 1) * pals.length)] || pals[0], h = (seed[i] * 7.31) % 1, c = p.c;
    const hex = c[c.length === 3 ? (h < 0.62 ? 0 : h < 0.9 ? 1 : 2) : Math.floor(h * c.length) % c.length];
    let k = at.get(hex); if (k === undefined) { k = table.length; at.set(hex, k); table.push(hex); lists.push([]); }
    lists[k].push(i);
    const v = hexToVec(hex); pcol[i * 3] = v[0]; pcol[i * 3 + 1] = v[1]; pcol[i * 3 + 2] = v[2];
  }
  colTable = table; byCol = lists;
  magicCol = [pals[0].c[0], pals[0].c[1]];
  if (geo && geo.attributes.iType) { geo.attributes.iType.needsUpdate = true; geo.attributes.iCol.needsUpdate = true; }
  if (bg && bg.mat.uniforms.uNeb1) { const [a, b] = nebCols(); bg.mat.uniforms.uNeb1.value.set(a[0], a[1], a[2]); bg.mat.uniforms.uNeb2.value.set(b[0], b[1], b[2]); }
  if (ctx2d) buildSpace2D();
}
function nebCols() {
  const p = PALETTES[S.pals[0]] || PALETTES[0], a = hexToVec(p.c[0]), b = hexToVec(p.c[p.c.length > 3 ? 4 : 2]);
  return [a.map((v, i) => (v * 0.45 + [0.34, 0.12, 0.56][i] * 0.55) * 0.9), b.map((v, i) => (v * 0.45 + [0.06, 0.26, 0.62][i] * 0.55) * 0.9)];
}
function buildSpace2D() {
  if (!ctx2d) return;
  const w = Math.ceil(W * pr * 1.06), h = Math.ceil(H * pr * 1.06), cv = space2D || document.createElement('canvas');
  cv.width = w; cv.height = h;
  const c = cv.getContext('2d'), [a, b] = nebCols(), rgb = (v, al) => `rgba(${v.map(x => Math.round(Math.min(1, x * 1.6) * 255)).join(',')},${al})`, r = rng(5);
  c.fillStyle = '#04050e'; c.fillRect(0, 0, w, h);
  for (let k = 0; k < 9; k++) {
    const x = r() * w, y = r() * h, rr = (0.15 + r() * 0.35) * Math.max(w, h), g = c.createRadialGradient(x, y, 0, x, y, rr), v = k % 2 ? a : b;
    g.addColorStop(0, rgb(v, 0.22)); g.addColorStop(1, rgb(v, 0)); c.fillStyle = g; c.fillRect(0, 0, w, h);
  }
  for (let k = 0; k < 520; k++) { const s = (r() < 0.92 ? 1 : 2) * pr; c.fillStyle = `rgba(230,235,255,${(0.25 + r() * 0.6).toFixed(2)})`; c.fillRect(r() * w, r() * h, s, s); }
  space2D = cv;
}
function render2D() {
  const c = ctx2d, w = c.canvas.width, h = c.canvas.height, gl = S.glow, fa = 0.72 - 0.2 * Math.min(1, (gl - 0.4) / 1.6);
  par.x += (ctl.cx / halfW - par.x) * 0.03; par.y += (ctl.cy / halfH - par.y) * 0.03;
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  c.fillStyle = `rgba(4,5,14,${fa.toFixed(3)})`; c.fillRect(0, 0, w, h);
  if (space2D && S.space > 0.01) { c.globalAlpha = fa * S.space; c.drawImage(space2D, -w * 0.03 - par.x * w * 0.02, -h * 0.03 + par.y * h * 0.02); c.globalAlpha = 1; }
  c.globalCompositeOperation = 'lighter';
  const f = h / 2 / Math.tan(FOV / 2 * Math.PI / 180), L = 0.2 * S.size * worldScale, passes = gl > 1.05 ? 2 : 1;
  for (let pass = 0; pass < passes; pass++)
  for (let k = 0; k < colTable.length; k++) {
    const list = byCol[k]; if (!list.length || list[0] >= count) continue;
    c.strokeStyle = c.fillStyle = colTable[k];
    c.lineWidth = pass ? Math.max(2, 4.2 * pr * gl) : Math.max(1, 1.4 * pr * (0.75 + 0.25 * gl));
    c.globalAlpha = pass ? Math.min(0.35, (gl - 1) * 0.3) : Math.min(1, 0.25 + 0.55 * gl);
    c.beginPath(); let dots = 0;
    for (let n = 0; n < list.length; n++) {
      const i = list[n]; if (i >= count) break;
      const j = i * 3, z = CAM_Z - pos[j + 2]; if (z < 0.5) continue;
      const s = f / z, t = ptype[i], x0 = w / 2 + pos[j] * s, y0 = h / 2 - pos[j + 1] * s;
      if (t === 0 || t === 3) {
        const dl = Math.hypot(dirv[j], dirv[j + 1], dirv[j + 2]) || 1, LL = t ? L * 0.45 : L, tl = LL * (1 + Math.min(t ? 8 : 4, dl * (t ? 0.3 : 0.12)));
        c.moveTo(x0 - dirv[j] / dl * tl * s, y0 + dirv[j + 1] / dl * tl * s); c.lineTo(x0 + dirv[j] / dl * LL * s, y0 - dirv[j + 1] / dl * LL * s);
      } else if (t === 1) { const r = L * 0.45 * s; c.moveTo(x0 - r, y0); c.lineTo(x0 + r, y0); c.moveTo(x0, y0 - r); c.lineTo(x0, y0 + r); }
      else if (t === 4) { const r = L * 0.3 * s; c.moveTo(x0 + r, y0); c.arc(x0, y0, r, 0, TAU); }
      else dots++;
    }
    c.stroke();
    if (dots && !pass) {
      c.beginPath();
      for (let n = 0; n < list.length; n++) {
        const i = list[n]; if (i >= count) break;
        const t = ptype[i]; if (t !== 2 && t !== 5) continue;
        const j = i * 3, z = CAM_Z - pos[j + 2]; if (z < 0.5) continue;
        const s = f / z, x0 = w / 2 + pos[j] * s, y0 = h / 2 - pos[j + 1] * s, r = Math.max(0.8 * pr, L * (t === 2 ? 0.16 : 0.12) * s);
        if (t === 2) { c.moveTo(x0 + r, y0); c.arc(x0, y0, r, 0, TAU); }
        else { c.moveTo(x0 + r * 1.8, y0); c.lineTo(x0, y0 + r); c.lineTo(x0 - r * 1.8, y0); c.lineTo(x0, y0 - r); }
      }
      c.fill();
    }
  }
  c.globalAlpha = 1;
}


// ---------------------------------------------------------------- renderer (WebGL2 via three.js, Canvas2D fallback)
let renderer = null, scene, camera, mesh, geo, mat, bg = null, ctx2d = null, THREE = null;
let pr = 1, prMax = 2, qSize = 1, bgQ = 1;

const VERT = `
attribute vec3 iPos; attribute vec3 iDir; attribute float iSeed;
uniform float uLen, uWid, uTrail, uPx; uniform vec3 uC1, uC2, uC3;
varying vec2 vUv; varying vec3 vCol; varying float vFade; varying float vTrail; varying float vAA; varying float vHalf;
void main(){
  vec4 mv = modelViewMatrix * vec4(iPos, 1.0);
  vec3 d = mat3(modelViewMatrix) * iDir;
  float sp = length(d);
  vec3 ax = sp > 1e-4 ? d / sp : vec3(0.0, 1.0, 0.0);
  vec3 toCam = normalize(-mv.xyz);
  vec3 side = cross(ax, toCam); float sl = length(side);
  side = sl > 1e-4 ? side / sl : vec3(1.0, 0.0, 0.0);
  float L = uLen * (0.75 + 0.5 * fract(iSeed * 13.7));
  float tl = clamp(sp * uTrail, 0.0, 5.0);
  float along = position.x >= 0.0 ? position.x * L : position.x * L * (0.1 + tl);
  float z = max(-mv.z, 0.2);
  float px = uPx * z;                       // one device pixel in world units at this depth
  float halfW = max(uWid * L, px * 3.0);    // quad always at least ~6 px wide, room for the glow
  vec3 p = mv.xyz + ax * along + side * (position.y * halfW);
  vUv = vec2(position.x, position.y * halfW / L);   // across-axis in units of L
  vHalf = halfW / L; vAA = px / L; vTrail = tl;
  float h = fract(iSeed * 7.31);
  vCol = h < 0.62 ? uC1 : (h < 0.9 ? uC2 : uC3);
  vFade = smoothstep(0.35, 2.6, z) * (1.0 - smoothstep(28.0, 42.0, z));
  if (iPos.x != iPos.x || iPos.y != iPos.y || iPos.z != iPos.z) vFade = 0.0;
  gl_Position = projectionMatrix * vec4(p, 1.0);
}`;
const FRAG = `
uniform float uGain;
varying vec2 vUv; varying vec3 vCol; varying float vFade; varying float vTrail; varying float vAA; varying float vHalf;
float sdBox(vec2 p, vec2 b){ vec2 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
void main(){
  float u = vUv.x; float vw = abs(vUv.y);
  float aa = max(vAA, 1e-4);
  vec3 col;
  if (u >= 0.0) {
    float w = 0.026 * (1.0 - smoothstep(0.72, 1.0, u)) + 0.002;
    float dB = sdBox(vec2(u - 0.585, vw), vec2(0.415, w));
    float dG = sdBox(vec2(u - 0.155, vw), vec2(0.018, 0.075));
    float dH = sdBox(vec2(u - 0.07, vw), vec2(0.07, 0.011));
    float d = min(dB, min(dG, dH));
    // pixel-size aware coverage: thin blades never vanish, they just get dimmer
    float cov = clamp(0.5 - d / aa, 0.0, 1.0);
    float thin = clamp(2.0 * w / aa, 0.35, 1.0);
    float core = max(cov, (1.0 - smoothstep(0.0, aa * 1.2, max(d, 0.0))) * thin);
    float gw = aa * 1.6 + 0.012;
    float glow = exp(-max(d, 0.0) / gw);
    vec3 hot = mix(vCol, vec3(1.0, 0.99, 0.88), 0.45 + 0.4 * smoothstep(0.35, 1.0, u));
    col = hot * core * 1.3 + vCol * glow * 0.55;
  } else {
    float f = 1.0 + u;
    float g = exp(-vw * vw / (aa * aa * 2.0 + 0.0004));
    col = vCol * g * f * f * 0.6 * smoothstep(0.0, 0.5, vTrail);
  }
  float edge = 1.0 - smoothstep(vHalf * 0.8, vHalf, vw);
  gl_FragColor = vec4(col * uGain * vFade * edge, 1.0);
}`;
const BG_VERT = `varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const BG_FRAG = `
uniform float uTime; uniform vec2 uRes;
varying vec2 vUv;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  vec2 c = vUv - 0.5; c.x *= uRes.x / uRes.y;
  float r = length(c);
  vec3 col = mix(vec3(0.045, 0.055, 0.13), vec3(0.008, 0.01, 0.03), smoothstep(0.0, 0.95, r));
  vec2 g = gl_FragCoord.xy / (uRes.y * 0.035);
  vec2 id = floor(g), f = fract(g) - 0.5;
  float h = h21(id);
  if (h > 0.9) {
    vec2 o = vec2(h21(id + 3.1), h21(id + 7.7)) - 0.5;
    float d = length(f - o * 0.7);
    float tw = 0.6 + 0.4 * sin(uTime * (1.0 + h * 3.0) + h * 40.0);
    col += vec3(0.75, 0.8, 1.0) * smoothstep(0.08, 0.0, d) * (h - 0.9) * 6.0 * tw * 0.35;
  }
  gl_FragColor = vec4(col, 1.0);
}`;

// v6 shaders: six particle types (sword, star, orb, spark, rune, crystal) and a living space background
const VERT6 = `
attribute vec3 iPos; attribute vec3 iDir; attribute float iSeed; attribute float iType; attribute vec3 iCol;
uniform float uLen, uWid, uTrail, uPx, uTime;
varying vec2 vUv; varying vec3 vCol; varying float vFade; varying float vTrail; varying float vAA; varying float vHalf; varying float vType; varying float vSeed;
void main(){
  vec4 mv = modelViewMatrix * vec4(iPos, 1.0);
  vec3 d = mat3(modelViewMatrix) * iDir;
  float sp = length(d);
  vec3 ax = sp > 1e-4 ? d / sp : vec3(0.0, 1.0, 0.0);
  vec3 toCam = normalize(-mv.xyz);
  vec3 side = cross(ax, toCam); float sl = length(side);
  side = sl > 1e-4 ? side / sl : vec3(1.0, 0.0, 0.0);
  float z = max(-mv.z, 0.2);
  float px = uPx * z;
  float L = uLen * (0.75 + 0.5 * fract(iSeed * 13.7));
  float tl = clamp(sp * uTrail, 0.0, 5.0);
  float t = iType; vec3 p;
  if (t < 0.5 || (t > 2.5 && t < 3.5)) {
    if (t > 2.5) { L *= 0.45; tl = clamp(sp * uTrail * 2.6, 0.0, 9.0); }
    float along = position.x >= 0.0 ? position.x * L : position.x * L * (0.1 + tl);
    float halfW = max(uWid * L, px * 3.0);
    p = mv.xyz + ax * along + side * (position.y * halfW);
    vUv = vec2(position.x, position.y * halfW / L);
    vHalf = halfW / L; vAA = px / L;
  } else {
    float sz = L * (t < 1.5 ? 0.5 : t < 2.5 ? 0.36 : t < 4.5 ? 0.42 : 0.4);
    float hw = max(sz, px * 2.5);
    vec3 a1 = ax, a2 = side;
    if (t < 4.5) {
      float a = uTime * (0.4 + fract(iSeed * 3.1)) * (fract(iSeed * 9.1) > 0.5 ? 1.0 : -1.0) + iSeed * 40.0;
      a1 = vec3(cos(a), sin(a), 0.0); a2 = vec3(-sin(a), cos(a), 0.0);
    }
    p = mv.xyz + a1 * (position.x * hw) + a2 * (position.y * hw);
    vUv = position.xy; vHalf = 1.0; vAA = px / hw; tl = 0.0;
  }
  vTrail = tl; vType = t; vSeed = iSeed; vCol = iCol;
  vFade = smoothstep(0.35, 2.6, z) * (1.0 - smoothstep(28.0, 42.0, z));
  if (t > 0.5) vFade *= 0.8 + 0.2 * sin(uTime * (2.0 + fract(iSeed * 31.0) * 5.0) + iSeed * 50.0);
  if (iPos.x != iPos.x || iPos.y != iPos.y || iPos.z != iPos.z) vFade = 0.0;
  gl_Position = projectionMatrix * vec4(p, 1.0);
}`;
const FRAG6 = `
uniform float uGain;
varying vec2 vUv; varying vec3 vCol; varying float vFade; varying float vTrail; varying float vAA; varying float vHalf; varying float vType; varying float vSeed;
float sdBox(vec2 p, vec2 b){ vec2 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
float sq(float x){ return x * x; }
void main(){
  float t = vType, aa = max(vAA, 1e-4);
  vec3 white = vec3(1.0, 0.99, 0.9), col;
  if (t < 0.5 || (t > 2.5 && t < 3.5)) {
    float u = vUv.x, vw = abs(vUv.y);
    if (u >= 0.0) {
      if (t < 0.5) {
        float w = 0.026 * (1.0 - smoothstep(0.72, 1.0, u)) + 0.002;
        float dB = sdBox(vec2(u - 0.585, vw), vec2(0.415, w));
        float dG = sdBox(vec2(u - 0.155, vw), vec2(0.018, 0.075));
        float dH = sdBox(vec2(u - 0.07, vw), vec2(0.07, 0.011));
        float d = min(dB, min(dG, dH));
        float cov = clamp(0.5 - d / aa, 0.0, 1.0);
        float thin = clamp(2.0 * w / aa, 0.35, 1.0);
        float core = max(cov, (1.0 - smoothstep(0.0, aa * 1.2, max(d, 0.0))) * thin);
        float glow = exp(-max(d, 0.0) / (aa * 1.6 + 0.012));
        vec3 hot = mix(vCol, white, 0.12 + 0.3 * smoothstep(0.55, 1.0, u));
        col = hot * core * 0.9 + vCol * glow * 0.16;
      } else {
        float d = length(vec2(u - 0.2, vw)) - 0.07;
        float core = clamp(0.5 - d / aa, 0.0, 1.0);
        col = white * core * 1.5 + vCol * exp(-max(d, 0.0) / (aa * 2.0 + 0.05)) * 0.9;
      }
    } else {
      float f = 1.0 + u;
      float g = exp(-vw * vw / (aa * aa * 2.0 + 0.0004));
      col = vCol * g * f * f * (t > 2.5 ? 0.8 : 0.35) * smoothstep(0.0, 0.5, vTrail);
    }
    col *= 1.0 - smoothstep(vHalf * 0.8, vHalf, vw);
  } else {
    vec2 p = vUv; float r = length(p);
    if (t < 1.5) {
      float rays = exp(-abs(p.x) * 22.0) * exp(-abs(p.y) * 2.6) + exp(-abs(p.y) * 22.0) * exp(-abs(p.x) * 2.6);
      vec2 q = vec2(p.x + p.y, p.x - p.y) * 0.7071;
      rays += 0.5 * (exp(-abs(q.x) * 26.0) * exp(-abs(q.y) * 5.0) + exp(-abs(q.y) * 26.0) * exp(-abs(q.x) * 5.0));
      col = white * exp(-r * r * 40.0) * 1.8 + mix(vCol, white, 0.3) * rays * 1.1 + vCol * exp(-r * 4.0) * 0.35;
    } else if (t < 2.5) {
      float core = 1.0 - smoothstep(0.0, 0.42, r);
      float rim = exp(-sq((r - 0.5) / 0.07));
      col = mix(vCol, white, 0.55) * core * 1.3 + vCol * exp(-r * r * 7.0) * 0.7 + vCol * rim * 0.35;
    } else if (t < 4.5) {
      float w = max(0.055, aa * 1.4);
      float ring = exp(-sq((r - 0.78) / w));
      float a = atan(p.y, p.x);
      float ticks = exp(-sq((r - 0.56) / w)) * step(0.45, fract(a * 0.9549 + vSeed * 7.0));
      vec2 q = abs(p);
      float tri = abs(max(q.x * 0.866 + p.y * 0.5, -p.y) - 0.3);
      float glyph = exp(-tri * tri / (w * w)) * step(r, 0.6);
      col = mix(vCol, white, 0.25) * (ring * 1.2 + ticks * 0.9 + glyph) + vCol * exp(-r * 3.0) * 0.18;
    } else {
      vec2 q = abs(p);
      float d = q.x + q.y * 2.1 - 0.95;
      float core = clamp(0.5 - d / (aa * 1.5 + 0.02), 0.0, 1.0);
      float facet = exp(-q.y * q.y / 0.004) * core;
      col = mix(vCol, white, 0.25 + 0.5 * facet) * core * 1.2 + vCol * exp(-max(d, 0.0) * 7.0) * 0.5;
    }
    col *= 1.0 - smoothstep(0.82, 1.0, max(abs(p.x), abs(p.y)));
  }
  gl_FragColor = vec4(col * uGain * vFade, 1.0);
}`;
const BG_FRAG6 = `
uniform float uTime, uSpace, uQ; uniform vec2 uRes, uPar; uniform vec3 uNeb1, uNeb2;
varying vec2 vUv;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm4(vec2 p){ float s = 0.0, a = 0.5; for (int k = 0; k < 4; k++) { s += a * n2(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }
float fbm2(vec2 p){ float s = 0.0, a = 0.5; for (int k = 0; k < 2; k++) { s += a * n2(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }
float fbm(vec2 p){ return uQ > 0.5 ? fbm4(p) : fbm2(p) + 0.18; }
vec3 stars(vec2 px, float cell, float thr, float bright){
  vec2 g = px / cell; vec2 id = floor(g), f = fract(g) - 0.5; float h = h21(id + cell * 0.013);
  if (h < thr) return vec3(0.0);
  vec2 o = vec2(h21(id + 3.1), h21(id + 7.7)) - 0.5; float d = length(f - o * 0.7);
  float tw = 0.6 + 0.4 * sin(uTime * (1.0 + h * 3.0) + h * 40.0);
  vec3 tint = mix(vec3(0.7, 0.8, 1.0), vec3(1.0, 0.85, 0.7), h21(id + 11.0));
  return tint * (1.0 - smoothstep(0.0, 0.09, d)) * (h - thr) / (1.0 - thr) * bright * tw;
}
void main(){
  vec2 c = vUv - 0.5; c.x *= uRes.x / uRes.y;
  float r = length(c);
  vec3 col = mix(vec3(0.035, 0.04, 0.1), vec3(0.006, 0.008, 0.025), smoothstep(0.0, 0.95, r));
  vec2 fc = gl_FragCoord.xy; float H = uRes.y;
  col += stars(fc + uPar * H * 0.004, H * 0.035, 0.9, 0.35);
  if (uSpace > 0.001) {
    vec2 q = c * 1.7 + uPar * 0.06 + vec2(uTime * 0.006, uTime * 0.003);
    float w = fbm(q * 1.3 + vec2(uTime * 0.015, 0.0));
    float n = fbm(q + w * 1.4);
    float cl = smoothstep(0.42, 0.92, n);
    vec3 neb = mix(uNeb1, uNeb2, smoothstep(0.35, 0.65, w));
    float band = exp(-dot(c, vec2(0.42, 0.91)) * dot(c, vec2(0.42, 0.91)) * 10.24) * (0.4 + 0.6 * n);
    col += (neb * cl * 0.42 + mix(neb, vec3(0.9, 0.85, 1.0), 0.4) * band * 0.12) * uSpace;
    col *= 1.0 - 0.35 * uSpace * smoothstep(0.55, 0.8, w) * (1.0 - cl);
    if (uQ > 0.5) {
    col += stars(fc + uPar * H * 0.012, H * 0.022, 0.93, 0.25 * uSpace);
    col += stars(fc + uPar * H * 0.03, H * 0.06, 0.965, 0.6 * uSpace);
    float slot = floor(uTime / 4.5), tt = fract(uTime / 4.5);
    if (h21(vec2(slot, 1.3)) > 0.35 && tt < 0.22) {
      vec2 s0 = (vec2(h21(vec2(slot, 2.0)), h21(vec2(slot, 3.0))) - 0.5) * vec2(uRes.x / uRes.y, 1.0) * 0.9;
      float an = h21(vec2(slot, 4.0)) * 6.2832; vec2 dir = vec2(cos(an), sin(an));
      vec2 pa = c - (s0 + dir * tt * 2.2);
      float along = clamp(dot(pa, -dir), 0.0, 0.25), dd = length(pa + dir * along);
      col += vec3(0.9, 0.95, 1.0) * (1.0 - smoothstep(0.0, 0.004, dd)) * (1.0 - along / 0.25) * (1.0 - tt / 0.22) * 1.2 * uSpace;
    }
    }
  }
  gl_FragColor = vec4(col, 1.0);
}`;


function hexToVec(h) { const n = parseInt(h.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; }

async function initGL() {
  const withTimeout = (pr, ms) => Promise.race([pr, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
  for (const u of THREE_URLS) { try { THREE = await withTimeout(import(u), 12000); break; } catch (e) { console.warn('three load failed', u, e); } }
  if (!THREE) throw new Error('three yüklenemedi');
  const test = document.createElement('canvas');
  if (!test.getContext('webgl2')) throw new Error('WebGL2 yok');
  renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false, depth: false });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  let shaderBad = false;
  renderer.debug.onShaderError = () => { shaderBad = true; };
  // drawing every screen pixel of a dense phone or retina screen costs several times more for no visible gain
  prMax = Math.min(devicePixelRatio || 1, isMobile ? 1.5 : 1.75);
  pr = Math.min(prMax, isMobile ? 1 : 1.25);
  renderer.setPixelRatio(pr);
  renderer.setSize(W, H);
  $('#stage').appendChild(renderer.domElement);
  renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); msg('Grafik bağlamı kayboldu, sayfayı yenile.', true, 0); });
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(FOV, W / H, 0.1, 80);
  camera.position.set(0, 0, CAM_Z);

  // background
  const bgMat = new THREE.ShaderMaterial({ vertexShader: BG_VERT, fragmentShader: BG_FRAG6, depthTest: false, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uQ: { value: 1 }, uRes: { value: new THREE.Vector2(W, H) }, uSpace: { value: S.space }, uPar: { value: new THREE.Vector2() }, uNeb1: { value: new THREE.Vector3() }, uNeb2: { value: new THREE.Vector3() } } });
  const bgMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat); bgMesh.frustumCulled = false; bgMesh.renderOrder = -1;
  scene.add(bgMesh);
  bg = { mat: bgMat, mesh: bgMesh };

  // swords
  geo = new THREE.InstancedBufferGeometry();
  const corners = new Float32Array([-1, -1, 0, 0, -1, 0, 1, -1, 0, -1, 1, 0, 0, 1, 0, 1, 1, 0]);
  geo.setAttribute('position', new THREE.BufferAttribute(corners, 3));
  geo.setIndex([0, 1, 3, 1, 4, 3, 1, 2, 4, 2, 5, 4]);
  const aPos = new THREE.InstancedBufferAttribute(pos, 3); aPos.setUsage(THREE.DynamicDrawUsage);
  const aDir = new THREE.InstancedBufferAttribute(dirv, 3); aDir.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('iPos', aPos); geo.setAttribute('iDir', aDir); geo.setAttribute('iSeed', new THREE.InstancedBufferAttribute(seed, 1));
  geo.setAttribute('iType', new THREE.InstancedBufferAttribute(ptype, 1)); geo.setAttribute('iCol', new THREE.InstancedBufferAttribute(pcol, 3));
  geo.instanceCount = count;
  mat = new THREE.ShaderMaterial({ vertexShader: VERT6, fragmentShader: FRAG6, side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uLen: { value: 0.15 }, uWid: { value: 0.1 }, uTrail: { value: 0.12 }, uPx: { value: 0.002 }, uTime: { value: 0 }, uGain: { value: 1 }, uC1: { value: new THREE.Vector3() }, uC2: { value: new THREE.Vector3() }, uC3: { value: new THREE.Vector3() } } });
  mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false;
  scene.add(mesh);
  applyPalette();
  renderer.compile(scene, camera);
  renderer.render(scene, camera);
  const gl = renderer.getContext();
  if (shaderBad || gl.isContextLost()) {
    try { renderer.dispose(); renderer.domElement.remove(); } catch (e) {}
    renderer = null; mat = null; geo = null; mesh = null;
    throw new Error('shader derlenemedi');
  }
  bloomInit();
}

let selfTest = '';
// selective glow: only the brightest parts of the particles are blurred at quarter size and laid back on top
let bloom = null, bloomBad = false, bloomAuto = true, bloomOffs = 0;
function bloomInit() {
  try {
    let bad = false; const prevErr = renderer.debug.onShaderError; renderer.debug.onShaderError = () => { bad = true; };
    const opt = { type: THREE.HalfFloatType, depthBuffer: false, stencilBuffer: false };
    const a = new THREE.WebGLRenderTarget(16, 16, opt), b = new THREE.WebGLRenderTarget(16, 16, opt);
    const VS = 'varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    const blur = new THREE.ShaderMaterial({ vertexShader: VS, depthTest: false, depthWrite: false,
      uniforms: { tSrc: { value: null }, uDir: { value: new THREE.Vector2() }, uThr: { value: 0 } },
      fragmentShader: 'uniform sampler2D tSrc; uniform vec2 uDir; uniform float uThr; varying vec2 vUv;\nvoid main() { vec3 c = vec3(0.0); for (int i = -4; i <= 4; i++) { float f = float(i); vec3 s = texture2D(tSrc, vUv + uDir * f).rgb; c += max(s - uThr, 0.0) * exp(-f * f / 8.0); } gl_FragColor = vec4(c / 4.898, 1.0); }' });
    const comp = new THREE.ShaderMaterial({ vertexShader: VS, depthTest: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending,
      uniforms: { tSrc: { value: null }, uAmt: { value: 1 } },
      fragmentShader: 'uniform sampler2D tSrc; uniform float uAmt; varying vec2 vUv;\nvoid main() { vec3 c = texture2D(tSrc, vUv).rgb * uAmt; gl_FragColor = vec4(c / (1.0 + c * 0.3), 1.0); }' });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blur); quad.frustumCulled = false;
    const qs = new THREE.Scene(); qs.add(quad);
    bloom = { a, b, blur, comp, quad, qs, qc: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), w: 0, h: 0 };
    bloomRender();
    const gl = renderer.getContext();
    renderer.debug.onShaderError = prevErr;
    if (bad || gl.getError() === gl.OUT_OF_MEMORY || gl.isContextLost()) throw new Error('bloom shader');
  } catch (e) { console.warn('bloom off', e); bloom = null; bloomBad = true; try { renderer.setRenderTarget(null); if (bg) bg.mesh.visible = true; } catch (e2) {} }
}
function bloomOn() { return !!(renderer && bloom && !bloomBad && bloomAuto && S.bloom > 0.02); }
function bloomRender() {
  const B = bloom, w = Math.max(16, Math.round(W * pr / 4)), h = Math.max(16, Math.round(H * pr / 4));
  if (B.w !== w || B.h !== h) { B.a.setSize(w, h); B.b.setSize(w, h); B.w = w; B.h = h; }
  const bv = bg.mesh.visible, px = mat.uniforms.uPx.value;
  bg.mesh.visible = false; mat.uniforms.uPx.value = px * 4; // keep thin particles at least one pixel wide in the small picture
  renderer.setRenderTarget(B.a); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  bg.mesh.visible = bv; mat.uniforms.uPx.value = px;
  B.quad.material = B.blur; const u = B.blur.uniforms;
  const pass = (src, dst, dx, dy, thr) => { u.tSrc.value = src.texture; u.uDir.value.set(dx, dy); u.uThr.value = thr; renderer.setRenderTarget(dst); renderer.render(B.qs, B.qc); };
  pass(B.a, B.b, 1.4 / w, 0, 0.3); pass(B.b, B.a, 0, 1.4 / h, 0); pass(B.a, B.b, 3 / w, 0, 0); pass(B.b, B.a, 0, 3 / h, 0);
  renderer.setRenderTarget(null);
  renderer.render(scene, camera);
  B.quad.material = B.comp; B.comp.uniforms.tSrc.value = B.a.texture; B.comp.uniforms.uAmt.value = 1.7 * S.bloom * Math.pow(S.glow, 0.7);
  const ac = renderer.autoClear; renderer.autoClear = false; renderer.render(B.qs, B.qc); renderer.autoClear = ac;
}
function glSelfTest() {
  // draw only the swords and count lit pixels; if nothing shows although swords are on screen, switch to the 2D renderer
  if (!renderer || !mesh) return;
  try {
    const gl = renderer.getContext();
    bg.mesh.visible = false; render(); bg.mesh.visible = true;
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    const buf = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf);
    let lit = 0; for (let i = 0; i < buf.length; i += 16) if (buf[i] + buf[i + 1] + buf[i + 2] > 45) lit++;
    selfTest = lit + ' px';
    if (lit < 30 && diagVis > 15) {
      try { renderer.dispose(); renderer.domElement.remove(); } catch (e) {}
      renderer = null; mat = null; geo = null; mesh = null; bg = null;
      init2D('bos');
    }
  } catch (e) { selfTest = 'hata'; console.warn(e); }
}
function init2D(why = '') {
  const c = document.createElement('canvas');
  $('#stage').appendChild(c);
  ctx2d = c.getContext('2d');
  pr = Math.min(devicePixelRatio || 1, 1.5);
  resize2D();
  count = Math.min(count, 3000);
  const sd = document.querySelector('#shSet [data-k=density] input');
  if (sd) { sd.max = 3000; if (+sd.value > 3000) sd.value = 3000; const vd = sd.parentNode.querySelector('b'); if (vd) vd.textContent = Math.min(S.density, 3000).toLocaleString('tr-TR'); }
  const reason = /yüklenemedi/.test(why) ? '3D motoru indirilemedi' : /shader/.test(why) ? '3D çizim bu cihazda açılamadı' : /WebGL2/.test(why) ? 'Bu cihazda WebGL2 yok' : why === 'bos' ? '3D çizim bu cihazda görünmedi' : '3D mod açılamadı';
  msg(reason + ', sade çizim modu kullanılıyor.', false, 5000);
}
function resize2D() { const c = ctx2d.canvas; c.width = W * pr; c.height = H * pr; buildSpace2D(); }

let pal = PALETTES[0];
function applyPalette() {
  fixLooks();
  pal = PALETTES[S.pals[0]] || PALETTES[0];
  assignLooks();
  const cs = [].concat(...S.pals.slice(0, 4).map(i => (PALETTES[i] || pal).c.slice(0, 3)));
  $('#palDot').style.background = `conic-gradient(${cs.concat(cs[0]).join(',')})`;
}

function render() {
  if (renderer) {
    const camTX = ctl.cx * 0.05, camTY = ctl.cy * 0.05;
    camera.position.x += (camTX - camera.position.x) * 0.05; camera.position.y += (camTY - camera.position.y) * 0.05;
    camera.lookAt(0, 0, 0);
    geo.instanceCount = count;
    const aP = geo.attributes.iPos, aD = geo.attributes.iDir;
    aP.clearUpdateRanges(); aP.addUpdateRange(0, count * 3); aP.needsUpdate = true;
    aD.clearUpdateRanges(); aD.addUpdateRange(0, count * 3); aD.needsUpdate = true;
    mat.uniforms.uLen.value = 0.2 * S.size * worldScale * qSize;
    mat.uniforms.uPx.value = (2 * Math.tan(FOV / 2 * Math.PI / 180)) / (H * pr);
    mat.uniforms.uGain.value = 0.6 * Math.pow(S.glow, 1.35) * Math.max(0.72, Math.min(1.12, Math.pow(3500 / count, 0.4)));
    const u = bg.mat.uniforms;
    par.x += (ctl.cx / halfW - par.x) * 0.03; par.y += (ctl.cy / halfH - par.y) * 0.03;
    u.uTime.value = time; u.uRes.value.set(W * pr, H * pr); u.uSpace.value = S.space; u.uPar.value.set(par.x, par.y); mat.uniforms.uTime.value = time;
    u.uQ.value = bgQ;
    if (bloomOn()) { try { bloomRender(); } catch (e) { console.warn('bloom', e); bloomBad = true; renderer.setRenderTarget(null); renderer.render(scene, camera); } }
    else renderer.render(scene, camera);
  } else if (ctx2d) render2D();
}

// ---------------------------------------------------------------- adaptive performance
const perf = { frames: 0, t0: 0, fps: 60, refresh: 60, samples: [], good: 0, bad: 0, lastChange: 0, lastResize: 0, changes: 0, t1: 0, locked: false, ft: new Float32Array(120), fi: 0, p90: 16 };
let diagVis = -1, nanFixes = 0;
function healthCheck() {
  // make sure the swords are finite and on screen; recover if the simulation ever blew up
  if (!Number.isFinite(ctl.cx) || !Number.isFinite(ctl.cy) || !Number.isFinite(ctl.cz) || !Number.isFinite(ctl.scale)) {
    ctl.cx = 0; ctl.cy = 0; ctl.cz = 0; ctl.scale = 1; ctl.roll = 0; ctl.rollV = 0; nanFixes++;
  }
  let bad = 0, vis = 0; const n = Math.min(count, 300), stepI = Math.max(1, Math.floor(count / n));
  for (let k = 0, i = 0; k < n; k++, i += stepI) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) { bad++; continue; }
    const dz = CAM_Z - z; if (dz <= 0.3) continue;
    const sx = x * CAM_Z / dz, sy = y * CAM_Z / dz;
    if (Math.abs(sx) < halfW && Math.abs(sy) < halfH) vis++;
  }
  if (bad) {
    for (let i = 0; i < MAX * 3; i++) { if (!Number.isFinite(pos[i]) || !Number.isFinite(vel[i]) || !Number.isFinite(dirv[i])) { pos[i] = (Math.random() - 0.5) * 4 * worldScale; vel[i] = 0; dirv[i] = 0; } }
    nanFixes++;
  }
  diagVis = Math.round(vis / Math.max(1, n) * 100);
}
function perfTick(now, rawDt, detMs) {
  perf.ft[perf.fi++ % 120] = Math.max(1, rawDt - (detMs || 0));
  if (perf.samples.length < 90) { perf.samples.push(rawDt); if (perf.samples.length === 90) { const s = perf.samples.slice().sort((a, b) => a - b); const m = s[45]; perf.refresh = m < 10 ? 120 : m < 14 ? 90 : 60; } }
  perf.frames++;
  if (!perf.t0) perf.t0 = now;
  if (now - perf.t0 < 1000) return;
  perf.fps = perf.frames * 1000 / (now - perf.t0); perf.frames = 0; perf.t0 = now;
  { const a = Array.from(perf.ft).filter(x => x > 0).sort((x, y) => x - y); perf.p90 = a.length ? a[Math.floor(a.length * 0.9)] : 16; }
  hudTick();
  healthCheck();
  if (document.hidden || idleSkip) return;
  const target = perf.refresh, budget = 1000 / target;
  // The first seconds are the only time the things you can SEE change may be settled: switching the
  // glow or the sky detail mid-play reads as a fault, not as help. After that only the gentle levers move.
  const settling = now < 4000;            // still loading: nothing here is a fair measurement
  if (!perf.locked && now > 14000) perf.locked = true;
  // Every change reallocates buffers, which is a freeze of its own, so the longer this goes on the more
  // reluctant it gets, a slow frame has to repeat before it counts, and resizes are spaced well apart.
  const calm = 1 + Math.min(3, perf.changes * 0.25);
  const canResize = now - perf.lastResize > 6000;
  perf.bad = (perf.p90 > budget * 1.6 || perf.fps < target * 0.82) ? perf.bad + 1 : 0;
  if (perf.bad >= 2 && now - perf.lastChange > 1500 * calm) {
    perf.good = 0; perf.bad = 0; perf.lastChange = now; perf.changes++;
    if (settling) { /* let it load first */ }
    else if (bloomOn() && !perf.locked) { bloomAuto = false; bloomOffs = 3; }
    else if (bgQ > 0 && !perf.locked) bgQ = 0;
    else if (fxQual > 0.7 && canResize) { fxQual = Math.max(0.7, fxQual - 0.15); fxResize(); perf.lastResize = now; }
    else if (renderer && pr > 0.75 && canResize) { pr = Math.max(0.75, pr - 0.125); renderer.setPixelRatio(pr); renderer.setSize(W, H); perf.lastResize = now; }
    else if (qSize > 0.7) qSize = Math.max(0.7, qSize - 0.15);
    else count = Math.max(700, Math.floor(count * 0.8));
  } else if (perf.fps > target * 0.95 && perf.p90 < budget * 1.25) {
    if (++perf.good >= 3 && now - perf.lastChange > 3000 * calm) {
      perf.good = 0; perf.lastChange = now; perf.changes++;
      const cap = renderer ? S.density : Math.min(S.density, 3000);
      if (count < cap) count = Math.min(cap, Math.floor(count * 1.15 + 150));
      else if (qSize < 1) qSize = Math.min(1, qSize + 0.15);
      else if (fxQual < 1 && canResize) { fxQual = Math.min(1, fxQual + 0.15); fxResize(); perf.lastResize = now; }
      else if (renderer && pr < prMax && canResize) { pr = Math.min(prMax, pr + 0.125); renderer.setPixelRatio(pr); renderer.setSize(W, H); perf.lastResize = now; }
      else if (!bgQ && !perf.locked) bgQ = 1;
      else if (!bloomAuto && bloomOffs < 3 && !perf.locked) bloomAuto = true;
    }
  } else perf.good = 0;
  const pe = $('#perf'); if (pe) pe.textContent = `${Math.round(perf.fps)} fps · ekran ${perf.refresh} Hz · ${count.toLocaleString('tr-TR')} parçacık · çözünürlük ×${pr.toFixed(2)}${qSize < 1 ? ' · boy ×' + qSize.toFixed(2) : ''}${bgQ ? '' : ' · sade gökyüzü'} · büyü ×${fxQual.toFixed(2)} · ekranda %${diagVis}${nanFixes ? ' · onarım ' + nanFixes : ''}${renderer ? ' · 3D ' + selfTest : ' · sade mod'}${renderer ? ' · ışıma ' + (bloomOn() ? 'açık' : bloomBad ? 'yok' : 'kapalı') : ''} · ses ${snd.ctx ? snd.ctx.state : 'yok'}${HT.del ? ' · el ' + HT.del + ' ' + Math.round(HT.ms) + ' ms' : ''} · ${VERSION}`;
}
