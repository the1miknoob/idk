/* Blockwing: how things fly. No pictures in here, so the same rules run in the page and in Node.
   Directions: x east, y up, z south. A plane looks along -z. One unit is about 2.4 meters. */
(function () {
'use strict';
const BW = globalThis.BW;
const V = BW.V = {
  add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len: a => Math.hypot(a[0], a[1], a[2]), dist: (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]),
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  rot: (q, v) => { const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; },
  qmul: (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]],
  axis: (a, t) => { const s = Math.sin(t / 2); return [a[0] * s, a[1] * s, a[2] * s, Math.cos(t / 2)]; },
  // heading (0 north, clockwise), climb and bank (right wing down) to a quaternion and back
  ypr: (h, c = 0, b = 0) => V.qmul(V.qmul(V.axis([0, 1, 0], -h), V.axis([1, 0, 0], c)), V.axis([0, 0, 1], -b)),
  dir: (h, c = 0) => [Math.sin(h) * Math.cos(c), Math.sin(c), -Math.cos(h) * Math.cos(c)], head: d => Math.atan2(d[0], -d[2]), wrap: a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
};
const { add, sub, mul, dot, cross, len, norm, rot, qmul } = V, cl = (x, a, b) => x < a ? a : x > b ? b : x;
BW.clamp = cl; const KMH = BW.KMH = .42 / 3.6, G0 = BW.G0 = 7; // km/h to units per second; gravity (a bit friendlier than real)

