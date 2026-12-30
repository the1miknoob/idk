// The rules of the board games, without any drawing: they run in the page, in the thinking part (worker.js) and in Node (tests).
// Every game is one object with the same few functions:
//   start(opt) → position      moves(s) → all possible moves      play(s, m) → the next position (the old one stays as it is)
//   value(s) → how good it is for the one whose turn it is        path(s, m) → the squares you touch for this move
// A position: b the board, t whose turn (0 red, 1 blue), n moves so far, e one extra number, q quiet moves in a row,
//             w -1 while playing, 0 or 1 when somebody won, 2 for a draw. Everything else in it can be worked out from these (fix).
'use strict';
const Games = {}, ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', range = n => Array.from({ length: n }, (_, i) => i);
const fresh = (cells, more) => ({ b: new Uint8Array(cells), t: 0, n: 0, e: 0, q: 0, w: -1, ...more });
const spot = (w, h) => i => 'ABCDEFGHJKLMN'[i % w] + (h - Math.floor(i / w));   // C4: column C, row 4 from below

// ---------- A position as text and back ----------
const posText = s => [Array.from(s.b, v => ABC[v]).join(''), s.t, s.n, s.e, s.q, s.w].join('.');
function posRead(G, text) {
  const [b, ...r] = String(text).split('.'), s = G.start(), v = [...b].map(c => ABC.indexOf(c)); if (v.length !== s.b.length || v.includes(-1) || r.length !== 5 || r.some(x => !/^-?\d+$/.test(x))) return null;
  s.b.set(v); [s.t, s.n, s.e, s.q, s.w] = r.map(Number); if (G.fix) G.fix(s); return s;
}
// a whole game as text: every move is its place in the list of possible moves, so mostly one letter
const letter = i => i < 56 ? ABC[i] : ABC[56 + (i >> 6)] + ABC[i & 63];
const sameMove = (a, b) => a === b || (typeof a === 'object' && typeof b === 'object' && a.p.join() === b.p.join() && a.x.join() === b.x.join());
const moveNo = (G, s, m) => G.moves(s).findIndex(x => sameMove(x, m));
function gameText(G, states, moves) { return moves.map((m, i) => letter(moveNo(G, states[i], m))).join(''); }
function gameRead(G, opt, text, max = 900) {   // → { states, moves }, or null when a move in it isn't possible
  const states = [G.start(opt)], moves = [];
  for (let k = 0; k < text.length;) {
    let i = ABC.indexOf(text[k++]); if (i >= 56) i = (i - 56) * 64 + ABC.indexOf(text[k++] || '?');
    const s = states[states.length - 1]; if (i < 0 || s.w >= 0 || moves.length >= max) return null;
    const m = G.moves(s)[i]; if (m === undefined) return null;
    moves.push(m); states.push(G.play(s, m));
  }
  return { states, moves };
}

// ---------- "So many in a row": a table of all lines, and how many pieces of each color are in them ----------
function lineTable(w, h, k) {
  const all = [], by = range(w * h).map(() => []);
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const r2 = r + dr * (k - 1), c2 = c + dc * (k - 1); if (r2 >= h || c2 < 0 || c2 >= w) continue;
    const l = range(k).map(i => (r + dr * i) * w + c + dc * i); l.forEach(x => by[x].push(all.length)); all.push(l);
  }
  return { all, by: by.map(x => Int16Array.from(x)), n: all.length, k };
}
const lineStart = (L, cells, e = 0) => fresh(cells, { e, c: new Uint8Array(2 * L.n), v0: 0, v1: 0 });
const lineCopy = s => ({ b: s.b.slice(), t: s.t, n: s.n, e: s.e, q: 0, w: s.w, c: s.c.slice(), v0: s.v0, v1: s.v1, at: -1 });
function linePut(L, W, s, i, p) {   // puts a piece of player p on square i and keeps the count of every line up to date (fast: only the lines through i)
  const { c, b } = s, by = L.by[i], me = p * L.n, he = L.n - me; let mine = 0, his = 0; b[i] = p + 1;
  for (let j = 0; j < by.length; j++) { const l = by[j], a = c[me + l]++, o = c[he + l]; if (!o) mine += W[a + 1] - W[a]; else if (!a) his += W[o]; if (a + 1 === L.k && s.w < 0) s.w = p; }
  if (p) { s.v1 += mine; s.v0 -= his; } else { s.v0 += mine; s.v1 -= his; }
}
function lineFix(L, W, s) { const b = s.b.slice(), w = s.w; s.c.fill(0); s.v0 = s.v1 = 0; for (let i = 0; i < b.length; i++) if (b[i]) linePut(L, W, s, i, b[i] - 1); s.w = w; }
const lineDone = (L, s) => { const out = []; if (s.w === 0 || s.w === 1) for (let l = 0; l < L.n; l++) if (s.c[s.w * L.n + l] === L.k) for (const x of L.all[l]) if (!out.includes(x)) out.push(x); return out; };

