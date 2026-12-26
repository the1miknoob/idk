'use strict';
/* The page around the board: buttons, keys, swipes, cards, sounds and scores. The rules are in rules.js and modes.js, the pictures in draw.js.
   Everything the classic game doesn't need is only loaded when somebody opens it: see need(). */
const $ = id => document.getElementById(id), cv = $('c'), calm = () => GS.calm();
/* ✏️ EDIT: milliseconds for one cell. (These are the speeds the first Snake here really had on a normal screen, so old best scores stay fair) */
const SPEEDS = { chill: 150, normal: 117, fast: 83 };
/* ✏️ EDIT: the ways to play: picture, name, what you do. more: files it needs */
const WAYS = {
  classic: ['🐍', 'Classic', "Eat apples to grow. Don't hit the walls or yourself!"],
  arena: ['⚔', 'Arena', 'You against computer snakes. Make them crash into you!', 'modes.js', 'ai.js'],
  puzzles: ['🧩', 'Puzzles', 'One step at a time. Eat everything, then find the way out.', 'puzzle.js', 'levels.js', 'puzzles.js'],
  boss: ['🐉', 'Bosses', 'Grab the bolts. Every bolt takes a bite out of the big snake.', 'modes.js', 'ai.js'],
  duo: ['👥', '2 players', 'Two snakes, one screen. Last one on the board wins the round.', 'modes.js'],
  daily: ['📅', 'Today', 'A new board every day, the same one for everybody.', 'modes.js'],
  portals: ['🌀', 'Portals', 'Go in at one ring and come out at the other one.', 'modes.js'],
  maze: ['▦', 'Maze', 'Eat 7 apples in the maze, then the next one opens.', 'modes.js'],
  runaway: ['🏃', 'Runaway', 'These apples have legs. Catch them!', 'modes.js'],
  bricks: ['🧱', 'Bricks', 'Every apple leaves a stone on the board.', 'modes.js'],
  ice: ['❄', 'Ice', "You can't turn on ice. Think before you slide!", 'modes.js'],
  rush: ['⏱', 'Rush', '60 seconds. Eat fast: quick bites in a row count more.', 'modes.js'],
  snip: ['🪓', 'Snip', 'Bite your own tail! Everything you cut off turns into points.', 'modes.js'],
  squeeze: ['⛶', 'Squeeze', 'The walls come closer. 3 apples push them back.', 'modes.js'],
  night: ['🌙', 'Night', 'You only see what is close to your head.', 'modes.js'],
  party: ['🎉', 'Party', 'Power-ups everywhere. Try them all!', 'modes.js'],
  tiny: ['🐜', 'Tiny', 'A very small board. Can you fill all of it?', 'modes.js'],
  own: ['🔨', 'Build', 'Make your own level and send it to a friend.', 'modes.js', 'puzzle.js', 'levels.js', 'puzzles.js', 'editor.js'],
};
const pick = (v, list, d) => list.includes(v) ? v : d, obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
const saved = obj(GS.store.get('snake-opts', {}));
const opts = { speed: pick(saved.speed, ['chill', 'normal', 'fast'], 'normal'), walls: pick(saved.walls, ['walls', 'wrap'], 'walls'), rivals: pick(saved.rivals, ['easy', 'normal', 'hard'], 'easy'), many: pick(saved.many, ['2', '4', '6'], '4'), goal: pick(saved.goal, ['last', 'points'], 'last'),
  tails: pick(saved.tails, ['apples', 'endless'], 'apples'), gifts: pick(saved.gifts, ['on', 'off'], 'on'), stage: pick(saved.stage, ['0', '1', '2', '3', '4'], '0'), pad: saved.pad !== false, skin: pick(saved.skin, Object.keys(Draw.SKINS), 'blue'), board: pick(saved.board, Object.keys(Draw.BOARDS), 'meadow'), hat: pick(saved.hat, ['crown', 'cap', 'party', 'flower', 'top', 'phones', 'wizard'], '') };
const keepOpts = () => GS.store.set('snake-opts', opts);
let mode = 'classic', state = 'ready', score = 0, W = null, acc = 0, lastT = 0, overAt = 0, run = {}, rounds = [0, 0], today = null, still = true, special = null, worldId = 0;
const dared = GS.dare && /^snake-(chill|normal|fast)-(walls|wrap)$/.exec(GS.dare.id); if (dared) [, opts.speed, opts.walls] = dared;   // (a friend's challenge opens in the mode they played)
const dareWay = GS.dare && /^snk-([a-z]+)(?:-(easy|normal|hard))?$/.exec(GS.dare.id);

