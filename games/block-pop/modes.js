'use strict';
// Block Pop, the other ways to play: adventure with its map, daily puzzle, falling pieces, against the clock, zen. (Two players: duel.js)
// ✏️ EDIT the worlds of the adventure: name, icon, color, and the one line that explains what's new
const WORLDS = [
  ['Meadow', '🌳', '#2f9e57', 'Pop a line with a gem in it to collect the gem'], ['Frost lake', '❄', '#2b8fd0', 'Ice needs two pops: the first one only breaks the ice'], ['Quarry', '⛏', '#7a828f', 'Stones never go away, but they do count for a full line'], ['Old castle', '🔑', '#a8762a', 'Locked blocks stay until you have popped every key'],
  ['Night city', '💡', '#5b4fc4', 'Pop a line across a lamp to switch it on'], ['Workshop', '🧩', '#c2497f', 'Put a block on every marked place to paint the picture'], ['Volcano', '🌋', '#cc4b2c', 'Pop the bombs before their number is down to 0'], ['Space', '🪐', '#3f56a8', 'Everything together, and strange new pieces'],
];
const LV = typeof BPLEVELS !== 'undefined' ? BPLEVELS : [], PER = 10, big = x => x.toLocaleString('en');
const advData = () => { const a = GS.store.get('blockpop-adv', {}), s = {}; if (a.s && typeof a.s === 'object') for (const k in a.s) if (LV[k] && a.s[k] >= 1) s[k] = Math.min(3, Math.floor(a.s[k])); return { s, lost: a.lost && typeof a.lost === 'object' ? a.lost : {}, skip: a.skip && typeof a.skip === 'object' ? a.skip : {} }; };
const openTo = a => { let n = 0; while (n < LV.length - 1 && (a.s[n] || a.skip[n])) n++; return n; }, starsOf = a => Object.values(a.s).reduce((x, y) => x + y, 0);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const starText = n => `<span class="stars" role="img" aria-label="${n} of 3 stars">${'★'.repeat(n)}<span>${'★'.repeat(3 - n)}</span></span>`;

// ---------- Which way to play is open ----------
function tab(which) { document.querySelectorAll('#tabs button, #tabs2 button').forEach(b => b.classList.toggle('on', b.dataset.go === which)); }
function screen(map) { $('map').hidden = !map; $('game').hidden = map; if (!map) layout(); }
function go(which) {
  if (demo) return; if (G && !G.over) save(); clearInterval(clock); $('overlay').classList.remove('show'); $('bar').hidden = true; tipText = ''; extraDraw = null;
  if (which === 'more') return openMore(); tab(which === 'classic' || which === 'adventure' || which === 'daily' ? which : 'more');
  $('restart').textContent = which === 'classic' ? '↻ New game' : '↻ Start again'; $('under').hidden = which === 'daily' || which === 'puzzle';
  if (which === 'adventure') { showMap(); return; } screen(false);
  if (which === 'classic') loadClassic(); else if (which === 'daily') dailyCard(); else if (which === 'puzzle') playPuzzle(); else if (which === 'duel') duelCard(); else startMode(which);
}
document.querySelectorAll('#tabs button, #tabs2 button').forEach(b => { b.onclick = () => go(b.dataset.go); });

// ---------- The map ----------
let mapMade = false;
function showMap() {
  const a = advData(), here = openTo(a), box = $('worlds'); screen(true); tab('adventure'); $('starsum').textContent = `★ ${starsOf(a)} of ${LV.length * 3}`;
  if (!mapMade) { mapMade = true; box.innerHTML = WORLDS.map((w, i) => LV[i * PER] ? `<section class="world" style="--w:${w[2]}"><h2><span>${w[1]}</span> ${w[0]}<small></small></h2><p>${w[3]}</p><div class="path">${LV.slice(i * PER, i * PER + PER).map((_, k) => `<div class="stop s${k}"><button data-lv="${i * PER + k}"><b>${i * PER + k + 1}</b><i></i></button></div>`).join('')}</div></section>` : '').join(''); box.onclick = e => { const b = e.target.closest('[data-lv]'); if (!b) return; if (b.classList.contains('shut')) { GS.sfx('error'); return GS.toast('Win the level before this one first'); } playLevel(+b.dataset.lv); }; }
  box.querySelectorAll('[data-lv]').forEach(b => { const n = +b.dataset.lv, s = a.s[n] || 0; b.className = n > here ? 'shut' : n === here && !s ? 'now' : s ? 'won' : 'open'; b.querySelector('i').textContent = n > here ? '' : '★'.repeat(s) + '☆'.repeat(3 - s); b.setAttribute('aria-label', `Level ${n + 1}, ${n > here ? 'locked' : s ? s + ' of 3 stars' : 'open'}`); });
  box.querySelectorAll('.world').forEach((el, i) => { let s = 0; for (let k = 0; k < PER; k++) s += a.s[i * PER + k] || 0; el.querySelector('small').textContent = `★ ${s} / ${PER * 3}`; });
  const b = box.querySelector(`[data-lv="${here}"]`); if (b) b.scrollIntoView({ block: 'center' });
}
$('goon').onclick = () => playLevel(openTo(advData()));

