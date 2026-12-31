'use strict';
// Sky Hop, the picture: six worlds in layers (drawn once, then only pushed along), towers, weather and everything that happens on the way
const Scene = (() => {
  const R = Rules, { GROUND, TOP } = R, { box, key, poly, dot, line, rr } = Art; let cv, c, S = 1, VW = 400, VH = 600, PX = 110, W = 0, old = -1, fade = 0, calm = false, T = 0;
  // ✏️ EDIT: the colors of the worlds. sky from top to bottom · hills far, middle, near · ground: grass, edge, earth, dots · towers: [color, edge, top] three kinds
  const PAL = [
    { sky: ['#5fb6f2', '#7ec8f6', '#a0d9f8', '#c6eaf5', '#eaf5e2'], hill: ['#a9d9cb', '#7cc096', '#5aa870'], ground: ['#74c850', '#4c9a34', '#a8743c', '#8f5f2e'], tower: [['#6d8dff', '#4660cf', '#b4c4ff'], ['#9b6eff', '#6c43cf', '#ccb6ff'], ['#35a9d1', '#1f7c9c', '#a2e2f4']] },
    { sky: ['#f0905c', '#f4a66d', '#f8bd86', '#fbd3a5', '#fde7c9'], hill: ['#e79c6a', '#cd7549', '#a95536'], ground: ['#e9b266', '#bb7f39', '#cb8a4b', '#b3753a'], tower: [['#8d55a8', '#613678', '#cda4de'], ['#b9436a', '#87294a', '#ea97b2'], ['#2d8f9e', '#1b636e', '#93dbe3']] },
    { sky: ['#17a0bd', '#1190b0', '#0e7ea1', '#0c6c91', '#0a5c80'], hill: ['#0d7894', '#0b6480', '#084d68'], ground: ['#efd9a0', '#c8ac6b', '#dcc386', '#c5a968'], tower: [['#ff836f', '#cb5140', '#ffc3b7'], ['#ffb550', '#cc8324', '#ffdea6'], ['#f072ad', '#b8447c', '#fbbad7']] },
    { sky: ['#2a2547', '#302a51', '#37305b', '#3e3666', '#463d71'], hill: ['#3a3260', '#4b417a', '#2a2448'], ground: ['#5c5088', '#3a3160', '#453b6c', '#574b84'], tower: [['#7469b3', '#4c4386', '#b2a8ec'], ['#5f82a9', '#3d5979', '#a5caec'], ['#9266a8', '#634077', '#d2a7e4']] },
    { sky: ['#343c60', '#3e476e', '#4a547d', '#58638c', '#6a759d'], hill: ['#454e74', '#363e60', '#272e4a'], ground: ['#4e7367', '#33504a', '#3b3837', '#4b4746'], tower: [['#d3ab3f', '#947423', '#f5df93'], ['#8a9ec0', '#5a6e90', '#c6d4ea'], ['#c17252', '#87472b', '#ecb59c']] },
    { sky: ['#0b0e26', '#0f1230', '#13183b', '#181e47', '#1e2554'], hill: ['#2d356f', '#262d61', '#1a2049'], ground: ['#95a0c2', '#5c678c', '#424b6f', '#586390'], tower: [['#d9e1f2', '#8f9cbd', '#ffffff'], ['#58cfc6', '#2d8e87', '#b6f1ec'], ['#ffa263', '#c66a2a', '#ffd5b3']] },
  ];
  const store = new Map(), TW = 800;
  function sheet(id, w, h, k, draw) { let s = store.get(id); if (!s) { s = document.createElement('canvas'); s.width = Math.ceil(w * k); s.height = Math.ceil(h * k); const q = s.getContext('2d'); q.scale(k, k); draw(q); store.set(id, s); } return s; }

  // ---------- The three layers of a world ----------
  const steps = (q, rnd, base, lo, hi, w, col) => { let h = lo + rnd() * (hi - lo); q.fillStyle = col; for (let x = 0; x < TW; x += w) { h = Math.max(lo, Math.min(hi, h + (rnd() - .5) * (hi - lo) * .8)); rr(q, x, base - h, w + 1, h + 60, [Math.min(14, w / 4), Math.min(14, w / 4), 0, 0]); q.fill(); } };
  const cloud = (q, x, y, k, col) => { box(q, x, y, 92 * k, 26 * k, 13 * k, col); box(q, x + 18 * k, y - 17 * k, 40 * k, 34 * k, 15 * k, col); box(q, x + 44 * k, y - 9 * k, 32 * k, 28 * k, 12 * k, col); };
  const tree = (q, x, y, k, a, b, d) => { box(q, x - 4 * k, y - 24 * k, 8 * k, 26 * k, 2, d); key(q, x - 18 * k, y - 62 * k, 36 * k, 42 * k, 11 * k, a, b, 6 * k); };
  const PAINT = [
    [(q, r, p) => { box(q, 560, 70, 62, 62, 20, '#fff3c4'); box(q, 568, 78, 46, 46, 15, '#ffe08a'); steps(q, r, 540, 60, 170, 50, p.hill[0]); for (const [x, y, k] of [[40, 90, 1], [250, 150, .8], [420, 60, 1.1], [640, 190, .9]]) cloud(q, x, y, k, 'rgba(255,255,255,.85)'); },
      (q, r, p) => { steps(q, r, 545, 26, 90, 80, p.hill[1]); for (const x of [60, 150, 330, 470, 540, 720]) tree(q, x, 505 - r() * 26, .8 + r() * .4, '#62b27c', '#458f5e', '#7a5a3a'); box(q, 236, 432, 44, 46, 4, '#f4e3c4'); poly(q, '#d9694f', 228, 434, 258, 404, 288, 434); box(q, 252, 454, 13, 24, 2, '#8f5f2e'); },
      (q, r, p) => { for (let x = 0; x < TW; x += 40) if (r() < .7) box(q, x + r() * 12, 522 - r() * 14, 34 + r() * 16, 40, 13, r() < .5 ? p.hill[2] : '#4f9a63'); for (const x of [110, 390, 650]) for (let i = 0; i < 3; i++) box(q, x + i * 17, 508, 7, 34, 2, '#e8cfa0'); for (const x of [110, 390, 650]) box(q, x - 6, 516, 54, 6, 2, '#e8cfa0'); }],
    [(q, r, p) => { box(q, 520, 90, 76, 76, 26, '#ffe9b8'); steps(q, r, 545, 90, 230, 100, p.hill[0]); for (const [x, y, k] of [[90, 80, .8], [660, 130, .7]]) cloud(q, x, y, k, 'rgba(255,246,228,.7)'); },
      (q, r, p) => { steps(q, r, 545, 30, 130, 114, p.hill[1]); for (const x of [150, 560]) { poly(q, '#f5e2c0', x - 7, 500, x + 7, 500, x + 4, 400, x - 4, 400); for (let i = 0; i < 4; i++) { q.save(); q.translate(x, 402); q.rotate(i * Math.PI / 2 + .5); box(q, -4, -44, 9, 40, 3, '#fff6e2'); q.restore(); } dot(q, x, 402, 6, '#b5573a'); } },
      (q, r, p) => { for (const x of [60, 300, 470, 700]) { const h = 40 + r() * 26; key(q, x, 545 - h, 17, h + 8, 8, '#4f9a72', '#37754f', 3); key(q, x - 17, 528 - h * .5, 14, 20, 6, '#4f9a72', '#37754f', 3); box(q, x - 8, 538 - h * .5, 12, 7, 3, '#4f9a72'); } for (const x of [180, 390, 600]) box(q, x, 520, 50 + r() * 20, 34, 12, p.hill[2]); }],
    [(q, r, p) => { for (const x of [40, 230, 470, 640]) poly(q, 'rgba(255,255,255,.07)', x + 60, 0, x + 120, 0, x + 20, 560, x - 80, 560); steps(q, r, 545, 60, 190, 60, p.hill[0]); },
      (q, r, p) => { steps(q, r, 545, 20, 80, 90, p.hill[1]); for (const x of [70, 120, 290, 430, 480, 690]) { const n = 5 + Math.floor(r() * 6); for (let i = 0; i < n; i++) box(q, x + Math.sin(i * .9 + x) * 7, 520 - i * 24, 17, 27, 8, i % 2 ? '#1f9a7a' : '#177d66'); } },
      (q, r, p) => { for (const x of [30, 210, 400, 560, 730]) { const a = ['#e86a92', '#ff9f5a', '#b96be0'][Math.floor(r() * 3)], h = 26 + r() * 20; for (const [d, k] of [[0, 1], [-15, .6], [15, .75]]) box(q, x + d, 548 - h * k, 12, h * k + 6, 6, a); } for (const x of [120, 320, 640]) box(q, x, 520, 60, 34, 16, p.hill[2]); }],
    [(q, r, p) => { steps(q, r, 545, 50, 190, 44, p.hill[0]); q.save(); q.translate(0, 560); q.scale(1, -1); steps(q, r, 545, 20, 150, 44, p.hill[0]); q.restore(); },
      (q, r, p) => { steps(q, r, 545, 14, 70, 60, p.hill[1]); for (const x of [90, 260, 430, 610, 730]) { const a = ['#5ff0d0', '#ff8ad8', '#8ab4ff'][Math.floor(r() * 3)], h = 24 + r() * 26; box(q, x - 4, 520 - h, 8, h + 10, 3, '#d9d3ef'); box(q, x - 17, 508 - h, 34, 17, [14, 14, 4, 4], a); } },
      (q, r, p) => { for (const x of [20, 170, 350, 500, 680]) { poly(q, p.hill[2], x, 550, x + 14, 500 - r() * 16, x + 34, 550); poly(q, p.hill[2], x + 24, 550, x + 44, 516, x + 60, 550); } }],
    [(q, r, p) => { for (let i = 0; i < 12; i++) cloud(q, r() * TW - 60, 40 + r() * 210, 1.2 + r() * .9, i % 2 ? '#525c86' : '#454e76'); steps(q, r, 545, 40, 110, 80, p.hill[0]); },
      (q, r, p) => { steps(q, r, 545, 16, 60, 100, p.hill[1]); for (const x of [100, 366, 633]) { box(q, x, 404, 8, 110, 2, '#20263f'); box(q, x - 20, 418, 48, 6, 2, '#20263f'); } for (const y of [420, 434]) { q.strokeStyle = '#20263f'; q.lineWidth = 2; q.beginPath(); for (let x = -167; x < 900; x += 266.5) { q.moveTo(x, y); q.quadraticCurveTo(x + 133, y + 26, x + 266.5, y); } q.stroke(); } },
      (q, r, p) => { for (let x = 0; x < TW; x += 34) if (r() < .75) box(q, x, 524 - r() * 12, 30 + r() * 14, 36, 12, p.hill[2]); }],
    [(q, r) => { for (let i = 0; i < 110; i++) box(q, r() * TW, r() * 520, 2 + r() * 2, 2 + r() * 2, 1, `rgba(255,255,255,${.25 + r() * .6})`); key(q, 90, 80, 96, 96, 40, '#e58a5a', '#a9542e', 10); box(q, 96, 112, 84, 9, 4, '#f3b18c'); box(q, 104, 134, 60, 7, 3, '#f3b18c'); key(q, 560, 180, 46, 46, 20, '#7fd8c9', '#3f958a', 6); q.save(); q.translate(583, 200); q.rotate(-.3); q.strokeStyle = '#d6f5ef'; q.lineWidth = 5; q.beginPath(); q.ellipse(0, 0, 44, 11, 0, 0, 7); q.stroke(); q.restore(); },
      (q, r, p) => { steps(q, r, 545, 12, 60, 70, p.hill[1]); for (const x of [210, 610]) { box(q, x - 3, 430, 6, 90, 2, '#8792b5'); box(q, x - 34, 416, 68, 22, 5, '#4b6bd6'); for (let i = 1; i < 4; i++) box(q, x - 34 + i * 17, 416, 2, 22, 0, '#a9bcff'); dot(q, x, 410, 5, '#ff8080'); } },
      (q, r, p) => { for (const x of [40, 260, 420, 640]) { box(q, x, 526, 70, 26, 12, p.hill[2]); box(q, x + 14, 522, 26, 8, 4, '#323b7c'); } }],
  ];
  const PUSH = [.12, .3, .62], FROM = [0, 380, 480];
  function layer(w, n) { const y = FROM[n], k = n ? Math.min(S, 1.6) : Math.min(S, 1.1); return sheet(`bg${w}${n}`, TW, 560 - y, k, q => { for (const o of [0, -TW]) { q.save(); q.translate(o, -y); PAINT[w][n](q, R.dice(w * 10 + n + 3), PAL[w]); q.restore(); } }); }
  // One tower: blocks on top of each other. kind picks one of three colors
  function towerSheet(w, kind, wide) { const [a, b, t] = PAL[w].tower[kind]; return sheet(`t${w}${kind}${wide}`, wide, 640, Math.min(S, 2), q => { for (let y = 0; y < 640; y += 40) { key(q, 0, y, wide, 40, 9, a, b, 7); box(q, 7, y + 6, wide * .3, 5, 2.5, 'rgba(255,255,255,.3)'); if (w === 1) box(q, 0, y + 20, wide, 3, 0, 'rgba(0,0,0,.09)'); if (w === 2) { dot(q, wide * .72, y + 13, 4, t); dot(q, wide * .4, y + 24, 2.5, t); } if (w === 3) poly(q, 'rgba(255,255,255,.14)', wide * .5, y + 6, wide * .8, y + 6, wide * .62, y + 24); if (w === 4) { dot(q, 9, y + 26, 2.5, b); dot(q, wide - 9, y + 26, 2.5, b); } if (w === 5) box(q, wide * .55, y + 14, wide * .3, 9, 3, 'rgba(60,90,160,.35)'); } }); }
  function capSheet(w, kind, wide, up) { const [, b, t] = PAL[w].tower[kind]; return sheet(`c${w}${kind}${wide}${up}`, wide, 40, Math.min(S, 2), q => { q.translate(0, 10); key(q, 0, 0, wide, 26, 8, t, b, 6); if (!up) { if (w === 0) for (let x = 5; x < wide - 6; x += 9) box(q, x, -4, 6, 11, 3, '#74c850'); if (w === 1) box(q, 4, -2, wide - 8, 6, 3, '#e9b266'); if (w === 2) for (const x of [.2, .5, .8]) box(q, wide * x - 3, -7, 6, 12, 3, '#ff9ad0'); } if (w === 4) for (let x = 4; x < wide - 8; x += 16) poly(q, '#2a3150', x, 8, x + 7, 8, x + 11, 15, x + 4, 15); if (w === 5) { dot(q, 10, 10, 3.5, '#ff6b6b'); dot(q, wide - 10, 10, 3.5, '#5ff0a0'); } }); }
  function tower(w, kind, x, wide, a, b) {   // a = the end at the gap below an upper tower, b = the end above a lower one
    const s = towerSheet(w, kind, wide), k = s.width / wide;
    if (a > -20) { const h = Math.min(600, a + 40), y = a - h; c.drawImage(s, 0, 0, s.width, h * k, x, y + (h % 40 ? 0 : 0), wide, h); const q = capSheet(w, kind, wide, 1); c.drawImage(q, x, a - 36, wide, 40); }
    if (b < VH) { const h = Math.min(600, VH - b); c.drawImage(s, 0, 0, s.width, h * k, x, b, wide, h); const q = capSheet(w, kind, wide, 0); c.drawImage(q, x, b - 10, wide, 40); }
  }

  // ---------- Little things that fly around ----------
  const bits = []; function puff(x, y, n, o = {}) { if (calm) n = Math.ceil(n / 3); while (n-- && bits.length < 90) bits.push({ x, y, vx: (Math.random() - .5) * (o.v || 160) + (o.vx || 0), vy: (Math.random() - .5) * (o.v || 160) + (o.vy || 0), g: o.g === undefined ? 300 : o.g, t: 0, life: (o.life || .5) * (.6 + Math.random() * .8), r: (o.r || 5) * (.6 + Math.random() * .7), col: Array.isArray(o.col) ? o.col[Math.floor(Math.random() * o.col.length)] : o.col || '#fff' }); }
  const words = []; const word = (x, y, text, col = '#fff', big = 20) => { if (words.length < 6) words.push({ x, y, text, col, big, t: 0 }); };
  let shake = 0, flash = 0, bolt = 3, look = null, bossY = 270, bossX = 420, hot = null, hotT = 0;

  function size(el) {
    cv = el; const b = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), w = Math.max(50, b.width), h = Math.max(50, b.height), k = Math.min(w / 400, h / 600);
    VW = w / k; VH = h / k; PX = Math.round(110 + Math.min(1, (VW - 400) / 400) * 60); const W2 = Math.round(w * d), H2 = Math.round(h * d);
    if (cv.width !== W2 || cv.height !== H2) { cv.width = W2; cv.height = H2; if (Math.abs(S - k * d) > .01) store.clear(); S = k * d; } c = cv.getContext('2d', { alpha: false }) || cv.getContext('2d');
  }
  function sky(w, x, night) {
    const p = PAL[w], h = (GROUND + 10) / 5; for (let i = 0; i < 5; i++) { c.fillStyle = p.sky[i]; c.fillRect(0, i * h, VW, h + 1); }
    if (w === 4 && flash > 0) { c.fillStyle = `rgba(220,230,255,${flash})`; c.fillRect(0, 0, VW, GROUND); }
    if (night) { c.fillStyle = `rgba(16,20,66,${night * .72})`; c.fillRect(0, 0, VW, GROUND + 10); if (night > .25) { c.fillStyle = `rgba(255,255,255,${Math.min(.9, (night - .25) * 1.3)})`; for (let k = 0; k < 26; k++) c.fillRect((k * 131 + 7) % VW, (k * 71) % 300, 3, 3); } }
    for (let n = 0; n < 3; n++) { const s = layer(w, n), y = FROM[n]; let o = -((x * PUSH[n]) % TW); if (o > 0) o -= TW; for (; o < VW; o += TW) c.drawImage(s, o, y, TW, 560 - y); if (night && n < 2) { c.fillStyle = `rgba(16,20,66,${night * .2})`; c.fillRect(0, y, VW, 560 - y); } }
  }
  function ground(w, x, roof) {
    const [a, b, d, e] = PAL[w].ground; c.fillStyle = d; c.fillRect(0, GROUND, VW, VH - GROUND); c.fillStyle = e; for (let i = -((x) % 90); i < VW; i += 90) { rr(c, i + 14, GROUND + 28, 26, 11, 5); c.fill(); if (VH > 620) { rr(c, i + 56, GROUND + 54, 22, 11, 5); c.fill(); } }
    c.fillStyle = b; c.fillRect(0, GROUND, VW, 18); c.fillStyle = a; c.fillRect(0, GROUND, VW, 11); c.fillStyle = b; for (let i = -(x % 45); i < VW; i += 45) c.fillRect(i, GROUND, 3, 11);
    if (roof) { c.fillStyle = b; c.fillRect(0, 0, VW, TOP); c.fillStyle = a; c.fillRect(0, 0, VW, TOP - 7); c.fillStyle = b; for (let i = -(x % 45); i < VW; i += 45) c.fillRect(i, 0, 3, TOP - 7); }
  }
  const streak = (x, y, dx, dy, a, w = 3) => { c.strokeStyle = `rgba(255,255,255,${a})`; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + dx, y + dy); c.stroke(); };
  function wind(x0, x1, a, t) {   // you see where the air goes: lines and arrows that move with it
    const l = Math.max(0, x0), r = Math.min(VW, x1); if (r <= l) return; const d = a < 0 ? -1 : 1, v = calm ? 60 : 260; c.fillStyle = d < 0 ? 'rgba(255,255,255,.13)' : 'rgba(40,40,90,.13)'; c.fillRect(l, 0, r - l, GROUND);
    for (let x = Math.ceil((l - x0) / 46) * 46 + x0; x < r - 6; x += 46) { const k = Math.round((x - x0) / 46), y = ((k * 173 + d * t * (v + k % 3 * 50)) % 620 + 620) % 620 - 40; streak(x + 12, y, 0, d * 46, .5); const q = ((k * 311 + d * t * v * .7) % 620 + 620) % 620 - 40; c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.moveTo(x + 22, q); c.lineTo(x + 34, q + d * -14); c.lineTo(x + 46, q); c.lineTo(x + 46, q - d * 7 * -1); c.lineTo(x + 34, q - d * 7); c.lineTo(x + 22, q + d * 7); c.closePath(); if (k % 2) c.fill(); }
  }

  // ---------- One picture. v = { s, L, a (between two steps), px, py (where it was a step ago), t, dt, ghosts, night, me, two } ----------
  function draw(v) {
    const { s, L, t } = v, cam = v.px + (v.x - v.px) * v.a, dt = v.dt, X = x => x - cam + PX; T = t; calm = GS.calm();
    const w = v.world; if (w !== W) { old = W; W = w; fade = v.cut ? 0 : 1; } fade = Math.max(0, fade - dt * 1.8);
    if (hot && (hotT += dt) > 1.4) hot = null; shake = Math.max(0, shake - dt * 34); if (W === 4 && !calm && s.over !== 1) { bolt -= dt; if (bolt < 0) { bolt = 4 + Math.random() * 5; flash = .3; } } flash = Math.max(0, flash - dt * 1.6);
    c.setTransform(S, 0, 0, S, 0, 0); if (shake && !calm) c.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
    sky(W, cam, v.night); if (fade) { c.globalAlpha = fade; sky(old, cam, 0); c.globalAlpha = 1; }
    const roof = L && (L.roof === undefined ? L.roof = L.flips.length > 0 || L.boss === 'gulp' : L.flips.length > 0 || L.boss === 'gulp');
    if (L) for (const z of L.zones) if (z.x - cam < VW && z.x + z.w > cam - PX) {
      if (z.k === 'wind') wind(X(z.x), X(z.x + z.w), z.a, t);
      else if (z.k === 'fast') { const l = Math.max(0, X(z.x)), r = Math.min(VW, X(z.x + z.w)); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(l, 0, r - l, GROUND); for (let i = 0; i < 16; i++) { const x = r - ((i * 97 + t * (calm ? 90 : 520 + i % 4 * 90)) % (r - l + 120)); if (x > l && x < r) streak(x, 34 + i * 32, -Math.min(64, x - l), 0, .5); } }
    }
    // Gates, blocks and swinging things
    const list = v.towers || []; for (const o of list) tower(W, o.kind, o.x, 70, o.a, o.b);
    if (L) for (let i = Math.max(0, s.i - 6); i < L.solids.length; i++) {
      const o = L.solids[i], x = X(o.x); if (x > VW + 20) break; if (x + o.w < -20) continue; const at = v.time + v.a, m = R.mid(o, at), ww = o.x >= v.edge ? v.next : W;
      if (o.k === 'gate') { const h = R.gap(o, at) / 2; tower(ww, o.kind === undefined ? o.kind = i % 3 : o.kind, x, o.w, m - h, m + h); }
      else if (o.k === 'block') { const q = towerSheet(ww, i % 3, o.w), k = q.width / o.w; c.save(); rr(c, x, m - o.h / 2, o.w, o.h, 12); c.clip(); c.drawImage(q, 0, 0, q.width, o.h * k, x, m - o.h / 2, o.w, o.h); c.restore(); c.drawImage(capSheet(ww, i % 3, o.w, 1), x, m - o.h / 2 - 10, o.w, 40); }
      else { if (!v.dark) for (let y = 285 - Math.abs(o.amp) - 8; y < 285 + Math.abs(o.amp) + 9; y += 24) box(c, x + o.w / 2 - 2, y, 4, 10, 2, 'rgba(255,255,255,.22)'); Art.ball(c, ww, x + o.w / 2, m, t + i); }
      if (hot && hot.i === i && (hotT * 8 | 0) % 2 === 0) { c.strokeStyle = '#fff'; c.lineWidth = 5; const h = o.k === 'gate' ? R.gap(o, at) / 2 : o.h / 2; rr(c, x, o.k === 'ball' ? m - 24 : o.k === 'block' ? m - h : hot.up ? m - h - 34 : m + h, o.w, o.k === 'ball' ? 48 : o.k === 'block' ? o.h : 34, 10); c.stroke(); }
    }
    if (hot && hot.p && (hotT * 8 | 0) % 2 === 0) { c.strokeStyle = '#fff'; c.lineWidth = 5; rr(c, hot.p.x - 110 + PX, hot.up ? hot.p.top - 34 : hot.p.top + hot.p.gap, 70, 34, 10); c.stroke(); }
    if (s.boss) bossShots(v, X);
    // Lakes, ground, the finish
    if (L) for (const z of L.zones) if (z.k === 'pool' && X(z.x) < VW && X(z.x + z.w) > 0) { const l = Math.max(-10, X(z.x)), r = Math.min(VW + 10, X(z.x + z.w)); c.fillStyle = 'rgba(30,140,220,.42)'; c.fillRect(l, z.y + 8, r - l, GROUND - z.y - 8); c.fillStyle = 'rgba(190,235,255,.85)'; for (let x = Math.floor((l + cam) / 26) * 26 - cam; x < r; x += 26) { const a = Math.max(l, x), e = Math.min(r, x + 24); if (e > a) { rr(c, a, z.y + 3 + Math.sin(t * 3 + (x + cam) * .05) * 4, e - a, 8, 4); c.fill(); } } }
    ground(W, cam, roof);
    if (L) {
      for (const f of L.flips) { const x = X(f); if (x > -60 && x < VW + 60) { c.fillStyle = 'rgba(178,107,255,.3)'; c.fillRect(x - 16, roof ? TOP : 0, 32, GROUND - (roof ? TOP : 0)); for (let y = -40 + (calm ? 0 : t * 90 % 80); y < GROUND - 20; y += 80) { if (y < 20) continue; poly(c, '#e2ccff', x - 11, y + 14, x, y, x + 11, y + 14); poly(c, '#b26bff', x - 11, y + 24, x, y + 38, x + 11, y + 24); } } }
      if (v.edge < 1e9) { const x = X(v.edge); if (x > -80 && x < VW + 80) { c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - 12, 0, 24, GROUND); for (let y = 0; y < GROUND; y += 36) box(c, x - 9, y + 4 + (t * 40 % 36), 18, 24, 7, PAL[v.next].tower[(y / 36 | 0) % 3][0]); } }
      if (L.len && !L.boss) { const x = X(L.len); if (x < VW + 60) { for (let y = 0; y < GROUND; y += 18) for (let i = 0; i < 2; i++) { c.fillStyle = (y / 18 + i) % 2 ? '#fff' : '#22283a'; c.fillRect(x + i * 18, y, 18, 18); } } }
    }
    if (v.dark) {   // the lamp: a hole of light around you
      const q = sheet('dark', 1400, 1400, .25, q => { const g = q.createRadialGradient(700, 700, 70, 700, 700, 255); g.addColorStop(0, 'rgba(8,6,22,0)'); g.addColorStop(.45, 'rgba(8,6,22,.25)'); g.addColorStop(1, 'rgba(8,6,22,.86)'); q.fillStyle = g; q.fillRect(0, 0, 1400, 1400); }); c.drawImage(q, PX + 45 - 700, v.y - 700, 1400, 1400);
      if (L) for (let i = Math.max(0, s.i - 4); i < L.solids.length; i++) { const o = L.solids[i], x = X(o.x); if (x > VW + 20) break; const at = v.time + v.a, m = R.mid(o, at); if (o.k === 'gate') { const h = R.gap(o, at) / 2; for (const y of [m - h - 9, m + h + 9]) for (const d of [10, o.w - 10]) { dot(c, x + d, y, 9, 'rgba(120,255,220,.2)'); dot(c, x + d, y, 4, '#8affe0'); } } else if (o.k === 'ball') { dot(c, x + o.w / 2 - 5, m - 2, 4.4, '#ffe066'); dot(c, x + o.w / 2 + 6, m - 2, 4.4, '#ffe066'); } else for (const y of [m - o.h / 2 + 8, m + o.h / 2 - 8]) { dot(c, x + 10, y, 4, '#8affe0'); dot(c, x + o.w - 10, y, 4, '#8affe0'); } }
    }
    if (v.stars) for (const q of v.stars) Art.star(c, q.x - 110 + PX, q.y + Math.sin(t * 5 + q.id) * 4, 14, t);
    if (L) for (let i = Math.max(0, s.k - 2); i < L.picks.length; i++) { const o = L.picks[i], x = X(o.x); if (x > VW + 30) break; if (x < -30) continue; if (o.k === 'star') { if (!(s.stars & 1 << o.n)) Art.star(c, x, o.y + Math.sin(t * 4 + i) * 3, 17, t, 0); } else if (!s.got.includes(i)) Art.gem(c, x, o.y + Math.sin(t * 4 + i) * 2, t); }
    if (s.boss) bossSelf(v, X);
    weather(v, cam); for (const f of v.flyers) one(f, v);
    // bits and words
    for (let i = bits.length; i--;) { const b = bits[i]; b.t += dt; if (b.t > b.life) { bits.splice(i, 1); continue; } b.vy += b.g * dt; b.x += (b.vx - v.speed * .8) * dt; b.y += b.vy * dt; c.globalAlpha = 1 - b.t / b.life; box(c, b.x - b.r, b.y - b.r, b.r * 2, b.r * 2, b.r * .5, b.col); } c.globalAlpha = 1;
    c.textAlign = 'center'; for (let i = words.length; i--;) { const q = words[i]; q.t += dt; if (q.t > 1.1) { words.splice(i, 1); continue; } c.globalAlpha = Math.min(1, (1.1 - q.t) * 3); c.font = `800 ${q.big}px Rubik, sans-serif`; c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = 'rgba(12,16,44,.75)'; const y = q.y - q.t * 34; c.strokeText(q.text, q.x, y); c.fillStyle = q.col; c.fillText(q.text, q.x, y); } c.globalAlpha = 1;
  }
  function one(f, v) {
    const x = PX + (f.dx || 0), y = f.y, k = R.FLYERS[f.id].kind, dead = f.over === 1; c.globalAlpha = f.ghost ? .42 : f.safe > 0 && (v.t * 14 | 0) % 2 ? .45 : 1;
    if (f.shield && f.id !== 'klonk') { c.strokeStyle = 'rgba(190,235,255,.9)'; c.lineWidth = 3; c.fillStyle = 'rgba(190,235,255,.2)'; c.beginPath(); c.arc(x, y, 31, 0, 7); c.fill(); c.stroke(); }
    let rot = f.rot; if (k === 'zig') rot = Math.max(-.65, Math.min(.65, rot * 1.6)); if (k === 'flip') rot = f.spin; else if (f.up < 0) { c.save(); c.translate(0, y * 2); c.scale(1, -1); rot = -rot; }
    Art.flyer(c, f.id, x, y, rot, { t: v.t, hold: f.hold, skin: f.skin, dead, helmet: f.id === 'klonk' ? f.shield > 0 : 1, squash: f.squash }); if (f.up < 0 && k !== 'flip') c.restore(); c.globalAlpha = 1;
    if (f.name) { c.font = '700 13px Rubik, sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = 'rgba(12,16,44,.6)'; c.strokeText(f.name, x, y - 38); c.fillStyle = '#fff'; c.fillText(f.name, x, y - 38); }
  }
  function weather(v, cam) {
    const t = v.t;
    if (W === 2) for (let i = 0; i < 12; i++) { const y = GROUND - ((i * 71 + t * (26 + i % 4 * 12)) % GROUND), x = ((i * 137 - cam * .5 + Math.sin(t + i) * 8) % (VW + 40) + VW + 40) % (VW + 40) - 20; c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 3 + i % 4, 0, 7); c.stroke(); }
    if (W === 3) for (let i = 0; i < 9; i++) { const x = ((i * 113 - cam * .7 + Math.sin(t * .8 + i) * 26) % (VW + 40) + VW + 40) % (VW + 40) - 20; dot(c, x, 90 + (i * 67) % 400 + Math.sin(t * 1.3 + i * 2) * 18, 2.6, `rgba(255,240,140,${.45 + .45 * Math.sin(t * 3 + i * 1.7)})`); }
    if (W === 4) { c.strokeStyle = 'rgba(200,215,255,.38)'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < (calm ? 14 : 38); i++) { const y = ((i * 83 + t * (calm ? 200 : 760)) % 620) - 30, x = ((i * 61 - cam * 1.1 - y * .22) % (VW + 60) + VW + 60) % (VW + 60) - 20; c.moveTo(x, y); c.lineTo(x - 5, y + 20); } c.stroke(); }
    if (W === 1) for (let i = 0; i < 5; i++) { const x = VW + 40 - ((i * 171 + cam * .9 + t * 50) % (VW + 90)); box(c, x, 90 + i * 83 + Math.sin(t * 2 + i * 2) * 16, 9, 6, 3, 'rgba(160,80,40,.5)'); }
  }
  // ---------- Bosses ----------
  function bossSelf(v, X) {
    const b = v.s.boss; let to = 270 + Math.sin(v.t * 1.3) * 60, mad = 0; for (const q of b.shots) if (q.d > 0) { mad = 1; if (q.k === 'ball') to = q.y; } bossX += (PX + 230 - bossX) * Math.min(1, v.dt * 3); bossY += (to - bossY) * Math.min(1, v.dt * 7);
    if (v.s.over === 2) { bossX += v.dt * 260; bossY -= v.dt * 160; } Art.boss(c, b.id, bossX, bossY, { t: v.t, hurt: b.hurt > 0 || v.s.over === 2, mad, k: .92 });
  }
  function bossShots(v, X) {
    const b = v.s.boss, t = v.t; for (const q of b.shots) {
      const x = PX + q.x - (q.vx || 0) * R.DT * v.a, wait = q.d > 0, y = q.y, blink = (t * 9 | 0) % 2;
      if (q.k === 'wall') tower(W, b.k % 3, x, q.w, y - q.h / 2, y + q.h / 2);
      else if (q.k === 'ball') { if (wait) { c.fillStyle = `rgba(255,90,90,${blink ? .75 : .4})`; for (let i = 0; i < PX + 190; i += 26) { rr(c, i, y - 2.5, 14, 5, 2.5); c.fill(); } } else Art.ball(c, W, x, y, t * 2, .8); }
      else if (q.k === 'beam') { if (wait) { c.fillStyle = `rgba(255,220,80,${blink ? .34 : .16})`; c.fillRect(0, y - q.h, VW, q.h * 2); c.fillStyle = '#ffe14d'; for (let i = -(t * 80 % 30); i < VW; i += 30) { c.fillRect(i, y - q.h - 2, 16, 4); c.fillRect(i, y + q.h - 2, 16, 4); } } else { c.fillStyle = W === 5 ? '#b26bff' : '#ffe14d'; c.fillRect(0, y - q.h, VW, q.h * 2); c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i <= VW + 20; i += 20) c.lineTo(i, y - q.h * .4 + Math.sin(i * 7 + (calm ? 0 : t * 50 | 0)) * q.h * .35); for (let i = VW + 20; i >= 0; i -= 20) c.lineTo(i, y + q.h * .4 + Math.sin(i * 5 + (calm ? 0 : t * 50 | 0)) * q.h * .35); c.fill(); } }
      else if (q.k === 'gust') { c.globalAlpha = wait ? .5 : 1; wind(0, VW, q.a, t); c.globalAlpha = 1; }
      else if (q.k === 'flip') { if (blink) { c.fillStyle = 'rgba(178,107,255,.28)'; c.fillRect(0, 0, VW, GROUND); } for (const i of [.25, .6]) { poly(c, '#e2ccff', VW * i - 26, 270, VW * i, 236, VW * i + 26, 270); poly(c, '#b26bff', VW * i - 26, 292, VW * i, 326, VW * i + 26, 292); } }
      else if (!wait) { if (q.k === 'star') Art.star(c, x, y, 18, t); else Art.spark(c, x, y, t); }
    }
  }
  return { size, draw, puff, word, tower, PAL, shake: n => { shake = n; }, hit: (h) => { hot = h; hotT = 0; }, calmDown: () => { bits.length = 0; words.length = 0; hot = null; shake = 0; bossX = VW + 140; bossY = 270; }, warm: w => { for (let n = 0; n < 3; n++) layer(w, n); for (let k = 0; k < 3; k++) { towerSheet(w, k, 64); capSheet(w, k, 64, 0); capSheet(w, k, 64, 1); } }, get wide() { return VW; }, get px() { return PX; }, get tall() { return VH; }, get ctx() { return c; } };
})();
