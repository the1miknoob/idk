'use strict';
/* Chunkworks, part 4: a pen that draws with blocks, trees, whole landscapes, and the island you start on. No page in here, so it runs in Node too */
{
const Y = globalThis.Y, { K, World } = Y;
/* short names for shapes: hb = half (bottom), ht = half (top), xp = slope that goes up towards +x, zm = towards -z …, cpp = corner that is highest at +x +z, p… = poles, l… = thin plates, s… = small blocks, o… = round */
const F = Y.F = { hb: 1, ht: 2, hxp: 3, hxm: 4, hzp: 5, hzm: 6, xp: 8, zp: 9, xm: 10, zm: 11, uxp: 12, uzp: 13, uxm: 14, uzm: 15, cpp: 16, cmp: 17, cmm: 18, cpm: 19, py: 40, px: 41, pz: 42, lb: 44, lt: 45, lxm: 46, lxp: 47, lzm: 48, lzp: 49, oy: 52, ox: 53, oz: 54, tip: 56, tipd: 57, sb: 58, st: 59, sxm: 60, sxp: 61, szm: 62, szp: 63, ax: 64, az: 65 };
F.uzp = Y.FLIPY[9]; F.uxp = Y.FLIPY[8]; F.uxm = Y.FLIPY[10]; F.uzm = Y.FLIPY[11]; F.stx = 32; F.stz = 33; F.stxm = 34; F.stzm = 35;

class Pen {
  constructor(w, x = 0, y = 0, z = 0) { this.w = w; this.o = [x, y, z]; this.mirror = null; }
  /* one block. m = material (0 takes it away), s = shape */
  put(x, y, z, m, s = 0) { const a = this.mirror, v = m ? m | s << 8 : 0; this.w.set(x + this.o[0], y + this.o[1], z + this.o[2], v); if (a !== null && a - x !== x) this.w.set(a - x + this.o[0], y + this.o[1], z + this.o[2], m ? m | Y.FLIPX[s] << 8 : 0); return this; }
  get(x, y, z) { return this.w.get(x + this.o[0], y + this.o[1], z + this.o[2]); }
  box(x, y, z, w, h, d, m, s = 0) { for (let b = 0; b < h; b++) for (let c = 0; c < d; c++) for (let a = 0; a < w; a++) this.put(x + a, y + b, z + c, m, s); return this; }
  walls(x, y, z, w, h, d, m) { this.box(x, y, z, w, h, 1, m); this.box(x, y, z + d - 1, w, h, 1, m); this.box(x, y, z, 1, h, d, m); return this.box(x + w - 1, y, z, 1, h, d, m); }
  /* a ball or an egg: middle, three radiuses. f(x, y, z) can pick the material */
  egg(cx, cy, cz, rx, ry, rz, m, only) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let z = Math.floor(cz - rz); z <= cz + rz; z++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2 <= 1) { if (only && !only(x, y, z)) continue; this.put(x, y, z, typeof m === 'function' ? m(x, y, z) : m); } return this; }
  disc(cx, y, cz, r, m, h = 1, s = 0) { for (let b = 0; b < h; b++) for (let z = Math.floor(cz - r); z <= cz + r; z++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x - cx) ** 2 + (z - cz) ** 2 <= r * r) this.put(x, y + b, z, m, s); return this; }
  line(a, b, m, s = 0) { const n = Math.max(1, ...[0, 1, 2].map(i => Math.abs(b[i] - a[i]))); for (let k = 0; k <= n; k++) this.put(...[0, 1, 2].map(i => Math.round(a[i] + (b[i] - a[i]) * k / n)), m, s); return this; }
  /* a roof of slopes over w x d blocks: pointed on all sides, or on two (two = 'x': the slopes look to -x and +x). fill = the material inside */
  roof(x, y, z, w, d, m, two, fill) { for (const [a, b, c, v] of Y.roofCells(x, y, z, w, d, two, !fill)) this.put(a, b, c, v === 0 ? fill : m, v); return this; }
  both(a, f) { this.mirror = a; f(); this.mirror = null; return this; }   // everything f does also happens on the other side (x becomes a - x)
}
Y.Pen = Pen;
/* the cells of a roof: [x, y, z, shape] */
Y.roofCells = (x, y, z, w, d, two, hollow) => {
  const out = [], put = (a, b, c, s) => out.push([a, b, c, s]);
  for (let k = 0; ; k++) {
    const x0 = x + (two === 'z' ? 0 : k), x1 = x + w - 1 - (two === 'z' ? 0 : k), z0 = z + (two === 'x' ? 0 : k), z1 = z + d - 1 - (two === 'x' ? 0 : k), Yy = y + k; if (x0 > x1 || z0 > z1) break;
    for (let c = z0; c <= z1; c++) for (let a = x0; a <= x1; a++) {
      const l = two !== 'z' && a === x0, r = two !== 'z' && a === x1, b = two !== 'x' && c === z0, f = two !== 'x' && c === z1;
      if (l && r || b && f) put(a, Yy, c, l && r && b && f ? F.tip : F.hb); else if (l && b) put(a, Yy, c, F.cpp); else if (r && b) put(a, Yy, c, F.cmp); else if (r && f) put(a, Yy, c, F.cmm); else if (l && f) put(a, Yy, c, F.cpm); else if (l) put(a, Yy, c, F.xp); else if (r) put(a, Yy, c, F.xm); else if (b) put(a, Yy, c, F.zp); else if (f) put(a, Yy, c, F.zm);
      else if (!hollow) put(a, Yy, c, 0);
    }
  } return out;
};