// ---------- 1. Four in a row ----------
{
  const L = lineTable(7, 6, 4), W = [0, 1, 6, 34, 0], low = (b, c) => { let i = 35 + c; while (i >= 0 && b[i]) i -= 7; return i; };
  Games.four = {
    unit: 14, start: () => lineStart(L, 42), spot: i => 'column ' + (i % 7 + 1), touch: (s, i) => low(s.b, i % 7), path: (s, m) => [low(s.b, m)], line: s => lineDone(L, s), fix: s => lineFix(L, W, s),
    moves(s) { const o = []; for (let c = 0; c < 7; c++) if (!s.b[c]) o.push(c); return o; },
    play(s, m) { const z = lineCopy(s), i = low(z.b, m); linePut(L, W, z, i, s.t); z.at = i; z.t = 1 - s.t; z.n++; if (z.w < 0 && z.n === 42) z.w = 2; return z; },
    value: s => (s.t ? s.v1 - s.v0 : s.v0 - s.v1) + 6,
    tell: (s, m) => 'column ' + (m + 1),
  };
}

// ---------- 2. Tumble four (our own): four in a row in a big wheel. Drop a block, or turn the wheel and everything falls again ----------
{
  const N = 7, L = lineTable(N, N, 4), W = [0, 1, 6, 26, 0], TURNS = 3;   // ✏️ EDIT: how often each player may turn the wheel
  const low = (b, c) => { let i = 42 + c; while (i >= 0 && b[i]) i -= N; return i; };
  function tilt(b, right) {   // → where every block goes: way[old square] = [square after the turn, square after the fall]
    const way = [], z = new Uint8Array(N * N);
    for (let c = 0; c < N; c++) { let to = N - 1; for (let r = N - 1; r >= 0; r--) { const old = right ? (N - 1 - c) * N + r : c * N + N - 1 - r; if (b[old]) { z[to * N + c] = b[old]; way[old] = [r * N + c, to * N + c]; to--; } } }
    return { b: z, way };
  }
  Games.tumble = {
    unit: 14, start: () => lineStart(L, 49, TURNS | TURNS << 2), spot: i => 'column ' + (i % N + 1), touch: (s, i) => low(s.b, i % N), path: (s, m) => m < N ? [low(s.b, m)] : [m === N ? 'left' : 'right'], line: s => lineDone(L, s), fix: s => lineFix(L, W, s), tilt,
    left: (s, p) => s.e >> 2 * p & 3,
    moves(s) { const o = []; for (let c = 0; c < N; c++) if (!s.b[c]) o.push(c); if (!(s.e & 16) && s.n && (s.e >> 2 * s.t & 3)) o.push(N, N + 1); return o; },
    play(s, m) {
      const z = lineCopy(s); z.n++; z.t = 1 - s.t;
      if (m < N) { const i = low(z.b, m); linePut(L, W, z, i, s.t); z.at = i; z.e = s.e & 15; }
      else { z.b = tilt(s.b, m > N).b; z.e = s.e - (1 << 2 * s.t) | 16; lineFix(L, W, z); let a = 0, o = 0; for (let l = 0; l < L.n; l++) { if (z.c[s.t * L.n + l] === 4) a = 1; if (z.c[z.t * L.n + l] === 4) o = 1; } z.w = a ? s.t : o ? z.t : -1; }   // (both at once: the one who turned wins)
      if (z.w < 0 && !this.moves(z).length) z.w = 2; return z;
    },
    value: s => (s.t ? s.v1 - s.v0 : s.v0 - s.v1) + 5 + 8 * ((s.e >> 2 * s.t & 3) - (s.e >> 2 - 2 * s.t & 3)),
    tell: (s, m) => m < N ? 'column ' + (m + 1) : 'turned the wheel ' + (m === N ? 'left' : 'right'),
  };
}

