'use strict';
// Everything around the rocket: sky, stars, clouds, the ground and the round world below.
// The trick: things close to you are true to size, things far away shrink. So the pad gets smaller as you climb, until it is a planet.
(() => {
  const W = RY.worlds, TAU = Math.PI * 2, { sin, cos, min, max, abs, exp, hypot, PI } = Math, smooth = RY.smooth;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), seen = new Map(), hex = h => { let v = seen.get(h); if (!v) seen.set(h, v = rgb(h)); return v; };
  const mix = RY.mix = (a, b, f) => { const p = Array.isArray(a) ? a : hex(a), q = Array.isArray(b) ? b : hex(b); return p.map((v, i) => v + (q[i] - v) * f); }, css = v => Array.isArray(v) ? `rgb(${v[0] | 0},${v[1] | 0},${v[2] | 0})` : v;
  const NIGHT = '#070b22', SPACE = '#04071a', STEPS = [0, .1, .26, .5, .78, 1.02];
  const ramp = (sky, f) => { if (f <= 0) return hex(sky[0]); for (let i = 1; i < 6; i++) if (f < STEPS[i]) return mix(sky[i - 1], sky[i], (f - STEPS[i - 1]) / (STEPS[i] - STEPS[i - 1])); return hex(SPACE); };

  // stars and clouds: the same every time
  const r1 = RY.dice(11), clouds = Array.from({ length: 170 }, (q, i) => ({ s: (r1() - .5) * TAU * 2e5 * (i < 60 ? .12 : 1), h: 1700 + r1() * 5200, w: 700 + r1() * 1900, k: 3 + (r1() * 3 | 0), f: r1() })); let starry = null;
  const starfield = () => { const k = document.createElement('canvas'), n = 900, r = RY.dice(3); k.width = k.height = n * 2; const g = k.getContext('2d'); for (let i = 0; i < 520; i++) { const a = r() * TAU, d = Math.sqrt(r()) * n, z = r(), s = z < .75 ? 2 : z < .95 ? 3.4 : 5; g.globalAlpha = .35 + r() * .65; g.fillStyle = ['#fff', '#fff', '#cfe0ff', '#ffe9c4'][r() * 4 | 0]; g.fillRect(n + cos(a) * d, n + sin(a) * d, s, s); } return k; };
  const trees = Array.from({ length: 70 }, (q, i) => { const r = RY.dice(100 + i), l = r() < .75; return { x: l ? -260 - r() * 3200 : 90 + r() * 900, h: 9 + r() * 12, c: ['#3f9a4d', '#4db05a', '#2f8545'][i % 3] }; });

  // how the picture is laid out this time. px: pixels per meter for the rocket
  RY.look = (w, wide, high, px, cy) => {
    const s = w.ship, b = W[s.body], r = hypot(s.x, s.y), ux = s.x / r, uy = s.y / r, ang = Math.atan2(uy, ux), z = max(.5, r - b.R - RY.ground(b, ang).h), top = b.air ? b.air.top : 25e3, D = high * (.4 - .13 * smooth(0, top, z)), off = D * (1 - exp(-z * px / D)), k = off / z, sx = wide / 2, sy = cy;
    const sun = RY.wrap(ang - RY.sun(s.body, w.t)), day = b.kind === 'star' ? 1 : smooth(-.2, .25, cos(sun));
    return { w, b, r, ux, uy, ang, z, D, k, off, sx, sy, px, W: wide, H: high, yc: sy + r * k, sun, day, alt: r - b.R,
      at(x, y) { const dx = x - s.x, dy = y - s.y, lx = dx * uy - dy * ux, ly = dx * ux + dy * uy, d = hypot(lx, ly), q = d < .01 ? px : D * (1 - exp(-d * px / D)) / d; return [sx + lx * q, sy - ly * q, q]; } };
  };

  RY.drawSky = (g, v, t) => {
    const { b, W: w, H: h, sx, sy, alt, day } = v; let dark = 1;
    if (b.sky && alt < b.air.top * 1.15) { const n = 14, span = 5000 + alt * .7; for (let i = 0; i < n; i++) { const f = (alt + (v.sy / h - (i + .5) / n) * span) / b.air.top, c = mix(ramp(b.sky, f), NIGHT, (1 - day) * .82); g.fillStyle = css(c); g.fillRect(0, Math.floor(h * i / n), w, Math.ceil(h / n) + 1); } dark = max(smooth(.35, .8, alt / b.air.top), 1 - day); } else { g.fillStyle = SPACE; g.fillRect(0, 0, w, h); }
    if (dark > .02) { starry = starry || starfield(); g.save(); g.globalAlpha = dark; g.translate(sx, sy); g.rotate(v.ang - PI / 2); const q = hypot(w, h) * .62; g.drawImage(starry, -q, -q, q * 2, q * 2); g.restore(); }
    // the star, and other worlds in the direction where they really are
    const far = min(w, h) * .4, put = a => [sx + sin(a) * far, sy - cos(a) * far * 1.02]; if (b.kind !== 'star') { const [x, y] = put(v.sun), r = 17; g.fillStyle = 'rgba(255,225,130,.16)'; for (const k of [3.2, 2.2, 1.5]) { g.beginPath(); g.arc(x, y, r * k, 0, TAU); g.fill(); } g.fillStyle = '#ffe58a'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = '#fff6d0'; g.beginPath(); g.arc(x - 3, y - 3, r * .6, 0, TAU); g.fill(); }
    const show = [...b.kids]; if (b.up && b.up !== 'lantern') show.push(b.up, ...W[b.up].kids.filter(i => i !== b.id)); const me = RY.abs(b.id, v.w.t);
    for (const id of show) { const p = RY.abs(id, v.w.t), dx = p.x - me.x - v.w.ship.x, dy = p.y - me.y - v.w.ship.y, d = hypot(dx, dy), r = max(3, min(far * .9, Math.asin(min(1, W[id].R / d)) * 1100)), [x, y] = put(RY.wrap(v.ang - Math.atan2(dy, dx))); RY.ball(g, id, x, y, r, 0, v.w.t, v.ang); }
  };

  // a world as a ball: used in the sky, on the map and far below you. turn: which angle of the world is up
  RY.ball = (g, id, x, y, r, soft, t, turn = PI / 2) => {
    const b = W[id], c = b.col; if (b.air && soft !== 0 && r > 3) for (let i = 3; i > 0; i--) { g.fillStyle = css(mix(b.sky[2], b.sky[1], i / 4)); g.globalAlpha = .16; g.beginPath(); g.arc(x, y, r * (1 + b.air.top / b.R * .33 * i), 0, TAU); g.fill(); } g.globalAlpha = 1;
    g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = b.seas ? c[3] : c[0]; g.fill(); if (r < 4) { g.restore(); return; } g.clip(); g.translate(x, y); g.rotate(turn - PI / 2);
    if (b.kind === 'star') { g.fillStyle = c[3]; g.beginPath(); g.arc(0, 0, r * .72, 0, TAU); g.fill(); }
    else if (b.kind === 'giant') { g.rotate(PI / 2 - turn); [[-.8, .2, 3], [-.45, .16, 1], [-.12, .3, 3], [.28, .2, 1], [.55, .1, 2], [.75, .2, 3]].forEach(([a, k, i]) => { g.fillStyle = c[i]; g.fillRect(-r, a * r, r * 2, k * r); }); g.fillStyle = c[2]; g.beginPath(); g.ellipse(r * .3, r * .08, r * .2, r * .1, 0, 0, TAU); g.fill(); }
    else if (b.seas) { const long = TAU * b.R / 1000; let from = b.seas[b.seas.length - 1][1] - long; const cr = RY.dice(9); for (const [s0, s1] of b.seas) { const n = 10; g.beginPath(); for (let i = 0; i <= n; i++) { const a = (from + (s0 - from) * i / n) * 1000 / b.R; g.lineTo(sin(a) * r * 1.02, -cos(a) * r * 1.02); } for (let i = n; i >= 0; i--) { const a = (from + (s0 - from) * i / n) * 1000 / b.R, k = .5 + cr() * .16 - .12 * abs(i / n - .5); g.lineTo(sin(a) * r * k, -cos(a) * r * k); } g.closePath(); g.fillStyle = c[0]; g.fill(); from = s1; } g.fillStyle = c[0]; for (const [a, d, k] of [[1, .25, .16], [3.4, .2, .1], [5, .36, .07]]) { g.beginPath(); g.ellipse(cos(a) * d * r, sin(a) * d * r, k * r, k * r * .6, a, 0, TAU); g.fill(); } g.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 9; i++) { const a = cr() * TAU, d = cr() * .85; g.beginPath(); g.ellipse(cos(a) * d * r, sin(a) * d * r, r * (.08 + cr() * .1), r * .035, a + 1.5, 0, TAU); g.fill(); } }
    else { const cr = RY.dice(RY.hash(id)); for (let i = 0; i < 13; i++) { const a = cr() * TAU, d = Math.sqrt(cr()) * .95, k = .05 + cr() * .13; g.fillStyle = c[i % 3 ? 1 : 2]; g.globalAlpha = .55; g.beginPath(); g.arc(cos(a) * d * r, sin(a) * d * r, k * r, 0, TAU); g.fill(); g.globalAlpha = 1; g.fillStyle = c[0]; g.beginPath(); g.arc(cos(a) * d * r + k * r * .16, sin(a) * d * r + k * r * .16, k * r * .82, 0, TAU); g.fill(); } if (id === 'cinder') { g.strokeStyle = c[3]; g.lineWidth = r * .03; for (let i = 0; i < 5; i++) { const a = cr() * TAU, d = cr() * .6; g.beginPath(); g.moveTo(cos(a) * d * r, sin(a) * d * r); g.lineTo(cos(a + .3) * (d + .3) * r, sin(a + .3) * (d + .3) * r); g.stroke(); } } }
    g.restore(); if (b.kind !== 'star') { const a = RY.wrap(turn - RY.sun(id, t)); g.save(); g.beginPath(); g.arc(x, y, r + .6, 0, TAU); g.clip(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(5,8,32,.5)'; g.fillRect(-r - 1, r * .1, r * 2 + 2, r + 2); g.fillStyle = 'rgba(5,8,32,.22)'; g.fillRect(-r - 1, -r * .16, r * 2 + 2, r * .26); g.restore(); }
  };

  const X = new Float64Array(140), Y = new Float64Array(140), wet = new Uint8Array(140);
  RY.drawGround = (g, v, t, target) => {
    const { b, W: w, H: h, k, sx, yc, day } = v, Rk = b.R * k; if (b.kind === 'star') { RY.ball(g, b.id, sx, yc, Rk, 1, t, v.ang); return; }
    if (Rk < 2600) { RY.ball(g, b.id, sx, yc, Rk, 1, v.w.t, v.ang); if (target != null) flag(g, v, target, t); return; } // seen from far: a ball
    if (b.air && v.alt > b.air.top * .35) for (let i = 4; i > 0; i--) { g.globalAlpha = .13 * (1 + smooth(.3, 1, v.alt / b.air.top)) * (.25 + .75 * day); g.fillStyle = b.sky[i > 2 ? 2 : 1]; g.beginPath(); g.arc(sx, yc, (b.R + b.air.top * i * .2) * k, 0, TAU); g.fill(); } g.globalAlpha = 1;
    const shade = c => css(mix(c, NIGHT, (1 - day) * .62)); if (b.air) for (const c of clouds) cloud(g, v, c, day, b);
    const n = 110, half = min(1.5, w / 2 / Rk * 1.12 + .0001), close = Rk > 14000; for (let i = 0; i <= n; i++) { const d = (i / n * 2 - 1) * half, q = RY.ground(b, v.ang - d), r = (b.R + q.h) * k; X[i] = sx + sin(d) * r; Y[i] = yc - cos(d) * r; wet[i] = q.wet ? 1 : 0; }
    const strip = (i0, i1, a, z, col) => { g.beginPath(); for (let i = i0; i <= i1; i++) g.lineTo(X[i], Y[i] + a); if (z == null) { g.lineTo(X[i1], h + 40); g.lineTo(X[i0], h + 40); } else for (let i = i1; i >= i0; i--) g.lineTo(X[i], Y[i] + z); g.closePath(); g.fillStyle = col; g.fill(); };
    if (b.kind === 'giant') { strip(0, n, 0, null, shade(b.col[0])); [[18, 30, 3], [46, 22, 1], [84, 40, 3], [140, 30, 2]].forEach(([a, q, c]) => strip(0, n, a, a + q, shade(b.col[c]))); return; }
    let i = 0; while (i < n) { let j = i + 1; while (j < n && wet[j] === wet[i]) j++; if (wet[i]) { strip(i, j, 0, null, shade(b.col[3])); strip(i, j, 0, 5, shade('#8fd0ff')); strip(i, j, 34, null, shade('#256fc4')); } else { strip(i, j, 0, null, shade(b.col[1])); strip(i, j, 0, close ? 15 : 26, shade(b.col[0])); strip(i, j, 0, 4, shade(mix(b.col[0], '#ffffff', .35))); strip(i, j, 58, null, shade(b.col[2])); } i = j; }
    if (b.holes && k > .004) { const r = RY.dice(5); for (let m = 0; m < 26; m++) { const x = ((r() * 60 - (RY.arc(b, v.ang) * k / 40)) % 60 + 60) % 60 / 60 * w; const idx = max(0, min(n, Math.round(x / w * n))), y = Y[idx] + 22 + r() * 60; g.fillStyle = shade(b.col[2]); g.globalAlpha = .35; g.beginPath(); g.ellipse(x, y, 6 + r() * 16, 3 + r() * 4, 0, 0, TAU); g.fill(); g.globalAlpha = 1; } }
    if (b.id === 'marble' && k > .03) launchPad(g, v, t, shade); if (target != null) flag(g, v, target, t);
  };
  // a flag at the landing place (meters along the ground)
  const flag = (g, v, s, t) => { const b = v.b, a = RY.angleAt(b, s), d = RY.wrap(v.ang - a), r = (b.R + RY.ground(b, a).h) * v.k, x = v.sx + sin(d) * r, y = v.yc - cos(d) * r; if (x < -30 || x > v.W + 30 || y > v.H + 50) return; const q = max(26, min(60, 14 * v.k)); g.fillStyle = '#fff'; g.fillRect(x - 1.5, y - q, 3, q); g.fillStyle = '#ffb000'; g.beginPath(); g.moveTo(x + 1, y - q); g.lineTo(x + q * .6, y - q * .8 + sin(t * 3) * 2); g.lineTo(x + 1, y - q * .58); g.fill(); g.strokeStyle = '#ffb000'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, q * .7, q * .18, 0, 0, TAU); g.stroke(); };
  const cloud = (g, v, c, day, b) => {
    const d = (c.s - RY.arc(b, v.ang)) / b.R, r = (b.R + c.h) * v.k, x = v.sx + sin(d) * r, y = v.yc - cos(d) * r, w = c.w * v.k; if (w < 3 || w > v.W * 1.6 || cos(d) < 0 || x < -w * 2 || x > v.W + w * 2 || y < -w || y > v.H + w || b.rho < .1 && c.f > .15) return;
    g.fillStyle = b.id === 'cinder' ? '#d98f4a' : b.id === 'rust' ? '#edb594' : css(mix('#ffffff', NIGHT, (1 - day) * .6)); g.globalAlpha = (.5 + c.f * .4) * (w > v.W * .5 ? max(0, 1.6 - w / v.W * 1.0) : 1); g.beginPath(); g.roundRect(x - w * .5, y - w * .08, w, w * .16, w * .08); g.fill(); for (let i = 0; i < c.k; i++) { const q = (i + .7) / c.k - .5, z = w * (.13 + .1 * abs(sin(i * 2.1 + c.f * 9))); g.beginPath(); g.roundRect(x + q * w * .74 - z, y - z * .95, z * 2, z * 1.7, z * .7); g.fill(); } g.globalAlpha = 1;
  };
  // the launch pad with its tower, halls, trees and the lighthouse at the coast
  const launchPad = (g, v, t, shade) => {
    const b = v.b, here = RY.arc(b, v.ang), k = v.k, at = s => { const d = (s - here) / b.R, r = (b.R + RY.ground(b, RY.angleAt(b, s)).h) * k; return [v.sx + sin(d) * r, v.yc - cos(d) * r]; }, put = (s, w, fn) => { const [x, y] = at(s); if (x < -w * k - 60 || x > v.W + w * k + 60 || y > v.H + 60) return; g.save(); g.translate(x, y); g.scale(k, k); fn(); g.restore(); }, R = (x, y, w, h, c, r = 0) => { g.fillStyle = shade(c); if (r) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); } else g.fillRect(x, y, w, h); };
    for (const q of trees) put(q.x, 20, () => { R(-.8, -q.h * .4, 1.6, q.h * .4, '#7a4b30'); R(-q.h * .32, -q.h, q.h * .64, q.h * .72, q.c, q.h * .16); });
    put(-150, 60, () => { R(-34, -30, 68, 30, '#dfe6f2', 2); R(-34, -36, 68, 9, '#e0574f', 3); R(-20, -20, 26, 20, '#8b97b5', 1); for (let i = 0; i < 4; i++) R(-20, -18 + i * 5, 26, 1, '#6f7b9b'); R(14, -22, 12, 7, '#8fdcff', 1); });
    put(-78, 30, () => { R(-14, -12, 28, 12, '#f3e3c2', 1.5); R(-16, -14.5, 32, 4, '#4d7fd0', 1.5); for (let i = 0; i < 4; i++) R(-11 + i * 6, -8, 3.6, 3.6, '#ffe58a', .6); });
    put(52, 20, () => { R(-7, -11, 14, 11, '#f7f9fd', 5.5); R(-7, -7, 14, 1.6, '#4d7fd0'); R(9, -8, 9, 8, '#f7f9fd', 4); }); put(105, 20, () => { R(-1, -9, 2, 9, '#7d89a5'); g.strokeStyle = shade('#eef2fa'); g.lineWidth = 2.4; g.beginPath(); g.arc(3, -14, 8, .9, 3.4); g.stroke(); });
    put(0, 40, () => { R(-16, -.6, 32, 3.6, '#a9b3c9', .6); R(-16, 1.4, 32, 1.6, '#77829d'); for (let i = 0; i < 8; i++) R(-15.5 + i * 4, -.6, 2, .9, i % 2 ? '#ffc93c' : '#2b3350'); const T = 30, x = -11.5; for (let i = 0; i < 10; i++) { g.strokeStyle = shade('#c94f45'); g.lineWidth = .55; g.strokeRect(x, -(i + 1) * T / 10, 4, T / 10); g.beginPath(); g.moveTo(x, -i * T / 10); g.lineTo(x + 4, -(i + 1) * T / 10); g.stroke(); } R(x - .4, -T - 1.4, 4.8, 1.6, '#e0574f', .4); const back = min(5, v.z > 12 ? 0 : 5); R(x + 4, -T * .55, 1.6 + back * .5, .8, '#e0574f'); R(x + 1.5, -T - 5, .5, 4, '#7d89a5'); g.fillStyle = sin(t * 4) > 0 ? '#ff4d4d' : '#7a2020'; g.beginPath(); g.arc(x + 1.75, -T - 5.4, .8, 0, TAU); g.fill(); });
    put(3080, 40, () => { R(-5, -44, 10, 44, '#f7f9fd', 2); R(-5, -34, 10, 8, '#e0574f'); R(-5, -16, 10, 8, '#e0574f'); R(-6, -52, 12, 9, '#ffe58a', 2); });
  };
})();