// ---------- Adventure levels ----------
const GOALS = { a: 'blue diamonds', b: 'red hearts', c: 'green emeralds', d: 'purple stars', ice: 'ice', lamps: 'lamps', fill: 'places to paint', bombs: 'bombs', lines: 'lines', combo: 'combo', pts: 'points' }, pics = {};
const goalPic = k => pics[k + set.look] || (pics[k + set.look] = BPArt.icon(k, 56, set.look));
HUDS.goals = () => `<div class="goals">${Object.keys(G.goal).map(k => `<div class="goal" data-k="${k}">${k === 'lines' || k === 'combo' || k === 'pts' ? `<small>${{ lines: 'Lines', combo: 'Combo', pts: 'Points' }[k]}</small>` : `<img src="${goalPic(k)}" alt="${GOALS[k]}">`}<span></span></div>`).join('')}</div><div class="chip"><small id="aim"></small><b id="pcs">0</b></div>`;
function levelHud() {
  document.querySelectorAll('#hud .goal').forEach(el => { const k = el.dataset.k, n = G.need[k], txt = n <= 0 ? '✓' : k === 'combo' ? '×' + G.goal.combo : String(n), s = el.querySelector('span'); if (s.textContent !== txt) { s.textContent = txt; el.classList.toggle('ok', n <= 0); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); } });
  const [t2, t3] = LV[G.lv].s, n = G.n; $('pcs').textContent = n; $('aim').textContent = n <= t3 ? `★★★ to ${t3}` : n <= t2 ? `★★ to ${t2}` : 'Pieces';
}
function playLevel(n) {
  screen(false); tab('adventure'); $('under').hidden = false; $('restart').textContent = '↻ Start again'; $('hud').dataset.kind = '';
  fresh('adv', { level: LV[n], set: { lv: n }, help: { undo: 2, turn: 1, hammer: 1, swap: 1, hint: 1 } }); hud(); buttons(); layout(); save(); GS.played('blockpop');
  const w = Math.floor(n / PER), goal = Object.keys(G.goal).map(k => k === 'lines' ? `pop ${G.goal[k]} lines` : k === 'combo' ? `reach a combo of ${G.goal[k]}` : k === 'fill' ? 'paint the picture' : k === 'ice' ? 'break all the ice' : k === 'lamps' ? 'switch on all lamps' : k === 'bombs' ? 'pop all bombs' : `collect ${G.goal[k]} ${GOALS[k]}`).join(', ');
  pill(n % PER < 2 ? WORLDS[w][3] : `Level ${n + 1}: ${goal}`, 5200); GS.say(`Level ${n + 1}. Goal: ${goal}.`);
}
MODES.adv = { hud: levelHud, end(why) {
  const n = G.lv, a = advData();
  if (why === 'won') {
    const s = G.n <= LV[n].s[1] ? 3 : G.n <= LV[n].s[0] ? 2 : 1, old = a.s[n] || 0; a.s[n] = Math.max(old, s); delete a.lost[n]; GS.store.set('blockpop-adv', a); GS.store.set('blockpop-now', null); GS.sfx('win'); if (s === 3 || n % PER === PER - 1) GS.confetti();
    GS.result('blockpop-levels', Object.keys(a.s).length); GS.result('blockpop-level', 1); const last = n === LV.length - 1, neu = n % PER === PER - 1 && !last;
    card(`<h2>Level ${n + 1} done!</h2>${starText(s)}<p class="line">${G.n} pieces${s < 3 ? `. For ${s + 1} stars: ${LV[n].s[2 - s]} or fewer` : ', as good as it gets'}${neu ? `<br><b>New world: ${WORLDS[Math.floor(n / PER) + 1][0]}</b>` : ''}</p><div class="row">${last ? '' : '<button class="btn primary" id="next">Next level →</button>'}</div><div class="row more"><button class="btn" id="again">↻ Again</button><button class="btn" id="tomap">🗺 Map</button></div>`, { next: () => playLevel(n + 1), again: () => playLevel(n), tomap: () => { hide(); showMap(); } });
  } else {
    a.lost[n] = (a.lost[n] || 0) + 1; GS.store.set('blockpop-adv', a); GS.store.set('blockpop-now', null); GS.sfx('lose'); const way = why === 'stuck' && lastDeal && BPAI.plan(lastDeal).all, skip = a.lost[n] >= 3 && !a.s[n] && n < LV.length - 1, end = () => { hide(); $('overlay').classList.add('show'); };
    card(`<h2>${why === 'boom' ? 'Boom! Too late' : 'No more room'}</h2><p class="line">${why === 'boom' ? 'A bomb was down to 0. Pop bombs first.' : 'You will get other pieces next time.'}</p><div class="row"><button class="btn primary" id="again">↻ Try again</button></div><div class="row more">${way ? '<button class="btn" id="how">👀 How could that have fit?</button>' : ''}${skip ? '<button class="btn" id="skip">⏭ Skip this level</button>' : ''}<button class="btn" id="tomap">🗺 Map</button></div>`, { again: () => playLevel(n), how: () => replay(end), skip: () => { a.skip[n] = 1; GS.store.set('blockpop-adv', a); playLevel(n + 1); }, tomap: () => { hide(); showMap(); } });
  }
}, share: () => null };
function restartLevel() { if (G.mode === 'adv') playLevel(G.lv); else if (G.mode === 'puzzle') { G = BP.copy(puz.first); past = []; cur = null; calmFx(); fitMemo.clear(); after({}); wake(); } else if (G.mode === 'duel') duelCard(); else startMode(G.mode); }
let pillTimer = 0; function pill(text, ms = 4000) { const p = $('pill'); clearTimeout(pillTimer); p.textContent = text; p.hidden = !text; if (text) pillTimer = setTimeout(() => { p.hidden = true; }, ms); }
{ const old = tip; tip = (text, ms) => { if ($('hud').querySelector('.mid')) old(text, ms); else pill(text, ms); }; }

