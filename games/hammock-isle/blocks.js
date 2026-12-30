'use strict';
/* Hammock Isle: the drawing of blocks. A model is a list of boxes; it is drawn once into a little picture (sprite) and then only copied.
   Also in here: how fish, insects, food and the neighbors are put together from blocks. */
(function (root) {
  const { PAL, parse } = root.THINGS, D = root.DATA, H = 1;   // H: how high blocks look
  const rgb = {}, cache = {};
  const hex = c => rgb[c] || (rgb[c] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
  // k above 1 is lighter, below 1 darker (dark parts get a little bluer, that looks like real shade)
  function tone(c, k) { const id = c + k; if (cache[id]) return cache[id]; const [r, g, b] = hex(c), f = k >= 1 ? v => v + (255 - v) * (k - 1) : v => v * k; return cache[id] = `rgb(${f(r) | 0},${f(g) | 0},${Math.min(255, k < 1 ? f(b) + (1 - k) * 16 : f(b)) | 0})`; }
  const mixCol = (a, b, t) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

  // turn a model by r quarter turns inside of its w x d tiles
  function turn(boxes, w, d, r) { let W = w * 16, L = d * 16; for (; r > 0; r--) { boxes = boxes.map(b => [L - b[1] - b[4], b[0], b[2], b[4], b[3], b[5], b[6], b[7].replace(/[AB]/, c => c === 'A' ? 'B' : 'A')]); [W, L] = [L, W]; } return boxes; }
  // back to front: a is behind b when it ends before b begins, on any side
  function order(bs) {
    const e = .01, n = bs.length, out = [], done = new Uint8Array(n), behind = (a, b) => { const x = a[0] + a[3] <= b[0] + e, X = b[0] + b[3] <= a[0] + e, y = a[1] + a[4] <= b[1] + e, Y = b[1] + b[4] <= a[1] + e, z = a[2] + a[5] <= b[2] + e, Z = b[2] + b[5] <= a[2] + e; const f = x || y || z, g = X || Y || Z; return f && !g ? 1 : g && !f ? -1 : f && g ? 0 : a[0] + a[1] + a[2] + (a[3] + a[4] + a[5]) / 2 < b[0] + b[1] + b[2] + (b[3] + b[4] + b[5]) / 2 ? 1 : -1; };
    const M = bs.map((a, i) => bs.map((b, j) => i === j ? 0 : behind(a, b)));
    for (let k = 0; k < n; k++) { let best = -1, bv = 1e9; for (let i = 0; i < n; i++) { if (done[i]) continue; let wait = 0; for (let j = 0; j < n; j++) if (!done[j] && M[j][i] === 1) wait++; const v = wait * 1000 + bs[i][0] + bs[i][1] + bs[i][2]; if (v < bv) { bv = v; best = i; } if (!wait) break; } done[best] = 1; out.push(bs[best]); }
    return out;
  }
  const colorOf = (b, c) => b[6] === '1' ? c : b[6] === '2' ? mixCol(c, '#232a45', .28) : b[6] === '3' ? mixCol(c, '#ffffff', .3) : PAL[b[6]] || b[6];

  // draw one box. ctx, corner of the tile on the screen, size of one step in pixels, box, color
  function box(ctx, X, Y, S, b, col) {
    const [x, y, z, w, d, h, , fl] = b, px = (u, v) => X + (u - v) * S, py = (u, v, t) => Y + (u + v) * S / 2 - t * S * H, z1 = z + h;
    const quad = (c, ...p) => { ctx.fillStyle = ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(px(p[0], p[1]), py(p[0], p[1], p[2])); for (let i = 3; i < p.length; i += 3) ctx.lineTo(px(p[i], p[i + 1]), py(p[i], p[i + 1], p[i + 2])); ctx.closePath(); ctx.fill(); ctx.stroke(); };
    const lit = fl.includes('*'), T = tone(col, lit ? 1.35 : 1.16), L = tone(col, lit ? 1.12 : 1), Rr = tone(col, lit ? .96 : .8); if (fl.includes('~')) ctx.globalAlpha *= .42;
    ctx.lineWidth = Math.max(.6, S * .3);
    if (fl.includes('o')) {
      const cx = x + w / 2, cy = y + d / 2, rx = w / 2 * S * 1.38, ry = rx / 2, a = px(cx, cy), t = py(cx, cy, z1), u = py(cx, cy, z);
      ctx.fillStyle = L; ctx.beginPath(); ctx.ellipse(a, u, rx, ry, 0, 0, Math.PI); ctx.lineTo(a - rx, t); ctx.lineTo(a + rx, t); ctx.closePath(); ctx.fill();
      ctx.fillStyle = Rr; ctx.beginPath(); ctx.moveTo(a + rx * .1, t); ctx.lineTo(a + rx * .1, u + ry); ctx.ellipse(a, u, rx, ry, 0, Math.PI / 2 - .1, 0, true); ctx.lineTo(a + rx, t); ctx.closePath(); ctx.fill();
      ctx.fillStyle = T; ctx.beginPath(); ctx.ellipse(a, t, rx, ry, 0, 0, 7); ctx.fill();
    } else if (fl.includes('^')) { const cx = x + w / 2, cy = y + d / 2; quad(T, x, y, z, x + w, y, z, cx, cy, z1); quad(tone(col, 1.22), x, y, z, x, y + d, z, cx, cy, z1); quad(L, x, y + d, z, x + w, y + d, z, cx, cy, z1); quad(Rr, x + w, y, z, x + w, y + d, z, cx, cy, z1); }
    else if (fl.includes('A')) { const m = y + d / 2; quad(T, x, y, z, x + w, y, z, x + w, m, z1, x, m, z1); quad(L, x, y + d, z, x + w, y + d, z, x + w, m, z1, x, m, z1); quad(Rr, x + w, y, z, x + w, y + d, z, x + w, m, z1); lines(ctx, S, px, py, x, m, z1, x + w, m, z1); }
    else if (fl.includes('B')) { const m = x + w / 2; quad(tone(col, 1.22), x, y, z, x, y + d, z, m, y + d, z1, m, y, z1); quad(Rr, x + w, y, z, x + w, y + d, z, m, y + d, z1, m, y, z1); quad(L, x, y + d, z, x + w, y + d, z, m, y + d, z1); lines(ctx, S, px, py, m, y, z1, m, y + d, z1); }
    else { if (h > 0) { quad(L, x, y + d, z, x + w, y + d, z, x + w, y + d, z1, x, y + d, z1); quad(Rr, x + w, y, z, x + w, y + d, z, x + w, y + d, z1, x + w, y, z1); } quad(T, x, y, z1, x + w, y, z1, x + w, y + d, z1, x, y + d, z1); if (S > 1.2 && w > 2 && d > 1) lines(ctx, S, px, py, x, y + d, z1, x + w, y + d, z1, x + w, y, z1); }
    if (fl.includes('~')) ctx.globalAlpha /= .42;
  }
  function lines(ctx, S, px, py, ...p) { ctx.strokeStyle = 'rgba(255,255,255,.32)'; ctx.lineWidth = Math.max(.6, S * .3); ctx.beginPath(); ctx.moveTo(px(p[0], p[1]), py(p[0], p[1], p[2])); for (let i = 3; i < p.length; i += 3) ctx.lineTo(px(p[i], p[i + 1]), py(p[i], p[i + 1], p[i + 2])); ctx.stroke(); }
  function draw(ctx, X, Y, S, boxes, c) { ctx.lineJoin = 'round'; for (const b of boxes) box(ctx, X, Y, S, b, colorOf(b, c)); }
  // the smallest rectangle around a model (in steps, y up is minus)
  function bounds(bs) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const q of bs) { const e = q[7].includes('o') ? q[3] * .22 : 0; a = Math.min(a, q[0] - q[1] - q[4] - e); c = Math.max(c, q[0] + q[3] - q[1] + e); b = Math.min(b, (q[0] + q[1]) / 2 - (q[2] + q[5]) * H - e); d = Math.max(d, (q[0] + q[3] + q[1] + q[4]) / 2 - q[2] * H + e); } return [a - 1, b - 1, c + 1, d + 1]; }

  const sprites = new Map(); let made = 0;
  // key: a name for the cache. Returns { c: canvas, x, y } where x, y is where the tile corner sits in the picture
  function sprite(key, S, get, col) {
    const id = key + '|' + S.toFixed(2) + (col || ''); let p = sprites.get(id); if (p) return p; if (sprites.size > 900) sprites.clear();
    const bs = order(get()), [a, b, c, d] = bounds(bs), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil((c - a) * S)); cv.height = Math.max(1, Math.ceil((d - b) * S)); draw(cv.getContext('2d'), -a * S, -b * S, S, bs, col || '#c58a4f');
    p = { c: cv, x: -a * S, y: -b * S, bs }; sprites.set(id, p); made++; return p;
  }
  const models = {};   // the parsed boxes of things, by "id rotation"
  const model = (id, r) => { const k = id + (r & 3); if (models[k]) return models[k]; const t = root.THINGS.BY[id]; return models[k] = turn(parse(t.m), t.w, t.d, r & 3); };
  const colorAt = (t, c) => c === 9 ? '#ffc62e' : PAL[t.colors[c % Math.max(1, t.colors.length)]] || '#c58a4f';
  const thing = (id, r, c, S) => { const t = root.THINGS.BY[id]; return sprite(id + (r & 3), S, () => model(id, r), colorAt(t, c || 0)); };

  // ---- Small things as blocks: fish, insects, shells, food, plants. {1} and {2} are their two colors ----
  const FISHY = {
    slim: '4 6.5 3 8 3 4 1/11.8 6.9 3.6 2 2.2 2.8 1/1 7.2 2 3.2 1.8 6 2/5 9.5 3 6 .3 1.5 2/10.6 9.4 5.2 1.1 .4 1.1 k/6 7.5 7 4 1 1.6 2',
    round: '4 5.5 2 8 5 7 1/5 6 9 6 4 1 1/12 6.4 3.4 1.6 3.2 4 1/1 7 2.4 3.2 2 6.5 2/5 10.4 2 6 .4 2.6 2/10 10.4 6.2 1.3 .4 1.3 x/10.3 10.7 6.4 .7 .3 .8 k/5.5 7.4 10 5 1.2 1.6 2',
    flat: '3 3 0 9 10 2 1/4 4 2 7 8 .8 1/12 6 .3 3 4 1.4 2/5 5 2.8 2 2 .3 2/8 8 2.8 2 2 .3 2/5 10 2.8 1 1 1 x/8 10.6 2.8 1 1 1 x',
    long: '0 7 1 3 2 2.6 2/3 6.8 2 4 2.6 3 1/7 6.5 3 4 3 3.2 1/11 6.3 2.4 4 3.4 3.8 1/3.6 9.4 2.4 3 .3 1 2/7.6 9.5 3.6 3 .3 1 2/13 9.7 4.4 1.1 .4 1.1 k/7 7.5 6.2 6 .9 1.2 2',
    ray: '5 2 1 6 12 1.6 1/2 5 1 12 6 1.6 1/5 5 2.6 6 6 1 2/7.4 -2 1.2 1.2 5 .8 2/6 12 2.4 1 1 1 k/9 12 2.4 1 1 1 k',
    puff: '4 4 1 8 8 8 1/5 11.9 1 6 .4 3 2/2.6 7 4.4 1.6 1.4 1.4 1/11.9 7 4.4 1.6 1.4 1.4 1/7.2 7.2 9 1.4 1.4 1.4 1/5 12 5.6 1.6 .4 1.6 x/9.2 12 5.6 1.6 .4 1.6 x/5.5 12.3 5.9 .8 .3 .8 k/9.7 12.3 5.9 .8 .3 .8 k/7.4 12.2 3.6 1.4 .5 .8 k',
    jelly: '4 4 7 8 8 3.6 1/5.2 5.2 10.6 5.6 5.6 1.4 1/5 5 1 1.1 1.1 6 2/10 5 2 1.1 1.1 5 2/5 10 2.5 1.1 1.1 4.5 2/10 10 .5 1.1 1.1 6.5 2/7.4 7.4 0 1.2 1.2 7 2/5.8 12 8 1 .3 1.2 k/9.2 12 8 1 .3 1.2 k',
    squid: '5 5 5 6 6 7 1/6 6 12 4 4 2.4 1/3.4 7.2 9 1.8 1.6 3 2/10.8 7.2 9 1.8 1.6 3 2/5 5 0 1.4 1.4 5 1/9.6 5 0 1.4 1.4 5 1/5 9.6 0 1.4 1.4 5 1/9.6 9.6 0 1.4 1.4 5 1/6 11 7 1.2 .4 1.6 k/9 11 7 1.2 .4 1.6 k',
    crab: '3 5 2 10 6 4 1/0 10 3 3 3.4 3.4 1/13 10 3 3 3.4 3.4 1/2.4 6 0 1 1 2.4 2/12.6 6 0 1 1 2.4 2/3.4 9.6 0 1 1 2 2/11.6 9.6 0 1 1 2 2/5 10 6 1 1 2 x/10 10 6 1 1 2 x/5 10.8 7 1 .4 1 k/10 10.8 7 1 .4 1 k/6 11 3 4 .3 .7 2',
    star: '6 2 0 4 12 2 1/2 6 0 12 4 2 1/4.4 4.4 0 7.2 7.2 2.6 1/6 9 2.6 1 1 .6 k/9 9 2.6 1 1 .6 k/7.4 5 2.6 1.2 1.2 .6 2',
    box: '3 5 1.5 10 6 9 1/3.6 11 2.4 4.2 .4 7 2/8.2 11 2.4 4.2 .4 7 2/0 7 2.5 3 2 7 1/9.6 11.4 7 1.4 .3 1.4 x/9.9 11.7 7.3 .8 .3 .8 k/4 6 0 2 2 1.5 2/10 6 0 2 2 1.5 2',
    whale: '3 4 0 11 8 7.4 1/3.2 4.2 0 11.2 8.2 2.6 2/0 6.4 3 3.2 3 2.4 1/-1.4 4.4 4.6 2.2 7 1.4 1/11.4 12 4 1.1 .4 1.2 k/8 7.4 7.4 1 1 3.4 c~/7 6.4 10.4 3 3 1 c~',
    tad: '6 5.6 2 5.6 5 5 1/2 7.2 3.6 4.2 1.7 2 1/9 10.6 4.6 1.4 .3 1.4 x/9.4 10.8 4.9 .7 .3 .7 k/7 6 7 3 3 .4 2',
    frog: '4 4.6 0 8 7 4.6 1/5 11 .6 6 .6 1.6 2/4.6 9.4 4.6 2.2 2.2 2.2 1/9.2 9.4 4.6 2.2 2.2 2.2 1/5.2 11.6 5.2 1 .4 1 k/9.8 11.6 5.2 1 .4 1 k/2.6 6 0 1.6 5 2 1/11.8 6 0 1.6 5 2 1'
  };
  const BUGGY = {
    fly: '7.4 4 3 1.2 8 1.6 k/1.6 3.6 4 5.6 5 .6 1/2.8 8.8 3.6 4.4 3.6 .6 1/8.8 3.6 4 5.6 5 .6 1/8.8 8.8 3.6 4.4 3.6 .6 1/2.8 5 4.6 2 2 .2 2/11.2 5 4.6 2 2 .2 2/3.8 9.8 4.2 1.6 1.6 .2 2/10.4 9.8 4.2 1.6 1.6 .2 2/6.4 12 4.4 .5 2 .5 k/9.2 12 4.4 .5 2 .5 k',
    moth: '7 4 2.4 2 8 2.4 n/2 4.6 4.4 5 7 .8 1/9 4.6 4.4 5 7 .8 1/3 9.6 5.2 3 1.4 .2 2/10 9.6 5.2 3 1.4 .2 2/3.6 6 5.2 1.8 1.8 .2 2/10.6 6 5.2 1.8 1.8 .2 2/6 12 4.4 .6 1.8 .6 n/9.4 12 4.4 .6 1.8 .6 n',
    beetle: '4.4 3.4 1 7.2 8 4 1/5.2 4.2 5 5.6 6.4 1 1/5.4 11.4 1 5.2 2.4 2.8 k/7.8 3.4 6 .4 7.4 .2 k/5.6 5 6 1.4 1.4 .2 2/9 5 6 1.4 1.4 .2 2/5.6 8 6 1.4 1.4 .2 2/9 8 6 1.4 1.4 .2 2/3.4 5 0 1.2 1 1.6 k/11.4 5 0 1.2 1 1.6 k/3.4 9 0 1.2 1 1.6 k/11.4 9 0 1.2 1 1.6 k',
    horn: '4.2 2.6 1 7.6 8.6 5 1/5 3.4 6 6 7 1 1/5 11.2 1 6 2.6 3.6 2/7.3 13 3 1.4 1.4 6 2/6.4 13 8.6 3.2 1.4 1.2 2/7.8 2.8 7 .4 7.8 .2 2/3 5 0 1.4 1 1.8 k/11.6 5 0 1.4 1 1.8 k/3 9 0 1.4 1 1.8 k/11.6 9 0 1.4 1 1.8 k',
    ant: '6 2.6 2 4 4 3 1/6.8 6.6 2.2 2.4 2.4 2 1/6.2 9 2 3.6 3.6 3 1/4 5.6 0 2 .7 2.4 2/10 5.6 0 2 .7 2.4 2/4 7.6 0 2 .7 2.4 2/10 7.6 0 2 .7 2.4 2/6.6 12.6 4 .6 1.8 .6 2/8.8 12.6 4 .6 1.8 .6 2',
    hop: '6 3 2 4 8.4 3 1/6.2 11 2.6 3.6 2.4 3 1/4.4 3.6 1 1.3 5 4.6 2/10.3 3.6 1 1.3 5 4.6 2/4.6 9.6 0 1 1 2.4 2/10.4 9.6 0 1 1 2.4 2/6.6 13.2 5 .5 2.6 .5 k/8.9 13.2 5 .5 2.6 .5 k/6.2 13.2 4 .8 .3 .9 k/9 13.2 4 .8 .3 .9 k',
    skater: '7 4 2 2 7 1.4 1/2 4 0 .8 .8 2.6 2/13 4 0 .8 .8 2.6 2/2 10 0 .8 .8 2.6 2/13 10 0 .8 .8 2.6 2/2 4 2.4 5 .7 .6 2/9 4 2.4 5 .7 .6 2/2 10 2.4 5 .7 .6 2/9 10 2.4 5 .7 .6 2/7.2 11 2.4 1.6 1.4 1.4 k',
    dragon: '7.3 1 4 1.3 8 1.3 1/6.8 9 3.6 2.3 3 2.2 1/6.8 12 3.9 2.3 1.6 1.8 2/1 8 5.6 6 1.6 .4 c~/9 8 5.6 6 1.6 .4 c~/1.6 10.4 5.6 5.4 1.4 .4 c~/9 10.4 5.6 5.4 1.4 .4 c~',
    bee: '5 4 2 6 7.4 5 1/4.9 5.6 1.9 6.2 1.4 5.3 2/4.9 8.4 1.9 6.2 1.4 5.3 2/5.6 11.4 2.4 4.8 2 3.6 1/6 13.4 4 1 .3 1.2 k/9 13.4 4 1 .3 1.2 k/2 5.6 7.4 4.4 3.4 .5 x~/9.6 5.6 7.4 4.4 3.4 .5 x~',
    glow: '6 7 2 4 5 2.6 2/6 3 2 4 4 3 1*/3.4 6 4.6 4 3.6 .4 x~/8.6 6 4.6 4 3.6 .4 x~/6.6 12 2.6 .8 .4 .9 y/8.6 12 2.6 .8 .4 .9 y',
    snail: '5 3 0 6 11 1.8 2/6 11 1.6 4 3 2.4 2/6.4 13 4 .7 .7 2 2/8.9 13 4 .7 .7 2 2/4.6 3.4 1.8 6.8 6.6 5.4 1/5.6 4.4 7.2 4.6 4.6 1 1/6.4 10 3.4 3 .2 2.6 x',
    stick: '7.2 2 2.4 1.5 12 1.4 1/3 4 0 .8 .8 3 2/12 5 0 .8 .8 3 2/3 9 0 .8 .8 3 2/12 10 0 .8 .8 3 2/3 4 2.6 4.4 .6 .6 2/8.6 5 2.6 4 .6 .6 2/3 9 2.6 4.4 .6 .6 2/8.6 10 2.6 4 .6 .6 2/8.6 7 3.4 2 1 .4 g',
    pill: '4.6 3.6 0 6.8 9 4 1/5.4 4.2 4 5.2 7.8 1 1/4.5 5.4 .2 7 .5 4.4 2/4.5 7.6 .2 7 .5 4.4 2/4.5 9.8 .2 7 .5 4.4 2/6 12.6 1.6 .7 .7 .8 k/9.2 12.6 1.6 .7 .7 .8 k',
    spider: '5.6 3.6 2 4.8 5 4 1/6.4 8.6 2 3.4 3 3 1/7.4 5.2 6 1.2 1.2 .2 2/7.4 3.8 6 1.2 .6 .2 2/2 3 0 .8 .8 4 1/13 3 0 .8 .8 4 1/1.4 6 0 .8 .8 4 1/13.6 6 0 .8 .8 4 1/2 9.6 0 .8 .8 4 1/13 9.6 0 .8 .8 4 1/2 3.1 3.6 4 .6 .6 1/10 3.1 3.6 3.8 .6 .6 1/2 9.6 3.6 4.4 .6 .6 1/9.8 9.6 3.6 4 .6 .6 1'
  };
  const SHELLY = { fan: '4 4 0 8 7 2 1/3 5 2 10 5 1 1/5 4 3 1.2 7 .5 2/7.4 4 3 1.2 7 .5 2/9.8 4 3 1.2 7 .5 2/6 11 0 4 2 1.4 2', cone: '4 4 0 8 8 3 1/5 5 3 6 6 3 2/6 6 6 4 4 3 1/7 7 9 2 2 2 2', round: '4 4 0 8 8 5 1/5 5 5 6 6 1.4 1/6.4 11.8 1.4 3 .4 2.4 2', flat: '3 5 0 10 6 2 1/4 6 2 8 4 1 1/5 10.8 .4 6 .4 1 2', coral: '7 7 0 2 2 8 1/4 7 4 3 2 1.6 1/4 7 5.6 1.6 2 4 1/9 7 6 3 2 1.6 2/10.6 7 7.6 1.6 2 4 2/7 4 3 2 3 1.6 1/7 4 4.6 2 1.6 4 1' };
  const FOODY = {
    bread: '3 5 0 10 6 5 1/3.6 5.6 5 8.8 4.8 1.4 2/5 11 2 1.4 .3 2 2/8 11 2 1.4 .3 2 2', jar: '4.6 4.6 0 6.8 6.8 7.4 1/4.2 4.2 7.4 7.6 7.6 1.6 2/5.6 11.4 2 4.6 .3 3 x', cup: '4.4 4.4 0 7.2 7.2 7 xo/5.2 5.2 6.9 5.6 5.6 .3 1o/11.6 7 2 1.8 1.4 3.4 x/7 4 9 1 1 2 2', bowl: '3 3 1.4 10 10 4 xo/5 5 0 6 6 1.4 Xo/3.8 3.8 5.2 8.4 8.4 .5 1o/5.4 6 5.7 2 2 1 2/8.4 8 5.7 2 2 1 2/8.8 5 5.7 1.4 1.4 .8 g', pan: '2.6 2.6 0 10.8 10.8 2 ko/3.4 3.4 1.9 9.2 9.2 .5 1o/5 5 2.4 2.4 2.4 1.4 2/8.4 7.4 2.4 2.4 2.4 1.2 2/6 9 2.4 2 2 1 g/12.8 7 1 5 1.6 1 W', rolls: '2 3 0 12 10 1 W/3.4 4.4 1 3.6 3.6 3 1/3.4 9 1 3.6 3.6 3 1/8.8 4.4 1 3.6 3.6 3 1/8.8 9 1 3.6 3.6 3 1/4.6 5.6 4 1.2 1.2 .5 2/4.6 10.2 4 1.2 1.2 .5 2/10 5.6 4 1.2 1.2 .5 2/10 10.2 4 1.2 1.2 .5 2', pie: '2.4 2.4 0 11.2 11.2 2.4 1o/3.2 3.2 2.4 9.6 9.6 1.2 2o/3.4 7.4 3.6 9.2 1.2 .6 1/7.4 3.4 3.6 1.2 9.2 .6 1', cake: '3.6 3.6 0 8.8 8.8 3.4 1/3.4 3.4 3.4 9.2 9.2 1 2/3.6 3.6 4.4 8.8 8.8 3 1/3.4 3.4 7.4 9.2 9.2 1 2/7 7 8.4 2 2 1.8 r'
  };
  const FRUITY = { apple: '4.6 4.6 0 6.8 6.8 6.6 1/7.4 7.4 6.6 1.2 1.2 1.8 W/8.4 7.4 7.4 2.4 1.4 .8 g', pear: '4.4 4.4 0 7.2 7.2 4.6 1/5.8 5.8 4.6 4.4 4.4 3.4 1/7.4 7.4 8 1.2 1.2 1.6 W', cherry: '3.6 7 0 4.4 4.4 4.4 1/9 6 0 4.4 4.4 4.4 1/5.4 8.6 4.4 .9 .9 4 g/10.6 7.6 4.4 .9 .9 4 g/5.4 8 8 6 1 1 g', lemon: '4 5.4 0 8 5.6 5.4 1/3 7 1.6 1.2 2.4 2.4 1/12 7 1.6 1.2 2.4 2.4 1/7 7.4 5.4 2.6 1.4 .6 g', peach: '4.4 4.4 0 7.2 7.2 6.6 1/7.6 11.5 1 .7 .3 5 2/8 7 6.6 3 1.6 .8 g', coconut: '4 4 0 8 8 7 1/6 11.9 4 1 .3 1 k/9 11.9 4 1 .3 1 k/7.5 11.9 2 1 .3 1 k', mushroom: '6.4 6.4 0 3.2 3.2 4 2/3.8 3.8 4 8.4 8.4 3 1/5 5 7 6 6 1.4 1/5 12.1 5 1.6 .3 1.4 2/9 12.1 5 1.6 .3 1.4 2', honey: '4.6 4.6 0 6.8 6.8 6.6 1/4.2 4.2 6.6 7.6 7.6 1.4 W/7.2 7.2 8 1.6 1.6 3 w', branch: '2 6 0 12 2 2 1/8 3 1 1.8 4 1.6 1/4.6 8 1 1.6 3 1.6 1/9.4 3.4 2.4 2 1.6 .8 g', wood: '2 4 0 12 3.6 3.6 1/2 8.4 0 12 3.6 3.6 1/2 6.2 3.6 12 3.6 3.6 1/13.9 4.6 .6 .3 2.4 2.4 2/13.9 9 .6 .3 2.4 2.4 2/13.9 6.8 4.2 .3 2.4 2.4 2', stone: '3 5 0 7 7 5 1/9 4 0 4.4 5 3.4 2/5 8 5 3.4 3 1.4 1', clay: '3.4 3.4 0 9 9 4 1/5 5 4 6 6 2.6 1/6.4 6.4 6.6 3 3 1 2', reed: '5 6 0 1 1 11 1/7 8 0 1 1 13 1/9 6 0 1 1 10 1/6.6 7.6 9 1.8 1.8 4 W/10.4 9 0 1 1 8 1/4.4 8 5 6.6 1.6 1.4 2', stardust: '6.6 7.2 1 2.8 1.6 10 1*/3 7.2 4.4 10 1.6 3 1*/5 6.6 3 6 2.8 6 1*' };
  const CROPPY = { radish: '5.4 5.4 0 5.2 5.2 5 1/7.4 7.4 -1 1.2 1.2 1 2/6.4 6 5 1.6 1.6 5 g/8.4 8 5 1.6 1.6 4 g', carrot: '6 6 0 4 4 7 1/6.6 6.6 7 1.4 1.4 4 2/8.4 8 7 1.4 1.4 5 2', mint: '6 6 0 1.4 1.4 8 1/9 8 0 1.4 1.4 7 1/4 5.4 5 5 3 1.2 2/7.6 7 3 5 3 1.2 2/4.8 6.4 8 4 3 1.2 2', berry: '5 5 0 6 6 5.4 1/6 6 5.4 4 4 1 g/5.6 10.9 2 .8 .3 .8 2/9 10.9 3 .8 .3 .8 2', wheat: '5 7 0 .9 .9 9 1/8 6 0 .9 .9 10 1/11 8 0 .9 .9 8 1/4.5 6.5 8 1.9 1.9 5 2/7.5 5.5 9 1.9 1.9 5 2/10.5 7.5 7 1.9 1.9 5 2', tomato: '4.6 4.6 0 6.8 6.8 5.6 1/6.4 6.4 5.6 3.2 3.2 .8 2', corn: '5.6 5.6 0 4.8 4.8 10 1/4.4 6.4 0 1.6 4 7 2/10 6.4 0 1.6 4 7 2/6.6 6.6 10 2.8 2.8 1.6 1', pumpkin: '3 3 0 10 10 7.4 1/2.4 5.4 1 11.2 5.2 5.4 1/5.4 2.4 1 5.2 11.2 5.4 1/7 7 7.4 2 2 2.4 2' };
  // flowers: a stem and a head. n is the step (0 sprout, 1 bud, 2 open)
  const HUE = { x: '#fdfbf2', y: '#ffd23f', r: '#ec5148', o: '#ff9838', i: '#ff9fc6', b: '#5c9df0', v: '#a274e0', g: '#9bdc68', k: '#3b3650' };
  function flower(k, n) {
    if (!n) return '7.4 7.4 0 1.2 1.2 2.6 G/5.6 7.4 1.6 2 1.2 .8 g/8.4 7.4 2.2 2 1.2 .8 g'; const s = '7.4 7.4 0 1.2 1.2 7 G/4.8 7 2 2.8 1.6 1 g/8.4 7.4 3.4 2.8 1.6 1 g/'; if (n === 1) return s + '6.6 6.6 6 2.8 2.8 3 g/7.2 7.2 9 1.6 1.6 1 1';
    return s + { tulip: '5.8 5.8 7 4.4 4.4 3.6 1/5.8 5.8 10.6 1.6 1.6 1.6 1/8.6 5.8 10.6 1.6 1.6 1.6 1/5.8 8.6 10.6 1.6 1.6 1.6 1/8.6 8.6 10.6 1.6 1.6 1.6 1', daisy: '4 6.8 7.6 8 2.4 1.2 1/6.8 4 7.6 2.4 8 1.2 1/5 5 7.6 6 6 1 1/6.6 6.6 8.6 2.8 2.8 1.2 Y', poppy: '4.8 4.8 7 6.4 6.4 2.4 1/4 6 8 8 4 2 1/6 4 8 4 8 2 1/6.8 6.8 9.6 2.4 2.4 1 k', bell: '4.6 7 9 7 1.2 1 G/3.8 6 5 3.4 3.4 4 1/9 6 6 3.4 3.4 4 1/6.4 5.6 9.6 3.2 3.2 3.6 1/4.8 7 4.2 1.2 1.2 .8 Y/10 7 5.2 1.2 1.2 .8 Y', star: '3 7 8 10 2 1 1/7 3 8 2 10 1 1/5 5 8 6 6 1.2 1/6.4 6.4 9.2 .8 .8 2.6 Y/8.8 8 9.2 .8 .8 2.2 Y', rose: '5 5 7 6 6 3 1/4.4 6 7.6 7.2 4 2 1/6 4.4 7.6 4 7.2 2 1/6 6 10 4 4 1.4 3/7.2 7.2 11.4 1.6 1.6 .8 1' }[k];
  }
  function crop(id, n) {   // on the field: 0 seeds, 1 sprout, 2 young, 3 ripe
    const bed = '1.5 1.5 0 13 13 .9 e/2.5 3.4 .9 11 2 .6 E/2.5 7.4 .9 11 2 .6 E/2.5 11.2 .9 11 2 .6 E/', c = D.ALL[id]; if (!n) return bed + '4 4 1.5 1 1 .4 n/9 8 1.5 1 1 .4 n/6 11.8 1.5 1 1 .4 n'; if (n === 1) return bed + '4.4 4 1.4 1.4 1.4 2.4 l/10 8 1.4 1.4 1.4 2.4 l/5.4 11.6 1.4 1.4 1.4 2.4 l'; const tall = /corn|wheat|tomato/.test(id), h = n === 2 ? tall ? 7 : 4 : tall ? 13 : 5, l = id === 'wheat' && n === 3 ? 'Y' : 'g'; let m = bed;
    [[3.4, 3], [9.4, 4.4], [4, 9.4], [10, 10]].forEach(([x, y], i) => { m += tall ? `${x + 1} ${y + 1} 1 1.2 1.2 ${h} ${l}/${x - .4} ${y + .8} ${h * .4 + 1} 4 1.6 1 ${l}/` : `${x} ${y} 1 3.4 3.4 ${h * .7} G/${x + .8} ${y + .8} ${h * .7 + 1} 1.8 1.8 1.6 l/`; if (n === 3) m += tall ? `${x + .3} ${y + .6} ${h - 3} 2.6 2.6 ${id === 'corn' ? 5 : 3} ${c.c1}/` : `${x + (i % 2 ? 0 : 1)} ${y + 3} 1 2.4 1.6 2.6 ${c.c1}/`; }); return m.slice(0, -1);
  }
  const TREE = { apple: ['G', 'r'], pear: ['g', 'l'], cherry: ['g', 'R'], lemon: ['G', 'y'], peach: ['g', 'o'] };
  // season colors for leaves; returns [trunk, crown] so that the crown can sway
  function tree(kind, n, season, fruit) {
    if (n === 0) return ['7.2 7.2 0 1.6 1.6 4 W', '5.4 6.6 3 2.4 2 1.4 l/8 7 4 2.6 2 1.4 g']; const k = n / 3, q = v => +(v * k).toFixed(1), c = v => +(8 - v * k / 2).toFixed(1), L = { p: ['g', 'l'], u: ['G', 'g'], a: ['o', 'y'], w: ['x', 'X'] }[season]; const bx = (w, z, h, col) => `${c(w)} ${c(w)} ${q(z)} ${q(w)} ${q(w)} ${q(h)} ${col}`;
    if (kind === 'palm') return [[bx(3.4, 0, 6, 'w'), bx(3, 6, 6, 'p'), bx(2.6, 12, 6, 'w'), bx(2.4, 18, 6, 'p')].join('/'), `${c(20)} ${c(4)} ${q(24)} ${q(20)} ${q(4)} ${q(1.4)} G/${c(4)} ${c(20)} ${q(24)} ${q(4)} ${q(20)} ${q(1.4)} G/${c(26)} ${c(3)} ${q(22)} ${q(4)} ${q(3)} ${q(2.4)} g/${(8 + 9 * k).toFixed(1)} ${c(3)} ${q(22)} ${q(4)} ${q(3)} ${q(2.4)} g/${c(3)} ${c(26)} ${q(22)} ${q(3)} ${q(4)} ${q(2.4)} g/${c(3)} ${(8 + 9 * k).toFixed(1)} ${q(22)} ${q(3)} ${q(4)} ${q(2.4)} g/${bx(8, 25, 1.6, 'l')}` + (fruit ? '/5.6 10 21 3 3 3 W/9.6 7.6 21 3 3 3 W/9 10.6 20.6 3 3 3 E' : '')];
    if (kind === 'fir') { const W = season === 'w'; return [bx(3.4, 0, 6, 'W'), [bx(15, 5, 8, W ? 'C' : 'G') + '^', bx(12.4, 11, 8, 'G') + '^', bx(9, 17, 9, W ? 'x' : 'G') + '^'].join('/')]; }
    const [a, b] = kind === 'oak' || season === 'a' || season === 'w' ? L : TREE[kind][0] === 'G' ? ['G', 'g'] : ['g', 'l'], tall = kind === 'oak' ? 3 : 0, pk = season === 'p' && kind === 'cherry'; let m = [bx(14, 7 + tall, 3, pk ? 'i' : a), bx(18, 10 + tall, 8, pk ? 'i' : a), bx(14, 18 + tall, 4.4, pk ? 'x' : b), bx(7, 22.4 + tall, 2, pk ? 'x' : b)].join('/');
    if (fruit && kind !== 'oak') { const f = TREE[kind][1]; m += [[1, 17, 11.4], [9, 17, 14], [17, 3, 13.4], [17, 11, 11]].map(([x, y, z]) => `/${x} ${y} ${z} 2.4 2.4 2.4 ${f}`).join(''); }
    return [`${bx(3.6, 0, 8 + tall, 'W')}`, m];
  }
  const ROCK = '2 4 0 10 9 7 s/3 5 7 7 6 3 s/9 7 0 6 7 5 S/4 12.6 0 5 2 2.4 S', REED = '3 4 0 1 1 11 l/5 7 0 1 1 14 g/8 4 0 1 1 13 l/10 8 0 1 1 10 g/7 10 0 1 1 12 l/12 5 0 1 1 9 g/4.6 6.6 11 1.8 1.8 3.6 W/7.6 3.6 10 1.8 1.8 3.6 W/6.6 9.6 9 1.8 1.8 3.6 W', REED0 = '3 4 0 1 1 3 l/5 7 0 1 1 4 g/8 4 0 1 1 3 l/10 8 0 1 1 4 g/7 10 0 1 1 3 l', DIG = '4 7 0 8 1.6 .3 e/7 4 0 1.6 8 .3 e/5 5 0 1.4 1.4 .3 E/10 10 0 1.4 1.4 .3 E';
  // the blocks of anything that fits in the bag
  function small(id) {
    const a = D.ALL[id]; if (!a) return ['4 4 0 8 8 8 s', '#a9b0ba']; let m, c = PAL[a.c1] || '#c58a4f';
    if (a.kind === 'fish') m = FISHY[a.shape]; else if (a.kind === 'bug') m = BUGGY[a.shape]; else if (a.kind === 'shell') m = SHELLY[a.shape]; else if (a.kind === 'relic') m = a.m; else if (a.kind === 'dish') m = FOODY[a.shape]; else if (a.kind === 'crop') m = CROPPY[id]; else if (a.kind === 'flower') { m = flower(a.flower, 2); c = HUE[a.hue]; } else if (a.kind === 'seed') m = `4 5 0 8 5 9 n/4 5 9 8 5 1 x/6 10 2.6 4 .3 4 ${a.c1}`; else if (a.kind === 'fseed') { m = '4 5 0 8 5 9 n/4 5 9 8 5 1 x/6 10 2.6 4 .3 4 1/7.4 10.2 4 1.2 .3 1.2 Y'; c = HUE[a.hue]; } else if (a.kind === 'sapling') m = '5 5 0 6 6 4 t/' + '7.2 7.2 4 1.6 1.6 5 W/4.6 6 8 6.8 5 4 g/6 7 12 4 3 2 l'; else m = FRUITY[id] || ROCK;
    return [m.replace(/ 2(?=[~*]?(\/|$))/g, ' ' + (PAL[a.c2] ? a.c2 : 's')), c];
  }
  const item = (id, S) => sprite('i' + id, S, () => parse(small(id)[0]), small(id)[1]);

  // a picture of anything for buttons and lists: id of a thing (with color number) or of something from the bag
  function icon(id, px, c) {
    const cv = document.createElement('canvas'), k = Math.min(2, root.devicePixelRatio || 1), t = root.THINGS.BY[id]; cv.width = cv.height = px * k; cv.style.width = cv.style.height = px + 'px'; cv.setAttribute('aria-hidden', 'true');
    const bs = t ? model(id, 0) : parse(small(id)[0]), [a, b, e, f] = bounds(bs), S = Math.min(px * k / (e - a), px * k / (f - b), px * k / 17), p = t ? thing(id, 0, c || 0, S) : item(id, S); cv.getContext('2d').drawImage(p.c, (cv.width - p.c.width) / 2, (cv.height - p.c.height) / 2); return cv;
  }

  root.Blocks = { H, tone, mixCol, turn, order, box, draw, bounds, sprite, sprites, model, thing, colorAt, colorOf, item, icon, small, flower, crop, tree, HUE, ROCK, REED, REED0, DIG, parse, made: () => made };
})(window);
