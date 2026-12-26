'use strict';
// Block Pop, playing: finger, mouse and keys, the points on top, helpers, saving and the normal game.
const stage = $('stage'), hooks = { put: [], end: [], won: [] };
let myTurn = () => true;
let slowMove = 0, tipText = '', tipTimer = 0, demo = null, inFx = 0;

// ---------- Moving a piece ----------
const inside = (b, q, m = 0) => b && q.x >= b.x - m && q.x <= b.x + b.w + m && q.y >= b.y - m && q.y <= b.y + b.h + m;
const where = e => { const b = stage.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
const locked = () => !G || G.over || demo || fx.movie || $('overlay').classList.contains('show') || (G.mode === 'duel' && !myTurn());
stage.addEventListener('pointerdown', e => {
  if (e.button > 0 || e.target.closest('.overlay') || drag || locked()) return;
  e.preventDefault(); stage.focus({ preventScroll: true });
  const q = where(e), b = geo.slots.find(b => inside(b, q, 4)); if (!b) return boardTap(q);
  const from = b.from === 'keep' ? 9 : b.from, p = BP.at(G, from);
  if (!p) { if (from === 9 && cur && cur.from !== 9) { const f = cur.from; cur = null; doKeep(f); } else if (from === 9) tip('Drag a piece here to keep it for later'); return; }
  if (G.mode === 'duel' && from > 2) return tip('These belong to the other player');
  if (tool === 'turn') return turnPiece(from);
  tool = null; cur = null; drag = { id: e.pointerId, from, p, t: now(), pitch: trayPitch(p, b), sx: q.x, sy: q.y, qx: q.x, qy: q.y, x: b.x + b.w / 2, y: b.y + b.h / 2, touch: e.pointerType !== 'mouse', far: 0, spot: null };
  try { stage.setPointerCapture(e.pointerId); } catch (x) { /* fine without */ }
  GS.tone(560, .045, 'triangle', .07); buttons(); wake();
});
addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const q = where(e); drag.qx = q.x; drag.qy = q.y; drag.far = Math.max(drag.far, Math.hypot(q.x - drag.sx, q.y - drag.sy)); aim(drag); wake(); });
addEventListener('pointerup', e => { if (drag && e.pointerId === drag.id) letGo(); });
addEventListener('pointercancel', e => { if (drag && e.pointerId === drag.id) { drag.spot = null; drag.keep = false; drag.far = 99; letGo(); } });
// ✏️ EDIT: LIFT = how far a piece floats above your finger, REACH = it moves this much faster than the finger, so the top row is easy to reach
const LIFT = 46, REACH = 1.22;
function heading(d) {   // where the piece wants to be
  const s = SH[d.p.id], w = s.w * geo.cell / 2, m = geo.bleed; if (!d.touch) return { x: clamp(d.qx, w - m, geo.W - w + m), y: d.qy };
  return { x: clamp(d.sx + (d.qx - d.sx) * 1.08, w - m, geo.W - w + m), y: d.sy - (d.sy - d.qy) * (geo.land ? 1 : REACH) - LIFT - s.h * geo.cell / 2 };
}
function follow(t, dt) { const h = heading(drag), k = 1 - Math.exp(-dt * 34); drag.x += (h.x - drag.x) * k; drag.y += (h.y - drag.y) * k; }
function spotFor(p, r, c) { const cells = SH[p.id].cells.map(([y, x]) => (r + y) * N + c + x), l = BP.linesWith(G, cells); return { r, c, ok: true, lines: l.rows.length + l.cols.length ? new Set(BP.lineCells(l.rows, l.cols)) : null }; }
function aim(d) {
  const s = SH[d.p.id], h = heading(d), left = (h.x - s.w * geo.cell / 2 - geo.pad) / geo.cell, top = (h.y - s.h * geo.cell / 2 - geo.pad) / geo.cell, old = d.spot; let best = null;
  // Keep or the lowest rows? The piece floats above the finger, so after a trip over the board the finger has to go further down for Keep
  const kb = geo.slots.find(b => b.from === 'keep'); d.high = Math.min(d.high || 1e9, d.qy);
  d.keep = !!kb && d.from !== 9 && d.far > 12 && inside(kb, { x: d.qx, y: d.qy }) && (geo.land || !d.touch || d.qy > kb.y + kb.h * (d.high < kb.y - 12 ? .6 : 0)); d.spot = null; if (d.keep) return;
  for (let c = Math.round(left) - 1; c <= Math.round(left) + 1; c++) {
    if (G.fall) { const r = BP.landing(G, d.p.id, c), m = Math.abs(c - left); if (r >= 0 && m < .85 && h.y < geo.bw + 10 && (!best || m < best.m)) best = { r, c, m }; continue; }
    for (let r = Math.round(top) - 1; r <= Math.round(top) + 1; r++) { if (!BP.canPut(G, d.p.id, r, c)) continue; const m = Math.hypot(r - top, c - left) - (old && old.r === r && old.c === c ? .16 : 0); if (m < .95 && (!best || m < best.m)) best = { r, c, m }; }
  }
  if (!best && kb && d.from !== 9 && d.far > 12 && inside(kb, { x: d.qx, y: d.qy })) d.keep = true;
  if (best) d.spot = old && old.r === best.r && old.c === best.c ? old : spotFor(d.p, best.r, best.c);
}
function letGo() {
  const d = drag, s = SH[d.p.id]; drag = null;
  if (d.far < 9 && now() - d.t < 280) { if (G.fall) return turnPiece(d.from); return choose(d.from); }
  if (d.keep) return doKeep(d.from);
  if (d.spot) return place(d.from, d.spot.r, d.spot.c, { x: d.x - s.w * geo.cell / 2, y: d.y - s.h * geo.cell / 2 });
  fx.fly = { from: d.from, p: d.p, x: d.x, y: d.y, t: now() }; GS.tone(240, .07, 'triangle', .07, 0, 180); wake();
  if (!somewhere(d.p, d.from)) tip(G.canKeep && !G.keep ? 'It fits nowhere now. Drag it to Keep' : 'It fits nowhere right now');
}

