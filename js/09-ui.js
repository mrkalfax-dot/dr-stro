// TAARRUZ · ui (classic script; shares the page's top-level names with the other js/ files, loaded in order)
'use strict';
// ---------------------------------------------------------------- UI wiring
let keepShape = null, keepPal = null, gmReopen = false;
function markSheetOpen() { document.body.classList.toggle('sheetOpen', !!document.querySelector('.sheet.show')); }
function closeSheets() {
  if (gmReopen) { gmReopen = false; if (game.phase === 'menu') $('#gameStart').classList.add('show'); } document.querySelectorAll('.sheet.show').forEach(s => s.classList.remove('show')); $('#scrim').classList.remove('show'); setTimeout(markSheetOpen, 0); document.body.classList.remove('tuning'); sheetOpen = false; }
function toggleSheet(id) {
  const s = $(id), open = s.classList.contains('show'); closeSheets();
  if (!open) { s.classList.add('show'); $('#scrim').classList.add('show'); sheetOpen = true; }
  markSheetOpen();
}
// ---------------------------------------------------------------- first run tutorial and hand calibration
// three short steps with pictures only: show the hand, close and open it, draw the V rune. Skippable, replayable from Ayar
const tut = { on: false, step: 0, t0: 0, seen: 0, done: 0, touchMode: false };
const TUT = [
  { ic: '✋', tx: 'Elini kameraya göster', txT: 'Ekrana dokun ve parmağını gezdir' },
  { ic: '✊ ➜ ✋', tx: 'Elini kapat, biraz tut, sonra aç', txT: 'Ekrana basılı tut, sonra bırak' },
  { ic: '☝️', tx: 'Havaya bu şekli çiz', txT: 'Parmağınla bu şekli çiz' }
];
function tutEl() {
  let el = $('#tut');
  if (!el) {
    el = document.createElement('div'); el.id = 'tut'; el.className = 'tut';
    el.innerHTML = '<div class="tutBox"><b class="tutIc"></b><p class="tutTx"></p><div><small class="tutN"></small><button class="ghost tutSkip">Geç</button></div></div>';
    document.body.appendChild(el);
    el.querySelector('.tutSkip').onclick = () => { if (calib.on) calibEnd(true); else tutEnd(true); };
  }
  return el;
}
function tutShow(ic, tx, n, skip = true) {
  const el = tutEl(); el.querySelector('.tutIc').textContent = ic; el.querySelector('.tutTx').textContent = tx;
  el.querySelector('.tutN').textContent = n; el.querySelector('.tutSkip').style.display = skip ? '' : 'none'; el.classList.add('show');
}
function tutHide() { const el = $('#tut'); if (el) el.classList.remove('show'); }
function tutMaybe() { let seen = true; try { seen = !!localStorage.getItem('kf-tut8'); } catch (e) {} if (seen) return false; tutStart(false); return true; }
function tutStart(touchMode) { if (calib.on) return; tut.on = true; tut.step = 0; tut.seen = 0; tut.done = 0; tut.touchMode = touchMode; tutStep(); }
function tutStep() { const s = TUT[tut.step]; tut.t0 = performance.now(); tutShow(s.ic, tut.touchMode ? s.txT : s.tx, (tut.step + 1) + ' / ' + TUT.length); }
function tutNext() {
  bell(587.33 * NOTE(tut.step * 2), 0.07, 0.9); swell([293.66, 440], 0.05, 0.8);
  if (++tut.step >= TUT.length) { tut.on = false; tut.done = performance.now(); tutShow('✨', 'Hazırsın. Diğer şekiller Hareket bölümünde.', '', false); setTimeout(tutHide, 2600); try { localStorage.setItem('kf-tut8', '1'); } catch (e) {} }
  else tutStep();
}
function tutEnd(skipped) { tut.on = false; tutHide(); try { localStorage.setItem('kf-tut8', '1'); } catch (e) {} if (skipped) msg('Tanıtımı Ayar bölümünden yeniden açabilirsin.', false, 2600); }
function tutHit(ev) { if (!tut.on || performance.now() - tut.t0 < 400) return; if ((tut.step === 1 && ev === 'burst') || (tut.step === 2 && ev === 'rune')) tutNext(); }
// drawn on the spell layer every frame: step checks, the dashed V to trace, and the calibration frame
function tutDraw(c, now, lw) {
  const w = fxc.width, h = fxc.height;
  if (calib.on && calib.n) {
    const x0 = calib.x0 * w, x1 = calib.x1 * w, y0 = calib.y0 * h, y1 = calib.y1 * h;
    c.beginPath(); c.rect(x0, y0, Math.max(2, x1 - x0), Math.max(2, y1 - y0)); glowStroke(c, '#ffd27a', 0.7, lw * 1.6);
    const u = Math.min(1, (now - calib.t0) / CALIB_MS); c.beginPath(); c.arc(w / 2, h * 0.5, 26 * fxPr, -Math.PI / 2, -Math.PI / 2 + TAU * u); glowStroke(c, '#ffffff', 0.8, lw * 2);
  }
  if (!tut.on) return;
  if (tut.step === 0) {
    const ok = tut.touchMode ? touch.active : (hands[0].present || hands[1].present);
    if (ok) { tut.seen += 16; if (tut.seen > 600) tutNext(); } else tut.seen = Math.max(0, tut.seen - 8);
  } else if (tut.step === 2) {
    const s = Math.min(w, h) * 0.17, cx = w / 2, cy = h * 0.42, P = RUNES.v.p;
    c.beginPath(); pathRune(c, 'v', cx, cy, s * 2); c.setLineDash([8 * fxPr, 10 * fxPr]); c.lineDashOffset = -time * 40 * fxPr; glowStroke(c, RUNES.v.c, 0.55, lw * 2); c.setLineDash([]);
    const u = (time * 0.55) % 1, seg = u < 0.5 ? 0 : 2, v = (u < 0.5 ? u : u - 0.5) * 2;
    const px = cx + (P[seg] + (P[seg + 2] - P[seg]) * v) * s * 2, py = cy - (P[seg + 1] + (P[seg + 3] - P[seg + 1]) * v) * s * 2;
    c.beginPath(); c.arc(px, py, 7 * fxPr, 0, TAU); glowStroke(c, '#ffffff', 0.9, lw * 2);
  }
}
const CALIB_MS = 4500;
const calib = { on: false, t0: 0, x0: 1, x1: 0, y0: 1, y1: 0, n: 0 };
function calibSample(x, y) { calib.x0 = Math.min(calib.x0, x); calib.x1 = Math.max(calib.x1, x); calib.y0 = Math.min(calib.y0, y); calib.y1 = Math.max(calib.y1, y); calib.n++; }
function calibStart() {
  if (!camOn) { msg('El ayarı için önce menüdeki El takibi düğmesiyle kamerayı aç.', false, 3500); return; }
  closeSheets(); if (tut.on) tutEnd(false);
  Object.assign(calib, { on: true, t0: performance.now(), x0: 1, x1: 0, y0: 1, y1: 0, n: 0 });
  tutShow('↔ ↕', 'Elini rahatça gidebildiği kadar sağa, sola, yukarı ve aşağı gezdir', 'El ayarı');
  clearTimeout(calib.tm); calib.tm = setTimeout(() => calibEnd(false), CALIB_MS);
}
function calibEnd(cancel) {
  if (!calib.on) return; calib.on = false; clearTimeout(calib.tm); tutHide();
  if (cancel) return;
  if (calib.n < 20) { msg('Elini yeterince göremedim, hassasiyet değişmedi.', true, 3500); return; }
  const ex = Math.max(Math.abs(2 * calib.x0 - 1), Math.abs(2 * calib.x1 - 1)), ey = Math.max(Math.abs(1 - 2 * calib.y0), Math.abs(1 - 2 * calib.y1));
  S.sens = Math.round(Math.max(0.8, Math.min(2, 0.92 / Math.max(0.3, Math.min(ex, ey)))) * 20) / 20;
  hands.forEach(hh => { hh.fx.reset(); hh.fy.reset(); hh.ftx.reset(); hh.fty.reset(); });
  save(); if (uiSync) uiSync(); bell(659.25, 0.08, 1.1);
  msg('El ayarı kaydedildi. Hassasiyet %' + Math.round(S.sens * 100) + '. Ayar bölümünden değiştirebilirsin.', false, 3600);
}
let uiSync = null;
const HAND_LBL = { both: 'Eller: ikisi de', one: 'Eller: yalnızca biri', right: 'Eller: yalnızca sağ', left: 'Eller: yalnızca sol' };
function markRuneIcons() { const ks = ['v', 'a', 'z', 'h', 'i', 's']; document.querySelectorAll('.gmRunes svg path').forEach((pth, j) => { if (ks[j]) pth.style.stroke = RUNES[ks[j]].c; }); }

