'use strict';
/* Block Yard, part 2: a world. It's a box full of cells (see blocks.js), with the light in every cell, undo, "what am I pointing at", turning blocks into triangles,
   and packing a build into very few bytes. There's no page and no WebGL in here, so it also runs in Node for tests. */
{
const Y = globalThis.Y, { MAT, SHAPES, NORMALS, LAY, PLATE } = Y, OUT = 0xFFFF;   // OUT: the cells around the world. They're air you can't build in

/* Answers for every possible cell, worked out once, so the loops below never have to think:
   OCC 2 = a whole solid block, 1 = a part of one · FULL = which sides are completely closed · IN = which sides light can't come in · then by material: see-through, light taken away, light given */
const OCC = new Uint8Array(65536), FULL = new Uint8Array(65536), IN = new Uint8Array(65536), TRANS = new Uint8Array(256), DIM = new Uint8Array(256), EMIT = new Uint16Array(256), LIQ = new Uint8Array(256), VARY = new Uint8Array(256);
for (const m of MAT) if (m) { TRANS[m.id] = m.a ? 1 : 0; DIM[m.id] = m.dim || 0; LIQ[m.id] = m.liq ? 1 : 0; VARY[m.id] = m.v ? 1 : 0; if (m.li) EMIT[m.id] = m.li[0] << 8 | m.li[1] << 4 | m.li[2]; for (const s of SHAPES) if (s && !m.a) { const v = m.id | s.id << 8; OCC[v] = s.sides === 63 ? 2 : 1; FULL[v] = IN[v] = s.sides; } }
IN[OUT] = 63;
Y.OCC = OCC; Y.TRANS = TRANS; Y.EMIT = EMIT;

/* Where the triangles go: 16 bytes for every corner. Grows when it's too small */
class Out { constructor() { this.n = 0; this.size(1 << 18); } size(b) { const o = this.u8; this.u16 = new Uint16Array(b / 2); this.u8 = new Uint8Array(this.u16.buffer); if (o) this.u8.set(o); } room() { if ((this.n + 4) * 16 > this.u8.length) this.size(this.u8.length * 2); } }
const A = new Out(), T = new Out();   // solid things, see-through things
const AVG = new Uint8Array(5 * 64); for (let n = 1; n < 5; n++) for (let s = 0; s < 61; s++) AVG[n * 64 + s] = Math.min(255, Math.round(s * 17 / n));
const sp = L => (L & 0xF000) << 12 | (L & 0xF00) << 8 | (L & 0xF0) << 4 | L & 15;   // four lights of 4 bits each → four bytes, so they can be added up in one go
/* the four corners of each side of a block, in sixteenths: left and right, down and up as you see that side */
const CORNER = [[[16, 0, 16], [16, 0, 0], [16, 16, 0], [16, 16, 16]], [[0, 0, 0], [0, 0, 16], [0, 16, 16], [0, 16, 0]], [[0, 16, 16], [16, 16, 16], [16, 16, 0], [0, 16, 0]], [[0, 0, 0], [16, 0, 0], [16, 0, 16], [0, 0, 16]], [[0, 0, 16], [16, 0, 16], [16, 16, 16], [0, 16, 16]], [[16, 0, 0], [0, 0, 0], [0, 16, 0], [16, 16, 0]]];
let queue = new Int32Array(1 << 17), before = new Uint16Array(0); const cAo = new Float64Array(4), cSum = new Int32Array(4), cN = new Uint8Array(4);

class World {
  constructor(W, H, D, floor = PLATE) {
    this.W = W; this.H = H; this.D = D; this.sx = W + 2; this.sl = this.sx * (D + 2); this.n = this.sl * (H + 2);
    this.data = new Uint16Array(this.n).fill(OUT); this.light = new Uint16Array(this.n).fill(0xF000); this.off = [1, -1, this.sl, -this.sl, this.sx, -this.sx];
    this.nx = Math.ceil(W / 16); this.ny = Math.ceil(H / 16); this.nz = Math.ceil(D / 16); this.dirty = new Uint8Array(this.nx * this.ny * this.nz); this.cut = H; this.count = 0; this.mine = {}; this.meta = {};
    for (let y = 0; y < H; y++) for (let z = 0; z < D; z++) { const i = this.at(0, y, z); this.data.fill(0, i, i + W); }
    this.box = null; this.op = null; this.done = []; this.undone = []; this.setFloor(floor);
  }
  at(x, y, z) { return x + 1 + (z + 1) * this.sx + (y + 1) * this.sl; }
  has(x, y, z) { return x >= 0 && y >= 0 && z >= 0 && x < this.W && y < this.H && z < this.D; }
  get(x, y, z) { return this.has(x, y, z) ? this.data[this.at(x, y, z)] : 0; }
  /* what the world stands on: a material, or 0 for nothing (then it floats in the sky) */
  setFloor(m) { this.floor = m; for (let z = 0; z < this.D; z++) { const i = this.at(0, -1, z); this.data.fill(m || OUT, i, i + this.W); this.light.fill(m ? 0 : 0x8000, i, i + this.W); } this.touchAll(); }
  touch(x, y, z) { const b = this.box; if (!b) this.box = [x, y, z, x, y, z]; else { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (z < b[2]) b[2] = z; if (x > b[3]) b[3] = x; if (y > b[4]) b[4] = y; if (z > b[5]) b[5] = z; } }
  touchAll() { this.box = [0, 0, 0, this.W - 1, this.H - 1, this.D - 1]; }

  /* ---------- changing it (everything between begin and end is one step for undo) ---------- */
  begin() { if (!this.op) this.op = new Map(); }
  set(x, y, z, v) {
    if (!this.has(x, y, z)) return false; const i = this.at(x, y, z), o = this.data[i]; if (o === v) return false;
    if (this.op && !this.op.has(i)) this.op.set(i, o); this.data[i] = v; this.count += (v !== 0) - (o !== 0); this.touch(x, y, z); return true;
  }
  end() {
    const op = this.op; this.op = null; if (!op) return null; const i = [], a = []; for (const [k, o] of op) if (this.data[k] !== o) { i.push(k); a.push(o); } if (!i.length) return null;
    const s = { i: Int32Array.from(i), a: Uint16Array.from(a), b: Uint16Array.from(i, k => this.data[k]) }; this.keep(s); return s;
  }
  keep(s) { this.done.push(s); this.undone = []; let n = 0, k = this.done.length; while (k > 0 && n < 6e6 && this.done.length - k < 300) n += (this.done[--k].i || this.done[k].a).length; this.done.splice(0, k); }   // (up to 300 steps, as long as they fit in the memory)
  /* for changes to the whole world: remembers all of it instead of every single cell */
  all(f) { const a = this.data.slice(); f(); this.recount(); this.touchAll(); this.keep({ a, b: this.data.slice() }); }
  play(s, v) { if (!s.i) { this.data.set(v); this.recount(); this.touchAll(); return; } const { sx, sl } = this; for (let k = 0; k < s.i.length; k++) { const i = s.i[k], o = this.data[i]; this.count += (v[k] !== 0) - (o !== 0); this.data[i] = v[k]; this.touch(i % sx - 1, (i / sl | 0) - 1, (i % sl / sx | 0) - 1); } }
  undo() { const s = this.done.pop(); if (!s) return null; this.undone.push(s); this.play(s, s.a); return s; }
  redo() { const s = this.undone.pop(); if (!s) return null; this.done.push(s); this.play(s, s.b); return s; }
  recount() { let n = 0; this.each(() => { n++; }); this.count = n; }
  each(f) { for (let y = 0; y < this.H; y++) for (let z = 0; z < this.D; z++) for (let x = 0, i = this.at(0, y, z); x < this.W; x++, i++) if (this.data[i]) f(x, y, z, this.data[i], i); }
  /* the smallest box around all blocks: [x, y, z, x, y, z] (first and last cell), or null */
  bounds() { let b = null; this.each((x, y, z) => { if (!b) b = [x, y, z, x, y, z]; else { if (x < b[0]) b[0] = x; if (z < b[2]) b[2] = z; if (x > b[3]) b[3] = x; if (z > b[5]) b[5] = z; b[4] = y; } }); return b; }

  /* ---------- light: 4 bits from the sky, and 4 bits each of red, green and blue from lamps ----------
     Light gets one step darker with every cell, so a change can only be seen up to 15 cells away. That's why working out a small part again is enough */
  update() {
    const b = this.box; if (!b) return false; this.box = null;
    for (let y = b[1] - 1 >> 4; y <= b[4] + 1 >> 4; y++) for (let z = b[2] - 1 >> 4; z <= b[5] + 1 >> 4; z++) for (let x = b[0] - 1 >> 4; x <= b[3] + 1 >> 4; x++) if (x >= 0 && y >= 0 && z >= 0 && x < this.nx && y < this.ny && z < this.nz) this.dirty[x + (z + y * this.nz) * this.nx] = 1;
    this.relight(Math.max(0, b[0] - 15), Math.max(0, b[2] - 15), Math.min(this.W - 1, b[3] + 15), Math.min(this.D - 1, b[5] + 15)); return true;
  }
  relight(x0, z0, x1, z1) {
    const { data, light, sl, sx, H, off } = this, need = (x1 - x0 + 1) * (z1 - z0 + 1) * H, lamps = []; if (before.length < need) before = new Uint16Array(need);
    let k = 0, n = 0; const push = i => { if (n === queue.length) { const q = new Int32Array(n * 2); q.set(queue); queue = q; } queue[n++] = i; };
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) for (let y = H - 1, i = this.at(x, y, z), L = 15; y >= 0; y--, i -= sl) {   // straight down from the sky
      const v = data[i]; before[k++] = light[i]; if (v === 0) { light[i] = L << 12; continue; }
      const f = IN[v]; if (f & 4) L = 0; else if (L) L = Math.max(0, L - DIM[v & 255]); light[i] = L << 12; if (f & 8) L = 0; if (EMIT[v & 255]) lamps.push(i);
    }
    const spread = shift => { const clear = ~(15 << shift); for (let h = 0; h < n; h++) { const i = queue[h], L = light[i] >> shift & 15; if (L < 2) continue; const fi = FULL[data[i]]; for (let d = 0; d < 6; d++) { if (fi >> d & 1) continue; const j = i + off[d], v = data[j]; if (IN[v] >> (d ^ 1) & 1) continue; const to = L - 1 - DIM[v & 255]; if ((light[j] >> shift & 15) < to) { light[j] = light[j] & clear | to << shift; push(j); } } } };
    const border = shift => { for (let y = 0; y < H; y++) { for (let x = x0; x <= x1; x++) for (const z of [z0 - 1, z1 + 1]) { const i = this.at(x, y, z); if ((light[i] >> shift & 15) > 1) push(i); } for (let z = z0; z <= z1; z++) for (const x of [x0 - 1, x1 + 1]) { const i = this.at(x, y, z); if ((light[i] >> shift & 15) > 1) push(i); } } };
    border(12); if (!this.floor) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) push(this.at(x, -1, z));
    for (let y = 0; y < H; y++) for (let z = z0; z <= z1; z++) for (let x = x0, i = this.at(x0, y, z); x <= x1; x++, i++) { const L = light[i] >> 12; if (L > 1 && ((light[i + 1] >> 12) < L - 1 || (light[i - 1] >> 12) < L - 1 || (light[i + sx] >> 12) < L - 1 || (light[i - sx] >> 12) < L - 1 || (light[i - sl] >> 12) < L - 1 || (light[i + sl] >> 12) < L - 1)) push(i); }
    spread(12);
    for (const shift of [8, 4, 0]) { n = 0; border(shift); for (const i of lamps) { const e = EMIT[data[i] & 255] >> shift & 15; if (e) { light[i] = light[i] & ~(15 << shift) | e << shift; push(i); } } if (n) spread(shift); }
    k = 0; for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) for (let y = H - 1, i = this.at(x, y, z); y >= 0; y--, i -= sl) if (before[k++] !== light[i]) this.mark(x, y, z);
  }
  mark(x, y, z) { const { nx, ny, nz, dirty } = this; for (let c = Math.max(0, y - 1 >> 4); c <= Math.min(ny - 1, y + 1 >> 4); c++) for (let b = Math.max(0, z - 1 >> 4); b <= Math.min(nz - 1, z + 1 >> 4); b++) for (let a = Math.max(0, x - 1 >> 4); a <= Math.min(nx - 1, x + 1 >> 4); a++) dirty[a + (b + c * nz) * nx] = 1; }
  /* the layers view: only the lowest n layers are shown */
  setCut(n) { n = Math.max(1, Math.min(this.H, n)); if (n === this.cut) return; const a = Math.min(n, this.cut) - 1 >> 4, b = Math.max(n, this.cut) - 1 >> 4; this.cut = n; for (let y = a; y <= Math.min(b, this.ny - 1); y++) this.dirty.fill(1, y * this.nx * this.nz, (y + 1) * this.nx * this.nz); }

  /* ---------- from blocks to triangles, for one part of the world (16 x 16 x 16 cells) ----------
     Every corner of a side gets the light of the cells around it, and gets darker when blocks stand next to it. That makes the soft light in the corners */
  mesh(ci) {
    const w = this, { data, light, sx, sl, off, W, H, D, cut } = w, cx = ci % w.nx, cz = (ci / w.nx | 0) % w.nz, cy = ci / (w.nx * w.nz) | 0, X0 = cx * 16, Y0 = cy * 16, Z0 = cz * 16, X1 = Math.min(W, X0 + 16), Y1 = Math.min(cut, H, Y0 + 16), Z1 = Math.min(D, Z0 + 16);
    const UO = [-sx, sx, 1, 1, 1, -1], VO = [sl, sl, -sx, sx, sl, sl], lamps = [], lo = [1e9, 1e9, 1e9], hi = [-1, -1, -1]; A.n = T.n = 0;
    const face = (x, y, z, o, d, m, lay, flag, drop, top) => {
      const out = TRANS[m] ? T : A, u = UO[d], v = VO[d], L0 = sp(light[o]); if ((out.n + 4) * 16 > out.u8.length) out.room();
      for (let c = 0; c < 4; c++) {
        let sum = L0, n = 1, occ = 0;
        if (top && d === 2) sum = 0x0F000000 | L0 & 0xFFFFFF;
        else {
          const su = c === 1 || c === 2 ? u : -u, sv = c > 1 ? v : -v, oa = OCC[data[o + su]]; occ = oa; if (oa < 2) { sum += sp(light[o + su]); n++; }
          if (!(top && c > 1 && d !== 3)) { const ob = OCC[data[o + sv]]; occ += ob; if (ob < 2) { sum += sp(light[o + sv]); n++; } if (oa === 2 && ob === 2) occ += 2; else { const e = o + su + sv, oe = OCC[data[e]]; occ += oe; if (oe < 2) { sum += sp(light[e]); n++; } } }
        }
        cAo[c] = 255 - occ * 24.5; cSum[c] = sum; cN[c] = n;
      }
      const lit = c => cAo[c] * (30 + (cSum[c] >> 24) * 4 / cN[c]), first = lit(0) + lit(2) < lit(1) + lit(3) - .01 ? 1 : 0, h = VARY[m] ? (Math.imul(x * 73856093 ^ y * 19349663 ^ z * 83492791, 0x9E3779B1) >>> 24) : 128, U = out.u16, V = out.u8;
      for (let k = 0; k < 4; k++) {
        const c = k + first & 3, P = CORNER[d][c], p = out.n++ * 8, b = p * 2 + 8, s = cSum[c], t = cN[c] * 64;
        U[p] = x * 16 + P[0]; U[p + 1] = y * 16 + P[1] - (drop && P[1] ? 2 : 0) + 16; U[p + 2] = z * 16 + P[2]; U[p + 3] = lay | m << 8;
        V[b] = AVG[t + (s >> 24)]; V[b + 1] = AVG[t + (s >> 16 & 255)]; V[b + 2] = AVG[t + (s >> 8 & 255)]; V[b + 3] = AVG[t + (s & 255)]; V[b + 4] = cAo[c]; V[b + 5] = d; V[b + 6] = flag; V[b + 7] = h;
      }
    };
    /* other shapes: the light comes from the eight cells around a point half a block in front of the corner */
    const soft = (out, x, y, z, i, P, ni, m, lay, flag, h) => {
      const N = NORMALS[ni], qx = x + P[0] / 16 + N[0] * .5 - .5, qy = y + P[1] / 16 + N[1] * .5 - .5, qz = z + P[2] / 16 + N[2] * .5 - .5, fx = Math.floor(qx + 1e-6), fy = Math.floor(qy + 1e-6), fz = Math.floor(qz + 1e-6), ax = qx - fx, ay = qy - fy, az = qz - fz; let sum = 0, s = 0, r = 0, g = 0, b = 0, occ = 0;
      for (let c = 0; c < 8; c++) {
        const kx = c & 1, ky = c >> 1 & 1, kz = c >> 2, wt = (kx ? ax : 1 - ax) * (ky ? ay : 1 - ay) * (kz ? az : 1 - az); if (wt < .001) continue;
        const X = Math.max(-1, Math.min(W, fx + kx)), Yy = Math.max(-1, Math.min(H, fy + ky)), Z = Math.max(-1, Math.min(D, fz + kz)), j = w.at(X, Yy, Z); if (Yy >= cut) { sum += wt; s += wt * 15; continue; }
        const o = j === i ? 0 : OCC[data[j]]; occ += wt * o / 2; if (o < 2) { const L = light[j]; sum += wt; s += wt * (L >> 12); r += wt * (L >> 8 & 15); g += wt * (L >> 4 & 15); b += wt * (L & 15); }
      }
      if (sum < .01) { const L = light[i]; sum = 1; s = L >> 12; r = L >> 8 & 15; g = L >> 4 & 15; b = L & 15; }
      const p = out.n++ * 8, q = p * 2 + 8, U = out.u16, V = out.u8, t = 17 / sum; U[p] = x * 16 + P[0]; U[p + 1] = y * 16 + P[1] + 16; U[p + 2] = z * 16 + P[2]; U[p + 3] = lay | m << 8;
      V[q] = s * t; V[q + 1] = r * t; V[q + 2] = g * t; V[q + 3] = b * t; V[q + 4] = 255 * (1 - .75 * occ); V[q + 5] = ni; V[q + 6] = flag; V[q + 7] = h;
    };
    if (cy === 0 && w.floor) for (let z = Z0; z < Z1; z++) for (let x = X0; x < X1; x++) { const o = w.at(x, 0, z); if (!(FULL[data[o]] & 8)) face(x, -1, z, o, 2, w.floor, LAY[w.floor * 3], 0, 0, false); }
    for (let y = Y0; y < Y1; y++) { const top = y + 1 >= cut && cut < H; for (let z = Z0; z < Z1; z++) for (let x = X0, i = w.at(X0, y, z); x < X1; x++, i++) {
      const v = data[i]; if (v === 0) continue; const m = v & 255, s = v >> 8, tr = TRANS[m]; let seen = false;
      if (s === 0 || s > 63) {
        const drop = LIQ[m] && (top || (data[i + sl] & 255) !== m);
        for (let d = 0; d < 6; d++) {
          const o = i + off[d], nv = top && d === 2 ? 0 : data[o]; if (nv !== 0 && nv !== OUT) { if (FULL[nv] >> (d ^ 1) & 1) continue; if ((tr || LIQ[m]) && (nv & 255) === m && SHAPES[nv >> 8].sides >> (d ^ 1) & 1) continue; }
          const lie = s === 64 ? 1 : s === 65 ? 2 : 0, end = lie === 1 ? d < 2 : lie === 2 ? d > 3 : d === 2 || d === 3; face(x, y, z, o, d, m, LAY[m * 3 + (end ? (d === 3 ? 2 : 0) : 1)], lie === 1 && !end || lie === 2 && d < 2 ? 1 : 0, drop, top); seen = true;
        }
      } else {
        const S = SHAPES[s]; if (!S) continue; const out = tr ? T : A, h = VARY[m] ? (Math.imul(x * 73856093 ^ y * 19349663 ^ z * 83492791, 0x9E3779B1) >>> 24) : 128, ax = MAT[m].ax && s < 55 && s > 39 ? (s === 41 || s === 53 ? 1 : s === 42 || s === 54 ? 2 : 0) : 0;
        for (const p of S.pieces) {
          if (p.side >= 0) { const nv = top && p.side === 2 ? 0 : data[i + off[p.side]]; if (nv !== 0 && nv !== OUT && (!TRANS[nv & 255] || (nv & 255) === m)) { const Q = SHAPES[nv >> 8].cov[p.side ^ 1]; if (Q === 0xFFFF || p.exact && !(p.mask & ~Q)) continue; } }
          const N = NORMALS[p.n], end = ax === 1 ? Math.abs(N[0]) > .9 : ax === 2 ? Math.abs(N[2]) > .9 : false, lay = LAY[m * 3 + (ax ? (end ? 0 : 1) : N[1] > .6 ? 0 : N[1] < -.6 ? 2 : 1)], flag = ax && !end && (ax === 1 || Math.abs(N[0]) > .6) ? 1 : 0, P = p.pts; seen = true;
          for (let k = 1; k < P.length - 1; k += 2) { out.room(); soft(out, x, y, z, i, P[0], p.n, m, lay, flag, h); soft(out, x, y, z, i, P[k], p.n, m, lay, flag, h); soft(out, x, y, z, i, P[k + 1], p.n, m, lay, flag, h); soft(out, x, y, z, i, P[Math.min(k + 2, P.length - 1)], p.n, m, lay, flag, h); }
        }
      }
      if (!seen) continue; if (x < lo[0]) lo[0] = x; if (y < lo[1]) lo[1] = y; if (z < lo[2]) lo[2] = z; if (x >= hi[0]) hi[0] = x + 1; if (y >= hi[1]) hi[1] = y + 1; if (z >= hi[2]) hi[2] = z + 1;
      if (EMIT[m] && MAT[m].e && !LIQ[m] && lamps.length < 3000) { let k = 1; for (const o of off) if (data[i + o] !== OUT && EMIT[data[i + o] & 255]) k++; lamps.push(x + .5, y + .5, z + .5, EMIT[m], 1 / k); }
    } }
    return { solid: A.n / 4, clear: T.n / 4, a: A.u8.subarray(0, A.n * 16), t: T.u8.subarray(0, T.n * 16), lamps, lo, hi };
  }

  /* ---------- what does this ray hit? ---------- */
  ray(ox, oy, oz, dx, dy, dz, far = 900) {
    const top = this.cut, lo = [0, 0, 0], hi = [this.W, top, this.D], o = [ox, oy, oz], dir = [dx, dy, dz]; let t0 = 0, t1 = far, side = 2;
    for (let a = 0; a < 3; a++) { if (Math.abs(dir[a]) < 1e-9) { if (o[a] < lo[a] || o[a] > hi[a]) return null; continue; } let n = (lo[a] - o[a]) / dir[a], f = (hi[a] - o[a]) / dir[a], s = a * 2 + 1; if (n > f) { [n, f] = [f, n]; s = a * 2; } if (n > t0) { t0 = n; side = s; } t1 = Math.min(t1, f); } if (t0 > t1) return null;
    const p = o.map((v, a) => v + dir[a] * (t0 + 1e-5)), c = p.map((v, a) => Math.max(0, Math.min(hi[a] - 1, Math.floor(v)))), st = dir.map(Math.sign), nx = dir.map((v, a) => v ? (c[a] + (v > 0 ? 1 : 0) - o[a]) / v : 1e9), dt = dir.map(v => v ? Math.abs(1 / v) : 1e9); let t = t0;
    for (let k = 0; k < 600; k++) {
      const v = this.data[this.at(c[0], c[1], c[2])];
      if (v) { const s = v >> 8; if (s === 0 || s > 63) return this.hit(c, v, side, t, o, dir); const h = this.pieceHit(SHAPES[s], c, o, dir); if (h) return this.hit(c, v, h.d, h.t, o, dir, h.inner); }
      const a = nx[0] < nx[1] ? (nx[0] < nx[2] ? 0 : 2) : nx[1] < nx[2] ? 1 : 2; t = nx[a]; if (t > far) return null; c[a] += st[a]; nx[a] += dt[a]; side = a * 2 + (st[a] > 0 ? 1 : 0);
      if (c[a] < 0 || c[a] >= hi[a]) { if (a === 1 && c[1] < 0 && (this.floor || !this.count)) return { floor: true, x: c[0], y: -1, z: c[2], v: this.floor, d: 2, t, p: o.map((q, i) => q + dir[i] * t), nx: c[0], ny: 0, nz: c[2] }; return null; }
    } return null;
  }
  hit(c, v, d, t, o, dir, inner) { const n = NORMALS[d]; return { x: c[0], y: c[1], z: c[2], v, d, t, inner, p: o.map((q, i) => q + dir[i] * t), nx: c[0] + n[0], ny: c[1] + n[1], nz: c[2] + n[2] }; }
  pieceHit(S, c, o, dir) {
    let best = null;
    for (const p of S.pieces) {
      const N = NORMALS[p.n], dn = dir[0] * N[0] + dir[1] * N[1] + dir[2] * N[2]; if (dn >= -1e-9) continue; const P = p.pts, a = P[0], t = ((c[0] + a[0] / 16 - o[0]) * N[0] + (c[1] + a[1] / 16 - o[1]) * N[1] + (c[2] + a[2] / 16 - o[2]) * N[2]) / dn; if (t < 0 || best && t >= best.t) continue;
      const q = o.map((v, i) => (v + dir[i] * t - c[i]) * 16); let ok = true; for (let i = 0; ok && i < P.length; i++) { const s = P[i], e = P[(i + 1) % P.length], ex = e[0] - s[0], ey = e[1] - s[1], ez = e[2] - s[2], wx = q[0] - s[0], wy = q[1] - s[1], wz = q[2] - s[2]; if ((ey * wz - ez * wy) * N[0] + (ez * wx - ex * wz) * N[1] + (ex * wy - ey * wx) * N[2] < -.01) ok = false; }
      if (ok) best = { t, d: p.n < 6 ? p.n : N[1] > .5 ? 2 : N[1] < -.5 ? 3 : Math.abs(N[0]) > Math.abs(dir[2]) ? (N[0] > 0 ? 0 : 1) : (N[2] > 0 ? 4 : 5), inner: p.side < 0 };
    } return best;
  }
}
Y.World = World;