// ---------- Without dragging: pick a piece with a tap or a number, then move it on the board ----------
function choose(from, quiet) {
  const p = BP.at(G, from); if (!p) { GS.sfx('error'); return; }
  const s = SH[p.id], r0 = (N - s.h) / 2, c0 = (N - s.w) / 2; let best = null, all = 0;
  for (let c = 0; c <= N - s.w; c++) for (let r = 0; r <= N - s.h; r++) { if (G.fall ? BP.landing(G, p.id, c) !== r : !BP.canPut(G, p.id, r, c)) continue; all++; const l = spotFor(p, r, c), m = Math.hypot(r - r0, c - c0) - (l.lines ? 20 : 0); if (!best || m < best.m) best = { r, c, m }; }
  cur = { from, r: best ? best.r : Math.floor(r0), c: best ? best.c : Math.floor(c0) }; check();
  GS.sfx('click'); if (!quiet) tip(best ? 'Tap the board to move it. Tap the piece to put it down' : 'It fits nowhere right now', 4500);
  GS.say(`${from === 9 ? 'The kept piece' : 'Piece ' + (from + 1)}: ${s.name}, ${s.h} high and ${s.w} wide. ${best ? `Fits in ${all} ${all === 1 ? 'place' : 'places'}. Now at row ${cur.r + 1}, column ${cur.c + 1}${cur.lines ? ', clears a line' : ''}` : 'It does not fit anywhere right now'}.`); wake();
}
function check() { const p = BP.at(G, cur.from); if (G.fall) { const r = BP.landing(G, p.id, cur.c); cur.r = Math.max(0, r); } const ok = BP.canPut(G, p.id, cur.r, cur.c), sp = ok ? spotFor(p, cur.r, cur.c) : null; cur.ok = ok; cur.lines = sp && sp.lines; wake(); }
function boardTap(q) {
  const c = Math.floor((q.x - geo.pad) / geo.cell), r = Math.floor((q.y - geo.pad) / geo.cell); if (r < 0 || c < 0 || r >= N || c >= N) return;
  if (tool === 'hammer') return smash(r * N + c);
  if (!cur) return; const s = SH[BP.at(G, cur.from).id];
  if (cur.ok && s.cells.some(([y, x]) => cur.r + y === r && cur.c + x === c)) { const k = cur; cur = null; return place(k.from, k.r, k.c); }
  cur.c = clamp(c - Math.floor((s.w - 1) / 2), 0, N - s.w); cur.r = clamp(r - Math.floor((s.h - 1) / 2), 0, N - s.h); check(); GS.sfx('click');
}
let readRow = 0;
addEventListener('keydown', () => stage.classList.add('kb'), true); addEventListener('pointerdown', () => stage.classList.remove('kb'), true);
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.sj-back.open, dialog[open]') || locked() || drag || !stage.offsetParent || (e.target.closest && e.target.closest('button, a, input') && !/^[1-6]$/.test(e.key))) return;
  const move = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key], k = e.key.toLowerCase();
  const say = () => GS.say(`Row ${cur.r + 1}, column ${cur.c + 1}, ${cur.ok ? cur.lines ? 'fits and clears a line' : 'fits' : 'does not fit'}`);
  if (/^[1-6]$/.test(k)) { const i = +k - 1; if (i < G.tray.length && !(G.mode === 'duel' && i > 2)) choose(i, true); else if (i === G.tray.length && G.keep && G.mode !== 'duel') choose(9, true); stage.focus({ preventScroll: true }); }
  else if (k === 'b') { const r = readRow++ % N, c = []; for (let x = 0; x < N; x++) if (G.c[r * N + x]) c.push(x + 1); GS.say(`Row ${r + 1}: ${c.length ? c.length === N ? 'full' : 'blocks in ' + c.join(', ') : 'empty'}`); }
  else if (k === 'u') useHelper('undo');
  else if (k === 'r') { if (cur || G.fall) turnPiece(cur ? cur.from : 0); }
  else if (!cur) return;
  else if (move) { e.preventDefault(); const s = SH[BP.at(G, cur.from).id]; cur.r = clamp(cur.r + move[0], 0, N - s.h); cur.c = clamp(cur.c + move[1], 0, N - s.w); check(); say(); }
  else if (k === 'n') { const p = BP.at(G, cur.from), s = SH[p.id]; for (let j = 1; j <= 64; j++) { const i = (cur.r * N + cur.c + j) % 64, r = i >> 3, c = i % N; if (r <= N - s.h && c <= N - s.w && (G.fall ? BP.landing(G, p.id, c) === r : BP.canPut(G, p.id, r, c))) { cur.r = r; cur.c = c; break; } } check(); say(); }
  else if (k === 'k' && cur.from !== 9) { const f = cur.from; cur = null; doKeep(f); }
  else if (k === 'enter' || k === ' ') {
    e.preventDefault(); if (!cur.ok) { GS.sfx('error'); GS.say('It does not fit there'); return; }
    const c = cur, before = G.score; cur = null; place(c.from, c.r, c.c); const g = G;
    setTimeout(() => { if (G === g && !G.over) GS.say(`Placed. ${G.score - before} points, score ${G.score}. Pieces left: ${G.tray.map((p, i) => p ? i + 1 : 0).filter(Boolean).join(', ')}`); }, 450);
  } else if (k === 'escape') { cur = null; wake(); }
});

