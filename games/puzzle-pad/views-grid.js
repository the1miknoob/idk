'use strict';
// How mines, lamps, binary and hidden pictures look and how you play them
(() => {
  const { range, near } = PP, S40 = (w, h) => ({ X: range(w).map(c => c * 40), Y: range(h).map(r => r * 40), W: w * 40, H: h * 40 });
  const touch = matchMedia('(pointer: coarse)').matches, tray = (P, g) => `<rect class="tray" x="-3" y="-3" width="${g.W + 6}" height="${g.H + 9}" rx="9"/>`;
  const modes = VIEWS.modes = (G, list) => `<div class="modes">${list.map(([icon, name], i) => `<button class="tool${(G.tool || 0) === i ? ' on' : ''}" data-d="${i}" aria-pressed="${(G.tool || 0) === i}">${icon}<small>${name}</small></button>`).join('')}</div>`;
  const pickTool = (d, G) => { G.tool = d; GS.sfx('click'); PAGE.redraw(); }, FIVE = ['Easy', 'Medium', 'Hard', 'Expert', 'Master'];

  // ---- mines ----
  const flags = G => G.S.v.filter(x => x > 1).length;
  const flag = (i, G) => { const v = G.S.v[i]; if (!v || v === 2) PAGE.change([[i, v ? 0 : 2, null]], v ? 'off' : 'place', -1); };
  function dig(list, G) {   // open cells. A mine is no drama here: it gets marked and you go on
    const out = [], hit = list.filter(i => G.P.sol[i]);
    if (hit.length && G.mode === 'learn') { GS.sfx('error'); PAGE.tell('Careful, that could be a mine. Look at the yellow cells.'); return; }
    for (const i of list) if (G.P.sol[i]) out.push([i, 3, null]); else PP.flood(G.P, G.S.v, i).forEach(a => { if (G.S.v[a] !== 1) out.push([a, 1, null]); });
    if (hit.length) { G.slips++; GS.tone(110, .3, 'sawtooth', .12, 0, 50); GS.buzz(60); PAGE.tell('That was a mine. It’s marked now, so you can go on.'); }
    if (PAGE.change(out, hit.length ? null : 'place', -1) && out.length > 1) B.wave(out.map(o => o[0]), list[0], 26);
  }
  VIEWS.mines = {
    name: 'Mines', color: '#c2334d', edge: '#7d1a2d', line: 'Find every mine. You never have to guess', levels: FIVE, tiny: 5,
    lesson: 'Some closed cells hide a mine. A number says how many mines touch that cell, corners too. Open every cell that’s safe.',
    keysHelp: 'Space opens a cell, F puts a flag.',
    size: P => S40(P.w, P.h), under: tray, tapFlag: true,
    cell(i, G) {
      const v = G.S.v[i], h = B.cls(i); if (v === 1) { const n = PP.minesAt(G.P, i); return `<rect class="c${h}" x="1" y="1" width="38" height="38" rx="5"/>` + (n ? `<text class="mn m${n}" x="20" y="30">${n}</text>` : ''); }
      if (v === 3) return `<rect class="c bad" x="1" y="1" width="38" height="38" rx="5"/><g class="bomb"><path d="M20 7v26M7 20h26M11 11l18 18M29 11L11 29"/><circle cx="20" cy="20" r="8.5"/><circle cx="17" cy="17" r="2.4" class="glint"/></g>`;
      return `<rect class="ke${h}" x="1.5" y="4" width="37" height="35" rx="7"/><rect class="kt${h}" x="1.5" y="1.5" width="37" height="33" rx="7"/>` + (v === 2 ? '<path class="pole" d="M14 8v21"/><path class="flag" d="M15 8l14 6.5L15 21z"/>' : '');
    },
    tap(i, G, s) {
      const v = G.S.v[i]; if (v === 1) { const c = near(G.P.w, G.P.h, 1)[i], f = c.filter(a => G.S.v[a] > 1).length, o = c.filter(a => !G.S.v[a]); if (o.length && f === PP.minesAt(G.P, i)) dig(o, G); return; }
      if (s.alt || G.tool === 1 || v === 2) flag(i, G); else if (!v) dig([i], G);
    },
    hold: flag, digit: pickTool, start: G => G.P.start,
    key(k, G) { if (G.sel < 0) return; if (k === ' ' || k === 'Enter') { VIEWS.mines.tap(G.sel, G, {}); return true; } if (k === 'f') { flag(G.sel, G); return true; } },
    pad: G => modes(G, [['👆', 'Open'], ['🚩', `Flag · ${Math.max(0, G.P.m - flags(G))} left`]]),
    doPut: (st, G) => st.put.flatMap(([i, v]) => v === 1 ? PP.flood(G.P, G.S.v, i).map(a => [a, 1, null]) : [[i, v, null]]),
    tell: st => st.put[0][1] === 1 ? 'Tap the yellow cells to open them.' : touch ? `Hold your finger on ${st.put.length > 1 ? 'each one' : 'it'} to put a flag.` : `Right-click ${st.put.length > 1 ? 'each one' : 'it'} to put a flag.`,
    label: (i, G) => B.where(i) + ['closed', PP.minesAt(G.P, i) || 'empty', 'flag', 'mine'][G.S.v[i]]
  };

  // ---- lamps ----
  const bulb = '<path class="glow" d="M20 2.5v4M20 33.5v4M2.5 20h4M33.5 20h4M7.6 7.6l3 3M29.4 29.4l3 3M7.6 32.4l3-3M29.4 10.6l3-3"/><circle cx="20" cy="20" r="10.5" class="bulb"/><circle cx="16.6" cy="16.4" r="3" class="shine"/>';
  const cycle = (i, G, to) => { const v = G.S.v[i]; PAGE.change([[i, to === undefined ? (v + 1) % 3 : v === to ? 0 : to, null]], to === undefined && v === 2 || v === to ? 'off' : 'place', i); };
  VIEWS.lamps = {
    name: 'Lamps', color: '#b56a00', edge: '#744200', line: 'Light up the whole room', levels: FIVE, tiny: 9, cycle: true, print: true,
    lesson: 'Light every cell. A lamp shines along its row and column until a wall. No lamp may shine on another. A number says how many lamps touch that wall.',
    keysHelp: 'Space puts a lamp, X a dot.',
    size: P => S40(P.w, P.h), under: tray,
    cell(i, G) {
      if (!i) G.L = PP.light(G.P, G.S.v); const g = G.P.g[i], h = B.cls(i), v = G.S.v[i];
      if (g >= 0) { const k = g < 5 ? near(G.P.w, G.P.h)[i].filter(a => G.S.v[a] === 1).length : 0; return `<rect class="wall${h}" x="0" y="0" width="40" height="40" rx="4"/>` + (g < 5 ? `<text class="wn${k === g ? ' ok' : k > g ? ' over' : ''}" x="20" y="30">${g}</text>` : ''); }
      return `<rect class="c${G.L[i] ? ' lit' : ''}${v === 1 && G.L[i] > 1 ? ' clash' : ''}${h}" x="1" y="1" width="38" height="38" rx="5"/>` + (v === 1 ? bulb : v === 2 ? '<circle class="dot" cx="20" cy="20" r="4"/>' : '');
    },
    tap(i, G, s) { if (G.P.g[i] >= 0) return; if (s.alt) cycle(i, G, 2); else if (!G.tool) cycle(i, G); },
    down(i, G, s) { if (G.tool === 1 && !s.alt && G.P.g[i] < 0) { G.paint = G.S.v[i] === 2 ? 0 : 2; PAGE.change([[i, G.paint, null]], 'note'); } },
    drag(i, G) { if (G.tool === 1 && G.P.g[i] < 0 && G.S.v[i] !== 1) PAGE.change([[i, G.paint, null]], 'note'); },
    digit: pickTool, pad: G => modes(G, [['💡', 'Lamp'], ['<i class="dotic"></i>', 'Dot: no lamp']]),
    key(k, G) { if (G.sel < 0 || G.P.g[G.sel] >= 0) return; if (k === ' ' || k === 'Enter') { cycle(G.sel, G, 1); return true; } if (k === 'x') { cycle(G.sel, G, 2); return true; } },
    tell: st => st.put[0][1] === 1 ? 'Tap it once.' : 'Tap twice for a dot.', full: G => G.L.every((x, i) => x || G.P.g[i] >= 0),
    label: (i, G) => { const g = G.P.g[i]; return B.where(i) + (g >= 0 ? 'wall' + (g < 5 ? ', needs ' + g : '') : ['', 'lamp', 'dot'][G.S.v[i]] + (G.L[i] ? ' lit' : ' dark')); }
  };

  // ---- binary: suns and moons ----
  const sun = '<circle cx="20" cy="18" r="6" fill="#fff"/><path d="M20 7.5v2.6M20 25.9v2.6M9.5 18h2.6M27.9 18h2.6M12.6 10.6l1.8 1.8M25.6 23.6l1.8 1.8M12.6 25.4l1.8-1.8M25.6 12.4l1.8-1.8" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>', moon = '<path d="M23.5 9.2a9.4 9.4 0 1 0 5.6 13.2 7.8 7.8 0 0 1-5.6-13.2z" fill="#fff"/>';
  const trio = (v, i, n) => { const x = i % n, y = i / n | 0, a = v[i], at = (p, q) => p >= 0 && q >= 0 && p < n && q < n && v[q * n + p] === a; return a && ([[1, 0], [0, 1]].some(([dx, dy]) => [-2, -1, 0].some(k => [0, 1, 2].every(j => at(x + (k + j) * dx, y + (k + j) * dy))))); };
  VIEWS.binary = {
    name: 'Suns and moons', color: '#0f7f86', edge: '#07484d', line: 'Never three of the same in a row', levels: FIVE, cycle: true, print: true, tiny: 3,
    lesson: 'Fill the board with suns and moons. Never three of the same side by side, and every row and column has as many suns as moons.',
    keysHelp: '1 puts a sun, 2 a moon.',
    size: P => S40(P.n, P.n), under: tray,
    cell(i, G) {
      const v = G.S.v[i], giv = G.P.g[i], h = B.cls(i), c = trio(G.S.v, i, G.P.n) ? ' clash' : '';
      return `<rect class="c${giv ? ' fix' : ''}${c}${h}" x="1" y="1" width="38" height="38" rx="5"/>` + (v ? `<rect x="5" y="7" width="30" height="29" rx="8" fill="${v === 1 ? '#a86a00' : '#27407f'}"/><rect x="5" y="4" width="30" height="28.5" rx="8" fill="${v === 1 ? '#f5a800' : '#4a72e0'}"/>` + (v === 1 ? sun : moon) + (giv ? '<circle cx="30" cy="8.5" r="2" fill="#fff" opacity=".8"/>' : '') : '');
    },
    tap(i, G, s) { if (!G.P.g[i]) cycle(i, G, s.alt ? 2 : undefined); },
    drag(i, G, s) { if (G.P.g[s.i] || G.P.g[i]) return; if (!s.val) { s.val = (G.S.v[s.i] + 1) % 3; PAGE.change([[s.i, s.val, null]], 'place', s.i); } PAGE.change([[i, s.val, null]], 'place', i); },
    key(k, G) { if (G.sel < 0 || G.P.g[G.sel]) return; const d = { 1: 1, 2: 2, 0: 0, Backspace: 0, Delete: 0 }[k]; if (d !== undefined) { PAGE.change([[G.sel, d, null]], 'place', G.sel); return true; } if (k === ' ' || k === 'Enter') { cycle(G.sel, G); return true; } },
    tell: st => st.put[0][1] === 1 ? 'Tap once for a sun.' : 'Tap twice for a moon.', full: G => G.S.v.every(x => x),
    waves(i, G) { const n = G.P.n; return PP.linesOf(n).filter(l => l.includes(i) && l.every(j => G.S.v[j] === G.P.sol[j])); },
    label: (i, G) => B.where(i) + ['empty', 'sun', 'moon'][G.S.v[i]] + (G.P.g[i] ? ', fixed' : '')
  };

  // ---- hidden pictures ----
  const COLORS = VIEWS.COLORS = { k: '#2c3247', w: '#f4f1e8', s: '#8f9ab3', r: '#e0364f', o: '#f58220', y: '#ffc933', g: '#46b04a', d: '#1f7a43', c: '#5cc8f2', b: '#2e6be6', v: '#8a4fd8', p: '#f77fb0', n: '#9a5b34' };
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  const runs = a => { const c = []; let n = 0; for (const x of a.concat(0)) if (x === 1) n++; else if (n) { c.push(n); n = 0; } return c; };
  const rowOf = (P, r) => range(P.w).map(c => r * P.w + c), colOf = (P, c) => range(P.h).map(r => r * P.w + c);
  function paint(i, G, s) {
    const S = G.S, was = s.from; if (S.v[i] !== was && i !== s.i) return; const list = [[i, s.val, null]]; if (!PAGE.change(list, s.val === 1 ? 'place' : s.val ? 'note' : 'off', i)) return; if (G.done) return;
    G.join = true; if (PAGE.opts.cross && s.val === 1) for (const [l, c] of [[rowOf(G.P, i / G.P.w | 0), G.P.R[i / G.P.w | 0]], [colOf(G.P, i % G.P.w), G.P.C[i % G.P.w]]]) { const t = l.map(j => S.v[j]); if (same(runs(t), c)) PAGE.change(l.filter(j => !S.v[j]).map(j => [j, 2, null]), null, -1); }
  }
  VIEWS.picture = {
    name: 'Hidden pictures', color: '#b03a8c', edge: '#6b1f54', line: 'The numbers draw a picture', levels: ['5 × 5', '10 × 10', '15 × 15', '20 × 20'], print: true,
    lesson: 'The numbers tell how many cells in that row or column are filled, side by side. Two numbers mean two blocks with a gap between them.',
    keysHelp: 'Space fills a cell, X crosses it out.',
    size(P) {
      const gap = P.w > 5 ? 5 : 0, w = c => c.reduce((a, x) => a + (x > 9 ? 36 : 24), 0), X = range(P.w).map(c => c * 40 + (c / 5 | 0) * gap), Y = range(P.h).map(r => r * 40 + (r / 5 | 0) * gap);
      return { X, Y, W: X[P.w - 1] + 40, H: Y[P.h - 1] + 40, left: Math.max(40, ...P.R.map(w)) + 12, top: Math.max(1, ...P.C.map(c => c.length)) * 28 + 8 };
    },
    under: tray, max: 56,
    cell(i, G) {
      const v = G.S.v[i], P = G.P, x = i % P.w, y = i / P.w | 0; if (G.done) { const c = P.art[y][x], w = x % 5 === 4 && x < P.w - 1 && P.w > 5 ? 46 : 41, h = y % 5 === 4 && y < P.h - 1 && P.w > 5 ? 46 : 41; return `<rect class="${c === '.' ? 'sky' : 'px'}" width="${w}" height="${h}"${c === '.' ? '' : ` style="fill:${COLORS[c]}"`}/>`; }
      return `<rect class="c${B.cls(i)}${G.sel >= 0 && B.keys && (G.sel % P.w === x || (G.sel / P.w | 0) === y) ? ' peer' : ''}" x="1" y="1" width="38" height="38" rx="4"/>` + (v === 1 ? '<rect class="ink" x="3" y="3" width="34" height="34" rx="6"/>' : v === 2 ? '<path class="cross" d="M14 14l12 12M26 14L14 26"/>' : '');
    },
    clue(i, G, geo) {
      const P = G.P, row = i < P.h, k = row ? i : i - P.h, c = row ? P.R[k] : P.C[k], cells = row ? rowOf(P, k) : colOf(P, k), ok = same(runs(cells.map(j => G.S.v[j])), c), h = G.hint && G.hint.line, on = h && !!h.row === row && h.k === k || G.sel >= 0 && (row ? G.sel / P.w | 0 : G.sel % P.w) === k;
      let t = row ? `<rect class="cbg${on ? ' on' : ''}" x="${3 - geo.left}" y="-18.5" width="${geo.left - 7}" height="37" rx="6"/>` : `<rect class="cbg${on ? ' on' : ''}" x="-18.5" y="${3 - geo.top}" width="37" height="${geo.top - 7}" rx="6"/>`, p = 8;
      for (const n of (c.length ? c : [0]).slice().reverse()) { const w = n > 9 ? 36 : 24; if (row) { t += `<text class="cl${ok ? ' ok' : ''}" x="${-p - w / 2 + 1}" y="9">${n}</text>`; p += w; } else { t += `<text class="cl${ok ? ' ok' : ''}" x="0" y="${-p - 4}">${n}</text>`; p += 28; } }
      return t;
    },
    down(i, G, s) { if (s.alt) s.tool = 1; const t = s.tool || G.tool || 0; s.from = G.S.v[i]; s.val = t ? (s.from === 2 ? 0 : 2) : s.from === 1 ? 0 : 1; s.last = i; G.join = false; G.sel = -1; paint(i, G, s); s.n = 1; },
    drag(i, G, s) {   // the line is locked to a row or a column, so a shaky finger doesn't matter
      const w = G.P.w, a = s.i; if (!s.axis) s.axis = Math.abs(i % w - a % w) >= Math.abs((i / w | 0) - (a / w | 0)) ? 1 : w; const to = s.axis === 1 ? (a / w | 0) * w + i % w : (i / w | 0) * w + a % w, d = Math.sign(to - s.last) * s.axis;
      for (let g = 0; d && s.last !== to && !G.done && g < 40; g++) { s.last += d; paint(s.last, G, s); } if (!G.done) B.tag(to, s.val ? Math.abs(to - a) / s.axis + 1 : '');
    },
    up(G) { G.join = false; }, cancel(G) { G.join = false; PAGE.act.undo(); }, digit: pickTool,
    pad: G => modes(G, [['<i class="inkic"></i>', 'Fill'], ['✕', 'Cross out']]),
    key(k, G) { if (G.sel < 0) return; const t = k === ' ' || k === 'Enter' ? 0 : k === 'x' ? 1 : -1; if (t < 0) return; const s = { i: G.sel, from: G.S.v[G.sel] }; s.val = t ? (s.from === 2 ? 0 : 2) : s.from === 1 ? 0 : 1; G.join = false; paint(G.sel, G, s); G.join = false; return true; },
    tell: st => st.put[0][1] === 1 ? 'Drag over the yellow cells.' : 'Pick “Cross out” and drag over the yellow cells.', full: G => G.S.v.filter(x => x === 1).length >= G.P.sol.filter(x => x).length,
    seed(l) { const L = PP.PICTURES[[5, 5, 10, 15, 20][l]], album = PAGE.D.album, now = PAGE.G && PAGE.G.P.name, left = range(L.length).filter(i => !album[L[i].length - 1 + ':' + L[i][0]] && L[i][0] !== now); return left.length ? left[Math.random() * left.length | 0] + L.length * (Math.random() * 999 | 0) : 3e9 + Math.floor(Math.random() * 1.2e9); },
    finish(G) { const P = G.P, n = P.name; G.title = n.includes(',') ? `Say hello to ${n}!` : `It’s ${/^(Hot|Black)/.test(n) ? 'a ' + n.toLowerCase() : (/^[AEIOU]/.test(n) ? 'an ' : 'a ') + n.toLowerCase()}!`; if (n === 'Hot cocoa') G.title = 'It’s hot cocoa!'; if (G.mode !== 'learn') PAGE.D.album[P.s >= 3e9 ? P.l + '~' + P.s : P.w + ':' + n] = 1; },
    label: (i, G) => B.where(i) + ['empty', 'filled', 'crossed out'][G.S.v[i]] + `. Row: ${G.P.R[i / G.P.w | 0].join(' ') || 0}. Column: ${G.P.C[i % G.P.w].join(' ') || 0}.`
  };
})();
