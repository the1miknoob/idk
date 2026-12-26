'use strict';
/* Crumbs, part 7: the challenges. Each one is a small world, a goal, and a few blocks to use.
   ✏️ EDIT: give = what you get, stars = [blocks for 3 stars, blocks for 2 stars], say = the task, hint = the 💡 button.
   Places are counted in blocks: 0, 0 is top left, 111, 111 is bottom right. */
const Levels = (() => {
  const NODE = typeof module !== 'undefined', { ID, MATS } = NODE ? require('./stuff.js') : Stuff, E = NODE ? require('./engine.js') : Engine, Wo = NODE ? require('./worlds.js') : Worlds, SIZE = 112;
  const ground = (p, y = 100, x0 = 1, x1 = 110) => { p.rect(x0, y, x1, 110, 'stone'); p.rect(x0, y, x1, y + 3, 'soil'); p.grass(x0, x1, .5, 2); };
  const bucket = (p, x0, y0, x1, y1, m = 'metal') => { p.rect(x0, y0, x0 + 1, y1, m); p.rect(x1 - 1, y0, x1, y1, m); p.rect(x0, y1 - 1, x1, y1, m); };
  const tap = (p, x, y) => { p.rect(x, y, x + 7, y + 7, 'switch', 0); p.rect(x + 8, y, x + 11, y + 7, 'battery'); p.text(x, y - 7, 'TAP'); };

  /* mazes: turn the world, and the sand slides until something stops it. The smallest numbers of turns were found by trying every way with real sand. */
  function maze(seed, n, drains = 0) {
    let s = seed; const rnd = k => (s = s * 16807 % 2147483647) % k, R = [], D = [], seen = [], at = (i, j) => j * n + i, DIRS = [['left', -1, 0], ['up', 0, -1], ['down', 0, 1], ['right', 1, 0]];
    for (let k = 0; k < n * n; k++) { R[k] = D[k] = true; }
    const go = (i, j) => { seen[at(i, j)] = true; const o = [0, 1, 2, 3]; for (let k = 3; k; k--) { const q = rnd(k + 1), t = o[k]; o[k] = o[q]; o[q] = t; } for (const k of o) { const [, a, b] = DIRS[k], u = i + a, v = j + b; if (u < 0 || v < 0 || u >= n || v >= n || seen[at(u, v)]) continue; if (a) R[at(Math.min(i, u), j)] = false; else D[at(i, Math.min(j, v))] = false; go(u, v); } }; go(rnd(n), rnd(n));
    for (let k = 0; k < n; k++) { const i = rnd(n - 1), j = rnd(n - 1); if (rnd(2)) R[at(i, j)] = false; else D[at(i, j)] = false; }
    const free = (i, j, a, b) => a > 0 ? i < n - 1 && !R[at(i, j)] : a < 0 ? i > 0 && !R[at(i - 1, j)] : b > 0 ? j < n - 1 && !D[at(i, j)] : j > 0 && !D[at(i, j - 1)];
    const slide = (c, a, b) => { let i = c % n, j = c / n | 0; while (free(i, j, a, b)) { i += a; j += b; } return at(i, j); };
    const from = slide(rnd(n * n), 0, 1), way = { [from]: [] }, todo = [from]; let end = from;
    while (todo.length) { const c = todo.shift(); end = c; for (const [name, a, b] of DIRS) { const q = slide(c, a, b); if (!way[q]) { way[q] = [...way[c], name]; todo.push(q); } } }
    const path = way[end], on = new Set([from, end]); { let c = from; for (const w of path) { const [, a, b] = DIRS.find(d => d[0] === w); let i = c % n, j = c / n | 0; while (free(i, j, a, b)) { i += a; j += b; on.add(at(i, j)); } c = at(i, j); } }
    const bad = Object.keys(way).map(Number).filter(c => !on.has(c)).slice(0, drains), c = Math.floor(110 / n), X = i => 1 + i * c + (110 - n * c >> 1), zone = [X(end % n) + 3, X(end / n | 0) + 3, X(end % n) + c - 4, X(end / n | 0) + c - 4];
    return { path, zone, build(p) {
      p.rect(1, 1, 110, 110, 'stone'); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = X(i), y = X(j); p.rect(x + 2, y + 2, x + c - 3, y + c - 3, 'air'); if (!R[at(i, j)]) p.rect(x + c - 2, y + 2, x + c + 1, y + c - 3, 'air'); if (!D[at(i, j)]) p.rect(x + 2, y + c - 2, x + c - 3, y + c + 1, 'air'); }
      for (const q of bad) { const x = X(q % n), y = X(q / n | 0); for (const [, a, b] of DIRS) if (!free(q % n, q / n | 0, a, b)) p.rect(x + (a > 0 ? c - 3 : 2), y + (b > 0 ? c - 3 : 2), x + (a < 0 ? 2 : c - 3), y + (b < 0 ? 2 : c - 3), 'drain'); }
      const x = X(from % n), y = X(from / n | 0); p.rect(x + 4, y + c - 10, x + c - 5, y + c - 3, 'sand');
    } };
  }
  const M1 = maze(7, 5), M2 = maze(9, 5, 2), M3 = maze(9, 6, 3), turn = (id, name, m, par, sky, say) => ({ id, name, sky, turns: 1, say, hint: 'Think backwards: how could the sand slide into the yellow box?', lost: 'A drain swallowed your sand.', stars: [par, par + 3], m, goals: [{ in: m.zone, of: ['sand'], n: 45 }, { safe: ['sand'], min: .5 }], build: m.build });

  const LIST = [
    { id: 'bucket', name: 'Into the bucket', sky: 'day', ghost: [37, 43, 78, 78], give: { wood: 200 }, stars: [90, 130], say: 'Draw a slide from the tank to the bucket. Then tap the red switch.', hint: 'One straight line is enough. Start right under the little door.',
      goals: [{ in: [80, 80, 104, 97], of: ['water'], n: 220 }], build(p) {
        ground(p); p.box(4, 16, 34, 42, 2, 'brick'); p.rect(6, 22, 32, 40, 'water'); p.rect(33, 35, 34, 40, 'door'); p.rect(8, 43, 10, 99, 'wood'); p.rect(28, 43, 30, 99, 'wood');
        tap(p, 44, 14); p.path(1, 'wire', 35, 18, 43, 18); p.path(1, 'wire', 35, 18, 35, 35); bucket(p, 78, 80, 106, 99); p.tree(56, 17); p.flower(68); p.flower(18);
      } },
    { id: 'tree', name: 'Green thumb', sky: 'day', size: 3, give: { seed: 12, water: 160 }, stars: [60, 90], say: 'Grow a little garden in the big pot.', hint: 'A few seeds first, then a little water on them. Trees have the most leaves.',
      goals: [{ make: ['leaf'], n: 60 }], build(p) { ground(p); p.rect(38, 82, 74, 99, 'brick'); p.rect(35, 80, 77, 82, 'brick'); p.rect(41, 80, 71, 97, 'air'); p.rect(41, 84, 71, 97, 'soil'); p.house(8, 18, 14, 'brick', 'wood'); p.flower(86); p.flower(94); p.flower(103); } },
    { id: 'rocket', name: 'Rocket launch', sky: 'night', size: 1, give: { fuse: 220 }, stars: [115, 150], say: 'Bring the fire to the rockets with a fuse.', hint: 'Start on the lava. Go over the rock, not around it. The line tool helps.',
      goals: [{ gone: ['firework'] }], build(p) {
        ground(p); bucket(p, 4, 84, 22, 99, 'brick'); p.rect(6, 89, 20, 97, 'lava'); p.rect(12, 95, 14, 97, 'source', ID.lava); for (let k = 0; k < 14; k++) p.rect(46 - k * .3, 54 + k * 3.4, 56 + k * .4, 100, 'stone'); p.rect(66, 98, 80, 103, 'water');
        p.rect(88, 64, 89, 99, 'metal'); p.rect(103, 64, 104, 99, 'metal'); p.line(89, 98, 103, 66, 1, 'metal'); p.rect(84, 62, 108, 63, 'metal'); p.rect(84, 61, 108, 61, 'fuse'); for (let k = 0; k < 5; k++) p.rect(86 + k * 5, 58, 87 + k * 5, 60, 'firework');
      } },
    { id: 'lights', name: 'Lights on', sky: 'cave', size: 1, give: { wire: 320 }, stars: [184, 225], say: 'Connect all three lamps to the battery.', hint: 'One wire can feed many lamps. Look for the shortest way for all of them.',
      goals: [{ lit: [[14, 24], [96, 18], [96, 68]] }], build(p) { p.rect(1, 100, 110, 110, 'stone'); p.rect(52, 92, 59, 99, 'battery'); p.rect(10, 20, 19, 29, 'lamp', 1); p.rect(92, 14, 101, 23, 'lamp', 3); p.rect(92, 64, 101, 73, 'lamp', 4); p.rect(34, 40, 38, 99, 'stone'); p.rect(72, 30, 76, 80, 'stone'); p.rect(1, 1, 110, 4, 'stone'); for (let x = 8; x < 106; x += 9) p.rect(x, 5, x + 3, 6 + x * 7 % 5, 'stone'); for (const x of [6, 26, 104]) p.shroom(x, 5, x % 4 + 1); } },
    { id: 'crow', name: 'The thirsty bird', sky: 'day', size: 5, give: { gravel: 340 }, stars: [240, 285], say: 'The water is too low. Get it over the edge and into the bucket.', hint: 'Whatever sinks pushes the water up.',
      goals: [{ in: [66, 80, 96, 97], of: ['water'], n: 60 }], build(p) { ground(p); p.rect(14, 44, 15, 99, 'glass'); p.rect(40, 54, 41, 99, 'glass'); p.rect(14, 98, 41, 99, 'glass'); p.rect(16, 60, 39, 97, 'water'); p.line(42, 56, 64, 78, 2, 'glass'); bucket(p, 64, 80, 98, 99); p.tree(105, 22, 1); } },
    turn('turn1', 'Turn the world', M1, 4, 'space', 'Get the sand into the yellow box. Swipe, or use the arrows.'),
    { id: 'ice', name: 'Frozen pipes', sky: 'night', room: -6, size: 4, give: { salt: 260 }, stars: [130, 180], say: 'It is freezing cold, and the water is ice. Get it into the bucket.', hint: 'In winter people throw something on icy streets. You have it.',
      goals: [{ in: [74, 78, 102, 97], of: ['water', 'saltw'], n: 70 }], build(p) { p.rect(1, 100, 110, 110, 'stone'); p.rect(1, 98, 110, 99, 'snow'); p.rect(4, 20, 5, 46, 'stone'); p.rect(4, 45, 36, 46, 'stone'); for (let x = 6; x < 36; x++) p.rect(x, 22 + (x - 6) * .5, x, 44, 'ice'); p.rect(8, 47, 12, 99, 'stone'); p.rect(28, 47, 32, 99, 'stone'); p.pine(42, 30); p.pine(55, 20); p.line(34, 48, 70, 77, 2, 'stone'); bucket(p, 72, 78, 104, 99); } },
    { id: 'acid', name: 'Not on wood', sky: 'dusk', hold: true, size: 2, give: { glass: 170, wood: 200 }, stars: [100, 140], say: 'Build a slide for the acid. Then press ▶.', hint: 'Acid eats wood and stone. It can not eat glass.',
      goals: [{ in: [6, 78, 32, 97], of: ['acid'], n: 160 }], build(p) { ground(p); p.box(78, 14, 108, 40, 2, 'glass'); p.rect(80, 20, 106, 38, 'acid'); p.rect(78, 34, 79, 38, 'air'); p.rect(82, 41, 83, 99, 'glass'); p.rect(104, 41, 105, 99, 'glass'); bucket(p, 4, 78, 34, 99, 'glass'); p.shroom(58, 6, 2); p.shroom(66, 9, 5); } },
    { id: 'glass', name: 'Glass factory', sky: 'dusk', size: 5, give: { lava: 260 }, stars: [100, 150], say: 'Turn the sand into glass.', hint: 'Sand melts when it gets really hot. Spread the lava.',
      goals: [{ make: ['glass'], n: 50 }], build(p) { ground(p); p.rect(18, 86, 94, 99, 'brick'); p.rect(22, 86, 90, 95, 'sand'); p.house(2, 13, 12, 'brick', 'brick'); } },
    { id: 'salty', name: 'Salty light', sky: 'night', size: 3, give: { salt: 170, sand: 90 }, stars: [85, 125], say: 'The wires end in the water. Make the lamp shine.', hint: 'Electricity can not run through fresh water. Through salt water it can.',
      goals: [{ lit: [[90, 54]] }], build(p) { ground(p); p.rect(32, 74, 80, 99, 'stone'); p.rect(36, 74, 76, 95, 'air'); p.rect(36, 84, 76, 95, 'water'); p.rect(38, 56, 40, 95, 'metal'); p.rect(72, 56, 74, 95, 'metal'); p.rect(14, 52, 23, 61, 'battery'); p.path(1, 'wire', 24, 57, 37, 57); p.path(1, 'wire', 75, 57, 84, 57); p.rect(85, 50, 96, 61, 'lamp', 0); p.rect(17, 62, 19, 99, 'wood'); p.rect(90, 62, 92, 99, 'wood'); } },
    { id: 'rain', name: 'Lava rain', sky: 'dusk', hold: true, size: 2, give: { brick: 170 }, stars: [80, 120], say: 'Protect the wooden hut from the lava. Then press ▶.', hint: 'Bricks do not burn. A sloped roof sends the lava to the side.', lost: 'The hut is on fire.',
      goals: [{ safe: ['wood'], in: [36, 60, 72, 100], hide: 1, min: .86, secs: 12 }], build(p) { p.rect(1, 100, 80, 110, 'stone'); p.rect(81, 108, 110, 110, 'stone'); p.rect(108, 80, 110, 110, 'stone'); p.house(42, 22, 13, 'wood', 'wood'); p.box(36, 8, 70, 26, 2, 'brick'); p.rect(38, 8, 68, 9, 'air'); p.rect(38, 13, 68, 24, 'lava'); p.rect(49, 25, 57, 26, 'air'); } },
    turn('turn2', 'Mind the drains', M2, 6, 'space', 'Sand into the yellow box. Stay away from the drains.'),
    { id: 'bang', name: 'Big bang', sky: 'dusk', size: 4, give: { tnt: 120, fire: 12 }, stars: [48, 80], say: 'Blow a hole into the dam. The water has to get to the right side.', hint: 'Put the TNT right on the wall, but not at the bottom: the rubble would block the hole. Then a little fire.',
      goals: [{ in: [58, 78, 109, 103], of: ['water'], n: 400 }], build(p) { p.rect(1, 104, 110, 110, 'stone'); p.rect(2, 48, 38, 103, 'water'); p.rect(39, 42, 44, 103, 'stone'); p.rect(1, 104, 110, 105, 'wall'); p.shroom(100, 7, 3); p.shroom(106, 4, 1); } },
    { id: 'goo', name: 'Goo alarm', sky: 'dusk', wait: true, size: 5, give: { soap: 240 }, stars: [90, 140], say: 'Hungry goo is coming! It starts to move when you do. Save the house.', hint: 'Soap kills goo. Pour it right on top.', lost: 'The goo ate the house.',
      goals: [{ gone: ['goo'] }, { safe: ['wood', 'brick'], in: [64, 50, 106, 100], hide: 1, min: .7 }], build(p) { p.rect(1, 100, 110, 110, 'wall'); p.rect(10, 95, 19, 99, 'goo'); p.rect(24, 97, 44, 99, 'soil'); p.grass(24, 44, .8, 3); p.rect(45, 97, 70, 99, 'soil'); p.grass(46, 70, .8, 2); p.house(72, 24, 16, 'brick', 'wood'); p.tree(48, 26); p.flower(32); p.flower(60); } },
    { id: 'pump', name: 'Uphill', sky: 'day', size: 2, dir: 0, give: { pump: 20, wire: 90 }, stars: [52, 75], say: 'Water never flows up. Make it flow up anyway.', hint: 'Put pumps with an ↑ into the pipe, next to the metal. Then wire the metal to the battery.',
      goals: [{ in: [60, 42, 104, 57], of: ['water'], n: 200 }], build(p) { p.rect(1, 100, 110, 110, 'stone'); p.rect(2, 78, 48, 99, 'stone'); p.rect(6, 78, 47, 95, 'water'); p.rect(48, 34, 49, 99, 'glass'); p.rect(53, 40, 54, 99, 'glass'); p.rect(48, 97, 54, 99, 'glass'); p.rect(48, 90, 49, 95, 'air'); p.rect(50, 78, 52, 96, 'water'); p.rect(53, 84, 54, 87, 'metal'); bucket(p, 58, 42, 106, 59, 'stone'); p.rect(55, 42, 57, 44, 'stone'); p.rect(94, 60, 98, 99, 'stone'); p.rect(70, 92, 79, 99, 'battery'); } },
    { id: 'steam', name: 'Full steam', sky: 'dusk', size: 4, give: { lava: 300 }, stars: [200, 240], say: 'Make steam. The steam turns the turbine, and the lamp shines.', hint: 'Pour the lava in on the right, until it touches the metal under the kettle.',
      goals: [{ lit: [[88, 60]] }], build(p) { p.rect(1, 104, 110, 110, 'stone'); p.box(20, 44, 50, 90, 3, 'brick'); p.rect(23, 87, 47, 90, 'metal'); p.rect(23, 76, 47, 86, 'water'); p.rect(17, 96, 61, 103, 'brick'); p.rect(17, 91, 22, 95, 'brick'); p.rect(59, 84, 61, 95, 'brick'); p.rect(48, 47, 50, 55, 'air'); p.rect(48, 44, 80, 46, 'brick'); p.rect(48, 56, 80, 58, 'brick'); p.rect(78, 20, 80, 46, 'brick'); p.rect(70, 20, 72, 44, 'brick'); p.rect(73, 44, 77, 46, 'air'); p.rect(78, 44, 80, 58, 'brick'); p.rect(58, 52, 61, 55, 'turbine'); p.path(1, 'wire', 60, 56, 60, 61); p.path(1, 'wire', 60, 61, 82, 61); p.rect(83, 55, 94, 66, 'lamp', 2); p.rect(88, 67, 89, 103, 'metal'); p.shroom(100, 8, 2, 104); } },
    turn('turn3', 'The big maze', M3, 8, 'space', 'Many turns, many drains. Take your time.'),
    { id: 'machine', name: 'The great machine', sky: 'cave', size: 1, give: { fuse: 130, wood: 130, wire: 60 }, stars: [215, 260], say: 'Lava, TNT, water, touch pad, lamp: close the three gaps.', hint: 'Fuse from the lava to the TNT. Wood from the tank to the touch pad. Wire up to the lamp.',
      goals: [{ lit: [[88, 16]] }], build(p) { p.rect(1, 104, 110, 110, 'stone'); p.rect(1, 1, 110, 3, 'stone'); bucket(p, 4, 88, 20, 103, 'brick'); p.rect(6, 92, 18, 101, 'lava'); p.rect(11, 99, 13, 101, 'source', ID.lava); p.box(22, 18, 54, 46, 2, 'stone'); p.rect(24, 22, 52, 44, 'water'); p.rect(55, 38, 57, 43, 'tnt'); p.rect(28, 4, 30, 17, 'stone'); p.rect(46, 4, 48, 17, 'stone'); bucket(p, 90, 88, 104, 103, 'stone'); p.rect(92, 100, 102, 101, 'touch'); p.path(1, 'wire', 103, 100, 107, 100); p.path(1, 'wire', 107, 58, 107, 100); p.rect(82, 10, 93, 21, 'lamp', 6); p.path(1, 'wire', 94, 16, 98, 16); p.shroom(70, 7, 2); p.shroom(76, 4, 4); } },
  ];

  /* ---- is it done? ---- */
  const amount = (keys, z = [1, 1, SIZE - 2, SIZE - 2]) => { const o = E.cur, ids = keys.map(k => ID[k]); let n = 0; for (let y = z[1]; y <= z[3]; y++) for (let x = z[0]; x <= z[2]; x++) if (ids.includes(o.type[y * o.w + x])) n++; return n; };
  const begin = d => d.goals.map(q => q.lit ? 0 : amount(q.of || q.make || q.gone || q.safe, q.in));
  function check(lv) {                                  // lv.data = the amounts at the start, lv.t = steps so far
    const o = E.cur; let p = 0, n = 0, text = [], done = true, lost = false;
    lv.d.goals.forEach((q, k) => {
      const v0 = lv.data ? lv.data[k] : 1; let f = 1, v;
      if (q.lit) { v = q.lit.filter(([x, y]) => o.life[y * o.w + x] > 0).length; f = v / q.lit.length; text.push(q.lit.length > 1 ? `${v} of ${q.lit.length} lamps` : v ? 'Light!' : 'Still dark'); }
      else if (q.gone) { v = amount(q.gone); f = Math.min(1, (v0 - v) / (v0 * .88 || 1)); text.push(f < 1 ? `${v} left` : 'All gone'); }
      else if (q.safe) { v = amount(q.safe, q.in); if (v < q.min * v0) lost = true; if (!q.secs) return; f = Math.min(1, lv.t / 60 / q.secs); text.push(f < 1 ? `${Math.ceil(q.secs - lv.t / 60)} seconds to go` : 'Safe!'); }
      else { v = amount(q.of || q.make, q.in) - (q.make ? v0 : 0); f = Math.min(1, v / q.n); text.push(`${Math.max(0, Math.min(v, q.n))} of ${q.n}`); }
      p += f; n++; if (f < 1) done = false;
    });
    return { p: p / n, text: text.join(', '), done: done && !lost, lost };
  }
  function build(k) { const d = LIST[k], o = E.make(SIZE, SIZE, d.room); o.sky = d.sky; o.name = d.name; E.use(o); d.build(Wo.painter()); return o; }
  return { LIST, build, begin, check, maze, amount };
})();
if (typeof module !== 'undefined') module.exports = Levels;
