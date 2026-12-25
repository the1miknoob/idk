'use strict';
// The land: a small set of tools (hill, ramp, river, ore field …), the maps made with them, maps made by a program, and maps as text for links.
{
const OF = globalThis.OF = globalThis.OF || {};
const PLAIN = 0, WATER = 1, ROCK = 2, TREE = 3, RAMP = 4;
const DIR = { e: [1, 0], s: [0, 1], w: [-1, 0], n: [0, -1] };
OF.THEMES = ['meadow', 'desert', 'snow', 'red', 'night'];
const hash = (x, y, s) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2147483647 / 3 | 0); h = Math.imul(h ^ h >>> 13, 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
OF.hash = hash;

class Land {
  // sym: how the other half is made: 'rot' = turned around, 'x' = mirrored, 'four' = turned four times, 'none'
  constructor(w, h, theme = 'meadow', sym = 'none', seed = 1) {
    Object.assign(this, { w, h, theme, sym, seed, rs: seed * 7919 | 0, starts: [], pumps: [], towers: [] }); const N = w * h;
    this.g = new Uint8Array(N); this.lv = new Uint8Array(N); this.ore = new Uint16Array(N); this.gem = new Uint8Array(N); this.keep = new Uint8Array(N);
  }
  rnd() { let t = this.rs = (this.rs + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  noise(x, y) { const a = Math.floor(x), b = Math.floor(y); let u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const s = this.seed, p = hash(a, b, s), q = hash(a + 1, b, s), r = hash(a, b + 1, s), t = hash(a + 1, b + 1, s); return (p + (q - p) * u) * (1 - v) + (r + (t - r) * u) * v; }
  twins(x, y) { const X = this.w - 1 - x, Y = this.h - 1 - y; return this.sym === 'rot' ? [[x, y], [X, Y]] : this.sym === 'x' ? [[x, y], [X, y]] : this.sym === 'four' ? [[x, y], [Y, x], [X, Y], [y, X]] : [[x, y]]; }
  put(x, y, fn) { for (const [a, b] of this.twins(x, y)) if (a >= 0 && b >= 0 && a < this.w && b < this.h) fn(b * this.w + a); }
  blob(x, y, rx, ry, fn, rough = .6) {
    for (let b = Math.floor(y - ry * 1.4); b <= y + ry * 1.4; b++) for (let a = Math.floor(x - rx * 1.4); a <= x + rx * 1.4; a++) {
      const u = (a - x) / rx, v = (b - y) / ry; if (u * u + v * v < 1 + (this.noise(a * .37 + 50, b * .37 + 50) - .5) * rough * 2) this.put(a, b, fn);
    } return this;
  }
  hill(x, y, rx, ry, l = 1, rough) { return this.blob(x, y, rx, ry, n => { if (!this.keep[n]) { this.lv[n] = Math.max(l, this.lv[n]); this.g[n] = PLAIN; } }, rough); }
  low(x, y, rx, ry, l = 0) { return this.blob(x, y, rx, ry, n => { this.lv[n] = l; this.g[n] = PLAIN; }, .3); }
  water(x, y, rx, ry, rough) { return this.blob(x, y, rx, ry, n => { if (!this.keep[n]) { this.g[n] = WATER; this.lv[n] = 0; } }, rough); }
  rocks(x, y, rx, ry) { return this.blob(x, y, rx, ry, n => { if (!this.keep[n] && this.g[n] === PLAIN) this.g[n] = ROCK; }, .8); }
  trees(x, y, rx, ry) { return this.blob(x, y, rx, ry, n => { if (!this.keep[n] && this.g[n] === PLAIN) this.g[n] = TREE; }, .9); }
  river(pts, width) { for (let k = 0; k + 1 < pts.length; k++) { const [a, b] = pts[k], [c, d] = pts[k + 1], n = Math.ceil(Math.max(Math.abs(c - a), Math.abs(d - b))); for (let i = 0; i <= n; i++) this.water(a + (c - a) * i / n, b + (d - b) * i / n, width, width, .35); } return this; }
  ford(x, y, rx, ry = rx) { return this.blob(x, y, rx, ry, n => { this.g[n] = PLAIN; this.lv[n] = 0; this.keep[n] = 1; }, .1); }
  // A ramp: start on the hill, name the way down. It finds the edge by itself and tidies up around it.
  ramp(x, y, dir, wide = 3) {
    const [dx, dy] = DIR[dir], w = this.w, L = this.lv[y * w + x] - 1; if (L < 0) return this; let e = 0; while (e < 30) { const a = x + dx * e, b = y + dy * e; if (a < 1 || b < 1 || a >= w - 1 || b >= this.h - 1) return this; if (this.lv[b * w + a] <= L) break; e++; }
    for (let k = -(wide >> 1); k <= wide >> 1; k++) for (let i = 0; i <= e + 3; i++) { const a = x + dx * i - dy * k, b = y + dy * i + dx * k, ramp = i === e; if (i < e - 2) continue; this.put(a, b, n => { this.g[n] = ramp ? RAMP : PLAIN; this.lv[n] = i < e ? L + 1 : L; this.keep[n] = 1; }); }
    return this;
  }
  field(x, y, r, gem = 0, amt = gem ? 1100 : 700) { return this.blob(x, y, r, r, n => { if (this.g[n] === PLAIN) { this.ore[n] = amt; this.gem[n] = gem; } }, .5); }
  start(x, y, r = 6.5) { const L = this.lv[y * this.w + x]; this.blob(x, y, r, r, n => { this.g[n] = PLAIN; this.lv[n] = L; this.keep[n] = 1; }, .1); for (const [a, b] of this.twins(x, y)) this.starts.push([a, b]); return this; }
  pump(x, y) { this.blob(x + .5, y + .5, 2.4, 2.4, n => { if (this.g[n] !== RAMP) { this.g[n] = PLAIN; this.keep[n] = 1; } }, .1); for (const [a, b] of this.twins(x + .5, y + .5)) this.pumps.push([a - .5, b - .5]); return this; }
  tower(x, y) { this.put(x, y, n => { this.g[n] = PLAIN; this.keep[n] = 1; }); const l = this.twins(x, y); for (const [a, b] of l) if (!this.towers.some(t => t[0] === a && t[1] === b)) this.towers.push([a, b]); return this; }
  wild(trees = .1, rocks = .03) {   // sprinkle trees and rocks where nobody needs the space
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const n = y * this.w + x; if (this.keep[n] || this.g[n] !== PLAIN || this.ore[n] || this.twins(x, y).some(([a, b]) => b * this.w + a < n)) continue; const f = this.noise(x * .22 + 9, y * .22 + 3), r = hash(x, y, this.seed + 5); const v = f > .62 && r < trees * 5 * (f - .5) * 4 ? TREE : r > 1 - rocks ? ROCK : 0; if (v) this.put(x, y, k => { if (!this.keep[k] && this.g[k] === PLAIN && !this.ore[k]) this.g[k] = v; }); }
    return this;
  }
  done() {
    const { w, h } = this;   // smooth the hills: no single tiles sticking out
    for (let pass = 0; pass < 3; pass++) { const old = this.lv.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = y * w + x; if (this.keep[n] || this.g[n] === RAMP) continue; let up = 0, dn = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, l = X < 0 || Y < 0 || X >= w || Y >= h ? old[n] : old[Y * w + X]; if (l > old[n]) up++; if (l < old[n]) dn++; } if (up >= 3) this.lv[n]++; else if (dn >= 3) this.lv[n]--; } }
    for (let n = 0; n < w * h; n++) { if (this.g[n] === WATER) this.lv[n] = 0; if (this.g[n] !== PLAIN) this.ore[n] = this.gem[n] = 0; }
    for (const [x, y] of this.pumps) for (let b = -1; b < 3; b++) for (let a = -1; a < 3; a++) { const n = (y + b) * w + x + a; if (n >= 0 && n < w * h) { this.ore[n] = 0; if (this.g[n] !== RAMP) { this.g[n] = PLAIN; this.lv[n] = this.lv[y * w + x]; } } }
    for (const [x, y] of this.towers) this.ore[y * w + x] = 0;
    return this;
  }
}
OF.Land = Land;

