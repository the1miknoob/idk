'use strict';
/* Landia, part 1: the land. Plates, mountains, rain, rivers, lakes and plants.
   It runs the same in a Worker, on the page and in Node.
   Same seed = same world on every device. That's why only + - * / and Math.sqrt / floor / imul decide things here:
   Math.sin, exp and pow come out a tiny bit different in different browsers, so we have our own below. */
(G => {
const L = G.Landia = G.Landia || {}, W = L.W = 512, H = L.H = 256, N = L.N = W * H;
L.KM = 50;   // one square of the grid is 50 km wide: the world is 25,600 km around (Earth: 40,000)

// ---- our own math ----
const PI = 3.141592653589793, clamp = (x, a, b) => x < a ? a : x > b ? b : x, smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const sin = L.sin = x => { x -= Math.floor(x / (2 * PI) + .5) * 2 * PI; if (x > PI / 2) x = PI - x; else if (x < -PI / 2) x = -PI - x; const q = x * x; return x * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72 * (1 - q / 110))))); };
const cos = L.cos = x => sin(x + PI / 2);
L.exp = x => { if (x < -60) return 0; const k = Math.floor(x / .6931471805599453 + .5), r = x - k * .6931471805599453; let s = 1 + r * (1 + r / 2 * (1 + r / 3 * (1 + r / 4 * (1 + r / 5 * (1 + r / 6))))), b = k < 0 ? .5 : 2; for (let n = k < 0 ? -k : k; n; n >>= 1) { if (n & 1) s *= b; b *= b; } return s; };
L.log = x => { let k = 0; while (x > 1.5) { x /= 2; k++; } while (x < .75) { x *= 2; k--; } const t = (x - 1) / (x + 1), q = t * t; return k * .6931471805599453 + 2 * t * (1 + q * (1 / 3 + q * (1 / 5 + q * (1 / 7 + q / 9)))); };
L.pow = (a, b) => a <= 0 ? 0 : L.exp(b * L.log(a));
L.clamp = clamp; L.smooth = smooth;

// ---- luck that can be repeated ----
L.hash = (...a) => { let h = 2166136261; for (const v of a) { if (typeof v === 'number') h = Math.imul(h ^ (v | 0), 16777619); else for (let i = 0; i < v.length; i++) h = Math.imul(h ^ v.charCodeAt(i), 16777619); h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h ^= h >>> 12; } return h >>> 0; };
L.rng = seed => {
  let a = seed >>> 0;
  const r = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  r.int = n => Math.floor(r() * n); r.pick = l => l[Math.floor(r() * l.length)]; r.range = (lo, hi) => lo + r() * (hi - lo); r.chance = p => r() < p;
  r.by = (l, f) => { let s = 0; const w = l.map(x => { const v = Math.max(0, f(x)); s += v; return v; }); let t = r() * s; for (let i = 0; i < l.length; i++) if ((t -= w[i]) < 0) return l[i]; return l[l.length - 1]; };   // (picks more often what f likes more)
  return r;
};
// soft random hills (gradient noise). x and y are 0..1 around the world, and it closes at the back without a seam
L.noise = seed => {
  const r = L.rng(seed), p = new Uint8Array(512), X = new Float64Array(16), Y = new Float64Array(16);
  for (let i = 0; i < 256; i++) p[i] = i; for (let i = 255; i > 0; i--) { const j = r.int(i + 1), t = p[i]; p[i] = p[j]; p[j] = t; } for (let i = 0; i < 256; i++) p[256 + i] = p[i];
  for (let i = 0; i < 16; i++) { X[i] = cos(i * PI / 8) * 1.5; Y[i] = sin(i * PI / 8) * 1.5; }
  const f = (u, v, per) => {
    let i = Math.floor(u), j = Math.floor(v); const a = u - i, b = v - j, s = a * a * a * (a * (a * 6 - 15) + 10), t = b * b * b * (b * (b * 6 - 15) + 10); i %= per; if (i < 0) i += per; const i1 = (i + 1 === per ? 0 : i + 1) & 255; i &= 255; j &= 255;
    const A = p[i] + j, C = p[i1] + j, g0 = p[A] & 15, g1 = p[C] & 15, g2 = p[A + 1 & 511] & 15, g3 = p[C + 1 & 511] & 15, n0 = X[g0] * a + Y[g0] * b, n1 = X[g1] * (a - 1) + Y[g1] * b, n2 = X[g2] * a + Y[g2] * (b - 1), n3 = X[g3] * (a - 1) + Y[g3] * (b - 1), q = n0 + s * (n1 - n0);
    return q + t * (n2 + s * (n3 - n2) - q);
  };
  f.fbm = (x, y, per, oct, gain = .5) => { let s = 0, a = 1, n = 0; for (let o = 0; o < oct; o++) { s += a * f(x * per, y * per + o * 19.37, per); n += a; a *= gain; per *= 2; } return s / n * 1.5; };
  f.ridge = (x, y, per, oct) => { let s = 0, a = 1, n = 0; for (let o = 0; o < oct; o++) { let v = f(x * per, y * per + o * 23.71, per); v = 1 - (v < 0 ? -v : v) * 1.5; s += a * v * v; n += a; a *= .5; per *= 2; } return s / n; };
  return f;
};

