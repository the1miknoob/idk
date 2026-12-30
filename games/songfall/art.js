'use strict';
// Everything Songfall draws, made of blocks: lands that dance with the music, Boop, falling blocks, flying pieces. No rules in here.
{
const SF = window.SF, { sin, cos, PI, floor, min, max, abs, round } = Math, TAU = PI * 2;
if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) { this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };
const tint = {}, shade = SF.shade = (hex, k) => { const id = hex + k; if (tint[id]) return tint[id]; const n = parseInt(hex.slice(1), 16), f = v => max(0, min(255, round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return tint[id] = `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };
const box = SF.box = (c, x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, min(r, w / 2, h / 2)); c.fill(); }, rect = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const rnd = i => { let t = Math.imul(i ^ i >>> 15, 0x2c1b3c6d); t = Math.imul(t ^ t >>> 12, 0x297a2d39); return ((t ^ t >>> 15) >>> 0) / 4294967296; };

// ---- Things that stand on the land: (x, y) is the middle of the ground they stand on, s one block ----
const UP = {
  tree: (c, x, y, s) => { rect(c, x - s * .12, y - s * .7, s * .24, s * .7, '#8a5a3a'); box(c, x - s * .55, y - s * 1.6, s * 1.1, s * 1.05, s * .22, '#3f9a4e'); box(c, x - s * .55, y - s * 1.6, s * 1.1, s * .5, s * .2, '#58bb62'); },
  flower: (c, x, y, s, r) => { rect(c, x - 1.5, y - s * .5, 3, s * .5, '#2f8b45'); box(c, x - s * .2, y - s * .75, s * .4, s * .4, s * .12, ['#ff6b8b', '#ffd84a', '#ffffff', '#b48bff'][floor(r * 40) % 4]); box(c, x - s * .07, y - s * .62, s * .14, s * .14, 2, '#f59b23'); },
  boat: (c, x, y, s, r, t) => { y += sin(t * 1.6 + r * 9) * s * .1; c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(x - s * .7, y - s * .45); c.lineTo(x + s * .7, y - s * .45); c.lineTo(x + s * .42, y); c.lineTo(x - s * .42, y); c.fill(); c.fillStyle = ['#ffd3dd', '#ffe9a8', '#e4f2ff'][floor(r * 30) % 3]; c.beginPath(); c.moveTo(x, y - s * 1.35); c.lineTo(x + s * .5, y - s * .5); c.lineTo(x - s * .5, y - s * .5); c.fill(); },
  lamp: (c, x, y, s) => { rect(c, x - 1.5, y - s * 1.3, 3, s * 1.3, '#4b5190'); box(c, x - s * .22, y - s * 1.55, s * .44, s * .34, 4, '#ffd98a'); },
  palm: (c, x, y, s, r, t) => { for (let k = 0; k < 4; k++) box(c, x - s * .1 + k * s * .06, y - s * (.5 + k * .45), s * .24, s * .5, 3, k & 1 ? '#a8743f' : '#bd8750'); const w = sin(t * 1.3 + r * 9) * s * .05; for (const [a, b] of [[-1, .1], [-.62, -.32], [.32, -.36], [.62, .06]]) box(c, x + s * .2 + a * s * .9 + w, y - s * 2.35 + b * s, s * .85, s * .26, 5, '#3fae5e'); box(c, x + s * .05, y - s * 2.08, s * .2, s * .2, 5, '#8a5a3a'); },
  cactus: (c, x, y, s) => { box(c, x - s * .18, y - s * 1.35, s * .36, s * 1.35, 6, '#4d9a5b'); box(c, x - s * .55, y - s * .98, s * .24, s * .5, 5, '#4d9a5b'); box(c, x - s * .5, y - s * .64, s * .4, s * .2, 4, '#4d9a5b'); box(c, x + s * .3, y - s * 1.15, s * .24, s * .5, 5, '#58ab67'); box(c, x + s * .1, y - s * .8, s * .4, s * .2, 4, '#58ab67'); },
  pine: (c, x, y, s) => { rect(c, x - s * .1, y - s * .35, s * .2, s * .35, '#5e4636'); for (let k = 0; k < 3; k++) { box(c, x - s * (.55 - k * .14), y - s * (.75 + k * .42), s * (1.1 - k * .28), s * .46, 4, '#2f6f68'); box(c, x - s * (.55 - k * .14), y - s * (.75 + k * .42), s * (1.1 - k * .28), s * .16, 4, '#e6f4fb'); } },
  pot: (c, x, y, s, r, t, beat) => { box(c, x - s * .5, y - s * .62, s, s * .62, 6, ['#e2574c', '#3a8fd6', '#2faa76'][floor(r * 30) % 3]); box(c, x - s * .72, y - s * .5, s * 1.44, s * .14, 4, '#3b4260'); box(c, x - s * .56, y - s * .78 - beat * s * .22, s * 1.12, s * .18, 4, '#f2f4fb'); box(c, x - s * .1, y - s * .93 - beat * s * .22, s * .2, s * .16, 4, '#3b4260'); },
  bulb: (c, x, y, s, r) => { box(c, x - s * .24, y - s * .9, s * .48, s * .56, 8, ['#ffd84a', '#ff8fb0', '#8fd0ff'][floor(r * 30) % 3]); rect(c, x - s * .12, y - s * .36, s * .24, s * .36, '#5b617f'); },
  bot: (c, x, y, s, r, t, beat) => { const h = beat * s * .16; box(c, x - s * .4, y - s * .7 - h, s * .8, s * .7 + h, 4, ['#8d99c9', '#e2904c', '#58b7a9'][floor(r * 30) % 3]); box(c, x - s * .32, y - s * 1.16 - h, s * .64, s * .46, 4, '#dfe5fb'); rect(c, x - s * .18, y - s * 1.02 - h, s * .12, s * .16, '#26304f'); rect(c, x + s * .06, y - s * 1.02 - h, s * .12, s * .16, '#26304f'); rect(c, x - 1.5, y - s * 1.4 - h, 3, s * .24, '#8d99c9'); box(c, x - s * .09, y - s * 1.5 - h, s * .18, s * .16, 3, '#ff5c7a'); },
  flame: (c, x, y, s, r, t, beat) => { const h = s * (.7 + .5 * beat + .1 * sin(t * 6 + r * 9)); box(c, x - s * .3, y - h, s * .6, h, 6, '#ff8a2b'); box(c, x - s * .15, y - h * .6, s * .3, h * .6, 5, '#ffd84a'); },
  sign: (c, x, y, s, r) => { rect(c, x - 1.5, y - s, 3, s, '#5a3c86'); box(c, x - s * .55, y - s * 1.6, s * 1.1, s * .66, 5, ['#ff4fa3', '#36d6e7', '#a06bff'][floor(r * 30) % 3]); box(c, x - s * .42, y - s * 1.48, s * .84, s * .42, 3, '#1c1238'); },
};
/* ✏️ EDIT: the lands. sky: colors from top to bottom · far, near: [blocks, their tops] · up: what stands on them · sun: [color, x, y] · air: what's in the sky · tall: how high the far land is */
const ART = SF.ART = {
  meadow: { sky: ['#5dbdf5', '#7fcdf8', '#a6def9', '#d6f1fb'], far: ['#8fd68a', '#b9ec9f'], near: ['#4fb062', '#86d873'], up: ['tree', 'flower'], sun: ['#ffd84a', .84, .2], air: 'clouds' },
  sea: { sky: ['#6fa9e4', '#97c4ef', '#c5def5', '#fbe7cd'], far: ['#4b90d3', '#8cc6f1'], near: ['#2e6db4', '#6db0e6'], up: ['', 'boat'], sun: ['#fff0bd', .18, .24], air: 'clouds', wave: 1 },
  city: { dark: 1, sky: ['#141936', '#1d2349', '#2b3062', '#473d74'], far: ['#30366a', '#424a88'], near: ['#1a1e40', '#30366a'], up: ['', 'lamp'], sun: ['#f6efd2', .82, .17], air: 'stars', windows: 1, tall: 1.35 },
  beach: { sky: ['#2fb0e2', '#5cc8ee', '#98dff4', '#fdeec6'], far: ['#27a3c7', '#86e3e8'], near: ['#eec981', '#fbe5ab'], up: ['', 'palm'], sun: ['#ffe066', .72, .19], air: 'clouds', wave: 1 },
  kitchen: { sky: ['#ffe2b8', '#ffd9a6', '#ffd09a', '#fbc488'], far: ['#c98a56', '#e3aa74'], near: ['#7a86b8', '#eef1fb'], up: ['bulb', 'pot'], air: 'tiles' },
  desert: { sky: ['#f58a4b', '#f8a45e', '#fbc17c', '#fee0a6'], far: ['#dd8f4e', '#efae69'], near: ['#c4713b', '#e59655'], up: ['', 'cactus'], sun: ['#fff0b8', .26, .26] },
  neon: { dark: 1, sky: ['#170f33', '#26164c', '#451f67', '#7d2c7c'], far: ['#3a2068', '#ff4fa3'], near: ['#160e30', '#36d6e7'], up: ['', 'sign'], sun: ['#ff7a59', .5, .34], air: 'rain', windows: 1, tall: 1.2 },
  disco: { dark: 1, sky: ['#2a1650', '#391c66', '#4d257c', '#66308d'], far: ['#7b3fb4', '#ff8fd0'], near: ['#32185c', '#ffd84a'], up: ['bulb', 'pot'], air: 'ball' },
  peaks: { sky: ['#5a9fe0', '#83bbec', '#b3d7f4', '#f7ecd4'], far: ['#7c8fb5', '#f4f8ff'], near: ['#4c9a5e', '#7cc870'], up: ['', 'pine'], sun: ['#ffe07a', .8, .2], air: 'clouds', tall: 1.7 },
  club: { dark: 1, sky: ['#3a1626', '#4c1d2d', '#612637', '#7a3040'], far: ['#8c4a3c', '#d98f5c'], near: ['#2b1220', '#c9a24a'], up: ['bulb', 'pot'], air: 'tiles' },
  north: { dark: 1, sky: ['#0c1a35', '#12284a', '#1a3a61', '#2b5779'], far: ['#4d7296', '#e8f5fd'], near: ['#294a68', '#d3ebf7'], up: ['', 'pine'], air: 'aurora', tall: 1.4 },
  pixel: { sky: ['#8a7bf0', '#a294f5', '#bfb4f9', '#e3ddfd'], far: ['#59c9b9', '#8fe6d6'], near: ['#3b8fd0', '#77c3f5'], up: ['', 'bot'], sun: ['#ffd84a', .16, .2], air: 'clouds' },
  forge: { dark: 1, sky: ['#23121c', '#3a1820', '#5b2222', '#8c3420'], far: ['#4a3040', '#7a5060'], near: ['#241620', '#ff7a2b'], up: ['flame', 'flame'], air: 'sparks', tall: 1.4 },
  storm: { dark: 1, sky: ['#1a2238', '#26304c', '#364363', '#53627f'], far: ['#33405f', '#53648c'], near: ['#1b243c', '#ffd84a'], up: ['', 'pine'], air: 'rain', tall: 1.2 },
};
const heights = {}; const hill = (seed, i) => { const id = seed * 10007 + i; return heights[id] === undefined ? heights[id] = .5 + .28 * sin(i * .43 + seed) + .22 * sin(i * .17 + seed * 2.3) + .16 * (rnd(id) - .5) : heights[id]; };
const skies = {};
/** Draws a land. o: { t: seconds, x: how far it has moved, v: 8 loudness numbers 0..1, calm, k: how strong it dances } */
SF.land = (c, W, H, name, { t = 0, x = 0, v = null, calm = false, near = 1, dpr = 1 } = {}) => {
  const A = ART[name] || ART.meadow, id = name + W + 'x' + H; let sky = skies.id === id ? skies.c : null;
  if (!sky) {   // the sky stays the same, so it's painted once
    sky = document.createElement('canvas'); sky.width = max(1, round(W * dpr)); sky.height = max(1, round(H * dpr)); const g = sky.getContext('2d'); g.scale(dpr, dpr); const n = A.sky.length * 3, hx = i => A.sky[min(A.sky.length - 1, floor(i / 3))], mixc = i => { const a = parseInt(hx(i).slice(1), 16), b = parseInt(A.sky[min(A.sky.length - 1, floor(i / 3) + 1)].slice(1), 16), k = i % 3 / 3, f = s => round((a >> s & 255) * (1 - k) + (b >> s & 255) * k); return `rgb(${f(16)},${f(8)},${f(0)})`; };
    for (let i = 0; i < n; i++) rect(g, 0, floor(H * .86 * i / n), W, H, mixc(i));
    const S = max(40, min(W, H) * .16); if (A.sun) { const [col, sx, sy] = A.sun, X = W * sx - S / 2, Y = H * sy - S / 2; g.globalAlpha = .25; box(g, X - S * .2, Y - S * .2, S * 1.4, S * 1.4, S * .34, col); g.globalAlpha = 1; box(g, X, Y, S, S, S * .26, col); if (name === 'neon') for (let k = 0; k < 4; k++) rect(g, X, Y + S * (.45 + k * .14), S, S * .045, A.sky[2]); }
    if (A.air === 'stars' || A.air === 'aurora') for (let i = 0; i < 70; i++) { g.globalAlpha = .35 + rnd(i) * .5; rect(g, rnd(i + 100) * W, rnd(i + 300) * H * .55, 2 + rnd(i) * 1.5, 2 + rnd(i) * 1.5, '#fff'); }
    if (A.air === 'tiles') { g.globalAlpha = .1; for (let y = 0; y < H; y += 46) for (let q = (y / 46 & 1) * 23; q < W; q += 46) box(g, q + 2, y + 2, 42, 42, 6, A.dark ? '#ffd9b0' : '#fff'); }
    if (A.air === 'ball') { const R = S * .55, X = W * .5, Y = H * .2; rect(g, X - 1, 0, 2, Y - R, '#cfc7ec'); for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (a * a + b * b < 11) box(g, X + a * R * .29 - R * .13, Y + b * R * .29 - R * .13, R * .26, R * .26, 2, ['#f3efff', '#c9bdf2', '#ffb3dd', '#a8e4f5'][(a * 3 + b * 5 + 40) % 4]); }
    skies.c = sky; skies.id = id;
  }
  c.drawImage(sky, 0, 0, W, H);
  if (A.air === 'clouds') for (let i = 0; i < 4; i++) { const w = W * .16 + 60, p = ((i * W * .37 + t * 7 + x * .06) % (W + w * 2)) - w, y = H * (.1 + .09 * (i * 3 % 4)); c.globalAlpha = .82; box(c, p, y, w, 18, 9, '#fff'); box(c, p + w * .2, y - 14, w * .5, 24, 10, '#fff'); c.globalAlpha = 1; }
  if (A.air === 'aurora') for (let k = 0; k < 3; k++) { c.globalAlpha = .2; c.fillStyle = ['#5ff0b0', '#58c8f5', '#b08bff'][k]; for (let i = 0; i < W / 14; i++) { const h = H * (.16 + .06 * sin(i * .3 + t * .5 + k)); c.fillRect(i * 14, H * (.1 + k * .06) + sin(i * .17 + t * .35 + k * 2) * H * .05, 15, h); } c.globalAlpha = 1; }
  if (A.air === 'rain' && !calm) { c.globalAlpha = .28; for (let i = 0; i < 46; i++) { const p = (rnd(i) * (W + 80) - t * 60 - x * .3) % (W + 80); rect(c, p < -20 ? p + W + 80 : p, (rnd(i + 50) * H + t * 520) % H, 2, 15, '#bfe3ff'); } c.globalAlpha = 1; }
  if (A.air === 'sparks' && !calm) { for (let i = 0; i < 26; i++) { const k = (rnd(i) + t * .16 * (1 + rnd(i + 9))) % 1; c.globalAlpha = 1 - k; rect(c, rnd(i + 5) * W + sin(t + i) * 12, H * (.9 - k * .7), 3, 3, '#ffb04a'); } c.globalAlpha = 1; }
  const S = max(22, min(46, H / 15)); for (let L = 0; L < 2; L++) {                       // two rows of blocks, each column listens to one part of the sound
    if (L && !near) break; const col = L ? A.near : A.far, sc = x * (L ? 1 : .35), i0 = floor(sc / S), base = L ? .14 : .27 * (A.tall || 1), amp = L ? .1 : .2;
    for (let i = i0; i * S < sc + W + S; i++) {
      const q = ((i * 5) % 14 + 14) % 14, b = q > 7 ? 14 - q : q, beat = v && !calm ? v[b] || 0 : 0, wave = A.wave ? sin(t * 1.4 + i * .5) * H * .008 : 0, h = floor((H * (base + amp * (hill(L * 7 + 3, i) - .5)) + beat * H * (L ? .045 : .1) + wave) / 4) * 4, X = round(i * S - sc), y = H - h;
      rect(c, X, y, S + .5, h + 2, col[0]); rect(c, X, y, S + .5, max(4, S * .2), col[1]); rect(c, X, y + S * .2, 1.5, h, L ? 'rgba(0,0,0,.09)' : 'rgba(0,0,0,.05)');
      const r = rnd(i * 31 + L * 977); if (A.windows && (!L || name !== 'neon')) for (let k = 0; k < 4; k++) if (rnd(i * 13 + k * 7 + L) > .45) rect(c, X + S * .3, y + S * (.6 + k * .7), S * .36, S * .3, k + i & 1 ? '#ffd98a' : '#8fb7ff');
      const u = A.up[L]; if (u && r < (u === 'boat' ? .1 : .2)) UP[u](c, X + S / 2, y, S * (u === 'pine' && !L ? .8 : 1.05), rnd(i + 7), t, beat);
    }
  }
};

// ---- Boop: a block with headphones who loves every song. (x, y) = between the feet, s = how big ----
SF.boop = (c, x, y, s, { t = 0, beat = 0, mood = 1, run = -1, air = 0, hit = 0, col = '#ffb52e', look = 0, down = 0, spin = 0 } = {}) => {
  const q = beat * .1 + down * .18, w = s * (1 + q * .7), h = s * (1 - q), leg = s * .2; c.save(); c.translate(x, y); if (spin) { c.translate(0, -s * .6); c.rotate(spin); c.translate(0, s * .6); }
  const step = run >= 0 ? sin(run * TAU) : 0; for (const k of [-1, 1]) box(c, k * s * .2 - s * .11 + (run >= 0 && !air ? k * step * s * .2 : 0), -leg - (run >= 0 && !air ? max(0, k * step) * s * .13 : 0), s * .22, leg, s * .07, shade(col, -.45));
  c.translate(0, -leg * .8 + (air ? s * .04 : 0)); box(c, -w / 2, -h, w, h, s * .24, shade(col, -.25)); box(c, -w / 2, -h, w, h * .9, s * .24, col); box(c, -w * .4, -h * .94, w * .5, h * .09, s * .05, shade(col, .45));
  const arm = shade(col, -.12); if (hit > 0) { box(c, w * .3, -h * .52, s * (.35 + .42 * hit), s * .22, s * .1, arm); box(c, w * .3 + s * (.2 + .42 * hit), -h * .6, s * .32, s * .34, s * .1, shade(col, .2)); } else for (const k of [-1, 1]) box(c, k * w * .5 - s * .09, -h * (.5 + (air ? .28 : .1 * beat)), s * .18, s * .26, s * .08, arm);
  // face
  const ex = s * .17, bl = (t * .31 % 1) < .035 ? .15 : 1, dx = look * s * .06 + (run >= 0 ? s * .08 : 0), ey = -h * .56; for (const k of [-1, 1]) { box(c, k * ex - s * .085 + dx, ey - s * .13 * bl, s * .17, s * .26 * bl, s * .08, '#26213a'); if (bl === 1) box(c, k * ex - s * .02 + dx + look * 2, ey - s * .09, s * .07, s * .08, 3, '#fff'); }
  c.strokeStyle = '#26213a'; c.lineWidth = max(2, s * .055); c.lineCap = 'round'; c.beginPath(); if (mood > 1) { c.fillStyle = '#26213a'; c.arc(dx, -h * .3, s * .12, 0, PI); c.fill(); } else if (mood > .5) { c.arc(dx, -h * .34, s * .11, .25, PI - .25); c.stroke(); } else if (mood > 0) { c.moveTo(dx - s * .08, -h * .25); c.lineTo(dx + s * .08, -h * .25); c.stroke(); } else { c.arc(dx, -h * .17, s * .1, PI + .3, -.3); c.stroke(); }
  // headphones
  c.strokeStyle = '#3a4470'; c.lineWidth = s * .1; c.beginPath(); c.arc(0, -h * .62, w * .54, PI * 1.06, PI * 1.94); c.stroke(); for (const k of [-1, 1]) { box(c, k * w * .53 - s * .1, -h * .76, s * .2, s * .38, s * .08, '#3a4470'); box(c, k * w * .53 - s * .04 + k * s * .03, -h * .7, s * .08, s * .26, s * .04, '#ff5c7a'); }
  c.restore();
};

// ---- Falling blocks. Looks you can earn: need = stars ----
SF.SKINS = [
  { id: 'keys', name: 'Keys', need: 0, col: ['#ff5c7a', '#3a9bff', '#3a9bff', '#ff5c7a'] }, { id: 'candy', name: 'Candy', need: 5, col: ['#ff7ab8', '#7a6bff', '#7a6bff', '#ff7ab8'] },
  { id: 'brick', name: 'Bricks', need: 12, col: ['#e0603f', '#f0a13a', '#f0a13a', '#e0603f'] }, { id: 'jelly', name: 'Jelly', need: 20, col: ['#2fc46e', '#ff9a2e', '#ff9a2e', '#2fc46e'] },
  { id: 'wood', name: 'Wood', need: 30, col: ['#b9783f', '#d9a35c', '#d9a35c', '#b9783f'] }, { id: 'ice', name: 'Ice', need: 45, col: ['#36c3e8', '#8f9dff', '#8f9dff', '#36c3e8'] },
  { id: 'pixel', name: 'Pixel', need: 60, col: ['#ff4f6d', '#35c26b', '#2f8fff', '#ffc02e'] }, { id: 'gold', name: 'Gold', need: 90, col: ['#ffb400', '#ffd75a', '#ffd75a', '#ffb400'] },
];
const sprites = new Map();
/** One block as a picture (painted once, used often). kind: '' tap, 'l' 'r' swipe left or right, 'h' the start of a hold */
SF.block = (skin, lane, w, h, kind, dpr) => {
  const id = [skin.id, skin.col[lane], w, h, kind, dpr].join(), old = sprites.get(id); if (old) return old; if (sprites.size > 160) sprites.clear();
  const cv = document.createElement('canvas'), c = cv.getContext('2d'), e = max(4, h * .18), col = kind === 'l' || kind === 'r' ? '#27b56a' : skin.col[lane], R = skin.id === 'pixel' ? 2 : skin.id === 'jelly' ? h * .42 : h * .26; cv.width = round(w * dpr); cv.height = round((h + e) * dpr); c.scale(dpr, dpr);
  box(c, 0, 0, w, h + e, R, shade(col, -.32)); box(c, 0, 0, w, h, R, col); c.save(); c.beginPath(); c.roundRect(0, 0, w, h, R); c.clip();
  if (skin.id === 'candy') { c.globalAlpha = .3; for (let x = -h; x < w + h; x += h * .8) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x, h); c.lineTo(x + h * .4, h); c.lineTo(x + h * 1.1, 0); c.lineTo(x + h * .7, 0); c.fill(); } }
  if (skin.id === 'brick') { c.globalAlpha = .3; rect(c, 0, h / 2 - 1, w, 2, '#fff'); for (let i = 1; i < 4; i++) { rect(c, w * i / 4 - 1, 0, 2, h / 2, '#fff'); rect(c, w * (i - .5) / 4 - 1, h / 2, 2, h / 2, '#fff'); } }
  if (skin.id === 'wood') { c.globalAlpha = .22; for (const y of [.25, .5, .75]) rect(c, 0, h * y, w, 1.5, '#5d3414'); box(c, w * .68, h * .3, h * .3, h * .3, 5, '#5d3414'); }
  if (skin.id === 'ice' || skin.id === 'gold') { c.globalAlpha = .4; c.fillStyle = '#fff'; for (const x of [.16, .3]) { c.beginPath(); c.moveTo(w * x, h); c.lineTo(w * x + h * .5, 0); c.lineTo(w * x + h * (x < .2 ? .85 : .65), 0); c.lineTo(w * x + h * (x < .2 ? .35 : .15), h); c.fill(); } }
  if (skin.id === 'pixel') { c.globalAlpha = .3; for (let x = 0; x < w; x += 6) for (let y = (x / 6 & 1) * 6; y < h; y += 12) rect(c, x, y, 6, 6, '#fff'); }
  c.restore(); c.globalAlpha = skin.id === 'jelly' ? .55 : .35; box(c, w * .08, h * .13, w * (skin.id === 'jelly' ? .5 : .84), h * .16, h * .08, '#fff'); c.globalAlpha = 1;
  if (kind === 'l' || kind === 'r') { const d = kind === 'l' ? -1 : 1; c.strokeStyle = '#fff'; c.lineWidth = max(3, h * .15); c.lineCap = c.lineJoin = 'round'; for (const o of [-.24, .1]) { c.beginPath(); c.moveTo(w / 2 + d * h * (o - .06), h * .24); c.lineTo(w / 2 + d * h * (o + .24), h * .52); c.lineTo(w / 2 + d * h * (o - .06), h * .8); c.stroke(); } }
  if (kind === 'h') { box(c, w * .5 - h * .34, h * .4, h * .68, h * .24, h * .12, '#fff'); }
  cv.e = e; sprites.set(id, cv); return cv;
};

// ---- Little pieces that fly when you hit ----
SF.bits = []; SF.burst = (x, y, col, n, force = 1) => { for (let i = 0; i < n && SF.bits.length < 140; i++) { const a = -PI * (.12 + .76 * Math.random()), v = (120 + 240 * Math.random()) * force; SF.bits.push({ x, y, vx: cos(a) * v, vy: sin(a) * v, s: 4 + 6 * Math.random(), c: i % 4 ? col : '#ffffff', a: 0, l: .45 + .3 * Math.random(), r: Math.random() * 6 }); } };
SF.drawBits = (c, dt) => { for (let i = SF.bits.length - 1; i >= 0; i--) { const b = SF.bits[i]; if ((b.a += dt) > b.l) { SF.bits.splice(i, 1); continue; } b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; const k = 1 - b.a / b.l; c.globalAlpha = min(1, k * 2); c.fillStyle = b.c; const s = b.s * (.5 + .5 * k); c.save(); c.translate(b.x, b.y); c.rotate(b.r + b.a * 7); c.fillRect(-s / 2, -s / 2, s, s); c.restore(); } c.globalAlpha = 1; };
}
