// TAARRUZ · game (classic script; shares the page's top-level names with the other js/ files, loaded in order)
'use strict';
// ---------------------------------------------------------------- game v8: waves, bosses, power-ups, a super meter and three modes
const GMODES = {
  adv: { name: 'Macera', desc: 'Dalga dalga mühürler gelir, her beşinci dalgada bir boss çıkar. Üç canın var.' },
  time: { name: 'Zamana karşı', desc: '90 saniyede en yüksek skoru yap. Altın mühürler ve kum saatleri süre kazandırır.' },
  surv: { name: 'Hayatta kal', desc: 'Karanlık küreler hiç durmaz ve gittikçe hızlanır. Kalkanınla dayan.' },
  daily: { name: 'Günlük', desc: 'Bugün herkes aynı dalgaları ve aynı bossu görür. Günün ilk denemesi resmidir, her gün oynayıp serini koru.' },
  rune: { name: 'Rün Ustası', desc: 'Mühürler yalnızca üstlerindeki işaret havaya çizilince kırılır. Süre dolmadan çiz.' }
};
const BADGES = [['boss1', 'İlk boss'], ['k10', '10 kombo'], ['k25', '25 kombo'], ['w5', '5. dalga'], ['w10', '10. dalga'],
  ['block20', '20 engelleme'], ['t5000', 'Zamanda 5.000'], ['s120', '2 dakika hayatta'], ['pw5', '5 güçlendirme'], ['super', 'İlk süper güç'], ['rune10', '10 rün kırıldı'], ['bind', 'İlk bağlama'], ['spell5', '5 büyünün hepsi'], ['r3000', 'Rünlerde 3.000']];
const PWR = {
  slow: { n: 'Zaman yavaşladı', c: '#7ab8ff', g: 'Z', d: 6 },
  x2: { n: 'Çift puan', c: '#ffd54a', g: '×2', d: 10 },
  life: { n: '+1 can', c: '#7dffb0', g: '+', d: 0 },
  power: { n: 'Güç arttı', c: '#ff6a3a', g: 'G', d: 8 },
  nova: { n: 'Süpernova', c: '#ffffff', g: 'N', d: 0 },
  mana: { n: 'Mana doldu', c: '#c08aff', g: 'M', d: 0 },
  sand: { n: '+5 saniye', c: '#ffe6a0', g: '⧗', d: 0 }
};
const BOSSES = ['Gölge Mührü', 'Boşluk Bekçisi', 'Kızıl Göz', 'Kadim Çark', 'Yıldız Yiyen'];
const game = { on: false, mode: 'adv', phase: 'off', cd: 0, lastCd: 4, score: 0, best: 0, best0: 0, combo: 0, maxCombo: 0, comboT: -9, wave: 1, level: 1, quota: 0, spawned: 0,
  broke: 0, blocked: 0, lives: 3, lostWave: false, targets: [], bolts: [], pows: [], spawnT: 0.6, pops: [], t: 0, timeLeft: 0, mana: 0, manaTold: false,
  fx: { slow: 0, x2: 0, power: 0 }, boss: null, banner: null, newBadges: [], nPow: 0, paused: false, breakT: 0, lastTick: 99 };
