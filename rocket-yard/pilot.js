'use strict';
// The autopilot. Every skill is a little program that runs next to the flight: yield = "one more moment", yield 500 = "wake me up at time 500".
var RY = globalThis.RY || (globalThis.RY = {});
(() => {
  const W = RY.worlds, { sin, cos, sqrt, abs, atan2, hypot, min, max, PI } = Math, wrap = RY.wrap, clamp = (v, a, b) => max(a, min(b, v)), DEG = PI / 180;
  const up = s => atan2(s.y, s.x), orb = w => RY.orbit(W[w.ship.body].mu, w.ship), rad = s => hypot(s.x, s.y), circle = (b, r) => sqrt(b.mu / r);
  const turned = s => abs(wrap(s.aim - s.a)) < .03 && abs(s.w) < .05;

  // which way to lean on the way up: straight, then more and more to the side. Also draws the gold arrow for people who fly by hand.
  const lean = RY.lean = (s, high = 45e3) => {
    const b = W[s.body], alt = s.height(), v = hypot(s.vx, s.vy), g = alt - RY.ground(b, up(s)).h; if (g < 120 || v < 25) return 0; const o = RY.orbit(b.mu, s);
    if (!b.air || b.air.rho < .1) { const vr = (s.x * s.vx + s.y * s.vy) / rad(s); return g < 250 && !b.air ? 45 * DEG : clamp(84 - max(0, 12 - vr) * 4, 35, 84) * DEG; }
    let tip = 90 * DEG * min(1, ((alt - 100) / (b.air.top * .84))) ** .5; const now = abs(wrap(up(s) - atan2(s.vy, s.vx))), q = .5 * RY.rho(b, alt) * v * v; if (q > 2500) tip = clamp(tip, now - .12, now + .12); if (o.ra - b.R < high * .55 && alt > 22e3) tip = min(tip, 70 * DEG); return tip;
  };
  const time = (s, dv) => { const p = s.power(); return p.F ? s.m * p.ve / p.F * (1 - Math.exp(-dv / p.ve)) : 0; };
  const DRY = {}; // "only tell me what you would do": see nextBurn
  const ready = w => { const s = w.ship; let n = 0; while (!s.power().F && n++ < 6) { if (!s.light() && !w.stage()) return false; } return s.power().F > 0; };

  // change the speed by (dx, dy) around the time "at": turn, wait, burn half before and half after
  function* burn(w, at, dx, dy) {
    const s = w.ship; if (w.dry) { w.dry.push({ t: at, dx, dy }); throw DRY; } s.gas = 0; if (!ready(w)) return false; const want = hypot(dx, dy); if (want < .02) return true; const t0 = at - time(s, want) / 2; s.aim = atan2(dy, dx); if (t0 - w.t > 40) yield t0 - 30; let n = 0; while (!turned(s) && n++ < 4000) yield; if (t0 > w.t) yield t0;
    let rx = dx, ry = dy; n = 0;
    while (n++ < 200000) { const left = rx * dx + ry * dy > 0 ? hypot(rx, ry) : 0; if (left < .03) break; if (!ready(w)) { s.gas = 0; return false; } if (left > 1.5) s.aim = atan2(ry, rx); const ok = abs(wrap(s.aim - s.a)) < .2; s.gas = ok ? clamp(left / (s.power().acc * .5), .004, 1) : 0; yield; if (s.burning()) { const a = s.force * 9.81 * w.h; rx -= cos(s.a) * a; ry -= sin(s.a) * a; } }
    s.gas = 0; return true;
  }
  const add = (s, dv, side = 0) => { const v = hypot(s.vx, s.vy), x = s.vx / v, y = s.vy / v; return { x: s.x, y: s.y, vx: s.vx + x * dv + y * side, vy: s.vy + y * dv - x * side }; };
  const later = (w, dt) => RY.fall(W[w.ship.body].mu, w.ship, dt, {});

  // make the orbit round at its highest or lowest point
  function* round(w, where = 'high') {
    const s = w.ship, b = W[s.body], o = orb(w), dt = where === 'high' ? RY.untilHigh(o) : RY.untilLow(o); if (dt === Infinity) return false; const q = later(w, dt), r = hypot(q.x, q.y), v = hypot(q.vx, q.vy), dv = circle(b, r) - v; return yield* burn(w, w.t + dt, q.vx / v * dv, q.vy / v * dv);
  }
  // from the ground to an orbit
  function* launch(w, high) {
    const s = w.ship, b = W[s.body], air = b.air ? b.air.top : 0; high = high || (air ? air + 12e3 : max(b.hill + 6e3, b.R * .16)); s.gas = 1; if (!w.started) w.stage(); if (!ready(w)) return false; if (s.legs) w.legs(false);
    for (;;) { const o = orb(w); if (o.ra - b.R > high) break; if (!ready(w)) return false; const f = lean(s, high); s.aim = up(s) - f; const a = s.power().acc; s.gas = o.ra - b.R > high * .97 ? .3 : a > 32 ? 32 / a : 1; if (s.landed && s.power().F / s.m < b.g && s.fuel > 0) return false; yield; }
    s.gas = 0; while (s.height() < b.top + 50) { s.aim = atan2(s.vy, s.vx); const o = orb(w); if (o.ra - b.R < high * .985 && s.height() > air * .6) { s.gas = .5; if (!ready(w)) return false; } else if (o.ra - b.R > high) s.gas = 0; if (s.vx * s.x + s.vy * s.y < 0 && !air) break; yield; }
    s.gas = 0; if (!ready(w)) return false; const q = later(w, RY.untilHigh(orb(w))), need = circle(b, hypot(q.x, q.y)) - hypot(q.vx, q.vy); if (time(s, need) * .55 > RY.untilHigh(orb(w))) return yield* flat(w); return yield* round(w);
  }
  // weak engine: burn all the time and hold the height until the orbit is there
  function* flat(w) { const s = w.ship, b = W[s.body]; let n = 0; while (n++ < 90000) { const o = orb(w); if (o.rp > b.R + b.top + 2500 && o.T) break; if (!ready(w)) return false; const r = rad(s), vr = (s.vx * s.x + s.vy * s.y) / r, vt = (s.vx * s.y - s.vy * s.x) / r, lift = b.mu / r / r - vt * vt / r - vr * .06, acc = s.power().acc; s.aim = up(s) - PI / 2 + Math.asin(clamp(lift / acc, -.5, .8)); s.gas = turned(s) || abs(wrap(s.aim - s.a)) < .25 ? 1 : 0; yield; } s.gas = 0; if (orb(w).e > .02) return yield* round(w, 'low'); return true; }
  // change the other side of the orbit to a new height, then make it round there
  function* height(w, high) { const s = w.ship, b = W[s.body], r2 = b.R + high; let o = orb(w); if (o.e > .02) yield* round(w, high > o.rp - b.R ? 'low' : 'high'); const r = rad(s), v = hypot(s.vx, s.vy), dv = sqrt(2 * b.mu * (1 / r - 1 / (r + r2))) - v; const q = later(w, 60); const v2 = hypot(q.vx, q.vy); if (!(yield* burn(w, w.t + 60, q.vx / v2 * dv, q.vy / v2 * dv))) return false; return yield* round(w, r2 > r ? 'high' : 'low'); }

  // --- finding the way: try many moments and speeds in the head, keep the best
  const nearest = RY.nearest = (g, where, t1) => { const mu = W[g.body].mu, A = {}, C = {}, d = t => { RY.fall(mu, g.s, t - g.t0, A); where(t, C); return hypot(A.x - C.x, A.y - C.y); }; let best = Infinity, bt = g.t0; const n = 48, e = min(t1, g.t1), st = (e - g.t0) / n; for (let i = 0; i <= n; i++) { const t = g.t0 + st * i, q = d(t); if (q < best) { best = q; bt = t; } } let k = st / 2; for (let i = 0; i < 22; i++) { for (const f of [-1, 1]) { const t = clamp(bt + f * k, g.t0, e), q = d(t); if (q < best) { best = q; bt = t; } } k *= .62; } return { d: best, t: bt }; };
  // how far a path misses its goal: 0 = perfect
  const missed = (list, id, low) => { const g = list.find(q => q.body === id); if (g) return abs(g.o.rp - low); const home = W[id].up, h = list.find(q => q.body === home); if (!h) return 1e12; return 1e8 + nearest(h, (t, o) => RY.pos(id, t, o), h.t0 + min(h.t1 - h.t0, h.o.T ? h.o.T * .75 : 1e12)).d; };
  // search: time and forward speed (and a bit sideways) that bring the score down
  function dig(score, x, step, n = 90) { let best = score(x); for (let i = 0; i < n; i++) { let ok = false; for (let k = 0; k < x.length; k++) for (const f of [1, -1]) { const y = [...x]; y[k] += step[k] * f; const q = score(y); if (q < best) { best = q; x = y; ok = true; } } if (!ok) step = step.map(q => q * .45); if (best < 60) break; } return { x, best }; }
  const plan = RY.plan = (w, id, low) => {
    const s = w.ship, b = W[s.body], o = orb(w), c = W[id], far = c.up === s.body, r = rad(s), T = o.T || 4000; let dv;
    if (far) dv = sqrt(2 * b.mu * (1 / r - 1 / (r + c.d))) - hypot(s.vx, s.vy); else { const S = W[c.up], a = b.d, v = abs(sqrt(2 * S.mu * (1 / a - 1 / (a + c.d))) - sqrt(S.mu / a)); dv = sqrt(2 * b.mu / r + v * v) - hypot(s.vx, s.vy); }
    const score = ([t, d]) => t < w.t + 20 ? 1e15 : missed(RY.predict(s.body, add(RY.fall(b.mu, s, t - w.t, {}), d), t, 4), id, low); let first = { q: 1e15 };
    for (let i = 0; i < 90; i++) { const t = w.t + 40 + i / 90 * T; for (const k of far ? [1, 1.006] : [1, 1.03]) { const q = score([t, dv * k]); if (q < first.q) first = { q, x: [t, dv * k] }; } }
    return dig(score, first.x, [T / 90, dv * .01]);
  };
  // small correction on the way: any direction
  const fix = (w, id, low, dt) => { const s = w.ship, b = W[s.body], q = RY.fall(b.mu, s, dt, {}), score = ([d, e]) => missed(RY.predict(s.body, add(q, d, e), w.t + dt, 4), id, low) + hypot(d, e) * 40; return { q, ...dig(score, [0, 0], [3, 3], 110) }; };
  function* tune(w, id, low) { for (let i = 0; i < 3; i++) { const list = w.path(), g = list.find(q => q.body === id); if (g && abs(g.o.rp - low) < max(1500, W[id].R * .02)) return true; const f = fix(w, id, low, 40), d = add(f.q, f.x[0], f.x[1]); if (!(yield* burn(w, w.t + 40, d.vx - f.q.vx, d.vy - f.q.vy))) return false; } return !!w.path().find(q => q.body === id); }
  const lowGoal = b => b.R + b.top + max(2500, b.R * .08);
  // to a moon of this world: burn, coast, slow down there
  function* moon(w, id, stay = true, low) {
    const s = w.ship, c = W[id]; low = low || lowGoal(c); let o = orb(w); if (o.e > .03 && o.T) yield* round(w, 'low'); const p = plan(w, id, low), q = RY.fall(W[s.body].mu, s, p.x[0] - w.t, {}), d = add(q, p.x[1]); if (!(yield* burn(w, p.x[0], d.vx - q.vx, d.vy - q.vy))) return false;
    if (!(yield* tune(w, id, low))) return false; const g = w.path().find(q => q.body === id); if (!g) return false; yield g.t0 + 5; if (!(yield* tune(w, id, low))) return false; if (!stay) return true; return yield* round(w, 'low');
  }
  // the best moment to leave for another planet: when it will be there as you arrive
  const window_ = RY.window = (from, to, t) => { const S = W[W[from].up], a = W[from], c = W[to], T = PI * sqrt(((a.d + c.d) / 2) ** 3 / S.mu), want = -(PI - abs(c.w) * T), now = k => wrap((c.a1 + c.w * k) - (a.a1 + a.w * k)), speed = c.w - a.w; let d = wrap(want - now(t)); let dt = d / speed; const round = abs(2 * PI / speed); while (dt < 0) dt += round; return { at: t + dt, trip: T, every: round }; };
  function* planet(w, id, stay = true, low) {
    const s = w.ship, c = W[id], b = W[s.body]; low = low || lowGoal(c); const go = window_(s.body, id, w.t); if (go.at - w.t > 3 * orb(w).T) yield go.at - orb(w).T; const p = plan(w, id, low), q = RY.fall(b.mu, s, p.x[0] - w.t, {}), d = add(q, p.x[1]); if (!(yield* burn(w, p.x[0], d.vx - q.vx, d.vy - q.vy))) return false; const out = w.path().find(q => q.body === b.up); if (!out) return false; yield out.t0 + 60;
    if (!(yield* tune(w, id, low))) return false; yield w.t + go.trip * .5; if (!(yield* tune(w, id, low))) return false; const g = w.path().find(q => q.body === id); if (!g) return false; yield g.t0 + 60; if (!(yield* tune(w, id, low))) return false; if (!stay) return true; return yield* round(w, 'low');
  }
  // from a moon back to its planet: leave so that the lowest point is inside the air (or low above the ground)
  function* back(w, deep) {
    const s = w.ship, b = W[s.body], p = W[b.up], low = p.R + (deep || (p.air ? p.air.top * .58 : p.top + 8e3)), o = orb(w), r = rad(s), T = o.T; if (!T) return false;
    const vh = sqrt(p.mu / b.d) - sqrt(2 * p.mu * (1 / b.d - 1 / (b.d + low))), dv = sqrt(2 * b.mu / r + vh * vh) - hypot(s.vx, s.vy), score = ([t, d]) => { if (t < w.t + 20) return 1e15; const L = RY.predict(s.body, add(RY.fall(b.mu, s, t - w.t, {}), d), t, 2), g = L.find(q => q.body === b.up); return g ? abs(g.o.rp - low) + (g.o.dir > 0 ? 3e5 : 0) : 1e12; }; let first = { q: 1e15 };
    for (let i = 0; i < 90; i++) for (const k of [1, 1.05, 1.12]) { const x = [w.t + 40 + i / 90 * T, dv * k], q = score(x); if (q < first.q) first = { q, x }; } const f = dig(score, first.x, [T / 90, dv * .01]), q = RY.fall(b.mu, s, f.x[0] - w.t, {}), d = add(q, f.x[1]); if (!(yield* burn(w, f.x[0], d.vx - q.vx, d.vy - q.vy))) return false;
    const g = w.path().find(q => q.body === b.up); if (!g) return false; yield g.t0 + 30; for (let i = 0; i < 2 && abs(orb(w).rp - low) > 1200; i++) { const q = later(w, 40), sc = ([d, e]) => abs(RY.orbit(p.mu, add(q, d, e)).rp - low) + hypot(d, e) * 40, f = dig(sc, [0, 0], [3, 3], 110), n = add(q, f.x[0], f.x[1]); if (!(yield* burn(w, w.t + 40, n.vx - q.vx, n.vy - q.vy))) return false; } return true;
  }
  // through the air and down on parachutes
  function* home(w) {
    const s = w.ship, b = W[s.body]; if (!b.air) return false; const o = orb(w), low = b.R + b.air.top * .5; if (o.rp > b.R + b.air.top * .75) { const q = later(w, 45), r = hypot(q.x, q.y), v = hypot(q.vx, q.vy), dv = sqrt(2 * b.mu * (1 / r - 1 / (r + low))) - v; if (!(yield* burn(w, w.t + 45, q.vx / v * dv, q.vy / v * dv))) return false; }
    s.gas = 0; const L = w.path().find(q => q.end === 'down'); if (L && L.t1 - w.t > 60) yield L.t1 - 40; let n = 0; while (s.sec.length > 1 && n++ < 9) { const c = s.sec.findIndex(q => q.cargo); if (s.nextDrop().length) w.stage(); else if (c > 0) w.letGo(); s.gas = 0; for (let i = 0; i < 30; i++) yield; } w.chute(); n = 0; while (!s.landed && n++ < 400000) { s.aim = atan2(-s.vy, -s.vx); yield; } return true;
  }
  // where would a landing end? The same rules as below, but only a dot instead of a whole rocket
  const touchdown = (b, p, acc) => { let { x, y, vx, vy } = p, on = false; const h = .2, net = max(.2, acc * .8 - b.g); for (let i = 0; i < 40000; i++) { const r = hypot(x, y), sp = hypot(vx, vy), a = atan2(y, x), hi = r - b.R - RY.ground(b, a).h, vr = (vx * x + vy * y) / r; if (hi < 60 || sp < 14) return a; if (hi > 2e4 && !on) { const d = 2; vx -= b.mu / r ** 3 * x * d; vy -= b.mu / r ** 3 * y * d; x += vx * d; y += vy * d; continue; } if (sp * sp / (2 * net) + max(0, -vr) * 1.5 + 25 > hi * .92) on = true; const g = on ? clamp((sp * sp / (2 * max(1, hi - 25)) * 1.05 + b.g * max(0, -vr) / sp) / acc, 0, 1) * acc : 0; vx += (-vx / sp * g - b.mu / r ** 3 * x) * h; vy += (-vy / sp * g - b.mu / r ** 3 * y) * h; x += vx * h; y += vy * h; } return atan2(y, x); };
  // land with the engine: slow down against the way you fly, as late as is safe, then sink gently
  function* land(w, spot) {
    const s = w.ship, b = W[s.body]; if (!ready(w)) return false; const o = orb(w), v0 = hypot(s.vx, s.vy); if (o.rp > b.R + b.hill * .3 && o.T) { // come down half a round later, over the right place
      const low = b.R - b.R * .05, r = rad(s), dv = sqrt(2 * b.mu * (1 / r - 1 / (r + low))) - v0; let dt = 45; if (spot != null) { const goal = RY.angleAt(b, spot), acc = s.power().acc, miss = q => wrap(touchdown(b, add(later(w, q), dv), acc) - goal); let best = 9; for (let i = 0; i <= 60; i++) { const q = 45 + i / 60 * o.T, e = abs(miss(q)); if (e < best) { best = e; dt = q; } } let st = o.T / 120; for (let i = 0; i < 14; i++) { for (const f of [-1, 1]) { const e = abs(miss(dt + f * st)); if (e < best && dt + f * st > 40) { best = e; dt += f * st; } } st *= .55; } } const q = later(w, dt), v = hypot(q.vx, q.vy); if (!(yield* burn(w, w.t + dt, q.vx / v * dv, q.vy / v * dv))) return false; }
    { const k = orb(w), a0 = s.power().acc, wake = RY.until(k, b.R + b.hill + 500 + 2.4 * k.mu / b.R / (2 * max(.2, a0 * .8 - b.g)), false); if (wake < 1e8 && wake > 30) yield w.t + wake - 15; } if (b.air) w.chute(); w.legs(true); let n = 0, on = false, down = 0;
    while (!s.landed && !s.dead && n++ < 400000) {
      if (s.touch) down++; if (down > 5) { s.gas = 0; s.aim = null; yield; continue; } const u = up(s), ux = cos(u), uy = sin(u), vr = s.vx * ux + s.vy * uy, vt = s.vx * uy - s.vy * ux, h = max(0, s.feet()), p = s.power(); if (!p.F && !ready(w)) return false; const acc = p.acc, net = max(.2, acc * .8 - b.g), sp = hypot(vr, vt);
      if (h > 60 && sp > 14) { const need = sp * sp / (2 * net) + max(0, -vr) * 1.5 + 25; s.aim = atan2(-s.vy, -s.vx); if (!on && need > h * .92) on = true; if (on) { const goal = sp * sp / (2 * max(1, h - 25)); s.gas = turned(s) || abs(wrap(s.aim - s.a)) < .3 ? clamp((goal * 1.05 + b.g * max(0, -vr) / sp) / acc, 0, 1) : 0; if (s.gas < .15 && need < h * .6) { on = false; s.gas = 0; } } else s.gas = 0; }
      else { on = true; const sink = -max(1.1, min(12, sqrt(min(net, 5) * .7 * h))), ar = (sink - vr) * 1.6 + b.g, at = clamp(-vt * .9, -b.g * .45 - .15, b.g * .45 + .15); s.aim = u - atan2(at, max(ar, b.g * .5)); if (s.touch) { s.gas = 0; s.aim = u; } else s.gas = clamp(hypot(max(ar, 0), at) / acc, 0, 1); }
      yield;
    }
    s.gas = 0; return !s.dead;
  }
  // meet something that flies around the same world
  const goal = (w, o) => (t, q) => RY.fall(W[o.body].mu, o.s, t - o.t0, q);
  function* meet(w, id, stop = 90) {
    const s = w.ship, o = w.stuff.find(q => q.id === id), b = W[s.body]; if (!o || o.body !== s.body) return false; const gap = () => hypot(s.x - o.now.x, s.y - o.now.y);
    if (gap() > 4000) {
      const my = orb(w); if (my.e > .02) yield* round(w, my.ra > RY.orbit(b.mu, o.now).ra ? 'low' : 'high'); const r = rad(s), r2 = hypot(o.now.x, o.now.y), T = orb(w).T, dv = sqrt(2 * b.mu * (1 / r - 1 / (r + r2))) - hypot(s.vx, s.vy), at = goal(w, o);
      const score = ([t, d]) => { if (t < w.t + 20) return 1e15; const q = add(RY.fall(b.mu, s, t - w.t, {}), d), k = RY.orbit(b.mu, q); if (k.rp < b.R + b.top + 2e3) return 1e14; return nearest({ body: s.body, s: q, t0: t, t1: t + (k.T || 1e5) }, at, 1e15).d + 60; }; let first = { q: 1e15 }; const long = T * 14; for (let i = 0; i < 700; i++) { const x = [w.t + 40 + i / 700 * long, abs(dv) < 8 ? 25 * (i % 2 ? 1 : -1) * (1 + i % 5) : dv], q = score(x) + i * 20; if (q < first.q) first = { q, x }; }
      const f = dig(score, first.x, [T / 60, 2], 120), q = RY.fall(b.mu, s, f.x[0] - w.t, {}), d = add(q, f.x[1]); if (!(yield* burn(w, f.x[0], d.vx - q.vx, d.vy - q.vy))) return false; const near = nearest({ body: s.body, s: { ...s }, t0: w.t, t1: w.t + orb(w).T }, at, 1e15), A = later(w, near.t - w.t), C = at(near.t, {}); if (!(yield* burn(w, near.t, C.vx - A.vx, C.vy - A.vy))) return false;
    }
    let n = 0; while (n++ < 90000) { const dx = o.now.x - s.x, dy = o.now.y - s.y, d = hypot(dx, dy), rx = s.vx - o.now.vx, ry = s.vy - o.now.vy, acc = s.power().acc || .5, v = d < stop ? 0 : min(60, sqrt(2 * acc * .12 * (d - stop * .7))), ex = dx / d * v - rx, ey = dy / d * v - ry, e = hypot(ex, ey); if (d < stop * 1.3 && hypot(rx, ry) < .4) break; if (!ready(w)) return false; if (e > max(.25, v * .12)) { s.aim = atan2(ey, ex); s.gas = abs(wrap(s.aim - s.a)) < .15 ? clamp(e / (acc * .6), .004, 1) : 0; } else s.gas = 0; yield; w.place(o); } s.gas = 0; return true;
  }
  // hook up: line up with the ring, then slide in with little air jets
  function* dock(w, id) {
    const s = w.ship, o = w.stuff.find(q => q.id === id); if (!o || !s.p.some(q => q.d.k === 'dock')) return false; if (hypot(s.x - o.now.x, s.y - o.now.y) > 200) if (!(yield* meet(w, id))) return false; s.gas = 0; let n = 0, line = false; const jet = .7;
    while (n++ < 60000 && !w.docked) { w.place(o); const g = RY.gate(w, o), nx = cos(s.a), ny = sin(s.a); s.aim = g.look; const far = line ? 0 : 14, tx = g.x + cos(g.out) * far - g.sx, ty = g.y + sin(g.out) * far - g.sy, d = hypot(tx, ty), rx = s.vx - o.now.vx, ry = s.vy - o.now.vy; if (!line && d < 1 && hypot(rx, ry) < .25 && turned(s)) line = true; const v = min(line ? 1 : 6, sqrt(2 * jet * .3 * d)), ex = (d ? tx / d * v : 0) - rx, ey = (d ? ty / d * v : 0) - ry, side = ex * ny - ey * nx, fore = ex * nx + ey * ny; s.jet = [clamp(side * 2, -jet, jet), clamp(fore * 2, -jet, jet)]; yield; } s.jet = null; return !!w.docked;
  }
  // where the two rings are: g = the ring of the station, s = ours, out = which way the station's ring looks
  RY.gate = (w, o) => { const s = w.ship, q = s.p.find(p => p.d.k === 'dock'), c = s.where(q), nx = cos(s.a), ny = sin(s.a), out = o.face == null ? -PI / 2 : o.face, off = o.off || 4; return { x: o.now.x + cos(out) * off, y: o.now.y + sin(out) * off, out, look: wrap(out + PI), sx: c.x + nx * .5, sy: c.y + ny * .5 }; };
  // little helpers for the tests and for people who want to look first
  function* straight(w, tip = 0) { const s = w.ship; s.gas = 1; if (!w.started) w.stage(); while (ready(w)) { s.gas = 1; s.aim = up(s) - (w.ground() > 300 ? tip * DEG : 0); yield; } s.gas = 0; return true; }
  function* leave(w) { const s = w.ship, b = W[s.body], q = later(w, 60), v = hypot(q.vx, q.vy), dv = sqrt(2 * b.mu / hypot(q.x, q.y)) * 1.012 - v; if (!(yield* burn(w, w.t + 60, q.vx / v * dv, q.vy / v * dv))) return false; const L = w.path().find(q => q.end === 'out'); if (!L) return false; yield L.t1 + 60; return true; }
  // slow down at the lowest point just enough to stay, with the top of the orbit at a moon
  function* catch_(w, id) { const s = w.ship, b = W[s.body], o = orb(w), dt = RY.untilLow(o); if (dt === Infinity) return false; const q = later(w, dt), r = hypot(q.x, q.y), v = hypot(q.vx, q.vy), top = id ? W[id].d : b.soi * .5, dv = sqrt(2 * b.mu * (1 / r - 1 / (r + top))) - v; return yield* burn(w, w.t + dt, q.vx / v * dv, q.vy / v * dv); }
  // hold a direction until you say stop
  function* hold(w, how) { const s = w.ship; for (;;) { s.aim = how === 'fore' ? atan2(s.vy, s.vx) : how === 'back' ? atan2(-s.vy, -s.vx) : how === 'up' ? up(s) : how === 'out' ? up(s) - PI / 2 : s.a; yield; } }
  // what is the next burn for a goal? {t, dx, dy} for people who fly by hand, or {wait} when there is nothing to do yet
  const into = c => c.R + c.air.top * (c.air.rho > .1 ? .5 : .55);   // (how deep to dive into the air of a world: higher up it only brushes past you)
  RY.nextBurn = (w, step) => {
    const s = w.ship, b = W[s.body], o = orb(w), tied = o.T && o.ra < (b.soi || 1e99), safe = o.rp > b.R + b.top, ask = (n, ...a) => { w.dry = []; try { const it = RY.pilot[n](w, ...a); let r, i = 0; do r = it.next(); while (!r.done && i++ < 3 && typeof r.value !== 'number'); if (r && !r.done && !w.dry.length && r.value > w.t) return { wait: r.value }; } catch (e) { if (e !== DRY) throw e; } finally { const d = w.dry; w.dry = null; w.last = d && d[0]; s.aim = null; s.gas = 0; } return w.last ? { ...w.last } : null; };
    const id = step.to || step.ring || step.down; if (!id) return null; const home = W[id].up; // a moon of another planet: go to the planet first, let it catch you, then to the moon
    if (home !== 'lantern' && id !== 'lantern' && s.body !== id && s.body !== home && b.up !== home && !w.path().some(q => q.body === id)) return RY.nextBurn(w, { ring: home });
    const steer = low => { const q = later(w, 60), f = dig(([d, e]) => abs(RY.orbit(b.mu, add(q, d, e)).rp - low) + hypot(d, e) * 40, [0, 0], [3, 3], 110), n = add(q, f.x[0], f.x[1]); return { t: w.t + 60, dx: n.vx - q.vx, dy: n.vy - q.vy }; }, inward = s.x * s.vx + s.y * s.vy < 0;
    if (s.body === id) {
      if (step.to) { if (inward && o.rp < b.R + b.top + 800 && rad(s) > b.R * 2) return steer(lowGoal(b)); const t = RY.untilLow(o); return t > 60 && t < 1e9 ? { wait: w.t + t - 20 } : null; } const dive = step.down && b.air && b.air.rho > .1; /* thin air can not stop you: go around first */ if (!tied || dive && !safe) { const low = dive ? into(b) : lowGoal(b), off = abs(o.rp - low); if (inward && rad(s) > b.R * 2.5 && off > (dive ? b.air.top * .12 : o.rp < b.R + b.top + 800 ? 0 : b.R * 2)) return steer(low); if (dive) { const t = RY.until(o, b.R + b.air.top, false); return t > 60 && t < 1e9 ? { wait: w.t + t - 25 } : null; } return ask('round', 'low'); }
      if (step.ring) { if (step.top && safe) return ask('height', step.top * 1000 + 4e3); if (!safe) return ask('round', 'high'); if (step.a && o.rp < b.R + step.a * 1000) return o.ra > b.R + step.a * 1000 + 500 ? ask('round', 'high') : ask('height', step.a * 1000 + 4e3); return null; }
      if (!safe) return null; if (b.air && b.air.rho > .1) return ask('home'); return ask('land', step.s);
    }
    const way = w.path().find(q => q.body === id); if (way) { const c = W[id], thick = step.down && c.air && c.air.rho > .1, low = thick ? into(c) : lowGoal(c); if ((way.o.rp < c.R + c.top + 1500 && !thick || !step.to && abs(way.o.rp - low) > (thick ? c.air.top * .12 : max(4e4, c.R * 1.5))) && way.t0 - w.t > 600) { const f = fix(w, id, low, 60), d = add(f.q, f.x[0], f.x[1]); if (hypot(f.x[0], f.x[1]) < 400) return { t: w.t + 60, dx: d.vx - f.q.vx, dy: d.vy - f.q.vy }; } return { wait: way.t0 + 2 }; }
    if (id === 'lantern' && b.up === id) return tied ? safe ? ask('leave') : ask('round', 'high') : { wait: w.path()[0].t1 + 2 };
    if (!tied && home === s.body) return o.rp < b.R + b.top + 800 && inward ? steer(lowGoal(b)) : ask('catch', id);
    if (!tied || s.body === 'lantern') { const c = W[id], low = step.down && c.air ? into(c) : lowGoal(c), f = fix(w, id, low, 60), d = add(f.q, f.x[0], f.x[1]); return hypot(f.x[0], f.x[1]) < 900 ? { t: w.t + 60, dx: d.vx - f.q.vx, dy: d.vy - f.q.vy } : null; }
    if (!safe) return ask('round', 'high'); const c = W[id]; if (c.up === s.body) return ask('moon', id); if (b.up === id) return ask('back'); if (c.up === b.up) return ask('planet', id); if (b.up && W[b.up].up === c.up) return ask('back', 5e4); return null;
  };
  RY.nextMeet = (w, id) => {
    const s = w.ship, o = w.stuff.find(q => q.id === id); w.place(o); const dx = o.now.x - s.x, dy = o.now.y - s.y, d = hypot(dx, dy), rx = s.vx - o.now.vx, ry = s.vy - o.now.vy, rel = hypot(rx, ry), closing = (rx * dx + ry * dy) / d;
    if (d > 2e4 || d > 5000 && rel > 60) { w.dry = []; try { const it = RY.pilot.meet(w, id); let i = 0; while (i++ < 3 && !it.next().done); } catch (e) { if (e !== DRY) throw e; } const n = w.dry[0]; w.dry = null; s.aim = null; s.gas = 0; return n || null; }
    if (d < 260) return rel < .6 ? null : { t: w.t + 12, dx: -rx, dy: -ry }; const v = clamp(d / 50, 3, 45); if (closing > v * .55 && closing / rel > .985) return { t: w.t + max(8, (d - 110) / closing), dx: -rx, dy: -ry }; return { t: w.t + 15, dx: dx / d * v - rx, dy: dy / d * v - ry };
  };
  RY.pilot = { straight, leave, catch: catch_, launch, round, height, moon, planet, back, home, land, meet, dock, hold, burn };
  RY.tools = { add, later, time, orb, lowGoal };
  if (typeof module !== 'undefined') module.exports = RY;
})();
