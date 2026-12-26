'use strict';
// Bot Burst: shots, damage, cubes, waves, and one step of time.
(function () {
const BB = globalThis.BB, { ev, first, cross, eyeHit, blocks, clamp, hyp } = BB, TAU = Math.PI * 2;
// ---- Damage ----
BB.hurtBot = (S, e, dmg, o) => {
  if (e.dead) return; const m = S.mod, p = S.p, k = e.k; if (!o.bots) { dmg *= m.dmg; if (o.eye) { dmg *= m.crit; if (!o.quiet) S.eyes++; } if (!p.ground) dmg *= 1 + m.air; } if (e.inB && m.bubble2) dmg *= 1.6; if (k.soft) dmg *= k.soft(S, e, o); if (dmg <= 0) return ev(S, 'clank', { x: o.x, y: o.y, z: o.z });
  e.hp -= dmg; e.flash = 1; e.by = o.by; e.hitT = S.t; if (o.eye) e.eyeT = S.t; if (m.cold && !k.boss) { e.cold = Math.min(.7, m.cold); e.coldT = 2; }
  if (o.d && k.w < 3 && !e.held) { const f = Math.min(7, dmg * .09) / Math.max(.6, k.w); e.vx += o.d[0] * f; e.vz += o.d[2] * f; if (k.fly) e.vy += o.d[1] * f; }
  ev(S, 'hit', { x: o.x, y: o.y, z: o.z, dmg, eye: o.eye, quiet: o.quiet, e }); if (!o.bots) S.did.hit = 1;
  if (m.chain && !o.quiet && !o.bots) { let n = m.chain; for (const b of S.bots) if (b !== e && !b.dead && n && b.st !== 'in' && hyp(b.x - e.x, b.y - e.y, b.z - e.z) < 7) { n--; ev(S, 'spark', { x: e.x, y: e.y + e.h * .6, z: e.z, X: b.x, Y: b.y + b.h * .6, Z: b.z }); BB.hurtBot(S, b, dmg * .35 / m.dmg, { x: b.x, y: b.y + b.h * .6, z: b.z, by: 'chain', quiet: 1 }); } }
  if (e.hp <= 0) BB.burst(S, e, o);
};
BB.burst = (S, e, o = {}) => {
  if (e.dead) return; e.dead = 1; const m = S.mod, p = S.p, k = e.k, i = S.bots.indexOf(e); if (i >= 0) S.bots.splice(i, 1); if (p.hold && p.hold.e === e) p.hold = null;
  const tags = e.gold ? ['Golden'] : []; if (!o.bots && !k.toy) { if (S.t - (e.eyeT || -9) < .05) tags.push('Eye hit'); if (p.airT > .4) tags.push('In the air'); if (p.sl) tags.push('Sliding'); if (o.far > 26) tags.push('Far away'); if (o.b) tags.push('Bounce'); if (o.by === 'throw') tags.push('Thrown'); if (o.by === 'fall') tags.push('Over the edge'); if (o.by === 'hook') tags.push('Hooked'); if (S.t - (S.lastB || -9) < .35) tags.push('Double'); }
  if (!o.none) { S.burst++; S.lastB = S.t; S.kinds = S.kinds || {}; S.kinds[e.kind] = (S.kinds[e.kind] || 0) + 1; S.comboT = m.combo; if (!k.toy) S.combo = Math.min(10, S.combo + (k.boss ? 1 : .25) + tags.length * .1); S.best = Math.max(S.best, S.combo); e.pts = Math.round(k.pts * (e.gold ? 3 : 1) * Math.floor(S.combo) * (1 + tags.length * .25)); S.score += e.pts; if (S.onBurst) S.onBurst(S, e, tags, o); }
  if ((S.mode === 'waves' || S.mode === 'task') && !o.none) { const n = k.boss ? 10 : e.gold ? 7 : k.pts > 70 ? 3 : 2; for (let j = 0; j < n; j++) { const a = Math.random() * TAU, u = Math.random(); S.drops.push({ k: u < .3 + m.leech * .3 ? 'hp' : u < .72 ? 'bat' : 'pt', x: e.x, y: e.y + e.h * .5, z: e.z, vx: Math.cos(a) * (3 + u * 3), vy: 5 + u * 4, vz: Math.sin(a) * (3 + u * 3), t: 0 }); } }
  ev(S, 'burst', { e, tags, x: e.x, y: e.y + e.h * .5, z: e.z, d: o.d, by: o.by }); if (k.end && !o.none) k.end(S, e, o); if (m.pop && !o.none && !o.bots) BB.blast(S, e.x, e.y + e.h * .5, e.z, 2.6 + m.pop * .5, 16 + 14 * m.pop, { own: 1, calm: 1 });
};
BB.hitYou = (S, dmg, x, z, by) => {
  const p = S.p; if (S.over || p.inv > 0 && by !== 'fall' || S.mode === 'range' || S.mode === 'trial') return; if (p.dashT > -.08 && by !== 'fall' && by !== 'hot' && p.dash < S.mod.dashes && p.dashT > 0) { ev(S, 'dodge'); S.did.dodge = 1; return; }
  dmg *= S.hard; if (dmg <= 0) return; const s = Math.min(p.sh, dmg); p.sh -= s; dmg -= s; p.hp -= dmg; p.shT = 4; p.inv = .22; S.taken += dmg; S.combo = Math.max(1, S.combo - .5); ev(S, 'ouch', { x, z, dmg, by });
  if (p.hp <= 0) { if (S.mod.again && !S.again) { S.again = 1; p.hp = S.mod.hp / 2; p.inv = 2; BB.blast(S, p.x, p.y + 1, p.z, 8, 60, { own: 1, calm: 1 }); ev(S, 'again'); } else { p.hp = 0; S.over = true; ev(S, 'over', { by }); } }
};
BB.blast = (S, x, y, z, r, dmg, o = {}) => { // a pop: hurts robots nearby and pushes you (your own pops hardly hurt)
  ev(S, 'blast', { x, y, z, r, own: o.own }); const p = S.p;
  for (const e of S.bots.slice()) { if (e.dead || o.skip === e) continue; const X = e.x - x, Y = e.y + e.h * .5 - y, Z = e.z - z, l = Math.max(.01, hyp(X, Y, Z) - e.r * .7); if (l > r) continue; const f = 1 - .55 * l / r; if (e.k.w < 3 && !e.held) { e.vx += X / l * 7 * f / e.k.w; e.vz += Z / l * 7 * f / e.k.w; e.vy += 5 * f / e.k.w; } BB.hurtBot(S, e, dmg * f, { x: e.x, y: e.y + e.h * .6, z: e.z, by: o.by || 'pop', bots: !o.own }); }
  const X = p.x - x, Y = p.y + .9 - y, Z = p.z - z, l = hyp(X, Y, Z) || 1; if (l < r + .3 && !o.calm) { const f = 1 - .5 * l / r; if (o.own) { p.vx += X / l * 11 * f; p.vz += Z / l * 11 * f; p.vy = Math.max(p.vy, 0) + (6 + 10 * f) * (Y > -.3 ? 1 : .3); p.ground = false; p.flung = 1; BB.hitYou(S, 4, x, z, 'own'); S.did.fly = 1; } else { p.vx += X / l * 6; p.vz += Z / l * 6; BB.hitYou(S, dmg * f, x, z, 'pop'); } }
};
const slowAt = (S, x, y, z) => { for (const b of S.bubbles) if (hyp(x - b.x, y - b.y, z - b.z) < b.r) return .2; return 1; };
BB.orb = (S, e, d, spd, dmg, o) => BB.shoot(S, { k: 'orb', own: 0, from: e, x: e.x + Math.sin(e.yaw) * e.r, y: e.y + BB.eyeY(e), z: e.z - Math.cos(e.yaw) * e.r, vx: d[0] * spd, vy: d[1] * spd, vz: d[2] * spd, dmg, r: .22, life: 5, ...o });

// ---- Everything that flies ----
function shots(S, dt) {
  const w = S.w, p = S.p, L = S.shots;
  for (let i = L.length - 1; i >= 0; i--) {
    const s = L[i], k = s.own ? dt : dt * S.pace * slowAt(S, s.x, s.y, s.z); s.t += k; let gone = s.t > s.life;
    if (s.stuck) { if (s.on && !s.on.dead) { s.x = s.on.x + s.ox; s.y = s.on.y + s.oy; s.z = s.on.z + s.oz; } if (s.t > .5) { L.splice(L.indexOf(s), 1); BB.blast(S, s.x, s.y, s.z, S.mod.boomR, s.dmg, { own: 1 }); } continue; }
    if (s.g) s.vy -= s.g * k;
    if (s.k === 'disc') { if (s.t > s.out) { if (!s.back) { s.back = 1; s.seen.clear(); } const X = p.x - s.x, Y = p.y + 1.1 - s.y, Z = p.z - s.z, l = hyp(X, Y, Z) || 1, q = Math.min(1, dt * 7); s.vx += (X / l * 46 - s.vx) * q; s.vy += (Y / l * 46 - s.vy) * q; s.vz += (Z / l * 46 - s.vz) * q; if (l < 1.5) { p.bat.disc = Math.min(1, p.bat.disc + .07); ev(S, 'catch'); gone = 1; } } }
    const sp = hyp(s.vx, s.vy, s.vz) || 1e-6, len = sp * k, d = [s.vx / sp, s.vy / sp, s.vz / sp], far = s.ghost ? 1e9 : w.ray(s.x, s.y, s.z, d[0], d[1], d[2], len + s.r), H = w.hit, nx = H.nx, ny = H.ny, nz = H.nz, box = H.b;
    if (!gone && s.own && s.dmg >= 0 && s.k !== 'bubble') { let e, max = Math.min(len, far); while ((e = first(S, s.x, s.y, s.z, d, max, s.r, s.seen))) { const t = S.ht, at = { x: s.x + d[0] * t, y: s.y + d[1] * t, z: s.z + d[2] * t, d, by: s.k, b: s.b, far: hyp(s.x - p.x, s.z - p.z) }; S.hits += s.k === 'zap' || s.t < .7 ? 1 : 0;
      if (blocks(e, d) && s.k !== 'disc') { ev(S, 'clank', at); if (s.k === 'bounce' && s.n-- > 0) { s.vx *= -1; s.vz *= -1; break; } if (s.k !== 'boom') { gone = 1; break; } }
      if (s.k === 'boom') { s.stuck = 1; s.t = 0; s.on = e; s.ox = at.x - e.x; s.oy = at.y - e.y; s.oz = at.z - e.z; s.x = at.x; s.y = at.y; s.z = at.z; ev(S, 'stick', at); break; }
      at.eye = eyeHit(e, s.x, s.y, s.z, d, s.r * .7); BB.hurtBot(S, e, s.dmg, at); if (s.k === 'disc') { s.seen.add(e); continue; } if (s.k === 'block') { ev(S, 'crumble', { x: at.x, y: at.y, z: at.z, small: 1 }); if (S.mod.tug2) BB.blast(S, at.x, at.y, at.z, 3.4, 45, { own: 1, calm: 1 }); } if (s.k === 'bounce' && !e.dead) { const X = s.x - e.x, Z = s.z - e.z, l = hyp(X, Z) || 1; s.vx = X / l * sp; s.vz = Z / l * sp; s.vy = 4; if (s.n-- > 0) break; } gone = s.k !== 'bounce' || s.n < 0; if (gone) break; } if (s.stuck) continue; }
    if (!gone && !s.own && !s.fake) { const t = cross(p, s.x, s.y, s.z, d, Math.min(len, far), s.r - .1); if (t >= 0) { BB.hitYou(S, s.dmg, s.x - d[0] * 3, s.z - d[2] * 3, 'shot'); ev(S, 'puff', { x: s.x, y: s.y, z: s.z, c: '#ff5a4a' }); gone = 1; } }
    if (!gone && far < len + s.r) { const at = { x: s.x + d[0] * far, y: s.y + d[1] * far, z: s.z + d[2] * far, nx, ny, nz, c: s.c, tool: s.k }; if (!s.own && box && box.mk) { const o = S.walls.find(o => o.box === box); if (o) o.hp -= s.dmg * 1.5; }
      if (s.k === 'bounce' && s.n-- > 0) { const dot = s.vx * nx + s.vy * ny + s.vz * nz; s.x = at.x + nx * s.r * 1.05; s.y = at.y + ny * s.r * 1.05; s.z = at.z + nz * s.r * 1.05; s.vx -= 2 * dot * nx; s.vy -= 2 * dot * ny; s.vz -= 2 * dot * nz; s.dmg *= 1.35; s.b = (s.b || 0) + 1; ev(S, 'boing', at); if (S.mod.bounce2) { let b = null, bd = 26; for (const e of S.bots) { const l = hyp(e.x - s.x, e.y + e.h * .6 - s.y, e.z - s.z); if (l < bd && w.sees(s.x, s.y, s.z, e.x, e.y + e.h * .6, e.z)) { bd = l; b = e; } } if (b) { s.vx = (b.x - s.x) / bd * 38; s.vy = (b.y + b.h * .6 - s.y) / bd * 38 + 1; s.vz = (b.z - s.z) / bd * 38; } } continue; }
      if (s.k === 'boom') { s.stuck = 1; s.t = 0; s.on = null; s.x = at.x + nx * .15; s.y = at.y + ny * .15; s.z = at.z + nz * .15; ev(S, 'stick', at); continue; } if (s.k === 'disc') { if (!s.back) s.t = s.out + .001; const dot = s.vx * nx + s.vy * ny + s.vz * nz; s.vx -= 2 * dot * nx; s.vy -= 2 * dot * ny; s.vz -= 2 * dot * nz; ev(S, 'boing', at); if (s.bn = (s.bn || 0) + 1, s.bn > 9) gone = 1; if (!gone) continue; }
      s.x = at.x; s.y = at.y; s.z = at.z; ev(S, s.k === 'block' ? 'crumble' : 'puff', { ...at, small: 1 }); if (s.k === 'block' && S.mod.tug2) BB.blast(S, at.x, at.y, at.z, 3.4, 45, { own: 1, calm: 1 }); gone = 1; }
    if (gone) { if (s.k === 'bubble') { S.bubbles.push({ x: s.x, y: s.y, z: s.z, r: 5.2, t: 0, life: 7 }); ev(S, 'bubble', { x: s.x, y: s.y, z: s.z }); } if (s.bomb) BB.blast(S, s.x, s.y + .2, s.z, s.R, s.dmg, {}); const j = L.indexOf(s); if (j >= 0) L.splice(j, 1); if (i > L.length) i = L.length; continue; }
    s.x += s.vx * k; s.y += s.vy * k; s.z += s.vz * k;
  }
}
function things(S, dt) { // cubes to pick up, walls, bubbles, helpers, shock rings and signs on the floor
  const p = S.p, w = S.w, m = S.mod, all = S.phase === 'clear' || S.phase === 'pick';
  for (let i = S.drops.length - 1; i >= 0; i--) { const d = S.drops[i], X = p.x - d.x, Y = p.y + .9 - d.y, Z = p.z - d.z, l = hyp(X, Y, Z); d.t += dt; if (d.t > .45 && (l < m.magnet || all)) { const s = Math.min(34, 9 + d.t * 9); d.vx = X / l * s; d.vy = Y / l * s; d.vz = Z / l * s; d.fly = 1; } else { d.vy -= 22 * dt; d.fly = 0; }
    d.x += d.vx * dt; d.z += d.vz * dt; d.y += d.vy * dt; if (!d.fly) { const y = w.under(d.x, d.y + .6, d.z, .1, 1.2); if (y > -1e8 && d.y < y + .2 && d.vy < 0) { d.y = y + .2; d.vy *= -.35; d.vx *= .6; d.vz *= .6; } }
    if (l < 1.3) { if (d.k === 'hp') p.hp = Math.min(m.hp, p.hp + 5); else if (d.k === 'bat') for (const t of p.tools) p.bat[t] = Math.min(1, p.bat[t] + .1); else S.score += 10; ev(S, 'cube', { c: d.k }); S.drops.splice(i, 1); } else if (d.t > 18 || d.y < w.low) S.drops.splice(i, 1); }
  for (let i = S.walls.length - 1; i >= 0; i--) { const o = S.walls[i], b = o.box; o.t += dt; if (o.v) { const X = o.dx * o.v * dt, Z = o.dz * o.v * dt, x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2, y = b.y0 + .8; if (w.ray(x + o.dx * .36, y, z + o.dz * .36, o.dx || 1e-9, 0, o.dz || 1e-9, Math.abs(X + Z) + .1) < Math.abs(X + Z) + .1) { BB.dropWall(S, o); continue; } b.x0 += X; b.x1 += X; b.z0 += Z; b.z1 += Z; w.put(b);
      for (const e of S.bots.slice()) if (e.x + e.r > b.x0 - .2 && e.x - e.r < b.x1 + .2 && e.z + e.r > b.z0 - .2 && e.z - e.r < b.z1 + .2 && e.y < b.y1 && e.y + e.h > b.y0) { if (e.k.w < 3) { e.x += X * 1.02; e.z += Z * 1.02; e.vx = o.dx * o.v; e.vz = o.dz * o.v; e.stun = .5; e.hitT = S.t; } if (!o.seen.has(e)) { o.seen.add(e); BB.hurtBot(S, e, BB.TOOLS.wall.dmg, { x: e.x, y: e.y + 1, z: e.z, by: 'wall' }); } } } if (o.hp <= 0 || o.t > o.life) BB.dropWall(S, o); }
  for (let i = S.bubbles.length - 1; i >= 0; i--) if ((S.bubbles[i].t += dt) > S.bubbles[i].life) S.bubbles.splice(i, 1);
  for (let i = S.buddies.length - 1; i >= 0; i--) { const b = S.buddies[i]; b.t += dt; b.vy -= 20 * dt; b.y += b.vy * dt; const y = w.under(b.x, b.y + .6, b.z, .3, 1.4); if (y > -1e8 && b.y < y) { b.y = y; b.vy = 0; } if (b.t > b.life || b.y < w.low) { ev(S, 'crumble', { x: b.x, y: b.y + .5, z: b.z, small: 1 }); S.buddies.splice(i, 1); continue; } b.cd -= dt; if (b.cd <= 0) { let t = null, bd = 30; for (const e of S.bots) { const l = hyp(e.x - b.x, e.y - b.y, e.z - b.z); if (l < bd && e.st !== 'in' && w.sees(b.x, b.y + 1, b.z, e.x, e.y + e.h * .6, e.z)) { bd = l; t = e; } } b.cd = m.buddy2 ? .2 : .32; if (t) { const l = hyp(t.x - b.x, t.y + t.h * .6 - b.y - 1, t.z - b.z); b.yaw = Math.atan2(t.x - b.x, -(t.z - b.z)); BB.shoot(S, { k: 'mini', own: 1, x: b.x, y: b.y + 1, z: b.z, vx: (t.x - b.x) / l * 60, vy: (t.y + t.h * .6 - b.y - 1) / l * 60, vz: (t.z - b.z) / l * 60, dmg: 9, r: .12, life: 1, c: '#8cff9e' }); ev(S, 'mini', b); } } }
  for (let i = S.pulses.length - 1; i >= 0; i--) { const q = S.pulses[i], D = dt * S.pace; q.r += q.v * D; const l = hyp(p.x - q.x, p.z - q.z); if (!q.hit && Math.abs(l - q.r) < .7 && p.y < q.y + .75 && p.y > q.y - 1.5) { q.hit = 1; BB.hitYou(S, q.dmg, q.x, q.z, 'ring'); if (p.dashT <= 0) p.vy = Math.max(p.vy, 6); } if (q.r > q.max) S.pulses.splice(i, 1); }
  for (let i = S.marks.length - 1; i >= 0; i--) if ((S.marks[i].t += dt * S.pace) > S.marks[i].T) S.marks.splice(i, 1);
}
// ---- Waves ---- ✏️ EDIT: kind, price, first wave, how common
const LIST = BB.LIST = [['stomp', 1, 1, 5], ['spit', 1.6, 2, 4], ['fuse', 1.2, 3, 3], ['kite', 1.8, 3, 3], ['ram', 2.6, 4, 3], ['stack', 2.6, 6, 2.2], ['lob', 2.4, 6, 2.5], ['guard', 2.8, 7, 2.5], ['fix', 2.4, 8, 1.6], ['watch', 2.6, 8, 2], ['hop', 3.2, 9, 2], ['nest', 3.6, 11, 1.4], ['flick', 2.8, 12, 2]];
BB.BOSSES = ['tower', 'core', 'train'];
BB.wave = (S, n) => { // fills the queue for wave n
  S.wave = n; S.queue = []; S.next = 0; S.phase = 'fight'; S.fresh = null; S.boss = null; const early = S.o.early || 0, lv = n + early, R = S.rnd;
  if (n % 5 === 0) { const i = (n / 5 - 1 + (S.o.boss || 0)) % BB.BOSSES.length; S.queue.push(BB.BOSSES[i]); for (let j = 0; j < Math.min(6, n / 5 * 2 - 1); j++) S.queue.push(R() < .5 ? 'stomp' : 'kite'); S.cap = 5 + n / 5; }
  else { let money = 4.6 + n * 2.9 + early * 1.5 - (n < 3 && !early ? 3 / n : 0);   /* (the first two waves are smaller) */ const can = LIST.filter(l => l[2] <= lv), now = can.filter(l => l[2] === lv), pick = []; for (const l of now) pick.push(l); while (pick.length < Math.min(can.length, 2 + (n > 3) + (n > 8))) { let s = 0; const rest = can.filter(l => !pick.includes(l)); for (const l of rest) s += l[3]; s *= R(); for (const l of rest) if ((s -= l[3]) <= 0) { pick.push(l); break; } } if (now.length && n > 1) S.fresh = now[now.length - 1][0];
    const many = {}; while (money > .8) { const l = pick[Math.floor(R() * pick.length)]; if (['fix', 'nest', 'watch'].includes(l[0]) && many[l[0]] >= 1 + n / 8) { if (pick.every(q => ['fix', 'nest', 'watch'].includes(q[0]))) break; money -= .3; continue; } many[l[0]] = (many[l[0]] || 0) + 1; money -= l[1]; S.queue.push(l[0]); } if (S.fresh) S.queue.sort((a, b) => (b === S.fresh) - (a === S.fresh) + (R() - .5) * .2); S.cap = Math.min(17, 5 + n * .8); }
  S.total = S.queue.length; ev(S, 'wave', { n, fresh: S.fresh });
};
BB.spot = (S, kind) => { const w = S.w, p = S.p, K = BB.KINDS[kind], L = kind === 'watch' ? w.perch : w.spawns; let best = L[0], bs = -1e9; for (let i = 0; i < 5; i++) { const s = L[Math.floor(S.rnd() * L.length)], d = hyp(s[0] - p.x, s[2] - p.z), v = (d < 11 ? d * 3 - 60 : -Math.abs(d - 24)) - S.bots.filter(b => hyp(b.x - s[0], b.z - s[2]) < 2.5).length * 40 + S.rnd() * 8; if (v > bs) { bs = v; best = s; } } return [best[0] + (S.rnd() - .5) * 1.6, best[1] + (K.fly ? 5 : 0), best[2] + (S.rnd() - .5) * 1.6]; };
BB.addBot = (S, kind, x, y, z, o) => { const k = BB.KINDS[kind], tough = k.toy ? 1 : (k.boss && S.wave === 5 ? .85 : 1 + .075 * Math.max(0, S.wave - 1)) /* the first boss is a bit softer */ * (S.o.tough || 1), e = { kind, k, x, y, z, vx: 0, vy: 0, vz: 0, r: k.r, h: k.h, sc: 1, hp: k.hp * tough, max: k.hp * tough, yaw: Math.atan2(S.p.x - x, -(S.p.z - z)), st: 'in', t: 0, T: .9, age: 0, cd: .6 + Math.random(), stun: 0, flash: 0, id: S.id++, ph: Math.random() * 6, see: false, seeT: Math.random() * .2, ...o }; if (e.gold) e.hp = e.max = e.hp * 2.2; S.bots.push(e); if (k.start) k.start(S, e); ev(S, 'in', { x, y, z, e }); return e; };
function waves(S, dt) {
  if (S.phase === 'wait') { if ((S.wait -= dt) <= 0) BB.wave(S, S.wave + 1); return; }
  if (S.phase === 'fight') { S.next -= dt; if (S.queue.length && S.next <= 0 && S.bots.length < S.cap) { const k = S.queue.shift(), K = BB.KINDS[k], gold = S.wave > 5 && !K.boss && S.rnd() < .1; BB.addBot(S, k, ...BB.spot(S, k), gold ? { gold: 1, sc: 1.28, r: K.r * 1.28, h: K.h * 1.28 } : {}); /* ✏️ EDIT: .1 = one in ten robots is golden */ S.next = S.wave < 3 ? .9 : .5; if (BB.KINDS[k].boss) S.next = 6; } if (!S.queue.length && !S.bots.some(b => !b.k.toy)) { S.phase = 'clear'; S.wait = 1.7; S.score += S.wave * 50; ev(S, 'clear', { n: S.wave }); S.shots = S.shots.filter(s => s.own); } return; }
  if (S.phase === 'clear' && (S.wait -= dt) <= 0) { S.phase = 'pick'; ev(S, 'pick'); }
}
BB.offer = S => { // three cards: a new tool every second wave, then upgrades you can still take
  const has = S.p.tools, R = S.rnd, out = [], news = Object.keys(BB.TOOLS).filter(t => !has.includes(t)); if (has.length < 5 && news.length && (S.wave % 2 === 1 || has.length < 2)) { out.push('+' + news.splice(Math.floor(R() * news.length), 1)[0]); if (has.length < 2 && news.length) out.push('+' + news[Math.floor(R() * news.length)]); }
  const can = Object.keys(BB.UPS).filter(u => (S.up[u] || 0) < BB.UPS[u][3] && (!BB.UPS[u][5] || has.includes(BB.UPS[u][5]))); while (out.length < 3 && can.length) { const u = can.splice(Math.floor(R() * can.length), 1)[0]; out.push(u); } return out;
};
BB.pick = (S, id) => { const p = S.p; if (id && id[0] === '+') { p.tools.push(id.slice(1)); p.bat[id.slice(1)] = 1; } else if (id) { S.up[id] = (S.up[id] || 0) + 1; const old = S.mod.hp; S.mod = BB.mods(S.up); p.hp = id === 'hp' ? S.mod.hp : Math.min(S.mod.hp, p.hp + Math.max(0, S.mod.hp - old)); p.sh = S.mod.shield; } p.hp = Math.min(S.mod.hp, p.hp + S.mod.hp * .2); S.phase = 'wait'; S.wait = 1.6; };

// ---- One step of time (dt: at most 1/50 of a second) ----
BB.step = (S, I, dt) => {
  const p = S.p, w = S.w, W = dt * S.pace; S.t += dt; S.marks = S.marks || []; if (p.inv > 0) p.inv -= dt; w.tick(W); if (!S.over) { BB.you(S, I, dt); BB.runTools(S, I, dt); if (!w.def.open) { p.x = clamp(p.x, .5 - w.half[0], w.half[0] - .5); p.z = clamp(p.z, .5 - w.half[1], w.half[1] - .5); } }
  if ((S.flowT = (S.flowT || 0) - dt) <= 0) { S.flowT = .22; w.flow(p.x, p.y, p.z); S.busy = S.bots.filter(b => b.st === 'sig' || b.st === 'act').length; }
  for (const e of S.bots.slice()) if (!e.dead) { const s = slowAt(S, e.x, e.y + e.h * .5, e.z); e.inB = s < 1; BB.think(S, e, W * s); }
  shots(S, dt); things(S, dt); if (S.comboT > 0 && S.phase === 'fight' && (S.comboT -= dt) <= 0) S.combo = 1; if (S.mode === 'waves' && !S.over) waves(S, dt); if (S.rules) S.rules(S, dt);
};
if (typeof module !== 'undefined') module.exports = BB;
})();
