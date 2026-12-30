'use strict';
/* Night Swarm, part 3: what every weapon does. FIRE = weapons with a pause between shots, TICK = weapons that always work.
   w is the weapon with its numbers already worked out: w.d damage, w.n how many, w.r size, w.t time, w.p goes through, w.v speed, w.k push, w.evo evolved. */
(root => {
  const NS = root.NS, { A, G, O, TAU, WORLD, rnd, ev, each, nearest, strongest, crowd, CR, anyone, hit, hurt } = NS, SLOTS = 18;
  const { ex, ey, ekx, eky, ehp, er, esl, efz, eim, eid, eon, est, ebo } = A;
  // flying things: 1 star, 2 shot, 3 loaf, 4 pot, 5 rocket, 6 tire, 7 gust, 8 ladybug, 9 die, 10 spark, 11 shell, 12 egg
  const MAXP = 900, f32 = n => new Float32Array(n), S = NS.S = { x: f32(MAXP), y: f32(MAXP), vx: f32(MAXP), vy: f32(MAXP), r: f32(MAXP), d: f32(MAXP), t: f32(MAXP), a: f32(MAXP), b: f32(MAXP), p: new Int16Array(MAXP), k: new Uint8Array(MAXP), w: new Uint8Array(MAXP), h: new Uint32Array(MAXP * 4), n: 0 };
  const Z = NS.Z = [], later = [];   // Z: puddles, paint, cacti, holes, mines, tanks, storms
  NS.armsReset = () => { S.n = 0; Z.length = 0; later.length = 0; };
  const SAFE = [0, 0, 0, .2, 0, .0, .28, .4, 0, 0, 0, 0, .3];   // kinds that go through everybody: after a hit the enemy is safe from this weapon for so many seconds
  function shoot(k, w, x, y, a, v, r, d, t, p = 1, A1 = 0, B1 = 0) {
    if (S.n >= MAXP) return -1; const j = S.n++; S.x[j] = x; S.y[j] = y; S.vx[j] = Math.cos(a) * v; S.vy[j] = Math.sin(a) * v; S.r[j] = r; S.d[j] = d; S.t[j] = t; S.a[j] = A1; S.b[j] = B1; S.p[j] = p; S.k[j] = k; S.w[j] = w.slot; S.h.fill(0, j * 4, j * 4 + 4); return j;
  }
  function gone(j) { const l = --S.n; if (j === l) return; for (const q of ['x', 'y', 'vx', 'vy', 'r', 'd', 't', 'a', 'b', 'p', 'k', 'w']) S[q][j] = S[q][l]; for (let i = 0; i < 4; i++) S.h[j * 4 + i] = S.h[l * 4 + i]; }
  function boom(x, y, r, d, w, k = 120, look = 0) { ev('boom', x, y, r, look || NS.ARMS.indexOf(w.def) + 1); each(x, y, r, i => { const dx = ex[i] - x, dy = ey[i] - y, q = Math.sqrt(dx * dx + dy * dy) || 1; hit(i, d, w, dx / q * k, dy / q * k); }); }
  const wait = (t, f) => later.push({ t: G.t + t, f });
  const free = (i, w, s) => { const q = i * SLOTS + w.slot; if (eim[q] > G.t) return false; eim[q] = G.t + s; return true; };   // not hit by this weapon a moment ago?
  const zone = (k, w, x, y, r, d, t, tick, more) => { const z = Object.assign({ k, w, x, y, r, d, t, T: t, tick, next: .05 }, more); if (Z.length < 260) Z.push(z); return z; };
  function ray(x, y, a, len, wide, f) { const c = Math.cos(a), s = Math.sin(a), st = wide + 14; for (let q = wide; q < len; q += st) each(x + c * q, y + s * q, wide, i => f(i, c, s)); }
  const aim = (P, R, n) => { const l = nearest(P.x, P.y, R, n), out = []; for (let k = 0; k < n; k++) { const i = l[k % (l.length || 1)]; out.push(l.length ? Math.atan2(ey[i] - P.y, ex[i] - P.x) + (k >= l.length ? (rnd() - .5) * .7 : 0) : null); } return l.length ? out : null; };
  const face = P => Math.atan2(P.ly, P.lx);
  function front(P, a, R = 420) { let b = a, d = R * R; each(P.x, P.y, R, i => { const dx = ex[i] - P.x, dy = ey[i] - P.y, q = dx * dx + dy * dy; if (q < d && dx * Math.cos(a) + dy * Math.sin(a) > Math.sqrt(q) * .4) { d = q; b = Math.atan2(dy, dx); } }); return b; }   // helps aiming: the nearest enemy roughly in that direction

  const FIRE = {
    bolt(w, P) { const a = aim(P, 440, w.n); if (!a) return; for (const q of a) shoot(1, w, P.x, P.y, q, w.v * w.ps, w.r, w.d, w.t, w.p); return 1; },
    lightning(w, P) {
      let any = 0; for (let k = 0; k < w.n; k++) { const i = anyone(P.x, P.y, Math.min(330, G.hw)); if (i < 0) break; any = 1; let x = ex[i], y = ey[i]; ev('bolt', x, y, k); boom(x, y, w.r, w.d, w, w.k);
        if (w.evo) { const seen = [i]; for (let h = 0; h < 4; h++) { let b = -1, bd = 150 * 150; each(x, y, 150, j => { const q = (ex[j] - x) ** 2 + (ey[j] - y) ** 2; if (q < bd && !seen.includes(j)) { bd = q; b = j; } }); if (b < 0) break; ev('arc', x, y, ex[b], ey[b]); x = ex[b]; y = ey[b]; seen.push(b); hit(b, w.d * .7, w); } } }
      return any;
    },
    nova(w, P) { if (!nearest(P.x, P.y, w.r + 60).length) return; ev('nova', P.x, P.y, w.r); each(P.x, P.y, w.r, i => { const dx = ex[i] - P.x, dy = ey[i] - P.y, q = Math.sqrt(dx * dx + dy * dy) || 1; if (ebo[i]) esl[i] = G.t + 1; else efz[i] = Math.max(efz[i], G.t + w.t); hit(i, w.d, w, dx / q * w.k, dy / q * w.k); }); return 1; },
    rifle(w, P) { const go = off => { const a = front(P, face(P) + off); for (let k = 0; k < w.n; k++) wait(k * .05, () => shoot(2, w, P.x + Math.cos(a) * 12, P.y + Math.sin(a) * 12, a + (rnd() - .5) * .16, w.v * w.ps, w.r, w.d, w.t, w.p)); }; go(0); go(Math.PI); if (w.evo) { go(Math.PI / 2); go(-Math.PI / 2); } ev('gun', P.x, P.y); return 1; },
    bread(w, P) { const a = aim(P, 420, w.n); if (!a) return; for (const q of a) shoot(3, w, P.x, P.y, q, w.v * w.ps, w.r * (w.evo ? 1.8 : 1), w.d, w.t, 9999, w.t / 2, w.evo ? 1 : 0); ev('throw', P.x, P.y); return 1; },
    soup(w, P) { let any = 0; for (let k = 0; k < w.n; k++) { const i = anyone(P.x, P.y, 250); if (i < 0) break; any = 1; const x = ex[i] + (rnd() - .5) * 30, y = ey[i] + (rnd() - .5) * 30, d = Math.hypot(x - P.x, y - P.y), t = .32 + d / 900; shoot(4, w, P.x, P.y, Math.atan2(y - P.y, x - P.x), d / t, 8, 0, t, 1, t); } return any; },
    mines(w, P) { for (let k = 0; k < w.n; k++) zone('mine', w, P.x - P.lx * 16 + (k ? (rnd() - .5) * 90 : 0), P.y - P.ly * 16 + (k ? (rnd() - .5) * 90 : 0), w.r, w.d, w.t, 0, { arm: .3 }); ev('put', P.x, P.y); return 1; },
    tank(w, P) { for (let k = 0; k < w.n; k++) zone('tank', w, P.x + (k ? Math.cos(k * 2.1) * 46 : 0), P.y + (k ? Math.sin(k * 2.1) * 46 : 0), w.r, w.d, w.t, .55, { a: 0, n: k, P }); ev('put', P.x, P.y); return 1; },
    rocket(w, P) { if (!crowd(P.x, P.y, 330)) return; for (let k = 0; k < w.n; k++) { if (k) crowd(P.x, P.y, 330); shoot(5, w, P.x, P.y, Math.atan2(CR.y - P.y, CR.x - P.x) + (rnd() - .5) * 1.6, w.v * w.ps, 8, w.d, w.t, 1, CR.x, CR.y); } ev('rocket', P.x, P.y); return 1; },
    hammer(w, P) { for (let k = 0; k < w.n; k++) { const a = face(P) + (k === 1 ? Math.PI : k === 2 ? Math.PI / 2 : 0), c = Math.cos(a), s = Math.sin(a), x = P.x + c * w.r * .85, y = P.y + s * w.r * .85; ev('hammer', x, y, w.r, a);
        const slam = (x, y, r, d) => each(x, y, r, i => { if (!ebo[i]) efz[i] = Math.max(efz[i], G.t + .35); hit(i, d, w, c * w.k, s * w.k); }); wait(.12, () => slam(x, y, w.r, w.d));
        if (w.evo) for (let q = 1; q < 5; q++) wait(.12 + q * .08, () => { const X = x + c * q * w.r * .8, Y = y + s * q * w.r * .8; ev('boom', X, Y, w.r * .8, NS.ARMS.indexOf(w.def) + 1); slam(X, Y, w.r * .8, w.d * .6); }); } return 1; },
    tire(w, P) { const a = aim(P, 420, w.n); if (!a) return; for (const q of a) shoot(6, w, P.x, P.y, q, w.v * w.ps, w.r * (w.evo ? 1.9 : 1), w.d, w.t, 9999); return 1; },
    wind(w, P) { const a = face(P); for (let k = 0; k < w.n; k++) { const q = a + (k ? (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (w.n > 2 ? 2.1 : Math.PI) : 0); if (w.evo) zone('storm', w, P.x, P.y, w.r * 1.5, w.d * .55, 3.2, .3, { vx: Math.cos(q) * 110, vy: Math.sin(q) * 110 }); else shoot(7, w, P.x, P.y, q, w.v * w.ps, w.r, w.d, w.t, 9999); } ev('wind', P.x, P.y); return 1; },
    bugs(w, P) { for (let k = 0; k < w.n; k++) shoot(8, w, P.x, P.y, rnd() * TAU, w.v * w.ps, w.r, w.d, w.t, 9999); ev('bugs', P.x, P.y); return 1; },
    hole(w, P) { for (let k = 0; k < w.n; k++) { if (!crowd(P.x, P.y, 260)) return; zone('hole', w, CR.x, CR.y, w.r * (w.evo ? 1.5 : 1), w.d, w.t, .3); ev('hole', CR.x, CR.y); } return 1; },
    dice(w, P) { const a = aim(P, 380, w.n); if (!a) return; for (const q of a) shoot(9, w, P.x, P.y, q, w.v * w.ps, 10, w.d, w.t, 1, w.evo ? 4 + Math.floor(rnd() * 3) : 1 + Math.floor(rnd() * 6)); ev('throw', P.x, P.y); return 1; },
    thorns(w, P) { let any = 0; for (let k = 0; k < w.n; k++) { const i = anyone(P.x, P.y, 210); if (i < 0) break; any = 1; zone('cactus', w, ex[i], ey[i], w.r, w.d, w.t * (.9 + rnd() * .2), .5); } return any; },
    shot(w, P) { const seen = []; for (let k = 0; k < w.n; k++) { const i = strongest(P.x, P.y, Math.min(520, G.hw * 1.2), seen); if (i < 0) break; seen.push(i); const a = Math.atan2(ey[i] - P.y, ex[i] - P.x), done = new Set(); ev('line', P.x, P.y, a, w.r); ray(P.x, P.y, a, 800, w.r, (j, c, s) => { if (!done.has(j)) { done.add(j); hit(j, w.d, w, c * w.k, s * w.k); } }); if (w.evo) zone('line', w, P.x, P.y, w.r * 1.3, w.d * .16, 1.2, .2, { a }); } return seen.length; },
    train(w, P) { for (let k = 0; k < w.n; k++) { if (!crowd(P.x, P.y, 300)) return; const run = a => { const L = Math.hypot(G.hw, G.hh) + 260; G.movers.push({ k: 'train', w, x: CR.x - Math.cos(a) * L, y: CR.y - Math.sin(a) * L, a, v: w.v * (w.evo ? 1.8 : 1), hw: w.r, len: 250, left: L * 2 + 260, wait: .55, dF: w.d, dP: 0, slot: w.slot, push: w.k }); }; const a = Math.floor(rnd() * 8) / 8 * TAU; run(a); if (w.evo) run(a + Math.PI / 2); } ev('train', CR.x, CR.y); return 1; },
    egg(w, P) { if (!crowd(P.x, P.y, 280)) return; const a = Math.atan2(CR.y - P.y, CR.x - P.x); for (let k = 0; k < w.n; k++) shoot(12, w, P.x, P.y, a + (k ? (k % 2 ? .5 : -.5) * Math.ceil(k / 2) : 0), w.v * w.ps, w.r, w.d, w.t, 9999); return 1; },
    drum(w, P) { w.beat = (w.beat || 0) + 1; const big = w.beat % (w.evo ? 2 : 4) === 0, r = w.r * (big ? 1.55 : 1); ev('beat', P.x, P.y, r, big ? 1 : 0); each(P.x, P.y, r, i => { const dx = ex[i] - P.x, dy = ey[i] - P.y, q = Math.sqrt(dx * dx + dy * dy) || 1, k = w.k * (big ? 3 : 1); hit(i, w.d * (big ? 2.8 : 1), w, dx / q * k, dy / q * k); }); return 1; },
  };

  const TICK = {
    blades(w, P, dt) { w.a = (w.a + w.v * dt) % TAU; const size = 13 * w.r / 62; for (let ring = 0; ring < (w.evo ? 2 : 1); ring++) for (let k = 0; k < w.n; k++) { const a = (ring ? -w.a * .8 : w.a) + k / w.n * TAU, R = w.r * (ring ? 1.75 : 1); each(P.x + Math.cos(a) * R, P.y + Math.sin(a) * R, size, i => { if (free(i, w, .4)) hit(i, w.d, w, Math.cos(a) * w.k, Math.sin(a) * w.k); }); } },
    aura(w, P, dt) { w.R = w.r * (w.evo ? 1.45 : 1); if ((w.a += dt) < .4) return; w.a = 0; w.healed = 0; each(P.x, P.y, w.R, i => { esl[i] = G.t + .5; hit(i, w.d, w); }); },
    beam(w, P, dt) { w.a = (w.a + w.v * dt) % TAU; const n = w.n + (w.evo ? 1 : 0), L = w.evo ? Math.hypot(G.hw, G.hh) : w.r; for (let k = 0; k < n; k++) ray(P.x, P.y, w.a + k / n * TAU, L, 12, (i, c, s) => { if (free(i, w, .3)) hit(i, w.d, w, c * w.k, s * w.k); }); },
    drone(w, P, dt) {
      while (w.list.length < w.n) w.list.push({ x: P.x, y: P.y, tg: -1, id: 0, z: rnd() * .2 }); w.list.length = Math.min(w.list.length, w.n); w.a += dt;
      w.list.forEach((q, k) => { let ok = q.tg >= 0 && eon[q.tg] && eid[q.tg] === q.id && est[q.tg] !== 9 && Math.hypot(ex[q.tg] - P.x, ey[q.tg] - P.y) < w.r * 1.25;
        if (!ok && (G.tick + k * 3) % 6 === 0) { q.tg = strongest(P.x, P.y, w.r, w.list.map(o => o.tg)); if (q.tg >= 0) { q.id = eid[q.tg]; ok = true; } }
        const a = w.a * 1.6 + k * 2.1, tx = ok ? ex[q.tg] + Math.cos(a) * 34 : P.x + Math.cos(a) * 44, ty = ok ? ey[q.tg] + Math.sin(a) * 26 - 16 : P.y + Math.sin(a) * 30 - 14, d = Math.hypot(tx - q.x, ty - q.y) || 1, m = Math.min(d, 300 * dt); q.x += (tx - q.x) / d * m; q.y += (ty - q.y) / d * m;
        if ((q.z -= dt) <= 0) { q.z = .2; if (ok && d < 90) { const i = q.tg, x = ex[i], y = ey[i]; ev('zap', q.x, q.y, x, y); each(x, y, 20 * w.r / 230, j => { if (j !== i) hit(j, w.d * .7, w); }); hit(i, w.d, w); if (w.evo) { let c = 0; each(x, y, 90, j => { if (j !== i && c < 3) { c++; ev('zap', x, y, ex[j], ey[j]); hit(j, w.d * .8, w); } }); } } } });
    },
    anchor(w, P, dt) {
      const n = w.n + (w.evo ? 1 : 0), L = w.v; while (w.list.length < n) w.list.push({ x: P.x + 40 * (w.list.length % 2 ? -1 : 1), y: P.y, vx: 0, vy: 0 });
      w.list.forEach((q, k) => { const dx = q.x - P.x, dy = q.y - P.y, d = Math.hypot(dx, dy) || 1, dir = k % 2 ? -1 : 1, push = w.evo ? 900 : 560; q.vx += (-dy / d * dir * push - dx * 1.4) * dt; q.vy += (dx / d * dir * push - dy * 1.4) * dt; const f = 1 - 1.5 * dt; q.vx *= f; q.vy *= f; q.x += q.vx * dt; q.y += q.vy * dt;
        const X = q.x - P.x, Y = q.y - P.y, D = Math.hypot(X, Y) || 1; if (D > L) { q.x = P.x + X / D * L; q.y = P.y + Y / D * L; const out = (q.vx * X + q.vy * Y) / D; if (out > 0) { q.vx -= X / D * out; q.vy -= Y / D * out; } }
        const v = Math.hypot(q.vx, q.vy), g = Math.max(.55, Math.min(2, v / 260)); q.g = g; each(q.x, q.y, w.r * (w.evo ? 1.4 : 1), i => { if (free(i, w, .38)) hit(i, w.d * g, w, q.vx / (v || 1) * w.k, q.vy / (v || 1) * w.k); }); });
    },
    paint(w, P, dt) { const still = Math.hypot(P.vx, P.vy) < 20; if ((w.a -= dt) > 0) return; w.a = still ? .5 : .14; zone('paint', w, P.x + (rnd() - .5) * 8, P.y + 8 + (rnd() - .5) * 8, w.r * (w.evo ? 1.5 : 1), w.d, w.t * (w.evo ? 1.4 : 1), .4, { c: Math.floor(G.tick / 9) % 6 }); },
  };

  // ---------- When something pops: evolved weapons and the enemy's own surprise ----------
  let splinters = 0;
  NS.onPop = (i, w, T, x, y) => {
    NS.foePop(i, T, x, y); if (!w) return; const id = w.def.id;
    if (id === 'bugs' && w.evo && S.n < 700) { let c = 0; for (let j = 0; j < S.n; j++) if (S.k[j] === 8) c++; if (c < 42) shoot(8, w, x, y, rnd() * TAU, w.v, w.r, w.d, w.t * .7, 9999); }
    for (const q of w.P.arms) if (q.evo) { if (q.def.id === 'aura' && q.healed < 1.2 && Math.hypot(x - w.P.x, y - w.P.y) < q.R) { q.healed += .3; NS.heal(w.P, .3); } else if (q.def.id === 'nova' && efz[i] > G.t && splinters < 6) { splinters++; wait(.05, () => { ev('ice', x, y); each(x, y, 52, j => hit(j, q.d * .4, q)); }); } }
  };

  NS.armsStep = dt => {
    splinters = 0;
    for (const P of G.pl) if (!P.down) for (const w of P.arms) { const id = w.def.id; if (TICK[id]) TICK[id](w, P, dt); else if ((w.cool -= dt) <= 0) w.cool = FIRE[id](w, P) ? w.cd : .12; }
    for (let k = later.length - 1; k >= 0; k--) if (later[k].t <= G.t) { const f = later[k].f; later.splice(k, 1); f(); }
    // flying things
    for (let j = S.n - 1; j >= 0; j--) {
      if (j >= S.n) continue; const k = S.k[j], w = G.arms[S.w[j]], P = w.P; S.t[j] -= dt;
      if (k === 3) { if (S.a[j] > 0 && (S.a[j] -= dt) <= 0) { S.a[j] = 0; } if (S.a[j] <= 0) { const dx = P.x - S.x[j], dy = P.y - S.y[j], d = Math.hypot(dx, dy) || 1, v = w.v * w.ps * 1.15; S.vx[j] += (dx / d * v - S.vx[j]) * .12; S.vy[j] += (dy / d * v - S.vy[j]) * .12; if (S.t[j] < .3) S.t[j] = .3; if (d < 22) { if (S.b[j] > 0) { S.b[j]--; const a = Math.atan2(S.vy[j], S.vx[j]) + .6; S.vx[j] = Math.cos(a) * w.v; S.vy[j] = Math.sin(a) * w.v; S.a[j] = w.t / 2; S.t[j] = w.t; } else { gone(j); continue; } } } }
      else if (k === 5) { const a = Math.atan2(S.b[j] - S.y[j], S.a[j] - S.x[j]), v = Math.hypot(S.vx[j], S.vy[j]) + 300 * dt; S.vx[j] += (Math.cos(a) * v - S.vx[j]) * .1; S.vy[j] += (Math.sin(a) * v - S.vy[j]) * .1; if (Math.hypot(S.a[j] - S.x[j], S.b[j] - S.y[j]) < 14) S.t[j] = 0; }
      else if (k === 6) { const X = S.x[j] - G.cx, Y = S.y[j] - G.cy, sp = w.evo ? 1.06 : 1; if (Math.abs(X) > G.hw - 8 && X * S.vx[j] > 0) S.vx[j] *= -sp; if (Math.abs(Y) > G.hh - 8 && Y * S.vy[j] > 0) S.vy[j] *= -sp; }
      else if (k === 7) S.r[j] = Math.min(w.r * 1.6, S.r[j] + w.r * dt);
      else if (k === 8) { if ((S.a[j] -= dt) <= 0) { S.a[j] = .22 + rnd() * .1; const l = nearest(S.x[j], S.y[j], 210, 3); S.b[j] = l.length ? l[Math.floor(rnd() * l.length)] + 1 : 0; } const T = S.b[j] - 1, on = T >= 0 && eon[T], tx = on ? ex[T] : P.x + Math.cos(j + G.t) * 60, ty = on ? ey[T] : P.y + Math.sin(j + G.t) * 60, d = Math.hypot(tx - S.x[j], ty - S.y[j]) || 1, v = w.v * w.ps; S.vx[j] += ((tx - S.x[j]) / d * v - S.vx[j]) * .11; S.vy[j] += ((ty - S.y[j]) / d * v - S.vy[j]) * .11; }
      S.x[j] += S.vx[j] * dt; S.y[j] += S.vy[j] * dt; const x = S.x[j], y = S.y[j];
      if (k !== 4) {
        let end = false; const safe = SAFE[k];
        each(x, y, S.r[j], i => {
          if (end) return; const v = Math.hypot(S.vx[j], S.vy[j]) || 1, kx = S.vx[j] / v * w.k, ky = S.vy[j] / v * w.k;
          if (k === 8) { if (S.h[j * 4] > G.tick) return; S.h[j * 4] = G.tick + 14; hit(i, S.d[j], w, kx, ky); const a = rnd() * TAU; S.vx[j] = Math.cos(a) * w.v; S.vy[j] = Math.sin(a) * w.v; end = true; return; }
          if (safe) { if (!free(i, w, safe)) return; } else { for (let q = 0; q < 4; q++) if (S.h[j * 4 + q] === eid[i]) return; S.h[j * 4 + (S.p[j] & 3)] = eid[i]; }
          if (k === 5 || k === 11) { S.t[j] = 0; end = true; return; }
          if (k === 9) { const f = S.a[j]; hit(i, S.d[j] * f, w, kx, ky); ev('die', x, y, f); if (f === 6) { boom(x, y, w.r, S.d[j] * 4, w); if (w.evo && rnd() < .06) NS.drop(2, x, y, 1); } }
          else hit(i, S.d[j], w, kx, ky);
          if (k === 1 && w.evo) for (let q = 0; q < 3; q++) shoot(10, w, x, y, rnd() * TAU, 300, 6, S.d[j] * .5, .35, 1);
          if (k === 6) { let a = rnd() * TAU; const l = nearest(x, y, 190, 4), o = l.length > 1 ? l[1 + Math.floor(rnd() * (l.length - 1))] : -1; if (o >= 0) a = Math.atan2(ey[o] - y, ex[o] - x); const V = Math.min(700, v * (w.evo ? 1.05 : 1)); S.vx[j] = Math.cos(a) * V; S.vy[j] = Math.sin(a) * V; end = true; }
          if (k === 12) { S.r[j] = Math.min(w.r * 2.6, S.r[j] + .7); S.d[j] *= 1.012; }
          if (--S.p[j] <= 0) { S.t[j] = 0; end = true; }
        });
      }
      if (S.t[j] <= 0) {
        const d = S.d[j], r = S.r[j]; gone(j);
        if (k === 4) { zone('soup', w, x, y, w.r, w.d, w.t, .4); ev('splash', x, y); } else if (k === 11) boom(x, y, w.r, d, w, w.k);
        else if (k === 5) { boom(x, y, w.r, d, w, w.k); if (w.evo) for (let q = 0; q < 6; q++) shoot(10, w, x, y, q / 6 * TAU + rnd(), 330, 7, d * .45, .4, 2); }
        else if (k === 12) { boom(x, y, r * 3.4, d * 3, w, 260); if (w.evo) zone('fire', w, x, y, r * 3.6, d * .5, 3, .35); }
      }
    }
    // things that stay on the ground
    for (let q = Z.length - 1; q >= 0; q--) {
      const z = Z[q], w = z.w; z.t -= dt; let dead = z.t <= 0;
      if (z.k === 'mine') { if (z.arm > 0) z.arm -= dt; else { let on = false; each(z.x, z.y, z.mini ? 14 : 20, i => { on = true; }); if (on) { dead = true; boom(z.x, z.y, z.r, z.d, w, w.k); if (w.evo && !z.mini) for (let k = 0; k < 3; k++) { const a = rnd() * TAU, R = 40 + rnd() * 40; zone('mine', w, z.x + Math.cos(a) * R, z.y + Math.sin(a) * R, z.r * .65, z.d * .5, 5, 0, { arm: .35, mini: 1 }); } } } }
      else if (z.k === 'tank') { const P = z.P; if (w.evo) { const a = z.n * 2.1 + 1, tx = P.x + Math.cos(a) * 62, ty = P.y + Math.sin(a) * 50; z.x += (tx - z.x) * 2.6 * dt; z.y += (ty - z.y) * 2.6 * dt; } if ((z.next -= dt) <= 0) { const l = nearest(z.x, z.y, 280, 1); if (l.length) { z.next = z.tick; z.a = Math.atan2(ey[l[0]] - z.y, ex[l[0]] - z.x); shoot(11, w, z.x, z.y, z.a, w.v * w.ps, 7, w.d, .8, 1); ev('tank', z.x, z.y); } else z.next = .15; } }
      else {
        if (z.k === 'hole' || z.k === 'storm') { const R = z.r * (z.k === 'storm' ? 1.6 : 1.25), pow = z.k === 'storm' ? 900 : 1500; each(z.x, z.y, R, i => { if (ebo[i]) return; const dx = z.x - ex[i], dy = z.y - ey[i], d = Math.sqrt(dx * dx + dy * dy) || 1, f = pow * dt * (d < 16 ? .2 : 1); ekx[i] += (dx / d - (z.k === 'storm' ? dy / d : dy / d * .5)) * f; eky[i] += (dy / d + (z.k === 'storm' ? dx / d : dx / d * .5)) * f; }); if (z.k === 'storm') { z.x += z.vx * dt; z.y += z.vy * dt; for (let o = 0; o < O.n; o++) if (O.k[o] < 3 && Math.abs(O.x[o] - z.x) < R && Math.abs(O.y[o] - z.y) < R && !O.s[o]) O.s[o] = 200; } }
        if ((z.next -= dt) <= 0) { z.next += z.tick; if (z.k === 'line') ray(z.x, z.y, z.a, 800, z.r, i => { if (free(i, w, .15)) hit(i, z.d, w); }); else each(z.x, z.y, z.r, i => { if (z.k === 'cactus') esl[i] = G.t + .6; if ((z.k === 'paint' || z.k === 'soup' || z.k === 'fire') && !free(i, w, .36)) return; hit(i, z.d, w); }); }
        if (dead && w.evo) { if (z.k === 'soup') boom(z.x, z.y, z.r * 1.35, z.d * 5, w, 160); else if (z.k === 'hole') boom(z.x, z.y, z.r * 1.3, z.d * 9, w, 420); else if (z.k === 'cactus') for (let k = 0; k < 8; k++) shoot(10, w, z.x, z.y, k / 8 * TAU, 320, 6, z.d * 1.6, .55, 2); }
      }
      if (dead) { Z[q] = Z[Z.length - 1]; Z.pop(); }
    }
    // things that rush across the screen: the ghost train, planes and cars
    for (let q = G.movers.length - 1; q >= 0; q--) {
      const m = G.movers[q]; if (m.wait > 0) { m.wait -= dt; if (m.wait <= 0) ev(m.k === 'train' ? 'rush' : 'mover', m.x, m.y); continue; }
      const c = Math.cos(m.a), s = Math.sin(m.a), st = m.v * dt; m.x += c * st; m.y += s * st; m.left -= st; if (m.left <= 0) { G.movers.splice(q, 1); continue; }
      for (let b = 0; b < m.len; b += m.hw * 1.3) each(m.x - c * b, m.y - s * b, m.hw, i => { const n = i * SLOTS + (m.w ? m.slot : WORLD); if (eim[n] > G.t) return; eim[n] = G.t + .3; const side = (ex[i] - m.x) * -s + (ey[i] - m.y) * c > 0 ? 1 : -1; hit(i, m.dF, m.w || null, (c * .5 - s * side) * (m.push || 300), (s * .5 + c * side) * (m.push || 300)); });
      if (m.dP) for (const P of G.pl) { const dx = P.x - m.x, dy = P.y - m.y, al = -(dx * c + dy * s), si = Math.abs(-dx * s + dy * c); if (al > -14 && al < m.len && si < m.hw + 8) hurt(P, m.dP, m.k === 'car' ? 'A robot car' : 'A landing plane'); }
    }
  };
  Object.assign(NS, { shoot, zone, boom, later: wait });
})(typeof window !== 'undefined' ? window : globalThis);
