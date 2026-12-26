/* Wobble Cup · physics. Everything that moves is made of circles, and time goes in tiny steps (240 a second),
   so nothing ever moves further than half its own size at once: that's why no ball can go through a wall.
   No page needed: the tests run this in Node. */
'use strict';
(function (root) {
  const TAU = Math.PI * 2, DT = 1 / 240, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const FAST = 1250;      // ✏️ EDIT: the fastest a ball may fly (don't go over 1800, or walls get holes)

  // the random numbers live inside of the world, so that a copy of the world goes on in the same way
  function rnd(w) { w.seed = (w.seed + 0x6D2B79F5) | 0; let t = w.seed; t = Math.imul(t ^ t >>> 15, 1 | t); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }

  function world(o) {
    return Object.assign({ t: 0, n: 0, W: 760, H: 430, floor: 372, top: -70, g: 900, mu: .8, bounce: 1, wind: 0, hill: 0, land: null, seed: 1,
      men: [], balls: [], bars: [], keys: [0, 0], ev: [], quiet: false, win: -1, s: {}, touch: -1, kick: 1, ghost: false }, o);
  }

  // how high the ground is at x (y goes down, so a hill has a smaller number)
  function floorY(w, x) {
    if (w.land) { const p = clamp(x / w.land.d, 0, w.land.h.length - 1.001), i = p | 0; return w.land.h[i] + (w.land.h[i + 1] - w.land.h[i]) * (p - i); }
    if (w.hill) { const k = (x - w.W / 2) / 170; if (k > -1 && k < 1) return w.floor - w.hill * (.5 + .5 * Math.cos(Math.PI * k)); }
    return w.floor;
  }
  const slope = (w, x) => w.land || w.hill ? (floorY(w, x + 2) - floorY(w, x - 2)) / 4 : 0;

  // ---------- things ----------
  // A figure: head, belly and one standing foot, plus one arm or leg that swings when you press (its circles have `l`, the length from the joint).
  const LIMBS = {
    leg: { px: 0, py: 10, q0: -.75, q1: 1.75, up: 17, back: 8, c: [{ l: 34, r: 12 }, { l: 18, r: 9 }] },
    arms: { px: 0, py: -14, q0: .5, q1: 2.75, up: 15, back: 9, c: [{ l: 42, r: 12 }, { l: 24, r: 9 }] },
    hand: { px: 0, py: -14, q0: .75, q1: 2.85, up: 5.2, back: 9, c: [{ l: 40, r: 11 }] },
    stick: { px: 6, py: 0, q0: -1.05, q1: 1.15, up: 15, back: 7, c: [{ l: 47, r: 11 }, { l: 33, r: 7 }] },
    racket: { px: 3, py: -12, q0: -.5, q1: 2.6, up: 13, back: 8, c: [{ l: 56, r: 17 }, { l: 32, r: 7 }] },
    pillow: { px: 3, py: -8, q0: .2, q1: 2.1, up: 14, back: 7, c: [{ l: 50, r: 15 }, { l: 28, r: 8 }] },
  };
  function man(w, team, x, o = {}) {
    const s = o.size || 1, f = team ? -1 : 1, L = LIMBS[o.limb || 'leg'], hd = o.head || 1, wide = o.wide || 1;
    const m = { man: true, team, f, x, y: 0, vx: 0, vy: 0, a: 0, w: 0, im: 1 / (s * s * (o.heavy || 1)), ii: 1 / (1150 * s * s * s * s * (o.heavy || 1)), size: s, wide, head: hd, limb: o.limb || 'leg', q: L.q0, dq: 0,
      ph: o.ph || 0, per: o.per || 1.45, lean: o.lean || .34, bias: 0, want: x, home: x, x1: -1e4, x2: 1e4, walk: o.walk || 0, low: 0, jump: o.jump || 445, run: o.run || 1.55, hop: o.hop || 'hop', key: 0, buf: 0, held: 0, air: 1, cool: 0, ko: 0, out: 0, have: -1, wait: 0, e: 0, flash: 0, c: [] };
    m.c.push({ x: 0, y: -40 * s - (hd - 1) * 18, r: 20 * s * hd, k: 'head' }, { x: 0, y: -4 * s, r: 19 * s * wide, k: 'body' }, { x: 0, y: 36 * s, r: 14 * s * (wide > 1 ? 1.25 : 1), k: 'foot' });
    if (o.limb !== 'none') for (const k of L.c) m.c.push({ x: 0, y: 0, r: k.r * s * (o.big || 1), l: k.l * s * (o.long || 1), k: 'limb', vx: 0, vy: 0 });
    for (const c of m.c) { c.ox = c.x; c.oy = c.y; c.vx = c.vy = 0; }
    m.y = floorY(w, x) - 50 * s - 1; w.men.push(m); swing(m, 0); turn(m); return m;
  }
  function ball(w, x, y, o = {}) {
    const r = (o.r || 17), m = (o.m || .2), b = { ball: true, x, y, vx: o.vx || 0, vy: o.vy || 0, a: 0, w: 0, im: 1 / m, ii: 1 / (.5 * m * r * r), r, e: o.e === undefined ? .74 : o.e, mu: o.mu === undefined ? .45 : o.mu, g: o.g || 1, drag: o.drag || .1, roll: o.roll || .25,
      by: -1, last: -1, who: -1, hot: -1, still: 0, sx: x, sy: y, look: o.look || 'ball', cool: 0, dead: 0, t: 0, c: [] };
    if (o.egg) b.c.push({ x: -r * .45, y: 0, r: r * .78 }, { x: r * .45, y: 0, r: r * .78 }); else b.c.push({ x: 0, y: 0, r });
    b.egg = !!o.egg; for (const c of b.c) { c.ox = c.x; c.oy = c.y; c.vx = c.vy = 0; } w.balls.push(b); return b;
  }
  const bar = (w, x1, y1, x2, y2, r, o = {}) => { const b = Object.assign({ x1, y1, x2, y2, r, e: .55, mu: .4, vx: 0, vy: 0, k: 'post' }, o); w.bars.push(b); return b; };

  function turn(b) { const co = Math.cos(b.a), si = Math.sin(b.a); for (const c of b.c) { c.ox = co * c.x - si * c.y; c.oy = si * c.x + co * c.y; } }
  // the swinging arm or leg follows its own little motor, whatever it hits
  function swing(m, dt) {
    const L = LIMBS[m.limb], s = m.size; if (!L) return; const go = m.key && !m.ko && !m.out, was = m.q;
    m.q = go ? Math.min(L.q1, m.q + L.up * dt) : Math.max(L.q0, m.q - L.back * dt); m.dq = dt ? (m.q - was) / dt : 0;
    const co = Math.cos(m.a), si = Math.sin(m.a);
    for (const c of m.c) if (c.l) { const sq = Math.sin(m.q) * m.f, cq = Math.cos(m.q); c.x = L.px * m.f * s + sq * c.l; c.y = L.py * s + cq * c.l; const lx = m.dq * c.l * cq * m.f, ly = -m.dq * c.l * Math.sin(m.q); c.vx = co * lx - si * ly; c.vy = si * lx + co * ly; }
  }
  const handX = m => m.x + m.c[3].ox, handY = m => m.y + m.c[3].oy;

  function say(w, k, x, y, v, o) { if (!w.quiet) w.ev.push({ k, x, y, v: v || 0, o }); }

  // ---------- one figure, one tiny step ----------
  function manStep(w, m, dt, sport) {
    const key = w.keys[m.team] && !m.out ? 1 : 0; m.air += dt; if (m.cool > 0) m.cool -= dt; if (m.wait > 0) m.wait -= dt; if (m.flash > 0) m.flash -= dt;
    if (key && !m.key) m.buf = .13; else if (m.buf > 0) m.buf -= dt;          // a press just before landing still counts
    m.key = key; m.held = key ? m.held + dt : 0; m.ph += dt * TAU / m.per; swing(m, dt);
    const on = m.air < .05, near = clamp((m.want - m.x) / 160, -1, 1);
    m.bias += (near * .2 - m.bias) * Math.min(1, dt * 6);                      // everybody leans a little to where they want to go
    if (m.ko > 0) { m.ko -= dt; m.w -= m.w * 1.5 * dt; }
    else if (!m.out) { const d = Math.atan2(Math.sin(m.a - m.f * m.lean * Math.sin(m.ph) - m.bias), Math.cos(m.a - m.f * m.lean * Math.sin(m.ph) - m.bias)); m.w += (-d * (on ? 105 : 30) - m.w * (on ? 8 : 2.6)) * dt; }
    if (m.buf > 0 && m.low && sport.boot && m.cool <= 0 && m.ko <= 0) { boot(w, m, w.balls[m.low - 1], sport.boot); m.short = 1; if (!on) { m.buf = 0; m.cool = .22; } } else m.short = 0;   // (works in the air, too)
    if (m.buf > 0 && on && m.cool <= 0 && m.ko <= 0 && !m.out) {
      m.buf = 0; m.cool = .16; const a = clamp(m.a, -.62, .62), J = m.jump * Math.sqrt(w.g / 900) * (w.g < 700 ? 1.12 : 1) * (m.short ? .45 : 1);
      if (m.hop === 'dash') { const d = Math.abs(m.want - m.x) > 8 ? Math.sign(m.want - m.x) : m.f, k = 1 + d * Math.sin(a) * 1.1; m.vx = m.vx * .55 + d * J * .72 * k; m.vy = Math.min(m.vy, 0) - J * (m.short ? .2 : .4); m.w += d * 1.6; }
      else { m.vx = m.vx * .35 + Math.sin(a) * J * m.run; m.vy = -Math.cos(a) * J; m.w += Math.sin(a) * 2.2; }
      m.air = 1; say(w, 'hop', m.x, m.y + 48 * m.size, J, m.team);
    }
    if (on && m.walk && m.ko <= 0 && !m.out && Math.abs(m.want - m.x) > 9) m.vx += (Math.sign(m.want - m.x) * m.walk - m.vx) * (w.mu < .2 ? 1.5 : 7) * dt;     // small steps, all by themselves
    m.vy += w.g * dt; m.vx -= m.vx * (on ? (w.mu < .2 ? .35 : 1.4) : .25) * dt;
    m.vx = clamp(m.vx, -620, 620); m.vy = clamp(m.vy, -900, 900); m.w = clamp(m.w, -14, 14);
    m.x += m.vx * dt; m.y += m.vy * dt; m.a += m.w * dt; if (m.a > Math.PI) m.a -= TAU; else if (m.a < -Math.PI) m.a += TAU;
  }

  // a ball right at the feet when you press: a real kick. Leaning forward makes it flat and hard, leaning back makes it high.
  function boot(w, m, b, o) {
    const a = clamp(m.a * m.f, -.5, .5), up = o.up - a * o.tilt, v = o.v * w.kick * clamp(Math.sqrt(b.im * o.m), .55, 1.15) * Math.sqrt(w.g / 900) ** .5 * (1 + a * .35) * (.94 + rnd(w) * .12); b.vx = m.f * Math.cos(up) * v + m.vx * .3; b.vy = -Math.sin(up) * v; b.w = m.f * 12; b.cool = .16; b.who = w.men.indexOf(m); b.last = w.touch = w.s.kicked = m.team; m.low = 0; say(w, 'kick', b.x, b.y, v, m.team);
  }
  function ballStep(w, b, dt) {
    b.t += dt; if (b.cool > 0) b.cool -= dt;
    if (b.by >= 0) {                                                            // in somebody's hand: it's pulled there, but walls still count
      const m = w.men[b.by], dx = handX(m) + m.f * b.r * .55 - b.x, dy = handY(m) - b.r * .35 - b.y, d = Math.hypot(dx, dy);
      if (d > 46 * m.size + b.r || m.out || m.ko > 0) drop(w, b, .5); else { const k = Math.min(1, FAST * dt / (d || 1)); b.vx = dx * k / dt; b.vy = dy * k / dt; b.w = m.w; }
    } else { b.vy += w.g * b.g * dt; b.vx += (w.wind * (b.g < .8 ? 1.4 : 1) - b.vx * b.drag) * dt; b.vy -= b.vy * b.drag * dt; }
    const v = Math.hypot(b.vx, b.vy); if (v > FAST) { b.vx *= FAST / v; b.vy *= FAST / v; } b.w = clamp(b.w, -40, 40);
    b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt;
    // nobody gets a ball stuck: after 4 seconds in the same place it hops back towards the middle by itself
    if (Math.abs(b.x - b.sx) > 34 || Math.abs(b.y - b.sy) > 34) { b.sx = b.x; b.sy = b.y; b.still = 0; } else if ((b.still += dt) > 4 && b.by < 0 && !b.calm) { b.still = 0; b.vx = (b.x < w.W / 2 ? 1 : -1) * 240; b.vy = -430; say(w, 'nudge', b.x, b.y); }
  }
  function drop(w, b, cool) { const m = w.men[b.by]; if (m) { m.have = -1; m.wait = cool || .35; } b.by = -1; b.cool = .12; const v = Math.hypot(b.vx, b.vy); if (v > 420) { b.vx *= 420 / v; b.vy *= 420 / v; } }
  function take(w, b, m) { if (b.by >= 0) { const o = w.men[b.by]; o.have = -1; o.wait = .55; } b.by = w.men.indexOf(m); m.have = w.balls.indexOf(b); b.last = m.team; b.who = b.by; b.hot = -1; w.touch = m.team; say(w, 'take', b.x, b.y, 0, m.team); }

  // ---------- bumps ----------
  function wall(w, b, c, nx, ny, pen, e, mu, k) {
    const rx = c.ox - nx * c.r, ry = c.oy - ny * c.r, vn = (b.vx - b.w * ry) * nx + (b.vy + b.w * rx) * ny;
    if (vn < 0) {
      const rn = rx * ny - ry * nx, j = -(1 + (vn > -45 ? 0 : e)) * vn / (b.im + rn * rn * b.ii); b.vx += nx * j * b.im; b.vy += ny * j * b.im; b.w += rn * j * b.ii;
      const tx = -ny, ty = nx, vt = (b.vx - b.w * ry) * tx + (b.vy + b.w * rx) * ty, rt = rx * ty - ry * tx, jt = clamp(-vt / (b.im + rt * rt * b.ii), -mu * j, mu * j);
      b.vx += tx * jt * b.im; b.vy += ty * jt * b.im; b.w += rt * jt * b.ii;
      if (vn < -90) say(w, b.ball ? (k === 'post' ? 'post' : k === 'net' ? 'net' : 'bounce') : 'land', b.x + rx, b.y + ry, -vn, b.team);
    }
    b.x += nx * pen; b.y += ny * pen;
    if (b.man && ny < -.5) { b.air = 0; } if (b.ball && k === 'floor') { b.floor = w.t; b.vx -= b.vx * b.roll * DT * 4; }
  }
  function walls(w, b) {
    const isBall = !!b.ball, held = b.by >= 0;
    for (const c of b.c) {
      if (c.l) continue; const e = isBall ? b.e * w.bounce : w.bounce > 1.05 ? .55 : .12, mu = isBall ? b.mu * (w.mu < .2 ? .3 : 1) : w.mu;
      for (const s of w.bars) {
        if (s.up && !isBall && (b.vy < -20 || b.y + 36 * b.size > s.y1 - 2)) continue;    // (a platform one can jump through from below)
        const x = b.x + c.ox, y = b.y + c.oy, R = c.r + s.r; if (y < Math.min(s.y1, s.y2) - R || y > Math.max(s.y1, s.y2) + R || x < Math.min(s.x1, s.x2) - R || x > Math.max(s.x1, s.x2) + R) continue;
        const ex = s.x2 - s.x1, ey = s.y2 - s.y1, L = ex * ex + ey * ey, t = L ? clamp(((x - s.x1) * ex + (y - s.y1) * ey) / L, 0, 1) : 0, dx = x - s.x1 - ex * t, dy = y - s.y1 - ey * t, d2 = dx * dx + dy * dy;
        if (d2 < R * R) { const d = Math.sqrt(d2) || .001; wall(w, b, c, d2 ? dx / d : 0, d2 ? dy / d : -1, R - d, isBall ? s.e * (s.spring ? 1 : w.bounce) : s.spring ? s.e : .15, s.mu, s.k); if (s.spring && b.man && b.vy < 0) { b.air = 1; } if (s.hit) s.hit = w.t + 1; }
      }
      const x = b.x + c.ox, y = b.y + c.oy;
      if (x < c.r) wall(w, b, c, 1, 0, c.r - x, isBall ? .7 * w.bounce : .3, .2, 'side'); else if (x > w.W - c.r) wall(w, b, c, -1, 0, x - w.W + c.r, isBall ? .7 * w.bounce : .3, .2, 'side');
      if (y < w.top + c.r) wall(w, b, c, 0, 1, w.top + c.r - y, .4, 0, 'top');
      if (!isBall) { if (b.x < b.x1) { b.x = b.x1; b.vx = Math.abs(b.vx) * .4; } else if (b.x > b.x2) { b.x = b.x2; b.vx = -Math.abs(b.vx) * .4; } }
      const fx = b.x + c.ox, h = floorY(w, fx), sl = slope(w, fx), k = 1 / Math.sqrt(1 + sl * sl), d = (h - b.y - c.oy) * k - c.r;
      if (d < 0) wall(w, b, c, sl * k, -k, -d, held ? 0 : e, mu, 'floor');
    }
  }
  // two things made of circles bump into each other
  function bump(w, A, B, e, mu, skip) {
    const reach = 82 * (A.size || 1) + (B.man ? 82 * B.size : B.r + 6), ddx = B.x - A.x, ddy = B.y - A.y; if (ddx * ddx + ddy * ddy > reach * reach * 1.25) return -1; let hit = -1;
    for (let i = 0; i < A.c.length; i++) for (let j = 0; j < B.c.length; j++) {
      const c = A.c[i], d = B.c[j]; if (c.l && d.l || skip && c.k === skip) continue;
      const dx = B.x + d.ox - A.x - c.ox, dy = B.y + d.oy - A.y - c.oy, R = c.r + d.r, q = dx * dx + dy * dy; if (q >= R * R) continue;
      const D = Math.sqrt(q) || .001, nx = q ? dx / D : 0, ny = q ? dy / D : -1, ax = c.ox + nx * c.r, ay = c.oy + ny * c.r, bx = d.ox - nx * d.r, by = d.oy - ny * d.r;
      const q1 = c.l ? (B.man ? .42 : 1) : 0, q2 = d.l ? .42 : 0, vx = B.vx - B.w * by + q2 * d.vx - A.vx + A.w * ay - q1 * c.vx, vy = B.vy + B.w * bx + q2 * d.vy - A.vy - A.w * ax - q1 * c.vy, vn = vx * nx + vy * ny;
      if (vn < 0) {
        const ra = ax * ny - ay * nx, rb = bx * ny - by * nx, im = A.im + B.im + ra * ra * A.ii + rb * rb * B.ii, P = -(1 + e) * vn / im * (c.l && B.ball ? w.kick : 1);
        A.vx -= nx * P * A.im; A.vy -= ny * P * A.im; A.w -= ra * P * A.ii; B.vx += nx * P * B.im; B.vy += ny * P * B.im; B.w += rb * P * B.ii;
        const T = clamp(-(vx * -ny + vy * nx) / im, -mu * P, mu * P); A.vx += ny * T * A.im; A.vy -= nx * T * A.im; B.vx -= ny * T * B.im; B.vy += nx * T * B.im; B.w += (bx * nx + by * ny) * T * B.ii;
        if (vn < -70) hit = Math.max(hit, i); if (vn < w.hard) w.hard = vn;
      } else if (hit < 0) hit = i;
      const pen = Math.min(R - D, 5), tot = A.im + B.im, sa = pen * A.im / tot, sb = pen * B.im / tot; A.x -= nx * sa; A.y -= ny * sa; B.x += nx * sb; B.y += ny * sb;
      if (A.man && B.man) { if (ny > .6) A.air = 0; else if (ny < -.6) B.air = 0; }
    }
    return hit;
  }

  function step(w, dt, sport) {
    dt = dt || DT; w.t += dt; w.n++; const M = w.men, O = w.balls, back = (w.n >> 2 ^ w.n) & 1;       // half of the steps go backwards through the lists (also half of those right after a key press): fair for both sides
    for (let k = 0; k < M.length; k++) manStep(w, M[back ? M.length - 1 - k : k], dt, sport);
    for (const b of O) if (!b.dead) ballStep(w, b, dt);
    for (const m of M) turn(m); for (const b of O) turn(b);
    for (let k = 0; k < O.length; k++) {
      const b = O[back ? O.length - 1 - k : k]; if (b.dead) continue;
      for (let j = 0; j < k; j++) { const o = O[back ? O.length - 1 - j : j]; if (!o.dead && b.by < 0 && o.by < 0 && Math.abs(o.x - b.x) < o.r + b.r + 8) bump(w, o, b, .8, .1); }
      if (!sport.free) for (let j = 0; j < M.length; j++) {
        const i = back ? M.length - 1 - j : j, m = M[i]; if (m.out || b.by === i || (b.cool > 0 && b.who === i)) continue;
        if (b.by >= 0) { if (sport.steal && m.team !== w.men[b.by].team && m.wait <= 0 && m.have < 0 && Math.hypot(b.x - handX(m), b.y - handY(m)) < b.r + 15 * m.size) take(w, b, m); continue; }
        w.hard = 0; const h = bump(w, m, b, .42, .35, sport.through); if (h < 0) continue;
        const limb = m.c[h].k === 'limb', v = -w.hard; b.last = w.touch = m.team; b.who = i;
        if (sport.touch) sport.touch(w, b, m, m.c[h].k, v);
        if (sport.carry && !m.out && b.by < 0 && m.have < 0 && m.wait <= 0) take(w, b, m);
        else if (v > 90) { say(w, limb ? 'kick' : m.c[h].k === 'head' ? 'nod' : 'thud', b.x, b.y, v, m.team); if (m.c[h].k === 'head' && v > 640 && w.t - (m.kot || -9) > 2.5) { m.ko = .55; m.kot = w.t; m.w += (b.vx > 0 ? -1 : 1) * 5; say(w, 'bonk', m.x, m.y - 50, v, m.team); } }
      }
    }
    if (!w.ghost) for (let k = 1; k < M.length; k++) for (let j = 0; j < k; j++) {
      const p = M[back ? M.length - 1 - k : k], o = M[back ? M.length - 1 - j : j]; if (p.out || o.out) continue; w.hard = 0;
      const h = bump(w, o, p, sport.shove || .3, .2); if (h >= 0) { if (w.hard < -150) say(w, 'bump', (o.x + p.x) / 2, (o.y + p.y) / 2, -w.hard); if (sport.meet) sport.meet(w, o, p, -w.hard); }
    }
    for (const m of M) { turn(m); walls(w, m); }
    for (const b of O) if (!b.dead) { turn(b); walls(w, b); }                            // balls against walls always come last, so walls always win
  }

  // where a flying ball comes down to the height y (side walls count too)
  function lands(w, b, y) {
    const g = w.g * b.g, d = y - b.y, q = b.vy * b.vy + 2 * g * d; if (q < 0) return null; const t = (Math.sqrt(q) - b.vy) / g; let x = b.x + b.vx * t * (1 - b.drag * t * .5) + w.wind * t * t / 2;
    for (let i = 0; i < 3; i++) { if (x < b.r) x = b.r + (b.r - x) * .7; else if (x > w.W - b.r) x = w.W - b.r - (x - w.W + b.r) * .7; } return { x, t };
  }
  function copy(w) {
    const c = Object.assign({}, w), one = b => { const n = Object.assign({}, b); n.c = b.c.map(k => Object.assign({}, k)); return n; };
    c.men = w.men.map(one); c.balls = w.balls.map(one); c.keys = w.keys.slice(); c.ev = []; c.quiet = true; c.s = {}; for (const k in w.s) { const v = w.s[k]; c.s[k] = Array.isArray(v) ? v.map(z => z && typeof z === 'object' ? Object.assign({}, z) : z) : v; }
    if (w.moving) c.bars = w.bars.map(b => Object.assign({}, b)); return c;
  }
  const api = { TAU, DT, FAST, clamp, rnd, world, floorY, slope, LIMBS, man, ball, bar, turn, step, take, drop, lands, copy, say, handX, handY, swing };
  if (typeof module !== 'undefined') module.exports = api; else root.PHYS = api;
})(typeof window !== 'undefined' ? window : globalThis);
