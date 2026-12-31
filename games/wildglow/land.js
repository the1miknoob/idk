'use strict';
// Wildglow, part 2: the ground. 12 kinds of land, rivers, caves in three layers, trees, ruins, villages, boss places.
// A chunk depends only on the seed and its place, never on the order in which you walk.
(root => {
  const WG = root.WG, { CH, H, SEA, ID, hash, rand, rng, cell } = WG;
  const CS = 152;   // every land is about this wide and has one old lamp (its "heart") in the middle
  // ✏️ EDIT: names and map colors of the lands
  WG.LANDS = [['glade', 'Meadow', '#7ccb52'], ['woods', 'Tall woods', '#3f9a58'], ['rose', 'Blossom hills', '#ff9ec4'], ['pine', 'Pine slopes', '#2f8577'], ['shore', 'Palm shore', '#f1dda3'], ['dunes', 'Dunes', '#ecc97a'], ['marsh', 'Marsh', '#96a94c'], ['canyon', 'Red canyon', '#cf7348'], ['snow', 'Snow fields', '#e8f1ff'], ['hollow', 'Mushroom hollow', '#a583d8'], ['peaks', 'Pale peaks', '#c3cde4'], ['ashes', 'Ash land', '#6f6a78']].map(([key, name, color], i) => ({ i, key, name, color }));
  const K = Object.fromEntries(WG.LANDS.map(l => [l.key, l.i])), BOSS = { [K.marsh]: 'mumble', [K.canyon]: 'grindle', [K.peaks]: 'owl', [K.ashes]: 'kiln', [K.hollow]: 'hush' };
  const DIR8 = [[1, 0], [.7071, .7071], [0, 1], [-.7071, .7071], [-1, 0], [-.7071, -.7071], [0, -1], [.7071, -.7071]];
  const sm = (a, b, v) => { v = (v - a) / (b - a); v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); };
  const key = WG.ckey = (cx, cz) => (cx + 32768) * 65536 + cz + 32768;
  const TOP = ['grass', 'fern', 'mint', 'fern', 'grass', 'sand', 'bog', 'redsand', 'snowy', 'spore', 'pale', 'ash'].map(k => ID[k]), UNDER = ['dirt', 'dirt', 'dirt', 'dirt', 'sand', 'sand', 'mud', 'redrock', 'dirt', 'dirt', 'pale', 'ash'].map(k => ID[k]);
  const PLANTS = [['tuft', 30, 'redbell', 4, 'sunny', 5, 'bluebud', 3, 'berry', 3, 'grain', 2], ['ferny', 24, 'tuft', 8, 'shroom', 3, 'berry', 2, 'root', 2, 'snowdrop', 2], ['tuft', 16, 'redbell', 6, 'snowdrop', 7, 'bean', 2, 'berry', 2, 'fluff', 1], ['ferny', 14, 'tuft', 6, 'shroom', 3, 'snowdrop', 3, 'root', 1], ['tuft', 12, 'sunny', 4, 'fluff', 3, 'melon', 1, 'reed', 4], ['dry', 5, 'spike', 3, 'pepper', 1], ['tuft', 14, 'reed', 10, 'shroom', 3, 'melon', 1, 'bluebud', 3, 'glowcap', 1], ['dry', 6, 'spike', 2, 'pepper', 1], ['snowdrop', 2, 'dry', 1, 'berry', 1], ['tuft', 8, 'shroom', 8, 'glowcap', 5, 'root', 1], ['snowdrop', 2, 'shard', 1], ['dry', 4, 'pepper', 1]].map(l => { const o = []; for (let i = 0; i < l.length; i += 2) for (let k = 0; k < l[i + 1]; k++) o.push(ID[l[i]]); return o; });
  const PLENTY = [46, 40, 40, 22, 16, 7, 34, 7, 6, 30, 5, 5], TREES = [.17, .8, .4, .6, .3, .05, .34, .05, .14, .5, .1, .18];
  const ORES = [['coal', 15, 24, 100, 8], ['copper', 11, 26, 70, 6], ['zap', 5, 16, 40, 5], ['iron', 9, 10, 38, 5], ['amber', 6, 8, 44, 4], ['crystal', 4, 3, 18, 4], ['star', 3, 2, 13, 3]].map(o => [ID[o[0]], ...o.slice(1)]);

  WG.Land = class {
    constructor(seed) {
      this.seed = seed >>> 0; const s = this.seed; this.a = new WG.Noise(hash(s, 1)); this.b = new WG.Noise(hash(s, 2)); this.c = new WG.Noise(hash(s, 3));
      this.cells = new Map(); this.colsC = new Map(); this.feat = new Map(); this.orders = new Map();
    }
    // which land lies where: blocks of 4×3 lands hold all 12 kinds, the friendly ones close to the start
    kindOf(i, j) {
      const si = Math.floor((i + 2) / 4), sj = Math.floor((j + 1) / 3), k = si + ',' + sj; let o = this.orders.get(k);
      if (!o) {
        const r = rng(hash(this.seed, 77, si, sj)), mixUp = l => { for (let n = l.length - 1; n > 0; n--) { const m = r.int(n + 1), t = l[n]; l[n] = l[m]; l[m] = t; } return l; };
        if (si || sj) o = mixUp([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
        else { o = []; const put = (at, l) => at.forEach((p, n) => { o[p] = l[n]; }); o[6] = 0; put([5, 7, 2, 10], mixUp([1, 2, 3, 4])); put([1, 3, 9, 11], mixUp([5, 6, 7, 8])); put([0, 4, 8], mixUp([9, 10, 11])); }
        this.orders.set(k, o);
      }
      return o[i + 2 - 4 * si + 4 * (j + 1 - 3 * sj)];
    }
    cell(i, j) {
      const k = key(i, j); let c = this.cells.get(k); if (c) return c;
      const s = this.seed, home = !i && !j, x = Math.round(i * CS + (home ? 0 : (rand(s, i, j, 5) - .5) * 32)), z = Math.round(j * CS + (home ? 0 : (rand(s, i, j, 6) - .5) * 32));
      c = { i, j, x, z, kind: this.kindOf(i, j), list: null }; this.cells.set(k, c); return c;
    }
    // the places of a land: its old lamp, a village or a boss, ruins
    places(i, j) {
      const c = this.cell(i, j); if (c.list) return c.list; const s = this.seed, d0 = hash(s, i, j, 9) & 7, out = [];
      const add = (t, n, dist, r, v) => { const d = DIR8[(d0 + n) & 7], x = Math.round(c.x + d[0] * dist), z = Math.round(c.z + d[1] * dist), y = Math.max(SEA + 2, Math.round(this.raw(x, z))); out.push({ id: i + ',' + j + ',' + out.length, t, x, y: Math.min(y, 96), z, r, v, land: c.kind, i, j, h: hash(s, x, z, 13) }); };
      add('heart', 0, 0, i || j ? 7 : 12, 0);
      const boss = BOSS[c.kind], town = !boss && (rand(s, i, j, 21) < .55 || (i === 0 && j === 0) || [1, 5, 8].includes(c.kind) && rand(s, i, j, 22) < .6);
      if (boss) add('boss', 0, 42, 15, boss); else if (town) add('town', 0, 42, 16, 0);
      const kinds = ['tower', 'house', 'ring', 'vault'], f = hash(s, i, j, 23); add('ruin', 3, 41, 5, kinds[f & 3]); if (rand(s, i, j, 24) < .75 || !town && !boss) add('ruin', 5, 43, 5, kinds[(f >>> 2 & 1) + (f & 3) + 1 & 3]);
      return c.list = out;
    }
    // how high the ground would be without any places on it
    raw(x, z, out) {
      const a = this.a, b = this.b, wx = x + a.n2(x / 63 + 9, z / 63) * 20 + b.n2(x / 21, z / 21 + 5) * 4, wz = z + b.n2(x / 63, z / 63 + 7) * 20 + a.n2(x / 21 + 3, z / 21) * 4, ci = Math.round(wx / CS), cj = Math.round(wz / CS);
      const D = this._d || (this._d = new Float64Array(9)), Q = this._q || (this._q = []); let d1 = 1e9, best = null, n = 0;
      for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) { const c = this.cell(i, j), d = Math.sqrt((wx - c.x) * (wx - c.x) + (wz - c.z) * (wz - c.z)); D[n] = d; Q[n++] = c; if (d < d1) { d1 = d; best = c; } }
      let hs = 0, ws = 0; const n1 = a.fbm(x / 92, z / 92, 3), n2 = b.n2(x / 31, z / 31);
      for (let k = 0; k < 9; k++) { const q = 1 - (D[k] - d1) / 26; if (q <= 0) continue; const w = q * q; hs += w * this.height(Q[k].kind, x, z, n1, n2); ws += w; }
      let h = hs / ws; const rv = Math.abs(a.n2(x / 235 + 40, z / 235) + b.n2(x / 70, z / 70) * .13), k = sm(.022, .12, rv), kd = best.kind; let river = 0;
      if (kd !== K.shore) { const bed = SEA - 3.6 + n2 * .8; if (h > bed) h = bed + (h - bed) * k; if (rv < .05) river = 1; }
      if (out) { out.kind = kd; out.river = river; out.n2 = n2; out.edge = d1; }
      return h;
    }
    height(kind, x, z, n1, n2) {
      const a = this.a, b = this.b;
      switch (kind) {
        case 0: return 57 + n1 * 6 + n2 * 1.6;
        case 1: return 59 + n1 * 9 + n2 * 2.4;
        case 2: return 62 + n1 * 15 + n2 * 2;
        case 3: return 65 + n1 * 17 + n2 * 3.4;
        case 4: return 50.4 + b.fbm(x / 47, z / 47, 2) * 6;
        case 5: { const r = 1 - Math.abs(a.n2(x / 44 + n2 * .3, z / 74)); return 55 + n1 * 5 + r * r * 9; }
        case 6: return 50.7 + b.n2(x / 19, z / 19) * 1.9 + n1 * 1.6;
        case 7: { const m = b.fbm(x / 74 + 20, z / 74, 2), t = Math.max(0, Math.min(2.999, (m + .02) * 7.5)), f = Math.floor(t); return 55 + n1 * 5 + n2 + 9 * (f + sm(.55, 1, t - f)); }
        case 8: return 61 + n1 * 9 + n2 * 1.6;
        case 9: return 57 + n1 * 8 + n2 * 2.6;
        case 10: { const r = 1 - Math.abs(a.n2(x / 88 + 5, z / 88)); return 60 + r * r * r * 46 + n2 * 5; }
        default: { const r = Math.abs(b.n2(x / 27, z / 27)); return 58 + n1 * 7 + r * 5; }
      }
    }
    // the 16×16 columns of a chunk: height, land, what may not be hollow
    cols(cx, cz) {
      const k = key(cx, cz); let c = this.colsC.get(k); if (c) return c;
      if (this.colsC.size > 1500) { let n = 500; for (const q of this.colsC.keys()) { this.colsC.delete(q); this.feat.delete(q); if (!--n) break; } }
      const h = new Float32Array(256), land = new Uint8Array(256), safe = new Uint8Array(256), nn = new Float32Array(256), o = {}, near = this.near(cx, cz); let max = 0;
      for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
        const X = cx * 16 + x, Z = cz * 16 + z, i = z << 4 | x; let v = this.raw(X, Z, o), sf = 0;
        for (const p of near) { const dx = X - p.x, dz = Z - p.z, d = Math.sqrt(dx * dx + dz * dz); if (d < p.r + 11) { const t = sm(p.r, p.r + 10, d); v = p.y + (v - p.y) * t; if (d < p.r + 3) sf = p.v === 'hush' || p.v === 'vault' ? 2 : 1; } }
        h[i] = v < 4 ? 4 : v > 118 ? 118 : v; land[i] = o.kind; nn[i] = o.n2; safe[i] = sf | (o.river ? 4 : 0); if (h[i] > max) max = h[i];
      }
      c = { h, land, safe, nn, max, near }; this.colsC.set(k, c); return c;
    }
    near(cx, cz) { const X = cx * 16 + 8, Z = cz * 16 + 8, ci = Math.round(X / CS), cj = Math.round(Z / CS), o = []; for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) for (const p of this.places(i, j)) if (Math.abs(p.x - X) < p.r + 24 && Math.abs(p.z - Z) < p.r + 24) o.push(p); return o; }
    // the nearest places of a kind, for maps, compasses and tests
    find(x, z, test, rings = 4) { const ci = Math.round(x / CS), cj = Math.round(z / CS); let best = null, bd = 1e9; for (let i = ci - rings; i <= ci + rings; i++) for (let j = cj - rings; j <= cj + rings; j++) for (const p of this.places(i, j)) if (test(p)) { const d = Math.sqrt((p.x - x) ** 2 + (p.z - z) ** 2); if (d < bd) { bd = d; best = p; } } return best && { p: best, d: bd }; }
    topAt(x, z) { const c = this.cols(x >> 4, z >> 4); return c.h[(z & 15) << 4 | x & 15]; }
    landAt(x, z) { const o = {}; this.raw(x, z, o); return o.kind; }
    spawn() { const p = this.places(0, 0)[0]; return { x: p.x + .5, y: p.y + 1, z: p.z + 9.5 }; }

    // trees and big things that may reach into the next chunk
    features(cx, cz) {
      const k = key(cx, cz); let f = this.feat.get(k); if (f) return f; f = []; const c = this.cols(cx, cz), s = this.seed;
      for (let g = 0; g < 16; g++) {
        const gx = g & 3, gz = g >> 2; if (gx + gz + cx + cz & 1) continue; const q = hash(s, cx * 4 + gx, cz * 4 + gz, 31), x = gx * 4 + (q & 3), z = gz * 4 + (q >>> 2 & 3), i = z << 4 | x, kind = c.land[i], y = Math.floor(c.h[i] + (c.h[i] % 1 >= .5 ? 1 : 0)), p = (q >>> 4 & 4095) / 4096;
        if (c.safe[i] & 3 || y < SEA + (kind === K.marsh ? 0 : 1) || y > 104) continue;
        const thick = .55 + .9 * sm(-.35, .45, this.c.n2((cx * 16 + x) / 40, (cz * 16 + z) / 40)); let t = '';
        if (p < TREES[kind] * thick) t = ['puff', 'tall', 'rose', 'pine', 'palm', y < SEA + 5 ? 'palm' : '', 'willow', '', 'pine', 'shroom', y < 78 ? 'pine' : '', 'burnt'][kind]; else if (p > .965) t = 'rock'; else if (kind === K.ashes && p > .9) t = 'vent'; else if (kind === K.peaks && p > .9 || kind === K.snow && p > .955) t = 'spike';
        if (t) f.push([t, cx * 16 + x, y, cz * 16 + z, q, kind]);
      }
      this.feat.set(k, f); return f;
    }
    grow(t, x, y, z, q, put, kind) { TREE[t](rng(q), x, y, z, put, kind); }

    chunk(cx, cz) {
      const B = new Uint16Array(CH * CH * H), C = this.cols(cx, cz), s = this.seed, X0 = cx * 16, Z0 = cz * 16, S = ID.stone, L = ID.slate, P = ID.deep, W = ID.water;
      const tops = new Uint8Array(256);
      for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
        const i = z << 4 | x, h = C.h[i], kind = C.land[i], nn = C.nn[i], wet = h < SEA + (kind === K.shore ? 1.6 : .2), top = Math.floor(h), sl = 34 + (nn * 3 | 0), dp = 16 + (nn * 2 | 0), thick = kind === K.canyon ? 60 : kind === K.peaks ? 60 : 3 + (nn > 0 ? 1 : 0); tops[i] = top;
        let sf = TOP[kind], un = UNDER[kind];
        if (wet) { sf = kind === K.marsh ? ID.mud : kind === K.shore || kind === K.dunes || nn > .25 ? ID.sand : nn < -.35 ? ID.clay : ID.gravel; un = kind === K.shore ? ID.sand : ID.dirt; }
        else if (kind === K.peaks) sf = h > 76 ? ID.snow : h > 66 ? ID.pale : ID.snowy; else if (kind === K.canyon && nn > .1) sf = ID.redrock; else if (kind === K.pine && h > 76) sf = ID.snowy;
        for (let y = 0; y <= top; y++) {
          let v = y < 1 ? ID.floor : y < dp ? P : y < sl ? L : S;
          if (y > sl && y > top - thick) { v = y === top ? sf : un; if (kind === K.canyon && y > SEA && y < top) { const m = y % 9; v = m === 2 || m === 3 ? ID.band1 : m === 6 ? ID.band2 : ID.redrock; } }
          B[y << 8 | i] = v;
        }
        if (h - top >= .5 && !wet && !(C.safe[i] & 3)) B[top + 1 << 8 | i] = sf | 256;   // low steps, so hills are soft to walk on
        for (let y = top + 1; y <= SEA; y++) B[y << 8 | i] = W; if (top < SEA && (kind === K.snow || kind === K.peaks)) B[SEA << 8 | i] = ID.ice;
      }
      this.caves(B, C, X0, Z0, tops);
      // ores, a few cells at a time
      ORES.forEach(([id, n, lo, hi, size], o) => { for (let k = 0; k < n; k++) { const r = rng(hash(s, cx, cz, 100 + o * 40 + k)); let x = r.int(16), y = lo + r.int(hi - lo), z = r.int(16); for (let m = 2 + r.int(size); m > 0; m--) { const i = y << 8 | z << 4 | x, v = B[i]; if (v === S || v === L || v === P || v === ID.redrock || v === ID.pale) B[i] = id; const d = r.int(6); if (d === 0) x = x + 1 & 15; else if (d === 1) x = x + 15 & 15; else if (d === 2) z = z + 1 & 15; else if (d === 3) z = z + 15 & 15; else if (d === 4) y++; else if (y > 2) y--; } } });
      // small plants of this chunk
      const r = rng(hash(s, cx, cz, 50));
      for (let k = 0; k < 48; k++) {
        const x = r.int(16), z = r.int(16), i = z << 4 | x, kind = C.land[i], a = r(), pick = PLANTS[kind][r.int(PLANTS[kind].length)]; if (a * 48 > PLENTY[kind] || C.safe[i] & 3) continue; let y = tops[i] + 1; const half = B[y << 8 | i] & 256;
        if (y <= SEA) { if (y === SEA && kind === K.marsh && a < .4 && !B[y + 1 << 8 | i]) B[SEA + 1 << 8 | i] = ID.lily; continue; }
        const g = B[y - 1 << 8 | i]; if (!g || g === ID.water) continue; if (half) { B[y << 8 | i] = 0; }
        B[y << 8 | i] = WG.BLOCKS[pick].crop ? pick | 768 : pick;
      }
      for (let k = 0; k < 34; k++) {   // life in the caves
        const x = r.int(16), z = r.int(16), i = z << 4 | x; let y = 6 + r.int(44); const a = r(); if (y > tops[i] - 5 || B[y << 8 | i]) continue; let n = 9; while (n-- && y > 2 && !B[y - 1 << 8 | i]) y--; if (n < 0 || y < 3) continue; const g = B[y - 1 << 8 | i]; if (g & 0xF00 || !WG.FULL[g & 255]) continue;
        const v = y < 17 ? (a < .3 ? ID.shard : a < .5 ? ID.glowcap : 0) : y < 35 ? (a < .5 ? ID.glowcap : a < .7 ? ID.shroom : 0) : a < .14 ? ID.glowcap : a < .5 ? ID.shroom : 0; if (v) B[y << 8 | i] = v;
      }
      // trees of this chunk and its neighbors, always in the same order
      const put = (x, y, z, v, hard) => { x -= X0; z -= Z0; if (x < 0 || z < 0 || x > 15 || z > 15 || y < 1 || y >= H) return; const i = y << 8 | z << 4 | x, o = B[i]; if (hard || !o || WG.CROSS[o & 255] || (o & 255) !== o && !(WG.FULL[v & 255] === 0) || (hard === undefined && WG.BLOCKS[o & 255].leaf && !WG.BLOCKS[v & 255].leaf)) B[i] = v; };
      for (let j = cz - 1; j <= cz + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) for (const [t, x, y, z, q, kind] of this.features(i, j)) if (x > X0 - 8 && x < X0 + 24 && z > Z0 - 8 && z < Z0 + 24) TREE[t](rng(q), x, y, z, put, kind);
      for (const p of C.near) { const l = this.stamp(p).get(key(cx, cz)); if (l) for (let n = 0; n < l.length; n += 2) B[l[n]] = l[n + 1]; }
      return B;
    }

    // winding tunnels, big halls below them, lakes of ember at the very bottom
    caves(B, C, X0, Z0, tops) {
      const ny = Math.min(30, (C.max + 6 >> 2) + 1), A = this._A || (this._A = [0, 1, 2].map(() => new Float32Array(25 * 32))), [a, b, c] = A, E = ID.ember;
      for (let z = 0; z < 5; z++) for (let x = 0; x < 5; x++) for (let y = 0; y < ny; y++) { const i = y * 25 + z * 5 + x, X = X0 + x * 4, Y = y * 4, Z = Z0 + z * 4; a[i] = this.a.n3(X / 41, Y / 27, Z / 41); b[i] = this.b.n3(X / 41 + 50, Y / 27, Z / 41); c[i] = Y < 40 ? this.c.n3(X / 46, Y / 19, Z / 46) : -1; }
      const F = new Float64Array(24), corner = (t, i, o) => { F[o] = t[i]; F[o + 1] = t[i + 1]; F[o + 2] = t[i + 5]; F[o + 3] = t[i + 6]; F[o + 4] = t[i + 25]; F[o + 5] = t[i + 26]; F[o + 6] = t[i + 30]; F[o + 7] = t[i + 31]; }, lerp = (o, fx, fy, fz) => { const p = F[o] + fx * (F[o + 1] - F[o]), q = F[o + 2] + fx * (F[o + 3] - F[o + 2]), r = F[o + 4] + fx * (F[o + 5] - F[o + 4]), s = F[o + 6] + fx * (F[o + 7] - F[o + 6]), l = p + fz * (q - p), m = r + fz * (s - r); return l + fy * (m - l); };
      const far = o => { let lo = 9, hi = -9; for (let k = o; k < o + 8; k++) { if (F[k] < lo) lo = F[k]; if (F[k] > hi) hi = F[k]; } return lo > .13 || hi < -.13; };
      for (let gy = 0; gy < ny - 1; gy++) for (let gz = 0; gz < 4; gz++) for (let gx = 0; gx < 4; gx++) {
        const i = gy * 25 + gz * 5 + gx; corner(c, i, 16); let hall = false; for (let k = 16; k < 24; k++) if (F[k] > .3) hall = true; corner(a, i, 0); corner(b, i, 8); const tun = !far(0) && !far(8); if (!hall && !tun) continue;
        for (let y = gy * 4; y < gy * 4 + 4; y++) { if (y < 2) continue; const fy = (y & 3) / 4, T = y > 34 ? .0085 : .0125, q = y > 16 ? .34 + Math.max(0, y - 29) * .035 + Math.max(0, 20 - y) * .03 : .36 + Math.max(0, y - 11) * .04;
          for (let z = gz * 4; z < gz * 4 + 4; z++) for (let x = gx * 4; x < gx * 4 + 4; x++) {
            const j = z << 4 | x, top = tops[j], sf = C.safe[j]; if (y > top || (sf & 3) === 2 || sf & 3 && y > top - 9) continue; const fx = (x & 3) / 4, fz = (z & 3) / 4; let open = false;
            if (hall && lerp(16, fx, fy, fz) > q) open = true; if (!open && tun) { const m = lerp(0, fx, fy, fz), n = lerp(8, fx, fy, fz); open = m * m + n * n < T; }
            if (!open || y > top - 5 && (top < SEA + 5 || sf & 4 || C.nn[j] < .12)) continue; const k = y << 8 | j; B[k] = y < 6 ? E : 0; if (y === top && B[k + 256] & 256) B[k + 256] = 0; if (y === top && WG.CROSS[B[k + 256] & 255]) B[k + 256] = 0;
          } }
      }
    }

    // buildings: worked out once, then handed to the chunks they stand in
    stamp(p) {
      if (p.stamp) return p.stamp; const m = p.stamp = new Map(), box = [1e9, -1e9, 1e9, -1e9];
      const set = (x, y, z, v) => { if (y < 1 || y >= H) return; if (typeof v === 'string') v = ID[v]; const k = key(x >> 4, z >> 4); let l = m.get(k); if (!l) m.set(k, l = []); l.push(y << 8 | (z & 15) << 4 | x & 15, v); };
      const S = { set, r: rng(p.h), fill: (x0, y0, z0, x1, y1, z1, v) => { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) set(x, y, z, v); }, disc: (x, y, z, r, v) => { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (a * a + b * b <= r * r + r * .6) set(x + a, y, z + b, typeof v === 'function' ? v(a, b) : v); }, ring: (x, y, z, r, v) => { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const d = a * a + b * b; if (d <= r * r + r * .6 && d > (r - 1) * (r - 1) + (r - 1) * .6) set(x + a, y, z + b, typeof v === 'function' ? v(a, b) : v); } } };
      p.spots = []; BUILD[p.t](S, p, this); return m;
    }
  };

  // ---- trees ----  (r: chance, put(x, y, z, block, hard))
  const ball = (put, r, x, y, z, rx, ry, v) => { const n = Math.ceil(rx), m = Math.ceil(ry); for (let b = -m; b <= m; b++) for (let c = -n; c <= n; c++) for (let a = -n; a <= n; a++) { const d = (a * a + c * c) / (rx * rx) + b * b / (ry * ry); if (d < 1 && (d < .72 || r() < .75)) put(x + a, y + b, z + c, v, 0); } };
  const pole = (put, x, y, z, n, v) => { put(x, y, z, ID.dirt, 1); for (let i = 1; i <= n; i++) put(x, y + i, z, v, undefined); };
  const TREE = WG.TREE = {
    puff(r, x, y, z, put) { const n = 4 + r.int(3); ball(put, r, x, y + n + 1, z, 2.6 + r() * .5, 2.3, ID.leafpuff); const d = r.int(4), e = [[1, 0], [0, 1], [-1, 0], [0, -1]][d]; ball(put, r, x + e[0] * 2, y + n - (r() < .5 ? 0 : 1), z + e[1] * 2, 2, 1.7, ID.leafpuff); pole(put, x, y, z, n, ID.logpuff); },
    tall(r, x, y, z, put) { const n = 10 + r.int(5); for (let i = 0; i < 4; i++) ball(put, r, x, y + n + 1 - i * 2.4 | 0, z, 1.7 + i * .55, 1.1, ID.leaftall); put(x, y + n + 2, z, ID.leaftall, 0); pole(put, x, y, z, n, ID.logtall); },
    pine(r, x, y, z, put, kind) { const n = 7 + r.int(5), v = ID.leafpine; for (let i = 0; i < n - 1; i++) { const q = i % 2 ? .6 : 1, w = Math.max(.5, (i + 1) * .42 * q + .5); ball(put, r, x, y + n + 1 - i, z, w, .9, v); if (kind === K.snow && i % 2 === 0) for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (i < 2 || a || b) put(x + a * (w | 0), y + n + 2 - i, z + b * (w | 0), ID.snow | 9 << 8, 0); } pole(put, x, y, z, n, ID.logpine); },
    palm(r, x, y, z, put) { const n = 6 + r.int(4), d = [[1, 0], [0, 1], [-1, 0], [0, -1]][r.int(4)]; let X = x, Z = z; put(x, y, z, ID.sand, 1); for (let i = 1; i <= n; i++) { if (i === (n >> 1) + 1 || i === n - 1) { X += d[0]; Z += d[1]; } put(X, y + i, Z, ID.logpalm, undefined); } const v = ID.leafpalm; put(X, y + n + 1, Z, v, 0); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const l = a && b ? 2 : 4; for (let i = 1; i <= l; i++) put(X + a * i, y + n + 1 - (i > 2 ? i - 2 : 0), Z + b * i, v, 0); } },
    rose(r, x, y, z, put) { const n = 4 + r.int(2); ball(put, r, x, y + n + 2, z, 4.2, 1.7, ID.leafrose); ball(put, r, x + r.int(3) - 1, y + n + 3, z + r.int(3) - 1, 2.6, 1.5, ID.leafrose); for (let i = 0; i < 6; i++) { const a = r.int(7) - 3, b = r.int(7) - 3; put(x + a, y + n, z + b, ID.leafrose, 0); } pole(put, x, y, z, n + 1, ID.logrose); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (r() < .6) put(x + a, y + n, z + b, ID.logrose, undefined); },
    willow(r, x, y, z, put) { const n = 5 + r.int(3), v = ID.leafwillow; ball(put, r, x, y + n + 1, z, 3.8, 1.9, v); for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const d = a * a + b * b; if (d > 7 && d < 15 && r() < .7) for (let i = 0, l = 1 + r.int(4); i < l; i++) put(x + a, y + n - i, z + b, v, 0); } pole(put, x, y, z, n, ID.logwillow); },
    shroom(r, x, y, z, put) { const n = 5 + r.int(6), R = 2 + r.int(3), v = r() < .55 ? ID.capred : ID.capblue; for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) { const d = a * a + b * b; if (d > R * R + R * .5) continue; const e = d > (R - 1) * (R - 1) + 1; put(x + a, y + n + (e ? 0 : 1), z + b, v, 0); if (e && d >= R * R - 1) put(x + a, y + n - 1, z + b, v, 0); } pole(put, x, y, z, n, ID.stem); },
    burnt(r, x, y, z, put) { const n = 3 + r.int(5); pole(put, x, y, z, n, ID.logash); if (n > 4) { const d = [[1, 0], [0, 1], [-1, 0], [0, -1]][r.int(4)]; put(x + d[0], y + n - 1, z + d[1], ID.logash, 0); put(x + d[0] * 2, y + n, z + d[1] * 2, ID.logash, 0); } },
    rock(r, x, y, z, put, kind) { const v = kind === K.canyon || kind === K.dunes ? ID.redrock : kind === K.woods || kind === K.marsh ? ID.mossy : kind === K.peaks || kind === K.snow ? ID.pale : ID.stone, R = 1 + r() * 1.3, n = Math.ceil(R); for (let b = -n; b <= n; b++) for (let c = -n; c <= n; c++) for (let a = -n; a <= n; a++) if (a * a + b * b * 1.5 + c * c < R * R) put(x + a, y + b, z + c, v, b < 0 ? 0 : 1); },
    vent(r, x, y, z, put) { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -2; c <= 0; c++) put(x + a, y + c, z + b, ID.hotrock, 1); put(x, y, z, ID.ember, 1); },
    spike(r, x, y, z, put) { const n = 3 + r.int(6); for (let i = -1; i <= n; i++) { put(x, y + i, z, ID.ice, 1); if (i < n - 2) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (i < (n >> 1) + (a + b)) put(x + a, y + i, z + b, ID.ice, 1); } } };

  // ---- buildings ----
  const STYLE = [['plankpuff', 'plaster', 'roofred', 'logpuff'], ['planktall', 'plastermint', 'roofgreen', 'logtall'], ['plankrose', 'plaster', 'roofblue', 'logrose'], ['plankpine', 'plastersky', 'roofblue', 'logpine'], ['plankpalm', 'plastergold', 'thatch', 'logpalm'], ['plankpalm', 'bricksand', 'roofred', 'logpalm'], ['plankwillow', 'plastermint', 'thatch', 'logwillow'], ['plankpine', 'bricksand', 'roofred', 'band1'], ['plankpine', 'bricksnow', 'roofblue', 'logpine'], ['plankwillow', 'plasterlilac', 'capred', 'stem'], ['plankpine', 'brick', 'roofblue', 'pale'], ['plankash', 'brickslate', 'roofred', 'logash']];
  const C = (k, sh, d, on) => cell(k, sh, d, on);
  // a small house, 5 wide (x) and 5 or 6 deep (z), its door looks to +z
  const house = (S, x, y, z, d, st, r, old) => {
    const [fl, wa, ro, lo] = st, hole = () => old && r() < .34; S.fill(x - 2, y, z - 2, x + 2, y, z + d - 3, fl); S.fill(x - 2, y + 1, z - 2, x + 2, y + 6, z + d - 3, 0);
    for (let h = 1; h <= 3; h++) for (let a = -2; a <= 2; a++) for (let b = -2; b <= d - 3; b++) { const ex = a === -2 || a === 2, ez = b === -2 || b === d - 3; if (!ex && !ez || hole()) continue; let v = ex && ez ? lo : wa; if (h === 2 && (ez && a === 0 && b < 0 || ex && b === 0)) v = old ? 0 : 'glass'; if (b === d - 3 && a === 0 && h < 3) v = old ? 0 : C('door', 0, 2); S.set(x + a, y + h, z + b, v); }
    for (let b = -3; b <= d - 2; b++) for (let a = -3; a <= 3; a++) { if (old && r() < .5) continue; S.set(x + a, y + 4 + (3 - Math.abs(a)) - (a ? 0 : 0) - 1 + (a ? 0 : 0), z + b, a ? C(ro, 5, a > 0 ? 1 : 3) : C(ro, 1)); if (Math.abs(a) < 3 && (b === -2 || b === d - 3)) for (let h = 4; h < 6 - Math.abs(a) + 0; h++) S.set(x + a, y + h, z + b, wa); }
  };
  const CROPS = ['grain', 'root', 'bean', 'fluff'];
  const BUILD = {
    heart(S, p) {
      const { x, y, z } = p; S.disc(x, y, z, 4, (a, b) => (a * a + b * b < 4 ? ID.smooth : (a + b & 1) ? ID.brick : ID.brickmoss)); S.ring(x, y, z, 5, 'cobble'); S.set(x, y + 1, z, 'smooth'); S.set(x, y + 2, z, 'heart');
      for (const [a, b] of [[3, 3], [-3, 3], [3, -3], [-3, -3]]) { const n = 2 + S.r.int(3); for (let i = 1; i <= n; i++) S.set(x + a, y + i, z + b, C('brick', 6)); S.set(x + a, y + n + 1, z + b, n > 3 ? 'brickmoss' : C('brickmoss', 1)); }
      for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) S.set(x + a, y + 1, z + b, C('smooth', 3, b > 0 ? 0 : b < 0 ? 2 : a > 0 ? 1 : 3));
      if (!p.i && !p.j) { for (const [a, b] of [[-1, 6], [0, 6], [1, 6], [1, 5], [-4, 5], [-4, 6]]) S.set(x + a, y + 1, z + b, C('logpuff')); }   // wood lies ready where you start
      const n = p.i || p.j ? 2 : 4; for (let i = 0; i < n; i++) { const d = DIR8[i * 2 + 1 & 7]; S.set(x + Math.round(d[0] * 8), y + 1, z + Math.round(d[1] * 8), 'bloom'); }
    },
    town(S, p) {
      const { x, y, z } = p, st = STYLE[p.land], r = S.r; S.disc(x, y, z, 3, 'cobble'); S.set(x, y + 1, z, C('smooth')); S.set(x, y + 2, z, 'townlamp');
      const jobs = ['smith', 'cook', 'farmer', 'maker', 'guide']; for (let i = jobs.length - 1; i > 0; i--) { const j = r.int(i + 1), t = jobs[i]; jobs[i] = jobs[j]; jobs[j] = t; }
      [[-9, -8], [0, -12], [9, -8], [-11, 3], [11, 3]].forEach(([a, b], i) => {
        const hx = x + a, hz = z + b, d = 5 + (i & 1); house(S, hx, y, hz, d, st, r); S.set(hx - 1, y + 1, hz - 1, 'nest'); S.set(hx + 1, y + 1, hz - 1, ['chest', 'books', 'crate', 'table', 'pot'][i]); S.set(hx, y + 3, hz, 'paper');
        for (let q = 0; q < 14; q++) { const X = Math.round(hx + (x - hx) * q / 14), Z = Math.round(hz + d - 2 + (z - hz - d + 2) * q / 14); if (Math.max(Math.abs(X - hx), 0) > 2 || Z > hz + d - 3) S.set(X, y, Z, 'cobble'); }
        p.spots.push({ x: hx + .5, y: y + 1, z: hz + d - .5, job: jobs[i], i });
      });
      for (let a = -4; a <= 4; a++) for (let b = 8; b <= 12; b++) { const w = a === 0; S.set(x + a, y, z + b, w ? 'water' : 'garden'); S.set(x + a, y - 1, z + b, 'dirt'); if (!w) S.set(x + a, y + 1, z + b, C(CROPS[(a + 4 >> 1) % 4], 1 + r.int(3))); }
      for (const [a, b] of [[4, 4], [-4, 4], [4, -4], [-4, -4]]) { S.set(x + a, y + 1, z + b, C(st[3], 7)); S.set(x + a, y + 2, z + b, 'paper'); }
    },
    ruin(S, p) {
      const { x, y, z, v } = p, r = S.r, st = STYLE[p.land];
      if (v === 'house') { house(S, x, y, z, 6, [st[0], 'brickmoss', 'thatch', st[3]], r, true); S.set(x + 1, y + 1, z - 1, 'chest'); S.set(x - 1, y + 1, z - 1, 'crate'); p.spots.push({ chest: 1, x: x + 1, y: y + 1, z: z - 1 }); }
      else if (v === 'tower') { for (let h = 0; h <= 9; h++) S.ring(x, y + h, z, 3, (a, b) => (h > 5 && r() < .3 * (h - 5) || h && h < 3 && a === 0 && b === 3 ? 0 : r() < .3 ? ID.brickmoss : ID.brick)); S.disc(x, y, z, 2, 'brick'); S.disc(x, y + 6, z, 2, (a, b) => (a === 0 && b === -2 ? cell('ladder', 0, 0) : ID.planktall)); for (let h = 1; h <= 6; h++) S.set(x, y + h, z - 2, C('ladder', 0, 0)); S.set(x + 1, y + 7, z, 'chest'); S.set(x - 1, y + 7, z + 1, 'stick_'); p.spots.push({ chest: 1, x: x + 1, y: y + 7, z }); }
      else if (v === 'ring') { DIR8.forEach(([a, b], i) => { const X = x + Math.round(a * 5), Z = z + Math.round(b * 5), n = 2 + r.int(3); for (let h = 1; h <= n; h++) S.set(X, y + h, Z, h === n && i & 1 ? C('mossy', 1) : 'mossy'); }); S.disc(x, y, z, 2, 'cobble'); S.set(x, y + 1, z, 'chest'); S.set(x + 2, y + 1, z + 1, 'bloom'); S.set(x - 2, y + 1, z - 1, 'bloom'); p.spots.push({ chest: 1, x, y: y + 1, z }); }
      else { const f = y - 11; S.fill(x - 4, f, z - 4, x + 4, f + 5, z + 4, 'brickslate'); S.fill(x - 3, f + 1, z - 3, x + 3, f + 4, z + 3, 0); S.fill(x - 5, y, z + 1, x + 1, y, z + 5, 'brickmoss'); for (let h = f + 1; h <= y + 1; h++) { S.set(x, h, z + 3, h > y ? 0 : C('ladder', 0, 2)); if (h > f + 4 && h <= y) { S.set(x, h, z + 4, 'brickslate'); S.set(x, h, z + 2, h === y ? 0 : 'brickslate'); } } for (const a of [-2, 2]) { S.set(x + a, y + 1, z + 4, C('brickmoss', 6)); S.set(x + a, y + 2, z + 4, 'stick_'); } S.set(x - 2, f + 1, z - 2, 'chest'); S.set(x + 2, f + 1, z - 2, 'chest'); S.set(x, f + 1, z - 3, 'glowcap'); S.set(x - 3, f + 1, z, C('brickslate', 6)); S.set(x + 3, f + 1, z, C('brickslate', 6)); p.spots.push({ chest: 2, x: x - 2, y: f + 1, z: z - 2 }, { chest: 2, x: x + 2, y: f + 1, z: z - 2 }); }
    },
    boss(S, p) {
      const { x, y, z, v } = p, r = S.r;
      if (v === 'mumble') { S.disc(x, y, z, 13, (a, b) => { const d = a * a + b * b; return d < 6 ? ID.brickmoss : d > 60 && d < 110 && r() < .5 ? ID.mud : r() < .3 ? ID.mossy : ID.bog; }); for (let i = 0; i < 8; i++) { const d = DIR8[i], n = 3 + r.int(4); for (let h = 0; h <= n; h++) S.set(x + Math.round(d[0] * 13), y + h, z + Math.round(d[1] * 13), h === n ? 'glowcap' : 'mossy'); } }
      else if (v === 'grindle') { for (let h = 1; h < 12; h++) S.disc(x, y + h, z, 14, 0); S.disc(x, y, z, 14, (a, b) => (a + b) % 5 ? ID.redsand : ID.band2); DIR8.forEach(([a, b], i) => { if (i & 1) return; const X = x + Math.round(a * 8), Z = z + Math.round(b * 8); for (let h = 1; h <= 4; h++) for (const [q, w] of [[0, 0], [1, 0], [0, 1], [1, 1]]) S.set(X + q, y + h, Z + w, h === 2 ? 'band2' : 'redrock'); }); }
      else if (v === 'owl') { for (let h = 1; h < 14; h++) S.disc(x, y + h, z, 13, 0); S.disc(x, y, z, 13, (a, b) => (a * a + b * b < 30 ? ID.smooth : r() < .3 ? ID.ice : ID.snow)); for (const [a, b] of [[8, 8], [-8, 8], [8, -8], [-8, -8]]) { for (let h = 1; h <= 2; h++) S.set(x + a, y + h, z + b, C('pale', 6)); S.set(x + a, y + 3, z + b, 'siglamp'); } }
      else if (v === 'kiln') { for (let h = 1; h < 12; h++) S.disc(x, y + h, z, 14, 0); S.disc(x, y - 1, z, 15, 'hotrock'); S.disc(x, y, z, 14, (a, b) => { const d = a * a + b * b; return d > 95 && d < 150 && a && b ? ID.ember : r() < .15 ? ID.hotrock : ID.brickdeep; }); S.ring(x, y + 1, z, 15, () => (r() < .6 ? ID.ash : 0)); for (const [a, b] of [[7, 0], [-7, 0], [0, 7], [0, -7]]) { S.set(x + a, y + 1, z + b, 'brickdeep'); S.set(x + a, y + 2, z + b, 'water'); } }
      else { const f = p.floor = 8; for (let h = f; h <= f + 13; h++) { const q = Math.floor(15 - Math.max(0, h - f - 6) * 1.4); S.disc(x, h, z, q + 1, 'hush'); if (h > f && h < f + 13) S.disc(x, h, z, q, 0); } S.disc(x, f, z, 15, (a, b) => ((a * a + b * b) % 7 < 2 ? ID.deep : ID.hush));
        for (let h = f + 1; h <= y + 1; h++) { S.set(x, h, z + 13, C('ladder', 0, 2)); if (h > f + 6) { S.set(x, h, z + 14, 'hush'); if (h <= y) { S.set(x, h, z + 12, 0); for (const [a, b] of [[1, 12], [-1, 12], [1, 13], [-1, 13], [0, 11]]) S.set(x + a, h, z + b, 'hush'); } } else S.set(x, h, z + 14, 'hush'); } S.disc(x, y, z + 12, 1, (a, b) => (a ? ID.hush : b > 0 ? C('ladder', 0, 2) : b ? ID.hush : 0)); for (const a of [-2, 2]) { S.set(x + a, y + 1, z + 12, C('hush', 6)); S.set(x + a, y + 2, z + 12, 'capblue'); }
        for (let i = 0; i < 5; i++) { const d = [[0, -10], [9, -3], [6, 8], [-6, 8], [-9, -3]][i]; S.set(x + d[0], f + 1, z + d[1], C('pale', 6)); S.set(x + d[0], f + 2, z + d[1], 'siglamp'); } }
      S.set(x, (p.floor || y) + 1, z, 'altar');
    }
  };
  if (typeof module !== 'undefined') module.exports = WG;
})(typeof self !== 'undefined' ? self : globalThis);
