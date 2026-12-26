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
  const PTS = { K: 0, Q: 9, R: 5, B: 3, N: 3, P: 1, 'a-q': 9, 'a-r': 5, 'a-b': 3, 'a-n': 3, 'a-p': 1 };
  const guess = T => { const g = T.gun, s = T.special; return Math.max(1, Math.round(T.hp * 1.2 + T.move * .5 + (g ? (g.range || 5) * .5 + (g.pierce ? 1 : 0) + (g.splash ? 1 : 0) + (g.indirect ? .5 : 0) + (g.dirs === 'all' ? 1.5 : .5) - (T.reload || 0) * .4 : 0) + (s ? 2 : 0) + (s && s.cargo ? s.cargo * 2 : 0))); };
  for (const k of Object.keys(UNITS)) PTS[k] = guess(UNITS[k]);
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
    const st = R.start('own'), stuck = s => !R.actions({ ...st, turn: s }).some(a => a.kind !== 'wait');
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
  const own = ARMIES.own = { rows: ['t34b'], place: [], terrain: [], name: 'the enemy', one: 'unit', army: 'The enemy army', allGone: 'Every enemy is knocked out', def: null, chess: 16, hooks: {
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
    after(X) {
      const was = X.st.terrain, now = X.terrain;
      let x = X.x;
      if (now && now !== was) for (let i = 0; i < SQ; i++) {
        if (R.isGas(now[i]) && was && was[i] && !R.isGas(was[i])) x = { ...x, [i]: was[i] };
        else if (x && x[i] && !now[i]) { X.dig(i, x[i]); x = { ...x }; delete x[i]; }
      }
      X.x = x;
    },
    over(st) {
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
      if (!R.actions({ ...st, over: null }).length) return st.turn === 'c' ? { winner: 't', why: 'The chess army can\'t move' } : { winner: 'c', why: 'The enemy can\'t move' };
      return { on: true };   // (go on: none of the usual rules after this)
    },
    // what the computer thinks of it, on top of the usual
    score(st) {
      const w = own.def ? own.def.w : 'all';
      if (w === 'escape') { const i = st.cells.findIndex(u => u && u.t === 'k'), x = i % N; return i < 0 ? 0 : x * 70 + x * x * 12; }
      if (w === 'target') { const u = st.cells.find(v => v && v.vip); return u ? -400 - 160 * u.hp : 0; }
      return 0;
    },
  } };
  const near = (cells, i) => { const [x, y] = xy(i); for (const [dx, dy] of R.DIRS.all) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < N && Y < N && cells[at(X, Y)] && cells[at(X, Y)].s === 'c') return true; } return false; };
  const worth = u => TANKS[u.k].hp ? u.hp + (u.cargo || 0) : 1;
  const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  function force(cells) { let c = 0, t = 0; for (const [, u] of R.unitsOf(cells)) if (u.s === 'c') c += VAL[u.t]; else t += worth(u); return { c, t }; }
  function strength(st) { const a = force(st.cells), b = own.full || a; return { c: Math.min(100, Math.round(a.c / Math.max(1, b.c) * 100)), t: Math.min(100, Math.round(a.t / Math.max(1, b.t) * 100)) }; }
  const usual = R.strength;
  R.strength = st => st.army === 'own' ? strength(st) : usual(st);
  // Makes this battle the one that R.start('own') starts
  function load(D) {
    own.def = D; own.place = []; own.terrain = [];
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

  const API = { TEXT, make, goal, MAX, ICONS, CHESS, AGENTS, GROUNDS, WINS, GROUPS, UNITS, PTS, plain, twinsOf, isChess, isAgent, isUnit, known, sideOf, bigOf, squaresOf, fits, points, counts, blank, check, fold, spread, toLink, fromArmy, missing, load, play, get def() { return own.def; }, words, strongest };
  root.CVTOwn = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
