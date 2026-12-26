// Ses: hepsi burada üretilir, dosya yok. Her şeklin kendi sesi vardır; şekil belirdikçe açılır, gidince söner.
// Kural: hepsi aynı makamda (re hicaz), yumuşak başlar, tiz ve cızırtı içermez. Elin hızına bağlı ses yoktur.
// n: [frekans, güç] · w: dalga · lp: üst sınır · br: nefes hızı · air: [merkez, güç] rüzgâr · ev: [notalar, aralık sn, güç, süre] seyrek notalar
const V = {
  open:  { n: [[146.8, .5], [220, .34], [293.7, .20]], w: 'sine', lp: 900, br: .16, g: .085, ev: [[440, 587.3, 622.3, 740], 2.6, .022, 2.6] },
  point: { n: [[293.7, .34], [440, .16]], w: 'sine', lp: 1100, br: .33, g: .078, air: [620, .30] },
  two:   { n: [[146.8, .4], [293.7, .22]], w: 'sine', lp: 800, br: .22, g: .055, ev: [[587.3, 440, 466.2, 370, 440, 293.7], .62, .040, 1.5, 1] },
  three: { n: [[73.4, .5], [110, .4], [220, .22], [293.7, .12]], w: 'triangle', lp: 620, br: .28, g: .105, air: [330, 1.0] },
  four:  { n: [[146.8, .42], [185, .30], [220, .30], [293.7, .18], [277.2, .10]], w: 'triangle', lp: 760, br: .10, g: .082, ev: [[587.3, 740, 880, 932.3], 1.5, .018, 2.8] },
  horns: { n: [[110, .5], [110.7, .22], [165, .26], [220.9, .18]], w: 'triangle', lp: 620, br: .5, g: .085 },
  pinch: { n: [[220, .42], [220.8, .20], [370, .14], [587.3, .06]], w: 'sine', lp: 1200, br: .45, g: .060 },
  thumb: { n: [[73.4, .5], [110, .42], [164.8, .26], [220, .30], [329.6, .12]], w: 'triangle', lp: 620, br: .13, g: .120, air: [240, .8] },
  shaka: { n: [[73.4, .4], [110, .3], [220, .16]], w: 'triangle', lp: 700, br: .17, g: .105, air: [360, 1.1] },
  ball:  { n: [[110, .36], [146.8, .36], [220, .26], [329.6, .12]], w: 'sine', lp: 900, br: .20, g: .095, ev: [[440, 587.3, 659.3], 2.2, .024, 2.8] },
  ice:   { n: [[293.7, .22], [440, .18], [587.3, .10]], w: 'sine', lp: 1300, br: .26, g: .095, ev: [[880, 1174.7, 932.3, 1108.7], .85, .013, 1.6] },
  dna:   { n: [[146.8, .42], [220, .34], [293.7, .24], [440, .10]], w: 'triangle', lp: 900, br: .30, g: .072, ev: [[293.7, 370, 440, 587.3, 440, 370], .75, .026, 1.5, 1] },
  rings: { n: [[110, .34], [146.8, .34], [220, .34], [277.2, .16], [293.7, .22], [440, .10]], w: 'triangle', lp: 1050, br: .18, g: .115 },
  glass: { n: [[110, .4], [146.8, .3], [220, .2]], w: 'triangle', lp: 760, br: .24, g: .080, air: [900, .5], ev: [[440, 370, 293.7, 220], .9, .024, 1.8, 1] },
  solar: { n: [[73.4, .4], [146.8, .36], [220, .30], [329.6, .12]], w: 'triangle', lp: 800, br: .11, g: .100, ev: [[440, 587.3, 659.3, 880], 1.3, .020, 2.8] },
  bird:  { n: [[220, .34], [293.7, .26], [440, .10]], w: 'sine', lp: 1000, br: .38, g: .075, air: [520, .45] },
  dragon: { n: [[73.4, .46], [110, .36], [146.8, .24], [220, .16]], w: 'triangle', lp: 760, br: .42, g: .120, air: [300, 1.0] },
  sword: { n: [[146.8, .36], [220, .30], [293.7, .22]], w: 'triangle', lp: 1000, br: .34, g: .085, ev: [[587.3, 440, 740, 587.3], .9, .024, 1.8, 1] },
  drift: { n: [[146.8, .3], [220, .3], [329.6, .14]], w: 'sine', lp: 800, br: .09, g: .070 }
};
export function createSound() {
  let c = null, lim, song = null, songG, mic = null, an = null, fd, pk = 90, avg = 0, lastB = 0, mus = '', out, wet, nb, rum, rumG, rumF, hum, humF, humG, lfoG, tickN = 0, voices = {}, on = true, nextN = 0, idx = 3, nn = 0;
  const HIC = [0, 1, 4, 5, 7, 8, 10, 12, 13, 16, 17, 19];
  // müzik açıkken oyunun sesi geri çekilir; mikrofon dinlerken susar ki kendini müzik sanmasın
  const vol = () => !on || mus === 'mic' ? 0 : mus === 'file' ? .28 : .8, run = () => on || !!mus;
  const level = () => { if (!c) return; out.gain.setTargetAtTime(vol(), c.currentTime, .08); if (songG) songG.gain.setTargetAtTime(on ? .85 : 0, c.currentTime, .08); };
  const sess = t => { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch (e) {} };
  function ear(src, hear) { an = c.createAnalyser(); an.fftSize = 2048; an.smoothingTimeConstant = .55; fd = new Uint8Array(an.frequencyBinCount); pk = 90; avg = 0; src.connect(an); if (hear) { songG = c.createGain(); songG.gain.value = on ? .85 : 0; src.connect(songG); songG.connect(lim); } }
  function build(x) {
    c = x; lim = c.createDynamicsCompressor(); lim.threshold.value = -12; lim.ratio.value = 12; lim.attack.value = .003; lim.release.value = .2; lim.connect(c.destination);
    out = c.createGain(); out.gain.value = vol(); const soft = c.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 5200; soft.Q.value = .5; out.connect(soft); soft.connect(lim);
    nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ir = c.createBuffer(2, c.sampleRate * 3.2, c.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); let l = 0; for (let i = 0; i < q.length; i++) { const t = i / q.length; l += ((Math.random() * 2 - 1) - l) * (.5 - .42 * t); q[i] = l * Math.pow(1 - t, 2.6); } }
    const cv = c.createConvolver(); cv.buffer = ir; wet = c.createGain(); wet.gain.value = .55; wet.connect(cv); cv.connect(out);
    rum = noise(true); rumF = c.createBiquadFilter(); rumF.type = 'lowpass'; rumF.frequency.value = 60; rumF.Q.value = 3; rumG = c.createGain(); rumG.gain.value = 0; rum.connect(rumF); rumF.connect(rumG); rum.start();
    // uğultu: telefon hoparlörü 150 Hz altını çalamaz, o yüzden gövdesi üst seslerle kuruluyor
    humF = c.createBiquadFilter(); humF.type = 'lowpass'; humF.Q.value = 1.1; humF.frequency.value = 200; humG = c.createGain(); humG.gain.value = 0; const tr = c.createGain(); tr.gain.value = .8; const lf = c.createOscillator(); lf.frequency.value = 7; lfoG = c.createGain(); lfoG.gain.value = .15; lf.connect(lfoG); lfoG.connect(tr.gain); lf.start();
    hum = [1, 1.007, 1.5, 2.01].map((m, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = 73.4 * m; g.gain.value = [.5, .5, .35, .3][i]; o.connect(g); g.connect(humF); o.start(); return [o, m]; }); humF.connect(tr); tr.connect(humG);
    // şekillerin sesleri: sessizce hazır bekler, yalnız güçleri değişir
    voices = {}; for (const k in V) { const v = V[k], G = c.createGain(), f = c.createBiquadFilter(), b = c.createGain(), l = c.createOscillator(), lg = c.createGain(); G.gain.value = 0; f.type = 'lowpass'; f.frequency.value = v.lp; f.Q.value = .4; b.gain.value = .82; l.frequency.value = v.br; lg.gain.value = .18; l.connect(lg); lg.connect(b.gain); l.start();
      for (const [hz, a] of v.n) { const o = c.createOscillator(), g = c.createGain(); o.type = v.w; o.frequency.value = hz; g.gain.value = a; o.connect(g); g.connect(f); o.start(); }
      if (v.air) { const n = noise(true), nf = c.createBiquadFilter(), ng = c.createGain(), nl = c.createGain(); nf.type = 'bandpass'; nf.Q.value = .9; nf.frequency.value = v.air[0]; nl.gain.value = v.air[0] * .3; l.connect(nl); nl.connect(nf.frequency); ng.gain.value = v.air[1]; n.connect(nf); nf.connect(ng); ng.connect(f); n.start(); }
      f.connect(b); b.connect(G); voices[k] = { G, v, x: 0, last: 0, at: 0, i: 0, on: false, off: 0 }; }
  }
  // duyulmayan ses hatta bağlı durmaz: tarayıcı onu hiç hesaplamaz, telefon boşuna ısınmaz
  const plug = (o, on, ...g) => { if (o.on === on) return; o.on = on; for (const x of g) if (on) { x.connect(out); if (x !== rumG) x.connect(wet); } else x.disconnect(); }, fst = { on: false, off: 0 };
  // yumuşak çan: şekillerin seyrek notaları
  function chime(f, a, d, t) { const o = c.createOscillator(), o2 = c.createOscillator(), g = env(a, .03, d, t), g2 = c.createGain(); o.frequency.value = f; o2.frequency.value = f * 2; g2.gain.value = .12; o.connect(g); o2.connect(g2); g2.connect(g); g.connect(wet); g.connect(out); o.start(t); o2.start(t); o.stop(t + d + .2); o2.stop(t + d + .2); }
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
    start() { if (c) { if (run()) c.resume(); return; } sess('playback'); const A = window.AudioContext || window.webkitAudioContext; if (!A) return; build(new A()); if (on) c.resume(); nextN = c.currentTime + 2; },
    test(x, still) { tst = true; build(x); if (still) nextN = 1e9; }, wake() { if (song && song.paused && !document.hidden) song.play().catch(() => {}); if (c && run() && c.state !== 'running') c.resume(); }, get state() { return c ? c.state : 'yok'; }, get on() { return on; },
    toggle() { on = !on; if (c) { if (run()) c.resume(); level(); clearTimeout(offT); if (!on) offT = setTimeout(() => { if (!run()) c.suspend(); }, 700); } return on; },
    suspend(h) { if (c) h || !run() ? c.suspend() : c.resume(); if (song) h ? song.pause() : song.play().catch(() => {}); },
    // ---- müzik: cihazdan seçilen şarkı ya da mikrofonun duyduğu müzik. Hiçbiri kaydedilmez, cihazdan çıkmaz
    get music() { return mus; },
    async playFile(f) { this.musicOff(); this.start(); if (!c) throw new Error('ses yok'); const el = new Audio(), url = URL.createObjectURL(f); el.src = url; el.loop = true; el.playsInline = true; song = el; mus = 'file';
      try { ear(c.createMediaElementSource(el), true); level(); c.resume(); await el.play(); } catch (e) { if (song === el && e && e.name === 'NotAllowedError') return 'dokun'; if (song === el) this.musicOff(); throw e; } return 'ok'; },
    async listen() { this.musicOff(); this.start(); if (!c) throw new Error('ses yok'); sess('play-and-record'); let s; try { s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }, video: false }); } catch (e) { sess('playback'); throw e; }
      mic = s; mus = 'mic'; ear(c.createMediaStreamSource(s), false); level(); c.resume(); s.getAudioTracks()[0].onended = () => { if (mic === s) this.musicOff(); }; return 'ok'; },
    musicOff() { if (song) { song.pause(); URL.revokeObjectURL(song.src); song.removeAttribute('src'); song = null; } if (songG) { songG.disconnect(); songG = null; } if (mic) { mic.getTracks().forEach(t => { t.onended = null; t.stop(); }); mic = null; sess('playback'); } if (an) { an.disconnect(); an = null; } if (mus) { mus = ''; level(); if (c && !run()) c.suspend(); } },
    // o: 16 bant. Döner: [bas gücü, vuruş]. Sesin yüksekliği ne olursa olsun kendini ona göre ayarlar
    hear(o) { if (!an || c.state !== 'running') return null; an.getByteFrequencyData(fd); const hz = c.sampleRate / 2048; let mx = 0, bs = 0, n = 0;
      for (let i = 0; i < 16; i++) { const a = Math.max(1, Math.round(45 * 2 ** (i * .47) / hz)), b = Math.max(a + 1, Math.round(45 * 2 ** ((i + 1) * .47) / hz)); let m = 0; for (let j = a; j < b && j < fd.length; j++) m = Math.max(m, fd[j]); o[i] = m; mx = Math.max(mx, m); }
      for (let j = Math.max(1, Math.round(45 / hz)); j <= Math.round(150 / hz); j++) { bs += fd[j]; n++; } bs /= n; pk = Math.max(70, mx, pk * .9992); const lo = pk * .52;
      for (let i = 0; i < 16; i++) o[i] = Math.pow(Math.max(0, Math.min(1, (o[i] - lo) / (pk - lo))), 1.5);
      const t = c.currentTime, hit = bs > avg * 1.10 + 5 && bs > lo && t - lastB > .24; avg += (bs - avg) * .06; if (hit) lastB = t; return [Math.pow(Math.max(0, Math.min(1, (bs - lo) / (pk - lo))), 1.4), hit ? 1 : 0]; },
    tick(heat, mix = {}) { if (!ok()) return; const t = c.currentTime;
      if (heat > .004) { fst.off = t + 1.5; plug(fst, true, rumG, humG); } else if (fst.on && t > fst.off) plug(fst, false, rumG, humG);
      if (tickN++ % 3 === 0 && fst.on) { rumG.gain.setTargetAtTime(heat * heat * .50, t, .08); rumF.frequency.setTargetAtTime(55 + heat * 150, t, .1); humG.gain.setTargetAtTime(Math.pow(heat, 1.25) * .20, t, .06); humF.frequency.setTargetAtTime(220 + heat * heat * 900, t, .08); lfoG.gain.setTargetAtTime(.06 + heat * .12, t, .1); for (const [o, m] of hum) o.frequency.setTargetAtTime(73.4 * m * (1 + heat), t, .06); }
      for (const k in voices) { const s = voices[k], x = Math.max(0, Math.min(1, mix[k] || 0)) * Math.max(0, 1 - heat * .8); s.x = x; if (x > .004) { s.off = t + 2.5; plug(s, true, s.G); } else if (s.on && t > s.off) plug(s, false, s.G); if (Math.abs(x - s.last) > .015 || (x === 0 && s.last !== 0)) { s.G.gain.setTargetAtTime(x * x * s.v.g, t, x > s.last ? .35 : .25); s.last = x; }
        const ev = s.v.ev; if (ev) { if (x < .6) s.at = Math.max(s.at, t + .35); else if (t > s.at) { const N = ev[0]; chime(N[ev[4] ? s.i++ % N.length : Math.random() * N.length | 0], ev[2] * (.75 + Math.random() * .25), ev[3], t + .02); s.at = t + ev[1] * (ev[4] ? 1 : .7 + Math.random() * .8); } } }
      if (mus) nextN = t + 3; // şarkının üstüne ezgi çalınmaz
      if (t > nextN) { idx = Math.max(0, Math.min(11, idx + [-2, -1, -1, 1, 1, 2, 3, -3][Math.random() * 8 | 0])); const d = 2.4 + Math.random() * 2; ney(146.83 * 2 ** (HIC[idx] / 12), .042, d, t + .02); if (nn++ % 4 === 0) { ney(73.4, .06, 8, t); ney(110, .035, 8, t); } nextN = t + d + 1.6 + Math.random() * 3; } },
    boom(k = 1) { if (!ok()) return; const t = c.currentTime + .005; humG.gain.cancelScheduledValues(t); humG.gain.setTargetAtTime(0, t, .012);
      const o = c.createOscillator(), g = env(.95 * k, .012, 1.9, t); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(29, t + .8); o.connect(g); g.connect(out); o.start(t); o.stop(t + 2.1);
      // küçük hoparlörde duyulan gövde: aynı düşüş, bozulmuş ve bir oktav yukarıda
      const m = c.createOscillator(), sh = c.createWaveShaper(), mg = env(.30 * k, .012, 1.0, t), mf = c.createBiquadFilter(), cu = new Float32Array(257); for (let i = 0; i < 257; i++) cu[i] = Math.tanh((i / 128 - 1) * 2); sh.curve = cu; m.frequency.setValueAtTime(330, t); m.frequency.exponentialRampToValueAtTime(62, t + .6); mf.type = 'lowpass'; mf.frequency.setValueAtTime(1300, t); mf.frequency.exponentialRampToValueAtTime(260, t + .8); m.connect(sh); sh.connect(mf); mf.connect(mg); mg.connect(out); mg.connect(wet); m.start(t); m.stop(t + 1.1);
      const n = noise(), f = c.createBiquadFilter(), h = env(.40 * k, .03, 2.6, t); f.type = 'lowpass'; f.frequency.setValueAtTime(2200, t); f.frequency.exponentialRampToValueAtTime(130, t + 2.2); n.connect(f); f.connect(h); h.connect(out); h.connect(wet); n.start(t); n.stop(t + 2.7); },
    rise() { if (!ok()) return; const t = c.currentTime, n = noise(), f = c.createBiquadFilter(), g = env(.07, .7, 1.1, t); f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(180, t); f.frequency.exponentialRampToValueAtTime(900, t + 1.4); n.connect(f); f.connect(g); g.connect(wet); n.start(t); n.stop(t + 2); },
    // parmak başına bir nota: tek tek açınca küçük bir ezgi çıkar
    pluck(i) { if (!ok()) return; const t = c.currentTime, f = 293.66 * 2 ** ([0, 1, 4, 5, 7][i] / 12), o = c.createOscillator(), o2 = c.createOscillator(), g = env(.10, .014, .8, t), g2 = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f, t + .035); o2.frequency.value = f * 2; g2.gain.value = .3; o.connect(g); o2.connect(g2); g2.connect(g); g.connect(out); g.connect(wet); for (const x of [o, o2]) { x.start(t); x.stop(t + 1); } },
    pop() { if (!ok()) return; const t = c.currentTime, o = c.createOscillator(), g = env(.20, .02, .45, t); o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(520, t + .09); o.connect(g); g.connect(out); g.connect(wet); o.start(t); o.stop(t + .5); },
    // üç yumuşak çan: şekil tamamlandığında
    bell() { if (!ok()) return; const t = c.currentTime; [293.7, 440, 587.3].forEach((f, i) => chime(f, .045, 2.2, t + i * .11)); }
  };
}
