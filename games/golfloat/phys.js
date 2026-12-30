/* Golfloat: the rules. One hole as a world of blocks, the ball, and everything that moves. Runs in Node too.
   It only uses + - * / and square roots and always takes 240 small steps a second: the same shot ends the same on every device. */
'use strict';
(function (root) {
const HZ = 240, DT = 1 / HZ, HU = .25, R = .15, CUP = .27, DEEP = .42, CURB = .3, THICK = .16, PI = 3.141592653589793;
// ✏️ EDIT: how strong things pull and how hard the best shot is
const G = 14, VMAX = 14;
// ✏️ EDIT: how each ground feels. roll and drag slow the ball down, hop is how much it bounces
const MAT = [
  { id: 'grass', roll: 2.2, drag: .45, hop: .42 }, { id: 'sand', roll: 10, drag: 2.2, hop: .06 }, { id: 'ice', roll: .3, drag: .09, hop: .3 },
  { id: 'rough', roll: 5, drag: 1, hop: .2 }, { id: 'water', roll: 9, drag: 9, hop: 0 }, { id: 'bouncy', roll: 2.2, drag: .45, hop: .96 },
  { id: 'goo', roll: 34, drag: 9, hop: 0 }, { id: 'boost', roll: .3, drag: .1, hop: .3 }, { id: 'belt', roll: 9, drag: .4, hop: .3 },
  { id: 'block', roll: 2.2, drag: .45, hop: .5 }, { id: 'curb', roll: 1.2, drag: .4, hop: .5 }];
const TYPES = { g: 0, T: 0, H: 0, q: 0, e: 0, z: 0, c: 0, '^': 0, v: 0, '<': 0, '>': 0, s: 1, i: 2, N: 2, S: 2, W: 2, E: 2, r: 3, w: 4, y: 5, m: 6, U: 7, D: 7, L: 7, R: 7, 8: 8, 2: 8, 4: 8, 6: 8, '#': 9 };
const UP = { '^': 0, N: 0, '>': 1, E: 1, v: 2, S: 2, '<': 3, W: 3 }, PUSH = { U: 0, R: 1, D: 2, L: 3, 8: 0, 6: 1, 2: 2, 4: 3 };
const DX = [0, 1, 0, -1], DZ = [-1, 0, 1, 0];

function sin(a) { // our own sine, so that every browser gets the same numbers
  a -= Math.floor(a / (2 * PI) + .5) * 2 * PI; if (a > PI / 2) a = PI - a; else if (a < -PI / 2) a = -PI - a; const q = a * a;
  return a * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72 * (1 - q / 110 * (1 - q / 156))))));
}
const cos = a => sin(a + PI / 2), len = (x, y, z) => Math.sqrt(x * x + y * y + z * z), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const DIRS = []; for (let i = 0; i < 3600; i++) DIRS.push([sin(i * PI / 1800), -cos(i * PI / 1800)]); // 0 = up on the map, clockwise, a tenth of a degree each

