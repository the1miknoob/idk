'use strict';
// Rules, makers and solvers for hidden pictures, bridges, pipes, pour and slide. (What every kind has to offer is written at the top of logic.js)
(G => {
  const PP = G.PP, { range, bits } = PP, near = PP.near;
  const zero = n => range(n).map(() => 0);

  // ---------- hidden pictures: S.v 1 = filled, 2 = empty for sure ----------
  // what can every cell of one line still be (1 = filled, 2 = empty, 3 = both), if all its blocks have to fit?
  const line = PP.lineFit = (clue, t) => {
    const n = t.length, k = clue.length, A = range(k + 1).map(() => new Uint8Array(n + 3)), Z = range(k + 2).map(() => new Uint8Array(n + 3)), can = zero(n), full = i => i < n && t[i] === 1;
    const fits = (j, s) => { const e = s + clue[j]; if (e > n || full(e)) return false; for (let i = s; i < e; i++) if (t[i] === 2) return false; return true; };
    A[0][0] = 1; for (let i = 1; i <= n + 1; i++) A[0][i] = A[0][i - 1] && !full(i - 1) ? 1 : 0;
    for (let j = 1; j <= k; j++) for (let i = 1; i <= n + 1; i++) { const s = i - 1 - clue[j - 1]; A[j][i] = A[j][i - 1] && !full(i - 1) || s >= 0 && A[j - 1][s] && fits(j - 1, s) ? 1 : 0; }
    Z[k][n + 1] = 1; for (let i = n; i >= 0; i--) Z[k][i] = Z[k][i + 1] && !full(i) ? 1 : 0;
    for (let j = k - 1; j >= 0; j--) for (let i = n; i >= 0; i--) Z[j][i] = Z[j][i + 1] && !full(i) || fits(j, i) && Z[j + 1][i + clue[j] + 1] ? 1 : 0;
    for (let j = 0; j < k; j++) for (let s = 0; s + clue[j] <= n; s++) if (A[j][s] && fits(j, s) && Z[j + 1][s + clue[j] + 1]) { for (let i = s; i < s + clue[j]; i++) can[i] |= 1; if (s + clue[j] < n) can[s + clue[j]] |= 2; }
    for (let j = 0; j <= k; j++) for (let i = 0; i < n; i++) if (!full(i) && A[j][i] && Z[j][i + 1]) can[i] |= 2;
    return can;
  };
  const clueOf = a => { const c = []; let n = 0; for (const x of a.concat(0)) if (x) n++; else if (n) { c.push(n); n = 0; } return c; };
  const pic = PP.picture = art => { const w = art[0].length, h = art.length, sol = art.flatMap(r => [...r].map(c => c === '.' ? 0 : 1)); return { k: 'picture', w, h, sol, art, R: range(h).map(r => clueOf(sol.slice(r * w, r * w + w))), C: range(w).map(c => clueOf(range(h).map(r => sol[r * w + c]))) }; };
  // little creatures nobody has ever seen: random, but the same on both sides
  function creature(n, R) {
    for (;;) {
      const h = n >> 1, g = range(n).map(() => Array(n).fill('.')), [a, b, eye] = R.pick(['rok', 'gdk', 'bck', 'vpk', 'oyk', 'cbk', 'pvk']), put = (x, y, c) => { if (y >= 0 && y < n && x >= 0 && x < n) { g[y][x] = c; g[y][n - 1 - x] = c; } }, mid = n % 2 ? h : h - 1;
      const top = 1 + R.int(n / 5 | 0), bot = n - 1 - R.int(n / 4 | 0) - (n > 5 ? 1 : 0); let w = 1 + R.int(h - 1); for (let y = top; y <= bot; y++) { for (let x = mid - w + 1; x <= mid; x++) put(x, y, a); w = Math.max(1, Math.min(h, w + R.int(5) - 2 + (y < n / 2 ? 1 : 0))); }
      if (n > 5) { const e = top + 2 + R.int(3), s = n > 14 ? 2 : 1, x = mid - 1 - R.int(2); for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) put(x - i, e + j, R() < .5 ? '.' : eye); for (let y = e + 3; y < bot - 1; y++) for (let k = 0, m = R.int(h - 2); k < m; k++) if (g[y][mid - k] === a) put(mid - k, y, b); for (let y = bot + 1; y < n; y++) for (let k = 1 + R.int(2); k < h; k += 3) if (g[y - 1][mid - k] !== '.') put(mid - k, y, a); const q = R.int(3); for (let y = 0; y < top; y++) put(mid - q - (top - y), y, b); }
      const P = pic(g.map(r => r.join(''))); P.k = 'picture'; const f = P.sol.filter(x => x).length / n / n; if (f > .35 && f < .8 && PP.think(P).ok) return P;
    }
  }
  const SIZE = [5, 5, 10, 15, 20];
  PP.kinds.picture = {
    fresh: P => ({ v: zero(P.w * P.h), n: zero(P.w * P.h), x: zero(P.w * P.h) }),
    wrong: (P, S) => range(S.v.length).filter(i => S.v[i] === 1 && !P.sol[i] || S.v[i] === 2 && P.sol[i]),
    done: (P, S) => P.sol.every((x, i) => (S.v[i] === 1) === !!x),
    step(P, S) {
      const all = range(P.h).map(r => ({ row: 1, k: r, c: P.R[r], at: range(P.w).map(c => r * P.w + c) })).concat(range(P.w).map(c => ({ row: 0, k: c, c: P.C[c], at: range(P.h).map(r => r * P.w + c) }))); let best = null;
      for (const l of all) {
        const t = l.at.map(i => S.v[i]); if (t.every(x => x)) continue; const sum = l.c.reduce((a, b) => a + b, 0), n = t.length, have = t.filter(x => x === 1).length;
        const can = line(l.c, t), out = range(n).filter(j => !t[j] && can[j] !== 3); if (!out.length || out.some(j => !can[j])) continue;
        const how = !l.c.length || have === sum ? 0 : sum + l.c.length - 1 === n ? 1 : t.every(x => !x) ? 2 : 3, score = out.length - how * 4; if (!best || score > best.score) best = { l, out, can, how, score, sum, n };
      }
      if (!best) return null; const { l, out, can, how, sum, n } = best, me = (l.row ? 'Row ' : 'Column ') + (l.k + 1), low = me[0].toLowerCase() + me.slice(1), c = l.c, big = Math.max(...c);
      return { r: how === 3 ? 3 : 1, t: ['Finished line', 'Full line', 'Push it both ways', 'Only way it fits'][how], at: out.map(j => l.at[j]), see: l.at, line: l, put: out.map(j => [l.at[j], can[j]]), why: () => !c.length ? `${me} has no number, so nothing in it is filled. Cross it out.` : how === 0 ? `All blocks of ${low} are there already. The rest stays empty, so cross it out.`
        : how === 1 ? (c.length < 2 ? `${me} has ${c[0]}, and that’s the whole line. Fill it all.` : `Look at ${low}: ${c.join(' and ')}, with a gap of one between them, need exactly ${n} cells. So you know the whole line.`)
        : how === 2 ? (c.length < 2 ? `${me} has one block of ${c[0]}. Push it all the way to one end, then to the other. The cells in the middle are filled both times.` : `Push all blocks of ${low} to one end, then to the other. Where a block (like the ${big}) covers the same cell both times, that cell is filled.`)
        : `Look at the numbers of ${low} (${c.join(', ')}) and at what’s already there. ${out.every(j => can[j] === 1) ? 'However the blocks fit, the yellow cells are always filled.' : out.every(j => can[j] === 2) ? 'No block can reach the yellow cells any more, so cross them out.' : 'There’s only one way for the yellow cells: some are filled, some stay empty.'}` };
    },
    make(l, seed) {
      const n = SIZE[l], list = l ? PP.PICTURES[n] : [['Heart', '.r.r.', 'rrrrr', 'rrrrr', '.rrr.', '..r..']], R = PP.rnd(seed); if (seed >= 3e9) return { ...creature(n, R), name: R.pick(['Blip', 'Zog', 'Mimo', 'Tuk', 'Ploo', 'Wizz', 'Nab', 'Kiko', 'Ruff', 'Yop', 'Dodo', 'Zumi']) + ', a little creature' };
      const p = list[seed % list.length], art = p.slice(1); return { ...pic((seed / list.length | 0) % 2 ? art.map(r => [...r].reverse().join('')) : art), name: p[0] };
    }
  };

  // ---------- bridges: S.v = how many bridges on every possible way between two islands ----------
  const crossing = P => { if (!P.cr) { const c = P.ed.map(() => []), I = P.isl; P.ed.forEach(([a, b], e) => P.ed.forEach(([p, q], f) => { if (I[a][1] === I[b][1] && I[p][0] === I[q][0] && I[p][0] > I[a][0] && I[p][0] < I[b][0] && I[a][1] > I[p][1] && I[a][1] < I[q][1]) { c[e].push(f); c[f].push(e); } })); Object.defineProperty(P, 'cr', { value: c, enumerable: false }); } return P.cr; };
  const group = (P, on, from) => { const seen = new Set([from]), q = [from]; for (const a of q) P.ed.forEach(([x, y], e) => { if (on(e) && (x === a || y === a)) { const b = x === a ? y : x; if (!seen.has(b)) { seen.add(b); q.push(b); } } }); return q; };
  function room(P, lo, cap) {   // how many bridges can there be at most, and why not more?
    const need = P.isl.map(i => i[2]), cr = crossing(P); P.ed.forEach(([a, b], e) => { need[a] -= lo[e]; need[b] -= lo[e]; });
    const alone = P.ed.map(() => false), hi = P.ed.map(([a, b], e) => cr[e].some(f => lo[f]) ? lo[e] : Math.min(cap[e], lo[e] + Math.min(need[a], need[b])));
    P.ed.forEach(([a, b], e) => { while (hi[e] > lo[e]) { const d = hi[e] - lo[e]; if (need[a] !== d || need[b] !== d) break; const g = group(P, f => lo[f] || f === e, a); if (g.length === P.isl.length || g.some(i => i !== a && i !== b && need[i])) break; hi[e]--; alone[e] = true; } });
    return { need, hi, alone };
  }
  function bridgeStep(P, lo, cap, max) {
    const { need, hi, alone } = room(P, lo, cap), I = P.isl; if (need.some(x => x < 0)) return { no: 0 };
    for (const r of [1, 2, 3]) for (let a = 0; a < I.length; a++) {
      if (!need[a] || r > max) continue; const es = range(P.ed.length).filter(e => P.ed[e].includes(a) && hi[e] > lo[e]), sum = es.reduce((x, e) => x + hi[e] - lo[e], 0); if (sum < need[a]) return { no: a };
      const lone = es.concat(range(P.ed.length).filter(e => P.ed[e].includes(a))).some(e => alone[e]), n = I[a][2]; if (lone !== (r === 3)) continue; const tail = lone ? ' (Joining two islands that are both finished then would cut them off from the rest, so that’s out.)' : '';
      if (r !== 2 && sum === need[a]) return { r: lone ? 3 : 1, t: lone ? 'Don’t get cut off' : 'All it can get', at: es, isl: [a], put: es.map(e => [e, hi[e]]), why: () => `This ${n} ${need[a] < n ? `still needs ${need[a]}` : `needs ${n} bridge${n > 1 ? 's' : ''}`}, and that’s just what the ways that are left can take. So build all of them.` + tail };
      const must = es.map(e => [e, lo[e] + need[a] - (sum - hi[e] + lo[e])]).filter(([e, x]) => x > lo[e]); if (r === 1 || !must.length) continue;
      return { r: lone ? 3 : 2, t: lone ? 'Don’t get cut off' : 'At least one', at: must.map(m => m[0]), isl: [a], put: must, why: () => `This ${n} still needs ${need[a]}. Without the yellow way${must.length > 1 ? 's' : ''} the others could take only ${sum - (hi[must[0][0]] - lo[must[0][0]])}. So there’s at least one bridge on ${must.length > 1 ? 'each of them' : 'it'}.` + tail };
    }
    if (max < 3) return null;
    for (let e = 0; e < lo.length; e++) if (!lo[e] && hi[e] && group(P, f => f !== e && hi[f] > 0, 0).length < I.length) return { r: 3, t: 'Keep it together', at: [e], isl: P.ed[e], put: [[e, 1]], why: () => 'All islands have to hang together. Without a bridge here they’d fall apart into two groups. So there has to be one.' };
    return group(P, f => hi[f] > 0, 0).length < I.length ? { no: 0 } : null;
  }
  PP.kinds.bridges = {
    fresh: P => ({ v: zero(P.ed.length), n: zero(P.ed.length), x: zero(P.ed.length) }),
    wrong: (P, S) => range(S.v.length).filter(e => S.v[e] > P.sol[e]),
    done: (P, S) => P.sol.every((x, e) => S.v[e] === x),
    step(P, S, max = 9) {
      const two = P.ed.map(() => 2), st = bridgeStep(P, S.v, two, max); if (st) return st.no === undefined ? st : null; if (max < 4) return null; const { hi } = room(P, S.v, two);
      for (let e = 0; e < hi.length; e++) if (hi[e] > S.v[e]) {   // what if there were no (more) bridge here?
        const lo = S.v.slice(), cap = two.slice(); cap[e] = lo[e]; let r, n = 0; while ((r = bridgeStep(P, lo, cap, 3)) && r.no === undefined && n++ < 60) r.put.forEach(([f, x]) => { lo[f] = x; });
        if (r && r.no !== undefined) return { r: 4, t: 'What if?', at: [e], isl: P.ed[e], put: [[e, S.v[e] + 1]], why: () => `Imagine there were no ${S.v[e] ? 'second ' : ''}bridge on the yellow way, and follow what that means for the islands around it. In the end one of them can’t get its number. So there has to be a bridge.` };
      }
      return null;
    },
    make(l, seed) {
      const [w, h, n, max] = [[5, 5, 5, 1], [7, 7, 10, 2], [8, 9, 16, 2], [9, 10, 21, 3], [10, 12, 28, 4], [12, 14, 38, 4]][l];   // ✏️ EDIT: wide, high, how many islands, hardest thinking step
      for (let t = 0; ; t++) {
        const R = PP.rnd(seed + t * 7919), at = {}, used = {}, isl = [[R.int(w), R.int(h), 0]], own = {}; at[isl[0][1] * w + isl[0][0]] = 0; let miss = 0;
        while (isl.length < n && miss++ < 400) {
          const a = R.int(isl.length), [x, y] = isl[a], [dx, dy] = R.pick([[1, 0], [-1, 0], [0, 1], [0, -1]]), d = 2 + R.int(3), way = []; let ok = true, end = -1;
          for (let s = 1; s <= d && ok; s++) { const p = x + dx * s, q = y + dy * s; if (p < 0 || q < 0 || p >= w || q >= h || used[q * w + p]) { ok = false; break; } if (at[q * w + p] !== undefined) { end = at[q * w + p]; break; } way.push(q * w + p); }
          if (!ok || (end >= 0 && own[Math.min(a, end) + '.' + Math.max(a, end)])) continue; if (end < 0) { const i = way.pop(); if (near(w, h)[i].some(j => at[j] !== undefined) || !way.length) continue; end = isl.length; isl.push([i % w, i / w | 0, 0]); at[i] = end; }
          way.forEach(i => { used[i] = 1; }); own[Math.min(a, end) + '.' + Math.max(a, end)] = 1 + (R() < .45);
        }
        if (isl.length < n) continue; const order = range(n).sort((a, b) => isl[a][1] - isl[b][1] || isl[a][0] - isl[b][0]), to = zero(n); order.forEach((o, i) => { to[o] = i; }); const I = order.map(o => isl[o].slice()), P = { k: 'bridges', w, h, isl: I, ed: [], sol: [] };
        for (let a = 0; a < n; a++) for (const [dx, dy] of [[1, 0], [0, 1]]) for (let x = I[a][0] + dx, y = I[a][1] + dy; x < w && y < h; x += dx, y += dy) { const b = I.findIndex(i => i[0] === x && i[1] === y); if (b < 0) continue; const o = order[a], q = order[b], k = own[Math.min(o, q) + '.' + Math.max(o, q)] || 0; P.ed.push([a, b]); P.sol.push(k); I[a][2] += k; I[b][2] += k; break; }
        const r = PP.think(P, max); if (r.ok && (t > [0, 0, 0, 90, 60, 40][l] || l < 3 || r.top >= 3 && r.hard >= [0, 0, 0, 1, 2, 2][l])) return P;
      }
    }
  };

  // ---------- pipes: a tile is a number, 1 = open at the top, 2 = right, 4 = below, 8 = left. S.v = how every tile lies now ----------
  const turn = PP.turn = m => (m << 1 | m >> 3) & 15, DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const turns = m => { const a = [m]; while (a.length < 4) { const x = turn(a[a.length - 1]); if (x === m) break; a.push(x); } return a; };
  const nextTo = PP.nextTo = (P, i, d) => { const x = i % P.w + DIR[d][0], y = (i / P.w | 0) + DIR[d][1]; return x < 0 || y < 0 || x >= P.w || y >= P.h ? -1 : y * P.w + x; };
  function pipeOrder(P, max) {   // find out tile by tile how they have to lie, and why
    const n = P.w * P.h, can = P.sol.map(turns), out = [], sure = zero(n).map(() => 0), N = range(n).map(i => [0, 1, 2, 3].map(d => nextTo(P, i, d)));
    const open = (i, d) => { const b = 1 << d; return can[i].every(m => m & b) ? 1 : can[i].some(m => m & b) ? 0 : -1; };
    const cut = (i, keep, r, t, see) => { const c = can[i].filter(keep); if (c.length === can[i].length) return false; if (!c.length) throw Error('no way'); can[i] = c; if (c.length === 1 && !sure[i]) { sure[i] = 1; out.push({ i, r, t, see }); } return true; };
    for (let i = 0; i < n; i++) if (can[i].length === 1) sure[i] = 1;
    for (let go = true; go;) {
      go = false;
      for (let i = 0; i < n; i++) for (let d = 0; d < 4; d++) { const j = N[i][d], b = 1 << d; if (j < 0) { if (cut(i, m => !(m & b), 1, 'wall', [])) go = true; } else { const o = open(j, d ^ 2); if (o && cut(i, m => o > 0 ? m & b : !(m & b), 1, 'next', [j])) go = true; } }
      if (go || max < 2) continue;
      const set = range(n), root = i => { while (set[i] !== i) i = set[i]; return i; }; for (let i = 0; i < n; i++) for (const d of [1, 2]) if (N[i][d] >= 0 && (open(i, d) > 0)) set[root(i)] = root(N[i][d]);   // which tiles are joined for sure
      for (let i = 0; i < n && !go; i++) if (can[i].length > 1) {
        if (cut(i, m => { const seen = new Set(); for (let d = 0; d < 4; d++) if (m >> d & 1 && open(i, d) <= 0) { const q = root(N[i][d]); if (q === root(i) || seen.has(q)) return false; seen.add(q); } return true; }, 2, 'loop', [])) { go = true; break; }
        if (cut(i, m => { const seen = new Set([i]), q = [i]; for (const a of q) for (let d = 0; d < 4; d++) { const o = a === i ? m >> d & 1 : open(a, d); if (o === 0 && a !== i) return true; if (o > 0) { const j = N[a][d]; if (!seen.has(j)) { seen.add(j); q.push(j); } } } return q.length === n; }, 2, 'end', [])) go = true;
      }
    }
    return { ok: can.every(c => c.length === 1), out, can };
  }
  PP.kinds.pipes = {
    fresh: P => ({ v: P.g.slice(), n: zero(P.g.length), x: zero(P.g.length) }),
    wrong: (P, S) => range(S.v.length).filter(i => S.n[i] && S.v[i] !== P.sol[i]),   // only a locked tile can be a mistake
    done: (P, S) => P.sol.every((x, i) => S.v[i] === x),
    step(P, S, max = 9) {
      if (!P.plan) Object.defineProperty(P, 'plan', { value: pipeOrder(P, max), enumerable: false }); const o = P.plan.out.find(o => S.v[o.i] !== P.sol[o.i]); if (!o) return null;
      return { r: o.r, t: { wall: 'At the edge', next: 'Look next door', loop: 'No circles', end: 'No dead ends' }[o.t], at: [o.i], see: o.see, put: [[o.i, P.sol[o.i]]], why: () => ({ wall: 'A pipe may never point out of the board. So this one can only lie one way.', next: 'Look at the green pipe next to it. The water has to go on from tile to tile without a gap, and nothing may stick out of the board. So the yellow one can only lie one way.', loop: 'Turned any other way, this pipe would close a circle. Water may never run in a circle, so only one way is left.', end: 'Turned any other way, this pipe would close off a little group, and water could never reach it. So only one way is left.' })[o.t] };
    },
    make(l, seed) {
      const [w, h, max] = [[3, 3, 1], [5, 6, 2], [6, 8, 2], [7, 10, 2], [9, 12, 2], [11, 15, 2]][l];   // ✏️ EDIT: wide, high
      for (let t = 0; ; t++) {
        const R = PP.rnd(seed + t * 7919), n = w * h, sol = zero(n), src = (h >> 1) * w + (w >> 1), P = { k: 'pipes', w, h, src, sol, g: [] }, inn = new Set([src]), list = [src];
        while (inn.size < n && list.length) { const k = R() < .6 ? list.length - 1 : R.int(list.length), i = list[k], ds = range(4).filter(d => { const j = nextTo(P, i, d); return j >= 0 && !inn.has(j); }); if (!ds.length || bits(sol[i]) > 2) { list.splice(k, 1); continue; } const d = R.pick(ds), j = nextTo(P, i, d); sol[i] |= 1 << d; sol[j] |= 1 << (d ^ 2); inn.add(j); list.push(j); }
        if (inn.size < n) continue; let r; try { r = pipeOrder(P, max); } catch (_) { continue; } if (!r.ok || (t < 40 && l > 1 && r.out.filter(o => o.r > 1).length < l - 1)) continue;
        P.g = sol.map(m => { const a = turns(m); return a[R.int(a.length)]; }); if (P.g.filter((m, i) => m !== sol[i]).length < n / 3) continue; return P;
      }
    }
  };

  // ---------- pour: tubes with up to 4 layers. S.v = all layers, tube after tube, from the bottom (0 = nothing) ----------
  const CAP = PP.CAP = 4, tubes = v => range(v.length / CAP).map(t => v.slice(t * CAP, t * CAP + CAP).filter(x => x));
  const topRun = t => { let n = 0; while (n < t.length && t[t.length - 1 - n] === t[t.length - 1]) n++; return n; };
  PP.canPour = (v, a, b) => { const T = tubes(v), A = T[a], Z = T[b]; return a === b || !A.length || Z.length === CAP || Z.length && Z[Z.length - 1] !== A[A.length - 1] ? 0 : Math.min(topRun(A), CAP - Z.length); };
  PP.pour = (v, a, b) => { const n = PP.canPour(v, a, b), T = tubes(v), l = []; for (let k = 0; k < n; k++) l.push([a * CAP + T[a].length - 1 - k, 0], [b * CAP + T[b].length + k, T[a][T[a].length - 1]]); return l; };
  const mess = T => T.reduce((s, t) => s + t.filter((x, i) => i && x !== t[i - 1]).length, 0);
  PP.pourPlan = (v, wide = 50) => {   // the way to the end: always go on with the tidiest few
    let now = [{ T: tubes(v), way: [] }]; const seen = new Set(), over = T => T.every(t => !t.length || t.length === CAP && topRun(t) === CAP);
    for (let d = 0; d < 120 && now.length; d++) {
      const next = []; for (const s of now) { if (over(s.T)) return s.way; s.T.forEach((A, a) => { if (!A.length || topRun(A) === CAP) return; let empty = false; s.T.forEach((Z, b) => {
        if (a === b || Z.length === CAP || Z.length && Z[Z.length - 1] !== A[A.length - 1]) return; if (!Z.length) { if (empty || topRun(A) === A.length) return; empty = true; }
        const n = Math.min(topRun(A), CAP - Z.length), T = s.T.slice(); T[a] = A.slice(0, A.length - n); T[b] = Z.concat(A.slice(A.length - n)); const key = T.map(t => t.join()).sort().join('|'); if (seen.has(key)) return; seen.add(key);
        next.push({ T, way: s.way.concat([[a, b]]), m: mess(T) * 3 - T.filter(t => !t.length).length * 2 - T.filter(t => topRun(t) === CAP).length * 2 }); }); }); }
      now = next.sort((x, y) => x.m - y.m).slice(0, wide);
    }
    return wide < 900 ? PP.pourPlan(v, wide * 18) : null;
  };
  PP.kinds.pour = {
    fresh: P => ({ v: P.g.slice(), n: zero(P.g.length), x: zero(P.g.length) }), wrong: () => [],
    done: (P, S) => tubes(S.v).every(t => !t.length || t.length === CAP && topRun(t) === CAP),
    step(P, S) {
      const key = S.v.join(); if (!P.plan || !P.plan[key]) { const way = PP.pourPlan(S.v); if (!way) return null; const plan = {}; let v = S.v.slice(); way.forEach(m => { plan[v.join()] = m; v = v.slice(); PP.pour(v, m[0], m[1]).forEach(([i, x]) => { v[i] = x; }); }); Object.defineProperty(P, 'plan', { value: plan, configurable: true, enumerable: false }); }
      const [a, b] = P.plan[key], T = tubes(S.v), c = T[a][T[a].length - 1]; return { r: 1, t: 'A good pour', at: [a, b], move: [a, b], color: c, put: PP.pour(S.v, a, b), why: () => `Pour tube ${a + 1} into tube ${b + 1}. ` + (!T[b].length ? 'An empty tube is the best place to park a color that’s in the way.' : topRun(T[b]) === T[b].length ? 'It holds only this color, so it gets a step closer to being done.' : 'The same color is on top there, so they can wait together.') };
    },
    make(l, seed) { const n = [2, 4, 6, 8, 10, 12][l]; for (let t = 0; ; t++) { const R = PP.rnd(seed + t * 7919), a = R.mix(range(n * CAP).map(i => 1 + i % n)).concat(zero(CAP * (l ? 2 : 1))), P = { k: 'pour', g: a, colors: n }; if (mess(tubes(a)) >= n * 2 - (l ? 0 : 1) && PP.pourPlan(a)) return P; } }   // ✏️ EDIT: how many colors
  };

  // ---------- slide: S.v = which tile is where (0 = the hole) ----------
  function slideGoal(n) {   // the way people do it: row by row, the last two of a row together, then the last two rows column by column
    const g = [], id = (r, c) => r * n + c; for (let r = 0; r < n - 2; r++) { for (let c = 0; c < n - 2; c++) g.push([id(r, c)]); g.push([id(r, n - 2), id(r, n - 1)]); } for (let c = 0; c < n - 2; c++) g.push([id(n - 2, c), id(n - 1, c)]); g.push([id(n - 2, n - 2), id(n - 2, n - 1), id(n - 1, n - 2)]); return g;
  }
  PP.kinds.slide = {
    fresh: P => ({ v: P.g.slice(), n: zero(P.g.length), x: zero(P.g.length) }), wrong: () => [],
    done: (P, S) => S.v.every((x, i) => x === (i + 1) % S.v.length),
    step(P, S) {
      const n = P.n, v = S.v, lock = new Set(), N = near(n, n);
      for (const goal of slideGoal(n)) {
        if (goal.every(p => v[p] === p + 1)) { goal.forEach(p => lock.add(p)); continue; }
        const from = [v.indexOf(0), ...goal.map(p => v.indexOf(p + 1))], key = s => s.reduce((a, x) => a * n * n + x, 0), prev = new Map([[key(from), null]]), q = [from];
        for (const s of q) {
          if (goal.every((p, k) => s[k + 1] === p)) { let k = key(s), a = s; for (let p = prev.get(k); p; p = prev.get(key(p))) { if (key(p) === key(from)) break; a = p; } const to = a[0], hole = from[0]; return { r: 1, t: goal.length > 1 ? `Next: ${PP.list(goal.map(p => p + 1))}` : `Next: ${goal[0] + 1}`, at: [to], see: goal, put: [[hole, v[to]], [to, 0]], why: () => `Slide the ${v[to]}. ` + (goal.length > 1 ? `We’re bringing ${PP.list(goal.map(p => p + 1))} home together, because one alone would block the other.` : `We’re bringing the ${goal[0] + 1} home. The ones that are done stay where they are.`) }; }
          for (const j of N[s[0]]) if (!lock.has(j)) { const t = s.slice(); t[0] = j; for (let k = 1; k < t.length; k++) if (t[k] === j) t[k] = s[0]; const kk = key(t); if (!prev.has(kk)) { prev.set(kk, s); q.push(t); } }
        }
        return null;
      }
      return null;
    },
    make(l, seed) {
      const n = [3, 3, 4, 5, 6][l], R = PP.rnd(seed), g = range(n * n).map(i => (i + 1) % (n * n)), N = near(n, n); let hole = n * n - 1, was = -1; for (let k = 0; k < (l ? n * n * n * 6 : 4); k++) { const j = R.pick(N[hole].filter(j => j !== was)); g[hole] = g[j]; g[j] = 0; was = hole; hole = j; } return { k: 'slide', n, g };
    }
  };
})(typeof self !== 'undefined' ? self : globalThis);
