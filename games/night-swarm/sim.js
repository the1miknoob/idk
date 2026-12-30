'use strict';
/* Night Swarm, part 2: the rules of a night. No picture and no sound in here, so robots can play it too (thousands of nights in a few minutes).
   One step is 1/60 second. Everything that moves lives in typed arrays (plain rows of numbers): that's why 1,200 enemies fit on a phone. */
(root => {
  const NS = root.NS, { HEROES, ARMS, HELPERS, FOES, MAPS, STEPS, SHOP, TWISTS } = NS;
  const TAU = Math.PI * 2, DT = 1 / 60, MAXE = 1500, SLOTS = 18, CELL = 44, GW = 64, WORLD = 17;
  const f32 = n => new Float32Array(n);
  // enemies: place, push, direction, health, size, speed, damage, "until" times (white flash, slow, frozen, on fire), state and its timer
  const A = NS.A = { MAXE, ex: f32(MAXE), ey: f32(MAXE), ekx: f32(MAXE), eky: f32(MAXE), edx: f32(MAXE), edy: f32(MAXE), ehp: f32(MAXE), emax: f32(MAXE), er: f32(MAXE), esp: f32(MAXE), edm: f32(MAXE), exp: f32(MAXE),
    efl: f32(MAXE), esl: f32(MAXE), efz: f32(MAXE), ebu: f32(MAXE), etm: f32(MAXE), est: new Uint8Array(MAXE), eon: new Uint8Array(MAXE), ety: new Uint8Array(MAXE), eel: new Uint8Array(MAXE), ebo: new Uint8Array(MAXE), eid: new Uint32Array(MAXE), eim: f32(MAXE * SLOTS),
    gh: new Int16Array(GW * GW), gn: new Int16Array(MAXE), gc: new Uint8Array(GW * GW), CELL, GW };
  const { ex, ey, ekx, eky, edx, edy, ehp, emax, er, esp, edm, exp, efl, esl, efz, ebu, etm, est, eon, ety, eel, ebo, eid, eim, gh, gn, gc } = A;
  const MAXO = 700;   // things on the ground: 1 light, 2 coin, 3 heart, 4 magnet, 5 flash, 6 clock, 7 present, 8 battery
  const O = NS.O = { x: f32(MAXO), y: f32(MAXO), v: f32(MAXO), k: new Uint8Array(MAXO), s: f32(MAXO), n: 0 };
  const G = NS.G = { ev: [], pl: [], arms: [], spots: [], warns: [], bosses: [], movers: [] };   // the night that's going on

  // ---------- Chance: the same seed gives the same night (cards have their own row of numbers) ----------
  let sa = 1, sb = 2;
  const mix = s => { s = Math.imul(s ^ s >>> 15, 1 | s); s = s + Math.imul(s ^ s >>> 7, 61 | s) ^ s; return ((s ^ s >>> 14) >>> 0) / 4294967296; };
  const rnd = () => mix(sa = sa + 0x6D2B79F5 | 0), rc = () => mix(sb = sb + 0x6D2B79F5 | 0);
  const hash = (a, b, c) => mix(Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 1274126177));
  const ev = (k, x = 0, y = 0, a = 0, b = 0) => { if (G.ev.length < 4000) G.ev.push(k, x, y, a, b); };   // news for picture and sound

  // ---------- Players and their numbers ----------
  const ZERO = { might: 0, haste: 0, area: 0, dur: 0, pspd: 0, push: 0, more: 0, crit: 0, magnet: 0, luck: 0, greed: 0, wise: 0, speed: 0, hp: 0, armor: 0, regen: 0, heal: 0, cards: 0, ice: 0, match: 0, scarf: 0, wrap: 0, candle: 0, slot: 0, reroll: 0, ban: 0, start: 0 };
  function refresh(P) {
    const s = { ...ZERO }, add = (o, n = 1) => { for (const k in o) s[k] = (s[k] || 0) + o[k] * n; };
    add(P.hero.plus); for (const it of SHOP) if (G.perm[it[0]]) add(it[6], G.perm[it[0]]);
    for (const id in P.helps) add(HELPERS.find(h => h.id === id).plus, P.helps[id]);
    if (G.step.soft) { s.candle++; s.regen += .3; }   // (the first night helps a little)
    if (G.map.rule === 'pulse') s.haste += .15; if (P.rage > 0) s.might += 1; if (G.twist === 'rush') { s.speed += .25; s.haste += .25; } if (G.twist === 'glass') s.might += 1;
    if (P.arms.some(w => w.def.id === 'paint' && w.evo)) s.speed += .12;
    const was = P.maxHp; P.maxHp = P.hero.hp + s.hp; if (was && P.maxHp > was) P.hp += P.maxHp - was; P.hp = Math.min(P.hp, P.maxHp);
    P.s = s; P.arms.forEach(tune);
  }
  const mods = NS.mods = {};   // what each step does, read once
  for (const a of ARMS) mods[a.id] = a.steps.map(s => s.split(',').map(q => [q[0], +q.slice(1)]));
  function tune(w) {
    const b = w.def.base, s = w.P.s, m = { n: 0, d: 1, c: 1, r: 1, t: 1, p: 0, v: 1 };
    for (let i = 0; i < w.lv - 1; i++) for (const [k, v] of mods[w.def.id][i]) { if (k === 'n' || k === 'p') m[k] += v; else if (k === 'c') m.c *= 1 - v / 100; else m[k] += v / 100; }
    w.d = b.d * m.d * (1 + s.might) * (w.evo ? 1.6 : 1); w.cd = (b.cd || 1) * m.c / (1 + s.haste); w.n = (b.n || 1) + m.n + (w.def.unit ? Math.floor(s.more + .01) : 0);
    w.r = b.r * m.r * (1 + s.area); w.t = (b.t || 1) * m.t * (1 + s.dur); w.p = (b.p || 1) + m.p; w.v = (b.v || 0) * m.v; w.ps = 1 + s.pspd; w.k = (b.k || 0) * (1 + s.push) * (G.map.rule === 'meteor' ? 2 : 1);
  }
  function giveArm(P, id) { const slot = P.i * 8 + P.arms.length, w = { def: ARMS.find(a => a.id === id), P, lv: 1, evo: false, slot, cool: .25, done: 0, pops: 0, from: G.t, a: 0, list: [] }; P.arms.push(w); G.arms[slot] = w; refresh(P); return w; }

  // ---------- A new night. o: { seed, map, step, heroes: [number, number], perm: shop steps, twist, hw, hh: half the size of the picture, known: weapons you may find } ----------
  NS.start = o => {
    sa = o.seed | 0; sb = o.seed * 31 + 7 | 0;
    eon.fill(0); eim.fill(0); O.n = 0; NS.free = []; for (let i = MAXE - 1; i >= 0; i--) NS.free.push(i);
    const map = MAPS[o.map || 0];
    Object.assign(G, { seed: o.seed | 0, t: 0, tick: 0, mapI: o.map || 0, map, stepI: o.step || 0, step: STEPS[o.step || 0], perm: o.perm || {}, twist: o.twist || '', hw: o.hw || 420, hh: o.hh || 300, cx: 0, cy: 0,
      pl: [], arms: [], lvl: 1, xp: 0, need: 5, kills: 0, coins: 0, by: new Uint32Array(FOES.length), bossBy: {}, hi: 0, nE: 0, serial: 1, ev: [], offer: null, queue: 0, turn: 0, over: null, endless: false,
      ban: {}, known: o.known || null, spawnAcc: 0, nextWave: 45, nextChief: 100, nextCrate: 12, nextSpot: 65, nextJob: 90, nextGift: 90, wave: 0, chiefN: 0, job: null, jobs: 0, spots: [], crates: [], warns: [], bosses: [], movers: [], bossAt: 0, freeze: 0, fog: 0, rule: {}, fire: [], tide: 0, tideA: 0, tideT: 20, cloud: [], left: 0, evos: 0 });
    G.mh = G.stepI ? map.tough : Math.min(1, map.tough); G.md = Math.pow(G.mh, .6);   // (the first step never gets harder by the map)
    solids.clear();
    (o.heroes || [0]).forEach((h, i) => {
      const hero = HEROES[h] || HEROES[0], P = { i, hero, x: i * 40, y: 0, vx: 0, vy: 0, lx: 1, ly: 0, walk: 0, hp: hero.hp, maxHp: 0, inv: 0, arms: [], helps: {}, s: ZERO, down: false, up: 0, rage: 0, wrapT: 0, wrapOn: false, candles: 0, by: '' };
      G.pl.push(P); refresh(P); P.hp = P.maxHp; P.candles = P.s.candle; giveArm(P, hero.arm);
    });
    const s = G.pl[0].s; G.rerolls = 1 + s.reroll; G.bans = 1 + s.ban; G.armMax = o.twist === 'tiny' ? 3 : NS.WEAPONS_MAX + s.slot; G.helpMax = NS.HELPERS_MAX;
    G.queue = s.start; G.lvl += s.start; NS.armsReset(); NS.foesReset(); grid();   // (an empty grid, so the picture can ask it before the first step)
    return G;
  };

  // ---------- Things that stand around (stones, trees, boxes): worked out from the place, so the map never ends ----------
  const SC = 170, solids = new Map();
  function solid(cx, cy) {
    const key = (cx + 9000) * 20000 + cy + 9000; let s = solids.get(key);
    if (s === undefined) {
      s = null; let h = hash(cx, cy, G.seed + 5);
      for (const [k, r, n] of G.map.solid) { if (h < n) { const j = (SC / 2 - r - 6); s = { k, r, x: (cx + .5) * SC + (hash(cx, cy, 1) * 2 - 1) * j, y: (cy + .5) * SC + (hash(cx, cy, 2) * 2 - 1) * j, v: hash(cx, cy, 3) }; break; } h -= n; }
      if (s && Math.hypot(s.x, s.y) < 130) s = null;
      if (solids.size > 6000) solids.clear(); solids.set(key, s);
    }
    return s;
  }
  let PX = 0, PY = 0;   // (answer of block(): where you stand after being pushed out)
  function block(x, y, r) {
    const s = solid(Math.floor(x / SC), Math.floor(y / SC)); PX = x; PY = y; if (!s || !s.r) return false;
    const dx = x - s.x, dy = y - s.y, m = r + s.r, d2 = dx * dx + dy * dy; if (d2 >= m * m || d2 < .01) return false;
    const d = Math.sqrt(d2); PX = s.x + dx / d * m; PY = s.y + dy / d * m; return true;
  }

  // ---------- Who is near? The world around you is cut into cells, so nobody has to ask all 1,200 ----------
  let gx0 = 0, gy0 = 0; const gmin = v => v < 0 ? 0 : v > GW - 1 ? GW - 1 : v;
  function grid() {
    gh.fill(-1); gc.fill(0); gx0 = A.gx0 = Math.floor(G.cx / CELL) - GW / 2; gy0 = A.gy0 = Math.floor(G.cy / CELL) - GW / 2;
    for (let i = 0; i < G.hi; i++) if (eon[i]) { const c = gmin(Math.floor(ey[i] / CELL) - gy0) * GW + gmin(Math.floor(ex[i] / CELL) - gx0); gn[i] = gh[c]; gh[c] = i; if (gc[c] < 255) gc[c]++; }
  }
  const Q = new Int16Array(MAXE * 6); let qt = 0;
  function each(x, y, r, f) {   // calls f(number of the enemy) for everybody who touches this circle
    const a = qt, R = r + 48, x0 = gmin(Math.floor((x - R) / CELL) - gx0), x1 = gmin(Math.floor((x + R) / CELL) - gx0), y0 = gmin(Math.floor((y - R) / CELL) - gy0), y1 = gmin(Math.floor((y + R) / CELL) - gy0);
    let b = a; for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) for (let i = gh[cy * GW + cx]; i >= 0; i = gn[i]) { const dx = ex[i] - x, dy = ey[i] - y, m = r + er[i]; if (dx * dx + dy * dy < m * m && b < Q.length) Q[b++] = i; }
    qt = b; for (let k = a; k < b; k++) if (eon[Q[k]]) f(Q[k]); qt = a;
  }
  const NEAR = [];   // the n nearest enemies, nearest first
  function nearest(x, y, R, n = 1) {
    NEAR.length = 0; const D = nearest.d; D.length = 0;
    each(x, y, R, i => { if (est[i] === 9) return; const dx = ex[i] - x, dy = ey[i] - y, d = dx * dx + dy * dy; let k = NEAR.length; if (k >= n && d >= D[k - 1]) return; if (k < n) k++; k--; while (k > 0 && D[k - 1] > d) { D[k] = D[k - 1]; NEAR[k] = NEAR[k - 1]; k--; } D[k] = d; NEAR[k] = i; });
    return NEAR;
  }
  nearest.d = [];
  function strongest(x, y, R, skip) { let b = -1, h = 0; each(x, y, R, i => { if (est[i] !== 9 && ehp[i] > h && !(skip && skip.includes(i))) { h = ehp[i]; b = i; } }); return b; }
  const CR = { x: 0, y: 0, n: 0 };   // where most of them stand
  function crowd(x, y, R) {
    let best = 0; CR.n = 0; const x0 = gmin(Math.floor((x - R) / CELL) - gx0), x1 = gmin(Math.floor((x + R) / CELL) - gx0), y0 = gmin(Math.floor((y - R) / CELL) - gy0), y1 = gmin(Math.floor((y + R) / CELL) - gy0);
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) { const c = cy * GW + cx; if (gc[c]) { const v = gc[c] + rnd() * 1.5; if (v > best) { best = v; let sx = 0, sy = 0, k = 0; for (let i = gh[c]; i >= 0; i = gn[i]) { sx += ex[i]; sy += ey[i]; k++; } CR.x = sx / k; CR.y = sy / k; CR.n = k; } } }
    return CR.n > 0;
  }
  function anyone(x, y, R, tries = 14) {   // somebody by chance
    for (let k = 0; k < tries && G.hi; k++) { const i = Math.floor(rnd() * G.hi); if (eon[i] && est[i] !== 9 && Math.abs(ex[i] - x) < R && Math.abs(ey[i] - y) < R) return i; }
    const n = nearest(x, y, R, 1); return n.length ? n[0] : -1;
  }

  // ---------- Hitting and popping ----------
  function hit(i, d, w, kx = 0, ky = 0) {
    if (!eon[i] || est[i] === 9) return;   // (9 = under the ground or in the air)
    const T = FOES[ety[i]]; let big = false;
    if (T.shield && !ebo[i] && kx * edx[i] + ky * edy[i] < 0) d *= .5;
    if (w) {
      const P = w.P, s = P.s; if (s.scarf) d *= 1 + s.scarf * (1 - P.hp / P.maxHp); if (s.crit && rnd() < s.crit) { d *= 2; big = true; }
      if (s.ice && rnd() < s.ice && !ebo[i]) efz[i] = G.t + 1; if (s.match && rnd() < s.match) { ebu[i] = G.t + 3; NS.burnBy = w; }
      w.done += Math.min(d, Math.max(0, ehp[i]));
    }
    ehp[i] -= d; efl[i] = G.t + .09;
    if (!ebo[i]) { const m = T.heavy || eel[i] ? .22 : 1; ekx[i] = Math.max(-560, Math.min(560, ekx[i] + kx * m)); eky[i] = Math.max(-560, Math.min(560, eky[i] + ky * m)); }
    if (ehp[i] <= 0) kill(i, w); else if (big || ebo[i]) ev('num', ex[i], ey[i] - er[i], d, big ? 1 : 0);
  }
  function kill(i, w) {
    const T = FOES[ety[i]], x = ex[i], y = ey[i];
    if (ebo[i]) NS.bossDown(i); eon[i] = 0; NS.free.push(i); G.nE--; G.kills++; if (w) w.pops++;
    if (!ebo[i]) {
      G.by[ety[i]]++; ev('pop', x, y, ety[i], er[i]); drop(1, x, y, exp[i]);
      const luck = 1 + G.pl[0].s.luck;
      if (eel[i]) { drop(7, x, y, 1); for (let k = 0; k < 4; k++) drop(2, x + rnd() * 50 - 25, y + rnd() * 50 - 25, 1); ev('chief', x, y); }
      else if (rnd() < .028 * luck * (G.twist === 'coins' ? 3 : 1)) drop(2, x + 8, y, 1);
      if (rnd() < .0022 * luck * (G.step.hearts || 1)) drop(3, x, y, 20);
    }
    NS.onPop(i, w, T, x, y);
  }
  function hurt(P, d, by) {   // somebody hits a hero
    if (P.inv > 0 || P.down || G.over) return false;
    P.inv = G.step.soft ? .75 : .5; if (P.wrapOn) { P.wrapOn = false; P.wrapT = 26 * Math.pow(.85, P.helps.wrap || 1); ev('wrap', P.x, P.y); return false; }
    d = Math.max(1, d * G.step.dmg * G.md * (G.twist === 'glass' ? 2 : 1) - P.s.armor); P.hp -= d; P.by = by; G.hurtSum = (G.hurtSum || 0) + d; ev('ouch', P.x, P.y, d, P.i);
    if (P.hp <= 0) {
      if (P.candles > 0) { P.candles--; P.hp = P.maxHp / 2; P.inv = 3; ev('candle', P.x, P.y); each(P.x, P.y, 220, i => { if (!ebo[i]) { const a = Math.atan2(ey[i] - P.y, ex[i] - P.x); ekx[i] = Math.cos(a) * 560; eky[i] = Math.sin(a) * 560; efz[i] = G.t + 1.5; } }); }
      else { P.hp = 0; P.down = true; P.up = 0; ev('down', P.x, P.y, P.i); if (G.pl.every(q => q.down)) { G.over = 'dead'; ev('dead', P.x, P.y); } }
    }
    return true;
  }
  const heal = (P, n) => { if (!P.down) P.hp = Math.min(P.maxHp, P.hp + n); };

  // ---------- Light, coins and gifts on the ground ----------
  function drop(k, x, y, v) {
    if (k === 1 && O.n > 330) { for (let q = 0; q < 6; q++) { const j = Math.floor(rnd() * O.n); if (O.k[j] === 1 && !O.s[j]) { O.v[j] += v; return; } } }
    if (O.n >= MAXO) return; const j = O.n++; O.x[j] = x; O.y[j] = y; O.k[j] = k; O.v[j] = v; O.s[j] = 0;
  }
  function drops() {
    for (let j = O.n - 1; j >= 0; j--) {
      let P = null, d = 1e9; for (const q of G.pl) if (!q.down) { const e = Math.hypot(q.x - O.x[j], q.y - O.y[j]); if (e < d) { d = e; P = q; } } if (!P) return;
      const k = O.k[j], pull = k < 3 ? 88 * (1 + P.s.magnet) : 46;
      if (!O.s[j] && d < pull) O.s[j] = 60;
      if (O.s[j]) { O.s[j] = Math.min(900, O.s[j] + 1500 * DT); const m = Math.min(d, O.s[j] * DT); O.x[j] += (P.x - O.x[j]) / (d || 1) * m; O.y[j] += (P.y - O.y[j]) / (d || 1) * m; if (d < 18) { const v = O.v[j]; const l = --O.n; O.x[j] = O.x[l]; O.y[j] = O.y[l]; O.v[j] = O.v[l]; O.k[j] = O.k[l]; O.s[j] = O.s[l]; take(P, k, v); } }
    }
  }
  function take(P, k, v) {
    ev('take', P.x, P.y, k, v);
    if (k === 1) learn(v * (1 + P.s.wise) * (G.fog > .5 ? 2 : 1)); else if (k === 2) G.coins += v * (1 + P.s.greed) * G.step.coins; else if (k === 3) heal(P, v * (1 + P.s.heal));
    else if (k === 4) { for (let j = 0; j < O.n; j++) if (O.k[j] < 3) O.s[j] = Math.max(O.s[j], 200); }
    else if (k === 5) { for (let i = 0; i < G.hi; i++) if (eon[i] && Math.abs(ex[i] - P.x) < G.hw + 60 && Math.abs(ey[i] - P.y) < G.hh + 60) hit(i, ebo[i] || eel[i] ? 120 + G.t : 1e6, null); }
    else if (k === 6) { G.freeze = 5; } else if (k === 7) present(P); else if (k === 8 && G.job) G.job.n++;
  }
  // ✏️ EDIT: how much light the next level needs
  const need = l => Math.round(4 + l * 4 + l * l * .24);
  function learn(v) { G.xp += v; while (G.xp >= G.need) { G.xp -= G.need; G.lvl++; G.need = need(G.lvl); G.queue++; } }

  // ---------- Cards: what you can pick at a new level ----------
  const canEvolve = (P, w) => w.lv >= 8 && !w.evo && P.helps[w.def.with];
  function deal(P) {
    const list = [], known = a => !G.known || G.known.includes(a.id);
    for (const w of P.arms) if (w.lv < 8) list.push({ k: 'arm', id: w.def.id, lv: w.lv + 1, w: 1.25 });
    if (P.arms.length < G.armMax) for (const a of ARMS) if (known(a) && !P.arms.some(w => w.def === a)) list.push({ k: 'arm', id: a.id, lv: 1, w: P.arms.length < 2 ? .75 : .45 });
    const hn = Object.keys(P.helps).length; for (const h of HELPERS) { const l = P.helps[h.id] || 0; if (l ? l < h.max : hn < G.helpMax) list.push({ k: 'help', id: h.id, lv: l + 1, w: l ? 1.1 : P.arms.some(w => w.def.with === h.id) ? .85 : .4 }); }
    const out = P.arms.filter(w => canEvolve(P, w)).slice(0, 2).map(w => ({ k: 'evo', id: w.def.id, lv: 9 })), n = 3 + P.s.cards + (rc() < .12 * P.s.luck ? 1 : 0);
    const pool = list.filter(c => !G.ban[c.id]);
    while (out.length < n && pool.length) { let r = rc() * pool.reduce((s, c) => s + c.w, 0), i = 0; while (i < pool.length - 1 && (r -= pool[i].w) > 0) i++; out.push(pool.splice(i, 1)[0]); }
    if (out.length < 2) out.push({ k: 'coins', id: 'coins', lv: 0 }, { k: 'heart', id: 'heart', lv: 0 });
    return out;
  }
  function offer() { const live = G.pl.filter(p => !p.down); if (!live.length) return; const P = live[G.turn++ % live.length]; G.queue--; G.offer = { kind: 'level', P, cards: deal(P) }; ev('level', P.x, P.y, G.lvl); }
  function apply(P, c) {
    if (c.k === 'arm') { const w = P.arms.find(q => q.def.id === c.id); if (w) { w.lv = Math.min(8, w.lv + 1); refresh(P); } else giveArm(P, c.id); }
    else if (c.k === 'evo') { const w = P.arms.find(q => q.def.id === c.id); w.evo = true; G.evos++; refresh(P); ev('evo', P.x, P.y, ARMS.indexOf(w.def)); }
    else if (c.k === 'help') { P.helps[c.id] = (P.helps[c.id] || 0) + 1; if (c.id === 'candle') P.candles++; if (c.id === 'wrap' && !P.wrapT) P.wrapOn = true; refresh(P); if (c.id === 'heart') heal(P, 20); }
    else if (c.k === 'coins') G.coins += 15; else heal(P, 35);
  }
  NS.choose = i => { const o = G.offer; if (!o) return; if (o.kind === 'level') { const c = o.cards[i]; if (!c) return; apply(o.P, c); } G.offer = null; o.P.inv = Math.max(o.P.inv, .7); if (G.queue > 0) offer(); };
  NS.reroll = () => { const o = G.offer; if (!o || o.kind !== 'level' || G.rerolls < 1) return false; G.rerolls--; o.cards = deal(o.P); return true; };
  NS.skip = () => { const o = G.offer; if (!o || o.kind !== 'level') return; G.coins += 5; G.offer = null; o.P.inv = Math.max(o.P.inv, .7); if (G.queue > 0) offer(); };
  NS.never = i => { const o = G.offer, c = o && o.cards[i]; if (!c || G.bans < 1 || c.k === 'evo' || !c.lv) return false; G.bans--; G.ban[c.id] = 1; const fresh = deal(o.P).find(q => !o.cards.some(z => z.id === q.id)); if (fresh) o.cards[i] = fresh; else o.cards.splice(i, 1); return true; };
  function present(P) {   // a gift: one to three steps for things you have (or an evolution)
    const got = [], r = rnd() - P.s.luck * .12, n = r < .06 ? 3 : r < .28 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const e = P.arms.find(w => canEvolve(P, w)); let c = e ? { k: 'evo', id: e.def.id, lv: 9 } : null;
      if (!c) { const l = []; for (const w of P.arms) if (w.lv < 8) l.push({ k: 'arm', id: w.def.id, lv: w.lv + 1 }); for (const id in P.helps) if (P.helps[id] < HELPERS.find(h => h.id === id).max) l.push({ k: 'help', id, lv: P.helps[id] + 1 }); c = l.length ? l[Math.floor(rnd() * l.length)] : { k: 'coins', id: 'coins', lv: 0 }; }
      apply(P, c); got.push(c);
    }
    const coins = 6 + Math.floor(rnd() * 8); G.coins += coins * (1 + P.s.greed) * G.step.coins; G.offer = { kind: 'present', P, got, coins }; ev('present', P.x, P.y, n);
  }

  // ---------- One step of the night ----------
  NS.step = input => {
    if (G.offer || G.over) return; G.t += DT; G.tick++; G.freeze = Math.max(0, G.freeze - DT);
    for (const P of G.pl) {
      if (P.down) { const f = G.pl.find(q => q !== P && !q.down); if (f && Math.hypot(f.x - P.x, f.y - P.y) < 60) { P.up += DT / 3; if (P.up >= 1) { P.down = false; P.hp = P.maxHp / 2; P.inv = 2; ev('candle', P.x, P.y); } } else P.up = Math.max(0, P.up - DT / 3); continue; }
      const I = input[P.i] || input[0]; let m = Math.hypot(I.x, I.y), ix = I.x, iy = I.y; if (m > 1) { ix /= m; iy /= m; m = 1; }
      const sp = P.hero.speed * (1 + P.s.speed) * (P.slow > 0 ? .6 : 1), tvx = ix * sp, tvy = iy * sp, grip = G.map.rule === 'ice' ? 6 : 18, g = Math.min(1, grip * DT);
      P.vx += (tvx - P.vx) * g; P.vy += (tvy - P.vy) * g; P.slow = Math.max(0, (P.slow || 0) - DT);
      block(P.x + P.vx * DT, P.y + P.vy * DT, 11); P.x = PX; P.y = PY;
      if (G.pl.length > 1) { const o = G.pl[1 - P.i], hx = G.hw * 1.7, hy = G.hh * 1.6; if (!o.down) { P.x = Math.max(o.x - hx, Math.min(o.x + hx, P.x)); P.y = Math.max(o.y - hy, Math.min(o.y + hy, P.y)); } }
      if (m > .15) { P.lx = ix / m; P.ly = iy / m; P.walk += DT * m; }
      P.inv = Math.max(0, P.inv - DT); if (P.s.regen) heal(P, P.s.regen * DT);
      if (P.rage > 0) { P.rage -= DT; if (P.rage <= 0) refresh(P); }
      if (P.helps.wrap && !P.wrapOn && (P.wrapT -= DT) <= 0) { P.wrapOn = true; ev('wrapon', P.x, P.y); }
    }
    const live = G.pl.filter(p => !p.down), who = live.length ? live : G.pl; G.cx = who.reduce((s, p) => s + p.x, 0) / who.length; G.cy = who.reduce((s, p) => s + p.y, 0) / who.length;
    grid(); NS.foesStep(DT); grid(); NS.armsStep(DT); drops();
    if (G.t >= NS.DAWN && !G.endless && !G.over) { G.over = 'dawn'; for (let i = 0; i < G.hi; i++) if (eon[i]) ev('pop', ex[i], ey[i], ety[i], er[i]); eon.fill(0); G.nE = 0; G.hi = 0; NS.free = []; for (let i = MAXE - 1; i >= 0; i--) NS.free.push(i); G.bosses.length = 0; NS.foesClear(); ev('dawn'); return; }
    if (G.queue > 0 && !G.offer && !G.over) offer();
  };
  NS.stay = () => { if (G.over === 'dawn') { G.over = null; G.endless = true; G.bossAt = 2; } };   // after sunrise: go on without an end
  // ---------- Keep a night for later: what you have, not where every enemy stands ----------
  NS.pack = () => ({ v: 1, seed: G.seed, t: Math.round(G.t * 10) / 10, map: G.mapI, step: G.stepI, twist: G.twist, lvl: G.lvl, xp: Math.round(G.xp), kills: G.kills, coins: Math.round(G.coins), rr: G.rerolls, bans: G.bans, ban: Object.keys(G.ban), jobs: G.jobs, evos: G.evos, endless: G.endless, bossAt: G.bossAt, by: Array.from(G.by), bossBy: G.bossBy, known: G.known,
    pl: G.pl.map(P => ({ h: HEROES.indexOf(P.hero), hp: Math.max(1, Math.round(P.hp)), c: P.candles, helps: P.helps, arms: P.arms.map(w => [w.def.id, w.lv, w.evo ? 1 : 0, Math.round(w.done), w.pops, Math.round(w.from)]) })) });
  NS.unpack = (d, o) => {
    const num = (v, a, b, f = a) => typeof v === 'number' && v >= a && v <= b ? v : f; if (!d || d.v !== 1 || !Array.isArray(d.pl) || !d.pl.length || !d.pl.every(p => p && HEROES[p.h] && Array.isArray(p.arms) && p.arms.length)) return null;
    NS.start({ ...o, seed: num(d.seed, -4e9, 4e9, 1), map: MAPS[d.map] ? d.map : 0, step: STEPS[d.step] ? d.step : 0, twist: TWISTS.some(t => t.id === d.twist) ? d.twist : '', heroes: d.pl.slice(0, 2).map(p => p.h), known: Array.isArray(d.known) ? d.known : null });
    G.t = num(d.t, 0, 36000); G.lvl = num(d.lvl, 1, 9999); G.need = need(G.lvl); G.xp = Math.min(num(d.xp, 0, 1e9), G.need - 1); G.queue = 0; G.kills = num(d.kills, 0, 1e9); G.coins = num(d.coins, 0, 1e7); G.rerolls = num(d.rr, 0, 20); G.bans = num(d.bans, 0, 20); G.jobs = num(d.jobs, 0, 999); G.evos = num(d.evos, 0, 99); G.endless = !!d.endless || G.t >= NS.DAWN; G.bossAt = num(d.bossAt, 0, 9999);
    (Array.isArray(d.ban) ? d.ban : []).forEach(b => { if (typeof b === 'string') G.ban[b] = 1; }); (Array.isArray(d.by) ? d.by : []).forEach((n, i) => { if (i < G.by.length) G.by[i] = num(n, 0, 1e9); }); if (d.bossBy && typeof d.bossBy === 'object') for (const b of NS.BOSSES) if (d.bossBy[b.id]) G.bossBy[b.id] = 1;
    d.pl.slice(0, 2).forEach((p, i) => { const P = G.pl[i]; P.arms.length = 0; for (const a of p.arms.slice(0, 7)) if (Array.isArray(a) && ARMS.some(q => q.id === a[0]) && !P.arms.some(w => w.def.id === a[0])) { const w = giveArm(P, a[0]); w.lv = Math.round(num(a[1], 1, 8)); w.evo = a[2] === 1; w.done = num(a[3], 0, 1e12); w.pops = num(a[4], 0, 1e9); w.from = num(a[5], 0, 36000); }
      if (!P.arms.length) giveArm(P, P.hero.arm); for (const h of HELPERS) if (p.helps && p.helps[h.id]) P.helps[h.id] = Math.round(num(p.helps[h.id], 1, h.max)); refresh(P); P.hp = num(p.hp, 1, P.maxHp, P.maxHp); P.candles = num(p.c, 0, 3); P.inv = 2; });
    const t = G.t; G.nextWave = Math.ceil((t + 15) / 45) * 45; G.nextChief = t + 40; G.nextCrate = t + 8; G.nextSpot = t + 30; G.nextJob = t + 45; G.nextGift = t + 60; return G;
  };
  Object.assign(NS, { TAU, DT, WORLD, rnd, hash, ev, refresh, tune, giveArm, solid, SC, block, pushed: () => [PX, PY], each, nearest, strongest, crowd, CR, anyone, hit, kill, hurt, heal, drop, need, deal, present, canEvolve, grid });
})(typeof window !== 'undefined' ? window : globalThis);
