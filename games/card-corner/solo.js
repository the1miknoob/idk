'use strict';
// Card Corner: playing a solitaire. Where the cards lie, tapping, dragging, keyboard, undo, hints, the clock.
const Solo = (() => {
  const { GAMES } = Rules, F = Felt, el = F.el;
  const S = { on: false, s: null, list: [], undone: [], t: 0, info: {} };       // info: { day, rival } comes from game.js
  let spot = [], where = [], slots = [], fans = [], colEnd = 0, side = false, busy = false, over = false, drag = null, at = null, carry = null, glow = null, badge = null, autoKey = null;
  const G = () => GAMES[S.s.g], last = p => p[p.length - 1];

  // ---- where everything lies -------------------------------------------------------------
  function plan() {
    const s = S.s, g = s.g, C = G(), { W, H } = F.room(), left = F.look.left, big = F.look.big, tri = g === 'tripeaks', pad = Math.max(5, Math.min(16, W * .013));
    side = W > H * 1.45;
    const n = C.spots ? (tri ? 10 : 7) : C.cols, more = side ? (C.onWaste || C.pairs || g === 'yukon' ? 1 : 2) : 0, cols = n + more, lap = tri && !side ? 1.5 : 1;   // lap: TriPeaks cards overlap a little on phones
    const rows = tri ? (side ? 2.75 : 4.2) : C.pairs ? (side ? 3.9 : 5.1) : g === 'golf' ? (side ? 3 : 4.2) : side ? (g === 'spider' ? 3.9 : 4.22) : 4.3;
    const cw = Math.floor(Math.min((W - 2 * pad) / (cols + (cols - 1) * (W < 500 ? .07 : .1)) * lap / (tri && !side ? 1.02 : 1), (H - 2 * pad) / rows / 1.4, big ? 150 : 122) * 2) / 2, ch = Math.round(cw * 1.4);
    const step = Math.min((W - 2 * pad - cw) / (cols - 1), cw * (side ? 1.2 : 1.16)), x0 = (W - step * (cols - 1) - cw) / 2, X = c => x0 + c * step, gap = Math.max(4, step - cw);
    F.plain = !!C.spots; F.numbers = (C.onWaste || C.pairs) && lap === 1; F.size(cw, ch);
    const colAt = side ? (more === 2 ? 1 : left ? 1 : 0) : 0, low = H - pad - ch, stackGap = Math.min(ch * .1 + 4, (H - 2 * pad - 4 * ch) / 3), Y = k => pad + k * (ch + stackGap);
    const nearX = left ? X(0) : X(cols - 1), farX = left ? X(cols - 1) : X(0), top = side ? pad : pad + ch + Math.max(8, ch * .13), P = spot = [];
    if (C.spots) {
      const count = tri ? 4 : 7, space = (side ? H : low - gap * 2) - 2 * pad, pitch = Math.min(ch * .8, (space - ch) / (count - 1)), y0 = pad + Math.max(0, (space - ch - pitch * (count - 1)) / (side ? 2 : 2.4)), foot = side ? 0 : Math.min(low, y0 + pitch * (count - 1) + ch * 1.55);
      for (let i = 0; i < 28; i++) {
        if (tri) { const r = i < 3 ? 0 : i < 9 ? 1 : i < 18 ? 2 : 3, k = i - [0, 3, 9, 18][r]; P[i] = [X(colAt + (r === 0 ? k * 3 + 1.5 : r === 1 ? (k >> 1) * 3 + (k & 1) + 1 : r === 2 ? k + .5 : k)), y0 + r * pitch]; }
        else { let r = 0, k = i; while (k > r) k -= ++r; P[i] = [X(colAt + 3 - r / 2 + k), y0 + r * pitch]; }
      }
      const mid = W / 2 - cw / 2, w = cw * .62;
      if (side) { P[C.waste] = [nearX, H / 2 - ch * 1.06]; P[C.stock] = [nearX, H / 2 + ch * .06]; if (C.pairs) P[C.done] = [X(left ? cols - 1 : 0), pad]; }
      else { P[C.waste] = [mid + (left ? w : -w), foot]; P[C.stock] = [mid + (left ? -w : w), foot]; if (C.pairs) P[C.done] = [left ? X(6) : X(0), foot]; }
    } else {
      for (let c = 0; c < C.cols; c++) P[c] = [X(colAt + c), top];
      if (g === 'golf') { const w = cw * .62, mid = W / 2 - cw / 2; for (let c = 0; c < 7; c++) P[c][1] = pad; if (side) { P[8] = [nearX, H / 2 - ch * 1.06]; P[7] = [nearX, H / 2 + ch * .06]; } else { P[8] = [mid + (left ? w : -w), low]; P[7] = [mid + (left ? -w : w), low]; } }
      if (g === 'klondike') { for (let k = 0; k < 4; k++) P[7 + k] = side ? [farX, Y(k)] : [X(left ? 3 + k : k), pad]; P[11] = side ? [nearX, Y(0)] : [X(left ? 0 : 6), pad]; P[12] = side ? [nearX, Y(1)] : [X(left ? 1 : 5), pad]; }
      if (g === 'yukon') for (let k = 0; k < 4; k++) P[7 + k] = side ? [nearX, Y(k)] : [X(left ? k : 3 + k), pad];
      if (g === 'freecell') for (let k = 0; k < 4; k++) { P[8 + k] = side ? [nearX, Y(k)] : [X(left ? k : 4 + k), pad]; P[12 + k] = side ? [farX, Y(k)] : [X(left ? 4 + k : k), pad]; }
      if (g === 'spider') { P[10] = [nearX, pad]; for (let k = 0; k < 8; k++) P[11 + k] = side ? [farX, pad + k * Math.min(ch * .36, (H - 2 * pad - ch) / 7)] : [farX + (left ? -1 : 1) * k * cw * .5, pad]; }
    }
    colEnd = g === 'golf' && !side ? low - gap * 2 : H - pad;
    F.lineAt(side ? 10 : g === 'golf' ? H - low + 14 : g === 'pyramid' ? H - 60 : 10);   // the tip must not cover the open card
  }
  function fan(c) {   // how far the cards of a column lie apart: long columns move closer together
    const s = S.s, q = s.p[c], dn = s.d[c], open = Math.max(0, q.length - dn - 1), avail = colEnd - spot[c][1] - F.ch; let fo = Math.max(F.ch * (F.look.big ? .43 : F.how === 'classic' ? .3 : .36), Math.min(F.ch * .56, avail * .085)), fd = Math.max(F.ch * .15, Math.min(F.ch * .24, avail * .034));
    if (dn * fd + open * fo > avail) { fd = Math.max(3.5, Math.min(fd, avail * .22 / Math.max(1, dn))); if (open) fo = Math.min(fo, (avail - dn * fd) / open); }
    return [fd, fo];
  }
  function pos(a, i) {
    const s = S.s, C = G(), [x, y] = spot[a], m = s.p[a].length, { cw, ch } = F;
    if (a < C.cols) { const [fd, fo] = fans[a], dn = s.d[a]; return [x, y + Math.min(i, dn) * fd + Math.max(0, i - dn) * fo]; }
    if (a === C.waste && s.g === 'klondike' && s.v === 3) { const n = Math.min(3, m), k = Math.max(0, i - m + n); return side ? [x, y + k * ch * .37] : [F.look.left ? x + k * cw * .46 : x - (n - 1 - k) * cw * .46, y]; }
    if (a === C.stock) return s.g === 'spider' ? side ? [x, y + (i / 10 | 0) * ch * .11] : [x + (F.look.left ? 1 : -1) * (i / 10 | 0) * cw * .13, y] : [x, y - Math.min(4, i >> 3) * 1.5];
    return [x, y];
  }
  const tops = (a, i, m) => { const g = S.s.g; return a < G().cols || a < G().spots ? true : a === G().stock ? (g === 'spider' ? i % 10 === 9 : i > m - 3) : i > m - (g === 'klondike' && S.s.v === 3 && a === 12 ? 5 : 3); };
  const colName = a => { const C = G(); return a < C.spots ? 'on the table' : a < C.cols ? 'column ' + (a + 1) : a === C.waste ? 'open pile' : a >= C.done ? 'finished cards' : a >= C.found && a < C.found + 4 ? Rules.SUIT[a - C.found] + ' pile' : 'free place ' + (a - C.cells + 1); };
  function label(a, i) {
    const s = S.s, q = s.p[a], C = G(); if (a === C.stock) return q.length ? `New cards, ${q.length} left` : 'New cards, empty';
    if (!q.length) return colName(a) + ', empty'; if (Rules.hidden(s, a, i)) return 'Face-down card';
    return Rules.nameOf(s.f[q[i]]) + ', ' + colName(a) + (a < C.cols && i ? i === s.d[a] ? `, on ${i} face-down card${i > 1 ? 's' : ''}` : ', on ' + Rules.nameOf(s.f[q[i - 1]]) : '');
  }
  function layout(delay) {
    const s = S.s, C = G(); where = [];
    for (let c = 0; c < C.cols; c++) fans[c] = fan(c);
    s.p.forEach((q, a) => q.forEach((id, i) => {
      where[id] = { a, i }; const [x, y] = pos(a, i), hid = Rules.hidden(s, a, i), e = F.els[id], seen = tops(a, i, q.length);
      F.put(id, x, y, a < C.spots ? a + 1 : i + 1, { down: hid, deep: !seen, delay: delay ? delay(id, a, i) : 0 });
      const t = seen && (!hid || (a === C.stock && i === q.length - 1)) ? label(a, i) : ''; if (e.told !== t) { e.told = t; if (t) { e.setAttribute('aria-label', t); e.removeAttribute('aria-hidden'); } else { e.removeAttribute('aria-label'); e.setAttribute('aria-hidden', 'true'); } }
    }));
    slots.forEach((e, a) => { if (!e) return; e.style.transform = `translate(${spot[a][0]}px,${spot[a][1]}px)`; const none = !s.p[a].length; e.setAttribute('aria-hidden', String(!none)); e.setAttribute('aria-label', none ? label(a, -1) : colName(a)); if (a === C.stock) e.textContent = C.again && s.pass < C.again ? '↻' : '✕'; });
    if (C.stock !== undefined) { const k = s.p[C.stock].length; badge.hidden = !k; badge.textContent = s.g === 'spider' ? k / 10 + '×' : k; badge.style.transform = `translate(${(k ? pos(C.stock, k - 1)[0] : spot[C.stock][0]) + F.cw / 2}px,${(k ? pos(C.stock, k - 1)[1] : spot[C.stock][1]) + F.ch - 22}px) translateX(-50%)`; }
    F.settle(delay ? 1300 : 230);
  }
  function makeSlots() {
    const C = G(); slots = [];
    for (let a = 0; a < C.piles; a++) {
      if (a < C.spots || (a > C.done && a >= C.done + 8)) continue; const e = document.createElement('div'); e.className = 'slot'; e.pile = a; e.tabIndex = -1; e.setAttribute('role', 'button');
      if (C.found && a >= C.found && a < C.found + 4) e.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">${Art.suit(a - C.found, 50, 50, 88, 'currentColor')}</svg>`; else if (a < C.cols && C.empty === 'king') e.textContent = 'K';
      slots[a] = e; el.prepend(e);
    }
    badge = document.createElement('div'); badge.className = 'count'; badge.setAttribute('aria-hidden', 'true'); badge.hidden = true; el.append(badge);
    autoKey = document.createElement('button'); autoKey.className = 'btn gold auto'; autoKey.textContent = '⏩ Finish'; autoKey.hidden = true; autoKey.onclick = finish; el.append(autoKey);
  }

  // ---- moves --------------------------------------------------------------------------------
  function play(m, quiet) {
    const s = S.s, C = G(); if (!Rules.can(s, ...m)) return false;
    const [a, b] = m, id = last(s.p[a]), done = s.g === 'spider' ? s.p.slice(11).filter(q => q.length).length : 0;
    Rules.go(s, ...m); S.list.push(m); S.undone = []; unglow(); carry = null;
    const deals = a === C.stock && s.g === 'spider'; layout(deals ? (x, p, i) => p < 10 && i === s.p[p].length - 1 ? p * 45 : 0 : null);
    if (!quiet) { if (b >= C.found && b < C.found + 4 && C.found) F.snd.up(Rules.RANK.indexOf(Rules.RANK[s.f[id] % 13])); else if (a === C.stock || b === C.stock) F.snd.draw(); else if (C.onWaste) F.snd.up(Math.min(12, streak())); else F.snd.place(); }
    if (s.g === 'spider' && s.p.slice(11).filter(q => q.length).length > done) { GS.sfx('clear'); GS.say('A whole suit is done'); }
    if (at && !quiet) focusAt(b === C.stock ? C.stock : a === C.stock ? C.stock : b);
    after(); return true;
  }
  const streak = () => { let k = 0; for (let i = S.list.length - 1; i >= 0 && S.list[i][0] !== G().stock; i--) k++; return k - 1; };   // Golf and TriPeaks: cards in a row
  function after() {
    const s = S.s, C = G(); S.onchange(); if (Rules.won(s)) return win();
    const f = Rules.finish(s); autoKey.hidden = !f || busy;
    if (busy || f) return;
    if (F.look.up && C.found) { const b = safeUp(); if (b) { setTimeout(() => { if (S.on && !busy && !drag && S.s === s && Rules.can(s, ...b)) play(b); }, 170); return; } }
    if (!Rules.moves(s).length) { F.line('No more moves. Go back a few steps with Undo, or try a new deal.', 6000); S.onstuck(); }
  }
  function safeUp() { const s = S.s, C = G(); for (let a = 0; a < C.piles; a++) { if (a === C.stock || (a >= C.found && a < C.found + 4) || !s.p[a].length) continue; const c = last(s.p[a]), b = C.found + (s.f[c] / 13 | 0); if (Rules.can(s, a, b, 1) && Rules.safe(s, c)) return [a, b, 1]; } return null; }
  function win() { over = true; S.won = true; autoKey.hidden = true; S.onwin(); }
  function draw() {
    const s = S.s, C = G(); if (C.stock === undefined) return;
    if (s.g === 'spider') { if (Rules.can(s, 10, 0, 10)) return play([10, 0, 10]); F.snd.no(); return F.line(s.p[10].length ? 'Put a card in every empty column first, then you get new cards.' : 'No new cards left.'); }
    const m = s.p[C.stock].length ? [C.stock, C.waste, Rules.drawN(s)] : [C.waste, C.stock, 0]; if (Rules.can(s, ...m)) return play(m);
    F.snd.no(); F.line(C.again && s.p[C.waste].length ? 'That was the third time through all cards.' : 'No new cards left.');
  }
  function tap(a, i) {
    if (busy || over) return; const s = S.s; if (a === G().stock) return draw(); if (i < 0) return;
    const m = Rules.best(s, a, i); if (m) return play(m);
    if (a >= G().done) return; F.no(s.p[a][i]); F.snd.no(); F.line(Rules.why(s, a, i));
  }
  function undo(n = 1) {
    if (busy || !S.list.length) return; if (over && S.won) return;
    while (n-- && S.list.length) S.undone.push(S.list.pop());
    S.s = Rules.replay(S.s.g, S.s.v, S.s.no, S.list); fresh(); F.snd.draw();
  }
  function redo() { if (busy || !S.undone.length) return; const m = S.undone.pop(), rest = S.undone; play(m); S.undone = rest; S.onchange(); }
  function fresh() { unglow(); carry = null; over = false; layout(); const f = Rules.finish(S.s); autoKey.hidden = !f; S.onchange(); if (at) focusAt(at.a, at.i); }
  function finish() {   // plays everything that's left by itself
    const f = Rules.finish(S.s); if (!f || busy) return; busy = true; autoKey.hidden = true; let k = 0;
    const go = () => { if (!S.on || k >= f.length) { busy = false; return; } const m = f[k++]; if (k === f.length) busy = false; const up = m[1] >= G().found && m[1] < G().found + 4; play(m, !up); if (busy) setTimeout(go, GS.calm() ? 25 : up ? 75 : 30); }; go();
  }
  // shows a move: the cards light up, a second press makes the move
  function show(m, text) {
    unglow(); const s = S.s, C = G(), [a, b, n] = m, ids = a === C.stock ? [last(s.p[a])] : b === C.stock ? [] : s.p[a].slice(s.p[a].length - n), to = b === C.stock || a === C.stock || b === C.done ? null : s.p[b].length ? F.els[last(s.p[b])] : slots[b];
    glow = { m, els: [...ids.map(x => F.els[x]), to, b === C.stock ? slots[b] : null].filter(Boolean) }; glow.els.forEach(e => e.classList.add(e.pile === undefined ? 'glow' : 'aim'));
    F.line(text || (a === C.stock ? (s.g === 'spider' ? 'Deal ten new cards.' : 'Take new cards.') : b === C.stock ? 'Turn the pile over and go through it again.' : b === C.done && C.pairs ? 'The king is worth 13, so it goes alone.' : `${cap(Rules.nameOf(s.f[ids[0]]))} goes ${C.pairs ? 'with' : 'to'} ${s.p[b].length ? 'the ' + Rules.nameOf(s.f[last(s.p[b])]) : b < C.cols ? 'the empty column' : b >= C.cells ? 'a free place' : 'its pile'}.`), 4200);
    glow.timer = setTimeout(unglow, 5200);
  }
  const cap = t => t[0].toUpperCase() + t.slice(1);
  function unglow() { if (!glow) return; clearTimeout(glow.timer); glow.els.forEach(e => e.classList.remove('glow', 'aim')); glow = null; }

  // ---- fingers and mouse -------------------------------------------------------------------
  const hitOf = t => { const c = t.closest && t.closest('.pc'), e = t.closest && t.closest('.slot'); return c ? { ...where[c.card], id: c.card } : e ? { a: e.pile, i: -1 } : null; };
  // what lies under the finger: counts where cards belong, not where they are flying right now, so fast tapping always works
  function hitAt(x, y) {
    const s = S.s, C = G(), { cw, ch } = F; let hit = null, most = 0; const near = (px, py) => Math.max(px - x, x - px - cw, py - y, y - py - ch, 0);
    s.p.forEach((q, a) => { const n = Math.max(1, q.length); for (let i = n - 1; i >= 0 && i > (a < C.cols ? -1 : n - 6); i--) { if (!q.length && !slots[a]) break; const [px, py] = q.length ? pos(a, i) : spot[a], d = near(px, py), z = d ? -d : 1 + (a < C.spots ? a : i); if (d < 9 && (!hit || z > most)) { hit = q.length ? { a, i, id: q[i] } : { a, i: -1 }; most = z; } if (!d) break; } });
    return hit;
  }
  function rectOf(b) { const q = S.s.p[b], [x, y] = q.length ? pos(b, q.length - 1) : spot[b]; return { x, y, top: spot[b][1] }; }
  function aim(dx, dy) {   // the best legal place under the cards in your hand
    const [x0, y0] = drag.from, x = x0 + dx, y = y0 + dy, { cw, ch } = F; let top = null, most = 0;
    for (const t of drag.to) { const w = cw * 1.25 - Math.abs(t.x - x), h = Math.min(y + ch, t.y + ch) - Math.max(y, t.top) + ch * .25; if (w > 0 && h > 0 && w * h > most) { most = w * h; top = t; } }
    return top;
  }
  el.addEventListener('pointerdown', e => {
    if (!S.on || drag || e.button > 0 || busy || over || e.target.closest('.auto')) return; const box = el.getBoundingClientRect(), h = hitAt(e.clientX - box.left, e.clientY - box.top); if (!h) return;
    e.preventDefault(); at = null; const s = S.s, n = h.i < 0 ? 0 : Rules.take(s, h.a, h.i);
    drag = { ...h, n, pid: e.pointerId, x: e.clientX, y: e.clientY, ids: n ? s.p[h.a].slice(h.i) : [], live: false }; try { el.setPointerCapture(e.pointerId); } catch (_) {}
  });
  el.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.pid || !drag.n) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.live) {
      if (Math.hypot(dx, dy) < (e.pointerType === 'mouse' ? 4 : 7)) return; const s = S.s, C = G(); drag.live = true; unglow(); carry = null; drag.from = pos(drag.a, drag.i);
      drag.to = []; for (let b = 0; b < C.piles; b++) if (b !== C.stock && Rules.can(s, drag.a, b, drag.n)) drag.to.push({ b, ...rectOf(b) });
      drag.ids.forEach((id, k) => { const c = F.els[id]; c.classList.add('held'); c.style.zIndex = 3000 + k; c.off = true; });
    }
    drag.ids.forEach(id => { const c = F.els[id]; c.style.transform = `translate3d(${c.x + dx}px,${c.y + dy}px,0)`; });
    const t = aim(dx, dy); if (t !== drag.aim) { mark(drag.aim, false); mark(t, true); drag.aim = t; }
  });
  const mark = (t, on) => { if (!t) return; const q = S.s.p[t.b], e = q.length ? F.els[last(q)] : slots[t.b]; if (e) e.classList.toggle('aim', on); };
  function drop(e, ok) {
    if (!drag || (e && e.pointerId !== drag.pid)) return; const d = drag; drag = null; mark(d.aim, false);
    if (!d.live) { if (ok && (!d.n || Math.hypot(e.clientX - d.x, e.clientY - d.y) < 20)) tap(d.a, d.i); return; }
    d.ids.forEach(id => F.els[id].classList.remove('held')); el.offsetWidth;
    if (ok && d.aim && play([d.a, d.aim.b, d.n])) return;
    layout(); if (!ok) return;
    const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, C = G();   // dropped on a place that doesn't work: say why
    for (let b = 0; b < C.piles; b++) { if (b === d.a || b === C.stock || (b < C.spots && !S.s.p[b].length)) continue; const t = rectOf(b); if (x > t.x - 4 && x < t.x + F.cw + 4 && y > t.top - 4 && y < t.y + F.ch + 10) { F.snd.no(); F.line(Rules.why(S.s, d.a, d.i, b)); break; } }
  }
  el.addEventListener('pointerup', e => drop(e, true)); el.addEventListener('pointercancel', e => drop(e, false));
  el.addEventListener('click', e => { if (S.on && !e.detail) { const h = hitOf(e.target); if (h) tap(h.a, h.i); } });   // screen readers press with a plain click

  // ---- keyboard ------------------------------------------------------------------------------
  function places() {
    const s = S.s, C = G(), out = [], add = (a, i, e, p) => out.push({ a, i, e, x: p[0], y: p[1], z: C.spots ? (a < 28 ? p[1] : 1e4) : a < C.cols ? 0 : 1 });
    s.p.forEach((q, a) => { if (!q.length) { if (slots[a] && !(C.done && a >= C.done)) add(a, -1, slots[a], spot[a]); } else if (a < C.cols) for (let i = s.d[a]; i < q.length; i++) add(a, i, F.els[q[i]], pos(a, i)); else add(a, q.length - 1, F.els[last(q)], pos(a, q.length - 1)); });
    return out;
  }
  function focusAt(a, i) { const s = S.s, q = s.p[a]; if (i === undefined || i >= q.length) i = q.length - 1; if (a < G().spots && !q.length) { const p = places()[0]; if (!p) return; a = p.a; i = p.i; } at = { a, i }; const e = s.p[a].length ? F.els[s.p[a][i]] : slots[a]; if (e) e.focus({ preventScroll: true }); }
  function step(dx, dy) {
    if (carry) return swing(dx || dy);
    const all = places(); if (!at) { const f = all.find(p => p.a < (G().spots || G().cols) && Rules.best(S.s, p.a, p.i)) || all[0]; return focusAt(f.a, f.i); }
    const me = all.find(p => p.a === at.a && p.i === at.i) || all[0]; let list;
    if (dx) { const ahead = all.filter(p => (p.x - me.x) * dx > F.cw * .3), same = ahead.filter(p => p.z === me.z); list = same.length ? same : ahead; const near = Math.min(...list.map(p => Math.abs(p.x - me.x))); list = list.filter(p => Math.abs(p.x - me.x) < near + 2).sort((p, q) => Math.abs(p.y - me.y) - Math.abs(q.y - me.y)); }
    else list = all.filter(p => (p.y - me.y) * dy > 1).sort((p, q) => Math.abs(p.y - me.y) + 4 * Math.abs(p.x - me.x) - Math.abs(q.y - me.y) - 4 * Math.abs(q.x - me.x));
    if (list.length) focusAt(list[0].a, list[0].i);
  }
  function pick() {
    const s = S.s, C = G(); if (!at) return step(1, 0); if (at.a === C.stock) return draw(); const n = at.i < 0 ? 0 : Rules.take(s, at.a, at.i), to = [];
    if (n) for (let b = 0; b < C.piles; b++) if (b !== C.stock && Rules.can(s, at.a, b, n)) to.push(b);
    if (!to.length) { if (at.i >= 0) { F.no(s.p[at.a][at.i]); F.line(Rules.why(s, at.a, at.i)); } return; }
    to.sort((p, q) => Rules.worth(s, [at.a, q, n]) - Rules.worth(s, [at.a, p, n])); carry = { ...at, n, to, k: 0 }; hover();
  }
  function hover() {
    const s = S.s, b = carry.to[carry.k], r = rectOf(b), q = s.p[b]; layout();
    s.p[carry.a].slice(carry.i).forEach((id, k) => { const c = F.els[id]; c.style.transform = `translate3d(${r.x + 8}px,${r.y + F.ch * .3 + k * F.ch * .3}px,0)`; c.style.zIndex = 3000 + k; c.off = true; });
    GS.say(`Holding ${Rules.nameOf(s.f[s.p[carry.a][carry.i]])}. ${q.length ? 'On the ' + Rules.nameOf(s.f[last(q)]) + '? ' : ''}${colName(b)}, ${carry.k + 1} of ${carry.to.length}. Space puts it down.`);
  }
  function swing(d) { carry.k = (carry.k + d + carry.to.length) % carry.to.length; hover(); }
  function key(e) {
    if (!S.on || busy) return false; const k = e.key, low = k.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && low === 'z') { if (e.shiftKey) redo(); else undo(); return true; }
    if ((e.ctrlKey || e.metaKey) && low === 'y') { redo(); return true; } if (e.ctrlKey || e.metaKey || e.altKey) return false;
    const arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
    if (arrow) { step(...arrow); return true; }
    const onKey = document.activeElement && document.activeElement.closest('button, a, input, select');
    if (k === 'Enter' && !onKey && at) { if (carry) play([carry.a, carry.to[carry.k], carry.n]); else tap(at.a, at.i); return true; }
    if (k === ' ' && !onKey) { if (carry) play([carry.a, carry.to[carry.k], carry.n]); else pick(); return true; }
    if (k === 'Escape' && carry) { carry = null; layout(); focusAt(at.a, at.i); return true; }
    if (/^[0-9]$/.test(k) && G().cols) { const c = (+k || 10) - 1; if (c < G().cols) focusAt(c); return true; }
    const f = { u: undo, r: redo, d: draw, f: finish }[low]; if (f) { f(); return true; } return false;
  }

  // ---- starting and stopping ----------------------------------------------------------------
  function start(g, v, no, { list = [], t = 0, info = {} } = {}) {
    S.on = true; over = S.won = busy = false; at = carry = drag = glow = null; S.info = info; S.t = t; S.undone = [];
    S.s = Rules.replay(g, v, no, list); S.list = list.slice(0, S.s.ok);
    F.make(S.s.f); makeSlots(); F.lineAt(10); F.fit(); plan(); const C = G(), from = C.stock !== undefined ? spot[C.stock] : [F.W / 2 - F.cw / 2, F.H + 10];
    F.still(() => F.els.forEach((e, id) => { F.put(id, from[0], from[1], id, { down: true }); }));
    requestAnimationFrame(() => requestAnimationFrame(() => { if (!S.on) return; let k = 0; layout(GS.calm() || S.list.length ? null : () => Math.min(900, k++ * 13)); if (!GS.calm() && !S.list.length) for (let i = 0; i < 9; i++) GS.tone(300 + i * 14, .03, 'triangle', .035, i * .08); const f = Rules.finish(S.s); autoKey.hidden = !f; S.onchange(); }));
  }
  function stop() { S.on = false; drag = null; unglow(); }
  function resize() { if (!S.on || !S.s) return; if (drag) { drag.ids.forEach(id => F.els[id].classList.remove('held')); drag = null; } F.fit(); plan(); F.still(() => layout()); }
  setInterval(() => { if (S.on && !over && S.list.length && !document.hidden && !document.querySelector('dialog[open], .overlay.show')) { S.t++; S.ontick(); } }, 1000);
  Object.assign(S, { start, stop, resize, undo, redo, draw, key, show, play, finish, tap, unglow, label, glowing: () => glow && glow.m, posOf: (a, i) => pos(a, i), slots: () => slots, onchange() {}, onwin() {}, onstuck() {}, ontick() {} });
  return S;
})();