// ---------- 3. Five in a row ----------
{
  const N = 11, L = lineTable(N, N, 5), W = [0, 1, 9, 60, 420, 0], P = [2, 14, 110, 900, 20000], Q = [2, 11, 80, 600, 9000];   // P: what a square is worth for making a line, Q: for stopping one
  const NEAR = range(N * N).map(i => { const o = [], r = i / N | 0, c = i % N; for (let y = r - 2; y <= r + 2; y++) for (let x = c - 2; x <= c + 2; x++) if (y >= 0 && x >= 0 && y < N && x < N && (y !== r || x !== c)) o.push(y * N + x); return o; });
  Games.five = {
    unit: 20, start: () => lineStart(L, N * N), spot: spot(N, N), path: (s, m) => [m], line: s => lineDone(L, s), fix: s => lineFix(L, W, s),
    moves(s) { const o = []; for (let i = 0; i < N * N; i++) if (!s.b[i]) o.push(i); return o; },
    play(s, m) { const z = lineCopy(s); linePut(L, W, z, m, s.t); z.at = m; z.t = 1 - s.t; z.n++; if (z.w < 0 && z.n === N * N) z.w = 2; return z; },
    near(s, many = 13, loose = false) {   // the squares worth thinking about, the best first; only the forced ones when there is a four
      if (!s.n) return [60]; const seen = new Uint8Array(N * N), list = [], me = s.t * L.n, he = L.n - me; let win = -1, stop = [];
      for (let i = 0; i < N * N; i++) if (s.b[i]) for (const j of NEAR[i]) if (!s.b[j] && !seen[j]) {
        seen[j] = 1; let v = 0; for (const l of L.by[j]) { const a = s.c[me + l], o = s.c[he + l]; if (!o) { v += P[a]; if (a === 4) win = j; } if (!a && o) { v += Q[o]; if (o === 4 && !stop.includes(j)) stop.push(j); } }
        list.push([v, j]);
      }
      if (!loose) { if (win >= 0) return [win]; if (stop.length) return stop; }   // (loose: also the squares that overlook a four, for the easy levels)
      return list.sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, many).map(x => x[1]);
    },
    value: s => s.t ? s.v1 * 1.35 - s.v0 : s.v0 * 1.35 - s.v1,
    tell: (s, m) => Games.five.spot(m),
  };
}

