// Ses: hepsi burada üretilir, dosya yok. El hareketinde ses çıkmaz; yalnızca ısınma, patlama, şimşek ve fondaki müzik.
export function createSound() {
  let c = null, out, wet, nb, rum, rumG, rumF, on = true, nextN = 0, idx = 3, nn = 0;
  const HIC = [0, 1, 4, 5, 7, 8, 10, 12, 13, 16, 17, 19];
  function build(x) {
    c = x; const lim = c.createDynamicsCompressor(); lim.threshold.value = -12; lim.ratio.value = 12; lim.attack.value = .003; lim.release.value = .2; lim.connect(c.destination);
    out = c.createGain(); out.gain.value = on ? .8 : 0; out.connect(lim);
    nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ir = c.createBuffer(2, c.sampleRate * 3.2, c.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); let l = 0; for (let i = 0; i < q.length; i++) { const t = i / q.length; l += ((Math.random() * 2 - 1) - l) * (.5 - .42 * t); q[i] = l * Math.pow(1 - t, 2.6); } }
    const cv = c.createConvolver(); cv.buffer = ir; wet = c.createGain(); wet.gain.value = .55; wet.connect(cv); cv.connect(out);
    rum = noise(true); rumF = c.createBiquadFilter(); rumF.type = 'lowpass'; rumF.frequency.value = 60; rumF.Q.value = 3; rumG = c.createGain(); rumG.gain.value = 0; rum.connect(rumF); rumF.connect(rumG); rumG.connect(out); rum.start();
  }
  function noise(loop) { const s = c.createBufferSource(); s.buffer = nb; s.loop = !!loop; return s; }
  function env(a, at, d, t) { const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(a, t + at); g.gain.exponentialRampToValueAtTime(.0001, t + at + d); return g; }
  function ney(f, a, dur, t) {
    const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(a, t + .45); g.gain.setTargetAtTime(.0001, t + dur * .55, dur * .25); g.connect(out); g.connect(wet);
    const o = c.createOscillator(), o2 = c.createOscillator(), g2 = c.createGain(), l = c.createOscillator(), lg = c.createGain(); o.frequency.value = o2.frequency.value = f; o2.type = 'triangle'; g2.gain.value = .2; l.frequency.value = 4.8; lg.gain.value = f * .004;
    l.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency); o.connect(g); o2.connect(g2); g2.connect(g); const n = noise(), nf = c.createBiquadFilter(), ng = c.createGain(); nf.type = 'bandpass'; nf.frequency.value = f * 2.5; ng.gain.value = .06; n.connect(nf); nf.connect(ng); ng.connect(g);
    for (const x of [o, o2, l, n]) { x.start(t); x.stop(t + dur + 2); }
  }
  return {
    start() { if (c) { c.resume(); return; } try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} const A = window.AudioContext || window.webkitAudioContext; if (!A) return; build(new A()); c.resume(); nextN = c.currentTime + 2; },
    test(x) { build(x); }, get state() { return c ? c.state : 'yok'; }, get on() { return on; },
    toggle() { on = !on; if (c) out.gain.setTargetAtTime(on ? .8 : 0, c.currentTime, .08); return on; },
    suspend(h) { if (c) h ? c.suspend() : c.resume(); },
    tick(heat) { if (!c) return; const t = c.currentTime; rumG.gain.setTargetAtTime(heat * heat * .55, t, .08); rumF.frequency.setTargetAtTime(55 + heat * 190, t, .1);
      if (t > nextN) { idx = Math.max(0, Math.min(11, idx + [-2, -1, -1, 1, 1, 2, 3, -3][Math.random() * 8 | 0])); const d = 2.4 + Math.random() * 2; ney(146.83 * 2 ** (HIC[idx] / 12), .05, d, t + .02); if (nn++ % 4 === 0) { ney(73.4, .06, 8, t); ney(110, .035, 8, t); } nextN = t + d + 1.2 + Math.random() * 3; } },
    boom(k = 1) { if (!c) return; const t = c.currentTime + .005, o = c.createOscillator(), g = env(.85 * k, .006, 1.5, t); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(30, t + .7); o.connect(g); g.connect(out); o.start(t); o.stop(t + 1.8);
      const n = noise(), f = c.createBiquadFilter(), h = env(.42 * k, .01, 1.9, t); f.type = 'lowpass'; f.frequency.setValueAtTime(5200, t); f.frequency.exponentialRampToValueAtTime(140, t + 1.7); n.connect(f); f.connect(h); h.connect(out); h.connect(wet); n.start(t); n.stop(t + 2.1);
      for (let i = 0; i < 9; i++) { const q = c.createOscillator(), e = env(.022 * k, .02, .9, t + .35 + i * .09); q.frequency.value = 880 * 2 ** (HIC[i % 7] / 12) * (i % 2 + 1); q.connect(e); e.connect(wet); q.start(t + .3 + i * .09); q.stop(t + 1.6 + i * .09); } },
    rise() { if (!c) return; const t = c.currentTime, n = noise(), f = c.createBiquadFilter(), g = env(.07, .7, 1.1, t); f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(180, t); f.frequency.exponentialRampToValueAtTime(900, t + 1.4); n.connect(f); f.connect(g); g.connect(wet); n.start(t); n.stop(t + 2); },
    zap() { if (!c) return; const t = c.currentTime, n = noise(), f = c.createBiquadFilter(), g = env(.05, .002, .07 + Math.random() * .07, t); f.type = 'bandpass'; f.frequency.value = 1800 + Math.random() * 2200; f.Q.value = 1.5; n.connect(f); f.connect(g); g.connect(out); n.start(t, Math.random()); n.stop(t + .25); }
  };
}
