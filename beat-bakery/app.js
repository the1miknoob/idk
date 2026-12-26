'use strict';
// The page: the grid of blocks, playing, undo and saving. (The other files hang their parts in here through BB.ui.)
{
const BB = globalThis.BB, P = BB.player, $ = id => document.getElementById(id), store = GS.store;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const btn = (text, cls, fn, label) => { const b = el('button', cls, text); b.type = 'button'; if (fn) b.onclick = fn; if (label) { b.setAttribute('aria-label', label); b.title = label; } return b; };
let S = null;
const ui = BB.ui = { view: 'beat', pat: 0, bar: 0, ti: 0, brush: 'v2', follow: true, el, btn, $, views: {}, get S() { return S; }, onStep: [], onHit: [], onDraw: [] };
const nameOf = ui.nameOf = t => t.i >= 240 ? (BB.bank.own[t.i - 240] || { name: 'Own sound' }).name : BB.INST[t.i].name, groupOf = ui.groupOf = t => t.i >= 240 ? 'Funny' : BB.INST[t.i].group;
ui.color = t => `var(--c-${groupOf(t)})`;

// ---- Changing the song: everything goes through here, so undo and saving always work ----
let last = '', undo = [], redo = [], saveT = 0;
const save = ui.save = () => { clearTimeout(saveT); saveT = 0; store.set('beat-bakery-now', last); };
/** After a change: remember the step before, sound like it, look like it, save it. */
const commit = ui.commit = () => { const now = BB.pack(S); if (now === last) return; undo.push(last); if (undo.length > 150) undo.shift(); redo = []; last = now; touch(); if (!saveT) saveT = setTimeout(save, 500); };
/** The sound follows at once, also while you still pull a knob. */
const touch = ui.touch = () => { P.song = S; if (P.mix) P.mix.sync(S); BB.bank.prepare(S, [Math.min(ui.pat, S.pt.length - 1)]); draw(); };
ui.load = (song, fresh) => {   // another song: as a step you can undo, or as the very first one
  if (!song) return false; if (!fresh && last) { undo.push(last); redo = []; } S = song; last = BB.pack(S); fix(); if (P.on && P.mode === 'song') { P.pos = 0; P.pat = S.ord[0]; P.step = 0; } touch(); save(); return true; };
const fix = () => { ui.pat = Math.min(ui.pat, S.pt.length - 1); ui.ti = Math.min(ui.ti, S.tr.length - 1); ui.bar = Math.min(ui.bar, S.pt[ui.pat].bars - 1); P.pat = Math.min(P.pat, S.pt.length - 1); if (P.pos >= S.ord.length) P.pos = 0; };
const jump = (from, to) => { if (!from.length) return; to.push(last); last = from.pop(); S = BB.unpack(last); fix(); touch(); save(); GS.sfx('click'); };
$('undo').onclick = ui.undo = () => jump(undo, redo); $('redo').onclick = () => jump(redo, undo);

// ---- The grid ----
const grid = $('grid'); let cells = [], names = [], marks = [], built = '', nowCol = -1;
function build() {
  grid.textContent = ''; cells = S.tr.map(() => []); names = S.tr.map(() => []); marks = [];
  for (const from of [0, 8]) {
    const half = el('div', 'half'), ruler = el('div', 'ruler'); for (let i = from; i < from + 8; i++) { const s = el('span', '', i % 4 ? '·' : '' + (i / 4 + 1)); marks.push(s); ruler.append(s); } half.append(ruler);
    S.tr.forEach((t, ti) => {
      const line = el('div', 'line'), name = btn('', 'name', () => ui.pick(ti)), row = el('div', 'cells'); name.append(el('i'), el('span')); if (from) name.tabIndex = -1; names[ti].push([line, name]); line.append(name, row);
      for (let i = from; i < from + 8; i++) { const c = el('button', 'c'); c.type = 'button'; c.tabIndex = -1; c.dataset.t = ti; c.dataset.s = i; c.append(el('span')); c._k = ''; cells[ti].push(c); row.append(c); } half.append(line);
    }); grid.append(half);
  } focus(0, 0, false);
}
let at = [0, 0]; const focus = (t, s, go = true) => { const old = cells[at[0]] && cells[at[0]][at[1]]; if (old) old.tabIndex = -1; at = [t, s]; const c = cells[t][s]; c.tabIndex = 0; if (go) c.focus({ preventScroll: false }); };
function drawGrid() {
  const key = S.tr.length + ''; if (key !== built || !cells.length) { build(); built = key; } const p = S.pt[ui.pat], from = ui.bar * 16;
  S.tr.forEach((t, ti) => {
    const solo = S.tr.some(x => x.s), off = t.m || solo && !t.s, L = p.n[ti], mel = !BB.isDrum(t); for (const [line, name] of names[ti]) { line.className = 'line' + (off ? ' off' : ''); line.style.setProperty('--c', ui.color(t)); name.className = 'name' + (ti === ui.ti ? ' on' : ''); name.lastChild.textContent = nameOf(t); name.setAttribute('aria-label', nameOf(t) + (off ? ', off' : '') + ': choose this sound'); }
    const on = {}, tail = {}; for (const n of L) { (on[n.s - from] = on[n.s - from] || []).push(n); if (mel) for (let i = 1; i < n.l; i++) tail[n.s - from + i] = 1; }
    cells[ti].forEach((c, i) => {
      const N = on[i], a = N && N[N.length - 1], text = a ? mel ? BB.rowName(S, t, N[0].d) + (N.length > 1 ? '+' : '') : a.r > 1 ? '×' + a.r : '' : '', want = ui.want && ui.want.has(ti + ':' + (from + i)), k = 'c' + (i % 8 < 4 ? ' b' : '') + (a ? ' x v' + a.v : tail[i] ? ' t' : '') + (want ? ' want' : '');
      if (c._k !== k + text) { c._k = k + text; c.className = k + (i === nowCol ? ' now' : ''); c.firstChild.textContent = text; c.setAttribute('aria-pressed', !!a); c.setAttribute('aria-label', `${nameOf(t)}, step ${i + 1}${text ? ', ' + text : ''}`); }
    });
  });
}
const showNow = i => { if (i === nowCol) return; for (const row of cells) { if (nowCol >= 0) row[nowCol].classList.remove('now'); if (i >= 0) row[i].classList.add('now'); } if (nowCol >= 0) marks[nowCol].classList.remove('now'); if (i >= 0) marks[i].classList.add('now'); nowCol = i; };

/** One tap on a block. want: undefined = the other way round, true/false = paint or wipe. Returns what it did. */
const tap = ui.tap = (ti, s, want) => {
  const t = S.tr[ti], L = S.pt[ui.pat].n[ti], here = L.filter(n => n.s === s), [k, x] = [ui.brush[0], +ui.brush[1]], v = k === 'v' ? x : 2, r = k === 'r' ? x : 1;
  if (here.length) { const same = ui.brush === 'v2' && want === undefined || here[0].v === v && here[0].r === r;   /* the normal block always takes away, the special ones change what's there */ if (want === true && same || want === undefined && !same) { for (const n of here) { n.v = v; n.r = r; } } else if (want !== true) for (const n of here) L.splice(L.indexOf(n), 1); else for (const n of here) { n.v = v; n.r = r; } if (want === false || same && want === undefined) return false; hear(ti, here[0]); return true; }
  if (want === false) return false; if (L.length >= BB.LIM.notes) return false;
  const len = S.pt[ui.pat].bars * 16; let l = 1; if (t.ch) { const next = L.find(n => n.s > s); l = Math.min(next ? next.s - s : 8, 8, len - s); for (const n of L) if (n.s < s && n.s + n.l > s) n.l = s - n.s; } else if (!BB.isDrum(t)) l = Math.min(BB.INST[t.i] && BB.INST[t.i].group === 'Pads' ? 4 : 2, len - s);
  const n = { s, d: BB.autoNote(S, ui.pat, ti, s), l, v, r }; L.push(n); L.sort((a, b) => a.s - b.s || a.d - b.d); hear(ti, n); return true;
};
/** Lets you hear one block (not while the beat plays: there it comes round by itself). */
const hear = ui.hear = async (ti, n, always) => { if (P.on && !always) return; P.wake(S); const t = S.tr[ti], keys = BB.keysOf(S, t, n); await Promise.all(keys.map(k => BB.bank.need(t.i, k))); for (const k of keys) P.mix.play(S, ti, k, P.ctx.currentTime + .01, Math.min(1.2, Math.max(.15, n.l * 15 / S.bpm)), n.v, keys.length > 1 ? .8 : 1); ui.onHit.forEach(f => f({ hit: ti, v: n.v, len: n.l, d: n.d })); };

// Fingers: a tap works when you let go (so you can still scroll up and down), pulling sideways paints. Every finger has its own turn.
const hands = new Map(), cellAt = e => { const c = document.elementFromPoint(e.clientX, e.clientY); return c && c.classList.contains('c') && grid.contains(c) ? c : null; };
const start = h => { if (h.did) return; h.did = true; ui.follow = false; h.want = tap(h.t, h.s0); draw(); };
grid.addEventListener('pointerdown', e => { const c = cellAt(e); if (!c || e.button > 0) return; const ti = +c.dataset.t, s = ui.bar * 16 + +c.dataset.s, h = { t: ti, s0: s, s, x: e.clientX, before: BB.pack(S) }; hands.set(e.pointerId, h); if (e.pointerType === 'mouse') { e.preventDefault(); start(h); focus(ti, +c.dataset.s); } else h.hold = setTimeout(() => start(h), 110); });
grid.addEventListener('pointermove', e => { const h = hands.get(e.pointerId); if (!h) return; const c = cellAt(e); if (!c) return; const s = ui.bar * 16 + +c.dataset.s; if (+c.dataset.t !== h.t || s === h.s) return; start(h); const step = s > h.s ? 1 : -1; for (let i = h.s + step; i !== s + step; i += step) tap(h.t, i, h.want); h.s = s; draw(); });
const up = (e, gone) => { const h = hands.get(e.pointerId); if (!h) return; hands.delete(e.pointerId); clearTimeout(h.hold); if (gone) { if (h.did && h.s === h.s0) { S = BB.unpack(h.before); touch(); } else commit(); return; } start(h); commit(); };
addEventListener('pointerup', e => up(e)); addEventListener('pointercancel', e => up(e, true));
grid.addEventListener('contextmenu', e => e.preventDefault());
grid.addEventListener('keydown', e => {
  const c = e.target.closest('.c'); if (!c) return; const t = +c.dataset.t, s = +c.dataset.s, m = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
  if (m) { e.preventDefault(); let ns = s + m[1]; const bars = S.pt[ui.pat].bars; if (ns < 0 && ui.bar > 0) { ui.bar--; ns = 15; draw(); } else if (ns > 15 && ui.bar < bars - 1) { ui.bar++; ns = 0; draw(); } focus(Math.max(0, Math.min(S.tr.length - 1, t + m[0])), Math.max(0, Math.min(15, ns))); }
  else if (e.key === 'Enter') { e.preventDefault(); tap(t, ui.bar * 16 + s); draw(); commit(); }
});

// ---- Under the grid: what kind of block you put, and which bar you see ----
const BRUSH = [['v2', '■', 'Block'], ['v1', '▪', 'Soft'], ['v3', '⬛', 'Loud'], ['r2', '×2', 'twice'], ['r3', '×3', 'three times'], ['r4', '×4', 'four times']];
function drawUnder() {
  const box = $('brush'), key = [ui.brush, ui.bar, S.pt[ui.pat].bars, S.tr.length].join(); if (box._k === key) return; box._k = key; box.textContent = '';
  const seg = el('div', 'seg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Which block to put'); for (const [id, , name] of BRUSH) { const b = btn(id[0] === 'r' ? '×' + id[1] : name, ui.brush === id ? 'on' : '', () => { ui.brush = id; GS.sfx('click'); drawUnder(); }, id[0] === 'r' ? 'Rolls ' + name : name); b.setAttribute('aria-pressed', ui.brush === id); seg.append(b); } box.append(seg);
  const bars = S.pt[ui.pat].bars; if (bars > 1) { const s2 = el('div', 'seg bars'); for (let i = 0; i < bars; i++) { const b = btn('Bar ' + (i + 1), i === ui.bar ? 'on' : '', () => { ui.follow = i === ui.bar && !ui.follow; ui.bar = i; draw(); }); b.dataset.b = i; s2.append(b); } box.append(s2); }
  if (S.tr.length < BB.LIM.tracks) box.append(btn('➕ Add a sound', 'btn', () => ui.addTrack && ui.addTrack()));
}
function drawPats() {
  const box = $('pats'), key = [S.pt.length, ui.pat, P.next, P.on].join(); if (box._k === key) return; box._k = key; box.textContent = ''; const many = S.pt.length, first = Math.max(0, Math.min(ui.pat - 3, many - 5));
  for (let i = first; i < Math.min(many, first + 5); i++) { const b = btn('' + (i + 1), i === ui.pat ? 'on' : i === P.next ? 'next' : '', () => ui.openPat(i), 'Pattern ' + (i + 1)); b.setAttribute('aria-pressed', i === ui.pat); box.append(b); }
  if (many < BB.LIM.pats) box.append(btn('➕', '', () => ui.newPat && ui.newPat(), 'New pattern'));
}
ui.openPat = i => { if (P.on && P.mode === 'loop' && i !== P.pat) { P.next = i; drawPats(); BB.bank.prepare(S, [i]); return; } if (P.on && P.mode === 'song') { P.mode = 'loop'; P.next = i; } else P.pat = i; ui.pat = i; ui.bar = 0; GS.sfx('click'); draw(); };
ui.pick = ti => { ui.ti = ti; ui.chosen = true; hear(ti, S.pt[ui.pat].n[ti][0] || { s: 0, d: 0, l: 2, v: 2, r: 1 }); draw(); };
ui.show = v => { if (v === 'notes' && !ui.chosen && BB.isDrum(S.tr[ui.ti])) { const i = S.tr.findIndex((t, k) => !BB.isDrum(t) && S.pt[ui.pat].n[k].length); if (i >= 0) ui.ti = i; }   // until you choose a sound yourself: open the notes on one with a tune
  ui.view = document.body.dataset.view = v; for (const x of document.querySelectorAll('.view')) x.classList.toggle('show', x.id === 'v-' + v); for (const b of $('tabs').children) { b.classList.toggle('on', b.dataset.v === v); b.setAttribute('aria-pressed', b.dataset.v === v); } draw(); };
$('tabs').onclick = e => { const b = e.target.closest('button'); if (b) { GS.sfx('click'); ui.show(b.dataset.v); } };
function draw() {
  if (ui.view === 'beat') { drawGrid(); drawUnder(); } drawPats(); $('undo').disabled = !undo.length; $('redo').disabled = !redo.length;
  $('bTempo').textContent = `⏱ ${S.bpm} · ${BB.KEYS[S.key]} ${BB.SCALES[S.scale][0].split(' ')[0].toLowerCase()}`; ui.onDraw.forEach(f => f());
}
ui.draw = draw;

// ---- Play ----
const face = () => { const b = $('play'); b.textContent = P.on ? '⏸ Stop' : '▶ Play'; b.setAttribute('aria-pressed', P.on); };
ui.play = async (mode = 'loop') => { P.wake(S); P.mode = mode; if (mode === 'song') { P.pat = S.ord[P.pos] || 0; } else P.pat = ui.pat; const b = $('play'); b.textContent = '⏳ …'; await Promise.race([BB.bank.prepare(S, mode === 'song' ? S.ord : [ui.pat]), new Promise(r => setTimeout(r, 6000))]); if (GS.muted) GS.toast('🔇 The sound is off. The key at the top turns it on.'); P.start(); ui.follow = true; face(); frame(); };
ui.stop = () => { P.stop(); face(); showNow(-1); draw(); };
$('play').onclick = ui.toggle = () => { if (P.on) ui.stop(); else ui.play(ui.view === 'song' ? 'song' : 'loop'); };
const popped = new Map();
function frame() {
  if (!P.on) return; const t = P.now(); let steps = null; while (P.ev.length && P.ev[0].t <= t) {
    const e = P.ev.shift(); if (e.step !== undefined) steps = e; else { ui.onHit.forEach(f => f(e)); if (ui.view === 'beat' && nowCol >= 0 && t - e.t < .1) { const c = cells[e.hit] && cells[e.hit][nowCol]; if (c && c._k.includes(' x')) { c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } } }
    if (steps) { const pi = e.pi === undefined ? ui.pat : e.pi, bar = steps.step >> 4; if (pi !== ui.pat || ui.follow && bar !== ui.bar) { ui.pat = pi; if (ui.follow) ui.bar = bar; else ui.bar = Math.min(ui.bar, S.pt[pi].bars - 1); draw(); } if (ui.view === 'beat') { showNow(bar === ui.bar ? steps.step & 15 : -1); if (!(steps.step & 15)) for (const b of $('brush').querySelectorAll('.bars button')) b.classList.toggle('now', +b.dataset.b === bar); } ui.at = steps; ui.onStep.forEach(f => f(steps)); }
  } requestAnimationFrame(frame);
}
GS.onAway(() => { if (P.on) ui.stop(); }); GS.leaving(() => { if (last) save(); }); document.addEventListener('click', e => { if (e.target.closest('[data-mute-toggle]')) setTimeout(() => P.hear()); });
addEventListener('keydown', e => {
  if (e.target.closest('input:not([type=range]), textarea, select') || document.querySelector('dialog[open]')) return; const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); (e.shiftKey ? $('redo') : $('undo')).click(); } else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); $('redo').click(); } else if (e.ctrlKey || e.metaKey || e.altKey) return;
  else if (k === ' ') { e.preventDefault(); if (!e.repeat) ui.toggle(); } else if (ui.key) ui.key(e, k);
});