// ---------- 4. Reversi ----------
{
  const RAYS = range(64).map(i => [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]].map(([dr, dc]) => { const o = []; let r = (i >> 3) + dr, c = (i & 7) + dc; while (r >= 0 && c >= 0 && r < 8 && c < 8) { o.push(r * 8 + c); r += dr; c += dc; } return o; }).filter(x => x.length > 1));
  const SIDE = range(64).map(i => { const r = i >> 3, c = i & 7, o = []; for (let y = r - 1; y <= r + 1; y++) for (let x = c - 1; x <= c + 1; x++) if (y >= 0 && x >= 0 && y < 8 && x < 8 && (y !== r || x !== c)) o.push(y * 8 + x); return o; });
  const PLACE = [[0, 120, -22, 14, 6, 6, 14, -22, 120], [1, -22, -46, -3, -3, -3, -3, -46, -22], [2, 14, -3, 3, 1, 1, 3, -3, 14], [3, 6, -3, 1, 1, 1, 1, -3, 6]].map(x => x.slice(1)), VAL = range(64).map(i => PLACE[Math.min(i >> 3, 7 - (i >> 3))][i & 7]);
  const NEXT = [[0, 1, 8, 9], [7, 6, 15, 14], [56, 57, 48, 49], [63, 62, 55, 54]];
  const can = (b, i, me) => { for (const ray of RAYS[i]) { let k = 0; const n = ray.length; while (k < n && b[ray[k]] === 3 - me) k++; if (k && k < n && b[ray[k]] === me) return true; } return false; };
  const turned = (b, i, me) => { const out = []; for (const ray of RAYS[i]) { let k = 0; const n = ray.length; while (k < n && b[ray[k]] === 3 - me) k++; if (k && k < n && b[ray[k]] === me) for (let j = 0; j < k; j++) out.push(ray[j]); } return out; };
  const list = (b, me) => { const o = []; for (let i = 0; i < 64; i++) if (!b[i] && can(b, i, me)) o.push(i); return o; };
  Games.reversi = {
    unit: 16, turned, spot: spot(8, 8), path: (s, m) => [m], tell: (s, m) => Games.reversi.spot(m),
    start() { const s = fresh(64); s.b[27] = s.b[36] = 2; s.b[28] = s.b[35] = 1; return s; },
    moves(s) { return s.m || (s.m = list(s.b, s.t + 1)); },
    count(s) { let a = 0, o = 0; for (const x of s.b) if (x === 1) a++; else if (x) o++; return [a, o]; },
    play(s, m) {
      const b = s.b.slice(), me = s.t + 1; for (const i of turned(b, m, me)) b[i] = me; b[m] = me;
      const z = { b, t: 1 - s.t, n: s.n + 1, e: 0, q: 0, w: -1, at: m }; z.m = list(b, z.t + 1);
      if (!z.m.length) { z.t = s.t; z.m = list(b, me); z.pass = 1; if (!z.m.length) { z.pass = 0; z.t = 1 - s.t; const [a, o] = this.count(z); z.w = a > o ? 0 : a < o ? 1 : 2; } }   // (nobody can move any more: the most pieces win)
      return z;
    },
    value(s) {
      const b = s.b, me = s.t + 1; let v = 0, open = 0, mine = 0, his = 0, all = 0;
      for (let i = 0; i < 64; i++) { const x = b[i]; if (x) { all++; const sg = x === me ? 1 : -1; v += sg * VAL[i]; if (sg > 0) mine++; else his++; let edge = 0; for (const j of SIDE[i]) if (!b[j]) { edge = 1; break; } if (edge) open -= sg; } }
      for (const [c, x, y, d] of NEXT) if (b[c]) { const sg = b[c] === me ? 1 : -1; for (const j of [x, y]) if (b[j]) v += (b[j] === me ? 1 : -1) * 22 + (b[j] === b[c] ? sg * 18 : 0); if (b[d]) v += (b[d] === me ? 1 : -1) * 46; }
      const moves = this.moves(s).length, theirs = s.th === undefined ? (s.th = list(b, 3 - me).length) : s.th;
      return v + open * 5 + 9 * (moves - theirs) + (moves < 3 ? -20 : 0) + (theirs < 3 ? 20 : 0) + (all > 50 ? (mine - his) * (all - 50) : (his - mine) * 1.5);
    },
  };
}