// ---------- A move ----------
const snap = () => BP.copy(G);
function place(from, r, c, pos) {
  const p = BP.at(G, from); if (G.over || !p) return false;
  if (G.fall) r = BP.landing(G, p.id, c);
  if (r < 0 || !BP.canPut(G, p.id, r, c)) { GS.sfx('error'); return false; }
  if (!demo) { past.push(snap()); if (past.length > 60) past.shift(); }
  const b4 = { c: G.c.slice(), k: G.k.slice(), ice: G.ice.slice(), lock: G.lock.slice(), t: G.t.slice() };
  if (!pos) { const b = geo.slots.find(b => (b.from === 'keep' ? 9 : b.from) === from); pos = { x: b.x, y: b.y }; }
  const e = BP.put(G, from, r, c); tool = null; fitMemo.clear(); if (extraDraw === hand) extraDraw = null;
  show(e, b4, pos, demo ? 420 : slowMove); inFx = now() + 90 + (G.fall ? e.steps.length * 460 : e.lines ? 380 + e.lines * 90 : 0);
  if (demo) { hud(); return e; }
  if (e.dealt) lastDeal = snap();
  if (G.help) if (e.lines >= 3 || e.clean || (e.lines && G.combo % 5 === 0)) earn();
  hooks.put.forEach(f => f(e)); after(e); return e;
}
function after(e) {
  if (G.mode === 'classic') GS.best('blockpop', G.score);   // (a record, a goal or a trophy counts right away, even if you never finish this game)
  if (!G.over && BP.stuck(G)) noRoom(); else { $('bar').hidden = true; if (!G.over && G.canKeep && !G.keep && !G.tray.some(p => p && BP.somewhere(G, p.id))) tip('Drag the last piece to Keep, then three new ones come', 9000); }
  hud(e); buttons(); save(); if (G.over) { const g = G, why = G.over; setTimeout(() => { if (G === g) finish(why); }, Math.max(350, inFx - now() + 250)); }
}
function doKeep(from) {
  const b = snap(), e = BP.keep(G, from); if (!e) return GS.sfx('error');
  past.push(b); fitMemo.clear(); GS.tone(420, .07, 'triangle', .12, 0, 620); if (e.dealt) { fx.deal = now() + 60; lastDeal = snap(); } G.uses = (G.uses || 0) + 1;
  GS.say(`Kept for later.${G.tray[from] ? ' The other piece is back in your row.' : ''}`); after(e); wake();
}

