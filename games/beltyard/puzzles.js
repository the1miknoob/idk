/* puzzles.js: the small factories. Every one is solved by a program in Node, best = the fewest parts it found. */
'use strict';
const PUZZLES = (() => {
  const { K, KIND, RECIPES } = typeof DATA !== 'undefined' ? DATA : require('./data.js');
  const { Sim } = typeof SIM !== 'undefined' ? SIM : require('./sim.js');
  const B = typeof BUILD !== 'undefined' ? BUILD : require('./build.js');
  const SIGN = { s: K.SMELT, m: K.MAKER, x: K.MIXER, u: K.BUILDER, p: K.SPLIT, f: K.FILTER, t: K.TIN, n: K.BIN };
  // ✏️ EDIT: [name, tip, width, height, supplies [thing, x, y, a second, second thing], trucks [thing, x, y, how many, a second],
  // rocks [x, y, width, height], machines and ways for the solver]. s smelter, m maker, x mixer, u builder, p splitter, f filter, t tunnel, n bin
  const raw = [
    ['Hello, truck', 'Drag a belt from the supply to the truck.', 8, 6, [[9, 0, 2]], [[9, 6, 2]], [], '|A>a'],
    ['Around the rock', 'The belt finds its own way.', 8, 8, [[10, 0, 3]], [[10, 6, 3]], [[3, 1, 2, 6]], '|A>a'],
    ['Two trucks', 'One supply can feed two belts.', 9, 8, [[9, 0, 3]], [[9, 7, 0], [9, 7, 6]], [], '|A>a A>b'],
    ['Melting', 'Machines that touch pass things on without a belt.', 9, 7, [[1, 0, 1]], [[9, 7, 4]], [], 's|A>1 1>a'],
    ['Swap', 'Belts may cross. Just draw over the other one.', 9, 8, [[1, 0, 0], [2, 0, 6]], [[10, 7, 0], [9, 7, 6]], [], 's s|A>1 1>b B>2 2>a'],
    ['First gears', 'Ore, plates, gears.', 9, 8, [[1, 0, 0]], [[14, 7, 6]], [], 's m6|A>1 1>2 2>a'],
    ['One way out', 'Drag out of the middle of a belt to split it.', 10, 8, [[9, 0, 3]], [[9, 8, 0], [9, 8, 6]], [[0, 2, 3, 1], [0, 5, 3, 1], [2, 3, 1, 1]], 'p|A>1 1>a 1>b'],
    ['Mixed bag', 'A filter lets one thing go straight on. The rest goes to the sides.', 9, 9, [[9, 0, 4, 2, 10]], [[9, 7, 0], [10, 7, 7]], [], 'f9|A>1 1>a 1>b'],
    ['Below the wall', 'Tunnels go under rocks. Drag over the wall.', 10, 8, [[9, 0, 1]], [[9, 8, 5]], [[4, 0, 2, 8]], 't|A>1 1>a'],
    ['A wheel', 'Wheels need gears and plates.', 10, 9, [[9, 0, 3]], [[16, 8, 3]], [], 'm6 m8|A>1 A>2 1>2 2>a'],
    ['Wire for two', 'One maker, two trucks.', 9, 9, [[2, 0, 0]], [[15, 7, 1], [15, 7, 6]], [[3, 4, 2, 5]], 's m7|A>1 1>2 2>a 2>b'],
    ['Stone and sand', 'Two smelters and a rock in the middle.', 10, 9, [[4, 0, 0], [5, 0, 7]], [[12, 8, 0], [11, 8, 7]], [[4, 3, 2, 3]], 's s|A>1 1>b B>2 2>a'],
    ['Steel', 'Iron plates and coal in one smelter.', 9, 9, [[1, 0, 0], [3, 0, 7]], [[13, 7, 3]], [], 's s|A>1 1>2 B>2 2>a'],
    ['Twice as fast', 'This truck is in a hurry: one smelter is too slow.', 10, 8, [[1, 0, 3, 3]], [[9, 8, 3, 6, 2]], [], 's s|A>1 A>2 1>a 2>a'],
    ['The chip', 'Wire and an iron plate.', 10, 9, [[9, 0, 1], [10, 0, 6]], [[17, 8, 4]], [], 'm7 m9|B>1 1>2 A>2 2>a'],
    ['Trash day', 'Nobody wants the stones.', 9, 8, [[9, 0, 3, 2, 4]], [[9, 7, 3]], [], 'f9 n|A>1 1>a 1>2'],
    ['Three at once', 'One way out, three trucks.', 10, 10, [[10, 0, 4]], [[10, 8, 0], [10, 8, 4], [10, 8, 8]], [[0, 3, 3, 1], [0, 6, 3, 1], [2, 4, 1, 1]], 'p p|A>1 1>a 1>2 2>b 2>c'],
    ['Wheels from ore', 'Plates go two ways.', 10, 9, [[1, 0, 4]], [[16, 8, 4]], [], 's m6 m8|A>1 1>2 1>3 2>3 3>a'],
    ['Mixed ore', 'Sort first, then melt.', 10, 10, [[1, 0, 4, 2, 2]], [[9, 8, 0], [10, 8, 8]], [], 'f1 s s|A>1 1>2 1>3 2>a 3>b'],
    ['Two walls', 'The smelter has to go in the middle.', 11, 8, [[1, 0, 1]], [[9, 9, 5]], [[3, 0, 1, 8], [7, 0, 1, 8]], 't s t|A>1 1>2 2>3 3>a'],
    ['Plastic', 'Oil and coal in a mixer.', 10, 9, [[8, 0, 0], [3, 0, 7]], [[18, 8, 0], [18, 8, 7]], [], 'x11|A>1 B>1 1>a 1>b'],
    ['Gear rush', 'The truck wants 60 gears a minute.', 10, 8, [[9, 0, 3, 4]], [[14, 8, 3, 5, 1]], [], 'm6 m6|A>1 A>2 1>a 2>a'],
    ['Shells', 'Coal goes to two machines.', 10, 10, [[1, 0, 0], [3, 0, 8]], [[21, 8, 4]], [], 's s m10|A>1 1>2 B>2 B>3 2>3 3>a'],
    ['The engine', 'Three things for one builder.', 10, 10, [[13, 0, 0], [14, 0, 4], [15, 0, 8]], [[19, 8, 4]], [], 'u15|A>1 B>1 C>1 1>a'],
    ['Armor', 'Bricks first.', 10, 9, [[13, 0, 0], [4, 0, 7]], [[22, 8, 4]], [[4, 0, 2, 2]], 's u16|B>1 1>2 A>2 2>a'],
    ['Battery', 'Copper, steel and water.', 10, 10, [[10, 0, 0], [13, 0, 4], [7, 0, 8]], [[20, 8, 1]], [[4, 7, 6, 3]], 'x12|A>1 B>1 C>1 1>a'],
    ['Iron and coal, mixed', 'Sort it, melt it, mix it again.', 10, 10, [[1, 0, 4, 2, 3]], [[13, 8, 4]], [], 'f1 s s|A>1 1>2 2>3 1>3 3>a'],
    ['The computer', 'Sand becomes glass first.', 10, 10, [[17, 0, 0], [18, 0, 4], [5, 0, 8]], [[25, 8, 4]], [], 's u18|C>1 1>2 A>2 B>2 2>a'],
    ['Chips from the ground', 'From two ores to a chip.', 11, 10, [[1, 0, 0], [2, 0, 8]], [[17, 9, 4]], [], 's s m7 m9|A>1 B>2 2>3 3>4 1>4 4>a'],
    ['Engine, step by step', 'Gears and wire come first.', 11, 10, [[13, 0, 0], [9, 0, 4], [10, 0, 8]], [[19, 9, 4]], [], 'm6 m7 u15|B>1 C>2 1>3 2>3 A>3 3>a'],
    ['Gears here, wire there', 'Everything you know in one factory.', 11, 11, [[1, 0, 4, 2, 2]], [[14, 9, 0], [15, 9, 9]], [], 'f1 s s m6 m7|A>1 1>2 1>3 2>4 3>5 4>a 5>b'],
  ];
  const SOL = {   // what, x, y, way, setting
    0: '1.2.3.0.0 1.3.3.0.0 1.4.3.0.0 1.5.3.0.0',
    1: '1.1.5.1.0 1.6.5.3.0 1.1.6.1.0 1.6.6.3.0 1.1.7.0.0 1.2.7.0.0 1.3.7.0.0 1.4.7.0.0 1.5.7.0.0 1.6.7.3.0',
    2: '1.7.2.3.0 1.2.3.0.0 1.3.3.0.0 1.4.3.0.0 1.5.3.0.0 1.6.3.0.0 1.7.3.3.0 1.2.4.0.0 1.3.4.0.0 1.4.4.0.0 1.5.4.0.0 1.6.4.0.0 1.7.4.1.0 1.7.5.1.0',
    3: '11.2.2.0.0 1.4.3.0.0 1.5.3.0.0 1.6.3.0.0 1.7.3.1.0',
    4: '1.1.2.1.0 11.4.2.0.0 1.6.2.0.0 1.7.2.3.0 11.1.3.0.0 1.3.4.0.0 6.4.4.0.0 1.5.4.0.0 1.6.4.0.0 1.7.4.1.0 1.4.5.3.0 1.7.5.1.0 1.2.6.0.0 1.3.6.0.0 1.4.6.3.0',
    5: '11.2.1.0.0 1.3.3.1.0 1.3.4.1.0 1.3.5.0.0 1.4.5.0.0 12.5.5.0.6',
    6: '1.8.2.3.0 1.8.3.3.0 1.2.4.0.0 1.3.4.0.0 1.4.4.0.0 1.5.4.0.0 1.6.4.0.0 1.7.4.0.0 2.8.4.0.0 1.8.5.1.0',
    7: '1.7.2.3.0 1.7.3.3.0 1.2.4.0.0 1.3.4.0.0 1.4.4.0.0 1.5.4.0.0 3.6.4.0.9 1.7.4.3.0 1.6.5.1.0 1.6.6.1.0 1.6.7.0.0',
    8: '1.1.3.1.0 4.1.4.0.0 5.7.4.0.0 1.8.4.1.0',
    9: '1.2.3.0.0 1.3.3.0.0 1.4.3.0.0 12.5.3.0.8 12.2.4.0.6 1.4.4.0.0 1.7.4.0.0',
    10: '1.2.1.0.0 11.3.1.0.0 1.5.2.0.0 1.6.2.1.0 12.6.3.0.7 1.7.5.1.0',
    11: '1.2.1.0.0 1.3.1.0.0 11.4.1.0.0 1.7.1.0.0 1.6.2.0.0 6.7.2.3.0 1.8.2.1.0 1.7.3.3.0 1.8.3.1.0 1.7.4.3.0 1.8.4.1.0 1.7.5.3.0 1.8.5.1.0 11.4.6.0.0 1.6.6.0.0 1.7.6.3.0 1.8.6.1.0 1.2.7.0.0 1.3.7.0.0',
    12: '11.1.2.0.0 1.2.4.1.0 11.1.5.0.0 1.3.5.0.0 1.4.5.0.0 1.5.5.0.0 1.6.5.0.0 1.7.5.3.0',
    13: '11.2.2.0.0 1.4.3.1.0 11.2.4.0.0 1.4.4.0.0 1.5.4.0.0 1.6.4.0.0 1.7.4.0.0',
    14: '1.1.3.0.0 12.2.3.0.9 1.4.4.0.0 1.5.4.0.0 1.6.4.0.0 1.7.4.0.0 1.3.5.3.0 12.2.6.0.7',
    15: '1.2.4.0.0 1.3.4.0.0 3.4.4.0.9 1.5.4.0.0 1.6.4.0.0 14.3.5.0.0 1.4.5.2.0',
    16: '1.7.1.0.0 1.7.2.3.0 1.7.3.3.0 1.7.4.3.0 1.2.5.0.0 1.3.5.0.0 1.4.5.0.0 1.5.5.0.0 1.6.5.0.0 2.7.5.0.0 1.7.6.1.0 2.7.7.0.0 2.8.7.1.0',
    17: '12.3.2.0.6 1.5.3.1.0 11.3.4.0.0 12.5.4.0.8 1.2.5.0.0 1.7.5.0.0',
    18: '1.8.2.3.0 11.7.3.0.0 1.2.5.0.0 1.3.5.0.0 1.4.5.0.0 1.5.5.0.0 3.6.5.0.1 1.7.5.3.0 1.6.6.1.0 11.6.7.0.0',
    19: '1.1.0.0.0 4.2.0.0.0 5.4.0.0.0 1.5.0.1.0 11.4.1.0.0 1.4.3.1.0 4.4.4.0.0 5.9.4.0.0 1.10.4.1.0',
    20: '1.2.1.1.0 16.6.1.0.11 1.1.2.0.0 1.2.2.0.0 1.3.2.0.0 1.4.2.0.0 1.5.2.0.0 1.1.3.3.0 1.7.3.1.0 1.1.4.3.0 1.7.4.1.0 1.1.5.3.0 1.7.5.1.0 1.1.6.3.0 1.7.6.1.0 1.7.7.0.0',
    21: '12.2.2.0.6 1.4.3.0.0 1.5.3.0.0 1.6.3.0.0 1.7.3.0.0 12.2.4.0.6 1.4.4.3.0',
    22: '11.1.2.0.0 1.2.4.1.0 1.2.5.1.0 11.1.6.0.0 1.8.6.3.0 12.3.7.0.10 1.5.7.0.0 1.6.7.0.0 1.7.7.0.0 1.8.7.3.0 1.2.8.0.0',
    23: '1.2.1.1.0 1.2.2.1.0 1.2.3.1.0 1.2.4.1.0 17.2.5.0.15 1.5.5.0.0 1.6.5.0.0 1.7.5.0.0 1.2.8.3.0',
    24: '1.1.2.0.0 17.2.2.0.16 1.5.4.0.0 1.6.4.0.0 1.7.4.0.0 11.1.5.0.0',
    25: '16.1.2.0.12 1.3.2.0.0 1.4.2.0.0 1.5.2.0.0 1.6.2.0.0 1.7.2.0.0 1.2.4.3.0 1.2.5.3.0 1.2.6.3.0 1.2.7.3.0 1.2.8.3.0',
    26: '1.3.3.0.0 1.4.3.0.0 1.5.3.0.0 11.6.3.0.0 1.2.4.0.0 3.3.4.0.1 1.4.4.1.0 11.4.5.0.0 1.6.5.3.0',
    27: '1.2.1.1.0 17.2.2.0.18 1.5.4.0.0 1.6.4.0.0 1.7.4.0.0 1.2.5.3.0 11.1.6.0.0',
    28: '11.2.1.0.0 1.4.2.1.0 12.4.3.0.9 1.6.4.0.0 1.7.4.0.0 1.8.4.0.0 1.4.5.3.0 11.1.6.0.0 12.3.6.0.7',
    29: '1.2.1.1.0 12.0.2.0.6 17.2.2.0.15 1.5.4.0.0 1.6.4.0.0 1.7.4.0.0 1.8.4.0.0 1.2.5.3.0 12.1.6.0.7',
    30: '12.7.1.0.6 11.6.3.0.0 1.2.5.0.0 1.3.5.0.0 1.4.5.0.0 3.5.5.0.1 1.6.5.3.0 1.5.6.1.0 11.5.7.0.0 12.7.8.0.7',
  };
  const list = raw.map((a, i) => {
    const [mach, ways] = a[7].split('|'), nodes = mach ? mach.split(' ').map(q => ({ k: SIGN[q[0]], set: +q.slice(1) || 0 })) : [];
    const parts = SOL[i] ? SOL[i].split(' ').map(q => { const v = q.split('.').map(Number); return { k: v[0], x: v[1], y: v[2], d: v[3] | 0, set: v[4] | 0 }; }) : [];
    return { id: i + 1, name: a[0], tip: a[1], w: a[2], h: a[3], src: a[4], dst: a[5], rocks: a[6], nodes, ways: ways.split(' '), sol: parts, best: parts.length,
      kinds: [K.BELT, ...new Set(nodes.map(n => n.k))], recipes: [...new Set(nodes.map(n => n.set).filter((s, j) => RECIPES[s] && RECIPES[s].by === nodes[j].k))] };
  });
  function make(p) {                                      // the empty puzzle, ready to build
    const s = new Sim(p.w, p.h); s.freePower = true;
    for (const [x, y, w, h] of p.rocks) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) s.ground[(y + j) * p.w + x + i] = 9;
    for (const [set, x, y, rate, mix] of p.src) s.place({ k: K.SOURCE, x, y, set, rate: rate || 2, mix, fixed: 1 });
    for (const [set, x, y, need, rate] of p.dst) s.place({ k: K.SINK, x, y, set, need: need || 6, rate: rate || 0, fixed: 1 });
    return s;
  }
  const stars = (p, n) => n <= p.best ? 3 : n <= Math.ceil(p.best * 1.35) + 1 ? 2 : 1;
  // the puzzle of the day: one of the harder ones, turned, mirrored and with new rocks where the solution doesn't need the room
  function daily(day) {
    const r = B.rng(day * 7919 + 11), p = JSON.parse(JSON.stringify(list[8 + (day * 5 + (r() * 3 | 0)) % (list.length - 8)])), old = p.best;
    const spin = () => { const h = p.h, f = (x, y, s) => [h - y - s, x]; for (const a of p.src.concat(p.dst)) [a[1], a[2]] = f(a[1], a[2], 2); p.rocks = p.rocks.map(([x, y, w, q]) => [h - y - q, x, q, w]); p.sol = B.turn(p.sol, h); [p.w, p.h] = [p.h, p.w]; };
    const flip = () => { const w = p.w; for (const a of p.src.concat(p.dst)) a[1] = w - a[1] - 2; p.rocks = p.rocks.map(([x, y, q, h]) => [w - x - q, y, q, h]); p.sol = B.flip(p.sol, w); };
    for (let i = r() * 4 | 0; i > 0; i--) spin(); if (r() < .5) flip();
    const s = make(p), used = new Set(); for (const q of p.sol) for (let j = 0; j < KIND[q.k].s; j++) for (let i = 0; i < KIND[q.k].s; i++) used.add((q.y + j) * p.w + q.x + i);
    for (let i = 0, n = 3 + r() * 5; i < 60 && n > 0; i++) { const x = r() * p.w | 0, y = r() * p.h | 0, t = y * p.w + x; if (used.has(t) || s.kind[t] || s.ground[t]) continue; s.ground[t] = 9; p.rocks.push([x, y, 1, 1]); n--; }
    return Object.assign(p, { id: 'day', name: 'Puzzle of the day', tip: p.tip, best: old, day });
  }
  function test(p, parts, steps = 3600) {                 // does it work? (used by the solver and the tests)
    const s = make(p); s.edit(parts); if (s.parts() !== parts.length) return 0;
    for (let i = 0; i < steps; i++) { s.step(); if (i % 30 === 0 && s.solved()) return i; }
    return 0;
  }
  return { list, make, stars, daily, test };
})();
if (typeof module !== 'undefined') module.exports = PUZZLES;
