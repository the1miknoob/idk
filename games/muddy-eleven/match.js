'use strict';
// The match itself: 22 players who look, decide, run, pass, tackle and shoot, ten times a second. No picture in here: it runs in the page and in Node.
// It only uses + - * / and square roots (no sin, exp or pow), so the same match comes out the same on every phone. Duels by link need that.
(function (root) {
  const N = typeof module !== 'undefined' && module.exports ? require('./names.js') : root.NAMES;
  const W = 105, H = 68, CY = 34, DT = .1, G = 13, POST = 3.9, BAR = 2.5;   // meters and seconds
  const MIN = 3;   // ✏️ EDIT: this many seconds of play are one minute on the clock (the picture shows them a little faster)
  const PAC = 0, TEC = 1, PAS = 2, SHO = 3, DEF = 4, POW = 5, STA = 6, NER = 7, KEE = 8;   // the order of the abilities
  // what counts for each position
  const WEIGHT = { GK: [.05, 0, .06, 0, 0, .05, 0, .12, .72], CB: [.12, .06, .1, 0, .42, .22, 0, .08, 0], FB: [.22, .12, .16, 0, .3, .06, .14, 0, 0], CM: [0, .2, .32, .08, .14, 0, .16, .1, 0], WG: [.3, .28, .18, .14, 0, 0, .1, 0, 0], ST: [.2, .16, 0, .38, 0, .16, 0, .1, 0] };
  const rating = (a, role) => { const w = WEIGHT[role]; let s = 0; for (let i = 0; i < 9; i++) s += w[i] * a[i]; return s; };
  // points somebody loses in a position that isn't theirs
  const NEAR = { 'CB FB': 3, 'CB CM': 5, 'FB WG': 3, 'CM WG': 3, 'CM ST': 5, 'ST WG': 2, 'CB ST': 9, 'FB CM': 4, 'CB WG': 8, 'FB ST': 8 };
  const lost = (pos, role) => pos === role ? 0 : pos === 'GK' || role === 'GK' ? 25 : NEAR[pos + ' ' + role] || NEAR[role + ' ' + pos] || 6;
  // ✏️ EDIT: formations: ten places on the board, "how far up, how far right" in percent (the keeper stands by itself)
  const FORMS = { '4-4-2': '20,14 17,38 17,62 20,86 46,12 42,38 42,62 46,88 76,38 76,62', '4-3-3': '20,14 17,38 17,62 20,86 40,50 46,29 46,71 70,14 78,50 70,86', '4-2-3-1': '20,14 17,38 17,62 20,86 36,38 36,62 62,14 58,50 62,86 80,50', '4-5-1': '19,14 16,38 16,62 19,86 48,12 42,32 38,50 42,68 48,88 78,50', '3-5-2': '18,26 16,50 18,74 44,8 42,34 36,50 42,66 44,92 76,38 76,62', '3-4-3': '18,26 16,50 18,74 44,12 40,38 40,62 44,88 70,16 78,50 70,84', '5-3-2': '24,10 17,30 15,50 17,70 24,90 42,28 40,50 42,72 74,38 74,62', '5-4-1': '23,10 16,30 14,50 16,70 23,90 46,14 40,38 40,62 46,86 74,50' };
  const form = name => [{ x: 4, y: 50, job: 0 }, ...(FORMS[name] || FORMS['4-4-2']).split(' ').map(s => ({ x: +s.split(',')[0], y: +s.split(',')[1], job: 0 }))];
  const roleAt = (x, y) => { const v = Math.abs(y - 50); return x < 9 ? 'GK' : x < 34 ? v > 27 ? 'FB' : 'CB' : x < 67 ? v > 30 ? 'WG' : 'CM' : v > 24 ? 'WG' : 'ST'; };
  // ✏️ EDIT: ready-made plans, 0 to 100: how high the team stands, how hard it hunts the ball, how wide it plays, how long the passes are, how much it attacks
  const PLANS = { even: { name: 'Balanced', high: 50, hard: 50, wide: 50, long: 40, mind: 50 }, hunt: { name: 'Hunt the ball', high: 72, hard: 88, wide: 50, long: 35, mind: 56 }, wait: { name: 'Wait and strike', high: 28, hard: 38, wide: 48, long: 58, mind: 52 }, wings: { name: 'Over the wings', high: 50, hard: 50, wide: 88, long: 44, mind: 55 }, short: { name: 'Short and safe', high: 62, hard: 52, wide: 60, long: 5, mind: 44 }, wall: { name: 'Brick wall', high: 10, hard: 46, wide: 34, long: 48, mind: 20 }, storm: { name: 'All forward', high: 74, hard: 66, wide: 60, long: 44, mind: 92 } };
  // the best eleven for a formation: the strongest pairs of player and place first
  function pick(squad, places, tired = .12) {
    const pairs = [], xi = Array(11).fill(-1), used = new Set();
    squad.forEach((p, i) => { if (!p.out) places.forEach((s, k) => { const r = roleAt(s.x, s.y); pairs.push([rating(p.a, r) - lost(p.pos, r) - (100 - p.fit) * tired + ((p.mood === undefined ? 60 : p.mood) - 50) * .03, i, k]); }); });
    pairs.sort((a, b) => b[0] - a[0] || a[1] - b[1] || a[2] - b[2]);
    for (const [, i, k] of pairs) if (xi[k] < 0 && !used.has(i)) { xi[k] = i; used.add(i); }
    const rest = squad.map((p, i) => i).filter(i => !used.has(i) && !squad[i].out).sort((a, b) => rating(squad[b].a, squad[b].pos) - rating(squad[a].a, squad[a].pos) || a - b), gk = rest.find(i => squad[i].pos === 'GK');
    const bench = [...(gk === undefined ? [] : [gk]), ...rest.filter(i => i !== gk && squad[i].pos !== 'GK')].slice(0, 7);
    return { xi, bench };
  }
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const WAYS = [[1, 0], [.87, .5], [.87, -.5], [.5, .87], [.5, -.87], [0, 1], [0, -1], [-.7, .7], [-.7, -.7]];
  // how good a chance is from here: dx to the goal line, v sideways from the middle
  const chance = (dx, v) => { const d = Math.sqrt(dx * dx + v * v) + .01, q = Math.max(0, 1 - d / 34), c = dx / d; return .92 * q * q * (.35 + .65 * q) * c * (.35 + .65 * c); };
  // how often such a shot goes in, for the numbers people read
  const goalChance = (dx, v) => { const d = Math.sqrt(dx * dx + v * v) + .01, q = Math.max(0, 1 - d / 34), c = dx / d; return 1.95 * q * q * (.1 + .9 * q) * c * (.35 + .65 * c); };
  const worth = (u, v) => .012 + .046 * (u / W) * (u / W) + (u > 60 ? .55 * chance(Math.max(.5, W - u), v) : 0) + (u > 82 && v > 16 ? .016 : 0);

  // o: { seed, home, away, weather, grass 0..1, big 0..1 (how important), neutral, cup, rec (keep every step for the picture), auto: [bool, bool] (somebody else changes players) }
  // a team: { name, players: [{ n, pos, a: [9], fit, mood, char, out }], xi: [11 numbers], bench, form: [11 { x, y, job }], tac }
  function create(o) {
    const R = N.rng(N.hash(o.seed, 'match')), gauss = () => (R() + R() + R() - 1.5) * 2;
    const wx = o.weather || 'sun', grass = o.grass === undefined ? .7 : o.grass, big = o.big || 0;
    const slip = (wx === 'rain' ? 1.16 : wx === 'snow' ? 1.12 : 1) * (1.22 - .22 * grass), drag = (wx === 'rain' ? .82 : wx === 'snow' ? 1.35 : 1) * (1.25 - .25 * grass), hot = wx === 'hot' ? 1.22 : wx === 'snow' ? 1.08 : 1, wind = wx === 'wind' ? (R() < .5 ? -1 : 1) * (1.6 + R() * 1.6) : 0;
    const all = [], b = { x: W / 2, y: CY, z: 0, vx: 0, vy: 0, vz: 0, own: -1, k: 0 };
    const PN = 42, qx = new Float64Array(PN + 1), qy = new Float64Array(PN + 1), qz = new Float64Array(PN + 1), wxs = new Float64Array(PN + 1), wys = new Float64Array(PN + 1), wzs = new Float64Array(PN + 1);
    const m = { o, all, b, t: 0, n: 0, half: 0, th: 0, min: 0, over: false, wait: false, dead: null, shot: null, pass: null, last: 0, ev: [], frames: o.rec ? [] : null, added: 0, kicks: 0, wind };
    const stat = () => ({ shots: 0, on: 0, xg: 0, poss: 0, pass: 0, ok: 0, corner: 0, foul: 0, yellow: 0, red: 0, high: 0, tack: 0, side: [0, 0, 0], long: 0, off: 0, save: 0 });
    const teams = m.teams = [o.home, o.away].map((d, t) => ({ t, d, name: d.name, tac: { ...PLANS.even, ...d.tac }, form: d.form.map(s => ({ ...s })), bench: d.bench.slice(), P: [], flow: t ? 0 : 1, off: 60, goals: 0, subs: 0, st: stat(), ch: -1, ct: 9, cx: 0, cy: 0, start: { t: 0, u: 50, how: 'kick' }, press: [-1, -1], shout: null, cheer: 0, lift: 0, auto: !o.auto || o.auto[t], soft: !!(o.soft && o.soft[t]), used: new Set(d.xi) }));
    const say = (type, t, p, more) => { const e = { n: m.n, f: m.frames ? m.frames.length : m.n, min: clock(), type, t, p: p ? p.id : -1, k: p ? p.i : -1, x: b.x, y: b.y, ...more }; m.ev.push(e); return e; };
    const clock = () => Math.min(45, Math.floor(m.th / MIN) + 1) + (m.half ? 45 : 0);
    let mean = 0;
    function put(T, slot, id, old) {
      const d = T.d.players[id], s = T.form[slot];
      const p = { i: T.t * 11 + slot, t: T.t, slot, id, n: d.n, a: d.a, pos: d.pos, char: d.char || 0, mood: d.mood === undefined ? 60 : d.mood, pal: d.pal === undefined ? -1 : d.pal, role: roleAt(s.x, s.y), job: s.job || 0, on: true, x: 0, y: 0, vx: 0, vy: 0, hx: 0, hy: 0, ox: 0, oy: 0, max: 7, e: d.fit === undefined ? 95 : d.fit, f: new Float64Array(9), cool: 0, stun: 0, touch: 0, think: 0, run: 0, rx: 0, ry: 0, mk: -1, gx: 1, gy: 0, dx: 0, dy: 0, yel: 0, hurt: 0, from: clock(), g: 0, as: 0, ps: 0, po: 0, tk: 0, sv: 0, sh: 0, bad: 0, dist: 0 };
      if (old) { p.x = W / 2; p.y = T.t ? 0 : H; all[p.i] = p; T.P[slot] = p; tune(p); } else { all.push(p); T.P.push(p); }
      return p;
    }
    // how good somebody is right now, in this match: 0.5 is normal for these two teams
    function tune(p) {
      const T = teams[p.t], tired = p.e > 66 ? 0 : (66 - p.e) * .34, late = m.half && m.th > 30 * MIN && Math.abs(teams[0].goals - teams[1].goals) < 2 ? 1 : .35;
      const nerve = (p.a[NER] - mean) * .05 * (late + big) - (p.t && !o.neutral ? .8 : 0);
      const add = (p.t || o.neutral ? 0 : 2.6) + (p.mood - 60) * .05 - tired - lost(p.pos, p.role) + nerve + (p.fresh && m.t - p.fresh < 25 * MIN ? 4 : 0) + T.lift - (p.hurt ? 18 : 0);
      for (let i = 0; i < 9; i++) p.f[i] = clamp(.5 + ((p.a[i] + add - mean) * 1.08 + (mean - 55) * .16) / 100, .06, 1.1);
      p.f[DEF] = Math.max(.05, p.f[DEF] + ((.5 - T.k.mind) + (.5 - T.k.high) * .6) * TUNE.care);   // careful teams help each other, bold ones leave gaps
      p.max = (5.6 + p.f[PAC] * 3.5) * (1 - T.k.hard * TUNE.shy) * (.85 + .15 * Math.min(1, p.e / 55)) * (wx === 'snow' ? .95 : 1);
    }
    teams.forEach(keys); for (const T of teams) T.d.xi.forEach((id, slot) => put(T, slot, id));
    mean = all.reduce((s, p) => s + rating(p.a, p.role), 0) / 22; all.forEach(tune);
    function keys(T) { const c = T.tac, s = T.shout, a = { high: c.high / 100, hard: c.hard / 100, wide: c.wide / 100, long: c.long / 100, mind: c.mind / 100 }; if (s) { if (s.k === 'up') { a.high = Math.min(1, a.high + .22); a.mind = Math.min(1, a.mind + .22); } if (s.k === 'back') { a.high = Math.max(0, a.high - .25); a.mind = Math.max(0, a.mind - .25); } if (s.k === 'press') a.hard = Math.min(1, a.hard + .35); if (s.k === 'calm') { a.long = Math.max(0, a.long - .25); a.hard = Math.max(0, a.hard - .15); } } T.k = a; }

    // ---- the ball ----
    function path() {   // where the ball will be in the next 4 seconds if nobody touches it
      let { x, y, z, vx, vy, vz } = b;
      for (let i = 0; i <= PN; i++) {
        qx[i] = x; qy[i] = y; qz[i] = z; wxs[i] = vx; wys[i] = vy; wzs[i] = vz;
        if (z > 0 || vz > 0) { vz -= G * DT; z += vz * DT; vx += (m.shot ? 0 : wind * .3) * DT * (z > 2 ? 1 : 0); if (z <= 0) { z = 0; if (vz < -2.4) { vz *= -.42; vx *= .7; vy *= .7; } else vz = 0; } }
        else { const s = Math.sqrt(vx * vx + vy * vy); if (s > 0) { const k = Math.max(0, (s - (1.2 + s * .32) * drag * DT) / s); vx *= k; vy *= k; } }
        x += vx * DT; y += vy * DT;
      }
      b.k = 0;
    }
    const kick = (vx, vy, vz, p) => { b.vx = vx; b.vy = vy; b.vz = vz; b.own = -1; if (vz > 0 && b.z < .2) b.z = .2; if (p) p.touch = .45; m.kicks++; path(); chase(); };
    const U = (t, x) => t ? W - x : x, V = (t, y) => t ? H - y : y;
    let nearWho = -1;
    const near = (t, x, y) => { let best = 1e9, who = -1; for (let i = t * 11, e = i + 11; i < e; i++) { const p = all[i]; if (!p.on) continue; const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y); if (d < best) { best = d; who = i; } } nearWho = who; return Math.sqrt(best); };
    function chase() {   // who gets to the free ball first, in each team
      for (const T of teams) {
        T.ch = -1; T.ct = 99; let far = 1e9, lone = -1;
        for (const p of T.P) {
          if (!p.on || p.stun > .3 || p.touch > .3) continue;
          const mine = m.pass && m.pass.to === p.i ? .18 : 0;
          for (let i = b.k + 1; i <= PN; i++) {
            if (qz[i] > 2.2 || (i - b.k) * DT >= T.ct) { if (qz[i] > 2.2) continue; break; }
            const dx = qx[i] - p.x, dy = qy[i] - p.y, r = 1 + p.max * .9 * Math.max(0, (i - b.k) * DT - .14 + mine);
            if (dx * dx + dy * dy <= r * r) { if (!p.slot && (U(p.t, qx[i]) > 15 + T.k.high * 7 || Math.abs(qy[i] - CY) > 19)) break; T.ct = (i - b.k) * DT - mine; T.ch = p.i; T.cx = qx[i]; T.cy = qy[i]; break; }
          }
          const ex = qx[PN] - p.x, ey = qy[PN] - p.y, d = ex * ex + ey * ey; if (p.slot && d < far) { far = d; lone = p.i; }
        }
        if (T.ch < 0) { T.ch = lone; T.ct = 5; T.cx = clamp(qx[PN], 0, W); T.cy = clamp(qy[PN], 0, H); }
      }
    }
    function own(p, how) {
      const T = teams[p.t], u = U(p.t, p.x);
      if (m.pass) { if (m.pass.t === p.t) { if (m.pass.k !== p.i) { teams[p.t].st.ok++; all[m.pass.k].po++; } } else all[m.pass.k].bad++; }
      if (m.last !== p.t || how === 'dead') { T.start = { t: m.t, u, how: how || 'win', from: m.lostBy === undefined ? -1 : m.lostBy }; T.chain = 0; if (m.last !== p.t && how !== 'dead' && u > 60) T.st.high++; }
      p.prev = m.pass && m.pass.t === p.t ? m.pass.k : -1; p.way = m.pass && m.pass.t === p.t ? m.pass.kind : 'solo';
      m.last = p.t; m.pass = null; m.shot = null; b.own = p.i; b.z = 0; b.vx = b.vy = b.vz = 0; T.chain = (T.chain || 0) + 1; p.run = 0;
      p.think = p.slot ? TUNE.think + (1 - p.f[TEC]) * .36 + R() * .2 : .7 + R() * .5; p.dx = p.vx * .5; p.dy = p.vy * .5;
    }

    // ---- what to do with the ball ----
    const safeLane = (x0, y0, x1, y1, t, lob, q) => {   // 0..1: does a pass get through?
      const dx = x1 - x0, dy = y1 - y0, d = Math.sqrt(dx * dx + dy * dy) + .01, ux = dx / d, uy = dy / d, v = (6.5 + d * .66) * .82; let s = 1;
      if (lob) {   // a high ball: who is there first?
        const fly = .8 + d * .03, me = Math.max(fly, Math.sqrt((q.x - x1) * (q.x - x1) + (q.y - y1) * (q.y - y1)) / (q.max * .9)); let he = 99, pw = .5;
        for (let i = (1 - t) * 11, e = i + 11; i < e; i++) { const o = all[i]; if (!o.on) continue; const a = Math.sqrt((o.x - x1) * (o.x - x1) + (o.y - y1) * (o.y - y1)) / (o.max * .95) + (o.slot ? .1 : -.25); if (a < he) { he = a; pw = o.f[POW]; } }
        return clamp((he > me ? TUNE.lob + (he - me) * .75 : TUNE.lob * .6 + (he - me) * .3) + (q.f[POW] - pw) * .3, .05, .93);
      }
      for (let i = (1 - t) * 11, e = i + 11; i < e; i++) {
        const o = all[i]; if (!o.on) continue; const ox = o.x - x0, oy = o.y - y0, a = clamp(ox * ux + oy * uy, 0, d); if (a < .8) continue;
        const hx = ox - ux * a, hy = oy - uy * a, h = Math.sqrt(hx * hx + hy * hy), g = h - .95 - Math.max(0, a / v - TUNE.j2) * o.max * TUNE.j1;
        if (g < 1.4) s *= clamp(.93 + (g - 1.4) * .27, .16, 1);
      }
      return s;
    };
    // how many of them stand between here and the goal: a full box makes shooting hard
    const wall = (t, x, y) => { const gx = t ? 0 : W, dx = gx - x, dy = CY - y, d = Math.sqrt(dx * dx + dy * dy) + .1; let n = 0; for (let i = (1 - t) * 11 + 1, e = i + 10; i < e; i++) { const o = all[i]; if (!o.on) continue; const ox = o.x - x, oy = o.y - y, a = (ox * dx + oy * dy) / d; if (a < .5 || a > 15) continue; const h = (ox * dy - oy * dx) / d; if (h < 4.5 && h > -4.5) n++; } return n; };
    function decide(p, set) {
      const T = teams[p.t], t = p.t, foe = teams[1 - t], u = U(t, p.x), v = Math.abs(p.y - CY), press = near(1 - t, p.x, p.y), k = T.k, nz = .09 + (1.05 - (p.f[NER] + p.f[PAS]) / 2) * .28;
      const bad = TUNE.bad * worth(W - u, v); let best = -9, act = null, tx = 0, ty = 0, to = null, lob = false; const mood = () => 1 + gauss() * nz;
      if (p.slot && !set && u > 66) {   // shoot?
        let x = chance(W - u, v) * (press < 1.8 ? .72 : press < 3 ? .88 : 1) * 1.25 / (1 + wall(t, p.x, p.y) * TUNE.wall), s = (x * (TUNE.shot + k.mind * .16) + (T.shout && T.shout.k === 'shoot' ? .035 : 0)) * mood();
        if (W - u < 9 && v < 8) s += .1; if (s > best && x > TUNE.minx) { best = s; act = 'shot'; }
      }
      for (const q of T.P) {   // pass?
        if (q === p || !q.on || q.stun > .2) continue; const uq = U(t, q.x);
        if (!q.slot && (press > 4 || u > 45)) continue;
        const d0 = Math.sqrt((q.x - p.x) * (q.x - p.x) + (q.y - p.y) * (q.y - p.y)); if (d0 < 3.5 || d0 > (set === 'throw' ? 24 : 52)) continue;
        if (set !== 'throw' && uq > T.off + .2 && uq > u && R() < .93) continue;
        const tf = .35 + d0 * .035, wide = u > 76 && v > 13 && uq > 88 && Math.abs(q.y - CY) < 11;
        let lx, ly; if (q.run > 0) { lx = q.x + (q.rx - q.x) * Math.min(1, tf * .8); ly = q.y + (q.ry - q.y) * Math.min(1, tf * .8); } else { lx = q.x + q.vx * tf * .6; ly = q.y + q.vy * tf * .6; }
        lx = clamp(lx, 1.5, W - 1.5); ly = clamp(ly, 1.5, H - 1.5);
        const d = Math.sqrt((lx - p.x) * (lx - p.x) + (ly - p.y) * (ly - p.y)), ul = U(t, lx), free = near(1 - t, lx, ly);
        for (let l = wide || d > 34 ? 1 : 0; l < (d > 15 || wide ? 2 : 1); l++) {
          let s = safeLane(p.x, p.y, lx, ly, t, l, q) * (1 - Math.max(0, d - 12) * .009 * (1.4 - p.f[PAS])); if (free < 2.2) s *= .72 + free * .1;
          let val = worth(ul, Math.abs(ly - CY)) * (l && wide ? TUNE.cross + k.wide * .7 + (q.f[POW] - .5) * .5 : 1) * (1 + Math.min(free, 8) * .02);
          val *= 1 + (TUNE.prog + (k.mind - .5) * 1.1) * clamp((ul - u) / 34, -.6, .8) + clamp((k.long - .42) * (d - 17) / 26, -.3, .3) + (Math.abs(ly - CY) > 19 ? (k.wide - .5) * .4 : 0) + (q.job === 3 ? .25 : 0) + (q.id === p.pal ? .1 : 0);
          if (p.prev === q.i) val *= .9; if (set === 'throw') s = .5 + s * .5;
          const s2 = (s * val - (1 - s) * bad * (1.15 - k.mind * .4)) * (s * val > 0 ? mood() : 1); if (s2 > best) { best = s2; act = 'pass'; to = q; tx = lx; ty = ly; lob = !!l; }
        }
      }
      if (p.slot && !set) for (const w of WAYS) {   // run with it?
        const sx = t ? -1 : 1, ex = p.x + w[0] * sx * 6, ey = p.y + w[1] * sx * 6; if (ex < 1 || ex > W - 1 || ey < 1 || ey > H - 1) continue;
        const c = Math.min(near(1 - t, p.x + (ex - p.x) * .5, p.y + (ey - p.y) * .5) + .4, near(1 - t, ex, ey)); let s = clamp((c - .8) / 4.6, .03, 1); s += (1 - s) * p.f[TEC] * TUNE.drib;
        const s2 = (s * worth(U(t, ex), Math.abs(ey - CY)) * (1 + (TUNE.prog * .3 + (k.mind - .5) * .25) * w[0] - (k.long - .4) * .1) - (1 - s) * bad) * mood(); if (s2 > best) { best = s2; act = 'run'; tx = w[0] * sx; ty = w[1] * sx; }
      }
      if (u < 30 && press < 2.4 && best < .004 && act !== 'shot' && !set) { const s = t ? -1 : 1; act = 'clear'; tx = p.x + s * (30 + R() * 14); ty = clamp(p.y + (p.y > CY ? 1 : -1) * (4 + R() * 14), 3, H - 3); }
      if (act === 'shot') return shoot(p); if (act === 'run') { p.dx = tx * p.max * .86; p.dy = ty * p.max * .86; p.think = .3 + R() * .25; return; }
      if (!act) { p.dx = 0; p.dy = 0; p.think = .25; if (!set) return; to = T.P[p.slot > 5 ? p.slot - 1 : p.slot + 1]; tx = to.x; ty = to.y; }
      if (act === 'clear') { send(p, null, tx, ty, true, 'clear'); return; }
      const uo = U(t, to.x), far = Math.sqrt((tx - p.x) * (tx - p.x) + (ty - p.y) * (ty - p.y));
      if (set !== 'throw' && uo > T.off + .2 && uo > u && uo > W / 2) m.flag = to.i;
      const behind = to.run > 0 && U(t, tx) > T.off - 1, kind = u > 76 && v > 13 && lob ? 'cross' : behind ? 'through' : far > 30 ? 'long' : 'pass'; if (kind === 'long') T.st.long++;
      if (U(t, tx) > 70) T.st.side[V(t, ty) < 23 ? 0 : V(t, ty) > 45 ? 2 : 1]++;
      send(p, to, tx, ty, lob, kind);
    }
    function send(p, to, x, y, lob, kind) {
      const T = teams[p.t], dx = x - p.x, dy = y - p.y, d = Math.sqrt(dx * dx + dy * dy) + .01, press = near(1 - p.t, p.x, p.y);
      const err = gauss() * (.03 + (1.02 - p.f[PAS]) * .075 + (press < 2 ? .022 : 0) + d * .0005) * slip * TUNE.err, pw = 1 + gauss() * .045 * slip, ux = (dx - dy * err) / d, uy = (dy + dx * err) / d;
      m.shot = null; m.pass = { t: p.t, k: p.i, to: to ? to.i : -1, kind, n: m.n }; m.lostBy = p.i; T.st.pass++; p.ps++; p.gx = ux; p.gy = uy;
      if (lob) { const T2 = .75 + d * .03, s = d / T2 * pw; kick(ux * s, uy * s, G * T2 / 2, p); } else { const s = Math.min(28, 6.5 + d * .66) * pw * (.6 + .4 * drag); kick(ux * s, uy * s, 0, p); }
    }
    function shoot(p, kind) {
      const t = p.t, T = teams[t], gx = t ? 0 : W, K = teams[1 - t].P[0], dx = gx - p.x, u = U(t, p.x), v = Math.abs(p.y - CY), d = Math.sqrt(dx * dx + v * v) + .01, press = near(1 - t, p.x, p.y), who = nearWho, head = kind === 'head', pen = kind === 'pen';
      const far = R() < .68 ? (K.y > CY ? -1 : 1) : (K.y > CY ? 1 : -1), many = pen ? 0 : wall(t, p.x, p.y), spread = pen ? .75 : (.6 + d * .075) * (1 + many * TUNE.wall) * (1.32 - p.f[SHO] * .64) * (press < 2 ? 1.25 : 1) * (head ? 1.1 : 1) * (.6 + .4 * slip);
      const yt = CY + far * 2.5 + gauss() * spread, zt = Math.abs(gauss()) * (.75 + d * .034) * (pen ? .7 : 1), sp = head ? 17 : 23 + p.f[SHO] * 8, tm = d / sp;
      const xg = pen ? .77 : clamp(goalChance(Math.max(1, W - u), v) * (press < 1.8 ? .72 : press < 3 ? .88 : 1.05) * (head ? .9 : 1) * (kind === 'free' ? 1.3 : 1) * 1.25 / (1 + many * TUNE.wall), .01, .85);
      const how = kind && kind !== 'head' ? kind : T.start.how === 'corner' && m.t - T.start.t < 5 ? 'corner' : head || p.way === 'cross' ? 'cross' : p.way === 'through' ? 'through' : T.start.how === 'save' ? 'rebound' : m.t - T.start.t < 6.5 && T.start.how === 'win' && T.start.u > 55 ? 'steal' : m.t - T.start.t < 9 && T.start.how === 'win' && T.start.u < 45 ? 'counter' : d > 22 ? 'far' : p.way === 'solo' ? 'solo' : 'pass';
      const df = all[who], e = say('shot', t, p, { xg, d, how, head, q: p.prev >= 0 ? all[p.prev].id : -1, qk: p.prev, foe: df ? df.id : -1, foeE: df ? df.e : 99, gap: press, many, lost: how === 'steal' ? T.start.from : -1, line: teams[1 - t].k.high, last: T.chain });
      T.st.shots++; T.st.xg += xg; p.sh++; m.pass = null; p.gx = dx / d; p.gy = (yt - p.y) / d;
      m.shot = { t, k: p.i, yt, zt, on: Math.abs(yt - CY) < POST && zt < BAR, ky: K.y, e, d, pen, tm, head }; m.last = t;
      kick(dx / tm, (yt - p.y) / tm, (zt + G * tm * tm / 2) / tm, p);
    }
    function atGoal() {   // the shot arrives at the line: in, saved or wide?
      const s = m.shot, t = s.t, T = teams[t], K = teams[1 - t].P[0], kf = K.f[KEE], e = s.e; b.x = t ? 0 : W; b.y = s.yt; b.z = Math.max(0, s.zt); m.shot = null; e.f2 = m.frames ? m.frames.length : m.n;
      if (!s.on) { e.res = Math.abs(Math.abs(s.yt - CY) - POST) < .22 && s.zt < BAR ? 'post' : 'wide'; if (e.res === 'post') { b.vx = (t ? 1 : -1) * 9; b.vy = gauss() * 5; b.vz = 1; b.x += t ? .6 : -.6; m.last = t; T.start.how = 'save'; kick(b.vx, b.vy, b.vz); return; } return dead('goal', 1 - t, U(1 - t, 0) ? W - 5.5 : 5.5, CY + (s.yt > CY ? 5 : -5), 1.1); }
      T.st.on++; const gap = Math.abs(s.yt - s.ky), reach = .9 + Math.max(0, s.tm - .24 + (kf - .5) * .14) * (4.4 + kf * 3), ok = s.pen ? .2 + (kf - .5) * .4 - (all[s.k].f[NER] - .5) * .3 : clamp(TUNE.save + (reach - gap) * .28 + (kf - .5) * .62 - Math.max(0, s.zt - 1.5) * .14 - (wx === 'rain' ? .025 : 0), .06, .95);
      if (R() < ok) {
        e.res = 'save'; K.sv++; teams[1 - t].st.save++; K.y = clamp(s.yt, CY - 3.4, CY + 3.4); K.x = t ? .7 : W - .7; m.last = 1 - t;
        if (R() < .5 + (kf - .5) * .5 - (wx === 'rain' ? .12 : 0)) { b.x = K.x; b.y = K.y; m.lostBy = s.k; own(K, 'keeper'); K.think = 1 + R() * .5; }
        else if (R() < .55) { T.st.corner++; dead('corner', t, t ? .3 : W - .3, s.yt > CY ? H - .3 : .3, 1.7); }
        else { K.stun = .8; b.x = t ? 2 : W - 2; T.start = { t: m.t, u: 95, how: 'save', from: -1 }; m.last = t; kick((t ? 1 : -1) * (5 + R() * 6), gauss() * 6, 1.5); }
        return;
      }
      goal(t, all[s.k], e);
    }
    function goal(t, p, e) {
      const T = teams[t]; T.goals++; e.res = 'goal'; e.goal = T.goals; e.score = [teams[0].goals, teams[1].goals]; p.g++;
      if (e.qk >= 0 && all[e.qk].id === e.q && e.how !== 'pen') { all[e.qk].as++; e.assist = e.q; } else e.assist = -1;
      m.joy = t; teams[t].cheer = 3; dead('kick', 1 - t, W / 2, CY, 3.6);
    }

    // ---- when the ball rests ----
    function dead(kind, t, x, y, wait) {
      const T = teams[t]; b.x = x; b.y = y; b.z = 0; b.vx = b.vy = b.vz = 0; b.own = -1; m.pass = null; m.shot = null; m.flag = -1; let by = 0;
      if (kind !== 'goal') { let bd = 1e9; for (const p of T.P) { if (!p.on || !p.slot) continue; let d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y); if (kind === 'corner' || kind === 'free') d = (kind === 'corner' && p.role === 'CB' ? 900 : 0) + d * .15 - p.f[PAS] * 300; if (kind === 'pen') d = -p.f[SHO] - p.f[NER] * .6; if (kind === 'kick') d = p.role === 'ST' ? 0 : p.role === 'CM' ? 5 : 50; if (d < bd) { bd = d; by = p.slot; } } }
      m.dead = { kind, t, x, y, left: wait, by: t * 11 + by }; m.lostBy = undefined;
    }
    function restart() {
      const d = m.dead, p = all[d.by], T = teams[d.t]; m.dead = null; m.joy = -1; p.x = d.x; p.y = d.y; m.last = d.t; own(p, 'dead'); T.start.how = d.kind; teams[d.t].off = 0; line(teams[d.t]);
      if (d.kind === 'pen') return shoot(p, 'pen');
      if (d.kind === 'corner' || (d.kind === 'free' && U(d.t, d.x) > 72 && Math.abs(d.y - CY) > 14)) { let to = null, bs = -9; for (const q of T.P) if (q !== p && q.on && U(d.t, q.x) > 86 && Math.abs(q.y - CY) < 13) { const s = q.f[POW] + R() * .8; if (s > bs) { bs = s; to = q; } } if (to) { send(p, to, clamp(to.x, 2, W - 2) + gauss() * 1.2, to.y + gauss() * 1.5, true, 'cross'); return; } }
      if (d.kind === 'free' && U(d.t, d.x) > 80 && Math.abs(d.y - CY) < 15 && R() < .75) return shoot(p, 'free');
      decide(p, d.kind);
    }

    // ---- tackles and fouls ----
    function tackle(p, q) {
      const T = teams[p.t], hard = T.k.hard, wild = p.char === 3 ? .08 : 0; p.cool = .85; T.st.tack++;
      if (R() < TUNE.tackle + (p.f[DEF] - q.f[TEC]) * .7 + (p.f[POW] - q.f[POW]) * .22 + (q.think > 0 ? .06 : 0)) {
        p.tk++; q.stun = .45; q.touch = .5; m.lostBy = q.i; m.last = q.t; if (R() < .68) own(p, 'win'); else { m.pass = null; kick(gauss() * 5 + p.vx * .4, gauss() * 5 + p.vy * .4, 0); } return;
      }
      p.stun = .6 + R() * .3; const up = U(p.t, q.x), box = up < 16.5 && Math.abs(q.y - CY) < 20;
      if (R() < (.13 + hard * .15 + wild) * (box ? .42 : 1)) {
        T.st.foul++; const c = R(), e = say('foul', p.t, p, { q: q.id });
        if (c < .004 || (c < .15 + hard * .13 + wild * 2 && ++p.yel === 2)) { p.on = false; p.x = -20; p.y = -20; p.yel = 2; T.st.red++; e.card = 'red'; T.short = true; if (!p.slot) keeperGone(T); } else if (p.yel && c < .15 + hard * .13 + wild * 2) { e.card = 'yellow'; T.st.yellow++; }
        hurt(q, .022); if (box) { e.pen = true; dead('pen', q.t, q.t ? 11 : W - 11, CY, 2.6); } else dead('free', q.t, q.x, q.y, 1.2);
      } else hurt(q, .004);
    }
    const keeperGone = T => { const id = T.bench.find(i => T.d.players[i].pos === 'GK'), out = T.P.filter(p => p.on && p.slot).sort((a, b) => a.f[SHO] - b.f[SHO])[0]; if (id !== undefined && out) { out.on = false; out.x = -20; T.bench = T.bench.filter(i => i !== id); T.used.add(id); T.gone = (T.gone || []).concat(T.P[0]); const p = put(T, 0, id, true); p.x = U(T.t, 1); p.y = CY; } };
    function hurt(p, risk) { if (p.hurt || R() > risk * (1.5 - p.e / 130) * TUNE.hurt) return; p.hurt = 1 + Math.floor(R() * R() * 7); say('hurt', p.t, p, { w: p.hurt }); tune(p); p.wait = m.t + (teams[p.t].auto ? 2.5 : 9); }

    // ---- everybody finds their place ----
    function line(T) { let a = 0, c = 0; for (const p of teams[1 - T.t].P) if (p.on) { const u = U(T.t, p.x); if (u > a) { c = a; a = u; } else if (u > c) c = u; } T.off = Math.max(W / 2, c, U(T.t, b.x)); }
    function shape(T) {
      const t = T.t, foe = teams[1 - t], k = T.k, bu = U(t, b.x), bv = V(t, b.y), has = m.last === t, D = m.dead;
      T.flow = clamp(T.flow + (has ? DT / TUNE.hold : -DT / (.6 + k.mind * TUNE.open + k.high * .7)), 0, 1); const at = T.flow, df = 1 - at; line(T);
      const low = clamp(bu - 17 + k.high * 8, 7 + k.high * 6, 21 + k.high * 27), top = clamp(bu - 26 + k.high * 9, 20, 42 + k.high * 19), base = low * df + top * at, len = (30 + k.mind * 7) * df + (43 + k.mind * 13) * at, wd = (.62 + k.wide * .08) * df + (.72 + k.wide * .36) * at, sh = .4 * df + .15 * at;
      const wing = at > .6 && bu > 76 && Math.abs(bv - CY) > 13;
      for (const p of T.P) {
        if (!p.on) continue; const s = T.form[p.slot]; let u, v;
        if (!p.slot) { const dx = bu + 1, dy = bv - CY, d = Math.sqrt(dx * dx + dy * dy) + .01, out = bu > 45 ? 5 + k.high * 11 : clamp(1.1 + (d - 12) * .16, .9, 5); u = out * dx / d; v = CY + dy / d * Math.min(out, 6); }
        else {
          u = base + (s.x - 18) / 60 * len + (p.job === 1 ? -8 * at : p.job === 2 ? 8 * at - 1.5 * df : 0); v = CY + (s.y - 50) / 100 * H * wd + (bv - CY) * sh;
          if (p.role === 'FB' && at > .5 && p.job !== 1 && bu > 45) { const same = (bv - CY) * (v - CY) > 0; u += (same ? 9 : -2) * (.55 + k.mind) * at * (.6 + k.wide * .6); if (same) v += v > CY ? 3 : -3; }
          if (at > .5) { u += p.ox * at; v += p.oy * at; if (wing && !p.job) { if (p.role === 'ST') { u = 95 + (p.slot & 1) * 3; v = CY + (p.slot & 1 ? 4.5 : -4.5); } else if (p.role === 'WG' && (bv - CY) * (v - CY) < 0) { u = 93; v = CY + (v > CY ? 8 : -8); } } if (p.run <= 0 && u > T.off - .8) u = Math.max(T.off - .8, 20); }
        }
        u = clamp(u, 1, W - 1.5); v = clamp(v, 1.5, H - 1.5);
        if (D) {
          if (D.kind === 'kick') { u = Math.min(u, p.slot ? 50 : 6); if (D.t !== t && p.slot) { const c = Math.abs(v - CY) < 9 ? 41 : 48; u = Math.min(u, c); } }
          if (D.kind === 'corner') { if (D.t === t) { if (p.slot && p.role !== 'FB' && !(p.role === 'CM' && p.slot & 1) && p.job !== 1) { u = 94 + (p.slot * 7 % 5) * 1.6; v = CY + ((p.slot * 5) % 11 - 5) * 1.7; } else if (p.slot) u = Math.min(u, 74); } else if (p.slot && p.role !== 'ST') { u = 3 + (p.slot * 7 % 5) * 1.9; v = CY + ((p.slot * 5) % 11 - 5) * 1.6; } }
          if (D.kind === 'pen') { if (p.slot) u = D.t === t ? Math.min(u, 84) : Math.max(u, 19); else if (D.t !== t) { u = .5; v = CY; } }
          if (D.kind === 'free' && D.t !== t && p.slot) { const dx = U(t, D.x) - u, dy = V(t, D.y) - v; if (dx * dx + dy * dy < 64) u = Math.max(2, U(t, D.x) - 9); }
        }
        p.hx = t ? W - u : u; p.hy = t ? H - v : v;
      }
      if (m.n % 3 !== t) return;
      T.press[0] = T.press[1] = -1; for (const p of T.P) p.mk = -1;
      if (!has && !D) {
        // one or two hunt the ball, the others look after the most dangerous opponents
        const zone = 34 + k.hard * 70, d1 = [1e9, 1e9]; for (const p of T.P) if (p.on && p.slot && p.stun <= 0) { const dx = p.x - b.x, dy = p.y - b.y, d = dx * dx + dy * dy + (U(t, p.x) > bu ? 25 : 0); if (d < d1[0]) { d1[1] = d1[0]; T.press[1] = T.press[0]; d1[0] = d; T.press[0] = p.i; } else if (d < d1[1]) { d1[1] = d; T.press[1] = p.i; } }
        T.far = bu > zone && d1[0] > 16; if (!((k.hard > .42 && bu < zone && d1[1] < 60 + k.hard * 190) || bu < 26)) T.press[1] = -1;
        const men = foe.P.filter(q => q.on && q.slot && q.i !== b.own && U(t, q.x) < 66).sort((a, c) => U(t, a.x) - U(t, c.x) || a.i - c.i);
        for (const p of T.P) if (p.job === 4 && p.on && T.press[0] !== p.i) { let s = -1; for (const q of foe.P) if (q.slot) { const r = q.f[SHO] + q.f[TEC] + (q.role === 'ST' || q.role === 'WG' ? .3 : 0); if (r > s) { s = r; p.mk = q.i; } } }
        for (const q of men) { let bd = 190, w = null; for (const p of T.P) if (p.on && p.slot && p.mk < 0 && p.i !== T.press[0] && p.i !== T.press[1]) { const dx = p.hx - q.x, dy = p.hy - q.y, d = dx * dx + dy * dy + (p.role === 'ST' ? 120 : 0); if (d < bd) { bd = d; w = p; } } if (w) w.mk = q.i; }
      } else if (has && b.own >= 0 && !D) for (const p of T.P) if (p.on && p.slot && p.i !== b.own) {
        // run into the space behind them, or look for a free spot
        if (p.run <= 0 && bu > 34 && (p.role === 'ST' || p.role === 'WG' || p.job === 2) && p.job !== 1 && T.off - U(t, p.x) < 8 && R() < (TUNE.run + k.mind * .05 + k.long * .08) * (T.start.how === 'win' && m.t - T.start.t < 5 ? 2.2 : 1)) { p.run = 1.7; const uu = Math.min(W - 6, T.off + 11 + (W - T.off) * TUNE.hole), y = p.y + (CY - p.y) * .4 + gauss() * 3; p.rx = t ? W - uu : uu; p.ry = clamp(y, 4, H - 4); }
        if (R() < .3) { let bs = -99, bx = 0, by = 0; for (let c = 0; c < 4; c++) { const x = c ? (R() - .5) * 13 : p.ox, y = c ? (R() - .5) * 13 : p.oy, X = p.hx + (t ? -1 : 1) * (x - p.ox), Y = p.hy + (t ? -1 : 1) * (y - p.oy), s = Math.min(8, near(1 - t, X, Y)) + safeLane(b.x, b.y, X, Y, t, false, p) * 5 - (x * x + y * y) * .035; if (s > bs) { bs = s; bx = x; by = y; } } p.ox = bx; p.oy = by; }
      }
    }
    function go(p, x, y, fast) {
      const dx = x - p.x, dy = y - p.y, d = Math.sqrt(dx * dx + dy * dy) + .001, back = m.last !== p.t && p.slot && (p.t ? dx : -dx) > d * .5;   // defenders who have to turn around and run back are slower
      const v = p.max * (d < .5 ? d * .5 : fast ? 1 : d > 9 ? .9 : d > 4 ? .68 : .42) * (back ? TUNE.back : 1);
      let ax = dx / d * v - p.vx, ay = dy / d * v - p.vy; const a = Math.sqrt(ax * ax + ay * ay), lim = (11 + p.f[PAC] * 5) * DT; if (a > lim) { ax *= lim / a; ay *= lim / a; } p.vx += ax; p.vy += ay;
    }
    function move(p) {
      const T = teams[p.t], D = m.dead; if (!p.on) return;
      if (p.cool > 0) p.cool -= DT; if (p.touch > 0) p.touch -= DT; if (p.run > 0) p.run -= DT;
      if (p.stun > 0) { p.stun -= DT; p.vx *= .8; p.vy *= .8; }
      else if (D) { if (m.joy === p.t && D.left > 1.9) go(p, U(p.t, 97), 6 + (p.slot % 4) * 2, true); else if (D.by === p.i) go(p, D.x, D.y, true); else go(p, p.hx, p.hy, D.kind === 'kick' || D.kind === 'corner'); }
      else if (b.own === p.i) { p.vx += (p.dx - p.vx) * .45; p.vy += (p.dy - p.vy) * .45; }
      else if (m.shot && !p.slot && m.shot.t !== p.t) go(p, p.x, clamp(m.shot.yt, CY - 4, CY + 4), true);
      else if (b.own < 0 && T.ch === p.i) go(p, T.cx, T.cy, true);
      else if (b.own < 0 && m.pass && m.pass.to === p.i) go(p, T.cx, T.cy, true);
      else if (p.run > 0) { go(p, p.rx, p.ry, true); if (U(p.t, p.x) > T.off + 1 && b.own >= 0) p.run = 0; }
      else if (T.press[0] === p.i && b.own >= 0 && all[b.own].slot) { const q = all[b.own], s = p.t ? 1 : -1, g = T.far ? 7 : 0; go(p, q.x + s * g + q.vx * .15, q.y + (CY - q.y) * (g ? .12 : 0) + q.vy * .15, !T.far || T.k.hard > .6); }
      else if (T.press[1] === p.i && b.own >= 0 && all[b.own].slot) { const q = all[b.own], s = p.t ? 1 : -1; go(p, q.x + s * 2.6 + q.vx * .3, q.y + (p.y > q.y ? 1.2 : -1.2) + q.vy * .3, true); }
      else if (p.mk >= 0 && all[p.mk].on) { const q = all[p.mk], gx = U(p.t, 0), dx = gx - q.x, dy = CY - q.y, d = Math.sqrt(dx * dx + dy * dy) + .1, uq = U(p.t, q.x), w = p.job === 4 ? .9 : uq < 30 ? .84 : TUNE.mark; go(p, p.hx * (1 - w) + (q.x + dx / d * 1.7) * w, p.hy * (1 - w) + (q.y + dy / d * 1.7) * w, uq < 34); }
      else go(p, p.hx, p.hy, false);
      p.x = clamp(p.x + p.vx * DT, -1.5, W + 1.5); p.y = clamp(p.y + p.vy * DT, -1.5, H + 1.5);
      const s2 = p.vx * p.vx + p.vy * p.vy; p.dist += Math.sqrt(s2) * DT; if (s2 > 1) { const s = Math.sqrt(s2); p.gx = p.vx / s; p.gy = p.vy / s; }
      p.e = Math.max(5, p.e - DT * (D ? .02 : .045 + .33 * s2 / (p.max * p.max)) * (1.42 - p.f[STA] * .75) * (.8 + T.k.hard * .42) * hot * (p.slot ? 1 : .4));
    }
    function touches() {   // the ball is free: does somebody get it?
      if (b.z > 2.4) return; const sh = m.shot; let who = null, bd = 9, foeNear = 0;
      for (const p of all) {
        if (!p.on || p.touch > 0 || p.stun > .2 || (sh && (sh.t === p.t || !p.slot || sh.pen))) continue; let dx = p.x - b.x, dy = p.y - b.y; if (sh) { const f = clamp(-(dx * b.vx + dy * b.vy) / (b.vx * b.vx + b.vy * b.vy + .1), 0, DT); dx += b.vx * f; dy += b.vy * f; }   // a shot flies 3 meters in one step
        const d = Math.sqrt(dx * dx + dy * dy), r = p.slot ? sh ? .8 : b.z > 1.2 ? 1.5 : 1.15 : 1.9; if (d > r) continue;
        const s = d - (b.z > 1.2 ? p.f[POW] * 1.3 + R() * 1.2 + (p.slot ? 0 : 1) : (m.pass && m.pass.to === p.i ? .35 : 0) + p.f[DEF] * .2 + R() * .4); if (s < bd) { bd = s; who = p; }
      }
      if (!who) return; const p = who, u = U(p.t, p.x), sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
      if (sh) { p.touch = .5; if (R() < TUNE.block) { sh.e.res = 'block'; sh.e.f2 = m.frames ? m.frames.length : m.n; sh.e.by = p.id; const c = R(); m.shot = null; m.last = p.t; if (c < .3) { teams[sh.t].st.corner++; dead('corner', sh.t, sh.t ? .3 : W - .3, p.y > CY ? H - .3 : .3, 1.7); } else kick(-b.vx * .25 + gauss() * 4, gauss() * 6, 2); } return; }
      if (m.flag === p.i) { m.flag = -1; if (R() < .9) { say('off', p.t, p); teams[p.t].st.off++; dead('free', 1 - p.t, p.x, p.y, 1); return; } }
      if (b.z > 1.2 && p.slot) {   // a header
        const dg = W - u, v = Math.abs(p.y - CY); if (dg < 13 && v < 10 && m.last === p.t) { p.prev = m.pass ? m.pass.k : -1; p.way = 'cross'; if (m.pass) { teams[p.t].st.ok++; all[m.pass.k].po++; } return shoot(p, 'head'); }
        if (u < 22) { p.touch = .4; m.pass = null; m.last = p.t; const s = p.t ? -1 : 1; kick(s * (9 + R() * 7), (p.y > CY ? 1 : -1) * R() * 9, 4); return; }
        if (R() < .45) { p.touch = .5; m.pass = null; kick(b.vx * .4 + gauss() * 3, b.vy * .4 + gauss() * 3, 0); return; }
      }
      const mate = m.pass && m.pass.t === p.t, ok = p.slot ? mate ? .97 + (p.f[TEC] - .5) * .16 - Math.max(0, sp - 14) * .014 - (slip - 1) * .15 : TUNE.cut + (p.f[DEF] - .5) * .5 - Math.max(0, sp - 12) * .02 : .98;
      if (R() < ok) own(p, p.slot ? undefined : 'keeper'); else { p.touch = .4; const k = .45 + R() * .3; kick(b.vx * k + gauss() * 2.2, b.vy * k + gauss() * 2.2, 0); }
    }
    function out() {   // over the line?
      const x = b.x, y = b.y; if (x > -.1 && x < W + .1 && y > 0 && y < H) return false;
      const t = 1 - m.last; if (m.pass && m.pass.t !== t) all[m.pass.k].bad++;
      if (y <= 0 || y >= H) { dead('throw', t, clamp(x, 1, W - 1), y <= 0 ? .2 : H - .2, .8); return true; }
      const side = x < W / 2 ? 0 : 1; if (m.last === side) { teams[1 - side].st.corner++; dead('corner', 1 - side, side ? W - .3 : .3, y > CY ? H - .3 : .3, 1.7); } else dead('goal', side, side ? W - 5.5 : 5.5, CY + (y > CY ? 5 : -5), 1.1);
      return true;
    }

    // ---- the bench ----
    m.sub = (t, slot, id) => {
      const T = teams[t], old = T.P[slot]; if (T.subs >= 5 || !T.bench.includes(id) || T.used.has(id) || !old.on) return false;
      T.subs++; T.bench = T.bench.filter(i => i !== id); T.used.add(id); old.to = clock(); old.off = true; (T.gone = T.gone || []).push(old); if (b.own === old.i) { m.last = t; b.own = -1; }
      const p = put(T, slot, id, true); p.yel = 0; p.fresh = m.t; tune(p); say('sub', t, p, { q: old.id }); if (b.own < 0 && !m.dead) chase(); return true;
    };
    m.tactic = (t, tac, places) => { const T = teams[t]; Object.assign(T.tac, tac); if (places) places.forEach((s, i) => { T.form[i] = { ...s }; T.P[i].role = roleAt(s.x, s.y); T.P[i].job = s.job || 0; tune(T.P[i]); }); keys(T); };
    // shouts: 'up' 'back' 'press' 'calm' 'shoot' 'go' (cheer). They work for 12 minutes, and each one more helps a little less
    m.shout = (t, k) => { const T = teams[t]; if (T.shout && T.shout.end > m.t - 6) return false; T.loud = (T.loud || 0) + 1; T.shout = { k, end: m.t + 12 * MIN }; T.lift += k === 'go' ? 1.6 / T.loud : k === 'calm' ? .8 / T.loud : 0; keys(T); say('shout', t, null, { k }); return true; };
    m.talk = (t, add) => { teams[t].lift = clamp(teams[t].lift + add, -2.5, 2.5); };
    function bench(T) {   // a manager made of rules: fresh legs, more attack when behind, more care when ahead
      const lead = T.goals - teams[1 - T.t].goals, mn = clock();
      for (const p of T.P) if (p.on && p.hurt && m.t > p.wait) { const id = swap(T, p); if (id >= 0) m.sub(T.t, p.slot, id); else p.wait = 1e9; }
      if (!T.auto) return; if (mn >= 56 && T.subs < 4) { const p = T.P.filter(q => q.on && q.slot && q.e < 47 + (mn - 56) * .3).sort((a, c) => a.e - c.e)[0]; if (p) { const id = swap(T, p); if (id >= 0 && rating(T.d.players[id].a, p.role) - lost(T.d.players[id].pos, p.role) > rating(p.a, p.role) - lost(p.pos, p.role) - (66 - p.e) * .2) m.sub(T.t, p.slot, id); } }
      if (mn >= 68 && !T.turn && lead && !T.soft) { T.turn = true; const c = T.tac; if (lead < 0) { c.mind = Math.min(95, c.mind + 26); c.high = Math.min(88, c.high + 16); } else if (lead === 1) { c.mind = Math.max(12, c.mind - 18); c.high = Math.max(12, c.high - 12); } keys(T); }
    }
    const swap = (T, p) => { let bs = -99, id = -1; for (const i of T.bench) { const d = T.d.players[i]; if ((d.pos === 'GK') !== (p.role === 'GK')) continue; const s = rating(d.a, p.role) - lost(d.pos, p.role) - (100 - d.fit) * .1; if (s > bs) { bs = s; id = i; } } return id; };
    m.swap = (t, slot) => swap(teams[t], teams[t].P[slot]);

    // ---- one step: a tenth of a second ----
    m.step = () => {
      if (m.over || m.wait) return; m.t += DT; m.th += DT; m.n++; m.min = clock();
      if (m.n % 20 === 0) { for (const p of all) if (p.on) tune(p); for (const T of teams) { if (T.shout && m.t > T.shout.end && !T.shout.done) { T.shout.done = true; const k = T.shout.k; T.shout.k = ''; keys(T); T.shout.k = k; T.shout.k = '-'; } bench(T); } }
      teams.forEach(shape); for (let i = 0; i < 22; i++) move(all[i]);
      if (m.dead) { m.dead.left -= DT; if (m.dead.left <= 0) { if (ends()) return finishHalf(); const p = all[m.dead.by]; if (!p.on) dead(m.dead.kind, m.dead.t, m.dead.x, m.dead.y, .2); else restart(); } }
      else {
        teams[m.last].st.poss++;
        if (b.own >= 0) {
          const p = all[b.own]; if (!p.on) b.own = -1; else {
            b.x = p.x + p.gx * .75; b.y = p.y + p.gy * .75; if (!out()) { p.think -= DT; if (p.think <= 0) decide(p);
              if (b.own === p.i && p.slot) for (let i = (1 - p.t) * 11, e = i + 11; i < e; i++) { const q = all[i]; if (!q.on || !q.slot || q.cool > 0 || q.stun > 0) continue; const dx = q.x - b.x, dy = q.y - b.y; if (dx * dx + dy * dy < 2.4 && R() < TUNE.rate * (.79 + teams[q.t].k.hard * .42)) { tackle(q, p); break; } } }
          }
          if (b.own < 0 && !m.dead && !m.shot && !m.pass) { path(); chase(); }
        } else {
          b.k++; if (b.k >= PN) path(); const i = b.k; b.x = qx[i]; b.y = qy[i]; b.z = qz[i]; b.vx = wxs[i]; b.vy = wys[i]; b.vz = wzs[i];
          if (m.shot && (m.shot.t ? b.x <= 0 : b.x >= W)) atGoal(); else if (!out()) { touches(); if (b.own < 0 && !m.dead && m.n % 3 === 0) chase(); }
        }
        if (!m.dead && ends() && U(m.last, b.x) < 72) return finishHalf();
      }
      if (m.frames) keep();
    };
    const ends = () => { if (!m.added) m.added = 1 + m.ev.filter(e => e.n > m.n - 1215 && (e.type === 'sub' || e.type === 'hurt' || e.res === 'goal')).length * .6; return m.th >= HALF + Math.min(9, m.added * MIN * .8); }, HALF = 45 * MIN;
    function finishHalf() {
      if (m.half) { m.over = true; m.full = true; say('end', 0); if (m.frames) keep(); return; }
      m.half = 1; m.th = 0; m.added = 0; say('half', 0); m.wait = true; for (const p of all) p.e = Math.min(100, p.e + 6); for (const p of all) p.run = 0; m.last = 1; dead('kick', 1, W / 2, CY, 2.4); for (const p of all) if (p.on) { p.x += (p.hx - p.x) * .3; }
    }
    m.go = () => { m.wait = false; };
    function keep() { const f = new Int16Array(51); f[50] = m.min; for (let i = 0; i < 22; i++) { const p = all[i]; f[i * 2] = p.on ? p.x * 100 : -9999; f[i * 2 + 1] = p.y * 100; } f[44] = b.x * 100; f[45] = b.y * 100; f[46] = b.z * 100; f[47] = b.own; f[48] = m.last; f[49] = m.dead ? 1 : m.shot ? 2 : 0; m.frames.push(f); }
    m.run = () => { while (!m.over) { if (m.wait) m.go(); m.step(); } return m; };
    // school marks for everybody who played, 1 to 10
    m.marks = () => teams.map(T => [...(T.gone || []), ...T.P].map(p => { const back = p.role === 'GK' || p.role === 'CB' || p.role === 'FB', c = teams[1 - T.t].goals, d = T.goals - c; let s = 6 + p.g * 1.15 + p.as * .75 + p.po * .035 - p.bad * .09 + p.tk * .13 + p.sv * .34 + d * .16 + (back ? c ? -c * .22 : .7 : 0) + (p.sh - p.g) * .05 - (p.yel === 2 ? 1.6 : p.yel * .2); return { id: p.id, k: p.i, mark: Math.round(clamp(s, 2.5, 10) * 10) / 10, g: p.g, as: p.as, e: Math.round(p.e), yel: p.yel, hurt: p.hurt, min: (p.to || 90) - p.from + 1, sv: p.sv, tk: p.tk, ps: p.ps, po: p.po, sh: p.sh, km: p.dist }; }));
    dead('kick', 0, W / 2, CY, 1.4); teams.forEach(shape); for (const p of all) { p.x = p.hx; p.y = p.hy; } if (m.frames) keep();
    return m;
  }
  const TUNE = { save: .27, tackle: .32, rate: .055, cut: .48, hurt: .8, bad: .32, prog: 2.8, think: .13, run: .24, shot: 2.8, minx: .012, j1: .8, j2: .2, err: .65, mark: .52, hold: 1.25, drib: .25, cross: 1.6, lob: .3, block: .45, wall: .14, open: 1.25, back: .9, hole: .02, shy: .05, care: .16 };
  const M = { create, MIN, rating, lost, form, FORMS, PLANS, pick, roleAt, TUNE, chance, W, H, POST };
  if (typeof module !== 'undefined' && module.exports) module.exports = M; else root.MATCH = M;
})(typeof window !== 'undefined' ? window : globalThis);