// ---------- Puzzles: pop everything with exactly these pieces ----------
let puz = null; const PZ = { undo: -1, again: -1, hint: -1 }, SIZES = [['Small', 3], ['Medium', 4], ['Big', 6]];
const daily = () => { const d = GS.store.get('blockpop-daily', {}); return d.day === today() ? d : { day: today(), done: [], streak: d.streak || 0, last: d.last || '' }; };
function openPuzzle(name, n, title, won) { fresh('puzzle', { noDeal: true, help: { ...PZ } }); const z = BPPuzzle.start(name, n); z.G.help = { ...PZ }; z.G.uses = 0; G = z.G; puz = { first: BP.copy(G), way: z.way, title, won, helped: false }; fx.deal = now(); $('hud').dataset.kind = ''; hud(); buttons(); layout(); GS.played('blockpop'); GS.say(`${title}. Pop every block with these ${n} pieces.`); }
HUDS.puzzle = () => `<div class="mid" style="font-size:14.5px"></div>`;
MODES.puzzle = { rest: () => `${puz.title}: pop every block with these pieces`, share: () => null, end() { GS.sfx('win'); GS.confetti(); puz.won(); } };
hooks.put.push(() => { if (G.mode === 'puzzle' && G.c.every(x => !x)) { G.over = 'won'; $('bar').hidden = true; } });
{ const old = noRoom; noRoom = () => { if (G.mode === 'duel') return; if (G.mode === 'puzzle') return tip('Not all gone yet. Take back a move or two', 6000); if (G.mode === 'zen' || G.mode === 'rush') return breeze(); old(); }; }
function dailyCard() {
  const d = daily(), n = d.done.filter(Boolean).length; if (!G || G.mode !== 'puzzle') openPuzzle(today() + 0, 3, 'Small puzzle', () => dailyWon(0));
  card(`<h2>Puzzles of the day</h2><p>Pop every block with exactly these pieces. The same for everyone.</p><div class="row">${SIZES.map(([t, k], i) => `<button class="btn${d.done[i] ? '' : i === d.done.filter(Boolean).length ? ' primary' : ''}" id="d${i}">${d.done[i] ? '✓ ' : ''}${t}</button>`).join('')}</div><p class="line">${n === 3 ? 'All three done. New ones tomorrow!' : d.streak ? `🔥 ${d.streak} ${d.streak === 1 ? 'day' : 'days'} in a row` : ''}</p>`, Object.fromEntries(SIZES.map(([t, k], i) => ['d' + i, () => openPuzzle(today() + i, k, t + ' puzzle', () => dailyWon(i))])));
}
function dailyWon(i) {
  const d = daily(); d.done[i] = 1; for (let k = 0; k < 3; k++) d.done[k] = d.done[k] ? 1 : 0; const y = new Date(); y.setDate(y.getDate() - 1); const yes = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;
  if (d.last !== d.day) { d.streak = d.last === yes ? (d.streak || 0) + 1 : 1; d.last = d.day; } GS.store.set('blockpop-daily', d); GS.result('blockpop-daily', d.done.reduce((a, b) => a + b, 0)); const left = d.done.indexOf(0);
  card(`<h2>${SIZES[i][0]} puzzle solved!</h2><p class="line">${puz.helped ? 'With a hint. ' : 'Without a hint! '}🔥 ${d.streak} ${d.streak === 1 ? 'day' : 'days'} in a row</p><div class="row">${left >= 0 ? `<button class="btn primary" id="n">${SIZES[left][0]} puzzle →</button>` : '<button class="btn primary" id="p">More puzzles →</button>'}</div>`, { n: () => openPuzzle(today() + left, SIZES[left][1], SIZES[left][0] + ' puzzle', () => dailyWon(left)), p: () => go('puzzle') });
}
function playPuzzle() { const k = Math.max(0, Math.floor(GS.store.get('blockpop-puzzle', 0))), n = [2, 3, 3, 4][k] || Math.min(7, 3 + Math.floor(k / 7) + k % 3); openPuzzle('puzzle' + k, n, `Puzzle ${k + 1}`, () => { GS.store.set('blockpop-puzzle', k + 1); GS.result('blockpop-puzzles', k + 1); card(`<h2>Puzzle ${k + 1} solved!</h2><p class="line">Pieces get more, step by step.</p><div class="row"><button class="btn primary" id="n">Puzzle ${k + 2} →</button></div>`, { n: playPuzzle }); }); }
function hint() {
  if (G.mode === 'puzzle') { puz.helped = true; const w = BPPuzzle.next(puz.first, puz.way, G); if (w) { const i = G.tray.findIndex(p => p && p.id === w.id); cur = { from: i, r: w.r, c: w.c }; check(); return tip('This one, right here. Tap it to put it down', 6000); }
    let n = 0; for (let j = past.length - 1; j >= 0; j--) { n++; if (BPPuzzle.next(puz.first, puz.way, past[j])) break; } return tip(n ? `I know a way if you take back ${n} ${n === 1 ? 'move' : 'moves'}` : 'Start again, then I can help', 6000); }
  const m = BPAI.plan(G).path[0]; if (!m) return tip('I see no way either'); spend('hint'); cur = { ...m }; check(); tip('I would put it here. Tap it to put it down', 5000);
}

