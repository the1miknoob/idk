/* more.js: drones that fly things from pad to pad, and robot raids (only if you want them). Runs in Node too. */
'use strict';
(() => {
  const D = typeof DATA !== 'undefined' ? DATA : require('./data.js'), S = typeof SIM !== 'undefined' ? SIM : require('./sim.js'), { K, KIND, ITEMS } = D, P = S.Sim.prototype, SHELL = 21;
  // ✏️ EDIT: drones and robots. speed = blocks a step (30 steps a second)
  const FLY = .55, LOAD = 20, ROBOT = { speed: .035, hp: 3, every: 30 * 150, warn: 30 * 25 }, GUN = { range: 9, wait: 14, room: 30 };
  const mid = m => [m.x + m.s / 2, m.y + m.s / 2];

  P.acceptMore = function (m, item) {
    if (m.k === K.TURRET) { if (item !== SHELL || m.inv[0] >= GUN.room) return false; m.inv[0]++; return true; }
    if (m.inv[0] >= LOAD * 2 || m.inv[0] && m.inv[1] !== item) return false;   // a pad: things wait for the drone
    m.inv[1] = item; m.inv[0]++; return true;
  };
  P.stepMore = function () {
    let dem = 0;
    this.fly = this.fly || [];
    for (const m of this.machs) {
      if (m.k === K.DRONE) {
        m.st = 0; if (m.air || m.inv[0]) dem += 5;
        m.idle++;
        if (m.air || !m.inv[0] || m.inv[0] < LOAD && m.idle < 90) continue;
        const to = this.machs.filter(o => o.k === K.DRONE && o !== m && o.set === m.set && o.buf + LOAD <= 80 && (!o.buf || o.item === m.inv[1]) && !o.inv[0]).sort((a, b) => a.buf - b.buf)[0];
        if (!to) { m.st = 2; m.item = m.inv[1]; continue; }
        const n = Math.min(LOAD, m.inv[0]); m.inv[0] -= n; m.air = true; m.idle = 0;
        this.fly.push({ a: m, b: to, item: m.inv[1], n, t: 0, T: Math.hypot(to.x - m.x, to.y - m.y) / FLY + 12, back: false });
      } else if (m.k === K.TURRET) { m.st = m.inv[0] ? 0 : 1; m.miss = SHELL; if (m.cool > 0) m.cool--; }
    }
    if (this.fly.length) this.fly = this.fly.filter(f => {
      if (!this.at[f.a.y * this.w + f.a.x] || this.at[f.a.y * this.w + f.a.x] !== f.a) return false;
      f.t += this.sat > .3 ? 1 : .3; if (f.t < f.T) return true;
      if (f.back) { f.a.air = false; return false; }
      if (this.at[f.b.y * this.w + f.b.x] === f.b) { if (f.b.item !== f.item) { f.b.item = f.item; this.dirty = true; } f.b.buf += f.n; }
      f.back = true; f.t = 0; f.n = 0; return true;
    });
    if (this.raid && this.raid.on) this.stepRaid();
    return dem;
  };

  /* ---- raids ---- */
  P.raids = function (on) { this.raid = Object.assign({ wave: 0, next: 0, bots: [], shots: [], broken: [], seed: 5, beaten: 0 }, this.raid || {}, { on }); if (on) this.raid.next = this.tick + ROBOT.every; else this.raid.bots = []; };
  P.stepRaid = function () {
    const R = this.raid, rnd = () => { R.seed = Math.imul(R.seed ^ R.seed >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; return ((R.seed ^ R.seed >>> 13) >>> 0) / 4294967296; };
    if (!R.bots.length && R.next - this.tick === ROBOT.warn) { R.dir = rnd() * 6.283; this.ev.push([2, R.dir]); }
    if (this.tick >= R.next && !R.bots.length) {
      R.wave++; const n = 2 + Math.floor(R.wave * 1.4), a = R.dir === undefined ? rnd() * 6.283 : R.dir;
      for (let i = 0; i < Math.min(40, n); i++) { const d = 30 + rnd() * 6, b = a + (rnd() - .5) * .5, big = R.wave > 3 && i % 5 === 4, hp = (ROBOT.hp + R.wave * .5) * (big ? 4 : 1); R.bots.push({ x: this.w / 2 + Math.cos(b) * d, y: this.h / 2 + Math.sin(b) * d, hp, max: hp, big, go: 0, hit: 0 }); }
      this.ev.push([3, R.wave]);
    }
    if (R.bots.length) {
      const goals = this.machs.filter(m => m.k !== K.HUB);
      for (const b of R.bots) {
        if (b.go-- <= 0 || !b.aim || this.at[b.aim.y * this.w + b.aim.x] !== b.aim) {
          b.go = 45; let best = 1e9; b.aim = null;
          for (const m of goals) { const [x, y] = mid(m), d = Math.hypot(x - b.x, y - b.y) - (m.k === K.TURRET ? 2 : 0); if (d < best) { best = d; b.aim = m; } }
          if (!b.aim) { R.bots = []; break; }
        }
        const [x, y] = mid(b.aim), d = Math.hypot(x - b.x, y - b.y), v = ROBOT.speed * (b.big ? .7 : 1);
        if (d > b.aim.s / 2 + .5) { b.x += (x - b.x) / d * v; b.y += (y - b.y) / d * v; }
        else if (++b.hit % 24 === 0) {
          b.aim.hp = (b.aim.hp === undefined ? b.aim.s * 9 : b.aim.hp) - (b.big ? 3 : 1); this.ev.push([4, b.aim.x + b.aim.s / 2, b.aim.y + b.aim.s / 2]);
          if (b.aim.hp <= 0) { const p = this.remove(b.aim.x, b.aim.y); if (p) R.broken.push(p); this.ev.push([5, x, y]); }
        }
      }
      for (const m of this.machs) if (m.k === K.TURRET && m.inv[0] && !(m.cool > 0)) {
        const [x, y] = mid(m); let best = GUN.range, t = null; for (const b of R.bots) { const d = Math.hypot(b.x - x, b.y - y); if (b.hp > 0 && d < best) { best = d; t = b; } }
        if (!t) continue;
        m.inv[0]--; m.cool = GUN.wait; m.aim = Math.atan2(t.y - y, t.x - x); t.hp -= 2; R.shots.push({ x, y, x2: t.x, y2: t.y, t: this.tick }); this.ev.push([6]);
        if (t.hp <= 0) { this.stock[9] += t.big ? 20 : 5; R.beaten++; this.ev.push([7, t.x, t.y]); }
      }
      R.bots = R.bots.filter(b => b.hp > 0);
      if (!R.bots.length) { R.next = this.tick + ROBOT.every; this.ev.push([8, R.wave]); for (const m of this.machs) m.hp = undefined; }
    }
    if (R.shots.length) R.shots = R.shots.filter(s => this.tick - s.t < 5);
  };
  P.rebuild = function () { const R = this.raid; if (!R) return 0; let n = 0; for (const p of R.broken) if (this.place(p)) n++; R.broken = []; return n; };

  if (typeof ART !== 'undefined') window.MORE = {         // the pictures for both
    draw(g, X, Y, Z, sim, a, now, calm) {
      ART.use(g);
      if (sim.raid) {
        for (const s of sim.raid.shots) ART.line([[X + s.x * Z, Y + s.y * Z], [X + s.x2 * Z, Y + s.y2 * Z]], '#ffe27a', .09 * Z);
        for (const b of sim.raid.bots) {
          g.save(); g.translate(X + b.x * Z, Y + b.y * Z - (calm ? 0 : Math.abs(Math.sin(now / 110 + b.x)) * .08 * Z)); const s = Z * (b.big ? 1.5 : .95); g.scale(s, s);
          ART.box(-.42, .28, .84, .16, .08, 'rgba(0,0,0,.22)'); ART.key(-.4, .1, .26, .3, .06, '#434b61', '#262c3b', .06); ART.key(.14, .1, .26, .3, .06, '#434b61', '#262c3b', .06); ART.key(-.38, -.42, .76, .68, .14, b.big ? '#8b5cf0' : '#e5534b', b.big ? '#5a35ad' : '#98302a', .1);
          ART.box(-.26, -.3, .52, .24, .08, '#1d2333'); const q = Math.sin(now / 400 + b.y) * .05; ART.dot(-.12 + q, -.18, .06, '#ffd25e'); ART.dot(.12 + q, -.18, .06, '#ffd25e'); ART.line([[0, -.42], [0, -.58]], '#8f9bb0', .05); ART.dot(0, -.6, .06, '#ffd25e');
          if (b.hp < b.max) { ART.box(-.36, -.78, .72, .1, .05, 'rgba(0,0,0,.35)'); ART.box(-.36, -.78, .72 * b.hp / b.max, .1, .05, '#62e08e'); } g.restore();
        }
      }
      for (const f of sim.fly || []) {
        const [ax, ay] = mid(f.back ? f.b : f.a), [bx, by] = mid(f.back ? f.a : f.b), u = Math.min(1, (f.t + a) / f.T), e = u * u * (3 - 2 * u), x = X + (ax + (bx - ax) * e) * Z, y = Y + (ay + (by - ay) * e) * Z, up = Math.min(1, Math.sin(u * Math.PI) * 2.4) * 1.3 * Z;
        g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(x, y + .25 * Z, .42 * Z, .2 * Z, 0, 0, 7); g.fill(); this.drone(g, x, y - up, Z, now, calm); if (f.n) { const w = .66 * Z; g.drawImage(ART.big(f.item), x - w / 2, y - up + .12 * Z, w, w); }
      }
    },
    drone(g, x, y, Z, now, calm) {
      const p = ART.part('drone'), w = 1.1 * Z; g.drawImage(p, x - w / 2, y - w / 2, w, w);
      ART.use(g); for (const [i, j] of [[-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3]]) { g.save(); g.translate(x + i * Z * 1.02, y + j * Z * 1.02); g.rotate(calm ? .5 : now / 30 + i); ART.line([[-.2 * Z, 0], [.2 * Z, 0]], 'rgba(223,229,238,.9)', .07 * Z); g.restore(); }
    },
  };
})();