/* ---------- packing a build into very few bytes ----------
   A cell is nearly always the same as the one next to it, behind it or below it. So for every cell we only write down "yes, as you thought" or "no, it's this one instead", and an
   arithmetic coder makes the answers that were to be expected almost free. A house fits in a link this way */
const N1 = 4096;
class Coder {
  constructor(bytes) { this.p = new Uint16Array(N1).fill(32768); this.c = new Uint8Array(N1); this.a = 0; this.b = 0xFFFFFFFF; this.read = bytes || null; this.i = 0; this.out = []; if (bytes) { this.x = 0; for (let k = 0; k < 4; k++) this.x = (this.x << 8 | this.next()) >>> 0; } }
  next() { return this.i < this.read.length ? this.read[this.i++] : (this.i++, 0); }
  bit(k, y) {
    const p = this.p[k], w = this.b - this.a, m = this.a + Math.floor(w / 65536) * p + Math.floor(w % 65536 * p / 65536); if (this.read) y = this.x <= m ? 1 : 0;
    const n = this.c[k]; if (n < 28) this.c[k]++; if (y) { this.b = m; this.p[k] = Math.min(65400, p + Math.floor((65535 - p) / (n + 1.7))); } else { this.a = m + 1; this.p[k] = Math.max(130, p - Math.floor(p / (n + 1.7))); }
    while (((this.a ^ this.b) & 0xFF000000) === 0) { if (this.read) this.x = (this.x << 8 | this.next()) >>> 0; else this.out.push(this.b >>> 24); this.a = this.a << 8 >>> 0; this.b = (this.b << 8 | 255) >>> 0; }
    return y;
  }
  number(k, v, bits) { let r = 1; for (let i = bits - 1; i >= 0; i--) r = r << 1 | this.bit(k + r, v >> i & 1); return r - (1 << bits); }
  finish() { this.out.push(this.a >>> 24, this.a >>> 16 & 255, this.a >>> 8 & 255, this.a & 255); return this.out; }
}
/* one function for both ways: packing (cells are read) and unpacking (cells are written) */
function cells(io, get, put, w, h, d, pal) {
  const bits = Math.max(1, Math.ceil(Math.log2(pal.length))), find = new Map(pal.map((v, i) => [v, i])), row = w + 1, G = new Uint16Array(row * (d + 1) * 2); let cur = 0, last = 1; const lay = row * (d + 1), un = !!io.read;
  for (let y = 0; y < h; y++, cur ^= 1) { const now = cur * lay, below = (cur ^ 1) * lay; G.fill(0, now, now + lay);
    for (let z = 0; z < d; z++) {
      const r = now + (z + 1) * row + 1, back = r - row, down = below + (z + 1) * row + 1; let same = 0, sameD = 0;
      if (!un) { same = sameD = 1; for (let x = 0; x < w; x++) { const v = G[r + x] = get(x, y, z); if (v !== G[back + x]) same = 0; if (v !== G[down + x]) sameD = 0; } }
      if (io.bit(1 + last, same)) { if (un) for (let x = 0; x < w; x++) G[r + x] = G[back + x]; last = 1; } else if (io.bit(4 + last, sameD)) { if (un) for (let x = 0; x < w; x++) G[r + x] = G[down + x]; last = 2; }
      else { last = 0; let hit = 1;
        for (let x = 0; x < w; x++) {
          const v = G[r + x], L = G[r + x - 1], B = G[back + x], U = G[down + x], C = G[back + x - 1], E = G[down + x - 1], P = C === L ? B : C === B ? L : U, Q = E === L ? U : E === U ? L : B, a = P;
          let ctx = 16 + ((P === Q ? 1 : 0) | (P === U ? 2 : 0) | (L === B ? 4 : 0) | (P === 0 ? 8 : 0) | (U === 0 ? 16 : 0) | hit << 5 | (L === U ? 128 : 0)), got; if (io.bit(ctx, v === a ? 1 : 0)) { got = a; hit = hit << 1 & 3 | 1; }
          else { hit = hit << 1 & 3; const c = [U, L, B, 0].filter((k, i, l) => k !== a && l.indexOf(k) === i); got = -1; for (let i = 0; i < c.length && got < 0; i++) if (io.bit(300 + i * 4 + (c[i] === 0 ? 1 : 0) + (a === 0 ? 2 : 0), v === c[i] ? 1 : 0)) got = c[i]; if (got < 0) got = pal[io.number(1024 + (a === 0 ? 0 : 1024), un ? 0 : find.get(v), bits)] || 0; }
          if (un) G[r + x] = got;
        } }
      if (un) for (let x = 0; x < w; x++) { const v = G[r + x]; if (v) put(x, y, z, v); }
    } }
}
/* World → bytes. Only the box around the blocks is written down, plus the size of the world, what it stands on and your own colors */
Y.pack = w => {
  const b = w.bounds(), out = [1, w.W, w.H, w.D, w.floor], pal = [], seen = new Set(); w.each((x, y, z, v) => { if (!seen.has(v)) { seen.add(v); pal.push(v); } });
  const mine = [...new Set(pal.map(v => v & 255).concat(w.floor).filter(m => m >= Y.MINE && m < Y.MINE + Y.MINES))]; out.push(mine.length); for (const m of mine) { const c = parseInt((w.mine[m] || '#ffffff').slice(1), 16); out.push(m, c >> 16, c >> 8 & 255, c & 255); }
  if (!b) { out.push(0, 0); return Uint8Array.from(out); }
  out.push(pal.length >> 8, pal.length & 255); for (const v of pal) out.push(v & 255, v >> 8); out.push(...b.slice(0, 3), b[3] - b[0] + 1, b[4] - b[1] + 1, b[5] - b[2] + 1);
  const io = new Coder(); cells(io, (x, y, z) => w.data[w.at(b[0] + x, b[1] + y, b[2] + z)], null, b[3] - b[0] + 1, b[4] - b[1] + 1, b[5] - b[2] + 1, pal); return Uint8Array.from(out.concat(io.finish()));
};
/* bytes → World. These bytes can come from a link somebody sent, so everything is checked. Throws when it isn't a build */
Y.SIZES = [16, 24, 32, 48, 64, 96, 128];
Y.unpack = u => {
  let i = 0; const nx = () => { if (i >= u.length) throw Error('too short'); return u[i++]; }; if (nx() !== 1) throw Error('not a build'); const W = nx(), H = nx(), D = nx(), floor = nx(); if (W < 4 || H < 4 || D < 4 || W > 128 || H > 96 || D > 128) throw Error('wrong size');
  const w = new World(W, H, D, MAT[floor] ? floor : 0), nm = nx(); if (nm > Y.MINES) throw Error('too many colors'); for (let k = 0; k < nm; k++) { const m = nx(), c = nx() << 16 | nx() << 8 | nx(); if (m >= Y.MINE && m < Y.MINE + Y.MINES) w.mine[m] = '#' + c.toString(16).padStart(6, '0'); }
  const n = nx() << 8 | nx(); if (!n) return w; if (n > 6000) throw Error('too many kinds'); const pal = []; for (let k = 0; k < n; k++) { const v = nx() | nx() << 8; pal.push(v && Y.valid(v) ? v : K0); } const x0 = nx(), y0 = nx(), z0 = nx(), a = nx(), b = nx(), c = nx(); if (!a || !b || !c || x0 + a > W || y0 + b > H || z0 + c > D) throw Error('does not fit');
  cells(new Coder(u.subarray(i)), null, (x, y, z, v) => { w.data[w.at(x0 + x, y0 + y, z0 + z)] = v; w.count++; }, a, b, c, pal); w.touchAll(); return w;
};
const K0 = Y.K.gray;
Y.toText = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
Y.fromText = t => { if (!/^[\w-]+$/.test(t)) throw Error('not a build'); return Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); };
if (typeof module !== 'undefined') module.exports = Y;
}