/* random numbers that are always the same for the same seed, and soft hills made from them */
const random = Y.random = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hills = seed => { const h = (x, z) => { let n = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(seed, 1274126177) | 0; n = Math.imul(n ^ n >>> 13, 1103515245); return ((n ^ n >>> 16) >>> 0) / 4294967296; }, one = (x, z) => { const a = Math.floor(x), b = Math.floor(z), f = x - a, g = z - b, u = f * f * f * (f * (f * 6 - 15) + 10), v = g * g * g * (g * (g * 6 - 15) + 10); return (h(a, b) * (1 - u) + h(a + 1, b) * u) * (1 - v) + (h(a, b + 1) * (1 - u) + h(a + 1, b + 1) * u) * v; }; return (x, z, n = 4) => { let s = 0, a = 1, t = 0; for (let i = 0; i < n; i++) { s += a * one(x + i * 17.3, z + i * 9.1); t += a; a *= .5; x *= 2.03; z *= 2.03; } return s / t; }; };
Y.hills = hills;

/* Trees: round, tall, pine, palm, cactus, small. (x, y, z) is the block above the ground */
const TREES = {
  round(p, x, y, z, r, leaf = K.leaves, trunk = K.trunk, big = 1) { const h = 3 + (r() * 2.4 | 0) + big, R = 2 + r() * .7 + big * .45; p.box(x, y, z, 1, h + 1, 1, trunk); p.egg(x, y + h + R * .55, z, R + .3, R * .92, R + .3, leaf, (a, b, c) => !(Math.abs(a - x) + Math.abs(c - z) > R * 1.32 && r() < .55) && !(a === x && c === z && b < y + h + 1)); },
  tall(p, x, y, z, r, leaf = K.lime) { const h = 6 + (r() * 3 | 0); p.box(x, y, z, 1, h, 1, K.birch); p.egg(x, y + h, z, 1.7, 3.4, 1.7, leaf, (a, b, c) => !(a === x && c === z && b < y + h)); },
  pine(p, x, y, z, r, snow) { const h = 7 + (r() * 5 | 0); p.box(x, y, z, 1, h - 1, 1, K.trunk); for (let k = 2, i = 0; k <= h; k++, i++) { const t = (h - k) / h * 3.3, R = t + (i % 2 ? -.35 : .55); for (let c = -4; c <= 4; c++) for (let a = -4; a <= 4; a++) { const d = Math.hypot(a, c); if (d <= R && (d > .2 || k > h - 2)) { p.put(x + a, y + k, z + c, K.pine); if (snow && !p.get(x + a, y + k + 1, z + c)) p.put(x + a, y + k + 1, z + c, K.snow, F.lb); } } } p.put(x, y + h, z, K.pine, 56); if (snow) for (let k = 2; k < h; k++) for (let c = -4; c <= 4; c++) for (let a = -4; a <= 4; a++) { const v = p.get(x + a, y + k + 1, z + c); if (v === (K.snow | F.lb << 8) && (p.get(x + a, y + k, z + c) & 255) !== K.pine) p.put(x + a, y + k + 1, z + c, 0); } },
  palm(p, x, y, z, r) { const h = 5 + (r() * 3 | 0), l = r() < .5 ? 1 : -1; let X = x; for (let k = 0; k < h; k++) { if (k === 3 || k === 6) X += l; p.put(X, y + k, z, K.trunk, F.oy); } const t = y + h; p.put(X, t, z, K.leaves); for (const [a, c, up, dn] of [[1, 0, F.xm, F.xm], [-1, 0, F.xp, F.xp], [0, 1, F.zm, F.zm], [0, -1, F.zp, F.zp]]) { p.put(X + a, t, z + c, K.leaves); p.put(X + a * 2, t, z + c * 2, K.leaves, up); p.put(X + a * 3, t - 1, z + c * 3, K.leaves, dn); } for (const [a, c] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) p.put(X + a, t, z + c, K.leaves, F.hb); p.put(X, t - 1, z + 1, K.brown, F.st); },
  cactus(p, x, y, z, r) { const h = 3 + (r() * 3 | 0); p.box(x, y, z, 1, h, 1, K.cactus); const s = r() < .5 ? 1 : -1, k = 1 + (r() * 1.4 | 0); p.put(x + s, y + k, z, K.cactus); p.put(x + s, y + k + 1, z, K.cactus); if (h > 4) { p.put(x - s, y + k + 1, z, K.cactus); p.put(x - s, y + k + 2, z, K.cactus); } },
  bush(p, x, y, z, r, leaf = K.leaves) { p.put(x, y, z, leaf); for (const [a, c] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) if (r() < .5) p.put(x + a, y, z + c, leaf, F.hb); if (r() < .4) p.put(x, y + 1, z, leaf, F.hb); },
};
Y.TREES = TREES;
/* a glass dome for the moon, with a little garden inside */
const dome = (p, x, y, z) => {
  p.disc(x, y - 1, z, 6.3, K.concrete); p.disc(x, y - 1, z, 4.6, K.grass); p.egg(x, y, z, 5.6, 5.6, 5.6, (a, b, c) => (a - x + 20) % 4 === 0 || b === y ? K.white : K.glass, (a, b, c) => b >= y && Math.hypot(a - x, b - y, c - z) > 4.6);
  TREES.bush(p, x - 2, y, z - 2, () => .3); p.box(x, y, z - 1, 1, 2, 1, K.trunk); p.egg(x, y + 3, z - 1, 1.6, 1.3, 1.6, K.leaves); p.put(x + 2, y, z + 1, K.pumpkin, F.sb); p.put(x - 2, y, z + 1, K.wlamp, F.sb); for (const h of [0, 1]) p.box(x, y + h, z + 4, 1, 1, 3, 0); p.box(x - 1, y, z + 6, 1, 2, 1, K.white); p.box(x + 1, y, z + 6, 1, 2, 1, K.white); p.box(x - 1, y + 2, z + 6, 3, 1, 1, K.lamp); p.box(x + 7, y - 1, z - 3, 1, 1, 7, K.solar); p.box(x + 7, y, z - 3, 1, 1, 7, K.solar, F.sxm);
};
const groundAt = (w, x, z) => { for (let y = w.H - 1; y >= 0; y--) if (w.get(x, y, z)) return y; return -1; };

