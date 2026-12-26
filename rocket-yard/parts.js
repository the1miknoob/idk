'use strict';
// The parts and the ready-made rockets. One block of the grid is one meter.
var RY = globalThis.RY || (globalThis.RY = {});
(() => {
  // ✏️ EDIT: m = empty weight (tonnes), fuel = tonnes of fuel, F = push (kilonewtons, in space), ve = how fast the gas shoots out [in thick air, in space],
  // tough = survives a bump at this speed (m/s), hot = how much heat it takes, turn = how well it can turn the rocket, price = coins
  const P = RY.parts = {
    pod: { n: 'Capsule', cat: 'crew', k: 'brain', w: 2, h: 2, m: .9, crew: 1, turn: 45, tough: 12, hot: 1.25, cap: .4, price: 60, line: 'One seat, one window, one brave pilot.' },
    probe: { n: 'Robot brain', cat: 'crew', k: 'brain', w: 2, h: 1, m: .25, turn: 25, tough: 9, hot: .8, price: 40, line: 'Flies without a crew. Small and light.' },
    cabin: { n: 'Moon cabin', cat: 'crew', k: 'brain', w: 2, h: 2, m: .5, crew: 1, turn: 40, tough: 10, hot: .45, cap: .7, price: 80, line: 'A light home for moons. It melts in air.' },
    pod3: { n: 'Big capsule', cat: 'crew', k: 'brain', w: 4, h: 3, m: 2.6, crew: 3, turn: 130, tough: 13, hot: 1.4, cap: .4, price: 170, line: 'Room for three.' },

    t1: { n: 'Tank S', cat: 'fuel', k: 'tank', w: 2, h: 1, m: .18, fuel: 1.5, tough: 7, hot: .6, price: 14, line: 'A snack for engines.' },
    t2: { n: 'Tank M', cat: 'fuel', k: 'tank', w: 2, h: 2, m: .34, fuel: 3, tough: 7, hot: .6, price: 26, line: 'The one you will use most.' },
    t4: { n: 'Tank L', cat: 'fuel', k: 'tank', w: 2, h: 4, m: .64, fuel: 6, tough: 7, hot: .6, price: 48, line: 'More fuel flies longer, but weighs more too.' },
    ts: { n: 'Side tank', cat: 'fuel', k: 'tank', w: 1, h: 3, m: .13, fuel: 1.1, tough: 7, hot: .6, price: 14, line: 'Slim. Fits on the side.' },
    f2: { n: 'Fat tank', cat: 'fuel', k: 'tank', w: 4, h: 2, m: 1.3, fuel: 12, tough: 7, hot: .6, price: 90, line: 'Four times the fuel of Tank M.' },
    f4: { n: 'Giant tank', cat: 'fuel', k: 'tank', w: 4, h: 4, m: 2.5, fuel: 24, tough: 7, hot: .6, price: 170, line: 'For trips to other planets.' },

    spark: { n: 'Spark', cat: 'engines', k: 'engine', w: 2, h: 1, m: .3, F: 42, ve: [1250, 1950], gim: .08, tough: 7, hot: 1, price: 40, line: 'Small. Good for the upper part of a rocket.' },
    thump: { n: 'Thumper', cat: 'engines', k: 'engine', w: 2, h: 2, m: .95, F: 215, ve: [1450, 1620], gim: .1, tough: 10, hot: 1.2, price: 70, line: 'Strong at the ground. Your first launch engine.' },
    bell: { n: 'Longbell', cat: 'engines', k: 'engine', w: 2, h: 2, m: .6, F: 105, ve: [650, 2400], gim: .06, tough: 7, hot: 1, price: 110, line: 'Its long bell saves fuel, but only works well in space.' },
    whale: { n: 'Whale', cat: 'engines', k: 'engine', w: 4, h: 3, m: 4, F: 950, ve: [1500, 1700], gim: .09, tough: 8, hot: 1.3, price: 240, line: 'Lifts giants. Very loud.' },
    atom: { n: 'Kettle', cat: 'engines', k: 'engine', w: 2, h: 3, m: 1.7, F: 75, ve: [500, 3800], gim: .05, tough: 6, hot: 1, price: 300, line: 'An atomic kettle: goes far on little fuel. Space only.' },
    ion: { n: 'Whisper', cat: 'engines', k: 'ion', w: 2, h: 1, m: .25, F: 7, ve: [0, 14000], gim: .05, tough: 6, hot: .8, price: 260, line: 'Pushes like a sheet of paper, but almost forever. Each one needs two sun panels.' },
    cracker: { n: 'Firecracker', cat: 'engines', k: 'solid', w: 1, h: 4, m: .28, fuel: 1.7, F: 95, ve: [1250, 1400], gim: 0, tough: 7, hot: .8, cap: .15, price: 30, line: 'Solid fuel: once lit, nothing stops it.' },
    log: { n: 'Big stick', cat: 'engines', k: 'solid', w: 2, h: 6, m: 1.2, fuel: 8.5, F: 380, ve: [1300, 1450], gim: 0, tough: 7, hot: .8, cap: .15, price: 95, line: 'A lot of push for little money. No off switch.' },

    nose: { n: 'Nose cone', cat: 'body', k: 'body', w: 2, h: 1, m: .06, tough: 6, hot: 1.3, cap: .12, price: 8, line: 'Cuts through the air.' },
    tip: { n: 'Small tip', cat: 'body', k: 'body', w: 1, h: 1, m: .03, tough: 6, hot: 1.3, cap: .12, price: 4, line: 'A hat for side tanks.' },
    dome: { n: 'Big nose', cat: 'body', k: 'body', w: 4, h: 2, m: .3, tough: 6, hot: 1.3, cap: .12, price: 20, line: 'For wide rockets.' },
    fin: { n: 'Fin', cat: 'body', k: 'fin', root: 1, w: 1, h: 2, m: .05, tough: 10, hot: 1.2, price: 8, line: 'At the bottom it keeps your rocket pointing forward.' },
    wing: { n: 'Wing', cat: 'body', k: 'fin', root: 1, w: 2, h: 3, m: .16, tough: 7, hot: 1.2, price: 18, line: 'A fin for giants.' },
    sep: { n: 'Splitter', cat: 'body', k: 'sep', w: 2, h: 1, m: .05, tough: 7, hot: 1, price: 12, line: 'Lets go of everything below it when that is empty.' },
    sep4: { n: 'Big splitter', cat: 'body', k: 'sep', w: 4, h: 1, m: .16, tough: 7, hot: 1, price: 26, line: 'The same, for wide rockets.' },
    clip: { n: 'Side clip', cat: 'body', k: 'clip', w: 1, h: 1, m: .04, tough: 7, hot: 1, price: 12, line: 'Holds a booster on the side and lets it go when it is empty.' },
    adapt: { n: 'Adapter', cat: 'body', k: 'body', w: 4, h: 1, m: .2, tough: 7, hot: 1, cap: .35, price: 14, line: 'Puts a slim rocket on a wide one.' },
    beam: { n: 'Beam', cat: 'body', k: 'body', w: 1, h: 1, m: .04, tough: 9, hot: 1, price: 3, line: 'For anything you can think of.' },
    beam2: { n: 'Frame', cat: 'body', k: 'body', w: 2, h: 1, m: .07, tough: 9, hot: 1, price: 5, line: 'Light and strong.' },

    chute: { n: 'Parachute', cat: 'land', k: 'chute', w: 2, h: 1, m: .1, A: 480, tough: 10, hot: 1.2, cap: .3, price: 20, line: 'Opens by itself when it is safe. Needs air.' },
    pack: { n: 'Side parachute', cat: 'land', k: 'chute', root: 1, w: 1, h: 1, m: .07, A: 330, tough: 10, hot: 1.1, price: 16, line: 'For the side. Heavy things need a few.' },
    shield: { n: 'Heat shield', cat: 'land', k: 'shield', w: 2, h: 1, m: .22, tough: 14, hot: 30, price: 30, line: 'Goes under the capsule. Fall with this side first.' },
    shield4: { n: 'Big heat shield', cat: 'land', k: 'shield', w: 4, h: 1, m: .8, tough: 14, hot: 30, price: 60, line: 'For the big capsule.' },
    leg: { n: 'Leg', cat: 'land', k: 'leg', root: 1, w: 1, h: 2, m: .06, tough: 13, hot: 1, price: 14, line: 'Folds out before you land.' },

    sat: { n: 'Satellite', cat: 'cargo', k: 'cargo', w: 2, h: 2, m: .6, tough: 7, hot: .8, cap: .3, price: 50, line: 'Put a splitter under it, then let it go in space.' },
    rover: { n: 'Rover', cat: 'cargo', k: 'cargo', w: 2, h: 1, m: .35, tough: 12, hot: 1, price: 70, line: 'Drives around after you land.' },
    lab: { n: 'Science box', cat: 'cargo', k: 'cargo', w: 2, h: 1, m: .15, tough: 9, hot: .9, price: 30, line: 'Measures every new place. More science for you.' },
    dock: { n: 'Docking ring', cat: 'cargo', k: 'dock', w: 2, h: 1, m: .12, tough: 9, hot: .9, cap: .5, price: 40, line: 'Goes on top. Hooks two ships together.' },
    panel: { n: 'Sun panel', cat: 'cargo', k: 'panel', root: 1, w: 1, h: 2, m: .05, tough: 5, hot: .6, price: 20, line: 'Turns light into power for the Whisper engine.' },
    puff: { n: 'Puffers', cat: 'cargo', k: 'rcs', root: 1, w: 1, h: 1, m: .04, tough: 8, hot: 1, price: 15, line: 'Little air jets: turn faster and move sideways in space.' },
    duck: { n: 'Rubber duck', cat: 'cargo', k: 'cargo', w: 1, h: 1, m: .01, tough: 99, hot: 99, price: 1, line: 'It can not be broken. Nobody knows why.' }
  };
  for (const id in P) { const p = P[id]; p.id = id; p.m *= 1000; p.fuel = (p.fuel || 0) * 1000; p.F = (p.F || 0) * 1000; p.turn = (p.turn || 0) * 1000; if (p.cap == null) p.cap = .85; }
  RY.cats = [['crew', 'Crew', '👤'], ['fuel', 'Fuel', '⛽'], ['engines', 'Engines', '🔥'], ['body', 'Body', '🧱'], ['land', 'Landing', '🪂'], ['cargo', 'Cargo', '📦']];
  RY.COLS = 16; RY.ROWS = 40; // the building grid

  // a tower from top to bottom, plus things on both sides: [part, height above the bottom, blocks of space to the tower]
  const tower = RY.tower = (n, stack, sides = [], line = '') => {
    const p = [], w = {}; let y = 0;
    for (const t of [...stack].reverse()) { const d = P[t]; p.push([t, 8 - d.w / 2, y, 0]); for (let i = 0; i < d.h; i++) w[y + i] = d.w / 2; y += d.h; }
    for (const [t, sy, gap = 0, at] of sides) { const d = P[t], half = at != null ? at : w[sy] || 1; p.push([t, 8 + half + gap, sy, 0], [t, 8 - half - gap - d.w, sy, 1]); }
    return { n, p, line };
  };
  // ✏️ EDIT: ready-made rockets (top to bottom, then the things on the sides)
  RY.ready = {
    hopper: tower('Hopper', ['chute', 'pod', 't2', 'thump'], [['fin', 0]], 'Small and friendly. Goes straight up.'),
    arrow: tower('Arrow', ['chute', 'pod', 't4', 't1', 'thump'], [['fin', 0]], 'The same with more fuel.'),
    twins: tower('Twins', ['chute', 'pod', 'sep', 't4', 't2', 'thump'], [['fin', 0], ['clip', 3], ['cracker', 1, 1], ['tip', 5, 1]], 'Two firecrackers help at the start.'),
    skylark: tower('Skylark', ['chute', 'pod', 'shield', 'sep', 't2', 'spark', 'sep', 't4', 'thump'], [['fin', 0]], 'Two stages. Big enough for orbit.'),
    courier: tower('Courier', ['sat', 'sep', 'probe', 't2', 'spark', 'sep', 't4', 'thump'], [['fin', 0]], 'Carries one satellite to space.'),
    postman: tower('Postman', ['sat', 'sep', 'sat', 'sep', 'probe', 't2', 'spark', 'sep', 't4', 't1', 'thump'], [['fin', 0], ['clip', 4], ['cracker', 2, 1], ['tip', 6, 1]], 'Two satellites, one trip.'),
    hook: tower('Hook', ['dock', 'pod', 'shield', 'sep', 't2', 'spark', 'sep', 't4', 't1', 'thump'], [['fin', 0], ['pack', 14], ['puff', 15], ['clip', 4], ['cracker', 2, 1], ['tip', 6, 1]], 'With a docking ring and little air jets.'),
    bus: tower('Space bus', ['chute', 'adapt', 'pod3', 'shield4', 'sep4', 'f2', 'beam2', 'bell', 'sep', 'adapt', 'f4', 'f2', 'whale'], [['wing', 0], ['pack', 21], ['pack', 22]], 'Three seats and a very loud Whale.'),
    moonbird: tower('Moonbird', ['chute', 'pod', 'shield', 'sep', 't2', 't1', 'bell', 'sep', 't4', 't4', 'thump'], [['fin', 0], ['clip', 3], ['log', 1, 1], ['nose', 7, 1], ['clip', 6]], 'To the moon and back, without landing.'),
    spider: tower('Spider', ['probe', 't2', 'spark', 'sep', 't2', 'bell', 'sep', 't4', 't4', 'thump'], [['fin', 0], ['clip', 3], ['log', 1, 1], ['nose', 7, 1], ['clip', 6], ['leg', 16]], 'A robot with long legs for the moon.'),
    mole: tower('Mole', ['rover', 'probe', 't2', 'spark', 'sep', 't2', 'bell', 'sep', 't4', 't4', 'thump'], [['fin', 0], ['clip', 3], ['log', 1, 1], ['nose', 7, 1], ['clip', 6], ['leg', 16]], 'Brings a rover to the moon.'),
    stork: tower('Stork', ['sat', 'sep', 'probe', 't2', 'bell', 'sep', 't4', 't4', 'thump'], [['fin', 0], ['clip', 3], ['log', 1, 1], ['nose', 7, 1], ['clip', 6]], 'Delivers a satellite to the moon.'),
    bigstep: tower('Big step', ['chute', 'pod', 'shield', 'sep', 't2', 't1', 'bell', 'sep', 'adapt', 'f2', 'adapt', 'bell', 'sep', 'adapt', 'f4', 'f4', 'whale'], [['wing', 0], ['leg', 14, 0, 2], ['clip', 6, 0, 2], ['log', 4, 1, 2], ['nose', 10, 1, 2]], 'Lands people on the moon and brings them home.'),
    comet: tower('Comet', ['probe', 'lab', 't2', 't1', 'bell', 'sep', 't4', 't2', 'bell', 'sep', 'adapt', 'f4', 'f2', 'whale'], [['wing', 0], ['leg', 20]], 'For long trips to other planets.'),
    redfox: tower('Red fox', ['chute', 'probe', 't2', 't1', 'bell', 'sep', 't4', 't2', 'bell', 'sep', 'adapt', 'f4', 'f2', 'whale'], [['wing', 0], ['leg', 20], ['pack', 22]], 'Parachutes and an engine: the way to land on Rust.'),
    ember: tower('Ember', ['chute', 'probe', 'lab', 'shield', 'sep', 't4', 't1', 'bell', 'sep', 'adapt', 'f4', 'whale'], [['wing', 0]], 'A heat shield and a parachute for hot Cinder.'),
marathon: tower('Marathon', ['probe', 't2', 'bell', 'sep', 't4', 't2', 'atom', 'sep', 'adapt', 'f4', 'f2', 'whale'], [['wing', 0], ['clip', 6, 0, 2], ['log', 4, 1, 2], ['nose', 10, 1, 2], ['leg', 21]], 'Goes further than anything else here.'),
    whoops: tower('Whoops', ['pod', 't1', 'log', 'nose'], [['cracker', 2], ['wing', 5]], 'Built on a Monday. Please stand back.')
  };

  // --- links with a rocket in them, and saved rockets: check every number that comes in
  RY.clean = o => {
    if (!o || !Array.isArray(o.p)) return null; const p = [], used = new Set();
    for (const q of o.p.slice(0, 160)) {
      if (!Array.isArray(q) || !Object.hasOwn(P, q[0])) continue; const d = P[q[0]], x = q[1] | 0, y = q[2] | 0; if (x < 0 || y < 0 || x + d.w > RY.COLS || y + d.h > RY.ROWS) continue;
      const cells = []; for (let i = 0; i < d.w; i++) for (let j = 0; j < d.h; j++) cells.push((x + i) * 100 + y + j); if (cells.some(c => used.has(c))) continue; cells.forEach(c => used.add(c)); p.push([q[0], x, y, q[3] ? 1 : 0]);
    }
    return { n: String(o.n || 'My rocket').slice(0, 24), p };
  };
  RY.cost = d => d.p.reduce((s, q) => s + P[q[0]].price, 0);
  if (typeof module !== 'undefined') module.exports = RY;
})();
