'use strict';
// Card Corner: the rules of the five games against the computer, and how the computer players think. No page needed (runs in Node and in the worker too).
// Cards are faces: suit * 13 + rank (suit 0 spades, 1 hearts, 2 clubs, 3 diamonds; rank 0 ace … 12 king). Player 0 is you. Levels: 1 easy, 2 medium, 3 hard.
(function (root) {
  const Rules = typeof module !== 'undefined' && typeof require === 'function' ? require('./rules.js') : root.Rules;
  const suit = c => c / 13 | 0, rank = c => c % 13, val = c => (c + 12) % 13, all = () => [...Array(52).keys()], pull = (h, c) => { const i = h.indexOf(c); if (i >= 0) h.splice(i, 1); return i >= 0; };
  const pickOf = (list, rnd) => list[Math.floor(rnd() * list.length)], by = (list, f) => list.reduce((a, b) => f(b) > f(a) ? b : a);

  // ---- Wild Eights: get rid of your cards first --------------------------------------------------------
  // 8 always fits and you choose the suit · 2: the next one takes two (or adds a 2) · queen: the next one is skipped · ace: the other way round
  const Eights = {
    start(rnd, players = 3, more = 0) {   // more: extra cards for you, on hard
      const s = { g: 'eights', h: [], pile: [], stock: Rules.shuffle(all(), rnd), turn: 0, dir: 1, owe: 0, drew: false, lack: Array.from({ length: players }, () => [0, 0, 0, 0]), win: -1 };
      for (let p = 0; p < players; p++) s.h[p] = s.stock.splice(p ? -6 : -6 - more); let i = s.stock.length - 1; while ([0, 1, 7, 11].includes(rank(s.stock[i]))) i--; s.pile = s.stock.splice(i, 1); s.suit = suit(s.pile[0]); return s;
    },
    fits(s, c) { const top = s.pile[s.pile.length - 1]; return s.owe ? rank(c) === 1 : rank(c) === 7 || suit(c) === s.suit || rank(c) === rank(top); },
    legal(s, p = s.turn) { return s.h[p].filter(c => Eights.fits(s, c)); },
    next(s, k = 1) { const n = s.h.length; s.turn = ((s.turn + s.dir * k) % n + n) % n; s.drew = false; },
    play(s, c, wish) {
      const p = s.turn; if (s.win >= 0 || !s.h[p].includes(c) || !Eights.fits(s, c)) return false; pull(s.h[p], c); s.pile.push(c); s.suit = rank(c) === 7 && wish >= 0 && wish < 4 ? wish : suit(c);
      if (!s.h[p].length) { s.win = p; return true; } const r = rank(c), n = s.h.length; if (r === 1) s.owe += 2; if (r === 0) s.dir = -s.dir; Eights.next(s, r === 11 || (r === 0 && n === 2) ? 2 : 1); return true;
    },
    take(s, rnd) {   // take a card (or all you owe). Gives back what you got
      const p = s.turn, got = [], n = s.owe || 1; if (s.win >= 0) return got; if (!s.owe) s.lack[p][s.suit] = 1;
      for (let i = 0; i < n; i++) { if (!s.stock.length && s.pile.length > 1) s.stock = Rules.shuffle(s.pile.splice(0, s.pile.length - 1), rnd); if (s.stock.length) got.push(s.stock.pop()); }
      s.h[p].push(...got); got.forEach(c => { s.lack[p][suit(c)] = 0; }); const owed = s.owe; s.owe = 0; if (owed || !got.length || s.drew || !Eights.fits(s, got[0])) Eights.next(s); else s.drew = true; return got;
    },
    pass(s) { if (s.drew) Eights.next(s); },
    wish(s, p) { const k = [0, 0, 0, 0]; s.h[p].forEach(c => { if (rank(c) !== 7) k[suit(c)]++; }); const q = ((p + s.dir) % s.h.length + s.h.length) % s.h.length; return by([0, 1, 2, 3], x => k[x] * 2 + s.lack[q][x]); },
    bot(s, level, rnd) {   // → { c, wish } or null (take a card)
      const p = s.turn, L = Eights.legal(s); if (!L.length) return null; if (level === 1 && rnd() < .55) { const c = pickOf(L, rnd); return { c, wish: Math.floor(rnd() * 4) }; }
      const n = s.h.length, q = ((p + s.dir) % n + n) % n, few = s.h[q].length < 4, mine = [0, 0, 0, 0]; s.h[p].forEach(c => mine[suit(c)]++);
      const c = by(L, x => { const r = rank(x); return mine[suit(x)] + (r === 7 ? (s.h[p].length < 3 ? 1 : -9) : 0) + (few && (r === 1 || r === 11 || r === 0) ? 7 : r === 1 ? -1 : 0) + (level > 2 ? s.lack[q][suit(x)] * 2 + (few && r === 7 ? 6 : 0) : 0) + rnd() * .5; });
      return { c, wish: Eights.wish(s, p) };
    },
  };

  // ---- Hearts: don't take hearts (1 point each) or the queen of spades (13). The fewest points win ---------
  const QUEEN = 11, TWO = 27, pts = c => c === QUEEN ? 13 : suit(c) === 1 ? 1 : 0;
  const Hearts = {
    start(rnd, goal = 50) { const s = { g: 'hearts', total: [0, 0, 0, 0], no: -1, goal, win: -1 }; Hearts.deal(s, rnd); return s; },
    deal(s, rnd) { const d = Rules.shuffle(all(), rnd); s.h = [0, 1, 2, 3].map(p => d.slice(p * 13, p * 13 + 13)); s.no++; s.t = []; s.out = Array(52).fill(0); s.lack = [0, 1, 2, 3].map(() => [0, 0, 0, 0]); s.broken = false; s.got = [0, 0, 0, 0]; s.phase = s.no % 4 === 3 ? 'play' : 'give'; s.turn = s.phase === 'play' ? s.h.findIndex(h => h.includes(TWO)) : 0; s.moon = -1; },
    to: s => [1, 3, 2, 0][s.no % 4],   // give to the left, to the right, across, or nobody
    give(s, three) {   // three[p]: the cards player p gives away
      const k = Hearts.to(s); three.forEach((l, p) => l.forEach(c => pull(s.h[p], c))); three.forEach((l, p) => s.h[(p + k) % 4].push(...l)); s.phase = 'play'; s.turn = s.h.findIndex(h => h.includes(TWO));
    },
    legal(s, p = s.turn) {
      const h = s.h[p]; if (!s.t.length) { if (h.includes(TWO) && s.out.every(x => !x)) return [TWO]; const x = s.broken ? h : h.filter(c => suit(c) !== 1); return x.length ? x : h; }
      const lead = suit(s.t[0][1]), x = h.filter(c => suit(c) === lead); if (x.length) return x; if (h.length === 13) { const y = h.filter(c => !pts(c)); if (y.length) return y; } return h;
    },
    play(s, c) { const p = s.turn; if (s.phase !== 'play' || s.t.length > 3 || !Hearts.legal(s, p).includes(c)) return false; if (s.t.length && suit(s.t[0][1]) !== suit(c)) s.lack[p][suit(s.t[0][1])] = 1; pull(s.h[p], c); s.t.push([p, c]); s.out[c] = 1; if (suit(c) === 1) s.broken = true; s.turn = (p + 1) % 4; return true; },
    taker: s => s.t.reduce((a, b) => suit(b[1]) === suit(s.t[0][1]) && val(b[1]) > val(a[1]) ? b : a)[0],
    sweep(s) {   // four cards lie there: the highest of the first suit takes them
      const w = Hearts.taker(s); s.got[w] += s.t.reduce((n, x) => n + pts(x[1]), 0); s.t = []; s.turn = w; if (s.h[0].length) return w;
      s.moon = s.got.indexOf(26); if (s.moon >= 0) s.got = s.got.map((_, p) => p === s.moon ? 0 : 26); s.got.forEach((n, p) => { s.total[p] += n; }); s.phase = 'score'; if (Math.max(...s.total) >= s.goal) { const low = Math.min(...s.total); s.win = s.total.indexOf(low); s.phase = 'end'; } return w;
    },
    pass3(s, p) {   // which three cards to give away
      const h = s.h[p], n = [0, 0, 0, 0], low = h.filter(c => suit(c) === 0 && val(c) < 10).length; h.forEach(c => n[suit(c)]++);
      return h.slice().sort((a, b) => bad(b) - bad(a)).slice(0, 3); function bad(c) { const v = val(c), x = suit(c); if (x === 0) return v === 10 ? (low > 3 ? 3 : 40) : v > 10 ? (low > 3 ? 4 : 24) : -4; if (x === 1) return v * 1.3 + 2; return v + (n[x] < 4 ? 5 - n[x] : 0); }
    },
    quick(s, p) {   // the fast way to choose a card, from simple good habits
      const L = Hearts.legal(s, p); if (L.length === 1) return L[0]; const h = s.h[p], queenOut = s.out[QUEEN];
      if (!s.t.length) return by(L, c => {
        const x = suit(c), v = val(c); let hi = 0, lo = 0; for (let k = 0; k < 13; k++) { const o = x * 13 + k; if (!s.out[o] && !h.includes(o)) { if (val(o) > v) hi++; else lo++; } }
        let r = v * .6 + lo - hi * .8 + (hi + lo ? 0 : 14) + (x === 1 ? 2 : 0); if (x === 0 && !queenOut) r += c === QUEEN ? 40 : v > 10 ? 26 : h.includes(QUEEN) ? 5 : -5; return -r;
      });
      const lead = suit(s.t[0][1]), end = s.t.length === 3;
      if (suit(L[0]) === lead) {
        const top = Math.max(...s.t.filter(x => suit(x[1]) === lead).map(x => val(x[1]))), n = s.t.reduce((k, x) => k + pts(x[1]), 0), under = L.filter(c => val(c) < top), noQ = L.filter(c => c !== QUEEN);
        if (L.includes(QUEEN) && top > 10) return QUEEN; if (end && !n && noQ.length) return by(noQ, val); if (under.length) { const u = under.filter(c => c !== QUEEN); return by(u.length ? u : under, val); }
        return end && noQ.length ? by(noQ, val) : by(noQ.length ? noQ : L, c => -val(c) - (lead === 0 && !queenOut && val(c) > 10 ? 9 : 0));
      }
      return by(L, c => c === QUEEN ? 99 : suit(c) === 0 && val(c) > 10 && !queenOut ? 60 : val(c) + (suit(c) === 1 ? 5 : 0));
    },
    // hard: deals the unseen cards out at random many times, plays every one of its cards to the end and takes the one that hurts least
    deep(s, p, rnd, ms = 140, most = 60) {
      const L = Hearts.legal(s, p); if (L.length === 1) return L[0]; const sum = L.map(() => 0), end = Date.now() + ms, rest = []; for (let c = 0; c < 52; c++) if (!s.out[c] && !s.h[p].includes(c)) rest.push(c);
      for (let k = 0; k < most && (k < 4 || Date.now() < end); k++) {
        let h; for (let t = 0; t < 12; t++) { const d = Rules.shuffle(rest.slice(), rnd), order = [0, 1, 2, 3].filter(q => q !== p).sort((a, b) => s.lack[b].reduce((x, y) => x + y) - s.lack[a].reduce((x, y) => x + y)); h = []; h[p] = s.h[p].slice(); let ok = true; for (const q of order) { h[q] = []; for (let i = d.length - 1; i >= 0 && h[q].length < s.h[q].length; i--) if (t > 8 || !s.lack[q][suit(d[i])]) h[q].push(...d.splice(i, 1)); if (h[q].length < s.h[q].length) ok = false; } if (ok) break; h = null; }
        if (!h) continue;
        L.forEach((c, i) => { const x = { ...s, h: h.map(q => q.slice()), t: s.t.slice(), out: s.out.slice(), lack: s.lack.map(q => q.slice()), got: s.got.slice(), total: [0, 0, 0, 0], goal: 999 }; Hearts.play(x, c); for (let g = 0; g < 80 && x.phase === 'play'; g++) { if (x.t.length === 4) Hearts.sweep(x); else Hearts.play(x, Hearts.quick(x, x.turn)); } sum[i] += x.got[p] - (x.got[(p + 1) % 4] + x.got[(p + 2) % 4] + x.got[(p + 3) % 4]) * .08; });
      }
      return L[sum.indexOf(Math.min(...sum))];
    },
    bot(s, level, rnd) { const p = s.turn, L = Hearts.legal(s, p); if (level === 1 && rnd() < .4) return pickOf(L, rnd); return level > 2 ? Hearts.deep(s, p, rnd) : Hearts.quick(s, p); },
  };

  // ---- Battle: choose one of your three cards, the higher one takes both ------------------------------------
  const Battle = {
    start(rnd) { const d = Rules.shuffle(all(), rnd), s = { g: 'battle', d: [d.slice(0, 26), d.slice(26)], h: [[], []], mid: [], won: [[], []], theirs: -1, win: -1 }; s.h = s.d.map(x => x.splice(-3)); return s; },
    bot(s, level, rnd) { const h = s.h[1]; if (level === 1 || rnd() < .25) return pickOf(h, rnd); const big = s.mid.length > 0; return level > 2 && big ? by(h, val) : level > 2 && rnd() < .5 ? by(h, c => -Math.abs(val(c) - 7)) : pickOf(h, rnd); },
    lay(s, level, rnd) { s.theirs = Battle.bot(s, level, rnd); pull(s.h[1], s.theirs); },
    play(s, c) {   // → 0 you, 1 the computer, -1 both the same
      if (s.theirs < 0 || !pull(s.h[0], c)) return null; const t = s.theirs, w = val(c) > val(t) ? 0 : val(c) < val(t) ? 1 : -1; s.mid.push(c, t); s.theirs = -1; if (w >= 0) { s.won[w].push(...s.mid); s.mid = []; }
      s.h.forEach((h, p) => { if (s.d[p].length) h.push(s.d[p].pop()); }); if (!s.h[0].length) { s.won[0].push(...s.mid.filter((_, i) => i % 2 === 0)); s.won[1].push(...s.mid.filter((_, i) => i % 2)); s.mid = []; const a = s.won[0].length, b = s.won[1].length; s.win = a > b ? 0 : a < b ? 1 : 2; } return w;
    },
  };

  // ---- Pairs: find two cards with the same number -------------------------------------------------------------
  const Pairs = {
    start(rnd, level) { const n = [6, 9, 12][level - 1], ranks = Rules.shuffle([...Array(13).keys()], rnd).slice(0, n), c = []; ranks.forEach(r => { const red = rnd() < .5; c.push(r + (red ? 13 : 0), r + (red ? 39 : 26)); }); return { g: 'pairs', c: Rules.shuffle(c, rnd), gone: c.map(() => -1), open: [], turn: 0, got: [0, 0], mem: c.map(() => 0), tries: 0, win: -1 }; },
    flip(s, i, level, rnd) { if (s.win >= 0 || s.gone[i] >= 0 || s.open.includes(i) || s.open.length > 1) return false; s.open.push(i); if (rnd() < [.4, .7, .95][level - 1]) s.mem[i] = 1; return true; },
    close(s) { const [a, b] = s.open, hit = rank(s.c[a]) === rank(s.c[b]), p = s.turn; s.open = []; if (!p) s.tries++; if (hit) { s.gone[a] = s.gone[b] = p; s.got[p]++; if (s.gone.every(x => x >= 0)) s.win = s.got[0] > s.got[1] ? 0 : s.got[0] < s.got[1] ? 1 : 2; } else s.turn = 1 - p; return hit; },
    bot(s, rnd) {
      const free = s.c.map((_, i) => i).filter(i => s.gone[i] < 0 && !s.open.includes(i)), known = free.filter(i => s.mem[i]);
      if (s.open.length) { const m = known.find(i => rank(s.c[i]) === rank(s.c[s.open[0]])); if (m !== undefined) return m; const u = free.filter(i => !s.mem[i]); return pickOf(u.length ? u : free, rnd); }
      for (const i of known) if (known.some(j => j !== i && rank(s.c[j]) === rank(s.c[i]))) return i; const u = free.filter(i => !s.mem[i]); return pickOf(u.length ? u : free, rnd);
    },
  };

  // ---- Twenty-one: come as close to 21 as you can. Only stars, nothing else to win or lose -------------------
  const worth21 = l => { let n = 0, a = 0; l.forEach(c => { const r = rank(c); if (!r) a++; n += r > 9 ? 10 : r + 1; }); return a && n < 12 ? n + 10 : n; };
  const One = {
    start(rnd) { const s = { g: 'twentyone', stars: [0, 0], round: 0, win: -1, last: -1 }; One.deal(s, rnd); return s; },
    deal(s, rnd) { const d = Rules.shuffle(all(), rnd); s.h = [[d.pop(), d.pop()], [d.pop(), d.pop()]]; s.d = d; s.phase = 'me'; s.round++; s.last = -1; if (worth21(s.h[0]) === 21) s.phase = 'bot'; },
    more(s) { const p = s.phase === 'me' ? 0 : 1; s.h[p].push(s.d.pop()); if (worth21(s.h[p]) > 21) One.end(s); else if (!p && worth21(s.h[0]) === 21) s.phase = 'bot'; },
    stop(s) { if (s.phase === 'me') s.phase = 'bot'; else One.end(s); },
    risk(s) { const n = worth21(s.h[0]), unseen = s.d.concat(s.h[1][1]); return unseen.filter(c => worth21(s.h[0].concat(c)) > 21).length / unseen.length + (n > 21 ? 1 : 0); },
    bot(s, level) { const n = worth21(s.h[1]), you = worth21(s.h[0]); return level === 1 ? n < 15 : level === 2 ? n < 17 : n < you || (n === you && n < 13); },   // true: one more card
    end(s) { const a = worth21(s.h[0]), b = worth21(s.h[1]), w = a > 21 ? 1 : b > 21 ? 0 : a > b ? 0 : b > a ? 1 : -1; s.last = w; s.phase = 'done'; if (w >= 0) { s.stars[w] += (w ? b : a) === 21 && s.h[w].length === 2 ? 2 : 1; if (s.stars[w] >= 5) s.win = w; } },
  };
  const Rivals = { Eights, Hearts, Battle, Pairs, One, suit, rank, val, pts, worth21 };
  if (typeof module !== 'undefined') module.exports = Rivals; else root.Rivals = Rivals;
})(typeof self !== 'undefined' ? self : this);
