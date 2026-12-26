'use strict';
// Card Corner: the solver. It plays a deal in its head, the most promising position first, and never looks at the same position twice.
// Runs in its own worker so the page never waits, and in Node to prove which deals can be won. Every way it finds is played again with the real rules.
(function (root) {
  if (typeof importScripts === 'function' && !root.Rules) importScripts('rules.js');
  const Rules = typeof module !== 'undefined' && typeof require === 'function' ? require('./rules.js') : root.Rules;
  // a pile is a text, one letter for each card: 40 + face when open, 100 + face when face down
  const chr = String.fromCharCode, code = (t, i) => t.charCodeAt(i), POW = [1, 14, 196, 2744];
  const cut = (t, i) => { if (!i) return ''; const c = code(t, i - 1); return c >= 100 ? t.slice(0, i - 1) + chr(c - 60) : t.slice(0, i); };   // cards from i on leave, the next one turns over
  const openAt = t => { let i = 0; while (i < t.length && code(t, i) >= 100) i++; return i; };
  const fitsAlt = (d, c) => d % 13 === c % 13 + 1 && ((d / 13 ^ c / 13) & 1) === 1;
  let ha = 0, hb = 0;
  function mix(t, salt) { let a = 0x2545F491 ^ salt, b = 0x3C6EF372 + salt | 0; for (let i = 0; i < t.length; i++) { const c = code(t, i); a = Math.imul(a ^ c, 0x01000193); a ^= a >>> 15; b = Math.imul(b + c | 0, 0x5bd1e995); b ^= b >>> 13; } ha = ha + Math.imul(a ^ a >>> 16, 0x85ebca6b) | 0; hb = hb + Math.imul(b ^ b >>> 15, 0xc2b2ae35) | 0; }
  // the same columns in another order count as the same position
  function keyOf(P, n) { ha = hb = 0; for (let i = 0; i < n; i++) if (P[i]) mix(P[i], 7); for (let i = n; i < P.length; i++) mix(typeof P[i] === 'string' ? P[i] : chr(P[i] & 65535, P[i] >>> 16), 1000 + i * 77); return (ha >>> 0) * 2097152 + (hb >>> 11); }

  const ups = u => [u % 14, (u / 14 | 0) % 14, (u / 196 | 0) % 14, u / 2744 | 0];
  const safeUp = (u, s, r) => r < 2 || (u[s + 1 & 3] >= r && u[s + 3 & 3] >= r);
  const put = (P, a, x, b, y) => { const Q = P.slice(); Q[a] = x; Q[b] = y; return Q; };

  // Klondike and Yukon: 7 columns, [7] cards to draw in their order, [8] how many of them lie open, [9] the four piles above
  function genKlon(P, add, o) {
    const u = ups(P[9]); let empty = -1; for (let b = 6; b >= 0; b--) if (!P[b]) empty = b;
    for (let a = 0; a < 7; a++) { const t = P[a]; if (!t) continue; const c = code(t, t.length - 1) - 40, s = c / 13 | 0; if (u[s] === c % 13 && safeUp(u, s, c % 13)) return add(put(P, a, cut(t, t.length - 1), 9, P[9] + POW[s]), [a, 7 + s, 1]); }
    for (let s = 0; s < 4; s++) if (u[s] > 1) { const c = s * 13 + u[s] - 1; for (let b = 0; b < 7; b++) if (P[b] && fitsAlt(code(P[b], P[b].length - 1) - 40, c)) add(put(P, b, P[b] + chr(c + 40), 9, P[9] - POW[s]), [7 + s, b, 1]); }
    const seq = P[7], L = seq.length;
    if (L) {
      const take = k => {
        const c = code(seq, k) - 40, s = c / 13 | 0, r = c % 13, rest = seq.slice(0, k) + seq.slice(k + 1);
        const out = (b, y) => { const Q = P.slice(); Q[7] = rest; Q[8] = o.v === 3 ? k : 0; Q[b] = y; add(Q, ['T', b === 9 ? 7 + s : b, c]); };
        if (r === 12) { if (empty >= 0) out(empty, chr(c + 40)); } else for (let b = 0; b < 7; b++) if (P[b] && fitsAlt(code(P[b], P[b].length - 1) - 40, c)) out(b, P[b] + chr(c + 40));
        if (u[s] === r) out(9, P[9] + POW[s]);
      };
      if (o.v !== 3) for (let k = 0; k < L; k++) take(k);
      else { const w = P[8], seen = {}, t = k => { if (k >= 0 && !seen[k]) { seen[k] = 1; take(k); } }; for (let k = 2; k < L; k += 3) t(k); t(L - 1); for (let k = w + 2; k < L; k += 3) t(k); t(w - 1); }
    }
    for (let a = 0; a < 7; a++) {
      const t = P[a], n = t.length; if (!n) continue;
      const c = code(t, n - 1) - 40, s = c / 13 | 0; if (u[s] === c % 13) add(put(P, a, cut(t, n - 1), 9, P[9] + POW[s]), [a, 7 + s, 1]);
      for (let i = n - 1, lo = openAt(t); i >= lo; i--) { const x = code(t, i) - 40; if (x % 13 === 12) { if (i && empty >= 0) add(put(P, a, cut(t, i), empty, t.slice(i)), [a, empty, n - i]); } else for (let b = 0; b < 7; b++) if (b !== a && P[b] && fitsAlt(code(P[b], P[b].length - 1) - 40, x)) add(put(P, a, cut(t, i), b, P[b] + t.slice(i)), [a, b, n - i]); }
    }
  }
  function costKlon(P, o) {   // lower is better
    let h = P[7].length * o.w[0], up = 0; const u = ups(P[9]);
    for (let s = 0; s < 4; s++) up += u[s];
    h += (52 - up) * o.w[1];
    for (let a = 0; a < 7; a++) {
      const t = P[a], n = t.length; let low = [13, 13, 13, 13], dn = 0;
      for (let i = 0; i < n; i++) { const k = code(t, i), c = k >= 100 ? k - 100 : k - 40, s = c / 13 | 0, r = c % 13; if (k >= 100) dn++; if (low[s] < r) h += o.w[3]; if (r < low[s]) low[s] = r; if (o.y && i && k < 100 && code(t, i - 1) < 100 && !fitsAlt(code(t, i - 1) - 40, c)) h += o.w[4]; }
      h += dn * o.w[2];
    }
    return h;
  }

  // FreeCell: 8 columns, [8] free places, [9] the four piles above
  function genFree(P, add) {
    const u = ups(P[9]), cells = P[8]; let empty = -1, e = 0; for (let b = 7; b >= 0; b--) if (!P[b]) { empty = b; e++; }
    const out = [];
    for (let a = 0; a < 8; a++) if (P[a]) { const t = P[a], c = code(t, t.length - 1) - 40, s = c / 13 | 0; if (u[s] === c % 13) { const Q = put(P, a, t.slice(0, -1), 9, P[9] + POW[s]), m = [a, 8 + s, 1]; if (safeUp(u, s, c % 13)) return add(Q, m); out.push([Q, m]); } }
    for (let k = 0; k < cells.length; k++) { const c = code(cells, k) - 40, s = c / 13 | 0; if (u[s] === c % 13) { const Q = put(P, 8, cells.slice(0, k) + cells.slice(k + 1), 9, P[9] + POW[s]), m = ['C', 8 + s, c]; if (safeUp(u, s, c % 13)) return add(Q, m); out.push([Q, m]); } }
    const free = 4 - cells.length;
    for (let a = 0; a < 8; a++) {
      const t = P[a], n = t.length; if (!n) continue; let lo = n - 1; while (lo > 0 && fitsAlt(code(t, lo - 1) - 40, code(t, lo) - 40)) lo--;
      const c = code(t, n - 1) - 40; if (free) add(put(P, a, t.slice(0, -1), 8, [...cells + chr(c + 40)].sort().join('')), [a, 'C', 1]);
      if (empty >= 0) { const most = Math.min(n - lo, (free + 1) << (e - 1)); if (n > 1) add(put(P, a, t.slice(0, -1), empty, t.slice(-1)), [a, empty, 1]); if (most > 1 && most < n) add(put(P, a, t.slice(0, n - most), empty, t.slice(n - most)), [a, empty, most]); }
      for (let i = lo; i < n; i++) if (n - i <= (free + 1) << e) { const x = code(t, i) - 40; for (let b = 0; b < 8; b++) if (b !== a && P[b] && fitsAlt(code(P[b], P[b].length - 1) - 40, x)) add(put(P, a, t.slice(0, i), b, P[b] + t.slice(i)), [a, b, n - i]); }
    }
    for (let k = 0; k < cells.length; k++) { const c = code(cells, k) - 40, rest = cells.slice(0, k) + cells.slice(k + 1); if (empty >= 0) add(put(P, 8, rest, empty, chr(c + 40)), ['C', empty, c]); for (let b = 0; b < 8; b++) if (P[b] && fitsAlt(code(P[b], P[b].length - 1) - 40, c)) add(put(P, 8, rest, b, P[b] + chr(c + 40)), ['C', b, c]); }
    for (const [Q, m] of out) add(Q, m);
  }
  function costFree(P, o) {
    const u = ups(P[9]); let h = (52 - u[0] - u[1] - u[2] - u[3]) * o.w[0] + P[8].length * o.w[1];
    for (let a = 0; a < 8; a++) { const t = P[a], n = t.length; if (!n) { h -= o.w[2]; continue; } const low = [13, 13, 13, 13]; let min = 13;
      for (let i = 0; i < n; i++) { const c = code(t, i) - 40, s = c / 13 | 0, r = c % 13; if (r === u[s]) h += (n - 1 - i) * o.w[3]; if (min < r) h += o.w[4]; if (r < min) min = r; if (i && !fitsAlt(code(t, i - 1) - 40, c)) h += o.w[5]; } }
    return h;
  }

  // Spider: 10 columns, [10] cards to deal, [11] finished suits
  function runOut(Q, b) { const t = Q[b], i = t.length - 13; if (i < 0) return; const k = code(t, i); if (k >= 100 || (k - 40) % 13 !== 12) return; for (let j = 1; j < 13; j++) if (code(t, i + j) !== k - j) return; Q[b] = cut(t, i); Q[11]++; }
  function genSpider(P, add) {
    let empty = -1, all = 0; for (let b = 9; b >= 0; b--) { all += P[b].length; if (!P[b]) empty = b; }
    if (P[10] && (empty < 0 || all < 10)) { const Q = P.slice(), d = P[10]; Q[10] = d.slice(0, -10); for (let c = 0; c < 10; c++) Q[c] += d[d.length - 1 - c]; for (let c = 0; c < 10; c++) runOut(Q, c); add(Q, [10, 0, 10]); }
    for (let a = 0; a < 10; a++) {
      const t = P[a], n = t.length; if (!n) continue; let lo = n - 1; while (lo > 0 && code(t, lo - 1) === code(t, lo) + 1 && (code(t, lo) - 40) % 13 !== 12) lo--;
      for (let i = n - 1; i >= lo; i--) { const r = (code(t, i) - 40) % 13; if (i && empty >= 0) { const Q = put(P, a, cut(t, i), empty, t.slice(i)); add(Q, [a, empty, n - i]); }
        if (r < 12) for (let b = 0; b < 10; b++) if (b !== a && P[b] && (code(P[b], P[b].length - 1) - 40) % 13 === r + 1) { const Q = put(P, a, cut(t, i), b, P[b] + t.slice(i)); runOut(Q, b); add(Q, [a, b, n - i]); } }
    }
  }
  function costSpider(P, o) {
    let h = -P[11] * o.w[0] + P[10].length * o.w[1];
    for (let a = 0; a < 10; a++) { const t = P[a], n = t.length; if (!n) { h -= o.w[2]; continue; } let run = 1;
      for (let i = 0; i < n; i++) { const k = code(t, i); if (k >= 100) { h += o.w[3]; continue; } if (!i || code(t, i - 1) >= 100) { if (!i && (k - 40) % 13 === 12) h -= 4; continue; } const p = code(t, i - 1); if (p === k + 1 && (k - 40) % 13 !== 12) { run++; h -= o.w[4] + (run > 4 ? 1 : 0); } else { run = 1; if ((p - 40) % 13 === (k - 40) % 13 + 1) h -= o.w[5]; else h += (p - 40) % 13 < (k - 40) % 13 ? o.w[6] + 1 : o.w[6]; } } }
    return h;
  }

  // the most promising position first; noise shakes up the order for another try
  function search(P0, n, gen, cost, done, o, limit, until, noise, rnd) {
    const seen = new Set([keyOf(P0, n)]), par = [-1], mv = [null], heap = []; let low = 0, k = 0, size = 1; const base = Math.round(cost(P0, o)) + 4000; (heap[4000] = [[P0, 0]]); low = 4000;
    if (done(P0)) return { r: 'yes', path: [], n: 0 }; let hit = -1;
    while (size > 0 && hit < 0) {
      while (!heap[low] || !heap[low].length) low++;
      const [P, me] = heap[low].pop(); size--; if (++k > limit || (!(k & 127) && Date.now() > until)) return { r: 'maybe', n: k };
      gen(P, (Q, m) => { if (hit >= 0) return; const key = keyOf(Q, n); if (seen.has(key)) return; seen.add(key); const i = par.length; par.push(me); mv.push(m); if (done(Q)) { hit = i; return; } const h = Math.max(0, Math.round(cost(Q, o) + (noise ? rnd() * noise : 0)) - base + 8000); (heap[h] || (heap[h] = [])).push([Q, i]); if (h < low) low = h; size++; }, o);
    }
    if (hit < 0) return { r: 'no', n: k };
    const path = []; for (let i = hit; i > 0; i = par[i]) path.push(mv[i]); return { r: 'yes', path: path.reverse(), n: k };
  }

  // Spider: all promising positions go forward together, one move at a time, and only the best stay in the race.
  // New cards are only taken when nothing else is left to try, from the best positions seen until then (that's how good players do it)
  function race(P0, n, gen, cost, done, o, width, until) {
    const seen = new Set([keyOf(P0, n)]), par = [-1], mv = [null], best = list => {
      if (list.length <= width) return list; list.sort((a, b) => a[2] - b[2]); if (!o.cap) { list.length = width; return list; }
      const out = [], many = new Map(); for (const x of list) { let sig = ''; for (let c = 0; c < 10; c++) sig += openAt(x[0][c]); const k = many.get(sig) || 0; if (k < o.cap) { many.set(sig, k + 1); out.push(x); if (out.length >= width) break; } } return out;   // not too many that look alike
    }; let now = [[P0, 0, 0]], pool = [], hit = -1, k = 0, step = 0;
    while (now.length && hit < 0) {
      const next = []; for (const [P, me] of now) { if (!(++k & 127) && Date.now() > until) return { r: 'maybe', n: k }; gen(P, (Q, m) => { if (hit >= 0) return; const key = keyOf(Q, n); if (seen.has(key)) return; seen.add(key); const i = par.length; par.push(me); mv.push(m); if (done(Q)) hit = i; else (m[0] === 10 && m[2] === 10 ? pool : next).push([Q, i, cost(Q, o)]); }, o); if (hit >= 0) break; }
      if (next.length && ++step < o.steps) now = best(next); else { now = best(pool); pool = []; step = 0; }
    }
    if (hit < 0) return { r: 'maybe', n: k };
    const path = []; for (let i = hit; i > 0; i = par[i]) path.push(mv[i]); return { r: 'yes', path: path.reverse(), n: k };
  }

  // Golf, TriPeaks and Pyramid are small enough to go through one after the other
  function small(s, limit, until) {
    const C = Rules.GAMES[s.g], seen = new Set(), path = []; let k = 0, stop = false;
    const spots = C.spots || 7, key = () => { ha = hb = 0; for (let a = 0; a < spots; a++) mix(chr(s.p[a].length), a * 991); mix(chr(s.p[C.stock].length, s.pass), 5e5); if (C.pairs) mix(chr(...s.p[C.waste], 99, ...s.p[C.stock]), 6e5); else mix(chr(s.f[s.p[C.waste][s.p[C.waste].length - 1]] % 13), 7e5); return (ha >>> 0) * 2097152 + (hb >>> 11); };
    const dead = () => { if (!C.pairs) return false; const left = Array(13).fill(0); s.p.forEach((q, a) => { if (a < 30) for (const c of q) left[s.f[c] % 13]++; }); for (let r = 0; r < 6; r++) { let need = 0, other = 0; for (let a = 0; a < 28; a++) for (const c of s.p[a]) { const x = s.f[c] % 13; if (x === r) need++; if (x === 11 - r) other++; } if (need > left[11 - r] || other > left[r]) return true; } return false; };
    const go = () => {
      if (Rules.won(s)) return true; if (stop || ++k > limit || (!(k & 255) && Date.now() > until)) { stop = true; return false; }
      const id = key(); if (seen.has(id) || dead()) return false; seen.add(id);
      let list = Rules.moves(s); const king = C.pairs && list.find(m => m[1] === C.done); if (king) list = [king]; else list = list.map(m => [Rules.worth(s, m), m]).sort((x, y) => y[0] - x[0]).map(x => x[1]);
      for (const m of list) { const [a, b, n] = m, was = [s.p[a].slice(), s.p[b].slice(), C.done && s.p[C.done].slice(), s.pass, s.n]; Rules.go(s, a, b, n); path.push(m); if (go()) return true; path.pop(); s.p[a] = was[0]; s.p[b] = was[1]; if (C.done) s.p[C.done] = was[2]; s.pass = was[3]; s.n = was[4]; if (stop) return false; }
      return false;
    };
    const ok = go(); return { r: ok ? 'yes' : stop ? 'maybe' : 'no', path, n: k };
  }

  // leaves out the moves a way doesn't need, so hints look sensible
  function shorten(s0, list, until) {
    const works = (l, from, s1) => { const s = { ...s1, p: s1.p.map(q => q.slice()), d: s1.d.slice() }; for (let i = from; i < l.length; i++) { if (!Rules.can(s, ...l[i])) return false; Rules.go(s, ...l[i]); } return Rules.won(s); };
    const s = { ...s0, p: s0.p.map(q => q.slice()), d: s0.d.slice() };
    for (let i = 0; i < list.length;) { let cut = 0; if (Date.now() < until) for (const k of [1, 2, 3]) if (works(list, i + k, s)) { cut = k; break; } if (cut) list = list.slice(0, i).concat(list.slice(i + cut)); else { Rules.go(s, ...list[i]); i++; } }
    return list;
  }

  const W = { klondike: [3, 2, 9, 5, 0], yukon: [0, 3, 7, 4, 3], freecell: [3, 5, 8, 2, 2, 1], spider1: [60, 0.4, 14, 10, 4, 1, 3], spider2: [60, 0.6, 16, 10, 4, 1, 3], spider4: [70, 0.8, 18, 10, 5, 2, 3] };
  // can this game still be won? → { r: 'yes' | 'no' | 'maybe', moves (for yes), n: positions looked at }
  function solve(s0, { max = 60000, ms = 8000, tries = 4, w, width = 0, cap = 0 } = {}) {
    const until = Date.now() + ms, copy = () => ({ ...s0, p: s0.p.map(q => q.slice()), d: s0.d.slice() }), g = s0.g, C = Rules.GAMES[g]; let res;
    if (C.onWaste || C.pairs) { res = small(copy(), max * 12, until); return res.r === 'yes' ? { r: 'yes', moves: shorten(s0, res.path, Date.now() + 200), n: res.n } : { r: res.r, n: res.n }; }
    const T = (a, from = 0) => s0.p[a].map((c, i) => chr(s0.f[c] + (i < (a < C.cols ? s0.d[a] : 0) ? 100 : 40))).join(''), o = { v: s0.v, w: w || W[g === 'spider' ? g + s0.v : g], y: g === 'yukon', steps: s0.p[10] && s0.p[10].length > 9 ? 70 : 400, cap }; let P, gen, cost, done;
    const up = C.found ? [0, 1, 2, 3].reduce((k, i) => k + s0.p[C.found + i].length * POW[i], 0) : 0, FULL = 13 * (1 + 14 + 196 + 2744);
    if (g === 'spider') { P = [...Array(10).keys()].map(a => T(a)); P[10] = T(10); P[11] = s0.p.slice(11).filter(q => q.length).length; gen = genSpider; cost = costSpider; done = Q => Q[11] === 8; }
    else if (g === 'freecell') { P = [...Array(8).keys()].map(a => T(a)); P[8] = [12, 13, 14, 15].map(a => T(a)).sort().join(''); P[9] = up; gen = genFree; cost = costFree; done = Q => Q[9] === FULL; }
    else { P = [...Array(7).keys()].map(a => T(a)); const st = g === 'klondike' ? T(11) : '', wa = g === 'klondike' ? T(12) : ''; P[7] = wa + [...st].reverse().join(''); P[8] = s0.v === 3 ? wa.length : 0; P[9] = up; gen = genKlon; cost = costKlon; done = Q => Q[9] === FULL; }
    const rnd = Rules.rng(s0.no + 5); let n = 0;
    if (width) { res = race(P, C.cols, gen, cost, done, o, width, until); n = res.n; if (res.r === 'yes') tries = 0; }
    for (let k = 0; k < tries; k++) { const end = k === tries - 1; res = search(P, C.cols, gen, cost, done, o, end ? max - n : max / 12, until, k ? 6 + k * 4 : 0, rnd); n += res.n; if (res.r !== 'maybe' || Date.now() > until) break; }
    if (res.r !== 'yes') return { r: res.r, n };
    // play it again with the real rules (this also puts in the "take new cards" steps)
    const s = copy(), out = [], go = m => { if (!Rules.can(s, ...m)) return false; Rules.go(s, ...m); out.push(m); return true; };
    for (const [a, b, x] of res.path) {
      let m = [a, b, x];
      if (a === 'T') { let i = 0; while (!s.p[12].length || s.f[s.p[12][s.p[12].length - 1]] !== x) { if (++i > 60 || !go(s.p[11].length ? [11, 12, Rules.drawN(s)] : [12, 11, 0])) return { r: 'maybe', n, bug: 1 }; } m = [12, b, 1]; }
      else if (a === 'C') m = [[12, 13, 14, 15].find(c => s.p[c].length && s.f[s.p[c][0]] === x), b, 1]; else if (b === 'C') m = [a, [12, 13, 14, 15].find(c => !s.p[c].length), 1];
      if (!go(m)) return { r: 'maybe', n, bug: 2 };
    }
    return Rules.won(s) ? { r: 'yes', moves: shorten(s0, out, Date.now() + 250), n } : { r: 'maybe', n, bug: 3 };
  }
  if (typeof module !== 'undefined') module.exports = { solve, W };
  else if (typeof importScripts === 'function') onmessage = e => { const q = e.data; try { const s = Rules.replay(q.g, q.v, q.no, q.list); postMessage({ id: q.id, ...solve(s, q) }); } catch (err) { postMessage({ id: q.id, r: 'maybe', n: 0 }); } };
  else root.Solver = { solve };
})(typeof self !== 'undefined' ? self : this);
