'use strict';
// Rattle Rally, part 5: the robot driver. pilot() just drives and looks ahead a little; search() tries many ways at once and keeps the fastest (that's how the gold times and the robot ghosts were made).
(R => {
  const { Run, GAS, BRAKE, BACK, FWD, FIRE, AGAIN, NONE, atan2, PI } = R, turn = a => a - 2 * PI * Math.round(a / (2 * PI));
  // Gas, and in the air: turn the wheels to where the car is going to land. v: how fast it wants to go
  R.pilot = (r, v = 14, fire = false) => {
    const ch = r.ch, w = r.w, on = r.c.ws.some(q => q.on && w.bs[q.b].tc), ang = atan2(ch.s, ch.c); if (r.over === 'crash') return r.dead > 50 ? AGAIN : 0; if (r.stuck > 150) return AGAIN;
    let b = ch.vx < v ? GAS : ch.vx > v * 1.25 && on ? BRAKE : 0; if (fire && r.boost > .1 && ang < .5 && ang > -.5) b |= FIRE;
    if (on) { if (ang < -.7) b |= FWD; return b; }
    let t = 0, x = ch.x, y = ch.y, vy = ch.vy; while (t < 2.5) { t += .05; x += ch.vx * .05; vy += w.g * .05; y += vy * .05; const q = w.near(x); if (q < NONE && y > q - 1) break; }   // where will it come down?
    const y0 = w.near(x - .9), y1 = w.near(x + .9), want = y0 < NONE && y1 < NONE ? atan2(y1 - y0, 1.8) : 0, e = turn(want - ang) - ch.w * .2; return e > .1 ? b | FWD : e < -.1 ? b | BACK : b;
  };
  R.drive = (tr, car, v, max = 90, fire = false) => { const r = new Run(tr, car), keys = []; let b = 0; while (r.over !== 'done' && r.n < max * 120 && r.tries < 3) { if (r.n % 6 === 0 || r.over) b = R.pilot(r, v, fire); keys.push(b); r.step(b); r.ev.length = 0; } return { ok: r.over === 'done', n: r.n, x: r.ch.x, keys, tries: r.tries }; };
  // How far along the road (inside a loop x goes back, but the car gets on)
  const way = r => { const c = r.ch, L = r.w.loops; let d = c.x; for (let k = 0; k < L.length; k++) { const q = L[k], dx = c.x - q.x, dy = c.y - q.y, was = c.lp & 1 << k % 30, a = atan2(dx, dy); if (was) d += dx < 0 ? (a + 2 * PI) * q.r - dx : 2 * PI * q.r; else if (dx > 0 && dx * dx + dy * dy < q.r * q.r) d += Math.max(0, a * q.r - dx); } return d; };
  // ways to go on for the next moment
  const WAYS = [r => R.pilot(r, 50), r => R.pilot(r, 50, true), r => R.pilot(r, 13), r => R.pilot(r, 8), r => R.pilot(r, 3.5), r => r.ch.vx > .4 ? BRAKE : 0, () => GAS | BACK, () => GAS | FWD];
  R.search = (tr, car, { wide = 22, len = 30, max = 100 } = {}) => {
    let set = [{ r: new Run(tr, car), p: null, k: null, d: 0 }], best = null, far = 0, top = 0, late = 0;
    for (let t = 0; t < max * 120 / len && set.length && !best; t++) {
      const all = []; for (const q of set) for (const go of WAYS) {
        const r = q.r.clone(), k = []; let b = 0; for (let i = 0; i < len && !r.over; i++) { if (i % 6 === 0) b = go(r); if (b & AGAIN) break; k.push(b); r.step(b); r.ev.length = 0; }
        if (b & AGAIN || r.over === 'crash') continue; const d = way(r), s = { r, p: q, k, d, s: d + (r.airN ? r.ch.vx : Math.sqrt(r.ch.vx * r.ch.vx + r.ch.vy * r.ch.vy)) * .5 + r.boost * 7 }; if (r.over === 'done') { if (!best || r.n < best.r.n) best = s; } else all.push(s); if (r.ch.x > far) far = r.ch.x;
      }
      if (best) break; all.sort((a, b) => b.s - a.s); if (all.length && all[0].d > top + 1) { top = all[0].d; late = t; } if ((t - late) * len > 9 * 120) break;   // nobody gets any further
      const seen = new Set(), many = new Map(); set = [];
      for (const q of all) { const c = q.r.ch, bx = Math.round(q.d / 1.5), id = [bx, Math.round(c.vx / 2), Math.round(atan2(c.s, c.c) * 2), Math.round(c.y), q.r.boost > .15 ? 1 : 0].join(); if (seen.has(id) || (many.get(bx) || 0) > 2) continue; seen.add(id); many.set(bx, (many.get(bx) || 0) + 1); set.push(q); if (set.length >= wide) break; }
    }
    if (!best) return { ok: false, x: far }; const keys = []; for (let q = best; q && q.k; q = q.p) keys.unshift(...q.k); return { ok: true, n: best.r.n, keys, bolts: best.r.bolts, flips: best.r.flips };
  };
})(globalThis.RR);
