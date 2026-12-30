// More games on the same few functions (see rules.js): mill, mancala, ultimate tic-tac-toe, hex, dots and boxes, snail trails, takeover, fleet battle.
'use strict';
const around = (w, h, far = 1) => range(w * h).map(i => { const r = i / w | 0, c = i % w, o = []; for (let y = r - far; y <= r + far; y++) for (let x = c - far; x <= c + far; x++) if (y >= 0 && x >= 0 && y < h && x < w && (y !== r || x !== c)) o.push(y * w + x); return o; });

// ---------- 6. Mill (nine men's morris). Points: three rings with 8 points each, clockwise from the top left. e: pieces in hand, red + 10 × blue ----------
{
  const NB = range(24).map(i => { const r = i >> 3, p = i & 7, o = [r * 8 + (p + 1 & 7), r * 8 + (p + 7 & 7)]; if (p & 1) { if (r) o.push(i - 8); if (r < 2) o.push(i + 8); } return o; });
  const MILLS = [...[0, 8, 16].flatMap(r => [[0, 1, 2], [2, 3, 4], [4, 5, 6], [6, 7, 0]].map(m => m.map(x => x + r))), ...[1, 3, 5, 7].map(p => [p, 8 + p, 16 + p])], OF = range(24).map(i => MILLS.filter(m => m.includes(i)));
  const closed = (b, i) => { const v = b[i]; for (const [x, y, z] of OF[i]) if (b[x] === v && b[y] === v && b[z] === v) return true; return false; };
  const NAMES = ['outer', 'middle', 'inner'], POS = ['top left', 'top', 'top right', 'right', 'bottom right', 'bottom', 'bottom left', 'left'], QUIET = 50;
  function list(s) {
    const { b, t } = s, me = t + 1, he = 2 - t, out = [], hand = t ? s.e / 10 | 0 : s.e % 10; let take = null;
    const add = (from, to) => {
      if (from < 24) b[from] = 0; b[to] = me; const mill = closed(b, to); b[to] = 0; if (from < 24) b[from] = me; if (!mill) return out.push(from + to * 25 + 15000);
      if (!take) { const all = range(24).filter(i => b[i] === he), free = all.filter(i => !closed(b, i)); take = free.length ? free : all; }   // (pieces in a mill are safe, unless there are no others)
      if (take.length) for (const x of take) out.push(from + to * 25 + x * 625); else out.push(from + to * 25 + 15000);
    };
    if (hand) { for (let to = 0; to < 24; to++) if (!b[to]) add(24, to); return out; }
    let n = 0; for (const x of b) if (x === me) n++;
    for (let from = 0; from < 24; from++) if (b[from] === me) { if (n === 3) { for (let to = 0; to < 24; to++) if (!b[to]) add(from, to); } else for (const to of NB[from]) if (!b[to]) add(from, to); }
    return out;
  }
  Games.mill = {
    unit: 24, start: () => fresh(24, { e: 99 }), moves(s) { return s.m || (s.m = list(s)); }, hand: (s, p) => p ? s.e / 10 | 0 : s.e % 10, NB, MILLS, closed,
    spot: i => `${NAMES[i >> 3]} ring, ${POS[i & 7]}`, path: (s, m) => [m % 25, (m / 25 | 0) % 25, m / 625 | 0].filter(x => x < 24),
    parts: m => ({ from: m % 25, to: (m / 25 | 0) % 25, take: m / 625 | 0 }),
    tell(s, m) { const { from, to, take } = this.parts(m); return `${from < 24 ? this.spot(from) + ' to ' : ''}${this.spot(to)}${take < 24 ? ', took ' + this.spot(take) : ''}`; },
    play(s, m) {
      const b = s.b.slice(), { from, to, take } = this.parts(m), z = { b, t: 1 - s.t, n: s.n + 1, e: s.e - (from === 24 ? s.t ? 10 : 1 : 0), q: from === 24 || take < 24 ? 0 : s.q + 1, w: -1, at: to };
      if (from < 24) b[from] = 0; b[to] = s.t + 1; if (take < 24) b[take] = 0;
      let left = this.hand(z, z.t); for (const x of b) if (x === z.t + 1) left++; if (left < 3 || !this.moves(z).length) z.w = s.t; else if (z.q >= QUIET) z.w = 2; return z;
    },
    line: () => [], count(s) { const n = [this.hand(s, 0), this.hand(s, 1)]; for (const x of s.b) if (x) n[x - 1]++; return n; },
    value(s) {
      const { b, t } = s, me = t + 1, n = [0, this.hand(s, 0), this.hand(s, 1)]; let v = 0;
      for (let i = 0; i < 24; i++) if (b[i]) { n[b[i]]++; let free = 0; for (const j of NB[i]) if (!b[j]) free++; v += (b[i] === me ? 1 : -1) * (free * 4 + NB[i].length * 2 - (free ? 0 : 5)); }
      for (const [x, y, z] of MILLS) { const a = (b[x] === me) + (b[y] === me) + (b[z] === me), o = (b[x] === 3 - me) + (b[y] === 3 - me) + (b[z] === 3 - me); if (a === 3) v += 26; else if (o === 3) v -= 22; else if (a === 2 && !o) v += 20; else if (o === 2 && !a) v -= 13; }
      return v + 95 * (n[me] - n[3 - me]);
    },
  };
}

