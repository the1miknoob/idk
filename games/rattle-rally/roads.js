'use strict';
// Rattle Rally, part 7: roads that make themselves: the endless road and the track of the day.
(R => {
  const ZONE = R.ZONE = 400, ORDER = R.ORDER = [0, 1, 4, 2, 3, 5];   // ✏️ EDIT: on the endless road a new world starts every 400 m, in this order
  R.zoneOf = x => ORDER[Math.floor(Math.max(0, x) / ZONE) % ORDER.length];
  // ✏️ EDIT: pieces of road: [from which difficulty on (0 to 1), how often, in which worlds ('' is all), how it's made (letters: see track.js)]
  // i(a, b): a whole number from a to b, q(a, b): one with a digit after the point, d: how hard it is by now
  const PIECES = [
    [0, 5, '', (i, q, d) => `h${i(12, 18)},${q(1.2, 1.8 + d * 1.4)} f${i(3, 7)}`],
    [0, 4, '', (i, q, d) => `w${i(16, 26)},${q(.5, .7 + d * .5)},${i(2, 3)} f${i(3, 6)}`],
    [0, 3, '', (i, q, d) => `v${i(14, 18)},${q(1.6, 2.2 + d * 2)} f${i(3, 6)}`],
    [0, 4, '01234', (i, q) => `f4 k7,${q(1.2, 1.5)} *4,1.5 f${i(13, 16)}`],
    [.12, 4, '01234', (i, q, d) => `f5 k7,${q(1.5, 1.8)} g${i(5, 6 + Math.round(d * 4))} *4,1.7 f14`],
    [.05, 3, '014', i => `f4 b${i(9, 16)} *5 f6`],
    [.05, 2, '013', (i, q, d) => `f6 x${i(1, 2)},${i(2, 3 + Math.round(d * 2))} f9`],
    [.1, 2, '014', i => `[u f${i(5, 8)} ] f5`],
    [.12, 3, '125', i => `f5 c${i(8, 12)} f6`],
    [.2, 2, '1', () => 'f8 X f16'],
    [0, 4, '2', i => `[i f${i(8, 14)} ] f4`], [0, 3, '2', (i, q) => `[i h${i(14, 18)},${q(1.4, 2.2)} ] f5`],
    [.25, 2, '23', (i, q) => `f12 B${q(2.8, 3.4)} f13`],
    [0, 4, '3', i => `[e f${i(8, 14)} ] f4`], [.1, 2, '3', i => `[q f${i(8, 12)} ] f4`],
    [.2, 3, '34', i => `f10 S${i(8, 10)} f12`],
    [.25, 2, '34', (i, q) => `f14 m12,6.4,4.8,0,${q(4, 5)} f12`],
    [.25, 2, '3', (i, q) => `f14 R5,${q(4.6, 5.6)},3.2 f14`],
    [.15, 2, '34', () => 'f8 [t f3 ] s2.5 f13'],
    [.2, 2, '035', i => `f10 [z f6 ] f6 L${i(9, 11) / 2} *4 f12`],
    [0, 4, '4', i => `f5 W${i(11, 15)},1.3 f6`], [.15, 3, '4', i => `f5 k7,1.8 W${i(9, 12)},4 *5,2 f13`], [.25, 2, '4', () => 'f10 V8,36,12 g8,1 *4,3 f14'],
    [0, 5, '5', i => `f5 k7,1.7 g${i(11, 17)} *6,3 f16`], [.1, 3, '5', () => 'v18,5 k7,1.7 v22,6 *3 f10'],
  ];
  // Adds one more piece at the end of the road T
  const add = (T, w, d) => {
    const r = T.dice, i = (a, b) => a + Math.floor(r() * (b - a + 1)), q = (a, b) => Math.round((a + r() * (b - a)) * 10) / 10, L = PIECES.filter(p => p !== T.last && p[0] <= d && (!p[2] || p[2].includes(w))); let n = r() * L.reduce((a, p) => a + p[1], 0), p = L[0]; for (const e of L) { if ((n -= e[1]) < 0) { p = e; break; } }
    T.last = p; let s = p[3](i, q, d); if (r() < .4) { const up = r() < .5 - T.y * .045; s += ` ${up ? 'u' : 'd'}${i(12, 16)},${q(1.6, 3 + d * 2)} f${i(4, 7)}`; } if (r() < .35) s = `*3 ` + s; R.lay(T, s);
  };
  // The endless road. Fuel gets rarer the further you come
  R.endless = seed => {
    const T = { endless: true, n: 'Endless road', w: 0, h: [], o: [], f: 1e9, dice: R.rnd(seed), fuel: 130 }; R.lay(T, 'f24 h14,1.2 f6 *4 w20,.5,2 f5');
    T.more = () => { const to = T.h.length + 80; while (T.h.length < to) { const x = T.h.length, d = Math.min(1, x / 2600); add(T, R.zoneOf(x + 6), d); if (T.h.length > T.fuel) { R.lay(T, 'f3 F f3'); T.fuel = T.h.length + 120 + d * 80; } if (T.dice() < .12) R.lay(T, 'f2 + f2'); } R.settle(T); };
    T.more(); T.more(); return T;
  };
  // The track of the day: everybody gets the same one. The robot drives it first, so it can surely be finished
  R.dayRoad = (seed, w) => {
    const T = { n: 'Track of the day', w, h: [], o: [], dice: R.rnd(seed) }; R.lay(T, 'f16'); let k = 0; for (const to of [90, 190, 280]) { while (T.h.length < to) add(T, w, .15 + .12 * k); if (++k < 3) R.lay(T, 'f5 ! f4'); } if (T.dice() < .7) R.lay(T, 'f3 +'); R.lay(T, 'f10 |'); R.settle(T); return R.trackOf({ n: T.n, w, h: T.h, o: T.o, f: T.f });   // (the same numbers as in a link)
  };
  const seedOf = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }, WAYS = [[17], [14], [12], [10], [19, true], [8.5]];
  R.makeDay = (key, ready, later = f => setTimeout(f, 0)) => {
    const s0 = seedOf('day' + key), car = { ...R.CARS.pip, up: [0, 0, 0, 0] }; let k = 0, w = s0 % 6, tr = null, best = null, j = 0;
    const go = () => { if (!tr) { tr = R.dayRoad(s0 + k * 7919, w); best = null; j = 0; } const [v, f] = WAYS[j++], d = R.drive(tr, car, v, 60, f); if (d.ok && !d.tries && (!best || d.n < best.n)) best = d; if (j < WAYS.length && !(best && j > 3)) return later(go); if (best || k > 14) return ready({ tr, n: best ? best.n : 0, k: best ? R.packKeys(best.keys) : '' }); k++; tr = null; later(go); }; go();
  };
})(globalThis.RR);
