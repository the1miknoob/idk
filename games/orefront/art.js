'use strict';
// How everything looks: little block models with a top and darker sides, turned in 32 directions, and the land with its hills.
// A model is a list of blocks. x = forward, y = to the right, z = up; 1 = one tile. The drawings are made once and then kept.
{
const OF = globalThis.OF, { T, I } = OF, TAU = Math.PI * 2, H = OF.H = .5;   // H = how high one step of a hill is
// ✏️ EDIT: the colors of the players: you are number 0
const TEAM = OF.TEAM = ['#2f86ff', '#ee4338', '#f3a712', '#9b59f0'], NOBODY = '#a3a9b5';
// ✏️ EDIT: the colors of the lands. ground = low, middle, high · b = the spots on it
const THEMES = OF.LOOKS = {
  meadow: { ground: ['#8fd067', '#a6dd7b', '#bfe996'], b: ['#84c75c', '#9ad46f', '#b3e288'], cliff: '#a9825a', deep: '#86633f', water: '#4bb4ec', wave: '#8ad4f8', bank: '#6e9f4b', shore: '#e9dca0', tree: ['#3f9d54', '#58b768'], trunk: '#7b5838', rock: '#a4adb8', bits: ['#6fb54a', '#fff3b0', '#ffffff'], ramp: '#cdbb84', kind: 'leaf' },
  desert: { ground: ['#ecca88', '#f4d99e', '#fae7b9'], b: ['#e4be78', '#eece8e', '#f5dda8'], cliff: '#cf8f56', deep: '#a96c3b', water: '#35b9c6', wave: '#86dfe3', bank: '#c79a5b', shore: '#fdf0c8', tree: ['#5aa75d', '#6fbd6c'], trunk: '#5aa75d', rock: '#cf9f70', bits: ['#d3a661', '#b98a4d', '#fff4d2'], ramp: '#e0b26c', kind: 'cactus' },
  snow:   { ground: ['#dbe7f3', '#ebf3fa', '#fbfdff'], b: ['#cfdeed', '#e0ecf6', '#f0f6fc'], cliff: '#9db3ca', deep: '#7b93ad', water: '#62b8e6', wave: '#b7e4f8', bank: '#a8bfd4', shore: '#f7fbff', tree: ['#3b8069', '#f4f9ff'], trunk: '#6d5a4b', rock: '#a9b9ca', bits: ['#c3d4e6', '#ffffff', '#b4c8dc'], ramp: '#c0d0e0', kind: 'fir' },
  red:    { ground: ['#d9895f', '#e39d73', '#eeb48c'], b: ['#cf7d54', '#d99067', '#e5a77f'], cliff: '#a4513e', deep: '#81392c', water: '#2f9c9c', wave: '#77cfc9', bank: '#a85f42', shore: '#f0b78e', tree: ['#a8415e', '#c65a77'], trunk: '#6e2f3f', rock: '#96604f', bits: ['#c06f49', '#f3c19d', '#8f4a37'], ramp: '#c98156', kind: 'bulb' },
  night:  { ground: ['#42507a', '#50608f', '#6072a5'], b: ['#3b486f', '#485784', '#576899'], cliff: '#2c3658', deep: '#222a47', water: '#2a7fc0', wave: '#66b9ee', bank: '#2f3a5e', shore: '#5d6fa3', tree: ['#3fb8a0', '#79ead2'], trunk: '#6a77a5', rock: '#7583a9', bits: ['#5f70a3', '#8ff0dc', '#7587bd'], ramp: '#6d7aa8', kind: 'bulb' },
};
OF.DARK = '#141a2d';   // places nobody has seen yet
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), css = (c, s = 1, a = 1) => `rgba(${c.map(v => Math.max(0, Math.min(255, v * s)) | 0).join()},${a})`;
const WHITE = [255, 255, 255], BLACK = [14, 18, 34];
// The paint box of one player. T = the color of the player, L light, D dark, S steel, K dark steel, W white, G glow, Y ore, Q gem …
const PAL = {}; const pal = own => PAL[own] || (() => { const t = rgb(own < 0 ? NOBODY : TEAM[own % 4]); return PAL[own] = { T: t, L: mix(t, WHITE, .3), D: mix(t, BLACK, .32), S: rgb('#98a2b3'), K: rgb('#474e60'), W: rgb('#eceff5'), X: rgb('#262c40'), Y: rgb('#ffc83a'), Q: rgb('#59e3d3'), O: rgb('#ff8b3d'), N: rgb('#54c66b'), B: rgb('#a07a50'), F: rgb('#efc19b'), P: rgb('#ecebfa'), V: rgb('#8f8cc0'), G: mix(t, WHITE, .62), C: rgb('#c3cad6') }; })();
const GLOW = { G: 1, Q: 1, Y: 0 };

// ---- blocks
const fix = p => { let a = 0; for (let i = 0; i < p.length; i++) { const [x, y] = p[i], [u, v] = p[(i + 1) % p.length]; a += x * v - u * y; } return a < 0 ? p.slice().reverse() : p; };
const P = (p, z0, z1, c, k = 1, o = 0) => { p = fix(p); let x = 0, y = 0; for (const q of p) { x += q[0] / p.length; y += q[1] / p.length; } return { b: p, t: k === 1 ? p : p.map(q => [x + (q[0] - x) * k, y + (q[1] - y) * k]), z0, z1, c, o }; };
const B = (x, y, l, w, z0, z1, c, tl = 1, tw = tl, dx = 0, o = 0) => { const a = l / 2, d = w / 2, u = a * tl, v = d * tw; return { b: [[x - a, y - d], [x + a, y - d], [x + a, y + d], [x - a, y + d]], t: [[x + dx - u, y - v], [x + dx + u, y - v], [x + dx + u, y + v], [x + dx - u, y + v]], z0, z1, c, o }; };
const C = (x, y, r, z0, z1, c, n = 10, k = 1, o = 0) => { const b = [], t = []; for (let i = 0; i < n; i++) { const a = (i + .5) / n * TAU, X = Math.cos(a) * r, Y = Math.sin(a) * r; b.push([x + X, y + Y]); t.push([x + X * k, y + Y * k]); } return { b, t, z0, z1, c, o }; };
const two = f => [f(-1), f(1)], ring = (r, n, f) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU; return f(Math.cos(a) * r, Math.sin(a) * r, i); });
const gem = (x, y, r, z, h, c, n = 5) => [C(x, y, r * .35, z, z + h * .35, c, n, 2.86), C(x, y, r, z + h * .35, z + h, c, n, .06, .02)];   // a crystal
const tracks = (l, y, w, h = .2) => two(s => B(0, s * y, l, w, 0, h, 'K', .9, 1)).concat(two(s => B(0, s * y, l * .88, w * 1.06, h, h + .045, 'D')));
const wheels = (xs, y, r = .18) => xs.flatMap(x => two(s => B(x, s * y, r, .11, 0, .17, 'X')));