class World {
  constructor(hole) {
    this.hole = hole; const rows = String(hole.m).trim().split(/\s+/).slice(0, 40); this.d = rows.length; this.w = Math.min(40, Math.max(...rows.map(r => r.length >> 1)));
    this.cells = []; this.tee = null; this.cup = null; this.moon = hole.g || 1;
    for (let z = 0; z < this.d; z++) for (let x = 0; x < this.w; x++) {
      const t = rows[z][x * 2] || '.', h = parseInt(rows[z][x * 2 + 1], 36) || 0, on = TYPES[t] !== undefined, c = { x, z, t: on ? t : t === ',' ? ',' : '.', h, on, mat: on ? TYPES[t] : -1, c: null, fine: false }; this.cells.push(c);
      if (t === 'T') this.tee = { x: x + .5, z: z + .5 }; if (t === 'H') this.cup = { x: x + .5, z: z + .5 };
    }
    this.objs = String(hole.o || '').split(';').map(s => s.trim().split(/\s+/)).filter(a => a[0]).slice(0, 90).map(a => ({ k: a[0], a: a.slice(1).map(v => { const n = +v; return isFinite(n) ? n : 0; }) }));
    this.hills = this.objs.filter(o => o.k === 'hill').map(o => ({ x: o.a[0], z: o.a[1], r: Math.max(.6, o.a[2] || 1), h: o.a[3] || 0 }));
    for (const o of this.objs) if (o.k === 'cup' ) this.cup = { x: o.a[0], z: o.a[1] }; else if (o.k === 'tee') this.tee = { x: o.a[0], z: o.a[1] };
    for (const c of this.cells) if (c.on) this.shape(c);
    for (const c of this.cells) if (c.on) c.fine = this.hills.some(q => { const x = clamp(q.x, c.x, c.x + 1) - q.x, z = clamp(q.z, c.z, c.z + 1) - q.z; return x * x + z * z < q.r * q.r; });
    this.tris = []; this.quads = []; this.curbs = []; this.bodies = []; this.zones = []; this.rails = []; this.build(); this.things(); this.pack();
    if (this.tee) this.tee.y = this.floor(this.tee.x, this.tee.z); if (this.cup) this.cup.y = this.floor(this.cup.x, this.cup.z);
  }
  cell(x, z) { return x < 0 || z < 0 || x >= this.w || z >= this.d ? null : this.cells[z * this.w + x]; }
  shape(c) { // the heights of the four corners: NW, NE, SE, SW
    let h = c.h * HU, k = [h, h, h, h]; const d = UP[c.t];
    if (d !== undefined) { const n = this.cell(c.x + DX[d], c.z + DZ[d]), ok = n && n.on && n.t !== '#' && n.mat !== 4 && n.h > c.h && UP[n.t] !== (d + 2) % 4, t = (ok ? n.h : c.h + 2) * HU; k[d] = k[(d + 1) % 4] = t; }
    else if (c.t === '#') k = k.map(v => v + .5); else if (c.mat === 4) k = k.map(v => v - .16);
    c.c = k;
  }
  hill(x, z) { let y = 0; for (const q of this.hills) { const u = ((x - q.x) * (x - q.x) + (z - q.z) * (z - q.z)) / (q.r * q.r); if (u < 1) y += q.h * (1 - u) * (1 - u); } return y; }
  at(c, x, z) { const u = x - c.x, v = z - c.z, k = c.c; return (k[0] * (1 - u) + k[1] * u) * (1 - v) + (k[3] * (1 - u) + k[2] * u) * v + (c.fine ? this.hill(x, z) : 0); }
  floor(x, z) { const c = this.cell(Math.floor(x), Math.floor(z)); return c && c.on ? this.at(c, x, z) : 0; }
  open(c, side) { return { q: [0, 3], e: [0, 1], z: [2, 3], c: [1, 2] }[c.t]?.includes(side); } // a cut corner has no ground on these two sides
  tri(a, b, c, mat, part) { this.tris.push([a, b, c, mat, part]); }
  quad(a, b, c, d, mat, part = 0) { this.quads.push([a, b, c, d, mat, part]); this.tri(a, b, c, mat, part); this.tri(a, c, d, mat, part); }
  line(c, side) { // the points along one side of a cell, seen from inside from left to right
    const x = c.x, z = c.z, P = [[x, z], [x + 1, z], [x + 1, z + 1], [x, z + 1]], A = P[side], Z = P[(side + 1) % 4], n = c.fine ? 5 : 1, o = [];
    for (let i = 0; i <= n; i++) { const X = A[0] + (Z[0] - A[0]) * i / n, Y = A[1] + (Z[1] - A[1]) * i / n; o.push([X, this.at(c, X, Y), Y]); } return o;
  }
  curb(L, nx, nz) { for (let i = 0; i + 1 < L.length; i++) { // a low wall along a line; nx nz points away from the ground
    const [a, b] = [L[i], L[i + 1]], up = (p, k, y) => [p[0] + nx * k, p[1] + y, p[2] + nz * k]; this.curbs.push([a, b, nx, nz]);
    this.quad(a, b, up(b, 0, CURB), up(a, 0, CURB), 10, 1); this.quad(up(a, 0, CURB), up(b, 0, CURB), up(b, THICK, CURB), up(a, THICK, CURB), 10, 2); } }
  build() {
    for (const c of this.cells) if (c.on) {
      const { x, z } = c, cut = 'qezc'.includes(c.t), P = (u, v) => [x + u, this.at(c, x + u, z + v), z + v], n = c.fine ? 5 : 1;
      if (cut) { const K = [P(0, 0), P(1, 0), P(1, 1), P(0, 1)], i = 'qecz'.indexOf(c.t), a = K[(i + 1) % 4], b = K[(i + 2) % 4], d = K[(i + 3) % 4], s = Math.sqrt(.5); this.tri(a, d, b, 0, 0); this.quads.push([a, d, b, b, 0, 0]); this.curb([d, a], (i === 1 || i === 2 ? 1 : -1) * s, (i > 1 ? 1 : -1) * s); }
      else for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) this.quad(P(i / n, j / n), P(i / n, (j + 1) / n), P((i + 1) / n, (j + 1) / n), P((i + 1) / n, j / n), c.mat, 0);
      for (let s = 0; s < 4; s++) { if (cut && this.open(c, s)) continue; const m = this.cell(x + DX[s], z + DZ[s]), L = this.line(c, s);
        if (!m || !m.on || this.open(m, (s + 2) % 4)) { if (!m || m.t !== ',') { if (c.mat !== 9) this.curb(L, DX[s], DZ[s]); } continue; }
        for (let i = 0; i + 1 < L.length; i++) { const a = L[i], b = L[i + 1], ya = this.at(m, a[0], a[2]), yb = this.at(m, b[0], b[2]); if (a[1] > ya + .004 || b[1] > yb + .004) this.quad(a, b, [b[0], Math.min(yb, b[1]), b[2]], [a[0], Math.min(ya, a[1]), a[2]], c.mat === 9 ? 9 : 10, 3); } }
    }
  }
  solid(x0, y0, z0, x1, y1, z1, mat, part) { const p = (x, y, z) => [x ? x1 : x0, y ? y1 : y0, z ? z1 : z0], q = (a, b, c, d, m = mat) => this.quad(p(...a), p(...b), p(...c), p(...d), m, part);
    q([0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]); q([0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]); q([0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1], 9); q([1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0], 9); q([1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1], 9); q([0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0], 9); }
  body(o) { o.i = this.bodies.length; this.bodies.push(Object.assign({ x: 0, y: 0, z: 0, X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], h: [.5, .5, .5], vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, off: false, reach: 9 }, o)); return this.bodies[this.bodies.length - 1]; }
  things() {
    let per = 0; const gcd = (a, b) => b ? gcd(b, a % b) : a, time = s => { const t = clamp(Math.round(Math.abs(s) * 4), 2, 96) * HZ / 4; per = per ? Math.min(per / gcd(per, t) * t, 48 * HZ) : t; return t; }; this.bits = 0;
    for (const o of this.objs) { const a = o.a, x = a[0] || 0, z = a[1] || 0, y = o.y = this.floor(x, z), bit = () => { const b = this.bits++; return b < 30 ? 1 << b : 0; }; o.x = x; o.z = z;
      if (o.k === 'b' || o.k === 'p') this.body({ o, cyl: true, x, y: y + .3, z, r: clamp(a[2] || (o.k === 'b' ? .34 : .16), .08, 2), h: [0, .3, 0], kick: o.k === 'b' ? 7 : 0 });
      else if (o.k === 'box') { const t = (a[5] || 0) * PI / 180, s = sin(t), c = cos(t); this.body({ o, x, y: y + (a[4] || .4) / 2, z, h: [(a[2] || 1) / 2, (a[4] || .4) / 2, (a[3] || 1) / 2], X: [c, 0, s], Z: [-s, 0, c] }); }
      else if (o.k === 'spin') { const l = clamp(a[2] || 1, .4, 4), t = time(a[3] || 3), w = (a[3] < 0 ? -1 : 1) * 2 * PI / t; this.body({ o, x, y: y + .17, z, h: [l, .13, .09], turn: 1, w, wy: w * HZ, sweep: l + R }); this.body({ o, cyl: true, x, y: y + .2, z, r: .15, h: [0, .2, 0] }); }
      else if (o.k === 'mill') { const side = a[2] % 2, t = time(a[3] || 6), w = (a[3] < 0 ? -1 : 1) * 2 * PI / t, B = (dx, dy, dz, hx, hy, hz, m) => this.body(Object.assign({ o, x: x + (side ? dz : dx), y: y + dy, z: z + (side ? dx : dz), h: side ? [hz, hy, hx] : [hx, hy, hz] }, m));
        B(-.62, .5, -.45, .28, .5, .35); B(.62, .5, -.45, .28, .5, .35); B(0, 1.05, -.45, .9, .3, .35); for (const p of [0, PI / 2]) this.body({ o, x: x + (side ? .12 : 0), y: y + 1.2, z: z + (side ? 0 : .12), h: side ? [.05, 1.12, .13] : [.13, 1.12, .05], turn: side ? 3 : 2, p, w, [side ? 'wx' : 'wz']: w * HZ, blade: true }); this.bodies[this.bodies.length - 1].sweep = this.bodies[this.bodies.length - 2].sweep = .4; }
      else if (o.k === 'mov') { const t = time(a[6] || 4); this.body({ o, x, y: y + .3, z, h: [(a[2] || 1) / 2, .3, (a[3] || .5) / 2], bx: x, bz: z, dx: (a[4] || 0) / 2, dz: (a[5] || 0) / 2, t, p: (a[7] || 0) * 2 * PI, go: true, sweep: 9 }); }
      else if (o.k === 'gate') { const t = time(a[4] || 4); this.body({ o, x, y, z, h: [(a[2] || 1) / 2, .3, (a[3] || .3) / 2], by: y, t, open: clamp(a[5] || .5, .1, .9), p: a[6] || 0, gate: true, sweep: 9 }); }
      else if (o.k === 'door') this.body({ o, x, y: y + .3, z, h: [(a[2] || 1) / 2, .3, (a[3] || .3) / 2], door: a[4] || 0 });
      else if (o.k === 'crate') this.body({ o, x, y: y + .3, z, h: [.3, .3, .3], bit: bit(), crate: true });
      else if (o.k === 'key') this.zones.push({ k: 'key', o, x, y, z, r: .36, n: a[2] || 0, bit: bit() });
      else if (o.k === 'fan') { const p = a[6] ? time(a[6]) : 0; this.zones.push({ k: 'fan', o, x, y, z, d: ((a[2] | 0) % 4 + 4) % 4, len: a[3] || 4, f: a[4] || 10, w: (a[5] || 1) / 2, t: p }); }
      else if (o.k === 'mag') this.zones.push({ k: 'mag', o, x, y, z, r: clamp(a[2] || 2, .5, 9), f: a[3] || 8 });
      else if (o.k === 'jump') this.zones.push({ k: 'jump', o, x, y, z, r: .36, f: clamp(a[2] || 6, 2, 12) });
      else if (o.k === 'can') this.zones.push({ k: 'can', o, x, y, z, r: .34, d: a[2] || 0, v: clamp(a[3] || 8, 2, 16), up: clamp(a[4] ?? 45, 5, 85) });
      else if (o.k === 'port') { const A = { k: 'port', o, x, y, z, r: .32, d: a[2] || 0 }, Z = { k: 'port', o, x: a[3] || 0, z: a[4] || 0, r: .32, d: a[5] || 0 }; Z.y = this.floor(Z.x, Z.z); A.to = Z; Z.to = A; this.zones.push(A, Z); }
      else if (o.k === 'deck') { const w = (a[2] || 1) / 2, d = (a[3] || 1) / 2, h = (a[4] || 4) * HU, side = a[5] || 0; this.solid(x - w, h - .14, z - d, x + w, h, z + d, 0, 5); o.top = h; for (const s of [-1, 1]) side ? this.solid(x - w, h, s < 0 ? z - d : z + d - .12, x + w, h + .26, s < 0 ? z - d + .12 : z + d, 10, 6) : this.solid(s < 0 ? x - w : x + w - .12, h, z - d, s < 0 ? x - w + .12 : x + w, h + .26, z + d, 10, 6); }
      else if (o.k === 'loop') this.loop(o, x, y, z, ((a[2] | 0) % 4 + 4) % 4, clamp(a[3] || 1.1, .6, 2.5), a[4] || 1); else if (o.k === 'tube') this.tube(o, x, y, z, a);
    }
    this.period = per; for (const b of this.bodies) b.door === undefined || (b.keys = this.zones.filter(k => k.k === 'key' && k.n === b.door).reduce((m, k) => m | k.bit, 0));
    for (const b of this.bodies) b.reach = len(b.cyl ? b.r : b.h[0], b.h[1], b.cyl ? 0 : b.h[2]) + R + .02;
  }
  rail(o, P, N, d0, d1, more) { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + len(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2])); this.rails.push(Object.assign({ o, P, N, L, len: L[L.length - 1], d0, d1 }, more)); }
  loop(o, x, y, z, d, r, w) { const P = [], N = [], q = r - R, fx = DX[d], fz = DZ[d]; for (let i = 0; i <= 64; i++) { const f = i / 64, a = f * 2 * PI, s = q * sin(a), l = w * f; P.push([x + fx * s - fz * l, y + r - q * cos(a), z + fz * s + fx * l]); N.push([-fx * sin(a), cos(a), -fz * sin(a)]); } this.rail(o, P, N, [fx, fz], [fx, fz], { loop: true, r }); }
  tube(o, x, y, z, a) { // from x z (going into direction a[2]) to a[3] a[4] (coming out into direction a[5]); a[6]: how high it goes
    const d = DIRS[((Math.round((a[2] || 0) * 10) % 3600) + 3600) % 3600], X = a[3] || 0, Z = a[4] || 0, e = DIRS[((Math.round((a[5] || 0) * 10) % 3600) + 3600) % 3600], Y = this.floor(X, Z), P = [], N = [], s = len(X - x, 0, Z - z) * .8 + .5, up = a[6] || 0;
    for (let i = 0; i <= 48; i++) { const t = i / 48, u = 1 - t, A = u * u * (1 + 2 * t), B = u * u * t, C = t * t * (3 - 2 * t), D = t * t * u; P.push([x * A + d[0] * s * B + X * C - e[0] * s * D, (y + R) * A + (Y + R) * C + up * 16 * t * t * u * u, z * A + d[1] * s * B + Z * C - e[1] * s * D]); N.push([0, 1, 0]); }
    this.rail(o, P, N, d, e, { tube: true }); }
  pack() { // all triangles into flat lists, sorted by square of the map, so that the ball only looks at what's near
    const T = this.tris, n = T.length, F = this.F = new Float64Array(n * 13), M = this.M = new Uint8Array(n); this.gw = this.w + 4; this.gd = this.d + 4; const g = Array.from({ length: this.gw * this.gd }, () => []);
    T.forEach((t, i) => { const [a, b, c] = t, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = len(...N); M[i] = t[3]; if (l < 1e-9) return;
      const m = N.map(q => q / l); F.set([...a, ...u, ...v, ...m, m[0] * a[0] + m[1] * a[1] + m[2] * a[2]], i * 13); const lo = k => Math.floor(Math.min(a[k], b[k], c[k]) - R - .03) + 2, hi = k => Math.floor(Math.max(a[k], b[k], c[k]) + R + .03) + 2;
      for (let z = Math.max(0, lo(2)); z <= Math.min(this.gd - 1, hi(2)); z++) for (let x = Math.max(0, lo(0)); x <= Math.min(this.gw - 1, hi(0)); x++) g[z * this.gw + x].push(i); });
    this.grid = g.map(a => Int32Array.from(a)); this.tris = null;
  }
  pose(tick, bits) { // where everything that moves is at this moment
    for (const b of this.bodies) {
      if (b.turn) { const a = tick * b.w + (b.p || 0), s = sin(a), c = cos(a); if (b.turn === 1) { b.X[0] = c; b.X[2] = -s; b.Z[0] = s; b.Z[2] = c; } else if (b.turn === 2) { b.X[0] = c; b.X[1] = s; b.Y[0] = -s; b.Y[1] = c; } else { b.Y[1] = c; b.Y[2] = s; b.Z[1] = -s; b.Z[2] = c; } }
      else if (b.go) { const a = 2 * PI * (tick % b.t) / b.t + b.p, s = sin(a), c = cos(a) * 2 * PI / b.t * HZ; b.x = b.bx + b.dx * s; b.z = b.bz + b.dz * s; b.vx = b.dx * c; b.vz = b.dz * c; }
      else if (b.gate) { const u = tick / b.t + b.p, f = (u - Math.floor(u)) * b.t / HZ, L = b.t / HZ, o = L * b.open, k = f < .2 ? 1 - f / .2 : f < o ? 0 : f < o + .2 ? (f - o) / .2 : 1; b.y = b.by - .32 + .62 * k; b.up = k; b.vy = f < .2 ? -3.1 : f >= o && f < o + .2 ? 3.1 : 0; }
      else if (b.crate) b.off = !!(bits & b.bit); else if (b.keys !== undefined) b.off = b.keys !== 0 && (bits & b.keys) === b.keys;
    }
  }
  blows(z, tick) { return !z.t || tick % z.t < z.t / 2; } // a fan that takes breaks
}