// ✏️ EDIT: the maps. Everything is made for one player and copied for the others (sym). x goes right, y goes down.
OF.MAPS = [
  { id: 'gates', name: 'Green gates', players: 2, make: () => new Land(56, 56, 'meadow', 'rot', 3).hill(22, 33, 9, 4).start(10, 45).ramp(19, 33, 's').ramp(25, 33, 'n').field(19, 47, 3).field(6, 30, 2.8).field(27.5, 27.5, 2.2, 1).water(38, 49, 4, 3).pump(33, 41).tower(16, 24).wild() },
  { id: 'river', name: 'River run', players: 2, make: () => new Land(68, 48, 'meadow', 'rot', 8).river([[36, -3], [32, 10], [35, 22], [33.5, 23.5]], 2.4).start(9, 36).ford(33, 9, 4.5, 3).ford(33.5, 23.5, 5, 2.6).hill(20, 13, 6, 4).ramp(19, 13, 's').ramp(23, 13, 'e').field(9, 26, 2.8).field(20, 40, 2.8).field(20, 13, 2, 1).field(28, 33, 2.4).pump(8, 10).wild() },
  { id: 'hills', name: 'Twin hills', players: 2, make: () => new Land(60, 60, 'desert', 'rot', 21).hill(11, 47, 14, 12, 1, .3).start(10, 47).ramp(18, 44, 'e', 5).ramp(9, 40, 'n').field(16, 53, 2.8).field(6, 27, 2.8).hill(29.5, 29.5, 5.5, 5.5).ramp(29, 30, 'e').ramp(30, 29, 'w').field(29.5, 29.5, 2.2, 1).field(38, 50, 2.6).pump(24, 37).tower(30, 44).wild(.05, .04) },
  { id: 'crater', name: 'Red crater', players: 2, make: () => new Land(64, 64, 'red', 'rot', 5).hill(31.5, 31.5, 15, 15, 1, .3).low(31.5, 31.5, 9, 9).low(18, 34, 6, 3).start(10, 53).ramp(28, 19, 'n').ramp(41, 24, 'e').field(19, 55, 3).field(7, 39, 2.8).field(31.5, 31.5, 3.6, 1).field(40, 56, 2.6).pump(29, 51).tower(24, 21).rocks(12, 25, 4, 2).wild(.04, .05) },
  { id: 'pass', name: 'Snow pass', players: 2, make: () => new Land(76, 44, 'snow', 'x', 12).hill(26, 6, 7, 9).hill(26, 38, 7, 8).ramp(25, 9, 'w').ramp(24, 36, 'w').ramp(29, 9, 'e').ramp(29, 36, 'e').start(9, 22).field(9, 12, 2.8).field(12, 34, 2.6).field(26, 6, 2.2, 1).field(37.5, 22, 3).water(37.5, 40, 5, 4).pump(26, 37).wild(.14, .03) },
  { id: 'lakes', name: 'Wet feet', players: 2, make: () => new Land(64, 64, 'meadow', 'rot', 31).water(14, 30, 8, 4).water(30, 48, 5, 7).water(31.5, 31.5, 9, 7).start(10, 52).ford(31.5, 31.5, 2.6).ford(15, 30, 2, 5).field(19, 55, 2.8).field(8, 39, 2.6).field(31.5, 31.5, 2, 1).field(8, 18, 2.8).field(45, 56, 2.6).pump(24, 40).wild(.12, .02) },
  { id: 'road', name: 'The long road', players: 2, make: () => new Land(44, 88, 'desert', 'rot', 14).hill(5, 58, 8, 7).ramp(8, 58, 'e').ramp(5, 60, 's').hill(36, 50, 7, 5).ramp(34, 51, 's').start(21, 77).field(30, 79, 2.8).field(11, 72, 2.6).field(6, 57, 2.2, 1).field(36, 62, 2.6).field(21.5, 43.5, 2.8).water(24, 60, 4, 3).pump(36, 49).tower(14, 48).wild(.05, .05) },
  { id: 'night', name: 'Night market', players: 2, make: () => new Land(60, 60, 'night', 'x', 17).hill(29.5, 14, 9, 6).ramp(28, 16, 's', 5).ramp(24, 13, 'w').start(9, 46).hill(29.5, 50, 6, 5).ramp(26, 50, 'w').field(9, 35, 2.8).field(19, 52, 2.6).field(9, 14, 2.8).field(29.5, 13, 2.4, 1).field(29.5, 31, 2.6).water(17, 24, 4, 3).pump(29, 49).wild(.1, .03) },
  { id: 'corners', name: 'Four corners', players: 4, make: () => new Land(80, 80, 'meadow', 'four', 9).hill(26, 27, 6, 6).ramp(25, 28, 's').ramp(27, 26, 'e').start(11, 68).field(20, 71, 2.8).field(8, 57, 2.6).field(27, 27, 2, 1).field(39.5, 66, 2.8).water(39.5, 39.5, 7, 7).pump(26, 55).tower(13, 40).wild(.1, .02) },
  { id: 'ring', name: 'Gem ring', players: 4, make: () => new Land(84, 84, 'night', 'four', 27).hill(41.5, 41.5, 18, 18, 1, .25).hill(41.5, 41.5, 7, 7, 2, .2).ramp(41, 57, 's', 5).ramp(41, 46, 's').start(11, 72).field(20, 75, 2.8).field(8, 61, 2.6).field(41.5, 53, 2.2, 1).field(30, 68, 2.4).pump(24, 57).tower(41, 41).wild(.08, .03) },
  { id: 'dig', name: 'The big dig', players: 4, make: () => new Land(78, 78, 'desert', 'four', 44).start(12, 65).hill(38.5, 60, 7, 4).ramp(38, 59, 'n').ramp(38, 61, 's').field(21, 68, 2.6).field(38.5, 38.5, 8, 0, 900).field(38.5, 38.5, 2.6, 1).field(38.5, 60, 2, 1).water(24, 50, 4, 3).pump(20, 38).wild(.04, .05) },
];

