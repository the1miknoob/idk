'use strict';
// The worlds: one star, its planets and moons, their air and their hills. No page needed, so the tests can use it in Node too.
// Everything is about 30 times smaller than in real life, so a flight takes minutes instead of days.
var RY = globalThis.RY || (globalThis.RY = {});
(() => {
  const TAU = Math.PI * 2, KM = 1000;
  // ✏️ EDIT: R = size, g = how hard it pulls (m/s²), d = how far from its parent, a0 = where on its round it starts,
  // air: top = where space begins, rho = how thick it is at the ground, H = how fast it thins out. col: ground, soil, dark, extra
  const W = RY.worlds = {
    lantern: { name: 'Lantern', kind: 'star', R: 40000 * KM, mu: 2.025e16, col: ['#ffd75e', '#ffb62e', '#ff9a1f', '#fff3c4'], line: 'Our star. Bright, warm, and please do not land on it.' },
    cinder: { name: 'Cinder', kind: 'planet', up: 'lantern', R: 150 * KM, g: 7.5, d: 5.5e8, a0: 2.4, slope: .03, air: { top: 60 * KM, rho: 5, H: 6500 }, col: ['#8a5148', '#5d322f', '#3d2023', '#ff8a3c'], sky: ['#ffd48a', '#f2a04a', '#b35f33', '#552a26', '#1c0e14', '#08060c'], line: 'Hot, with air as thick as soup. Parachutes love it, engines hate it.' },
    marble: { name: 'Marble', kind: 'planet', up: 'lantern', R: 200 * KM, g: 9.81, d: 1e9, a0: -1.02, slope: .022, air: { top: 35 * KM, rho: 1.225, H: 4500 }, seas: [[3.2, 170], [300, 520], [700, 900], [1010, 1120]], col: ['#66c25c', '#a3714a', '#7a5238', '#2f8be6'], sky: ['#b5e6ff', '#74c0fb', '#3b8ae0', '#1c4aa0', '#0c1f55', '#04071a'], line: 'Home. Air, seas and the launch pad.' },
    pebble: { name: 'Pebble', kind: 'moon', up: 'marble', R: 60 * KM, g: 1.6, d: 3000 * KM, a0: 2.75, slope: .02, holes: 46, col: ['#c3c8d4', '#8f96a8', '#6d7488', '#e3e6ee'], line: 'Our big moon. No air at all, so land with your engine.' },
    crumb: { name: 'Crumb', kind: 'moon', up: 'marble', R: 22 * KM, g: .4, d: 6500 * KM, a0: -1.3, slope: .035, holes: 16, col: ['#e2b46c', '#b17f42', '#855b2f', '#f4d49b'], line: 'A tiny moon far out. You weigh about as much as a cat.' },
    rust: { name: 'Rust', kind: 'planet', up: 'lantern', R: 130 * KM, g: 3.9, d: 1.5e9, a0: -1.6, slope: .022, holes: 12, air: { top: 30 * KM, rho: .03, H: 6500 }, col: ['#d9703f', '#a04a2c', '#74331f', '#f0a472'], sky: ['#f6c39b', '#df9168', '#a55b45', '#54303a', '#1d1220', '#07060e'], line: 'The red planet. A little air: enough for heat, not enough for a soft landing.' },
    flake: { name: 'Flake', kind: 'moon', up: 'rust', R: 9 * KM, g: .12, d: 1200 * KM, a0: 1, slope: .05, holes: 9, col: ['#cbb5a8', '#97806f', '#6f5c50', '#e8d9cf'], line: 'Nine kilometers of rock. Jump and you nearly fly away.' },
    humbug: { name: 'Humbug', kind: 'giant', up: 'lantern', R: 700 * KM, g: 14, d: 3.2e9, a0: 1.9, slope: 0, air: { top: 110 * KM, rho: 4, H: 14000 }, col: ['#f0c598', '#c98553', '#a2633c', '#fae6c8'], sky: ['#fbe3bd', '#eec08c', '#b9824f', '#5e3f35', '#1e1520', '#07060e'], line: 'A giant ball of gas with stripes. There is no ground to stand on.' },
    glint: { name: 'Glint', kind: 'moon', up: 'humbug', R: 90 * KM, g: 1.3, d: 9000 * KM, a0: 2.2, slope: .018, holes: 14, col: ['#dff4ff', '#9fcfe8', '#6fa5c6', '#ffffff'], line: 'An ice moon. Something glows under the ice.' }
  };

  for (const id in W) {
    const b = W[id]; b.id = id; b.kids = [];
    if (!b.mu) b.mu = b.g * b.R * b.R;
    if (b.up) { const p = W[b.up]; p.kids.push(id); b.soi = b.d * Math.pow(b.mu / p.mu, .4); b.w = -Math.sqrt(p.mu / b.d ** 3); b.year = -TAU / b.w; } // everything goes round clockwise: that is "to the right" from the launch pad
    b.a1 = b.a0;
  }

  // the same "random" numbers every time, so hills and holes never move
  const dice = RY.dice = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hash = RY.hash = t => { let h = 7; for (const c of String(t)) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return h; };
  const smooth = RY.smooth = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

  // --- hills: a list of heights all around, measured clockwise from the top of the world (that's where the pad is)
  const N = 8192;
  function table(b) {
    const T = new Float32Array(N), r = dice(hash(b.id)), waves = [[7, r() * TAU], [19, r() * TAU], [47, r() * TAU], [113, r() * TAU], [331, r() * TAU]], long = TAU * b.R;
    const holes = Array.from({ length: b.holes || 0 }, () => { const w = b.R * (.012 + r() * r() * .06); return [r() * long, w, w * .075]; });
    for (let i = 0; i < N; i++) {
      const u = i / N * TAU, s = i / N * long; let h = 0;
      for (const [n, f] of waves) h += (b.slope || 0) * b.R / n * (1 + Math.sin(n * u + f));
      for (const [c, w, deep] of holes) { let d = Math.abs(s - c); d = Math.min(d, long - d) / w; if (d < 1) h -= deep * (1 - d * d * 1.25); else if (d < 1.35) h += deep * .25 * (1 - (d - 1) / .35); }
      if (b.seas) { let e = 1e9, wet = false; for (const [a, z] of b.seas) { if (s > a * KM && s < z * KM) wet = true; e = Math.min(e, Math.abs(s - a * KM), Math.abs(s - z * KM)); } h = wet ? -Math.min(400, 4 + e * .05) : h * .6 * smooth(0, 9000, e) + 6; }
      if (b.id !== 'humbug') { const pad = Math.min(s, long - s), flat = smooth(b.id === 'marble' ? 500 : 300, b.id === 'marble' ? 2600 : 2500, pad); h = b.id === 'marble' && h < 0 ? h : h * flat + 6 * (1 - flat); }
      T[i] = h;
    }
    let min = 1e9; if (!b.seas) { for (const h of T) if (h < min) min = h; for (let i = 0; i < N; i++) T[i] -= min; }
    b.hill = 0; for (const h of T) if (h > b.hill) b.hill = h;
    return T;
  }
  for (const id in W) { const b = W[id]; if (b.kind === 'star') { b.top = 0; b.hill = 0; continue; } b.T = table(b); b.top = b.air ? b.air.top : b.hill + 150; }

  // height of the ground at an angle (radians, counted like in maths); .wet: water, .slope: how steep (to the right)
  const hit = { h: 0, wet: false, slope: 0 };
  RY.ground = (b, ang) => {
    if (!b.T) { hit.h = 0; hit.wet = false; hit.slope = 0; return hit; }
    let u = (Math.PI / 2 - ang) / TAU; u = (u - Math.floor(u)) * N; const i = u | 0, f = u - i, a = b.T[i % N], c = b.T[(i + 1) % N], h = a + (c - a) * f;
    hit.wet = h < 0; hit.h = h < 0 ? 0 : h; hit.slope = h < 0 ? 0 : (c - a) / (TAU * b.R / N); return hit;
  };
  RY.arc = (b, ang) => { let u = (Math.PI / 2 - ang) / TAU; u -= Math.floor(u); return (u > .5 ? u - 1 : u) * TAU * b.R; }; // meters along the ground from the top, right is plus
  RY.angleAt = (b, s) => Math.PI / 2 - s / b.R;

  RY.rho = (b, h) => { const a = b.air; if (!a || h >= a.top) return 0; return a.rho * Math.exp(-Math.max(h, -3000) / a.H) * Math.min(1, (a.top - h) / (a.top * .25)); };

  // where a world is (seen from its parent) at time t, and how fast it goes
  RY.pos = (id, t, o = {}) => {
    const b = W[id]; if (!b.up) { o.x = o.y = o.vx = o.vy = 0; return o; }
    const a = b.a1 + b.w * t, c = Math.cos(a), s = Math.sin(a), v = b.w * b.d; o.x = c * b.d; o.y = s * b.d; o.vx = -s * v; o.vy = c * v; return o;
  };
  RY.abs = (id, t) => { let x = 0, y = 0, vx = 0, vy = 0; for (let k = id; W[k].up; k = W[k].up) { const p = RY.pos(k, t); x += p.x; y += p.y; vx += p.vx; vy += p.vy; } return { x, y, vx, vy }; };
  // missions may start the planets where the trip is good: phases({rust: 1.2}), phases() puts them back
  RY.phases = o => { for (const id in W) W[id].a1 = o && o[id] != null ? o[id] : W[id].a0; };
  RY.sun = (id, t) => { const p = RY.abs(id, t); return Math.atan2(-p.y, -p.x); }; // direction of the star, seen from a world

  RY.TAU = TAU;
  RY.wrap = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
  if (typeof module !== 'undefined') module.exports = RY;
})();