// ---------- 7. Mancala. Pits 0-5 and store 6 are Red's, 7-12 and 13 Blue's ----------
{
  function sow(b0, t, m) {   // → { b, way: where every stone lands, took: [the two emptied pits] }
    const b = b0.slice(), me = t * 7, way = [], store = me + 6, skip = 19 - store; let i = me + m, k = b[i], took = []; b[i] = 0;
    while (k) { i = (i + 1) % 14; if (i === skip) continue; b[i]++; way.push(i); k--; }
    if (i >= me && i < store && b[i] === 1 && b[12 - i]) { b[store] += 1 + b[12 - i]; b[i] = b[12 - i] = 0; took = [i, 12 - i]; }
    return { b, way, took, again: i === store };
  }
  Games.mancala = {
    unit: 14, sow, start() { const s = fresh(14); for (let i = 0; i < 14; i++) s.b[i] = i % 7 === 6 ? 0 : 4; return s; }, spot: i => i % 7 === 6 ? 'store' : 'pit ' + (i % 7 + 1),
    moves(s) { const o = []; for (let i = 0; i < 6; i++) if (s.b[s.t * 7 + i]) o.push(i); return o; }, path: (s, m) => [s.t * 7 + m], tell: (s, m) => { const { took, again, way } = sow(s.b, s.t, m); return `pit ${m + 1}, ${way.length} stone${way.length > 1 ? 's' : ''}${took.length ? ', and took stones' : ''}${again ? ', and goes again' : ''}`; },
    count: s => [s.b[6], s.b[13]],
    play(s, m) {
      const { b, again } = sow(s.b, s.t, m), z = { b, t: again ? s.t : 1 - s.t, n: s.n + 1, e: 0, q: 0, w: -1 }; let a = 0, o = 0; for (let i = 0; i < 6; i++) { a += b[i]; o += b[7 + i]; }
      if (!a || !o) { b[6] += a; b[13] += o; for (let i = 0; i < 6; i++) b[i] = b[7 + i] = 0; }   // (one side is empty: the rest goes to the other player)
      if (b[6] > 24) z.w = 0; else if (b[13] > 24) z.w = 1; else if (!a || !o) z.w = 2; return z;
    },
    value(s) { const b = s.b, me = s.t * 7; let v = 14 * (b[me + 6] - b[13 - me]); for (let i = 0; i < 6; i++) { v += (b[me + i] - b[7 - me + i]) * 3; if (b[me + i] === 6 - i) v += 5; if (b[7 - me + i] === 6 - i) v -= 3; } return v; },
  };
}

