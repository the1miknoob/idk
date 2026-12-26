'use strict';
// The thinking part of Puzzle Pad: rules, makers, and solvers that think like a person.
// Nothing in the logic files touches the page. They run in the Worker (maker.js), on the page (for hints) and in Node (for tests).
//
// Every kind of puzzle is one object in PP.kinds with:
//   make(level, seed) → P    a puzzle. The same seed always gives the same puzzle, on every device
//   fresh(P) → S             an empty play state: S.v = what's in the cells, S.n = notes, S.x = things a hint has ruled out
//   step(P, S, max) → step   the next thing a clever person could find out, or null. r = how hard (1 to 5), t = its name,
//                            at = cells it is about, see = cells that show why, put = [[cell, value]], out = [[cell, not these]]
//   wrong(P, S) → cells      mistakes so far          done(P, S) → true when it's solved
// A maker only gives out puzzles that step() can finish. Steps are always true, so there's exactly one answer and no guessing.
(G => {
  const PP = G.PP = { kinds: {} };

  PP.rnd = seed => {
    let a = seed >>> 0;
    const f = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    f.int = n => f() * n | 0;
    f.pick = list => list[f.int(list.length)];
    f.mix = list => { for (let i = list.length; i > 1;) { const j = f.int(i--); [list[i], list[j]] = [list[j], list[i]]; } return list; };
    return f;
  };
  PP.hash = text => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const range = PP.range = n => Array.from({ length: n }, (_, i) => i);
  const bits = PP.bits = m => { let n = 0; for (; m; m &= m - 1) n++; return n; };
  const digits = PP.digits = m => { const a = []; for (let d = 1; m; d++, m >>= 1) if (m & 1) a.push(d); return a; };
  const list = PP.list = (a, and = 'and') => a.length < 2 ? '' + a : a.slice(0, -1).join(', ') + ' ' + and + ' ' + a[a.length - 1];
  const pick = PP.pick = (a, k, fn, from = 0, got = []) => {   // try every group of k things; stops at the first answer
    if (got.length === k) return fn(got);
    for (let i = from; i <= a.length - k + got.length; i++) { const r = pick(a, k, fn, i + 1, got.concat([a[i]])); if (r) return r; }
    return null;
  };

  PP.make = (k, level, seed) => { const P = PP.kinds[k].make(level, seed); P.k = k; P.l = level; P.s = seed; return P; };
  PP.fresh = P => PP.kinds[P.k].fresh(P);
  PP.step = (P, S, max) => PP.kinds[P.k].step(P, S, max);
  PP.put = (S, st) => { (st.put || []).forEach(([i, v]) => S.v[i] = v); (st.out || []).forEach(([i, m]) => S.x[i] |= m); };
  // solve a puzzle step by step like a person. top = the hardest step it needed
  PP.think = (P, max = 9, S = PP.fresh(P)) => {
    const kind = PP.kinds[P.k], by = {}; let top = 0, n = 0, hard = 0;
    while (!kind.done(P, S)) {
      const st = kind.step(P, S, max); if (!st || ++n > 3000) return { ok: false, top, n, hard, by, S };
      top = Math.max(top, st.r); if (st.r > 2) hard++; by[st.t] = (by[st.t] || 0) + 1; PP.put(S, st);
    }
    return { ok: true, top, n, hard, by, S };
  };

  // ---------- numbers: sudoku, and cages (a sudoku where groups of cells add up) ----------
  const known = {};
  const grid = PP.grid = n => known[n] || (known[n] = (() => {   // which cells make a row (0…), a column (n…) and a block (2n…)
    const bw = n === 4 ? 2 : 3, bh = n / bw, units = range(3 * n).map(() => []), of = [], idx = [], peers = [];
    for (let i = 0; i < n * n; i++) {
      const r = i / n | 0, c = i % n; of.push([r, n + c, 2 * n + (r / bh | 0) * (n / bw) + (c / bw | 0)]);
      idx.push(of[i].map(u => units[u].push(i) - 1));
    }
    for (let i = 0; i < n * n; i++) peers.push([...new Set(of[i].flatMap(u => units[u]))].filter(j => j !== i));
    return { n, bw, bh, units, of, idx, peers };
  })());
  const BLOCK = ['top left', 'top middle', 'top right', 'middle left', 'center', 'middle right', 'bottom left', 'bottom middle', 'bottom right'];

  function full(n, R) {   // a random filled-in grid
    const T = grid(n), v = Array(n * n).fill(0), used = Array(3 * n).fill(0), all = (1 << n) - 1;
    const go = () => {
      let at = -1, m = 0, low = 99;
      for (let i = 0; i < v.length && low > 1; i++) if (!v[i]) { const o = T.of[i], c = all & ~(used[o[0]] | used[o[1]] | used[o[2]]), k = bits(c); if (k < low) { low = k; at = i; m = c; } }
      if (at < 0) return true;
      for (const d of R.mix(digits(m))) {
        const b = 1 << d - 1; v[at] = d; T.of[at].forEach(u => used[u] |= b); if (go()) return true;
        v[at] = 0; T.of[at].forEach(u => used[u] &= ~b);
      }
      return false;
    };
    go(); return v;
  }

  const sums = {};   // groups of k different digits that add up to s, as bit masks
  const combos = PP.combos = (k, s) => sums[k * 50 + s] || (sums[k * 50 + s] = range(512).filter(m => bits(m) === k && digits(m).reduce((a, d) => a + d, 0) === s));
  function fit(cs, m, ok, j = 0) {   // which digits of m can go in which cell, when all of them have to be used
    if (j === cs.length) return true;
    let any = false;
    for (let t = cs[j] & m; t; t &= t - 1) { const b = t & -t; if (fit(cs, m & ~b, ok, j + 1)) { ok[j] |= b; any = true; } }
    return any;
  }

  // what can still go in each free cell, as bit masks
  const cands = PP.cands = (P, S) => {
    const T = grid(P.n), all = (1 << P.n) - 1, used = new Int32Array(3 * P.n), c = new Int32Array(P.n * P.n), v = S.v;
    for (let i = 0; i < c.length; i++) if (v[i]) for (const u of T.of[i]) used[u] |= 1 << v[i] - 1;
    for (let i = 0; i < c.length; i++) if (!v[i]) { const o = T.of[i]; c[i] = all & ~(used[o[0]] | used[o[1]] | used[o[2]] | S.x[i]); }
    if (P.cages) for (const [sum, cells] of P.cages) {
      const free = cells.filter(i => !v[i]); if (!free.length) continue;
      let left = sum, has = 0; for (const i of cells) if (v[i]) { left -= v[i]; has |= 1 << v[i] - 1; }
      const cs = free.map(i => c[i]), ok = cs.map(() => 0);
      for (const m of combos(free.length, left)) if (!(m & has)) fit(cs, m, ok);
      free.forEach((i, j) => c[i] &= ok[j]);
    }
    return c;
  };

  function numStep(P, S, max = 9) {
    const n = P.n, T = grid(n), c = cands(P, S), v = S.v, U3 = 3 * n, units = T.units;
    const pos = new Int32Array(U3 * 10), count = new Int32Array(10), full = new Int32Array(U3);   // pos: where in a row (column, block) can a digit still go
    for (let i = 0; i < c.length; i++) {
      if (v[i]) { count[v[i]]++; for (const u of T.of[i]) full[u]++; }
      for (let m = c[i], d = 1; m; m >>= 1, d++) if (m & 1) for (let k = 0; k < 3; k++) pos[T.of[i][k] * 10 + d] |= 1 << T.idx[i][k];
    }
    const at = (u, m) => units[u].filter((_, k) => m >> k & 1), has = (i, d) => c[i] >> d - 1 & 1, one = m => m && !(m & m - 1);
    const name = u => u < n ? 'row ' + (u + 1) : u < 2 * n ? 'column ' + (u - n + 1) : n === 9 ? 'the ' + BLOCK[u - 2 * n] + ' block' : 'this block', Name = u => name(u)[0].toUpperCase() + name(u).slice(1);
    const seen = (cells, d) => [...new Set(cells.flatMap(j => T.peers[j].filter(k => v[k] === d)))];
    const order = range(n).map(d => d + 1).sort((a, b) => count[b] - count[a]);   // (people look for the number that's there most often)
    const cageOf = i => P.cages && P.cages.find(g => g[1].includes(i));

    for (let u = 0; u < U3; u++) if (full[u] === n - 1) {
      const i = units[u].find(j => !v[j]), d = digits(((1 << n) - 1) & ~units[u].reduce((m, j) => v[j] ? m | 1 << v[j] - 1 : m, 0))[0];
      return { r: 1, t: 'Last free cell', at: [i], see: units[u], put: [[i, d]], why: () => `${Name(u)} has only one free cell left. The number that's missing is ${d}.` };
    }
    if (P.cages) for (const [sum, cells] of P.cages) {
      const free = cells.filter(i => !v[i]); if (free.length !== 1) continue;
      const d = sum - cells.reduce((a, i) => a + v[i], 0);
      return { r: 1, t: 'Last cell of a cage', at: free, see: cells, put: [[free[0], d]], why: () => cells.length < 2 ? `This cage has just one cell, so the number is right there: ${d}.` : `This cage has to make ${sum}. The other cells make ${sum - d}, so the last one is ${d}.` };
    }
    for (const d of order) for (let u = 2 * n; u < U3; u++) {
      const m = pos[u * 10 + d]; if (!one(m)) continue;
      const i = at(u, m)[0], see = seen(units[u].filter(j => !v[j] && j !== i), d);
      return { r: 1, t: 'Only place in the block', at: [i], see, unit: u, d, put: [[i, d]], why: () => `Where can the ${d} go in ${name(u)}? ` + (P.cages ? `Look at the ${d}s around it and at the cages: only this cell is left.` : `The ${d}s around it block every free cell but this one.`) };
    }
    if (max < 2) return null;
    if (P.cages) { const s = rule45(P, v, T, name, 2); if (s) return s; }
    for (const d of order) for (let u = 0; u < 2 * n; u++) {
      const m = pos[u * 10 + d]; if (!one(m)) continue;
      const i = at(u, m)[0];
      return { r: 2, t: 'Only place in the ' + (u < n ? 'row' : 'column'), at: [i], see: seen(units[u].filter(j => !v[j] && j !== i), d), unit: u, d, put: [[i, d]], why: () => `${Name(u)} still needs a ${d}, and this is the only free cell in it where a ${d} fits.` };
    }
    for (let i = 0; i < c.length; i++) if (one(c[i])) {
      const d = digits(c[i])[0], g = cageOf(i), see = []; for (let k = 1; k <= n; k++) { const j = k !== d && T.peers[i].find(j => v[j] === k); if (j || j === 0) see.push(j); }
      return { r: 2, t: 'Only number that fits', at: [i], see: g ? [...new Set(see.concat(g[1]))].filter(j => j !== i) : see, put: [[i, d]], why: () => g ? `This cage has to make ${g[0]}. With what's already in its row, column and block, only a ${d} works in this cell.`
        : see.length === n - 1 ? `Look along the row, the column and the block of this cell. Every number is there but ${d}.` : `Everything but ${d} is already ruled out in this cell.` };
    }
    if (max < 3) return null;
    if (P.cages) { const s = rule45(P, v, T, name, 3) || mustHave(P, v, c, T, name); if (s) return s; }
    for (const d of order) for (let u = 0; u < U3; u++) {   // all places for a digit in one block are in one line, or the other way round
      const m = pos[u * 10 + d]; if (!m || one(m)) continue;
      const cells = at(u, m), block = u >= 2 * n;
      for (const k of block ? [0, 1] : [2]) {
        const w = T.of[cells[0]][k]; if (!cells.every(i => T.of[i][k] === w)) continue;
        const out = units[w].filter(i => !units[u].includes(i) && has(i, d)); if (!out.length) continue;
        return { r: 3, t: block ? 'Pointing line' : 'Locked in a block', at: out, see: cells, unit: u, d, out: out.map(i => [i, 1 << d - 1]), why: () => `In ${name(u)}, a ${d} only fits in ${name(w)}. One of these cells gets it, so the rest of ${name(w)} can't have a ${d}.` };
      }
    }
    const word = ['', '', 'two', 'three', 'four'];
    for (const [k, r] of [[2, 3], [3, 4], [4, 4]]) {
      if (max < r) return null;
      for (let u = 0; u < U3; u++) {   // k cells that can only hold the same k numbers
        const free = units[u].filter(i => c[i]); if (free.length <= k) continue;
        const s = pick(free.filter(i => bits(c[i]) <= k), k, set => {
          const m = set.reduce((a, i) => a | c[i], 0); if (bits(m) !== k) return null;
          const out = free.filter(i => !set.includes(i) && c[i] & m); if (!out.length) return null;
          return { r, t: ['', '', 'Pair', 'Three of a kind', 'Four of a kind'][k], at: out, see: set, unit: u, notes: m, out: out.map(i => [i, m]), why: () => `These ${word[k]} cells of ${name(u)} can only be ${list(digits(m), 'or')}. They need all of those numbers, so no other cell of ${name(u)} can have them.` };
        }); if (s) return s;
      }
      if (k < 4) for (let u = 0; u < U3; u++) {   // k numbers that only fit in the same k cells
        const ds = order.filter(d => { const b = bits(pos[u * 10 + d]); return b > 1 && b <= k; });
        const s = pick(ds, k, set => {
          const m = set.reduce((a, d) => a | pos[u * 10 + d], 0); if (bits(m) !== k) return null;
          const cells = at(u, m), keep = set.reduce((a, d) => a | 1 << d - 1, 0), out = cells.filter(i => c[i] & ~keep); if (!out.length) return null;
          return { r, t: k === 2 ? 'Hidden pair' : 'Hidden three', at: cells, see: [], unit: u, notes: keep, out: out.map(i => [i, c[i] & ~keep]), why: () => `In ${name(u)}, the numbers ${list(digits(keep))} only fit in these ${word[k]} cells. So nothing else can go in them.` };
        }); if (s) return s;
      }
    }
    for (const k of [2, 3]) {
      if (max < k + 2) return null;
      for (const d of order) for (const row of [1, 0]) {   // k rows where a digit only fits in the same k columns
        const lines = range(n).map(i => row ? i : n + i).filter(u => { const b = bits(pos[u * 10 + d]); return b > 1 && b <= k; });
        const s = pick(lines, k, set => {
          const m = set.reduce((a, u) => a | pos[u * 10 + d], 0); if (bits(m) !== k) return null;
          const cover = range(n).filter(i => m >> i & 1).map(i => row ? n + i : i), base = set.flatMap(u => at(u, pos[u * 10 + d]));
          const out = cover.flatMap(u => units[u]).filter(i => has(i, d) && !base.includes(i)); if (!out.length) return null;
          const a = row ? 'row' : 'column', b = row ? 'column' : 'row', nr = (l, z) => list(l.map(u => u - (z ? n : 0) + 1));
          return { r: k + 2, t: k === 2 ? 'Crossed lines' : 'Three crossed lines', at: out, see: base, d, out: out.map(i => [i, 1 << d - 1]), why: () => `In ${a}s ${nr(set, !row)}, a ${d} only fits in ${b}s ${nr(cover, row)}. However you place them, each of these ${b}s gets its ${d} there. So the rest of these ${b}s can't have a ${d}.` };
        }); if (s) return s;
      }
      if (k === 2) {
        if (max < 5) return null;
        const two = range(c.length).filter(i => bits(c[i]) === 2);
        for (let p = 0; p < c.length; p++) {   // a middle cell and two wings: whatever the middle is, one wing is z
          const b = bits(c[p]); if (b !== 2 && b !== 3) continue;
          const s = pick(two.filter(i => T.peers[p].includes(i) && (b === 2 ? bits(c[i] & c[p]) === 1 : !(c[i] & ~c[p]))), 2, ([x, y]) => {
            const z = c[x] & c[y]; if (!one(z) || (b === 2 ? z & c[p] || (c[x] | c[y]) !== (c[p] | z) : (c[x] | c[y]) !== c[p])) return null;
            const out = T.peers[x].filter(i => i !== p && c[i] & z && T.peers[y].includes(i) && (b === 2 || T.peers[p].includes(i))); if (!out.length) return null;
            const d = digits(z)[0], q = digits(c[p] & ~z);
            return { r: 5, t: 'Two wings', at: out, see: [x, y], mid: [p], d, notes: c[p], out: out.map(i => [i, z]), why: () => `The middle cell is ${list(digits(c[p]), 'or')}. If it’s ${q[0]}, the wing with the ${q[0]} has to be ${d}. If it’s ${q[1]}, the wing with the ${q[1]} has to be ${d}.` + (b === 3 ? ` Or it is the ${d} itself.` : '') + ` So one of them is ${d} in any case, and a cell that sees them all can't be ${d}.` };
          }); if (s) return s;
        }
      }
    }
    for (const d of order) {   // follow one digit from place to place: where only two places are left, exactly one is right
      const color = {}, link = {};
      for (let u = 0; u < U3; u++) { const m = pos[u * 10 + d]; if (bits(m) === 2) { const [a, b] = at(u, m); (link[a] = link[a] || []).push(b); (link[b] = link[b] || []).push(a); } }
      for (const start of Object.keys(link).map(Number)) {
        if (color[start]) continue;
        const group = [start]; color[start] = 1;
        for (const a of group) for (const b of link[a]) if (!color[b]) { color[b] = 3 - color[a]; group.push(b); }
        const A = group.filter(i => color[i] === 1), Z = group.filter(i => color[i] === 2), bit = 1 << d - 1;
        for (const [bad, good] of [[A, Z], [Z, A]]) if (bad.some(i => bad.some(j => j > i && T.peers[i].includes(j)))) return { r: 5, t: 'Chain', at: bad, see: good, d, out: bad.map(i => [i, bit]), why: () => `Follow the ${d}s. Where only two places are left, one is right and the other is wrong. So all marked cells are right together or wrong together. But two of them see each other, so they're all wrong: no ${d} there.` };
        const out = range(c.length).filter(i => has(i, d) && !group.includes(i) && T.peers[i].some(j => A.includes(j)) && T.peers[i].some(j => Z.includes(j)));
        if (out.length) return { r: 5, t: 'Chain', at: out, see: A, mid: Z, d, out: out.map(i => [i, bit]), why: () => `Follow the ${d}s. Where only two places are left, one is right and the other is wrong. So either all cells of the first color are ${d}, or all of the second. This spot sees both colors, so it can't be a ${d}.` };
      }
    }
    return null;
  }

  // every row, column and block adds up to 45. If just one cell sticks out (or in), you know it
  function rule45(P, v, T, name, r) {
    const n = P.n, full = n * (n + 1) / 2, areas = r === 2 ? range(3 * n).map(u => [u]) : range(2 * n - 2).map(k => { const u = k < n - 1 ? k : k + 1; return [u, u + 1]; });
    for (const us of areas) {
      const inside = new Set(us.flatMap(u => T.units[u])), all = full * us.length, inn = [], outs = []; let whole = 0, touch = 0;
      for (const [sum, cells] of P.cages) {
        const a = cells.filter(i => inside.has(i)); if (!a.length) continue;
        touch += sum; if (a.length === cells.length) whole += sum; else { inn.push(...a); outs.push(...cells.filter(i => !inside.has(i))); }
      }
      const where = us.length > 1 ? (us[0] < n ? 'rows ' : 'columns ') + us.map(u => u % n + 1).join(' and ') : name(us[0]), each = us.length > 1 ? 'Two ' + (us[0] < n ? 'rows' : 'columns') + ` make ${2 * full} together.` : 'Every ' + (us[0] < n ? 'row' : us[0] < 2 * n ? 'column' : 'block') + ` adds up to ${full}.`;
      const a = inn.filter(i => !v[i]), b = outs.filter(i => !v[i]), add = l => l.reduce((s, i) => s + v[i], 0);
      if (a.length === 1) { const d = all - whole - add(inn); return { r, t: 'Rule of ' + full, at: a, see: [...inside], put: [[a[0], d]], why: () => `${each} In ${where}, everything else makes ${all - d}. So this cell is ${d}.` }; }
      if (b.length === 1) { const d = touch - all - add(outs); return { r, t: 'Rule of ' + full, at: b, see: [...inside], put: [[b[0], d]], why: () => `${each} The cages that touch ${where} make ${touch}${outs.length > 1 ? `, or ${all + d} without the cells you already know outside` : ''}. That's ${d} too much, so the cell that sticks out is ${d}.` }; }
    }
    return null;
  }
  // a cage that can't do without some digit, with all its places for it in one line
  function mustHave(P, v, c, T, name) {
    for (const [sum, cells] of P.cages) {
      const free = cells.filter(i => !v[i]); if (free.length < 2) continue;
      let left = sum, had = 0, must = 511; for (const i of cells) if (v[i]) { left -= v[i]; had |= 1 << v[i] - 1; }
      for (const m of combos(free.length, left)) if (!(m & had) && fit(free.map(i => c[i]), m, free.map(() => 0))) must &= m;
      for (const d of digits(must)) {
        const own = free.filter(i => c[i] >> d - 1 & 1);
        for (const u of T.of[own[0]]) if (own.every(i => T.of[i].includes(u))) {
          const out = T.units[u].filter(i => !cells.includes(i) && c[i] >> d - 1 & 1); if (!out.length) continue;
          return { r: 3, t: 'The cage needs it', at: out, see: own, d, out: out.map(i => [i, 1 << d - 1]), why: () => `This cage can't make ${sum} without a ${d}, and inside the cage it only fits in ${name(u)}. So the rest of ${name(u)} can't have a ${d}.` };
        }
      }
    }
    return null;
  }

  const numbers = {
    fresh: P => ({ v: P.g.slice(), n: P.g.map(() => 0), x: P.g.map(() => 0) }),
    step: numStep,
    wrong: (P, S) => range(S.v.length).filter(i => S.v[i] && S.v[i] !== P.sol[i]),
    done: (P, S) => S.v.every((d, i) => d === P.sol[i])
  };

  // ✏️ EDIT: how many numbers are there at the start, from easy to master (before that comes a mini one with 6 × 6 cells)
  const GIVEN = [0, 40, 33, 28, 25, 23];
  PP.kinds.sudoku = { ...numbers, make(l, seed) {
    if (!l) { const R = PP.rnd(seed), sol = full(4, R), P = { k: 'sudoku', n: 4, g: sol.slice(), sol }; for (const i of R.mix(range(16))) { const a = P.g[i]; P.g[i] = 0; if (!PP.think(P, 1).ok) P.g[i] = a; if (P.g.filter(d => d).length < 9) break; } return P; }
    if (l === 1) { const R = PP.rnd(seed), sol = full(6, R), P = { k: 'sudoku', n: 6, g: sol.slice(), sol }; let left = 36; for (const i of R.mix(range(36))) { if (left <= 16) break; const a = P.g[i]; P.g[i] = 0; if (PP.think(P, 2).ok) left--; else P.g[i] = a; } return P; }
    l--;
    for (let t = 0; ; t++) {
      const R = PP.rnd(seed + t * 7919), sol = full(9, R), P = { k: 'sudoku', n: 9, g: sol.slice(), sol }; let left = 81;
      for (const i of R.mix(range(41))) {   // take numbers away in pairs that mirror each other, as long as a person can still solve it
        if (left <= GIVEN[l]) break;
        const j = 80 - i, a = P.g[i], b = P.g[j]; P.g[i] = P.g[j] = 0;
        if (PP.think(P, l).ok) left -= i === j ? 1 : 2; else { P.g[i] = a; P.g[j] = b; }
      }
      const r = PP.think(P, l); if (t > 60 || r.top === l || (l === 4 && r.hard > 3)) return P;   // is it as hard as it should be?
    }
  } };

  PP.kinds.cages = { ...numbers, make(l, seed) {
    const n = l > 1 ? 9 : l ? 6 : 4; if (l > 1) l--; const big = [2, 3, 3, 4, 4, 5][l];
    for (let t = 0; ; t++) {
      const R = PP.rnd(seed + t * 7919), sol = full(n, R), own = Array(n * n).fill(-1), T = grid(n); let cages = [];
      const near = i => [i % n ? i - 1 : -1, i % n < n - 1 ? i + 1 : -1, i - n, i + n].filter(j => j >= 0 && j < n * n);
      for (const i of R.mix(range(n * n))) {
        if (own[i] >= 0) continue;
        const cage = [i], size = 2 + R.int(big - 1); own[i] = cages.length;
        while (cage.length < size) { const next = cage.flatMap(near).filter(j => own[j] < 0 && !cage.some(k => sol[k] === sol[j])); if (!next.length) break; const j = R.pick(next); own[j] = cages.length; cage.push(j); }
        cages.push(cage);
      }
      cages.forEach((cage, a) => {   // a cage of one cell would give its number away: hang it onto a neighbor if that works
        if (cage.length > 1) return;
        const to = near(cage[0]).map(j => own[j]).find(b => b !== a && cages[b].length && cages[b].length < big && !cages[b].some(k => sol[k] === sol[cage[0]]));
        if (to !== undefined) { cages[to].push(cage[0]); own[cage[0]] = to; cages[a] = []; }
      });
      cages = cages.filter(g => g.length).map(g => [g.reduce((s, i) => s + sol[i], 0), g.sort((a, b) => a - b)]);
      const P = { k: 'cages', n, g: Array(n * n).fill(0), sol, cages };
      for (let help = 0; help < (l > 2 ? 12 : 26); help++) {   // stuck? Give a number (easy levels) or cut a cage in two (hard ones), and try again
        const r = PP.think(P, Math.max(2, l)), gifts = P.cages.filter(g => g[1].length < 2).length;
        if (r.ok) { if (t > 30 || l < 3 || (gifts < 6 - l && r.hard >= [1, 2, 4][l - 3])) return P; break; }   // (hard ones: hardly any cage of one cell, and some real thinking)
        const open = R.mix(range(n * n).filter(i => !r.S.v[i]));
        if (l < 3) { P.g[open[0]] = sol[open[0]]; continue; }
        const g = open.map(i => P.cages.find(g => g[1].includes(i))).sort((a, b) => b[1].length - a[1].length)[0]; if (g[1].length < 2) break;
        const part = [g[1][0]]; for (let k = 0; part.length < g[1].length >> 1 && k < 9; k++) { const j = g[1].find(j => !part.includes(j) && part.some(p => near(p).includes(j))); if (j !== undefined) part.push(j); }
        const rest = g[1].filter(i => !part.includes(i)), add = a => a.reduce((s, i) => s + sol[i], 0);
        P.cages.splice(P.cages.indexOf(g), 1, [add(part), part], [add(rest), rest]);
      }
    }
  } };
  if (typeof module !== 'undefined') module.exports = PP;
})(typeof self !== 'undefined' ? self : globalThis);
