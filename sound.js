// Ses: hepsi burada üretilir, dosya yok. Her şeklin kendi sesi vardır; şekil belirdikçe açılır, gidince söner.
// Kural: hepsi aynı makamda (re hicaz), yumuşak başlar, tiz ve cızırtı içermez. Elin hızına bağlı ses yoktur.
// n: [frekans, güç] · w: dalga · lp: üst sınır · br: nefes hızı · air: [merkez, güç] rüzgâr · ev: [notalar, aralık sn, güç, süre] seyrek notalar
// dp: nefes derinliği · cue: [çalgı, notalar, aralık, güç, süre] hareket belirdiğinde bir kez çalan imza · ev'in altıncısı çalgı
const V = {
  open:  { n: [[146.8, .5], [220, .30], [293.7, .12]], w: 'sine', lp: 800, br: .16, g: .075, ev: [[220, 293.7], 4.2, .040, 4.2, 0, 'bowl'], cue: ['bowl', [220], 0, .085, 4.5] },
  point: { n: [[440, .30], [441.6, .22], [880, .03]], w: 'sine', lp: 1300, br: .9, dp: .22, g: .070, air: [900, .55], cue: ['flute', [440, 587.3], .16, .050, 1.4] },
  two:   { n: [[146.8, .4], [220, .12]], w: 'sine', lp: 700, br: .22, g: .040, ev: [[293.7, 440, 587.3, 440, 370, 440, 293.7, 220], .38, .060, 1.1, 1, 'pluck'], cue: ['pluck', [293.7, 587.3], .12, .080, 1.4] },
  three: { n: [[73.4, .25]], w: 'triangle', lp: 1100, br: .95, dp: .22, g: .130, air: [430, 2.4], cue: ['whoosh', [160, 760], 0, .13, 1.5] },
  four:  { n: [[146.8, .30], [185, .26], [220, .26], [221.4, .22], [293.7, .20], [295.2, .16]], w: 'triangle', lp: 900, br: .10, g: .070, ev: [[587.3, 740, 880, 1174.7], 1.1, .018, 2.6, 0, 'bell'], cue: ['bell', [293.7, 370, 440, 587.3, 740], .09, .040, 2.4] },
  horns: { n: [[110, .5], [112.6, .46], [220, .22], [225.2, .20]], w: 'triangle', lp: 560, br: 1.3, dp: .34, g: .095, cue: ['gong', [146.8], 0, .11, 2.2] },
  pinch: { n: [[293.7, .40], [296.4, .30], [440, .16]], w: 'sine', lp: 1200, br: 4.6, dp: .55, g: .060, cue: ['glass', [440, 587.3, 880], .07, .045, .9] },
  thumb: { n: [[73.4, .5], [110, .46], [164.8, .30], [220, .34]], w: 'triangle', lp: 560, br: .09, g: .115, air: [240, 1.0], cue: ['whoosh', [120, 1100], 0, .11, 2.6] },
  shaka: { n: [[73.4, .20], [110, .14]], w: 'sine', lp: 1500, br: .17, dp: .62, g: .115, air: [380, 2.6], ev: [[293.7, 440, 370], 5.5, .030, 3.0, 0, 'flute'], cue: ['whoosh', [900, 170], 0, .15, 2.6] },
  ball:  { n: [[110, .40], [146.8, .40], [220, .20]], w: 'sine', lp: 700, br: .20, g: .085, ev: [[146.8, 220], 3.4, .055, 3.6, 0, 'gong'], cue: ['gong', [146.8, 220], .22, .10, 3.6] },
  ice:   { n: [[587.3, .10], [440, .12]], w: 'sine', lp: 1300, br: .26, g: .070, ev: [[880, 1174.7, 1480, 1108.7], .55, .020, 1.1, 0, 'glass'], cue: ['glass', [1174.7, 880, 740, 587.3], .08, .036, 1.4] },
  dna:   { n: [[146.8, .42], [220, .30]], w: 'triangle', lp: 800, br: .30, g: .060, ev: [[146.8, 220, 293.7, 370, 293.7, 220], .50, .065, 1.3, 1, 'pluck'], cue: ['flute', [146.8, 293.7], .2, .060, 1.8] },
  rings: { n: [[110, .34], [146.8, .34], [220, .34], [293.7, .26], [440, .14]], w: 'triangle', lp: 1050, br: .18, g: .115, cue: ['bell', [293.7, 440, 587.3], .12, .050, 3] },
  drift: { n: [[146.8, .34], [220, .26], [293.7, .10]], w: 'sine', lp: 600, br: .09, g: .050 }
};
export function createSound() {
  let c = null, out, wet, nb, rum, rumG, rumF, hum, humF, humG, lfoG, tickN = 0, voices = {}, on = true, nextN = 0, idx = 3, nn = 0;
  const HIC = [0, 1, 4, 5, 7, 8, 10, 12, 13, 16, 17, 19];
  function build(x) {
    c = x; const lim = c.createDynamicsCompressor(); lim.threshold.value = -12; lim.ratio.value = 12; lim.attack.value = .003; lim.release.value = .2; lim.connect(c.destination);
    out = c.createGain(); out.gain.value = on ? .8 : 0; const soft = c.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 5200; soft.Q.value = .5; out.connect(soft); soft.connect(lim);
    nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ir = c.createBuffer(2, c.sampleRate * 3.2, c.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); let l = 0; for (let i = 0; i < q.length; i++) { const t = i / q.length; l += ((Math.random() * 2 - 1) - l) * (.5 - .42 * t); q[i] = l * Math.pow(1 - t, 2.6); } }
    const cv = c.createConvolver(); cv.buffer = ir; wet = c.createGain(); wet.gain.value = .55; wet.connect(cv); cv.connect(out);
    rum = noise(true); rumF = c.createBiquadFilter(); rumF.type = 'lowpass'; rumF.frequency.value = 60; rumF.Q.value = 3; rumG = c.createGain(); rumG.gain.value = 0; rum.connect(rumF); rumF.connect(rumG); rum.start();
    // uğultu: telefon hoparlörü 150 Hz altını çalamaz, o yüzden gövdesi üst seslerle kuruluyor
    humF = c.createBiquadFilter(); humF.type = 'lowpass'; humF.Q.value = 1.1; humF.frequency.value = 200; humG = c.createGain(); humG.gain.value = 0; const tr = c.createGain(); tr.gain.value = .8; const lf = c.createOscillator(); lf.frequency.value = 3.2; lfoG = c.createGain(); lfoG.gain.value = .15; lf.connect(lfoG); lfoG.connect(tr.gain); lf.start();
    hum = [1, 1.007, 1.5, 2.01].map((m, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = 73.4 * m; g.gain.value = [.5, .5, .35, .3][i]; o.connect(g); g.connect(humF); o.start(); return [o, m]; }); humF.connect(tr); tr.connect(humG);
    // şekillerin sesleri: sessizce hazır bekler, yalnız güçleri değişir
    voices = {}; for (const k in V) { const v = V[k], G = c.createGain(), f = c.createBiquadFilter(), b = c.createGain(), l = c.createOscillator(), lg = c.createGain(); G.gain.value = 0; f.type = 'lowpass'; f.frequency.value = v.lp; f.Q.value = .4; b.gain.value = 1 - (v.dp || .18); l.frequency.value = v.br; lg.gain.value = v.dp || .18; l.connect(lg); lg.connect(b.gain); l.start();
      for (const [hz, a] of v.n) { const o = c.createOscillator(), g = c.createGain(); o.type = v.w; o.frequency.value = hz; g.gain.value = a; o.connect(g); g.connect(f); o.start(); }
      if (v.air) { const n = noise(true), nf = c.createBiquadFilter(), ng = c.createGain(), nl = c.createGain(); nf.type = 'bandpass'; nf.Q.value = .9; nf.frequency.value = v.air[0]; nl.gain.value = v.air[0] * .3; l.connect(nl); nl.connect(nf.frequency); ng.gain.value = v.air[1]; n.connect(nf); nf.connect(ng); ng.connect(f); n.start(); }
      f.connect(b); b.connect(G); voices[k] = { G, v, x: 0, last: 0, at: 0, i: 0, on: false, off: 0, arm: true, ct: 0 }; }
  }
  // duyulmayan ses hatta bağlı durmaz: tarayıcı onu hiç hesaplamaz, telefon boşuna ısınmaz
  const plug = (o, on, ...g) => { if (o.on === on) return; o.on = on; for (const x of g) if (on) { x.connect(out); if (x !== rumG) x.connect(wet); } else x.disconnect(); }, fst = { on: false, off: 0 };
  // yumuşak çan: şekillerin seyrek notaları
  function chime(f, a, d, t) { const o = c.createOscillator(), o2 = c.createOscillator(), g = env(a, .03, d, t), g2 = c.createGain(); o.frequency.value = f; o2.frequency.value = f * 2; g2.gain.value = .12; o.connect(g); o2.connect(g2); g2.connect(g); g.connect(wet); g.connect(out); o.start(t); o2.start(t); o.stop(t + d + .2); o2.stop(t + d + .2); }
  // çalgılar: her hareketin rengi ayrı
  const part = (f, a, at, d, t, w = 'sine') => { const o = c.createOscillator(), g = env(a, at, d, t); o.type = w; o.frequency.value = f; o.connect(g); g.connect(out); g.connect(wet); o.start(t); o.stop(t + at + d + .1); };
  const I = { bell: chime,
    bowl(f, a, d, t) { part(f, a, .05, d, t); part(f * 1.004, a * .6, .05, d, t); part(f * 2.71, a * .22, .02, d * .5, t); part(f * 5.1, a * .05, .01, d * .2, t); },
    gong(f, a, d, t) { part(f, a, .03, d, t); part(f * 1.51, a * .5, .04, d * .7, t); part(f * 2.01, a * .35, .05, d * .55, t); part(f * 2.74, a * .14, .06, d * .4, t); },
    glass(f, a, d, t) { part(f, a, .008, d, t); part(f * 2.02, a * .18, .006, d * .45, t); },
    pluck(f, a, d, t) { part(f, a, .008, d, t, 'triangle'); part(f * 2, a * .30, .006, d * .4, t); part(f * 3, a * .10, .005, d * .2, t); },
    flute(f, a, d, t) { part(f, a, .16, d, t); part(f * 2, a * .16, .2, d * .7, t); air(f * 2, f * 2, a * .5, .12, d * .6, t); },
    whoosh(f, a, d, t, f2) { air(f, f2, a, d * .35, d * .65, t); } };
  function air(f, f2, a, at, d, t) { const n = noise(), b = c.createBiquadFilter(), g = env(a, at, d, t); b.type = 'bandpass'; b.Q.value = .8; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + at + d); n.connect(b); b.connect(g); g.connect(out); g.connect(wet); n.start(t); n.stop(t + at + d + .1); }
  function cue([k, N, gap, a, d], t) { if (k === 'whoosh') I.whoosh(N[0], a, d, t, N[1]); else N.forEach((f, i) => I[k](f, a, d, t + i * gap)); }
  function noise(loop) { const s = c.createBufferSource(); s.buffer = nb; s.loop = !!loop; return s; }
  function env(a, at, d, t) { const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(a, t + at); g.gain.exponentialRampToValueAtTime(.0001, t + at + d); return g; }
  function ney(f, a, dur, t) {
    const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(a, t + .45); g.gain.setTargetAtTime(.0001, t + dur * .55, dur * .25); g.connect(out); g.connect(wet);
    const o = c.createOscillator(), o2 = c.createOscillator(), g2 = c.createGain(), l = c.createOscillator(), lg = c.createGain(); o.frequency.value = o2.frequency.value = f; o2.type = 'triangle'; g2.gain.value = .2; l.frequency.value = 4.8; lg.gain.value = f * .004;
    l.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency); o.connect(g); o2.connect(g2); g2.connect(g); const n = noise(), nf = c.createBiquadFilter(), ng = c.createGain(); nf.type = 'bandpass'; nf.frequency.value = f * 2.5; ng.gain.value = .06; n.connect(nf); nf.connect(ng); ng.connect(g);
    for (const x of [o, o2, l, n]) { x.start(t); x.stop(t + dur + 2); }
  }
  // ses kesikken (arama, kilit ekranı) sesler birikip sonra hep birden çalmasın
  let tst = false, offT = 0; const ok = () => c && (tst || c.state === 'running');
  return {
    start() { if (c) { if (on) c.resume(); return; } try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} const A = window.AudioContext || window.webkitAudioContext; if (!A) return; build(new A()); if (on) c.resume(); nextN = c.currentTime + 2; },
    test(x, still) { tst = true; build(x); if (still) nextN = 1e9; }, wake() { if (c && on && c.state !== 'running') c.resume(); }, get state() { return c ? c.state : 'yok'; }, get on() { return on; },
    toggle() { on = !on; if (c) { if (on) c.resume(); out.gain.setTargetAtTime(on ? .8 : 0, c.currentTime, .08); clearTimeout(offT); if (!on) offT = setTimeout(() => { if (!on) c.suspend(); }, 700); } return on; },
    suspend(h) { if (c) h || !on ? c.suspend() : c.resume(); },
    tick(heat, mix = {}) { if (!ok()) return; const t = c.currentTime;
      if (heat > .004) { fst.off = t + 1.5; plug(fst, true, rumG, humG); } else if (fst.on && t > fst.off) plug(fst, false, rumG, humG);
      if (tickN++ % 3 === 0 && fst.on) { rumG.gain.setTargetAtTime(heat * heat * .42, t, .08); rumF.frequency.setTargetAtTime(80 + heat * 380, t, .1); humG.gain.setTargetAtTime(Math.pow(heat, 1.25) * .20, t, .06); humF.frequency.setTargetAtTime(220 + heat * heat * 900, t, .08); lfoG.gain.setTargetAtTime(.06 + heat * .12, t, .1); for (const [o, m] of hum) o.frequency.setTargetAtTime(73.4 * m * (1 + heat * .5), t, .06); }
      let busy = heat > .2; for (const k in voices) { const s = voices[k], x = Math.max(0, Math.min(1, mix[k] || 0)) * (1 - heat * .8); s.x = x; if (x > .004) { s.off = t + 2.5; plug(s, true, s.G); } else if (s.on && t > s.off) plug(s, false, s.G); if (Math.abs(x - s.last) > .015 || (x === 0 && s.last !== 0)) { s.G.gain.setTargetAtTime(x * x * s.v.g, t, x > s.last ? .35 : .25); s.last = x; }
        if (x < .15) s.arm = true; else if (x > .4 && s.arm && s.v.cue) { s.arm = false; if (t > s.ct) { cue(s.v.cue, t + .02); s.ct = t + 2.5; s.at = Math.max(s.at, t + 1.2); } } if (x > .3) busy = true;
        const ev = s.v.ev; if (ev) { if (x < .6) s.at = Math.max(s.at, t + .35); else if (t > s.at) { const N = ev[0]; I[ev[5]](N[ev[4] ? s.i++ % N.length : Math.random() * N.length | 0], ev[2] * (.75 + Math.random() * .25), ev[3], t + .02); s.at = t + ev[1] * (ev[4] ? 1 : .7 + Math.random() * .8); } } }
      if (busy) nextN = Math.max(nextN, t + 2.5); // bir hareketin sesi varken arka ezgi susar
      if (t > nextN) { idx = Math.max(0, Math.min(11, idx + [-2, -1, -1, 1, 1, 2, 3, -3][Math.random() * 8 | 0])); const d = 2.4 + Math.random() * 2; ney(146.83 * 2 ** (HIC[idx] / 12), .042, d, t + .02); if (nn++ % 4 === 0) { ney(73.4, .06, 8, t); ney(110, .035, 8, t); } nextN = t + d + 1.6 + Math.random() * 3; } },
    boom(k = 1) { if (!ok()) return; const t = c.currentTime + .005; humG.gain.cancelScheduledValues(t); humG.gain.setTargetAtTime(0, t, .012);
      const o = c.createOscillator(), g = env(.95 * k, .010, 1.3, t); o.frequency.setValueAtTime(96, t); o.frequency.exponentialRampToValueAtTime(34, t + .45); o.connect(g); g.connect(out); o.start(t); o.stop(t + 1.5);
      // gövde ve ardından açılan nefes: yalnız filtrelenmiş rüzgâr, kayan nota yok
      const lp = (f, f2, a, at, d, r) => { const n = noise(), q = c.createBiquadFilter(), h = env(a * k, at, d, t); q.type = 'lowpass'; q.Q.value = .3; q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(f2, t + at + d * .8); n.connect(q); q.connect(h); h.connect(out); if (r) h.connect(wet); n.start(t, r ? .4 : 0); n.stop(t + at + d + .1); };
      lp(900, 130, 1.9, .008, .9, 0); air(520, 210, 2.2 * k, .010, 1.0, t); lp(1500, 160, .30, .06, 2.4, 1);
      // toz dağılırken alttan gelen yumuşak, sıcak bir akor
      for (const [f, a] of [[146.8, .050], [220, .038], [293.7, .024], [440, .008]]) part(f, a * k, 1.1, 3.2, t + .35); },
    // el tam alev aldı: artık açınca patlar
    ignite() { if (!ok()) return; const t = c.currentTime + .01; air(220, 620, .16, .12, .9, t); part(146.8, .10, .06, 1.1, t); part(220, .07, .08, 1.0, t); },
    rise() { if (!ok()) return; air(170, 420, .035, .6, .9, c.currentTime); },
    // parmak başına bir nota: tek tek açınca küçük bir ezgi çıkar
    pluck(i) { if (!ok()) return; const t = c.currentTime, f = 293.66 * 2 ** ([0, 1, 4, 5, 7][i] / 12), o = c.createOscillator(), o2 = c.createOscillator(), g = env(.10, .014, .8, t), g2 = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f, t + .035); o2.frequency.value = f * 2; g2.gain.value = .3; o.connect(g); o2.connect(g2); g2.connect(g); g.connect(out); g.connect(wet); for (const x of [o, o2]) { x.start(t); x.stop(t + 1); } },
    pop() { if (!ok()) return; const t = c.currentTime, o = c.createOscillator(), g = env(.20, .02, .45, t); o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(520, t + .09); o.connect(g); g.connect(out); g.connect(wet); o.start(t); o.stop(t + .5); },
    // üç yumuşak çan: şekil tamamlandığında
    bell() { if (!ok()) return; const t = c.currentTime; [293.7, 440, 587.3].forEach((f, i) => chime(f, .045, 2.2, t + i * .11)); }
  };
}
