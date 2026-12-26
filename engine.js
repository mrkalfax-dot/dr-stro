import * as SH from './shaders.js?v=119';
const TAU = Math.PI * 2;
export function createEngine(canvas, opt) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.keep });
  if (!gl) throw new Error('WebGL2 yok');
  const hdr = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
  gl.getExtension('OES_texture_float_linear');
  const KP = gl.getExtension('KHR_parallel_shader_compile');
  function begin(v, f, tf) {
    const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([t, s]) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); return o; });
    if (tf) { ['aP', 'aV', 'aN', 'aS', 'aH'].forEach((k, i) => gl.bindAttribLocation(p, i, k)); gl.transformFeedbackVaryings(p, tf, gl.SEPARATE_ATTRIBS); }
    gl.linkProgram(p); return { p, sh };
  }
  function finish({ p, sh }) {
    for (const o of sh) if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error('gölgelendirici: ' + gl.getShaderInfoLog(o));
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('bağlama: ' + gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, a.name); }
    return { p, u, a: k => gl.getAttribLocation(p, k) };
  }
  // hepsi birden derlenmeye verilir, sonra beklenir: destekleyen cihazlarda açılış kısalır
  const P = { sim: begin(SH.SIM, SH.NOP, ['oP', 'oV', 'oN']), shard: begin(SH.SHARD_V, SH.SHARD_F), deb: begin(SH.DEB_V, SH.DEB_F), bg: begin(SH.FS_V, SH.BG_F),
    down: begin(SH.FS_V, SH.DOWN_F), dof: begin(SH.FS_V, SH.DOF_F), post: begin(SH.FS_V, SH.POST_F), bright: begin(SH.FS_V, SH.BRIGHT_F), blur: begin(SH.FS_V, SH.BLUR_F), out: begin(SH.FS_V, SH.OUT_F) };
  for (const k in P) P[k] = finish(P[k]);

  // özel şekillerin programları açılıştan sonra sırayla kurulur; hazır olana dek ana program çalışır, kurulamazsa oyun yine sürer
  P.x = [];
  const more = i => { const b = begin(SH.SIMX(i + 1), SH.NOP, ['oP', 'oV', 'oN']); let n = 0; const next = () => { if (i < 2) opt.keep ? more(i + 1) : setTimeout(() => more(i + 1), 120); };
    const look = () => { if (gl.isContextLost()) return; if (KP && !opt.keep && n++ < 200 && !gl.getProgramParameter(b.p, KP.COMPLETION_STATUS_KHR)) { setTimeout(look, 60); return; } // derlenirken oyun durmaz
      try { const x = finish(b); warm(x); P.x[i] = x; } catch (e) { console.error(e); } next(); }; look(); };
  // ---- parçacıklar
  const N = opt.count; let drawN = N;
  let sd = 1234567; const rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
  // parça alanları: baş, işaret, orta, yüzük, serçe boğumları, avuç, önkol, başparmak kökü
  const area = [6.2, 3.6, 3.4, 5.0, 2.8, 2.6, 5.4, 3.2, 2.8, 5.0, 2.9, 2.6, 3.6, 2.2, 2.0, 27, 13, 7];
  const cum = []; let sum = 0; for (const a of area) cum.push(sum += a);
  const S = new Float32Array(N * 4), HH = new Float32Array(N * 4), P0 = new Float32Array(N * 4), V0 = new Float32Array(N * 4), N0 = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) {
    const j = i * 4; for (let k = 0; k < 4; k++) S[j + k] = rnd();
    const r = rnd(), role = r < .47 ? 0 : r < .79 ? 1 : 2; let part = 0;
    if (!role) { const x = rnd() * sum; while (cum[part] < x) part++; }
    HH[j] = part; HH[j + 1] = rnd(); HH[j + 2] = rnd(); HH[j + 3] = role;
    P0[j] = (rnd() - .5) * 9; P0[j + 1] = -2 + rnd() * .2; P0[j + 2] = (rnd() - .5) * 5; N0[j + 1] = 1;
  }
  const buf = (d, u = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, u); return b; };
  const bS = buf(S), bH = buf(HH), bA = [P0, V0, N0].map(d => buf(d, gl.DYNAMIC_COPY)), bB = [P0, V0, N0].map(d => buf(d, gl.DYNAMIC_COPY));
  const oct = new Float32Array([1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1]), bO = buf(oct);
  const oi = new Uint16Array([0, 2, 4, 2, 1, 4, 1, 3, 4, 3, 0, 4, 2, 0, 5, 1, 2, 5, 3, 1, 5, 0, 3, 5]);
  const attr = (pr, k, b, n, div = 0) => { const l = pr.a(k); if (l < 0) return; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 0, 0); if (div) gl.vertexAttribDivisor(l, div); };
  const ibuf = d => { const b = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; };
  const sets = [bA, bB].map(b => {
    const sim = gl.createVertexArray(); gl.bindVertexArray(sim);
    attr(P.sim, 'aP', b[0], 4); attr(P.sim, 'aV', b[1], 4); attr(P.sim, 'aN', b[2], 4); attr(P.sim, 'aS', bS, 4); attr(P.sim, 'aH', bH, 4);
    const draw = gl.createVertexArray(); gl.bindVertexArray(draw);
    attr(P.shard, 'aM', bO, 3); attr(P.shard, 'aP', b[0], 4, 1); attr(P.shard, 'aV', b[1], 4, 1); attr(P.shard, 'aN', b[2], 4, 1); attr(P.shard, 'aS', bS, 4, 1); ibuf(oi);
    gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
    const tf = gl.createTransformFeedback(); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, tf);
    b.forEach((x, i) => gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, i, x)); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
    return { sim, draw, tf };
  });
  let cur = 0;
  // tek parçacıklık görünmez çizim: ekran kartı programı şimdi hazırlasın, şekil ilk kez çıkınca oyun takılmasın
  function run(p, n) { const d = sets[1 - cur]; gl.useProgram(p.p); gl.bindVertexArray(sets[cur].sim); gl.enable(gl.RASTERIZER_DISCARD); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, d.tf); gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, n); gl.endTransformFeedback(); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); gl.disable(gl.RASTERIZER_DISCARD); gl.bindVertexArray(null); }
  const warm = p => { run(p, 1); gl.flush(); };
  if (opt.keep) more(0); else setTimeout(() => more(0), 400);

  // ---- iri parçalar
  function torus(R, r, a, b) { const v = [], n = [], ix = []; for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) { const A = i / a * TAU, B = j / b * TAU, cx = Math.cos(A), sx = Math.sin(A); v.push((R + r * Math.cos(B)) * cx, (R + r * Math.cos(B)) * sx, r * Math.sin(B)); n.push(Math.cos(B) * cx, Math.cos(B) * sx, Math.sin(B)); if (i < a && j < b) { const q = i * (b + 1) + j; ix.push(q, q + b + 1, q + 1, q + 1, q + b + 1, q + b + 2); } } return { v, n, ix }; }
  function box() { const v = [], n = [], ix = []; for (const [ax, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) { const b = v.length / 3, u = (ax + 1) % 3, w = (ax + 2) % 3; for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const o = [0, 0, 0], m = [0, 0, 0]; o[ax] = s; o[u] = p; o[w] = q; m[ax] = s; v.push(...o); n.push(...m); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); } return { v, n, ix }; }
  const debs = [[torus(1, .30, 18, 8), 60, 0], [box(), 78, 1]].map(([g, n, t]) => {
    const I = new Float32Array(n * 4), K = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { const j = i * 4; for (let k = 0; k < 4; k++) I[j + k] = rnd(); const long = rnd() < .4;
      K[j] = (t ? .030 : .046) * (.6 + rnd() * 1.1); K[j + 1] = t ? (long ? .35 : .9) : (rnd() < .5 ? 1 : 1.7); K[j + 2] = t ? (long ? 3.6 : 1) : 1; K[j + 3] = rnd() < .62 ? 1 : 0; }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    attr(P.deb, 'aM', buf(new Float32Array(g.v)), 3); attr(P.deb, 'aMn', buf(new Float32Array(g.n)), 3); attr(P.deb, 'aI', buf(I), 4, 1); attr(P.deb, 'aK', buf(K), 4, 1);
    ibuf(new Uint16Array(g.ix)); gl.bindVertexArray(null); return { vao, c: g.ix.length, n };
  });
  const empty = gl.createVertexArray();

  // ---- çizim hedefleri
  let T = null, W = 1, HT = 1, cssW = 1, cssH = 1, scale = opt.scale, samples = 4;
  const IF = hdr ? gl.RGBA16F : gl.RGBA8, TY = hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
  function tex(w, h) { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, IF, w, h, 0, gl.RGBA, TY, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; }
  function targets() {
    if (T) { for (const k of ['main', 'half', 'dof', 'q1', 'q2', 'e1', 'e2']) { gl.deleteTexture(T[k].t); gl.deleteFramebuffer(T[k].f); } gl.deleteRenderbuffer(T.cr); gl.deleteRenderbuffer(T.dr); gl.deleteFramebuffer(T.ms); }
    const w2 = Math.max(2, W >> 1), h2 = Math.max(2, HT >> 1), w4 = Math.max(2, W >> 2), h4 = Math.max(2, HT >> 2), w8 = Math.max(2, W >> 4), h8 = Math.max(2, HT >> 4);
    T = { main: tex(W, HT), half: tex(w2, h2), dof: tex(w2, h2), q1: tex(w4, h4), q2: tex(w4, h4), e1: tex(w8, h8), e2: tex(w8, h8) };
    T.ms = gl.createFramebuffer(); T.cr = gl.createRenderbuffer(); T.dr = gl.createRenderbuffer();
    let sm = Math.min(samples, gl.getInternalformatParameter(gl.RENDERBUFFER, IF, gl.SAMPLES)[0] || 0);
    for (;;) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms);
      gl.bindRenderbuffer(gl.RENDERBUFFER, T.cr); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, sm, IF, W, HT); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, T.cr);
      gl.bindRenderbuffer(gl.RENDERBUFFER, T.dr); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, sm, gl.DEPTH_COMPONENT24, W, HT); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, T.dr);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE || !sm) break; sm = 0;
    }
    T.sm = sm;
  }
  // ---- kamera
  const cam = { p: [0, 0, 9], f: [0, 0, -1], vp: new Float32Array(16), viewH: 6, viewW: 3, focus: 9, floor: -2 };
  const FOV = 36 * Math.PI / 180;
  function look(ex, ey, ez, tx, ty, tz) {
    let fx = tx - ex, fy = ty - ey, fz = tz - ez, l = Math.hypot(fx, fy, fz); fx /= l; fy /= l; fz /= l;
    let rx = -fz, rz = fx, rl = Math.hypot(rx, rz); rx /= rl; rz /= rl; const ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy;
    const g = 1 / Math.tan(FOV / 2), a = cssW / cssH, n = .3, fr = 40, A = (fr + n) / (n - fr), B = 2 * fr * n / (n - fr), m = cam.vp, gx = g / a;
    const dr = -(rx * ex + rz * ez), du = -(ux * ex + uy * ey + uz * ez), df = fx * ex + fy * ey + fz * ez;
    m[0] = gx * rx; m[4] = 0; m[8] = gx * rz; m[12] = gx * dr; m[1] = g * ux; m[5] = g * uy; m[9] = g * uz; m[13] = g * du;
    m[2] = -A * fx; m[6] = -A * fy; m[10] = -A * fz; m[14] = A * df + B; m[3] = fx; m[7] = fy; m[11] = fz; m[15] = -df;
    cam.p = [ex, ey, ez]; cam.f = [fx, fy, fz];
  }
  function project(x, y, z) { const m = cam.vp, w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w * .5 + .5, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * .5 + .5]; }
  function resize(soft) {
    // boyut değişmediyse hiçbir şey yeniden kurulmaz; çok büyük ekranlarda çizim 4,2 milyon noktayla sınırlıdır
    const cw = Math.max(1, innerWidth), ch = Math.max(1, innerHeight), sc = Math.min(scale, Math.sqrt(4.2e6 / (cw * ch))), nw = Math.max(2, Math.round(cw * sc)), nh = Math.max(2, Math.round(ch * sc)); if (soft && cw === cssW && ch === cssH && nw === W && nh === HT) return false;
    cssW = cw; cssH = ch; W = nw; HT = nh; canvas.width = W; canvas.height = HT;
    const a = cssW / cssH, need = Math.max(a < 1 ? 7.0 : 5.6, 3.7 / Math.max(a, .2) * .95);
    cam.viewH = Math.min(need, 9); cam.viewW = cam.viewH * a; cam.dist = cam.viewH / 2 / Math.tan(FOV / 2); cam.floor = -cam.viewH * (a < 1 ? .33 : .37); targets(); return true;
  }
  const f3 = (l, v) => l && gl.uniform3f(l, v[0], v[1], v[2]), f1 = (l, v) => l && gl.uniform1f(l, v);
  const EJ = new Float32Array(126);
  function sim(s, dt) {
    const w = s.sec[0] + s.sec[1] > 0 ? 3 : s.m4[0] + s.m4[1] + s.m4[2] + s.m4[3] > 0 ? 2 : s.sea > 0 || s.rage > 0 || s.fire > 0 ? 1 : 0, x = w && P.x[w - 1], p = x || P.sim, u = p.u; gl.useProgram(p.p); if (x) { gl.uniform2f(u.uSea, s.sea, s.sw); f1(u.uFire, s.fire); f1(u.uRg, s.rage); gl.uniform4fv(u.uM, s.m4); gl.uniform2fv(u.uSec, s.sec); }
    gl.uniform3fv(u.J, s.J || EJ); gl.uniform3fv(u.Q, s.Q || EJ); gl.uniform3fv(u.uE, s.E); gl.uniform3fv(u.uEq, s.Eq); f3(u.uC2, s.C2); f3(u.uC2q, s.C2q); f3(u.uPp, s.pp); f3(u.uGust, s.gust); f3(u.uKc, s.kc); f1(u.uTwo, s.two); f1(u.uForm2, s.form2); f1(u.uHeat2, s.heat2); f1(u.uPw, s.pw); f1(u.uTor, s.tor); f1(u.uIce, s.ice); f1(u.uPop, s.pop); f3(u.uBp, s.bp); f3(u.uBq, s.bq); gl.uniform4fv(u.uHit, s.hit); gl.uniform4fv(u.uJT, s.jt); gl.uniform4fv(u.uJD, s.jd); f1(u.uTf, s.tf); f1(u.uBall, s.ball); f3(u.uPr, s.pr); f3(u.uFc, s.fc); f1(u.uGal, s.gal); f1(u.uInf, s.inf); f1(u.uMor, s.mor); f1(u.uBr, s.br); f1(u.uRel, s.rel); f1(u.uMa, s.ma); f1(u.uWarp, s.warp); f1(u.uDrift, s.drift); f1(u.uDna, s.dna); f1(u.uJoin, s.join); f1(u.uJp, s.jp); f1(u.uCz, cam.dist); f1(u.uHot, s.hot); f3(u.uPn, s.pn); gl.uniform3fv(u.uFa, s.fa); gl.uniform3fv(u.uFb, s.fb); gl.uniform1i(u.uFn, s.fn); f3(u.uC, s.C); f3(u.uCq, s.Cq); f3(u.uAx, s.axis); gl.uniform3fv(u.uTrail, s.trail);
    f1(u.uS, s.S); f1(u.uT, s.t); f1(u.uDt, dt); f1(u.uForm, s.form); f1(u.uHeat, s.heat); f1(u.uKick, s.kick); f1(u.uHold, s.hold); f1(u.uField, s.field); f1(u.uTrailW, s.trailW); f1(u.uFloor, cam.floor); f1(u.uSpin, s.spin); f1(u.uSpeed, s.speed); f1(u.uTight, s.tight); f1(u.uWide, Math.max(cam.viewW, 4));
    run(p, drawN); cur = 1 - cur;
  }
  function pass(pr, dst, texs, set) { gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null); gl.viewport(0, 0, dst ? dst.w : W, dst ? dst.h : HT); gl.useProgram(pr.p);
    texs.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t.t); }); set && set(pr.u); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  function render(s) {
    const k = s.shake || 0, sx = Math.sin(s.t * 71) * k, sy = Math.cos(s.t * 83) * k, dr = Math.sin(s.t * .17) * .22;
    const lx = s.C[0] + (s.C2[0] - s.C[0]) * s.two * .5; look(dr + lx * .10 + sx, .62 + s.C[1] * .05 + sy, cam.dist, lx * .06 + sx, -.02 + sy, 0);
    cam.focus = Math.max(3, cam.dist - s.C[2]);
    const mt = s.two * .5, gx = s.C[0] + (s.C2[0] - s.C[0]) * mt, gy = s.C[1] + (s.C2[1] - s.C[1]) * mt, g = project(gx + .25 * (1 - s.two), gy + .15, -1), hor = project(0, cam.floor, -5)[1];
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms); gl.viewport(0, 0, W, HT); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.bindVertexArray(empty); gl.useProgram(P.bg.p); let u = P.bg.u; gl.depthMask(false);
    gl.uniform2f(u.uGl, g[0], g[1]); f1(u.uAsp, cssW / cssH); f1(u.uT, s.t); f1(u.uHeatG, s.warm); f1(u.uFlash, s.flash); gl.uniform2f(u.uRg, s.rage, .5 + .5 * Math.sin(s.rph)); f1(u.uHor, hor); f1(u.uFormG, s.form); f1(u.uIceG, s.ice * (1 - s.warm)); f1(u.uDeep, Math.max(s.warp, s.drift * .55)); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true);
    const td = 1 - .42 * Math.sin(Math.PI * Math.min(1, s.warm)), tint = [(.13 + s.warm * .12) * td, (.128 - s.warm * .07) * td, (.155 - s.warm * .125) * td].map((v, i) => v + ([.035, .085, .125][i] - v) * s.ice * (1 - s.warm)).map(v => v * (1 - .8 * Math.max(s.warp, s.drift * .55)));
    const common = u => { gl.uniformMatrix4fv(u.uVP, false, cam.vp); f3(u.uCam, cam.p); f3(u.uFwd, cam.f); f3(u.uTint, tint); f1(u.uHeatG, s.warm); f1(u.uFocus, cam.focus); f1(u.uFloor, cam.floor); };
    gl.useProgram(P.shard.p); common(P.shard.u); f1(P.shard.u.uIceV, s.ice); f1(P.shard.u.uPl, s.ball); f1(P.shard.u.uRg, s.rage); f1(P.shard.u.uWv, s.warp); f1(P.shard.u.uSize, opt.size * Math.sqrt(N / drawN)); gl.bindVertexArray(sets[cur].draw); gl.drawElementsInstanced(gl.TRIANGLES, 24, gl.UNSIGNED_SHORT, 0, drawN);
    gl.useProgram(P.deb.p); u = P.deb.u; common(u); f3(u.uC, s.C); f1(u.uT, s.t); f1(u.uPush, s.push); f1(u.uWarp, s.warp); f1(u.uCz, cam.dist); f1(u.uForm, s.form); f1(u.uWide, Math.max(cam.viewW, 4)); f1(u.uSpin, s.spin);
    for (const d of debs) { gl.bindVertexArray(d.vao); gl.drawElementsInstanced(gl.TRIANGLES, d.c, gl.UNSIGNED_SHORT, 0, d.n); }

    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.main.f); gl.blitFramebuffer(0, 0, W, HT, 0, 0, W, HT, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.ms); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.DEPTH_ATTACHMENT, gl.COLOR_ATTACHMENT0]);
    gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(empty);
    pass(P.down, T.half, [T.main], u => gl.uniform2f(u.px, 1 / W, 1 / HT));
    pass(P.dof, T.dof, [T.half], u => { gl.uniform2f(u.px, 1 / T.half.w, 1 / T.half.h); f1(u.uR, T.half.h * .020); });
    pass(P.bright, T.q1, [T.half]);
    pass(P.post, T.half, [T.dof], u => { gl.uniform2f(u.px, 1 / T.half.w, 1 / T.half.h); f1(u.uR, T.half.h * .020); });
    pass(P.blur, T.q2, [T.q1], u => gl.uniform2f(u.d, 1 / T.q1.w, 0)); pass(P.blur, T.q1, [T.q2], u => gl.uniform2f(u.d, 0, 1 / T.q1.h));
    pass(P.down, T.e1, [T.q1], u => gl.uniform2f(u.px, 1 / T.q1.w, 1 / T.q1.h));
    pass(P.blur, T.e2, [T.e1], u => gl.uniform2f(u.d, 1.2 / T.e1.w, 0)); pass(P.blur, T.e1, [T.e2], u => gl.uniform2f(u.d, 0, 1.2 / T.e1.h));
    pass(P.out, null, [T.main, T.half, T.q1, T.e1], u => { ['a', 'b', 'c1', 'c2'].forEach((k, i) => gl.uniform1i(u[k], i)); f1(u.uT, s.t); f1(u.uAsp, cssW / cssH); f1(u.uAb, s.ab); });
  }
  resize();
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  return { gl, cam, sim, render, resize, project, get scale() { return scale; }, setScale(v) { scale = v; resize(); }, get count() { return drawN; }, setCount(n) { drawN = Math.min(N, Math.round(n)); }, max: N,
    info: () => `${W}×${HT} · ${hdr ? '16F' : '8bit'} · ms${T.sm} · ${dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : ''}`,
    err: () => gl.getError(), read() { gl.bindBuffer(gl.ARRAY_BUFFER, [bA, bB][cur][0]); const o = new Float32Array(drawN * 4); gl.getBufferSubData(gl.ARRAY_BUFFER, 0, o); gl.bindBuffer(gl.ARRAY_BUFFER, null); return o; } };
}
