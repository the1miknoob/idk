'use strict';
// A flying rocket: push, weight, air, heat, bumps, and stages that fall away. No drawing in here.
var RY = globalThis.RY || (globalThis.RY = {});
(() => {
  const P = RY.parts, W = RY.worlds, TAU = Math.PI * 2, wrap = RY.wrap, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const KM = 1000, isSep = d => d.k === 'sep' || d.k === 'clip', isEng = d => d.k === 'engine' || d.k === 'solid' || d.k === 'ion';
  let nr = 1;

  class Ship {
    constructor(design, parts) {
      this.id = nr++; this.p = parts || design.p.map(q => { const d = P[q[0]]; return { d, x: q[1], y: q[2], f: !!q[3], fuel: d.fuel, heat: 0, lit: false, now: 0, open: 0, out: 0 }; });
      this.body = 'marble'; this.x = this.y = this.vx = this.vy = 0; this.a = Math.PI / 2; this.w = 0; this.gas = 0; this.steer = 0; this.aim = null; this.keep = null; this.landed = false; this.still = 0; this.chute = 0; this.legs = 0; this.hot = 0; this.force = 0; this.touch = false; this.name = design ? design.n : '';
      this.root = null; this.wire();
    }
    // which parts hold each other, and which piece (section) falls away together
    wire() {
      const p = this.p, at = new Map(), L = p.map(() => []), N = p.length; for (let i = 0; i < N; i++) { const q = p[i]; q.i = i; for (let a = 0; a < q.d.w; a++) for (let b = 0; b < q.d.h; b++) at.set((q.x + a) * 100 + q.y + b, i); }
      const link = (i, j, side) => { if (j == null || i === j) return; const a = p[i], b = p[j]; if (!side && (a.d.root || b.d.root || a.d.k === 'clip' || b.d.k === 'clip')) return; if (side && ((a.d.root && !a.f) || (b.d.root && b.f))) return; if (!L[i].includes(j)) { L[i].push(j); L[j].push(i); } };
      for (let i = 0; i < N; i++) { const q = p[i]; for (let a = 0; a < q.d.w; a++) link(i, at.get((q.x + a) * 100 + q.y + q.d.h), false); for (let b = 0; b < q.d.h; b++) link(i, at.get((q.x + q.d.w) * 100 + q.y + b), true); }
      // the boss: a capsule with people first, then a robot brain; the highest one wins
      if (!this.root || !p.includes(this.root)) { let best = null; for (const q of p) if (q.d.k === 'brain' && (!best || (q.d.crew || 0) * 100 + q.y > (best.d.crew || 0) * 100 + best.y)) best = q; this.root = best; }
      const sec = this.sec = [], home = new Array(N).fill(-1), start = this.root ? this.root.i : 0;
      const flood = (from, s, friends) => { const todo = [from]; home[from] = s; const doors = []; while (todo.length) { const i = todo.pop(); for (const j of L[i]) { if (home[j] >= 0) continue; if (isSep(p[j].d) && !(friends && friends.includes(j))) { if (!doors.includes(j)) doors.push(j); continue; } home[j] = s; todo.push(j); } } return doors; };
      if (N) { sec.push({ up: -1, deep: 0 }); const todo = [[0, flood(start, 0)]]; while (todo.length) { const [s, doors] = todo.shift(); for (const d of doors) if (home[d] < 0) { const n = sec.length; sec.push({ up: s, deep: sec[s].deep + 1, side: p[d].d.k === 'clip' }); todo.push([n, flood(d, n, doors)]); } } }
      sec.forEach((s, i) => { s.p = p.filter((q, j) => home[j] === i); s.tanks = s.p.filter(q => q.d.k === 'tank'); s.eng = s.p.filter(q => isEng(q.d)); s.cargo = i > 0 && s.p.some(q => q.d.k === 'cargo') && !s.eng.length; });
      this.lost = p.filter((q, j) => home[j] < 0); // not held by anything
      this.home = home; this.links = L; this.at = at;
      for (const q of p) { q.free = true; if (isEng(q.d)) for (let a = 0; a < q.d.w; a++) if (at.has((q.x + a) * 100 + q.y - 1)) q.free = false; }
      this.eng = p.filter(q => isEng(q.d)); this.fins = p.filter(q => q.d.k === 'fin'); this.chutes = p.filter(q => q.d.k === 'chute'); this.legp = p.filter(q => q.d.k === 'leg'); this.crew = p.reduce((s, q) => s + (q.d.crew || 0), 0);
      // what the wind sees: from above, from below, from the side
      const top = {}, bot = {}; let ca = 0, cb = 0, cs = 0, ys = 0; for (const q of p) { for (let a = 0; a < q.d.w; a++) { const c = q.x + a; if (!top[c] || top[c].y < q.y) top[c] = q; if (!bot[c] || bot[c].y > q.y) bot[c] = q; } const fin = q.d.k === 'fin', A = q.d.w * q.d.h * (fin ? 2.6 : .55) * (q.d.k === 'brain' || q.d.k === 'shield' ? .8 : 1); cs += A; ys += A * (q.y + q.d.h / 2); }
      this.topP = [...new Set(Object.values(top))]; this.botP = [...new Set(Object.values(bot))];
      for (const c in top) { const q = top[c]; ca += Math.PI * q.d.w / 4 * (q.d.k === 'fin' || q.d.k === 'leg' ? .12 : q.d.cap); } for (const c in bot) { const q = bot[c]; cb += Math.PI * q.d.w / 4 * (q.d.k === 'fin' || q.d.k === 'leg' ? .2 : 1.1); }
      this.ca = ca; this.cb = cb; this.cs = cs; this.ys = cs ? ys / cs : 0;
      this.hull(); this.tally();
    }
    // the corners that can touch the ground
    hull() {
      const pts = []; for (const q of this.p) { const d = q.d; let x0 = q.x, x1 = q.x + d.w, y0 = q.y; if (d.k === 'leg' && this.legs) { y0 -= 1; if (q.f) x0 -= 1; else x1 += 1; } pts.push([x0, y0, q], [x1, y0, q], [x0, q.y + d.h, q], [x1, q.y + d.h, q]); }
      pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = l => { const h = []; for (const q of l) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
      this.rim = pts.length ? half(pts).concat(half([...pts].reverse())) : []; this.big = 0; for (const a of this.rim) for (const b of this.rim) this.big = Math.max(this.big, Math.hypot(a[0] - b[0], a[1] - b[1]));
    }
    // weight, balance point and how hard it is to turn
    tally() {
      let m = 0, x = 0, y = 0, I = 0, fu = 0; for (const q of this.p) { const k = q.d.m + q.fuel; m += k; x += k * (q.x + q.d.w / 2); y += k * (q.y + q.d.h / 2); fu += q.fuel; } this.m = m || 1; this.cx = x / this.m; this.cy = y / this.m; this.fuel = fu;
      for (const q of this.p) { const k = q.d.m + q.fuel, a = q.x + q.d.w / 2 - this.cx, b = q.y + q.d.h / 2 - this.cy; I += k * (a * a + b * b + (q.d.w ** 2 + q.d.h ** 2) / 12); } this.I = I || 1;
      let t = 0; for (const q of this.p) t += q.d.turn + (q.d.k === 'rcs' ? 14000 : 0); this.turn = t;
    }
    secFuel(s) { let f = 0; for (const q of s.tanks) f += q.fuel; return f; }
    has(q) { return q.d.k === 'solid' ? q.fuel > 0 : this.free || this.secFuel(this.sec[this.home[q.i]]) > 0; }
    burning() { for (const q of this.eng) if (q.lit && (q.d.k === 'solid' ? q.fuel > 0 : this.gas > 0 && this.has(q))) return true; return false; }
    // how hard all burning engines could push in space, and how much fuel per second they need
    power() { let F = 0, flow = 0; for (const q of this.eng) if (q.lit && this.has(q)) { const s = q.d.k === 'ion' ? this.sunny(q) : 1; F += q.d.F * s; flow += q.d.F * s / q.d.ve[1]; } return { F, flow, ve: flow ? F / flow : 0, acc: F / this.m }; }
    sunny() { const n = this.eng.reduce((s, q) => s + (q.d.k === 'ion' ? 1 : 0), 0), s = this.p.reduce((t, q) => t + (q.d.k === 'panel' ? 1 : 0), 0); return Math.min(1, s / 2 / Math.max(1, n)); }
    light() { let n = 0; for (const q of this.eng) if (q.free && !q.lit && this.has(q)) { q.lit = true; n++; } return n; }
    // which piece comes off next: empty ones first, then the outermost ones; cargo only when asked
    nextDrop(emptyOnly) {
      const s = this.sec, leaf = s.map((q, i) => i > 0 && !q.cargo && !s.some((r, j) => r.up === i && !r.cargo)), empty = q => !q.eng.some(e => this.has(e)), l = s.map((q, i) => i).filter(i => leaf[i]), e = l.filter(i => empty(s[i]) && (s[i].eng.length || !emptyOnly)); if (e.length || emptyOnly) return e; const deep = Math.max(0, ...l.map(i => s[i].deep)); return l.filter(i => s[i].deep === deep);
    }
    // take pieces off; gives them back as new ships that tumble away
    drop(list) { const out = []; for (const i of list) { const kids = s => this.sec.flatMap((q, j) => q.up === s ? [j, ...kids(j)] : []), all = [i, ...kids(i)], parts = this.p.filter(q => all.includes(this.home[q.i])); if (parts.length) out.push([parts, this.sec[i]]); } return out.map(([parts, s]) => this.cut(parts, s.side ? 'side' : s.cargo ? 'cargo' : 'down')); }
    cut(parts, how) {
      const s = Object.create(Ship.prototype), cx = this.cx, cy = this.cy; Object.assign(s, { id: nr++, p: parts, body: this.body, a: this.a, w: this.w, gas: 0, steer: 0, aim: null, keep: null, landed: false, still: 0, chute: 0, legs: 0, hot: 0, force: 0, touch: false, root: null, junk: true, age: 0, name: '' });
      this.p = this.p.filter(q => !parts.includes(q)); this.wire(); s.wire(); const nx = Math.cos(this.a), ny = Math.sin(this.a), at = (o, ax, ay) => { const dx = ax - cx, dy = ay - cy, rx = ny * dx + nx * dy, ry = -nx * dx + ny * dy; o.x = this.x0 + rx; o.y = this.y0 + ry; o.vx = this.vx0 - this.w * ry; o.vy = this.vy0 + this.w * rx; };
      this.x0 = this.x; this.y0 = this.y; this.vx0 = this.vx; this.vy0 = this.vy; at(s, s.cx, s.cy); at(this, this.cx, this.cy);
      const side = how === 'side' ? Math.sign(s.cx - this.cx) || 1 : 0, f = how === 'side' ? [side * 5, -1] : how === 'cargo' ? [0, 1.2] : how === 'break' ? [(Math.random() - .5) * 6, (Math.random() - .5) * 6] : [0, -3]; s.vx += ny * f[0] + nx * f[1]; s.vy += -nx * f[0] + ny * f[1]; s.w += how === 'side' ? -side * .7 : how === 'break' ? (Math.random() - .5) * 4 : how === 'cargo' ? 0 : (Math.random() - .5) * .25; return s;
    }
    height() { return Math.hypot(this.x, this.y) - W[this.body].R; }
    // height of the lowest corner above the ground
    feet() { const b = W[this.body], nx = Math.cos(this.a), ny = Math.sin(this.a); let low = 1e12; for (const [bx, by] of this.rim) { const dx = bx - this.cx, dy = by - this.cy, x = this.x + ny * dx + nx * dy, y = this.y - nx * dx + ny * dy, h = Math.hypot(x, y) - b.R - RY.ground(b, Math.atan2(y, x)).h; if (h < low) low = h; } return low; }

    // turning: the pilot (steer), a direction to look at (aim), or simply "stay like this" (keep)
    spin(h, extra = 0, power = 0) {
      const max = (this.turn + power) / this.I, can = Math.max(.12, max), top = clamp(can * 1.6, .35, 1.1); let want;
      if (this.steer) { want = -this.steer * top; this.keep = null; } else { let t = this.aim; if (t == null) { if (this.keep == null) { if (Math.abs(this.w) < .04) this.keep = this.a; want = 0; } t = this.keep; } if (t != null) { const e = wrap(t - this.a), s = Math.min(top, Math.sqrt(can * Math.abs(e)), Math.abs(e) * 4); want = Math.sign(e) * s; } }
      const need = (want - this.w) / Math.max(h, .06); this.w += (clamp(need - extra, -can, can) + extra) * h; this.a = wrap(this.a + this.w * h);
    }
    step(h, world) {
      const b = W[this.body]; let r = Math.hypot(this.x, this.y), ux = this.x / r, uy = this.y / r; const alt = r - b.R, rho = RY.rho(b, alt), pr = Math.min(rho / 1.225, 1.6), sp = Math.hypot(this.vx, this.vy), nx = Math.cos(this.a), ny = Math.sin(this.a);
      // engines
      let F = 0, tq = 0, gim = 0, used = false; for (const q of this.eng) { q.now = 0; if (!q.lit) continue; const d = q.d; let g = d.k === 'solid' ? 1 : this.gas; if (!g || !this.has(q)) continue; if (d.k === 'ion') g *= this.sunny(q); const flow = d.F / d.ve[1] * g, ve = Math.max(0, d.ve[1] + (d.ve[0] - d.ve[1]) * pr), f = flow * ve; q.now = g; F += f; tq += f * (q.x + d.w / 2 - this.cx); gim += f * d.gim * Math.max(1, this.cy - q.y); if (!this.free) { used = true; let eat = flow * h; if (d.k === 'solid') q.fuel = Math.max(0, q.fuel - eat); else { const s = this.sec[this.home[q.i]], all = this.secFuel(s), k = Math.max(0, 1 - eat / all); for (const t of s.tanks) t.fuel = all - eat < 1 ? 0 : t.fuel * k; } } }
      if (used) this.tally(); const m = this.m, I = this.I;
      // chutes open when it is slow and low enough
      if (this.chute && rho > .0008) for (const q of this.chutes) if (q.open < 1 && !q.gone && (q.open > 0 || (sp < 280 && alt - RY.ground(b, Math.atan2(this.y, this.x)).h < (b.air.rho < .1 ? 5000 : 900) && this.vx * ux + this.vy * uy < 5))) { if (!q.open) world && world.say('chute', { ship: this }); q.open = Math.min(1, q.open + h / 2.4); }
      let ck = 0; for (const q of this.chutes) if (q.open > 0 && !q.gone) ck += q.d.A * q.open * q.open;
      // air: sideways wind turns the rocket; fins at the bottom keep it straight
      const q2 = .5 * rho * sp, va = this.vx * nx + this.vy * ny, vs = this.vx * ny - this.vy * nx; let ax = 0;
      if (rho) { const side = -q2 * vs * this.cs; if (!ck) tq += -(this.ys - this.cy) * side; let fl = 0; for (const f of this.fins) fl += f.d.w * f.d.h * Math.abs(f.y + 1 - this.cy); gim += Math.min(q2 * sp * fl * .05, I * 1.2); this.w /= 1 + h * Math.min(6, q2 * this.cs * this.big * this.big * .12 / I + .1); }
      if (ck) { const up = Math.atan2(-this.vy, -this.vx), e = wrap((sp > 1 ? up : Math.atan2(uy, ux)) - this.a); this.w += (e * 6 - this.w * 3.2) * h; this.a = wrap(this.a + this.w * h); } else if (this.touch && !this.steer && !F) { this.keep = null; this.a = wrap(this.a + this.w * h); } else this.spin(h, tq / I, gim);
      // speed: push and weight first, then the air slows it down (never past zero)
      const g = b.mu / (r * r), f = F / m; let vx = this.vx + (nx * f - ux * g) * h, vy = this.vy + (ny * f - uy * g) * h; const ox = vx, oy = vy; if (this.jet) { vx += (ny * this.jet[0] + nx * this.jet[1]) * h; vy += (-nx * this.jet[0] + ny * this.jet[1]) * h; }
      if (rho) { const a2 = (vx * nx + vy * ny) / (1 + q2 * (va > 0 ? this.ca : this.cb) * h / m), s2 = (vx * ny - vy * nx) / (1 + q2 * this.cs * h / m), c = 1 / (1 + q2 * ck * h / m); vx = (nx * a2 + ny * s2) * c; vy = (ny * a2 - nx * s2) * c; }
      this.force = Math.hypot(nx * f + (vx - ox) / h, ny * f + (vy - oy) / h) / 9.81; this.x += (this.vx + vx) / 2 * h; this.y += (this.vy + vy) / 2 * h; this.vx = vx; this.vy = vy; this.rho = rho; this.sp = sp;
      // heat: fast in thin air is hot, and only the side in front gets it
      const heat = rho ? 7.6e-11 * Math.sqrt(rho) * sp ** 3 : 0; this.hot = heat; if (heat > .0004 || this.warm) { this.warm = false; const front = Math.abs(va) > Math.abs(vs) * .7 ? (va > 0 ? this.topP : this.botP) : this.p, k = front === this.p ? .6 : 1; for (const q of this.p) { if (q.heat > 0) { q.heat -= q.heat * .045 * h; if (q.heat > .02) this.warm = true; } } let burnt = null; for (const q of front) { q.heat += heat * k * h / q.d.hot; if (q.heat > 1) burnt = q; } if (burnt) this.lose(burnt, 'heat', world); }
      if (alt - b.hill < this.big + 60) this.bump(h, world); else { this.touch = false; this.still = 0; }
      if (b.kind === 'giant' && alt < 4000 || b.kind === 'star' && alt < 2e7) this.wreck(b.kind === 'star' ? 'star' : 'deep', world);
    }
    // the ground pushes back at the corners that touch it
    bump(h, world) {
      const b = W[this.body]; let touch = 0, wet = false;
      for (let round = 0; round < 4; round++) {
        const nx = Math.cos(this.a), ny = Math.sin(this.a); let deep = 0, bad = null, badV = 0, px = 0, py = 0; const hits = [];
        for (const c of this.rim) { const dx = c[0] - this.cx, dy = c[1] - this.cy, rx = ny * dx + nx * dy, ry = -nx * dx + ny * dy, x = this.x + rx, y = this.y + ry, r = Math.hypot(x, y), g = RY.ground(b, Math.atan2(y, x)), low = r - b.R - g.h; if (low < .02) { const ux = x / r, uy = y / r, s = g.slope, l = Math.hypot(1, s), gx = (ux - uy * s) / l, gy = (uy + ux * s) / l; hits.push([c, rx, ry, gx, gy]); wet = wet || g.wet; if (-low > deep) { deep = -low; px = ux; py = uy; } } }
        if (!hits.length) break; touch = Math.max(touch, hits.length);
        for (const [c, rx, ry, gx, gy] of hits) { const vn = (this.vx - this.w * ry) * gx + (this.vy + this.w * rx) * gy, tough = c[2].d.tough * (wet ? 1.7 : 1) * (c[2].d.k === 'leg' && !this.legs ? .5 : 1); if (-vn > tough && -vn - tough > badV) { bad = c[2]; badV = -vn - tough; } }
        if (bad) { const v = this.vx * px + this.vy * py; if (v < 0) { this.vx -= px * v * .35; this.vy -= py * v * .35; } if (bad === this.root && this.p.length < 9 || !this.root) return this.wreck(wet ? 'water' : 'ground', world); this.x += px * deep; this.y += py * deep; this.lose(bad, 'bump', world); if (this.dead) return; continue; }
        for (const [, rx, ry, gx, gy] of hits) {
          const vx = this.vx - this.w * ry, vy = this.vy + this.w * rx, vn = vx * gx + vy * gy; if (vn >= 0) continue; const cn = rx * gy - ry * gx, jn = -vn * (vn < -2 ? 1.12 : 1) / (1 / this.m + cn * cn / this.I), tx = gy, ty = -gx, vt = vx * tx + vy * ty, ct = rx * ty - ry * tx, fr = wet ? .25 : .9, jt = clamp(-vt / (1 / this.m + ct * ct / this.I), -fr * jn, fr * jn);
          this.vx += (gx * jn + tx * jt) / this.m; this.vy += (gy * jn + ty * jt) / this.m; this.w += (cn * jn + ct * jt) / this.I;
        }
        if (deep > .005) { this.x += px * deep * .6; this.y += py * deep * .6; }
      }
      if (touch && !this.touch && world) world.say('touch', { ship: this, wet }); this.touch = touch > 0; this.wet = wet && touch > 0;
      if (this.touch && Math.hypot(this.vx, this.vy) < .7 && Math.abs(this.w) < .06) this.still += h; else this.still = Math.max(0, this.still - h * 2); if (this.touch) this.w *= 1 - Math.min(.5, h * (wet ? 3 : 1.2));
      if (this.still > .7 && !this.burning()) { this.landed = true; this.vx = this.vy = this.w = 0; this.steer = 0; this.still = 0; if (world) world.say('landed', { ship: this, wet }); }
    }
    // one part breaks. What it held falls off.
    lose(q, why, world) {
      if (world) world.say('break', { ship: this, part: q, why, at: this.where(q) }); if (q === this.root && !this.p.some(o => o !== q && o.d.k === 'brain')) return this.wreck(why, world); this.p = this.p.filter(o => o !== q); if (!this.p.length) { this.dead = true; return; }
      if (q === this.root) this.root = null; this.wire(); if (this.lost.length) { const set = new Set(this.lost); while (set.size) { const a = [...set][0], group = [a], see = [a]; set.delete(a); while (see.length) for (const j of this.links[see.pop().i]) { const o = this.p[j]; if (set.has(o)) { set.delete(o); group.push(o); see.push(o); } } const j = this.cut(group, 'break'); if (world) world.junk.push(j); } }
    }
    wreck(why, world) { if (this.dead) return; this.dead = true; this.why = why; if (world) world.say('wreck', { ship: this, why }); }
    where(q) { const nx = Math.cos(this.a), ny = Math.sin(this.a), dx = q.x + q.d.w / 2 - this.cx, dy = q.y + q.d.h / 2 - this.cy; return { x: this.x + ny * dx + nx * dy, y: this.y - nx * dx + ny * dy }; }
  }
  RY.Ship = Ship; RY.isSep = isSep; RY.isEng = isEng;

  // what a rocket can do, before it flies: burns every stage in the head. dv = how much speed it can gain in space (m/s)
  RY.study = design => {
    const s = new Ship(design), out = { mass: s.m, crew: s.crew, stages: [], dv: 0, time: 0, twr: 0, brain: !!s.root, lost: s.lost.length, parts: s.p.length, cost: RY.cost(design), chutes: 0, blocked: 0 }; let guard = 0; out.chutes = s.chutes.reduce((t, q) => t + q.d.A, 0); out.height = s.p.length ? Math.max(...s.p.map(q => q.y + q.d.h)) - Math.min(...s.p.map(q => q.y)) : 0; out.stable = s.ys < s.cy;
    if (!s.root) return out; s.gas = 1; const kg = s.m; s.light();
    while (guard++ < 40) {
      const on = s.eng.filter(q => q.lit && s.has(q)); if (!on.length) { const d = s.nextDrop(); if (!d.length) break; s.drop(d); s.light(); continue; }
      const F0 = on.reduce((t, q) => t + q.d.F * q.d.ve[0] / q.d.ve[1], 0), use = s.sec.map((c, i) => on.filter(q => q.d.k !== 'solid' && s.home[q.i] === i).reduce((t, q) => t + q.d.F / q.d.ve[1], 0)); let t = 1e9; s.sec.forEach((c, i) => { if (use[i]) t = Math.min(t, s.secFuel(c) / use[i]); }); for (const q of on) if (q.d.k === 'solid') t = Math.min(t, q.fuel / (q.d.F / q.d.ve[1])); if (!out.stages.length) { out.twr = F0 / (kg * 9.81); out.push = F0; }
      const pw = s.power(), m0 = s.m; for (const q of on) if (q.d.k === 'solid') q.fuel = Math.max(0, q.fuel - t * q.d.F / q.d.ve[1] - .01); s.sec.forEach((c, i) => { if (use[i]) { const all = s.secFuel(c), k = Math.max(0, 1 - (use[i] * t + .01) / all); c.tanks.forEach(q => { q.fuel *= k; }); } }); s.tally();
      const dv = pw.ve * Math.log(m0 / s.m); out.stages.push({ dv, time: t, acc: pw.F / m0, m0 }); out.dv += dv; out.time += t; const d = s.nextDrop(true); if (d.length) { s.drop(d); s.light(); }
    }
    return out;
  };
  if (typeof module !== 'undefined') module.exports = RY;
})();
