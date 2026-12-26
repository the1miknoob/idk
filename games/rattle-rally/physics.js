'use strict';
// Rattle Rally, part 1: the physics. Everything is a body (a wheel, a crate, a car) that gets pushed around by the ground and by other bodies.
// The same buttons at the same moments give exactly the same drive, on every phone and every computer: small fixed steps, and only sums that
// every computer does the same way (that's why there's an own sine in here). So a ghost is just a short list of "which buttons when".
globalThis.RR = globalThis.RR || {};
(R => {
  const DT = 1 / 120, SUB = 3, H = DT / SUB, IH = 1 / H, Q = .25, PI = Math.PI, TAU = 2 * PI, NONE = 1e9;   // meters and seconds, y goes DOWN like on a screen; Q: a piece of ground every 25 cm; NONE: a hole
  const sin = a => { a -= TAU * Math.round(a / TAU); if (a > PI / 2) a = PI - a; else if (a < -PI / 2) a = -PI - a; const b = a * a; return a * (1 + b * (-1 / 6 + b * (1 / 120 + b * (-1 / 5040 + b * (1 / 362880 - b / 39916800))))); };
  const cos = a => sin(a + PI / 2);
  const atan2 = (y, x) => {   // (own one too: the robot's gold times have to be the same everywhere)
    const X = x < 0 ? -x : x, Y = y < 0 ? -y : y; if (X + Y === 0) return 0; let t = Y > X ? X / Y : Y / X, o = 0; if (t > .41421356) { t = (t - 1) / (t + 1); o = PI / 4; } const q = t * t;
    let a = o + t * (1 - q * (1 / 3 - q * (1 / 5 - q * (1 / 7 - q * (1 / 9 - q * (1 / 11 - q / 13)))))); if (Y > X) a = PI / 2 - a; if (x < 0) a = PI - a; return y < 0 ? -a : a;
  };
  // "soft" pushes: things that overlap get pushed apart like by a very stiff spring, so nothing explodes
  const soft = (hz, z) => { const o = TAU * hz, a1 = 2 * z + H * o, a2 = H * o * a1, a3 = 1 / (1 + a2); return [o / a1, a2 * a3, a3]; };
  const [CB, CM, CI] = soft(32, 8), [JB, JM, JI] = soft(60, 2), PUSH = 5;
  const VEH = 1, OBJ = 2, PLANK = 4, BIT = 8;   // what a body is: part of a car, a thing on the track, a plank of a bridge, a broken-off block
  const STILL = { x: 0, y: 0, c: 1, s: 0, vx: 0, vy: 0, w: 0, im: 0, ii: 0, n: -1 };   // the ground
  // grounds: 0 normal, 1 ice, 2 mud, 3 belt →, 4 belt ←, 5 booster, 6 trampoline   (mu: grip, vt: how fast it moves, kick: throws you up)
  const SURF = [{ mu: 1, vt: 0, kick: 0 }, { mu: .1, vt: 0, kick: 0 }, { mu: .75, vt: 0, kick: 0 }, { mu: 1, vt: 7, kick: 0 }, { mu: 1, vt: -7, kick: 0 }, { mu: 1.2, vt: 0, kick: 0 }, { mu: 1, vt: 0, kick: 14 }];

  class World {
    constructor(g = 16, grip = 1) { Object.assign(this, { g, grip, n: 0, ax: 0, bs: [], js: [], cs: [], old: new Map(), gy: [], gs: [], pk: [], loops: [], waters: [], fans: [] }); }
    // A copy to try things out in (the robot driver plans ahead with these)
    clone() {
      const w = Object.assign(Object.create(World.prototype), this);
      w.bs = this.bs.map(b => ({ ...b })); w.js = this.js.map(j => ({ ...j })); w.cs = this.cs.map(c => ({ ...c })); return w;
    }
    body(o) {
      const b = { n: 0, x: 0, y: 0, c: 1, s: 0, vx: 0, vy: 0, w: 0, m: 1, i: 1, im: 0, ii: 0, r: 0, ps: null, wp: null, seg: 0, nl: false, nr: false, br: 0, cat: OBJ, mu: 1, e: 0, ld: 0, ad: 0, fx: 0, fy: 0, tq: 0, lp: 0, on: true, gx: null, mv: null,
        ox: 0, oy: 0, oc: 1, os: 0, lx: 0, tc: 0, tk: 0, tnx: 0, tny: 0, cells: null, fl: .6, wet: 0, cr: 0, kind: '', w0: 0, h0: 0, col: 0, hit: 0, ...o };
      if (o.a) { b.c = cos(o.a); b.s = sin(o.a); }
      if (!o.fix) { b.im = 1 / b.m; b.ii = 1 / b.i; }
      if (b.ps) { b.wp = b.ps.map(p => p.slice()); if (!b.br) for (const p of b.ps) for (let i = 0; i < p.length; i += 2) b.br = Math.max(b.br, Math.sqrt(p[i] * p[i] + p[i + 1] * p[i + 1])); }
      else b.br = b.r || b.seg;
      b.ox = b.lx = b.x; b.oy = b.y; b.oc = b.c; b.os = b.s; b.n = this.bs.length; this.bs.push(b); return b;
    }
    joint(o) { const j = { k: 0, a: 0, b: -1, ax: 0, ay: 0, bx: 0, by: 0, jx: 0, jy: 0, ux: 0, uy: 1, ks: 0, cs: 0, lo: 0, hi: 0, rest: 0, js: 0, jp: 0, jl: 0, jm: 0, tgt: 0, mt: 0, T: 0, top: 0, r: 0, tr: 0, on: true, ...o }; this.js.push(j); return j; }

    // things that move by the clock: platforms, swinging balls, spinning bars
    where(b, t) {
      const m = b.mv;
      if (m.k === 'm') { const u = .5 - .5 * cos(TAU * (t / m.t + m.p)); return [m.x + m.dx * u, m.y + m.dy * u, 0]; }
      if (m.k === 'p') { const a = 1.05 * sin(TAU * (t / m.t + m.p)); return [m.x + m.l * sin(a), m.y + m.l * cos(a), 0]; }
      return [m.x, m.y, TAU * (t / m.t + m.p)];
    }
    move(b, t) {
      const p = this.where(b, t), q = this.where(b, t + DT); b.x = p[0]; b.y = p[1]; b.vx = (q[0] - p[0]) * 120; b.vy = (q[1] - p[1]) * 120;
      if (b.mv.k === 's') { b.c = cos(p[2]); b.s = sin(p[2]); b.w = (q[2] - p[2]) * 120; }
    }

    // ---- who touches whom ----
    add(a, b, x, y, nx, ny, s, id, mu, k) {   // a touches b (or the ground) at x,y; the push on a goes along nx,ny; s: how far apart (below 0: they overlap)
      const rax = x - a.x, ray = y - a.y; let vx = a.vx - a.w * ray, vy = a.vy + a.w * rax;
      if (b) { vx -= b.vx - b.w * (y - b.y); vy -= b.vy + b.w * (x - b.x); }
      const rv = vx * nx + vy * ny; if (s > .015 && s > -rv * DT * 1.1) return;   // too far away to touch before the next step
      const S = SURF[k], o = this.old.get(id);
      this.cs.push({ a: a.n, b: b ? b.n : -1, x, y, nx, ny, s, id, mu: mu * S.mu, k, vt: S.vt, kick: S.kick, e: b ? Math.max(a.e, b.e) : a.e, rv, jn: o ? o.jn : 0, jt: o ? o.jt : 0, tot: 0, rax, ray, rbx: b ? x - b.x : 0, rby: b ? y - b.y : 0, nm: 0, tm: 0 });
    }
    circleGround(a) {
      const { gy, gs } = this, r = a.r, cx = a.x, cy = a.y, i0 = Math.max(2, Math.floor((cx - r - .1) / Q)), i1 = Math.min(gy.length - 4, Math.floor((cx + r + .1) / Q)), L = [];
      const corner = (x, y, k) => { const dx = cx - x, dy = cy - y, d = Math.sqrt(dx * dx + dy * dy); if (d > 1e-6 && d < r + 1) L.push({ s: d - r, nx: dx / d, ny: dy / d, x, y, k }); };
      for (let i = i0; i <= i1; i++) {
        const y0 = gy[i], y1 = gy[i + 1], x0 = i * Q; if (y0 >= NONE || y1 >= NONE) continue;
        const ey = y1 - y0, l = Math.sqrt(Q * Q + ey * ey), dx = cx - x0, dy = cy - y0, t = (dx * Q + dy * ey) / (l * l);
        if (t >= 0 && t <= 1) { const nx = ey / l, ny = -Q / l, d = dx * nx + dy * ny; if (d > -1.2 && d < r + 1) L.push({ s: d - r, nx, ny, x: cx - nx * d, y: cy - ny * d, k: gs[i] }); }
        else if (t > 1) {   // past the end of this piece: its corner, or the wall of a hole
          const y2 = gy[i + 2], ax = dx - Q, ay = cy - y1;
          if (y2 < NONE) { if (ax * Q + ay * (y2 - y1) < 0) corner(x0 + Q, y1, gs[i]); }
          else if (ay < 0) corner(x0 + Q, y1, gs[i]); else if (ax > 0) L.push({ s: ax - r, nx: 1, ny: 0, x: x0 + Q, y: cy, k: 0 });
        } else if (gy[i - 1] >= NONE) { if (dy < 0) corner(x0, y0, gs[i]); else if (dx < 0) L.push({ s: -dx - r, nx: -1, ny: 0, x: x0, y: cy, k: 0 }); }
      }
      if (!L.length) return;
      let p = L[0], q = null; for (const c of L) if (c.s < p.s) p = c;
      for (const c of L) if (c !== p && c.nx * p.nx + c.ny * p.ny < .97 && (!q || c.s < q.s)) q = c;
      const id = -a.n * 100000, mu = a.mu * this.grip; this.add(a, null, p.x, p.y, p.nx, p.ny, p.s, id - 1, mu, p.k); if (q) this.add(a, null, q.x, q.y, q.nx, q.ny, q.s, id - 2, mu, q.k);
    }
    polyGround(a) {
      const { gy, gs, pk } = this, N = gy.length - 5, id = -a.n * 100000 - 10, mu = a.mu * this.grip;
      for (let p = 0; p < a.wp.length; p++) {
        const V = a.wp[p], n = V.length; let lo = 1e9, hi = -1e9, low = -1e9;
        for (let v = 0; v < n; v += 2) {
          const x = V[v], y = V[v + 1], i = Math.floor(x / Q); if (x < lo) lo = x; if (x > hi) hi = x; if (y > low) low = y; if (i < 4 || i > N) continue;
          const y0 = gy[i], y1 = gy[i + 1], key = id - p * 16 - v / 2;
          if (y0 < NONE && y1 < NONE) {
            if (y < Math.min(y0, y1) - .6) continue;
            const ey = y1 - y0, l = Math.sqrt(Q * Q + ey * ey), nx = ey / l, ny = -Q / l, d = (x - i * Q) * nx + (y - y0) * ny; if (d < -1.2) continue;
            let s = d, mx = nx, my = ny;
            if (d < -.06) for (let k = 1; k < 4; k++) {   // inside the ground next to a hole: the wall may be the shorter way out
              if (gy[i + 1 + k] >= NONE && x - (i + k) * Q > s) { s = x - (i + k) * Q; mx = 1; my = 0; }
              if (gy[i - k] >= NONE && (i - k + 1) * Q - x > s) { s = (i - k + 1) * Q - x; mx = -1; my = 0; }
            }
            this.add(a, null, x, y, mx, my, s, key, mu, my < -.3 ? gs[i] : 0);
          } else if (y0 < NONE) { if (y > y0) this.add(a, null, x, y, 1, 0, x - i * Q, key, mu, 0); } else if (y1 < NONE && y > y1) this.add(a, null, x, y, -1, 0, (i + 1) * Q - x, key, mu, 0);
        }
        for (let i = Math.max(4, Math.ceil(lo / Q)), e = Math.min(N, Math.floor(hi / Q)); i <= e; i++) if (pk[i] && gy[i] < low + .05) {   // tips of the ground that poke into the shape between its corners
          const gx = i * Q, y = gy[i]; let s = -1e9, fx = 0, fy = 0;
          for (let v = 0, w = n - 2; v < n; w = v, v += 2) { const ex = V[v] - V[w], ey = V[v + 1] - V[w + 1], l = Math.sqrt(ex * ex + ey * ey), nx = ey / l, ny = -ex / l, d = (gx - V[w]) * nx + (y - V[w + 1]) * ny; if (d > s) { s = d; fx = nx; fy = ny; } }
          if (s < .3 && (fy > .15 || pk[i] === 2)) this.add(a, null, gx, y, -fx, -fy, s, id - 5000 - p * 4000 - i % 4000, mu, gs[i]);
        }
      }
    }
    // A loop is a ring you only touch from the inside: first its right half is solid, and after you went over the top its left half (so you can drive in and out)
    rings(a) {
      for (let k = 0; k < this.loops.length; k++) {
        const L = this.loops[k], dx = a.x - L.x, dy = a.y - L.y, bit = 1 << (k % 30); if (dx > L.r + 6 || dx < -L.r - 6) { if (dx > 0 ? dx < L.r + 12 : dx > -L.r - 12) a.lp = dx > 0 ? a.lp | bit : a.lp & ~bit; continue; }
        const was = a.lx - L.x; if (dx < -L.r) a.lp &= ~bit; else if (dx > L.r) a.lp |= bit; else if (dy < 0) { if (was > 0 && dx <= 0) a.lp |= bit; else if (was < 0 && dx >= 0) a.lp &= ~bit; }
        const left = (a.lp & bit) !== 0, id = -a.n * 100000 - 40000 - (k % 30) * 200, mu = a.mu * 1.1;
        if (a.r) { const d = Math.sqrt(dx * dx + dy * dy); if ((left ? dx < 0 : dx > 0) && d < L.r + .9 && d + a.r > L.r - .5) this.add(a, null, L.x + dx / d * L.r, L.y + dy / d * L.r, -dx / d, -dy / d, L.r - d - a.r, id, mu, 0); }
        else if (a.wp) for (let p = 0; p < a.wp.length; p++) { const V = a.wp[p]; for (let v = 0; v < V.length; v += 2) { const x = V[v] - L.x, y = V[v + 1] - L.y, d = Math.sqrt(x * x + y * y); if ((left ? x < 0 : x > 0) && d < L.r + .9 && d > L.r - .5) this.add(a, null, V[v], V[v + 1], -x / d, -y / d, L.r - d, id - 1 - p * 16 - v / 2, mu, 0); } }
      }
      a.lx = a.x;
    }
    circleCircle(a, b, id) { const dx = a.x - b.x, dy = a.y - b.y, d = Math.sqrt(dx * dx + dy * dy); if (d > 1e-6) this.add(a, b, b.x + dx / d * b.r, b.y + dy / d * b.r, dx / d, dy / d, d - a.r - b.r, id, a.mu * b.mu, 0); }
    circlePoly(a, b, id) {
      const cx = a.x, cy = a.y, r = a.r;
      for (let p = 0; p < b.wp.length; p++) {
        const V = b.wp[p], n = V.length; let s = -1e9, f = 0, fx = 0, fy = 0;
        for (let v = 0; v < n; v += 2) { const w = (v + 2) % n, ex = V[w] - V[v], ey = V[w + 1] - V[v + 1], l = Math.sqrt(ex * ex + ey * ey), nx = ey / l, ny = -ex / l, d = (cx - V[v]) * nx + (cy - V[v + 1]) * ny; if (d > s) { s = d; f = v; fx = nx; fy = ny; } }
        if (s > r + .5) continue;
        const g = (f + 2) % n, x1 = V[f], y1 = V[f + 1], x2 = V[g], y2 = V[g + 1], u1 = (cx - x1) * (x2 - x1) + (cy - y1) * (y2 - y1), u2 = (cx - x2) * (x1 - x2) + (cy - y2) * (y1 - y2), mu = a.mu * b.mu;
        if (s > 1e-6 && (u1 < 0 || u2 < 0)) { const x = u1 < 0 ? x1 : x2, y = u1 < 0 ? y1 : y2, dx = cx - x, dy = cy - y, d = Math.sqrt(dx * dx + dy * dy); this.add(a, b, x, y, dx / d, dy / d, d - r, id + p, mu, b.col); }
        else this.add(a, b, cx - fx * s, cy - fy * s, fx, fy, s - r, id + p, mu, b.col);
      }
    }
    circlePlank(a, b, id) {   // a plank is only its top side: no edges to get caught on
      const dx = a.x - b.x, dy = a.y - b.y, lx = dx * b.c + dy * b.s, d = dx * b.s - dy * b.c, h = b.seg; if (d < -.35) return;
      if (lx >= -h && lx <= h) this.add(a, b, a.x - b.s * d, a.y + b.c * d, b.s, -b.c, d - a.r, id, a.mu * b.mu, 0);
      else if (!(lx > 0 ? b.nr : b.nl)) { const e = lx > 0 ? h : -h, ex = b.x + b.c * e, ey = b.y + b.s * e, qx = a.x - ex, qy = a.y - ey, l = Math.sqrt(qx * qx + qy * qy); if (l > 1e-6 && l < a.r + .3) this.add(a, b, ex, ey, qx / l, qy / l, l - a.r, id, a.mu * b.mu, 0); }
    }
    polyPlank(a, b, id) { for (let p = 0; p < a.wp.length; p++) { const V = a.wp[p]; for (let v = 0; v < V.length; v += 2) { const dx = V[v] - b.x, dy = V[v + 1] - b.y, lx = dx * b.c + dy * b.s, d = dx * b.s - dy * b.c; if (lx >= -b.seg && lx <= b.seg && d > -.35 && d < .4) this.add(a, b, V[v], V[v + 1], b.s, -b.c, d, id + p * 8 + v / 2, a.mu * b.mu, 0); } } }
    static best(P, O) {   // the side of P that O is farthest away from: [distance, side, nx, ny]
      let bs = -1e9, bi = 0, bx = 0, by = 0; const n = P.length, m = O.length;
      for (let v = 0; v < n; v += 2) { const w = (v + 2) % n, ex = P[w] - P[v], ey = P[w + 1] - P[v + 1], l = Math.sqrt(ex * ex + ey * ey), nx = ey / l, ny = -ex / l; let lo = 1e9; for (let u = 0; u < m; u += 2) { const d = (O[u] - P[v]) * nx + (O[u + 1] - P[v + 1]) * ny; if (d < lo) lo = d; } if (lo > bs) { bs = lo; bi = v; bx = nx; by = ny; } }
      return [bs, bi, bx, by];
    }
    polyPoly(a, b, id) {
      const mu = a.mu * b.mu;
      for (let p = 0; p < a.wp.length; p++) for (let q = 0; q < b.wp.length; q++) {
        const A = a.wp[p], C = b.wp[q], sa = World.best(A, C); if (sa[0] > .4) continue; const sb = World.best(C, A); if (sb[0] > .4) continue;
        const flip = sb[0] <= sa[0] + .004, P = flip ? A : C, O = flip ? C : A, [, f, nx, ny] = flip ? sa : sb, n = P.length, m = O.length;   // P: the one whose flat side is touched, O: the other one, its corners touch
        let k = 0, lo = 1e9; for (let u = 0; u < m; u += 2) { const w = (u + 2) % m, ex = O[w] - O[u], ey = O[w + 1] - O[u + 1], l = Math.sqrt(ex * ex + ey * ey), d = (ey * nx - ex * ny) / l; if (d < lo) { lo = d; k = u; } }
        const g = (f + 2) % n, x1 = P[f], y1 = P[f + 1], tx = -ny, ty = nx, len = (P[g] - x1) * tx + (P[g + 1] - y1) * ty, k2 = (k + 2) % m;   // cut the touching side of O to the length of the side of P
        let ax = O[k], ay = O[k + 1], bx = O[k2], by = O[k2 + 1], ta = (ax - x1) * tx + (ay - y1) * ty, tb = (bx - x1) * tx + (by - y1) * ty; const dt = tb - ta; if (dt * dt < 1e-12) continue;
        const cut = t => [ax + (bx - ax) * t, ay + (by - ay) * t], e0 = dt > 0 ? 0 : len, e1 = dt > 0 ? len : 0, u0 = Math.max(0, (e0 - ta) / dt), u1 = Math.min(1, (e1 - ta) / dt); if (u0 > u1) continue;
        const s = flip ? -1 : 1, base = id + (p * 8 + q) * 4 + (flip ? 2 : 0); for (let e = 0; e < 2; e++) { const [x, y] = cut(e ? u1 : u0), d = (x - x1) * nx + (y - y1) * ny; if (d < .3) this.add(a, b, x, y, nx * s, ny * s, d, base + e, mu, 0); }
      }
    }
    collide() {
      const act = []; this.old = new Map(); for (const c of this.cs) this.old.set(c.id, c); this.cs = [];
      for (const b of this.bs) if (b.on) {
        act.push(b); b.tc = 0;
        if (b.wp) for (let p = 0; p < b.ps.length; p++) { const L = b.ps[p], V = b.wp[p]; for (let v = 0; v < L.length; v += 2) { V[v] = b.x + b.c * L[v] - b.s * L[v + 1]; V[v + 1] = b.y + b.s * L[v] + b.c * L[v + 1]; } }
      }
      for (let i = 0; i < act.length; i++) {
        const a = act[i]; if (a.im) { if (a.r) this.circleGround(a); else if (a.wp) this.polyGround(a); if (this.loops.length) this.rings(a); }
        for (let j = i + 1; j < act.length; j++) {
          const b = act[j]; if (!a.im && !b.im || a.cat === b.cat && (a.cat === VEH || a.cat === PLANK)) continue;
          const dx = a.x - b.x, dy = a.y - b.y, d = a.br + b.br + .4; if (dx > d || dx < -d || dy > d || dy < -d || dx * dx + dy * dy > d * d) continue;
          const id = (a.n * 4096 + b.n) * 256, idb = (b.n * 4096 + a.n) * 256;
          if (a.r) { if (b.r) this.circleCircle(a, b, id); else if (b.wp) this.circlePoly(a, b, id); else this.circlePlank(a, b, id); }
          else if (a.wp) { if (b.r) this.circlePoly(b, a, idb); else if (b.wp) this.polyPoly(a, b, id); else this.polyPlank(a, b, id); }
          else if (b.r) this.circlePlank(b, a, idb); else if (b.wp) this.polyPlank(b, a, idb);
        }
      }
    }

    // ---- pushes ----
    contacts(bias) {
      const bs = this.bs, cs = this.cs;
      for (let i = 0; i < cs.length; i++) {
        const c = cs[i], A = bs[c.a], B = c.b < 0 ? STILL : bs[c.b], { nx, ny, rax, ray, rbx, rby } = c;
        let vx = A.vx - A.w * ray - B.vx + B.w * rby, vy = A.vy + A.w * rax - B.vy - B.w * rbx, ba = 0, ms = 1, is = 0;
        if (c.s > 0) ba = c.s * IH; else if (bias) { ba = Math.max(CB * c.s, -PUSH); ms = CM; is = CI; }
        let j = Math.max(c.jn - c.nm * ms * (vx * nx + vy * ny + ba) - is * c.jn, 0), d = j - c.jn; c.jn = j; let px = d * nx, py = d * ny;
        A.vx += px * A.im; A.vy += py * A.im; A.w += (rax * py - ray * px) * A.ii; B.vx -= px * B.im; B.vy -= py * B.im; B.w -= (rbx * py - rby * px) * B.ii;
        vx = A.vx - A.w * ray - B.vx + B.w * rby; vy = A.vy + A.w * rax - B.vy - B.w * rbx;
        const m = c.mu * c.jn; j = c.jt - c.tm * (nx * vy - ny * vx - c.vt); j = j > m ? m : j < -m ? -m : j; d = j - c.jt; c.jt = j; px = -ny * d; py = nx * d;
        A.vx += px * A.im; A.vy += py * A.im; A.w += (rax * py - ray * px) * A.ii; B.vx -= px * B.im; B.vy -= py * B.im; B.w -= (rbx * py - rby * px) * B.ii;
      }
    }
    joints(bias, warm) {
      const bs = this.bs, js = this.js;
      for (let i = 0; i < js.length; i++) {
        const j = js[i]; if (!j.on) continue; const A = bs[j.a]; if (!A.on) continue; const B = j.b < 0 ? STILL : bs[j.b], rax = A.c * j.ax - A.s * j.ay, ray = A.s * j.ax + A.c * j.ay;
        if (!j.k) {   // two bodies pinned together at a point
          const rbx = B.c * j.bx - B.s * j.by, rby = B.s * j.bx + B.c * j.by; let ix, iy;
          if (warm) { ix = j.jx; iy = j.jy; }
          else {
            const k11 = A.im + B.im + ray * ray * A.ii + rby * rby * B.ii, k12 = -rax * ray * A.ii - rbx * rby * B.ii, k22 = A.im + B.im + rax * rax * A.ii + rbx * rbx * B.ii, det = 1 / (k11 * k22 - k12 * k12);
            let cx = B.vx - B.w * rby - A.vx + A.w * ray, cy = B.vy + B.w * rbx - A.vy - A.w * rax, ms = 1, is = 0; if (bias) { cx += JB * (B.x + rbx - A.x - rax); cy += JB * (B.y + rby - A.y - ray); ms = JM; is = JI; }
            ix = -ms * det * (k22 * cx - k12 * cy) - is * j.jx; iy = -ms * det * (k11 * cy - k12 * cx) - is * j.jy; j.jx += ix; j.jy += iy;
          }
          A.vx -= ix * A.im; A.vy -= iy * A.im; A.w -= (rax * iy - ray * ix) * A.ii; B.vx += ix * B.im; B.vy += iy * B.im; B.w += (rbx * iy - rby * ix) * B.ii; continue;
        }
        // a wheel on its spring: free to slide along the spring, stiff to the sides, turned by the engine
        const dx = B.x - A.x, dy = B.y - A.y, ux = A.c * j.ux - A.s * j.uy, uy = A.s * j.ux + A.c * j.uy, px = -uy, py = ux, tr = (dx - rax) * ux + (dy - ray) * uy, a1 = dx * uy - dy * ux, s1 = dx * py - dy * px, im = A.im + B.im;
        const push = (l, ax, ay, q) => { A.vx -= l * ax * A.im; A.vy -= l * ay * A.im; A.w -= l * q * A.ii; B.vx += l * ax * B.im; B.vy += l * ay * B.im; };
        if (warm) { push(j.js + j.jl, ux, uy, a1); push(j.jp, px, py, s1); A.w -= j.jm * A.ii; B.w += j.jm * B.ii; continue; }
        const mm = H * j.mt; let m = j.jm - (B.w - A.w - j.tgt) / (A.ii + B.ii); m = m > mm ? mm : m < -mm ? -mm : m; const dm = m - j.jm; j.jm = m; A.w -= dm * A.ii; B.w += dm * B.ii;
        const k = im + A.ii * a1 * a1, vel = () => ux * (B.vx - A.vx) + uy * (B.vy - A.vy) - A.w * a1, gm = 1 / (H * (j.cs + H * j.ks)), l = -(vel() + (tr - j.rest) * H * j.ks * gm + gm * j.js) / (k + gm); j.js += l; push(l, ux, uy, a1);
        if (tr < j.lo + .02 || tr > j.hi - .02 || j.jl) {   // the ends of the spring
          const up = tr < (j.lo + j.hi) / 2, C = up ? tr - j.lo : j.hi - tr, g = up ? 1 : -1; let ba = 0, ms = 1, is = 0; if (C > 0) ba = C * IH; else if (bias) { ba = Math.max(JB * C, -6); ms = JM; is = JI; }
          const o = j.jl * g, q = Math.max(o - ms * (vel() * g + ba) / k - is * o, 0), d = (q - o) * g; j.jl = q * g; push(d, ux, uy, a1);
        }
        const C = (dx - rax) * px + (dy - ray) * py, kp = im + A.ii * s1 * s1, vp = px * (B.vx - A.vx) + py * (B.vy - A.vy) - A.w * s1, p = bias ? -JM * (vp + JB * C) / kp - JI * j.jp : -vp / kp; j.jp += p; push(p, px, py, s1); j.tr = tr;
      }
    }
    step() {
      const { bs, g } = this, t = this.n * DT;
      for (const b of bs) { if (b.gx !== null) b.on = Math.abs(b.gx - this.ax) < 44; if (b.mv && b.on) this.move(b, t); }
      this.collide(); this.media();
      for (const b of bs) { b.ox = b.x; b.oy = b.y; b.oc = b.c; b.os = b.s; }
      const cs = this.cs;
      for (const c of cs) {
        const A = bs[c.a], B = c.b < 0 ? STILL : bs[c.b], a = c.rax * c.ny - c.ray * c.nx, b = c.rbx * c.ny - c.rby * c.nx, p = c.rax * c.nx + c.ray * c.ny, q = c.rbx * c.nx + c.rby * c.ny;
        c.nm = 1 / (A.im + B.im + A.ii * a * a + B.ii * b * b); c.tm = 1 / (A.im + B.im + A.ii * p * p + B.ii * q * q);
      }
      for (let k = 0; k < SUB; k++) {
        for (const b of bs) if (b.on && b.im) { const l = 1 / (1 + H * b.ld); b.vx = (b.vx + H * b.fx * b.im) * l; b.vy = (b.vy + H * (g + b.fy * b.im)) * l; b.w = (b.w + H * b.tq * b.ii) / (1 + H * b.ad); }
        this.joints(false, true);
        for (const c of cs) { const A = bs[c.a], B = c.b < 0 ? STILL : bs[c.b], px = c.jn * c.nx - c.jt * c.ny, py = c.jn * c.ny + c.jt * c.nx; A.vx += px * A.im; A.vy += py * A.im; A.w += (c.rax * py - c.ray * px) * A.ii; B.vx -= px * B.im; B.vy -= py * B.im; B.w -= (c.rbx * py - c.rby * px) * B.ii; }
        this.joints(true); this.contacts(true);
        for (const b of bs) if (b.on) { b.x += H * b.vx; b.y += H * b.vy; if (b.w) { const w = H * b.w, c = b.c - w * b.s, s = b.s + w * b.c, l = 1 / Math.sqrt(c * c + s * s); b.c = c * l; b.s = s * l; } }
        for (const c of cs) { const A = bs[c.a], B = c.b < 0 ? STILL : bs[c.b]; c.s += H * ((A.vx - A.w * c.ray - B.vx + B.w * c.rby) * c.nx + (A.vy + A.w * c.rax - B.vy - B.w * c.rbx) * c.ny); }
        this.joints(false); this.contacts(false); for (const c of cs) c.tot += c.jn;
      }
      for (const c of cs) if (c.tot > 0) {
        const A = bs[c.a], B = c.b < 0 ? null : bs[c.b]; A.tc++; A.tk = c.k; A.tnx = c.nx; A.tny = c.ny; if (B) { B.tc++; B.tnx = -c.nx; B.tny = -c.ny; if (B.cr === -1 && A.cat !== OBJ) B.cr = 26; if (A.cr === -1 && B.cat !== OBJ) A.cr = 26; }
        const kick = A.cat === VEH ? 0 : c.kick; if (kick || c.e && c.rv < -1) {   // bounce (a whole car on a trampoline: see run.js)
          const D = B || STILL, v = (A.vx - A.w * c.ray - D.vx + D.w * c.rby) * c.nx + (A.vy + A.w * c.rax - D.vy - D.w * c.rbx) * c.ny, d = c.nm * (Math.max(-c.e * c.rv, kick) - v);
          if (d > 0) { const px = d * c.nx, py = d * c.ny; A.vx += px * A.im; A.vy += py * A.im; A.w += (c.rax * py - c.ray * px) * A.ii; if (B) { B.vx -= px * B.im; B.vy -= py * B.im; B.w -= (c.rbx * py - c.rby * px) * B.ii; } }
        }
      }
      for (const b of bs) { b.fx = b.fy = b.tq = 0; if (b.cr > 0 && --b.cr === 0) { b.im = 1 / b.m; b.ii = 1 / b.i; b.cat = BIT; } }   // (a crumbling block lets go)
      this.n++;
    }
    // Water carries and slows things down, a fan blows them up
    media() {
      for (const W of this.waters) if (Math.abs((W.x0 + W.x1) / 2 - this.ax) < 60 + W.x1 - W.x0) for (const b of this.bs) {
        if (!b.on || !b.im || b.x < W.x0 - 2 || b.x > W.x1 + 2 || b.y + b.br < W.y) { if (b.wet && b.on && b.x > W.x0 - 2 && b.x < W.x1 + 2) b.wet = 0; continue; }
        let wet = 0; const one = (x, y, r, fl, m) => {
          if (x < W.x0 || x > W.x1) return; const u = (y + r - W.y) / (2 * r), f = u < 0 ? 0 : u > 1 ? 1 : u; if (!f) return; wet += f;
          const rx = x - b.x, ry = y - b.y, vx = b.vx - b.w * ry, vy = b.vy + b.w * rx, k = f * m, fx = -vx * k * 1.1, fy = -vy * k * 2.6 - f * fl * this.g; b.fx += fx; b.fy += fy; b.tq += rx * fy - ry * fx;
        };
        if (b.cells) for (const c of b.cells) one(b.x + b.c * c.x - b.s * c.y, b.y + b.s * c.x + b.c * c.y, .25, c.fl, c.m); else one(b.x, b.y, b.r || b.br * .7, b.fl * b.m, b.m);
        b.wet = wet;
      }
      for (const F of this.fans) for (const b of this.bs) if (b.on && b.im && b.x > F.x0 && b.x < F.x1 && b.y > F.y0 && b.y < F.y1) b.fy -= b.m * F.f * (1 - .7 * (F.y1 - b.y) / (F.y1 - F.y0)) + b.vy * b.m * .5;
    }
    near(x) { const i = Math.max(0, Math.min(this.gy.length - 2, Math.floor(x / Q))), a = this.gy[i], b = this.gy[i + 1]; return a >= NONE || b >= NONE ? NONE : a + (b - a) * (x / Q - i); }   // how high the ground is
  }
  Object.assign(R, { World, DT, Q, NONE, VEH, OBJ, PLANK, BIT, sin, cos, atan2, SURF, rnd: s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; } });
})(globalThis.RR);
