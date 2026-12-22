// Ses: hepsi burada üretilir, dosya yok. El hareketinde ses çıkmaz; yalnızca ısınma, patlama, şimşek ve fondaki müzik.
export function createSound() {
  let c = null, out, wet, nb, rum, rumG, rumF, hum, humF, humG, pad, padG, wnd, wndG, wndF, lfoG, fire, fireG, on = true, nextN = 0, idx = 3, nn = 0;
  const HIC = [0, 1, 4, 5, 7, 8, 10, 12, 13, 16, 17, 19];
  function build(x) {
    c = x; const lim = c.createDynamicsCompressor(); lim.threshold.value = -12; lim.ratio.value = 12; lim.attack.value = .003; lim.release.value = .2; lim.connect(c.destination);
    out = c.createGain(); out.gain.value = on ? .8 : 0; out.connect(lim);
    nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ir = c.createBuffer(2, c.sampleRate * 3.2, c.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); let l = 0; for (let i = 0; i < q.length; i++) { const t = i / q.length; l += ((Math.random() * 2 - 1) - l) * (.5 - .42 * t); q[i] = l * Math.pow(1 - t, 2.6); } }
    const cv = c.createConvolver(); cv.buffer = ir; wet = c.createGain(); wet.gain.value = .55; wet.connect(cv); cv.connect(out);
    rum = noise(true); rumF = c.createBiquadFilter(); rumF.type = 'lowpass'; rumF.frequency.value = 60; rumF.Q.value = 3; rumG = c.createGain(); rumG.gain.value = 0; rum.connect(rumF); rumF.connect(rumG); rumG.connect(out); rum.start();
    // uğultu: telefon hoparlörü 150 Hz altını çalamaz, o yüzden gövdesi üst seslerle kuruluyor
    humF = c.createBiquadFilter(); humF.type = 'lowpass'; humF.Q.value = 5; humF.frequency.value = 200; humG = c.createGain(); humG.gain.value = 0; const tr = c.createGain(); tr.gain.value = .8; const lf = c.createOscillator(); lf.frequency.value = 7; lfoG = c.createGain(); lfoG.gain.value = .15; lf.connect(lfoG); lfoG.connect(tr.gain); lf.start();
    hum = [1, 1.007, 1.5, 2.01].map((m, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = i < 2 ? 'sawtooth' : 'triangle'; o.frequency.value = 73.4 * m; g.gain.value = [.5, .5, .35, .3][i]; o.connect(g); g.connect(humF); o.start(); return [o, m]; }); humF.connect(tr); tr.connect(humG); humG.connect(out); humG.connect(wet);
    // köprü: iki el arasında duran yumuşak akor (el hareketiyle değişmez)
    padG = c.createGain(); padG.gain.value = 0; for (const [f, g] of [[146.8, .5], [220.6, .4], [293.1, .3], [440.9, .14], [587.9, .07]]) { const o = c.createOscillator(), k = c.createGain(), l = c.createOscillator(), lg = c.createGain(); o.type = 'triangle'; o.frequency.value = f; k.gain.value = g; l.frequency.value = .2 + Math.random() * .5; lg.gain.value = g * .5; l.connect(lg); lg.connect(k.gain); o.connect(k); k.connect(padG); o.start(); l.start(); } padG.connect(wet); padG.connect(out);
    wnd = noise(true); wndF = c.createBiquadFilter(); wndF.type = 'bandpass'; wndF.Q.value = 1.4; wndF.frequency.value = 420; wndG = c.createGain(); wndG.gain.value = 0; const wl = c.createOscillator(), wlg = c.createGain(); wl.frequency.value = .37; wlg.gain.value = 170; wl.connect(wlg); wlg.connect(wndF.frequency); wl.start(); wnd.connect(wndF); wndF.connect(wndG); wndG.connect(out); wndG.connect(wet); wnd.start();
    // alev: çıtırtılı, sıcak bir hışırtı
    const fb = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), fd = fb.getChannelData(0); let a = 0, z = 0; for (let i = 0; i < fd.length; i++) { if (Math.random() < .0009) a = .5 + Math.random(); a *= .9965; z += ((Math.random() * 2 - 1) - z) * .22; fd[i] = z * (.35 + a * 1.3); }
    fire = c.createBufferSource(); fire.buffer = fb; fire.loop = true; fireG = c.createGain(); fireG.gain.value = 0; fire.connect(fireG); fireG.connect(out); fire.start();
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
    tick(heat, two = 0, tor = 0, ball = 0) { if (!c) return; const t = c.currentTime; rumG.gain.setTargetAtTime(heat * heat * .55, t, .08); rumF.frequency.setTargetAtTime(55 + heat * 190, t, .1);
      humG.gain.setTargetAtTime(Math.pow(heat, 1.25) * .17, t, .05); humF.frequency.setTargetAtTime(220 + heat * heat * 1900, t, .06); lfoG.gain.setTargetAtTime(.10 + heat * .22, t, .1); for (const [o, m] of hum) o.frequency.setTargetAtTime(73.4 * m * (1 + heat * 1.15), t, .06);
      padG.gain.setTargetAtTime(two * .075, t, .5); wndG.gain.setTargetAtTime(tor * .16, t, .35); fireG.gain.setTargetAtTime(ball * .30, t, .12);
      if (t > nextN) { idx = Math.max(0, Math.min(11, idx + [-2, -1, -1, 1, 1, 2, 3, -3][Math.random() * 8 | 0])); const d = 2.4 + Math.random() * 2; ney(146.83 * 2 ** (HIC[idx] / 12), .05, d, t + .02); if (nn++ % 4 === 0) { ney(73.4, .06, 8, t); ney(110, .035, 8, t); } nextN = t + d + 1.2 + Math.random() * 3; } },
    boom(k = 1) { if (!c) return; const t = c.currentTime + .005; humG.gain.cancelScheduledValues(t); humG.gain.setTargetAtTime(0, t, .012);
      const o = c.createOscillator(), g = env(.95 * k, .005, 1.9, t); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(29, t + .8); o.connect(g); g.connect(out); o.start(t); o.stop(t + 2.1);
      // küçük hoparlörde duyulan gövde: aynı düşüş, bozulmuş ve bir oktav yukarıda
      const m = c.createOscillator(), sh = c.createWaveShaper(), mg = env(.40 * k, .004, .95, t), mf = c.createBiquadFilter(), cu = new Float32Array(257); for (let i = 0; i < 257; i++) cu[i] = Math.tanh((i / 128 - 1) * 5); sh.curve = cu; m.frequency.setValueAtTime(330, t); m.frequency.exponentialRampToValueAtTime(62, t + .6); mf.type = 'lowpass'; mf.frequency.setValueAtTime(2600, t); mf.frequency.exponentialRampToValueAtTime(260, t + .8); m.connect(sh); sh.connect(mf); mf.connect(mg); mg.connect(out); mg.connect(wet); m.start(t); m.stop(t + 1.1);
      const cr = noise(), cf = c.createBiquadFilter(), cg = env(.45 * k, .001, .07, t); cf.type = 'highpass'; cf.frequency.value = 1400; cr.connect(cf); cf.connect(cg); cg.connect(out); cr.start(t, .3); cr.stop(t + .12);
      const n = noise(), f = c.createBiquadFilter(), h = env(.50 * k, .012, 2.5, t); f.type = 'lowpass'; f.frequency.setValueAtTime(6500, t); f.frequency.exponentialRampToValueAtTime(130, t + 2.2); n.connect(f); f.connect(h); h.connect(out); h.connect(wet); n.start(t); n.stop(t + 2.7);
      for (let i = 0; i < 9; i++) { const q = c.createOscillator(), e = env(.022 * k, .02, .9, t + .35 + i * .09); q.frequency.value = 880 * 2 ** (HIC[i % 7] / 12) * (i % 2 + 1); q.connect(e); e.connect(wet); q.start(t + .3 + i * .09); q.stop(t + 1.6 + i * .09); } },
    rise() { if (!c) return; const t = c.currentTime, n = noise(), f = c.createBiquadFilter(), g = env(.07, .7, 1.1, t); f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(180, t); f.frequency.exponentialRampToValueAtTime(900, t + 1.4); n.connect(f); f.connect(g); g.connect(wet); n.start(t); n.stop(t + 2); },
    // parmak başına bir nota: tek tek açınca küçük bir ezgi çıkar
    pluck(i) { if (!c) return; const t = c.currentTime, f = 293.66 * 2 ** ([0, 1, 4, 5, 7][i] / 12), o = c.createOscillator(), o2 = c.createOscillator(), g = env(.16, .003, .55, t), g2 = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f, t + .035); o2.frequency.value = f * 2; g2.gain.value = .3; o.connect(g); o2.connect(g2); g2.connect(g); g.connect(out); g.connect(wet); const n = noise(), h = c.createBiquadFilter(), ng = env(.10, .002, .13, t); h.type = 'highpass'; h.frequency.value = 2200; n.connect(h); h.connect(ng); ng.connect(out); for (const x of [o, o2, n]) { x.start(t); x.stop(t + .7); } },
    throwIt() { if (!c) return; const t = c.currentTime, n = noise(), f = c.createBiquadFilter(), g = env(.42, .05, .55, t); f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(420, t); f.frequency.exponentialRampToValueAtTime(1900, t + .12); f.frequency.exponentialRampToValueAtTime(260, t + .6); n.connect(f); f.connect(g); g.connect(out); g.connect(wet); n.start(t); n.stop(t + .8); },
    // patlamadan sonra süzülürken seyrek, uzak çıngırdamalar
    star() { if (!c) return; const t = c.currentTime, f = 587.3 * 2 ** (HIC[Math.random() * 8 | 0] / 12), o = c.createOscillator(), g = env(.035, .02, 1.8, t); o.frequency.value = f; o.connect(g); g.connect(wet); o.start(t); o.stop(t + 2); },
    suck() { if (!c) return; const t = c.currentTime, o = c.createOscillator(), g = env(.10, .5, .5, t); o.type = 'triangle'; o.frequency.setValueAtTime(620, t); o.frequency.exponentialRampToValueAtTime(150, t + .8); o.connect(g); g.connect(wet); g.connect(out); o.start(t); o.stop(t + 1.2); },
    pop() { if (!c) return; const t = c.currentTime, o = c.createOscillator(), g = env(.34, .003, .35, t); o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(520, t + .09); o.connect(g); g.connect(out); g.connect(wet); o.start(t); o.stop(t + .5); },
    glass() { if (!c) return; const t = c.currentTime; [1174.7, 1760, 2349.3, 3520, 2637].forEach((f, i) => { const o = c.createOscillator(), g = env(.03, .003, 1.1, t + i * .06); o.frequency.value = f * (1 + (Math.random() - .5) * .006); o.connect(g); g.connect(wet); g.connect(out); o.start(t + i * .06); o.stop(t + 1.5 + i * .06); }); },
    zap() { if (!c) return; const t = c.currentTime, n = noise(), f = c.createBiquadFilter(), g = env(.05, .002, .07 + Math.random() * .07, t); f.type = 'bandpass'; f.frequency.value = 1800 + Math.random() * 2200; f.Q.value = 1.5; n.connect(f); f.connect(g); g.connect(out); n.start(t, Math.random()); n.stop(t + .25); }
  };
}
