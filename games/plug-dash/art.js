'use strict';
// Plug Dash, everything you see. All of it is drawn here, there are no picture files.
// ✏️ EDIT: the colors of every world
const THEMES = {
  garden: { name: 'Garden', tab: '#2c7a45', sky: '#a5dff5', sky2: '#c9eefa', far: '#8fd2c4', mid: '#6cbf98', near: '#48a277', top: '#68d25b', lip: '#3f9d3f', soil: '#9b6b47', soil2: '#8a5b39', edge: '#69432a', sign: '#fff6dd', ink: '#4a3018' },
  workshop: { name: 'Workshop', tab: '#a8501a', sky: '#f4d9ac', sky2: '#ecc88f', far: '#dfb273', mid: '#c89352', near: '#a87339', top: '#f0b35e', lip: '#b56b2a', soil: '#b0693a', soil2: '#a86336', edge: '#74421c', sign: '#fff6dd', ink: '#4a3018' },
  freezer: { name: 'Freezer', tab: '#2867ad', sky: '#d3ecfb', sky2: '#e9f7ff', far: '#b4d9f2', mid: '#94c3e8', near: '#74a9da', top: '#ffffff', lip: '#b7dcf5', soil: '#5d8fd0', soil2: '#4d7fc2', edge: '#35609d', sign: '#ffffff', ink: '#1f3f6b' },
  disco: { name: 'Disco', tab: '#8a2ba6', sky: '#241a48', sky2: '#30225f', far: '#3a2a72', mid: '#48348a', near: '#5a3fa3', top: '#ff63b8', lip: '#b32f85', soil: '#594399', soil2: '#4a3687', edge: '#2d2059', sign: '#fff0fb', ink: '#3c1c5a' },
  cellar: { name: 'Cellar', tab: '#3d566e', sky: '#1d2937', sky2: '#243344', far: '#2b3d50', mid: '#34495e', near: '#3f576f', top: '#8fb0c6', lip: '#5d7c93', soil: '#4b6378', soil2: '#40566a', edge: '#2a3b4b', sign: '#eef6fb', ink: '#22303d' }
};
// body, shade, face, eyes, cord
const SKINS = [['#fff4e0', '#e0cba6', '#2b3150', '#7df3ff', '#ff7a2f'], ['#a4f2d3', '#62c7a0', '#17403a', '#fff3a0', '#ff6f91'], ['#ffd23f', '#d9a514', '#33291a', '#ffffff', '#33291a'], ['#ff96bd', '#d9608f', '#4a1538', '#ffe1f0', '#7b5cff'], ['#44557c', '#2d3a59', '#f6f8ff', '#1b2236', '#ffb02e'],
  ['#ff9234', '#d06a14', '#3a1d0a', '#ffe14d', '#4fae41'], ['#3a3f55', '#252938', '#11131c', '#ff7683', '#ff3d54'], ['#9479ff', '#6a4bdb', '#241452', '#ffe98a', '#ffd23f'], ['#b9f04e', '#86ba25', '#14240a', '#d6ff80', '#47d7ff'], ['#ffdb66', '#d6a11f', '#5a3a00', '#fffbe0', '#ffffff']];

