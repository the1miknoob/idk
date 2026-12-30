'use strict';
// The rules of Songfall, without a page: what counts as a hit, points, health, grades, and a map as text for links. Runs in Node too.
{
const SF = globalThis.SF = globalThis.SF || {};
const { min, max, abs, round, floor, sqrt } = Math, clamp = (x, a, b) => x < a ? a : x > b ? b : x;
SF.clamp = clamp;
SF.rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
SF.hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

/** Many samples, two ears → one ear and about 22,000 samples a second. That's enough to hear beats. */
SF.small = (ch, sr) => { const k = max(1, round(sr / 22050)), n = floor(ch[0].length / k), o = new Float32Array(n), g = 1 / k / ch.length; for (const c of ch) for (let i = 0, j = 0; i < n; i++) { let s = 0; for (let e = j + k; j < e; j++) s += c[j]; o[i] += s * g; } return { x: o, sr: sr / k }; };

// ✏️ EDIT: the four levels. win: how far off a tap may be for Perfect, Good and Okay (in seconds). hurt, heal: health lost by a miss, won back by a hit (of 100)
SF.LEVELS = [
  { name: 'Easy', win: [.07, .125, .18], hurt: 3, heal: 3 },
  { name: 'Normal', win: [.055, .105, .15], hurt: 5, heal: 2 },
  { name: 'Hard', win: [.045, .085, .13], hurt: 5.5, heal: 1.4 },
  { name: 'Wild', win: [.038, .075, .115], hurt: 6, heal: 1 },
];
SF.WORDS = ['Perfect', 'Good', 'Okay', 'Miss'];
const WORTH = [1, .7, .35, 0];
SF.GRADES = [['S', .95], ['A', .88], ['B', .78], ['C', .65], ['D', 0]];

/* One round. A map is { lanes, notes: [{ t, l, d?, to?, s? }] }: time in seconds, lane, and maybe a length (hold), the lane where a slide ends, a direction to swipe (-1, 1).
   The page tells what the fingers do (press, move, swipe, release) with the time in the song, and reads what happened from .out */
SF.Play = class {
  constructor(map, level = 0, { health = true } = {}) {
    this.L = SF.LEVELS[level]; this.health = health; this.map = map;
    this.notes = map.notes.map((n, i) => ({ ...n, i, st: 0, j: -1, e: null, end: n.t + (n.d || 0) }));   // st: 0 still coming, 1 being held, 2 over
    this.units = this.notes.reduce((a, n) => a + (n.d ? 2 : 1), 0); this.top = 0; for (let i = 1; i <= this.units; i++) this.top += min(i, 50);
    this.sum = this.chain = this.combo = this.best = this.seen = 0; this.count = [0, 0, 0, 0]; this.hp = 100; this.failed = false; this.first = 0; this.errs = []; this.out = []; this.held = new Map(); this.last = this.notes.reduce((a, n) => max(a, n.end), 0);
  }
  get score() { return this.units ? round(900000 * this.sum / this.units + 100000 * this.chain / this.top) : 0; }
  get acc() { return this.units ? this.sum / this.units : 0; }              // of the whole song
  get now() { return this.seen ? this.sum / this.seen : 1; }                // of what came so far
  get done() { return this.first >= this.notes.length; }
  unit(j) {
    this.seen++; this.sum += WORTH[j]; this.count[j]++;
    if (j < 3) { this.combo++; this.best = max(this.best, this.combo); this.chain += min(this.combo, 50); this.hp = min(100, this.hp + this.L.heal * (j === 2 ? .4 : 1)); }
    else { this.combo = 0; this.hp = max(0, this.hp - this.L.hurt); if (this.hp <= 0 && this.health) this.failed = true; }
  }
  hit(n, j, e, t, id) {
    n.j = j; n.e = e; this.errs.push([n.t, e, j]); this.unit(j);
    if (n.d) { n.st = 1; n.ids = new Set([id]); n.free = null; } else n.st = 2;
    this.out.push({ k: 'hit', n, j, e, t });
  }
  /** A key or finger goes down on a lane. finger: it can also move (then arrow blocks want a swipe). Gives back the block it hit, or null. */
  press(l, t, id, finger = false) {
    this.held.set(id, l); const w = this.L.win; let c = null, next = null;
    for (let i = this.first; i < this.notes.length; i++) {
      const n = this.notes[i]; if (n.t > t + w[2]) break;
      if (n.st || n.l !== l || n.wait || t - n.t > w[2]) continue;
      if (!c) c = n; else { next = n; break; }
    }
    if (c && next && t - c.t > w[1] && abs(t - next.t) < w[0]) c = next;   // (clearly meant the next one)
    for (const n of this.notes.slice(this.first, this.first + 24)) if (n.st === 1 && (n.to === l || n.l === l) && !n.ids.has(id) && (!c || abs(t - c.t) > w[1])) { n.ids.add(id); n.free = null; return n; }
    if (!c) return null;
    const e = t - c.t, j = abs(e) <= w[0] ? 0 : abs(e) <= w[1] ? 1 : 2;
    if (c.s && finger) { c.wait = { id, j, e, till: t + .26 }; this.out.push({ k: 'touch', n: c, t }); } else this.hit(c, j, e, t, id);
    return c;
  }
  move(id, l) { if (this.held.has(id)) this.held.set(id, l); }
  swipe(id, dir, t) { for (let i = this.first; i < this.notes.length && this.notes[i].t < t + 1; i++) { const n = this.notes[i]; if (n.wait && n.wait.id === id && !n.st && dir === n.s) { const { j, e } = n.wait; n.wait = null; this.hit(n, j, e, t, id); return n; } } return null; }
  release(id, t) {
    for (let i = this.first; i < this.notes.length && this.notes[i].t < t + 1; i++) { const n = this.notes[i]; if (n.st === 1 && n.ids.has(id)) { if (t >= n.end - .13) this.tail(n, this.where(n, id), t); else if (n.ids.size === 1) n.free = t; if (n.st === 1) n.ids.delete(id); } }
    this.held.delete(id);
  }
  where(n, id) { return n.to === undefined || this.held.get(id) === n.to; }   // a slide has to end in the right lane
  tail(n, ok, t) { n.st = 2; n.kept = ok; this.unit(ok ? 0 : 3); this.out.push({ k: ok ? 'kept' : 'drop', n, t }); }
  /** Time goes on: blocks that nobody hit are missed, holds come to their end. */
  tick(t) {
    const w = this.L.win[2];
    for (let i = this.first; i < this.notes.length; i++) {
      const n = this.notes[i]; if (n.t > t) break;
      if (n.wait && t > n.wait.till) { const { e, id } = n.wait; n.wait = null; n.tapped = true; this.hit(n, 2, e, t, id); }   // tapped, but no swipe: still an Okay
      else if (!n.st && !n.wait && t > n.t + w) { n.st = 2; n.j = 3; this.unit(3); if (n.d) this.unit(3); this.out.push({ k: 'miss', n, t }); }
      else if (n.st === 1) {
        if (n.ids.size && n.to !== undefined && t >= n.end - .16 && [...n.ids].some(id => this.where(n, id))) n.there = true;
        if (t >= n.end + (n.to !== undefined && !n.there ? .13 : 0)) this.tail(n, n.to === undefined ? n.ids.size > 0 || t - n.free < .2 : !!n.there, t);
        else if (!n.ids.size && t - n.free > .2) this.tail(n, false, t);   // let go too early (a slip of 0.2 seconds is fine)
      }
    }
    while (this.first < this.notes.length && this.notes[this.first].st === 2) this.first++;
  }
  result() {
    const e = this.errs.map(x => x[1]), m = e.length ? e.reduce((a, b) => a + b, 0) / e.length : 0, a = this.acc;
    return { score: this.score, acc: a, grade: SF.GRADES.find(g => a >= g[1])[0], stars: this.failed ? 0 : a >= .93 ? 3 : a >= .8 ? 2 : 1, count: this.count.slice(), best: this.best, units: this.units, full: !this.count[3] && this.seen === this.units, mean: m, spread: e.length ? sqrt(e.reduce((s, x) => s + (x - m) ** 2, 0) / e.length) : 0, errs: this.errs, failed: this.failed };
  }
};

/** A player made of numbers: sd = how shaky (seconds), bias = always late by, miss = how often it does nothing. Gives a list of what its fingers do. */
SF.robot = (map, { sd = 0, bias = 0, miss = 0, rnd = Math.random, tired = 0, finger = true } = {}) => {
  const g = () => sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.283185 * rnd()), a = []; let id = 0; const last = {};
  for (const n of map.notes) {
    const fast = last[n.l >> 1] !== undefined ? n.t - last[n.l >> 1] : 9; last[n.l >> 1] = n.t;
    if (rnd() < miss + tired * clamp((.4 - fast) / .4, 0, 1)) continue;   // tired: fast blocks for the same hand are harder to catch
    const t = n.t + bias + g() * sd * (1 + tired * clamp((.35 - fast) * 3, 0, 1)), k = ++id; a.push({ t, k: 'press', l: n.l, id: k, finger });
    if (n.s) a.push({ t: t + .06, k: 'swipe', dir: n.s, id: k });
    if (n.d) { if (n.to !== undefined) a.push({ t: n.t + n.d - .05 + g() * sd * .5, k: 'move', l: n.to, id: k }); a.push({ t: max(t + .05, n.t + n.d + .03 + g() * sd), k: 'release', id: k }); } else a.push({ t: t + .09, k: 'release', id: k });
  }
  return a.sort((p, q) => p.t - q.t);
};
SF.act = (play, a) => a.k === 'press' ? play.press(a.l, a.t, a.id, a.finger) : a.k === 'release' ? play.release(a.id, a.t) : a.k === 'move' ? play.move(a.id, a.l) : play.swipe(a.id, a.dir, a.t);
SF.simulate = (map, level, how, o) => { const p = new SF.Play(map, level, o); for (const a of SF.robot(map, how)) { p.tick(a.t); if (p.failed) break; SF.act(p, a); } if (!p.failed) p.tick(p.last + 1); return p; };

