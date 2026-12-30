'use strict';
/* Hammock Isle: the island itself. No drawing, no clock of its own: the time always comes from outside, so a year can be played in a second (runs in Node too).
   s is the whole saved island. Ground: one number per tile = height * 16 + kind. Height 0 is water. */
(function (root) {
  const node = typeof module !== 'undefined', DATA = node ? require('./data.js') : root.DATA, TH = node ? require('./things.js') : root.THINGS;
  const N = 40, MIN = 6e4, HOUR = 36e5, DAY = 864e5, { ALL } = DATA;
  // ✏️ EDIT: kinds of ground you can lay (name, colors for the drawing are in world.js)
  const GROUND = ['grass', 'sand', 'dirt', 'stone', 'brick', 'deck', 'tiles', 'steps', 'moss'], PIER = 1;
  const at = (x, y) => y * N + x, inside = (x, y) => x >= 0 && y >= 0 && x < N && y < N, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // small steady random: same input, same number between 0 and 1
  const hash = (a, b = 0, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); h = Math.imul(h ^ h >>> 16, 2246822519); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
  const noise = (seed, x, y) => { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, f = t => t * t * (3 - 2 * t), h = (i, j) => hash(seed, X + i, Y + j), a = h(0, 0) + (h(1, 0) - h(0, 0)) * f(u), b = h(0, 1) + (h(1, 1) - h(0, 1)) * f(u); return a + (b - a) * f(v); };
  const pick = (list, r) => list[Math.min(list.length - 1, Math.floor(r * list.length))];

  // ---- Time, season and weather ----
  const dayOf = now => Math.floor((now - new Date(now).getTimezoneOffset() * MIN - 5 * HOUR) / DAY);   // an island day starts at 5 in the morning
  const bandOf = h => h < 5 || h >= 21 ? 'n' : h < 9 ? 'm' : h < 17 ? 'd' : 'e';
  function env(s, now) {
    const d = new Date(now), hour = d.getHours() + d.getMinutes() / 60, mo = d.getMonth(), season = 'wwpppuuuaaaw'[(mo + (s.south ? 6 : 0)) % 12];
    const e = { hour, month: mo, date: d.getDate(), season, band: bandOf(hour), sky: 'c', dream: false };
    const block = Math.floor((now - d.getTimezoneOffset() * MIN) / (3 * HOUR)), r = hash(s.seed, block, 7), wet = { p: .27, u: .2, a: .3, w: .3 }[season];
    e.sky = r < wet ? 'r' : r < wet + .2 ? 'o' : 'c';   // r wet, o cloudy, c clear
    if (s.days < 2 && !s.st.rained) e.sky = r < .3 ? 'o' : 'c';   // the first day is dry
    if (s.sky && s.sky.d === dayOf(now)) e.sky = s.sky.k;   // chosen at the weather tower
    if (s.dream && now < s.dream.until) { e.dream = true; e.season = s.dream.s; e.band = s.dream.t; e.sky = s.dream.k; e.hour = { m: 7, d: 12.5, e: 18.6, n: 23 }[s.dream.t] + (now % HOUR) / HOUR * .5; }
    e.snow = e.sky === 'r' && e.season === 'w';
    return e;
  }
  const fits = (o, e) => (o.season === '*' || o.season.includes(e.season)) && (o.time === '*' || o.time.includes(e.band)) && (o.sky === '*' || o.sky === e.sky);

  // ---- A brand-new island ----
  function fresh(seed, now) {
    const s = { v: 1, seed, name: '', born: now, last: now, day: dayOf(now), days: 1, beads: 0, south: 0, me: { skin: 2, hair: 0, hc: 0, shirt: 0, hat: 0 }, g: new Uint8Array(N * N), it: [], bag: {}, own: {}, book: {}, given: {}, folk: {}, known: {}, goals: {}, st: {}, flags: {}, sold: {}, picks: [], wonder: null, wn: 0, mail: [], dream: null, works: {}, sky: null, house: { lv: 0, wall: 0, floor: 0, it: [] }, px: 20, py: 27, luck: null };
    const g = s.g, c = N / 2 - .5;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = x - c, dy = y - c, a = Math.atan2(dy, dx), r = Math.hypot(dx, dy) + (noise(seed, x * .22 + 9, y * .22) - .5) * 5.5 + Math.sin(a * 3 + seed % 7) * .8;
      if (r < 13.6 && x > 2 && y > 2 && x < N - 3 && y < N - 3) g[at(x, y)] = 16 + (r > 11.2 && x + y > 33 || r > 12.6 ? 1 : 0);
    }
    for (let y = 26; y < 33; y++) for (let x = 15; x < 24; x++) if (Math.hypot(x - 19, (y - 28) * 1.2) < 4.6) g[at(x, y)] = 16 + (y > 27 ? 1 : 0);   // the hammock beach is always there
    // the hill at the back, the pond on one side
    const hx = 12 + hash(seed, 1) * 3, hy = 11 + hash(seed, 2) * 3, px = hash(seed, 3) < .5 ? 26 : 12, py = px === 26 ? 16 : 22;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = at(x, y); if (!g[i]) continue; const h = Math.hypot(x - hx, (y - hy) * 1.15) + noise(seed + 5, x * .5, y * .5) * 1.6; if (h < 2.4) g[i] = 48; else if (h < 4.6) g[i] = 32; }
    const dig = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (Math.hypot((x - px) * .85, y - py) + noise(seed + 8, x * .6, y * .6) * .9 < 2.7) { let dry = true; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (!g[at(x + a, y + b)]) dry = false; if (dry) dig.push(at(x, y)); } dig.forEach(i => { g[i] = 0; });   // the pond never touches the sea
    const G = grid(s), free = (x, y, w = 1, d = 1) => { for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) if (!inside(x + i, y + j) || !(g[at(x + i, y + j)] >> 4) || G[at(x + i, y + j)] >= 0) return false; return true; };
    const put = (i, x, y, more) => { const o = Object.assign({ i, x, y }, more); s.it.push(o); const [w, d] = size(o); for (let b = 0; b < d; b++) for (let a = 0; a < w; a++) G[at(x + a, y + b)] = s.it.length - 1; return o; };
    // where it starts: hammock between two palms, your tent behind it
    put('t:palm', 17, 28, { b: 0 }); put('hammock', 18, 28, { c: 0 }); put('t:palm', 20, 28, { b: 0 }); put('home', 18, 22);
    G[at(19, 25)] = G[at(19, 26)] = G[at(18, 29)] = G[at(19, 29)] = G[at(20, 27)] = G[at(19, 27)] = G[at(18, 27)] = 9999;
    let r = 0; const rnd = () => hash(seed, 100, ++r), spot = (test, tries = 400) => { while (tries--) { const x = 4 + Math.floor(rnd() * 32), y = 4 + Math.floor(rnd() * 32); if (free(x, y) && test(x, y, g[at(x, y)])) return [x, y]; } return null; };
    const grass = (x, y, v) => !(v & 15), sand = (x, y, v) => (v & 15) === 1, near = (d, v) => (x, y, q) => v(x, y, q) && Math.hypot(x - 19, y - 26) < d, wet = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => inside(x + a, y + b) && !g[at(x + a, y + b)]);
    const roomy = v => (x, y, q) => v(x, y, q) && [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].every(([a, b]) => G[at(x + a, y + b)] < 0);
    const fruit = pick(['apple', 'pear', 'cherry', 'lemon', 'peach'], hash(seed, 4));
    const some = (n, kind, test, more) => { for (let k = 0; k < n; k++) { const p = spot(test); if (p) put(typeof kind === 'function' ? kind(k) : kind, p[0], p[1], more ? more(k) : {}); } };
    some(2, 't:oak', roomy(near(7, grass))); some(2, 't:' + fruit, roomy(near(9, grass))); some(9, k => k % 3 ? 't:oak' : 't:fir', roomy(grass)); some(4, 't:' + fruit, roomy(grass)); some(4, 't:palm', roomy(sand)); some(1, 'rock', roomy(near(9, grass))); some(4, 'rock', roomy(grass)); some(5, 'reed', (x, y, v) => grass(x, y, v) && wet(x, y));
    const k1 = pick(['tulip', 'daisy', 'poppy'], hash(seed, 6)); some(5, k => 'f:' + k1 + ':' + 'xyrxy'[k], roomy(near(11, grass)), () => ({ b: 0 }));
    some(4, '+branch', near(5.5, () => true)); some(4, '+branch', grass); some(5, '+fanshell', sand); s.it.filter(o => o.i === '+fanshell').forEach((o, k) => { o.i = '+' + ['fanshell', 'twistshell', 'buttonshell', 'bluemussel', 'stripecone'][k % 5]; });
    some(3, 'dig', grass); some(2, '+stone', near(6, () => true));
    return s;
  }

  // ---- What stands where ----
  const HOUSE = { home: [3, 3], museum: [4, 3], shop: [2, 2] };
  function size(o) { if (HOUSE[o.i]) return HOUSE[o.i]; if (o.i[0] === '@') return [3, 3]; const t = TH.BY[o.i]; return t ? o.r & 1 ? [t.d, t.w] : [t.w, t.d] : [1, 1]; }
  const flat = o => o.i[0] === '+' || o.i === 'dig' || o.i[0] === 'f' && o.i[1] === ':' || o.i[0] === 'c' && o.i[1] === ':' || !!(TH.BY[o.i] && TH.BY[o.i].flat);   // you can walk over these
  function grid(s) { const G = new Int16Array(N * N).fill(-1); s.it.forEach((o, k) => { const [w, d] = size(o); for (let y = o.y; y < o.y + d; y++) for (let x = o.x; x < o.x + w; x++) if (inside(x, y)) { const v = G[at(x, y)]; if (v < 0 || flat(s.it[v]) && TH.BY[s.it[v].i]) G[at(x, y)] = k; } }); return G; }
  const gridOf = s => { if (!s._G) Object.defineProperty(s, '_G', { value: null, writable: true, enumerable: false }); return s._G || (s._G = grid(s)); };
  const touch = s => { if (s._G !== undefined) s._G = null; };
  const itemAt = (s, x, y) => inside(x, y) ? s.it[gridOf(s)[at(x, y)]] : undefined;
  const hAt = (s, x, y) => inside(x, y) ? s.g[at(x, y)] >> 4 : 0;
  const canWalk = (s, x, y) => { if (!inside(x, y)) return false; const v = s.g[at(x, y)]; if (!(v >> 4) && v !== PIER) return false; const o = itemAt(s, x, y); return !o || flat(o); };
  const step = (s, x, y) => { const v = s.g[at(x, y)]; return v === PIER ? 1 : v >> 4; };
  // a way from tile to tile (diagonals too, one block up or down at a time). goal(x, y) says where it may end. Returns tiles or null.
  function path(s, x0, y0, goal, max = 1600) {
    const from = new Int32Array(N * N).fill(-1), q = [at(x0, y0)]; from[q[0]] = q[0];
    for (let k = 0; k < q.length && k < max; k++) {
      const i = q[k], x = i % N, y = i / N | 0;
      if (goal(x, y)) { const way = []; let j = i; while (from[j] !== j) { way.push([j % N, j / N | 0]); j = from[j]; } return way.reverse(); }
      for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
        const u = x + a, v = y + b; if (!canWalk(s, u, v) || from[at(u, v)] >= 0 || Math.abs(step(s, u, v) - step(s, x, y)) > 1 && canWalk(s, x, y)) continue;
        if (a && b && (!canWalk(s, x + a, y) || !canWalk(s, x, y + b) || step(s, x + a, y) !== step(s, x, y) || step(s, x, y + b) !== step(s, x, y) || step(s, u, v) !== step(s, x, y))) continue;
        from[at(u, v)] = i; q.push(at(u, v));
      }
    }
    return null;
  }
  // sea or pond: water that has a way to the edge of the map is sea. far = how many tiles to the next land
  function waters(s) {
    const W = new Uint8Array(N * N), q = [], g = s.g, wet = i => !(g[i] >> 4); for (let k = 0; k < N; k++) for (const i of [at(k, 0), at(k, N - 1), at(0, k), at(N - 1, k)]) if (wet(i) && !W[i]) { W[i] = 1; q.push(i); }
    while (q.length) { const i = q.pop(), x = i % N, y = i / N | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (inside(x + a, y + b)) { const j = at(x + a, y + b); if (!W[j] && wet(j)) { W[j] = 1; q.push(j); } } }
    for (let i = 0; i < W.length; i++) if (!W[i] && wet(i)) W[i] = 2; return W;   // 0 land, 1 sea, 2 pond
  }
  function waterAt(s, x, y) { if (!inside(Math.round(x), Math.round(y))) return 'd'; if (!s._W) Object.defineProperty(s, '_W', { value: null, writable: true, enumerable: false }); const W = s._W || (s._W = waters(s)); const w = W[at(Math.round(x), Math.round(y))]; if (!w) return ''; if (w === 2) return 'p'; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (a * a + b * b < 10 && hAt(s, Math.round(x) + a, Math.round(y) + b)) return 's'; return 'd'; }

  // ---- Growing. Everything grows by itself, water makes it go faster, nothing ever withers. ----
  const kindOf = o => o.i[1] === ':' ? o.i[0] : '';
  const STEP = { f: 3 * MIN, t: 45 * MIN };
  function growth(o, now) {   // { at: step now, of: last step, left: ms until done }
    const k = kindOf(o); if (!k) return null; const of = k === 'f' ? 2 : 3, st = k === 'c' ? ALL[o.i.slice(2)].step * MIN : STEP[k]; if (!o.b) return { at: of, of, left: 0 };
    const p = Math.max(0, now - o.b) / st + (o.w || 0); return { at: Math.min(of, Math.floor(p)), of, left: Math.max(0, (of - p) * st) };
  }
  const ripe = (o, now) => { const g = growth(o, now); return !!g && g.at >= g.of; };
  const thirsty = (o, now) => !ripe(o, now) && now - (o.u || 0) > Math.min(20e3, 1e9);   // it can drink again after 20 seconds
  const REST = { fruit: 20 * MIN, wood: 4 * MIN, twig: 3 * MIN, rock: 4 * MIN, reed: 4 * MIN, pollen: 90e3 };
  const rested = (o, ms, now) => !o.u || now - o.u >= ms || now < o.u;

  // ---- Bag, book, money ----
  const count = (s, k, n = 1) => { s.st[k] = (s.st[k] || 0) + n; return s.st[k]; };
  function give(s, id, n = 1) { const a = ALL[id]; if (!a) return false; s.bag[id] = (s.bag[id] || 0) + n; if (['fish', 'bug', 'shell', 'relic', 'flower', 'dish'].includes(a.kind)) return note(s, id, n); return false; }
  function note(s, id, n = 1) { const b = s.book[id]; if (b) { b[0] += n; return false; } s.book[id] = [n, s.day]; return true; }   // true: never seen before
  function take(s, id, n = 1) { if ((s.bag[id] || 0) < n) return false; s.bag[id] -= n; if (!s.bag[id]) delete s.bag[id]; return true; }
  const keep = (s, id, c = 0, n = 1) => { const k = id + (c ? ':' + c : ''); s.own[k] = (s.own[k] || 0) + n; if (s.own[k] <= 0) delete s.own[k]; };
  // "fish", "bigfish", "flower" and "shell" stand for any of them (the cheapest is used first)
  const any = { fish: a => a.kind === 'fish' && a.size < 3, bigfish: a => a.kind === 'fish' && a.size > 2, flower: a => a.kind === 'flower', shell: a => a.kind === 'shell' };
  const have = (s, id) => any[id] ? Object.keys(s.bag).filter(k => any[id](ALL[k])).reduce((t, k) => t + s.bag[k], 0) : s.bag[id] || 0;
  function use(s, id, n) { if (have(s, id) < n) return false; if (!any[id]) return take(s, id, n); Object.keys(s.bag).filter(k => any[id](ALL[k])).sort((a, b) => ALL[a].price - ALL[b].price).forEach(k => { while (n && s.bag[k]) { take(s, k); n--; } }); return true; }
  const canMake = (s, need) => need.every(([id, n]) => have(s, id) >= n);
  function make(s, id) { const t = TH.BY[id], d = ALL[id], need = t ? t.mk : d && d.need; if (!need || !canMake(s, need)) return false; need.forEach(([i, n]) => use(s, i, n)); if (t) { keep(s, id); count(s, 'made'); } else { give(s, id); count(s, 'cooked'); } return true; }

  // ---- Using something on the island. Returns { got: [[id, n]…], say, sfx, fresh: [ids seen for the first time] } ----
  function verb(s, o, now) {
    const k = kindOf(o);
    if (o.i[0] === '+') return ['Pick up', '✋']; if (o.i === 'dig') return ['Dig', '⛏']; if (o.i === 'rock') return ['Knock', '🔨']; if (o.i === 'reed') return ['Cut', '🌿']; if (o.i === 'home') return ['Go in', '🏠']; if (o.i === 'museum') return ['Go in', '🏛']; if (o.i === 'shop') return ['Shop', '🏪']; if (o.i[0] === '@') return ['Knock', '🚪'];
    if (k === 't') return !ripe(o, now) ? ['Water', '💧'] : /oak|fir/.test(o.i) ? ['Chop', '🪓'] : ['Shake', '🌳']; if (k === 'c') return ripe(o, now) ? ['Harvest', '🧺'.length ? '🌾' : ''] : ['Water', '💧']; if (k === 'f') return ripe(o, now) ? ['Flower', '🌱'] : ['Water', '💧'];
    const t = TH.BY[o.i]; if (!t) return null; if (t.work) return [t.verb, '✨']; if (/campfire|stove/.test(o.i)) return ['Cook', '🔥']; if (/hammock/.test(o.i)) return ['Rest', '💤']; if (t.sit || t.bed) return ['Sit', '🪑'.length ? '👍' : '']; if (t.sound) return ['Play', '🎵']; return null;
  }
  const mins = ms => ms < 9e4 ? 'about a minute' : ms < 55 * MIN ? 'about ' + Math.round(ms / MIN) + ' minutes' : ms < 90 * MIN ? 'about an hour' : 'about ' + Math.round(ms / HOUR) + ' hours';
  function useItem(s, o, now, rnd) {
    const k = kindOf(o), out = { got: [], fresh: [] }, gain = (id, n = 1) => { if (give(s, id, n)) out.fresh.push(id); out.got.push([id, n]); }, gone = () => { s.it.splice(s.it.indexOf(o), 1); touch(s); out.gone = true; };
    if (o.i[0] === '+') { const id = o.i.slice(1); gone(); gain(id); count(s, 'picked'); if (id === 'branch') count(s, 'branch'); if (ALL[id].kind === 'shell') count(s, 'shell'); out.sfx = 'pick'; return out; }
    if (o.i === 'dig') { gone(); out.sfx = 'dig'; if (o.c) { const f = Object.values(s.folk).find(q => q.w && q.w.t === 'lost' && !q.w.done); if (f) { f.w.done = 1; out.say = 'You found what was lost! Bring it back.'; count(s, 'dug'); return out; } } const left = DATA.RELICS.filter(r => !s.book[r.id]), n = count(s, 'dug'), r = rnd(); if (n === 1 || r < .55) { const pool = left.length && rnd() < .75 ? left : DATA.RELICS; gain(weighted(pool, a => 1 / Math.sqrt(a.price), rnd).id); } else if (r < .75) gain('clay', 3); else if (r < .9) gain('stone', 3); else if (r < .96) gain('stardust'); else { s.beads += 60; out.say = 'A bag with 60 beads!'; } return out; }
    if (o.i === 'rock') { out.sfx = 'knock'; if (!rested(o, REST.rock, now)) { out.say = 'This rock needs a break.'; return out; } o.u = now; gain('stone', 2); count(s, 'stonegot', 2); if (rnd() < .55) gain('clay', 1 + (rnd() < .4)); if (rnd() < .03) gain('stardust'); return out; }
    if (o.i === 'reed') { if (!rested(o, REST.reed, now)) { out.say = 'It grows back in ' + mins(REST.reed - (now - o.u)) + '.'; return out; } o.u = now; out.sfx = 'cut'; gain('reed', 2 + (rnd() < .4)); return out; }
    if (k && !ripe(o, now)) return water(s, o, now);
    if (k === 't') {
      const kind = o.i.slice(2); out.shake = true;
      if (kind === 'oak' || kind === 'fir') { out.sfx = 'chop'; if (!rested(o, REST.wood, now)) { out.say = 'Let it rest. The next tree has wood, too.'; return out; } o.u = now; gain('wood', 2); count(s, 'woodgot', 2); if (rnd() < .5) gain('branch'); return out; }
      out.sfx = 'shake'; if (rested(o, REST.fruit, now)) { o.u = now; o.p = now; gain(kind === 'palm' ? 'coconut' : kind, 3); count(s, 'fruit', 3); return out; }
      if (!o.p || now - o.p >= REST.twig) { o.p = now; gain('branch'); out.say = 'Fruit is back in ' + mins(REST.fruit - (now - o.u)) + '.'; } else out.say = 'Nothing left. Fruit is back in ' + mins(REST.fruit - (now - o.u)) + '.'; return out;
    }
    if (k === 'c') { const c = ALL[o.i.slice(2)]; out.sfx = 'harvest'; gain(c.id, c.again ? 2 : 2 + (rnd() < .35)); count(s, 'harvest'); if (c.again) { o.b = now - c.step * MIN; o.w = 0; o.u = 0; } else gone(); return out; }
    return out;
  }
  function water(s, o, now) { const out = { got: [], fresh: [], sfx: 'water', wet: true }, g = growth(o, now); if (!g || g.at >= g.of) { out.say = 'It has everything it needs.'; return out; } if (!thirsty(o, now)) { out.say = 'It has had enough for now. Done in ' + mins(g.left) + '.'; out.sfx = ''; return out; } o.w = (o.w || 0) + 1; o.u = now; count(s, 'watered'); if (ripe(o, now)) { o.u = 0; out.grown = true; } return out; }
  const weighted = (list, w, rnd) => { let t = 0; const ws = list.map(a => { const v = w(a); t += v; return v; }); let r = rnd() * t; for (let i = 0; i < list.length; i++) if ((r -= ws[i]) <= 0) return list[i]; return list[list.length - 1]; };

  // ---- Planting and crossing ----
  function canPlant(s, id, x, y) { const a = ALL[id]; if (!a || !['seed', 'fseed', 'sapling'].includes(a.kind)) return 'You can\'t plant that.'; if (!inside(x, y) || !hAt(s, x, y)) return 'Plants like dry feet here. Try the grass.'; const v = s.g[at(x, y)] & 15; if (itemAt(s, x, y)) return 'Something is already here.'; if (a.kind === 'sapling' && a.tree === 'palm' ? v > 2 : v !== 0 && v !== 2 && v !== 8) return 'Too hard here. Try some grass.'; return ''; }
  function plant(s, id, x, y, now) { if (canPlant(s, id, x, y) || !take(s, id)) return null; const a = ALL[id], o = { i: a.kind === 'seed' ? 'c:' + a.crop : a.kind === 'fseed' ? 'f:' + a.flower + ':' + a.hue : 't:' + a.tree, x, y, b: now }; s.it.push(o); touch(s); count(s, 'planted'); if (a.kind === 'sapling') count(s, 'treesput'); return o; }
  function flowerBusy(o, now) { return !ripe(o, now) ? 'This one is still growing.' : o.p && now - o.p < REST.pollen && now >= o.p ? 'This flower needs a short rest first.' : ''; }
  function crossAt(s, a, b, now, rnd) {   // makes a baby flower next to b
    if (a === b) return { say: 'Tap a different flower of the same kind.' }; const [, ka, ca] = a.i.split(':'), [, kb, cb] = b.i.split(':'); if (ka !== kb) return { say: 'Only the same kind can mix: two ' + DATA.FLOWERS[ka].toLowerCase() + 's, for example.' };
    const no = flowerBusy(a, now) || flowerBusy(b, now); if (no) return { say: no }; const spot = nextTo(s, b) || nextTo(s, a); if (!spot) return { say: 'There is no free grass next to them.' };
    a.p = b.p = now; const o = { i: 'f:' + ka + ':' + DATA.cross(ca, cb, rnd()), x: spot[0], y: spot[1], b: now, n: 1 }; s.it.push(o); touch(s); count(s, 'crossed'); return { o };
  }
  const nextTo = (s, o) => { for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const x = o.x + a, y = o.y + b; if (hAt(s, x, y) && !itemAt(s, x, y) && [0, 2, 8].includes(s.g[at(x, y)] & 15)) return [x, y]; } return null; };
  function pickFlower(s, o) { const id = 'fl-' + o.i.slice(2).replace(':', '-'), f = give(s, id); s.it.splice(s.it.indexOf(o), 1); touch(s); return { got: [[id, 1]], fresh: f ? [id] : [], gone: true, sfx: 'pick' }; }

  // ---- What bites, what flies ----
  const worth = (s, a, luck) => (luck ? 1 / Math.pow(a.price, .3) : 1 / Math.pow(a.price, .55)) * (s.book[a.id] ? 1 : 1.7);
  function bite(s, e, water, now, rnd) { const list = DATA.FISH.filter(f => (f.water === water || water === 'd' && f.water === 's' && f.size > 1) && fits(f, e)); if (!s.st.fish) return ALL[water === 'p' ? 'mondaycarp' : 'nibblet']; return weighted(list, a => worth(s, a, s.luck && s.luck.k === 'luck' && now < s.luck.until) * (a.water === 'd' ? 2.6 : 1), rnd); }
  function bugFor(s, e, place, now, rnd) { const list = DATA.BUGS.filter(b => b.place === place && fits(b, e)); return list.length ? weighted(list, a => worth(s, a, s.luck && s.luck.k === 'eyes' && now < s.luck.until), rnd) : null; }
  function caught(s, id, now, rnd) { const a = ALL[id], isNew = give(s, id); count(s, a.kind === 'fish' ? 'fish' : 'bug'); const len = a.kind === 'fish' ? Math.round((a.size * a.size * 9 + 6) * (.75 + rnd() * .6)) : 0; if (len) { const b = s.book[id]; b[2] = Math.max(b[2] || 0, len); } return { isNew, len }; }

  // ---- Building and shaping the ground ----
  function canPlace(s, id, x, y, r) {
    const [w, d] = size({ i: id, r }), t = TH.BY[id]; let h = -1; if (t && t.where === (s.inside ? 'o' : 'i')) return s.inside ? 'This one belongs outside.' : 'This one belongs inside.';
    for (let j = y; j < y + d; j++) for (let i = x; i < x + w; i++) { if (!inside(i, j)) return 'That is too far out.'; const v = s.g[at(i, j)], q = v === PIER ? 1 : v >> 4; if (!q) return (s.inside ? 'That\'s outside of the room.' : 'Not on the water. You can put a pier there first.'); if (h < 0) h = q; else if (h !== q) return 'The ground is not even here.'; const o = itemAt(s, i, j); if (o && !(o.i[0] === '+' || o.i === 'dig')) { if (!(t && !t.flat && TH.BY[o.i] && TH.BY[o.i].flat)) return 'Something is already here.'; } }
    return '';
  }
  function place(s, id, x, y, r, c) { s.it = s.it.filter(o => !((o.i[0] === '+' || o.i === 'dig') && (() => { const [w, d] = size({ i: id, r }); return o.x >= x && o.y >= y && o.x < x + w && o.y < y + d; })())); const o = { i: id, x, y, r: r & 3, c: c || 0 }; s.it.push(o); touch(s); if (s.st) count(s, 'placed'); return o; }
  const solidAt = (s, x, y) => s.it.some(o => { const [w, d] = size(o); return x >= o.x && y >= o.y && x < o.x + w && y < o.y + d && !(o.i[0] === '+' || o.i === 'dig'); });
  function shape(s, tool, x, y) {   // returns the old number, or a text that says why not
    if (!inside(x, y) || x < 2 || y < 2 || x > N - 3 || y > N - 3) return 'The sea is too deep out there.'; const i = at(x, y), v = s.g[i], h = v >> 4; let n = v;
    if (tool === 'water') n = 0; else if (tool === 'pier') { if (h) return 'A pier goes on the water.'; n = PIER; } else if (tool === 'up') { n = h ? Math.min(3, h + 1) * 16 + (v & 15) : 16 + 1; } else if (tool === 'down') { n = h > 1 ? (h - 1) * 16 + (v & 15) : v; } else { const k = GROUND.indexOf(tool); if (k < 0) return ''; n = Math.max(1, h) * 16 + k; }
    if (n === v) return ''; if ((n >> 4) !== h || !(n >> 4)) { if (solidAt(s, x, y)) return 'Something stands here. Move it first.'; } s.g[i] = n; if (tool === 'water') count(s, 'dug8'); s._W = null; if (!(n >> 4) && n !== PIER) { s.it = s.it.filter(o => !(o.x === x && o.y === y)); touch(s); } return v;
  }

  // ---- Saving: small, and forgiving when something in it is broken ----
  const CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const packGround = g => { let t = '', i = 0; while (i < g.length) { let n = 1; while (i + n < g.length && g[i + n] === g[i] && n < 63) n++; t += n > 2 ? '.' + CH[n] + CH[g[i]] : CH[g[i]].repeat(n); i += n; } return t; };
  const openGround = t => { const g = new Uint8Array(N * N); let i = 0; if (typeof t !== 'string') return null; for (let k = 0; k < t.length && i < g.length; k++) { let n = 1, c = t[k]; if (c === '.') { n = CH.indexOf(t[k + 1]); c = t[k + 2]; k += 2; } let v = CH.indexOf(c); if (v < 0 || n < 1) return null; if ((v & 15) >= GROUND.length || !(v >> 4) && v > 1) v &= 48; while (n-- && i < g.length) g[i++] = v; } return i === g.length ? g : null; };
  const secs = (t, born) => t ? Math.max(1, Math.round((t - born) / 1000)) : 0;
  const itemOut = (o, born) => { const a = [o.i, o.x, o.y, o.r || 0, o.c || 0, secs(o.b, born), o.w || 0, secs(o.u, born), secs(o.p, born), o.n || 0]; while (a.length > 3 && !a[a.length - 1]) a.pop(); return a; };
  const known = i => typeof i === 'string' && (!!TH.BY[i] || HOUSE[i] || i === 'dig' || i === 'rock' || i === 'reed' || i[0] === '+' && !!ALL[i.slice(1)] || /^@[a-z]+$/.test(i) || i.startsWith('c:') && (ALL[i.slice(2)] || {}).kind === 'crop' || i.startsWith('t:') && !!DATA.TREES[i.slice(2)] || i.startsWith('f:') && !!ALL['fl-' + i.slice(2).replace(':', '-')]);
  const num = (v, a, b, d = 0) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d, int = (v, a, b, d) => Math.floor(num(v, a, b, d));
  function itemIn(a, born, now, n = N) { if (!Array.isArray(a) || !known(a[0])) return null; const o = { i: a[0], x: int(a[1], 0, n - 1, -1), y: int(a[2], 0, n - 1, -1) }; if (o.x < 0 || o.y < 0) return null; const [r, c, b, w, u, p, m] = a.slice(3), T = v => v ? Math.min(now, born + num(v, 0, 4e9) * 1000) : 0; if (r) o.r = int(r, 0, 3); if (c) o.c = int(c, 0, 9); if (b) o.b = T(b); if (w) o.w = num(w, 0, 9); if (u) o.u = T(u); if (p) o.p = T(p); if (m) o.n = 1; return o; }
  function save(s) { const o = Object.assign({}, s); o.g = packGround(s.g); o.it = s.it.map(i => itemOut(i, s.born)); o.house = Object.assign({}, s.house, { it: s.house.it.map(i => itemOut(i, s.born)) }); return JSON.stringify(o); }
  function load(text, now) {
    let o; try { o = typeof text === 'string' ? JSON.parse(text) : text; } catch (e) { return null; } if (!o || typeof o !== 'object' || o.v !== 1) return null; const g = openGround(o.g); if (!g || !Array.isArray(o.it)) return null;
    const s = fresh(int(o.seed, 0, 1e9, 1), now), born = Math.min(now, num(o.born, 0, 9e15, now)), obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, counts = (v, ok) => { const r = {}; for (const k in obj(v)) if (ok(k)) { const n = int(v[k], 0, 1e9); if (n) r[k] = n; } return r; };
    s.g = g; s.born = born; s.last = Math.min(now, num(o.last, 0, 9e15, now)); s.day = int(o.day, 0, 1e6, dayOf(now)); s.days = int(o.days, 1, 1e6, 1); s.beads = int(o.beads, 0, 1e9); s.south = o.south ? 1 : 0; s.name = String(o.name || '').slice(0, 18); s.wn = int(o.wn, 0, 1e6);
    const me = obj(o.me); for (const k in s.me) s.me[k] = int(me[k], 0, 12, s.me[k]);
    s.it = []; const used = new Uint8Array(N * N), rugs = new Uint8Array(N * N); o.it.forEach(a => { const q = itemIn(a, born, now); if (!q || s.it.length > 1500) return; const [w, d] = size(q), f = TH.BY[q.i] && TH.BY[q.i].flat ? rugs : used; if (q.x + w > N || q.y + d > N) return; for (let y = q.y; y < q.y + d; y++) for (let x = q.x; x < q.x + w; x++) if (f[at(x, y)] || !g[at(x, y)]) return; for (let y = q.y; y < q.y + d; y++) for (let x = q.x; x < q.x + w; x++) f[at(x, y)] = 1; s.it.push(q); });
    s.bag = counts(o.bag, k => !!ALL[k]); s.own = counts(o.own, k => !!TH.BY[k.split(':')[0]] || /^@[a-z]+$/.test(k)); s.given = counts(o.given, k => !!ALL[k]); s.sold = counts(o.sold, k => !!ALL[k]); s.known = counts(o.known, k => !!TH.BY[k] || !!ALL[k]); s.goals = counts(o.goals, () => true); s.st = counts(o.st, () => true); s.flags = counts(o.flags, () => true);
    s.book = {}; for (const k in obj(o.book)) if (ALL[k] && Array.isArray(o.book[k])) s.book[k] = o.book[k].slice(0, 3).map(v => int(v, 0, 1e9)); s.picks = (Array.isArray(o.picks) ? o.picks : []).filter(k => TH.BY[k]);
    s.folk = {}; for (const k in obj(o.folk)) { const f = obj(o.folk[k]); if (/^[a-z]+$/.test(k)) s.folk[k] = { p: int(f.p, 0, 999), ch: int(f.ch, 0, 20), d: int(f.d, 0, 1e6), wd: int(f.wd, 0, 1e6), g: int(f.g, 0, 1e6), b: int(f.b, 0, 9999), home: f.home ? 1 : 0, w: f.w && typeof f.w === 'object' ? { t: String(f.w.t), id: String(f.w.id || ''), n: int(f.w.n, 1, 99, 1), s: String(f.w.s || ''), done: f.w.done ? 1 : 0 } : null }; }
    const h = obj(o.house); s.house = { lv: int(h.lv, 0, 4), wall: int(h.wall, 0, 20), floor: int(h.floor, 0, 20), it: (Array.isArray(h.it) ? h.it : []).map(a => itemIn(a, born, now, 12)).filter(a => a && TH.BY[a.i]) };
    s.mail = (Array.isArray(o.mail) ? o.mail : []).slice(-12).filter(m => m && typeof m.text === 'string').map(m => ({ from: String(m.from || ''), text: m.text.slice(0, 900), got: int(m.got, 0, 1) })); s.wonder = o.wonder && typeof o.wonder === 'object' ? { k: int(o.wonder.k, 0, 999), x: int(o.wonder.x, 0, N - 1, 20), y: int(o.wonder.y, 0, N - 1, 20), done: o.wonder.done ? 1 : 0 } : null;
    const dr = obj(o.dream); s.dream = 'puaw'.includes(dr.s || '?') && 'mden'.includes(dr.t || '?') && 'cor'.includes(dr.k || '?') ? { s: dr.s, t: dr.t, k: dr.k, until: Math.min(now + 30 * MIN, num(dr.until, 0, 9e15)) } : null; const lu = obj(o.luck); s.luck = ['fast', 'luck', 'eyes'].includes(lu.k) ? { k: lu.k, until: Math.min(now + 20 * MIN, num(lu.until, 0, 9e15)) } : null;
    s.works = counts(o.works, k => TH.BY[k] && TH.BY[k].work); const sk = obj(o.sky); s.sky = 'cor'.includes(sk.k || '?') ? { d: int(sk.d, 0, 1e6), k: sk.k } : null;
    s.px = num(o.px, 0, N - 1, 20); s.py = num(o.py, 0, N - 1, 27); if (!s.it.some(i => i.i === 'home')) { const spot = findSpot(s, 3, 3); if (spot) s.it.push({ i: 'home', x: spot[0], y: spot[1] }); } touch(s); s._W = null; return s;
  }
  function findSpot(s, w, d, x0 = 20, y0 = 21, r = 18) { let best = null, bd = 1e9; for (let y = 3; y < N - 3 - d; y++) for (let x = 3; x < N - 3 - w; x++) { const q = Math.hypot(x + w / 2 - x0, y + d / 2 - y0); if (q >= bd || q > r) continue; let ok = true, h = hAt(s, x, y); if (!h) continue; for (let j = -0; ok && j < d + 1; j++) for (let i = 0; ok && i < w; i++) { const o = itemAt(s, x + i, y + j); if (hAt(s, x + i, y + j) !== h || o && !(o.i[0] === '+' || o.i === 'dig')) ok = false; } if (ok) { best = [x, y]; bd = q; } } return best; }

  const R = { N, MIN, HOUR, DAY, GROUND, PIER, at, inside, clamp, hash, noise, pick, weighted, dayOf, env, fits, fresh, size, flat, grid: gridOf, touch, itemAt, hAt, canWalk, step, path, waters, waterAt, kindOf, growth, ripe, thirsty, REST, rested, count, give, note, take, keep, have, use, any, canMake, make, verb, mins, useItem, water, canPlant, plant, flowerBusy, crossAt, nextTo, pickFlower, bite, bugFor, caught, canPlace, place, shape, solidAt, save, load, findSpot, packGround, openGround, itemOut, itemIn };
  if (node) module.exports = R; else root.R = R;
})(typeof window !== 'undefined' ? window : globalThis);