function buildUI() {
  $('#shapeGrid').innerHTML = SHAPES.map((s, i) => `<button data-i="${i}">${s.name}</button>`).join('');
  $('#palGrid').innerHTML = PALETTES.map((p, i) => `<button data-i="${i}"${p.need && badgesHave().length < p.need ? ' class="lock"' : ''}><i style="background:conic-gradient(${p.c.concat(p.c[0]).join(',')})"></i>${p.need && badgesHave().length < p.need ? '🔒 ' : ''}${p.name}</button>`).join('');
  $('#typeGrid').innerHTML = PTYPES.map((n, i) => `<button data-i="${i}">${n}</button>`).join('');
  const markShape = () => {
    const cur = S.morph ? morph.cur : -1;
    document.querySelectorAll('#shapeGrid button').forEach(b => { const i = +b.dataset.i; b.classList.toggle('on', S.shapes.includes(i)); b.classList.toggle('now', i === cur); });
    $('#shapeName').textContent = S.morph ? SHAPES[morph.cur].name : S.shapes.length > 1 ? 'Karışım' : SHAPES[S.shape].name;
    const m = $('#bShuf'); m.classList.toggle('on', !!S.shuf); m.textContent = S.shuf ? 'Karıştır açık · 8 saniyede bir yeni şekiller' : 'Karıştır';
  };
  const markPal = () => {
    document.querySelectorAll('#palGrid button').forEach(b => b.classList.toggle('on', S.pals.includes(+b.dataset.i)));
    document.querySelectorAll('#typeGrid button').forEach(b => b.classList.toggle('on', S.types.includes(+b.dataset.i)));
    const m = $('#bPshuf'); m.classList.toggle('on', !!S.pshuf); m.textContent = S.pshuf ? 'Karıştır açık · 8 saniyede bir yeni renkler' : 'Karıştır';
  };
  const pick = (key, i) => {
    if (S.pshuf) { S.pshuf = false; S.mix = false; keepPal = null; S.types = S.types.slice(0, 1); S.pals = S.pals.slice(0, 1); }
    if (key === 'pals' && PALETTES[i].need && badgesHave().length < PALETTES[i].need) { msg(PALETTES[i].name + ' ' + PALETTES[i].need + ' rozetle açılır. Şu an ' + badgesHave().length + ' rozetin var.', false, 3000); return; }
    let a = S[key];
    if (!S.mix) a = [i];
    else if (a.includes(i)) { if (a.length > 1) a = a.filter(x => x !== i); }
    else a = a.concat(i);
    S[key] = a; if (key === 'pals') S.palette = a[0];
    applyPalette(); markPal(); save();
  };
  const shuffle = (n, k) => { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, k); };
  $('#typeGrid').addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick('types', +b.dataset.i); });
  shufPal = () => { S.mix = true; S.types = shuffle(PTYPES.length, 2); S.pals = shuffle(PALETTES.length, 8).filter(i => !PALETTES[i].need || badgesHave().length >= PALETTES[i].need).slice(0, 3); S.palette = S.pals[0]; applyPalette(); markPal(); };
  shufShape = () => { S.smix = true; S.morph = false; S.shapes = shuffle(SHAPES.length, 2 + (Math.random() * 2 | 0)); S.shape = S.shapes[0]; morph.cur = S.shape; lastF.fill(-1); ctl.energy = Math.max(ctl.energy, 1); markShape(); };
  $('#bPshuf').onclick = () => {
    S.pshuf = !S.pshuf;
    if (S.pshuf) { keepPal = { palette: S.palette, pals: S.pals.slice(), types: S.types.slice() }; shufPal(); whoosh(0.25, 0.6, 500, 2200); }
    else {
      S.mix = false;
      if (keepPal) { S.types = keepPal.types.slice(); S.pals = keepPal.pals.slice(); S.palette = keepPal.palette; keepPal = null; }
      else { S.types = S.types.slice(0, 1); S.pals = S.pals.slice(0, 1); S.palette = S.pals[0]; }
      applyPalette();
    }
    markPal(); save(); shuf.t = 0;
  };
  $('#bGame').onclick = () => { closeSheets(); gameToggle(!game.on); };
  markShape(); markPal();
  $('#shapeGrid').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i;
    S.shuf = false; S.smix = false; S.morph = false; keepShape = null; setShape(i);
    markShape();
  });
  $('#bShuf').onclick = () => {
    S.shuf = !S.shuf;
    if (S.shuf) { keepShape = { shape: S.shape, shapes: S.shapes.slice() }; shufShape(); whoosh(0.25, 0.6, 500, 2200); }
    else { S.smix = false; if (keepShape) { S.shapes = keepShape.shapes.slice(); setShape(keepShape.shape); keepShape = null; } else setShape(S.shapes[0]); }
    markShape(); save(); shuf.t = 0;
  };
  $('#palGrid').addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick('pals', +b.dataset.i); });
  window.__markShape = markShape;

  // settings: each slider says what it does, shows its value, and the sheet fades away while you drag so you see the effect live
  const pct = v => Math.round(v * 100) + '%', offPct = v => v > 0 ? Math.round(v * 100) + '%' : 'Kapalı';
  const FMT = { bloom: offPct, density: v => Math.round(v).toLocaleString('tr-TR'), size: pct, glow: pct, speed: pct, magic: offPct, sparks: offPct, space: offPct, vol: offPct, music: offPct, gmus: offPct, sens: pct, flow: pct };
  const sets = [...document.querySelectorAll('#shSet .set')];
  window.syncSets = () => syncSliders();
  const syncSliders = () => sets.forEach(lb => { const k = lb.dataset.k, inp = lb.querySelector('input'), v = k === 'density' && !renderer ? Math.min(S.density, 3000) : +S[k]; inp.value = v; lb.querySelector('b').textContent = FMT[k](v); });
  let tuneT = 0, prevT = 0;
  const tuneOn = lb => { clearTimeout(tuneT); document.body.classList.add('tuning'); sets.forEach(x => x.classList.toggle('active', x === lb)); };
  const tuneOff = () => { clearTimeout(tuneT); tuneT = setTimeout(() => { document.body.classList.remove('tuning'); sets.forEach(x => x.classList.remove('active')); }, 900); };
  sets.forEach(lb => {
    const k = lb.dataset.k, inp = lb.querySelector('input');
    inp.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') tuneOn(lb); });
    inp.addEventListener('input', () => {
      tuneOn(lb);
      S[k] = +inp.value; lb.querySelector('b').textContent = FMT[k](S[k]);
      const now = performance.now();
      if (k === 'density') { if (!renderer) S.density = Math.min(S.density, 3000); spawnTo(S.density); count = Math.min(S.density, MAX); perf.lastChange = now; }
      if (k === 'vol') { setVolume(S.vol); if (now - prevT > 260) { prevT = now; whoosh(0.3, 0.35, 900, 2600); crackle(0.12, 0.3, 14, 1); } }
      if (k === 'music') setMusic(S.music);
      if (k === 'magic' || k === 'sparks') FX.preview = now + 1600;
      if (k === 'speed' || k === 'size' || k === 'glow') ctl.energy = Math.max(ctl.energy, 0.6);
      if (k === 'bloom') { bloomAuto = true; bloomOffs = 0; ctl.energy = Math.max(ctl.energy, 0.6); FX.preview = now + 1600; }
      if (k === 'sens' && camOn) hands.forEach(h => { h.fx.reset(); h.fy.reset(); h.ftx.reset(); h.fty.reset(); });
      save();
    });
    for (const ev of ['change', 'pointerup', 'pointercancel', 'touchend']) inp.addEventListener(ev, tuneOff);
  });
  syncSliders(); uiSync = syncSliders;
  if (!renderer) $('#shSet [data-k=density] input').max = 3000;
  const markToggles = window.markToggles = () => { $('#bMcol').textContent = S.mcol ? 'Büyü rengi: parçacıklarla aynı' : 'Büyü rengi: ateş turuncusu'; $('#bShake').textContent = S.shake ? 'Sarsıntı ve titreşim açık' : 'Sarsıntı ve titreşim kapalı'; $('#bShake').classList.toggle('on', !!S.shake);
    const bh = $('#bHand'); if (bh) { bh.textContent = HAND_LBL[S.hand]; bh.classList.toggle('on', S.hand !== 'both'); }
    const bc = $('#bCvd'); if (bc) { bc.textContent = S.cvd ? 'Renk dostu büyü renkleri açık' : 'Renk dostu büyü renkleri kapalı'; bc.classList.toggle('on', S.cvd); }
    const bs = $('#bSilent'); if (bs) { bs.textContent = S.silent ? 'Sessiz modda da çal: açık' : 'Sessiz modda da çal: kapalı'; bs.classList.toggle('on', S.silent); }
    const bgh = $('#bGhost'); if (bgh) { bgh.textContent = S.ghost ? 'Hayalet el açık' : 'Hayalet el kapalı'; bgh.classList.toggle('on', S.ghost); }
    const bd = $('#bDebug'); if (bd) { bd.textContent = S.debug ? 'Performans göstergesi açık' : 'Performans göstergesi kapalı'; bd.classList.toggle('on', !!S.debug); }
    markRuneIcons(); };
  if ($('#bSilent')) $('#bSilent').onclick = () => { S.silent = !S.silent; save(); markToggles(); setAudioSession(); msg(S.silent ? 'iPhone sessiz moddayken de ses çalar. Bu sırada başka uygulamadaki müzik durur.' : 'Sessiz anahtar sesi kapatır, başka uygulamadaki müzik çalmaya devam eder.', false, 3600); };
  if ($('#bGhost')) $('#bGhost').onclick = () => { S.ghost = !S.ghost; save(); markToggles(); };
  if ($('#bDebug')) $('#bDebug').onclick = () => { S.debug = !S.debug; save(); markToggles(); hudTick(); };
  $('#bMcol').onclick = () => { S.mcol = S.mcol ? 0 : 1; save(); markToggles(); FX.preview = performance.now() + 1600; };
  $('#bShake').onclick = () => { S.shake = !S.shake; save(); markToggles(); if (S.shake) fxBurst(ctl.cx, ctl.cy, 0.4); };
  if ($('#bHand')) $('#bHand').onclick = () => { const o = ['both', 'one', 'right', 'left']; const was = S.hand === 'one' ? 1 : 2; S.hand = o[(o.indexOf(S.hand) + 1) % o.length]; save(); markToggles();
    if (camOn && (landmarker || HW.ready) && (S.hand === 'one' ? 1 : 2) !== was) rebuildHands('', S.hand === 'one' ? 'Tek el aranıyor: daha akıcı.' : 'İki el aranıyor.');
    msg(S.hand === 'both' ? 'İki el de takip edilir.' : S.hand === 'one' ? 'Yalnızca kameraya en yakın el takip edilir.' : 'Yalnızca ' + (S.hand === 'right' ? 'sağ' : 'sol') + ' elin takip edilir.', false, 2400); };
  if ($('#bCvd')) $('#bCvd').onclick = () => { S.cvd = !S.cvd; applyCvd(); save(); markToggles(); msg(S.cvd ? 'Büyü renkleri renk körlüğünde de ayırt edilebilen renklere geçti. Görünüm bölümünde Renk dostu paleti de var.' : 'Büyü renkleri eski haline döndü.', false, 3200); };
  if ($('#bCalib')) $('#bCalib').onclick = () => calibStart();
  if ($('#bTut')) $('#bTut').onclick = () => { closeSheets(); tutStart(!camOn); };
  markToggles();

  $('#bCam').onclick = async () => { closeSheets(); if (camOn) { camPause(); msg('El takibi kapandı.', false, 1800); } else await startCamera(); };
  $('#bMenu').onclick = () => { const open = document.body.classList.toggle('menu'); if (!open) closeSheets(); };
  $('#bPal').onclick = () => toggleSheet('#shPal');
  $('#bSet').onclick = () => toggleSheet('#shSet');
  // tabs inside a sheet
  document.addEventListener('click', e => { const b = e.target.closest('.tabs button'); if (!b) return; const bar = b.parentNode, sh = b.closest('.sheet') || bar.parentNode;
    bar.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); sh.querySelectorAll(':scope > .tab').forEach(t => t.classList.toggle('on', t.id === b.dataset.t)); });
  $('#scrim').addEventListener('pointerdown', closeSheets);
  const fsOK = document.fullscreenEnabled || document.webkitFullscreenEnabled;
  $('#bFs').onclick = () => {
    if (!fsOK) { msg('iPhone’da tam ekran için Paylaş > Ana Ekrana Ekle ile aç.', false, 4500); return; }
    const d = document, el = d.documentElement;
    if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
    else { const p = (el.requestFullscreen || el.webkitRequestFullscreen).call(el); if (p && p.catch) p.catch(() => {}); }
  };
  $('#bReset').onclick = () => {
    S = { ...DEF }; if (RM) { S.shake = false; S.bloom = 0.3; } bloomAuto = true; bloomOffs = 0; applyCvd(); fixLooks(); fixShapes(); save(); syncSliders(); markToggles(); applyPalette(); markPal(); setShape(0); markShape();
    count = Math.min(S.density, renderer ? MAX : 3000); ctl.roll = 0; ctl.rollV = 0; touch.scale = 1; scatter(); setVolume(S.vol); setMusic(S.music); msg('Ayarlar varsayılana döndü.', false, 1500);
  };
  $('#goAgain').onclick = () => { hideGameOver(); gameStart(game.pick); };
  $('#goModes').onclick = () => showGameMenu();
  $('#goClose').onclick = () => gameToggle(false);
  $('#gmList').addEventListener('click', e => { const b = e.target.closest('button'); if (b) gameStart(b.dataset.m); });
  $('#gmClose').onclick = () => gameToggle(false);
  $('#gmHow').onclick = () => { $('#gameStart').classList.remove('show'); gmReopen = true; openBook('bkHelp'); };
  $('#goCam').onclick = async () => { $('#intro').classList.add('hide'); const ok = await startCamera(); if (ok && !tut.on) setTimeout(() => { if (!localStorage.getItem('kf-help7')) { openBook('bkHelp'); try { localStorage.setItem('kf-help7', '1'); } catch (e) {} } }, 400); };
  $('#goTouch').onclick = () => { $('#intro').classList.add('hide'); msg('Sürükle, basılı tut, çift dokun.', false, 3000); };

  addEventListener('pointerdown', onDown, { passive: true });
  addEventListener('pointermove', onMove, { passive: true });
  addEventListener('pointerup', onUp); addEventListener('pointercancel', onUp);
  const KEYS = { '1': 'shield', '2': 'rain', '3': 'throw', '4': 'wall', '5': 'wings', '6': 'storm', '7': 'fist', '8': 'sigil', k: 'shield', m: 'sigil', r: 'rain', t: 'throw', b: 'wall', w: 'wings', f: 'storm', g: 'sword', y: 'fist' };
  addEventListener('keydown', e => {
    if (e.target && e.target.tagName === 'INPUT') return;
    lastInteract = performance.now(); document.body.classList.remove('idle');
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { setShape((S.shape + (e.key === 'ArrowRight' ? 1 : SHAPES.length - 1)) % SHAPES.length); markShape(); }
    else if (e.key === ' ') { e.preventDefault(); if (!e.repeat) { nova(); fxBurst(ctl.cx, ctl.cy, 0.6); releaseSound(0.6); } }
    else if (e.key === '9' || e.key.toLowerCase() === 'p') { if (!e.repeat) spawnPortal(ctl.cx + (Math.random() - 0.5) * 2 * worldScale, ctl.cy + (Math.random() - 0.5) * 1.4 * worldScale, (0.7 + Math.random() * 0.6) * worldScale); }
    else if (e.key === '0') { if (!e.repeat) gameToggle(!game.on); }
    else if (e.key === 'Escape') { if (game.on && game.phase === 'play') { game.paused = !game.paused; game.autoP = false; } else if (game.on && (game.phase === 'menu' || game.phase === 'over')) gameToggle(false); }
    else if (e.key === 'Enter' && game.on && (game.phase === 'menu' || game.phase === 'over')) { e.preventDefault(); gameStart(); }
    else if (e.key === 'Backspace' || e.key === 'Delete') { runeCancel(performance.now()); }
    else if (RKEY[e.key.toLowerCase()]) { if (!e.repeat) castRune(RKEY[e.key.toLowerCase()], ctl.cx, ctl.cy); }
    else { const k = KEYS[e.key.toLowerCase()]; if (k === 'throw') { if (!e.repeat) throwLaunch(ctl.cx, ctl.cy, (Math.random() - 0.5) * 0.6, 1, 0.8, true); } else if (k) { kb.key = k; kb.until = performance.now() + (e.repeat ? 400 : 2600); } }
  });
  document.addEventListener('gesturestart', e => e.preventDefault());
  setInterval(() => { if (!camOn && performance.now() - lastInteract > 8000 && $('#intro').classList.contains('hide')) document.body.classList.add('idle'); }, 2000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && landmarker && camOn) { HT.lost = HT.lost || false; lastVideoTime = -1; } if (stream) stream.getVideoTracks().forEach(t => { t.enabled = !document.hidden; }); if (document.hidden) { last = 0; chargeStop(); if (game.on && game.phase === 'play') game.paused = true; if (snd.ctx) snd.ctx.suspend().catch(() => {}); } else if (snd.ctx && (S.vol > 0 || S.music > 0)) audioUnlock(); });
  for (const ev of ['pointerdown', 'touchend', 'click', 'keydown']) addEventListener(ev, audioUnlock, { capture: true, passive: true });
}

