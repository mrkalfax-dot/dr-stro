// TAARRUZ · extras (classic script; shares the page's top-level names with the other js/ files, loaded in order)
'use strict';
// ---------------------------------------------------------------- v22: gesture feedback, personal gestures, spell book, daily run, health overlay
let GR = Math.random; // the game's dice: seeded in the daily run so everyone gets the same waves
function seedRng(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); return rng(h >>> 0); }
function dayKey(d = new Date()) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function dayNo() { const d = new Date(); return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 11, 1)) / 864e5) + 1; }
function lsGet(k, d) { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v === null ? d : v; } catch (e) { return d; } }
function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

// one gesture list for the spell book, the practice and the teaching
const GESTS = [
  { k: 'shield', g: 'palm', ic: '✋', n: 'Kalkan', how: 'Elini aç, avucun kameraya baksın.' },
  { k: 'point', g: 'point', ic: '☝️', n: 'Akış ve rün', how: 'Yalnızca işaret parmağını uzat. Havada çiz.' },
  { k: 'fist', g: 'fist', ic: '✊', n: 'Güç topla', how: 'Yumruğunu sık, tut, sonra aç: patlama.' },
  { k: 'sword', g: 'sword', ic: '✌️', n: 'Bıçak halkası', how: 'İşaret ve orta parmak birlikte.' },
  { k: 'wings', g: 'three', ic: '🖖', n: 'Kanatlar', how: 'İşaret, orta ve yüzük parmağı açık, başparmak kapalı.' },
  { k: 'wall', g: 'ok', ic: '👌', n: 'Bariyer', how: 'Başparmakla işaret parmağının ucunu birleştir.' },
  { k: 'rain', g: 'thumb', ic: '👍', n: 'Yağmur', how: 'Yumruk, yalnızca başparmak yukarı.' },
  { k: 'storm', g: 'shaka', ic: '🤙', n: 'Fırtına', how: 'Başparmak ve serçe parmak açık.' },
  { k: 'palm', g: 'rock', ic: '🤘', n: 'Şekil mıknatısı', how: 'İşaret ve serçe parmak açık.' },
  { k: 'sigil', g: '', ic: '🙌', n: 'Mandala', how: 'İki elini birden aç.' },
  { k: 'beam', g: '', ic: '👉👈', n: 'Işın', how: 'İki elinle de işaret et.' },
  { k: 'two', g: '', ic: '🤲', n: 'Çekim kuyusu', how: 'İki el, başka bir şekil. Yumrukla ez, çevirerek döndür.' }
];
const GNAME = {}; for (const x of GESTS) if (x.g) GNAME[x.g] = x.ic + ' ' + x.n;
const GST = lsGet('kf-gstat', {});
let gstT = 0;
function gstat(k) { if (!k || k === 'none') return; GST[k] = (GST[k] || 0) + 1; const n = performance.now(); if (n - gstT > 4000) { gstT = n; lsSet('kf-gstat', GST); } if (PRAC.k === k) pracDone(); }

