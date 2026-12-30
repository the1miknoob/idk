/* 2048: the normal game, the keys and swipes, saving, hints. The other ways to play are in modes.js, levels.js … and add themselves to MODES. */
'use strict';
const R = Rules, $ = id => document.getElementById(id), store = GS.store, view = new View($('board'));
const ARROW = { left: '←', up: '↑', right: '→', down: '↓', upleft: '↖', upright: '↗', downright: '↘', downleft: '↙' }, SAYS = { left: 'Left', up: 'Up', right: 'Right', down: 'Down', upleft: 'Up and left', upright: 'Up and right', downright: 'Down and right', downleft: 'Down and left' };
const MODES = {};   // every way to play: { open(), close(), after(r), can() } and more
let mode = 'play', board = '4', g = null, score = 0, over = false, won = false, keepGoing = false, was = 0;
const num = n => n.toLocaleString('en'), freshSeed = () => (Math.random() * 4294967296) >>> 0;

// ---- The computer player thinks in its own thread (solver.js), so nothing on the screen ever waits for it ----
const Brain = (() => {
  let w = null, id = 0, plain = null; const open = new Map();
  const load = () => plain || (plain = new Promise(ok => { const s = document.createElement('script'); s.src = 'solver.js'; s.onload = ok; document.head.appendChild(s); }));   // (a browser without workers does it here)
  const here = async q => { await load(); return q.ask === 'think' ? Solver.think(q) : q.ask === 'solve' ? { path: Solver.solve(q) } : q.ask === 'pick' ? { d: Solver.pick({ ...q, G: R.shape(q.map, q.hex), cells: Uint8Array.from(q.cells), tiles: 1, stars: 0 }, q.level, Math.random()) } : { marks: [1, 2, 3].map(l => Solver.playOut(q.o, l, q.moves).score) }; };
  function start() { try { w = new Worker('solver.js'); w.onmessage = e => { const f = open.get(e.data.id); open.delete(e.data.id); if (f) f.done(e.data); }; w.onerror = () => { w = 0; for (const f of open.values()) here(f.q).then(f.done); open.clear(); }; } catch (e) { w = 0; } }
  return { ask(q) { if (w === null) start(); if (w === 0) return here(q); return new Promise(done => { open.set(++id, { done, q }); w.postMessage({ ...q, id }); }); } };
})();
const question = (h, effort, why) => ({ ask: 'think', map: h.map, hex: h.hex, cells: Array.from(h.cells), tiles: h.tiles, stars: h.stars, effort, why });

// ---- Sounds: a soft tone that climbs with the size of the tile ----
const STEPS = [0, 2, 4, 7, 9], note = k => 196 * 2 ** (Math.floor(k / 5) + STEPS[k % 5] / 12);   // ✏️ EDIT: the lowest note and the scale
function sound(r) {
  const tops = r.trace.filter(t => t[2] === 1).map(t => g.cells[t[1]]).sort((a, b) => b - a).slice(0, 3);
  if (r.broke.length) GS.tone(140, .09, 'square', .05, .06, 70); if (r.trace.some(t => t[2] === 2)) GS.tone(320, .22, 'sine', .08, .06, 70);
  if (!tops.length) return GS.tone(170, .035, 'triangle', .045);
  tops.forEach((k, i) => GS.tone(note(k), .1 + k * .009, 'sine', .14 - i * .04, .045 + i * .05)); if (tops[0] >= 7) GS.tone(note(tops[0]) * 1.5, .2, 'sine', .06, .1); GS.buzz(tops[0] >= 8 ? 22 : 8);
}