// ---------- Helpers: everybody starts with the same, big moves bring more ----------
const HELP = { undo: ['↶', 'Undo'], turn: ['🔄', 'Turn'], hammer: ['🔨', 'Break'], swap: ['🔀', 'New three'], hint: ['💡', 'Hint'], again: ['↻', 'From the start'] };
const START = { undo: 1, turn: 1, hammer: 1, swap: 1 };   // ✏️ EDIT: helpers at the start of a game (-1 = as many as you like)
function earn() { const own = Object.keys(G.help).filter(k => G.help[k] >= 0 && G.help[k] < 5).sort((a, b) => G.help[a] - G.help[b])[0]; if (!own) return; G.help[own]++; word(`+1 ${HELP[own][1]}`, geo.bw * .5, geo.bw * .86, 21, '#ffe28a', 700, 1300); GS.tone(1175, .09, 'sine', .08, .5); }
const spend = id => { if (G.help[id] > 0) G.help[id]--; G.uses = (G.uses || 0) + 1; fitMemo.clear(); };
function useHelper(id) {
  if (locked() || !G.help) return; if (!G.help[id]) { GS.sfx('error'); return tip('None left. Big moves and combos of 5 bring more'); }
  if (id === 'undo') { if (!past.length) return tip('Nothing to take back yet'); const h = { ...G.help }, uses = (G.uses || 0) + 1, sec = G.sec; G = past.pop(); G.help = h; G.uses = uses; if (sec != null) G.sec = sec; spend('undo'); cur = tool = null; calmFx(); ground(); GS.tone(500, .12, 'triangle', .1, 0, 300); $('bar').hidden = true; after({}); }
  else if (id === 'swap') { past.push(snap()); spend('swap'); cur = tool = null; BP.deal(G); lastDeal = snap(); fx.deal = now(); GS.sfx('level'); $('bar').hidden = true; after({}); }
  else if (id === 'hint') hint(); else if (id === 'again') restartLevel();
  else { tool = tool === id ? null : id; cur = null; tip(tool ? id === 'hammer' ? 'Tap the block you want to break' : 'Tap the piece you want to turn' : ''); GS.sfx('click'); }
  stage.focus({ preventScroll: true }); buttons(); wake();
}
function turnPiece(from) {
  const p = BP.at(G, from); if (!p || !(G.fall || G.help.turn || G.turned === p.key)) return GS.sfx('error');
  const s = SH[p.id]; if (p.g) { const [y, x] = s.cells[p.g[0]]; p.g[0] = SH[s.turn].cells.findIndex(q => q[0] === x && q[1] === s.h - 1 - y); }
  if (!G.fall && !(p.key && G.turned === p.key)) { p.key = G.turned = Math.random(); spend('turn'); }
  p.id = s.turn; tool = G.fall ? null : 'turn'; fitMemo.clear(); G.uses = (G.uses || 0) + 1; GS.tone(480, .05, 'triangle', .1, 0, 720); if (cur && cur.from === from) { cur.c = Math.min(cur.c, N - SH[p.id].w); cur.r = Math.min(cur.r, N - SH[p.id].h); check(); }
  GS.say(`Turned: ${SH[p.id].h} high and ${SH[p.id].w} wide`); if (!G.fall) tip('Tap again to turn it more, or drag it'); $('bar').hidden = true; if (BP.stuck(G)) noRoom(); hud(); buttons(); save(); wake();
}
function smash(i) {
  if (!G.c[i]) return tip('There is no block. Tap a block'); past.push(snap());
  const k = G.k[i], c = G.c[i]; if (G.lock[i]) G.lock[i] = 0; else if (G.ice[i]) G.ice[i] = 0; else { fx.old[i] = { c, k, ice: 0, lock: 0, n: G.t[i], at: now(), d: 260, gone: true }; if (k >= 1 && k <= 4 && G.need && G.need['abcd'[k - 1]] > 0) G.need['abcd'[k - 1]]--; G.c[i] = G.k[i] = G.t[i] = 0; if (k === 5 && !G.k.includes(5)) G.lock.fill(0); }
  if (G.need && 'ice' in G.need) G.need.ice = G.ice.filter(Boolean).length; if (G.need && 'bombs' in G.need) G.need.bombs = G.k.filter(x => x === 6).length; if (G.need && Object.values(G.need).every(v => v <= 0)) G.over = 'won';
  burst(X(i) + geo.cell / 2, Y(i) + geo.cell / 2, '#ffe28a', 8); GS.sfx('hit'); spend('hammer'); tool = null; $('bar').hidden = true; after({}); wake();
}
function buttons() {
  const box = $('helpers'), list = G.help ? Object.keys(G.help) : []; box.hidden = !list.length;
  if (box.dataset.list !== list.join()) { box.dataset.list = list.join(); box.textContent = ''; for (const id of list) { const b = document.createElement('button'); b.className = 'btn hk'; b.dataset.h = id; b.innerHTML = `${HELP[id][0]}<small>${HELP[id][1]}</small><i></i>`; b.onclick = () => useHelper(id); box.append(b); } }
  const bad = !$('bar').hidden; for (const b of box.children) { const id = b.dataset.h, n = G.help[id]; b.querySelector('i').textContent = n < 0 ? '' : n; b.disabled = !n || (id === 'undo' && !past.length); b.classList.toggle('on', tool === id); b.classList.toggle('call', bad && !b.disabled && !GS.calm()); b.setAttribute('aria-label', `${HELP[id][1]}${n < 0 ? '' : ', ' + n + ' left'}`); }
}
function noRoom() {   // nothing fits: a helper may still save you
  const can = G.help && Object.entries(G.help).some(([k, n]) => n && (k !== 'undo' || past.length) && !['hint', 'again'].includes(k));
  if (!can) { G.over = 'stuck'; return; }
  const b = $('bar'); if (b.hidden) { b.hidden = false; b.innerHTML = '<span>Nothing fits now. Use a helper, or stop here.</span><button class="btn">Stop</button>'; b.lastChild.onclick = () => { b.hidden = true; G.over = 'stuck'; after({}); }; GS.sfx('error'); GS.say('Nothing fits. Use a helper or press Stop.'); layout(); }
}

