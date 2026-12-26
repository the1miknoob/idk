/* Blockwing: one flight from start to end. Holds everything that moves and lets the time run. No pictures, no sound: it only notes what happened in ev. */
(function () {
'use strict';
const BW = globalThis.BW, V = BW.V;
BW.Sim = class {
  constructor(o = {}) { Object.assign(this, { land: 'isles', hour: 10, storm: 0, level: 0, ...o }); this.L = BW.LANDS[this.land]; this.t = 0; this.planes = []; this.decks = []; this.shots = []; this.rockets = []; this.bombs = []; this.flares = []; this.units = []; this.rings = []; this.ev = []; this.men = []; this.gust = o.gust !== undefined ? o.gust : this.storm * .5; this.skill = BW.LEVELS ? BW.LEVELS[this.level].skill : .3; this.score = 0; this.stat = { kills: 0, shots: 0, hits: 0, lost: 0 }; }
  add(id, pos, h = 0, o = {}) { const p = BW.plane(id, pos, h, o); Object.assign(p, { name: p.t.name, ...o }); if (o.speed === undefined) delete p.speed; p.speed = V.len(p.v); if (o.man !== undefined) { this.men[o.man] = p; p.in = { x: 0, y: 0, yaw: 0, fire: 0, second: 0 }; } this.planes.push(p); return p; }
  note(k, o) { this.ev.push({ k, ...o }); }
  step(dt) { this.t += dt;
    for (const d of this.decks) { d.pos = V.add(d.pos, d.v, dt); }
    for (const p of this.planes) { if (p.gone) continue; p.t0 += dt;
      if (p.in && !p.dead) this.hand(p, dt); else if (p.ai && this.think) this.think(p, dt);
      if (p.dead && !p.ground) { p.c = { ...p.c, n: null, pitch: -.12, roll: p.fall || .5, yaw: 0, x: .5, y: -1 }; }
      BW.fly(p, dt, this); if (p.touch) this.note('touch', { p, ...p.touch }); if (p.crash) this.crash(p); }
    if (this.fight) this.fight(dt); if (this.rules) this.rules(dt); this.planes = this.planes.filter(p => !p.gone || p.in); }
  // the visitor's stick and power become commands for the plane. help 0: easy, 1: full control without stall, 2: real
  hand(p, dt) { const i = p.in, t = p.t; p.real = i.help === 2; if (i.help) BW.manual(p, i.x, i.y, i.yaw || 0); else BW.easy(p, i.x, i.y, this); if (i.yaw && !i.help) p.c.yaw = i.yaw;
    p.brake = i.brake; p.boostLeft = Math.min(1, p.boostLeft + dt * .07); p.boost = i.boost && p.boostLeft > .02 && p.thr > .1 ? 1 : 0; if (p.boost) { p.boostLeft -= dt * (t.jet ? .09 : .14); if (p.thr < 1) p.thr = Math.min(1, p.thr + dt); if (p.boostLeft <= .03) i.boost = 0; }
    // wheels and flaps work by themselves when you fly low and slow
    if (!t.heli && !p.hov && i.autoGear !== false) { const low = p.agl < 62, want = p.ground || (low && p.speed < t.vs * 2.35 && p.thr < .72) ? 1 : 0; if (want !== p.gear) { p.gear = want; this.note('gear', { p }); } } p.flap = p.ground || (p.gear && p.speed < t.vs * 2.4) || p.speed < t.vs * 1.3 ? 1 : 0;
    if (t.vtol && !p.hov && !p.ground && p.thr < .22 && p.speed < t.vs * 1.45) { p.hov = true; p.h = V.head(p.F); p.spd = p.speed; p.tilt = [0, 0]; this.note('hover', { p }); } }
  crash(p) { if (p.gone) return; p.gone = true; p.hp = 0; this.note('crash', { p, how: p.crash, pos: p.pos.slice() }); }
};
if (typeof module !== 'undefined') module.exports = BW;
})();