/* ---------- whole landscapes ----------
   ✏️ EDIT: things = what already stands there (models from models.js, on 'land' or on the 'sea'), base = how high the land is, up = how high the hills are, wide = how wide, sea = height of the water (0 = none), hour = the time of day, folk = how many little people. ground = [top, under it, deep down] */
const LANDS = Y.LANDS = {
  hills: { name: 'Green hills', base: 7, up: 17, wide: 30, sea: 12, ground: [K.grass, K.soil, K.stone], shore: K.sand, trees: [['round', 5], ['tall', 1.6], ['bush', 3]], thick: .018, patch: K.meadow, things: [['house', 'land']], folk: 3 },
  islands: { name: 'Islands', base: 2, up: 18, wide: 24, sea: 10, ground: [K.grass, K.soil, K.stone], shore: K.sand, trees: [['palm', 5], ['bush', 2]], thick: .016, beach: 2, things: [['light', 'land'], ['boat', 'sea']], folk: 2 },
  snow: { name: 'Snowy mountains', base: 6, up: 30, wide: 30, sea: 11, ice: true, sharp: 1.55, ground: [K.snow, K.snowgrass, K.stone], shore: K.pebbles, trees: [['pine', 1, true]], thick: .024, bare: 27, patch: 0, things: [['house', 'land']] },
  desert: { name: 'Desert', base: 8, up: 9, wide: 26, sea: 0, dunes: true, ground: [K.sand, K.sand, K.redrock], shore: K.sand, trees: [['cactus', 1]], thick: .008, mesa: true },
  autumn: { name: 'Autumn forest', base: 8, up: 13, wide: 34, sea: 12, ground: [K.grass, K.soil, K.stone], shore: K.pebbles, trees: [['round', 3, K.autumn], ['round', 1, K.yellow], ['round', 1, K.leaves], ['bush', 1.5, K.autumn]], thick: .034, things: [['treehouse', 'land']], folk: 2, hour: 17.3 },
  spring: { name: 'Blossom valley', base: 7, up: 15, wide: 32, sea: 11, ground: [K.grass, K.soil, K.stone], shore: K.pebbles, trees: [['round', 4, K.blossom], ['tall', 1], ['bush', 2, K.blossom]], thick: .022, patch: K.meadow, things: [['boat', 'sea']], folk: 3 },
  canyon: { name: 'Canyon', base: 6, up: 26, wide: 26, sea: 8, steps: 5, ground: [K.redrock, K.redrock, K.redrock], shore: K.sand, trees: [['cactus', 2], ['bush', 1]], thick: .01, top: K.sand, bands: [0, 0, 0, K.sand, 0, 0, K.rust] },
  moon: { name: 'The moon', base: 8, up: 7, wide: 28, sea: 0, holes: 11, ground: [K.moonrock, K.moonrock, K.rock], shore: K.moonrock, trees: [], thick: 0, crystals: true, dust: K.stone, things: [['rocket', 'land'], ['dome', 'land']], hour: 20.6 },
};
Y.landscape = (kind, size, seed) => {
  const L = LANDS[kind], H = size > 64 ? 64 : 48, w = new World(size, H, size, L.ground[2]), p = new Pen(w), n = hills(seed), n2 = hills(seed + 99), r = random(seed), holes = [], top = new Int16Array(size * size), taken = [];
  if (L.holes) for (let i = 0; i < L.holes * size * size / 4096; i++) holes.push([r() * size, r() * size, 3 + r() * r() * 9]);
  for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) {
    let dust = false, h = n(x / L.wide, z / L.wide); h = Math.max(0, Math.min(1, (h - .24) * 1.9)); if (L.sharp) h = h ** L.sharp; if (L.dunes) h = h * .55 + .45 * Math.abs(Math.sin(x / 7 + n2(x / 20, z / 20) * 7)) * n2(x / 30, z / 30); let y = L.base + h * L.up; if (L.steps) { const s = Math.floor(y / L.steps), f = y / L.steps - s; y = (s + Math.min(1, Math.max(0, (f - .25) * 2.2))) * L.steps + n2(x / 6, z / 6); }
    if (L.mesa) { const m = n2(x / 17 + 40, z / 17); if (m > .6) y += Math.min(11, (m - .6) * 110); } for (const [a, b, q] of holes) { const d = Math.hypot(x - a, z - b) / q; if (d < 1.35) y += d < 1 ? (d * d - 1) * q * .55 + .8 : (1.35 - d) * 2.6; if (d < .74 + n2(x / 3, z / 3) * .2) dust = true; }
    y = Math.max(1, Math.min(H - 12, Math.round(y))); top[z * size + x] = y; const wet = L.sea && y < L.sea + (L.beach || 0) - (L.beach ? 0 : 0), rock = L.mesa && y > L.base + 10;
    for (let k = 0; k <= y; k++) { let m = k === y ? (wet && y <= L.sea ? L.shore : wet ? L.shore : L.top && n2(x / 7, z / 7) > .56 && y > L.sea + 2 ? L.top : dust && L.dust ? L.dust : L.ground[0]) : k > y - 3 ? (wet ? L.shore : L.ground[1]) : L.ground[2]; if (rock && k > L.base + 4) m = K.redrock; if (L.bands && k < y && m === K.redrock) m = L.bands[(k + Math.round(n2(x / 24, z / 24) * 5)) % L.bands.length] || m; if (L.bare && k === y && y > L.bare - 6 && n2(x / 5, z / 5) > .56) m = K.stone; if (L.patch && k === y && !wet && n2(x / 9, z / 9) > .62) m = L.patch; p.put(x, k, z, m); }
    if (L.sea) for (let k = y + 1; k <= L.sea; k++) p.put(x, k, z, L.ice && k === L.sea ? K.ice : K.water);
  }
  // the things: each one gets the flattest place that was found, on the ground or on the water
  for (const [id, on] of L.things || []) {
    const m = id === 'dome' ? { w: 13, h: 7, d: 13 } : Y.build(id), sea = on === 'sea'; let best = null; if (m.w > size - 8 || m.d > size - 8) continue;
    for (let i = 0; i < 260; i++) { const X = 3 + (r() * (size - 6 - m.w) | 0), Z = 3 + (r() * (size - 6 - m.d) | 0); let lo = 99, hi = 0; for (let z = Z; z < Z + m.d; z++) for (let x = X; x < X + m.w; x++) { const y = top[z * size + x]; if (y < lo) lo = y; if (y > hi) hi = y; } if (sea ? hi > L.sea - 2 : lo <= L.sea + (L.beach || 0) - 1 || L.bare && hi > L.bare) continue; if (taken.some(t => X < t[2] + 2 && t[0] < X + m.w + 2 && Z < t[3] + 2 && t[1] < Z + m.d + 2)) continue; const s = sea ? 0 : (hi - lo) * 10 + Math.hypot(X + m.w / 2 - size / 2, Z + m.d / 2 - size / 2) * .3; if (!best || s < best.s) best = { s, X, Z, lo, hi }; }
    if (!best || best.hi - best.lo > 7 && !sea) continue; const { X, Z } = best, y0 = sea ? L.sea : Math.ceil((best.lo + best.hi) / 2) + 1; taken.push([X, Z, X + m.w, Z + m.d]); if (y0 + m.h > H) continue;
    if (!sea) for (let z = Z; z < Z + m.d; z++) for (let x = X; x < X + m.w; x++) { const y = top[z * size + x], edge = Math.min(x - X, X + m.w - 1 - x, z - Z, Z + m.d - 1 - z), a = edge ? y0 - 1 : Math.max(y0 - 2, Math.min(y0, y)); if (Math.hypot(x - X - m.w / 2 + .5, z - Z - m.d / 2 + .5) > Math.max(m.w, m.d) * .56) continue; for (let k = y + 1; k <= a; k++) p.put(x, k, z, k === a ? L.ground[0] : L.ground[1]); if (y < a) p.put(x, y, z, L.ground[1]); for (let k = a + 1; k <= y; k++) p.put(x, k, z, 0); if (y > a) p.put(x, a, z, L.ground[0]); top[z * size + x] = a; }
    if (id === 'dome') dome(p, X + 6, y0, Z + 6); else for (const s of m.steps) for (const [x, y, z, v] of s.cells) w.set(X + x, y0 + y, Z + z, v);
  }
  const all = L.trees.reduce((s, t) => s + t[1], 0), last = []; for (let i = 0; i < size * size * L.thick; i++) { const x = 3 + (r() * (size - 6) | 0), z = 3 + (r() * (size - 6) | 0), y = top[z * size + x]; if (y <= L.sea + (L.beach || 0) || L.bare && y > L.bare || Math.abs(top[z * size + x + 1] - y) > 1 || Math.abs(top[(z + 1) * size + x] - y) > 1 || last.some(t => Math.hypot(t[0] - x, t[1] - z) < 4.2) || taken.some(t => x > t[0] - 4 && x < t[2] + 3 && z > t[1] - 4 && z < t[3] + 3)) continue; let k = r() * all, t = L.trees[0]; for (const c of L.trees) { if (k < c[1]) { t = c; break; } k -= c[1]; } last.push([x, z]); TREES[t[0]](p, x, y + 1, z, r, ...t.slice(2)); }
  if (L.crystals) for (let i = 0; i < size / 5; i++) { const x = 2 + r() * (size - 4) | 0, z = 2 + r() * (size - 4) | 0, y = top[z * size + x] + 1, h = 1 + r() * 3 | 0; if (taken.some(t => x > t[0] - 3 && x < t[2] + 2 && z > t[1] - 3 && z < t[3] + 2)) continue; p.box(x, y, z, 1, h, 1, K.crystal); p.put(x, y + h, z, K.crystal, F.tip); if (r() < .6) p.put(x + 1, y, z, K.crystal, F.tip); }
  if (L.hour) w.meta.hour = L.hour; w.meta.folk = L.folk || 0; return w;
};

