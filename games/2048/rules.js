/* 2048: the rules of every board (squares, honeycombs, stones, crates, ice, stars, holes). Runs without the page too, so robots can test it.
   A game is a start + a list of moves: every new tile comes from the seed and its number, so the same seed and the same moves always give the same game. */
'use strict';
const Rules = (() => {
  // What can be in a cell: 0 nothing · 1–20 a tile (1 is a 2, 2 is a 4, 3 is an 8 …) · ICE + 1–20 a frozen tile · and the things that aren't numbers
  const ICE = 32, STAR = 60, STONE = 61, CRATE = 62, CRATE2 = 63, HOLE = 64;
  const FOUR = 0.1;   // ✏️ EDIT: how often a new tile is a 4 (0.1 = one in ten)

  // ---- Boards ---- ('_' in a picture is no cell at all, '.' an empty one)
  const CHARS = { '.': 0, '*': STAR, '#': STONE, x: CRATE, X: CRATE2, o: HOLE };
  const read = ch => ch in CHARS ? CHARS[ch] : ch >= '1' && ch <= '9' ? +ch : ch >= 'a' && ch <= 'h' ? ch.charCodeAt(0) - 87 : ch >= 'A' && ch <= 'K' ? ICE + ch.charCodeAt(0) - 64 : 0;   // (a = 1024, b = 2048 …; A = a frozen 2, B = a frozen 4 …)
  const square = n => Array(n).fill('.'.repeat(n)).join('/');
  const comb = R => Array.from({ length: 2 * R + 1 }, (_, r) => '.'.repeat(2 * R + 1 - Math.abs(r - R))).join('/');
  // ✏️ EDIT: the boards you can pick. goal = the tile that wins (11 is 2048, 8 is 256)
  const BOARDS = {
    3: { name: '3×3', map: square(3), goal: 8, line: 'Tiny and tricky' },
    4: { name: '4×4', map: square(4), goal: 11, line: 'The normal one' },
    5: { name: '5×5', map: square(5), goal: 11, line: 'More room' },
    6: { name: '6×6', map: square(6), goal: 11, line: 'Lots of room' },
    7: { name: '7×7', map: square(7), goal: 12, line: 'Make 4096' },
    8: { name: '8×8', map: square(8), goal: 13, line: 'Make 8192' },
    hex: { name: 'Honeycomb', map: comb(2), hex: 1, goal: 11, line: 'Slide six ways' },
    hive: { name: 'Big hive', map: comb(3), hex: 1, goal: 12, line: 'Six ways, 37 cells' },
    stones: { name: 'Stones', map: '#..../...../...../...../....#', goal: 11, line: 'Tiles stop at stones' },
    holes: { name: 'The hole', map: '...../...../..o../...../.....', goal: 8, line: 'It swallows tiles' },
    cross: { name: 'Cross', map: '_..._/...../...../...../_..._', goal: 11, line: 'No corners to hide in' },
    crates: { name: 'Crates', map: 'x...x/...../..X../...../x...x', goal: 11, line: 'Merge next to them' },
  };

  const DIRS = { sq: ['left', 'up', 'right', 'down'], hex: ['left', 'upleft', 'upright', 'right', 'downright', 'downleft'] };
  const STEP = { left: [-2, 0], right: [2, 0], up: [0, -1], down: [0, 1], upleft: [-1, -1], upright: [1, -1], downleft: [-1, 1], downright: [1, 1] };
  const shapes = {};
  function shape(map, hex) {   // where the cells are, which lines they make, and who is next to whom
    const rows = map.split('/'), key = (hex ? 'h' : 's') + rows.map(r => [...r].map(c => c === '_' ? '_' : '.').join('')).join('/');
    if (shapes[key]) return shapes[key];
    const G = { key, hex: !!hex, row: [], col: [], x: [], y: [], dirs: DIRS[hex ? 'hex' : 'sq'], lines: [], near: [], N: 0 }, at = {}, wide = Math.max(...rows.map(r => r.length));
    rows.forEach((r, i) => [...r].forEach((c, j) => { if (c === '_') return; const dx = 2 * j + (hex ? wide - r.length : 0); at[dx + ',' + i] = G.N++; G.row.push(i); G.col.push(j); G.x.push(dx / 2); G.y.push(hex ? i * .866 : i); }));
    G.rows = rows.length; G.wide = wide; G.w = wide; G.h = hex ? (rows.length - 1) * .866 + 1.1547 : rows.length;
    const next = (i, d) => { const s = STEP[d], v = at[(2 * G.x[i] + s[0]) + ',' + (G.row[i] + s[1])]; return v === undefined ? -1 : v; };
    G.dirs.forEach((d, k) => {   // each line starts at the wall the tiles slide to
      const back = G.dirs[(k + G.dirs.length / 2) % G.dirs.length], list = [];
      for (let i = 0; i < G.N; i++) if (next(i, d) < 0) { const L = []; for (let p = i; p >= 0; p = next(p, back)) L.push(p); if (L.length > 1) list.push(L); }
      G.lines.push(list);
    });
    for (let i = 0; i < G.N; i++) G.near.push(G.dirs.map(d => next(i, d)).filter(p => p >= 0));
    return shapes[key] = G;
  }
  const cellsOf = map => Uint8Array.from([...map].filter(c => c !== '/' && c !== '_').map(read));

  // ---- One slide ---- changes the cells and returns the points, or -1 when nothing can move. trace (a list) gets every step: [from, to, kind] with kind 0 slides, 1 merges, 2 falls in
  const isTile = v => v > 0 && v < STAR, value = v => 2 ** (v > ICE ? v - ICE : v);
  function merged(a, b) {   // what two tiles become, 0 = they don't fit
    if (a > ICE && a < STAR) a -= ICE;
    if (a === STAR) return b === STAR ? 0 : b + 1;
    return b === STAR ? a + 1 : a === b ? a + 1 : 0;
  }
  function slide(G, c, dir, trace, broke) {
    const lines = G.lines[dir]; let gained = 0, moved = false, hits = null;
    for (let l = 0; l < lines.length; l++) {
      const L = lines[l], n = L.length; let to = 0, last = -1, sink = -1;   // the next free place, the tile you can still merge with, a hole on the way
      for (let i = 0; i < n; i++) {
        const p = L[i], v = c[p]; if (!v) continue;
        if (v > STAR) { to = i + 1; last = -1; sink = v === HOLE ? i : -1; continue; }
        if (v > ICE && v < STAR) { to = i + 1; last = i; sink = -1; continue; }   // ice stays where it is, but the same tile can merge into it
        if (sink >= 0) { c[p] = 0; moved = true; if (trace) trace.push([p, L[sink], 2]); continue; }
        const m = last >= 0 ? merged(c[L[last]], v) : 0;
        if (m) { const q = L[last]; c[p] = 0; c[q] = m; gained += 2 ** m; moved = true; last = -1; if (trace) trace.push([p, q, 1]); (hits || (hits = [])).push(q); }
        else { if (to !== i) { c[L[to]] = v; c[p] = 0; moved = true; if (trace) trace.push([p, L[to], 0]); } last = to++; }
      }
    }
    if (!moved) return -1;
    if (hits) for (const q of hits) for (const b of G.near[q]) if (c[b] === CRATE || c[b] === CRATE2) { c[b] = c[b] === CRATE2 ? CRATE : 0; if (broke) broke.push(b); }   // a merge next to a crate cracks it
    return gained;
  }
  const canGo = (G, c, dir) => slide(G, c.slice(), dir) >= 0;
  const stuck = (G, c) => !G.dirs.some((_, d) => canGo(G, c, d));

  // ---- Chance that can be repeated: number k of draw n in a game ----
  function rand(seed, n, k = 0) {
    let h = (seed ^ Math.imul(n + 1, 0x9E3779B1) ^ Math.imul(k + 1, 0x85EBCA6B)) >>> 0;
    h = Math.imul(h ^ h >>> 15, 0x2C1B3C6D); h = Math.imul(h ^ h >>> 12, 0x297A2D39); return ((h ^ h >>> 15) >>> 0) / 4294967296;
  }
  const seedOf = text => { let h = 2166136261; for (const ch of String(text)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
  function drop(g) {   // a new tile on an empty cell
    let free = 0; const c = g.cells; for (let i = 0; i < c.length; i++) if (!c[i]) free++;
    if (!free) return -1;
    let at = Math.floor(rand(g.seed, g.n, 0) * free), i = 0; for (;; i++) if (!c[i] && !at--) break;
    const r = rand(g.seed, g.n, 1); c[i] = r < g.stars ? STAR : r > 1 - g.four ? 2 : 1; g.n++; return i;
  }

  // ---- A whole game ---- o: { map, hex, seed, tiles: new tiles per move (0 = none), first: tiles at the start, stars: how often a star comes }
  function start(o) {
    const g = { map: o.map, hex: !!o.hex, G: shape(o.map, o.hex), cells: o.cells ? Uint8Array.from(o.cells) : cellsOf(o.map), seed: o.seed >>> 0, tiles: o.tiles === undefined ? 1 : o.tiles, stars: o.stars || 0, four: o.four === undefined ? FOUR : o.four, score: o.score || 0, n: 0, log: '', moves: 0, frost: 0 };
    for (let i = 0; i < (o.first === undefined ? 2 : o.first); i++) drop(g);
    g.from = { cells: Array.from(g.cells), n: g.n, score: g.score };
    return g;
  }
  // One thing the player does: a digit is a slide; h = hammer, d = double, s = swap (with the cells after it), m = mix, f = no new tiles for 3 moves, c = a crate lands
  const ARGS = { h: 1, d: 1, s: 2, m: 0, f: 0, c: 0 }, cellChar = i => String.fromCharCode(48 + i);
  function act(g, token) {
    const c = g.cells, a = token[0], p = token.charCodeAt(1) - 48, q = token.charCodeAt(2) - 48, res = { token, gained: 0, trace: [], broke: [], born: -1 };
    if (a >= '0' && a <= '9') {
      if (!g.G.lines[+a]) return null;
      const got = slide(g.G, c, +a, res.trace, res.broke); if (got < 0) return null;
      res.gained = got; g.score += got; g.moves++;
      if (g.frost > 0) g.frost--; else for (let i = 0; i < g.tiles; i++) res.born = drop(g);
    } else if (a === 'h') { if (!(p >= 0 && p < c.length) || !c[p] || c[p] === HOLE) return null; c[p] = 0; }
    else if (a === 'd') { if (!(p >= 0 && p < c.length) || !isTile(c[p])) return null; c[p]++; }
    else if (a === 's') { if (!(p >= 0 && p < c.length && q >= 0 && q < c.length) || p === q || !isTile(c[p]) || !isTile(c[q])) return null; const t = c[p]; c[p] = c[q]; c[q] = t; }
    else if (a === 'm') {   // the tiles change places, everything else stays
      const at = []; for (let i = 0; i < c.length; i++) if (!c[i] || isTile(c[i]) || c[i] === STAR) at.push(i);
      res.mix = at.map((_, i) => i); for (let i = at.length - 1; i > 0; i--) { const j = Math.floor(rand(g.seed, g.n * 64 + i, 2) * (i + 1)), t = c[at[i]], m = res.mix[i]; c[at[i]] = c[at[j]]; c[at[j]] = t; res.mix[i] = res.mix[j]; res.mix[j] = m; }
      res.mix = res.mix.map((from, i) => [at[from], at[i]]); g.n++;
    } else if (a === 'f') g.frost += 3;
    else if (a === 'c') { const i = drop(g); if (i < 0) return null; c[i] = CRATE; res.born = i; }
    else return null;
    g.log += token; return res;
  }
  function tokens(log) { const out = []; for (let i = 0; i < log.length;) { const n = 1 + (ARGS[log[i]] || 0); out.push(log.slice(i, i + n)); i += n; } return out; }
  // The same game again from its start, up to a number of steps. (Undo and the replay are just this.)
  function rerun(g, list) {
    const h = { ...g, cells: Uint8Array.from(g.from.cells), n: g.from.n, score: g.from.score, log: '', moves: 0, frost: 0 };
    for (const t of list) if (!act(h, t)) break;
    return h;
  }
  function undo(g) { const list = tokens(g.log); if (!list.length) return false; Object.assign(g, rerun(g, list.slice(0, -1))); return true; }
  const biggest = c => { let m = 0; for (const v of c) if (v && v < STAR) m = Math.max(m, v > ICE ? v - ICE : v); return m; };
  const count = (c, test) => { let n = 0; for (const v of c) if (test(v)) n++; return n; };

  // ---- What a level wants ---- make: a tile this big · times: that many of them · one: only one tile left · crates, ice: none left
  function reached(goal, c) {
    if (goal.make) return count(c, v => v < STAR && v !== 0 && (v > ICE ? v - ICE : v) >= goal.make) >= (goal.times || 1);
    if (goal.one) return count(c, v => v > 0 && v <= STAR) === 1;
    if (goal.crates) return !count(c, v => v === CRATE || v === CRATE2);
    if (goal.ice) return !count(c, v => v > ICE && v < STAR);
    return false;
  }
  return { ICE, STAR, STONE, CRATE, CRATE2, HOLE, BOARDS, square, comb, shape, cellsOf, isTile, value, slide, canGo, stuck, rand, seedOf, start, act, tokens, rerun, undo, biggest, count, reached, cellChar, read };
})();
if (typeof module !== 'undefined') module.exports = Rules;