// ✏️ EDIT: the aircraft. Rough public numbers: stall and top speed in km/h (dry: without afterburner), push = how strongly it speeds up, g = hardest turn, roll in turns, hp, span and length in units
const PI2 = Math.PI / 2, guns = { mg: { rate: 14, dmg: 3.4, v: 330, r: 560 }, mg6: { rate: 20, dmg: 3.6, v: 360, r: 620 }, can: { rate: 11, dmg: 6.5, v: 340, r: 640 }, gat: { rate: 26, dmg: 4.4, v: 430, r: 760 }, big: { rate: 22, dmg: 8.5, v: 420, r: 800 }, chin: { rate: 12, dmg: 6, v: 380, r: 640 } };
const PL = (id, name, year, kind, stall, dry, top, push, g, roll, hp, span, leng, gun, more) => ({ id, name, year, kind, stall, dryK: dry, topK: top, vs: stall * KMH, vd: dry * KMH, vm: top * KMH, push, g, roll, hp, span, len: leng, gun: guns[gun], gunName: gun, leg: 1.6, mis: 0, bomb: 0, flare: 0, ...more });
const PLANES = BW.PLANES = [
  PL('t6', 'T-6 Texan', 1938, 'prop', 105, 335, 350, 4, 5, 1.7, 80, 12.8, 9, 'mg', { cost: 0, about: 'A trainer from 1938. Slow, kind, perfect for learning.' }),
  PL('camel', 'Sopwith Camel', 1917, 'prop', 72, 185, 195, 3.4, 5, 2.2, 55, 8.6, 5.8, 'mg', { cost: 0, fixed: 1, nose: 1, about: 'Two wings, wood and cloth. Slow, but it turns on a coin.' }),
  PL('dr1', 'Fokker Dr.I', 1917, 'prop', 70, 180, 190, 3.8, 5.6, 2.3, 55, 7.2, 5.8, 'mg', { cost: 3, fixed: 1, nose: 1, about: 'Three wings! Climbs like a lift and turns even tighter.' }),
  PL('spit', 'Spitfire', 1938, 'prop', 118, 590, 620, 5.6, 7.2, 2.5, 90, 11.2, 9.2, 'mg6', { cost: 0, about: 'Round wings, light on the stick. A joy to turn.' }),
  PL('p51', 'P-51 Mustang', 1942, 'prop', 150, 690, 720, 5.6, 6.6, 2.4, 100, 11.3, 9.8, 'mg6', { cost: 5, bomb: 2, about: 'Fast and tidy. Keep it quick and it wins.' }),
  PL('p38', 'P-38 Lightning', 1941, 'prop', 148, 650, 680, 6, 6.2, 1.7, 120, 15.8, 11.5, 'mg6', { cost: 8, nose: 1, bomb: 4, about: 'Two engines, two tails, all guns in the nose.' }),
  PL('f4u', 'F4U Corsair', 1942, 'prop', 142, 670, 700, 5.9, 6.8, 2.3, 125, 12.5, 10.2, 'mg6', { cost: 12, bomb: 4, hook: 1, leg: 2, about: 'Bent wings and a huge propeller. Made for ships.' }),
  PL('mig15', 'MiG-15', 1949, 'jet', 190, 1050, 1080, 7.4, 7.6, 2.6, 105, 10.1, 10.1, 'can', { cost: 16, about: 'One of the first great jets. Heavy guns, quick climb.' }),
  PL('a10', 'A-10 Thunderbolt II', 1976, 'jet', 190, 700, 730, 6.4, 6.4, 2, 230, 17.5, 16.3, 'big', { cost: 10, mis: 4, bomb: 8, flare: 8, about: 'A flying tank hunter with a giant gun. Takes a lot of hits.' }),
  PL('harrier', 'AV-8B Harrier II', 1985, 'jet', 200, 1050, 1080, 10, 7.2, 2.6, 120, 9.3, 14.1, 'can', { cost: 22, mis: 4, bomb: 4, flare: 5, vtol: 1, hook: 1, about: 'It can stand still in the air. Pull the power right down to hover.' }),
  PL('mig21', 'MiG-21', 1959, 'jet', 255, 1200, 2150, 10.5, 7.4, 3, 110, 7.4, 14, 'can', { cost: 20, mis: 4, flare: 4, about: 'A dart with a triangle wing. Fast, but don\'t get slow.' }),
  PL('f16', 'F-16 Fighting Falcon', 1978, 'jet', 215, 1150, 2100, 12.5, 9, 3.6, 120, 10.2, 14.8, 'gat', { cost: 0, mis: 4, bomb: 2, flare: 6, about: 'Small, quick and very good at turning.' }),
  PL('f14', 'F-14 Tomcat', 1974, 'jet', 210, 1200, 2450, 12.5, 7.6, 2.5, 150, 17, 18.6, 'gat', { cost: 28, mis: 6, flare: 6, hook: 1, swing: 1, about: 'Wings that swing back when it goes fast. Lands on ships.' }),
  PL('su27', 'Su-27', 1985, 'jet', 205, 1200, 2450, 13, 9, 3.2, 145, 14.4, 20, 'can', { cost: 34, mis: 6, flare: 6, about: 'Big, strong, and it points its nose where others can\'t.' }),
  PL('f22', 'F-22 Raptor', 2005, 'jet', 195, 1350, 2400, 15, 9.6, 3.5, 145, 13.6, 18.9, 'gat', { cost: 45, mis: 6, flare: 8, sly: 1, about: 'Hard to see on radar, so robots notice you late.' }),
  PL('sr71', 'SR-71 Blackbird', 1966, 'jet', 310, 2000, 3500, 15, 4.6, 1.5, 100, 17, 30, 'mg', { cost: 40, unarmed: 1, flare: 8, about: 'The fastest of them all. No guns. It just flies away.' }),
  PL('ah64', 'AH-64 Apache', 1986, 'heli', 0, 290, 300, 7, 3, 1.4, 170, 6, 15, 'chin', { cost: 15, mis: 8, flare: 6, heli: 1, leg: 2.2, about: 'A helicopter. Power is speed, zero is standing in the air.' }),
  PL('mq9', 'MQ-9 Reaper', 2007, 'drone', 125, 460, 480, 3.6, 3.6, 1.3, 75, 20, 11, 'mg', { cost: 18, mis: 6, bomb: 2, flare: 2, about: 'A long-winged drone. Calm and slow, sees everything below.' })
];
// the invented robot air force
const ROBOTS = BW.ROBOTS = [
  PL('dart', 'Dart', 0, 'bot', 95, 420, 430, 4.6, 5.4, 2, 58, 7, 7, 'mg', { pts: 100 }),
  PL('manta', 'Manta', 0, 'bot', 170, 900, 950, 8.5, 7, 2.6, 105, 10, 8, 'can', { mis: 2, flare: 2, pts: 200 }),
  PL('needle', 'Needle', 0, 'bot', 190, 1150, 1900, 13, 9, 3.4, 150, 9, 14, 'gat', { mis: 4, flare: 3, pts: 400 }),
  PL('brick', 'Brick', 0, 'bot', 130, 430, 440, 3.4, 2.4, .8, 340, 24, 16, 'mg', { turrets: 1, heavy: 1, pts: 350 }),
  PL('whale', 'Whale', 0, 'bot', 20, 90, 90, 1, 1.2, .3, 900, 26, 60, 'mg', { turrets: 3, heavy: 1, ship: 1, pts: 900 }),
  PL('cargo', 'Cargo plane', 0, 'friend', 130, 460, 470, 3.6, 2.4, .9, 420, 24, 20, 'mg', { heavy: 1, pts: 0 })
];
for (const t of [...PLANES, ...ROBOTS]) { t.jet = t.kind === 'jet' || t.id === 'manta' || t.id === 'needle'; t.cd = t.push * (t.jet ? .85 : .5) / (t.vd * t.vd); t.more = Math.max(t.push * .12, t.cd * t.vm * t.vm - t.push * .85); t.ind = t.jet ? .13 : .1; t.corner = t.heli ? t.vd * .6 : t.vs * Math.sqrt(t.g) * 1.12; }
BW.type = id => PLANES.find(t => t.id === id) || ROBOTS.find(t => t.id === id);

