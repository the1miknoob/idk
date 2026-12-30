// The page: the shelf with all games, one game on the table, whose turn it is, taps, keys, undo, hints and what gets saved.
'use strict';
const $ = id => document.getElementById(id), KEY = 'board-bench';
const el = (tag, props = {}, ...kids) => { const x = document.createElement(tag); for (const k in props) if (k === 'data') Object.assign(x.dataset, props.data); else if (k.includes('-') || k === 'role') x.setAttribute(k, props[k]); else x[k] = props[k]; x.append(...kids.filter(k => k !== null && k !== undefined && k !== false)); return x; };
// ✏️ EDIT: the games in the order of the shelf: name, one line, and the tip while you play for the first time
const INFO = {
  four: { name: 'Four in a row', line: 'Drop blocks, line up four', tip: 'Tap a column. Get four in a row, in any direction.' }, tumble: { name: 'Tumble four', line: 'Four in a row, but the wheel turns', tip: 'Drop a block, or turn the wheel: then everything falls again.', own: true },
  checkers: { name: 'Checkers', line: 'Jump over pieces to take them', tip: 'Tap a red piece, then where it goes. Jump over blue to take it.' }, reversi: { name: 'Reversi', line: 'Trap them and flip them', tip: 'Put a piece so that blue ones are trapped between yours.' },
  snails: { name: 'Snail trails', line: 'Slide, leave slime, block the way', tip: 'Slide a snail. Its slime closes the way for everyone.', own: true }, dots: { name: 'Dots and boxes', line: 'Draw the last side, get the box', tip: 'Draw a line. Whoever closes a box gets it and goes again.' },
  ultimate: { name: 'Ultimate tic-tac-toe', line: 'Nine small games in a big one', tip: 'The place you pick decides which board comes next.' }, mancala: { name: 'Mancala', line: 'Sow stones, fill your store', tip: 'Tap one of your pits. The stones go around, one by one.' },
  five: { name: 'Five in a row', line: 'Bigger board, one more to go', tip: 'Tap where lines cross. Get five in a row, in any direction.' }, fleet: { name: 'Fleet battle', line: 'Find the hidden ships', tip: 'Tap the water to shoot. A hit shoots again.' },
  hex: { name: 'Hex', line: 'Build a road across', tip: 'Join the two red sides before blue joins its own.' }, mill: { name: 'Mill', line: 'Three in a row takes a piece', tip: 'Put your nine pieces down. Three in a row takes one away.' }, takeover: { name: 'Takeover', line: 'Land next to them, turn them', tip: 'Go one square to double, or jump two. Neighbors turn red.' },
};
const FOES = [['Twig', 'easy'], ['Plank', 'medium'], ['Oak', 'hard'], ['Old Root', 'master']];   // ✏️ EDIT: the computer players
const COLORS = ['Red', 'Blue'], IDS = Object.keys(INFO);

