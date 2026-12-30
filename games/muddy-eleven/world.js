'use strict';
// The world around the matches: 40 clubs in 4 leagues, a cup, players, money, training, moods and seasons. Plain data, runs in Node too.
// The same start number and the same decisions always give the same story.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, N = node ? require('./names.js') : root.NAMES, M = node ? require('./match.js') : root.MATCH;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, round = v => { const s = v < 0 ? -1 : 1, a = Math.abs(v), k = a < 2000 ? 10 : a < 20000 ? 100 : a < 200000 ? 1000 : a < 2e6 ? 10000 : 100000; return s * Math.round(a / k) * k; };
  const ATT = ['Speed', 'Ball control', 'Passing', 'Shooting', 'Defending', 'Power', 'Stamina', 'Nerves', 'Keeping'];
  const POS = { GK: 'Keeper', CB: 'Center back', FB: 'Full back', CM: 'Midfielder', WG: 'Winger', ST: 'Striker' };
  const NEED = { GK: 2, CB: 4, FB: 3, CM: 5, WG: 3, ST: 3 };   // a full squad has these
  // what a normal player of each position is like
  const TYPE = { GK: [40, 25, 38, 12, 18, 52, 45, 52, 78], CB: [48, 42, 46, 28, 62, 60, 50, 50, 8], FB: [58, 48, 52, 34, 55, 46, 58, 48, 8], CM: [48, 56, 60, 48, 46, 46, 58, 50, 8], WG: [62, 60, 54, 52, 32, 40, 54, 46, 8], ST: [56, 54, 44, 64, 24, 56, 48, 52, 8] };
  // ✏️ EDIT: characters. The number is saved with the player, so only add new ones at the end
  const CHAR = [['Easygoing', 'Gets along with everybody.'], ['Leader', 'Keeps the others calm when it gets close.'], ['Joker', 'Lifts the mood in the locker room.'], ['Hothead', 'Fights for every ball. Gets more cards.'], ['Hard worker', 'Learns more in training.'], ['Dreamer', 'Lots of talent, late for training.'], ['Star', 'Loves big matches and hates the bench.'], ['Shy', 'Loyal and quiet. Big crowds are scary.']];
  // ✏️ EDIT: training: name | what gets better | how much it tires
  const TRAIN = { all: ['A bit of everything', [], 0], speed: ['Running', [0, 6], -3], ball: ['Ball and passing', [1, 2], 0], goals: ['Shooting', [3, 5], 0], defend: ['Defending', [4, 5], -1], nerves: ['Staying calm', [7, 2], 2], rest: ['Rest and fun', null, 12] };
  const LV = [67, 58, 49, 40], INC = [27, 9, 3, 1];   // ✏️ EDIT: how strong a league is, and how much money there is, from the top league to the bottom
  const CAL = 'LLCLLLCLLLCLLLCLLLCLLLCL';   // the days of a season: L league, C cup
  const CUPPAY = [3, 8, 25, 80, 250, 900], CUPNAME = ['First round', 'Round of 32', 'Round of 16', 'Quarter-final', 'Semi-final', 'Final'];
  // ✏️ EDIT: what you can build: name, what it does, price and days for each level
  const BUILD = {
    south: { name: 'Main stand', line: 'Seats', cost: [6e3, 34e3, 17e4, 7e5, 24e5], seats: [250, 800, 2600, 6000, 11000], days: [2, 3, 4, 5, 6] }, north: { name: 'Far stand', line: 'Seats', cost: [6e3, 34e3, 17e4, 7e5, 24e5], seats: [250, 800, 2600, 6000, 11000], days: [2, 3, 4, 5, 6] },
    west: { name: 'Left end', line: 'Seats', cost: [5e3, 26e3, 12e4, 5e5, 17e5], seats: [200, 600, 1900, 4500, 8000], days: [2, 3, 4, 5, 6] }, east: { name: 'Right end', line: 'Seats', cost: [5e3, 26e3, 12e4, 5e5, 17e5], seats: [200, 600, 1900, 4500, 8000], days: [2, 3, 4, 5, 6] },
    grass: { name: 'The grass', line: 'Less mud: passes roll better', cost: [7e3, 4e4, 2e5, 8e5], days: [2, 2, 3, 3] }, train: { name: 'Training ground', line: 'Everybody learns faster', cost: [9e3, 5e4, 25e4, 9e5], days: [3, 4, 5, 6] }, youth: { name: 'Youth house', line: 'More and better young players', cost: [8e3, 45e3, 22e4, 8e5], days: [3, 4, 5, 6] },
    doctor: { name: 'Doctor\'s room', line: 'Hurt players come back sooner', cost: [6e3, 38e3, 2e5], days: [2, 3, 4] }, food: { name: 'Food stall', line: 'Every visitor buys a snack', cost: [4e3, 3e4, 16e4], days: [1, 2, 3] }, shop: { name: 'Fan shop', line: 'Scarves and hats bring money', cost: [7e3, 42e3, 24e4], days: [2, 3, 4] }, lights: { name: 'Floodlights', line: 'Evening matches: more people come', cost: [12e3, 9e4], days: [2, 3] }, house: { name: 'Club house', line: 'The team feels at home: better mood', cost: [8e3, 5e4, 26e4], days: [2, 3, 4] } };
  const R = (S, ...tag) => N.rng(N.hash(S.seed, S.season, S.day, ...tag)), G = r => (r() + r() + r() - 1.5) * 2;
  const rate = (p, role) => M.rating(p.a, role || p.pos) - (role ? M.lost(p.pos, role) : 0), who = p => N.person(p.n), nm = p => who(p).f + ' ' + who(p).l;
  const get = (S, id) => { if (!S._m) S._m = new Map(S.pl.map(p => [p.id, p])); return S._m.get(id); }, squad = (S, c = 0) => S.pl.filter(p => p.c === c);
  const drop = (S, p) => { S.pl = S.pl.filter(q => q !== p); if (S._m) S._m.delete(p.id); }, add = (S, p) => { S.pl.push(p); if (S._m) S._m.set(p.id, p); return p; };
  const value = p => { const r = rate(p), up = Math.max(0, p.pot - r); return round(24000 * Math.pow(2, (r - 40) / 6) * (p.age <= 21 ? 1.25 : p.age <= 27 ? 1.1 : p.age <= 29 ? .85 : p.age <= 31 ? .5 : .22) * (1 + (p.age < 25 ? up * .045 : 0))); };
  const wage = p => round(230 * Math.pow(2, (rate(p) - 40) / 6.8 + Math.max(0, rate(p) - 52) / 30) * (p.ch === 6 ? 1.12 : 1));

  function make(S, r, o) {   // a new player around a level
    const id = S.nid++, pos = o.pos, age = o.age || 18 + Math.floor(r() * r() * 9 + r() * 7), lvl = o.lvl + G(r) * (o.wide || 3), t = TYPE[pos], a = t.map((v, k) => k === 8 && pos !== 'GK' ? 8 : v + G(r) * 6);
    const d = lvl - M.rating(a, pos), p = { id, n: N.hash(S.seed, 'p', id) % 1e7, c: o.c, pos, age, a: a.map((v, k) => k === 8 && pos !== 'GK' ? 8 : clamp(v + d, 4, 99)), pot: 0, fit: 88 + r() * 12, mood: 55 + r() * 20, ch: Math.floor(r() * 8), w: 0, y: S.season + Math.floor(r() * 3), hurt: 0, ban: 0, g: 0, as: 0, ap: 0, ms: 0, tg: 0, ta: 0, pal: -1, foe: -1, no: 0, since: S.season, idle: 0, cards: 0, list: 0 };
    p.pot = clamp(rate(p) + (age < 25 ? (25 - age) * (o.talent || 1) * (1.1 + G(r) * .55) : 0) * (p.ch === 5 ? 1.35 : 1) + r() * 2, rate(p), 96); p.w = wage(p); return p;
  }
  function numbers(S) { const used = new Set(), l = squad(S).sort((a, b) => a.since - b.since || a.id - b.id); for (const p of l) if (p.no && !used.has(p.no)) used.add(p.no); else p.no = 0; const like = { GK: [1, 12, 21], CB: [4, 5, 14, 15], FB: [2, 3, 13], CM: [6, 8, 10, 16, 18, 20], WG: [7, 11, 17, 19], ST: [9, 22, 23] }; for (const p of l) if (!p.no) { let k = like[p.pos].find(x => !used.has(x)); if (!k) for (k = 24; used.has(k); k++); p.no = k; used.add(k); } }
  function friends(S) { const l = squad(S), r = R(S, 'pals', l.length); for (const p of l) { if (p.pal >= 0 && !l.some(q => q.id === p.pal)) p.pal = -1; if (p.foe >= 0 && !l.some(q => q.id === p.foe)) p.foe = -1; } for (const p of l) if (p.pal < 0 && r() < .3) { const q = l[r() * l.length | 0]; if (q !== p && q.pal < 0 && q.id !== p.foe) { p.pal = q.id; q.pal = p.id; } } for (const p of l) if (p.foe < 0 && r() < .05) { const q = l[r() * l.length | 0]; if (q !== p && q.foe < 0 && q.id !== p.pal) { p.foe = q.id; q.foe = p.id; } } }

  // ---- a new career ----
  function start(o) {
    const S = { v: 1, seed: o.seed >>> 0, season: 1, day: 0, nid: 1, money: 45e3, trust: 60, fan: 60, fans: 420, clubs: [], pl: [], build: { south: 1, north: 0, west: 0, east: 0, grass: 0, train: 0, youth: 0, doctor: 0, food: 0, shop: 0, lights: 0, house: 0 }, job: null, price: 1, focus: 'all', hard: 1, extra: [], fname: '4-4-2', form: M.form('4-4-2'), plan: 'even', tac: { ...M.PLANS.even }, xi: [], bench: [], mail: [], log: [], hist: [], hall: [], rec: {}, led: {}, seen: {}, mk: [], spon: null, goal: null, cup: null, flags: {}, boss: o.boss || 'Boss', won: 0, played: 0 };
    const r = N.rng(N.hash(S.seed, 'world')), list = N.CLUBS.filter(c => c.code !== o.code).map((c, i) => [r(), i, c]).sort((a, b) => a[0] - b[0]).map(x => x[2]);
    for (let i = 0; i < 40; i++) {
      const lg = Math.floor(i / 10), me = i === 30, b = me ? o : list[i], k = i % 10, lvl = me ? 38.5 : LV[lg] + (4.5 - k) * 1.05 + G(r) * .6;
      S.clubs.push({ name: b.name, code: b.code, a: b.a, b: b.b, pat: b.pat, lg, lvl, money: round(INC[lg] * (3e4 + r() * 5e4)), fm: Object.keys(M.FORMS)[r() * 8 | 0], st: Object.keys(M.PLANS)[r() * 6 | 0], t: [0, 0, 0, 0, 0], last: '' });
    }
    S.clubs.unshift(...S.clubs.splice(30, 1));   // your club is always number 0
    S.clubs.forEach((c, i) => { for (const pos in NEED) for (let k = 0; k < (i ? NEED[pos] : NEED[pos] - (pos === 'CM' || pos === 'CB' ? 1 : 0)); k++) add(S, make(S, r, { c: i, pos, lvl: c.lvl - (k > 2 ? 4 : k > 1 ? 2.5 : 0) + (i ? 0 : .5) })); });
    for (const p of squad(S)) p.y = 1 + (p.id % 3); for (let i = 0; i < 26; i++) add(S, make(S, r, { c: -1, pos: Object.keys(NEED)[r() * 6 | 0], lvl: 37 + r() * 9 + (r() < .3 ? 10 : 0) }));
    const kid = squad(S).filter(p => p.pos !== 'GK').sort((a, b) => a.age - b.age)[0]; kid.age = 17; kid.pot = 74; kid.ch = 4;   // there's one big talent in the house
    friends(S); numbers(S); season(S); auto(S); shop(S); settle(S); return S;
  }
  function season(S) {   // fixtures, the cup, a clean table
    const r = R(S, 'season'); S.day = 0; S.order = [0, 1, 2, 3].map(l => S.clubs.map((c, i) => i).filter(i => S.clubs[i].lg === l).map(i => [r(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]));
    for (const c of S.clubs) { c.t = [0, 0, 0, 0, 0]; c.last = ''; } for (const p of S.pl) { p.g = p.as = p.ap = p.ms = p.cards = 0; p.ban = 0; }
    if (S.season === 1) { const o = S.order[3]; const weak = o.filter(i => i).sort((a, b) => S.clubs[a].lvl - S.clubs[b].lvl)[0]; S.clubs[weak].lvl = 29; for (const p of squad(S, weak)) for (let k = 0; k < (p.pos === 'GK' ? 9 : 8); k++) p.a[k] = Math.max(5, p.a[k] - 6); o.splice(o.indexOf(0), 1); o.unshift(0); o.splice(o.indexOf(weak), 1); o.push(weak); }
    S.res = {}; S.led = {}; S.cup = { r: 0, in: S.clubs.map((c, i) => i), pairs: [], out: -1 }; draw(S);
  }
  const pairs = (S, lg, rd) => { const o = S.order[lg], n = o.length, l = [], q = rd % (n - 1), rot = [o[0], ...o.slice(1).map((_, i) => o[1 + (i + q) % (n - 1)])]; for (let i = 0; i < n / 2; i++) { let h = rot[i], a = rot[n - 1 - i]; if ((i ? i + q : q) % 2) [h, a] = [a, h]; l.push(rd >= n - 1 ? [a, h] : [h, a]); } return l; };
  function draw(S) { const r = R(S, 'cup', S.cup.r), q = S.cup; let l = q.in.slice(); if (q.r === 0) { const low = l.slice().sort((a, b) => S.clubs[b].lg - S.clubs[a].lg || S.clubs[a].lvl - S.clubs[b].lvl || a - b).slice(0, 16); if (!low.includes(0) && S.clubs[0].lg === 3) low[15] = 0; q.wait = l.filter(i => !low.includes(i)); l = low; } else q.wait = []; l = l.map(i => [r(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]); q.pairs = []; for (let i = 0; i < l.length; i += 2) { const [a, b] = [l[i], l[i + 1]]; q.pairs.push(S.clubs[a].lg >= S.clubs[b].lg ? [a, b] : [b, a]); } }   // the smaller club plays at home
  const rounds = (S, d = S.day) => { let l = 0, c = 0; for (let i = 0; i < d; i++) CAL[i] === 'L' ? l++ : c++; return { l, c, k: CAL[d] }; };
  const table = (S, lg) => S.clubs.map((c, i) => ({ i, c, p: c.t[0] + c.t[1] + c.t[2], w: c.t[0], d: c.t[1], l: c.t[2], f: c.t[3], a: c.t[4], pts: c.t[0] * 3 + c.t[1] })).filter(x => x.c.lg === lg).sort((x, y) => y.pts - x.pts || (y.f - y.a) - (x.f - x.a) || y.f - x.f || x.i - y.i);
  const place = (S, i = 0) => table(S, S.clubs[i].lg).findIndex(x => x.i === i) + 1;
  function today(S, d = S.day) { const q = rounds(S, d); if (!q.k) return []; return q.k === 'L' ? [0, 1, 2, 3].flatMap(l => pairs(S, l, q.l).map(([h, a]) => ({ h, a, k: 'L', rd: q.l + 1 }))) : S.cup.pairs.map(([h, a]) => ({ h, a, k: 'C', rd: S.cup.r })); }
  function next(S) { const g = today(S).find(x => !x.h || !x.a); if (!g) return null; return { ...g, seed: N.hash(S.seed, S.season, S.day, 'game') % 1e9, ...sky(S), foe: g.h || g.a, home: !g.h, big: g.k === 'C' ? S.cup.r / 6 : S.day > 19 ? .5 : 0, final: g.k === 'C' && S.cup.r === 5, late: g.k === 'C' }; }
  function sky(S) { const r = R(S, 'sky')(), d = S.day / CAL.length; return { weather: d < .2 || d > .92 ? r < .3 ? 'hot' : r < .75 ? 'sun' : 'rain' : d > .42 && d < .7 ? r < .34 ? 'snow' : r < .6 ? 'rain' : r < .8 ? 'wind' : 'cloud' : r < .3 ? 'sun' : r < .55 ? 'cloud' : r < .85 ? 'rain' : 'wind' }; }

  // ---- teams ----
  const fine = p => !p.hurt && !p.ban;
  function side(S, i) {   // a club, ready for a match
    const l = squad(S, i), c = S.clubs[i], me = !i, form = me ? S.form : M.form(c.fm); const pl = l.map(p => ({ id: p.id, n: p.n, pos: p.pos, a: p.a, fit: p.fit, mood: me ? p.mood : 60, char: p.ch, out: !fine(p), pal: me && p.pal >= 0 ? l.findIndex(q => q.id === p.pal) : -1, no: p.no }));
    let xi, bench; if (me) { xi = S.xi.map(id => l.findIndex(p => p.id === id)); bench = S.bench.map(id => l.findIndex(p => p.id === id)).filter(x => x >= 0); } else ({ xi, bench } = M.pick(pl, form)); if (xi.some(x => x < 0)) { const k = M.pick(pl, form); xi = k.xi; bench = k.bench; }
    return { club: i, name: c.name, players: pl, xi, bench, form, tac: me ? S.tac : M.PLANS[c.st] };
  }
  const power = (S, i) => { const s = side(S, i); return s.xi.reduce((t, id, k) => t + (id < 0 ? 15 : rate(s.players[id], M.roleAt(s.form[k].x, s.form[k].y))), 0) / 11; };
  function auto(S, only) {   // the assistant picks: the best eleven, or just new people for those who can't play
    const l = squad(S), pl = l.map(p => ({ ...p, out: !fine(p) })); if (!only || S.xi.length < 11) { const k = M.pick(pl, S.form); S.xi = k.xi.map(i => i < 0 ? -1 : l[i].id); S.bench = k.bench.map(i => l[i].id); return []; }
    const news = [], ok = id => { const p = get(S, id); return p && p.c === 0 && fine(p); }; S.xi.forEach((id, k) => { if (ok(id)) return; const role = M.roleAt(S.form[k].x, S.form[k].y), q = l.filter(p => fine(p) && !S.xi.includes(p.id)).sort((a, b) => rate(b, role) - rate(a, role) || a.id - b.id)[0]; if (q) { news.push([id, q.id]); S.xi[k] = q.id; } });
    S.bench = S.bench.filter(id => ok(id) && !S.xi.includes(id)); const more = l.filter(p => fine(p) && !S.xi.includes(p.id) && !S.bench.includes(p.id)).sort((a, b) => (b.pos === 'GK') - (a.pos === 'GK') || rate(b) - rate(a)); if (!S.bench.some(id => get(S, id).pos === 'GK') && more[0] && more[0].pos === 'GK') S.bench.unshift(more.shift().id); for (const p of more) if (S.bench.length < 7 && p.pos !== 'GK') S.bench.push(p.id); S.bench.length = Math.min(7, S.bench.length); return news;
  }

  // ---- results ----
  const luck = (r, l) => { let k = 0, p = r(), t = Math.exp(-l); while (p > t && k < 9) { k++; p *= r(); } return k; };
  function quick(S, g) {   // a match nobody watches: only the result and who scored
    const r = R(S, 'q', g.h, g.a), d = power(S, g.h) - power(S, g.a) + 2.2, k = Math.pow(1.052, d), hg = luck(r, 1.33 * k), ag = luck(r, 1.33 / k), res = { h: g.h, a: g.a, hg, ag, k: g.k, ev: [], marks: null };
    [[g.h, hg, ag], [g.a, ag, hg]].forEach(([c, n, against], t) => { const s = side(S, c), men = s.xi.filter(i => i >= 0).map(i => get(S, s.players[i].id)), w = men.map(p => (p.pos === 'ST' ? 5 : p.pos === 'WG' ? 3 : p.pos === 'CM' ? 1.6 : p.pos === 'GK' ? 0 : .5) * p.a[3]), sum = w.reduce((x, y) => x + y, 0), one = () => { let x = r() * sum; return men[w.findIndex(v => (x -= v) < 0)] || men[10]; };
      for (let i = 0; i < n; i++) { const p = one(), q = one(); p.g++; p.tg++; if (q !== p) q.as++; res.ev.push([1 + Math.floor(r() * 90), 'goal', t, p.id, q !== p ? q.id : -1]); } for (const p of men) { p.ap++; p.ta++; p.ms += clamp(6.4 + (n - against) * .25 + G(r) * .5, 4, 9.5); p.fit = 60 + r() * 12; if (r() < .012) p.hurt = 1 + Math.floor(r() * r() * 7); } });
    res.ev.sort((a, b) => a[0] - b[0]); if (g.k === 'C' && hg === ag) res.pen = r() < .5 ? [4, 3] : [3, 5]; return res;
  }
  function played(S, g, m, pen) {   // a match from the engine -> the same small result
    const marks = m.marks(), res = { h: g.h, a: g.a, hg: m.teams[0].goals, ag: m.teams[1].goals, k: g.k, ev: m.ev.filter(e => e.res === 'goal' || e.card).map(e => [e.min, e.card || 'goal', e.t, m.teams[e.t].d.players[e.p].id, e.assist >= 0 && e.res ? m.teams[e.t].d.players[e.assist].id : -1]), pen };
    m.teams.forEach((T, t) => { for (const k of marks[t]) { const p = get(S, T.d.players[k.id].id); p.ap++; p.ta++; p.g += k.g; p.tg += k.g; p.as += k.as; p.ms += k.mark; p.last = k.mark; p.fit = k.e; p.idle = -1; if (k.hurt) p.hurt = Math.max(1, k.hurt - (T.d.club ? 0 : S.build.doctor * .7 | 0)); p.cards += k.yel === 1 ? 1 : 0; if (k.yel === 2) p.ban = 2; else if (k.yel === 1 && p.cards % 4 === 0) p.ban = 2; } }); return res;
  }
  function note(S, x) {   // write a result into the table
    const H = S.clubs[x.h], A = S.clubs[x.a], w = x.hg > x.ag ? 0 : x.hg < x.ag ? 2 : 1; if (x.k === 'L') { H.t[w]++; A.t[2 - w]++; H.t[3] += x.hg; H.t[4] += x.ag; A.t[3] += x.ag; A.t[4] += x.hg; } H.last = (H.last + 'wdl'[w]).slice(-5); A.last = (A.last + 'ldw'[w]).slice(-5);
  }

  // ---- money ----
  const pay = (S, n, why) => { S.money += n; S.led[why] = (S.led[why] || 0) + n; };
  const seats = S => 150 + ['south', 'north', 'west', 'east'].reduce((s, k) => s + BUILD[k].seats.slice(0, S.build[k]).reduce((a, b) => a + b, 0), 0);
  const PRICE = [[.7, 'Cheap', 1.18], [1, 'Normal', 1], [1.4, 'Expensive', .76]], TICKET = [22, 14, 9.5, 6.5];
  function crowd(S, g) { const c = S.clubs[0], f = S.clubs[g.foe !== undefined ? g.foe : g.a], pl = place(S), r = R(S, 'crowd')(); return Math.min(seats(S), Math.round(S.fans * (.5 + S.fan / 170 + (6 - pl) * .02 + (c.lg - f.lg) * .22 + (g.k === 'C' ? .1 : 0) + S.build.lights * .06 + r * .12) * PRICE[S.price][2] * (g.weather === 'rain' || g.weather === 'snow' ? .9 : 1))); }
  function income(S, g) { const n = crowd(S, g), t = TICKET[S.clubs[0].lg] * PRICE[S.price][0]; pay(S, Math.round(n * t), 'Tickets'); if (S.build.food || S.build.shop) pay(S, Math.round(n * (S.build.food * 1.1 + S.build.shop * 1.5) * [2, 1.6, 1.3, 1][S.clubs[0].lg]), 'Food and shop'); return n; }

  // ---- players change ----
  const grow = (p, d, focus) => { const w = [], role = p.pos; let s = 0; for (let k = 0; k < 9; k++) { w[k] = k === 8 && role !== 'GK' ? 0 : (focus && focus.includes(k) ? 3 : 1) * (role === 'GK' && k === 8 ? 2 : 1); s += w[k] * (M.rating([0, 1, 2, 3, 4, 5, 6, 7, 8].map(j => j === k ? 1 : 0), role)); } for (let k = 0; k < 9; k++) if (w[k]) p.a[k] = clamp(p.a[k] + d * w[k] / s, 4, 99); };
  const yearly = age => age <= 18 ? 5.5 : age <= 21 ? 4.2 : age <= 24 ? 2.6 : age <= 28 ? .8 : age <= 30 ? -.3 : age === 31 ? -1.4 : age === 32 ? -2.4 : -3.6;
  function learn(S, p, r) {   // what one day of training does to one of your players
    const y = yearly(p.age), gap = clamp((p.pot - rate(p)) / 9, 0, 1.15), f = TRAIN[S.focus][1]; let d = y > 0 ? y * gap * (.45 + .6 * Math.min(1, p.ap / 8)) * (.72 + .17 * S.build.train) * [.72, 1, 1.25][S.hard] * (p.ch === 4 ? 1.25 : p.ch === 5 ? .85 : 1) * (S.extra.includes(p.id) ? 1.5 : 1) * (p.hurt || f === null ? .25 : 1) * (.8 + r() * .4) : y * (1 - .06 * S.build.train); grow(p, d / CAL.length, f || []);
    if (y <= 0 && f && f.length) grow(p, .012, f);
  }
  const daily = S => {
    const r = R(S, 'day'), l = squad(S), form = S.clubs[0].last, ups = (form.match(/w/g) || []).length - (form.match(/l/g) || []).length, best = l.map(p => rate(p)).sort((a, b) => b - a)[10] || 0, joke = l.filter(p => p.ch === 2).length;
    for (const p of l) {
      learn(S, p, r); p.idle++; if (p.hurt) { p.hurt--; p.fit = Math.min(p.fit, 80); if (S.build.doctor > 1 && p.hurt && r() < .2) p.hurt--; } if (p.ban) p.ban--;
      p.fit = clamp(p.fit + 38 + p.a[6] * .13 + TRAIN[S.focus][2] - [-3, 2, 13][S.hard] - (S.extra.includes(p.id) ? 4 : 0) - Math.max(0, p.age - 31) * 1.5, 10, 100); if (S.hard === 2 && !p.hurt && r() < .006) p.hurt = 1;
      const want = rate(p) > best - 1 && p.age > 19, goal = 58 + ups * 3 + S.build.house * 4 + Math.min(2, joke) * 2 + (S.focus === 'rest' ? 8 : 0) - (S.hard === 2 ? 6 : 0) + (p.idle > 2 && want ? -(p.idle * 3 + (p.ch === 6 ? 10 : 0)) : p.idle < 1 ? 5 : 0) + (p.pal >= 0 ? 4 : 0) - (p.foe >= 0 ? 6 : 0) + (p.w < wage(p) * .72 ? -9 : 0); p.mood = clamp(p.mood + clamp((goal - p.mood) * .22, -7, 6) + G(r), 2, 99);
    }
    pay(S, -l.reduce((s, p) => s + p.w, 0), 'Wages'); const lg = S.clubs[0].lg; pay(S, Math.round(1150 * INC[lg]), 'League'); if (S.spon) { pay(S, S.spon.day, 'Sponsor'); if (S.spon.win && form.slice(-1) === 'w') pay(S, S.spon.win, 'Sponsor'); } pay(S, -Math.round(Object.values(S.build).reduce((s, v) => s + v * v * v * 9 + v * 8, 0) * [8, 3, 1.5, 1][S.clubs[0].lg]), 'Care of the ground');
    if (S.job && --S.job.left <= 0) { S.build[S.job.k]++; S.news.push(['build', S.job.k]); S.job = null; }
    const f = S.fans, seat = seats(S), top = [26000, 8500, 2600, 850][lg] * (.6 + S.fan / 125); S.fans = Math.round(clamp(f + (top - f) * .028 + ups * f * .004, 200, 60000)); S.fan = clamp(S.fan + (55 - S.fan) * .03 + (S.price === 0 ? .7 : S.price === 2 ? -1.1 : 0), 5, 99); void seat;
    if (S.money < 0) { S.red = (S.red || 0) + 1; if (S.red === 1) S.news.push(['red']); if (S.red >= 4) { S.red = 0; rescue(S); } } else S.red = 0;
  };
  function rescue(S) {   // no dead end: the town helps, but it costs the best paid player and some trust
    const l = squad(S).filter(p => p.pos !== 'GK' || squad(S).filter(q => q.pos === 'GK').length > 1).sort((a, b) => b.w - a.w), p = l.length > 14 ? l[0] : null; if (p) { const v = value(p); leave(S, p); pay(S, Math.round(v * .7), 'Transfers'); }
    if (S.money < 5000) pay(S, Math.round(5000 * INC[S.clubs[0].lg] - S.money), 'Help from the town'); S.trust = clamp(S.trust - 12, 5, 99); S.news.push(['rescue', p ? p.n : -1]);
  }
  function leave(S, p, to = -1) { if (p.c === 0 && p.ta >= 25) { S.hall.push({ n: p.n, pos: p.pos, ap: p.ta, g: p.tg, from: p.since, to: S.season }); S.hall.sort((a, b) => b.ap + b.g * 2 - a.ap - a.g * 2); S.hall.length = Math.min(24, S.hall.length); } p.c = to; p.pal = p.foe = -1; p.tg = p.ta = 0; p.list = 0; p.no = 0; S.xi = S.xi.map(i => i === p.id ? -1 : i); S.bench = S.bench.filter(i => i !== p.id); S.extra = S.extra.filter(i => i !== p.id); S.mk = S.mk.filter(x => x.p !== p.id); }
  function join(S, p, w, years) { leave(S, p); p.c = 0; p.w = w; p.y = S.season + years - 1; p.since = S.season; p.idle = 0; p.mood = Math.max(p.mood, 66); numbers(S); friends(S); }

  // ---- the market ----
  function shop(S) {   // who can be bought right now
    const r = R(S, 'shop'), mine = power(S, 0); S.mk = S.mk.filter(x => { const p = get(S, x.p); return p && p.c !== 0 && r() < .72; }); const all = S.pl.filter(p => p.c !== 0 && !S.mk.some(x => x.p === p.id)).map(p => [Math.abs(rate(p) - mine - 2) + r() * 9 + (p.c < 0 ? -4 : 0), p]).sort((a, b) => a[0] - b[0]);
    const cnt = {}; for (const x of S.mk) { const q = get(S, x.p).pos; cnt[q] = (cnt[q] || 0) + 1; } for (const [, p] of all) { if (S.mk.length >= 24) break; if ((cnt[p.pos] || 0) >= 5) continue; cnt[p.pos] = (cnt[p.pos] || 0) + 1; S.mk.push({ p: p.id, ask: p.c < 0 ? 0 : round(value(p) * (.82 + r() * .55)) }); }
    while (S.pl.filter(p => p.c < 0).length < 26) add(S, make(S, r, { c: -1, pos: Object.keys(NEED)[r() * 6 | 0], lvl: Math.min(mine - 1, LV[S.clubs[0].lg] - 1) + G(r) * 3.5 }));
  }
  const open = S => S.day <= 17;   // the last days belong to the league
  const ask = (S, p) => { const x = S.mk.find(q => q.p === p.id); return x ? round(x.ask * (1 + rich(S) * .4)) : p.c < 0 ? 0 : round(value(p) * 1.45 * (1 + rich(S) * .4)); };
  function offer(S, p, n, deal) {   // haggling with a club. deal: { ask, left, mood } lives as long as the talk
    if (n >= deal.ask * .985) return { ok: true }; const low = deal.min || (deal.min = deal.ask * (.76 + N.rng(N.hash(S.seed, S.season, S.day, p.id, 'min'))() * .17)); if (n >= low) { if (n >= low * 1.04 || deal.left < 2) return { ok: true }; }
    deal.left--; if (n < deal.ask * .5) deal.left--; if (deal.left <= 0) return { end: true }; deal.ask = round(Math.max(low * 1.02, deal.ask - (deal.ask - Math.max(n, low)) * (n < deal.ask * .5 ? .08 : .45))); return { ask: deal.ask, far: n < low * .8 };
  }
  const WELCOME = [15e5, 5e5, 15e4];   // ✏️ EDIT: money for a club that goes up into league 1, 2 or 3, so it can stay there
  const rich = S => clamp(S.money / (INC[S.clubs[0].lg] * 9e5) - .15, 0, 1);   // the others can count, too: a rich club pays more
  const fee = p => round(value(p) * .22);   // a player without a club gets some money for signing
  const wants = (S, p, years) => round(wage(p) * (1 + rich(S) * .7) * (p.c === 0 ? 1.04 - (p.mood - 60) * .003 : 1.1 + (p.c < 0 ? .06 : 0) + Math.max(0, S.clubs[0].lg - (p.c > 0 ? S.clubs[p.c].lg : 3)) * .3) * (p.age < 24 ? 1 + (years - 1) * .05 : p.age > 30 ? 1.06 - (years - 1) * .04 : 1) * (p.pot - rate(p) > 8 ? 1.08 : 1));
  function bids(S, r) {   // other clubs would like to have your people
    if (!open(S)) return; const l = squad(S); if (l.length < 15) return; for (const p of l) { const v = value(p); if (r() < (p.list ? .3 : p.mood < 30 ? .05 : .008) * (p.age > 31 ? .4 : 1)) { const lg = clamp(S.clubs[0].lg - (r() < .5 ? 1 : 0), 0, 3), price = round(v * (p.since === S.season ? .55 : 1) * (p.list ? .72 + r() * .4 : .95 + r() * .5)), cl = S.clubs.map((c, i) => i).filter(i => i && S.clubs[i].lg === lg && S.clubs[i].money > price * .8); if (!cl.length) continue; return { p: p.id, c: cl[r() * cl.length | 0], n: price }; } } return null;
  }

  // ---- a day ends ----
  function finish(S, res) {   // res: your result (or nothing on a day without a match). Everybody else plays, everything moves on one day
    S.news = []; const g = next(S), all = today(S), out = []; for (const x of all) { const y = res && x.h === res.h && x.a === res.a ? res : quick(S, x); out.push(y); note(S, y); }
    const mine = out.find(x => !x.h || !x.a); S.res[S.day] = out.map(x => [x.h, x.a, x.hg, x.ag, x.pen ? x.pen[0] - x.pen[1] : 0]);
    if (all.length && all[0].k === 'C') { const q = S.cup, win = out.map(x => (x.hg - x.ag || x.pen[0] - x.pen[1]) > 0 ? x.h : x.a); if (mine) { if (win.includes(0)) { pay(S, CUPPAY[q.r] * 1000, 'Cup'); S.fan = clamp(S.fan + 3, 0, 99); if (q.r === 5) { S.cups = (S.cups || 0) + 1; S.news.push(['cup']); } } else q.out = q.r; } q.in = [...win, ...q.wait]; q.r++; if (q.in.length > 1) draw(S); else { q.pairs = []; q.won = q.in[0]; } }
    if (mine) {
      const us = mine.h ? mine.ag : mine.hg, them = mine.h ? mine.hg : mine.ag, d = us - them || (mine.pen ? (mine.pen[0] - mine.pen[1]) * (mine.h ? -1 : 1) * .1 : 0); S.played++; if (d > 0) S.won++;
      if (!mine.h && !(g && g.final)) { const n = S.crowd = income(S, g); if (!S.rec.crowd || n > S.rec.crowd[0]) S.rec.crowd = [n, mine.a, S.season]; } else S.crowd = 0; S.fan = clamp(S.fan + (d > 0 ? 2.2 : d < 0 ? -1.8 : .1), 5, 99); S.trust = clamp(S.trust + (d > 0 ? .9 : d < 0 ? -.8 : 0), 5, 99);
      if (d > 0 && (!S.rec.win || us - them > S.rec.win[0] - S.rec.win[1] || (us - them === S.rec.win[0] - S.rec.win[1] && us > S.rec.win[0]))) S.rec.win = [us, them, mine.h || mine.a, S.season]; if (d < 0 && (!S.rec.loss || them - us > S.rec.loss[1] - S.rec.loss[0])) S.rec.loss = [us, them, mine.h || mine.a, S.season];
    }
    for (const p of S.pl) if (p.c !== 0) { p.fit = Math.min(100, p.fit + 32); if (p.hurt) p.hurt--; if (p.ban) p.ban--; } daily(S); S.day++; if (S.day % 2 === 0) shop(S); const b = bids(S, R(S, 'bid')); if (b) S.news.push(['bid', b]); auto(S, true); settle(S); return { out, mine };
  }
  // days without a match of yours go by alone
  const skip = S => { let n = 0; while (S.day < CAL.length && !next(S)) { const keep = S.news || []; finish(S); S.news = [...keep, ...S.news]; n++; } return n; };

  // ---- a season ends ----
  const target = S => { const l = S.clubs.map((c, i) => [i ? power(S, i) : power(S, 0), i]).filter(x => S.clubs[x[1]].lg === S.clubs[0].lg).sort((a, b) => b[0] - a[0]); return l.findIndex(x => x[1] === 0) + 1; };
  const prize = (S, pl, lg) => Math.round(INC[lg] * (46 - 4 * pl)) * 1000;
  function endSeason(S) {
    const lg0 = S.clubs[0].lg, tabs = [0, 1, 2, 3].map(l => table(S, l)), pos = tabs[lg0].findIndex(x => x.i === 0) + 1, r = R(S, 'end'), me = tabs[lg0][pos - 1], sum = { season: S.season, lg: lg0, pos, pts: me.pts, f: me.f, a: me.a, prize: prize(S, pos, lg0), cup: S.cup.won === 0 ? 6 : S.cup.out, champs: tabs.map(t => t[0].i), up: false, down: false, gone: [], old: [], kids: [], led: { ...S.led } };
    const men = squad(S), top = men.slice().sort((a, b) => b.g - a.g || b.as - a.as)[0], star = men.filter(p => p.ap > 7).sort((a, b) => b.ms / b.ap - a.ms / a.ap)[0]; if (top) sum.top = [top.n, top.g]; if (star) sum.star = [star.n, Math.round(star.ms / star.ap * 10) / 10]; if (top && (!S.rec.goals || top.g > S.rec.goals[1])) S.rec.goals = [top.n, top.g, S.season]; if (!S.rec.pts || me.pts > S.rec.pts[0]) S.rec.pts = [me.pts, S.season, lg0];
    pay(S, sum.prize, 'Prize money'); const plenty = S.money - INC[lg0] * 1e6; if (plenty > 0) pay(S, -Math.round(plenty * .25), 'Shared with small clubs');   // nobody gets endlessly rich
    if (S.goal) { sum.goal = pos <= S.goal.pos; S.trust = clamp(S.trust + (sum.goal ? 10 + S.goal.k * 5 : -8 - S.goal.k * 5), 5, 99); if (sum.goal) pay(S, S.goal.pay, 'Prize money'); } sum.led = { ...S.led };
    for (let l = 0; l < 4; l++) { const t = tabs[l]; if (l) for (const x of t.slice(0, 2)) { x.c.lg = l - 1; if (!x.i) (sum.up = true, sum.welcome = WELCOME[lg0 - 1], pay(S, sum.welcome, 'Welcome money')); } if (l < 3) for (const x of t.slice(-2)) { x.c.lg = l + 1; if (!x.i) sum.down = true; } t.forEach((x, k) => { if (x.i) x.c.lvl = clamp(x.c.lvl * .72 + (LV[x.c.lg] + (4.5 - k) * .9 * (x.c.lg === l ? 1 : -.6)) * .28 + G(r) * 1.3, LV[x.c.lg] - 7, LV[x.c.lg] + 7); }); }
    if (sum.up) { S.fan = clamp(S.fan + 15, 0, 99); S.trust = clamp(S.trust + 12, 0, 99); S.fans = Math.round(S.fans * 1.25); } if (sum.down) { S.fan = clamp(S.fan - 15, 5, 99); S.trust = clamp(S.trust - 10, 5, 99); }
    S.hist.push([S.season, lg0, pos, me.pts, sum.cup, sum.up ? 1 : sum.down ? -1 : 0, top ? top.n : 0, top ? top.g : 0]); S.season++; S.day = 0; S.goal = null; S.job = S.job && S.job.left > 6 ? S.job : S.job; if (S.job) { S.build[S.job.k]++; sum.built = S.job.k; S.job = null; }
    // everybody gets a year older
    for (const p of S.pl.slice()) { p.age++; p.fit = 92 + r() * 8; p.hurt = Math.max(0, p.hurt - 5); if (p.c !== 0) { const y = yearly(p.age - 1), gap = clamp((p.pot - rate(p)) / 9, 0, 1.15); grow(p, (y > 0 ? y * gap * (.55 + r() * .5) : y * (.7 + r() * .6)), []); } if (p.age > 32 && r() < (p.age - 32) * .22) { if (p.c === 0) { sum.old.push(p.n); leave(S, p); } drop(S, p); } else if (p.c === 0 && p.y < S.season) { sum.gone.push(p.n); leave(S, p); } else if (p.c < 0 && r() < .35) drop(S, p); }
    if (squad(S).length < 14) fill(S, 0, r, 33); for (let i = 1; i < 40; i++) fill(S, i, r); friends(S); numbers(S); season(S); S.spon = S.spon && S.spon.end >= S.season ? S.spon : null; auto(S); shop(S); S.sum = sum; settle(S); return sum;
  }
  function fill(S, i, r, lvl) {   // computer clubs keep themselves at their level
    const c = S.clubs[i], L = lvl || c.lvl; let l = squad(S, i); if (i) { const best = l.slice().sort((a, b) => rate(b) - rate(a)), avg = best.slice(0, 13).reduce((s, p) => s + rate(p), 0) / Math.max(1, Math.min(13, best.length)); let n = avg > L + 2 ? 3 : avg > L + .8 ? 1 : 0; for (const p of best) if (n && p.pos !== 'GK') { p.c = -1; n--; } n = avg < L - 2 ? 5 : avg < L - .5 ? 3 : 1; for (const p of best.slice().reverse()) if (n-- > 0) { p.c = -1; if (rate(p) < L - 7) drop(S, p); } l = squad(S, i); }
    for (const pos in NEED) { let have = l.filter(p => p.pos === pos).length; while (have < NEED[pos] - (i ? 0 : 1)) { const free = i ? S.pl.filter(p => p.c < 0 && p.pos === pos && p.age < 31 && Math.abs(rate(p) - L - .5) < 3)[0] : null; if (free) { free.c = i; } else add(S, make(S, r, { c: i, pos, lvl: L + (i ? .8 : 0), age: 18 + Math.floor(r() * 10) })); have++; } }
    if (i) { const pays = squad(S, i).reduce((s, p) => s + p.w, 0) * 24; c.money = round(clamp(c.money * .8 + INC[c.lg] * 13e4 - pays * .9, INC[c.lg] * 5e3, INC[c.lg] * 16e4)); if (r() < .3) c.st = Object.keys(M.PLANS)[r() * 7 | 0]; if (r() < .25) c.fm = Object.keys(M.FORMS)[r() * 8 | 0]; for (const p of squad(S, i)) { p.w = wage(p); p.tg = p.ta = 0; } }
  }
  function kids(S, r) { const lv = S.build.youth, n = 2 + (lv > 1) + (lv > 3), base = 26 + lv * 3 + (3 - S.clubs[0].lg) * 4.5; return Array.from({ length: n }, () => { const p = make(S, r, { c: -2, pos: Object.keys(NEED)[r() * 6 | 0], lvl: base, age: 16 + (r() < .4), talent: 1.5 + lv * .28, wide: 3 }); p.pot = clamp(p.pot + 8, 0, 95); return p; }); }

  // ---- saving: every player is one short list of numbers ----
  const KEYS = ['id', 'n', 'c', 'pos', 'age', 'pot', 'fit', 'ch', 'y', 'hurt', 'ban', 'g', 'as', 'ap', 'ms', 'cards'], MORE = ['mood', 'w', 'tg', 'ta', 'pal', 'foe', 'no', 'since', 'idle', 'list', 'last'], PK = Object.keys(POS);
  const settle = S => { for (const p of S.pl) { for (let k = 0; k < 9; k++) p.a[k] = Math.round(p.a[k] * 100) / 100; for (const k of ['pot', 'fit', 'mood', 'ms']) p[k] = Math.round(p[k] * 10) / 10; if (p.c !== 0) Object.assign(p, { mood: 60, tg: 0, ta: 0, pal: -1, foe: -1, no: 0, since: 0, idle: 0, list: 0, last: 0, w: wage(p) }); } };
  const pack = S => { settle(S); const o = {}; for (const k in S) if (k[0] !== '_' && k !== 'pl') o[k] = S[k]; o.pl = S.pl.map(p => [p.a.map(v => Math.round(v * 100).toString(36).padStart(3, '0')).join(''), ...KEYS.map(k => k === 'pos' ? PK.indexOf(p.pos) : p[k] || 0), ...(p.c === 0 ? MORE.map(k => p[k] || 0) : [])]); return JSON.stringify(o); };
  const unpack = t => { const o = typeof t === 'string' ? JSON.parse(t) : t; if (!o || o.v !== 1 || !Array.isArray(o.pl) || !Array.isArray(o.clubs) || o.clubs.length !== 40) return null; o.pl = o.pl.map(l => { const p = { a: l[0].match(/.../g).map(x => parseInt(x, 36) / 100) }; KEYS.forEach((k, i) => { p[k] = l[i + 1]; }); MORE.forEach((k, i) => { p[k] = l[i + 1 + KEYS.length] || 0; }); p.pos = PK[p.pos]; if (p.c !== 0) { p.pal = p.foe = -1; } return p; }); settle(o); return o; };
  const W = { ATT, POS, NEED, CHAR, TRAIN, LV, INC, CAL, CUPNAME, CUPPAY, BUILD, PRICE, TICKET, R, G, rate, value, wage, nm, who, get, squad, add, drop, make, start, pairs, rounds, table, place, today, next, side, power, auto, fine, quick, played, finish, skip, endSeason, target, prize, kids, settle, shop, open, ask, offer, wants, leave, join, pay, seats, crowd, rescue, rich, fee, numbers, friends, pack, unpack, clamp, round, season };
  if (node) module.exports = W; else root.WORLD = W;
})(typeof window !== 'undefined' ? window : globalThis);
