'use strict';
/* Twenty Down: makes the floors. Same seed and floor number, same floor. check() walks through every new floor and makes sure
   that it can be finished: keys before their doors, nothing walled in. Runs in Node, too. */
(function (G) {
  const TD = G.TD = G.TD || {}, { T, L, DX, DY } = TD, { rnd, ri, pick, shuffle } = TD;
  const SOLID = { barrel: 1, keg: 1, cask: 1, crate: 1, pot: 1, chest: 1, fount: 1, npc: 1, shop: 1, cage: 1, fire: 1, shelf: 1, statue: 1, bush: 1, sun: 1, stone: 1, anvil: 1 };
  TD.SOLID = SOLID;
  const blank = (w, h) => ({ w, h, t: new Uint8Array(w * h), l: new Uint8Array(w * h), fire: new Uint8Array(w * h), gk: new Uint8Array(w * h), ga: new Uint8Array(w * h), seen: new Uint8Array(w * h), ob: [], tr: [], it: [], m: [], lamps: [], rooms: [] });
  const obAt = (F, x, y) => F.ob.find(o => o.x === x && o.y === y);
  const busy = (F, x, y) => obAt(F, x, y) || F.tr.some(o => o.x === x && o.y === y) || F.it.some(o => o.x === x && o.y === y) || F.m.some(o => o.x === x && o.y === y) || (F.start && F.start.x === x && F.start.y === y);

  // ---------- what lies around ----------
  /* ✏️ EDIT: how good the finds are on each floor: 1 at the top, about 5 at the bottom */
  const quality = d => 1 + d / 5.2;
  const loot = TD.loot = (o, depth, kinds, extra = 0) => {
    const q = quality(depth) + extra, c = pick(o, kinds);
    const all = TD.byKind(c).filter(k => c === 'weapon' || c === 'armor' ? Math.abs(TD.I[k].p - q) <= 1.3 && k !== 'coat' && k !== 'stick' : TD.I[k].p <= q + 1.6);
    const keys = all.length ? all : TD.byKind(c), w = keys.map(k => { const p = TD.I[k].p; return c === 'charm' || c === 'weapon' || c === 'armor' ? 1 : p <= 1 ? 1.3 : p === 2 ? 1 : p === 3 ? .55 : .3; });
    let r = rnd(o) * w.reduce((a, b) => a + b, 0), i = 0; while ((r -= w[i]) > 0 && i < keys.length - 1) i++;
    const k = keys[i], it = { k, n: TD.I[k].st || 1 };
    if (c === 'weapon' || c === 'armor') { const plus = Math.floor(rnd(o) * (depth / 6 + .35 + extra)); if (plus) it.q = Math.min(3, plus); }
    if (c === 'weapon' && !TD.I[k].e && rnd(o) < .22 + extra * .3) it.m = pick(o, Object.keys(TD.WORDS));
    return it;
  };
  // three different things to choose from
  TD.three = (o, depth, extra = 0, n = 3) => { const out = [], kinds = shuffle(o, ['weapon', 'armor', 'charm', 'charm', 'weapon']);
    for (let i = 0; out.length < n && i < 40; i++) { const it = loot(o, depth, [kinds[(out.length + (i > 20 ? 1 : 0)) % kinds.length]], extra); if (!out.some(e => e.k === it.k)) out.push(it); } return out; };
  const small = o => { const r = rnd(o); return r < .46 ? ['potion'] : r < .74 ? ['scroll'] : ['tool']; };

  // ---------- rooms ----------
  const cells = R => { const a = []; for (let y = R.y; y < R.y + R.h; y++) for (let x = R.x; x < R.x + R.w; x++) a.push([x, y]); return a; };
  const nearDoor = (R, x, y, n = 1) => R.doors.some(d => Math.abs(d.x - x) + Math.abs(d.y - y) <= n);
  const blob = (F, R, o, l, share) => { let [x, y] = pick(o, cells(R)), n = Math.round(R.w * R.h * share), g = 400;
    while (n > 0 && g--) { const i = y * F.w + x; if (F.t[i] === T.FLOOR && F.l[i] !== l) { F.l[i] = l; n--; } const d = ri(o, 4), a = x + DX[d], b = y + DY[d]; if (a >= R.x && b >= R.y && a < R.x + R.w && b < R.y + R.h) { x = a; y = b; } } };
  const put = (F, x, y, k, more) => { if (!busy(F, x, y) && F.t[y * F.w + x] === T.FLOOR) { F.ob.push({ k, x, y, ...more }); return true; } return false; };
  const band = (F, R, o, tile, over) => { // a stripe across the whole room, with one or two ways over it
    const v = R.w >= R.h, len = v ? R.h : R.w, at = 1 + ri(o, (v ? R.w : R.h) - 2 - (over.wide || 0)), w = 1 + (over.wide || 0), a = ri(o, len), b = len > 5 ? (a + 2 + ri(o, len - 3)) % len : a;
    for (let i = 0; i < len; i++) for (let j = 0; j < w; j++) { const x = v ? R.x + at + j : R.x + i, y = v ? R.y + i : R.y + at + j; F.t[y * F.w + x] = i === a || i === b ? over.t : tile; } };
  const PAT = {
    plain(F, R, o) { for (const [x, y] of cells(R)) if ((x === R.x || x === R.x + R.w - 1) && (y === R.y || y === R.y + R.h - 1) && !nearDoor(R, x, y, 1) && rnd(o) < .3) put(F, x, y, rnd(o) < .6 ? 'pot' : 'crate'); },
    pillars(F, R) { if (R.w < 5 || R.h < 5) return; for (let y = R.y + 1; y < R.y + R.h - 1; y += 2) for (let x = R.x + 1; x < R.x + R.w - 1; x += 2) F.t[y * F.w + x] = T.ROCK; },
    grass(F, R, o) { blob(F, R, o, L.GRASS, .6); if (rnd(o) < .5) { const [x, y] = pick(o, cells(R)); if (!nearDoor(R, x, y)) put(F, x, y, 'bush'); } },
    pool(F, R, o) { blob(F, R, o, L.WATER, .5); },
    flood(F, R) { for (const [x, y] of cells(R)) F.l[y * F.w + x] = L.WATER; },
    web(F, R, o) { blob(F, R, o, L.WEB, .3); },
    honey(F, R, o) { blob(F, R, o, L.HONEY, .3); put(F, R.x + (R.w >> 1), R.y + (R.h >> 1), 'bush'); },
    store(F, R, o) { for (const [x, y] of cells(R)) if ((x === R.x || y === R.y || x === R.x + R.w - 1 || y === R.y + R.h - 1) && !nearDoor(R, x, y, 1) && rnd(o) < .42) put(F, x, y, pick(o, ['crate', 'pot', 'pot', 'crate', 'barrel'])); },
    oil(F, R, o) { blob(F, R, o, L.OIL, .35); for (let i = 0; i < 2; i++) { const [x, y] = pick(o, cells(R)); if (!nearDoor(R, x, y)) put(F, x, y, 'barrel'); } fire(F, R, o); },
    kegs(F, R, o) { for (let i = 0; i < 2; i++) { const [x, y] = pick(o, cells(R)); if (!nearDoor(R, x, y)) put(F, x, y, 'keg'); } if (rnd(o) < .6) fire(F, R, o); },
    casks(F, R, o) { for (let i = 0; i < 3; i++) { const [x, y] = pick(o, cells(R)); if (!nearDoor(R, x, y)) put(F, x, y, i ? 'cask' : 'barrel'); } blob(F, R, o, L.WATER, .2); },
    holes(F, R, o) { if (R.w < 4 || R.h < 4) return; if (rnd(o) < .5) band(F, R, o, T.PIT, { t: T.WOOD, wide: R.w > 6 ? 1 : 0 }); else for (let y = R.y + 1; y < R.y + R.h - 1; y++) for (let x = R.x + 1; x < R.x + R.w - 1; x++) F.t[y * F.w + x] = T.PIT; },
    lava(F, R, o) { if (R.w < 4 || R.h < 4) return; band(F, R, o, T.LAVA, { t: T.FLOOR, wide: R.w > 6 && rnd(o) < .5 ? 1 : 0 }); },
    spikes(F, R, o) { traps(F, R, o, ['spike'], 3 + ri(o, 4)); },
    vents(F, R, o) { traps(F, R, o, ['vent'], 2); blob(F, R, o, L.GRASS, .3); },
    springs(F, R, o) { traps(F, R, o, ['spring', 'spring', 'spike'], 3); },
    jets(F, R, o) { traps(F, R, o, ['jet'], 2 + ri(o, 2)); },
    chill(F, R, o) { traps(F, R, o, ['chill'], 2); },
    books(F, R, o) { if (R.w < 4 || R.h < 4) return; for (let y = R.y + 1; y < R.y + R.h - 1; y += 2) for (let x = R.x + 1; x < R.x + R.w - 1; x++) if (rnd(o) < .7) put(F, x, y, 'shelf'); },
    ice(F, R, o) { for (const [x, y] of cells(R)) if (!nearDoor(R, x, y, 0)) F.l[y * F.w + x] = L.ICE; for (let i = 0; i < 2 + R.w * R.h / 16; i++) { const [x, y] = pick(o, cells(R)); if (!nearDoor(R, x, y, 1)) { if (rnd(o) < .5) F.t[y * F.w + x] = T.ROCK; else F.l[y * F.w + x] = 0; } } },
    frostpool(F, R, o) { blob(F, R, o, L.ICE, .4); }
  };
  const fire = (F, R, o) => { for (let i = 0; i < 12; i++) { const [x, y] = pick(o, cells(R)); if (!nearDoor(R, x, y) && put(F, x, y, 'fire')) return; } };
  const traps = (F, R, o, kinds, n) => { for (let i = 0; i < n; i++) { const [x, y] = pick(o, cells(R)); if (!nearDoor(R, x, y, 0) && !busy(F, x, y) && F.t[y * F.w + x] === T.FLOOR) F.tr.push({ k: pick(o, kinds), x, y }); } };
  /* ✏️ EDIT: which kinds of rooms each world has. Twice in the list = twice as often */
  const KINDS = [
    ['plain', 'plain', 'pillars', 'store', 'store', 'oil', 'oil', 'web', 'spikes', 'books', 'pool', 'kegs'],
    ['plain', 'grass', 'grass', 'grass', 'pool', 'honey', 'vents', 'pillars', 'holes', 'oil', 'web', 'springs'],
    ['plain', 'pool', 'pool', 'flood', 'casks', 'pillars', 'holes', 'spikes', 'springs', 'kegs', 'oil', 'books'],
    ['plain', 'ice', 'ice', 'frostpool', 'frostpool', 'pillars', 'chill', 'holes', 'store', 'casks', 'springs'],
    ['plain', 'lava', 'lava', 'jets', 'oil', 'kegs', 'pillars', 'holes', 'pool', 'spikes', 'store', 'books']];
  const safe = (F, x, y) => { const t = F.t[y * F.w + x]; return (t === T.FLOOR || t === T.WOOD || t === T.DOWN || t === T.UP) && !F.tr.some(o => o.x === x && o.y === y) && !F.ob.some(o => o.x === x && o.y === y && SOLID[o.k]); };
  // can you get from every door of the room to every other one?
  const open = (F, R) => { if (!R.doors.length) return true; const st = [R.doors[0]], seen = new Set([R.doors[0].y * F.w + R.doors[0].x]); if (!safe(F, st[0].x, st[0].y)) return false;
    while (st.length) { const c = st.pop(); for (let d = 0; d < 4; d++) { const x = c.x + DX[d], y = c.y + DY[d]; if (x < R.x || y < R.y || x >= R.x + R.w || y >= R.y + R.h || seen.has(y * F.w + x) || !safe(F, x, y)) continue; seen.add(y * F.w + x); st.push({ x, y }); } }
    return R.doors.every(d => seen.has(d.y * F.w + d.x)) && seen.size >= Math.min(8, R.w * R.h * .3); };
  const furnish = (F, R, o, kind) => { const t = F.t.slice(), l = F.l.slice(), ob = F.ob.length, tr = F.tr.length; PAT[kind](F, R, o); R.kind = kind; if (open(F, R)) return; F.t.set(t); F.l.set(l); F.ob.length = ob; F.tr.length = tr; R.kind = 'plain'; };
  const spot = (F, R, o, far = 0) => { const a = shuffle(o, cells(R)).filter(([x, y]) => safe(F, x, y) && F.l[y * F.w + x] !== L.ICE && !busy(F, x, y) && !nearDoor(R, x, y, far)); return a[0] || (far ? spot(F, R, o, far - 1) : null); };
  const lightUp = (F, R, o) => { R.lit = 1; const a = shuffle(o, cells(R).filter(([x, y]) => y === R.y && F.t[(y - 1) * F.w + x] === T.WALL)); for (let i = 0; i < Math.min(a.length, R.w > 5 ? 2 : 1); i++) F.lamps.push({ x: a[i][0], y: R.y - 1 }); };

  // ---------- a normal floor ----------
  function build(o, depth, lvl) {
    const world = (depth - 1) >> 2, step = (depth - 1) % 4, W = Math.min(25, 17 + 2 * Math.floor((depth + 1) / 3)), H = Math.min(27, 19 + 2 * Math.floor((depth + 1) / 3)), F = blank(W, H); F.world = world; F.depth = depth;
    const MIN = 3, MAX = 8, rid = new Int8Array(W * H).fill(-1);
    (function cut(x, y, w, h) { const must = w > MAX || h > MAX, v = w > MAX && h <= MAX ? true : h > MAX && w <= MAX ? false : w === h ? rnd(o) < .5 : w > h;
      if (!must && ((v ? w : h) < MIN * 2 + 1 || w * h < 34 || rnd(o) < .5)) { F.rooms.push({ x, y, w, h, doors: [], id: F.rooms.length }); return; }
      if (v) { const p = MIN + ri(o, w - 2 * MIN); cut(x, y, p, h); cut(x + p + 1, y, w - p - 1, h); } else { const p = MIN + ri(o, h - 2 * MIN); cut(x, y, w, p); cut(x, y + p + 1, w, h - p - 1); } })(1, 1, W - 2, H - 2);
    const Rs = F.rooms; for (const R of Rs) for (const [x, y] of cells(R)) { F.t[y * W + x] = T.FLOOR; rid[y * W + x] = R.id; }
    const pairs = new Map(); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (!F.t[y * W + x]) for (const [a, b] of [[rid[y * W + x - 1], rid[y * W + x + 1]], [rid[(y - 1) * W + x], rid[(y + 1) * W + x]]]) if (a >= 0 && b >= 0 && a !== b) { const k = Math.min(a, b) * 64 + Math.max(a, b); if (!pairs.has(k)) pairs.set(k, []); pairs.get(k).push([x, y]); }
    const all = shuffle(o, [...pairs.entries()].map(([k, c]) => ({ a: k >> 6, b: k & 63, c }))), inTree = new Set([ri(o, Rs.length)]), edges = [];
    while (inTree.size < Rs.length) { const e = all.find(q => !q.used && inTree.has(q.a) !== inTree.has(q.b)); if (!e) return null; e.used = 1; edges.push(e); inTree.add(e.a); inTree.add(e.b); }
    const deg = Rs.map(R => edges.filter(e => e.a === R.id || e.b === R.id).length);
    const far = (from, es) => { const d = Rs.map(() => -1), q = [from]; d[from] = 0; while (q.length) { const c = q.shift(); for (const e of es) { const n = e.a === c ? e.b : e.b === c ? e.a : -1; if (n >= 0 && d[n] < 0) { d[n] = d[c] + 1; q.push(n); } } } return d; };
    let d0 = far(0, edges); const A = d0.indexOf(Math.max(...d0)); d0 = far(A, edges); const Z = d0.indexOf(Math.max(...d0));
    const leaves = shuffle(o, Rs.filter(R => deg[R.id] === 1 && R.id !== A && R.id !== Z).map(R => R.id)), keep = new Set([...leaves.slice(0, 3), A, Z]);
    for (const e of all) if (!e.used && !keep.has(e.a) && !keep.has(e.b) && rnd(o) < .45) { e.used = 1; edges.push(e); }
    // which rooms are special
    /* ✏️ EDIT: what every first, second and third floor of a world has */
    const want = [['story', 'vault', 'fount'], ['friend', 'story', 'secret'], ['shop', 'vault', 'secret']][step], role = {};
    for (const k of want) { let r = leaves.find(i => role[i] === undefined); if (r === undefined && k !== 'vault' && k !== 'secret') r = shuffle(o, Rs.map(R => R.id)).find(i => i !== A && i !== Z && role[i] === undefined && Rs[i].w * Rs[i].h >= 12); if (r !== undefined) role[r] = k; }
    for (const e of edges) { const [x, y] = pick(o, e.c), sec = role[e.a] === 'secret' || role[e.b] === 'secret', va = role[e.a] === 'vault' || role[e.b] === 'vault'; e.x = x; e.y = y;
      e.t = sec ? T.CRACK : va ? T.LOCKA : rnd(o) < .62 ? T.DOOR : T.FLOOR; if (va) e.lock = 'a'; if (sec) e.sec = 1; }
    if (depth > 1 && rnd(o) < .45) { // a lock on the only way to the stairs
      const cand = edges.filter(e => !e.lock && !e.sec && far(A, edges.filter(q => q !== e))[Z] < 0 && far(A, edges.filter(q => q !== e && !q.lock && !q.sec)).filter(v => v >= 0).length >= 3);
      if (cand.length) { const e = pick(o, cand); e.lock = 'b'; e.t = T.LOCKB; } }
    for (const e of edges) { F.t[e.y * W + e.x] = e.t; for (const id of [e.a, e.b]) for (let d = 0; d < 4; d++) { const x = e.x + DX[d], y = e.y + DY[d]; if (rid[y * W + x] === id) Rs[id].doors.push({ x, y }); }
      if (e.t === T.FLOOR && !e.lock && rnd(o) < .4) { const n = e.c.filter(([x, y]) => Math.abs(x - e.x) + Math.abs(y - e.y) === 1)[0]; if (n) F.t[n[1] * W + n[0]] = T.FLOOR; } }
    // start and stairs
    const RA = Rs[A], RZ = Rs[Z]; RA.kind = 'start'; let c = spot(F, RA, o, 2); F.start = { x: c[0], y: c[1] };
    for (const R of Rs) if (R.id !== A && role[R.id] === undefined) furnish(F, R, o, pick(o, KINDS[world]));
    c = spot(F, RZ, o, 2); if (!c) return null; F.t[c[1] * W + c[0]] = T.DOWN; F.l[c[1] * W + c[0]] = 0; F.down = { x: c[0], y: c[1] };
    for (const R of Rs) if (R.id === A || R.id === Z || role[R.id] === 'shop' || role[R.id] === 'story' || (role[R.id] !== 'secret' && rnd(o) < .5 - world * .04)) lightUp(F, R, o);
    // keys: only in rooms you can reach without their door
    for (const lk of ['a', 'b']) { const e = edges.find(q => q.lock === lk); if (!e) continue; const d = far(A, edges.filter(q => q !== e && !q.sec && !(lk === 'b' && q.lock))), ok = shuffle(o, Rs.filter(R => d[R.id] > 0 && (!role[R.id] || role[R.id] === 'fount'))).sort((p, q) => d[q.id] - d[p.id]).slice(0, 3); const R = ok.length ? pick(o, ok) : RA, s = spot(F, R, o, 1); if (!s) return null; F.it.push({ k: 'key' + lk, x: s[0], y: s[1], n: 1 }); R.key = 1; }
    const free = Rs.filter(R => R.id !== A && !role[R.id]), place = (it, R) => { const s = spot(F, R, o, 1); if (s) F.it.push({ ...it, x: s[0], y: s[1] }); };
    for (const R of Rs) { const k = role[R.id], s = k && spot(F, R, o, 1); if (!k) continue; R.kind = k; if (!s) return null;
      if (k === 'vault') { F.ob.push({ k: 'chest', x: s[0], y: s[1], three: TD.three(o, depth, .8), good: 1 }); place({ k: 'coins', n: 6 + depth }, R); }
      if (k === 'secret') { F.ob.push({ k: 'chest', x: s[0], y: s[1], three: TD.three(o, depth, .5), good: 1 }); place({ k: 'coins', n: 5 + depth }, R); place(loot(o, depth, ['potion'], 1), R); }
      if (k === 'fount') F.ob.push({ k: 'fount', x: s[0], y: s[1], n: 1 });
      if (k === 'story') F.ob.push({ k: 'npc', x: s[0], y: s[1], s: ri(o, 1e6) });
      if (k === 'friend') F.ob.push({ k: 'cage', x: s[0], y: s[1], f: pick(o, ['pip', 'moss', 'glim', 'bock', 'hoot', 'soot']) });
      if (k === 'shop') { F.ob.push({ k: 'shop', x: s[0], y: s[1] }); const kinds = [['potion'], ['scroll'], ['charm'], ['weapon', 'armor'], ['food'], ['tool', 'potion']]; for (const q of kinds) { const it = loot(o, depth, q, .3), z = spot(F, R, o, 1); if (z) F.it.push({ ...it, x: z[0], y: z[1], price: Math.round(TD.price(it) * (lvl >= 3 ? 1.5 : 1)) }); } } }
    // finds: one chest, small things, food and coins
    if (free.length) { const R = pick(o, free), s = spot(F, R, o, 1); if (s) F.ob.push({ k: 'chest', x: s[0], y: s[1], three: TD.three(o, depth) }); R.den = 1; }
    const list = free.length ? free : [RA]; for (let i = 0; i < 3 + (depth > 4) + (depth > 12); i++) place(loot(o, depth, small(o)), pick(o, list));
    if (lvl < 6 || rnd(o) < .6) place(loot(o, depth, ['food']), pick(o, list)); if (lvl === 0 || rnd(o) < .3) place(loot(o, depth, ['food']), pick(o, list));
    for (let i = 0; i < 4; i++) place({ k: 'coins', n: 2 + ri(o, 3) + world * 2 }, pick(o, list));
    crowd(F, o, depth, lvl, free.concat(Rs.filter(R => role[R.id] === 'friend')), 0); return F;
  }
  /* ✏️ EDIT: how much danger a floor has (each monster uses up its c from data.js) */
  const BUDGET = [5, 8, 10, 0, 10, 13, 15, 0, 15, 18, 21, 0, 21, 24, 27, 0, 28, 32, 36, 0];
  function crowd(F, o, depth, lvl, rooms) {
    if (!rooms.length) return; let left = Math.round(BUDGET[depth - 1] * (lvl === 0 ? .8 : lvl >= 2 ? 1.25 : 1)), guard = 80, big = 0; const w = F.world, step = (depth - 1) % 4, wet = R => cells(R).filter(([x, y]) => F.l[y * F.w + x] === L.WATER).length;
    const pool = Object.keys(TD.M).filter(k => { const m = TD.M[k]; return !m.boss && (m.w === w || (m.w === w - 1 && step === 0 && !m.elite)); });
    while (left > 0 && guard--) { const k = pick(o, pool), m = TD.M[k]; if (m.c > left + 1 || (m.elite && (big || (step === 0 && lvl < 9) || left < m.c)) || (depth === 1 && (k === 'mole' || k === 'pot'))) continue;
      let R = pick(o, rooms); if (m.swim) { R = rooms.find(q => wet(q) >= 8); if (!R) continue; }
      if (cells(R).length < 12 && F.m.filter(q => q.r === R.id).length >= 2) continue; const n = k === 'rat' || k === 'bee' ? Math.min(left, 2 + ri(o, 2)) : k === 'moth' ? 2 : 1, asleep = !m.still && !m.mimic && !m.swim && rnd(o) < .5;
      for (let i = 0; i < n; i++) { let s = spot(F, R, o, 1); if (m.swim) s = shuffle(o, cells(R)).find(([x, y]) => F.l[y * F.w + x] === L.WATER && !busy(F, x, y)); if (!s || Math.abs(s[0] - F.start.x) + Math.abs(s[1] - F.start.y) < 5) continue; F.m.push({ k, x: s[0], y: s[1], z: asleep ? 3 : 0, r: R.id }); left -= m.c; if (m.elite) big = 1; } }
  }

  // ---------- drawn floors ----------
  const CH = { '#': T.WALL, '.': T.FLOOR, '+': T.DOOR, 'A': T.LOCKA, '>': T.DOWN, 'O': T.PIT, '=': T.WOOD, 'V': T.LAVA, 'G': T.GATE, 'I': T.ROCK };
  const SURF = { '"': L.GRASS, '~': L.WATER, '_': L.ICE, '%': L.OIL }, OBJ = { o: 'crate', p: 'pot', b: 'barrel', w: 'cask', x: 'keg', f: 'fire', u: 'fount', c: 'chest', B: 'boss', S: 'sun', a: 'anvil' };
  function draw(rows, depth, more = {}) { const h = rows.length, w = Math.max(...rows.map(r => r.length)), F = blank(w, h); F.world = (depth - 1) >> 2; F.depth = depth; F.fixed = 1;
    rows.forEach((r, y) => [...r].forEach((ch, x) => { const i = y * w + x; F.t[i] = CH[ch] !== undefined ? CH[ch] : ch === ' ' ? T.WALL : T.FLOOR; if (SURF[ch]) F.l[i] = SURF[ch]; if (ch === '@') F.start = { x, y }; if (ch === '>') F.down = { x, y }; if (ch === 'l') { F.t[i] = T.WALL; F.lamps.push({ x, y }); }
      if (OBJ[ch] && ch !== 'B') F.ob.push({ k: OBJ[ch], x, y, ...(ch === 'u' ? { n: 1 } : {}) }); if (more[ch]) more[ch](F, x, y, i); })); return F; }
  /* the very first floor of the very first run: every room shows one thing */
  const FIRST = [
    '##l#####l###l####', '#.....#.........#', '#..>..#....c....#', '#.....A.........#', '#.....#...*.*...#', '###+###########l#', '#.....#.........#', '#..k..#..%%%....#', '#C....+.%%rr%...#', '#.....#..%r%....#', '#.....#.........#',
    '#l#####+######l##', '#......F#.......#', '#.......#...h.*.#', '#...z...+.......#', '#.......#..p....#', '####+####.o..op.#', '#.......#########', '#.......#', '#...@...#', '#.......#', '#########'];
  const first = o => draw(FIRST, 1, { k: (F, x, y) => F.it.push({ k: 'keya', x, y, n: 1 }), '*': (F, x, y) => F.it.push({ k: 'coins', x, y, n: 4 }), F: (F, x, y) => F.it.push({ k: 'p_fire', x, y, n: 1 }), h: (F, x, y) => F.it.push({ k: 'bread', x, y, n: 1 }),
    z: (F, x, y) => F.m.push({ k: 'rat', x, y, z: 9 }), C: (F, x, y) => F.m.push({ k: 'cork', x, y, z: 0 }), r: (F, x, y, i) => { F.l[i] = L.OIL; F.m.push({ k: 'rat', x, y, z: 9 }); }, c: F => { F.ob[F.ob.length - 1].three = TD.three(o, 3); } });
  /* ✏️ EDIT: the five boss rooms. B = the boss, u = fountain, f = fire bowl, O = hole, G = gate (opens when the boss is gone) */
  const BOSS = [
    ['######l#######l######', '#....I....>....I....#', '#l####l###G###l####l#', '#...................#', '#..o.............o..#', '#...................#', '#.....I.......I.....#', '#...................#', '#.........B.........#', '#...................#', '#.....I.......I.....#', '#..p.............b..#', '#...................#', '#..o...........f..o.#', '#...................#', '########l#+#l########', '#######.......#######', '#######.u...c.#######', '#######...@...#######', '#####################'],
    ['######l#######l######', '#....I....>....I....#', '#l####l###G###l####l#', '#"".............f.""#', '#"....""".""".....""#', '#....""..B..""......#', '#.~~.""""."""".~~...#', '#.~~~..."""...~~~...#', '#..~...........~....#', '#"......I...I......"#', '#"""..............""#', '#..""....."".....""b#', '#.f...I......I...f..#', '#....""...""........#', '#..""".........""...#', '########l#+#l########', '#######.......#######', '#######.u...c.#######', '#######...@...#######', '#####################'],
    ['######l#######l######', '#....I....>....I....#', '#l####l###G###l####l#', '#...................#', '#.~~~~~~~...~~~~~~~.#', '#.~~~~~~.B..~~~~~~~.#', '#.~~~I~~~...~~~I~~~.#', '#.~~~~~~~~.~~~~~~~~.#', '#.~~..~~~~~~~~~..~~.#', '#.~~..~~~...~~~..~~.#', '#.~~~~~~~...~~~~~~~.#', '#.~~~I~~~~~~~~~I~~~.#', '#.~~~~~~~~~~~~~~~~~.#', '#.~~~~..~~~~~..~~~~.#', '#w.................w#', '########l#+#l########', '#######.......#######', '#######.u...c.#######', '#######...@...#######', '#####################'],
    ['######l#######l######', '#....I....>....I....#', '#l####l###G###l####l#', '#.....___...___.....#', '#.f._____.B._____.f.#', '#..______...______..#', '#.___I___________I__#', '#.__________________#', '#O___.____I____.___O#', '#O_________________O#', '#.___I___________I__#', '#.________I_________#', '#..______________b..#', '#.f..___________..f.#', '#...................#', '########l#+#l########', '#######.......#######', '#######.u...c.#######', '#######...@...#######', '#####################'],
    ['######l#######l######', '#....I....S....I....#', '#l####l###G###l####l#', '#...................#', '#.f......B........f.#', '#...................#', '#....VV..I..I..VV...#', '#....VV........VV...#', '#...................#', '#.f......I..I.....f.#', '#...................#', '#....VV........VV...#', '#....VV..I..I..VV...#', '#.f...............f.#', '#w.................w#', '########l#+#l########', '#######.......#######', '#######.u...c.#######', '#######...@...#######', '#####################']];
  const bossFloor = (o, depth) => { const w = (depth - 1) >> 2, k = ['cheese', 'bloom', 'pump', 'icebox', 'eater'][w], F = draw(BOSS[w], depth, { B: (E, x, y) => E.m.push({ k, x, y, z: 0 }), c: E => { E.ob[E.ob.length - 1].three = TD.three(o, depth, .5); } });
    if (w === 4) F.down = null; F.boss = k; const R = { x: 7, y: 16, w: 7, h: 3, doors: [{ x: 10, y: 16 }] }; for (const q of [['food'], ['potion'], ['tool', 'scroll']]) { const s = spot(F, R, o, 1); if (s) F.it.push({ ...loot(o, depth, q), x: s[0], y: s[1] }); } return F; };

  // ---------- is it possible? ----------
  TD.check = F => { const { w } = F, N = F.t.length, I = (x, y) => y * w + x, solid = new Uint8Array(N); for (const o of F.ob) { if (solid[I(o.x, o.y)]) return { ok: false, why: 'two things on one tile' }; solid[I(o.x, o.y)] = SOLID[o.k] ? 1 : 0; } for (const o of F.tr) solid[I(o.x, o.y)] = 1;
    const keys = {}, seen = new Uint8Array(N), dist = new Int16Array(N).fill(-1); let secrets = 0, gate = 0, q;
    const pass = i => { const t = F.t[i]; return !solid[i] && (t === T.FLOOR || t === T.DOOR || t === T.WOOD || t === T.DOWN || t === T.UP || (t === T.LOCKA && keys.a) || (t === T.LOCKB && keys.b) || (t === T.CRACK && secrets) || (t === T.GATE && gate)); };
    const flood = () => { seen.fill(0); dist.fill(-1); q = [I(F.start.x, F.start.y)]; seen[q[0]] = 1; dist[q[0]] = 0; for (let h = 0; h < q.length; h++) { const c = q[h]; for (let d = 0; d < 4; d++) { let n = c + DX[d] + DY[d] * w, g = 40; if (!pass(n)) continue; while (F.l[n] === L.ICE && F.t[n] === T.FLOOR && pass(n + DX[d] + DY[d] * w) && g--) n += DX[d] + DY[d] * w; if (!seen[n]) { seen[n] = 1; dist[n] = dist[c] + 1; q.push(n); } } } };
    if (!F.start || !pass(I(F.start.x, F.start.y))) return { ok: false, why: 'start' }; let order = [];
    for (let go = 1; go;) { go = 0; flood(); for (const it of F.it) if (it.k.startsWith('key') && seen[I(it.x, it.y)] && !keys[it.k[3]]) { keys[it.k[3]] = 1; order.push(it.k); go = 1; } }
    const near = (x, y) => DX.some((_, d) => seen[I(x + DX[d], y + DY[d])]);
    if (F.boss) { const b = F.m[0]; if (!near(b.x, b.y)) return { ok: false, why: 'boss' }; gate = 1; flood(); }
    const steps = F.down ? dist[I(F.down.x, F.down.y)] : 1; if (steps < 0) return { ok: false, why: 'stairs' }; secrets = 1; flood();
    for (const it of F.it) if (!seen[I(it.x, it.y)] || solid[I(it.x, it.y)]) return { ok: false, why: 'item ' + it.k }; for (const o of F.ob) if ('chest cage npc fount shop sun'.includes(o.k) && !near(o.x, o.y)) return { ok: false, why: o.k };
    for (const m of F.m) { const t = F.t[I(m.x, m.y)]; if (t !== T.FLOOR && t !== T.WOOD) return { ok: false, why: 'monster in a wall' }; if (solid[I(m.x, m.y)]) return { ok: false, why: 'monster in a thing' }; }
    let reach = 0; for (let i = 0; i < N; i++) reach += seen[i]; return { ok: true, steps, order, reach }; };
  TD.makeFloor = (seed, depth, lvl = 1, firstRun = false) => { const o = { r: TD.hash(seed + '/' + depth) };
    if (firstRun && depth === 1) return first(o); if (depth % 4 === 0) return bossFloor(o, depth);
    for (let i = 1; i < 80; i++) { const F = build(o, depth, lvl), c = F && TD.check(F); if (F && c.ok && (c.steps >= 8 || i > 50)) { F.tries = i; return F; } }
    throw new Error('no floor for ' + seed + '/' + depth); };
  if (typeof module !== 'undefined') module.exports = TD;
})(typeof window !== 'undefined' ? window : globalThis);
