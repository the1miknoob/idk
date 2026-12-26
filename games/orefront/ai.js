'use strict';
// The computer players. They play by the same rules as you: same money, same fog, same commands. Harder ones only think quicker and plan better.
{
const OF = globalThis.OF = globalThis.OF || {}, { T, I, UPS, POWERS, ORD, TPS } = OF;
// ✏️ EDIT: the levels. every = thinks every … steps (20 = one second) · trucks, refs = how much it digs · build = houses at the same time · army = most fighters
//          first = how early it dares to attack (1 = as its character likes) · lazy = how often it just forgets to do something
const LEVELS = OF.LEVELS = [
  { name: 'Easy', line: 'Slow and forgetful. Good for learning.', every: 80, trucks: 3, refs: 1, build: 1, queue: 1, army: 14, start: 210, pause: 100, first: .5, grow: 1.12, lazy: .4, ups: 0 },
  { name: 'Medium', line: 'Plays fine, but gives you time.', every: 36, trucks: 5, refs: 2, build: 1, queue: 1, army: 34, start: 130, pause: 60, first: .8, grow: 1.3, lazy: .12, ups: 1, take: 1 },
  { name: 'Hard', line: 'Scouts, grows, picks the right units.', every: 24, trucks: 6, refs: 3, build: 2, queue: 1, army: 48, start: 60, pause: 40, first: .9, grow: 1.35, lazy: .05, ups: 2, take: 1, back: 1, powers: 1, counter: 1 },
  { name: 'Expert', line: 'Thinks fast and never sleeps.', every: 9, trucks: 8, refs: 4, build: 2, queue: 2, army: 60, start: 0, pause: 25, first: 1, grow: 1.35, lazy: 0, ups: 5, take: 1, back: 1, powers: 1, counter: 1, micro: 1 },
];
// ✏️ EDIT: the characters. order = what they build one after the other · first = how strong the first attack is (in ore) · w = which units they like (1 = normal)
const CHARS = OF.CHARS = {
  mix:  { name: 'Marla', line: 'A bit of everything', first: 2200, order: 'barracks factory refinery turret radar factory refinery lab turret airfield factory cannon', w: {} },
  rush: { name: 'Dash', line: 'Attacks early, again and again', first: 800, order: 'barracks barracks factory refinery factory radar refinery factory lab turret airfield', w: { troops: 2.2, at: 1.6, scout: 1.6, arty: .3, heavy: .5 } },
  wall: { name: 'Boulder', line: 'Towers first, then giants', first: 5200, order: 'barracks turret factory refinery turret flak radar lab turret cannon factory refinery cannon airfield', w: { arty: 2.2, heavy: 2.2, giant: 3, scout: .3, troops: .8 } },
  dig:  { name: 'Magpie', line: 'Loves ore. Grows fast, hits late', first: 4400, order: 'refinery barracks factory refinery turret factory radar lab factory turret airfield', w: { tank: 1.5, heavy: 1.5 } },
  raid: { name: 'Sly', line: 'Hunts your trucks', first: 2400, order: 'barracks factory refinery factory radar turret refinery lab airfield factory', w: { scout: 3, group: 1.4, tank: .9, gun: 1.6 }, raid: 1 },
  air:  { name: 'Gust', line: 'Comes from the sky', first: 2600, order: 'barracks factory refinery radar airfield turret airfield refinery lab factory flak', w: { gun: 4.5, bomb: 3, tank: .7, heavy: .5 }, air: 1 },
};
const KIND = { troops: ['rifle', 'spark'], at: ['rocket', 'lance'], scout: ['scout', 'glint'], tank: ['tank', 'facet'], aa: ['aa', 'flare'], group: ['mlrs', 'arc'], heal: ['mender', 'halo'], arty: ['arty', 'shard'], heavy: ['heavy', 'slab'], gun: ['heli', 'wasp'], bomb: ['bomber', 'comet'], giant: ['walker', 'legs'] };
const LIKE = { troops: 3, at: 2.6, scout: .9, tank: 4, aa: .25, group: 2.2, heal: .7, arty: 1.1, heavy: 2.8, gun: 1.4, bomb: .7, giant: 1.2 }, MOST = { heal: 3, arty: 5, giant: 1, bomb: 5, scout: 7, aa: 8 };

OF.newAI = (o, p, s) => ({ lv: Math.max(0, Math.min(3, o.lv | 0)), ch: CHARS[o.ch] ? o.ch : 'mix', every: LEVELS[Math.max(0, Math.min(3, o.lv | 0))].every, mode: 'gather', need: 0, since: 0, mem: {}, scout: -1, exp: null, save: 0, foe: -1, tx: 0, ty: 0, calm: !!o.calm });

OF.think = (s, p) => {
  const P = s.P[p], A = P.ai, L = LEVELS[A.lv], C = CHARS[A.ch], team = P.team, side = P.side, now = s.tick; if (L.lazy && s.rnd() < L.lazy) return;
  const { x: X, y: Y, on, own, type } = s, cnt = {}, un = {}, houses = [], army = [], trucks = [], takers = [], bombers = []; let growing = 0, hq = -1, cx = 0, cy = 0, cn = 0;
  for (let i = 0; i < s.top; i++) {
    if (!on[i] || own[i] !== p) continue; const t = T[type[i]];
    if (t.b) { houses.push(i); cnt[t.role] = (cnt[t.role] || 0) + 1; if (s.prog[i] < 1) growing++; if (t.role === 'hq') hq = i; if (t.role !== 'outpost' && !t.w && t.side >= 0) { cx += X[i]; cy += Y[i]; cn++; } for (const k of s.que[i] || []) if (k >= 0) un[T[k].key] = (un[T[k].key] || 0) + 1; }
    else { un[t.key] = (un[t.key] || 0) + 1; if (t.load) trucks.push(i); else if (t.take) takers.push(i); else if (t.bomb) bombers.push(i); else army.push(i); }
  }
  if (hq >= 0) { cx = X[hq]; cy = Y[hq]; } else if (cn) { cx /= cn; cy /= cn; } else if (army.length) { cx = X[army[0]]; cy = Y[army[0]]; }
  const cost = i => T[type[i]].cost * (.35 + .65 * (s.hp[i] + s.sh[i]) / (T[type[i]].hp + T[type[i]].sh)) * (1 + .12 * s.rank[i]), dist = (i, x, y) => { const a = X[i] - x, b = Y[i] - y; return Math.sqrt(a * a + b * b); }, far = (x, y, a, b) => Math.sqrt((x - a) * (x - a) + (y - b) * (y - b));
  // --- what do I know about the others? Only what my units can see, plus what I remember
  const seen = [], targets = []; for (let j = 0; j < s.top; j++) { if (!on[j] || own[j] < 0 || s.P[own[j]].team === team) continue; const t = T[type[j]]; if (t.b) { if (s.knows(team, j)) targets.push(j); if (t.w && s.sees(team, j)) seen.push(j); } else if (s.sees(team, j)) { seen.push(j); A.mem[j] = [s.ser[j], now, type[j], Math.round(cost(j))]; } }
  let foeStr = 0, soft = 1, hard = 1, sky = 0; for (const j in A.mem) { const m = A.mem[j]; if (now - m[1] > 1800 || !on[j] || s.ser[j] !== m[0]) { delete A.mem[j]; continue; } const t = T[m[2]]; if (t.w) foeStr += m[3]; if (t.cls === 3) sky += t.cost; else if (!t.armor) soft += t.cost; else hard += t.cost; }
  // where is the enemy? People know the start places from the map, so the computer may too
  const homes = s.map.starts.map((q, n) => ({ x: q[0], y: q[1], n })).filter(q => far(q.x, q.y, cx, cy) > 12).sort((a, b) => far(a.x, a.y, cx, cy) - far(b.x, b.y, cx, cy) || a.n - b.n);
  let fx = s.w / 2, fy = s.h / 2; if (targets.length) { let bd = 1e9; for (const j of targets) { const d = dist(j, cx, cy); if (d < bd) { bd = d; fx = X[j]; fy = Y[j]; } } } else if (homes.length) { fx = homes[0].x; fy = homes[0].y; }
  let ex = fx - cx, ey = fy - cy; { const d = Math.sqrt(ex * ex + ey * ey) || 1; ex /= d; ey /= d; }
  const cmd = c => s.do(p, c), send = (ids, x, y, run) => { const l = ids.filter(i => { const o = s.ord[i]; return !((o === ORD.FIGHT || o === ORD.MOVE) && far(s.gx[i], s.gy[i], x, y) < 5) && !(s.tgt[i] >= 0 && !run && dist(i, x, y) < 12); }); if (l.length) cmd({ t: 'go', u: l, x, y, run }); };
  // --- repairs
  if (A.lv) for (const i of houses) if (!s.fix[i] && s.prog[i] >= 1 && s.hp[i] < T[type[i]].hp * .65 && P.money > 250) cmd({ t: 'fix', id: i });
  // --- what to build next
  const has = r => cnt[r] || 0, line = C.order.split(' '), want = []; A.save = 0;
  if (!A.calm) {
    const use = P.us - P.mk + (growing ? 30 : 0), refs = Math.min(L.refs, 1 + Math.floor(now / (C === CHARS.dig ? 1500 : 2300)));
    if (hq < 0 && has('factory') && A.lv) want.push('hq'); if (use > -12 && has('power') < 12) want.push('power'); if (!has('refinery')) want.push('refinery');
    const so = {}; for (const r of line) { so[r] = (so[r] || 0) + 1; const n = r === 'refinery' ? has(r) - 1 : has(r); if (n < so[r] && !(r === 'refinery' && has(r) >= refs)) { want.push(r); break; } }
    if (sky > 900 && has('flak') < 1 + Math.floor(sky / 1800)) want.unshift('flak'); if (P.money > 3200) { want.push(has('factory') < 4 ? 'factory' : has('airfield') < 2 ? 'airfield' : 'turret'); if (A.lv > 1 && has('refinery') < refs) want.push('refinery'); }
    // more ore: when the fields near my wells get empty, or there's money for it
    const field = f => houses.some(i => T[type[i]].role === 'refinery' && dist(i, f.x, f.y) < 9), rich = s.oreSpots.filter(f => s.left(f) > 2200), here = rich.filter(field).length, open = rich.filter(f => !field(f) && !targets.some(j => dist(j, f.x, f.y) < 13)).sort((a, b) => far(a.x, a.y, cx, cy) - far(b.x, b.y, cx, cy) || a.x - b.x);
    if (open.length && (here === 0 || has('refinery') < refs) && has('refinery') && growing < L.build) {
      const f = open[0], k = 'refinery' + side, q = s.why(p, k) ? null : s.find(p, k, f.x, f.y, 8);
      if (q) { if (!want.includes('refinery')) want.unshift('refinery'); A.exp = { x: f.x, y: f.y, ok: 1 }; }
      else if (now > 1600 || here === 0) { if (!A.exp || A.exp.ok || now - A.exp.t > 900) A.exp = { x: f.x, y: f.y, t: now, sent: 0 }; const e = A.exp, o = 'outpost' + side; if (s.vis[team][(e.y | 0) * s.w + (e.x | 0)] === 2) { const z = s.why(p, o) ? null : s.find(p, o, e.x, e.y, 9); if (z) { if (P.money >= T[I[o]].cost) cmd({ t: 'build', k: o, x: z[0], y: z[1] }); else A.save = 500; } } else if (!e.sent || now - e.sent > 500) { const g = army.filter(i => !s.grp[i]).sort((a, b) => dist(a, e.x, e.y) - dist(b, e.x, e.y) || a - b).slice(0, A.lv > 1 ? 3 : 2); if (g.length) { e.sent = now; for (const i of g) s.grp[i] = 4; send(g, e.x, e.y); } } }
    } else if (!open.length || A.exp && now - (A.exp.t || now) > 1500) for (const i of army) if (s.grp[i] === 4) s.grp[i] = 0;
    for (const r of want) {
      if (growing >= L.build) break; const k = r + side, t = T[I[k]]; if (s.why(p, k)) continue; if (P.money < t.cost) { A.save = t.cost; break; }
      const j = (s.rnd() - .5) * 9; let x = cx + ex * 3.5 - ey * j, y = cy + ey * 3.5 + ex * j, R = 14; if (r === 'power') { x = cx - ex * 5 - ey * j; y = cy - ey * 5 + ex * j; } else if (r === 'refinery') { const f = A.exp && A.exp.ok ? A.exp : rich.filter(f => far(f.x, f.y, cx, cy) < 20).sort((a, b) => far(a.x, a.y, cx, cy) - far(b.x, b.y, cx, cy))[0] || { x: cx, y: cy }; x = f.x; y = f.y; A.exp = null; }
      else if (r === 'turret' || r === 'cannon') { if (P.alarm && now - P.alarm.t < 1200 && s.rnd() < .5) { x = P.alarm.x; y = P.alarm.y; } else { const h = s.rnd() < .3 ? houses.filter(i => T[type[i]].role === 'refinery' || T[type[i]].role === 'outpost') : []; if (h.length) { const i = h[Math.floor(s.rnd() * h.length)]; x = X[i] + ex * 3; y = Y[i] + ey * 3; } else { x = cx + ex * 7.5 - ey * j; y = cy + ey * 7.5 + ex * j; } } } else if (r === 'flak') { x = cx + ex * 2 - ey * j * .5; y = cy + ey * 2 + ex * j * .5; }
      const q = s.find(p, k, x, y, R) || s.find(p, k, cx, cy, 18); if (q && cmd({ t: 'build', k, x: q[0], y: q[1] }) !== false) growing++; if (!q && A.lv < 2) break;
    }
    // --- what to make next
    const queued = r => { let free = 0; for (const i of houses) if (T[type[i]].key === r + side && s.prog[i] >= 1 && (s.que[i] || []).length < L.queue) free++; return free; }, truck = OF.SIDES[side].truck, max = Math.min(L.trucks, has('refinery') * 2 + 1 + (A.lv > 1 ? 1 : 0));
    let room = queued('factory'); if (room && (un[truck] || 0) < max && P.money >= T[I[truck]].cost) { cmd({ t: 'train', k: truck }); room--; }
    if (A.lv && takers.length + (un.engi || 0) + (un.hack || 0) < 2 && now > 1500) { const free = []; for (let j = 0; j < s.top; j++) if (on[j] && own[j] < 0 && T[type[j]].b && s.knows(team, j)) free.push(j); if (free.length && P.money > 700 && queued('barracks') && !takers.length && !(un[side ? 'hack' : 'engi'])) cmd({ t: 'train', k: side ? 'hack' : 'engi' }); }
    const all = soft + hard + sky, w = {}; let sum = 0;
    for (const k in KIND) {
      const u = KIND[k][side], t = T[I[u]]; if (s.why(p, u) || !queued(t.at) || (un[u] || 0) >= (MOST[k] || 99) || P.money < t.cost) continue; if (k === 'heal' && army.length < 8) continue; let v = LIKE[k] * (C.w[k] ?? 1); if (k === 'scout' && now > 6000 && !C.raid) v *= .4;
      if (L.counter) { if (k === 'troops' || k === 'group') v *= .5 + 1.5 * soft / all; if (k === 'at' || k === 'gun') v *= .5 + 1.5 * hard / all; if (k === 'aa') v *= 1 + 26 * sky / all; if (k === 'at' && sky) v *= 1 + 2 * sky / all; } else if (k === 'aa' && sky) v *= 12; w[k] = v; sum += v;
    }
    const danger = P.alarm && now - P.alarm.t < 300, need = danger || army.length < 5 + now / 900 ? 0 : A.save; let tries = A.lv > 1 ? 4 : 2; if (army.length + bombers.length < L.army) while (sum > 0 && tries--) { let r = s.rnd() * sum, k; for (k in w) { r -= w[k]; if (r <= 0) break; } const u = KIND[k][side], t = T[I[u]]; if (P.money - t.cost >= need * .75) cmd({ t: 'train', k: u }); }
    if (has('lab') && P.ups.length < L.ups && P.money > 1300) { const u = UPS.filter(u => u.side === side && !P.ups.includes(u.key)); if (u.length) cmd({ t: 'up', k: u[Math.floor(s.rnd() * u.length)].key }); }
  }
  // --- engineers
  for (const i of takers) if (s.ord[i] !== ORD.TAKE) { let b = -1, bd = 1e9; for (let j = 0; j < s.top; j++) if (on[j] && T[type[j]].b && own[j] < 0 && s.knows(team, j) && !takers.some(q => q !== i && s.ord[q] === ORD.TAKE && s.spot[q] === j + 1)) { const d = dist(j, X[i], Y[i]); if (d < bd) { bd = d; b = j; } } if (b >= 0) cmd({ t: 'take', u: [i], id: b }); }
  // --- scouting: one quick unit looks at places nobody has seen yet
  if (A.scout >= 0 && (!on[A.scout] || own[A.scout] !== p || s.grp[A.scout] !== 3)) A.scout = -1;
  if (now > (A.lv > 1 ? 300 : 900)) {
    if (A.scout < 0 && army.length > 2 && (!A.scoutT || now - A.scoutT > 1800)) { const q = army.filter(i => !s.grp[i]).sort((a, b) => T[type[b]].v - T[type[a]].v || a - b)[0]; if (q !== undefined) { A.scout = q; A.scoutT = now; s.grp[q] = 3; } }
    if (A.scout >= 0) { const i = A.scout, places = [...homes, ...s.oreSpots].filter(f => !s.vis[team][(f.y | 0) * s.w + (f.x | 0)]).sort((a, b) => dist(i, a.x, a.y) - dist(i, b.x, b.y) || a.x - b.x); if (!places.length) { s.grp[i] = 0; A.scout = -1; } else if (s.ord[i] === ORD.IDLE || s.tgt[i] >= 0) cmd({ t: 'go', u: [i], x: places[0].x, y: places[0].y, run: true }); }
  }
  // --- hurt units go home for a moment
  if (L.back) for (const i of army) { const t = T[type[i]]; if (s.grp[i] === 5) { if (t.sh ? s.sh[i] > s.maxSh(i) * .85 : s.hp[i] > t.hp * .8 || now - s.hurtT[i] > 500) s.grp[i] = 0; } else if (t.cost >= 450 && t.cls !== 2 && s.hp[i] < t.hp * (t.sh ? .6 : .34) && s.sh[i] < 5 && now - s.hurtT[i] < 40 && dist(i, cx, cy) > 10) { s.grp[i] = 5; cmd({ t: 'go', u: [i], x: cx + ex * 3, y: cy + ey * 3, run: true }); } }
  // --- the army
  const main = army.filter(i => s.grp[i] === 0 || s.grp[i] === 1), str = main.reduce((a, i) => a + cost(i), 0), gx = cx + ex * 8, gy = cy + ey * 8; if (!A.need) A.need = C.first * L.first;
  const alarm = P.alarm && now - P.alarm.t < 100 ? P.alarm : null, foesAt = (x, y, r) => { let v = 0; for (const j of seen) if (T[type[j]].w && dist(j, x, y) < r) v += cost(j); return v; };
  if (alarm) { const v = foesAt(alarm.x, alarm.y, 11); const at = main.filter(i => A.mode !== 'attack' || s.grp[i] !== 1 || v > str * .35 && A.lv > 1 || dist(i, alarm.x, alarm.y) < 14); send(at, alarm.x, alarm.y); }
  if (A.mode === 'gather' || A.mode === 'back') {
    if (A.mode === 'back' && now - A.since > 240) A.mode = 'gather'; if (!alarm) send(main.filter(i => dist(i, gx, gy) > 7 && s.ord[i] === ORD.IDLE), gx, gy);
    const home = main.filter(i => dist(i, gx, gy) < 13), hs = home.reduce((a, i) => a + cost(i), 0), full = army.length >= L.army * .8;
    if (!A.calm && A.mode === 'gather' && now > L.start * TPS && now - A.since > L.pause * TPS && home.length > 2 && (hs >= A.need || full) && (full || !L.counter || hs > foeStr * .8 || now - A.since > 3600)) { A.mode = 'attack'; A.since = now; A.foe = -1; for (const i of home) s.grp[i] = 1; A.need = Math.min(A.need * L.grow + 200, 14000); }
  }
  if (A.mode === 'attack') {
    const g = main.filter(i => s.grp[i] === 1), gs = g.reduce((a, i) => a + cost(i), 0); let mx = 0, my = 0; for (const i of g) { mx += X[i]; my += Y[i]; } mx /= g.length || 1; my /= g.length || 1; if (!A.big || now - A.since < 60) A.big = gs;
    if (g.length < 2 || (gs < A.big * .22 && A.lv)) { A.mode = 'back'; A.since = now; for (const i of g) s.grp[i] = 0; cmd({ t: 'go', u: g, x: cx, y: cy, run: true }); }
    else {
      const near = foesAt(mx, my, 11), mine = g.reduce((a, i) => a + (dist(i, mx, my) < 11 ? cost(i) : 0), 0);
      if (L.back && near > mine * 1.9 && now - A.since > 100) { A.mode = 'back'; A.since = now; for (const i of g) s.grp[i] = 0; if (side && P.has.radar && now >= (P.cool.blink ?? 1e9)) cmd({ t: 'pow', k: 'blink', x: cx, y: cy + 3, u: g.sort((a, b) => T[type[b]].cost - T[type[a]].cost || a - b) }); cmd({ t: 'go', u: g, x: gx, y: gy, run: true }); }
      else {
        if (A.foe < 0 || !on[A.foe] || own[A.foe] < 0 || s.P[own[A.foe]].team === team || !targets.includes(A.foe)) { A.foe = -1; let bs = 1e9; for (const j of targets) { const t = T[type[j]], v = dist(j, mx, my) + (t.w ? 5 : t.role === 'refinery' || t.role === 'factory' ? -6 : t.role === 'hq' ? 0 : 2); if (v < bs) { bs = v; A.foe = j; } } }
        if (A.foe >= 0) { A.tx = X[A.foe]; A.ty = Y[A.foe]; } else { const q = [...homes, ...s.oreSpots].filter(f => s.vis[team][(f.y | 0) * s.w + (f.x | 0)] !== 2).sort((a, b) => s.vis[team][(a.y | 0) * s.w + (a.x | 0)] - s.vis[team][(b.y | 0) * s.w + (b.x | 0)] || far(a.x, a.y, mx, my) - far(b.x, b.y, mx, my))[0]; if (q) { A.tx = q.x; A.ty = q.y; } }
        send(g.filter(i => s.ord[i] === ORD.IDLE || far(s.gx[i], s.gy[i], A.tx, A.ty) > 8), A.tx, A.ty); if (now - A.since > 600 && now % 400 < A.every) for (const i of main) if (!s.grp[i] && A.lv > 1 && !alarm) s.grp[i] = 1;   // fresh units follow
        if (L.micro) for (const i of g) { const t = T[type[i]], j = s.tgt[i]; if (j >= 0 && t.w && t.w.reach > 4.9 && t.cls !== 3 && s.cd[i] > 14 && s.gap(i, j) < t.w.reach - 1.4 && T[type[j]].w && T[type[j]].w.reach < t.w.reach - .8 && s.ord[i] === ORD.FIGHT) { const d = dist(i, X[j], Y[j]) || 1; s.dx[i] = (X[i] - X[j]) / d; s.dy[i] = (Y[i] - Y[j]) / d; } }
      }
    }
  }
  // --- small quick groups hunt trucks
  if (A.lv > 0 && (C.raid || A.lv > 1) && now > 2400) {
    const r = army.filter(i => s.grp[i] === 2); if (!r.length && now - (A.raidT || 0) > (C.raid ? 1100 : 2600)) { const q = army.filter(i => !s.grp[i] && T[type[i]].v > 2.05 && T[type[i]].w).slice(0, C.raid ? 6 : 4); if (q.length > 2) { A.raidT = now; for (const i of q) s.grp[i] = 2; } }
    if (r.length) { const w = targets.filter(j => T[type[j]].role === 'refinery').sort((a, b) => dist(a, X[r[0]], Y[r[0]]) - dist(b, X[r[0]], Y[r[0]]) || a - b)[0], q = w >= 0 ? s.nearOre(X[w], Y[w], 300) : homes[0]; const tr = seen.filter(j => T[type[j]].load); if (r.length < 2 || !q) for (const i of r) s.grp[i] = 0; else if (tr.length) { const j = tr.sort((a, b) => dist(a, X[r[0]], Y[r[0]]) - dist(b, X[r[0]], Y[r[0]]) || a - b)[0]; const l = r.filter(i => s.tgt[i] !== j); if (l.length) cmd({ t: 'hit', u: l, id: j }); } else send(r, q.x, q.y, A.lv > 2 && dist(r[0], q.x, q.y) > 12); }
  }
  // --- bombers pick a rich target without much flak around it
  if (bombers.length && targets.length) { const ready = bombers.filter(i => s.load[i] && s.ord[i] === ORD.IDLE); if (ready.length >= Math.min(2, bombers.length)) { let b = -1, bs = -1e9; for (const j of targets) { const t = T[type[j]]; let v = t.cost - dist(j, cx, cy) * 12 - (t.w ? 700 : 0); for (const q of targets) if (T[type[q]].w && T[type[q]].w.air && dist(q, X[j], Y[j]) < 9) v -= 600; if (v > bs) { bs = v; b = j; } } if (b >= 0) cmd({ t: 'hit', u: ready, id: b }); } }
  // --- special powers
  if (L.powers) {
    const ready = k => (POWERS[k].side < 0 || POWERS[k].side === side) && P.has[POWERS[k].needs] && now >= (P.cool[k] ?? 1e9), big = side ? 'ray' : 'strike';
    if (ready(big)) { let b = null, bv = 1500; for (const j of [...targets, ...seen]) { let v = 0; for (const q of [...targets, ...seen]) if (dist(q, X[j], Y[j]) < 2.8 && T[type[q]].cls !== 3) v += T[type[q]].cost * (T[type[q]].b ? .7 : 1); if (v > bv) { bv = v; b = j; } } if (b !== null) cmd({ t: 'pow', k: big, x: X[b], y: Y[b] }); }
    if (!side && ready('fix')) { for (const i of main) { let v = 0; for (const q of main) if (dist(q, X[i], Y[i]) < 4 && s.hp[q] < T[type[q]].hp * .6) v += T[type[q]].cost; if (v > 1400) { cmd({ t: 'pow', k: 'fix', x: X[i], y: Y[i] }); break; } } }
    if (A.mode === 'attack' && ready('scan') && A.foe >= 0 && !s.sees(team, A.foe)) cmd({ t: 'pow', k: 'scan', x: A.tx, y: A.ty });
  }
};
if (typeof module !== 'undefined') module.exports = OF;
}