// ---------- 8. Ultimate tic-tac-toe. Square = small board × 9 + place; b[81..89]: who won each small board (3: full); e: the board you must play in (9: any) ----------
{
  const L = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]], POS = ['top left', 'top', 'top right', 'left', 'middle', 'right', 'bottom left', 'bottom', 'bottom right'];
  const row = (b, o, me) => L.some(([x, y, z]) => b[o + x] === me && b[o + y] === me && b[o + z] === me), W = [3, 2, 3, 2, 4, 2, 3, 2, 3];
  const T = new Float32Array(19683); for (let k = 0; k < 19683; k++) { const v = []; let x = k, s = 0; for (let i = 0; i < 9; i++) { v.push(x % 3); x = x / 3 | 0; } for (const l of L) { const a = l.filter(i => v[i] === 1).length, o = l.filter(i => v[i] === 2).length; if (!o) s += [0, 1, 5, 0][a]; if (!a) s -= [0, 1, 5, 0][o]; } T[k] = Math.max(-.7, Math.min(.7, s / 22)); }   // (how good every small board is, worked out once)
  Games.ultimate = {
    unit: 12, start: () => fresh(90, { e: 9 }), path: (s, m) => [m], spot: i => i > 80 ? 'board ' + POS[i - 81] : `${POS[i % 9]} in the ${POS[i / 9 | 0]} board`, tell: (s, m) => Games.ultimate.spot(m), POS,
    moves(s) { const o = []; for (let B = 0; B < 9; B++) if (!s.b[81 + B] && (s.e === 9 || s.e === B)) for (let c = 0; c < 9; c++) if (!s.b[B * 9 + c]) o.push(B * 9 + c); return o; },
    count: s => [1, 2].map(p => s.b.slice(81).filter(x => x === p).length), line(s) { for (const l of L) if (s.w < 2 && s.w >= 0 && l.every(i => s.b[81 + i] === s.w + 1)) return l.map(i => 81 + i); return []; },
    play(s, m) {
      const b = s.b.slice(), me = s.t + 1, B = m / 9 | 0, c = m % 9, z = { b, t: 1 - s.t, n: s.n + 1, e: 9, q: 0, w: -1, at: m }; b[m] = me;
      if (row(b, B * 9, me)) { b[81 + B] = me; if (row(b, 81, me)) z.w = s.t; } else { let full = 1; for (let i = 0; i < 9; i++) if (!b[B * 9 + i]) full = 0; if (full) b[81 + B] = 3; }
      if (!b[81 + c]) z.e = c; if (z.w < 0) { let a = 0, o = 0, open = 0; for (let i = 81; i < 90; i++) if (!b[i]) open++; else if (b[i] === 1) a++; else if (b[i] === 2) o++; if (!open) z.w = a > o ? 0 : o > a ? 1 : 2; }   // (no big line left: more small boards win)
      return z;
    },
    value(s) {
      const b = s.b, g = [], me = s.t ? -1 : 1; let v = 0;
      for (let B = 0; B < 9; B++) { const w = b[81 + B]; let x; if (w) x = w === 3 ? 0 : w === 1 ? 1 : -1; else { let k = 0; for (let i = 8; i >= 0; i--) k = k * 3 + b[B * 9 + i]; x = T[k]; } g.push(x); v += x * W[B] * 5; }
      for (const l of L) { let a = 0, o = 0; for (const i of l) { const w = b[81 + i]; if (w === 2 || w === 3) a = -9; if (w === 1 || w === 3) o = -9; a += g[i]; o -= g[i]; } if (a > 0) v += a * a * 9; if (o > 0) v -= o * o * 9; }
      return v * me + (s.e === 9 ? 5 : 0);
    },
  };
}

