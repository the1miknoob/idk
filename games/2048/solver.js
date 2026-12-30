/* 2048: the computer player. It looks a few moves ahead, tries every place where a new tile could land, and takes the way that is best on average.
   Runs in a Worker (the page asks, it answers) and in Node for tests. */
'use strict';
if (typeof Rules === 'undefined' && typeof importScripts === 'function') importScripts('rules.js');
const Solver = (() => {
  const R = typeof Rules !== 'undefined' ? Rules : require('./rules.js'), { ICE, STAR, CRATE, CRATE2 } = R;
  // ✏️ EDIT: what the computer likes. free: empty places, pair: two of the same side by side, order: how bad it is when big and small are mixed, many: how bad lots of middle-sized tiles are
  const LIKES = { free: 280, pair: 700, order: 46, many: 11, base: 200000 };
  const P4 = Array.from({ length: 40 }, (_, k) => k ** 4), P35 = Array.from({ length: 40 }, (_, k) => k ** 3.5);
  let looked = 0;

  // ---- The fast one for 4×4: a row is one number (4 places of 4 bits), and what happens to a row when it slides is looked up in a table ----
  let LEFT, RIGHT, WORTH, FREE, K1, K2, KD, KV; const MASK = (1 << 18) - 1, flip = w => (w & 15) << 12 | (w & 240) << 4 | w >> 4 & 240 | w >> 12;
  function tables() {
    if (LEFT) return;
    LEFT = new Uint16Array(65536); RIGHT = new Uint16Array(65536); WORTH = new Float64Array(65536); FREE = new Uint8Array(65536);
    K1 = new Int32Array(MASK + 1); K2 = new Int32Array(MASK + 1); KD = new Uint8Array(MASK + 1); KV = new Float64Array(MASK + 1);
    const G = { lines: [[[0, 1, 2, 3]]], near: [[], [], [], []] };
    for (let w = 0; w < 65536; w++) {
      const a = Uint8Array.of(w & 15, w >> 4 & 15, w >> 8 & 15, w >> 12); FREE[w] = R.count(a, v => !v); WORTH[w] = rowWorth(a, [0, 1, 2, 3]) + LIKES.base;
      R.slide(G, a, 0); const to = Math.min(a[0], 15) | Math.min(a[1], 15) << 4 | Math.min(a[2], 15) << 8 | Math.min(a[3], 15) << 12; LEFT[w] = to; RIGHT[flip(w)] = flip(to);
    }
  }
  const forget = () => { if (KD) KD.fill(0); };
  function sum4(a, b, c, d) {
    looked++;
    return WORTH[a] + WORTH[b] + WORTH[c] + WORTH[d] + WORTH[a & 15 | (b & 15) << 4 | (c & 15) << 8 | (d & 15) << 12] + WORTH[a >> 4 & 15 | b & 240 | (c & 240) << 4 | (d & 240) << 8]
      + WORTH[a >> 8 & 15 | b >> 4 & 240 | c & 3840 | (d & 3840) << 4] + WORTH[a >> 12 | b >> 8 & 240 | c >> 4 & 3840 | d & 61440];
  }
  function chance4(a, b, c, d, depth, p) {   // a new tile lands somewhere: the average of all places
    if (depth <= 0 || p < .0008) return sum4(a, b, c, d);
    const k1 = a | b << 16, k2 = c | d << 16; let h = Math.imul(k1 ^ Math.imul(k2, 0x9E3779B1), 0x85EBCA6B); h = (h ^ h >>> 14) & MASK;
    if (K1[h] === k1 && K2[h] === k2 && KD[h] >= depth) return KV[h];
    const free = FREE[a] + FREE[b] + FREE[c] + FREE[d], q = p / free, x = depth - 1; let s = 0;
    for (let i = 0; i < 16; i += 4) {
      if (!(a >> i & 15)) s += .9 * best4(a | 1 << i, b, c, d, x, q * .9) + .1 * best4(a | 2 << i, b, c, d, x, q * .1);
      if (!(b >> i & 15)) s += .9 * best4(a, b | 1 << i, c, d, x, q * .9) + .1 * best4(a, b | 2 << i, c, d, x, q * .1);
      if (!(c >> i & 15)) s += .9 * best4(a, b, c | 1 << i, d, x, q * .9) + .1 * best4(a, b, c | 2 << i, d, x, q * .1);
      if (!(d >> i & 15)) s += .9 * best4(a, b, c, d | 1 << i, x, q * .9) + .1 * best4(a, b, c, d | 2 << i, x, q * .1);
    }
    s /= free; K1[h] = k1; K2[h] = k2; KD[h] = depth; KV[h] = s; return s;
  }
  function best4(a, b, c, d, depth, p) {   // then the best of the four ways (0 = the game is over)
    let m = 0, v, e = LEFT[a], f = LEFT[b], g = LEFT[c], h = LEFT[d];
    if (e !== a || f !== b || g !== c || h !== d) { v = chance4(e, f, g, h, depth, p); if (v > m) m = v; }
    e = RIGHT[a]; f = RIGHT[b]; g = RIGHT[c]; h = RIGHT[d];
    if (e !== a || f !== b || g !== c || h !== d) { v = chance4(e, f, g, h, depth, p); if (v > m) m = v; }
    // up and down are left and right on the board turned on its side
    const A = a & 15 | (b & 15) << 4 | (c & 15) << 8 | (d & 15) << 12, B = a >> 4 & 15 | b & 240 | (c & 240) << 4 | (d & 240) << 8, C = a >> 8 & 15 | b >> 4 & 240 | c & 3840 | (d & 3840) << 4, D = a >> 12 | b >> 8 & 240 | c >> 4 & 3840 | d & 61440;
    e = LEFT[A]; f = LEFT[B]; g = LEFT[C]; h = LEFT[D];
    if (e !== A || f !== B || g !== C || h !== D) { v = chance4(e, f, g, h, depth, p); if (v > m) m = v; }
    e = RIGHT[A]; f = RIGHT[B]; g = RIGHT[C]; h = RIGHT[D];
    if (e !== A || f !== B || g !== C || h !== D) { v = chance4(e, f, g, h, depth, p); if (v > m) m = v; }
    return m;
  }
  const plain4 = (G, c) => G.key === 's..../..../..../....' && c.every(v => v < 15);
  const rows4 = c => [0, 4, 8, 12].map(i => c[i] | c[i + 1] << 4 | c[i + 2] << 8 | c[i + 3] << 12);
  function think4(G, c, effort) {
    tables(); const kinds = new Set(c).size, depth = Math.max(1, (kinds < 9 ? 2 : kinds < 12 ? 3 : 4) + effort - 1);   // the fuller and richer the board, the further it looks
    return { depth, values: G.dirs.map((_, d) => { const t = c.slice(); return R.slide(G, t, d) < 0 ? null : chance4(...rows4(t), depth, 1); }) };
  }

  // ---- The one for all other boards ----
  function rowWorth(c, L) {
    let s = 0, prev = -1, tile = 0, up = 0, down = 0;
    for (let i = 0; i < L.length; i++) {
      let v = c[L[i]];
      if (v > STAR) { s -= LIKES.order * Math.min(up, down); up = down = 0; prev = -1; tile = 0; continue; }
      if (v === STAR) { s += LIKES.pair; prev = -1; tile = 0; continue; }
      if (v > ICE) v -= ICE;
      if (!v) s += LIKES.free; else { s -= LIKES.many * P35[v]; if (v === tile) { s += LIKES.pair; tile = 0; } else tile = v; }
      if (prev >= 0) { if (v > prev) up += P4[v] - P4[prev]; else down += P4[prev] - P4[v]; }
      prev = v;
    }
    return s - LIKES.order * Math.min(up, down);
  }
  function judge(G, c) {
    looked++; let s = LIKES.base * 8; const half = G.dirs.length / 2;
    for (let d = 0; d < half; d++) for (const L of G.lines[d]) s += rowWorth(c, L);
    for (let i = 0; i < c.length; i++) if (c[i] === CRATE) s -= 2500; else if (c[i] === CRATE2) s -= 5000; else if (c[i] > ICE && c[i] < STAR) s -= 2500;   // (levels want these gone)
    if (c.includes(R.HOLE)) for (const v of c) if (v && v < STAR) s += LIKES.many * half * 1.1 * P35[v > ICE ? v - ICE : v] + 150 * R.value(v);   // (with a hole on the board: what falls in is lost)
    return Math.max(1, s);
  }
  const spare = []; const room = (k, n) => { const b = spare[k]; return b && b.length === n ? b : spare[k] = new Uint8Array(n); };
  function chanceAny(G, c, depth, o) {
    if (depth <= 0) return judge(G, c);
    if (!o.tiles) return bestAny(G, c, depth - 1, o);
    const free = []; for (let i = 0; i < c.length; i++) if (!c[i]) free.push(i);
    if (!free.length) return bestAny(G, c, depth - 1, o);
    const step = Math.max(1, Math.ceil(free.length / o.wide)); let s = 0, n = 0;
    for (let i = (free.length - 1) % step >> 1; i < free.length; i += step) { c[free[i]] = 1; s += bestAny(G, c, depth - 1, o); c[free[i]] = 0; n++; }
    return s / n;
  }
  function bestAny(G, c, depth, o) {
    let m = 0; const t = room(depth, c.length);
    for (let d = 0; d < G.lines.length; d++) { t.set(c); if (R.slide(G, t, d) < 0) continue; const v = chanceAny(G, t, depth, o); if (v > m) m = v; }
    return m;
  }
  function thinkAny(G, c, effort, o) {
    const depth = Math.max(0, (G.N < 21 ? 2 : 1) + effort - 1), x = { tiles: o.tiles === undefined ? 1 : o.tiles, wide: G.N < 17 ? 8 : 5 };
    return { depth, values: G.dirs.map((_, d) => { const t = c.slice(); return R.slide(G, t, d) < 0 ? null : chanceAny(G, t, depth, x); }) };
  }

  // ---- What the page asks ---- effort: 0 quick, 1 normal, 2 long
  function think(q) {
    const G = q.G || R.shape(q.map, q.hex), c = Uint8Array.from(q.cells); looked = 0;
    const fast = plain4(G, c) && q.tiles !== 0 && !q.stars, r = fast ? think4(G, c, q.effort) : thinkAny(G, c, q.effort, q); let best = -1;
    r.values.forEach((v, d) => { if (v !== null && (best < 0 || v > r.values[best])) best = d; });
    r.best = best; r.looked = looked; if (q.why && best >= 0) r.why = why(G, c, r); return r;
  }
  // ---- Why? Plain facts about each way, and what makes the best one better ----
  function facts(G, c, d) {
    const t = c.slice(), steps = [], got = R.slide(G, t, d, steps); if (got < 0) return null;
    const few = Math.min(...G.near.map(l => l.length)), corner = x => { const m = R.biggest(x); for (let i = 0; i < x.length; i++) if (x[i] === m && G.near[i].length === few) return true; return false; };
    let pair = 0; for (let i = 0; i < t.length; i++) if (t[i] && t[i] < ICE) for (const j of G.near[i]) if (t[j] === t[i]) pair = Math.max(pair, t[i]);
    return { joins: steps.filter(s => s[2] === 1).map(s => t[s[1]]).sort((a, b) => b - a), fell: steps.filter(s => s[2] === 2).length, free: R.count(t, v => !v), was: corner(c), home: corner(t), pair, big: R.biggest(c) };
  }
  function why(G, c, r) {
    const all = r.values.map((v, d) => v === null ? null : facts(G, c, d)), me = all[r.best], rest = all.filter((f, d) => f && d !== r.best), out = [], n = k => R.value(k);
    if (!rest.length) return ['It is the only way that moves anything.'];
    const top = f => f.joins[0] || 0, most = Math.max(...rest.map(top));
    if (me.big > 4 && me.was && me.home && rest.some(f => !f.home)) out.push(`It keeps your ${n(me.big)} in the corner.`);
    if (me.big > 4 && !me.was && me.home) out.push(`It brings your ${n(me.big)} into a corner.`);
    if (me.joins.length > 1 && rest.every(f => f.joins.length < me.joins.length)) out.push(`It merges ${me.joins.length} pairs at once.`);
    else if (top(me) && top(me) >= most) out.push(`It makes ${/^8|^1[18]$/.test(n(top(me))) ? 'an' : 'a'} ${n(top(me))}.`);
    if (me.pair > 1 && rest.every(f => f.pair < me.pair)) out.push(`It puts two ${n(me.pair)}s side by side for the next move.`);
    if (rest.every(f => f.fell > me.fell)) out.push('No tile falls into the hole.');
    if (rest.every(f => f.free < me.free)) out.push(`It leaves ${me.free} free places, more than any other way.`);
    if (out.length < 2 && rest.length && Math.max(...r.values.filter((v, d) => v !== null && d !== r.best)) < r.values[r.best] * .8) out.push('The other ways could soon fill the board.');
    if (!out.length) out.push('It keeps the big tiles together, a few moves ahead.');
    return out.slice(0, 2);
  }

  // ---- The shortest way through a puzzle where no new tiles come (looks at every board that can happen) ----
  function solve(q) {
    const G = R.shape(q.map, q.hex), first = Uint8Array.from(q.cells || R.cellsOf(q.map)), key = c => String.fromCharCode(...c), seen = new Map([[key(first), null]]); let ring = [first];
    if (R.reached(q.goal, first)) return '';
    while (ring.length && seen.size < (q.max || 250000)) {
      const next = [];
      for (const c of ring) for (let d = 0; d < G.dirs.length; d++) {
        const t = c.slice(); if (R.slide(G, t, d) < 0) continue; const k = key(t); if (seen.has(k)) continue; seen.set(k, [key(c), d]);
        if (R.reached(q.goal, t)) { let path = '', at = k; for (let s; (s = seen.get(at)); at = s[0]) path = s[1] + path; return path; }
        next.push(t);
      }
      ring = next;
    }
    return null;
  }

  // ---- Computer players for races and tests ---- 0 clumsy (often just any way), 1 easy, 2 middle, 3 strong
  function pick(g, level, chance) {
    const can = g.G.dirs.map((_, d) => d).filter(d => R.canGo(g.G, g.cells, d)); if (!can.length) return -1;
    if (level === 0 && chance < .5) return can[Math.floor(chance * 2 * can.length)];
    if (level < 2) { let best = can[0], m = -1e99; for (const d of can) { const t = g.cells.slice(), got = R.slide(g.G, t, d), v = level ? judge(g.G, t) + (R.rand(g.seed ^ 77, g.moves, d) - .5) * 1500 : got * 10 + R.rand(g.seed ^ 77, g.moves, d); if (v > m) { m = v; best = d; } } return best; }
    return think({ G: g.G, map: g.map, hex: g.hex, cells: g.cells, tiles: g.tiles, stars: g.stars, effort: level === 2 ? 0 : 1 }).best;
  }
  function playOut(o, level, moves, goal) {   // a whole game, for the daily marks and for tests
    const g = R.start(o); forget();
    while (g.moves < moves) { const d = pick(g, level, R.rand(g.seed ^ 5, g.moves, 9)); if (d < 0) break; R.act(g, String(d)); if (goal && R.reached(goal, g.cells)) return { ...g, won: true }; }
    return g;
  }
  return { think, solve, pick, playOut, forget, why, LIKES };
})();
if (typeof module !== 'undefined') module.exports = Solver;
else if (typeof WorkerGlobalScope !== 'undefined') onmessage = e => {
  const q = e.data; let a = null;
  try { a = q.ask === 'think' ? Solver.think(q) : q.ask === 'solve' ? { path: Solver.solve(q) } : q.ask === 'pick' ? { d: Solver.pick({ ...q, G: Rules.shape(q.map, q.hex), cells: Uint8Array.from(q.cells), tiles: 1, stars: 0 }, q.level, Math.random()) } : q.ask === 'marks' ? { marks: [1, 2, 3].map(l => Solver.playOut(q.o, l, q.moves).score) } : null; } catch (err) { a = { error: String(err) }; }
  postMessage({ id: q.id, ...a });
};