const ball = (W, at) => ({ x: at.x, y: (at.y ?? W.floor(at.x, at.z)) + R, z: at.z, vx: 0, vy: 0, vz: 0, r: R, cup: CUP, air: 0, mat: 0, nx: 0, ny: 1, nz: 0, still: 0, t: 0, tick: 0, bits: 0, rail: null, s: 0, sv: 0, lat: 0, hold: 0, cool: 0, zone: null, state: 'rest', in: 0, ox: at.x, oz: at.z, oy: 0 });
const speedOf = p => { const u = clamp(p, 1, 100) / 100; return VMAX * u * (.5 + .5 * u); }; // softly at first, so that short putts are easy
function shoot(b, angle, power, tick = 0) { const d = DIRS[((angle % 3600) + 3600) % 3600], v = speedOf(power); b.vx = d[0] * v; b.vz = d[1] * v; b.vy = 0; b.t = 0; b.tick = tick; b.still = 0; b.air = 0; b.state = 'go'; b.zone = null; b.cool = 0; b.in = 0; b.rail = null; b.hold = 0; b.ox = b.x; b.oz = b.z; b.oy = b.y; }

let cx = 0, cy = 0, cz = 0, cd = 0, nx = 0, ny = 0, nz = 0, cm = 0, cb = null; // the deepest touch found so far
function tris(W, b) { // the ground and the walls
  const gx = Math.floor(b.x) + 2, gz = Math.floor(b.z) + 2; if (gx < 0 || gz < 0 || gx >= W.gw || gz >= W.gd) return; const L = W.grid[gz * W.gw + gx], F = W.F, px = b.x, py = b.y, pz = b.z, r = b.r;
  for (let k = 0; k < L.length; k++) { const i = L[k], o = i * 13, h = F[o + 9] * px + F[o + 10] * py + F[o + 11] * pz - F[o + 12]; if (h > r - cd || h < -.02) continue;
    const ax = px - F[o], ay = py - F[o + 1], az = pz - F[o + 2], ux = F[o + 3], uy = F[o + 4], uz = F[o + 5], vx = F[o + 6], vy = F[o + 7], vz = F[o + 8];
    const d1 = ux * ax + uy * ay + uz * az, d2 = vx * ax + vy * ay + vz * az; let s = 0, t = 0, face = false;
    if (d1 <= 0 && d2 <= 0) ; else { const uu = ux * ux + uy * uy + uz * uz, uv = ux * vx + uy * vy + uz * vz, vv = vx * vx + vy * vy + vz * vz, d3 = d1 - uu, d4 = d2 - uv, d5 = d1 - uv, d6 = d2 - vv, vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4;
      if (d3 >= 0 && d4 <= d3) s = 1; else if (vc <= 0 && d1 >= 0 && d3 <= 0) s = d1 / (d1 - d3); else if (d6 >= 0 && d5 <= d6) t = 1; else if (vb <= 0 && d2 >= 0 && d6 <= 0) t = d2 / (d2 - d6);
      else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { t = (d4 - d3) / (d4 - d3 + d5 - d6); s = 1 - t; } else { const q = 1 / (va + vb + vc); s = vb * q; t = vc * q; face = true; } }
    if (face) { if (r - h > cd) { cd = r - h; nx = F[o + 9]; ny = F[o + 10]; nz = F[o + 11]; cm = W.M[i]; cb = null; } }
    else { const ex = ax - ux * s - vx * t, ey = ay - uy * s - vy * t, ez = az - uz * s - vz * t, q = ex * ex + ey * ey + ez * ez; if (q < r * r && q > 1e-12) { const l = Math.sqrt(q); if (r - l > cd) { cd = r - l; nx = ex / l; ny = ey / l; nz = ez / l; cm = W.M[i]; cb = null; } } }
  }
}
function bodies(W, b) { for (const o of W.bodies) { if (o.off || (b.ghost && !o.blade && !o.crate)) continue; const dx = b.x - o.x, dy = b.y - o.y, dz = b.z - o.z, k = o.reach + b.r - R; if (dx * dx + dy * dy + dz * dz > k * k) continue; const r = b.r;
  if (o.cyl) { const d = Math.sqrt(dx * dx + dz * dz), ady = dy < 0 ? -dy : dy; if (d < o.r && ady > o.h[1]) { const p = r - (ady - o.h[1]); if (p > cd) { cd = p; nx = 0; ny = dy < 0 ? -1 : 1; nz = 0; cm = 9; cb = o; } } else if (d > 1e-9) { const h = clamp(dy, -o.h[1], o.h[1]), ex = d < o.r ? 0 : d - o.r, ey = dy - h; if (ey === 0) { if (r - (d - o.r) > cd) { cd = r - d + o.r; nx = dx / d; ny = 0; nz = dz / d; cm = 9; cb = o; } } else { const l = Math.sqrt(ex * ex + ey * ey); if (r - l > cd) { cd = r - l; nx = dx / d * ex / l; ny = ey / l; nz = dz / d * ex / l; cm = 9; cb = o; } } } continue; }
  const X = o.X, Y = o.Y, Z = o.Z, u = dx * X[0] + dy * X[1] + dz * X[2], v = dx * Y[0] + dy * Y[1] + dz * Y[2], w = dx * Z[0] + dy * Z[1] + dz * Z[2], a = clamp(u, -o.h[0], o.h[0]), c = clamp(v, -o.h[1], o.h[1]), e = clamp(w, -o.h[2], o.h[2]); let p = u - a, q = v - c, s = w - e, l = p * p + q * q + s * s, dep;
  if (l > r * r) continue; if (l > 1e-12) { l = Math.sqrt(l); p /= l; q /= l; s /= l; dep = r - l; } else { const i = o.h[0] - Math.abs(u), j = o.h[1] - Math.abs(v), m = o.h[2] - Math.abs(w); p = q = s = 0; if (i <= j && i <= m) { p = u < 0 ? -1 : 1; dep = i + r; } else if (j <= m) { q = v < 0 ? -1 : 1; dep = j + r; } else { s = w < 0 ? -1 : 1; dep = m + r; } }
  if (dep > cd) { cd = dep; nx = X[0] * p + Y[0] * q + Z[0] * s; ny = X[1] * p + Y[1] * q + Z[1] * s; nz = X[2] * p + Y[2] * q + Z[2] * s; cm = 9; cb = o; } } }

