/* Blocktide: the rules everything else stands on. Waves, how shells fly, and what steel does to them. No page needed, so it also runs in tests. */
(function () {
'use strict';
const BS = globalThis.BS = globalThis.BS || {}, PI = Math.PI, D = PI / 180;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const wrap = a => { a = (a + PI) % (2 * PI); return (a < 0 ? a + 2 * PI : a) - PI; };
const rng = seed => { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const hash = (x, z, s = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(s | 0, 1274126177); h = Math.imul(h ^ h >>> 13, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const noise = (x, z, s) => { const X = Math.floor(x), Z = Math.floor(z); let u = x - X, v = z - Z; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); return mix(mix(hash(X, Z, s), hash(X + 1, Z, s), u), mix(hash(X, Z + 1, s), hash(X + 1, Z + 1, s), u), v); };
const V = {
  add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]), norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, dist: (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) };
Object.assign(BS, { PI, D, clamp, mix, ss, wrap, rng, hash, noise, V });

// ✏️ EDIT: the feel of the whole game
BS.G = 40;            // how fast shells fall
BS.SEA = 4800;        // how wide the sea is
BS.KN = k => 6 + k * .9; // real knots into speed in the game (quicker than in reality)

/* ---- waves: five long rows of waves that run through each other. The picture uses the same numbers, so ships sit right in them */
// [length, direction, height, start]
BS.WAVES = [[310, .35, 1, 0], [190, -.4, .62, 1.7], [118, .95, .4, 4.1], [71, -1.1, .24, 2.6], [46, .1, .15, 5.2]].map(([l, a, h, p]) => { const k = 2 * PI / l; return { x: Math.sin(a) * k, z: Math.cos(a) * k, h, p, w: Math.sqrt(9.8 * 2.4 * k) }; });
const crest = s => Math.exp(1.15 * (Math.sin(s) - 1)) - .47; // pointed on top, round below
BS.wave = (x, z, t, amp) => { let y = 0; for (const w of BS.WAVES) y += w.h * crest(x * w.x + z * w.z - w.w * t + w.p); return y * amp * 1.5; };

/* ---- how a shell flies: how high must the gun point to reach something at distance d and height dy? */
BS.aimUp = (d, dy, v) => { const g = BS.G, v2 = v * v, q = v2 * v2 - g * (g * d * d + 2 * dy * v2); if (q < 0) return null; const up = Math.atan2(v2 - Math.sqrt(q), g * d); return { up, t: d / (v * Math.cos(up)) }; };
// where will it be? Shooter at s, target at p moving with (vx, vz): gives the point to aim at and the time until then
BS.lead = (sx, sz, px, pz, vx, vz, v, wx = 0, wz = 0) => { let t = Math.hypot(px - sx, pz - sz) / v, x = px, z = pz; for (let i = 0; i < 5; i++) { x = px + vx * t; z = pz + vz * t; const d = Math.hypot(x - sx, z - sz), a = BS.aimUp(d, 0, v); t = a ? a.t : d / v * 1.4; } return { x: x - wx * t, z: z - wz * t, t }; };
// the same for something that runs straight at one speed (torpedoes)
BS.leadFlat = (sx, sz, px, pz, vx, vz, v) => { const X = px - sx, Z = pz - sz, a = vx * vx + vz * vz - v * v, b = 2 * (X * vx + Z * vz), c = X * X + Z * Z, q = b * b - 4 * a * c; if (q < 0) return null; const r = Math.sqrt(q), t1 = (-b - r) / (2 * a), t2 = (-b + r) / (2 * a), t = Math.min(t1 > 0 ? t1 : 1e9, t2 > 0 ? t2 : 1e9); return t < 1e8 ? { x: px + vx * t, z: pz + vz * t, t } : null; };

/* ---- guns. Everything comes from the width of the shell in mm, a ship can change single numbers */
BS.gun = (cal, o = {}) => ({ cal, v: 400 + cal * .15, rel: 3 + Math.pow(cal / 100, 1.9) * .95, range: 1300 + cal * 5.4, pen: cal < 100 ? cal * .8 : cal < 145 ? cal * (.95 + (cal - 100) * .003) : cal < 200 ? 200 + (cal - 150) * 2.9 : 380 + (cal - 203) * 1.84, dmg: 40 * Math.pow(cal / 100, 1.75), spread: .0075, turn: cal > 250 ? .2 : cal > 170 ? .3 : .55, ...o });
// how much steel an armor shell gets through after flying d
BS.penAt = (g, d) => g.pen * Math.exp(-d / (1200 + g.cal * 8.2));
/* a shell meets a plate. t: thickness in mm, cos: 1 straight on, near 0 along the plate. have: what the shell can go through */
BS.plate = (t, cos, have, cal) => { cos = clamp(cos, .02, 1); const ang = Math.acos(cos) / D, eff = t / Math.pow(cos, 1.25), over = cal > t * 13; const through = (over ? ang < 81 : ang < 74) && have >= eff; return { t, ang, eff, have, res: through ? 'pen' : ang > 52 ? 'bounce' : 'stop' }; };

/* ---- the shape of a ship, from its plain numbers (ships.js). z: to the bow, x: to the left side, y: up, 0 is the water */
BS.shape = T => {
  const hl = T.len / 2, hw = T.beam / 2, b0 = T.bow0 === undefined ? .2 : T.bow0, s0 = T.st0 === undefined ? .55 : T.st0, se = T.stw === undefined ? .35 : T.stw;
  T.hl = hl; T.hw = hw; T.half = z => { const t = z / hl; if (t > 1 || t < -1) return 0; if (t > b0) return hw * (1 - Math.pow((t - b0) / (1 - b0), 2.1)); if (t < -s0) return hw * (1 - (1 - se) * Math.pow((-t - s0) / (1 - s0), 2.2)); return hw; };
  const [fb, fm, fs] = T.fb; T.deck = z => { const t = z / hl; if (T.step !== undefined && t < T.step) return fs; return t > 0 ? mix(fm, fb, t * t) : mix(fm, T.step !== undefined ? fm : fs, t * t); };
};
// the plate at this place of the hull: [mm, name, tilt]
BS.side = (T, z, y) => { const t = z / T.hl, e = T.cit || .62; if (T.belt < 26) return [T.belt || 8, 'side', 0]; if (Math.abs(t) > e) return [Math.max(12, T.belt * .12), t > 0 ? 'bow' : 'stern', 0]; if (y < -T.draft * .45) return [T.belt * .3, 'side under water', 0]; if (y < T.fb[1] * .62) return [T.belt, 'belt', T.slope || 0]; return [Math.max(14, T.belt * .16), 'upper side', 0]; };
BS.top = (T, z) => { const t = Math.abs(z / T.hl), e = T.cit || .62; return t > e ? Math.max(10, T.dk * .3) : T.dk; };
BS.room = (T, z) => { const R = T.rooms; for (let i = 0; i < R.length; i++) if (z >= R[i].z0 && z < R[i].z1) return i; return z > 0 ? R.length - 1 : 0; };

if (typeof module !== 'undefined') module.exports = BS;
})();