// ---------- 9. Hex. Red joins top and bottom, Blue joins left and right. opt 1: the second player may swap (move 81) ----------
{
  const N = 9, NB = range(N * N).map(i => { const r = i / N | 0, c = i % N; return [[0, 1], [0, -1], [1, 0], [-1, 0], [-1, 1], [1, -1]].filter(([y, x]) => r + y >= 0 && c + x >= 0 && r + y < N && c + x < N).map(([y, x]) => i + y * N + x); });
  const from = (i, p) => p ? i % N === 0 : i < N, to = (i, p) => p ? i % N === N - 1 : i >= N * N - N;
  function chain(b, i, p) { const seen = new Set([i]), q = [i]; for (const x of q) for (const y of NB[x]) if (b[y] === p + 1 && !seen.has(y)) { seen.add(y); q.push(y); } return q; }
  Games.hex = {
    unit: 10, N, NB, from, to, start: opt => fresh(N * N, { e: opt & 1 }), spot: i => i === 81 ? 'swap' : spot(N, N)(i), path: (s, m) => [m === 81 ? 'swap' : m], tell: (s, m) => m === 81 ? 'swapped' : Games.hex.spot(m),
    moves(s) { const o = []; for (let i = 0; i < N * N; i++) if (!s.b[i]) o.push(i); if (s.n === 1 && s.e) o.push(81); return o; },
    play(s, m) {
      const b = s.b.slice(), z = { b, t: 1 - s.t, n: s.n + 1, e: s.e, q: 0, w: -1, at: m };
      if (m === 81) { const i = b.findIndex(x => x); b[i] = 0; z.at = (i % N) * N + (i / N | 0); b[z.at] = 2; return z; }   // (the piece moves to the mirrored square and turns blue)
      b[m] = s.t + 1; const c = chain(b, m, s.t); if (c.some(x => from(x, s.t)) && c.some(x => to(x, s.t))) z.w = s.t; return z;
    },
    line(s) {   // the shortest way across
      if (s.w < 0) return []; const p = s.w, was = new Map(), q = range(N * N).filter(i => s.b[i] === p + 1 && from(i, p)); q.forEach(i => was.set(i, -1));
      for (const x of q) { if (to(x, p)) { const o = []; for (let y = x; y >= 0; y = was.get(y)) o.push(y); return o; } for (const y of NB[x]) if (s.b[y] === p + 1 && !was.has(y)) { was.set(y, x); q.push(y); } } return [];
    },
    far(b, p) {   // how many pieces player p still needs (empty squares cost 1, own ones 0)
      const D = new Uint8Array(N * N).fill(99); let now = [], best = 99; for (let i = 0; i < N * N; i++) if (from(i, p) && b[i] !== 2 - p) { D[i] = b[i] ? 0 : 1; now.push(i); }
      for (let d = 0; d < 40 && now.length; d++) { const next = []; for (let k = 0; k < now.length; k++) { const x = now[k]; if (D[x] > d) { next.push(x); continue; } if (D[x] < d) continue; if (to(x, p)) return d; for (const y of NB[x]) if (b[y] !== 2 - p) { const v = d + (b[y] ? 0 : 1); if (v < D[y]) { D[y] = v; (v === d ? now : next).push(y); } } } now = next; }
      return best;
    },
    value(s) { return 12 * (this.far(s.b, 1 - s.t) - this.far(s.b, s.t)) + 6; },
  };
}

// ---------- 10. Dots and boxes, 5 × 5 boxes. b: 30 lines across, 30 lines down, 25 boxes ----------
{
  const N = 5, H = (r, c) => r * N + c, V = (r, c) => 30 + r * (N + 1) + c, BOX = range(25).map(i => { const r = i / N | 0, c = i % N; return [H(r, c), H(r + 1, c), V(r, c), V(r, c + 1)]; }), OF = range(60).map(e => range(25).filter(i => BOX[i].includes(e)));
  Games.dots = {
    unit: 10, N, BOX, OF, start: () => fresh(85), path: (s, m) => [m], line: () => [],
    spot: e => { const i = OF[e][0], k = BOX[i].indexOf(e); return `${['top', 'bottom', 'left', 'right'][k]} of box ${'ABCDE'[i % N]}${N - (i / N | 0)}`; }, tell(s, m) { const n = this.play(s, m), k = this.count(n)[s.t] - this.count(s)[s.t]; return this.spot(m) + (k ? `, ${k === 1 ? 'a box' : 'two boxes'}` : ''); },
    moves(s) { const o = []; for (let i = 0; i < 60; i++) if (!s.b[i]) o.push(i); return o; }, count(s) { let a = 0, o = 0; for (let i = 60; i < 85; i++) if (s.b[i] === 1) a++; else if (s.b[i]) o++; return [a, o]; },
    play(s, m) {
      const b = s.b.slice(), z = { b, t: 1 - s.t, n: s.n + 1, e: 0, q: 0, w: -1, at: m }; b[m] = s.t + 1;
      for (const i of OF[m]) { const [x, y, u, v] = BOX[i]; if (b[x] && b[y] && b[u] && b[v]) { b[60 + i] = s.t + 1; z.t = s.t; } }
      if (z.n === 60) { const [a, o] = this.count(z); z.w = a > o ? 0 : 1; } return z;
    },
    value(s) { const [a, o] = this.count(s); return 10 * (s.t ? o - a : a - o); },
  };
}