let uid = 0;
BW.plane = function (id, pos, h, o = {}) { const t = BW.type(id), v0 = o.speed !== undefined ? o.speed : t.heli ? 0 : Math.max(t.vs * 1.9, t.vd * .62); return { uid: ++uid, t, pos: pos.slice(), q: V.ypr(h, o.climb || 0, 0), v: mul(V.dir(h, o.climb || 0), v0), w: [0, 0, 0], thr: o.ground ? 0 : .75, boost: 0, brake: 0, gear: o.ground ? 1 : 0, flap: o.ground ? 1 : 0, ground: !!o.ground, hp: t.hp, max: t.hp, hurt: [0, 0, 0, 0], c: { roll: 0, pitch: 0, yaw: 0, n: null }, g: 1, a: 0, heat: 0, team: 1, h, hov: !!(t.heli || (t.vtol && o.ground && o.hov)), mis: t.mis, bomb: t.bomb, flare: t.flare, t0: 0, boostLeft: 1, agl: 99 }; };
const axes = BW.axes = p => { p.F = rot(p.q, [0, 0, -1]); p.U = rot(p.q, [0, 1, 0]); p.R = cross(p.F, p.U); return p; };

// ---- one small step of flying. S is the world: { L: land, decks: [ships to land on], wind }. p.real: can stall and spin
BW.TOP = 2600;   // ✏️ EDIT: how high you can fly, in meters
BW.fly = function (p, dt, S) {
  const t = p.t; axes(p); p.touch = null; if (t.heli || p.hov) return hover(p, dt, S);
  const { F, U, R } = p, c = p.c, vel = Math.max(.5, len(p.v)), vh = mul(p.v, 1 / vel), vf = Math.max(dot(p.v, F), 1), a = Math.atan2(-dot(p.v, U), vf), b = Math.atan2(dot(p.v, R), vf), wing = Math.max(p.hurt[1], p.hurt[2]);
  const vs = t.vs * (p.flap ? .82 : 1) * (1 + wing * .25), qs = vel * vel / (vs * vs), AS = .3, x = a / AS; // qs: how many g the wings can carry right now
  const lift = Math.abs(x) <= 1 ? x : Math.sign(x) * Math.max(.3, 1 - (Math.abs(x) - 1) * 1.3); let n = cl(qs * lift, -t.g * .6, t.g * 1.06); p.stall = Math.abs(x) > 1.02 && !p.ground;
  // what the pilot wants: c.n is a number of g (from the helper), otherwise the stick
  const neutral = p.ground ? 0 : U[1], nw = c.n !== null ? c.n : c.pitch >= 0 ? neutral + c.pitch * (t.g - neutral) : neutral + c.pitch * (t.g * .45 + neutral), lim = p.real && c.pitch > .85 && c.n === null ? 1.35 : .94, at = cl(nw / Math.max(.05, qs), -.65, lim) * AS;
  const auth = Math.min(1, qs * .55) * (1 - p.hurt[3] * .45), path = (n - U[1]) * G0 / vel; let wx = p.ground ? cl(c.n !== null ? c.n - 1 : c.pitch, -1, 1) * .5 * cl((vel / vs - .75) * 3, 0, 1) - (a > .22 ? .2 : 0) - (p.ground && F[1] > .22 ? .4 : 0) : path + (at - a) * 5.5 * auth;
  let wr = p.ground ? -dot(R, [0, -1, 0]) * -6 : c.roll * t.roll * cl((vel / vs - .45) / 1.1, .06, 1) * (1 - wing * .35) + (p.hurt[2] - p.hurt[1]) * .5; let wy = b * 3.4 * Math.min(1, qs) + c.yaw * .55 * auth;
  if (p.ground) { wr = cl(R[1] * 5, -2, 2); wy = cl(c.yaw + c.roll, -1, 1) * cl(vel / 8, 0, 1) * (1 - cl(vel / (t.vs * 2.4), 0, .75)) * .9; }
  if (p.stall && p.real) { wr += Math.sin(p.uid * 7 + S.t * 1.7) * (Math.abs(x) - 1) * 5; wx -= .25; wy += Math.sin(p.uid * 3 + S.t) * .4; } if (p.real && t.kind === 'prop' && !p.ground) wr -= p.thr * .12 * cl(1.6 - vel / vs / 1.6, 0, 1);
  const lag = Math.min(1, dt * 9); p.w[0] += (cl(wx, -2.2, 2.6) - p.w[0]) * lag; p.w[1] += (wy - p.w[1]) * lag; p.w[2] += (wr - p.w[2]) * Math.min(1, dt * (t.heavy ? 3 : 7));
  // push, air and weight
  const pw = p.thr * (1 - p.hurt[0] * .6) * (p.dead ? 0 : 1), sp = Math.min(1.2, vel / t.vd), bo = p.boost && p.thr > .5 && !p.dead ? 1 : 0; let T = t.push * pw * (t.jet ? 1 - .15 * sp : 1 - .5 * sp) + bo * t.more * (1 - p.hurt[0]);
  const Dg = t.cd * vel * vel * (1 + (p.gear ? .5 : 0) + (p.flap ? .4 : 0)) + t.ind * G0 * n * n / Math.max(.6, qs) + (p.brake ? 2.5 + vel * .05 : 0) + (p.stall ? 3 : 0);
  const Ld = norm(cross(R, vh)); let ac = add(add(mul(F, T), Ld, n * G0), vh, -Dg); ac[1] -= G0; ac = add(ac, R, -b * Math.min(qs, 14) * G0 * .9); const thin = cl((p.pos[1] - BW.TOP - 150) / 500, 0, 4); if (thin) { ac[1] -= thin * (G0 * 1.2 + Math.max(0, p.v[1]) * 1.5); ac = add(ac, F, -T * Math.min(.7, thin)); }   /* thin air: nobody gets so high that the ground is out of sight */ if (S.gust && !p.ground) { const g = S.gust * G0 * .5, k = p.uid * 11; ac[1] += Math.sin(S.t * 2.3 + k) * Math.sin(S.t * 5.1 + k) * g; ac[0] += Math.sin(S.t * 1.9 + k * 2) * g; p.w[2] += Math.sin(S.t * 3.7 + k) * S.gust * dt * 2.4; }
  p.v = add(p.v, ac, dt); p.pos = add(p.pos, p.v, dt); p.a = a; p.g = n; p.speed = vel; p.spin(dt); land(p, dt, S);
};
// the wheels: soft and level is a landing, everything else is a crash
function land(p, dt, S) {
  const t = p.t; let g = BW.solid(S.L, p.pos[0], p.pos[2]), field = null, dv = null; for (const d of S.decks || []) { const x = p.pos[0] - d.pos[0], z = p.pos[2] - d.pos[2], f = V.dir(d.h), along = x * f[0] + z * f[2], side = -x * f[2] + z * f[0]; if (Math.abs(along) < d.len / 2 && Math.abs(side) < d.wid / 2 && p.pos[1] > d.y - 3) { g = d.y; field = d; dv = d.v; } }
  p.agl = p.pos[1] - g - t.leg; p.floor = g; if (p.agl > .02) { if (p.agl > .6) p.ground = false; return; }
  const down = -p.v[1], was = p.ground, up = p.U[1], sea = g <= 0; if (!field) field = BW.runway(S.L, p.pos[0], p.pos[2], 1.5); const flat = field || Math.abs(BW.solid(S.L, p.pos[0] + p.v[0] * .15, p.pos[2] + p.v[2] * .15) - g) < 1;
  if (!was) { const ok = p.gear && !sea && down < (p.real ? 5.5 : 8) && up > .8 && p.F[1] > -.24 && flat && !p.dead; if (!ok) { p.crash = sea ? 'water' : !p.gear ? 'wheels' : down >= (p.real ? 5.5 : 8) ? 'hard' : 'ground'; p.pos[1] = g + .3; return; } p.touch = { down, bank: Math.acos(Math.min(1, up)), field, speed: len(p.v) }; }
  p.ground = true; p.gear = 1; p.pos[1] = g + t.leg; if (p.v[1] < 0) p.v[1] = 0; if (was && p.agl < -3) { p.crash = 'ground'; return; }
  let rel = dv ? sub(p.v, dv) : p.v; const sp = Math.hypot(rel[0], rel[2]), stop = (p.brake ? 7 : p.thr < .06 ? 2.2 : .25) + (field ? 0 : 1.2) + (field && field.deck && t.hook && p.thr < .3 && sp > 2 ? 26 : 0); const f = norm([p.F[0], 0, p.F[2]]), side = -rel[0] * f[2] + rel[2] * f[0], along = Math.max(0, rel[0] * f[0] + rel[2] * f[2] - Math.min(sp, stop * dt)), s2 = side * Math.max(0, 1 - dt * 6);
  p.v = [f[0] * along - f[2] * s2 + (dv ? dv[0] : 0), p.v[1], f[2] * along + f[0] * s2 + (dv ? dv[2] : 0)]; p.field = field; if (p.F[1] < 0) p.w[0] = Math.max(p.w[0], -p.F[1] * 3);
}
// helicopters, and the Harrier when it stands in the air: c.x turns, c.y goes up and down, power is speed
function hover(p, dt, S) {
  const t = p.t, c = p.c, top = t.heli ? t.vd : t.vs * 1.3, x = c.x || 0, y = c.y || 0, k = p.dead ? 0 : 1; p.h += x * 1.25 * dt * k * (p.ground ? 0 : 1); p.spd = p.spd || 0; const want = (p.ground && y <= 0 ? 0 : (t.heli ? p.thr : cl((p.thr - .12) / .5, 0, 1)) * top) * (1 - p.hurt[0] * .4) - (p.brake ? 9 : 0); p.spd += cl(want - p.spd, -14 * dt, 9 * dt);
  const f = V.dir(p.h), vy = p.dead ? p.v[1] - G0 * dt : y * 17, d = [f[0] * p.spd, vy, f[2] * p.spd], m = Math.min(1, dt * 1.6); p.v = p.dead ? [p.v[0], vy, p.v[2]] : add(p.v, sub(d, p.v), m); if (S.gust) p.v[0] += Math.sin(S.t * 2.1 + p.uid) * S.gust * dt * 4; p.pos = add(p.pos, p.v, dt);
  p.tilt = p.tilt || [0, 0]; p.tilt[0] += (cl(-(want - p.spd) * .02 - (t.heli ? p.spd / top * .2 : 0), -.32, .3) - p.tilt[0]) * dt * 3; p.tilt[1] += (x * (.12 + p.spd / top * .5) - p.tilt[1]) * dt * 3; if (p.dead) p.h += dt * 4; p.q = V.ypr(p.h, p.tilt[0], p.tilt[1]); p.speed = len(p.v); p.g = 1; p.a = 0; p.stall = false; const g0 = p.gear; p.gear = 1; land(p, dt, S); p.gear = p.agl < 60 ? 1 : g0; if (p.ground && !p.dead) { p.v = p.field && p.field.v ? p.field.v.slice() : [0, 0, 0]; if (y > 0) { p.v[1] = 6; p.pos[1] += .1; p.ground = false; } }
  if (t.vtol && p.spd > t.vs * 1.12 && p.thr > .55) { p.hov = false; p.v = mul(f, Math.max(p.spd, t.vs * 1.2)); p.boostLeft = 1; }
}
const spinIt = function (dt) { const [a, b, c] = this.w; this.q = qmul(this.q, [a * dt / 2, -b * dt / 2, -c * dt / 2, 1]); const l = Math.hypot(...this.q); this.q = this.q.map(v => v / l); };
const make = BW.plane; BW.plane = (...a) => { const p = make(...a); p.spin = spinIt; return axes(p); };

