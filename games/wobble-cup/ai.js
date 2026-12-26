/* Wobble Cup · the computer players. They play like people: they look, think ("what happens if I press now?"),
   and press the same one key as you. To think, they copy the small world and let it run on for a moment.
   Weaker ones look less far, are slower, and make more mistakes. */
'use strict';
(function (root) {
  const P = typeof module !== 'undefined' ? require('./phys.js') : root.PHYS, SP = typeof module !== 'undefined' ? require('./sports.js') : root.SPORTS;
  // ✏️ EDIT: the 4 levels. think = seconds between two ideas, late = how slow the finger is, noise = how wrong the ideas are, ahead = seconds it looks into the future, nap = how often it dreams
  const LEVELS = [
    { name: 'Easy', think: .75, late: .36, noise: 400, ahead: .35, nap: .5 },
    { name: 'Normal', think: .38, late: .2, noise: 150, ahead: .55, nap: .24 },
    { name: 'Hard', think: .17, late: .1, noise: 55, ahead: .7, nap: .04 },
    { name: 'Pro', think: .09, late: .035, noise: 12, ahead: .9, nap: 0 },
  ];
  // a level like 1.5 is something between two levels (the career uses that)
  function level(n) { const a = Math.max(0, Math.min(3, n)), i = Math.min(2, a | 0), k = a - i, o = {}; for (const q of ['think', 'late', 'noise', 'ahead', 'nap']) o[q] = LEVELS[i][q] + (LEVELS[i + 1][q] - LEVELS[i][q]) * k; return o; }
  function bot(side, n, seed) { return { side, L: level(n), n, clock: 0, next: .3, key: 0, plan: [], job: null, seed: (seed || 1) * 7919 + side * 31 + 5 | 0 }; }

  // easy ones are also a bit slower on their feet
  function ready(w, side, n) { const k = Math.min(1, .4 + n * .6); for (const m of w.men) if (m.team === side) { m.walk *= k; m.jump *= SP.S[w.id].soft ? Math.min(1, .8 + n * .2) : Math.min(1, .93 + n * .07); m.slow = k; } }

  // the future if I press for some seconds now: a copy of the world runs on, a few steps per picture, so that slow phones keep up
  const STEP = 1 / 90;
  function dream(j, sp, side, L, steps) {
    if (!j.c) { j.c = P.copy(j.from); j.k = 0; j.hold = j.opts[j.i]; j.later = j.hold > 1 ? j.hold - 1 : 0; if (j.later) j.hold = .14; j.end = Math.round((L.ahead + (j.hold > .3 ? .15 : 0)) / STEP); j.wait = Math.min(L.late, .06) + j.later; }
    const c = j.c; for (; steps > 0 && j.k < j.end && c.win < 0; steps--, j.k++) { const t = j.k * STEP; c.keys[side] = t >= j.wait && t < j.wait + j.hold ? 1 : 0; P.step(c, STEP, sp); sp.tick(c, STEP); }
    if (j.k < j.end && c.win < 0) return null; const v = sp.value(c, side); j.c = null; j.left = steps; return c.win === side ? v + (j.end - j.k) * .7 : v;
  }
  // called once per picture; gives back 1 while the computer holds its key
  function drive(b, w, dt) {
    const sp = SP.S[w.id], L = b.L; b.clock += dt;
    while (b.plan.length && b.plan[0].t <= b.clock) b.key = b.plan.shift().k;
    if (w.win >= 0) { b.plan.length = 0; b.job = null; return b.key = 0; }
    if (sp.brain) { const k = sp.brain(b, w, dt, L); if (k !== undefined) return b.key = k; }
    if (b.job) {
      const j = b.job; j.left = b.steps || 60;
      while (j.left > 0 && j.i < j.opts.length) { const hold = j.opts[j.i]; let v = dream(j, sp, b.side, L, j.left); if (v === null) return b.key; v += (P.rnd(b) - .5) * L.noise * (b.n < 1 && sp.soft || 1) + (hold ? 0 : 6); if (v > j.v) { j.v = v; j.best = hold; } j.i++; }
      if (j.i >= j.opts.length) {
        b.job = null; if (j.best > 0 && j.best < 1) { const t = b.clock + L.late * (.6 + P.rnd(b) * .8); b.plan.push({ t, k: 1 }, { t: t + j.best * (1 + (P.rnd(b) - .5) * L.late * 1.6), k: 0 }); b.next = Math.max(b.next, t + j.best + .05); }
      }
      return b.key;
    }
    if (b.clock >= b.next && !b.plan.length && !b.key) {
      b.next = b.clock + L.think * (.6 + P.rnd(b) * .8);
      if (P.rnd(b) < L.nap + (b.n < 1 && sp.touch && !sp.carry ? .1 : 0)) { b.next += .3; return b.key; }
      let have = false; for (const m of w.men) if (m.team === b.side && m.have >= 0) have = true;
      b.job = { i: 0, v: -1e9, best: 0, from: P.copy(w), opts: have ? (b.n > 1.4 ? [0, .1, .19, .28, .37, .48] : [0, .15, .32]) : sp.late && b.n > 1.4 ? [0, .14, 1.1, 1.2, 1.32] : sp.opts || [0, .14, .4] };
    }
    return b.key;
  }
  const api = { LEVELS, bot, drive, dream, ready };
  if (typeof module !== 'undefined') module.exports = api; else root.BOTS = api;
})(typeof window !== 'undefined' ? window : globalThis);
