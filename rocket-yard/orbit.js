'use strict';
// How things fall in space. When nothing pushes, the path is a perfect curve (Kepler): we work out where you are at any time,
// so an orbit stays an orbit, no matter how fast time runs.
var RY = globalThis.RY || (globalThis.RY = {});
(() => {
  const W = RY.worlds, TAU = Math.PI * 2;

  // where is something after dt seconds of falling freely? s and out: {x, y, vx, vy}. Works for circles, ellipses and fly-bys.
  RY.fall = (mu, s, dt, out = {}) => {
    const { x, y, vx, vy } = s, r0 = Math.hypot(x, y), sm = Math.sqrt(mu), al = 2 / r0 - (vx * vx + vy * vy) / mu, sig = (x * vx + y * vy) / sm; let lo, hi, X;
    if (al * r0 > 1e-9) { const T = TAU / Math.sqrt(mu * al * al * al); if (Math.abs(dt) > T / 2) dt -= Math.round(dt / T) * T; hi = (Math.PI + 2.1) / Math.sqrt(al); lo = -hi; X = sm * dt * al; if (X > hi || X < lo) X = 0; }
    else { // flies away: the answer is never further than if it stayed at its lowest point all the time
      const p = (x * vy - y * vx) ** 2 / mu, rp = Math.max(1, p / (1 + Math.sqrt(Math.max(0, 1 - p * al)))), far = 300 / Math.sqrt(Math.max(-al, 1e-300)), near = 3 / Math.sqrt(Math.abs(al) + 1e-3 / r0); hi = Math.min(far, sm * Math.abs(dt) / rp); lo = 0; X = Math.min(hi, near, sm * Math.abs(dt) / r0);
      if (dt < 0) { lo = -hi; hi = 0; X = -X; }
    }
    let c = .5, k = 1 / 6, r = r0;
    for (let i = 0; i < 80; i++) {
      const z = al * X * X;
      if (z > .1) { const q = Math.sqrt(z), h = Math.sin(q / 2); c = 2 * h * h / z; k = (q - Math.sin(q)) / (z * q); }
      else if (z < -.1) { const q = Math.sqrt(-z), h = Math.sinh(q / 2); c = 2 * h * h / -z; k = (Math.sinh(q) - q) / (-z * q); }
      else { c = 1 / 2 - z / 24 * (1 - z / 30 * (1 - z / 56 * (1 - z / 90))); k = 1 / 6 - z / 120 * (1 - z / 42 * (1 - z / 72 * (1 - z / 110))); }
      const X2 = X * X; r = X2 * c + sig * X * (1 - z * k) + r0 * (1 - z * c);
      const f = sig * X2 * c + (1 - al * r0) * X2 * X * k + r0 * X - sm * dt; if (f > 0) hi = X; else lo = X;
      let n = X - f / r; if (!(n >= lo && n <= hi)) n = (lo + hi) / 2; const d = Math.abs(n - X); X = n; if (d <= 1e-13 * Math.abs(X) + 1e-12) break;
    }
    const z = al * X * X, f = 1 - X * X * c / r0, g = dt - X * X * X * k / sm, nx = f * x + g * vx, ny = f * y + g * vy; r = Math.hypot(nx, ny);
    const fd = sm / (r * r0) * X * (z * k - 1), gd = 1 - X * X * c / r; out.x = nx; out.y = ny; out.vx = fd * x + gd * vx; out.vy = fd * y + gd * vy; return out;
  };

  // the shape of the path: e = how stretched, a = half its length, rp/ra = lowest/highest point (from the middle of the world), w = direction of the lowest point
  RY.orbit = (mu, s) => {
    const { x, y, vx, vy } = s, r = Math.hypot(x, y), h = x * vy - y * vx, al = 2 / r - (vx * vx + vy * vy) / mu, ex = vy * h / mu - x / r, ey = -vx * h / mu - y / r, p = h * h / mu, tied = al * r > 1e-9, e0 = Math.hypot(ex, ey), e = tied ? Math.min(e0, 1 - 1e-12) : Math.max(e0, 1 + 1e-12); // tied: comes back one day
    const o = { mu, e, a: 1 / al, h, p, dir: h < 0 ? -1 : 1, w: Math.atan2(ey, ex), rp: p / (1 + e), ra: tied ? (1 + e) / al : Infinity, T: e < 1 ? TAU / Math.sqrt(mu * al * al * al) : 0 };
    o.n = Math.sqrt(mu * Math.abs(al) ** 3); o.nu = RY.wrap((Math.atan2(y, x) - o.w) * o.dir); o.since = since(o, o.nu); return o;
  };
  // seconds since the lowest point, at an angle on the path
  const since = (o, nu) => {
    if (o.e < 1) { const E = 2 * Math.atan2(Math.sqrt(1 - o.e) * Math.sin(nu / 2), Math.sqrt(1 + o.e) * Math.cos(nu / 2)); return (E - o.e * Math.sin(E)) / o.n; }
    const q = Math.sqrt((o.e - 1) / (o.e + 1)) * Math.tan(nu / 2); if (Math.abs(q) >= 1) return q > 0 ? Infinity : -Infinity; const H = 2 * Math.atanh(q); return (o.e * Math.sinh(H) - H) / o.n;
  };
  // seconds until the path crosses a radius on the way out (or in); Infinity if it never does
  RY.until = (o, r, out) => {
    if (r < o.rp || r > o.ra) return Infinity; const c = Math.max(-1, Math.min(1, (o.p / r - 1) / o.e)), t = since(o, Math.acos(c)); let d = (out ? t : -t) - o.since;
    if (o.T) { while (d < -1e-6) d += o.T; } else if (d < -1e-6) return Infinity; return Math.max(0, d);
  };
  RY.untilLow = o => { let d = -o.since; if (o.T && d < 0) d += o.T; return d < 0 ? Infinity : d; };
  RY.untilHigh = o => { if (!o.T) return Infinity; let d = o.T / 2 - o.since; if (d < 0) d += o.T; return d; };
  // a point of the path at an angle
  RY.at = (o, nu) => { const r = o.p / (1 + o.e * Math.cos(nu)), a = o.w + nu * o.dir; return [Math.cos(a) * r, Math.sin(a) * r]; };

  const A = {}, C = {};
  // when does it meet a moon (or planet)? Walks along the path with steps that are never longer than the gap that is left.
  function meet(b, s, o, t0, end, c) {
    if (o.rp - c.soi > c.d || o.ra + c.soi < c.d) return Infinity;
    let t = 0, armed = false, last = 0; const cap = (o.T || Math.min(end, 4 * c.d / Math.max(1, Math.sqrt(b.mu / c.d)))) / 260;
    for (let i = 0; i < 1500 && t < end; i++) {
      RY.fall(b.mu, s, t, A); RY.pos(c.id, t0 + t, C); const gap = Math.hypot(A.x - C.x, A.y - C.y) - c.soi, v = Math.hypot(A.vx - C.vx, A.vy - C.vy);
      if (gap > c.soi * .002) armed = true;
      if (armed && gap < 0) { let lo = last, hi = t; for (let j = 0; j < 40; j++) { const m = (lo + hi) / 2; RY.fall(b.mu, s, m, A); RY.pos(c.id, t0 + m, C); if (Math.hypot(A.x - C.x, A.y - C.y) < c.soi) hi = m; else lo = m; } return hi; }
      last = t; t += armed ? Math.min(cap, Math.max(gap / (v * 1.4 + 1), c.soi * .004 / (v + 1))) : c.soi * .01 / (v + 1);
    }
    return Infinity;
  }

  // the path ahead, piece by piece: each piece belongs to one world. end: loop, down (air or hills), out (leaves this world), in (meets the next one)
  RY.predict = (body, s, t, n = 4, turns = 1) => {
    const list = [];
    for (let k = 0; k < n; k++) {
      const b = W[body], o = RY.orbit(b.mu, s), seg = { body, o, s: { x: s.x, y: s.y, vx: s.vx, vy: s.vy }, t0: t, end: 'loop', next: null }; let d = o.T ? o.T * turns : Infinity;
      const floor = b.R + b.top;
      if (b.soi && o.ra > b.soi) { const q = RY.until(o, b.soi, true); if (q < d) { d = q; seg.end = 'out'; seg.next = b.up; } }
      if (o.rp < floor) { const q = Math.hypot(s.x, s.y) <= floor ? (s.x * s.vx + s.y * s.vy < 0 ? 0 : RY.until(o, floor, false)) : RY.until(o, floor, false); if (q < d) { d = q; seg.end = 'down'; } }
      for (const id of b.kids) { const q = meet(b, s, o, t, d, W[id]); if (q < d) { d = q; seg.end = 'in'; seg.next = id; } }
      if (d === Infinity) d = 1e9; // leaves the star for good
      seg.t1 = t + d; list.push(seg); if (seg.end === 'loop' || seg.end === 'down' || d >= 1e9) break;
      s = RY.fall(b.mu, s, d, {}); t = seg.t1; const p = RY.pos(seg.end === 'out' ? body : seg.next, t), q = seg.end === 'out' ? 1 : -1; s.x += q * p.x; s.y += q * p.y; s.vx += q * p.vx; s.vy += q * p.vy; body = seg.next;
    }
    return list;
  };
  // where the ship is on such a list at time t: {body, x, y, vx, vy}
  RY.along = (list, t) => { let g = list[0]; for (const q of list) if (q.t0 <= t) g = q; const r = RY.fall(W[g.body].mu, g.s, t - g.t0, {}); r.body = g.body; return r; };
  if (typeof module !== 'undefined') module.exports = RY;
})();
