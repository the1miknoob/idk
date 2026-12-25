'use strict';
// Rattle Rally, part 5: the robot driver. pilot() just drives by looking ahead a little; search() tries out many ways and keeps the fastest (that's how the gold times were made).
(R => {
  const { Run, GAS, BRAKE, BACK, FWD, FIRE, AGAIN, NONE } = R;
  // Gas, and in the air: turn the wheels to where the car is going to land. v: how fast it wants to go
  R.pilot = (r, v = 14, fire = false) => {
    const ch = r.ch, w = r.w, on = r.c.ws.some(q => q.on && w.bs[q.b].tc), ang = Math.atan2(ch.s, ch.c); if (r.over === 'crash') return r.dead > 50 ? AGAIN : 0; if (r.stuck > 150) return AGAIN;
    let b = ch.vx < v ? GAS : ch.vx > v * 1.25 && on ? BRAKE : 0; if (fire && r.boost > .1 && Math.abs(ang) < .35) b |= FIRE;
    if (on) { if (ang < -.7) b |= FWD; return b; }
    let t = 0, x = ch.x, y = ch.y, vy = ch.vy; while (t < 2.5) { t += .05; x += ch.vx * .05; vy += w.g * .05; y += vy * .05; const q = w.near(x); if (q < NONE && y > q - 1) break; }   // where will it come down?
    const y0 = w.near(x - .9), y1 = w.near(x + .9), want = y0 < NONE && y1 < NONE ? Math.atan2(y1 - y0, 1.8) : 0, e = Math.atan2(Math.sin(want - ang), Math.cos(want - ang)) - ch.w * .2; return e > .1 ? b | FWD : e < -.1 ? b | BACK : b;
  };
  R.drive = (tr, car, v, max = 90, fire = false) => { const r = new Run(tr, car), keys = []; while (r.over !== 'done' && r.n < max * 120 && r.tries < 3) { const b = R.pilot(r, v, fire); keys.push(b); r.step(b); r.ev.length = 0; } return { ok: r.over === 'done', n: r.n, x: r.ch.x, keys, tries: r.tries }; };
})(globalThis.RR);
