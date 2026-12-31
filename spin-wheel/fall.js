'use strict';
// Falling things: the marble race and the name drop. A small physics engine calculates the whole run ahead (that takes a blink), then the page plays it like a film.
// Fair: the physics never know the names. A fair draw from rules.js decides who wins and puts the names on the marbles (or under the cups) to match.
const Fall = (() => {
  const Luck_ = typeof Luck !== 'undefined' ? Luck : require('./rules.js');
  const W = 400, DT = 1 / 120, G = 900;   // ✏️ EDIT: G = how strongly things fall
  // Small random numbers that can be repeated from a seed (only for how a track looks and bounces, never for who wins)
  const dice = seed => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };

  // ---------- The parts a track is made of. Each one gets the board b, its top y, a random R and the marble's size r, and returns how tall it is ----------
  const wall = (b, x1, y1, x2, y2, r = 5) => b.walls.push({ x1, y1, x2, y2, r }), peg = (b, x, y, r = 6, e = 0.5) => b.pegs.push({ x, y, r, e });
  const PARTS = {
    pegs(b, y, R, r) { const k = Math.floor(W / (2 * (2 * r + 10))), g = W / k, rows = 6; for (let i = 0; i < rows; i++) for (let j = 0; j <= k; j++) { const x = (j + (i % 2 ? 0.5 : 0)) * g; if (x <= W) peg(b, x, y + 40 + i * g * 0.72); } return 60 + rows * g * 0.72; },
    ramps(b, y, R, r) { const gap = Math.max(72, r * 5.5), drop = (W - gap) * 0.27; let side = R() < 0.5; for (let i = 0; i < 3; i++) { const t = y + 34 + i * (drop + 52); if (side) wall(b, 0, t, W - gap, t + drop); else wall(b, W, t, gap, t + drop); side = !side; } return 40 + 3 * (drop + 52); },
    mills(b, y, R, r) { const d = R() < 0.5 ? 1 : -1; [[0.25, 90, 1], [0.75, 90, -1], [0.5, 225, 1], [0.03, 225, -1], [0.97, 225, 1], [0.25, 360, -1], [0.75, 360, 1]].forEach(([x, dy, w]) => b.mills.push({ x: x * W, y: y + dy, len: 60, arms: 4, w: d * w * (1.4 + R() * 0.9), a: R() * 3, r: 5 })); return 445; },
    funnel(b, y, R, r) { const gap = Math.max(76, r * 6) / 2, h = (W / 2 - gap) * 0.6; wall(b, 0, y + 30, W / 2 - gap, y + 30 + h); wall(b, W, y + 30, W / 2 + gap, y + 30 + h); b.mills.push({ x: W / 2, y: y + 30 + h + 95, len: 66, arms: 3, w: (R() < 0.5 ? -1 : 1) * 2.4, a: R() * 3, r: 5 }); peg(b, 62, y + h + 150, 14, 0.7); peg(b, W - 62, y + h + 150, 14, 0.7); return h + 215; },
    bumps(b, y, R, r) { [[0.2, 70], [0.5, 70], [0.8, 70], [0.35, 165], [0.65, 165], [0.05, 165], [0.95, 165], [0.2, 260], [0.5, 260], [0.8, 260]].forEach(([x, dy]) => peg(b, x * W, y + dy, 21, 1.12)); return 320; },
    roofs(b, y, R, r) { for (let i = 0; i < 3; i++) b.slides.push({ x: W / 2, y: y + 62 + i * 105, half: 74, tilt: 0.3, amp: 118, w: (i % 2 ? -1 : 1) * (1.2 + R() * 0.5), a: R() * 6, r: 5 }); return 360; },
  };
  function track(seed, n, long) {
    const R = dice(seed), r = n <= 10 ? 13 : n <= 20 ? 11 : n <= 40 ? 9 : 8, b = { pegs: [], walls: [], mills: [], slides: [], marks: [], r }, names = Object.keys(PARTS);
    let y = 150; const list = []; while (list.length < (long ? 8 : 4)) { const bag = names.filter(p => p !== list[list.length - 1] && list.filter(q => q === p).length < (long ? 2 : 1)); list.push(bag[Math.floor(R() * bag.length)]); }
    for (const p of list) { b.marks.push({ y, p }); y += PARTS[p](b, y, R, r); }
    b.finish = y + 30; b.h = b.finish + 120; wall(b, 0, b.h - 4, W, b.h - 4, 8); return b;
  }
  // The peg board of the name drop: k cups at the bottom
  function board(k) {
    const cup = W / k, r = Math.max(5.6, Math.min(9.5, cup * 0.36)), b = { pegs: [], walls: [], mills: [], slides: [], marks: [], r, k, cup }, cols = 8, g = W / cols, rows = 8;
    for (let i = 0; i < rows; i++) for (let j = 0; j <= cols; j++) { const x = (j + (i % 2 ? 0.5 : 0)) * g; if (x <= W) peg(b, x, 78 + i * 38, 4.5, 0.55); }
    b.cups = 78 + rows * 38 + 12; b.h = b.cups + 92; for (let i = 1; i < k; i++) wall(b, i * cup, b.cups, i * cup, b.h, 2); wall(b, 0, b.h, W, b.h, 4); b.finish = b.cups + 34; return b;
  }

  // ---------- The engine ----------
  // Things that stand still are sorted into bands by height, so every marble only looks at what's near it
  const BAND = 48;
  function bands(b) {
    if (b.bands) return b.bands; const out = Array.from({ length: Math.ceil(b.h / BAND) + 2 }, () => ({ p: [], w: [] })), put = (kind, it, y1, y2) => { for (let i = Math.max(0, Math.floor((y1 - b.r - 4) / BAND)); i <= Math.min(out.length - 1, Math.floor((y2 + b.r + 4) / BAND)); i++) out[i][kind].push(it); };
    b.pegs.forEach(p => put('p', p, p.y - p.r, p.y + p.r)); b.walls.forEach(w => put('w', w, Math.min(w.y1, w.y2) - w.r, Math.max(w.y1, w.y2) + w.r)); return b.bands = out;
  }
  // Runs the board until everybody is through. xy = where the marbles start, film = keep every second step to play it later
  function run(b, xy, seed, { film = true, maxT = 70, after = 7 } = {}) {
    const n = xy.length / 2, r = b.r, R = dice(seed ^ 0x5bd1e995), X = Float64Array.from({ length: n }, (_, i) => xy[i * 2]), Y = Float64Array.from({ length: n }, (_, i) => xy[i * 2 + 1]), U = new Float64Array(n), V = new Float64Array(n), low = Float64Array.from(Y), calm = new Float64Array(n), done = new Float64Array(n).fill(Infinity), bs = bands(b), frames = [], hits = [], order = [];
    let t = 0, lastHit = 0, end = maxT; const knock = (s, i) => { if (film && s > 110 && t - lastHit > 0.045) { lastHit = t; hits.push([t, Math.min(1, s / 600), i]); } };
    // Marble i touches something at (cx, cy) with radius cr that moves with (su, sv). e = how bouncy
    const touch = (i, cx, cy, cr, su, sv, e) => {
      let dx = X[i] - cx, dy = Y[i] - cy, d = dx * dx + dy * dy; const m = r + cr; if (d >= m * m) return; d = Math.sqrt(d) || 0.001; dx /= d; dy /= d; X[i] = cx + dx * m; Y[i] = cy + dy * m;
      const ru = U[i] - su, rv = V[i] - sv, vn = ru * dx + rv * dy; if (vn < 0) { knock(-vn, i); const j = (1 + (vn < -40 ? e : 0)) * vn, f = 0.012 * (ru * -dy + rv * dx); U[i] -= j * dx + f * -dy; V[i] -= j * dy + f * dx; }
    };
    const line = (i, x1, y1, x2, y2, cr, e, ox, oy, w, mu) => { const lx = x2 - x1, ly = y2 - y1; let k = ((X[i] - x1) * lx + (Y[i] - y1) * ly) / (lx * lx + ly * ly); k = k < 0 ? 0 : k > 1 ? 1 : k; const cx = x1 + lx * k, cy = y1 + ly * k; touch(i, cx, cy, cr, mu - w * (cy - oy), w * (cx - ox), e); };
    for (let step = 0; t < end; step++) {
      if (film && step % 2 === 0) for (let i = 0; i < n; i++) frames.push(X[i], Y[i]);
      t = step * DT;
      for (let i = 0; i < n; i++) {
        V[i] += G * DT; const drag = 1 - 0.0011 * DT * Math.hypot(U[i], V[i]); U[i] *= drag; V[i] *= drag; X[i] += U[i] * DT; Y[i] += V[i] * DT;
        const here = bs[Math.max(0, Math.min(bs.length - 1, Math.floor(Y[i] / BAND)))];
        for (const p of here.p) { const dy = Y[i] - p.y, m = p.r + r; if (dy < m && dy > -m) touch(i, p.x, p.y, p.r, 0, 0, p.e); }
        for (const q of here.w) line(i, q.x1, q.y1, q.x2, q.y2, q.r, 0.35, 0, 0, 0, 0);
        for (const m of b.mills) { if (Math.abs(Y[i] - m.y) > m.len + r + 6) continue; for (let k = 0; k < m.arms; k++) { const a = m.a + m.w * t + k * Math.PI * 2 / m.arms; line(i, m.x, m.y, m.x + Math.cos(a) * m.len, m.y + Math.sin(a) * m.len, m.r, 0.3, m.x, m.y, m.w, 0); } }
        for (const s of b.slides) { if (Math.abs(Y[i] - s.y) > 50) continue; const x = s.x + Math.sin(s.a + s.w * t) * s.amp, u = Math.cos(s.a + s.w * t) * s.amp * s.w, h = s.half * s.tilt; line(i, x - s.half, s.y + h, x, s.y, s.r, 0.3, 0, 0, 0, u); line(i, x, s.y, x + s.half, s.y + h, s.r, 0.3, 0, 0, 0, u); }
        if (X[i] < r) { X[i] = r; if (U[i] < 0) U[i] *= -0.5; } else if (X[i] > W - r) { X[i] = W - r; if (U[i] > 0) U[i] *= -0.5; }
      }
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        let dy = Y[j] - Y[i]; if (dy > 2 * r || dy < -2 * r) continue; let dx = X[j] - X[i], d = dx * dx + dy * dy; if (d >= 4 * r * r) continue;
        d = Math.sqrt(d) || 0.001; dx /= d; dy /= d; const o = (2 * r - d) / 2; X[i] -= dx * o; Y[i] -= dy * o; X[j] += dx * o; Y[j] += dy * o;
        const vn = (U[j] - U[i]) * dx + (V[j] - V[i]) * dy; if (vn < 0) { knock(-vn, i); const k = vn * (vn < -40 ? 0.8 : 0.5); U[i] += k * dx; V[i] += k * dy; U[j] -= k * dx; V[j] -= k * dy; }
      }
      for (let i = 0; i < n; i++) {
        if (done[i] < Infinity) continue;
        if (Y[i] > b.finish) { done[i] = t; order.push(i); if (order.length === 1) end = Math.min(maxT, t + after); if (order.length === n) end = Math.min(end, t + 1.2); continue; }
        if (Y[i] > low[i] + 3) { low[i] = Y[i]; calm[i] = 0; } else if ((calm[i] += DT) > 1.3) { calm[i] = 0; low[i] = Y[i]; U[i] += (R() - 0.5) * 420; V[i] -= 120 + R() * 200; }   // (stuck? A little push)
      }
    }
    const rest = [...Array(n).keys()].filter(i => done[i] === Infinity).sort((a, b) => Y[b] - Y[a]);   // (who isn't through at the end: by how far they came)
    return { b, n, order: [...order, ...rest], done, through: order.length, frames: film ? Float32Array.from(frames) : null, hits, len: t, X, Y };
  }
  // ---------- A whole race: n marbles, all start side by side in random places ----------
  function race(n, seed, long, film = true) {
    for (let again = 0; ; again++) {
      const b = track(seed + again * 7717, n, long), R = dice(seed + 99 + again), per = Math.min(n, Math.floor(W / (2 * b.r + 5))), spots = [];
      for (let i = 0; i < n; i++) { const row = i / per | 0, inRow = Math.min(per, n - row * per); spots.push([(i % per + 0.5) * W / inRow + (R() - 0.5) * 3, 120 - row * (2 * b.r + 3)]); }
      for (let i = n - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; }
      const out = run(b, spots.flat(), seed, { film }); if (out.through || again > 5) return out;   // (nobody arrived? Another track)
    }
  }
  function drop(k, x, seed, film = true, b = board(k)) {
    const R = dice(seed + 5), out = run(b, [Math.max(12, Math.min(W - 12, x + (R() - 0.5) * 5)), 20], seed, { film, maxT: 25, after: 0.9 }); out.cup = Math.max(0, Math.min(k - 1, Math.floor(out.X[0] / b.cup))); return out;
  }
  // ---------- Who is who (the fair part) ----------
  // The draw comes first: the winner, then the second and so on. If not everybody fits, it also says who takes part, so everybody keeps the full chance
  const raceNames = (ws, out) => { const who = Array(out.n); Luck_.order(ws).slice(0, out.n).forEach((name, place) => { who[out.order[place]] = name; }); return who; };   // who[marble] = name
  const dropNames = (ws, cup, k = ws.length) => { const [win, ...others] = Luck_.order(ws).slice(0, k), rest = Luck_.shuffle(others); rest.splice(cup, 0, win); return rest; };   // who[cup] = name
  return { W, DT, race, drop, board, track, run, raceNames, dropNames, seed: () => Luck_.int(4294967295) + 1 };
})();
if (typeof module !== 'undefined') module.exports = Fall;