// a hand pose as numbers that do not depend on which hand, how far, or how it is turned
function handFeat(lm, vw, vh) {
  const d = (a, b) => Math.hypot((lm[a].x - lm[b].x) * vw, (lm[a].y - lm[b].y) * vh, ((lm[a].z || 0) - (lm[b].z || 0)) * vw);
  const hs = Math.max(1, d(0, 9)), f = [];
  for (const [t, m] of [[4, 2], [8, 5], [12, 9], [16, 13], [20, 17]]) f.push(d(0, t) / hs, d(m, t) / hs);
  f.push(d(4, 8) / hs, d(4, 12) / hs, d(8, 12) / hs, d(12, 16) / hs, d(16, 20) / hs, d(4, 17) / hs);
  return f;
}
// gestures the player taught: a few seconds of samples per gesture, read back with the nearest neighbours
const TEACH = { data: lsGet('kf-teach', {}), n: 0, rec: null };
function teachCount() { TEACH.n = 0; for (const k in TEACH.data) TEACH.n += TEACH.data[k].length; }
teachCount();
function teachSample(f) {
  const r = TEACH.rec, now = performance.now();
  if (now > r.until) { teachEnd(); return; }
  if (now - r.last < 60) return; r.last = now;
  (TEACH.data[r.g] = TEACH.data[r.g] || []).push(f.map(v => Math.round(v * 1000) / 1000)); r.n++;
  if (TEACH.data[r.g].length > 40) TEACH.data[r.g].splice(0, TEACH.data[r.g].length - 40);
}
function teachStart(g) {
  if (!camOn) { msg('Öğretmek için önce menüden El takibini aç.', false, 3000); return; }
  closeSheets(); TEACH.rec = { g, until: performance.now() + 3000, last: 0, n: 0 };
  tutShow(GESTS.find(x => x.g === g).ic, (GNAME[g] || g) + ' hareketini yap ve 3 saniye tut. Elini biraz çevir, yaklaştır, uzaklaştır.', 'Öğretiliyor', false);
}
function teachEnd() {
  const r = TEACH.rec; TEACH.rec = null; tutHide(); teachCount(); lsSet('kf-teach', TEACH.data);
  if (r.n < 8) msg('Elini yeterince göremedim, tekrar dene.', true, 3000);
  else { msg((GNAME[r.g] || r.g) + ' öğrenildi. Oyun artık bu hareketi senin elinden tanır.', false, 3200); bell(659.25, 0.09, 1.2); bell(880, 0.07, 1.2, 0.1); }
  bookRender();
}
function knnGesture(f) {
  const best = [];
  for (const g in TEACH.data) for (const v of TEACH.data[g]) {
    let s = 0; for (let i = 0; i < f.length; i++) { const q = f[i] - v[i]; s += q * q; }
    best.push([s, g]);
  }
  if (best.length < 5) return null;
  best.sort((a, b) => a[0] - b[0]);
  const top = best.slice(0, 5), g = top[0][1];
  if (top.filter(x => x[1] === g).length < 4 || Math.sqrt(top[0][0]) > 0.45) return null;
  const other = best.find(x => x[1] !== g);
  if (other && Math.sqrt(top[0][0]) > 0.6 * Math.sqrt(other[0])) return null;
  return g;
}

