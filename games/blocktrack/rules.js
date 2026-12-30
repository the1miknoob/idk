/* Blocktrack: small helpers, chance that can be repeated, and the armor: how a shell meets steel. Runs in Node too. */
(function () {
'use strict';
const BT = globalThis.BT = globalThis.BT || {}, D = Math.PI / 180;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const wrap = a => { a = (a + Math.PI) % (2 * Math.PI); return (a < 0 ? a + 2 * Math.PI : a) - Math.PI; };
const rng = seed => { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const hash = (x, z, s = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(s + 101, 1274126177); h = Math.imul(h ^ h >>> 13, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const noise = (x, z, s) => { const X = Math.floor(x), Z = Math.floor(z); let u = x - X, v = z - Z; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); return mix(mix(hash(X, Z, s), hash(X + 1, Z, s), u), mix(hash(X, Z + 1, s), hash(X + 1, Z + 1, s), u), v); };
const V = {
  add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]), dist: (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  turnY: (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c + p[2] * s, p[1], p[2] * c - p[0] * s]; }, // turn to the left by a
  // how something stands: [left, up, forward] as nine numbers, from heading, nose up, left side up
  frame: (a, p, r) => { const ca = Math.cos(a), sa = Math.sin(a), cp = Math.cos(p), sp = Math.sin(p), cr = Math.cos(r), sr = Math.sin(r), F = [sa * cp, sp, ca * cp], U = [-sa * sp, cp, -ca * sp]; return [ca * cr + U[0] * sr, U[1] * sr, -sa * cr + U[2] * sr, U[0] * cr - ca * sr, U[1] * cr, U[2] * cr + sa * sr, F[0], F[1], F[2]]; },
  out: (m, p) => [m[0] * p[0] + m[3] * p[1] + m[6] * p[2], m[1] * p[0] + m[4] * p[1] + m[7] * p[2], m[2] * p[0] + m[5] * p[1] + m[8] * p[2]], into: (m, p) => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2], m[3] * p[0] + m[4] * p[1] + m[5] * p[2], m[6] * p[0] + m[7] * p[1] + m[8] * p[2]] };

// ---- solids: an outline below and one above, both as [x, z] all around. x: left, y: up, z: forward, in meters. Every face has a thickness in mm
function solid(o, y0, y1, A, B, th, top, bot) { // th: one thickness for each side of the outline
  const n = A.length, f = [], P = (a, y) => [a[0], y, a[1]];
  const face = (p, t, side) => { const c = V.cross(V.sub(p[2], p[0]), V.sub(p[3], p[1])), l = V.len(c); if (l < 1e-5) return; const N = V.mul(c, 1 / l), m = V.mul(V.add(V.add(V.add(p[0], p[1]), p[2]), p[3]), .25); f.push({ p, n: N, d: V.dot(N, m), t, side }); };
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; face([P(A[i], y0), P(A[j], y0), P(B[j], y1), P(B[i], y1)], th[i], i); }
  for (let i = 0; i < n / 2 - 1; i++) { const a = i, b = i + 1, c = n - 2 - i, d = n - 1 - i; face([P(B[a], y1), P(B[b], y1), P(B[c], y1), P(B[d], y1)], top, 'top'); face([P(A[d], y0), P(A[c], y0), P(A[b], y0), P(A[a], y0)], bot, 'belly'); }
  return Object.assign({ f, y0, y1, A, B }, o);
}
const both = h => [...h, ...h.slice().reverse().map(p => [-p[0], p[1]])];
// a part that is the same left and right. th: [front, sides from front to back, rear, top, bottom]
BT.part = (n, k, bone, y0, y1, a, b, th, more) => { const m = a.length, t = []; for (let i = 0; i < 2 * m; i++) t.push(i < m - 1 ? th[1 + i] : i === m - 1 ? th[m] : i < 2 * m - 1 ? th[1 + 2 * m - 2 - i] : th[0]); return solid({ n, k, bone, ...more }, y0, y1, both(a), both(b), t, th[m + 1] || 20, th[m + 2] || 20); };
// a plain block somewhere: x0..x1, z0..z1 below and above
BT.block = (n, k, bone, y0, y1, x0, x1, zb0, zf0, zb1, zf1, t, more) => solid({ n, k, bone, ...more }, y0, y1, [[x1, zf0], [x1, zb0], [x0, zb0], [x0, zf0]], [[x1, zf1], [x1, zb1], [x0, zb1], [x0, zf1]], [t, t, t, t], t, t);
// where a line goes into and out of a solid
const through = (s, o, d) => { let a = -1e9, b = 1e9, fa = null; for (const f of s.f) { const v = V.dot(f.n, d), h = f.d - V.dot(f.n, o); if (Math.abs(v) < 1e-9) { if (h < 0) return null; continue; } const t = h / v; if (v < 0) { if (t > a) { a = t; fa = f; } } else if (t < b) b = t; if (a > b) return null; } return b < 0 || !fa ? null : { a, b, f: fa, s }; };
BT.through = through;

// ---- shells. limit: steeper than this and the shell slides off, loss: how much of its punch it loses in 100 m
// ✏️ EDIT: the four kinds of shells
BT.SHELL = {
  ap: { name: 'Solid shot', short: 'AP', limit: 70, loss: .045, say: 'A heavy lump of steel. Slides off steep plates.' },
  dart: { name: 'Dart', short: 'Dart', limit: 77, loss: .02, say: 'Thin, hard and very fast. Goes deep, does a bit less damage.' },
  heat: { name: 'Shaped charge', short: 'HEAT', limit: 83, loss: 0, say: 'A jet of hot metal. Same punch at any distance, but tracks and side plates soak it up.' },
  he: { name: 'Blast', short: 'HE', limit: 90, loss: 0, say: 'Explodes on the outside. Great for thin tanks, tracks, houses and walls.' } };
