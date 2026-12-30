'use strict';
/* Flipway, the looks: colors of the 8 worlds, the crafts, the trails and what every kind of block looks like. */
(() => {
const FW = globalThis.FW, { C, N, LANE, place, FEEL, id } = FW;
const col = (h, a = 255) => (a << 24 | (h & 255) << 16 | (h >> 8 & 255) << 8 | h >> 16) >>> 0, vec = h => [(h >> 16) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
/* ✏️ EDIT: colors of the worlds: sky (top, horizon, below), sun, its size, stars; road (two tones, stripe); high blocks (body, top); low blocks (body, top); things around */
const MOOD = [
  { sky: [0x4aa8f5, 0xd8f1ff, 0x86c8f2], sun: 0xfff2b8, size: 0.17, stars: 0, tile: [0xfff4dc, 0xffe6ba, 0xffd48a], tall: [0xf0524f, 0xff8a80], low: [0xf59a23, 0xffcf70], deco: [0x57b96a, 0x8ad66f, 0xb98555, 0x3f9d62], shape: ['tree', 'tree', 'isle', 'cloud'], root: 0 },
  { sky: [0x0f7fc2, 0xb5f0ee, 0x2aa9bd], sun: 0xffffff, size: 0.14, stars: 0, tile: [0xf6fbff, 0xd3e9f7, 0x8fd0ef], tall: [0xff6a3d, 0xffa07c], low: [0xe8b500, 0xffe27a], deco: [0x17a398, 0xffe0a8, 0x0f7f9b, 0xf4c67a], shape: ['isle', 'cloud', 'stack', 'tree'], root: 3 },
  { sky: [0x5a36c0, 0xffb9a3, 0x7d4fd6], sun: 0xffe08a, size: 0.26, stars: 0.25, tile: [0x9a88ff, 0x8570f5, 0xc3b8ff], tall: [0xffc93c, 0xfff0a6], low: [0xff6fae, 0xffb3d3], deco: [0xff8f6b, 0x4b2fa0, 0xffc2a0, 0x6a45cf], shape: ['ring', 'stack', 'cloud'], root: 5 },
  { sky: [0x070d2a, 0x23468f, 0x0a1433], sun: 0xe8f0ff, size: 0.1, stars: 1, tile: [0x4560b0, 0x3a529c, 0x48c9ef], tall: [0xff4f7b, 0xffa5bb], low: [0xffc21a, 0xffe58a], deco: [0x1b2a5e, 0x24387a, 0x101b44, 0xffd76a], shape: ['tower', 'tower', 'stack'], root: 9 },
  { sky: [0x159a6c, 0xe4ffd0, 0x4cc088], sun: 0xffffff, size: 0.2, stars: 0, tile: [0xf3fff0, 0xd0f0d6, 0x9be0ac], tall: [0x7b3ff2, 0xb794ff], low: [0xff8f1c, 0xffc787], deco: [0x2fae7c, 0xb794ff, 0x1f8f64, 0xffd1ec], shape: ['tree', 'ring', 'isle', 'cloud'], root: 2 },
  { sky: [0xf2602c, 0xffe3a8, 0xe07a34], sun: 0xfff6cf, size: 0.34, stars: 0, tile: [0x5a4a6e, 0x4e3f61, 0xffb703], tall: [0xf7f3ff, 0xff5a4f], low: [0xffc21a, 0xffe99a], deco: [0xb8431a, 0x8a3017, 0xd96a2b, 0x5f2413], shape: ['mesa', 'mesa', 'stack', 'tower'], root: 7 },
  { sky: [0x3577d1, 0xf1f8ff, 0x86b2e6], sun: 0xffffff, size: 0.12, stars: 0, tile: [0x6fb3ff, 0x5a9ff5, 0xb5dbff], tall: [0x24347c, 0x6d84e0], low: [0xff6faf, 0xffb5d5], deco: [0xffffff, 0xcfe4ff, 0x9cc3f5, 0xe6f2ff], shape: ['stack', 'cloud', 'tower'], root: 10 },
  { sky: [0x0c0a20, 0x64307c, 0x140e30], sun: 0xffb0a0, size: 0.22, stars: 0.6, tile: [0x7f6ba8, 0x6e5b96, 0xb79be8], tall: [0xff4040, 0xffa3a3], low: [0xffc21a, 0xffe58a], deco: [0x33215a, 0x55308a, 0x24163f, 0xff6a6a], shape: ['tower', 'ring', 'mesa'], root: 4 }];
for (const m of MOOD) Object.assign(m, { sky0: vec(m.sky[0]), sky1: vec(m.sky[1]), sky2: vec(m.sky[2]), sunC: vec(m.sun), T: m.tile.map(c => col(c)), H: m.tall.map(c => col(c)), J: m.low.map(c => col(c)), D: m.deco.map(c => col(c)) });
const SUN = (() => { const v = [0.62, 0.46, -0.9], l = Math.hypot(...v); return v.map(a => a / l); })(), lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const light = (a, b, t) => { const A = MOOD[a], Z = MOOD[b]; return { sky0: lerp(A.sky0, Z.sky0, t), sky1: lerp(A.sky1, Z.sky1, t), sky2: lerp(A.sky2, Z.sky2, t), sun: lerp(A.sunC, Z.sunC, t), sunDir: SUN, sunSize: (A.size + (Z.size - A.size) * t) * 0.62, stars: A.stars + (Z.stars - A.stars) * t, sunOn: 1 }; };
const X = { gem: col(0x18e0a8), gem2: col(0xb8ffe6), pad: col(0x12b8f5), padL: col(0xd6f5ff), jump: col(0xffd21f), jumpL: col(0xffffff), flip: col(0xd63bf0), flipL: col(0xffd9ff), gold: col(0xffc21a), dark: col(0x2b3150), white: col(0xffffff), shield: col(0x4fb8ff), bad: col(0xe5484d), good: col(0x25c26e), crack: col(0xa06a5a), rail: col(0x9fb4d8), ceil: [col(0xe3d5ff), col(0xcdb9fb), col(0xa98bf0)] };

// ✏️ EDIT: the crafts: name, price in gems, colors, boxes [side, up, ahead, wide, high, long, color]. You see them from behind.
const CRAFTS = [
  ['Bit', 0, [0x2f6bff, 0x7aa5ff, 0x16337f, 0xffe066], [[0, .46, 0, .92, .72, .92, 0], [0, .87, 0, .72, .12, .72, 1], [-.26, .08, 0, .26, .16, .8, 2], [.26, .08, 0, .26, .16, .8, 2], [-.24, .5, -.47, .2, .14, .05, 3], [.24, .5, -.47, .2, .14, .05, 3]]],
  ['Sledge', 40, [0xff5a4f, 0xffb3a8, 0x3b2430, 0xfff0c0], [[0, .3, 0, .7, .26, 1.4, 0], [0, .5, -.2, .5, .22, .6, 1], [-.42, .1, 0, .12, .12, 1.6, 2], [.42, .1, 0, .12, .12, 1.6, 2], [0, .42, -.72, .5, .5, .1, 0], [0, .3, -.79, .3, .12, .05, 3]]],
  ['Quackers', 80, [0xffd21f, 0xff8a1c, 0xffffff, 0x2b3150], [[0, .4, -.05, .86, .6, 1, 0], [0, .92, .25, .56, .5, .52, 0], [0, .84, .6, .34, .12, .26, 1], [0, .66, -.62, .4, .16, .24, 0], [-.48, .45, -.05, .1, .34, .6, 2], [.48, .45, -.05, .1, .34, .6, 2], [-.29, 1, .32, .04, .12, .12, 3], [.29, 1, .32, .04, .12, .12, 3]]],
  ['Toasty', 120, [0xc9d3e6, 0xe0a458, 0x5a6a88, 0xff6a5a], [[0, .45, 0, .96, .7, .8, 0], [-.2, .92, 0, .2, .4, .56, 1], [.2, .92, 0, .2, .4, .56, 1], [0, .08, 0, .8, .14, .66, 2], [.3, .45, -.42, .14, .2, .06, 3], [-.12, .45, -.42, .4, .08, .05, 2]]],
  ['Whisk', 160, [0x4a4f6a, 0xffb8c8, 0xffffff, 0x9be86a], [[0, .4, -.1, .72, .56, .9, 0], [0, .84, .36, .66, .54, .5, 0], [-.22, 1.2, .36, .2, .24, .14, 0], [.22, 1.2, .36, .2, .24, .14, 0], [-.22, 1.17, .28, .1, .14, .03, 1], [.22, 1.17, .28, .1, .14, .03, 1], [.12, .86, -.62, .13, .7, .13, 0], [.12, 1.24, -.62, .14, .14, .14, 2], [-.24, .08, -.1, .18, .16, .7, 2], [.24, .08, -.1, .18, .16, .7, 2]]],
  ['Fizz', 220, [0xf4f6ff, 0xff4f5e, 0x3aa0ff, 0xffc21a], [[0, .55, 0, .6, .6, 1.1, 0], [0, .55, .68, .4, .4, .3, 1], [-.46, .4, -.36, .34, .12, .46, 1], [.46, .4, -.36, .34, .12, .46, 1], [0, 1, -.38, .1, .36, .42, 1], [0, .55, -.62, .36, .36, .16, 2], [0, .55, -.8, .22, .22, .26, 3]]],
  ['Cupcake', 280, [0xc8743c, 0xffb3d9, 0xffffff, 0xff3b5c], [[0, .26, 0, .74, .5, .74, 0], [0, .6, 0, .96, .24, .96, 1], [0, .82, 0, .7, .22, .7, 2], [0, 1.02, 0, .42, .2, .42, 1], [0, 1.2, 0, .2, .2, .2, 3], [-.3, .74, -.36, .1, .08, .1, 3], [.22, .74, -.42, .1, .08, .1, 0]]],
  ['Cactus Joe', 340, [0x3fae5a, 0xb5652f, 0x7fd68a, 0xff6fae], [[0, .22, 0, .74, .44, .74, 1], [0, .48, 0, .84, .12, .84, 1], [0, .96, 0, .44, .9, .44, 0], [-.4, .96, 0, .4, .18, .22, 0], [-.52, 1.16, 0, .18, .32, .22, 2], [.4, .8, 0, .4, .18, .22, 0], [.52, 1.06, 0, .18, .42, .22, 2], [0, 1.48, 0, .24, .14, .24, 3]]],
  ['Boo', 420, [0xffffff, 0xdfe6ff, 0x4a55a0, 0xffb8d8], [[0, .66, 0, .86, .9, .8, 0], [0, 1.16, 0, .6, .16, .56, 0], [-.3, .16, 0, .22, .16, .7, 1], [0, .12, 0, .22, .2, .7, 1], [.3, .16, 0, .22, .16, .7, 1], [-.52, .62, .06, .16, .24, .24, 1], [.52, .62, .06, .16, .24, .24, 1]]],
  ['Snailo', 500, [0xffa94d, 0x8f5bd9, 0xc79bff, 0x3b2a55], [[0, .16, .1, .56, .28, 1.5, 0], [0, .68, -.12, .5, .92, .92, 1], [0, .68, -.12, .56, .56, .56, 2], [0, .68, -.12, .62, .24, .24, 1], [-.16, .5, .78, .08, .5, .08, 0], [.16, .5, .78, .08, .5, .08, 0], [-.16, .78, .78, .13, .13, .13, 3], [.16, .78, .78, .13, .13, .13, 3]]],
  ['Buggy', 600, [0xff7a1c, 0x2b3150, 0xbfe6ff, 0xffe066], [[0, .5, 0, .66, .26, 1.3, 0], [0, .78, -.1, .54, .32, .56, 2], [0, .97, -.1, .62, .08, .66, 0], [-.46, .28, .42, .24, .5, .5, 1], [.46, .28, .42, .24, .5, .5, 1], [-.48, .3, -.44, .28, .58, .58, 1], [.48, .3, -.44, .28, .58, .58, 1], [-.2, .52, -.67, .14, .1, .05, 3], [.2, .52, -.67, .14, .1, .05, 3]]],
  ['Bot 7', 720, [0x37c8c3, 0xe9fbff, 0x1d3a4a, 0xff4f7b], [[0, .55, 0, .66, .56, .5, 0], [0, 1.04, 0, .56, .4, .46, 1], [0, 1.34, 0, .06, .22, .06, 2], [0, 1.48, 0, .15, .15, .15, 3], [-.45, .56, 0, .18, .46, .24, 1], [.45, .56, 0, .18, .46, .24, 1], [-.18, .14, 0, .22, .28, .5, 2], [.18, .14, 0, .22, .28, .5, 2], [0, .58, -.28, .34, .26, .08, 3]]],
  ['Royal', 900, [0x7a2fd0, 0xffc21a, 0xfff0a8, 0xff3b5c], [[0, .42, 0, .92, .7, .92, 0], [0, .86, 0, .86, .18, .86, 1], [-.34, 1.08, -.34, .18, .28, .18, 1], [.34, 1.08, -.34, .18, .28, .18, 1], [-.34, 1.08, .34, .18, .28, .18, 1], [.34, 1.08, .34, .18, .28, .18, 1], [0, .42, -.48, .28, .28, .06, 3], [0, .98, 0, .3, .3, .3, 2]]],
  ['Rainbow', 1200, [0xff4f5e, 0xffc21a, 0x25c26e, 0x3aa0ff], [[0, .16, 0, .96, .24, .96, 3], [0, .4, 0, .88, .24, .88, 2], [0, .64, 0, .8, .24, .8, 1], [0, .88, 0, .72, .24, .72, 0], [0, 1.08, 0, .4, .14, .4, 1]]],
].map(([name, price, c, boxes]) => ({ name, price, css: c.map(h => '#' + h.toString(16).padStart(6, '0')), col: c.map(h => col(h)), boxes }));
// ✏️ EDIT: the trails: name, price, colors
const TRAILS = [['Dust', 0, [0xffffff]], ['Lime', 30, [0xb6f04a, 0x6fd13c]], ['Candy', 60, [0xff8ac2, 0xffffff]], ['Fire', 110, [0xffd21f, 0xff7a1c, 0xe5384d]], ['Ice', 160, [0xdff6ff, 0x7fd0ff, 0x3a8fe8]], ['Gold', 260, [0xffc21a, 0xfff0a8]], ['Night', 340, [0x7a4fff, 0x2f2a6b]], ['Rainbow', 480, [0xff4f5e, 0xffa51c, 0xffe14a, 0x35c76f, 0x3aa0ff, 0x9a5cff]]].map(([name, price, c]) => ({ name, price, css: c.map(h => '#' + h.toString(16).padStart(6, '0')), col: c }));

const M = new Float64Array(12);
// One row of the road becomes boxes. What moves goes into a list for later.
function buildRow(T, r, mesh, gone, marks) {
  const R = T.rows[r], m = MOOD[R.w], L = R.len, moves = [], rnd = FW.mix(T.seed * 31 + r * 977), beat4 = r % 4 === 0;
  for (let side = 0; side < 2; side++) { const c = side ? R.rc : R.c, g = side ? R.rg : R.g; if (!c) continue;
    for (let k = 0; k < N; k++) { const t = c[k], x = k > 8 ? k - 16 : k, it = g ? g[k] : 0; if (!t && !it) continue; place(T, r + 0.5, x, 0, side, M); const sd = rnd(), key = id(r, side, k), was = gone && gone.has(key);
      if (it) moves.push({ t: it === 3 ? 'shield' : 'gem', k: x, side, h: it === 2 ? 2 : t === C.low ? 1.7 : 0.72, id: key });
      if (!t) continue; const tone = side ? X.ceil : m.T;
      if (t === C.rail) { mesh.add(M, -Math.sign(x) * 0.6, 0.12, 0, 0.26, 0.76, L * 0.96, beat4 ? X.white : X.rail, r, sd, 0); continue; }
      if (t === C.crumble || t === C.late) { moves.push({ t: t === C.late ? 'late' : 'fall', k: x, side, sd }); continue; }
      const top = t === C.boost ? X.pad : t === C.launch ? X.jump : t === C.flip ? X.flip : tone[beat4 && (t === 1) ? 2 : (r + k) & 1];
      mesh.add(M, 0, -0.36, 0, LANE * 0.955, 0.72, L * 0.97, top, r, sd, t === C.boost || t === C.launch || t === C.flip ? 0.45 : 0);
      if (t === C.boost) for (const z of [-0.2, 0.18]) for (const s of [-1, 1]) mesh.spin(M, s * 0.24, 0.03, z * L, 0.2, 0.06, 0.78, X.padL, r, sd, 0.6, -s * 0.8, 0, 0);
      else if (t === C.launch) { mesh.spin(M, 0, 0.14, 0, LANE * 0.9, 0.16, L * 0.8, X.jump, r, sd, 0.4, 0, -0.2, 0); for (const s of [-1, 1]) mesh.spin(M, s * 0.24, 0.3, 0.1, 0.2, 0.08, 0.8, X.jumpL, r, sd, 0.6, -s * 0.8, -0.2, 0); }
      else if (t === C.flip) { mesh.spin(M, 0, 0.05, 0, 0.8, 0.1, 0.8, X.flipL, r, sd, 0.6, 0.785, 0, 0); moves.push({ t: 'beam', k: x, side }); }
      else if ((t === C.tall || t === C.low) && !was) { const H = t === C.tall, h = H ? 2.4 : 0.9, a = mesh.n; mesh.add(M, 0, h / 2 - 0.1, 0, LANE * 0.9, h - 0.2, L * 0.86, (H ? m.H : m.J)[0], r, sd, 0); mesh.add(M, 0, h - 0.12, 0, LANE * 0.96, 0.26, L * 0.92, (H ? m.H : m.J)[1], r, sd, 0.12); marks.set(key, [r, a, 2]); }
      else if (t === C.bar && !was) { const a = mesh.n; mesh.add(M, 0, 2, 0, LANE * 1.001, 0.9, L * 0.3, (k & 1) ? X.bad : X.white, r, sd, 0.1); marks.set(key, [r, a, 1]); if (k === lane3 || k === lane13) mesh.add(M, (k === lane3 ? 1 : -1) * 0.9, 1.2, 0, 0.24, 2.5, 0.3, X.dark, r, sd, 0); }
      else if (t === C.slide || t === C.arm || t === C.up || t === C.down) moves.push({ t: t === C.slide ? 'slide' : t === C.arm ? 'arm' : t === C.up ? 'up' : 'down', k: x, side, id: key, w: R.w, sd }); } }
  if (R.arch || R.flag) { place(T, r + 0.5, 0, 0, 0, M); const c = R.arch === 3 ? [X.gold, X.white] : R.arch === 2 ? [X.dark, X.white] : R.flag ? [X.gold, X.gold] : [m.H[0], m.H[1]]; for (const s of [-1, 1]) mesh.add(M, s * 6.4, 2.3, 0, 0.7, 6, 0.7, R.arch > 1 ? X.gold : c[0], r, 0.5, 0.1);
    for (let i = 0; i < 18; i++) for (let j = 0; j < (R.arch === 2 ? 2 : 1); j++) mesh.add(M, -6.4 + i * 0.753, 5.6 + j * 0.76, 0, 0.74, 0.74, 0.74, c[(i + j) & 1], r, 0.5, 0.15); }
  if (rnd() < 0.42) deco(mesh, m, T, r, rnd);
  return moves; }
const lane3 = 3, lane13 = 13;
function deco(b, m, T, r, rnd) { const s = rnd() < 0.5 ? -1 : 1, far = 15 + rnd() * rnd() * 46, D = m.D, pick = () => D[rnd() * D.length | 0], kind = m.shape[rnd() * m.shape.length | 0]; let y = -14 - rnd() * 14 + (far > 34 ? 10 : 0); place(T, r + 0.5, 0, 0, 0, M); M[6] *= 1; const S = 0.8 + rnd() * 0.9 + far * 0.014, x = s * far, A = (dx, dy, dz, w, h, l, c, g = 0) => b.add(M, x + dx * S, y + dy * S, dz * S, w * S, h * S, l * S, c, r, rnd(), g);
  if (kind === 'tree') { A(0, 0, 0, 7, 2, 7, D[2]); A(0, 1.4, 0, 7.4, 1, 7.4, D[0]); A(0, 4, 0, 1, 5, 1, D[2]); A(0, 7, 0, 4.4, 3, 4.4, D[1]); A(0, 9.4, 0, 2.8, 2, 2.8, D[0]); }
  else if (kind === 'isle') { A(0, 0, 0, 9, 1.6, 8, D[1]); A(0, -1.8, 0, 6, 2.2, 5.4, D[2]); A(0, -3.6, 0, 3, 1.8, 3, D[2]); A(-1.5, 2, 0, 2.6, 2.4, 2.6, D[0]); }
  else if (kind === 'cloud') { y += 16; const c = X.white; A(0, 0, 0, 7, 2, 4, c, 0.5); A(1.4, 1.6, 0, 3.6, 1.6, 3, c, 0.5); A(-2.6, 0.7, 0.4, 2.6, 1.6, 2.6, c, 0.5); }
  else if (kind === 'ring') { y += 13; const c = pick(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; b.spin(M, x + Math.cos(a) * 6 * S, y + Math.sin(a) * 6 * S, 0, 5 * S, 1.4 * S, 1.4 * S, c, r, rnd(), 0.05, 0, 0, a + Math.PI / 2); } }
  else if (kind === 'tower') { const h = 16 + rnd() * 22, c = pick(); A(0, h / 2 - 8, 0, 6, h, 6, D[0]); A(0, h - 7.6, 0, 6.6, 1, 6.6, c === D[3] ? D[1] : c); for (let i = 0; i < 6; i++) A(-s * 3.05, h - 11 - i * 2.4, rnd() * 3 - 1.5, 0.12, 1.1, 1.2, D[3], 0.8); }
  else if (kind === 'mesa') { const h = 12 + rnd() * 10; A(0, h / 2 - 8, 0, 10, h, 9, D[0]); A(0, h - 7.4, 0, 10.6, 1.4, 9.6, D[2]); A(1, h - 5, 0, 5.6, 3.6, 5, D[1]); }
  else { let h = 0; const n = 3 + (rnd() * 3 | 0); for (let i = 0; i < n; i++) { const w = 5.4 - i * 0.8, e = 2 + rnd() * 3; b.spin(M, x, y + (h + e / 2) * S, 0, w * S, e * S, w * S, pick(), r, rnd(), 0, rnd(), 0, 0); h += e; } } }
Object.assign(FW, { MOOD, light, CRAFTS, TRAILS, buildRow, col, X });
})();