/** The time in the song, smooth. The audio clock is right but moves in small jumps; the computer's clock is smooth but knows nothing about the sound. */
SF.Clock = class {
  constructor() { this.off = null; this.s = []; }
  feed(now, audio) {   // both in seconds
    const d = audio - now, s = this.s; s.push([now, d]); while (s.length > 1 && now - s[0][0] > 1) s.shift();
    let m = -1e9; for (const x of s) if (x[1] > m) m = x[1];                 // (the audio clock only ever reports too little, so the biggest is the true one)
    if (this.off === null || abs(m - this.off) > .06) { this.off = d; if (abs(m - d) > .06) this.s = [[now, d]]; } else this.off += (m - this.off) * .12;
  }
  at(now) { return now + (this.off || 0); }
};

// ---- A map as short text (for links) ----
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
SF.mapText = map => {
  const b = [map.lanes === 2 ? 2 : 4], num = x => { x = max(0, round(x)); while (x > 127) { b.push(x & 127 | 128); x >>= 7; } b.push(x); }; let at = 0, out = '';
  for (const n of map.notes) { const t = round(n.t * 1000), kind = n.s ? 3 : n.to !== undefined ? 2 : n.d ? 1 : 0; num(t - at); at = t; b.push(n.l | kind << 2 | (n.to || 0) << 4 | (n.s > 0 ? 64 : 0)); if (n.d) num(n.d * 1000); }
  for (let i = 0; i < b.length; i += 3) { const v = b[i] << 16 | (b[i + 1] || 0) << 8 | (b[i + 2] || 0), k = min(3, b.length - i); for (let j = 0; j <= k; j++) out += ABC[v >> 18 - 6 * j & 63]; }
  return out;
};
/** Reads it back. Anything strange gives null: links come from strangers. */
SF.mapFrom = text => {
  if (typeof text !== 'string' || text.length > 40000 || /[^\w-]/.test(text)) return null;
  const b = []; let v = 0, k = 0; for (const c of text) { v = v << 6 | ABC.indexOf(c); k += 6; if (k >= 8) { k -= 8; b.push(v >> k & 255); v &= (1 << k) - 1; } }
  let i = 0, at = 0; const lanes = b[i++], notes = [], num = () => { let x = 0, s = 0, c; do { if (i >= b.length || s > 21) return NaN; c = b[i++]; x |= (c & 127) << s; s += 7; } while (c & 128); return x; };
  if (lanes !== 2 && lanes !== 4) return null;
  while (i < b.length) {
    const dt = num(); if (Number.isNaN(dt) || i >= b.length) return null;
    const c = b[i++], kind = c >> 2 & 3, n = { t: (at += dt) / 1000, l: c & 3 }; if (n.l >= lanes || c > 127) return null;
    if (kind === 1 || kind === 2) { const d = num(); if (!(d >= 50 && d < 30000)) return null; n.d = d / 1000; }
    if (kind === 2) { n.to = c >> 4 & 3; if (n.to >= lanes || n.to === n.l) return null; } if (kind === 3) n.s = c & 64 ? 1 : -1;
    notes.push(n); if (notes.length > 5000 || n.t > 1200) return null;
  }
  return notes.length ? { lanes, notes } : null;
};
}
if (typeof module !== 'undefined') module.exports = globalThis.SF;