// ---------- Above the board ----------
function tip(text, ms = 3800) { clearTimeout(tipTimer); tipText = text; hud(); if (text) tipTimer = setTimeout(() => { tipText = ''; hud(); }, ms); }
const chip = (name, id, v) => `<div class="chip"><small>${name}</small><b id="${id}">${v}</b></div>`;
let shown = 0, shownFor = null;
function hud(e) {
  const h = $('hud'), kind = G.need ? 'goals' : G.mode; if (h.dataset.kind !== kind) { h.dataset.kind = kind; h.innerHTML = (HUDS[kind] || HUDS.classic)(); }
  const m = h.querySelector('.mid'); if (m) {
    const hot = G.combo > 1 && !tipText, key = tipText || (hot ? 'c' + G.combo + '.' + G.left : restText());
    if (m.dataset.key !== key) { const up = hot && m.dataset.key !== undefined && !m.dataset.key.startsWith('c' + G.combo + '.'); m.dataset.key = key; m.className = 'mid' + (hot ? ' hot' : ''); m.textContent = '';
      if (hot) { m.innerHTML = `<b>Combo ×${G.combo}</b><span class="pips" role="img" aria-label="${G.left} more pieces to keep it going">${[1, 2, 3].map(n => `<i class="${n <= G.left ? 'on' : ''}"></i>`).join('')}</span>`; if (up) { void m.offsetWidth; m.classList.add('pop'); } } else m.textContent = tipText || restText(); }
  }
  if ($('score')) { if (shownFor !== G.mode || G.score < shown) shown = G.score; shownFor = G.mode; roll(); }
  if ($('best')) $('best').textContent = bestNow().toLocaleString('en'); if (MODES[G.mode] && MODES[G.mode].hud) MODES[G.mode].hud(e);
}
function roll() { const el = $('score'); if (!el) return; if (shown < G.score) { shown += Math.max(1, Math.ceil((G.score - shown) / 7)); setTimeout(roll, 28); } el.textContent = Math.min(shown, G.score).toLocaleString('en'); }
const HUDS = { classic: () => chip('Score', 'score', 0) + '<div class="mid"></div>' + chip('Best', 'best', 0) };
const bestNow = () => G.mode === 'classic' ? Math.max(G.score, GS.best('blockpop') || 0) : MODES[G.mode].best ? MODES[G.mode].best() : 0;
function restText() { if (G.mode !== 'classic') return MODES[G.mode].rest ? MODES[G.mode].rest() : ''; return !G.n && !was ? 'Fill a row or a column' : was > G.score ? `${(was - G.score).toLocaleString('en')} to your best` : was ? '🏆 New best!' : G.n < 12 ? 'Rows and columns pop when they are full' : 'Big pieces need room'; }