BT.penAt = (s, dist) => s.pen * (1 - BT.SHELL[s.k].loss * Math.min(6, dist / 100));

/* Follow a shell through a tank. T: the tank, yaw: how far its turret is turned, o and d: where the shell comes from and goes to (seen from the tank),
   s: the shell, pen: what it can still go through (mm). Gives back every layer it met, and how it ended. */
BT.armor = function (T, yaw, o, d, s, pen, extra = 0) {
  const oT = V.turnY(V.sub(o, [0, 0, T.tz]), -yaw), dT = V.turnY(d, -yaw), hits = [];
  for (const p of T.parts) { const h = p.bone > 1 ? through(p, oT, dT) : through(p, o, d); if (h && h.a > -.4) hits.push(h); }
  hits.sort((a, b) => a.a - b.a); const K = BT.SHELL[s.k], out = { res: 'miss', layers: [], left: pen, pen, mods: [] }; let left = pen, last = null, blown = 0;
  for (const h of hits) {
    const p = h.s, tur = p.bone > 1, c = clamp(-V.dot(h.f.n, tur ? dT : d), .001, 1), ang = Math.acos(c) / D; let t = h.f.t; if (extra && p.k === 'main' && !tur && Math.abs(h.f.n[0]) > .7) t += extra; if (p.heat && s.k === 'heat') t *= p.heat;
    const eff = t / Math.max(c, .06), at = V.add(o, d, h.a), n = tur ? V.turnY(h.f.n, yaw) : h.f.n, L = { p: at, n, t, ang, eff, part: p.n, k: p.k, a: h.a, had: left }; out.layers.push(L); last = L;
    if (blown) { left -= Math.max(0, h.a - blown) * 90; if (left < 0) left = 0; L.had = left; } // a jet gets weaker in the gap behind the first plate
    if (p.k === 'trk' || p.k === 'skirt' || p.k === 'era') { if (p.k === 'trk') out.track = at[0] > 0 ? 0 : 1; if (s.k === 'he') { out.res = 'blast'; out.at = L; return out; } const use = p.k === 'era' ? (s.k === 'heat' ? 330 : s.k === 'dart' ? 90 : 30) : eff; if (left <= use) { out.res = 'stop'; out.at = L; out.left = 0; return out; } left -= use; if (s.k === 'heat') blown = h.a; continue; }
    if (p.k === 'gun') { if (s.k === 'he') continue; out.barrel = 1; left -= eff * .5; if (left <= 0) { out.res = 'stop'; out.at = L; out.left = 0; return out; } continue; }
    if (ang > K.limit && s.cal < t * 3) { out.res = 'bounce'; out.at = L; out.left = left; out.dir = V.norm(V.add(d, n, 2 * c)); return out; }
    if (left <= eff) { out.res = s.k === 'he' ? 'blast' : 'stop'; out.at = L; out.left = 0; return out; }
    left -= eff; if (p.k === 'man') continue;
    out.res = 'pen'; out.at = L; out.left = left; out.a = h.a; out.b = h.b; // inside
    for (const q of hits) if (q !== h && q.s.k === 'main' && q.a < out.b + .15 && q.b > out.b) out.b = q.b; out.b = Math.min(out.b, h.a + 1.6 + left / 38); inside(T, yaw, o, d, out); return out;
  }
  if (last) { out.res = out.track !== undefined ? 'track' : out.barrel ? 'barrel' : 'graze'; out.at = last; out.left = left; }
  return out;
};
// everything inside that lies on the way
function inside(T, yaw, o, d, out) { const oT = V.turnY(V.sub(o, [0, 0, T.tz]), -yaw), dT = V.turnY(d, -yaw); for (const m of T.mods) { const P = m.tur ? oT : o, q = m.tur ? dT : d; let a = out.a, b = out.b; for (let i = 0; i < 3; i++) { const h = m.h[i] + .14, v = q[i], c = m.c[i] - P[i]; if (Math.abs(v) < 1e-9) { if (Math.abs(c) > h) { a = 9e9; break; } continue; } let t0 = (c - h) / v, t1 = (c + h) / v; if (t0 > t1) [t0, t1] = [t1, t0]; a = Math.max(a, t0); b = Math.min(b, t1); } if (a < b) out.mods.push({ m, a }); } out.mods.sort((x, y) => x.a - y.a); }
// what the sight tells you: 2 goes through, 1 maybe, 0 no
BT.luck = .1; BT.judge = (r, pen) => { if (r.res === 'miss') return -1; const L = r.at; if (r.res === 'bounce') return 0; if (r.res === 'pen') { const need = r.pen - r.left; return pen * (1 - BT.luck) > need ? 2 : 1; } if (r.res === 'stop') { const need = L.eff + (r.pen - L.had); return pen * (1 + BT.luck) > need ? 1 : 0; } return r.res === 'blast' ? 1 : 0; };
Object.assign(BT, { D, clamp, mix, ss, wrap, rng, hash, noise, V });
if (typeof module !== 'undefined') module.exports = BT;
})();
