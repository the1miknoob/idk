'use strict';
// Sky Hop, the robot. It can do two things: find a way through (the proof that a flight is possible), and play like a person who is clumsy, normal or good.
const Robot = (() => {
  const R = typeof Rules !== 'undefined' ? Rules : require('./rules.js'), { WORLDS, FLYERS, step, start } = R;
  const copy = s => { const c = { ...s, got: [] }; if (s.boss) c.boss = { ...s.boss, shots: s.boss.shots.map(q => ({ ...q })) }; return c; };
  const bits = n => (n & 1) + (n >> 1 & 1) + (n >> 2 & 1);

  // ---------- Finds a way: tries every tap from many places at once, and only keeps places that are really different ----------
  // o.from state to start from · o.x or o.n stop there (a place or a number of gates) · o.width how many places it remembers · never more than 7 taps a second
  function search(L, fly, o = {}) {
    const F = FLYERS[fly], width = o.width || 260, EVERY = 4; let now = [{ s: copy(o.from || start(L, fly, o)), up: -1, a: 0, c: 0 }], best = null; const past = [now], max = o.max || 9000;
    for (let layer = 0; layer < max / EVERY; layer++) {
      const seen = new Map();
      for (let i = 0; i < now.length; i++) for (let a = 0; a < 2; a++) {
        const q = now[i]; if (a && !F.hold && q.c > 0) continue; if (F.hold && q.c > 0 && a !== q.s.hold) continue;
        const s = copy(q.s); for (let k = 0; k < EVERY && !s.over; k++) step(L, s, F.hold ? a : a && !k ? 1 : 0);
        if (s.over === 1) continue; const nd = { s, up: i, a, c: (F.hold ? a !== q.s.hold : a) ? 1 : q.c - 1 };
        if (s.over === 2 || (o.x && s.x >= o.x) || (o.n && s.n >= o.n)) { if (!best || bits(s.stars) > bits(best.s.stars)) best = nd; continue; }
        const key = Math.round(s.y / 6) + '|' + Math.round(s.v / 28) + '|' + s.up + s.turn + s.hold + '|' + s.stars + '|' + s.shield + (nd.c > 0 ? 1 : 0) + (s.boss ? s.boss.hp + '|' + s.boss.shots.length : '');
        if (!seen.has(key)) seen.set(key, nd);
      }
      if (best) { past.push([best]); break; }
      let list = [...seen.values()]; if (!list.length) return { ok: false, x: now[0].s.x };
      if (list.length > width) { let top = 0; for (const q of list) top = Math.max(top, bits(q.s.stars) * 10 + (q.s.boss ? q.s.boss.max - q.s.boss.hp : 0)); const good = [], rest = []; for (const q of list) (bits(q.s.stars) * 10 + (q.s.boss ? q.s.boss.max - q.s.boss.hp : 0) >= top ? good : rest).push(q); const pick = (l, n) => l.length <= n ? l : Array.from({ length: n }, (_, i) => l[Math.floor(i * l.length / n)]); list = [...pick(good, Math.round(width * .7)), ...pick(rest, Math.round(width * .3))]; }
      past.push(now = list);
    }
    if (!best) return { ok: false, x: now[0].s.x };
    const acts = []; let q = best; for (let l = past.length - 1; l > 0; l--) { acts.push(q.a); q = past[l - 1][q.up]; } acts.reverse();
    const taps = []; let hold = o.from ? o.from.hold : 0, t = (o.from ? o.from.t : 0) + 1; for (const a of acts) { if (F.hold) { if (a !== hold) { taps.push(t); hold = a; } } else if (a) taps.push(t); t += EVERY; }
    return { ok: true, taps, end: best.s, stars: best.s.stars };
  }

  // ---------- Plays like a person: aims at the way through, a little wrong and a little late ----------
  // ✏️ EDIT: aim = how many dots off, late = how many steps too early or late, nap = how often it sleeps for a moment (per second)
  const SKILL = { clumsy: { aim: 19, late: 4.2, nap: .05 }, normal: { aim: 11, late: 2.4, nap: .012 }, good: { aim: 5, late: 1.1, nap: .002 }, perfect: { aim: 0, late: 0, nap: 0 } };
  function bossAim(s, was) {   // which height is the best one right now?
    const b = s.boss, busy = b.shots.some(q => q.k === 'ball' && !q.d && q.x > -30 && q.x < 140); let best = 290, cost = 1e9;   // busy: a ball is just passing, everything else can wait
    for (let y = 80; y <= 460; y += 20) {
      let c = Math.abs(y - was) * .34 + Math.abs(y - 290) * .1;
      for (const q of b.shots) {
        if (q.k === 'wall' && q.x > -60 && q.x < (busy ? 60 : 330)) c += Math.abs(y - q.y) * 3; else if (q.k === 'ball' && q.x > -20) { const d = Math.abs(y - q.y); if (d < 90) c += (90 - d) * 6; }
        else if (q.k === 'beam') { const d = Math.abs(y - q.y); if (d < q.h + 70) c += (q.h + 70 - d) * 6; } else if ((q.k === 'spark' || q.k === 'star') && q.x > -20 && !busy) c += Math.abs(y - q.y) * (q.k === 'star' ? .5 : 1.4);
      }
      if (c < cost) { cost = c; best = y; }
    }
    return best;
  }
  function pilot(L, fly, skill = 'normal', seed = 1, o = {}) {
    const K = SKILL[skill], F = FLYERS[fly], s = o.from ? copy(o.from) : start(L, fly, o), rnd = R.dice(seed), bell = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.73, taps = [], keep = [];
    let j = 1, off = bell() * K.aim, wait = -1, nap = 0, cool = 0, want = s.hold, hold = s.hold, bt = 290;
    const max = o.max || 14000;
    while (!s.over && s.t < max && !(o.n && s.n >= o.n)) {
      if (o.keep && s.t % 30 === 0) keep.push(copy(s));
      while (j < L.line.length - 1 && L.line[j][0] + (L.line[j][3] || 0) / 2 + F.r + 4 < s.x) { j++; off = bell() * K.aim; }
      const P = L.parts[s.p], W = WORLDS[P.w], q = L.line[j], before = L.line[j - 1]; let y = q ? q[1] : 290;
      if (s.boss) { if (s.t % 8 === 0) bt = bossAim(s, bt); y = bt; }
      else if (q && L.line[j][0] - s.x > 200) y = before[1] + (y - before[1]) * .6;
      y += off; let wind = 0; for (const z of L.zones) if (z.k === 'wind' && s.x >= z.x && s.x < z.x + z.w) wind += z.a; if (s.boss) wind += s.boss.wind;
      let WW = W; for (const z of L.zones) if (z.k === 'pool' && s.x >= z.x && s.x < z.x + z.w && s.y > z.y) WW = WORLDS[2];
      const e = (s.y - y) * s.up, d = s.v * s.up; let act = false;
      if (F.kind === 'zig') act = s.turn > 0 ? e > 5 : e < -5;
      else if (F.kind === 'flip') act = (s.turn > 0) === (e + d * .2 > 0);
      else if (F.kind === 'lift') { const up = e + d * Math.abs(d) / (1.25 * W.g) + d * .04 > 0 ? 1 : 0; act = up !== hold; if (act && wait < 0) want = up; }
      else { const g = Math.max(300, WW.g * F.g + wind * s.up), hop = WW.hop * F.hop, high = Math.min(90, hop * hop / 2 / (g + hop * WW.drag * .7)); act = e + d * .05 > high * .5 && (!WW.add || d > -40); }
      if (cool > 0) cool--; if (nap > 0) nap--; else if (K.nap && rnd() < K.nap / 60) nap = 22;
      if (act && wait < 0 && !cool && !nap) wait = Math.max(0, Math.round(bell() * K.late + (K.late ? 1 : 0)));
      let down = F.hold && F.kind === 'lift' ? hold : 0; if (wait >= 0 && wait-- === 0) { if (F.kind === 'lift') down = hold = want; else down = 1; cool = F.kind === 'hop' ? 6 : 5; if (K.late) off = off * .9 + bell() * K.aim * .3; }
      if (F.hold) { if (down !== s.hold) taps.push(s.t + 1); } else if (down) taps.push(s.t + 1);
      step(L, s, down);
    }
    return { s, taps, keep };
  }

  // The proof: a perfect pilot flies. Where it crashes, the search looks for a way from a bit earlier. (The taps together are one real flight)
  function prove(L, fly, o = {}) {
    let p = pilot(L, fly, 'perfect', 1, { ...o, keep: 1 }), taps = p.taps, keep = p.keep, helped = 0;
    for (let tries = 0; tries < 90; tries++) {
      if (p.s.over !== 1) return { ok: p.s.over === 2 || !o.n || p.s.n >= o.n, taps, helped, s: p.s, why: p.s.over ? null : { k: 'out of time' }, x: p.s.x };
      let found = null; for (const back of [4, 10, 22]) { const from = keep[Math.max(0, keep.length - back)]; if (!from) continue; const q = search(L, fly, { from, x: p.s.x + 130, width: o.width || (back > 4 ? 440 : 80) }); if (q.ok) { found = { from, q }; break; } }
      if (!found) return { ok: false, x: p.s.x, why: p.s.why, helped }; helped++;
      taps = [...taps.filter(t => t <= found.from.t), ...found.q.taps]; keep = keep.filter(k => k.t <= found.from.t); if (found.q.end.over === 2) return { ok: true, taps, helped, s: found.q.end };
      p = pilot(L, fly, 'perfect', 2 + tries, { ...o, keep: 1, from: found.q.end }); taps = [...taps, ...p.taps]; keep = [...keep, ...p.keep];
    }
    return { ok: false, x: p.s.x, why: { k: 'too many' }, helped };
  }
  return { search, pilot, prove, copy, bossAim, SKILL };
})();
if (typeof module !== 'undefined') module.exports = Robot;