function setShape(i) {
  S.shape = i; S.shapes = [i]; morph.cur = i; morph.t = 0; save(); lastF.fill(-1); ctl.energy = Math.max(ctl.energy, 0.9);
  whoosh(0.35, 0.7, 500, 2000);
}
function scatter() { for (let i = 0; i < MAX * 3; i++) vel[i] += (Math.random() - 0.5) * 18 * worldScale; }
function spawnTo(n) {
  // new particles appear around the current centre instead of a stale position
  for (let i = count; i < Math.min(n, MAX); i++) {
    const j = i * 3; pos[j] = ctl.cx + (Math.random() - 0.5) * 0.5; pos[j + 1] = ctl.cy + (Math.random() - 0.5) * 0.5; pos[j + 2] = (Math.random() - 0.5) * 0.5;
    vel[j] = (Math.random() - 0.5) * 6; vel[j + 1] = (Math.random() - 0.5) * 6; vel[j + 2] = (Math.random() - 0.5) * 6;
  }
}

function onResize() {
  computeView(); updateVideoScale();
  if (renderer) { camera.aspect = W / H; camera.updateProjectionMatrix(); renderer.setSize(W, H); }
  else if (ctx2d) resize2D();
  fxResize();
}
addEventListener('resize', onResize);
addEventListener('orientationchange', () => setTimeout(onResize, 250));
addEventListener('pagehide', e => { if (!e.persisted) stopCamera(); });