L.BIOMES = ['sea', 'lake', 'ice', 'tundra', 'pine', 'leaf', 'meadow', 'savanna', 'desert', 'coldsand', 'jungle', 'scrub', 'swamp', 'rock', 'snow'];
const lat = L.lat = y => (128 - y - .5) / 128 * 75;   // degrees north (+) or south (-)
const NB = L.NB = [1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1], ND = [1, 1, 1, 1, 1.4142135, 1.4142135, 1.4142135, 1.4142135];   // the 8 neighbors and how far they are

// ---- a queue that always gives the lowest thing first ----
L.Heap = class { constructor(n) { this.k = new Float64Array(n); this.v = new Int32Array(n); this.n = 0; }
  push(k, v) { let i = this.n++; const K = this.k, V = this.v; while (i) { const p = i - 1 >> 1; if (K[p] <= k) break; K[i] = K[p]; V[i] = V[p]; i = p; } K[i] = k; V[i] = v; }
  pop() { const K = this.k, V = this.v, top = V[0], k = K[--this.n], v = V[this.n], n = this.n; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && K[c + 1] < K[c]) c++; if (K[c] >= k) break; K[i] = K[c]; V[i] = V[c]; i = c; } K[i] = k; V[i] = v; return top; } };

// Fill the land with water from the sea upwards: now every square knows how water gets out (lev = height of that water, down = next square).
const heap = new L.Heap(N * 2);
function flood(w) {
  const { h, water, lev, down, order } = w, seen = new Uint8Array(N); let n = 0; heap.n = 0;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const c = y * W + x; if (water[c] === 1) { seen[c] = 1; lev[c] = 0; if (water[c + 1] !== 1 || water[c - 1] !== 1 || water[c + W] !== 1 || water[c - W] !== 1 || water[c + W + 1] !== 1 || water[c + W - 1] !== 1 || water[c - W + 1] !== 1 || water[c - W - 1] !== 1) heap.push(0, c); } }
  while (heap.n) { const c = heap.pop(); if (water[c] !== 1) order[n++] = c; const l = lev[c] + .02; for (let i = 0; i < 8; i++) { const d = c + NB[i]; if (seen[d] || water[d] === 1) continue; seen[d] = 1; lev[d] = h[d] > l ? h[d] : l; heap.push(lev[d], d); } }
  w.n = n;
  for (let i = 0; i < n; i++) { const c = order[i]; let b = 0, bi = -1; for (let k = 0; k < 8; k++) { const d = c + NB[k], s = (lev[c] - lev[d]) / ND[k]; if (s > b) { b = s; bi = d; } } down[c] = bi; }
}
function collect(w, flux) { const { order, down, n } = w; for (let i = n - 1; i >= 0; i--) { const c = order[i]; if (down[c] >= 0) flux[down[c]] += flux[c]; } }