/* ---------- the island you start on ---------- */
Y.island = () => {
  const w = new World(64, 48, 64, 0), p = new Pen(w), n = hills(5), r = random(12), top = {}, G = 21, edge = a => 22.5 + 2.6 * Math.sin(a * 3 + 1) + 1.8 * Math.sin(a * 5 + 2.2) + 1.1 * Math.sin(a * 9);
  for (let z = 0; z < 64; z++) for (let x = 0; x < 64; x++) {
    const dx = x - 32, dz = z - 32, d = Math.hypot(dx, dz), R = edge(Math.atan2(dz, dx)); if (d > R) continue; const hill = 7.4 * Math.exp(-(((x - 20) / 8.4) ** 2 + ((z - 18) / 7.6) ** 2)), y = G + Math.round(hill + (n(x / 9, z / 9) - .5) * 1.4 * Math.min(1, hill)), k = d / R, deep = (1 - k ** 2.1) * 15 + n(x / 5, z / 5, 2) * 6 * (1 - k * .55) + 1; top[x + ',' + z] = y;
    for (let b = Math.max(1, Math.round(G - deep)); b <= y; b++) p.put(x, b, z, b === y ? (n(x / 6 + 9, z / 6) > .66 ? K.meadow : K.grass) : b > y - 3 ? K.soil : b < G - 8 && n(x / 4, z / 4 + b / 5) > .5 ? K.rock : n(x / 6 + b / 6, z / 6) > .67 ? K.moss : K.stone);
  }
  const up = (x, z) => (top[x + ',' + z] ?? G) + 1;
  // the pond, and the water that falls over the edge
  for (let z = 28; z < 46; z++) for (let x = 36; x < 62; x++) { const d = Math.hypot((x - 45) / 1.15, z - 37), stream = x > 45 && Math.abs(z - 37 - Math.sin(x / 3) * .8) < 1.7; if (top[x + ',' + z] === undefined) continue; if (d < 5.4 || stream) { p.put(x, G, z, K.water); p.put(x, G - 1, z, d < 4.4 ? K.water : K.pebbles); p.put(x, G - 2, z, K.pebbles); } else if (d < 6.6) p.put(x, G, z, K.sand); }
  { let x = 45; while (top[x + ',37'] !== undefined) x++; for (let z = 36; z < 39; z++) { let a = x; while (a > 45 && top[(a - 1) + ',' + z] === undefined) a--; for (let k = G; k > 3 + (z - 36) * 2; k--) p.put(a, k, z, K.water); } }
  // the house: 9 x 7, with a red roof, a chimney and a lantern at the door
  { const x = 25, z = 34, y = G + 1; p.box(x, y, z, 9, 1, 7, K.sbricks); p.walls(x, y + 1, z, 9, 3, 7, K.plaster); for (const a of [x, x + 8]) for (const c of [z, z + 6]) p.box(a, y + 1, c, 1, 3, 1, K.trunk); p.box(x, y + 4, z, 9, 1, 7, K.dplanks); p.box(x + 1, y + 1, z + 1, 7, 3, 5, 0); p.box(x + 1, y + 1, z + 1, 7, 1, 5, K.lplanks, F.lb);
    for (const a of [x + 1, x + 2, x + 6, x + 7]) p.put(a, y + 2, z + 6, K.wwindow); for (const c of [z + 2, z + 3, z + 4]) { p.put(x + 8, y + 2, c, K.wwindow); p.put(x, y + 2, c, K.wwindow); } p.put(x + 4, y + 1, z + 6, K.dplanks, F.lzm); p.put(x + 4, y + 2, z + 6, K.dplanks, F.lzm); p.put(x + 3, y + 1, z + 6, K.timber); p.put(x + 5, y + 1, z + 6, K.timber); p.put(x + 3, y + 2, z + 6, K.timber); p.put(x + 5, y + 2, z + 6, K.timber);
    p.put(x + 4, y, z + 7, K.sbricks, F.stzm); p.put(x + 5, y + 2, z + 7, K.lantern, F.szm); p.put(x + 3, y + 2, z + 7, K.lantern, F.szm); p.roof(x - 1, y + 5, z - 1, 11, 9, K.roof, 'z', K.plaster); for (let k = 0; k < 5; k++) for (const a of [x - 1, x + 9]) for (let c = z + k; c <= z + 6 - k; c++) { const v = p.get(a, y + 5 + k, c); if ((v & 255) === K.plaster) p.put(a, y + 5 + k, c, 0); }
    p.box(x + 6, y + 5, z + 1, 1, 5, 1, K.bricks); p.put(x + 6, y + 10, z + 1, K.dgray, F.hb); p.put(x + 9, y + 1, z + 2, K.trunk, F.hxm); for (const c of [2, 3, 4]) { p.put(x + 9, y + 1, z + c, K.dplanks, F.hxm); p.put(x + 9, y + 2, z + c, [K.red, K.yellow, K.pink][c - 2], F.sb); } }
  // the windmill on the hill
  { const x = 19, z = 17, y = up(19, 17); p.disc(x, y - 1, z, 3.2, K.sbricks); p.disc(x, y, z, 2.6, K.wbricks, 3); p.disc(x, y + 3, z, 2.3, K.wbricks, 6); p.disc(x, y + 9, z, 2.6, K.dplanks); p.roof(x - 3, y + 10, z - 3, 7, 7, K.broof, '', K.broof); p.put(x, y + 1, z + 3, K.dplanks, F.lzm); p.put(x, y, z + 3, K.dplanks, F.lzm); p.put(x, y + 5, z + 2, K.wwindow); p.put(x + 2, y + 6, z, K.wwindow); const h = y + 9, f = z + 4; p.put(x, h, z + 3, K.trunk, F.az); p.put(x, h, f, K.dsteel);
    for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) for (let k = 1; k < 7; k++) { p.put(x + a * k, h + b * k, f, K.planks, F.lzm); if (k > 1) { p.put(x + a * k, h + b * (k - 1), f, k % 2 ? K.white : K.cream, F.lzm); if (k > 2) p.put(x + a * k, h + b * (k - 2), f, k % 2 ? K.cream : K.white, F.lzm); } } }
  // a path, lamps, a field with a fence, a jetty and a little boat
  for (const [x, z] of [[29, 42], [29, 43], [30, 44], [31, 44], [32, 45], [33, 45], [34, 45], [35, 44], [36, 43], [37, 42], [30, 43], [32, 44], [34, 44], [36, 42], [29, 44], [29, 45], [28, 46], [28, 47], [28, 48], [29, 49]]) if (top[x + ',' + z] !== undefined && p.get(x, G + 1, z) === 0) p.put(x, G, z, K.pebbles);
  for (const [x, z] of [[35, 46], [26, 45], [38, 28], [31, 51]]) { if (top[x + ',' + z] === undefined) continue; const y = up(x, z); p.box(x, y, z, 1, 3, 1, K.dplanks, F.py); p.put(x, y + 3, z, K.lamp); p.put(x, y + 4, z, K.dsteel, F.tip); }
  for (let z = 24; z < 31; z++) for (let x = 24; x < 33; x++) { const y = up(x, z), rim = x === 24 || x === 32 || z === 24 || z === 30; if (rim) { if ((x + z) % 2 === 0) p.put(x, y, z, K.planks, F.py); else p.put(x, y, z, K.planks, x === 24 || x === 32 ? F.pz : F.px); } else { p.put(x, y - 1, z, K.field); if (z % 2 && x % 3 === 1) p.put(x, y, z, K.pumpkin, F.sb); else if (z % 2 === 0 && x > 27) p.put(x, y, z, K.hay, F.hb); } }
  p.put(28, up(28, 30), 30, 0); for (let x = 38; x < 43; x++) { p.put(x, G + 1, 36, K.planks, F.lb); p.put(x, G + 1, 37, K.planks, F.lb); } p.put(42, G + 1, 35, K.trunk, F.py); p.put(42, G + 1, 38, K.trunk, F.py);
  { const x = 45, z = 39; p.put(x - 1, G + 1, z, K.red, F.uxp); p.put(x, G + 1, z, K.red); p.put(x + 1, G + 1, z, K.red, F.uxm); p.box(x, G + 2, z, 1, 4, 1, K.planks, F.py); p.put(x + 1, G + 2, z, K.white, F.hzm); p.put(x + 1, G + 3, z, K.white, F.hzm); p.put(x + 1, G + 4, z, K.white, F.hzm); p.put(x - 1, G + 3, z, K.white, F.hzm); p.put(x, G + 6, z, K.red, F.tip); }
  // trees, and a big balloon
  for (const [x, z, t, ...a] of [[41, 47, 'round', K.blossom, K.trunk, 1], [50, 30, 'round', K.blossom, K.trunk, 0], [38, 20, 'round', K.leaves, K.trunk, 2], [15, 33, 'round', K.leaves, K.trunk, 1], [17, 43, 'round', K.autumn, K.trunk, 1], [30, 12, 'pine'], [24, 11, 'pine'], [12, 24, 'pine'], [46, 21, 'tall'], [33, 50, 'bush', K.leaves], [21, 48, 'tall'], [22, 38, 'bush', K.blossom], [48, 45, 'bush', K.leaves], [34, 17, 'bush', K.leaves]]) if (top[x + ',' + z] !== undefined) TREES[t](p, x, up(x, z), z, r, ...a);
  { const x = 50, z = 14, y = 30; p.box(x - 1, y, z - 1, 3, 1, 3, K.planks); p.walls(x - 1, y + 1, z - 1, 3, 1, 3, K.hay); p.put(x, y + 1, z, 0); for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.box(x + a, y + 2, z + c, 1, 2, 1, K.tan, F.py); p.put(x, y + 3, z, K.olamp, F.sb); p.egg(x, y + 9, z, 5.4, 5.9, 5.4, (a, b, c) => { const k = Math.floor((Math.atan2(c - z, a - x) / Math.PI + 1) * 4 + .01) % 2; return b < y + 5 ? K.yellow : k ? K.red : K.white; }, (a, b, c) => ((a - x) / 4.4) ** 2 + ((b - y - 9) / 4.9) ** 2 + ((c - z) / 4.4) ** 2 > 1 && b > y + 3); }
  w.done = []; w.undone = []; return w;
};
if (typeof module !== 'undefined') module.exports = Y;
}