// ---------- 11. Snail trails (our own): slide a snail straight or diagonally; its slime closes every square it crossed. Who can't move loses ----------
{
  const N = 7, RAYS = range(N * N).map(i => [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]].map(([dr, dc]) => { const o = []; let r = (i / N | 0) + dr, c = i % N + dc; while (r >= 0 && c >= 0 && r < N && c < N) { o.push(r * N + c); r += dr; c += dc; } return o; }).filter(x => x.length));
  const START = [[43, 47], [1, 5]];   // ✏️ EDIT: where the snails start (square numbers from the top left, 0 to 48)
  function list(s) { const o = []; for (let i = 0; i < N * N; i++) if (s.b[i] === 3 + s.t) for (const ray of RAYS[i]) for (const j of ray) { if (s.b[j]) break; o.push(i * 49 + j); } return o; }
  const D = [new Uint8Array(49), new Uint8Array(49)];
  function reach(b, p) { const d = D[p].fill(99), q = []; for (let i = 0; i < 49; i++) if (b[i] === 3 + p) { d[i] = 0; q.push(i); } for (let k = 0; k < q.length; k++) { const i = q[k]; for (const ray of RAYS[i]) for (const j of ray) { if (b[j]) break; if (d[j] === 99) { d[j] = d[i] + 1; q.push(j); } } } return d; }
  Games.snails = {
    unit: 9, spot: spot(N, N), start() { const s = fresh(N * N); START.forEach((l, p) => l.forEach(i => { s.b[i] = 3 + p; })); return s; }, line: () => [], RAYS,
    moves(s) { return s.m || (s.m = list(s)); }, path: (s, m) => [m / 49 | 0, m % 49], tell(s, m) { return `${this.spot(m / 49 | 0)} to ${this.spot(m % 49)}`; },
    way(m) { const a = m / 49 | 0, z = m % 49, ray = RAYS[a].find(r => r.includes(z)); return ray.slice(0, ray.indexOf(z) + 1); },
    play(s, m) { const b = s.b.slice(), a = m / 49 | 0, z = { b, t: 1 - s.t, n: s.n + 1, e: 0, q: 0, w: -1, at: m % 49 }; b[a] = s.t + 1; for (const j of this.way(m)) b[j] = s.t + 1; b[m % 49] = 3 + s.t; if (!this.moves(z).length) z.w = s.t; return z; },
    value(s) { const a = reach(s.b, s.t), o = reach(s.b, 1 - s.t); let v = 4; for (let i = 0; i < 49; i++) if (!s.b[i]) { if (a[i] < o[i]) v += o[i] === 99 ? 11 : 9; else if (a[i] > o[i]) v -= a[i] === 99 ? 11 : 9; else if (a[i] < 99) v += 2; if (a[i] === 1) v += 1; if (o[i] === 1) v -= 1; } return v; },
  };
}

// ---------- 12. Takeover: a piece doubles into a square next to it, or jumps two squares; it turns every neighbor to its color ----------
{
  const N = 7, NEAR = around(N, N), FAR = around(N, N, 2).map((l, i) => l.filter(j => !NEAR[i].includes(j)));
  Games.takeover = {
    unit: 10, spot: spot(N, N), start() { const s = fresh(49); s.b[42] = s.b[6] = 1; s.b[0] = s.b[48] = 2; return s; }, line: () => [], NEAR, path: (s, m) => [m / 49 | 0, m % 49], count: Games.reversi.count,
    list(s, slim) { const o = [], me = s.t + 1, b = s.b; if (slim) { for (let j = 0; j < 49; j++) if (!b[j]) for (const i of NEAR[j]) if (b[i] === me) { o.push(i * 49 + j); break; } } for (let i = 0; i < 49; i++) if (b[i] === me) { if (!slim) for (const j of NEAR[i]) if (!b[j]) o.push(i * 49 + j); for (const j of FAR[i]) if (!b[j] && (!slim || NEAR[j].some(x => b[x] === 3 - me))) o.push(i * 49 + j); } return o; },
    moves(s) { return this.list(s); }, near(s) { const l = this.list(s, true); return l.length ? l : this.list(s); },
    tell(s, m) { const z = this.play(s, m), k = this.count(s)[1 - s.t] - this.count(z)[1 - s.t]; return `${this.spot(m / 49 | 0)} to ${this.spot(m % 49)}${k > 0 ? ', took over ' + k : ''}`; },
    play(s, m) {
      const b = s.b.slice(), a = m / 49 | 0, to = m % 49, me = s.t + 1, z = { b, t: 1 - s.t, n: s.n + 1, e: 0, q: NEAR[a].includes(to) ? 0 : s.q + 1, w: -1, at: to }; if (z.q) b[a] = 0; b[to] = me; for (const j of NEAR[to]) if (b[j]) b[j] = me;
      if (!this.list(z, true).length && !this.list(z).length || z.q > 40) { const [x, y] = this.count(z), open = 49 - x - y, A = x + (z.t && z.q <= 40 ? open : 0), O = y + (z.t || z.q > 40 ? 0 : open); z.w = A > O ? 0 : A < O ? 1 : 2; }   // (who can't move any more: the rest belongs to the other one)
      return z;
    },
    value(s) { const [a, o] = this.count(s); let v = 10 * (a - o); const b = s.b; for (let i = 0; i < 49; i++) if (b[i]) { let k = 0; for (const j of NEAR[i]) if (!b[j]) k++; v += (b[i] === 1 ? -1 : 1) * k * .4; } return (s.t ? -v : v) + 9; },
  };
}