// Every unit: a = the body, b = the part that turns by itself (the turret)
const M = {
  truck: { a: [...wheels([-.32, -.06, .31], .22), B(0, 0, .92, .34, .1, .18, 'K'), B(.32, 0, .25, .44, .18, .45, 'T', .82, .92, -.02), B(.425, 0, .05, .34, .3, .41, 'X'), B(-.14, 0, .6, .48, .17, .23, 'D'), ...two(s => B(-.14, s * .22, .6, .05, .23, .37, 'L')), B(-.43, 0, .05, .48, .23, .37, 'L'), B(.15, 0, .05, .48, .23, .4, 'L')] },
  scout: { a: [...wheels([-.24, .25], .2, .2), B(0, 0, .74, .36, .08, .22, 'T', .94, .9), B(.24, 0, .24, .28, .22, .28, 'L', .75), B(-.02, 0, .26, .32, .22, .37, 'X', .78, .85), B(-.03, 0, .17, .26, .37, .4, 'T'), B(-.31, 0, .1, .3, .22, .3, 'K')], b: [C(-.2, 0, .08, .34, .44, 'S', 8), B(0, 0, .42, .055, .42, .47, 'K')] },
  tank: { a: [...tracks(.92, .27, .2), B(0, 0, .84, .4, .08, .31, 'T', .84, 1, -.03), B(-.32, 0, .16, .32, .3, .36, 'K')], b: [C(-.02, 0, .22, .31, .47, 'L', 8, .84), B(.42, 0, .52, .08, .37, .45, 'C'), B(.66, 0, .09, .12, .35, .47, 'K'), C(-.08, .05, .08, .47, .51, 'D', 8)] },
  aa: { a: [...wheels([-.3, 0, .3], .22), B(0, 0, .88, .42, .1, .27, 'T', .95), B(.34, 0, .18, .36, .27, .4, 'X', .8), B(.35, 0, .12, .3, .4, .42, 'L')], b: [C(-.12, 0, .18, .27, .36, 'S', 8), B(-.14, 0, .24, .34, .36, .52, 'L', .85), ...two(s => B(.06, s * .13, .3, .055, .46, .52, 'K')), ...two(s => B(.27, s * .13, .2, .055, .53, .59, 'K')), ...two(s => B(.4, s * .13, .1, .07, .57, .64, 'S'))] },
  mlrs: { a: [...wheels([-.32, -.06, .31], .22), B(0, 0, .92, .38, .1, .22, 'K'), B(.35, 0, .2, .44, .2, .42, 'T', .8, .9), B(.43, 0, .05, .34, .29, .38, 'X')], b: [C(-.12, 0, .15, .22, .3, 'S', 8), B(-.1, 0, .54, .46, .3, .54, 'T', 1, 1), ...[-.14, 0, .14].flatMap(y => [B(.18, y, .02, .1, .33, .41, 'X'), B(.18, y, .02, .1, .44, .52, 'X')]), ...[-.14, 0, .14].map(y => B(-.1, y, .5, .09, .54, .57, 'L')), B(-.3, 0, .06, .48, .54, .58, 'D')] },
  mender: { a: [...wheels([-.3, .3], .22, .2), B(0, 0, .9, .4, .1, .24, 'W'), B(.33, 0, .22, .42, .24, .44, 'T', .8, .9), B(.42, 0, .05, .32, .32, .41, 'X'), B(-.18, 0, .46, .44, .24, .36, 'T', .95), B(-.18, 0, .3, .09, .36, .39, 'W'), B(-.18, 0, .09, .3, .36, .395, 'W'), C(-.38, 0, .07, .36, .62, 'Y', 6), B(-.12, 0, .56, .07, .6, .67, 'Y'), B(.14, 0, .05, .05, .46, .6, 'K')] },
  arty: { a: [...tracks(.92, .28, .18, .18), B(0, 0, .86, .42, .08, .25, 'T', .92), B(-.38, 0, .12, .5, .1, .3, 'K')], b: [B(-.14, 0, .32, .44, .25, .46, 'L', .75, .85), B(.1, 0, .5, .15, .32, .4, 'D'), B(.42, 0, .98, .085, .38, .46, 'C'), B(.92, 0, .12, .13, .36, .48, 'K')] },
  heavy: { a: [...tracks(1.16, .37, .27, .25), B(0, 0, 1.08, .54, .1, .38, 'T', .86, 1), B(.44, 0, .22, .5, .12, .34, 'D', .4, 1, -.06), B(-.44, 0, .16, .44, .36, .44, 'K')], b: [B(-.06, 0, .56, .54, .38, .6, 'L', .8, .82), ...two(s => B(.46, s * .12, .62, .095, .43, .52, 'C')), ...two(s => B(.76, s * .12, .12, .13, .41, .54, 'K')), C(-.14, .08, .1, .6, .65, 'D', 8), B(-.16, -.12, .1, .1, .6, .72, 'K')] },
  heli: { a: [B(.06, 0, .56, .26, 0, .24, 'T', .78, .8), B(.27, 0, .2, .21, .1, .25, 'X', .7), B(-.4, 0, .5, .09, .1, .19, 'D'), B(-.62, 0, .11, .06, .1, .36, 'T', .6, 1), B(-.6, 0, .08, .3, .15, .19, 'L'), ...two(s => B(.04, s * .2, .28, .1, .03, .13, 'K')), ...two(s => B(.2, s * .2, .06, .08, .05, .11, 'O')), C(.02, 0, .06, .24, .31, 'K', 6)] },
  bomber: { a: [P([[.6, -.05], [.6, .05], [.44, .13], [-.5, .1], [-.5, -.1], [.44, -.13]], .04, .22, 'T', .86), ...two(s => P([[.2, s * .1], [-.08, s * .72], [-.28, s * .72], [-.2, s * .1]], .08, .15, 'L')), ...two(s => B(.02, s * .34, .26, .11, .01, .11, 'K')), ...two(s => P([[-.36, s * .06], [-.52, s * .28], [-.62, s * .28], [-.56, s * .06]], .12, .18, 'D')), B(-.5, 0, .16, .05, .2, .42, 'D', .6, 1, -.04), B(.4, 0, .16, .13, .2, .26, 'X', .7)] },
  walker: { a: [B(0, 0, .5, .74, .52, .66, 'K'), B(-.03, 0, 1.06, .92, .62, .92, 'T', .88), B(.46, 0, .16, .6, .66, .86, 'D', .6, 1), B(-.5, 0, .14, .6, .7, .98, 'K'), ...two(s => B(-.08, s * .5, .5, .16, .7, .92, 'L', .8))], b: [C(0, 0, .34, .92, 1, 'S', 10), B(-.05, 0, .68, .64, 1, 1.26, 'L', .8), B(.24, 0, .12, .3, 1.08, 1.2, 'X'), ...two(s => B(.6, s * .24, .84, .13, 1.04, 1.18, 'C')), ...two(s => B(1, s * .24, .14, .18, 1.02, 1.2, 'K')), B(-.26, 0, .2, .3, 1.26, 1.38, 'D', .8), B(-.3, .2, .04, .04, 1.26, 1.7, 'K')] },
  sipper: { a: [C(0, 0, .26, .06, .12, 'V', 8, 1.35), C(0, 0, .37, .12, .22, 'P', 8, .92), P([[.5, -.07], [.5, .07], [.28, .16], [.28, -.16]], .12, .2, 'T', .9), C(-.04, 0, .25, .22, .28, 'T', 8), ...ring(.3, 6, (x, y) => C(x - .02, y, .04, .22, .27, 'G', 5))] },
  glint: { a: [...two(s => P([[.46, 0], [-.3, s * .28], [-.12, 0]], .1, .2, 'T', .8)), P([[.2, -.05], [.2, .05], [-.2, .1], [-.2, -.1]], .18, .27, 'P', .7), B(-.24, 0, .1, .14, .12, .2, 'G')], b: [C(-.02, 0, .08, .27, .36, 'G', 5, .5), B(.12, 0, .22, .045, .29, .33, 'V')] },
  facet: { a: [P([[.44, 0], [.18, .27], [-.36, .27], [-.42, 0], [-.36, -.27], [.18, -.27]], .05, .1, 'V'), P([[.52, 0], [.2, .34], [-.4, .34], [-.48, 0], [-.4, -.34], [.2, -.34]], .1, .28, 'T', .8), ...two(s => B(-.2, s * .3, .4, .09, .14, .32, 'P', .8)), B(-.42, 0, .08, .24, .14, .24, 'G')], b: [C(-.08, 0, .2, .28, .44, 'P', 6, .7), B(.18, 0, .4, .1, .32, .41, 'V', 1, .7), C(.42, 0, .075, .3, .43, 'G', 6, .7)] },
  flare: { a: [C(0, 0, .28, .05, .1, 'V', 8), C(0, 0, .37, .1, .25, 'T', 8, .84), ...two(s => B(-.12, s * .33, .3, .08, .12, .28, 'P', .8))], b: [C(-.04, 0, .11, .25, .36, 'V', 8), B(.02, 0, .1, .42, .34, .6, 'P', .9), B(.08, 0, .05, .32, .38, .56, 'G'), B(-.08, 0, .12, .16, .38, .52, 'T')] },
  arc: { a: [C(0, 0, .28, .05, .1, 'V', 6), C(0, 0, .39, .1, .25, 'T', 6, .84)], b: [...ring(.19, 3, (x, y) => C(x, y, .06, .25, .56, 'P', 5, .5)), C(0, 0, .07, .3, .4, 'G', 6, 1.6), C(0, 0, .11, .4, .52, 'G', 6, .5)] },
  halo: { a: [C(0, 0, .16, .06, .24, 'T', 8, .8), C(0, 0, .1, .24, .36, 'G', 6, .4), ...ring(.34, 8, (x, y, i) => C(x, y, .11, .14, .25, i & 1 ? 'G' : 'P', 6, .85))] },
  shard: { a: [P([[.42, .12], [.42, -.12], [.1, -.3], [-.42, -.3], [-.42, .3], [.1, .3]], .06, .24, 'T', .88), ...two(s => B(-.2, s * .28, .36, .1, .12, .3, 'P', .8))], b: [...two(s => B(.12, s * .13, .7, .06, .26, .35, 'P', .96)), B(-.2, 0, .1, .34, .26, .42, 'V'), ...gem(.04, 0, .17, .3, .5, 'G')] },
  slab: { a: [P([[.56, .2], [.56, -.2], [.34, -.46], [-.5, -.46], [-.5, .46], [.34, .46]], .05, .1, 'V', .95), P([[.6, .22], [.6, -.22], [.36, -.5], [-.54, -.5], [-.54, .5], [.36, .5]], .1, .36, 'T', .84), ...two(s => B(-.08, s * .44, .6, .1, .16, .4, 'P', .8)), B(-.54, 0, .08, .5, .16, .28, 'G')], b: [C(-.08, 0, .29, .36, .54, 'P', 6, .74), B(.28, 0, .5, .18, .4, .52, 'V', 1, .75), C(.56, 0, .12, .38, .56, 'G', 6, .75), C(-.1, 0, .1, .54, .64, 'G', 6, .4)] },
  wasp: { a: [P([[.48, 0], [.1, .11], [-.36, .07], [-.36, -.07], [.1, -.11]], .04, .2, 'P', .75), ...two(s => P([[.16, s * .06], [-.36, s * .5], [-.22, s * .06]], .07, .15, 'T')), ...two(s => P([[-.2, s * .04], [-.5, s * .2], [-.38, s * .04]], .13, .2, 'L')), C(.1, 0, .07, .2, .27, 'G', 6, .5)] },
  comet: { a: [C(0, 0, .2, .02, .1, 'V', 10, 1.5), C(.02, 0, .33, .1, .22, 'P', 10, .84), C(.02, 0, .18, .22, .34, 'G', 8, .55), ...two(s => P([[-.12, s * .24], [-.7, s * .4], [-.36, s * .1]], .1, .18, 'T')), P([[-.2, .05], [-.2, -.05], [-.64, 0]], .18, .34, 'T', .6)] },
  legs: { a: [C(0, 0, .26, .82, .94, 'V', 8, 1.75), C(0, 0, .5, .94, 1.14, 'T', 8, .82), ...ring(.44, 4, (x, y) => C(x * .8 - y * .8, x * .8 + y * .8, .11, .9, 1.16, 'P', 6, .8))], b: [C(0, 0, .3, 1.14, 1.4, 'G', 8, .5), B(.42, 0, .66, .16, 1.12, 1.24, 'P', 1, .8), C(.78, 0, .13, 1.08, 1.27, 'G', 6, .7)] },
};
// The little people and bots of a squad, one by one. f = walking step 0, 1, 2
const step = f => f === 1 ? .05 : f === 2 ? -.05 : 0;
const MAN = {
  rifle: f => [B(step(f), -.04, .07, .055, 0, .11, 'K'), B(-step(f), .04, .07, .055, 0, .11, 'K'), B(0, 0, .13, .18, .1, .24, 'L', .9), C(0, 0, .064, .24, .33, 'F', 7), C(0, 0, .085, .3, .385, 'T', 7, .7), B(.12, .05, .26, .04, .17, .215, 'X')],
  rocket: f => [B(step(f), -.04, .07, .055, 0, .11, 'K'), B(-step(f), .04, .07, .055, 0, .11, 'K'), B(0, 0, .13, .18, .1, .24, 'L', .9), C(0, 0, .064, .24, .33, 'F', 7), C(0, 0, .085, .3, .385, 'T', 7, .7), B(.03, .1, .4, .075, .26, .335, 'K'), B(.25, .1, .07, .06, .27, .325, 'O')],
  engi: f => [B(step(f), -.045, .08, .06, 0, .12, 'K'), B(-step(f), .045, .08, .06, 0, .12, 'K'), B(0, 0, .14, .19, .12, .27, 'T', .9), B(0, 0, .15, .07, .12, .28, 'O', .9), C(0, 0, .068, .27, .37, 'F', 7), C(0, 0, .092, .34, .42, 'Y', 8, .65), B(.05, .14, .14, .08, .06, .15, 'O')],
  spark: f => [C(0, 0, .03, .05 + f * .01, .13, 'T', 4, 3.7), C(0, 0, .115, .13, .27, 'T', 4, .15), B(.08, 0, .03, .07, .11, .16, 'G')],
  lance: f => [C(0, 0, .05, .03 + f * .01, .12, 'V', 5, 1.6), C(0, 0, .085, .12, .3, 'P', 5, .7), C(0, 0, .07, .3, .42, 'T', 5, .2), B(.16, .08, .56, .03, .2, .235, 'G')],
  hack: f => [C(0, 0, .05, .08 + f * .015, .17, 'V', 8, 2), C(0, 0, .11, .17, .28, 'T', 8, .7), C(0, 0, .05, .28, .33, 'G', 6, .5), ...ring(.19, 5, (x, y) => C(x, y, .035, .17, .22, 'G', 4))],
};
const BIG = 1.32, FORM = [[], [[0, 0]], [[.02, -.16], [-.02, .16]], [[.18, 0], [-.12, -.19], [-.12, .19]], [[.17, -.17], [.17, .16], [-.16, -.18], [-.16, .15]]];
OF.FORM = FORM;