// A map made by a program: the same number always gives the same land
OF.makeMap = (seed, players = 2, size = 0, theme = null) => {
  for (let round = 0; round < 40; round++) {
    const s = (seed + round * 7777) >>> 0, r = new Land(4, 4, '', 'none', s % 99991 + 1), R = (a, b) => a + r.rnd() * (b - a), one = (...l) => l[Math.floor(r.rnd() * l.length)];
    const four = players > 2, W = size || (four ? 78 : one(54, 58, 62)), H = four ? W : size || one(W, W, W - 10, W + 12), sym = four ? 'four' : W === H ? one('rot', 'rot', 'x') : 'rot', kind = one('hills', 'hills', 'lakes', 'canyon', 'open'), th = theme || one(...OF.THEMES);
    const m = new Land(W, H, th, sym, s % 9973 + 2), sx = Math.round(R(9, 12)), sy = Math.round(H - R(10, 13)), cx = (W - 1) / 2, cy = (H - 1) / 2, far = (x, y, d) => m.starts.every(([a, b]) => (a - x) * (a - x) + (b - y) * (b - y) > d * d), ramps = [];
    m.starts = m.twins(sx, sy);
    const spot = d => { for (let k = 0; k < 60; k++) { const x = R(5, W - 6), y = R(four ? H / 2 : sym === 'x' ? 5 : H * .35, H - 6); if (far(x, y, d) && (sym !== 'x' || x < cx - 3)) return [Math.round(x), Math.round(y)]; } return [Math.round(cx), Math.round(cy)]; };
    if (kind === 'hills' || kind === 'canyon') for (let k = 0; k < (kind === 'canyon' ? 4 : 3); k++) { const [x, y] = spot(13), rx = R(4, 7), ry = R(4, 7); m.hill(x, y, rx, ry); const a = one('n', 'e', 's', 'w'), b = { n: one('s', 'e'), s: one('n', 'w'), e: one('w', 'n'), w: one('e', 's') }[a]; ramps.push([x, y, a], [x, y, b]); }
    if (kind === 'lakes') for (let k = 0; k < 4; k++) { const [x, y] = spot(12); m.water(x, y, R(3, 6), R(3, 6)); }
    if (kind === 'canyon' && sym === 'rot') m.river([[cx - W * .5, cy + R(-6, 6)], [cx - W * .2, cy + R(-5, 5)], [cx, cy]], 1.8).ford(Math.round(W * .2), Math.round(cy), 4, 6).ford(cx, cy, 3.4);
    m.starts = []; m.start(sx, sy); for (const [x, y, d] of ramps) m.ramp(x, y, d, one(3, 3, 5));
    const up = r.rnd() < .5; m.field(sx + (up ? 0 : 9), sy - (up ? 9 : -1), 2.8); const [ax, ay] = spot(15); m.field(ax, ay, 2.8); m.field(cx, cy, 2.4, 1); const [bx, by] = spot(17); m.field(bx, by, 2.5, r.rnd() < .3 ? 1 : 0);
    const [px, py] = spot(14); m.pump(px, py); if (r.rnd() < .5) { const [tx, ty] = spot(14); m.tower(tx, ty); } m.wild(R(.03, .14), R(.01, .05)).done();
    // is it a fair map where everybody can reach everybody?
    const sim = new OF.Sim({ land: m, players: [] }), c = sim.comps(0), id = c[sy * W + sx]; let ore = 0; for (let n = 0; n < W * H; n++) if (m.ore[n] && c[n] === id) ore++;
    if (id && m.starts.every(([x, y]) => c[y * W + x] === id) && ore >= 60 * m.starts.length / 2 && m.pumps.every(([x, y]) => c[(y - 1) * W + x] === id)) return m;
  }
  return OF.MAPS[0].make().done();
};

