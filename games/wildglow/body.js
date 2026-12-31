'use strict';
// Wildglow, part 7: bumping into blocks and pointing at them. For players, creatures and boats; runs in Node too.
(root => {
  const WG = root.WG, { ID, LIQ, WALKV } = WG, E = 1e-4;
  const walk = WG.WALK, boxes = WG.boxes;
  // all solid boxes that touch an area
  const near = []; const collect = (w, x0, y0, z0, x1, y1, z1) => { near.length = 0; for (let y = Math.floor(y0) - (y0 % 1 < .01 ? 0 : 0); y <= Math.floor(y1); y++) for (let z = Math.floor(z0); z <= Math.floor(z1); z++) for (let x = Math.floor(x0); x <= Math.floor(x1); x++) { const v = w.get(x, y, z); if (!v || walk[v & 255]) continue; for (const b of boxes(v)) near.push(x + b[0] / 16, y + b[1] / 16, z + b[2] / 16, x + b[3] / 16, y + b[4] / 16, z + b[5] / 16); } return near; };
  WG.free = (w, x, y, z, r, h) => { const l = collect(w, x - r, y, z - r, x + r, y + h, z + r); for (let i = 0; i < l.length; i += 6) if (l[i] < x + r - E && l[i + 3] > x - r + E && l[i + 1] < y + h - E && l[i + 4] > y + E && l[i + 2] < z + r - E && l[i + 5] > z - r + E) return false; return true; };
  // move a body {x, y, z (feet), r, h}; it slides along walls and climbs steps up to e.step
  WG.move = (w, e, dx, dy, dz) => {
    const r = e.r, h = e.h; e.hitX = e.hitZ = e.hitY = false;
    let l = collect(w, Math.min(e.x, e.x + dx) - r, Math.min(e.y, e.y + dy) - .01, Math.min(e.z, e.z + dz) - r, Math.max(e.x, e.x + dx) + r, Math.max(e.y, e.y + dy) + h + (e.step || 0), Math.max(e.z, e.z + dz) + r);
    const ax = (d, a, lo, hi) => { const b = a === 0 ? 1 : 0, c = a === 2 ? 1 : 2, p = [e.x - r, e.y, e.z - r, e.x + r, e.y + h, e.z + r]; for (let i = 0; i < l.length; i += 6) { if (l[i + b] >= p[b + 3] - E || l[i + b + 3] <= p[b] + E || l[i + c] >= p[c + 3] - E || l[i + c + 3] <= p[c] + E) continue; if (d > 0 && l[i + a] >= p[a + 3] - E) d = Math.min(d, l[i + a] - p[a + 3]); else if (d < 0 && l[i + a + 3] <= p[a] + E) d = Math.max(d, l[i + a + 3] - p[a]); } return d; };
    const my = ax(dy, 1); e.y += my; e.hitY = Math.abs(my - dy) > 1e-6; if (dy <= 0) e.ground = e.hitY; else if (e.hitY) e.ground = false;
    const side = () => { const x0 = e.x, z0 = e.z, mx = ax(dx, 0); e.x += mx; const mz = ax(dz, 2); e.z += mz; const hx = Math.abs(mx - dx) > 1e-6, hz = Math.abs(mz - dz) > 1e-6; return [x0, z0, hx, hz, mx * mx + mz * mz]; };
    const y0 = e.y, a = side(), x1 = e.x, z1 = e.z;
    if ((a[2] || a[3]) && e.step && (e.ground || e.wasGround)) { e.x = a[0]; e.z = a[1]; const up = ax(e.step, 1); e.y += up; const b = side(), dn = ax(-up, 1); e.y += dn; if (b[4] > a[4] + 1e-7) { e.hitX = b[2]; e.hitZ = b[3]; e.lift = (e.lift || 0) + e.y - y0; e.ground = true; e.wasGround = e.ground; return; } e.x = x1; e.z = z1; e.y = y0; }
    e.hitX = a[2]; e.hitZ = a[3]; e.wasGround = e.ground;
  };
  WG.liquidAt = (w, x, y, z) => { const v = w.get(Math.floor(x), Math.floor(y), Math.floor(z)), id = v & 255; if (!LIQ[id]) return 0; const up = w.get(Math.floor(x), Math.floor(y) + 1, Math.floor(z)) & 255; return up === id || y - Math.floor(y) < .92 - (v >> 8 & 15) * .1 ? id : 0; };
  // where a look or a shot ends: {x y z (cell), v, f (side 0 to 5), t (distance), at [x, y, z]} or null. wet: stops at water too
  WG.ray = (w, o, d, max, wet) => {
    let x = Math.floor(o[0]), y = Math.floor(o[1]), z = Math.floor(o[2]), f = 2; const s = d.map(v => (v > 0 ? 1 : -1)), t = d.map((v, i) => (Math.abs(v) < 1e-9 ? 1e9 : ((v > 0 ? Math.floor(o[i]) + 1 : Math.floor(o[i])) - o[i]) / v)), q = d.map(v => (Math.abs(v) < 1e-9 ? 1e9 : Math.abs(1 / v))); let at = 0;
    for (let n = 0; n < 260 && at <= max; n++) {
      const v = w.get(x, y, z), id = v & 255;
      if (v && (!LIQ[id] || wet && (v >> 8 & 15) === 0)) { if (LIQ[id]) return { x, y, z, v, f, t: at, at: d.map((k, i) => o[i] + k * at) }; let best = 1e9, bf = 0; for (const b of boxes(v)) { let a = -1e9, c = 1e9, af = 0; for (let i = 0; i < 3; i++) { const lo = [x, y, z][i] + b[i] / 16, hi = [x, y, z][i] + b[i + 3] / 16; if (Math.abs(d[i]) < 1e-9) { if (o[i] < lo || o[i] > hi) { a = 1e9; } continue; } let p = (lo - o[i]) / d[i], r = (hi - o[i]) / d[i]; if (p > r) [p, r] = [r, p]; if (p > a) { a = p; af = i * 2 + (d[i] > 0 ? 1 : 0); } if (r < c) c = r; } if (a <= c && c > 0 && a < best) { best = Math.max(a, 0); bf = af; } } if (best <= max) return { x, y, z, v, f: bf, t: best, at: d.map((k, i) => o[i] + k * best) }; }
      const i = t[0] < t[1] ? (t[0] < t[2] ? 0 : 2) : t[1] < t[2] ? 1 : 2; at = t[i]; t[i] += q[i]; f = i * 2 + (s[i] > 0 ? 1 : 0); if (i === 0) x += s[0]; else if (i === 1) y += s[1]; else z += s[2];
    }
    return null;
  };
  WG.SIDE = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  if (typeof module !== 'undefined') module.exports = WG;
})(typeof self !== 'undefined' ? self : globalThis);