// practice from the spell book: do the shown gesture, it lights up when it lands
const PRAC = { k: '', t0: 0 };
function pracStart(k) {
  const x = GESTS.find(q => q.k === k); if (!x) return;
  closeSheets(); PRAC.k = k; PRAC.t0 = performance.now();
  tutShow(x.ic, x.n + ': ' + x.how + (camOn ? '' : ' (Kamerasız denemek için El takibini aç.)'), 'Dene', true);
  clearTimeout(PRAC.tm); PRAC.tm = setTimeout(() => { if (PRAC.k === k) { PRAC.k = ''; tutHide(); } }, 12000);
}
function pracDone() {
  const x = GESTS.find(q => q.k === PRAC.k); PRAC.k = ''; clearTimeout(PRAC.tm);
  tutShow('✨', x.n + ' tamam!', '', false); setTimeout(tutHide, 1600);
  [587.33, 739.99, 880].forEach((f, i) => bell(f, 0.08, 1.1, i * 0.08)); fxBurst(ctl.cx, ctl.cy, 0.5);
}
function openBook(tab) {
  bookRender(); closeSheets(); $('#shBook').classList.add('show'); $('#scrim').classList.add('show'); sheetOpen = true; markSheetOpen();
  if (tab) { const b = $('#shBook .tabs [data-t=' + tab + ']'); if (b) b.click(); }
}
function bookRender() {
  const el = $('#bookList'); if (!el) return;
  el.innerHTML = GESTS.map(x => `<li><b>${x.ic}</b><div><p>${x.n} <small>${(GST[x.k] || 0).toLocaleString('tr-TR')} kez</small></p><span>${x.how}</span></div><div class="bk"><button class="ghost" data-try="${x.k}">Dene</button>${x.g ? `<button class="ghost${TEACH.data[x.g] ? ' on' : ''}" data-teach="${x.g}">${TEACH.data[x.g] ? 'Yeniden öğret' : 'Öğret'}</button>` : ''}</div></li>`).join('');
}
function bookInit() {
  const sh = document.createElement('section'); sh.id = 'shBook'; sh.className = 'sheet';
  sh.innerHTML = `<header>Büyü Kitabı</header><div class="tabs"><button class="on" data-t="bkMoves">Hareketler</button><button data-t="bkHelp">Nasıl oynanır</button></div>
<div id="bkMoves" class="tab on"><p class="perf">Her hareketi dene. Oyun bir hareketini karıştırıyorsa Öğret'e bas ve 3 saniye göster: o hareket bundan sonra senin elinden tanınır.</p><ul id="bookList" class="book"></ul><div class="row"><button id="bTeachClr" class="ghost">Öğretilenleri sil</button></div></div>
<div id="bkHelp" class="tab"></div>`;
  const tpl = $('#helpTpl'); if (tpl) sh.querySelector('#bkHelp').appendChild(tpl.content.cloneNode(true));
  document.body.insertBefore(sh, $('#scrim'));
  const b = document.createElement('button'); b.id = 'bBook'; b.title = 'Büyü Kitabı';
  b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 5.5C6.5 4 9.5 4 12 6c2.5-2 5.5-2 8-.5V19c-2.5-1.5-5.5-1.5-8 .5-2.5-2-5.5-2-8-.5z"/><path d="M12 6v13.5"/></svg><span>Kitap</span>';
  $('#bar').insertBefore(b, $('#bSet'));
  b.onclick = () => { if ($('#shBook').classList.contains('show')) closeSheets(); else openBook(); };
  sh.addEventListener('click', e => { const t = e.target.closest('button'); if (!t) return; if (t.dataset.try) pracStart(t.dataset.try); else if (t.dataset.teach) teachStart(t.dataset.teach); });
  $('#bTeachClr').onclick = () => { TEACH.data = {}; teachCount(); lsSet('kf-teach', {}); bookRender(); msg('Öğretilen hareketler silindi, kurallar yine tek başına çalışıyor.', false, 2600); };
}

