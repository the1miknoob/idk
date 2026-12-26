'use strict';
// Bot Burst: the rules. Moving, tools, shots, damage, waves and upgrades. No page and no drawing in here; what happens goes into S.ev and the page makes it heard and seen.
(function () {
const BB = globalThis.BB, { clamp } = BB, TAU = Math.PI * 2, hyp = Math.hypot;
// ✏️ EDIT: how moving feels (meters and seconds)
const MOVE = BB.MOVE = { run: 9.4, grip: 13, air: 3, jump: 9.7, slide: 15.5, dash: 29, dashT: .15, hook: 26, hookFar: 30 };
// ✏️ EDIT: the tools. dmg: damage, rate: seconds between shots, cost: battery for one shot, fill: battery back every second, spd: how fast it flies
const TOOLS = BB.TOOLS = {
  zap: { name: 'Zapper', line: 'Quick bolts that never run out', c: '#4fe3ff', dmg: 10, rate: .125, cost: 0, fill: 1, spd: 95 },
  bounce: { name: 'Bouncer', line: 'Balls bounce off walls and hit harder each time', c: '#ffb23e', dmg: 24, rate: .32, cost: .08, fill: .17, spd: 36 },
  scatter: { name: 'Scatter', line: 'Eight cubes at once, and a kick that throws you back', c: '#ff6b5e', dmg: 9, rate: .68, cost: .13, fill: .16, spd: 62 },
  beam: { name: 'Sun ray', line: 'Gets hotter the longer it hits', c: '#ffe45c', dmg: 38, rate: 0, cost: .22, fill: .2, spd: 0 },
  boom: { name: 'Popper', line: 'Sticky balls that pop. Pop one under you to fly', c: '#ff8be0', dmg: 54, rate: .6, cost: .15, fill: .14, spd: 31 },
  rail: { name: 'Needle', line: 'One strong shot, right through everything', c: '#9dff6b', dmg: 92, rate: 1, cost: .25, fill: .14, spd: 0 },
  disc: { name: 'Comeback', line: 'A disc that flies out, turns around and comes back', c: '#c79bff', dmg: 32, rate: .48, cost: .12, fill: .16, spd: 42 },
  tug: { name: 'Tug', line: 'Hold to grab a robot or a block, let go to throw', c: '#6ba8ff', dmg: 58, rate: .35, cost: .1, fill: .2, spd: 34 },
  bubble: { name: 'Slow bubble', line: 'Inside it, time runs slowly for robots', c: '#7df0d0', dmg: 0, rate: .8, cost: .5, fill: .075, spd: 27 },
  wall: { name: 'Wall maker', line: 'Builds a wall. Shoot the wall to send it flying', c: '#ffd07a', dmg: 60, rate: .4, cost: .36, fill: .1, spd: 24 },
  buddy: { name: 'Buddy', line: 'Sets down a little helper that shoots for you', c: '#8cff9e', dmg: 10, rate: 1, cost: .8, fill: .045, spd: 60 },
};
// ✏️ EDIT: the upgrades between waves: icon, name, what it does, how often you can take it, the change, only with this tool
const UPS = BB.UPS = {
  dmg: ['💥', 'Stronger shots', 'Everything hits 20% harder', 5, m => m.dmg *= 1.2], rate: ['⚡', 'Quick hands', 'Tools shoot 15% faster', 4, m => m.rate *= 1.15],
  fill: ['🔋', 'Fast charger', 'Batteries fill 40% faster', 3, m => m.fill *= 1.4], hp: ['❤', 'Extra plates', '30 more health and a full repair', 4, m => m.hp += 30],
  jump: ['⬆', 'One more jump', 'Jump once more in the air', 2, m => m.jumps++], dash: ['💨', 'One more dash', 'And dashes come back faster', 2, m => { m.dashes++; m.dashCd *= .8; }],
  leech: ['💧', 'Spare parts', 'Robots drop more health', 3, m => m.leech += .45], crit: ['🎯', 'Eye spy', 'Hits on the eye do much more', 3, m => m.crit += .5],
  slide: ['🔥', 'Hot heels', 'Sliding into robots hurts them a lot', 2, m => m.slide += 45], ram: ['⚔', 'Ram dash', 'Dashing through robots hurts them', 2, m => m.ram += 50],
  air: ['🪂', 'High up', '35% more damage while you are in the air', 2, m => m.air += .35], chain: ['🔗', 'Chain spark', 'Hits jump over to a robot nearby', 3, m => m.chain++],
  pop: ['💣', 'Big finish', 'Robots explode when they burst', 3, m => m.pop++], shield: ['🛡', 'Shield', 'Takes 25 damage, then grows back', 3, m => m.shield += 25],
  cold: ['❄', 'Cold touch', 'Hits make robots slow', 2, m => m.cold += .3], magnet: ['🧲', 'Cube magnet', 'Cubes fly to you from far away', 1, m => m.magnet += 9],
  hook: ['⛓', 'Long hook', 'Reaches further and is ready sooner', 2, m => { m.hookFar += 10; m.hookCd *= .55; }], speed: ['👟', 'Light shoes', 'Run 10% faster', 3, m => m.speed *= 1.1],
  again: ['🎈', 'Second chance', 'Get up again once with half health', 1, m => m.again = 1], combo: ['⭐', 'Show off', 'Your score streak lasts longer', 2, m => m.combo += 2],
  twin: ['🔀', 'Twin shot', 'Every third shot is two shots', 2, m => m.twin++], glass: ['💔', 'All or nothing', '60% more damage, 30 less health', 1, m => { m.dmg *= 1.6; m.hp -= 30; }],
  bounce2: ['🎾', 'Smart balls', 'After a bounce they turn to a robot', 1, m => m.bounce2 = 1, 'bounce'], scatter2: ['🎲', 'Full bucket', 'Scatter shoots five more cubes', 2, m => m.pellets += 5, 'scatter'],
  beam2: ['☀', 'Sun chain', 'The Sun ray jumps to two more robots', 1, m => m.beam2 = 1, 'beam'], boom2: ['💫', 'Bigger pops', 'Popper reaches 45% further', 2, m => m.boomR *= 1.45, 'boom'],
  rail2: ['🧵', 'Golden needle', 'Eye hits give the battery back', 1, m => m.rail2 = 1, 'rail'], disc2: ['📀', 'Two discs', 'Comeback throws two at once', 1, m => m.disc2 = 1, 'disc'],
  tug2: ['🌋', 'Wrecking throw', 'What you throw explodes', 1, m => m.tug2 = 1, 'tug'], bubble2: ['🫧', 'Soap trap', 'Robots in a bubble take 60% more', 1, m => m.bubble2 = 1, 'bubble'],
  wall2: ['🧱', 'Tough walls', 'Walls hold three times as much', 1, m => m.wall2 = 1, 'wall'], buddy2: ['👥', 'Best buddies', 'They stay twice as long and shoot faster', 1, m => m.buddy2 = 1, 'buddy'],
};
BB.eyeY = e => e.kind === 'tower' ? .68 + 1.5 * (e.L || 3) : e.k.eye * e.sc || e.h * .6; // how high the eye is
const fwd = BB.fwd = (yaw, pitch) => [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
const ev = (S, k, o) => { S.ev.push({ ...o, k }); };

BB.mods = up => { const m = { dmg: 1, rate: 1, fill: 1, hp: 100, jumps: 1, dashes: 2, dashCd: 1.5, leech: 0, crit: 2, slide: 0, ram: 0, air: 0, chain: 0, pop: 0, shield: 0, cold: 0, magnet: 3.5, hookFar: MOVE.hookFar, hookCd: 1, speed: 1, again: 0, combo: 4.5, twin: 0, pellets: 8, boomR: 3.7 }; for (const k in up) if (UPS[k]) for (let i = 0; i < up[k]; i++) UPS[k][4](m); return m; };
// o: arena, mode ('waves', 'trial', 'range', 'show'), seed, tools, hard (how much robots hurt), pace (how fast they are), assist (aim help in degrees), up (upgrades to start with)
BB.start = (o = {}) => {
  const w = new BB.World(BB.ARENAS[o.arena] || BB.COURSES && BB.COURSES[o.arena] || BB.ARENAS.yard), [x, y, z, yaw] = w.start, up = { ...o.up }, mod = BB.mods(up);
  const S = { o, w, t: 0, mode: o.mode || 'waves', seed: o.seed || 1, rnd: BB.rng(o.seed || 1), up, mod, ev: [], bots: [], shots: [], drops: [], walls: [], bubbles: [], buddies: [], pulses: [], marks: [], id: 1, wave: 0, phase: 'wait', wait: 2, queue: [], score: 0, combo: 1, comboT: 0, best: 1, burst: 0, hits: 0, fired: 0, eyes: 0, over: false, hard: o.hard || 1, pace: o.pace || 1, assist: o.assist || 0, did: {}, taken: 0, ringAt: 0, time: 0 };
  S.p = { x, y, z, yaw, pitch: 0, vx: 0, vy: 0, vz: 0, r: .4, h: 1.75, eye: 1.58, hp: mod.hp, sh: mod.shield, shT: 0, ground: false, air: 0, coy: 0, jb: 0, dash: mod.dashes, dashT: 0, sl: 0, slT: 0, hook: null, hookT: 0, tools: (o.tools || ['zap']).slice(), tool: 0, bat: {}, cool: 0, heat: 0, lift: 0, safe: [x, y, z], n: 0, airT: 0, wallT: 0, hold: null };
  for (const k in TOOLS) S.p.bat[k] = 1; return S;
};
// ---- Aim help: which robot is close to the middle of the view, and a gentle turn of the shot towards it ----
BB.lock = (S, cone, far = 60) => {
  const p = S.p, d = fwd(p.yaw, p.pitch), ey = p.y + p.eye; let best = null, ba = 9; for (const e of S.bots) { if (e.st === 'in' || e.held) continue; const x = e.x - p.x, y = e.y + BB.eyeY(e) - ey, z = e.z - p.z, l = hyp(x, y, z) || 1; if (l > far) continue; const a = Math.acos(clamp((x * d[0] + y * d[1] + z * d[2]) / l, -1, 1)) - Math.atan(e.r * .7 / l); if (a < cone && a < ba && S.w.sees(p.x, ey, p.z, e.x, e.y + BB.eyeY(e), e.z)) { ba = a; best = e; } }
  S.lockA = Math.max(0, ba); return S.lock = best;
};
function aim(S, spd) {
  const p = S.p, d = fwd(p.yaw, p.pitch); if (!S.assist) return d; const e = BB.lock(S, S.assist * Math.PI / 180); if (!e) return d;
  const ey = p.y + p.eye, l = hyp(e.x - p.x, e.z - p.z), T = spd ? l / spd : 0; let x = e.x + e.vx * T * .8 - p.x, y = e.y + BB.eyeY(e) - ey, z = e.z + e.vz * T * .8 - p.z; const n = hyp(x, y, z) || 1; return [x / n, y / n, z / n];
}
// ---- You ----
function you(S, I, dt) {
  const p = S.p, m = S.mod, w = S.w, sy = Math.sin(p.yaw), cy = Math.cos(p.yaw), run = MOVE.run * m.speed; let mx = I.mx || 0, mz = I.mz || 0; const ml = hyp(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
  const wx = cy * mx + sy * mz, wz = sy * mx - cy * mz, wl = hyp(wx, wz); p.n += dt;
  if (I.jump && !p.wasJ) p.jb = .13; p.wasJ = I.jump; p.jb -= dt; p.coy = p.ground ? .11 : p.coy - dt; p.wallT -= dt; p.slT -= dt;
  if (p.ground) { p.air = 0; p.airT = 0; } else p.airT += dt;
  // slide: a push at the start, then you glide
  let sp = hyp(p.vx, p.vz); if (I.slide && p.ground && !p.sl && p.slT <= 0 && (sp > 5 || wl > .3)) { p.sl = 1; p.slT = .55; const s = Math.max(sp, MOVE.slide * m.speed), a = sp > 3 ? [p.vx / sp, p.vz / sp] : [wx / wl, wz / wl]; p.vx = a[0] * s; p.vz = a[1] * s; S.did.slide = 1; ev(S, 'slide'); }
  if (p.sl && (!I.slide && p.slT < .2 || sp < 4.5 || !p.ground && p.airT > .5)) if (w.free(p.x, p.y + .05, p.z, p.r, 1.75)) p.sl = 0;
  const want = p.sl || I.slide && p.ground ? 1 : 1.75; if (want < p.h) p.h = want; else if (p.h < want && w.free(p.x, p.y + .02, p.z, p.r, want)) p.h = want; p.eye += ((p.h > 1.5 ? 1.58 : .85) - p.eye) * Math.min(1, dt * 13);
  // walking and steering in the air
  const push = (max, k) => { if (wl < .01) return; const now = (p.vx * wx + p.vz * wz) / wl, add = Math.min(max * wl - now, k * max * dt); if (add > 0) { p.vx += wx / wl * add; p.vz += wz / wl * add; } };
  if (p.dashT > 0) { p.dashT -= dt; p.vx = p.dx * MOVE.dash; p.vz = p.dz * MOVE.dash; p.vy = Math.max(p.vy, 0); if (p.dashT <= 0) { const s = Math.max(run, 13); p.vx = p.dx * s; p.vz = p.dz * s; } }
  else if (p.ground && !p.sl) { const f = (sp > run + .5 ? 4 : 10) * w.slip, s = Math.max(0, sp - Math.max(sp, 2.5) * f * dt) / (sp || 1); p.vx *= s; p.vz *= s; push(p.h < 1.5 ? run * .5 : run, MOVE.grip * w.slip); }
  else if (p.sl && p.ground) { const s = Math.max(0, 1 - 1.05 * dt); p.vx *= s; p.vz *= s; push(5, 2); } else push(run, MOVE.air);
  // jump, jump again in the air, kick off a wall
  if (p.jb > 0) { const up = MOVE.jump * Math.sqrt(w.g / 24) ** .5; if (p.coy > 0) { p.vy = up; p.coy = 0; p.jb = 0; p.ground = false; p.on = null; S.did.jump = 1; ev(S, 'jump'); } else if (p.wallT > 0) { p.vy = up; p.vx += p.wx * 7.5; p.vz += p.wz * 7.5; p.wallT = 0; p.jb = 0; S.did.kick = 1; ev(S, 'jump', { air: 1 }); }
    else if (p.air < m.jumps) { p.air++; p.vy = Math.max(p.vy, up * .96); p.jb = 0; S.did.jump2 = 1; if (wl > .3) { const s = Math.max(hyp(p.vx, p.vz) * .92, run * .8); p.vx = p.vx * .35 + wx / wl * s * .65; p.vz = p.vz * .35 + wz / wl * s * .65; } ev(S, 'jump', { air: 1 }); } if (p.hook) p.hook = null; }
  // dash
  p.dash = Math.min(m.dashes, p.dash + dt / m.dashCd); if (I.dash && p.dash >= 1 && p.dashT <= 0) { p.dash--; p.dashT = MOVE.dashT; const l = wl > .2 ? wl : 1; p.dx = wl > .2 ? wx / l : sy; p.dz = wl > .2 ? wz / l : -cy; p.hook = null; p.dashed = {}; S.did.dash = 1; ev(S, 'dash'); }
  hook(S, I, dt);
  // falling
  if (p.dashT <= 0) p.vy -= w.g * dt * (p.hook ? .25 : p.vy > 0 && !I.jump && !p.flung ? 1.35 : 1); p.vy = Math.max(p.vy, -42); if (p.vy < 0) p.flung = 0;
  p.land = 0; p.crush = 0; w.move(p, dt); p.lift *= Math.exp(-dt * 14); p.eyeUp = -p.lift;
  if (p.wall && !p.ground) { p.wallT = .16; p.wx = p.nx; p.wz = p.nz; const dh = p.wy - p.y; if (dh > 0 && dh < 1.35 && (wx * -p.nx + wz * -p.nz) > .4 && p.vy < 5 && w.free(p.x - p.nx * .5, p.wy + .05, p.z - p.nz * .5, p.r, p.h)) p.vy = Math.sqrt(2 * w.g * (dh + .25)); } // climb a ledge
  if (p.land > 3) ev(S, 'land', { v: p.land }); if (p.ground && !(p.on && (p.on.mv || p.on.hot))) { p.safeT = (p.safeT || 0) + dt; if (p.safeT > .4) { p.safeT = 0; p.safe = [p.x, p.y, p.z]; } }
  if (p.crush) hurtYou(S, 24, p.x, p.z, 'press'); if (p.ground && p.on && p.on.hot) { p.vy = 13; p.ground = false; p.flung = 1; hurtYou(S, S.wave < 5 ? 4 : 8, p.x, p.z, 'hot'); ev(S, 'hot', { x: p.x, y: p.y, z: p.z }); }
  for (const a of w.pads) if (hyp(p.x - a.x, p.z - a.z) < a.r && Math.abs(p.y - a.y) < .7 && p.vy < 6) { p.vx = a.vx; p.vy = a.vy; p.vz = a.vz; p.x = a.x; p.z = a.z; p.y = a.y + .05; p.ground = false; p.on = null; p.flung = 1; p.air = 0; p.hook = null; p.sl = 0; p.dashT = 0; ev(S, 'pad', { x: a.x, y: a.y, z: a.z }); }
  if (p.y < w.low) { ev(S, 'fell'); S.falls = (S.falls || 0) + 1; if (S.mode !== 'trial') hurtYou(S, S.wave < 5 ? 6 : 12, p.x, p.z, 'fall') /* ✏️ EDIT: what a fall costs: less in the first waves */; [p.x, p.y, p.z] = p.safe; p.y += .3; p.vx = p.vy = p.vz = 0; p.hook = null; }
  if (p.shT > 0) p.shT -= dt; else p.sh = Math.min(m.shield, p.sh + dt * 12);
}
function hook(S, I, dt) { // pulls you to a wall, or a small robot to you
  const p = S.p, m = S.mod, w = S.w; p.hookT -= dt; const ey = p.y + p.eye;
  if (I.hook && !p.wasH && p.hookT <= 0 && !p.hook) { const d = fwd(p.yaw, p.pitch), far = w.ray(p.x, ey, p.z, d[0], d[1], d[2], m.hookFar), box = w.hit.b, e = first(S, p.x, ey, p.z, d, far, .5); p.wasH = 1;
    let lamp = null, lt = far; for (const q of w.lamps) { const X = q.x - p.x, Y = q.y - ey, Z = q.z - p.z, t = X * d[0] + Y * d[1] + Z * d[2]; if (t > 3 && t < lt && hyp(X - d[0] * t, Y - d[1] * t, Z - d[2] * t) < 1.5 + t * .05) { lt = t; lamp = q; } }
    if (lamp && !e) { p.hook = { x: lamp.x, y: lamp.y, z: lamp.z, t: 0, lamp }; ev(S, 'hook', { ok: 1 }); S.did.hook = 1; } else if (e) { p.hook = { e, t: 0 }; e.hooked = 1; ev(S, 'hook', { ok: 1 }); S.did.hook = 1; } else if (box) { p.hook = { x: p.x + d[0] * far, y: ey + d[1] * far, z: p.z + d[2] * far, t: 0, box }; ev(S, 'hook', { ok: 1 }); S.did.hook = 1; } else { p.hookT = .3; ev(S, 'hook', { ok: 0 }); } }
  if (!I.hook) p.wasH = 0; const h = p.hook; if (!h) return; h.t += dt; const end = up => { p.hook = null; p.hookT = m.hookCd; if (up && p.vy < 7) p.vy = 7; if (h.e) h.e.hooked = 0; };
  if (h.e) { h.x = h.e.x; h.y = h.e.y + h.e.h * .6; h.z = h.e.z; if (h.e.dead) return end(); } if (h.box && h.box.mv) { h.x += h.box.mv.dx; h.y += h.box.mv.dy; h.z += h.box.mv.dz; }
  const x = h.x - p.x, y = h.y - ey, z = h.z - p.z, l = hyp(x, y, z) || 1; if (!I.hook || h.t > 2.4) return end(!h.e && l < 5);
  if (h.e && h.e.k.w <= 1) { const e = h.e; e.vx = -x / l * 24; e.vy = -y / l * 24 + 2; e.vz = -z / l * 24; e.stun = Math.max(e.stun, .7); if (l < 2.6) { hurt(S, e, 18, { x: e.x, y: e.y + 1, z: e.z, by: 'hook' }); e.vx = e.vz = 0; end(); } return; }
  if (h.lamp && l < 3) { end(); const s = hyp(p.vx, p.vz), k = s > 15 ? 15 / s : 1; p.vx *= k; p.vz *= k; p.vy = clamp(p.vy, 5.5, 7); p.air = 0; p.flung = 1; return; } if (l < 1.7 + (h.e ? h.e.r : 0)) { if (h.e) hurt(S, h.e, 24, { x: h.x, y: h.y, z: h.z, by: 'hook' }); return end(1); }
  p.vx += x / l * 95 * dt; p.vy += y / l * 95 * dt; p.vz += z / l * 95 * dt; const s = hyp(p.vx, p.vy, p.vz), k = s > MOVE.hook ? MOVE.hook / s : 1; p.vx *= k; p.vy *= k; p.vz *= k; p.ground = false; p.on = null;
}
// the first robot along a line (pad: how far next to it still counts)
function first(S, x, y, z, d, max, pad, skip) { let best = null, bt = max; for (const e of S.bots) { if (e.dead || skip && skip.has(e)) continue; const t = cross(e, x, y, z, d, bt, pad); if (t >= 0 && t < bt) { bt = t; best = e; } } S.ht = bt; return best; }
function cross(e, x, y, z, d, max, pad) { const X = e.x - x, Z = e.z - z, f = d[0] * d[0] + d[2] * d[2], R = e.r + pad, Y0 = e.y - pad - y, Y1 = e.y + e.h + pad - y; let t = f > 1e-6 ? (X * d[0] + Z * d[2]) / f : 0; if (f > 1e-6) { const px = d[0] * t - X, pz = d[2] * t - Z, q = R * R - px * px - pz * pz; if (q < 0) return -1; const s = Math.sqrt(q / f); let a = t - s, b = t + s; if (Math.abs(d[1]) > 1e-6) { let u = Y0 / d[1], v = Y1 / d[1]; if (u > v) [u, v] = [v, u]; a = Math.max(a, u); b = Math.min(b, v); } else if (Y0 > 0 || Y1 < 0) return -1; if (a > b || b < 0) return -1; a = Math.max(a, 0); return a <= max ? a : -1; } return X * X + Z * Z < R * R && (d[1] > 0 ? Y1 > 0 : Y0 < 0) ? Math.max(0, d[1] > 0 ? Y0 : -Y1) : -1; }
const eyeHit = (e, x, y, z, d, pad) => { const k = e.k; if (!k.eye) return false; const f = k.eyeOut * e.sc, X = e.x + Math.sin(e.yaw) * f - x, Y = e.y + BB.eyeY(e) - y, Z = e.z - Math.cos(e.yaw) * f - z, t = X * d[0] + Y * d[1] + Z * d[2]; return (k.round || Math.sin(e.yaw) * d[0] - Math.cos(e.yaw) * d[2] < .25) && hyp(X - d[0] * t, Y - d[1] * t, Z - d[2] * t) < k.er * e.sc + pad; };
const blocks = (e, d) => e.k.guard && !e.open && e.stun <= 0 && -(Math.sin(e.yaw) * d[0] - Math.cos(e.yaw) * d[2]) > .35;

// ---- Tools ----
function tools(S, I, dt) {
  const p = S.p, m = S.mod; for (let i = 0; i < p.tools.length; i++) { const k = p.tools[i], T = TOOLS[k]; if (i !== p.tool || !I.fire) p.bat[k] = Math.min(1, p.bat[k] + T.fill * m.fill * dt * (i === p.tool ? .6 : 1)); }
  if (I.tool !== undefined && I.tool !== null && I.tool !== p.tool && p.tools[I.tool]) { if (p.hold) letGo(S); p.tool = I.tool; p.cool = Math.max(p.cool, .16); p.heat = 0; S.did.swap = 1; ev(S, 'swap'); }
  const id = p.tools[p.tool], T = TOOLS[id]; p.cool -= dt; p.beam = null; if (id !== 'tug' && p.hold) letGo(S); if (id === 'tug') return tug(S, I, dt, T); if (!I.fire) { p.heat = Math.max(0, p.heat - dt * 2); p.dry = 0; return; } if (S.phase === 'pick') return;
  if (id === 'beam') { if (p.bat.beam <= 0 || p.dry) { if (!p.dry) { p.dry = 1; ev(S, 'empty'); } return; } p.bat.beam -= T.cost * dt; return beam(S, dt, T); }
  if (p.cool > 0) return; if (p.bat[id] < T.cost) { if (!p.dry) { p.dry = 1; ev(S, 'empty'); } return; }
  p.bat[id] -= T.cost; p.cool = T.rate / m.rate; p.shots = (p.shots || 0) + 1; S.fired++; S.did.fire = 1; const d = aim(S, T.spd), ey = p.y + p.eye, twin = m.twin && p.shots % 3 < m.twin; ev(S, 'shot', { tool: id });
  const go = (a, b, o) => { const x = d[0], z = d[2], h = hyp(x, z) || 1, q = [x + -z / h * a - x * d[1] / h * b, d[1] + h * b, z + x / h * a - z * d[1] / h * b], l = hyp(...q); return shoot(S, { k: id, own: 1, x: p.x, y: ey - .06, z: p.z, vx: q[0] / l * T.spd, vy: q[1] / l * T.spd, vz: q[2] / l * T.spd, dmg: T.dmg, r: .1, life: 2, c: T.c, ...o }); };
  if (id === 'zap') { go(0, 0); if (twin) go(.035, 0); } else if (id === 'bounce') { go(0, 0, { r: .24, life: 4, g: 5, n: 5 }); if (twin) go(.09, 0, { r: .24, life: 4, g: 5, n: 5 }); }
  else if (id === 'scatter') { const n = m.pellets; for (let i = 0; i < n; i++) { const a = i * 2.4, r = .018 + .075 * Math.sqrt(i / n); go(Math.cos(a) * r, Math.sin(a) * r, { r: .13, life: .62 }); } const k = p.ground ? 3 : 8.5; p.vx -= d[0] * k; p.vy -= d[1] * k * 1.05; p.vz -= d[2] * k; if (d[1] < -.5) S.did.kickUp = 1; }
  else if (id === 'boom') { go(0, .05, { r: .22, life: 1.5, g: 15 }); if (twin) go(.1, .05, { r: .22, life: 1.5, g: 15 }); } else if (id === 'disc') { go(0, 0, { r: .42, life: 6, out: .55, seen: new Set() }); if (m.disc2 || twin) go(.16, 0, { r: .42, life: 6, out: .55, seen: new Set() }); } else if (id === 'bubble') go(0, .05, { r: .25, life: 1.2, g: 9 });
  else if (id === 'rail') { const far = S.w.ray(p.x, ey, p.z, d[0], d[1], d[2], 120), hit = new Set(); let e; while ((e = first(S, p.x, ey, p.z, d, far, .16, hit))) { hit.add(e); const t = S.ht, eye = eyeHit(e, p.x, ey, p.z, d, .1); hurt(S, e, T.dmg * (twin ? 1.5 : 1), { x: p.x + d[0] * t, y: ey + d[1] * t, z: p.z + d[2] * t, d, eye, by: 'rail', far: t }); if (eye && m.rail2) p.bat.rail = Math.min(1, p.bat.rail + .3); } if (hit.size) S.hits++; if (hit.size > 2) S.did.line = 1; ev(S, 'rail', { x: p.x, y: ey, z: p.z, d, t: far }); }
  else if (id === 'wall') wall(S, d); else if (id === 'buddy') { const f = hyp(d[0], d[2]) || 1, far = Math.min(2.2, S.w.ray(p.x, p.y + .8, p.z, d[0] / f, 0, d[2] / f, 3) - .4), x = p.x + d[0] / f * far, z = p.z + d[2] / f * far; S.buddies.push({ x, y: p.y + .1, z, vy: 2, life: m.buddy2 ? 30 : 15, cd: .5, yaw: p.yaw, t: 0 }); }
}
function beam(S, dt, T) {
  const p = S.p, d = aim(S, 0), ey = p.y + p.eye, far = S.w.ray(p.x, ey, p.z, d[0], d[1], d[2], 45), e = first(S, p.x, ey, p.z, d, far, .22), t = e ? S.ht : far; S.did.fire = 1; p.beam = { x: p.x + d[0] * t, y: ey + d[1] * t, z: p.z + d[2] * t, more: [] };
  if (!e) { p.heat = Math.max(0, p.heat - dt); return; } p.heat = p.hot === e ? Math.min(1, p.heat + dt / 1.5) : p.heat * .5; p.hot = e; if (blocks(e, d)) return; const dps = (T.dmg + 130 * p.heat) * S.mod.rate; hurt(S, e, dps * dt, { x: p.beam.x, y: p.beam.y, z: p.beam.z, d, by: 'beam', quiet: 1, eye: eyeHit(e, p.x, ey, p.z, d, .15) });
  if (S.mod.beam2) { let n = 0; for (const o of S.bots) if (o !== e && !o.dead && n < 2 && hyp(o.x - e.x, o.y - e.y, o.z - e.z) < 8) { n++; p.beam.more.push([o.x, o.y + o.h * .6, o.z]); hurt(S, o, dps * dt * .6, { x: o.x, y: o.y + 1, z: o.z, by: 'beam', quiet: 1 }); } }
}
function tug(S, I, dt, T) { // grab, carry, throw
  const p = S.p, d = fwd(p.yaw, p.pitch), ey = p.y + p.eye; if (p.hold) { const e = p.hold.e || p.hold; if (!I.fire || p.bat.tug <= 0 || e.dead) return letGo(S); p.bat.tug -= .1 * dt; p.hold.t = (p.hold.t || 0) + dt; const far = Math.min(3.6, S.w.ray(p.x, ey, p.z, d[0], d[1], d[2], 4.5) - .7), k = Math.min(1, dt * 14), x = p.x + d[0] * far, y = ey + d[1] * far - (p.hold.e ? e.h * .5 : 0), z = p.z + d[2] * far; e.x += (x - e.x) * k; e.y += (y - e.y) * k; e.z += (z - e.z) * k; if (p.hold.e) { e.vx = e.vy = e.vz = 0; e.stun = 1; e.held = 1; } return; }
  if (!I.fire) { p.dry = 0; return; } if (p.cool > 0 || S.phase === 'pick') return; if (p.bat.tug < T.cost) { if (!p.dry) { p.dry = 1; ev(S, 'empty'); } return; } const a = S.assist ? aim(S, 0) : d, far = S.w.ray(p.x, ey, p.z, a[0], a[1], a[2], 26), e = first(S, p.x, ey, p.z, a, far, .7); p.bat.tug -= T.cost; S.did.fire = 1; S.fired++; ev(S, 'grab');
  if (e && e.k.w <= 1 && !blocks(e, a)) { p.hold = { e }; e.held = 1; S.hits++; return; } if (e) { hurt(S, e, 26, { x: e.x, y: e.y + e.h * .6, z: e.z, d: a, by: 'tug' }); S.hits++; }
  p.hold = { x: p.x + a[0] * Math.min(far, 5), y: Math.max(p.y - .3, ey + a[1] * Math.min(far, 5) - .5), z: p.z + a[2] * Math.min(far, 5), block: 1 };
}
function letGo(S) { const p = S.p, h = p.hold, T = TOOLS.tug; p.hold = null; p.cool = T.rate; if (h.e && h.e.dead) return; const d = aim(S, T.spd); ev(S, 'throw'); if (h.e) { const e = h.e; e.held = 0; e.flung = 1.1; e.vx = d[0] * T.spd; e.vy = d[1] * T.spd + 2; e.vz = d[2] * T.spd; } else shoot(S, { k: 'block', own: 1, x: h.x, y: h.y, z: h.z, vx: d[0] * T.spd * 1.2, vy: d[1] * T.spd * 1.2 + 1, vz: d[2] * T.spd * 1.2, dmg: T.dmg, r: .45, life: 3, g: 9, c: '#dfe6ff' }); }
function wall(S, d) { // a new wall, or a push for the one you look at
  const p = S.p, w = S.w, ey = p.y + p.eye; w.ray(p.x, ey, p.z, d[0], d[1], d[2], 14); const old = S.walls.find(o => o.box === w.hit.b), ax = Math.abs(d[0]) > Math.abs(d[2]);
  if (old && !old.v) { old.v = TOOLS.wall.spd; old.dx = ax ? Math.sign(d[0]) : 0; old.dz = ax ? 0 : Math.sign(d[2]); old.seen = new Set(); old.life = 3; p.bat.wall = Math.min(1, p.bat.wall + .22); ev(S, 'push', { x: old.box.x0, y: p.y, z: old.box.z0 }); return; }
  const f = hyp(d[0], d[2]) || 1, far = Math.min(3.6, w.ray(p.x, p.y + .7, p.z, d[0] / f, 0, d[2] / f, 4.4) - .6); let x = p.x + d[0] / f * far, z = p.z + d[2] / f * far; let y = w.under(x, p.y + 1, z, .3, 7); if (y < -1e8) y = p.y; const W = 4.6, H = 2.7, D = .7, bx = { x0: x - (ax ? D : W) / 2, x1: x + (ax ? D : W) / 2, y0: y, y1: y + H, z0: z - (ax ? W : D) / 2, z1: z + (ax ? W : D) / 2, c: '#ffd07a', m: 0, mk: 1 };
  if (bx.x0 < p.x + p.r && bx.x1 > p.x - p.r && bx.z0 < p.z + p.r && bx.z1 > p.z - p.r) { const k = ax ? Math.sign(d[0]) : Math.sign(d[2]), s = 1.4; if (ax) { bx.x0 = p.x + k * s - D / 2; bx.x1 = bx.x0 + D; } else { bx.z0 = p.z + k * s - D / 2; bx.z1 = bx.z0 + D; } }
  if (S.walls.length > 2) dropWall(S, S.walls[0]); if (!w.add(bx)) return; const o = { box: bx, hp: S.mod.wall2 ? 480 : 160, max: S.mod.wall2 ? 480 : 160, life: 16, t: 0, v: 0 }; S.walls.push(o); for (const e of S.bots) if (!e.held && e.x + e.r > bx.x0 && e.x - e.r < bx.x1 && e.z + e.r > bx.z0 && e.z - e.r < bx.z1 && e.y < bx.y1 && e.y + e.h > bx.y0) { e.vy = 9; e.vx += d[0] * 9; e.vz += d[2] * 9; e.y = bx.y1 + .01; hurt(S, e, 14, { x: e.x, y: e.y, z: e.z, by: 'wall' }); } ev(S, 'wall', { x, y, z });
}
function dropWall(S, o) { S.walls.splice(S.walls.indexOf(o), 1); S.w.remove(o.box); const b = o.box; ev(S, 'crumble', { x: (b.x0 + b.x1) / 2, y: b.y0, z: (b.z0 + b.z1) / 2, box: b, v: [o.dx * o.v * .3 || 0, o.dz * o.v * .3 || 0] }); }

Object.assign(BB, { ev, first, cross, eyeHit, blocks, dropWall, you, runTools: tools, hurt: (...a) => hurt(...a), hurtYou: (...a) => hurtYou(...a), shoot: (...a) => shoot(...a), hyp });
const hurt = (S, e, dmg, o) => BB.hurtBot(S, e, dmg, o), hurtYou = (S, dmg, x, z, by) => BB.hitYou(S, dmg, x, z, by), shoot = (S, s) => { s.t = 0; s.id = S.id++; S.shots.push(s); return s; };
if (typeof module !== 'undefined') module.exports = BB;
})();
