'use strict';
/* The thinking part of a case: no pictures, no words. Runs in the page, in a Worker and in Node.
   n people and k columns (1 place, 2 thing, 3 time). In every column everybody has another value: 0 … n-1.
   A "ref" [c, v] points at one person: [0, 2] is suspect 2, [1, 0] is whoever was in place 0.
   Clues:  {t:'in', a:ref, c, m}     the person a has one of the values m (bits) in column c (c = 0: a is one of the suspects m)
           {t:'ord', a, b, c, r}     a and b in the order of column c: 'lt' before / left of, 'next' neighbours, 'just' right before
           {t:'xor', x, y}           exactly one of two clues is true
   by = who says it (a suspect) or -1 (found by Potato the dog, always true). In a case with a liar everything the liar says is false. */
const LOGIC = (() => {
  function rng(seed) {   // the same number always gives the same case, on every phone
    let a = seed >>> 0;
    const f = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    f.int = n => Math.floor(f() * n); f.pick = l => l[f.int(l.length)];
    f.mix = l => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = f.int(i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; };
    return f;
  }
  const bits = m => { const r = []; for (let i = 0; m >> i; i++) if (m >> i & 1) r.push(i); return r; }, one = m => m !== 0 && (m & m - 1) === 0, low = m => 31 - Math.clz32(m & -m);
  const REL = { lt: (i, j) => i < j, next: (i, j) => i - j === 1 || j - i === 1, just: (i, j) => i === j - 1 };

  // ---- the notebook: N[c][p] = what suspect p can still have in column c ----
  function fresh(P) { const full = (1 << P.n) - 1, N = [[...Array(P.n).keys()].map(p => 1 << p)]; for (let c = 1; c <= P.k; c++) N.push(Array(P.n).fill(full)); return N; }
  const copy = N => N.map(r => r.slice());
  const who = (N, [c, v]) => { let m = 0; for (let p = 0; p < N[0].length; p++) if (N[c][p] >> v & 1) m |= 1 << p; return m; };
  function broken(N) { const full = (1 << N[0].length) - 1; for (let c = 1; c < N.length; c++) { let all = 0; for (const m of N[c]) { if (!m) return true; all |= m; } if (all !== full) return true; } return false; }
  const solved = N => N.every(r => r.every(one));
  const strike = (N, out) => { for (const [p, c, v] of out) N[c][p] &= ~(1 << v); };

  // what a clue crosses out, seen on its own with this notebook: [[person, column, value] …]
  function moves(P, N, cl, neg) {
    const full = (1 << P.n) - 1, out = [], cut = (p, c, m) => { for (const v of bits(N[c][p] & m)) if (!out.some(o => o[0] === p && o[1] === c && o[2] === v)) out.push([p, c, v]); };
    if (cl.t === 'in') {
      const M = neg ? full & ~cl.m : cl.m, [ac, av] = cl.a; let W = who(N, cl.a);
      if (ac) for (const p of bits(W)) if (!(N[cl.c][p] & M)) { cut(p, ac, 1 << av); W &= ~(1 << p); }
      if (one(W) && cl.c) cut(low(W), cl.c, full & ~M);
      if (ac && cl.c && one(M)) for (let p = 0; p < P.n; p++) if (!(W >> p & 1)) cut(p, cl.c, M);
    } else if (cl.t === 'ord') {
      const f = REL[cl.r], A = bits(who(N, cl.a)), B = bits(who(N, cl.b)), sA = {}, sB = {}, at = (p, ref) => ref[0] === cl.c ? 1 << ref[1] : N[cl.c][p];
      for (const p of A) for (const q of B) {
        if (p === q) { if (neg) for (const i of bits(at(p, cl.a) & at(q, cl.b))) { sA[p] |= 1 << i; sB[q] |= 1 << i; } continue; }
        for (const i of bits(at(p, cl.a))) for (const j of bits(at(q, cl.b))) if (i !== j && f(i, j) !== !!neg) { sA[p] |= 1 << i; sB[q] |= 1 << j; }
      }
      for (const [L, s, ref] of [[A, sA, cl.a], [B, sB, cl.b]]) {
        for (const p of L) if (!s[p] && ref[0]) cut(p, ref[0], 1 << ref[1]);
        const left = L.filter(p => s[p]); if (left.length === 1 || !ref[0]) { const p = ref[0] ? left[0] : ref[1]; if (ref[0] !== cl.c) cut(p, cl.c, full & ~(s[p] || 0)); }
      }
    } else {
      const x = truth(P, N, cl.x), y = truth(P, N, cl.y);
      if (x >= 0) out.push(...moves(P, N, cl.y, x === 1)); else if (y >= 0) out.push(...moves(P, N, cl.x, y === 1));
    }
    return out;
  }
  function possible(P, N, cl, neg) {
    if (cl.t === 'in') { const M = neg ? ~cl.m : cl.m; return bits(who(N, cl.a)).some(p => N[cl.c][p] & M); }
    if (cl.t === 'xor') return true;
    const f = REL[cl.r], at = (p, ref) => ref[0] === cl.c ? 1 << ref[1] : N[cl.c][p];
    return bits(who(N, cl.a)).some(p => bits(who(N, cl.b)).some(q => p === q ? neg : bits(at(p, cl.a)).some(i => bits(at(q, cl.b)).some(j => i !== j && f(i, j) !== !!neg))));
  }
  const truth = (P, N, cl) => !possible(P, N, cl, false) ? 0 : !possible(P, N, cl, true) ? 1 : -1;   // 1 surely true, 0 surely false, -1 can't say yet

  // ---- one thought at a time, the easiest first. D = who can still be the liar (0: nobody lies in this case) ----
  const WEIGHT = { cross: 0, rest: 1, say: 1, link: 2, ord: 3, xor: 3, honest: 3, caught: 3, pair: 4, clash: 4, whatif: 5 };
  const kind = cl => cl.t === 'in' ? (cl.a[0] && cl.c ? 'link' : 'say') : cl.t;
  function step(P, N, D = 0, allow = null, deep = 6) {
    const ok = k => !allow || allow.has(k), n = P.n;
    for (let c = 1; c <= P.k; c++) for (let p = 0; p < n; p++) if (one(N[c][p])) { const out = []; for (let q = 0; q < n; q++) if (q !== p && N[c][q] & N[c][p]) out.push([q, c, low(N[c][p])]); if (out.length) return { k: 'cross', p, c, v: low(N[c][p]), out }; }
    for (let c = 1; c <= P.k; c++) for (let v = 0; v < n; v++) { const w = who(N, [c, v]); if (one(w)) { const p = low(w); if (!one(N[c][p])) return { k: 'rest', p, c, v, out: bits(N[c][p] & ~(1 << v)).map(x => [p, c, x]) }; } }
    for (const want of ['say', 'link', 'ord', 'xor']) if (ok(want)) {
      let best = null;
      P.clues.forEach((cl, i) => {
        if (kind(cl) !== want) return; let neg = false;
        if (D && cl.by >= 0) { if (D === 1 << cl.by) neg = true; else if (D >> cl.by & 1) return; }
        const out = moves(P, N, cl, neg); if (out.length && (!best || out.length > best.out.length)) best = { k: want, cl: i, neg, out };
      });
      if (best) return best;
    }
    if (ok('pair') && n > 3) for (let c = 1; c <= P.k; c++) for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      const m = N[c][p]; if (m === N[c][q] && bits(m).length === 2) { const out = []; for (let r = 0; r < n; r++) if (r !== p && r !== q) for (const v of bits(N[c][r] & m)) out.push([r, c, v]); if (out.length) return { k: 'pair', p, q, c, m, out }; }
    }
    if (!D || one(D)) return null;
    for (let i = 0; i < P.clues.length; i++) { const cl = P.clues[i]; if (cl.by < 0 || !(D >> cl.by & 1)) continue; const t = truth(P, N, cl); if (t === 1 && ok('honest')) return { k: 'honest', cl: i, out: [], D: D & ~(1 << cl.by) }; if (t === 0 && ok('caught')) return { k: 'caught', cl: i, out: [], D: 1 << cl.by }; }
    if (ok('clash') && bits(D).length > 2) for (let i = 0; i < P.clues.length; i++) for (let j = i + 1; j < P.clues.length; j++) {
      const a = P.clues[i], b = P.clues[j]; if (a.by < 0 || b.by < 0 || a.by === b.by || !(D >> a.by & 1) || !(D >> b.by & 1)) continue;
      const M = copy(N); strike(M, moves(P, M, a)); if (broken(M) || !possible(P, M, b, false)) return { k: 'clash', cl: i, cl2: j, out: [], D: 1 << a.by | 1 << b.by };
    }
    if (ok('whatif')) { let best = null; for (const s of bits(D)) { const r = run(P, copy(N), 1 << s, new Set(['say', 'link', 'ord', 'xor']), 0, best ? best.chain.length - 1 : deep); if (r.bad && (!best || r.steps.length < best.chain.length)) best = { k: 'whatif', p: s, chain: r.steps, out: [], D: D & ~(1 << s) }; } if (best) return best; }
    return null;
  }
  // think until it's solved, impossible or stuck
  function run(P, N, D, allow, deep, cap = 99) {
    const steps = []; let score = 0;
    for (;;) {
      if (broken(N)) return { N, D, steps, score, bad: true };
      if (solved(N) && (!D || one(D))) return { N, D, steps, score, ok: true };
      const s = step(P, N, D, allow, deep); if (!s) return { N, D, steps, score };
      if (WEIGHT[s.k]) { if (steps.length >= cap) return { N, D, steps, score }; steps.push(s); score += WEIGHT[s.k] + (s.chain ? s.chain.length : 0); }
      strike(N, s.out); if (s.D) D = s.D;
    }
  }
  const solve = (P, allow, deep) => run(P, fresh(P), P.lies ? (1 << P.n) - 1 : 0, allow, deep);

  // ---- how many solutions are there? Quick (thinks and tries), used while making a case ----
  function count(P, cap = 2) {
    let found = 0; const all = new Set(['say', 'link', 'ord', 'xor', 'pair']);
    const dive = (N, D) => { const r = run(P, N, D, all, 0); if (r.bad || found >= cap) return; if (r.ok) { if (P.clues.every(cl => holds(cl, inverse(r.N)) === !(D && cl.by >= 0 && D === 1 << cl.by))) found++; return; }
      let bc = 0, bp = 0, bn = 99; for (let c = 1; c <= P.k; c++) for (let p = 0; p < P.n; p++) { const l = bits(r.N[c][p]).length; if (l > 1 && l < bn) { bn = l; bc = c; bp = p; } }
      for (const v of bits(r.N[bc][bp])) { const M = copy(r.N); M[bc][bp] = 1 << v; dive(M, D); } };
    if (P.lies) for (let s = 0; s < P.n; s++) dive(fresh(P), 1 << s); else dive(fresh(P), 0);
    return found;
  }
  // is a clue true? I[c][v] = the person who has value v in column c, S[c][p] = the value of person p
  const inverse = N => { const S = N.map(r => r.map(low)), I = S.map(r => { const o = []; r.forEach((v, p) => { o[v] = p; }); return o; }); return { S, I }; };
  function holds(cl, X) {
    if (cl.t === 'xor') return holds(cl.x, X) !== holds(cl.y, X);
    const p = X.I[cl.a[0]][cl.a[1]]; if (cl.t === 'in') return (cl.m >> X.S[cl.c][p] & 1) === 1;
    const q = X.I[cl.b[0]][cl.b[1]]; return p !== q && REL[cl.r](X.S[cl.c][p], X.S[cl.c][q]);
  }

  // ---- making a case ----
  /* ✏️ EDIT: the five levels. n = suspects, k = columns, lies = one suspect lies, clues = how many at most, need = thoughts that have to come up,
     score = how hard (a sum over all the thoughts), is = how many clues may simply tell the answer to something, mix = how often which kind of clue comes. */
  const LEVELS = [null,
    { n: 4, k: 1, clues: 5, score: [3, 9], is: 1, need: [], allow: ['say'], mix: { is: 2, is2: 2, not: 4, not2: 2, either: 4, two: 4, trait: 7, trait2: 2 } },
    { n: 4, k: 2, clues: 7, score: [10, 18], is: 2, need: ['link'], allow: ['say', 'link'], mix: { is: 1, is2: 1, not: 3, not2: 2, either: 3, two: 3, trait: 5, trait2: 1, link: 5, link2: 3, nolink: 2 } },
    { n: 4, k: 3, clues: 8, score: [20, 30], is: 1, need: ['link', 'ord'], allow: ['say', 'link', 'ord', 'pair'], mix: { is: .4, is2: .4, not: 1, not2: 1, either: 2, two: 2, trait: 4, trait2: 1, link: 3, link2: 2, nolink: 2, ord: 6, ordv: 6, ordvv: 3 } },
    { n: 4, k: 2, lies: true, clues: 8, score: [31, 46], is: 9, need: ['whatif'], allow: ['say', 'link', 'honest', 'caught', 'clash', 'whatif'], mix: { is: 4, is2: 3, not: 3, not2: 2, either: 2, two: 2, trait: 5, trait2: 1, link: 2, link2: 3, nolink: 1 } },
    { n: 5, k: 2, last: ['thing', 'time'], lies: true, clues: 9, score: [47, 90], is: 3, need: ['whatif', 'ord'], allow: ['say', 'link', 'ord', 'xor', 'pair', 'honest', 'caught', 'clash', 'whatif'], mix: { is: .6, is2: .6, not: 1, not2: 1, either: 2, two: 2, trait: 5, trait2: 1, link: 3, link2: 3, nolink: 1, ord: 4, ordv: 5, ordvv: 3, xor: 4 } },
  ];
  // everything that could be said in this case, in a random order (kinds with a bigger mix number come first more often)
  function sayings(R, L, X, T, liar) {
    const { n, k } = L, full = (1 << n) - 1, list = [], own = (c, v) => X.I[c][v], ords = k > 2 ? [1, 3] : L.cols[2] === 'time' ? [1, 2] : [1];
    const add = (ty, cl) => { const w = L.mix[ty]; if (!w || holds(cl, X) === (cl.by >= 0 && cl.by === liar)) return; cl.ty = ty; list.push([R() ** (1 / w) , cl]); };
    const few = (f, cn) => { if (R() < cn) f(); };   // (kinds with very many forms: only some of them, or they'd push the others out)
    for (let s = -1; s < n; s++) {
      for (let c = 1; c <= k; c++) for (let v = 0; v < n; v++) {
        const o = own(c, v);
        if (s >= 0) {
          add('is', { t: 'in', a: [0, s], c, m: 1 << v, by: s }); add('not', { t: 'in', a: [0, s], c, m: full & ~(1 << v), by: s });
          if (n > 3) for (let w = v + 1; w < n; w++) few(() => add('either', { t: 'in', a: [0, s], c, m: 1 << v | 1 << w, by: s }), .7);
        }
        for (let q = 0; q < n; q++) if (q !== s) few(() => { add('is2', { t: 'in', a: [0, q], c, m: 1 << v, by: s }); if (s >= 0) add('not2', { t: 'in', a: [0, q], c, m: full & ~(1 << v), by: s }); }, .5);
        if (o !== s) {
          if (s >= 0) for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) if (p !== s && q !== s) few(() => add('two', { t: 'in', a: [c, v], c: 0, m: 1 << p | 1 << q, by: s }), .6);
          for (const t of T) if (s < 0 || !t.dog) few(() => add(s < 0 ? 'trait' : 'trait2', { t: 'in', a: [c, v], c: 0, m: t.m, see: t.id, by: s }), s < 0 ? 1 : .3);
          for (let d = c + 1; d <= k; d++) for (let w = 0; w < n; w++) if (own(d, w) !== s) few(() => { add(s < 0 ? 'link' : 'link2', { t: 'in', a: [c, v], c: d, m: 1 << w, by: s }); add('nolink', { t: 'in', a: [c, v], c: d, m: full & ~(1 << w), by: s }); }, s < 0 ? 1 : .3);
        }
      }
      if (s >= 0 && (L.mix.ord || L.mix.ordv)) for (const c of ords) for (const r of c === 1 ? ['lt', 'next'] : ['lt', 'just']) {
        for (let q = 0; q < n; q++) if (q !== s) { add('ord', { t: 'ord', a: [0, s], b: [0, q], c, r, by: s }); if (r !== 'next') add('ord', { t: 'ord', a: [0, q], b: [0, s], c, r, by: s }); }
        for (let d = 1; d <= k; d++) if (d !== c) for (let v = 0; v < n; v++) if (own(d, v) !== s) few(() => { add('ordv', { t: 'ord', a: [0, s], b: [d, v], c, r, by: s }); if (r !== 'next') add('ordv', { t: 'ord', a: [d, v], b: [0, s], c, r, by: s }); }, .5);
        for (let d = 1; d <= k; d++) for (let e = 1; e <= k; e++) if (d !== c && e !== c && (r !== 'next' || d < e || d === e)) for (let v = 0; v < n; v++) for (let w = 0; w < n; w++) if (own(d, v) !== own(e, w) && own(d, v) !== s && own(e, w) !== s) few(() => add('ordvv', { t: 'ord', a: [d, v], b: [e, w], c, r, by: s }), .06);
      }
    }
    if (L.mix.xor) for (let i = 0; i < 14; i++) {   // one right, one wrong
      const half = good => { for (let g = 0; g < 60; g++) { const c = 1 + R.int(k), p = R.int(n), v = R.int(n), d = 1 + R.int(k); const cl = R() < .5 || c === d ? { t: 'in', a: [0, p], c, m: 1 << v } : { t: 'in', a: [Math.min(c, d), v], c: Math.max(c, d), m: 1 << R.int(n) }; if (holds(cl, X) === good) return cl; } return null; };
      const a = half(true), b = half(false); if (a && b && !(a.a[0] === b.a[0] && a.a[1] === b.a[1] && a.c === b.c)) add('xor', R() < .5 ? { t: 'xor', x: a, y: b, by: -1 } : { t: 'xor', x: b, y: a, by: -1 });
    }
    return list.sort((a, b) => b[0] - a[0]).map(x => x[1]);
  }
  const simple = cl => cl.t === 'in' && one(cl.m) && (!cl.a[0] || !cl.c);   // tells somebody's place, thing or time straight away
  function attempt(R, L, T) {
    const { n, k } = L, allow = new Set(L.allow), liar = L.lies ? R.int(n) : -1, S = [[...Array(n).keys()]];
    for (let c = 1; c <= k; c++) S.push(R.mix(S[0]));
    const X = { S, I: S.map(r => { const o = []; r.forEach((v, p) => { o[v] = p; }); return o; }) }, say = sayings(R, L, X, T, liar), used = {}, P = { n, k, lies: !!L.lies, clues: [] };
    const seen = {}, room = cl => !(cl.see && seen[cl.see]) && (used[cl.ty] || 0) < (cl.ty === 'trait' || L.lies ? 3 : 2) && (!simple(cl) || P.clues.filter(simple).length < L.is), put = cl => { P.clues.push(cl); if (cl.see) seen[cl.see] = 1; used[cl.ty] = (used[cl.ty] || 0) + 1; };
    if (L.lies) { for (let s = 0; s < n; s++) { const cl = say.find(x => x.by === s && room(x)); if (!cl) return null; put(cl); }
      for (const cl of say) { if (P.clues.length >= L.clues + 9) return null; if (P.clues.includes(cl) || !room(cl) || (cl.by >= 0 && P.clues.filter(x => x.by === cl.by).length > 1)) continue; put(cl); if (P.clues.length >= L.clues && P.clues.length % 2 === 0 && count(P) === 1 && solve(P, allow, L.deep || 5).ok) break; }   // (first more than needed, then as few as possible)
    } else { let N = fresh(P);
      for (const cl of say) { if (P.clues.length > L.clues + 1) return null; if (!room(cl) || (cl.by >= 0 && P.clues.filter(x => x.by === cl.by).length > 1)) continue; if (!moves(P, N, cl).length && !(cl.t === 'xor' && P.clues.length < 3)) continue; put(cl); const r = run(P, N, 0, allow); N = r.N; if (r.ok) break; }
    }
    if (!solve(P, allow, L.deep || 5).ok) return null;
    const every = P.clues; for (let t = 0; t < 3; t++) { P.clues = every;   // (three ways to thin them out: fewer sentences to read are better)
    for (const cl of R.mix(P.clues)) { if (P.lies && cl.by >= 0 && P.clues.filter(x => x.by === cl.by).length < 2) continue; const all = P.clues; P.clues = all.filter(x => x !== cl); if (count(P) !== 1 || !solve(P, allow, L.deep || 5).ok) P.clues = all; }
    if (P.clues.length <= L.clues) break; }
    if (P.clues.length > L.clues) return null;
    const r = solve(P, allow, L.deep || 5), kinds = new Set(r.steps.map(s => s.k)); if (r.score < L.score[0] || r.score > L.score[1] || L.need.some(x => !kinds.has(x))) return null;
    if (L.see !== false && !P.clues.some(cl => cl.see)) return null;   // every case has something to look at
    if (L.lies || L.k > 2) for (let i = 0; i < P.clues.length; i++) { const Q = { ...P, clues: P.clues.filter((_, j) => j !== i) }; if (count(Q) < 2) return null; }   // (in the hard levels no clue is just talk)
    return Object.assign(P, { S, liar, score: r.score, steps: r.steps });
  }
  // the question of the case: whatever becomes clear last. Never something a single clue tells
  function pickGoal(R, P, cols) {
    const N = fresh(P), known = {}; let t = 0, D = P.lies ? (1 << P.n) - 1 : 0;
    const look = () => { for (const c of cols) for (let p = 0; p < P.n; p++) if (one(N[c][p]) && known[c + ' ' + p] === undefined) known[c + ' ' + p] = t; };
    for (;;) { const s = step(P, N, D); if (!s) break; if (s.k !== 'cross') t++; strike(N, s.out); if (s.D) D = s.D; look(); }
    const told = (c, p) => P.clues.some(cl => cl.t === 'in' && (cl.by < 0 || !P.lies) && one(cl.m) && (cl.a[0] === 0 ? cl.a[1] === p && cl.c === c && cl.m === 1 << P.S[c][p] : cl.c === 0 && cl.a[0] === c && cl.a[1] === P.S[c][p]));
    let best = []; for (const c of cols) { let top = -1, at = -1; for (let p = 0; p < P.n; p++) if (!told(c, p) && known[c + ' ' + p] > top) { top = known[c + ' ' + p]; at = p; } if (at >= 0) best.push([c, P.S[c][at], top]); }
    if (!best.length) return null; const max = Math.max(...best.map(b => b[2])); best = best.filter(b => b[2] >= max - 1); const b = R.pick(best); return [b[0], b[1]];
  }
  function make(seed, lv, traits, over) {
    const R = rng(seed), L = { ...LEVELS[lv], ...over };
    L.cols = L.cols || ['who', 'place', 'thing', 'time'].slice(0, L.k + 1); if (L.last) L.cols = ['who', 'place', L.last[R.int(L.last.length)]];
    for (let i = 0; i < (L.once ? 1 : 4000); i++) { const T = traits(R, L.n), P = attempt(R, L, T.list); if (P && (P.goal = pickGoal(R, P, L.goals || [1, 1, 2].slice(0, L.k + 1).filter(c => c <= L.k)))) { return Object.assign(P, { seed, lv, cols: L.cols, tries: i + 1, extra: T, R }); } }
    return null;
  }

  // ---- which clue speaks against suspect p being the one? ----
  function against(P, p) {
    const [gc, gv] = P.goal, neg = cl => P.lies && cl.by === P.liar;
    for (let i = 0; i < P.clues.length; i++) { const N = fresh(P); N[gc][p] = 1 << gv; for (let q = 0; q < P.n; q++) if (q !== p) N[gc][q] &= ~(1 << gv); if (P.clues[i].t !== 'xor' && !possible(P, N, P.clues[i], neg(P.clues[i]))) return { cl: i, neg: neg(P.clues[i]), direct: true }; }
    const N = fresh(P); let D = P.lies ? (1 << P.n) - 1 : 0, last = null;
    for (;;) { const s = step(P, N, D); if (!s) return last || { k: 'none' }; strike(N, s.out); if (s.D) D = s.D; if (s.k !== 'cross') last = s; if (!(N[gc][p] >> gv & 1)) return last; }
  }
  // the simplest possible check, only for proving things: tries every order in every column (and every liar)
  function every(P, cap = 2) {
    const perms = []; (function go(l, rest) { if (!rest.length) perms.push(l); rest.forEach((x, i) => go([...l, x], rest.filter((_, j) => j !== i))); })([], [...Array(P.n).keys()]);
    const inv = perms.map(p => { const o = []; p.forEach((v, i) => { o[v] = i; }); return o; }), id = perms[0], cols = cl => cl.t === 'xor' ? Math.max(cols(cl.x), cols(cl.y)) : Math.max(cl.a[0], cl.c, cl.b ? cl.b[0] : 0), by = [[], [], [], []]; P.clues.forEach(cl => by[cols(cl)].push(cl));
    let found = 0; const X = { S: [id], I: [id] };
    for (let s = P.lies ? 0 : -1; s < (P.lies ? P.n : 0); s++) (function go(c) { if (c > P.k) { found++; return; } for (let i = 0; i < perms.length && found < cap; i++) { X.S[c] = perms[i]; X.I[c] = inv[i]; if (by[c].every(cl => holds(cl, X) !== (s >= 0 && cl.by === s))) go(c + 1); } })(1);
    return found;
  }
  return { rng, bits, one, low, fresh, copy, who, broken, solved, strike, moves, possible, truth, step, run, solve, count, holds, inverse, make, against, every, sayings, LEVELS, WEIGHT, kind };
})();
if (typeof module !== 'undefined') module.exports = LOGIC;
