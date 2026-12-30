'use strict';
// How sudoku and cages look and how you play them. (G is the open game: G.P the puzzle, G.S what's filled in, G.sel the picked cell)
const VIEWS = {};
(() => {
  const { range, bits, digits, grid, cands, list } = PP;
  const opts = () => PAGE.opts, SIX = ['Mini · 6 × 6', 'Easy', 'Medium', 'Hard', 'Expert', 'Master'];

  function size(P) {
    const T = grid(P.n), X = range(P.n).map(c => c * 40 + (c / T.bw | 0) * 5), Y = range(P.n).map(r => r * 40 + (r / T.bh | 0) * 5);
    return { X, Y, W: X[P.n - 1] + 40, H: Y[P.n - 1] + 40 };
  }
  // the dark tray under every block
  const under = (P, geo) => { const T = grid(P.n); return T.units.slice(2 * P.n).map(u => { const x = geo.X[u[0] % P.n], y = geo.Y[u[0] / P.n | 0]; return `<rect class="tray" x="${x - 1.5}" y="${y - 1.5}" width="${T.bw * 40 + 3}" height="${T.bh * 40 + 5}" rx="9"/>`; }).join(''); };

  const lit = G => G.held || (G.sel >= 0 ? G.S.v[G.sel] : 0);
  function cell(i, G) {
    const { P, S } = G, v = S.v[i], T = grid(P.n), same = lit(G), hint = B.cls(i); let c = 'c';
    if (P.tint) c += ' t' + P.tint[i];
    if (!hint.trim() || hint === ' bad') {
      if (G.many && G.many.length > 1 ? G.many.includes(i) : i === G.sel) c += ' sel';
      else if (opts().same && same && v === same) c += ' same';
      else if (G.sel >= 0 && !G.held && !(G.many && G.many.length > 1) && T.of[i].some((u, k) => T.of[G.sel][k] === u)) c += ' peer';
    } else c += hint;
    let t = `<rect class="${c}" x="1" y="1" width="38" height="38" rx="6"/>`;
    const low = P.cages ? 3 : 0;
    if (v) t += `<text class="num${P.g[i] ? ' giv' : ''}${G.bad && G.bad.includes(i) ? ' wrong' : ''}" x="20" y="${29 + low / 2}">${v}</text>`;
    else if (G.hint && G.hint.cand && (G.hint.at.includes(i) || G.hint.see.includes(i) || G.hint.mid && G.hint.mid.includes(i))) {   // a hint shows what could go in the cells it talks about, and crosses out what can't
      const H = G.hint, no = (H.out.find(o => o[0] === i) || [0, 0])[1], yes = H.notes || (H.d ? 1 << H.d - 1 : 0);
      for (const d of digits(H.cand[i])) t += `<text class="note${no >> d - 1 & 1 ? ' no' : yes >> d - 1 & 1 ? ' yes' : ''}" x="${20 + ((d - 1) % 3 - 1) * 11.5}" y="${13 + low + ((d - 1) / 3 | 0) * (P.cages ? 10.5 : 11.5)}">${d}</text>`;
    } else if (S.n[i]) {
      const three = P.n > 4 ? 3 : 2;
      for (const d of digits(S.n[i])) { const x = 20 + ((d - 1) % three - (three - 1) / 2) * 11.5, y = 13 + low + ((d - 1) / three | 0) * (P.cages ? 10.5 : 11.5); t += (same === d && opts().same ? `<rect class="notelit" x="${x - 5}" y="${y - 9}" width="10" height="11.5" rx="3"/>` : '') + `<text class="note${same === d ? ' on' : ''}" x="${x}" y="${y}">${d}</text>`; }
    }
    return t;
  }

  // put a number (or a note) in a cell. The same number again takes it out
  function put(G, i, d) {
    const { P, S } = G; if (P.g[i] || G.done) return;
    if (G.notes) { if (S.v[i]) return; PAGE.change([[i, null, S.n[i] ^ 1 << d - 1]], 'note'); return; }
    if (S.v[i] === d) { PAGE.change([[i, 0, null]], 'off'); return; }
    const list = [[i, d, 0]];
    if (opts().clean) for (const j of grid(P.n).peers[i]) if (S.n[j] >> d - 1 & 1) list.push([j, null, S.n[j] & ~(1 << d - 1)]);
    PAGE.change(list, 'place', i);
  }
  function digit(d, G) {
    if (!d) return erase(G);
    if (d > G.P.n || G.done) return;
    if (G.many && G.many.length > 1) {   // several cells picked by dragging: a note in all of them
      const free = G.many.filter(i => !G.S.v[i]), b = 1 << d - 1, all = free.every(i => G.S.n[i] & b); if (free.length) PAGE.change(free.map(i => [i, null, all ? G.S.n[i] & ~b : G.S.n[i] | b]), 'note'); return;
    }
    if (G.held || G.sel < 0 || G.P.g[G.sel]) { G.held = G.held === d ? 0 : d; if (G.held) G.sel = -1; PAGE.tell(G.held ? `Now tap the cells where a ${d} goes. Tap ${d} again to stop.` : ''); PAGE.redraw(); } else put(G, G.sel, d);
  }
  function erase(G) {
    const l = (G.many && G.many.length > 1 ? G.many : [G.sel]).filter(i => i >= 0 && !G.P.g[i] && (G.S.v[i] || G.S.n[i])); if (l.length) PAGE.change(l.map(i => [i, 0, 0]), 'off');
  }

  const numbers = {
    size, under, cell, digit, erase, ring: true, keysHelp: 'Type a number, N turns notes on, Backspace erases.',
    down(i, G) {
      if (G.held && !G.P.g[i] && (!G.S.v[i] || G.S.v[i] === G.held)) { put(G, i, G.held); return; }
      if (G.held && G.S.v[i]) { G.held = G.S.v[i]; PAGE.redraw(); return; }
      G.many = null; G.sel = i; PAGE.redraw(); GS.tone(520, .03, 'triangle', .03);
    },
    drag(i, G) { if (G.held) { if (G.notes && !G.S.v[i] && !(G.S.n[i] >> G.held - 1 & 1)) put(G, i, G.held); return; } G.many = G.many || [G.sel]; if (!G.many.includes(i)) G.many.push(i); PAGE.redraw(); },
    moved(G) { G.many = null; if (G.held) { G.held = 0; } },
    key(k, G) {
      if (/^[1-9]$/.test(k)) { if (+k <= G.P.n) digit(+k, G); return true; }
      if (k === 'Backspace' || k === 'Delete' || k === '0' || k === ' ') { erase(G); return true; }
      if (k === 'n') { PAGE.toggleNotes(); return true; }
    },
    label(i, G) { const v = G.S.v[i], n = G.S.n[i], g = G.P.cages && G.P.cages.find(g => g[1].includes(i)); return B.where(i) + (v ? v + (G.P.g[i] ? ', fixed' : '') : n ? 'notes ' + list(digits(n)) : 'empty') + (g ? `. Cage of ${g[1].length} makes ${g[0]}` : '') + '.'; },
    pad(G) {
      const left = range(G.P.n).map(d => G.P.n - G.S.v.filter(v => v === d + 1).length);
      return `<div class="numpad n${G.P.n}${G.notes ? ' notes' : ''}">` + left.map((n, k) => `<button class="npk${G.held === k + 1 ? ' on' : ''}${n < 1 ? ' full' : ''}" data-d="${k + 1}" aria-label="${k + 1}, ${n} left"${G.held === k + 1 ? ' aria-pressed="true"' : ''}><b>${k + 1}</b><small>${n > 0 ? n : '✓'}</small></button>`).join('') + '<button class="npk rub" data-d="0" aria-label="Erase"><b>✕</b><small>Erase</small></button></div>';
    },
    // which finished rows, columns and blocks should do a little wave now?
    waves(i, G) { const T = grid(G.P.n); return T.of[i].map(u => T.units[u]).filter(u => u.every(j => G.S.v[j] === G.P.sol[j])); },
    fillNotes(G) { const c = cands(G.P, { v: G.S.v, x: G.S.x }); PAGE.change(range(c.length).filter(i => !G.S.v[i]).map(i => [i, null, c[i]]), 'note'); },
    notesFor: st => st.out,
    dress(st, G) { if (st.out) st.cand = cands(G.P, G.S); }
  };

  VIEWS.sudoku = { ...numbers, name: 'Sudoku', color: '#1557ff', edge: '#0d3f8f', line: 'Every row, column and block gets each number once', levels: SIX, dayUp: 1, notes: true, print: true,
    lesson: 'Every row, every column and every block of 4 gets the numbers 1, 2, 3 and 4. Each one just once.' };

  // ---- cages: colors so that neighbors look different, a dashed line around each and its sum in the corner ----
  function tint(P) {
    if (P.tint) return; const n = P.n, own = []; P.cages.forEach((g, a) => g[1].forEach(i => { own[i] = a; })); const col = [];
    P.cages.forEach((g, a) => { const near = new Set(g[1].flatMap(i => [i % n ? i - 1 : -1, i % n < n - 1 ? i + 1 : -1, i - n, i + n]).map(j => own[j]).filter(b => b !== undefined && b !== a).map(b => col[b])); col[a] = [a % 5, 0, 1, 2, 3, 4].find(c => !near.has(c)) || 0; });
    Object.defineProperty(P, 'tint', { value: own.map(a => col[a]), enumerable: false });   // (not saved)
  }
  function fence(G, geo) {
    const P = G.P, n = P.n, own = [], E = 3.2; P.cages.forEach((g, a) => g[1].forEach(i => { own[i] = a; }));
    const same = (r, c, a) => r >= 0 && c >= 0 && r < n && c < n && own[r * n + c] === a; let d = '';
    for (let i = 0; i < n * n; i++) {
      const r = i / n | 0, c = i % n, a = own[i], x = geo.X[c], y = geo.Y[r];
      for (const s of [-1, 1]) {
        if (!same(r + s, c, a)) { const Yy = s < 0 ? y + E : y + 40 - E, L = same(r, c - 1, a), R = same(r, c + 1, a); d += `M${L ? same(r + s, c - 1, a) ? geo.X[c - 1] + 40 - E : x : x + E} ${Yy}H${R ? same(r + s, c + 1, a) ? geo.X[c + 1] + E : geo.X[c + 1] : x + 40 - E}`; }
        if (!same(r, c + s, a)) { const Xx = s < 0 ? x + E : x + 40 - E, A = same(r - 1, c, a), Z = same(r + 1, c, a); d += `M${Xx} ${A ? same(r - 1, c + s, a) ? geo.Y[r - 1] + 40 - E : y : y + E}V${Z ? same(r + 1, c + s, a) ? geo.Y[r + 1] + E : geo.Y[r + 1] : y + 40 - E}`; }
      }
    }
    return `<path class="fence" d="${d}"/>` + P.cages.map(([sum, cells]) => { const x = geo.X[cells[0] % n], y = geo.Y[cells[0] / n | 0], w = sum > 9 ? 13 : 7.5; return `<rect class="sumbg t${P.tint[cells[0]]}" x="${x + 1.5}" y="${y + 1.5}" width="${w + 2}" height="11" rx="3"/><text class="sum" x="${x + 2.5}" y="${y + 10.6}">${sum}</text>`; }).join('');
  }
  VIEWS.cages = { ...numbers, name: 'Cages', color: '#d9480f', edge: '#8a2c06', line: 'Sudoku where the colored cages add up', levels: SIX, dayUp: 1, notes: true, print: true,
    size(P) { tint(P); return size(P); }, over: fence,
    lesson: 'Every row, column and block gets 1, 2, 3 and 4. And the numbers in a colored cage add up to the little number in its corner.' };
})();
