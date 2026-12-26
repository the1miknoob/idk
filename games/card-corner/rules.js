'use strict';
// Card Corner: the rules of the seven solitaires. No page needed: the page, the solver's worker and the tests in Node all use this file.
// A card is a number. s.f[card] is its face: suit * 13 + rank (suit 0 spades, 1 hearts, 2 clubs, 3 diamonds; rank 0 ace … 12 king).
// A game is a deal number plus a list of moves [from pile, to pile, how many cards]. Undo = play the list again without the last one.
(function (root) {
  const RANK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], SUIT = ['spades', 'hearts', 'clubs', 'diamonds'];
  const LONG = ['ace', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'jack', 'queen', 'king'];
  const nameOf = face => LONG[face % 13] + ' of ' + SUIT[face / 13 | 0];

  // which piles a game has: columns come first, then the numbers say where the others start
  const GAMES = {
    klondike: { name: 'Klondike', cols: 7, found: 7, stock: 11, waste: 12, piles: 13, build: 'alt', run: 'alt', empty: 'king', back: true, again: Infinity, variants: [1, 3] },
    spider: { name: 'Spider', cols: 10, stock: 10, done: 11, piles: 19, build: 'any', run: 'suit', empty: 'any', variants: [1, 2, 4] },
    freecell: { name: 'FreeCell', cols: 8, found: 8, cells: 12, piles: 16, build: 'alt', run: 'alt', empty: 'any', limit: true, variants: [1] },
    tripeaks: { name: 'TriPeaks', cols: 0, spots: 28, stock: 28, waste: 29, piles: 30, onWaste: true, variants: [1] },
    pyramid: { name: 'Pyramid', cols: 0, spots: 28, stock: 28, waste: 29, done: 30, piles: 31, pairs: true, again: 2, variants: [1] },
    golf: { name: 'Golf', cols: 7, stock: 7, waste: 8, piles: 9, onWaste: true, variants: [1, 2] },          // 1: ace and king connect · 2: they don't
    yukon: { name: 'Yukon', cols: 7, found: 7, piles: 11, build: 'alt', run: 'any', empty: 'king', back: true, variants: [1] },
  };

  function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function shuffle(list, rnd) { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } return list; }

  function deal(g, v, no) {
    const G = GAMES[g], two = g === 'spider', cards = shuffle([...Array(two ? 104 : 52).keys()], rng(no * 7919 + Object.keys(GAMES).indexOf(g) * 104729));
    const s = { g, v, no, n: 0, pass: 0, p: Array.from({ length: G.piles }, () => []), d: Array(G.piles).fill(0), f: [] };
    for (let c = 0; c < cards.length; c++) s.f[c] = two ? [0, 1, 2, 3][(c / 13 | 0) % v] * 13 + c % 13 : c;
    if (G.spots) { for (let i = 0; i < 28; i++) s.p[i].push(cards.pop()); }
    else if (g === 'golf') for (let i = 0; i < 35; i++) s.p[i % 7].push(cards.pop());
    else if (g === 'freecell') for (let i = 0; i < 52; i++) s.p[i % 8].push(cards.pop());
    else if (g === 'spider') { for (let i = 0; i < 54; i++) s.p[i % 10].push(cards.pop()); for (let c = 0; c < 10; c++) s.d[c] = s.p[c].length - 1; }
    else for (let c = 0; c < 7; c++) { const n = g === 'yukon' && c ? c + 5 : c + 1; for (let k = 0; k < n; k++) s.p[c].push(cards.pop()); s.d[c] = c; }
    if (G.stock !== undefined) { s.p[G.stock] = cards; if (G.onWaste) s.p[G.waste].push(cards.pop()); }
    return s;
  }

  const R = (s, c) => s.f[c] % 13, U = (s, c) => s.f[c] / 13 | 0, red = (s, c) => U(s, c) & 1, last = p => p[p.length - 1];
  const follows = (s, x, y, how) => R(s, x) === R(s, y) + 1 && (how === 'any' || (how === 'alt' ? red(s, x) !== red(s, y) : U(s, x) === U(s, y)));   // may y lie on x?

  // TriPeaks and Pyramid: which two spots lie on top of spot i
  const PEAKS = Array.from({ length: 28 }, (_, i) => i < 3 ? [3 + 2 * i, 4 + 2 * i] : i < 9 ? [9 + ((i - 3) >> 1) * 3 + ((i - 3) & 1), 10 + ((i - 3) >> 1) * 3 + ((i - 3) & 1)] : i < 18 ? [i + 9, i + 10] : []);
  const ROW = i => Math.floor((Math.sqrt(8 * i + 1) - 1) / 2), PYR = Array.from({ length: 28 }, (_, i) => i < 21 ? [i + ROW(i) + 1, i + ROW(i) + 2] : []);
  const coverOf = (s, a) => (s.g === 'tripeaks' ? PEAKS : PYR)[a];
  const free = (s, a) => coverOf(s, a).every(k => !s.p[k].length);
  function hidden(s, a, i) { const G = GAMES[s.g]; return a === G.stock || (s.g === 'tripeaks' && a < 28 ? !free(s, a) : i < s.d[a]); }

  // how many cards move when you touch card i of pile a (0: none)
  function take(s, a, i) {
    const G = GAMES[s.g], p = s.p[a], n = p.length - i;
    if (i < 0 || n < 1 || a === G.stock || a >= G.done || hidden(s, a, i)) return 0;
    if (a < G.spots) return free(s, a) ? 1 : 0;
    if (a < G.cols) {
      if (G.onWaste) return n === 1 ? 1 : 0;
      if (G.run !== 'any') for (let k = i; k < p.length - 1; k++) if (!follows(s, p[k], p[k + 1], G.run)) return 0;
      return n;
    }
    if (n > 1 || (a === G.waste && G.onWaste) || (a >= G.found && a < G.found + 4 && !G.back)) return 0;
    return 1;
  }
  const emptyCols = s => { let k = 0; for (let c = 0; c < GAMES[s.g].cols; c++) if (!s.p[c].length) k++; return k; };
  function room(s, b) { let cells = 0, e = emptyCols(s) - (s.p[b].length ? 0 : 1); for (let c = 12; c < 16; c++) if (!s.p[c].length) cells++; return (cells + 1) << e; }   // FreeCell: how many at once
  const drawN = s => Math.min(s.g === 'klondike' ? s.v : 1, s.p[GAMES[s.g].stock].length);

  function can(s, a, b, n) {
    const G = GAMES[s.g], p = s.p[a], q = s.p[b];
    if (!p || !q || a === b) return false;
    if (a === G.stock) {
      if (!p.length) return false;
      if (s.g === 'spider') return b === 0 && n === 10 && (!emptyCols(s) || s.p.slice(0, 10).reduce((k, x) => k + x.length, 0) < 10);
      return b === G.waste && n === drawN(s);
    }
    if (b === G.stock) return a === G.waste && n === 0 && !q.length && p.length > 0 && s.pass < (G.again || 0);
    if (n < 1 || take(s, a, p.length - n) !== n) return false;
    const c = p[p.length - n], r = R(s, c), top = last(q);
    if (G.pairs) return b === G.done ? r === 12 : (b < 28 || b === G.waste) && take(s, b, q.length - 1) === 1 && r + R(s, top) === 11;
    if (G.onWaste) { const d = Math.abs(r - R(s, top)); return b === G.waste && (d === 1 || (d === 12 && !(s.g === 'golf' && s.v === 2))); }
    if (b < G.cols) return !(G.limit && n > room(s, b)) && (q.length ? follows(s, top, c, G.build) : G.empty === 'any' || r === 12);
    if (b >= G.found && b < G.found + 4) return n === 1 && U(s, c) === b - G.found && r === q.length;
    return b >= G.cells && n === 1 && !q.length;
  }

  const flip = (s, a) => { if (a < GAMES[s.g].cols && s.d[a] && s.d[a] === s.p[a].length) s.d[a]--; };
  function suitDone(s, c) {   // Spider: king to ace of one suit leaves the table
    const p = s.p[c], i = p.length - 13; if (i < s.d[c] || R(s, p[i]) !== 12) return;
    for (let k = i; k < p.length - 1; k++) if (!follows(s, p[k], p[k + 1], 'suit')) return;
    const to = s.p.findIndex((q, k) => k >= 11 && !q.length); s.p[to] = p.splice(i); flip(s, c);
  }
  function go(s, a, b, n) {   // makes a move (ask can() first)
    const G = GAMES[s.g], p = s.p[a], q = s.p[b]; s.n++;
    if (a === G.stock && s.g === 'spider') { for (let c = 0; c < 10; c++) s.p[c].push(p.pop()); for (let c = 0; c < 10; c++) suitDone(s, c); return s; }
    if (a === G.stock) { while (n--) q.push(p.pop()); return s; }
    if (b === G.stock) { while (p.length) q.push(p.pop()); s.pass++; return s; }
    if (G.pairs) { s.p[G.done].push(p.pop()); if (b !== G.done) s.p[G.done].push(q.pop()); return s; }
    q.push(...p.splice(p.length - n)); flip(s, a); if (s.g === 'spider') suitDone(s, b);
    return s;
  }
  function replay(g, v, no, list) { const s = deal(g, v, no); let k = 0; for (const [a, b, n] of list) { if (!can(s, a, b, n)) break; go(s, a, b, n); k++; } s.ok = k; return s; }

  function won(s) {
    const G = GAMES[s.g];
    if (G.found) return [0, 1, 2, 3].every(k => s.p[G.found + k].length === 13);
    if (s.g === 'spider') return s.p.slice(11).every(q => q.length === 13);
    for (let a = 0; a < (G.spots || G.cols); a++) if (s.p[a].length) return false;
    return true;
  }
  function moves(s) {
    const G = GAMES[s.g], out = [];
    for (let a = 0; a < G.piles; a++) {
      const p = s.p[a]; if (a === G.stock || a >= G.done || !p.length) continue;
      for (let i = a < G.cols ? s.d[a] : p.length - 1; i < p.length; i++) {
        const n = take(s, a, i); if (!n) continue;
        for (let b = 0; b < G.piles; b++) if (b !== G.stock && !(G.pairs && b < a) && can(s, a, b, n)) out.push([a, b, n]);
      }
    }
    if (G.stock !== undefined) { const m = s.g === 'spider' ? [10, 0, 10] : [G.stock, G.waste, drawN(s)]; if (can(s, ...m)) out.push(m); if (G.waste && can(s, G.waste, G.stock, 0)) out.push([G.waste, G.stock, 0]); }
    return out;
  }

  // a card is safe on its pile above when no lower card of the other color still needs it
  const safe = (s, c) => { const f = GAMES[s.g].found, r = R(s, c), x = red(s, c) ? 0 : 1; return r < 2 || (s.p[f + x].length >= r && s.p[f + x + 2].length >= r); };

  // how good is a move, without looking at hidden cards (for "tap to the best place" and for hints)
  function worth(s, [a, b, n]) {
    const G = GAMES[s.g], p = s.p[a], q = s.p[b], i = p.length - n;
    if (a === G.stock) return s.g === 'spider' ? 2 : 6; if (b === G.stock) return 4;
    if (G.pairs) return 50 + (a < 28 ? 28 - a : 0) / 9 + (b < 28 ? 9 + (28 - b) / 9 : 0);
    const frees = x => { const was = s.p[x]; s.p[x] = []; let k = 0; for (let j = 0; j < 28; j++) if (was.length && s.p[j].length && coverOf(s, j).includes(x) && free(s, j)) k++; s.p[x] = was; return k; };
    if (G.onWaste) { const w = s.p[G.waste], c = p[i]; w.push(c); p.pop(); const next = G.spots ? 0 : moves(s).filter(m => m[1] === G.waste && m[0] !== G.stock).length; p.push(c); w.pop(); return 50 + (G.spots ? frees(a) * 6 + (28 - a) / 20 : p.length + next * 3); }
    if (b >= G.found && b < G.found + 4) return safe(s, last(p)) ? 95 : 72;
    if (a >= G.found && a < G.found + 4) return 0;
    if (a < G.cols && !i && !q.length && b < G.cols) return 0;                                  // a whole column to an empty place: nothing gained
    const turns = a < G.cols && i > 0 && i === s.d[a], joins = q.length && (G.build !== 'any' || U(s, last(q)) === U(s, p[i]));
    if (s.g === 'spider') {
      const cuts = i > s.d[a] && follows(s, p[i - 1], p[i], 'suit'); if (cuts) return 1;
      let run = 0; if (joins) { run = 1; for (let k = q.length - 1; k > s.d[b] && follows(s, q[k - 1], q[k], 'suit'); k--) run++; }
      return (joins ? 60 + run : q.length ? 30 : 8) + (turns ? 14 : 0) + (!i ? 12 : 0) + (i > s.d[a] && R(s, p[i - 1]) === R(s, p[i]) + 1 && !joins ? -24 : 0);
    }
    if (G.cells && b >= G.cells) return 5 - (p.length > 1 && a < G.cols && follows(s, p[i - 1], p[i], 'alt') ? 3 : 0);
    if (G.limit) { if (!q.length) return 7; if (a < G.cols && i > 0 && follows(s, p[i - 1], p[i], 'alt')) return 3; return 40 + n + (a >= G.cells ? 12 : 0) + (!i ? 15 : 0); }
    if (turns) return 80 - s.d[a] / 2; if (a === G.waste) return 55;
    if (!i) return s.p.some((x, k) => (k < G.cols || k === G.waste) && x.length && k !== a && (k === G.waste ? R(s, last(x)) === 12 : s.d[k] && R(s, x[s.d[k]]) === 12)) ? 65 : 9;
    if (G.run === 'any' && !follows(s, p[i - 1], p[i], 'alt')) return 35 + (s.d[a] ? 6 - s.d[a] / 2 : 0);
    const under = p[i - 1]; return R(s, under) === s.p[G.found + U(s, under)].length ? 50 : 2;   // only useful if the card under it can go up now
  }
  // the best place for the card you tapped (null: there is none)
  function best(s, a, i) {
    const G = GAMES[s.g], n = take(s, a, i); if (!n) return null;
    let top = null, w = -1; for (let b = 0; b < G.piles; b++) if (b !== G.stock && can(s, a, b, n)) { const k = worth(s, [a, b, n]) + (b < G.cols && s.p[b].length ? 1 : 0); if (k > w) { w = k; top = [a, b, n]; } }
    return top;
  }
  function hint(s) { let top = null, w = 0; for (const m of moves(s)) { const k = worth(s, m); if (k > w) { w = k; top = m; } } return top; }
  const allOpen = s => { const G = GAMES[s.g]; for (let c = 0; c < G.cols; c++) if (s.d[c]) return false; return true; };
  // everything left just goes up: gives the moves to the end, or null
  function finish(s0) {
    const G = GAMES[s0.g]; if (!G.found || !allOpen(s0) || won(s0)) return null;
    const s = { ...s0, p: s0.p.map(q => q.slice()), d: s0.d.slice() }, out = []; let idle = 0;
    while (!won(s)) {
      let m = null; for (let a = 0; a < G.piles && !m; a++) if (a !== G.stock && !(a >= G.found && a < G.found + 4) && s.p[a].length) { const b = G.found + U(s, last(s.p[a])); if (can(s, a, b, 1)) m = [a, b, 1]; }
      if (m) idle = 0; else { if (!G.waste || ++idle > 60) return null; m = s.p[G.stock].length ? [G.stock, G.waste, drawN(s)] : [G.waste, G.stock, 0]; if (!can(s, ...m)) return null; }
      go(s, ...m); out.push(m);
    }
    return out;
  }

  // one short line that says why something doesn't work
  const colorWord = (s, c) => red(s, c) ? 'black' : 'red', cap = t => t[0].toUpperCase() + t.slice(1), an = r => (r === 0 || r === 7 ? 'an ' : 'a ');
  function why(s, a, i, b) {
    const G = GAMES[s.g], p = s.p[a], c = p[i]; if (c === undefined) return '';
    if (a < G.spots && !free(s, a)) return 'Other cards still lie on top of this one.';
    if (hidden(s, a, i)) return 'This card is still face down. Move the cards on top of it first.';
    if (a >= G.done) return 'These cards are finished.';
    const r = R(s, c), me = 'The ' + LONG[r], n = take(s, a, i);
    if (!n) return G.run === 'suit' ? 'Only cards of the same suit, counting down, move together.' : G.run === 'alt' && a < G.cols ? 'Only red and black in turn, counting down, move together.' : 'Only the top card can move.';
    if (G.pairs) return `Two cards have to make 13: ${me.toLowerCase()} needs ${an(11 - r)}${LONG[11 - r]}.`;
    if (G.onWaste) return `It has to be one more or one less than the ${LONG[R(s, last(s.p[G.waste]))]}.`;
    if (G.limit && n > 1) { const to = b !== undefined && b < G.cols ? b : s.p.findIndex((q, k) => k < 8 && k !== a && q.length && follows(s, last(q), c, 'alt')); if (to >= 0 && n > room(s, to)) return `That's ${n} cards, but you can move ${room(s, to)} at once. Free some places first.`; }
    if (b >= G.found && b < G.found + 4) return `Up here each suit starts with the ace and goes up one by one.`;
    if (b !== undefined && b < G.cols && !s.p[b].length && G.empty === 'king') return 'Only a king can start an empty column.';
    if (r === 12) return G.empty === 'king' ? 'The king needs an empty column.' : 'The king needs an empty place.';
    return G.build === 'any' ? `${me} needs ${an(r + 1)}${LONG[r + 1]}.` : `${cap('the ' + (red(s, c) ? 'red ' : 'black ') + LONG[r])} needs a ${colorWord(s, c)} ${LONG[r + 1]}.`;
  }

  const Rules = { RANK, SUIT, LONG, GAMES, nameOf, rng, shuffle, deal, hidden, free, coverOf, take, can, go, replay, won, moves, worth, best, hint, finish, safe, why, room, allOpen, drawN, follows };
  if (typeof module !== 'undefined') module.exports = Rules; else root.Rules = Rules;
})(typeof self !== 'undefined' ? self : this);
