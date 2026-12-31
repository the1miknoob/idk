'use strict';
// Everything that decides something is in this file. It also runs without a page, so it could be tested millions of times.
const Luck = (() => {
  // ---------- Fair numbers ----------
  // The numbers come from your browser's strong randomness (the kind that also keeps passwords safe), 1,024 at a time because that's quick
  const pool = new Uint32Array(1024); let left = 0;
  const next = () => { if (!left) { crypto.getRandomValues(pool); left = pool.length; } return pool[--left]; };
  // A whole number from 0 to n - 1. If n doesn't fit evenly, the few numbers left over at the top would help the first ones: those are thrown away
  function int(n) {
    n = Math.max(1, Math.floor(n) || 1); let x;
    if (n <= 4294967296) { const top = 4294967296 - 4294967296 % n; do x = next(); while (x >= top); return x % n; }
    const all = 2 ** 53, top = all - all % n; do x = (next() >>> 11) * 4294967296 + next(); while (x >= top); return x % n;
  }
  const float = () => ((next() >>> 5) * 67108864 + (next() >>> 6)) / 2 ** 53;   // (0 up to almost 1, only for how things look)
  function shuffle(list) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  // One of several, some with more chance than others. The weights are whole numbers, so this is exact
  function weighted(ws) { let r = int(ws.reduce((a, b) => a + b, 0)); for (let i = 0; i < ws.length; i++) { if (r < ws[i]) return i; r -= ws[i]; } return ws.length - 1; }
  // Everybody in a row: the first is a fair winner, the second a fair winner of the rest, and so on
  function order(ws) { const rest = ws.map((w, i) => [i, w]).filter(x => x[1] > 0), out = []; while (rest.length) out.push(rest.splice(weighted(rest.map(x => x[1])), 1)[0][0]); return out; }

  // ---------- The wheel ----------
  const TAU = Math.PI * 2;
  // First the winner is drawn, then a place inside of its part (not right on the edge, so everybody can see who won)
  const spin = ws => ({ i: weighted(ws), at: 0.08 + float() * 0.84 });
  // How far the wheel has to turn from where it is now: some full turns, then until the pointer is over that place
  function stop(ws, plan, from, turns, dir = 1) {
    const all = ws.reduce((a, b) => a + b, 0), before = ws.slice(0, plan.i).reduce((a, b) => a + b, 0);
    const goal = -(before + plan.at * ws[plan.i]) / all * TAU, gap = ((goal - from) % TAU + TAU) % TAU;
    return from + (dir > 0 ? gap + turns * TAU : gap - TAU - turns * TAU);
  }
  // Which part is under the pointer? (read from the picture, this has to be the winner every time)
  function under(ws, angle) {
    const all = ws.reduce((a, b) => a + b, 0); let r = ((-angle % TAU) + TAU) % TAU / TAU * all;
    for (let i = 0; i < ws.length; i++) { if (r < ws[i]) return i; r -= ws[i]; } return ws.length - 1;
  }

  // ---------- Dice, numbers, straws, cards ----------
  const roll = sides => sides.map(s => ({ sides: s, v: int(s) + 1, out: false }));
  // Which dice count: all of them, only the highest or lowest one, or all but the lowest
  function keep(dice, how) {
    dice.forEach(d => d.out = false); if (how === 'all' || dice.length < 2) return dice;
    const by = dice.map((d, i) => i).sort((a, b) => dice[b].v - dice[a].v || a - b);
    (how === 'high' ? by.slice(1) : how === 'low' ? by.slice(0, -1) : by.slice(-1)).forEach(i => dice[i].out = true); return dice;
  }
  const total = (dice, plus = 0) => dice.reduce((s, d) => s + (d.out ? 0 : d.v), plus);
  // Numbers from a to b. "Once" means no number comes twice
  function numbers(a, b, count, once) {
    const n = b - a + 1; if (!once) return Array.from({ length: count }, () => a + int(n));
    const got = new Set(); count = Math.min(count, n);
    for (let j = n - count; j < n; j++) { const t = int(j + 1); got.add(got.has(t) ? j : t); }
    return shuffle([...got]).map(x => a + x);
  }
  const straws = (n, short = 1) => shuffle(Array.from({ length: n }, (_, i) => i < short));   // (true = the short one)
  const deck = jokers => shuffle(Array.from({ length: jokers ? 54 : 52 }, (_, i) => i));

  // ---------- Teams: n people into k groups ----------
  // apart = [[0, 4], …] people who mustn't be in the same team, together = people who must
  function teams(n, k, apart = [], together = []) {
    k = Math.min(k, n); const sizes = shuffle(Array.from({ length: k }, (_, i) => Math.floor(n / k) + (i < n % k ? 1 : 0)));
    const slots = sizes.flatMap((s, t) => Array(s).fill(t)), fine = of => apart.every(g => new Set(g.map(i => of[i])).size === g.length) && together.every(g => g.every(i => of[i] === of[g[0]]));
    const deal = of => { const out = sizes.map(() => []); shuffle([...Array(n).keys()]).forEach(i => out[of[i]].push(i)); return out; };
    // Mix and look if the rules are kept: that way every allowed split has the same chance
    for (let i = 0; i < 4000; i++) { const of = shuffle(slots); if (fine(of)) return deal(of); if (!apart.length && !together.length) break; }
    // Too many rules for luck alone: put the biggest groups in first and go back when stuck
    const head = [...Array(n).keys()], find = i => head[i] === i ? i : head[i] = find(head[i]);
    together.forEach(g => g.forEach(i => head[find(i)] = find(g[0])));
    const units = {}; head.forEach((_, i) => (units[find(i)] ||= []).push(i));
    const foes = Array.from({ length: n }, () => new Set()); apart.forEach(g => g.forEach(a => g.forEach(b => a !== b && foes[a].add(b))));
    let steps = 0; const hard = u => u.length * 50 + Math.max(...u.map(i => foes[i].size));
    for (let round = 0; round < 6; round++) {
      const us = shuffle(Object.values(units)).sort((a, b) => hard(b) - hard(a)), room = [...sizes], of = Array(n).fill(-1); steps = 0;
      const put = j => {
        if (j === us.length) return true; if (++steps > 20000) return false; const u = us[j];
        for (const t of shuffle([...Array(k).keys()])) {
          if (room[t] < u.length || u.some(i => [...foes[i]].some(f => of[f] === t || u.includes(f)))) continue;
          u.forEach(i => of[i] = t); room[t] -= u.length; if (put(j + 1)) return true; u.forEach(i => of[i] = -1); room[t] += u.length;
        }
        return false;
      };
      if (put(0) && fine(of)) return deal(of); if (steps <= 20000) return null;   // (looked at everything: these rules can't all be kept)
    }
    return null;
  }

  // ---------- Seats: rows × cols, open[i] = there's a chair ----------
  // apart = not next to each other (corners count too), together = side by side or behind each other, front = as far forward as possible
  function seats(n, rows, cols, open, { apart = [], together = [], front = [] } = {}) {
    const places = []; for (let i = 0; i < rows * cols; i++) if (open[i]) places.push(i); if (places.length < n) return null;
    const use = places.slice(0, n), near = (a, b) => Math.max(Math.abs((a / cols | 0) - (b / cols | 0)), Math.abs(a % cols - b % cols)) <= 1;   // (empty chairs stay at the back)
    const beside = (a, b) => Math.abs((a / cols | 0) - (b / cols | 0)) + Math.abs(a % cols - b % cols) === 1;
    const line = front.length ? use[Math.min(front.length, use.length) - 1] / cols | 0 : 0, pairs = apart.flatMap(g => g.flatMap((a, i) => g.slice(i + 1).map(b => [a, b])));
    const cost = at => { let c = 0; for (const [a, b] of pairs) if (near(at[a], at[b])) c += 2; for (const f of front) if ((at[f] / cols | 0) > line) c += 2; for (const g of together) for (let i = 1; i < g.length; i++) if (!g.slice(0, i).some(x => beside(at[x], at[g[i]]))) c += 2; return c; };
    let best = null, low = Infinity;
    for (let tries = 0; tries < 40 && low; tries++) {   // start with a fair mix, then swap people until every rule is kept
      const at = shuffle(use); let c = cost(at);
      for (let s = 0; s < 1500 && c; s++) { const a = int(n), b = int(n); [at[a], at[b]] = [at[b], at[a]]; const d = cost(at); if (d <= c || !int(60)) c = d; else [at[a], at[b]] = [at[b], at[a]]; }
      if (c < low) { low = c; best = [...at]; }
    }
    return { at: best, broken: low / 2 };
  }

  // ---------- Picking in class ----------
  // 'turns': nobody comes a second time until everybody had a turn. 'luck': everybody can come every time
  function turn(names, { mode = 'turns', done = [], away = [], last = '' }) {
    const here = names.filter(n => !away.includes(n)); if (!here.length) return null;
    if (mode === 'luck') return { name: here[int(here.length)], done, fresh: false };
    let rest = here.filter(n => !done.includes(n)), fresh = false;
    if (!rest.length) { fresh = done.length > 0; done = []; rest = here.length > 1 ? here.filter(n => n !== last) : here; }   // (a new round never starts with the one who was just there)
    const name = rest[int(rest.length)]; return { name, done: [...done, name], fresh };
  }

  // ---------- Tournaments ----------
  // Everybody against everybody: one stays in place, the others walk around in a circle. -1 = has a break
  function robin(n, twice) {
    const c = [...Array(n).keys()]; if (n % 2) c.push(-1); const m = c.length, rounds = [];
    for (let r = 0; r < m - 1; r++) {
      const games = []; for (let i = 0; i < m / 2; i++) { const a = c[i], b = c[m - 1 - i]; games.push((i ? i : r) % 2 ? [b, a] : [a, b]); }
      rounds.push(games); c.splice(1, 0, c.pop());
    }
    return twice ? [...rounds, ...rounds.map(g => g.map(([a, b]) => [b, a]))] : rounds;
  }
  // Knockout: who gets a free first round is spread out, so two free places never meet
  function knock(n) {
    let o = [0]; while (o.length < n) { const m = o.length * 2; o = o.flatMap(s => [s, m - 1 - s]); }
    const first = []; for (let i = 0; i < o.length; i += 2) first.push([o[i] < n ? o[i] : -1, o[i + 1] < n ? o[i + 1] : -1]); return first;
  }

  // ---------- Is it fair? ----------
  // The chi-square test: how likely is a difference this big if everything is fair? (p near 0 = something's wrong)
  function lgamma(x) { const g = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.001208650973866179, -0.000005395239384953]; let y = x, s = 1.000000000190015; for (const c of g) s += c / ++y; const t = x + 5.5; return (x + 0.5) * Math.log(t) - t + Math.log(2.5066282746310005 * s / x); }
  function upper(a, x) {
    if (x <= 0) return 1; const k = Math.exp(a * Math.log(x) - x - lgamma(a));
    if (x < a + 1) { let sum = 1 / a, t = sum; for (let n = 1; n < 5000; n++) { t *= x / (a + n); sum += t; if (t < sum * 1e-14) break; } return 1 - sum * k; }
    let b = x + 1 - a, c = 1e300, d = 1 / b, h = d; for (let i = 1; i < 5000; i++) { const an = -i * (i - a); b += 2; d = 1 / (an * d + b || 1e-300); c = b + an / c || 1e-300; const e = d * c; h *= e; if (Math.abs(e - 1) < 1e-14) break; } return h * k;
  }
  function chi(counts, shares) { const n = counts.reduce((a, b) => a + b, 0), all = shares.reduce((a, b) => a + b, 0); let x = 0, df = -1; counts.forEach((c, i) => { const e = shares[i] / all * n; if (e > 0) { x += (c - e) ** 2 / e; df++; } }); return { x, df, p: df > 0 ? upper(df / 2, x / 2) : 1, n }; }
  // How often each sum of these dice should come (exact)
  function sums(sides) { let d = [1], low = 0; for (const s of sides) { const n = Array(d.length + s - 1).fill(0); d.forEach((v, i) => { for (let k = 0; k < s; k++) n[i + k] += v / s; }); d = n; low++; } return { low, share: d }; }

  return { int, float, shuffle, weighted, order, spin, stop, under, roll, keep, total, numbers, straws, deck, teams, seats, turn, robin, knock, chi, sums, TAU };
})();
if (typeof module !== 'undefined') module.exports = Luck;
