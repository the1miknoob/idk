'use strict';
/* Landia: from squares to soft lines. Finds every line between two areas once, so neighbors always fit together,
   and joins the lines to coasts, countries and borders. */
(G => {
const L = G.Landia, { W, H, N } = L, V = W + 1;
// little wobble so that nothing looks like squares
const wob = new Float32Array(V * (H + 1) * 2); { const r = L.rng(4711); for (let i = 0; i < wob.length; i++) wob[i] = (r() - .5) * .62; }
L.lines = lab => {
  const deg = new Uint8Array(V * (H + 1)), hu = new Uint8Array(V * (H + 1)), vu = new Uint8Array(V * (H + 1)), arcs = [];
  for (let y = 1; y < H; y++) for (let x = 1; x < W; x++) { const c = y * W + x, k = y * V + x; if (lab[c] !== lab[c - W]) { hu[k] = 1; deg[k]++; deg[k + 1]++; } if (lab[c] !== lab[c - 1]) { vu[k] = 1; deg[k]++; deg[k + V]++; } }
  const walk = (k, dir) => { // dir 0 right, 1 down, 2 left, 3 up
    const pts = [k]; let a, b, first = true; for (;;) { const x = k % V, y = (k - x) / V; let e; if (dir === 0) { hu[k] = 0; if (first) { a = lab[(y - 1) * W + x]; b = lab[y * W + x]; } k++; } else if (dir === 2) { k--; hu[k] = 0; if (first) { a = lab[y * W + x - 1]; b = lab[(y - 1) * W + x - 1]; } } else if (dir === 1) { vu[k] = 0; if (first) { a = lab[y * W + x]; b = lab[y * W + x - 1]; } k += V; } else { k -= V; vu[k] = 0; if (first) { a = lab[(y - 1) * W + x - 1]; b = lab[(y - 1) * W + x]; } } first = false; pts.push(k); if (deg[k] !== 2 || k === pts[0]) break; if (hu[k]) dir = 0; else if (hu[k - 1]) dir = 2; else if (vu[k]) dir = 1; else if (vu[k - V]) dir = 3; else break; }
    let p = new Float32Array(pts.length * 2); pts.forEach((k, i) => { const x = k % V; p[i * 2] = x + wob[k * 2]; p[i * 2 + 1] = (k - x) / V + wob[k * 2 + 1]; }); const loop = pts[0] === k && deg[k] === 2, n = pts.length;
    for (let t = 0; t < 2 && n > 3; t++) { const q = p.slice(); for (let i = loop ? 0 : 1; i < n - 1; i++) { const h = i ? i - 1 : n - 2, j = i + 1; q[i * 2] = (p[h * 2] + 2 * p[i * 2] + p[j * 2]) / 4; q[i * 2 + 1] = (p[h * 2 + 1] + 2 * p[i * 2 + 1] + p[j * 2 + 1]) / 4; } if (loop) { q[n * 2 - 2] = q[0]; q[n * 2 - 1] = q[1]; } p = q; }
    let x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0; for (let i = 0; i < n; i++) { const x = p[i * 2], y = p[i * 2 + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } arcs.push({ a, b, p, n, s: pts[0], e: k, loop, x0, x1, y0, y1 });
  };
  for (let k = V; k < V * H; k++) if (deg[k] > 2) { if (hu[k]) walk(k, 0); if (vu[k]) walk(k, 1); if (hu[k - 1]) walk(k, 2); if (vu[k - V]) walk(k, 3); }
  for (let k = V; k < V * H; k++) { if (hu[k]) walk(k, 0); if (vu[k]) walk(k, 1); } return arcs;
};
// draw one line into a path, forwards or backwards
const trace = (P, s, back, go) => { const p = s.p, n = s.n, at = i => (back ? n - 1 - i : i) * 2; let k = at(0); if (go) P.moveTo(p[k], p[k + 1]); for (let i = 1; i < n - 1; i++) { k = at(i); const j = at(i + 1), last = i === n - 2; P.quadraticCurveTo(p[k], p[k + 1], last ? p[j] : (p[k] + p[j]) / 2, last ? p[j + 1] : (p[k + 1] + p[j + 1]) / 2); } if (n === 2) { k = at(1); P.lineTo(p[k], p[k + 1]); } };
// the outline of everything that `inside` says yes to
L.outline = (arcs, inside) => { const P = new Path2D(), use = [], at = new Map(); for (const s of arcs) if (inside(s.a) !== inside(s.b)) { if (s.loop) { trace(P, s, false, true); P.closePath(); } else { use.push(s); for (const k of [s.s, s.e]) { if (!at.has(k)) at.set(k, []); at.get(k).push(s); } } } const done = new Set(); for (const s0 of use) { if (done.has(s0)) continue; let s = s0, back = false, go = true; for (let t = 0; t < 9999; t++) { done.add(s); trace(P, s, back, go); go = false; const k = back ? s.s : s.e; if (k === s0.s) break; const nx = at.get(k).find(q => !done.has(q)); if (!nx) break; back = nx.s !== k; s = nx; } P.closePath(); } return P; };
L.edges = (arcs, yes) => { const P = new Path2D(); for (const s of arcs) if (yes(s)) trace(P, s, false, true); return P; };
L.trace = trace;
// soft lines through the middle of squares, for rivers and roads
L.soft = (cells, seed = 1) => { const n = cells.length, p = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const c = cells[i], x = c % W, y = (c - x) / W, k = (y * V + x) * 2; p[i * 2] = x + .5 + wob[k] * .8; p[i * 2 + 1] = y + .5 + wob[k + 1] * .8; } const q = p.slice(); for (let i = 1; i < n - 1; i++) { q[i * 2] = (p[i * 2 - 2] + 2 * p[i * 2] + p[i * 2 + 2]) / 4; q[i * 2 + 1] = (p[i * 2 - 1] + 2 * p[i * 2 + 1] + p[i * 2 + 3]) / 4; } return { p: q, n }; };
L.label = w => { const l = new Int32Array(N); for (let c = 0; c < N; c++) l[c] = w.water[c] === 1 ? 0 : w.water[c] === 2 ? 20000 + w.lake[c] : !w.prov || w.prov[c] < 0 ? 1 : 2 + w.prov[c]; return l; };
})(globalThis);
