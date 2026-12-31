'use strict';
/* Jar of Worlds: many small things that watch each other. Dots with feelings, birds, slime, fireflies. */
(W => {
  const TAU = Math.PI * 2, { C } = W, pct = v => Math.round(v) + '%';
  // who is near whom: a list for every square of the world, so nobody has to look at everybody
  function near(s, R) {
    const gw = Math.max(1, s.w / R | 0), gh = Math.max(1, s.h / R | 0); if (!s.head || s.head.length !== gw * gh) s.head = new Int32Array(gw * gh); if (!s.nxt || s.nxt.length < s.n) s.nxt = new Int32Array(s.x.length);
    const { head, nxt, x, y } = s; head.fill(-1); for (let i = 0; i < s.n; i++) { const c = Math.min(gw - 1, Math.max(0, x[i] / s.w * gw | 0)) + gw * Math.min(gh - 1, Math.max(0, y[i] / s.h * gh | 0)); nxt[i] = head[c]; head[c] = i; } s.gw = gw; s.gh = gh;
  }
  const grow = (s, keys, max) => { for (const k of keys) { const a = new s[k].constructor(max); a.set(s[k].subarray(0, Math.min(max, s.n))); s[k] = a; } };

  // ---------- Dots with feelings ----------
  const COL = [C.red, C.gold, C.mint, C.sky, C.violet, C.orange], NAMES = ['Red', 'Gold', 'Green', 'Blue', 'Violet', 'Orange'], VAL = [-4, -2, 0, 2, 4];
  const luck = seed => { const r = W.rng(seed); return Array.from({ length: 36 }, () => VAL[r() * 5 | 0]); }, table = f => Array.from({ length: 36 }, (_, i) => f(i / 6 | 0, i % 6));
  const own = table((i, j) => i === j ? 4 : -2), circle = n => table((i, j) => i === j || (i + 1) % n === j ? 4 : (j + 1) % n === i ? -2 : 0); // this chase never comes to rest
  W.add({
    id: 'dots', bg: C.night, colors: COL, colorNames: NAMES, hint: 'Hold your finger in: the dots come to you.', seed: 21, warm: 60, mwarm: 200, vs: ['see', 40, 110],
    sets: [['Chase in a circle', {}], ['Birds of a feather', { m: own }], ['Little flowers', { m: luck(23) }], ['Swimmers', { m: luck(48) }], ['Comets', { m: luck(83) }], ['Little cells', { m: luck(53) }], ['Shy ones', { m: table((i, j) => i === j ? -2 : 2), kinds: 3 }]],
    ctl: [{ k: 'm', own: 'likes', n: 'Who likes whom', v: circle(5), ok: v => Array.isArray(v) && v.length === 36 && v.every(x => Number.isInteger(x) && Math.abs(x) < 5) ? v : null },
      { k: 'kinds', n: 'Colors', v: 5, min: 2, max: 6, f: v => String(v), lo: '2', hi: '6', re: 1 }, { k: 'n', n: 'How many dots', v: 1, min: .3, max: 1.6, st: .1, lo: 'few', hi: 'many', re: 1 },
      { k: 'see', n: 'How far they feel', v: 70, min: 35, max: 120, st: 5, lo: 'near', hi: 'far' }, { k: 'slip', n: 'Floor', v: .5, min: 0, max: 1, st: .1, lo: 'sticky', hi: 'like ice' }],
    tools: [['pull', '👆', 'Pull'], ['push', '👋', 'Push'], ['add', '➕', 'Add'], ['del', '✖', 'Take away']],
    make(s, o) { const n = s.n = Math.round(1000 * s.a * o.n) + 40; for (const k of ['x', 'y', 'vx', 'vy']) s[k] = new Float32Array(2400); s.c = new Uint8Array(2400); for (let i = 0; i < n; i++) { s.x[i] = s.R() * s.w; s.y[i] = s.R() * s.h; s.c[i] = i % o.kinds; } s.fast = s.crowd = 0; },
    step(s, o) {
      const R = o.see, R2 = R * R, rm = 13, K = .045, keep = .72 + o.slip * .2, { w, h, x, y, vx, vy, c, n } = s, m = o.m, hw = w / 2, hh = h / 2; near(s, R); const { head, nxt, gw, gh } = s, bx = Math.min(3, gw), by = Math.min(3, gh); let sum = 0, crowd = 0;
      for (let i = 0; i < n; i++) {
        const xi = x[i], yi = y[i], row = c[i] * 6, cx = Math.min(gw - 1, xi / w * gw | 0), cy = Math.min(gh - 1, yi / h * gh | 0); let ax = 0, ay = 0;
        for (let q = 0; q < by; q++) { const gy = (cy + q - (by > 2 ? 1 : 0) + gh) % gh; for (let p = 0; p < bx; p++) { const gx = (cx + p - (bx > 2 ? 1 : 0) + gw) % gw;
          for (let j = head[gy * gw + gx]; j >= 0; j = nxt[j]) {
            if (j === i) continue; let dx = x[j] - xi, dy = y[j] - yi; if (dx > hw) dx -= w; else if (dx < -hw) dx += w; if (dy > hh) dy -= h; else if (dy < -hh) dy += h; const d2 = dx * dx + dy * dy; if (d2 > R2 || d2 < 1e-6) continue;
            const r = Math.sqrt(d2); let f; if (r < rm) { f = (r / rm - 1) * 3; crowd++; } else f = m[row + c[j]] / 4 * (1 - Math.abs(2 * r - rm - R) / (R - rm)); ax += dx / r * f; ay += dy / r * f;
          } } }
        vx[i] = vx[i] * keep + ax * K; vy[i] = vy[i] * keep + ay * K;
      }
      for (let i = 0; i < n; i++) { let a = vx[i], b = vy[i]; const v = Math.sqrt(a * a + b * b); if (v > 6) { a = vx[i] = a / v * 6; b = vy[i] = b / v * 6; } sum += v; let X = (x[i] + a) % w, Y = (y[i] + b) % h; x[i] = X < 0 ? X + w : X; y[i] = Y < 0 ? Y + h : Y; if (x[i] >= w) x[i] = 0; if (y[i] >= h) y[i] = 0; }
      s.fast += (sum / Math.max(1, n) - s.fast) * .03; s.crowd += (crowd / Math.max(1, n) - s.crowd) * .03;
    },
    touch(s, o, a) {
      if (a.tool === 'add') { for (let i = 0; i < 3 && s.n < 2300; i++) { const k = s.n++; s.x[k] = Math.min(s.w - .1, Math.max(0, a.x + (s.R() - .5) * 26)); s.y[k] = Math.min(s.h - .1, Math.max(0, a.y + (s.R() - .5) * 26)); s.vx[k] = s.vy[k] = 0; s.c[k] = s.R() * o.kinds | 0; } return; }
      for (let i = 0; i < s.n; i++) { const dx = a.x - s.x[i], dy = a.y - s.y[i], d = Math.sqrt(dx * dx + dy * dy) || 1; if (a.tool === 'del') { if (d < 24 && s.n > 20) { const l = --s.n; for (const k of ['x', 'y', 'vx', 'vy', 'c']) s[k][i] = s[k][l]; i--; } } else if (d < 150) { const f = (a.tool === 'pull' ? .75 : -1.3) * (1 - d / 150); s.vx[i] += dx / d * f; s.vy[i] += dy / d * f; } }
    },
    draw(g, s, o) { W.fill(g, s, C.night); for (let k = 0; k < 6; k++) { g.fillStyle = COL[k]; g.beginPath(); for (let i = 0; i < s.n; i++) if (s.c[i] === k) { g.moveTo(s.x[i] + 3.9, s.y[i]); g.arc(s.x[i], s.y[i], 3.9, 0, TAU); } g.fill(); } g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); for (let i = 0; i < s.n; i++) g.rect(s.x[i] - 2, s.y[i] - 2.2, 1.7, 1.7); g.fill(); },
    say(s, o) { let best = 0, t = 'Nobody runs after anybody.'; for (let i = 0; i < o.kinds; i++) for (let j = 0; j < o.kinds; j++) { const a = o.m[i * 6 + j], b = o.m[j * 6 + i]; if (i !== j && a > 0 && b < 0 && a - b > best) { best = a - b; t = `${NAMES[i]} runs after ${NAMES[j].toLowerCase()}, and ${NAMES[j].toLowerCase()} runs away.`; } } return `${s.n} dots. ${t}`; },
    lines: [['Speed', C.sky], ['How crowded', C.red]], floor: 0, measure: s => [s.fast * 60, s.crowd * 10],
    tries: [{ q: 'Every color likes only itself and dislikes the others. What do you get?', a: ['Balls of one color', 'One big rainbow ball', 'Everything stops'], ok: 0, set: { m: own }, sec: 9, t: 'Like finds like. Two balls of different colors push each other away, so they never mix.' },
      { q: 'Red runs after gold, gold after green, and green after red. Who gives up first?', a: ['Red', 'Green', 'Nobody'], ok: 2, set: { kinds: 3, m: circle(3) }, sec: 9, t: 'Nobody. Each one runs from one color and after another, so the chase goes round and round for ever.' },
      { q: 'Now nobody likes or hates anybody. They only avoid bumping. What happens?', a: ['They spread out and calm down', 'They fly around faster and faster', 'They all meet in the middle'], ok: 0, set: { m: table(() => 0), n: 1.6 }, sec: 7, t: 'Without likes there is no reason to move. A little pushing, and every dot has its place.' }],
    why: 'Every dot looks at the dots near it and adds up two things: come closer to the colors I like, get away from the ones I don\'t. Nobody plans a shape. Cells, worms and chases come out of these small steps by themselves.',
    real: 'Bacteria follow a smell or flee from it, and that is how whole groups of them make rings and spots. Fish and birds also only care about who is near.',
    honest: 'In physics, if A pulls B, B pulls A back just as hard. Our dots break that rule on purpose. Living things do, too: the cat runs after the mouse, but the mouse doesn\'t run after the cat.',
  });

  // ---------- Flock and hawk ----------
  W.add({
    id: 'birds', bg: '#7f8fd8', hint: 'Hold your finger in the sky: the flock comes to you.', seed: 5, warm: 90, mwarm: 200, vs: ['al', 0, 1],
    sets: [['Big flock', {}], ['With two hawks', { hawks: 2 }], ['Small groups', { see: 26, co: .6 }], ['Like flies', { al: 0, co: .5, see: 60 }], ['One tight ball', { co: 2, sep: .6, see: 95 }]],
    ctl: [{ k: 'al', n: 'Fly the same way as my neighbors', v: 1, min: 0, max: 2, st: .1, lo: 'no', hi: 'very much' }, { k: 'co', n: 'Stay close together', v: .8, min: 0, max: 2, st: .1, lo: 'no', hi: 'very much' }, { k: 'sep', n: 'Don\'t bump', v: 1, min: .2, max: 2, st: .1, lo: 'close', hi: 'lots of room' }, { k: 'see', n: 'How far they see', v: 55, min: 20, max: 110, st: 5, lo: 'near', hi: 'far' }, { k: 'hawks', n: 'Hawks', v: 1, min: 0, max: 3, f: String, lo: 'none', hi: '3' }],
    tools: [['call', '👆', 'Call'], ['scare', '👋', 'Scare'], ['add', '➕', 'More birds']],
    make(s) { const n = s.n = Math.round(330 * s.a) + 14; for (const k of ['x', 'y', 'vx', 'vy', 'f']) s[k] = new Float32Array(900); for (let i = 0; i < n; i++) this.born(s, i, s.w * (.25 + .5 * s.R()), s.h * (.2 + .5 * s.R())); s.hk = [0, 1, 2].map(i => ({ x: s.w * (.1 + .4 * i), y: -30, vx: 1, vy: 2, rest: 300 + i * 200 })); s.order = 0; s.groups = 1; s.call = null; },
    born(s, i, x, y) { const a = s.R() * TAU; s.x[i] = x; s.y[i] = y; s.vx[i] = Math.cos(a) * 2.6; s.vy[i] = Math.sin(a) * 2.6; s.f[i] = s.R() * TAU; },
    step(s, o) {
      const { x, y, vx, vy, n, w, h } = s, R = o.see, R2 = R * R, S = 15 + 5 * o.sep, S2 = S * S, floor = h * .86; near(s, R); const { head, nxt, gw, gh } = s; let ox = 0, oy = 0; const call = s.call; s.call = null;
      for (let i = 0; i < n; i++) {
        const xi = x[i], yi = y[i], cx = Math.min(gw - 1, Math.max(0, xi / w * gw | 0)), cy = Math.min(gh - 1, Math.max(0, yi / h * gh | 0)); let m = 0, sx = 0, sy = 0, px = 0, py = 0, ax = 0, ay = 0;
        for (let gy = Math.max(0, cy - 1); gy <= Math.min(gh - 1, cy + 1); gy++) for (let gx = Math.max(0, cx - 1); gx <= Math.min(gw - 1, cx + 1); gx++) for (let j = head[gy * gw + gx]; j >= 0; j = nxt[j]) { if (j === i) continue; const dx = x[j] - xi, dy = y[j] - yi, d2 = dx * dx + dy * dy; if (d2 > R2 || d2 === 0) continue; m++; sx += vx[j]; sy += vy[j]; px += dx; py += dy; if (d2 < S2) { const f = o.sep * .16 * (1 / Math.sqrt(d2) - 1 / S) * 4; ax -= dx * f; ay -= dy * f; } }
        if (m) { ax += (sx / m - vx[i]) * .055 * o.al + px / m * .0016 * o.co; ay += (sy / m - vy[i]) * .055 * o.al + py / m * .0016 * o.co; }
        for (let k = 0; k < o.hawks; k++) { const q = s.hk[k], dx = xi - q.x, dy = yi - q.y, d = Math.sqrt(dx * dx + dy * dy) || 1; if (d < 105) { const f = (1 - d / 105) * .8; ax += dx / d * f; ay += dy / d * f; } }
        if (call) { const dx = call[0] - xi, dy = call[1] - yi, d = Math.sqrt(dx * dx + dy * dy) || 1; if (call[2] > 0) { ax += dx / d * .16; ay += dy / d * .16; } else if (d < 150) { ax -= dx / d * (1 - d / 150) * 1.1; ay -= dy / d * (1 - d / 150) * 1.1; } }
        const M = 55; if (xi < M) ax += (1 - xi / M) * .3; else if (xi > w - M) ax -= (1 - (w - xi) / M) * .3; if (yi < M) ay += (1 - yi / M) * .3; else if (yi > floor - M) ay -= Math.min(1.6, 1 - (floor - yi) / M) * .3;
        let a = vx[i] + ax, b = vy[i] + ay; const v = Math.sqrt(a * a + b * b) || 1, V = v > 3.7 ? 3.7 : v < 2.1 ? 2.1 : v; vx[i] = a = a / v * V; vy[i] = b = b / v * V; ox += a / V; oy += b / V;
      }
      for (let i = 0; i < n; i++) { x[i] = Math.min(w + 20, Math.max(-20, x[i] + vx[i])); y[i] = Math.min(h, Math.max(-20, y[i] + vy[i])); s.f[i] += .22 + (i % 7) * .02; } s.order += (100 * Math.sqrt(ox * ox + oy * oy) / Math.max(1, n) - s.order) * .05;
      for (let k = 0; k < o.hawks; k++) { const q = s.hk[k]; let tx, ty; if (--q.rest > 0) { tx = q.x < w / 2 ? -40 : w + 40; ty = -30; } else { let b = 1e9; for (let i = 0; i < n; i += 2) { const d = (x[i] - q.x) ** 2 + (y[i] - q.y) ** 2; if (d < b) { b = d; tx = x[i]; ty = y[i]; } } if (q.rest < -330) q.rest = 330; } const dx = tx - q.x, dy = ty - q.y, d = Math.sqrt(dx * dx + dy * dy) || 1; q.vx += dx / d * .13; q.vy += dy / d * .13; const v = Math.sqrt(q.vx * q.vx + q.vy * q.vy) || 1, V = Math.min(v, 3.9); q.vx *= V / v; q.vy *= V / v; q.x = Math.min(w + 60, Math.max(-60, q.x + q.vx)); q.y = Math.min(floor, Math.max(-60, q.y + q.vy)); }
      if (s.t % 30 === 0) s.groups = this.count(s);
    },
    count(s) { const { n, x, y } = s, up = Array.from({ length: n }, (_, i) => i), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }; near(s, 34); const { head, nxt, gw, gh } = s; for (let c = 0; c < gw * gh; c++) for (let i = head[c]; i >= 0; i = nxt[i]) for (const e of [0, 1, gw - 1, gw, gw + 1]) { const q = c + e; if (q >= gw * gh) continue; for (let j = e ? head[q] : nxt[i]; j >= 0; j = nxt[j]) if ((x[i] - x[j]) ** 2 + (y[i] - y[j]) ** 2 < 34 * 34) up[top(i)] = top(j); } const m = {}; for (let i = 0; i < n; i++) { const t = top(i); m[t] = (m[t] || 0) + 1; } return Object.values(m).filter(v => v > 3).length; },
    touch(s, o, a) { if (a.tool === 'add') { if (a.t % 2 === 0 && s.n < 880) { this.born(s, s.n, a.x, a.y); s.n++; } } else s.call = [a.x, a.y, a.tool === 'call' ? 1 : -1]; },
    draw(g, s, o, k) {
      W.still(g, s, 'sky', k, s.w, s.h, g => { const { w, h } = s; ['#7f8fd8', '#9d94dc', '#c79bd3', '#f0a9b4', '#ffc49a', '#ffdc9e'].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, h * [0, .22, .4, .56, .7, .8][i], w, h); }); g.fillStyle = '#fff1c9'; g.beginPath(); W.rr(g, w * .7, h * .6, h * .17, h * .17, h * .045); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; for (const [a, b, c] of [[.08, .14, .16], [.13, .19, .2], [.5, .3, .18], [.46, .345, .13], [.74, .1, .14]]) { g.beginPath(); W.rr(g, w * a, h * b, w * c, h * .05, h * .025); g.fill(); } for (const [c, y, a, p] of [['#8c6fb0', .8, .035, 2], ['#4d4080', .87, .045, 5]]) { g.fillStyle = c; for (let i = 0; i < 24; i++) g.fillRect(w / 24 * i - 1, h * (y + a * Math.round(3 * Math.sin(i * .8 + p) + Math.sin(i * 2.1 + p)) / 4), w / 24 + 2, h); } });
      for (const [q, c] of [[0, '#171d45'], [1, '#2b2f66']]) { g.fillStyle = c; g.beginPath(); for (let i = q; i < s.n; i += 2) { const v = Math.sqrt(s.vx[i] ** 2 + s.vy[i] ** 2) || 1, ux = s.vx[i] / v, uy = s.vy[i] / v, x = s.x[i], y = s.y[i], f = 4.6 + 3.2 * Math.sin(s.f[i]); g.moveTo(x + ux * 7.5, y + uy * 7.5); g.lineTo(x - ux * 3 - uy * f, y - uy * 3 + ux * f); g.lineTo(x - ux * 1.6, y - uy * 1.6); g.lineTo(x - ux * 3 + uy * f, y - uy * 3 - ux * f); g.closePath(); } g.fill(); }
      for (let i = 0; i < o.hawks; i++) { const q = s.hk[i], v = Math.sqrt(q.vx ** 2 + q.vy ** 2) || 1, ux = q.vx / v, uy = q.vy / v, f = 17 + 3 * Math.sin(s.t * .12 + i), P = (a, b) => g.lineTo(q.x + ux * a - uy * b, q.y + uy * a + ux * b); g.fillStyle = '#b3402e'; g.beginPath(); P(15, 0); P(4, 4); P(1, f); P(-6, f * .9); P(-4, 5); P(-15, 6); P(-15, -6); P(-4, -5); P(-6, -f * .9); P(1, -f); P(4, -4); g.fill(); g.fillStyle = '#ffd9a0'; g.beginPath(); P(16, 0); P(9, 2.6); P(9, -2.6); g.fill(); }
    },
    say: (s, o) => `${s.n} birds in ${s.groups === 1 ? 'one group' : s.groups + ' groups'}. Flying the same way: ${pct(s.order)}.`, lines: [['Flying the same way, %', C.blue], ['Groups', C.orange]], floor: 0, top: 100, measure: s => [s.order, s.groups],
    tries: [{ q: 'Switch off one rule: nobody looks which way the neighbors fly. What becomes of the flock?', a: ['A messy cloud, like flies', 'One long line', 'It flies on as before'], ok: 0, set: { al: 0, hawks: 0 }, sec: 8, t: 'They still stay close, but nobody agrees on a way. The cloud just hangs there and buzzes.' },
      { q: 'No bird is the boss. A hawk dives in. What does the flock do?', a: ['It opens and closes again', 'Everybody follows the oldest bird', 'It drops to the ground'], ok: 0, set: { hawks: 1, see: 70 }, go(s) { s.hk[0].rest = 0; s.hk[0].x = s.w * .5; s.hk[0].y = 10; }, sec: 9, t: 'Only the birds near the hawk turn away, and their neighbors copy them. From far it looks like one big animal.' },
      { q: 'Every bird now sees only the very nearest ones. What happens?', a: ['Many small groups', 'One big flock', 'They crash all the time'], ok: 0, set: { see: 20, hawks: 0 }, sec: 9, t: 'Groups that don\'t see each other can\'t find each other. A big flock needs eyes that reach a bit further.' }],
    why: 'Each bird follows three small rules: don\'t bump, fly the way your neighbors fly, stay near them. A turn made by one bird is copied by the next and runs through the whole flock like a wave.',
    real: 'Starlings and schools of fish move this way. Films use the same three rules for bats, fish and crowds, and drones can fly together with them.', honest: 'Real birds fly in three dimensions, feel the wind and seem to watch about six or seven neighbors, near or far. Here nobody ever gets caught: the hawk only scares.',
  });

  // ---------- Clever slime ----------
  const CELL = 3, NODE = 9;
  W.add({
    id: 'slime', bg: '#14120d', hint: 'Tap to lay out food. The slime builds a road to it.', seed: 11, warm: 40, mwarm: 260, vs: ['fade', .05, .3],
    sets: [['Ten towns', {}], ['Free slime', { towns: 0 }], ['Fine lace', { towns: 0, eye: 14, wide: .4 }], ['Fat roads', { towns: 6, fade: .06, eye: 30 }], ['Restless', { towns: 0, wide: 1.2, eye: 34 }]],
    ctl: [{ k: 'towns', n: 'Food at the start', v: 10, min: 0, max: 16, f: String, lo: 'none', hi: '16', re: 1 }, { k: 'n', n: 'How much slime', v: 1, min: .3, max: 1.6, st: .1, re: 1 }, { k: 'eye', n: 'How far ahead it smells', v: 24, min: 8, max: 44, lo: 'near', hi: 'far' }, { k: 'wide', n: 'How far left and right it smells', v: .6, min: .2, max: 1.4, st: .1, lo: 'narrow', hi: 'wide' }, { k: 'fade', n: 'Old trails dry up', v: .12, min: .03, max: .35, st: .01, lo: 'slowly', hi: 'fast' }],
    tools: [['food', '🥚', 'Food'], ['wipe', '🧽', 'Wipe'], ['wall', '🧱', 'Wall'], ['pour', '💧', 'More slime']],
    make(s, o) { s.gw = Math.ceil(s.w / CELL); s.gh = Math.ceil(s.h / CELL); s.f = new Float32Array(s.gw * s.gh); s.b = new Float32Array(s.gw * s.gh); s.wall = new Uint8Array(s.gw * s.gh); s.max = 9000; s.n = Math.min(s.max, Math.round(5600 * s.a * o.n) + 150); for (const k of ['x', 'y', 'd']) s[k] = new Float32Array(s.max); for (let i = 0; i < s.n; i++) { s.x[i] = s.R() * s.w; s.y[i] = s.R() * s.h; s.d[i] = s.R() * TAU; } s.food = []; let tries = 0; const min = Math.min(s.w, s.h) * .22; while (s.food.length < o.towns && tries++ < 900) { const p = [s.w * (.09 + .82 * s.R()), s.h * (.1 + .8 * s.R())]; if (s.food.every(q => Math.hypot(p[0] - q[0], p[1] - q[1]) > min * (1 - tries / 1000))) s.food.push(p); } s.used = 100; },
    smell(s, x, y) { const i = x / CELL | 0, j = y / CELL | 0; return x < 0 || y < 0 || i >= s.gw || j >= s.gh ? -1 : s.wall[j * s.gw + i] ? -1 : s.f[j * s.gw + i]; },
    step(s, o) {
      const { x, y, d, f, b, gw, gh, wall } = s, E = o.eye, A = o.wide, T = .5, V = 1.7;
      for (let i = 0; i < s.n; i++) {
        const a = d[i], X = x[i], Y = y[i], m = this.smell(s, X + Math.cos(a) * E, Y + Math.sin(a) * E), l = this.smell(s, X + Math.cos(a - A) * E, Y + Math.sin(a - A) * E), r = this.smell(s, X + Math.cos(a + A) * E, Y + Math.sin(a + A) * E); let t = a; if (m < l || m < r) { if (m < l && m < r) t += s.R() < .5 ? T : -T; else t += l > r ? -T : T; }
        const nx = X + Math.cos(t) * V, ny = Y + Math.sin(t) * V, c = (ny / CELL | 0) * gw + (nx / CELL | 0); if (nx < 1 || ny < 1 || nx >= s.w - 1 || ny >= s.h - 1 || wall[c]) d[i] = s.R() * TAU; else { x[i] = nx; y[i] = ny; d[i] = t; f[c] = Math.min(30, f[c] + 1.1); }
      }
      for (const p of s.food) { const cx = p[0] / CELL | 0, cy = p[1] / CELL | 0; for (let q = -2; q < 3; q++) for (let r = -2; r < 3; r++) { const c = (cy + q) * gw + cx + r; if (cy + q > 0 && cy + q < gh - 1 && cx + r > 0 && cx + r < gw - 1) f[c] = 34; } }
      const keep = (1 - o.fade) / 3; for (let j = 0; j < gh; j++) { let c = j * gw; b[c] = f[c] * keep * 3; for (let i = 1; i < gw - 1; i++) { c++; b[c] = (f[c - 1] + f[c] + f[c + 1]) * keep; } b[c + 1] = f[c + 1] * keep * 3; } f.set(b.subarray(0, gw), 0); f.set(b.subarray(gw * gh - gw), gw * gh - gw); for (let c = gw; c < gw * gh - gw; c++) f[c] = (b[c - gw] + b[c] + b[c + gw]) * .33333;
      if (s.t % 20 === 0) { let n = 0; for (let c = 0; c < f.length; c++) if (f[c] > 2.5) n++; s.used = 100 * n / f.length; }
    },
    touch(s, o, a) {
      if (a.tool === 'food') { if (a.ph === 0) { const i = s.food.findIndex(p => Math.hypot(p[0] - a.x, p[1] - a.y) < 16); s.hold = i < 0 && s.food.length < 40 ? s.food.push([a.x, a.y]) - 1 : i; } else if (a.ph === 1 && s.food[s.hold]) s.food[s.hold] = [a.x, a.y]; return; }
      if (a.tool === 'pour') { for (let i = 0; i < 25 && s.n < s.max; i++) { const k = s.n++; s.x[k] = Math.min(s.w - 2, Math.max(2, a.x + (s.R() - .5) * 20)); s.y[k] = Math.min(s.h - 2, Math.max(2, a.y + (s.R() - .5) * 20)); s.d[k] = s.R() * TAU; } return; }
      const r = a.tool === 'wall' ? 2.6 : 7, cx = a.x / CELL, cy = a.y / CELL; for (let j = Math.max(0, cy - r | 0); j < Math.min(s.gh, cy + r + 1); j++) for (let i = Math.max(0, cx - r | 0); i < Math.min(s.gw, cx + r + 1); i++) if ((i - cx) ** 2 + (j - cy) ** 2 <= r * r) { const c = j * s.gw + i; s.f[c] = 0; s.wall[c] = a.tool === 'wall' ? 1 : 0; }
      if (a.tool === 'wipe') s.food = s.food.filter(p => a.ph !== 0 || Math.hypot(p[0] - a.x, p[1] - a.y) > 12);
    },
    draw(g, s) { const L = this.ramp || (this.ramp = W.ramp(['#14120d', '#3a3110', '#8a7210', '#e8c20f', '#fff08a', '#fffbe0'], 256)), p = W.pic(s, 'pic', s.gw, s.gh), wall = W.abgr(104, 116, 150); for (let c = 0; c < s.f.length; c++) p.px[c] = s.wall[c] ? wall : L[Math.min(255, s.f[c] * 13 | 0)]; W.show(g, p, 0, 0, s.gw * CELL, s.gh * CELL, true); for (const [x, y] of s.food) W.block(g, x - NODE, y - NODE, NODE * 2, NODE * 2, 5, '#ff7ac8', '#a83a78'); },
    say: s => `${s.food.length ? s.food.length + ' heaps of food. ' : ''}Slime covers ${pct(s.used)} of the ground.`, lines: [['Ground covered, %', '#c79f00']], floor: 0, measure: s => [s.used],
    tries: [{ q: 'The slime starts everywhere. Ten heaps of food lie around. What will it look like soon?', a: ['A net of roads between the heaps', 'One ball in the middle', 'It covers everything evenly'], ok: 0, sec: 9, t: 'Trails that many use grow stronger, the others dry up. What is left is a net of roads with few detours.' },
      { q: 'Somebody wipes out the whole middle. What does the slime do?', a: ['It builds new roads across', 'It stays away for ever', 'It dies'], ok: 0, go(s) { for (let j = 0; j < s.gh; j++) for (let i = 0; i < s.gw; i++) if (Math.abs(i / s.gw - .5) < .17) s.f[j * s.gw + i] = 0; for (let i = 0; i < s.n; i++) if (Math.abs(s.x[i] / s.w - .5) < .17) s.x[i] = s.R() * s.w * .3; }, sec: 9, t: 'Nobody has to give the order. New slime wanders in, finds a smell, and the roads close again.' },
      { q: 'Trails now stay wet for much longer. What changes?', a: ['Fewer, fatter roads', 'More and finer roads', 'Nothing'], ok: 0, vs: ['fade', .04, .3], sec: 9, t: 'A strong old smell pulls everybody onto the same road. When trails dry fast, small new ways get a chance.' }],
    why: 'Each bit of slime smells at three points in front of it, turns to the strongest smell and leaves some smell itself. Good ways get used more, so they smell more, so they get used more.',
    real: 'The yellow slime mold Physarum lives on old wood. Researchers laid out oat flakes like the towns around Tokyo, and it grew a net much like the real railway.', honest: 'Real slime mold is one living being with pulsing tubes, not thousands of tiny walkers. The walkers only make very similar pictures.',
  });

  // ---------- Fireflies ----------
  W.add({
    id: 'glow', bg: '#0b1a2b', hint: 'Tap: your light makes the flies around it blink at once.', seed: 3, mwarm: 900, vs: ['see', 40, 200],
    sets: [['Warm night', {}], ['Short sight', { see: 45 }], ['Everybody different', { mix: .5 }], ['Quick learners', { nudge: .12 }]],
    ctl: [{ k: 'nudge', n: 'How much a flash hurries the others', v: .04, min: 0, max: .15, st: .01, lo: 'not at all', hi: 'a lot' }, { k: 'see', n: 'How far they see', v: 130, min: 30, max: 260, st: 10, lo: 'near', hi: 'far' }, { k: 'mix', n: 'Own speed', v: .06, min: 0, max: .5, st: .02, lo: 'all the same', hi: 'all different' }, { k: 'n', n: 'How many flies', v: 1, min: .3, max: 2, st: .1, re: 1 }],
    tools: [['lamp', '💡', 'Your light'], ['mess', '🔀', 'Mix them up'], ['add', '➕', 'More flies']],
    make(s, o) { s.n = Math.round(230 * s.a * o.n) + 16; for (const k of ['x', 'y', 'p', 'v', 'b', 'a']) s[k] = new Float32Array(900); for (let i = 0; i < s.n; i++) this.born(s, i, s.w * (.03 + .94 * s.R()), s.h * (.1 + .78 * s.R())); s.sync = 0; s.lamp = null; s.all = 0; },
    born(s, i, x, y) { s.x[i] = x; s.y[i] = y; s.p[i] = s.R(); s.v[i] = s.R() * 2 - 1; s.a[i] = s.R() * TAU; s.b[i] = 0; },
    step(s, o) {
      const { x, y, p, b, n } = s, R2 = o.see * o.see, now = []; let cx = 0, cy = 0;
      for (let i = 0; i < n; i++) { p[i] += (1 + s.v[i] * o.mix) / 100; b[i] *= s.calm ? .97 : .945; s.a[i] += (s.R() - .5) * .35; x[i] = Math.min(s.w - 6, Math.max(6, x[i] + Math.cos(s.a[i]) * .28)); y[i] = Math.min(s.h * .9, Math.max(8, y[i] + Math.sin(s.a[i]) * .22)); if (p[i] >= 1) now.push(i); }
      for (let q = 0; q < now.length; q++) { const i = now[q]; p[i] = 0; b[i] = 1; for (let j = 0; j < n; j++) if (p[j] > .1 && p[j] < 1) { const d = (x[i] - x[j]) ** 2 + (y[i] - y[j]) ** 2; if (d < R2 && d > 0) { p[j] *= 1 + o.nudge; if (p[j] >= 1) now.push(j); } } }
      if (now.length > n * .5 && s.t - s.all > 50) { s.all = s.t; s.snd.push([660, .12, 'sine', .04]); } for (let i = 0; i < n; i++) { cx += Math.cos(p[i] * TAU); cy += Math.sin(p[i] * TAU); } s.sync += (100 * Math.sqrt(cx * cx + cy * cy) / Math.max(1, n) - s.sync) * .05;
    },
    touch(s, o, a) { if (a.tool === 'add') { if (a.t % 4 === 0 && s.n < 880) this.born(s, s.n++, a.x, a.y); return; } if (a.tool === 'lamp') { if (a.t % 100) return; s.lamp = { x: a.x, y: a.y, t: s.t }; } for (let i = 0; i < s.n; i++) if ((s.x[i] - a.x) ** 2 + (s.y[i] - a.y) ** 2 < 130 ** 2) { if (a.tool === 'lamp') { s.p[i] = 0; s.b[i] = 1; } else s.p[i] = s.R(); } },
    draw(g, s, o, k) {
      W.still(g, s, 'night', k, s.w, s.h, g => { const { w, h } = s, r = W.rng(9); ['#0b1a2b', '#0f2436', '#143040'].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, h * [0, .4, .66][i], w, h); }); g.fillStyle = '#e9f0c8'; g.beginPath(); W.rr(g, w * .8, h * .1, 34, 34, 11); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 40; i++) g.fillRect(r() * w, r() * h * .45, 1.6, 1.6); for (const [c, y, z] of [['#0f2c33', .8, 1], ['#0a2026', .9, 1.5]]) { g.fillStyle = c; g.fillRect(0, h * y, w, h); for (let x = r() * 20; x < w; x += (18 + r() * 30) * z) { const b = (14 + r() * 12) * z, t = (46 + r() * 60) * z; for (let i = 0; i < 4; i++) g.fillRect(x - b * (.4 + i * .2) / 1, h * y - t + t * i * .24, b * (.8 + i * .4), t * .26); } } });
      if (!this.spot) { const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), r = q.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(240,255,140,.95)'); r.addColorStop(.16, 'rgba(220,250,90,.62)'); r.addColorStop(.5, 'rgba(170,220,60,.16)'); r.addColorStop(1, 'rgba(120,200,60,0)'); q.fillStyle = r; q.fillRect(0, 0, 64, 64); this.spot = c; }
      g.fillStyle = '#58682f'; for (let i = 0; i < s.n; i++) g.fillRect(s.x[i] - 1.6, s.y[i] - 1.6, 3.2, 3.2); g.globalCompositeOperation = 'lighter'; const top = s.calm ? .6 : 1; for (let i = 0; i < s.n; i++) if (s.b[i] > .04) { g.globalAlpha = s.b[i] * top; const r = 12 + 14 * s.b[i]; g.drawImage(this.spot, s.x[i] - r, s.y[i] - r, r * 2, r * 2); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#f6ffc2'; for (let i = 0; i < s.n; i++) if (s.b[i] > .3) g.fillRect(s.x[i] - 1.7, s.y[i] - 1.7, 3.4, 3.4);
      if (s.lamp && s.t - s.lamp.t < 40) { g.strokeStyle = `rgba(255,240,160,${.5 * (1 - (s.t - s.lamp.t) / 40)})`; g.lineWidth = 3; g.beginPath(); g.arc(s.lamp.x, s.lamp.y, 20 + (s.t - s.lamp.t) * 2.8, 0, TAU); g.stroke(); }
    },
    say: s => `${s.n} fireflies. Blinking together: ${pct(s.sync)}.`, lines: [['Together, %', '#9aa800']], floor: 0, top: 100, measure: s => [s.sync],
    tries: [{ q: 'No conductor, no clock. Every fly only gets a bit faster when it sees a flash. After half a minute they…', a: ['blink all together', 'blink in turns', 'stop blinking'], ok: 0, set: { nudge: .08, see: 200 }, sec: 14, t: 'Each flash pulls the others a little along. Small groups form, swallow each other, and in the end the whole meadow blinks as one.' },
      { q: 'Now they only see their next neighbors. What do you get?', a: ['Patches and waves of light', 'All together, just as fast', 'Darkness'], ok: 0, set: { see: 45, nudge: .06, n: 1.6 }, sec: 14, t: 'News travels from neighbor to neighbor. So the flash runs over the meadow instead of coming everywhere at once.' },
      { q: 'Every fly has its very own speed, some fast, some slow. Do they still agree?', a: ['No, it stays a mess', 'Yes, all together', 'Yes, but twice as fast'], ok: 0, set: { mix: .5, nudge: .02, see: 80 }, sec: 12, t: 'They are too different: the pull of the others is too small to hold them together.' }],
    why: 'A fly has a small clock inside. It blinks when the clock is full. Seeing a flash fills the clock a bit faster, so two flies that are almost in step get exactly in step, and stay there.',
    real: 'Some fireflies in Southeast Asia and in the Great Smoky Mountains really do this. The cells that make your heart beat find their common beat in a similar way, and so does an audience that claps in time.', honest: 'We guess a simple clock for every fly. Real fireflies have pauses, answer patterns, and mostly blink to find a partner.',
  });
})(typeof module !== 'undefined' ? require('./core.js') : Worlds);