// what the camera sees, drawn softly; a ring fills while a new gesture is being read; a puff when it falls through
const BONES = [0, 1, 1, 2, 2, 3, 3, 4, 0, 5, 5, 6, 6, 7, 7, 8, 5, 9, 9, 10, 10, 11, 11, 12, 9, 13, 13, 14, 14, 15, 15, 16, 13, 17, 0, 17, 17, 18, 18, 19, 19, 20];
const fizz = [{ c: '', p: 0, t: 0 }, { c: '', p: 0, t: 0 }];
function handFxDraw(c, now, lw) {
  if (camOn) for (let h = 0; h < 2; h++) {
    const hs = hands[h]; if (!hs.present) { fizz[h].c = ''; continue; }
    const fresh = Math.max(0, 1 - (now - hs.seen) / 300), conf = Math.max(0.3, Math.min(1, hs.conf || 0.9));
    if (S.ghost && fresh > 0) {
      const L = hs.lmW; c.beginPath();
      for (let i = 0; i < BONES.length; i += 2) { const a = BONES[i] * 2, b = BONES[i + 1] * 2; c.moveTo(toSX(L[a]), toSY(L[a + 1])); c.lineTo(toSX(L[b]), toSY(L[b + 1])); }
      c.globalAlpha = 0.16 * fresh * conf; c.strokeStyle = magicCol[1]; c.lineWidth = lw * 1.4; c.stroke();
      c.beginPath(); for (const q of [4, 8, 12, 16, 20]) { c.moveTo(toSX(L[q * 2]) + 2.4 * lw, toSY(L[q * 2 + 1])); c.arc(toSX(L[q * 2]), toSY(L[q * 2 + 1]), 2.4 * lw, 0, TAU); }
      c.globalAlpha = 0.3 * fresh * conf; c.fillStyle = magicCol[1]; c.fill();
    }
    // the gesture being read: a ring that fills, with its name
    const F = fizz[h], reading = hs.cand && hs.cand !== hs.g && hs.candN > 0;
    if (reading) {
      const prog = Math.min(1, (now - hs.candT) / 240), x = toSX(hs.x), y = toSY(hs.y), r = toSL(0.62 * worldScale);
      c.beginPath(); c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * prog);
      c.globalAlpha = 0.55; c.strokeStyle = '#fff1c4'; c.lineWidth = lw * 2.2; c.stroke();
      if (GNAME[hs.cand]) { c.globalAlpha = 0.75 * prog; c.fillStyle = '#fff1c4'; c.font = `${Math.round(12 * fxPr)}px system-ui,sans-serif`; c.textAlign = 'center'; c.fillText(GNAME[hs.cand], x, y - r - 8 * fxPr); }
      F.c = hs.cand; F.p = prog;
    } else {
      if (F.c && F.c !== hs.g && F.p > 0.45 && now - F.t > 900) { // started to read a gesture, then lost it
        F.t = now; const x = toSX(hs.x), y = toSY(hs.y);
        for (let k = 0; k < 14; k++) { const a = Math.random() * TAU, s = (30 + Math.random() * 50) * fxPr; addSpark(x + Math.cos(a) * toSL(0.6 * worldScale), y + Math.sin(a) * toSL(0.6 * worldScale), Math.cos(a) * s, Math.sin(a) * s, 0.35, -0.2); }
        whoosh(0.06, 0.25, 1400, 600);
      }
      F.c = ''; F.p = 0;
    }
  }
  c.globalAlpha = 1;
  // the boss shows its next shot coming
  const B = game.on && game.boss;
  if (B && B.atkT < 0.75 && B.atkT > 0) {
    const u = 1 - B.atkT / 0.75, x = toSX(B.x), y = toSY(B.y), r = toSL(B.r) * (1.9 - 0.8 * u);
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.globalAlpha = 0.25 + 0.5 * u; c.strokeStyle = '#ff5a7a'; c.lineWidth = lw * (1.5 + 2.5 * u); c.stroke(); c.globalAlpha = 1;
    if (!B.tel) { B.tel = true; swell([220, 233.08], 0.06, 0.7); whoosh(0.12, 0.7, 300, 1800); }
  } else if (B) B.tel = false;
  // daily run: the ghost of your best try today
  if (game.on && game.daily && game.phase === 'play') {
    const s = Math.floor(game.t); if (s > (game.traceS ?? -1)) { game.traceS = s; game.trace.push(game.score); }
    if (game.ghost && game.ghost.length) {
      const gs = game.ghost[Math.min(game.ghost.length - 1, s)], d = game.score - gs;
      c.globalAlpha = 0.85; c.fillStyle = d >= 0 ? '#7dffb0' : '#ff9a9a'; c.font = `${Math.round(13 * fxPr)}px system-ui,sans-serif`; c.textAlign = 'center';
      c.fillText('Hayalet ' + (d >= 0 ? '+' : '') + d.toLocaleString('tr-TR'), fxc.width / 2, fxc.height - 26 * fxPr); c.globalAlpha = 1;
    }
  }
  // gentle rest reminder after a long stretch with the arms up
  if (camOn && nHands) { FATIG.on += 1 / 60; if (FATIG.on > 540 && now - FATIG.told > 600000) { FATIG.told = now; FATIG.on = 0; msg('Kollarını bir dakika indirip dinlendir. Dirsekler aşağıda, eller göğüs hizasında oynamak daha az yorar.', false, 6000); } }
  else FATIG.on = Math.max(0, FATIG.on - 1 / 30);
}
const FATIG = { on: 0, told: -1e9 };