const Art = (() => {
  if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };
  const R = Rules, PI = Math.PI, INK = '#20263f', STEEL = '#e9eef6', RED = '#ee4a63';
  let L = null, K = THEMES.garden, Tp = 40, strips = new Map(), layers = null, layKey = '', time = 0, dyn = [], parts = [], tail = [], trail = [], squash = 0, blink = 2, springs = new Map(), dark = null, light = null;
  const box = (c, x, y, w, h, r, f) => { if (f) c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const disc = (c, x, y, r, f) => { if (f) c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, PI * 2); c.fill(); };
  const line = (c, w, f, ...p) => { c.lineWidth = w; c.strokeStyle = f; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
  const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const SAME = '#={}tcf<>ij';

  // --- things that never move: painted once into strips of eight columns
  function ground(c, x, y, at, ch) {
    const s = (a, b) => SAME.includes(at(a, b)), u = !s(x, y - 1), d = !s(x, y + 1), l = !s(x - 1, y), r = !s(x + 1, y), q = (a, b) => a && b ? .22 : 0, h = hash(x, y), ice = ch === '=';
    c.fillStyle = ice ? '#8fd0f5' : (x + y) % 2 && K !== THEMES.garden ? K.soil2 : K.soil; c.beginPath(); c.roundRect(x, y, 1, 1, [q(u, l), q(u, r), q(d, r), q(d, l)]); c.fill();
    if (ice) { c.globalAlpha = .55; line(c, .09, '#fff', x + .2, y + .75, x + .55, y + .4); line(c, .06, '#fff', x + .5, y + .8, x + .8, y + .5); c.globalAlpha = 1; }
    else if (K === THEMES.garden) { if (h < .3) box(c, x + .2 + h, y + .45, .3, .2, .1, K.soil2); else if (h < .42) disc(c, x + .6, y + .6, .08, '#b98a62'); }
    else if (K === THEMES.workshop) { c.fillStyle = K.edge; c.globalAlpha = .35; c.fillRect(x, y + .47, 1, .06); c.fillRect(x + (y % 2 ? .3 : .7), y + .5, .05, .5); c.globalAlpha = 1; if (h < .3) disc(c, x + .2, y + .25, .05, K.edge); }
    else if (K === THEMES.freezer) { if (h < .35) { c.globalAlpha = .3; line(c, .08, '#fff', x + .25, y + .7, x + .6, y + .35); c.globalAlpha = 1; } }
    else if (K === THEMES.disco) { box(c, x + .2, y + .2, .6, .6, .12, K.edge); if (h < .22) box(c, x + .32, y + .32, .36, .36, .08, h < .08 ? '#36e0ff' : h < .15 ? '#ff63b8' : '#ffd23f'); }
    else { c.fillStyle = K.edge; c.globalAlpha = .5; c.fillRect(x, y + .47, 1, .06); c.fillRect(x + .47, y, .06, .5); c.fillRect(x + .97, y + .5, .06, .5); c.globalAlpha = 1; }
    if (d) { c.fillStyle = ice ? '#5da9dc' : K.edge; c.beginPath(); c.roundRect(x, y + .84, 1, .16, [0, 0, q(d, r), q(d, l)]); c.fill(); }
    if (u) {
      c.fillStyle = ice ? '#d9f3ff' : K.top; c.beginPath(); c.roundRect(x, y, 1, ice ? .16 : .24, [q(u, l), q(u, r), 0, 0]); c.fill();
      if (!ice && (K === THEMES.garden || K === THEMES.freezer)) { for (let i = 0; i < 3; i++) disc(c, x + .17 + i * .33, y + .24, .165 - (i + x) % 2 * .04); if (K === THEMES.garden && h > .45) { line(c, .07, K.lip, x + h * .8, y, x + h * .8 - .08, y - .16); line(c, .07, K.top, x + h * .8 + .1, y + .02, x + h * .8 + .17, y - .13); } }
      else if (!ice) { c.fillStyle = K.lip; c.fillRect(x, y + .2, 1, .07); }
    }
  }
  function pins(c, x, y, dir) {
    c.save(); c.translate(x + .5, y + .5); c.rotate([0, PI, PI / 2, -PI / 2][dir]);
    for (let i = -1; i < 2; i++) { c.beginPath(); c.moveTo(i * .32 - .15, .4); c.lineTo(i * .32, -.16); c.lineTo(i * .32 + .15, .4); c.fillStyle = STEEL; c.fill(); c.beginPath(); c.moveTo(i * .32, -.16); c.lineTo(i * .32 + .15, .4); c.lineTo(i * .32 + .03, .4); c.fillStyle = '#a3afc4'; c.fill(); }
    box(c, -.5, .34, 1, .16, .05, RED); c.restore();
  }
  function still(c, ch, x, y, at, dir) {
    switch (ch) {
      case '#': case '=': return ground(c, x, y, at, ch);
      case '-': { const l = at(x - 1, y) !== '-', r = at(x + 1, y) !== '-'; c.fillStyle = K.lip; c.beginPath(); c.roundRect(x, y + .06, 1, .26, [0, 0, r ? .13 : 0, l ? .13 : 0]); c.fill(); c.fillStyle = K.top; c.beginPath(); c.roundRect(x, y, 1, .18, [l ? .08 : 0, r ? .08 : 0, 0, 0]); c.fill(); return; }
      case '^': return pins(c, x, y, dir);
      case '{': case '}': box(c, x, y, 1, 1, 0, '#3b4158'); box(c, x, y + .82, 1, .18, 0, '#262b3e'); disc(c, x + .5, y + .55, .2, '#69728f'); disc(c, x + .5, y + .55, .08, '#262b3e'); return;
      case 't': box(c, x + .02, y, .96, 1, .2, '#c9d2e3'); box(c, x + .02, y + .8, .96, .2, [0, 0, .2, .2], '#8b97b0'); box(c, x + .18, y + .04, .64, .13, .06, INK); disc(c, x + .33, y + .5, .07, INK); disc(c, x + .67, y + .5, .07, INK); box(c, x + .4, y + .62, .2, .06, .03, INK); return;
      case 'c': { const s = SAME.includes(at(x - 1, y)) ? 1 : -1; box(c, x, y, 1, 1, .16, '#6d5f8f'); box(c, x, y + .82, 1, .18, [0, 0, .16, .16], '#463b63'); box(c, s > 0 ? x + .55 : x - .08, y + .3, .53, .4, .08, INK); box(c, s > 0 ? x + .95 : x - .08, y + .38, .13, .24, .03, RED); disc(c, x + .5 - s * .22, y + .5, .1, '#ffd23f'); return; }
      case 'f': case '<': case '>': box(c, x, y, 1, 1, .16, '#4f9bb8'); box(c, x, y + .82, 1, .18, [0, 0, .16, .16], '#2f6a82'); box(c, x + .14, y + .14, .72, .62, .3, '#1f4152'); return;
      case 'i': case 'j': box(c, x, y, 1, 1, .16, INK); box(c, x + .25, y + .35, .5, .65, [.1, .1, 0, 0], ch === 'i' ? '#ff63b8' : '#36e0ff'); return;
      case ':': disc(c, x + .5, y + .5, .13, '#0003'); return;
      case 'l': box(c, x + .46, y + .4, .08, .6, 0, '#5d6b80'); box(c, x + .3, y + .9, .4, .1, .04, '#5d6b80'); box(c, x + .26, y + .06, .48, .42, .14, '#ffe28a'); box(c, x + .26, y + .02, .48, .1, .05, '#5d6b80'); return;
      case 'p': box(c, x + .06, y + .86, .88, .14, .05, '#5b4b8f'); return;
      case 'o': c.save(); c.translate(x + .5, y + .5); c.rotate([0, PI, PI / 2, -PI / 2][dir]); box(c, -.42, .36, .84, .14, .05, '#4a3f73'); c.restore();
    }
  }
  function strip(n) {
    let s = strips.get(n); if (s) return s; if (strips.size > 9) strips.delete(strips.keys().next().value);
    s = document.createElement('canvas'); s.width = 8 * Tp; s.height = (L.h + 1) * Tp; const c = s.getContext('2d'); c.scale(Tp, Tp); c.translate(-n * 8, 1);
    const at = (x, y) => y >= L.h ? '#' : x < 0 || x >= L.w ? '#' : String.fromCharCode(L.T[Math.max(0, y) * L.w + x]);
    for (let y = 0; y < L.h; y++) for (let x = n * 8 - 1; x < n * 8 + 9; x++) { if (x < 0 || x >= L.w) continue; const ch = at(x, y); if (ch !== '.') still(c, ch, x, y, at, L.dir[y * L.w + x]); }
    strips.set(n, s); return s;
  }

  // --- far away: two layers per world, 100 units high, that slide slower than the level
  const W0 = 190;
  const PAINT = {
    garden(c, k) {
      disc(c, 40, 20, 9, '#fff3b0'); for (const [x, y, w] of [[70, 14, 26], [128, 24, 32], [4, 12, 18]]) { box(c, x, y, w, 7, 3.5, '#ffffffcc'); box(c, x + w * .25, y - 4, w * .45, 9, 4.5); }
      for (let i = 0; i < 19; i++) box(c, i * 10, 58 - 9 * Math.abs(Math.sin(i * 1.3)), 10.3, 60, [4, 4, 0, 0], k.far); box(c, 104, 40, 34, 40, 2, '#e8806f'); c.fillStyle = '#b9503f'; c.beginPath(); c.moveTo(100, 41); c.lineTo(121, 26); c.lineTo(142, 41); c.fill(); for (const x of [109, 125]) { box(c, x, 47, 8, 9, 1.5, '#fff0b8'); box(c, x + 3.6, 47, .9, 9, 0, '#b9503f'); }
    },
    garden2(c, k) { for (const [x, r] of [[18, 12], [84, 15], [150, 11]]) { box(c, x - 2, 60, 4, 40, 1, '#8a6545'); box(c, x - r, 60 - r * 1.5, r * 2, r * 1.7, r * .6, k.mid); box(c, x - r * .7, 52 - r * 1.5, r * 1.4, r, r * .5); } for (let i = 0; i < 24; i++) { box(c, i * 8 - .5, 72, 5.6, 30, [2.6, 2.6, 0, 0], '#a9dcc3'); } box(c, 0, 78, W0, 3, 0, '#93cfb3'); box(c, 0, 90, W0, 3, 0); for (let i = 0; i < 16; i++) box(c, i * 12, 88 + (i % 3) * 2, 13, 20, [5, 5, 0, 0], k.near); },
    workshop(c, k) { c.fillStyle = k.sky2; for (let x = 4; x < W0; x += 6) for (let y = 6; y < 60; y += 6) c.fillRect(x, y, 1.2, 1.2); box(c, 24, 10, 40, 30, 2, '#fff'); box(c, 26, 12, 36, 26, 1, '#bfe6f7'); box(c, 43, 12, 2, 26, 0, '#fff'); for (const x of [84, 100, 116]) { box(c, x, 10, 3, 24, 1.5, k.mid); box(c, x - 4, 8, 11, 7, 2, k.near); } c.lineWidth = 3; c.strokeStyle = k.near; c.beginPath(); c.arc(150, 20, 8, .6, 5.6); c.stroke(); box(c, 148.5, 26, 3, 16, 1.5, k.near); box(c, 0, 62, W0, 3, 0, k.mid); },
    workshop2(c, k) { for (let i = 0; i < 9; i++) { const x = i * 21 + 3, h = 10 + (i * 7) % 12; c.globalAlpha = .42; box(c, x, 62 - h, 14, h, 2, ['#d9694a', '#4f9bb8', '#e8b13d', '#6fae5c'][i % 4]); box(c, x + 2, 62 - h * .6, 10, 3, 1, '#fff9'); c.globalAlpha = 1; } box(c, 0, 62, W0, 4, 1, k.near); for (let i = 0; i < 5; i++) { box(c, i * 38 + 6, 66, 5, 40, 0, k.near); } box(c, 0, 86, W0, 20, 0, k.near); for (let i = 0; i < 12; i++) box(c, i * 16 + 2, 82 + i % 2 * 2, 10, 8, 2, k.mid); },
    freezer(c, k) { for (let i = 0; i < 24; i++) { const h = 6 + (i * 5) % 13; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(i * 8, 0); c.lineTo(i * 8 + 8, 0); c.lineTo(i * 8 + 4, h); c.fill(); } for (const y of [36, 66]) { for (let i = 0; i < 8; i++) { const h = 12 + (i * 5 + y) % 9, f = ['#8fd19e', '#f2b56b', '#e88f9a', '#9db7ee'][(i + y) % 4]; c.globalAlpha = .55; box(c, i * 24 + 3, y - h, 18, h, 2, f); box(c, i * 24 + 6, y - h + 3, 12, 4, 1, '#fff'); c.globalAlpha = 1; } box(c, 0, y, W0, 3, 0, k.far); } },
    freezer2(c, k) { for (let i = 0; i < 12; i++) { const h = 14 + (i * 11) % 18; box(c, i * 16, 100 - h, 15, h + 4, 3, i % 3 ? k.mid : k.near); box(c, i * 16 + 2, 102 - h, 4, 4, 1, '#fff9'); } for (let i = 0; i < 14; i++) disc(c, i * 14, 101, 9, '#f4fbff'); },
    disco(c, k) { for (let i = 0; i < 5; i++) { c.globalAlpha = .16; c.fillStyle = ['#ff63b8', '#36e0ff', '#ffd23f', '#8f6bff', '#5dff9e'][i]; c.beginPath(); c.moveTo(95, 14); c.lineTo(i * 48 - 20, 100); c.lineTo(i * 48 + 14, 100); c.fill(); } c.globalAlpha = 1; box(c, 94.4, 0, 1.2, 10, 0, '#8f86b8'); disc(c, 95, 17, 10, '#b9b4e0'); for (let y = -4; y < 4; y++) for (let x = -4; x < 4; x++) if (Math.hypot(x + .5, y + .5) < 3.9) box(c, 95 + x * 2.4 + .2, 17 + y * 2.4 + .2, 2, 2, .4, ['#dcd9ff', '#8d86c9', '#ffb3dd', '#a3f1ff'][Math.floor(hash(x, y) * 4)]); for (let i = 0; i < 30; i++) box(c, hash(i, 1) * W0, hash(i, 2) * 60, 1.2, 1.2, .3, '#ffffff66'); },
    disco2(c, k) { for (let i = 0; i < 6; i++) { const x = i * 32 + 4, h = 26 + (i * 13) % 20; box(c, x, 100 - h, 20, h + 4, 2, '#1a1238'); for (let y = 100 - h + 9; y < 98; y += 16) { disc(c, x + 10, y, 7, '#3b2b73'); disc(c, x + 10, y, 3, '#ff63b8'); } } },
    cellar(c, k) { c.fillStyle = k.sky2; for (let y = 0; y < 100; y += 8) for (let x = y % 16 ? -6 : 0; x < W0; x += 13) c.fillRect(x, y, 12, 7); box(c, 0, 12, W0, 4, 0, k.mid); box(c, 60, 12, 4, 60, 0, k.mid); box(c, 57, 34, 10, 4, 1, k.near); box(c, 130, 8, 24, 14, 2, '#0f1722'); box(c, 132, 10, 20, 10, 1, '#5d83a8'); box(c, 141, 10, 1.5, 10, 0, '#0f1722'); },
    cellar2(c, k) { box(c, 6, 50, 66, 3, 0, k.near); for (let i = 0; i < 6; i++) { box(c, 9 + i * 10, 41, 7, 9, 2, ['#7a5a68', '#5b7a62', '#7d7048'][i % 3]); box(c, 10 + i * 10, 39, 5, 3, 1, k.near); } for (const [x, w, h] of [[84, 24, 24], [104, 18, 15], [146, 28, 30], [8, 20, 18], [32, 26, 13]]) { box(c, x, 100 - h, w, h + 3, 1.5, k.mid); box(c, x, 100 - h, w, 3, 1, k.near); } }
  };
  function backdrop(V) {
    const h = Math.round(V.h * V.dpr), key = K.name + h; if (layers && layKey === key) return; layKey = key; const n = Object.keys(THEMES).find(q => THEMES[q] === K), w = Math.round(h * W0 / 100);
    layers = [n, n + '2'].map((p, i) => { const s = document.createElement('canvas'); s.width = w; s.height = h; const c = s.getContext('2d', { alpha: i > 0 }); if (!i) { c.fillStyle = K.sky; c.fillRect(0, 0, w, h); } c.scale(h / 100, h / 100); PAINT[p](c, K); return s; });
  }

  // --- the robot. x and y: its middle
  function robot(c, o) {
    const S = SKINS[o.look] || SKINS[0], run = o.ground && Math.abs(o.vx) > .8, ph = o.phase || 0, q = o.squash || 0, st = Math.max(-.16, Math.min(.2, Math.abs(o.vy) * .009 - q));
    c.save(); c.translate(o.x, o.y); if (o.g < 0) c.scale(1, -1); c.translate(0, R.H / 2); if (o.dash) c.scale(1.24, .8); else c.scale(1 - st * .7, 1 + st); c.scale(o.face || 1, 1); if (o.slide) c.translate(.05, 0);
    const bob = run ? Math.abs(Math.sin(ph)) * .05 : Math.sin(time * 3) * .012, lean = run ? .09 : 0;
    for (const k of [0, PI]) { const a = run ? Math.sin(ph + k) : 0, up = run ? Math.max(0, Math.cos(ph + k)) * .13 : o.ground ? 0 : .06; box(c, (k ? .05 : -.23) + a * .13, -.2 - up, .18, .2, .06, INK); }
    c.rotate(lean); c.translate(0, -bob);
    if (o.look !== 6 && o.look !== 5) { const w = Math.sin(time * 5) * .03 - Math.max(-.16, Math.min(.16, Math.abs(o.vx) * .012)); line(c, .06, INK, -.06, -.76, -.06 + w, -.96); disc(c, -.06 + w, -1, .095, INK); disc(c, -.06 + w, -1, .062, o.ready ? '#ffd23f' : '#77809c'); if (o.ready && o.glow) { c.globalAlpha = .35; disc(c, -.06 + w, -1, .15, '#ffd23f'); c.globalAlpha = 1; } }
    box(c, -.37, -.82, .74, .68, .2, INK); box(c, -.325, -.775, .65, .59, .16, S[1]); box(c, -.325, -.775, .65, .5, .16, S[0]);
    if (o.look === 2) { box(c, -.325, -.36, .65, .08, 0, S[2]); box(c, -.22, -.775, .1, .5, 0, S[2]); }
    box(c, -.18, -.67, .48, .32, .11, S[2]); const shut = o.blink ? .15 : 1, ex = .02 + (o.look8 || 0), hurt = o.happy; c.fillStyle = S[3];
    if (hurt) { for (const e of [-.05, .15]) { c.lineWidth = .05; c.strokeStyle = S[3]; c.beginPath(); c.arc(e + .02, -.48, .055, PI, 0); c.stroke(); } }
    else for (const e of o.look === 8 ? [-.12, .02, .16] : [-.08, .13]) box(c, e + ex, -.51 - .085 * shut, .085, .17 * shut, .04, S[3]);
    if (o.look === 5) { box(c, -.06, -.95, .12, .16, .04, '#4fae41'); box(c, .02, -.93, .2, .08, .04, '#4fae41'); }
    if (o.look === 6) { box(c, -.36, -.72, .72, .09, .02, S[4]); line(c, .07, S[4], -.35, -.68, -.55, -.6 + Math.sin(time * 9) * .04); }
    if (o.look === 7) { c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(-.2, -.8); c.lineTo(-.24, -1.04); c.lineTo(-.1, -.92); c.lineTo(0, -1.08); c.lineTo(.1, -.92); c.lineTo(.24, -1.04); c.lineTo(.2, -.8); c.fill(); }
    if (o.look === 9) { c.globalAlpha = .7; line(c, .05, '#fff', -.25, -.6, -.12, -.73); c.globalAlpha = 1; }
    c.restore();
  }
  // the cord: a little rope with a plug at its end
  function cord(c, col) {
    c.lineCap = c.lineJoin = 'round'; for (const [w, f] of [[.15, INK], [.08, col]]) { c.lineWidth = w; c.strokeStyle = f; c.beginPath(); c.moveTo(tail[0].x, tail[0].y); for (let i = 1; i < tail.length - 1; i++) c.quadraticCurveTo(tail[i].x, tail[i].y, (tail[i].x + tail[i + 1].x) / 2, (tail[i].y + tail[i + 1].y) / 2); c.stroke(); }
    const a = tail[tail.length - 2], b = tail[tail.length - 1]; plug(c, b.x, b.y, Math.atan2(b.y - a.y, b.x - a.x), col, 1); c.lineCap = 'butt';
  }
  function plug(c, x, y, a, col, z) { c.save(); c.translate(x, y); c.rotate(a); c.scale(z, z); box(c, .06, -.1, .16, .055, .02, STEEL); box(c, .06, .045, .16, .055, .02, STEEL); box(c, -.13, -.15, .24, .3, .08, INK); box(c, -.095, -.115, .17, .23, .05, col); c.restore(); }
  function rope(dt, x, y, g, to, floor) {
    if (!tail.length || Math.abs(tail[0].x - x) + Math.abs(tail[0].y - y) > 3) { tail = []; for (let i = 0; i < 7; i++) tail.push({ x: x - i * .1, y, ox: x - i * .1, oy: y }); }
    const n = Math.min(3, Math.max(1, Math.round(dt * 120))), h = dt / n; if (!dt) return;
    for (let k = 0; k < n; k++) { for (const p of tail) { const vx = (p.x - p.ox) * .94, vy = (p.y - p.oy) * .94; p.ox = p.x; p.oy = p.y; p.x += vx; p.y += vy + 22 * g * h * h; } for (let r = 0; r < 4; r++) { tail[0].x = x; tail[0].y = y; if (to) { tail[6].x = to.x; tail[6].y = to.y; } for (let i = 1; i < 7; i++) { const a = tail[i - 1], b = tail[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01, f = (d - (to ? .3 : .155)) / d * (i === 1 ? 1 : .5); b.x -= dx * f; b.y -= dy * f; if (i > 1) { a.x += dx * f; a.y += dy * f; } } } if (floor !== null) for (let i = 2; i < 7; i++) if ((tail[i].y - floor) * g > -.1) { tail[i].y = floor - .1 * g; tail[i].ox += (tail[i].x - tail[i].ox) * .3; } }
  }

  return { THEMES, SKINS, INK, STEEL, RED, box, disc, line, hash, still, ground, pins, robot, cord, plug, rope, strip, backdrop, hero0: () => { tail = []; trail = []; },
    get K() { return K; }, set K(v) { K = v; }, get L() { return L; }, get time() { return time; }, set time(v) { time = v; }, get Tp() { return Tp; }, get layers() { return layers; }, tail: () => tail, dyn, parts, springs, trail,
    size(t) { t = Math.max(4, Math.round(t)); if (t !== Tp) { Tp = t; strips.clear(); } },
    fresh() { strips.clear(); },
    setup(level, theme) { L = level; K = theme; strips.clear(); parts.length = 0; tail = []; trail.length = 0; springs.clear(); dyn.length = 0; for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) { const ch = String.fromCharCode(L.T[y * L.w + x]); if ("%@ABJKDPCEGk*'mnu1234opf<>{}!l".includes(ch)) dyn.push({ c: ch, x, y, i: y * L.w + x }); } }
  };
})();