// ---- Words: the line under the board, the numbers on top, the card, and what a screen reader hears ----
const tip = html => { $('tip').innerHTML = html ? `<span>${html}</span>` : ''; };   // (only our own texts go in here)
function chips(a, x, b, y) { $('c1').firstChild.textContent = a; $('score').textContent = x; $('c2').hidden = b === undefined; if (b !== undefined) { $('c2').firstChild.textContent = b; $('best').textContent = y; } }
function plus(n) { if (!n || GS.calm()) return; const i = document.createElement('i'); i.className = 'plus'; i.textContent = '+' + n; i.setAttribute('aria-hidden', 'true'); $('c1').querySelectorAll('.plus').forEach(p => p.remove()); $('c1').appendChild(i); setTimeout(() => i.remove(), 700); }
const cellName = (G, i) => `row ${G.row[i] + 1}, ${G.hex ? 'place' : 'column'} ${G.col[i] + 1}`, tileName = v => v === R.STAR ? 'star' : v > R.ICE && v < R.STAR ? 'frozen ' + R.value(v) : v > R.STAR ? { [R.STONE]: 'stone', [R.CRATE]: 'crate', [R.CRATE2]: 'strong crate', [R.HOLE]: 'hole' }[v] : v ? String(R.value(v)) : 'empty';
function describe(r, h = g) {   // short: what moved, what merged, what is new
  const made = r.trace.filter(t => t[2] === 1).map(t => tileName(h.cells[t[1]])), fell = r.trace.filter(t => t[2] === 2).length;
  return `${r.token in h.G.dirs ? SAYS[h.G.dirs[+r.token]] + '. ' : ''}${made.length ? 'Made ' + made.join(', ') + '. ' : ''}${fell ? fell + ' fell in the hole. ' : ''}${r.broke.length ? 'A crate cracked. ' : ''}${r.born >= 0 ? `New ${tileName(h.cells[r.born])}, ${cellName(h.G, r.born)}. ` : ''}`;
}
function readBoard(h = g) { const rows = []; h.cells.forEach((v, i) => (rows[h.G.row[i]] = rows[h.G.row[i]] || []).push(tileName(v))); GS.say(`Score ${h.score}. ` + rows.map((r, i) => `Row ${i + 1}: ${r.join(', ')}`).join('. ')); }
function showCard(title, text, buttons, o = {}) {   // o: big number, best (new best), extra HTML
  $('card').innerHTML = `<h2>${title}</h2>${text ? `<p>${text}</p>` : ''}${o.html || ''}${o.big === undefined ? '' : `<div class="big">${o.big}</div>`}${o.best ? '<div class="new-best">🏆 New best!</div>' : ''}<div class="row" style="margin-top:14px">${buttons.map(([t, , p], i) => `<button class="btn ${p ? 'primary' : ''}" data-b="${i}">${t}</button>`).join('')}</div>`;
  $('card').querySelectorAll('[data-b]').forEach(b => { b.onclick = buttons[+b.dataset.b][1]; }); $('overlay').classList.add('show');
}
const hideCard = () => $('overlay').classList.remove('show'), cardOpen = () => $('overlay').classList.contains('show');
function dialog(title, fill) { $('dlg-t').textContent = title; $('dlg-in').textContent = ''; if (!$('dlg').open) $('dlg').showModal(); fill($('dlg-in')); }
$('dlg-x').onclick = () => $('dlg').close(); $('dlg').addEventListener('click', e => { if (e.target === $('dlg')) $('dlg').close(); });
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