// ---------- 5. Checkers. opt 1: kings fly (any distance) ----------
{
  const NB = range(64).map(i => [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([dr, dc]) => { const r = (i >> 3) + dr, c = (i & 7) + dc; return r >= 0 && c >= 0 && r < 8 && c < 8 ? r * 8 + c : -1; }));
  const last = (i, me) => (i >> 3) === (me ? 7 : 0), QUIET = 60;   // so many moves without taking and without a step of a normal piece: a draw
  function jumps(b, i, king, me, fly, p, x, out) {   // goes on taking from square i; p: the way so far, x: what was taken
    let more = false;
    for (let d = king || !me ? 0 : 2; d < (king || me ? 4 : 2); d++) {
      let j = NB[i][d]; if (king && fly) while (j >= 0 && !b[j]) j = NB[j][d];
      if (j < 0 || !b[j] || (b[j] - 1 & 1) === me || x.includes(j)) continue;
      for (let k = NB[j][d]; k >= 0 && !b[k]; k = NB[k][d]) {
        more = true; if (!king && last(k, me)) out.push({ p: [...p, k], x: [...x, j] }); else jumps(b, k, king, me, fly, [...p, k], [...x, j], out);
        if (!king || !fly) break;
      }
    }
    if (!more && x.length) out.push({ p, x });
  }
  function list(s) {
    const { b, t } = s, out = [], fly = s.e & 1;
    for (let i = 0; i < 64; i++) if (b[i] && (b[i] - 1 & 1) === t) { const v = b[i]; b[i] = 0; jumps(b, i, v > 2, t, fly, [i], [], out); b[i] = v; }
    if (out.length) return out;
    for (let i = 0; i < 64; i++) if (b[i] && (b[i] - 1 & 1) === t) { const king = b[i] > 2; for (let d = king || !t ? 0 : 2; d < (king || t ? 4 : 2); d++) for (let k = NB[i][d]; k >= 0 && !b[k]; k = NB[k][d]) { out.push({ p: [i, k], x: [] }); if (!king || !fly) break; } }
    return out;
  }
  Games.checkers = {
    unit: 30, spot: spot(8, 8), path: (s, m) => m.p, tell: (s, m) => `${Games.checkers.spot(m.p[0])} to ${Games.checkers.spot(m.p[m.p.length - 1])}${m.x.length ? ', took ' + m.x.length : ''}`,
    start(opt) { const s = fresh(64, { e: opt & 1 }); for (let i = 0; i < 64; i++) if ((i >> 3) + (i & 7) & 1) { if (i < 24) s.b[i] = 2; else if (i > 39) s.b[i] = 1; } return s; },
    moves(s) { return s.m || (s.m = list(s)); }, hot(s) { return this.moves(s)[0].x.length > 0; },
    count(s) { let a = 0, o = 0; for (const x of s.b) if (x) { if (x & 1) a++; else o++; } return [a, o]; },
    play(s, m) {
      const b = s.b.slice(), from = m.p[0], to = m.p[m.p.length - 1], man = b[from] < 3; b[to] = b[from]; if (from !== to) b[from] = 0; for (const x of m.x) b[x] = 0; if (man && last(to, s.t)) b[to] += 2;
      const z = { b, t: 1 - s.t, n: s.n + 1, e: s.e, q: man || m.x.length ? 0 : s.q + 1, w: -1, at: to }; if (!this.moves(z).length) z.w = s.t; else if (z.q >= QUIET) z.w = 2; return z;
    },
    value(s) {
      const { b, t } = s, K = s.e & 1 ? 290 : 165; let v = 0, mine = 0, his = 0, kings = 0;
      for (let i = 0; i < 64; i++) if (b[i]) {
        const p = b[i] - 1 & 1, r = i >> 3, c = i & 7, up = p ? r : 7 - r; let x;
        if (b[i] > 2) { x = K + (r > 1 && r < 6 && c > 1 && c < 6 ? 8 : 0); kings++; } else x = 100 + up * 3 + (up === 0 ? 9 : 0) + (c > 1 && c < 6 && r > 2 && r < 5 ? 5 : 0) + (up > 4 ? 6 * (up - 4) : 0);
        if (p === t) { v += x; mine++; } else { v -= x; his++; }
      }
      return v + (mine - his) * (24 - mine - his) * 2 + 3;   // (whoever is ahead likes to swap pieces)
    },
  };
}
if (typeof module !== 'undefined') module.exports = { Games };
