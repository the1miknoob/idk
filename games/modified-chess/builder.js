// Build your own battle: the editor. (own.js knows the rules of these battles; game.js hands over what it can draw.)
(function () {
  'use strict';
  window.CVT_BUILD = G => {
    const O = window.CVTOwn, R = window.CVT, N = R.N, SQ = N * N, $ = G.$, store = G.store;
    const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
    const toScreen = i => { const [x, y] = R.xy(i); return { col: y, row: N - 1 - x }; }, fromScreen = (col, row) => R.at(N - 1 - row, col);
    const cap = s => s[0].toUpperCase() + s.slice(1);

    // ✏️ EDIT: the names of the ground kinds in the editor
    const LAND = { wire: 'Barbed wire', mine: 'Mine', trench: 'Trench', rock: 'Rocks', water: 'Water', sand: 'Sand', jungle: 'Jungle', tunnel: 'Tunnel', hole: 'Bug hole' };
    const CHESS_NAME = { K: 'King', Q: 'Queen', R: 'Rook', B: 'Bishop', N: 'Knight', P: 'Pawn' };
    const nameOf = c => O.isChess(c) ? CHESS_NAME[c] : O.isAgent(c) ? 'Turned ' + R.PIECE[O.AGENTS[c]].toLowerCase() : O.plain(c);
    const picOf = c => O.isChess(c) ? G.pieceSVG(O.CHESS[c]) : O.isAgent(c) ? G.tankSVG('agent', O.AGENTS[c]) : G.tankSVG(c);

    // ---------- the page ----------
    const box = make('section', 'bld'); box.id = 'builder'; box.hidden = true; box.setAttribute('aria-label', 'Build your own battle');
    box.innerHTML = `
      <div class="bld-top">
        <button class="btn" id="b-back" aria-label="Back to the game">←<span class="wide"> Back</span></button>
        <button class="btn" id="b-icon" aria-label="Change the picture of your battle"></button>
        <input class="field" id="b-name" maxlength="${O.MAX.name}" placeholder="Name it" aria-label="Name of your battle" autocomplete="off" spellcheck="false">
        <button class="btn gold" id="b-try">▶ Try it</button>
      </div>
      <div class="bld-main">
        <div class="bld-board"><div class="frame"><div class="board" id="b-board"><div class="squares"></div><div class="units"></div><div class="clicks" role="group" aria-label="Your battlefield. Move around with the arrow keys, Enter puts something down, Delete takes it away, Shift and an arrow key moves it."></div></div></div></div>
        <div class="bld-tools" role="group" aria-label="Tools">
          <button class="btn" id="b-undo" aria-label="Undo" title="Undo">↶</button><button class="btn" id="b-redo" aria-label="Do it again" title="Do it again">↻</button>
          <button class="btn" id="b-erase" aria-pressed="false" title="Take things away">🧽 Erase</button><button class="btn" id="b-mirror" aria-pressed="false" title="Both halves of the board stay the same">⇄ Mirror</button>
          <button class="btn" id="b-clear" aria-label="Clear the board" title="Clear the board">🗑</button>
        </div>
        <div class="bld-pick">
          <div class="seg" id="b-tabs" role="group" aria-label="What to put down"><button data-tab="c">♟ Chess</button><button data-tab="t">🪖 Enemies</button><button data-tab="g">⛰ Ground</button><button data-tab="r">⚙ Rules</button></div>
          <div class="bld-groups" id="b-groups" role="group" aria-label="Which army"></div>
          <p class="bld-group-name" id="b-group"></p>
          <div class="bld-pal" id="b-pal"></div>
          <div class="bld-info" id="b-info" aria-live="polite"></div>
        </div>
        <div class="bld-scale" id="b-scale"><div class="sc-n"><b id="b-c">0</b><small>♟ Chess army</small></div><div><div class="sc-bar" aria-hidden="true"><i id="b-bar"></i><u></u></div><p id="b-say"></p></div><div class="sc-n r"><b id="b-t">0</b><small>Enemy 🪖</small></div>
          <button class="btn" id="b-fair">⚖ How fair is it?</button><div class="b-test" id="b-test" hidden></div></div>
        <div class="bld-more"><button class="btn" id="b-mine">📂 My battles</button><button class="btn" id="b-lucky">🎲 Surprise me</button><button class="btn" id="b-share">🔗 Share</button></div>
      </div>`;
    document.querySelector('main .layout').after(box);
    const board = $('b-board'), squares = board.querySelector('.squares'), units = board.querySelector('.units'), clicks = board.querySelector('.clicks'), sqEl = [], btnEl = [];
    for (let row = 0; row < N; row++) for (let col = 0; col < N; col++) {
      const i = fromScreen(col, row), s = make('div', (col + row) % 2 ? 'dk' : ''), b = make('button');
      s.dataset.i = b.dataset.i = i; b.type = 'button'; b.tabIndex = -1; sqEl[i] = squares.appendChild(s); btnEl[i] = clicks.appendChild(b);
    }
    // on wide screens My battles, Surprise me and Share sit in the top row, on phones below everything
    { const wide = matchMedia('(min-width: 900px) and (min-height: 521px)'), more = box.querySelector('.bld-more'), seat = () => { if (wide.matches) $('b-try').before(more); else box.querySelector('.bld-main').append(more); }; seat(); wide.addEventListener('change', seat); }
    const ghost = make('div', 'unit ghost'); ghost.hidden = true; units.appendChild(ghost);

    // ---------- the battle you're working on ----------
    let tip = true, D = O.blank(), past = [],   // (tip: the first words of help, until you pick something)
       future = [], tab = 'c', group = 'tanks', tool = { k: 'put', c: 'K' }, mirror = false, cursor = R.at(1, 4), on = false;
    const snap = () => ({ ...D, c: D.c.slice(), g: D.g.slice() }), same = (a, b) => ['f', 'w', 'lim', 'night', 'vip'].every(k => a[k] === b[k]) && a.c.join() === b.c.join() && a.g.join() === b.g.join();
    const back = s => { D = { ...s, c: s.c.slice(), g: s.g.slice(), n: D.n, s: D.s, i: D.i }; };   // (undo leaves the name and the story alone)
    function changed(before) {   // after every step: remember how it was, and show how it is
      tidy();
      if (!same(before, D)) { tip = false; stale(); past.push(before); if (past.length > 200) past.shift(); future = []; }
      draw(); keep();
    }
    const change = fn => { const before = snap(); fn(); changed(before); };
    function tidy() { if (D.w === 'target') { if (D.vip < 0 || !D.c[D.vip] || O.isChess(D.c[D.vip])) D.vip = O.strongest(D); } else D.vip = -1; if (D.w === 'hold' && !D.lim) D.lim = 15; }
    let keep = () => {};   // (saving: below)

    const whoAt = i => { if (D.c[i]) return i; const [x, y] = R.xy(i); for (const [dx, dy] of [[1, 0], [0, 1], [1, 1]]) if (x >= dx && y >= dy) { const j = R.at(x - dx, y - dy); if (D.c[j] && O.bigOf(D.c[j]) > 1) return j; } return -1; };
    const lift = i => { const w = whoAt(i); if (w >= 0) { D.c[w] = ''; if (D.vip === w) D.vip = -1; } return w; };
    const mir = (i, b) => { const [x, y] = R.xy(i); return R.at(x, N - (b || 1) - y); };
    let said = 0;
    const hint = t => { if (Date.now() - said > 1200) { said = Date.now(); GS.toast(t); } return false; };
    const spot = (c, i) => { const b = O.bigOf(c); if (!b) return i; const [x, y] = R.xy(i); return R.at(Math.min(x, N - b), Math.min(y, N - b)); };   // (the giant moves over a bit at the edge)
    // a few of the same kind get different numbers: Howitzer 1, Howitzer 2…
    const nextTwin = c => { if (!O.isUnit(c)) return c; const t = O.twinsOf(c), n = t.map(k => D.c.filter(v => v === k).length); return t[n.indexOf(Math.min(...n))]; };
    function put1(i, c) {
      i = spot(c, i);
      const all = O.squaresOf(c, i), side = O.sideOf(c), gone = new Set(all.map(whoAt).filter(w => w >= 0)), n = O.counts(D)[side] - [...gone].filter(w => O.sideOf(D.c[w]) === side).length;
      if (c === 'P' && !O.fits(c, '', i)) return hint('A pawn can\'t stand on the top row: it could never move.');
      if (c === 'a-p' && !O.fits(c, '', i)) return hint('This pawn marches down, so it can\'t start on the bottom row.');
      if (n >= O.MAX[side] && !(c === 'K' && D.c.includes('K'))) return hint(`That's the most: ${O.MAX[side]} ${side === 'c' ? 'chess pieces' : 'enemies'}.`);
      if (c === 'K') { const k = D.c.indexOf('K'); if (k >= 0) D.c[k] = ''; }   // (there's only one king: he moves)
      for (const s of all) { lift(s); if (!O.fits(c, D.g[s], s)) D.g[s] = O.isUnit(c) && O.UNITS[c].naval ? 'water' : ''; }
      D.c[i] = c; fresh.add(i);
      return true;
    }
    const twice = (i, c) => mirror && c !== 'K' && mir(spot(c, i), O.bigOf(c)) !== spot(c, i) && !(O.bigOf(c) && O.squaresOf(c, mir(spot(c, i), O.bigOf(c))).some(s => O.squaresOf(c, spot(c, i)).includes(s)));
    function put(i, c) { const ok = put1(i, nextTwin(c)); if (ok && twice(i, c)) put1(mir(spot(c, i), O.bigOf(c)), nextTwin(c)); if (ok) GS.sfx('place'); return ok; }
    function paint1(i, g) {
      const w = whoAt(i);
      if (w >= 0 && !O.fits(D.c[w], g, i)) return hint(O.isUnit(D.c[w]) && O.UNITS[D.c[w]].naval ? 'A ship needs water below it.' : `The ${nameOf(D.c[w]).toLowerCase()} can't stand there. Move it first.`);
      if (D.g[i] === g) return false;
      D.g[i] = g; return true;
    }
    function paint(i, g) { const a = paint1(i, g), b = mirror && paint1(mir(i), g); if (a || b) GS.tone(g ? 240 + 30 * O.GROUNDS.indexOf(g) : 180, .05, 'triangle', .05); }
    function wipe(i) { let hit = false; for (const s of mirror ? [i, mir(i)] : [i]) { if (lift(s) >= 0) hit = true; else if (D.g[s]) { D.g[s] = ''; hit = true; } } if (hit) GS.sfx('pop'); }
    function moveTo(from, to) {
      const c = D.c[from], star = D.vip === from; to = spot(c, to);
      if (to === from) return;
      const partner = mirror && c !== 'K' ? mir(from, O.bigOf(c)) : -1, both = partner >= 0 && partner !== from && D.c[partner] && nameOf(D.c[partner]) === nameOf(c), c2 = both ? D.c[partner] : '';
      D.c[from] = ''; if (both) D.c[partner] = '';
      if (!put1(to, c)) { D.c[from] = c; if (both) D.c[partner] = c2; if (star) D.vip = from; return; }
      if (both && twice(to, c)) put1(mir(to, O.bigOf(c)), c2);
      if (star) D.vip = to;
      GS.sfx('place');
    }
    function tap(i) {   // the same thing again: it goes away · something else: it takes its place
      if (tool.k === 'erase') return wipe(i);
      if (tool.k === 'ground') return paint(i, D.g[i] === tool.c ? '' : tool.c);
      const w = whoAt(i);
      if (tool.k === 'star') { if (w >= 0 && !O.isChess(D.c[w])) { D.vip = w; GS.sfx('point'); } else hint('Tap an enemy to give it the star.'); return; }
      if (w >= 0 && nameOf(D.c[w]) === nameOf(tool.c)) return wipe(i);
      put(i, tool.c);
    }

    // ---------- drawing ----------
    const fresh = new Set(), els = new Map();   // (fresh: just put down, for a small hop)
    const place = (e, c, i) => { const b = O.bigOf(c) || 1, { col, row } = toScreen(i); e.style.setProperty('--x', col / b); e.style.setProperty('--y', (row - b + 1) / b); };
    function draw() {
      for (let i = 0; i < SQ; i++) { const g = D.g[i]; if (sqEl[i].dataset.g !== g) { sqEl[i].dataset.g = g; sqEl[i].className = (sqEl[i].classList.contains('dk') ? 'dk' : '') + (g ? ' g-' + g : ''); } }
      for (const [i, e] of els) if (e.dataset.c !== D.c[i]) { e.remove(); els.delete(i); }
      D.c.forEach((c, i) => {
        if (!c) return;
        let e = els.get(i);
        if (!e) {
          const u = O.make(c, i, i + 1), T = u.k ? R.TANKS[u.k] : {}; u.cd = 0;
          e = make('div', 'unit ' + (u.s === 'c' ? 'chess' : 'tank' + (T.fly ? ' air' : '') + (u.big ? ' big' : '') + (T.naval ? ' ship' : '') + (T.sub ? ' sub' : '')));
          e.innerHTML = G.unitHTML(u); e.dataset.c = c; place(e, c, i); units.insertBefore(e, ghost); els.set(i, e);
          if (fresh.has(i) && !GS.calm()) e.classList.add('hop');
        }
        e.classList.toggle('vip', D.vip === i);
      });
      fresh.clear();
      for (let i = 0; i < SQ; i++) { const w = whoAt(i), { col, row } = toScreen(i); btnEl[i].setAttribute('aria-label', `Row ${N - row}, column ${col + 1}: ${w >= 0 ? nameOf(D.c[w]) + (O.isChess(D.c[w]) ? '' : ', enemy') + (D.vip === w ? ', the target' : '') : 'empty'}${D.g[i] ? ', ' + LAND[D.g[i]].toLowerCase() : ''}`); btnEl[i].tabIndex = i === cursor ? 0 : -1; }
      $('b-undo').disabled = !past.length; $('b-redo').disabled = !future.length;
      drawScale();
    }
    let drawScale = () => {}, stale = () => {};   // (below)
    // the picked thing in a few words
    function drawInfo(c) {
      const info = $('b-info'); info.textContent = '';
      const t = tab === 'r' ? '' : c || (tool.k === 'put' ? tool.c : '');
      if (tip && !c && tab !== 'r') { info.append(make('p', 'bld-tip', '👆 Pick something, then tap the board. Drag things to move them. Tap one again to take it away.')); return; }
      if (t) {
        const p = make('div', 'pic'), w = make('div'), h = make('h3', '', nameOf(t) + ' ');
        p.innerHTML = picOf(t); h.append(make('small', 'muted', t === 'K' ? 'priceless' : O.PTS[t] + (O.PTS[t] === 1 ? ' point' : ' points')));
        w.append(h, make('p', '', t === 'K' ? 'The enemy is after him: lose him and the battle is lost. There\'s only one.' : O.isChess(t) ? `Moves like a chess ${nameOf(t).toLowerCase()}. Hits an enemy for ${R.HIT[O.CHESS[t]]}.` : O.isAgent(t) ? `A chess ${R.PIECE[O.AGENTS[t]].toLowerCase()} on the enemy's side. One hit catches it.` : R.TANKS[t].about));
        info.append(p, w);
      } else if (tool.k === 'ground' && tab === 'g') {
        const p = make('div', 'pic'), w = make('div'), x = G.GROUND[tool.c];
        p.append(make('div', 'gpic g-' + tool.c)); w.append(make('h3', '', LAND[tool.c]), make('p', '', x[1])); info.append(p, w);
      }
    }
    const key = (label, small, html, cls) => { const b = make('button', cls); b.type = 'button'; const i = make('span', 'pk'); i.innerHTML = html; b.append(i, make('b', '', label)); if (small !== '') b.append(make('small', '', small)); return b; };
    function drawPal() {
      const pal = $('b-pal'), groups = $('b-groups');
      document.querySelectorAll('#b-tabs button').forEach(b => { b.classList.toggle('on', b.dataset.tab === tab); b.setAttribute('aria-pressed', b.dataset.tab === tab); });
      box.dataset.tab = tab; groups.hidden = tab !== 't'; pal.textContent = '';
      if (tab === 'r') { drawRules(pal); drawInfo(); return; }
      const codes = tab === 'c' ? Object.keys(O.CHESS) : tab === 'g' ? O.GROUNDS : group === 'turned' ? Object.keys(O.AGENTS) : O.GROUPS[group].filter((k, n, a) => a.findIndex(j => nameOf(j) === nameOf(k) && O.PTS[j] === O.PTS[k]) === n);
      for (const c of codes) {
        const g = tab === 'g', b = key(g ? LAND[c] : nameOf(c), g ? '' : c === 'K' ? '1 only' : O.PTS[c] + ' pt' + (O.PTS[c] === 1 ? '' : 's'), g ? `<span class="gpic g-${c}"></span>` : picOf(c)), me = tool.k === (g ? 'ground' : 'put') && (g ? tool.c === c : nameOf(tool.c) === nameOf(c));
        b.classList.toggle('on', me); b.setAttribute('aria-pressed', me);
        b.onclick = () => { tip = false; tool = { k: g ? 'ground' : 'put', c }; GS.sfx('click'); drawTool(); drawPal(); };
        pal.append(b);
      }
      if (tab === 't') {
        if (!groups.children.length) for (const k of [...Object.keys(O.GROUPS), 'turned']) {
          const t = k === 'turned' ? { icon: '🎭', title: 'Turned chess pieces' } : G.ARMY_TEXT[k], b = make('button', 'btn', t.icon);
          b.type = 'button'; b.dataset.g = k; b.title = t.title.replace('Chess vs ', ''); b.setAttribute('aria-label', b.title);
          b.onclick = () => { group = k; const first = k === 'turned' ? 'a-q' : O.GROUPS[k][0]; tool = { k: 'put', c: first }; GS.sfx('click'); drawTool(); drawPal(); };
          groups.append(b);
        }
        [...groups.children].forEach(b => { const me = b.dataset.g === group; if (me) $('b-group').textContent = b.title; b.classList.toggle('on', me); b.setAttribute('aria-pressed', me); });
      }
      drawInfo();
    }
    const drawTool = () => { $('b-erase').classList.toggle('on', tool.k === 'erase'); $('b-erase').setAttribute('aria-pressed', tool.k === 'erase'); $('b-mirror').classList.toggle('on', mirror); $('b-mirror').setAttribute('aria-pressed', mirror); board.dataset.tool = tool.k; ghost.hidden = true; };
    let drawRules = () => {};   // (below)

    // ---------- fingers, mouse and keys ----------
    let hold = null, lastDown = 0;
    const sqAt = e => { const r = board.getBoundingClientRect(), col = Math.floor((e.clientX - r.left) / r.width * N), row = Math.floor((e.clientY - r.top) / r.height * N); return col < 0 || row < 0 || col >= N || row >= N ? -1 : fromScreen(col, row); };
    const between = (a, b) => { const A = toScreen(a), B = toScreen(b), n = Math.max(Math.abs(A.col - B.col), Math.abs(A.row - B.row)), out = []; for (let k = 1; k <= n; k++) out.push(fromScreen(Math.round(A.col + (B.col - A.col) * k / n), Math.round(A.row + (B.row - A.row) * k / n))); return out; };
    board.addEventListener('contextmenu', e => e.preventDefault());
    board.addEventListener('pointerdown', e => {
      const i = sqAt(e); if (i < 0 || hold || (e.button !== 0 && e.button !== 2)) return;
      lastDown = Date.now(); ghost.hidden = true; cursor = i;
      try { board.setPointerCapture(e.pointerId); } catch (_) {}
      const w = whoAt(i); hold = { id: e.pointerId, before: snap(), last: i, x: e.clientX, y: e.clientY, mode: 'done' };
      if (e.button === 2 || tool.k === 'erase') { hold.mode = 'erase'; wipe(i); }
      else if (tool.k === 'ground') { hold.mode = 'ground'; hold.g = D.g[i] === tool.c ? '' : tool.c; paint(i, hold.g); }
      else if (w >= 0) { hold.mode = 'grab'; hold.who = w; drawInfo(D.c[w]); }
      else if (tool.k === 'star') tap(i);
      else { put(i, tool.c); if (tool.c !== 'K' && !O.bigOf(tool.c)) hold.mode = 'put'; }
      draw();
    });
    board.addEventListener('pointermove', e => {
      const i = sqAt(e);
      if (!hold) { hover(e, i); return; }
      if (e.pointerId !== hold.id) return;
      if (hold.mode === 'grab') {
        const el = els.get(hold.who); if (!el) return;
        if (!hold.moved && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) < 7) return;
        hold.moved = true; el.classList.add('held'); el.classList.toggle('out', i < 0);
        const r = board.getBoundingClientRect(), b = O.bigOf(D.c[hold.who]) || 1, s = r.width / N;
        el.style.setProperty('--x', ((e.clientX - r.left) / s - b / 2) / b); el.style.setProperty('--y', ((e.clientY - r.top) / s - b / 2 - (e.pointerType === 'touch' ? .55 : 0)) / b);
        sqEl.forEach((q, k) => q.classList.toggle('drop', k === i));
        return;
      }
      if (i < 0 || i === hold.last || hold.mode === 'done') return;
      for (const s of between(hold.last, i)) { if (hold.mode === 'erase') wipe(s); else if (hold.mode === 'ground') paint(s, hold.g); else if (whoAt(s) < 0) put(s, tool.c); }
      hold.last = i; draw();
    });
    const letGo = e => {
      if (!hold || e.pointerId !== hold.id) return;
      const h = hold, i = sqAt(e); hold = null; lastDown = Date.now();
      sqEl.forEach(q => q.classList.remove('drop'));
      if (h.mode === 'grab') {
        const c = D.c[h.who], el = els.get(h.who);
        if (el) { el.classList.remove('held', 'out'); place(el, c, h.who); }
        if (e.type !== 'pointercancel') { if (!h.moved) tap(h.last); else if (i < 0) wipe(h.who); else { const b = O.bigOf(c), { col, row } = toScreen(i); moveTo(h.who, b ? fromScreen(Math.max(0, Math.min(N - b, col)), Math.min(N - 1, row + b - 1)) : i); } }
        drawInfo();
      }
      changed(h.before);
    };
    board.addEventListener('pointerup', letGo); board.addEventListener('pointercancel', letGo);
    board.addEventListener('pointerleave', () => { ghost.hidden = true; });
    function hover(e, i) {   // with a mouse: see where it would go
      if (e.pointerType !== 'mouse' || i < 0 || tool.k !== 'put' || whoAt(i) >= 0) { ghost.hidden = true; return; }
      if (ghost.dataset.c !== tool.c) { ghost.dataset.c = tool.c; ghost.innerHTML = picOf(tool.c); }
      ghost.className = 'unit ghost ' + (O.isChess(tool.c) ? 'chess' : 'tank') + (O.bigOf(tool.c) ? ' big' : ''); place(ghost, tool.c, spot(tool.c, i)); ghost.hidden = false;
    }
    clicks.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || Date.now() - lastDown < 600) return; change(() => tap(+b.dataset.i)); });   // (Enter, Space and screen readers)
    clicks.addEventListener('keydown', e => {
      const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key], { col, row } = toScreen(cursor);
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); change(() => wipe(cursor)); return; }
      if (!step) return;
      e.preventDefault();
      const c = col + step[1], r = row + step[0]; if (c < 0 || r < 0 || c >= N || r >= N) return;
      const to = fromScreen(c, r), w = whoAt(cursor);
      if (e.shiftKey && w >= 0) change(() => moveTo(w, to));
      cursor = to; btnEl.forEach((b, i) => { b.tabIndex = i === to ? 0 : -1; }); btnEl[to].focus();
    });
    const undo = () => { if (past.length) { future.push(snap()); back(past.pop()); stale(); GS.sfx('click'); draw(); if (tab === 'r') drawPal(); keep(); } };
    const redo = () => { if (future.length) { past.push(snap()); back(future.pop()); stale(); GS.sfx('click'); draw(); if (tab === 'r') drawPal(); keep(); } };
    document.addEventListener('keydown', e => {
      if (!on || !(e.ctrlKey || e.metaKey) || /^(input|textarea)$/i.test(e.target.tagName)) return;
      if (e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); } else if (e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
    });
    $('b-undo').onclick = undo; $('b-redo').onclick = redo;
    $('b-erase').onclick = () => { tool = tool.k === 'erase' ? { k: 'put', c: 'P' } : { k: 'erase' }; GS.sfx('click'); drawTool(); drawPal(); };
    $('b-mirror').onclick = () => { mirror = !mirror; GS.sfx('click'); drawTool(); GS.toast(mirror ? '⇄ Mirror is on: the other half does the same.' : 'Mirror is off.'); };
    $('b-clear').onclick = () => { if (!D.c.some(Boolean) && !D.g.some(Boolean)) return; change(() => { D.c.fill(''); D.g.fill(''); }); GS.sfx('clear'); GS.toast('All clear. ↶ brings it back.'); };
    $('b-tabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; tab = b.dataset.tab; if (tab === 'c' && !(tool.k === 'put' && O.isChess(tool.c))) tool = { k: 'put', c: 'K' }; if (tab === 't' && !(tool.k === 'put' && !O.isChess(tool.c))) tool = { k: 'put', c: group === 'turned' ? 'a-q' : O.GROUPS[group][0] }; if (tab === 'g' && tool.k !== 'ground') tool = { k: 'ground', c: 'rock' }; GS.sfx('click'); drawTool(); drawPal(); };
    // ---------- the rules of the battle ----------
    const seg = (label, list, value, set) => { const s = make('div', 'seg'); s.setAttribute('role', 'group'); s.setAttribute('aria-label', label); for (const [v, t] of list) { const b = make('button', v === value ? 'on' : '', t); b.type = 'button'; b.setAttribute('aria-pressed', v === value); b.onclick = () => { GS.sfx('click'); set(v); }; s.append(b); } return s; };
    const again = fn => { change(fn); drawTool(); drawPal(); };
    drawRules = pal => {
      const w = make('div', 'b-rules'), goals = make('div', 'b-goals');
      for (const [k, x] of Object.entries(O.WINS)) {
        const b = make('button', 'big-key' + (D.w === k ? ' on' : '')), t = make('span'); b.type = 'button'; b.setAttribute('aria-pressed', D.w === k);
        t.append(make('b', '', x.name), make('small', '', x.text)); b.append(make('span', 'ic', { all: '💥', target: '⭐', escape: '👑', hold: '⏳' }[k]), t);
        b.onclick = () => { GS.sfx('click'); if (k === 'target') tool = { k: 'star' }; else if (tool.k === 'star') tool = { k: 'put', c: 'K' }; again(() => { D.w = k; if (k === 'hold' && !D.lim) D.lim = 15; if (k !== 'hold' && D.lim === 15) D.lim = 0; }); if (k === 'target') GS.toast('⭐ Tap the enemy that gets the star.'); };
        goals.append(b);
      }
      const lim = make('div', 'b-lim'), less = make('button', 'btn', '➖'), more = make('button', 'btn', '➕'), num = make('b', '', D.lim ? D.lim + ' turns' : 'No limit'), step = d => again(() => { D.lim = Math.max(D.w === 'hold' ? 5 : 0, Math.min(O.MAX.turns, D.lim + d)); });
      less.type = more.type = 'button'; less.setAttribute('aria-label', 'Fewer turns'); more.setAttribute('aria-label', 'More turns'); less.onclick = () => step(-5); more.onclick = () => step(5); less.disabled = D.lim <= (D.w === 'hold' ? 5 : 0); more.disabled = D.lim >= O.MAX.turns; num.setAttribute('aria-live', 'polite');
      lim.append(less, num, more);
      const night = make('label', 'toggle', '🌙 Night: the chess army only sees 2 squares far '), tick = make('input'); tick.type = 'checkbox'; tick.checked = D.night; tick.onchange = () => again(() => { D.night = tick.checked; }); night.append(tick);
      const story = make('textarea', 'field'); story.id = 'b-story'; story.rows = 2; story.maxLength = O.MAX.story; story.placeholder = 'What happened before the battle?'; story.value = D.s; story.oninput = () => { D.s = O.words(story.value, O.MAX.story); keep(); }; const sl = make('label', 'label', 'A short story (if you like)'); sl.htmlFor = 'b-story';
      const field = (name, ...e) => { const f = make('div'); f.append(make('div', 'label', name), ...e); return f; }, row = make('div', 'b-fields');
      row.append(field(D.w === 'hold' ? 'For how long' : 'Time limit', lim), field('Who starts', seg('Who starts', [['c', '♟ Chess army'], ['t', '🪖 Enemy']], D.f, v => again(() => { D.f = v; }))),
        field('You play', seg('You play', [['c', '♟ Chess army'], ['t', '🪖 Enemy'], ['2p', '👥 Both']], mySide, v => { mySide = v; store.set('cvt-own-side', v); drawPal(); })));
      w.append(make('div', 'label', 'How the chess army wins'), goals, row, night, sl, story);
      pal.append(w);
    };
    let mySide = ['c', 't', '2p'].includes(store.get('cvt-own-side', 'c')) ? store.get('cvt-own-side', 'c') : 'c';

    // ---------- keeping them on this device ----------
    // Everything saves by itself. A battle in the list: { id, t (when), d (the battle, short like in a link) }
    let list = [], id = 0, timer = 0;
    { const l = store.get('cvt-own-list', []); if (Array.isArray(l)) list = l.filter(x => x && Number.isFinite(x.id) && O.check(x.d)).slice(0, 80); }
    const saveList = () => store.set('cvt-own-list', list);
    function flush() {
      clearTimeout(timer); timer = 0;
      if (!on || !dirty) return; dirty = false;
      let it = list.find(x => x.id === id);
      if (!it) { it = { id: id = Date.now() }; list.unshift(it); if (list.length > 80) list.pop(); }
      it.t = Date.now(); it.d = O.toLink(D); list.sort((a, b) => b.t - a.t); saveList(); store.set('cvt-own-open', id);
    }
    let dirty = false;
    keep = () => { dirty = true; clearTimeout(timer); timer = setTimeout(flush, 400); };
    GS.leaving(flush);
    $('b-name').oninput = () => { D.n = O.words($('b-name').value, O.MAX.name); keep(); };
    $('b-icon').onclick = () => { D.i = O.ICONS[(O.ICONS.indexOf(D.i) + 1) % O.ICONS.length]; $('b-icon').textContent = D.i; GS.sfx('click'); keep(); };

    // a first board to play with: a normal chess army and three tanks
    function starter() { const S = O.fromArmy('tanks'); S.c = S.c.map(c => O.isChess(c) ? c : ''); [[6, 1, 't34a'], [7, 3, 'kv'], [6, 5, 'heli']].forEach(([x, y, k]) => { S.c[R.at(x, y)] = k; }); return S; }
    function show(d, itemId) {
      D = O.check(d) || starter(); id = itemId || 0; past = []; future = []; dirty = false; tidy();
      $('b-name').value = D.n; $('b-icon').textContent = D.i;
      if (tool.k === 'star') tool = { k: 'put', c: 'K' };
      stale(); draw(); drawTool(); drawPal();
    }
    function open(d, itemId) {
      G.stop(); $('overlay').classList.remove('show');
      if (d) show(d, itemId); else { const it = list.find(x => x.id === store.get('cvt-own-open', 0)) || list[0]; it ? show(it.d, it.id) : show(starter()); }
      if (!on) { on = true; box.hidden = false; document.body.classList.add('building'); if (location.hash !== '#build') history.pushState(null, '', '#build'); }
      document.title = 'Build your own battle · Modified Chess'; scrollTo(0, 0);
    }
    // (trying it adds a step to the browser's history, so its Back button leads back to the editor)
    function close(step) { if (!on) return; flush(); stale(); on = false; box.hidden = true; document.body.classList.remove('building'); if (location.hash === '#build') history[step ? 'pushState' : 'replaceState'](null, '', location.pathname + location.search); }
    $('b-back').onclick = () => { close(); G.resume(); };
    addEventListener('popstate', () => { if (on && location.hash !== '#build') { close(); G.resume(); } else if (!on && location.hash === '#build') open(); });

    // ---------- playing one ----------
    // now: the battle that's on the game's board: { d, id (of mine), k (of a ready-made one), r (a friend's result) }. It's only stored when it really starts.
    let now = null;
    const stored = () => { const n = store.get('cvt-own-now', null), d = n && O.check(n.d); return d && !O.missing(d) ? { ...n, d, r: result(n.r) } : null; };
    const result = r => Array.isArray(r) && Number.isInteger(r[0]) && r[0] > 0 && r[0] < 400 && ['c', 't'].includes(r[1]) && ['easy', 'medium', 'hard'].includes(r[2]) ? r.slice(0, 3) : null;
    function ready(n) { now = n; O.load(n.d); help.dataset.title = O.TEXT.title; help.textContent = ''; help.append(make('b', '', O.TEXT.title + ': '), O.goal(n.d, 'c') + ' The enemy wins by getting the king.');  }
    const help = make('li'); $('rules').prepend(help);
    function setUp(n) { close(true); ready(n); G.S.army = 'own'; G.S.side = mySide; }   // (then G.newGame or the start card)
    $('b-try').onclick = () => {
      const m = O.missing(D);
      if (m) { GS.sfx('error'); GS.toast(m); return; }
      if (!id) dirty = true;
      flush(); setUp({ d: O.check(D), id }); G.saveS(); G.newGame(); scrollTo(0, 0);
    };
    const edit = document.createElement('button'); edit.id = 'own-edit'; edit.className = 'btn'; edit.type = 'button'; edit.textContent = '🔧 Change it'; $('mode-pill').after(edit);
    const editNow = () => { const mine = now && list.find(x => x.id === now.id); if (mine) open(mine.d, mine.id); else { open(now && now.d); keep(); GS.toast('This is your own copy now. Change what you like.'); } };
    edit.onclick = editNow; $('build-own').onclick = () => { if (!G.tut) open(); };

    // the start card of such a battle (names and stories may come from a link: always as plain text)
    const bigKey = (ic, name, small, fn, cls) => { const b = make('button', 'big-key' + (cls || '')), t = make('span'); b.type = 'button'; t.append(make('b', '', name), make('small', '', small)); b.append(make('span', 'ic', ic), t); b.onclick = fn; return b; };
    const button = (text, fn, cls) => { const b = make('button', 'btn' + (cls ? ' ' + cls : ''), text); b.type = 'button'; b.onclick = fn; return b; };
    const go = side => { const g = G.waiting(); if (g && g.st.army === 'own' && !G.leaveOk()) return; mySide = side; store.set('cvt-own-side', side); G.S.side = side; G.S.army = 'own'; G.S.seen = true; G.saveS(); G.newGame(); };
    function card() {
      const c = $('card'), d = O.def, sides = make('div', 'sides'), row = make('div', 'row own-row'); c.textContent = '';
      if (G.waiting()) { const b = button('← Back to my battle', G.goBack, 'back'); b.id = 'back'; c.append(b); }
      c.append(make('h2', '', `${O.TEXT.icon} ${O.TEXT.title}`)); if (d.s) c.append(make('p', '', d.s));
      const facts = make('div', 'own-facts'); facts.append(make('span', '', '🎯 ' + O.goal(d, 'c'))); if (d.f === 't') facts.append(make('span', '', '🪖 The enemy starts')); if (d.night) facts.append(make('span', '', '🌙 It\'s dark')); c.append(facts);
      if (now && now.r) c.append(make('p', 'own-dare', `🏆 A friend won this in ${O.turns(now.r[0])} as ${now.r[1] === 'c' ? 'the chess army' : 'the enemy'} (${now.r[2]}). Can you do it faster?`));
      sides.append(bigKey('♟', 'Play the chess army', O.TEXT.chessSub, () => go('c'), !now || !now.r || now.r[1] === 'c' ? ' first' : ''), bigKey('🪖', 'Play the enemy', O.TEXT.enemySub, () => go('t'), now && now.r && now.r[1] === 't' ? ' first' : ''), bigKey('👥', 'Two players', 'Take turns on this device.', () => go('2p')));
      row.append(button('🔧 Change it', editNow), button('📂 More battles', () => library()), button('🗺️ The usual battles', () => { G.S.army = 'tanks'; G.intro('modes'); }));
      c.append(sides, row); aside(c); c.scrollTop = 0; $('overlay').classList.add('show');
    }
    // An ordinary battle that was still going is put aside, and can be carried on later
    function aside(card) {
      const a = store.get('cvt-own-aside', null); if (!a || !a.st || a.st.over || (G.waiting() && G.waiting().st.army !== 'own')) return;
      const t = G.ARMY_TEXT[a.st.army]; if (!t) return;
      card.append(button(`⏸ Carry on with ${t.title}`, () => { store.set('cvt-game', a); store.set('cvt-own-aside', null); $('overlay').classList.remove('show'); G.resume(); G.saveS(); }, 'other'));
    }
    function invite(card, step) {   // on the other start cards
      const b = button(step === 'modes' ? '🔧 Build your own battle' : '🔧 Build your own', () => open(), 'other');
      if (step !== 'modes') { (card.querySelector('.others') || card).append(b); aside(card); return; }
      const r = make('div', 'own-invite'), h = card.querySelector('h2'); b.classList.add('gold'); r.append(b, button('📂 Your own and ready-made ones', () => library(), 'other')); h.after(r); aside(card);
    }
    function over(o, won) {
      const c = $('card'), row = c.querySelector('.row'), t = Math.ceil(G.st.ply / 2), S = G.S;
      if (won) {
        GS.result('own-won', 1); const k = now && (now.k || (now.id ? 'm' + now.id : ''));
        if (k) { const w = store.get('cvt-own-won', {}) || {}; if (!w[k] || t < w[k]) w[k] = t; store.set('cvt-own-won', w); GS.result('own-ready', Object.keys(w).filter(x => x[0] === 'r').length); }
        if (now && now.r) c.querySelector('p').after(make('p', 'own-dare', t < now.r[0] ? `🏆 You were faster than your friend (${O.turns(now.r[0])})!` : t === now.r[0] ? '🤝 Exactly as fast as your friend!' : `Your friend needed ${O.turns(now.r[0])}.`));
        row.append(button('🔗 Challenge a friend', () => share(O.def, [t, S.side, S.level])));
      }
      row.append(button('🔧 Change it', editNow)); aside(c);
    }

    // ---------- links ----------
    function share(d, r) {
      const o = O.toLink(d); if (r) o.r = r;
      const url = location.origin + location.pathname + '#own=' + GS.pack(o), text = r ? `I won "${d.n || 'my battle'}" in ${O.turns(r[0])}. Can you?` : `Play my battle${d.n ? ' "' + d.n + '"' : ''} in Modified Chess!`;
      if (navigator.share && matchMedia('(pointer: coarse)').matches) navigator.share({ text, url }).catch(e => { if (e.name !== 'AbortError') GS.copyLink(url); }); else GS.copyLink(url, '🔗 Link copied! Send it to a friend.');
      GS.result('own-shared', 1);
    }
    function fromHash() {
      if (location.hash === '#build') { open(); return; }
      if (!location.hash.startsWith('#own=')) return;
      const raw = location.hash.length < 6000 ? GS.unpack(location.hash.slice(5)) : null, d = O.check(raw);
      history.replaceState(null, '', location.pathname + location.search);
      if (!d || O.missing(d)) { GS.toast('This link is broken. Ask for a new one.'); return; }
      close(); G.stop(); ready({ d, r: result(raw.r) }); if (now.r && now.r[1]) mySide = now.r[1];
      G.S.army = 'own'; G.preview();
    }
    addEventListener('hashchange', fromHash);
    let library = () => {};
    // ---------- all the battles: yours, ready-made ones and the usual ones ----------
    const LANDC = { water: '#4a9bd4', sand: '#e9d7a0', rock: '#8a8d91', jungle: '#3f7a35', trench: '#6b4a2a', wire: '#aeb4ba', mine: '#3d4037', tunnel: '#2e2218', hole: '#35233f' };
    // a small picture of the whole board (only our own drawings go in here, never a name or a story)
    function mini(d) {
      let s = '';
      for (let i = 0; i < SQ; i++) { const { col, row } = toScreen(i), g = d.g[i], x = col * 100, y = row * 100; s += `<rect x="${x}" y="${y}" width="101" height="101" fill="${g === 'water' || g === 'sand' ? LANDC[g] : (col + row) % 2 ? '#6e2229' : '#e8c58d'}"/>`; if (g && g !== 'water' && g !== 'sand') s += g === 'mine' || g === 'tunnel' || g === 'hole' ? `<circle cx="${x + 50}" cy="${y + 50}" r="30" fill="${LANDC[g]}"/>` : `<rect x="${x + 8}" y="${y + (g === 'wire' ? 38 : g === 'trench' ? 22 : 8)}" width="84" height="${g === 'wire' ? 24 : g === 'trench' ? 56 : 84}" rx="16" fill="${LANDC[g]}"/>`; }
      d.c.forEach((c, i) => { if (!c) return; const b = O.bigOf(c) || 1, { col, row } = toScreen(i); s += picOf(c).replace('<svg ', `<svg x="${col * 100}" y="${(row - b + 1) * 100}" width="${100 * b}" height="${100 * b}" `); });
      return `<svg class="mini" viewBox="0 0 800 800" aria-hidden="true">${s}</svg>`;
    }
    const lib = make('dialog', 'bld-lib'), ready_ = window.CVTOwnList || []; lib.setAttribute('aria-label', 'Battles'); document.body.append(lib);
    let shelf = '';
    library = which => { flush(); shelf = which || (list.length ? 'mine' : 'ready'); drawLib(); if (!lib.open) lib.showModal(); };
    lib.addEventListener('click', e => { if (e.target === lib) lib.close(); });
    function play(n) { lib.close(); if (O.missing(n.d)) { open(n.d, n.id); GS.toast(O.missing(n.d)); return; } setUp(n); G.preview(); }   // (its start card)
    function item(d, name, sub, act, extra) {
      const it = make('div', 'lib-item'), pic = make('button', 'lib-pic'), t = make('div', 'lib-t'), row = make('div', 'lib-b');
      pic.type = 'button'; pic.innerHTML = mini(d); pic.setAttribute('aria-label', name + ': ' + act[0]); pic.onclick = act[1];
      t.append(make('b', '', name), make('small', 'muted', sub));
      for (const [label, text, fn] of extra) { const b = button(text, fn); b.setAttribute('aria-label', label + ': ' + name); b.title = label; row.append(b); }
      it.append(pic, t, row); return it;
    }
    function drawLib() {
      lib.textContent = '';
      const head = make('div', 'lib-head'), x = button('✕', () => lib.close()), grid = make('div', 'lib-grid'), won = store.get('cvt-own-won', {}) || {};
      x.setAttribute('aria-label', 'Close'); head.append(make('h2', '', 'Battles'), x);
      lib.append(head, seg('Which battles', [['mine', '📂 Mine'], ['ready', '⭐ Ready-made'], ['usual', '🪖 The usual ones']], shelf, v => { shelf = v; drawLib(); }));
      if (shelf === 'mine') {
        lib.append(button('➕ New battle', () => { lib.close(); flush(); open(starter()); keep(); }, 'gold lib-new'));
        if (!list.length) grid.append(make('p', 'muted', 'Nothing here yet. Everything you build is kept here by itself.'));
        for (const m of list) {
          const d = O.check(m.d), name = d.n || 'No name yet', w = won['m' + m.id];
          grid.append(item(d, d.i + ' ' + name, w ? `🏆 Won in ${O.turns(w)}` : O.WINS[d.w].name, ['change it', () => { lib.close(); open(d, m.id); }], [
            ['Play', '▶', () => play({ d, id: m.id })], ['Change', '🔧', () => { lib.close(); open(d, m.id); }],
            ['Copy', '📋', () => { const copy = O.toLink(d); copy.n = (name.slice(0, 22) + ' 2'); list.unshift({ id: Date.now(), t: Date.now(), d: copy }); saveList(); drawLib(); GS.toast('📋 Copied.'); }],
            ['Delete', '🗑', () => { if (!confirm(`Delete "${name}"?`)) return; list = list.filter(q => q !== m); saveList(); if (id === m.id) { id = 0; dirty = false; if (on) { list.length ? show(list[0].d, list[0].id) : show(starter()); } } drawLib(); }]]));
        }
      } else if (shelf === 'ready') for (const b of ready_) { const w = won['r' + b.k], n = { d: b.d, k: 'r' + b.k }; grid.append(item(b.d, b.d.i + ' ' + b.d.n, w ? `🏆 Won in ${O.turns(w)}` : b.tag, ['play it', () => play(n)], [['Play', '▶ Play', () => play(n)], ['Make my own from it', '🔧', () => { lib.close(); open(b.d); keep(); }]])); }
      else for (const k of Object.keys(O.GROUPS)) { const t = G.ARMY_TEXT[k], d = O.fromArmy(k); d.n = t.title.replace('Chess vs ', 'My ').slice(0, O.MAX.name); grid.append(item(d, t.icon + ' ' + t.title, 'Start from this one', ['make my own from it', () => { lib.close(); open(d); keep(); }], [['Make my own from it', '🔧 Change it', () => { lib.close(); open(d); keep(); }]])); }
      lib.append(grid); lib.scrollTop = 0;
    }
    $('b-mine').onclick = () => library(); $('b-share').onclick = () => { const m = O.missing(D); if (m) { GS.sfx('error'); GS.toast(m); return; } flush(); share(D); };

    // ---------- how fair is it? The computer plays it against itself, in the background ----------
    const WANT = 20;   // ✏️ EDIT: how many battles it plays
    let crew = [], round = 0, res = null;
    const dismiss = () => { round++; crew.forEach(w => w.terminate()); crew = []; };
    const hire = () => { try { const w = new Worker('own-worker.js'); crew.push(w); return w; } catch (e) { return null; } };
    const verdict = p => p >= .85 ? 'Much too easy for the chess army' : p > .62 ? 'Easier for the chess army' : p >= .38 ? 'A fair fight' : p > .15 ? 'Harder for the chess army' : 'Almost impossible for the chess army';
    function test() {
      const m = O.missing(D); if (m) { GS.sfx('error'); GS.toast(m); return; }
      dismiss(); const me = round, team = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1)); res = { w: [], turns: 0, me };
      for (let k = 0; k < team; k++) {
        const w = hire(); if (!w) { res = null; GS.toast('This browser can\'t play it in the background.'); return; }
        w.onmessage = e => { if (me !== round || res.w.length >= WANT) return; res.w.push(e.data.w); res.turns += e.data.t; if (res.w.length === WANT) { dismiss(); res.me = round; GS.sfx('point'); GS.say(verdict(share_())); } drawTest(); };
        w.onerror = () => { if (me === round) { dismiss(); res = null; drawTest(); } };
        w.postMessage({ d: O.toLink(D), n: WANT, level: 'medium' });
      }
      drawTest();
    }
    const share_ = () => res.w.reduce((a, w) => a + (w === 'c' ? 1 : w === 't' ? 0 : .5), 0) / Math.max(1, res.w.length);
    function drawTest() {
      const t = $('b-test'); t.textContent = ''; t.hidden = !res; $('b-fair').hidden = !!res;
      if (!res) return;
      const n = res.w.length, done = n >= WANT, dots = make('div', 'bt-dots'), p = share_(), row = make('div', 'row');
      for (let k = 0; k < WANT; k++) dots.append(make('i', res.w[k] || ''));
      dots.setAttribute('role', 'img'); dots.setAttribute('aria-label', `The chess army won ${res.w.filter(w => w === 'c').length} of ${n} battles`);
      t.append(make('b', '', done ? verdict(p) : n ? `Playing… ${n} of ${WANT}` : 'The computer is playing it against itself…'), dots, make('small', 'muted', n ? `♟ won ${res.w.filter(w => w === 'c').length}, the enemy won ${res.w.filter(w => w === 't').length}. About ${Math.round(res.turns / n)} turns each.` : 'One block for every battle.'));
      if (done && (p < .38 || p > .62)) row.append(button('⚖ Make it fairer', () => { const g = O.gap(D, p); change(() => { const E = O.check(D); O.even(E, g.side, Math.min(20, g.pts)); D.c.forEach((c, i) => { if (E.c[i] && E.c[i] !== c) fresh.add(i); D.c[i] = E.c[i]; }); }); test(); }, 'primary'));
      row.append(button(done ? '↺ Test again' : '✖ Stop', () => { if (done) test(); else { dismiss(); res = null; drawTest(); } })); t.append(row);
    }
    stale = () => { if (res) { dismiss(); res = null; drawTest(); } };   // (the board changed: an old result says nothing)
    document.addEventListener('visibilitychange', () => { if (document.hidden && crew.length) { dismiss(); res = null; drawTest(); $('b-lucky').disabled = false; } });
    drawScale = () => {
      const p = O.points(D), a = O.chance(D), n = O.counts(D);
      $('b-c').textContent = p.c; $('b-t').textContent = p.t; $('b-bar').style.width = (n.c && n.t ? a * 100 : n.c ? 100 : n.t ? 0 : 50) + '%';
      $('b-say').textContent = !n.k ? 'Put a king on the board first.' : !n.t ? 'Now add some enemies.' : D.w !== 'all' ? 'The goal changes a lot: test it to be sure.' : 'Looks like: ' + verdict(a).toLowerCase() + '.';
    };
    $('b-fair').onclick = test;

    // ---------- surprise me ----------
    let luckyId = 0;   // (a surprise you didn't touch makes room for the next one)
    $('b-lucky').onclick = () => {
      const b = $('b-lucky'); dismiss(); res = null; drawTest(); const me = round, w = hire(); if (!w) { surprise(O.dream()); return; }
      b.disabled = true; b.textContent = '🎲 Thinking…';
      const end = d => { b.disabled = false; b.textContent = '🎲 Surprise me'; if (me === round) { dismiss(); if (d) surprise(d); } };
      w.onmessage = e => end(O.check(e.data.made)); w.onerror = () => end(O.dream()); w.postMessage({ lucky: 1 });
    };
    function surprise(d) {
      flush(); if (luckyId && id === luckyId && !past.length) list = list.filter(q => q.id !== luckyId);
      show(d); D.c.forEach((c, i) => { if (c) { const e = els.get(i); if (e && !GS.calm()) e.classList.add('hop'); } });
      dirty = true; flush(); luckyId = id; GS.sfx('level'); GS.toast(`${d.i} ${d.n}`);
    }
    return {
      card, invite, over,
      // the battle that's saved is the one on the board again
      refresh() { const n = stored(), g = store.get('cvt-game', null); if (n) ready(n); else { if (g && g.st && g.st.army === 'own') store.set('cvt-game', null); if (G.S.army === 'own') { if (now) O.load(now.d); else G.S.army = 'tanks'; } } },
      // a battle starts: keep what it is, and put an ordinary one aside that was still going
      begin() { const g = G.waiting(); if (g && g.st.army !== 'own' && g.st.ply >= 3) store.set('cvt-own-aside', store.get('cvt-game', null)); if (now) { const { d, ...more } = now; store.set('cvt-own-now', { ...more, d: O.toLink(d) }); } GS.result('own-played', 1); if (now && now.id) GS.result('own-built', 1); },
      start() { fromHash(); },
      get test() { return { D, list, now, open, show, tryIt: $('b-try').onclick, share, stroke: fn => change(fn), put, moveTo, tap, undo, redo, setTool: t => { tool = t; }, get tool() { return tool; } }; },
    };
  };
})();