// ---------- What is saved ----------
const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {}, clean = t => [...String(t || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').trim()].slice(0, 12).join('');
const S = (() => { const r = obj(GS.store.get(KEY, {})); return { v: 1, foe: ['cpu', 'two', 'far'].includes(r.foe) ? r.foe : 'cpu', level: [1, 2, 3, 4].includes(r.level) ? r.level : 1, dots: r.dots !== false, names: [0, 1].map(k => clean((Array.isArray(r.names) ? r.names : [])[k])), opts: obj(r.opts), stats: obj(r.stats), open: obj(r.open), first: obj(r.first), more: obj(r.more) }; })();
const save = () => GS.store.set(KEY, S), stat = id => { const r = obj(S.stats[id]), n = k => Number.isFinite(r[k]) && r[k] > 0 ? Math.floor(r[k]) : 0; return S.stats[id] = { n: n('n'), w: n('w'), l: n('l'), d: n('d'), by: [0, 1, 2, 3].map(k => Array.isArray(r.by) && r.by[k] > 0 ? Math.floor(r.by[k]) : 0), run: n('run'), top: n('top'), soft: n('soft'), two: n('two') }; };
const wins = () => IDS.reduce((a, id) => a + stat(id).w, 0);

// ---------- The thinking part, next to the page ----------
let W = null, asked = 0; const waiting = new Map();
function ask(q, then) {
  const id = ++asked; waiting.set(id, then); try { if (!W) { W = new Worker('worker.js'); W.onmessage = e => { const f = waiting.get(e.data.id); waiting.delete(e.data.id); if (f) f(e.data); }; W.onerror = () => { W = null; const l = [...waiting.values()]; waiting.clear(); l.forEach(f => f({ error: 'worker' })); }; } W.postMessage({ id, ...q }); }
  catch (e) { waiting.delete(id); setTimeout(() => then({ error: 'worker' }), 0); } return id;
}
const forget = () => { if (waiting.size && W) { W.terminate(); W = null; } waiting.clear(); };   // (nobody waits for the answer any more)

// ---------- One game on the table ----------
let g = null, sel = [], drag = null, cursor = -1; const board = Board($('c'));
const cur = () => g.states[g.states.length - 1], human = p => g.foe === 'two' ? true : p === g.me, live = () => !!g && cur().w < 0 && !g.wait && !g.cover && human(cur().t);
const colorOf = p => p ^ g.swap, nameOf = p => { const k = colorOf(p); return g.names ? g.names[k] : g.foe === 'cpu' || g.foe === 'daily' ? k ? g.foe === 'daily' ? 'Blue' : FOES[g.level - 1][0] : 'You' : S.names[k] || COLORS[k]; }, isYou = p => nameOf(p) === 'You';
const optOf = id => S.opts[id] === 1 ? 1 : 0;
function begin(id, o = {}) {   // o: foe, level, me (which player you are: 0 starts), swap, opt, text (moves already played), names
  forget(); clearTimeout(begin.t); const G = Games[id], foe = o.foe || (S.foe === 'far' ? 'two' : S.foe), old = stat(id); let me = o.me; if (me === undefined) me = foe === 'cpu' ? (S.first[id] === 1 ? 1 : 0) : 0;
  const opt = o.opt === undefined ? optOf(id) : o.opt, read = o.text ? gameRead(G, opt, o.text) : null;
  g = { id, G, V: Looks[id].pick ? Looks[id].pick() : Looks[id], foe, level: o.level || S.level, me, opt, swap: o.swap === undefined ? foe === 'cpu' ? me : S.first[id] === 1 ? 1 : 0 : o.swap, states: read ? read.states : [G.start(opt)], moves: read ? read.moves : [], names: o.names || null, extra: o.extra || null, counted: !!o.counted, helped: !!o.helped, tip: old.n < 2 };
  sel = []; drag = null; cursor = -1; $('overlay').classList.remove('show'); document.body.classList.add('playing'); $('shelf').hidden = true; $('game').hidden = false; $('title').textContent = INFO[id].name; $('stage').style.setProperty('--ar', (g.V.w / g.V.h).toFixed(4)); document.title = `${INFO[id].name} · Board Bench`;
  board.set(g.V, cur(), { swap: g.swap, turn: foe !== 'two' && me === 1 }); $('c').setAttribute('aria-label', `${INFO[id].name}. Move with the arrow keys, choose with Enter.`); if (Hook.begin) Hook.begin(); GS.played(KEY); keep(); turn(true); if (!matchMedia('(pointer: coarse)').matches) $('c').focus({ preventScroll: true });
}
function keep() { if (!g || !['cpu', 'two'].includes(g.foe) || g.extra || g.G.secret) return; if (cur().w >= 0 || !g.moves.length) delete S.open[g.id]; else S.open[g.id] = { foe: g.foe, level: g.level, me: g.me, opt: g.opt, swap: g.swap, helped: g.helped, text: gameText(g.G, g.states, g.moves) }; save(); }
function choose(id) {   // a tap on the shelf
  if (S.foe === 'far' && Hook.far) return Hook.far(id); const o = obj(S.open[id]), foe = S.foe; if (location.hash !== '#' + id) history.pushState(null, '', '#' + id);
  if (o.foe === foe && (foe === 'two' || o.level === S.level) && typeof o.text === 'string' && gameRead(Games[id], o.opt === 1 ? 1 : 0, o.text)) begin(id, { foe, level: S.level, me: o.me === 1 ? 1 : 0, opt: o.opt === 1 ? 1 : 0, swap: o.swap === 1 ? 1 : 0, helped: !!o.helped, text: o.text }); else begin(id);
}
function say(text, loud = true) { $('say').textContent = text; if (loud) GS.say(text); }
function chips() {
  const s = cur(), n = g.G.count ? g.G.count(s) : null, first = g.swap; [0, 1].forEach(k => { const p = k ^ first, x = $('p' + k); x.classList.toggle('on', s.w < 0 && s.t === p); x.classList.toggle('won', s.w === p); x.querySelector('b').textContent = nameOf(p); const left = g.id === 'mill' ? Games.mill.hand(s, p) : 0; x.querySelector('small').textContent = [g.foe === 'cpu' && k ? FOES[g.level - 1][1] : nameOf(p) === COLORS[k] || nameOf(p) === 'You' ? '' : COLORS[k].toLowerCase(), g.id === 'hex' ? p ? 'left to right' : 'top to bottom' : left ? left + ' to put' : UNITS[g.id]].filter(Boolean).join(' · ') || (p ? 'goes second' : 'goes first'); const h = Hook.count && Hook.count(p), c = h !== undefined ? h : n && n[p]; x.querySelector('i').textContent = c === undefined || c === null ? '' : c; });
}
function turn(first) {   // whose turn it is, and what this player can do
  const s = cur(), G = g.G; g.P = s.w < 0 ? G.moves(s).map(m => ({ m, p: G.path(s, m) })) : []; chips(); marks(); extras(); $('undo').disabled = !g.moves.length || g.foe === 'daily' && !!g.done; $('hint').disabled = s.w >= 0 || !!g.cover;
  if (g.cover) return; if (s.w >= 0) return over(); const you = isYou(s.t), who = you ? 'Your turn' : `${nameOf(s.t)}'s turn`;
  if (human(s.t)) { const must = g.id === 'checkers' && s.m[0].x.length, tip = first && g.tip && !g.moves.length ? ' ' + INFO[g.id].tip : ''; const other = nameOf(1 - s.t); say(Hook.words && Hook.words(s, first) || (s.pass ? `${other === 'You' ? 'You' : other} can't move. ${you ? 'Your turn again.' : `${nameOf(s.t)} again.`}` : must ? `${who}. You have to take a piece.` : `${who}.${tip}`), !g.heard); }
  else if (!(Hook.wait && Hook.wait(s))) { say(`${nameOf(s.t)} is thinking…`, false); if (g.foe === 'cpu') think(); }
  g.heard = false;
}
function think() {
  const s = cur(), at = g, n = g.moves.length, t0 = performance.now(); g.wait = true;
  const reply = r => { if (g !== at || g.moves.length !== n) return; const M = g.G.moves(s), m = M[r.i >= 0 && r.i < M.length ? r.i : Math.random() * M.length | 0]; begin.t = setTimeout(() => { if (g !== at || g.moves.length !== n) return; g.wait = false; g.heard = true; GS.say(`${nameOf(s.t)}: ${g.G.tell(s, m)}.`); play(m); }, Math.max(0, (GS.calm() ? 350 : 520) - (performance.now() - t0))); };
  ask({ game: g.id, pos: posText(s), level: g.level, soft: g.level === 1 ? stat(g.id).soft : 0 }, reply);
}
function play(m) {
  const s0 = cur(), s1 = g.G.play(s0, m), at = g; g.moves.push(m); g.states.push(s1); sel = []; drag = null; board.ui = {}; g.wait = true; keep(); if (GS.buzz && human(s0.t)) GS.buzz(8); chips(); extras();
  board.play(s0, m, s1, () => { if (g !== at) return; g.wait = false; if (Hook.after) { if (Hook.after(s0, m, s1)) return; } turn(); });
}
function over() {
  const s = cur(), line = g.G.line ? g.G.line(s) : [], at = g; board.ui.win = line.length ? line : null; board.wake(); board.draw(); const w = s.w, youWon = w < 2 && isYou(w), withCpu = g.foe === 'cpu'; let news = '';
  if (!g.counted) { g.counted = true; const x = stat(g.id); x.n++; if (withCpu) { if (w === 2) { x.d++; } else if (youWon) { x.w++; x.by[g.level - 1]++; x.run++; x.soft = 0; if (x.run > x.top) x.top = x.run; if (x.by[g.level - 1] === 1) news = `Your first win against ${FOES[g.level - 1][0]} in this game!`; GS.result('bench-won', 1); GS.best(KEY, wins()); } else { x.l++; x.run = 0; if (g.level === 1) x.soft = Math.min(4, x.soft + 1); } } else x.two++; S.first[g.id] = S.first[g.id] === 1 ? 0 : 1; save(); }
  const text = w === 2 ? 'It\'s a draw.' : youWon ? 'You won!' : withCpu ? `${nameOf(w)} won.` : `${nameOf(w)} won!`; say(text); GS.sfx(w === 2 ? 'point' : !youWon && g.foe !== 'two' ? 'lose' : 'win'); if (w < 2 && (youWon || g.foe === 'two')) GS.confetti();
  clearTimeout(begin.t); begin.t = setTimeout(() => { if (g === at && cur() === s) card(text, news || why(s)); }, GS.calm() ? 700 : 1500);
}
const why = s => Hook.why ? Hook.why(s) : '';
function card(title, text) {   // the end card
  if (Hook.card && Hook.card(title, text)) return; const x = $('card'), w = cur().w, youWon = w < 2 && isYou(w), row = el('div', { className: 'row' }), add = (label, cls, f) => { const b = el('button', { className: 'btn ' + cls, textContent: label }); b.onclick = f; row.append(b); };
  x.replaceChildren(el('h2', { textContent: title }), el('p', { textContent: text || `After ${g.moves.length} moves.` }), row);
  add('▶ Play again', 'gold primary', () => begin(g.id, { foe: g.foe, level: g.level })); if (g.foe === 'cpu' && youWon && g.level < 4) add(`Next: ${FOES[g.level][0]}`, '', () => { S.level = g.level + 1; save(); begin(g.id, { foe: 'cpu', level: S.level }); });
  add('👀 See the board', '', () => { $('overlay').classList.remove('show'); $('c').focus({ preventScroll: true }); }); add('All games', '', shelf); $('overlay').classList.add('show');
}

// ---------- Marks on the board ----------
const step = () => g.P.filter(x => sel.every((c, k) => x.p[k] === c));
function marks() {
  if (board.pre >= 0 && !sel.length) { board.pre = null; board.show(cur()); }
  const s = cur(), ui = board.ui = { win: board.ui.win, cursor: document.activeElement === $('c') && cursor >= 0 && matchMedia('(hover: hover), (pointer: fine)').matches && keysUsed ? cursor : -1 }; const m = g.moves[g.moves.length - 1], prev = g.states[g.states.length - 2];
  if (m !== undefined && prev) { const p = g.G.path(prev, m).filter(i => typeof i === 'number'); ui.last = g.V.last ? g.V.last(prev, m, s) : s.at >= 0 && p.length < 2 ? [s.at] : p; }
  if (!live()) { board.draw(); return; }
  const l = step(), k = sel.length, squares = [...new Set(l.map(x => x.p[k]))].filter(i => typeof i === 'number'), moving = g.P.some(x => x.p.length > 1 && typeof x.p[0] === 'number');
  if (k) { ui.sel = sel[0]; ui.dots = squares; if (g.V.half) g.V.half(ui, sel, s); } else if (moving && squares.length < 24) { if (g.id === 'checkers' && l[0].m.x.length) ui.must = squares; } else if (S.dots && !g.V.drop && g.V.showAll !== false && squares.length < 30) ui.dots = squares;
  board.draw();
}
function extras() {   // moves that are buttons: turning the wheel, swapping
  $('steps').hidden = true; $('hint').hidden = false;
  if (g.id === 'fleet') return extraFleet(); if (Hook.extras && Hook.extras()) return;
  if (cur().w >= 0 && g.foe !== 'daily') return lookBack(); const s = cur(), box = $('extra'), own = g.id === 'tumble' ? [['left', '↺ Turn left'], ['right', 'Turn right ↻']] : g.id === 'hex' && g.opt && s.n === 1 ? [['swap', '⇄ Take over this piece']] : []; box.hidden = !own.length; if (!own.length) return box.replaceChildren();
  const left = g.id === 'tumble' ? Games.tumble.left(s, s.t) : 1; box.replaceChildren(...own.map(([key, label]) => { const mv = live() && g.P && g.P.find(x => x.p[0] === key), b = el('button', { className: 'btn', textContent: label, disabled: !mv }); b.onclick = () => mv && live() && play(mv.m); return b; }));
  if (g.id === 'tumble') box.append(el('small', { className: 'muted', textContent: left === 1 ? '1 turn of the wheel left' : `${left} turns of the wheel left` }));
}

function lookBack() {   // when the game is over: step through all moves again
  const n = g.moves.length, box = $('steps'); let at = n; $('extra').hidden = true; if (g.id === 'fleet' || n < 2) return; box.hidden = false; $('hint').hidden = true;
  const to = v => { at = Math.max(0, Math.min(n, v)); const s = g.states[at], m = g.moves[at - 1], prev = g.states[at - 1]; board.stop(); board.ui = {}; board.show(s); if (prev) { const p = g.G.path(prev, m).filter(i => typeof i === 'number'); board.ui.last = g.V.last ? g.V.last(prev, m, s) : s.at >= 0 && p.length < 2 ? [s.at] : p; } if (at === n) { const l = g.G.line ? g.G.line(s) : []; board.ui.win = l.length ? l : null; board.wake(); } board.draw(); say(prev ? `Move ${at} of ${n}. ${nameOf(prev.t)}: ${g.G.tell(prev, m)}.` : 'The start.'); };
  const key = (label, name, d) => { const b = el('button', { className: 'btn', textContent: label, 'aria-label': name, title: name }); b.onclick = () => { clearTimeout(begin.t); $('overlay').classList.remove('show'); to(at + d); GS.sfx('click'); }; return b; }; box.replaceChildren(key('◀', 'One move back', -1), key('▶', 'One move on', 1));
}

// ---------- Choosing squares: tap, drag, mouse, keyboard ----------
let keysUsed = false;
function touch(i) {   // square i was chosen
  if (!live()) return false; const l = step(), k = sel.length, hit = l.filter(x => x.p[k] === i); board.ui.hint = null;
  if (hit.length) { sel.push(i); const full = hit.find(x => x.p.length === sel.length); if (full) { play(full.m); return true; } if (k || !drag) Sound.knock(1.3, 0, .35); if (sel.length === 1 || Hook.half) marks(); marks(); if (g.V.stepText) { const t = g.V.stepText(sel, cur()); if (t) say(t); } return true; }
  if (k) { const ends = l.filter(x => x.p[x.p.length - 1] === i); if (ends.length) { play(ends.sort((a, b) => b.p.length - a.p.length)[0].m); return true; } const again = i === sel[0]; sel = []; if (!again && g.P.some(x => x.p[0] === i)) return touch(i); marks(); return false; }
  if (i >= 0) { const no = reason(i); if (no) { say(no); GS.sfx('error'); } } return false;
}
function reason(i) {   // why nothing happens, in one short line
  const s = cur(), v = s.b[i], id = g.id, own = v && (id === 'snails' ? v === 3 + s.t : (v - 1 & 1) === s.t); if (Hook.reason) { const t = Hook.reason(i); if (t) return t; }
  if (id === 'checkers') return s.m[0].x.length ? 'You have to take a piece. The bright ones can.' : own ? 'This piece can\'t move right now.' : v ? 'That\'s not your piece.' : 'Tap one of your own pieces first.'; if (id === 'four' || id === 'tumble') return 'This column is full.';
  if (id === 'reversi') return v ? 'This square is taken.' : 'You have to trap a piece here. The dots show where you can.'; if (id === 'ultimate') return s.b[i] ? 'This place is taken.' : 'Play in the bright board.'; if (id === 'mancala') return i % 7 === 6 || (i > 6) !== (s.t === 1) ? 'Tap one of your own pits.' : 'This pit is empty.';
  if (id === 'dots') return 'This line is already there.'; if (id === 'snails') return own ? 'This snail is stuck.' : 'Tap one of your snails first.'; if (id === 'takeover') return own ? 'This piece has no room to move.' : 'Tap one of your own pieces first.'; return v ? 'This place is taken.' : id === 'mill' ? 'Tap one of your own pieces first.' : '';
}
const cv = $('c'), norm = i => i >= 0 && g.G.touch ? g.G.touch(cur(), i) : i;
const aimed = i => { const j = norm(i); return j >= 0 && live() && !sel.length && g.P.some(x => x.p.length === 1 && x.p[0] === j) ? j : -1; };
cv.addEventListener('pointerdown', e => {
  if (!g || (e.pointerType === 'mouse' && e.button)) return; keysUsed = false; if (board.busy() && !(g.foe === 'cpu' && !human(cur().t))) board.stop(); const i = norm(board.hit(e.clientX, e.clientY)); if (!live()) { if (Hook.tap) Hook.tap(i); return; } try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  const long = g.P.some(x => x.p.length > 1 && x.p[0] === i && !g.V.place); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, i, on: false, was: sel.length, touch: e.pointerType !== 'mouse' };
  if (sel.length) { if (step().some(x => x.p[sel.length] === i || x.p[x.p.length - 1] === i) || !g.P.some(x => x.p[0] === i) || i === sel[0]) return; sel = []; }
  if (long) { touch(i); drag.piece = board.on(i); } else { drag.aim = true; board.ui.finger = drag.touch; board.ui.aim = aimed(i); board.draw(); }
});
cv.addEventListener('pointermove', e => {
  if (!g || !live()) return; if (!drag) { if (e.pointerType === 'mouse' && !board.busy()) { const a = aimed(board.hit(e.clientX, e.clientY)); if (a !== board.ui.aim) { board.ui.aim = a; board.ui.finger = false; cv.style.cursor = a >= 0 || g.P.some(x => x.p[0] === board.hit(e.clientX, e.clientY)) ? 'pointer' : ''; board.draw(); } } return; }
  if (e.pointerId !== drag.id) return; if (!drag.on && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8) drag.on = true; if (!drag.on) return;
  if (drag.piece) { const [x, y] = board.toUnits(e.clientX, e.clientY); drag.piece.x = x; drag.piece.y = y; drag.piece.z = .5; drag.piece.top = 1; board.draw(); } else if (drag.aim) { const a = aimed(board.hit(e.clientX, e.clientY)); if (a !== board.ui.aim) { board.ui.aim = a; board.draw(); } }
});
function lift(e, off) {
  const d = drag; if (!d || e.pointerId !== d.id) return; drag = null; if (!g) return; const i = norm(board.hit(e.clientX, e.clientY)); board.ui.aim = -1;
  if (off || !live()) { sel = []; board.show(cur()); marks(); return; }
  if (d.piece && d.on) { const ok = i !== d.i && step().some(x => x.p[sel.length] === i || x.p[x.p.length - 1] === i); if (ok) { d.piece.z = 0; touch(i); } else { const [x, y] = board.V.at(d.i), p = d.piece, x0 = p.x, y0 = p.y; board.add(0, 140, q => { p.x = x0 + (x - x0) * q; p.y = y0 + (y - y0) * q; p.z = .5 * (1 - q); if (q >= 1) p.top = 0; }); if (i !== d.i && i >= 0) say('It can\'t go there. The dots show where it can.'); } }
  else if (d.piece) { if (d.was && !sel.length) marks(); } else if (d.on && d.aim && !d.was) { const a = aimed(i); if (a >= 0) touch(a); else board.draw(); } else touch(i);
}
cv.addEventListener('pointerup', e => lift(e)); cv.addEventListener('pointercancel', e => lift(e, true)); cv.addEventListener('pointerleave', e => { if (!drag && g) { board.ui.aim = -1; board.draw(); } });
function name(i) { const s = cur(), v = g.V.name ? g.V.name(s, i) : null; if (v !== null) return v; const j = s.b[i]; return `${g.G.spot(i)}, ${j ? COLORS[(j - 1 & 1) ^ g.swap] + (g.id === 'checkers' && j > 2 ? ' king' : '') : 'empty'}`; }
function nav(at, D) {   // the next square in the direction of an arrow key (works on every board, whatever its shape)
  const V = board.V, all = V.keys ? V.keys(cur()) : range(V.n || cur().b.length), from = V.drop ? at % 7 : at, [x, y] = V.at(from); let best = -1, bd = 1e9;
  for (const i of all) { if (i === from) continue; const [a, b] = V.at(i), along = (a - x) * D[0] + (b - y) * D[1], side = Math.abs((a - x) * D[1]) + Math.abs((b - y) * D[0]); if (along > .2) { const q = along + side * (V.side || 2.2) + (V.lean && (D[0] ? b - y : a - x) * V.lean(from) < 0 ? .05 : 0); if (q < bd) { bd = q; best = i; } } } return best;
}
cv.addEventListener('keydown', e => {
  if (!g) return; const D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; const V = board.V, all = V.keys ? V.keys(cur()) : range(V.n || cur().b.length);
  if (D) { e.preventDefault(); keysUsed = true; if (cursor < 0) { cursor = norm(all[all.length >> 1]); } else { const best = nav(cursor, D); if (best >= 0) cursor = norm(best) >= 0 ? norm(best) : best; } marks(); board.ui.aim = aimed(cursor); board.draw(); const can = live() && step().some(x => x.p[sel.length] === cursor); GS.say(name(cursor) + (can ? ', possible' : '')); }
  else if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); keysUsed = true; if (cursor < 0) { cursor = norm(all[all.length >> 1]); marks(); GS.say(name(cursor)); } else { if (board.busy()) board.stop(); touch(cursor); } }
  else if (e.key === 'Escape' && sel.length) { e.preventDefault(); sel = []; marks(); } else if (e.key === 'u' || e.key === 'Backspace') { e.preventDefault(); undo(); } else if (e.key === 'h') hint();
});
cv.addEventListener('blur', () => { if (g) marks(); });
function undo() {
  if (!g || !g.moves.length || Hook.undo && Hook.undo()) return; forget(); clearTimeout(begin.t); board.stop(); g.wait = false; $('overlay').classList.remove('show'); sel = []; const cpu = g.foe === 'cpu', start = cpu && g.me === 1 ? 1 : 0;
  do { g.moves.pop(); g.states.pop(); } while (g.moves.length > start && (cpu && (cur().t !== g.me) || cur().w >= 0)); board.ui = {}; board.show(cur()); Sound.slide(); keep(); turn();
}
function hint() {
  if (!g || !live()) return; if (Hook.hint && Hook.hint()) return; const s = cur(), at = g, n = g.moves.length; g.helped = true; $('hint').disabled = true; say('Let me think…', false);
  ask({ game: g.id, pos: posText(s), level: 4, ms: 800 }, r => { $('hint').disabled = false; if (g !== at || g.moves.length !== n) return; const m = g.G.moves(s)[r.i]; if (m === undefined) return say('No idea this time.'); sel = []; marks(); const p = g.G.path(s, m); board.ui.hint = p.filter(i => typeof i === 'number'); if (typeof p[0] === 'string') board.ui.hint = null; board.wake(); say((Hook.because ? Hook.because(s, m, r) : '') || `Try ${g.G.tell(s, m)}.`); });
}
const UNITS = { checkers: 'pieces', mill: 'pieces', reversi: 'pieces', mancala: 'stones', dots: 'boxes', ultimate: 'boards', takeover: 'squares', fleet: 'ships' };   // what the number next to a name counts
const Hook = {};   // more.js and extras.js plug in here

