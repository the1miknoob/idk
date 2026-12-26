'use strict';
// Block Pop, the rules: pieces, board, clearing, combos and fair dealing. No page and no drawing in here,
// so it runs in Node too: that's how every level was checked by a computer player.
const BP = (() => {
  const N = 8, A = 64;

  // ---------- The pieces ----------
  // ✏️ EDIT: [picture ('/' starts the next row), how often at the start of a game, how often later]. 0, 0 = only in special levels.
  const LIST = [
    ['#', 2, 1.6], ['##', 3, 2], ['#/#', 3, 2], ['###', 4, 3], ['#/#/#', 4, 3], ['####', 3, 3], ['#/#/#/#', 3, 3], ['#####', 1.6, 4.5], ['#/#/#/#/#', 1.6, 4.5],
    ['##/##', 5, 3], ['###/###/###', 2, 5.4], ['###/###', 3, 4.5], ['##/##/##', 3, 4.5],
    ['#./##', 2, 1.6], ['##/#.', 2, 1.6], ['##/.#', 2, 1.6], ['.#/##', 2, 1.6],
    ['#./#./##', 1.5, 1.6], ['.#/.#/##', 1.5, 1.6], ['##/#./#.', 1.5, 1.6], ['##/.#/.#', 1.5, 1.6], ['###/#..', 1.5, 1.6], ['###/..#', 1.5, 1.6], ['#../###', 1.5, 1.6], ['..#/###', 1.5, 1.6],
    ['###/.#.', 1.4, 1.6], ['.#./###', 1.4, 1.6], ['#./##/#.', 1.4, 1.6], ['.#/##/.#', 1.4, 1.6],
    ['##./.##', 1, 1.6], ['.##/##.', 1, 1.6], ['#./##/.#', 1, 1.6], ['.#/##/#.', 1, 1.6],
    ['#../#../###', 1, 2.7], ['###/..#/..#', 1, 2.7], ['###/#../#..', 1, 2.7], ['..#/..#/###', 1, 2.7],
    ['.#./###/.#.', 0, 0], ['#./.#', 0, 0], ['.#/#.', 0, 0], ['#../.#./..#', 0, 0], ['..#/.#./#..', 0, 0], ['#.#/###', 0, 0], ['###/#.#', 0, 0], ['##/#./##', 0, 0], ['##/.#/##', 0, 0],
  ];
  const NAMES = [[0, 'single block'], [1, 'bar of 2'], [3, 'bar of 3'], [5, 'bar of 4'], [7, 'bar of 5'], [9, 'square'], [10, 'big square'], [11, 'block of 6'], [13, 'corner'], [17, 'L'], [25, 'T'], [29, 'zigzag'], [33, 'big corner'], [37, 'plus'], [38, 'diagonal'], [42, 'U']];
  const spots = (cells, h, w) => {   // every place on the board, as two 32-bit numbers (rows 1 to 4 and 5 to 8): that makes thinking fast
    const at = [];
    for (let r = 0; r <= N - h; r++) for (let c = 0; c <= N - w; c++) {
      let lo = 0, hi = 0;
      for (const [y, x] of cells) { const i = (r + y) * N + c + x; if (i < 32) lo |= 1 << i; else hi |= 1 << (i - 32); }
      at.push({ r, c, lo, hi });
    }
    return at;
  };
  const SH = LIST.map(([pic, w0, w1], id) => {
    const rows = pic.split('/'), cells = [];
    rows.forEach((t, r) => [...t].forEach((ch, c) => { if (ch === '#') cells.push([r, c]); }));
    const h = rows.length, w = rows[0].length;
    return { id, pic, w0, w1, cells, h, w, n: cells.length, name: NAMES.filter(x => x[0] <= id).pop()[1], at: spots(cells, h, w) };
  });
  const picOf = cells => {
    const r0 = Math.min(...cells.map(p => p[0])), c0 = Math.min(...cells.map(p => p[1])), h = Math.max(...cells.map(p => p[0])) - r0 + 1, w = Math.max(...cells.map(p => p[1])) - c0 + 1;
    return Array.from({ length: h }, (_, r) => Array.from({ length: w }, (_, c) => cells.some(p => p[0] - r0 === r && p[1] - c0 === c) ? '#' : '.').join('')).join('/');
  };
  const idOf = cells => LIST.findIndex(l => l[0] === picOf(cells));
  SH.forEach(s => { s.turn = idOf(s.cells.map(([r, c]) => [c, s.h - 1 - r])); });   // the same piece, a quarter turn to the right

  // ---------- Small helpers ----------
  function rnd(G) { let t = G.seed = (G.seed + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  const count = x => { x -= x >>> 1 & 0x55555555; x = (x & 0x33333333) + (x >>> 2 & 0x33333333); return Math.imul(x + (x >>> 4) & 0x0f0f0f0f, 0x01010101) >>> 24; };
  const seedOf = text => { let h = 2166136261; for (const ch of String(text)) h = Math.imul(h ^ ch.codePointAt(0), 16777619); return h | 0; };

  // ---------- Thinking ahead, with the board as bits ----------
  // x stones, i ice, j thick ice, q locked, y keys, g gems you need, f lamps or the shape to fill, b bombs (each: l = rows 1 to 4, h = rows 5 to 8)
  const KEYS = ['lo', 'hi', 'xl', 'xh', 'il', 'ih', 'jl', 'jh', 'ql', 'qh', 'yl', 'yh', 'gl', 'gh', 'fl', 'fh', 'bl', 'bh'];
  function masks(G) {
    const S = { n: 0, got: 0, plain: true }; KEYS.forEach(k => { S[k] = 0; });
    const set = (k, i) => { S[k + (i < 32 ? 'l' : 'h')] |= 1 << (i & 31); if (k !== 'o') S.plain = false; };
    S.ol = S.oh = 0;
    for (let i = 0; i < A; i++) {
      if (G.f[i] === 1) set('f', i);
      if (!G.c[i]) continue;
      set('o', i);
      const k = G.k[i]; if (k >= 1 && k <= 4 && G.need && G.need['abcd'[k - 1]] > 0) set('g', i);
      if (k === 5) set('y', i); if (k === 6) set('b', i); if (k === 8) set('x', i);
      if (G.ice[i]) set('i', i); if (G.ice[i] > 1) set('j', i); if (G.lock[i]) set('q', i);
    }
    S.lo = S.ol; S.hi = S.oh; S.fall = !!G.fall; S.fill = !!(G.need && G.goal.fill);
    return S;
  }
  let ML = 0, MH = 0;   // what the last sweep() would clear
  function sweep(lo, hi, rowsOnly) {
    let c = lo & hi; c &= c >>> 16; c &= c >>> 8; c = rowsOnly ? 0 : c & 255;
    let n = 0; ML = MH = 0;
    if (c) { ML = MH = Math.imul(c, 0x01010101); while (c) { n++; c &= c - 1; } }
    for (let s = 0; s < 32; s += 8) { if ((lo >>> s & 255) === 255) { ML |= 255 << s; n++; } if ((hi >>> s & 255) === 255) { MH |= 255 << s; n++; } }
    return n;
  }
  const last = () => [ML, MH];
  function step(S, pl, ph, gl = 0, gh = 0) {   // what the board looks like after a piece was put there
    let lo = S.lo | pl, hi = S.hi | ph;
    const n = sweep(lo, hi, S.fall);
    if (S.plain && !gl && !gh) return { lo: lo & ~ML, hi: hi & ~MH, n, got: 0, plain: true, fall: S.fall };
    const T = { n, got: 0, plain: false, fall: S.fall, fill: S.fill, lo, hi, xl: S.xl, xh: S.xh, il: S.il, ih: S.ih, jl: S.jl, jh: S.jh, ql: S.ql, qh: S.qh, yl: S.yl, yh: S.yh, gl: S.gl | gl, gh: S.gh | gh, fl: S.fl, fh: S.fh, bl: S.bl, bh: S.bh };
    if (S.fill) { T.fl &= ~pl; T.fh &= ~ph; }
    if (!n) return T;
    const goneL = ML & ~(S.xl | S.il | S.ql), goneH = MH & ~(S.xh | S.ih | S.qh), freeL = ML & ~S.ql, freeH = MH & ~S.qh;
    T.lo = lo & ~goneL; T.hi = hi & ~goneH;
    T.got = count(T.gl & goneL) + count(T.gh & goneH);
    T.gl &= ~goneL; T.gh &= ~goneH; T.bl &= ~goneL; T.bh &= ~goneH;
    T.il &= ~(freeL & ~S.jl); T.ih &= ~(freeH & ~S.jh); T.jl &= ~freeL; T.jh &= ~freeH;
    if (!S.fill) { T.fl &= ~ML; T.fh &= ~MH; }
    if (S.yl | S.yh) { T.yl &= ~goneL; T.yh &= ~goneH; if (!(T.yl | T.yh)) T.ql = T.qh = 0; }
    return T;
  }
  const free = (S, p) => !(S.lo & p.lo || S.hi & p.hi);
  // Is there an order in which all of these pieces fit? → [{ i, r, c }, …] (i = which piece) or null
  function solve(S, ids, used = 0, out = []) {
    if (out.length === ids.length) return out;
    for (let i = 0; i < ids.length; i++) {
      if (used >> i & 1 || ids.some((d, j) => j < i && d === ids[i] && !(used >> j & 1))) continue;
      for (const p of SH[ids[i]].at) {
        if (!free(S, p)) continue;
        const all = solve(step(S, p.lo, p.hi), ids, used | 1 << i, [...out, { i, r: p.r, c: p.c }]);
        if (all) return all;
      }
    }
    return null;
  }

  // ---------- Dealing ----------
  function pick(G, hard, most) {
    const w = s => s.n > most ? 0 : (s.w0 || s.w1) ? Math.max(0.15, s.w0 + (s.w1 - s.w0) * hard) : (G.odd || 0);
    let sum = 0; for (const s of SH) sum += w(s);
    let x = rnd(G) * sum; for (const s of SH) { x -= w(s); if (x < 0) return s.id; }
    return 0;
  }
  // ✏️ EDIT: ramp = trays until the pieces reach their "later" sizes, most = how far it goes on after that, up and cap = what a combo adds and its limit
  const TUNE = { ramp: 10, most: 3, up: 0.15, cap: 3 };
  const hardness = G => G.hard != null ? G.hard : Math.min(TUNE.most, G.deals / TUNE.ramp);
  // The promise: there is always an order in which all three new pieces fit. The fuller the board, the smaller they get if need be.
  function deal(G) {
    const S = masks(G), hard = hardness(G), kind = G.kind != null ? G.kind : Math.max(0, 0.9 - 0.8 * hard), wanted = 1 + (rnd(G) < kind) + (rnd(G) < kind);
    let best = null, top = -1, good = 0;
    for (let t = 0; t < 70 && good < wanted; t++) {
      const most = t < 30 ? 9 : t < 44 ? 4 : t < 56 ? 3 : t < 64 ? 2 : 1, ids = [pick(G, hard, most), pick(G, hard, most), pick(G, hard, most)];
      if (ids[0] === ids[1] && ids[1] === ids[2] && most > 2) continue;
      if (!G.fall && !solve(S, ids)) continue;
      good++;
      const pops = ids.filter(id => SH[id].at.some(p => free(S, p) && sweep(S.lo | p.lo, S.hi | p.hi, S.fall))).length;   // (how many of them could clear a line right now)
      if (pops > top) { top = pops; best = ids; }
    }
    best = best || [0, 0, 0];
    const cols = []; while (cols.length < 3) { const c = 1 + Math.floor(rnd(G) * 8); if (!cols.includes(c)) cols.push(c); }
    G.tray = best.map((id, n) => ({ id, c: cols[n] })); G.deals++;
    if (G.rain) for (const p of G.tray) if (rnd(G) < G.rain) {   // (some levels: new pieces bring gems along)
      const open = ['a', 'b', 'c', 'd'].filter(x => G.need[x] > 0); if (open.length) p.g = [Math.floor(rnd(G) * SH[p.id].n), 1 + 'abcd'.indexOf(open[Math.floor(rnd(G) * open.length)])];
    }
  }

  // ---------- A game ----------
  const zeros = () => Array(A).fill(0);
  function start(o = {}) {
    const G = { mode: o.mode || 'classic', c: zeros(), k: zeros(), ice: zeros(), lock: zeros(), t: zeros(), f: zeros(), tray: [null, null, null], keep: null, canKeep: true,
      seed: o.seed != null ? o.seed | 0 : Math.random() * 2 ** 32 | 0, score: 0, combo: 0, left: 0, n: 0, deals: 0, lines: 0, top: 0, big: 0, clean: 0, over: null, ...o.set };
    if (o.level) load(G, o.level);
    if (!o.noDeal) deal(G);
    return G;
  }
  // A level in short: b = 64 signs ('.' empty, '1' to '8' block, 'a' to 'd' gem, 'k' key, '*' bomb, '#' stone), ice / thick / lock / f = the places as text ('0a3f…' two letters each)
  const places = t => (String(t || '').match(/../g) || []).map(x => parseInt(x, 36)).filter(i => i >= 0 && i < A);
  function load(G, d) {
    [...d.b].forEach((ch, i) => {
      if (ch === '.') return;
      const g = 'abcd'.indexOf(ch);
      G.k[i] = g >= 0 ? g + 1 : ch === 'k' ? 5 : ch === '*' ? 6 : ch === '#' ? 8 : 0;
      G.c[i] = ch === '#' ? 9 : g >= 0 ? [6, 1, 4, 7][g] : /[1-8]/.test(ch) ? +ch : ch === 'k' ? 3 : 2;
      if (ch === '*') G.t[i] = d.fuse || 9;
    });
    places(d.ice).forEach(i => { G.ice[i] = 1; }); places(d.thick).forEach(i => { G.ice[i] = 2; }); places(d.lock).forEach(i => { G.lock[i] = 1; }); places(d.f).forEach(i => { G.f[i] = 1; });
    G.goal = { ...d.goal }; G.need = { ...d.goal }; G.hard = d.hard || 0; G.kind = d.kind != null ? d.kind : 0.5; G.odd = d.odd || 0; G.rain = d.rain || 0; G.max = d.max || 0;
    if ('ice' in G.goal) G.need.ice = G.goal.ice = G.ice.filter(Boolean).length;
    if ('lamps' in G.goal) G.need.lamps = G.goal.lamps = G.f.filter(f => f === 1).length;
    if ('fill' in G.goal) { G.f.forEach((f, i) => { if (f && G.c[i]) G.f[i] = 2; }); G.need.fill = G.goal.fill = G.f.filter(f => f === 1).length; }
  }
  const at = (G, from) => from === 9 ? G.keep : G.tray[from];
  const canPut = (G, id, r, c) => SH[id].cells.every(([y, x]) => r + y >= 0 && r + y < N && c + x >= 0 && c + x < N && !G.c[(r + y) * N + c + x]);
  const fits = (G, id) => SH[id].at.filter(p => canPut(G, id, p.r, p.c));
  // Falling pieces: where does it come to rest in this column? (-1 = no way in)
  function landing(G, id, c) { let r = -1; while (canPut(G, id, r + 1, c)) r++; return r; }
  function linesWith(G, cells) {   // which rows and columns would these blocks finish?
    const on = i => G.c[i] || cells.includes(i), rows = [], cols = [];
    for (let a = 0; a < N; a++) {
      let r = true, c = !G.fall; for (let b = 0; b < N; b++) { if (!on(a * N + b)) r = false; if (!on(b * N + a)) c = false; }
      if (r) rows.push(a); if (c) cols.push(a);
    }
    return { rows, cols };
  }
  const worth = combo => Math.min(TUNE.cap, 1 + TUNE.up * (combo - 1));   // (1, 1.15, 1.3 … times the points)
  const lineCells = (rows, cols) => { const s = new Set(); rows.forEach(r => { for (let c = 0; c < N; c++) s.add(r * N + c); }); cols.forEach(c => { for (let r = 0; r < N; r++) s.add(r * N + c); }); return [...s]; };

  // Put a piece on the board. Gives back everything that happened, for the drawing and the sounds.
  function put(G, from, r, c) {
    const p = at(G, from), s = SH[p.id], e = { from, r, c, id: p.id, color: p.c, cells: [], steps: [], pts: s.n, lines: 0, open: [], mono: 0 };
    s.cells.forEach(([y, x], n) => { const i = (r + y) * N + c + x; e.cells.push(i); G.c[i] = p.c; G.k[i] = p.g && p.g[0] === n ? p.g[1] : 0; });
    if (from === 9) G.keep = null; else G.tray[from] = null;
    G.n++;
    if (G.need && 'fill' in G.need) { e.cells.forEach(i => { if (G.f[i] === 1) G.f[i] = 2; }); G.need.fill = G.f.filter(f => f === 1).length; }   // (a marked place counts as soon as a block was on it)
    for (let chain = 1; ; chain++) { const st = clear(G, e, chain); if (!st) break; e.steps.push(st); if (!G.fall) break; }
    if (!e.lines && G.combo && --G.left <= 0) { G.combo = 0; e.lost = true; }
    e.combo = G.combo; e.clean = e.lines > 0 && G.c.every((x, i) => !x || G.k[i] === 8);
    if (e.clean) { e.pts += 100; G.clean++; }
    G.score += e.pts; G.lines += e.lines; G.top = Math.max(G.top, G.combo); G.big = Math.max(G.big, e.lines);
    for (let i = 0; i < A; i++) if (G.k[i] === 6 && G.t[i] > 0 && --G.t[i] === 0) (e.boom = e.boom || []).push(i);
    if (G.need) {
      if ('lines' in G.need) G.need.lines = Math.max(0, G.need.lines - e.lines);
      if ('ice' in G.need) G.need.ice = G.ice.filter(Boolean).length;
      if ('lamps' in G.need) G.need.lamps = G.f.filter(f => f === 1).length;
      if ('pts' in G.need) G.need.pts = Math.max(0, G.goal.pts - G.score);
      if ('combo' in G.need && G.combo >= G.goal.combo) G.need.combo = 0;
      if ('bombs' in G.need) G.need.bombs = G.k.filter(k => k === 6).length;
      if (Object.values(G.need).every(v => v <= 0)) G.over = 'won';
    }
    if (!G.over && e.boom) G.over = 'boom';
    if (!G.over && G.max && G.n >= G.max) G.over = 'max';
    if (!G.over) refill(G, e);
    return e;
  }
  function refill(G, e) {
    if (G.mode !== 'puzzle' && G.tray.every(p => !p)) { deal(G); if (e) e.dealt = true; }
    if (stuck(G) && e) e.stuck = true;
  }
  function clear(G, e, chain) {
    const { rows, cols } = linesWith(G, []), n = rows.length + cols.length; if (!n) return null;
    const st = { rows, cols, gone: [], hurt: [], lit: [], fell: [], before: G.fall ? G.c.slice() : null }, hit = lineCells(rows, cols); let keys = 0;
    const one = cells => { const x = G.c[cells[0]]; return x && x < 9 && cells.every(i => G.c[i] === x); };
    e.mono += rows.filter(r => one(lineCells([r], []))).length + cols.filter(c => one(lineCells([], [c]))).length;
    for (const i of hit) {
      if (G.f[i] === 1 && G.need && 'lamps' in G.need) { G.f[i] = 2; st.lit.push(i); }
      if (G.lock[i]) continue;
      if (G.ice[i]) { G.ice[i]--; st.hurt.push({ i, left: G.ice[i] }); continue; }
      if (G.k[i] === 8) continue;
      const k = G.k[i]; st.gone.push({ i, c: G.c[i], k });
      if (k >= 1 && k <= 4 && G.need && G.need['abcd'[k - 1]] > 0) G.need['abcd'[k - 1]]--;
      if (k === 5) keys++;
      G.c[i] = G.k[i] = G.t[i] = 0;
    }
    if (keys && !G.k.includes(5)) for (let i = 0; i < A; i++) if (G.lock[i]) { G.lock[i] = 0; e.open.push(i); }
    if (G.fall) for (let c = 0; c < N; c++) for (let r = N - 1, to = N - 1; r >= 0; r--) {   // everything above falls down, and that can fill the next row
      const i = r * N + c; if (!G.c[i]) continue;
      const j = to-- * N + c; if (j !== i) { G.c[j] = G.c[i]; G.k[j] = G.k[i]; G.c[i] = G.k[i] = 0; st.fell.push({ from: i, to: j }); }
    }
    if (G.fall) st.after = G.c.slice();
    G.combo++; G.left = 3; e.lines += n;
    st.pts = Math.round(10 * n * n * worth(G.combo) * chain) + 40 * (e.mono && chain === 1 ? e.mono : 0); e.pts += st.pts; st.combo = G.combo; st.chain = chain;
    return st;
  }
  function keep(G, from) {   // put a piece aside, or swap it with the one that's waiting there
    if (!G.canKeep || !G.tray[from]) return false;
    const p = G.tray[from]; G.tray[from] = G.keep; G.keep = p; const e = {}; if (!G.over) refill(G, e); return e;
  }
  const somewhere = (G, id) => G.fall ? [0, 1, 2, 3].some(t => { let d = id; while (t--) d = SH[d].turn; for (let c = 0; c <= N - SH[d].w; c++) if (landing(G, d, c) >= 0) return true; return false; }) : SH[id].at.some(p => canPut(G, id, p.r, p.c));
  function stuck(G) {
    const left = G.tray.filter(Boolean);
    if (left.some(p => somewhere(G, p.id)) || (G.keep && somewhere(G, G.keep.id))) return false;
    return !(G.canKeep && !G.keep && left.length === 1 && G.mode !== 'puzzle');   // (the last piece can still be kept for later: then three new ones come)
  }
  const copy = G => JSON.parse(JSON.stringify(G));
  return { N, A, TUNE, SH, LIST, rnd, count, seedOf, idOf, masks, sweep, last, step, free, solve, deal, start, load, at, pick, canPut, fits, landing, linesWith, lineCells, worth, put, keep, stuck, somewhere, copy, places };
})();
if (typeof module !== 'undefined') module.exports = BP;
