'use strict';
/* Evolution: a group of creatures, the best ones have children, children get small random changes. That's all there is.
   Same start number = same story, on every device. */
(function (root) {
  const Phys = typeof module !== 'undefined' ? require('./phys.js') : root.Phys, { genes, clamp } = Phys;
  const POP = 48, KEEP = 3, PARENTS = 10;                      // ✏️ EDIT: creatures per generation, how many stay as they are, how many have children
  const SIZE = [0, 0.12, 0.25, 0.42, 0.7, 1.1];                 // ✏️ EDIT: size of the changes, step 1 to 5
  const dice = state => {                                      // our own dice: throws the same numbers for the same start number
    const next = () => { let s = state = (state + 0x6D2B79F5) | 0, t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    return { next, int: n => Math.floor(next() * n), bell: () => (next() + next() + next() + next() + next() + next() - 3) * 1.4142, get state() { return state; } };
  };
  const q = v => clamp(Math.round(v), -16000, 16000);
  const bodyGene = v => clamp(Math.round(v), -205, 256);
  function newborn(P, d, shape) {                              // the very first ones: a random brain
    const g = new Int16Array(genes(P)); g[0] = q(d.bell() * 180); g[1] = q(d.bell() * 250);
    for (let i = 2; i < 2 + 2 * P; i++) { const v = d.bell(); g[i] = shape ? bodyGene(v * 40) : 0; }
    for (let i = 2 + 2 * P; i < g.length; i++) g[i] = q(d.bell() * 200); return g;
  }
  function child(mom, dad, P, d, size, shape) {
    const g = Int16Array.from(mom), z = SIZE[size] * 512, from = 2 + 2 * P;
    if (dad) for (let i = 0; i < g.length; i++) { if (i < from ? d.next() < 0.5 : false) g[i] = dad[i]; }
    if (dad) { const I = Phys.inputs(P); for (let k = from; k < g.length;) { const l = k < from + Phys.HID * I ? I : Phys.HID + 3; if (d.next() < 0.5) for (let i = 0; i < l; i++) g[k + i] = dad[k + i]; k += l; } }   // whole nerve cells come from mom or dad
    if (d.next() < 0.3) g[0] = clamp(q(g[0] + d.bell() * z * 0.4), -512, 512); if (d.next() < 0.3) g[1] = clamp(q(g[1] + d.bell() * z * 0.5), -512, 512);
    if (shape) for (let i = 2; i < from; i++) if (d.next() < 0.15) g[i] = bodyGene(g[i] + d.bell() * z * 0.18);
    const rate = 0.04 + 0.12 * d.next();
    for (let i = from; i < g.length; i++) if (d.next() < rate) g[i] = d.next() < 0.04 ? q(d.bell() * 400) : q(g[i] + d.bell() * z);
    return g;
  }
  /* opt = {seed, body, goal, ground, grav, load, size, shape, fall, time, from (a creature to start with)} */
  function newRun(opt) {
    const d = dice(opt.seed | 0), P = opt.body.length, pop = [];
    for (let i = 0; i < POP; i++) pop.push(opt.from && opt.from.length === genes(P) ? (i ? child(opt.from, null, P, d, opt.size, opt.shape) : Int16Array.from(opt.from)) : newborn(P, d, opt.shape));
    return { opt, dice: d.state, gen: 1, pop, mom: new Int8Array(POP).fill(-1), fam: Uint8Array.from(pop, (_, i) => i), hist: [] };
  }
  const envOf = o => ({ goal: o.goal, ground: o.goal === 'climb' ? 'climb' : o.ground, grav: o.grav, load: o.load, fall: o.fall, time: o.time || (o.goal === 'jump' || o.goal === 'throw' ? 5 : 10) });
  /* scores and fits of the whole group are in: sort it, write it down, make the next one */
  function breed(run, fit, score) {
    const { opt } = run, P = opt.body.length, d = dice(run.dice), order = Array.from(fit, (_, i) => i).sort((a, b) => fit[b] - fit[a] || a - b), pop = order.map(i => run.pop[i]);
    const sc = Float32Array.from(order, i => score[i]); let sum = 0; for (const v of sc) sum += v; let top = 0; for (const v of sc) top = Math.max(top, v);
    const done = { gen: run.gen, best: sc[0], top, avg: sum / POP, mid: Float32Array.from(sc).sort()[POP >> 1], score: sc, fam: Uint8Array.from(order, i => run.fam[i]), mom: Int8Array.from(order, i => run.mom[i]), champ: pop[0], fit: fit[order[0]] };
    const next = [], mom = new Int8Array(POP), fam = new Uint8Array(POP), pick = () => { const u = d.next(); return Math.floor(u * u * PARENTS); };       // better ones are picked more often
    for (let i = 0; i < POP; i++) { let a = i, g; if (i < KEEP) g = pop[i]; else { a = pick(); const b = d.next() < 0.25 ? pick() : a; g = child(pop[a], b === a ? null : pop[b], P, d, opt.size, opt.shape); } next.push(g); mom[i] = a; fam[i] = done.fam[a]; }
    run.pop = next; run.mom = mom; run.fam = fam; run.dice = d.state; run.gen++; run.hist.push(done); done.pop = pop; const old = run.hist[run.hist.length - 2]; if (old) old.pop = null; return done;
  }
  function together(run) { const env = envOf(run.opt), f = [], s = []; for (const g of run.pop) { const w = Phys.trial(run.opt.body, g, env); f.push(w.fit); s.push(w.score); } return breed(run, f, s); }

  /* ---- Bodies to start with. Part 0 is the body with the eyes. far = the leg on the other side. ---- ✏️ EDIT: numbers are meters */
  const L = (p, x1, y1, x2, y2, w, more) => Object.assign({ p, x1, y1, x2, y2, w }, more);
  const pair = list => { const n = list.length, one = list.slice(1); return list.concat(one.map(q => Object.assign({}, q, { p: q.p ? q.p + n - 1 : 0, far: 1 }))); };
  const BODIES = {
    pup: pair([L(0, -0.42, 0, 0.42, 0.04, 0.4), L(0, -0.38, -0.1, -0.3, -0.46, 0.17), L(1, -0.3, -0.46, -0.4, -0.84, 0.12), L(0, 0.36, -0.1, 0.42, -0.46, 0.17), L(3, 0.42, -0.46, 0.34, -0.84, 0.12)]),
    strider: pair([L(0, 0, 0, 0.04, 0.46, 0.44), L(0, 0, -0.1, 0.07, -0.44, 0.2), L(1, 0.07, -0.44, -0.02, -0.8, 0.17), L(2, -0.04, -0.82, 0.26, -0.84, 0.13, { lo: -0.6, hi: 0.6 })]),
    hopper: [L(0, -0.2, 0, 0.3, 0.16, 0.42), L(0, -0.18, -0.06, 0.24, -0.34, 0.2), L(1, 0.24, -0.34, -0.26, -0.6, 0.16), L(2, -0.26, -0.6, 0.16, -0.72, 0.12), L(0, -0.3, 0.02, -0.85, 0.1, 0.12), L(0, 0.3, -0.04, 0.42, -0.36, 0.11)],
    crawler: [L(0, 0.3, 0, 0.66, 0.02, 0.3), L(0, 0.3, 0, -0.02, 0, 0.26), L(1, -0.02, 0, -0.34, 0, 0.26), L(2, -0.34, 0, -0.66, 0, 0.24), L(3, -0.66, 0, -0.98, 0, 0.2)],
    crab: [L(0, -0.3, 0, 0.3, 0, 0.42), L(0, 0.28, -0.02, 0.7, 0.18, 0.13), L(1, 0.7, 0.18, 0.9, -0.44, 0.1), L(0, -0.28, -0.02, -0.7, 0.18, 0.13), L(3, -0.7, 0.18, -0.9, -0.44, 0.1), L(0, 0.12, -0.14, 0.34, -0.46, 0.12), L(0, -0.12, -0.14, -0.34, -0.46, 0.12)],
    star: [L(0, -0.08, 0, 0.08, 0, 0.46), L(0, 0, -0.1, 0, -0.7, 0.15), L(0, 0.1, 0, 0.66, -0.2, 0.15), L(0, 0.08, 0.1, 0.42, 0.56, 0.15), L(0, -0.08, 0.1, -0.42, 0.56, 0.15), L(0, -0.1, 0, -0.66, -0.2, 0.15)],
    eel: [L(0, 0.3, 0, 0.62, 0, 0.26), L(0, 0.3, 0, 0, 0, 0.22), L(1, 0, 0, -0.3, 0, 0.18), L(2, -0.3, 0, -0.6, 0, 0.14), L(3, -0.6, 0, -0.9, 0, 0.1), L(4, -0.9, 0, -1.2, 0, 0.08)],
    slinger: [L(0, 0, 0, 0, 0.44, 0.44), L(0, 0.08, -0.12, 0.34, -0.62, 0.17), L(0, -0.08, -0.12, -0.34, -0.62, 0.17), L(0, 0, 0.5, -0.42, 0.86, 0.15, { lo: -2, hi: 1.2 }), L(3, -0.42, 0.86, -0.9, 0.96, 0.11, { lo: -1.6, hi: 1 })]
  };
  const api = { POP, KEEP, PARENTS, newRun, breed, together, envOf, dice, child, newborn, BODIES };
  if (typeof module !== 'undefined') module.exports = api; else root.Evo = api;
})(typeof self !== 'undefined' ? self : this);
