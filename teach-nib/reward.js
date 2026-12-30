// reward.js: learning by trying. Nobody shows Nib the way: it only gets points, and remembers how good every move was at every place.
'use strict';
const Reward = (() => {
  const MOVES = [[0, -1], [1, 0], [0, 1], [-1, 0]], W = 8, H = 6;
  // ✏️ EDIT: the mazes. S start, # wall, O hole, G big cheese, c crumb, * coin that comes back
  const MAZES = {
    first: ['S..#....', '.#....#.', '...#O.#.', '##.##.#.', '...O..#.', '.#....G.'],
    crumb: ['##...###', '#..#..##', 'c.S....G', '#..#..##', '##...###', '########'],
    cliff: ['........', '..#..#..', '........', '........', '........', 'SOOOOOOG'],
    coin: ['...*....', '.##.###.', '.#....#.', '.#.##.#.', 'S#..#.#.', '.....O.G']
  }, CODE = { '.': 0, '#': 1, O: 2, G: 3, c: 4, '*': 5 };
  // the best of a row of numbers; when several are equally good, one of them by chance
  const best = (q, at, n, r) => { let b = -Infinity, k = 0, same = 0; for (let i = 0; i < n; i++) { const v = q[at + i]; if (v > b + 1e-6) { b = v; k = i; same = 1; } else if (v > b - 1e-6 && r && r() < 1 / ++same) k = i; } return k; };

  class Maze {
    constructor(rows, r) { this.r = r; this.cells = new Uint8Array(W * H); this.start = 0; rows.join('').split('').forEach((c, i) => { if (c === 'S') this.start = i; else this.cells[i] = CODE[c] || 0; }); this.pay = { cheese: 10, coin: 1, step: .1 }; this.curious = .2; this.ahead = .95; this.forget(); }
    forget() { this.q = new Float32Array(W * H * 4); this.tries = 0; this.wins = 0; this.last = []; this.past = new Map(); this.again(); }
    again() { this.at = this.start; this.steps = 0; this.sum = 0; this.trail = [this.at]; }
    go(i, m) { const x = i % W + MOVES[m][0], y = Math.floor(i / W) + MOVES[m][1]; if (x < 0 || y < 0 || x >= W || y >= H) return i; const t = y * W + x; return this.cells[t] === 1 ? i : t; }
    // one move: mostly the best one it knows, sometimes (curiosity) just any. Then it corrects its memory a bit.
    step() {
      const s = this.at, m = this.r() < this.curious ? Math.floor(this.r() * 4) : best(this.q, s * 4, 4, this.r), t = this.go(s, m), c = this.cells[t], end = c === 2 || c === 3 || c === 4; this.move = m;
      const got = (c === 3 ? this.pay.cheese : c === 4 ? 1 : c === 2 ? -10 : c === 5 && t !== s ? this.pay.coin : 0) - this.pay.step - (t === s ? .1 : 0);
      const later = end ? 0 : this.ahead * this.q[t * 4 + best(this.q, t * 4, 4)], k = s * 4 + m; this.q[k] += .5 * (got + later - this.q[k]); this.past.set(k, [got, t, end]); if (this.past.size > 1) this.dream(); this.at = t; this.steps++; this.sum += got; this.trail.push(t); if (this.trail.length > 40) this.trail.shift();
      if (end || this.steps >= 160) { const how = c === 3 ? 'cheese' : c === 4 ? 'crumb' : c === 2 ? 'hole' : 'time'; this.tries++; if (how === 'cheese') this.wins++; this.last.push({ how, steps: this.steps, sum: this.sum }); if (this.last.length > 60) this.last.shift(); this.again(); return how; }
      return '';
    }
    // after every move it goes through a few old moves in its head once more. That way good news travels faster.
    dream() { const all = [...this.past.keys()]; for (let i = 0; i < 4; i++) { const k = all[Math.floor(this.r() * all.length)], [got, t, end] = this.past.get(k); this.q[k] += .5 * (got + (end ? 0 : this.ahead * this.q[t * 4 + best(this.q, t * 4, 4)]) - this.q[k]); } }
    set(i, c) { this.cells[i] = c; this.past.clear(); }
    // the way it would go without curiosity
    path() { let i = this.start; const p = [i], seen = new Set([i]); while (p.length < W * H) { const m = best(this.q, i * 4, 4), t = this.go(i, m); if (t === i || Math.abs(this.q[i * 4 + m]) < 1e-6) return { p, to: 'none' }; p.push(t); const c = this.cells[t]; if (c === 3 || c === 4 || c === 2) return { p, to: c === 3 ? 'cheese' : c === 4 ? 'crumb' : 'hole' }; if (seen.has(t)) return { p, to: p.some(z => this.cells[z] === 5) ? 'coin' : 'loop' }; seen.add(t); i = t; } return { p, to: 'loop' }; }
    // is there any way to the cheese at all?
    open() { const d = new Int16Array(W * H).fill(-1), q = [this.start]; d[this.start] = 0; while (q.length) { const i = q.shift(); if (this.cells[i] === 3) return d[i]; if (this.cells[i] === 2 || this.cells[i] === 4) continue; for (let m = 0; m < 4; m++) { const t = this.go(i, m); if (d[t] < 0) { d[t] = d[i] + 1; q.push(t); } } } return -1; }
  }

  // ✏️ EDIT: the roads (points of a loop, from 0 to 1) and the car
  const ROADS = { egg: [.12, .5, .2, .18, .5, .12, .82, .2, .88, .5, .8, .82, .5, .88, .2, .82], wiggle: [.12, .3, .3, .12, .48, .3, .68, .12, .88, .3, .8, .55, .88, .82, .62, .86, .5, .62, .34, .88, .12, .8, .2, .55] };
  const HALF = 7.5, SPEED = 1.5, TURN = .17, EYES = [-1.3, -.6, 0, .6, 1.3], NEAR = [[4, 9], [7, 15], [9, 18, 30], [7, 15], [4, 9]];
  // makes a smooth closed road from points (x, y from 0 to 1) in a world that is `wide` × 100 big. null when the loop is too small
  function road(points, wide) {
    let p = []; for (let i = 0; i < points.length; i += 2) p.push([HALF + 2 + Math.max(0, Math.min(1, points[i])) * (wide - 2 * HALF - 4), HALF + 2 + Math.max(0, Math.min(1, points[i + 1])) * (96 - 2 * HALF)]); if (p.length < 4) return null;
    const even = (l, n) => { const c = [...l, l[0]], d = [0]; for (let i = 1; i < c.length; i++) d.push(d[i - 1] + Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1])); const all = d[d.length - 1], o = []; for (let i = 0, k = 1; i < n; i++) { const z = all * i / n; while (d[k] < z && k < d.length - 1) k++; const u = (z - d[k - 1]) / (d[k] - d[k - 1] || 1); o.push([c[k - 1][0] + (c[k][0] - c[k - 1][0]) * u, c[k - 1][1] + (c[k][1] - c[k - 1][1]) * u]); } return { o, all }; };
    let e = even(p, 160); if (e.all < 130) return null; for (let q = 0; q < 26; q++) e.o = e.o.map((a, i, l) => { const b = l[(i + 159) % 160], c = l[(i + 1) % 160]; return [(a[0] * 2 + b[0] + c[0]) / 4, (a[1] * 2 + b[1] + c[1]) / 4]; });
    const n = Math.round(even(e.o, 10).all / 1.5), line = even(e.o, n).o, w = Math.ceil(wide) + 1, on = new Uint8Array(w * 101), near = new Uint16Array(w * 101);
    for (let y = 0; y <= 100; y++) for (let x = 0; x < w; x++) { let b = 1e9, k = 0; for (let i = 0; i < n; i++) { const d = (line[i][0] - x) ** 2 + (line[i][1] - y) ** 2; if (d < b) { b = d; k = i; } } on[y * w + x] = b < HALF * HALF ? 1 : 0; near[y * w + x] = k; }
    return { line, n, w, on, near, wide };
  }
  class Car {
    constructor(track, r) { this.r = r; this.curious = .1; this.track = track; this.forget(); }
    forget() { this.q = new Float32Array(324 * 3); this.tries = 0; this.laps = 0; this.best = 0; this.last = []; this.marks = []; this.again(); }
    use(track) { this.track = track; this.marks = []; this.again(); }
    again() { const t = this.track, k = Math.floor(this.r() * t.n), a = t.line[k], b = t.line[(k + 2) % t.n]; this.x = a[0]; this.y = a[1]; this.a = Math.atan2(b[1] - a[1], b[0] - a[0]); this.k = k; this.way = 0; this.steps = 0; this.lap = 0; this.pure = true; this.look(); }
    free(x, y) { const X = Math.round(x), Y = Math.round(y), t = this.track; return X >= 0 && Y >= 0 && X < t.w && Y <= 100 && t.on[Y * t.w + X] === 1; }
    look() { let s = 0; this.eyes = EYES.map((e, i) => { const c = Math.cos(this.a + e), z = Math.sin(this.a + e), far = i === 2 ? 32 : 17; let d = 1; while (d < far && this.free(this.x + c * d, this.y + z * d)) d += 1; const n = NEAR[i]; let q = 0; while (q < n.length && d >= n[q]) q++; s = s * (n.length + 1) + q; return d; }); this.s = s; }
    // 0 = left, 1 = straight on, 2 = right. A point for every step on the road, minus 20 for leaving it.
    step() {
      const s = this.s, m = this.r() < this.curious ? Math.floor(this.r() * 3) : best(this.q, s * 3, 3, this.r), t = this.track; this.move = m; this.a += (m - 1) * TURN; this.x += Math.cos(this.a) * SPEED; this.y += Math.sin(this.a) * SPEED; this.steps++;
      const ok = this.free(this.x, this.y); if (ok) { this.look(); const k = t.near[Math.round(this.y) * t.w + Math.round(this.x)]; let d = k - this.k; if (d > t.n / 2) d -= t.n; if (d < -t.n / 2) d += t.n; if (Math.abs(d) < 14) this.way += d; this.k = k; }
      const i = s * 3 + m, got = ok ? 1 - (m !== 1 ? .1 : 0) : -20; this.q[i] += .2 * (got + (ok ? .93 * this.q[this.s * 3 + best(this.q, this.s * 3, 3)] : 0) - this.q[i]);
      let news = ''; if (Math.abs(this.way) >= t.n * (this.lap + 1)) { this.lap++; this.laps++; news = 'lap'; }
      if (!ok || this.steps > 4000) { const way = Math.abs(this.way) / t.n; this.tries++; this.best = Math.max(this.best, way); this.last.push(way); if (this.last.length > 60) this.last.shift(); if (!ok) { this.marks.push([this.x, this.y]); if (this.marks.length > 40) this.marks.shift(); } this.again(); return news || 'crash'; }
      return news;
    }
  }
  return { Maze, Car, MAZES, ROADS, CODE, road, best, W, H, HALF, EYES };
})();
if (typeof module !== 'undefined') module.exports = Reward;