// ---------- Falling pieces, against the clock, zen ----------
let clock = 0;
function startMode(m) {
  screen(false); $('hud').dataset.kind = ''; const o = { drop: { set: { fall: true } }, rush: { set: { sec: 90, kind: 1, hard: 0.5 } }, zen: { set: { kind: 1, hard: 0.35 }, help: { undo: -1, turn: -1, swap: -1, hint: -1 } } }[m] || {};
  was = GS.best('blockpop-' + m) || 0; fresh(m, o); if (m === 'drop') G.help = { undo: 2, hammer: 1, swap: 1 }; hud(); buttons(); layout(); GS.played('blockpop'); save();
  tip({ drop: 'Tap a piece to turn it, then drop it in', rush: '90 seconds. Every line gives you 3 more', zen: 'No end, no points. Just play' }[m] || '', 6000); if (m === 'rush') runClock();
}
function runClock() { clearInterval(clock); clock = setInterval(() => { if (!G || G.mode !== 'rush' || G.over) return clearInterval(clock); if (document.hidden || demo || document.querySelector('dialog[open]')) return; if (!G.n) return; G.sec--; if (G.sec <= 5) GS.tone(880, .05, 'square', .05); hud(); if (G.sec <= 0) { if (drag) drag = null; G.over = 'time'; after({}); } }, 1000); }
HUDS.rush = () => chip('Score', 'score', 0) + '<div class="mid"></div>' + chip('Seconds', 'secs', 90); HUDS.zen = () => chip('Lines', 'zl', 0) + '<div class="mid"></div>' + chip('Combo record', 'zc', 0);
hooks.put.push(e => { if (G.mode === 'rush' && e.lines) G.sec = Math.min(120, G.sec + 3 * e.lines); });
function breeze() {   // zen and rush never end because of a full board: the wind takes some blocks away
  const n = i => { let k = 0; for (let c = 0; c < N; c++) if (G.c[i * N + c]) k++; return k; }, rows = [0, 1, 2, 3, 4, 5, 6, 7].sort((a, b) => n(b) - n(a)).slice(0, 3), t = now() + 250;
  for (const r of rows) for (let c = 0; c < N; c++) { const i = r * N + c; if (!G.c[i]) continue; fx.old[i] = { c: G.c[i], k: 0, ice: 0, lock: 0, n: 0, at: t + c * 45, d: 300, gone: true }; G.c[i] = G.k[i] = 0; }
  if (G.mode === 'rush') G.sec = Math.max(1, G.sec - 5); fitMemo.clear(); G.uses++; GS.tone(300, .5, 'sine', .08, .2, 900); tip(G.mode === 'rush' ? 'Full! That costs 5 seconds' : 'A breeze makes room for you'); wake();
}
const modeEnd = (id, name) => ({ best: () => Math.max(G.score, GS.best(id) || 0), rest: () => was > G.score ? `${big(was - G.score)} to your best` : was ? '🏆 New best!' : '', hud() { if ($('secs')) $('secs').textContent = Math.max(0, G.sec); if ($('zl')) { $('zl').textContent = G.lines; $('zc').textContent = G.top; } }, share: () => `🧩 I scored ${big(G.score)} in Block Pop (${name}). Can you beat it?`, end(why) { const r = GS.best(id, G.score); GS.sfx('lose'); if (r.isNew && !r.first) GS.confetti(); GS.store.set('blockpop-now', null); card(`<h2>${why === 'time' ? 'Time is up!' : 'No more room!'}</h2><div class="big">${G.score}</div>${r.isNew && !r.first ? '<div class="new-best">🏆 New best!</div>' : `<p class="line">Best: ${big(r.best)}</p>`}<div class="row"><button class="btn primary" id="again">Play again</button></div>`, { again: () => startMode(G.mode) }); } });
MODES.drop = modeEnd('blockpop-drop', 'falling pieces'); MODES.rush = modeEnd('blockpop-rush', '90 seconds'); MODES.zen = { ...modeEnd('blockpop-zen', 'zen'), rest: () => 'Take your time' };

