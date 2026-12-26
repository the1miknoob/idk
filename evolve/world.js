'use strict';
/* The living world: plants, plant eaters, hunters. Nobody sets a goal here: who has children that live, stays.
   Runs without the page too, and gives the same story for the same start number (only + - * / and square roots). */
(function (root) {
  const Evo = typeof module !== 'undefined' ? require('./evo.js') : root.Evo, { dice } = Evo, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const CX = 48, CY = 32, CELL = 20, W = CX * CELL, H = CY * CELL, B = 80, BX = W / B, BY = H / B;
  const YEAR = 480, IN = 13, HID = 5, OUT = 3, BRAIN = IN * HID + OUT * (HID + 1), MAX = 420;       // ✏️ EDIT: YEAR = steps per year
  // ✏️ EDIT: how the world works: costs per step, what food is worth…
  const R = { grow: 0.0027, bite: 0.02, food: 0.42, base: 0.0008, move: 0.0016, eye: 0.0002, meat: 1, rest: 110, grab: 0.13, crowd: 0.0008, sprint: 0.7, hide: 0.4, hungry: 1.5, start: 14 };
  const GREEN = 0.3, SAND = 0.12, tint = (h, g) => { let d = Math.abs(h - g); if (d > 0.5) d = 1 - d; return Math.min(1, d / 0.25); };
  class World {
    constructor(seed) {
      this.seed = seed; const d = this.d = dice(seed | 0), n = CX * CY; this.plant = new Float64Array(n); this.fert = new Float64Array(n); this.land = new Uint8Array(n);       // land: 0 green, 1 sand, 2 water
      const noise = (gx, gy) => { const v = Array.from({ length: gx * gy }, () => d.next()), f = t => t * t * (3 - 2 * t); return (x, y) => { const u = x / CX * gx, w = y / CY * gy, i = Math.floor(u), j = Math.floor(w), a = f(u - i), b = f(w - j), q = (p, r) => v[(p % gx) + (r % gy) * gx]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; }; };
      const n1 = noise(6, 4), n2 = noise(13, 9), n3 = noise(5, 4), n4 = noise(14, 10); for (let y = 0; y < CY; y++) for (let x = 0; x < CX; x++) { const i = x + y * CX, f = n1(x, y) * 0.65 + n2(x, y) * 0.35, wet = n3(x, y) * 0.7 + n4(x, y) * 0.3; this.land[i] = wet > 0.68 ? 2 : f < 0.4 ? 1 : 0; this.fert[i] = this.land[i] === 2 ? 0 : this.land[i] ? 0.22 : 0.35 + f * 0.8; this.plant[i] = this.fert[i] * (0.4 + 0.4 * d.next()); }
      this.t = 0; this.next = 1; this.list = []; this.log = []; this.news = []; this.hist = []; this.cold = 0; this.lush = 0; this.dead = { old: 0, hunger: 0, eaten: 0, other: 0 }; this.born = 0; this.food = [0, 0]; this.step = 1; this.marks = []; this.bank = [[], []];
      for (let i = 0; i < 150; i++) this.settler(0); for (let i = 0; i < R.start; i++) this.settler(1); this.note();
    }
    /* somebody who comes from outside: with simple instincts (go where it's green; run from hunters; follow prey) */
    settler(kind) {
      const d = this.d; if (this.bank && this.bank[kind].length) { const m = Object.assign({}, this.bank[kind][d.int(this.bank[kind].length)], { x: d.next() * W, y: d.next() * H, e: 1.2, kids: 0 }), z = this.child(m); if (z) { z.e = 0.6 * z.size; this.born--; } return z; }
      const b = new Int16Array(BRAIN), S = (h, i, v) => { b[h * IN + i] = v * 512; }, O = (o, h, v) => { b[IN * HID + o * (HID + 1) + h] = v * 512; };
      S(0, 2, -2); S(0, 4, 2); S(1, 7, 3); S(2, 5, 3); S(3, 6, 2.5); O(0, 0, kind ? 0.2 : 1); O(0, 1, kind ? 1.6 : -1.2); O(1, 5, 0.1); O(1, 2, kind ? 0 : -1.1); O(1, 3, 1);
      for (let i = 0; i < BRAIN; i++) b[i] += Math.round(d.bell() * 210);
      let x, y, k = 0; do { x = d.next() * W; y = d.next() * H; } while (this.land[this.at(x, y)] === 2 && k++ < 20);
      return this.add({ kind, x, y, size: clamp(1 + d.bell() * 0.1, 0.6, 1.6), spd: clamp((kind ? 1.15 : 0.95) + d.bell() * 0.12, 0.4, 2.2), eye: clamp(0.4 + d.bell() * 0.12, 0, 1), hue: d.next(), brain: b, gen: 1, e: 0.6 });
    }
    add(o) { if (this.list.length >= MAX) return null; const a = this.d.next() * 2 - 1, q = Math.sqrt(1 - a * a); this.list.push(Object.assign(o, { id: this.next++, dx: a, dy: this.d.next() < 0.5 ? q : -q, age: 0, till: YEAR * (5 + 3 * this.d.next()), wait: 0, kids: 0, mem: 0, turn: 0, go: 0.3, inp: null })); return o; }
    child(m) {
      const d = this.d, b = Int16Array.from(m.brain), rate = 0.03 + 0.1 * d.next(); for (let i = 0; i < BRAIN; i++) if (d.next() < rate) b[i] = clamp(Math.round(b[i] + d.bell() * 190), -8000, 8000);
      const v = (x, s, a, z) => clamp(d.next() < 0.4 ? x + d.bell() * s : x, a, z); let hue = d.next() < 0.5 ? m.hue + d.bell() * 0.035 : m.hue; hue -= Math.floor(hue);
      m.e -= 0.42 * m.size; m.kids++; this.born++; return this.add({ kind: m.kind, x: m.x, y: m.y, size: v(m.size, 0.06, 0.6, 1.6), spd: v(m.spd, 0.06, 0.4, 2.2), eye: v(m.eye, 0.06, 0, 1), hue, brain: b, gen: m.gen + 1, e: 0.36 * m.size, mom: m.id });
    }
    at(x, y) { return Math.min(CX - 1, Math.floor(x / CELL)) + Math.min(CY - 1, Math.floor(y / CELL)) * CX; }
    look(x, y) { x = x < 0 ? x + W : x >= W ? x - W : x; y = y < 0 ? y + H : y >= H ? y - H : y; return this.plant[this.at(x, y)]; }
    season() { return this.t % YEAR / YEAR; }                    // 0 spring, 0.25 summer, 0.5 autumn, 0.75 winter
    warmth() { const s = this.season(), p = s < 0.5 ? 16 * s * (0.5 - s) : -16 * (s - 0.5) * (1 - s); return clamp(0.85 + 0.75 * p, 0.1, 2) * (this.cold > 0 ? 0.3 : 1) * (this.lush > 0 ? 2.2 : 1); }
    /* how far can m see o? Colors like the ground hide you, tall plants too */
    think(c) {
      const inp = c.inp || (c.inp = new Float64Array(IN)), { x, y, dx, dy } = c, D = 34, here = this.look(x, y); inp[0] = 1; inp[1] = clamp(c.e / c.size, 0, 1); const s = 0.6, q = 0.8, lx = dx * q + dy * s, ly = dy * q - dx * s, rx = dx * q - dy * s, ry = dy * q + dx * s;
      inp[2] = this.look(x + lx * D, y + ly * D); inp[3] = this.look(x + dx * D, y + dy * D); inp[4] = this.look(x + rx * D, y + ry * D); inp[5] = here;
      const far = 60 + 90 * c.eye, open = -1 + 1.75 * c.eye; let bo = 1e9, bk = 1e9, o = null, k = null; const bx = Math.floor(x / B), by = Math.floor(y / B);       // sharp eyes see far but only ahead, wide eyes see all around but not far
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const L = this.grid[(bx + i + BX) % BX + ((by + j + BY) % BY) * BX]; for (const z of L) { if (z === c || z.gone) continue; let ex = z.x - x, ey = z.y - y; if (ex > W / 2) ex -= W; else if (ex < -W / 2) ex += W; if (ey > H / 2) ey -= H; else if (ey < -H / 2) ey += H; const r2 = ex * ex + ey * ey; if (r2 > far * far) continue; const other = z.kind !== c.kind; if (other ? r2 >= bo : r2 >= bk) continue; const r = Math.sqrt(r2) + 1e-6; if (r > 22 && (ex * dx + ey * dy) / r < open) continue; if (other && r > far * this.shows(z)) continue; if (other) { bo = r2; o = [ex / r, ey / r, r]; } else { bk = r2; k = [ex / r, ey / r, r]; } } }
      const put = (a, n) => { if (!a) { inp[n] = inp[n + 1] = inp[n + 2] = 0; return; } const near = 1 - a[2] / far; inp[n] = near; inp[n + 1] = (a[0] * -dy + a[1] * dx) * (0.35 + near); inp[n + 2] = (a[0] * dx + a[1] * dy) * (0.35 + near); }; put(o, 6); put(k, 9); inp[12] = c.mem; c.sees = o;
      const b = c.brain, h = c.hid || (c.hid = new Float64Array(HID)); let n = 0; for (let i = 0; i < HID; i++) { let v = 0; for (let j = 0; j < IN; j++) v += inp[j] * b[n++]; v *= 0.001953125; h[i] = v / Math.sqrt(1 + v * v); }
      const out = c.out || (c.out = new Float64Array(OUT)); for (let i = 0; i < OUT; i++) { let v = 0; for (let j = 0; j < HID; j++) v += h[j] * b[n++]; v = (v + b[n++]) * 0.001953125; out[i] = v / Math.sqrt(1 + v * v); } c.turn = out[0]; c.go = (out[1] + 1) / 2; c.mem = out[2];
    }
    shows(z) { const i = this.at(z.x, z.y), l = this.land[i]; return clamp(0.38 + 0.62 * tint(z.hue, l === 1 ? SAND : GREEN) - R.hide * this.plant[i], 0.2, 1); }
    tick() {
      const { list, d, land, plant, fert } = this; this.t++; if (this.cold > 0) this.cold--; if (this.lush > 0) this.lush--;
      const g = R.grow * 12 * this.warmth(); for (let i = this.t % 12; i < plant.length; i += 12) if (fert[i]) { const p = plant[i]; plant[i] = p + g * fert[i] * (0.06 + p) * (1 - p); }
      const grid = this.grid = this.grid || Array.from({ length: BX * BY }, () => []); if (this.t % 4 === 1 || !this.ready) { for (const a of grid) a.length = 0; for (const c of list) grid[Math.min(BX - 1, Math.floor(c.x / B)) + Math.min(BY - 1, Math.floor(c.y / B)) * BX].push(c); this.ready = true; }
      const end = list.length; let gone = 0;
      for (let k = 0; k < end; k++) {
        const c = list[k]; if (c.gone) continue; c.age++; const cell = this.at(c.x, c.y), wet = land[cell] === 2;
        if (c.wait > 0) { c.wait--; c.e -= R.base * c.size * 0.5; continue; }
        if ((this.t + c.id) % 4 === 0) this.think(c);
        const a = c.turn * 0.13, a2 = a * a, cs = 1 - a2 / 2, sn = a * (1 - a2 / 6), nx = c.dx * cs - c.dy * sn, ny = c.dx * sn + c.dy * cs, q = 1 / Math.sqrt(nx * nx + ny * ny); c.dx = nx * q; c.dy = ny * q;
        const v = c.go * c.spd * (wet ? 0.45 : 1); c.x += c.dx * v; c.y += c.dy * v; if (c.x < 0) c.x += W; else if (c.x >= W) c.x -= W; if (c.y < 0) c.y += H; else if (c.y >= H) c.y -= H;
        c.e -= R.base * (c.kind ? R.hungry : 1) * Math.sqrt(c.size * Math.sqrt(c.size)) + R.move * (c.kind ? R.sprint : 1) * c.size * v * v + R.eye * (0.3 + c.eye);
        if (!c.kind) { const p = plant[cell], bite = Math.min(p, R.bite * p * c.size * (1.2 - c.go)); plant[cell] = p - bite; c.e = Math.min(c.size, c.e + bite * R.food); }
        else { if (c.sees && c.sees[2] < 30) this.hunt(c); let near = 0; if ((this.t + c.id) % 8 === 0) { for (const z of grid[Math.min(BX - 1, Math.floor(c.x / B)) + Math.min(BY - 1, Math.floor(c.y / B)) * BX]) if (z.kind && z !== c && !z.gone) near++; c.e -= 8 * R.crowd * near; } }
        if (c.e <= 0) { this.kill(c, 'hunger'); gone++; } else if (c.age > c.till) { this.kill(c, 'old'); gone++; } else if (c.e > 0.88 * c.size && c.age > YEAR * 0.5 && list.length < MAX) this.child(c);
      }
      if (this.t % 4 === 0 || gone) { let j = 0; for (const c of list) if (!c.gone) list[j++] = c; list.length = j; }
      if (this.t % YEAR === 0) this.note();
    }
    hunt(c) {
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const z of this.grid[(Math.floor(c.x / B) + i + BX) % BX + ((Math.floor(c.y / B) + j + BY) % BY) * BX]) {
        if (z.kind || z.gone) continue; let ex = Math.abs(z.x - c.x), ey = Math.abs(z.y - c.y); if (ex > W / 2) ex = W - ex; if (ey > H / 2) ey = H - ey; const r = 6 * (c.size + z.size); if (ex * ex + ey * ey > r * r) continue;
        if (this.d.next() < R.grab * c.size / z.size) { c.e = Math.min(c.size, c.e + R.meat * (z.e * 0.6 + z.size * 0.45)); c.wait = R.rest; c.meals = (c.meals || 0) + 1; this.kill(z, 'eaten'); } return;      // a short fight: the bigger one has better chances
      }
    }
    kill(c, why) { if (c.gone) return; c.gone = why; this.dead[why === 'hunger' || why === 'old' || why === 'eaten' ? why : 'other']++; const i = this.at(c.x, c.y); if (this.fert[i]) this.plant[i] = Math.min(1, this.plant[i] + 0.15 * c.size); if (this.onDeath) this.onDeath(c, why); }
    /* once a year: count everybody, write it down, let strangers in if a kind has died out */
    note() {
      const s = { y: Math.round(this.t / YEAR), n: [0, 0], size: [0, 0], spd: [0, 0], eye: [0, 0], seen: [0, 0], gen: [0, 0], plant: 0, hue: [new Uint16Array(12), new Uint16Array(12)] }; let soil = 0;
      for (const c of this.list) { if (c.gone) continue; const k = c.kind; s.n[k]++; s.size[k] += c.size; s.spd[k] += c.spd; s.eye[k] += c.eye; s.seen[k] += tint(c.hue, this.land[this.at(c.x, c.y)] === 1 ? SAND : GREEN); s.gen[k] += c.gen; s.hue[k][Math.min(11, Math.floor(c.hue * 12))]++; } for (const k of [0, 1]) for (const f of ['size', 'spd', 'eye', 'seen', 'gen']) s[f][k] = s.n[k] ? s[f][k] / s.n[k] : 0;
      for (let i = 0; i < this.plant.length; i++) { s.plant += this.plant[i]; if (this.fert[i]) soil++; } s.plant /= soil || 1; this.now = s;
      for (const k of [0, 1]) if (s.n[k] >= 10 && s.y % 5 === 0) { const l = this.list.filter(c => c.kind === k && !c.gone); this.bank[k] = Array.from({ length: 6 }, (_, i) => { const c = l[Math.floor(i / 6 * l.length)]; return { kind: k, size: c.size, spd: c.spd, eye: c.eye, hue: c.hue, brain: c.brain, gen: c.gen, id: c.id }; }); }      // relatives in the next valley: they come back if a kind dies out here
      if (s.y % this.step === 0) this.hist.push(s); if (this.hist.length > 360) { this.hist = this.hist.filter((_, i) => i % 2 === 0); this.step *= 2; }
      if (s.n[0] < 4) { for (let i = 0; i < 25; i++) this.settler(0); this.tell('Hardly any plant eaters were left. Relatives wander in from far away.'); } else if (s.n[1] < 2 && s.n[0] > 60) { for (let i = 0; i < 8; i++) this.settler(1); this.tell('No hunters were left. A few relatives wander in from far away.'); }
    }
    tell(text) { this.news.push({ y: Math.floor(this.t / YEAR), text }); if (this.news.length > 40) this.news.shift(); }
    event(what, x, y) {
      const d = this.d; this.marks.push({ y: Math.floor(this.t / YEAR), what }); if (this.marks.length > 60) this.marks.shift(); let n = 0;
      if (what === 'meteor') { const r = 150; for (const c of this.list) { let ex = Math.abs(c.x - x), ey = Math.abs(c.y - y); if (ex > W / 2) ex = W - ex; if (ey > H / 2) ey = H - ey; if (ex * ex + ey * ey < r * r) { this.kill(c, 'meteor'); n++; } } for (let i = 0; i < this.plant.length; i++) { let ex = Math.abs((i % CX + 0.5) * CELL - x), ey = Math.abs((Math.floor(i / CX) + 0.5) * CELL - y); if (ex > W / 2) ex = W - ex; if (ey > H / 2) ey = H - ey; if (ex * ex + ey * ey < r * r) this.plant[i] = 0; } this.tell(`A meteor! ${n} creatures are gone.`); }
      if (what === 'winter') { this.cold = YEAR * 3; this.tell('Three years without a real summer. Food gets rare.'); }
      if (what === 'plants') { this.lush = YEAR * 3; this.tell('Three rich years. Plants grow twice as fast.'); }
      if (what === 'sick') { const h = this.now.hue[0], m = h.indexOf(Math.max(...h)); for (const c of this.list) { let e = Math.abs(c.hue * 12 - m - 0.5); if (e > 6) e = 12 - e; if (d.next() < (e < 1.2 ? 0.85 : 0.1)) { this.kill(c, 'sick'); n++; } } this.tell(`A sickness hits the most common color. ${n} die, the others get through.`); }
      if (what === 'hunters') { for (let i = 0; i < 8; i++) this.settler(1); this.tell('Eight new hunters arrive.'); } this.list = this.list.filter(c => !c.gone); return n;
    }
  }
  const api = { World, W, H, CX, CY, CELL, YEAR, IN, HID, OUT, BRAIN, R, GREEN, SAND, tint }; if (typeof module !== 'undefined') module.exports = api; else root.Life = api;
})(typeof self !== 'undefined' ? self : this);