let sheetOpen = false;
function bestOf(m) { try { return +localStorage.getItem('kf-best-' + m) || (m === 'adv' ? +localStorage.getItem('kf-best') || 0 : 0); } catch (e) { return 0; } }
function badgesHave() { try { return JSON.parse(localStorage.getItem('kf-badges') || '[]'); } catch (e) { return []; } }
game.best = bestOf('adv');
const RANKS = [[300, 'Çırak'], [1000, 'Kalfa'], [2500, 'Usta'], [5000, 'Üstat'], [10000, 'Büyücü'], [Infinity, 'Yüce Büyücü']];
function rankOf(s) { return RANKS.find(r => s < r[0])[1]; }
function hideGameOver() { const g = $('#gameOver'); if (g) g.classList.remove('show'); }
function hideGameMenu() { const g = $('#gameStart'); if (g) g.classList.remove('show'); }
function showGameMenu() {
  const g = $('#gameStart'); if (!g) return;
  $('#gmList').innerHTML = Object.keys(GMODES).map(k => `<button data-m="${k}"><b>${GMODES[k].name}</b><span>${GMODES[k].desc.split('.')[0]}.</span><i>${bestOf(k).toLocaleString('tr-TR')}</i></button>`).join('');
  const have = badgesHave();
  $('#gmBadges').textContent = `${have.length}/${BADGES.length} rozet`;
  hideGameOver(); g.classList.add('show'); game.phase = 'menu';
}
function gameToggle(on) {
  if (game.phase === 'play' && game.score > game.best0) { try { localStorage.setItem('kf-best-' + game.mode, String(game.score)); } catch (e) {} }
  game.on = on;
  document.body.classList.toggle('game', on); const b = $('#bGame'); if (b) b.classList.toggle('on', on);
  game.targets.length = 0; game.pops.length = 0; game.bolts.length = 0; game.pows.length = 0; game.boss = null; game.banner = null; game.paused = false;
  hideGameOver(); hideGameMenu();
  if (on) { document.body.classList.remove('menu'); showGameMenu(); }
  else { game.phase = 'off'; msg('Oyun kapandı.', false, 1800); }
}
function gameStart(mode = game.pick || game.mode) {
  document.body.classList.remove('menu'); closeSheets();
  game.pick = GMODES[mode] ? mode : 'adv'; game.daily = false; GR = Math.random;
  game.mode = game.pick === 'daily' ? 'adv' : game.pick;
  Object.assign(game, { phase: 'count', cd: 3.2, lastCd: 4, score: 0, combo: 0, maxCombo: 0, comboT: -9, wave: 1, level: 1, quota: 0, spawned: 0, broke: 0, blocked: 0,
    lives: game.mode === 'time' ? 0 : 3, lostWave: false, spawnT: 0.8, t: 0, timeLeft: game.mode === 'time' ? 90 : 0, mana: 0, manaTold: false,
    fx: { slow: 0, x2: 0, power: 0 }, boss: null, banner: null, newBadges: [], nPow: 0, paused: false, breakT: 0, lastTick: 99, runes: 0, inv: 0, recTold: false, autoP: false, tipSeen: {} });
  rune.cd = {}; rune.arrows.length = 0; rune.fx.length = 0;
  if (game.pick === 'daily') dailyStart();
  game.best = game.best0 = bestOf(game.pick);
  game.targets.length = 0; game.pops.length = 0; game.bolts.length = 0; game.pows.length = 0; hideGameOver(); hideGameMenu();
  if (game.daily) banner('Günlük #' + dayNo(), game.dailyOfficial ? 'Bugünün resmi denemesi' : 'Antrenman, resmi skor değişmez'); else banner(GMODES[game.mode].name, game.mode === 'adv' ? 'Mühürleri kır, mor kürelere kalkan tut' : game.mode === 'time' ? '90 saniye' : game.mode === 'rune' ? (camOn ? 'İşareti parmağınla havaya çiz' : 'İşareti ekranda parmağınla çiz') : 'Ne kadar dayanabilirsin?');
}
function banner(txt, sub = '', col = '') { game.banner = { txt, sub, col, t: 0 }; }
function earn(id) {
  const have = badgesHave(); if (have.includes(id)) return;
  have.push(id); try { localStorage.setItem('kf-badges', JSON.stringify(have)); } catch (e) {}
  const b = BADGES.find(x => x[0] === id); if (!b) return;
  game.newBadges.push(b[1]); gamePop(0, -halfH * 0.55, 'Rozet: ' + b[1], '#ffd54a', true);
  [659.25, 783.99, 987.77].forEach((f, k) => bell(f, 0.08, 1.1, k * 0.07));
  const un = PALETTES.find(p => p.need === have.length);
  if (un) { setTimeout(() => gamePop(0, -halfH * 0.7, 'Yeni renk açıldı: ' + un.name, '#fff1c4', true), 900); document.querySelectorAll('#palGrid button').forEach(bt => { const q = PALETTES[+bt.dataset.i]; if (q.need && have.length >= q.need && bt.classList.contains('lock')) { bt.classList.remove('lock'); bt.lastChild.textContent = q.name; } }); }
}
function gameOver() {
  game.phase = 'over'; game.bolts.length = 0;
  const best = Math.max(game.best0, game.score);
  try { localStorage.setItem('kf-best-' + (game.daily ? 'daily' : game.mode), String(best)); } catch (e) {}
  if (game.mode === 'time' && game.score >= 5000) earn('t5000');
  if (game.mode === 'rune' && game.score >= 3000) earn('r3000');
  const g = $('#gameOver');
  if (g) {
    $('#goT').textContent = game.mode === 'time' ? 'Süre doldu' : 'Oyun bitti';
    $('#goScore').textContent = game.score.toLocaleString('tr-TR');
    $('#goRank').textContent = rankOf(game.score) + ' · ' + GMODES[game.mode].name;
    $('#goBest').textContent = game.score > game.best0 ? 'Yeni rekor!' : 'En iyi skor: ' + best.toLocaleString('tr-TR');
    const st = [[game.mode === 'adv' ? 'Dalga' : 'Süre', game.mode === 'adv' ? game.wave : Math.floor(game.t) + ' sn'], ['Kırılan', game.broke], game.mode === 'rune' ? ['Rünle kırılan', game.runes || 0] : ['Engellenen', game.blocked], ['En iyi kombo', game.maxCombo]];
    $('#goStats').innerHTML = st.map(s => `<span><b>${s[1]}</b>${s[0]}</span>`).join('');
    $('#goBadges').textContent = game.newBadges.length ? 'Yeni rozet: ' + game.newBadges.join(', ') : '';
    const sb = $('#goShare'); if (sb) sb.style.display = 'none';
    if (game.daily) dailyOver();
    g.classList.add('show');
  }
  overSound();
}
function loseLife(x, y) {
  game.inv = time + 1.3; game.combo = 0; FX.red = 0.8; fxBurst(x, y, 0.7); lifeSound(); game.lostWave = true; buzz([60, 40, 90]);
  if (game.mode === 'time') { game.timeLeft -= 5; gamePop(x, y, '−5 sn', '#ff5a6a', true); return; }
  game.lives--; gamePop(x, y, 'can kaybı', '#ff5a6a', true);
  if (game.lives <= 0) gameOver();
}
function waveStart(n) {
  game.wave = n; game.level = n; game.spawned = 0; game.lostWave = false; game.breakT = 0;
  if (n === 5) earn('w5'); if (n === 10) earn('w10');
  if (n % 5 === 0) { game.quota = 0; spawnBoss(n); }
  else { game.quota = 6 + 2 * n; banner('Dalga ' + n, n % 5 === 4 ? 'Sıradaki dalgada boss var' : ''); }
}
function waveClear() {
  const bonus = Math.round((50 + (game.lostWave ? 0 : 100)) * game.wave * (game.fx.x2 > 0 ? 2 : 1));
  game.score += bonus; banner('Dalga ' + game.wave + ' tamam', (game.lostWave ? '' : 'Kusursuz! ') + '+' + bonus.toLocaleString('tr-TR'));
  if (game.lives < 3) { game.lives++; gamePop(0, halfH * 0.05, '+1 can', '#7dffb0'); }
  levelSound(); game.breakT = 3.6; FX.flash = Math.max(FX.flash, 0.35);
}
function spawnTarget(Lv, kind) {
  const auto = !kind, r = GR(), surv = game.mode === 'surv', tm = game.mode === 'time';
  if (!kind) {
    const pDark = surv ? Math.min(0.55, 0.3 + 0.03 * Lv) : Lv >= 2 ? Math.min(0.35, 0.12 + 0.03 * Lv) : 0;
    const pArmor = Lv >= 3 ? 0.14 : 0, pSplit = Lv >= 2 ? 0.12 : 0, pSwift = Lv >= 4 ? 0.1 : 0, pGold = tm ? 0.2 : game.broke > 3 ? 0.1 : 0;
    let acc = pDark; kind = r < acc ? 'dark' : r < (acc += pArmor) ? 'armor' : r < (acc += pSplit) ? 'split' : r < (acc += pSwift) ? 'swift' : r < (acc += pGold) ? 'gold' : 'seal';
  }
  const sp = (0.25 + 0.08 * Math.min(Lv, 12)) * worldScale * (kind === 'gold' ? 1.8 : kind === 'swift' ? 3 : kind === 'dark' ? 0.45 : 1), a = GR() * TAU;
  const base = (0.36 + GR() * 0.2) * worldScale;
  const rr = kind === 'gold' ? base * 0.75 : kind === 'swift' ? base * 0.5 : kind === 'dark' ? 0.2 * worldScale : kind === 'split' ? base * 1.15 : base;
  const PB = playBox(); let sx0 = 0, sy0 = 0;
  for (let k = 0; k < 6; k++) {
    sx0 = (GR() * 1.5 - 0.75) * halfW; sy0 = PB.y0 + GR() * (PB.y1 - PB.y0);
    if (Math.hypot(sx0 - ctl.cx, sy0 - ctl.cy) > 1.4 * worldScale + rr && game.targets.every(o => Math.hypot(o.x - sx0, o.y - sy0) > o.r + rr)) break;
  }
  const T = { x: sx0, y: sy0, r: rr, r1: 0.95 * worldScale, hp: kind === 'split' ? 1.4 : 1, age: 0,
    life: kind === 'dark' ? Math.max(4.5, 8.5 - 0.3 * Lv) : kind === 'swift' ? 6 : 15, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, kind, armor: kind === 'armor' ? 1 : 0,
    L: makeSigil((GR() * 1e6) | 0, kind === 'split' ? 0.8 : 0.55), hit: 0, wob: 0, ph: GR() * TAU };
  if (auto) runeAssign(T, Lv);
  game.targets.push(T);
  if (game.phase === 'play') { if (kind === 'dark') tip('dark', T.x, T.y - T.r * 2.4, '#d58aff'); else if (kind === 'armor') tip('armor', T.x, T.y - T.r * 2, '#9fd8ff'); }
  return T;
}
function spawnBoss(n) {
  const k = (n / 5 - 1) | 0;
  game.boss = { x: 0, y: halfH * 1.3, r: 1.25 * worldScale, hp: 1, armor: 0, phase: 1, age: 0, atkT: 2.5, wob: 0, hit: 0, n, tough: 1 + 0.45 * k,
    name: BOSSES[k % BOSSES.length], L: makeSigil(900 + k * 7, 1.8), L2: makeSigil(1300 + k * 3, 1.1), shots: 0 };
  banner(game.boss.name, 'Dalga ' + n + ' · boss', '#ff5a6a'); bossSound(); FX.red = 0.4; if (S.shake) FX.shake = Math.max(FX.shake, 0.6);
}
function fireBolt(B, spread) {
  const tx = ctl.cx, ty = ctl.cy;
  for (let s = -spread; s <= spread; s++) {
    const a = Math.atan2(ty - B.y, tx - B.x) + s * 0.35, sp = (1.1 + 0.08 * B.n) * worldScale;
    game.bolts.push({ x: B.x + Math.cos(a) * B.r * 0.6, y: B.y + Math.sin(a) * B.r * 0.6, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 0.16 * worldScale, hp: 0.5, age: 0, hit: 0 });
  }
  boltSound(); tip('bolt', 0, -halfH * 0.15, '#ff7a9a');
}
function dropPower(x, y, type) {
  if (!type) {
    const tm = game.mode === 'time', pool = tm ? ['sand', 'sand', 'x2', 'power', 'slow', 'nova', 'mana'] : ['slow', 'x2', 'life', 'power', 'nova', 'mana', 'x2', 'power'];
    type = pool[(GR() * pool.length) | 0];
    if (type === 'life' && game.lives >= 5) type = 'x2';
  }
  game.pows.push({ x, y, type, age: 0, life: 9, ph: GR() * TAU }); tip('pow', x, y + 0.7 * worldScale, PWR[type].c);
}
function takePower(P) {
  const d = PWR[P.type]; game.nPow++; if (game.nPow >= 5) earn('pw5'); buzz(20);
  if (d.d) game.fx[P.type] = d.d;
  if (P.type === 'life') game.lives = Math.min(5, game.lives + 1);
  if (P.type === 'sand') game.timeLeft += 5;
  if (P.type === 'mana') game.mana = 1;
  if (P.type === 'nova') { for (const T of game.targets) { T.armor = 0; T.hp -= 0.8; } if (game.boss) { game.boss.armor = 0; game.boss.hp -= 0.06 / game.boss.tough; } fxBurst(P.x, P.y, 1); boom(0.5, 70); }
  gamePop(P.x, P.y + 0.3 * worldScale, d.n, d.c, true); powerSound(); fxBurst(P.x, P.y, 0.35);
}
// short tips the first few times something new shows up, worded for the hand or the touch screen
const TIPS = {
  dark: ['Mor küreye açık elinle kalkan tut', 'Mor küreye iki parmakla kalkan tut'],
  armor: ['Zırhı yumruğunu sıkıp açarak kır', 'Zırhı basılı tutup bırakarak kır'],
  pow: ['Elini simgenin üstüne götür', 'Parmağını simgenin üstüne götür'],
  bolt: ['Atışlara açık elinle kalkan tut', 'Atışları iki parmakla engelle ya da hızlı kes'],
  rune: ['Bu işareti işaret parmağınla havaya çiz', 'Bu işareti ekranda parmağınla çiz'],
  super: ['Süper güç hazır: yumruğunu sık ve aç', 'Süper güç hazır: basılı tut ve bırak']
};
function tip(id, x, y, col = '#ffe0a0') {
  if (!game.tipSeen) game.tipSeen = {}; if (game.tipSeen[id]) return; game.tipSeen[id] = 1;
  let n = {}; try { n = JSON.parse(localStorage.getItem('kf-tips') || '{}') || {}; } catch (e) {}
  if ((n[id] || 0) >= 3) return; n[id] = (n[id] || 0) + 1; try { localStorage.setItem('kf-tips', JSON.stringify(n)); } catch (e) {}
  gamePop(x, y, TIPS[id][camOn ? 0 : 1], col, true, 3.2);
}
// the part of the screen the seals may use: below the score, above the spell bar
function playBox() {
  const h = (fxc && fxc.height) || H * fxPr || 1, wpp = 2 * halfH / h, pr = fxPr || 1;
  const y1 = Math.min(halfH * 0.72, halfH - 92 * pr * wpp), y0 = Math.max(-halfH * 0.72, -halfH + (game.boss ? 132 : 92) * pr * wpp);
  return y1 - y0 > 1.2 * worldScale ? { y0, y1 } : { y0: -0.6 * worldScale, y1: 0.6 * worldScale };
}
function gamePop(x, y, txt, col = '#ffffff', big = false, life = 0) { game.pops.push({ x, y, t: 0, txt, col, big, life }); if (game.pops.length > 24) game.pops.shift(); }
function addMana(v) {
  game.mana = Math.min(1, game.mana + v);
  if (game.mana >= 1 && !game.manaTold) { game.manaTold = true; gamePop(0, -halfH * 0.35, TIPS.super[camOn ? 0 : 1], '#c08aff', true, 2.6); swell([440, 659.25], 0.1, 1); }
}
function superPower(x, y) {
  game.mana = 0; game.manaTold = false; earn('super');
  for (const T of game.targets) { T.armor = 0; T.hp -= 1.6; }
  for (const b of game.bolts) { game.score += 10; addSpark(toSX(b.x), toSY(b.y), 0, 0, 0.4, 0); }
  game.bolts.length = 0;
  if (game.boss) { game.boss.armor = 0; game.boss.hp -= 0.2 / game.boss.tough; game.boss.wob = 1; }
  FX.flash = 1; if (S.shake) FX.shake = 1; FX.slow = Math.max(FX.slow, 0.35); fxBurst(x, y, 1.2);
  banner('Yıldız Fırtınası', '', '#c08aff'); superSound();
}
// a burst (fist release, clap, space) cracks armour and hurts everything near it; with a full mana bar it becomes the super power
function gameNova(x, y, pw = 1) {
  if (!gamePlaying()) return;
  if (game.mana >= 1 && pw >= 0.5) { superPower(x, y); return; }
  const rr = (1.3 + 1.2 * pw) * worldScale;
  for (const T of game.targets) {
    if (Math.hypot(T.x - x, T.y - y) > rr + T.r) continue;
    if (T.runeOnly) { T.wob = 1; continue; }
    if (T.armor > 0) { T.armor = 0; glass(0.3, 900); gamePop(T.x, T.y + T.r, 'zırh kırıldı', '#9fd8ff'); }
    T.hp -= 0.45 * pw;
  }
  const B = game.boss;
  if (B && Math.hypot(B.x - x, B.y - y) < rr + B.r) { if (B.armor > 0) { B.armor = Math.max(0, B.armor - 0.5 * pw); glass(0.3, 700); } else B.hp -= 0.05 * pw / B.tough; B.wob = 1; }
}
function gameTick(dt) {
  if (!game.on) return;
  if (sheetOpen || game.paused) {
    if (game.phase === 'play') {
      game.comboT += dt; for (const k in rune.cd) rune.cd[k] += dt;
      if (game.autoP && !sheetOpen && camOn && performance.now() - lastHandT < 150) { game.paused = false; game.autoP = false; game.inv = time + 1; gamePop(0, 0, 'Devam', '#ffffff', true); }
    }
    return;
  }
  if (game.phase === 'play' && camOn && performance.now() - lastHandT > 1800) { game.paused = true; game.autoP = true; return; }
  if (game.banner) { game.banner.t += dt; if (game.banner.t > 2.6) game.banner = null; }
  if (game.phase === 'count') {
    game.cd -= dt; const n = Math.ceil(game.cd);
    if (n !== game.lastCd) { game.lastCd = n; if (n > 0) bell(440, 0.1, 0.5); }
    if (game.cd <= 0) { game.phase = 'play'; bell(220, 0.22, 2.4); crackle(0.15, 0.6, 30, 1); if (game.mode === 'adv') waveStart(1); }
    return;
  }
  if (game.phase !== 'play') return;
  game.t += dt;
  const fxs = game.fx; for (const k in fxs) if (fxs[k] > 0) fxs[k] = Math.max(0, fxs[k] - dt);
  const sf = fxs.slow > 0 ? 0.4 : 1, dm = fxs.power > 0 ? 2 : 1, adv = game.mode === 'adv';
  const Lv = adv ? game.wave : 1 + Math.floor(game.t / 20); game.level = Lv;
  if (game.mode === 'time') {
    game.timeLeft -= dt;
    const s = Math.ceil(game.timeLeft); if (s <= 5 && s !== game.lastTick && s > 0) { game.lastTick = s; bell(880, 0.08, 0.3); }
    if (game.timeLeft <= 0) { game.timeLeft = 0; gameOver(); return; }
  }
  if (game.mode === 'surv' && game.t >= 120) earn('s120');
  const ts = game.targets;
  // spawning: waves in the adventure, a steady stream in the other modes
  if (adv) {
    if (game.breakT > 0) { game.breakT -= dt; if (game.breakT <= 0) waveStart(game.wave + 1); }
    else if (!game.boss && game.spawned < game.quota) {
      if ((game.spawnT -= dt) <= 0 && ts.length < Math.min(2 + Lv, 7)) { spawnTarget(Lv); game.spawned++; game.spawnT = Math.max(0.45, 1.5 - Lv * 0.08); }
    } else if (!game.boss && !ts.length) waveClear();
  } else if ((game.spawnT -= dt) <= 0 && ts.length < (game.mode === 'rune' ? Math.min(2 + Lv, 6) : Math.min(3 + Lv, game.mode === 'surv' ? 9 : 8))) {
    spawnTarget(Lv); game.spawnT = game.mode === 'rune' ? Math.max(1.1, 2.7 - Lv * 0.12) : Math.max(0.35, (game.mode === 'surv' ? 1.3 : 1.1) - Lv * 0.07);
  }
  // which targets the fast particles are passing through
  const B = game.boss, bl = game.bolts; let fr = 0;
  for (const T of ts) T.hit = 0; for (const b of bl) b.hit = 0; if (B) B.hit = 0;
  if (ts.length || B || bl.length) {
    const n = Math.min(count, 2400), st = Math.max(1, (count / n) | 0), v0 = 2.2 * worldScale;
    for (let k = 0, i = 0; k < n; k++, i += st) {
      const j = i * 3, dz = CAM_Z - pos[j + 2]; if (dz < 1) continue;
      if (Math.abs(vel[j]) + Math.abs(vel[j + 1]) + Math.abs(vel[j + 2]) < v0) continue;
      const q = CAM_Z / dz, sx = pos[j] * q, sy = pos[j + 1] * q;
      for (const T of ts) { const dx = sx - T.x, dy = sy - T.y; if (dx * dx + dy * dy < T.r * T.r) T.hit++; }
      for (const b of bl) { const dx = sx - b.x, dy = sy - b.y; if (dx * dx + dy * dy < b.r * b.r * 2.2) b.hit++; }
      if (B) { const dx = sx - B.x, dy = sy - B.y; if (dx * dx + dy * dy < B.r * B.r) B.hit++; }
    }
    fr = st / Math.max(1, count);
  }
  const shOn = modeKey === 'shield', shR = SH_R * R * ctl.scale, mOn = modeKey === 'sigil', mR = R * ctl.scale * 1.3;
  let hitAny = false; const PBX = playBox();
  for (let m = ts.length - 1; m >= 0; m--) {
    const T = ts[m], tsf = T.bind > 0 ? 0 : sf; if (T.bind > 0) T.bind -= dt; T.age += dt * tsf;
    if (T.kind === 'swift' && tsf) { T.ph += dt * 3 * tsf; T.vy += Math.cos(T.ph) * worldScale * 2.4 * dt; }
    T.x += T.vx * dt * tsf; T.y += T.vy * dt * tsf;
    if (T.wh > 0) { T.wh -= dt; const dx = T.whx - T.x, dy = T.why - T.y, k = Math.min(1, dt * 2.2); T.x += dx * k - dy * dt * 1.8; T.y += dy * k + dx * dt * 1.8; }
    if (Math.abs(T.x) > halfW * 0.85) T.vx = -Math.abs(T.vx) * Math.sign(T.x);
    if (T.y > PBX.y1) T.vy = -Math.abs(T.vy); else if (T.y < PBX.y0) T.vy = Math.abs(T.vy);
    if (T.kind === 'dark') T.r = 0.2 * worldScale + (T.r1 - 0.2 * worldScale) * Math.min(1, T.age / T.life);
    const frac = T.hit * fr;
    T.wob = Math.min(1, frac * 12); if (frac > 0.002) hitAny = true;
    if (T.runeOnly) { /* only the drawn rune breaks it */ }
    else if (T.armor > 0) T.armor -= frac * 3 * dt * dm;
    else T.hp -= frac * (T.kind === 'gold' ? 11 : T.kind === 'dark' ? 9 : T.kind === 'swift' ? 18 : 15) * dt * dm;
    if (!T.runeOnly) for (const P of portals) { if (Math.hypot(T.x - P.x, T.y - P.y) < P.r) { T.armor -= dt * 2; T.hp -= dt * 1.4; } }
    if (mOn && !T.runeOnly && Math.hypot(T.x - ctl.cx, T.y - ctl.cy) < mR) { T.armor -= dt * 1.5; T.hp -= dt * 0.9; }
    if (shOn && !T.runeOnly && Math.hypot(T.x - ctl.cx, T.y - ctl.cy) < shR + T.r * 0.6) {
      if (T.kind === 'dark') { ts.splice(m, 1); breakTarget(T, true); continue; }
      T.hp -= dt * 2.2; T.wob = 1;
    }
    if (T.armor < 0) T.armor = 0;
    if (T.hp <= 0) { ts.splice(m, 1); breakTarget(T, false); }
    else if (T.age > T.life) {
      ts.splice(m, 1);
      if (T.kind === 'dark' || T.runeOnly) { loseLife(T.x, T.y); if (game.phase !== 'play') return; }
      else { game.combo = 0; gamePop(T.x, T.y, 'kaçtı', 'rgba(255,255,255,0.6)'); }
    } else if (T.kind === 'dark' && T.age / T.life > 0.72 && time - snd.warnT > 0.55) { snd.warnT = time; boom(0.1, 60); }
  }
  // boss: drifts at the top, fires dark bolts at your hand, grows a new armour shell at each third of its life
  if (B) {
    const bsf = B.bind > 0 ? 0 : sf; if (B.bind > 0) B.bind -= dt;
    B.age += dt * bsf; B.wob *= Math.exp(-dt * 6);
    const ty = Math.min(halfH * 0.42, PBX.y1 - B.r * 0.35) + Math.sin(B.age * 0.8) * Math.min(0.12 * halfH, 0.3 * worldScale);
    B.x = Math.sin(B.age * 0.45) * halfW * 0.45; B.y += (ty - B.y) * (1 - Math.exp(-dt * 1.5));
    const frac = B.hit * fr; if (frac > 0.002) { hitAny = true; B.wob = Math.max(B.wob, Math.min(1, frac * 10)); }
    if (B.armor > 0) B.armor = Math.max(0, B.armor - frac * 1.1 * dt * dm);
    else B.hp -= frac * 2.6 * dt * dm / B.tough;
    for (const P of portals) if (Math.hypot(B.x - P.x, B.y - P.y) < P.r + B.r) { if (B.armor > 0) B.armor = Math.max(0, B.armor - dt * 0.5); else B.hp -= dt * 0.03 / B.tough; }
    if (mOn && Math.hypot(B.x - ctl.cx, B.y - ctl.cy) < mR + B.r) { if (B.armor > 0) B.armor = Math.max(0, B.armor - dt * 0.4); else B.hp -= dt * 0.025 / B.tough; }
    const ph = B.hp > 0.66 ? 1 : B.hp > 0.33 ? 2 : 3;
    if (ph > B.phase) { B.phase = ph; B.armor = 1; banner(B.name, 'Zırh yenilendi, patlamayla kır', '#9fd8ff'); bossSound(); for (let k = 0; k < ph; k++) spawnTarget(Lv, 'dark').x = B.x + (k - 0.5) * worldScale; }
    if (B.y < halfH * 0.9 && (B.atkT -= dt * bsf) <= 0) {
      B.shots++; B.tel = false; hitstop(0.03); fireBolt(B, B.phase >= 3 ? 1 : 0);
      if (B.phase >= 2 && B.shots % 3 === 0) spawnTarget(Lv, B.phase >= 3 && GR() < 0.5 ? 'swift' : 'dark').x = B.x;
      B.atkT = Math.max(0.9, 2.3 - 0.35 * B.phase - 0.04 * B.n);
    }
    if (B.hp <= 0) bossDown(B);
  }
  // bolts: blocked by the shield, broken by particles, or they cost a life when they reach your hand
  for (let m = bl.length - 1; m >= 0; m--) {
    const b = bl[m], bs = b.bind > 0 ? 0 : sf; if (b.bind > 0) b.bind -= dt; b.age += dt * bs;
    const dx = ctl.cx - b.x, dy = ctl.cy - b.y, d = Math.hypot(dx, dy) || 1, sp = Math.hypot(b.vx, b.vy);
    if (bs) { b.vx += (dx / d * sp - b.vx) * dt * 0.8; b.vy += (dy / d * sp - b.vy) * dt * 0.8; }
    b.x += b.vx * dt * bs; b.y += b.vy * dt * bs;
    b.hp -= b.hit * fr * 8 * dt * dm;
    if (shOn && d < shR + b.r) { bl.splice(m, 1); blockBolt(b); continue; }
    if (b.hp <= 0) { bl.splice(m, 1); game.score += 5; fxBurst(b.x, b.y, 0.2); crackle(0.08, 0.1, 6); continue; }
    if (d < 0.42 * worldScale) { bl.splice(m, 1); if (time < game.inv) { fxBurst(b.x, b.y, 0.2); continue; } loseLife(b.x, b.y); if (game.phase !== 'play') return; continue; }
    if (b.age > 7) bl.splice(m, 1);
  }
  // power-ups drift down; move your hand over one to take it
  for (let m = game.pows.length - 1; m >= 0; m--) {
    const P = game.pows[m]; P.age += dt; P.y -= 0.15 * worldScale * dt; P.x += Math.sin(P.age * 1.3 + P.ph) * 0.1 * worldScale * dt;
    if (Math.hypot(P.x - ctl.cx, P.y - ctl.cy) < 0.75 * worldScale) { game.pows.splice(m, 1); takePower(P); continue; }
    if (P.age > P.life) game.pows.splice(m, 1);
  }
  if (game.combo > 0 && time - game.comboT > 2.6) game.combo = 0;
  if (!game.recTold && game.best0 > 0 && game.score > game.best0) { game.recTold = true; gamePop(0, halfH * 0.05, 'Yeni rekor!', '#ffd54a', true, 2); [783.99, 987.77, 1174.66].forEach((f, k) => bell(f, 0.07, 1, k * 0.08)); }
  if (hitAny && time - snd.hitT > 0.09) { snd.hitT = time; crackle(0.06, 0.04, 2); }
}
function mult() { return Math.min(game.combo, 10) * (1 + 0.2 * (game.level - 1)) * (game.fx.x2 > 0 ? 2 : 1); }
function blockBolt(b) {
  if (time - MV.shieldT < 0.35) mvParry(b, 'kusursuz blok');
  game.blocked++; game.combo = time - game.comboT < 2.6 ? game.combo + 1 : 1; game.comboT = time; game.maxCombo = Math.max(game.maxCombo, game.combo);
  if (game.combo === 10) earn('k10'); if (game.combo === 25) earn('k25');
  const pts = Math.round(15 * Math.max(1, mult())); game.score += pts; addMana(0.1);
  gamePop(b.x, b.y, 'engellendi +' + pts, '#d58aff'); glass(0.2, 1400); boom(0.12, 160); fxBurst(b.x, b.y, 0.3);
  if (game.blocked >= 20) earn('block20');
}
function bossDown(B) {
  game.boss = null; buzz([40, 30, 40, 30, 120]);
  const pts = Math.round(1000 * (B.n / 5) * (game.fx.x2 > 0 ? 2 : 1)); game.score += pts; earn('boss1');
  banner(B.name + ' yenildi!', '+' + pts.toLocaleString('tr-TR'), '#ffd54a');
  FX.flash = 1; FX.slow = Math.max(FX.slow, 0.5); if (S.shake) FX.shake = 1; hitstop(0.12); gmDuck(1);
  shock(B.x, B.y, B.r * 3, '#ffd54a', 0.9); shock(B.x, B.y, B.r * 5, '#ff8a2a', 1.3);
  for (let k = 0; k < 4; k++) setTimeout(() => fxBurst(B.x + (Math.random() - 0.5) * B.r, B.y + (Math.random() - 0.5) * B.r, 1), k * 160);
  superSound(); dropPower(B.x - 0.6 * worldScale, B.y); dropPower(B.x + 0.6 * worldScale, B.y, 'life');
  game.bolts.length = 0; game.lives = Math.min(5, game.lives + 1);
}
function breakTarget(T, blocked) {
  game.combo = time - game.comboT < 2.6 ? game.combo + 1 : 1; game.comboT = time; game.maxCombo = Math.max(game.maxCombo, game.combo);
  if (game.combo === 10) earn('k10'); if (game.combo === 25) earn('k25');
  const base = T.runeBroke ? 40 : T.kind === 'gold' ? 30 : T.kind === 'swift' ? 35 : T.kind === 'armor' ? 25 : T.kind === 'split' ? 15 : T.kind === 'dark' ? (blocked ? 30 : 20) : 10;
  const pts = Math.round(base * Math.max(1, mult()));
  game.score += pts; game.broke++; if (blocked) game.blocked++;
  addMana(blocked ? 0.1 : 0.06);
  if (game.score > game.best) game.best = game.score;
  const col = T.kind === 'gold' ? '#ffd54a' : T.kind === 'dark' ? '#d58aff' : T.kind === 'armor' ? '#9fd8ff' : T.kind === 'swift' ? '#7dffb0' : '#ffffff';
  gamePop(T.x, T.y, (blocked ? 'engellendi +' : '+') + pts, col, T.kind === 'gold' || T.kind === 'swift' || blocked);
  if (game.combo === 5 || game.combo === 10 || game.combo === 15 || game.combo === 25) gamePop(T.x, T.y - T.r * 1.6, game.combo + ' kombo!', '#ffae3a', true);
  if (T.kind === 'split') for (let k = 0; k < 2; k++) { const c = spawnTarget(game.level, 'seal'); c.x = T.x + (k ? 1 : -1) * T.r * 0.6; c.y = T.y; c.r = T.r * 0.5; c.vx = (k ? 1 : -1) * 0.9 * worldScale; c.life = 8; }
  if (game.mode === 'time' && T.kind === 'gold') { game.timeLeft += 2; gamePop(T.x, T.y - T.r, '+2 sn', '#ffe6a0'); }
  if (T.kind === 'gold' ? GR() < 0.6 : GR() < 0.1) dropPower(T.x, T.y);
  const rr = T.r * 2.2;
  for (let i = 0; i < count; i++) {
    const j = i * 3, dx = pos[j] - T.x, dy = pos[j + 1] - T.y, d2 = dx * dx + dy * dy;
    if (d2 < rr * rr) { const d = Math.sqrt(d2) || 1, q = (10 + PA[i] * 14) * worldScale / d; vel[j] += dx * q; vel[j + 1] += dy * q; vel[j + 2] += (PB[i] - 0.5) * 10 * worldScale; }
  }
  fxBurst(T.x, T.y, T.kind === 'gold' || blocked ? 0.8 : 0.45); FX.slow = Math.max(FX.slow, 0.06);
  shock(T.x, T.y, T.r * 2.4, T.rune ? RUNES[T.rune].c : col, 0.45);
  if (T.kind === 'gold' || T.kind === 'swift' || blocked) hitstop(0.045);
  if (T.kind === 'dark') { boom(0.3, 70); crackle(0.18, 0.5, 30, 2); }
  else glass(0.22, T.kind === 'gold' ? 2400 : T.kind === 'swift' ? 3000 : 1800);
  chime(Math.min(12, game.combo - 1 + (T.kind === 'gold' ? 3 : 0)), 0.22);
}