// Every building. x = right, y = down. Models in b turn (turrets, radar dishes)
const base = (w, h, c = 'S') => B(0, 0, w - .12, h - .12, 0, .08, c, .985), hexbase = (r, c = 'V', n = 8) => [C(0, 0, r, 0, .09, c, n, .97)];
const win = (x, y, w, z0, z1, c = 'X') => B(x, y, w, .03, z0, z1, c, 1, 1, 0, .02), flag = 0;
const HOUSE = {
  hq0: { a: [base(3, 3), B(-.28, -.28, 2.05, 1.9, .08, .84, 'W'), B(-.28, -.28, 2.13, 1.98, .84, .95, 'T'), B(-.02, .28, 1.3, .5, .95, .985, 'L'), B(.0, .28, .9, .1, .985, 1, 'W'), B(-.72, -.55, .9, .9, .95, 1.06, 'D'), C(-.72, -.55, .32, 1.06, 1.12, 'K', 12), C(-.72, -.55, .1, 1.12, 1.17, 'S', 6), B(.62, -.72, .82, .82, .08, 1.5, 'W'), B(.62, -.72, .92, .92, 1.5, 1.62, 'T'), win(.62, -.3, .62, 1.18, 1.38, 'Q'), C(.62, -.72, .05, 1.62, 2.15, 'K', 6), C(.62, -.72, .12, 2.1, 2.16, 'S', 6), B(1.05, .52, .66, 1.3, .08, .5, 'W'), B(1.05, .52, .74, 1.38, .5, .6, 'T'), win(1.05, 1.19, .4, .2, .4, 'Q'), win(-.4, .69, .8, .08, .58, 'X'), win(-.4, .7, .9, .58, .66, 'Y'), win(-1.06, .69, .22, .3, .6, 'Q'), win(.28, .69, .22, .3, .6, 'Q'), B(-1.1, 1.1, .3, .3, .08, .34, 'B'), B(-.74, 1.14, .26, .26, .08, .28, 'B'), B(.25, 1.12, .5, .18, .08, .12, 'Y')], top: [.62, -.72, 2.1] },
  power0: { a: [base(2, 2), C(-.42, -.34, .4, .08, .52, 'W', 14, .82), C(-.42, -.34, .328, .52, .92, 'W', 14, 1.08), C(-.42, -.34, .37, .8, .92, 'T', 14), C(-.42, -.34, .25, .92, .93, 'X', 12), B(.48, .02, .72, 1.4, .08, .5, 'C'), B(.48, .02, .8, 1.48, .5, .6, 'T'), B(.48, .02, .64, 1.3, .6, .62, 'L'), ...[-.4, 0, .4].map(y => B(.48, y, .5, .2, .6, .68, 'K')), win(.48, .73, .42, .18, .42, 'Y'), B(-.4, .5, .6, .44, .08, .36, 'S'), B(-.4, .5, .66, .5, .36, .42, 'D'), B(.02, .5, .3, .1, .2, .3, 'K')], smoke: [-.42, -.34, .95] },
  refinery0: { a: [base(3, 2), C(-.98, -.36, .42, .08, .84, 'W', 14), C(-.98, -.36, .45, .84, .94, 'T', 14), C(-.98, -.36, .1, .94, 1.02, 'K', 6), B(.02, -.42, .92, .84, .08, 1.02, 'W'), B(.02, -.42, 1, .92, 1.02, 1.12, 'T'), C(-.2, -.6, .1, 1.12, 1.6, 'K', 8), C(.2, -.6, .1, 1.12, 1.48, 'K', 8), win(.02, .01, .6, .6, .82, 'Q'), B(.02, .16, .5, .36, .08, .5, 'S', 1, .3), B(.98, .08, .78, 1.5, .08, .11, 'K'), B(.98, .08, .1, 1.5, .11, .12, 'Y'), B(.98, -.52, .82, .44, .08, .62, 'S'), B(.98, -.52, .9, .52, .62, .7, 'D'), C(-.92, .45, .34, .08, .34, 'Y', 9, .3), C(-.45, .55, .2, .08, .24, 'Y', 7, .3)], smoke: [-.2, -.6, 1.6] },
  barracks0: { a: [base(2, 2), B(0, -.12, 1.62, 1.26, .08, .48, 'W'), B(0, -.12, 1.76, 1.42, .48, .86, 'T', 1, .1), win(.02, .52, .36, .08, .4, 'X'), win(-.5, .52, .24, .22, .38, 'Q'), win(.52, .52, .24, .22, .38, 'Q'), B(-.66, .76, .42, .14, .08, .2, 'B', .9), B(.64, .76, .42, .14, .08, .2, 'B', .9), C(.72, -.66, .04, .08, 1.3, 'K', 6)], top: [.72, -.66, 1.3] },
  factory0: { a: [base(3, 2), B(0, -.16, 2.66, 1.44, .08, .7, 'W'), ...[-.88, 0, .88].map(x => P([[x - .44, -.88], [x + .44, -.88], [x + .44, .56], [x - .44, .56]], .7, .7, 'T')), ...[-.88, 0, .88].flatMap(x => [{ ...B(x, -.16, .88, 1.46, .7, 1.06, 'T', .04, 1, -.4), c: 'T' }, B(x - .4, -.16, .06, 1.3, .74, 1, 'Q', 1, 1, 0, -.01)]), win(-.36, .575, 1.2, .08, .58, 'X'), win(-.36, .585, 1.32, .58, .66, 'Y'), win(-.98, .585, .08, .08, .6, 'Y'), win(.26, .585, .08, .08, .6, 'Y'), win(.86, .575, .5, .3, .52, 'Q'), C(1.18, -.62, .13, .7, 1.42, 'K', 8), C(1.18, -.62, .15, 1.34, 1.44, 'D', 8), B(-.36, .74, 1.1, .16, .08, .1, 'Y')], smoke: [1.18, -.62, 1.45] },
  turret0: { a: [B(0, 0, .86, .86, 0, .1, 'S', .96), C(0, 0, .37, .1, .4, 'W', 8, .86), C(0, 0, .33, .4, .46, 'D', 8)], b: [B(-.06, 0, .48, .44, .46, .68, 'T', .8), B(.36, 0, .56, .12, .52, .62, 'C'), B(.62, 0, .1, .17, .5, .64, 'K'), B(-.1, 0, .2, .2, .68, .74, 'D')] },
  flak0: { a: [B(0, 0, .86, .86, 0, .1, 'S', .96), C(0, 0, .37, .1, .36, 'W', 8, .86), C(0, 0, .3, .36, .42, 'D', 8)], b: [B(-.08, 0, .34, .46, .42, .64, 'T', .82), ...two(s => B(.12, s * .15, .36, .075, .54, .62, 'K')), ...two(s => B(.36, s * .15, .26, .075, .64, .72, 'K')), ...two(s => B(.52, s * .15, .12, .1, .7, .79, 'S'))] },
  radar0: { a: [base(2, 2), B(-.34, .1, 1.05, 1.2, .08, .56, 'W'), B(-.34, .1, 1.13, 1.28, .56, .66, 'T'), B(-.34, .34, .86, .5, .66, .69, 'L'), win(-.34, .72, .7, .24, .46, 'Q'), B(-.5, -.2, .3, .3, .66, .76, 'K'), C(.5, -.24, .3, .08, .28, 'S', 8, .7), C(.5, -.24, .1, .28, 1, 'K', 8), B(.5, .56, .4, .4, .08, .3, 'S'), B(.5, .56, .44, .44, .3, .36, 'D')], b: [B(-.1, 0, .16, .2, 1, 1.16, 'K'), B(.02, 0, .1, .5, 1.02, 1.36, 'W', .9, .8), ...two(s => B(.08, s * .36, .1, .28, 1.04, 1.34, 'W', .8, .8, .03)), B(.26, 0, .34, .05, 1.16, 1.21, 'K'), C(.42, 0, .06, 1.13, 1.24, 'O', 6)], at: [.5, -.24], spin: 1 },
  airfield0: { a: [base(3, 2, 'K'), C(.48, .02, .74, .08, .1, 'W', 18), C(.48, .02, .64, .1, .11, 'S', 18), B(.48, .02, .1, .64, .11, .12, 'Y'), B(.28, .02, .1, .64, .11, .12, 'Y', 1, 1, 0, -.1), B(.68, .02, .1, .64, .11, .12, 'Y', 1, 1, 0, .1), B(.48, .02, .4, .1, .11, .125, 'Y', 1, 1, 0, .2), B(-.98, -.26, .82, 1.2, .08, .46, 'W'), B(-.98, -.26, .92, 1.28, .46, .74, 'T', .3, 1), win(-.98, .35, .5, .08, .4, 'X'), B(-.98, .66, .5, .34, .08, .36, 'S'), B(-.98, .66, .56, .4, .36, .42, 'D'), ...[-.3, .5, 1.3].flatMap(x => [B(x, .86, .1, .06, .08, .14, 'O'), B(x, -.86, .1, .06, .08, .14, 'O')])] },
  lab0: { a: [base(2, 2), B(-.02, -.06, 1.56, 1.44, .08, .52, 'W'), B(-.02, -.06, 1.64, 1.52, .52, .6, 'T'), B(-.02, -.06, 1.46, 1.34, .6, .62, 'L'), C(-.16, -.16, .56, .6, .66, 'D', 14), C(-.16, -.16, .5, .66, .92, 'Q', 14, .8), C(-.16, -.16, .4, .92, 1.08, 'Q', 14, .45), win(-.02, .67, .9, .2, .42, 'Q'), C(.58, -.5, .05, .6, 1.4, 'K', 6), C(.58, -.5, .13, 1.1, 1.16, 'S', 8), C(.58, -.5, .1, 1.26, 1.32, 'S', 8), C(.54, .34, .16, .6, .82, 'O', 8), C(.54, .34, .18, .82, .86, 'K', 8)] },
  cannon0: { a: [B(0, 0, 1.84, 1.84, 0, .1, 'S', .97), C(0, 0, .84, .1, .42, 'W', 12, .9), C(0, 0, .72, .42, .5, 'D', 12), ...ring(.95, 4, (x, y) => C(x * .72 - y * .72, x * .72 + y * .72, .15, .1, .3, 'K', 6))], b: [B(-.12, 0, .96, .86, .5, .9, 'T', .8, .82), B(.24, 0, .5, .36, .62, .82, 'D'), B(.8, 0, 1.0, .2, .66, .84, 'C'), B(1.26, 0, .2, .28, .63, .88, 'K'), B(-.4, 0, .3, .5, .9, 1, 'K')] },
  outpost0: { a: [base(2, 2), B(-.16, -.14, 1.24, 1.16, .08, .5, 'W'), B(-.16, -.14, 1.32, 1.24, .5, .6, 'T'), B(-.02, .16, .8, .4, .6, .63, 'L'), win(-.16, .45, .4, .08, .42, 'X'), win(-.6, .45, .2, .24, .4, 'Q'), B(-.4, -.3, .4, .4, .6, .7, 'K'), C(.66, .1, .05, .08, 1.25, 'K', 6), B(.66, .5, .34, .34, .08, .34, 'B'), B(.3, .7, .26, .26, .08, .28, 'B')], top: [.66, .1, 1.25] },
  hq1: { a: [...hexbase(1.42), C(0, 0, 1.22, .09, .34, 'P', 8, .86), C(0, 0, .8, .34, .42, 'V', 8), C(0, 0, .56, .42, .46, 'G', 8), ...ring(1.12, 8, (x, y, i) => i & 1 ? gem(x, y, .15, .1, .72, 'G') : [B(x, y, .3, .3, .09, .3, 'T', .7)]).flat(), ...ring(.62, 4, (x, y) => C(x * .72 - y * .72, x * .72 + y * .72, .1, .42, .86, 'T', 5, .5))], float: [...gem(0, 0, .52, .62, 1.46, 'T', 6), C(0, 0, .53, 1.1, 1.16, 'G', 6)] },
  power1: { a: [...hexbase(.94), C(0, 0, .72, .09, .26, 'P', 8, .82), C(0, 0, .36, .26, .3, 'Y', 8), ...ring(.7, 6, (x, y) => P([[x * .62 - y * .28, y * .62 + x * .28], [x * 1.1, y * 1.1], [x * .62 + y * .28, y * .62 - x * .28]], .1, .46, 'T', .5))], float: gem(0, 0, .36, .4, .94, 'Y', 6) },
  refinery1: { a: [P([[-1.42, -.4], [-1, -.9], [1, -.9], [1.42, -.4], [1.42, .4], [1, .9], [-1, .9], [-1.42, .4]], 0, .09, 'V', .98), C(-.66, 0, .66, .09, .4, 'P', 10, .9), C(-.66, 0, .5, .4, .42, 'Y', 10), B(.86, .06, .86, 1.3, .09, .12, 'K'), B(.86, .06, .1, 1.3, .12, .13, 'G'), ...gem(.2, -.56, .2, .1, 1.1, 'T'), ...gem(.2, .56, .17, .1, .86, 'T'), ...gem(-1.2, -.5, .12, .1, .7, 'G'), ...gem(-1.2, .5, .12, .1, .6, 'G'), ...two(s => B(1.28, s * .5, .14, .3, .09, .5, 'P', .8))], float: gem(-.66, 0, .2, .56, .6, 'Y') },
  barracks1: { a: [...hexbase(.94), C(0, -.08, .78, .09, .36, 'P', 8, .88), C(0, -.08, .68, .36, .64, 'T', 8, .56), C(0, -.08, .26, .64, .7, 'G', 8), win(0, .62, .44, .09, .38, 'G'), ...ring(.8, 5, (x, y, i) => i === 1 ? [] : gem(x, y, .11, .1, .5, 'G')).flat()] },
  factory1: { a: [P([[-1.42, -.4], [-1, -.9], [1, -.9], [1.42, -.4], [1.42, .4], [1, .9], [-1, .9], [-1.42, .4]], 0, .09, 'V', .98), ...two(s => B(s * .86, -.12, .78, 1.3, .09, .84, 'P', .7, .8, -s * .1)), ...two(s => B(s * .8, -.12, .5, 1, .84, .94, 'T', .85)), B(0, -.3, .94, .8, .09, .5, 'T', .96), win(0, .12, .82, .09, .44, 'G'), B(0, -.34, .6, .4, .5, .6, 'G'), ...gem(-1.18, .52, .12, .1, .6, 'G'), ...gem(1.18, .52, .12, .1, .6, 'G'), B(0, .62, .7, .16, .09, .11, 'G')] },
  turret1: { a: [C(0, 0, .43, 0, .1, 'V', 6), C(0, 0, .32, .1, .28, 'P', 6, .8), C(0, 0, .15, .28, .66, 'T', 5, .8)], b: [C(0, 0, .19, .62, .74, 'P', 6, .9), B(.2, 0, .3, .1, .64, .73, 'V', 1, .7), C(.36, 0, .08, .62, .75, 'G', 6, .7), C(0, 0, .13, .74, 1.02, 'G', 5, .1)] },
  flak1: { a: [C(0, 0, .43, 0, .1, 'V', 6), C(0, 0, .34, .1, .3, 'P', 6, .8)], b: [C(0, 0, .16, .3, .42, 'V', 6), ...[[.12, 0], [-.08, .16], [-.08, -.16]].map(([x, y]) => C(x, y, .09, .4, .92, 'T', 5, .15)), C(0, 0, .09, .42, .62, 'G', 6, .4)] },
  radar1: { a: [...hexbase(.94), C(0, 0, .6, .09, .34, 'P', 8, .8), C(0, 0, .16, .34, .8, 'V', 6, .8), ...ring(.76, 4, (x, y) => gem(x, y, .12, .1, .5, 'T')).flat()], b: [...ring(.4, 10, (x, y, i) => B(0, x, .12, .16, 1.24 + y * .9, 1.4 + y * .9, i & 1 ? 'P' : 'T', 1, 1, 0, 0)), C(0, 0, .15, 1.16, 1.42, 'G', 8, .7)], at: [0, 0], spin: .6 },
  airfield1: { a: [P([[-1.42, -.4], [-1, -.9], [1, -.9], [1.42, -.4], [1.42, .4], [1, .9], [-1, .9], [-1.42, .4]], 0, .09, 'V', .98), C(.24, 0, .6, .09, .1, 'G', 16), C(.24, 0, .44, .1, .11, 'P', 16), ...ring(.74, 14, (x, y, i) => C(x + .24, y, .12, .09, i % 7 ? .24 : .42, i & 1 ? 'P' : 'T', 6, .85)), ...gem(-1.06, -.1, .24, .1, 1.2, 'T'), ...gem(-1.16, .42, .14, .1, .66, 'G'), ...gem(-.86, -.56, .13, .1, .7, 'G')] },
  lab1: { a: [...hexbase(.94), C(0, 0, .76, .09, .24, 'P', 8, .9), ...gem(-.3, .24, .22, .2, .9, 'T'), ...gem(.34, .28, .18, .2, .68, 'G'), ...gem(.3, -.34, .24, .2, 1.06, 'T'), ...gem(-.42, -.3, .16, .2, .72, 'G')], float: gem(0, -.04, .24, .62, 1.1, 'Q', 6) },
  cannon1: { a: [C(0, 0, .96, 0, .1, 'V', 8), C(0, 0, .8, .1, .42, 'P', 8, .84), ...ring(.84, 4, (x, y) => gem(x * .72 - y * .72, x * .72 + y * .72, .12, .1, .5, 'G')).flat()], b: [C(-.06, 0, .5, .42, .8, 'T', 6, .72), B(.46, 0, .8, .3, .52, .74, 'P', 1, .7), C(.9, 0, .2, .48, .78, 'G', 6, .8), ...two(s => B(.5, s * .24, .7, .08, .5, .66, 'V')), C(-.06, 0, .18, .8, 1, 'G', 6, .3)] },
  outpost1: { a: [...hexbase(.84), C(0, 0, .58, .09, .3, 'P', 6, .8), ...ring(.62, 5, (x, y) => P([[x * .5 - y * .3, y * .5 + x * .3], [x * 1.15, y * 1.15], [x * .5 + y * .3, y * .5 - x * .3]], .1, .3, 'T', .6))], float: gem(0, 0, .28, .42, .92, 'T') },
  pump: { a: [base(2, 2), B(-.5, .1, .66, .9, .08, .44, 'S'), B(-.5, .1, .72, .96, .44, .52, 'T'), ...two(s => B(.16, s * .16, .12, .08, .08, .86, 'B', .6)), C(.68, 0, .16, .08, .3, 'K', 8), C(-.3, .7, .18, .08, .3, 'Y', 8, .5), C(.4, .66, .14, .08, .24, 'Y', 7, .5)], beam: 1 },
  tower: { a: [...ring(.42, 4, (x, y) => B((x - y) * .7, (x + y) * .7, .09, .09, 0, 1.1, 'B', .8)), B(0, 0, .84, .84, 1.1, 1.18, 'B'), ...ring(.42, 4, (x, y) => B((x - y) * .8, (x + y) * .8, .06, .06, 1.18, 1.52, 'B')), B(0, 0, 1, 1, 1.52, 1.84, 'T', .2)] },
};
const BEAM = [B(0, 0, 1.24, .12, .84, .96, 'T'), B(.58, 0, .2, .2, .72, 1, 'K', .8), B(-.56, 0, .22, .24, .76, 1, 'K')], FOOT = [B(.05, 0, .52, .32, 0, .16, 'K', .85), B(0, 0, .22, .22, .16, .66, 'S', .85)];
const PILE = { 1: B(-.14, 0, .5, .36, .23, .36, 'Y', .5), 2: B(-.14, 0, .52, .4, .23, .48, 'Y', .5), 3: B(-.14, 0, .52, .4, .23, .48, 'Q', .5) }, SIP = { 1: C(-.04, 0, .2, .28, .36, 'Y', 8, .8), 2: C(-.04, 0, .2, .28, .46, 'Y', 8, .7), 3: C(-.04, 0, .2, .28, .46, 'Q', 8, .7) };

