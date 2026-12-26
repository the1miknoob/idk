'use strict';
// One flight: the clock, your ship, everything that fell off it, and other ships out there.
var RY = globalThis.RY || (globalThis.RY = {});
(() => {
  const W = RY.worlds, Ship = RY.Ship;
  class World {
    // o: design, t (start time), body, spot (meters along the ground from the top) or orbit {h, a} and stuff (other things in space)
    constructor(o) {
      this.t = o.t || 0; this.ev = []; this.junk = []; this.stuff = []; this.warp = 1; this.list = null; this.auto = o.auto !== false; this.started = false; this.pilot = null; this.h = .016; this.flew = 0; this.top = { h: 0, v: 0, g: 0 }; this.design = o.design;
      const s = this.ship = new Ship(o.design), b = W[o.body || 'marble']; s.body = b.id; s.free = !!o.free;
      if (o.orbit) { const a = o.orbit.a || 0, r = b.R + o.orbit.h, v = Math.sqrt(b.mu / r) * (o.orbit.k || 1); s.x = Math.cos(a) * r; s.y = Math.sin(a) * r; s.vx = Math.sin(a) * v; s.vy = -Math.cos(a) * v; s.a = Math.atan2(s.vy, s.vx); this.started = true; s.light(); this.flew = 1; } else this.stand(s, b, o.spot || 0);
      for (const q of o.stuff || []) this.add(q);
    }
    stand(s, b, spot) { const a = RY.angleAt(b, spot), low = Math.min(...s.p.map(q => q.y)), r = b.R + RY.ground(b, a).h + s.cy - low; s.a = a; s.x = Math.cos(a) * r; s.y = Math.sin(a) * r; s.vx = s.vy = s.w = 0; s.landed = true; s.keep = a; this.spot = spot; }
    // something else in space: {id, name, body, h (height), k (speed: 1 = circle), a (angle), kind}
    add(q) { const b = W[q.body], r = b.R + q.h, v = Math.sqrt(b.mu / r) * (q.k || 1), a = q.a || 0; const o = { ...q, t0: this.t, s: q.s || { x: Math.cos(a) * r, y: Math.sin(a) * r, vx: Math.sin(a) * v, vy: -Math.cos(a) * v }, now: {} }; this.stuff.push(o); this.place(o); return o; }
    place(o) { RY.fall(W[o.body].mu, o.s, this.t - o.t0, o.now); }
    say(type, d = {}) { d.type = type; d.t = this.t; this.ev.push(d); if (this.hear) this.hear(d); }
    ground() { const s = this.ship; return s.height() - RY.ground(W[s.body], Math.atan2(s.y, s.x)).h; }

    // the big button: light the engines, or drop what is empty and light the next ones
    stage() {
      const s = this.ship; this.list = null; if (!this.started) { this.started = true; s.gas = s.gas || 1; s.light(); this.say('launch'); return true; }
      const d = s.nextDrop(); if (!d.length) return s.light() > 0; this.junk.push(...s.drop(d)); s.light(); this.say('stage', { n: d.length }); return true;
    }
    letGo() { const s = this.ship, l = s.sec.map((q, i) => i).filter(i => s.sec[i].cargo && !s.sec.some(q => q.up === i)); if (!l.length) return null; this.list = null; const out = s.drop([l[0]]), c = out[0]; this.junk.push(c); this.say('cargo', { what: c }); return c; }
    legs(on) { const s = this.ship; if (!s.legp.length) return; s.legs = on ? 1 : 0; s.hull(); this.say('legs', { on }); }
    chute() { const s = this.ship; if (!s.chutes.length) return; s.chute = 1; this.say('armed'); }

    // free fall in space goes by the perfect curve; everything else in small steps
    coasting() { const s = this.ship, b = W[s.body]; return !s.landed && !s.dead && !s.jet && Math.hypot(s.x, s.y) > b.R + b.top && !s.burning(); }
    path() { if (!this.list) { const s = this.ship; this.list = RY.predict(s.body, s, this.t, 4); } return this.list; }
    tick(dt) {
      let left = dt * this.warp, slow = dt * Math.min(this.warp, this.maxStep || 4), guard = 0;
      this.halt = false; if (this.rover) { this.roll(Math.min(slow, .2)); left = 0; }
      while (left > 1e-9 && guard++ < 4000 && !this.halt) {
        const s = this.ship, P = this.pilot; if (this.docked) { this.t += left; this.cling(); break; } if (s.dead) { this.t += left; break; }
        if (s.landed && !(s.burning() && s.power().F > 0)) { let q = left; if (P) q = Math.min(q, P.wait > this.t ? P.wait - this.t : .05); this.t += q; left -= q; this.k = null; this.list = null; this.drive(); continue; }
        if (s.landed) { s.landed = false; s.still = 0; this.list = null; if (!this.flew) this.flew = 1; }
        if (this.shed(Math.min(left, .05), true)) continue;
        if (this.coasting()) {
          const L = this.path(), g = L[0]; let q = Math.min(left, g.t1 - this.t), busy = P && !(P.wait > this.t); if (busy) q = Math.min(q, .05); else if (P) q = Math.min(q, P.wait - this.t); if (this.empty > 0 && s.gas > 0) q = Math.min(q, .05);
          q = Math.max(q, 0); this.t += q; left -= q; RY.fall(W[g.body].mu, g.s, this.t - g.t0, s); if (q < 1) { let n = Math.min(q, .3); while (n > 1e-6) { const h = Math.min(n, .03); s.spin(h); n -= h; } } else if (s.aim != null) { s.a = s.aim; s.w = 0; } else s.w = 0; s.force = 0; s.sp = Math.hypot(s.vx, s.vy); s.rho = 0; s.hot = 0; for (const e of s.eng) e.now = 0; if (s.warm) for (const p of s.p) p.heat *= Math.exp(-.045 * q);
          if (this.t >= g.t1 - 1e-7) { this.list = null; if (g.end === 'out' || g.end === 'in') { const p = RY.pos(g.end === 'out' ? g.body : g.next, this.t), f = g.end === 'out' ? 1 : -1; s.x += f * p.x; s.y += f * p.y; s.vx += f * p.vx; s.vy += f * p.vy; s.body = g.next; this.say('world', { from: g.body, to: g.next }); } else if (g.end === 'down') { const r = Math.hypot(s.x, s.y), b = W[s.body], k = (b.R + b.top - .01) / r; if (k < 1) { s.x *= k; s.y *= k; } this.say(b.air ? 'air' : 'low'); } }
          this.drive(); this.marks(); continue;
        }
        if (slow <= 1e-9) break; const h = Math.min(slow, left, this.warp > 1 ? .025 : .0201); slow -= h; left -= h; this.h = h; this.t += h; this.list = null; s.step(h, this); if (s.dead) break;
        // empty stages fall off by themselves
        this.shed(h);
        this.drive(); this.marks(); if (s.jet || this.stuff.length) this.hook();
      }
      this.debris(Math.min(dt * this.warp, .25)); for (const o of this.stuff) this.place(o);
    }
    // an empty stage falls off after a short moment. In free fall (dry) time has to go on a little for that
    shed(h, dry) { const s = this.ship; if (!this.auto || !this.started || !(s.gas > 0) || s.landed || dry && s.burning()) return false; const e = s.nextDrop(true); if (!e.length) return false; this.empty = (this.empty || 0) + h; if (this.empty > .25) { this.empty = 0; this.list = null; this.junk.push(...s.drop(e)); s.light(); this.say('stage', { n: e.length, auto: true }); return !!dry; } return false; }
    marks() { const s = this.ship, t = this.top, h = s.height(); if (s.body === 'marble' && h > t.h) t.h = h; if (s.sp > t.v) t.v = s.sp; if (s.force > t.g) t.g = s.force; }
    drive() { const P = this.pilot; if (!P || P.wait > this.t + 1e-9) return; const r = P.it.next(); if (r.done) { if (this.pilot === P) { this.pilot = null; this.halt = true; const s = this.ship; s.aim = null; s.keep = s.a; s.jet = null; if (!P.keepGas && !s.landed) s.gas = 0; this.say('pilot', { name: P.name, ok: r.value !== false, why: P.why }); } } else { const was = P.wait; P.wait = typeof r.value === 'number' ? r.value : 0; if (was && !P.wait) this.halt = true; } }
    fly(name, ...args) { this.pilot = { name, wait: 0, it: RY.pilot[name](this, ...args) }; }
    stop() { const s = this.ship; this.pilot = null; s.aim = null; s.keep = null; s.jet = null; this.warp = Math.min(this.warp, 4); }
    // two rings that touch slowly and look at each other lock together
    hook() { const s = this.ship; if (this.docked || this.t < (this.freeAt || 0) || !s.p.some(q => q.d.k === 'dock')) return; for (const o of this.stuff) { if (o.kind !== 'station' || o.body !== s.body) continue; this.place(o); const g = RY.gate(this, o), d = Math.hypot(g.x - g.sx, g.y - g.sy); if (d < 1.1 && Math.abs(RY.wrap(g.look - s.a)) < .35 && Math.hypot(s.vx - o.now.vx, s.vy - o.now.vy) < 1.8) { this.docked = o.id; s.a = g.look; s.w = 0; s.gas = 0; s.jet = null; this.off = [s.x - o.now.x + g.x - g.sx, s.y - o.now.y + g.y - g.sy]; this.cling(); for (const q of s.p) if (q.d.k === 'tank') q.fuel = q.d.fuel; s.tally(); this.list = null; this.pilot = null; this.halt = true; this.say('docked', { id: o.id }); return; } } }
    cling() { const o = this.stuff.find(q => q.id === this.docked), s = this.ship; this.place(o); s.x = o.now.x + this.off[0]; s.y = o.now.y + this.off[1]; s.vx = o.now.vx; s.vy = o.now.vy; s.sp = Math.hypot(s.vx, s.vy); }
    undock() { const s = this.ship; if (!this.docked) return; this.docked = null; this.freeAt = this.t + 20; s.vx -= Math.cos(s.a) * 1.2; s.vy -= Math.sin(s.a) * 1.2; this.list = null; this.say('undocked'); }
    // the rover: rolls along the hills, picks up shiny stones
    outRover() { const s = this.ship, q = s.p.find(p => p.d.id === 'rover'); if (!q || !s.landed || this.rover) return null; const b = W[s.body], at = RY.arc(b, Math.atan2(s.y, s.x)), c = s.cut([q], 'cargo'); s.vx = s.vy = s.w = 0; s.landed = true; s.kept = { now: s, parked: true }; this.junk.push(s); this.lander = s; c.junk = false; c.root = q; this.ship = c; this.rover = { s: at + 6, v: 0 }; this.drove = 0; const r = RY.dice(Math.round(at)); this.rocks = Array.from({ length: 14 }, (z, i) => ({ s: at + 6 + (i % 2 ? -1 : 1) * (40 + (i >> 1) * 70 + r() * 30) })); this.roll(.001); this.say('rover'); return c; }
    roll(dt) { const R = this.rover, s = this.ship, b = W[s.body]; this.t += dt; R.v += s.steer * 3 * dt; if (!s.steer) R.v *= Math.exp(-dt * 1.4); const g0 = RY.ground(b, RY.angleAt(b, R.s)); R.v = Math.max(-11, Math.min(11, R.v - g0.slope * b.g * dt)); R.s += R.v * dt; this.drove += Math.abs(R.v * dt); const a = RY.angleAt(b, R.s), g = RY.ground(b, a), r = b.R + g.h + .52; s.x = Math.cos(a) * r; s.y = Math.sin(a) * r; s.a = a + Math.atan(g.slope); s.landed = true; s.sp = Math.abs(R.v); s.vx = s.vy = 0; for (const q of this.rocks) if (!q.got && Math.abs(q.s - R.s) < 1.6) { q.got = true; this.say('rock'); } }
    // fallen pieces: only as long as you can see them
    debris(dt) {
      const s = this.ship; if (!this.junk.length) return; for (const j of this.junk) { if (j.kept) { if (j.kept.parked) continue; this.place(j.kept); Object.assign(j, { x: j.kept.now.x, y: j.kept.now.y, vx: j.kept.now.vx, vy: j.kept.now.vy }); continue; } j.age += dt; if (!j.landed && !j.dead) { let n = dt; while (n > 1e-6 && !j.dead && !j.landed) { const h = Math.min(n, .025); n -= h; j.step(h, this); } } if (this.warp > 4 || j.age > 40 || j.body !== s.body || Math.hypot(j.x - s.x, j.y - s.y) > 6000) j.gone = true; }
      this.junk = this.junk.filter(j => (!j.gone || j.kept) && !j.dead);
    }
  }
  RY.World = World;
  if (typeof module !== 'undefined') module.exports = RY;
})();
