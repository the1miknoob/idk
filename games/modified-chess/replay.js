// Hints (the computer shows you a good move and says why) and looking back at a battle, with the turning point marked.
(function () {
  'use strict';
  window.CVT_REPLAY = function (G) {
    const { $ } = G, R = window.CVT, O = window.CVTOwn, N = R.N;
    const make = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
    const button = (text, fn, cls) => { const b = make('button', 'btn' + (cls ? ' ' + cls : ''), text); b.type = 'button'; b.onclick = fn; return b; };
    const low = t => R.PIECE[t].toLowerCase(), nameOf = u => u.s === 'c' ? low(u.t || 'p') : R.TANKS[u.k].name.replace(/ \d$/, ''), and = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0];
    // ---------- a hint ----------
    const btn = $('hint'), square = i => $('squares').querySelector(`[data-i="${i}"]`);
    let hint = null, box = null;
    function clear() { if (!hint) return; hint = null; if (box) box.remove(); box = null; $('squares').querySelectorAll('.hint-a, .hint-b').forEach(e => e.classList.remove('hint-a', 'hint-b')); }
    // why this move is good, in a few words
    function why(st, a) {
      const c = a.side === 'c', me = st.cells[a.from], { st: n, ev } = R.apply(st, a), side = a.side, foe = c ? 'an enemy' : 'you';
      if (a.kind === 'pass' || a.kind === 'wait' || !me) return 'Nobody can do anything useful. Just wait.';
      const who = `Your ${nameOf(me)}`, seen = s => c && G.hidden(s), names = list => and([...new Set(list.map(d => 'the ' + (d.unit.k === 'agent' ? 'double agent' : nameOf(d.unit))))]);
      if (n.over && n.over.winner === side) return `${who} can win the battle right now!`;
      const hot = s => c ? R.danger(s) : new Set(), h0 = c ? hot({ ...st, turn: 'c' }) : null, h1 = c ? hot({ ...n, turn: 'c' }) : null, king = c && st.cells.findIndex(u => u && u.s === 'c' && u.t === 'k'), k2 = c && n.cells.findIndex(u => u && u.s === 'c' && u.t === 'k');
      const was = c && h0.has(a.from), safe = c && !h1.has(a.to), end = was && safe ? ' And it gets out of danger.' : '';
      if (c && king >= 0 && h0.has(king) && k2 >= 0 && !h1.has(k2)) return `Your king is in danger. This makes him safe${ev.destroyed.length ? ` and knocks out ${names(ev.destroyed)}` : ''}.`;
      if (ev.promoted) return 'The pawn turns into a new piece!';
      if (ev.destroyed.length) return `${who} can knock out ${names(ev.destroyed)}.${end}`;
      if (ev.damaged.length) return `${who} can hit ${names(ev.damaged)}: ${ev.damaged[0].unit.hp} left after that.${end}`;
      if (ev.castled) return 'The king hides behind the rook. That\'s castling.';
      const D = st.army === 'own' && O.def ? O.def : {};
      if (c && D.w === 'escape' && me.t === 'k' && a.to % N > a.from % N) return 'One row closer to the top.';
      if (!c && a.kind !== 'move') return `${who}: use what it's best at.`;
      const next = R.actionsFrom({ ...n, turn: side, over: null }, a.to).filter(b => c ? b.kind === 'attack' && !seen(b.to) : (b.hits || []).length || b.kind === 'crush').flatMap(b => c ? [n.cells[b.to]] : (b.hits || [b.to]).map(q => n.cells[q])).filter(Boolean);
      if (next.length) return `${was && safe ? `${who} gets out of danger, and from` : 'From'} there ${was && safe ? 'it' : 'your ' + nameOf(me)} can hit ${and([...new Set(next.map(u => 'the ' + nameOf(u)))].slice(0, 2))} next.`;
      if (was && safe) return `${who} can be hit where it stands. This square is safe.`;
      if (c && me.t === 'p') return safe ? 'A safe step forward. Pawns make room for the big pieces.' : 'This pawn opens the way for bigger pieces.';
      return safe ? `${who} gets a better place, and nobody can hit it there.` : `${who} comes closer. Keep an eye on it: ${foe} can hit it there.`;
    }
    function show() {
      if (G.busy || G.tut || !G.st || G.st.over || !G.human(G.st.turn) || view) return;
      if (hint) { clear(); return; }
      const st = G.st; btn.disabled = true; btn.textContent = '💡 …';
      setTimeout(() => {   // (so the button can say it's thinking first)
        btn.textContent = '💡 Hint'; btn.disabled = false; if (G.st !== st || G.busy) return;
        const a = R.bestAction(st, G.S.level === 'easy' ? 'medium' : 'hard'); if (!a) return;
        hint = { st, a }; const text = why(st, a), to = a.hits && a.kind !== 'move' ? a.hits[0] : a.to; const A = square(a.from), B = square(to); if (A) A.classList.add('hint-a'); if (B) B.classList.add('hint-b');
        box = make('div', 'hint-box' + (G.toScreen(to >= 0 ? to : 0).row > 3 ? ' up' : '')); box.setAttribute('role', 'status'); box.append(make('p', '', '💡 ' + text));
        const row = make('div', 'row'); row.append(button('▶ Do it', () => { clear(); G.stop(); G.perform(a); }, 'primary'), button('✕ I\'ll try myself', clear)); box.append(row); $('board').append(box); GS.sfx('point'); GS.result('mc-hint', 1);
      }, 40);
    }
    btn.onclick = show;
    // ---------- looking back ----------
    let view = null;   // { all: the states, texts, vals, k, turn: the turning point }
    const bar = make('div', 'look-bar'), graph = make('canvas'), slider = make('input'), text = make('p', 'look-text'), btns = make('div', 'row'), wrap = make('div', 'look-graph');
    slider.type = 'range'; slider.min = 0; slider.setAttribute('aria-label', 'Move through the battle'); bar.hidden = true; graph.setAttribute('aria-hidden', 'true'); wrap.append(graph, slider); bar.append(wrap, text, btns); document.querySelector('#stage .frame').after(bar);
    let timer = 0;
    const playB = button('▶ Play', () => { if (timer) { stop(); return; } if (view.k === view.all.length - 1) go(0); timer = setInterval(() => { if (!view || view.k >= view.all.length - 1) { stop(); return; } go(view.k + 1); }, 750); playB.textContent = '⏸ Stop'; });
    const stop = () => { clearInterval(timer); timer = 0; playB.textContent = '▶ Play'; };
    const back = button('◀', () => { stop(); go(view.k - 1); }, 'icon-btn'), on = button('▶', () => { stop(); go(view.k + 1); }, 'icon-btn'), flag = button('🚩 Turning point', () => { stop(); go(view.turn); }), again = button('↻ Try again from here', () => retry(), 'gold'), quit = button('✕', () => close(), 'icon-btn');
    back.setAttribute('aria-label', 'One move back'); on.setAttribute('aria-label', 'One move on'); quit.setAttribute('aria-label', 'Stop looking back'); btns.append(back, on, playB, flag, again, quit); on.className = back.className = 'btn step';  quit.className = 'btn step';
    slider.oninput = () => { stop(); go(+slider.value); };
    addEventListener('keydown', e => { if (!view || e.target.tagName === 'INPUT') return; if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') { stop(); go(view.k - 1); e.preventDefault(); } if (e.key === 'ArrowRight') { stop(); go(view.k + 1); e.preventDefault(); } });
    function start() {
      clear(); const hist = G.hist, end = G.st, mine = G.S.side === 't' ? -1 : 1; if (!hist.length) return;
      const all = hist.map(h => h.st).concat(end), logs = hist.map(h => h.log).concat([G.log]), moves = hist.map(h => h.lastMove).concat(G.lastMove);
      const texts = logs.map((l, k) => k ? l.slice(0, Math.max(0, l.length - logs[k - 1].length)).map(e => e.text || e[0]).filter(Boolean).reverse().join(' ') : '');
      const v0 = R.evaluate({ ...all[0], over: null }), vals = all.map(s => 1 / (1 + Math.exp(-mine * (R.evaluate({ ...s, over: null }) - v0) / 700))); if (end.over && end.over.winner !== 'draw') vals[vals.length - 1] = (end.over.winner === 'c') === (mine === 1) ? 1 : 0;
      // the turning point: the turn that changed the most, for the side that won in the end
      const up = vals[vals.length - 1] >= .5 ? 1 : -1; let turn = 1, top = -9; for (let k = 2; k < vals.length - 1; k++) { const d = (vals[k] - vals[k - 2]) * up; if (d > top + .005) { top = d; turn = k; } }
      view = { all, logs, moves, texts, vals, up, turn: Math.min(turn, all.length - 1), k: 0, end, log: G.log, last: G.lastMove }; slider.max = all.length - 1; $('overlay').classList.remove('show'); document.body.classList.add('looking'); $('clicks').inert = true; bar.hidden = false; paint(); go(view.turn); $('stage').scrollIntoView({ block: 'nearest' }); slider.focus({ preventScroll: true }); GS.result('mc-look', 1);
    }
    function go(k) {
      if (!view) return; view.k = k = Math.max(0, Math.min(view.all.length - 1, k)); G.stop(); G.st = view.all[k]; G.lastMove = view.moves[k] || null; G.render(); slider.value = k;
      const t = Math.ceil(k / 2), who = k ? `Turn ${t}. ` : 'The start. '; text.textContent = ''; if (k === view.turn) text.append(make('b', '', view.up > 0 ? '🚩 From here it went your way. ' : '🚩 Here it went wrong. ')); text.append(who + ((k === view.turn ? view.texts[k - 1] + ' ' : '') + (view.texts[k] || (k ? 'A quiet move.' : 'Everybody is ready.'))).trim()); slider.setAttribute('aria-valuetext', text.textContent);
      flag.disabled = k === view.turn; back.disabled = !k; on.disabled = k === view.all.length - 1; again.disabled = k === view.all.length - 1 && !!view.end.over; paint();
    }
    function paint() {   // the line: high is good for you
      const w = graph.clientWidth, h = graph.clientHeight, q = Math.min(2, devicePixelRatio || 1); if (!w || !view) return; graph.width = w * q; graph.height = h * q; const g = graph.getContext('2d'), css = getComputedStyle(document.body), n = view.vals.length - 1 || 1, X = k => 8 + (w - 16) * k / n, Y = v => 4 + (h - 8) * (1 - v); g.scale(q, q);
      g.fillStyle = css.getPropertyValue('--surface-2'); g.beginPath(); g.roundRect(0, 0, w, h, 9); g.fill(); g.fillStyle = '#3fb56155'; g.beginPath(); g.moveTo(X(0), Y(.5)); view.vals.forEach((v, k) => g.lineTo(X(k), Math.min(Y(v), Y(.5)))); g.lineTo(X(n), Y(.5)); g.fill(); g.fillStyle = '#e5484d55'; g.beginPath(); g.moveTo(X(0), Y(.5)); view.vals.forEach((v, k) => g.lineTo(X(k), Math.max(Y(v), Y(.5)))); g.lineTo(X(n), Y(.5)); g.fill();
      g.strokeStyle = css.getPropertyValue('--text'); g.lineWidth = 2; g.lineJoin = 'round'; g.beginPath(); view.vals.forEach((v, k) => g.lineTo(X(k), Y(v))); g.stroke(); g.fillStyle = '#e29a00'; g.fillRect(X(view.turn) - 1.5, 2, 3, h - 4); g.beginPath(); g.moveTo(X(view.turn), 2); g.lineTo(X(view.turn) + 13, 7.5); g.lineTo(X(view.turn), 13); g.fill(); g.fillStyle = css.getPropertyValue('--accent'); g.beginPath(); g.arc(X(view.k), Y(view.vals[view.k]), 6, 0, 7); g.fill();
    }
    addEventListener('resize', () => paint());
    function leave() { stop(); view = null; bar.hidden = true; $('clicks').inert = false; document.body.classList.remove('looking'); }
    function close() { if (!view) return; const v = view; G.st = v.end; G.lastMove = v.last; leave(); G.render(); if (v.end.over) { $('overlay').classList.add('show'); const b = $('card').querySelector('button'); if (b) b.focus({ preventScroll: true }); } }
    function retry() {   // carry on playing from the state on the board
      let k = view.k; while (k > 0 && (view.all[k].over || !G.human(view.all[k].turn))) k--;
      const v = view, h = G.hist; leave(); G.stop(); G.st = v.all[k]; G.hist = h.slice(0, k); G.setLog(v.logs[k].slice()); G.lastMove = v.moves[k] || null; if (G.mode && G.mode.undo) G.mode.undo(); $('overlay').classList.remove('show'); G.addLog('↻ Another try from here', G.st.turn); G.render(); G.save(); G.next(); GS.result('mc-retry', 1);
    }
    return { show, clear, start, close, why, fresh() { if (hint && hint.st !== G.st) clear(); btn.disabled = !!(G.busy || G.tut || !G.st || G.st.over || !G.human(G.st.turn) || view); }, leave() { if (view) leave(); }, button: () => button('🎥 Look back', start), get view() { return view; }, get hint() { return hint; } };
  };
})();