// ---------- 13. Fleet battle, 8 × 8. b[0..63] Red's sea, b[64..127] Blue's. 0 water, 1 missed shot, 2 + k ship k, 8 + k hit ship. A hit shoots again ----------
{
  const N = 8, SHIPS = [4, 3, 3, 2, 2];   // ✏️ EDIT: the ships and how long they are
  const cells = (k, code) => { const i = code >> 1, d = code & 1; return range(SHIPS[k]).map(j => d ? i + j * N : i + j).filter((c, j) => c < 64 && (d || (c >> 3) === (i >> 3))); };   // code = square × 2 + (1: upright)
  const fits = l => { const seen = new Set(); return Array.isArray(l) && l.length === SHIPS.length && l.every((code, k) => { const c = Number.isInteger(code) && code >= 0 ? cells(k, code) : []; return c.length === SHIPS[k] && c.every(x => !seen.has(x) && seen.add(x)); }); };
  function layout(rnd = Math.random) { for (;;) { const l = SHIPS.map(() => rnd() * 128 | 0); if (fits(l) && (rnd() < .15 || !touching(l))) return l; } }
  const SIDE = around(N, N), touching = l => { const own = l.map((c, k) => cells(k, c)); return own.some((a, i) => own.some((b, j) => i < j && a.some(x => b.some(y => SIDE[x].includes(y))))); };
  Games.fleet = {
    unit: 1, N, SHIPS, cells, fits, layout, spot: spot(N, N), path: (s, m) => [m], line: () => [], secret: true,
    start(opt) { const s = fresh(128), o = opt && opt.fleets && opt.fleets.every(fits) ? opt.fleets : [layout(), layout()]; o.forEach((l, p) => l.forEach((code, k) => cells(k, code).forEach(c => { s.b[p * 64 + c] = 2 + k; }))); return s; },
    moves(s) { const o = [], k = s.t ? 0 : 64; for (let i = 0; i < 64; i++) { const x = s.b[k + i]; if (x !== 1 && x < 8) o.push(i); } return o; },
    play(s, m) { const b = s.b.slice(), k = s.t ? 0 : 64, z = { b, t: s.t, n: s.n + 1, e: 0, q: 0, w: -1, at: m }; if (b[k + m]) { b[k + m] += 6; let left = 0; for (let i = 0; i < 64; i++) { const x = b[k + i]; if (x > 1 && x < 8) left++; } if (!left) z.w = s.t; } else { b[k + m] = 1; z.t = 1 - s.t; } return z; },
    sunk(s, p, k) { for (let i = 0; i < 64; i++) if (s.b[p * 64 + i] === 2 + k) return false; return true; },
    view(s, p) { const o = 1 - p, v = new Uint8Array(64), left = [], down = SHIPS.map((_, k) => this.sunk(s, o, k)); SHIPS.forEach((l, k) => { if (!down[k]) left.push(l); }); for (let i = 0; i < 64; i++) { const x = s.b[o * 64 + i]; v[i] = x === 1 ? 1 : x > 7 ? down[x - 8] ? 3 : 2 : 0; } return { v, left }; },   // what player p can see: 0 unknown, 1 miss, 2 hit, 3 sunk (the computer gets only this)
    tell(s, m) { const x = s.b[(s.t ? 0 : 64) + m], z = this.play(s, m); return `${this.spot(m)}, ${x ? this.sunk(z, 1 - s.t, x - 2) ? 'a hit, and the ship sinks' : 'a hit' : 'only water'}`; },
    value: () => 0,
  };
}
if (typeof module !== 'undefined') module.exports = { Games };
