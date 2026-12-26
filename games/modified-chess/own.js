// Build your own battle: what a battle somebody made looks like in here, and how it plays.
// (builder.js is the editor you see. This part also runs without a page: in the fairness check and in the tests.)
//   c: 64 squares with '' or who stands there: K Q R B N P (chess), a-q a-r a-b a-n a-p (chess pieces on the enemy's side) or a unit from rules.js
//   g: 64 squares with the ground · f: who starts ('c' or 't') · w: how the chess army wins · lim: a number of turns · vip: the target's square
(function (root) {
  'use strict';
  if (!root.CVT && typeof require === 'function') require('./rules.js');
  const R = root.CVT, N = R.N, SQ = N * N, { TANKS, ARMIES, at, xy } = R, has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  // ✏️ EDIT: the most pieces on each side, the longest name and story, and the pictures a battle can have
  const MAX = { c: 24, t: 24, name: 28, story: 160, turns: 60 };
  const ICONS = ['⚔️', '👑', '🏰', '🔥', '🌋', '💀', '🛡️', '🎯', '🦖', '🚀', '🌊', '🌙', '⛰️', '👽', '🎄', '⭐'];
  const CHESS = { K: 'k', Q: 'q', R: 'r', B: 'b', N: 'n', P: 'p' }, AGENTS = { 'a-q': 'q', 'a-r': 'r', 'a-b': 'b', 'a-n': 'n', 'a-p': 'p' };
  const GROUNDS = ['wire', 'mine', 'trench', 'rock', 'water', 'sand', 'jungle', 'tunnel', 'hole'];
  // How the chess army can win. (Wiping out the enemy always wins, and losing the king always loses.)
  const WINS = {
    all: { name: 'Destroy them all', text: 'Knock out every enemy.' },
    target: { name: 'Get the target', text: 'Knock out the enemy with the star.' },
    escape: { name: 'Escape', text: 'Bring the king to the top row.' },
    hold: { name: 'Hold out', text: 'Keep the king alive until the time is up.' },
  };

  // ---------- who can be used, and where they can stand ----------
  // Every unit of the first 19 battles, by battle. (The newer ones only work in their own battle, and a double agent
  // needs a piece to be, so those have their own codes.)
  const GROUPS = {};
  for (const [name, A] of Object.entries(ARMIES)) {
    if (name === 'own' || (R.NEW && R.NEW.list.includes(name))) continue;
    const list = new Set([...A.rows, ...(A.place || []).map(p => p[0])]);
    for (const k of [...list]) { const T = TANKS[k]; if (T.special && T.special.unit) list.add(T.special.unit); if (T.infect) list.add(T.infect); }
    list.delete('agent');
    GROUPS[name] = [...list];
  }
  const UNITS = {};
  for (const k of new Set(Object.values(GROUPS).flat())) UNITS[k] = TANKS[k];
  // Howitzer 1 and Howitzer 2 are the same thing with another number: one key in the editor
  const plain = k => TANKS[k].name.replace(/ \d$/, ''), twins = {};
  for (const k of Object.keys(UNITS)) (twins[plain(k) + UNITS[k].hp] = twins[plain(k) + UNITS[k].hp] || []).push(k);
  const twinsOf = k => twins[plain(k) + UNITS[k].hp];
  const isChess = c => has(CHESS, c), isAgent = c => has(AGENTS, c), isUnit = c => has(UNITS, c), known = c => isChess(c) || isAgent(c) || isUnit(c);
  const sideOf = c => isChess(c) ? 'c' : 't';
  const bigOf = c => isUnit(c) ? UNITS[c].big || 0 : 0;
  // all the squares something standing on square i covers (null: it doesn't fit there)
  function squaresOf(c, i) { const b = bigOf(c); if (!b) return [i]; const [x, y] = xy(i); return x + b > N || y + b > N ? null : R.foot(i, b); }
  // Can it stand on this ground?
  function fits(c, g, i) {
    if (c === 'P' && xy(i)[0] === N - 1) return false;   // (a pawn up there could never move)
    if (c === 'a-p' && xy(i)[0] === 0) return false;
    if (isUnit(c) && UNITS[c].naval) return g === 'water';
    if (!g) return true;
    if (g === 'mine' || g === 'wire') return false;
    if (isUnit(c)) {
      const T = UNITS[c];
      if (T.fly || T.big) return true;
      if (g === 'water') return !!T.amphib;
      if (g === 'rock') return !!T.climb;
      return true;
    }
    return g !== 'water' && g !== 'rock';
  }

  // ✏️ EDIT: what everything is worth, in points (a pawn is 1). Tested by letting the computer play thousands of battles.
  const PTS = { K: 0, Q: 9, R: 5, B: 3, N: 3, P: 1, 'a-q': 14, 'a-r': 6, 'a-b': 3, 'a-n': 2, 'a-p': 1,
    kat: 4, kv: 4, t35: 6, is: 3, bmp: 3, t34a: 8, t34b: 4, b17: 5, fighter: 2, heli: 6, gunship: 3, stuka: 10, drone: 6, drone2: 6, kaiju: 24,
    how1: 3, fo1: 1, mortar: 5, sniper: 10, mg: 4, fo2: 1, how2: 3, eng1: 5, dozer: 2, petard: 7, flamer: 5, eng2: 5, nest1: 2, rifle1: 7, tmortar: 9,
    officer: 3, rifle2: 7, nest2: 2, landship: 4, quad1: 2, swd: 5, launcher: 11, jammer: 2, quad2: 2, plane1: 9, para: 4, packhow: 9, jeep: 5,
    plane2: 9, alp1: 5, alp2: 5, msniper: 9, sapper: 2, mgun: 8, skier: 2, alp3: 5, cm1: 2, haz1: 9, cbrnv: 7, haz2: 9, haz3: 9, cm2: 2,
    destroyer1: 2, sub1: 5, battleship: 3, carrier: 8, sub2: 5, gunboat: 2, destroyer2: 2, jet: 6, lcvp1: 7, amtrac1: 7, support: 17, amtrac2: 7,
    lcvp2: 7, marine: 4, sam1: 2, flak: 5, radar: 2, apache1: 8, apache2: 8, shorad: 4, sam2: 2, guer1: 3, guer2: 3, rpg: 4, technical: 3, guer3: 3,
    spy1: 13, spymaster: 4, spycar: 4, spy2: 13, brood: 8, crawler: 3, spitter: 5, grub: 2, turret1: 7, bot1: 7, core: 3, mech: 15, bot2: 7, fixer: 2,
    turret2: 7, tripod1: 10, cloak1: 4, saucer: 5, cloak2: 4, cloak3: 4, tripod2: 10, lead: 6, op1: 4, op2: 4, op3: 4, nsniper: 8, breacher: 2, k9: 3,
  };
  const points = D => { const p = { c: 0, t: 0 }; for (const c of D.c) if (c) p[sideOf(c)] += PTS[c]; return p; };
  const counts = D => { const n = { c: 0, t: 0, k: 0 }; for (const c of D.c) if (c) { n[sideOf(c)]++; if (c === 'K') n.k++; } return n; };

  // ---------- a battle: empty, checked, from one of the old battles ----------
  const blank = () => ({ n: '', s: '', i: ICONS[0], c: new Array(SQ).fill(''), g: new Array(SQ).fill(''), f: 'c', w: 'all', lim: 0, night: false, vip: -1 });
  const words = (v, max) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').replace(/</g, '‹').replace(/>/g, '›').replace(/\s+/g, ' ').trim().slice(0, max) : '';
  // Never trust a link or a save: everything is looked at, and what isn't right is left out. Gives back a clean copy (or null).
  function check(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const D = blank(), n = { c: 0, t: 0 }, taken = new Set(), cells = Array.isArray(raw.c) ? raw.c : spread(raw.c), land = Array.isArray(raw.g) ? raw.g : spread(raw.g);
    if (!cells) return null;
    D.n = words(raw.n, MAX.name); D.s = words(raw.s, MAX.story);
    if (ICONS.includes(raw.i)) D.i = raw.i;
    for (let i = 0; i < SQ; i++) if (land && GROUNDS.includes(land[i])) D.g[i] = land[i];
    let king = false;
    for (let i = 0; i < SQ; i++) {
      const c = cells[i];
      if (typeof c !== 'string' || !c || !known(c) || (c === 'K' && king)) continue;
      const all = squaresOf(c, i), side = sideOf(c);
      if (!all || all.some(s => taken.has(s)) || n[side] >= MAX[side] || !fits(c, isUnit(c) && UNITS[c].naval ? 'water' : '', i)) continue;
      for (const s of all) { taken.add(s); if (!fits(c, D.g[s], s)) D.g[s] = isUnit(c) && UNITS[c].naval ? 'water' : ''; }
      D.c[i] = c; n[side]++; if (c === 'K') king = true;
    }
    if (raw.f === 't') D.f = 't';
    if (typeof raw.w === 'string' && has(WINS, raw.w)) D.w = raw.w;
    const lim = Math.floor(+raw.lim); if (lim > 0) D.lim = Math.min(MAX.turns, lim);
    if (D.w === 'hold' && !D.lim) D.lim = 15;
    D.night = !!raw.night;
    if (Number.isInteger(raw.vip) && raw.vip >= 0 && raw.vip < SQ && D.c[raw.vip] && sideOf(D.c[raw.vip]) === 't') D.vip = raw.vip;
    if (D.w === 'target' && D.vip < 0) D.vip = strongest(D);
    if (D.w !== 'target') D.vip = -1;
    return D;
  }
  const strongest = D => { let b = -1; D.c.forEach((c, i) => { if (c && sideOf(c) === 't' && (b < 0 || PTS[c] > PTS[D.c[b]])) b = i; }); return b; };
  // Short text for links: 'K:4,P:8.9.10,t34a:52'
  const fold = list => { const m = new Map(); list.forEach((c, i) => { if (c) m.set(c, (m.get(c) || []).concat(i)); }); return [...m].map(([c, s]) => c + ':' + s.join('.')).join(','); };
  function spread(text) {
    if (typeof text !== 'string' || text.length > 2000) return null;
    const out = new Array(SQ).fill('');
    for (const part of text.split(',')) {
      const m = /^([A-Za-z0-9-]{1,12}):(\d{1,2}(?:\.\d{1,2}){0,63})$/.exec(part);
      if (m) for (const s of m[2].split('.')) if (+s < SQ) out[+s] = m[1];
    }
    return out;
  }
  const toLink = D => { const o = { v: 1, c: fold(D.c) }, g = fold(D.g); if (g) o.g = g; if (D.n) o.n = D.n; if (D.s) o.s = D.s; if (D.i !== ICONS[0]) o.i = D.i; if (D.f === 't') o.f = 't'; if (D.w !== 'all') o.w = D.w; if (D.lim) o.lim = D.lim; if (D.night) o.night = 1; if (D.vip >= 0) o.vip = D.vip; return o; };
  // One of the 19 battles, as a start for your own
  function fromArmy(name) {
    const A = ARMIES[name], D = blank(), st = R.start(name);
    if (!GROUPS[name] || !A) return null;
    for (const [i, u] of R.unitsOf(st.cells)) D.c[u.big ? u.at : i] = u.s === 'c' ? u.t.toUpperCase() : u.k;
    if (st.terrain) D.g = st.terrain.map(g => GROUNDS.includes(g) ? g : '');
    D.night = !!A.night;
    return check(D);
  }
  // What's missing before you can play it ('' = ready)
  function missing(D) {
    const n = counts(D);
    if (!n.k) return 'Put a king on the board: the enemy is after him.';
    if (!n.t) return 'Put at least one enemy on the board.';
    if (D.w === 'escape' && xy(D.c.indexOf('K'))[0] === N - 1) return 'The king already stands on the top row. Put him lower, so he has to escape.';
    load(D);
    const st = R.start('own'), stuck = s => !R.actions({ ...st, turn: s }).some(a => a.kind !== 'wait' && a.kind !== 'pass');
    if (stuck('c')) return 'The chess army can\'t move at all. Give it some room.';
    return '';
  }

  // somebody new on square i, ready to fight
  function make(c, i, id) {
    if (isChess(c)) return { s: 'c', t: CHESS[c], id };
    const k = isAgent(c) ? 'agent' : c, T = TANKS[k], u = { s: 't', k, hp: T.hp, cd: T.startCd || 0, id };
    if (isAgent(c)) u.as = AGENTS[c];
    if (T.special && T.special.cargo) u.cargo = T.special.cargo;
    if (T.special && T.special.charges) u.charges = T.special.charges;
    if (T.big) { u.big = T.big; u.at = i; }
    return u;
  }
  // The goal in words, for whoever commands the chess army ('c') or the enemy ('t')
  const turns = n => n + (n === 1 ? ' turn' : ' turns');
  function goal(D, side) {
    if (D.aim && side === 'c') return D.aim;   // (a mission with its own goal)
    if (side === 't') return D.w === 'hold' ? `Get the king within ${turns(D.lim)}.` : D.w === 'escape' ? 'Get the king before he reaches the top row.' : D.lim ? `Get the king, or last ${turns(D.lim)}.` : 'Get the king!';
    return D.w === 'hold' ? `Keep the king alive for ${turns(D.lim)}.` : WINS[D.w].text + (D.lim ? ` You have ${turns(D.lim)}.` : '');
  }
  // What the page says about it (like ARMY_TEXT in game.js for the other battles)
  const now = () => own.def || blank(), many = (n, one, more) => n + ' ' + (n === 1 ? one : more);
  const TEXT = {
    get title() { return now().n || 'Your own battle'; }, get icon() { return now().i; }, get goal() { return goal(now(), 'c'); }, get blurb() { return now().s; }, get count() { return counts(now()).t; },
    get chessSub() { return `${many(counts(now()).c, 'piece', 'pieces')}. ${goal(now(), 'c')}`; }, get enemySub() { return `${many(counts(now()).t, 'unit', 'units')}. ${goal(now(), 't')}`; },
    one: 'enemy', a: 'an enemy', the: 'the enemy', many: 'enemies', Many: 'Enemies', are: 'is', win: 'wins', turn: 'The enemy\'s turn', hpWord: 'armor',
    army: 'Enemy army', your: 'Your army', comp: 'Computer army', pick: 'Pick one unit: move it, or attack with it.', gone: 'knocked out', move: 'moves', tutKey: 'tutDone',
  };

  // ---------- playing it: the battle becomes the army called 'own', with a few hooks (see rules.js) ----------
  const own = ARMIES.own = { rows: ['t34b'], place: [], terrain: [], more: null, name: 'the enemy', one: 'unit', army: 'The enemy army', allGone: 'Every enemy is knocked out', def: null, chess: 16, hooks: {
    pass: true,   // (a chess army that can't move skips its turn)
    start(st) {
      const D = own.def || blank(), cells = new Array(SQ).fill(null);
      let id = 1;
      D.c.forEach((c, i) => {
        if (!c) return;
        if (isChess(c)) { cells[i] = make(c, i, id++); return; }
        const u = make(c, i, id++);
        if (D.w === 'target' && D.vip === i) u.vip = 1;
        for (const s of squaresOf(c, i)) cells[s] = u;
      });
      st.cells = cells; st.turn = D.f;
      if (st.terrain) st.terrain = st.terrain.map((g, i) => g === 'mine' && near(cells, i) ? 'smine' : g);   // (mines right next to a chess piece are spotted from the start)
    },
    // a unit that can't move and has nothing to shoot at waits
    act(X) {
      if (X.a.kind !== 'wait') return false;
      const copies = new Map();
      for (let i = 0; i < SQ; i++) { const u = X.cells[i]; if (u && u.s === 't' && u.cd) { if (!copies.has(u)) copies.set(u, { ...u, cd: u.cd - 1 }); X.cells[i] = copies.get(u); } }
      return true;
    },
    // gas hides the ground below it: when the cloud is gone, the ground is back
    after(X, next) {
      const was = X.st.terrain, now = X.terrain;
      let x = X.x;
      if (now && now !== was) for (let i = 0; i < SQ; i++) {
        if (R.isGas(now[i]) && was && was[i] && !R.isGas(was[i])) x = { ...x, [i]: was[i] };
        else if (x && x[i] && !now[i]) { X.dig(i, x[i]); x = { ...x }; delete x[i]; }
      }
      X.x = next.x = x;
      if (own.more) own.more.after(X, next);   // (a mission of the campaign: missions.js)
    },
    over(st) {
      const extra = own.more && own.more.over(st); if (extra) return extra;
      const D = own.def || blank();
      let king = -1, army = 0, foes = 0, vip = false, core = false;
      for (let i = 0; i < SQ; i++) { const u = st.cells[i]; if (!u) continue; if (u.s === 't') { foes++; if (u.vip) vip = true; if (u.k === 'core') core = true; } else if (u.t === 'k') king = i; else army++; }
      const lim = D.lim && st.ply >= 2 * D.lim, w = D.w;
      if (king < 0) return { winner: 't', why: 'The king was destroyed' };
      if (!foes) return { winner: 'c', why: own.allGone };
      if (own.core && !core) return { winner: 'c', why: 'The AI Core is destroyed: the enemy shuts down!' };
      if (w === 'target' && !vip) return { winner: 'c', why: 'The target is knocked out' };
      if (w === 'escape' && king % N === N - 1) return { winner: 'c', why: 'The king got away' };
      if (w === 'hold' && lim) return { winner: 'c', why: `The king held out for ${D.lim} turns` };
      if (lim) return { winner: 't', why: `Time is up: ${D.lim} turns are over` };
      if (!army && own.chess > 1 && w === 'all') return { winner: 't', why: 'The king was left all alone and surrendered' };
      if (w !== 'hold' && (st.ply >= R.MAX_PLIES || st.quiet >= 60)) {
        const s = strength(st), why = `${st.quiet >= 60 ? 'Ceasefire after 30 turns without a hit' : 'Ceasefire: the battle went on too long'}. Chess army: ${s.c}% left, the enemy: ${s.t}% left.`;
        return { winner: s.c === s.t ? 'draw' : s.c > s.t ? 'c' : 't', why, ceasefire: true };
      }
      if (!R.actions({ ...st, over: null }).length) return { winner: 'draw', why: 'Nobody can move' };
      return { on: true };   // (go on: none of the usual rules after this)
    },
    // what the computer thinks of it, on top of the usual
    score(st) {
      if (own.more) { const v = own.more.score(st); if (v) return v; }
      const w = own.def ? own.def.w : 'all';
      if (w === 'escape') { const i = st.cells.findIndex(u => u && u.t === 'k'), x = i % N; return i < 0 ? 0 : x * 70 + x * x * 12; }
      if (w === 'target') { const u = st.cells.find(v => v && v.vip); return u ? -400 - 160 * u.hp : 0; }
      return 0;
    },
  } };
  const near = (cells, i) => { const [x, y] = xy(i); for (const [dx, dy] of R.DIRS.all) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < N && Y < N && cells[at(X, Y)] && cells[at(X, Y)].s === 'c') return true; } return false; };
  const worth = u => PTS[u.k === 'agent' ? 'a-' + u.as : u.k] * u.hp / TANKS[u.k].hp || 1;   // (in points, so a turned queen counts more than a turned pawn)
  const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  function force(cells) { let c = 0, t = 0; for (const [, u] of R.unitsOf(cells)) if (u.s === 'c') c += VAL[u.t]; else t += worth(u); return { c, t }; }
  function strength(st) { const a = force(st.cells), b = own.full || a; return { c: Math.min(100, Math.round(a.c / Math.max(1, b.c) * 100)), t: Math.min(100, Math.round(a.t / Math.max(1, b.t) * 100)) }; }
  const usual = R.strength;
  R.strength = st => st.army === 'own' ? strength(st) : usual(st);
  // Makes this battle the one that R.start('own') starts
  function load(D) {
    own.def = D; own.more = null; own.place = []; own.terrain = [];
    D.c.forEach((c, i) => { if (c && !isChess(c)) own.place.push([isAgent(c) ? 'agent' : c, ...xy(i)]); });
    D.g.forEach((g, i) => { if (g) own.terrain.push([...xy(i), g]); });
    if (!own.terrain.length) own.terrain = null;
    own.rows = [...new Set(own.place.map(p => p[0]))]; if (!own.rows.length) own.rows = ['t34b'];
    own.night = D.night; own.core = own.rows.includes('core') ? 'core' : undefined;
    own.chess = D.c.filter(isChess).length;
    own.men = { w: 0 }; for (const [c, t] of Object.entries(CHESS)) own.men[t] = D.c.filter(v => v === c).length;
    const p = own.place; own.place = [];   // (the start hook puts everybody down)
    const st = R.start('own'); own.place = p; own.full = force(st.cells);
    return D;
  }
  // The computer plays both sides to the end
  function play(level, rnd) {
    let st = R.start('own'); own.hooks.start(st);
    while (!st.over) { const a = R.bestAction(st, level, rnd); if (!a) break; st = R.apply(st, a).st; }
    return { winner: st.over ? st.over.winner : 'draw', turns: Math.ceil(st.ply / 2), why: st.over ? st.over.why : '' };
  }

  // ---------- fair or not ----------
  // the chance that the chess army wins, guessed from the points (SLOPE and BASE come from the simulated battles)
  const SLOPE = 3.8, BASE = 7, logit = p => Math.log(p / (1 - p));
  const chance = D => { const p = points(D); return 1 / (1 + Math.exp(-SLOPE * Math.log((p.c + BASE) / (p.t + BASE)))); };
  // how many points one side is missing, if the chess army wins this often (p): { side, pts }
  function gap(D, p) { const q = points(D), l = Math.max(-3, Math.min(3, logit(Math.max(.03, Math.min(.97, p))))), side = l > 0 ? 't' : 'c'; return { side, pts: Math.max(1, Math.round((q[side] + BASE) * (Math.exp(Math.abs(l) / SLOPE) - 1))) }; }
  // Gives one side about that many points more (more of what it already has, near its other pieces). When there's no room, the other side loses some.
  function even(D, side, pts, rnd = Math.random) {
    const pick = a => a[Math.floor(rnd() * a.length)], mine = D.c.map((c, i) => c && sideOf(c) === side ? i : -1).filter(i => i >= 0), kinds = [...new Set(mine.map(i => D.c[i]))].filter(c => c !== 'K' && !bigOf(c)), rows = mine.map(i => i % N), full = new Set();
    D.c.forEach((c, i) => { if (c) for (const s of squaresOf(c, i)) full.add(s); });
    if (side === 'c') kinds.push(...['P', 'N', 'B'].filter(c => !kinds.includes(c))); else if (!kinds.length) kinds.push('t34b');
    let left = pts;
    for (let t = 0; t < 300 && left >= .5 && counts(D)[side] < MAX[side]; t++) {
      const can = kinds.filter(c => PTS[c] <= left + .5), c = can.length ? pick(can) : side === 'c' ? 'P' : 0;
      if (!c) break;
      const x = Math.max(0, Math.min(N - 1, (rows.length ? pick(rows) : side === 'c' ? 0 : 7) + pick([0, 0, 0, 1, -1]))), i = at(x, Math.floor(rnd() * N));
      if (full.has(i) || !fits(c, D.g[i], i) || (c === 'P' && !x)) continue;
      D.c[i] = c; full.add(i); left -= PTS[c];
    }
    for (let t = 0; t < 40 && left >= 1; t++) {
      const list = D.c.map((c, i) => c && c !== 'K' && sideOf(c) !== side && PTS[c] <= left + 1 && i !== D.vip ? i : -1).filter(i => i >= 0);
      if (!list.length || counts(D)[side === 'c' ? 't' : 'c'] < 2) break;
      const i = pick(list); left -= PTS[D.c[i]]; D.c[i] = '';
    }
    return D;
  }
  // how often the chess army wins when the computer plays both sides
  function sample(D, n, level, rnd) { load(D); let c = 0; for (let k = 0; k < n; k++) { const w = play(level, rnd).winner; c += w === 'c' ? 1 : w === 't' ? 0 : .5; } return c / n; }

  // ---------- surprise me ----------
  // ✏️ EDIT: the names the computer makes up
  const FIRST = ['Trouble at', 'The battle of', 'Last stand at', 'Panic at', 'A long day at', 'Surprise at', 'Breakfast at', 'Nobody leaves'], PLACE = ['Pancake Hill', 'Duck Lake', 'Cactus Bridge', 'Rusty Gate', 'Noodle Valley', 'the old mill', 'Pickle Farm', 'Foggy Corner', 'Sock Mountain', 'Banana Bay', 'the car park', 'Thunder Field'];
  const TALES = ['Nobody remembers how it started.', 'It was a quiet morning. Until now.', 'The computer made this one. Blame the computer.', 'Both sides think they\'re the good ones.', 'The map said "nothing to see here".', 'Rule one: watch the king. There is no rule two.'];
  function dream(rnd = Math.random) {
    const D = blank(), pick = a => a[Math.floor(rnd() * a.length)], R0 = n => Math.floor(rnd() * n), twin = rnd() < .65, land = pick(['open', 'hills', 'river', 'jungle', 'trench', 'mines', 'sea', 'holes', 'hills']);
    const lay = (x, y, g) => { D.g[at(x, y)] = g; if (twin) D.g[at(x, N - 1 - y)] = g; };
    if (land === 'hills') for (let k = 0; k < 4 + R0(3); k++) lay(2 + R0(4), R0(8), 'rock');
    if (land === 'river') { const x = 3 + R0(2), gap = 1 + R0(3); for (let y = 0; y < N; y++) if (y !== gap && y !== N - 1 - gap) { D.g[at(x, y)] = 'water'; if (rnd() < .4) D.g[at(x + 1, y)] = 'water'; } }
    if (land === 'jungle') { for (let k = 0; k < 9; k++) lay(2 + R0(5), R0(8), 'jungle'); lay(3, R0(3), 'tunnel'); lay(6, R0(3), 'tunnel'); }
    if (land === 'trench') { for (let y = 0; y < N; y++) { D.g[at(6, y)] = 'trench'; if (rnd() < .55) D.g[at(5, y)] = 'wire'; } if (rnd() < .5) for (let y = 1; y < N - 1; y++) D.g[at(2, y)] = 'trench'; }
    if (land === 'mines') for (let k = 0; k < 5; k++) lay(2 + R0(4), R0(8), 'mine');
    if (land === 'sea') for (let y = 0; y < N; y++) for (let x = 5; x < N; x++) D.g[at(x, y)] = 'water';
    if (land === 'holes') { lay(3, R0(4), 'hole'); lay(5, R0(4), 'hole'); lay(4, R0(4), 'rock'); }
    // the chess army: a normal one with a few pieces missing, or a wild one
    const wild = rnd() < .45, back = 'RNBQKBNR';
    if (!wild) for (let y = 0; y < N; y++) { D.c[at(0, y)] = back[y]; D.c[at(1, y)] = 'P'; if (rnd() < .16 && back[y] !== 'K') D.c[at(0, y)] = ''; if (rnd() < .1) D.c[at(1, y)] = ''; }
    else { const love = pick(['N', 'B', 'R', 'Q', 'P']); D.c[at(0, 3 + R0(2))] = 'K'; for (let p = 18 + rnd() * 24, t = 0; p > 0 && t < 90; t++) { const c = rnd() < .45 ? love : pick(['P', 'P', 'N', 'B', 'R']), i = at(c === 'P' ? 1 + R0(2) : R0(2), R0(8)); if (!D.c[i] && fits(c, D.g[i], i)) { D.c[i] = c; p -= PTS[c]; } } }
    // the enemy: four or five kinds from two armies
    const names = land === 'sea' ? ['navy', pick(['beach', 'air', 'drones'])] : land === 'jungle' ? ['guerrilla', pick(Object.keys(GROUPS))] : land === 'holes' ? ['swarm', pick(Object.keys(GROUPS))] : [pick(Object.keys(GROUPS)), pick(Object.keys(GROUPS))];
    const pool = names.flatMap(k => GROUPS[k]).filter(c => c !== 'core' && (land === 'sea' ? fits(c, 'water') : !UNITS[c].naval)), kinds = Array.from({ length: 4 + R0(2) }, () => pick(pool)), goal = points(D).c * (.9 + rnd() * .2), full = new Set();
    for (let t = 0, p = 0; t < 240 && p < goal && counts(D).t < MAX.t; t++) {
      const c = pick(kinds), x = 5 + R0(3), y = R0(8), both = twin && !bigOf(c) ? [y, N - 1 - y] : [y];
      if (PTS[c] > goal - p + 3) continue;
      for (const v of both) { const i = at(x, v), all = squaresOf(c, i); if (!all || all.some(s => full.has(s) || D.c[s]) || !fits(c, D.g[i], i)) continue; D.c[i] = c; all.forEach(s => full.add(s)); p += PTS[c]; }
    }
    D.w = pick(['all', 'all', 'all', 'target', 'escape', 'hold']); if (D.w === 'hold') D.lim = 10 + 5 * R0(3);
    D.night = rnd() < .14; D.f = rnd() < .2 ? 't' : 'c'; D.i = pick(ICONS); D.n = pick(FIRST) + ' ' + pick(PLACE); D.s = pick(TALES);
    return check(D);
  }
  // …and played a few times, until it's about fair
  function lucky(rnd = Math.random) {
    let best = null, off = 9; const until = Date.now() + 2500;   // (never longer than this)
    for (let round = 0; round < 3; round++) {
      let D = dream(rnd); if (!D || missing(D)) { if (round < 12) { round -= .9; } continue; }
      for (let k = 0; k < 5; k++) {
        const p = sample(D, 10, 'easy', rnd), d = Math.abs(p - .5);
        if (d < off) { off = d; best = check(D); }
        if (d <= .12 || Date.now() > until) return best;
        const g = gap(D, p), E = check(D); even(E, g.side, Math.min(g.pts, 12), rnd); const F = check(E); if (!F || missing(F)) break; D = F;
      }
    }
    return best || fromArmy('tanks');
  }

  const API = { turns, chance, gap, even, sample, dream, lucky, TEXT, make, goal, MAX, ICONS, CHESS, AGENTS, GROUNDS, WINS, GROUPS, UNITS, PTS, plain, twinsOf, isChess, isAgent, isUnit, known, sideOf, bigOf, squaresOf, fits, points, counts, blank, check, fold, spread, toLink, fromArmy, missing, load, play, get def() { return own.def; }, words, strongest };
  root.CVTOwn = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
