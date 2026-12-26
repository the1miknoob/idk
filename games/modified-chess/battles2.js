// Modified Chess, part 2: the newer battles, each with a rule chess has never seen. rules.js is the engine. A battle here
// adds its units to TANKS, its army to ARMIES, and a few hooks that bend the rules (all of them are optional):
//   start(st, custom)         extra things on the board, kept in st.x (custom: a small practice board of the tutorial)
//   moves(st, from, u, list)  what a piece or unit can do (list: what it could do by the normal rules)
//   act(X)                    does a special action; true when it did all of it
//   after(X, next)            what happens by itself after a move: the train rolls, the black hole pulls, the laser fires…
//   strikes, score, order     help the computer player · danger: more red squares · over: another way to win
// What happened goes into X.ev, so the page can show it: ev.extra lists everything that was hit "by itself", and ev.mid is
// the board just before that. Squares are [x, y]: x counts up the board from the chess army's back row, y is the column.
(function (root) {
  'use strict';
  if (typeof module !== 'undefined' && module.exports) require('./rules.js');
  const R = root.CVT, { N, at, xy, TANKS, ARMIES, HIT } = R, SQ = N * N;
  const inside = (x, y) => x >= 0 && x < N && y >= 0 && y < N;
  const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], DX = [[1, 1], [1, -1], [-1, 1], [-1, -1]], D8 = D4.concat(DX), DIR = { orth: D4, diag: DX, all: D8 };
  // ✏️ EDIT: the numbers of the special rules
  const C = {
    roll: 2, steam: 2,   // the train: how far it rolls by itself after each of its army's turns, and how much farther it can go at full steam
    rock: 1,             // zero gravity: how much armor an asteroid takes when it hits a unit
    grow: 16,            // the black hole: after this many turns it starts pulling from 2 squares away
    burn: 2,             // the laser maze: how much armor the beam takes from a robot (and from its own cannon)
    through: 2,          // …how many chess pieces in a row the beam burns through
    scratch: 1,          // …and how much a chess piece takes from the laser cannon, however strong it is
    seal: 3,             // the fortress: how many parts have to be broken before the reactor lies open
    climb: 3,            // the mechs: the armor of an empty mech when an enemy pilot climbs in
    need: 2,             // the ambush: how many trucks have to get through
    help: 12,            // …and after how many of their turns one more raider shows up (0: never)
  };
  // what losing a piece or unit is worth to the computer
  const WORTH = { p: 100, n: 310, b: 330, r: 500, q: 900, k: 20000, w: 420 }, worth = u => u.s === 'c' ? WORTH[u.t] : 160 + 170 * u.hp + (u.cargo || 0) * 300;
  const where = (cells, id) => cells.findIndex(u => u && u.id === id);
  const each = (cells, side, f) => { for (let i = 0; i < SQ; i++) { const u = cells[i]; if (u && (!side || u.s === side)) f(i, u); } };
  const dist = (a, b) => Math.max(Math.abs(a % N - b % N), Math.abs(Math.floor(a / N) - Math.floor(b / N)));
  // the direction from one square to another (for a knight's jump: its long side)
  const dirTo = (a, b) => { const [ax, ay] = xy(a), [bx, by] = xy(b), dx = bx - ax, dy = by - ay, s = Math.sign; return !dx || !dy || Math.abs(dx) === Math.abs(dy) ? [s(dx), s(dy)] : Math.abs(dx) > Math.abs(dy) ? [s(dx), 0] : [0, s(dy)]; };
  // Something that isn't a normal attack hits a square (a beam, an asteroid…): a chess piece is gone, a unit loses some armor
  function smash(X, i, dmg, by) {
    const u = X.cells[i], hit = { sq: i, unit: u, by, dmg, dead: u.s === 'c' || u.hp <= dmg };
    X.cells[i] = hit.dead ? null : { ...u, hp: u.hp - dmg };
    (X.ev.extra = X.ev.extra || []).push(hit);
  }
  // The enemy's turn: the unit that fired starts its wait, all the others get one turn closer to firing again
  function tick(cells, id, cd) {
    for (let i = 0; i < SQ; i++) { const u = cells[i]; if (u && u.s === 't') { if (u.id === id && cd !== undefined) cells[i] = { ...u, cd }; else if (u.cd) cells[i] = { ...u, cd: u.cd - 1 }; } }
  }
  const picture = (X, next) => { X.ev.mid = { cells: X.cells.slice(), terrain: X.terrain, x: next.x }; };   // (the board before something happens by itself)
  const steppedOn = (X, kind) => { const { a, st, cells } = X, u = a.to >= 0 && X.terrain && X.terrain[a.to] === kind ? cells[a.to] : null; return u && (!st.cells[a.to] || st.cells[a.to].id !== u.id) ? u : null; };
  const add = (list, make) => { for (const [k, T] of Object.entries(list)) TANKS[k] = { mark: '', move: 0, reload: 0, ...T, ...make }; };

  // ---------- Chess vs Armored Train: a train on a loop of rails that never stops ----------
  const LOOP = [[6, 1], [6, 2], [6, 3], [6, 4], [6, 5], [6, 6], [5, 6], [4, 6], [3, 6], [3, 5], [3, 4], [3, 3], [3, 2], [3, 1], [4, 1], [5, 1]].map(p => at(...p));
  const SHORT = [[6, 4], [5, 4], [4, 4], [3, 4]].map(p => at(...p));   // the way down the middle, when the switch is thrown
  const NEXT = {}; LOOP.forEach((sq, k) => { NEXT[sq] = LOOP[(k + 1) % LOOP.length]; }); NEXT[SHORT[1]] = SHORT[2]; NEXT[SHORT[2]] = SHORT[3];
  const railNext = (sq, sw) => sq === SHORT[0] && sw ? SHORT[1] : NEXT[sq];
  add({
    loco: { name: 'Locomotive', what: 'Armored steam engine', hp: 6, rail: true,
      about: `Never stops: after every turn of its army the train rolls ${C.roll} squares along the rails and runs over whatever is in the way, friend or enemy. At full steam it goes up to ${C.steam} squares farther. Destroy it and the train stops for good.` },
    guncar: { name: 'Gun car', what: 'Cannon on rails', hp: 3, rail: true, gun: { dirs: 'all', range: 3 }, reload: 2, fx: 'shell', verb: 'shelled',
      about: 'Its turret shoots 3 squares in any straight line. Reloads for 2 turns. Destroy a car and all the cars behind it are cut off and stop.' },
    rocketcar: { name: 'Rocket car', what: 'Rockets on rails', hp: 2, rail: true, gun: { dirs: 'all', min: 2, range: 4, indirect: true }, reload: 2, fx: 'missile', verb: 'rocketed',
      about: 'Its rockets fly over everything, 2 to 4 squares away in a straight line. Reloads for 2 turns.' },
    troopcar: { name: 'Troop car', what: 'Soldiers aboard', hp: 3, rail: true, special: { kind: 'drop', cargo: 3, unit: 'railman' },
      about: 'Carries 3 rail guards and lets one off onto an empty square right next to it. Destroy it and the ones still aboard are lost.' },
    tailcar: { name: 'Machine gun car', what: 'The last car', hp: 2, rail: true, gun: { dirs: 'all', range: 2, pierce: 2 }, reload: 1, fx: 'burst', verb: 'gunned down',
      about: 'Sprays bullets 2 squares in any straight line, through 2 pieces in a row. Reloads for 1 turn.' },
    railman: { name: 'Rail guard', what: 'Soldier', foot: true, hp: 1, move: 1, gun: { dirs: 'all', range: 2 }, reload: 1, fx: 'snipe', verb: 'shot',
      about: 'Jumps off the troop car and shoots 2 squares in any straight line. Reloads for 1 turn. Careful: its own train runs it over too!' },
  });
  // the squares of the train, from the locomotive back to the last car that's still coupled ([] when the locomotive is gone)
  function trainLine(cells, x) { const out = []; for (const id of x.line) { const i = where(cells, id); if (i < 0) break; out.push(i); } return out.length && TANKS[cells[out[0]].k] === TANKS.loco ? out : []; }
  function rollOne(cells, x, hit) {
    const line = trainLine(cells, x), to = line.length ? railNext(line[0], x.sw) : -1;
    if (to < 0 || line.includes(to)) return;
    if (cells[to]) hit.push({ sq: to, unit: cells[to], by: 'train', dead: true });
    let free = to; for (const i of line) { cells[free] = cells[i]; cells[i] = null; free = i; }
  }
  // what's on the rails ahead: f(square, how far)
  function railsAhead(st, n, f) { const line = trainLine(st.cells, st.x); let sq = line[0]; if (line.length) for (let d = 1; d <= n; d++) f(sq = railNext(sq, st.x.sw), d); }
  const train = {
    start(st) { const o = ARMIES.train.rows; st.x = { sw: 0, line: R.unitsOf(st.cells, 't').filter(([, u]) => TANKS[u.k].rail).sort((p, q) => o.indexOf(p[1].k) - o.indexOf(q[1].k)).map(([, u]) => u.id) }; },
    moves(st, from, u, list) {
      if (u.k !== 'loco') return list;
      const hits = []; let ok = true;
      railsAhead(st, C.steam, (sq, d) => { const t = st.cells[sq]; if (t && t.s === 't') ok = false; if (!ok) return; if (t) hits.push(sq); list.push({ side: 't', kind: 'steam', from, to: sq, steps: d, hits: hits.length ? hits.slice() : undefined }); });
      return list;
    },
    act(X) {
      if (X.a.kind !== 'steam') return false;
      for (let k = 0; k < X.a.steps; k++) rollOne(X.cells, X.x, X.ev.destroyed);
      tick(X.cells); return true;
    },
    after(X, next) {
      if (steppedOn(X, 'lever')) { next.x = { ...next.x, sw: 1 - next.x.sw }; X.ev.lever = X.a.to; }   // whoever steps on a lever throws the switch
      if (X.a.side !== 't' || !trainLine(X.cells, next.x).length) return;
      picture(X, next);
      const hit = []; for (let k = 0; k < C.roll; k++) rollOne(X.cells, next.x, hit);
      X.ev.rolled = true; if (hit.length) { X.ev.extra = hit; next.quiet = 0; }
    },
    strikes(st, i, u, list) { if (u.k === 'loco') { const hits = []; railsAhead(st, C.roll + C.steam, (sq, d) => { if (d > C.roll && st.cells[sq] && st.cells[sq].s === 'c') hits.push(sq); }); if (hits.length) list.push({ kind: 'steam', hits }); } return list; },
    danger(st, out) { railsAhead(st, C.roll + C.steam, sq => out.add(sq)); },
    score(st) { let s = 0; railsAhead(st, C.roll, sq => { const u = st.cells[sq]; if (u && u.s === 'c') s -= worth(u) * (st.turn === 't' ? .9 : .25); else if (u && !st.x.line.includes(u.id)) s += worth(u) * .5; }); return s; },
  };
  ARMIES.train = { rows: ['loco', 'guncar', 'troopcar', 'rocketcar', 'tailcar', 'railman'], name: 'the train', one: 'unit', army: 'The train army', allGone: 'The whole train is destroyed',
    place: [['loco', 6, 5], ['guncar', 6, 4], ['troopcar', 6, 3], ['rocketcar', 6, 2], ['tailcar', 6, 1], ['railman', 7, 2], ['railman', 7, 4], ['railman', 7, 6]],
    terrain: [[2, 3, 'lever'], [5, 2, 'lever']], hooks: train, rails: { loop: LOOP, short: SHORT } };

  // ---------- Chess vs Zero Gravity: everything glides until something stops it ----------
  add({
    astro1: { name: 'Space trooper 1', what: 'Jetpack soldier', foot: true, glide: 'all', hp: 2, gun: { dirs: 'all', range: 3 }, reload: 1, mark: '1', fx: 'ray', verb: 'zapped',
      about: 'Glides in any direction until something stops it. Its ray gun shoots 3 squares, and every shot pushes it back the other way! Reloads for 1 turn.' },
    pod1: { name: 'Ram pod 1', what: 'Battering ship', glide: 'orth', ram: true, hp: 3, reload: 2, mark: '1', verb: 'rammed',
      about: 'No gun: it glides along its row or column and smashes the first piece in its way, no matter how far. Needs 2 turns to spin up again.' },
    cruiser: { name: 'Star cruiser', what: 'Big gun spaceship', glide: 'orth', hp: 5, gun: { dirs: 'orth', range: 7 }, reload: 2, fx: 'shell', verb: 'blasted',
      about: 'In space nothing stops a shell: its cannon shoots all the way along its row or column. Then the kick throws the whole ship back. Reloads for 2 turns.' },
  });
  add({ astro2: { ...TANKS.astro1, name: 'Space trooper 2', mark: '2' }, astro3: { ...TANKS.astro1, name: 'Space trooper 3', mark: '3' }, pod2: { ...TANKS.pod1, name: 'Ram pod 2', mark: '2' } });
  // glide from a square until something stops it: { stop, hit: the unit in the way, rock: the asteroid in the way }
  function glide(cells, g, from, dx, dy) {
    let [x, y] = xy(from), stop = from;
    for (;;) {
      x += dx; y += dy;
      if (!inside(x, y)) return { stop };
      const i = at(x, y);
      if (g && g[i] === 'rock') return { stop, rock: i };
      if (cells[i]) return { stop, hit: i };
      stop = i;
    }
  }
  // a bumped asteroid flies off until something stops it: it hits something (and breaks), or knocks the next asteroid on
  function launch(X, rock, [dx, dy]) {
    const fly = X.ev.rocks = [];
    for (let i = rock, n = 0; n < 9; n++) {
      X.dig(i, '');
      const r = glide(X.cells, X.terrain, i, dx, dy);
      fly.push({ from: i, to: r.stop, hit: r.hit });
      if (r.hit !== undefined) { smash(X, r.hit, C.rock, 'rock'); return; }
      X.dig(r.stop, 'rock');
      if (r.rock === undefined) return;
      i = r.rock;
    }
  }
  const zerog = {
    moves(st, from, u, list) {
      const c = st.cells, g = st.terrain, side = u.s, out = [];
      const go = (dirs, hits) => { for (const dir of dirs) {
        const r = glide(c, g, from, dir[0], dir[1]);
        if (r.rock !== undefined) out.push(r.stop === from ? { side, kind: 'bump', from, to: r.rock, dir } : { side, kind: 'move', from, to: r.stop, bump: r.rock, dir });
        else if (r.hit !== undefined && c[r.hit].s !== side && hits) out.push(side === 'c' ? { side, kind: 'attack', from, to: r.hit, stop: r.stop } : { side, kind: 'ram', from, to: r.hit, hits: [r.hit] });
        else if (r.stop !== from) out.push({ side, kind: 'move', from, to: r.stop });
      } };
      if (side === 't') { const T = TANKS[u.k]; go(DIR[T.glide], T.ram && !u.cd); return list.concat(out); }
      if (u.t === 'n') return list;   // (knights have jump jets: they land exactly where they want)
      if (u.t === 'p') {              // a pawn glides up, and still hits one square diagonally
        go([[1, 0]], false);
        const up = out.findIndex(a => a.kind === 'move' && xy(a.to)[0] === N - 1);
        if (up >= 0) { const a = out.splice(up, 1)[0]; for (const promo of ['q', 'r', 'b', 'n']) out.push({ ...a, promo }); }
        return list.filter(a => a.kind === 'attack' || a.kind === 'enpassant').concat(out);
      }
      go(u.t === 'b' ? DX : u.t === 'r' ? D4 : D8, true);
      return list.filter(a => a.kind === 'castle').concat(out);
    },
    act(X) {
      const { a, cells, ev, mover } = X;
      if (a.kind === 'fire') {   // every shot pushes the shooter back
        const [dx, dy] = dirTo(a.from, a.to);
        for (const h of a.hits) { ev.destroyed.push({ sq: h, unit: cells[h] }); cells[h] = null; }
        const back = glide(cells, X.terrain, a.from, -dx, -dy).stop;
        cells[a.from] = null; cells[back] = mover; ev.recoil = back;
        tick(cells, mover.id, TANKS[mover.k].reload); return true;
      }
      if (a.kind === 'ram') { ev.destroyed.push({ sq: a.to, unit: cells[a.to] }); cells[a.from] = null; cells[a.to] = mover; tick(cells, mover.id, TANKS[mover.k].reload); return true; }
      if (a.kind === 'bump') { cells[a.from] = mover; if (a.side === 't') tick(cells); return true; }
      if (a.kind === 'attack' && a.stop !== undefined && cells[a.to].hp > HIT[mover.t]) {   // it survived: the piece stops right in front of it
        const dmg = HIT[mover.t], t = { ...cells[a.to], hp: cells[a.to].hp - dmg };
        cells[a.to] = t; ev.damaged.push({ sq: a.to, unit: t, dmg });
        cells[a.from] = null; mover.moved = true; cells[a.stop] = mover; return true;
      }
      return false;
    },
    after(X, next) {
      const { a } = X, rock = a.kind === 'bump' ? a.to : a.bump;
      if (rock === undefined) return;
      picture(X, next); launch(X, rock, a.dir);
      if (X.ev.extra) next.quiet = 0;
    },
    danger(st, out) {
      const c = st.cells, g = st.terrain, line = (from, r, dx, dy) => { let [x, y] = xy(from); for (let i = from; i !== r.stop;) { x += dx; y += dy; out.add(i = at(x, y)); } if (r.hit !== undefined && c[r.hit].s === 'c') out.add(r.hit); };
      each(c, 't', (i, u) => { const T = TANKS[u.k]; if (T.glide) for (const [dx, dy] of DIR[T.glide]) {
        const r = glide(c, g, i, dx, dy);
        if (r.rock !== undefined) line(r.rock, glide(c, g, r.rock, dx, dy), dx, dy);   // an asteroid it can bump
        else if (T.ram && !u.cd) line(i, r, dx, dy);
      } });
    },
    strikes(st, i, u, list) {
      const T = TANKS[u.k], c = st.cells, g = st.terrain;
      if (T.glide) for (const [dx, dy] of DIR[T.glide]) {
        const r = glide(c, g, i, dx, dy);
        if (r.rock !== undefined) { const f = glide(c, g, r.rock, dx, dy); if (f.hit !== undefined && c[f.hit].s === 'c') list.push({ kind: 'bump', hits: [f.hit] }); }
        else if (T.ram && !u.cd && r.hit !== undefined && c[r.hit].s === 'c') list.push({ kind: 'ram', hits: [r.hit] });
      }
      return list;
    },
  };
  ARMIES.zerog = { rows: ['astro1', 'pod1', 'cruiser', 'pod2', 'astro2', 'astro3'], name: 'the space raiders', one: 'raider', army: 'The space raiders', allGone: 'Every raider is drifting home', space: true,
    place: [['cruiser', 7, 3], ['pod1', 7, 1], ['pod2', 7, 6], ['astro1', 6, 2], ['astro2', 6, 5], ['astro3', 7, 4]],
    terrain: [[3, 1], [4, 3], [3, 5], [5, 6], [5, 0], [2, 7]].map(([x, y]) => [x, y, 'rock']), hooks: zerog };

  // ---------- Chess vs Black Hole: whatever comes too close falls in ----------
  // ✏️ EDIT: where the black hole is (its lowest row and column; it's 2×2 squares big)
  const HOLE = [4, 3];
  // how many squares away from the hole a square is (0: the hole itself)
  const ring = i => { const [x, y] = xy(i); return Math.max(HOLE[0] - x, x - HOLE[0] - 1, HOLE[1] - y, y - HOLE[1] - 1, 0); };
  const RINGS = Array.from({ length: SQ }, (_, i) => ring(i));
  const inward = i => { const [x, y] = xy(i), f = (v, a) => v < a ? 1 : v > a + 1 ? -1 : 0; return at(x + f(x, HOLE[0]), y + f(y, HOLE[1])); };
  add({
    tug1: { name: 'Tractor ship 1', what: 'Gravity beam ship', float: true, hp: 2, move: 2, tow: { pull: true, range: 5, n: 3 }, reload: 1, mark: '1',
      about: 'No gun. Its gravity beam grabs the first piece in a straight line up to 5 squares away and drags it 3 squares closer, right over the black hole if that\'s in between. Recharges for 1 turn.' },
    repulsor: { name: 'Repulsor', what: 'Push cannon', float: true, hp: 3, move: 1, tow: { range: 3, n: 3 }, reload: 1,
      about: 'Its shock wave throws the first piece in a straight line up to 3 squares away another 3 squares back. Recharges for 1 turn.' },
    raider1: { name: 'Raider 1', what: 'Star fighter', float: true, hp: 2, move: 2, gun: { dirs: 'all', range: 3 }, reload: 1, mark: '1', fx: 'laser', verb: 'zapped',
      about: 'Flies 2 squares (around the black hole) and shoots 3 squares in any straight line. Reloads for 1 turn.' },
    warden: { name: 'Void cruiser', what: 'Heavy warship', float: true, hp: 5, move: 1, gun: { dirs: 'orth', range: 4, pierce: 2 }, reload: 2, fx: 'shell', verb: 'blasted',
      about: 'The heavy one: 5 armor, and its cannon shoots 4 squares along rows and columns, through 2 pieces in a row. Reloads for 2 turns.' },
  });
  add({ tug2: { ...TANKS.tug1, name: 'Tractor ship 2', mark: '2' }, raider2: { ...TANKS.raider1, name: 'Raider 2', mark: '2' }, raider3: { ...TANKS.raider1, name: 'Raider 3', mark: '3' }, raider4: { ...TANKS.raider1, name: 'Raider 4', mark: '4' } });
  // a beam drags (or a push throws) whatever is on square i in a direction: where it ends up (falls: into the hole)
  function drag(cells, i, dx, dy, n) {
    let [x, y] = xy(i), end = i;
    for (let k = 0; k < n; k++) {
      x += dx; y += dy; if (!inside(x, y)) break;
      const t = at(x, y);
      if (!RINGS[t]) return { end: t, falls: true };
      if (cells[t]) break;
      end = t;
    }
    return { end };
  }
  // everything a tractor ship or repulsor can grab: [target, where it ends up, is that deadly?]; f also gets the empty squares
  function grabs(st, from, u, f) {
    const w = TANKS[u.k].tow, c = st.cells, [x, y] = xy(from); if (!w || u.cd) return;
    for (const [dx, dy] of D8) for (let d = 1; d <= w.range; d++) {
      const tx = x + dx * d, ty = y + dy * d; if (!inside(tx, ty)) break;
      const i = at(tx, ty), t = c[i];
      if (!RINGS[i]) continue;   // (the beam reaches across the hole)
      if (t && t.s === 't') break;
      const r = w.pull ? drag(c, i, -dx, -dy, w.n) : drag(c, i, dx, dy, w.n);
      f(i, r, r.falls || RINGS[r.end] <= st.x.reach && RINGS[r.end] <= 1, t);
      if (t) break;
    }
  }
  const hole = {
    start(st) { st.x = { round: 0, reach: 1 }; },
    moves(st, from, u, list) {
      if (u.s === 'c') return u.t === 'k' ? list.filter(a => RINGS[a.to] > 1) : list;   // the king never walks to his death
      grabs(st, from, u, (i, r, deadly, t) => { if (t && (r.falls || r.end !== i)) list.push({ side: 't', kind: 'tow', from, to: i, end: r.end, falls: r.falls, hits: deadly ? [i] : undefined }); });
      return list;
    },
    act(X) {
      const { a, cells, ev, mover } = X;
      if (a.kind === 'tow') {
        const t = cells[a.to]; cells[a.to] = null; cells[a.from] = mover;
        if (a.falls) (ev.extra = ev.extra || []).push({ sq: a.end, unit: t, by: 'hole', from: a.to, dead: true }); else cells[a.end] = t;
        ev.towed = { unit: t, from: a.to, to: a.end, falls: a.falls };
        tick(cells, mover.id, TANKS[mover.k].reload); return true;
      }
      if (a.kind === 'attack' && cells[a.to].hp > HIT[mover.t]) {   // your hits knock ships back a square, maybe right into the hole
        const dmg = HIT[mover.t], t = { ...cells[a.to], hp: cells[a.to].hp - dmg }, [dx, dy] = dirTo(a.from, a.to), r = drag(cells, a.to, dx, dy, 1);
        cells[a.from] = mover; cells[a.to] = null; ev.damaged.push({ sq: a.to, unit: t, dmg });
        if (r.falls) (ev.extra = ev.extra || []).push({ sq: r.end, unit: t, by: 'hole', from: a.to, dead: true }); else cells[r.end] = t;
        if (r.end !== a.to) ev.pushed = { id: t.id, from: a.to, to: r.end, falls: r.falls };
        return true;
      }
      return false;
    },
    after(X, next) {
      if (X.ev.extra) next.quiet = 0;
      if (X.a.side !== 't') return;
      const { cells, ev } = X, round = next.x.round + 1, reach = round >= C.grow ? 2 : 1;
      const out = [], moved = [], had = cells.slice();
      for (let d = 1; d <= next.x.reach; d++) for (let i = 0; i < SQ; i++) {
        const u = cells[i]; if (!u || RINGS[i] !== d) continue;
        const to = inward(i);
        if (d === 1) { out.push({ sq: to, unit: u, by: 'hole', from: i, dead: true }); cells[i] = null; }
        else if (!cells[to]) { cells[to] = u; cells[i] = null; moved.push(i); }
      }
      if (out.length || moved.length) { ev.mid = { cells: had, terrain: X.terrain, x: next.x }; ev.extra = (ev.extra || []).concat(out); if (out.length) next.quiet = 0; }
      ev.pull = out.length + moved.length; ev.grew = reach > next.x.reach;
      next.x = { round, reach };
    },
    strikes(st, i, u, list) { grabs(st, i, u, (sq, r, deadly, t) => { if (t && deadly) list.push({ kind: 'tow', hits: [sq] }); }); return list; },
    danger(st, out) { for (let i = 0; i < SQ; i++) if (RINGS[i] === 1) out.add(i); each(st.cells, 't', (i, u) => grabs(st, i, u, (sq, r, deadly) => { if (deadly) out.add(sq); })); },
    score(st) {
      let s = 0; const r = st.x.reach;
      each(st.cells, null, (i, u) => { const d = RINGS[i]; if (d > r) return; const sure = d === 1;
        s += u.s === 'c' ? -worth(u) * (st.turn === 't' ? (sure ? .97 : .4) : (sure ? .3 : .1)) : worth(u) * (st.turn === 'c' ? (sure ? .4 : .12) : (sure ? .3 : .1)); });
      return s;
    },
  };
  ARMIES.blackhole = { rows: ['raider1', 'raider3', 'tug1', 'warden', 'repulsor', 'tug2', 'raider4', 'raider2'], name: 'the void fleet', one: 'ship', army: 'The void fleet', allGone: 'The whole void fleet is gone', space: true,
    place: [['tug1', 7, 1], ['tug2', 7, 6], ['warden', 7, 3], ['repulsor', 7, 4], ['raider1', 6, 0], ['raider2', 6, 7], ['raider3', 5, 0], ['raider4', 5, 7]],
    terrain: [[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => [HOLE[0] + x, HOLE[1] + y, 'rock']), hooks: hole, rings: RINGS };

  // ---------- Chess vs Time Travelers: an army from every age, and a machine that takes back your moves ----------
  add({
    tmachine: { name: 'Time machine', what: 'Takes back your moves', hp: 4, move: 1, special: { kind: 'drop', cargo: 3, unit: 'raptor' }, rewind: 5,
      about: 'Takes back your last move: your piece goes back to where it was, and whatever it hit is as good as new! Then it needs 5 turns to recharge. It also brings 3 raptors from the age of dinosaurs. Destroy it first!' },
    raptor: { name: 'Raptor', what: 'Dinosaur', foot: true, hp: 1, move: 3, gun: { dirs: 'all', range: 1 }, reload: 1, fx: 'bite', verb: 'bit',
      about: 'From 75 million years ago. Runs 3 squares and bites a piece right next to it. Rests for 1 turn after.' },
    mammoth: { name: 'War mammoth', what: 'From the ice age', foot: true, hp: 3, move: 1, trample: 3, reload: 2,
      about: 'Charges up to 3 squares along its row or column and tramples the first piece in its way. 3 health. Rests for 2 turns after a charge.' },
    catapult: { name: 'Catapult', what: 'From ancient times', hp: 2, move: 1, gun: { dirs: 'all', min: 2, range: 4, indirect: true }, reload: 2, fx: 'boulder', verb: 'flattened',
      about: 'Throws a boulder over everything, 2 to 4 squares away in a straight line. Reloads for 2 turns.' },
    musket1: { name: 'Musketeer 1', what: 'From 1700', foot: true, hp: 1, move: 1, gun: { dirs: 'all', range: 4 }, reload: 2, mark: '1', fx: 'snipe', verb: 'shot',
      about: 'Shoots 4 squares in any straight line. Loading a musket takes 2 turns.' },
    hover: { name: 'Hover tank', what: 'From the year 2300', fly: true, hp: 3, move: 2, gun: { dirs: 'all', range: 2 }, reload: 1, fx: 'laser', verb: 'zapped',
      about: 'Floats over everything, 2 squares. Its laser shoots 2 squares in any straight line. Recharges for 1 turn.' },
  });
  add({ musket2: { ...TANKS.musket1, name: 'Musketeer 2', mark: '2' } });
  const time = {
    start(st) { st.x = { past: null }; },
    moves(st, from, u, list) {
      if (u.s !== 't') return list;
      const T = TANKS[u.k];
      if (T.rewind && !u.cd && st.x.past) list.push({ side: 't', kind: 'rewind', from, to: st.x.past.at });
      return list.concat(time.tramples(st, from, u).map(sq => ({ side: 't', kind: 'trample', from, to: sq, hits: [sq] })));
    },
    tramples(st, from, u, empty) {   // the first piece in the way of a mammoth's charge (and the empty squares on the way)
      const T = TANKS[u.k], out = [], [x, y] = xy(from); if (!T.trample || u.cd) return out;
      for (const [dx, dy] of D4) for (let d = 1; d <= T.trample && inside(x + dx * d, y + dy * d); d++) { const i = at(x + dx * d, y + dy * d), t = st.cells[i]; if (t) { if (t.s === 'c') out.push(i); break; } if (empty) out.push(i); }
      return out;
    },
    act(X) {
      const { a, cells, ev, mover } = X;
      if (a.kind === 'trample') { ev.destroyed.push({ sq: a.to, unit: cells[a.to] }); cells[a.from] = null; cells[a.to] = mover; tick(cells, mover.id, TANKS[mover.k].reload); return true; }
      if (a.kind !== 'rewind') return false;
      for (const [i, u] of X.x.past.cells) cells[i] = u;   // time runs backwards
      ev.rewound = X.x.past; tick(cells, mover.id, TANKS[mover.k].rewind); return true;
    },
    after(X, next) {
      const { a, st, cells, ev } = X;
      // remember your last move, for the time machine
      if (a.side === 'c' && a.kind !== 'pass') { const was = []; for (let i = 0; i < SQ; i++) if (st.cells[i] !== cells[i]) was.push([i, st.cells[i]]); next.x = { past: { cells: was, from: a.from, at: cells[a.to] && cells[a.to].s === 'c' ? a.to : a.from } }; }
      else next.x = { past: null };
      // a time crystal stops time for the other side: whoever steps on it moves again
      const u = steppedOn(X, 'crystal');
      if (u && a.kind !== 'drop' && !st.again) { X.dig(a.to, ''); next.turn = a.side; next.again = true; ev.crystal = a.to; }
    },
    strikes(st, i, u, list) { return list.concat(time.tramples(st, i, u).map(sq => ({ kind: 'trample', hits: [sq] }))); },
    danger(st, out) { each(st.cells, 't', (i, u) => time.tramples(st, i, u, true).forEach(sq => out.add(sq))); },
    score(st) { let s = 0; each(st.cells, 't', (i, u) => { if (u.k === 'tmachine') s -= 260 - 30 * u.cd; }); return s; },
  };
  ARMIES.time = { rows: ['musket1', 'hover', 'mammoth', 'tmachine', 'catapult', 'musket2', 'raptor'], name: 'the time travelers', one: 'unit', army: 'The time travelers', allGone: 'Every time traveler is sent home',
    place: [['tmachine', 7, 3], ['mammoth', 6, 4], ['catapult', 7, 6], ['hover', 6, 1], ['musket1', 6, 2], ['musket2', 6, 6]],
    terrain: [[4, 1], [4, 6]].map(([x, y]) => [x, y, 'crystal']), hooks: time };

  // ---------- Chess vs Laser Maze: one laser, eight mirrors, and everybody can turn them ----------
  // ✏️ EDIT: the mirrors: [x, y, 0 for / or 1 for \]
  const MIRRORS = [[5, 1, 1], [5, 3, 1], [5, 6, 0], [3, 1, 0], [3, 3, 1], [3, 6, 1], [7, 6, 0], [7, 1, 1]];
  add({
    emitter: { name: 'Laser cannon', what: 'The heart of the maze', hp: 8, emits: true,
      about: `Fires after every move, yours and theirs. The beam bounces off the mirrors and burns right through ${C.through} chess pieces, or takes ${C.burn} armor from a robot. Your pieces only scratch it for ${C.scratch}, but its own beam takes ${C.burn}: turn the mirrors against it! Destroy it and you win.` },
    mbot1: { name: 'Mirror bot 1', what: 'Turns the mirrors', fly: true, hp: 2, move: 2, turns: 3, mark: '1',
      about: 'No gun, but it can turn any mirror up to 3 squares away. Without the mirror bots nobody can aim the laser at you.' },
    zapper1: { name: 'Guard bot 1', what: 'Robot guard', hp: 4, move: 1, gun: { dirs: 'all', range: 3 }, reload: 0, mark: '1', fx: 'laser', verb: 'zapped',
      about: 'Its little laser shoots 3 squares in any straight line, and it never has to recharge.' },
    prism: { name: 'Prism tank', what: 'Splits its beam', hp: 4, move: 1, gun: { dirs: 'diag', range: 4, pierce: 2 }, reload: 1, fx: 'laser', verb: 'zapped',
      about: 'Its prism shoots diagonally, 4 squares, through 2 pieces in a row. Recharges for 1 turn.' },
  });
  add({ mbot2: { ...TANKS.mbot1, name: 'Mirror bot 2', mark: '2' }, mbot3: { ...TANKS.mbot1, name: 'Mirror bot 3', mark: '3' }, zapper2: { ...TANKS.zapper1, name: 'Guard bot 2', mark: '2' }, zapper3: { ...TANKS.zapper1, name: 'Guard bot 3', mark: '3' }, zapper4: { ...TANKS.zapper1, name: 'Guard bot 4', mark: '4' } });
  // the way of the beam with these mirrors: { from, path: squares, hits: the squares it burns, out: which way it leaves the board }
  function beam(cells, m) {
    const from = cells.findIndex(u => u && u.k === 'emitter'); if (from < 0) return null;
    let [x, y] = xy(from), dx = -1, dy = 0; const path = [], hits = [];
    for (let n = 0; n < 99; n++) {
      x += dx; y += dy;
      if (!inside(x, y)) return { from, path, hits, out: [dx, dy] };
      const i = at(x, y); path.push(i);
      if (m[i] !== undefined) [dx, dy] = m[i] ? [-dy, -dx] : [dy, dx];
      else if (cells[i]) { if (!hits.includes(i)) hits.push(i); if (cells[i].s === 't' || hits.length >= C.through) return { from, path, hits }; }
    }
    return { from, path, hits };
  }
  const flipped = (m, i) => ({ ...m, [i]: 1 - m[i] });
  const laser = {
    start(st, custom) { const m = {}; if (!custom) for (const [x, y, o] of MIRRORS) m[at(x, y)] = o; st.x = { m }; for (const i in m) st.terrain[i] = 'rock'; },
    moves(st, from, u, list) {
      const c = st.cells, m = st.x.m, [x, y] = xy(from);
      for (const a of list) if (a.kind === 'attack' && c[a.to].k === 'emitter') a.dmg = C.scratch;   // (its armor is too thick for a chess piece)
      if (u.s === 't') {
        if (TANKS[u.k].turns) for (const k in m) if (dist(from, +k) <= TANKS[u.k].turns) { const b = beam(c, flipped(m, k)), hits = b ? b.hits.filter(i => c[i].s === 'c') : []; list.push({ side: 't', kind: 'flip', from, to: +k, burns: hits.length ? hits : undefined }); }
        return list.filter(a => a.kind !== 'move' || m[a.to] === undefined);   // (nobody hovers over a mirror)
      }
      // move a piece into a mirror and it turns (the piece stays where it was)
      const flip = (tx, ty) => { if (inside(tx, ty) && m[at(tx, ty)] !== undefined) list.push({ side: 'c', kind: 'flip', from, to: at(tx, ty) }); };
      if (u.t === 'n') for (const [dx, dy] of [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) flip(x + dx, y + dy);
      else if (u.t === 'p') for (const dy of [0, 1, -1]) flip(x + 1, y + dy);
      else for (const [dx, dy] of u.t === 'b' ? DX : u.t === 'r' ? D4 : D8) for (let d = 1; d < (u.t === 'k' ? 2 : N) && inside(x + dx * d, y + dy * d); d++) { const i = at(x + dx * d, y + dy * d); if (m[i] !== undefined) flip(x + dx * d, y + dy * d); if (c[i] || st.terrain[i]) break; }
      if (u.t === 'k') { const b = beam(c, m); if (b) return list.filter(a => a.kind === 'flip' || !b.path.includes(a.to)); }   // the king never walks into the beam
      return list;
    },
    act(X) {
      const { a, cells, ev, mover } = X;
      if (a.kind === 'attack' && cells[a.to].k === 'emitter') {
        const was = cells[a.to], hp = was.hp - C.scratch;
        if (hp > 0) { cells[a.from] = mover; cells[a.to] = { ...was, hp }; ev.damaged.push({ sq: a.to, unit: cells[a.to], dmg: C.scratch }); }
        else { ev.destroyed.push({ sq: a.to, unit: was }); cells[a.from] = null; mover.moved = true; cells[a.to] = mover; }
        return true;
      }
      if (X.a.kind !== 'flip') return false;
      X.cells[X.a.from] = X.mover; X.x = { ...X.x, m: flipped(X.x.m, X.a.to) };
      if (X.a.side === 't') tick(X.cells);
      return true;
    },
    after(X, next) {
      const b = beam(X.cells, next.x.m); if (!b) return;
      picture(X, next); X.ev.beam = b;
      for (const i of b.hits) { smash(X, i, C.burn, 'laser'); next.quiet = 0; }
    },
    strikes(st, i, u, list) {
      if (!TANKS[u.k].turns) return list;
      const b = beam(st.cells, st.x.m); if (!b) return list;
      for (const k of b.path) if (st.x.m[k] !== undefined && dist(i, k) <= TANKS[u.k].turns) { const hits = beam(st.cells, flipped(st.x.m, k)).hits.filter(h => st.cells[h].s === 'c'); if (hits.length) list.push({ kind: 'flip', hits }); }
      return list;
    },
    danger(st, out) {
      const m = st.x.m, b = beam(st.cells, m), show = p => { for (const i of p.path) if (m[i] === undefined) out.add(i); }; if (!b) return;
      show(b);
      each(st.cells, 't', (i, u) => { if (TANKS[u.k].turns) for (const k of b.path) if (m[k] !== undefined && dist(i, k) <= TANKS[u.k].turns) show(beam(st.cells, flipped(m, k))); });
    },
    score(st) { const b = beam(st.cells, st.x.m); return b && b.hits.some(i => st.cells[i].s === 't') ? (st.turn === 'c' ? 340 : 150) : 0; },   // (its own robots in the beam: bad for it)
    order: (st, a) => a.burns ? a.burns.reduce((n, i) => n + WORTH[st.cells[i].t], 0) : undefined,
    over(st) {
      const left = R.unitsOf(st.cells, 't');
      if (!left.some(([, u]) => u.k === 'emitter')) return { winner: 'c', why: 'The laser cannon is destroyed: the whole maze goes dark!' };
      return left.length === 1 ? { winner: 'c', why: 'Every robot is switched off: nobody is left to aim the laser!' } : null;
    },
  };
  ARMIES.laser = { rows: ['mbot1', 'zapper1', 'zapper3', 'zapper4', 'emitter', 'prism', 'mbot2', 'zapper2', 'mbot3'], name: 'the laser base', one: 'robot', army: 'The laser base', allGone: 'The laser base is taken', dark: true,
    place: [['emitter', 7, 3], ['prism', 7, 4], ['mbot1', 6, 0], ['mbot2', 6, 4], ['mbot3', 5, 7], ['zapper1', 6, 2], ['zapper3', 7, 2], ['zapper4', 5, 2], ['zapper2', 7, 5]], terrain: [], hooks: laser };

  // ---------- Chess vs Mechs: steal one and shoot back ----------
  // ✏️ EDIT: what a chess piece can do in each mech: how it shoots, how hard, and how long it reloads
  const MECH_GUN = { mstomp: { dirs: 'all', range: 2, dmg: 2, reload: 2 }, mlong: { dirs: 'orth', range: 5, dmg: 2, reload: 2 }, mhop: { dirs: 'diag', range: 4, dmg: 2, reload: 2 }, mtitan: { dirs: 'all', range: 3, dmg: 3, reload: 2 } };
  const EMPTY = { emstomp: 'mstomp', emlong: 'mlong', emhop: 'mhop', emtitan: 'mtitan' };   // (empty mechs stand on the ground: their name there → which mech)
  add({
    mstomp: { name: 'Stomper', what: 'Heavy walker', mech: true, hp: 4, move: 1, crush: true, gun: { dirs: 'all', range: 2 }, reload: 1, fx: 'shell', verb: 'blasted',
      about: 'Steps on pawns and shoots 2 squares in any straight line. Reloads for 1 turn. Knock it out with a move and your piece climbs in!' },
    mlong: { name: 'Longshot', what: 'Sniper mech', mech: true, hp: 2, move: 1, gun: { dirs: 'orth', range: 5 }, reload: 2, fx: 'laser', verb: 'zapped',
      about: 'Its long rifle shoots 5 squares along rows and columns. Reloads for 2 turns. Knock it out with a move and your piece climbs in!' },
    mhop: { name: 'Hopper', what: 'Jump mech', mech: true, fly: true, hp: 2, move: 2, gun: { dirs: 'diag', range: 3 }, reload: 1, fx: 'hrockets', verb: 'rocketed',
      about: 'Jumps 2 squares over everything and fires rockets diagonally, 3 squares. Reloads for 1 turn. Knock it out with a move and your piece climbs in!' },
    mtitan: { name: 'Titan', what: 'The biggest mech', mech: true, hp: 7, move: 1, crush: true, gun: { dirs: 'all', range: 3, pierce: 2 }, reload: 1, fx: 'shell', verb: 'blasted',
      about: 'The biggest one: 7 armor, and its cannons shoot 3 squares in any straight line, through 2 pieces in a row. Reloads for 1 turn. Imagine stealing this one!' },
    pilot1: { name: 'Pilot 1', what: 'Mech pilot', foot: true, pilot: true, hp: 1, move: 2, gun: { dirs: 'all', range: 1 }, reload: 1, mark: '1', fx: 'snipe', verb: 'shot',
      about: 'Only has a pistol (1 square), but climbs into any empty mech it reaches, and then it\'s a real enemy mech. Get to the empty mechs first!' },
  });
  add({ pilot2: { ...TANKS.pilot1, name: 'Pilot 2', mark: '2' }, pilot3: { ...TANKS.pilot1, name: 'Pilot 3', mark: '3' } });
  const mechs = {
    moves(st, from, u, list) {
      const c = st.cells, [x, y] = xy(from);
      if (u.s === 't') return list.filter(a => a.kind !== 'crush' || !c[a.to].mech);   // (nobody steps on a mech)
      const G = u.mech && !u.cd && MECH_GUN[u.mech];
      if (G) for (const [dx, dy] of DIR[G.dirs]) for (let d = 1; d <= G.range && inside(x + dx * d, y + dy * d); d++) { const i = at(x + dx * d, y + dy * d), t = c[i]; if (!t) continue; if (t.s === 't') list.push({ side: 'c', kind: 'blast', from, to: i, dmg: G.dmg }); break; }
      return list;
    },
    act(X) {
      const { a, cells, ev, mover } = X;
      if (a.kind === 'blast') {
        const t = cells[a.to], hp = t.hp - a.dmg; mover.cd = MECH_GUN[mover.mech].reload + 1; cells[a.from] = mover;
        if (hp > 0) { cells[a.to] = { ...t, hp }; ev.damaged.push({ sq: a.to, unit: cells[a.to], dmg: a.dmg }); }
        else { cells[a.to] = null; ev.destroyed.push({ sq: a.to, unit: t }); if (TANKS[t.k].mech) { X.dig(a.to, 'e' + t.k); ev.empty = a.to; } }   // shot from afar, a mech is left standing there empty
        return true;
      }
      if (a.kind === 'fire') {   // a piece in a mech only loses the mech
        for (const h of a.hits) { const u = cells[h]; if (u.mech) { cells[h] = { ...u, mech: undefined, cd: undefined }; (ev.saved = ev.saved || []).push({ sq: h, unit: u }); } else { cells[h] = null; ev.destroyed.push({ sq: h, unit: u }); } }
        cells[a.from] = mover; tick(cells, mover.id, TANKS[mover.k].reload); return true;
      }
      return false;
    },
    after(X, next) {
      const { a, cells, ev } = X;
      if (ev.saved) next.quiet = 0;
      if (a.side === 'c') {
        for (let i = 0; i < SQ; i++) if (cells[i] && cells[i].s === 'c' && cells[i].cd) cells[i] = { ...cells[i], cd: cells[i].cd - 1 };
        const won = a.kind === 'attack' && ev.destroyed.length && TANKS[ev.destroyed[0].unit.k].mech ? ev.destroyed[0].unit.k : null;
        if (won && cells[a.to]) { cells[a.to] = { ...cells[a.to], mech: won, cd: 1 }; ev.took = { sq: a.to, k: won, stolen: true }; }
      }
      // whoever steps into an empty mech drives it
      const g = X.terrain && a.to >= 0 && EMPTY[X.terrain[a.to]], u = g && cells[a.to];
      if (!u || (u.s === 't' && !TANKS[u.k].pilot) || (u.s === 'c' && u.mech)) return;
      cells[a.to] = u.s === 'c' ? { ...u, mech: g, cd: 1 } : { s: 't', k: g, hp: C.climb, cd: 1, id: u.id };
      X.dig(a.to, ''); ev.took = { sq: a.to, k: g };
    },
    strikes(st, i, u, list) { return list.map(sk => sk.hits ? { ...sk, hits: sk.hits.filter(h => !st.cells[h].mech) } : sk); },
    score(st) { let s = 0; each(st.cells, 'c', (i, u) => { if (u.mech) s += (u.mech === 'mtitan' ? 420 : 300) - 20 * (u.cd || 0); }); return s; },
    order: (st, a) => a.kind === 'blast' ? 950 : EMPTY[(st.terrain || [])[a.to]] ? 300 : undefined,
  };
  ARMIES.mechs = { rows: ['pilot1', 'mstomp', 'mtitan', 'mlong', 'mhop', 'pilot2', 'pilot3'], name: 'the mechs', one: 'mech', army: 'The mech army', allGone: 'Every mech is out of action',
    place: [['mtitan', 7, 3], ['mstomp', 6, 1], ['mlong', 7, 6], ['mhop', 6, 5], ['pilot1', 6, 2], ['pilot2', 6, 6], ['pilot3', 6, 3]],
    terrain: [[4, 2, 'emstomp'], [4, 5, 'emlong']], hooks: mechs, guns: MECH_GUN, empty: EMPTY };

  // ---------- Chess vs Walking Fortress: a giant made of nine parts, and you can climb aboard ----------
  add({
    fleg1: { name: 'Leg 1', what: 'Part of the fortress', part: true, leg: true, hp: 4, mark: '1', about: 'One of the four legs. The fortress needs at least 3 of them to walk. Destroy it and its square is open: your pieces can climb aboard there.' },
    fgate: { name: 'Flame gate', what: 'Part of the fortress', part: true, hp: 5, gun: { dirs: 'arc', range: 2 }, reload: 1, fx: 'flame', verb: 'burned', about: 'The mouth of the fortress: breathes fire 2 squares ahead and diagonally ahead. Refuels for 1 turn.' },
    fcan1: { name: 'Side cannon 1', what: 'Part of the fortress', part: true, hp: 4, gun: { dirs: 'all', range: 3 }, reload: 2, mark: '1', fx: 'shell', verb: 'shelled', about: 'Shoots 3 squares in any straight line, but not through its own fortress. Reloads for 2 turns.' },
    frock: { name: 'Rocket deck', what: 'Part of the fortress', part: true, hp: 4, gun: { dirs: 'all', min: 2, range: 3, indirect: true }, reload: 3, fx: 'missile', verb: 'rocketed', about: 'Rockets fly over everything, 2 or 3 squares away in a straight line. Reloads for 3 turns.' },
    fcore: { name: 'Reactor', what: 'The heart of the fortress', part: true, core: true, hp: 8, reload: 2, about: `Destroy it and the whole fortress falls apart! It's sealed until ${C.seal} other parts are broken. Then climb aboard, or jump right onto it with a knight. Tap it to make the fortress walk: one step, then it rests for 2 turns.` },
  });
  add({ fleg2: { ...TANKS.fleg1, name: 'Leg 2', mark: '2' }, fleg3: { ...TANKS.fleg1, name: 'Leg 3', mark: '3' }, fleg4: { ...TANKS.fleg1, name: 'Leg 4', mark: '4' }, fcan2: { ...TANKS.fcan1, name: 'Side cannon 2', mark: '2' } });
  const fortress = {
    start(st) { const i = st.cells.findIndex(u => u && u.k === 'fcore'); st.x = { at: i < 0 ? 0 : i - 1 - N }; },
    parts: st => R.foot(st.x.at, 3).filter(i => st.cells[i] && st.cells[i].s === 't').length,
    sealed: st => 9 - fortress.parts(st) < C.seal,   // the reactor can't be hit yet
    legs: st => R.foot(st.x.at, 3).filter(i => st.cells[i] && st.cells[i].s === 't' && TANKS[st.cells[i].k].leg).length,
    moves(st, from, u, list) {
      if (u.s === 'c') return fortress.sealed(st) ? list.filter(a => a.kind !== 'attack' || st.cells[a.to].k !== 'fcore') : list;
      if (u.k !== 'fcore' || u.cd || fortress.legs(st) < 3) return list;
      const c = st.cells, old = R.foot(st.x.at, 3), [x, y] = xy(st.x.at);
      for (const [dx, dy] of D4) {
        if (x + dx < 0 || y + dy < 0 || x + dx > N - 3 || y + dy > N - 3) continue;
        const to = at(x + dx, y + dy), marks = R.foot(to, 3).filter(i => !old.includes(i));
        if (marks.some(i => c[i] && c[i].t !== 'p')) continue;   // bigger pieces stand their ground
        const hits = marks.filter(i => c[i]);
        list.push({ side: 't', kind: 'walk', from, to: marks[1], marks, anchor: to, hits: hits.length ? hits : undefined });
      }
      return list;
    },
    act(X) {
      const { a, cells, ev } = X; if (a.kind !== 'walk') return false;
      for (const i of a.hits || []) { ev.destroyed.push({ sq: i, unit: cells[i] }); cells[i] = null; }
      const old = R.foot(X.x.at, 3), all = old.map(i => cells[i]);   // (whoever stands on the deck rides along)
      old.forEach(i => { cells[i] = null; }); R.foot(a.anchor, 3).forEach((i, k) => { cells[i] = all[k]; });
      X.x = { at: a.anchor }; tick(cells, X.mover.id, TANKS.fcore.reload); return true;
    },
    danger(st, out) { const core = st.cells.findIndex(u => u && u.k === 'fcore'); if (core >= 0) for (const a of fortress.moves(st, core, { ...st.cells[core], cd: 0 }, [])) for (const i of a.marks) out.add(i); },
    strikes(st, i, u, list) { return u.k === 'fcore' ? fortress.moves(st, i, u, []).filter(a => a.hits) : list; },
    score(st) { let s = 0; const f = R.foot(st.x.at, 3); for (const i of f) if (st.cells[i] && st.cells[i].s === 'c') s += 60; const core = st.cells.find(u => u && u.k === 'fcore'); return s + (4 - fortress.legs(st)) * 40 + (core ? (TANKS.fcore.hp - core.hp) * 90 : 0) + (fortress.sealed(st) ? 0 : 120); },
    over(st) { return R.unitsOf(st.cells, 't').some(([, u]) => u.k === 'fcore') ? null : { winner: 'c', why: 'The reactor is destroyed: the walking fortress falls apart!' }; },
  };
  ARMIES.fortress = { rows: ['fleg1', 'fcan1', 'fgate', 'fcore', 'frock', 'fcan2', 'fleg2', 'fleg3', 'fleg4'], name: 'the fortress', one: 'part', army: 'The walking fortress', allGone: 'The walking fortress is a heap of scrap',
    place: [['fleg1', 5, 2], ['fgate', 5, 3], ['fleg2', 5, 4], ['fcan1', 6, 2], ['fcore', 6, 3], ['fcan2', 6, 4], ['fleg3', 7, 2], ['frock', 7, 3], ['fleg4', 7, 4]], hooks: fortress };

  // ---------- Chess vs Ambush: bring your trucks through ----------
  // ✏️ EDIT: in which columns the trucks start
  const TRUCKS = [1, 4, 6];
  R.VALUE.w = WORTH.w; R.PIECE.w = 'Truck'; HIT.w = 0;
  add({
    bike1: { name: 'Raider bike 1', what: 'Motorbike with a gun', hp: 1, move: 3, gun: { dirs: 'all', range: 2 }, reload: 1, mark: '1', fx: 'burst', verb: 'shot', about: 'The fastest raider: drives 3 squares and shoots 2 squares in any straight line. Reloads for 1 turn.' },
    buggy: { name: 'War buggy', what: 'Buggy with a cannon', hp: 2, move: 2, gun: { dirs: 'all', range: 3 }, reload: 2, fx: 'shell', verb: 'shelled', about: 'Drives 2 squares and shoots 3 squares in any straight line. Reloads for 2 turns.' },
    block1: { name: 'Road blocker 1', what: 'Armored truck', hp: 3, move: 1, crush: true, gun: { dirs: 'arc', range: 1 }, reload: 1, mark: '1', fx: 'burst', verb: 'shot', about: 'Parks right in front of your trucks: a truck can\'t drive on while something is in its way. 3 armor, and it runs over pawns.' },
    lurker: { name: 'Rocket raider', what: 'Rocket launcher', foot: true, hp: 1, move: 1, gun: { dirs: 'all', range: 4 }, reload: 2, fx: 'hrockets', verb: 'rocketed', about: 'Waits next to the road and fires a rocket up to 4 squares in any straight line. Reloads for 2 turns.' },
  });
  add({ bike2: { ...TANKS.bike1, name: 'Raider bike 2', mark: '2' }, block2: { ...TANKS.block1, name: 'Road blocker 2', mark: '2' } });
  const trucks = st => st.cells.filter(u => u && u.t === 'w').length;
  const ambush = {
    act(X) {   // a truck can take one hit; the second one destroys it
      const { a, cells, ev, mover } = X; if (a.kind !== 'fire') return false;
      for (const h of a.hits) { const u = cells[h]; if (u.t === 'w' && !u.hurt) { cells[h] = { ...u, hurt: 1 }; (ev.saved = ev.saved || []).push({ sq: h, unit: u }); } else { cells[h] = null; ev.destroyed.push({ sq: h, unit: u }); } }
      cells[a.from] = mover; tick(cells, mover.id, TANKS[mover.k].reload); return true;
    },
    start(st, custom) { if (!custom) for (const y of TRUCKS) st.cells[at(1, y)] = { s: 'c', t: 'w', id: st.cells[at(1, y)].id }; const all = trucks(st); st.x = { all, saved: 0, need: Math.min(C.need, all), round: 0, cols: custom ? [...new Set(st.cells.map((u, i) => u && u.t === 'w' ? Math.floor(i / N) : -1).filter(y => y >= 0))] : TRUCKS }; },
    escorted: (cells, i) => { const [x, y] = xy(i); return D8.some(([dx, dy]) => { const u = inside(x + dx, y + dy) && cells[at(x + dx, y + dy)]; return u && u.s === 'c' && u.t !== 'w'; }); },
    after(X, next) {
      if (X.ev.saved) next.quiet = 0;
      if (X.a.side !== 't') return;   // after the raiders' turn every truck drives on, if one of your pieces is right next to it and the road is free
      const { cells, ev } = X, go = [], home = []; picture(X, next);
      for (let x = N - 2; x >= 0; x--) for (let y = 0; y < N; y++) {
        const i = at(x, y), u = cells[i], to = at(x + 1, y); if (!u || u.t !== 'w' || cells[to] || !ambush.escorted(cells, i)) continue;
        cells[i] = null; go.push(to); if (x + 1 === N - 1) home.push({ sq: to, unit: u }); else cells[to] = u;
      }
      if (go.length) { ev.drove = go; next.quiet = 0; } if (home.length) { ev.home = home; next.x = { ...next.x, saved: next.x.saved + home.length }; }
      next.x = { ...next.x, round: next.x.round + 1 };
      if (next.x.round === C.help) {   // one more raider shows up at the top of the board
        const y = [3, 2, 5, 0, 7, 1, 4, 6].find(y => !cells[at(N - 1, y)]);
        if (y !== undefined) { cells[at(N - 1, y)] = { s: 't', k: 'lurker', hp: TANKS.lurker.hp, cd: 1, id: Math.max(...cells.map(u => u ? u.id : 0)) + 1 }; ev.arrived = at(N - 1, y); }
      }
    },
    score(st) { let s = st.x.saved * 1400; each(st.cells, 'c', (i, u) => { if (u.t === 'w') s += (u.hurt ? -200 : 0) + (ambush.escorted(st.cells, i) ? 45 : 0) + 70 * (i % N) - (st.cells[i + 1] && st.cells[i + 1].s === 't' ? 60 : 0); }); return s; },
    over(st) {
      const lost = st.x.all - st.x.saved - trucks(st);
      if (st.x.saved >= st.x.need) return { winner: 'c', why: `${st.x.saved > 1 ? st.x.saved + ' trucks' : 'The truck'} made it through the ambush!` };
      return lost > st.x.all - st.x.need ? { winner: 't', why: `${lost > 1 ? lost + ' trucks are' : 'The truck is'} lost` } : null;
    },
  };
  ARMIES.ambush = { rows: ['bike1', 'block1', 'lurker', 'block2', 'buggy'], name: 'the raiders', one: 'raider', army: 'The road raiders', allGone: 'Every raider is chased away', trucks: TRUCKS,
    place: [['block1', 6, 1], ['block2', 6, 4], ['buggy', 7, 6], ['bike1', 7, 0]], hooks: ambush };

  // a unit that can't move and has nothing to shoot at waits a turn
  for (const A of Object.values(ARMIES)) if (A.hooks) { const own = A.hooks.act; A.hooks.act = X => { if (X.a.kind !== 'wait') return !!own && own(X); X.cells[X.a.from] = X.mover; tick(X.cells); return true; }; }
  R.NEW = { railNext, rollOne, fortress, MECH_GUN, EMPTY, HOLE, RINGS, escorted: ambush.escorted, beam, flipped, glide, drag, inward, railsAhead, trainLine, trucks, legs: fortress.legs, C, list: ['train', 'zerog', 'blackhole', 'time', 'laser', 'mechs', 'fortress', 'ambush'] };
  if (typeof module !== 'undefined' && module.exports) module.exports = R;
})(typeof window !== 'undefined' ? window : globalThis);
