'use strict';
/* Blockford, part 2: the land. A few waves of soft noise make hills, rivers, coasts and woods. */
if (typeof module !== 'undefined') Object.assign(globalThis, require('./sim.js'));
const LANDS = { river: ['River', '🌊'], coast: ['Coast', '🏖'], islands: ['Islands', '🌴'], lake: ['Lake', '💧'], hills: ['Hills', '⛰'], plain: ['Flat land', '🌾'] };
function makeLand(type, seed, N = 64) {
  const S = City(N, seed), rnd = S.rnd, A = N * N, grid = [], G = 17; for (let i = 0; i < G * G * 3; i++) grid.push(rnd());
  const wave = (x, y, f, o) => { x = x / N * f; y = y / N * f; const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), g = (p, q) => grid[((p % G + G) % G) + ((q % G + G) % G) * G + o * G * G]; return (g(a, b) * (1 - s) + g(a + 1, b) * s) * (1 - t) + (g(a, b + 1) * (1 - s) + g(a + 1, b + 1) * s) * t; };
  const turnR = rnd() < .5, phase = rnd() * 6, bend = 5 + rnd() * 5, wild = type === 'hills' ? 1.7 : type === 'plain' ? .3 : 1;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = x + y * N, a = turnR ? x : y, b = turnR ? y : x, big = wave(x, y, 4, 0), small = wave(x, y, 10, 1), cx = x - N / 2 + .5, cy = y - N / 2 + .5, far = Math.hypot(cx, cy) / N; let v = 1;
    const hill = Math.max(0, big * .75 + small * .35 - .56) * 9 * wild * clamp((far - .14) * 6, 0, 1); v = 1 + hill;
    if (type === 'river') { const mid = N * .5 + Math.sin(a / N * 5 + phase) * bend * .7 + N * .2, w = 2.6 + Math.sin(a / 9 + phase) * .9, q = Math.abs(b - mid); if (q < w) v = 0; else if (q < w + 3) v = Math.min(v, 1); }
    else if (type === 'coast') { const line = N * .74 + Math.sin(a / N * 7 + phase) * 4 + (small - .5) * 7; if (b > line) v = 0; else if (b > line - 3) v = 1; }
    else if (type === 'lake') { const q = Math.hypot(cx - N * .2, cy + N * .17) + (small - .5) * 9; if (q < N * .16) v = 0; else if (q < N * .16 + 2.5) v = 1; }
    else if (type === 'islands') { let q = 9; for (const [px, py, r] of [[0, 0, .2], [-.33, -.27, .14], [.34, -.24, .15], [-.3, .31, .15], [.33, .33, .13], [.02, -.42, .08]]) q = Math.min(q, Math.hypot(cx / N - px, cy / N - py) / r); q += (small - .5) * .55; v = q > 1 ? 0 : 1 + Math.max(0, hill * .5); }
    else if (type === 'plain' || type === 'hills') { if (Math.hypot(cx + N * .28, cy - N * .3) + (small - .5) * 6 < N * .09) v = 0; }
    S.h[i] = clamp(Math.floor(v), 0, 6); if (S.h[i] && wave(x, y, 8, 2) * .7 + wave(x, y, 15, 1) * .4 > .6 + (far < .16 ? .2 : 0)) S.g[i] = 1; else if (S.h[i] > 1 && rnd() < .04) S.g[i] = 2;
  }
  // the road from the next town: from the edge to the middle
  const m = N >> 1, way = type === 'islands' ? [[-1, 0]] : [[-1, 0], [0, -1], [1, 0]]; let best = null; for (const [dx, dy] of way) { let wet = 0, up = 0, last = 1; for (let s = 0; s <= m; s++) { const i = m + dx * Math.min(s, dx < 0 ? m : m - 1) + (m + dy * Math.min(s, m)) * N; if (!S.h[i]) wet++; if (Math.abs((S.h[i] || 1) - last) > 1) up++; last = S.h[i] || 1; } const score = wet * 2 + up * 4; if (!best || score < best[0]) best = [score, dx, dy]; }
  let [, dx, dy] = best, x = dx < 0 ? 0 : dx > 0 ? N - 1 : m, y = dy < 0 ? 0 : m; S.gate = [x + y * N]; let last = S.h[x + y * N] || 1; while (x !== m || y !== m) { const i = x + y * N; if (S.h[i]) S.h[i] = last = clamp(S.h[i], last - 1, last + 1); else last = 1; S.k[i] = 1; S.g[i] = 0; x -= dx; y -= dy; } for (let q = -3; q < 5; q++) { const i = (dy ? m + q : m) + (dy ? m : m + q) * N; if (S.h[i]) { S.k[i] = 1; S.g[i] = 0; S.h[i] = 1; } }
  for (let y = m - 7; y < m + 8; y++) for (let x = m - 7; x < m + 8; x++) { const i = x + y * N; if (S.h[i] > 1 && Math.hypot(x - m, y - m) < 7) S.h[i] = Math.max(1, S.h[i] - 1); if (Math.hypot(x - m, y - m) < 4 && S.g[i]) S.g[i] = 0; }
  S.fresh(); return S;
}
if (typeof module !== 'undefined') module.exports = Object.assign({ makeLand, LANDS }, require('./sim.js'));
