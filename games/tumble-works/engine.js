'use strict';
/* Tumble Works, the engine: things fall, roll, stack, swing and push each other.
   The same machine does exactly the same on every device. So: fixed steps, no random, and only + - * / and
   Math.sqrt (they give the same bits everywhere; Math.sin doesn't, so sine and cosine are home-made). y points down. */
(function (root) {
  const DT = 1 / 60, SUB = 4, H = DT / SUB, IH = 1 / H, PI = 3.141592653589793, HALF = PI / 2;
  const SLOP = 0.2, NEAR = 0.8, PUSH = 160, FAST = 2200, SPINMAX = 60, QUIET = 16;

  // how soft a rule is held: [push back speed, share of the mass, forget a bit]
  function soft(hz, damp) { const o = 2 * PI * hz, a = 2 * damp + H * o, b = H * o * a, c = 1 / (1 + b); return [o / a, b * c, c]; }
  const C1 = soft(60, 10), C2 = soft(90, 10), J1 = soft(60, 5);

  // sets cosine and sine for the angle b.a (a short power series after folding the angle)
  function turn(b) {
    const k = Math.floor(b.a / HALF + 0.5), r = b.a - k * HALF, q = r * r;
    const s = r * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72 * (1 - q / 110))))), c = 1 - q / 2 * (1 - q / 12 * (1 - q / 30 * (1 - q / 56 * (1 - q / 90 * (1 - q / 132)))));
    switch (((k % 4) + 4) % 4) { case 0: b.c = c; b.s = s; break; case 1: b.c = -s; b.s = c; break; case 2: b.c = -c; b.s = -s; break; default: b.c = s; b.s = -c; }
  }
  const T = { a: 0, c: 1, s: 0 };
  const rad = d => d * PI / 180;
  const cs = d => { T.a = rad(d); turn(T); return [T.c, T.s]; };

  let nextShape = 1;
  class Shape { // a circle (n = 0) or a shape with straight edges, corners clockwise
    constructor(b, o) {
      this.b = b; this.id = 0; this.r = o.r || 0; this.x = o.x || 0; this.y = o.y || 0; this.n = 0;
      this.f = o.f === undefined ? 0.5 : o.f; this.e = o.e || 0; this.d = o.d === undefined ? 1 : o.d; this.belt = o.belt || 0; this.mat = o.mat || 'wood'; this.off = false;
      this.cx = 0; this.cy = 0; this.x0 = 0; this.y0 = 0; this.x1 = 0; this.y1 = 0;
      let p = o.p; if (o.w) { const [c, s] = cs(o.a || 0), w = o.w / 2, h = o.h / 2, q = Math.min(o.cut || 0, w, h); p = [];
        for (const [x, y] of q ? [[-w + q, -h], [w - q, -h], [w, -h + q], [w, h - q], [w - q, h], [-w + q, h], [-w, h - q], [-w, -h + q]] : [[-w, -h], [w, -h], [w, h], [-w, h]]) p.push(this.x + x * c - y * s, this.y + x * s + y * c); }
      if (p) { const n = this.n = p.length / 2, F = () => new Float64Array(n); this.lx = F(); this.ly = F(); this.nx = F(); this.ny = F(); this.wx = F(); this.wy = F(); this.ux = F(); this.uy = F();
        for (let i = 0; i < n; i++) { this.lx[i] = p[2 * i]; this.ly[i] = p[2 * i + 1]; }
        for (let i = 0; i < n; i++) { const j = (i + 1) % n, ex = this.lx[j] - this.lx[i], ey = this.ly[j] - this.ly[i], l = Math.sqrt(ex * ex + ey * ey); this.nx[i] = ey / l; this.ny[i] = -ex / l; } }
    }
    fit() { // the outline where the body is now, and the box around it
      const b = this.b, c = b.c, s = b.s, X = b.x, Y = b.y;
      if (!this.n) { const x = this.cx = X + c * this.x - s * this.y, y = this.cy = Y + s * this.x + c * this.y, r = this.r; this.x0 = x - r; this.x1 = x + r; this.y0 = y - r; this.y1 = y + r; }
      else { let a = 1e9, d = 1e9, e = -1e9, f = -1e9;
        for (let i = 0; i < this.n; i++) { const lx = this.lx[i], ly = this.ly[i], x = X + c * lx - s * ly, y = Y + s * lx + c * ly; this.wx[i] = x; this.wy[i] = y; if (x < a) a = x; if (x > e) e = x; if (y < d) d = y; if (y > f) f = y;
          this.ux[i] = c * this.nx[i] - s * this.ny[i]; this.uy[i] = s * this.nx[i] + c * this.ny[i]; }
        this.x0 = a; this.x1 = e; this.y0 = d; this.y1 = f; this.cx = (a + e) / 2; this.cy = (d + f) / 2; }
      const vx = b.vx * DT, vy = b.vy * DT; if (vx < 0) this.x0 += vx; else this.x1 += vx; if (vy < 0) this.y0 += vy; else this.y1 += vy;
      this.x0 -= NEAR; this.y0 -= NEAR; this.x1 += NEAR; this.y1 += NEAR;
    }
  }

  class Body { // kind 0 stands still, 1 moves as it's told, 2 moves by itself
    constructor(x, y, a, kind) {
      this.id = 0; this.i = 0; this.kind = kind; this.x = x; this.y = y; this.a = a; this.c = 1; this.s = 0; this.vx = 0; this.vy = 0; this.w = 0;
      this.m = 0; this.im = 0; this.ii = 0; this.fx = 0; this.fy = 0; this.t = 0; this.dx = 0; this.dy = 0; this.da = 0; this.qx = x; this.qy = y; this.qa = a;
      this.g = 1; this.drag = 0; this.spin = 0; this.grp = 0; this.reach = 0; this.ox = 0; this.oy = 0; this.shapes = []; this.awake = true; this.idle = 0; this.stay = false; this.nj = 0; this.dead = false; this.tag = null; this.up = 0; turn(this);
    }
    wake() { if (!this.awake) { this.awake = true; } this.idle = 0; }
    pt(lx, ly) { lx += this.ox; ly += this.oy; return [this.x + this.c * lx - this.s * ly, this.y + this.s * lx + this.c * ly]; } // a point on the body, seen from its own middle
    push(fx, fy) { this.fx += fx; this.fy += fy; this.wake(); }
    get speed() { return Math.sqrt(this.vx * this.vx + this.vy * this.vy); }
  }

  const point = () => ({ id: -1, ax: 0, ay: 0, bx: 0, by: 0, sep: 0, jn: 0, jt: 0, mn: 0, mt: 0, v0: 0, top: 0, x: 0, y: 0 });
  class Contact { constructor(a, b, key) { this.a = a; this.b = b; this.key = key; this.n = 0; this.nx = 0; this.ny = 0; this.p0 = point(); this.p1 = point(); this.f = Math.sqrt(a.f * b.f); this.e = Math.max(a.e, b.e); this.touch = false; this.seen = 0; this.ma = 0; this.mb = 0; this.ia = 0; this.ib = 0; this.s = C1; } }

  // --- who touches whom, and where ---
  let edge = 0; const M = { n: 0, nx: 0, ny: 0, id0: 0, id1: 0, x0: 0, y0: 0, s0: 0, x1: 0, y1: 0, s1: 0 };
  function gap(A, B) {
    let best = -1e9; const n = A.n, m = B.n;
    for (let i = 0; i < n; i++) { const nx = A.ux[i], ny = A.uy[i]; let d = 1e9; for (let j = 0; j < m; j++) { const e = nx * B.wx[j] + ny * B.wy[j]; if (e < d) d = e; } d -= nx * A.wx[i] + ny * A.wy[i]; if (d > best) { best = d; edge = i; } }
    return best;
  }
  function flatFlat(A, B, near) {
    M.n = 0; const sa = gap(A, B), ea = edge; if (sa > near) return; const sb = gap(B, A), eb = edge; if (sb > near) return;
    let R = A, I = B, e = ea, flip = 0; if (sb > sa + 0.05) { R = B; I = A; e = eb; flip = 1; }
    const nx = R.ux[e], ny = R.uy[e], e2 = e + 1 === R.n ? 0 : e + 1, d0 = nx * R.wx[e] + ny * R.wy[e], tx = -ny, ty = nx, lo = tx * R.wx[e] + ty * R.wy[e], hi = tx * R.wx[e2] + ty * R.wy[e2];
    let k = 0, low = 1e9; for (let i = 0; i < I.n; i++) { const d = nx * I.ux[i] + ny * I.uy[i]; if (d < low) { low = d; k = i; } }
    const k2 = k + 1 === I.n ? 0 : k + 1; let px = I.wx[k], py = I.wy[k], qx = I.wx[k2], qy = I.wy[k2], a = tx * px + ty * py, b = tx * qx + ty * qy; // the other edge runs the other way: a >= b
    if (b > hi || a < lo) return; const ox = px, oy = py, l = a - b;
    if (a > hi && l > 1e-9) { const u = (a - hi) / l; px = ox + (qx - ox) * u; py = oy + (qy - oy) * u; } if (b < lo && l > 1e-9) { const u = (a - lo) / l; qx = ox + (qx - ox) * u; qy = oy + (qy - oy) * u; }
    const s0 = nx * px + ny * py - d0, s1 = nx * qx + ny * qy - d0, id = (flip << 10) | (e << 6) | (k << 2);
    M.nx = flip ? -nx : nx; M.ny = flip ? -ny : ny;
    if (s0 <= near) { M.n = 1; M.id0 = id; M.x0 = px - nx * s0 / 2; M.y0 = py - ny * s0 / 2; M.s0 = s0; }
    if (s1 <= near) { if (M.n) { M.n = 2; M.id1 = id | 1; M.x1 = qx - nx * s1 / 2; M.y1 = qy - ny * s1 / 2; M.s1 = s1; } else { M.n = 1; M.id0 = id | 1; M.x0 = qx - nx * s1 / 2; M.y0 = qy - ny * s1 / 2; M.s0 = s1; } }
  }
  function flatRound(A, B, near) { // the normal goes from A (edges) to B (circle)
    M.n = 0; const x = B.cx, y = B.cy, r = B.r; let best = -1e9, i = 0;
    for (let j = 0; j < A.n; j++) { const d = A.ux[j] * (x - A.wx[j]) + A.uy[j] * (y - A.wy[j]); if (d > best) { best = d; i = j; } }
    if (best > r + near) return; const i2 = i + 1 === A.n ? 0 : i + 1, ax = A.wx[i], ay = A.wy[i], bx = A.wx[i2], by = A.wy[i2]; let nx = A.ux[i], ny = A.uy[i], d = best;
    if (best > 1e-6) { const u = (x - ax) * (bx - ax) + (y - ay) * (by - ay), v = (x - bx) * (ax - bx) + (y - by) * (ay - by); if (u <= 0 || v <= 0) { const gx = x - (u <= 0 ? ax : bx), gy = y - (u <= 0 ? ay : by); d = Math.sqrt(gx * gx + gy * gy); if (d > r + near) return; if (d > 1e-6) { nx = gx / d; ny = gy / d; } } }
    const s = d - r; M.n = 1; M.nx = nx; M.ny = ny; M.id0 = 1; M.s0 = s; M.x0 = x - nx * (r + s / 2); M.y0 = y - ny * (r + s / 2);
  }
  function roundRound(A, B, near) {
    M.n = 0; const x = B.cx - A.cx, y = B.cy - A.cy, d2 = x * x + y * y, r = A.r + B.r; if (d2 > (r + near) * (r + near)) return; const d = Math.sqrt(d2), nx = d > 1e-6 ? x / d : 0, ny = d > 1e-6 ? y / d : -1, s = d - r;
    M.n = 1; M.nx = nx; M.ny = ny; M.id0 = 1; M.s0 = s; M.x0 = A.cx + nx * (A.r + s / 2); M.y0 = A.cy + ny * (A.r + s / 2);
  }
  function meet(A, B, near) { if (A.n) { if (B.n) flatFlat(A, B, near); else flatRound(A, B, near); } else if (B.n) { flatRound(B, A, near); M.nx = -M.nx; M.ny = -M.ny; } else roundRound(A, B, near); return M; }

  // --- joints ---
  class Hinge { // holds two bodies together at one point; can turn them (motor) and stop at an angle (lo, hi)
    constructor(a, b, x, y, o) { this.kind = 'hinge'; this.A = a; this.B = b; [this.ax, this.ay] = local(a, x, y); [this.bx, this.by] = local(b, x, y); this.ref = b.a - a.a;
      this.motor = !!o.motor; this.speed = o.speed || 0; this.torque = o.torque || 0; this.lo = o.lo === undefined ? -1e9 : o.lo; this.hi = o.hi === undefined ? 1e9 : o.hi; this.free = !!o.free; this.dead = false;
      this.jx = 0; this.jy = 0; this.jm = 0; this.jl = 0; this.ju = 0; this.km = 0; }
    ready(ma, mb, ia, ib) { this.ma = ma; this.mb = mb; this.ia = ia; this.ib = ib; this.km = ia + ib > 0 ? 1 / (ia + ib) : 0; }
    warm() { const A = this.A, B = this.B, ax = A.c * this.ax - A.s * this.ay, ay = A.s * this.ax + A.c * this.ay, bx = B.c * this.bx - B.s * this.by, by = B.s * this.bx + B.c * this.by, t = this.jm + this.jl - this.ju, x = this.jx, y = this.jy;
      A.vx -= this.ma * x; A.vy -= this.ma * y; A.w -= this.ia * (ax * y - ay * x + t); B.vx += this.mb * x; B.vy += this.mb * y; B.w += this.ib * (bx * y - by * x + t); }
    solve(hold) {
      const A = this.A, B = this.B, ia = this.ia, ib = this.ib, ma = this.ma, mb = this.mb, km = this.km;
      if (this.motor) { const top = this.torque * H; let j = this.jm - km * (B.w - A.w - this.speed); j = j > top ? top : j < -top ? -top : j; const d = j - this.jm; this.jm = j; A.w -= ia * d; B.w += ib * d; }
      if (this.lo > -1e8) { const ang = B.a - A.a - this.ref;
        for (let k = 0; k < 2; k++) { const sg = k ? -1 : 1, room = k ? this.hi - ang : ang - this.lo, was = k ? this.ju : this.jl; let bias = 0, share = 1, less = 0; if (room > 0) bias = room * IH; else if (hold) { bias = J1[0] * room; share = J1[1]; less = J1[2]; }
          let j = was - km * share * (sg * (B.w - A.w) + bias) - less * was; if (j < 0) j = 0; const d = (j - was) * sg; if (k) this.ju = j; else this.jl = j; A.w -= ia * d; B.w += ib * d; } }
      const ax = A.c * this.ax - A.s * this.ay, ay = A.s * this.ax + A.c * this.ay, bx = B.c * this.bx - B.s * this.by, by = B.s * this.bx + B.c * this.by;
      let cx = B.vx - B.w * by - A.vx + A.w * ay, cy = B.vy + B.w * bx - A.vy - A.w * ax, share = 1, less = 0;
      if (hold) { cx += J1[0] * (B.x + bx - A.x - ax); cy += J1[0] * (B.y + by - A.y - ay); share = J1[1]; less = J1[2]; }
      const k11 = ma + mb + ia * ay * ay + ib * by * by, k12 = -ia * ax * ay - ib * bx * by, k22 = ma + mb + ia * ax * ax + ib * bx * bx, det = k11 * k22 - k12 * k12, q = det > 0 ? 1 / det : 0;
      const x = -share * q * (k22 * cx - k12 * cy) - less * this.jx, y = -share * q * (k11 * cy - k12 * cx) - less * this.jy; this.jx += x; this.jy += y;
      A.vx -= ma * x; A.vy -= ma * y; A.w -= ia * (ax * y - ay * x); B.vx += mb * x; B.vy += mb * y; B.w += ib * (bx * y - by * x);
    }
  }
  class Rope { // may hang loose but never gets longer than len; can run over fixed wheels (via); with `band` it pulls back softly like rubber
    constructor(a, b, ax, ay, bx, by, o) { this.kind = 'rope'; this.A = a; this.B = b; [this.ax, this.ay] = local(a, ax, ay); [this.bx, this.by] = local(b, bx, by); this.via = o.via || []; this.free = true; this.dead = false; this.j = 0; this.len = 0; this.tie(); this.len = this.now * (o.slack || 1) + (o.more || 0); this.s = o.band ? soft(o.band, 0.35) : J1; this.band = !!o.band; }
    tie() { const A = this.A, B = this.B, v = this.via, n = v.length; const ax = this.rax = A.c * this.ax - A.s * this.ay, ay = this.ray = A.s * this.ax + A.c * this.ay, bx = this.rbx = B.c * this.bx - B.s * this.by, by = this.rby = B.s * this.bx + B.c * this.by;
      const px = A.x + ax, py = A.y + ay, qx = B.x + bx, qy = B.y + by, one = n ? v[0] : qx, two = n ? v[1] : qy; let x = one - px, y = two - py, l = Math.sqrt(x * x + y * y), len = l; this.ux = l > 1e-6 ? x / l : 0; this.uy = l > 1e-6 ? y / l : -1;
      if (n) { for (let i = 2; i < n; i += 2) { const gx = v[i] - v[i - 2], gy = v[i + 1] - v[i - 1]; len += Math.sqrt(gx * gx + gy * gy); } x = v[n - 2] - qx; y = v[n - 1] - qy; l = Math.sqrt(x * x + y * y); len += l; this.zx = l > 1e-6 ? x / l : 0; this.zy = l > 1e-6 ? y / l : -1; } else { this.zx = -this.ux; this.zy = -this.uy; }
      this.now = len; const ca = ax * this.uy - ay * this.ux, cb = bx * this.zy - by * this.zx, k = this.ma + this.mb + this.ia * ca * ca + this.ib * cb * cb; this.ca = ca; this.cb = cb; this.k = k > 0 ? 1 / k : 0; }
    ready(ma, mb, ia, ib) { this.ma = ma; this.mb = mb; this.ia = ia; this.ib = ib; }
    pull(j) { const A = this.A, B = this.B; A.vx += this.ma * j * this.ux; A.vy += this.ma * j * this.uy; A.w += this.ia * j * this.ca; B.vx += this.mb * j * this.zx; B.vy += this.mb * j * this.zy; B.w += this.ib * j * this.cb; }
    warm() { this.tie(); this.pull(this.j); }
    solve(hold) { if (this.band && !hold) return; if (!hold) this.tie(); const A = this.A, B = this.B, s = this.len - this.now, v = A.vx * this.ux + A.vy * this.uy + A.w * this.ca + B.vx * this.zx + B.vy * this.zy + B.w * this.cb;
      let bias = 0, share = 1, less = 0; if (s > 0) bias = s * IH; else if (hold) { bias = this.s[0] * s; if (!this.band && bias < -400) bias = -400; share = this.s[1]; less = this.s[2]; }
      let j = this.j - this.k * share * (v + bias) - less * this.j; if (j < 0) j = 0; const d = j - this.j; this.j = j; this.pull(d); }
  }
  class Mesh { // two wheels that turn together: teeth (sign 1) or a belt around both (sign -1)
    constructor(a, b, ra, rb, sign) { this.kind = 'mesh'; this.A = a; this.B = b; this.ra = ra; this.rb = rb * sign; this.c0 = a.a * ra + b.a * this.rb; this.j = 0; this.free = true; this.dead = false; }
    ready(ma, mb, ia, ib) { this.ia = ia; this.ib = ib; const k = ia * this.ra * this.ra + ib * this.rb * this.rb; this.k = k > 0 ? 1 / k : 0; }
    pull(j) { this.A.w += this.ia * j * this.ra; this.B.w += this.ib * j * this.rb; }
    warm() { this.pull(this.j); }
    solve(hold) { const A = this.A, B = this.B, v = A.w * this.ra + B.w * this.rb; let bias = 0, share = 1, less = 0; if (hold) { bias = J1[0] * (A.a * this.ra + B.a * this.rb - this.c0); share = J1[1]; less = J1[2]; } const d = -this.k * share * (v + bias) - less * this.j; this.j += d; this.pull(d); }
  }
  function local(b, x, y) { x -= b.x; y -= b.y; return [b.c * x + b.s * y, -b.s * x + b.c * y]; }

  class World {
    constructor(g) { this.G = g === undefined ? 900 : g; this.bodies = []; this.shapes = []; this.joints = []; this.map = new Map(); this.live = []; this.hits = []; this.steps = 0; this.nb = 0; this.apart = new Set(); this.gone = false; }
    // o: {x, y, a (degrees), kind, g, drag, spin, grp, stay, f, e, d, mat}, list: [{w, h, x, y, a, cut} or {r, x, y} or {p: corners}]
    body(o, list) {
      const b = new Body(o.x || 0, o.y || 0, rad(o.a || 0), o.kind === undefined ? 2 : o.kind); b.id = ++this.nb; if (o.g !== undefined) b.g = o.g; b.drag = o.drag || 0; b.spin = o.spin || 0; b.grp = o.grp || 0; b.stay = !!o.stay; b.tag = o.tag || null;
      let m = 0, mx = 0, my = 0, I = 0;
      for (const q of list) { const s = new Shape(b, Object.assign({ f: o.f, e: o.e, d: o.d, mat: o.mat }, q)); s.id = ++this.sid; b.shapes.push(s); const d = s.d * 0.001;
        if (!s.n) { const k = d * PI * s.r * s.r; m += k; mx += k * s.x; my += k * s.y; I += k * (s.r * s.r / 2 + s.x * s.x + s.y * s.y); }
        else for (let i = 1; i + 1 < s.n; i++) { const x0 = s.lx[0], y0 = s.ly[0], ax = s.lx[i], ay = s.ly[i], bx = s.lx[i + 1], by = s.ly[i + 1], k = d * ((ax - x0) * (by - y0) - (ay - y0) * (bx - x0)) / 2; m += k; mx += k * (x0 + ax + bx) / 3; my += k * (y0 + ay + by) / 3; I += k * (x0 * x0 + ax * ax + bx * bx + x0 * ax + x0 * bx + ax * bx + y0 * y0 + ay * ay + by * by + y0 * ay + y0 * by + ay * by) / 6; } }
      b.m = m; if (b.kind === 2) { const cx = mx / m, cy = my / m; b.im = 1 / m; b.ii = o.fix ? 0 : 1 / (I - m * (cx * cx + cy * cy)); b.ox = -cx; b.oy = -cy; b.x += b.c * cx - b.s * cy; b.y += b.s * cx + b.c * cy; b.qx = b.x; b.qy = b.y;
        for (const s of b.shapes) { if (s.n) for (let i = 0; i < s.n; i++) { s.lx[i] -= cx; s.ly[i] -= cy; } else { s.x -= cx; s.y -= cy; } } }
      for (const s of b.shapes) { if (s.n) for (let i = 0; i < s.n; i++) b.reach = Math.max(b.reach, Math.sqrt(s.lx[i] * s.lx[i] + s.ly[i] * s.ly[i])); else b.reach = Math.max(b.reach, Math.sqrt(s.x * s.x + s.y * s.y) + s.r); s.fit(); this.shapes.push(s); }
      this.bodies.push(b); return b;
    }
    join(j, close) { this.joints.push(j); j.A.nj++; j.B.nj++; j.A.wake(); j.B.wake(); if (!j.free && !close) this.noTouch(j.A, j.B); return j; }
    hinge(a, b, x, y, o = {}) { return this.join(new Hinge(a, b, x, y, o)); }
    rope(a, b, ax, ay, bx, by, o = {}) { const j = new Rope(a, b, ax, ay, bx, by, o); return this.join(j); }
    mesh(a, b, ra, rb, sign = 1) { return this.join(new Mesh(a, b, ra, rb, sign)); }
    noTouch(a, b) { this.apart.add(a.id < b.id ? a.id * 8192 + b.id : b.id * 8192 + a.id); }
    remove(b) { if (!b.dead) { b.dead = true; this.gone = true; for (const c of this.map.values()) { if (c.a.b === b) c.b.b.wake(); else if (c.b.b === b) c.a.b.wake(); } } }
    cut(j) { if (!j.dead) { j.dead = true; this.gone = true; j.A.wake(); j.B.wake(); } }
    put(b, x, y, a) { b.x = b.qx = x; b.y = b.qy = y; if (a !== undefined) { b.a = b.qa = a; turn(b); } for (const s of b.shapes) s.fit(); b.wake(); }
    tidy() { this.gone = false; for (const j of this.joints) if (!j.dead && (j.A.dead || j.B.dead)) { j.dead = true; j.A.wake(); j.B.wake(); } this.joints = this.joints.filter(j => !j.dead); this.shapes = this.shapes.filter(s => !s.b.dead); this.bodies = this.bodies.filter(b => !b.dead); for (const [k, c] of this.map) if (c.a.b.dead || c.b.b.dead) this.map.delete(k); }
    pairs() { // sorted from left to right, so only neighbours are looked at
      const S = this.shapes, n = S.length, live = this.live, st = this.steps; live.length = 0;
      for (let i = 1; i < n; i++) { const s = S[i], x = s.x0; let j = i - 1; while (j >= 0 && S[j].x0 > x) { S[j + 1] = S[j]; j--; } S[j + 1] = s; }
      for (let i = 0; i < n; i++) { const P = S[i], end = P.x1, A = P.b, la = A.kind === 2 ? A.awake : A.kind === 1; if (P.off) continue;
        for (let j = i + 1; j < n; j++) { const Q = S[j]; if (Q.x0 > end) break; if (Q.y0 > P.y1 || Q.y1 < P.y0) continue; const B = Q.b; if (A === B || Q.off) continue; if (A.kind !== 2 && B.kind !== 2) continue; const lb = B.kind === 2 ? B.awake : B.kind === 1; if (!la && !lb) { const c = this.map.get(P.id < Q.id ? P.id * 8192 + Q.id : Q.id * 8192 + P.id); if (c) c.seen = st; continue; }
          if (A.grp && A.grp === B.grp) continue; if (A.nj && B.nj && this.apart.has(A.id < B.id ? A.id * 8192 + B.id : B.id * 8192 + A.id)) continue;
          const f = P.id < Q.id, a = f ? P : Q, b = f ? Q : P, vx = A.vx - B.vx, vy = A.vy - B.vy, near = NEAR + Math.sqrt(vx * vx + vy * vy) * DT; meet(a, b, near); if (!M.n) continue;
          const key = a.id * 8192 + b.id; let c = this.map.get(key); if (!c) { c = new Contact(a, b, key); this.map.set(key, c); } c.seen = st;
          const p = c.p0, q = c.p1, i0 = p.id, i1 = c.n > 1 ? q.id : -1, n0 = p.jn, n1 = q.jn, t0 = p.jt, t1 = q.jt, same = c.nx * M.nx + c.ny * M.ny > 0.7;
          p.id = M.id0; p.x = M.x0; p.y = M.y0; p.sep = M.s0; if (same && i0 === M.id0) { p.jn = n0; p.jt = t0; } else if (same && i1 === M.id0) { p.jn = n1; p.jt = t1; } else p.jn = p.jt = 0;
          if (M.n > 1) { q.id = M.id1; q.x = M.x1; q.y = M.y1; q.sep = M.s1; if (same && i1 === M.id1) { q.jn = n1; q.jt = t1; } else if (same && i0 === M.id1) { q.jn = n0; q.jt = t0; } else q.jn = q.jt = 0; } else { q.id = -1; q.jn = q.jt = 0; }
          c.n = M.n; c.nx = M.nx; c.ny = M.ny; live.push(c);
          if (B.kind === 2 && !B.awake && (A.kind === 1 ? A.vx !== 0 || A.vy !== 0 || A.w !== 0 : A.idle === 0)) B.wake(); if (A.kind === 2 && !A.awake && (B.kind === 1 ? B.vx !== 0 || B.vy !== 0 || B.w !== 0 : B.idle === 0)) A.wake();
        } }
      for (const [k, c] of this.map) if (c.seen !== st) this.map.delete(k);
    }
    step() {
      this.steps++; this.hits.length = 0; if (this.gone) this.tidy(); const bs = this.bodies, js = this.joints, live = this.live, nb = bs.length;
      for (let i = 0; i < nb; i++) { const b = bs[i]; b.i = i; b.up = i; b.qx = b.x; b.qy = b.y; b.qa = b.a; b.dx = b.dy = b.da = 0; if (b.kind === 1 || (b.kind === 2 && b.awake)) for (const s of b.shapes) s.fit(); }
      this.pairs();
      for (const j of js) { if (j.A.kind === 2 && j.B.kind === 2 && j.A.awake !== j.B.awake) { j.A.wake(); j.B.wake(); } }
      for (const j of js) j.on = j.A.awake && j.B.awake && (j.A.kind === 2 || j.B.kind === 2);
      for (const j of js) if (j.on) j.ready(j.A.im, j.B.im, j.A.ii, j.B.ii);
      for (const c of live) { const A = c.a.b, B = c.b.b, nx = c.nx, ny = c.ny, ma = c.ma = A.awake ? A.im : 0, mb = c.mb = B.awake ? B.im : 0, ia = c.ia = A.awake ? A.ii : 0, ib = c.ib = B.awake ? B.ii : 0; c.s = ma === 0 || mb === 0 ? C2 : C1; c.belt = c.a.belt + c.b.belt;
        for (let k = 0; k < c.n; k++) { const p = k ? c.p1 : c.p0, ax = p.ax = p.x - A.x, ay = p.ay = p.y - A.y, bx = p.bx = p.x - B.x, by = p.by = p.y - B.y; let q = ax * ny - ay * nx, r = bx * ny - by * nx; const kn = ma + mb + ia * q * q + ib * r * r; p.mn = kn > 0 ? 1 / kn : 0; q = ax * nx + ay * ny; r = bx * nx + by * ny; const kt = ma + mb + ia * q * q + ib * r * r; p.mt = kt > 0 ? 1 / kt : 0; p.v0 = (B.vx - B.w * by - A.vx + A.w * ay) * nx + (B.vy + B.w * bx - A.vy - A.w * ax) * ny; p.top = 0; } }
      const G = this.G;
      for (let n = 0; n < SUB; n++) {
        for (let i = 0; i < nb; i++) { const b = bs[i]; if (b.kind !== 2 || !b.awake) continue; const d = 1 / (1 + H * b.drag); b.vx = (b.vx + H * b.fx * b.im) * d; b.vy = (b.vy + H * (b.g * G + b.fy * b.im)) * d; b.w = (b.w + H * b.t * b.ii) / (1 + H * b.spin); }
        for (const j of js) if (j.on) j.warm(); for (let i = 0; i < live.length; i++) { const c = live[i], A = c.a.b, B = c.b.b; for (let k = 0; k < c.n; k++) { const p = k ? c.p1 : c.p0, x = p.jn * c.nx - p.jt * c.ny, y = p.jn * c.ny + p.jt * c.nx; A.vx -= c.ma * x; A.vy -= c.ma * y; A.w -= c.ia * (p.ax * y - p.ay * x); B.vx += c.mb * x; B.vy += c.mb * y; B.w += c.ib * (p.bx * y - p.by * x); } }
        for (const j of js) if (j.on) j.solve(true); this.touchAll(true);
        for (let i = 0; i < nb; i++) { const b = bs[i]; if (!b.kind || (b.kind === 2 && !b.awake)) continue; const v = b.vx * b.vx + b.vy * b.vy; if (v > FAST * FAST) { const k = FAST / Math.sqrt(v); b.vx *= k; b.vy *= k; } if (b.w > SPINMAX) b.w = SPINMAX; else if (b.w < -SPINMAX) b.w = -SPINMAX; const x = H * b.vx, y = H * b.vy, a = H * b.w; b.x += x; b.y += y; b.dx += x; b.dy += y; if (a !== 0) { b.a += a; b.da += a; turn(b); } }
        for (const j of js) if (j.on) j.solve(false); this.touchAll(false);
      }
      for (const c of live) { const A = c.a.b, B = c.b.b; let on = 0, v = 0, best = c.p0; for (let k = 0; k < c.n; k++) { const p = k ? c.p1 : c.p0; if (p.top > 0) { if (c.e > 0 && p.v0 < -45) { const vn = (B.vx - B.w * p.by - A.vx + A.w * p.ay) * c.nx + (B.vy + B.w * p.bx - A.vy - A.w * p.ax) * c.ny; let j = p.jn - p.mn * (vn + c.e * p.v0); if (j < 0) j = 0; const d = j - p.jn; p.jn = j; const x = d * c.nx, y = d * c.ny; A.vx -= c.ma * x; A.vy -= c.ma * y; A.w -= c.ia * (p.ax * y - p.ay * x); B.vx += c.mb * x; B.vy += c.mb * y; B.w += c.ib * (p.bx * y - p.by * x); } on += p.top; if (-p.v0 > v) { v = -p.v0; best = p; } } }
        if (on > 0 && !c.touch) this.hits.push({ a: c.a, b: c.b, v, x: best.x, y: best.y, nx: c.nx, ny: c.ny }); c.touch = on > 0; }
      for (const b of bs) { b.fx = b.fy = b.t = 0; } this.rest(); }
    touchAll(hold) {
      const live = this.live;
      for (let i = 0, l = live.length; i < l; i++) { const c = live[i], A = c.a.b, B = c.b.b, nx = c.nx, ny = c.ny, ma = c.ma, mb = c.mb, ia = c.ia, ib = c.ib, f = c.f, belt = c.belt, S = c.s, dn = (B.dx - A.dx) * nx + (B.dy - A.dy) * ny; let ax = A.vx, ay = A.vy, aw = A.w, bx = B.vx, by = B.vy, bw = B.w;
        for (let k = 0; k < c.n; k++) { const p = k ? c.p1 : c.p0, rx = p.ax, ry = p.ay, qx = p.bx, qy = p.by;
          const vt = -(bx - bw * qy - ax + aw * ry) * ny + (by + bw * qx - ay - aw * rx) * nx - belt; let j = p.jt - p.mt * vt; const m = f * p.jn; j = j > m ? m : j < -m ? -m : j; let d = j - p.jt; p.jt = j; let x = -d * ny, y = d * nx;
          ax -= ma * x; ay -= ma * y; aw -= ia * (rx * y - ry * x); bx += mb * x; by += mb * y; bw += ib * (qx * y - qy * x);
          const s = p.sep + dn + B.da * (qx * ny - qy * nx) - A.da * (rx * ny - ry * nx), vn = (bx - bw * qy - ax + aw * ry) * nx + (by + bw * qx - ay - aw * rx) * ny; let bias = 0, share = 1, less = 0;
          if (s > 0) bias = s * IH; else if (hold) { const deep = s + SLOP; bias = deep < 0 ? S[0] * deep : 0; if (bias < -PUSH) bias = -PUSH; share = S[1]; less = S[2]; }
          j = p.jn - p.mn * share * (vn + bias) - less * p.jn; if (j < 0) j = 0; d = j - p.jn; p.jn = j; if (j > p.top) p.top = j; x = d * nx; y = d * ny;
          ax -= ma * x; ay -= ma * y; aw -= ia * (rx * y - ry * x); bx += mb * x; by += mb * y; bw += ib * (qx * y - qy * x); }
        A.vx = ax; A.vy = ay; A.w = aw; B.vx = bx; B.vy = by; B.w = bw; }
    }
    rest() { // what hasn't moved for half a second falls asleep, together with everything it leans on
      const bs = this.bodies, find = b => { while (bs[b.up] !== b) { b.up = bs[b.up].up; b = bs[b.up]; } return b; }, tie = (a, b) => { if (a.kind !== 2 || b.kind !== 2) return; a = find(a); b = find(b); if (a !== b) { if (a.i < b.i) b.up = a.i; else a.up = b.i; } };
      for (const c of this.live) if (c.touch) tie(c.a.b, c.b.b); for (const j of this.joints) tie(j.A, j.B);
      for (const b of bs) { b.low = 1e9; if (b.kind !== 2 || !b.awake) continue; const r = b.w * b.reach; if (b.stay || b.vx * b.vx + b.vy * b.vy + r * r > QUIET) b.idle = 0; else b.idle += DT; }
      for (const b of bs) if (b.kind === 2 && b.awake) { const r = find(b); if (b.idle < r.low) r.low = b.idle; }
      for (const b of bs) if (b.kind === 2 && b.awake && find(b).low > 0.5) { b.awake = false; b.vx = b.vy = b.w = 0; b.fx = b.fy = b.t = 0; b.qx = b.x; b.qy = b.y; b.qa = b.a; }
    }
    touching(b, fn) { for (const c of this.map.values()) if (c.touch) { if (c.a.b === b) fn(c.b, c, 1); else if (c.b.b === b) fn(c.a, c, -1); } }
    load(b) { let j = 0; this.touching(b, (s, c) => { if (s.b.kind === 2) j += c.p0.jn + (c.n > 1 ? c.p1.jn : 0); }); return j / H / this.G; } // how heavy is what presses on it
    ray(x, y, dx, dy, ok) { // the first shape on a line: {t (0 to 1), s}
      let t = 1, hit = null; for (const s of this.shapes) { if (s.off || !ok(s)) continue;
        if (!s.n) { const gx = x - s.cx, gy = y - s.cy, a = dx * dx + dy * dy, b = gx * dx + gy * dy, c = gx * gx + gy * gy - s.r * s.r, q = b * b - a * c; if (q > 0 && c > 0) { const u = (-b - Math.sqrt(q)) / a; if (u >= 0 && u < t) { t = u; hit = s; } } }
        else { let lo = 0, hi = t, k = 0; for (; k < s.n; k++) { const a = s.ux[k] * (s.wx[k] - x) + s.uy[k] * (s.wy[k] - y), b = s.ux[k] * dx + s.uy[k] * dy; if (b === 0) { if (a < 0) break; } else { const u = a / b; if (b < 0) { if (u > lo) lo = u; } else if (u < hi) hi = u; if (hi < lo) break; } } if (k === s.n && lo > 0 && lo < t) { t = lo; hit = s; } } }
      return { t, s: hit }; }
    energy() { let e = 0; for (const b of this.bodies) if (b.kind === 2) e += b.m * (b.vx * b.vx + b.vy * b.vy) / 2 + (b.ii ? b.w * b.w / b.ii / 2 : 0) - b.m * b.g * this.G * b.y; return e; }
    print() { // a fingerprint of everything that moves, bit by bit
      const F = new Float64Array(1), U = new Uint32Array(F.buffer); let h = 2166136261; for (const b of this.bodies) for (const v of [b.x, b.y, b.a, b.vx, b.vy, b.w]) { F[0] = v; h = Math.imul(h ^ U[0], 16777619); h = Math.imul(h ^ U[1], 16777619); } return (h >>> 0).toString(16); }
  }
  World.prototype.sid = 0;
  const api = { World, meet, cs, rad, DT, PI, turn };
  if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(typeof self !== 'undefined' ? self : this);
