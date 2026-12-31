/* Reaction Lab, the pictures: one for each test, the shapes, and the little towns for "What changed". Everything out of blocks, as SVG text. */
(function (root) {
'use strict';
const C = typeof module !== 'undefined' ? require('./core.js') : root.LabCore, A = {};
const dark = (hex, k = .72) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const R = (x, y, w, h, c, r = 6, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"${more}/>`;
const K = (x, y, w, h, c, r = 7, e = 5) => R(x, y + e, w, h, dark(c), r) + R(x, y, w, h, c, r);   // a block with its darker edge below
const P = (d, c = '#fff', w = 5) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const O = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const word = (x, y, s, t, c) => `<text x="${x}" y="${y}" font-family="Rubik, sans-serif" font-weight="800" font-size="${s}" text-anchor="middle" fill="${c}">${t}</text>`;
const num = (x, y, t, c = '#ffffff', s = 30) => K(x, y, s, s, c, 7, 4) + word(x + s / 2, y + s * .74, s * .68, t, '#10162b');

const RED = '#ff5a6e', GREEN = '#35d073', BLUE = '#6a97ff', GOLD = '#ffc21a', SKY = '#8fd3ff', WHITE = '#ffffff';
A.INK = { red: '#ff6478', blue: '#6d9dff', green: '#35d073', yellow: '#ffd23f' };

// ---- the figures for "Two back": different in color and in shape, so they work without seeing colors ----
A.FIG = [
  c => O(50, 50, 34, c || RED), c => R(18, 18, 64, 64, c || BLUE, 12), c => `<path d="M50 14 88 82H12z" fill="${c || GOLD}" stroke="${c || GOLD}" stroke-width="8" stroke-linejoin="round"/>`,
  c => `<path d="M36 14h28v22h22v28H64v22H36V64H14V36h22z" fill="${c || GREEN}" stroke="${c || GREEN}" stroke-width="5" stroke-linejoin="round"/>`, c => `<path d="M50 12 88 50 50 88 12 50z" fill="${c || '#c59bff'}" stroke="${c || '#c59bff'}" stroke-width="7" stroke-linejoin="round"/>`,
  c => `<path d="M66 16a36 36 0 1 0 18 52A30 30 0 0 1 66 16z" fill="${c || '#ff9f43'}" stroke="${c || '#ff9f43'}" stroke-width="5" stroke-linejoin="round"/>`];
A.fig = i => `<svg viewBox="0 0 100 100" aria-hidden="true">${A.FIG[i]()}</svg>`; A.figName = ['circle', 'square', 'triangle', 'cross', 'diamond', 'moon'];

// ---- a shape out of cells, turned by some degrees ----
A.shape = (cells, angle = 0, color = GOLD) => { const w = Math.max(...cells.map(c => c[0])) + 1, h = Math.max(...cells.map(c => c[1])) + 1, u = 20, s = (Math.hypot(w, h) + .35) * u; return `<svg viewBox="${-s / 2} ${-s / 2} ${s} ${s}" aria-hidden="true"><g transform="rotate(${angle}) translate(${-w * u / 2} ${-h * u / 2})">${cells.map(([x, y]) => R(x * u + .8, y * u + .8, u - 1.6, u - 1.6, dark(color), 4) + R(x * u + 2.6, y * u + 2.6, u - 5.2, u - 5.2, color, 3)).join('')}</g></svg>`; };

// ---- the picture of each test (120 × 84), made for the test's own background color ----
const quiet = 'rgba(255,255,255,.26)', L = [[0, 0], [0, 1], [0, 2], [1, 2]];
const PIC = {
  reaction: () => K(6, 18, 44, 44, RED) + P('M57 40h9M62 35l5 5-5 5', '#fff', 4) + K(73, 18, 44, 44, GREEN) + `<circle cx="95" cy="40" r="11" fill="none" stroke="#fff" stroke-width="5"/>`,
  sound: () => K(20, 28, 20, 26, WHITE, 6) + `<path d="M36 34 58 17v50L36 50z" fill="#fff" stroke="#fff" stroke-width="5" stroke-linejoin="round"/>` + P('M70 32q7 10 0 20M81 24q13 18 0 36M92 16q19 26 0 52', GOLD),
  choice: () => [0, 1, 2, 3].map(i => i === 2 ? K(7 + i * 27, 14, 24, 46, GOLD) : K(7 + i * 27, 22, 24, 40, '#7da2ff')).join(''),
  go: () => K(9, 19, 46, 44, GREEN) + P('M22 42l7 8 13-17') + K(65, 19, 46, 44, RED) + P('M77 41h22', '#fff', 7),
  memory: () => num(6, 25, 4) + num(43, 17, 7, GOLD, 34) + num(84, 25, 1),
  grid: () => Array.from({ length: 9 }, (_, i) => [1, 4, 5, 8].includes(i) ? K(24 + i % 3 * 25, 5 + Math.floor(i / 3) * 25, 21, 20, GOLD, 5, 3) : R(24 + i % 3 * 25, 5 + Math.floor(i / 3) * 25, 21, 22, quiet, 5)).join(''),
  order: () => num(12, 40, 1, GOLD, 27) + num(38, 7, 2, WHITE, 27) + num(66, 43, 3, WHITE, 27) + num(88, 12, 4, WHITE, 27),
  twoback: () => [[6, 0], [44, 1], [82, 0]].map(([x, k]) => R(x, 32, 32, 38, '#0a3f4e', 7) + (k ? R(x + 7, 42, 18, 18, SKY, 4) : O(x + 16, 51, 10, GOLD))).join('') + P('M22 24Q60 -4 98 24', '#fff', 4) + P('M90 21l8 4 3-9', '#fff', 4),
  colors: () => R(6, 8, 108, 66, '#10162b', 12) + word(60, 40, 30, 'RED', A.INK.blue) + word(60, 66, 22, 'BLUE', A.INK.yellow),
  turn: () => `<g transform="translate(12 10)">${L.map(([x, y]) => K(x * 20, y * 20, 18, 18, GOLD, 4, 3)).join('')}</g>` + P('M58 32q8-13 19-4M78 19v10h-10', '#fff', 4) + `<g transform="translate(80 30) rotate(20 18 18)">${L.map(([x, y]) => K(y * 14 - 4, 24 - x * 14, 12.5, 12.5, SKY, 3, 2)).join('')}</g>`,
  odd: () => Array.from({ length: 12 }, (_, i) => K(12 + i % 4 * 25, 6 + Math.floor(i / 4) * 25, 21, 19, i === 6 ? '#c9b6ff' : '#9b7cf0', 5, 3)).join(''),
  change: () => [[4, RED], [64, GOLD]].map(([x, c]) => R(x, 6, 52, 70, SKY, 9) + R(x, 56, 52, 20, '#4fae55', 9) + R(x + 11, 34, 30, 28, '#fff', 3) + `<path d="M${x + 7} 36l19-18 19 18z" fill="${c}" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>` + R(x + 21, 46, 10, 16, '#7a4a2b', 2)).join(''),
  aim: () => O(60, 45, 34, '#0a1024') + O(60, 40, 34, RED) + O(60, 40, 24, '#fff') + O(60, 40, 14, RED) + O(60, 40, 5, '#fff'),
  track: () => `<path d="M8 62C28 8 50 14 58 42s28 30 42-6" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="4" stroke-dasharray="2 9" stroke-linecap="round"/>` + K(80, 14, 28, 28, GOLD) + `<circle cx="94" cy="29" r="24" fill="none" stroke="#fff" stroke-width="4"/>`,
  clicks: () => K(34, 32, 52, 34, GOLD, 9, 8) + P('M60 21V8M34 25 25 15M86 25l9-10', '#fff', 5),
  time: () => O(60, 46, 34, '#0a1024') + O(60, 41, 34, WHITE) + P('M60 41V22M60 41l12 9', '#1b2444', 6) + O(60, 41, 4, RED),
  check: () => [30, 48, 38, 58, 46].map((h, i) => K(8 + i * 22, 70 - h, 17, h, [GOLD, GREEN, SKY, '#c59bff', RED][i], 5, 4)).join(''),
};
A.pic = id => `<svg class="pic" viewBox="0 0 120 84" aria-hidden="true">${PIC[id]()}</svg>`;

// ---- "What changed": a little town with n things in it, and one of them changes ----
const HOT = ['#f0445a', '#2f6bff', '#ffc21a', '#8a4fff', '#ff7a2b', '#12a594', '#ec4fa2'], LEAF = ['#2f9e4f', '#e2852b', '#7bbf3a', '#c9463d'];
const glass = (x, y, w = 8, h = 9) => R(x, y, w, h, '#9fdcff', 2) + R(x, y + h - 2, w, 2, '#5fb4e8', 1);
const THING = { // each one stands on 0,0 (sky things hang around it). c: its color, v: 0 or 1
  house: (c, v) => R(-21, -30, 42, 30, '#fff7e8', 3) + R(-21, -4, 42, 4, '#d9cbb0', 1) + `<path d="M-27-28 0-50 27-28z" fill="${c}" stroke="${c}" stroke-width="4" stroke-linejoin="round"/>` + R(-5, -17, 11, 17, '#8a5a35', 2) + glass(-17, -23) + glass(10, -23) + (v ? R(11, -53, 7, 15, '#a65a4a', 1) : ''),
  tower: (c, v) => R(-16, -62, 32, 62, c, 4) + R(-16, -5, 32, 5, dark(c), 2) + [0, 1, 2, 3].map(i => glass(-11, -56 + i * 14) + glass(3, -56 + i * 14)).join('') + (v ? P('M0-62v-12', '#5b6478', 3) + O(0, -75, 3, '#f0445a') : ''),
  tree: c => R(-4, -20, 8, 20, '#8a5a35', 2) + R(-17, -47, 34, 32, dark(c, .82), 11) + R(-17, -49, 34, 29, c, 11),
  pine: c => R(-3, -9, 6, 9, '#8a5a35', 1) + [0, 1, 2].map(i => `<path d="M${-17 + i * 4} ${-8 - i * 13}h${34 - i * 8}L0 ${-29 - i * 12}z" fill="${i % 2 ? c : dark(c, .84)}" stroke-linejoin="round"/>`).join(''),
  cloud: () => R(-20, -7, 40, 13, '#fff', 6) + R(-11, -15, 20, 16, '#fff', 7), sun: c => O(0, 0, 14, c) + O(0, 0, 10, '#fff3b8'),
  balloon: c => `<path d="M-13-4a13 13 0 1 1 26 0q-2 10-9 15h-8q-7-5-9-15z" fill="${c}"/>` + P('M0-16v26', dark(c, .8), 3) + P('M-4 12v5M4 12v5', '#6b4a2f', 1.5) + R(-5, 16, 10, 7, '#a06a3c', 2), kite: c => `<path d="M0-15 11 0 0 17-11 0z" fill="${c}"/>` + P('M0-15V17M-11 0H11', '#ffffffaa', 1.5) + P('M0 17q7 6 0 11t2 9', '#5b6478', 1.6),
  plane: c => R(-18, -4, 36, 9, '#fff', 4) + `<path d="M-14-3l-5-9h7l5 9zM-3 2l-8 10h7l10-10z" fill="${c}"/>`,
  car: (c, v) => R(-21, -15, 42, 11, c, 4) + `<path d="M-13-14l5-9h${v ? 18 : 13}l6 9z" fill="${dark(c, .85)}" stroke="${dark(c, .85)}" stroke-width="2" stroke-linejoin="round"/>` + R(-6, -21, 8, 6, '#cdeeff', 1) + O(-11, -4, 5, '#20263a') + O(11, -4, 5, '#20263a') + O(-11, -4, 2, '#cbd2e0') + O(11, -4, 2, '#cbd2e0'),
  flower: c => P('M0 0v-13', '#2c8a44', 3) + R(-7, -25, 14, 14, c, 5) + O(0, -18, 3, '#fff3b8'), lamp: c => R(-2, -40, 4, 40, '#4a5268', 1) + R(-8, -48, 16, 10, c, 4), bush: c => R(-15, -14, 30, 14, dark(c, .82), 7) + R(-15, -16, 30, 13, c, 7),
  bench: c => R(-18, -13, 36, 4, c, 2) + R(-18, -20, 36, 4, c, 2) + R(-14, -9, 3, 9, '#4a5268', 1) + R(11, -9, 3, 9, '#4a5268', 1), sign: c => R(-1.5, -16, 3, 16, '#4a5268', 1) + R(-11, -33, 22, 18, c, 4) + P('M-5-24h9m-3-4 4 4-4 4', '#fff', 2.4),
  post: c => R(-7, -24, 14, 20, c, 4) + R(-4, -19, 8, 2.5, '#20263a', 1) + R(-2, -5, 4, 5, '#4a5268', 1),
};
const PLACE = { sky: ['cloud', 'sun', 'balloon', 'kite', 'plane', 'cloud'], back: ['house', 'tower', 'tree', 'pine', 'house', 'tree'], front: ['car', 'flower', 'lamp', 'bush', 'bench', 'sign', 'post', 'flower'] };
const colorOf = (t, r) => ['tree', 'pine', 'bush'].includes(t) ? C.pick(LEAF, r) : t === 'sun' ? '#ffb31a' : C.pick(HOT, r);
A.scene = (n, r = Math.random) => { // n things (at most 16) and one change: another color, gone, smaller, or moved
  const row = (name, xs, y, spread) => { const kinds = C.mix(PLACE[name], r); return C.mix(xs, r).map((x, i) => ({ t: kinds[i % kinds.length], x: x + C.int(-6, 6, r), y: y + C.int(-spread, spread, r), row: name })); };
  const sky = row('sky', [34, 97, 160, 223, 286], 34, 12), back = row('back', [36, 98, 160, 222, 284], 142, 3), front = row('front', [28, 81, 134, 187, 240, 293], 205, 6), list = [];
  for (let i = 0; list.length < n && i < 6; i++) for (const from of [back, front, sky]) if (from[i] && list.length < n) list.push(from[i]);
  list.forEach((o, i) => { o.i = i; o.c = colorOf(o.t, r); o.v = r() < .5 ? 1 : 0; o.s = 1; }); const k = C.int(0, list.length - 1, r), a = list[k], b = { ...a }, ways = ['gone', 'small', 'moved']; if (!['cloud', 'sun'].includes(a.t)) ways.push('color', 'color'); const how = C.pick(ways, r);
  if (how === 'color') { const set = (['tree', 'pine', 'bush'].includes(a.t) ? LEAF : HOT).filter(c => c !== a.c); b.c = C.pick(set, r); } if (how === 'small') b.s = .55; if (how === 'gone') b.s = 0; if (how === 'moved') { b.x += a.x > 160 ? -24 : 24; if (a.row === 'sky') b.y += 9; }
  return { list, k, how, b, say: { color: 'has another color', gone: 'comes and goes', small: 'gets smaller', moved: 'moves' }[how], name: a.t };
};
A.drawScene = (sc, changed) => { const order = [...sc.list].map((o, i) => i === sc.k && changed ? sc.b : o).sort((p, q) => p.y - q.y);
  return `<svg viewBox="0 0 320 230" aria-hidden="true">${R(0, 0, 320, 230, '#bfe6ff', 0)}<path d="M0 118q50-34 96-8t92-10 132 6v60H0z" fill="#9ad7a4"/>${R(0, 128, 320, 102, '#7ccb74', 0)}${R(0, 156, 320, 24, '#aab3c5', 0)}${[0, 1, 2, 3, 4, 5, 6, 7].map(i => R(8 + i * 42, 166, 18, 4, '#fff', 1)).join('')}${order.map(o => o.s ? `<g transform="translate(${o.x} ${o.y}) scale(${o.s})">${THING[o.t](o.c, o.v)}</g>` : '').join('')}</svg>`; };
A.hit = (sc, x, y) => { const mid = o => [o.x, o.y - (o.row === 'sky' ? 0 : ['house', 'tower', 'tree', 'pine'].includes(o.t) ? 26 : 14)], near = o => { const [a, b] = mid(o); return Math.hypot((x - a) / 1, (y - b) / (o.row === 'back' ? 1.3 : 1)); }; return Math.min(near(sc.list[sc.k]), near(sc.b)) < 27; };   // (did they tap the thing that changes?)
if (typeof module !== 'undefined') module.exports = A; else root.LabArt = A;
})(typeof window !== 'undefined' ? window : globalThis);