// ---------- The normal game ----------
const MODES = { classic: { end: overCard } };
function fresh(mode, o = {}) { cur = drag = tool = extraDraw = null; past = []; G = BP.start({ mode, ...o }); G.help = o.help || { ...START }; G.uses = 0; lastDeal = snap(); $('overlay').classList.remove('show'); $('bar').hidden = true; fitMemo.clear(); calmFx(); fx.deal = now(); }
function newGame() {
  was = GS.best('blockpop') || 0; const first = !was && !GS.store.get('blockpop-state', null);
  fresh('classic'); GS.played('blockpop');
  if (first) {   // the very first game starts with a gift: one drag, two full rows
    for (const r of [6, 7]) for (let c = 0; c < N; c++) if (c < 3 || c > 4) G.c[r * N + c] = 1 + (c * 3 + r) % 8; G.tray = [{ id: 9, c: 3 }, { id: 3, c: 6 }, { id: 13, c: 8 }]; lastDeal = snap(); extraDraw = hand;
  }
  layout(); hud(); buttons(); layout(); save(); if (first) tip('Drag the square into the gap', 9000);
}
function hand(g, t) {   // shows a new player what to do
  if (G.n || drag || cur || !G.tray[0]) return false; const b = geo.slots[0], z = (t % 2300) / 2300, e = ease(clamp((z - .12) / .5, 0, 1)), x0 = b.x + b.w / 2, y0 = b.y + b.h / 2, x1 = geo.pad + 4 * geo.cell, y1 = geo.pad + 7 * geo.cell, x = x0 + (x1 - x0) * e, y = y0 + (y1 - y0) * e;
  g.globalAlpha = z > .86 ? (1 - z) / .14 : 1; if (z > .1) pieceAt(g, G.tray[0], x - geo.cell, y - geo.cell, geo.cell, .7); g.globalAlpha *= .95; g.beginPath(); g.arc(x, y + geo.cell * .5, geo.cell * .34, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#48a3ff'; g.stroke(); g.globalAlpha = 1; return !GS.calm();
}
const isPiece = p => p && Array.isArray(p.shape) && p.shape.length < 10 && p.shape.every(q => Array.isArray(q) && Number.isInteger(q[0]) && Number.isInteger(q[1])) && BP.idOf(p.shape) >= 0;
const pieceOut = p => p && { shape: SH[p.id].cells, color: COLORS[p.c - 1] }, pieceIn = p => isPiece(p) ? { id: BP.idOf(p.shape), c: Math.max(1, COLORS.indexOf(p.color) + 1) } : null;
function save() {
  if (!G || demo) return; if (G.mode !== 'classic') return saveOther();
  GS.store.set('blockpop-state', { board: G.c.map(c => c ? COLORS[c - 1] : null), tray: G.tray.map(pieceOut), keep: pieceOut(G.keep), score: G.score, combo: G.combo, over: !!G.over, was, left: G.left, n: G.n, deals: G.deals, lines: G.lines, top: G.top, big: G.big, clean: G.clean, help: G.help, back: G.back || 0, seed: G.seed });
}
function loadClassic() {   // also reads games saved by older versions
  const s = GS.store.get('blockpop-state', null), num = (v, d = 0) => Number.isFinite(v) && v >= 0 ? Math.floor(v) : d;
  if (!s || typeof s !== 'object' || !Array.isArray(s.board) || s.board.length !== 64 || s.over || !Array.isArray(s.tray)) return newGame();
  was = num(s.was, GS.best('blockpop') || 0); fresh('classic', { noDeal: true });
  G.c = s.board.map(x => typeof x === 'string' ? Math.max(0, COLORS.indexOf(x)) + 1 : 0); G.tray = [0, 1, 2].map(i => pieceIn(s.tray[i])); G.keep = pieceIn(s.keep);
  for (const k of ['score', 'combo', 'n', 'deals', 'lines', 'top', 'big', 'clean', 'back']) G[k] = num(s[k]); G.left = num(s.left, G.combo ? 3 : 0); if (!('n' in s)) G.deals = Math.min(20, Math.floor(G.score / 60)); if (Number.isFinite(s.seed)) G.seed = s.seed | 0;
  for (const k in START) G.help[k] = Math.min(9, num(s.help && s.help[k], START[k]));
  if (G.tray.every(p => !p)) BP.deal(G); lastDeal = snap(); calmFx(); fx.deal = 0; hud(); buttons(); layout(); after({});
}
function finish(why) { cur = drag = tool = null; (MODES[G.mode].end || overCard)(why); hooks.end.forEach(f => f(why)); }
function card(html, on = {}) { $('card').innerHTML = html; for (const id in on) if ($(id)) $(id).onclick = on[id]; $('overlay').classList.add('show'); }
const hide = () => $('overlay').classList.remove('show');
function overCard() {
  const isNew = was > 0 && G.score > was, best = GS.best('blockpop', G.score).best, way = lastDeal && lastDeal.tray.some(Boolean) && BPAI.plan(lastDeal).all;
  GS.sfx('lose'); if (isNew) GS.confetti();
  card(`<h2>No more room!</h2><div class="big">${G.score}</div>${isNew ? '<div class="new-best">🏆 New best!</div>' : ''}<p class="line">${isNew ? '' : `Best: ${best.toLocaleString('en')} · `}${G.lines} ${G.lines === 1 ? 'line' : 'lines'} · best combo ×${G.top}</p>
    <div class="row"><button class="btn primary" id="again">Play again</button></div><div class="row more">${way ? '<button class="btn" id="how">👀 How could that have fit?</button>' : ''}${way && !G.back ? '<button class="btn" id="back">↶ Go back one row of pieces</button>' : ''}<button class="btn" id="look">Look at the board</button></div>`,
  { again: newGame, look: hide, how: () => replay(overCard), back: goBack });
  hud(); save();
}
function goBack() { const s = lastDeal; past = []; G = BP.copy(s); G.back = 1; G.over = null; lastDeal = snap(); hide(); calmFx(); fitMemo.clear(); fx.deal = now(); tip('Second try, once per game'); after({}); layout(); }
// "How could that have fit?": the computer plays the last three pieces for you
function replay(then) {
  const real = G, w = now, path = BPAI.plan(lastDeal, 40).path; hide(); demo = { real }; G = BP.copy(lastDeal); G.over = null; calmFx(); ground(); tip('All of them could have fit. Watch!', 9000); wake(); void w;
  const next = i => { if (!demo) return; if (i >= path.length || G.over) return setTimeout(() => { demo = null; G = real; calmFx(); fitMemo.clear(); ground(); tip(''); wake(); then(); }, 1300); const m = path[i]; G.mode === 'classic' && (G.score = real.score); place(m.from, m.r, m.c); G.over = null; setTimeout(next, 1250, i + 1); };
  setTimeout(next, 800, 0);
}
GS.shareText = () => G && G.over && !demo ? MODES[G.mode].share ? MODES[G.mode].share() : `🧩 I scored ${G.score.toLocaleString('en')} in Block Pop. Can you beat it?` : null;
$('restart').onclick = () => { if (G.mode !== 'classic') return restartLevel(); if (G.over || !G.score) return newGame(); card('<h2>Start again?</h2><p>This game ends here.</p><div class="row"><button class="btn primary" id="yes">New game</button><button class="btn" id="no">Keep playing</button></div>', { yes: newGame, no: hide }); };
addEventListener('keydown', e => { if (e.key === 'Escape' && $('no') && $('overlay').classList.contains('show')) hide(); });
let sizeTimer = 0; const resized = () => { if (drag) { drag.spot = null; drag.keep = false; drag.far = 99; letGo(); } clearTimeout(sizeTimer); sizeTimer = setTimeout(() => G && layout(), 30); };
addEventListener('resize', resized); new MutationObserver(() => G && layout()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class', 'style'] }); if (document.fonts) document.fonts.ready.then(() => G && layout());
// (these names are used by the site's own tests)
for (const [k, d] of Object.entries({ score: { get: () => G.score, set: v => { G.score = v; } }, tray: { get: () => G.tray }, hold: { get: () => cur } })) Object.defineProperty(window, k, { configurable: true, ...d });
const gameOver = () => { G.over = 'stuck'; finish('stuck'); };