function step(W, b, ev) { // one 240th of a second. ev(name, strength, thing) tells sounds and pictures what happened
  b.t++; b.tick++; if (b.cool > 0) b.cool--; const say = ev || (() => 0); W.pose(b.tick, b.bits);
  if (b.hold > 0) { const z = b.zone; if (--b.hold === 0) { const d = DIRS[((Math.round(z.d * 10) % 3600) + 3600) % 3600], u = z.up * PI / 180, c = cos(u), s = sin(u); b.x = z.x + d[0] * .5; b.z = z.z + d[1] * .5; b.y = z.y + .55; b.vx = d[0] * z.v * c; b.vz = d[1] * z.v * c; b.vy = z.v * s; b.cool = 90; b.air = 99; say('boom', z.v, z); } return; }
  if (b.rail) return ride(W, b, say);
  const g = G * W.moon, cup = W.cup, dx = b.x - cup.x, dz = b.z - cup.z, dc = Math.sqrt(dx * dx + dz * dz), over = dc < b.cup && b.y < cup.y + b.r + .02 && b.y > cup.y - 1;
  let ax = 0, ay = -g * (over ? 1.9 : 1), az = 0;
  if (!over && dc < b.cup * 2.1 && b.air < 3 && b.y < cup.y + .3 && b.y > cup.y && b.vx * b.vx + b.vz * b.vz < 7) { const f = 1.9 * (1 - dc / (b.cup * 2.1)) + .5; ax -= dx / dc * f; az -= dz / dc * f; } // the lip leans in a little
  for (const z of W.zones) { const X = b.x - z.x, Z = b.z - z.z, Y = b.y - z.y;
    if (z.k === 'fan') { if (Y > 1.7 || Y < -.3 || !W.blows(z, b.tick)) continue; const f = DX[z.d], h = DZ[z.d], a = X * f + Z * h, l = X * h - Z * f; if (a > 0 && a < z.len && l < z.w && l > -z.w) { const q = z.f * (1 - .5 * a / z.len); ax += f * q; az += h * q; } continue; }
    const q = X * X + Z * Z; if (q > z.r * z.r || Y > 1.2 || Y < -.4) { if (b.zone === z && b.cool === 0) b.zone = null; continue; }
    if (z.k === 'mag') { const d = Math.sqrt(q); if (d > .05) { const f = z.f * (1 - d / z.r) + z.f * .15; ax -= X / d * f; az -= Z / d * f; } continue; }
    if (b.zone === z || b.cool > 0) continue;
    if (z.k === 'jump') { if (Y < b.r + .1) { b.vy = z.f; b.air = 99; b.cool = 30; b.zone = z; say('spring', z.f, z); } }
    else if (z.k === 'can') { if (Y < .7) { b.zone = z; b.hold = 170; b.vx = b.vy = b.vz = 0; b.x = z.x; b.z = z.z; b.y = z.y + .3; say('load', 1, z); return; } }
    else if (z.k === 'port') { const v = Math.max(2.6, Math.sqrt(b.vx * b.vx + b.vz * b.vz)), d = DIRS[((Math.round(z.to.d * 10) % 3600) + 3600) % 3600]; b.x = z.to.x; b.z = z.to.z; b.y = z.to.y + b.r + .02; b.vx = d[0] * v; b.vz = d[1] * v; b.vy = 0; b.zone = z.to; b.cool = 24; b.air = 0; say('port', v, z); return; }
    else if (z.k === 'key') { if (!(b.bits & z.bit) && Y < b.r + .15) { b.bits |= z.bit; b.zone = z; say('key', 1, z); } }
  }
  for (const r of W.rails) { if (b.cool > 0) break; for (let e = 0; e < 2; e++) { const P = r.P[e ? r.P.length - 1 : 0], d = e ? r.d1 : r.d0, X = b.x - P[0], Z = b.z - P[2], a = (X * d[0] + Z * d[1]) * (e ? -1 : 1), l = X * d[1] - Z * d[0], v = (b.vx * d[0] + b.vz * d[1]) * (e ? -1 : 1); if (a >= -.02 && a < .16 && l < .46 && l > -.46 && v > .3 && b.y - P[1] < .3 && b.y - P[1] > -.3) { b.rail = r; b.s = e ? r.len : 0; b.sv = v * (e ? -1 : 1); b.lat = r.tube ? 0 : l; if (r.tube) b.sv = Math.max(4.5, v) * (e ? -1 : 1); say(r.tube ? 'suck' : 'loop', v, r); return; } } }
  b.vx += ax * DT; b.vy += ay * DT; b.vz += az * DT; let q = b.vx * b.vx + b.vy * b.vy + b.vz * b.vz; if (q > 625) { q = 25 / Math.sqrt(q); b.vx *= q; b.vy *= q; b.vz *= q; }
  b.x += b.vx * DT; b.y += b.vy * DT; b.z += b.vz * DT; const was = b.air; b.air++; let floor = null, press = 0;
  for (let n = 0; n < 6; n++) { cd = 1e-7; cb = null; cm = 255;
    const X = b.x - cup.x, Z = b.z - cup.z, D = Math.sqrt(X * X + Z * Z);
    if (D < b.cup && b.y < cup.y + b.r + .02 && b.y > cup.y - 1) { // in the hole: its edge, its wall, its bottom
      const ux = D > 1e-9 ? X / D : 1, uz = D > 1e-9 ? Z / D : 0, e = b.cup - D, f = b.y - cup.y, l = Math.sqrt(e * e + f * f);
      if (f > 0) { if (l < b.r && l > 1e-9) { cd = b.r - l; nx = -ux * e / l; ny = f / l; nz = -uz * e / l; cm = 11; } }
      else { if (D > b.cup - b.r) { cd = D - b.cup + b.r; nx = -ux; ny = 0; nz = -uz; cm = 11; } if (b.r - DEEP - f > cd) { cd = b.r - DEEP - f; nx = 0; ny = 1; nz = 0; cm = 12; } }
    } else tris(W, b);
    bodies(W, b); if (cm === 255) break; if (cd > .05) press++;
    b.x += nx * cd; b.y += ny * cd; b.z += nz * cd; let sx = 0, sy = 0, sz = 0; const o = cb;
    if (o) { const rx = b.x - o.x, ry = b.y - o.y, rz = b.z - o.z; sx = o.vx + o.wy * rz - o.wz * ry; sy = o.vy + o.wz * rx - o.wx * rz; sz = o.vz + o.wx * ry - o.wy * rx; }
    let ux = b.vx - sx, uy = b.vy - sy, uz = b.vz - sz; const vn = ux * nx + uy * ny + uz * nz;
    if (ny > .55 && !(o && o.kick)) { const M = MAT[cm] || MAT[9]; // ground
      if (vn < 0) { const tx = ux - vn * nx, ty = uy - vn * ny, tz = uz - vn * nz, t = len(tx, ty, tz);
        if (cm === 5 && vn < -.7) { ux = tx - vn * .96 * nx; uy = ty - vn * .96 * ny; uz = tz - vn * .96 * nz; say('tramp', -vn, o); } // a trampoline
        else if (was <= 12 && t > .01) { const s = vn < -.13 && -vn < t * 1.4 ? Math.sqrt(t * t + vn * vn) / t : 1; ux = tx * s; uy = ty * s; uz = tz * s; } // rolling: bends in the ground don't cost speed
        else if (vn < -.9) { const e = M.hop; ux = tx * .94 - vn * e * nx; uy = ty * .94 - vn * e * ny; uz = tz * .94 - vn * e * nz; say('land', -vn, cm); } else { ux = tx; uy = ty; uz = tz; } }
      b.air = 0; b.mat = cm; b.nx = nx; b.ny = ny; b.nz = nz; floor = { sx, sy, sz, M }; if (cm === 4 && b.state === 'go') { b.state = 'lost'; b.why = 'water'; say('splash', -vn, cm); return; }
    } else if (vn < 0 || (o && o.kick)) {
      if (o && o.crate && vn < -1.9) { b.bits |= o.bit; o.off = true; b.vx *= .72; b.vz *= .72; say('crate', -vn, o); continue; }
      const hard = vn < -.25, e = o && o.kick ? 0 : hard ? ny < -.3 ? .3 : cm === 11 ? .45 : .74 : 0; if (hard) say(o && o.kick ? 'bump' : cm === 11 ? 'rim' : 'wall', -vn, o);
      ux = (ux - vn * nx) * (hard ? .985 : 1) - vn * e * nx; uy = uy - vn * ny - vn * e * ny; uz = (uz - vn * nz) * (hard ? .985 : 1) - vn * e * nz;
      if (o && o.kick) { const k = Math.max(o.kick, -vn * .8); ux += nx * k; uy += ny * k + .4; uz += nz * k; if (!hard) say('bump', 3, o); }
    }
    b.vx = ux + sx; b.vy = uy + sy; b.vz = uz + sz;
  }
  if (press > 4) { b.vy = 4.5; b.y += .1; b.air = 99; say('squeeze', 1); } // caught between two things: it hops out
  const c = W.cell(Math.floor(b.x), Math.floor(b.z));
  if (floor && b.state === 'go') { const M = floor.M; let sx = floor.sx, sz = floor.sz, roll = M.roll, d = c ? PUSH[c.t] : undefined; if (b.mat === 8 && d !== undefined) { sx += DX[d] * 2.4; sz += DZ[d] * 2.4; }
    if (b.slick) roll *= .35; if (b.t > 3360) roll += (b.t - 3360) * .02; const ux = b.vx - sx, uy = b.vy - floor.sy, uz = b.vz - sz, s = len(ux, uy, uz), k = (roll * b.ny + M.drag * s) * DT, f = s <= k ? 0 : (s - k) / s; b.vx = ux * f + sx; b.vy = uy * f + floor.sy; b.vz = uz * f + sz;
    if (b.mat === 7 && d !== undefined && b.vx * DX[d] + b.vz * DZ[d] < 10) { b.vx += DX[d] * 24 * DT; b.vz += DZ[d] * 24 * DT; if (b.t % 24 === 0) say('boost', 1); }
  }
  const X = b.x - cup.x, Z = b.z - cup.z;
  if (X * X + Z * Z < b.cup * b.cup && b.y < cup.y - .1 && b.y > cup.y - 1) { if (!b.in) { b.in = b.t; say('in', len(b.vx, b.vy, b.vz)); } if (b.t - b.in > 130) b.state = 'in'; b.vx *= .992; b.vz *= .992; return; }
  if (!c || !c.on) { const y = b.y - b.r; if (y < -5 || ((!c || c.t !== ',') && y < W.out(b.x, b.z))) { b.state = 'lost'; b.why = y < -5 ? 'sky' : 'out'; say('out', 1); return; } } else if (b.y < -9 || 'qezc'.includes(c.t) && b.y < c.h * HU - .5) { b.state = 'lost'; b.why = 'out'; say('out', 1); return; }
  const v = b.vx * b.vx + b.vy * b.vy + b.vz * b.vz; b.still = b.air === 0 && v < .0025 && b.mat !== 8 && b.mat !== 7 ? b.still + 1 : 0;
  if (b.t % 240 === 0) { const m = len(b.x - b.ox, b.y - b.oy, b.z - b.oz); if (m < .03 && b.air < 60) b.still = 99; b.ox = b.x; b.oy = b.y; b.oz = b.z; }
  if (b.still > 16 && (b.t > 4800 || !swept(W, b))) { b.vx = b.vy = b.vz = 0; b.state = 'rest'; } else if (b.t > 5600) { b.state = b.air < 30 ? 'rest' : 'lost'; b.why = 'time'; b.vx = b.vy = b.vz = 0; }
}
World.prototype.out = function (x, z) { let y = 99; const X = Math.floor(x), Z = Math.floor(z); for (let k = 1; k < 4 && y === 99; k++) for (let i = -k; i <= k; i++) for (let j = -k; j <= k; j++) { const c = this.cell(X + i, Z + j); if (c && c.on) y = Math.min(y, c.h * HU); } return y === 99 ? -5 : y - .2; };
function swept(W, b) { for (const o of W.bodies) { if (!o.sweep || o.off) continue; const x = b.x - (o.go ? o.bx : o.x), z = b.z - (o.go ? o.bz : o.z); if (o.go) { if (Math.abs(x) < o.h[0] + Math.abs(o.dx) + b.r && Math.abs(z) < o.h[2] + Math.abs(o.dz) + b.r) return true; } else if (o.gate) { if (Math.abs(x) < o.h[0] + b.r && Math.abs(z) < o.h[2] + b.r) return true; } else if (x * x + z * z < o.sweep * o.sweep) return true; } return false; }
function ride(W, b, say) { // on a loop or in a tube
  const r = b.rail, P = r.P, L = r.L; let i = Math.min(L.length - 2, Math.max(0, Math.floor(b.s / r.len * (L.length - 1)))); while (i > 0 && L[i] > b.s) i--; while (i < L.length - 2 && L[i + 1] < b.s) i++;
  const A = P[i], Z = P[i + 1], l = L[i + 1] - L[i], tx = (Z[0] - A[0]) / l, ty = (Z[1] - A[1]) / l, tz = (Z[2] - A[2]) / l, up = r.N[i][1];
  if (!r.tube) { b.sv -= G * W.moon * ty * DT; b.sv *= 1 - .12 * DT; if (up < -.05 && b.sv * b.sv / r.r < G * W.moon * -up) { b.rail = null; b.cool = 100; b.air = 99; b.vx = tx * b.sv; b.vy = ty * b.sv; b.vz = tz * b.sv; say('drop', 1, r); return; } }
  b.s += b.sv * DT; const end = b.s >= r.len ? 1 : b.s <= 0 ? -1 : 0;
  if (end) { const e = end > 0 ? P[P.length - 1] : P[0], d = end > 0 ? r.d1 : r.d0, v = Math.abs(b.sv); b.rail = null; b.cool = 30; b.x = e[0] + d[0] * .17 * end; b.y = e[1] + .005; b.z = e[2] + d[1] * .17 * end; b.vx = d[0] * v * end; b.vz = d[1] * v * end; b.vy = 0; b.air = 0; say(r.tube ? 'pop' : 'round', v, r); return; }
  const u = clamp((b.s - L[i]) / l, 0, 1), d = r.d0, k = b.lat * Math.max(0, 1 - (b.sv > 0 ? b.s : r.len - b.s) / 1.4); b.x = A[0] + (Z[0] - A[0]) * u + d[1] * k; b.y = A[1] + (Z[1] - A[1]) * u; b.z = A[2] + (Z[2] - A[2]) * u - d[0] * k; b.vx = tx * b.sv; b.vy = ty * b.sv; b.vz = tz * b.sv; b.nx = r.N[i][0]; b.ny = up; b.nz = r.N[i][2]; b.air = 0;
  if (b.t > 5600) { b.state = 'lost'; b.why = 'time'; }
}
function run(W, b, ev) { while (b.state === 'go') step(W, b, ev); return b; }
const copy = b => Object.assign({}, b);
const API = { World, ball, shoot, step, run, copy, MAT, DIRS, sin, cos, HZ, DT, HU, R, CUP, DEEP, CURB, THICK, G, VMAX, DX, DZ, UP, PUSH, TYPES, speedOf, clamp };
root.GF = Object.assign(root.GF || {}, API); if (typeof module !== 'undefined') module.exports = root.GF;
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : globalThis);
