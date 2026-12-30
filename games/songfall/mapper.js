'use strict';
// Writes a map for a song: which blocks fall when and where, on 4 levels, for 4 lanes (Fall) or 2 (Run). Runs in a Worker and in Node.
{
const SF = globalThis.SF = globalThis.SF || {};
const { min, max, abs, round, floor } = Math;

/* ✏️ EDIT: what hands can do on every level (times in seconds).
   gap: between two blocks · hand: for the same hand · lane: in the same lane · rate: blocks per second in the loudest parts · fine: 1 only beats, 2 half beats too, 4 everything
   two: blocks at the same time, per bar · hold: from how many beats on a long tone becomes a hold · slide, swipe: how often */
const RULE = SF.RULE = [
  { gap: .46, hand: .46, lane: .56, rate: 1.5, fine: 1, two: 0, hold: 1.4, slide: 0, swipe: 0, rest: .5 },
  { gap: .25, hand: .32, lane: .4, rate: 2.7, fine: 2, two: .4, hold: 1.1, slide: .25, swipe: .3, rest: .34 },
  { gap: .15, hand: .235, lane: .28, rate: 4.4, fine: 4, two: 1, hold: .9, slide: .5, swipe: .4, rest: .26 },
  { gap: .105, hand: .17, lane: .19, rate: 6.6, fine: 4, two: 2.6, hold: .8, slide: .6, swipe: .4, rest: .2 },
];
const hand = (l, lanes) => lanes === 2 ? l : l >> 1;

SF.write = (info, level, { lanes = 4, seed = 7 } = {}) => {
  const R = { ...RULE[level] }, rnd = SF.rng(seed * 31 + level * 7 + lanes), B = info.beats, sub = info.sub, notes = []; if (info.quiet || B.length < 2) return { lanes, notes };
  if (lanes === 2) { R.hand = max(R.gap, R.hand); R.gap = max(R.gap, [.5, .3, .2, .15][level]); R.rate *= .85; R.slide = R.swipe = 0; R.two *= .5; }
  const pos = [...info.pos, 1], len = i => i + 1 < B.length ? B[i + 1] - B[i] : B[i] - B[i - 1], when = k => { const b = floor(k / sub); return b < B.length ? B[b] + pos[k % sub] * len(b) : 1e9; };
  // ---- 1. Put everything that sounds on the grid of the song ----
  const slots = new Map(), slot = (k, t) => { let s = slots.get(k); if (!s) slots.set(k, s = { k, t, w: 0, lo: 0, hi: 0, p: null, pw: 0, d: 0, main: 0 }); return s; };
  for (const e of info.events) {
    let near = 0, nd = 9; for (let j = 0; j <= sub; j++) { const d = abs(e.u - pos[j]); if (d < nd) { nd = d; near = j; } }
    const L = len(e.beat), k = e.beat * sub + near, on = nd * L < max(.032, L * .07), s = slot(on ? k : k + .5, on ? when(k) : e.t); if (!on) s.off = 1;
    const v = e.s * (e.w || .7 + .5 * e.lo + .3 * e.mi); s.w += v; s.lo += e.lo * v; s.hi += e.hi * v; s.d = max(s.d, e.d); if (e.main) s.main = max(s.main, e.s); if ((e.main || 0) * 9 + e.s * e.mi > s.pw) { s.pw = (e.main || 0) * 9 + e.s * e.mi; s.p = e.p; }
  }
  for (let b = 0; b < B.length; b++) if ((info.power[b] || 0) > .22) slot(b * sub, B[b]).w += .04;                                    // (loud, but nothing starts there: the beat itself is good enough)
  const barOf = b => floor((b - info.down) / info.meter), beatIn = b => ((b - info.down) % info.meter + info.meter) % info.meter;
  const all = [...slots.values()].filter(s => s.t > .05 && s.t < info.dur - .12).sort((a, b) => a.t - b.t), slow = 60 / info.bpm > .72;
  const bars = new Map(); for (const s of all) {
    s.b = floor(s.k / sub); s.j = s.k % sub; s.pow = info.power[min(info.power.length - 1, s.b)] || 0; if (!s.pow && s.w < .3) continue;
    const mid = sub === 4 ? 2 : -1, even = s.j === 0 ? (beatIn(s.b) === 0 ? 1.35 : info.meter === 4 && beatIn(s.b) === 2 ? 1.2 : 1.1) : s.j === mid ? .92 : .7; s.v = s.w * even * (s.main ? 1.5 : 1);
    if (R.fine === 1 && s.j && !(slow && s.j === mid)) continue; if (R.fine === 2 && s.j && s.j !== mid && !(sub === 3 && s.j === 2) && !(slow && s.main)) continue; if (s.off && (level < 2 || s.v < .8)) continue;
    const bar = barOf(s.b); if (!bars.has(bar)) bars.set(bar, []); bars.get(bar).push(s);
  }
  // ---- 2. Take the strongest of every bar, as many as the level allows ----
  const got = []; let debt = 0;
  for (const [, list] of [...bars].sort((a, b) => a[0] - b[0])) {
    const pow = list.reduce((a, s) => a + s.pow, 0) / list.length, long = info.meter * 60 / info.bpm, want = R.rate * (.55 + .5 * pow) * long + debt, n = max(pow > .3 ? 1 : 0, floor(want)); let c = 0; debt = min(1, want - n);
    for (const s of list.slice().sort((a, b) => b.v - a.v || a.t - b.t)) { if (c >= n) break; if (s.v < .05 && c >= n * .6) break; if (got.every(g => abs(g.t - s.t) >= R.gap - .004)) { got.push(s); c++; } }
  }
  got.sort((a, b) => a.t - b.t);
  let run = 0; for (let i = 1; i < got.length; i++) { run = got[i].t - got[i - 1].t < R.gap * 1.6 ? run + 1 : 0; if (run > [40, 24, 28, 40][level]) { got.splice(i, 1); run = 0; i--; } }   // hands need a rest now and then
  // ---- 3. Lanes: up in the music goes to the right, hands take turns, the same rhythm gets the same pattern again ----
  const freeL = new Float32Array(4).fill(-9), freeH = new Float32Array(2).fill(-9), used = [0, 0, 0, 0], memory = new Map(); let last = null, holds = 0, twos = 0, key = '', mem = null, step = 0, barNow = null;
  const ps = got.map(s => s.p === null ? 69 : s.p), can = (l, t) => t >= freeL[l] - .004 && t >= freeH[hand(l, lanes)] - .004;
  const take = (l, t, d) => { freeL[l] = t + d + (d ? R.rest : R.lane); freeH[hand(l, lanes)] = t + d + (d ? R.rest : R.hand); used[l]++; };
  got.forEach((s, i) => {
    const near = ps.slice(max(0, i - 6), i + 7), lo = min(...near), hi = max(...near), x = hi - lo < .9 ? (lanes - 1) / 2 : (ps[i] - lo) / (hi - lo) * (lanes - 1), next = got[i + 1], bar = barOf(s.b);
    if (bar !== barNow) { barNow = bar; step = 0; const mine = got.filter(g => barOf(g.b) === bar); key = mine.map((g, n) => (g.k - (bar * info.meter + info.down) * sub).toFixed(1) + (n ? Math.sign(round(ps[got.indexOf(g)] - ps[got.indexOf(mine[n - 1])])) : '')).join(); mem = memory.get(key); if (!mem) memory.set(key, []); }
    let l = -1, bc = 1e9; for (let q = 0; q < lanes; q++) {
      if (!can(q, s.t)) continue; const h = hand(q, lanes);
      let c = (lanes === 2 ? .8 : 1) * abs(q - x) + .5 * rnd() + (used[q] - min(...used.slice(0, lanes))) * .1;
      if (last) { const g = s.t - last.t; if (hand(last.l, lanes) === h && g < R.hand * 2.2) c += 1.3; if (last.l === q) c += abs(ps[i] - ps[i - 1]) < .6 && g > R.lane * 1.4 ? -.3 : .9; }
      if (lanes === 2) c += (q ? -1 : 1) * (s.lo - s.hi) * .5; if (mem && mem[step] === q) c -= 3; if (c < bc) { bc = c; l = q; }
    }
    if (l < 0) return; if (!mem) memory.get(key)[step] = l; step++;
    const L = 60 / info.bpm, n = { t: s.t, l }; notes.push(n);
    // a long tone becomes a hold; the other hand may go on playing on the higher levels
    const room = (next ? next.t : info.dur) - s.t, other = got.slice(i + 1).find((g, k) => level === 0 || k >= [0, 2, 4, 6][level]), end = min(s.t + s.d - .06, (level && lanes === 4 ? (other ? other.t : info.dur) : next ? next.t : info.dur) - R.rest, info.dur - .15);
    if (s.d >= R.hold * L && end - s.t >= max(.4, R.hold * L * .6) && holds < notes.length * [.22, .24, .24, .22][level] + .5 && (level || !last || !last.d) && (level < 1 || lanes === 2 || room > R.gap * 1.2)) {
      const e = when(floor(s.k) + max(1, floor((end - s.t) / L * sub + .15))), d = (e < end + .03 ? e : end) - s.t; if (d >= .38) { n.d = d; holds++; }
      if (n.d && rnd() < R.slide && s.t > info.dur * [1, .3, .12, .05][level] && can(l ^ 1, s.t)) n.to = l ^ 1;
    } else if (rnd() < R.swipe && room > max(.5, R.hand * 1.8) && s.t > info.dur * .15 && (!last || s.t - last.t > .28)) n.s = l === 0 ? 1 : l === lanes - 1 ? -1 : rnd() < .5 ? 1 : -1;
    take(l, s.t, n.d || 0); if (n.to !== undefined) freeL[n.to] = s.t + n.d + R.rest;
    // big moments get two blocks at once, one for each hand
    twos = min(2, twos + R.two * (got[i + 1] ? min(1, (got[i + 1].t - s.t) / (L * info.meter)) : 0));
    const m = lanes - 1 - l, big = s.pow > .5 && !n.s && (s.j === 0 || level > 2) && s.v > (level > 2 ? .9 : 1.3); if (R.two && twos >= 1 && big && can(m, s.t) && (!last || s.t - last.t > R.gap * 1.3) && room > R.gap * 1.3) { const b = { t: s.t, l: m }; if (n.d && level > 1 && n.to === undefined && rnd() < .4) b.d = n.d; notes.push(b); take(m, s.t, b.d || 0); twos -= 1; }
    last = n;
  });
  notes.sort((a, b) => a.t - b.t || a.l - b.l); for (const n of notes) { n.t = round(n.t * 1000) / 1000; if (n.d) n.d = round(n.d * 1000) / 1000; } return { lanes, notes };
};

/** Can two hands really play this? Gives a list of what's wrong (empty: fine). */
SF.fair = (map, level, dur = 1e9) => {
  const R = RULE[level], bad = [], H = [[], []], eps = .006; let before = -9;
  map.notes.forEach((n, i) => {
    if (n.t < before - 1e-6) bad.push([i, 'order']); if (n.t < 0 || n.t + (n.d || 0) > dur) bad.push([i, 'outside']);
    if (n.t - before > 1e-6 && n.t - before < R.gap - eps) bad.push([i, 'too fast']); before = n.t; if (n.d !== undefined && n.d < .3) bad.push([i, 'short hold']); if (n.to !== undefined && (n.to === n.l || hand(n.to, map.lanes) !== hand(n.l, map.lanes))) bad.push([i, 'slide too far']);
    H[hand(n.l, map.lanes)].push([n, i]);
  });
  for (const h of H) for (let i = 1; i < h.length; i++) { const [a] = h[i - 1], [b, k] = h[i], g = b.t - a.t - (a.d || 0); if (g < 1e-6) bad.push([k, 'hand is busy']); else if (g < (a.d ? R.rest : a.l === b.l ? R.lane : R.hand) - eps) bad.push([k, a.d ? 'no time after a hold' : a.l === b.l ? 'same lane too fast' : 'hand too fast']); if (a.s && g < .3) bad.push([k, 'no time after a swipe']); }
  for (let i = 0; i < map.notes.length; i++) { let c = 1; while (map.notes[i + c] && map.notes[i + c].t - map.notes[i].t < 1e-6) c++; if (c > 2) bad.push([i, 'more than two hands']); }
  return bad;
};
/** How hard is it? Blocks per second in the thickest 8 seconds, and a number from 1 to 12. */
SF.heat = map => { const T = map.notes.map(n => n.t); let m = 0; for (let i = 0, j = 0; i < T.length; i++) { while (T[i] - T[j] > 8) j++; m = max(m, i - j + 1); } return { peak: m / 8, num: max(1, min(12, round(m / 8 * 1.35 + (map.lanes === 2 ? .2 : 0)))) }; };
}
if (typeof module !== 'undefined') module.exports = globalThis.SF;