// ---- from blocks to a picture
const N0 = 32;
function paint(g, parts, a, S, ox, oy, pl, line = 1) {   // a = turned by this much, S = pixels of one tile
  const ca = Math.cos(a), sa = Math.sin(a), L = [];
  for (const q of parts) {
    const n = q.b.length, b = new Float64Array(n * 2), t = new Float64Array(n * 2); let my = 0;
    for (let i = 0; i < n; i++) { const [x, y] = q.b[i], [u, v] = q.t[i], Y = x * sa + y * ca; b[2 * i] = ox + (x * ca - y * sa) * S; b[2 * i + 1] = oy + (Y - q.z0) * S; t[2 * i] = ox + (u * ca - v * sa) * S; t[2 * i + 1] = oy + (u * sa + v * ca - q.z1) * S; my += Y; }
    L.push({ q, b, t, n, k: q.z0 * 3 + my / n + q.o });
  }
  L.sort((x, y) => x.k - y.k);
  if (line) { g.strokeStyle = g.fillStyle = `rgba(16,20,38,${line * .62})`; g.lineWidth = Math.max(1.4, S * .055); g.lineJoin = 'round'; for (const { b, t, n } of L) { g.beginPath(); for (const p of [b, t]) { g.moveTo(p[0], p[1]); for (let i = 1; i < n; i++) g.lineTo(p[2 * i], p[2 * i + 1]); g.closePath(); } for (let i = 0; i < n; i++) { g.moveTo(b[2 * i], b[2 * i + 1]); g.lineTo(t[2 * i], t[2 * i + 1]); } g.stroke(); } }
  for (const { q, b, t, n } of L) {
    const c = pl[q.c] || pl.S, glow = GLOW[q.c];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, x0 = b[2 * i], y0 = b[2 * i + 1], x1 = b[2 * j], y1 = b[2 * j + 1], x2 = t[2 * j], y2 = t[2 * j + 1], x3 = t[2 * i], y3 = t[2 * i + 1];
      if (x0 * y1 - x1 * y0 + x1 * y2 - x2 * y1 + x2 * y3 - x3 * y2 + x3 * y0 - x0 * y3 <= .2) continue;
      const ex = x1 - x0, ey = y1 - y0, l = Math.hypot(ex, ey) || Math.hypot(x2 - x3, y2 - y3) || 1, nx = ey / l, ny = -ex / l, slope = Math.min(1, Math.hypot(x3 - x0, y3 + (q.z1 - q.z0) * S - y0) / ((q.z1 - q.z0) * S + .01));
      const s = glow ? .84 - .1 * nx : .66 - .15 * nx - .05 * ny + slope * .26 * (1 - ny * .3); g.fillStyle = css(c, s); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.fill();
    }
    g.fillStyle = css(c, 1.03); g.beginPath(); g.moveTo(t[0], t[1]); for (let i = 1; i < n; i++) g.lineTo(t[2 * i], t[2 * i + 1]); g.fill();
  }
}
OF.paint = paint;