// ---- the helper pilot: flies towards a direction d by itself (rolls so that the goal is above the wings, then pulls). Beginners and robots both use it
BW.steer = function (p, d, o = {}) {
  const c = p.c, t = p.t; if (t.heli || p.hov) { const e = V.wrap(V.head(d) - p.h); c.x = cl(e * 2, -1, 1); c.y = cl(d[1] * (o.up || 2.2), -1, 1); return; }
  const { F, U, R } = p, vel = p.speed || len(p.v), along = dot(d, F), off = Math.acos(cl(along, -1, 1)); let s = sub(d, mul(F, along)); const sl = len(s); s = sl > 1e-4 ? mul(s, 1 / sl) : [0, 0, 0]; const max = t.g * (o.g || 1) * G0, rate = Math.min(max, vel * Math.min(off * (o.k || 2.3), 2.5));
  let A = add([0, G0, 0], s, rate); A = sub(A, mul(F, dot(A, F))); let n = len(A) / G0, up = norm(A); const side = Math.hypot(A[0], A[2]); if (up[1] < .2 && (o.soft || off < .5) && side < Math.abs(A[1]) * 1.3) { n = cl(A[1] / G0, -1.3, 1); up = norm(sub([0, 1, 0], mul(F, F[1]))); }
  const er = Math.atan2(dot(up, R), dot(up, U)); c.roll = cl((er * 3.2 - p.w[2] * .25) / t.roll, -1, 1); c.n = cl(n, -1.3, t.g * (o.g || 1)) * (n > 0 ? Math.max(.1, Math.cos(er)) : 1); c.yaw = Math.abs(er) < .5 ? cl(dot(d, R) * 1.2, -.5, .5) : 0; c.pitch = 0;
};
// how steep you have to climb to get over the ground ahead (radians; very negative when all is free)
BW.guard = function (p, S, h, room = 26, T = 5) { const v = Math.max(20, p.speed || len(p.v)); T = Math.max(T, v / (p.t.g * G0) * T * .42); const n = Math.min(16, Math.ceil(T * 1.8)); let need = -9; for (let i = 1; i <= n; i++) { const s = v * T * i / n, g = BW.solid(S.L, p.pos[0] + Math.sin(h) * s, p.pos[2] - Math.cos(h) * s) + room; need = Math.max(need, Math.atan2(g - p.pos[1], s)); } return need; };
// if the way we are flying now ends in the ground: wings level and up, everything else can wait
BW.safe = function (p, S, d, room, T = 3.4) { const hv = V.head(p.v), now = Math.asin(cl(p.v[1] / Math.max(1, len(p.v)), -1, 1)), need = BW.guard(p, S, hv, room, T); if (need < now - .03) return null; return V.dir(hv + cl(V.wrap(V.head(d) - hv), -.35, .35), cl(Math.max(need + .16, Math.asin(cl(d[1], -1, 1))), -1.1, 1.15)); };
// is there a runway or a ship right ahead? Then the helper lets you go down to land
BW.nearField = function (p, S) { const h = V.head(p.v); for (const f of [...S.L.sites, ...(S.decks || [])]) { if (f.k === 'city') continue; const c = f.pos || [f.x, 0, f.z], a = f.k ? (f.d ? PI2 : 0) : f.h, d = V.dir(a), x = p.pos[0] - c[0], z = p.pos[2] - c[2], along = x * d[0] + z * d[2], side = Math.abs(-x * d[2] + z * d[0]), out = Math.max(0, Math.abs(along) - f.len / 2), e = Math.abs(V.wrap(h - a)); if (out < 950 && side < 40 + out * .4 && (e < .7 || e > 2.44)) { p.out = out; p.low = (f.k ? f.h : f.y) + p.t.leg + 2.5 + Math.max(0, out - 25) * .06; return f; } } return null; };
// easy flying: stick left and right turns, up and down climbs. Let go and the plane flies level again
BW.easy = function (p, x, y, S, free) {
  const h0 = p.t.heli || p.hov ? p.h : V.head(p.speed > 3 ? norm(p.v) : p.F); if (p.t.heli || p.hov) { p.c.x = x; p.c.y = y; if (!p.ground && !free && p.agl < 9 && y > -.1 && p.spd > 12) p.c.y = Math.max(y, .5); return; }
  if (p.ground) { p.c.n = null; p.c.pitch = p.speed > p.t.vs * .95 ? Math.max(y, .55) : 0; p.c.roll = x; p.c.yaw = 0; return; }
  let climb = Math.min(y * 1.0, (BW.TOP - p.pos[1]) / 600); if (!free && p.gear && BW.nearField(p, S)) { free = 1; x *= cl((p.agl || 0) / 16, .12, 1); climb = Math.max(climb, -(.045 + Math.max(0, p.agl) * .007)); if (p.out > 0 && p.pos[1] < p.low) { climb = Math.max(climb, .03 + (p.low - p.pos[1]) * .03); p.thr = Math.max(p.thr, p.speed < p.t.vs * 1.5 && !p.dry ? .6 : 0); } } const slow = p.speed < p.t.vs * 1.35; if (slow) climb = Math.min(climb, (p.speed / p.t.vs - 1.12) * .8); if (!free) { const need = BW.guard(p, S, h0 + x * .3, 16 + p.t.span * .5, 3.4); if (need > climb) { climb = Math.min(1.1, need + .06); if (need > .05) p.thr = Math.max(p.thr, .85); } }
  const up = !free && !slow && BW.safe(p, S, V.dir(h0 + x * 1.05, climb), 12 + p.t.span * .5, 2.6); if (up) return BW.steer(p, up, { soft: 1, g: 1, k: 3.2 });
  BW.steer(p, V.dir(h0 + x * 1.05, climb), { soft: 1, k: 2.1 + Math.abs(x) * 1.2, g: .45 + .5 * Math.max(Math.abs(x), Math.abs(y)) });
};
// full control: stick left and right rolls, back pulls
BW.manual = function (p, x, y, yaw) { if (p.t.heli || p.hov) { p.c.x = cl(x + yaw, -1, 1); p.c.y = y; return; } p.c.n = null; p.c.roll = x; p.c.pitch = y; p.c.yaw = yaw; };
if (typeof module !== 'undefined') module.exports = BW;
})();
