'use strict';
/* Night Swarm, part 4: the other side. Who comes when, how enemies move, the bosses, what the maps do, crates, shrines and small jobs. */
(root => {
  const NS = root.NS, { A, G, O, TAU, WORLD, FOES, BOSSES, rnd, ev, each, hit, hurt, block, drop } = NS, SLOTS = 18, MAXE = A.MAXE;
  const { ex, ey, ekx, eky, edx, edy, ehp, emax, er, esp, edm, exp, efl, esl, efz, ebu, etm, est, eon, ety, eel, ebo, eid, eim, gh, gn, GW, CELL } = A;
  const AI = { walk: 0, weave: 1, charge: 2, shoot: 3, bomb: 4, jump: 5, ghost: 6, dig: 7, nest: 8, thief: 9, fly: 10, heal: 11 }, aiOf = FOES.map(f => AI[f.ai]);
  // enemy shots: always red with a white heart, so you can tell them from yours
  const MAXB = 480, f32 = n => new Float32Array(n), L = NS.L = { x: f32(MAXB), y: f32(MAXB), vx: f32(MAXB), vy: f32(MAXB), r: f32(MAXB), d: f32(MAXB), t: f32(MAXB), n: 0, by: [] };
  function bullet(x, y, a, v, r, d, t, by) { if (L.n >= MAXB) return; const j = L.n++; L.x[j] = x; L.y[j] = y; L.vx[j] = Math.cos(a) * v; L.vy[j] = Math.sin(a) * v; L.r[j] = r; L.d[j] = d; L.t[j] = t; L.by[j] = by; }
  const BT = [];   // timed boss actions
  NS.foesReset = () => { L.n = 0; BT.length = 0; }; NS.foesClear = () => { L.n = 0; BT.length = 0; G.warns.length = 0; G.movers = G.movers.filter(m => m.w); };

  // ---------- Bringing enemies in ----------
  // ✏️ EDIT: how tough they are after some minutes, how many there are at the same time, how fast new ones come
  const tough = t => { const m = t / 60, e = Math.max(0, m - 10); return (1 + m * .4 + m * m * .05) * Math.pow(1.22, Math.min(e, 40)); };
  const many = t => { const m = t / 60; return 9 + 9 * m + 3.4 * m * m; };
  const rate = t => 1.7 + t / 60 * 2.3;
  let SX = 0, SY = 0;
  function edge(out = 30, a = rnd() * TAU) { const c = Math.cos(a), s = Math.sin(a), k = Math.min((G.hw + out) / Math.max(1e-6, Math.abs(c)), (G.hh + out) / Math.max(1e-6, Math.abs(s))); SX = G.cx + c * k; SY = G.cy + s * k; }
  function spawn(ty, x, y, o = {}) {
    if (!NS.free.length || (G.nE > 1200 && !o.boss)) return -1; const i = NS.free.pop(), T = FOES[ty], big = o.chief ? 1.55 : G.twist === 'giant' ? 1.3 : 1, st = G.step;
    eon[i] = 1; ety[i] = ty; ex[i] = x; ey[i] = y; ekx[i] = eky[i] = 0; eid[i] = G.serial++; er[i] = T.r * big * (o.small ? .65 : 1);
    ehp[i] = emax[i] = T.hp * tough(G.t) * st.hp * G.mh * (o.chief ? 9 : 1) * (o.small ? .4 : 1) * (G.twist === 'giant' ? 2.2 : G.twist === 'swarm' ? .5 : 1) * (o.hp || 1);
    esp[i] = T.sp * (.9 + rnd() * .2) * st.sp * (G.twist === 'rush' ? 1.25 : 1) * (1 + Math.min(.3, G.t / 3000)) * (o.chief ? 1.05 : 1); edm[i] = T.dmg * (1 + G.t / 900) * (o.chief ? 1.5 : 1); exp[i] = T.xp * (o.chief ? 5 : 1) * (o.small ? .4 : 1);
    efl[i] = esl[i] = efz[i] = ebu[i] = 0; est[i] = 0; etm[i] = .4 + rnd() * 2; eel[i] = o.chief ? 1 : 0; ebo[i] = 0; edx[i] = G.cx > x ? 1 : -1; edy[i] = 0; eim.fill(0, i * SLOTS, i * SLOTS + SLOTS); if (i >= G.hi) G.hi = i + 1; G.nE++;
    if (T.ai === 'fly') { const a = Math.atan2(G.cy + (rnd() - .5) * 160 - y, G.cx + (rnd() - .5) * 160 - x); edx[i] = Math.cos(a); edy[i] = Math.sin(a); }
    return i;
  }
  NS.spawn = spawn;
  function pick(maxHp = 999) { const t = G.t; let s = 0; const w = f => t < f[1] || FOES[f[0]].hp > maxHp ? 0 : f[2] * (FOES[f[0]].xp < 2 ? Math.max(.35, 1 - t / 700) : 1); for (const f of G.map.foes) s += w(f); let r = rnd() * s; for (const f of G.map.foes) if ((r -= w(f)) < 0) return f[0]; return G.map.foes[0][0]; }
  function director(dt) {
    const t = G.t, st = G.step, cn = st.count * (G.twist === 'giant' ? .5 : G.twist === 'swarm' ? 1.9 : 1) * (G.bosses.length ? .6 : 1), goal = Math.min(1150, many(t) * cn);
    G.spawnAcc = Math.min(6, G.spawnAcc + Math.min(34, rate(t) * cn) * dt); while (G.spawnAcc >= 1) { G.spawnAcc--; if (G.nE < goal) { edge(); spawn(pick(), SX, SY); } }
    if (t >= G.nextWave) {   // every 45 seconds something special: a ring, a stream or a pack
      G.nextWave += 45; const k = G.wave++ % 3, m = t / 60, n = Math.round((12 + m * 5) * Math.min(2, cn)), ty = pick(60), R = Math.min(G.hw, G.hh) + 60;
      if (k === 0) { for (let i = 0; i < n; i++) { const a = i / n * TAU; spawn(ty, G.cx + Math.cos(a) * Math.max(R, 330), G.cy + Math.sin(a) * Math.max(R, 330)); } ev('wave', 0, 0, 0); }
      else if (k === 1) { edge(60); const x = SX, y = SY; for (let i = 0; i < n * 1.3; i++) spawn(G.map.foes[G.wave % 2][0], x + (rnd() - .5) * 190, y + (rnd() - .5) * 190); ev('wave', 0, 0, 1); }
      else { const a = rnd() * TAU; for (let i = 0; i < n; i++) { edge(40, a + (rnd() - .5) * .9); spawn(ty, SX + (rnd() - .5) * 60, SY + (rnd() - .5) * 60); } edge(40, a + Math.PI); const X = SX, Y = SY; for (let i = 0; i < n * .5; i++) spawn(ty, X + (rnd() - .5) * 160, Y + (rnd() - .5) * 160); ev('wave', 0, 0, 2); }
    }
    if (t >= G.nextChief) { G.nextChief += 78 / (st.chiefs || 1); edge(50); const c = spawn(pick(200), SX, SY, { chief: 1 }); if (c >= 0) ev('chiefin', SX, SY, ety[c]); }
    const due = G.bossAt === 0 && t >= 300 ? G.map.boss[0] : G.bossAt === 1 && t >= 540 ? G.map.boss[1] : G.endless && t >= NS.DAWN + (G.bossAt - 1) * 120 ? BOSSES[Math.floor(rnd() * BOSSES.length)].id : null;
    if (due) { G.bossAt++; boss(due); if (st.pairs) boss(due, 1); }
    if (t >= G.nextCrate && G.crates.length < 5) { G.nextCrate += (20 + rnd() * 10) / (1 + G.pl[0].s.luck * .6); edge(60 + rnd() * 120); block(SX, SY, 18); const [x, y] = NS.pushed(); G.crates.push({ x, y }); }
    if (G.twist === 'gift' && t >= G.nextGift) { G.nextGift += 90; edge(-60); drop(7, SX, SY, 1); ev('job', SX, SY, 9); }
    if (t >= G.nextSpot) { G.nextSpot += 75; edge(140); block(SX, SY, 60); const [x, y] = NS.pushed(); G.spots = G.spots.filter(s => !s.used && Math.hypot(s.x - G.cx, s.y - G.cy) < 1500).slice(-2); G.spots.push({ k: ['forge', 'well', 'bell', 'magnet'][Math.floor(rnd() * 4)], x, y, r: 46, p: 0, used: false }); }
    if (t >= G.nextJob && !G.job && !G.bosses.length) job(['tower', 'lamps', 'cells', 'thief'][Math.floor(rnd() * 4)]);
  }

  // ---------- Small jobs and shrines ----------
  function job(k) {
    const J = { k, t: k === 'thief' ? 45 : 80, T: 80, n: 0, need: 1, pts: [], r: 84, p: 0 }, far = (d, a) => { const x = G.cx + Math.cos(a) * d, y = G.cy + Math.sin(a) * d; block(x, y, 40); const [X, Y] = NS.pushed(); return { x: X, y: Y, on: false }; }, a0 = rnd() * TAU;
    if (k === 'tower') J.pts.push(far(360, a0)); else if (k === 'lamps') { J.need = 3; for (let i = 0; i < 3; i++) J.pts.push(far(330 + rnd() * 120, a0 + i * TAU / 3)); }
    else if (k === 'cells') { J.need = 5; for (let i = 0; i < 5; i++) { const q = far(230 + rnd() * 190, a0 + i * TAU / 5); drop(8, q.x, q.y, 1); J.pts.push(q); } }
    else { edge(-40, a0); const i = spawn(NS.foe('vacuum'), SX, SY, { hp: 7 }); if (i < 0) return; J.i = i; J.id = eid[i]; eel[i] = 2; est[i] = 0; J.pts.push({ x: SX, y: SY }); }
    G.job = J; G.nextJob = G.t + 135; ev('job', J.pts[0].x, J.pts[0].y, ['tower', 'lamps', 'cells', 'thief'].indexOf(k));
  }
  function jobs(dt) {
    const J = G.job; if (J) {
      J.t -= dt; const near = (p, r) => G.pl.some(P => !P.down && Math.hypot(P.x - p.x, P.y - p.y) < r);
      if (J.k === 'tower') { const on = near(J.pts[0], J.r); J.p = Math.max(0, Math.min(1, J.p + (on ? dt / 15 : -dt / 40))); J.n = J.p >= 1 ? 1 : 0; if (on) J.t = Math.max(J.t, 4); }
      else if (J.k === 'lamps') { for (const p of J.pts) if (!p.on && near(p, 34)) { p.on = true; J.n++; ev('lamp', p.x, p.y); } }
      else if (J.k === 'cells') { J.pts = J.pts.slice(0, 5); }
      else { if (eon[J.i] && eid[J.i] === J.id) { J.pts[0].x = ex[J.i]; J.pts[0].y = ey[J.i]; } else J.n = 1; }
      if (J.n >= J.need) { const q = J.k === 'tower' || J.k === 'thief' ? J.pts[0] : G.pl.find(p => !p.down) || G.pl[0]; G.job = null; G.jobs++; G.coins += 10 * G.step.coins; drop(7, q.x, q.y - 30, 1); ev('jobdone', q.x, q.y); }
      else if (J.t <= 0) { if (J.k === 'thief' && eon[J.i] && eid[J.i] === J.id) { eon[J.i] = 0; NS.free.push(J.i); G.nE--; } if (J.k === 'cells') for (let j = O.n - 1; j >= 0; j--) if (O.k[j] === 8) { O.k[j] = 1; } G.job = null; ev('jobgone'); }
    }
    for (const s of G.spots) if (!s.used) { const P = G.pl.find(p => !p.down && Math.hypot(p.x - s.x, p.y - s.y) < s.r); s.p = Math.max(0, s.p + (P ? dt / 1.6 : -dt / 2)); if (P && s.p >= 1) { s.used = true; ev('spot', s.x, s.y, ['forge', 'well', 'bell', 'magnet'].indexOf(s.k));
      if (s.k === 'forge') for (const q of G.pl) { q.rage = 20; NS.refresh(q); } else if (s.k === 'well') for (const q of G.pl) NS.heal(q, q.maxHp * .5); else if (s.k === 'magnet') { for (let j = 0; j < O.n; j++) if (O.k[j] < 3) O.s[j] = 220; }
      else for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + rnd(); spawn(pick(200), s.x + Math.cos(a) * 260, s.y + Math.sin(a) * 260, { chief: 1 }); } } }
    for (let i = G.crates.length - 1; i >= 0; i--) { const c = G.crates[i], P = G.pl.find(p => !p.down && Math.hypot(p.x - c.x, p.y - c.y) < 30); if (P) { G.crates.splice(i, 1); ev('crate', c.x, c.y); const r = rnd(); if (r < .3) { for (let k = 0; k < 5; k++) drop(2, c.x + (rnd() - .5) * 70, c.y + (rnd() - .5) * 70, 1); } else if (r < .58) drop(3, c.x, c.y - 24, 30); else if (r < .74) drop(4, c.x, c.y - 24, 1); else if (r < .88) drop(5, c.x, c.y - 24, 1); else drop(6, c.x, c.y - 24, 1); } else if (Math.abs(c.x - G.cx) > 1100 || Math.abs(c.y - G.cy) > 1100) G.crates.splice(i, 1); }
  }

  // ---------- What pops can leave something behind ----------
  NS.foePop = (i, T, x, y) => {
    if (T.split && er[i] > T.r * .8) for (let k = 0; k < T.split; k++) spawn(ety[i], x + (rnd() - .5) * 24, y + (rnd() - .5) * 24, { small: 1 });
    if (T.spikes) for (let k = 0; k < T.spikes; k++) bullet(x, y, k / T.spikes * TAU, 130, 5, 7, 1.1, T.name);
    if (T.cloud) G.cloud.push({ k: 'spore', x, y, r: 34, t: 3.5 });
  };

  // ---------- Red shapes on the ground: what is about to hit there ----------
  const warnC = (x, y, r, t, d, by, o) => G.warns.push(Object.assign({ k: 'c', x, y, r, t, T: t, d, by }, o)), warnL = (x, y, a, len, w, t, d, by, o) => G.warns.push(Object.assign({ k: 'l', x, y, a, len, w, t, T: t, d, by }, o));
  function warns(dt) {
    for (let q = G.warns.length - 1; q >= 0; q--) {
      const w = G.warns[q]; if (w.at) { const P = w.at; w.x += (P.x - w.x) * .12; w.y += (P.y - w.y) * .12; if (w.t < .45) w.at = null; } if ((w.t -= dt) > 0) continue; G.warns.splice(q, 1);
      if (w.k === 'c') { if (!w.quiet) ev('slam', w.x, w.y, w.r); if (w.d) for (const P of G.pl) if (Math.hypot(P.x - w.x, P.y - w.y) < w.r + 6) hurt(P, w.d, w.by); if (w.foe) each(w.x, w.y, w.r, i => { if (!ebo[i]) hit(i, w.foe, null, (ex[i] - w.x) * 4, (ey[i] - w.y) * 4); }); }
      else { const c = Math.cos(w.a), s = Math.sin(w.a); if (!w.quiet) ev('ray', w.x, w.y, w.a, w.len); if (w.d) for (const P of G.pl) { const dx = P.x - w.x, dy = P.y - w.y, al = dx * c + dy * s; if (al > -8 && al < w.len + 8 && Math.abs(-dx * s + dy * c) < w.w + 8) hurt(P, w.d, w.by); } }
      if (w.f) w.f(w);
    }
  }

  // ---------- Bosses ----------
  function boss(id, second = 0) {
    const D = BOSSES.find(b => b.id === id); edge(60); const i = spawn(0, SX, SY, { boss: 1 }); if (i < 0) return;
    const late = Math.max(1, tough(G.t) / tough(NS.MAPS.some(m => m.boss[1] === id) ? 540 : 300)); ehp[i] = emax[i] = D.hp * G.step.hp * G.mh * late * (second ? .7 : 1); er[i] = D.r; esp[i] = D.sp * G.step.sp; edm[i] = D.dmg; exp[i] = 60; ebo[i] = BOSSES.indexOf(D) + 1; est[i] = 0;
    G.bosses.push({ i, id: eid[i], D, m: 0, t: 2.2, hold: 0, dvx: 0, dvy: 0, dash: 0 }); if (!second) ev('boss', SX, SY, ebo[i] - 1);
  }
  NS.bossDown = i => {
    const q = G.bosses.findIndex(b => b.i === i); if (q < 0) return; const b = G.bosses[q], x = ex[i], y = ey[i]; G.bosses.splice(q, 1); G.bossBy[b.D.id] = (G.bossBy[b.D.id] || 0) + 1; for (let k = BT.length - 1; k >= 0; k--) if (BT[k].b === b) BT.splice(k, 1);
    ev('bossdown', x, y, NS.BOSSES.indexOf(b.D)); drop(7, x, y, 1); for (let k = 0; k < 14; k++) { const a = rnd() * TAU, d = 20 + rnd() * 70; drop(2, x + Math.cos(a) * d, y + Math.sin(a) * d, 1); } for (let k = 0; k < 10; k++) { const a = rnd() * TAU, d = 30 + rnd() * 90; drop(1, x + Math.cos(a) * d, y + Math.sin(a) * d, 8); } drop(3, x + 30, y, 40);
    G.warns = G.warns.filter(w => w.b !== b); if (!G.bosses.length) { L.n = 0; for (let j = 0; j < G.hi; j++) if (eon[j] && !ebo[j] && !eel[j] && j !== i && Math.abs(ex[j] - G.cx) < G.hw + 40 && Math.abs(ey[j] - G.cy) < G.hh + 40) hit(j, 1e6, null); }
  };
  const at = (b, t, f) => BT.push({ b, t: G.t + t, f });
  const near = i => { let P = G.pl[0], d = 1e9; for (const q of G.pl) if (!q.down) { const e = (q.x - ex[i]) ** 2 + (q.y - ey[i]) ** 2; if (e < d) { d = e; P = q; } } return P; };
  const MOVES = {   // every move says how long it takes; soft = first night: a bit more time to react
    slam(b, soft) { const i = b.i, w = .95 * soft; b.hold = w + .2; warnC(ex[i], ey[i], 122, w, b.D.dmg, b.D.name, { b }); at(b, w, () => { for (let k = 0; k < 12; k++) bullet(ex[i], ey[i], k / 12 * TAU, 140, 7, 10, 3, b.D.name); }); return w + 1.6; },
    charge(b, soft) { const i = b.i, w = .8 * soft; b.hold = w; const P = near(i), a = Math.atan2(P.y - ey[i], P.x - ex[i]); warnL(ex[i], ey[i], a, 430, b.D.r * .8, w, 0, '', { b, quiet: 1 }); at(b, w, () => { b.dash = .72; b.dvx = Math.cos(a) * 560; b.dvy = Math.sin(a) * 560; ev('dash', ex[i], ey[i]); }); return w + 1.9; },
    fan(b, soft) { const i = b.i; b.hold = 1.6; for (let v = 0; v < 3; v++) at(b, .5 * soft + v * .42, () => { const P = near(i), a = Math.atan2(P.y - ey[i], P.x - ex[i]); for (let k = -2; k <= 2; k++) bullet(ex[i], ey[i], a + k * .24 + (v % 2 ? .12 : 0), 165, 7, 11, 3.5, b.D.name); ev('spit', ex[i], ey[i]); }); return 2.7; },
    spiral(b) { const i = b.i, dir = rnd() < .5 ? 1 : -1, a0 = rnd() * TAU; b.hold = 3; for (let v = 0; v < 26; v++) at(b, .5 + v * .095, () => { for (let q = 0; q < 3; q++) bullet(ex[i], ey[i], a0 + dir * v * .19 + q * TAU / 3, 125, 6, 10, 4, b.D.name); if (v % 4 === 0) ev('spit', ex[i], ey[i]); }); return 4; },
    rain(b, soft) { const i = b.i; for (let v = 0; v < 9; v++) at(b, .15 + v * .26, () => { const P = near(i), lead = v % 3 === 2 ? .7 : 0; warnC(P.x + P.vx * lead + (rnd() - .5) * 60, P.y + P.vy * lead + (rnd() - .5) * 60, 50, 1 * soft, b.D.dmg * .8, b.D.name, { b }); }); return 3.9; },
    ring(b, soft) { const i = b.i; b.hold = 1.6; for (let v = 0; v < 2; v++) at(b, .7 * soft + v * .85, () => { const P = near(i), gap = Math.atan2(P.y - ey[i], P.x - ex[i]) + (rnd() - .5) * 1.6; for (let k = 0; k < 30; k++) { const a = gap + .42 + k / 30 * (TAU - .84); bullet(ex[i], ey[i], a, 118, 7, 12, 5, b.D.name); } ev('spit', ex[i], ey[i]); }); return 3.2; },
    laser(b, soft) { const i = b.i; b.hold = 3.3; for (let v = 0; v < 3; v++) at(b, v * 1.05, () => { const P = near(i), a = Math.atan2(P.y + P.vy * .3 - ey[i], P.x + P.vx * .3 - ex[i]); warnL(ex[i], ey[i], a, 760, 17, .95 * soft, b.D.dmg, b.D.name, { b }); }); return 4.2; },
    summon(b) { const i = b.i; b.hold = .9; at(b, .6, () => { const n = 10 + Math.floor(G.t / 60); for (let k = 0; k < n; k++) { const a = k / n * TAU; spawn(NS.foe(b.D.kid), ex[i] + Math.cos(a) * 80, ey[i] + Math.sin(a) * 80); } ev('call', ex[i], ey[i]); }); return 2.4; },
    jump(b, soft) { const i = b.i, P = near(i), w = 1.35 * soft; est[i] = 9; b.air = w; b.hold = w + .3; ev('leap', ex[i], ey[i]); warnC(ex[i], ey[i], 92, w, b.D.dmg, b.D.name, { b, at: P, f: z => { ex[i] = z.x; ey[i] = z.y; est[i] = 0; for (let k = 0; k < 14; k++) bullet(z.x, z.y, k / 14 * TAU, 150, 7, 10, 2.6, b.D.name); } }); return w + 1.8; },
    cross(b, soft) { const i = b.i; b.hold = 1.6; for (let v = 0; v < 2; v++) at(b, v * 1.05, () => { const P = near(i), a0 = v ? Math.PI / 4 : 0; for (let k = 0; k < 2; k++) { const a = a0 + k * Math.PI / 2; warnL(P.x - Math.cos(a) * 330, P.y - Math.sin(a) * 330, a, 660, 19, 1.05 * soft, b.D.dmg, b.D.name, { b }); } }); return 3.4; },
    bombs(b, soft) { const i = b.i, P = near(i), a = Math.atan2(P.y - ey[i], P.x - ex[i]); b.dash = 1.5; b.dvx = Math.cos(a) * 340; b.dvy = Math.sin(a) * 340; for (let v = 0; v < 9; v++) at(b, .05 + v * .17, () => { warnC(ex[i], ey[i], 54, .95 * soft, b.D.dmg * .85, b.D.name, { b }); }); ev('dash', ex[i], ey[i]); return 3.4; },
    dig(b, soft) { const i = b.i, P = near(i), w = 1.7 * soft; est[i] = 9; b.air = w; b.hold = w + .4; ev('leap', ex[i], ey[i]); warnC(ex[i], ey[i], 84, w, b.D.dmg, b.D.name, { b, at: P, f: z => { ex[i] = z.x; ey[i] = z.y; est[i] = 0; for (let k = 0; k < 10; k++) bullet(z.x, z.y, k / 10 * TAU, 130, 7, 10, 2.6, b.D.name); } }); return w + 1.7; },
  };
  function bossStep(b, dt) {
    const i = b.i, P = near(i); if ((b.t -= dt) <= 0) { const m = b.D.moves[b.m++ % b.D.moves.length], rush = ehp[i] < emax[i] * .4 ? .82 : 1; b.t = MOVES[m](b, G.stepI === 0 ? 1.2 : 1) * rush + (G.stepI === 0 ? .8 : .45); b.now = m; }
    if (est[i] === 9) { b.hold -= dt; return; }
    if (b.dash > 0) { b.dash -= dt; ex[i] += b.dvx * dt; ey[i] += b.dvy * dt; } else if ((b.hold -= dt) <= 0 || b.now === 'spiral' || b.now === 'ring' || b.now === 'fan') { const dx = P.x - ex[i], dy = P.y - ey[i], d = Math.hypot(dx, dy) || 1, far = (1 + Math.min(4, Math.max(0, d - 190) / 70)) * (b.hold > 0 ? .7 : 1);   // (while it shoots around itself it comes closer slowly)
      ex[i] += dx / d * esp[i] * far * dt; ey[i] += dy / d * esp[i] * far * dt; edx[i] = dx / d; }
    if (Math.hypot(P.x - ex[i], P.y - ey[i]) < er[i] + 6 && !P.down) hurt(P, b.dash > 0 ? edm[i] * 1.2 : edm[i] * .8, b.D.name);
  }

  // ---------- What the maps do ----------
  function mapRule(dt) {
    const t = G.t, k = G.map.rule, R = G.rule;
    if (k === 'fog') { const m = t % 240, on = (t < 600 && ((t > 180 && t < 215) || (t > 420 && t < 460))) || (t >= 600 && m > 60 && m < 95); if (on && G.fog === 0) ev('rule', 0, 0, 1); G.fog = Math.max(0, Math.min(1, G.fog + (on ? dt / 3 : -dt / 3))); }
    else if (k === 'tide') { G.tideT -= dt; if (G.tideT <= 0) { G.tideT = 60; G.tideA = Math.floor(rnd() * 4) * Math.PI / 2; G.tide = 7; ev('rule', 0, 0, 1); } if (G.tide > 0) { G.tide -= dt; if (G.tide < 4.5) { const vx = Math.cos(G.tideA) * 78 * dt, vy = Math.sin(G.tideA) * 78 * dt; for (let i = 0; i < G.hi; i++) if (eon[i] && !ebo[i]) { ex[i] += vx * 1.3; ey[i] += vy * 1.3; } for (const P of G.pl) if (!P.down) { P.x += vx; P.y += vy; } } } }
    else if (k === 'planes' || k === 'cars') { const car = k === 'cars'; if (!(t < (R.n || (R.n = car ? 14 : 22)))) { R.n = t + (car ? 8 + rnd() * 5 : 21 + rnd() * 6); const a = Math.floor(rnd() * 4) * Math.PI / 2, D = Math.max(G.hw, G.hh) + 300, off = (rnd() - .5) * (car ? 260 : 170), c = Math.cos(a), s = Math.sin(a); G.movers.push({ k: car ? 'car' : 'plane', x: G.cx - c * D - s * off, y: G.cy - s * D + c * off, a, v: car ? 520 : 460, hw: car ? 20 : 44, len: car ? 46 : 120, left: D * 2 + 200, wait: car ? 1.5 : 2.6, dF: (car ? 60 : 160) * tough(t), dP: car ? 14 : 20 }); ev('lane', 0, 0, car ? 1 : 0); } }
    else if (k === 'fire') { if (t >= (R.n || (R.n = 8))) { R.n = t + 32; edge(40); block(SX, SY, 50); const [x, y] = NS.pushed(); G.fire = G.fire.filter(f => f.t > 0); G.fire.push({ x, y, r: 62, t: 14 }); } for (const f of G.fire) if (f.t > 0) for (const P of G.pl) if (Math.hypot(P.x - f.x, P.y - f.y) < f.r) { f.t -= dt; NS.heal(P, 5 * dt); } }
    else if (k === 'meteor') { if (t >= (R.n || (R.n = 16))) { R.n = t + Math.max(2.6, 5.5 - t / 200); const a = rnd() * TAU, d = rnd() * 200, x = G.cx + Math.cos(a) * d, y = G.cy + Math.sin(a) * d; warnC(x, y, 56, 1.6, 14, 'A meteor', { foe: 60 * tough(t), look: 'meteor', f: () => { for (let q = 0; q < 3; q++) drop(1, x + (rnd() - .5) * 40, y + (rnd() - .5) * 40, 3 + t / 100); } }); } }
    else if (k === 'pulse') { if (t >= (R.n || (R.n = 38))) { R.n = t + 40; const a = rnd() * TAU, x = G.cx + Math.cos(a) * 330, y = G.cy + Math.sin(a) * 330, g = Math.atan2(G.cy - y, G.cx - x) + (rnd() - .5) * .7; warnC(x, y, 40, 1.8, 0, '', { look: 'pulse', f: () => { for (let q = 0; q < 54; q++) bullet(x, y, g + .2 + q / 54 * (TAU - .4), 125, 7, 13, 6, 'The reactor wave'); } }); ev('rule', 0, 0, 1); } }
    for (let q = G.cloud.length - 1; q >= 0; q--) { const c = G.cloud[q]; c.t -= dt; for (const P of G.pl) if (Math.hypot(P.x - c.x, P.y - c.y) < c.r) { P.slow = .3; if (c.k === 'goo') hurt(P, 5, 'Green goo'); } if (c.t <= 0) G.cloud.splice(q, 1); } if (G.cloud.length > 60) G.cloud.splice(0, G.cloud.length - 60);
  }

  // ---------- All enemies, one step ----------
  NS.foesStep = dt => {
    director(dt); jobs(dt); mapRule(dt); for (let q = BT.length - 1; q >= 0; q--) if (BT[q] && BT[q].t <= G.t) { const f = BT[q].f; BT.splice(q, 1); f(); } warns(dt);
    const t = G.t, tick = G.tick, all = G.freeze > 0, two = G.pl.length > 1 && !G.pl[1].down && !G.pl[0].down, one = G.pl.find(p => !p.down) || G.pl[0], lx = G.hw + 230, ly = G.hh + 230, keep = .87;
    while (G.hi > 0 && !eon[G.hi - 1]) G.hi--;
    for (let i = 0; i < G.hi; i++) {
      if (!eon[i] || ebo[i]) continue; let P = one; if (two) { const a = G.pl[0], b = G.pl[1]; P = (a.x - ex[i]) ** 2 + (a.y - ey[i]) ** 2 < (b.x - ex[i]) ** 2 + (b.y - ey[i]) ** 2 ? a : b; }
      const ty = ety[i], T = FOES[ty], ai = aiOf[ty]; let x = ex[i], y = ey[i];
      if (Math.abs(x - G.cx) > lx || Math.abs(y - G.cy) > ly) { if (eel[i] === 2) { ex[i] = G.cx + (x - G.cx) * .9; ey[i] = G.cy + (y - G.cy) * .9; } else { edge(); ex[i] = SX; ey[i] = SY; ekx[i] = eky[i] = 0; if (ai === 10) { const a = Math.atan2(G.cy + (rnd() - .5) * 200 - SY, G.cx + (rnd() - .5) * 200 - SX); edx[i] = Math.cos(a); edy[i] = Math.sin(a); } } continue; }
      if (ebu[i] > t && (tick + i) % 15 === 0) { hit(i, 2.5 * (1 + (NS.burnBy ? NS.burnBy.P.s.might : 0)) * (1 + t / 200), NS.burnBy); if (!eon[i]) continue; }
      x += ekx[i] * dt; y += eky[i] * dt; ekx[i] *= keep; eky[i] *= keep;
      const dx = P.x - x, dy = P.y - y, d = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / d, uy = dy / d;
      if (!all && efz[i] <= t) {
        let v = esp[i] * (esl[i] > t ? .58 : 1), vx = ux * v, vy = uy * v, turn = true; etm[i] -= dt;
        if (ai === 1) { const w = Math.sin(t * 3.2 + i) * .7; vx = (ux - uy * w) * v; vy = (uy + ux * w) * v; }
        else if (ai === 2) { if (est[i] === 0) { if (d < 210 && etm[i] <= 0) { est[i] = 1; etm[i] = .55; edx[i] = ux; edy[i] = uy; } } else if (est[i] === 1) { vx = vy = 0; turn = false; if (etm[i] <= 0) { est[i] = 2; etm[i] = .55; } } else { vx = edx[i] * v * 4.6; vy = edy[i] * v * 4.6; turn = false; if (etm[i] <= 0) { est[i] = 0; etm[i] = 1.4 + rnd(); } } }
        else if (ai === 3) { if (d < 150) { vx = -vx * .7; vy = -vy * .7; } else if (d < 215) { vx = -uy * v * .5; vy = ux * v * .5; } if (etm[i] <= .35) est[i] = 1; if (etm[i] <= 0) { est[i] = 0; etm[i] = 2.7 + rnd() * .8; if (d < 330) { bullet(x, y, Math.atan2(dy, dx), 135, 6, edm[i], 3.4, T.name); ev('spit', x, y); } } }
        else if (ai === 4) { if (est[i] === 0) { if (d < 54) { est[i] = 1; etm[i] = .85; warnC(x, y, 62, .85, 0, '', { quiet: 1, foeI: i }); } } else { vx = vy = 0; if (etm[i] <= 0) { ev('slam', x, y, 62); if (d < 68) hurt(P, edm[i], T.name); ex[i] = x; ey[i] = y; each(x, y, 62, j => { if (j !== i && !ebo[j]) hit(j, 40 * tough(t), null, (ex[j] - x) * 5, (ey[j] - y) * 5); }); if (eon[i]) NS.kill(i, null); continue; } } }
        else if (ai === 5) { if (est[i] === 0) { vx = vy = 0; if (etm[i] <= 0) { est[i] = 1; etm[i] = .42; edx[i] = ux; edy[i] = uy; } } else { vx = edx[i] * v * 3.4; vy = edy[i] * v * 3.4; turn = false; if (etm[i] <= 0) { est[i] = 0; etm[i] = .55 + rnd() * .5; } } }
        else if (ai === 6) { if (est[i] === 0) { if (etm[i] <= 0) { est[i] = 8; etm[i] = .6; const a = rnd() * TAU, R = 130 + rnd() * 60; x = P.x + Math.cos(a) * R; y = P.y + Math.sin(a) * R; } } else { vx = vy = 0; if (etm[i] <= 0) { est[i] = 0; etm[i] = 3.4 + rnd() * 2; } } }
        else if (ai === 7) { if (est[i] === 0) { if (etm[i] <= 0) { est[i] = 9; etm[i] = 3; } } else if (est[i] === 9) { vx *= 1.5; vy *= 1.5; if (d < 74 || etm[i] <= 0) { est[i] = 1; etm[i] = .55; } } else { vx = vy = 0; if (etm[i] <= 0) { est[i] = 0; etm[i] = 4.5 + rnd() * 2; } } }
        else if (ai === 8) { if (etm[i] <= 0) { etm[i] = 3.4; if (d < 420 && G.nE < 1000) { spawn(NS.foe(T.kid), x + ux * 20, y + uy * 20); spawn(NS.foe(T.kid), x - uy * 20, y + ux * 20); } } }
        else if (ai === 9) { const o = d < 130 ? -1 : d > 230 ? 1 : 0, sd = i & 1 ? 1 : -1; vx = (ux * o - uy * sd * .9) * v; vy = (uy * o + ux * sd * .9) * v; if ((tick + i) % 6 === 0) for (let j = 0; j < O.n; j++) if (O.k[j] === 1 && !O.s[j] && Math.abs(O.x[j] - x) < 26 && Math.abs(O.y[j] - y) < 26) { exp[i] += O.v[j]; const l = --O.n; O.x[j] = O.x[l]; O.y[j] = O.y[l]; O.v[j] = O.v[l]; O.k[j] = O.k[l]; O.s[j] = O.s[l]; break; } }
        else if (ai === 10) { vx = edx[i] * v; vy = edy[i] * v; turn = false; }
        else if (ai === 11) { if (d < 170) { vx = -vx * .6; vy = -vy * .6; } if (etm[i] <= 0) { etm[i] = 2.4; let any = false; each(x, y, 90, j => { if (j !== i && ehp[j] < emax[j]) { any = true; ehp[j] = Math.min(emax[j], ehp[j] + emax[j] * .2); } }); if (any) ev('mend', x, y); } }
        if (turn) { edx[i] = ux; edy[i] = uy; }
        if (T.trail && (tick + i * 7) % 70 === 0) G.cloud.push({ k: 'goo', x, y, r: 15, t: 3 });
        x += vx * dt; y += vy * dt;
      }
      // don't stand inside each other: ask the neighbours in this cell
      if (((tick + i) & 1) === 0 && est[i] !== 9) { let c = 0; const g = Math.min(GW - 1, Math.max(0, Math.floor(y / CELL) - A.gy0)) * GW + Math.min(GW - 1, Math.max(0, Math.floor(x / CELL) - A.gx0)); for (let j = gh[g]; j >= 0 && c < 9; j = gn[j]) if (j !== i && eon[j] && !ebo[j]) { c++; const qx = x - ex[j], qy = y - ey[j], m = (er[i] + er[j]) * .82, q2 = qx * qx + qy * qy; if (q2 < m * m && q2 > .001) { const q = Math.sqrt(q2), f = (m - q) * .28; x += qx / q * f; y += qy / q * f; } } }
      if (ai !== 6 && ai !== 10 && est[i] !== 9 && block(x, y, er[i] * .75)) { const p = NS.pushed(); x = p[0]; y = p[1]; }
      ex[i] = x; ey[i] = y;
      if (d < er[i] + 10 && est[i] < 8 && efz[i] <= t && !all) { if (hurt(P, edm[i], T.name) && T.slowy) P.slow = .9; }
    }
    for (const b of [...G.bosses]) if (eon[b.i] && eid[b.i] === b.id) { if (!all) bossStep(b, dt); }
    for (let j = L.n - 1; j >= 0; j--) { L.x[j] += L.vx[j] * dt; L.y[j] += L.vy[j] * dt; L.t[j] -= dt; let end = L.t[j] <= 0; for (const P of G.pl) if (!P.down && !end && (P.x - L.x[j]) ** 2 + (P.y - L.y[j]) ** 2 < (L.r[j] + 9) ** 2) { hurt(P, L.d[j], L.by[j]); end = true; } if (end) { const l = --L.n; for (const q of ['x', 'y', 'vx', 'vy', 'r', 'd', 't']) L[q][j] = L[q][l]; L.by[j] = L.by[l]; } }
  };
  Object.assign(NS, { tough, boss, job, edge });
  if (typeof module !== 'undefined') module.exports = NS;
})(typeof window !== 'undefined' ? window : globalThis);