function fxDraw(dt, now) {
  if (!fx) return;
  const c = fx, w = fxc.width, h = fxc.height, m = S.magic, lw = Math.max(1, 1.15 * fxPr), sc = sealCols();
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, w, h);
  FX.shake *= Math.exp(-dt * 7);
  FX.shake = Math.min(1, FX.shake);
  if (S.shake && FX.shake > 0.02) { const a = FX.shake * FX.shake * Math.min(W, H) * 0.03; stageEl.style.transform = `translate(${((Math.random() - 0.5) * a).toFixed(1)}px,${((Math.random() - 0.5) * a).toFixed(1)}px) scale(1.03)`; fxShaking = true; }
  else if (fxShaking) { stageEl.style.transform = ''; fxShaking = false; }
  c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineJoin = 'round'; hatBudget = 1;
  // faint seals drifting in deep space
  if (m > 0.01 && S.space > 0.01) {
    c.beginPath();
    const na = Math.min(AMB.length, Math.round((2 + 5 * m) * (fxQual < 0.9 ? 0.4 : 1)));
    for (let i = 0; i < na; i++) {
      const A = AMB[i]; A.x += A.vx * dt; A.y += A.vy * dt; A.t += dt;
      if (A.x > 1.4) A.x = -1.4; if (A.x < -1.4) A.x = 1.4; if (A.y > 1.4) A.y = -1.4; if (A.y < -1.4) A.y = 1.4;
      pathSigil(c, A.L, (0.5 + A.x * 0.5) * w, (0.5 + A.y * 0.5) * h, A.r * Math.min(w, h), A.t, 0.35);
    }
    glowStroke(c, S.mcol ? magicCol[1] : '#ff9a3a', 0.07 * m * (0.4 + 0.6 * S.space), lw);
    if (fxQual > 0.8) for (let i = 0; i < na; i++) { const A = AMB[i]; drawSigilText(c, A.L, (0.5 + A.x * 0.5) * w, (0.5 + A.y * 0.5) * h, A.r * Math.min(w, h), A.t, 0.35, 0, 0.11 * m * (0.4 + 0.6 * S.space), sc); }
  }
  // the open hand's shield (also shown while you tune the magic settings)
  const shT = (modeKey === 'shield' || now < FX.preview) && m > 0.01 ? 1 : 0;
  shield.a += (shT - shield.a) * (1 - Math.exp(-dt * (shT ? 7 : 4)));
  if (shield.a > 0.01) {
    shield.t += dt * (1 + ctl.energy * 1.2);
    const x = toSX(ctl.cx), y = toSY(ctl.cy), Rr = toSL(SH_R * R * ctl.scale) * (0.6 + 0.4 * shield.a), rot = -ctl.shAng;
    const g = c.createRadialGradient(x, y, 0, x, y, Rr); g.addColorStop(0, sc[1]); g.addColorStop(0.7, sc[0]); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.globalAlpha = 0.07 * m * shield.a; c.fillStyle = g; c.beginPath(); c.arc(x, y, Rr, 0, TAU); c.fill();
    c.beginPath(); pathSigil(c, SHIELD_L, x, y, Rr, shield.t, 1, rot);
    fireStroke(c, sc, 0.9 * m * shield.a, lw);
    drawSigilText(c, SHIELD_L, x, y, Rr, shield.t, 1, rot, 0.9 * m * shield.a, sc);
    if (shield.a > 0.5) emitRing(shield, x, y, Rr, 120 * m, dt, 1);
  }
  // a seal around each hand (or the touch point); an open hand shows its shield instead
  const list = [];
  if (camOn) for (let k = 0; k < 2; k++) { const hh = hands[k]; list.push({ on: hh.present, x: hh.x, y: hh.y, g: hh.g, s: size0 ? Math.max(0.5, Math.min(2.2, hh.size / size0)) : 1, hh }); }
  else list.push({ on: touch.active || now < kb.until, x: ctl.cx, y: ctl.cy, g: modeKey === 'fist' ? 'fist' : modeKey, s: 1 });
  for (let k = 0; k < 2; k++) {
    const sl = seals[k], q = list[k] || { on: false }, hideForShield = modeKey === 'shield', tgt = q.on && m > 0.01 && !hideForShield ? 1 : 0;
    sl.a += (tgt - sl.a) * (1 - Math.exp(-dt * (tgt ? 5 : 3)));
    if (q.on) { sl.x = q.x; sl.y = q.y; }
    // sparks rising from the fingertips of an open hand
    if (q.on && q.hh && q.g === 'palm' && m > 0.01) {
      const tp = q.hh.tips; q.hh.tipEm = Math.min(20, (q.hh.tipEm || 0) + dt * 60 * S.sparks);
      while (q.hh.tipEm >= 1) { q.hh.tipEm--; const f = (Math.random() * 5) | 0; addSpark(toSX(tp[f * 2]), toSY(tp[f * 2 + 1]), (Math.random() - 0.5) * 60 * fxPr, -(40 + Math.random() * 90) * fxPr, 0.3 + Math.random() * 0.4, 0.15); }
    }
    if (sl.a < 0.01) continue;
    const fist = q.g === 'fist', open = q.g === 'palm' || q.g === 'sigil';
    const szT = (fist ? 0.42 - 0.12 * ctl.charge : open ? 1.15 : 0.8) * (q.s || 1);
    sl.sz += (szT - sl.sz) * (1 - Math.exp(-dt * 6));
    sl.t += dt * (fist ? 3 + 6 * ctl.charge : 1 + ctl.energy * 1.5);
    const x = toSX(sl.x), y = toSY(sl.y), Rr = toSL(0.95 * worldScale * sl.sz);
    c.beginPath(); pathSigil(c, sl.L, x, y, Rr, sl.t, 1);
    fireStroke(c, sc, 0.5 * m * sl.a * (fist ? 0.8 + 0.7 * ctl.charge : 1), lw * 0.9);
    drawSigilText(c, sl.L, x, y, Rr, sl.t, 1, 0, 0.6 * m * sl.a, sc);
    if (fist && ctl.charge > 0.05) {
      c.beginPath(); c.arc(x, y, Rr * 1.14, -Math.PI / 2, -Math.PI / 2 + TAU * ctl.charge); fireStroke(c, sc, 0.9 * sl.a, lw * 1.5);
      // energy pulled in from all around while the fist charges
      sl.em = Math.min(20, sl.em + dt * 50 * (0.3 + ctl.charge) * S.sparks);
      while (sl.em >= 1) { sl.em--; const a = Math.random() * TAU, d = Rr * (2.2 + Math.random()); addSpark(x + Math.cos(a) * d, y + Math.sin(a) * d, -Math.cos(a) * d * 3.2, -Math.sin(a) * d * 3.2, 0.28, 0); }
    }
  }
  // the big mandala between two open hands
  {
    const sl = seals[2], tgt = modeKey === 'sigil' && m > 0.01 ? 1 : 0;
    sl.a += (tgt - sl.a) * (1 - Math.exp(-dt * (tgt ? 4 : 3)));
    if (sl.a > 0.01) {
      sl.t += dt * (1 + ctl.energy * 2);
      const x = toSX(ctl.cx), y = toSY(ctl.cy), Rr = toSL(R * ctl.scale * 1.3);
      c.beginPath(); pathSigil(c, sl.L, x, y, Rr, sl.t, 1);
      fireStroke(c, sc, 0.75 * m * sl.a, lw * 1.05);
      drawSigilText(c, sl.L, x, y, Rr, sl.t, 1, 0, 0.8 * m * sl.a, sc);
      c.beginPath(); pathSigil(c, SHIELD_L, x, y, Rr * 0.42, -sl.t * 1.3, 1);
      fireStroke(c, sc, 0.6 * m * sl.a, lw * 0.9);
      drawSigilText(c, SHIELD_L, x, y, Rr * 0.42, -sl.t * 1.3, 1, 0, 0.65 * m * sl.a, sc);
      if (sl.a > 0.5) emitRing(sl, x, y, Rr, 170 * m, dt, -1);
    }
  }
  // portals
  for (let i = portals.length - 1; i >= 0; i--) {
    const P = portals[i], age = time - P.t0;
    if (age > P.life) { portals.splice(i, 1); continue; }
    if (!P.closed && P.life - age < 0.6) { P.closed = true; portalClose(); }
    const o = Math.min(1, age / 0.5), op = 1 - Math.pow(1 - o, 3) * (1 - o) + Math.sin(o * Math.PI) * 0.12, cl = Math.min(1, (P.life - age) / 0.6);
    const x = toSX(P.x), y = toSY(P.y), Rr = toSL(P.r) * op * cl;
    if (Rr < 2) continue;
    c.globalCompositeOperation = 'source-over';
    const g = c.createRadialGradient(x, y, 0, x, y, Rr); g.addColorStop(0, 'rgba(4,3,14,0.78)'); g.addColorStop(0.85, 'rgba(8,5,22,0.6)'); g.addColorStop(1, 'rgba(8,5,22,0)');
    c.globalAlpha = cl; c.fillStyle = g; c.beginPath(); c.arc(x, y, Rr, 0, TAU); c.fill();
    c.globalCompositeOperation = 'lighter';
    // the other sky seen through the portal
    c.fillStyle = P.hue; c.globalAlpha = 0.75 * cl; c.beginPath();
    const ra = age * 0.25, ca = Math.cos(ra), sa = Math.sin(ra);
    for (let k = 0; k < P.st.length; k += 3) { const px = (P.st[k] * ca - P.st[k + 1] * sa) * Rr * 0.9, py = (P.st[k] * sa + P.st[k + 1] * ca) * Rr * 0.9, s = P.st[k + 2] * fxPr; c.moveTo(x + px + s, y + py); c.arc(x + px, y + py, s, 0, TAU); }
    c.fill();
    c.beginPath(); pathSigil(c, P.L, x, y, Rr * 0.82, age, 1.2); glowStroke(c, sc[1], 0.3 * cl, lw);
    drawSigilText(c, P.L, x, y, Rr * 0.82, age, 1.2, 0, 0.45 * cl, sc);
    c.beginPath();
    for (let k = 0; k < 160; k++) {
      const a = k / 160 * TAU + age * 2.6 + Math.random() * 0.05, r0 = Rr * (0.96 + Math.random() * 0.08), ln = Rr * (0.03 + Math.random() * 0.15), cA = Math.cos(a), sA = Math.sin(a);
      c.moveTo(x + cA * r0, y + sA * r0); c.lineTo(x + cA * r0 - sA * ln + cA * ln * 0.25, y + sA * r0 + cA * ln + sA * ln * 0.25);
    }
    fireStroke(c, sc, cl, lw * 1.1);
    emitRing(P, x, y, Rr, 130 * cl, dt, 1);
  }
  // flying sparks, drawn in three heat colours
  if (FX.sparks.length) {
    const p0 = new Path2D(), p1 = new Path2D(), p2 = new Path2D();
    for (let i = FX.sparks.length - 1; i >= 0; i--) {
      const s = FX.sparks[i]; s.t += dt;
      if (s.t > s.life) { FX.sparks[i] = FX.sparks[FX.sparks.length - 1]; FX.sparks.pop(); continue; }
      const d = Math.exp(-dt * 2.5), ca = Math.cos(s.w * dt), sa = Math.sin(s.w * dt), ox = s.vx; s.vx = (ox * ca - s.vy * sa) * d; s.vy = (ox * sa + s.vy * ca) * d + 260 * fxPr * dt * s.g; s.x += s.vx * dt; s.y += s.vy * dt;
      const u = s.t / s.life, p = u < 0.3 ? p0 : u < 0.65 ? p1 : p2;
      p.moveTo(s.x, s.y); p.lineTo(s.x - s.vx * 0.035, s.y - s.vy * 0.035);
    }
    c.lineWidth = lw * 1.2;
    c.globalAlpha = 0.95; c.strokeStyle = sc[2]; c.stroke(p0);
    c.globalAlpha = 0.85; c.strokeStyle = sc[1]; c.stroke(p1);
    c.globalAlpha = 0.6; c.strokeStyle = sc[0]; c.stroke(p2);
  }
  // game: targets, boss, bolts, power-ups, score pops and the HUD
  if (game.on && game.phase !== 'menu' && game.phase !== 'off') {
    for (const T of game.targets) {
      const fade = Math.min(1, T.age / 0.4) * (T.kind !== 'dark' && T.age > T.life - 0.6 ? Math.max(0, (T.life - T.age) / 0.6) : 1);
      const Rr = toSL(T.r) * fade; if (Rr < 2) continue;
      const jx = (Math.random() - 0.5) * T.wob * Rr * 0.15, jy = (Math.random() - 0.5) * T.wob * Rr * 0.15, x = toSX(T.x) + jx, y = toSY(T.y) + jy;
      if (T.kind === 'dark') {
        const u = T.age / T.life, warn = u > 0.72 ? 0.5 + 0.5 * Math.sin(time * 18) : 0;
        c.globalCompositeOperation = 'source-over';
        const g = c.createRadialGradient(x, y, 0, x, y, Rr); g.addColorStop(0, 'rgba(0,0,0,0.9)'); g.addColorStop(0.7, 'rgba(30,0,40,0.7)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        c.globalAlpha = 1; c.fillStyle = g; c.beginPath(); c.arc(x, y, Rr, 0, TAU); c.fill();
        c.globalCompositeOperation = 'lighter';
        c.beginPath(); pathSigil(c, T.L, x, y, Rr, -time * 0.9, 1.5 + T.wob * 4); glowStroke(c, '#b84aff', 0.8, lw);
        c.beginPath(); c.arc(x, y, Rr * 1.08, 0, TAU); glowStroke(c, warn ? '#ff3a4a' : '#7a2aff', 0.5 + 0.5 * warn, lw * (1.2 + warn));
        c.beginPath(); c.arc(x, y, Rr * 1.2, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0, T.hp)); glowStroke(c, '#ffffff', 0.5, lw * 1.3);
        continue;
      }
      const col = T.kind === 'gold' ? '#ffd54a' : T.kind === 'swift' ? '#7dffb0' : sc[1];
      const g = c.createRadialGradient(x, y, 0, x, y, Rr); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = 0.25 + 0.3 * T.wob; c.fillStyle = g; c.beginPath(); c.arc(x, y, Rr, 0, TAU); c.fill();
      if (T.kind === 'swift') { c.beginPath(); c.moveTo(x, y); c.lineTo(x - toSL(T.vx) * 0.25, y + toSL(T.vy) * 0.25); glowStroke(c, '#7dffb0', 0.5, lw * 3); }
      const fc = T.kind === 'gold' ? ['#ffb000', '#ffd54a', '#fff6d0'] : T.kind === 'swift' ? ['#00c870', '#7dffb0', '#eafff2'] : sc;
      c.beginPath(); pathSigil(c, T.L, x, y, Rr, time * 0.6 + T.age, 1.5 + T.wob * 5); fireStroke(c, fc, 0.85, lw * 0.9);
      if (T.kind === 'split') { c.beginPath(); c.moveTo(x, y - Rr * 0.9); c.lineTo(x, y + Rr * 0.9); c.moveTo(x + Rr * 0.95, y); c.arc(x, y, Rr * 0.95, 0, TAU); fireStroke(c, fc, 0.7, lw); }
      if (T.armor > 0) {
        c.beginPath();
        for (let k = 0; k <= 6; k++) { const a = k * TAU / 6 + time * 0.4, px = x + Math.cos(a) * Rr * 1.18, py = y + Math.sin(a) * Rr * 1.18; if (k) c.lineTo(px, py); else c.moveTo(px, py); }
        glowStroke(c, '#9fd8ff', 0.5 + 0.5 * T.armor, lw * 2.2);
      }
      c.beginPath(); c.arc(x, y, Rr * 1.3, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0, T.hp / (T.kind === 'split' ? 1.4 : 1))); glowStroke(c, '#ffffff', 0.55, lw * 1.4);
    }
    const B = game.boss;
    if (B) {
      const Rr = toSL(B.r), jx = (Math.random() - 0.5) * B.wob * Rr * 0.06, x = toSX(B.x) + jx, y = toSY(B.y);
      c.globalCompositeOperation = 'source-over';
      const g = c.createRadialGradient(x, y, 0, x, y, Rr * 1.1); g.addColorStop(0, 'rgba(0,0,0,0.92)'); g.addColorStop(0.75, 'rgba(40,0,20,0.75)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = 1; c.fillStyle = g; c.beginPath(); c.arc(x, y, Rr * 1.1, 0, TAU); c.fill();
      c.globalCompositeOperation = 'lighter';
      const bc = ['#b0002a', '#ff3a5a', '#ffd0d8'];
      c.beginPath(); pathSigil(c, B.L, x, y, Rr, B.age * (0.6 + 0.3 * B.phase), 1 + B.wob * 3); fireStroke(c, bc, 0.9, lw * 1.1);
      c.beginPath(); pathSigil(c, B.L2, x, y, Rr * 0.55, -B.age * 1.2 * B.phase, 1); fireStroke(c, bc, 0.75, lw);
      // the eye in the middle watches your hand
      const ea = Math.atan2(-(toSY(ctl.cy) - y), toSX(ctl.cx) - x), ex = x + Math.cos(ea) * Rr * 0.08, ey = y - Math.sin(ea) * Rr * 0.08;
      c.beginPath(); c.ellipse(ex, ey, Rr * 0.05, Rr * 0.13, 0, 0, TAU); glowStroke(c, '#ffe0a0', 0.95, lw * 1.6);
      if (B.armor > 0) {
        c.beginPath();
        for (let k = 0; k <= 8; k++) { const a = k * TAU / 8 + time * 0.3, px = x + Math.cos(a) * Rr * 1.12, py = y + Math.sin(a) * Rr * 1.12; if (k) c.lineTo(px, py); else c.moveTo(px, py); }
        glowStroke(c, '#9fd8ff', 0.4 + 0.6 * B.armor, lw * 2.6);
      }
    }
    for (const b of game.bolts) {
      const x = toSX(b.x), y = toSY(b.y), Rr = toSL(b.r);
      c.beginPath(); c.moveTo(x, y); c.lineTo(x - toSL(b.vx) * 0.22, y + toSL(b.vy) * 0.22); glowStroke(c, '#ff3a6a', 0.7, lw * 3);
      c.beginPath(); c.arc(x, y, Rr, 0, TAU); glowStroke(c, '#ff7a9a', 0.95, lw * 2);
      c.beginPath(); c.arc(x, y, Rr * 0.45, 0, TAU); glowStroke(c, '#ffffff', 0.8, lw * 1.5);
    }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const font = '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif';
    for (const P of game.pows) {
      const d = PWR[P.type], x = toSX(P.x), y = toSY(P.y), Rr = 22 * fxPr * (1 + 0.08 * Math.sin(P.age * 5)), fl = P.life - P.age < 2 ? 0.5 + 0.5 * Math.sin(P.age * 20) : 1;
      c.globalCompositeOperation = 'lighter';
      c.beginPath(); c.arc(x, y, Rr, 0, TAU); glowStroke(c, d.c, 0.9 * fl, lw * 2);
      c.beginPath(); c.arc(x, y, Rr * 1.35, P.age * 2, P.age * 2 + 4); glowStroke(c, d.c, 0.5 * fl, lw);
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = fl; c.fillStyle = d.c; c.font = `800 ${Math.round(17 * fxPr)}px ${font}`; c.fillText(d.g, x, y + fxPr);
    }
    c.globalCompositeOperation = 'source-over';
    for (let i = game.pops.length - 1; i >= 0; i--) {
      const p = game.pops[i], pl = p.life || 1.3; p.t += dt; if (p.t > pl) { game.pops.splice(i, 1); continue; }
      c.font = `800 ${Math.round((p.big ? 22 : 17) * fxPr)}px ${font}`;
      const half = Math.min(w / 2 - 4, c.measureText(p.txt).width / 2 + 10 * fxPr);
      const px = Math.max(half, Math.min(w - half, toSX(p.x))), py = toSY(p.y) - p.t * (p.life ? 14 : 46) * fxPr;
      c.globalAlpha = Math.min(1, (pl - p.t) * 2, p.t * 8 + 0.3);
      c.lineWidth = 4 * fxPr; c.lineJoin = 'round'; c.strokeStyle = 'rgba(0,0,0,0.55)'; c.strokeText(p.txt, px, py);
      c.fillStyle = p.col; c.fillText(p.txt, px, py);
    }
    const top = 44 * fxPr, cx0 = w / 2;
    c.globalAlpha = 0.95; c.fillStyle = '#ffffff'; c.font = `800 ${Math.round(28 * fxPr)}px ${font}`; c.fillText(game.score.toLocaleString('tr-TR'), cx0, top);
    c.globalAlpha = 0.62; c.font = `600 ${Math.round(12 * fxPr)}px ${font}`;
    const left = Math.max(0, game.quota - game.spawned) + game.targets.length;
    const sub = game.mode === 'adv' ? (game.boss ? `dalga ${game.wave} · boss` : game.breakT > 0 ? `dalga ${game.wave} tamam` : `dalga ${game.wave} · ${left} mühür`) : game.mode === 'surv' ? `${Math.floor(game.t / 60)}:${String(Math.floor(game.t % 60)).padStart(2, '0')} · seviye ${game.level}` : `seviye ${game.level}`;
    c.fillText(`${sub} · en iyi ${Math.max(game.best, game.score).toLocaleString('tr-TR')}`, cx0, top + 23 * fxPr);
    const sideY = top - 6 * fxPr, lx0 = Math.max(26 * fxPr, w * 0.045), rx1 = w - Math.max(26 * fxPr, w * 0.045);
    if (game.mode === 'time') {
      const tl = Math.max(0, Math.ceil(game.timeLeft)), low = tl <= 10;
      c.textAlign = 'left'; c.globalAlpha = 1; c.fillStyle = low ? '#ff6a7a' : sc[2];
      c.font = `800 ${Math.round((low ? 24 + 3 * Math.max(0, Math.sin(time * 9)) : 21) * fxPr)}px ${font}`; c.fillText(tl + ' sn', lx0, sideY + 2 * fxPr);
    } else {
      c.globalCompositeOperation = 'lighter';
      const nl = Math.max(3, game.lives), bl2 = time < (game.inv || 0) ? (Math.sin(time * 30) > 0 ? 1 : 0.25) : 1;
      for (let k = 0; k < nl; k++) {
        const lx = lx0 + 8 * fxPr + k * 22 * fxPr, on = k < game.lives;
        c.beginPath(); c.arc(lx, sideY, 6.5 * fxPr, 0, TAU); c.moveTo(lx + 3 * fxPr, sideY); c.arc(lx, sideY, 3 * fxPr, 0, TAU);
        if (on) fireStroke(c, sc, 0.95 * bl2, lw); else glowStroke(c, '#ffffff', 0.18, lw);
      }
    }
    // mana bar on the right, the power-ups that are running under it
    const bw = Math.min(120 * fxPr, w * 0.24), bh = 5 * fxPr, full = game.mana >= 1, mx = rx1 - bw;
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.25; c.fillStyle = '#ffffff'; c.fillRect(mx, sideY - bh / 2, bw, bh);
    c.globalAlpha = full ? 0.75 + 0.25 * Math.sin(time * 8) : 0.9; c.fillStyle = full ? '#e0b0ff' : '#a070ff'; c.fillRect(mx, sideY - bh / 2, bw * game.mana, bh);
    c.textAlign = 'right'; c.globalAlpha = full ? 0.95 : 0.55; c.fillStyle = full ? '#e0b0ff' : '#c9b8e8'; c.font = `700 ${Math.round(11 * fxPr)}px ${font}`;
    c.fillText(full ? 'süper güç hazır' : 'mana', rx1, sideY + 13 * fxPr);
    c.textAlign = 'center';
    const act = Object.keys(game.fx).filter(k => game.fx[k] > 0);
    act.forEach((k, n) => {
      const d = PWR[k], ax = rx1 - 11 * fxPr - n * 30 * fxPr, ay = sideY + 36 * fxPr;
      c.globalAlpha = 0.9; c.fillStyle = d.c; c.font = `800 ${Math.round(12 * fxPr)}px ${font}`; c.fillText(d.g, ax, ay);
      c.globalCompositeOperation = 'lighter'; c.beginPath(); c.arc(ax, ay, 11 * fxPr, -Math.PI / 2, -Math.PI / 2 + TAU * game.fx[k] / d.d); glowStroke(c, d.c, 0.8, lw); c.globalCompositeOperation = 'source-over';
    });
    let yy = top + 48 * fxPr;
    if (game.combo > 1 && time - game.comboT < 2.6) {
      const mm = mult();
      c.globalAlpha = 0.95; c.fillStyle = sc[1]; c.font = `800 ${Math.round(16 * fxPr)}px ${font}`; c.fillText(`${game.combo} kombo · ×${mm % 1 ? mm.toFixed(1) : mm}`, cx0, yy);
      c.globalAlpha = 0.5; c.fillRect(cx0 - 40 * fxPr, yy + 11 * fxPr, 80 * fxPr * Math.max(0, 1 - (time - game.comboT) / 2.6), 2 * fxPr);
    }
    if (B) {
      const by = h - 104 * fxPr, bw2 = Math.min(w * 0.6, 420 * fxPr);
      c.globalAlpha = 0.9; c.fillStyle = '#ffd0d8'; c.font = `700 ${Math.round(13 * fxPr)}px ${font}`; c.fillText(B.name, cx0, by - 14 * fxPr);
      c.globalAlpha = 0.3; c.fillStyle = '#ffffff'; c.fillRect(cx0 - bw2 / 2, by - 4 * fxPr, bw2, 8 * fxPr);
      c.globalAlpha = 0.95; c.fillStyle = '#ff3a5a'; c.fillRect(cx0 - bw2 / 2, by - 4 * fxPr, bw2 * Math.max(0, B.hp), 8 * fxPr);
      if (B.armor > 0) { c.fillStyle = '#9fd8ff'; c.globalAlpha = 0.8; c.fillRect(cx0 - bw2 / 2, by + 6 * fxPr, bw2 * B.armor, 3 * fxPr); }
      c.globalAlpha = 0.4; c.fillStyle = '#ffffff'; for (const q of [1 / 3, 2 / 3]) c.fillRect(cx0 - bw2 / 2 + bw2 * q - fxPr, by - 4 * fxPr, 2 * fxPr, 8 * fxPr);
    }
    if (game.banner) {
      const bn = game.banner, a = Math.min(1, bn.t * 4) * Math.min(1, (2.6 - bn.t) * 2), s = 1 + 0.15 * Math.max(0, 1 - bn.t * 3);
      c.globalAlpha = Math.max(0, a); c.fillStyle = bn.col || sc[2]; c.font = `800 ${Math.round(38 * s * fxPr)}px ${font}`; c.fillText(bn.txt, cx0, h * 0.4);
      if (bn.sub) { c.globalAlpha = Math.max(0, a) * 0.85; c.fillStyle = '#ffffff'; c.font = `600 ${Math.round(16 * fxPr)}px ${font}`; c.fillText(bn.sub, cx0, h * 0.4 + 34 * fxPr); }
    }
    if (game.phase === 'count') {
      const nn = Math.ceil(game.cd), fr = game.cd - Math.floor(game.cd);
      c.globalAlpha = Math.min(1, fr * 2); c.fillStyle = sc[2]; c.font = `800 ${Math.round((70 + 30 * fr) * fxPr)}px ${font}`;
      c.fillText(nn > 0 ? String(nn) : '', cx0, h / 2 + 40 * fxPr);
    }
    if ((sheetOpen || game.paused) && game.phase === 'play') {
      c.globalAlpha = 0.35; c.fillStyle = '#000000'; c.fillRect(0, 0, w, h);
      c.globalAlpha = 0.95; c.fillStyle = '#ffffff'; c.font = `800 ${Math.round(24 * fxPr)}px ${font}`; c.fillText(game.autoP ? 'Elini göremiyorum' : 'Duraklatıldı', cx0, h / 2);
      c.globalAlpha = 0.75; c.font = `600 ${Math.round(14 * fxPr)}px ${font}`;
      c.fillText(sheetOpen ? 'Menüyü kapatınca sürer' : game.autoP ? 'Elini kameraya göster, oyun kendiliğinden sürer' : 'Devam etmek için ekrana dokun ya da Esc', cx0, h / 2 + 30 * fxPr);
    }
    c.globalCompositeOperation = 'lighter';
  }
  arcanaDraw(dt, now);
  // flash (white for power, red when a life is lost)
  if (FX.flash > 0.01) {
    const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.75); g.addColorStop(0, '#ffffff'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.globalAlpha = Math.min(1, FX.flash) * (RM ? 0.14 : 0.3); c.fillStyle = g; c.fillRect(0, 0, w, h);
    FX.flash *= Math.exp(-dt * 5);
  }
  if (FX.red > 0.01) {
    c.globalCompositeOperation = 'source-over';
    const g = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75); g.addColorStop(0, 'rgba(255,0,40,0)'); g.addColorStop(1, 'rgba(255,20,50,0.9)');
    c.globalAlpha = FX.red * 0.5; c.fillStyle = g; c.fillRect(0, 0, w, h);
    FX.red *= Math.exp(-dt * 3);
  }
  if (game.on && game.phase === 'play' && game.mode !== 'time' && game.lives === 1 && !game.paused) {
    c.globalCompositeOperation = 'source-over';
    const g = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.4, w / 2, h / 2, Math.max(w, h) * 0.75); g.addColorStop(0, 'rgba(255,0,40,0)'); g.addColorStop(1, 'rgba(255,20,50,0.9)');
    c.globalAlpha = 0.1 + 0.08 * Math.max(0, Math.sin(time * 5.5)); c.fillStyle = g; c.fillRect(0, 0, w, h);
  }
  c.globalAlpha = 1;
}
