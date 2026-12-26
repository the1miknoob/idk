'use strict';
// Bot Burst: the world. Everything is a straight box, so bumping into things, looking along a line and finding the way stay simple sums.
// There is no page in here: it also runs in Node, where a robot player tests the waves.
(function () {
const BB = globalThis.BB = globalThis.BB || {};
const EPS = .002, STEP = .62, TAU = Math.PI * 2, C = new Int32Array(256); // STEP: how high a step you can just walk up
const clamp = BB.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
BB.rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// How moving blocks move: seconds in, how far from home out
const PATH = {
  lift(p, t) { let u = ((t / p.T + (p.ph || 0)) % 1 + 1) % 1; u = u < .5 ? u * 2 : 2 - u * 2; u = clamp((u - .15) / .7, 0, 1); u = u * u * (3 - 2 * u); return [p.d[0] * u, p.d[1] * u, p.d[2] * u]; },
  spin(p, t) { const a = (t / p.T + (p.ph || 0)) * TAU; return [Math.cos(a) * p.r, (p.up || 0) * Math.sin(a * 2), Math.sin(a) * p.r]; },
  crush(p, t) { let u = ((t / p.T + (p.ph || 0)) % 1 + 1) % 1; u = u < .5 ? 1 : u < .56 ? 1 - Math.pow((u - .5) / .06, 2) : u < .7 ? 0 : (u - .7) / .3; return [0, p.d[1] * u, 0]; }, // waits up, slams down, climbs back
  rise(p, t) { let u = ((t / p.T + (p.ph || 0)) % 1 + 1) % 1; u = clamp(u < .5 ? (u - .02) * 14 : 1 - (u - .52) * 14, 0, 1); return [p.d[0] * u, p.d[1] * u, p.d[2] * u]; }, // a wall that comes and goes
};

BB.World = class {
  constructor(def) {
    Object.assign(this, { def, boxes: [], deco: [], movers: [], pads: [], spawns: [], perch: [], rings: [], lamps: [], start: [0, 0, 10, 0], low: -14, g: 24, slip: 1, turn: 0, t: 0, half: [26, 26], top: 20, hit: { t: 0, nx: 0, ny: 0, nz: 0, b: null } });
    def.build(this); this.turn = 0;
    this.boxes.sort((a, b) => !!a.mv - !!b.mv); this.fixed = this.boxes.filter(b => !b.mv).length;
    this.b = new Float32Array((this.boxes.length + 48) * 6); this.boxes.forEach((b, i) => { b.i = i; this.put(b); });
    this.n = this.fixed; this.nav(); this.n = this.boxes.length; this.tick(0);
  }
  put(b) { const k = b.i * 6, a = this.b; a[k] = b.x0; a[k + 1] = b.y0; a[k + 2] = b.z0; a[k + 3] = b.x1; a[k + 4] = b.y1; a[k + 5] = b.z1; }
  // ---- Building: x and z are the middle, y is the bottom. turn = 1, 2, 3 builds the same thing a quarter further round ----
  at(x, z) { const k = this.turn & 3; return k === 0 ? [x, z] : k === 1 ? [-z, x] : k === 2 ? [-x, -z] : [z, -x]; }
  make(x, y, z, w, h, d, c, m, o) { const [X, Z] = this.at(x, z); if (this.turn & 1) [w, d] = [d, w]; return { x0: X - w / 2, y0: y, z0: Z - d / 2, x1: X + w / 2, y1: y + h, z1: Z + d / 2, c, m: m || 0, ...o }; }
  box(x, y, z, w, h, d, c, m, o) { const b = this.make(x, y, z, w, h, d, c, m, o); this.boxes.push(b); return b; }
  look(x, y, z, w, h, d, c, m, o) { this.deco.push(this.make(x, y, z, w, h, d, c, m, o)); } // only to look at
  mover(x, y, z, w, h, d, c, m, mv) { const b = this.box(x, y, z, w, h, d, c, m); if (mv.d) { const [a, e] = this.at(mv.d[0], mv.d[2]); mv = { ...mv, d: [a, mv.d[1], e] }; } b.mv = { ...mv, b0: [b.x0, b.y0, b.z0, b.x1, b.y1, b.z1], x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0 }; if (this.turn && mv.k === 'spin') b.mv.ph = (mv.ph || 0) + this.turn / 4; this.movers.push(b); return b; }
  stairs(x, y, z, dx, dz, wide, n, c, h = .5, deep = .8) { for (let i = 0; i < n; i++) { const s = (n - i) * h, a = deep * (i + .5); this.box(x + dx * a, y, z + dz * a, dx ? deep : wide, s, dz ? deep : wide, c); } } // the high end is at x, z
  pad(x, y, z, tx, ty, tz, T = 1.3) { const [X, Z] = this.at(x, z), [A, D] = this.at(tx, tz); this.pads.push({ x: X, y, z: Z, r: 1.35, vx: (A - X) / T, vy: (ty - y) / T + this.g * T / 2, vz: (D - Z) / T, T }); }
  spawn(...l) { for (const [x, y, z] of l) { const [X, Z] = this.at(x, z); this.spawns.push([X, y, Z]); } }
  lamp(x, y, z) { const [X, Z] = this.at(x, z); this.lamps.push({ x: X, y, z: Z }); } // the hook can catch these
  high(...l) { for (const [x, y, z] of l) { const [X, Z] = this.at(x, z); this.perch.push([X, y, Z]); } }
  // blocks that come and go during a game (the wall maker)
  add(b) { if ((this.boxes.length + 1) * 6 > this.b.length) return null; b.i = this.boxes.length; this.boxes.push(b); this.n++; this.put(b); return b; }
  remove(b) { const l = this.boxes.pop(); this.n--; if (l !== b) { l.i = b.i; this.boxes[b.i] = l; this.put(l); } b.gone = true; }
  tick(dt) { this.t += dt; for (const b of this.movers) { const p = b.mv, [x, y, z] = PATH[p.k](p, this.t), o = p.b0; p.dx = x - p.x; p.dy = y - p.y; p.dz = z - p.z; p.x = x; p.y = y; p.z = z; b.x0 = o[0] + x; b.y0 = o[1] + y; b.z0 = o[2] + z; b.x1 = o[3] + x; b.y1 = o[4] + y; b.z1 = o[5] + z; this.put(b); } }

  // ---- Bumping into things. e has x, y (feet), z, vx, vy, vz, r (half width), h (height) ----
  near(x0, y0, z0, x1, y1, z1) { const b = this.b; let n = 0; for (let i = 0, k = 0; i < this.n; i++, k += 6) if (b[k] < x1 && b[k + 3] > x0 && b[k + 2] < z1 && b[k + 5] > z0 && b[k + 1] < y1 && b[k + 4] > y0 && n < 256) C[n++] = k; return n; }
  free(x, y, z, r, h) { const b = this.b, x0 = x - r, x1 = x + r, z0 = z - r, z1 = z + r, y1 = y + h; for (let i = 0, k = 0; i < this.n; i++, k += 6) if (b[k] < x1 && b[k + 3] > x0 && b[k + 2] < z1 && b[k + 5] > z0 && b[k + 1] < y1 && b[k + 4] > y) return false; return true; }
  under(x, y, z, r, deep) { const b = this.b; let best = -1e9; this.ub = null; for (let i = 0, k = 0; i < this.n; i++, k += 6) if (b[k] < x + r && b[k + 3] > x - r && b[k + 2] < z + r && b[k + 5] > z - r && b[k + 4] <= y + .02 && b[k + 4] > y - deep && b[k + 4] > best) { best = b[k + 4]; this.ub = this.boxes[i]; } return best; }
  move(e, dt) {
    const was = e.ground, on = e.on, vy = e.vy; e.wall = 0; e.bonk = 0; e.ground = false; e.on = null;
    if (on && !on.gone) { if (on.mv) { e.x += on.mv.dx; e.y += on.mv.dy; e.z += on.mv.dz; } if (on.belt) { e.x += on.belt[0] * dt; e.z += on.belt[1] * dt; } }
    for (const b of this.movers) this.shove(e, b, was);
    const dx = e.vx * dt, dy = e.vy * dt, dz = e.vz * dt, n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) / .4) || 1;
    for (let i = 0; i < n; i++) this.nudge(e, dx / n, dy / n, dz / n, was);
    if (was && !e.ground && vy <= 0 && e.vy <= 0) { const y = this.under(e.x, e.y, e.z, e.r - .02, STEP); if (y > -1e8) { e.lift = (e.lift || 0) + y - e.y; e.y = y + EPS; e.ground = true; e.on = this.ub; e.vy = 0; } } // stay on the floor when walking down steps
  }
  shove(e, b, was) { // a moving block pushes what stands in its way
    if (e.x + e.r <= b.x0 || e.x - e.r >= b.x1 || e.z + e.r <= b.z0 || e.z - e.r >= b.z1 || e.y + e.h <= b.y0 || e.y >= b.y1) return; const m = b.mv;
    if (b.y1 - e.y < .9) { e.y = b.y1 + EPS; return; }
    if (m.dy < 0 && was) e.crush = 1; const l = e.x + e.r - b.x0, r = b.x1 - e.x + e.r, f = e.z + e.r - b.z0, k = b.z1 - e.z + e.r, s = Math.min(l, r, f, k);
    if (s === l) e.x = b.x0 - e.r - EPS; else if (s === r) e.x = b.x1 + e.r + EPS; else if (s === f) e.z = b.z0 - e.r - EPS; else e.z = b.z1 + e.r + EPS;
  }
  nudge(e, dx, dy, dz, was) {
    const b = this.b, r = e.r, h = e.h, ax = Math.abs(dx), ay = Math.abs(dy), az = Math.abs(dz), n = this.near(e.x - r - ax, e.y - ay - .01, e.z - r - az, e.x + r + ax, e.y + h + ay + STEP, e.z + r + az);
    const hits = k => b[k] < e.x + r && b[k + 3] > e.x - r && b[k + 2] < e.z + r && b[k + 5] > e.z - r && b[k + 1] < e.y + h && b[k + 4] > e.y;
    for (let a = 0; a < 2; a++) { const d = a ? dz : dx; if (!d) continue; if (a) e.z += d; else e.x += d;
      for (let i = 0; i < n; i++) { const k = C[i]; if (!hits(k)) continue; const top = b[k + 4], up = top - e.y;
        if (up <= STEP && (was || e.ground) && this.free(e.x, top + EPS, e.z, r, h)) { e.lift = (e.lift || 0) + up; e.y = top + EPS; e.ground = true; e.on = this.boxes[k / 6]; continue; }
        if (a) { e.z = d > 0 ? b[k + 2] - r - EPS : b[k + 5] + r + EPS; e.vz = 0; e.nx = 0; e.nz = -Math.sign(d); } else { e.x = d > 0 ? b[k] - r - EPS : b[k + 3] + r + EPS; e.vx = 0; e.nz = 0; e.nx = -Math.sign(d); }
        e.wall = 1; e.wy = top; e.wb = this.boxes[k / 6]; } }
    e.y += dy;
    for (let i = 0; i < n; i++) { const k = C[i]; if (!hits(k)) continue; if (dy <= 0) { e.y = b[k + 4] + EPS; e.ground = true; e.on = this.boxes[k / 6]; if (e.vy < 0) { e.land = -e.vy; e.vy = 0; } } else { e.y = b[k + 1] - h - EPS; if (e.vy > 0) e.vy = 0; e.bonk = 1; } }
  }
  // ---- Looking along a line: how far to the first block (this.hit says more) ----
  ray(x, y, z, dx, dy, dz, max) {
    const b = this.b, ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9); let best = max, bi = -1, ax = 0;
    for (let i = 0, k = 0; i < this.n; i++, k += 6) {
      let a = (b[k] - x) * ix, c = (b[k + 3] - x) * ix, t; if (a > c) { t = a; a = c; c = t; } if (c < 0 || a > best) continue; let g = 0, p = (b[k + 1] - y) * iy, q = (b[k + 4] - y) * iy; if (p > q) { t = p; p = q; q = t; } if (p > a) { a = p; g = 1; } if (q < c) c = q;
      if (a > c || a > best) continue; p = (b[k + 2] - z) * iz; q = (b[k + 5] - z) * iz; if (p > q) { t = p; p = q; q = t; } if (p > a) { a = p; g = 2; } if (q < c) c = q; if (a <= c && a >= 0 && a < best) { best = a; bi = i; ax = g; }
    }
    const H = this.hit; H.t = best; H.b = bi < 0 ? null : this.boxes[bi]; H.nx = ax === 0 ? -Math.sign(dx) : 0; H.ny = ax === 1 ? -Math.sign(dy) : 0; H.nz = ax === 2 ? -Math.sign(dz) : 0; return best;
  }
  sees(x, y, z, X, Y, Z) { const dx = X - x, dy = Y - y, dz = Z - z, l = Math.hypot(dx, dy, dz) || 1; return this.ray(x, y, z, dx / l, dy / l, dz / l, l) >= l - .01; }

  // ---- Finding the way: spots to stand on, joined by walking, hopping up (robots have little jets) and dropping down ----
  nav() { if (this.def.course) { this.X = []; this.Y = []; this.Z = []; this.cols = []; this.nw = this.nh = 0; this.cell = 1.25; this.dist = []; this.go = []; return; }
    const S = this.cell = 1.25, [hx, hz] = this.half, W = this.nw = Math.ceil(hx * 2 / S), H = this.nh = Math.ceil(hz * 2 / S), cols = this.cols = [], X = this.X = [], Y = this.Y = [], Z = this.Z = [], E = [], tight = [];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = (i + .5) * S - hx, z = (j + .5) * S - hz, l = [], tops = new Set(); for (let q = 0; q < this.fixed; q++) { const b = this.boxes[q]; if (!b.hot && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) tops.add(b.y1); } for (const y of tops) if (this.free(x, y + .64, z, .05, 1.15)) { l.push(X.length); X.push(x); Y.push(y); Z.push(z); tight.push(!this.free(x, y + .64, z, .42, 1.15)); } cols.push(l); }
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) for (const [a, c] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) { const I = i + a, J = j + c; if (I < 0 || I >= W || J >= H) continue; for (const u of cols[j * W + i]) for (const v of cols[J * W + I]) { const dh = Y[v] - Y[u], ad = Math.abs(dh), diag = a && c; if (ad > (diag ? .65 : 11)) continue; const y = Math.max(Y[u], Y[v]);
      if (!this.free((X[u] + X[v]) / 2, y + .7, (Z[u] + Z[v]) / 2, .3, .9)) continue; const cost = d => Math.abs(d) <= .65 ? diag ? 7 : 5 : d > 0 ? d > 3.4 ? 0 : 12 + Math.round(d * 4) : 7 + Math.round(-d * .5), p = cost(dh), q = cost(-dh), more = tight[u] || tight[v] ? 5 : 0; if (p) E.push([v, u, p + more]); if (q) E.push([u, v, q + more]); } }
    const n = X.length, st = this.es = new Int32Array(n + 1); for (const e of E) st[e[0] + 1]++; for (let i = 0; i < n; i++) st[i + 1] += st[i]; const at = st.slice(); this.ef = new Int32Array(E.length); this.ec = new Int32Array(E.length); for (const [to, from, c] of E) { this.ef[at[to]] = from; this.ec[at[to]++] = c; }
    this.dist = new Int32Array(n).fill(1e9); this.go = new Int32Array(n).fill(-1); this.goal = -1;
  }
  node(x, y, z) { const i = Math.floor((x + this.half[0]) / this.cell), j = Math.floor((z + this.half[1]) / this.cell); let best = -1, bd = 1e9; for (let r = 0; r < 2 && best < 0; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { if (i + a < 0 || i + a >= this.nw || j + b < 0 || j + b >= this.nh) continue; for (const n of this.cols[(j + b) * this.nw + i + a]) { const dy = y - this.Y[n], d = (dy < -.7 ? 20 - dy * 3 : dy) + (a || b ? 1 : 0); if (d < bd) { bd = d; best = n; } } } return best; }
  flow(x, y, z) { // from everywhere: which spot is next on the way to x, y, z
    const g = this.node(x, y, z); if (g < 0 || g === this.goal) return; this.goal = g; const D = this.dist.fill(1e9), Q = this.Q = this.Q || Array.from({ length: 40 }, () => []); Q.forEach(q => q.length = 0); D[g] = 0; this.go[g] = g; Q[0].push(g);
    for (let d = 0, idle = 0; idle < 40; d++) { const q = Q[d % 40]; if (!q.length) { idle++; continue; } idle = 0; for (let i = 0; i < q.length; i++) { const v = q[i]; if (D[v] !== d) continue; for (let k = this.es[v]; k < this.es[v + 1]; k++) { const u = this.ef[k], c = d + this.ec[k]; if (c < D[u]) { D[u] = c; this.go[u] = v; Q[c % 40].push(u); } } } q.length = 0; }
  }
};
if (typeof module !== 'undefined') module.exports = BB;
})();