// the two signature moments: a portal opening and the mandala
function signature(x, y, col) {
  FX.slow = Math.max(FX.slow, 0.4); FX.flash = Math.max(FX.flash, 0.22); shock(x, y, 2.2 * worldScale, col, 0.9);
  const sx = toSX(x), sy = toSY(y);
  for (let k = 0; k < 48; k++) { const a = k / 48 * TAU, s = (90 + Math.random() * 120) * fxPr; addSpark(sx, sy, Math.cos(a) * s, Math.sin(a) * s, 0.7 + Math.random() * 0.4, 0.15); }
  swell([146.83, 220, 293.66, 369.99], 0.09, 1.8); bell(587.33, 0.08, 1.6, 0.05); bell(880, 0.06, 1.6, 0.15);
}

// a failed rune: the line crumbles and says so once in a while
function runeFizzle() {
  const tr = rune.trail; for (let i = 0; i < tr.length; i += 2) { addSpark(toSX(tr[i].x), toSY(tr[i].y), (Math.random() - 0.5) * 40 * fxPr, 20 * fxPr, 0.5, 0.4); }
  whoosh(0.08, 0.4, 900, 300); crackle(0.04, 0.25, 8, -1);
  const n = performance.now(); if (n - (rune.fzT || 0) > 15000) { rune.fzT = n; chip('Rün tanınmadı · daha büyük ve köşeli çiz'); }
}

// health overlay: frame rate, slow frames, hand tracking time and which engine runs it
function hudTick() {
  let el = $('#hud'); const on = S.debug || /[?&]debug/.test(location.search);
  if (!on) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'hud'; el.className = 'hud'; document.body.appendChild(el); }
  el.textContent = `${Math.round(perf.fps)} fps · yavaş kare ${Math.round(perf.p90)} ms · ${count} parçacık · ×${pr.toFixed(2)}${bloomOn() ? ' · ışıma' : ''}${HT.del ? ` · el ${HT.del} ${Math.round(HT.ms)} ms (açılış ${(HT.initMs / 1000).toFixed(1)} sn)` : camOn ? ' · el yükleniyor' : ''}`;
}

// daily: the same seed for everyone today, one official try, a streak, a share card
function dailyStart() {
  game.daily = true; GR = seedRng('taarruz-' + dayKey()); game.trace = []; game.traceS = -1;
  const D = lsGet('kf-daily', {}); game.ghost = D.ghostDay === dayKey() ? D.ghost : null;
  game.dailyOfficial = D.offDay !== dayKey();
}
function dailyOver() {
  const D = lsGet('kf-daily', {}), today = dayKey(), y = new Date(); y.setDate(y.getDate() - 1);
  let note = '';
  if (game.dailyOfficial) {
    D.streak = D.offDay === dayKey(y) ? (D.streak || 0) + 1 : 1; D.offDay = today; D.offScore = game.score;
    note = 'Resmi deneme kaydedildi · 🔥 ' + D.streak + ' gün seri';
  } else note = 'Antrenman denemesi · bugünün resmi skoru ' + (D.offScore || 0).toLocaleString('tr-TR');
  if (D.ghostDay !== today || game.score > (D.ghostScore || 0)) { D.ghostDay = today; D.ghost = game.trace; D.ghostScore = game.score; }
  lsSet('kf-daily', D);
  const txt = `TAARRUZ Günlük #${dayNo()} – ${(D.offDay === today ? D.offScore : game.score).toLocaleString('tr-TR')} puan – 🔥 ${D.streak || 1} gün seri`;
  $('#goRank').textContent = 'Günlük #' + dayNo() + ' · ' + note;
  let b = $('#goShare'); if (!b) { b = document.createElement('button'); b.id = 'goShare'; b.className = 'ghost'; $('#goAgain').parentNode.appendChild(b); }
  b.textContent = 'Paylaş'; b.style.display = '';
  b.onclick = async () => { try { if (navigator.share) await navigator.share({ text: txt }); else { await navigator.clipboard.writeText(txt); msg('Sonuç kopyalandı.', false, 1800); } } catch (e) {} };
}