// ---------- The shelf ----------
function shelf() { forget(); clearTimeout(begin.t); board.stop(); g = null; if (location.hash) history.pushState(null, '', location.pathname); document.body.classList.remove('playing'); $('game').hidden = true; $('shelf').hidden = false; $('title').textContent = 'Board Bench'; document.title = 'Board Bench · Mishmash'; tiles(); }
function picture(canvas, id, s, ui = {}, swap = 0) { const d = Math.min(2, window.devicePixelRatio || 1), b = Board(canvas); if (!canvas.clientWidth) return; b.set(Looks[id].pick ? HEXES[0] : Looks[id], s, { swap }); b.ui = ui; b.draw(); return b; }
function tiles() {
  const pick = (box, key) => $(box).querySelectorAll('button').forEach(b => { const on = b.dataset.v === String(S[key]); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); pick('foe', 'foe'); pick('levels', 'level'); $('levels').hidden = S.foe !== 'cpu'; $('wins').textContent = wins();
  if (!$('tiles').children.length) $('tiles').append(...IDS.map(id => { const b = el('button', { className: 'tile', data: { id } }, el('canvas', { 'aria-hidden': 'true' }), el('b', { textContent: INFO[id].name }), el('small', { textContent: INFO[id].line }), el('span', { className: 'pips', 'aria-hidden': 'true' }, ...FOES.map(() => el('i')))); if (INFO[id].own) b.append(el('em', { textContent: 'Only here' })); b.onclick = () => { GS.sfx('click'); choose(id); }; return b; }));
  for (const b of $('tiles').children) { const id = b.dataset.id, x = stat(id), cv = b.querySelector('canvas'); b.querySelectorAll('.pips i').forEach((i, k) => i.classList.toggle('on', x.by[k] > 0)); b.classList.toggle('going', !!S.open[id]); b.setAttribute('aria-label', `${INFO[id].name}. ${INFO[id].line}.${S.open[id] ? ' A game is waiting for you.' : ''}`); if (!cv.dataset.done && cv.clientWidth) { cv.dataset.done = 1; picture(cv, id, demo(id)); } }
  if (Hook.shelf) Hook.shelf();
}
const demo = id => { if (typeof DEMO[id] === 'function') return DEMO[id](); const r = DEMO[id] && gameRead(Games[id], 0, DEMO[id]); return r ? r.states[r.states.length - 1] : Games[id].start(); };
const DEMO = {};   // (positions for the little pictures, see words.js)
function go() {
  for (const [box, key, num] of [['foe', 'foe'], ['levels', 'level', 1]]) $(box).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S[key] = num ? +b.dataset.v : b.dataset.v; save(); GS.sfx('click'); tiles(); });
  $('back').onclick = shelf; $('undo').onclick = undo; $('hint').onclick = hint; $('again').onclick = () => { if (Hook.again && Hook.again()) return; begin(g.id, { foe: g.foe, level: g.level }); };
  const route = () => { const h = location.hash.slice(1); if (Hook.route && Hook.route(h)) return; if (IDS.includes(h)) { if (!g || g.id !== h) choose(h); } else if (g) shelf(); else tiles(); }; addEventListener('popstate', route); addEventListener('hashchange', route);
  addEventListener('resize', () => { const v = g && Looks[g.id].pick && Looks[g.id].pick(); if (v && v !== g.V) { g.V = v; $('stage').style.setProperty('--ar', (v.w / v.h).toFixed(4)); board.set(v, cur(), { swap: g.swap }); marks(); } });   // (hex turns its board when the phone is turned)
  new ResizeObserver(() => { if (g) board.size(); }).observe($('stage')); (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { if (g) board.size(true); }); route();
}