addEventListener('hashchange', () => { if (location.hash.length > 8) location.reload(); });   // a link pasted while the page is open

// ---- Start: a link, the beat from last time, or a first one ----
ui.boot = () => {
  document.documentElement.classList.toggle('calm', GS.calm()); const link = location.hash.length > 8 ? BB.unpack(location.hash.slice(1)) : null, old = BB.unpack(store.get('beat-bakery-now', ''));
  if (link && old) store.set('beat-bakery-before', BB.pack(old));   // (what you were working on is kept: it's in the list of your beats)
  if (location.hash.length > 8) { history.replaceState(null, '', location.pathname); setTimeout(() => GS.toast(link ? '🎵 A beat for you: press Play!' : '⚠ This link is broken, maybe a piece is missing.', 4200), 500); }
  ui.pat = 0; ui.load(link || old || (BB.first ? BB.first() : BB.empty()), true); ui.show('beat'); face(); window.__t = { P, ui, BB, get S() { return S; } };
};
if (!BB.first) BB.first = () => { const I = BB.byId, X = (t, d = 0) => [...t].flatMap((c, s) => c === '.' ? [] : [{ s, d, l: 1, v: c === 'o' ? 1 : 2, r: 1 }]); return BB.clean({ name: 'First beat', bpm: 112, key: 9, scale: 2, swing: 20, tr: [{ i: I.thump }, { i: I.clap }, { i: I.hat }, { i: I.openhat }, { i: I.round, k: { duck: 40 } }, { i: I.epiano, ch: 2, k: { rev: 30, duck: 50 } }, { i: I.pluck, k: { eco: 40, rev: 20 } }, { i: I.bubble }], pt: [{ bars: 1, n: [X('x...x...x...x...'), X('....x.......x...'), X('x.o.x.o.x.o.x.oo'), X('..x...x...x...x.'), [{ s: 0, l: 3 }, { s: 6, l: 2 }, { s: 8, d: -2, l: 3 }, { s: 14, d: -2, l: 2 }], [{ s: 0, l: 8 }, { s: 8, d: 5, l: 8 }], [{ s: 2, d: 2, l: 2 }, { s: 5, d: 3, l: 2 }, { s: 10, d: 4, l: 2 }], X('.......o........')] }] }); };
}
