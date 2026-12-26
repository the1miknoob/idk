'use strict';
/* Everything you see on the board: the ground, the snakes, the apples, sparks and numbers. */
const Draw = (() => {
  const { DX, DY, T } = Rules, TAU = Math.PI * 2, M = .42;   // (M: how wide the frame around the board is, in cells)
  /* ✏️ EDIT: the snakes. c: colors from head to tail (more than one = rings), e: the darker edge, p: a pattern */
  const SKINS = {
    blue: { c: ['#4d74f2'], e: '#2a47ad' }, mint: { c: ['#25b98a'], e: '#11795a', p: 'dots', q: '#a6f3d6' }, coral: { c: ['#ff6f61', '#ff6f61', '#ff6f61', '#fff1e6'], e: '#b53a30' },
    bee: { c: ['#ffc928', '#ffc928', '#2b2b33'], e: '#8a6400' }, zebra: { c: ['#ffffff', '#20242f'], e: '#8a92a6' }, candy: { c: ['#ff7ac0', '#ffd9ee'], e: '#b83c81' },
    frog: { c: ['#7cc93e'], e: '#447a1a', p: 'dots', q: '#3f7415' }, robot: { c: ['#a7b3c9', '#8b98b1'], e: '#535f78', p: 'dots', q: '#e9eef8' }, bones: { c: ['#3a3f52'], e: '#1b1e2a', p: 'ribs', q: '#f3efe2' },
    lava: { c: ['#4a1d1f'], e: '#24090b', p: 'dots', q: '#ff8a1f' }, ghost: { c: ['#dfe8ff'], e: '#93a3d6', a: .72 }, rainbow: { c: ['#ff4d5e', '#ff9a2e', '#ffd43b', '#3ccf6e', '#35a7ff', '#7a5cff'], e: '#3b3560' },
    gold: { c: ['#ffd24a', '#ffe48e'], e: '#a87400', p: 'stars', q: '#fffbe6' }, galaxy: { c: ['#3b2a80', '#4a3399'], e: '#1c1145', p: 'stars', q: '#ffe9a8' }, dragon: { c: ['#1f9d63'], e: '#0b5735', p: 'spikes', q: '#ffb02e' },
    red: { c: ['#ef4b5d'], e: '#a01c2e' }, moss: { c: ['#6f8f3a', '#64822f'], e: '#3b5015', p: 'dots', q: '#b9d27c' }, sand: { c: ['#d9a55b', '#c99345'], e: '#805819' }, plum: { c: ['#9b4fc0'], e: '#5a2378', p: 'dots', q: '#e2b6f5' }, ash: { c: ['#6b7285', '#5b6175'], e: '#31364a' }, ember: { c: ['#8c1d2c', '#a8283a'], e: '#470812', p: 'spikes', q: '#ffb02e' }, teal: { c: ['#17a2b8'], e: '#0b6171' }, orange: { c: ['#ff8a2b'], e: '#b0500a' },
  };
  /* ✏️ EDIT: the boards. a and b: the two colors of the ground, f: the frame, s: stones, always: dark also in light mode */
  const BOARDS = {
    meadow: { a: '#a2d149', b: '#aad751', f: '#578a34', s: '#7a8794' }, desert: { a: '#f1d08b', b: '#f6d99b', f: '#b07b34', s: '#a3683a' }, sea: { a: '#7fd0ea', b: '#8dd8ef', f: '#2b7ea3', s: '#3c6f8f' }, snow: { a: '#e4eef6', b: '#eef5fb', f: '#8fa9c2', s: '#7f93ab' },
    candy: { a: '#ffd3e6', b: '#ffdeed', f: '#d4699c', s: '#b2679b' }, wood: { a: '#d8a86c', b: '#cd9a5b', f: '#7d4d20', s: '#6b4a33' }, chalk: { a: '#2f4a41', b: '#334f46', f: '#8a5a2c', s: '#cfd8d3', always: 1 }, city: { a: '#1b2440', b: '#1f294a', f: '#3f5bd6', s: '#5670e8', always: 1 }, space: { a: '#120f2b', b: '#151233', f: '#6a4fd0', s: '#7a6bb0', always: 1, stars: 1 },
  };
  const POWER = { boost: ['🚀', '#ff7a1a'], ghost: ['👻', '#7d86ff'], magnet: ['🧲', '#e5344d'], shield: ['🛡', '#1c8fe0'], double: ['⭐', '#d99a00'], freeze: ['❄', '#23a6c9'], snip: ['🪓', '#8a5cf0'], hammer: ['🔨', '#7a5a3a'], lamp: ['💡', '#d99a00'], bolt: ['⚡', '#d99a00'], heart: ['❤', '#e5344d'] };
  const PORTALS = ['#ff8a1f', '#b05cff', '#16c0c9'];
  let cv, c, S = 0, dpr = 1, cs = 20, ground = null, gKey = '', shake = 0, bits = [], words = [], rings = [], zaps = [], mask = null, cam = null, lastT = 0, view = { x: 0, y: 0, n: 20 };
  const num = h => parseInt(h.slice(1), 16), mix = (a, b, k) => { a = num(a); b = num(b); const f = s => Math.round((a >> s & 255) * (1 - k) + (b >> s & 255) * k); return `rgb(${f(16)},${f(8)},${f(0)})`; };
  const box = (x, X, Y, w, h, r) => { x.beginPath(); if (x.roundRect) x.roundRect(X, Y, w, h, r); else x.rect(X, Y, w, h); };
  function setup(canvas) { cv = canvas; c = cv.getContext('2d'); resize(); }
  function resize() { dpr = Math.min(2, devicePixelRatio || 1); const s = Math.round((cv.clientWidth || 360) * dpr); if (s !== S) { S = s; cv.width = cv.height = S; gKey = ''; mask = null; } }

  // The ground only changes when a wall does, so it's kept as a picture
  function paint(w, B, dark) {
    const g = ground = ground || document.createElement('canvas'), m = M * cs, P = i => Math.round(i * cs), tone = (h, k = .68) => dark && !B.always ? mix(h, '#0a1322', k) : h; g.width = Math.ceil(w.W * cs + 2 * m); g.height = Math.ceil(w.H * cs + 2 * m);
    const x = g.getContext('2d'); x.fillStyle = tone(w.wrap ? B.b : B.f, .5); box(x, 0, 0, g.width, g.height, 14 * dpr); x.fill(); x.save(); x.translate(m, m);
    const A = tone(B.a), C = tone(B.b, .73); for (let j = 0; j < w.H; j++) for (let i = 0; i < w.W; i++) { x.fillStyle = (i + j) % 2 ? C : A; x.fillRect(P(i), P(j), P(i + 1) - P(i), P(j + 1) - P(j)); }
    if (B.stars) { x.fillStyle = '#fff'; for (let i = 0; i < 70; i++) { x.globalAlpha = .15 + (i * 7 % 10) / 22; x.fillRect((i * 97 % 101) / 101 * w.W * cs, (i * 53 % 89) / 89 * w.H * cs, 2 * dpr, 2 * dpr); } x.globalAlpha = 1; }
    if (w.wrap) { x.strokeStyle = tone(B.f, .3); x.lineWidth = 3 * dpr; x.setLineDash([cs * .5, cs * .5]); x.strokeRect(0, 0, w.W * cs, w.H * cs); x.setLineDash([]); }
    const is = (i, j, t) => i >= 0 && j >= 0 && i < w.W && j < w.H && w.tiles[j * w.W + i] === t, blob = (i, j, t, r, dy, h = 1) => { const u = is(i, j - 1, t), d = is(i, j + 1, t), l = is(i - 1, j, t), q = is(i + 1, j, t); box(x, P(i), P(j) + dy, P(i + 1) - P(i), (P(j + 1) - P(j)) * h, [u || l ? 0 : r, u || q ? 0 : r, d || q ? 0 : r, d || l ? 0 : r]); x.fill(); };
    const each = f => { for (let j = 0; j < w.H; j++) for (let i = 0; i < w.W; i++) f(i, j, w.tiles[j * w.W + i]); }, r = cs * .26, stone = tone(B.s, .3);
    each((i, j, t) => { if (t === T.WALL) { x.fillStyle = mix(B.s, '#050a18', dark ? .62 : .42); blob(i, j, t, r, cs * .13); } });
    each((i, j, t) => {
      const X = P(i), Y = P(j);
      if (t === T.WALL) { x.fillStyle = stone; blob(i, j, t, r, is(i, j + 1, t) ? 0 : -cs * .05); x.fillStyle = 'rgba(255,255,255,.17)'; if (!is(i, j - 1, t)) x.fillRect(X + cs * .2, Y + cs * .07, cs * .6, Math.max(1, cs * .08)); }
      else if (t === T.ICE) { x.fillStyle = dark ? '#3c6c8c' : '#c9efff'; blob(i, j, t, r, 0); x.strokeStyle = dark ? 'rgba(200,235,255,.35)' : '#fff'; x.lineWidth = Math.max(1, cs * .07); x.beginPath(); if ((i * 3 + j * 5) % 4 < 2) { x.moveTo(X + cs * .3, Y + cs * .65); x.lineTo(X + cs * .62, Y + cs * .33); } x.stroke(); }
      else if (t === T.HOLE) { x.fillStyle = 'rgba(8,10,24,.85)'; box(x, X + cs * .07, Y + cs * .07, cs * .86, cs * .86, r); x.fill(); }
      else if (t === T.CRACK) { x.fillStyle = 'rgba(70,50,30,.28)'; box(x, X + cs * .06, Y + cs * .06, cs * .88, cs * .88, r * .7); x.fill(); x.strokeStyle = 'rgba(20,14,8,.6)'; x.lineWidth = Math.max(1, cs * .06); x.beginPath(); x.moveTo(X + cs * .2, Y + cs * .3); x.lineTo(X + cs * .5, Y + cs * .5); x.lineTo(X + cs * .42, Y + cs * .82); x.moveTo(X + cs * .5, Y + cs * .5); x.lineTo(X + cs * .82, Y + cs * .4); x.stroke(); }
      else if (t >= T.ARROW && t < T.ARROW + 4) { x.save(); x.translate(X + cs / 2, Y + cs / 2); x.fillStyle = 'rgba(12,20,50,.2)'; box(x, -cs * .44, -cs * .44, cs * .88, cs * .88, r); x.fill(); x.rotate((t - T.ARROW) * Math.PI / 2); x.strokeStyle = '#fff'; x.lineWidth = cs * .13; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(-cs * .2, cs * .05); x.lineTo(0, -cs * .17); x.lineTo(cs * .2, cs * .05); x.stroke(); x.restore(); }
    });
    x.restore();
  }

  // Where the snake is, L cells behind its head (k: how far it is into the next cell, 0 to 1)
  function pos(s, L, k) {
    const b = s.body; let i, q; if (L <= k) { i = 0; q = k - L; } else { i = 1 + Math.floor(L - k); q = 1 - (L - k) % 1; }
    const p = b[i]; if (!p) { const e = b[b.length - 1]; return s.old && i === b.length ? [s.old.x + DX[e.d] * 0, s.old.y, 0] : [e.x, e.y, 0]; }   // (past the end: the tail)
    if (p.j === 2) { const o = b[i + 1] || s.old; if (i || q < .5) return o && q < 1 ? [o.x + DX[p.d] * Math.min(1, i ? q : q * 2), o.y + DY[p.d] * Math.min(1, i ? q : q * 2), i + 1] : [p.x, p.y, i]; return [p.x, p.y, i]; }
    return [p.x - DX[p.d] * (1 - q), p.y - DY[p.d] * (1 - q), i, p.j];
  }
  function snake(w, s, k, now, o) {
    const K = SKINS[s.skin] || SKINS.blue, b = s.body, n = b.length, tip = (A, Z, i, dy) => { for (let q = 0; q < 4; q++) { c.lineWidth = wide(i + (q + .5) / 4); c.beginPath(); c.moveTo(A[0] + (Z[0] - A[0]) * q / 4, A[1] + (Z[1] - A[1]) * q / 4 + dy); c.lineTo(A[0] + (Z[0] - A[0]) * (q + 1) / 4, A[1] + (Z[1] - A[1]) * (q + 1) / 4 + dy); c.stroke(); } }, len = n - 1 + (s.old || k === 1 ? 0 : k - 1), dead = !s.alive, U = (s.boss ? 1.25 : 1), ghost = s.fx.ghost > w.beat; if (s.under) return;
    c.save(); c.globalAlpha = dead ? Math.max(.25, .85 - (w.beat - s.diedAt) * .03) : ghost ? .45 + .15 * Math.sin(now / 90) : K.a || 1; c.lineCap = c.lineJoin = 'round';
    const mid = p => [(p[0] + .5) * cs, (p[1] + .5) * cs], wide = i => cs * .8 * U * Math.min(1, .45 + .55 * Math.max(0, len - i) / 3), col = i => { const h = K.c[i % K.c.length]; return dead ? mix(h, '#8a8f9c', .7) : K.c.length === 1 ? mix(h, K.e, .55 * i / Math.max(8, n)) : h; };
    const pass = (dy, paint) => { for (let i = Math.ceil(len) - 1; i >= 0; i--) {
      const e = Math.min(len, i + 1), A = pos(s, i, k), Z = pos(s, e, k), j = i + (k % 1), turn = j > i && j < e ? pos(s, j, k) : k === 1 ? pos(s, i, k) : A; c.strokeStyle = paint(i); c.lineWidth = wide(i + .5);
      const near = (p, q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) < 1.05, a = mid(A), t = mid(turn), z = mid(Z); if (len - i < 3.2 && near(A, turn) && near(turn, Z)) { if (j > i && j < e) { tip(a, t, i, dy); tip(t, z, j, dy); } else tip(a, z, i, dy); continue; } c.beginPath(); c.moveTo(a[0], a[1] + dy); if (near(A, turn)) c.lineTo(t[0], t[1] + dy); else c.moveTo(t[0], t[1] + dy); if (near(turn, Z)) c.lineTo(z[0], z[1] + dy); c.stroke();
      const p = b[i + 1]; if (p && b[i] && b[i].j === 1) for (const [q, d] of [[p, 1], [b[i], -1]]) { const u = mid([q.x, q.y]); c.beginPath(); c.moveTo(u[0], u[1] + dy); c.lineTo(u[0] + DX[b[i].d] * d * cs * .7, u[1] + DY[b[i].d] * d * cs * .7 + dy); c.stroke(); }
    } };
    if (len > 0) { pass(cs * .11, () => dead ? '#555b69' : K.e); pass(0, col); }
    s.bulge = s.bulge.filter(m => s.moves - m < n + 1); for (const m of s.bulge) { const L = s.moves - m - 1 + k; if (L > .5 && L < len - .5) { const p = mid(pos(s, L, k)); c.fillStyle = col(Math.floor(L)); c.beginPath(); c.arc(p[0], p[1], cs * .5 * U, 0, TAU); c.fill(); } }
    if (K.p && !dead) for (let i = 0; i < len - 1; i++) { const q = pos(s, i + .75, k), p = mid(q), d = b[Math.min(n - 1, q[2])].d; c.fillStyle = K.q; c.beginPath();
      if (K.p === 'dots') c.arc(p[0], p[1], cs * .15 * U, 0, TAU); else if (K.p === 'stars') { const r = cs * (i % 3 ? .07 : .14), a = i * 2.4; c.arc(p[0] + Math.cos(a) * cs * .16, p[1] + Math.sin(a) * cs * .16, r, 0, TAU); } else if (K.p === 'ribs') box(c, p[0] - cs * (DX[d] ? .09 : .27), p[1] - cs * (DX[d] ? .27 : .09), cs * (DX[d] ? .18 : .54), cs * (DX[d] ? .54 : .18), cs * .08); else if (i % 2 === 0) { const r = cs * .2 * U; c.moveTo(p[0] - r, p[1] + r * .7); c.lineTo(p[0], p[1] - r * 1.1); c.lineTo(p[0] + r, p[1] + r * .7); } c.fill(); }
    // The head: eyes that look at the nearest apple, a mouth that opens for it, a tongue now and then
    const H = pos(s, 0, k), [x, y] = mid(H), d = b[0].d, r = cs * .5 * U, dx = DX[d], dy = DY[d]; let f = null, near = 9; if (o.look) for (const e of w.food) { const m = Math.abs(e.x - H[0]) + Math.abs(e.y - H[1]); if (m < near) { near = m; f = e; } }
    const lick = !dead && !o.calm && (now + s.id * 700) % 3100 < 260; if (lick) { c.strokeStyle = '#ff3d5e'; c.lineWidth = cs * .09; c.beginPath(); c.moveTo(x + dx * r * .8, y + dy * r * .8); c.lineTo(x + dx * r * 1.45, y + dy * r * 1.45); c.stroke(); }
    c.fillStyle = dead ? '#555b69' : K.e; box(c, x - r, y - r + cs * .11, 2 * r, 2 * r, r * .72); c.fill(); c.fillStyle = col(0); box(c, x - r, y - r, 2 * r, 2 * r, r * .72); c.fill();
    if (f && near < 1.9 && !dead && (dx ? Math.sign(f.x - H[0]) === dx : Math.sign(f.y - H[1]) === dy)) { c.fillStyle = 'rgba(60,8,20,.9)'; c.beginPath(); c.arc(x + dx * r * .72, y + dy * r * .72, r * .36, 0, TAU); c.fill(); }
    let ax = dx, ay = dy; if (f && near < 7) { const a = f.x - H[0], e = f.y - H[1], g = Math.hypot(a, e) || 1; ax = a / g; ay = e / g; }
    const blink = (now + s.id * 900) % 4200 < 110 && !dead;
    for (const q of [-1, 1]) { const ex = x + dx * r * .12 - dy * q * r * .44, ey = y + dy * r * .12 + dx * q * r * .44, er = r * .34;
      if (dead) { c.strokeStyle = '#fff'; c.lineWidth = cs * .08; c.beginPath(); c.moveTo(ex - er * .7, ey - er * .7); c.lineTo(ex + er * .7, ey + er * .7); c.moveTo(ex + er * .7, ey - er * .7); c.lineTo(ex - er * .7, ey + er * .7); c.stroke(); continue; }
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(ex, ey, er, blink ? er * .15 : er, 0, 0, TAU); c.fill(); if (!blink) { c.fillStyle = '#151824'; c.beginPath(); c.arc(ex + ax * er * .38, ey + ay * er * .38, er * .56, 0, TAU); c.fill(); }
      if (s.boss) { c.strokeStyle = K.e; c.lineWidth = cs * .12; c.beginPath(); c.moveTo(ex - dy * q * er - dx * 0, ey - er * 1.1); c.lineTo(ex + dy * q * er * .6, ey - er * .55); c.stroke(); } }
    if (s.boss) hat('crown', x, y - r * .75, cs * .95); else if (s.hat && !dead) hat(s.hat, x, y - r * .7, cs * .8);
    if (s.fx.shield > w.beat) { c.strokeStyle = '#39b3ff'; c.lineWidth = cs * .1; c.globalAlpha = .8; c.beginPath(); c.arc(x, y, r * 1.35, 0, TAU); c.stroke(); }
    if (s.fx.slow > w.beat) { c.fillStyle = 'rgba(150,225,255,.5)'; c.globalAlpha = 1; box(c, x - r * 1.1, y - r * 1.1, r * 2.2, r * 2.2, r * .4); c.fill(); }
    if (s.tag && !dead) { c.globalAlpha = 1; label(s.tag, x, y - r * 1.75, s.id ? '#fff' : '#ffd43b', 12.5 * dpr); }
    c.restore();
  }
  function label(t, x, y, col, size, a = 1) { c.globalAlpha = a; c.font = `700 ${size}px "Site Icons", Rubik, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = 'rgba(8,12,30,.8)'; c.lineWidth = size * .24; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); }
  function hat(h, x, y, u) {
    c.save(); c.translate(x, y); c.scale(u, u); const f = (col, ...p) => { c.fillStyle = col; c.beginPath(); p.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); c.closePath(); c.fill(); }, ball = (col, a, b, r) => { c.fillStyle = col; c.beginPath(); c.arc(a, b, r, 0, TAU); c.fill(); };
    if (h === 'crown') { f('#c98d00', [-.36, .1], [.36, .1], [.36, .02], [-.36, .02]); f('#ffc21a', [-.36, .02], [-.42, -.42], [-.18, -.2], [0, -.52], [.18, -.2], [.42, -.42], [.36, .02]); ball('#ff3d5e', 0, -.16, .07); }
    else if (h === 'cap') { c.fillStyle = '#e5344d'; c.beginPath(); c.arc(0, 0, .36, Math.PI, 0); c.fill(); f('#a01c2e', [-.36, -.03], [.62, -.03], [.62, .08], [-.36, .08]); }
    else if (h === 'party') { f('#35a7ff', [-.28, .06], [0, -.66], [.28, .06]); f('#ffd43b', [-.2, -.14], [.15, -.3], [.2, -.17], [-.25, .02]); ball('#ff4d8d', 0, -.66, .1); }
    else if (h === 'flower') { for (let i = 0; i < 6; i++) ball('#ff8fc4', .18 + Math.cos(i * TAU / 6) * .16, -.12 + Math.sin(i * TAU / 6) * .16, .12); ball('#ffd43b', .18, -.12, .11); }
    else if (h === 'top') { f('#1b1f2e', [-.5, .1], [.5, .1], [.5, 0], [-.5, 0]); f('#262b3e', [-.3, 0], [-.33, -.58], [.33, -.58], [.3, 0]); f('#e5344d', [-.31, -.05], [-.315, -.17], [.315, -.17], [.31, -.05]); }
    else if (h === 'phones') { c.strokeStyle = '#20263a'; c.lineWidth = .11; c.beginPath(); c.arc(0, .2, .5, Math.PI * 1.08, -.08 * Math.PI); c.stroke(); ball('#ff7a1a', -.5, .24, .15); ball('#ff7a1a', .5, .24, .15); }
    else if (h === 'wizard') { f('#5b3fc4', [-.3, .02], [.1, -.8], [.3, .02]); f('#40288f', [-.55, .1], [.55, .1], [.42, -.02], [-.42, -.02]); ball('#ffe27a', .02, -.3, .07); }
    c.restore();
  }

  function apple(x, y, col, r, legs, now) {
    if (legs) { c.strokeStyle = '#5a2b17'; c.lineWidth = cs * .09; c.lineCap = 'round'; for (const q of [-1, 1]) { const u = Math.sin(now / 55 + q) * cs * .1; c.beginPath(); c.moveTo(x + q * r * .45, y + r * .7); c.lineTo(x + q * r * .5 + u, y + r * 1.35); c.stroke(); } }
    c.fillStyle = 'rgba(10,20,20,.2)'; c.beginPath(); c.ellipse(x, y + r * .98, r * .8, r * .25, 0, 0, TAU); c.fill();
    c.fillStyle = mix(col, '#200010', .32); c.beginPath(); c.arc(x, y + r * .1, r, 0, TAU); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(x, y, r * .97, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(x - r * .38, y - r * .38, r * .24, r * .16, -.7, 0, TAU); c.fill(); c.strokeStyle = '#6b3d1c'; c.lineWidth = r * .2; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y - r * .8); c.lineTo(x + r * .1, y - r * 1.25); c.stroke();
    c.fillStyle = '#3c9d2f'; c.beginPath(); c.ellipse(x + r * .48, y - r * 1.1, r * .4, r * .19, -.5, 0, TAU); c.fill();
    if (legs) for (const q of [-1, 1]) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x + q * r * .33, y - r * .05, r * .27, 0, TAU); c.fill(); c.fillStyle = '#1b1022'; c.beginPath(); c.arc(x + q * r * .33, y + r * .02, r * .13, 0, TAU); c.fill(); }
  }
  function food(w, f, beat, now) {
    let x = f.x, y = f.y; if (f.mt !== undefined) { const q = Math.min(1, (beat - f.mt) / (f.run || 2)); x = f.px + (f.x - f.px) * q; y = f.py + (f.y - f.py) * q; } if (f.until && f.until - w.beat < 34 && (now / 130 | 0) % 2) return;
    const X = (x + .5) * cs, Y = (y + .54) * cs, up = Math.min(1, (beat - f.born) / 3), pop = up < 1 ? up * (1.6 - .6 * up) : 1, z = pop * (1 + Math.sin(now / 200 + f.x) * .05);
    if (f.k === 'apple') apple(X, Y, '#ef3e4a', cs * .36 * z, f.run, now); else if (f.k === 'gold') { c.fillStyle = 'rgba(255,214,60,.35)'; c.beginPath(); c.arc(X, Y, cs * (.62 + .06 * Math.sin(now / 120)), 0, TAU); c.fill(); apple(X, Y, '#ffc31f', cs * .4 * z, 0, now); }
    else if (f.k === 'crumb') { c.fillStyle = 'rgba(8,12,30,.35)'; c.beginPath(); c.arc(X, Y + cs * .05, cs * .23 * z, 0, TAU); c.fill(); c.fillStyle = '#ffb648'; c.beginPath(); c.arc(X, Y, cs * .22 * z, 0, TAU); c.fill(); }
    else { const [ic, col] = POWER[f.k], u = cs * .46 * z, hop = Math.sin(now / 260 + f.x) * cs * .05; c.fillStyle = mix(col, '#050a18', .45); box(c, X - u, Y - u + cs * .08, 2 * u, 2 * u, u * .5); c.fill(); c.fillStyle = col; box(c, X - u, Y - u + hop - cs * .03, 2 * u, 2 * u, u * .5); c.fill(); c.font = `${cs * .62 * z}px "Site Icons", Rubik`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText(ic, X, Y + hop - cs * .01); }
  }

  // Sparks, floating words, rings
  const burst = (x, y, col, n = 9, v = 1) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, q = (1.5 + Math.random() * 4) * v; bits.push({ x: x + .5, y: y + .5, vx: Math.cos(a) * q, vy: Math.sin(a) * q, t: 0, life: .35 + Math.random() * .3, col, s: .1 + Math.random() * .12 }); } if (bits.length > 260) bits.splice(0, bits.length - 260); };
  const word = (t, x, y, col = '#fff', big = 1) => { words.push({ t, x: x + .5, y: y + .1, col, big, a: 0 }); if (words.length > 14) words.shift(); };
  const ring = (x, y, col, r = 1.6) => rings.push({ x: x + .5, y: y + .5, col, r, a: 0 }), zap = (x, y, x2, y2) => zaps.push({ x: x + .5, y: y + .5, x2: x2 + .5, y2: y2 + .5, a: 0 });
  const clear = () => { bits = []; words = []; rings = []; zaps = []; shake = 0; cam = null; };

  function frame(w, part, now, o) {
    const dt = Math.min(.05, (now - lastT) / 1000), dark = o.dark, B = BOARDS[o.board] || BOARDS.meadow, big = Math.max(w.W, w.H), beat = w.beat + part; lastT = now;
    const show = o.camera ? Math.max(15, Math.min(big + 2 * M, S / dpr / 22)) : big + 2 * M, old = cs; cs = S / show; view.n = show;
    const key = [w.id, w.ver, o.board, dark, S, cs.toFixed(3), w.W].join(); if (key !== gKey || old !== cs) { paint(w, B, dark); gKey = key; }
    const prog = s => o.still && s.alive && !s.moves ? 1 : Math.max(0, Math.min(1, s.alive ? (beat - s.moved) / s.dur : 1));
    let vx = (w.W - show) / 2, vy = (w.H - show) / 2;
    if (o.camera && show < big + 2 * M) { const s = w.snakes[o.follow || 0], p = s.body[0] && s.body[0].x >= 0 ? pos(s, 0, prog(s)) : [w.W / 2, w.H / 2], d = s.body[0].d, tx = p[0] + .5 + DX[d] * 1.6 * s.alive, ty = p[1] + .5 + DY[d] * 1.6 * s.alive, q = cam ? 1 - Math.exp(-dt * 6) : 1; cam = cam || { x: tx, y: ty }; cam.x += (tx - cam.x) * q; cam.y += (ty - cam.y) * q; vx = Math.max(-M, Math.min(w.W + M - show, cam.x - show / 2)); vy = Math.max(-M, Math.min(w.H + M - show, cam.y - show / 2)); }
    view.x = vx; view.y = vy; let sx = 0, sy = 0; if (shake > 0) { sx = (Math.random() - .5) * shake * cs; sy = (Math.random() - .5) * shake * cs; shake = Math.max(0, shake - dt * 1.6); }
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = dark ? '#0b1020' : '#e8ecf6'; c.fillRect(0, 0, S, S); c.setTransform(1, 0, 0, 1, sx - vx * cs, sy - vy * cs); c.drawImage(ground, -M * cs, -M * cs); c.save();
    if (w.wrap) { c.beginPath(); c.rect(0, 0, w.W * cs, w.H * cs); c.clip(); }
    for (let i = 0; i < w.tiles.length; i++) if (w.tiles[i] >= T.PORTAL) { const X = (i % w.W + .5) * cs, Y = ((i / w.W | 0) + .5) * cs, col = PORTALS[w.tiles[i] - T.PORTAL]; c.fillStyle = 'rgba(8,8,30,.85)'; c.beginPath(); c.arc(X, Y, cs * .5, 0, TAU); c.fill(); c.strokeStyle = col; c.lineWidth = cs * .15; c.lineCap = 'round'; const a = o.calm ? 0 : now / 420; for (let q = 0; q < 3; q++) { c.beginPath(); c.arc(X, Y, cs * .47, a + q * TAU / 3, a + q * TAU / 3 + 1.5); c.stroke(); } c.globalAlpha = .55; c.lineWidth = cs * .09; c.beginPath(); c.arc(X, Y, cs * .22, -a * 1.6, -a * 1.6 + 3.6); c.stroke(); c.globalAlpha = 1; }
    if (w.warn && w.ring !== undefined) { c.fillStyle = `rgba(229,40,60,${.22 + .2 * Math.sin(now / 110)})`; const r = w.ring, n = w.W - 2 * r, m = w.H - 2 * r; c.fillRect(r * cs, r * cs, n * cs, cs); c.fillRect(r * cs, (w.H - 1 - r) * cs, n * cs, cs); c.fillRect(r * cs, (r + 1) * cs, cs, (m - 2) * cs); c.fillRect((w.W - 1 - r) * cs, (r + 1) * cs, cs, (m - 2) * cs); }
    if (w.hole) { c.fillStyle = 'rgba(60,30,10,.55)'; c.beginPath(); c.arc((w.hole.x + .5) * cs, (w.hole.y + .5) * cs, cs * (1 + .25 * Math.sin(now / 70)), 0, TAU); c.fill(); }
    if (o.under) o.under(c, cs, now, box);
    for (const f of w.food) food(w, f, beat, now);
    for (const s of w.snakes) if (!s.alive && s.body.length && w.beat - s.diedAt < 24) snake(w, s, 1, now, o);
    for (let i = w.snakes.length - 1; i >= 0; i--) { const s = w.snakes[i]; if (!s.alive) continue; snake(w, s, prog(s), now, { ...o, look: s.id < 2 }); }
    c.restore();
    bits = bits.filter(p => (p.t += dt) < p.life); for (const p of bits) { const q = 1 - p.t / p.life; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .94; p.vy *= .94; c.globalAlpha = q; c.fillStyle = p.col; const z = p.s * cs * (.5 + q); c.fillRect(p.x * cs - z / 2, p.y * cs - z / 2, z, z); } c.globalAlpha = 1;
    rings = rings.filter(r => (r.a += dt * 2.2) < 1); for (const r of rings) { c.globalAlpha = 1 - r.a; c.strokeStyle = r.col; c.lineWidth = cs * .16; c.beginPath(); c.arc(r.x * cs, r.y * cs, cs * (.4 + r.a * r.r), 0, TAU); c.stroke(); } c.globalAlpha = 1;
    zaps = zaps.filter(z => (z.a += dt * 2.6) < 1); for (const z of zaps) { c.globalAlpha = 1 - z.a; c.strokeStyle = '#ffe14d'; c.lineWidth = cs * .2; c.beginPath(); c.moveTo(z.x * cs, z.y * cs); for (let i = 1; i < 6; i++) c.lineTo((z.x + (z.x2 - z.x) * i / 6 + (Math.random() - .5) * .9) * cs, (z.y + (z.y2 - z.y) * i / 6 + (Math.random() - .5) * .9) * cs); c.lineTo(z.x2 * cs, z.y2 * cs); c.stroke(); } c.globalAlpha = 1;
    if (w.light && !(w.lamp > w.beat) && !o.bright) dim(w, beat, prog, vx, vy);
    words = words.filter(v => (v.a += dt * 1.1) < 1); for (const v of words) label(v.t, v.x * cs, (v.y - v.a * 1.3) * cs, v.col, Math.max(13 * dpr, cs * .8 * v.big), Math.min(1, 2.4 - v.a * 2.4)); c.globalAlpha = 1;
    c.setTransform(1, 0, 0, 1, 0, 0); if (o.hud) o.hud(c, S, dpr, { box, label, SKINS, POWER });
  }
  // Night: a dark sheet with round holes of light (a quarter of the size: cheap, and the edges get soft by themselves)
  function dim(w, beat, prog, vx, vy) {
    const m = mask = mask || document.createElement('canvas'), q = S / 4 | 0; if (m.width !== q) m.width = m.height = q; const x = m.getContext('2d'), u = cs / 4; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, q, q); x.fillStyle = 'rgba(5,8,24,.965)'; x.fillRect(0, 0, q, q); x.globalCompositeOperation = 'destination-out';
    const hole = (X, Y, r, a) => { X = (X + .5 - vx) * u; Y = (Y + .5 - vy) * u; const g = x.createRadialGradient(X, Y, 0, X, Y, r * u); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(.62, `rgba(0,0,0,${a * .9})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.arc(X, Y, r * u, 0, TAU); x.fill(); };
    const s = w.snakes[0], p = pos(s, 0, prog(s)); hole(p[0], p[1], w.light + .8, 1); for (const f of w.food) hole(f.x, f.y, f.k === 'lamp' ? 1.7 : 1.25, .8); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(m, 0, 0, S, S); c.setTransform(1, 0, 0, 1, -vx * cs, -vy * cs);
  }
  // A small picture of a look, for the wardrobe
  function preview(el, skin, hatId, board, dark) { const C = c, z = cs, B = BOARDS[board] || BOARDS.meadow, f = h => dark && !B.always ? mix(h, '#0a1322', .68) : h; c = el.getContext('2d'); cs = el.height / 2.4; for (let y = 0; y < 3; y++) for (let x = 0; x < 6; x++) { c.fillStyle = f((x + y) % 2 ? B.b : B.a); c.fillRect(x * cs, y * cs, cs + 1, cs + 1); } if (skin) { c.save(); c.translate(-cs * .1, cs * .1); snake({ food: [], beat: 0 }, { id: 0, skin, hat: hatId, alive: true, fx: {}, bulge: [], moves: 0, old: null, body: [[3, 1, 1], [2, 1, 1], [1, 1, 1], [0, 1, 1]].map(([x, y, d]) => ({ x, y, d, j: 0 })) }, 1, 1000, { calm: true }); c.restore(); } c = C; cs = z; }
  return { preview, SKINS, BOARDS, POWER, setup, resize, frame, clear, burst, word, ring, zap, hat, mix, shake: v => { shake = Math.max(shake, v); }, cell: e => { const b = cv.getBoundingClientRect(); return [Math.floor((e.clientX - b.left) / b.width * view.n + view.x), Math.floor((e.clientY - b.top) / b.height * view.n + view.y)]; } };
})();