// one tap diagnostics: everything needed to tune the game on this exact phone, ready to paste into a message
const ERRLOG = [];
function diagText() {
  const st = snd.ctx ? snd.ctx.state : 'yok';
  let as = ''; try { as = navigator.audioSession ? navigator.audioSession.type : 'desteklenmiyor'; } catch (e) {}
  return [
    'TAARRUZ tanı · ' + new Date().toLocaleString('tr-TR'),
    'sürüm: ' + VERSION + ' · ' + navigator.userAgent,
    'ekran: ' + W + '×' + H + ' · piksel oranı ' + (devicePixelRatio || 1) + ' · çizim ×' + pr.toFixed(2) + ' · ' + (renderer ? '3D ' + selfTest : 'sade mod'),
    'kare: ' + Math.round(perf.fps) + ' fps · yavaş kare ' + Math.round(perf.p90) + ' ms · ekran ' + perf.refresh + ' Hz · ' + count + ' parçacık · ışıma ' + (bloomOn() ? 'açık' : 'kapalı'),
    'el: ' + (camOn ? 'açık' : 'kapalı') + ' · motor ' + (HT.del || '-') + (HW.ready ? ' · ayrı iş parçacığı' : HW.dead ? ' · ana iş parçacığı' : '') + (HT.want === 1 ? ' · tek el' : '') + (HT.small ? ' · küçük kamera' : '') + ' · kare başı ' + Math.round(HT.ms) + ' ms · açılış ' + (HT.initMs / 1000).toFixed(1) + ' sn · eller ' + nHands + ' · öğretilen ' + TEACH.n,
    'ses: ' + st + ' · oturum ' + as + ' · efekt ' + S.vol + ' · müzik ' + S.music + ' · oyun müziği ' + S.gmus,
    'el ayarı: eller ' + S.hand + ' · hassasiyet ' + S.sens + ' · halkalar ' + S.magic + ' · hayalet ' + S.ghost,
    'ayar: akıcılık ' + S.flow + ' · yoğunluk ' + S.density + ' · boy ' + S.size + ' · parlaklık ' + S.glow + ' · hassasiyet ' + S.sens,
    'kare içi: el ' + PT.det.toFixed(1) + ' ms · hareket ' + PT.sim.toFixed(1) + ' ms · 3D ' + PT.gl.toFixed(1) + ' ms · büyü katmanı ' + PT.fx.toFixed(1) + ' ms · ölçümler ' + JSON.stringify(lsGet('kf-delms', {})),
    'hatalar: ' + (ERRLOG.length ? ERRLOG.slice(-5).join(' | ') : 'yok')
  ].join('\n');
}
window.addEventListener('error', e => { ERRLOG.push(String(e.message).slice(0, 120)); });
window.addEventListener('unhandledrejection', e => { ERRLOG.push(String((e.reason && e.reason.message) || e.reason).slice(0, 120)); });
function diagInit() {
  const b = $('#bDiag'); if (!b) return;
  b.onclick = async () => {
    const t = diagText();
    try { await navigator.clipboard.writeText(t); msg('Tanı raporu kopyalandı. Sohbete yapıştırıp gönderebilirsin.', false, 3200); }
    catch (e) { try { if (navigator.share) await navigator.share({ text: t }); } catch (e2) { msg(t, false, 12000); } }
  };
}
// test hook: plays every sound once; returns 'ok' or the first error
window.__sndTest = () => {
  const list = [() => whoosh(), () => crackle(), () => boom(), () => swell([220, 330]), () => choir([220, 330]), () => bell(440), () => chime(3), () => glass(), () => whirr(), () => zap(), () => rainfall(), () => blades(),
    portalSound, portalClose, levelSound, lifeSound, bossSound, powerSound, superSound, boltSound, overSound, slashSound, bindSound, arrowSound, arrowHitSound, zapSound, cutSound, windSound, pillarSound, () => releaseSound(0.8)];
  for (const k of RK) list.push(() => runeOkSound(k, 1, true));
  for (const k of ['shield', 'sigil', 'point', 'sword', 'rain', 'wall', 'wings', 'storm', 'beam', 'fist', 'palm', 'two']) list.push(() => { snd.last = {}; snd.lastAny = -9; soundForMode(k, 'none'); });
  try { for (const f of list) f(); chargeStop(); return 'ok'; } catch (e) { return String(e && e.message || e); }
};