// Maps as text (for the editor, links and saves): size|theme|starts|pumps|towers|tiles, where equal tiles in a row are written once with their number
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
OF.mapText = m => {
  let out = '', last = '', n = 0; const flush = () => { if (n) out += last + (n > 1 ? n : ''); }; const pts = l => l.map(p => p.map(Math.round).join('.')).join('_');
  for (let i = 0; i < m.w * m.h; i++) { const c = ABC[m.g[i] + m.lv[i] * 5 + (m.ore[i] ? m.gem[i] ? 2 : 1 : 0) * 15]; if (c === last) n++; else { flush(); last = c; n = 1; } } flush();
  return [m.w + 'x' + m.h, OF.THEMES.indexOf(m.theme), pts(m.starts), pts(m.pumps), pts(m.towers), out].join('~');
};
OF.textMap = s => {   // checks everything: this may come from a link
  try {
    const [size, th, st, pu, to, tiles] = String(s).split('~'), [w, h] = size.split('x').map(Number); if (!(w >= 32 && w <= 96 && h >= 32 && h <= 96) || !Number.isInteger(w) || !Number.isInteger(h)) return null;
    const m = new Land(w, h, OF.THEMES[+th] || 'meadow'), pts = (t, max, pad) => (t ? t.split('_') : []).slice(0, max).map(p => p.split('.').map(Number)).filter(([x, y]) => Number.isInteger(x) && Number.isInteger(y) && x >= pad && y >= pad && x < w - pad && y < h - pad);
    let i = 0; for (const [, c, n] of tiles.matchAll(/([A-Za-z])(\d*)/g)) { const v = ABC.indexOf(c), k = Math.min(+n || 1, w * h - i), g = v % 5, l = Math.floor(v / 5) % 3, o = Math.floor(v / 15); for (let j = 0; j < k; j++, i++) { m.g[i] = g; m.lv[i] = g === WATER ? 0 : l; if (o && g === PLAIN) { m.ore[i] = o === 2 ? 1100 : 700; m.gem[i] = o === 2 ? 1 : 0; } } }
    if (i !== w * h) return null; m.starts = pts(st, 4, 3); m.pumps = pts(pu, 12, 2); m.towers = pts(to, 12, 1); return m.starts.length >= 2 ? m : null;
  } catch (e) { return null; }
};
// Every way to name a map: { id }, { seed, players, size, theme } or { text }
OF.getMap = ref => { const m = ref.id ? OF.MAPS.find(m => m.id === ref.id) : null; return m ? m.make().done() : ref.mission && OF.MISSIONS ? OF.MISSIONS.find(x => x.id === ref.mission).land().done() : ref.text ? OF.textMap(ref.text) || OF.MAPS[0].make().done() : OF.makeMap(ref.seed || 1, ref.players, ref.size, ref.theme); };
if (typeof module !== 'undefined') module.exports = OF;
}