// ---------- Files that are only loaded when they're needed ----------
const files = {}, need = f => files[f] = files[f] || new Promise((ok, no) => { const s = document.createElement('script'); s.src = f; s.onload = ok; s.onerror = () => { delete files[f]; s.remove(); no(); }; document.head.appendChild(s); });
const needAll = async list => { for (const f of list) await need(f); };

// ---------- What you've done so far (for the statistics, the missions and the looks you can earn) ----------
const stats = (() => { const s = obj(GS.store.get('snake-stats', {})), n = v => Number.isFinite(v) && v > 0 ? v : 0, map = o => Object.fromEntries(Object.entries(obj(o)).filter(([k, v]) => /^[\w-]{1,20}$/.test(k) && Number.isFinite(v))); return { games: n(s.games), apples: n(s.apples), gold: n(s.gold), powers: n(s.powers), time: n(s.time), longest: n(s.longest), kills: n(s.kills), snips: n(s.snips), boss: n(s.boss), days: n(s.days), why: map(s.why), plays: map(s.plays), wins: map(s.wins) }; })();
const bestKey = (m = mode) => m === 'classic' ? `snake-${opts.speed}-${opts.walls}` : m === 'arena' ? `snk-arena-${opts.rivals}` : m === 'boss' ? 'snk-boss' : `snk-${m}`;
const counts = () => !['duo', 'own', 'puzzles', 'daily', 'boss'].includes(mode) && !(mode === 'arena' && opts.goal === 'last');   // (does this way to play have a best score?)
const keep = () => { if ((state === 'playing' || state === 'paused') && score && counts()) GS.best(bestKey(), score); };       // (your score counts even if you leave or change the settings halfway)
GS.leaving(keep);
function dayInfo() { const d = new Date(), key = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'), n = Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5), list = ['portals', 'bricks', 'runaway', 'maze', 'rush', 'ice', 'snip', 'squeeze', 'party', 'night']; return { key, m: list[n % 10], seed: n * 7919 + 13 }; }

// ---------- One game ----------
function build() {
  const me = { skin: opts.skin, hat: opts.hat }; let w; special = null; today = null;
  if (mode === 'classic') w = Rules.make('classic', { ms: SPEEDS[opts.speed], wrap: opts.walls === 'wrap' });
  else if (mode === 'daily') { today = dayInfo(); w = Rules.make(today.m, { seed: today.seed }); }
  else if (mode === 'arena') { const cast = Bot.cast(opts.rivals, +opts.many, opts.skin); w = Rules.make('arena', { n: +opts.many, cast: [{ ...me, tag: 'You' }, ...cast], respawn: opts.goal === 'points', time: opts.goal === 'points' ? 120 : 0 }); w.think = Bot.think; w.hold = 14; }
  else if (mode === 'boss') { w = Rules.make('boss', { stage: +opts.stage }); w.think = Bot.think; w.hold = 14; }
  else if (mode === 'duo') { w = Rules.make('duo', { trail: opts.tails === 'endless', apples: opts.tails === 'endless' ? 0 : 4, gifts: opts.gifts === 'on' }); w.hold = 16; Object.assign(w.snakes[1], { skin: opts.skin === 'red' ? 'orange' : 'red', hat: '' }); }
  else if (mode === 'own') w = Rules.make('own', Editor.make());
  else w = Rules.make(mode, {});
  w.id = ++worldId; Object.assign(w.snakes[0], me); W = w; acc = 0; score = 0; still = true; Draw.clear(); run = { mode: today ? today.m : mode, daily: !!today, apples: 0, gold: 0, powers: 0, snips: 0, kills: 0, big: 0, at: 0, crashes: 0 }; showScore();
}
// The key you clicked last must not hear the space bar while you play
const letGo = () => setTimeout(() => { const a = document.activeElement; if (state === 'playing' && a && a.closest('.side, .overlay')) a.blur(); }, 60);
// The snake waits for your first turn (hold = 1). A paused game that goes on counts down: 3, 2, 1 (hold = the moment it ends)
let hold = 0;
function setHold(v, step = 500) { hold = v > 1 ? performance.now() + v * step : v; setHold.step = step; const w = $('wait'); w.hidden = !v; w.classList.toggle('count', v > 1); w.textContent = v > 1 ? v : matchMedia('(pointer: coarse)').matches ? 'Swipe to go' : 'Press an arrow key to go'; }
function countDown() { const n = Math.ceil((hold - performance.now()) / setHold.step); if (n < 1) setHold(0); else if ($('wait').textContent !== String(n)) $('wait').textContent = n; }
function start(d) {
  if (mode === 'puzzles') return window.Puzzles && Puzzles.start(); build();
  state = 'playing'; still = false; W.snakes.forEach(s => { s.next = W.beat + 2; s.moved = W.beat; s.dur = 2; }); $('overlay').classList.remove('show'); look(); letGo(); GS.played('snake');
  acc = 0; setHold(mode === 'duo' || typeof d === 'number' ? 0 : 1);
  if (typeof d === 'number') { Rules.about(W, W.snakes[0], d); Rules.turn(W.snakes[0], d); } if (cv.getBoundingClientRect().top < 0) scrollTo(0, 0);
}
function pause() {
  if (state === 'playing') { state = 'paused'; $('wait').hidden = true; card(`<h2>Paused</h2><p>Take your time.</p><div class="row"><button class="btn primary" id="go">Resume</button>${mode === 'classic' ? '' : '<button class="btn" id="quit">Stop</button>'}</div>`); $('go').onclick = pause; if ($('quit')) $('quit').onclick = () => { keep(); setHold(0); state = 'ready'; ready(); }; }
  else if (state === 'paused') { state = 'playing'; if (!special) setHold(hold === 1 ? 1 : 3); lastT = performance.now(); $('overlay').classList.remove('show'); look(); }
}
const WHY = { wall: 'You hit the wall', tail: 'You hit your tail', stone: 'You hit a stone', hole: 'You fell into a hole', squeeze: 'The walls caught you', snake: 'You hit another snake' };
function die() {   // the game is over: work out what it was worth, then show the card
  if (state === 'over') return; state = 'over'; overAt = performance.now(); look();
  const s = W.snakes[0], id = bestKey(), won = W.won; let res = null, title = '', text = `Length ${s.body.length}`, extra = '', big = score, share = '';
  title = won ? 'You did it!' : WHY[s.why] || 'Game over'; if (s.why === 'snake' && W.snakes[s.by]) title = s.by === 0 ? WHY.tail : `You hit ${W.snakes[s.by].name || 'another snake'}`; if (W.R.time && !won) title = "Time's up";
  Object.assign(run, { score, won, len: s.longest, why: s.why, time: Math.round(run.at / 1000) });
  if (counts()) { res = GS.best(id, score); share = `🐍 I scored ${score} in Snake (${mode === 'classic' ? opts.speed + (opts.walls === 'wrap' ? ', no walls' : '') : WAYS[mode][1] + (mode === 'arena' ? ', ' + opts.rivals : '')}). Can you beat it?`; }
  else if (mode === 'daily') { const d = obj(GS.store.get('snake-daily', {})), same = d.key === today.key, old = same && Number.isFinite(d.best) ? d.best : 0; res = { best: Math.max(old, score), isNew: same && score > old, first: !same }; if (!same) stats.days++; GS.store.set('snake-daily', { key: today.key, best: res.best, tries: (same ? d.tries | 0 : 0) + 1 }); GS.result('snk-daily', score); text = `${WAYS[today.m][1]}, try ${same ? (d.tries | 0) + 1 : 1} today`; share = `📅 I got ${score} on today's Snake board (${WAYS[today.m][1]}). It's the same for everybody!`; }
  else if (mode === 'arena') { title = won ? 'You win!' : title; big = won ? '1st' : ['', '1st', '2nd', '3rd', '4th', '5th', '6th'][W.place] || W.place; text = won ? `The last of ${opts.many} snakes` : `of ${opts.many} snakes`; if (won) GS.result('snk-win', 1); }
  else if (mode === 'boss') { const n = +opts.stage; title = won ? `${W.B.name} is beaten!` : title; big = `${s.score} ⚡`; text = won ? (n < 4 ? 'The next one is waiting.' : 'You beat them all!') : 'So close! Try again.'; if (won) { stats.boss = Math.max(stats.boss, n + 1); GS.best('snk-boss', stats.boss); if (n < 4) extra = '<button class="btn gold" id="next">▶ Next boss</button>'; } }
  else if (mode === 'duo') { const r = W.winner; if (r >= 0) rounds[r]++; const top = Math.max(...rounds) >= 3; showScore(); title = r < 0 ? 'Both crashed!' : `${r ? 'Red' : 'Blue'} wins ${top ? 'the match!' : 'the round'}`; big = `${rounds[0]} : ${rounds[1]}`; text = top ? 'What a match!' : 'First to 3 wins the match'; if (top) rounds = [0, 0]; }
  else if (mode === 'own') { title = won ? 'Level done!' : title; extra = '<button class="btn" id="build">🔨 Build</button>'; }
  stats.games++; stats.apples += run.apples; stats.gold += run.gold; stats.powers += run.powers; stats.time += run.time; stats.kills += run.kills; stats.snips += run.snips; stats.longest = Math.max(stats.longest, run.len); stats.plays[run.mode] = (stats.plays[run.mode] || 0) + 1; if (!won && s.why) stats.why[s.why] = (stats.why[s.why] || 0) + 1; if (won || (mode === 'arena' && opts.goal === 'points' && W.snakes.every(o => o.score <= score))) stats.wins[mode === 'arena' ? 'arena-' + opts.rivals : mode] = (stats.wins[mode === 'arena' ? 'arena-' + opts.rivals : mode] || 0) + 1;
  GS.store.set('snake-stats', stats); GS.shareText = () => state === 'over' && share ? share : null;
  if ((res && res.isNew) || (won && !(mode === 'duo' && W.winner < 0))) { GS.confetti(); GS.sfx('win'); } else GS.sfx('hit'); GS.say(`${title}. ${big}`);
  if (mode === 'arena' && opts.goal === 'points') { const list = [...W.snakes].sort((a, b) => b.score - a.score), at = list.indexOf(s) + 1; title = at === 1 ? 'You win!' : `Number ${at} of ${list.length}`; text = list.slice(0, 3).map(o => `${o.id ? o.name : 'You'} ${o.score}`).join(' · '); if (at === 1) GS.result('snk-win', 1); }
  const over = W.id; setTimeout(() => {
    if (state !== 'over' || W.id !== over) return;
    card(`<h2></h2><p></p><div class="big">${big}</div>${!res ? '' : res.isNew ? '<div class="new-best">🏆 New best!</div>' : `<p>Best: ${res.best}</p>`}<div class="news" id="news"></div><div class="row" style="margin-top:12px"><button class="btn primary" id="go">${mode === 'duo' ? 'Next round' : 'Play again'}</button>${extra}</div>`, title, text);
    $('go').onclick = () => start(); if ($('build')) $('build').onclick = () => Editor.open(); if ($('next')) $('next').onclick = () => { opts.stage = String(+opts.stage + 1); keepOpts(); options(); start(); };
  }, calm() ? 120 : 420);
  need('extras.js').then(() => Extras.after(run)).catch(() => {});
}
function card(html, title, text) { $('card').innerHTML = html; if (title !== undefined) { $('card').querySelector('h2').textContent = title; $('card').querySelector('p').textContent = text; } $('overlay').classList.add('show'); look(); }

// ---------- What happened on the board: sounds, sparks, counting ----------
const note = (f, t = .07, k = 'triangle', v = .09, d = 0, to) => GS.tone(f, t, k, v, d, to);
function react() {
  const list = W.events; if (!list.length) return; W.events = [];
  for (const e of list) {
    const mine = e.s === 0 || (mode === 'duo' && e.s === 1), s = W.snakes[e.s];
    if (e.t === 'eat') {
      const P = Draw.POWER[e.k], col = P ? P[1] : e.k === 'gold' ? '#ffc31f' : e.k === 'crumb' ? '#ffb648' : '#ef3e4a'; Draw.burst(e.x, e.y, col, calm() ? 3 : mine ? 10 : 4); if (!mine) continue;
      if (e.k === 'apple' || e.k === 'crumb') { if (e.s === 0) run.apples++; const n = 520 * 2 ** ([0, 2, 4, 7, 9, 12, 9, 7][s.eaten % 8] / 12); note(n, .06); note(n * 1.5, .07, 'triangle', .07, .05); GS.buzz(8); }
      else if (e.k === 'gold') { run.gold++; [660, 880, 1100, 1320].forEach((f, i) => note(f, .08, 'triangle', .09, i * .05)); Draw.word('+' + e.pts, e.x, e.y, '#ffe14d', 1.2); GS.buzz(18); }
      else { run.powers++; [440, 587, 880].forEach((f, i) => note(f, .08, 'square', .04, i * .06)); GS.buzz(14); const names = { boost: 'Fast!', ghost: 'Ghost!', magnet: 'Magnet!', shield: 'Shield!', double: 'Double!', freeze: 'Freeze!', snip: 'Shorter!', hammer: 'Smash!', lamp: 'Light!', heart: '+1 heart' }; if (names[e.k]) Draw.word(names[e.k], e.x, e.y); }
    }
    else if (e.t === 'die') { const K = Draw.SKINS[s.skin] || Draw.SKINS.blue; Draw.burst(e.x, e.y, K.c[0], calm() ? 5 : 22, 1.5); Draw.ring(e.x, e.y, mine ? '#ff3d5e' : '#fff', 2.4); if (mine) { if (s.back) GS.sfx('hit'); if (!calm()) Draw.shake(.45); run.crashes++; } else { note(300, .18, 'square', .04, 0, 90); if (e.by === 0) { run.kills++; Draw.word(W.R.boss ? '' : 'Got one!', e.x, e.y, '#ffe14d', 1.1); GS.sfx('level'); } } }
    else if (e.t === 'portal') { if (mine) note(330, .16, 'sine', .1, 0, 990); Draw.ring(e.x2, e.y2, '#fff', 1); }
    else if (e.t === 'snip') { run.snips += e.n; run.big = Math.max(run.big, e.n); Draw.word(e.times > 1 ? `+${e.n} x${e.times}` : `+${e.n}`, e.x, e.y, e.times > 1 ? '#ffe14d' : '#fff', 1 + e.times * .15); note(900, .12, 'square', .05, 0, 300); GS.sfx('pop'); GS.buzz(25); }
    else if (e.t === 'cut') { const col = Draw.SKINS[s.skin] ? Draw.SKINS[s.skin].c[0] : '#4d74f2'; e.cells.slice(0, 24).forEach(p => Draw.burst(p[0], p[1], col, calm() ? 1 : 3, .7)); }
    else if (e.t === 'combo') Draw.word('x' + e.n, e.x, e.y, '#ffe14d', .8 + e.n * .12);
    else if (e.t === 'ouch') { Draw.word('−5 s', e.x, e.y, '#ff8a9a', 1.3); GS.sfx('error'); run.crashes++; if (!calm()) Draw.shake(.3); }
    else if (e.t === 'saved') { Draw.ring(e.x, e.y, '#39b3ff', 2.2); if (mine) { Draw.word('Saved!', e.x, e.y); note(500, .15, 'sine', .1, 0, 800); } }
    else if (e.t === 'stone' || e.t === 'crack') { Draw.burst(e.x, e.y, '#8b98b1', 5, .7); note(150, .05, 'square', .03); }
    else if (e.t === 'smash') Draw.burst(e.x, e.y, '#8b98b1', 6);
    else if (e.t === 'zap') { Draw.zap(e.x, e.y, e.x2, e.y2); note(1200, .2, 'sawtooth', .06, 0, 200); if (!calm()) Draw.shake(.25); GS.buzz(20); }
    else if (e.t === 'close') { note(110, .2, 'square', .05, 0, 70); if (!calm()) Draw.shake(.15); } else if (e.t === 'push') { note(220, .2, 'triangle', .1, 0, 440); GS.toast('The walls go back a bit!', 1100); }
    else if (e.t === 'level') { GS.sfx('level'); GS.toast(`Maze ${e.n}`, 1200); } else if (e.t === 'dig') note(80, .6, 'square', .06, 0, 50); else if (e.t === 'up') { Draw.burst(e.x, e.y, '#8a5a2c', 20, 1.6); note(70, .3, 'sawtooth', .08); if (!calm()) Draw.shake(.4); }
    else if (e.t === 'back' && mine) GS.toast(`${s.lives} ${s.lives === 1 ? 'heart' : 'hearts'} left`, 1200);
  }
}
let shown = '';
function showScore() {   // the chips above the board
  const s = W.snakes[0]; score = state === 'over' ? score : s.score; let ex = '', lab = '', b = counts() ? Math.max(score, GS.best(bestKey()) || 0) : null;
  if (W.R.time) { lab = 'Time'; ex = Math.ceil(W.left * W.ms / 2000); } else if (mode === 'boss') { lab = 'Hearts'; ex = '❤'.repeat(Math.max(0, s.alive || s.back ? s.lives : 0)) || '0'; } else if (mode === 'arena') { lab = 'Left'; ex = W.snakes.filter(o => o.alive).length; } else if (W.level) { lab = 'Maze'; ex = W.level; }
  if (mode === 'duo') { lab = 'Red'; ex = rounds[1]; }
  if (mode === 'daily') { const d = obj(GS.store.get('snake-daily', {})); b = today && d.key === today.key && Number.isFinite(d.best) ? Math.max(d.best, score) : score; }
  const t = [mode, mode === 'duo' ? rounds[0] : score, b, ex, lab].join('|'); if (t === shown) return; shown = t; $('sclabel').textContent = mode === 'duo' ? 'Blue' : 'Score'; $('score').textContent = mode === 'duo' ? rounds[0] : score; $('bestbox').hidden = b === null; $('best').textContent = b === null ? '' : b; $('extrabox').hidden = lab === ''; $('exlabel').textContent = lab; $('extra').textContent = ex;
}
function hud(c, S, dpr, { box, label, SKINS, POWER }) {   // small things on top of the board: who's leading, which power-ups work, a map
  const u = dpr, me = W.snakes[0]; if (state !== 'playing' && state !== 'over') return; let x = 10 * u;
  const pills = (s, y, right) => { let X = right ? S - 10 * u : x; for (const k of ['boost', 'ghost', 'magnet', 'double', 'shield', 'slow']) { const left = (s.fx[k] || 0) - W.beat; if (left <= 0 || (k === 'ghost' && left < 10)) continue; const P = POWER[k] || POWER.freeze, full = Rules.sec(W, Rules.KINDS[k === 'slow' ? 'freeze' : k].fx), z = 30 * u; if (right) X -= z; c.fillStyle = 'rgba(8,12,30,.45)'; box(c, X, y, z, z, 9 * u); c.fill(); c.fillStyle = P[1]; const h = k === 'shield' ? z : z * Math.min(1, left / full); c.save(); box(c, X, y, z, z, 9 * u); c.clip(); c.fillRect(X, y + z - h, z, h); c.restore(); c.fillStyle = '#fff'; c.font = `${17 * u}px "Site Icons", Rubik`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(P[0], X + z / 2, y + z / 2); X += right ? -6 * u : z + 6 * u; } };
  if (mode === 'arena') {
    const list = [...W.snakes].sort((a, b) => b.alive - a.alive || (W.R.respawn ? b.score - a.score : b.body.length - a.body.length)), row = 19 * u; c.fillStyle = 'rgba(8,12,30,.5)'; box(c, x, x, 112 * u, row * list.length + 8 * u, 10 * u); c.fill(); c.textBaseline = 'middle';
    list.forEach((s, i) => { const y = x + 4 * u + row * (i + .5); c.globalAlpha = s.alive || s.back ? 1 : .4; c.fillStyle = SKINS[s.skin].c[0]; box(c, x + 8 * u, y - 5 * u, 10 * u, 10 * u, 3 * u); c.fill(); c.fillStyle = s === me ? '#ffe14d' : '#fff'; c.font = `${s === me ? 700 : 500} ${12.5 * u}px Rubik`; c.textAlign = 'left'; c.fillText(s === me ? 'You' : s.name, x + 24 * u, y); c.textAlign = 'right'; c.fillText(W.R.respawn ? s.score : s.alive ? s.body.length : '✕', x + 104 * u, y); }); c.globalAlpha = 1;
    const z = 84 * u, X = S - z - 10 * u, k = z / W.W; c.fillStyle = 'rgba(8,12,30,.5)'; box(c, X, X, z, z, 10 * u); c.fill(); const r = W.ring || 0; c.strokeStyle = '#ff5a6e'; c.lineWidth = 1.5 * u; if (r) c.strokeRect(X + r * k, X + r * k, z - 2 * r * k, z - 2 * r * k);
    for (const s of W.snakes) if (s.alive) { c.fillStyle = s === me ? '#ffe14d' : SKINS[s.skin].c[0]; for (const p of s.body) c.fillRect(X + p.x * k, X + p.y * k, Math.max(2 * u, k), Math.max(2 * u, k)); } pills(me, x + row * list.length + 16 * u);
  } else { pills(me, x); if (mode === 'duo') pills(W.snakes[1], x, true); }
  if (mode === 'boss') { let n = 0; for (const s of W.snakes) if (s.boss && s.alive) n += W.hole ? W.hole.n : s.body.length + s.grow; const z = S * .5, X = S * .25, y = 12 * u; c.fillStyle = 'rgba(8,12,30,.6)'; box(c, X, y, z, 22 * u, 8 * u); c.fill(); c.fillStyle = '#d8304a'; box(c, X + 3 * u, y + 3 * u, Math.max(0, (z - 6 * u) * Math.min(1, n / W.full)), 16 * u, 6 * u); c.fill(); label(W.B.name, S / 2, y + 11.5 * u, '#fff', 12.5 * u); }
  if (W.R.time && W.left * W.ms / 2000 < 10.4 && state === 'playing') label(Math.ceil(W.left * W.ms / 2000), S / 2, 34 * u, '#ffe14d', 34 * u, .9);
  if (W.hold > 0 && state === 'playing') label(W.hold > 5 ? 'Ready…' : 'Go!', S / 2, S * .36, '#fff', 40 * u);
}
let calmV = false, darkV = false, frames = 0;
function loop(t) {
  requestAnimationFrame(loop); const dt = Math.min(120, t - lastT); lastT = t; if (special) return special(t, dt);
  if (state === 'playing' && hold > 1) countDown();
  if (state === 'playing' && !hold) { acc += dt; let b = W.ms / 2; while (acc >= b && state === 'playing') { acc -= b; Rules.step(W); run.at += b; react(); showScore(); b = W.ms / 2; if (W.over) die(); } }
  if (frames++ % 30 === 0) { calmV = calm(); darkV = Look.isDark(); }
  if (state !== 'playing' && t - overAt > 1500 && frames % 2) return;   // (a waiting board doesn't need 60 pictures a second)
  Draw.frame(W, state === 'playing' ? Math.min(1, acc / (W.ms / 2)) : still ? 0 : .99, t, { still, dark: darkV, calm: calmV, board: opts.board, camera: W.W > 26, bright: state === 'ready', hud });
}

// ---------- The menu next to (or under) the board ----------
function look() { const m = document.querySelector('main'); m.dataset.state = state; m.dataset.mode = mode; m.classList.toggle('pad', opts.pad && mode !== 'duo'); $('pause').hidden = state !== 'playing'; }
const seg = (key, list, name) => `<div class="seg" id="${key}" role="group" aria-label="${name}">${list.map(([v, t]) => `<button type="button" data-v="${v}"${String(opts[key]) === v ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"'}>${t}</button>`).join('')}</div>`;
function options() {
  const S = { classic: [['speed', [['chill', '🐢 Chill'], ['normal', '🐍 Normal'], ['fast', '⚡ Fast']], 'Speed'], ['walls', [['walls', '🧱 Walls'], ['wrap', '🌀 No walls']], 'Walls']],
    arena: [['rivals', [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard']], 'How good they are'], ['many', [['2', '2'], ['4', '4'], ['6', '6 snakes']], 'How many snakes'], ['goal', [['last', 'Last one wins'], ['points', 'Most points']], 'How to win']],
    duo: [['tails', [['apples', 'Apples'], ['endless', 'Endless tails']], 'Tails'], ['gifts', [['on', 'Power-ups'], ['off', 'None']], 'Power-ups']], boss: [['stage', [0, 1, 2, 3, 4].map(i => [String(i), i <= stats.boss ? String(i + 1) : '🔒']), 'Boss']] }[mode] || [];
  $('opts').innerHTML = S.map(s => seg(...s)).join(''); $('opts').hidden = !S.length;
}
$('opts').addEventListener('click', e => {
  const b = e.target.closest('button'), g = b && b.parentNode.id; if (!b || !(g in opts)) return; if (g === 'stage' && +b.dataset.v > stats.boss) return GS.toast(`Beat boss ${stats.boss + 1} first`);
  keep(); opts[g] = b.dataset.v; if (g === 'tails' || g === 'gifts') rounds = [0, 0]; keepOpts(); options(); ready();
});
$('modes').innerHTML = Object.entries(WAYS).map(([k, v]) => `<button type="button" class="mode" data-m="${k}"><span aria-hidden="true">${v[0]}</span>${v[1]}</button>`).join('');
$('modes').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) go(b.dataset.m, true); });
async function go(m, tap) {   // choose a way to play
  if (tap) keep(); if (window.Puzzles) Puzzles.stop(); if (window.Editor) Editor.stop(); state = 'ready'; setHold(0);
  try { await needAll(WAYS[m].slice(3)); } catch (e) { GS.toast('That needs the internet once. Try again in a moment.', 2600); return; }
  mode = m; rounds = [0, 0]; document.querySelectorAll('.mode').forEach(b => { const on = b.dataset.m === m; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); options(); ready(); if (tap && cv.getBoundingClientRect().top < 0) scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' });
}
function ready() {
  state = 'ready'; overAt = performance.now(); special = null; if (mode === 'puzzles') { look(); return Puzzles.open(); } if (mode === 'own') { look(); return Editor.open(); }
  build(); const v = WAYS[mode]; let line = v[2]; if (mode === 'boss') line = `${W.B.name}: ${W.B.line} ${v[2]}`; if (mode === 'daily') line = `${WAYS[today.m][1]}: ${WAYS[today.m][2]} The same board for everybody, all day.`;
  if (mode === 'duo') line += matchMedia('(pointer: coarse)').matches ? ' Blue swipes on the lower half, red on the upper half.' : ' Blue: W A S D. Red: the arrow keys.';
  card(`<h2>${v[0]} ${mode === 'classic' ? 'Snake' : v[1]}</h2><p></p><div class="row"><button class="btn primary" id="go">▶ Start</button></div>`); $('card').querySelector('p').textContent = line; $('go').onclick = () => start();
}

// ---------- Keys, swipes, arrows on the screen ----------
const NAMES = { up: 0, right: 1, down: 2, left: 3 };
function turn(d, who = 0) {
  if (mode === 'own' && state === 'ready') return;   // (you're building: a stroke on the board paints)
  if (special) return Puzzles.turn(d); if (state === 'ready') return start(d); if (state === 'over') { if (performance.now() - overAt > 650) start(); return; }
  if (hold === 1 && state === 'playing') { Rules.about(W, W.snakes[0], d); setHold(0); }
  if (state === 'playing' && W.snakes[who]) Rules.turn(W.snakes[who], d);
}
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  const arrows = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 }, letters = { KeyW: 0, KeyD: 1, KeyS: 2, KeyA: 3 }, d = e.key in arrows ? arrows[e.key] : letters[e.code];
  if (d !== undefined) { if (mode === 'own' && state === 'ready') return; e.preventDefault(); if (!e.repeat || special) turn(d, mode === 'duo' && e.key in arrows ? 1 : 0); }
  else if (special) { if (mode !== 'own' || state === 'playing') Puzzles.key(e); }
  else if (e.code === 'Space' || e.key === 'p' || e.key === 'P') { if (e.code === 'Space' && state !== 'playing' && e.target.closest('button:not(#go), a')) return; e.preventDefault(); if (state === 'ready' || state === 'over') { if (mode !== 'own') start(); } else pause(); } else if (e.key === 'Escape' && state === 'playing') pause();
});
// A swipe counts as soon as your finger has moved a little, and you can turn again and again without letting go
// (it may start next to the board, too)
const fingers = new Map();
document.querySelector('main').addEventListener('pointerdown', e => { if (e.target !== cv && (state !== 'playing' || e.pointerType !== 'touch' || e.target.closest('button, a'))) return; const b = cv.getBoundingClientRect(), wide = innerWidth > innerHeight; fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, who: mode === 'duo' && e.pointerType === 'touch' ? +(wide ? e.clientX - b.left > b.width / 2 : e.clientY - b.top < b.height / 2) : 0 }); });
addEventListener('pointermove', e => { const f = fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 15) return; turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0), f.who); f.x = e.clientX; f.y = e.clientY; });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => fingers.delete(e.pointerId));
$('dpad').addEventListener('pointerdown', e => { const b = e.target.closest('[data-d]'); if (b) { e.preventDefault(); turn(NAMES[b.dataset.d]); GS.buzz(5); } });
$('dpad').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b && e.detail === 0) turn(NAMES[b.dataset.d]); });   // (for keyboards and screen readers)
$('pause').addEventListener('click', () => pause());
GS.onAway(() => { if (state === 'playing') pause(); });
$('tools').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) { if (state === 'playing') pause(); need('extras.js').then(() => Extras.open(b.dataset.t)).catch(() => GS.toast('That needs the internet once. Try again in a moment.', 2600)); } });
new ResizeObserver(() => Draw.resize()).observe(cv);

Draw.setup(cv); const shared = /^#l=([\w-]{10,6000})$/.exec(location.hash); go('classic');
if (shared) go('own').then(() => window.Editor && Editor.receive(shared[1])); else if (dareWay && WAYS[dareWay[1]]) { if (dareWay[2]) opts.rivals = dareWay[2]; if (dareWay[1] === 'arena') opts.goal = 'points'; go(dareWay[1]); }
addEventListener('hashchange', () => { const m = /^#l=([\w-]{10,6000})$/.exec(location.hash); if (m) go('own').then(() => window.Editor && Editor.receive(m[1])); });
requestAnimationFrame(loop);
