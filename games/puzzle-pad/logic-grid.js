'use strict';
// Rules, makers and solvers for mines, lamps and binary. (What every kind has to offer is written at the top of logic.js)
(G => {
  const PP = G.PP, { range, bits } = PP;
  const nb = {};
  const near = PP.near = (w, h, eight) => nb[w + '.' + h + (eight ? '+' : '')] || (nb[w + '.' + h + (eight ? '+' : '')] = range(w * h).map(i => { const x = i % w, y = i / w | 0, a = []; for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) if ((dx || dy) && (eight || !dx || !dy) && x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h) a.push(i + dy * w + dx); return a; }));
  const s = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

  // ---------- mines: S.v 0 = closed, 1 = open, 2 = flag, 3 = a mine somebody stepped on ----------
  const count = PP.minesAt = (P, i) => near(P.w, P.h, 1)[i].reduce((a, j) => a + P.sol[j], 0);
  PP.flood = (P, v, i) => { const N = near(P.w, P.h, 1), got = [], seen = new Set([i]), q = [i]; for (const a of q) { if (v[a] === 1 && a !== i) continue; got.push(a); if (!count(P, a)) for (const b of N[a]) if (!seen.has(b) && !P.sol[b]) { seen.add(b); q.push(b); } } return got; };
  // does the idea "this cell is a mine (or safe)" break a number somewhere? Follows only the simplest rules
  function breaks(P, v, nums, i, val, deep) {
    const N = near(P.w, P.h, 1), t = v.slice(); t[i] = val; let q = N[i].filter(a => nums[a] >= 0);
    for (let n = 0; q.length && n < (deep ? 60 : 1); n++) {
      const more = new Set();
      for (const a of q) {
        let f = 0; const c = []; for (const b of N[a]) if (t[b] > 1) f++; else if (!t[b]) c.push(b);
        const need = nums[a] - f; if (need < 0 || need > c.length) return a;
        if (c.length && (need === 0 || need === c.length)) for (const b of c) { t[b] = need ? 2 : 1; N[b].forEach(d => { if (nums[d] >= 0) more.add(d); }); }
      }
      q = [...more];
    }
    return -1;
  }
  PP.kinds.mines = {
    fresh(P) { const v = P.sol.map(() => 0); PP.flood(P, v, P.start).forEach(i => { v[i] = 1; }); return { v, n: P.sol.map(() => 0), x: P.sol.map(() => 0) }; },
    wrong: (P, S) => range(S.v.length).filter(i => S.v[i] === 2 && !P.sol[i]),
    done: (P, S) => P.sol.every((m, i) => m || S.v[i] === 1),
    step(P, S, max = 9) {
      const N = near(P.w, P.h, 1), v = S.v, nums = v.map((x, i) => x === 1 ? count(P, i) : -1), info = [];
      for (let a = 0; a < v.length; a++) {
        if (nums[a] < 0) continue; const c = N[a].filter(b => !v[b]); if (!c.length) continue;
        const f = N[a].filter(b => v[b] > 1), need = nums[a] - f.length;
        if (!need) return { r: 1, t: nums[a] ? 'All mines found' : 'No mines here', at: c, see: [a], put: c.map(b => [b, 1]), why: () => nums[a] ? `This ${nums[a]} already touches ${s(nums[a], 'flag')}. So every other closed cell around it is safe.` : 'An empty cell touches no mines at all. So everything around it is safe.' };
        if (need === c.length) return { r: 1, t: 'No other place', at: c, see: [a], put: c.map(b => [b, 2]), why: () => f.length ? `This ${nums[a]} still needs ${s(need, 'mine')}, and there ${need === 1 ? 'is just one closed cell' : `are just ${need} closed cells`} left around it. So ${need === 1 ? 'that’s a mine' : need === 2 ? 'both are mines' : 'those are all mines'}.` : `This ${nums[a]} touches just ${s(c.length, 'closed cell')}. So ${need === 1 ? 'that’s its mine' : need === 2 ? 'both are mines' : 'all of them are mines'}.` };
        info.push([a, c, need]);
      }
      if (max < 2) return null;
      for (const easy of [1, 0]) {
        if (!easy && max < 3) return null;
        for (const [a, ca, na] of info) for (const [b, cb, bn] of info) {
          if (a === b || Math.abs(a % P.w - b % P.w) > 2 || Math.abs((a / P.w | 0) - (b / P.w | 0)) > 2) continue;
          const oa = ca.filter(i => !cb.includes(i)), ob = cb.filter(i => !ca.includes(i)); if (ob.length !== bn - na || !(oa.length + ob.length) || oa.length + ob.length === ca.length + cb.length || (easy && oa.length && ob.length)) continue;
          return { r: easy ? 2 : 3, t: 'Compare two numbers', at: oa.concat(ob), see: [a, b], put: oa.map(i => [i, 1]).concat(ob.map(i => [i, 2])), why: () => ob.length ? `Compare the ${nums[a]} and the ${nums[b]}. The cells they share can hold at most ${s(na, 'mine')}. The ${nums[b]} still needs ${bn}, so the ${ob.length > 1 ? 'cells' : 'cell'} only it touches must be ${ob.length > 1 ? 'mines' : 'a mine'}.` + (oa.length ? ` And what only the ${nums[a]} touches is safe.` : '') : `Every closed cell next to the ${nums[b]} is also next to the ${nums[a]}. Its ${s(bn, 'mine')} ${bn > 1 ? 'are' : 'is'} all the ${nums[a]} needs too. So the other cells of the ${nums[a]} are safe.` };
        }
      }
      const closed = range(v.length).filter(i => !v[i]), left = P.m - v.filter(x => x > 1).length;
      if (closed.length && (!left || left === closed.length)) return { r: 3, t: 'Count the mines', at: closed, see: [], put: closed.map(i => [i, left ? 2 : 1]), why: () => left ? `There are ${left} mines left and ${left} closed cells. So all of them are mines.` : `All ${P.m} mines are found. Everything that’s still closed is safe.` };
      if (max < 4) return null;
      const edge = closed.filter(i => N[i].some(a => nums[a] >= 0));
      for (const deep of [0, 1]) for (const i of edge) for (const val of [2, 1]) { const a = breaks(P, v, nums, i, val, deep); if (a >= 0) return { r: 4, t: 'What if?', at: [i], see: [a], put: [[i, 3 - val]], why: () => `Imagine the yellow cell is ${val > 1 ? 'a mine' : 'safe'} and follow what that means for the numbers around it. In the end the marked ${nums[a]} can’t work out. So the yellow cell is ${val > 1 ? 'safe' : 'a mine'}.` }; }
      return null;
    },
    make(l, seed) {
      const [w, h, m, max] = [[5, 5, 3, 1], [8, 9, 10, 2], [9, 12, 18, 2], [10, 14, 27, 3], [12, 16, 40, 4], [13, 19, 54, 4]][l];   // ✏️ EDIT: wide, high, how many mines (from tiny to master)
      for (let t = 0; ; t++) {
        const R = PP.rnd(seed + t * 7919), N = near(w, h, 1), start = (h >> 1) * w + (w >> 1), free = i => i !== start && !N[start].includes(i), sol = Array(w * h).fill(0);
        R.mix(range(w * h).filter(free)).slice(0, m).forEach(i => { sol[i] = 1; });
        const P = { k: 'mines', w, h, m, sol, start };
        for (let fix = 0; fix < 90; fix++) {   // stuck without a guess? Move one of the mines there to somewhere else and try again
          const r = PP.think(P, max); if (r.ok) { if (t > (l > 4 ? 9 : 25) || (l === 3 ? r.hard > 0 : l > 3 ? r.top > 3 && r.hard >= l * 2 - 5 : l < 2 || r.by['Compare two numbers'] > 1)) return P; break; }
          const v = r.S.v, closed = range(w * h).filter(i => !v[i]), edge = closed.filter(i => N[i].some(j => v[j] === 1)), from = R.pick(edge.filter(i => sol[i])), to = R.pick(closed.filter(i => !sol[i] && free(i))); if (from === undefined || to === undefined) break; sol[from] = 0; sol[to] = 1;
        }
      }
    }
  };

  // ---------- lamps: P.g -1 = floor, 0 to 4 = wall with a number, 5 = plain wall. S.v 1 = lamp, 2 = no lamp here ----------
  const rays = PP.rays = P => { if (!P.rays) Object.defineProperty(P, 'rays', { enumerable: false, value: range(P.w * P.h).map(i => { const a = [], x = i % P.w, y = i / P.w | 0; if (P.g[i] >= 0) return a; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let p = x + dx, q = y + dy; p >= 0 && q >= 0 && p < P.w && q < P.h && P.g[q * P.w + p] < 0; p += dx, q += dy) a.push(q * P.w + p); return a; }) }); return P.rays; };
  const light = PP.light = (P, v) => { const L = v.map(() => 0), R = rays(P); v.forEach((x, i) => { if (x === 1) { L[i]++; R[i].forEach(j => { L[j]++; }); } }); return L; };
  // the easy rules. With "test" it only says where something can't work any more (or -1)
  function simple(P, v, test) {
    const N = near(P.w, P.h), R = rays(P), L = light(P, v), can = i => P.g[i] < 0 && !v[i] && !L[i];
    for (let a = 0; a < v.length; a++) {
      const n = P.g[a]; if (n < 0 || n > 4) continue; const f = N[a].filter(can), k = N[a].filter(i => v[i] === 1).length;
      if (n < k || n - k > f.length) return test ? { no: a } : null; if (!f.length) continue;
      if (n === k) return { r: 1, t: n ? 'Number done' : 'Zero lamps', at: f, see: [a], put: f.map(i => [i, 2]), why: () => n ? `This ${n} already has ${s(n, 'lamp')} next to it. So no more lamps around it: mark those cells with a dot.` : 'No lamp may touch a 0. Mark the cells around it with a dot.' };
      if (n - k === f.length) return { r: 1, t: 'No other place', at: f, see: [a], put: f.map(i => [i, 1]), why: () => `This ${n} needs ${k ? s(n - k, 'more lamp') : s(n, 'lamp')}, and there ${f.length === 1 ? 'is just one free cell' : `are just ${f.length} free cells`} next to it. So ${f.length === 1 ? 'the lamp goes there' : 'each of them gets a lamp'}.` };
    }
    for (let i = 0; i < v.length; i++) {
      if (P.g[i] >= 0 || L[i]) continue; const c = (can(i) ? [i] : []).concat(R[i].filter(can)); if (!c.length) return test ? { no: i } : null;
      if (c.length === 1) return { r: 2, t: 'Only light', at: c, see: c[0] === i ? [] : [i], put: [[c[0], 1]], why: () => c[0] === i ? 'No other place can shine on this cell. So it needs a lamp of its own.' : 'The green cell is still dark, and only the yellow one can shine on it. So there’s a lamp.' };
    }
    return null;
  }
  PP.kinds.lamps = {
    fresh: P => ({ v: P.g.map(() => 0), n: P.g.map(() => 0), x: P.g.map(() => 0) }),
    wrong: (P, S) => range(S.v.length).filter(i => S.v[i] === 1 && !P.sol[i] || S.v[i] === 2 && P.sol[i]),
    done: (P, S) => P.sol.every((x, i) => (S.v[i] === 1) === !!x),
    step(P, S, max = 9) {
      const v = S.v, e = simple(P, v); if (e) return e.r <= max ? e : null; if (max < 3) return null;
      const L = light(P, v), open = range(v.length).filter(i => P.g[i] < 0 && !v[i] && !L[i]);
      for (const deep of max > 3 ? [0, 1] : [0]) for (const val of deep && max > 4 ? [1, 2] : [1]) for (const i of open) {
        const t = v.slice(); t[i] = val; let r, n = 0;
        while ((r = simple(P, t, true)) && r.no === undefined && deep && n++ < 40) r.put.forEach(([j, x]) => { t[j] = x; });
        if (!r || r.no === undefined) continue; const a = r.no, num = P.g[a] >= 0;
        return { r: 3 + deep + (val > 1 ? 1 : 0), t: 'What if?', at: [i], see: [a], put: [[i, 3 - val]], why: () => `Imagine ${val > 1 ? 'no lamp' : 'a lamp'} in the yellow cell${n ? ' and follow what that means' : ''}. Then ${num ? `the marked ${P.g[a]} can’t get the right number of lamps` : 'nothing could shine on the green cell any more'}. So ${val > 1 ? 'there has to be a lamp' : 'there’s no lamp: mark it with a dot'}.` };
      }
      return null;
    },
    make(l, seed) {
      const [w, wall, keep] = [[4, .2, 1], [7, .22, .8], [8, .22, .6], [9, .21, .45], [10, .2, .3], [12, .2, .2]][l], max = [2, 2, 2, 3, 4, 5][l];   // ✏️ EDIT: size, how many walls, how many of them keep their number
      for (let t = 0; ; t++) {
        const R = PP.rnd(seed + t * 7919), g = Array(w * w).fill(-1), sol = Array(w * w).fill(0), P = { k: 'lamps', w, h: w, g, sol };
        for (let i = 0; i < w * w / 2; i++) if (R() < wall) g[i] = g[w * w - 1 - i] = 5;
        const L = Array(w * w).fill(0), rs = rays(P); if (range(w * w).some(i => g[i] < 0 && !rs[i].length)) continue;
        for (const i of R.mix(range(w * w))) if (g[i] < 0 && !L[i]) { sol[i] = 1; L[i] = 1; rs[i].forEach(j => { L[j] = 1; }); }
        const walls = R.mix(range(w * w).filter(i => g[i] > 0)); walls.forEach(i => { g[i] = near(w, w)[i].reduce((a, j) => a + sol[j], 0); });
        if (!PP.think(P, max).ok) continue; let n = walls.length;
        for (const i of walls) { if (n <= walls.length * keep) break; const old = g[i]; g[i] = 5; if (PP.think(P, max).ok) n--; else g[i] = old; }
        if (t > 80 || l < 3 || PP.think(P, max).hard >= [0, 0, 0, 1, 3, 5][l]) return P;
      }
    }
  };

  // ---------- binary: S.v 1 = sun, 2 = moon ----------
  const lines = {}, linesOf = PP.linesOf = n => lines[n] || (lines[n] = range(n).map(r => range(n).map(c => r * n + c)).concat(range(n).map(c => range(n).map(r => r * n + c))));
  const NAME = ['', 'sun', 'moon'], where = (a, n) => (a < n ? 'row ' : 'column ') + (a % n + 1);
  function fills(line, v, n, avoid) {   // every way to finish a line: which cells can be suns (bit 1) and moons (bit 2)?
    const t = line.map(i => v[i]), can = t.map(() => 0), left = [0, n / 2 - t.filter(x => x === 1).length, n / 2 - t.filter(x => x === 2).length];
    const go = j => {
      if (j === n) { if (avoid && avoid.some(o => o.every((x, k) => x === t[k]))) return false; t.forEach((x, k) => { can[k] |= x; }); return true; }
      const fix = v[line[j]]; let ok = false;
      for (const x of fix ? [fix] : [1, 2]) { if (!fix && !left[x]) continue; if (j > 1 && t[j - 1] === x && t[j - 2] === x) continue; t[j] = x; if (!fix) left[x]--; if (go(j + 1)) ok = true; if (!fix) { left[x]++; t[j] = 0; } }
      return ok;
    };
    go(0); return can;
  }
  PP.kinds.binary = {
    fresh: P => ({ v: P.g.slice(), n: P.g.map(() => 0), x: P.g.map(() => 0) }),
    wrong: (P, S) => range(S.v.length).filter(i => S.v[i] && S.v[i] !== P.sol[i]),
    done: (P, S) => P.sol.every((x, i) => S.v[i] === x),
    step(P, S, max = 9) {
      const n = P.n, L = linesOf(n), v = S.v;
      for (const l of L) for (let j = 0; j < n - 1; j++) {
        const a = v[l[j]]; if (a && a === v[l[j + 1]]) { const c = [l[j - 1], l[j + 2]].filter(i => i !== undefined && !v[i]); if (c.length) return { r: 1, t: 'Two side by side', at: c, see: [l[j], l[j + 1]], put: c.map(i => [i, 3 - a]), why: () => `Two ${NAME[a]}s side by side. Three in a row isn’t allowed, so next to them comes a ${NAME[3 - a]}.` }; }
        if (a && j < n - 2 && a === v[l[j + 2]] && !v[l[j + 1]]) return { r: 1, t: 'A gap', at: [l[j + 1]], see: [l[j], l[j + 2]], put: [[l[j + 1], 3 - a]], why: () => `A ${NAME[a]} on both sides. A ${NAME[a]} between them would make three in a row, so it’s a ${NAME[3 - a]}.` };
      }
      for (let k = 0; k < L.length; k++) for (const x of [1, 2]) { const f = L[k].filter(i => !v[i]); if (f.length && L[k].filter(i => v[i] === x).length === n / 2) return { r: 1, t: `All ${NAME[x]}s are there`, at: f, see: L[k].filter(i => v[i] === x), put: f.map(i => [i, 3 - x]), why: () => `Every row and column has ${n / 2} suns and ${n / 2} moons. ${where(k, n).replace(/^./, c => c.toUpperCase())} already has its ${n / 2} ${NAME[x]}s, so the rest are ${NAME[3 - x]}s.` }; }
      if (max < 3) return null;
      for (const r of [3, 4, 5]) {
        if (r > max) return null;
        for (let k = 0; k < L.length; k++) {
          const f = L[k].filter(i => !v[i]); if (f.length < 2) continue; const need = [0, 1, 2].map(x => n / 2 - L[k].filter(i => v[i] === x).length), few = need[1] < need[2] ? 1 : 2; if (r < 5 && need[few] > 2) continue;
          const others = (k < n ? range(n) : range(n).map(j => n + j)).filter(j => j !== k && L[j].every(i => v[i])), can = fills(L[k], v, n, r === 4 ? others.map(j => L[j].map(i => v[i])) : null), j = can.findIndex((c, q) => !v[L[k][q]] && c < 3); if (j < 0) continue;
          const x = can[j], Where = where(k, n);
          if (r === 4) { const twin = others.find(o => L[o].every((i, q) => !v[L[k][q]] || v[L[k][q]] === v[i])); return { r, t: 'No twins', at: [L[k][j]], see: twin === undefined ? L[k] : L[twin], put: [[L[k][j], x]], why: () => `No two ${k < n ? 'rows' : 'columns'} may be the same. With a ${NAME[3 - x]} here, ${Where} would become a copy of the green one. So it’s a ${NAME[x]}.` }; }
          return { r, t: 'Count and try', at: [L[k][j]], see: L[k].filter(i => i !== L[k][j]), put: [[L[k][j], x]], why: () => `${Where.replace(/^./, c => c.toUpperCase())} still needs ${s(need[1], 'sun')} and ${s(need[2], 'moon')}. Try a ${NAME[3 - x]} in the yellow cell: the rest can’t be filled any more without three in a row. So it’s a ${NAME[x]}.` };
        }
      }
      return null;
    },
    make(l, seed) {
      const [n, max, keep] = [[4, 1, .5], [6, 1, .42], [8, 1, .38], [8, 3, .3], [10, 4, .28], [12, 5, .26]][l];   // ✏️ EDIT: size, hardest thinking step, how much is there at the start
      for (let t = 0; ; t++) {
        const R = PP.rnd(seed + t * 7919), v = Array(n * n).fill(0), L = linesOf(n); let tries = 0;
        const go = i => {
          if (i === n * n) return true; if (++tries > 4000) return false; const r = i / n | 0, c = i % n;
          for (const x of R() < .5 ? [1, 2] : [2, 1]) {
            if (c > 1 && v[i - 1] === x && v[i - 2] === x || r > 1 && v[i - n] === x && v[i - 2 * n] === x) continue; let a = 0, b = 0; for (let k = 0; k < c; k++) if (v[r * n + k] === x) a++; for (let k = 0; k < r; k++) if (v[k * n + c] === x) b++;
            if (a >= n / 2 || b >= n / 2) continue; v[i] = x; if (go(i + 1)) return true; v[i] = 0;
          }
          return false;
        };
        if (!go(0) || new Set(L.slice(0, n).map(a => a.map(i => v[i]).join(''))).size < n || new Set(L.slice(n).map(a => a.map(i => v[i]).join(''))).size < n) continue;
        const P = { k: 'binary', n, g: v.slice(), sol: v }; let left = n * n;
        for (const i of R.mix(range(n * n))) { if (left <= n * n * keep) break; const a = P.g[i]; P.g[i] = 0; if (PP.think(P, max).ok) left--; else P.g[i] = a; }
        if (t > 60 || l < 3 || PP.think(P, max).hard >= [0, 0, 0, 1, 3, 4][l]) return P;
      }
    }
  };
})(typeof self !== 'undefined' ? self : globalThis);
