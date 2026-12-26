'use strict';
// How bridges, pipes, pour and slide look and how you play them, and the little pictures in the book
(() => {
  const { range } = PP, FIVE = ['Easy', 'Medium', 'Hard', 'Expert', 'Master'], DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];

  // ---- bridges: numbers from 0 are islands, from 1000 on the ways between them ----
  const mid = (P, e) => P.ed[e].map(i => [P.isl[i][0] * 40 + 20, P.isl[i][1] * 40 + 20]);
  const has = (G, i) => G.P.ed.reduce((n, p, e) => n + (p.includes(i) ? G.S.v[e] : 0), 0);
  const wayTo = (P, i, dx, dy) => P.ed.findIndex(([a, b]) => (a === i || b === i) && (o => Math.sign(P.isl[o][0] - P.isl[i][0]) === dx && Math.sign(P.isl[o][1] - P.isl[i][1]) === dy)(a === i ? b : a));
  function crosses(P, e) { const [[a, b], [c, d]] = mid(P, e), flat = b === d; return range(P.ed.length).filter(f => { const [[p, q], [r, s]] = mid(P, f); return (q === s) !== flat && (flat ? p > a && p < c && q < b && s > b : q > b && q < d && p < a && r > a); }); }
  function build(e, G) {
    if (e < 0) return; const v = G.S.v[e], full = G.P.ed[e].some(i => has(G, i) >= G.P.isl[i][2]);
    if (!v && crosses(G.P, e).some(f => G.S.v[f])) { GS.sfx('error'); PAGE.tell('Bridges can’t cross each other.'); return; }
    if (!v && full) { GS.sfx('error'); PAGE.tell('One of these islands already has all its bridges.'); return; }
    PAGE.change([[e, v > 1 || full ? 0 : v + 1, null]], v > 1 || full ? 'off' : 'place', -1);
  }
  VIEWS.bridges = {
    name: 'Bridges', color: '#1c7a45', edge: '#0d4726', line: 'Join all the islands', levels: FIVE, print: true, tiny: 4,
    lesson: 'Join the islands with bridges. The number says how many bridges an island gets. Two islands can have two between them. In the end all islands hang together.',
    keysHelp: 'Shift and an arrow key builds a bridge.',
    size: P => ({ X: range(P.w).map(c => c * 40), Y: range(P.h).map(r => r * 40), W: P.w * 40, H: P.h * 40, at: i => i < 1000 ? [P.isl[i][0] * 40, P.isl[i][1] * 40] : [0, 0] }), count: P => P.isl.length, from: (e, G) => G.P.ed[e][0],
    under: (P, g) => `<rect class="sea" x="-4" y="-4" width="${g.W + 8}" height="${g.H + 8}" rx="14"/>` + P.ed.map((_, e) => { const [a, b] = mid(P, e); return `<path class="way" d="M${a}L${b}"/>`; }).join(''),
    cell(i, G) { const n = G.P.isl[i][2], k = has(G, i), h = G.hint && G.hint.isl.includes(i); return `<circle class="ile-e" cx="20" cy="22.5" r="16.5"/><circle class="ile${k === n ? ' ok' : k > n ? ' over' : ''}${h ? ' at' : ''}${G.sel === i && !G.done ? ' sel' : ''}" cx="20" cy="20" r="16.5"/><text class="in-t${k === n ? ' ok' : ''}" x="20" y="28">${n}</text>`; },
    over(G) {
      const P = G.P, line = (e, c, off) => { const [[a, b], [p, q]] = mid(P, e), f = b === q, r = 16.5; return `<path class="${c}" d="M${f ? a + r : a + off} ${f ? b + off : b + r}L${f ? p - r : p + off} ${f ? q + off : q - r}"/>`; };
      return range(P.ed.length).map(e => { const v = G.S.v[e], h = G.hint && G.hint.at.includes(e), b = G.bad && G.bad.includes(e) ? ' wrong' : ''; return (h ? line(e, 'hintway', 0) : '') + (G.aim === e ? line(e, 'aim', 0) : '') + (v === 1 ? line(e, 'br' + b, 0) : v === 2 ? line(e, 'br' + b, -5) + line(e, 'br' + b, 5) : ''); }).join('');
    },
    hit(x, y, G) {
      const P = G.P; let best = -1, near = 21; P.isl.forEach(([a, b], i) => { const d = Math.hypot(a * 40 + 20 - x, b * 40 + 20 - y); if (d < near) { near = d; best = i; } }); if (best >= 0) return best; near = 17;
      P.ed.forEach((_, e) => { const [[a, b], [p, q]] = mid(P, e), d = b === q ? (x > a && x < p ? Math.abs(y - b) : 99) : y > b && y < q ? Math.abs(x - a) : 99; if (d < near || d < 17 && d === near && G.S.v[e]) { near = d; best = 1000 + e; } }); return best;
    },
    down(i, G) { G.aim = -1; if (i < 1000) { const e = G.sel >= 0 && G.sel !== i ? G.P.ed.findIndex(p => p.includes(i) && p.includes(G.sel)) : -1; if (e >= 0) { G.sel = -1; build(e, G); G.used = true; } else { G.sel = G.sel === i ? -1 : i; G.used = false; PAGE.redraw(); } } else { G.sel = -1; G.used = false; } },
    drag(i, G, s) { if (s.i >= 1000 || G.used && s.used === undefined) return; const e = i >= 1000 ? i - 1000 : G.P.ed.findIndex(p => p.includes(i) && p.includes(s.i)), ok = e >= 0 && G.P.ed[e].includes(s.i) ? e : i === s.i ? -1 : G.aim; if (ok !== G.aim) { G.aim = ok; PAGE.redraw(); } },
    tap(i, G) { if (i >= 1000) build(i - 1000, G); }, up(G) { const e = G.aim; G.aim = -1; if (e >= 0) { G.sel = -1; build(e, G); } PAGE.redraw(); },
    arrow(dx, dy, G) { const e = wayTo(G.P, G.sel, dx, dy); if (e >= 0) G.sel = G.P.ed[e].find(i => i !== G.sel); }, shift(dx, dy, G) { if (G.sel < 0) G.sel = 0; build(wayTo(G.P, G.sel, dx, dy), G); },
    dress(st, G) { const v = G.S.v; st.at = st.at.filter(e => st.put.some(p => p[0] === e && p[1] > v[e])); }, tell: () => touchy('Drag from one island to the other.', 'Drag from one island to the other, or click between them.'), zoomAt: st => st.isl[0],
    label(i, G) { if (i >= 1000) return ''; const w = [['up', 0, -1], ['right', 1, 0], ['down', 0, 1], ['left', -1, 0]].map(([n, x, y]) => { const e = wayTo(G.P, i, x, y); return e < 0 ? '' : `${n}: island ${G.P.isl[G.P.ed[e].find(o => o !== i)][2]}, ${G.S.v[e]} bridges`; }).filter(x => x); return `Island ${G.P.isl[i][2]}, has ${has(G, i)}. ${w.join('. ')}.`; }
  };
  const touchy = (a, b) => matchMedia('(pointer: coarse)').matches ? a : b;

  // ---- pipes ----
  const arm = m => (m & 1 ? 'M20 20V-1' : '') + (m & 2 ? 'M20 20H41' : '') + (m & 4 ? 'M20 20V41' : '') + (m & 8 ? 'M20 20H-1' : '');
  function wet(G) { const P = G.P, v = G.S.v, seen = new Set([P.src]), q = [P.src]; for (const i of q) for (let d = 0; d < 4; d++) if (v[i] >> d & 1) { const j = PP.nextTo(P, i, d); if (j >= 0 && v[j] >> (d ^ 2) & 1 && !seen.has(j)) { seen.add(j); q.push(j); } } return seen; }
  const spin = (i, G) => { if (G.S.n[i]) { GS.sfx('error'); PAGE.tell(touchy('This one is locked. Hold it to unlock it.', 'This one is locked. Right-click it to unlock it.')); return; } PAGE.change([[i, PP.turn(G.S.v[i]), null]], 'turn', -1); }, lock = (i, G) => PAGE.change([[i, null, G.S.n[i] ? 0 : 1]], 'note');
  VIEWS.pipes = {
    name: 'Pipes', color: '#0b7a9c', edge: '#05485d', line: 'Turn the pipes, let the water run', levels: FIVE, tiny: 5,
    lesson: 'Turn the pipes until water reaches every tile. No open ends, and no circles.',
    keysHelp: 'Space turns a tile, L locks it.',
    size: P => ({ X: range(P.w).map(c => c * 40), Y: range(P.h).map(r => r * 40), W: P.w * 40, H: P.h * 40 }), under: (P, g) => `<rect class="tray" x="-3" y="-3" width="${g.W + 6}" height="${g.H + 9}" rx="9"/>`, begin(G) { G.turns = G.P.g.map(() => 0); },
    cell(i, G) { const m = G.P.g[i], end = m === 1 || m === 2 || m === 4 || m === 8; return `<rect class="c${G.S.n[i] ? ' lock' : ''}${B.cls(i)}" x=".7" y=".7" width="38.6" height="38.6" rx="5"/><g class="pipe"><path class="p-out" d="${arm(m)}"/>${end ? '<circle class="p-oute" cx="20" cy="20" r="11.5"/>' : ''}<path class="p-in" d="${arm(m)}"/>${end ? '<circle class="p-ine" cx="20" cy="20" r="8"/>' : ''}</g>${i === G.P.src ? '<rect class="pump" x="11" y="11" width="18" height="18" rx="5"/><path d="M20 14.5c3 3.6 4.4 5.600 4.400 7.500a4.400 4.400 0 0 1-8.800 0c0-1.900 1.400-3.900 4.400-7.500z" fill="#0b5f94"/>' : ''}${G.S.n[i] ? '<circle class="pin" cx="33" cy="7" r="3"/>' : ''}`; },
    after(G, cells) { const w = G.wet = wet(G); G.S.v.forEach((v, i) => { const at = k => range((k % 4 + 4) % 4).reduce(PP.turn, G.P.g[i]); if (at(G.turns[i]) !== v) { const back = at(G.turns[i] - 1) === v; do G.turns[i] += back ? -1 : 1; while (at(G.turns[i]) !== v); } const g = cells[i]; g.classList.toggle('wet', w.has(i)); g.querySelector('.pipe').style.transform = `rotate(${G.turns[i] * 90}deg)`; }); },
    tap(i, G, s) { s.alt ? lock(i, G) : spin(i, G); }, hold: lock, start: G => G.P.src, doPut: st => st.put.map(([i, v]) => [i, v, 1]),
    key(k, G) { if (G.sel < 0) return; if (k === ' ' || k === 'Enter') { spin(G.sel, G); return true; } if (k === 'l') { lock(G.sel, G); return true; } },
    tell: () => 'Tap it until it fits.', pad: G => `<p class="count"><b>${G.wet ? G.wet.size : 1}</b> of ${G.P.g.length} tiles have water. ${touchy('Hold', 'Right-click')} a tile to lock it.</p>`,
    label: (i, G) => B.where(i) + 'open ' + (['up', 'right', 'down', 'left'].filter((_, d) => G.S.v[i] >> d & 1).join(', ')) + (G.wet && G.wet.has(i) ? ', water' : '') + (G.S.n[i] ? ', locked' : '')
  };

  // ---- pour ---- ✏️ EDIT: the twelve colors
  const INK = ['', '#e8404f', '#2f7bf0', '#ffc21a', '#2fae5f', '#9a55e0', '#f5842b', '#36c3d9', '#f07ab8', '#8a5a3c', '#9aa5bd', '#a5d13a', '#2b3a78'], CAP = PP.CAP, tube = (v, t) => v.slice(t * CAP, t * CAP + CAP).filter(x => x), done = t => t.length === CAP && t.every(x => x === t[0]);
  VIEWS.pour = {
    name: 'Pour', color: '#6d45c9', edge: '#40267d', line: 'Sort the colors into the tubes', levels: FIVE, noCheck: true, sizes: ['4 colors', '6 colors', '8 colors', '10 colors', '12 colors'], tiny: 1,
    lesson: 'Tap a tube, then another one: the top color gets poured over. It has to land on the same color or in an empty tube. In the end every tube has only one color.',
    keysHelp: 'Arrow keys pick a tube, Space takes it and pours.', max: 74,
    size(P) { const n = P.g.length / CAP, wide = innerWidth > innerHeight, per = n < 6 ? n : wide ? (n < 9 ? n : Math.ceil(n / 2)) : n < 9 ? Math.ceil(n / 2) : Math.ceil(n / 3), rows = Math.ceil(n / per); return { X: range(per).map(c => c * 54 + 6), Y: range(rows).map(r => r * 150 + 16), W: per * 54 - 2, H: rows * 150, at: i => [(i % per) * 54 + 6 + (i >= (rows - 1) * per ? (rows * per - n) * 27 : 0), (i / per | 0) * 150 + 16], per }; }, count: P => P.g.length / CAP, from: i => i / CAP | 0,
    cell(t, G) {
      const T = tube(G.S.v, t), h = B.cls(t), f = G.poured && G.poured.t === t ? G.poured.n : 0; let s = `<path class="glass${h}" d="M1 0H39V106a14 14 0 0 1-14 14H15a14 14 0 0 1-14-14z"/>`;
      T.forEach((c, k) => { const y = 92 - k * 25, low = !k; s += `<g class="${k >= T.length - f ? 'drop' : ''}"><path d="${low ? `M4 ${y}H36V${y + 13}a11.500 11.500 0 0 1-11.500 11.500H15.500A11.500 11.500 0 0 1 4 ${y + 13}z` : `M4 ${y}H36v25H4z`}" fill="${INK[c]}"/><text class="lt" x="20" y="${y + 18}">${'ABCDEFGHIJKL'[c - 1]}</text></g>`; });
      return s + `<path class="rim" d="M-1 0H41"/>` + (done(T) ? '<path class="cork" d="M4 -9h32v11H4z"/><path class="corkv" d="M14 -4l4 4 8-8"/>' : '');
    },
    after(G, cells) { cells.forEach((g, t) => { g.style.transform = G.sel === t && !G.done && G.up ? 'translateY(-11px)' : ''; }); },
    hit(x, y, G, geo) { const n = G.P.g.length / CAP; for (let t = 0; t < n; t++) { const [a, b] = geo.at(t); if (x > a - 7 && x < a + 47 && y > b - 16 && y < b + 134) return t; } return -1; },
    tap(t, G) {
      const v = G.S.v, a = G.up ? G.sel : -1; G.poured = null; if (a === t) { G.sel = -1; G.up = false; GS.sfx('click'); return PAGE.redraw(); }
      if (a >= 0 && PP.canPour(v, a, t)) { const l = PP.pour(v, a, t); G.sel = -1; G.up = false; G.poured = { t, n: l.length / 2 }; range(l.length / 2).forEach(k => GS.tone(420 + 70 * k + 30 * tube(v, t).length, .09, 'sine', .1, k * .07, 700)); PAGE.change(l.map(([i, x]) => [i, x, null]), null); if (!G.done && G.mode !== 'learn' && !range(G.P.g.length / CAP).some(x => range(G.P.g.length / CAP).some(y => PP.canPour(G.S.v, x, y)))) PAGE.tell('Nothing can be poured any more. Take back some steps.'); return; }
      const T = tube(v, t); if (!T.length || done(T)) { if (a >= 0) PAGE.tell('That doesn’t fit there.'); G.up = false; G.sel = -1; return PAGE.redraw(); } if (a >= 0) GS.sfx('error'); G.sel = t; G.up = true; GS.tone(520, .05, 'sine', .08); PAGE.redraw();
    },
    arrow(dx, dy, G) { const n = G.P.g.length / CAP, per = B.geo.per; if (G.up && G.held2 === undefined) G.held2 = G.sel; G.sel = (G.sel + dx + dy * per + n) % n; }, noRing: true,
    key(k, G) { if (k !== ' ' && k !== 'Enter' || G.sel < 0) return; const a = G.held2, t = G.sel; G.held2 = undefined; if (a !== undefined) { G.sel = a; VIEWS.pour.tap(t, G); if (!G.done) { G.sel = t; } } else VIEWS.pour.tap(t, G); return true; },
    waves: () => [], doPut(st, G) { G.up = false; G.poured = { t: st.move[1], n: st.put.length / 2 }; return st.put.map(([i, v]) => [i, v, null]); },
    stuck(G) { for (let n = 1, v = G.S.v.slice(); n <= G.undo.length; n++) { G.undo[G.undo.length - n].slice().reverse().forEach(([i, a]) => { v[i] = a; }); if (PP.pourPlan(v, 40)) return n; } return 0; },
    label: (t, G) => `Tube ${t + 1}: ` + (tube(G.S.v, t).map(c => 'ABCDEFGHIJKL'[c - 1]).join(' ') || 'empty')
  };

  // ---- slide ----
  function slide(p, G) { const n = G.P.n, v = G.S.v, h = v.indexOf(0), d = p % n === h % n ? Math.sign(p - h) * n : (p / n | 0) === (h / n | 0) ? Math.sign(p - h) : 0; if (!d) return; const l = []; let a = h; for (; a !== p; a += d) l.push([a, v[a + d], null]); l.push([p, 0, null]); GS.tone(170 + 25 * l.length, .05, 'square', .05); PAGE.change(l, null); }
  VIEWS.slide = {
    name: 'Slide', color: '#8a5a2b', edge: '#523314', line: 'Push the numbers into order', levels: ['3 × 3', '4 × 4', '5 × 5', '6 × 6'], noCheck: true, max: 96, tiny: 6,
    lesson: 'Put the numbers in order: 1 in the top left corner, the hole in the bottom right. Tap a block next to the hole and it slides over.',
    keysHelp: 'The arrow keys push a block into the hole.',
    size: P => ({ X: range(P.n).map(c => c * 40), Y: range(P.n).map(r => r * 40), W: P.n * 40, H: P.n * 40 }), count: P => P.n * P.n - 1, under: (P, g) => `<rect class="tray" x="-4" y="-4" width="${g.W + 8}" height="${g.H + 9}" rx="9"/>`,
    cell(t, G) { const p = G.S.v.indexOf(t + 1), h = B.cls(p); return `<g class="tile${p === t ? ' home' : ''}${h}"><rect class="te" x="1" y="4" width="38" height="35.500" rx="7"/><rect class="tt" x="1" y="1" width="38" height="34.500" rx="7"/><text x="20" y="27.500" class="tn">${t + 1}</text></g>`; },
    after(G, cells) { const n = G.P.n; cells.forEach((g, t) => { const p = G.S.v.indexOf(t + 1); g.style.transform = `translate(${(p % n - t % n) * 40}px, ${((p / n | 0) - (t / n | 0)) * 40}px)`; }); },
    tap: slide, up(G, s) { if (s.moved) slide(s.i, G); }, drag() {}, steer(dx, dy, G) { const n = G.P.n, h = G.S.v.indexOf(0), x = h % n - dx, y = (h / n | 0) - dy; if (x >= 0 && y >= 0 && x < n && y < n) { slide(y * n + x, G); GS.say(`${G.S.v[h]} moved`); } },
    label: () => '', tell: () => 'Tap it.'
  };

  // ---- the pictures in the book ----
  const t = (x, y, s, f, txt, c = '#10162b') => `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${s / 5}" fill="${f}"/>` + (txt !== undefined && txt !== '' ? `<text x="${x + s / 2}" y="${y + s * .74}" text-anchor="middle" font-family="Rubik, sans-serif" font-weight="700" font-size="${s * .7}" fill="${c}">${txt}</text>` : '');
  const grid = (rows, s, x0, y0, fn) => rows.map((r, y) => [...r].map((c, x) => fn(c, x0 + x * s, y0 + y * s, x, y)).join('')).join(''), W = '#fff', S = 'rgba(255,255,255,.28)', Y = '#ffc21a';
  const art = {
    sudoku: grid(['53..7', '6..19', '.98.6'], 23, 23, 8, (c, x, y, i, j) => t(x, y, 21, i === 3 && j === 2 ? Y : c === '.' ? S : W, i === 3 && j === 2 ? 4 : c === '.' ? '' : c, '#0d3f8f')),
    cages: grid(['aabbc', 'daebc', 'ddeff'], 23, 23, 8, (c, x, y) => t(x, y, 21, { a: '#ffd9b8', b: '#cfe6ff', c: '#c9f0d6', d: '#f9d0ef', e: '#ffeaa3', f: '#fff' }[c])) + [['9', 27, 17], ['15', 73, 17], ['7', 119, 17], ['12', 27, 40]].map(([n, x, y]) => `<text x="${x}" y="${y}" font-family="Rubik, sans-serif" font-weight="700" font-size="9.500" fill="#5d2206">${n}</text>`).join('') + `<text x="104" y="71" text-anchor="middle" font-family="Rubik, sans-serif" font-weight="700" font-size="16" fill="#8a2c06">8</text>`,
    picture: grid(['.r.r.', 'rrrrr', 'rrrrr', '.rrr.', '..r..'], 13, 60, 12, (c, x, y) => `<rect x="${x}" y="${y}" width="12" height="12" rx="2.500" fill="${c === '.' ? S : W}"/>`) + ['1 1', '5', '5', '3', '1'].map((n, y) => `<text x="54" y="${22 + y * 13}" text-anchor="end" font-family="Rubik, sans-serif" font-weight="700" font-size="11" fill="#fff">${n}</text>`).join(''),
    mines: grid(['##1..', '#f2.1', '#31.#'], 23, 23, 8, (c, x, y) => c === '#' || c === 'f' ? `<rect x="${x}" y="${y + 2}" width="21" height="20" rx="4" fill="#7d1a2d"/>` + t(x, y, 19.5, '#ff9fb0') + (c === 'f' ? `<path d="M${x + 7} ${y + 4}v12" stroke="#10162b" stroke-width="2"/><path d="M${x + 7} ${y + 4}l8 3.500-8 3.500z" fill="#c2334d"/>` : '') : t(x, y, 21, W, c === '.' ? '' : c, c === '1' ? '#1557ff' : c === '2' ? '#0b7f4d' : '#cf1f3c')),
    lamps: grid(['y#y..', 'yLyyy', '.1y#.'], 23, 23, 8, (c, x, y) => t(x, y, 21, c === '#' || c === '1' ? '#3d2503' : c === '.' ? S : '#ffe28a', c === '1' ? 1 : '', W) + (c === 'L' ? `<circle cx="${x + 10.5}" cy="${y + 10.5}" r="7" fill="#fff" stroke="#e08b00" stroke-width="3"/>` : '')),
    binary: grid(['smsms', 'msms.', 'ssmm.'], 23, 23, 8, (c, x, y) => c === '.' ? t(x, y, 21, S) : t(x, y, 21, c === 's' ? Y : '#2b4fae') + (c === 's' ? `<circle cx="${x + 10.5}" cy="${y + 10.5}" r="5" fill="#fff"/>` : `<path d="M${x + 13} ${y + 4.5}a6.500 6.500 0 1 0 4 9 5.400 5.400 0 0 1-4-9z" fill="#fff"/>`)),
    bridges: '<g stroke="#ffe28a" stroke-width="4" stroke-linecap="round"><path d="M34 18H78M34 26H78M96 22H128M30 30V62M88 30V62M96 62H128M132 30V56"/></g>' + [[30, 22, 3], [88, 22, 4], [132, 22, 2], [30, 62, 1], [88, 62, 2], [132, 62, 2]].map(([x, y, n]) => `<circle cx="${x}" cy="${y}" r="12.500" fill="#fff"/><text x="${x}" y="${y + 6}" text-anchor="middle" font-family="Rubik, sans-serif" font-weight="700" font-size="16" fill="#0d4726">${n}</text>`).join(''),
    pipes: '<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M8 24H52V60H92V24H152" stroke="#05485d" stroke-width="17"/><path d="M8 24H52V60H92V24H152" stroke="#7fe0ff" stroke-width="10"/><path d="M92 60H152" stroke="#05485d" stroke-width="17"/><path d="M96 60H152" stroke="#fff" stroke-width="10" opacity=".55"/></g><circle cx="52" cy="24" r="4" fill="#fff"/>',
    pour: [[26, 'aab'], [56, 'cbcc'], [86, 'bbb'], [116, 'aca']].map(([x, l]) => `<path d="M${x} 10h20v50a9 9 0 0 1-9 9h-2a9 9 0 0 1-9-9z" fill="rgba(255,255,255,.3)"/>` + [...l].map((c, k) => `<rect x="${x + 2}" y="${54 - k * 13}" width="16" height="13" rx="${k ? 0 : 6}" fill="${{ a: '#ff6b78', b: '#ffc21a', c: '#5fd0ff' }[c]}"/>`).join('') + `<rect x="${x - 2}" y="8" width="24" height="4" rx="2" fill="#fff"/>`).join(''),
    slide: grid(['123', '46.', '758'], 24, 44, 6, (c, x, y) => c === '.' ? '' : `<rect x="${x}" y="${y + 2}" width="22" height="21" rx="4" fill="#d9b48b"/>` + t(x, y, 21, W, c, '#523314'))
  };
  for (const k in art) VIEWS[k].art = `<svg viewBox="0 0 160 84" aria-hidden="true">${art[k]}</svg>`;
})();
