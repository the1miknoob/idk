'use strict';
/* All the other ways to play. Every mode is a small set of extra rules on top of rules.js:
   start(w) builds the board, eat(w, snake, food) and beat(w) run after a bite and after every beat, hit(…) can save a snake that crashed. */
(R => {
  const { T, DX, DY, spawn, reach, ev, sec, cut, finish, mark, at, inside, addSnake, lay } = R, M = R.MODES;
  const set = (w, x, y, t) => { if (inside(w, x, y)) { w.tiles[y * w.W + x] = t; w.ver++; } }, dist = (w, x, y) => { const h = w.snakes[0].body[0]; return Math.abs(h.x - x) + Math.abs(h.y - y); };
  // Small groups of rocks, never in front of a snake, and never so that a part of the board is cut off
  function rocks(w, n, keep = 5) {
    for (let t = 0, done = 0; t < n * 12 && done < n; t++) {
      const x = 2 + (w.rnd() * (w.W - 5) | 0), y = 2 + (w.rnd() * (w.H - 5) | 0), shape = [[[0, 0], [1, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0], [0, 1]], [[0, 0], [1, 0], [1, 1]], [[0, 0]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2]]][w.rnd() * 7 | 0];
      if (w.snakes.some(s => s.body.some(p => Math.abs(p.x - x) + Math.abs(p.y - y) < keep || (p.y === y && Math.abs(p.x - x) < 9)))) continue;
      const cells = shape.map(([a, b]) => (y + b) * w.W + x + a); if (cells.some(i => w.tiles[i])) continue;
      cells.forEach(i => { w.tiles[i] = T.WALL; }); const free = w.tiles.reduce((a, b) => a + !R.solid(b), 0); if (reach(w) < free || cells.some(i => bad(w, i))) cells.forEach(i => { w.tiles[i] = 0; }); else done++;
    }
    reach(w); w.ver++;
  }
  const bad = (w, i) => { const x = i % w.W, y = i / w.W | 0; for (let d = 0; d < 4; d++) { const a = x + DX[d], b = y + DY[d]; if (inside(w, a, b) && w.open[b * w.W + a] === 2) return true; } return false; };   // (makes a dead end)
  const me = (w, x, y, d = 1, len = 4) => addSnake(w, { x, y, d, len });

  // ---- Portals: two pairs. After every 4 apples they jump to new places ----
  function portals(w) {
    for (let i = 0; i < w.tiles.length; i++) if (w.tiles[i] >= T.PORTAL) w.tiles[i] = 0; const put = [];
    for (let n = 0, t = 0; n < 4 && t < 500; t++) { const x = 2 + (w.rnd() * (w.W - 4) | 0), y = 2 + (w.rnd() * (w.H - 4) | 0); if (w.occ[y * w.W + x] || at(w, x, y) || R.foodAt(w, x, y) || dist(w, x, y) < 5 || put.some(p => Math.abs(p[0] - x) + Math.abs(p[1] - y) < 6)) continue; put.push([x, y]); w.tiles[y * w.W + x] = T.PORTAL + (n >> 1); n++; }
    w.ver++; w.moving = false;
  }
  M.portals = { w: 20, h: 20, gold: 5, quick: [135, 90, 1], start(w) { me(w, 9, 10); mark(w); portals(w); }, eat(w, s, f) { if (f.k === 'apple' && w.count % 4 === 0) w.moving = true; },
    beat(w) { if (w.moving && !w.snakes[0].body.some(p => p.j === 2 || at(w, p.x, p.y) >= T.PORTAL)) { portals(w); ev(w, 'shift', {}); } } };

  // ---- Maze: narrow ways without dead ends. 7 apples, then the next maze ----
  function maze(w) {
    const W = w.W, H = w.H, t = w.tiles, go = (x, y) => [0, 1, 2, 3].filter(d => inside(w, x + 2 * DX[d], y + 2 * DY[d])), room = [[0, 0]], open = (x, y, d) => { t[(y + DY[d]) * W + x + DX[d]] = 0; };
    t.fill(1); t[0] = 0;
    while (room.length) { const [x, y] = room[room.length - 1], ways = go(x, y).filter(d => at(w, x + 2 * DX[d], y + 2 * DY[d])); if (!ways.length) { room.pop(); continue; } const d = ways[w.rnd() * ways.length | 0]; open(x, y, d); t[(y + 2 * DY[d]) * W + x + 2 * DX[d]] = 0; room.push([x + 2 * DX[d], y + 2 * DY[d]]); }
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) { const shut = go(x, y).filter(d => at(w, x + DX[d], y + DY[d])), ways = go(x, y).length - shut.length; if (shut.length && (ways < 2 || w.rnd() < .22)) open(x, y, shut[w.rnd() * shut.length | 0]); }
    const c = (W >> 2) * 2; for (let x = c - 4; x <= c + 4; x++) t[c * W + x] = 0; for (let y = c - 1; y <= c + 1; y++) for (let x = c - 1; x <= c + 1; x++) t[y * W + x] = 0;
    w.ver++; return c;
  }
  M.maze = { w: 17, h: 17, rocks: 1, ms: 165, start(w) { const c = maze(w); me(w, c, c); w.level = 1; },
    eat(w, s, f) { if (f.k !== 'apple' || w.count % 7) return; w.level++; s.score += 5; w.next = true; },
    beat(w) { if (!w.next) return; w.next = false; const s = w.snakes[0], c = maze(w); lay(s, c, c, 1, 4); w.food = []; mark(w); reach(w); w.hold = 12; w.ms = Math.max(120, 165 - 6 * (w.level - 1)); s.next = w.beat + 2; ev(w, 'level', { n: w.level }); } };

  // ---- Runaway: the apples have legs ----
  M.runaway = { w: 20, h: 20, apples: 3, quick: [130, 92, .8], apple: w => ({ run: w.rnd() < .2 ? 3 : 4, far: 5 }), start(w) { me(w, 9, 10); } };

  // ---- Bricks: every apple leaves a stone. The hammer takes some away ----
  M.bricks = { w: 20, h: 20, rocks: 1, gold: 0, quick: [128, 92, .6], start(w) { me(w, 9, 10); },
    eat(w, s, f) {
      if (f.k === 'hammer') { let n = 0; const h = f; for (let y = h.y - 3; y <= h.y + 3; y++) for (let x = h.x - 3; x <= h.x + 3; x++) if (inside(w, x, y) && at(w, x, y) === T.WALL) { set(w, x, y, 0); ev(w, 'smash', { x, y }); n++; } s.score += n; reach(w); return; }
      if (f.k !== 'apple') return;
      for (let t = 0; t < 80; t++) { const i = R.freeCell(w, 5); if (i < 0) break; const before = reach(w); w.tiles[i] = T.WALL; if (reach(w) < before - 1 || bad(w, i)) { w.tiles[i] = 0; reach(w); continue; } w.ver++; ev(w, 'stone', { x: i % w.W, y: i / w.W | 0 }); break; }
      if (w.count % 9 === 0) spawn(w, 'hammer');
    } };

  // ---- Ice: you can't turn on it ----
  M.ice = { w: 20, h: 20, gold: 5, quick: [135, 95, .8], start(w) {
    me(w, 6, 10);
    for (let n = 0, t = 0; n < 7 && t < 200; t++) { const cx = 4 + w.rnd() * 12, cy = 4 + w.rnd() * 12, rx = 1.6 + w.rnd() * 2, ry = 1.4 + w.rnd() * 1.8; if (Math.abs(cy - 10) < ry + 1 && cx < 12) continue; for (let y = 2; y < 18; y++) for (let x = 2; x < 18; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1) w.tiles[y * 20 + x] = T.ICE; n++; }
  } };

  // ---- Rush: 60 seconds. A crash costs 5 of them. Quick bites in a row count more ----
  M.rush = { w: 18, h: 18, wrap: true, apples: 3, ms: 105, time: 60, start(w) { me(w, 8, 9); w.combo = 0; w.lastBite = -99; },
    eat(w, s, f) { if (f.k !== 'apple') return; w.combo = w.beat - w.lastBite < sec(w, 2.6) ? Math.min(5, w.combo + 1) : 1; w.lastBite = w.beat; s.score += w.combo - 1; if (w.combo > 1) ev(w, 'combo', { n: w.combo, x: f.x, y: f.y }); },
    hit(w, s) { w.left = Math.max(1, w.left - sec(w, 5)); w.combo = 0; ev(w, 'ouch', { x: s.body[0].x, y: s.body[0].y, n: 5 }); const n = Math.max(4, s.body.length >> 1); cut(w, s, n); s.fx.ghost = w.beat + sec(w, 1.5); s.bad = 'go'; return true; } };

  // ---- Snip: bite your own tail. Everything behind the bite turns into points (and into stones, for a while) ----
  M.snip = { w: 20, h: 20, apples: 2, quick: [130, 85, .7], start(w) { me(w, 9, 10, 1, 6); w.stones = []; w.cuts = 0; },
    eat(w, s, f) { if (f.k === 'apple') { s.score--; s.grow += 2; } },   // (apples only make you longer here)
    hit(w, s, why, by) {
      if (why !== 'tail') return false; const i = s.body.findIndex(p => p.x === s.to.x && p.y === s.to.y); if (i < 0) { s.bad = 'go'; return true; }
      const gone = cut(w, s, i), n = gone.length, times = n >= 24 ? 4 : n >= 16 ? 3 : n >= 9 ? 2 : 1; s.score += n * times; s.old = null; w.cuts++; ev(w, 'snip', { n, times, x: s.to.x, y: s.to.y });
      gone.slice(1).forEach((p, k) => { if (k % 2 === 0) { w.tiles[p.y * w.W + p.x] = T.WALL; w.stones.push([p.y * w.W + p.x, w.beat + sec(w, 7)]); } }); w.ver++; s.bad = 'go'; return true;
    },
    beat(w) { const s = w.snakes[0]; if (w.beat % 16 === 0) s.grow++; const n = w.stones.length; w.stones = w.stones.filter(([i, until]) => { if (w.beat < until) return true; w.tiles[i] = 0; return false; }); if (w.stones.length < n) w.ver++; } };

  // ---- Squeeze: the walls come closer. 3 apples push them back ----
  function ring(w, r) {
    w.base = w.base || w.tiles.slice(); w.ring = r;
    for (let i = 0; i < w.tiles.length; i++) { const x = i % w.W, y = i / w.W | 0; w.tiles[i] = Math.min(x, y, w.W - 1 - x, w.H - 1 - y) < r ? T.WALL : w.base[i]; }
    w.food = w.food.filter(f => !R.solid(at(w, f.x, f.y))); w.ver++; if (w.open) reach(w, { x: w.W >> 1, y: w.H >> 1 });
    for (const s of w.snakes) if (s.alive) { const i = s.body.findIndex(p => R.solid(at(w, p.x, p.y))); if (i === 0) R.crash(w, s, 'squeeze'); else if (i > 0) cut(w, s, i); } mark(w);
  }
  M.squeeze = { w: 22, h: 22, apples: 2, quick: [130, 95, .6], start(w) { me(w, 10, 11); w.ring = 0; w.shut = sec(w, 12); },
    eat(w, s, f) { if (f.k === 'apple' && w.count % 3 === 0 && w.ring > 0) w.push = true; },
    beat(w) { if (w.push) { w.push = false; ring(w, w.ring - 1); ev(w, 'push', {}); } w.warn = w.shut - w.beat < sec(w, 3); if (w.beat >= w.shut) { w.shut = w.beat + sec(w, Math.max(5, 9 - w.count * .08)); if (w.ring < 8) { ring(w, w.ring + 1); ev(w, 'close', {}); } } } };

  // ---- Night: you only see what's near your head ----
  M.night = { w: 20, h: 20, rocks: 1, apples: 2, quick: [150, 110, .8], start(w) { me(w, 9, 10); rocks(w, 11); w.light = 5; },
    eat(w, s, f) { w.light = Math.min(7, w.light + .9); if (f.k === 'lamp') w.lamp = w.beat + sec(w, 4); else if (w.count % 5 === 0) spawn(w, 'lamp'); }, beat(w) { w.light = Math.max(3.6, w.light - .012); } };

  // ---- Party: power-ups all the time ----
  M.party = { w: 22, h: 22, rocks: 1, apples: 3, gold: 4, quick: [122, 90, .5], powers: ['boost', 'ghost', 'magnet', 'shield', 'double', 'snip'], start(w) { me(w, 10, 11); rocks(w, 8); }, beat(w) { gifts(w, 4, 2); } };
  function gifts(w, every, most) { if (w.beat % sec(w, every) === 0 && w.food.filter(f => w.R.powers.includes(f.k)).length < most) spawn(w, w.R.powers[w.rnd() * w.R.powers.length | 0], { far: 4 }); }

  // ---- Tiny: fill the whole little board ----
  M.tiny = { w: 8, h: 8, ms: 165, start(w) { me(w, 4, 4, 1, 3); } };

  // ---- Arena: you against up to 5 computer snakes (they think in ai.js) ----
  const crowd = (w, n) => { for (let i = 0; i < n; i++) { const a = Math.PI * (.5 + 2 * i / n), x = Math.round(w.W / 2 + Math.cos(a) * w.W * .36), y = Math.round(w.H / 2 + Math.sin(a) * w.H * .36), d = Math.abs(Math.cos(a)) > .7 ? (x > w.W / 2 ? 0 : 2) : (y > w.H / 2 ? (i % 2 ? 1 : 3) : (i % 2 ? 3 : 1)); addSnake(w, { x, y, d, len: 5, ...(w.R.cast ? w.R.cast[i] : {}) }); } };
  M.arena = { w: 32, h: 32, rocks: 1, crumbs: true, apples: 9, ms: 125, powers: ['boost', 'ghost', 'magnet', 'shield', 'double', 'freeze'], n: 4, start(w) { crowd(w, w.R.n); rocks(w, 14); w.ring = 0; w.shut = sec(w, 50); if (w.R.respawn) w.snakes.forEach(s => { s.lives = 99; }); },
    beat(w) { gifts(w, 6, 3); if (w.R.respawn) return; w.warn = w.shut - w.beat < sec(w, 4) && w.ring < 12; if (w.beat >= w.shut) { w.shut = w.beat + sec(w, 7); if (w.ring < 12) { ring(w, w.ring + 1); ev(w, 'close', {}); } } },
    end(w) { if (w.R.respawn) return; const up = w.snakes.filter(s => s.alive); if (up.length < 2 || !w.snakes[0].alive) { w.place = w.snakes[0].alive ? 1 : up.length + 1; finish(w, w.snakes[0].alive); } } };

  // ---- Two players: the last one on the board wins the round ----
  M.duo = { w: 22, h: 22, apples: 4, ms: 125, crumbs: true, powers: ['boost', 'ghost', 'shield', 'freeze', 'magnet'], start(w) { addSnake(w, { x: 5, y: 16, d: 1, len: 5, team: 0 }); addSnake(w, { x: 16, y: 5, d: 3, len: 5, team: 1 }); },
    beat(w) { if (w.R.gifts) gifts(w, 6, 2); }, end(w) { const up = w.snakes.filter(s => s.alive); if (up.length < 2) { w.winner = up.length ? up[0].id : -1; finish(w, true); } } };

  // ---- Bosses: grab the bolts, every bolt takes pieces off the big snake. You have 3 hearts ----
  /* ✏️ EDIT: the bosses. len: how long, pace: beats for one cell (you need 2, so 4 is half as fast), stones: drops one every … seconds, dig: goes under the ground every … seconds, two: a pair, rest: how long it forgets about you now and then */
  const BOSSES = [
    { name: 'Grumble', len: 16, pace: 4, skin: 'moss', line: 'Slow and sleepy. Stay away from his body.' },
    { name: 'Pebble', len: 24, pace: 4, skin: 'sand', stones: 4, rest: 50, line: 'Drops stones wherever she goes.' },
    { name: 'The twins', len: 16, pace: 3, skin: 'plum', two: true, rest: 45, line: 'Two at once, from two sides.' },
    { name: 'Mole', len: 32, pace: 3, skin: 'ash', dig: 8, rest: 25, line: 'Goes under the ground and comes up near you.' },
    { name: 'The old king', len: 48, pace: 3, skin: 'ember', stones: 5, dig: 12, angry: true, rest: 10, line: 'Has seen it all. Gets faster when he is angry.' },
  ];
  M.boss = { w: 24, h: 24, apples: 0, ms: 125, stage: 0, start(w) {
    const B = w.B = BOSSES[w.R.stage] || BOSSES[0]; me(w, 6, 20); w.snakes[0].lives = 3; w.snakes[0].team = 0; w.stones = [];
    for (let i = 0; i < (B.two ? 2 : 1); i++) addSnake(w, { x: i ? 8 : 15, y: i ? 6 : 3, d: i ? 1 : 3, len: 4, boss: 1, team: 1, bot: 'boss', name: B.name, skin: B.skin, base: B.pace, lives: 1 }).grow = B.len - 4; spawn(w, 'bolt', { far: 5 });
    w.full = B.len * (B.two ? 2 : 1); w.drop = sec(w, 6); w.dig = sec(w, 7);
  },
  eat(w, s, f) {
    if (s.boss) { if (f.k === 'bolt') spawn(w, 'bolt', { far: 8 }); return; }
    if (f.k === 'heart') { s.lives = Math.min(3, s.lives + 1); return; } if (f.k !== 'bolt') return;
    const b = w.snakes.filter(o => o.boss && o.alive).sort((p, q) => q.body.length + q.grow - p.body.length - p.grow)[0]; if (!b) return; s.score++;
    const tail = b.body[b.body.length - 1]; ev(w, 'zap', { x: f.x, y: f.y, x2: tail.x, y2: tail.y }); const rest = b.body.length + b.grow - 4; if (w.hole) w.hole.n -= 4; else { cut(w, b, Math.max(1, Math.min(b.body.length, rest))); b.grow = Math.max(0, rest - b.body.length); }
    if (rest <= 2 && !w.hole) { b.alive = false; b.lives = 0; ev(w, 'die', { s: b.id, why: 'bolt', by: 0, x: b.body[0].x, y: b.body[0].y }); } else if (w.B.angry && rest < 26) b.base = 2;
    if (w.snakes.some(o => o.boss && o.alive)) spawn(w, 'bolt', { far: 7 }); if (s.score % 4 === 0) spawn(w, 'heart');
  },
  hit(w, s, why) { if (!s.boss) return false; s.d = (s.d + 1) % 4; s.next = w.beat + 1; return true; },   // (a boss never dies from a bump: it turns)
  beat(w) {
    const B = w.B, b = w.snakes.find(s => s.boss && s.alive); if (!b) return;
    if (B.stones && w.beat >= w.drop) { w.drop = w.beat + sec(w, B.stones); const p = b.old || b.body[b.body.length - 1]; if (p && !w.occ[p.y * w.W + p.x] && !at(w, p.x, p.y) && dist(w, p.x, p.y) > 3) { set(w, p.x, p.y, T.WALL); w.stones.push([p.y * w.W + p.x, w.beat + sec(w, 16)]); ev(w, 'stone', { x: p.x, y: p.y }); } }
    const n = w.stones.length; w.stones = w.stones.filter(([i, u]) => { if (w.beat < u) return true; w.tiles[i] = 0; return false; }); if (n !== w.stones.length) w.ver++;
    if (B.dig && w.beat >= w.dig && !w.hole) { const h = w.snakes[0], k = h.body[0]; const x = Math.max(3, Math.min(w.W - 4, k.x + DX[h.d] * 7 + (w.rnd() * 5 | 0) - 2)), y = Math.max(3, Math.min(w.H - 4, k.y + DY[h.d] * 7 + (w.rnd() * 5 | 0) - 2)); w.hole = { x, y, at: w.beat + sec(w, 1.8), n: b.body.length + b.grow }; b.under = true; b.body = [{ x: -9, y: -9, d: 1, j: 0 }]; b.old = null; b.next = w.hole.at + 2; ev(w, 'dig', { x, y }); }
    if (w.hole && w.beat >= w.hole.at) { const { x, y } = w.hole, len = Math.max(3, w.hole.n); b.body = [{ x, y, d: b.d, j: 0 }]; b.grow = len - 1; b.under = false; w.hole = null; w.dig = w.beat + sec(w, B.dig); ev(w, 'up', { x, y }); mark(w); const v = w.snakes[0]; if (v.alive && v.body.some(p => p.x === x && p.y === y) && !R.has(w, v, 'ghost')) R.crash(w, v, 'snake', b); }
  },
  end(w) { const s = w.snakes[0]; if (!w.snakes.some(o => o.boss && o.alive)) finish(w, true); else if (!s.alive && !s.back) finish(w, false); } };

  // ---- A level somebody built: map is a text with one letter per cell ----
  const LETTERS = { '.': 0, '#': T.WALL, '~': T.ICE, 'x': T.CRACK, '^': 5, '>': 6, 'v': 7, '<': 8, 'a': 10, 'b': 11, 'c': 12 };
  M.own = { w: 20, h: 20, rocks: 1, start(w) { const m = w.R.map; let p = m.indexOf('S'); if (p < 0) p = 0; for (let i = 0; i < w.tiles.length; i++) w.tiles[i] = LETTERS[m[i]] || 0; const x = p % w.W, y = p / w.W | 0; let d = 1, far = -1; for (let e = 0; e < 4; e++) { let n = 0; while (n < 9 && inside(w, x + DX[e] * (n + 1), y + DY[e] * (n + 1)) && !at(w, x + DX[e] * (n + 1), y + DY[e] * (n + 1))) n++; if (n > far) { far = n; d = e; } } const s = me(w, x, y, d, 1); s.grow = 3; },
    eat(w, s, f) { if (w.R.goal && f.k === 'apple' && w.count >= w.R.goal) finish(w, true); } };

  Object.assign(R, { BOSSES, LETTERS, rocks, ring });
})(typeof module !== 'undefined' ? require('./rules.js') : Rules);
