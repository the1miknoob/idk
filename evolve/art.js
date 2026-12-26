'use strict';
/* Everything that is drawn in the first mode: sky, ground, signs and the block creatures. */
const Art = (() => {
  // ✏️ EDIT: the colors of the world, by day (light) and by night (dark)
  const DAY = { sky: '#cfe8ff', cloud: '#ffffff', hill: '#b5d6f2', hill2: '#9fcbe6', grass: '#62c15b', grass2: '#48a34a', dirt: '#c39869', dirt2: '#b08658', stone: '#a9b4c8', stone2: '#929eb5', ice: '#d8f4ff', ice2: '#9adcf5', pit: '#8d6a45', sign: '#ffffff', signText: '#27304a', post: '#8a6a48', ghost: 'L', water: '#7cc7f2', water2: '#69b8e8', deep: '#58a8dd' };
  const NIGHT = { sky: '#1b2440', cloud: '#2a3659', hill: '#243154', hill2: '#2b3c63', grass: '#3f9a4d', grass2: '#2c7a3d', dirt: '#5d4737', dirt2: '#523d2f', stone: '#5a6684', stone2: '#4b5672', ice: '#8fcbe4', ice2: '#5b9fc0', pit: '#33261d', sign: '#e8ecfa', signText: '#27304a', post: '#7a6049', ghost: 'D', water: '#1f4a78', water2: '#1b426d', deep: '#17395f' };
  let P = DAY, dark = false; const cols = {};
  const theme = d => { dark = d; P = d ? NIGHT : DAY; };
  const hue = f => (f * 137.508 + 8) % 360;
  const col = f => cols[f] || (cols[f] = { a: `hsl(${hue(f)} 78% 60%)`, e: `hsl(${hue(f)} 62% 41%)`, f: `hsl(${hue(f)} 56% 47%)`, fe: `hsl(${hue(f)} 56% 33%)`, L: `hsl(${hue(f)} 46% 79%)`, L2: `hsl(${hue(f)} 36% 71%)`, D: `hsl(${hue(f)} 30% 36%)`, D2: `hsl(${hue(f)} 28% 29%)` });
  const hash = (a, b) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const rr = (c, x, y, w, h, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else { r = Math.min(r, w / 2, h / 2); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); } };
  const blk = (c, x, y, w, h, r, f) => { c.fillStyle = f; rr(c, x, y, w, h, r); c.fill(); };

  /* v = {S: pixels per meter, x: meters at the left edge, y: meters at the bottom edge, W, H} */
  function scene(c, v, gr, time) {
    const { S, W, H } = v, X = x => (x - v.x) * S, Y = y => H - (y - v.y) * S; c.setTransform(1, 0, 0, 1, 0, 0);
    if (gr.water) {                                            // under water: stripes of light and bubbles
      c.fillStyle = P.water; c.fillRect(0, 0, W, H); const st = S * 1.1, off = -((v.y * S) % st);
      for (let i = -1; i * st < H + st; i++) { c.fillStyle = i & 1 ? P.water2 : P.deep; c.globalAlpha = 0.5; c.fillRect(0, H - off - i * st * 2, W, st); } c.globalAlpha = 1;
      const a = Math.floor(v.x * 0.8) - 1; c.fillStyle = 'rgba(255,255,255,.28)'; for (let i = a; i < a + W / S * 0.8 + 3; i++) for (let j = 0; j < 3; j++) { const z = 0.05 + hash(i, j) * 0.08, y = ((hash(i, j + 9) * 6 + time * (0.25 + z * 2)) % 6) - 3; rr(c, X(i / 0.8 + hash(j, i)), Y(v.y + H / S / 2 + y * H / S / 5), z * S, z * S, z * S * 0.3); c.fill(); }
      return;
    }
    c.fillStyle = P.sky; c.fillRect(0, 0, W, H);
    const u = Math.min(S, H / 3);                              // hills and clouds far away move slower
    for (let i = Math.floor(v.x * 0.12 - 1); i < v.x * 0.12 + W / u + 2; i++) { const h = hash(i, 5); if (h > 0.55) continue; const x = (i - v.x * 0.12) * u + h * u * 0.5, y = H * (0.1 + hash(i, 6) * 0.25), z = u * (0.18 + h * 0.3); c.fillStyle = P.cloud; rr(c, x, y, z * 2.6, z * 0.7, z * 0.22); c.fill(); rr(c, x + z * 0.5, y - z * 0.4, z * 1.2, z * 0.8, z * 0.22); c.fill(); }
    const base = Y(0) + u * 0.1; for (let l = 0; l < 2; l++) { const k = l ? 0.4 : 0.22, w = u * (l ? 0.62 : 0.85); c.fillStyle = l ? P.hill2 : P.hill; for (let i = Math.floor(v.x * k * S / w) - 1; i < (v.x * k * S + W) / w + 1; i++) { const h = (l ? 0.25 : 0.55) + hash(i, 20 + l) * (l ? 0.5 : 0.75); rr(c, i * w - v.x * k * S, base - h * u - (l ? 0 : u * 0.25), w + 1, h * u + u, u * 0.1); c.fill(); } }
    // the ground
    const xr = v.x + W / S + 0.5; let i0 = gr.first[Phys.clamp(Math.floor((v.x + 13.5) * 4), 0, 719)]; const stone = gr.kind === 'stairs';
    c.beginPath(); c.moveTo(X(Math.max(v.x - 0.5, gr.X[i0])), H + 9); let i = i0; for (; i <= gr.n && gr.X[i] < xr + 3; i++) c.lineTo(X(gr.X[i]), Y(gr.Y[i])); c.lineTo(X(gr.X[Math.min(gr.n, i)]), H + 9); c.closePath(); c.fillStyle = stone ? P.stone : gr.kind === 'ice' ? P.ice2 : P.dirt; c.fill();
    c.save(); c.clip(); const q = 0.42; c.fillStyle = stone ? P.stone2 : gr.kind === 'ice' ? P.ice : P.dirt2;                                // a few darker blocks in it
    for (let a = Math.floor(v.x / q) - 1; a < xr / q; a++) for (let b = Math.floor(v.y / q) - 1; b < (v.y + H / S) / q; b++) if (hash(a, b) < 0.24) { rr(c, X(a * q) + 0.04 * S, Y(b * q + q) + 0.04 * S, (q - 0.08) * S, (q - 0.08) * S, 0.07 * S); c.fill(); }
    const line = (w, d, f) => { c.lineWidth = w * S; c.lineJoin = 'round'; for (let j = i0; j < Math.min(gr.n, i); j++) { const icy = gr.F[j] < 0.5, deep = gr.Y[j] < -2 && gr.Y[j + 1] < -2; if (gr.X[j + 1] - gr.X[j] < 0.03 && !stone) continue; c.strokeStyle = deep ? P.pit : icy ? (d ? P.ice2 : P.ice) : stone ? (d ? P.stone2 : P.sign) : f; c.globalAlpha = stone && !d ? 0.45 : 1; c.beginPath(); c.moveTo(X(gr.X[j]) - 1, Y(gr.Y[j]) + d * S); c.lineTo(X(gr.X[j + 1]) + 1, Y(gr.Y[j + 1]) + d * S); c.stroke(); } c.globalAlpha = 1; };
    line(0.2, 0.06, P.grass2); line(0.17, 0, P.grass); c.restore();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let m = Math.max(0, Math.ceil(v.x / 5) * 5); m < xr; m += 5) { const y = Phys.heightAt(gr, m); if (y < -1) continue; const x = X(m), z = Math.min(S, 130); blk(c, x - 0.025 * z, Y(y) - 0.52 * z, 0.05 * z, 0.52 * z, 0, P.post); blk(c, x - 0.24 * z, Y(y) - 0.74 * z, 0.48 * z, 0.27 * z, 0.06 * z, P.sign); c.fillStyle = P.signText; c.font = `700 ${0.16 * z}px Rubik, sans-serif`; c.fillText(m ? m + ' m' : 'Start', x, Y(y) - 0.6 * z); }
  }
  function flag(c, v, x, y, text) {                            // the golden flag: the record so far
    const X = (x - v.x) * v.S, Y = v.H - (y - v.y) * v.S, z = Math.min(v.S, 130); c.setTransform(1, 0, 0, 1, 0, 0);
    blk(c, X - 0.02 * z, Y - 1.02 * z, 0.045 * z, 1.02 * z, 0, P.post); blk(c, X, Y - 1.02 * z + 0.03 * z, 0.62 * z, 0.27 * z, 0.05 * z, '#c98a00'); blk(c, X, Y - 1.02 * z, 0.62 * z, 0.27 * z, 0.05 * z, '#ffc933');
    c.fillStyle = '#4a3300'; c.font = `700 ${0.15 * z}px Rubik, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, X + 0.31 * z, Y - 0.88 * z);
  }
  /* one creature. o = {fam, lead, blink, down (its try is over), crown, bright} */
  function walker(c, w, v, o) {
    const { S, H } = v, k = col(o.fam), full = o.lead || o.bright, P0 = w.P, g = P.ghost, near = full ? k.a : k[g], far = full ? k.f : k[g + '2'];
    const x0 = (w.px[0] - v.x) * S; if (x0 < -2 * S || x0 > v.W + 2 * S) return;
    const part = (i, f, dy) => { const L = (w.L[i] + w.W[i]) * S, W = w.W[i] * S; c.setTransform(w.c[i], -w.s[i], w.s[i], w.c[i], (w.px[i] - v.x) * S, H - (w.py[i] - v.y) * S + dy); blk(c, -L / 2, -W / 2, L, W, w.W[i] >= 0.28 ? W * 0.3 : W / 2, f); };
    const body = w.bodyDef, e = 0.04 * S, box = i => { if (i < P0) return; const z = w.W[i] * S; c.setTransform(w.c[i], -w.s[i], w.s[i], w.c[i], (w.px[i] - v.x) * S, H - (w.py[i] - v.y) * S); if (i === w.ball) { c.fillStyle = full ? '#c23b2e' : '#b9a39f'; c.beginPath(); c.arc(0, 0, z / 2, 0, 7); c.fill(); c.fillStyle = full ? '#ff6a55' : '#d8c4c0'; c.beginPath(); c.arc(0, -z * 0.05, z * 0.44, 0, 7); c.fill(); } else { blk(c, -z / 2, -z / 2, z, z, z * 0.12, full ? '#8a5a2c' : P.dirt2); blk(c, -z / 2, -z / 2, z, z * 0.9, z * 0.12, full ? '#d39a5a' : P.dirt); c.fillStyle = full ? '#a8733c' : P.dirt2; c.fillRect(-z / 2, -z * 0.12, z, z * 0.16); } };
    for (let i = 1; i < P0; i++) if (body[i].far) { if (full) part(i, k.fe, e); part(i, far, 0); }
    if (full) part(0, k.e, e); part(0, near, 0);
    if (!o.tiny || full) face(c, w, v, o, full);
    for (let i = 1; i < P0; i++) if (!body[i].far) { if (full) part(i, k.e, e); part(i, near, 0); }
    if (o.lead) for (let i = 1; i < P0; i++) {                 // muscles: the one that pulls is thick and red
      if (body[i].far) continue; const p = w.par[i], jx = w.px[p] + w.rax[i], jy = w.py[p] + w.ray[i], f = Phys.clamp(w.jm[i] / (w.tq[i] / 240 + 1e-9), -1, 1), l = Math.min(0.2, w.L[i] * 0.55), pl = p ? Math.min(0.16, w.L[p] * 0.4) : 0.13;
      let ux = p ? -w.c[p] : w.px[0] - jx, uy = p ? -w.s[p] : w.py[0] - jy; const q = 1 / (Math.sqrt(ux * ux + uy * uy) + 1e-6); ux *= q; uy *= q; if (w.par[i] === p && body[i].p !== 0 && w.ax[i] < 0) { ux = -ux; uy = -uy; }
      for (const sd of [-1, 1]) { const pull = Math.max(0, -f * sd), a = 0.32 * w.W[i]; c.setTransform(1, 0, 0, 1, 0, 0); c.lineCap = 'round'; c.lineWidth = (0.022 + 0.035 * pull) * S; c.strokeStyle = pull > 0.15 ? '#ff4d5e' : '#ffb3ba'; c.beginPath(); c.moveTo((jx + ux * pl - v.x) * S, H - (jy + uy * pl - v.y) * S); c.lineTo((jx + w.c[i] * l + w.s[i] * a * sd - v.x) * S, H - (jy + w.s[i] * l - w.c[i] * a * sd - v.y) * S); c.stroke(); }
      c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc((jx - v.x) * S, H - (jy - v.y) * S, 0.03 * S, 0, 7); c.fill();
    }
    for (let i = P0; i < w.n; i++) box(i);
    if (o.crown) { const z = 0.3 * S, x = (w.px[0] - v.x) * S, y = H - (w.py[0] - v.y) * S - (w.W[0] * 0.5 + 0.35 + (Math.abs(w.s[0]) > 0.7 ? w.L[0] / 2 : 0)) * S; c.setTransform(1, 0, 0, 1, x, y); c.fillStyle = '#ffc933'; c.beginPath(); c.moveTo(-z / 2, z * 0.35); c.lineTo(-z / 2, -z * 0.3); c.lineTo(-z / 4, 0); c.lineTo(0, -z * 0.42); c.lineTo(z / 4, 0); c.lineTo(z / 2, -z * 0.3); c.lineTo(z / 2, z * 0.35); c.closePath(); c.fill(); c.fillStyle = '#c98a00'; c.fillRect(-z / 2, z * 0.22, z, z * 0.13); }
  }
  function face(c, w, v, o, full) {
    const b = w.bodyDef[0], up = Math.abs(b.y2 - b.y1) > Math.abs(b.x2 - b.x1), S = v.S, W = w.W[0], L = w.L[0], z = Math.min(0.13, W * 0.3) * S; c.setTransform(w.c[0], -w.s[0], w.s[0], w.c[0], (w.px[0] - v.x) * S, v.H - (w.py[0] - v.y) * S);
    for (let i = 0; i < 2; i++) {                              // two eyes at the front end
      const a = up ? (L / 2 - 0.02) * S : (L / 2 + 0.02) * S - i * z * 1.45, d = up ? (W * 0.22) * S - i * z * 1.45 : -W * 0.14 * S, x = up ? a - z / 2 : a - z / 2, y = up ? d - z / 2 : d - z / 2;
      if (o.down || o.blink) { c.fillStyle = full ? 'rgba(20,24,44,.8)' : 'rgba(20,24,44,.4)'; if (up) c.fillRect(x + z * 0.4, y, z * 0.22, z); else c.fillRect(x, y + z * 0.4, z, z * 0.22); continue; }
      blk(c, x, y, z, z, z * 0.3, full ? '#fff' : 'rgba(255,255,255,.75)'); const p = z * 0.5; blk(c, x + (up ? z * 0.28 : z * 0.45), y + (up ? z * 0.45 : z * 0.28), p, p, p * 0.3, full ? '#151b30' : 'rgba(21,27,48,.7)');
    }
  }
  /* a small still picture of a creature (for lists): fits the body into w × h */
  function still(canvas, body, genome, fam, step) {
    const d = Math.min(2, devicePixelRatio || 1), r = canvas.getBoundingClientRect(), W = canvas.width = Math.round((r.width || canvas.clientWidth || 72) * d), H = canvas.height = Math.round((r.height || 54) * d), c = canvas.getContext('2d');
    const w = new Phys.Walker(body, genome, { goal: 'walk', ground: 'flat', grav: 1 }); w.bodyDef = body; for (let i = 0; i < (step || 0); i++) w.step(); let x1 = 9, x2 = -9, y1 = 9, y2 = -9;
    for (let i = 0; i < w.P; i++) { const e = (w.L[i] + w.W[i]) / 2, ex = Math.abs(w.c[i]) * e + 0.05, ey = Math.abs(w.s[i]) * e + w.W[i] * 0.3; x1 = Math.min(x1, w.px[i] - ex); x2 = Math.max(x2, w.px[i] + ex); y1 = Math.min(y1, w.py[i] - ey); y2 = Math.max(y2, w.py[i] + ey); }
    const S = Math.min(W / (x2 - x1 + 0.12), H / (y2 - y1 + 0.16)), v = { S, x: (x1 + x2) / 2 - W / S / 2, y: (y1 + y2) / 2 - H / S / 2 - 0.02, W, H }; c.clearRect(0, 0, W, H); walker(c, w, v, { fam: fam || 0, bright: true }); c.setTransform(1, 0, 0, 1, 0, 0);
  }
  return { scene, flag, walker, still, theme, col, hue, blk, rr, hash, get P() { return P; }, get dark() { return dark; } };
})();
