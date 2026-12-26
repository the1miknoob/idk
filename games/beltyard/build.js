/* build.js: helpers for building: a belt that finds its own way, turning and mirroring plans, and the land. Runs in Node too. */
'use strict';
const BUILD = (() => {
  const { KIND, K, ITEMS } = typeof DATA !== 'undefined' ? DATA : require('./data.js');
  const { DX, DY } = typeof SIM !== 'undefined' ? SIM : require('./sim.js');
  const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // The parts for a belt from a to b. It goes around machines, crosses other belts, starts at a machine and ends at a machine.
  // first = the way the finger went first, split = may a drag out of the middle of a belt become a splitter?
  function route(sim, ax, ay, bx, by, first = -1, split = true, turnTo = 0) {
    const { w, kind, dir, at } = sim, A = ay * w + ax, Z = by * w + bx, mA = at[A], mZ = at[Z];
    if (A === Z) return mA || kind[A] && kind[A] !== K.BELT || sim.no(K.BELT, ax, ay) ? [] : [{ k: K.BELT, x: ax, y: ay, d: kind[A] ? dir[A] + 1 & 3 : turnTo }];
    if (mA && mA === mZ) return [];
    const x0 = Math.max(0, Math.min(ax, bx) - 14), y0 = Math.max(0, Math.min(ay, by) - 14), x1 = Math.min(w - 1, Math.max(ax, bx) + 14), y1 = Math.min(sim.h - 1, Math.max(ay, by) + 14);
    const bw = x1 - x0 + 1, id = s => (((s / 5 | 0) / w | 0) - y0) * bw * 5 + ((s / 5 | 0) % w - x0) * 5 + s % 5, C = new Int32Array(bw * (y1 - y0 + 1) * 5).fill(1e9), P = new Int32Array(C.length).fill(-1), heap = [];
    const cost = { get: s => C[id(s)], set: (s, v) => { C[id(s)] = v; } }, prev = { get: s => { const v = P[id(s)]; return v < 0 ? undefined : v; }, set: (s, v) => { P[id(s)] = v; } };
    // the heap keeps one number per place: way so far * 131072 + place
    const push = (c, s) => { const v = c * 131072 + s; let i = heap.push(v) - 1; while (i) { const p = i - 1 >> 1; if (heap[p] <= v) break; heap[i] = heap[p]; i = p; } heap[i] = v; };
    const pop = () => {
      const top = heap[0], v = heap.pop(), n = heap.length;
      if (n) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && heap[c + 1] < heap[c]) c++; if (heap[c] >= v) break; heap[i] = heap[c]; i = c; } heap[i] = v; }
      return top;
    };
    const sideFed = t => { const d = dir[t]; for (const s of [d + 1 & 3, d + 3 & 3]) { const x = t % w + DX[s], y = (t / w | 0) + DY[s]; if (sim.inside(x, y)) { const u = y * w + x; if (kind[u] > 0 && kind[u] < 10 && dir[u] === (s + 2 & 3) && kind[u] !== K.CROSS) return true; } } return false; };
    const flowsIn = (t, d) => { const u = t - DX[d] - DY[d] * w; return (kind[u] === K.BELT || kind[u] === K.TOUT || kind[u] === K.SPLIT || kind[u] === K.FILTER) && (dir[u] === d || kind[u] > 1 && kind[u] < 4) && dir[t] !== (d + 2 & 3); };
    cost.set(A * 5 + 4, 0); push(0, A * 5 + 4);
    let end = -1, n = 0;
    while (heap.length && n++ < 30000) {
      const v0 = pop(), s = v0 % 131072, c = (v0 - s) / 131072;
      if (c > cost.get(s)) continue;
      const t = s / 5 | 0, d = s % 5, x = t % w, y = t / w | 0;
      if (t === Z || mZ && at[t] === mZ) { end = s; break; }
      const old = d < 4 && t !== A && kind[t] === K.BELT, along = old && (dir[t] === d || flowsIn(t, d)), mustStraight = d < 4 && t !== A && (kind[t] === K.CROSS || old && !along && (dir[t] ^ d) & 1);
      for (let e = 0; e < 4; e++) {
        if (d < 4 && (e === (d + 2 & 3) || mustStraight && e !== d) && at[t] !== mA) continue;
        if (along && e !== dir[t] && !split) continue;
        if (d === 4 && (kind[t] === K.TOUT || kind[t] === K.TIN) && e !== dir[t]) continue;
        const nx = x + DX[e], ny = y + DY[e];
        if (nx < x0 || ny < y0 || nx > x1 || ny > y1) continue;
        const u = ny * w + nx, k = kind[u], inA = mA && at[u] === mA, goal = u === Z || mZ && at[u] === mZ;
        let q = 10;
        if (inA) q = 1;
        else if (!goal) {
          if (at[u] || sim.no(K.BELT, nx, ny)) continue;
          if (k && k !== K.BELT && k !== K.CROSS) continue;
          if (k === K.BELT) { if (dir[u] === e) q = 9; else if (dir[u] === (e + 2 & 3)) q = 60; else if (flowsIn(u, e)) q = 9; else if (sideFed(u)) continue; else q = 28; }
        } else if (!mZ && (sim.no(K.BELT, nx, ny) || k === K.TOUT || k === K.TIN && dir[u] === (e + 2 & 3))) continue;
        if (along && e !== dir[t]) q += 8;                // a splitter
        if (d < 4 && d !== e && !(mA && at[t] === mA)) q += 6;
        if (first >= 0 && e !== first && (d === 4 || mA && at[t] === mA) && !inA) q += 3;
        const v = u * 5 + e, g = c + q;
        if (!(cost.get(v) <= g)) { cost.set(v, g); prev.set(v, s); push(g, v); }
      }
    }
    if (end < 0) return [];
    const way = [];
    for (let s = end; s !== undefined; s = prev.get(s)) way.push([s / 5 | 0, s % 5]);
    way.reverse();
    const out = [];
    for (let i = 0; i < way.length; i++) {
      const [t, d] = way[i], x = t % w, y = t / w | 0, k = kind[t], next = i + 1 < way.length ? way[i + 1][1] : d;
      if (at[t]) continue;
      if (i === 0) {
        if (k && k !== K.BELT) continue;
        if (k === K.BELT) {
          if (dir[t] === next) continue;
          const f = sim.look(t, dir[t]);                  // pulled out of a running belt: share it
          if (split && f !== -1) { out.push({ k: K.SPLIT, x, y, d: next }); continue; }
        }
      } else if (i === way.length - 1 && k) { if (k !== K.BELT || dir[t] !== (d + 2 & 3)) continue; }
      else if (k === K.CROSS) continue;
      else if (k === K.BELT && (dir[t] === d || flowsIn(t, d))) { if (dir[t] !== next) out.push({ k: split ? K.SPLIT : K.BELT, x, y, d: next }); continue; }
      else if (k === K.BELT && (dir[t] ^ d) & 1 && next === d && !sideFed(t)) { out.push({ k: K.CROSS, x, y, d }); continue; }
      else if (k === K.BELT && dir[t] === next) continue;
      out.push({ k: K.BELT, x, y, d: next });
    }
    return out;
  }

  /* plans: parts counted from their own top left corner */
  const size = l => l.reduce((a, p) => [Math.max(a[0], p.x + KIND[p.k].s), Math.max(a[1], p.y + KIND[p.k].s)], [0, 0]);
  const turn = (l, h = size(l)[1]) => { return l.map(p => Object.assign({}, p, { x: h - p.y - KIND[p.k].s, y: p.x, d: p.d + 1 & 3 }, p.out ? { out: (p.out & 3) + 1 } : {})); };
  const flip = (l, w = size(l)[0]) => { const f = d => d & 1 ? d : d + 2 & 3; return l.map(p => Object.assign({}, p, { x: w - p.x - KIND[p.k].s, d: f(p.d) }, p.out ? { out: f(p.out - 1) + 1 } : {})); };
  const move = (l, x, y) => l.map(p => Object.assign({}, p, { x: p.x + x, y: p.y + y }));
  function cut(sim, x0, y0, x1, y1) {                     // everything inside a box
    const l = [], seen = new Set();
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const p = sim.part(x, y); if (!p || p.fixed || seen.has(p.y * sim.w + p.x)) continue;
      seen.add(p.y * sim.w + p.x); l.push(p);
    }
    const mx = Math.min(...l.map(p => p.x)), my = Math.min(...l.map(p => p.y));
    return { x: mx, y: my, parts: l.length ? move(l, -mx, -my) : [] };
  }
  const pack = l => l.map(p => [p.k, p.x, p.y, p.d, p.set || 0, p.out || 0]);
  const open = a => (Array.isArray(a) ? a : []).slice(0, 3000).filter(q => Array.isArray(q) && KIND[q[0]] && q[0] < 30 && q.every(v => Number.isInteger(v) && v >= 0 && v < 400))
    .map(q => Object.assign({ k: q[0], x: q[1], y: q[2], d: q[3] & 3, set: q[4] | 0 }, q[5] > 0 && q[5] < 5 ? { out: q[5] } : {}));

  // all blocks of one belt line, up to the machines at its ends
  function line(sim, t) {
    if (sim.dirty) sim.link();
    const seen = new Set([t]), { w, kind, nx } = sim;
    for (const u of seen) {
      if (seen.size > 600) break;
      for (let s = 0; s < 4; s++) {
        const v = nx[u * 4 + s]; if (v >= 0) seen.add(v);
        const x = u % w + DX[s], y = (u / w | 0) + DY[s], b = y * w + x; if (sim.inside(x, y) && kind[b] > 0 && kind[b] < 10 && nx[b * 4 + (s + 2 & 3)] === u) seen.add(b);
      }
    }
    return seen;
  }

  // a filter that has no way for the thing in it
  function stuck(sim, t) {
    if (!sim.n[t] || sim.mv[t * 4] || !sim.set[t]) return '';
    const s = sim.fr[t * 4], it = sim.it[t * 4], way = q => sim.nx[t * 4 + (q & 3)] !== -1;
    if (it === sim.set[t]) return way(s + 2) ? '' : ITEMS[it].name + ' goes straight on here, but no belt leads there.';
    return way(s + 1) || way(s + 3) ? '' : ITEMS[it].name + ' has to leave at the side, but no belt starts there.';
  }

  // Why does a belt stand still? Look where it ends.
  function whyBelt(sim, x, y) {
    let t = y * sim.w + x, i = 0;
    const k = sim.kind[t], n = sim.n[t] + sim.n2[t], what = n ? ITEMS[sim.it[t * 4 + (sim.n[t] ? 0 : 2)]] : null;
    if (k === K.FILTER) return stuck(sim, t) || 'Your chosen thing goes straight on, the rest goes to the sides.';
    if (!n) return k === K.TIN && sim.nx[t * 4 + sim.dir[t]] < 0 ? 'This tunnel has no exit.' : 'Empty: nothing comes in.';
    if (sim.mv[t * 4]) return 'Carries ' + what.many + '.';
    for (; i < 4000 && sim.kind[t] < 10 && sim.kind[t] !== K.SPLIT && sim.kind[t] !== K.FILTER && sim.kind[t] !== K.CROSS; i++) {
      const v = sim.nx[t * 4 + sim.dir[t]];
      if (v === -1) return 'Waits: this belt leads nowhere.';
      if (v < -1) { const m = sim.machs[-2 - v], it = ITEMS[sim.it[t * 4]]; return m ? 'Waits: the ' + KIND[m.k].name.toLowerCase() + ' at its end ' + (m.bad === sim.it[t * 4] && sim.tick - m.badT < 60 ? 'can\'t use ' + it.many + '.' : 'is full of ' + it.many + '.') : 'Waits.'; }
      t = v;
    }
    return 'Waits: the way on is full.';
  }

  // ✏️ EDIT: the land. [ground, blocks right of the yard, blocks below it, how big]. 1 iron 2 copper 3 coal 4 stone 5 sand 6 uranium 7 water 8 oil
  const NEAR = [[1, -.5, 7.5, 2.9], [2, 9, 1, 2.9], [4, -9.5, 0, 2.7], [3, 0, -8.5, 2.8], [5, 12, -11, 3], [7, -14, -13, 4.6], [8, -21, 12, 2.6], [6, 27, 20, 2.6], [1, 14, 15, 3.6], [2, -13, 14, 3.4]];
  function land(sim, seed) {
    const r = rng(seed), g = sim.ground, w = sim.w, h = sim.h, cx = w / 2, cy = h / 2, all = [];
    const blob = (k, x, y, rad) => {
      all.push([x, y, rad]);
      for (let j = Math.floor(y - rad - 1); j <= y + rad + 1; j++) for (let i = Math.floor(x - rad - 1); i <= x + rad + 1; i++) {
        const e = r(); if (sim.inside(i, j) && Math.hypot(i + .5 - x, (j + .5 - y) * 1.08) + (e - .5) * (k === 7 ? .5 : 1.1) < rad) g[j * w + i] = k;
      }
    };
    for (const [k, x, y, s] of NEAR) blob(k, cx + x, cy + y, s);
    for (let i = 0; i < 900 && all.length < 62; i++) {    // farther away there's more of everything
      const a = r() * 6.283, d = 26 + r() * (w / 2 - 32), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, q = r(), rad = 3 + r() * 2 + d / w * 4;
      if (all.some(o => Math.hypot(o[0] - x, o[1] - y) < o[2] + rad + 3)) continue;
      blob(q < .22 ? 1 : q < .42 ? 2 : q < .55 ? 3 : q < .66 ? 4 : q < .76 ? 5 : q < .88 ? 7 : q < .95 ? 8 : 6, x, y, rad);
    }
    sim.place({ k: K.HUB, x: cx - 2, y: cy - 2, d: 0, fixed: 1 });
    return sim;
  }
  return { stuck, line, route, size, turn, flip, move, cut, pack, open, whyBelt, land, rng };
})();
if (typeof module !== 'undefined') module.exports = BUILD;
