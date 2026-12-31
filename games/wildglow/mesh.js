'use strict';
// Wildglow, part 4: turns a chunk into triangles. Only faces somebody could see, with soft corners (AO) and soft light; equal faces next to each other become one.
// Every corner is two numbers: place in 1/16 blocks | side | corner shade, and picture | sun | lamp | corner | sway | glow.
(root => {
  const WG = root.WG, { H, FULLV, BLOCKS, ID, CROSS, LIQ } = WG, SZ = 18, SY = 324, NN = [1, -1, SY, -SY, SZ, -SZ];
  const PB = new Uint16Array(18 * 18 * (H + 2)), PL = new Uint8Array(18 * 18 * (H + 2));   // the chunk with one cell of its neighbors around it
  const VERT = [[[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]];
  const AX = [[SY, SZ, 1, 2], [SY, SZ, 1, 2], [1, SZ, 0, 2], [1, SZ, 0, 2], [1, SY, 0, 1], [1, SY, 0, 1]], OFF = VERT.map((f, s) => f.map(c => [c[AX[s][2]] ? AX[s][0] : -AX[s][0], c[AX[s][3]] ? AX[s][1] : -AX[s][1]]));
  const MAXQ = 16000, out = [0, 1, 2].map(() => new Uint32Array(MAXQ * 8)), n = [0, 0, 0], A = new Uint32Array(4), BB = new Uint32Array(4), AO = new Uint8Array(4), FULLBOX = [0, 0, 0, 16, 16, 16];
  const lastQ = new Int32Array(6 * 16), lastK = new Int32Array(6 * 16), lastB = new Uint32Array(6 * 16);   // the face just before this one, for joining
  const load = (w, c) => {
    const at = [[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]].map(([x, z]) => w.chunkAt(c.cx + x, c.cz + z)), hi = Math.min(H, Math.max(...at.map(o => o ? o.top : 0)) + 1);
    PB.fill(ID.floor, 0, SY); PL.fill(0, 0, SY);
    for (let y = 0; y < H; y++) {
      const p = (y + 1) * SY; if (y > hi) { PB.fill(0, p, p + SY); PL.fill(240, p, p + SY); continue; }
      for (let z = -1; z < 17; z++) { const r = z < 0 ? 0 : z < 16 ? 3 : 6, q = y << 8 | (z & 15) << 4, o = p + (z + 1) * SZ, a = at[r], m = at[r + 1], b = at[r + 2]; if (m) { PB.set(m.b.subarray(q, q + 16), o + 1); PL.set(m.l.subarray(q, q + 16), o + 1); } PB[o] = a ? a.b[q + 15] : 0; PL[o] = a ? a.l[q + 15] : 240; PB[o + 17] = b ? b.b[q] : 0; PL[o + 17] = b ? b.l[q] : 240; }
    }
    PB.fill(0, (H + 1) * SY); PL.fill(240, (H + 1) * SY);
  };
  // one face of a box. i: own cell, f: side, list: 0 solid, 1 with holes, 2 water
  const face = (i, x, y, z, f, box, tex, list, flags, join) => {
    const e = f >> 1, plane = f & 1 ? box[f === 1 ? 0 : f === 3 ? 1 : 2] : box[f === 0 ? 3 : f === 2 ? 4 : 5], rim = f & 1 ? plane === 0 : plane === 16; if (rim && FULLV[PB[i + NN[f]]]) return;
    const p = rim ? i + NN[f] : i, V = VERT[f], O = OFF[f], own = PL[p], glow = flags & 1 << 24; let same = true;
    for (let k = 0; k < 4; k++) {
      const c = V[k], o = O[k], pa = p + o[0], pb = p + o[1], pc = pa + o[1], s1 = FULLV[PB[pa]], s2 = FULLV[PB[pb]], s3 = FULLV[PB[pc]], both = s1 & s2, ao = both ? 0 : 3 - s1 - s2 - s3; let sun = own >> 4, lam = own & 15, m = 1, q;
      if (!s1) { q = PL[pa]; sun += q >> 4; lam += q & 15; m++; } if (!s2) { q = PL[pb]; sun += q >> 4; lam += q & 15; m++; } if (!both && !s3) { q = PL[pc]; sun += q >> 4; lam += q & 15; m++; }
      sun = sun * 4 / m | 0; lam = glow ? 60 : lam * 4 / m | 0; AO[k] = ao;
      A[k] = ((x << 4) + box[c[0] ? 3 : 0]) | ((y << 4) + box[c[1] ? 4 : 1]) << 9 | ((z << 4) + box[c[2] ? 5 : 2]) << 18 | f << 27 | ao << 30; BB[k] = tex | sun << 8 | lam << 14 | flags; if (k && (BB[k] !== BB[0] || ao !== AO[0])) same = false;
    }
    if (n[list] >= MAXQ) return; const L = out[list];
    if (join && same && AO[0] === 3) {   // join with the face before
      const along = e ? x : z, s = f * 16 + (e ? 0 : x), k = (y << 10 | (e ? z : 0) << 5 | along) + 1, c = e ? 0 : 2, more = c ? 16 << 18 : 16;
      if (lastK[s] === k - 1 && along && lastB[s] === BB[0] && lastQ[s] >= 0) { const q = lastQ[s]; for (let v = 0; v < 4; v++) if (V[v][c]) L[q + v * 2] += more; lastK[s] = k; return; }
      lastK[s] = k; lastB[s] = BB[0]; lastQ[s] = n[list] * 8;
    }
    const q = n[list]++ * 8, t = AO[0] + AO[2] < AO[1] + AO[3] || AO[0] + AO[2] === AO[1] + AO[3] && (BB[0] >> 8 & 4095) + (BB[2] >> 8 & 4095) < (BB[1] >> 8 & 4095) + (BB[3] >> 8 & 4095) ? 1 : 0; for (let k = 0; k < 4; k++) { const v = k + t & 3; L[q + k * 2] = A[v]; L[q + k * 2 + 1] = BB[v]; }
  };
  const FLATS = new Set([ID.rail, ID.fastrail, ID.lily]);
  // which sides of a part can see each other through it (15 pairs), so caves nobody can see into are skipped
  const seen = new Uint8Array(4096), stack = new Int16Array(4096 * 6), PAIR = []; for (let a = 0, k = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) PAIR.push([1 << a | 1 << b, 1 << k++]);
  const sight = sec => {
    let full = 0; const base = (sec * 16 + 1) * SY + SZ + 1; seen.fill(0); for (let y = 0, i = 0; y < 16; y++) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++, i++) if (FULLV[PB[base + y * SY + z * SZ + x]]) { seen[i] = 1; full++; }
    if (!full) return 32767; if (full === 4096) return 0; let bits = 0;
    for (let s = 0; s < 4096; s++) { if (seen[s]) continue; const x = s & 15, y = s >> 8, z = s >> 4 & 15; if (x && x < 15 && y && y < 15 && z && z < 15) continue; let m = 0, t = 0; stack[t++] = s; seen[s] = 1;
      while (t) { const i = stack[--t], X = i & 15, Z = i >> 4 & 15, Y = i >> 8; if (X < 15) { if (!seen[i + 1]) { seen[i + 1] = 1; stack[t++] = i + 1; } } else m |= 1; if (X) { if (!seen[i - 1]) { seen[i - 1] = 1; stack[t++] = i - 1; } } else m |= 2; if (Y < 15) { if (!seen[i + 256]) { seen[i + 256] = 1; stack[t++] = i + 256; } } else m |= 4; if (Y) { if (!seen[i - 256]) { seen[i - 256] = 1; stack[t++] = i - 256; } } else m |= 8; if (Z < 15) { if (!seen[i + 16]) { seen[i + 16] = 1; stack[t++] = i + 16; } } else m |= 16; if (Z) { if (!seen[i - 16]) { seen[i - 16] = 1; stack[t++] = i - 16; } } else m |= 32; }
      for (const [p, b] of PAIR) if ((m & p) === p) bits |= b; if (bits === 32767) break; }
    return bits;
  };
  const section = sec => {
    n[0] = n[1] = n[2] = 0; lastK.fill(0); lastQ.fill(-1);
    for (let y = 0; y < 16; y++) for (let z = 0; z < 16; z++) for (let x = 0, i = (sec * 16 + y + 1) * SY + (z + 1) * SZ + 1; x < 16; x++, i++) {
      const v = PB[i]; if (!v) continue; const id = v & 255, b = BLOCKS[id];
      if (FULLV[v]) { for (let f = 0; f < 6; f++) if (!FULLV[PB[i + NN[f]]]) { const t = f === 2 ? b.tex[1] : f === 3 ? b.tex[2] : WG.FRONT.has(id) && f !== [4, 0, 5, 1][v >> 12 & 3] ? b.tex[2] : b.tex[0]; face(i, x, y, z, f, FULLBOX, t, 0, b.glow ? 1 << 24 : b.leaf ? 2 << 22 : 0, true); } continue; }
      if (LIQ[id]) { const up = (PB[i + SY] & 255) === id, lv = v >> 8 & 15, box = [0, 0, 0, 16, up ? 16 : Math.max(2, 14 - lv * 1.7 | 0), 16], fl = 3 << 22 | (b.glow ? 1 << 24 : 0), li = b.glow ? 0 : 2; for (let f = 0; f < 6; f++) { const q = PB[i + NN[f]]; if ((q & 255) === id && !(f !== 2 && f !== 3 && (q >> 8 & 15) > lv && !up && (PB[i + NN[f] + SY] & 255) !== id) || f === 2 && up) continue; face(i, x, y, z, f, box, b.tex[0], li, fl, f === 2 && !lv); } continue; }
      if (CROSS[id]) {   // plants: two crossed pictures, each a little bit out of line
        const h = b.crop ? 6 + Math.min(3, v >> 8 & 15) * 3.3 | 0 : id === ID.reed ? 16 : 15, r = WG.hash(7, x + sec * 16, y, z), dx = b.crop ? 0 : (r & 3) - 1, dz = b.crop ? 0 : (r >> 2 & 3) - 1, lo = (PB[i - SY] & 255) === ID.garden ? -1 : 0, l = PL[i], bb = b.tex[0] | (l >> 4) * 4 << 8 | (b.glow ? 60 : (l & 15) * 4) << 14 | (b.glow ? 1 << 24 : 0);
        for (let s = 0; s < 2; s++) { if (n[1] >= MAXQ) break; const q = n[1]++ * 8, L = out[1]; [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([u, t], k) => { const X = (x << 4) + 1 + u * 14 + dx, Z = (z << 4) + (s ? 15 - u * 14 : 1 + u * 14) + dz, Y = (y << 4) + (t ? h : 0) + lo; L[q + k * 2] = Math.max(0, X) | Math.max(0, Y) << 9 | Math.max(0, Z) << 18 | (6 + s) << 27 | 3 << 30; L[q + k * 2 + 1] = bb | u << 20 | t << 21 | (t ? 1 << 22 : 0); }); } continue;
      }
      if (FLATS.has(id)) { face(i, x, y, z, 2, id === ID.lily ? [0, 0, 0, 16, 1, 16] : [0, 0, 0, 16, 1, 16], b.tex[0], 1, v >> 12 & 1 && id !== ID.lily ? 1 << 25 : 0, false); continue; }
      if (id === ID.wire) { const w = f => { const q = PB[i + NN[f]] & 255; return q && WG.WIRED[q]; }, on = v & WG.ON ? 1 << 24 : 0, bx = [[6, 0, 6, 10, 1, 10]]; if (w(0)) bx.push([10, 0, 6, 16, 1, 10]); if (w(1)) bx.push([0, 0, 6, 6, 1, 10]); if (w(4)) bx.push([6, 0, 10, 10, 1, 16]); if (w(5)) bx.push([6, 0, 0, 10, 1, 6]); for (const q of bx) for (const f of [0, 1, 2, 4, 5]) face(i, x, y, z, f, q, b.tex[0], 0, on, false); continue; }
      const turf = v & 0xF00 && b.snd === 'soil' || b.snd === 'snow' && v & 0xF00, bx = WG.boxes(v), fl = b.glow ? 1 << 24 : 0, li = b.snd === 'glass' && id !== ID.stick_ && !b.glow && b.build ? 2 : 0;
      for (const q of bx) for (let f = 0; f < 6; f++) { if (li && (PB[i + NN[f]] & 255) === id && !(v & 0xF00)) continue; const t = f === 2 ? b.tex[1] : f === 3 ? b.tex[2] : turf ? b.tex[1] : WG.FRONT.has(id) && f !== [4, 0, 5, 1][v >> 12 & 3] ? b.tex[2] : b.tex[0]; face(i, x, y, z, f, q, t, li, fl, bx.length === 1); }
    }
    const t = n[0] + n[1] + n[2], buf = new Uint32Array(t * 8); buf.set(out[0].subarray(0, n[0] * 8)); buf.set(out[1].subarray(0, n[1] * 8), n[0] * 8); buf.set(out[2].subarray(0, n[2] * 8), (n[0] + n[1]) * 8);
    return { y: sec, buf, n0: n[0], n1: n[1], n2: n[2], see: sight(sec) };
  };
  WG.WIRED = new Uint8Array(256); for (const k of ['wire', 'lever', 'button', 'plate', 'eye', 'ticker', 'flipper', 'mover', 'fan', 'reaper', 'bell', 'siglamp', 'irondoor', 'door']) WG.WIRED[ID[k]] = 1;
  // mask: which of the 8 parts (16 high) to make
  WG.mesh = (w, c, mask = 255) => { load(w, c); const o = []; for (let s = 0; s < 8; s++) if (mask >> s & 1) o.push(s * 16 >= c.top + 1 ? { y: s, buf: null, n0: 0, n1: 0, n2: 0, see: 32767 } : section(s)); return o; };
  if (typeof module !== 'undefined') module.exports = WG;
})(typeof self !== 'undefined' ? self : globalThis);
