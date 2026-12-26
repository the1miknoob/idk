'use strict';
/* maps.js: draws a new map from a number (the seed). The same number always gives the same map. */
(function (root) {
const FL = root.FL || require('./rules.js');
/* ✏️ EDIT: kinds and sizes of maps [width, height] */
FL.KINDS = { land: 'One big country', isles: 'Islands', twins: 'Two continents', pass: 'Mountain pass', lake: 'Big lake' };
FL.SIZES = { small: [17, 12], medium: [23, 16], large: [31, 21] };
FL.make = (o = {}) => { for (let k = 0; k < 30; k++) { const m = draw(o, (o.seed || 1) * 977 + k * 7919); if (m) return m; } return draw(Object.assign({}, o, { kind: 'land' }), 5) || draw({ kind: 'land', size: o.size, teams: 2 }, 5); };
function draw(o, seed) {
  const R = { seed: seed | 0 }, rnd = () => FL.rnd(R), [w, h] = FL.SIZES[o.size] || FL.SIZES.small, n = w * h, N = Math.max(2, Math.min(6, o.teams || 2)), kind = o.kind || 'land', nb = FL.neigh(w, h), t = new Array(n).fill('.'), b = [], u = [], used = new Set();
  const sh = { w, h, g: { q: [], r: [] } }; for (let i = 0; i < n; i++) { const x = i % w; sh.g.q[i] = x; sh.g.r[i] = (i / w | 0) - (x - (x & 1)) / 2; } const dist = (a, c) => FL.dist(sh, a, c), X = i => i % w, Y = i => (i / w | 0) + (X(i) & 1 ? .5 : 0), at = (x, y) => Math.max(0, Math.min(h - 1, Math.round(y))) * w + Math.max(0, Math.min(w - 1, Math.round(x)));
  // soft random hills: a few waves with random directions
  const waves = f => { const W = Array.from({ length: 7 }, () => [(rnd() - .5) * f, (rnd() - .5) * f, rnd() * 6.3]); return i => W.reduce((a, q) => a + Math.sin(X(i) * q[0] + Y(i) * q[1] + q[2]), 0) / 7; };
  const land = waves(1.1), wood = waves(1.9), rock = waves(1.6), cx = (w - 1) / 2, cy = (h - .5) / 2, turn = N === 2 ? (rnd() < .5 ? .35 : -.35) + Math.PI : rnd() * 6.3, hq = [];
  for (let k = 0; k < N; k++) { const a = turn + k * 2 * Math.PI / N, c = Math.cos(a), q = Math.sin(a), m = Math.max(Math.abs(c), Math.abs(q)) ** .35; hq.push(at(cx + c / m * (w * .39), cy + q / m * (h * .35))); }
  for (let a = 0; a < N; a++) for (let c = 0; c < a; c++) if (dist(hq[a], hq[c]) < Math.min(7, w * .3)) return null;
  for (let i = 0; i < n; i++) { // sea and land
    const ex = Math.abs(X(i) - cx) / (w / 2), ey = Math.abs(Y(i) - cy) / (h / 2), edge = Math.max(ex, ey), home = Math.min(...hq.map(q => dist(q, i))); let v = land(i) * .9 + .55 - edge ** 5 * 1.1;
    if (kind === 'isles') v = land(i) * 1.5 - .16 - edge ** 4 * .5; if (kind === 'twins') v = land(i) * .6 + Math.abs(X(i) - cx + land(i) * 2) / w * 3.2 - .28 - edge ** 6 * .4; if (kind === 'lake') v = land(i) * .5 + Math.hypot(ex, ey) * 1.5 - .62 - edge ** 8 * .3; if (kind === 'pass') v += .25;
    v += home < 4 ? 1 - home * .2 : 0; if (v < 0) t[i] = '~'; else { const m = rock(i) + (home < 3 ? -1 : 0), f = wood(i) + (home < 2 ? -1 : 0); if (kind === 'pass' && Math.abs(X(i) - cx + land(i) * 2.5) < 1.1) t[i] = 'm'; else if (m > .42) t[i] = 'm'; else if (m > .27) t[i] = 'h'; else if (f > .22) t[i] = 'f'; else if (f < -.62 && m < 0) t[i] = 's'; }
  }
  for (let i = 0; i < n; i++) if (t[i] === '~') { let c = 0; for (let d = 0; d < 6; d++) { const j = nb[i * 6 + d]; if (j >= 0 && t[j] === '~') c++; } if (!c) t[i] = '.'; else if (c > 4 && rnd() < .05) t[i] = 'o'; }
  const water = i => t[i] === '~' || t[i] === 'o', coast = i => { for (let d = 0; d < 6; d++) { const j = nb[i * 6 + d]; if (j >= 0 && t[j] === '~') { let c = 0; for (let e = 0; e < 6; e++) { const k = nb[j * 6 + e]; if (k >= 0 && water(k)) c++; } if (c > 1) return true; } } return false; };
  const put = (i, k, owner) => { used.add(i); t[i] = '.'; b.push([i, k, owner == null ? -1 : owner]); }, ok = (i, gap) => !used.has(i) && !water(i) && !b.some(q => dist(q[0], i) < gap);
  hq.forEach((i, k) => put(i, 'hq', k)); const cell = i => { let m = 0; for (let k = 1; k < N; k++) if (dist(hq[k], i) < dist(hq[m], i)) m = k; return m; };
  const pick = (k, lo, hi, gap, f) => { const L = []; for (let i = 0; i < n; i++) { const d = dist(hq[k], i); if (d >= lo && d <= hi && ok(i, gap) && (!f || f(i))) L.push(i); } return L.length ? L[Math.floor(rnd() * L.length)] : -1; };
  const big = o.size === 'large' ? 1 : 0, wet = kind === 'isles' || kind === 'twins' || kind === 'lake', plan = [['factory', 2, 2, 2, 1], ['city', 2, 4, 2, 1], ['city', 3, 5, 2, 0], ['city', 3, 6, 2, 0]].concat(o.size !== 'small' ? [['airport', 3, 6, 2, 0], ['city', 4, 7, 2, 0]] : N === 2 ? [['airport', 3, 5, 2, 0]] : [], big && N < 5 ? [['factory', 5, 8, 2, 0], ['mine', 4, 8, 2, 0]] : [], wet ? [['harbor', 1, 5, 1, kind === 'isles' ? 1 : 0]] : []);
  for (const [k, lo, hi, gap, mine] of plan) for (let e = 0; e < N; e++) { let i = pick(e, lo, hi, gap, k === 'harbor' ? coast : j => cell(j) === e); if (i < 0) i = pick(e, lo, hi + 3, 1, k === 'harbor' ? coast : null); if (i < 0) { if (k === 'harbor') continue; return null; } put(i, k, mine ? e : -1); }
  const mid = ['mine', 'city', 'lab', 'radar', 'city', 'factory', 'city', 'mine', 'city', 'lab', 'city'], more = Math.round(n / 60); for (let k = 0, z = 0; k < more && z < 200; z++) { const i = Math.floor(rnd() * n), D = hq.map(q => dist(q, i)).sort((a, c) => a - c); if (ok(i, 3) && D[1] - D[0] < 4 && D[0] > 3) { put(i, mid[k % mid.length]); k++; } }
  // a river from the mountains to the sea, on maps with a lot of land
  if (kind === 'land' || kind === 'pass') for (let k = 0; k < (big ? 2 : 1); k++) { let i = at(cx + (rnd() - .5) * w * .3, rnd() < .5 ? 0 : h - 1), dir = Y(i) < cy ? 1 : -1, g = 0; while (i >= 0 && g++ < h * 2) { if (!water(i) && !used.has(i)) t[i] = 'r'; const c = [0, 5, 4].map(d => nb[i * 6 + (dir > 0 ? d : (d + 3) % 6)]).filter(j => j >= 0 && !used.has(j) && ![0, 1, 2, 3, 4, 5].some(e => { const q = nb[j * 6 + e]; return q >= 0 && q !== i && t[q] === 'r'; })); if (!c.length) break; i = c[Math.floor(rnd() * c.length)]; } }
  // roads: from every capital to its own buildings and to the next capital
  const road = (a, z) => { const D = new Float64Array(n).fill(1e9), P = new Int32Array(n).fill(-1), Q = [a]; D[a] = 0; while (Q.length) { let m = 0; for (let k = 1; k < Q.length; k++) if (D[Q[k]] < D[Q[m]]) m = k; const i = Q.splice(m, 1)[0]; if (i === z) break; for (let d = 0; d < 6; d++) { const j = nb[i * 6 + d]; if (j < 0) continue; const c = { '.': 2, '-': 1, f: 3.4, h: 4, m: 7, s: 4, r: 6, '=': 1, '~': 999, o: 999 }[t[j]]; if (c > 900) continue; if (D[i] + c < D[j]) { if (D[j] > 1e8) Q.push(j); D[j] = D[i] + c; P[j] = i; } } }
    if (P[z] < 0) return false; for (let i = P[z]; i !== a && i >= 0; i = P[i]) if (!used.has(i)) t[i] = t[i] === 'r' || t[i] === '=' ? '=' : '-'; return true; };
  let far = 0; for (let e = 0; e < N; e++) { b.filter(q => q[1] === 'factory' && cell(q[0]) === e || q[1] === 'city' && cell(q[0]) === e && dist(q[0], hq[e]) < 5).forEach(q => road(hq[e], q[0])); if (N > 2 || e === 0) if (!road(hq[e], hq[(e + 1) % N])) far++; } if ((kind === 'land' || kind === 'pass' || kind === 'lake') && far) return null;
  // the first soldiers stand next to the capital
  hq.forEach((q, k) => { const L = []; for (let i = 0; i < n; i++) if (dist(i, q) <= 2 && i !== q && !used.has(i) && !water(i) && t[i] !== 'm' && t[i] !== 'r') L.push(i); L.sort((a, c) => dist(a, q) - dist(c, q)); ['inf', 'inf', 'scout'].forEach((v, m) => { if (L[m] != null) u.push([L[m], v, k]); }); });
  return { w, h, t: t.join(''), b, u, th: o.th || 'grass', name: FL.KINDS[kind], teams: N };
}
if (typeof module !== 'undefined') module.exports = FL;
})(typeof self !== 'undefined' ? self : globalThis);