// ---- the drawing store: all pictures sit together on a few big sheets, which phones like
const box = (parts, a, r) => { r = r || [9, 9, -9, -9]; const ca = Math.cos(a), sa = Math.sin(a); for (const q of parts) for (const [l, z] of [[q.b, q.z0], [q.t, q.z1]]) for (const [x, y] of l) { const X = x * ca - y * sa, Y = x * sa + y * ca - z; if (X < r[0]) r[0] = X; if (Y < r[1]) r[1] = Y; if (X > r[2]) r[2] = X; if (Y > r[3]) r[3] = Y; } return r; };
class Store {
  constructor(S) { this.S = S; this.map = new Map(); this.sheets = []; this.x = this.y = this.row = 0; }
  get(key, r, draw) {   // r = the space it needs around its middle: left, top, right, bottom in tiles
    const S = this.S, e = .05, x0 = r[0] - e, y0 = r[1] - e, w = Math.ceil((r[2] - r[0] + e * 2) * S) + 3, h = Math.ceil((r[3] - r[1] + e * 2) * S) + 3, W = 1024;
    if (!this.sheets.length || this.x + w > W) { this.x = 0; this.y += this.row; this.row = 0; }
    if (!this.sheets.length || this.y + h > W) { if (this.sheets.length >= 12) { this.map.clear(); this.sheets.length = 0; } const c = document.createElement('canvas'); c.width = c.height = W; this.sheets.push(c); this.x = this.y = this.row = 0; }
    const c = this.sheets[this.sheets.length - 1], g = c.getContext('2d'), ax = Math.round(-x0 * S) + 1, ay = Math.round(-y0 * S) + 1; g.save(); g.beginPath(); g.rect(this.x, this.y, w, h); g.clip(); draw(g, this.x + ax, this.y + ay, S); g.restore();
    const s = { c, x: this.x, y: this.y, w, h, ax, ay, S }; this.map.set(key, s); this.x += w + 1; this.row = Math.max(this.row, h + 1); return s;
  }
}
const dot = (g, x, y, rx, ry, a = .24) => { g.fillStyle = `rgba(10,16,34,${a})`; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); };
// d = direction 0…31 · v = what is special (load of a truck, walking step)
const DRAW = {
  body: (st, k, t, own, d, v) => { const n = T[t].key, m = M[n], parts = v && n === 'truck' ? [...m.a, PILE[v]] : v && n === 'sipper' ? [...m.a, SIP[v]] : m.a, a = d / N0 * TAU, r = T[t].r, r0 = box(parts, a); if (T[t].cls !== 3) { r0[0] = Math.min(r0[0], -r * 1.1); r0[2] = Math.max(r0[2], r * 1.2); r0[3] = Math.max(r0[3], r * 1.05); } return st.get(k, r0, (g, x, y, S) => { if (T[t].cls !== 3) dot(g, x + S * .05, y + S * .07, r * S * 1.12, r * S * .95); paint(g, parts, a, S, x, y, pal(own)); }); },
  gun: (st, k, t, own, d) => { const m = M[T[t].key] || HOUSE[T[t].key], a = d / N0 * TAU; return st.get(k, box(m.b, a), (g, x, y, S) => paint(g, m.b, a, S, x, y, pal(own))); },
  man: (st, k, t, own, d, f) => { const p = MAN[T[t].key](f), a = d / N0 * TAU, r = box(p, a, [-.1, -.1, .13, .1]).map(q => q * BIG); return st.get(k, r, (g, x, y, S) => { dot(g, x + S * .02, y + S * .01, S * .13, S * .1); paint(g, p, a, S * BIG, x, y, pal(own)); }); },
  shade: (st, k, t) => { const r = T[t].r; return st.get(k, [-r, -r * .8, r, r * .8], (g, x, y, S) => dot(g, x, y, r * S * .95, r * S * .75, .22)); },
  foot: (st, k, t, own, d) => { const a = d / N0 * TAU; return st.get(k, box(FOOT, a, [-.34, -.26, .34, .26]), (g, x, y, S) => { dot(g, x, y, S * .34, S * .26); paint(g, FOOT, a, S, x, y, pal(own)); }); },
  house: (st, k, t, own) => { const o = T[t], a = o.bw / 2, b = o.bh / 2; return st.get(k, box(HOUSE[o.key].a, 0, [-a, -b, a + .18, b + .18]), (g, x, y, S) => { g.fillStyle = 'rgba(10,16,34,.2)'; g.beginPath(); g.roundRect(x - a * S + S * .16, y - b * S + S * .16, o.bw * S, o.bh * S, S * .16); g.fill(); paint(g, HOUSE[o.key].a, 0, S, x, y, pal(own)); }); },
  float: (st, k, t, own) => { const m = HOUSE[T[t].key]; return st.get(k, box(m.float, 0), (g, x, y, S) => paint(g, m.float, 0, S, x, y, pal(own))); },
  beam: (st, k, t, own, d) => st.get(k, [-.8, -1.4, .8, -.4], (g, x, y, S) => { g.translate(x, y - .9 * S); g.rotate((d - 3) * .07); g.translate(-x, -y + .9 * S); paint(g, BEAM, 0, S, x, y, pal(own)); }),
  ore: (st, k, gm, n, v) => st.get(k, [-.5, -.62, .5, .42], (g, x, y, S) => { const parts = [], c = gm ? 'Q' : 'Y'; for (let i = 0; i < 2 + n; i++) { const a = OF.hash(i, v, 3) * TAU, r = i ? .12 + OF.hash(i, v, 5) * .26 : .04, s = (.1 + OF.hash(i, v, 7) * .09) * (.65 + n * .16), X = Math.cos(a) * r, Y = Math.sin(a) * r; if (gm) parts.push(...gem(X, Y, s * .85, 0, s * 3, c)); else parts.push(C(X, Y, s * 1.12, 0, s * 1.25, c, 5 + (i & 1), .62)); } paint(g, parts, 0, S, x, y, pal(0), .7); }),
};
const HAS = t => (M[T[t].key] || HOUSE[T[t].key]).b, FLOATS = t => HOUSE[T[t].key].float; OF.HAS = HAS; OF.FLOATS = FLOATS;
// Picks the right drawing. After zooming, the old ones are used a little longer while the new ones are made a few at a time.
class Pics {
  constructor() { this.now = new Store(32); this.old = null; this.left = 0; this.tmp = new Map(); }
  size(S) { if (S !== this.now.S) { this.old = this.now; this.now = new Store(S); } }
  start(ms) { this.end = performance.now() + ms; }
  pic(kind, a, b = 0, c = 0, d = 0) { const k = kind + a + '.' + b + '.' + c + '.' + d, s = this.now.map.get(k); if (s) return s; if (this.old && performance.now() > this.end) { const o = this.old.map.get(k); if (o) return o; } return DRAW[kind](this.now, k, a, b, c, d); }
}
OF.Pics = Pics;
OF.HOUSE = HOUSE;
// One picture for a button: the model as big as it fits
OF.icon = (key, own, px, el = document.createElement('canvas')) => {
  const t = T[I[key]], g = (el.width = el.height = px, el.getContext('2d')), pl = pal(own), jobs = [], a = t.b ? 0 : .42, add = (parts, a, x = 0, y = 0, k = 1) => jobs.push([parts, a, x, y, k]), ca = Math.cos(a), sa = Math.sin(a);
  if (t.b) { const m = HOUSE[key], at = m.at || [0, 0]; add([...m.a, ...(m.float || []), ...(m.beam ? BEAM : [])], 0); if (m.b) add(m.b, t.w ? .5 : .7, at[0], at[1]); }
  else if (t.men) for (const [x, y] of FORM[t.men].map(([x, y]) => [x * ca - y * sa, x * sa + y * ca]).sort((p, q) => p[1] - q[1])) add(MAN[key](0), a, x, y, BIG);
  else { if (key === 'walker') for (const s of [-1, 1]) add(FOOT, a, -s * .34 * sa, s * .34 * ca); add(M[key].a, a); if (M[key].b) add(M[key].b, key === 'walker' || key === 'legs' ? .25 : key === 'tank' || key === 'heavy' ? .2 : a); }
  const r = [9, 9, -9, -9]; for (const [p, a, x, y, k] of jobs) { const q = box(p, a); r[0] = Math.min(r[0], x + q[0] * k); r[1] = Math.min(r[1], y + q[1] * k); r[2] = Math.max(r[2], x + q[2] * k); r[3] = Math.max(r[3], y + q[3] * k); } if (key === 'legs') { r[0] = Math.min(r[0], -.95); r[2] = Math.max(r[2], .95); r[3] = Math.max(r[3], .85); }
  const S = Math.min(px * .92 / (r[2] - r[0]), px * .92 / (r[3] - r[1]), px / (t.b ? 1.2 : .82)), X = px / 2 - (r[0] + r[2]) / 2 * S, Y = px / 2 - (r[1] + r[3]) / 2 * S; if (key === 'legs') legs(g, X, Y, S, a, 0, own, 1); for (const [p, a, x, y, k] of jobs) paint(g, p, a, S * k, X + x * S, Y + y * S, pl); return el;
};
// The four glass legs, drawn new every time because they walk
const legs = OF.legs = (g, X, Y, S, a, ph, own, on) => { const p = pal(own); g.lineCap = g.lineJoin = 'round'; for (const k of [2, 3, 1, 0]) { const b = a + Math.PI / 4 + k * Math.PI / 2, s = Math.sin(ph * 4 + (k & 1 ? Math.PI : 0)), up = on ? Math.max(0, Math.cos(ph * 4 + (k & 1 ? Math.PI : 0))) * .16 : 0, cx = Math.cos(b), cy = Math.sin(b), fx = X + (cx * .86 + Math.cos(a) * s * .16) * S, fy = Y + (cy * .8 + Math.sin(a) * s * .16 - up) * S, kx = X + cx * .78 * S, ky = Y + (cy * .62 - 1.12) * S, hx = X + cx * .36 * S, hy = Y + (cy * .32 - .98) * S; g.fillStyle = 'rgba(10,16,34,.2)'; g.beginPath(); g.ellipse(fx, fy + up * S, S * .13, S * .09, 0, 0, TAU); g.fill(); for (const [c, w] of [['rgba(16,20,38,.6)', .17], [css(p.V), .115], [css(p.P), .05]]) { g.strokeStyle = c; g.lineWidth = w * S; g.beginPath(); g.moveTo(hx, hy); g.lineTo(kx, ky); g.lineTo(fx, fy); g.stroke(); } g.fillStyle = css(p.G); g.beginPath(); g.arc(kx, ky, S * .075, 0, TAU); g.fill(); } };

