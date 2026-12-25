'use strict';
// Rattle Rally, part 2: what cars are made of, and how a drawing of letters becomes a car with real wheels and springs.
(R => {
  const { World, VEH, BIT } = R, S = .5;   // a block is half a meter
  // ✏️ EDIT: the parts. m: weight, hp: how hard you have to hit it, fl: how much it floats, wheels: r size, F push, mu grip
  const P = R.PARTS = {
    B: { n: 'Block', m: .9, hp: 1, fl: .5 }, A: { n: 'Block, 2nd color', m: .9, hp: 1, fl: .5 }, G: { n: 'Glass', m: .35, hp: .6, fl: .3 }, H: { n: 'Steel', m: 2.2, hp: 3, fl: .5 },
    a: { n: 'Slope ◢', m: .45, hp: 1, fl: .25, tri: [1, 0, 1, 1, 0, 1] }, b: { n: 'Slope ◣', m: .45, hp: 1, fl: .25, tri: [0, 0, 1, 1, 0, 1] }, c: { n: 'Slope ◤', m: .45, hp: 1, fl: .25, tri: [0, 0, 1, 0, 0, 1] }, d: { n: 'Slope ◥', m: .45, hp: 1, fl: .25, tri: [0, 0, 1, 0, 1, 1] },
    D: { n: 'Driver', m: 1.2, hp: 1, fl: .6 }, S: { n: 'Spring', m: 1.1, hp: 2, fl: .5 },
    w: { n: 'Small wheel', m: .5, r: .3, F: 55, mu: 1.35, fl: .4 }, m: { n: 'Wheel', m: .9, r: .42, F: 80, mu: 1.4, fl: .6 }, W: { n: 'Big wheel', m: 1.7, r: .66, F: 110, mu: 1.5, fl: 2 }, t: { n: 'Track roller', m: .9, r: .34, F: 60, mu: 2, fl: .3, slow: .62 }, M: { n: 'Magnet wheel', m: 1.3, r: .42, F: 85, mu: 1.7, fl: .4, mag: 1 },
    '>': { n: 'Rocket →', m: .8, hp: 1.5, fl: .4, jet: [1, 0] }, '<': { n: 'Rocket ←', m: .8, hp: 1.5, fl: .4, jet: [-1, 0] }, '^': { n: 'Rocket ↑', m: .8, hp: 1.5, fl: .4, jet: [0, -1] }, v: { n: 'Rocket ↓', m: .8, hp: 1.5, fl: .4, jet: [0, 1] },
    F: { n: 'Float', m: .3, hp: .8, fl: 3.2 }, U: { n: 'Cushion', m: .4, hp: 4, fl: 1, e: .55 }, N: { n: 'Balloon', m: .1, hp: .5, fl: 3, lift: 26 }, L: { n: 'Wing', m: .4, hp: 1, fl: .6, wing: 1 }, X: { n: 'Propeller', m: .6, hp: 1, fl: .6, prop: 46 }, Y: { n: 'Gyro', m: 1, hp: 1.5, fl: .4, gyro: .5 }, K: { n: 'Weight', m: 5, hp: 4, fl: .3 },
  };
  const wheel = t => P[t] && P[t].r > 0;
  // Reads a car: rows of letters with "|" between them. Parts that hang on nothing are left out (loose: true).
  R.readCar = d => {
    const rows = String(d).split('|').slice(0, 9), at = {}, L = []; rows.forEach((q, r) => [...q.slice(0, 14)].forEach((t, c) => { if (P[t]) L.push(at[c + ',' + r] = { t, c, r, x: (c + .5) * S, y: (r + .5) * S, ok: false }); }));
    const D = L.find(q => q.t === 'D'); L.forEach(q => { if (q.t === 'D' && q !== D) q.t = 'B'; });
    if (D) { D.ok = true; const todo = [D]; while (todo.length) { const q = todo.pop(); for (const [x, y] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { const n = at[(q.c + x) + ',' + (q.r + y)]; if (n && !n.ok && !wheel(n.t)) { n.ok = true; todo.push(n); } } } }
    for (const q of L) if (wheel(q.t)) {   // a wheel hangs on a spring if there's one next to it, else right on a block
      let b = null; for (const s of [1, 0]) for (const [x, y] of [[0, -1], [-1, 0], [1, 0], [0, 1], [-1, -1], [1, -1]]) { const n = at[(q.c + x) + ',' + (q.r + y)]; if (!b && n && n.ok && !wheel(n.t) && (n.t === 'S') === !!s) b = { n, x, y }; }
      if (b) { q.ok = true; q.on = b.n; q.soft = b.n.t === 'S'; q.ux = -b.x; q.uy = -b.y; if (b.x && b.y) { q.ux *= .7071067811865476; q.uy *= .7071067811865476; } }
    }
    return L;
  };
  // Blocks next to each other become one long box, so there's less to calculate
  const polys = (cells, cx, cy) => {
    const full = new Set(), out = [], K = (c, r) => c + r * 100; for (const q of cells) if (!P[q.t].tri && !P[q.t].wing && q.t !== 'N') full.add(K(q.c, q.r));
    const box = (c0, r0, c1, r1) => out.push([c0 * S - cx, r0 * S - cy, c1 * S - cx, r0 * S - cy, c1 * S - cx, r1 * S - cy, c0 * S - cx, r1 * S - cy]);
    for (let r = 0; r < 9; r++) for (let c = 0; c < 14; c++) if (full.has(K(c, r))) {
      let e = c; while (full.has(K(e + 1, r))) e++; let b = r; for (;;) { let all = b < 8; for (let i = c; i <= e; i++) if (!full.has(K(i, b + 1))) all = false; if (!all || full.has(K(c - 1, b + 1)) || full.has(K(e + 1, b + 1))) break; b++; }
      for (let y = r; y <= b; y++) for (let x = c; x <= e; x++) full.delete(K(x, y)); box(c, r, e + 1, b + 1);
    }
    for (const q of cells) { const t = P[q.t].tri; if (t) out.push(t.map((v, i) => i % 2 ? (q.r + v) * S - cy : (q.c + v) * S - cx)); }
    return out;
  };
  const LOW = .24;   // the battery is at the bottom: keeps every car a bit steadier
  // Weight, balance point and shape of the car's body, from its blocks
  R.shape = cells => {
    let m = 0, x = 0, y = 0; for (const q of cells) { const w = P[q.t].m; m += w; x += w * q.x; y += w * q.y; } x /= m; y = y / m + LOW;
    let i = 0; for (const q of cells) { const dx = q.x - x, dy = q.y - y; i += P[q.t].m * (dx * dx + dy * dy + .045); }
    return { m, i, cx: x, cy: y, ps: polys(cells, x, y), cells: cells.map(q => ({ ...q, x: q.x - x, y: q.y - y, gx: q.x, gy: q.y, m: P[q.t].m, fl: P[q.t].fl })) };
  };
  // Puts a car on the road: x is its middle, y the ground. up: garage levels [engine, tires, springs, rocket]
  R.putCar = (w, car, x, y) => {
    const all = R.readCar(car.d).filter(q => q.ok), k = { eng: 1, top: 1, grip: 1, lean: 1, hz: 1, ...car.k }, up = car.up || [0, 0, 0, 0], body = all.filter(q => !wheel(q.t)), ws = all.filter(q => wheel(q.t)); if (!body.length) return null;
    const s = R.shape(body); let low = -9, sum = 0; for (const q of all) low = Math.max(low, q.y + (P[q.t].r || .25)); for (const q of ws) sum += P[q.t].F;
    const bx = x, by = y - (low - s.cy) - .02, ch = w.body({ x: bx, y: by, m: s.m, i: s.i, ps: s.ps, cells: s.cells, cat: VEH, mu: .45, e: body.some(q => P[q.t].e) ? .5 : .1, kind: 'car' });
    const share = Math.min(1, 230 / (sum || 1)), hz = 2.35 * k.hz * (1 + .05 * up[2]), mass = s.m / Math.max(1, ws.length);
    const wheels = ws.map(q => {
      const p = P[q.t], b = w.body({ x: bx + q.x - s.cx, y: by + q.y - s.cy, r: p.r, m: p.m, i: .62 * p.m * p.r * p.r, cat: VEH, mu: p.mu * k.grip * (1 + .06 * up[1]), fl: p.fl / p.m, kind: q.t, e: .02 });
      const f = q.soft ? hz : hz * 2.6, o = 2 * R.PI * f, ks = mass * o * o, z = q.soft ? .5 + .05 * up[2] : .7;
      const j = w.joint({ k: 1, a: ch.n, b: b.n, ax: q.x - s.cx, ay: q.y - s.cy, ux: q.ux, uy: q.uy, ks, cs: 2 * z * mass * o, rest: q.uy > 0 ? w.g / (o * o) : 0, lo: q.soft ? -.3 : -.06, hi: q.soft ? .16 : .04, T: p.F * share * k.eng * (1 + .08 * up[0]) * p.r, top: 21 * k.top * (p.slow || 1) * (1 + .035 * up[0]) / p.r, r: p.r });
      return { b: b.n, j: w.js.indexOf(j), c: q.c, r: q.r, t: q.t, on: true };
    });
    return { ch: ch.n, ws: wheels, m: s.m + ws.reduce((a, q) => a + P[q.t].m, 0), cx: s.cx, cy: s.cy, lean: k.lean * (1 + body.reduce((a, q) => a + (P[q.t].gyro || 0), 0)), up, jet: 1 + .1 * up[3], gyro: body.filter(q => P[q.t].gyro).length };
  };
  R.PI = Math.PI; R.wheel = wheel; R.CELL = S;
  // ✏️ EDIT: the cars. d: the drawing (one row after the other, "|" starts a new row; every letter is a part from the list above), c: its two colors, k: how it drives (1 is normal)
  R.CARS = {
    pip: { n: 'Pip', d: '..AAb..|>BDGBBb|.SBBBBS|.m....m', c: ['#ff5a3c', '#ffc93c'], say: 'Small, quick and hard to break.', k: {} },
    zip: { n: 'Zip', d: '..D...|.ABBb.|>SBBBS|.m...m', c: ['#1fb6a6', '#ffffff'], say: 'A light bike that loves flips.', k: { eng: .8, lean: 1.5, top: 1.1 } },
    bounce: { n: 'Bigfoot', d: '..AAAb..|.BBDGBBb|.SBBBBS.|.W....W.', c: ['#7a5cff', '#ffd34d'], say: 'Big wheels that roll over everything.', k: { hz: .82, eng: 1.05 } },
    tank: { n: 'Thunder', d: '...HHHH..|..HADHHHHH|aBBBBBBBb.|SBSBSBSBS.|t.t.t.t.t.', c: ['#5d8a3a', '#3f6428'], say: 'A slow, heavy tank. Crates? What crates?', k: { eng: 1.7, hz: 1.2 } },
    tub: { n: 'Tubby', d: 'A......A|AFFDFFFA|.FFFFFFX|.SBBBBS.|.m....m.', c: ['#ff8fb3', '#ffffff'], say: 'A bathtub that swims.', k: {} },
    sofa: { n: 'Sofa', d: 'U......|UU.D...|UUUUUUU|SBBBBBS|m.....m', c: ['#c0563b', '#ffcf8a'], say: 'So soft that it bounces.', k: { hz: .8 } },
    cart: { n: 'Cartrocket', d: 'A.......|>BD...b.|>BBBBB..|.SBBBS..|.w...w..', c: ['#3d7bff', '#ff4d6d'], say: 'A shopping cart with two rockets. Good luck.', k: { eng: .8, top: .9 } },
    rover: { n: 'Moonbug', d: '.A.DGb..|.BBBBBBb|SBBSSBBS|m..mm..m', c: ['#e9edf5', '#ff9d2e'], say: 'Four wheels, made for the moon.', k: { grip: 1.15 } },
    both: { n: 'Upsidaisy', d: 'm....m|SBBBBS|BBDGBB|SBBBBS|m....m', c: ['#f5c518', '#20242f'], say: 'Wheels on both sides. There is no "upside down".', k: { eng: 1.1 } },
    uni: { n: 'Wobbles', d: '.D.|AYA|BSB|.W.', c: ['#2fc26a', '#ffe066'], say: 'One wheel. A gyro keeps it upright, mostly.', k: { eng: 1.5, lean: 1.2 } },
    long: { n: 'Longdog', d: '.G.........A|ADBBBBBBBBB.|.SBBBBBBBS..|.m.......m..', c: ['#a8683a', '#ffcf8a'], say: 'Long, low and proud of it.', k: { eng: 1.25, lean: 1.25 } },
    mag: { n: 'Gripper', d: '..AAb..|.BDGBBb|.SBBBS.|.M...M.', c: ['#39405e', '#ff4d6d'], say: 'Magnet wheels hold on to almost everything.', k: {} },
    plane: { n: 'Flapjack', d: 'A.......|AB.DGb..|BBBBBBBX|.LLLLL..|.S..S...|.w..w...', c: ['#35a7ff', '#ffe066'], say: 'Fast enough, it flies. Kind of.', k: { eng: .9, top: 1.25 } },
  };
  // ✏️ EDIT: what a car costs in the garage (bolts). All the others are won on a track.
  Object.entries({ uni: 200, long: 350, mag: 700 }).forEach(([id, n]) => { R.CARS[id].buy = n; });
  for (const id in R.CARS) R.CARS[id].id = id;
  // How good a car is, for the garage and the workshop
  R.stats = car => {
    const all = R.readCar(car.d).filter(q => q.ok), ws = all.filter(q => wheel(q.t)), up = car.up || [0, 0, 0, 0], k = { eng: 1, top: 1, grip: 1, lean: 1, ...car.k }, sum = (L, f) => L.reduce((a, q) => a + f(P[q.t], q), 0), m = sum(all, p => p.m) || 1, F = sum(ws, p => p.F), n = ws.length || 1;
    const push = Math.min(230, F) * k.eng * (1 + .08 * up[0]) + sum(all, p => p.prop || 0); return { m, push, acc: push / m, top: ws.length ? 21 * k.top * (1 + .035 * up[0]) * sum(ws, p => p.slow || 1) / n : 0, grip: ws.length ? sum(ws, p => p.mu) / n * k.grip * (1 + .06 * up[1]) : 0, jets: all.filter(q => P[q.t].jet).length, swims: sum(all, p => p.fl) > m * 1.05, wheels: ws.length, driver: all.some(q => q.t === 'D'), parts: all.length, loose: R.readCar(car.d).filter(q => !q.ok).length, lean: k.lean };
  };
})(globalThis.RR);
