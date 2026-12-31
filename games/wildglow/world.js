'use strict';
// Wildglow, part 3: the chunks that are awake in memory, and light. Sun and lamps flow from cell to cell (0 to 15) and lose one step each.
(root => {
  const WG = root.WG, { CH, H, OPV, LITE } = WG, key = WG.ckey;
  // light queues, big enough to never grow while playing
  let qc = [], qi = new Int32Array(1 << 17), rc = [], ri = new Int32Array(1 << 17), rl = new Uint8Array(1 << 17), qn = 0; const QM = (1 << 17) - 1;
  const step = (c, i, d) => {   // the neighbor cell; sets nc and returns its number (or -1)
    switch (d) {
      case 0: if ((i & 15) < 15) { nc = c; return i + 1; } nc = c.n[0]; return nc ? i - 15 : -1;
      case 1: if (i & 15) { nc = c; return i - 1; } nc = c.n[1]; return nc ? i + 15 : -1;
      case 2: nc = c; return i < (H - 1) << 8 ? i + 256 : -1;
      case 3: nc = c; return i >= 256 ? i - 256 : -1;
      case 4: if ((i & 240) < 240) { nc = c; return i + 16; } nc = c.n[2]; return nc ? i - 240 : -1;
      default: if (i & 240) { nc = c; return i - 16; } nc = c.n[3]; return nc ? i + 240 : -1;
    }
  }; let nc = null;
  WG.World = class {
    constructor(land) { this.land = land; this.map = new Map(); this.grid = new Array(4096).fill(null); this.edits = new Map(); this.track = false; }
    chunkAt(cx, cz) { const c = this.grid[(cx & 63) | (cz & 63) << 6]; return c && c.cx === cx && c.cz === cz ? c : null; }
    get(x, y, z) { if (y < 0) return WG.ID.floor; if (y >= H) return 0; const c = this.chunkAt(x >> 4, z >> 4); return c ? c.b[y << 8 | (z & 15) << 4 | x & 15] : WG.ID.floor; }
    light(x, y, z) { if (y >= H) return 240; const c = y < 0 ? null : this.chunkAt(x >> 4, z >> 4); return c ? c.l[y << 8 | (z & 15) << 4 | x & 15] : 0; }
    has(x, z) { return !!this.chunkAt(x >> 4, z >> 4); }
    add(cx, cz, b, l) {
      const c = { cx, cz, b, l, n: [null, null, null, null], dirty: 0, lit: !!l, top: 0 }, k = key(cx, cz), old = this.map.get(k); if (old) this.drop(old);
      this.map.set(k, c); this.grid[(cx & 63) | (cz & 63) << 6] = c; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([x, z], d) => { const o = this.chunkAt(cx + x, cz + z); if (o) { c.n[d] = o; o.n[d ^ 1] = c; } });
      for (let i = b.length - 1; i >= 0; i--) if (b[i]) { c.top = (i >> 8) + 1; break; } return c;
    }
    drop(c) { this.map.delete(key(c.cx, c.cz)); const g = (c.cx & 63) | (c.cz & 63) << 6; if (this.grid[g] === c) this.grid[g] = null; c.n.forEach((o, d) => { if (o) o.n[d ^ 1] = null; }); c.n = [null, null, null, null]; }
    // make a chunk here (worker and Node): ground, what players changed, light
    ensure(cx, cz) {
      const c0 = this.chunkAt(cx, cz); if (c0) return c0; const b = this.land.chunk(cx, cz), e = this.edits.get(key(cx, cz)); if (e) for (const [i, v] of e) b[i] = v;
      const c = this.add(cx, cz, b, null); this.lightUp(c); return c;
    }
    keep(c, i, v) { const k = key(c.cx, c.cz); let e = this.edits.get(k); if (!e) this.edits.set(k, e = new Map()); e.set(i, v); }
    // change a cell. Light is worked out again when this world does its own light (c.lit)
    set(x, y, z, v) {
      if (y < 0 || y >= H) return false; const c = this.chunkAt(x >> 4, z >> 4); if (!c) return false; const i = y << 8 | (z & 15) << 4 | x & 15, o = c.b[i]; if (o === v) return false;
      c.b[i] = v; if (v && y >= c.top) c.top = y + 1; this.keep(c, i, v); if (this.remote) return true; this.mark(c, i); this.relight(c, i, o, v); return true;
    }
    mark(c, i) {   // which 16×16×16 parts have to be drawn again
      if (!this.track) return; const y = i >> 8, x = i & 15, z = i >> 4 & 15; let m = 1 << (y >> 4); if ((y & 15) === 0 && y) m |= 1 << (y >> 4) - 1; if ((y & 15) === 15 && y < H - 1) m |= 1 << (y >> 4) + 1; c.dirty |= m; this.touched.add(c);
      const go = o => { if (o) { o.dirty |= m; this.touched.add(o); } }; if (x === 15) go(c.n[0]); if (x === 0) go(c.n[1]); if (z === 15) go(c.n[2]); if (z === 0) go(c.n[3]);
      if ((x === 0 || x === 15) && (z === 0 || z === 15)) { const o = c.n[x ? 0 : 1]; if (o) go(o.n[z ? 2 : 3]); }
    }
    spread(sun) {   // everything in the queue passes its light on
      const s = sun ? 4 : 0, keepMask = sun ? 15 : 240; let head = 0; const trk = this.track;
      while (head !== qn) {
        const c = qc[head], i = qi[head]; head = head + 1 & QM; const L = c.l[i] >> s & 15; if (L < 2) continue;
        for (let d = 0; d < 6; d++) { const j = step(c, i, d); if (j < 0) continue; const o = nc, op = OPV[o.b[j]]; if (op > 14) continue; const v = sun && d === 3 && !op ? L : L - (op || 1); if (v > (o.l[j] >> s & 15)) { o.l[j] = o.l[j] & keepMask | v << s; if (trk) this.mark(o, j); qc[qn] = o; qi[qn] = j; qn = qn + 1 & QM; } }
      }
      qn = 0;
    }
    lightUp(c) {
      const l = c.l = new Uint8Array(CH * CH * H), b = c.b, hm = new Uint8Array(256), top = c.top; l.fill(240, top << 8); let hi = 0;
      for (let i = 0; i < 256; i++) { let L = 15, y = top - 1, first = 0; for (; y >= 0 && L; y--) { const o = OPV[b[y << 8 | i]]; if (o) { if (!first) first = y + 1; L -= o; if (L <= 0) break; } l[y << 8 | i] = L << 4; if (L < 2) break; } hm[i] = first; if (first > hi) hi = first; }
      for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) { const i = z << 4 | x, m = Math.max(x ? hm[i - 1] : hi, x < 15 ? hm[i + 1] : hi, z ? hm[i - 16] : hi, z < 15 ? hm[i + 16] : hi, hm[i]); for (let y = Math.min(top, m); y >= 0; y--) { const j = y << 8 | i; if (l[j] < 32) { if (y < hm[i]) break; continue; } qc[qn] = c; qi[qn++] = j; } }
      const edge = sun => { const s = sun ? 4 : 0; for (let d = 0; d < 4; d++) { const o = c.n[d]; if (!o || !o.lit) continue; const m = Math.min(H - 1, Math.max(top, o.top)); for (let a = 0; a < 16; a++) { const i0 = d === 0 ? a << 4 | 15 : d === 1 ? a << 4 : d === 2 ? 240 | a : a, j0 = d === 0 ? a << 4 : d === 1 ? a << 4 | 15 : d === 2 ? a : 240 | a; for (let y = 0; y <= m; y++) { const p = l[y << 8 | i0] >> s & 15, q = o.l[y << 8 | j0] >> s & 15; if (p > q + 1) { qc[qn] = c; qi[qn++] = y << 8 | i0; } else if (q > p + 1) { qc[qn] = o; qi[qn++] = y << 8 | j0; } } } } };
      c.lit = true; const t = this.track; this.track = false; edge(1); this.spread(1);
      for (let i = 0, n = top << 8; i < n; i++) if (LITE[b[i] & 255]) { const v = WG.liteOf(b[i]); if (v) { l[i] = l[i] & 240 | v; qc[qn] = c; qi[qn++] = i; } } edge(0); this.spread(0); this.track = t;
    }
    // after one cell changed: take away light that came through it, then let the rest flow back in
    relight(c, i, o, v) {
      const opNew = OPV[v], opOld = OPV[o], liNew = WG.liteOf(v), liOld = WG.liteOf(o); if (opNew === opOld && liNew === liOld) return;
      for (const sun of [1, 0]) {
        const s = sun ? 4 : 0, km = sun ? 15 : 240; let rn = 0, h = 0; const old = c.l[i] >> s & 15; qn = 0;
        if (old) { c.l[i] &= km; this.mark(c, i); rc[rn] = c; ri[rn] = i; rl[rn++] = old; }
        while (h < rn && rn < QM - 6) { const a = rc[h], k = ri[h], L = rl[h++]; for (let d = 0; d < 6; d++) { const j = step(a, k, d); if (j < 0) continue; const w = nc, q = w.l[j] >> s & 15; if (!q) continue; if (q < L || sun && d === 3 && q === L) { w.l[j] &= km; this.mark(w, j); rc[rn] = w; ri[rn] = j; rl[rn++] = q; } else { qc[qn] = w; qi[qn] = j; qn = qn + 1 & QM; } } }
        if (!sun) { for (let k = 0; k < rn; k++) { const e = WG.liteOf(rc[k].b[ri[k]]); if (e) { rc[k].l[ri[k]] = rc[k].l[ri[k]] & km | e; qc[qn] = rc[k]; qi[qn] = ri[k]; qn = qn + 1 & QM; } } if (liNew) { c.l[i] = c.l[i] & km | liNew; qc[qn] = c; qi[qn] = i; qn = qn + 1 & QM; this.mark(c, i); } }
        else if (i >= (H - 1) << 8) { c.l[i] |= 240; qc[qn] = c; qi[qn] = i; qn = qn + 1 & QM; }
        if (opNew < 15) for (let d = 0; d < 6; d++) { const j = step(c, i, d); if (j >= 0 && nc.l[j] >> s & 15) { qc[qn] = nc; qi[qn] = j; qn = qn + 1 & QM; } }
        this.spread(sun);
      }
      qc.length = Math.min(qc.length, 40000); rc.length = 0;
    }
  };
  // lamps can be off: signal lamps glow only with power, old lamps only when they are awake
  const { ID, ON } = WG; WG.liteOf = v => { const id = v & 255; return id === ID.siglamp ? (v & ON ? 14 : 0) : id === ID.heart || id === ID.townlamp ? (v & ON ? 15 : 3) : LITE[id]; };
  LITE[ID.siglamp] = LITE[ID.heart] = LITE[ID.townlamp] = 1;
  if (typeof module !== 'undefined') module.exports = WG;
})(typeof self !== 'undefined' ? self : globalThis);
