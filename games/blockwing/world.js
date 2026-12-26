/* Blockwing: the land. One formula gives the height of every spot, so the picture, the rules and the robot pilots always agree.
   This file runs in the page, in a helper thread (which builds the pieces of land) and in Node (for tests). */
(function (G) {
'use strict';
const BW = G.BW = G.BW || {};
const hash = (x, z, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ Math.imul(s + 101, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 15), 2246822519); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x, z, s) => { const X = Math.floor(x), Z = Math.floor(z); let u = x - X, v = z - Z; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); const a = hash(X, Z, s), b = hash(X + 1, Z, s), c = hash(X, Z + 1, s), d = hash(X + 1, Z + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const ss = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
const mix = (a, b, t) => a + (b - a) * t;

// Places in a land. A field is a runway (d 0: north-south, d 1: east-west), a city is a circle full of buildings, arch and gate are for flying through.
const field = (name, x, z, d = 0, len = 640, h = 8) => ({ k: 'field', name, x, z, d, len, h });
const city = (name, x, z, rad, tall, h = 8) => ({ k: 'city', name, x, z, rad, tall, h });
// ✏️ EDIT: the lands. sea: how much water (0.4 little, 0.55 a lot), peaks: how high mountains get, snow: from which height it is white
const LANDS = {
  isles: { name: 'Green Isles', seed: 114, sea: .465, peaks: 430, hills: 60, snow: 300, trees: .24, tree: 'leaf', pal: 'green', farm: 1, shal: [.33, .78, .78], deep: [.09, .33, .56], sites: [field('Home field', 16, 0), field('Hill field', 2416, -2700, 1, 480, 48), city('Port Block', -1500, -1300, 430, 90)] },
  frost: { name: 'Frost Peaks', seed: 113, sea: .41, peaks: 620, hills: 80, snow: 120, trees: .26, tree: 'pine', pal: 'frost', farm: 0, shal: [.55, .78, .86], deep: [.12, .27, .42], sites: [field('Ice field', 16, 0, 0, 640, 24), field('Glacier strip', -1904, -2300, 0, 330, 160), city('Snowtown', 1500, -900, 260, 40, 24)] },
  canyon: { name: 'Red Canyon', seed: 23, sea: .3, peaks: 160, hills: 30, snow: 9999, trees: .05, tree: 'cactus', pal: 'red', farm: 0, shal: [.35, .62, .56], deep: [.14, .36, .42], canyon: 1, sites: [field('Dust field', 16, 0, 0, 640, 160), field('Mesa strip', 2000, -2416, 1, 360, 168)] },
  atoll: { name: 'Sunny Atoll', seed: 41, sea: .505, peaks: 300, hills: 40, snow: 9999, trees: .2, tree: 'palm', pal: 'sun', farm: 0, shal: [.36, .87, .82], deep: [.05, .42, .66], volcano: [-1700, -2200, 900, 420], sites: [field('Beach field', 16, 0), field('Palm strip', 1808, -1500, 0, 320, 8)] },
  bay: { name: 'Neon Bay', seed: 118, sea: .45, peaks: 240, hills: 44, snow: 9999, trees: .18, tree: 'leaf', pal: 'green', farm: .6, shal: [.3, .7, .75], deep: [.07, .27, .48], sites: [field('Bay field', 16, 0), city('Neon City', 200, -2300, 760, 190), city('Old Town', -1700, -700, 330, 50)] }
};
const PAL = {
  green: { sand: [236, 220, 164], grass: [126, 194, 92], grass2: [103, 176, 80], wood: [74, 146, 68], rock: [146, 146, 156], snow: [246, 250, 255], dirt: [170, 132, 92], farm: [[222, 200, 98], [150, 204, 92], [192, 216, 112], [106, 168, 80], [208, 172, 92], [168, 128, 88]], tree: [[58, 132, 62], [74, 152, 66], [92, 164, 70]], trunk: [120, 86, 56] },
  frost: { sand: [198, 206, 218], grass: [232, 240, 249], grass2: [214, 228, 242], wood: [180, 204, 216], rock: [122, 132, 152], snow: [250, 253, 255], dirt: [138, 146, 164], farm: [], tree: [[46, 104, 92], [58, 120, 100], [214, 232, 240]], trunk: [96, 76, 62] },
  red: { sand: [242, 208, 142], grass: [228, 164, 100], grass2: [216, 148, 88], wood: [204, 156, 92], rock: [190, 102, 70], snow: [240, 196, 146], dirt: [186, 92, 62], farm: [], tree: [[78, 142, 84], [92, 154, 88], [66, 126, 78]], trunk: [78, 142, 84] },
  sun: { sand: [252, 234, 180], grass: [128, 208, 108], grass2: [106, 192, 98], wood: [80, 164, 86], rock: [112, 104, 108], snow: [126, 112, 112], dirt: [150, 118, 92], farm: [], tree: [[52, 158, 84], [70, 176, 88], [92, 188, 90]], trunk: [158, 122, 82] }
};

// the wild land, before airfields and cities are made flat (0 = sea level, below 0 = under water)
function raw(L, x, z) {
  const s = L.seed, b = noise(x / 900, z / 900, s + 7) - .5, wx = x + b * 480, wz = z + (noise(x / 900, z / 900, s + 8) - .5) * 480;
  const c = noise(wx / 4300, wz / 4300, s) * .52 + noise(wx / 1700, wz / 1700, s + 1) * .33 + noise(wx / 560, wz / 560, s + 2) * .15;
  if (L.canyon) { // a high plain, cut by deep canyons with a river
    const r = Math.abs(noise(wx / 2300, wz / 2300, s + 3) * .8 + noise(wx / 900, wz / 900, s + 4) * .2 - .5), up = ss(.018, .075, r), m = ss(.6, .74, noise(wx / 820, wz / 820, s + 5));
    const top = 150 + noise(wx / 600, wz / 600, s + 6) * L.hills + m * L.peaks * (.7 + noise(x / 260, z / 260, s + 9) * .4);
    const step = up < 1 && up > 0 ? Math.floor(up * 4 + (noise(x / 80, z / 80, s + 2) - .5) * .7) / 4 : up; // walls with terraces
    return mix(-14 + r * 900, top, Math.max(0, Math.min(1, step)));
  }
  const land = c - L.sea; let h;
  if (land < 0) h = land * 420;
  else {
    const ridge = 1 - Math.abs(noise(wx / 1500, wz / 1500, s + 4) * 2 - 1), r2 = 1 - Math.abs(noise(wx / 460, wz / 460, s + 5) * 2 - 1);
    const m = ss(.03, .2, land) * ss(.42, .96, ridge);
    h = 3 + land * 170 + noise(wx / 480, wz / 480, s + 3) * L.hills * ss(0, .1, land) + m * L.peaks * (.42 + .58 * r2) + (noise(x / 85, z / 85, s + 6) - .5) * 14 * ss(.02, .1, land);
  }
  if (L.volcano) { const [vx, vz, R, H] = L.volcano, d = Math.hypot(x - vx, z - vz); if (d < R) { const t = 1 - d / R, cone = Math.pow(t, 1.5) * H * 1.25; h = Math.max(h, t > .82 ? H * .93 - (t - .82) * 420 : cone - 6 + noise(x / 120, z / 120, s) * 18 * t); } }
  return h;
}
// the real height, with flat ground at airfields and in cities, and nothing high in front of a runway
function height(L, x, z) {
  let h = raw(L, x, z);
  for (const s of L.sites) {
    const dx = Math.abs(x - s.x), dz = Math.abs(z - s.z); if (dx > 3000 || dz > 3000) continue;
    if (s.k === 'city') { const w = 1 - ss(0, 340, Math.hypot(dx, dz) - s.rad); if (w > 0) h = mix(h, s.h, w); continue; }
    const a = s.d ? dx : dz, c = s.d ? dz : dx, hl = s.len / 2 + 60; // a: along the runway, c: across
    if (c < 480 && a < 2800) { const lim = s.h + Math.max(0, a - hl - 60) * .045; if (h > lim) h = mix(h, lim, (1 - ss(170, 480, c)) * (1 - ss(1900, 2800, a))); }
    const w = 1 - ss(0, 260, Math.hypot(Math.max(0, c - 130), Math.max(0, a - hl))); if (w > 0) h = mix(h, s.h, w);
  }
  return h;
}
const step4 = h => h <= 0 ? 0 : Math.max(4, Math.round(h / 4) * 4);
// the building on this spot of a city, or null
function lot(L, x, z) {
  for (const s of L.sites) if (s.k === 'city') {
    const i = Math.floor(x / 40), j = Math.floor(z / 40), cx = i * 40 + 20, cz = j * 40 + 20, r = Math.hypot(cx - s.x, cz - s.z) / s.rad; if (r > 1) continue;
    const a = hash(i, j, 300), b = hash(i, j, 301), c = hash(i, j, 302); if (a < .1) return null;
    const near = 1 - r, h = Math.round((8 + b * 14 + Math.pow(c, 2.2) * s.tall * Math.pow(near, .9) * 1.25) / 4) * 4, w = 11 + Math.floor(a * 6), d = 11 + Math.floor(b * 6);
    return { x: cx, z: cz, w, d, h, y: s.h, v: Math.floor(c * 97 + a * 31) };
  }
  return null;
}
// what a plane can hit: top of the ground or of a building (kept in a small memory, robots ask often)
const memo = new Map(); let memoL = null;
function ground(L, x, z) { if (memoL !== L || memo.size > 60000) { memo.clear(); memoL = L; } const X = Math.floor(x / 8), Z = Math.floor(z / 8), k = X * 65536 + Z; let h = memo.get(k); if (h === undefined) memo.set(k, h = step4(height(L, X * 8 + 4, Z * 8 + 4))); return h; }
function solid(L, x, z) { let h = ground(L, x, z); for (const s of L.sites) if (s.k === 'city' && Math.hypot(x - s.x, z - s.z) < s.rad + 40) { const b = lot(L, x, z); if (b && Math.abs(x - b.x) < b.w && Math.abs(z - b.z) < b.d) h = Math.max(h, b.y + b.h); } return h; }
const runway = (L, x, z, more = 0) => L.sites.find(s => s.k === 'field' && Math.abs((s.d ? z : x) - (s.d ? s.z : s.x)) <= 16 + more && Math.abs((s.d ? x : z) - (s.d ? s.x : s.z)) <= s.len / 2 + more) || null;

// ---- one piece of land as a mesh: 32 x 32 blocks. l is the level of detail: blocks are 8 wide at 0, 16 at 1, 32 at 2 …
const N = 32, MAXQ = 16000; const i16 = new Int16Array(MAXQ * 24), u8 = new Uint8Array(i16.buffer); let nq = 0, k = 1; // 12 bytes per corner: x y z flags (2 each), r g b a
function put(v, x, y, z, f, c, m, a) { const p = v * 6, q = v * 12 + 8; i16[p] = x * k; i16[p + 1] = y * 32; i16[p + 2] = z * k; i16[p + 3] = f; u8[q] = c[0] * m; u8[q + 1] = c[1] * m; u8[q + 2] = c[2] * m; u8[q + 3] = a; }
function top(x0, z0, x1, z1, y, c, mat = 0, a0 = 0, a1 = a0, a2 = a0, a3 = a0) { if (nq >= MAXQ) return; const v = nq++ * 4, f = mat << 3; put(v, x0, y, z1, f, c, 1, a0); put(v + 1, x1, y, z1, f, c, 1, a1); put(v + 2, x1, y, z0, f, c, 1, a2); put(v + 3, x0, y, z0, f, c, 1, a3); }
function wall(n, p, a, b, y0, y1, c, mat = 0, low = .8) { // n 1: +x, 2: -x, 3: +z, 4: -z; p: where, a..b: from-to along the wall
  if (nq >= MAXQ) return; const v = nq++ * 4, f = n | mat << 3; const e = n === 1 || n === 4 ? [b, a] : [a, b];
  for (let i = 0; i < 4; i++) { const t = i === 1 || i === 2 ? e[1] : e[0], y = i < 2 ? y0 : y1, m = i < 2 ? low : 1; if (n < 3) put(v + i, p, y, t, f, c, m, 0); else put(v + i, t, y, p, f, c, m, 0); }
}
const box = (x0, y0, z0, x1, y1, z1, c, mat = 3, tc = c) => { top(x0, z0, x1, z1, y1, tc, mat); wall(1, x1, z0, z1, y0, y1, c, mat); wall(2, x0, z0, z1, y0, y1, c, mat); wall(3, z1, x0, x1, y0, y1, c, mat); wall(4, z0, x0, x1, y0, y1, c, mat); };
const wood = (L, x, z) => noise(x / 430, z / 430, L.seed + 20) * .75 + noise(x / 130, z / 130, L.seed + 21) * .25;
function paint(L, P, x, z, h, steep) {
  if (h < 5 && !L.canyon) return P.sand; if (L.canyon && h < 12) return P.sand;
  const n = noise(x / 150, z / 150, L.seed + 30); if (h > L.snow + (n - .5) * 90 && steep < 1.5) return P.snow; if (steep > .95 || h > 330 + n * 60) return P.rock;
  if (wood(L, x, z) > .565 && !L.canyon) return P.wood;
  if (L.farm && steep < .3 && h < 95 && noise(x / 1200, z / 1200, L.seed + 31) < .56 * L.farm) { const i = Math.floor(x / 128), j = Math.floor(z / 80 + hash(i, 0, 9)); return P.farm[Math.floor(hash(i, j, L.seed) * P.farm.length)]; }
  return n > .5 ? P.grass : P.grass2;
}
const H = new Float32Array(34 * 34), Q = new Float32Array(34 * 34), C = new Array(34 * 34);
const HOUSE = [[238, 226, 206], [226, 196, 170], [214, 222, 230], [240, 214, 150]], ROOF = [[196, 82, 62], [172, 74, 66], [92, 110, 140], [204, 120, 66]], CITY = [[206, 214, 224], [178, 192, 210], [222, 206, 186], [160, 178, 200], [198, 168, 150], [146, 160, 186]];
BW.tile = function (land, l, tx, tz, green = 1) {
  const L = LANDS[land], P = PAL[L.pal], S = 8 << l, T = S * N, ox = tx * T, oz = tz * T; nq = 0; k = 256 / S; let hi = 0;
  for (let j = 0; j < 34; j++) for (let i = 0; i < 34; i++) { const h = height(L, ox + (i - .5) * S, oz + (j - .5) * S), o = j * 34 + i; H[o] = h; Q[o] = step4(h); if (Q[o] > hi) hi = Q[o]; }
  const f = L.sites.filter(s => Math.abs(s.x - ox - T / 2) < T / 2 + 700 && Math.abs(s.z - oz - T / 2) < T / 2 + 700);
  for (let j = 1; j < 33; j++) for (let i = 1; i < 33; i++) {
    const o = j * 34 + i, x = ox + (i - .5) * S, z = oz + (j - .5) * S; if (!Q[o]) { C[o] = null; continue; }
    const steep = Math.max(Math.abs(H[o + 1] - H[o - 1]), Math.abs(H[o + 34] - H[o - 34])) / (2 * S); let c = paint(L, P, x, z, H[o], steep);
    for (const s of f) if (s.k === 'field') { const a = Math.abs(s.d ? x - s.x : z - s.z), b = Math.abs(s.d ? z - s.z : x - s.x); if (b < Math.max(16, S * .5) && a < s.len / 2) c = [92, 97, 110]; else if (b < 24 && a < s.len / 2 + 8 && l < 3) c = P.grass2; else if ((s.d ? z - s.z : x - s.x) > 56 && b < 120 && a < 100 && l < 3) c = [168, 172, 182]; } else if (l < 3 && Math.hypot(x - s.x, z - s.z) < s.rad) c = [150, 156, 168];
    C[o] = c;
  }
  // tops: blocks in a row with the same height and color become one. Water keeps its depth (for the color near a beach)
  const dep = (i, j) => Math.min(255, Math.max(0, -(H[j * 34 + i] + H[j * 34 + i + 1] + H[j * 34 + 34 + i] + H[j * 34 + 35 + i]) * 1.45));
  for (let j = 1; j < 33; j++) for (let i = 1; i < 33;) {
    const o = j * 34 + i, z0 = (j - 1) * S, x0 = (i - 1) * S; let e = i + 1;
    if (!C[o]) { const d0 = dep(i - 1, j - 1), d3 = dep(i - 1, j); while (e < 33 && !C[j * 34 + e] && d0 === 255 && d3 === 255 && dep(e - 1, j - 1) === 255 && dep(e - 1, j) === 255) e++; top(x0, z0, (e - 1) * S, z0 + S, 0, [0, 0, 0], 1, d3, dep(e - 1, j), dep(e - 1, j - 1), d0); }
    else { while (e < 33 && C[j * 34 + e] === C[o] && Q[j * 34 + e] === Q[o]) e++; top(x0, z0, (e - 1) * S, z0 + S, Q[o], C[o]); }
    i = e;
  }
  // walls where the next block is lower. At the rim of the piece they go deeper, that hides the gaps between two levels of detail
  const skirt = 6 + S * .8;
  for (let d = 1; d < 5; d++) for (let r = 1; r < 33; r++) for (let q = 1; q < 33;) {
    const at = t => d < 3 ? t * 34 + r : r * 34 + t, nb = d === 1 ? 1 : d === 2 ? -1 : d === 3 ? 34 : -34, o = at(q), rim = d === 1 || d === 3 ? r === 32 : r === 1, h = Q[o], n = Q[o + nb]; let e = q + 1;
    if (!(h > n || rim)) { q = e; continue; }
    while (e < 33 && Q[at(e)] === h && Q[at(e) + nb] === n && C[at(e)] === C[o]) e++;
    const p = (d === 1 || d === 3 ? r : r - 1) * S, lo = Math.min(h, n) - (rim ? skirt : 0), c = C[o]; if (c) { const w = c === P.sand ? P.sand : c === P.snow || c === P.rock ? P.rock : P.dirt; wall(d, p, (q - 1) * S, (e - 1) * S, lo, h, [w[0] * .8 + c[0] * .2, w[1] * .8 + c[1] * .2, w[2] * .8 + c[2] * .2], 0, h - lo > 6 ? .74 : .88); }
    q = e;
  }
  const yAt = (x, z) => Q[(Math.floor(z / S) + 1) * 34 + Math.floor(x / S) + 1];
  // things on fields: lines, lamps, halls, a tower
  for (const s of f) if (s.k === 'field' && l < 4) {
    const w = [246, 247, 250], y = s.h + (l ? .3 : .12), inn = (a, b) => a >= 0 && a < T && b >= 0 && b < T, flat = (a, c, la, lc, col = w, m = 3) => { const x = (s.d ? s.x + a : s.x + c) - ox, z = (s.d ? s.z + c : s.z + a) - oz; if (!inn(x, z)) return; const hx = s.d ? la : lc, hz = s.d ? lc : la; top(x - hx, z - hz, x + hx, z + hz, y, col, m); };
    const thing = (a, c, la, lc, h, col, m = 3, tc = col, y0 = s.h) => { const x = (s.d ? s.x + a : s.x + c) - ox, z = (s.d ? s.z + c : s.z + a) - oz; if (!inn(x, z)) return; const hx = s.d ? la : lc, hz = s.d ? lc : la; box(x - hx, y0, z - hz, x + hx, y0 + h, z + hz, col, m, tc); };
    const hl = s.len / 2; if (l < 3) { for (let a = -hl + 70; a < hl - 60; a += 36) flat(a, 0, 9, .7); for (const e of [-1, 1]) { for (let c = -12; c <= 12; c += 4) flat(e * (hl - 14), c, 9, 1.1); for (const c of [-7, 7]) flat(e * (hl - 90), c, 12, 2); } if (l < 2) for (let a = -hl + 4; a < hl; a += 8) for (const c of [-15.3, 15.3]) flat(a, c, 4, .35); }
    if (l < 2) for (let a = -hl; a <= hl; a += 40) for (const c of [-18, 18]) thing(a, c, .45, .45, 1.2, [255, 226, 140], 4);
    for (const e of [-1, 1]) for (let i = 0; i < 4; i++) thing(e * (hl - 100), (i - 1.5) * 4 + 28 * e, 1, 1.3, 1.6, i < 2 ? [255, 250, 240] : [255, 80, 70], 4);
    if (s.len > 400) { for (const [a, col] of [[-70, [232, 120, 86]], [-20, [92, 150, 214]], [30, [246, 196, 84]]]) { thing(a, 100, 19, 15, 11, [214, 220, 230], 3, col); thing(a, 100, 19, 11, 5, col, 3, col, s.h + 11); thing(a, 84.5, 14, .6, 9, [78, 88, 108]); } thing(76, 92, 5, 5, 26, [236, 239, 244]); thing(76, 92, 7.5, 7.5, 7, [90, 130, 170], 2, [220, 80, 70], s.h + 26); thing(76, 92, .4, .4, 9, [220, 80, 70], 3, [255, 80, 70], s.h + 33); } else thing(0, 60, 9, 7, 8, [214, 220, 230], 3, [232, 120, 86]);
  }
  if (l < 4) for (let a = Math.floor(ox / 40); a * 40 < ox + T; a++) for (let b = Math.floor(oz / 40); b * 40 < oz + T; b++) { if (!f.length) break; const t = lot(L, a * 40 + 20, b * 40 + 20); if (!t || (l === 3 && t.h < 44)) continue; const x = t.x - ox, z = t.z - oz, c = CITY[t.v % 6]; box(x - t.w, t.y, z - t.d, x + t.w, t.y + t.h, z + t.d, c, 2, [c[0] * .8, c[1] * .84, c[2] * .9]); if (t.h > 40 && l < 3) { box(x - t.w * .5, t.y + t.h, z - t.d * .5, x + t.w * .5, t.y + t.h + 8, z + t.d * .5, c, 3); if (t.h > 90) box(x - .8, t.y + t.h + 8, z - .8, x + .8, t.y + t.h + 26, z + .8, [230, 90, 80], 4); } hi = Math.max(hi, t.y + t.h + 26); }
  // trees and houses: the same ones near and far, but fewer and bigger far away
  if (l < 3 && green) { const st = l === 2 ? 16 : 8, keep = [1, .5, .24][l], big = [1, 1.3, 1.9][l];
    for (let z = st / 2; z < T; z += st) for (let x = st / 2; x < T; x += st) {
      const wx = ox + x, wz = oz + z, r = hash(wx >> 3, wz >> 3, 55); if (r > L.trees * keep * (l === 2 ? 2 : 1)) continue; const y = yAt(x, z); if (y < 8 || y > L.snow + 130 || nq > MAXQ - 60) continue;
      const o = (Math.floor(z / S) + 1) * 34 + Math.floor(x / S) + 1, c = C[o]; if (Math.max(Math.abs(H[o + 1] - H[o - 1]), Math.abs(H[o + 34] - H[o - 34])) / (2 * S) > .85 || f.some(s => s.k === 'field' ? Math.abs(wx - s.x) < (s.d ? s.len / 2 + 60 : 140) && Math.abs(wz - s.z) < (s.d ? 140 : s.len / 2 + 60) : Math.hypot(wx - s.x, wz - s.z) < s.rad + 20)) continue;
      const r2 = hash(wx >> 3, wz >> 3, 56), inWood = L.canyon || wood(L, wx, wz) > .55; if (!inWood && r2 > .1) { if (r2 > .985 && L.farm && P.farm.includes(c)) { const h = HOUSE[Math.floor(r2 * 4000) % 4], t = ROOF[Math.floor(r2 * 9000) % 4]; box(x - 6, y, z - 5, x + 6, y + 6, z + 5, h, 2, t); box(x - 6.6, y + 6, z - 3.4, x + 6.6, y + 9, z + 3.4, t, 3); } continue; }
      const g = P.tree[Math.floor(r2 * 97) % 3], s = big * (.75 + r2 * .6), h = 9 * s, w = 3.4 * s;
      if (L.tree === 'pine') { if (!l) wall(3, z + .8, x - .8, x + .8, y, y + 3, P.trunk, 3), wall(1, x + .8, z - .8, z + .8, y, y + 3, P.trunk, 3); box(x - w, y + 2 * s, z - w, x + w, y + 6 * s, z + w, g, 3); box(x - w * .6, y + 6 * s, z - w * .6, x + w * .6, y + 12 * s, z + w * .6, g, 3); }
      else if (L.tree === 'palm') { box(x - .7, y, z - .7, x + .7, y + h, z + .7, P.trunk, 3); box(x - w * 1.25, y + h, z - .9 * s, x + w * 1.25, y + h + 1.2, z + .9 * s, g, 3); if (l < 2) box(x - .9 * s, y + h + .3, z - w * 1.25, x + .9 * s, y + h + 1.5, z + w * 1.25, g, 3); }
      else if (L.tree === 'cactus') { box(x - 1, y, z - 1, x + 1, y + h * .9, z + 1, g, 3); if (l < 2) box(x + 1, y + h * .4, z - .7, x + 3.4, y + h * .55, z + .7, g, 3), box(x + 2.2, y + h * .55, z - .7, x + 3.4, y + h * .8, z + .7, g, 3); }
      else { if (!l) for (const n of [1, 2, 3, 4]) wall(n, n === 1 ? x + .8 : n === 2 ? x - .8 : n === 3 ? z + .8 : z - .8, (n < 3 ? z : x) - .8, (n < 3 ? z : x) + .8, y, y + 3.2 * s, P.trunk, 3); box(x - w, y + 3 * s, z - w, x + w, y + 7.5 * s, z + w, g, 3); if (l < 2) box(x - w * .62, y + 7.5 * s, z - w * .62, x + w * .62, y + 10 * s, z + w * .62, g, 3); }
    }
  }
  return { buf: i16.buffer.slice(0, nq * 48), n: nq, hi: hi + 14 };
};
Object.assign(BW, { LANDS, PAL, hash, noise, ss, mix, height, ground, solid, runway, lot });
if (typeof importScripts === 'function') G.onmessage = e => { const m = e.data, r = BW.tile(m.land, m.l, m.x, m.z, m.green); r.id = m.id; G.postMessage(r, [r.buf]); };
if (typeof module !== 'undefined') module.exports = BW;
})(typeof globalThis !== 'undefined' ? globalThis : self);
