'use strict';
// Rattle Rally, part 4: one drive. Car + track + the rules: engine, leaning, rockets, flips, crashes, flags, the finish.
(R => {
  const { DT, VEH, BIT, PARTS: P } = R;
  const GAS = 1, BRAKE = 2, BACK = 4, FWD = 8, FIRE = 16, AGAIN = 32;   // the buttons, as bits
  // ✏️ EDIT: how it feels
  const F = R.FEEL = { spin: 19, maxSpin: 7.6, ground: .55, rocket: 105, burn: .36, flip: .4, start: .4, hurt: 2.9, snap: 6.5, air: .02, kick: 13.5, gyro: 34 };
  class Run {
    constructor(tr, car, o = {}) {
      Object.assign(this, { tr, car, n: 0, time: 0, boost: F.start, fuel: 1, tank: 1 + .15 * ((car.up || [])[3] || 0), bolts: 0, flag: tr.x0 || 5, flags: 0, over: '', dead: 0, rot: 0, airN: 0, flips: 0, rnd: 1, ev: [], got: [], fire: false, top: 0, stuck: 0, tries: 0, hop: 0, zone: -1, ...o });
      this.items = R.pickups(tr); this.marks = tr.o.filter(q => q[0] === 'F').map(q => q[1]).sort((a, b) => a - b); this.flags = this.marks.filter(m => m < this.flag).length; this.place(this.flag);
    }
    clone() { const r = Object.assign(Object.create(Run.prototype), this); r.w = this.w.clone(); r.c = { ...this.c, ws: this.c.ws.map(q => ({ ...q })) }; r.got = this.got.slice(); r.ev = []; return r; }
    get ch() { return this.w.bs[this.c.ch]; }
    place(x) {   // a fresh world with a fresh car at x, already settled on its springs
      const w = this.w = R.makeWorld(this.tr); w.ax = x; let y = w.near(x); for (const d of [-1.5, 1.5]) y = Math.min(y, w.near(x + d)); this.c = R.putCar(w, this.car, x, y);
      w.n = this.n; for (const q of this.c.ws) { const j = w.js[q.j]; j.tgt = 0; j.mt = 400; } for (let i = 0; i < 60; i++) { w.step(); w.n = this.n; }
      for (const b of w.bs) if (b.cat === VEH) { b.vx = b.vy = b.w = 0; b.lp = 0; for (let k = 0; k < w.loops.length; k++) if (b.x > w.loops[k].x) b.lp |= 1 << (k % 30); }
      this.over = ''; this.dead = 0; this.rot = 0; this.airN = 0; this.stuck = 0; this.fire = false;
    }
    // One step of 1/120 second with these buttons
    step(b) {
      const { w, c } = this; if (this.over === 'crash') { if (b & AGAIN) { this.n++; this.tries++; this.boost = Math.max(this.boost, .3); this.place(this.flag); return; } this.dead++; this.n++; w.step(); return; }
      if (b & AGAIN && !this.over && !this.tr.endless) { this.n++; this.tries++; this.place(this.flag); return; }
      if (this.over) b = BRAKE; else if (this.tr.endless && this.fuel <= 0) b &= ~(GAS | FIRE);
      if (this.tr.endless) this.roll(w.bs[c.ch].x);
      const ch = w.bs[c.ch], g = b & GAS, br = b & BRAKE; let on = 0, sp = 0, live = 0;
      for (const q of c.ws) if (q.on) { const B = w.bs[q.b], j = w.js[q.j]; live++; sp += (B.w - ch.w) * j.r; if (B.tc) on++; }
      sp /= live || 1;
      for (const q of c.ws) if (q.on) {
        const j = w.js[q.j], B = w.bs[q.b], x = (B.w - ch.w) / j.top;
        if (g && !br) { j.tgt = j.top; j.mt = j.T * Math.max(0, Math.min(1, 1.75 * (1 - x))); } else if (br) { if (sp > 1) { j.tgt = 0; j.mt = j.T * 1.6; } else { j.tgt = -.42 * j.top; j.mt = j.T * .8; } } else { j.tgt = 0; j.mt = j.T * .035; }
        if (B.tc) { if (P[q.t].mag) { const f = 1.9 * c.m * w.g / live * (w.g < 10 ? 2 : 1); B.fx -= B.tnx * f; B.fy -= B.tny * f; } if (B.tk === 2) { B.fx -= B.vx * c.m * .5; B.fy -= B.vy * c.m * .5; } if (B.tk === 5 && ch.vx * ch.vx + ch.vy * ch.vy < 900) { ch.fx += -B.tny * c.m * 34 / live; ch.fy += B.tnx * c.m * 34 / live; } }
        if (B.wet && (g || br)) { const f = (g ? 1 : -.6) * c.m * 5.5 / live; ch.fx += ch.c * f; ch.fy += ch.s * f; }   // wheels paddle a little
      }
      const L = (b & FWD ? 1 : 0) - (b & BACK ? 1 : 0), air = !on && !ch.tc; if (L) { if (ch.w * L < F.maxSpin) ch.tq += L * F.spin * c.lean * ch.i * (on ? F.ground : 1); } else if (air) ch.tq -= ch.w * ch.i * 1.3; if (c.gyro && !L) ch.tq -= (ch.s * F.gyro + ch.w * 7) * ch.i * Math.min(2, c.gyro);
      const vv = Math.sqrt(ch.vx * ch.vx + ch.vy * ch.vy); ch.fx -= F.air * c.m * ch.vx * vv * .11; ch.fy -= F.air * c.m * ch.vy * vv * .11;
      // rockets, wings, propellers and balloons push where they sit
      let jets = 0; for (const q of ch.cells) if (P[q.t].jet) jets++; this.fire = !!(b & FIRE && jets && this.boost > 0);
      for (const q of ch.cells) {
        const p = P[q.t]; let fx = 0, fy = 0; if (p.jet) { if (!this.fire) continue; const f = F.rocket * c.jet * (jets > 2 ? 2 / jets : 1); fx = (p.jet[0] * ch.c - p.jet[1] * ch.s) * f; fy = (p.jet[0] * ch.s + p.jet[1] * ch.c) * f; }
        else if (p.lift) fy = -p.lift * w.g / 16; else if (p.wing) { const v = ch.vx * ch.c + ch.vy * ch.s, f = Math.min(60, v * v * .13) * (v > 0 ? 1 : .2); fx = ch.s * f; fy = -ch.c * f; } else if (p.prop && (g || br)) { const f = (g ? 1 : -.5) * p.prop * (ch.wet ? 1.5 : 1); fx = ch.c * f; fy = ch.s * f; } else continue;
        const rx = ch.c * q.x - ch.s * q.y, ry = ch.s * q.x + ch.c * q.y; ch.fx += fx; ch.fy += fy; ch.tq += rx * fy - ry * fx;
      }
      if (this.fire) this.boost = Math.max(0, this.boost - DT * (F.burn + .1 * (jets - 1)) / this.tank);
      w.ax = ch.x; w.step(); if (!this.over) { this.n++; this.time = this.n * DT; }
      this.after(ch, on, air);
    }
    // The endless road: make more of it before the car gets there, and change the world (even gravity) on the way
    roll(x) {
      const { w, tr } = this; if (x > tr.h.length - 90) { tr.more(); R.grow(w, tr); this.items = R.pickups(tr); }
      const z = R.zoneOf(x); if (z !== this.zone) { this.zone = z; const t = R.WORLDS[z]; w.g = t.g; w.grip = t.grip; if (this.n > 9) this.ev.push(['zone', z]); }
    }
    after(ch, was, air) {
      const { w, c } = this, bs = w.bs, r = this; let hit = null, hard = 0, boom = null;
      // a trampoline throws up the whole car at once, so it doesn't tumble
      if (this.n > this.hop && c.ws.some(q => q.on && bs[q.b].tc && bs[q.b].tk === 6)) { this.hop = this.n + 40; for (const b of bs) if (b.cat === VEH && b.on) b.vy = Math.min(0, b.vy) * .3 - F.kick; ch.w *= .3; r.ev.push(['hop', ch.x, ch.y + 1]); }
      for (const q of w.cs) if (q.tot > 0) {
        const A = bs[q.a], B = q.b < 0 ? null : bs[q.b]; if (A.kind === 'tnt' && B && B.cat !== R.OBJ && q.tot > .4) boom = A; else if (B && B.kind === 'tnt' && A.cat !== R.OBJ && q.tot > .4) boom = B;
        if (A === ch || B === ch) { const d = q.tot / c.m; if (d > hard) { hard = d; hit = q; } } else if (A.cat === VEH && q.tot / c.m > 2.2 && q.rv < -5) r.ev.push(['land', q.x, q.y, -q.rv]);
      }
      if (boom) this.boom(boom);
      for (const q of w.cs) if (q.tot > .25 && q.b >= 0 && q.rv < -4.5) { const A = bs[q.a], B = bs[q.b], k = A.kind === 'crate' && B.cat === VEH ? A : B.kind === 'crate' && A.cat === VEH ? B : null; if (k && k.on) { k.on = false; k.gx = 1e7; r.ev.push(['smash', k.x, k.y]); } }
      if (hard > 1) { r.ev.push(['hit', hit.x, hit.y, hard]); if (!this.over) this.hurt(ch, hit, hard); if (this.over === 'crash') return; }
      if (this.over) return;
      if (this.over !== 'crash' && ch.y > w.lows[Math.max(0, Math.min(w.lows.length - 1, Math.round(ch.x)))]) { this.crash('fall'); return; }
      // flips count when you land them on your wheels
      if (air) { this.rot += ch.w * DT; this.airN++; } else if (this.airN) { const k = Math.floor((Math.abs(this.rot) + 1.1) / (2 * Math.PI)), up = was || !ch.tc; if (up) { if (k) { this.flips += k; this.boost = Math.min(1, this.boost + F.flip * k); r.ev.push(['flip', k, this.rot < 0 ? 'Backflip' : 'Front flip']); } else if (this.airN > 150) { this.boost = Math.min(1, this.boost + .12); r.ev.push(['air', this.airN * DT]); } } this.rot = 0; this.airN = 0; }
      // upside down and going nowhere?
      if (!was && ch.tc && ch.vx * ch.vx + ch.vy * ch.vy < 1) { if (++this.stuck === 200) r.ev.push(['stuck']); } else this.stuck = 0;
      for (let i = 0; i < this.items.length; i++) if (!this.got[i]) { const q = this.items[i], dx = q[1] - ch.x, dy = -q[2] - ch.y; if (dx * dx + dy * dy < 3.4) { this.got[i] = true; if (q[0] === 'o') this.bolts++; else if (q[0] === 'r') this.boost = Math.min(1, this.boost + .5); else this.fuel = Math.min(1, this.fuel + .5); r.ev.push(['got', q[0], q[1], -q[2]]); } }
      while (this.flags < this.marks.length && ch.x > this.marks[this.flags]) { this.flag = this.marks[this.flags++]; r.ev.push(['flag', this.flags, this.time]); }
      if (ch.x > this.top) this.top = ch.x;
      if (ch.x > this.tr.f) { this.over = 'done'; r.ev.push(['done']); }
      if (this.tr.endless) { this.fuel = Math.max(0, this.fuel - DT * .034); if (this.fuel <= 0 && ch.vx * ch.vx + ch.vy * ch.vy < .3) { this.over = 'empty'; r.ev.push(['empty']); } }
    }
    hurt(ch, q, d) {   // which block took the hit?
      const dx = q.x - ch.x, dy = q.y - ch.y, lx = dx * ch.c + dy * ch.s, ly = -dx * ch.s + dy * ch.c; let best = null, m = 1e9; for (const k of ch.cells) { const a = k.x - lx, b = k.y - ly, e = a * a + b * b; if (e < m) { m = e; best = k; } }
      if (best.t === 'D' ? d > F.hurt : d > F.snap * P[best.t].hp) { if (best.t === 'D') this.crash('hit'); else this.lose(ch, best); }
    }
    bit(ch, k, kick) {   // one block flies off on its own
      const x = ch.c * k.x - ch.s * k.y, y = ch.s * k.x + ch.c * k.y, q = .23, t = P[k.t].tri, p = t ? t.map(v => (v - .5) * 2 * q) : [-q, -q, q, -q, q, q, -q, q]; this.rnd = Math.imul(this.rnd ^ (this.n + 77), 0x5bd1e995) + 12345 | 0; const a = ((this.rnd >>> 8) & 1023) / 512 - 1, b = ((this.rnd >>> 18) & 1023) / 512 - 1;
      const B = this.w.body({ x: ch.x + x, y: ch.y + y, m: P[k.t].m, i: P[k.t].m * .05, ps: [p], mu: .7, e: .3, cat: BIT, fl: Math.min(2, P[k.t].fl / P[k.t].m), kind: 'bit:' + k.t, vx: ch.vx - ch.w * y + a * kick, vy: ch.vy + ch.w * x + (b - .7) * kick, w: ch.w + a * kick * 2 }); B.c = B.oc = ch.c; B.s = B.os = ch.s; B.lp = ch.lp;
    }
    lose(ch, k) {
      const { w, c } = this, left = ch.cells.filter(q => q !== k), at = {}; for (const q of left) at[q.c + ',' + q.r] = q; const D = left.find(q => q.t === 'D'), ok = new Set([D]), todo = [D];
      while (todo.length) { const q = todo.pop(); for (const [x, y] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { const n = at[(q.c + x) + ',' + (q.r + y)]; if (n && !ok.has(n)) { ok.add(n); todo.push(n); } } }
      for (const q of ch.cells) if (!ok.has(q)) this.bit(ch, q, 3);
      const keep = left.filter(q => ok.has(q)).map(q => ({ t: q.t, c: q.c, r: q.r, x: q.gx, y: q.gy })), s = R.shape(keep), dx = s.cx - c.cx, dy = s.cy - c.cy, mx = ch.c * dx - ch.s * dy, my = ch.s * dx + ch.c * dy;
      ch.x += mx; ch.y += my; ch.ox += mx; ch.oy += my; ch.vx -= ch.w * my; ch.vy += ch.w * mx; ch.m = s.m; ch.i = s.i; ch.im = 1 / s.m; ch.ii = 1 / s.i; ch.ps = s.ps; ch.wp = s.ps.map(p => p.slice()); ch.cells = s.cells; c.cx = s.cx; c.cy = s.cy; ch.br = 0; for (const p of s.ps) for (let i = 0; i < p.length; i += 2) ch.br = Math.max(ch.br, Math.sqrt(p[i] * p[i] + p[i + 1] * p[i + 1]));
      for (const q of c.ws) if (q.on) { const j = w.js[q.j]; j.ax -= dx; j.ay -= dy; const near = keep.some(e => Math.abs(e.c - q.c) <= 1 && Math.abs(e.r - q.r) <= 1); if (!near) { q.on = false; j.on = false; w.bs[q.b].cat = BIT; } }
      this.ev.push(['lose', ch.x, ch.y]);
    }
    crash(why) {
      const { w, c } = this, ch = this.ch; this.over = 'crash'; this.why = why; this.dead = 0; this.fire = false; this.ev.push(['crash', ch.x, ch.y, why]);
      for (const q of ch.cells) if (q.t !== 'D') this.bit(ch, q, 5); ch.on = false; ch.gx = 1e7;
      for (const q of c.ws) if (q.on) { q.on = false; w.js[q.j].on = false; const b = w.bs[q.b]; b.cat = BIT; b.vy -= 3; }
    }
    boom(b) {
      b.on = false; b.gx = 1e7; this.ev.push(['boom', b.x, b.y]); const n = this.w.bs;
      for (const q of n) if (q.on && q.im) { const dx = q.x - b.x, dy = q.y - b.y, d = Math.sqrt(dx * dx + dy * dy); if (d < 4.5 && d > .01) { const k = 11 * (1 - d / 4.5) * (q.cat === VEH ? .8 : 1.2); q.vx += dx / d * k; q.vy += dy / d * k - k * .5; } if (q.cr === -1 && d < 4) q.cr = 5; }
    }
  }
  // A drive as text: every time the buttons change, "how many steps later" and "which buttons"
  const AZ = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
  R.packKeys = L => { let s = '', last = -1, n = 0; const out = () => { if (last < 0) return; let k = n; while (k > 63) { s += AZ[last] + '_'; k -= 63; } s += AZ[last] + AZ[k]; }; for (const b of L) { if (b === last) n++; else { out(); last = b; n = 1; } } out(); return s; };
  R.unpackKeys = s => { const L = []; for (let i = 0; i + 1 < s.length && L.length < 80000; i += 2) { const b = AZ.indexOf(s[i]), n = AZ.indexOf(s[i + 1]); if (b < 0 || n < 0) return null; for (let k = 0; k < n; k++) L.push(b); } return L; };
  Object.assign(R, { Run, GAS, BRAKE, BACK, FWD, FIRE, AGAIN });
})(globalThis.RR);
