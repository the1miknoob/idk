'use strict';
// Block Pop, the computer player: gives hints, shows how it could have fit, plays against you, and checked all levels.
const BPAI = (() => {
  const P = typeof BP !== 'undefined' ? BP : require('./rules.js'), { N, SH, count, masks, step, free } = P;
  // What a good board is: few blocks, smooth edges, no single holes, room for the big pieces. (The numbers were found by letting it play thousands of games.)
  const W = { full: 1, edge: 0.75, hole: 3.2, big: 4.5, bar: 2.2, line: 2.5, goal: 9, near: 0.09 };
  const some = n => n > 3 ? 1.9 : [0, 1, 1.4, 1.7][n];
  function rate(S, w = W) {
    const lo = S.lo, hi = S.hi, e = ~lo, f = ~hi;
    const edge = count((lo ^ lo >>> 1) & 0x7f7f7f7f) + count((hi ^ hi >>> 1) & 0x7f7f7f7f) + count((lo ^ lo >>> 8) & 0xffffff) + count((hi ^ hi >>> 8) & 0xffffff) + count((lo >>> 24 ^ hi) & 255)
      + count(e & 0x818181ff) + count(f & 0xff818181);
    const hole = count(e & (lo << 1 | 0x01010101) & (lo >>> 1 | 0x80808080) & (lo << 8 | 255) & (lo >>> 8 | hi << 24)) + count(f & (hi << 1 | 0x01010101) & (hi >>> 1 | 0x80808080) & (hi << 8 | lo >>> 24) & (hi >>> 8 | 0xff000000));
    const a = e & e >>> 1 & e >>> 2 & 0x3f3f3f3f, b = f & f >>> 1 & f >>> 2 & 0x3f3f3f3f;   // three free in a row
    const a1 = a >>> 8 | b << 24, b1 = b >>> 8, a2 = a >>> 16 | b << 16, b2 = b >>> 16, big = count(a & a1 & a2) + count(b & b1 & b2);
    const across = count(a & e >>> 3 & e >>> 4 & 0x0f0f0f0f) + count(b & f >>> 3 & f >>> 4 & 0x0f0f0f0f);
    const down = count(e & (e >>> 8 | f << 24) & (e >>> 16 | f << 16) & (e >>> 24 | f << 8) & f);
    let v = w.big * some(big) + w.bar * (some(across) + some(down)) - w.full * (count(lo) + count(hi)) - w.edge * edge - w.hole * hole;
    if (!S.plain) v -= todo(S, w);
    return v;
  }
  const LINES = []; for (let r = 0; r < N; r++) LINES.push(r < 4 ? [255 << r * 8, 0] : [0, 255 << (r - 4) * 8]); for (let c = 0; c < N; c++) LINES.push([0x01010101 << c, 0x01010101 << c]);
  function todo(S, w) {   // how much of the level is still to do, and how close the lines with something in them are
    const c = count; let v;
    if (S.fill) return w.goal * 0.7 * (c(S.fl) + c(S.fh)) + 5 * (c(S.fl & S.lo) + c(S.fh & S.hi));   // (places to cover, worse if something is in the way)
    v = w.goal * (c(S.gl) + c(S.gh) + c(S.il) + c(S.ih) + c(S.jl) + c(S.jh) + c(S.fl) + c(S.fh) + 1.8 * (c(S.yl) + c(S.yh)) + 0.6 * (c(S.ql) + c(S.qh)) + 2.4 * (c(S.bl) + c(S.bh)));
    const gl = S.gl | S.il | S.fl | S.yl | S.bl, gh = S.gh | S.ih | S.fh | S.yh | S.bh, bl = S.bl | S.yl, bh = S.bh | S.yh;
    for (const [a, b] of LINES) { const g = c(gl & a) + c(gh & b); if (g) { const n = c(S.lo & a) + c(S.hi & b); v -= w.near * n * n * Math.min(4, g + 2 * (c(bl & a) + c(bh & b))); } }
    return v;
  }
  // The strong player: looks at every order of the pieces and keeps the best boards on the way. → { path: [{ from, r, c }], all: did everything fit? }
  function plan(G, width = 26, w = W) {
    const items = G.tray.map((p, i) => p && { p, from: i }).filter(Boolean), must = items.length; if (G.keep) items.push({ p: G.keep, from: 9 });
    let front = [{ S: masks(G), used: 0, g: 0, path: [], put: 0 }], best = null;
    for (let d = 0; d < items.length; d++) {
      const next = new Map();
      for (const f of front) items.forEach((it, i) => {
        if (f.used >> i & 1) return;
        for (const p of SH[it.p.id].at) {
          if (!free(f.S, p)) continue;
          let gl = 0, gh = 0; if (it.p.g) { const [y, x] = SH[it.p.id].cells[it.p.g[0]], n = (p.r + y) * N + p.c + x; if (n < 32) gl = 1 << n; else gh = 1 << (n - 32); }
          const T = step(f.S, p.lo, p.hi, gl, gh), g = f.g + w.line * T.n * T.n - (it.from === 9 ? 2 : 0), v = g + rate(T, w), used = f.used | 1 << i, key = `${T.lo},${T.hi},${used}`, old = next.get(key);
          if (!old || old.v < v) next.set(key, { S: T, used, g, v, path: [...f.path, { from: it.from, r: p.r, c: p.c }], put: f.put + (it.from < 9) });
        }
      });
      if (!next.size) break;
      front = [...next.values()].sort((a, b) => b.v - a.v).slice(0, width);
      for (const f of front) if (!best || f.put > best.put || (f.put === best.put && f.v > best.v)) best = f;
    }
    return { path: best ? best.path : [], all: !!best && best.put >= must, v: best ? best.v : -1e9 };
  }
  // A simple player: one piece after the other, looks only at lines and neighbors. noise: 0 = careful, 1 = quite clumsy.
  function simple(G, noise = 0.3, rand = Math.random) {
    let best = null;
    for (const from of [...G.tray.keys(), 9]) {
      const p = P.at(G, from); if (!p) continue;
      for (const q of P.fits(G, p.id)) {
        const cells = SH[p.id].cells.map(([y, x]) => (q.r + y) * N + q.c + x), l = P.linesWith(G, cells); let touch = 0;
        for (const i of cells) { const r = i / N | 0, c = i % N; if (!r || G.c[i - N]) touch++; if (r === 7 || G.c[i + N]) touch++; if (!c || G.c[i - 1]) touch++; if (c === 7 || G.c[i + 1]) touch++; }
        let v = 12 * (l.rows.length + l.cols.length) + touch + noise * 14 * rand() + (from === 9 ? -4 : 0);
        if (G.need) for (const i of P.lineCells(l.rows, l.cols)) if (G.k[i] || G.ice[i] || G.f[i]) v += 5;
        if (G.need && G.goal.fill) for (const i of cells) v += G.f[i] ? 3 : -2;
        if (!best || v > best.v) best = { v, from, r: q.r, c: q.c };
      }
    }
    return best;
  }
  // Two players on one board: what do I win with this move, and what does it leave for the other one? (pieces 0 to 2 are mine, 3 to 5 theirs; level 1 to 3)
  function duel(G, level, rand = Math.random) {
    const S = masks(G), gain = (lo, hi) => { const n = P.sweep(lo, hi); const [ml, mh] = P.last(); return n * (count(ml) + count(mh)); }; let best = null;
    for (let from = 0; from < 3; from++) { const p = G.tray[from]; if (!p) continue; for (const q of SH[p.id].at) {
      if (!free(S, q)) continue; const mine = gain(S.lo | q.lo, S.hi | q.hi); let v = mine + rand() * (level === 1 ? 14 : 1);
      if (level > 1) { const T = step(S, q.lo, q.hi); let reply = 0; for (let j = 3; j < 6; j++) if (G.tray[j]) for (const o of SH[G.tray[j].id].at) if (free(T, o)) reply = Math.max(reply, gain(T.lo | o.lo, T.hi | o.hi)); v -= reply * (level === 2 ? .45 : .95); }
      if (level > 2) v += SH[p.id].n * .15; if (!best || v > best.v) best = { v, from, r: q.r, c: q.c };
    } }
    return best;
  }
  // Let somebody play a whole game. who: 'strong', 'simple' or 'clumsy'
  function play(G, who, most = 400, rand = Math.random) {
    while (!G.over && G.n < most) {
      if (P.stuck(G)) { G.over = 'stuck'; break; }
      if (who === 'strong') {
        const { path } = plan(G);
        if (!path.length) { const i = G.tray.findIndex(Boolean); if (!G.keep && i >= 0) { P.keep(G, i); continue; } G.over = 'stuck'; break; }
        const left = G.tray.filter(Boolean).length; let d = 0;
        for (const m of path) { if (G.over || G.n >= most) break; const e = P.put(G, m.from, m.r, m.c); d++; if (e.dealt || G.need) break; }
        if (!d) break; void left;
      } else {
        const m = simple(G, who === 'simple' ? 0.15 : 0.9, rand);
        if (!m) { const i = G.tray.findIndex(Boolean); if (!G.keep && i >= 0) { P.keep(G, i); continue; } G.over = 'stuck'; break; }
        P.put(G, m.from, m.r, m.c);
      }
    }
    return G;
  }
  return { W, rate, plan, simple, play, duel };
})();
if (typeof module !== 'undefined') module.exports = BPAI;
