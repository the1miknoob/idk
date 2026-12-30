// Quizberry: the question machine. Takes the tables (world.js, tables.js, facts.js) and makes questions out of them. No page needed, so it runs in Node too.
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined', W = node ? require('./world.js') : root.QWorld, T = node ? require('./tables.js') : root.QTables, T2 = node ? require('./tables2.js') : root.QTables2, F = node ? require('./facts.js') : root.QFacts;

  // ---------- chance ----------
  const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
  const rng = seed => { let a = typeof seed === 'number' ? seed >>> 0 : hash(seed); return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const one = (r, list) => list[Math.floor(r() * list.length)];
  const shuffle = (list, r) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const rows = text => text.trim().split('\n').map(l => l.split('|'));
  const num = n => Math.round(n).toLocaleString('en-US');
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

  // ---------- topics ----------
  // ✏️ EDIT: name, sign and color of each topic
  const TOPICS = {
    flags: { name: 'Flags', ic: '🚩', color: '#d6334c' }, capitals: { name: 'Capitals', ic: '🏛', color: '#2463d6' }, map: { name: 'Maps', ic: '🗺', color: '#16805a' },
    world: { name: 'Around the world', ic: '🌍', color: '#0b7f94' }, animals: { name: 'Animals', ic: '🐾', color: '#a85a10' }, science: { name: 'Science', ic: '⚛', color: '#7a3fd0' },
    space: { name: 'Space', ic: '🪐', color: '#3b4bbf' }, history: { name: 'History', ic: '🏰', color: '#8a5a2b' }, art: { name: 'Art and music', ic: '🎨', color: '#c22f86' },
    sports: { name: 'Sports', ic: '🏅', color: '#b8480c' }, tech: { name: 'Computers and numbers', ic: '💻', color: '#3f5b77' }, words: { name: 'Words', ic: '🔤', color: '#55751a' }
  };
  const TIDS = Object.keys(TOPICS);

  // ---------- the pool: every question that exists ----------
  const pool = [], byId = new Map(), byTopic = {}; TIDS.forEach(t => { byTopic[t] = []; });
  // kinds: pick (four answers), two (which of two), yes (true or nonsense), order, map (tap a place), type (write it)
  function add(id, topic, d, k, make) { const e = { id, topic, d: Math.max(1, Math.min(5, Math.round(d))), k, make, fam: id.slice(0, id.indexOf(':')) }; if (byId.has(id)) throw Error('twice: ' + id); pool.push(e); byId.set(id, e); byTopic[topic].push(e); }
  // Some wrong answers out of a list: never the right one, never one twice
  function wrongs(r, list, n, right, key = x => x) { const seen = new Set([].concat(right).map(key)), out = []; for (const x of shuffle(list, r)) { const k = key(x); if (seen.has(k)) continue; seen.add(k); out.push(x); if (out.length === n) break; } return out; }

  // ---------- countries ----------
  const C = {}, LIST = rows(W.COUNTRIES).map(([id, name, capital, co, area, pop, f, fact]) => C[id] = { id, name: name.replace(/^The /, ''), capital, co: co.slice(0, 2), split: co.length > 2, area: area * 1000, pop: +pop, f: +f, fact });
  const the = c => (W.THE.includes(c.id) ? 'the ' : '') + c.name, The = c => cap(the(c));
  const fact = c => cap(c.fact.replace('~', the(c)));
  const CONT = { eu: 'Europe', as: 'Asia', af: 'Africa', na: 'North America', sa: 'South America', oc: 'Oceania' };
  const twins = {}; W.TWINS.forEach(g => g.split(' ').forEach(a => { (twins[a] = twins[a] || new Set()); g.split(' ').forEach(b => { if (a !== b) twins[a].add(b); }); }));
  const near = {}; W.BORDERS.split(' ').forEach(s => { const [a, b] = s.split(':'); near[a] = b.match(/../g); });
  const maybe = new Set(W.MAYBE.flatMap(p => { const [a, b] = p.split('-'); return [a + b, b + a]; }));
  // Wrong countries that make sense: same continent and about as well known
  const others = (r, c, n, ok = () => true) => { const pick = f => shuffle(LIST.filter(x => x !== c && ok(x) && f(x)), r), out = []; for (const x of [...pick(x => x.co === c.co && Math.abs(x.f - c.f) < 2), ...pick(x => Math.abs(x.f - c.f) < 2), ...pick(() => true)]) { if (!out.includes(x)) out.push(x); if (out.length === n) break; } return out; };
  const flagOk = c => x => !W.NO_FLAG.includes(x.id) && !(twins[c.id] && twins[c.id].has(x.id));
  const OUTLINE = 'IT FR ES GB US AU IN BR AR CL MX CA NO SE FI GR TR JP VN TH CU MG ZA EG LY SO DE PL PT IE IS NZ CN RU PE CO NG KE CD ET IR SA PK MN ID PH KR KP HR UA RO CH AT CZ HU BG DK NL BE LK MM MY NP AF IQ YE OM TD NE ML DZ SD MZ NA BW ZM ZW SN CM GH PG KZ UZ TM KH LA BD VE EC BO PY UY PA NI HN GT SK LV LT EE BY TN CI GN GA CG TZ UG'.split(' ');
  LIST.forEach(c => {
    if (!W.NO_FLAG.includes(c.id)) {
      const same = r => { const o = []; for (const x of others(r, c, 60, flagOk(c))) { if (o.every(y => flagOk(y)(x))) o.push(x); if (o.length === 3) break; } return o; };
      add('flag:' + c.id, 'flags', c.f, 'pick', r => ({ q: 'Which country has this flag?', pic: { flag: c.id }, a: [c, ...others(r, c, 3, flagOk(c))].map(x => x.name), why: fact(c) }));
      add('flags:' + c.id, 'flags', c.f, 'pick', r => ({ q: `Which flag belongs to ${the(c)}?`, a: [c, ...same(r)].map(x => ({ flag: x.id, t: x.name })), why: fact(c) }));
      if (c.f < 3) add('flagt:' + c.id, 'flags', c.f + 2, 'type', () => ({ q: 'Which country has this flag? Type its name.', pic: { flag: c.id }, ok: [c.name, ...(W.ALSO[c.id] || '').split(',')], not: LIST.filter(x => x !== c).map(x => x.name), right: c.name, why: fact(c) }));
    }
    if (c.capital) {
      const trap = (W.TRAPS[c.id] || '').split(',').filter(Boolean), caps = (r, n) => others(r, c, n, x => x.capital && x.capital !== c.capital).map(x => x.capital), about = `${c.capital} is the capital of ${the(c)}. `;
      const says = c.capital.includes(c.name) || c.name.includes(c.capital);   // Kuwait City gives itself away
      add('cap:' + c.id, 'capitals', says ? Math.max(1, c.f - 1) : c.f + (trap.length && !'GBFRITDEESUSJP'.includes(c.id) ? 1 : 0), 'pick', r => ({ q: `What is the capital of ${the(c)}?`, a: [c.capital, ...[...shuffle(trap, r).slice(0, 2), ...caps(r, 3)].slice(0, 3)], why: about + fact(c) }));
      if (!says) add('capof:' + c.id, 'capitals', c.f, 'pick', r => ({ q: `${c.capital} is the capital of which country?`, a: [c, ...others(r, c, 3, x => x.capital !== c.capital)].map(x => x.name), why: about + fact(c) }));
      if (c.f < 3 && !says) add('capt:' + c.id, 'capitals', c.f + 2, 'type', () => ({ q: `Type the capital of ${the(c)}.`, ok: [c.capital, ...(W.CAPITAL_ALSO[c.id] || '').split(',')], not: LIST.filter(x => x !== c && x.capital).map(x => x.capital), right: c.capital, why: about + fact(c) }));
      if (trap.length) add('capyes:' + c.id, 'capitals', c.f + 1, 'yes', () => { const yes = hash(c.id) % 2 === 0; return { q: `${yes ? c.capital : trap[0]} is the capital of ${the(c)}.`, ok: yes, why: yes ? `Yes, even if ${trap[0]} is also very famous. ` + fact(c) : `The capital is ${c.capital}. ${trap[0]} is just a very famous city.` }; });
    }
    if (!c.split) add('cont:' + c.id, 'map', c.f, 'pick', r => ({ q: `On which continent is ${the(c)}?`, a: [CONT[c.co], ...wrongs(r, Object.values(CONT), 3, CONT[c.co])], why: `${The(c)} is in ${CONT[c.co]}. ` + fact(c) }));
    if (c.area > 9000) add('map:' + c.id, 'map', c.f + (c.f > 1 ? 1 : 0), 'map', () => ({ q: `Tap ${the(c)} on the map.`, target: c.id, why: fact(c) }));
    if (OUTLINE.includes(c.id)) add('shape:' + c.id, 'map', c.id === 'IT' ? 1 : c.f + 1, 'pick', r => ({ q: 'Which country has this shape?', pic: { shape: c.id }, a: [c, ...others(r, c, 3, x => x.area > 9000)].map(x => x.name), why: fact(c) }));
    const nb = (near[c.id] || []).map(id => C[id]).filter(Boolean), far = r => others(r, c, 60, x => !nb.includes(x) && !maybe.has(c.id + x.id));
    if (nb.length && c.f < 5) add('near:' + c.id, 'map', c.f + 1, 'pick', r => { const n = one(rng('near' + c.id), nb.filter(x => x.f <= Math.max(3, c.f)).concat(nb).slice(0, 3)); return { q: `Which of these countries has a border with ${the(c)}?`, a: [n, ...far(r).slice(0, 3)].map(x => x.name), why: `${The(c)} and ${the(n)} are neighbors.` }; });
    if (nb.length > 2 && c.f < 5) add('notnear:' + c.id, 'map', c.f + 2, 'pick', r => ({ q: `Which country has no border with ${the(c)}?`, a: [far(rng('no' + c.id))[0], ...shuffle(nb, r).slice(0, 3)].map(x => x.name), why: `${The(c)} has ${nb.length} neighbors, but that one is not next to it.` }));
  });
  'AT CZ HU LU MD RS SK CH AF BT KG LA MN NP TJ UZ BW BF BI CF TD ET LS MW ML NE RW SS SZ UG ZM ZW BO PY BY'.split(' ').forEach(id => { const c = C[id]; add('dry:' + id, 'map', Math.min(4, c.f + 1), 'pick', r => ({ q: 'Which of these countries has no coast on any sea?', a: [c, ...others(r, c, 3, x => x.co === c.co && !'AT CZ HU LU MD RS SK CH AF BT KG LA MN NP TJ UZ BW BF BI CF TD ET LS MW ML NE RW SS SZ UG ZM ZW BO PY BY AD LI MK SM VA AM AZ KZ TM JO BA CD'.split(' ').includes(x.id))].map(x => x.name), why: `${The(c)} has land on all sides. ` + fact(c) })); });

  // Pairs and rows of four, always the same for the same number, so learning can bring them back
  function combos(fam, topic, count, list, val, { two, order, min = 1.5, show, less = false, why, d = 0, gap }) {
    const far = gap || ((a, b) => Math.max(val(a), val(b)) / Math.min(val(a), val(b)) >= min);
    const seen = new Set();
    for (let i = 0, made = 0, tries = 0; made < count && tries < count * 30; tries++) {
      const r = rng(fam + tries), n = two ? 2 : 4, got = []; for (const x of shuffle(list, r)) { if (got.every(y => far(x, y))) got.push(x); if (got.length === n) break; } if (got.length < n) continue;
      const key = got.map(x => list.indexOf(x)).sort().join(); if (seen.has(key)) continue; seen.add(key);
      got.sort((a, b) => less ? val(a) - val(b) : val(b) - val(a));
      const f = got.reduce((s, x) => s + (x.f || 2), 0) / n + d; i++; made++;
      add(fam + ':' + i, topic, f, two ? 'two' : 'order', () => two ? { q: two, a: got.map(x => show(x)), why: why(got) } : { q: order[0], ends: order.slice(1), items: got.map(x => show(x)), why: why(got) });
    }
  }
  const known = LIST.filter(c => c.f < 4), km2 = c => c.area >= 1e6 ? (c.area / 1e6).toFixed(1).replace('.0', '') + ' million km²' : num(c.area) + ' km²', people = c => c.pop >= 1000 ? (c.pop / 1000).toFixed(1) + ' billion' : c.pop >= 1 ? num(c.pop) + ' million' : num(c.pop * 1e6);
  const times = x => x >= 1.9 ? `about ${Math.round(x) >= 10 ? num(Math.round(x)) : Math.round(x)} times` : 'more than one and a half times';
  combos('area', 'map', 60, known, c => c.area, { two: 'Which country is bigger on the map?', show: c => ({ t: c.name, flag: c.id, v: km2(c) }), why: g => `${The(g[0])} covers ${times(g[0].area / g[1].area)} as much land as ${the(g[1])}.` });
  combos('people', 'world', 50, known, c => c.pop, { two: 'Where did more people live in 2020?', show: c => ({ t: c.name, flag: c.id, v: people(c) + ' people' }), why: g => `${The(g[0])} had ${times(g[0].pop / g[1].pop)} as many people as ${the(g[1])}.` });
  combos('byarea', 'map', 24, known, c => c.area, { order: ['Put the countries in order, the biggest first.', 'biggest', 'smallest'], min: 1.8, d: 1, show: c => ({ t: c.name, flag: c.id, v: km2(c) }), why: g => `${The(g[0])} is the biggest of these four, ${the(g[3])} is the smallest.` });

  // ---------- a small helper for simple tables: one column asks, another one answers ----------
  function table(fam, topic, list, { q, a, key = x => a(x), d = x => x.f || 2, why, group = () => 0, kind = 'pick', ok = () => true, pic, extra = () => [] }) {
    list.forEach(x => { if (!ok(x)) return; const id = fam + ':' + (x.id || x.name || x.q); add(id, topic, d(x), kind, r => {
      const same = list.filter(y => group(y) === group(x)), pickFrom = same.length > 5 ? same : list, ban = new Set((x.not || '').split(',')), out = [...extra(x, r)], seen = new Set([key(x), ...out]);
      const good = shuffle(pickFrom, r); for (const y of [...good.filter(y => Math.abs((y.f || 2) - (x.f || 2)) < 2), ...good]) { if (out.length >= 3) break; const k = key(y); if (!k || seen.has(k) || ban.has(k)) continue; seen.add(k); out.push(a(y)); }
      return { q: typeof q === 'function' ? q(x) : q, a: [a(x), ...out.slice(0, 3)], why: why(x), pic: pic && pic(x) }; }); });
  }
  const S = rows(W.STATES).map(([name, capital, f, big]) => ({ name, capital, f: +f, big }));
  table('state', 'capitals', S, { q: s => `What is the capital of ${s.name}, in the USA?`, a: s => s.capital, extra: s => s.big ? [s.big] : [], d: s => s.f + (s.big ? 1 : 0), why: s => `${s.capital} is the capital of ${s.name}${s.big ? ', even if ' + s.big + ' is bigger or more famous' : ''}.` });
  table('stateof', 'capitals', S, { q: s => `${s.capital} is the capital of which state of the USA?`, a: s => s.name, ok: s => !s.capital.includes(s.name), d: s => s.f + .6, why: s => `${s.capital} is the capital of ${s.name}.` });

  const kit = { add, table, combos, wrongs, one, shuffle, rng, hash, rows, num, cap, C, LIST, the, The, fact, others };
  T.build(kit); T2.build(kit);
  // ---------- questions written by hand: topic|how hard|question|right|wrong|wrong|wrong|why ----------
  if (F) {
    rows(F.PICK).forEach(([t, d, q, a, b, c, e, why]) => add('q:' + hash(q).toString(36), t, +d, 'pick', () => ({ q, a: [a, b, c, e], why })));
    rows(F.TRUE).forEach(([t, d, ok, q, why]) => add('t:' + hash(q).toString(36), t, +d, 'yes', () => ({ q, ok: ok === 'T', why })));
  }

  // ---------- one ready question ----------
  function ask(id, r = Math.random) {
    const e = byId.get(id); if (!e) return null; const q = e.make(r); Object.assign(q, { id, topic: e.topic, d: e.d, k: e.k });
    if (e.k === 'pick' || e.k === 'two') { const at = shuffle(q.a.map((_, i) => i), r); q.a = at.map(i => typeof q.a[i] === 'object' ? q.a[i] : { t: String(q.a[i]) }); q.right = at.indexOf(0); }
    if (e.k === 'yes') { q.a = [{ t: 'True' }, { t: 'Nonsense' }]; q.right = q.ok ? 0 : 1; }
    if (e.k === 'order') { let s; do s = shuffle([0, 1, 2, 3], r); while (s.join() === '0,1,2,3'); q.show = s; }
    return q;
  }

  // ---------- choosing: topics take turns, and so do the ways to ask ----------
  const WEIGHT = { flag: 3, flags: 3, flagt: 1, cap: 3, capof: 2, capt: 1, capyes: 1, state: .7, stateof: .5, map: 4, shape: 2.5, cont: 1, near: 1.4, notnear: .7, dry: .5, area: 1.3, byarea: 1, people: 1, q: 5, t: 2.5, ...T.WEIGHT, ...T2.WEIGHT };
  function choose(r, { topic, lo = 1, hi = 5, used = new Set(), kinds, last, not }) {
    let list = [];
    for (let grow = 0; grow < 5 && !list.length; grow++) list = byTopic[topic].filter(e => e.d >= lo - grow && e.d <= hi + grow && !used.has(e.id) && (!kinds || kinds.includes(e.k)) && !(not && not.includes(e.k)));
    if (!list.length) list = byTopic[topic].filter(e => !(not && not.includes(e.k)));
    const fams = {}; list.forEach(e => { (fams[e.fam] = fams[e.fam] || []).push(e); });
    const names = Object.keys(fams), w = names.map(f => (WEIGHT[f] || 1) * (f === last ? .15 : 1) * Math.min(1, fams[f].length / 4)); let x = r() * w.reduce((a, b) => a + b, 0), i = 0; while (i < names.length - 1 && (x -= w[i]) > 0) i++;
    return one(r, fams[names[i]]).id;
  }
  const bag = (r, topics) => { let left = []; return () => { if (!left.length) left = shuffle(topics, r); return left.pop(); }; };

  // ✏️ EDIT: the very first ten questions somebody gets: easy and fun, and every one works in another way
  const FIRST = ['flag:JP', 'shape:IT', 'speed:1', 'cap:FR', 'planetpic:Saturn', 'flags:CA', 'baby:Cat', 'map:AU', 'clock:3', 't:' + hash('Penguins live at the North Pole.').toString(36)];
  const LEVELS = { easy: [1, 2], medium: [2, 3], hard: [3, 5] };

  // The daily quiz: the same ten questions for everybody. day = days since 1970. Every topic walks through its own shuffled list, so nothing comes back for months.
  function near60(t, band) { for (let k = 0; ; k++) { const l = byTopic[t].filter(e => Math.abs(e.d - band) <= k && e.k !== 'type'); if (l.length > 59 || k > 3) return l; } }
  function daily(day) {
    const r = rng('day' + day), topics = shuffle(TIDS.map((_, i) => TIDS[(day * 10 + i) % 12]).slice(0, 10), r), last = {};
    return topics.map((t, i) => { const band = i < 3 ? 1 : i < 6 ? 2 : i < 8 ? 3 : 4, list = shuffle(near60(t, band), rng(t + band)); let e = list[day % list.length]; for (let n = 1; last[e.fam] && n < 9; n++) e = list[(day + n * 97) % list.length]; last[e.fam] = 1; return e.id; });
  }

  // ---------- typing: small mistakes are fine, another right word isn't ----------
  const plain = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ø/g, 'o').replace(/ł/g, 'l').replace(/&/g, ' and ').replace(/[^a-z0-9 ]+/g, ' ').replace(/\b(the|city of)\b/g, ' ').replace(/\bsaint\b/g, 'st').replace(/\s+/g, ' ').trim();
  function dist(a, b) { const m = a.length, n = b.length, D = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]); for (let j = 0; j <= n; j++) D[0][j] = j; for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) { D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) D[i][j] = Math.min(D[i][j], D[i - 2][j - 2] + 1); } return D[m][n]; }
  function typed(text, ok, not = []) {   // 0 = wrong, 1 = right with a small mistake, 2 = right
    const t = plain(text); if (!t) return 0; const good = ok.filter(Boolean).map(plain); if (good.includes(t)) return 2; const bad = not.map(plain).filter(b => !good.includes(b)); if (bad.includes(t)) return 0;
    const g = Math.min(...good.map(x => { const e = dist(t, x); return e <= (x.length < 4 ? 0 : x.length < 6 ? 1 : x.length < 9 ? 2 : 3) ? e : 99; })); return g < 99 && bad.every(b => dist(t, b) > g) ? 1 : 0;
  }

  // ---------- the tower: 100 floors, a landing after every fifth, where you are safe ----------
  // ✏️ EDIT: name, colors (wall, window), topics that come more often, how hard (from, to)
  const ZONES = [['Garden', '#5fae45', '#fff3b0', TIDS, 1, 1], ['Kitchen', '#f0913a', '#fff0cf', ['world', 'animals', 'words'], 1, 1], ['Map room', '#3a8fd6', '#d9f0ff', ['flags', 'capitals', 'map'], 1, 2], ['Zoo', '#b9803f', '#ffe9b8', ['animals', 'science', 'map'], 1, 2], ['Music hall', '#d1478c', '#ffe0ef', ['art', 'sports', 'words'], 2, 2], ['Workshop', '#64788f', '#ffe27a', ['tech', 'science', 'sports'], 2, 3], ['Library', '#8c5a3c', '#ffe6bd', ['words', 'history', 'art'], 2, 3], ['Laboratory', '#2aa198', '#d5fff4', ['science', 'tech', 'animals'], 3, 3], ['Clock room', '#7a5cc9', '#efe4ff', ['history', 'world', 'capitals'], 3, 4], ['Star deck', '#2b3a7d', '#ffe680', TIDS, 3, 5]]
    .map(([name, wall, glass, topics, lo, hi]) => ({ name, wall, glass, topics, lo, hi }));
  const zone = floor => ZONES[Math.max(0, Math.min(9, Math.floor((floor - 1) / 10)))];
  function floorPlan(floor, r) { const z = zone(floor), door = floor % 10 === 0; return { topic: r() < .6 ? one(r, z.topics) : one(r, TIDS), lo: z.lo, hi: z.hi, kinds: floor % 10 === 5 ? ['yes', 'two'] : door ? ['order', 'map', 'type'] : null, door }; }

  // ---------- levels ----------
  const needs = level => 2.5 * (level - 1) * (level + 2), levelOf = xp => { let l = 1; while (needs(l + 1) <= xp) l++; return l; };

  // ---------- somebody's own quiz: only plain, short text gets through ----------
  const LIMIT = { questions: 30, q: 160, a: 60, why: 200, title: 50 };
  function cleanQuiz(o) {
    const text = (s, n) => typeof s === 'string' || typeof s === 'number' ? String(s).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u2069]+/g, ' ').trim().slice(0, n) : '';
    if (!o || typeof o !== 'object' || !Array.isArray(o.q)) return null;
    const q = o.q.slice(0, LIMIT.questions).map(x => { if (!x || typeof x !== 'object' || !Array.isArray(x.a)) return null; const seen = new Set(), a = x.a.slice(0, 4).map(s => text(s, LIMIT.a)).filter(s => s && !seen.has(s.toLowerCase()) && seen.add(s.toLowerCase())); const t = text(x.q, LIMIT.q); return t && a.length > 1 && a[0] === text(x.a[0], LIMIT.a) ? { q: t, a, w: text(x.w, LIMIT.why) } : null; }).filter(Boolean);
    return q.length ? { t: text(o.t, LIMIT.title) || 'A quiz from a friend', q } : null;
  }

  const api = { TOPICS, TIDS, pool, byId, byTopic, ask, choose, bag, FIRST, LEVELS, daily, typed, plain, ZONES, zone, floorPlan, levelOf, needs, cleanQuiz, LIMIT, rng, hash, shuffle, one, C, the, WEIGHT };
  if (node) module.exports = api; else root.Quiz = api;
})(this);