// ---- The normal game: the same scores and saved games as always, one of each for every board ----
const bestKey = (b = board) => b === '4' ? '2048' : '2048-' + b, stateKey = (b = board) => b === '4' ? '2048-state' : '2048-state-' + b, B = () => R.BOARDS[board];
function save() {
  if (mode !== 'play' || !g) return; const G = g.G;
  store.set(stateKey(), { n: G.hex ? 0 : G.wide, board, tiles: Array.from(g.cells).flatMap((v, i) => R.isTile(v) ? [{ r: G.row[i], c: G.col[i], v: R.value(v) }] : []), score, won, keepGoing, over, was, seed: g.seed, log: g.log, from: g.from });
}
function revive(s, b) {   // a saved game becomes a real one again: from its moves, or (games from before there were moves) from its tiles
  const G = R.shape(b.map, b.hex), cells = R.cellsOf(b.map); let tiles = 0;
  for (const t of s.tiles) { const k = t ? Math.log2(t.v) : NaN; let i = -1; for (let j = 0; j < G.N; j++) if (t && G.row[j] === t.r && G.col[j] === t.c) i = j; if (i < 0 || !Number.isInteger(k) || k < 1 || k > 20) return null; cells[i] = k; tiles++; }
  if (typeof s.log === 'string' && s.from && Array.isArray(s.from.cells) && s.from.cells.length === G.N && Number.isFinite(s.seed)) {
    const x = R.start({ ...b, seed: s.seed, cells: s.from.cells, first: 0, score: +s.from.score || 0 }); x.from.n = x.n = +s.from.n || 0; const y = R.rerun(x, R.tokens(s.log));
    if (y.score === s.score && y.cells.every((v, i) => !R.isTile(v) ? !R.isTile(cells[i]) : v === cells[i])) return y;
  }
  return tiles && Number.isFinite(s.score) ? R.start({ ...b, seed: freshSeed(), cells, first: 0, score: s.score }) : null;
}
function newGame() {
  if (g && mode === 'play' && !over) record(); hideCard(); g = R.start({ ...B(), seed: freshSeed() }); score = 0; over = won = keepGoing = false; was = GS.best(bestKey()) || 0; GS.played('2048');
  view.set(g, true); hud(); save(); teach(0); GS.say('New game.');
}
function load() {   // the game you left on this board, or a new one
  hideCard(); g = null; const s = store.get(stateKey(), null), h = s && !s.over && Array.isArray(s.tiles) && s.tiles.length && (s.board === board || s.n === +board) ? revive(s, B()) : null;
  if (!h) return newGame();
  g = h; score = g.score; won = !!s.won; keepGoing = !!s.keepGoing; over = false; was = Number.isFinite(s.was) ? s.was : GS.best(bestKey()) || 0; GS.played('2048');
  view.set(g); hud(); teach(9); if (won && !keepGoing) winCard();
}
function hud() {
  if (mode !== 'play') return; chips('Score', num(score), 'Best', num(Math.max(score, GS.best(bestKey()) || 0))); $('undo').disabled = !g.log;
  const known = ['4', '5', '6'].includes(board); $('sizes').querySelectorAll('button').forEach(b => { b.classList.toggle('on', b.dataset.n === board || (b.dataset.n === 'more' && !known)); if (b.dataset.n === 'more') b.textContent = known ? 'More' : B().name; });
}
const winCard = () => showCard(`🎉 You made ${num(2 ** B().goal)}!`, 'Amazing! Keep going for an even bigger tile?', [['Keep going', () => { keepGoing = true; hideCard(); save(); }, true], ['New game', newGame]], { big: num(score) });
MODES.play = {
  open() { load(); }, close() { save(); record(true); }, can: () => !over && !(won && !keepGoing),
  after(r) {
    score = g.score; hud(); GS.best(bestKey(), score); teachMore(r);
    if (!won && R.biggest(g.cells) >= B().goal) { won = true; if (B().goal >= 11) GS.best('2048-tile', 2048); const h = g; setTimeout(() => { if (g !== h || mode !== 'play') return; GS.sfx('win'); GS.confetti(120); winCard(); }, 420); }
    else if (R.stuck(g.G, g.cells)) { over = true; const h = g; setTimeout(() => { if (g === h && over) endGame(); }, 520); }
    save();
  },
  undo() { over = false; if (R.biggest(g.cells) < B().goal) won = keepGoing = false; score = g.score; hud(); save(); },
  fresh() { if (over || !g.moves) return newGame(); showCard('Start a new game?', `This one ends with ${num(score)} points.`, [['New game', newGame, true], ['Keep playing', hideCard]]); },
};
function endGame() {   // no way left
  over = true; GS.sfx('lose'); GS.buzz([30, 40, 60]); record(); const isNew = was > 0 && score > was; GS.best(bestKey(), score);
  showCard('Game over', `Biggest tile: ${num(2 ** R.biggest(g.cells))}`, [['Try again', newGame, true], ['Undo', undo], ['Look at the board', () => { hideCard(); tip('No way left. <b>Undo</b> takes back the last move.'); }]], { big: num(score), best: isNew }); save();
}
GS.shareText = () => mode === 'play' && (over || won) ? `🔢 2048${board === '4' ? '' : ' (' + B().name + ')'}: ${num(score)} points, biggest tile ${num(2 ** R.biggest(g.cells))}. Can you beat it?` : null;
let record = () => {};   // (numbers.js counts finished games and keeps the best one)

// ---- The first steps: three short lines, each at the moment it helps ----
let lesson = 9;
const HELP = 'Stuck? <b>💡 Hint</b> shows a good way and says why.';
function teach(n) {
  const newbie = !store.get('2048-taught', 0) && !GS.best('2048'); lesson = n || !newbie ? 9 : 0; if (lesson === 9) return tip(HELP);
  tip(`<span class="touch">Swipe: <b>all tiles slide</b> that way.</span><span class="keys">Press an arrow key: <b>all tiles slide</b> that way.</span>`); view.point([0, 1, 2, 3].find(d => R.canGo(g.G, g.cells, d)));
}
function teachMore(r) {
  if (lesson === 0) { lesson = 1; tip('A new tile comes after every move. Now <b>bump two of the same</b> together.'); }
  if (lesson === 1 && r.gained) { lesson = 2; tip(`Yes, <b>they became a ${r.gained > 4 ? 'bigger tile' : '4'}!</b> Next 8, then 16 … all the way to 2048.`); setTimeout(() => { if (lesson === 2) { lesson = 9; store.set('2048-taught', 1); if (mode === 'play') tip(HELP); } }, 9000); }
}

