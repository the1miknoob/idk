'use strict';
// Hold the Road: the rules. Nothing in here draws or makes a sound, so the same file also runs in Node, where a computer player tests every map.
// One battle is one big object S. step(S) moves everything 1/30 of a second further. What happened is written into S.ev, so the page can show it.
const Road = (() => {
  const D = typeof module !== 'undefined' ? require('./data.js') : RoadData;
  const W = 16, H = 10, N = W * H, DT = 1 / 30, SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]], CORNERS = [[1, 1], [-1, 1], [1, -1], [-1, -1]], ALL = SIDES.concat(CORNERS);
  const HOPS = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
  const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H, far = (a, b, c, d) => Math.hypot(a - c, b - d), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // Dice that always roll the same for the same seed: that's why the daily battle is the same for everyone
  function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hash(text) { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
  const ev = (S, k, x, y, o) => { if (S.show) S.ev.push(Object.assign({ k, x, y }, o)); };

  // ---- Roads: a way is a line through tiles with rounded corners. Enemies only remember how far along it they are. ----
  function makeWay(tiles, round = .45) {
    const c = tiles.map(p => [p[0] + .5, p[1] + .5]).filter((p, i, a) => !i || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]), s = Math.sign;
    const k = c.filter((p, i) => !i || i === c.length - 1 || s(p[0] - c[i - 1][0]) !== s(c[i + 1][0] - p[0]) || s(p[1] - c[i - 1][1]) !== s(c[i + 1][1] - p[1]));
    const p = [k[0]], l = [0];
    for (let i = 1; i < k.length - 1; i++) {
      const a = k[i - 1], b = k[i], d = k[i + 1], la = far(a[0], a[1], b[0], b[1]) || 1, ld = far(b[0], b[1], d[0], d[1]) || 1, r = Math.min(round, la / 2, ld / 2);
      const u = [b[0] + (a[0] - b[0]) / la * r, b[1] + (a[1] - b[1]) / la * r], v = [b[0] + (d[0] - b[0]) / ld * r, b[1] + (d[1] - b[1]) / ld * r];
      for (let j = 0; j <= 4; j++) { const f = j / 4, g = 1 - f; p.push([g * g * u[0] + 2 * f * g * b[0] + f * f * v[0], g * g * u[1] + 2 * f * g * b[1] + f * f * v[1]]); }
    }
    if (k.length > 1) p.push(k[k.length - 1]); else p.push([k[0][0] + .01, k[0][1]]);
    for (let i = 1; i < p.length; i++) l.push(l[i - 1] + far(p[i][0], p[i][1], p[i - 1][0], p[i - 1][1]));
    return { p, l, len: l[l.length - 1], tiles };
  }
  // Where is something that's `s` tiles along the way? (e.i remembers the last corner, so it doesn't have to search)
  function put(e) {
    const P = e.way.p, l = e.way.l; let i = e.i; while (i < l.length - 2 && l[i + 1] <= e.s) i++; while (i > 0 && l[i] > e.s) i--; e.i = i;
    const a = P[i], b = P[i + 1], f = (e.s - l[i]) / (l[i + 1] - l[i] || 1), dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1;
    e.a = Math.atan2(dy, dx); e.x = a[0] + dx * f - dy / n * e.lane; e.y = a[1] + dy * f + dx / n * e.lane;
  }
  const spotAt = (way, s) => { const e = { way, i: 0, s, lane: 0 }; put(e); return e; };
  const edge = (x, y) => x <= 0 ? [-1, y] : x >= W - 1 ? [W, y] : y <= 0 ? [x, -1] : y >= H - 1 ? [x, H] : [x, y];
  // '0,3 8,3 8,6' → every tile on that line, and one tile outside of the map where they come from
  function line(text) {
    const k = text.split(' ').map(p => p.split(',').map(Number)), out = [edge(k[0][0], k[0][1]), k[0]];
    for (let i = 1; i < k.length; i++) { let [x, y] = k[i - 1]; const [a, b] = k[i]; for (let g = 0; g < 40 && (Math.abs(x - a) > .01 || Math.abs(y - b) > .01); g++) { x += clamp(a - x, -1, 1); y += clamp(b - y, -1, 1); out.push([x, y]); } }
    return out;
  }
  function land(map) {
    const cell = map.rows.join('').split(''), road = new Uint8Array(N), rail = new Uint8Array(N), starts = [], bases = [];
    cell.forEach((c, i) => { const x = i % W, y = i / W | 0; if (/[S123]/.test(c)) starts.push({ x, y, n: c }); if (/[Bab]/.test(c)) bases.push({ x, y }); if (/[#=DiS123Bab]/.test(c)) road[i] = 1; });
    starts.sort((a, b) => a.n < b.n ? -1 : a.n > b.n ? 1 : 0);
    const R = map.rail ? makeWay(line(map.rail)) : null, V = map.water ? makeWay(line(map.water)) : null; if (R) for (const [x, y] of R.tiles) if (inside(x, y)) rail[y * W + x] = 1;
    return { cell, road, rail, starts, bases, railWay: R, waterWay: V, moves: !!map.open || cell.includes('D'), lamps: cell.map((c, i) => c === 'L' ? [i % W + .5, (i / W | 0) + .5] : 0).filter(Boolean) };
  }
  const canWalk = (S, i) => { const c = S.land.cell[i]; if (S.map.open) return !/[TR~hL]/.test(c) && !(S.at[i] && S.at[i].type !== 'tank'); return S.land.road[i] === 1 && !(c === 'D' && S.bridge.open > 0); };
  // How far is every tile from the nearest base? (spreads out from the bases like water)
  function flood(S) {
    const d = new Int16Array(N).fill(-1), q = []; for (const b of S.land.bases) { d[b.y * W + b.x] = 0; q.push(b.y * W + b.x); }
    for (let k = 0; k < q.length; k++) { const i = q[k], x = i % W, y = i / W | 0; for (const [a, b] of SIDES) { const j = (y + b) * W + x + a; if (inside(x + a, y + b) && d[j] < 0 && canWalk(S, j)) { d[j] = d[i] + 1; q.push(j); } } }
    return d;
  }
  // Follow those numbers down to the base, straight ahead whenever that's just as short
  function walk(dist, x, y, dx = 1, dy = 0) {
    const out = [[x, y]]; let d = dist[y * W + x]; if (d < 0) return null;
    while (d > 0) { let best = null; for (const [a, b] of [[dx, dy], ...SIDES]) if (inside(x + a, y + b) && dist[(y + b) * W + x + a] === d - 1) { best = [a, b]; break; } if (!best) return null; [dx, dy] = best; x += dx; y += dy; d--; out.push([x, y]); }
    return out;
  }
  function layWays(S) {
    const L = S.land, map = S.map;
    if (map.ways && !L.moves) S.ways = S.ways || map.ways.map(w => makeWay(line(w)));
    else { S.dist = flood(S); S.ways = L.starts.map(s => { const e = edge(s.x, s.y), w = walk(S.dist, s.x, s.y, Math.sign(s.x - e[0]), Math.sign(s.y - e[1])); return w && makeWay(e[0] === s.x && e[1] === s.y ? w : [e, ...w]); }).filter(Boolean); }
    S.sky = S.ways.map(w => { const u = spotAt(w, w.len / 3), v = spotAt(w, w.len * .67); return makeWay([w.tiles[0], [u.x - .5, u.y - .5], [v.x - .5, v.y - .5], w.tiles[w.tiles.length - 1]], 2.5); });
    S.spots = null;
  }
  // The road changed (a new wall, the bridge): everybody on the ground looks for the way again
  function reroute(S) {
    layWays(S);
    for (const e of S.foes) if (!e.d.air && !e.d.on && !e.dead) {
      const x = clamp(Math.floor(e.x), 0, W - 1), y = clamp(Math.floor(e.y), 0, H - 1); if (e.x < 0 || e.y < 0 || e.x > W || e.y > H) { const w = S.ways[e.n % S.ways.length]; if (w) { e.way = w; e.i = 0; } continue; }
      if (e.friend) continue;
      const w = walk(S.dist, x, y, Math.round(Math.cos(e.a)), Math.round(Math.sin(e.a))); if (!w) continue;
      const way = makeWay([[e.x - .5, e.y - .5], ...(w.length > 1 ? w.slice(1) : w)]); e.way = way; e.s = 0; e.i = 0; e.lane *= .3;
    }
  }
  // Points along everything that drives, every half tile: for mines, walls, planes and the computer player
  function spots(S) {
    if (S.spots) return S.spots; const out = []; for (const way of S.ways.concat(S.land.railWay || [], S.land.waterWay || [])) for (let s = .7; s < way.len - .4; s += .5) { const p = spotAt(way, s); if (p.x > 0 && p.y > 0 && p.x < W && p.y < H) out.push({ x: p.x, y: p.y, s, way }); }
    return S.spots = out;
  }

  // ---- A new battle ----
  function begin(o) {
    const map = o.map, L = D.levels[o.diff] || D.levels.normal, tw = o.twist || {}, camp = o.camp || {}, c = {};
    for (const [id, , , , cost, mod] of D.camp) { const n = clamp(camp[id] | 0, 0, cost.length); for (const k in mod) c[k] = (c[k] || 0) + mod[k] * n; }
    const plus = k => 1 + (c[k] || 0), t = k => tw[k] || 1;
    const m = { hp: L.hp * t('hp'), speed: L.speed * t('speed'), dmg: plus('dmg') * t('dmg'), range: plus('range') * t('range'), price: plus('price') * t('price'), up: plus('up') * t('price'), sell: .7 + (c.sell || 0), cool: plus('cool'), strike: plus('strike'), armor: plus('armor') * t('harm'), early: plus('early'), tank: plus('tank'), chess: plus('chess'), save: c.save || 0, drop: c.drop || 0, free: c.free || 0, power: t('power'), coin: t('coin') * (map.pay || 1), score: L.score };
    const hearts = L.hearts + (c.hearts || 0);
    const S = { map, diff: o.diff || 'normal', mode: o.mode || 'campaign', seed: o.seed >>> 0 || hash(map.id || 'x'), m, t: 0, wave: 0, total: o.mode === 'endless' ? Infinity : o.waves || map.waves, coins: Math.round((map.coins * L.start + (c.start || 0)) * t('start')), hearts, top: hearts, score: 0, over: 0,
      foes: [], shots: [], towers: [], mines: [], fires: [], smoke: [], blocks: [], q: [], wip: {}, timer: -1, ev: [], show: !!o.show, id: 1, tick: 0, focus: null, last: null, cd: { strike: 0, smoke: 0, fix: 0, drop: 20 }, can: o.towers || null, land: land(map), at: new Array(N).fill(null),
      count: { kills: 0, air: 0, hidden: 0, boss: 0, parts: 0, early: 0, fall: 0, promo: 0, hack: 0, trains: 0 }, by: {}, built: 0, leaked: 0, seen: {}, storm: 0, bridge: { open: 0, cool: 0 }, front: map.front ? map.front[0] : 0, hurry: 0 };
    S.rnd = rng(S.seed + 99); layWays(S); S.next = groups(S, 1); return S;
  }

  // ---- What comes in wave n? Always the same for the same seed. ----
  const swell = n => 1 + .2 * (n - 1) + .012 * (n - 1) * (n - 1);
  const hpAt = (S, n) => (1 + .045 * (n - 1)) * (S.total === Infinity && n > S.map.waves ? Math.pow(1.135, n - S.map.waves) : 1);
  function groups(S, n) {
    const map = S.map, r = rng(S.seed * 31 + n * 7919), out = [], endless = S.total === Infinity, ways = S.ways.length || 1; let at = 0;
    const add = (k, c, way, when) => { const f = D.foes[k]; c = Math.max(1, Math.round(c)); let gap = f.gap * Math.max(.5, 1 - n * .018); if (!f.boss && c * gap > 17) gap = 17 / c; out.push({ k, n: c, gap, at: when === undefined ? at : when, way }); if (when === undefined) at += c * gap * (.45 + r() * .3) + .8; };
    if (map.script && map.script[n - 1]) { map.script[n - 1].split(' ').forEach((g, i) => { const [k, c] = g.split('*'); add(k, +c * (S.m.power || 1), i % ways); }); return out; }
    let left = map.power * S.m.power * swell(n) * (n % 5 === 0 ? 1.25 : n % 5 === 1 && n > 1 ? .82 : 1);
    const pool = map.pool, kinds = Object.keys(pool).filter(k => pool[k] <= n), many = kinds.filter(k => !D.foes[k].few), few = kinds.filter(k => D.foes[k].few);
    let boss = (map.boss || {})[n]; if (endless && n > map.waves && n % 8 === 0) boss = ['stomper', 'ship', 'crab', 'whale'][n / 8 % 4] + '*' + (1 + Math.floor((n - map.waves) / 16));
    if (boss) { left *= .6; boss.split(' ').forEach((g, i) => { const [k, c = 1] = g.split('*'); add(k, +c, i % ways, 1.5 + i * 7); }); }
    // the helpers: only a few of them, in the middle of the others
    for (const k of few) if (pool[k] === n || r() < .38) { const c = Math.min(4, 1 + Math.floor(n / 9)); add(k, c, Math.floor(r() * ways), 2 + r() * 3); left -= c * D.foes[k].threat * .8; }
    left = Math.max(left, map.power * .6);
    const fresh = many.filter(k => pool[k] === n && n > 1), rest = many.filter(k => !fresh.includes(k)), pick = [...fresh], want = Math.min(many.length, 1 + Math.floor(r() * 2.6) + (n > 7 ? 1 : 0));
    while (pick.length < want && rest.length) pick.push(rest.splice(Math.floor(Math.pow(r(), .75) * rest.length), 1)[0]);
    const share = pick.map(k => fresh.includes(k) ? .8 : .5 + r()), sum = share.reduce((a, b) => a + b, 0);
    pick.forEach((k, i) => { const c = left * share[i] / sum / D.foes[k].threat; if (c < .4 && out.length) return; if (ways > 1 && c >= 4 && r() < .5) { const w = (n + i) % ways, t = at; add(k, c / 2, w); add(k, c / 2, (w + 1) % ways, t); } else add(k, c, (n + i) % ways); });
    return out;
  }
  function call(S, auto) {
    if (S.over || S.wave >= S.total || S.q.length) return -1; let bonus = 0;
    if (!auto && S.wave > 0 && S.timer > 0) { bonus = Math.round(S.timer * (.9 + S.wave * .07) * S.m.early); S.coins += bonus; S.score += bonus; S.count.early++; }
    const n = ++S.wave, list = S.next, w = S.wip[n] = { left: 0, leaks: 0 }; S.timer = -1;
    for (const g of list) for (let i = 0; i < g.n; i++) { const f = D.foes[g.k]; S.q.push({ at: S.t + .3 + g.at + i * g.gap, k: g.k, way: g.way, w: n }); w.left += 1 + (f.wagons || 0); }
    S.q.sort((a, b) => a.at - b.at); S.next = n < S.total ? groups(S, n + 1) : []; ev(S, 'wave', 0, 0, { n, bonus, list }); return bonus;
  }
  function add(S, k, way, s, w, n) {
    const d = D.foes[k], mul = S.m.hp * hpAt(S, w), hp = d.hp * mul;
    const e = { id: S.id++, k, d, way, s, i: 0, w, n: n || 0, lane: d.boss || d.on || S.map.id === 'chess' ? 0 : (S.rnd() - .5) * .34, x: 0, y: 0, ox: 0, oy: 0, a: 0, v: 0, hp, max: hp, mul, sh: 0, shMax: 0, armor: d.armor || 0, size: d.size, stun: 0, frozen: 0, slow: 0, weak: 0, boost: 1, scrap: 0, jam: 0, seen: 1, hid: 0, under: 0, cd: 1 + S.rnd(), hit: -9, rem: 0, T: d.dig ? 1 + S.rnd() * 3 : 0 };
    if (d.parts) { e.parts = d.parts.map(([role, h]) => ({ role, hp: h * mul, max: h * mul })); e.cd2 = 3; e.cd3 = 4; }
    put(e); e.ox = e.x; e.oy = e.y; e.rem = way.len - s; S.foes.push(e); if (!S.seen[k]) { S.seen[k] = 1; ev(S, 'new', e.x, e.y, { kind: k }); } return e;
  }
  function spawn(S, q) {
    const d = D.foes[q.k], L = S.land, i = q.way % S.ways.length, way = d.on === 'rail' ? L.railWay || S.ways[i] : d.on === 'water' ? L.waterWay || S.ways[i] : d.air ? S.sky[i] : S.ways[i]; let s = 0;
    if (S.map.front) { while (s < way.len - 6 && spotAt(way, s).x < S.front - .4) s += .25; ev(S, 'smoke', spotAt(way, s).x, spotAt(way, s).y); }
    const e = add(S, q.k, way, s, q.w, q.way);
    if (d.wagons) { let f = e; e.train = 1; for (let j = 0; j < d.wagons; j++) { const g = add(S, 'wagon', way, s - .85 * (j + 1), q.w, j); g.pull = f; f = g; } }
    if (d.boss) ev(S, 'boss', e.x, e.y, { kind: q.k });
  }

  // ---- Hitting things ----
  const ok = (e, st) => !e.dead && !e.friend && !e.under && (!e.hid || st.see) && (e.d.air ? st.air : st.ground);
  const alive = (e, role) => { let n = 0; for (const p of e.parts) if (p.role === role && p.hp > 0) n++; return n; };
  // Which part of a giant does this shot go for? The one you tapped, or any of them
  function partFor(S, e) { if (!e.parts) return -1; const f = S.focus; if (f && f.e === e && f.part >= 0 && e.parts[f.part].hp > 0) return f.part; if (f && f.e === e && f.part < 0) return -1; const a = []; e.parts.forEach((p, i) => { if (p.hp > 0) a.push(i); }); return a.length && S.rnd() < .55 ? a[Math.floor(S.rnd() * a.length)] : -1; }
  function hurt(S, e, dmg, o) {
    if (e.dead || dmg <= 0) return; const t = o.t; dmg *= 1 + e.weak; e.hit = S.t;
    if (e.sh > 0) { const d = o.energy ? dmg * .5 : dmg; e.sh -= d; if (t) t.dealt += Math.min(d, d + e.sh); if (e.sh > 0) return; dmg = -e.sh * (o.energy ? 2 : 1); e.sh = 0; ev(S, 'pop', e.x, e.y, { e }); if (dmg <= 0) return; }
    const ar = Math.max(0, e.armor) * (1 - (o.ap || 0)) * (o.dt || 1); dmg = Math.max(dmg * .2, dmg - ar);
    if (e.parts) {
      if (o.wide) { e.parts.forEach((p, i) => { if (p.hp > 0) hitPart(S, e, i, dmg * .4, t); }); dmg *= .6; }
      else if (o.part >= 0 && e.parts[o.part].hp > 0) { hitPart(S, e, o.part, dmg, t); return; }
      if (alive(e, 'shell')) dmg *= .25;
    }
    if (t) t.dealt += Math.min(dmg, e.hp); e.hp -= dmg; if (e.hp <= 0) kill(S, e, t);
  }
  function hitPart(S, e, i, dmg, t) { const p = e.parts[i]; if (t) t.dealt += Math.min(dmg, p.hp); p.hp -= dmg; p.hit = S.t; if (p.hp > 0) return; p.hp = 0; S.count.parts++; const c = Math.round(18 * S.m.coin); S.coins += c; ev(S, 'part', e.x, e.y, { e, part: i, role: p.role, coin: c }); e.hp -= e.max * .06; if (S.focus && S.focus.e === e && S.focus.part === i) S.focus.part = -1; if (e.hp <= 0) kill(S, e, t); }
  function gone(S, e) { const w = S.wip[e.w]; if (S.focus && S.focus.e === e) S.focus = null; if (w && --w.left <= 0) waveDone(S, e.w); }
  function kill(S, e, t, why) {
    if (e.dead) return; e.dead = 1; const d = e.d, c = e.friend ? 0 : Math.round(d.coin * S.m.coin * (1 + e.scrap)); S.coins += c; S.score += Math.round(d.threat * 10 * S.m.score);
    const n = S.count; n.kills++; if (d.air) n.air++; if (d.hidden) n.hidden++; if (d.boss) n.boss++; if (d.wagons) n.trains++;
    if (t) { t.kills++; S.by[t.type] = (S.by[t.type] || 0) + 1; }
    ev(S, 'die', e.x, e.y, { e, coin: c, why });
    if (d.burst && why !== 'fall') { const w = S.wip[e.w]; for (let i = 0; i < d.burst[1]; i++) { const kid = d.burst[0], way = d.on ? S.ways[0] : e.way; if (d.on) { const near = spots(S).filter(p => p.way === way).sort((a, b) => far(a.x, a.y, e.x, e.y) - far(b.x, b.y, e.x, e.y))[0]; const g = add(S, kid, way, near ? near.s : 0, e.w, i); g.stun = .3; } else { const g = add(S, kid, way, Math.max(0, e.s - .1 - i * .28), e.w, i); g.stun = .15; } if (w) w.left++; } }
    gone(S, e);
    if (t && t.st.promo && t.kills >= t.st.promo && !t.queen) { t.queen = 1; t.type = 'queen'; t.tier = 1; t.path = ''; refit(S, t); n.promo++; ev(S, 'promo', t.x, t.y, { t }); }
  }
  function blast(S, x, y, r, dmg, o) {
    for (let i = 0, n = S.foes.length; i < n; i++) { const e = S.foes[i]; if (e.dead || e.friend || (e.under && !o.deep) || (e.d.air ? !o.air : o.ground === 0)) continue; const d = far(e.x, e.y, x, y), rr = r + e.size * .6; if (d > rr) continue;
      if (o.stun) e.stun = Math.max(e.stun, o.stun * (e.d.boss ? .3 : 1)); if (o.push && !e.d.boss && !e.pull && !e.train) e.s = Math.max(0, e.s - o.push * (e.d.threat > 8 ? .4 : 1)); if (o.strip) e.armor = Math.max(0, e.armor - o.strip);
      hurt(S, e, dmg * (d < r * .5 ? 1 : 1 - .5 * (d - r * .5) / (rr - r * .5)), { t: o.t, ap: o.ap, wide: 1 }); }
    ev(S, 'boom', x, y, { r, big: dmg > 200, kind: o.kind, sky: o.air && o.up });
  }
  function harm(S, t, dmg) { if (t.broken || t.gone) return; const g = t.guard ? .35 : 1; t.hp -= dmg * S.m.armor * g; t.hurtAt = S.t; if (t.hp <= 0) { t.hp = 0; t.broken = 1; t.go = null; ev(S, 'break', t.x, t.y, { t }); } }
  function waveDone(S, n) {
    delete S.wip[n]; const w = S.leaks && S.leaks[n], bonus = Math.round((20 + 3 * n) * S.m.coin), saved = Math.min(30 * (S.m.save > .03 ? 2 : 1), Math.floor(S.coins * S.m.save)); S.coins += bonus + saved; S.score += Math.round(40 * S.m.score);
    for (const t of S.towers) if (t.broken) { t.broken = 0; t.hp = t.st.hp * .6; }
    if (S.map.front) { const f = S.map.front, was = S.front; S.front = clamp(S.front + (w ? 1 : -1), f[1], f[2]); if (S.front !== was) ev(S, 'front', S.front, 5, { by: S.front - was }); for (const t of S.towers) t.lost = t.x < S.front ? 1 : 0; }
    ev(S, 'done', 0, 0, { n, bonus, saved });
  }

  // ---- Towers ----
  const cache = {};
  function stats(type, tier, path) { const key = type + tier + path; if (cache[key]) return cache[key]; const d = D.towers[type], s = Object.assign({}, d.st); if (tier > 1) Object.assign(s, d.up[3]); if (tier > 2) Object.assign(s, d[path][3]); if (tier > 3) Object.assign(s, d[path + '2'][3]); return cache[key] = s; }
  function refit(S, t) {
    const old = t.st; t.st = stats(t.type, t.tier, t.path); t.hp = old ? Math.min(t.st.hp, t.hp + t.st.hp - old.hp) : t.st.hp; if (!t.mode || (old && t.st.mode && t.st.mode !== old.mode)) t.mode = t.st.mode || 'first'; if (!old || t.st.do !== old.do) t.mode = t.st.mode || 'first';
    if (t.st.do === 'field') { while ((t.planes = t.planes || []).length < t.st.planes) t.planes.push({ x: t.x, y: t.y, ox: t.x, oy: t.y, a: 0, ph: t.planes.length * Math.PI * 2 / t.st.planes, cd: 0 }); if (t.rx === undefined) { const s = bestSpot(S, t.x, t.y); t.rx = s.x; t.ry = s.y; } }
    tune(S);
  }
  const cover = (S, x, y, r) => { let n = 0; for (const p of spots(S)) if (far(p.x, p.y, x, y) <= r) n++; return n / 2; };
  function bestSpot(S, x, y) { let b = { x, y }, v = -1; for (const p of spots(S)) { const c = cover(S, p.x, p.y, 1.5) - far(p.x, p.y, x, y) * .15; if (c > v) { v = c; b = p; } } return b; }
  const hill = (S, t) => S.land.cell[Math.floor(t.y) * W + Math.floor(t.x)] === 'h' && t.type !== 'tank' ? 1.25 : 1;
  // Who helps whom? (radars, castles, queens) and how far everybody sees right now
  function tune(S) {
    for (const t of S.towers) { t.rb = 0; t.fb = 0; t.guard = 0; t.mates = 0; }
    for (const a of S.towers) if (!a.broken && !a.lost && a.off <= 0) { const s = a.st; if (s.boost || s.guard || s.court || s.team) for (const t of S.towers) if (t !== a) { const d = far(a.x, a.y, t.x, t.y);
      if (s.boost && d <= a.r + .3) { t.rb = Math.max(t.rb, s.boost); t.fb = Math.max(t.fb, s.fast || 0); } if (s.guard && d < 1.5) t.guard = 1; if (s.court && d < 3.2 && D.towers[t.type].chess) t.fb = Math.max(t.fb, s.court); if (s.team && d < 1.5 && t.type === 'pawn') a.mates++; } }
    const haste = S.hurry > 0 ? .3 : 0; for (const t of S.towers) { t.fb += haste; t.r = t.st.range * (t.st.do === 'field' || t.st.range > 9 ? 1 : (1 + t.rb) * S.m.range * hill(S, t) * (t.st.do === 'radar' ? 1 : 1 - .4 * S.storm)); }
  }
  const price = (S, type) => type === 'gun' && S.m.free && !S.gift ? 0 : Math.round(D.towers[type].cost * S.m.price / 5) * 5;
  const allowed = (S, type) => { const d = D.towers[type]; return !!d && (d.only === 'open' ? !!S.map.open : S.map.only ? S.map.only.includes(type) : !S.can || S.can.includes(type)); };
  // Can this tower stand here? '' = yes, otherwise why not
  function cannot(S, type, x, y, free) {
    if (!allowed(S, type)) return 'type'; if (!inside(x, y)) return 'out'; const i = y * W + x, c = S.land.cell[i], d = D.towers[type];
    if (S.map.front && x < S.front) return 'front'; if (S.at[i]) return 'taken'; if (type === 'tank') { if (/[TR~hL]/.test(c) || S.land.bases.some(b => b.x === x && b.y === y)) return 'land'; } else if (S.land.road[i] || S.land.rail[i] || /[TR~L]/.test(c)) return S.land.road[i] || S.land.rail[i] ? 'road' : 'land';
    if (d.max && S.towers.filter(t => t.type === type).length >= d.max) return 'max'; if (S.towers.some(t => t.type === 'tank' && Math.floor(t.x) === x && Math.floor(t.y) === y)) return 'taken';
    if (S.map.open && type !== 'tank') {   // the way to the base has to stay open
      if (S.foes.some(e => !e.d.air && !e.dead && Math.abs(e.x - x - .5) < .75 && Math.abs(e.y - y - .5) < .75)) return 'foe'; S.at[i] = { type: 'x' }; const f = flood(S); S.at[i] = null;
      if (S.land.starts.some(s => f[s.y * W + s.x] < 0) || S.foes.some(e => !e.d.air && !e.dead && e.x > 0 && e.y > 0 && e.x < W && e.y < H && f[Math.floor(e.y) * W + Math.floor(e.x)] < 0)) return 'way';
    }
    return !free && S.coins < price(S, type) ? 'coins' : '';
  }
  function build(S, type, x, y, free) {
    const why = cannot(S, type, x, y, free); if (why) return { why }; const cost = free ? 0 : price(S, type); if (type === 'gun') S.gift = 1; S.coins -= cost;
    const t = { id: S.id++, type, x: x + .5, y: y + .5, ox: x + .5, oy: y + .5, tier: 1, path: '', a: -Math.PI / 2, cd: .2, off: 0, hp: 0, broken: 0, lost: 0, kills: 0, dealt: 0, spent: cost, mode: '', heat: 0, T: 2, born: S.t, rb: 0, fb: 0, r: 0 };
    if (type !== 'tank') S.at[y * W + x] = t; S.towers.push(t); refit(S, t); S.built = Math.max(S.built, S.towers.filter(q => q.type !== 'wall').length); if (S.map.open && type !== 'tank') reroute(S); S.last = { what: 'build', t, cost, at: S.t }; ev(S, 'build', t.x, t.y, { t }); return { t };
  }
  // What can this tower become next? [[path, name, text, coins]…]
  function options(S, t) { const d = D.towers[t.type], c = p => Math.round(p * S.m.up / 5) * 5; if (!d.up) return []; if (t.tier === 1) return [['', d.up[0], d.up[1], c(d.up[2])]]; if (t.tier === 2) return ['a', 'b'].map(p => [p, d[p][0], d[p][1], c(d[p][2])]); if (t.tier === 3) { const u = d[t.path + '2']; return [[t.path, u[0], u[1], c(u[2])]]; } return []; }
  function upgrade(S, t, path) {
    const o = options(S, t).find(q => t.tier !== 2 || q[0] === path); if (!o || S.coins < o[3] || t.gone) return false; S.last = { what: 'up', t, cost: o[3], tier: t.tier, path: t.path, at: S.t };
    S.coins -= o[3]; t.spent += o[3]; t.tier++; if (t.tier === 3) t.path = o[0]; refit(S, t); ev(S, 'up', t.x, t.y, { t }); return true;
  }
  const worth = (S, t) => S.wave === 0 ? t.spent : Math.round(t.spent * S.m.sell);
  function sell(S, t, all) {
    if (t.gone) return 0; const c = all ? t.spent : worth(S, t); S.coins += c; t.gone = 1; const x = Math.floor(t.x), y = Math.floor(t.y); if (S.at[y * W + x] === t) S.at[y * W + x] = null; S.towers.splice(S.towers.indexOf(t), 1); S.blocks = S.blocks.filter(b => b.t !== t);
    if (S.map.open && t.type !== 'tank') reroute(S); tune(S); S.last = { what: 'sell', t, cost: c, at: S.t }; ev(S, 'sell', t.x, t.y, { t, coin: c }); return c;
  }
  // Take back the last thing you built, upgraded or sold (within 12 seconds)
  const canUndo = S => { const l = S.last; return !!l && !S.over && S.t - l.at < 12 && (l.what === 'sell' ? S.coins >= l.cost && (l.t.type === 'tank' || !S.at[Math.floor(l.t.y) * W + Math.floor(l.t.x)]) : !l.t.gone && !(l.t.queen && l.what === 'up')); };
  function undo(S) {
    if (!canUndo(S)) return false; const { what, t, cost, tier, path } = S.last; S.last = null;
    if (what === 'build') { S.coins += cost - t.spent; if (cost === 0 && t.type === 'gun') S.gift = 0; sell(S, t, true); S.last = null; } else if (what === 'up') { S.coins += cost; t.spent -= cost; t.tier = tier; t.path = path; if (t.planes) t.planes.length = 0; refit(S, t); }
    else { const x = Math.floor(t.x), y = Math.floor(t.y); if (S.map.open && t.type !== 'tank' && cannot(S, t.type, x, y, 1)) { return false; } S.coins -= cost; t.gone = 0; S.towers.push(t); if (t.type !== 'tank') S.at[y * W + x] = t; if (S.map.open && t.type !== 'tank') reroute(S); tune(S); }
    ev(S, 'undo', t.x, t.y, { t }); return true;
  }

  function pick(S, x, y, r, st, mode, skip) {
    const f = S.focus; if (f && ok(f.e, st) && !(skip && skip.includes(f.e))) { const d = far(f.e.x, f.e.y, x, y); if (d <= r + f.e.size * .5 && !(st.min && d < st.min)) return f.e; }
    let best = null, bv = -1e9; for (const e of S.foes) { if (!ok(e, st) || (skip && skip.includes(e))) continue; const dx = e.x - x, dy = e.y - y, q = dx * dx + dy * dy, rr = r + e.size * .5; if (q > rr * rr || (st.min && q < st.min * st.min)) continue;
      const v = mode === 'last' ? e.rem : mode === 'strong' ? e.hp + e.sh : mode === 'near' ? -q : mode === 'air' ? (e.d.air ? 1000 : 0) - e.rem : -e.rem; if (v > bv) { bv = v; best = e; } }
    return best;
  }
  const power = (S, t) => t.st.dmg * S.m.dmg * (D.towers[t.type].chess ? S.m.chess : t.type === 'tank' ? S.m.tank : 1);
  const soon = (e, time) => { const g = { way: e.way, i: e.i, s: Math.min(e.way.len, e.s + e.v * time), lane: e.lane }; put(g); return g; };
  function fire(S, t, st, x, y, r) {   // guns, cannons, snipers and the tank's gun
    const hits = []; for (let i = 0; i < (st.many || 1); i++) { const e = pick(S, x, y, r, st, t.mode, hits); if (!e) break; hits.push(e); } if (!hits.length) return false; const dmg = power(S, t); t.a = Math.atan2(hits[0].y - y, hits[0].x - x); t.shotAt = S.t;
    for (const e of hits) {
      const part = partFor(S, e); if (st.shot === 'ray') { ev(S, 'ray', x, y, { t, e, part, tx: e.x, ty: e.y }); if (st.stun) e.stun = Math.max(e.stun, st.stun * (e.d.boss ? .3 : 1)); hurt(S, e, dmg, { t, ap: st.ap, part }); }
      else S.shots.push({ k: st.splash ? 'ball' : 'bullet', x, y, ox: x, oy: y, e, part, tx: e.x, ty: e.y, v: st.splash ? 10 : 15, dmg, st, t });
    }
    ev(S, 'shot', x, y, { t, a: t.a }); return true;
  }
  function rocket(S, t, st, x, y, e, dmg, big) { const a = Math.atan2(e.y - y, e.x - x) + (S.rnd() - .5) * 1.6; S.shots.push({ k: 'missile', x, y, ox: x, oy: y, a, e, part: partFor(S, e), tx: e.x, ty: e.y, v: 2.5, top: big ? 7 : 9, dmg, st, t, big, life: 5 }); }
  const hopTo = (S, x, y, skip) => { const v = HOPS.map(([a, b]) => { const u = x + a, w = y + b; let n = 0; if (inside(Math.floor(u), Math.floor(w)) && !(skip && skip[0] === u && skip[1] === w)) for (const e of S.foes) if (ok(e, { ground: 1 })) { const p = soon(e, .3), d = far(p.x, p.y, u, w); if (d < .75 + e.size * .5) n += Math.min(e.hp, 400) * (1.3 - d); } return [n, u, w]; }).filter(q => q[0] > 0); return v.sort((a, b) => b[0] - a[0]); };

  const ACT = {
    none() {},
    shoot(S, t, st) { if (t.cd <= 0 && fire(S, t, st, t.x, t.y, t.r)) t.cd = 1 / (st.rate * (1 + t.fb)); },
    missile(S, t, st) {
      if (t.cd > 0) return; const e = pick(S, t.x, t.y, t.r, st, t.mode); if (!e) return; const n = st.salvo || 1, dmg = power(S, t), used = [e]; t.a = Math.atan2(e.y - t.y, e.x - t.x); t.shotAt = S.t;
      for (let i = 0; i < n; i++) { let g = i ? pick(S, t.x, t.y, t.r, st, t.mode, used) : e; if (!g) { g = used[i % used.length]; } else if (i) used.push(g); rocket(S, t, st, t.x, t.y, g, dmg, st.shot === 'big'); } t.cd = 1 / (st.rate * (1 + t.fb)); ev(S, 'launch', t.x, t.y, { t, n });
    },
    lob(S, t, st) {
      if (t.cd > 0) return; let x, y; const v = 6.5; if (t.aim) { if (!S.foes.some(e => !e.dead && !e.friend && !e.d.air && !e.hid && far(e.x, e.y, t.aim.x, t.aim.y) < st.splash + 1.1)) return; x = t.aim.x; y = t.aim.y; }
      else { const e = pick(S, t.x, t.y, t.r, st, t.mode); if (!e) return; const p = soon(e, far(e.x, e.y, t.x, t.y) / v + .15); x = p.x; y = p.y; }
      const d = far(x, y, t.x, t.y); t.a = Math.atan2(y - t.y, x - t.x); t.shotAt = S.t; S.shots.push({ k: 'lob', x: t.x, y: t.y, ox: t.x, oy: t.y, sx: t.x, sy: t.y, tx: x, ty: y, f: 0, time: Math.max(.35, d / v), dmg: power(S, t), st, t }); t.cd = 1 / (st.rate * (1 + t.fb)); ev(S, 'shot', t.x, t.y, { t, a: t.a, big: 1 });
    },
    laser(S, t, st) {
      let e = t.e; const good = e && ok(e, st) && far(e.x, e.y, t.x, t.y) <= t.r + e.size * .5; if (!good || (S.focus && S.focus.e !== e && S.tick % 6 === 0)) { const g = pick(S, t.x, t.y, t.r, st, t.mode); if (g !== e) { t.heat = Math.max(0, t.heat - 1.5); e = t.e = g; } } t.beam = null; if (!e) { t.heat = 0; return; }
      t.heat = Math.min(3, t.heat + DT); t.a = Math.atan2(e.y - t.y, e.x - t.x); const base = st.dps * S.m.dmg * (1 + t.fb) * DT, o = { t, ap: 1, energy: 1 };
      if (st.cut) { const cx = Math.cos(t.a), cy = Math.sin(t.a), len = st.cut * t.r / st.range; t.beam = [[t.x + cx * len, t.y + cy * len]]; for (const g of S.foes) if (ok(g, st)) { const dx = g.x - t.x, dy = g.y - t.y, f = dx * cx + dy * cy; if (f > 0 && f < len + .2 && Math.abs(dx * cy - dy * cx) < .3 + g.size * .5) hurt(S, g, base, { t, ap: 1, energy: 1, wide: g.parts ? 1 : 0 }); } return; }
      const hot = base * (1 + (st.ramp - 1) * t.heat / 3); if (e.parts && S.tick % 15 === 0 || t.part === undefined) t.part = partFor(S, e); o.part = e.parts ? t.part : -1; hurt(S, e, hot, o); t.beam = [[e.x, e.y, e, o.part]];
      let last = e; const used = [e]; for (let i = 0; i < (st.hop || 0); i++) { let b = null, bd = 1.9; for (const g of S.foes) if (ok(g, st) && !used.includes(g)) { const d = far(g.x, g.y, last.x, last.y); if (d < bd) { bd = d; b = g; } } if (!b) break; used.push(b); hurt(S, b, hot * .6, { t, ap: 1, energy: 1, part: -1 }); t.beam.push([b.x, b.y, b, -1]); last = b; }
    },
    cold(S, t, st) {
      if (st.ice) { t.T -= DT * (1 + t.fb); if (t.T <= 0) { let n = 0; for (const e of S.foes) if (!e.dead && !e.friend && far(e.x, e.y, t.x, t.y) <= t.r) { e.frozen = Math.max(e.frozen, st.iceTime * (e.d.boss ? .3 : 1)); n++; if (st.iceDmg) hurt(S, e, st.iceDmg * S.m.dmg, { t, ap: 1, wide: e.parts ? 1 : 0 }); } if (n) { t.T = st.ice; t.shotAt = S.t; ev(S, 'ice', t.x, t.y, { r: t.r }); } else t.T = .2; } }
      if (S.tick % 15 === t.id % 15) for (const e of S.foes) if (!e.dead && !e.friend && far(e.x, e.y, t.x, t.y) <= t.r) hurt(S, e, st.dps * .5 * S.m.dmg, { t, ap: 1, part: -1 });
    },
    radar() {},
    jam(S, t, st) {
      if (st.pulse) { t.T -= DT * (1 + t.fb); if (t.T <= 0) { let n = 0; for (const e of S.foes) if (!e.dead && !e.friend && far(e.x, e.y, t.x, t.y) <= t.r) { e.stun = Math.max(e.stun, st.stun * (e.d.boss ? .35 : 1)); n++; if (st.zap) hurt(S, e, st.zap * S.m.dmg, { t, ap: 1, energy: 1, wide: e.parts ? 1 : 0 }); } if (n) { t.T = st.pulse; t.shotAt = S.t; ev(S, 'pulse', t.x, t.y, { r: t.r }); } else t.T = .2; } }
      if (st.hack) { t.T -= DT * (1 + t.fb); if (t.T <= 0) { let b = null; for (const e of S.foes) if (!e.dead && !e.friend && !e.under && !e.d.boss && !e.d.air && !e.d.on && e.d.threat <= (st.big ? 12 : 5.5) && far(e.x, e.y, t.x, t.y) <= t.r && (!b || e.hp > b.hp)) b = e; if (b) { b.friend = 1; b.hp = Math.max(b.hp, b.max * .6) * (st.big ? 2.2 : 1.4); b.max = b.hp; b.by = t; t.T = st.hack; t.shotAt = S.t; S.count.hack++; if (S.focus && S.focus.e === b) S.focus = null; ev(S, 'hack', b.x, b.y, { e: b, t }); } else t.T = .3; } }
    },
    mines(S, t, st) {
      if (t.cd > 0) return; let n = 0; for (const b of S.mines) if (b.t === t) n++; if (n >= st.max) { t.cd = .5; return; } const list = spots(S).filter(p => far(p.x, p.y, t.x, t.y) <= t.r && !S.mines.some(b => far(b.x, b.y, p.x, p.y) < .42)); if (!list.length) { t.cd = 1; return; }
      const p = list[Math.floor(S.rnd() * list.length)]; S.mines.push({ x: p.x, y: p.y, fx: t.x, fy: t.y, born: S.t, t, st, left: st.charges || 1, cd: .4 }); t.a = Math.atan2(p.y - t.y, p.x - t.x); t.shotAt = S.t; t.cd = st.every / (1 + t.fb); ev(S, 'lay', p.x, p.y, { t });
    },
    fix(S, t, st) {
      if (S.tick % 6 === 0) for (const q of S.towers) if (q !== t && q.hp < q.st.hp && far(q.x, q.y, t.x, t.y) <= t.r + .2) { q.hp = Math.min(q.st.hp, q.hp + st.heal * (1 + t.fb) * .2); t.working = S.t; if (q.broken && q.hp >= q.st.hp * .5) { q.broken = 0; ev(S, 'fixed', q.x, q.y, { t: q }); } }
      if (st.block && !(S.wave === 0)) { if (S.blocks.some(b => b.t === t)) return; t.T -= DT * (1 + t.fb); if (t.T <= 0) { let b = null, v = 1e9; for (const p of spots(S)) { if (p.way.water) continue; const d = far(p.x, p.y, t.x, t.y); if (d < v) { v = d; b = p; } } if (b && v <= t.r) { S.blocks.push({ x: b.x, y: b.y, hp: st.block, max: st.block, spike: st.spike || 0, t, a: spotAt(b.way, b.s).a }); t.T = st.every; ev(S, 'block', b.x, b.y, {}); } else t.T = 1; } }
    },
    field(S, t, st) {
      const v = st.fly === 'jet' ? 4.4 : st.fly === 'bomb' ? 2.5 : 3; for (const p of t.planes) {
        p.ox = p.x; p.oy = p.y; let cx = t.rx, cy = t.ry; const R = st.fly === 'bomb' ? .9 : 1; if (st.fly === 'jet') { const e = pick(S, cx, cy, 3.2, st, 'air'); if (e) { cx = e.x; cy = e.y; } } p.ph += DT * v / R * .8;
        const want = Math.atan2(cy + Math.sin(p.ph) * R - p.y, cx + Math.cos(p.ph) * R - p.x); let d = want - p.a; d = Math.atan2(Math.sin(d), Math.cos(d)); const turn = (st.fly === 'jet' ? 6 : 4.4) * DT; p.a += clamp(d, -turn, turn); p.x += Math.cos(p.a) * v * DT; p.y += Math.sin(p.a) * v * DT; p.cd -= DT * (1 + t.fb); if (p.cd > 0) continue;
        if (st.fly === 'bomb') { const x = p.x + Math.cos(p.a) * .5, y = p.y + Math.sin(p.a) * .5; if (S.foes.some(e => ok(e, st) && far(e.x, e.y, x, y) < .8)) { S.shots.push({ k: 'bomb', x: p.x, y: p.y, ox: p.x, oy: p.y, sx: p.x, sy: p.y, tx: x, ty: y, f: 0, time: .35, dmg: power(S, t), st, t }); p.cd = 1 / st.rate; } else p.cd = .08; }
        else { const e = pick(S, p.x, p.y, st.range, st, st.fly === 'jet' ? 'air' : 'first'); if (e) { S.shots.push({ k: 'bullet', x: p.x, y: p.y, ox: p.x, oy: p.y, e, part: partFor(S, e), tx: e.x, ty: e.y, v: 15, dmg: power(S, t) * (e.d.air && st.airx || 1), st, t, high: 1 }); p.cd = 1 / st.rate; ev(S, 'shot', p.x, p.y, { t, a: p.a, plane: 1 }); } else p.cd = .08; }
      }
    },
    tank(S, t, st) {
      t.ox = t.x; t.oy = t.y; let vx = 0, vy = 0; const v = st.speed;
      if (t.keys && (t.keys[0] || t.keys[1])) { const n = Math.hypot(t.keys[0], t.keys[1]); vx = t.keys[0] / n * v; vy = t.keys[1] / n * v; t.go = null; } else if (t.go && t.go.length) { const [x, y] = t.go[0], d = far(x, y, t.x, t.y); if (d < v * DT * 1.2) { t.x = x; t.y = y; t.go.shift(); } else { vx = (x - t.x) / d * v; vy = (y - t.y) / d * v; } }
      if (vx || vy) { const free = (x, y) => { const a = Math.floor(x), b = Math.floor(y); return inside(a, b) && !/[TR~hL]/.test(S.land.cell[b * W + a]) && !(S.at[b * W + a]); }; const m = .25, nx = t.x + vx * DT, ny = t.y + vy * DT, h = !!t.keys; if (!h || (free(nx + Math.sign(vx) * m, t.y + m * .8) && free(nx + Math.sign(vx) * m, t.y - m * .8)) || !vx) t.x = clamp(nx, .3, W - .3); if (!h || (free(t.x + m * .8, ny + Math.sign(vy) * m) && free(t.x - m * .8, ny + Math.sign(vy) * m)) || !vy) t.y = clamp(ny, .3, H - .3); t.body = Math.atan2(vy, vx); t.moving = S.t; }
      if (S.tick % 6 === t.id % 6) for (const e of S.foes) if (!e.dead && !e.friend && !e.d.air && !e.under && !e.d.on && far(e.x, e.y, t.x, t.y) < .42 + e.size * .5) { hurt(S, e, st.ram * S.m.tank * .2, { t, part: -1 }); harm(S, t, (2 + e.d.threat) * .2); if (e.dead) ev(S, 'ram', e.x, e.y, {}); }
      if (t.cd <= 0 && fire(S, t, st, t.x, t.y, t.r)) t.cd = 1 / (st.rate * (1 + t.fb));
      if (st.pods) { t.T -= DT; if (t.T <= 0) { const e = pick(S, t.x, t.y, t.r + 1, st, 'strong'); if (e) { for (let i = 0; i < 3; i++) rocket(S, t, { splash: .6, air: 1, ground: 1 }, t.x, t.y, e, st.pods * S.m.dmg * S.m.tank); t.T = 1.6; ev(S, 'launch', t.x, t.y, { t, n: 3 }); } } }
    },
    pawn(S, t, st) {
      if (t.cd > 0) return; let b = null, v = 1e9; for (const [a, c] of st.eight ? ALL : CORNERS) for (const e of S.foes) if (ok(e, st) && far(e.x, e.y, t.x + a, t.y + c) < .55 + e.size * .3 && e.rem < v) { v = e.rem; b = [t.x + a, t.y + c]; } if (!b) return;
      t.a = Math.atan2(b[1] - t.y, b[0] - t.x); t.shotAt = S.t; t.cd = 1 / (st.rate * (1 + t.fb)); ev(S, 'jab', b[0], b[1], { t }); blast(S, b[0], b[1], .5, power(S, t) * (1 + (st.team || 0) * t.mates), { t, ap: st.ap, kind: 'jab' });
    },
    knight(S, t, st) {
      if (t.cd > 0) return; const v = hopTo(S, t.x, t.y); if (!v.length) { t.cd = .12; return; } t.cd = st.every / (1 + t.fb); t.shotAt = S.t; t.a = Math.atan2(v[0][2] - t.y, v[0][1] - t.x);
      v.slice(0, st.forks || 1).forEach(q => S.shots.push({ k: 'hop', x: t.x, y: t.y, ox: t.x, oy: t.y, sx: t.x, sy: t.y, tx: q[1], ty: q[2], f: 0, time: .3, dmg: power(S, t), st, t, left: (st.chain || 1) - 1 })); ev(S, 'hop', t.x, t.y, { t });
    },
    line(S, t, st) {
      if (t.away) { const a = t.away, step = 8 * DT; a.ox = a.x; a.oy = a.y; a.x += a.dx * step * a.f; a.y += a.dy * step * a.f; for (const e of S.foes) if (ok(e, st) && !a.hit.has(e) && far(e.x, e.y, a.x, a.y) < .6 + e.size * .4) { a.hit.add(e); hurt(S, e, power(S, t), { t, ap: .5, wide: e.parts ? 1 : 0 }); if (!e.d.boss && !e.pull && !e.train) e.s = Math.max(0, e.s - st.push); ev(S, 'bump', e.x, e.y, {}); }
        if (a.f > 0 && (a.x < 0 || a.y < 0 || a.x > W || a.y > H)) { a.f = -1; a.hit.clear(); } else if (a.f < 0 && (a.x - t.x) * a.dx + (a.y - t.y) * a.dy <= 0) t.away = null; return; }
      if (t.cd > 0) return; const dirs = st.dirs === 8 ? ALL : SIDES, val = dirs.map(() => 0), dmg = power(S, t); for (const e of S.foes) if (ok(e, st)) { const dx = e.x - t.x, dy = e.y - t.y; dirs.forEach(([a, b], i) => { const n = a && b ? Math.SQRT1_2 : 1, f = (dx * a + dy * b) * n, off = Math.abs(dx * b - dy * a) * n; if (f > 0 && off < .42 + e.size * .3) val[i] += Math.min(e.hp, dmg) + (S.focus && S.focus.e === e ? 1e4 : 0); }); }
      let b = 0; val.forEach((v, i) => { if (v > val[b]) b = i; }); if (!val[b]) return; t.a = Math.atan2(dirs[b][1], dirs[b][0]); t.shotAt = S.t; t.cd = 1 / (st.rate * (1 + t.fb));
      if (st.charge) { t.away = { x: t.x, y: t.y, ox: t.x, oy: t.y, dx: dirs[b][0], dy: dirs[b][1], f: 1, hit: new Set() }; ev(S, 'charge', t.x, t.y, { t }); return; }
      dirs.forEach(([a, c], i) => { if (i === b || st.all) { const n = a && c ? Math.SQRT1_2 : 1; S.shots.push({ k: 'wave', x: t.x, y: t.y, ox: t.x, oy: t.y, dx: a * n, dy: c * n, v: 15, dmg, st, t, hit: new Set() }); } }); ev(S, 'line', t.x, t.y, { t, a: t.a, all: st.all });
    }
  };

  // ---- Call-ins ----
  const COOL = { strike: 50, smoke: 45, fix: 60, drop: 80 };
  function power2(S, id, x, y) {
    if (S.over || S.cd[id] > 0 || (id === 'drop' && !S.m.drop)) return false; S.cd[id] = COOL[id] * S.m.cool;
    if (id === 'strike') { let b = null, v = 1e9; for (const p of spots(S)) { const d = far(p.x, p.y, x, y); if (d < v) { v = d; b = p; } } const list = []; for (let i = -3; i <= 3; i++) { const p = b && v < 1.6 ? spotAt(b.way, clamp(b.s + i * .62, .2, b.way.len)) : { x: x + i * .62, y }; list.push([p.x, p.y]); }
      list.forEach(([a, c], i) => S.shots.push({ k: 'drop', x: a, y: c, ox: a, oy: c, tx: a, ty: c, f: -(i * .22), time: .7, dmg: 125 * (1 + S.wave * .1) * S.m.strike * S.m.dmg, st: { splash: .95 }, t: null })); ev(S, 'strike', x, y, { list }); }
    if (id === 'smoke') { S.smoke.push({ x, y, r: 1.8, t: 9 }); ev(S, 'puff', x, y, { r: 1.8 }); }
    if (id === 'fix') { S.hurry = 6; for (const t of S.towers) { t.hp = t.st.hp; t.broken = 0; t.off = 0; } tune(S); ev(S, 'allfix', 0, 0, {}); }
    if (id === 'drop') { const c = 70 + 12 * S.wave; S.coins += c; ev(S, 'gift', x === undefined ? 8 : x, y === undefined ? 5 : y, { coin: c }); }
    return true;
  }
  // The drawbridge: whoever stands on it falls into the river, everybody else takes the long way for a while
  function flip(S) {
    if (!S.land.cell.includes('D') || S.bridge.cool > 0 || S.over) return false; S.bridge.open = 9; S.bridge.cool = 30;
    for (const e of S.foes.slice()) if (!e.d.air && !e.dead && e.x > 0 && S.land.cell[Math.floor(e.y) * W + Math.floor(e.x)] === 'D') { if (e.d.boss) hurt(S, e, 420 * e.mul, { ap: 1, part: -1 }); else { ev(S, 'splash', e.x, e.y, {}); S.count.fall++; kill(S, e, null, 'fall'); } }
    reroute(S); ev(S, 'flip', 7.5, 7.5, { open: 1 }); return true;
  }
  function drive(S, t, x, y) {   // send the tank somewhere: it finds its own way around towers and trees
    const X = clamp(Math.floor(x), 0, W - 1), Y = clamp(Math.floor(y), 0, H - 1), from = Math.floor(t.y) * W + Math.floor(t.x), free = i => !/[TR~hL]/.test(S.land.cell[i]) && !S.at[i], d = new Int16Array(N).fill(-1), q = [Y * W + X]; if (t.broken || !free(q[0])) return false; d[q[0]] = 0;
    for (let k = 0; k < q.length && d[from] < 0; k++) { const i = q[k], a = i % W, b = i / W | 0; for (const [u, v] of SIDES) { const j = (b + v) * W + a + u; if (inside(a + u, b + v) && d[j] < 0 && (free(j) || j === from)) { d[j] = d[i] + 1; q.push(j); } } }
    if (d[from] < 0) return false; const w = walk(d, from % W, from / W | 0, Math.round(Math.cos(t.body || 0)), Math.round(Math.sin(t.body || 0))); if (!w) return false; t.go = w.slice(w.length > 1 ? 1 : 0).map(p => [p[0] + .5, p[1] + .5]); return true;
  }

  // ---- 1/30 of a second ----
  function step(S) {
    if (S.over) return; S.t += DT; S.tick++; const { foes, m, land: L, map } = S;
    if (S.timer > 0) { S.timer -= DT; if (S.timer <= 0) call(S, true); }
    while (S.q.length && S.q[0].at <= S.t) { spawn(S, S.q.shift()); if (!S.q.length && S.wave < S.total) S.timer = 24; }
    for (const k in S.cd) if (S.cd[k] > 0) S.cd[k] = Math.max(0, S.cd[k] - DT); if (S.hurry > 0 && (S.hurry -= DT) <= 0) tune(S);
    if (map.storm) { const p = S.t % map.storm[0], a = map.storm[0] - map.storm[1]; const was = S.storm; S.storm = S.wave && p > a ? clamp(Math.min(p - a, map.storm[0] - p) / 1.5, 0, 1) : 0; if (!was && S.storm) ev(S, 'storm', 0, 0, {}); }
    if (S.bridge.cool > 0) { S.bridge.cool -= DT; if (S.bridge.open > 0 && (S.bridge.open -= DT) <= 0) { S.bridge.open = 0; reroute(S); ev(S, 'flip', 7.5, 7.5, { open: 0 }); } }
    if (S.tick % 10 === 0) tune(S);
    // who is slowed, seen, jammed? (starts from zero every time)
    const sky = S.towers.some(t => t.st.sky && !t.broken && !t.lost && t.off <= 0);
    for (const e of foes) { e.slow = 0; e.weak = 0; e.jam = 0; e.boost = 1; e.scrap = 0; e.blind = 0; e.seen = !e.d.hidden || sky ? 1 : 0; e.lit = map.night ? 0 : 1; }
    for (const t of S.towers) {
      if (map.night) { const r = t.st.do === 'radar' && !t.broken ? t.r : 2.1; for (const e of foes) if (!e.lit && far(e.x, e.y, t.x, t.y) < r) e.lit = 1; } if (t.broken || t.lost || t.off > 0) continue; const s = t.st, k = s.do; if (k !== 'cold' && k !== 'radar' && k !== 'jam' && !s.scrap) continue;
      for (const e of foes) { if (e.dead || e.friend) continue; const dx = e.x - t.x, dy = e.y - t.y; if (dx * dx + dy * dy > (t.r + .15) * (t.r + .15)) continue; if (k === 'radar') e.seen = 1; if (s.slow > e.slow) e.slow = s.slow; if (s.weak > e.weak) e.weak = s.weak; if (k === 'jam') { e.jam = 1; if (e.sh > 0) e.sh = Math.max(0, e.sh - 40 * DT * e.mul); } if (s.scrap > e.scrap) e.scrap = s.scrap; }
    }
    for (const c of S.smoke) for (const e of foes) if (!e.dead && far(e.x, e.y, c.x, c.y) < c.r) { e.slow = Math.max(e.slow, .5); e.blind = 1; }
    if (map.night) for (const e of foes) if (!e.lit) { if (L.lamps.some(l => far(e.x, e.y, l[0], l[1]) < 2.6) || S.fires.some(f => far(e.x, e.y, f.x, f.y) < 1.8) || L.bases.some(b => far(e.x, e.y, b.x + .5, b.y + .5) < 2)) e.lit = 1; }
    for (let i = 0, n = foes.length; i < n; i++) { const e = foes[i]; if (e.d.boost && !e.dead && !e.jam && !e.friend) for (const g of foes) if (g !== e && !g.dead && far(g.x, g.y, e.x, e.y) < e.d.boost.r) g.boost = Math.max(g.boost, e.d.boost.x); }
    for (let i = 0; i < foes.length; i++) if (!foes[i].dead) moveFoe(S, foes[i]);
    if (S.over) return;
    for (let i = 0; i < S.towers.length; i++) { const t = S.towers[i]; if (t.off > 0) { t.off -= DT; t.beam = null; if (t.off <= 0) tune(S); continue; } if (t.broken || t.lost) { t.beam = null; t.ox = t.x; t.oy = t.y; continue; } t.cd -= DT; ACT[t.st.do](S, t, t.st); }
    moveShots(S);
    for (let i = S.mines.length - 1; i >= 0; i--) { const b = S.mines[i]; if (b.t.gone && !b.old) { b.old = 1; } b.cd -= DT; if (b.cd > 0) continue; for (const e of foes) if (!e.dead && !e.friend && (e.d.air ? b.st.air : true) && far(e.x, e.y, b.x, b.y) < .34 + e.size * .3) { b.cd = .7; b.left--; blast(S, b.x, b.y, b.st.splash, power(S, { st: b.st, type: 'mines' }), { t: b.t, deep: 1, air: b.st.air, stun: b.st.stun, kind: 'mine' }); break; } if (b.left <= 0) S.mines.splice(i, 1); }
    for (let i = S.fires.length - 1; i >= 0; i--) { const f = S.fires[i]; f.t -= DT; if (S.tick % 8 === 0) for (const e of foes) if (!e.dead && !e.friend && !e.d.air && !e.under && far(e.x, e.y, f.x, f.y) < f.r + e.size * .4) hurt(S, e, f.dps * 8 * DT, { t: f.by, ap: .6, wide: e.parts ? 1 : 0 }); if (f.t <= 0) S.fires.splice(i, 1); }
    for (let i = S.smoke.length - 1; i >= 0; i--) if ((S.smoke[i].t -= DT) <= 0) S.smoke.splice(i, 1);
    for (let i = S.blocks.length - 1; i >= 0; i--) if (S.blocks[i].hp <= 0) { ev(S, 'blockgone', S.blocks[i].x, S.blocks[i].y, {}); S.blocks.splice(i, 1); }
    let k = 0; for (let i = 0; i < foes.length; i++) if (!foes[i].dead) foes[k++] = foes[i]; foes.length = k;
    if (!S.over && S.wave >= S.total && !S.q.length && !foes.some(e => !e.friend)) { S.over = 1; S.score += Math.round(S.hearts * 25 * m.score); ev(S, 'win', 0, 0, {}); }
  }
  function lose(S, e) {
    e.dead = 1; if (e.friend) { gone(S, e); return; } const n = e.d.hearts; S.hearts = Math.max(0, S.hearts - n); S.leaked += n; (S.leaks = S.leaks || {})[e.w] = 1; ev(S, 'leak', e.x, e.y, { e, n }); if (S.hearts <= 0) { S.over = -1; ev(S, 'lost', e.x, e.y, {}); return; } gone(S, e);
  }
  const near = (S, e, r, f) => { let b = null, v = r * r; for (const t of S.towers) if (!t.broken && !t.lost && t.type !== 'wall' && (!f || f(t))) { const dx = t.x - e.x, dy = t.y - e.y, q = dx * dx + dy * dy; if (q < v) { v = q; b = t; } } return b; };
  function moveFoe(S, e) {
    const d = e.d, m = S.m, boss = !!d.boss; e.ox = e.x; e.oy = e.y; if (e.stun > 0) e.stun -= DT; if (e.frozen > 0) e.frozen -= DT; e.hid = (!e.seen && e.frozen <= 0) || !e.lit ? 1 : 0;
    let v = d.speed * m.speed * e.boost * (1 - Math.min(.75, e.slow * (boss ? .6 : d.air ? .7 : 1))); if (e.stun > 0 || e.frozen > 0) v = 0;
    if (e.parts) { const legs = e.parts.filter(p => p.role === 'leg'); if (legs.length) v *= 1 - .65 * legs.filter(p => p.hp <= 0).length / legs.length; }
    if (e.pull) { if (e.pull.dead) { e.pull = null; e.coast = 1; } else { e.s = e.pull.s - .85; put(e); e.v = e.pull.v; e.rem = e.way.len - e.s; if (e.s >= e.way.len) lose(S, e); return; } } if (e.coast) v *= .5;
    if (d.on !== 'rail' && !d.air && !d.on && e.x > 0 && e.y > 0 && e.x < W && e.y < H && S.land.cell[Math.floor(e.y) * W + Math.floor(e.x)] === 'i') v *= 1.7;
    if (e.friend) {   // it drives back and crashes into the others
      e.s -= Math.max(.6, v) * DT; if (e.s <= 0) { e.dead = 1; gone(S, e); return; } put(e); e.a += Math.PI; e.v = 0; for (const g of S.foes) if (!g.friend && !g.dead && !g.d.air && !g.under && far(g.x, g.y, e.x, e.y) < .4 + g.size * .5) { const hit = Math.min(e.hp, g.hp + g.sh, 60 * e.mul * DT * 6); hurt(S, g, hit, { t: e.by, ap: 1, part: -1 }); e.hp -= hit * .8; if (S.tick % 5 === 0) ev(S, 'bump', g.x, g.y, {}); if (e.hp <= 0) { kill(S, e, null); return; } } return;
    }
    // something in the way? (a road block or an iron wall tank)
    if (!d.air && !d.on && v > 0) { const stop = b => { const dx = b.x - e.x, dy = b.y - e.y, q = Math.hypot(dx, dy); return q < .42 + e.size * .5 + e.id % 3 * .16 && dx * Math.cos(e.a) + dy * Math.sin(e.a) > -.1; }, bite = (5 + e.d.hp * .05) * e.mul * (boss ? 2 : 1) * DT;
      for (const b of S.blocks) if (stop(b)) { b.hp -= bite; v = 0; b.hit = S.t; if (b.spike) hurt(S, e, b.spike * DT * m.dmg, { t: b.t, ap: 1, part: -1 }); break; } if (v) for (const t of S.towers) if (t.st.wall && !t.broken && !t.lost && stop(t)) { harm(S, t, bite); v = boss ? v * .35 : 0; break; } }
    e.v = v; e.s += v * DT; put(e); e.rem = e.way.len - e.s; if (e.s >= e.way.len) { lose(S, e); return; }
    if (e.dead || S.tick < 2) return;
    if (d.dig && e.frozen <= 0) { e.T -= DT; if (e.T <= 0) { if (e.under) { e.under = 0; e.T = d.dig.every; ev(S, 'dig', e.x, e.y, { up: 1 }); } else if (e.rem > 4 && e.s > 1) { e.under = 1; e.T = d.dig.time; ev(S, 'dig', e.x, e.y, {}); } else e.T = .5; } }
    if (e.stun > 0 || e.frozen > 0) return; const quiet = e.jam || e.blind;
    if (d.gun && !quiet) { e.cd -= DT; if (e.cd <= 0) { const guns = d.gun.part ? alive(e, 'gun') : 1; if (guns) { const t = near(S, e, d.gun.r); if (t) { for (let i = 0; i < (d.gun.part ? Math.min(guns, 3) : 1); i++) S.shots.push({ k: 'foe', x: e.x, y: e.y, ox: e.x, oy: e.y, to: t, tx: t.x, ty: t.y, v: d.gun.rocket ? 6 : 11, dmg: d.gun.dmg * (1 + S.wave * .04), rocket: d.gun.rocket, air: d.air, e, gun: i }); e.cd = d.gun.every; e.aim = Math.atan2(t.y - e.y, t.x - e.x); ev(S, 'foeshot', e.x, e.y, { e }); } else e.cd = .2; } else e.cd = 1; } }
    if (d.bombs && !e.blind) { e.cd2 = (e.cd2 || 1) - DT; if (e.cd2 <= 0) { const t = near(S, e, d.bombs.r); if (t) { S.shots.push({ k: 'foebomb', x: e.x, y: e.y, ox: e.x, oy: e.y, sx: e.x, sy: e.y, tx: t.x, ty: t.y, f: 0, time: .4, dmg: d.bombs.dmg * (1 + S.wave * .04), r: .7 }); e.cd2 = d.bombs.every; } else e.cd2 = .15; } }
    if (d.zap && !quiet) { e.cd -= DT; if (e.cd <= 0) { const t = near(S, e, d.zap.r, q => q.off <= 0); if (t) { t.off = d.zap.time * (t.guard ? 0 : 1); t.beam = null; e.cd = d.zap.every; ev(S, 'zap', e.x, e.y, { t }); tune(S); } else e.cd = .2; } }
    if (d.heal && !e.jam && S.tick % 6 === 0) for (const g of S.foes) if (g !== e && !g.dead && !g.friend && g.hp < g.max && far(g.x, g.y, e.x, e.y) < d.heal.r) { g.hp = Math.min(g.max, g.hp + d.heal.hps * e.mul * .2); g.healed = S.t; }
    if (d.bubble && !e.jam) { e.cd -= DT; if (e.cd <= 0) { e.cd = d.bubble.every; for (const g of S.foes) if (!g.dead && !g.friend && !g.d.boss && far(g.x, g.y, e.x, e.y) < d.bubble.r) { g.shMax = d.bubble.sh * e.mul; g.sh = Math.max(g.sh, g.shMax); } ev(S, 'bubble', e.x, e.y, { r: d.bubble.r }); } }
    if (!e.parts) return;
    if (d.stomp && alive(e, 'leg')) { e.cd3 -= DT; if (e.cd3 <= 0) { e.cd3 = d.stomp.every; for (const t of S.towers) if (far(t.x, t.y, e.x, e.y) < d.stomp.r && !t.guard) { t.off = Math.max(t.off, d.stomp.time); t.beam = null; } ev(S, 'stomp', e.x, e.y, { r: d.stomp.r }); } }
    if (d.hatch && alive(e, 'hatch') && e.s > 1) { e.cd3 -= DT; if (e.cd3 <= 0) { e.cd3 = d.hatch.every; const w = S.wip[e.w]; for (let i = 0; i < d.hatch.n; i++) { add(S, d.hatch.kind, e.way, Math.max(0, e.s - .5 - i * .35), e.w, i); if (w) w.left++; } ev(S, 'hatch', e.x, e.y, { e }); } }
    if (d.claw && alive(e, 'claw') && !e.blind) { e.cd3 -= DT; if (e.cd3 <= 0) { const t = near(S, e, d.claw.r); if (t) { e.cd3 = d.claw.every * (alive(e, 'claw') > 1 ? 1 : 1.8); harm(S, t, d.claw.dmg); e.aim = Math.atan2(t.y - e.y, t.x - e.x); ev(S, 'claw', t.x, t.y, { e }); } else e.cd3 = .3; } }
    if (alive(e, 'dome') && !e.jam) { e.shMax = e.max * .22; e.sh = Math.min(e.shMax, e.sh + e.max * .022 * DT); }
  }
  function moveShots(S) {
    const shots = S.shots, keep = []; S.shots = keep;   // (shots made while these fly go into the new list)
    for (const b of shots) {
      b.ox = b.x; b.oy = b.y; const st = b.st, k = b.k;
      if (k === 'bullet' || k === 'ball' || k === 'foe') {
        const aim = k === 'foe' ? b.to : b.e; if (k === 'foe' ? !aim.gone : !aim.dead) { b.tx = aim.x; b.ty = aim.y; } const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy), go = b.v * DT;
        if (d > go) { b.x += dx / d * go; b.y += dy / d * go; keep.push(b); continue; }
        if (k === 'foe') { if (!aim.gone && far(aim.x, aim.y, b.tx, b.ty) < .5) { harm(S, aim, b.dmg); ev(S, 'ping', b.tx, b.ty, { rocket: b.rocket }); } }
        else if (st.splash) { if (st.strip && !aim.dead) aim.armor = Math.max(0, aim.armor - st.strip); blast(S, b.tx, b.ty, st.splash, b.dmg, { t: b.t, air: st.air, push: st.push, kind: 'shell' }); }
        else if (!aim.dead) { hurt(S, aim, b.dmg, { t: b.t, ap: st.ap, part: b.part }); ev(S, 'hit', b.tx, b.ty, { e: aim, part: b.part }); }
      } else if (k === 'missile') {
        if (b.e.dead || b.e.under || b.e.friend) { const g = pick(S, b.x, b.y, 3, st, 'near'); if (g) { b.e = g; b.part = -1; } } if (!b.e.dead) { b.tx = b.e.x; b.ty = b.e.y; } b.life -= DT; b.v = Math.min(b.top, b.v + 12 * DT); const want = Math.atan2(b.ty - b.y, b.tx - b.x); let d = want - b.a; d = Math.atan2(Math.sin(d), Math.cos(d)); const turn = (5 + (5 - b.life) * 7) * DT; b.a += clamp(d, -turn, turn); b.x += Math.cos(b.a) * b.v * DT; b.y += Math.sin(b.a) * b.v * DT;
        if (far(b.x, b.y, b.tx, b.ty) > .3 && b.life > 0) { keep.push(b); continue; } const up = !b.e.dead && b.e.d.air; if (st.airx && up && !b.e.parts) hurt(S, b.e, b.dmg * (st.airx - 1), { t: b.t, part: -1 }); blast(S, b.x, b.y, st.splash, b.dmg, { t: b.t, air: 1, up, kind: b.big ? 'big' : 'rocket' });
      } else if (k === 'lob' || k === 'bomb' || k === 'drop' || k === 'foebomb' || k === 'hop') {
        b.f += DT / b.time; const f = Math.max(0, b.f); if (k !== 'drop') { b.x = b.sx + (b.tx - b.sx) * Math.min(1, f); b.y = b.sy + (b.ty - b.sy) * Math.min(1, f); } if (b.f < 1) { keep.push(b); continue; }
        if (k === 'foebomb') { for (const t of S.towers) if (far(t.x, t.y, b.tx, b.ty) < b.r) harm(S, t, b.dmg); ev(S, 'boom', b.tx, b.ty, { r: .6, kind: 'foe' }); }
        else if (k === 'hop') { blast(S, b.tx, b.ty, st.splash, b.dmg, { t: b.t, stun: st.stun, ap: .4, kind: 'hop' }); if (b.left > 0) { const v = hopTo(S, b.tx, b.ty, [b.sx, b.sy])[0]; if (v) keep.push({ k: 'hop', x: b.tx, y: b.ty, ox: b.tx, oy: b.ty, sx: b.tx, sy: b.ty, tx: v[1], ty: v[2], f: 0, time: .26, dmg: b.dmg, st, t: b.t, left: b.left - 1 }); } }
        else if (st.bits) { ev(S, 'boom', b.tx, b.ty, { r: .4, kind: 'split' }); for (let i = 0; i < st.bits; i++) { const a = i / st.bits * 6.283 + S.rnd(), r = i ? .5 + S.rnd() * .6 : 0; keep.push({ k: 'lob', bit: 1, x: b.tx, y: b.ty, ox: b.tx, oy: b.ty, sx: b.tx, sy: b.ty, tx: b.tx + Math.cos(a) * r, ty: b.ty + Math.sin(a) * r, f: 0, time: .22 + S.rnd() * .16, dmg: b.dmg, st: { splash: st.splash }, t: b.t }); } }
        else { blast(S, b.tx, b.ty, st.splash, b.dmg, { t: b.t, deep: k === 'lob', air: k === 'drop', ap: k === 'drop' ? .5 : .3, kind: k }); if (st.fire) { S.fires.push({ x: b.tx, y: b.ty, r: st.splash * .95, dps: st.fire * S.m.dmg, t: st.fireTime, by: b.t }); if (S.fires.length > 40) S.fires.shift(); } }
      } else if (k === 'wave') {
        b.x += b.dx * b.v * DT; b.y += b.dy * b.v * DT; for (const e of S.foes) if (!b.hit.has(e) && ok(e, st) && far(e.x, e.y, b.x, b.y) < .5 + e.size * .3) { b.hit.add(e); hurt(S, e, b.dmg, { t: b.t, ap: .3, wide: e.parts ? 1 : 0 }); ev(S, 'hit', e.x, e.y, { e, big: 1 }); } if (b.x > -1 && b.y > -1 && b.x < W + 1 && b.y < H + 1) keep.push(b);
      }
    }
  }

  // ---- Stars, and a battle that waits for you between two waves ----
  const stars = S => S.over !== 1 ? 0 : S.hearts >= S.top * .9 ? 3 : S.hearts >= S.top * .5 ? 2 : 1;
  function freeze(S) { return { v: 1, map: S.map.id, diff: S.diff, mode: S.mode, seed: S.seed, wave: S.wave, coins: Math.round(S.coins), hearts: S.hearts, score: S.score, front: S.front, built: S.built, leaked: S.leaked, gift: S.gift ? 1 : 0, count: S.count, by: S.by, t: S.towers.map(t => [t.type, Math.floor(t.x), Math.floor(t.y), t.tier, t.path, t.spent, t.kills, Math.round(t.dealt), t.mode, t.queen ? 1 : 0, t.aim ? [t.aim.x, t.aim.y] : t.rx !== undefined ? [t.rx, t.ry] : 0]) }; }
  function thaw(S, o) {
    const num = (v, a, b) => clamp(Number.isFinite(+v) ? +v : a, a, b); S.wave = num(o.wave, 0, 999) | 0; if (S.wave >= S.total) return false; S.coins = num(o.coins, 0, 1e6); S.hearts = num(o.hearts, 1, S.top); S.score = num(o.score, 0, 1e9); if (S.map.front) S.front = num(o.front, S.map.front[1], S.map.front[2]); S.leaked = num(o.leaked, 0, 1e4); for (const k in S.count) S.count[k] = num((o.count || {})[k], 0, 1e6); for (const k in o.by || {}) if (D.towers[k]) S.by[k] = num(o.by[k], 0, 1e6);
    for (const q of Array.isArray(o.t) ? o.t : []) { const [type, x, y, tier, path, spent, kills, dealt, mode, queen, aim] = q; if (!D.towers[type]) continue; const was = S.can, only = S.map.only; if (queen) { S.can = null; } const r = build(S, type, x | 0, y | 0, 1); S.can = was; void only; if (!r.t) continue; const t = r.t; t.tier = D.towers[type].up ? num(tier, 1, 4) | 0 : 1; t.path = t.tier > 2 ? path === 'b' ? 'b' : 'a' : ''; t.spent = num(spent, 0, 1e5); t.kills = num(kills, 0, 1e6); t.dealt = num(dealt, 0, 1e9); t.queen = queen ? 1 : 0; refit(S, t); if (['first', 'last', 'strong', 'near', 'air'].includes(mode)) t.mode = mode; if (Array.isArray(aim)) { if (t.planes) { t.rx = num(aim[0], 0, W); t.ry = num(aim[1], 0, H); } else if (t.st.do === 'lob') t.aim = { x: num(aim[0], 0, W), y: num(aim[1], 0, H) }; } }
    S.gift = o.gift ? 1 : 0; S.built = num(o.built, S.towers.length, 999); S.last = null; S.ev.length = 0; S.next = groups(S, S.wave + 1); if (S.wave) S.timer = 24; return true;
  }
  return { W, H, N, DT, D, rng, hash, land, begin, step, groups, call, build, cannot, allowed, price, options, upgrade, sell, worth, undo, canUndo, power: power2, COOL, flip, drive, stats, cover, spots, bestSpot, stars, freeze, thaw, far, spotAt, makeWay, line, partFor, alive, soon, tune };
})();
if (typeof module !== 'undefined') module.exports = Road;