// ---------- Saving the other ways to play ----------
function saveOther() { if (G.over || G.mode === 'duel' || G.mode === 'puzzle') return; GS.store.set('blockpop-now', { at: Date.now(), was, G }); }
function resume() {   // you left in the middle of a level a moment ago? Then it goes on right there
  const s = GS.store.get('blockpop-now', null); if (!s || typeof s !== 'object' || !s.G || !(Date.now() - s.at < 36e5) || GS.dare) return false; const g = s.G;
  const nums = (a, n, m) => Array.isArray(a) && a.length === n && a.every(v => Number.isInteger(v) && v >= 0 && v <= m), piece = p => p === null || (p && SH[p.id] && p.c >= 1 && p.c <= 8);
  if (!['adv', 'drop', 'rush', 'zen'].includes(g.mode) || !nums(g.c, 64, 9) || !nums(g.k, 64, 8) || !nums(g.ice, 64, 2) || !nums(g.lock, 64, 1) || !nums(g.t, 64, 99) || !nums(g.f, 64, 2) || !Array.isArray(g.tray) || g.tray.length !== 3 || !g.tray.every(piece) || !piece(g.keep) || g.over || !g.help || typeof g.help !== 'object' || !['score', 'combo', 'left', 'n', 'deals', 'seed'].every(k => Number.isFinite(g[k])) || (g.mode === 'adv' && !(LV[g.lv] && g.need && g.goal)) || (g.mode === 'rush' && !Number.isFinite(g.sec))) return false;
  G = g; screen(false); tab(g.mode === 'adv' ? 'adventure' : 'more'); $('restart').textContent = '↻ Start again'; for (const k in G.help) if (!HELP[k]) delete G.help[k]; was = Number.isFinite(s.was) ? s.was : 0; past = []; lastDeal = snap(); $('hud').dataset.kind = ''; calmFx(); hud(); buttons(); layout(); after({}); if (G.mode === 'rush') runClock(); return true;
}