// ---- One move, whatever you're playing ----
function move(d) {
  const M = MODES[mode]; if (!g || cardOpen() || $('dlg').open || !M.can || !M.can()) return; if (M.act) return M.act(d);
  const r = R.act(g, String(d)); if (!r) return view.nudge(d);
  view.move(r, g); sound(r); plus(r.gained); GS.say(describe(r)); if (mode !== 'play' || lesson === 9) { if (thought) { thought = false; tip(M.tip ? M.tip() : HELP); } } M.after(r);
}
function undo() {
  const M = MODES[mode]; if (!g || !M.undo || !R.undo(g)) return; hideCard(); view.set(g); GS.tone(300, .06, 'triangle', .08, 0, 220); M.undo(); GS.say('Went back one move. Score ' + g.score);
}
let thought = false, asking = false;
async function hint() {
  const M = MODES[mode]; if (asking || cardOpen() || !g || !M.can()) return; asking = true; const h = g, log = g.log, a = M.hint ? await M.hint() : await Brain.ask(question(g, 1, true)); asking = false;
  if (g !== h || g.log !== log) return; if (!a || !(a.best >= 0)) return tip(a && a.say || 'There is no good way from here. Try <b>Undo</b>.');
  const d = g.G.dirs[a.best]; thought = true; view.point(a.best); tip(`<b>${ARROW[d]} ${SAYS[d]}.</b> ${a.why.join(' ')}`); GS.say(`Try ${SAYS[d]}. ${a.why.join(' ')}`);
}

// ---- Swipes with a finger or the mouse, anywhere on the board and around it. A move starts as soon as the direction is clear, not when you lift your finger ----
const ROUND = { 4: ['right', 'down', 'left', 'up'], 6: ['right', 'downright', 'downleft', 'left', 'upleft', 'upright'] };
function swipes(box, game, fire) {
  const held = new Map(), drop = e => held.delete(e.pointerId);
  box.addEventListener('pointerdown', e => { if (e.button || e.target.closest('.overlay, input')) return; held.set(e.pointerId, { x: e.clientX, y: e.clientY, d: -1 }); });
  box.addEventListener('pointermove', e => {
    const h = held.get(e.pointerId), G = game(); if (!h || !G) return; if (e.pointerType === 'mouse' && !e.buttons) return drop(e);
    const turn = box.dataset.turned ? -1 : 1, dx = (e.clientX - h.x) * turn, dy = (e.clientY - h.y) * turn, far = Math.hypot(dx, dy); if (far < (h.d < 0 ? 20 : 14)) return;
    const n = G.dirs.length, a = Math.atan2(dy, dx) / (2 * Math.PI) * n, k = Math.round(a), d = G.dirs.indexOf(ROUND[n][(k + n) % n]), clear = Math.abs(a - k) < .4;
    if (h.d < 0 ? !clear && far < 40 : d !== h.d && (Math.abs(a - k) > .24 || far < 62)) return;   // (one swipe is one move; a clear turn without lifting the finger is the next one)
    if (d !== h.d) { if (e.pointerType === 'mouse') { try { box.setPointerCapture(e.pointerId); } catch (err) {} } fire(d); }
    Object.assign(h, { x: e.clientX, y: e.clientY, d });
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => box.addEventListener(t, drop));
}
[$('stage'), $('tip'), $('acts')].forEach(b => swipes(b, () => g && g.G, move));
// Browsers swallow a tap that comes right after a quick swipe (they think you stop the page from scrolling). A fast player who presses Undo then would wait for nothing, so we press the button ourselves when no click came
{
  let down = null, timer = 0, done = null, until = 0; const key = e => e.target.closest && e.target.closest('main button, #duel button');
  addEventListener('pointerdown', e => { down = e.pointerType === 'touch' && key(e) ? { b: key(e), x: e.clientX, y: e.clientY } : null; }, true);
  addEventListener('pointerup', e => { const d = down; down = null; if (!d || key(e) !== d.b || d.b.disabled || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12) return; clearTimeout(timer); timer = setTimeout(() => { done = d.b; until = performance.now() + 500; d.b.click(); }, 90); }, true);
  addEventListener('click', e => { if (!e.isTrusted) return; clearTimeout(timer); if (key(e) && key(e) === done && performance.now() < until) { e.stopPropagation(); e.preventDefault(); } done = null; }, true);
}
const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down' }, COMB = { ArrowLeft: 'left', ArrowRight: 'right', KeyA: 'left', KeyD: 'right', KeyQ: 'upleft', KeyE: 'upright', KeyZ: 'downleft', KeyC: 'downright' };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || $('dlg').open || e.target.closest('input, select, textarea')) return;
  const M = MODES[mode]; if (M.key && M.key(e)) return e.preventDefault(); if (cardOpen() && e.code.startsWith('Arrow')) e.preventDefault(); if (cardOpen() || !g || !M.can) return;
  const d = g.G.dirs.indexOf((g.G.hex ? COMB : KEYS)[e.code]);
  if (d >= 0) { e.preventDefault(); move(d); } else if (g.G.hex && KEYS[e.code]) { e.preventDefault(); tip('Slanted ways: <kbd>Q</kbd> <kbd>E</kbd> up, <kbd>Z</kbd> <kbd>C</kbd> down.'); }
  else if (e.code === 'KeyU' || e.code === 'Backspace') { e.preventDefault(); undo(); } else if (e.code === 'KeyH' && !$('hint').hidden) hint(); else if (e.code === 'KeyB') readBoard();
});
$('undo').onclick = undo; $('hint').onclick = hint; $('restart').onclick = () => MODES[mode].fresh && MODES[mode].fresh();

