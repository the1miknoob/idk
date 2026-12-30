'use strict';
/* More ball sets (sports, sweets, monsters, robots, gems), your own emoji and pictures, and the store of ready pictures */
(() => {
  const { disc, oval, line, bend, arc, poly, slab, round, leaf, crown, face, INK, TAU, PLANET, planets, fruit, animals } = Balls, C = () => Balls.c();

  /* ---------- sports (no faces, they look right as they are) ---------- */
  const star5 = (x, y, r, col, off = -Math.PI / 2) => { const p = []; for (let i = 0; i < 5; i++) p.push(x + Math.cos(off + i / 5 * TAU) * r, y + Math.sin(off + i / 5 * TAU) * r); poly(col, ...p); };
  const sports = [
    ['#ff9a3d', () => { arc(0, 0, 0.7, 0.07, '#ffc48f', 3.5, 5.3); slab(-0.34, -0.1, 0.68, 0.2, 0.1, '#e06f10'); }],
    ['#f4f6f8', () => { for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const px = x * 0.3 + (y % 2 ? 0.15 : 0), py = y * 0.27; if (px * px + py * py < 0.82) disc(px, py, 0.085, '#d3d9e0'); } }],
    ['#3f6fe0', () => { disc(0, 0, 0.5, '#fff'); C().fillStyle = INK; C().font = '800 .66px Rubik, sans-serif'; C().textAlign = 'center'; C().textBaseline = 'middle'; C().fillText('2', 0, 0.04); }],
    ['#d5ea3c', () => { arc(-1.15, 0, 0.8, 0.11, '#fbfff0', -1.1, 1.1); arc(1.15, 0, 0.8, 0.11, '#fbfff0', Math.PI - 1.1, Math.PI + 1.1); }],
    ['#fbf7ef', () => { for (const s of [-1, 1]) { arc(1.2 * s, 0, 0.78, 0.05, '#e0433f', s > 0 ? Math.PI - 0.95 : -0.95, s > 0 ? Math.PI + 0.95 : 0.95); for (let i = -3; i <= 3; i++) { const a = i * 0.25, x = (1.2 - Math.cos(a) * 0.78) * s, y = Math.sin(a) * 0.78; line(0.045, '#e0433f', x - 0.09, y - 0.06, x, y, x + 0.09, y - 0.06); } } }],
    ['#aab4c0', () => { for (const r of [0.86, 0.62, 0.38]) arc(0, 0, r, 0.06, '#7f8b99'); line(0.06, '#7f8b99', -1, 0, 1, 0); line(0.06, '#7f8b99', 0, -1, 0, 1); disc(0, 0, 0.12, '#dfe5eb'); }],
    ['#5b3fa8', () => { oval(-0.45, 0.5, 0.4, 0.2, 0.6, '#7356c4'); oval(0.55, 0.35, 0.28, 0.14, -0.6, '#7356c4'); disc(-0.2, -0.42, 0.13, '#25174f'); disc(0.2, -0.46, 0.13, '#25174f'); disc(0.04, -0.12, 0.14, '#25174f'); }],
    ['#fbfaf4', () => { for (let i = 0; i < 3; i++) { const c = C(); c.save(); c.rotate(i * TAU / 3); c.fillStyle = i === 1 ? '#3d8be0' : '#ffd43b'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(0.6, -0.1, 0.95, -0.55); c.lineTo(1.1, 0.1); c.quadraticCurveTo(0.5, 0.42, 0, 0); c.fill(); for (const q of [0, 0.32, 0.66]) bend(0.045, '#6f7b86', 0, 0, 0.55, -0.1 + q, 1, -0.5 + q * 1.5); c.restore(); } }],
    ['#fafbfc', () => { star5(0, 0, 0.34, '#2c313c'); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i / 5 * TAU, b = a + TAU / 10; line(0.05, '#2c313c', Math.cos(a) * 0.34, Math.sin(a) * 0.34, Math.cos(a) * 0.68, Math.sin(a) * 0.68); star5(Math.cos(a) * 0.98, Math.sin(a) * 0.98, 0.34, '#2c313c', a + Math.PI); line(0.05, '#2c313c', Math.cos(b) * 0.98, Math.sin(b) * 0.98, Math.cos(b) * 0.72, Math.sin(b) * 0.72); line(0.05, '#2c313c', Math.cos(a) * 0.68, Math.sin(a) * 0.68, Math.cos(b) * 0.74, Math.sin(b) * 0.74, Math.cos(a + TAU / 5) * 0.68, Math.sin(a + TAU / 5) * 0.68); } }],
    ['#f08a33', () => { line(0.06, '#5a3012', -1, 0, 1, 0); line(0.06, '#5a3012', 0, -1, 0, 1); arc(-1.12, 0, 0.75, 0.06, '#5a3012', -1.2, 1.2); arc(1.12, 0, 0.75, 0.06, '#5a3012', Math.PI - 1.2, Math.PI + 1.2); }],
    ['#fff', () => { const c = C(), cols = ['#ff5d6c', '#fff', '#ffd43b', '#fff', '#3fa9f5', '#fff', '#51cf66', '#fff']; cols.forEach((k, i) => { const a = i / 8 * TAU; c.fillStyle = k; c.beginPath(); c.moveTo(0.1, -0.12); c.quadraticCurveTo(Math.cos(a) * 0.6 + 0.12, Math.sin(a) * 0.6, Math.cos(a) * 1.05, Math.sin(a) * 1.05); c.arc(0, 0, 1.05, a, a + TAU / 8); c.quadraticCurveTo(Math.cos(a + TAU / 8) * 0.6 + 0.12, Math.sin(a + TAU / 8) * 0.6, 0.1, -0.12); c.fill(); }); disc(0.1, -0.12, 0.16, '#fff'); disc(0.1, -0.12, 0.08, '#c9d2db'); }],
  ];
  /* ---------- sweets ---------- */
  const crumbs = (n, cols, from, to, s = 0.05) => { for (let i = 0; i < n; i++) { const a = i * 2.4, r = from + (i * 0.37 % 1) * (to - from), x = Math.cos(a) * r, y = Math.sin(a) * r; line(s, cols[i % cols.length], x - Math.cos(i * 1.7) * 0.06, y - Math.sin(i * 1.7) * 0.06, x + Math.cos(i * 1.7) * 0.06, y + Math.sin(i * 1.7) * 0.06); } };
  const sweets = [
    ['#ff8fc0', () => { oval(-0.4, -0.45, 0.26, 0.16, -0.6, '#ffd0e5'); oval(0.45, 0.6, 0.3, 0.14, -0.5, '#ec6aa3'); }, {}],
    ['#fdfdfd', () => { const c = C(); for (let i = 0; i < 5; i++) { c.save(); c.rotate(i / 5 * TAU); c.fillStyle = '#f0525f'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(0.55, -0.4, 1.05, -0.12); c.lineTo(0.98, 0.42); c.quadraticCurveTo(0.45, 0.05, 0, 0); c.fill(); c.restore(); } disc(0, 0.04, 0.56, '#fdfdfd'); }, { s: 0.85 }],
    ['#7a4a2e', () => { bend(0.1, '#f3dcc0', -0.9, -0.3, -0.45, -0.95, -0.1, -0.5); bend(0.1, '#f3dcc0', -0.1, -0.5, 0.2, -0.2, 0.42, -0.62); bend(0.1, '#f3dcc0', 0.42, -0.62, 0.6, -0.9, 0.86, -0.4); oval(0, 0.8, 0.7, 0.14, 0, '#5f361f'); }, { y: 0.12, col: '#2a150b' }],
    ['#9fdc8f', () => { slab(-1.1, 0.42, 2.2, 0.2, 0.05, '#fff7e6'); slab(-1.1, 0.62, 2.2, 0.5, 0, '#86c776'); for (let i = -4; i <= 4; i++) disc(i * 0.25, 0.42, 0.09, '#9fdc8f'); }, { y: -0.16 }],
    ['#e0ac6a', () => { for (const [x, y, r] of [[-0.55, -0.5, 0.15], [0.45, -0.62, 0.13], [0.76, 0.02, 0.12], [0.5, 0.62, 0.16], [-0.3, 0.74, 0.13], [-0.8, 0.2, 0.12], [0, -0.45, 0.09]]) { disc(x, y, r, '#5b3620'); disc(x - r * 0.25, y - r * 0.3, r * 0.3, '#8a5a3c'); } }, { y: 0.05 }],
    ['#ffb3d1', () => { const c = C(), cols = ['#ff6b9d', '#ffd166', '#6bd0f0', '#a78bfa', '#7ddc8a']; for (let i = 0; i < 5; i++) { c.strokeStyle = cols[i]; c.lineWidth = 0.15; c.beginPath(); for (let k = 0; k <= 30; k++) { const a = i / 5 * TAU + k * 0.11, r = 0.12 + k * 0.032; c[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } c.stroke(); } disc(0, 0.02, 0.5, '#ffe3ee'); }, { s: 0.78 }],
    ['#e9b06d', () => { const c = C(); c.fillStyle = '#ff85b8'; c.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU, r = 0.86 + Math.sin(i * 0.78) * 0.05; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); crumbs(20, ['#fff', '#ffe066', '#74c0fc', '#8ce99a'], 0.5, 0.78, 0.055); disc(0, -0.45, 0.2, '#c98a45'); disc(0, -0.42, 0.16, '#fff3e4'); }, { y: 0.16 }],
    ['#fff0dc', () => { crown(12, 0.93, 1.04, '#d98a4a'); disc(0, 0, 0.88, '#ffd9ea'); arc(0, 0, 0.72, 0.13, '#ffb8d6', 0.4, 6); arc(0.03, 0, 0.5, 0.11, '#ffb8d6', 2, 7.6); disc(0, -0.62, 0.17, '#e5364b'); disc(-0.05, -0.67, 0.05, '#ff9aa5'); crumbs(10, ['#6bd0f0', '#ffd166', '#a78bfa'], 0.6, 0.85); }, { y: 0.1 }],
    ['#a5ead3', () => { for (const [x, y] of [[-0.5, -0.6], [0.3, -0.72], [0.72, -0.2], [-0.8, -0.05], [0.62, 0.45], [-0.6, 0.45]]) slab(x - 0.09, y - 0.05, 0.18, 0.1, 0.03, '#5b3620'); poly('#e2a45c', -0.98, 0.62, 0.98, 0.62, 0.6, 1.1, -0.6, 1.1); for (let i = -4; i <= 4; i++) disc(i * 0.24, 0.64, 0.12, '#a5ead3'); }, { y: 0.06 }],
    ['#eebc6b', () => { for (let i = -3; i <= 3; i++) { line(0.09, '#d1913b', i * 0.31, -1, i * 0.31, 1); line(0.09, '#d1913b', -1, i * 0.31, 1, i * 0.31); } const c = C(); c.fillStyle = '#8f4f1d'; c.beginPath(); c.moveTo(-0.7, -0.62); c.quadraticCurveTo(0, -1.05, 0.72, -0.6); c.quadraticCurveTo(0.66, -0.1, 0.5, -0.32); c.quadraticCurveTo(0.3, -0.55, 0.12, -0.36); c.quadraticCurveTo(-0.1, -0.2, -0.26, -0.42); c.quadraticCurveTo(-0.6, -0.1, -0.7, -0.62); c.fill(); slab(-0.17, -0.82, 0.34, 0.24, 0.05, '#fff1a8'); }, { y: 0.2 }],
    ['#fff6ea', () => { round(12, 0.84, (x, y, a, i) => disc(x, y, 0.17, i % 2 ? '#ff9ec4' : '#ffc9de')); disc(0, 0, 0.7, '#fff'); for (const [x, col] of [[-0.4, '#74c0fc'], [0, '#ffd43b'], [0.4, '#8ce99a']]) { slab(x - 0.045, -0.6, 0.09, 0.3, 0.03, col); oval(x, -0.68, 0.05, 0.085, 0, '#ff9f2e'); } crumbs(9, ['#ff6b9d', '#6bd0f0', '#ffd166'], 0.35, 0.62, 0.05); }, { y: 0.16 }],
  ];
  /* ---------- monsters: [color, dark, eyes, horns, teeth, pattern] ---------- */
  const monsters = [['#8be0c4', '#4bb592', 1, 0, 1, 0], ['#ffb86b', '#e98a2b', 2, 1, 0, 1], ['#c59bff', '#9563e0', 3, 0, 2, 0], ['#ff8a8a', '#dd5454', 2, 2, 2, 2], ['#7cc4ff', '#3d8edb', 1, 1, 0, 1], ['#ffe066', '#e3b514', 3, 2, 1, 2], ['#a5e36b', '#6fb634', 2, 0, 2, 1], ['#ff9fd6', '#dd63ab', 1, 2, 1, 2], ['#73dfe8', '#2eb0bd', 3, 1, 2, 1], ['#b8a48f', '#8a735c', 2, 2, 0, 2], ['#8f86f0', '#5a4ecb', 1, 2, 2, 1]].map(([col, dark, eyes, horns, teeth, pat], i) => [col, mood => {
    if (pat === 1) for (const [x, y, r] of [[-0.7, -0.35, 0.15], [-0.5, -0.68, 0.1], [0.74, 0.3, 0.16], [0.52, 0.66, 0.11], [-0.72, 0.42, 0.1]]) disc(x, y, r, dark);
    if (pat === 2) for (const s of [-1, 1]) for (const y of [-0.3, 0.02, 0.34]) poly(dark, 1.05 * s, y - 0.1, 0.62 * s, y, 1.05 * s, y + 0.1);
    if (!pat) round(16, 0.97, (x, y) => disc(x, y, 0.13, dark));
    if (horns) for (const s of [-1, 1]) if (horns === 1) poly('#fff3d6', 0.3 * s, -0.86, 0.72 * s, -0.62, 0.66 * s, -1.02); else { bend(0.16, dark, 0.2 * s, -0.7, 0.24 * s, -0.95, 0.5 * s, -0.86); disc(0.52 * s, -0.82, 0.12, '#fff3d6'); }
    oval(0, 0.62, 0.5, 0.34, 0, 'rgba(255,255,255,.32)');
    const R = eyes === 1 ? 0.34 : eyes === 2 ? 0.24 : 0.19, at = eyes === 1 ? [[0, -0.2]] : eyes === 2 ? [[-0.3, -0.2], [0.3, -0.2]] : [[-0.42, -0.12], [0, -0.38], [0.42, -0.12]];
    for (const [x, y] of at) { if (mood === 1) { disc(x, y, R, dark); line(0.06, INK, x - R * 0.8, y, x + R * 0.8, y); } else { disc(x, y, R, '#fff'); disc(x, y + (mood === 2 ? -0.05 : 0.03), R * (mood === 2 ? 0.38 : 0.56), INK); disc(x - R * 0.2, y - R * 0.2, R * 0.2, '#fff'); } }
    const c = C(), open = mood === 2 ? 0.12 : mood === 3 ? 0.3 : 0.2; c.fillStyle = '#5c2338'; c.beginPath(); if (mood === 2) c.ellipse(0, 0.42, 0.13, open, 0, 0, TAU); else { c.moveTo(-0.34, 0.3); c.quadraticCurveTo(0, 0.32 + open * 2, 0.34, 0.3); } c.closePath(); c.fill();
    if (mood !== 2) for (let k = 0; k < teeth; k++) { const x = teeth === 1 ? 0.12 : k ? 0.17 : -0.17; poly('#fff', x - 0.07, 0.3, x + 0.07, 0.3, x, 0.42); }
  }]);
  /* ---------- robots: [metal, dark, screen, light, eyes, top] ---------- */
  const robots = [['#c9d3de', '#93a1b0', '#26303d', '#7cf5d1', 0, 0], ['#ffce6a', '#dd9c25', '#33291a', '#ffe9a8', 1, 1], ['#9fd3ff', '#5fa2dd', '#17304a', '#c7ecff', 2, 2], ['#ff9f8f', '#d9644f', '#3b1d1a', '#ffd9a0', 0, 1], ['#a9e5a0', '#68b45d', '#1c3a22', '#c9ffb8', 3, 0], ['#d3b8ff', '#9a77dd', '#2b1d49', '#f2c6ff', 1, 2], ['#ffb3d3', '#df78a5', '#451b33', '#ffe0f0', 2, 0], ['#8ee3e0', '#48aba8', '#143b3b', '#b8fff6', 0, 2], ['#f2f4f7', '#b3bdc9', '#1b2430', '#ff8f8f', 1, 1], ['#ffa94d', '#d9760f', '#3a220b', '#fff0a8', 3, 2], ['#6d7a90', '#46526a', '#10151f', '#6fe3ff', 2, 1]].map(([col, dark, glass, light, eyes, top]) => [col, mood => {
    line(0.05, dark, -1, -0.52, 1, -0.52); line(0.05, dark, -1, 0.62, 1, 0.62); for (const s of [-1, 1]) { disc(0.86 * s, 0.05, 0.13, dark); disc(0.86 * s, 0.05, 0.06, col); disc(0.5 * s, 0.78, 0.055, dark); }
    if (top === 0) { slab(-0.05, -0.86, 0.1, 0.3, 0.04, dark); disc(0, -0.84, 0.12, light); } else if (top === 1) for (const x of [-0.4, 0, 0.4]) slab(x - 0.1, -0.82, 0.2, 0.13, 0.05, dark); else { slab(-0.42, -0.84, 0.84, 0.16, 0.08, dark); disc(-0.24, -0.76, 0.05, light); disc(0, -0.76, 0.05, light); disc(0.24, -0.76, 0.05, light); }
    slab(-0.7, -0.4, 1.4, 0.88, 0.26, dark); slab(-0.62, -0.33, 1.24, 0.74, 0.2, glass);
    for (const s of [-1, 1]) { const x = 0.28 * s; if (mood === 1) slab(x - 0.12, -0.08, 0.24, 0.05, 0.02, light); else if (mood === 3) bend(0.08, light, x - 0.12, 0, x, -0.24, x + 0.12, 0); else if (mood === 2) arc(x, -0.06, 0.11, 0.06, light); else if (eyes === 0) disc(x, -0.06, 0.12, light); else if (eyes === 1) slab(x - 0.12, -0.17, 0.24, 0.22, 0.05, light); else if (eyes === 2) slab(x - 0.14, -0.12, 0.28, 0.12, 0.06, light); else { arc(x, -0.06, 0.1, 0.07, light); disc(x, -0.06, 0.035, light); } }
    if (mood === 2) line(0.05, light, -0.16, 0.26, -0.08, 0.2, 0, 0.26, 0.08, 0.2, 0.16, 0.26); else if (mood === 3) { C().fillStyle = light; C().beginPath(); C().arc(0, 0.14, 0.14, 0, Math.PI); C().fill(); } else for (let i = -2; i <= 2; i++) slab(i * 0.09 - 0.03, 0.18, 0.06, 0.1, 0.02, light);
  }]);
  /* ---------- gems: [color, light, dark, corners] ---------- */
  const gems = [['#cfd8e3', '#fff', '#a3b1c2', 5], ['#ffd35c', '#fff0b8', '#e0a51c', 6], ['#ff8fb1', '#ffd3e0', '#dd5a85', 6], ['#6fd98a', '#c8f7d2', '#37a857', 8], ['#6fb8ff', '#cde8ff', '#2f82d8', 6], ['#b08cff', '#e2d3ff', '#7a4fe0', 8], ['#ffa35c', '#ffdcb8', '#e06f1b', 7], ['#4fd9cf', '#c0fbf5', '#1ba79c', 9], ['#ff6b7a', '#ffc4ca', '#c92f43', 8], ['#7be0ff', '#e2f9ff', '#36abd3', 10], ['#f4f0ff', '#fff', '#b9a8ee', 12]].map(([col, light, dark, n]) => [dark, () => {
    const p = (r, i) => { const a = -Math.PI / 2 + (i + 0.5) / n * TAU; return [Math.cos(a) * r, Math.sin(a) * r]; };
    for (let i = 0; i < n; i++) { const up = Math.sin(-Math.PI / 2 + (i + 1) / n * TAU); poly(up < -0.35 ? light : up < 0.3 ? col : dark, ...p(0.93, i), ...p(0.93, i + 1), ...p(0.56, i + 1), ...p(0.56, i)); line(0.025, light, ...p(0.93, i), ...p(0.56, i)); }
    const mid = []; for (let i = 0; i < n; i++) mid.push(...p(0.56, i)); poly(col, ...mid); poly(light, ...p(0.56, n - 1), ...p(0.56, 0), 0.05, 0.02, -0.2, -0.05); round(4, 0.09, (x, y, a, i) => poly('#fff', -0.5 + x * (i % 2 ? 1 : 2.4), -0.55 + y * (i % 2 ? 1 : 2.4), -0.5 - y, -0.55 + x, -0.5 + y, -0.55 - x));
  }]);

  /* ✏️ EDIT: the names of the balls, from the smallest to the biggest */
  const SETS = {
    space: { name: 'Planets', names: 'Moon,Sunny,Rosy,Greenie,Blue,Violet,Amber,Minty,Berry,Goldie,Red giant', art: planets.map((f, i) => [PLANET[i][0], () => f(PLANET[i]), {}]) },
    fruit: { name: 'Fruit', names: 'Blueberry,Cherry,Strawberry,Lemon,Orange,Apple,Peach,Coconut,Pineapple,Melon,Watermelon', art: fruit },
    animals: { name: 'Animals', names: 'Mouse,Hamster,Rabbit,Cat,Dog,Fox,Panda,Tiger,Lion,Bear,Elephant', art: animals },
    sports: { name: 'Sports', names: 'Table tennis ball,Golf ball,Pool ball,Tennis ball,Baseball,Steel ball,Bowling ball,Volleyball,Football,Basketball,Beach ball', art: sports },
    sweets: { name: 'Sweets', names: 'Bubble gum,Mint,Chocolate,Macaron,Cookie,Lollipop,Donut,Cupcake,Ice cream,Waffle,Party cake', art: sweets },
    monsters: { name: 'Monsters', names: 'Blip,Taz,Trio,Grom,Wink,Zappo,Moss,Lolla,Triton,Grumble,King Oog', art: monsters },
    robots: { name: 'Robots', names: 'Bit,Volt,Pixel,Rusty,Chip,Vio,Rosie,Aqua,Doc,Turbo,Titan', art: robots },
    gems: { name: 'Gems', names: 'Pebble,Topaz,Rose quartz,Emerald,Sapphire,Amethyst,Fire opal,Turquoise,Ruby,Aquamarine,Diamond', art: gems },
  };
  for (const s of Object.values(SETS)) s.names = s.names.split(',');

  /* ---------- your own balls: an emoji or a small picture for each size. They never leave this device. ---------- */
  const COLORS = PLANET.map(p => p[0]), DEFAULT = ['🫧', '🍬', '⭐', '🌸', '🎈', '🍕', '🎧', '👑', '🎮', '🌈', '🏆'], pics = {};
  let own = [];
  const okOwn = v => typeof v === 'string' && ((v.length > 0 && v.length <= 14 && !/[<>&"'\s]/.test(v)) || (v.length < 60000 && /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(v)));
  function setOwn(list) {
    own = DEFAULT.map((d, i) => Array.isArray(list) && okOwn(list[i]) ? list[i] : d);
    own.forEach((v, i) => { if (!v.startsWith('data:')) { delete pics[i]; return; } const im = new Image(); pics[i] = im; im.onload = () => { forget('own'); if (Balls.onChange) Balls.onChange(); }; im.src = v; }); forget('own');
  }
  SETS.own = { name: 'My own', names: DEFAULT.map((_, i) => 'Ball ' + (i + 1)), art: DEFAULT.map((_, i) => [COLORS[i], () => {
    const c = C(), v = own[i] || DEFAULT[i]; if (v.startsWith('data:')) { const im = pics[i]; if (im && im.complete && im.naturalWidth) { c.drawImage(im, -1, -1, 2, 2); arc(0, 0, 0.95, 0.1, COLORS[i]); } return; }
    disc(0, 0, 0.9, 'rgba(255,255,255,.42)'); c.save(); c.scale(0.02, 0.02); c.font = '58px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000'; c.fillText(v, 0, 4); c.restore();
  }]) };

  /* paints one ball into a circle with radius r. mood: see face() */
  function paint(ctx, set, t, x, y, r, mood = 0) {
    const [col, more, f] = SETS[set].art[t]; Balls.set(ctx); ctx.save(); ctx.translate(x, y); ctx.scale(r, r); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 0.995, 0, TAU); ctx.clip(); ctx.fillStyle = col; ctx.fillRect(-1, -1, 2, 2); more(mood); ctx.restore();
    if (f) face(mood, f); arc(0, 0, 0.965, 0.07, 'rgba(25,20,45,.26)'); ctx.restore();
  }
  function shade(ctx, x, y, r) {   // the darker edge below and a little light above: the same for every ball, never turned
    ctx.save(); ctx.translate(x, y); ctx.scale(r, r); ctx.beginPath(); ctx.arc(0, 0, 1, 0, TAU); ctx.arc(0, -0.13, 1.005, 0, TAU, true); ctx.clip(); ctx.fillStyle = 'rgba(20,12,45,.24)'; ctx.fillRect(-1, 0, 2, 1); ctx.restore();
    ctx.save(); ctx.translate(x, y); ctx.scale(r, r); ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 0.1; ctx.beginPath(); ctx.arc(0, 0, 0.78, 3.65, 4.25); ctx.stroke(); ctx.restore();
  }
  function odd(ctx, k, x, y, r, hp = 1) {   // bomb, rainbow ball, rock
    Balls.set(ctx); ctx.save(); ctx.translate(x, y); ctx.scale(r, r); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (k === 1) { disc(0, 0, 1, '#343a4a'); slab(-0.24, -1.02, 0.48, 0.3, 0.08, '#5b6478'); face(2, { col: '#f4f6fb', cheeks: false, y: 0.12 }); }
    else if (k === 2) { const cols = ['#ff6b6b', '#ffa94d', '#ffe066', '#69db7c', '#4dabf7', '#b197fc']; cols.forEach((q, i) => { ctx.fillStyle = q; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 1, i / 6 * TAU, (i + 1.03) / 6 * TAU); ctx.fill(); }); disc(0, 0, 0.6, '#fff'); face(3, { s: 0.85 }); }
    else { poly('#8d939e', -0.98, 0.1, -0.72, -0.66, -0.1, -0.99, 0.62, -0.78, 0.99, -0.06, 0.8, 0.62, 0.2, 0.98, -0.55, 0.84); poly('#a9b0ba', -0.72, -0.66, -0.1, -0.99, 0.62, -0.78, 0.3, -0.32, -0.42, -0.25); poly('#747b87', 0.99, -0.06, 0.8, 0.62, 0.2, 0.98, 0.24, 0.3); if (hp < 2) line(0.08, '#4c525d', -0.3, -0.9, -0.05, -0.35, -0.35, 0.05, 0.05, 0.4, -0.1, 0.9); }
    ctx.restore();
  }
  /* ---------- ready pictures ---------- */
  const store = new Map(); let sharp = 2;
  function forget(set) { for (const k of store.keys()) if (!set || k.startsWith(set + '|')) store.delete(k); }
  function sprite(key, r, f) {
    let s = store.get(key); if (s) return s; const px = Math.max(8, Math.ceil(r * sharp * 2 + 4)); s = document.createElement('canvas'); s.width = s.height = px; f(s.getContext('2d'), px / 2, r * sharp); s.half = px / 2 / sharp; store.set(key, s); return s;
  }
  const picture = (set, t, mood = 0) => sprite(`${set}|${t}|${mood}`, MD.RADII[t], (x, m, r) => paint(x, set, t, m, m, r, mood));
  const shadow = () => sprite('-shade', 60, (x, m, r) => shade(x, m, m, r)), special = (k, hp) => sprite(`-odd${k}|${hp > 1 ? 2 : 1}`, MD.ODD[k], (x, m, r) => odd(x, k, m, m, r, hp));
  function icon(cv, set, t, mood = 0) {   // one ball into a small canvas of the page
    const x = cv.getContext('2d'), m = cv.width / 2; x.clearRect(0, 0, cv.width, cv.height); if (t === null || t === undefined || t < 0) return;
    if (t >= MD.ICE) { paint(x, set, t - MD.ICE, m, m, m * 0.8); x.fillStyle = 'rgba(190,232,255,.55)'; x.beginPath(); x.roundRect(m * 0.06, m * 0.06, m * 1.88, m * 1.88, m * 0.3); x.fill(); return; }
    if (t >= MD.BOMB) { odd(x, MD.kindOf(t), m, m, m * 0.92, 2); shade(x, m, m, m * 0.92); return; } paint(x, set, t, m, m, m * 0.96, mood); shade(x, m, m, m * 0.96);
  }
  Object.assign(Balls, { SETS, COLORS, DEFAULT, setOwn, okOwn, paint, shade, picture, shadow, special, icon, forget, sharpen(v) { if (Math.abs(v - sharp) > 0.02) { sharp = v; forget(); } }, colorOf: (set, t) => SETS[set].art[t] ? (set === 'own' ? COLORS[t] : SETS[set].art[t][0]) : '#fff', nameOf: (set, c) => c >= MD.ICE ? 'frozen ' + SETS[set].names[c - MD.ICE] : c === MD.BOMB ? 'Bomb' : c === MD.JOKER ? 'Rainbow ball' : c === MD.ROCK ? 'Rock' : SETS[set].names[c] || '' });
  Object.defineProperty(Balls, 'own', { get: () => own }); setOwn([]);
})();
