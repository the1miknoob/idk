/* Wobble Cup · the sports, part 1, and the surprises of every round. Rules only, no drawing: runs in Node too.
   A sport: make(w, o) puts everything in its place, tick(w, dt) looks who wins (w.win = 0 or 1),
   value(w, side) says how good things look for one side (the computer players use it). */
'use strict';
(function (root) {
  const P = typeof module !== 'undefined' ? require('./phys.js') : root.PHYS, { man, ball, bar, rnd, clamp, lands, take, say, floorY } = P, GY = 372, W = 760, S = {};

  // ✏️ EDIT: the surprises. `set` changes numbers of the round (1 = as always), `line` is what people read.
  const T = {
    none: ['Nothing strange', 'Just play.', {}], moon: ['Moon jumps', 'Everything falls slowly.', { g: .42 }], huge: ['Huge ball', 'Good luck with that.', { ball: 2 }], tiny: ['Tiny ball', 'Where did it go?', { ball: .6 }],
    low: ['Tiny goals', 'Aim well.', { goal: .6 }], high: ['Giant goals', 'Even you can hit that.', { goal: 1.75 }], ice: ['Ice floor', 'No brakes!', { mu: .03 }], three: ['Three balls', 'Look everywhere at once.', { balls: 3 }], two: ['Two balls', 'One for everybody.', { balls: 2 }],
    fog: ['Thick fog', 'Listen for the ball.', { fog: 1 }], night: ['Lights out', 'Only small lamps left.', { night: 1 }], heads: ['Big heads', 'So many ideas in there.', { head: 1.65 }], giants: ['Giants', 'Mind the ceiling.', { size: 1.3 }], minis: ['Minis', 'Small, but angry.', { size: .7 }],
    wind: ['Strong wind', 'It blows to one side.', { wind: 1 }], rubber: ['Rubber world', 'Everything bounces.', { bounce: 1.28 }], iron: ['Iron ball', 'Heavy. Not for heads.', { iron: 1 }], air: ['Beach ball', 'It floats like a feather.', { light: 1 }], long: ['Long legs', 'Grown overnight.', { long: 1.45 }],
    hill: ['A hill', 'Who put that there?', { hill: 62 }], egg: ['Egg ball', 'It never bounces straight.', { egg: 1 }], crowd: ['Three each', 'It gets full.', { men: 3 }], alone: ['One each', 'Nobody to help you.', { men: 1 }], power: ['Power kick', 'Stand back.', { kick: 1.55 }],
    fast: ['Fast forward', 'Quick, quick!', { speed: 1.35 }], slow: ['Slow motion', 'Take your time.', { speed: .66 }], dizzy: ['Dizzy', 'Too much spinning before the game.', { lean: 1.6, per: .72 }], springs: ['Springy shoes', 'Up you go.', { jump: 1.28 }],
  };
  const TW = {}; for (const k in T) TW[k] = { id: k, name: T[k][0], line: T[k][1], set: T[k][2] };

  // ---------- parts that several sports use ----------
  // the same figures on both sides, like in a mirror, so that no side is better
  function teams(w, o, spots, opt) {
    const n = o.men || spots.n || 2, xs = spots[n] || spots[2] || spots[1]; for (const x of xs) {
      const ph = rnd(w) * 6.28, q = Object.assign({}, opt, { ph, size: (opt.size || 1) * (o.size || 1), head: o.head, long: o.long, lean: (opt.lean || .34) * (o.lean || 1), per: (opt.per || 1.45) * (o.per || 1), jump: (opt.jump || 445) * (o.jump || 1) });
      for (const t of [0, 1]) { const m = man(w, t, t ? w.W - x : x, q); m.i = xs.indexOf(x); m.home = m.x; if (opt.fence) { if (t) { m.x1 = w.W / 2 + opt.fence; } else m.x2 = w.W / 2 - opt.fence; } }
    }
  }
  function balls(w, o, opt, y) {
    const n = o.balls || 1, r = Math.min(opt.r * (o.ball || 1), opt.max || 46), side = rnd(w) < .5 ? -1 : 1;
    for (let i = 0; i < n; i++) { const b = ball(w, (opt.x === undefined ? w.W / 2 : opt.x) + (i - (n - 1) / 2) * 110 * side, y - (i === 1 ? 40 : 0), Object.assign({}, opt, { r, m: (opt.m || .2) * (o.iron ? 4 : o.ball > 1 ? 1.5 : 1), e: o.iron ? .32 : opt.e, g: (opt.g || 1) * (o.light ? .4 : 1), drag: o.light ? .55 : opt.drag, egg: o.egg, look: o.iron ? 'iron' : o.light ? 'beach' : opt.look })); b.vx = (rnd(w) - .5) * 50; }
  }
  const near = (w, x, y) => { let b = null, d = 1e9; for (const q of w.balls) if (!q.dead) { const k = Math.abs(q.x - x) + Math.abs(q.y - y) * .4; if (k < d) { d = k; b = q; } } return b; };
  const mine = (w, side, x) => side ? w.W - x : x;             // x seen from one side: 0 is your own wall, W the other one
  const won = (w, side, why, x, y) => { if (w.win < 0) { w.win = side; w.s.why = why; say(w, 'win', x, y, 0, side); } };

  // two goals: a crossbar with a little roof, so that nothing stays on top
  function goals(w, h, deep) {
    w.s.gh = h; w.s.gd = deep; for (const t of [0, 1]) bar(w, mine(w, t, -8), GY - h - 20, mine(w, t, deep), GY - h, 5, { k: 'post', goal: t });
  }
  function goalTick(w, dt, time) {
    const s = w.s; if (w.t > time && !w.quiet && s.gh < 330) { if (!s.grow) { s.grow = 1; say(w, 'grow', w.W / 2, 100); } s.gh += dt * 13; for (const b of w.bars) if (b.goal !== undefined) { b.y1 = GY - s.gh - 20; b.y2 = GY - s.gh; } }   // nobody scores? then the goals start growing
    if (w.t > time + 14 && !w.quiet && s.gd < 260) { if (!s.near) { s.near = 1; say(w, 'closer', w.W / 2, 100); } s.gd += dt * 15; for (const b of w.bars) if (b.goal !== undefined) { b.x2 = mine(w, b.goal, s.gd); b.y1 = GY - s.gh - 20 - (s.gd - 50) * .4; } }   // still nobody? then they come closer, so every round ends
    for (const b of w.balls) if (b.y > GY - s.gh + 2) { if (b.x < s.gd - 6) won(w, 1, 'goal', b.x, b.y); else if (b.x > w.W - s.gd + 6) won(w, 0, 'goal', b.x, b.y); }
  }
  const feet = (w, m, b, o) => { const d = (b.x + b.vx * .03 - m.x) * m.f; m.low = d > -20 * m.size && d < (o || 62) * m.size + (b.r - 15) * .8 && b.y > m.y - 4 * m.size ? w.balls.indexOf(b) + 1 : 0; };
  function goalSeek(w) {
    for (const m of w.men) { const b = near(w, m.x, m.y); if (!b) continue; const own = mine(w, m.team, b.x); feet(w, m, b, S[w.id].far); m.want = m.i === 0 && w.men.length > 2 && own > 330 ? m.home : clamp(b.x + b.vx * .22, 20, w.W - 20) - m.f * 16; }
  }
  // whoever touches the ball sends it forward rather than into the own goal: own goals stay possible, but rare
  function forward(w, b, m, part) { if (b.vx * m.f < 0) b.vx *= .35; if (part === 'limb' && m.key) { b.vx += m.f * 150; b.vy -= 60; } }
  function goalValue(w, side) {
    if (w.win >= 0) return w.win === side ? 900 : -900; const f = side ? -1 : 1; let v = 0;
    for (const b of w.balls) {
      const x = mine(w, side, b.x); v += x * .6 + clamp(b.vx * f, -600, 800) * (S[w.id].glide || .24) - (x < 200 ? (200 - x) * .6 : 0); let d = 400;
      for (const m of w.men) if (m.team === side) { const back = (m.x - b.x) * f; d = Math.min(d, Math.hypot(m.x - b.x, (m.y - b.y) * .5) + (back > 5 ? 70 : 0)); } v -= d * .3;
    }
    return v / w.balls.length;
  }

  // ---------- 1 soccer ----------
  S.soccer = {
    name: 'Soccer', how: 'Hop and kick the ball into the other goal.', time: 28, arena: 'grass', boot: { v: 720, up: .56, tilt: 1.05, m: .2 }, twists: 'moon huge tiny low high ice three fog night heads giants minis wind rubber iron air long hill egg crowd alone power fast slow dizzy springs',
    make(w, o) { goals(w, clamp(138 * (o.goal || 1), 70, 240), 52); teams(w, o, { 1: [200], 2: [84, 262], 3: [70, 180, 290] }, { limb: 'leg', walk: 55 }); balls(w, o, { r: 17, look: 'soccer' }, 120); },
    touch: forward, tick(w, dt) { goalTick(w, dt, 18); goalSeek(w); }, value: goalValue,
  };

  // ---------- 2 ice hockey: they slide, the puck is flat and hardly bounces ----------
  S.hockey = {
    name: 'Ice hockey', how: 'Hit the puck with your stick. Careful: it slides through your legs!', time: 28, arena: 'ice', shove: .5, glide: .75, far: 74, through: 'foot', boot: { v: 740, up: .1, tilt: .45, m: .22 }, twists: 'low high three fog night heads giants minis rubber long crowd alone power fast slow two springs',
    make(w, o) { w.mu = .035; goals(w, clamp(96 * (o.goal || 1), 52, 200), 50); teams(w, o, { 1: [190], 2: [78, 250], 3: [66, 170, 285] }, { limb: 'stick', hop: 'dash', lean: .2, per: 1.2, walk: 120 }); balls(w, o, { r: 13, m: .22, e: .4, g: 1.5, mu: .1, roll: .02, drag: .12, look: 'puck' }, 250); },
    touch: forward, tick(w, dt) { goalTick(w, dt, 20); goalSeek(w); for (const m of w.men) m.vx -= m.vx * .5 * dt; }, value: goalValue,
  };

  // ---------- 3 basketball: touch the ball to hold it, press to lift it, let go to throw ----------
  const RY = 178;
  S.basket = {
    name: 'Basketball', how: 'Touch the ball to grab it. Press to jump, let go to throw.', time: 30, arena: 'court', carry: true, steal: true, twists: 'moon high ice three two fog night heads giants minis wind rubber air long egg crowd alone fast slow dizzy springs',
    make(w, o) {
      w.s.rx = 88; w.s.rw = 29 * clamp(o.goal || 1, 1, 1.6); const s = w.s;
      for (const t of [0, 1]) { const X = x => mine(w, t, x); bar(w, X(38), RY - 88, X(38), RY + 4, 5, { k: 'board', e: .6 }); bar(w, X(38), RY, X(s.rx - s.rw), RY, 3.5, { k: 'post' }); bar(w, X(s.rx + s.rw), RY, X(s.rx + s.rw), RY, 4, { k: 'post', rim: t }); }
      teams(w, o, { 1: [230], 2: [120, 270], 3: [90, 190, 290] }, { limb: 'hand', jump: 470, walk: 70 }); balls(w, o, { r: 15, m: .16, e: .7, look: 'basket' }, 130);
    },
    tick(w, dt) {
      const s = w.s; if (w.t > 30 && !w.quiet && s.rw < 62) { if (!s.grow) { s.grow = 1; say(w, 'grow', 380, 100); } s.rw += dt * 3; for (const b of w.bars) if (b.rim !== undefined) b.x1 = b.x2 = mine(w, b.rim, s.rx + s.rw); }
      if (w.t > 42) for (const b of w.balls) if (b.by < 0 && b.hot >= 0 && b.y < 260) { const d = mine(w, b.hot, w.W - s.rx) - b.x; if (Math.abs(d) < 260) b.vx += (d * 3 - b.vx) * 3 * dt; }      // a very long round: the hoops start pulling the ball, so it ends
      for (const b of w.balls) {
        const R = b.x > w.W / 2 ? 1 : 0, x = mine(w, R, b.x); if (b.by < 0 && b.vy > 0 && (b.py || 0) < RY && b.y >= RY && x > s.rx - s.rw && x < s.rx + s.rw) won(w, R ? 0 : 1, 'basket', b.x, b.y); b.py = b.y;
        if (b.by >= 0) { const m = w.men[b.by]; b.hold = (b.hold || 0) + dt; if (m.had && !m.key) toss(w, b, m, mine(w, m.team, w.W - s.rx), RY - 6); else if (b.hold > 5) { P.drop(w, b, .8); b.vy = -200; } m.had = b.by >= 0 ? m.key : 0; } else b.hold = 0;
      }
      for (const m of w.men) { const b = near(w, m.x, m.y); if (m.have >= 0) m.want = mine(w, m.team, w.W - 250); else m.want = b.by >= 0 && w.men[b.by].team === m.team ? mine(w, m.team, w.W - 200) : m.i === 0 && w.men.length > 2 && mine(w, m.team, b.x) > 400 ? mine(w, m.team, 200) : b.x; }
    },
    value(w, side) {
      if (w.win >= 0) return w.win === side ? 900 : -900; const s = w.s, f = side ? -1 : 1; let v = 0;
      for (const b of w.balls) {
        if (b.by >= 0) { const m = w.men[b.by], us = m.team === side ? 1 : -1; v += us * (150 + mine(w, m.team, m.x) * .16); continue; }
        if (b.last >= 0 && b.hot === b.last) { const l = lands(w, b, RY), us = b.last === side ? 1 : -1; if (l) { const miss = Math.abs(mine(w, b.last, l.x) - (w.W - s.rx)); v += us * (Math.max(0, 420 - miss * 9) - (miss > 60 ? 60 : 0)); } }
        let d = 400, e = 400; for (const m of w.men) { const k = Math.hypot(m.x - b.x, (m.y - b.y) * .6); if (m.team === side) d = Math.min(d, k); else e = Math.min(e, k); } v += (Math.min(e, 200) - d) * .3 + f * 0;
      }
      return v / w.balls.length;
    },
  };
  // a throw: the longer you held, the higher it goes. Most of the needed power comes by itself, the rest is up to you.
  function toss(w, b, m, tx, ty, flat) {
    const L = P.LIMBS.hand, k = clamp((m.q - L.q0) / (L.q1 - L.q0), 0, 1), dir = flat ? m.f : Math.sign(tx - b.x) || m.f, up = (flat ? .02 + k * .5 : .42 + k * .92) - m.a * dir * .45, g = w.g * b.g, dx = Math.abs(tx - b.x), dy = b.y - ty, q = dx * Math.tan(up) - dy;
    let v = q > 5 ? Math.sqrt(g * dx * dx / (2 * Math.cos(up) ** 2 * q)) : 640; v = flat ? 800 : clamp(v, 260, 1000) * .86 + 610 * .14 * Math.sqrt(g / 900);
    P.drop(w, b, .45); b.vx = dir * Math.cos(up) * v + m.vx * .22; b.vy = -Math.sin(up) * v + m.vy * .1; b.w = -dir * 9; b.hot = b.last = m.team; b.cool = .2; m.had = 0; m.x -= 0; say(w, 'throw', b.x, b.y, v, m.team);
  }

  // ---------- 4 volleyball ----------
  // ball games over a net: whoever is closest to where the ball comes down goes there, the others wait at home
  function netSeek(w, y) {
    for (const t of [0, 1]) {
      let go = null, at = 0, best = 1e9; for (const b of w.balls) { const l = lands(w, b, y); if (!l || mine(w, t, l.x) > w.W / 2 + 10 || l.t > best) continue; best = l.t; at = l.x; }
      if (best < 1e9) { let d = 1e9; for (const m of w.men) if (m.team === t && Math.abs(m.x - at) < d) { d = Math.abs(m.x - at); go = m; } } for (const m of w.men) if (m.team === t) m.want = m === go ? at - m.f * 12 : m.home;
    }
  }
  // helps a hit over the net: a part of the speed that would bring it to the other side in `time` seconds
  function over(w, b, m, time, part) { const tx = w.W / 2 + m.f * (110 + rnd(w) * 190), g = w.g * b.g, t = time * Math.sqrt(900 / w.g); b.vx += ((tx - b.x) / t - b.vx) * part; b.vy += (-g * t / 2 - b.vy) * part; }
  function netValue(w, side, y) {
    if (w.win >= 0) return w.win === side ? 900 : -900; let v = 0;
    for (const b of w.balls) { const l = lands(w, b, y); if (!l) continue; const x = mine(w, side, l.x); let d = 500, e = 500; for (const m of w.men) { const k = Math.abs(m.x - l.x); if (m.team === side) d = Math.min(d, k); else e = Math.min(e, k); } if (x > w.W / 2) v += 160 + Math.min(e, 200) * .6; else v -= Math.min(d, 260) * .7 / (.35 + l.t) * .6 + 20; }
    return v;
  }
  S.volley = {
    name: 'Volleyball', how: 'Keep the ball off your floor. Over the net with it!', time: 40, arena: 'beach', twists: 'moon huge tiny three two fog night heads giants minis wind rubber iron long egg crowd alone fast slow dizzy springs',
    make(w, o) { bar(w, 380, GY + 10, 380, GY - 112, 5, { k: 'net', e: .4 }); teams(w, o, { 1: [190], 2: [100, 262], 3: [70, 180, 290] }, { limb: 'arms', fence: 30, jump: 430, walk: 165 }); balls(w, o, { r: 22, max: 40, m: .1, e: .8, g: .46, look: 'volley', x: o.serve ? 570 : 190 }, 70); w.s.hits = 0; },
    touch(w, b, m, part, v) { if (b.cool > 0) return; if (part === 'limb' ? m.key : part === 'head') { over(w, b, m, Math.max(.85, 1.35 - w.s.hits * .015), part === 'limb' ? .72 : .4); b.cool = .1; w.s.hits++; if (!w.quiet && w.s.hits % 5 === 0) say(w, 'rally', 380, 90, w.s.hits); } },
    tick(w) { for (const b of w.balls) if (b.floor === w.t) won(w, b.x < w.W / 2 ? 1 : 0, 'floor', b.x, b.y); netSeek(w, GY - 90); }, value: (w, side) => netValue(w, side, GY - 60),
  };

  // ---------- 5 tennis: the ball may bounce once on your side ----------
  S.tennis = {
    name: 'Tennis', how: 'Swing at the ball. It may bounce once on your side, not twice.', time: 40, arena: 'clay', twists: 'moon huge fog night heads giants minis wind rubber long egg crowd fast slow dizzy two springs',
    make(w, o) { bar(w, 380, GY + 10, 380, GY - 62, 5, { k: 'net', e: .3 }); teams(w, o, { n: 1, 1: [150], 2: [90, 250], 3: [70, 170, 280] }, { limb: 'racket', fence: 34, jump: 390, run: 1.5, walk: 190 }); balls(w, o, { r: 10, m: .05, e: .84, g: .6, mu: .2, look: 'tennis', x: o.serve ? 590 : 170 }, 60); for (const b of w.balls) { b.jumps = 0; b.on = -1; } w.s.hits = 0; },
    touch(w, b, m, part) { if (b.cool > 0) return; b.jumps = 0; b.on = -1; if (part === 'limb' && m.key) { w.s.hits++; over(w, b, m, Math.max(.62, 1.12 - w.s.hits * .03), .85); b.cool = .12; if (!w.quiet && w.s.hits % 5 === 0) say(w, 'rally', 380, 90, w.s.hits); } },
    tick(w) {
      for (const b of w.balls) if (b.floor === w.t && b.vy <= 0 && w.t - (b.ft || -1) > .09) { b.ft = w.t; const side = b.x < w.W / 2 ? 0 : 1; if (side !== b.on) { b.on = side; b.jumps = 1; } else if (++b.jumps > 1) won(w, 1 - side, 'twice', b.x, b.y); }
      netSeek(w, GY - 70);
    },
    value(w, side) { let v = netValue(w, side, GY - 40); for (const b of w.balls) if (b.on >= 0) v += (b.on === side ? -60 : 90) * b.jumps; return v; },
  };

  // ---------- 6 sumo: push the other one off, the ring gets smaller ----------
  S.sumo = {
    name: 'Sumo', late: true, how: 'Lean forward, then push off. Get the other one out of the ring.', time: 12, arena: 'ring', shove: .55, twists: 'moon ice heads giants minis wind rubber fog night crowd fast slow dizzy springs',
    make(w, o) { w.floor = 440; w.s.edge = 112; w.s.top = 322; bar(w, 112, 336, 648, 336, 14, { k: 'ring', e: .2, mu: w.mu, ring: 1 }); teams(w, o, { n: 1, 1: [255], 2: [215, 300], 3: [200, 260, 320] }, { limb: 'arms', hop: 'dash', wide: 1.55, size: 1.12, jump: 420, lean: .32, per: 1.25, heavy: 1.5 }); for (const m of w.men) m.y = 322 - 50 * m.size - 1; },
    tick(w, dt) {
      const s = w.s; if (w.t > 10 && !w.quiet && s.edge < 330) { if (!s.grow) { s.grow = 1; say(w, 'shrink', 380, 100); } s.edge += dt * 7; const r = w.bars[0]; r.x1 = s.edge; r.x2 = w.W - s.edge; }
      const left = [0, 0]; for (const m of w.men) { if (!m.out && m.y > s.top + 14) { m.out = 1; say(w, 'fall', m.x, m.y, 0, m.team); } if (!m.out) left[m.team]++; let t = null, d = 1e9; for (const q of w.men) if (q.team !== m.team && !q.out && Math.abs(q.x - m.x) < d) { d = Math.abs(q.x - m.x); t = q; } m.want = t ? t.x : 380; m.f = t ? (t.x > m.x ? 1 : -1) : m.f; }
      if (!left[0] || !left[1]) won(w, left[0] ? 0 : left[1] ? 1 : (rnd(w) < .5 ? 0 : 1), 'ring', 380, 300);
    },
    value(w, side) {
      if (w.win >= 0) return w.win === side ? 900 : -900; let v = 0; const e = w.s.edge;
      for (const m of w.men) { const us = m.team === side ? 1 : -1; if (m.out) { v -= us * 300; continue; } const x = m.x + m.vx * .3, room = Math.min(x - e, w.W - e - x); v += us * (Math.min(room, 170) * 1.1 - (room < 40 ? (40 - room) * 4 : 0)); } return v;
    },
  };

  // ---------- 7 fuse ball (our own): don't have it on your side when it goes off ----------
  S.boom = {
    name: 'Fuse ball', how: 'Get the ball over the wall before it goes pop!', time: 16, arena: 'yard', boot: { v: 640, up: 1.0, tilt: .6, m: .16 }, twists: 'moon huge tiny ice three two fog night heads giants minis wind rubber air long egg crowd alone power fast slow dizzy springs',
    make(w, o) { bar(w, 380, GY + 10, 380, GY - 92, 10, { k: 'wall', e: .5 }); teams(w, o, { 1: [190], 2: [95, 255], 3: [75, 180, 290] }, { limb: 'leg', fence: 36, walk: 95 }); balls(w, o, { r: 19, max: 34, m: .16, e: .72, g: .72, look: 'fuse', x: o.balls > 1 ? 380 : o.serve ? 540 : 220 }, 90); for (const b of w.balls) b.fuse = 7 + rnd(w) * 7; w.s.first = 14; },
    touch(w, b, m, part, v) { if (part === 'limb' && m.key && v > 90) { b.vx += (m.f * 330 - b.vx) * .4; b.vy += (-520 - b.vy) * .45; } },
    tick(w, dt) { let min = 99; for (const b of w.balls) { b.fuse -= dt; min = Math.min(min, b.fuse); if (b.fuse <= 0 && w.win < 0) { say(w, 'boom', b.x, b.y, 0); b.dead = 1; won(w, b.x < w.W / 2 ? 1 : 0, 'boom', b.x, b.y); } } w.s.first = min; for (const m of w.men) { const b = near(w, m.x, m.y); if (b) feet(w, m, b, S[w.id].far); m.want = b && mine(w, m.team, b.x) < w.W / 2 + 30 ? b.x - m.f * 18 : m.home; } },
    value(w, side) { if (w.win >= 0) return w.win === side ? 900 : -900; let v = 0; for (const b of w.balls) { const x = mine(w, side, b.x + clamp(b.vx, -500, 500) * .4); v += x > w.W / 2 ? 150 + x * .1 : x * .35; let d = 300; for (const m of w.men) if (m.team === side) d = Math.min(d, Math.hypot(m.x - b.x, (m.y - b.y) * .5)); v -= x < w.W / 2 ? d * .35 : 0; } return v; },
  };

  // sets up one round of a sport: o = { twist, seed, round, … }
  function round(id, twist, seed, more) {
    const sp = S[id], o = Object.assign({}, TW[twist || 'none'].set, more), w = P.world({ seed: seed || 1, W: sp.W || 760 });
    if (o.g) w.g *= o.g; if (o.mu) w.mu = o.mu; if (o.bounce) w.bounce = o.bounce; if (o.hill) w.hill = o.hill; if (o.kick) w.kick = o.kick; if (o.wind) w.wind = 190 * (rnd(w) < .5 ? -1 : 1); w.o = o; w.id = id; w.twist = twist || 'none'; w.speed = o.speed || 1;
    sp.make(w, o); if (o.bounce) for (const b of w.balls) b.e = Math.min(b.e, .76); for (const b of w.balls) P.turn(b); return w;
  }
  const api = { S, TW, GY, W, RY, round, mine, won, near, teams, balls, toss, goalSeek, lands, over };
  if (typeof module !== 'undefined') { module.exports = api; try { require('./sports2.js'); } catch (e) { if (!/Cannot find module '.\/sports2/.test(e.message)) throw e; } } else root.SPORTS = api;
})(typeof window !== 'undefined' ? window : globalThis);