// ---- the raw land, before any painting: plates that push and pull, noise, and rain that carves valleys ----
L.SHAPES = ['continents', 'islands', 'one', 'inland'];
L.rawLand = (seed, o = {}) => {
  const S = L.hash(String(seed)), r = L.rng(L.hash(S, 'plates')), shape = o.shape || r.by(L.SHAPES, s => ({ continents: 5, islands: 2.2, one: 1.6, inland: 1.6 })[s]);
  const land = (o.land || { continents: r.range(29, 40), islands: r.range(17, 26), one: r.range(30, 42), inland: r.range(34, 46) }[shape]) / 100, n = 9 + r.int(6), P = [];
  for (let i = 0; i < n; i++) {
    let b = [0, 0], bd = -1; for (let t = 0; t < 10; t++) { const x = r() * W, y = 14 + r() * (H - 28); let d = 1e9; for (const p of P) { let dx = Math.abs(x - p.x); if (dx > W / 2) dx = W - dx; d = Math.min(d, dx * dx + (y - p.y) * (y - p.y)); } if (d > bd) { bd = d; b = [x, y]; } }
    const a = r() * 2 * PI, v = 1 + r() * 7, dry = r.chance(shape === 'islands' ? .4 : .55); P.push({ x: b[0], y: b[1], vx: cos(a) * v, vy: sin(a) * v, cm: Math.floor(v * 10) / 10, dry, base: dry ? .3 + r() * .55 : -.3 - r() * .55 });
  }
  const push = new Float64Array(n * n), half = new Float64Array(n * n);   // how hard two plates push together (+) or pull apart (-)
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j) { const p = P[i], q = P[j]; let dx = q.x - p.x; if (dx > W / 2) dx -= W; else if (dx < -W / 2) dx += W; const dy = q.y - p.y, d = Math.sqrt(dx * dx + dy * dy); half[i * n + j] = .5 / d; push[i * n + j] = ((p.vx - q.vx) * dx + (p.vy - q.vy) * dy) / d / 7 * (p.dry && q.dry ? 1 : p.dry || q.dry ? .9 : .6); }
  const A = L.noise(L.hash(S, 'a')), C = L.noise(L.hash(S, 'c')), D = L.noise(L.hash(S, 'd')), per = shape === 'islands' ? 8 : shape === 'one' ? 3 : 4 + r.int(2), pw = { continents: .55, islands: .3, one: .3, inland: .35 }[shape];
  const e = new Float32Array(N), upA = new Float32Array(N), rift = new Float32Array(N), edge = new Float32Array(N), plate = new Uint8Array(N), mate = new Uint8Array(N), dist = new Float64Array(n), cx = W * r.range(.42, .58), cy = H * r.range(.42, .58);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = y * W + x, u = x / W, v = y / W, wx = x + 26 * A.fbm(u, v, 6, 4), wy = y + 26 * A.fbm(u, v + 3, 6, 4); let best = 1e9, bi = 0;
    for (let k = 0; k < n; k++) { let dx = wx - P[k].x; if (dx > W / 2) dx -= W; else if (dx < -W / 2) dx += W; const dy = wy - P[k].y, d = dist[k] = dx * dx + dy * dy; if (d < best) { best = d; bi = k; } }
    let up = 0, ri = 0, sw = 1, sb = P[bi].base, top = 0, mi = bi;
    for (let k = 0; k < n; k++) if (k !== bi) { const q = (dist[k] - best) * half[bi * n + k]; if (q < 32) { const t = 1 - q / 32; sb += P[k].base * t * t; sw += t * t; const f = push[bi * n + k], s = q < 24 ? smooth(1 - q / 24) : 0; if (f > 0) up += f * s; else if (q < 11) ri -= f * smooth(1 - q / 11); if (s * (f < 0 ? -f : f) > top) { top = s * (f < 0 ? -f : f); mi = k; } } }
    let v0 = pw * sb / sw + .95 * C.fbm(u, v, per, 6, .52);
    if (shape === 'one') { const dx = (x - cx) / 150, dy = (y - cy) / 82; v0 += 1.15 - 1.25 * Math.sqrt(dx * dx + dy * dy); } else if (shape === 'inland') { const dx = (x - cx) / 150, dy = (y - cy) / 80, q = Math.sqrt(dx * dx + dy * dy); v0 += q < 1 ? -.75 + 1.3 * q : .55 - 1.5 * (q - 1); }
    const rid = D.ridge(u, v, 14, 5); up = up > 1.25 ? 1.25 : up; v0 += .34 * up * (.3 + .7 * rid) - .16 * ri;
    const side = Math.min(x, W - 1 - x), pole = Math.min(y, H - 1 - y), wob = clamp(1 + 1.1 * C.fbm(u, v + 5, 7, 4), .35, 1.8), fall = 2.7 * smooth(1 - side / (50 * wob)) + 2 * smooth(1 - pole / (34 * wob)) + (side < 5 || pole < 5 ? 6 : 0); edge[c] = fall; v0 -= fall;
    e[c] = v0; upA[c] = up * (.22 + .78 * rid); rift[c] = ri; plate[c] = bi; mate[c] = mi;
  }
  const sorted = Float32Array.from(e).sort(), sea = sorted[Math.floor((1 - land) * N)], h = new Float32Array(N), cause = new Uint8Array(N);   // cause of a mountain: 1 two lands crash, 2 sea floor dives under, 3 old and worn, 4 hot spot, 5 island arc, 6 rift, 7 painted by hand
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = y * W + x, a = e[c] - sea, u = x / W, v = y / W; if (a <= 0) { h[c] = Math.max(-6000, Math.min(a + edge[c], -.3 * Math.min(1, edge[c]), 0) * 4200 - 12); continue; }
    const ramp = Math.min(1, a / .09), hill = A.fbm(u, v + 7, 20, 5), worn = smooth((A.fbm(u, v + 9, 6, 3) - .14) / .4), m = upA[c], pq = P[plate[c]].dry + P[mate[c]].dry;
    const M = 6200 * m * ramp, O = 2300 * worn * D.ridge(u, v + 2, 18, 4) * ramp; h[c] = 12 + 420 * Math.min(1.4, a) + 620 * Math.max(0, hill) * ramp + Math.max(M, O) + .3 * Math.min(M, O) - 420 * rift[c] * ramp;
    cause[c] = M > 700 && M >= O ? (pq === 2 ? 1 : pq === 1 ? 2 : 5) : O > 600 ? 3 : rift[c] > .35 ? 6 : 0;
  }
  // hot spots: a hole in the deep heat, and the plate above it slides along. That makes a row of volcano islands
  const spots = []; for (let k = 1 + r.int(3); k > 0; k--) { let x = 60 + r() * (W - 120), y = 40 + r() * (H - 80); const p = P[plate[Math.floor(y) * W + Math.floor(x)]], l = Math.sqrt(p.vx * p.vx + p.vy * p.vy), row = []; for (let j = 0, m = 4 + r.int(4); j < m; j++) { if (x < 14 || x > W - 14 || y < 14 || y > H - 14) break; const R = (3.6 - j * .3) * r.range(.8, 1.2), top = (2900 - j * 330) * r.range(.7, 1.1); for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) { const xx = Math.floor(x) + dx, yy = Math.floor(y) + dy, c = yy * W + xx, d = Math.sqrt(dx * dx + dy * dy) + 1.6 * D.fbm(xx / W, yy / W, 60, 2), z = top * (1 - d / R); if (z > 30 && z > h[c]) { h[c] = z; cause[c] = 4; } } row.push(Math.floor(y) * W + Math.floor(x)); const st = r.range(8, 13); x += p.vx / l * st + r.range(-2, 2); y += p.vy / l * st + r.range(-2, 2); } if (row.length > 2) spots.push(row); }
  const w = { seed: String(seed), S, shape, land, plates: P, spots, h, plate, mate, cause, water: new Uint8Array(N), lev: new Float32Array(N), down: new Int32Array(N).fill(-1), order: new Int32Array(N), n: 0 };
  sea1(w); const flux = new Float32Array(N);
  for (let t = 0; t < 4; t++) {   // rain runs down, and more water cuts deeper
    flood(w); flux.fill(1); collect(w, flux); const { lev, down, order, water } = w;
    for (let i = 0; i < w.n; i++) { const c = order[i]; if (lev[c] - h[c] > 16) continue; const d = down[c], hd = water[d] === 1 ? 0 : Math.max(h[d], lev[d]), F = .035 * Math.sqrt(flux[c]); let z = (lev[c] + F * hd) / (1 + F); if (z - hd > 1100) z = hd + 1100 + (z - hd - 1100) * .4; h[c] = z < hd + .05 ? hd + .05 : z; }
  }
  return w;
};
// which water is the sea? Everything below zero that the edge of the map can reach. Tiny specks of land vanish.
function sea1(w) {
  const { h, water } = w, st = new Int32Array(N); let n = 1; water.fill(0); water[0] = 1; st[0] = 0;
  while (n) { const c = st[--n], x = c % W, y = (c - x) / W, t = [x ? c - 1 : c + W - 1, x < W - 1 ? c + 1 : c - W + 1, y ? c - W : -1, y < H - 1 ? c + W : -1]; for (const d of t) if (d >= 0 && !water[d] && h[d] <= 0) { water[d] = 1; st[n++] = d; } }
  const { id, list } = L.groups(c => water[c] !== 1, true); for (let c = 0; c < N; c++) if (id[c] >= 0 && list[id[c]].n < 4) { h[c] = -30; water[c] = 1; } else if (id[c] >= 0 && h[c] < -60) h[c] = -60;
}
// find groups of squares that belong together
L.groups = (test, eight) => {
  const id = new Int16Array(N).fill(-1), list = [], st = new Int32Array(N), k = eight ? 8 : 4;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const s = y * W + x; if (id[s] >= 0 || !test(s)) continue; const g = { n: 0, x: 0, y: 0, first: s }, me = list.length; if (me > 32000) return { id, list }; let n = 1; st[0] = s; id[s] = me; while (n) { const c = st[--n], cx = c % W, cy = (c - cx) / W; g.n++; g.x += cx; g.y += cy; if (cx < 1 || cy < 1 || cx > W - 2 || cy > H - 2) continue; for (let i = 0; i < k; i++) { const d = c + NB[i]; if (id[d] < 0 && test(d)) { id[d] = me; st[n++] = d; } } } g.x /= g.n; g.y /= g.n; list.push(g); }
  return { id, list };
};

