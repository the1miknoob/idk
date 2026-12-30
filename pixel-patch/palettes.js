'use strict';
// Pixel Patch: ready-made palettes. Each one is a list of rows from dark to light; the Shade tool walks along these rows.
// A row is "hue strength how-many dark light turn" (hue 0 pink-red, 30 red, 60 orange, 100 yellow, 145 green, 195 teal, 260 blue, 300 purple, 350 pink;
// dark and light from 0 to 100; turn = how far the hue moves from the dark to the light end) or simply #colors.
const PALS = (() => {
  const P = typeof PX !== 'undefined' ? PX : require('./core.js');
  // ✏️ EDIT: add your own here: 'Name': 'row, row, row'
  const LIST = {
    'Patch': '#1d1a33 #fff9ef, #e8384f #ff8a2b, #ffd23f #8fd14f, #1f9d55 #17b8a6, #5cc9f5 #2f6bff, #27357e #8a4fe0, #ff7fb6 #f6bd92, #8a5133 #8d93a8',
    'Big box': '285 2 6 17 99 0, 18 20 4 36 78 14, 50 17 4 45 84 18, 88 16 4 56 94 14, 140 17 4 34 86 -26, 190 11 4 36 88 -16, 250 16 5 30 86 -30, 300 18 4 34 82 14, 352 18 4 42 86 14, 45 8 5 26 88 28',
    'Ink and paper': '#23233b #f5ecd7', 'Pond': '135 9 4 24 88 -22', 'Lantern': '-40 16 5 22 93 135', 'Moonlight': '290 9 6 16 94 -80', 'Gray steps': '270 1 8 12 99 0',
    'Sunset': '300 13 4 20 52 40, 15 19 3 55 72 25, 60 15 3 78 94 34', 'Deep sea': '275 11 4 16 46 -40, 205 12 4 54 92 -25, 25 17 2 62 76 20', 'Forest walk': '150 9 5 20 80 -36, 60 7 4 26 70 14, 25 17 1 58 58 0, 95 7 1 95 95 0',
    'Candy shop': '350 17 4 48 90 14, 310 13 3 52 84 -8, 200 11 3 60 90 -10, 95 13 2 86 95 6, 330 9 1 24 24 0', 'Chalk': '15 8 2 74 88 10, 70 9 2 80 92 14, 135 8 2 78 91 -8, 220 7 2 74 90 -10, 300 8 2 70 87 8, 280 2 2 32 98 0', 'Neon night': '285 8 3 13 30 6, 345 26 2 60 74 6, 195 15 2 72 88 -6, 130 25 1 86 86 0, 105 19 1 94 94 0, 305 27 1 56 56 0, 275 1 1 98 98 0',
    'Desert': '40 9 5 26 76 28, 85 9 3 80 95 10, 200 7 3 48 82 -14, 145 9 2 42 60 -14', 'Winter': '262 10 6 22 97 -34, 20 16 2 48 62 8, 150 7 2 34 50 0', 'Lava': '5 7 2 15 24 10, 22 19 3 36 60 12, 48 18 2 70 78 14, 90 16 2 88 96 10', 'Autumn': '30 16 4 32 66 26, 72 15 3 70 88 18, 125 10 3 32 58 -18, 50 6 2 22 94 30',
    'Faces': '40 6 5 30 62 12, 55 7 5 68 93 14, 20 12 2 52 68 4, 45 7 3 18 42 14, 80 11 2 66 86 8, 260 11 2 42 66 -8, 290 2 2 16 99 0', 'Garden': '140 15 5 28 88 -26, 5 19 3 48 80 10, 95 16 2 82 94 4, 305 14 3 42 78 8, 235 10 2 72 92 -8, 50 7 2 30 50 8', 'Space': '280 9 5 11 46 16, 330 16 3 48 78 40, 200 11 3 58 92 -20, 90 13 1 92 92 0, 260 1 2 72 99 0', 'Rust': '45 10 5 24 72 14, 215 5 4 28 82 -14, 85 10 1 86 86 0',
    'Toy box': '27 22 2 48 62 8, 92 17 2 78 92 6, 258 20 2 44 64 -10, 145 18 2 50 74 -10, 55 18 1 74 74 0, 285 3 3 20 99 0', 'Coffee': '50 6 7 20 92 36, 25 14 1 52 52 0', 'Berry bowl': '355 17 5 28 82 18, 300 13 4 26 74 6, 135 13 2 50 74 -10, 90 4 1 97 97 0', 'Metal': '265 3 7 18 97 -20, 85 12 4 44 90 12, 35 10 2 40 60 10', 'Jungle': '150 12 6 17 84 -46, 40 9 3 28 58 14, 55 18 2 68 80 14, 210 10 2 60 84 -8', 'Storm': '255 6 7 19 95 -36, 95 15 1 90 90 0',
    'Granny’s sofa': '40 12 3 34 62 18, 85 12 3 62 88 6, 170 7 3 36 68 -10, 20 9 2 60 80 14, 60 3 2 26 95 20', 'Bubble gum': '345 16 6 34 94 20, 215 10 3 58 90 -14', 'Fruit salad': '22 20 3 46 72 14, 60 17 2 74 84 10, 105 17 2 88 95 -4, 135 17 3 48 82 -14, 330 15 2 44 66 8, 80 3 2 24 98 0', 'Swamp': '120 7 6 18 82 -22, 310 9 3 26 56 14, 195 9 2 52 74 -8',
  };
  function build(spec) { return spec.split(', ').map(row => { if (row[0] === '#') return row.split(' ').map(P.int); const [h, c, n, a, b, t] = row.split(' ').map(Number); return Array.from({ length: n }, (_, i) => { const k = n > 1 ? i / (n - 1) : .5, L = (a + (b - a) * k) / 100; return P.lch(L, c / 100 * (.72 + .28 * Math.sin(Math.PI * Math.min(1, k * .9 + .12))), h + t * (k - .5) + 360); }); }); }
  const all = Object.entries(LIST).map(([name, spec]) => { const rows = build(spec); return { name, rows, list: [...new Set(rows.flat())] }; });
  // the neighbors of a color in its row: { color: [darker, lighter] }. The Patch palette has no real rows, so its shades are worked out
  const next = new Map(); for (const p of all.slice(1)) for (const r of p.rows) if (r.length > 2) r.forEach((c, i) => { if (!next.has(c)) next.set(c, [r[i - 1], r[i + 1]]); });
  const step = (c, dir) => { const n = next.get(c), v = n && n[dir > 0 ? 1 : 0]; return v === undefined ? P.shift(c, dir) : v; };
  return { all, step, get: name => all.find(p => p.name === name) || all[0] };
})();
if (typeof module !== 'undefined') module.exports = PALS;
