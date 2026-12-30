'use strict';
// The rules of Phone Party: which cards come, who is next, who gets how many points.
// There is nothing about the page in here, so thousands of rounds can be played without one (that's how it was tested).
const Rules = (() => {
  // ---- Chance ----
  const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const int = (n, r = Math.random) => Math.floor(r() * n);
  const shuffle = (list, r = Math.random) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = int(i + 1, r); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const one = (list, r = Math.random) => list[int(list.length, r)];

  // ---- Cards: nothing comes twice in one evening ----
  const textOf = c => typeof c === 'string' ? c : c.t;
  const key = c => { let h = 5381, g = 7; for (const ch of String(textOf(c)).toLowerCase()) { const n = ch.codePointAt(0); h = (Math.imul(h, 33) ^ n) >>> 0; g = (Math.imul(g, 131) + n) >>> 0; } return h.toString(36) + (g % 1296).toString(36); };
  // Takes n cards nobody has seen yet and writes them down in `used`. Your own cards come early.
  // A pile that is empty starts again, but without the cards that came last.
  function draw(cards, used, n = 1, r = Math.random, own = []) {
    const all = [...cards, ...own], out = []; let again = false;
    const fresh = list => shuffle(list.filter(c => !used[key(c)] && !out.includes(c)), r);
    let mine = fresh(own), pile = fresh(cards);
    while (out.length < Math.min(n, all.length)) {
      const c = mine.length && (!pile.length || r() < .5) ? mine.pop() : pile.pop();
      if (c !== undefined) { out.push(c); continue; }
      again = true; // first the pile itself starts again, own cards only when nothing else is left
      for (const group of [cards, own]) {
        const seen = group.filter(x => used[key(x)] && !out.includes(x)).sort((x, y) => used[key(y)] - used[key(x)]); if (!seen.length) continue;
        seen.slice(Math.min(Math.floor(seen.length / 5), Math.max(0, group.length - n))).forEach(x => delete used[key(x)]); break;
      }
      mine = fresh(own); pile = fresh(cards); if (!mine.length && !pile.length) break;
    }
    out.forEach(c => { used[key(c)] = used.n = (used.n || 0) + 1; });
    return { cards: out, again };
  }

  // ---- People ----
  // Whoever was picked less often has a better chance. But nobody can ever be sure, also not right after their turn.
  function pickFair(ids, count, r = Math.random, n = 1) {
    const left = [...ids], out = [];
    while (out.length < n && left.length) {
      const low = Math.min(...left.map(i => count[i] || 0)), w = left.map(i => 3 ** (low - (count[i] || 0)));
      let x = r() * w.reduce((a, b) => a + b, 0), k = 0; while (k < w.length - 1 && (x -= w[k]) > 0) k++;
      out.push(left.splice(k, 1)[0]);
    }
    out.forEach(i => { count[i] = (count[i] || 0) + 1; }); return out;
  }
  // Around the table, starting with this one
  const from = (ids, first) => { const i = Math.max(0, ids.indexOf(first)); return [...ids.slice(i), ...ids.slice(0, i)]; };
  const teams = (ids, k, r) => { const t = Array.from({ length: k }, () => []); shuffle(ids, r).forEach((id, i) => t[i % k].push(id)); return t; };
  // Stars for the evening: 3 for the winner, 2 for second, 1 for third place. A tie gives everybody the better place, no points give no stars.
  function stars(points) {
    const steps = [...new Set(Object.values(points).filter(p => p > 0))].sort((a, b) => b - a), out = {};
    Object.keys(points).forEach(id => { const i = steps.indexOf(points[id]); out[id] = i < 0 || i > 2 ? 0 : 3 - i; }); return out;
  }
  // The big finale: everybody gets one title, for the game where they were best compared with the others. tot = { game: { person: points } }
  function titles(tot, ids) {
    const all = []; for (const [game, p] of Object.entries(tot)) { const sum = ids.reduce((n, i) => n + (p[i] || 0), 0); if (sum) ids.forEach(i => { if (p[i] > 0) all.push([p[i] / sum, i, game]); }); }
    const out = {}, taken = {}; all.sort((a, b) => b[0] - a[0]).forEach(([, i, g]) => { if (!out[i] && !taken[g]) { out[i] = g; taken[g] = 1; } }); return out;
  }
  // "Mia, Ben, Ben" → Mia, Ben, Ben 2
  function names(text, have = [], max = 12) {
    const out = [];
    for (let n of String(text).split(/[,;\n]+/)) {
      n = [...n.replace(/\s+/g, ' ').trim()].slice(0, 14).join('').trim(); if (!n || have.length + out.length >= max) continue;
      const taken = x => [...have, ...out].some(o => o.toLowerCase() === x.toLowerCase()); let k = 2, m = n;
      while (taken(m)) m = [...n].slice(0, 12).join('').trim() + ' ' + k++; out.push(m);
    }
    return out;
  }

  // ---- No Clue and One Line Each: one of you doesn't know the word ----
  const Odd = {
    many: n => n < 7 ? 1 : 2,
    deal(ids, count, r = Math.random, many = Odd.many(ids.length)) {
      const who = pickFair(ids, count, r, many);
      let start = one(ids, r); if (who.includes(start) && r() < .5) start = one(ids, r); // starting without a clue is hard, so it happens less often
      return { who, start };
    },
    // Those who know: 2 points when everybody without a clue was found. Those without a clue: 3 when nobody finds them, 2 when they guess the word
    score(ids, who, voted, guessed) {
      const found = who.filter(i => voted.includes(i)), p = {};
      ids.forEach(i => { p[i] = who.includes(i) ? (found.includes(i) ? (guessed ? 2 : 0) : 3) : Math.floor(2 * found.length / who.length); });
      return p;
    }
  };

  // ---- Cookie Thieves: raccoons at night, votes by day ----
  const Night = {
    roles(n) {
      const list = Array(n < 8 ? 1 : 2).fill('thief'); list.push('owl');
      if (n > 5) list.push('dog'); if (n > 6) list.push('goose'); if (n > 8) list.push('squirrel');
      while (list.length < n) list.push('neighbor'); return list;
    },
    start(ids, count, r = Math.random) {
      const all = Night.roles(ids.length), bad = pickFair(ids, count, r, all.filter(x => x === 'thief').length), role = {};
      const rest = shuffle(all.filter(x => x !== 'thief'), r); ids.forEach(i => { role[i] = bad.includes(i) ? 'thief' : rest.pop(); });
      return { ids: [...ids], role, out: [], night: 1, quiet: ids.length < 10, picks: {}, seen: {}, dog: null, spare: true, goose: false };
    },
    alive: s => s.ids.filter(i => !s.out.includes(i)),
    raid: s => !(s.quiet && s.night === 1), // up to nine people the first night is quiet, so nobody is out before it starts
    // Everybody picks somebody at night. That way nobody can see who has a special role
    targets(s, id) {
      const others = Night.alive(s).filter(i => i !== id), role = s.role[id];
      if (role === 'thief' && Night.raid(s)) return others.filter(i => s.role[i] !== 'thief');
      if (role === 'owl') { const fresh = others.filter(i => !(i in s.seen)); return fresh.length ? fresh : others; }
      if (role === 'dog') return Night.alive(s).filter(i => i !== s.dog);
      return others;
    },
    pick(s, id, t) { if (!Night.targets(s, id).includes(t)) return null; s.picks[id] = t; if (s.role[id] === 'owl') s.seen[t] = s.role[t] === 'thief' ? 'thief' : 'good'; return s.seen[t]; },
    dawn(s) {
      const live = Night.alive(s), count = {}, feel = {}; let robbed = null, saved = null, spare = false;
      live.forEach(i => { const t = s.picks[i]; if (!t) return; const role = s.role[i]; if (role === 'thief' && Night.raid(s)) count[t] = (count[t] || 0) + 1; else if (role !== 'owl' && role !== 'dog') feel[t] = (feel[t] || 0) + 1; });
      const top = Math.max(0, ...Object.values(count)), last = live.filter(i => s.role[i] === 'thief').map(i => s.picks[i]).filter(Boolean).reverse().find(t => count[t] === top), dog = live.find(i => s.role[i] === 'dog');
      if (top) { if (dog && s.picks[dog] === last) saved = last; else if (s.role[last] === 'squirrel' && s.spare) { s.spare = false; spare = true; saved = last; } else { robbed = last; s.out.push(last); } }
      if (dog) s.dog = s.picks[dog] || null; s.picks = {}; s.night++;
      return { robbed, saved, spare, feel };
    },
    vote(s, id) { if (id && !s.out.includes(id)) { s.out.push(id); if (s.role[id] === 'goose') s.goose = true; } },
    winner(s) { const live = Night.alive(s), bad = live.filter(i => s.role[i] === 'thief').length; return !bad ? 'town' : bad * 2 >= live.length ? 'thieves' : null; },
    score(s, win) { const p = {}; s.ids.forEach(i => { const r = s.role[i]; p[i] = r === 'thief' ? (win === 'thieves' ? 3 : 0) : r === 'goose' ? (s.goose ? 3 : 0) : win === 'town' ? 2 + (s.out.includes(i) ? 0 : 1) : 0; }); return p; }
  };

  // ---- Finger Duel: what shows when, and when is a tap right? Every plan is a list of steps { ms, hit, … } ----
  const COLORS = ['red', 'blue', 'green', 'yellow'], SHAPES = ['star', 'heart', 'moon', 'drop', 'bolt', 'leaf'];
  const Duel = {
    kinds: ['green', 'same', 'color', 'sum', 'topic', 'five', 'mash'],
    plan(kind, r = Math.random, words = null) {
      const n = 2 + int(6, r), steps = [], add = (ms, hit, x) => steps.push({ ms, hit, ...x }), two = list => { const a = one(list, r); let b = a; while (b === a) b = one(list, r); return [a, b]; };
      if (kind === 'green') { add(1400 + int(4200, r), false, {}); add(4000, true, {}); }
      if (kind === 'same') { for (let i = 0; i < n; i++) add(820, false, { pair: two(SHAPES) }); const a = one(SHAPES, r); add(4000, true, { pair: [a, a] }); }
      if (kind === 'color') { for (let i = 0; i < n; i++) add(900, false, { pair: two(COLORS) }); const a = one(COLORS, r); add(4000, true, { pair: [a, a] }); }
      if (kind === 'sum') for (let i = 0; i <= n; i++) { const a = 2 + int(9, r), b = 2 + int(9, r), hit = i === n; add(hit ? 5000 : 1700, hit, { text: `${a} + ${b} = ${a + b + (hit ? 0 : one([-2, -1, 1, 2, 10], r))}` }); }
      if (kind === 'topic' && words) { const [good, bad] = [shuffle(words.good, r), shuffle(words.bad, r)]; for (let i = 0; i < n; i++) add(1100, false, { text: bad[i] }); add(4000, true, { text: good[0] }); }
      if (kind === 'five') return { kind, target: 4 + int(5, r), steps };
      if (kind === 'mash') return { kind, target: 5, steps };
      return { kind, steps };
    },
    // Who plays next: those who had the fewest duels
    next: (ids, count, k, r) => { const w = shuffle(ids, r).sort((a, b) => (count[a] || 0) - (count[b] || 0)).slice(0, k); w.forEach(i => { count[i] = (count[i] || 0) + 1; }); return ids.filter(i => w.includes(i)); }
  };

  // ---- Scribble Chain: at most 8 take part, whoever had to wait plays next time ----
  const Chain = { who: (ids, count, r) => { const w = Duel.next(ids, count, Math.min(8, ids.length), r); return from(w, one(w, r)); }, kind: i => i % 2 ? 'guess' : 'draw' };
  // ---- Splash: nobody knows when the balloon bursts (in seconds) ----
  const fuse = (r = Math.random, min = 14, max = 46) => min + (max - min) * (r() + r()) / 2;
  // ---- Mind Twins: everybody plays with both neighbors ----
  const pairs = ids => ids.length < 3 ? [ids] : ids.map((id, i) => [id, ids[(i + 1) % ids.length]]);

  return { rng, int, shuffle, one, key, draw, pickFair, from, teams, stars, titles, names, Odd, Night, Duel, Chain, fuse, pairs, COLORS, SHAPES };
})();
if (typeof module !== 'undefined') module.exports = Rules;