// ---- painting: a list of strokes [tool, size, x, y, x, y, …] in squares ----
L.TOOLS = ['land', 'water', 'peak', 'flat', 'warm', 'cold', 'wet', 'dry'];
L.paint = (w, strokes) => {
  const { h, cause } = w, Z = L.noise(L.hash(w.S, 'paint')), dT = w.dT = new Float32Array(N), dP = w.dP = new Float32Array(N);
  for (const s of strokes) {
    const tool = s[0], R = clamp(+s[1] || 3, 1, 40), part = new Float32Array(N); let any = false;
    for (let i = 2; i + 1 < s.length; i += 2) { const x0 = i > 2 ? s[i - 2] : s[i], y0 = i > 2 ? s[i - 1] : s[i + 1], x1 = s[i], y1 = s[i + 1], l = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0)), k = Math.min(400, Math.max(1, Math.floor(l / (R * .35)))); if (!(l < 2000)) continue;
      for (let j = 0; j <= k; j++) { const px = x0 + (x1 - x0) * j / k, py = y0 + (y1 - y0) * j / k; for (let y = Math.max(5, Math.floor(py - R)); y <= Math.min(H - 6, py + R); y++) for (let x = Math.max(5, Math.floor(px - R)); x <= Math.min(W - 6, px + R); x++) { const q = 1 - Math.sqrt((x + .5 - px) * (x + .5 - px) + (y + .5 - py) * (y + .5 - py)) / R, c = y * W + x; if (q > part[c]) { part[c] = q; any = true; } } } }
    if (any) for (let c = 0; c < N; c++) { const q = part[c]; if (!q) continue; const u = (c % W) / W, v = Math.floor(c / W) / W, z = Z.fbm(u, v, 40, 3), t = smooth(q * 1.6), on = q + z * .3 > .18;
      if (tool === 'land') { if (on && h[c] < 25) h[c] = 25 + 160 * q * (1 + z); } else if (tool === 'water') { if (on) h[c] = Math.min(h[c], -25 - 260 * q); } else if (tool === 'peak') { if (h[c] < 0 && !on) continue; h[c] = Math.max(0, h[c]) + t * (500 + 3400 * Z.ridge(u, v, 26, 4)); if (h[c] > 8200) h[c] = 8200; cause[c] = 7; } else if (tool === 'flat') { if (h[c] > 0) { h[c] += (90 + 60 * z - h[c]) * t * .9; if (t > .5) cause[c] = 0; } }
      else if (tool === 'warm' || tool === 'cold') dT[c] += (tool === 'warm' ? 9 : -9) * t; else if (tool === 'wet' || tool === 'dry') dP[c] += (tool === 'wet' ? 1 : -1) * t; }
  }
};

