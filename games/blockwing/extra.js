/* Blockwing: pictures for the fights: tracers, missiles, flares, bombs, rings, things on the ground, and what every event looks like. */
(function () {
'use strict';
const BW = globalThis.BW, V = BW.V, { add, sub, mul, norm, len } = V, R = Math.random, P = BW.View.prototype;
P.extra = function (dt, list) {
  const D = this.d, S = this.sim, t = this.t;
  for (const s of S.shots) { const q = BW.face(s.v), c = s.team === 1 ? [255, 226, 120] : [255, 110, 90]; D.box(s.pos[0], s.pos[1], s.pos[2], .16, .16, 3.4, q, c[0], c[1], c[2], 1, 1); }
  for (const p of S.planes) if (p.firing && R() < .7) { const g = add(add(p.pos, p.F, p.t.len * .5), p.R, (p.barrel || 1) * (p.t.jet || p.t.nose ? .5 : p.t.span * .2)); D.glow(g[0], g[1], g[2], 2.2 + R() * 1.6, 255, 210, 120, .9); }
  for (const m of S.rockets) { const q = BW.face(m.v), d = norm(m.v); D.box(...m.pos, .22, .22, 1.5, q, 240, 244, 250, 1, 0); D.box(...add(m.pos, d, -1.1), .7, .08, .35, q, 220, 70, 60, 1, 0); const b = add(m.pos, d, -2); D.glow(b[0], b[1], b[2], 5, 255, 180, 90, 1); m.pt = (m.pt || 0) - dt; if (m.pt <= 0 && dt) { m.pt = .028; this.puff(b, [R() - .5, R() - .5, R() - .5], .9, 1.5, [246, 248, 252], [220, 226, 236], { a: .5, grow: 2.4 }); } }
  for (const f of S.flares) { D.box(...f.pos, .35, .35, .35, null, 255, 240, 200, 1, 1); D.glow(...f.pos, 9 + R() * 3, 255, 200, 110, Math.min(1, f.life)); if (dt && R() < dt * 30) this.puff(f.pos, [0, 1, 0], .7, 1, [250, 246, 240], [200, 200, 206], { a: .4, grow: 2 }); }
  for (const b of S.bombs) D.box(...b.pos, .4, .4, 1.3, BW.face(b.v), 70, 78, 70);
  for (const u of S.units) { if (u.gone) continue; const id = 'u-' + u.k; if (!D.models[id]) D.model(id, BW.shape(id)); const m = u.vm || (u.vm = { id, turn: [], show: [], c1: [1, 1, 1], c2: [1, 1, 1] }); m.p = u.k === 'balloon' ? add(u.pos, [0, Math.sin(t * 1.3 + u.pos[0]) * 1.2, 0]) : sub(u.pos, [0, u.t.r * .45, 0]); if (u.k === 'balloon') { m.c1 = u.col || [1, .3, .3]; m.shadow = undefined; } else { m.shadow = u.pos[1] - u.t.r * .45; if (u.hp < u.max * .5 && R() < dt * 9) this.puff(u.pos, [0, 5, 0], 2, 2, [80, 78, 82], [150, 150, 156], { a: .5, grow: 2.4 }); } m.q = V.ypr(u.h || 0); m.turn[1] = u.k === 'radar' ? t * 1.6 : -V.wrap((u.look || u.h || 0) - (u.h || 0)); m.hurt = [1 - u.hp / u.max, 0, 0]; list.push(m); }
  for (const d of S.decks) { const id = 'ship'; if (!D.models[id]) D.model(id, BW.shape(id)); list.push({ id, p: [d.pos[0], 0, d.pos[2]], q: V.ypr(d.h), c1: [1, 1, 1], c2: [1, 1, 1] }); if (t % .3 < dt) this.puff(add(d.pos, V.dir(d.h), -d.len * .5), [0, 1, 0], 6, 3, [240, 250, 255], [200, 230, 240], { a: .4, grow: 2 }); }
  // rings to fly through: the next one is gold and turns, the others wait
  for (let i = S.ringAt || 0, n = 0; i < S.rings.length && n < 5; i++, n++) { const r = S.rings[i], N = 14, f = V.dir(r.h, r.c || 0), s = norm(V.cross(f, [0, 1, 0])), u = V.cross(s, f), on = !n, c = on ? [255, 206, 70] : [150, 200, 255]; for (let k = 0; k < N; k++) { const a = k / N * 6.283 + (on ? t * .7 : 0), p = add(add(r.pos, s, Math.cos(a) * r.r), u, Math.sin(a) * r.r); D.box(p[0], p[1], p[2], r.r * .16, .8, .8, V.qmul(V.ypr(r.h, r.c || 0), V.axis([0, 0, 1], a + Math.PI / 2)), c[0], c[1], c[2], on ? 1 : .6, 1); } if (on) D.glow(...r.pos, r.r * 1.5, 255, 200, 80, .22); }
  if (S.ghost) { const g = S.ghost(); if (g) for (const [o, h] of [[[0, 0, 0], [.8, .7, 4.6]], [[0, 0, .3], [5, .16, 1.3]], [[0, .4, 3.8], [1.8, .12, .7]], [[0, 1.2, 3.8], [.12, 1, .7]]]) { const p = add(g.pos, V.rot(g.q, o)); D.box(p[0], p[1], p[2], h[0], h[1], h[2], g.q, 160, 230, 255, .34, 1); } }
  // lamps of the runway at night
  if (this.env.night > .3) for (const s of S.L.sites) if (s.k === 'field' && Math.abs(s.x - this.cams[0].eye[0]) < 3000 && Math.abs(s.z - this.cams[0].eye[2]) < 3000) for (let a = -s.len / 2; a <= s.len / 2; a += 40) for (const c of [-18, 18]) D.glow(s.d ? s.x + a : s.x + c, s.h + 1.4, s.d ? s.z + c : s.z + a, 5, 255, 216, 130, .8 * this.env.night);
  if (S.zone) { const z = S.zone, y = BW.ground(S.L, z[0], z[1]); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + t * .3; D.box(z[0] + Math.cos(a) * z[2], y + 2, z[1] + Math.sin(a) * z[2], 1.4, 1.4, 1.4, null, 255, 206, 70, .85, 1); } }
};
// what an event looks like
P.show = function (e) {
  const S = this.sim, man = p => S.men.includes(p);
  if (e.k === 'hit') { const n = e.dmg > 20 ? 6 : 2; for (let i = 0; i < n; i++) this.puff(e.at, add(mul(e.q.v || [0, 0, 0], .7), [(R() - .5) * 26, (R() - .2) * 20, (R() - .5) * 26]), .5 + R() * .5, .35, [255, 230, 140], [240, 120, 50], { glow: 1, grow: .3 }); if (man(e.q)) this.shake = Math.min(1, this.shake + .16 + e.dmg * .02); }
  else if (e.k === 'kill') { if (e.q.unit) { if (e.q.k === 'balloon') for (let i = 0; i < 14; i++) this.puff(e.q.pos, [(R() - .5) * 30, (R() - .4) * 24, (R() - .5) * 30], 1.4, .8, (e.q.col || [1, .3, .3]).map(v => v * 255), [255, 255, 255], { grow: .4, g: 9 }); else { this.boom(e.q.pos, e.q.t.r > 12 ? 3 : 1.7); for (let i = 0; i < 8; i++) this.puff(add(e.q.pos, [(R() - .5) * 9, R() * 5, (R() - .5) * 9]), [0, 5 + R() * 5, 0], 4, 5, [60, 58, 62], [130, 130, 136], { a: .6, grow: 3 }); } } else this.boom(e.q.pos, .8); }
  else if (e.k === 'apart') { this.boom(e.p.pos, e.p.t.heavy ? 3 : 1.5); this.apart(e.p); this.near(e.p.pos); }
  else if (e.k === 'crash') { this.boom(e.pos, e.how === 'water' ? 1.3 : 1.7, e.how === 'water'); this.apart(e.p); this.near(e.pos); }
  else if (e.k === 'boom') { this.boom(e.pos, e.size, e.sea); if (e.size > 1) this.near(e.pos); }
  else if (e.k === 'dust') { if (R() < .6) this.puff(e.pos, [0, 6, 0], 1, .5, e.sea ? [235, 248, 255] : [200, 180, 150], e.sea ? [200, 230, 245] : [220, 210, 190], { a: .7, grow: 2 }); }
  else if (e.k === 'touch') for (const s of [-1, 1]) for (let i = 0; i < 5; i++) this.puff(add(add(e.p.pos, e.p.R, s * 1.5), [0, -e.p.t.leg, 0]), mul(e.p.v, .3), .8, .9, [230, 232, 238], [250, 250, 252], { a: .6, grow: 2.6 });
};
P.near = function (pos) { const c = this.cams[0].eye; if (c) this.shake = Math.min(1, this.shake + Math.max(0, 1 - len(sub(pos, c)) / 160)); };
})();