// ---- the land
const TREES = {
  leaf: [[B(0, 0, .14, .14, 0, .2, 'b', .8), B(0, 0, .66, .62, .18, .46, 'a', .88), B(-.03, -.02, .46, .44, .46, .68, 'c', .8)], [B(0, 0, .12, .12, 0, .2, 'b'), B(-.12, .05, .5, .46, .16, .42, 'a', .86), B(.16, -.1, .4, .4, .2, .6, 'c', .82)]],
  fir: [[B(0, 0, .12, .12, 0, .16, 'b'), B(0, 0, .72, .68, .14, .4, 'a', .56), B(0, 0, .52, .5, .36, .62, 'a', .5), B(0, 0, .34, .32, .58, .86, 'c', .2)], [B(0, 0, .12, .12, 0, .16, 'b'), B(0, 0, .6, .56, .12, .4, 'a', .5), B(0, 0, .4, .38, .36, .7, 'c', .2)]],
  cactus: [[B(0, 0, .2, .2, 0, .72, 'a', .8), B(.17, 0, .16, .13, .26, .38, 'a'), B(.24, 0, .13, .13, .3, .58, 'c', .8), B(-.18, 0, .16, .13, .36, .46, 'a'), B(-.24, 0, .12, .13, .4, .64, 'c', .8)], [B(0, 0, .42, .38, 0, .3, 'a', .7), B(.02, 0, .12, .12, .3, .36, 'p')]],
  bulb: [[C(0, 0, .09, 0, .36, 'b', 6), C(0, 0, .16, .3, .4, 'a', 8, 2.1), C(0, 0, .34, .4, .58, 'c', 8, .6)], [C(-.1, .06, .06, 0, .22, 'b', 6), C(-.1, .06, .2, .2, .36, 'c', 7, .6), C(.16, -.08, .07, 0, .34, 'b', 6), C(.16, -.08, .22, .32, .52, 'a', 7, .6)]],
};
const ROCKS = [[C(-.04, 0, .4, 0, .3, 'r', 6, .7), C(.22, .16, .2, 0, .18, 'r', 5, .7)], [B(-.1, -.06, .5, .46, 0, .42, 'r', .7), B(.2, .14, .3, .28, 0, .22, 'r', .74)], [C(.04, -.04, .34, 0, .5, 'r', 5, .5), C(-.24, .16, .18, 0, .2, 'r', 5, .7)]];
const noise = (x, y, s) => { const a = Math.floor(x), b = Math.floor(y); let u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const h = OF.hash; return (h(a, b, s) * (1 - u) + h(a + 1, b, s) * u) * (1 - v) + (h(a, b + 1, s) * (1 - u) + h(a + 1, b + 1, s) * u) * v; };

