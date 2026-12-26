'use strict';
/* art.js: draws the board: fields, borders, buildings. Everything is drawn in "tile units": a field is 100 wide, 0,0 is its middle. */
const FA = {};
(function () {
FA.K = .82; // how flat the board lies
/* ✏️ EDIT: army colors: c = main, d = dark edge, l = light, and a sign so nobody needs to tell colors apart */
FA.TEAM = [{ c: '#2f7bff', d: '#1a4db5', l: '#a9caff', sign: 'circle' }, { c: '#ee4540', d: '#a82420', l: '#ffb9b0', sign: 'tri' }, { c: '#12a06a', d: '#0a6b46', l: '#9fe6c4', sign: 'square' }, { c: '#f5b800', d: '#b07f00', l: '#ffe89a', sign: 'star' }, { c: '#8f4dff', d: '#5c28b8', l: '#d3b8ff', sign: 'diamond' }, { c: '#ff7a1f', d: '#b84d06', l: '#ffcfa6', sign: 'cross' }];
FA.NONE = { c: '#a4adbf', d: '#737d92', l: '#d9deea', sign: '' };
FA.team = t => t < 0 || t == null ? FA.NONE : FA.TEAM[t];
/* ✏️ EDIT: four looks of the world */
FA.THEME = {
  grass: { land: ['#c3e28f', '#bbdc85', '#cbe79a'], side: '#a97c4c', rim: '#8fbf58', tree: ['#3f9b4b', '#57b45a', '#2f7f41'], hill: '#a5cf6c', hillD: '#84b04e', rock: '#a7adbd', rockD: '#7e859a', cap: '#ffffff', sea: ['#4fb4ee', '#48abe8'], shore: '#7fd3f5', deep: '#2b7fc0', road: '#e9d9b4', mud: '#9db072' },
  desert: { land: ['#f3dfa8', '#eed79b', '#f7e6b5'], side: '#c08a4c', rim: '#dcb871', tree: ['#4f9c57', '#69b561', '#3d8048'], hill: '#eac887', hillD: '#d0a75f', rock: '#d8a878', rockD: '#b07f52', cap: '#f8dcb4', sea: ['#3fbfd6', '#38b5cd'], shore: '#8be3e6', deep: '#2388a5', road: '#c7ab78', mud: '#c9b87a' },
  snow: { land: ['#eef5fb', '#e4eef7', '#f6fafe'], side: '#8fa5bd', rim: '#c6d8e8', tree: ['#3d8a72', '#4fa085', '#2f7360'], hill: '#d9e6f2', hillD: '#b9ccdf', rock: '#9fb0c6', rockD: '#778aa5', cap: '#ffffff', sea: ['#5c9fd8', '#5497d1'], shore: '#a4d3f0', deep: '#33699f', road: '#cdbfae', mud: '#b5c7c9' },
  moon: { land: ['#c9c3e3', '#c1bade', '#d2cde9'], side: '#77699f', rim: '#a79dcb', tree: ['#e26bd0', '#f08ade', '#b84aa9'], hill: '#b3a9d6', hillD: '#9488bd', rock: '#8a7fb3', rockD: '#665b8d', cap: '#8ff0e4', sea: ['#38cbb1', '#31c0a7'], shore: '#8df2dc', deep: '#1c8a78', road: '#efe9fb', mud: '#a9a0c9' }
};
const _sh = {};
/* a lighter (+) or darker (-) version of a color */
FA.shade = (h, a) => { const k = h + a; if (_sh[k]) return _sh[k]; const n = parseInt(h.slice(1), 16), f = v => Math.round(a < 0 ? v * (1 + a) : v + (255 - v) * a); return _sh[k] = `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };
FA.mix = (a, b, t) => { const k = a + b + t; if (_sh[k]) return _sh[k]; const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), f = s => Math.round((x >> s & 255) * (1 - t) + (y >> s & 255) * t); return _sh[k] = '#' + ((1 << 24) + (f(16) << 16) + (f(8) << 8) + f(0)).toString(16).slice(1); };
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, Math.min(r, w / 2, Math.max(0, h / 2))); c.fill(); };
/* the block everything is built from: flat color with a darker edge below */
const box = FA.box = (c, x, y, w, h, col, r = 3, e = 4) => { c.fillStyle = FA.shade(col, -.3); rr(c, x, y, w, h, r); c.fillStyle = col; rr(c, x, y, w, h - e, r); };
const poly = FA.poly = (c, col, ...p) => { c.fillStyle = col; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); };
const dot = FA.dot = (c, col, x, y, r, q = r) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r, q, 0, 0, 7); c.fill(); };
const line = FA.line = (c, col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

/* ---------- where is a field? S = half its width in pixels ---------- */
FA.pos = (w, i, S) => { const x = i % w, y = (i / w | 0) + (x & 1) * .5; return [S * (1.5 * x + 1), S * 1.7320508 * FA.K * (y + .62)]; };
FA.size = (w, h, S) => [S * (1.5 * w + .5), S * 1.7320508 * FA.K * (h + .75) + S * .3];
FA.field = (w, h, S, px, py) => { // which field is under a point?
  let b = -1, bd = 1e9; const cx = Math.round((px / S - 1) / 1.5); for (let x = cx - 1; x <= cx + 1; x++) if (x >= 0 && x < w) { const ry = Math.round(py / (S * 1.7320508 * FA.K) - .62 - (x & 1) * .5); for (let y = ry - 1; y <= ry + 1; y++) if (y >= 0 && y < h) { const [a, q] = FA.pos(w, y * w + x, S), d = (a - px) ** 2 + ((q - py) / FA.K) ** 2; if (d < bd) { bd = d; b = y * w + x; } } } return bd < S * S * 1.05 ? b : -1; };
const hh = FA.hh = 50 * .8660254 * FA.K, CO = FA.CO = [[50, 0], [25, hh], [-25, hh], [-50, 0], [-25, -hh], [25, -hh]], EDGE = FA.EDGE = [[0, 1], [5, 0], [4, 5], [3, 4], [2, 3], [1, 2]];
const mid = d => { const [a, b] = EDGE[d]; return [(CO[a][0] + CO[b][0]) / 2, (CO[a][1] + CO[b][1]) / 2]; };
FA.hex = (c, k = 1, dy = 0) => { c.beginPath(); CO.forEach((p, i) => i ? c.lineTo(p[0] * k, p[1] * k + dy) : c.moveTo(p[0] * k, p[1] * k + dy)); c.closePath(); };

/* ---------- pictures that are drawn once and then only copied ---------- */
let stamps = new Map(), stampS = 0;
FA.stamp = (c, key, x, y, S, dpr, draw, big = 1) => {
  if (stampS !== S * dpr) { stamps = new Map(); stampS = S * dpr; } let p = stamps.get(key); const R = Math.ceil(S * dpr * 1.5 * big);
  if (!p) { p = document.createElement('canvas'); p.width = p.height = R * 2; const q = p.getContext('2d'); q.translate(R, R * 1.25); q.scale(S * dpr / 50, S * dpr / 50); draw(q); stamps.set(key, p); }
  c.drawImage(p, x - R / dpr, y - R * 1.25 / dpr, R * 2 / dpr, R * 2 / dpr);
};

/* ---------- things that stand on fields ---------- */
const tree = (c, th, x, y, k, t) => {
  if (th === 'desert') { const g = t.tree[0]; line(c, FA.shade(g, -.25), 8 * k, x, y, x, y - 22 * k); line(c, g, 5.5 * k, x, y - 1, x, y - 23 * k); line(c, g, 4.5 * k, x, y - 9 * k, x + 8 * k, y - 10 * k, x + 8 * k, y - 17 * k); line(c, g, 4.5 * k, x, y - 6 * k, x - 7 * k, y - 7 * k, x - 7 * k, y - 13 * k); return; }
  if (th === 'moon') { poly(c, t.tree[0], x - 7 * k, y, x - 5 * k, y - 20 * k, x, y - 27 * k, x, y); poly(c, t.tree[2], x + 7 * k, y, x + 5 * k, y - 18 * k, x, y - 27 * k, x, y); poly(c, t.tree[1], x + 6 * k, y + 1, x + 9 * k, y - 11 * k, x + 13 * k, y); return; }
  box(c, x - 2.5 * k, y - 8 * k, 5 * k, 10 * k, '#8a5a35', 1, 2); const g = t.tree;
  for (let i = 0; i < 3; i++) { const w = (15 - i * 3.4) * k, q = y - (5 + i * 8.5) * k; poly(c, g[2], x - w, q, x + w, q, x + w * .3, q - 13 * k, x - w * .3, q - 13 * k); poly(c, i === 1 ? g[1] : g[0], x - w, q - 2 * k, x + w * .55, q - 2 * k, x + w * .2, q - 13 * k, x - w * .3, q - 13 * k); if (th === 'snow') poly(c, '#fff', x - w * .55, q - 7 * k, x + w * .5, q - 7 * k, x + w * .26, q - 13.5 * k, x - w * .3, q - 13.5 * k); }
};
const DECO = {
  f: (c, th, t, v) => [[-24, -9, .8], [4, -14, .9], [27, -6, .8], [-32, 9, .85], [-8, 9, 1], [18, 13, .95], [-14, 24, .7], [33, 12, .6]].filter((_, k) => k !== v + 4).forEach(([x, y, k], n) => tree(c, th, x + (rnd(v, n) - .5) * 5, y + 3, k * 1.05, t)),
  h: (c, th, t, v) => { for (const [x, y, w, h] of v % 2 ? [[-15, -4, 22, 19], [16, 6, 25, 22], [-13, 17, 20, 13]] : [[12, -5, 24, 20], [-17, 6, 24, 21], [14, 19, 21, 13]]) { c.fillStyle = t.hillD; c.beginPath(); c.ellipse(x, y + 5, w, h, 0, Math.PI, 0); c.fill(); rr(c, x - w, y + 4, w * 2, 5, 3); c.fillStyle = t.hill; c.beginPath(); c.ellipse(x - 1, y + 4, w - 2, h - 2, 0, Math.PI, 0); c.fill(); line(c, FA.shade(t.hill, .45), 2.5, x - w * .5, y - h * .45, x - w * .15, y - h * .72); } },
  m: (c, th, t, v) => { const P = v % 2 ? [[17, 6, 26, 50], [-18, 12, 25, 58], [10, 24, 20, 30]] : [[-19, 5, 24, 46], [14, 12, 28, 62], [-13, 24, 21, 32]]; for (const [x, y, w, h] of P) { poly(c, t.rockD, x - w, y, x - w * .5, y - h * .55, x, y - h, x + w * .55, y - h * .5, x + w, y); poly(c, t.rock, x - w, y, x - w * .5, y - h * .55, x, y - h, x - w * .12, y - h * .4, x + w * .1, y); poly(c, t.cap, x - w * .3, y - h * .74, x, y - h, x + w * .33, y - h * .7, x + w * .08, y - h * .62, x - w * .1, y - h * .7); } },
  s: (c, th, t, v) => { for (const [x, y, w] of [[-18, -8, 17], [14, 2, 20], [-10, 17, 15]]) { dot(c, FA.shade(t.mud, -.25), x, y + 1, w, w * .42); dot(c, FA.mix(t.shore, t.mud, .45), x, y - 1, w * .88, w * .33); } for (const [x, y] of [[-32, 6], [2, -14], [28, 14], [6, 22]]) for (let k = -1; k < 2; k++) line(c, t.tree[0], 2, x + k * 3, y, x + k * 5, y - 10 + Math.abs(k) * 3); },
  o: (c, th, t, v) => { for (const [x, y, k] of [[-18, 2, 1], [14, -8, .8], [10, 16, 1.1]]) { dot(c, 'rgba(255,255,255,.75)', x, y + 3, 16 * k, 6 * k); poly(c, t.rockD, x - 11 * k, y + 3, x - 5 * k, y - 12 * k, x + 5 * k, y - 9 * k, x + 11 * k, y + 3); poly(c, t.rock, x - 11 * k, y + 3, x - 5 * k, y - 12 * k, x + 1 * k, y + 3); } },
  '.': (c, th, t, v) => { if (v === 0) for (const [x, y] of [[-20, 8], [16, -6]]) { line(c, FA.shade(t.land[1], -.18), 2, x - 4, y, x - 6, y - 5); line(c, FA.shade(t.land[1], -.18), 2, x, y, x, y - 7); line(c, FA.shade(t.land[1], -.18), 2, x + 4, y, x + 6, y - 5); } else if (v === 1) { dot(c, FA.shade(t.land[1], -.16), 14, 9, 6, 3.4); dot(c, FA.shade(t.land[1], .5), 13, 7.6, 5, 3); } }
};
const win = (c, x, y, n, m) => { for (let a = 0; a < n; a++) for (let b = 0; b < m; b++) { c.fillStyle = (a + b * 2) % 3 ? '#7fc4ee' : '#ffe27a'; c.fillRect(x + a * 6, y + b * 7, 3.6, 4); } };
FA.DECO = DECO; /* buildings: k = team colors */
FA.BUILD = {
  city: (c, k) => { const w = '#fbf7ee'; box(c, -36, -46, 21, 50, w); win(c, -32, -38, 3, 5); box(c, -38, -51, 25, 9, k.c); box(c, 12, -38, 22, 40, '#efe6d6'); win(c, 16, -30, 3, 4); box(c, 10, -43, 26, 9, k.c); box(c, -13, -25, 24, 31, w); win(c, -9, -14, 3, 2); poly(c, k.d, -17, -23, 14, -23, 7, -36, -10, -36); poly(c, k.c, -17, -25, 14, -25, 7, -38, -10, -38); },
  hq: (c, k) => { const w = '#e4e8f2', d = '#c9cfde'; box(c, -40, -34, 20, 42, d); box(c, 20, -34, 20, 42, d); box(c, -28, -22, 56, 32, w, 3, 5); box(c, -15, -54, 30, 58, w); for (const x of [-40, 20]) for (const a of [0, 7.5, 15]) box(c, x + a - .5, -41, 5.5, 10, k.c, 1, 3); for (const a of [-16, -4.5, 7]) box(c, a, -62, 9, 12, k.c, 1, 3); c.fillStyle = '#3a4260'; rr(c, -8, -10, 16, 17, 7); FA.sign(c, k.sign || 'circle', 0, -30, 7.5, k.c); for (const x of [-34, 27]) { c.fillStyle = '#5b6685'; rr(c, x, -20, 7, 11, 3); } },
  factory: (c, k) => { box(c, 20, -52, 11, 44, '#c06a4a'); c.fillStyle = '#fff'; c.fillRect(20, -46, 11, 4); for (let a = 0; a < 3; a++) { poly(c, k.d, -38 + a * 19, -14, -38 + a * 19, -34, -19 + a * 19, -20, -19 + a * 19, -14); poly(c, k.c, -38 + a * 19, -16, -38 + a * 19, -36, -19 + a * 19, -22, -19 + a * 19, -16); poly(c, '#cfeaff', -35 + a * 19, -19, -35 + a * 19, -29, -26 + a * 19, -23, -26 + a * 19, -19); } box(c, -40, -18, 78, 27, '#e8e2d6', 3, 5); c.fillStyle = '#454f6b'; rr(c, -14, -11, 26, 16, 2); c.fillStyle = '#ffcf33'; for (let a = 0; a < 3; a++) c.fillRect(-14 + a * 9.5, -11, 5, 3); win(c, -34, -9, 3, 1); win(c, 19, -9, 3, 1); },
  airport: (c, k) => { poly(c, '#5a6279', -44, 14, -24, -2, 46, -2, 30, 14); for (let a = 0; a < 5; a++) poly(c, '#fff', -30 + a * 13, 7, -27 + a * 13, 4.6, -20 + a * 13, 4.6, -23 + a * 13, 7); c.fillStyle = k.d; c.beginPath(); c.ellipse(17, -4, 23, 24, 0, Math.PI, 0); c.fill(); c.fillStyle = k.c; c.beginPath(); c.ellipse(17, -7, 23, 22, 0, Math.PI, 0); c.fill(); c.fillStyle = '#3d4663'; c.beginPath(); c.ellipse(17, -4, 14, 14, 0, Math.PI, 0); c.fill(); box(c, -30, -40, 11, 38, '#f2efe8'); box(c, -37, -52, 25, 14, '#93d7f7'); box(c, -39, -57, 29, 8, k.c); },
  harbor: (c, k) => { box(c, -42, 2, 84, 13, '#c0915b', 2, 5); for (let a = -36; a < 40; a += 12) line(c, '#8f6638', 1.5, a, 3, a, 9); box(c, -36, -18, 26, 22, '#f4efe4'); poly(c, k.d, -40, -16, -6, -16, -13, -29, -33, -29); poly(c, k.c, -40, -18, -6, -18, -13, -31, -33, -31); box(c, 16, -52, 8, 56, k.c); box(c, -10, -54, 50, 8, k.c); line(c, '#3a4260', 2, -4, -46, -4, -30); box(c, -10, -31, 13, 10, '#ffb52e', 2, 3); box(c, 27, -8, 15, 11, '#4fb286', 2, 3); },
  mine: (c, k) => { poly(c, '#8a6a50', -40, 8, -28, -18, -8, -30, 14, -24, 34, -6, 40, 8); poly(c, '#a5836a', -40, 8, -28, -18, -8, -30, -4, -10, -14, 8); for (const [x, y, r] of [[-24, -7, 5], [22, -7, 5], [8, -18, 4], [30, 3, 4]]) { dot(c, '#d19a00', x, y + 1.5, r, r * .85); dot(c, '#ffd23f', x, y, r, r * .8); } line(c, '#6d4b2e', 4, -13, 8, -1, -42); line(c, '#6d4b2e', 4, 15, 8, 3, -42); line(c, '#6d4b2e', 3.5, -8, -12, 10, -12); box(c, -9, -50, 20, 9, k.c); c.fillStyle = '#33290f'; rr(c, -8, -6, 18, 16, 6); },
  lab: (c, k) => { box(c, -38, -14, 76, 23, '#f1f4fa', 4, 5); c.fillStyle = '#3cb9d6'; c.beginPath(); c.ellipse(-8, -13, 23, 26, 0, Math.PI, 0); c.fill(); c.fillStyle = '#93ecff'; c.beginPath(); c.ellipse(-8, -13, 20, 23, 0, Math.PI, 0); c.fill(); line(c, '#e9fdff', 3, -21, -20, -16, -29); dot(c, '#ff5fb0', -8, -20, 5); box(c, -40, -16, 80, 7, k.c, 2, 3); box(c, 20, -36, 12, 24, '#dfe5f0'); line(c, '#6b7590', 2.5, 26, -36, 26, -48); dot(c, '#ff5fb0', 26, -50, 4); win(c, -30, -4, 9, 1); },
  radar: (c, k) => { box(c, -20, -6, 40, 15, '#dfe5f0', 3, 4); poly(c, k.d, -10, -4, 10, -4, 5, -30, -5, -30); poly(c, k.c, -10, -6, 6, -6, 2, -30, -5, -30); c.save(); c.translate(0, -36); c.rotate(-.5); dot(c, '#8f9ab5', 2, 0, 9, 26); dot(c, '#f4f7fd', 5, 0, 7, 23); line(c, '#6b7590', 2.5, 5, 0, 20, 0); dot(c, '#ff5a4e', 21, 0, 3.4); c.restore(); },
  bunker: (c, k) => { c.fillStyle = '#757f94'; c.beginPath(); c.ellipse(0, 8, 37, 32, 0, Math.PI, 0); c.fill(); c.fillStyle = '#9da7ba'; c.beginPath(); c.ellipse(-1, 6, 35, 30, 0, Math.PI, 0); c.fill(); c.fillStyle = '#2b3247'; rr(c, -20, -10, 40, 8, 3); box(c, -9, -29, 18, 8, k.c); line(c, '#c4ccdb', 3, -25, -7, -19, -15); }
};
/* the sign of an army: a second way to tell who is who */
FA.sign = (c, k, x, y, r, col) => {
  c.fillStyle = col; c.beginPath();
  if (k === 'circle') c.arc(x, y, r * .85, 0, 7); else if (k === 'square') c.rect(x - r * .75, y - r * .75, r * 1.5, r * 1.5); else if (k === 'tri') { c.moveTo(x, y - r); c.lineTo(x + r, y + r * .8); c.lineTo(x - r, y + r * .8); }
  else if (k === 'diamond') { c.moveTo(x, y - r * 1.1); c.lineTo(x + r, y); c.lineTo(x, y + r * 1.1); c.lineTo(x - r, y); } else if (k === 'cross') { const a = r * .36; c.rect(x - a, y - r, a * 2, r * 2); c.rect(x - r, y - a, r * 2, a * 2); }
  else for (let i = 0; i < 10; i++) { const q = i % 2 ? r * .48 : r * 1.1, a = i * Math.PI / 5 - Math.PI / 2; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill();
};
/* a waving flag, drawn new for every picture */
FA.flag = (c, x, y, k, t, h = 26, small) => { if (small) { c.fillStyle = '#4a5371'; c.fillRect(x - 1.5, y - h, 3, h); c.fillStyle = k.c; c.fillRect(x + 1, y - h, 20, 13); return; } line(c, '#4a5371', 2.6, x, y, x, y - h); c.fillStyle = k.c; c.beginPath(); c.moveTo(x + 1, y - h); for (let i = 1; i <= 4; i++) c.lineTo(x + 1 + i * 4.6, y - h + Math.sin(t * 5 + i * 1.1) * 1.5 * i / 3); for (let i = 4; i >= 0; i--) c.lineTo(x + 1 + i * 4.6, y - h + 12 + Math.sin(t * 5 + i * 1.1) * 1.5 * i / 3); c.fill(); };

/* ---------- the whole ground: called only when the picture moved or something changed ----------
   v = { S, ox, oy, W, H, dpr }, vis = what the army sees (or null) */
FA.ground = (c, s, v, vis) => {
  const { S, ox, oy, W, H, dpr } = v, w = s.w, g = s.g, t = FA.THEME[s.th] || FA.THEME.grass, T = FL.T, k = S / 50, sea = i => i < 0 ? false : !!T[s.t[i]].sea, own = i => { const r = g.reg[i]; return r < 0 ? -1 : s.b[r].o; }, wet = i => i >= 0 && 'r=~o'.includes(s.t[i]), way = i => i >= 0 && ('-='.includes(s.t[i]) || g.bi[i] >= 0);
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); const L = [];
  for (let y = 0; y < s.h; y++) for (const odd of [0, 1]) for (let x = odd; x < w; x += 2) { const i = y * w + x, [px, py] = FA.pos(w, i, S); if (px + ox < -S * 1.2 || px + ox > W + S * 1.2 || py + oy < -S * 1.6 || py + oy > H + S * 1.8) continue; L.push([i, px + ox, py + oy]); }
  const at = (x, y) => c.setTransform(dpr * k, 0, 0, dpr * k, x * dpr, y * dpr);
  // tops and sides: all fields of one color in one go, that is much faster than one by one
  const tops = new Map(), sides = new Map(), add = (m, col, ...p) => { let a = m.get(col); if (!a) m.set(col, a = []); a.push(p); }, dark = d => d === 5 ? 0 : -.14, fine = S > 21, light = [], shade = [], foam = [];
  for (const [i, x, y] of L) {
    const isSea = sea(i), low = isSea ? 5 * k : 0, ow = isSea ? -1 : own(i), nb = d => g.nb[i * 6 + d], m3 = ((g.q[i] - g.r[i]) % 3 + 3) % 3; let col;
    if (isSea) { let near = 0; for (let d = 0; d < 6; d++) if (nb(d) >= 0 && !sea(nb(d))) near = 1; col = near ? t.shore : t.sea[m3 === 0 ? 1 : 0]; } else { col = t.land[m3]; if (s.t[i] === 's') col = FA.mix(col, t.mud, .6); if (ow >= 0) col = FA.mix(col, FA.TEAM[ow].c, .3); }
    for (const [d, a, b] of [[4, 2, 3], [5, 1, 2], [0, 0, 1]]) { const n = nb(d); if (n >= 0 && (isSea || !sea(n))) continue; const p = CO[a], q = CO[b], dep = (n < 0 ? 16 : 13) * k, ax = x + p[0] * k, ay = y + p[1] * k + low, bx = x + q[0] * k, by = y + q[1] * k + low; add(sides, FA.shade(isSea ? t.deep : t.side, dark(d)), ax, ay - 1, bx, by - 1, bx, by + dep, ax, ay + dep); if (!isSea) add(sides, t.rim + ' ', ax, ay - 1, bx, by - 1, bx, by + 4 * k, ax, ay + 4 * k); }
    add(tops, col, ...CO.flatMap(p => [x + p[0] * k * 1.012, y + p[1] * k * 1.012 + low])); if (isSea) { if (fine && rnd(i, 1) < .5) foam.push([x + (-18 + rnd(i, 1) * 40) * k, y + (-3 + rnd(i, 2) * 18) * k]); } else if (fine) { light.push([x, y]); shade.push([x, y]); }
  }
  const fill = m => { for (const [col, P] of m) { c.fillStyle = col.trim(); c.beginPath(); for (const p of P) { c.moveTo(p[0], p[1]); for (let a = 2; a < p.length; a += 2) c.lineTo(p[a], p[a + 1]); c.closePath(); } c.fill(); } }; fill(sides); fill(tops);
  c.lineJoin = c.lineCap = 'round'; const strokes = (col, w, P, f) => { c.strokeStyle = col; c.lineWidth = w * k; c.beginPath(); for (const [x, y] of P) f(x, y); c.stroke(); };
  strokes('rgba(255,255,255,.38)', 2, light, (x, y) => { c.moveTo(x - 46 * k, y - k); c.lineTo(x - 23.5 * k, y + (2.5 - hh) * k); c.lineTo(x + 23.5 * k, y + (2.5 - hh) * k); c.lineTo(x + 46 * k, y - k); }); strokes('rgba(40,50,60,.1)', 2, shade, (x, y) => { c.moveTo(x - 49 * k, y); c.lineTo(x - 25 * k, y + hh * k); c.lineTo(x + 25 * k, y + hh * k); c.lineTo(x + 49 * k, y); });
  strokes('rgba(255,255,255,.35)', 2.4, foam, (x, y) => { c.moveTo(x - 9 * k, y); c.quadraticCurveTo(x - 4.5 * k, y - 5 * k, x, y); c.quadraticCurveTo(x + 4.5 * k, y + 5 * k, x + 9 * k, y); });
  for (const [i, x, y] of L) { // rivers, roads, bridges
    const f = s.t[i], nb = d => g.nb[i * 6 + d]; at(x, y); if (f === 'r' || f === '=') { const D = [0, 1, 2, 3, 4, 5].filter(d => wet(nb(d))); for (const [col, lw] of [[FA.shade(t.side, -.05), 30], [t.sea[0], 23], [t.shore, 8]]) { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'butt'; c.lineJoin = 'round'; for (const d of D) { const m = mid(d); c.beginPath(); c.moveTo(0, 0); c.lineTo(m[0] * 1.03, m[1] * 1.03); c.stroke(); } dot(c, col, 0, 0, lw / 2, lw / 2); } }
    if (f === '-' || g.bi[i] >= 0 && s.b[g.bi[i]].k !== 'bunker') { for (const [col, lw] of [[FA.shade(t.road, -.2), 15], [t.road, 11]]) for (let d = 0; d < 6; d++) if (way(nb(d))) { const m = mid(d); line(c, col, lw, 0, 0, m[0], m[1]); } }
    if (f === '=') { let D = [0, 1, 2, 3, 4, 5].filter(d => way(nb(d)) && !wet(nb(d))); if (!D.length) D = [0, 1, 2, 3, 4, 5].filter(d => nb(d) >= 0 && !wet(nb(d))).slice(0, 2); for (const d of D) { const m = mid(d); line(c, '#7c5730', 25, 0, 3, m[0] * .96, m[1] * .96 + 3); } for (const d of D) { const m = mid(d); line(c, '#c79a62', 21, 0, 0, m[0] * .96, m[1] * .96); } for (const d of D) { const m = mid(d), n = Math.hypot(...m); for (let a = 0; a < 4; a++) { const u = (a + .5) / 4, px = m[0] * u, py = m[1] * u; line(c, 'rgba(110,72,34,.55)', 2, px - m[1] / n * 9, py + m[0] / n * 9, px + m[1] / n * 9, py - m[0] / n * 9); } } }
  }
  c.lineCap = 'round';
  for (const [i, x, y] of L) { const o = sea(i) ? -1 : own(i); if (o < 0) continue; at(x, y); for (let d = 0; d < 6; d++) { const j = g.nb[i * 6 + d]; if (j >= 0 && !sea(j) && own(j) === o) continue; const [a, b] = EDGE[d]; line(c, FA.TEAM[o].c, 5, CO[a][0] * .945, CO[a][1] * .945, CO[b][0] * .945, CO[b][1] * .945); } }
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  for (const [i, x, y] of L) { // trees, mountains, buildings
    const f = s.t[i], b = g.bi[i] >= 0 ? s.b[g.bi[i]] : null, vn = Math.floor(rnd(i, 3) * 3);
    if (s.f[i]) FA.stamp(c, 'trench', x, y, S, dpr, q => { for (let a = -2; a < 3; a++) box(q, a * 15 - 8, 9 - Math.abs(a) * 4, 16, 11, '#cdb07a', 5, 4); for (let a = -1.5; a < 2; a++) box(q, a * 15 - 8, 3 - Math.abs(a) * 4, 16, 10, '#dcc18d', 5, 4); });
    if (b) FA.stamp(c, 'b' + b.k + b.o + s.th, x, y - S * .1, S, dpr, q => { dot(q, 'rgba(30,40,60,.16)', 0, 10, 42, 12); FA.BUILD[b.k](q, FA.team(b.o)); });
    else if (DECO[f] && (f !== '.' || rnd(i, 5) < .3)) FA.stamp(c, 'd' + f + vn + s.th, x, y + (f === 'o' ? S * .1 : 0), S, dpr, q => DECO[f](q, s.th, t, vn));
    if (vis && !vis[i]) { at(x, y); c.fillStyle = 'rgba(24,30,66,.4)'; FA.hex(c, 1.012, sea(i) ? 5 : 0); c.fill(); c.setTransform(dpr, 0, 0, dpr, 0, 0); }
  }
};
})();
