/* view.js: the camera and everything on the canvas. Only what you can see gets drawn. */
'use strict';
const VIEW = (() => {
  const { K, KIND, RECIPES } = DATA, { L, DX, DY } = SIM, CH = 16, TAU = Math.PI * 2;
  const cam = { x: 80, y: 84, z: 36, to: null };          // middle of the picture (in blocks), pixels per block
  let cv, g, W = 0, H = 0, dpr = 1, sim, shape, ports = [], linked = null, chunks = new Map(), dark = false, busy = 0, fx = [], calm = false;
  const pads = { t: 0, b: 0, l: 0, r: 0 };                // room taken by cards and keys
  // ✏️ EDIT: colors of the land [light, dark]
  const LAND = [['#cfe6b0', '#263047'], ['#c5dfa5', '#2a354e'], ['#a9cc86', '#34415e']];
  const SOIL = ['#a9b98f', '#1e273b'];

  // where a thing is on a block, for every way through it: [x, y] for 0 to 240
  const PATH = new Float32Array(16 * (L + 1) * 2);
  for (let f = 0; f < 4; f++) for (let d = 0; d < 4; d++) for (let p = 0; p <= L; p++) { const q = ART.at(f, d, p / L), i = ((f * 4 + d) * (L + 1) + p) * 2; PATH[i] = q[0] + .5; PATH[i + 1] = q[1] + .5; }

  function init(canvas) { cv = canvas; g = cv.getContext('2d'); new ResizeObserver(size).observe(cv); size(); }
  function size() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const r = cv.getBoundingClientRect(); if (!r.width) return;
    W = cv.width = Math.round(r.width * dpr); H = cv.height = Math.round(r.height * dpr); snap();
  }
  function use(s) { sim = s; linked = null; chunks.clear(); fx = []; }
  const theme = () => { const n = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(), h = n.replace('#', ''), v = h.length < 6 ? h[0] + h[0] : h.slice(0, 2); dark = parseInt(v, 16) < 110; chunks.clear(); };
  const zmin = () => Math.max(9, Math.min(W / dpr / sim.w, H / dpr / sim.h) * .8), zmax = 84;
  function snap() { cam.z = Math.max(4, Math.round(cam.z * dpr)) / dpr; ART.scale(Math.round(cam.z * dpr)); }   // whole pixels = sharp blocks
  const ox = () => Math.round(W / 2 - cam.x * cam.z * dpr), oy = () => Math.round(H / 2 - cam.y * cam.z * dpr);
  const toTile = (px, py) => [(px * dpr - ox()) / (cam.z * dpr), (py * dpr - oy()) / (cam.z * dpr)];
  const toPx = (x, y) => [(ox() + x * cam.z * dpr) / dpr, (oy() + y * cam.z * dpr) / dpr];
  function hold() { const m = 3, vw = W / dpr / cam.z / 2, vh = H / dpr / cam.z / 2; const f = (v, half, n) => n < half * 2 ? n / 2 : Math.max(-m + Math.min(half, n / 2) * .4, Math.min(n + m - Math.min(half, n / 2) * .4, v)); cam.x = f(cam.x, vw, sim.w); cam.y = f(cam.y, vh, sim.h); }
  function pan(dx, dy) { cam.to = null; cam.x -= dx / cam.z; cam.y -= dy / cam.z; hold(); }
  function zoom(f, px, py, done = true) {
    const [x, y] = toTile(px, py);
    cam.to = null; cam.z = Math.max(zmin(), Math.min(zmax, cam.z * f)); busy = done ? 6 : 12;
    cam.x = x - (px - W / dpr / 2) / cam.z; cam.y = y - (py - H / dpr / 2) / cam.z; hold();
  }
  // show a piece of land completely, between the cards
  function fit(x0, y0, x1, y1, big = 60, glide = false) {
    const w = W / dpr - pads.l - pads.r, h = H / dpr - pads.t - pads.b, z = Math.max(zmin(), Math.min(big, w / (x1 - x0), h / (y1 - y0)));
    const to = { x: (x0 + x1) / 2 - (pads.l - pads.r) / 2 / z, y: (y0 + y1) / 2 - (pads.t - pads.b) / 2 / z, z };
    if (glide && !calm) cam.to = to; else { Object.assign(cam, to); snap(); }
  }

  /* ---- the land, kept in tiles of 16 x 16 blocks ---- */
  const hash = (x, y) => { let h = Math.imul(x + 1013, 374761393) ^ Math.imul(y + 577, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  function chunk(cx, cy, R) {
    const p = document.createElement('canvas'); p.width = p.height = CH * R;
    const c = p.getContext('2d'), th = dark ? 1 : 0; ART.use(c);
    c.fillStyle = LAND[0][th]; c.fillRect(0, 0, p.width, p.height); c.scale(R, R); c.translate(-cx * CH, -cy * CH);
    const at = (x, y) => sim.inside(x, y) ? sim.ground[y * sim.w + x] : -1;
    for (let y = cy * CH - 1; y <= cy * CH + CH; y++) for (let x = cx * CH - 1; x <= cx * CH + CH; x++) {
      const v = at(x, y), h = hash(x, y);
      if (v < 0) { c.fillStyle = dark ? '#171e2f' : '#a5c283'; c.fillRect(x, y, 1.02, 1.02); continue; }
      if ((x + y) & 1) { c.fillStyle = LAND[1][th]; c.fillRect(x, y, 1, 1); }
      if (!v) {
        if (h > .965) { ART.dot(x + .5, y + .56, .16, dark ? '#1f2940' : '#9dbd7c'); ART.dot(x + .5, y + .5, .15, ['#f7d154', '#ff9db5', '#fff', '#9db8ff'][h * 997 & 3]); ART.dot(x + .5, y + .5, .06, '#e08a2e'); }
        else if (h > .86) { for (const [a, b] of [[.3, .62], [.45, .5], [.6, .64]]) ART.line([[x + a, y + b], [x + a + (a - .45) * .4, y + b - .22]], LAND[2][th], .07); }
        else if (h > .835) { ART.dot(x + .42, y + .58, .13, dark ? '#46536f' : '#b6bba7'); ART.dot(x + .62, y + .62, .08, dark ? '#46536f' : '#b6bba7'); }
      }
    }
    for (let pass = 0; pass < 2; pass++) for (let y = cy * CH - 2; y <= cy * CH + CH + 1; y++) for (let x = cx * CH - 2; x <= cx * CH + CH + 1; x++) {
      const v = at(x, y); if (v < 1 || v === 10) continue;
      const same = s => at(x + DX[s], y + DY[s]) === v, [r, d, l, u] = [0, 1, 2, 3].map(same), q = .42, h = hash(x, y);
      const rad = [l || u ? 0 : q, r || u ? 0 : q, r || d ? 0 : q, l || d ? 0 : q], grow = pass ? 0 : .14;
      if (v === 9) { if (pass) { ART.key(x + .06, y + .05, .88, .88, .26, dark ? '#5a6684' : '#a9afbd', dark ? '#3b4560' : '#7d8494', .16); ART.dot(x + .35, y + .32, .09, 'rgba(255,255,255,.35)'); } continue; }
      c.fillStyle = v === 7 ? (pass ? dark ? '#22659c' : '#5cbcf2' : dark ? '#3b7fb4' : '#e9dcae') : v === 8 ? (pass ? '#33294b' : dark ? '#4a3d69' : '#7d6da1') : SOIL[th];
      if (!pass || v === 7 || v === 8) { c.beginPath(); c.roundRect(x - grow, y - grow, 1 + grow * 2 + .01, 1 + grow * 2 + .01, rad); c.fill(); }
      if (!pass) continue;
      if (v === 7) { if (h > .6) ART.line([[x + .2, y + .5], [x + .36, y + .42], [x + .52, y + .5], [x + .68, y + .42]], 'rgba(255,255,255,.4)', .06); }
      else if (v === 8) { if (h > .5) { ART.dot(x + .5, y + .5, .16, '#5d4c86'); ART.dot(x + .44, y + .44, .05, '#b9a5ea'); } }
      else { const I = DATA.ITEMS[v]; for (let i = 0; i < 3; i++) { const e = hash(x * 3 + i, y * 7 + i), px = x + .24 + i * .26 + (e - .5) * .14, py = y + (i === 1 ? .28 : .66) + (e - .5) * .22, s = .15 + e * .07; ART.key(px - s, py - s, s * 2, s * 2, s * .55, I.c, I.d, .07); ART.dot(px - s * .35, py - s * .45, s * .28, 'rgba(255,255,255,.5)'); } }
    }
    if (sim.site && cx * CH < BIG.site[0] + 7 && cx * CH + CH > BIG.site[0] && cy * CH < BIG.site[1] + 5 && cy * CH + CH > BIG.site[1]) BIG.floor(c);
    return p;
  }
  function drawLand(X, Y, Z, x0, y0, x1, y1) {
    const want = Math.min(48, Math.max(6, Math.round(Z))); let made = 0;
    for (let cy = Math.floor(y0 / CH); cy <= Math.floor(y1 / CH); cy++) for (let cx = Math.floor(x0 / CH); cx <= Math.floor(x1 / CH); cx++) {
      const k = cx * 1000 + cy; let q = chunks.get(k);
      if (!q || q.R !== want && !busy && made < 2) { q = { R: want, p: chunk(cx, cy, want) }; made++; chunks.delete(k); chunks.set(k, q); if (chunks.size > 60) chunks.delete(chunks.keys().next().value); }
      const a = Math.round(X + cx * CH * Z), b = Math.round(Y + cy * CH * Z);
      g.drawImage(q.p, a, b, Math.round(X + (cx + 1) * CH * Z) - a, Math.round(Y + (cy + 1) * CH * Z) - b);
    }
  }

  // after a change: which belts are corners, where machines have doors
  function relink() {
    if (sim.dirty) sim.link();
    linked = sim.order;
    const { N, kind, dir, nx, machs } = sim, feed = new Uint8Array(N); shape = new Uint8Array(N); ports = [];
    for (let t = 0; t < N; t++) if (kind[t] && kind[t] < 10) for (let s = 0; s < 4; s++) {
      const v = nx[t * 4 + s]; if (v >= 0) feed[v] |= 1 << (s + 2 & 3);
      else if (v < -1 && (kind[t] < 6 || sim.at[t] === null)) ports.push(t % sim.w + DX[s] * .5, (t / sim.w | 0) + DY[s] * .5, s, 0);
    }
    for (const m of machs) for (const q of m.outs) { if (q.to >= 0) feed[q.to] |= 1 << q.side; ports.push(q.u % sim.w - DX[q.s] * .5, (q.u / sim.w | 0) - DY[q.s] * .5, q.s, 1); }
    for (let t = 0; t < N; t++) if (kind[t] && kind[t] < 10) {
      const d = dir[t], back = d + 2 & 3, a = d + 1 & 3, b = d + 3 & 3; let f = back;
      if (!(feed[t] >> back & 1)) { const l = feed[t] >> a & 1, r = feed[t] >> b & 1; if (l !== r) f = l ? a : b; }
      shape[t] = f * 4 + d;
    }
  }

  const spin = (img, x, y, a, s = 1) => { g.save(); g.translate(x, y); g.rotate(a); if (s !== 1) g.scale(s, s); g.drawImage(img, -img.width / 2 * q, -img.height / 2 * q, img.width * q, img.height * q); g.restore(); };
  let q = 1;                                              // how much bigger than the kept pictures we draw (only while zooming)
  const thing = (img, s, id, x, y, w) => g.drawImage(img, id * s, 0, s, s, x - w / 2, y - w / 2, w, w);

  function live(m, x, y, Z, now, img, si) {               // what moves on a machine
    const k = m.k, on = m.st === 0 && !still, t = m.run * .12, wi = si * q;
    if (k === K.DRILL || k === K.BIGDRILL) { const h = m.s / 2 * Z; spin(ART.part('bit'), x + h, y + h - .05 * Z, t, k === K.DRILL ? 1.04 : 1.75); if (Z > 26) thing(img, si, m.item, x + (m.s - .3) * Z, y + .3 * Z, wi * .8); }
    else if (k === K.SMELT || k === K.BURNER) {
      if (m.busy) {
        const f = calm ? .8 : .65 + .3 * Math.sin(now / 160 + m.x) + .1 * Math.sin(now / 47 + m.y);
        g.globalAlpha = f; g.fillStyle = '#ff7a1f'; g.beginPath(); g.roundRect(x + .48 * Z, y + .6 * Z, 1.04 * Z, .66 * Z, .14 * Z); g.fill();
        g.fillStyle = '#ffd25e'; g.beginPath(); g.roundRect(x + .66 * Z, y + .78 * Z, .68 * Z, .4 * Z, .1 * Z); g.fill(); g.globalAlpha = 1;
      }
      if (k === K.SMELT && m.r) thing(img, si, RECIPES[m.r].out, x + Z, y + .94 * Z, wi * 1.25);
      if (m.busy && !calm && Z > 22) for (let i = 0; i < 3; i++) { const u = (now / 1600 + i / 3 + m.x * .37) % 1; g.fillStyle = dark ? `rgba(170,182,210,${.34 * (1 - u)})` : `rgba(90,98,118,${.3 * (1 - u)})`; g.beginPath(); g.arc(x + ((k === K.SMELT ? 1.59 : .38) + Math.sin(u * 4 + i) * .1 + u * .25) * Z, y + (.1 - u * 1.1) * Z, (.12 + u * .24) * Z, 0, TAU); g.fill(); }
    }
    else if (k === K.MAKER) {
      const down = m.busy ? Math.abs(Math.sin(m.pr * Math.PI * 3)) : 0;
      spin(ART.part('cog'), x + .46 * Z, y + .46 * Z, t); spin(ART.part('cog'), x + 1.56 * Z, y + 1.46 * Z, -t, .8);
      if (m.r) large(RECIPES[m.r].out, x + Z, y + .95 * Z, Z * (.96 - down * .08)); else mark('?', x + Z, y + .97 * Z, Z);
    }
    else if (k === K.MIXER) { spin(ART.part('paddle'), x + Z, y + .94 * Z, t); if (m.r) thing(img, si, RECIPES[m.r].out, x + Z, y + .94 * Z, wi * 1.2); else mark('?', x + Z, y + .94 * Z, Z); }
    else if (k === K.BUILDER) {
      const a = m.pr * TAU;
      if (m.r) { g.globalAlpha = m.busy ? .35 + .65 * m.pr : .5; large(RECIPES[m.r].out, x + 1.5 * Z, y + 1.46 * Z, Z * 1.45); g.globalAlpha = 1; } else mark('?', x + 1.5 * Z, y + 1.45 * Z, Z);
      for (const [bx, by, s] of [[.62, .7, 1], [2.38, 2.2, -1]]) {
        const ex = x + (1.5 + s * (-.34 + .22 * Math.cos(a * 3))) * Z, ey = y + (1.45 + s * .3 * Math.sin(a * 2)) * Z, mx = (x + bx * Z + ex) / 2, my = (y + by * Z + ey) / 2 - s * .25 * Z;
        g.lineCap = g.lineJoin = 'round'; for (const [col, w] of [['#b4831b', .2], ['#ffce4a', .13]]) { g.strokeStyle = col; g.lineWidth = w * Z; g.beginPath(); g.moveTo(x + bx * Z, y + by * Z); g.lineTo(mx, my); g.lineTo(ex, ey); g.stroke(); }
        g.fillStyle = '#4a5b85'; g.beginPath(); g.arc(ex, ey, .12 * Z, 0, TAU); g.arc(x + bx * Z, y + by * Z, .16 * Z, 0, TAU); g.fill();
      }
    }
    else if (k === K.PUMP) { const u = .5 + .5 * Math.sin(t * 1.3), r = (.34 + .16 * u) * Z; g.fillStyle = '#1f8378'; g.beginPath(); g.arc(x + Z, y + Z, r * 1.08, 0, TAU); g.fill(); g.fillStyle = '#bff3ea'; g.beginPath(); g.arc(x + Z, y + .94 * Z, r, 0, TAU); g.fill(); thing(img, si, m.item, x + Z, y + .94 * Z, wi * (.9 + .4 * u)); }
    else if (k === K.WHEEL) spin(ART.part('rotor'), x + Z, y + .95 * Z, now / (calm ? 4000 : 900));
    else if (k === K.TURRET) spin(ART.part('gun'), x + Z, y + .92 * Z, m.aim || 0);
    else if (k === K.DRONE) { if (!m.air) MORE.drone(g, x + Z, y + .9 * Z, Z, still ? 0 : now, true); const n = m.inv[0] ? m.inv[1] : m.buf ? m.item : 0; if (n) thing(img, si, n, x + 1.62 * Z, y + 1.5 * Z, wi); g.fillStyle = '#ffce4a'; g.font = `800 ${Math.round(.5 * Z)}px Rubik, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(m.set || 1, x + .38 * Z, y + 1.5 * Z); }
    else if (k === K.STEAM) spin(ART.part('fly'), x + 2.08 * Z, y + 1.68 * Z, t * 2);
    else if (k === K.REACTOR) { g.globalAlpha = m.busy ? .75 + (calm ? 0 : .2 * Math.sin(now / 300)) : .15; g.fillStyle = '#86f05a'; g.beginPath(); g.arc(x + 1.5 * Z, y + 1.42 * Z, .6 * Z, 0, TAU); g.fill(); g.globalAlpha = 1; }
    else if (k === K.BOX) { if (m.buf) { large(m.item, x + Z, y + .9 * Z, Z * .82); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x + .5 * Z, y + 1.42 * Z, Z, .1 * Z); g.fillStyle = '#46b872'; g.fillRect(x + .5 * Z, y + 1.42 * Z, Z * m.buf / SIM.BOXMAX, .1 * Z); } }
    else if (k === K.SOURCE) { if (m.mix) { large(m.set, x + .72 * Z, y + .74 * Z, Z * .8); large(m.mix, x + 1.3 * Z, y + 1.14 * Z, Z * .8); } else large(m.set, x + Z, y + .92 * Z, Z * 1.15); }
    else if (k === K.SINK) { const f = Math.min(1, m.fill / m.need); large(m.set, x + Z, y + .78 * Z, Z * .95); g.fillStyle = '#e3c3a4'; g.beginPath(); g.roundRect(x + .34 * Z, y + 1.3 * Z, 1.32 * Z, .2 * Z, .1 * Z); g.fill(); g.fillStyle = f >= 1 ? '#2fa35c' : '#f28f4b'; g.beginPath(); g.roundRect(x + .34 * Z, y + 1.3 * Z, 1.32 * Z * f, .2 * Z, .1 * Z); g.fill(); }
    if (on && m.pr > 0 && Z > 30 && m.r && k !== K.SOURCE) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + .3 * Z, y + (m.s - .22) * Z, (m.s - .6) * Z, .07 * Z); g.fillStyle = '#fff'; g.fillRect(x + .3 * Z, y + (m.s - .22) * Z, (m.s - .6) * Z * m.pr, .07 * Z); }
  }
  const large = (id, x, y, w) => g.drawImage(ART.big(id), x - w / 2, y - w / 2, w, w);
  const mark = (s, x, y, Z) => { g.fillStyle = '#345cba'; g.font = `800 ${Math.round(Z * .7)}px Rubik, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); };
  let still = false;

  /* ---- one picture. a = how far we are between two steps (0 to 1), o = extras from the game ---- */
  function draw(a, now, o) {
    if (!W) return;
    calm = GS.calm(); still = o.paused;
    if (cam.to) { const t = cam.to; for (const k of ['x', 'y']) cam[k] += (t[k] - cam[k]) * .14; cam.z += (t.z - cam.z) * .14; busy = 3; if (Math.abs(t.x - cam.x) + Math.abs(t.y - cam.y) < .02 && Math.abs(t.z - cam.z) < .1) { Object.assign(cam, { x: t.x, y: t.y, z: t.z, to: null }); snap(); } }
    else if (busy && !--busy) snap();
    if (sim.dirty || linked !== sim.order) relink();
    const Z = cam.z * dpr, X = ox(), Y = oy(), w = sim.w, { kind, n, n2, it, ps, mv, fr, dir } = sim;
    q = Z / ART.size;
    const x0 = Math.max(0, Math.floor(-X / Z)), y0 = Math.max(0, Math.floor(-Y / Z)), x1 = Math.min(w - 1, Math.floor((W - X) / Z)), y1 = Math.min(sim.h - 1, Math.floor((H - Y) / Z));
    drawLand(X, Y, Z, Math.floor(-X / Z), Math.floor(-Y / Z), Math.floor((W - X) / Z), Math.floor((H - Y) / Z));
    if (o.grid) { g.strokeStyle = dark ? 'rgba(255,255,255,.09)' : 'rgba(40,60,20,.11)'; g.lineWidth = Math.max(1, dpr); g.beginPath(); for (let x = x0; x <= x1 + 1; x++) { g.moveTo(X + x * Z, Y + y0 * Z); g.lineTo(X + x * Z, Y + (y1 + 1) * Z); } for (let y = y0; y <= y1 + 1; y++) { g.moveTo(X + x0 * Z, Y + y * Z); g.lineTo(X + (x1 + 1) * Z, Y + y * Z); } g.stroke(); }

    // belts, then things on them, then what covers them
    const S = ART.size, belts = ART.belts(dark), img = ART.things(), si = img.height, sz = si * q, PH = ART.PH, go = still ? 0 : 1, ph = Math.floor(((sim.tick + a * go) * SIM.SPEED[sim.up.belt] / 120 % 1) * PH), cover = [];
    const skip = new Uint8Array(x1 - x0 + 5), run = (t, s, d) => { const sh = shape[t], j = n[t] && !mv[t * 4]; for (let i = 1; i < 4; i++) { const u = t + s * i; if (kind[u] !== K.BELT || shape[u] !== sh || !(n[u] && !mv[u * 4]) !== !j) return false; } return true; };
    for (let y = y0; y <= y1; y++) for (let x = x0, t = y * w + x0; x <= x1; x++, t++) {
      if (skip[x - x0]) { skip[x - x0]--; continue; }
      const k = kind[t]; if (!k || k >= 10) continue;
      if (k === K.BELT) {
        const d = dir[t]; if (shape[t] === (d + 2 & 3) * 4 + d && (d & 1 ? y + 3 <= y1 && run(t, w) : x + 3 <= x1 && run(t, 1))) {
          g.drawImage(ART.four(dark, d, n[t] && !mv[t * 4] ? 0 : ph), X + x * Z, Y + y * Z, d & 1 ? Z : 4 * Z, d & 1 ? 4 * Z : Z);
          if (d & 1) skip[x - x0] = 3; else { x += 3; t += 3; } continue;
        }
      }
      const px = X + x * Z, py = Y + y * Z;
      if (k === K.SPLIT || k === K.FILTER) { cover.push(t); continue; }
      if (k === K.CROSS) { g.drawImage(ART.small(k, 0), px, py, Z, Z); continue; }
      g.drawImage(belts, (n[t] && !mv[t * 4] ? 0 : ph) * S, shape[t] * S, S, S, px, py, Z, Z);
      if (k !== K.BELT) cover.push(t);
    }
    const tiny = Z < 15, small = Math.max(2, Z * .45 | 0);
    for (let y = y0; y <= y1; y++) for (let x = x0, t = y * w + x0; x <= x1; x++, t++) {
      const k = kind[t]; if (!k || k >= 10 || k === K.SPLIT || k === K.FILTER) continue;
      if (!tiny && k === K.BELT && n[t] === 2) {
        const b = t * 4, d = dir[t], f = d + 2 & 3;
        if (it[b] === it[b + 1] && fr[b] === f && fr[b + 1] === f && ps[b] - ps[b + 1] === 120 && mv[b] === mv[b + 1]) {
          const u = (ps[b + 1] - (1 - a) * mv[b] * go) / L - .5, v = u + .5, i = ART.pair(it[b], d & 1), e = d < 2 ? u : -v, px = X + (x + .5 + (d & 1 ? 0 : e)) * Z, py = Y + (y + .5 + (d & 1 ? e : 0)) * Z;
          g.drawImage(i, px - sz / 2 + .5 | 0, py - sz / 2 + .5 | 0, i.width * q, i.height * q); continue;
        }
      }
      for (let l = 0; l < 2; l++) {
        const c = l ? k === K.CROSS ? n2[t] : 0 : n[t];
        for (let j = 0, b = t * 4 + l * 2; j < c; j++, b++) {
          const p = ps[b] - (1 - a) * mv[b] * go, f = fr[b], d = k === K.CROSS ? f + 2 & 3 : dir[t];
          if (k === K.TIN && p > 110 || k === K.TOUT && p < 120) continue;
          let u, v;
          if (p < 0) { u = .5 + DX[f] * (.5 - p / L); v = .5 + DY[f] * (.5 - p / L); }
          else { const i = ((f * 4 + d) * (L + 1) + (p | 0)) * 2; u = PATH[i]; v = PATH[i + 1]; }
          const px = X + (x + u) * Z, py = Y + (y + v) * Z;
          if (tiny) { g.fillStyle = DATA.ITEMS[it[b]].c; g.fillRect(px - Z * .2 | 0, py - Z * .2 | 0, small, small); }
          else g.drawImage(img, it[b] * si, 0, si, si, px - sz / 2 + .5 | 0, py - sz / 2 + .5 | 0, sz, sz);
        }
      }
    }
    for (const t of cover) { const x = X + t % w * Z, y = Y + (t / w | 0) * Z, k = kind[t]; g.drawImage(ART.small(k, dir[t]), x, y, Z, Z); if (k === K.FILTER) { if (sim.set[t]) thing(img, si, sim.set[t], x + Z / 2, y + .42 * Z, sz * .95); else if (Z > 20) mark('?', x + Z / 2, y + .46 * Z, Z * .7); if (BUILD.stuck(sim, t)) { const r = Math.max(8 * dpr, .3 * Z); g.fillStyle = '#e5383b'; g.beginPath(); g.arc(x + .95 * Z, y + .05 * Z, r, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.font = `800 ${Math.round(r * 1.5)}px Rubik, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', x + .95 * Z, y + .05 * Z + r * .08); } } }
    for (const m of sim.machs) {
      if (m.x > x1 || m.y > y1 + 1 || m.x + m.s < x0 || m.y + m.s < y0) continue;
      const x = X + m.x * Z, y = Y + m.y * Z, p = ART.machine(m.k);
      g.drawImage(p, x, y, p.width * q, p.height * q);
      if (m.k === K.HUB) { if (o.hub) o.hub(g, x, y, Z); } else if (Z > 11) live(m, x, y, Z, now + a, img, si);
    }
    if (Z > 18) for (let i = 0; i < ports.length; i += 4) {   // doors: yellow arrow = comes out here
      const px = X + (ports[i] + .5) * Z, py = Y + (ports[i + 1] + .5) * Z; if (px < -Z || py < -Z || px > W + Z || py > H + Z) continue;
      g.drawImage(ART.door(ports[i + 2], ports[i + 3]), px - Z / 2 | 0, py - Z / 2 | 0, Z, Z);
    }
    if (o.above) o.above(g, X, Y, Z, a);
    MORE.draw(g, X, Y, Z, sim, a, now, calm);

    // small bubbles say what's missing
    if (Z > 14) for (const m of sim.machs) {
      const bad = m.st === 1 && (m.r || m.k === K.SMELT || m.k === K.TURRET) || m.st === 3 || m.st === 4 || m.st === 6;
      m.still = bad ? (m.still || 0) + (still ? 0 : 1) : 0;
      if (m.still < (m.st === 1 ? 110 : 70) || m.x > x1 || m.y > y1 || m.x + m.s < x0 || m.y + m.s < y0) continue;
      const r = Math.max(9 * dpr, .36 * Z), x = X + (m.x + m.s / 2) * Z, y = Y + (m.y - .1) * Z - (calm ? 0 : Math.abs(Math.sin(now / 420 + m.x)) * .1 * Z);
      g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.arc(x, y + r * .16, r, 0, TAU); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.moveTo(x - r * .3, y + r * .85); g.lineTo(x + r * .3, y + r * .85); g.lineTo(x, y + r * 1.35); g.fill();
      if (m.st === 1 && m.bad && sim.tick - m.badT < 40) { thing(img, si, m.bad, x, y, r * 1.35); g.strokeStyle = '#e5383b'; g.lineWidth = r * .24; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - r * .6, y + r * .6); g.lineTo(x + r * .6, y - r * .6); g.stroke(); }   // a wrong thing waits at the door
      else if (m.st === 1 && m.miss) thing(img, si, m.miss, x, y, r * 1.35);
      else if (m.st === 3) { ART.use(g); g.save(); g.translate(x, y); g.scale(r, r); ART.poly([[.15, -.7], [-.4, .15], [-.02, .15], [-.15, .7], [.4, -.15], [.02, -.15]], '#e65f5f'); g.restore(); }
      else { g.fillStyle = m.st === 6 ? '#e65f5f' : '#345cba'; g.font = `800 ${Math.round(r * 1.4)}px Rubik, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(m.st === 6 ? '!' : '?', x, y + r * .08); }
    }
    ghost(o, X, Y, Z, now);
    fx = fx.filter(p => {
      const u = (now - p.t0) / p.d; if (u >= 1 || u < 0) return u < 0;
      const x = X + (p.x + (p.x2 - p.x) * u) * Z, y = Y + (p.y + (p.y2 - p.y) * u - (p.up || 0) * Math.sin(u * Math.PI)) * Z;
      g.globalAlpha = 1 - u * u;
      if (p.item) thing(img, si, p.item, x, y, sz * (p.s || 1) * (1 - u * .5));
      else if (p.text) { g.font = `800 ${Math.round(.55 * Z)}px Rubik, sans-serif`; g.textAlign = 'center'; g.lineWidth = .14 * Z; g.strokeStyle = 'rgba(20,26,40,.75)'; g.strokeText(p.text, x, y); g.fillStyle = '#fff'; g.fillText(p.text, x, y); }
      else { g.fillStyle = p.c; const r = p.r * Z * (1 - u * .6); g.fillRect(x - r, y - r, r * 2, r * 2); }
      g.globalAlpha = 1; return true;
    });
  }

  // the plan while you drag, the marked block, the chosen machine, the tip hand
  function ghost(o, X, Y, Z, now) {
    const frame = (x, y, w, h, col, wd = .08) => { g.strokeStyle = col; g.lineWidth = Math.max(2 * dpr, wd * Z); g.beginPath(); g.roundRect(X + x * Z, Y + y * Z, w * Z, h * Z, .2 * Z); g.stroke(); };
    if (o.adds) {
      const map = new Map(o.adds.map(p => [p.y * 1000 + p.x, p]));
      for (const p of o.adds) {
        const s = KIND[p.k].s, x = X + p.x * Z, y = Y + p.y * Z; g.globalAlpha = p.bad ? .45 : .82;
        if (p.k === K.BELT) { const b = [p.d + 2 & 3, p.d + 1 & 3, p.d + 3 & 3].find(f => { const u = map.get((p.y + DY[f]) * 1000 + p.x + DX[f]); return u && u.k < 10 && u.d === (f + 2 & 3); }), f = b === undefined ? p.d + 2 & 3 : b; g.drawImage(ART.belts(dark), 0, (f * 4 + p.d) * ART.size, ART.size, ART.size, x, y, Z, Z); }
        else if (s === 1 && p.k < 10) g.drawImage(ART.small(p.k, p.d), x, y, Z, Z);
        else { const i = ART.machine(p.k); g.drawImage(i, x, y, i.width * q, i.height * q); if (RECIPES[p.set] && RECIPES[p.set].by === p.k) { const t = ART.things(); thing(t, t.height, RECIPES[p.set].out, x + s * Z / 2, y + s * Z * .47, t.height * q * 1.6); } }
        g.globalAlpha = .4; g.fillStyle = p.bad ? '#e5383b' : '#3ecf7a'; g.beginPath(); g.roundRect(x, y, s * Z, s * Z, .2 * Z); g.fill(); g.globalAlpha = 1;
        if (p.bad || s > 1) frame(p.x, p.y, s, s, p.bad ? '#e5383b' : '#1f9d57', .06);
      }
    }
    if (o.dels) for (const d of o.dels) { g.fillStyle = 'rgba(229,56,59,.42)'; g.beginPath(); g.roundRect(X + d[0] * Z, Y + d[1] * Z, (d[2] || 1) * Z, (d[2] || 1) * Z, .2 * Z); g.fill(); }
    if (o.box) { const [a, b, c, d] = o.box; g.fillStyle = o.boxRed ? 'rgba(229,56,59,.16)' : 'rgba(91,141,245,.2)'; g.fillRect(X + a * Z, Y + b * Z, (c - a) * Z, (d - b) * Z); frame(a, b, c - a, d - b, o.boxRed ? '#e5383b' : '#5b8df5'); }
    if (o.pick) { const m = o.pick; frame(m.x - .06, m.y - .06, (m.s || 1) + .12, (m.s || 1) + .12, '#fff', .12); frame(m.x - .06, m.y - .06, (m.s || 1) + .12, (m.s || 1) + .12, '#5b8df5', .06); }
    if (o.cursor) frame(o.cursor[0], o.cursor[1], 1, 1, dark ? '#fff' : '#26304a', .07);
    if (o.tip) {                                          // a hand shows the next step on the land
      const T = o.tip, u = calm ? .5 : now / 1900 % 1, e = Math.min(1, Math.max(0, u * 1.5 - .15)), s = e * e * (3 - 2 * e);
      const beat = calm ? 0 : .07 * Math.sin(now / 260);
      for (const b of [T.from, T.to]) if (b) { g.globalAlpha = .9; frame(b[0] - beat, b[1] - beat, b[2] + beat * 2, b[2] + beat * 2, '#ffce4a', .12); g.globalAlpha = 1; }
      if (T.hand) { const h = T.hand, a = h[0], b = h[1] || h[0], x = X + (a[0] + (b[0] - a[0]) * s) * Z, y = Y + (a[1] + (b[1] - a[1]) * s) * Z, r = Math.max(26 * dpr, .9 * Z); if (h[1]) { g.strokeStyle = 'rgba(255,206,74,.75)'; g.lineWidth = .2 * Z; g.lineCap = 'round'; g.beginPath(); g.moveTo(X + a[0] * Z, Y + a[1] * Z); g.lineTo(x, y); g.stroke(); } hand(x, y + (h[1] ? 0 : beat * Z * 2), r); }
    }
  }
  function hand(x, y, r) {
    g.save(); g.translate(x, y); g.scale(r, r); g.rotate(-.25); g.lineJoin = 'round';
    const f = () => { g.beginPath(); g.roundRect(-.15, 0, .3, .8, .15); g.roundRect(-.15, .5, .82, .72, .24); g.roundRect(.12, .38, .24, .5, .12); g.roundRect(.34, .42, .24, .5, .12); g.roundRect(-.4, .56, .4, .26, .13); };
    f(); g.strokeStyle = '#26304a'; g.lineWidth = .16; g.stroke(); f(); g.fillStyle = '#fff'; g.fill(); g.restore();
  }
  function puff(x, y, s, col) { if (calm) return; const t0 = performance.now(); for (let i = 0; i < 7 + s * 2; i++) { const a = i / (7 + s * 2) * TAU; fx.push({ t0, d: 330 + i % 3 * 60, x: x + Math.cos(a) * s * .45, y: y + Math.sin(a) * s * .45, x2: x + Math.cos(a) * s * .95, y2: y + Math.sin(a) * s * .95, r: .1, c: col }); } }
  return { init, use, theme, draw, pan, zoom, fit, toTile, toPx, snap, puff, add: p => { if (fx.length < 160) fx.push(p); }, cam, pads, get w() { return W / dpr; }, get h() { return H / dpr; }, get dark() { return dark; }, relink: () => { linked = null; } };
})();
