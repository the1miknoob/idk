'use strict';
// The rules of Orefront. Nothing is drawn here, so this file also runs in Node (to test and balance the game).
// The same start and the same commands always give exactly the same match. Replays and saves need that, so in here there is
// no Math.random, no clock, and no Math.sin/cos/atan2 (browsers round those differently): directions are little arrows (x, y).
{
const OF = globalThis.OF = globalThis.OF || {}, { T, I, HIT, UPS, POWERS } = OF;
const TPS = OF.TPS = 20, MAXE = 900;   // 20 thinking steps a second · room for 900 units and buildings
const IDLE = 0, MOVE = 1, FIGHT = 2, ATTACK = 3, HOLD = 4, DIG = 5, TAKE = 6, LOAD = 7;
OF.ORD = { IDLE, MOVE, FIGHT, ATTACK, HOLD, DIG, TAKE, LOAD };
const DX = [1, 1, 0, -1, -1, -1, 0, 1], DY = [0, 1, 1, 1, 0, -1, -1, -1], WAY = [5, 6, 7, 4, -1, 0, 3, 2, 1];   // the 8 directions, clockwise from east
const NUM = ['x', 'y', 'px', 'py', 'bx', 'by', 'ux', 'uy', 'dx', 'dy', 'vx', 'vy', 'hp', 'sh', 'gx', 'gy', 'hx', 'hy', 'prog', 'heat', 'spd', 'slow'];
const INT = ['on', 'type', 'own', 'ord', 'st', 'tgt', 'tser', 'ser', 'cd', 'bl', 'tm', 'hurtT', 'rev', 'load', 'xp', 'rank', 'spot', 'stk', 'fix', 'grp', 'go1', 'by1'];
// Places around a point, nearest first
const NEAR = []; for (let y = -20; y <= 20; y++) for (let x = -20; x <= 20; x++) if (x * x + y * y <= 400) NEAR.push([x, y, x * x + y * y]); NEAR.sort((a, b) => a[2] - b[2] || a[1] - b[1] || a[0] - b[0]);
const SPAN = []; for (let r = 0; r <= 16; r++) { SPAN[r] = []; for (let y = -r; y <= r; y++) SPAN[r].push(Math.floor(Math.sqrt((r + .3) * (r + .3) - y * y))); }   // a circle, row by row

class Sim {
  constructor(cfg, saved) {
    const m = this.map = cfg.land || OF.getMap(cfg.map); this.cfg = cfg; const w = this.w = m.w, h = this.h = m.h, N = this.N = w * h;
    this.g = Uint8Array.from(m.g); this.lv = Uint8Array.from(m.lv); this.ore = Uint16Array.from(m.ore); this.gem = Uint8Array.from(m.gem);
    for (const k of NUM) this[k] = new Float64Array(MAXE); for (const k of INT) this[k] = new Int32Array(MAXE);
    this.qx = new Float64Array(MAXE); this.qy = new Float64Array(MAXE);
    this.bld = new Int16Array(N); this.claim = new Int16Array(N); this.mask = [0, 1, 2].map(() => new Uint8Array(N)); this.ver = 1;
    this.fields = new Map(); this.q = new Int32Array(65536); this.inq = new Uint8Array(N); this.comp = [0, 1, 2].map(() => ({ v: 0, d: new Int16Array(N) })); this.res = new Map(); this.mark = new Int32Array(N); this.marks = 0; this.path = new Int32Array(16);
    this.gw = (w + 1) >> 1; this.gh = (h + 1) >> 1; this.head = new Int16Array(this.gw * this.gh); this.nxt = new Int16Array(MAXE);
    this.oreT = []; for (let n = 0; n < N; n++) if (this.ore[n]) this.oreT.push(n);
    this.tick = 0; this.rs = (cfg.seed >>> 0 || 7) | 0; this.nser = 1; this.top = 0; this.freed = []; this.shots = []; this.sky = []; this.scans = []; this.que = {}; this.oq = {}; this.ev = []; this.cmds = []; this.log = []; this.over = null; this.ms = null; this.tape = null; this.deaf = false;
    this.rules = { cap: 70, ...cfg.rules };
    this.P = cfg.players.map((p, i) => ({ side: p.side, team: p.team ?? i, color: p.color ?? i, name: p.name || '', human: !!p.human, ai: null, money: p.money ?? this.rules.money ?? 2800, mods: { dmg: 1, arm: 1, v: 1, load: 1, sh: 1, reach: 0, wait: 100 }, ups: [], has: {}, cool: {}, mk: 0, us: 0, n: 0, av: 0, tr: 0, low: false, out: false, alarm: null, st: { made: 0, lost: 0, kills: 0, dug: 0, spent: 0, houses: 0, razed: 0, by: {} }, hist: [] }));
    this.teams = 1 + this.P.reduce((a, p) => Math.max(a, p.team), 0); this.vis = []; this.kn = []; for (let t = 0; t < this.teams; t++) { this.vis.push(new Uint8Array(N)); this.kn.push(new Int32Array(MAXE)); }
    this.spotsOfOre();
    if (saved) return this.wake(saved);
    this.remask(0, 0, w - 1, h - 1);
    cfg.players.forEach((p, i) => { if (p.ai && OF.newAI) this.P[i].ai = OF.newAI(p.ai, i, this); });
    if (cfg.players.length) {
      for (const [x, y] of m.pumps) this.house('pump', -1, x, y); for (const [x, y] of m.towers) this.house('tower', -1, x, y);
      this.grid(); if (OF.MODES && OF.MODES[cfg.mode]) OF.MODES[cfg.mode].init(this); else this.bases();
      for (let p = 0; p < this.P.length; p++) this.count(p); for (let t = 0; t < this.teams; t++) this.look2(t);
    }
  }
  // ---- small helpers
  rnd() { let t = this.rs = (this.rs + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  emit(o) { if (!this.deaf) this.ev.push(o); }
  tile(i) { return (this.y[i] | 0) * this.w + (this.x[i] | 0); }
  foe(i, j) { const a = this.own[i], b = this.own[j]; return a >= 0 && b >= 0 && this.P[a].team !== this.P[b].team; }
  sees(team, j) { return this.vis[team][this.tile(j)] === 2 || this.rev[j] > this.tick; }
  gap(i, j) { let ex = Math.abs(this.x[j] - this.x[i]), ey = Math.abs(this.y[j] - this.y[i]); const t = T[this.type[j]]; if (t.b) { ex = Math.max(0, ex - t.bw / 2); ey = Math.max(0, ey - t.bh / 2); return Math.sqrt(ex * ex + ey * ey); } return Math.sqrt(ex * ex + ey * ey) - t.r; }
  high(i) { const n = this.tile(i); return this.lv[n] + (this.g[n] === 4 ? .5 : 0); }
  maxSh(i) { const o = this.own[i]; return T[this.type[i]].sh * (o >= 0 ? this.P[o].mods.sh : 1); }
  // Start of a normal match: a small base that already works, so the fun starts at once
  bases() { this.cfg.players.forEach((c, p) => this.base(p)); }
  base(p) {
    { const c = this.cfg.players[p];
      const [x, y] = this.map.starts[c.start ?? p], side = c.side, bare = this.rules.bare; this.house('hq' + side, p, x - 1, y - 1); this.count(p); this.look2(this.P[p].team);
      if (!bare) { this.count(p); const near = this.nearOre(x, y); for (const [k, a, b] of [['refinery', near.x, near.y], ['power', 2 * x - near.x, 2 * y - near.y]]) { const s = this.find(p, k + side, a, b, 14, true); if (s) this.house(k + side, p, s[0], s[1]); this.look2(this.P[p].team); } }
      const u = OF.SIDES[side].truck; this.unit(u, p, x, y + 2.4); this.unit(u, p, x + 1, y + 2.4); if (bare) this.unit(u, p, x - 1, y + 2.4);
      const ex = this.w / 2 - x, ey = this.h / 2 - y, d = Math.sqrt(ex * ex + ey * ey) || 1; for (let k = -1; k < 2; k++) this.unit(side ? 'spark' : 'rifle', p, x + ex / d * 4 - ey / d * k * 1.4, y + ey / d * 4 + ex / d * k * 1.4);
    }
  }
  nearOre(x, y, min = 0) { let best = null, bd = 1e9; for (const f of this.oreSpots) { if (this.left(f) < min) continue; const d = (f.x - x) * (f.x - x) + (f.y - y) * (f.y - y); if (d < bd) { bd = d; best = f; } } return best || { x: this.w / 2, y: this.h / 2, t: [] }; }
  left(f) { let s = 0; for (const n of f.t) s += this.ore[n] * (1 + this.gem[n]); return s; }
  spotsOfOre() {   // put ore tiles that touch into fields
    const seen = new Uint8Array(this.N); this.oreSpots = [];
    for (const s of this.oreT) { if (seen[s]) continue; const t = [s]; seen[s] = 1; for (let k = 0; k < t.length; k++) { const x = t[k] % this.w, y = t[k] / this.w | 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const X = x + a, Y = y + b, n = Y * this.w + X; if (X >= 0 && Y >= 0 && X < this.w && Y < this.h && !seen[n] && this.ore[n]) { seen[n] = 1; t.push(n); } } } let x = 0, y = 0, g = 0; for (const n of t) { x += n % this.w; y += n / this.w | 0; g += this.gem[n]; } this.oreSpots.push({ x: x / t.length + .5, y: y / t.length + .5, t, gem: g > t.length / 2 }); }
  }
  // ---- where can you walk? One bit for each of the 8 directions, for: 0 on the ground, 1 floating, 2 giants
  open(t, c) { if (this.bld[t]) return false; const g = this.g[t]; return g === 0 || g === 4 || c === 2 || (c === 1 && g === 1); }
  step1(a, b, c) { if (c === 2) return true; const la = this.lv[a], lb = this.lv[b]; return la === lb || (this.g[a] === 4 && lb === la + 1) || (this.g[b] === 4 && la === lb + 1); }
  remask(x0, y0, x1, y1) {
    const { w, h } = this; x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(w - 1, x1 + 1); y1 = Math.min(h - 1, y1 + 1);
    for (let c = 0; c < 3; c++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const t = y * w + x; let m = 0;
      if (this.open(t, c)) for (let k = 0; k < 8; k++) { const X = x + DX[k], Y = y + DY[k]; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const n = Y * w + X; if (!this.open(n, c) || !this.step1(t, n, c)) continue; if (k & 1) { const a = y * w + X, b = Y * w + x; if (!this.open(a, c) || !this.open(b, c) || !this.step1(t, a, c) || !this.step1(a, n, c) || !this.step1(t, b, c) || !this.step1(b, n, c)) continue; } m |= 1 << k; }
      this.mask[c][t] = m;
    }
    this.ver++; this.res.clear();
  }
  comps(c) {   // which places are connected with each other
    const C = this.comp[c]; if (C.v === this.ver) return C.d; C.v = this.ver; const d = C.d, m = this.mask[c], q = this.q, w = this.w; d.fill(0); let id = 0;
    for (let s = 0; s < this.N; s++) { if (d[s] || !m[s]) continue; d[s] = ++id; let a = 0, b = 0; q[b++] = s; while (a < b) { const t = q[a++], k8 = m[t]; for (let k = 0; k < 8; k++) if (k8 >> k & 1) { const n = t + DY[k] * w + DX[k]; if (!d[n]) { d[n] = id; q[b++] = n; } } } } return d;
  }
  // The way: a map with the distance of every tile to one goal. Everybody going there just walks downhill, so 50 tanks cost as much as one.
  field(goal, c) {
    const key = goal * 4 + c; let f = this.fields.get(key); if (f && f.v === this.ver) { f.u = this.tick; return f.d; }
    if (!f) { if (this.fields.size >= 72) { let old = null, ok = 0; for (const [k, g] of this.fields) if (!old || g.u < old.u) { old = g; ok = k; } this.fields.delete(ok); f = old; } else f = { d: new Uint16Array(this.N) }; this.fields.set(key, f); }
    f.v = this.ver; f.u = this.tick; const d = f.d, m = this.mask[c], q = this.q, inq = this.inq, w = this.w; d.fill(65535); let a = 0, b = 0;
    const seed = n => { if (d[n]) { d[n] = 0; inq[n] = 1; q[b++] = n; } };
    if (this.open(goal, c)) seed(goal);
    else if (this.bld[goal]) { const i = this.bld[goal] - 1, t = T[this.type[i]], x0 = Math.round(this.x[i] - t.bw / 2), y0 = Math.round(this.y[i] - t.bh / 2); for (let y = y0 - 1; y <= y0 + t.bh; y++) for (let x = x0 - 1; x <= x0 + t.bw; x++) if (x >= 0 && y >= 0 && x < w && y < this.h && this.open(y * w + x, c)) seed(y * w + x); }
    if (!b) for (const [x, y] of NEAR) { const X = goal % w + x, Y = (goal / w | 0) + y; if (X >= 0 && Y >= 0 && X < w && Y < this.h && this.open(Y * w + X, c)) { seed(Y * w + X); break; } }
    const off = DX.map((x, k) => DY[k] * w + x);
    while (a !== b) { const t = q[a], mk = m[t], dt = d[t]; a = (a + 1) & 65535; inq[t] = 0; for (let k = 0; k < 8; k++) if (mk >> k & 1) { const n = t + off[k], v = dt + (k & 1 ? 14 : 10) + (m[n] === 255 ? 0 : 5); if (v < d[n]) { d[n] = v; if (!inq[n]) { inq[n] = 1; q[b] = n; b = (b + 1) & 65535; } } } }
    return d;
  }
  nearest(goal, c, id) {   // the place nearest to the goal that is connected with place number id
    const key = goal * 4 + c + id * 1e6; let r = this.res.get(key); if (r !== undefined) return r; const d = this.comps(c), w = this.w, gx = goal % w, gy = goal / w | 0; r = goal; let bd = 1e9;
    for (let n = 0; n < this.N; n++) if (d[n] === id) { const x = n % w - gx, y = (n / w | 0) - gy, e = x * x + y * y; if (e < bd) { bd = e; r = n; } } this.res.set(key, r); return r;
  }
  free(x0, y0, x1, y1, c) {   // is the straight line free?
    const m = this.mask[c], w = this.w; let ex = x1 - x0, ey = y1 - y0; const n = Math.ceil(Math.sqrt(ex * ex + ey * ey) * 4) || 1; ex /= n; ey /= n; let cx = x0 | 0, cy = y0 | 0;
    for (let i = 1; i <= n; i++) { const X = (x0 + ex * i) | 0, Y = (y0 + ey * i) | 0; if (X === cx && Y === cy) continue; if (!(m[cy * w + cx] >> WAY[(Y - cy + 1) * 3 + X - cx + 1] & 1)) return false; cx = X; cy = Y; } return true;
  }
  steer(i, gx, gy) {
    const c = T[this.type[i]].cls, x = this.x[i], y = this.y[i], w = this.w; let ax = gx, ay = gy;
    if (c !== 3) {
      const me = (y | 0) * w + (x | 0), m = this.mask[c];
      if (!m[me]) { for (const [a, b] of NEAR) { const X = (x | 0) + a, Y = (y | 0) + b; if (X >= 0 && Y >= 0 && X < w && Y < this.h && m[Y * w + X]) { ax = X + .5; ay = Y + .5; break; } } }   // something was built on top of me: step out
      else { const ex = gx - x, ey = gy - y, d2 = ex * ex + ey * ey; if (d2 > 120 || !this.free(x, y, gx, gy, c)) {
        let goal = (gy | 0) * w + (gx | 0), d = this.field(goal, c); if (d[me] === 65535) { goal = this.nearest(goal, c, this.comps(c)[me]); d = this.field(goal, c); }
        let n = 0, t = me; const p = this.path; while (n < 12) { let bd = d[t], bn = -1; const mk = m[t]; for (let k = 0; k < 8; k++) if (mk >> k & 1) { const o = t + DY[k] * w + DX[k]; if (d[o] < bd) { bd = d[o]; bn = o; } } if (bn < 0) break; p[n++] = t = bn; if (!bd) break; }
        if (!n) { if (d2 > 2 && !this.bld[goal]) { this.dx[i] = this.dy[i] = 0; return; } }   // (next to a building: straight on until it touches it)
       
        else for (let k = n - 1; ; k = k > 7 ? 7 : k > 3 ? 3 : k > 1 ? 1 : 0) { ax = p[k] % w + .5; ay = (p[k] / w | 0) + .5; if (!k || this.free(x, y, ax, ay, c)) break; }   // aim at the farthest step you can see: no zigzag
      } }
    }
    const ex = ax - x, ey = ay - y, d = Math.sqrt(ex * ex + ey * ey); if (d > 1e-6) { this.dx[i] = ex / d; this.dy[i] = ey / d; } else this.dx[i] = this.dy[i] = 0;
  }
  walk(i, gx, gy) { const ex = gx - this.x[i], ey = gy - this.y[i], d = Math.sqrt(ex * ex + ey * ey); if ((this.tick + i) % 4 === 0 || d < 1 || (!this.dx[i] && !this.dy[i])) this.steer(i, gx, gy); this.slow[i] = d < .6 ? Math.max(.2, d / .6) : 1; this.go1[i] = 1; return d; }
  // ---- things appear and disappear
  add(k, own, x, y) {
    const i = this.freed.length ? this.freed.pop() : this.top < MAXE ? this.top++ : -1; if (i < 0) return -1; const t = T[I[k]]; for (const a of NUM) this[a][i] = 0; for (const a of INT) this[a][i] = 0;
    this.on[i] = 1; this.type[i] = t.id; this.own[i] = own; this.x[i] = this.px[i] = this.hx[i] = this.gx[i] = x; this.y[i] = this.py[i] = this.hy[i] = this.gy[i] = y; this.ser[i] = this.nser++; this.tgt[i] = this.by1[i] = -1; this.hurtT[i] = -999; this.hp[i] = t.hp; this.prog[i] = 1; this.spd[i] = this.slow[i] = this.heat[i] = 1; this.sh[i] = this.maxSh(i);
    const ex = this.w / 2 - x, ey = this.h / 2 - y, d = Math.sqrt(ex * ex + ey * ey); this.bx[i] = this.ux[i] = d ? ex / d : 1; this.by[i] = this.uy[i] = d ? ey / d : 0; return i;
  }
  unit(k, own, x, y) {   // on the nearest free place
    const t = T[I[k]]; let X = x, Y = y;
    if (t.cls !== 3) { const id = this.comps(t.cls)[(y | 0) * this.w + (x | 0)]; for (const [a, b] of NEAR) { const u = (x | 0) + a, v = (y | 0) + b; if (u < 0 || v < 0 || u >= this.w || v >= this.h) continue; const n = v * this.w + u; if (!this.mask[t.cls][n] || (id && this.comps(t.cls)[n] !== id)) continue; let full = false; for (let j = 0; j < this.top && !full; j++) if (this.on[j] && !T[this.type[j]].b && T[this.type[j]].cls !== 3 && Math.abs(this.x[j] - u - .5) < .7 && Math.abs(this.y[j] - v - .5) < .7) full = true; if (!full) { X = u + .5; Y = v + .5; break; } } }
    const i = this.add(k, own, X, Y); if (i < 0) return i; if (t.load) this.ord[i] = DIG; if (t.bomb) this.load[i] = 1; if (own >= 0) { const s = this.P[own].st; s.made++; s.by[k] = (s.by[k] || 0) + 1; this.P[own].n++; } return i;
  }
  house(k, own, x, y, done = true) {
    const t = T[I[k]], i = this.add(k, own, x + t.bw / 2, y + t.bh / 2); if (i < 0) return i; for (let b = 0; b < t.bh; b++) for (let a = 0; a < t.bw; a++) this.bld[(y + b) * this.w + x + a] = i + 1; this.remask(x, y, x + t.bw - 1, y + t.bh - 1);
    this.hx[i] = this.hy[i] = -1; this.ux[i] = 0; this.uy[i] = 1; if (own >= 0) { const m = this.nearOre(this.x[i], this.y[i]), ex = this.w / 2 - this.x[i], ey = this.h / 2 - this.y[i], d = Math.sqrt(ex * ex + ey * ey) || 1; this.ux[i] = ex / d; this.uy[i] = ey / d; }
    if (!done) { this.prog[i] = 0; this.hp[i] = t.hp * .1; this.sh[i] = 0; } else if (own >= 0) this.P[own].st.houses++; return i;
  }
  gone(i) {   // take it off the map
    const t = T[this.type[i]]; this.on[i] = 0; this.ser[i] = 0; this.freed.push(i); delete this.que[i]; delete this.oq[i]; if (t.load) this.unclaim(i); else if (!t.b && this.own[i] >= 0) this.P[this.own[i]].n--;
    if (t.b) { const x = Math.round(this.x[i] - t.bw / 2), y = Math.round(this.y[i] - t.bh / 2); for (let b = 0; b < t.bh; b++) for (let a = 0; a < t.bw; a++) this.bld[(y + b) * this.w + x + a] = 0; this.remask(x, y, x + t.bw - 1, y + t.bh - 1); }
  }
  kill(i, p = -1, by = -1) {
    if (!this.on[i]) return; const t = T[this.type[i]], o = this.own[i]; this.emit({ e: 'die', i, k: t.key, own: o, x: this.x[i], y: this.y[i], bx: this.bx[i], by: this.by[i] });
    if (o >= 0) { this.P[o].st[t.b ? 'razedOwn' : 'lost'] = (this.P[o].st[t.b ? 'razedOwn' : 'lost'] || 0) + 1; } if (p >= 0 && p !== o) { this.P[p].st[t.b ? 'razed' : 'kills']++; if (by >= 0 && this.on[by] && !T[this.type[by]].b) { this.xp[by] += t.cost; const c = T[this.type[by]].cost, r = this.xp[by] > c * 7 ? 3 : this.xp[by] > c * 3 ? 2 : this.xp[by] > c ? 1 : 0; if (r > this.rank[by]) { this.rank[by] = r; this.emit({ e: 'rank', i: by, own: p, r }); } } }
    this.gone(i);
  }
  // ---- damage
  hurt(j, dmg, k, p, by) {
    if (!this.on[j]) return; const t = T[this.type[j]], o = this.own[j]; let d = dmg * HIT[k][t.armor]; if (d <= 0) return; if (o >= 0) d /= this.P[o].mods.arm; d /= 1 + .08 * this.rank[j]; if (this.cfg.easy && o >= 0 && this.P[o].human) d *= this.cfg.easy;
    this.hurtT[j] = this.tick; this.by1[j] = by; if (this.sh[j] > 0) { const a = Math.min(this.sh[j], d); this.sh[j] -= a; d -= a; } this.hp[j] -= d;
    if (o >= 0 && by >= 0) {
      const P = this.P[o]; if (t.b || t.load) { if (!P.alarm || this.tick - P.alarm.t > 160) this.emit({ e: 'alarm', own: o, x: this.x[j], y: this.y[j], k: t.key }); P.alarm = { x: this.x[j], y: this.y[j], t: this.tick, by }; }
      if (t.load && this.ord[j] === DIG && this.st[j] < 3 && this.nearHouse(o, 'refinery', j) >= 0) { this.unclaim(j); this.st[j] = 3; }   // a truck that is shot at runs home
      if (t.w && !t.b && !t.bomb && this.ord[j] === IDLE && this.tgt[j] < 0 && this.on[by] && this.canHit(j, by) && this.foe(j, by)) { this.tgt[j] = by; this.tser[j] = this.ser[by]; this.st[j] = 1; }   // idle units go after whoever shoots them
    }
    if (this.hp[j] <= 0) this.kill(j, p, by);
  }
  blast(x, y, r, dmg, k, p, by, up) {   // hurts everything of the enemy in a circle, less at the edge
    const list = []; this.around(x, y, r + 1.6, j => { if (this.own[j] >= 0 && this.P[this.own[j]].team === (p >= 0 ? this.P[p].team : -1)) return; if ((T[this.type[j]].cls === 3) !== !!up) return; const t = T[this.type[j]]; let ex = Math.abs(this.x[j] - x), ey = Math.abs(this.y[j] - y), d; if (t.b) { ex = Math.max(0, ex - t.bw / 2); ey = Math.max(0, ey - t.bh / 2); d = Math.sqrt(ex * ex + ey * ey); } else d = Math.max(0, Math.sqrt(ex * ex + ey * ey) - t.r * .6); if (d < r && (this.own[j] >= 0)) list.push(j, d); });
    for (let n = 0; n < list.length; n += 2) this.hurt(list[n], dmg * (1 - .55 * list[n + 1] / r), k, p, by);
  }
  grid() { const { head, nxt, gw } = this; head.fill(-1); for (let i = this.top - 1; i >= 0; i--) if (this.on[i]) { const c = (this.y[i] >> 1) * gw + (this.x[i] >> 1); nxt[i] = head[c]; head[c] = i; } }
  around(x, y, r, fn) { const { gw, gh, head, nxt } = this, a = Math.max(0, (x - r) >> 1), b = Math.min(gw - 1, (x + r) >> 1), c = Math.max(0, (y - r) >> 1), d = Math.min(gh - 1, (y + r) >> 1); for (let v = c; v <= d; v++) for (let u = a; u <= b; u++) for (let j = head[v * gw + u]; j >= 0; j = nxt[j]) if (this.on[j]) fn(j); }
  // ---- fighting
  canHit(i, j) { const w = T[this.type[i]].w, t = T[this.type[j]]; return !!w && (t.cls === 3 ? w.air > 0 : w.air < 2); }
  reach(i, j) { const w = T[this.type[i]].w, o = this.own[i]; return w.reach + (o >= 0 ? this.P[o].mods.reach : 0) + (T[this.type[i]].cls !== 3 && T[this.type[j]].cls !== 3 && this.high(i) > this.high(j) + .4 ? 1 : 0); }   // from high ground you shoot further
  look(i, extra) {   // the best enemy to shoot at
    const t = T[this.type[i]], w = t.w, o = this.own[i]; if (o < 0) return -1; const team = this.P[o].team, h = HIT[w.k], R = w.reach + this.P[o].mods.reach + extra; let best = -1, bs = 1e9;
    this.around(this.x[i], this.y[i], R + 2, j => {
      const q = this.own[j]; if (q < 0 || this.P[q].team === team) return; const u = T[this.type[j]]; if (u.cls === 3 ? !w.air : w.air === 2) return; if (!this.sees(team, j)) return; const g = this.gap(i, j); if (g > R || (w.min && g < w.min)) return;
      const s = g + (u.w ? 0 : u.b ? 7 : 3) - h[u.armor] * 2.5 + (this.hp[j] + this.sh[j]) / (u.hp + u.sh) + (g > w.reach ? 3 : 0); if (s < bs) { bs = s; best = j; }
    }); return best;
  }
  valid(i, j) { if (!this.on[j] || this.ser[j] !== this.tser[i] || !this.foe(i, j) || !this.canHit(i, j)) return false; const team = this.P[this.own[i]].team; return this.sees(team, j) || (T[this.type[j]].b && this.ord[i] === ATTACK); }
  turn(A, C, i, tx, ty, r) { const ax = A[i], ay = C[i], dot = ax * tx + ay * ty, cr = ax * ty - ay * tx, c = 1 - r * r / 2 + r * r * r * r / 24, s = r - r * r * r / 6; if (dot >= c) { A[i] = tx; C[i] = ty; return 1; } const g = cr >= 0 ? s : -s, nx = ax * c - ay * g, ny = ax * g + ay * c, l = Math.sqrt(nx * nx + ny * ny); A[i] = nx / l; C[i] = ny / l; return dot; }
  aim(i, j, t) {   // turn to the enemy and shoot when it's in front of the gun
    let ex = this.x[j] - this.x[i], ey = this.y[j] - this.y[i]; const d = Math.sqrt(ex * ex + ey * ey) || 1; ex /= d; ey /= d; let a; if (t.tur) a = this.turn(this.ux, this.uy, i, ex, ey, t.tur); else { a = this.turn(this.bx, this.by, i, ex, ey, t.turn * 1.4); this.ux[i] = this.bx[i]; this.uy[i] = this.by[i]; }
    if (a < .97) return; const w = t.w;
    if (this.bl[i] > 0) { if (this.cd[i] <= 0) { this.fire(i, j, t); this.bl[i]--; this.cd[i] = this.bl[i] ? 4 : w.gap; } } else if (this.cd[i] <= 0) { this.fire(i, j, t); if (w.n > 1) { this.bl[i] = w.n - 1; this.cd[i] = 4; } else this.cd[i] = w.gap; }
  }
  fire(i, j, t) {
    const w = t.w, p = this.own[i], M = this.P[p].mods, h = t.cls !== 3 && T[this.type[j]].cls !== 3 && this.high(i) > this.high(j) + .4; let dmg = w.dmg * M.dmg * (1 + .1 * this.rank[i]) * (h ? 1.2 : 1); this.rev[i] = this.tick + 24;
    const x0 = this.x[i] + this.ux[i] * t.r, y0 = this.y[i] + this.uy[i] * t.r; let x1 = this.x[j], y1 = this.y[j];
    if (w.ramp) { this.heat[i] = this.tm[i] === this.ser[j] ? Math.min(w.ramp, this.heat[i] + .06) : 1; this.tm[i] = this.ser[j]; dmg *= this.heat[i]; }
    if (w.fly) { const ex = x1 - x0, ey = y1 - y0, d = Math.sqrt(ex * ex + ey * ey); if (w.miss) { x1 += (this.rnd() - .5) * 2 * w.miss; y1 += (this.rnd() - .5) * 2 * w.miss; } this.shots.push({ x: x0, y: y0, x0, y0, tx: x1, ty: y1, j: w.lob || t.bomb ? -1 : j, s: this.ser[j], v: w.fly, dmg, k: w.k, r: w.spl, p, i, fx: w.fx, t: 0, n: Math.max(1, d / w.fly), b: t.bomb ? 12 : 0 }); this.emit({ e: 'shot', fx: w.fx, i, x0, y0, x1, y1, own: p }); return; }
    this.emit({ e: 'shot', fx: w.fx, i, j, x0, y0, x1, y1, own: p, heat: this.heat[i] });
    if (w.chain) { let a = j, d = dmg, X = x0, Y = y0; const hit = []; for (let n = 0; n < w.chain && a >= 0; n++) { hit.push(a); const ax = this.x[a], ay = this.y[a]; if (n) this.emit({ e: 'shot', fx: 'arc', i, j: a, x0: X, y0: Y, x1: ax, y1: ay, own: p, jump: 1 }); this.hurt(a, d, w.k, p, i); d *= .8; X = ax; Y = ay; a = -1; let bd = 2.6 * 2.6; this.around(X, Y, 2.6, q => { if (hit.includes(q) || this.own[q] < 0 || this.P[this.own[q]].team === this.P[p].team || T[this.type[q]].b) return; const ex = this.x[q] - X, ey = this.y[q] - Y, e = ex * ex + ey * ey; if (e < bd) { bd = e; a = q; } }); } }
    else if (w.spl) this.blast(x1, y1, w.spl, dmg, w.k, p, i, T[this.type[j]].cls === 3); else this.hurt(j, dmg, w.k, p, i);
  }
  fly() {   // shots in the air
    for (let n = this.shots.length - 1; n >= 0; n--) {
      const s = this.shots[n]; s.t++; if (s.j >= 0) { if (this.on[s.j] && this.ser[s.j] === s.s) { s.tx = this.x[s.j]; s.ty = this.y[s.j]; } else s.j = -1; }
      const ex = s.tx - s.x, ey = s.ty - s.y, d = Math.sqrt(ex * ex + ey * ey); if (s.b > 0) { s.b--; s.x += ex * .15; s.y += ey * .15; if (s.b) continue; } else if (d > s.v) { s.x += ex / d * s.v; s.y += ey / d * s.v; continue; }
      this.emit({ e: 'hit', fx: s.fx, x: s.tx, y: s.ty, r: s.r, j: s.j }); if (s.r) this.blast(s.tx, s.ty, s.r, s.dmg, s.k, s.p, s.i); else if (s.j >= 0) this.hurt(s.j, s.dmg, s.k, s.p, s.i); this.shots[n] = this.shots[this.shots.length - 1]; this.shots.pop();
    }
  }
  powers() {   // what comes from the sky
    for (let n = this.sky.length - 1; n >= 0; n--) { const s = this.sky[n]; s.t++; let end = false;
      if (s.k === 'strike') { if (s.t >= 34 && (s.t - 34) % 5 === 0) { const k = (s.t - 34) / 5, x = s.x + s.dx * (k - 2) * 1.5, y = s.y + s.dy * (k - 2) * 1.5; this.emit({ e: 'hit', fx: 'bomb', x, y, r: 2.2 }); this.blast(x, y, 2.2, 250, 'bomb', s.p, -1); end = k >= 4; } }
      else { if (s.t > 20 && s.t % 4 === 0) { this.blast(s.x, s.y, 1.9, 34, 'bomb', s.p, -1); let bx = 0, by = 0, bd = 36; this.around(s.x, s.y, 6, j => { if (this.own[j] < 0 || this.P[this.own[j]].team === this.P[s.p].team || T[this.type[j]].cls === 3) return; const ex = this.x[j] - s.x, ey = this.y[j] - s.y, d = ex * ex + ey * ey; if (d < bd) { bd = d; bx = ex; by = ey; } }); if (bd > .1 && bd < 36) { const d = Math.sqrt(bd); s.x += bx / d * .16; s.y += by / d * .16; } } end = s.t >= 124; }
      if (end) this.sky.splice(n, 1);
    }
    for (let n = this.scans.length - 1; n >= 0; n--) if (this.scans[n].till < this.tick) this.scans.splice(n, 1);
  }
  // ---- what every unit does in a step
  brain(i) {
    const t = T[this.type[i]], w = t.w, tick = this.tick, o0 = this.ord[i]; this.go1[i] = 0; if (this.cd[i] > 0) this.cd[i]--;
    if (t.b) { if (!w || this.own[i] < 0 || this.prog[i] < 1) return; if (this.P[this.own[i]].low && tick & 1 && this.cd[i] > 0) this.cd[i]++; let j = this.tgt[i]; if (j >= 0 && (!this.valid(i, j) || this.gap(i, j) > this.reach(i, j) || (w.min && this.gap(i, j) < w.min))) j = this.tgt[i] = -1; if (j < 0 && (tick + i) % 6 === 0) { j = this.look(i, 1); if (j >= 0 && this.gap(i, j) > this.reach(i, j)) j = -1; this.tgt[i] = j; if (j >= 0) this.tser[i] = this.ser[j]; } if (j >= 0) this.aim(i, j, t); return; }
    if (t.heal && (tick + i) % 10 === 0) this.nurse(i, t);
    if (o0 === DIG) return this.truck(i, t); if (o0 === TAKE) return this.take(i); if (t.bomb) return this.bomber(i, t);
    if (!w) { if (o0 === MOVE || o0 === FIGHT) this.goOn(i); else if (t.load && ++this.tm[i] > 240) { this.ord[i] = DIG; this.st[i] = 0; } else if (t.heal && this.spot[i] > 0) { const j = this.spot[i] - 1; if (this.on[j] && this.gap(i, j) > 1.5) this.walk(i, this.x[j], this.y[j]); } return; }
    let j = this.tgt[i];
    if (j >= 0 && !this.valid(i, j)) { if (o0 === ATTACK) { if (this.on[j] && this.ser[j] === this.tser[i] && this.foe(i, j)) { if (t.cls === 3 && T[this.type[j]].b) { this.walk(i, this.x[j], this.y[j]); return; } /* (aircraft fly on to a house they can't see yet) */ this.ord[i] = FIGHT; this.gx[i] = this.x[j]; this.gy[i] = this.y[j]; } else this.next(i); } j = this.tgt[i] = -1; }
    if (o0 === ATTACK && j >= 0 && t.cls !== 3 && (tick + i) % 8 === 0) { const q = T[this.type[j]]; if (q.b && !q.w) { const n = this.look(i, 0); if (n >= 0 && n !== j && T[this.type[n]].w) { this.ord[i] = FIGHT; this.gx[i] = this.x[j]; this.gy[i] = this.y[j]; this.tgt[i] = j = n; this.tser[i] = this.ser[n]; } } }   // sent to a house, but somebody guards it: the guards first
    const o = this.ord[i];
    if (o !== ATTACK && (tick + i) % 8 === 0 && (j < 0 || this.gap(i, j) > this.reach(i, j) || (tick + i) % 32 === 0)) { const n = this.look(i, o === MOVE || o === HOLD ? 0 : 2.4); if (n >= 0) { j = this.tgt[i] = n; this.tser[i] = this.ser[n]; } }
    if (j >= 0) {
      const d = this.gap(i, j), R = this.reach(i, j), near = w.min && d < w.min;
      if (d <= R && !near) { if (o === MOVE) { this.goOn(i); if (t.tur || t.cls === 3) this.aim(i, j, t); } else { this.aim(i, j, t); if (t.cls === 3 && d > R * .75 && o !== HOLD) this.walk(i, this.x[j], this.y[j]); } return; }
      if (o === MOVE) return this.goOn(i); if (o === HOLD) return;
      if (o === IDLE) { const ex = this.x[i] - this.hx[i], ey = this.y[i] - this.hy[i]; if (near || ex * ex + ey * ey > 81) { this.tgt[i] = -1; } else { this.st[i] = 1; this.walk(i, this.x[j], this.y[j]); return; } }
      else if (near) { if (o === ATTACK) this.next(i); this.tgt[i] = -1; if (o === FIGHT) this.goOn(i); return; }
      else if (o === FIGHT && d > R + 4.5) this.tgt[i] = -1; else { this.walk(i, this.x[j], this.y[j]); return; }
    } else if (t.tur) this.turn(this.ux, this.uy, i, this.bx[i], this.by[i], t.tur * .6);
    if (this.ord[i] === MOVE || this.ord[i] === FIGHT) this.goOn(i); else if (this.ord[i] === IDLE && this.st[i]) { if (this.walk(i, this.hx[i], this.hy[i]) < .5 || this.stk[i] > 14) { this.st[i] = 0; this.hx[i] = this.x[i]; this.hy[i] = this.y[i]; this.stk[i] = 0; } }
  }
  goOn(i) { const d = this.walk(i, this.gx[i], this.gy[i]); if (d < .14 || (this.stk[i] > 10 && d < 1.8) || (this.stk[i] > 40 && d < 5) || this.stk[i] > 160) this.next(i); }
  next(i) { this.stk[i] = 0; const q = this.oq[i]; if (q && q.length) { const o = q.shift(); this.ord[i] = o.o; this.gx[i] = o.x; this.gy[i] = o.y; this.tgt[i] = -1; if (!q.length) delete this.oq[i]; return; } this.ord[i] = IDLE; this.st[i] = 0; this.tm[i] = 0; this.tgt[i] = -1; this.hx[i] = this.x[i]; this.hy[i] = this.y[i]; }
  nurse(i, t) {   // repair trucks and shield rings
    const h = t.heal, o = this.own[i], team = this.P[o].team; let n = 0, far = -1, fd = 81; this.around(this.x[i], this.y[i], 9, j => { if (j === i || this.own[j] < 0 || this.P[this.own[j]].team !== team) return; const u = T[this.type[j]]; if (this.prog[j] < 1 || (u.b && !h.hp)) return; const need = h.hp ? this.hp[j] < u.hp : this.sh[j] < this.maxSh(j); if (!need) return; const g = this.gap(i, j); if (g < h.r) { if (n < 5) { n++; if (h.hp) this.hp[j] = Math.min(u.hp, this.hp[j] + h.hp * (u.b ? .7 : 1)); else this.sh[j] = Math.min(this.maxSh(j), this.sh[j] + h.sh); } } else if (!u.b && u.cls !== 3 && g * g < fd) { fd = g * g; far = j; } });
    this.st[i] = n; if (n) this.emit({ e: 'heal', i, own: o }); if (this.ord[i] === IDLE) this.spot[i] = n ? 0 : far + 1;
  }
  bomber(i, t) {
    const o = this.ord[i]; let j = this.tgt[i]; if (j >= 0 && !this.valid(i, j)) { j = this.tgt[i] = -1; if (o === ATTACK) this.next(i); }
    if (o === LOAD || !this.load[i]) { if (o !== LOAD) { this.ord[i] = LOAD; this.tm[i] = 0; } let b = this.nearHouse(this.own[i], 'airfield', i); const slow = b < 0; if (slow) b = this.nearHouse(this.own[i], 'hq', i); if (b < 0) { this.st[i] = 0; return; } const k = i % 3 - 1; if (this.walk(i, this.x[b] + k * .9, this.y[b] + .1) < 1.1) { this.st[i] = 1; this.hp[i] = Math.min(t.hp, this.hp[i] + t.hp * .004); if (++this.tm[i] > (slow ? 360 : 150)) { this.load[i] = 1; this.st[i] = 0; const s = this.spot[i] - 1; this.spot[i] = 0; if (s >= 0 && this.on[s] && this.ser[s] === this.tser[i] && T[this.type[s]].b) { this.ord[i] = ATTACK; this.tgt[i] = s; } else { this.ord[i] = IDLE; this.hx[i] = this.x[i]; this.hy[i] = this.y[i]; } this.emit({ e: 'loaded', i, own: this.own[i] }); } } else this.st[i] = 0; return; }
    if (o === FIGHT && j < 0 && (this.tick + i) % 8 === 0) { j = this.look(i, 6); if (j >= 0) { this.tgt[i] = j; this.tser[i] = this.ser[j]; } }
    if (j >= 0 && (o === ATTACK || o === FIGHT)) { this.walk(i, this.x[j], this.y[j]); this.slow[i] = 1; if (this.gap(i, j) < .45) { this.fire(i, j, t); this.load[i] = 0; this.spot[i] = o === ATTACK ? j + 1 : 0; this.ord[i] = LOAD; this.tm[i] = 0; } return; }
    if (o === MOVE || o === FIGHT) this.goOn(i);
  }
  nearHouse(p, role, i) { let b = -1, bd = 1e9; for (let j = 0; j < this.top; j++) if (this.on[j] && this.own[j] === p && this.prog[j] >= 1 && T[this.type[j]].role === role) { const ex = this.x[j] - this.x[i], ey = this.y[j] - this.y[i], d = ex * ex + ey * ey; if (d < bd) { bd = d; b = j; } } return b; }
  // Trucks: 0 look for ore, 1 drive there, 2 dig, 3 drive home, 4 unload
  unclaim(i) { const n = this.spot[i] - 1; if (n >= 0 && this.claim[n] === i + 1) this.claim[n] = 0; this.spot[i] = 0; }
  truck(i, t) {
    const P = this.P[this.own[i]], w = this.w, n = this.spot[i] - 1; let cap = Math.round(t.load * P.mods.load); if (n >= 0 && this.gem[n]) cap *= 2;
    switch (this.st[i]) {
      case 0: if (this.load[i] >= cap * .6) { this.st[i] = 3; break; } if (this.tm[i] > 0) { this.tm[i]--; break; } { const s = this.findOre(i, t); if (s < 0) { if (this.load[i]) this.st[i] = 3; else this.tm[i] = 40; } else { this.claim[s] = i + 1; this.spot[i] = s + 1; this.st[i] = 1; this.stk[i] = 0; } } break;
      case 1: if (!this.ore[n] || this.claim[n] !== i + 1) { this.unclaim(i); this.st[i] = 0; break; } if (this.walk(i, n % w + .5, (n / w | 0) + .5) < .4 || (this.stk[i] > 20 && this.gap(i, i) > -9 && Math.abs(this.x[i] - n % w - .5) + Math.abs(this.y[i] - (n / w | 0) - .5) < 1.6)) { this.st[i] = 2; this.tm[i] = 0; } else if (this.stk[i] > 80) { this.unclaim(i); this.st[i] = 0; this.stk[i] = 0; this.tm[i] = 10; } break;
      case 2: if (++this.tm[i] % 10 === 0) { const a = Math.min(20, this.ore[n], Math.ceil((cap - this.load[i]) / (1 + this.gem[n]))); this.ore[n] -= a; this.load[i] += a * (1 + this.gem[n]); this.emit({ e: 'dig', i, n }); if (this.load[i] >= cap) { this.unclaim(i); this.st[i] = 3; } else if (!this.ore[n]) { this.unclaim(i); this.st[i] = 0; this.tm[i] = 0; } } break;
      case 3: { const b = this.nearHouse(this.own[i], 'refinery', i); if (b < 0) break; if (this.gap(i, b) < .85) { this.st[i] = 4; this.tm[i] = 22; } else this.walk(i, this.x[b], this.y[b]); break; }
      case 4: if (--this.tm[i] <= 0) { P.money += this.load[i]; P.st.dug += this.load[i]; this.emit({ e: 'cash', i, own: this.own[i], x: this.x[i], y: this.y[i], n: this.load[i] }); this.load[i] = 0; this.st[i] = 0; this.tm[i] = 0; }
    }
  }
  findOre(i, t) {
    const hint = this.gx[i] !== this.hx[i] || this.gy[i] !== this.hy[i], b = hint ? -1 : this.nearHouse(this.own[i], 'refinery', i), x = hint ? this.gx[i] : b >= 0 ? this.x[b] : this.x[i], y = hint ? this.gy[i] : b >= 0 ? this.y[b] : this.y[i], c = this.comps(t.cls), id = c[this.tile(i)], v = this.vis[this.P[this.own[i]].team], w = this.w; let best = -1, bd = 1e9;
    for (const n of this.oreT) { if (!this.ore[n] || (this.claim[n] && this.claim[n] !== i + 1) || c[n] !== id || !v[n]) continue; const X = n % w + .5, Y = (n / w | 0) + .5, a = Math.sqrt((X - x) * (X - x) + (Y - y) * (Y - y)), e = Math.sqrt((X - this.x[i]) * (X - this.x[i]) + (Y - this.y[i]) * (Y - this.y[i])), d = a * 1.4 + e * .6 - (this.gem[n] ? 4 : 0); if (d < bd) { bd = d; best = n; } } return best;
  }
  take(i) {   // engineers
    const j = this.spot[i] - 1; if (j < 0 || !this.on[j] || this.ser[j] !== this.tser[i] || (this.own[j] >= 0 && !this.foe(i, j))) { this.next(i); return; } if (this.gap(i, j) > .95) { this.tm[i] = 0; if (this.walk(i, this.x[j], this.y[j]) && this.stk[i] > 160) this.next(i); return; }
    if (++this.tm[i] === 1) this.emit({ e: 'taking', i, j, own: this.own[i] }); if (this.tm[i] < (T[this.type[j]].role === 'hq' ? 160 : 80)) return; const p = this.own[i], old = this.own[j]; this.own[j] = p; delete this.que[j]; this.st[j] = this.tm[j] = 0; this.hx[j] = -1; this.fix[j] = 0; this.emit({ e: 'taken', j, own: p, old, k: T[this.type[j]].key, x: this.x[j], y: this.y[j] }); this.gone(i); this.count(p); if (old >= 0) this.count(old);
  }
  // ---- moving everybody one step, without driving through each other or through walls
  move() {
    const { x, y, bx, by, on, type, qx, qy, top, w } = this;
    for (let i = 0; i < top; i++) {
      if (!on[i]) continue; this.px[i] = x[i]; this.py[i] = y[i]; qx[i] = qy[i] = 0; const t = T[type[i]]; if (t.b) continue; let wx = 0, wy = 0;
      if (this.go1[i] && (this.dx[i] || this.dy[i])) { let v = t.v / TPS * this.P[this.own[i]].mods.v * this.spd[i] * this.slow[i]; const a = this.turn(bx, by, i, this.dx[i], this.dy[i], t.turn); if (t.cls === 1 || !t.armor) { wx = this.dx[i] * v; wy = this.dy[i] * v; } else { v *= Math.max(0, (a - .3) / .7); wx = bx[i] * v; wy = by[i] * v; } if (!t.tur) { this.ux[i] = bx[i]; this.uy[i] = by[i]; } }
      const k = t.cls === 1 ? .16 : t.cls === 3 ? .1 : .4; this.vx[i] += (wx - this.vx[i]) * k; this.vy[i] += (wy - this.vy[i]) * k; qx[i] = this.vx[i]; qy[i] = this.vy[i];
    }
    const { gw, gh, head, nxt } = this;
    for (let i = 0; i < top; i++) {
      if (!on[i]) continue; const t = T[type[i]]; if (t.b) continue; const cx = x[i] >> 1, cy = y[i] >> 1, m1 = t.r * t.r * (this.go1[i] ? 1 : this.tgt[i] >= 0 ? 2.5 : .7);
      for (let v = cy > 0 ? cy - 1 : 0; v <= cy + 1 && v < gh; v++) for (let u = cx > 0 ? cx - 1 : 0; u <= cx + 1 && u < gw; u++) for (let j = head[v * gw + u]; j >= 0; j = nxt[j]) {
        if (j <= i || !on[j]) continue; const s = T[type[j]]; if (s.b || (t.cls === 3) !== (s.cls === 3)) continue; let ax = x[i] - x[j], ay = y[i] - y[j]; const rr = t.r + s.r, d2 = ax * ax + ay * ay; if (d2 >= rr * rr || (t.load && s.load && this.own[i] === this.own[j])) continue;
        let d = Math.sqrt(d2); if (d < 1e-3) { ax = ((i * 7 + j * 3) % 5 - 2) * .01 + .003; ay = ((i * 3 + j * 5) % 5 - 2) * .01 - .004; d = Math.sqrt(ax * ax + ay * ay); }
        const m2 = s.r * s.r * (this.go1[j] ? 1 : this.tgt[j] >= 0 ? 2.5 : .7), o = Math.min(.12, (rr - d) * .35) / d, a = m2 / (m1 + m2); qx[i] += ax * o * a * 1.6; qy[i] += ay * o * a * 1.6; qx[j] -= ax * o * (1 - a) * 1.6; qy[j] -= ay * o * (1 - a) * 1.6;
        if (this.go1[i] && this.go1[j] && bx[i] * bx[j] + by[i] * by[j] < 0) { qx[i] -= by[i] * .02; qy[i] += bx[i] * .02; qx[j] -= by[j] * .02; qy[j] += bx[j] * .02; }   // both turn a little to the same side when they meet
      }
    }
    for (let i = 0; i < top; i++) {
      if (!on[i]) continue; const t = T[type[i]]; if (t.b) continue; let mx = qx[i], my = qy[i]; const X = x[i], Y = y[i];
      if (t.cls === 3) { x[i] = Math.min(w - .5, Math.max(.5, X + mx)); y[i] = Math.min(this.h - .5, Math.max(.5, Y + my)); continue; }
      const m = this.mask[t.cls], n = (Y | 0) * w + (X | 0), k = m[n]; if (k) { const fx = X - (X | 0), fy = Y - (Y | 0), e = Math.min(.34, t.r); if (fx < e && !(k >> 4 & 1)) mx += (e - fx) * .2; if (fx > 1 - e && !(k & 1)) mx -= (fx - 1 + e) * .2; if (fy < e && !(k >> 6 & 1)) my += (e - fy) * .2; if (fy > 1 - e && !(k >> 2 & 1)) my -= (fy - 1 + e) * .2; }   // keep a little away from walls
      if (!mx && !my) continue; let nx = Math.min(w - .3, Math.max(.3, X + mx)), ny = Math.min(this.h - .3, Math.max(.3, Y + my));
      if (k) { const ok = (a, b) => { const p = a | 0, q = b | 0; return (p === (X | 0) && q === (Y | 0)) || (k >> WAY[(q - (Y | 0) + 1) * 3 + p - (X | 0) + 1] & 1); }; if (!ok(nx, ny)) { if (ok(nx, Y)) ny = Y; else if (ok(X, ny)) nx = X; else { nx = X; ny = Y; } } }
      x[i] = nx; y[i] = ny; if (this.go1[i]) { const ex = nx - X, ey = ny - Y, v = t.v / TPS; this.stk[i] = ex * ex + ey * ey < v * v * .12 ? this.stk[i] + 1 : Math.max(0, this.stk[i] - 2); }
    }
  }
  // ---- buildings: growing, making things, repairs
  houses() {
    const tick = this.tick;
    for (let i = 0; i < this.top; i++) {
      if (!this.on[i]) continue; const t = T[this.type[i]], o = this.own[i];
      if (t.sh && (tick + i) % 5 === 0 && this.prog[i] >= 1) { const m = this.maxSh(i); if (this.sh[i] < m && tick - this.hurtT[i] > (o >= 0 ? this.P[o].mods.wait : 100)) this.sh[i] = Math.min(m, this.sh[i] + m * .016); }
      if (!t.b || o < 0) continue; const P = this.P[o];
      if (this.prog[i] < 1) { const d = 1 / (t.secs * TPS) * (P.low ? .6 : 1); this.prog[i] += d; this.hp[i] = Math.min(t.hp, this.hp[i] + t.hp * .9 * d); if (this.prog[i] >= 1) { this.prog[i] = 1; P.st.houses++; this.count(o); this.emit({ e: 'built', i, own: o, k: t.key, x: this.x[i], y: this.y[i] }); for (const k in POWERS) if (POWERS[k].needs === t.role && !(k in P.cool)) P.cool[k] = tick + (POWERS[k].wait * TPS * .3 | 0); if (t.free) this.unit(t.free, o, this.x[i], this.y[i] + t.bh / 2 + .6); } continue; }
      if (t.income && tick % 20 === 0) { P.money += t.income; P.st.dug += t.income; }
      if (this.fix[i] && tick % 10 === 0) { if (this.hp[i] >= t.hp) this.fix[i] = 0; else if (P.money >= 2) { P.money -= Math.ceil(t.cost * .004); this.hp[i] = Math.min(t.hp, this.hp[i] + t.hp * .012); } }
      const q = this.que[i]; if (!q || !q.length) continue; const k = q[0], up = k < 0 ? UPS[-1 - k] : null, u = up || T[k];
      if (!this.st[i]) { if (P.money < u.cost || (!up && P.n >= this.rules.cap)) continue; P.money -= u.cost; P.st.spent += u.cost; this.st[i] = 1; this.tm[i] = 0; }
      if (!P.low || tick & 1) this.tm[i]++; if (this.tm[i] < u.secs * TPS) continue; q.shift(); this.st[i] = this.tm[i] = 0; if (!q.length) delete this.que[i];
      if (up) { P.ups.push(up.key); for (const m in up.m) P.mods[m] = m === 'reach' ? P.mods[m] + up.m[m] : m === 'wait' ? up.m[m] : P.mods[m] * up.m[m]; this.emit({ e: 'up', own: o, k: up.key }); continue; }
      const n = this.unit(u.key, o, this.x[i], u.cls === 3 ? this.y[i] : this.y[i] + t.bh / 2 + .5); if (n < 0) continue; this.emit({ e: 'ready', i: n, own: o, k: u.key }); if (!u.load && this.hx[i] >= 0) this.go(o, [n], this.hx[i], this.hy[i], FIGHT); else if (!u.load && u.cls !== 3) this.go(o, [n], this.x[i] + (n % 5 - 2), this.y[i] + t.bh / 2 + 2 + n % 2, FIGHT);
    }
  }
  count(p) { const P = this.P[p], h = {}; let mk = 0, us = 0, n = 0, av = 0, tr = 0; for (let i = 0; i < this.top; i++) if (this.on[i] && this.own[i] === p) { const t = T[this.type[i]]; if (t.b) { if (this.prog[i] >= 1) { h[t.key] = (h[t.key] || 0) + 1; h[t.role] = (h[t.role] || 0) + 1; if (t.pow > 0) mk += t.pow; else us -= t.pow; } } else { n++; if (t.load) tr++; else av += t.cost; } } P.has = h; P.mk = mk; P.us = us; P.low = us > mk; P.n = n; P.av = av; P.tr = tr; }
  // Why can't I make this? '' = I can
  why(p, k) {
    const P = this.P[p], t = T[I[k]]; if (t.b) { if (t.side !== P.side) return 'Not yours'; if (!(P.has.hq || P.has.outpost || P.has.factory)) return 'Needs a ' + T[I['hq' + P.side]].name.toLowerCase(); if (t.needs && !P.has[t.needs]) return 'Needs: ' + T[I[t.needs + P.side]].name; return ''; }
    if (!P.has[t.at + t.side]) return 'Needs: ' + T[I[t.at + t.side]].name; if (t.needs && !P.has[t.needs]) return 'Needs: ' + T[I[t.needs + P.side]].name; if (this.rules.only && !this.rules.only.includes(k)) return 'Not in this mission';
    if (t.one) for (let i = 0; i < this.top; i++) if (this.on[i] && this.own[i] === p && (T[this.type[i]].one || (this.que[i] || []).some(q => q >= 0 && T[q].one))) return 'Only one giant at a time'; return '';
  }
  fits(p, k, x, y, free) {   // may this building stand here?
    const t = T[I[k]], { w, h } = this, team = this.P[p].team, v = this.vis[team]; if (x < 1 || y < 1 || x + t.bw > w - 1 || y + t.bh > h - 1) return false; const L = this.lv[y * w + x];
    for (let b = 0; b < t.bh; b++) for (let a = 0; a < t.bw; a++) { const n = (y + b) * w + x + a; if (this.g[n] || this.bld[n] || this.lv[n] !== L || this.ore[n] || (t.far && !free ? v[n] !== 2 : !v[n])) return false; }
    if (!t.w || t.bw > 1) for (let b = -1; b <= t.bh; b++) for (let a = -1; a <= t.bw; a++) { const j = this.bld[(y + b) * w + x + a] - 1; if (j >= 0 && T[this.type[j]].bw > 1) return false; }   // one tile stays free as a street
    const cx = x + t.bw / 2, cy = y + t.bh / 2; let near = !!free || !!t.far, bad = false;
    for (let j = 0; j < this.top && !bad; j++) { if (!this.on[j]) continue; const s = T[this.type[j]], ex = Math.abs(this.x[j] - cx), ey = Math.abs(this.y[j] - cy); if (s.b) { const d = Math.max(ex - (t.bw + s.bw) / 2, ey - (t.bh + s.bh) / 2); if (this.own[j] === p) { if (!near && this.prog[j] >= 1 && d <= s.near) near = true; } else if (t.far && this.own[j] >= 0 && this.P[this.own[j]].team !== team && d < 9) bad = true; } else if (s.cls !== 3 && ex < t.bw / 2 + .2 && ey < t.bh / 2 + .2 && this.own[j] !== p) bad = true; }
    return near && !bad;
  }
  find(p, k, x, y, R = 12, free) {   // the best free place near a point
    const t = T[I[k]], w = this.w; for (const [a, b, d] of NEAR) { if (d > R * R) break; const X = Math.round(x - t.bw / 2) + a, Y = Math.round(y - t.bh / 2) + b; if (!this.fits(p, k, X, Y, free)) continue; let bad = false; for (let v = -1; v <= t.bh && !bad; v++) for (let u = -1; u <= t.bw; u++) if (this.g[(Y + v) * w + X + u] === 4) { bad = true; break; } if (!bad) return [X, Y]; } return null;
  }
  // ---- commands. Everything players do comes through here, so a match can be written down and played again.
  spots(x, y, c, n, id) {
    const w = this.w, out = []; if (c === 3) { for (const [a, b] of NEAR) { if (out.length >= n) break; out.push([Math.min(w - 1, Math.max(1, x + a * 1.15)), Math.min(this.h - 1, Math.max(1, y + b * 1.15))]); } return out; }
    let g = (Math.min(this.h - 1, Math.max(0, y)) | 0) * w + (Math.min(w - 1, Math.max(0, x)) | 0); const d = this.comps(c); if (id && d[g] !== id) { g = this.nearest(g, c, id); x = g % w + .5; y = (g / w | 0) + .5; } if (n === 1) return [[x, y]];
    const mark = this.mark, m = this.mask[c], q = [g], s = ++this.marks; mark[g] = s; for (let a = 0; a < q.length && q.length < n * 1.7 + 8; a++) { const t = q[a]; for (let k = 0; k < 8; k++) if (m[t] >> k & 1) { const o = t + DY[k] * w + DX[k]; if (mark[o] !== s) { mark[o] = s; q.push(o); } } }
    return q.map(t => { const X = t % w + .5, Y = (t / w | 0) + .5; return [X, Y, (X - x) * (X - x) + (Y - y) * (Y - y), t]; }).sort((a, b) => a[2] - b[2] || a[3] - b[3]).slice(0, n);
  }
  go(p, ids, x, y, how, later) {   // everybody gets an own place around the goal: short guns in front, long guns behind
    let slow = 99; const by = [[], [], [], []]; for (const i of ids) { const t = T[this.type[i]]; by[t.cls].push(i); slow = Math.min(slow, t.v); }
    for (let c = 0; c < 4; c++) {
      const us = by[c]; if (!us.length) continue; const s = this.spots(x, y, c, us.length, c < 3 ? this.comps(c)[this.tile(us[0])] : 0); while (s.length < us.length) s.push(s[s.length - 1] || [x, y]); let mx = 0, my = 0; for (const i of us) { mx += this.x[i]; my += this.y[i]; } let ex = x - mx / us.length, ey = y - my / us.length; const d = Math.sqrt(ex * ex + ey * ey) || 1; ex /= d; ey /= d;
      const U = us.map(i => { const w = T[this.type[i]].w; return { i, k: w ? w.reach > 6.5 ? 1 : 0 : 1, f: this.x[i] * ex + this.y[i] * ey, s: this.y[i] * ex - this.x[i] * ey }; }).sort((a, b) => a.k - b.k || b.f - a.f || a.i - b.i), S = s.map((q, n) => ({ q, n, f: q[0] * ex + q[1] * ey, s: q[1] * ex - q[0] * ey })).sort((a, b) => b.f - a.f || a.n - b.n), row = Math.ceil(Math.sqrt(us.length));
      for (let a = 0; a < U.length; a += row) { const A = U.slice(a, a + row).sort((p, q) => p.s - q.s || p.i - q.i), C = S.slice(a, a + row).sort((p, q) => p.s - q.s || p.n - q.n); A.forEach((u, n) => { const i = u.i, [X, Y] = C[n].q; if (later && this.ord[i] !== IDLE) { (this.oq[i] = this.oq[i] || []).push({ o: how, x: X, y: Y }); return; } delete this.oq[i]; if (T[this.type[i]].load) this.unclaim(i); this.ord[i] = how; this.gx[i] = X; this.gy[i] = Y; this.tgt[i] = -1; this.st[i] = this.stk[i] = this.tm[i] = 0; this.dx[i] = this.dy[i] = 0; const v = T[this.type[i]].v; this.spd[i] = how === FIGHT && ids.length > 1 ? Math.min(1, Math.max(slow * 1.12 / v, .55)) : 1; }); }
    }
  }
  do(p, c) {
    const P = this.P[p]; if (!P || P.out || this.over) return false; const us = Array.isArray(c.u) ? c.u.filter(i => this.on[i] && this.own[i] === p && !T[this.type[i]].b) : [], mine = i => this.on[i] && this.own[i] === p && T[this.type[i]].b;
    switch (c.t) {
      case 'go': if (us.length && c.x >= 0 && c.y >= 0 && c.x < this.w && c.y < this.h) this.go(p, us, c.x, c.y, c.run ? MOVE : FIGHT, c.q); break;
      case 'hit': { const j = c.id; if (!this.on[j]) break; const rest = []; for (const i of us) { const t = T[this.type[i]]; if (this.own[j] >= 0 && this.foe(i, j) && this.canHit(i, j)) { delete this.oq[i]; this.ord[i] = t.bomb && !this.load[i] ? LOAD : ATTACK; this.tgt[i] = j; this.tser[i] = this.ser[j]; if (t.bomb && !this.load[i]) { this.spot[i] = j + 1; this.tgt[i] = -1; } this.stk[i] = 0; this.spd[i] = 1; } else if (t.take && T[this.type[j]].b) this.do(p, { t: 'take', u: [i], id: j }); else rest.push(i); } if (rest.length) this.go(p, rest, this.x[j], this.y[j], FIGHT); break; }
      case 'take': { const j = c.id; if (!this.on[j] || !T[this.type[j]].b) break; for (const i of us) if (T[this.type[i]].take) { delete this.oq[i]; this.ord[i] = TAKE; this.spot[i] = j + 1; this.tser[i] = this.ser[j]; this.tm[i] = this.stk[i] = 0; } break; }
      case 'dig': for (const i of us) if (T[this.type[i]].load) { delete this.oq[i]; this.unclaim(i); this.ord[i] = DIG; this.st[i] = c.home ? 3 : 0; this.tm[i] = 0; if (c.x >= 0) { this.gx[i] = c.x; this.gy[i] = c.y; } } break;
      case 'stop': for (const i of us) { delete this.oq[i]; if (T[this.type[i]].load) this.unclaim(i); this.ord[i] = c.hold ? HOLD : IDLE; this.tgt[i] = -1; this.st[i] = this.tm[i] = 0; this.hx[i] = this.x[i]; this.hy[i] = this.y[i]; } break;
      case 'build': { const t = T[I[c.k]]; if (!t || !t.b || this.why(p, c.k) || P.money < t.cost || !this.fits(p, c.k, c.x | 0, c.y | 0)) return false; P.money -= t.cost; P.st.spent += t.cost; const i = this.house(c.k, p, c.x | 0, c.y | 0, false); this.emit({ e: 'start', own: p, i, x: c.x, y: c.y }); return i; }
      case 'train': { const t = T[I[c.k]]; if (!t || t.b || this.why(p, c.k)) return false; let b = -1, bn = 9; for (let i = 0; i < this.top; i++) if (mine(i) && this.prog[i] >= 1 && T[this.type[i]].key === t.at + t.side) { const n = (this.que[i] || []).length; if (n < bn) { bn = n; b = i; } } if (b < 0) return false; (this.que[b] = this.que[b] || []).push(t.id); return true; }
      case 'drop': { const t = T[I[c.k]], u = c.up ? -1 - UPS.findIndex(q => q.key === c.up) : t ? t.id : 1e9; for (let i = this.top - 1; i >= 0; i--) if (mine(i) && this.que[i]) { const n = this.que[i].lastIndexOf(u); if (n < 0) continue; if (!n && this.st[i]) { const cost = u < 0 ? UPS[-1 - u].cost : t.cost; P.money += cost; P.st.spent -= cost; this.st[i] = this.tm[i] = 0; } this.que[i].splice(n, 1); if (!this.que[i].length) delete this.que[i]; return true; } return false; }
      case 'up': { const n = UPS.findIndex(q => q.key === c.k), u = UPS[n]; if (!u || u.side !== P.side || P.ups.includes(u.key)) return false; for (let i = 0; i < this.top; i++) if (mine(i) && (this.que[i] || []).includes(-1 - n)) return false; for (let i = 0; i < this.top; i++) if (mine(i) && this.prog[i] >= 1 && T[this.type[i]].role === 'lab' && (this.que[i] || []).length < 5) { (this.que[i] = this.que[i] || []).push(-1 - n); return true; } return false; }
      case 'sell': if (mine(c.id)) { const t = T[this.type[c.id]]; P.money += Math.round(t.cost * .5 * Math.min(1, this.hp[c.id] / t.hp)); this.emit({ e: 'sold', x: this.x[c.id], y: this.y[c.id], k: t.key, own: p }); this.gone(c.id); this.count(p); } break;
      case 'fix': if (mine(c.id)) this.fix[c.id] = this.fix[c.id] ? 0 : 1; break;
      case 'rally': for (let i = 0; i < this.top; i++) if (mine(i) && (c.id === undefined ? ['barracks', 'factory', 'airfield'].includes(T[this.type[i]].role) : i === c.id)) { this.hx[i] = c.x; this.hy[i] = c.y; } break;
      case 'pow': return this.power(p, c, us);
      case 'mode': { const m = OF.MODES && OF.MODES[this.cfg.mode]; if (m && m.cmd) m.cmd(this, p, c); break; }
      case 'quit': this.lose(p);
    } return true;
  }
  power(p, c, us) {
    const P = this.P[p], w = POWERS[c.k]; if (!w || (w.side >= 0 && w.side !== P.side) || !P.has[w.needs] || !(this.tick >= (P.cool[c.k] ?? 1e9)) || !(c.x >= 0 && c.y >= 0 && c.x < this.w && c.y < this.h)) return false; const { x, y } = c, team = P.team;
    if (c.k === 'scan') { this.scans.push({ team, x, y, r: w.r, till: this.tick + 200 }); this.look2(team); }
    if (c.k === 'fix') for (let i = 0; i < this.top; i++) if (this.on[i] && this.own[i] >= 0 && this.P[this.own[i]].team === team) { const ex = this.x[i] - x, ey = this.y[i] - y; if (ex * ex + ey * ey < w.r * w.r) this.hp[i] = Math.min(T[this.type[i]].hp, this.hp[i] + T[this.type[i]].hp * .5); }
    if (c.k === 'strike') { const s = this.map.starts[this.cfg.players[p].start ?? p] || [this.w / 2, this.h / 2]; let dx = x - s[0], dy = y - s[1]; const d = Math.sqrt(dx * dx + dy * dy) || 1; this.sky.push({ k: 'strike', p, x, y, dx: dx / d, dy: dy / d, t: 0 }); }
    if (c.k === 'ray') this.sky.push({ k: 'ray', p, x, y, t: 0 });
    if (c.k === 'blink') { const l = us.filter(i => !T[this.type[i]].load && T[this.type[i]].cls !== 3).slice(0, 14); if (!l.length || this.vis[team][(y | 0) * this.w + (x | 0)] !== 2) return false; for (const cls of [0, 1, 2]) { const k = l.filter(i => T[this.type[i]].cls === cls); if (!k.length) continue; const g = (y | 0) * this.w + (x | 0), id = this.comps(cls)[g] || this.comps(cls)[this.tile(k[0])]; this.spots(x, y, cls, k.length, id).forEach(([X, Y], n) => { const i = k[n]; this.emit({ e: 'jump', x: this.x[i], y: this.y[i], X, Y }); this.x[i] = this.px[i] = this.hx[i] = X; this.y[i] = this.py[i] = this.hy[i] = Y; this.ord[i] = IDLE; this.st[i] = 0; this.tgt[i] = -1; delete this.oq[i]; }); } this.grid(); }
    P.cool[c.k] = this.tick + w.wait * TPS; this.emit({ e: 'pow', k: c.k, own: p, x, y }); return true;
  }
  lose(p) { const P = this.P[p]; if (P.out) return; P.out = true; for (let i = 0; i < this.top; i++) if (this.on[i] && this.own[i] === p) this.kill(i); this.emit({ e: 'out', own: p }); this.judge(); }
  judge() {
    if (this.over || this.rules.judge === false) return; const live = new Set();
    this.P.forEach((P, p) => { if (P.out) return; let ok = false; for (let i = 0; i < this.top && !ok; i++) if (this.on[i] && this.own[i] === p) { const t = T[this.type[i]]; ok = t.b && !t.w && t.side >= 0; } if (ok) live.add(P.team); else { P.out = true; for (let i = 0; i < this.top; i++) if (this.on[i] && this.own[i] === p) this.kill(i); this.emit({ e: 'out', own: p }); } });
    if (live.size <= 1) this.end(live.size ? [...live][0] : -1);
  }
  end(team, why) { if (this.over) return; this.over = { team, tick: this.tick, why }; this.emit({ e: 'over', team, why }); }
  // ---- what a team can see: 0 = never seen, 1 = seen before, 2 = sees it now
  look2(team) {
    const v = this.vis[team], { w, h, lv, N } = this; for (let n = 0; n < N; n++) if (v[n] === 2) v[n] = 1;
    const eye = (X, Y, r, hi) => { const s = SPAN[r = Math.min(16, Math.round(r))]; for (let b = -r; b <= r; b++) { const y = Y + b; if (y < 0 || y >= h) continue; const k = s[b + r], a = Math.max(0, X - k), e = Math.min(w - 1, X + k); for (let n = y * w + a, z = y * w + e; n <= z; n++) if (lv[n] <= hi) v[n] = 2; } };
    for (let i = 0; i < this.top; i++) if (this.on[i] && this.own[i] >= 0 && this.P[this.own[i]].team === team) { const t = T[this.type[i]], n = this.tile(i); eye(this.x[i] | 0, this.y[i] | 0, this.prog[i] < 1 ? 3 : t.eye, t.cls === 3 || t.tall || t.cls === 2 ? 9 : lv[n] + (this.g[n] === 4 ? 1 : 0)); }
    for (const s of this.scans) if (s.team === team) eye(s.x | 0, s.y | 0, s.r, 9);
    const kn = this.kn[team]; for (let i = 0; i < this.top; i++) if (this.on[i] && T[this.type[i]].b) { if (v[this.tile(i)] === 2) kn[i] = this.ser[i]; }
  }
  knows(team, i) { return this.kn[team][i] === this.ser[i] || this.sees(team, i); }
  // ---- one step of the whole world
  step() {
    const t = ++this.tick; if (this.ev.length > 900) this.ev.length = 0;
    if (this.tape) while (this.tape.length && this.tape[0][0] <= t) { const [, p, c] = this.tape.shift(); this.do(p, c); }
    while (this.cmds.length) { const [p, c] = this.cmds.shift(); this.log.push([t, p, c]); this.do(p, c); }
    this.grid(); for (let p = 0; p < this.P.length; p++) { if (t % 10 === p) this.count(p); const A = this.P[p].ai; if (A && !this.P[p].out && !this.over && (t + p * 7) % A.every === 0) OF.think(this, p); }
    const mode = OF.MODES && OF.MODES[this.cfg.mode]; if (mode && !this.over) mode.tick(this);
    this.houses(); for (let i = 0; i < this.top; i++) if (this.on[i]) this.brain(i); this.move(); this.fly(); this.powers();
    for (let k = 0; k < this.teams; k++) if (t % 5 === k % 5) this.look2(k); if (t % 20 === 0) this.judge();
    if (t % 200 === 0) for (const P of this.P) P.hist.push(P.av);
    if (t % 400 === 0) for (const n of this.oreT) if (!this.ore[n] && !this.bld[n] && this.rnd() < .04) this.ore[n] = this.gem[n] ? 200 : 140;   // a little ore grows back
  }
  // ---- saving a match in the middle, and waking it up again
  snap() {
    const o = { cfg: this.cfg, a: {}, tiles: {} }, run = a => { const r = []; for (let i = 0; i < a.length;) { let n = i; while (n < a.length && a[n] === a[i]) n++; r.push(a[i], n - i); i = n; } return r; }; for (const k of [...NUM, ...INT]) o.a[k] = Array.from(this[k].subarray(0, this.top)); for (const k of ['tick', 'rs', 'nser', 'top', 'freed', 'shots', 'sky', 'scans', 'que', 'oq', 'log', 'over', 'ms', 'rules', 'P', 'cmds']) o[k] = this[k];
    o.tiles.ore = run(this.ore); o.tiles.g = run(this.g); o.vis = this.vis.map(run); o.kn = this.kn.map(k => Array.from(k.subarray(0, this.top))); return JSON.parse(JSON.stringify(o));
  }
  wake(o) {
    const unrun = (r, a) => { let n = 0; for (let i = 0; i < r.length; i += 2) { a.fill(r[i], n, n + r[i + 1]); n += r[i + 1]; } }; for (const k of ['tick', 'rs', 'nser', 'top', 'freed', 'shots', 'sky', 'scans', 'que', 'oq', 'log', 'over', 'ms', 'rules', 'P', 'cmds']) this[k] = o[k]; for (const k of [...NUM, ...INT]) this[k].set(o.a[k]); unrun(o.tiles.ore, this.ore); unrun(o.tiles.g, this.g); o.vis.forEach((r, t) => unrun(r, this.vis[t])); o.kn.forEach((r, t) => this.kn[t].set(r));
    for (let i = 0; i < this.top; i++) if (this.on[i]) { const t = T[this.type[i]]; if (t.b) { const x = Math.round(this.x[i] - t.bw / 2), y = Math.round(this.y[i] - t.bh / 2); for (let b = 0; b < t.bh; b++) for (let a = 0; a < t.bw; a++) this.bld[(y + b) * this.w + x + a] = i + 1; } if (t.load && this.spot[i] > 0) this.claim[this.spot[i] - 1] = i + 1; }
    this.remask(0, 0, this.w - 1, this.h - 1); this.grid();
  }
  hash() { let h = 0; for (let i = 0; i < this.top; i++) if (this.on[i]) { h = Math.imul(h ^ Math.round(this.x[i] * 1e6), 16777619) ^ Math.round(this.y[i] * 1e6) ^ Math.round(this.hp[i] * 1e3); } return (h ^ this.rs) >>> 0; }
}
OF.Sim = Sim;
if (typeof module !== 'undefined') module.exports = OF;
}
