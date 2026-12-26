'use strict';
// Block Pop, puzzles: "pop everything with exactly these pieces". Made backwards from the empty board, so there is always a way.
const BPPuzzle = (() => {
  const P = typeof BP !== 'undefined' ? BP : require('./rules.js'), { N, SH } = P;
  const LINE = n => Array.from({ length: N }, (_, k) => n < N ? n * N + k : k * N + n - N), full = S => { const o = []; for (let n = 0; n < 16; n++) if (LINE(n).every(i => S.has(i))) o.push(n); return o; };
  function make(name, n) {   // the same name always gives the same puzzle: that's how everybody gets the same one each day
    const R = { seed: P.seedOf(name) }, rnd = () => P.rnd(R), any = a => a[Math.floor(rnd() * a.length)]; let last = null;
    for (let t = 0; t < 300; t++) {
      let S = new Set(); const way = [];
      for (let j = 0; j < n; j++) {
        let done = false;
        for (let k = 0; k < 40 && !done; k++) {
          const open = []; for (let l = 0; l < 16; l++) if (LINE(l).every(i => !S.has(i))) open.push(l);
          const L = new Set(), want = j === 0 ? 2 + (rnd() < .4) : rnd() < .62 ? 1 + (rnd() < .3) : 0; for (let x = 0; x < want && open.length; x++) L.add(any(open));
          if (!j && !L.size) continue;
          const F = new Set(S); L.forEach(l => LINE(l).forEach(i => F.add(i))); if (full(F).length !== L.size) continue;
          for (let y = 0; y < 60 && !done; y++) {
            const s = any(SH.filter(s => s.n > 2 && s.id < 37)), p = any(s.at), cells = s.cells.map(([a, b]) => (p.r + a) * N + p.c + b);
            if (!cells.every(i => F.has(i)) || ![...L].every(l => LINE(l).some(i => cells.includes(i)))) continue;
            cells.forEach(i => F.delete(i)); S = F; way.unshift({ id: s.id, r: p.r, c: p.c }); done = true;
          }
        }
        if (!done) break;
      }
      if (way.length < n) continue; last = { cells: [...S], way };
      if (S.size >= 9 && S.size <= 40 && new Set(way.map(w => w.id)).size > 1) break;
    }
    const cols = way => way.map((w, i) => 1 + (i * 3 + 1) % 8), order = last.way.map((_, i) => i).sort(() => rnd() - .5), col = cols(last.way);
    return { cells: last.cells, way: last.way, tray: order.map(i => ({ id: last.way[i].id, c: col[i] })) };
  }
  const start = (name, n) => { const z = make(name, n), G = P.start({ mode: 'puzzle', noDeal: true, seed: 1 }); z.cells.forEach(i => { G.c[i] = 1 + ((i >> 3) * 2 + (i % N >> 1)) % 8; }); G.tray = z.tray; G.canKeep = false; return { G, way: z.way }; };
  // Which move comes next on the known way? null = this board isn't on it
  function next(first, way, G) {
    const S = P.masks(first); let T = S; const now = P.masks(G), left = G.tray.filter(Boolean).map(p => p.id).sort().join();
    for (let j = 0; j < way.length; j++) { if (T.lo === now.lo && T.hi === now.hi && way.slice(j).map(w => w.id).sort().join() === left) return way[j]; const w = way[j], p = SH[w.id].at.find(p => p.r === w.r && p.c === w.c); T = P.step(T, p.lo, p.hi); }
    return null;
  }
  return { make, start, next };
})();
if (typeof module !== 'undefined') module.exports = BPPuzzle;
