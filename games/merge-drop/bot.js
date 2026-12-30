'use strict';
/* The robot player: your opponent in a duel, and the one who tests every level. It looks where a ball would land and roll to, and what's next to it there. */
const Bot = (() => {
  const M = typeof MD !== 'undefined' ? MD : require('./sim.js'), { RADII, BIG, BOMB, JOKER, ROCK, ICE, TOP } = M;
  // ✏️ EDIT: how good the robots are. err = how badly they aim (pixels), blind = how often they drop without thinking, wait = seconds between two balls
  const SKILL = {
    clumsy: { err: 24, blind: 0.35, wait: 1.1, rolls: 0 }, good: { err: 4, blind: 0, wait: 1.1, rolls: 4 },
    easy: { err: 30, blind: 0.45, wait: 2.3, rolls: 0 }, medium: { err: 14, blind: 0.12, wait: 1.6, rolls: 2 }, hard: { err: 6, blind: 0.04, wait: 1.35, rolls: 4 },
  };
  const far = (a, x, y) => { const dx = a.x - x, dy = a.y - y; return Math.sqrt(dx * dx + dy * dy); };
  const W = { low: 0.038, merge: 60, more: 4, same: 4.9, up: 9, up2: 6.3, cover: 4, order: 0.02, hide: 1.35 };   // what counts how much (found by letting robots play)
  function goes(sim, c, x, rolls) {   // where the ball ends up: it falls, then rolls off what it hits
    const r = M.radiusOf(c), t = M.sizeOf(c), B = sim.bodies, same = b => b && !b.k && !b.ice && c < ICE && (c === JOKER ? b.t < BIG : t >= 0 && b.t === t); let p = sim.landing(x, r), on = p.hit;
    for (let i = 0; i < rolls && on && !same(on); i++) {
      let ang = Math.atan2(p.x - on.x, on.y - p.y), next = null, off = false; const dir = Math.abs(ang) < 0.02 ? (x > on.x ? 1 : -1) : ang > 0 ? 1 : -1, R = on.r + r;
      for (let s = 0; s < 20 && !next; s++) {
        ang += dir * 0.09; if (Math.abs(ang) > 1.5) { off = true; break; }
        const nx = on.x + Math.sin(ang) * R, ny = on.y - Math.cos(ang) * R; if (nx < sim.R.l + r || nx > sim.R.r - r || ny > sim.fy - r) break;
        p = { x: nx, y: ny }; for (const b of B) if (b !== on && far(b, nx, ny) < r + b.r) { next = b; break; }
      }
      if (off) { p = sim.landing(p.x, r, p.y); on = p.hit; continue; }
      if (!next) break; if (same(next)) { on = next; break; }
      if ((next.x - p.x) * dir > 0) break;   // (it lies between two balls)
      on = next;
    }
    return { x: p.x, y: p.y, hit: same(on) ? on : null };
  }
  function rate(sim, c, x, rolls) {
    const p = goes(sim, c, x, rolls), r = M.radiusOf(c), t = M.sizeOf(c), B = sim.bodies; let v = (p.y - TOP) * W.low; if (p.y - r < TOP + 12) v -= 70;
    if (c === BOMB) { for (const b of B) if (far(b, p.x, p.y) - b.r * 0.6 < M.BLAST) v += b.k === 3 ? 25 : b.ice ? 14 : b.t <= 3 ? 1 : 0; return v; }
    if (c === ROCK) return v * 2;
    if (p.hit) {   // it merges, and maybe goes on merging
      let q = p.hit.t + 1, mx = (p.x + p.hit.x) / 2, my = (p.y + p.hit.y) / 2, w = W.merge + q * W.more; const gone = [p.hit];
      for (let i = 0; i < 4 && q < BIG; i++) { v += w; for (const b of B) if ((b.k === 3 || b.ice) && far(b, mx, my) < RADII[q] + b.r + 9) v += 12; const n = B.find(b => !gone.includes(b) && !b.k && !b.ice && b.t === q && far(b, mx, my) < RADII[q] + b.r + 5); if (!n) break; gone.push(n); mx = (mx + n.x) / 2; my = (my + n.y) / 2; q++; w = W.merge * 0.8 + q * W.more; }
      return v;
    }
    if (rolls && t >= 0) v -= W.order * Math.abs(p.x - (sim.R.l + (1 - t / 8) * (sim.R.r - sim.R.l)));   // big ones to the left, small ones to the right
    for (const b of B) {
      const gap = far(b, p.x, p.y) - r - b.r; if (gap > 70) continue; if (b.k || b.ice) continue; const d = b.t - t;
      if (d === 0) v += W.same * (1 - gap / 70); else if (gap < 5) v += d === 1 ? W.up : d === 2 ? W.up2 : d > 2 ? 1 : b.y > p.y ? -W.cover * Math.min(3, -d) : -1;
      if (rolls && d && b.t < 5 && b.y > p.y && Math.abs(b.x - p.x) < r + b.r * 0.4) v -= W.hide;   // (don't bury what you still need)
    }
    return v;
  }
  /* where to drop the ball: a number between the walls. rnd: any function that gives 0 to 1 */
  function pick(sim, skill, rnd) {
    const S = SKILL[skill], c = sim.cur, r = M.radiusOf(c), a = sim.R.l + r, b = sim.R.r - r; if (rnd() < S.blind) return a + rnd() * (b - a);
    let best = -1e9, at = (a + b) / 2; for (let x = a; x <= b; x += 9) { const v = rate(sim, c, x, S.rolls) + rnd() * 2; if (v > best) { best = v; at = x; } }
    return Math.max(a, Math.min(b, at + (rnd() + rnd() - 1) * S.err));
  }
  /* plays a whole game without a page: for tests */
  function play(sim, skill, rnd, most = 400) {
    const S = SKILL[skill]; let wait = 40;
    for (let k = 0; k < 120 * 1500 && !sim.state; k++) {
      sim.step(); sim.ev.length = 0; if (sim.cur < 0) continue; if (sim.dropped >= most) break;
      if (--wait <= 0 && (sim.still > 3 || wait < -70)) { if (sim.act('d', skill === 'random' ? 20 + rnd() * 380 : pick(sim, skill, rnd))) wait = 50 + rnd() * 30; }
    }
    return sim;
  }
  return { SKILL, W, pick, play, goes, rate };
})();
if (typeof module !== 'undefined') module.exports = Bot;