class Ground {
  constructor(m, theme) {   // m = something with w, h, g (kind), lv (level)
    this.m = m; this.theme = THEMES[theme] || THEMES.meadow; this.name = theme; this.w = m.w; this.h = m.h; const t = this.theme;
    this.pal = { a: rgb(t.tree[0]), c: rgb(t.tree[1]), b: rgb(t.trunk), r: rgb(t.rock), p: rgb('#ff8fb0'), S: rgb(t.rock) }; this.bits = new Map(); this.far = null; this.fresh();
  }
  fresh() { this.bits.clear(); this.was = null; this.far = null; const { m, w, h } = this; this.rd = new Int8Array(w * h).fill(-1); const D = [[1, 0], [0, 1], [-1, 0], [0, -1]]; for (let n = 0; n < w * h; n++) if (m.g[n] === 4) { const x = n % w, y = n / w | 0; for (let k = 0; k < 4; k++) { const X = x + D[k][0], Y = y + D[k][1]; if (X >= 0 && Y >= 0 && X < w && Y < h && m.lv[Y * w + X] === m.lv[n] + 1 && m.g[Y * w + X] !== 4) { this.rd[n] = k; break; } } } }
  touch(x, y) { for (const k of [...this.bits.keys()]) { const [a, b] = k.split(',').map(Number); if (x >= a * 8 - 2 && x <= a * 8 + 9 && y >= b * 8 - 2 && y <= b * 8 + 11) this.bits.delete(k); } this.stale = true; }
  z(x, y) {   // how high is the ground here?
    const X = Math.max(0, Math.min(this.w - 1, x | 0)), Y = Math.max(0, Math.min(this.h - 1, y | 0)), n = Y * this.w + X; let l = this.m.lv[n]; const d = this.rd[n]; if (d >= 0) l += d === 0 ? x - X : d === 1 ? y - Y : d === 2 ? 1 - x + X : 1 - y + Y; return l * H;
  }
  pick(x, v) { for (let k = H * 2; k > 0; k -= .06) if (this.z(x, v + k) >= k - .04) return v + k; return v; }   // which place on the ground do you see at this height of the screen?
  path(has, x0, y0, x1, y1, S, soft = has) {   // tiles melted together into one shape with round corners
    const p = new Path2D(), r = S * .42;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const X = x * S, Y = y * S, Z = X + S, W = Y + S, n = soft(x, y - 1), e = soft(x + 1, y), s = soft(x, y + 1), w = soft(x - 1, y);
      if (has(x, y)) { const a = !n && !w, b = !n && !e, c = !s && !e, d = !s && !w; p.moveTo(X + (a ? r : 0), Y); p.lineTo(Z - (b ? r : 0), Y); if (b) p.quadraticCurveTo(Z, Y, Z, Y + r); p.lineTo(Z, W - (c ? r : 0)); if (c) p.quadraticCurveTo(Z, W, Z - r, W); p.lineTo(X + (d ? r : 0), W); if (d) p.quadraticCurveTo(X, W, X, W - r); p.lineTo(X, Y + (a ? r : 0)); if (a) p.quadraticCurveTo(X, Y, X + r, Y); p.closePath(); }
      else { const f = (cx, cy, sx, sy) => { p.moveTo(cx, cy); p.lineTo(cx + sx * r, cy); p.quadraticCurveTo(cx, cy, cx, cy + sy * r); p.closePath(); }; if (has(x, y - 1) && has(x - 1, y)) f(X, Y, 1, 1); if (has(x, y - 1) && has(x + 1, y)) f(Z, Y, -1, 1); if (has(x, y + 1) && has(x + 1, y)) f(Z, W, -1, -1); if (has(x, y + 1) && has(x - 1, y)) f(X, W, 1, -1); }
    } return p;
  }
  draw(g, x0, y0, nx, ny, S) {   // the land from x0, y0, so many tiles wide and high
    const { m, theme: t, w, h, rd } = this, cl = (v, a) => v < 0 ? 0 : v >= a ? a - 1 : v, at = (x, y) => cl(y, h) * w + cl(x, w), lv = (x, y) => m.lv[at(x, y)], K = (x, y) => m.g[at(x, y)], a = x0 - 1, b = y0 - 1, c = x0 + nx, d = y0 + ny + 1, fine = S > 20, hash = OF.hash;
    g.save(); g.translate(-x0 * S, -y0 * S); g.fillStyle = t.ground[0]; g.fillRect(x0 * S - 1, y0 * S - 1, nx * S + 2, ny * S + 2);
    const spot = (x, y) => noise(x * .31, y * .31, 7) > .56; g.fillStyle = t.b[0]; g.fill(this.path(spot, a, b, c, d, S));
    const checker = l => { g.fillStyle = 'rgba(0,0,40,.028)'; for (let y = b; y <= d; y++) for (let x = a; x <= c; x++) if ((x + y) & 1 && lv(x, y) === l && K(x, y) !== 1 && (!l || (lv(x - 1, y) >= l && lv(x + 1, y) >= l && lv(x, y - 1) >= l && lv(x, y + 1) >= l))) g.fillRect(x * S, (y - l * H) * S, S, S); };
    if (fine) checker(0);
    const wet = (x, y) => K(x, y) === 1; let any = false; for (let y = b; y <= d && !any; y++) for (let x = a; x <= c; x++) if (wet(x, y)) { any = true; break; }
    if (any) { const p = this.path(wet, a - 1, b - 1, c + 1, d + 1, S); g.lineJoin = 'round'; g.strokeStyle = t.shore; g.lineWidth = S * .36; g.stroke(p); g.save(); g.clip(p); g.fillStyle = t.bank; g.fillRect((a - 1) * S, (b - 1) * S, (c - a + 3) * S, (d - b + 3) * S); g.translate(0, S * .16); g.fillStyle = t.wave; g.fill(p); g.translate(0, S * .07); g.fillStyle = t.water; g.fill(p); g.translate(0, -S * .23); if (fine) { g.fillStyle = t.wave; g.globalAlpha = .55; for (let y = b; y <= d; y++) for (let x = a; x <= c; x++) if (wet(x, y) && wet(x, y - 1) && hash(x, y, 4) < .3) { const u = hash(x, y, 9) * .5; g.fillRect((x + u) * S, (y + .4 + u * .5) * S, S * (.18 + u * .4), S * .05); } g.globalAlpha = 1; } g.restore(); }
    for (let l = 1; l < 3; l++) {
      const has = (x, y) => lv(x, y) >= l; let some = false; for (let y = b; y <= d + 1 && !some; y++) for (let x = a; x <= c; x++) if (has(x, y)) { some = true; break; } if (!some) break;
      const soft = (x, y) => has(x, y) || (K(x, y) === 4 && lv(x, y) === l - 1), p = this.path(has, a - 1, b - 1, c + 1, d + 2, S, soft), z = (l - 1) * H * S, hh = H * S; g.save(); g.translate(S * .16, S * .12 - z); g.fillStyle = 'rgba(10,16,34,.17)'; g.fill(p); g.restore();
      const st = Math.max(1, S / 28); g.save(); g.translate(0, -z); g.fillStyle = t.deep; for (let k = 0; k < hh * .42; k += st) { g.fill(p); g.translate(0, -st); } g.restore(); g.save(); g.translate(0, -z - hh * .38); g.fillStyle = t.cliff; for (let k = 0; k < hh * .6; k += st) { g.fill(p); g.translate(0, -st); } g.restore();
      if (fine) { g.fillStyle = 'rgba(10,10,30,.13)'; for (let y = b; y <= d + 1; y++) for (let x = a; x <= c; x++) if (has(x, y) && !soft(x, y + 1)) { const u = .2 + hash(x, y, 31) * .3; g.fillRect((x + u) * S, (y + 1) * S - z - hh * .94, S * .045, hh * .5); g.fillRect((x + u + .32) * S, (y + 1) * S - z - hh * .5, S * .045, hh * .44); } }
      g.save(); g.translate(0, -z - hh); g.fillStyle = t.ground[l]; g.fill(p); g.fillStyle = t.b[l]; g.fill(this.path((x, y) => has(x, y) && spot(x, y), a, b, c, d + 1, S)); g.strokeStyle = 'rgba(255,255,255,.34)'; g.lineWidth = Math.max(1, S * .05); g.stroke(p); g.restore(); if (fine) checker(l);
    }
    for (let y = b; y <= d + 1; y++) for (let x = a; x <= c; x++) if (x >= 0 && y >= 0 && x < w && y < h && K(x, y) === 4) this.ramp(g, x, y, S);
    for (let y = b; y <= d + 1; y++) for (let x = a; x <= c; x++) {   // small things standing around, from the back to the front
      if (x < 0 || y < 0 || x >= w || y >= h) continue; const k = K(x, y), l = lv(x, y), r = hash(x, y, 2), Y = y - l * H, back = y + 1 < h && lv(x, y + 1) > l ? .3 : 0;
      if (k === 0 && fine && !m.ore[y * w + x]) { if (r < .2) { const u = hash(x, y, 12) * .7 + .1, v = hash(x, y, 13) * .7 + .1, s = S * .06; g.fillStyle = t.bits[r < .13 ? 0 : r < .17 ? 1 : 2]; g.fillRect((x + u) * S, (Y + v) * S, s * 1.2, s); g.fillRect((x + u) * S + s * 1.8, (Y + v) * S - s, s, s * (r < .13 ? 1.8 : 1)); } }
      else if (k === 2 || k === 3) { const set = k === 2 ? ROCKS : TREES[t.kind], q = set[Math.floor(r * set.length * .999)], s = .9 + hash(x, y, 6) * .3, ox = (x + .5 + (hash(x, y, 7) - .5) * .16) * S, oy = (Y + .6 - back + (hash(x, y, 8) - .5) * .12) * S; g.fillStyle = 'rgba(10,16,34,.2)'; g.beginPath(); g.ellipse(ox + S * .08, oy + S * .04, S * .36 * s, S * .27 * s, 0, 0, TAU); g.fill(); paint(g, q, k === 2 ? r * 6 : 0, S * s, ox, oy, this.pal, .5); }
    }
    g.restore();
  }
  ramp(g, x, y, S) {
    const { m, theme: t, w, h, rd } = this, n = y * w + x, d = rd[n], l = m.lv[n] * H; if (d < 0) return; const Z = (cx, cy) => l + (d === 0 ? cx : d === 1 ? cy : d === 2 ? 1 - cx : 1 - cy) * H, pt = (u, v) => [(x + u) * S, (y + v - Z(u, v)) * S], quad = (q, c) => { g.fillStyle = c; g.beginPath(); q.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath(); g.fill(); }, c = rgb(t.ramp);
    if (d === 0 || d === 2) { const s = y + 1 < h ? n + w : n; if (m.g[s] !== 4 && m.lv[s] * H <= l) quad([pt(0, 1), pt(1, 1), [(x + (d === 0 ? 1 : 0)) * S, (y + 1 - l) * S]], t.cliff); }
    quad([pt(0, 0), pt(1, 0), pt(1, 1), pt(0, 1)], css(c)); for (let k = 0; k < 4; k++) { const a = k / 4, b = a + .11, q = d === 0 ? [pt(a, 0), pt(b, 0), pt(b, 1), pt(a, 1)] : d === 2 ? [pt(1 - a, 0), pt(1 - b, 0), pt(1 - b, 1), pt(1 - a, 1)] : d === 1 ? [pt(0, a), pt(1, a), pt(1, b), pt(0, b)] : [pt(0, 1 - a), pt(1, 1 - a), pt(1, 1 - b), pt(0, 1 - b)]; quad(q, css(c, .88)); }
  }
  // Draws the part of the map you see. The sharp pieces are made one after the other, so moving never stutters.
  show(g, X, Y, S, vw, vh, still) {   // X, Y = tile at the left top corner; still = nobody is zooming right now
    const { w, h } = this; if (!this.far || this.stale) { const f = Math.min(16, Math.floor(1500 / Math.max(w, h))), c = this.far || document.createElement('canvas'); c.width = w * f; c.height = h * f; this.draw(c.getContext('2d', { alpha: false }), 0, 0, w, h, f); this.far = c; this.stale = false; }
    const f = this.far.width / w, sx = Math.max(0, X), sy = Math.max(0, Y), ex = Math.min(w, X + vw / S), ey = Math.min(h, Y + vh / S), t0 = performance.now(); this.wait = 0; if (ex <= sx || ey <= sy) return;
    if (still && this.q !== S) { this.q = S; this.was = this.bits; this.bits = new Map(); } const one = this.q === S, px = Math.round(X * S), py = Math.round(Y * S);
    for (let b = Math.floor(sy / 8); b * 8 < ey; b++) for (let a = Math.floor(sx / 8); a * 8 < ex; a++) {
      const k = a + ',' + b, tw = Math.min(8, w - a * 8), tH = Math.min(8, h - b * 8), x = one ? a * 8 * S - px : Math.round((a * 8 - X) * S), y = one ? b * 8 * S - py : Math.round((b * 8 - Y) * S), W = one ? tw * S : Math.round((a * 8 + tw - X) * S) - x, Q = one ? tH * S : Math.round((b * 8 + tH - Y) * S) - y; let c = this.bits.get(k);
      if (!c && one && (!this.made || performance.now() - t0 < 4)) { this.made = 1; c = document.createElement('canvas'); c.width = tw * S; c.height = tH * S; this.draw(c.getContext('2d', { alpha: false }), a * 8, b * 8, tw, tH, S); this.bits.set(k, c); if (this.bits.size > Math.max(20, 15e6 / (64 * S * S))) this.bits.delete(this.bits.keys().next().value); }
      if (c) { if (one) g.drawImage(c, x, y); else g.drawImage(c, x, y, W, Q); if (this.bits.size > 18) { this.bits.delete(k); this.bits.set(k, c); } continue; } this.wait++; const o = this.was && this.was.get(k); if (o) g.drawImage(o, x, y, W, Q); else g.drawImage(this.far, a * 8 * f, b * 8 * f, tw * f, tH * f, x, y, W, Q);
    } this.made = 0; if (!this.wait && one) this.was = null;
  }
  mini(m = this.m) {   // one dot per tile, for the small map
    const { w, h, theme: t } = this, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h), G = t.ground.map(rgb), W = rgb(t.water), R = mix(rgb(t.rock), BLACK, .25), F = rgb(t.tree[0]), Y = rgb('#ffc22e'), Q = rgb('#27d3c2'), Z = rgb(t.ramp);
    for (let n = 0; n < w * h; n++) { const k = m.g[n]; let v = k === 1 ? W : k === 2 ? R : k === 3 ? F : k === 4 ? Z : m.ore[n] ? m.gem[n] ? Q : Y : G[m.lv[n]]; if (n >= w && m.lv[n] < m.lv[n - w] && k !== 4) v = rgb(t.cliff); im.data.set([v[0], v[1], v[2], 255], n * 4); } g.putImageData(im, 0, 0); return c;
  }
}
OF.Ground = Ground;
}
