'use strict';
// The helper robot: it looks for a way through a level by really playing it (same rules as you).
// It checks every level, shows the way when somebody is stuck, and makes sure a surprise level can be finished.
(function (root) {
  const R = typeof module !== 'undefined' ? require('./rules.js') : root.Rules, TICK = 8;   // it decides 15 times a second

  // How far is every tile from a goal, walking around the walls? (gravity doesn't matter here, it's only a hint)
  function field(L, g) {
    const n = L.w * L.h, D = new Float32Array(n).fill(1e9), rows = [[g.y * L.w + g.x]]; D[rows[0][0]] = 0;
    for (let d = 0; d < rows.length; d++) for (const i of rows[d] || []) {
      if (D[i] < d) continue; const x = i % L.w, y = (i / L.w) | 0;
      const go = (j, c) => { const k = R.HARD[L.T[j]]; if (k === 1) return; c += k === 2 ? 1 : L.T[j] === 94 ? 5 : 0; if (D[j] > d + c) { D[j] = d + c; (rows[d + c] = rows[d + c] || []).push(j); } };
      if (x) go(i - 1, 1); if (x < L.w - 1) go(i + 1, 1); if (y) go(i - L.w, 1); if (y < L.h - 1) go(i + L.w, 1); if (L.link[i] !== undefined) go(L.link[i], 1);
    }
    return D;
  }
  // Keys first (nearest one next), then the plugs of a boss, then the socket. o.gem: the gem too, on the way
  function goals(L, o) {
    const out = L.keys.map((k, n) => ({ ...k, ok: s => s.keys & 1 << n })); if (o.via) for (const v of o.via) out.push({ x: v[0], y: v[1], ok: L.T[v[1] * L.w + v[0]] === 112 ? s => s.gate > s.t + 36 && Math.abs(s.x - v[0]) < 1.2 : s => Math.abs(s.x - v[0]) < 1 && Math.abs(s.y - v[1]) < 1.2 });
    if (o.gem && L.gems.length) out.push({ ...L.gems[0], ok: s => s.gem & 1 }); L.plugs.forEach((p, n) => out.push({ ...p, ok: s => s.boss > n }));
    if (o.first === 'gem' && L.gems.length) out.unshift({ ...L.gems[0], ok: s => s.gem & 1 });
    out.push({ ...L.exit, ok: s => s.won }); return out;
  }

  const letter = a => String.fromCharCode(97 + a.x + 1 + (a.j ? 3 : 0) + (a.d ? 6 : 0));
  const unletter = c => { const k = c.charCodeAt(0) - 97; return { x: k % 3 - 1, j: k % 6 > 2, d: k > 5 }; };

  // Best-first search over real play. Makes a list of letters, one for every 8 ticks. Call .run(ms) again and again until .done
  function search(L, o = {}) {
    const G = goals(L, o), F = G.map(g => null), heap = [], seen = new Set(), greed = o.greed || 2.2, tick = o.tick || TICK, max = o.max || 60000; let n = 0;
    const push = q => { let i = heap.length; heap.push(q); while (i) { const p = (i - 1) >> 1; if (heap[p].f <= q.f) break; heap[i] = heap[p]; i = p; } heap[i] = q; };
    const pop = () => { const top = heap[0], q = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++; if (heap[c].f >= q.f) break; heap[i] = heap[c]; i = c; } heap[i] = q; } return top; };
    const dist = (s, k) => { const f = F[k] || (F[k] = field(L, G[k])), x = Math.max(0, Math.min(L.w - 1, Math.floor(s.x + R.W / 2))), y = Math.max(0, Math.min(L.h - 1, Math.floor(s.y + R.H / 2))); return f[y * L.w + x] >= 1e9 ? 60 : f[y * L.w + x] - Math.min(.9, 0); };
    const key = (s, k) => { let q = Math.floor(s.x * 3) + 600 * Math.floor(s.y * 3 + 12); q = q * 8 + Math.round(s.vx / 4) + 4; q = q * 8 + Math.max(0, Math.min(7, Math.round(s.vy / 4) + 4)); q = q * 128 + (s.g > 0 ? 1 : 0) + (s.ground ? 2 : 0) + (s.dashes ? 4 : 0) + s.pj * 8 + s.jp * 16 + (s.dash ? 32 : 0) + (s.buf ? 64 : 0); q = q * 16 + k; return L.timed || L.echo || L.chase || L.rise ? q * 40 + Math.floor(s.t / 16) % 40 : q; };
    const add = (s, p, a, k) => { while (k < G.length - 1 && G[k].ok(s)) k++; const id = key(s, k); if (seen.has(id)) return; seen.add(id); push({ s, p, a, k, f: s.t / R.HZ + greed * dist(s, k) / 7.6 + (G.length - k) * 1000 }); };
    add(o.from ? { ...o.from } : R.fresh(L), null, null, 0);
    const job = { done: false, path: null, n: 0, end: null, deep: 1e9, run(ms) {
      const stop = Date.now() + ms;
      while (heap.length && n < max) {
        const q = pop(); n++; job.n = n; const left = (G.length - q.k) * 1000 + dist(q.s, q.k); if (left < job.deep) { job.deep = left; job.end = q; }
        for (let x = 1; x > -2; x--) for (let b = 0; b < 3; b++) {
          if (b === 2 && (!q.s.dashes || q.s.cool || q.s.dash || !L.dash)) continue;
          const s = { ...q.s }, a = { x, j: b === 1, d: b === 2 }; for (let i = 0; i < tick && !s.dead && !s.won; i++) R.step(L, s, a, o.help);
          if (s.dead) continue;
          if (s.won && q.k >= G.length - 1 - (G.length > 1 && G[G.length - 2].ok(s) ? 1 : 0)) { let str = letter(a), p = q; while (p.p) { str = letter(p.a) + str; p = p.p; } job.done = true; job.path = str; job.s = s; return true; }
          if (!s.won) add(s, q, a, q.k);
        }
        if (!(n & 15) && Date.now() > stop) return false;
      }
      return job.done = true;
    } };
    return job;
  }
  // Play a list of letters again; gives the state at the end
  function replay(L, str, tick = TICK, each) { const s = R.fresh(L); for (const c of str) { const a = unletter(c); for (let i = 0; i < tick && !s.dead && !s.won; i++) { R.step(L, s, a); if (each) each(s); } } return s; }

  const api = { TICK, search, replay, unletter, letter, field };
  if (typeof module !== 'undefined') module.exports = api; else root.Robot = api;
})(typeof self !== 'undefined' ? self : this);
