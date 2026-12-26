'use strict';
/* The rules of Snake. Nothing is drawn in here, so computer snakes can try everything out in Node too.
   A world (w) has a board (tiles), snakes and food. step(w) is one beat: a normal snake moves one cell every 2 beats. */
const Rules = (() => {
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];   // up, right, down, left
  const T = { FLOOR: 0, WALL: 1, ICE: 2, HOLE: 3, CRACK: 4, ARROW: 5 /* 5 to 8: up, right, down, left */, PORTAL: 10 /* 10, 11, 12: three pairs */ };
  /* ✏️ EDIT: what's lying around: points, how much you grow, and how many seconds it stays (life) or works (fx) */
  const KINDS = {
    apple: { pts: 1, grow: 1 }, gold: { pts: 5, grow: 3, life: 6 }, crumb: { pts: 1, grow: 1, life: 14 },
    boost: { fx: 5, life: 10 }, ghost: { fx: 6, life: 10 }, magnet: { fx: 8, life: 10 }, shield: { fx: 999, life: 10 }, double: { fx: 8, life: 10 },
    freeze: { fx: 4, life: 10 }, snip: { life: 10 }, hammer: { life: 12 }, lamp: { life: 9 }, bolt: { grow: 1 }, heart: { life: 9 },
  };
  const MODES = { classic: { w: 20, h: 20, gold: 5 } };   // (the other ways to play are in modes.js)

  // Random numbers you can start at the same place again: that makes the daily board the same for everybody
  function random(seed) { let a = seed | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const sec = (w, s) => Math.round(s * 2000 / w.ms), ev = (w, t, o) => { w.events.push({ t, ...o }); };
  const has = (w, s, fx) => s.fx[fx] > w.beat, at = (w, x, y) => w.tiles[y * w.W + x], inside = (w, x, y) => x >= 0 && y >= 0 && x < w.W && y < w.H;
  const solid = t => t === T.WALL || t === T.HOLE;

  function make(mode, o = {}) {
    const R = { ...MODES[mode], ...o }, W = R.w, H = R.h;
    const w = { mode, R, W, H, wrap: !!R.wrap, ms: R.ms || 117, beat: 0, hold: 0, ver: 1, count: 0, left: 0, over: false, won: false,
      tiles: new Uint8Array(W * H), occ: new Uint8Array(W * H), snakes: [], food: [], events: [], rnd: random(R.seed || Math.random() * 1e9) };
    if (R.time) w.left = sec(w, R.time);
    if (R.start) R.start(w);
    if (!w.snakes.length) addSnake(w, { x: 9, y: 10, d: 1, len: 4 });
    mark(w); if (R.rocks) reach(w); refill(w);
    return w;
  }
  function addSnake(w, o) {
    const s = { id: w.snakes.length, body: [], d: 1, len: 4, q: [], alive: true, grow: 0, score: 0, eaten: 0, kills: 0, lives: 1, base: 2, moves: 0, moved: w.beat - 2, dur: 2, next: w.beat + 2, fx: {}, bulge: [], old: null, longest: 4, ...o };
    lay(s, o.x, o.y, s.d, s.len); w.snakes.push(s); return s;
  }
  // Every piece knows its cell, the way it came in (d), and if it jumped there: j = 1 over the edge, 2 through a portal
  function lay(s, x, y, d, n) { s.d = d; s.body = Array.from({ length: n }, (_, i) => ({ x: x - DX[d] * i, y: y - DY[d] * i, d, j: 0 })); s.q = []; s.grow = 0; s.old = null; s.bulge = []; }
  // occ: which snake is on which cell (its number + 1)
  function mark(w) { w.occ.fill(0); for (const s of w.snakes) if (s.alive) for (const p of s.body) if (inside(w, p.x, p.y)) w.occ[p.y * w.W + p.x] = s.id + 1; }
  const foodAt = (w, x, y) => w.food.find(f => f.x === x && f.y === y);

  // The cells you can get to and out of again: with rocks on the board, food only goes there
  function reach(w, from = w.snakes[0].body[0]) {
    const open = new Uint8Array(w.W * w.H), todo = [from.y * w.W + from.x]; open[todo[0]] = 1; let n = 1;
    while (todo.length) { const c = todo.pop(), x = c % w.W, y = c / w.W | 0; for (let d = 0; d < 4; d++) { let a = x + DX[d], b = y + DY[d]; if (w.wrap) { a = (a + w.W) % w.W; b = (b + w.H) % w.H; } const i = b * w.W + a; if (inside(w, a, b) && !open[i] && !solid(w.tiles[i])) { open[i] = 1; n++; todo.push(i); } } }
    for (let i = 0; i < open.length; i++) if (open[i]) { const x = i % w.W, y = i / w.W | 0; let ways = 0; for (let d = 0; d < 4; d++) { let a = x + DX[d], b = y + DY[d]; if (w.wrap) { a = (a + w.W) % w.W; b = (b + w.H) % w.H; } if (inside(w, a, b) && !solid(at(w, a, b))) ways++; } if (ways < 2) open[i] = 2; }
    w.open = open; return n;
  }
  function freeCell(w, far = 0) {   // a random empty cell (far: at least so many cells away from every head)
    const ok = i => { const t = w.tiles[i], x = i % w.W, y = i / w.W | 0; return (t === T.FLOOR || t === T.ICE) && !w.occ[i] && (!w.open || w.open[i] === 1) && !foodAt(w, x, y) && (!far || w.snakes.every(s => !s.alive || Math.abs(s.body[0].x - x) + Math.abs(s.body[0].y - y) >= far)); };
    for (let n = 0; n < 60; n++) { const i = w.rnd() * w.tiles.length | 0; if (ok(i)) return i; }
    const all = []; for (let i = 0; i < w.tiles.length; i++) if (ok(i)) all.push(i);
    return all.length ? all[w.rnd() * all.length | 0] : -1;
  }
  function spawn(w, k, o = {}) {
    const i = o.at !== undefined ? o.at : freeCell(w, o.far); if (i < 0) return null;
    const f = { k, x: i % w.W, y: i / w.W | 0, born: w.beat, until: KINDS[k].life ? w.beat + sec(w, KINDS[k].life) : 0, ...o }; w.food.push(f); return f;
  }
  function refill(w) {
    const n = w.R.apples === undefined ? 1 : w.R.apples; let have = 0; for (const f of w.food) if (f.k === 'apple') have++;
    for (; have < n; have++) if (!spawn(w, 'apple', w.R.apple ? w.R.apple(w) : {})) { if (!have && !w.over) finish(w, true); return; }   // (no room for an apple: the whole board is snake!)
  }
  function finish(w, won) { if (w.over) return; w.over = true; w.won = !!won; ev(w, 'end', { won: !!won }); }

  function eat(w, s, f) {
    const K = KINDS[f.k], R = w.R; w.food.splice(w.food.indexOf(f), 1);
    const pts = (K.pts || 0) * (has(w, s, 'double') ? 2 : 1); s.score += pts;
    if (K.grow) { s.grow += K.grow; s.bulge.push(s.moves); }
    if (f.k === 'apple') { s.eaten++; w.count++; } if (K.fx) s.fx[f.k] = w.beat + sec(w, K.fx);
    if (f.k === 'snip') cut(w, s, Math.max(3, Math.ceil(s.body.length / 2)));
    if (f.k === 'freeze') for (const o of w.snakes) if (o !== s && o.team !== s.team) o.fx.slow = w.beat + sec(w, K.fx);
    ev(w, 'eat', { s: s.id, k: f.k, x: f.x, y: f.y, pts });
    if (R.eat) R.eat(w, s, f);
    if (R.gold && f.k === 'apple' && s.eaten % R.gold === 0 && !w.food.some(o => o.k === 'gold')) spawn(w, 'gold');
    if (R.quick) w.ms = Math.max(R.quick[1], R.quick[0] - R.quick[2] * w.count);   // a bit faster with every apple
  }
  function cut(w, s, keep) { const gone = s.body.splice(keep); if (gone.length) { s.old = null; ev(w, 'cut', { s: s.id, n: gone.length, cells: gone.map(p => [p.x, p.y]) }); } return gone; }

  // Somebody hit something. why: wall (the edge), stone, tail, snake, hole, squeeze
  function crash(w, s, why, by) {
    if (has(w, s, 'shield') && why !== 'squeeze') { s.fx.shield = 0; s.fx.ghost = w.beat + 8; s.next = w.beat + 2; ev(w, 'saved', { s: s.id, x: s.body[0].x, y: s.body[0].y }); s.q = []; const h = s.body[0]; for (const d of [(s.d + 1) % 4, (s.d + 3) % 4]) { const x = h.x + DX[d], y = h.y + DY[d]; if (inside(w, x, y) && !solid(at(w, x, y))) { s.d = d; break; } } return; }
    if (w.R.hit && w.R.hit(w, s, why, by)) return;
    s.alive = false; s.why = why; s.by = by ? by.id : -1; s.lives--; s.diedAt = w.beat;
    ev(w, 'die', { s: s.id, why, by: s.by, x: s.body[0].x, y: s.body[0].y });
    if (by && by !== s) by.kills++;
    if (w.R.crumbs) s.body.forEach((p, i) => { if (i % 2 === 0 && inside(w, p.x, p.y) && !solid(at(w, p.x, p.y)) && at(w, p.x, p.y) < T.ARROW && !foodAt(w, p.x, p.y)) spawn(w, 'crumb', { at: p.y * w.W + p.x }); });
    if (s.lives > 0) s.back = w.beat + sec(w, 1.4);
  }
  // Put a snake back on the board, in the emptiest place there is
  function revive(w, s, n = 4) {
    let best = null, most = -1; mark(w);
    for (let t = 0; t < 90; t++) {
      const d = w.rnd() < .5 ? 1 : 3, x = n + 1 + (w.rnd() * (w.W - 2 * n - 2) | 0), y = 1 + (w.rnd() * (w.H - 2) | 0); let ok = true;
      for (let i = -n; i <= n + 1 && ok; i++) { const a = x + DX[d] * i; ok = inside(w, a, y) && !at(w, a, y) && !w.occ[y * w.W + a]; }
      if (!ok) continue; let near = 99; for (const o of w.snakes) if (o.alive && o !== s) near = Math.min(near, Math.abs(o.body[0].x - x) + Math.abs(o.body[0].y - y));
      if (near > most) { most = near; best = [x, y, d]; }
    }
    if (!best) { s.back = w.beat + 6; return; }
    lay(s, ...best, n); s.alive = true; s.back = 0; s.fx = { ghost: w.beat + sec(w, 2) }; s.next = w.beat + 3; s.moved = w.beat - 2; ev(w, 'back', { s: s.id, x: best[0], y: best[1] });
  }

  const pace = (w, s) => has(w, s, 'slow') ? s.base * 2 : has(w, s, 'boost') ? Math.max(1, s.base >> 1) : s.base;
  // Before the first step: you want to go the other way, so the snake turns around
  function about(w, s, d) { const t = s.body[s.body.length - 1]; if ((d + 2) % 4 === s.d && !solid(at(w, t.x + DX[d], t.y + DY[d]))) lay(s, t.x, t.y, d, s.body.length); }
  function turn(s, d) { const last = s.q.length ? s.q[s.q.length - 1] : s.d; if (d !== last && (d + 2) % 4 !== last && s.q.length < 3) { s.q.push(d); return true; } return false; }

  function step(w) {
    if (w.over) return; w.beat++;
    if (w.hold > 0) { w.hold--; for (const s of w.snakes) s.next++; return; }
    const R = w.R, W = w.W, go = [];
    for (const s of w.snakes) {
      if (!s.alive) { if (s.back && w.beat >= s.back) revive(w, s, s.len); continue; }
      if (w.beat < s.next) continue;
      const h = s.body[0], t = at(w, h.x, h.y);
      if (t >= T.ARROW && t < T.ARROW + 4) s.d = t - T.ARROW;                       // an arrow turns you
      else if (s.bot) { const d = w.think(w, s); if (t !== T.ICE && (d + 2) % 4 !== s.d) s.d = d; }
      else if (t !== T.ICE) while (s.q.length) { const d = s.q.shift(); if (d !== s.d && (d + 2) % 4 !== s.d) { s.d = d; break; } }   // (on ice nobody can turn: your turn waits)
      let x = h.x + DX[s.d], y = h.y + DY[s.d], j = 0, bad = '';
      if (!inside(w, x, y)) { if (w.wrap) { x = (x + W) % W; y = (y + w.H) % w.H; j = 1; } else bad = 'wall'; }
      if (!bad) {
        const n = at(w, x, y); if (solid(n) || (n >= T.ARROW && n < T.ARROW + 4 && (n - T.ARROW + 2) % 4 === s.d)) bad = n === T.HOLE ? 'hole' : 'stone';
        else if (n >= T.PORTAL) for (let i = 0; i < w.tiles.length; i++) if (w.tiles[i] === n && i !== y * W + x) { ev(w, 'portal', { s: s.id, x, y, x2: i % W, y2: i / W | 0, c: n - T.PORTAL }); x = i % W; y = i / W | 0; j = 2; break; }
      }
      s.to = { x, y, d: s.d, j }; s.bad = bad; s.by2 = null; go.push(s);
    }
    for (const s of go) {
      if (s.bad) continue; const f = foodAt(w, s.to.x, s.to.y); if (f) eat(w, s, f);
      if (R.trail) s.grow = 1;                                                      // (two players with endless tails)
      if (s.grow > 0) { s.grow--; s.old = null; } else { s.old = s.body.pop(); if (at(w, s.old.x, s.old.y) === T.CRACK) { w.tiles[s.old.y * W + s.old.x] = T.HOLE; w.ver++; ev(w, 'crack', { x: s.old.x, y: s.old.y }); } }
    }
    mark(w);
    for (const s of go) {
      if (s.bad) continue; const o = w.occ[s.to.y * W + s.to.x];
      if (o && !has(w, s, 'ghost') && !(s.boss && w.snakes[o - 1].boss)) { s.bad = o - 1 === s.id ? 'tail' : 'snake'; s.by2 = w.snakes[o - 1]; }
      else for (const e of go) if (e !== s && e.to.x === s.to.x && e.to.y === s.to.y && !e.bad && !has(w, s, 'ghost') && !has(w, e, 'ghost')) { if (s.boss || e.boss ? e.boss : e.body.length >= s.body.length) { s.bad = 'snake'; s.by2 = e; } }   // head on head: the longer one wins
    }
    for (const s of go) {
      if (s.bad) { crash(w, s, s.bad, s.by2); if (!s.alive || s.bad !== 'go') { if (s.alive && s.old) { s.body.push(s.old); s.old = null; } if (s.bad !== 'go') continue; } }
      s.body.unshift(s.to); s.moves++; s.moved = w.beat; s.dur = pace(w, s); s.next = w.beat + s.dur; if (s.body.length > s.longest) s.longest = s.body.length;
    }
    mark(w); if (R.beat) R.beat(w);
    // Things on the board: some run away, some are pulled by a magnet, some vanish after a while
    for (const f of [...w.food]) {
      if (f.until && w.beat >= f.until) { w.food.splice(w.food.indexOf(f), 1); continue; }
      if (f.run && w.beat % f.run === 0) run(w, f);
      if (w.beat % 2 === 0 && KINDS[f.k].pts) for (const s of w.snakes) if (s.alive && has(w, s, 'magnet')) {
        const h = s.body[0], a = h.x - f.x, b = h.y - f.y; if (Math.abs(a) + Math.abs(b) > 5) continue;
        const nx = f.x + (Math.abs(a) >= Math.abs(b) ? Math.sign(a) : 0), ny = f.y + (Math.abs(a) >= Math.abs(b) ? 0 : Math.sign(b));
        if (nx === h.x && ny === h.y) { eat(w, s, f); break; } if (!w.occ[ny * W + nx] && !at(w, nx, ny) && !foodAt(w, nx, ny)) slide(w, f, nx, ny); break;
      }
    }
    refill(w); if (R.time && --w.left <= 0) finish(w, false);
    const me = w.snakes[0]; if (!w.over && R.end) R.end(w); else if (!w.over && !me.alive && !me.back) finish(w, false);
  }
  const slide = (w, f, x, y) => { f.px = f.x; f.py = f.y; f.mt = w.beat; f.x = x; f.y = y; };
  function run(w, f) {   // food with legs: away from the nearest head, or just for a walk
    let near = 99, h = null; for (const s of w.snakes) if (s.alive) { const n = Math.abs(s.body[0].x - f.x) + Math.abs(s.body[0].y - f.y); if (n < near) { near = n; h = s.body[0]; } }
    if (near > 6 && w.rnd() < .6) return; let best = null, most = -99;
    for (let d = 0; d < 4; d++) { const x = f.x + DX[d], y = f.y + DY[d]; if (!inside(w, x, y) || at(w, x, y) || w.occ[y * w.W + x] || foodAt(w, x, y)) continue; const v = (near <= 6 ? Math.abs(h.x - x) + Math.abs(h.y - y) : 0) + w.rnd() * 1.5; if (v > most) { most = v; best = [x, y]; } }
    if (best) slide(w, f, ...best);
  }
  return { DX, DY, T, KINDS, MODES, random, make, step, turn, about, addSnake, lay, mark, reach, spawn, eat, cut, crash, revive, finish, freeCell, foodAt, at, inside, solid, has, sec, ev };
})();
if (typeof module !== 'undefined') module.exports = Rules;
