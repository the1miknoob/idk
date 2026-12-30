// The thinking part, the same for all games. Runs in a Worker, so the page never gets stuck.
// Most games: look ahead move by move until the time is up. Hex and dots and boxes: play the game to its end thousands of times and count who wins.
'use strict';
const Think = (() => {
  const WIN = 1e6, BIG = 9e5, INF = 1e9, SIZE = 1 << 18, MASK = SIZE - 1, OUT = { late: true };
  const tk = new Int32Array(SIZE), tv = new Int32Array(SIZE), ti = new Int16Array(SIZE), td = new Int8Array(SIZE), tf = new Uint8Array(SIZE);   // what was already worked out, by position
  let limit = 0, nodes = 0, H = 0, K = 0, last = '';
  const now = () => performance.now(), listOf = (G, s) => G.near ? G.near(s) : G.moves(s);
  // ✏️ EDIT: the four levels. d: how many moves it looks ahead · miss: how often it overlooks an answer · blind: how often it overlooks its own win · fuzz: how much its judgement wobbles · ms: time
  const LEVELS = [{ d: 2, miss: .5, blind: .25, fuzz: 2.2 }, { d: 2, miss: .1, blind: .03, fuzz: .8 }, { d: 4, miss: 0, blind: 0, fuzz: .25, ms: 600 }, { d: 60, ms: 1500 }];
  const OWN = {   // games that need other numbers
    four: [{ miss: .6, fuzz: 2.6 }, { d: 3 }, { d: 6 }], tumble: [{ miss: .62, fuzz: 2.8 }, { d: 3, fuzz: .6 }, { d: 5 }], five: [{ miss: .5, fuzz: 4.5, loose: .35 }, { miss: .08, fuzz: 1.2 }, { d: 2, fuzz: .45 }], reversi: [{ fuzz: 3 }, { fuzz: 1.6 }, { d: 3 }], checkers: [{ miss: .72, fuzz: 3.4 }, { d: 3, miss: .06, fuzz: .5 }, { d: 5 }],
    mill: [{ miss: .6, fuzz: 3 }, { d: 2, fuzz: .7 }, { d: 3 }], mancala: [{ d: 1, fuzz: 1.6 }, { d: 2, fuzz: 1 }, { d: 5 }], ultimate: [{ fuzz: 2 }, { d: 2 }, { d: 4 }], hex: [{ miss: .85, fuzz: 3.6 }, { fuzz: .6 }], snails: [{ miss: .7, fuzz: 3.8 }, { d: 2 }, { d: 3 }], takeover: [{ d: 1, miss: 0, fuzz: 3 }, { d: 1, miss: 0, fuzz: .6 }, { d: 2, miss: 0, fuzz: .15 }],
  };
  function hash(s) {
    const b = s.b; let h = s.t ? 0x51ed270b : 0x2f0b4c47, k = Math.imul(s.e + 7, 0x9e3779b1); for (let i = 0; i < b.length; i++) if (b[i]) { h = Math.imul(h ^ (b[i] * 977 + i * 31), 0x5bd1e995); h ^= h >>> 15; k = Math.imul(k ^ (b[i] * 131 + i * 7919), 0x01000193); k ^= k >>> 13; } H = (h ^ s.e * 131) >>> 0; K = k | 1;
  }
  const still = (z, s) => z.w >= 0 ? z.w === 2 ? 0 : z.w === s.t ? BIG : -BIG : null;
  function go(G, s, d, a, b, ply) {   // how good s is for the one whose turn it is
    if (s.w >= 0) return s.w === 2 ? 0 : s.w === s.t ? WIN - ply : ply - WIN;
    if (d <= 0) { if (!G.hot || ply > 40 || !G.hot(s)) return G.value(s); d = 1; }   // (never stops in the middle of a capture)
    if (!(++nodes & 127) && now() > limit) throw OUT;
    hash(s); const slot = H & MASK, key = K; let first = -1;
    if (tk[slot] === key) { if (td[slot] >= d) { let v = tv[slot]; if (v > BIG) v -= ply; else if (v < -BIG) v += ply; const f = tf[slot]; if (f === 0 || (f === 1 && v >= b) || (f === 2 && v <= a)) return v; } first = ti[slot]; }
    const M = listOf(G, s), n = M.length, kids = new Array(n), order = new Array(n); for (let i = 0; i < n; i++) order[i] = i;
    if (n > 1 && d > 1 && !G.near) { const sc = new Array(n); for (let i = 0; i < n; i++) { const z = kids[i] = G.play(s, M[i]), e = still(z, s); sc[i] = i === first ? INF : e !== null ? e : z.t === s.t ? G.value(z) : -G.value(z); } order.sort((x, y) => sc[y] - sc[x]); }   // (the moves that look best first: then most others can be skipped)
    else if (first > 0 && first < n) { order[0] = first; order[first] = 0; }
    let best = -INF, bi = 0; const a0 = a, d2 = n === 1 && ply < 30 ? d : d - 1;   // (only one move: that costs no depth)
    for (let j = 0; j < n; j++) {
      const i = order[j], z = kids[i] || G.play(s, M[i]); let v;
      if (z.t === s.t) v = go(G, z, d2, a, b, ply + 1);
      else if (j && d > 1) { v = -go(G, z, d2, -a - 1, -a, ply + 1); if (v > a && v < b) v = -go(G, z, d2, -b, -v, ply + 1); }
      else v = -go(G, z, d2, -b, -a, ply + 1);
      if (v > best) { best = v; bi = i; if (v > a) a = v; if (a >= b) break; }
    }
    tk[slot] = key; tv[slot] = best > BIG ? best + ply : best < -BIG ? best - ply : best; ti[slot] = bi; td[slot] = Math.min(d, 100); tf[slot] = best >= b ? 1 : best <= a0 ? 2 : 0;
    return best;
  }
  function clear(G) { const id = Object.keys(Games).find(k => Games[k] === G); if (id !== last) { tk.fill(0); last = id; } }
  const shuffle = (l, rnd) => { for (let i = l.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };
  function deepen(G, s, ms, max, rnd = Math.random) {   // deeper and deeper until the time is up → { m, v, d }
    clear(G); limit = now() + ms; nodes = 0; let kids = shuffle(listOf(G, s).map(m => { const z = G.play(s, m), e = still(z, s); return { m, z, v: e !== null ? e : z.t === s.t ? G.value(z) : -G.value(z) }; }), rnd).sort((a, b) => b.v - a.v), best = kids[0], d = 1;
    if (kids.length > 1 || G.hot) for (; d <= max; d++) {
      let a = -INF, top = null;
      try { for (const k of kids) { const same = k.z.t === s.t; let v; if (top && !same) { v = -go(G, k.z, d - 1, -a - 1, -a, 1); if (v > a) v = -go(G, k.z, d - 1, -INF, -a, 1); } else v = same ? go(G, k.z, d - 1, a, INF, 1) : -go(G, k.z, d - 1, -INF, -a, 1); if (v > a) { a = v; top = k; k.v = v; } } }
      catch (e) { if (e !== OUT) throw e; if (top && top !== kids[0]) best = top; break; }   // (time's up in the middle: a better move found so far still counts)
      best = top; kids = [top, ...kids.filter(k => k !== top)]; if (Math.abs(a) > BIG) break;
    }
    return { m: best.m, v: best.v, d };
  }
  function scores(G, s, d, ms = 4000, loose = false) {   // the exact worth of every move, looking d moves ahead (shallower when the time runs out)
    clear(G); limit = now() + ms; const M = loose && G.near ? G.near(s, 22, true) : listOf(G, s), Z = M.map(m => G.play(s, m)); let out = Z.map(z => { const e = still(z, s); return e !== null ? e : z.t === s.t ? G.value(z) : -G.value(z); }); const plain = out.slice();
    for (let k = Math.min(2, d); k <= d; k++) try { out = Z.map(z => z.t === s.t ? go(G, z, k - 1, -INF, INF, 1) : -go(G, z, k - 1, -INF, INF, 1)); } catch (e) { if (e !== OUT) throw e; break; }
    return { M, out, plain };
  }
  // the move of a level. soft: how often in a row the person has lost on the easiest level (then it gets a little easier still)
  function pick(G, s, level, { ms, rnd = Math.random, soft = 0, over } = {}) {
    const all = G.moves(s); if (all.length === 1) return { m: all[0], v: 0, d: 0 }; const id = Object.keys(Games).find(k => Games[k] === G);
    const P = { ...LEVELS[level - 1], ...((OWN[id] || [])[level - 1]) }; if (ms) P.ms = ms; if (over) Object.assign(P, over); else if (level === 1) { P.miss = Math.min(.8, P.miss + soft * .12); P.fuzz *= 1 + Math.min(3, soft) * .25; }
    if (id === 'four' && s.n < 2 && level > 2) return { m: 3, v: 6, d: 1 };   // (the middle is known to be the best start)
    if (id === 'fleet') return fleet(G, s, level, rnd); if (id === 'dots') return dots(G, s, level, P, rnd); if (id === 'hex' && level > 2) return hex(G, s, level === 3 ? { n: 350 } : { ms: P.ms }, rnd);
    if (level === 4) return deepen(G, s, P.ms, P.d, rnd);
    const { M, out, plain } = scores(G, s, P.d, P.ms || 900, P.loose && rnd() < P.loose); let best = -INF, k = 0;
    for (let i = 0; i < M.length; i++) {
      let v = P.miss && rnd() < P.miss ? plain[i] : out[i]; if (plain[i] >= BIG) v = P.blind && rnd() < P.blind ? 0 : 2 * BIG; else if (v > BIG) v = BIG / 2; else if (v < -BIG) v = -BIG / 2 + v / 1e3;
      v += (rnd() + rnd() + rnd() - 1.5) * P.fuzz * G.unit; if (v > best) { best = v; k = i; }
    }
    return { m: M[k], v: out[k], d: P.d };
  }

  // ---------- Playing to the end many times (a tree of tries, the good ones are tried more often) ----------
  function tries(A, root, turn, { n = 1e9, ms = 1e9 }, rnd) {
    const node = (b, t) => { const m = A.moves(b); return { t, m, k: new Array(m.length), n: new Float32Array(m.length), w: new Float32Array(m.length), rn: new Float32Array(m.length).fill(6), rw: Float32Array.from(m, x => 3 + 3 * (A.like ? A.like(b, x, t) : 0)), N: 1 }; };
    const top = node(root, turn), end = now() + ms, own = new Uint8Array(root.length); let count = 0; if (!top.m.length) return null;
    for (; count < n && (count & 31 || now() < end); count++) {
      const b = root.slice(), way = []; let at = top, t = turn; own.fill(0);
      for (;;) {
        const c = .35 * Math.sqrt(Math.log(at.N + 1)); let best = -1, bi = 0; for (let i = 0; i < at.m.length; i++) { const k = at.n[i], beta = Math.sqrt(400 / (3 * k + 400)), q = (k ? (1 - beta) * at.w[i] / k : 0) + beta * at.rw[i] / at.rn[i] + (k ? c / Math.sqrt(k) : c); if (q > best) { best = q; bi = i; } }
        const m = at.m[bi]; b[m] = t + 1; own[m] = t + 1; way.push([at, bi]); t = 1 - t;
        if (!at.k[bi]) { if (at.n[bi] >= 2 || at === top) at.k[bi] = node(b, t); break; } at = at.k[bi]; if (!at.m.length) break;
      }
      const red = A.roll(b, t, own, rnd);   // 1: red won, 0: blue won
      for (const [x, i] of way) { const r = x.t ? 1 - red : red; x.N++; x.n[i]++; x.w[i] += r; for (let j = 0; j < x.m.length; j++) if (own[x.m[j]] === x.t + 1) { x.rn[j]++; x.rw[j] += r; } }
    }
    let bi = 0; for (let i = 1; i < top.m.length; i++) if (top.n[i] > top.n[bi]) bi = i;
    return { m: top.m[bi], v: Math.round((top.w[bi] / Math.max(1, top.n[bi]) - .5) * 200), d: count, share: top.w[bi] / Math.max(1, top.n[bi]) };
  }
  const HX = Games.hex, RING = HX.NB.map((_, i) => { const r = i / 9 | 0, c = i % 9; return [[-1, 0], [-1, 1], [0, 1], [1, 0], [1, -1], [0, -1]].map(([y, x]) => r + y >= 0 && c + x >= 0 && r + y < 9 && c + x < 9 ? i + y * 9 + x : -1); });
  const saves = (b, i, me) => { const R = RING[i]; for (let k = 0; k < 6; k++) { const x = R[(k + 1) % 6]; if (x >= 0 && !b[x]) { const a = R[k], c = R[(k + 2) % 6]; if (a >= 0 && c >= 0 && b[a] === me && b[c] === me) return x; } } return -1; };   // (the other one steps between two of mine: the second way still joins them)
  const redWins = b => { const seen = new Uint8Array(81), q = []; for (let i = 0; i < 9; i++) if (b[i] === 1) { seen[i] = 1; q.push(i); } while (q.length) { const x = q.pop(); if (x > 71) return 1; for (const y of HX.NB[x]) if (b[y] === 1 && !seen[y]) { seen[y] = 1; q.push(y); } } return 0; };
  function hex(G, s, time, rnd) {
    const M = G.moves(s); for (const p of [s.t, 1 - s.t]) for (const m of M) if (m < 81) { const b = s.b; b[m] = p + 1; const done = G.far(b, p) === 0; b[m] = 0; if (done && (p === s.t || M.filter(x => { b[x] = p + 1; const w = x < 81 && G.far(b, p) === 0; b[x] = 0; return w; }).length)) return { m, v: p === s.t ? WIN - 1 : 0, d: 1 }; }   // wins now, or stops the other one from winning
    if (M.includes(81)) { const i = s.b.findIndex(x => x), r = i / 9 | 0, c = i % 9; if (Math.abs(r - 4) + Math.abs(c - 4) < 4) return { m: 81, v: 5, d: 1 }; }
    const bag = [];
    return tries({
      moves: b => { const o = []; for (let i = 0; i < 81; i++) if (!b[i]) o.push(i); return o; },
      like: (b, i, t) => { let v = 0; for (const y of G.NB[i]) if (b[y]) v += .1; const r = i / 9 | 0, c = i % 9; return Math.min(.5, v) - (Math.abs(r - 4) + Math.abs(c - 4)) * .06; },
      roll(b, t, own) { let n = 0; for (let i = 0; i < 81; i++) if (!b[i]) bag[n++] = i; let prev = -1; while (n) { let m = prev >= 0 ? saves(b, prev, t + 1) : -1; if (m < 0) { const j = rnd() * n | 0; m = bag[j]; bag[j] = bag[--n]; if (b[m]) continue; } b[m] = own[m] = t + 1; prev = m; t = 1 - t; } return redWins(b); },
    }, s.b, s.t, time, rnd);
  }

  // ---------- Dots and boxes: count the chains ----------
  const DB = Games.dots, memo = new Map(), nb = DB.BOX.map((l, i) => l.map(e => DB.OF[e].find(x => x !== i)));
  function groups(b) {   // boxes with two or three sides, joined through open sides → [{ boxes, hot: number with three sides, loop }]
    const n = DB.BOX.map(l => { let k = 0; for (const e of l) if (b[e]) k++; return k; }), seen = new Uint8Array(25), out = [];
    for (let i = 0; i < 25; i++) if (!seen[i] && (n[i] === 2 || n[i] === 3)) { const q = [i]; let hot = 0, inner = 0; seen[i] = 1; for (const x of q) { if (n[x] === 3) hot++; for (let k = 0; k < 4; k++) if (!b[DB.BOX[x][k]]) { const y = nb[x][k]; if (y !== undefined && (n[y] === 2 || n[y] === 3)) { inner++; if (!seen[y]) { seen[y] = 1; q.push(y); } } } } out.push({ boxes: q, hot, loop: !hot && inner === 2 * q.length && q.length > 3 }); }
    return { n, list: out };
  }
  function worth(codes) {   // chains (their length) and loops (100 + length), nothing else left: what the one who has to open the first one gets, minus what the other gets
    if (!codes.length) return 0; const key = codes.join(); if (memo.has(key)) return memo.get(key); let best = -INF, was = -1;
    for (let i = 0; i < codes.length; i++) { const c = codes[i]; if (c === was) continue; was = c; const r = worth(codes.filter((_, j) => j !== i)), v = c > 100 ? Math.max(c - 100 + r, c - 108 - r) : c < 3 ? c + r : Math.max(c + r, c - 4 - r); if (-v > best) best = -v; }
    if (memo.size > 60000) memo.clear(); memo.set(key, best); return best;
  }
  const codes = l => l.filter(g => !g.hot).map(g => g.loop ? 100 + g.boxes.length : g.boxes.length).sort((a, b) => a - b), openSides = (b, x) => DB.BOX[x].filter(e => !b[e]);
  const safeSides = (b, n) => { const o = []; for (let e = 0; e < 60; e++) if (!b[e] && DB.OF[e].every(x => n[x] < 2)) o.push(e); return o; };
  function dots(G, s, level, P, rnd) {
    const b = s.b, { n, list } = groups(b), hot = list.filter(g => g.hot), safe = safeSides(b, n), one = l => l[rnd() * l.length | 0], [red, blue] = G.count(s);
    if (hot.length && !(level === 1 && rnd() < .12)) {
      const g = hot.sort((x, y) => x.boxes.length - y.boxes.length)[0], three = g.boxes.filter(x => n[x] === 3);
      if (level > 2 && !safe.length && hot.length === 1) { const rest = worth(codes(list)), c = g.boxes.length;   // give the last two (or four) away on purpose, so that the other one has to open the next chain
        if (c === 2 && g.hot === 1 && rest < -2) { const y = g.boxes.find(x => n[x] === 2), shared = openSides(b, three[0])[0], out = openSides(b, y).find(e => e !== shared); if (out !== undefined) return { m: out, v: -2 - rest, d: 9, trick: true }; }
        if (c === 4 && g.hot === 2 && rest < -4) { const mid = g.boxes.filter(x => n[x] === 2), e = openSides(b, mid[0]).find(x => openSides(b, mid[1]).includes(x)); if (e !== undefined) return { m: e, v: -4 - rest, d: 9, trick: true }; }
      }
      return { m: openSides(b, three[0])[0], v: 10, d: 1, box: true };
    }
    const free = G.moves(s); if (!safe.length) {
      if (level === 1) return { m: one(free), v: 0, d: 1 }; const cs = codes(list); let best = -INF, pickG = null;
      for (const g of list.filter(x => !x.hot)) { const c = g.loop ? 100 + g.boxes.length : g.boxes.length, rest = cs.slice(); rest.splice(rest.indexOf(c), 1); const r = worth(rest), v = level === 2 ? -g.boxes.length : -(c > 100 ? Math.max(c - 100 + r, c - 108 - r) : c < 3 ? c + r : Math.max(c + r, c - 4 - r)); if (v > best) { best = v; pickG = g; } }
      if (!pickG) return { m: one(free), v: 0, d: 1 }; const g = pickG, shared = g.boxes.length === 2 && openSides(b, g.boxes[0]).find(e => openSides(b, g.boxes[1]).includes(e)); return { m: shared || one(openSides(b, one(g.boxes))), v: best, d: 5, open: g.boxes.length };
    }
    if (level === 1) return { m: rnd() < .75 ? one(safe) : one(free), v: 0, d: 1 }; if (level === 2) return { m: one(safe), v: 0, d: 1 };
    const lead = red - blue, cnt = new Uint8Array(25);
    const r = tries({
      moves: x => safeSides(x, groups(x).n),
      roll(x, t, own) {
        for (let i = 0; i < 25; i++) { const l = DB.BOX[i]; cnt[i] = (x[l[0]] ? 1 : 0) + (x[l[1]] ? 1 : 0) + (x[l[2]] ? 1 : 0) + (x[l[3]] ? 1 : 0); } const q = []; for (let e = 0; e < 60; e++) if (!x[e]) q.push(e);
        for (let k = q.length; k > 0;) { const j = rnd() * k | 0, e = q[j], o = DB.OF[e]; q[j] = q[--k]; if (cnt[o[0]] > 1 || (o.length > 1 && cnt[o[1]] > 1)) continue; x[e] = own[e] = t + 1; for (const i of o) cnt[i]++; t = 1 - t; }
        const v = worth(codes(groups(x).list)); return lead + (t ? -v : v) > 0 ? 1 : 0;
      },
    }, b, s.t, level === 3 ? { n: 250 } : { ms: Math.min(P.ms, 1200) }, rnd);
    return r || { m: one(safe), v: 0, d: 1 };
  }

  // ---------- Fleet battle: where can the ships still be? (It only gets to know what a person would see) ----------
  function heat(G, v, left) {   // for every square: in how many ways a ship could lie there
    const h = new Float64Array(64), hits = v.includes(2);
    for (const l of left) for (let i = 0; i < 64; i++) for (const step of [1, 8]) { if (step === 1 ? (i & 7) + l > 8 : (i >> 3) + l > 8) continue; let ok = 1, on = 0; for (let j = 0; j < l && ok; j++) { const x = v[i + j * step]; if (x === 1 || x === 3) ok = 0; else if (x === 2) on++; } if (ok && (on || !hits)) for (let j = 0; j < l; j++) if (!v[i + j * step]) h[i + j * step] += Math.pow(30, on); }
    return h;
  }
  function fleet(G, s, level, rnd) {
    const { v, left } = G.view(s, s.t), free = G.moves(s), h = heat(G, v, left), any = l => l[rnd() * l.length | 0], beside = free.filter(i => [[-1, i & 7], [1, (i & 7) < 7], [-8, 1], [8, 1]].some(([d, ok]) => ok && v[i + d] === 2));
    if (level === 1) return { m: beside.length && rnd() < .72 ? any(beside) : any(free), v: 0, d: 1 };
    if (level === 2 || level === 3 && !beside.length && rnd() < .5) { const good = free.filter(i => ((i >> 3) + i & 1) === 0 && h[i]); return { m: beside.length ? any(beside) : any(good.length && rnd() < .6 ? good : free), v: 0, d: 1 }; }
    let best = -1, m = free[0]; for (const i of free) { const x = h[i] * (1 + rnd() * (level === 3 ? 1.5 : .02)); if (x > best) { best = x; m = i; } } return { m, v: 0, d: 1 };
  }

  // ---------- "Win in n": is it proven? The attacker needs one good move, the defender may try everything ----------
  function solver(G, me, left) {   // left.k: how many positions it may look at before it gives up
    const id = Object.keys(Games).find(k => Games[k] === G), five = id === 'five', hex = id === 'hex', mine = s => five ? G.near(s, 16) : G.moves(s), his = s => five ? [...new Set([...G.near(s, 30), ...G.moves(s)])] : G.moves(s);   // (five in a row: the attacker only tries good squares, the defender still tries all of them)
    const wins = (x, k) => {   // me to move: at most k own moves
      if (--left.k < 0) throw OUT; if (hex && G.far(x.b, me) > k) return false; const Z = []; for (const m of mine(x)) { const z = G.play(x, m); if (z.w === me) return true; if (z.w < 0) Z.push(z); }
      return Z.some(z => z.t === me ? wins(z, k) : k > 1 && holds(z, k - 1));
    };
    const holds = (z, k) => { if (hex && G.far(z.b, me) > k) return false; for (const m of his(z)) { const y = G.play(z, m); if (y.w >= 0 ? y.w !== me : y.t === me ? !wins(y, k) : !holds(y, k)) return false; } return true; };   // the other one to move: I win in at most k more, whatever comes
    return { wins, holds, his };
  }
  function forced(G, s, n, most = 4e5) {   // → the first moves that win in at most n own moves, whatever the other one does
    const S = solver(G, s.t, { k: most }), M = G.near && G === Games.five ? G.near(s, 40) : G.moves(s); return M.filter(m => { const z = G.play(s, m); return z.w >= 0 ? z.w === s.t : z.t === s.t ? S.wins(z, n) : n > 1 && S.holds(z, n - 1); });
  }
  function judge(G, z, me, k) {   // the person has moved, k own moves are left: still winning? And the answer that is hardest to beat
    const S = solver(G, me, { k: 3e6 }), L = S.his(z), ok = k > 0 && S.holds(z, k), good = L.filter(m => { const y = G.play(z, m); return y.w >= 0 ? y.w !== me : !S.wins(y, ok ? k - 1 : k); }); return { ok, m: good[0] === undefined ? L[0] : good[0] };
  }
  return { pick, deepen, scores, forced, judge, heat, LEVELS, OWN, WIN, BIG, info: () => nodes };
})();
if (typeof module !== 'undefined') module.exports = { Think };
