'use strict';
/* Pocket Brigade: the rules of a whole adventure: map, rewards, camps, traders, strange places. Plain data again (R), runs in Node too. */
globalThis.PB = globalThis.PB || {};
{
  const PB = globalThis.PB, { rnd, pick, shuffle, CARDS } = PB, G = PB.GADGETS;
  const ri = (R, a, b) => a + Math.floor(rnd(R) * (b - a + 1));
  const mod = PB.mod = (R, k) => { let n = 0; for (const id of R.gad) for (const o of G[id].fx) if (o.op === 'mod' && o.arg === k) n += o.n; return n; };
  const ROWS = PB.ROWS = 10, COLS = 4;

  /* ---------- the map: paths from the bottom to the boss ---------- */
  function makeMap(R) {
    const rows = Array.from({ length: ROWS }, () => ({})), starts = shuffle(R, [0, 1, 2, 3]);
    for (let p = 0; p < 4; p++) { let c = starts[p % 3];
      for (let r = 0; r < ROWS - 1; r++) {
        const n = rows[r][c] = rows[r][c] || { c, to: [] }; if (r === ROWS - 2) { n.to = [0]; break; }
        const can = [c - 1, c, c + 1].filter(x => x >= 0 && x < COLS && !(x !== c && rows[r][x] && rows[r][x].to.includes(c))), t = pick(R, can);
        if (!n.to.includes(t)) n.to.push(t); c = t;
      } }
    rows[ROWS - 1][0] = { c: 0, k: 'boss', to: [] };
    const from = (r, c) => Object.values(rows[r - 1] || {}).filter(n => n.to.includes(c)).map(n => n.k);
    for (let r = 0; r < ROWS - 1; r++) for (const n of Object.values(rows[r])) {
      if (r === 0) n.k = 'fight'; else if (r === 4) n.k = 'cache'; else if (r === ROWS - 2) n.k = 'camp';
      else { const before = from(r, n.c); do { const x = rnd(R); n.k = x < .42 ? 'fight' : x < .66 ? 'event' : x < .8 ? 'elite' : x < .9 ? 'shop' : 'camp'; } while ((n.k !== 'fight' && n.k !== 'event' && before.includes(n.k)) || (r < 3 && (n.k === 'elite' || n.k === 'camp')) || (r === 1 && n.k === 'shop') || (r === ROWS - 3 && n.k === 'camp')); }
    }
    return rows.map(o => Object.values(o).sort((a, b) => a.c - b.c));
  }
  PB.nodes = R => R.row < 0 ? R.map[0].map(n => n.c) : R.row < ROWS - 1 ? R.map[R.row].find(n => n.c === R.col).to.slice().sort() : [];

  /* ---------- start ---------- */
  // o: who, seed, step, lock (cards not found yet), lockG (gadgets not found yet), tw (twists), daily, first (the very first adventure)
  PB.newRun = o => {
    const h = PB.HEROES[o.who], hp = Math.round(h.hp * (o.step >= 11 ? .88 : 1));
    const R = { v: 1, r: PB.hash(o.seed, 'run'), seed: o.seed, who: o.who, step: o.step || 0, lock: o.lock || [], lockG: o.lockG || [], daily: o.daily || '', first: o.first ? 1 : 0, hp, max: hp, bolts: 60, deck: [], gad: [], bag: [], area: 0, row: -1, col: 0, steps: 0, boss: [], room: { k: 'map' }, todo: [], F: null, gone: [], got: [], fights: 0, pity: 0, cuts: 0, over: '', st: { fights: 0, elites: 0, bosses: 0, turns: 0, cards: 0, big: 0, dealt: 0, over: 0, foes: {} } };
    for (const w of h.deck.split(' ')) { const [c, n] = w.split('*'); for (let i = 0; i < (n || 1); i++) R.deck.push({ c, u: 0 }); }
    if (R.step >= 7) R.deck.push({ c: 'old-wound', u: 0 });
    R.boss = PB.AREAS.map(a => pick(R, a.boss)); R.map = makeMap(R); R.nEv = shuffle(R, PB.EVENTS.map(e => e.id));
    gain(R, h.gad); for (const t of o.tw || []) gain(R, t); return R;
  };
  // how strong enemies are in this fight. ✏️ EDIT: easier or harder
  PB.tune = (R, kind) => { const s = R.step, e = kind === 'elite', b = kind === 'boss'; let hm = .92, dm = .86, fp = mod(R, 'foepower');
    if (s >= 1) hm += .07; if (s >= 2 && e) dm += .12; if (s >= 4 && b) hm += .08; if (s >= 6) dm += .06; if (s >= 8 && e) hm += .15; if (s >= 10 && b) dm += .08; if (s >= 12) hm += .05; if (s >= 14) dm += .05; if (s >= 15 && (e || b)) fp += 1;
    hm *= 1 + mod(R, 'foehp') / 100; return { hm, dm, fp }; };
  const pay = PB.pay = (R, n) => { if (n > 0 && mod(R, 'nobolts')) return 0; if (n > 0) n = Math.round(n * (1 + mod(R, 'bolts') / 100) * (R.step >= 3 ? .8 : 1)); R.bolts = Math.max(0, R.bolts + n); return n; };
  const bagSize = PB.bagSize = R => 3 + mod(R, 'bag');
  const heal = (R, n) => { R.hp = Math.min(R.max, R.hp + n); };

  /* ---------- cards and gadgets you get ---------- */
  function someCards(R, n, odds) {   // odds: [special, rare]
    const pool = PB.pool(R.who, R.lock).filter(d => d.rar !== 'b'), out = [];
    while (out.length < n) { let x = rnd(R), rar = x < odds[1] + R.pity ? 'r' : x < odds[1] + R.pity + odds[0] ? 'u' : 'c'; R.pity = rar === 'r' ? -.03 : R.pity + .008;
      const own = rnd(R) < .74, l = pool.filter(d => d.rar === rar && (d.who === R.who) === own && !out.some(c => c.c === d.id)); if (!l.length) continue;
      out.push({ c: pick(R, l).id, u: rnd(R) < [0, .16, .32][R.area] * (R.step >= 13 ? .5 : 1) ? 1 : 0 }); }
    return out;
  }
  PB.rares = (R, n) => someCards(R, n, [0, 1]);
  function newGadget(R, rar) {
    const have = R.gad.concat(R.gone), l = Object.values(G).filter(g => !have.includes(g.id) && !R.lockG.includes(g.id) && (g.who === 'all' || g.who === R.who) && (rar === 'b' ? g.rar === 'b' : 'cur'.includes(g.rar)));
    if (rar === 'b') return l.length ? pick(R, l).id : null; const x = rnd(R), want = x < .5 ? 'c' : x < .84 ? 'u' : 'r', m = l.filter(g => g.rar === want), id = m.length ? pick(R, m).id : l.length ? pick(R, l).id : null; if (id) R.gone.push(id); return id;
  }
  const gain = PB.gain = (R, id) => {
    if (!id) return; R.gad.push(id);
    for (const o of G[id].fx) if (o.op === 'get') { const n = o.n;
      if (o.arg === 'maxhp') { R.max += n; R.hp += n; } else if (o.arg === 'losehp') { R.max -= n; R.hp = Math.min(R.hp, R.max); } else if (o.arg === 'bolts') R.bolts += n; else if (o.arg === 'upgrade') PB.upRandom(R, n); else if (o.arg === 'remove') R.todo.push({ k: 'remove', n }); else if (o.arg === 'scrap') for (let i = 0; i < n; i++) R.deck.push({ c: 'old-wound', u: 0 });
      else if (o.arg === 'supply') for (let i = 0; i < n; i++) stock(R, pick(R, Object.keys(PB.SUPPLIES))); else if (o.arg === 'cards') R.deck.push(...someCards(R, n, [.5, .2])); }
  };
  const stock = PB.stock = (R, id) => { if (R.bag.length >= bagSize(R)) return false; R.bag.push(id); return true; };
  const canUp = PB.canUp = c => !c.u && CARDS[c.c].type !== 'J';
  PB.upRandom = (R, n) => { const l = shuffle(R, R.deck.filter(canUp)).slice(0, n); l.forEach(c => { c.u = 1; }); return l; };

  /* ---------- walking ---------- */
  PB.go = (R, col) => {
    R.row++; R.col = col; R.steps++; let k = R.map[R.row].find(n => n.c === col).k;
    if (k === 'event') { heal(R, mod(R, 'evade')); const x = rnd(R); if (x < .1) k = 'fight'; else if (x < .15) k = 'shop'; else if (x < .2) k = 'cache'; }
    enter(R, k);
  };
  function enter(R, k) {
    if (k === 'fight' || k === 'elite' || k === 'boss') return startFight(R, k);
    if (k === 'event') { const id = R.nEv.shift(); R.nEv.push(id); R.room = { k, id }; }
    else if (k === 'camp') R.room = { k }; else if (k === 'cache') R.room = { k, gad: newGadget(R), bolts: ri(R, 18, 30) };
    else if (k === 'shop') { const sale = (1 - mod(R, 'shop') / 100) * (R.step >= 9 ? 1.2 : 1), cost = n => Math.round(n * sale * (.92 + rnd(R) * .16)), P = { c: 42, u: 66, r: 120 }, items = [];
      for (const c of someCards(R, 5, [.42, .16])) items.push({ t: 'card', c, cost: cost(P[CARDS[c.c].rar] + (c.u ? 18 : 0)) });
      for (let i = 0; i < 3; i++) { const g = newGadget(R); if (g) items.push({ t: 'gad', g, cost: cost({ c: 120, u: 165, r: 210 }[G[g].rar]) }); }
      for (let i = 0; i < 2; i++) items.push({ t: 'sup', s: pick(R, Object.keys(PB.SUPPLIES)), cost: cost(38) });
      R.room = { k, items, cut: Math.round((60 + 25 * R.cuts) * sale) }; }
  }
  function startFight(R, kind) {
    const a = PB.AREAS[R.area]; let g; if (kind === 'boss') g = [R.boss[R.area]];
    else { const l = kind === 'elite' ? a.elite : R.fights < 2 ? a.easy : a.hard; do g = pick(R, l); while (l.length > 1 && R.last === g.join()); R.last = g.join(); }
    if (kind === 'fight') R.fights++; if (R.first && R.steps === 1) g = ['scrap-rat'];
    const t = PB.tune(R, kind); R.room = { k: 'fight', kind };
    R.F = PB.fight({ who: R.who, hp: R.hp, max: R.max, deck: R.deck, gad: R.gad, lock: R.lock, hm: t.hm, dm: t.dm, foePower: t.fp, revived: R.revived }, g, PB.hash(R.seed, R.area, R.row, R.col, kind));
  }
  // after a fight: count, and what you can take
  PB.finish = R => {
    const F = R.F, S = R.st, kind = R.room.kind; S.turns += F.turn; S.cards += F.cnt.played; S.dealt += F.cnt.dealt; S.big = Math.max(S.big, F.cnt.big); S.over += F.cnt.over; for (const f of F.foes) if (f.dead) S.foes[f.id] = (S.foes[f.id] || 0) + 1;
    R.hp = F.me.hp; R.max = F.me.max; R.revived = F.revived; R.F = null;
    if (F.over === 'lose') { R.hp = 0; R.over = 'lose'; R.room = { k: 'end' }; return; }
    S.fights++; if (kind === 'elite') S.elites++; if (kind === 'boss') S.bosses++; const last = kind === 'boss' && R.area === 2; if (last) { R.over = 'win'; R.room = { k: 'end' }; return; }
    const room = { k: 'reward', kind, bolts: pay(R, kind === 'boss' ? ri(R, 70, 85) : kind === 'elite' ? ri(R, 28, 38) : ri(R, 13, 21)), gads: [] };
    room.cards = kind === 'boss' ? PB.rares(R, 3 + mod(R, 'choice')) : someCards(R, 3 + mod(R, 'choice'), kind === 'elite' ? [.46, .14] : [.33, .05]);
    if (kind === 'elite') for (let i = 0; i < 1 + (mod(R, 'elite2') ? 1 : 0); i++) { const g = newGadget(R); if (g) { room.gads.push(g); gain(R, g); } }
    if (kind === 'boss') { room.choice = []; while (room.choice.length < 3) { const g = newGadget(R, 'b'); if (!g) break; if (!room.choice.includes(g)) room.choice.push(g); } }
    if (kind !== 'boss' && rnd(R) < .38) { const s = pick(R, Object.keys(PB.SUPPLIES)); room.sup = s; room.full = !stock(R, s); }
    R.room = room;
  };
  // leave a room: back to the map, or on to the next area after a boss
  PB.leave = R => {
    if (R.room.k === 'reward' && R.room.kind === 'boss') { R.area++; R.row = -1; R.fights = 0; heal(R, R.step >= 13 ? Math.round((R.max - R.hp) / 2) : R.max); R.map = makeMap(R); }
    R.room = { k: 'map' };
  };
  PB.take = (R, i) => { const c = R.room.cards[i]; R.deck.push({ ...c }); R.got.push(c.c); R.room.cards = null; };
  PB.takeBoss = (R, i) => { gain(R, R.room.choice[i]); R.room.choice = null; };
  PB.takeCache = R => { gain(R, R.room.gad); pay(R, R.room.bolts); R.room.done = 1; };
  PB.buy = (R, i) => { const it = R.room.items[i]; if (!it || it.sold || it.cost > R.bolts) return false; if (it.t === 'sup' && !stock(R, it.s)) return false; R.bolts -= it.cost; it.sold = 1; if (it.t === 'card') { R.deck.push({ ...it.c }); R.got.push(it.c.c); } if (it.t === 'gad') gain(R, it.g); return true; };
  PB.cut = R => { if (R.room.cutDone || R.bolts < R.room.cut) return false; R.bolts -= R.room.cut; R.cuts++; R.room.cutDone = 1; R.todo.push({ k: 'remove', n: 1 }); return true; };
  PB.restHeal = R => Math.round(R.max * (R.step >= 5 ? .23 : .3)) + mod(R, 'rest');
  PB.camp = (R, what) => { R.room.done = what; if (what === 'rest') heal(R, PB.restHeal(R)); if (what === 'train') R.todo.push({ k: 'train', n: mod(R, 'train2') ? 2 : 1 }); if (what === 'dig') { const g = newGadget(R); R.room.gad = g; gain(R, g); } if (what === 'look') { const s = pick(R, Object.keys(PB.SUPPLIES)); R.room.sup = stock(R, s) ? s : null; R.room.bolts = pay(R, 24); } };

  /* ---------- strange places ---------- */
  PB.canPick = (R, p) => { const m = /bolts -(\d+)/.exec(p.fx); return !(m && +m[1] > R.bolts) && !(/^hp -(\d+)/.test(p.fx) && +/^hp -(\d+)/.exec(p.fx)[1] >= R.hp); };
  PB.choose = (R, i) => { const p = PB.EVENTS.find(e => e.id === R.room.id).picks[i]; R.room.got = []; R.room.done = 1; doFx(R, p.fx); return R.room.got; };
  function doFx(R, s) {
    if (!s) return; const l = /luck/.exec(s); let rest = '', first = s; if (l) { first = s.slice(0, l.index).replace(/,\s*$/, ''); const m = /luck (\d+) \? (.*) : (.*)/.exec(s); rest = rnd(R) * 100 < +m[1] ? m[2] : m[3]; if (R.room) R.room.luck = rest === m[2] ? 1 : -1; }
    for (const w of (first + ',' + rest).split(',').map(x => x.trim()).filter(Boolean)) { const [op, a] = w.split(' '), n = +a || 1, got = t => { if (R.room && R.room.got) R.room.got.push(t); };
      if (op === 'hp') { R.hp = Math.max(1, R.hp + n); got(`You lose ${-n} health.`); } else if (op === 'heal') { heal(R, n); got(`You heal ${n}.`); } else if (op === 'maxhp') { R.max += n; R.hp += n; got(`${n} more max health.`); }
      else if (op === 'bolts') { if (+a) { const k = pay(R, +a); if (+a > 0) got(k ? `You get ${k} bolts.` : 'No bolts for you.'); } else got('You lose the game and your bolts.'); }
      else if (op === 'gad') { const g = newGadget(R); if (g) { gain(R, g); got(`You get a gadget: ${G[g].name}.`); R.room.gad = g; } } else if (op === 'card') R.todo.push({ k: 'card', cards: someCards(R, 3, [.42, .1]) }); else if (op === 'rare') R.todo.push({ k: 'card', cards: PB.rares(R, 3) });
      else if (op === 'remove' || op === 'train' || op === 'swap' || op === 'twin') R.todo.push({ k: op, n: 1 }); else if (op === 'uprnd') got('Upgraded: ' + (PB.upRandom(R, n).map(c => CARDS[c.c].name).join(', ') || 'nothing') + '.');
      else if (op === 'supply') { let k = 0; const names = []; for (let i = 0; i < n; i++) { const s = pick(R, Object.keys(PB.SUPPLIES)); if (stock(R, s)) { k++; names.push(PB.SUPPLIES[s].name); } } got(k ? `You get: ${names.join(', ')}.` : 'Your bag is full.'); }
      else if (op === 'wound' || op === 'leak') { const c = op === 'wound' ? 'old-wound' : 'leaky-pack'; R.deck.push({ c, u: 0 }); got(`A Junk card gets into your deck: ${CARDS[c].name}.`); } else if (op === 'elite') R.room.fight = 1; }
  }
  PB.eventFight = R => startFight(R, 'elite');
  // things to do with one of your cards. i: which card of the deck
  PB.doTodo = (R, i) => { const t = R.todo[0]; if (!t) return; if (t.k === 'card') { if (i >= 0) { R.deck.push({ ...t.cards[i] }); R.got.push(t.cards[i].c); } R.todo.shift(); return; }
    const c = R.deck[i]; if (c) { if (t.k === 'remove') R.deck.splice(i, 1); else if (t.k === 'train') c.u = 1; else if (t.k === 'twin') R.deck.push({ ...c }); else if (t.k === 'swap') { R.deck.splice(i, 1); const l = PB.pool(R.who, R.lock).filter(d => d.rar !== 'b' && d.id !== c.c); const n = { c: pick(R, l).id, u: c.u }; R.deck.push(n); t.got = n; } }
    if (!c || --t.n <= 0) R.todo.shift(); };
  PB.todoCards = R => { const t = R.todo[0]; return R.deck.map((c, i) => i).filter(i => t.k === 'train' ? canUp(R.deck[i]) : true); };
  const low = t => t && t[0].toLowerCase() + t.slice(1);
  PB.fxSay = s => s.split(',').map(w => { w = w.trim(); const l = /luck (\d+) \? (.*) : (.*)/.exec(s); if (w.startsWith('luck')) { return `${l[1]}% luck: ${low(PB.fxSay(l[2]))}. If not: ${low(PB.fxSay(l[3])) || 'nothing'}`; } if (l && s.indexOf(w) > s.indexOf('luck')) return ''; const [op, a] = w.split(' ');
    return { hp: `Lose ${-a} health`, heal: `Heal ${a}`, maxhp: `${a} more max health`, bolts: +a < 0 ? `Pay ${-a} bolts` : +a ? `Get ${a} bolts` : 'Nothing', gad: 'Get a gadget', card: 'Choose a new card', rare: 'Choose a rare card', remove: 'Remove a card', train: 'Upgrade a card', swap: 'Swap a card for a random one', twin: 'Copy a card', uprnd: `Upgrade ${a} random card${a > 1 ? 's' : ''}`, supply: `Get ${a} suppl${a > 1 ? 'ies' : 'y'}`, wound: 'Get a Junk card', leak: 'Get a Junk card', elite: 'Hard fight for a gadget' }[op] || ''; }).filter(Boolean).join(', ');
  PB.score = R => Math.round((R.steps * 10 + R.st.elites * 25 + R.st.bosses * 100 + (R.over === 'win' ? 300 + R.hp : 0)) * (1 + R.step * .1));
  PB.points = R => R.steps * 3 + R.st.elites * 8 + R.st.bosses * 25 + (R.over === 'win' ? 60 : 0);
}
