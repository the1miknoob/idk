'use strict';
/* Flipway, the rules: how your craft moves, what holds it and what hurts it. No drawing in here, so this also runs in Node, where a computer player proves that every road can be done.
   Everything is counted in rows (p, along the road), lanes (x, sideways, 0 is the middle) and h (height over the ground you stand on). A row lasts one beat of the music. */
(() => {
const FW = globalThis.FW = globalThis.FW || {};
const N = 16, HALF = 0.28, DT = 1 / 120, P0 = 3;          // a tunnel has 16 lanes around, a road uses the middle 7
// ✏️ EDIT: how it feels. Lengths are in rows, heights in blocks, times in seconds
const FEEL = { jump: 3.4, high: 1.9, launch: 6.2, launchHigh: 3.6, flip: 2.4, roof: 5.6, boost: 1.35, boostRows: 6, late: 0.12, early: 0.15 };
// What one field of the road can be, and how high its top is (-99: nothing there, you fall)
const C = { hole: 0, floor: 1, tall: 2, low: 3, rail: 4, launch: 5, boost: 6, flip: 7, slide: 8, arm: 9, up: 10, down: 11, crumble: 12, late: 13, bar: 14 };
const TOP = [-99, 0, 2.6, 0.9, 0.5, 0, 0, 0, 2.6, 2.6, 2.6, 0, -99, 0, 0];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lane = x => ((Math.round(x) % N) + N) % N;
const latOf = beat => 7.2 + (0.23 - beat) * 30;   // lanes per second you can move sideways
const id = (r, side, k) => r * 32 + side * 16 + k;

const start = (o = {}) => ({ p: P0, x: 0, h: 0, vx: 0, vh: 0, side: 0, on: true, air: 0, jumped: false, grav: 0, want: 0, boost: 0, safe: 0, slow: 0, t: 0, shields: 0, forever: false,
  dead: '', won: false, flag: 0, gems: 0, jumps: 0, hits: 0, closes: 0, flips: 0, launches: 0, boosts: 0, ring: 0, roof: 0, closeT: 0, rub: 0, got: new Set(), gone: new Set(), ev: [], ...o });

const cells = (R, side) => side ? R.rc : R.c;
function topOf(q, R, r, side, k) { const c = cells(R, side); if (!c) return -99; const t = TOP[c[k]]; return t > 0 && q.gone.size && q.gone.has(id(r, side, k)) ? 0 : t; }
const isBar = (q, R, r, side, k) => { const c = cells(R, side); return !!c && c[k] === C.bar && !q.gone.has(id(r, side, k)); };
const blocks = (q, R, r, k) => { const t = topOf(q, R, r, q.side, k); return t > q.h + 0.35 && !(cells(R, q.side)[k] === C.rail) || q.h > 0.35 && q.h < 2.9 && isBar(q, R, r, q.side, k); };
function ground(q, R, r) { let g = -99; for (const d of [-0.2, 0.2]) { const t = topOf(q, R, r, q.side, lane(q.x + d)); if (t > g && t <= q.h + 0.35) g = t; } return g; }

// After a fall with a shield left: back onto the next good spot
function rescue(T, q) {
  const r0 = Math.floor(q.p) + 1;
  for (let r = r0; r < r0 + 24; r++) { T.need(r + 4); if (r + 3 >= T.rows.length) break;
    for (const side of q.side ? [1, 0] : [0, 1]) for (let d = 0; d < N; d++) { const x = Math.round(q.x) + (d % 2 ? (d + 1) / 2 : -d / 2); let ok = Math.abs(T.rows[r].bend) > 0.98 || Math.abs(x) < 8;
      for (let j = 0; j < 3 && ok; j++) ok = topOf(q, T.rows[r + j], r + j, side, lane(x)) === 0 && !isBar(q, T.rows[r + j], r + j, side, lane(x));
      if (ok) { Object.assign(q, { p: r + 0.02, x, h: 2, vh: 0, vx: 0, side, on: false, jumped: true, grav: 0, boost: 0, safe: 1.6, slow: 0.9, dead: '' }); q.ev.push('rescue'); return; } } }
  q.dead = 'fell'; q.ev.push('crash');
}
function hurt(T, q, why, r, ks) {
  const smash = () => { for (const k of ks) { q.gone.add(id(r, q.side, k)); q.ev.push(['smash', r, q.side, k]); } };
  if (q.safe > 0) return why === 'fell' ? rescue(T, q) : smash();
  if (q.shields > 0 || q.forever) { if (!q.forever) q.shields--; q.hits++; q.ev.push('saved'); if (why === 'fell' || why === 'edge') rescue(T, q); else { smash(); q.safe = 1.3; q.slow = q.forever ? 1 : 0.45; } return; }
  q.dead = why; q.ev.push('crash');
}
// Coming to a new row: is something in the way?
function enter(T, q, r) {
  T.need(r + 40);
  if (T.finish && r >= T.finish) { q.won = true; q.ev.push('won'); return; }
  const R = T.rows[r], la = Math.round(q.x - HALF), a = lane(q.x - HALF), b = lane(q.x + HALF), A = blocks(q, R, r, a), B = blocks(q, R, r, b), why = q.h < -0.35 ? 'edge' : isBar(q, R, r, q.side, a) || isBar(q, R, r, q.side, b) ? 'bar' : 'block';
  if (R.flag && q.flag < r) { q.flag = r; q.ev.push('flag'); }
  if (Math.abs(R.bend) > 0.98) q.ring++; if (q.side) q.roof++;
  if (a === b ? A : A && B) hurt(T, q, why, r, a === b ? [a] : [a, b]);
  else if (A || B) { // only a corner: a small touch pushes you aside, more than that hurts
    const over = A ? la + 0.5 - (q.x - HALF) : q.x + HALF - la - 0.5;
    if (over < 0.22) { q.x += A ? over : -over; q.rub = 1; } else hurt(T, q, why, r, [A ? a : b]); }
  if (q.dead) return;
  if (cells(R, q.side) && q.closeT <= 0 && q.h < 2) for (const s of [-1, 1]) { const k = Math.round(q.x) + s, c = cells(R, q.side)[lane(k)]; // very close to a wall: that counts
    if (TOP[c] > 2 && !q.gone.has(id(r, q.side, lane(k))) && Math.abs(k - q.x) - 0.5 - HALF < 0.16) { q.closes++; q.closeT = 1; q.ev.push('close'); } }
}
function pads(q, R, r) {
  const c = cells(R, q.side); if (!c || q.h > 0.5) return;
  const t = c[lane(q.x)], beat = R.beat;
  if (t === C.boost && q.padRow !== r) { q.padRow = r; q.boost = FEEL.boostRows; q.boosts++; q.ev.push('boost'); }
  else if (t === C.launch && q.vh <= 0) { q.h = Math.max(q.h, 0); q.vh = 4 * FEEL.launchHigh / (FEEL.launch * beat); q.grav = 8 * FEEL.launchHigh / (FEEL.launch * beat) ** 2; q.on = false; q.jumped = true; q.want = 0; q.launches++; q.ev.push('launch'); }
  else if (t === C.flip) { q.side ^= 1; q.h = FEEL.roof - q.h; q.vh = 0; q.grav = 2 * FEEL.roof / (FEEL.flip * beat) ** 2; q.on = false; q.jumped = true; q.want = 0; q.vx = 0; q.flips++; q.ev.push('flip'); }
}
/* One small step in time. inp: { steer: -1 to 1 as seen on the screen, to: a lane to go to (finger, mouse) or null, jump: pressed just now } */
function step(T, q, inp) {
  if (q.dead || q.won) return;
  const dt = DT, r = Math.floor(q.p), R = T.rows[r], beat = R.beat, lat = latOf(beat);
  q.t += dt; if (q.safe > 0) q.safe -= dt; if (q.slow > 0) q.slow -= dt; if (q.closeT > 0) q.closeT -= dt; if (q.rub > 0) q.rub -= dt * 5;
  if (inp.to != null) { let d = inp.to - q.x; q.vx += (clamp(d * 26, -lat * 1.8, lat * 1.8) - q.vx) * 0.45; }
  else { q.vx += (inp.steer * lat * (q.side ? -1 : 1) - q.vx) * (1 - Math.exp(-dt / 0.038)); if (Math.abs(q.vx) < 0.02) q.vx = 0; }
  if (q.vx) { // walls and rails stop you from the side, but don't hurt
    const s = Math.sign(q.vx), nx = q.x + q.vx * dt, L = Math.round(nx + s * HALF);
    if (topOf(q, R, r, q.side, lane(L)) > q.h + 0.35) { const e = L - s * (0.5 + HALF); if ((e - q.x) * s > 0) q.x = e; q.vx = 0; q.rub = 1; } else q.x = nx; }
  const rate = (q.boost > 0 ? FEEL.boost : 1) * (q.slow > 0 ? 0.5 : 1) / beat, p = q.p + rate * dt;
  if (Math.floor(p) > r) { const was = q.p; enter(T, q, r + 1); if (q.dead) { q.p = r + 0.98; return; } if (q.won) { q.p = p; return; } if (q.p === was) q.p = p; } else q.p = p;
  if (q.boost > 0) q.boost -= rate * dt;
  const r2 = Math.floor(q.p), Q = T.rows[r2], g = ground(q, Q, r2);
  if (q.on) { if (g < q.h - 0.01) { q.on = false; q.air = 0; q.vh = 0; } else { q.h = g; pads(q, Q, r2); } }
  if (inp.jump) q.want = FEEL.early; else if (q.want > 0) q.want -= dt;
  if (q.want > 0 && (q.on || !q.jumped && q.air < FEEL.late)) { q.vh = 4 * FEEL.high / (FEEL.jump * beat); q.on = false; q.jumped = true; q.want = 0; q.air = 0; q.jumps++; q.ev.push('jump'); }
  if (!q.on) { q.air += dt; q.vh -= (q.grav || 8 * FEEL.high / (FEEL.jump * beat) ** 2) * dt; q.h += q.vh * dt;
    if (q.vh <= 0 && g > -50 && q.h <= g) { q.h = g; q.hard = -q.vh; q.vh = 0; q.on = true; q.jumped = false; q.grav = 0; q.ev.push('land'); pads(q, Q, r2); }
    else if (q.h < -3.2) hurt(T, q, 'fell', r2, []); }
  const it = q.side ? Q.rg : Q.g; // gems and shields
  if (it) for (let k = Math.round(q.x) - 1; k < Math.round(q.x) + 2; k++) { const j = lane(k), w = it[j]; if (!w || Math.abs(k - q.x) > 0.74 || (w === 2 ? q.h < 0.45 || q.h > 3.4 : q.h > 1.4 || q.h < -0.3)) continue; const u = id(r2, q.side, j);
    if (!q.got.has(u)) { q.got.add(u); if (w === 3) { q.shields = Math.min(3, q.shields + 1); q.ev.push(['shield', r2, q.side, j]); } else { q.gems++; q.ev.push(['gem', r2, q.side, j, w]); } } }
}

/* The planner. It works from the end of the road back to its start and works out, for every spot, how likely a player with slightly shaky hands gets through, and what he should do there. */
const Q = 4, XN = 160, SH = 1 << 14;
function plan(T, r0, r1, shaky = 1) {
  T.need(r1 + 12); const K = (r1 - r0) * Q, V = [0, 1].map(() => new Float32Array((K + Q * 9) * XN)), A = [0, 1].map(() => new Int8Array(K * XN)), blur = [0, 1].map(() => new Float32Array((K + Q * 9) * XN)), n = { gone: { size: 0, has: () => false }, h: 0, side: 0, x: 0 };
  for (const v of [...V, ...blur]) v.fill(1, K * XN);
  const top = (r, side, k) => { const c = cells(T.rows[r], side); return c ? TOP[c[k]] : -99; }, bar = (r, side, k) => { const c = cells(T.rows[r], side); return !!c && c[k] === C.bar; };
  const F = [0, 1].map(() => [0, 1, 2].map(() => new Float32Array(XN * 3).fill(-1))); // jumps from here and a little later, so the best jump is one with time to spare
  const LX = i => Math.round(i / 10) & 15, wide = i => [LX(i - 2 + XN), LX(i + 2)];
  const ends = []; for (let r = Math.max(0, r0 - 7); r < r1 + 9; r++) { const R = T.rows[r], pad = [R.c, R.rc].some(c => c && c.reduce((s, t) => s + (t === C.boost), 0) >= 5); ends[r] = pad ? r + FEEL.boostRows : Math.max(0, ends[r - 1] || 0); } // until which row a speed pad works
  const fly = (k, i, side, d, rows, high, from, B0) => { // through the air: does it end well?
    const n = Math.max(1, Math.round(rows * Q)); let x = i;
    for (let j = 1; j <= n + 5; j++) { const kk = k + j, r = r0 + (kk / Q | 0), z = j / n; if (kk >= K + Q * 8) return 1; x = i + d * j; const xi = ((Math.round(x) % XN) + XN) % XN, h = from ? from * (1 - z * z) : 4 * high * z * (1 - z), [a, b] = wide(xi);
      if (kk % Q === 0) { for (const c of [a, b]) if (top(r, side, c) > h + 0.3 || h > 0.3 && h < 2.95 && bar(r, side, c)) return 0; }
      if (z >= 0.5 || from) { const g = Math.max(top(r, side, a) <= h + 0.35 ? top(r, side, a) : -99, top(r, side, b) <= h + 0.35 ? top(r, side, b) : -99); if (g > -50 && h <= g + 0.06) return blur[side][kk * XN + xi] * (top(r, side, a) > -50 && top(r, side, b) > -50 ? 1 : 0.5); } // (landing with half a craft over the edge is a bad plan)
      if (h < -0.3) return 0; }
    return 0; };
  for (let k = K - 1; k >= 0; k--) { const r = r0 + (k / Q | 0), R = T.rows[r], fast = Math.max(0, ends[r] - r0 - k / Q), lat = latOf(R.beat) * R.beat / Q * 10 / (fast ? FEEL.boost : 1) * 0.87, far = n => n + Math.min(fast, n * FEEL.boost) * (1 - 1 / FEEL.boost), J = far(FEEL.jump), nr = r0 + ((k + 1) / Q | 0), first = (k + 1) % Q === 0;
    for (let side = 0; side < 2; side++) { if (side && !R.rc) { continue; } const c = cells(R, side); F[side][k % 3].fill(-1);
      for (let i = 0; i < XN; i++) { const [a, b] = wide(i), ta = TOP[c[a]], tb = TOP[c[b]], t = c[LX(i)]; if (Math.max(ta, tb) < -50 || Math.max(ta, tb) > 0.95 || TOP[t] > 0.95) continue; const h = Math.max(ta, tb), at = k * XN + i; let best = 0, act = 0;
        const go = (v, a) => { if (v > best + 1e-6) { best = v; act = a; } };
        if (t === C.launch) for (const d of [0, -1, 1, -0.5, 0.5]) go(fly(k, i, side, d * lat, far(FEEL.launch), FEEL.launchHigh, 0), 10 + d * 2);
        else if (t === C.flip) for (const d of [0, -0.5, 0.5]) go(fly(k, i, side ^ 1, d * lat, far(FEEL.flip), 0, FEEL.roof), 10 + d * 2);
        else { for (const d of [0, -1, 1]) { let ni = i + d * lat, xi = ((Math.round(ni) % XN) + XN) % XN; const [p, q] = wide(xi); // roll on, straight or to a side
            if (d && !first && Math.max(top(r, side, p), top(r, side, q)) > h + 0.35) continue;
            const tp = top(nr, side, p), tq = top(nr, side, q); if (first && (tp > h + 0.35 && t !== C.rail || tq > h + 0.35)) continue; if (h > 0.35 && first && (bar(nr, side, p) || bar(nr, side, q))) continue; if (Math.max(tp, tq) < -50) continue;
            const v0 = blur[side][(k + 1) * XN + xi]; go(d ? v0 * 0.93 + blur[side][(k + 1) * XN + i] * 0.0695 : v0, d); } // (a step to the side may come a moment late, so better start early)
          for (const d of [0, -1, 1]) { const f = best > 0.999 ? best : fly(k, i, side, d * lat, J, FEEL.high, 0), j = i * 3 + d + 1, l1 = F[side][(k + 1) % 3][j], l2 = F[side][(k + 2) % 3][j]; F[side][k % 3][j] = f; go((f * 0.5 + (l1 < 0 ? f * 0.75 : l1) * 0.25 + (l2 < 0 ? f * 0.75 : l2) * 0.25) * 0.9985, 5 + d); } }
        V[side][at] = best; A[side][at] = act; }
      const o = k * XN, v = V[side], w = blur[side], e = 0.012 * shaky; // shaky hands: sometimes you end up a bit further left or right than you wanted
      for (let i = 0; i < XN; i++) w[o + i] = v[o + i] * (1 - 4 * e) + e * (v[o + (i + 2) % XN] + v[o + (i + XN - 2) % XN] + v[o + (i + 5) % XN] + v[o + (i + XN - 5) % XN]); } }
  return { V, A, r0, r1, chance: (p, x, side = 0) => { const k = clamp(Math.floor((p - r0) * Q), 0, K - 1); return V[side][k * XN + ((Math.round(x * 10) % XN) + XN) % XN]; }, act: (p, x, side) => { const k = Math.floor((p - r0) * Q); return k < 0 || k >= K ? 0 : A[side][k * XN + ((Math.round(x * 10) % XN) + XN) % XN]; } };
}
/* A computer player. skill 1 plays the plan, lower ones see late, press late and wobble like a beginner. */
function bot(T, P, skill = 1, rnd = Math.random, greedy = false) {
  let k = -1, dir = 0, x0 = 0, p0 = 0, per = 0, end = 1, flips = 0, pads = 0, jump = false, was = true; const wait = [], late = Math.round((1 - skill) * 3), step = q => latOf(T.rows[Math.floor(q.p)].beat) * T.rows[Math.floor(q.p)].beat * 0.87 / (q.boost > 0 ? FEEL.boost : 1); // lanes per row
  const aim = (q, d, rows) => { x0 = q.x; p0 = q.p; per = d * step(q); end = rows + (rows > 1 ? Math.min(q.boost > 0 ? q.boost : 0, rows * FEEL.boost) * 0.26 - 0.05 : 0); }; // the line the plan had in mind, and where it ends
  return q => { const kk = Math.floor(q.p * Q), n = q.launches + q.flips; jump = false; if (was && !q.on && !q.jumped) aim(q, 0, 1); // rolled over an edge: straight down
    was = q.on;
    if (n !== pads) { const f = q.flips - flips & 1, a = P.act(Math.floor(q.p) + 0.01, q.x, q.side ^ f); aim(q, a > 7 ? (a - 10) / 2 : 0, f ? FEEL.flip : FEEL.launch); pads = n; flips = q.flips; } // a pad threw us: which way did the plan say?
    else if (kk !== k && q.on) { let a = P.act(q.p, q.x + (1 - skill) * 0.45 * (rnd() - 0.5), q.side); if (dir && a === -dir) { const s = step(q) / Q * 3, at = (kk + 3.1) / Q; if (P.chance(at, q.x + dir * s, q.side) > P.chance(at, q.x + a * s, q.side) * 0.97) a = dir; } // no dithering between two ways that are as good
      if (greedy && a < 2) { const r = Math.floor(q.p), s = step(q) / Q; // it also likes gems, as long as the way stays safe
        for (let j = 0; j < 9; j++) { const R = T.rows[r + j], g = R && (q.side ? R.rg : R.g); if (!g) continue; let near = 99, w = 0; for (let l = 0; l < N; l++) if ((g[l] === 1 || g[l] === 2) && !q.got.has(id(r + j, q.side, l))) { let d = (l - q.x) % N; if (d > 8) d -= N; if (d < -8) d += N; if (Math.abs(d) < Math.abs(near)) { near = d; w = g[l]; } }
          if (near > 90) continue; const go = Math.abs(near) < 0.3 ? 0 : Math.sign(near), at = (kk + 1.1) / Q, ahead = r + j + 0.5 - q.p; if (w === 2 && Math.abs(near) < 0.7 && ahead < 1.9 && P.chance(q.p + FEEL.jump, q.x, q.side) > 0.8) a = 5; else if (P.chance(at, q.x + go * s, q.side) > P.chance(at, q.x + a * s, q.side) * (greedy === true ? 0.95 : greedy)) a = go; break; } }
      wait.push(a); let b = late && rnd() < 0.5 ? wait[Math.max(0, wait.length - 1 - late)] : a; if (wait.length > 8) wait.shift();
      if (rnd() < (1 - skill) * 0.12) b = 0; if (b > 3) { jump = b < 8; dir = b < 8 ? b - 5 : 0; } else dir = b; aim(q, dir, jump ? FEEL.jump : 0.4); }
    k = kk; const d = clamp((x0 + per * Math.min(q.p - p0 + 0.12, end) - q.x) * 6, -1, 1); return { steer: q.side ? -d : d, to: null, jump }; };
}
// Plays a whole road. Gives back the runner at the end.
function playOut(T, P, skill, rnd, opt = {}, maxRow = 1e9) { const q = start(opt), b = bot(T, P, skill, rnd); let n = 0; while (!q.dead && !q.won && q.p < maxRow && n++ < 1e6) { step(T, q, b(q)); q.ev.length = 0; } return q; }

/* Ghosts: 7 times a second we note where you are. 3 letters each: rows moved, lane, height (and side). */
const HZ = 7, AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function recorder() { let s = '', n = 0, p = P0; return { add(q) { if (q.t * HZ < n) return; n++; const d = clamp(Math.round((q.p - p) * 24), 0, 63); p += d / 24; const x = ((q.x + 8) % N + N) % N; s += AB[d] + AB[clamp(Math.floor(x * 4), 0, 63)] + AB[clamp(Math.round((q.h + 1) * 4), 0, 31) + (q.side ? 32 : 0)]; }, get text() { return s; } }; }
function readGhost(s) { if (typeof s !== 'string' || s.length > 9000 || /[^\w-]/.test(s)) return null; const a = []; let p = P0; for (let i = 0; i + 2 < s.length; i += 3) { p += AB.indexOf(s[i]) / 24; const x = AB.indexOf(s[i + 1]) / 4 - 8, h = AB.indexOf(s[i + 2]); let X = x; if (a.length) { const l = a[a.length - 1].x; while (X - l > 8) X -= 16; while (X - l < -8) X += 16; } a.push({ p, x: X, h: (h & 31) / 4 - 1, side: h >> 5 }); } return a.length > 3 ? a : null; }
function ghostAt(a, t) { const f = t * HZ, i = Math.floor(f), u = f - i; if (i >= a.length - 1) return null; const A = a[Math.max(0, i - 1)], b = a[i], c = a[i + 1], D = a[Math.min(a.length - 1, i + 2)], cr = k => b[k] + 0.5 * u * (c[k] - A[k] + u * (2 * A[k] - 5 * b[k] + 4 * c[k] - D[k] + u * (3 * (b[k] - c[k]) + D[k] - A[k])));
  const same = A.side === b.side && b.side === c.side && c.side === D.side; return { p: b.p + (c.p - b.p) * u, x: cr('x'), h: same ? Math.max(-3, cr('h')) : b.side === c.side ? b.h + (c.h - b.h) * u : u < 0.5 ? b.h : c.h, side: u < 0.5 ? b.side : c.side }; }

Object.assign(FW, { N, HALF, DT, P0, FEEL, C, TOP, HZ, clamp, lane, latOf, id, start, step, topOf, plan, bot, playOut, recorder, readGhost, ghostAt });
if (typeof module !== 'undefined') module.exports = FW;
})();
