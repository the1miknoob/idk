/* Wobble Cup · the sports, part 2: dodgeball, penalties, tug of war, golf, the wobbly race and three of our own. Rules only. */
'use strict';
(function (root) {
  const node = typeof module !== 'undefined', P = node ? require('./phys.js') : root.PHYS, SP = node ? require('./sports.js') : root.SPORTS, { S, GY, mine, won, near, teams, balls } = SP, { man, ball, bar, rnd, clamp, say, floorY } = P;

  // ---------- 8 dodgeball ----------
  S.dodge = {
    name: 'Dodgeball', how: 'Grab a ball. Press, then let go to throw. Hit everybody over there!', time: 45, arena: 'gym', carry: true, twists: 'moon ice fog night heads giants minis rubber crowd alone fast slow springs dizzy',
    make(w, o) { teams(w, o, { 1: [180], 2: [95, 240], 3: [70, 165, 270] }, { limb: 'hand', fence: 28, jump: 460, walk: 85 }); const d = rnd(w) < .5 ? 1 : -1; for (let i = 0; i < 3; i++) ball(w, 380 + (i - 1) * 70, 150 + (i === 1 ? -40 : 0), { r: 13, m: .09, e: .5, g: .85, look: 'dodge', vx: i === 1 ? d * 60 : (i - 1) * 90 }); w.s.more = 24; },
    touch(w, b, m, part, v) {
      if (b.hot < 0 || b.hot === m.team || b.by >= 0) return; if (part === 'limb' && m.key) { say(w, 'catch', b.x, b.y, v, m.team); b.hot = -1; return; }
      if (v > 130) { m.out = 1; m.ko = 0; m.w += (b.vx > 0 ? 1 : -1) * 9; m.vx += clamp(b.vx, -500, 500) * .7; m.vy = -330; if (m.have >= 0) P.drop(w, w.balls[m.have], 9); b.hot = -1; say(w, 'out', m.x, m.y, v, m.team); }
    },
    tick(w, dt) {
      const left = [0, 0]; for (const m of w.men) if (!m.out) left[m.team]++;
      for (const b of w.balls) {
        if (b.floor === w.t) b.hot = -1; if (b.by < 0) { b.hold = 0; continue; } const m = w.men[b.by]; b.hold = (b.hold || 0) + dt;
        if (m.had && !m.key || b.hold > 4) { let t = null, d = 1e9; for (const q of w.men) if (q.team !== m.team && !q.out && Math.abs(q.x - m.x) < d) { d = Math.abs(q.x - m.x); t = q; } const k = clamp((m.q - .75) / 2.1, 0, 1), T = d / 780, aim = t ? Math.atan2((b.y - t.y) / T + w.g * b.g * T / 2, 780) : .2, up = aim * .7 + (.02 + k * .55 - m.a * m.f * .5) * .3; P.drop(w, b, .4); b.vx = m.f * Math.cos(up) * 800; b.vy = -Math.sin(up) * 800; b.hot = b.last = m.team; b.cool = .25; m.had = 0; say(w, 'throw', b.x, b.y, 800, m.team); }
        else m.had = m.key;
      }
      if (w.t > w.s.more && !w.quiet && w.balls.length < 7) { w.s.more += 5; const b = ball(w, 380, -20, { r: 13, m: .09, e: .5, g: .85, look: 'dodge' }); b.vx = (w.balls.length & 1 ? 1 : -1) * 130; P.turn(b); say(w, 'more', 380, 60); }
      for (const m of w.men) { let t = null, d = 1e9; if (m.have < 0) for (const b of w.balls) if (b.by < 0 && b.hot < 0 && mine(w, m.team, b.x) < 366 && Math.abs(b.x - m.x) < d) { d = Math.abs(b.x - m.x); t = b; } m.want = m.have >= 0 ? mine(w, m.team, 270) : t ? t.x - m.f * 14 : m.home; }
      if (!left[0] || !left[1]) won(w, left[0] ? 0 : left[1] ? 1 : rnd(w) < .5 ? 0 : 1, 'out', 380, 250); else if (w.t > 60) won(w, left[0] > left[1] ? 0 : left[1] > left[0] ? 1 : rnd(w) < .5 ? 0 : 1, 'out', 380, 250);
    },
    value(w, side) { if (w.win >= 0) return w.win === side ? 900 : -900; let v = 0; for (const m of w.men) { const us = m.team === side ? 1 : -1; if (m.out) v -= us * 320; else if (m.have >= 0) v += us * 70; else if (us > 0) v -= Math.min(200, Math.abs(m.x - m.want)) * .25; } for (const b of w.balls) if (b.hot === side && b.by < 0) { let d = 200; for (const m of w.men) if (m.team !== side && !m.out) d = Math.min(d, Math.hypot(m.x - b.x, m.y - b.y)); v += (200 - d) * .5; } return v; },
  };

  // ---------- 9 penalties: one shoots, one keeps the goal, then they swap ----------
  S.penalty = {
    name: 'Penalties', soft: 4, how: 'Shooter: tap when the arrow is right. Keeper: tap to jump, hold to jump higher.', time: 8, arena: 'grass', twists: 'moon huge tiny low high fog night heads giants minis wind iron air egg fast slow power', cam: 0,
    make(w, o) {
      const s = w.s, A = s.sh = o.round ? 1 - (o.round & 1) : w.seed & 1, D = 1 - A; s.gh = clamp(228 * Math.sqrt(o.goal || 1), 155, 275); s.gd = 54; s.one = D; s.shot = 0; s.a = rnd(w) * 6; bar(w, mine(w, D, -8), GY - s.gh - 20, mine(w, D, s.gd), GY - s.gh, 5, { k: 'post', goal: D });
      const q = { size: o.size, head: o.head }; const m = man(w, A, mine(w, A, 150), Object.assign({ limb: 'leg', long: o.long }, q)), e = man(w, D, mine(w, D, 92), Object.assign({}, q, { limb: 'arms', jump: 520, run: .25, lean: .16, size: .9 * (o.size || 1) })); m.i = e.i = 0;
      balls(w, o, { r: 15, m: .16, g: .62, e: .6, x: mine(w, A, 205), look: 'soccer', max: 28 }, GY - 16); w.balls[0].vx = 0; w.balls[0].y = GY - w.balls[0].r - .5; w.balls[0].calm = 1;
    },
    tick(w, dt) {
      const s = w.s, m = w.men[0], e = w.men[1], b = w.balls[0], f = m.f; s.a += dt * 2.9; s.up = .05 + (.5 + .5 * Math.sin(s.a)) * .6; m.want = mine(w, m.team, 150); e.want = mine(w, e.team, 92); e.x += (e.want - e.x) * dt * 3;
      if (!s.shot) { b.vx = b.vy = 0; b.x = mine(w, s.sh, 205); b.y = GY - b.r - .5; if (m.key && w.t > .15 || w.t > 7) { s.shot = w.t; const v = 1080 * Math.min(1.15, w.kick) * (.72 + .28 * (m.slow || 1)); b.vx = f * Math.cos(s.up) * v; b.vy = -Math.sin(s.up) * v; b.cool = .4; b.who = 0; b.last = w.touch = m.team; say(w, 'kick', b.x, b.y, 800, m.team); } }
      if (e.air < .05 && !s.shot && (e.nerve = (e.nerve === undefined ? .5 + rnd(w) * .8 : e.nerve) - dt) < 0) { e.nerve = .55 + rnd(w) * .8; e.vy = -265; e.air = 1; }      // a nervous keeper hops all the time: shoot low when he is up
      if (e.vy < -270 && !e.key) e.vy += dt * 2600;                        // let go early: a small jump
      if (s.shot) { if (b.y > GY - s.gh + 2 && mine(w, e.team, b.x) < s.gd - 6) won(w, s.sh, 'goal', b.x, b.y); else if (w.t - s.shot > 1.9 || w.t - s.shot > .4 && b.vx * f < -40) won(w, 1 - s.sh, 'save', b.x, b.y); }
    },
    value(w, side) { if (w.win < 0) return side === w.s.sh && !w.s.shot && w.t < 2.5 ? 770 : 0; if (w.win !== side) return -900; return side === w.s.sh ? 640 + (GY - w.balls[0].y) : 900; }, opts: [0, .1, .3, .5],      // (a good shooter waits for the corner)
    human: (w, side, r) => side === w.s.sh ? r() < .06 : w.s.shot && r() < .3,
  };

  // ---------- 10 tug of war: tap when the needle is in the green part ----------
  const ZONE = .3;
  S.tug = {
    name: 'Tug of war', how: 'Tap when the needle is in the green. Pull them into the mud!', time: 25, arena: 'fair', twists: 'heads giants minis crowd night fast slow dizzy fog', cam: 0,
    make(w, o) { w.ghost = true; teams(w, o, { 1: [210], 2: [230, 140], 3: [240, 165, 90] }, { limb: 'arms' }); w.s.p = 0; w.s.v = 0; w.s.k = [0, 0]; w.s.lim = 118; w.s.n = [0, 1].map(() => ({ a: 0, sp: 2.5 * (o.per ? 1.5 : 1), str: 0, lock: 0, ok: 0, hit: -1 })); const a = rnd(w) * 6; w.s.n[0].a = w.s.n[1].a = a; },
    tick(w, dt) {
      const s = w.s; for (const t of [0, 1]) {
        const n = s.n[t], d = t ? 1 : -1; n.a += dt * n.sp; n.x = Math.sin(n.a); n.str = Math.max(0, n.str - dt * 2.4); n.lock = Math.max(0, n.lock - dt); const key = w.keys[t] && w.win < 0;
        if (key && !s.k[t] && !n.lock) { const q = Math.abs(n.x) / ZONE; n.lock = .3; if (q < 1) { s.v += d * (92 - q * 34); n.str = 1; n.ok++; n.hit = 1; n.sp = Math.min(4.6, n.sp * 1.045); say(w, 'heave', mine(w, t, 200) + s.p, 280, 1 - q, t); } else { s.v -= d * 11; n.lock = .5; n.hit = 0; n.ok = 0; n.sp = Math.max(2.4, n.sp * .9); say(w, 'slip', mine(w, t, 200) + s.p, 320, 0, t); } } s.k[t] = key;
      }
      s.v -= s.v * 1.9 * dt; s.p += s.v * dt; if (w.t > 16) s.lim = Math.max(24, 118 - (w.t - 16) * 5);
      if (w.win < 0) for (const m of w.men) { const n = s.n[m.team]; m.cool = 1; m.ko = 0; m.x = m.home + s.p; m.y = GY - 50 * m.size + 6; m.vx = m.vy = m.w = 0; m.air = 0; m.a = -m.f * (.2 + n.str * .34) + (n.lock > .3 && !n.hit ? m.f * .3 : 0); m.q = 1.5; P.swing(m, 0); m.key = 0; }
      if (Math.abs(s.p) > s.lim && w.win < 0) { const t = s.p < 0 ? 0 : 1; won(w, t, 'mud', 380, 330); for (const m of w.men) if (m.team !== t) { m.vx = m.f * (190 + rnd(w) * 160); m.vy = -300; m.w = m.f * 5; m.ko = 2; } }
    },
    brain(b, w, dt, L) { const n = w.s.n[b.side]; if (b.key) return (b.hold = (b.hold || 0) - dt) > 0 ? 1 : 0; const near = Math.cos(n.a) * Math.sin(n.a) < 0; if (n.lock || w.t < .5) return 0; const id = Math.floor(n.a / Math.PI + .5); if (b.pass !== id) { b.pass = id; b.skip = P.rnd(b) < .1 + L.nap * 1.5; b.off = (P.rnd(b) + P.rnd(b) - 1) * (.08 + L.noise / 330 * 1.0); } if (b.skip || !near && Math.abs(n.x) > ZONE) return 0; if (Math.abs(n.x - b.off) < .07 + dt * n.sp * .5) { b.pass = id; b.skip = true; b.hold = .1; return 1; } return 0; },
    value: () => 0, human: (w, side, r) => Math.abs(w.s.n[side].x) < ZONE * 1.25 && r() < .16,
  };

  // ---------- 11 golf: both play the same hole from both ends ----------
  S.golf = {
    name: 'Golf', how: 'Tap to stop the arrow, hold for power, let go to hit. First ball in the hole wins.', time: 45, arena: 'hills', free: true, twists: 'moon wind rubber iron night fast slow high huge', cam: 0,
    make(w, o) {
      w.ghost = true; const n = 39, h = [], a = rnd(w) * 70, b = (rnd(w) - .35) * 90, c = (rnd(w) - .5) * 44; for (let i = 0; i < n * 2 - 1; i++) { const u = Math.abs(i - n + 1) / (n - 1), e = Math.min(1, (1 - u) * 5); h.push(GY - 8 - e * (18 + a * (.5 - .5 * Math.cos(Math.PI * 2 * u)) + Math.max(-10, b) * (.5 + .5 * Math.cos(Math.PI * Math.min(1, u * 1.6))) + c * Math.sin(Math.PI * 3 * u) * u)); }
      w.land = { d: 10, h }; w.s.hole = 14 * (o.goal || 1); w.s.g = []; for (const t of [0, 1]) { const m = man(w, t, mine(w, t, 66), { limb: 'stick', lean: .1, size: .8, ph: 0 }), q = ball(w, mine(w, t, 92), 0, { r: 8 * Math.min(1.6, o.ball || 1), m: .05, e: o.iron ? .2 : .5, mu: .5, roll: 1.9, drag: .05, look: 'golf' }); q.y = floorY(w, q.x) - q.r - .5; q.calm = 1; m.i = 0; q.last = t; w.s.g.push({ st: 0, a: 1.2, p: 0, rest: 0, n: 0 }); }
    },
    tick(w, dt) {
      const s = w.s; if (w.t > 28 && !w.quiet && s.hole < 70) { if (!s.grow) { s.grow = 1; say(w, 'grow', 380, 100); } s.hole += dt * 2.6; }
      for (const t of [0, 1]) {
        const q = s.g[t], b = w.balls[t], m = w.men[t], key = w.keys[t], v = Math.hypot(b.vx, b.vy), dir = b.x < 380 ? 1 : -1;
        if (q.st < 2) { b.vx = b.vy = b.w = 0; } if (q.st === 0) { q.a += dt * 1.9; q.up = .25 + (.5 - .5 * Math.cos(q.a)) * 1.0; q.dir = dir; if (key && !q.key && w.t > .1) { q.st = 1; q.p = 0; q.pt = 0; } }
        else if (q.st === 1) { q.pt += dt; q.p = 1 - Math.abs(1 - (q.pt / .95) % 2); if (!key) { const V = 130 + q.p * 700; b.vx = Math.cos(q.up) * V * q.dir; b.vy = -Math.sin(q.up) * V; b.y -= 1; q.st = 2; q.rest = 0; q.n++; b.last = t; m.sw = .4; say(w, 'kick', b.x, b.y, 300 + q.p * 500, t); } }
        else { q.rest = v < 26 && w.t - (b.floor || 0) < .1 ? q.rest + dt : 0; if (q.rest > .25) { q.st = 0; q.a = 0; } if (Math.abs(b.x - 380) < s.hole && b.y > floorY(w, b.x) - b.r - 5 && v < 430) { b.dead = 1; won(w, t, 'hole', 380, b.y); } }
        q.key = key; m.f = q.dir || dir; const to = b.x - m.f * 22, go = q.st < 2 ? 1 : 0, d = go ? clamp(to - m.x, -300 * dt, 300 * dt) : 0; m.x += d; m.vx = d / dt; m.vy = 0; m.w = 0; m.cool = 1; m.air = Math.abs(d) > .5 ? .2 : 0; m.y = floorY(w, m.x) - 50 * m.size - (Math.abs(d) > .3 ? Math.abs(Math.sin(w.t * 13)) * 10 : 0); m.a = 0; m.sw = Math.max(0, (m.sw || 0) - dt); m.key = 0; m.q = q.st === 1 ? -.3 - q.p * 1.3 : m.sw > 0 ? 1.1 : -.1; P.swing(m, 0);
      }
    },
    // the computer tries out shots with a ball in its head and keeps the best one
    brain(b, w, dt, L) {
      const q = w.s.g[b.side], me = w.balls[b.side]; if (w.win >= 0) return 0; if (q.st === 2) { b.plan2 = null; return 0; }
      if (q.st === 0) {
        if (!b.plan2) b.plan2 = { n: 0, best: 1e9, up: .8, p: .5 }; const j = b.plan2, tries = L.nap > .2 ? 9 : L.nap > .08 ? 16 : 30;
        if (j.n < tries) { for (let z = 0; z < 2 && j.n < tries; z++, j.n++) { const c = Object.assign({}, w, { men: [], balls: [Object.assign({}, me, { c: me.c.map(k => Object.assign({}, k)) })], quiet: true, ev: [], n: 0 }), o = c.balls[0], up = .3 + P.rnd(b) * .9, p = P.rnd(b), V = 130 + p * 700, dir = me.x < 380 ? 1 : -1; o.vx = Math.cos(up) * V * dir; o.vy = -Math.sin(up) * V; o.y -= 1; let far = 0; for (let i = 0; i < 330; i++) { P.step(c, 1 / 110, S.golf); const v = Math.hypot(o.vx, o.vy); if (Math.abs(o.x - 380) < w.s.hole && o.y > floorY(w, o.x) - o.r - 5 && v < 415) { far = -500; break; } if (v < 24 && i > 60) break; } const d = far || Math.abs(o.x - 380); if (d < j.best) { j.best = d; j.up = up; j.p = p; } } if (j.n >= tries) { j.up += (P.rnd(b) - .5) * (.05 + L.noise / 330 * .6); j.p += (P.rnd(b) - .5) * (.09 + L.noise / 330 * .6); j.p = clamp(j.p, .05, .99); j.wait = L.think; } return 0; }
        if ((j.wait -= dt) > 0) return 0; return Math.abs(q.up - clamp(j.up, .27, 1.23)) < .03 ? 1 : 0;
      }
      return b.plan2 && q.pt / .95 < b.plan2.p ? 1 : 0;
    },
    value: () => 0, human: (w, side, r) => r() < .1,
  };

  // ---------- 12 the wobbly race: two tracks, the same bumps on both ----------
  S.race = {
    name: 'Wobble race', late: true, how: 'Tap when you lean forward: that makes the longest hops. Run!', time: 30, arena: 'hills', W: 2500, twists: 'moon ice heads giants minis rubber fast slow dizzy springs', cam: 0, split: true,
    make(w, o) {
      w.ghost = true; w.s.goal = 2330; w.s.mud = []; const h = []; const a = rnd(w) * 6; for (let i = 0; i <= 250; i++) { const x = i * 10, e = clamp((x - 260) / 200, 0, 1) * clamp((2250 - x) / 200, 0, 1); h.push(GY - e * (20 + Math.sin(x * .0085 + a) * 20 + Math.sin(x * .021 + a * 2) * 9)); } w.land = { d: 10, h };
      let x = 520; while (x < 2150) { const k = rnd(w); if (k < .45) { const y = floorY(w, x); bar(w, x, y + 4, x, y - 24 - rnd(w) * 14, 5, { k: 'hurdle', e: .3 }); } else if (k < .72) { const y = floorY(w, x); bar(w, x - 26, y - 9, x + 26, y - 9, 7, { k: 'spring', e: 1.32, spring: 1 }); } else w.s.mud.push([x - 60, x + 60]); x += 210 + rnd(w) * 130; }
      for (const t of [0, 1]) { const m = man(w, t, 120, { limb: 'leg', ph: 1, jump: 430 * (o.jump || 1), run: 2.25, lean: .36 * (o.lean || 1), per: 1.15 * (o.per || 1), size: o.size, head: o.head }); m.f = 1; m.i = 0; m.top = 120; }
    },
    tick(w, dt) { for (const m of w.men) { m.want = m.x + 260; m.top = Math.max(m.top, m.x); if (m.air < .05) for (const q of w.s.mud) if (m.x > q[0] && m.x < q[1]) { m.vx -= m.vx * 5 * dt; m.mud = 1; } if (m.x > w.s.goal) won(w, m.team, 'finish', m.x, m.y); } if (w.t > 70) won(w, w.men[0].x > w.men[1].x ? 0 : 1, 'finish', 0, 0); },
    value(w, side) { const m = w.men[side]; return (w.win === side ? 500 : 0) + (m.x + m.vx * .35) * 1.6 - (Math.abs(m.a) > 1.2 ? 60 : 0); }, human: (w, side, r) => { const m = w.men[side]; return m.air < .05 && m.a > .12 && r() < .3; },
  };

  // ---------- 13 hat thief (our own): who wears the crown the longest ----------
  S.crown = {
    name: 'Crown thief', late: true, how: 'Grab the crown and keep it for 8 seconds. Bump the other one to steal it.', time: 30, arena: 'roof', twists: 'moon ice night heads giants minis rubber fast slow dizzy springs fog', shove: .7,
    make(w, o) { for (const [a, b, y] of [[170, 290, 276], [470, 590, 276], [325, 435, 186]]) bar(w, a, y, b, y, 7, { k: 'deck', up: 1, e: .4 }); teams(w, o, { n: 1, 1: [110] }, { limb: 'arms', jump: 530, run: 1.75, lean: .38, per: 1.2, walk: 60 }); w.s.own = -1; w.s.time = [0, 0]; w.s.safe = 0; w.s.need = 8; ball(w, 380, 60, { r: 14, m: .05, e: .6, g: .5, look: 'crown' }); w.balls[0].vx = (rnd(w) - .5) * 160; },
    touch(w, b, m) { if (w.s.own < 0 && !b.dead) { w.s.own = m.team; b.dead = 1; w.s.safe = .7; say(w, 'crown', m.x, m.y - 60, 0, m.team); } },
    meet(w, a, b) { const s = w.s; if (s.own < 0 || s.safe > 0 || a.team === b.team || w.win >= 0) return; s.own = 1 - s.own; s.safe = 1; const o = a.team === s.own ? a : b, q = o === a ? b : a, d = Math.sign(o.x - q.x) || 1; o.vx += d * 170; q.vx -= d * 230; q.vy -= 180; say(w, 'crown', o.x, o.y - 60, 1, o.team); },
    tick(w, dt) { const s = w.s; s.safe = Math.max(0, s.safe - dt); const b = w.balls[0]; if (s.own >= 0) { s.time[s.own] += dt; b.x = w.men[s.own].x; b.y = w.men[s.own].y - 60; b.vx = b.vy = 0; if (s.time[s.own] >= s.need) won(w, s.own, 'crown', b.x, b.y); } for (const m of w.men) { const e = w.men[1 - m.team]; m.crown = s.own === m.team; if (s.own < 0) m.want = b.x; else if (m.crown) { const d = Math.sign(m.x - e.x) || 1; m.want = m.x < 110 && d < 0 ? (Math.abs(e.x - m.x) < 200 ? 500 : 110) : m.x > 650 && d > 0 ? (Math.abs(e.x - m.x) < 200 ? 260 : 650) : m.x + d * 200; } else m.want = e.x + e.vx * .25; m.f = m.want > m.x + 6 ? 1 : m.want < m.x - 6 ? -1 : m.f; } },
    value(w, side) { if (w.win >= 0) return w.win === side ? 900 : -900; const s = w.s, a = w.men[side], b = w.men[1 - side], d = Math.hypot(a.x - b.x, (a.y - b.y) * .8); return (s.time[side] - s.time[1 - side]) * 60 + (s.own < 0 ? -Math.hypot(a.x - w.balls[0].x, a.y - w.balls[0].y) * .5 : s.own === side ? 200 + Math.min(d, 260) * .5 : -200 - Math.min(d, 500) * .5); },
  };

  // ---------- 14 balloon party (our own) ----------
  S.pop = {
    name: 'Balloon party', soft: 2, how: 'Jump and pop balloons in your color. Gold ones count 3.', time: 30, arena: 'fair', twists: 'moon ice night heads giants minis rubber crowd alone fast slow dizzy springs wind fog', shove: .5,
    make(w, o) { teams(w, o, { 1: [200], 2: [130, 270], 3: [80, 180, 290] }, { limb: 'arms', jump: 500, run: 1.7, walk: 60 }); w.s.bl = []; w.s.pts = [0, 0]; w.s.next = 0; w.s.need = 12; w.s.k = 0; },
    tick(w, dt) {
      const s = w.s; s.next -= dt; if (s.next <= 0 && s.bl.length < 14) { s.next = .85; s.k++; if (s.k % 6 === 0) s.bl.push({ x: 380 + (rnd(w) - .5) * 120, y: 400, c: 2, v: 74, p: rnd(w) * 6 }); else { const x = 40 + rnd(w) * 680, v = 52 + rnd(w) * 34, p = rnd(w) * 6; s.bl.push({ x, y: 400, c: 0, v, p }, { x: 760 - x, y: 400, c: 1, v, p: -p }); } }
      for (let i = s.bl.length - 1; i >= 0; i--) { const q = s.bl[i]; q.p += dt * 2; q.y -= q.v * dt; q.x = clamp(q.x + (Math.sin(q.p) * 14 + w.wind * .25) * dt, 24, 736); let hit = null; if (q.y < 352) for (const m of w.men) { if (m.out) continue; for (const c of m.c) if (c.k !== 'foot' && c.k !== 'body') { const dx = m.x + c.ox - q.x, dy = m.y + c.oy - q.y, R = c.r + 19; if (dx * dx + dy * dy < R * R) { hit = m; break; } } if (hit) break; }
        if (hit) { const t = hit.team; if (q.c === 2 || q.c === t) s.pts[t] = Math.min(s.need, s.pts[t] + (q.c === 2 ? 3 : 1)); say(w, 'pop', q.x, q.y, q.c === 2 ? 3 : 1, q.c === 2 ? t : q.c); s.bl.splice(i, 1); if (s.pts[t] >= s.need) won(w, t, 'pop', q.x, q.y); } else if (q.y < -40) s.bl.splice(i, 1); }
      for (const m of w.men) { let t = null, d = 1e9; for (const q of s.bl) if (q.c !== 1 - m.team && q.y < 360 && q.y > 90) { const e = Math.abs(q.x - m.x) + Math.abs(q.y - 230) * .5 - (q.c === 2 ? 90 : 0) + (w.men.length > 2 && (m.i === 0) !== (mine(w, m.team, q.x) < 380) ? 120 : 0); if (e < d) { d = e; t = q; } } m.want = t ? t.x : m.home; }
    },
    value(w, side) { if (w.win >= 0) return w.win === side ? 900 : -900; const s = w.s; let v = (s.pts[side] - s.pts[1 - side]) * 110; for (const m of w.men) if (m.team === side) { let d = 300; for (const q of s.bl) if (q.c !== 1 - side && q.y < 350 && q.y > 100) d = Math.min(d, Math.hypot(q.x - m.x, (q.y - m.y + 60) * .6)); v -= d * .3; } return v; },
    human: (w, side, r) => { for (const m of w.men) if (m.team === side && m.air < .05) for (const q of w.s.bl) if (q.c !== 1 - side && Math.abs(q.x - m.x - m.f * m.a * 200) < 60 && q.y < 340 && r() < .12) return true; return false; },
  };

  // ---------- 15 pillow fight on a raft ----------
  S.pillow = Object.assign({}, S.sumo, {
    name: 'Pillow fight', late: true, how: 'Swing your pillow. Knock the other one into the lake!', arena: 'lake', shove: .6, twists: 'moon ice heads giants minis wind rubber fog night long fast slow dizzy springs',
    make(w, o) { w.floor = 440; w.s.edge = 170; w.s.top = 322; bar(w, 170, 336, 590, 336, 14, { k: 'ring', e: .2, mu: w.mu, ring: 1 }); teams(w, o, { n: 1, 1: [270] }, { limb: 'pillow', jump: 330, run: 1.6, lean: .34, per: 1.1, big: 1.15, walk: 45 }); for (const m of w.men) m.y = 322 - 50 * m.size - 1; },
  });
  if (node) module.exports = SP;
})(typeof window !== 'undefined' ? window : globalThis);