// ---- weather, lakes, rivers and plants ----
L.finishLand = (w, o = {}) => {
  sea1(w); flood(w); const { h, water, lev, down, order, cause } = w, S = w.S, B1 = L.noise(L.hash(S, 'b1')), r = L.rng(L.hash(S, 'water')), dT = w.dT || new Float32Array(N), dP = w.dP || new Float32Array(N);
  // warmth: hot in the middle of the world, cold at the top and bottom, and 6 degrees less for every 1,000 m up
  const T = w.temp = new Float32Array(N), warm = +o.warm || 0, belt = new Float32Array(N); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = y * W + x, a = belt[c] = Math.min(75, Math.abs(lat(y) + 17 * B1.fbm(x / W, y / W + 8, 5, 4))); T[c] = 28.5 + warm - 47 * L.pow(a / 75, 1.7) - (water[c] !== 1 ? lev[c] * .006 : 0) + 2.5 * B1.fbm(x / W, y / W, 14, 3) + dT[c]; }
  // rain: the wind takes water from the sea and drops it where it has to climb. Behind the mountains it's dry
  const sweep = dir => { const R = new Float32Array(N); let m = new Float32Array(H).fill(.4), k = new Float32Array(H); for (let s = 0; s < W * 1.5; s++) { const x = dir > 0 ? s % W : W - 1 - s % W, px = dir > 0 ? (x ? x - 1 : W - 1) : (x < W - 1 ? x + 1 : 0); for (let y = 0; y < H; y++) { const c = y * W + x, a = Math.abs(lat(y)); let q = .74 * m[y] + .13 * m[y ? y - 1 : 0] + .13 * m[y < H - 1 ? y + 1 : y]; const cap = .16 + .84 * L.smooth((T[c] + 12) / 42); if (water[c] === 1) { if (q < cap) q += (cap - q) * .075; R[c] = q * .03; } else { const up = Math.max(0, Math.max(0, h[c]) - Math.max(0, h[y * W + px])) / 1000; let z = q * (.026 + .3 * Math.min(1.6, up) + (a < 17 ? .03 * (1 - a / 17) : 0)); if (q > cap) z += (q - cap) * .25; if (z > q * .7) z = q * .7; q -= z * .6; R[c] = z; } k[y] = q; } const t = m; m = k; k = t; } return R; };
  const east = sweep(-1), west = sweep(1), P = w.rain = new Float32Array(N), wind = w.wind = new Int8Array(H); let sum = 0, cnt = 0;
  for (let y = 0; y < H; y++) { const a = Math.abs(lat(y)); wind[y] = a < 27 || a > 59 ? -1 : 1; for (let x = 0; x < W; x++) { const c = y * W + x; const b = belt[c], w1 = b < 31 ? smooth((31 - b) / 8) : b > 58 ? smooth((b - 56) / 6) : 0, dry = b < 27 ? 1.4 - .8 * smooth(b / 25) : b < 50 ? .6 + .65 * smooth((b - 29) / 18) : 1.25 - .5 * smooth((b - 52) / 20); P[c] = (east[c] * w1 + west[c] * (1 - w1)) * dry * (1 + .45 * B1.fbm(x / W, y / W + 4, 12, 3)); if (water[c] !== 1) { sum += P[c]; cnt++; } } }
  const Q = new Float32Array(N); for (let t = 0; t < 2; t++) { const a = t ? Q : P, b = t ? P : Q; for (let c = W + 1; c < N - W - 1; c++) b[c] = (a[c] * 4 + (a[c - 1] + a[c + 1] + a[c - W] + a[c + W]) * 2 + a[c - W - 1] + a[c - W + 1] + a[c + W - 1] + a[c + W + 1]) / 16; }
  const mm = 960 * (1 + (+o.wet || 0)) / Math.max(1e-9, sum / Math.max(1, cnt)); for (let c = 0; c < N; c++) { let p = Math.min(4300, P[c] * mm); p = dP[c] > 0 ? p + dP[c] * 1300 : p * Math.max(.04, 1 + dP[c]); P[c] = p; }
  const thirst = c => 200 + 42 * Math.max(0, T[c]);
  // lakes: hollows that the water can't leave before they are full. Small ones get filled with earth
  let { id: lakeId, list } = L.groups(c => water[c] !== 1 && lev[c] - h[c] > 2, true);
  for (const g of list) { g.deep = 0; g.lev = 1e9; } for (let c = 0; c < N; c++) if (lakeId[c] >= 0) { const g = list[lakeId[c]], d = lev[c] - h[c]; if (d > g.deep) g.deep = d; if (lev[c] < g.lev) g.lev = lev[c]; }
  for (const g of list) g.wet = 0; for (let c = 0; c < N; c++) if (lakeId[c] >= 0) list[lakeId[c]].wet += P[c] / thirst(c); let salty = 0;
  const keep = list.filter(g => g.n >= 4 && g.deep >= 9 && g.n < 170).sort((a, b) => b.n * Math.sqrt(b.deep) - a.n * Math.sqrt(a.deep) || a.first - b.first).filter(g => g.wet / g.n > .4 || g.n < 34 && salty++ < 3).slice(0, 20), idx = new Map(keep.map((g, i) => [g, i])), at = list.map(g => idx.has(g) ? idx.get(g) : -1), lake = w.lake = new Int16Array(N).fill(-1);
  for (let c = 0; c < N; c++) if (water[c] !== 1) { const l = lakeId[c] >= 0 ? at[lakeId[c]] : -1; if (l >= 0) { water[c] = 2; lake[c] = l; } h[c] = lev[c]; }
  // how much water runs where (m³ per second). Lakes in dry places lose it all to the sun and turn salty
  const flux = w.flux = new Float32Array(N), lakes = w.lakes = keep.map((g, i) => ({ id: i, n: g.n, x: g.x, y: g.y, deep: Math.floor(Math.min(g.deep, 1600)), h: g.lev, salt: false, q: 0, need: 0 })); for (let c = 0; c < N; c++) if (lake[c] >= 0) lakes[lake[c]].need += thirst(c) * .079;
  for (let t = 0; t < 3; t++) { for (let i = 0; i < w.n; i++) { const c = order[i]; flux[c] = P[c] * .079 * clamp(P[c] / thirst(c) * .55, .04, .75); } for (const l of lakes) l.q = 0; for (let i = w.n - 1; i >= 0; i--) { const c = order[i], d = down[c], l = lake[c]; if (l >= 0) { if (flux[c] > lakes[l].q) lakes[l].q = flux[c]; if (lakes[l].salt && lake[d] !== l) continue; } if (d >= 0 && water[d] !== 1) flux[d] += flux[c]; } for (const l of lakes) if (l.q < l.need * .55) l.salt = true; }
  const fs = []; for (let i = 0; i < w.n; i++) if (!water[order[i]]) fs.push(flux[order[i]]); fs.sort((a, b) => b - a); const min = w.min = Math.max(90, fs[Math.floor(fs.length * .042)] || 90), river = w.river = new Int16Array(N).fill(-1), main = new Int32Array(N).fill(-1), isR = c => !water[c] && flux[c] >= min;
  for (let i = 0; i < w.n; i++) { const c = order[i], d = down[c]; if (isR(c) && d >= 0 && isR(d) && (main[d] < 0 || flux[c] > flux[main[d]] || flux[c] === flux[main[d]] && c < main[d])) main[d] = c; }
  const ends = []; for (let i = 0; i < w.n; i++) { const c = order[i], d = down[c]; if (isR(c) && (!isR(d) || main[d] !== c)) ends.push(c); } ends.sort((a, b) => flux[b] - flux[a] || a - b);
  w.rivers = ends.slice(0, 32000).map((c, id) => { const cells = [], m = down[c], q = flux[c]; for (let k = c; k >= 0; k = main[k]) { cells.push(k); river[k] = id; } cells.reverse(); let km = 0; for (let i = 1; i < cells.length; i++) { const d = Math.abs(cells[i] - cells[i - 1]); km += d === 1 || d === W ? L.KM : L.KM * 1.4142; } return { id, cells, q, km: Math.floor(km * 1.15), end: m, into: -1, from: -1 }; });
  for (const v of w.rivers) { if (water[v.end]) v.kind = water[v.end] === 1 ? 'sea' : 'lake'; else { v.kind = 'river'; v.into = river[v.end]; } if (v.kind === 'lake') v.into = lake[v.end]; for (let i = 0; i < 8; i++) { const d = v.cells[0] + NB[i]; if (lake[d] >= 0 && down[d] === v.cells[0]) v.from = lake[d]; } }
  // plants: what grows depends on warmth and water
  const bio = w.biome = new Uint8Array(N); for (let c = 0; c < N; c++) { if (water[c]) { bio[c] = water[c] - 1; continue; } bio[c] = L.plant(T[c], P[c], h[c]); if (h[c] < 45 && T[c] > 3 && P[c] / thirst(c) > .95 && bio[c] !== 2 && (flux[c] > min * .5 || B1.fbm((c % W) / W, Math.floor(c / W) / W, 30, 2) > .38)) bio[c] = 12; }
  regions(w, r); return w;
};
L.plant = (t, p, h) => { const q = p / (200 + 42 * Math.max(0, t)); if (t < -9) return h > 2200 ? 14 : 2; if (h > 2700 && t < -2) return 14; if (h > 2300 || h > 1700 && t < 2) return 13; if (t < -1) return 3; if (q < .13) return t > 12 ? 8 : 9; if (q < .4) return t > 17 ? 7 : 6; if (q < .68) return t > 14 ? 11 : t > 4 ? 6 : 4; return t > 21 && q > 1 ? 10 : t < 4.5 ? 4 : 5; };

