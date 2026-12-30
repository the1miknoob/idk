'use strict';
/* Merge Drop: the rules and the physics, without any drawing. Runs in the page and in Node, always in steps of 1/120 second
   and with its own dice and its own sine: the same start and the same drops give exactly the same game, on every device. */
const MD = (() => {
  const W = 420, H = 620, TOP = 96, WALL = 10, HANG = TOP - 40, DT = 1 / 120;
  const RADII = [15, 20, 26, 32, 39, 47, 56, 66, 77, 89, 102];   // the 11 sizes
  const POINTS = [1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 66];      // points for making each size
  const BIG = RADII.length - 1, TWO_BIG = 200;                   // two of the biggest: both gone, 200 points
  const BOMB = 20, JOKER = 21, ROCK = 22, ICE = 30;              // special balls in the queue (30 + size = frozen ball)
  const ODD = [0, 22, 24, 23];                                   // how big a bomb, a joker and a rock are
  const CHAIN = 110, LATE = 300, BLAST = 105;                    // steps between merges of one chain · steps over the line until it's over · reach of a bomb

  // ✏️ EDIT: how the normal glass feels. A world changes some of these numbers (see levels.js).
  const RULES = {
    g: 1500, bounce: 0.16, grip: 0.2, roll: 0.985, air: 0.996,   // pull, bounciness, friction, how long balls roll, air
    l: WALL, r: W - WALL, floor: H - WALL,                       // the inside of the glass
    tilt: 0, tiltT: 9,                                           // how far the glass swings (1 = 57 degrees), seconds for there and back
    magnet: 0, hole: null, belt: 0, beltT: 0, lift: 0, liftT: 8, // same kinds pull · black hole { x, y, r, pull, reach, move, T } · moving floor · floor going up
    bars: [], tiers: [1, 1, 1, 1, 1], mix: [], hp: 1, cold: 2, cool: 45,  // pegs and bars · which sizes come how often · special balls [[BOMB, 0.1]] · merges next to it until a rock breaks · … until ice melts · steps between drops
    start: [], queue: [], balls: 0, goals: [], safe: false,      // balls that are already there [size, x, y] · first balls · how many balls (0 = no end)
  };

  const PI = 3.141592653589793;
  function sin(x) { x -= Math.floor(x / (2 * PI) + 0.5) * 2 * PI; const s = x < 0 ? -1 : 1; x *= s; const p = x * (PI - x); return s * 16 * p / (49.3480220054468 - 4 * p); }   // (good to 0.002, and the same everywhere)
  const cos = x => sin(x + PI / 2);
  const dice = s => { s.rng = (s.rng + 0x6D2B79F5) | 0; let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const kindOf = c => c === BOMB ? 1 : c === JOKER ? 2 : c === ROCK ? 3 : 0, sizeOf = c => c >= ICE ? c - ICE : c < BOMB ? c : -1;
  const radiusOf = c => kindOf(c) ? ODD[kindOf(c)] : RADII[sizeOf(c)] || 0;

  class Sim {
    constructor(rules, seed) {
      const R = this.R = { ...RULES, ...rules };
      Object.assign(this, { rng: seed | 0, n: 0, ids: 0, score: 0, chain: 0, longest: 0, lastMerge: -999, lastDrop: -999, danger: 0, still: 0, dropped: 0, rolled: 0, merges: 0, big: -1, shake: 0, rain: 0, send: 0, state: '' });
      this.bodies = []; this.goals = R.goals.map(g => ({ ...g, have: 0 })); this.queue = R.queue.slice();
      this.con = []; this.used = 0; this.ev = []; this.log = [];   // (ev: what just happened, for pictures and sounds · log: everything the player did)
      this.move(); for (const [c, x, y] of R.start) this.put(c, x, y);
      this.cur = this.roll(); this.next = this.roll();
    }
    /* ---------- balls ---------- */
    roll() {   // the next ball of the queue (-1: no more)
      const R = this.R; if (R.balls && this.rolled >= R.balls) return -1; this.rolled++;
      if (this.queue.length) return this.queue.shift();
      if (R.mix.length) { let d = dice(this); for (const [c, share] of R.mix) if ((d -= share) < 0) return c === ICE ? ICE + this.size() : c; }
      return this.size();
    }
    size() { let sum = 0; const T = this.R.tiers; for (const w of T) sum += w; let d = dice(this) * sum; for (let t = 0; t < T.length; t++) if ((d -= T[t]) < 0) return t; return 0; }
    get left() { return this.R.balls ? this.R.balls - this.dropped : Infinity; }
    put(c, x, y, vx = 0, vy = 0) {
      const k = kindOf(c), r = radiusOf(c), m = r * Math.sqrt(r);
      const b = { id: this.ids++, k, t: sizeOf(c), x, y, vx, vy, a: 0, w: 0, r, full: r, im: 1 / m, ii: 2 / (m * r * r), age: 0, hit: 0, high: 0, ice: c >= ICE ? this.R.cold : 0, hp: k === 3 ? this.R.hp : 0, fuse: 0, dead: 0, px: x, py: y, pa: 0, tc: 0, tk: [], tn: [], tt: [] };   // (tk, tn, tt: what it touched in the last step and how hard)
      this.bodies.push(b); return b;
    }
    tell(e) { if (this.ev.length > 300) this.ev.length = 0; this.ev.push(e); }
    clampX(x, r) { const { l, r: right } = this.R; return right - l < 2 * r ? (l + right) / 2 : Math.max(l + r, Math.min(right - r, x)); }
    /* Everything a player can do: d = drop at x, s = shake, w = swap this ball with the next, z = remove the ball with this id */
    act(kind, v = 0) {
      if (this.state) return false;
      if (kind === 'd') {
        if (this.cur < 0 || this.n - this.lastDrop < this.R.cool) return false;
        v = Math.round(v); const c = this.cur, b = this.put(c, this.clampX(v + (dice(this) - 0.5) * 0.8, radiusOf(c)), HANG);   // (a hair to the side, or balls could stand on each other like a tower)
        this.lastDrop = this.n; this.dropped++;
        this.cur = this.next; this.next = this.roll(); this.tell({ e: 'drop', id: b.id, c });
      } else if (kind === 's') { if (!this.bodies.length) return false; this.shake = 36; this.tell({ e: 'shake' }); }
      else if (kind === 'w') { if (this.cur < 0 || this.next < 0) return false; [this.cur, this.next] = [this.next, this.cur]; this.tell({ e: 'swap' }); }
      else if (kind === 'z') { const b = this.bodies.find(o => o.id === v && !o.dead); if (!b) return false; b.dead = 1; this.tell({ e: 'zap', x: b.x, y: b.y, r: b.r, k: b.k, t: b.t }); if (b.k === 3) this.goal('rocks'); this.sweep(); }
      this.log.push([this.n, kind, v]); return true;
    }
    sweep() { const B = this.bodies; let j = 0; for (let i = 0; i < B.length; i++) if (!B[i].dead) B[j++] = B[i]; B.length = j; }
    /* ---------- moving parts ---------- */
    move() {
      const R = this.R, s = this.n * DT, turn = (T, p = 0) => 2 * PI * (s / T + p);
      const th = R.tilt ? R.tilt * sin(turn(R.tiltT)) : 0; this.angle = th; this.gx = R.g * (th ? sin(th) : 0); this.gy = R.g * (th ? cos(th) : 1);
      this.belt = R.belt * (R.beltT && Math.floor(s / R.beltT) % 2 ? -1 : 1);
      this.fy = R.floor - (R.lift ? R.lift * (0.5 - 0.5 * cos(turn(R.liftT))) : 0); this.fv = R.lift ? -R.lift * PI / R.liftT * sin(turn(R.liftT)) : 0;
      this.bars = R.bars.map(b => { const a = (b.a || 0) + (b.spin || 0) * s, mx = b.move ? b.move * sin(turn(b.T || 6)) : 0, len = b.len || 0; return { x: b.x + mx, y: b.y, r: b.r || 8, len, cx: len ? cos(a) * len : 0, cy: len ? sin(a) * len : 0, spin: b.spin || 0, vx: b.move ? b.move * 2 * PI / (b.T || 6) * cos(turn(b.T || 6)) : 0 }; });
      if (R.hole) { const h = R.hole; this.hole = { x: h.x + (h.move ? h.move * sin(turn(h.T || 10)) : 0), y: h.y, r: h.r }; }
    }
    pull() {   // magnets and the black hole
      const R = this.R, B = this.bodies, n = B.length;
      if (R.magnet) for (let i = 0; i < n; i++) { const a = B[i]; if (a.k || a.ice) continue; for (let j = i + 1; j < n; j++) { const b = B[j]; if (b.t !== a.t || b.k || b.ice) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1, far = 210 + a.r; if (d > far) continue; const f = R.magnet * (1 - 0.7 * d / far) * DT / d; a.vx += dx * f; a.vy += dy * f; b.vx -= dx * f; b.vy -= dy * f; } }
      if (this.hole) { const h = this.hole, reach = R.hole.reach || 170; for (const b of B) {
        const dx = h.x - b.x, dy = h.y - b.y, d = Math.sqrt(dx * dx + dy * dy) || 1; if (d > reach) continue;
        if (d < h.r + 4 && (b.k || b.t <= 6)) { b.dead = 1; this.tell({ e: 'eat', x: b.x, y: b.y, r: b.r, k: b.k, t: b.t, hx: h.x, hy: h.y }); this.goal('feed'); continue; }
        const f = R.hole.pull * (1 - d / reach) * DT / d; b.vx += (dx - dy * 0.35) * f; b.vy += (dy + dx * 0.35) * f; } }
    }
    /* ---------- one step of 1/120 second ---------- */
    step() {
      const R = this.R, B = this.bodies; this.n++; this.move();
      if (this.rain && this.n % 14 === 0) { this.rain--; this.put(ROCK, this.clampX(R.l + 24 + dice(this) * (R.r - R.l - 48), 23), 26, 0, 260); }
      if (this.shake) { if (this.shake % 12 === 0) for (const b of B) { b.vx += (dice(this) - 0.5) * 620; b.vy -= (120 + dice(this) * 330) * Math.min(1, R.g / 1000); b.w += (dice(this) - 0.5) * 8; } this.shake--; }
      const gx = this.gx * DT, gy = this.gy * DT;
      for (const b of B) {
        b.px = b.x; b.py = b.y; b.pa = b.a; b.age++;
        b.vx = (b.vx + gx) * R.air; b.vy = (b.vy + gy) * 0.9992; b.w *= R.roll;
        if (b.r < b.full) b.r = Math.min(b.full, b.r + b.full * 0.02);   // (a fresh ball grows, so it pushes the others away softly)
        if (b.fuse && --b.fuse === 0) this.boom(b);
      }
      if (R.magnet || this.hole) this.pull();
      this.touching(); this.solve();
      for (const b of B) {
        b.vx = Math.max(-1700, Math.min(1700, b.vx)); b.vy = Math.max(-1700, Math.min(1700, b.vy));
        if (b.hit && b.vx * b.vx + b.vy * b.vy < 50 && b.w * b.w * b.r * b.r < 50) { b.vx *= 0.93; b.vy *= 0.93; b.w *= 0.93; }   // (nearly still: come to rest instead of trembling)
        b.x += b.vx * DT; b.y += b.vy * DT; b.a += b.w * DT;
      }
      this.push();
      let busy = 0; const L = R.l, RR = R.r, wide = RR - L;
      for (const b of B) {   // whatever happens: nobody leaves the glass
        if (wide < 2 * b.r) b.x = (L + RR) / 2; else if (b.x < L + b.r) b.x = L + b.r; else if (b.x > RR - b.r) b.x = RR - b.r;
        if (b.y > this.fy - b.r) b.y = this.fy - b.r; if (b.y < b.r + 2) { b.y = b.r + 2; if (b.vy < 0) b.vy = 0; }
        if (b.vx * b.vx + b.vy * b.vy > 260 || b.fuse) busy = 1;
      }
      this.still = busy ? 0 : this.still + 1;
      this.sweep(); if (!this.state) this.judge();
    }
    note(a, b, nx, ny, sx, sy, kind, key) {   // two things touch
      const c = this.con[this.used] || (this.con[this.used] = { a: null, b: null, nx: 0.5, ny: 0.5, sx: 0.5, sy: 0.5, kind: 0, key: 0, ln: 0.5, lt: 0.5, mn: 0.5, mt: 0.5, up: 0.5 }); this.used++; let at = -1; for (let i = 0; i < a.tc; i++) if (a.tk[i] === key) { at = i; break; } const old = at >= 0;
      c.a = a; c.b = b; c.nx = nx; c.ny = ny; c.sx = sx; c.sy = sy; c.kind = kind; c.key = key;
      c.ln = old ? a.tn[at] : 0; c.lt = old ? a.tt[at] : 0;
      const im = a.im + (b ? b.im : 0); c.mn = 1 / im; c.mt = 1 / (3 * im);
      const vn = ((b ? b.vx : sx) - a.vx) * nx + ((b ? b.vy : sy) - a.vy) * ny;
      c.up = !old && vn < -70 ? -this.R.bounce * vn : 0; a.hit = 1; if (b) b.hit = 1;
      if (!old && vn < -110) this.tell({ e: 'hit', id: a.id, id2: b ? b.id : -1, nx, ny, v: -vn, x: a.x + nx * a.r, y: a.y + ny * a.r });
    }
    touching() {
      const R = this.R, B = this.bodies, n = B.length, fuse = b => { if (b.k === 1 && !b.fuse) { b.fuse = 95; this.tell({ e: 'fuse', id: b.id, x: b.x, y: b.y }); } }; this.used = 0; let pairs = null;
      for (let i = 0; i < n; i++) {
        const a = B[i]; if (a.dead) continue;
        if (a.x - a.r < R.l + 0.3) this.note(a, null, -1, 0, 0, 0, 1, -1);
        if (a.x + a.r > R.r - 0.3) this.note(a, null, 1, 0, 0, 0, 2, -2);
        if (a.y + a.r > this.fy - 0.3) { this.note(a, null, 0, 1, this.belt, this.fv, 3, -3); fuse(a); }
        for (let q = 0; q < this.bars.length; q++) {
          const w = this.bars[q], f = w.len ? Math.max(-1, Math.min(1, ((a.x - w.x) * w.cx + (a.y - w.y) * w.cy) / (w.len * w.len))) : 0, ox = w.cx * f, oy = w.cy * f, dx = w.x + ox - a.x, dy = w.y + oy - a.y, d2 = dx * dx + dy * dy, rr = a.r + w.r;
          if (d2 >= rr * rr) continue; const d = Math.sqrt(d2) || 1; this.note(a, null, dx / d, dy / d, w.vx - w.spin * oy, w.spin * ox, 10 + q, -10 - q); fuse(a);
        }
        for (let j = i + 1; j < n; j++) {
          const b = B[j]; const rr = a.r + b.r, dx = b.x - a.x; if (dx > rr + 1.5 || dx < -rr - 1.5) continue;
          const dy = b.y - a.y, d2 = dx * dx + dy * dy, lim = rr + 1.5; if (d2 >= lim * lim || b.dead) continue;
          const plain = !a.ice && !b.ice;
          if (plain && ((a.k === 0 && b.k === 0 && a.t === b.t) || (a.k + b.k === 2 && a.k !== 1 && (a.k ? b.t : a.t) < BIG))) { (pairs || (pairs = [])).push(a, b); continue; }
          if (d2 >= rr * rr) continue;
          const d = Math.sqrt(d2) || 1e-6; this.note(a, b, d2 ? dx / d : 0, d2 ? dy / d : 1, 0, 0, 0, b.id); fuse(a); fuse(b);
        }
      }
      if (pairs) for (let i = 0; i < pairs.length; i += 2) if (!pairs[i].dead && !pairs[i + 1].dead) this.merge(pairs[i], pairs[i + 1]);
    }
    solve() {   // written out in full, because this runs thousands of times a second
      const C = this.con, n = this.used, grip = this.R.grip;
      for (let i = 0; i < n; i++) { const c = C[i], a = c.a, b = c.b, jx = c.ln * c.nx - c.lt * c.ny, jy = c.ln * c.ny + c.lt * c.nx; if (c.ln === 0) continue; a.vx -= jx * a.im; a.vy -= jy * a.im; a.w -= a.r * c.lt * a.ii; if (b !== null) { b.vx += jx * b.im; b.vy += jy * b.im; b.w -= b.r * c.lt * b.ii; } }
      for (let it = 0; it < 10; it++) for (let i = 0; i < n; i++) {
        const c = C[i], a = c.a, b = c.b, nx = c.nx, ny = c.ny, top = grip * c.ln;
        if (b !== null) {
          const vt = -(b.vx - a.vx) * ny + (b.vy - a.vy) * nx - a.w * a.r - b.w * b.r; let lt = c.lt - vt * c.mt; lt = lt > top ? top : lt < -top ? -top : lt; const jt = lt - c.lt; c.lt = lt;
          a.vx += jt * ny * a.im; a.vy -= jt * nx * a.im; a.w -= a.r * jt * a.ii; b.vx -= jt * ny * b.im; b.vy += jt * nx * b.im; b.w -= b.r * jt * b.ii;
          let ln = c.ln + (c.up - (b.vx - a.vx) * nx - (b.vy - a.vy) * ny) * c.mn; if (ln < 0) ln = 0; const jn = ln - c.ln; c.ln = ln;
          a.vx -= jn * nx * a.im; a.vy -= jn * ny * a.im; b.vx += jn * nx * b.im; b.vy += jn * ny * b.im;
        } else {
          const vt = -(c.sx - a.vx) * ny + (c.sy - a.vy) * nx - a.w * a.r; let lt = c.lt - vt * c.mt; lt = lt > top ? top : lt < -top ? -top : lt; const jt = lt - c.lt; c.lt = lt; a.vx += jt * ny * a.im; a.vy -= jt * nx * a.im; a.w -= a.r * jt * a.ii;
          let ln = c.ln + (c.up - (c.sx - a.vx) * nx - (c.sy - a.vy) * ny) * c.mn; if (ln < 0) ln = 0; const jn = ln - c.ln; c.ln = ln; a.vx -= jn * nx * a.im; a.vy -= jn * ny * a.im;
        }
      }
      for (const b of this.bodies) b.tc = 0; for (let i = 0; i < n; i++) { const c = C[i], a = c.a, k = a.tc++; a.tk[k] = c.key; a.tn[k] = c.ln; a.tt[k] = c.lt; }
    }
    push() {   // whatever still overlaps is moved apart, a little at a time
      const C = this.con, n = this.used, R = this.R;
      for (let it = 0; it < 4; it++) for (let i = 0; i < n; i++) {
        const c = C[i], a = c.a, b = c.b; if (a.dead || (b && b.dead)) continue; let nx = c.nx, ny = c.ny, over;
        if (b) { const dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1e-6; nx = dx / d; ny = dy / d; over = a.r + b.r - d; }
        else if (c.kind === 1) over = R.l - a.x + a.r; else if (c.kind === 2) over = a.x + a.r - R.r; else if (c.kind === 3) over = a.y + a.r - this.fy;
        else { const w = this.bars[c.kind - 10], f = w.len ? Math.max(-1, Math.min(1, ((a.x - w.x) * w.cx + (a.y - w.y) * w.cy) / (w.len * w.len))) : 0, dx = w.x + w.cx * f - a.x, dy = w.y + w.cy * f - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1e-6; nx = dx / d; ny = dy / d; over = a.r + w.r - d; }
        over -= 0.25; if (over <= 0) continue; const m = Math.min(over * 0.5, 5) * c.mn;
        a.x -= nx * m * a.im; a.y -= ny * m * a.im; if (b) { b.x += nx * m * b.im; b.y += ny * m * b.im; }
      }
    }
    /* ---------- what happens ---------- */
    merge(a, b) {
      const joke = a.k === 2 ? a : b.k === 2 ? b : null, base = joke === a ? b : a, t = base.t + 1, x = joke ? base.x : (a.x + b.x) / 2, y = joke ? base.y : (a.y + b.y) / 2;
      a.dead = b.dead = 1; this.chain = this.n - this.lastMerge < CHAIN ? this.chain + 1 : 1; this.lastMerge = this.n; this.longest = Math.max(this.longest, this.chain); this.merges++;
      if (t > BIG) { this.score += TWO_BIG; this.tell({ e: 'two', x, y, t: BIG, pts: TWO_BIG, chain: this.chain }); this.knock(null, x, y, RADII[BIG], 260); }
      else {
        const m = this.put(t, x, y, (a.vx + b.vx) / 2, (a.vy + b.vy) / 2 - 60 * Math.min(1, this.R.g / 900)); m.r = base.r; m.big = 1; m.w = (a.w + b.w) / 2; m.hit = 1; m.age = 40; m.x = m.px = this.clampX(m.x, m.r);
        this.score += POINTS[t]; this.big = Math.max(this.big, t); this.tell({ e: 'merge', id: m.id, x, y, t, pts: POINTS[t], chain: this.chain, ax: a.x, ay: a.y, bx: b.x, by: b.y, joke: joke ? 1 : 0 }); this.knock(m, x, y, RADII[t], 26 + t * 3); this.goal('make', t);
      }
      if (this.chain > 1) this.send += this.chain > 3 ? 2 : 1; if (t >= 6) this.send += t >= 8 ? 2 : 1;   // (only a duel uses this: rocks for the other side)
      this.goal('chain', 0, this.chain);
    }
    knock(me, x, y, r, push) {   // a merge nudges its neighbors, cracks rocks and ice next to it
      for (const o of this.bodies) {
        if (o === me || o.dead) continue; const dx = o.x - x, dy = o.y - y, d = Math.sqrt(dx * dx + dy * dy) || 1; if (d > r + o.r + 9) continue;
        o.vx += dx / d * push; o.vy += dy / d * push;
        if (o.ice) { o.ice--; this.tell({ e: 'crack', x: o.x, y: o.y, r: o.r, ice: 1, left: o.ice }); if (!o.ice) this.goal('thaw'); }
        else if (o.k === 3) { o.hp--; this.tell({ e: 'crack', x: o.x, y: o.y, r: o.r, left: o.hp }); if (o.hp <= 0) { o.dead = 1; this.goal('rocks'); } }
      }
    }
    boom(b) {   // clears rocks and small balls, pushes the big ones
      b.dead = 1; this.tell({ e: 'boom', x: b.x, y: b.y, r: BLAST });
      for (const o of this.bodies) {
        if (o.dead) continue; const dx = o.x - b.x, dy = o.y - b.y, d = Math.sqrt(dx * dx + dy * dy) || 1; if (d - o.r * 0.6 > BLAST) continue;
        if (o.k === 3) { o.dead = 1; this.tell({ e: 'crack', x: o.x, y: o.y, r: o.r, left: 0 }); this.goal('rocks'); }
        else if (o.k === 1) { if (!o.fuse || o.fuse > 12) o.fuse = 12; }
        else if (o.k === 0 && o.t <= 3 && !o.ice) { o.dead = 1; this.score += POINTS[o.t]; this.tell({ e: 'pop', x: o.x, y: o.y, r: o.r, t: o.t, pts: POINTS[o.t] }); }
        else { if (o.ice) { o.ice = 0; this.tell({ e: 'crack', x: o.x, y: o.y, r: o.r, ice: 1, left: 0 }); this.goal('thaw'); } o.vx += dx / d * 420; o.vy += dy / d * 420 - 120; }
      }
    }
    goal(k, t, value) { for (const g of this.goals) if (g.k === k && (g.t === undefined || g.t === t)) g.have = value === undefined ? g.have + 1 : Math.max(g.have, value); }
    judge() {
      let high = null; for (const b of this.bodies) { b.high = b.hit && b.age > 110 && b.y - b.r < TOP && Math.abs(b.vy) < 120 ? 1 : 0; if (b.high && (!high || b.y < high.y)) high = b; }
      if (high) { this.danger++; if (this.R.safe && this.danger > 90) { high.dead = 1; this.danger = 0; this.tell({ e: 'zap', x: high.x, y: high.y, r: high.r, k: high.k, t: high.t }); this.sweep(); } } else this.danger = Math.max(0, this.danger - 8);
      const quiet = this.n - Math.max(this.lastDrop, this.lastMerge), end = this.cur < 0 && quiet > (this.still > 40 ? 70 : 420);
      let all = this.goals.length > 0; for (const g of this.goals) { if (g.k === 'score') g.have = this.score; else if (g.k === 'last') g.have = end ? 1 : 0; if (g.have < g.n) all = false; }
      if (all) { this.state = 'won'; this.tell({ e: 'won' }); } else if (this.danger > LATE) { this.state = 'over'; this.tell({ e: 'over' }); } else if (end) { this.state = 'out'; this.tell({ e: 'out' }); }
    }
    /* ---------- for the aim line and the robots: where does a ball dropped at x first touch something? ---------- */
    landing(x, r, y0 = HANG) {
      const g = Math.sqrt(this.gx * this.gx + this.gy * this.gy) || 1, dx = this.gx / g, dy = this.gy / g, R = this.R; let best = Math.max(0, (this.fy - r - y0) / dy), hit = null, bar = false;
      const look = (bx, by, br, b) => { const ox = bx - x, oy = by - y0, along = ox * dx + oy * dy; if (along <= 0) return; const off = ox * ox + oy * oy - along * along, rr = r + br; if (off >= rr * rr) return; const d = along - Math.sqrt(rr * rr - off); if (d < best) { best = Math.max(0, d); hit = b; bar = !b; } };
      for (const b of this.bodies) look(b.x, b.y, b.r, b);
      for (const w of this.bars) { const n = w.len ? Math.ceil(w.len / 9) : 0; for (let i = -n; i <= n; i++) look(w.x + w.cx * (n ? i / n : 0), w.y + w.cy * (n ? i / n : 0), w.r, null); }
      return { x: Math.max(R.l + r, Math.min(R.r - r, x + dx * best)), y: y0 + dy * best, hit, bar };
    }
    /* ---------- keep and bring back, exactly ---------- */
    save() { const o = {}; for (const k of ['R', 'rng', 'n', 'ids', 'score', 'chain', 'longest', 'lastMerge', 'lastDrop', 'danger', 'still', 'dropped', 'rolled', 'merges', 'big', 'shake', 'rain', 'send', 'state', 'bodies', 'goals', 'queue', 'cur', 'next', 'log']) o[k] = this[k]; return JSON.stringify(o); }
    static load(text) { const o = JSON.parse(text), s = new Sim({ ...o.R, start: [], queue: [] }, 0); Object.assign(s, o); s.ev = []; s.move(); return s; }
  }

  /* Two glasses with the same balls. Chains and big merges send rocks to the other side; your own rocks to come are canceled first. */
  class Duel {
    constructor(seed, rules, rules2 = rules) { this.s = [new Sim(rules, seed), new Sim(rules2, seed)]; this.wait = [0, 0]; this.sent = [0, 0]; this.n = 0; this.won = -1; }
    act(p, kind, v) { if (this.won >= 0) return false; const ok = this.s[p].act(kind, v); if (ok && kind === 'd') this.fall(p); return ok; }
    fall(p) { const k = Math.min(3, this.wait[p]); this.wait[p] -= k; this.s[p].rain += k; }
    step() {
      if (this.won >= 0) return; this.n++;
      for (let p = 0; p < 2; p++) {
        const s = this.s[p]; s.step(); let k = s.send; s.send = 0;
        if (k) { const c = Math.min(k, this.wait[p]); this.wait[p] -= c; k -= c; if (k) { this.wait[1 - p] += k; this.sent[p] += k; s.tell({ e: 'send', n: k }); } }
        if (this.wait[p] && this.n % 480 === 0 && s.n - s.lastDrop > 480) this.fall(p);   // (waiting doesn't help)
      }
      if (this.n > 90 * 120 && this.n % 1200 === 0) { this.wait[0]++; this.wait[1]++; }   // (after a minute and a half it rains for both)
      const a = this.s[0].state === 'over', b = this.s[1].state === 'over'; if (a || b) this.won = a && b ? (this.s[0].score >= this.s[1].score ? 0 : 1) : a ? 1 : 0;
    }
  }
  return { W, H, TOP, WALL, HANG, DT, RADII, POINTS, BIG, BOMB, JOKER, ROCK, ICE, ODD, LATE, BLAST, RULES, Sim, Duel, sin, cos, dice, kindOf, sizeOf, radiusOf };
})();
if (typeof module !== 'undefined') module.exports = MD;
