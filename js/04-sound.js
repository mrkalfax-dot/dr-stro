// TAARRUZ · sound (classic script; shares the page's top-level names with the other js/ files, loaded in order)
'use strict';
// ---------------------------------------------------------------- sound v7: silent at rest, every effect is a short event with a soft start, a small hall gives the space
const snd = { ctx: null, bus: null, fxBus: null, fxWet: null, musBus: null, musWet: null, revIn: null, nb: null, air: null, airF: null, hv: 0, px: 0, py: 0, lastTick: 0, last: {}, lastAny: 0, chg: null, ready: false, musT: 0, musI: 4, musN: 0, warnT: 0, hitT: 0, prevT: 0 };
function noiseBuf(c, sec) { const n = c.sampleRate * sec | 0, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return b; }
function impulse(c, sec, dec) {
  const n = c.sampleRate * sec | 0, b = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, dec); }
  return b;
}
function buildAudio(c) {
  snd.ctx = c;
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 3.5; comp.attack.value = 0.005; comp.release.value = 0.3;
  // master: gentle glue compressor, then a brick-wall limiter so stacked spells never clip, then a soft top cut so noise never hisses
  const lim = c.createDynamicsCompressor(); lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.12;
  const shelf = c.createBiquadFilter(); shelf.type = 'highshelf'; shelf.frequency.value = 7500; shelf.gain.value = -4;
  const warm = c.createBiquadFilter(); warm.type = 'lowshelf'; warm.frequency.value = 140; warm.gain.value = 2;
  comp.connect(lim); lim.connect(shelf); shelf.connect(warm); warm.connect(c.destination);
  const G = v => { const g = c.createGain(); g.gain.value = v; return g; };
  snd.bus = G(1); snd.bus.connect(comp);
  snd.revIn = G(1);
  try { const cv = c.createConvolver(); cv.buffer = impulse(c, 2.6, 3); const ro = G(0.7); snd.revIn.connect(cv); cv.connect(ro); ro.connect(snd.bus); } catch (e) {}
  snd.fxBus = G(S.vol); snd.fxBus.connect(snd.bus);
  snd.fxWet = G(S.vol); snd.fxWet.connect(snd.revIn);
  snd.musBus = G(S.music * 0.7); snd.musBus.connect(snd.bus);
  snd.musWet = G(S.music * 0.9); snd.musWet.connect(snd.revIn);
  snd.nb = noiseBuf(c, 2);
  // air you hear only while the hand swings fast; it is silent when you hold still
  const n1 = c.createBufferSource(); n1.buffer = snd.nb; n1.loop = true;
  const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 350;
  snd.airF = c.createBiquadFilter(); snd.airF.type = 'bandpass'; snd.airF.frequency.value = 900; snd.airF.Q.value = 0.9;
  snd.air = G(0);
  // the swarm flutters: a fast wobble on the air layer, like many blades cutting the air at once
  const flut = G(1), lfo = c.createOscillator(), lfoG = G(0.35); lfo.frequency.value = 13; lfo.connect(lfoG); lfoG.connect(flut.gain); lfo.start();
  n1.connect(hp); hp.connect(snd.airF); snd.airF.connect(flut); flut.connect(snd.air); snd.air.connect(snd.fxBus); n1.start();
  snd.voices = [];
}
function audioUnlock() {
  if (!(S.vol > 0 || S.music > 0)) return;
  if (!snd.ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { buildAudio(new AC()); } catch (e) { console.warn('audio', e); snd.ctx = null; return; }
  }
  setAudioSession();
  if (snd.ctx.state !== 'running' && !document.hidden) { const p = snd.ctx.resume(); if (p && p.catch) p.catch(() => {}); }
  if (!snd.primed) { snd.primed = true; try { const b = snd.ctx.createBuffer(1, 1, snd.ctx.sampleRate), s = snd.ctx.createBufferSource(); s.buffer = b; s.connect(snd.ctx.destination); s.start(0); } catch (e) {} }
}
// iPhone plays web sound as 'ambient', so the silent switch mutes the game; 'playback' plays anyway (and pauses other music)
function setAudioSession() { try { if (navigator.audioSession) navigator.audioSession.type = S.silent ? 'playback' : 'auto'; } catch (e) {} }
function sndOK() { return !!(snd.ctx && snd.ctx.state === 'running' && S.vol > 0); }
function musOK() { return !!(snd.ctx && snd.ctx.state === 'running' && S.music > 0); }
function setVolume(v) {
  if (snd.fxBus) { const t = snd.ctx.currentTime; snd.fxBus.gain.setTargetAtTime(v, t, 0.05); snd.fxWet.gain.setTargetAtTime(v, t, 0.05); }
  if (!(v > 0)) chargeStop();
  if (v > 0) audioUnlock();
}
function setMusic(v) {
  if (snd.musBus) { const t = snd.ctx.currentTime; snd.musBus.gain.setTargetAtTime(v * 0.7, t, 0.1); snd.musWet.gain.setTargetAtTime(v * 0.9, t, 0.1); }
  if (v > 0) { audioUnlock(); snd.musT = 0; }
}
let sndAt = null; // world x of the spell that makes the next sounds, or null for the hand
function outNode(amp, wet = 0.25, mus = false) {
  const c = snd.ctx, g = c.createGain(); g.gain.value = amp;
  // voice budget: when many effects pile up, the quietest new ones are dropped instead of turning into mush
  if (!mus && snd.voices) {
    const now = c.currentTime; while (snd.voices.length && now - snd.voices[0] > 0.9) snd.voices.shift();
    if (snd.voices.length > 26 && amp < 0.25) return g; // not connected: silent
    snd.voices.push(now);
  }
  let o = g;
  if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-0.85, Math.min(0.85, (sndAt !== null ? sndAt : ctl.cx) / (halfW || 1) * (sndAt !== null ? 0.8 : 0.6) + (Math.random() - 0.5) * 0.2)); g.connect(p); o = p; }
  o.connect(mus ? snd.musBus : snd.fxBus);
  if (wet > 0) { const w = c.createGain(); w.gain.value = wet; o.connect(w); w.connect(mus ? snd.musWet : snd.fxWet); }
  return g;
}
function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a + 0.01, d)); }
function noiseSrc(t, dur, rate = 1) { const s = snd.ctx.createBufferSource(); s.buffer = snd.nb; s.playbackRate.value = rate * (0.92 + Math.random() * 0.16); s.start(t, Math.random() * 1.5, dur + 0.05); return s; }
const NOTE = s => Math.pow(2, s / 12);
// air rushing past: noise through a sweeping band-pass
function whoosh(amp = 0.5, dur = 0.6, f0 = 2600, f1 = 280, delay = 0) {
  if (!sndOK()) return;
  const c = snd.ctx, t = c.currentTime + delay, out = outNode(amp, 0.2);
  const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.1;
  bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = c.createGain(); env(g, t, dur * 0.3, 1, dur);
  const s = noiseSrc(t, dur); s.connect(bp); bp.connect(g); g.connect(out);
}
// fire crackle: many tiny sparks; accel < 0 gathers them toward the end, accel > 0 toward the start
function crackle(amp = 0.15, dur = 0.5, n = 30, accel = 0, delay = 0) {
  if (!sndOK()) return;
  const c = snd.ctx, t0 = c.currentTime + delay, o0 = outNode(amp, 0.3);
  const out = c.createBiquadFilter(); out.type = 'lowpass'; out.frequency.value = 4200; out.Q.value = 0.5; out.connect(o0);
  n = Math.min(n, 80);
  for (let k = 0; k < n; k++) {
    let u = Math.random(); if (accel > 0) u = Math.pow(u, 1 + accel); else if (accel < 0) u = 1 - Math.pow(u, 1 - accel);
    const t = t0 + u * dur, s = noiseSrc(t, 0.03), bp = c.createBiquadFilter(), g = c.createGain();
    bp.type = 'bandpass'; bp.frequency.value = 900 + Math.random() * 3200; bp.Q.value = 1.4;
    const a = 0.3 + Math.random() * 0.7, d = 0.006 + Math.random() * 0.02;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(a, t + 0.0015); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(bp); bp.connect(g); g.connect(out);
  }
}
// deep soft impact
function boom(amp = 0.6, f0 = 95) {
  if (!sndOK()) return;
  const c = snd.ctx, t = c.currentTime, out = outNode(amp, 0.35);
  const o = c.createOscillator(), g = c.createGain();
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 0.34, t + 0.5);
  env(g, t, 0.02, 1, 0.9); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.95);
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(120, t + 0.4);
  const g2 = c.createGain(); env(g2, t, 0.005, 0.8, 0.45);
  const s = noiseSrc(t, 0.5); s.connect(lp); lp.connect(g2); g2.connect(out);
  // a short click on top and a deep sub below give every hit a clear start and weight
  const ck = c.createBiquadFilter(); ck.type = 'highpass'; ck.frequency.value = 2500; const g3 = c.createGain(); env(g3, t, 0.001, 0.5, 0.03);
  const s2 = noiseSrc(t, 0.05); s2.connect(ck); ck.connect(g3); g3.connect(out);
  const sub = c.createOscillator(), g4 = c.createGain(); sub.type = 'sine'; sub.frequency.setValueAtTime(58, t); sub.frequency.exponentialRampToValueAtTime(36, t + 0.35);
  env(g4, t, 0.008, 0.7, 0.4); sub.connect(g4); g4.connect(out); sub.start(t); sub.stop(t + 0.45);
}
// a flock of blades: a few quick metallic tings, slightly apart, never the same twice
function blades(amp = 0.12, n = 4) {
  if (!sndOK()) return;
  const c = snd.ctx;
  for (let k = 0; k < n; k++) {
    const t = c.currentTime + k * (0.03 + Math.random() * 0.05), f = 1900 + Math.random() * 1500, out = outNode(amp * (1 - k * 0.15), 0.45);
    [1, 2.76, 4.1].forEach((r, q) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f * r; env(g, t, 0.002, 0.5 / (1 + q * 1.6), 0.35 / (1 + q)); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.4); });
  }
}
// slow soft chord that fades in and out
function swell(freqs, amp = 0.2, dur = 1.6, mus = false, delay = 0) {
  if (!(mus ? musOK() : sndOK())) return;
  const c = snd.ctx, t = c.currentTime + delay, out = outNode(amp, mus ? 0.8 : 0.4, mus);
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800; lp.connect(out);
  freqs.forEach((f, k) => {
    const o = c.createOscillator(), g = c.createGain(), st = t + k * 0.05;
    o.type = 'triangle'; o.frequency.value = f; o.detune.value = (Math.random() - 0.5) * 10;
    env(g, st, dur * 0.4, 1 / freqs.length, dur);
    o.connect(g); g.connect(lp); o.start(st); o.stop(st + dur + 0.05);
  });
}
// a choir-like vowel for the big mandala
function choir(freqs, amp = 0.25, dur = 2.4) {
  if (!sndOK()) return;
  const c = snd.ctx, t = c.currentTime, out = outNode(amp, 0.55);
  const f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), mix = c.createGain();
  f1.type = 'bandpass'; f2.type = 'bandpass'; f1.frequency.value = 650; f2.frequency.value = 1080; f1.Q.value = 5; f2.Q.value = 7;
  env(mix, t, dur * 0.4, 1, dur);
  f1.connect(mix); f2.connect(mix); mix.connect(out);
  freqs.forEach(f => [-7, 7].forEach(dd => {
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = dd + (Math.random() - 0.5) * 6; g.gain.value = 0.7 / freqs.length;
    o.connect(g); g.connect(f1); g.connect(f2); o.start(t); o.stop(t + dur + 0.05);
  }));
}
// bell, used for the game and the optional ambient music only
function bell(f, amp = 0.2, dur = 1.6, delay = 0, mus = false) {
  if (!(mus ? musOK() : sndOK())) return;
  const c = snd.ctx, t = c.currentTime + delay, out = outNode(amp, mus ? 0.75 : 0.35, mus), jit = mus ? 1 : 1 + (Math.random() - 0.5) * 0.06;
  [1, 2, 3.01, 4.2].forEach((r, k) => {
    const o = c.createOscillator(), g = c.createGain(), d = dur / (1 + k * 0.6);
    o.type = 'sine'; o.frequency.value = f * r * jit; env(g, t, 0.012, 0.6 / (1 + k * 1.3), d);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.05);
  });
}
const PENT = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28];
function chime(n = 0, amp = 0.3) { bell(440 * NOTE(PENT[Math.max(0, Math.min(n, PENT.length - 1))] - 6), amp, 1.5); }
// breaking glass for a shattered seal
function glass(amp = 0.25, base = 1800) {
  if (!sndOK()) return;
  const c = snd.ctx, t = c.currentTime, out = outNode(amp, 0.35);
  const hp = c.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 2600; hp.Q.value = 0.8;
  const g = c.createGain(); env(g, t, 0.003, 0.35, 0.14);
  const s = noiseSrc(t, 0.2, 1.4); s.connect(hp); hp.connect(g); g.connect(out);
  for (let k = 0; k < 5; k++) {
    const o = c.createOscillator(), gg = c.createGain(), st = t + Math.random() * 0.06, d = 0.12 + Math.random() * 0.3;
    o.frequency.value = base * (0.8 + Math.random() * 1.4); env(gg, st, 0.002, 0.24, d);
    o.connect(gg); gg.connect(out); o.start(st); o.stop(st + d + 0.05);
  }
}
// spinning blades: noise chopped by a speeding flutter
function whirr(amp = 0.3, dur = 0.8) {
  if (!sndOK()) return;
  const c = snd.ctx, t = c.currentTime, out = outNode(amp, 0.2);
  const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2; bp.frequency.setValueAtTime(700, t); bp.frequency.exponentialRampToValueAtTime(1800, t + dur * 0.5);
  const am = c.createGain(); am.gain.value = 0.5;
  const lfo = c.createOscillator(), ld = c.createGain(); lfo.frequency.setValueAtTime(9, t); lfo.frequency.linearRampToValueAtTime(18, t + dur); ld.gain.value = 0.5; lfo.connect(ld); ld.connect(am.gain);
  const g = c.createGain(); env(g, t, dur * 0.25, 1, dur);
  const s = noiseSrc(t, dur); s.connect(bp); bp.connect(am); am.connect(g); g.connect(out); lfo.start(t); lfo.stop(t + dur + 0.05);
}
// energy beam switching on
function zap(amp = 0.2) {
  if (!sndOK()) return;
  const c = snd.ctx, t = c.currentTime, out = outNode(amp * 2.2, 0.3);
  const o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(880, t + 0.18); o.frequency.exponentialRampToValueAtTime(660, t + 0.5);
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(600, t); lp.frequency.exponentialRampToValueAtTime(2600, t + 0.2); lp.frequency.exponentialRampToValueAtTime(500, t + 0.6);
  env(g, t, 0.03, 0.5, 0.6); o.connect(lp); lp.connect(g); g.connect(out); o.start(t); o.stop(t + 0.65);
}
// soft rain of light: hissing shower with little drops
function rainfall(amp = 0.3, dur = 1.4) {
  if (!sndOK()) return;
  const c = snd.ctx, t = c.currentTime, out = outNode(amp, 0.35);
  const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.7; bp.frequency.setValueAtTime(2400, t); bp.frequency.exponentialRampToValueAtTime(1100, t + dur);
  const g = c.createGain(); env(g, t, dur * 0.35, 0.8, dur);
  const s = noiseSrc(t, dur, 0.9); s.connect(bp); bp.connect(g); g.connect(out);
  crackle(amp * 0.35, dur * 0.9, 24, 0, 0.1);
}
// fist: energy gathers in a rising band of noise while you hold it
function chargeStart() {
  if (!sndOK() || snd.chg) return;
  const c = snd.ctx, t = c.currentTime, out = outNode(1, 0.3);
  const s = c.createBufferSource(); s.buffer = snd.nb; s.loop = true;
  const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 5; bp.frequency.value = 300;
  const g = c.createGain(); g.gain.value = 0.0001; g.gain.setTargetAtTime(0.05, t, 0.2);
  s.connect(bp); bp.connect(g); g.connect(out); s.start(t);
  snd.chg = { s, bp, g }; snd.ready = false;
}
function chargeStop() {
  if (!snd.chg) return;
  const t = snd.ctx.currentTime, q = snd.chg; snd.chg = null;
  q.g.gain.cancelScheduledValues(t); q.g.gain.setTargetAtTime(0.0001, t, 0.05);
  try { q.s.stop(t + 0.35); } catch (e) {}
}
function releaseSound(ch = 0.5) {
  if (!sndOK()) return;
  snd.lastAny = snd.ctx.currentTime;
  boom(0.3 + 0.45 * ch, 90); crackle(0.16 + 0.14 * ch, 0.45 + 0.5 * ch, 28 + 40 * ch, 2); whoosh(0.5, 0.55, 600, 3200);
}
function soundForMode(k, prev) {
  if (k !== 'fist') chargeStop();
  if (!sndOK() || k === 'none') return;
  if (k === 'fist') chargeStart();
  const t = snd.ctx.currentTime;
  if (t - snd.lastAny < 0.2 || t - (snd.last[k] || -9) < 0.9) return;
  snd.lastAny = t; snd.last[k] = t;
  switch (k) {
    case 'shield': whoosh(0.3, 0.5, 280, 1500); crackle(0.16, 0.6, 34, 1.5); swell([146.83, 220], 0.08, 1.1); break;
    case 'sigil': choir([146.83, 220, 293.66, 440], 0.3, 2.6); crackle(0.13, 1.4, 50, -0.5); whoosh(0.28, 1.0, 300, 2200); break;
    case 'point': break; // pointing, dragging and drawing runes stay silent
    case 'sword': whirr(0.3, 0.8); blades(0.1, 5); break;
    case 'rain': rainfall(0.32, 1.5); break;
    case 'wall': boom(0.2, 120); whoosh(0.28, 0.45, 700, 2600); crackle(0.12, 0.4, 24, 1); break;
    case 'wings': whoosh(0.36, 0.32, 450, 1500); whoosh(0.3, 0.32, 450, 1500, 0.3); break;
    case 'storm': whoosh(0.5, 1.6, 220, 1600); crackle(0.1, 1.3, 30); break;
    case 'beam': zap(0.18); crackle(0.12, 0.6, 28, 1); break;
    case 'fist': boom(0.2, 140); break;
    case 'palm': swell([220, 329.63], 0.06, 0.9); whoosh(0.2, 0.6, 500, 1800); break;
    case 'two': whoosh(0.2, 0.5, 600, 2000); blades(0.06, 3); break;
  }
}
function portalSound() { crackle(0.2, 1.2, 70, -1); whoosh(0.38, 1.1, 200, 2400); swell([293.66, 440], 0.08, 1.6); }
function portalClose() { crackle(0.09, 0.35, 16, 2); whoosh(0.18, 0.4, 1800, 300); }
function levelSound() { [293.66, 369.99, 440, 587.33, 739.99].forEach((f, k) => bell(f, 0.1, 1.4, k * 0.09)); crackle(0.12, 0.8, 30, 1); }
function lifeSound() { gmDuck(0.8); boom(0.7, 55); swell([110, 116.54], 0.12, 1.2); }
function bossSound() { gmDuck(0.8); boom(0.8, 45); swell([73.42, 110, 146.83], 0.16, 2.4); choir([110, 164.81], 0.18, 2.2); }
function powerSound() { [523.25, 659.25, 783.99, 1046.5].forEach((f, k) => bell(f, 0.09, 0.9, k * 0.06)); crackle(0.1, 0.4, 16, 1); }
function superSound() { gmDuck(0.9); choir([146.83, 220, 293.66, 440, 587.33], 0.32, 2.8); boom(0.7, 60); crackle(0.22, 1.2, 70, 2); whoosh(0.6, 1.4, 200, 3000); }
function boltSound() { whoosh(0.42, 0.45, 260, 1300); boom(0.1, 160); crackle(0.08, 0.2, 8, 1); }
function overSound() { [587.33, 440, 349.23, 293.66].forEach((f, k) => bell(f, 0.12, 1.6, k * 0.22)); }
// optional ambient music: slow bells and a soft low chord now and then, never a held drone
const MUS = [146.83, 174.61, 196, 220, 261.63, 293.66, 349.23, 392, 440, 523.25];
function musicTick() {
  const c = snd.ctx; if (c.currentTime < snd.musT) return;
  snd.musI = Math.max(0, Math.min(MUS.length - 1, snd.musI + [-2, -1, -1, 1, 1, 2, 0][Math.random() * 7 | 0]));
  bell(MUS[snd.musI], 0.14, 3.2, 0, true);
  if (snd.musN++ % 4 === 0) swell([MUS[snd.musI % 5] / 2, MUS[(snd.musI + 2) % 5] / 2], 0.16, 6, true);
  snd.musT = c.currentTime + 1.3 + Math.random() * 1.8;
}
function audioTick(dt, now) {
  if (!snd.ctx) return;
  // how fast the hand swings: the only thing that makes the air layer audible
  const v = Math.hypot(ctl.cx - snd.px, ctl.cy - snd.py) / Math.max(dt, 1e-3) / (worldScale || 1); snd.px = ctl.cx; snd.py = ctl.cy;
  if (Number.isFinite(v)) snd.hv += (Math.min(v, 40) - snd.hv) * (1 - Math.exp(-dt * 8));
  if (now - snd.lastTick < 33) return; snd.lastTick = now;
  if (musOK()) musicTick();
  gmusTick();
  if (!sndOK()) { if (snd.air) snd.air.gain.setTargetAtTime(0, snd.ctx.currentTime, 0.1); return; }
  const t = snd.ctx.currentTime, x = Math.max(0, Math.min(1, (snd.hv - 2) / 10));
  snd.air.gain.setTargetAtTime(0, t, 0.08); // no hiss from moving the hand or dragging
  snd.airF.frequency.setTargetAtTime(600 + 2600 * x, t, 0.08);
  if (snd.chg) {
    const ch = ctl.charge;
    snd.chg.bp.frequency.setTargetAtTime(300 + 2400 * Math.pow(ch, 1.3), t, 0.08);
    snd.chg.g.gain.setTargetAtTime(0.05 + 0.16 * ch, t, 0.08);
    if (Math.random() < 0.1 + 0.5 * ch) crackle(0.04 + 0.08 * ch, 0.02, 1);
    if (ch > 0.97 && !snd.ready) { snd.ready = true; swell([587.33, 880], 0.07, 0.7); crackle(0.12, 0.3, 18, 1); }
  }
  // quiet fire crackle while a spell is open, a little more when the hand moves
  if (S.magic > 0.01) {
    let p = 0;
    if (modeKey === 'shield' || modeKey === 'sigil') p += (0.05 + 0.4 * x) * (0.3 + 0.7 * S.sparks);
    p += 0.18 * portals.length * (0.3 + 0.7 * S.sparks);
    if (Math.random() < p) crackle(0.05 + 0.05 * x, 0.03, 1 + (Math.random() * 2 | 0));
  }
}
