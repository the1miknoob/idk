// The campaign's pictures: the faces of everybody who talks, and the five maps (drawn block by block on a canvas).
(function () {
  'use strict';
  // ---------- faces (48×48) ----------
  const r = (x, y, w, h, f, q) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q === undefined ? 2 : q}" fill="${f}"/>`, W = '#fbf6e9', INK = '#232838';
  const eyes = (y, a = 17, b = 27, s = 4) => r(a, y, s, s + 1, INK, 1.5) + r(b, y, s, s + 1, INK, 1.5);
  // ✏️ EDIT: who's who (name, color behind the face, the face itself)
  const WHO = {
    king: ['King Crumb', '#3b6fe0', r(12, 17, 24, 24, W, 5) + r(12, 36, 24, 5, '#d9cfb6', 3) + r(11, 9, 26, 10, '#ffc933', 2) + r(11, 5, 6, 8, '#ffc933', 1.5) + r(21, 3, 6, 9, '#ffc933', 1.5) + r(31, 5, 6, 8, '#ffc933', 1.5) + r(22, 12, 4, 4, '#e5484d', 1) + eyes(23) + r(15, 31, 8, 4, '#8a5a34', 2) + r(25, 31, 8, 4, '#8a5a34', 2)],
    pip: ['Pip', '#2f9e5f', r(13, 13, 22, 21, '#fff0cf', 9) + r(10, 35, 28, 7, '#fff0cf', 3) + r(10, 39, 28, 3, '#dcc99b', 1.5) + r(12, 8, 24, 9, '#2f6fe0', 5) + r(30, 14, 11, 3.5, '#1f4fae', 1.5) + eyes(20, 18, 27, 4) + r(19, 28, 10, 3.5, '#c4453f', 1.7) + r(14, 26, 3.5, 2.5, '#ffb09a', 1) + r(31, 26, 3.5, 2.5, '#ffb09a', 1)],
    queen: ['Queen Zuri', '#c43c82', r(13, 17, 22, 23, W, 6) + r(13, 35, 22, 5, '#d9cfb6', 3) + r(12, 10, 24, 8, '#ffc933', 2) + [12, 18, 24, 30].map(x => r(x, 6, 4, 7, '#ffc933', 2)).join('') + r(22, 3, 4, 4, '#7ee0ff', 2) + eyes(24) + r(15, 20.5, 7, 2, INK, 1) + r(26, 20.5, 7, 2, INK, 1) + r(21, 32, 8, 2.5, '#d13b5c', 1)],
    clop: ['Sir Clop', '#d9791a', r(14, 8, 5, 9, W, 2) + r(29, 8, 5, 9, W, 2) + r(14, 13, 20, 20, W, 5) + r(17, 27, 14, 14, '#e9dfc7', 5) + r(21, 6, 6, 14, '#7a4b28', 2) + eyes(20, 16, 28) + r(20, 33, 2.5, 3, INK, 1) + r(26, 33, 2.5, 3, INK, 1)],
    clank: ['General Clank', '#4c5568', r(36, 18, 8, 3, '#ffc933', 1) + r(41, 13, 4, 13, '#ffc933', 2) + r(12, 16, 24, 24, '#b9c3d1', 3) + r(12, 35, 24, 5, '#8d98a9', 2) + r(10, 9, 28, 9, '#c5383d', 3) + r(10, 15, 28, 4, '#8f2429', 1.5) + r(22, 3, 4, 7, '#ffc933', 1.5) + r(16, 22, 6, 6, INK, 1.5) + r(26, 22, 6, 6, INK, 1.5) + r(18, 24, 3, 3, '#ffd84d', 1) + r(28, 24, 3, 3, '#ffd84d', 1) + r(17, 31, 14, 3, INK, 1) + [20, 23.5, 27].map(x => r(x, 31, 1, 3, '#b9c3d1', 0)).join('')],
    fizz: ['Doctor Fizz', '#6d45c4', r(9, 9, 7, 12, '#7be04a', 2) + r(32, 9, 7, 12, '#7be04a', 2) + r(15, 5, 7, 12, '#7be04a', 2) + r(26, 5, 7, 12, '#7be04a', 2) + r(13, 14, 22, 26, '#ffd9b0', 6) + r(11, 20, 26, 9, INK, 4) + r(14, 21.5, 8, 6, '#a6f3ff', 3) + r(26, 21.5, 8, 6, '#a6f3ff', 3) + r(17, 32, 14, 5, '#fff', 2) + r(17, 34, 14, 1, INK, 0)],
    bub: ['Captain Bubbles', '#17799c', r(13, 16, 22, 22, '#f3b98a', 5) + r(11, 28, 26, 13, '#d9502e', 6) + r(20, 30, 8, 3, '#7a2413', 1.5) + r(9, 8, 30, 8, '#fff', 3) + r(9, 14, 30, 4, '#1d2f55', 1.5) + r(22, 9, 4, 4, '#ffc933', 1.5) + eyes(21)],
  };
  const face = k => { const w = WHO[k] || WHO.pip; return `<svg viewBox="0 0 48 48" class="face" role="img" aria-label="${w[0]}"><rect width="48" height="48" rx="11" fill="${w[1]}"/><rect y="42" width="48" height="6" rx="3" fill="#0003"/>${w[2]}</svg>`; };

  // ---------- the maps: 20 × 12 blocks, the numbers are the missions ----------
  // . ground  , flowers  w water  t tree  p snowy pine  m rock  M mountain  h house  c castle  f factory  b tower  g gear
  // l palm  s sand  o slime  u mushroom  d boat  = bridge  x broken tank
  const LANDS = [
    { ground: ['#97d873', '#8bcf66'], deep: '#5f9c43', rows: ['ttt....,....tt....mM', 'tt..,......t....,..m', '.......3.......5...m', '.h..,....t.......,..', '.......,....t....6..', '...2......4....,..x.', 'c.....www....,......', '..,..wwwww.....t....', '.1..wwwwww==ww......', '..h..wwww....wwww.tt', 't......,...,...wwwtt', 'ttt..h.....t....,ttt'] },
    { ground: ['#e3ecf7', '#d5e1f0'], deep: '#9db2cc', rows: ['MMmp..pMMm..mMMMmmMM', 'Mm...p.mMm...mMMm.mM', 'm..3......p....5...m', '..p....mm....p...p..', '.......mMm........6m', 'p..2...mMMm..4..p..m', '.......mMm....p....m', '..p..p..m..........p', '.1....,....ppp..wwww', '...p......pp...wwwww', 'p....,..p......wwwww', 'pp.p...pp..p..wwwwww'] },
    { ground: ['#f7e2ab', '#efd796'], deep: '#c9a75c', rows: ['wwwwwwwwwwwwwwwwwwww', 'wwwl.wwwwwwwl.lwwwdw', 'ww.2..wwwwwl.3..wwww', 'ww.l.wwwdwwwl..wwwww', 'wwwwwwwwwwwwwwwww6ww', 'ss.wwwwwwwwwwwwwwwww', '..1swwwwwsl..wwwwwww', 'h...swwwws.4..lwwwdw', '..l..swwwwlswwwwssww', '....,.swwwwwwws.5.sw', 'tt.....sswwwsss..h..', 'ttt..,....ss..,..l..'] },
    { ground: ['#c6b3e6', '#baa5de'], deep: '#8a72b8', rows: ['ffbf...u..,..u...ttt', 'fff..3...o....5..u.t', 'f........oo.........', '..u...,..ooo...u....', '.....u....oo......6.', '.2..........o.......', '......u...4...u...ff', 'u..,....,......,..ff', '.....oo.....u.....bf', '.1.oooo...u......fff', '...ooo..u....,..u...', 'tt..o.......u....,..'] },
    { ground: ['#b8c2d2', '#abb6c8'], deep: '#76839a', rows: ['bbgb.bb..bbb..bb.bbb', 'bb...b...b.....b..bb', 'b..3....g....5....gb', '...................b', '.g...b.b..b.b...b...', '..................6.', '.2..b...4.b..b.g..cc', '...................c', '..g..b.b..b.b...b...', '.1.................g', 'b...g..bb..g..b...bb', 'bb.bbb.bbb..bb.bb.bb'] },
  ];
  const COLS = 20, ROWS = 12;
  // where the missions of a chapter are, in parts of the map's width and height
  const spots = ch => { const out = []; LANDS[ch].rows.forEach((line, y) => [...line].forEach((c, x) => { if (c >= '1' && c <= '9') out[+c - 1] = [(x + .5) / COLS, (y + .5) / ROWS]; })); return out; };
  // done: how many missions of this chapter are won (their part of the road is gold)
  function map(canvas, ch, done) {
    const L = LANDS[ch], w = Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio || 1)) || 640, T = w / COLS, g = canvas.getContext('2d');
    canvas.width = w; canvas.height = Math.round(T * ROWS);
    const box = (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(x * T, y * T, a * T, b * T); };   // (in blocks)
    const cube = (x, y, h, top, side, a = 1) => { const d = (1 - a) / 2; box(x + d, y + 1 - h - .12, a, h + .02, side); box(x + d, y + .88 - h - a * .62, a, a * .64, top); };   // a block, h high
    const kind = (x, y) => (L.rows[y] || '')[x] || '', wet = (x, y) => 'wd='.includes(kind(x, y) || '.'), hash = (x, y) => (x * 7 + y * 13 + ch * 5) % 10;
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {   // the ground
      const c = kind(x, y);
      if (wet(x, y)) { box(x, y, 1.02, 1.02, (x + y) % 2 ? '#58b7ea' : '#4fafe4'); if (y && !wet(x, y - 1)) box(x, y, 1.02, .28, L.deep); if (hash(x, y) < 3) { box(x + .2, y + .55, .42, .09, '#a9dcf7'); } continue; }
      box(x, y, 1.02, 1.02, c === 's' ? '#ffeebd' : c === 'o' ? '#8be04a' : L.ground[(x + y) % 2]);
      if (c === 'o') { if (kind(x, y - 1) !== 'o') box(x, y, 1.02, .2, '#5fae2b'); box(x + .25 + (x % 3) * .15, y + .4, .22, .22, '#c9f59a'); }
      if (c === ',') for (const [a, b, k] of [[.2, .3, 0], [.6, .55, 1], [.35, .72, 2]]) box(x + a, y + b, .15, .15, (ch === 1 ? ['#fff', '#b7cbe4', '#fff'] : ch === 3 ? ['#ff8ad0', '#ffd84d', '#8be04a'] : ['#fff', '#ffd84d', '#ff8f8f'])[k]);
    }
    // the road: little blocks from mission to mission
    const S = spots(ch);
    for (let k = 0; k + 1 < S.length; k++) {
      const [ax, ay] = S[k], [bx, by] = S[k + 1], X = COLS, Y = ROWS, n = Math.round(Math.hypot((bx - ax) * X, (by - ay) * Y) * 1.7), bend = (k % 2 ? 1 : -1) * .9;
      for (let i = 1; i < n; i++) { const t = i / n, c = Math.sin(t * Math.PI) * bend, px = (ax + (bx - ax) * t) * X + c * .5, py = (ay + (by - ay) * t) * Y + c; box(px - .15, py - .11, .32, .32, k < done ? '#b87b00' : '#0003'); box(px - .15, py - .16, .32, .29, k < done ? '#ffcf3d' : '#ffffffd9'); }
    }
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {   // everything that stands on it, from the back to the front
      const c = kind(x, y);
      if (c === 't') { box(x + .4, y + .55, .2, .4, '#7a4b28'); cube(x, y - .3, .35, '#4fae4a', '#37873a', .84); }
      if (c === 'p') { box(x + .42, y + .6, .16, .35, '#6b4527'); cube(x, y - .22, .3, '#3f8f6a', '#2d6f52', .84); cube(x, y - .62, .22, '#fff', '#cfe0f0', .52); }
      if (c === 'l') { box(x + .42, y + .05, .16, .9, '#b5834a'); box(x + .02, y - .22, .96, .24, '#3fae55'); box(x + .3, y - .4, .4, .5, '#57c76b'); box(x + .02, y, .2, .2, '#2f8d43'); box(x + .78, y, .2, .2, '#2f8d43'); }
      if (c === 'm') cube(x, y, .45, ch === 1 ? '#a9b9cf' : '#b9bcc6', ch === 1 ? '#7f91ab' : '#8f939f');
      if (c === 'M') { cube(x, y, .8, '#9fb0c8', '#7486a2'); cube(x, y - .8, .4, '#fff', '#d2dfee', .7); }
      if (c === 'h') { cube(x, y, .5, '#e5575b', '#fff3dc', .92); box(x + .04, y - .2, .92, .14, '#b83a3e'); box(x + .4, y + .5, .22, .38, '#8a5a34'); }
      if (c === 'c') { const k = ch ? ['#8d98a9', '#5f6b7e', '#ffd84d'] : ['#fffaf0', '#d8cfba', '#3b6fe0']; cube(x, y, .9, k[0], k[1]); for (const a of [0, .38, .76]) box(x + a, y - .72, .24, .26, k[0]); box(x + .38, y + .5, .26, .38, INK); box(x + .47, y - 1.25, .07, .6, INK); box(x + .54, y - 1.25, .34, .22, k[2]); }
      if (c === 'f') { cube(x, y, .7, '#8e79bd', '#65508f'); if ((x + y) % 2) { box(x + .6, y - 1, .24, .75, '#4a3a6e'); box(x + .5, y - 1.35, .3, .26, '#e6dbffcc'); box(x + .28, y - 1.62, .36, .26, '#e6dbff99'); } else box(x + .2, y + .4, .5, .24, '#ffe27a'); }
      if (c === 'b') { const h = .9 + hash(x, y) * .07; cube(x, y, h, ch === 4 ? '#6f7d95' : '#8e79bd', ch === 4 ? '#4b576d' : '#574480', .94); for (let a = 0; a < 2; a++) for (let b = 0; b < 3; b++) if ((a + b + x) % 3) box(x + .2 + a * .36, y + .2 - h + .85 + b * .28 - .15, .2, .15, '#ffe27a'); }
      if (c === 'g') { const m = [(x + .5) * T, (y + .45) * T], R = T * .42; g.fillStyle = '#d99a1c'; for (let a = 0; a < 8; a++) { g.save(); g.translate(...m); g.rotate(a * Math.PI / 4); g.fillRect(-R * .22, -R * 1.18, R * .44, R * .5); g.restore(); } g.beginPath(); g.arc(m[0], m[1], R * .86, 0, 7); g.fill(); g.fillStyle = L.ground[0]; g.beginPath(); g.arc(m[0], m[1], R * .34, 0, 7); g.fill(); }
      if (c === 'u') { box(x + .36, y + .4, .28, .5, '#fff3e0'); cube(x, y - .42, .22, '#ff6fa8', '#cf3f7c', .86); box(x + .28, y - .12, .16, .14, '#fff'); box(x + .58, y - .2, .14, .12, '#fff'); }
      if (c === 'd') { box(x + .05, y + .42, .9, .34, '#7d4a26'); box(x + .15, y + .74, .7, .1, '#a9dcf7'); box(x + .45, y - .3, .08, .75, INK); box(x + .53, y - .25, .38, .4, '#fff'); }
      if (c === '=') { box(x, y + .12, 1.02, .76, '#c68f54'); for (let a = 0; a < 3; a++) box(x + a * .34, y + .12, .05, .76, '#8f5f30'); box(x, y + .86, 1.02, .1, '#7a4b28'); }
      if (c === 'x') { box(x + .05, y + .5, .9, .34, '#4f5a45'); box(x + .25, y + .25, .45, .3, '#66735a'); box(x + .1, y + .82, .8, .1, '#0004'); box(x + .6, y + .1, .1, .22, INK); }
    }
  }
  window.CVT_ART = { WHO, face, map, spots, LANDS };
})();