// ---- things that will get a name: lands, seas, mountains, forests, deserts, volcanoes ----
function regions(w, r) {
  const { h, water, biome, cause } = w, tidy = (g, min, max) => { const pick = g.list.map((v, i) => ({ v, i })).filter(o => o.v.n >= min).sort((a, b) => b.v.n - a.v.n || a.i - b.i).slice(0, max), map = new Int16Array(g.list.length).fill(-1); pick.forEach((o, i) => map[o.i] = i); for (let c = 0; c < N; c++) if (g.id[c] >= 0) g.id[c] = map[g.id[c]]; const list = pick.map((o, i) => ({ id: i, n: o.v.n, x: o.v.x, y: o.v.y, c: -1, d: 1e9 })); for (let c = 0; c < N; c++) { const g1 = g.id[c]; if (g1 < 0) continue; const o = list[g1], dx = c % W - o.x, dy = Math.floor(c / W) - o.y, d = dx * dx + dy * dy; if (d < o.d) { o.d = d; o.c = c; } } for (const o of list) delete o.d; return { id: g.id, list }; };
  let g = tidy(L.groups(c => water[c] !== 1, true), 1, 30000); w.landId = g.id; w.lands = g.list; for (const l of g.list) l.big = l.n > 2600;
  g = tidy(L.groups(c => !water[c] && h[c] > 1350, true), 12, 60); w.rangeId = g.id; w.ranges = g.list;
  for (const m of g.list) { m.top = m.c; m.why = [0, 0, 0, 0, 0, 0, 0, 0]; } for (let c = 0; c < N; c++) { const k = g.id[c]; if (k < 0) continue; const m = g.list[k]; if (h[c] > h[m.top]) m.top = c; m.why[cause[c]]++; } for (const m of g.list) { m.cause = 0; for (let i = 1; i < 8; i++) if (m.why[i] > m.why[m.cause] || !m.cause) m.cause = i; delete m.why; m.h = Math.floor(h[m.top]); m.a = w.plate[m.top]; m.b = w.mate[m.top]; }
  g = tidy(L.groups(c => biome[c] === 4 || biome[c] === 5 || biome[c] === 10), 60, 26); w.woodId = g.id; w.woods = g.list; g = tidy(L.groups(c => biome[c] === 8 || biome[c] === 9), 40, 14); w.sandId = g.id; w.sands = g.list; for (const o of w.woods) o.b = biome[o.c]; for (const o of w.sands) o.b = biome[o.c];
  // volcanoes: single high tops where the sea floor dives under, in island arcs, on hot spots and in rifts
  const v = []; for (const row of w.spots) if (!water[row[0]] && cause[row[0]] === 4) v.push(row[0]); const tops = []; for (let c = W; c < N - W; c++) if (!water[c] && (cause[c] === 2 || cause[c] === 5 || cause[c] === 6) && h[c] > (cause[c] === 2 ? 1500 : 500)) { let top = true; for (let i = 0; i < 8; i++) if (h[c + NB[i]] >= h[c]) top = false; if (top) tops.push(c); }
  for (let t = 0, k = 3 + r.int(5); t < 60 && k && tops.length; t++) { const c = r.pick(tops); if (v.every(d => { const dx = c % W - d % W, dy = Math.floor(c / W) - Math.floor(d / W); return dx * dx + dy * dy > 200; })) { v.push(c); k--; } } w.fires = v.map((c, id) => ({ id, c, h: Math.floor(h[c]), cause: cause[c], live: r.chance(.6) }));
  // seas: far from every coast sits the middle of an ocean, and every square of water belongs to the nearest middle
  const far = new Int16Array(N).fill(-1), q = new Int32Array(N); let a = 0, b = 0; for (let c = 0; c < N; c++) if (water[c] !== 1) { far[c] = 0; q[b++] = c; } const step = (c, f) => { const x = c % W; f(x ? c - 1 : c + W - 1); f(x < W - 1 ? c + 1 : c - W + 1); if (c >= W) f(c - W); if (c < N - W) f(c + W); };
  while (a < b) { const c = q[a++]; step(c, d => { if (far[d] < 0) { far[d] = far[c] + 1; q[b++] = d; } }); } w.far = far;
  const cand = []; for (let y = 12; y < H - 12; y += 3) for (let x = 0; x < W; x += 3) { const c = y * W + x; if (water[c] === 1 && far[c] > 5) cand.push(c); } cand.sort((p, s) => far[s] - far[p] || p - s); const mid = []; for (const c of cand) { if (mid.length > 13) break; if (mid.every(d => { let dx = Math.abs(c % W - d % W); if (dx > W / 2) dx = W - dx; const dy = Math.floor(c / W) - Math.floor(d / W), need = Math.max(38, (far[c] + far[d]) * 1.25); return dx * dx + dy * dy > need * need; })) mid.push(c); }
  const sea = w.seaId = new Int8Array(N).fill(-1); a = b = 0; mid.forEach((c, i) => { sea[c] = i; q[b++] = c; }); while (a < b) { const c = q[a++]; step(c, d => { if (water[d] === 1 && sea[d] < 0) { sea[d] = sea[c]; q[b++] = d; } }); } w.seas = mid.map((c, id) => ({ id, c, n: 0, x: c % W, y: Math.floor(c / W), big: false })); for (let c = 0; c < N; c++) if (sea[c] >= 0) w.seas[sea[c]].n++; for (const s of w.seas) s.big = s.n > 9000;
}
if (typeof module !== 'undefined') module.exports = L;
})(typeof globalThis !== 'undefined' ? globalThis : self);