// ---- Changing the board and the way to play ----
function setBoard(b) { if (b === board && mode === 'play') return; if (mode === 'play') { save(); record(true); } board = b; if (+b) store.set('2048-size', +b); store.set('2048-board', b); if (mode === 'play') load(); }
$('sizes').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; if (b.dataset.n !== 'more') return setBoard(b.dataset.n);
  dialog('Pick a board', box => { const list = el('div', 'cards'); box.append(el('p', 'muted', 'Every board keeps its own game and its own best score.'), list); list.style.marginTop = '12px';
    for (const id of ['4', '5', '6', '3', '7', '8', 'hex', 'hive', 'stones', 'holes', 'cross', 'crates']) { const o = R.BOARDS[id], k = el('button', 'pic-key' + (id === board ? ' on' : '')), c = el('canvas'), top = GS.best(bestKey(id)); k.append(c, el('b', '', o.name), el('small', '', top ? 'Best ' + num(top) : o.line)); k.onclick = () => { $('dlg').close(); setBoard(id); }; list.append(k); const s = store.get(stateKey(id), null), h = s && !s.over && Array.isArray(s.tiles) && s.tiles.length ? revive(s, o) : null; Art.mini(c, R.shape(o.map, o.hex), h ? h.cells : R.start({ ...o, seed: 7 }).cells); } });
});
function go(m) {
  if (!MODES[m]) return; const old = MODES[mode]; if (old.close) old.close(); mode = m; hideCard(); view.point(null); thought = false; $('game').dataset.mode = m; tip('');
  document.querySelectorAll('[data-for]').forEach(x => { x.hidden = !x.dataset.for.split(' ').includes(m); }); $('tabs').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.m === m)); $('newword').textContent = m === 'play' ? 'New' : 'Again'; MODES[m].open();
}
$('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b && (b.dataset.m !== mode || mode === 'levels')) go(b.dataset.m); });
GS.pressed && GS.pressed($('tabs')); addEventListener('resize', () => { for (const v of [view, window.view2]) if (v && v.G) v.fit(); }); GS.leaving(() => { const M = MODES[mode]; if (M.leave) M.leave(); else save(); if (mode === 'play') record(true); });
document.fonts && document.fonts.load('800 40px Rubik').then(() => { Art.clear(); if (view.G) view.fit(); });

function begin() {   // (runs when all files are there)
  const older = store.get('2048-state', null); if (older && older.n > 4) { store.set('2048-state-' + older.n, older); store.set('2048-state', null); }   // (it used to be one saved game for all sizes)
  const last = store.get('2048-board', ''), size = store.get('2048-size', 4), dared = GS.dare && /^2048(?:-(\w+))?$/.exec(GS.dare.id);
  board = dared && R.BOARDS[dared[1] || '4'] ? dared[1] || '4' : R.BOARDS[last] ? last : [4, 5, 6].includes(size) ? String(size) : '4';   // (a friend's challenge opens on the board they played)
  if (window.openLink && openLink(location.hash)) return; const want = location.hash.slice(1); go(MODES[want] && want !== 'replay' ? want : 'play');   // (links can open a way to play: …/games/2048/#daily)
}
addEventListener('hashchange', () => { if (openLink(location.hash)) return; const m = location.hash.slice(1); if (m !== 'replay' && MODES[m] && m !== mode) go(m); });
