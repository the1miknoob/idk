'use strict';
/* The rules of the puzzles: one step at a time, nothing moves by itself. The same file also solves them: that's how every level was checked,
   and how the hint works (it runs next to the page as a worker, so nothing stutters).
   A level is a text: rows with a / in between, then a space and the way from the head to the tail (u r d l).
   # wall  . floor  o apple  - leaf (2 shorter)  F way out  S head  ~ ice  u button  = gate  k key  D door  x cracked floor  B crate  ^ > v < arrows  a b c portals */
const Puzzle = (() => {
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0], ARROWS = '^>v<', WAYS = 'urdl';
  function parse(text) {
    const [map, way = 'll'] = String(text).trim().split(' '), rows = map.split('/'), h = rows.length, w = rows[0].length, t = rows.join(''), L = { w, h, t, text: map + ' ' + way, apples: [], leaves: [], keys: [], doors: [], plates: [], cracks: [], crates: [], S: -1 };
    if (w < 3 || h < 3 || w > 20 || h > 20 || t.length !== w * h || !/^[#.o\-FS~u=kDxB^>v<abc]+$/.test(t) || !/^[urdl]{1,12}$/.test(way)) return null;
    const lists = { o: 'apples', '-': 'leaves', k: 'keys', D: 'doors', u: 'plates', x: 'cracks', B: 'crates' }; for (let i = 0; i < t.length; i++) if (lists[t[i]]) L[lists[t[i]]].push(i); else if (t[i] === 'S') L.S = i;
    if (L.S < 0 || L.apples.length > 24 || L.cracks.length > 28 || L.keys.length > 9) return null; const b = [L.S];
    for (const c of way) { const d = WAYS.indexOf(c), i = b[b.length - 1], x = i % w + DX[d], y = (i / w | 0) + DY[d]; if (x < 0 || y < 0 || x >= w || y >= h || t[y * w + x] !== '.' || b.includes(y * w + x)) return b.length > 1 ? start(L, b) : null; b.push(y * w + x); }
    return start(L, b);
  }
  const start = (L, b) => { L.start = { b, e: 0, m: 0, k: 0, o: 0, x: 0, c: L.crates.slice(), done: false }; return L; };
  const bits = n => { let c = 0; while (n) { n &= n - 1; c++; } return c; };
  const open = (L, s) => L.plates.every(p => s.b.includes(p) || s.c.includes(p));   // (every button is held down: the gates are open)
  const left = (L, s) => L.apples.length - bits(s.e);

  // One cell further, or null if that's not possible
  function one(L, s, d) {
    const W = L.w, h = s.b[0], x = h % W + DX[d], y = (h / W | 0) + DY[d]; if (x < 0 || y < 0 || x >= W || y >= L.h) return null;
    let to = y * W + x, t = L.t[to], c = s.c, o = s.o, jump = false; const z = ARROWS.indexOf(t);
    if (t === '#' || (z >= 0 && (z + 2) % 4 === d)) return null; if (t === 'x' && s.x >> L.cracks.indexOf(to) & 1) return null; if (t === '=' && !open(L, s)) return null; if (t === 'F' && left(L, s)) return null;
    if (t === 'D') { const n = 1 << L.doors.indexOf(to); if (!(o & n)) { if (bits(s.k) <= bits(o)) return null; o |= n; } }
    if (c.includes(to)) {   // push the crate (on ice it slides on)
      let i = to, a = x, b = y; const free = (p, q) => { if (p < 0 || q < 0 || p >= W || q >= L.h) return false; const j = q * W + p, u = L.t[j]; return !c.includes(j) && !s.b.includes(j) && ('.~SuB'.includes(u) || (u === '=' && open(L, s)) || (u === 'o' && s.e >> L.apples.indexOf(j) & 1) || (u === 'k' && s.k >> L.keys.indexOf(j) & 1) || (u === '-' && s.m >> L.leaves.indexOf(j) & 1)); };
      if (!free(a + DX[d], b + DY[d])) return null; do { a += DX[d]; b += DY[d]; i = b * W + a; } while (L.t[i] === '~' && free(a + DX[d], b + DY[d])); c = c.filter(j => j !== to).concat(i).sort((p, q) => p - q);
    }
    if ('abc'.includes(t)) { const j = L.t.indexOf(t) === to ? L.t.lastIndexOf(t) : L.t.indexOf(t); if (j !== to) { if (c.includes(j)) return null; to = j; jump = true; } }
    let e = s.e, m = s.m, k = s.k, len = s.b.length, ate = ''; if (t === 'o') { const n = 1 << L.apples.indexOf(to); if (!(e & n)) { e |= n; len++; ate = 'o'; } } if (t === '-') { const n = 1 << L.leaves.indexOf(to); if (!(m & n)) { m |= n; len = Math.max(2, len - 2); ate = '-'; } } if (t === 'k') { const n = 1 << L.keys.indexOf(to); if (!(k & n)) { k |= n; ate = 'k'; } }
    const b = [to, ...s.b].slice(0, len); if (b.indexOf(to, 1) > 0) return null;
    let q = s.x; if (L.cracks.length) for (const i of s.b) if (L.t[i] === 'x' && !b.includes(i)) q |= 1 << L.cracks.indexOf(i);
    return { b, e, m, k, o, x: q, c, done: t === 'F', d, jump, ate, pushed: c !== s.c };
  }
  // One key press: one cell, but ice and arrows carry you on. trace collects every cell on the way
  function move(L, s, d, trace) { let now = s, any = false; for (let n = 0; n < 90; n++) { const next = one(L, now, d); if (!next) break; any = true; now = next; if (trace) trace.push(now); if (now.done) break; const t = L.t[now.b[0]], a = ARROWS.indexOf(t); if (a >= 0) d = a; else if (t !== '~') break; } return any ? now : null; }
  const name = s => String.fromCharCode(...s.b, 999, s.e, s.m, s.k * 32 + s.o, s.x & 65535, s.x >> 16, ...s.c);
  // The shortest way out. { way: 'rrdl…', seen } or { way: null, seen, full: too big to be sure }
  function solve(L, from = L.start, max = 250000) {
    const list = [from], back = [-1], how = [-1], seen = new Set([name(from)]);
    for (let i = 0; i < list.length; i++) { if (list.length > max) return { way: null, seen: seen.size, full: true }; for (let d = 0; d < 4; d++) { const n = move(L, list[i], d); if (!n) continue; if (n.done) { let way = WAYS[d], p = i; while (back[p] >= 0) { way = WAYS[how[p]] + way; p = back[p]; } return { way, seen: seen.size }; } const k = name(n); if (seen.has(k)) continue; seen.add(k); list.push(n); back.push(i); how.push(d); } }
    return { way: null, seen: seen.size };
  }
  return { parse, one, move, solve, open, left, WAYS, DX, DY };
})();
if (typeof module !== 'undefined') module.exports = Puzzle;
else if (typeof importScripts === 'function') onmessage = e => { const L = Puzzle.parse(e.data.text); let r = { way: null, bad: true }; if (L) { let s = L.start; for (const c of e.data.past || '') s = Puzzle.move(L, s, Puzzle.WAYS.indexOf(c)) || s; r = Puzzle.solve(L, s, e.data.max || 200000); } postMessage({ ...r, id: e.data.id }); };
