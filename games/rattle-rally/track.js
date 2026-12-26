'use strict';
// Rattle Rally, part 3: tracks. A track is a list of heights (one per meter, null is a hole) and a list of things that stand on it.
// { n: name, w: world, h: heights, o: [[kind, x, …numbers]], f: where the finish is }
(R => {
  const { World, OBJ, PLANK, NONE, Q } = R;
  // ✏️ EDIT: the worlds. g: gravity (Earth here is 16, it feels snappier than the real 9.8), grip: how well tires hold
  R.WORLDS = [
    { id: 'hills', n: 'Green hills', ic: '🌳', g: 16, grip: 1 }, { id: 'canyon', n: 'Dusty canyon', ic: '🌵', g: 16, grip: .9 }, { id: 'frost', n: 'Frosty peaks', ic: '❄', g: 16, grip: .72 },
    { id: 'works', n: 'Block works', ic: '🏭', g: 16, grip: 1 }, { id: 'bay', n: 'Splash bay', ic: '🌊', g: 16, grip: .95 }, { id: 'moon', n: 'Moon base', ic: '🌌', g: 6.4, grip: 1 },
  ];
  // Everything you can put on a track. p: its numbers as [name, smallest, biggest, step, start value]; y: it hangs in the air; w: which number is its length
  R.KINDS = {
    L: { n: 'Loop', ic: '➰', p: [['Size', 3.5, 8, .5, 4.5]] }, B: { n: 'Rope bridge', ic: '🌉', p: [['Length', 4, 40, 1, 12]], w: 0 }, D: { n: 'Ramp', ic: '📐', p: [['Length', -8, 8, 1, 4], ['Height', .5, 4, .5, 1.5]] },
    P: { n: 'Block', ic: '🧱', y: 1, p: [['Length', 1, 20, 1, 4], ['Height', .5, 8, .5, 1]] }, C: { n: 'Crates', ic: '📦', p: [['Wide', 1, 4, 1, 2], ['High', 1, 5, 1, 3]] }, K: { n: 'Crumbling blocks', ic: '💥', p: [['Length', 2, 20, 1, 6]], w: 0 },
    M: { n: 'Moving platform', ic: '↔', y: 1, p: [['Length', 2, 10, 1, 4], ['Move →', -16, 16, 1, 6], ['Move ↑', -10, 10, 1, 0], ['Seconds', 2, 10, .5, 4]] }, S: { n: 'Seesaw', ic: '⚖', p: [['Length', 5, 14, 1, 8]] }, A: { n: 'Swinging ball', ic: '⚫', p: [['Rope', 3, 8, .5, 5], ['Seconds', 1.5, 6, .5, 3]] },
    R: { n: 'Spinning bar', ic: '🔄', y: 1, p: [['Length', 2, 12, .5, 5], ['Seconds', -10, 10, .5, 5]] }, W: { n: 'Water', ic: '💧', y: 1, p: [['Length', 4, 60, 1, 14]], w: 0 }, V: { n: 'Fan', ic: '🌀', p: [['Length', 2, 14, 1, 4], ['Strength', 10, 60, 2, 30], ['Height', 4, 20, 1, 10]], w: 0 },
    T: { n: 'Boom box', ic: '💣', p: [] }, I: { n: 'Ice', ic: '❄', p: [['Length', 2, 60, 1, 10]], w: 0, s: 1 }, U: { n: 'Mud', ic: '🟤', p: [['Length', 2, 30, 1, 8]], w: 0, s: 2 }, E: { n: 'Belt', ic: '⏩', p: [['Length', 2, 40, 1, 10], ['Direction', -1, 1, 2, 1]], w: 0, s: 3 },
    Z: { n: 'Booster', ic: '⚡', p: [['Length', 2, 12, 1, 4]], w: 0, s: 5 }, J: { n: 'Trampoline', ic: '⬆', p: [['Length', 2, 12, 1, 4]], w: 0, s: 6 },
    o: { n: 'Bolt', ic: '🔩', y: 1, p: [] }, r: { n: 'Rocket can', ic: '🚀', y: 1, p: [] }, f: { n: 'Fuel can', ic: '⛽', y: 1, p: [] }, F: { n: 'Flag', ic: '🚩', p: [] }, H: { n: 'Hint', p: [['', 0, 40, 1, 0]] },
  };
  // How high the ground is at x, straight across holes
  const base = R.base = (h, x) => {
    const n = h.length - 1; x = Math.max(0, Math.min(n, x)); let a = Math.floor(x), b = Math.min(n, a + 1); while (a > 0 && h[a] == null) a--; while (b < n && h[b] == null) b++;
    const p = h[a] ?? 0, q = h[b] ?? p; return b === a ? p : p + (q - p) * (x - a) / (b - a);
  };
  // Heights become smooth ground (sharp edges stay sharp), things become bodies. For the endless road this runs again whenever a new piece of road was made.
  R.grow = (w, tr) => {
    const h = tr.h, N = h.length, { gy, gs, pk } = w;
    const lean = i => { const L = i > 0 && h[i - 1] != null ? h[i] - h[i - 1] : null, D = i < N - 1 && h[i + 1] != null ? h[i + 1] - h[i] : null; if (L === null) return D === null ? [0, 0] : [D, D]; if (D === null) return [L, L]; return D - L > 1.1 || L - D > 1.1 ? [L, D] : [(L + D) / 2, (L + D) / 2]; };
    const from = Math.max(0, (w.hi || 0) - 3); let R0 = h[from] == null ? null : lean(from);
    for (let i = from; i < N; i++) {
      const a = h[i], b = i < N - 1 ? h[i + 1] : null, L1 = b == null ? null : lean(i + 1);
      for (let k = 0; k < 4; k++) { const t = k / 4, u = t * t, v = u * t; gy[i * 4 + k] = a == null || k && b == null ? NONE : k ? -((2 * v - 3 * u + 1) * a + (v - 2 * u + t) * R0[1] + (3 * u - 2 * v) * b + (v - u) * L1[0]) : -a; gs[i * 4 + k] = 0; }
      R0 = L1;
    }
    const n = N * 4; for (let i = Math.max(1, from * 4); i < n; i++) pk[i] = gy[i] >= NONE ? 0 : gy[i - 1] >= NONE || i === n - 1 || gy[i + 1] >= NONE ? 2 : gy[i - 1] + gy[i + 1] - 2 * gy[i] > .003 ? 1 : 0;
    w.hi = N;
    const box = (l, u, r, d) => [l, u, r, u, r, d, l, d], solid = (x, y, a, b, o) => w.body({ fix: true, x, y, ps: [box(-a / 2, 0, a / 2, b)], gx: x, w0: a, h0: b, ...o });   // (x: middle, y: top)
    for (const o of tr.o) { const s = R.KINDS[o[0]] && R.KINDS[o[0]].s; if (s && o[1] + o[2] > from) for (let i = Math.max(0, o[1] * 4); i < (o[1] + o[2]) * 4 && i < n; i++) gs[Math.round(i)] = o[0] === 'E' && o[3] < 0 ? 4 : s; }
    for (; (w.oi = w.oi || 0) < tr.o.length; w.oi++) {
      const [k, x, a, b, c, d, e] = tr.o[w.oi], y = -base(h, x);
      if (k === 'L') w.loops.push({ x, y: y - a, r: a });
      else if (k === 'B') {   // planks on a rope, a bit longer than the hole, so it hangs
        const y1 = -base(h, x + a), len = Math.sqrt(a * a + (y1 - y) * (y1 - y)), m = Math.max(3, Math.round(len)), L = len * 1.012 / m, sag = len * .067, at = t => [x + a * t, y + (y1 - y) * t + sag * 4 * t * (1 - t)]; let last = null;
        for (let i = 0; i < m; i++) {
          const p = at(i / m), q = at((i + 1) / m), dx = q[0] - p[0], dy = q[1] - p[1], l = Math.sqrt(dx * dx + dy * dy), P = w.body({ x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2, m: L * 1.3, i: L * L * L * .13, seg: L / 2, nl: true, nr: true, cat: PLANK, ld: .15, ad: .6, gx: x + a / 2, kind: 'plank' });
          P.c = P.oc = dx / l; P.s = P.os = dy / l; w.joint(last ? { a: last.n, b: P.n, ax: L / 2, bx: -L / 2 } : { a: P.n, ax: -L / 2, bx: x, by: y }); last = P;
        }
        w.joint({ a: last.n, ax: L / 2, bx: x + a, by: y1 });
      }
      else if (k === 'D') { const l = Math.abs(a); w.body({ fix: true, x, y: y + .02, ps: [a > 0 ? [0, 0, l, -b, l, .1] : [0, -b, l, 0, 0, .1]], gx: x, w0: a, h0: b, kind: 'ramp' }); }
      else if (k === 'P') solid(x + b / 2, -a - c, b, c, { kind: 'block' });
      else if (k === 'C') for (let r = 0; r < b; r++) for (let i = 0; i < a; i++) w.body({ x: x + i * .94, y: y - .46 - r * .915, m: .5, i: .07, ps: [box(-.45, -.45, .45, .45)], mu: .6, e: .1, gx: x, fl: 1.8, kind: 'crate', w0: .9, h0: .9 });
      else if (k === 'T') w.body({ x, y: y - .46, m: .8, i: .11, ps: [box(-.45, -.45, .45, .45)], mu: .8, gx: x, fl: 1.8, kind: 'tnt', w0: .9, h0: .9 });
      else if (k === 'K') { const y1 = -base(h, x + a); for (let i = 0; i < a; i++) solid(x + i + .5, y + (y1 - y) * (i + .5) / a, 1, .7, { kind: 'crumb', a: R.atan2(y1 - y, a), cr: -1, m: 1.4, i: .17, gx: x + a / 2 }); }
      else if (k === 'M') solid(x, -a, b, .5, { kind: 'mover', mv: { k: 'm', x: x + b / 2, y: -a, dx: c, dy: -d, t: e, p: 0 }, gx: x + b / 2 + c / 2 });
      else if (k === 'S') { const u = a * .13, p = w.body({ x, y: y - u, a: -.25, m: a * .5, i: a * a * a * .045, ps: [box(-a / 2, 0, a / 2, .16)], mu: 1, ad: 1.6, gx: x, kind: 'saw', w0: a, h0: .16 }); w.joint({ a: p.n, ax: .35, ay: .08, bx: x, by: y - u + .08 }); }   // (hung up a bit off its middle, so the near end waits on the ground)
      else if (k === 'A') w.body({ fix: true, x, y, r: .75, mu: .5, e: .2, gx: x, kind: 'ball', mv: { k: 'p', x, y: y - a - .85, l: a, t: b, p: 0 } });
      else if (k === 'R') w.body({ fix: true, x, y: -a, ps: [box(-b / 2, -.16, b / 2, .16)], gx: x, kind: 'bar', w0: b, h0: .32, mv: { k: 's', x, y: -a, t: c || 5, p: .25 } });
      else if (k === 'W') w.waters.push({ x0: x, x1: x + b, y: -a });
      else if (k === 'V') { const g = -Math.min(base(h, x), base(h, x + a)); w.fans.push({ x0: x, x1: x + a, y0: g - c, y1: g + 9, f: b }); }
    }
    if (!w.walls) { w.walls = 1; solid(.2, -(h[0] ?? 0) - 7, 1.6, 9, { kind: 'wall' }); if (!tr.endless) solid(N - 2, -(h[N - 1] ?? 0) - 7, 1.6, 9, { kind: 'wall' }); }
    const lows = w.lows = w.lows || []; for (let i = Math.max(0, from - 14); i < N; i++) { let low = -1e9; for (let k = Math.max(0, i - 14); k < Math.min(N, i + 15); k++) if (h[k] != null && -h[k] > low) low = -h[k];
      if (low < -1e8) { let a = i, b = i; while (a > 0 && h[a] == null) a--; while (b < N - 1 && h[b] == null) b++; low = Math.max(h[a] == null ? low : -h[a], h[b] == null ? low : -h[b]); }   // (over a very wide hole: the road before and after it)
      lows[i] = (low < -1e8 ? 0 : low) + 7; }   // (below this you fell off)
  };
  R.makeWorld = tr => { const t = R.WORLDS[tr.w] || R.WORLDS[0], w = new World(t.g, t.grip); R.grow(w, tr); return w; };

  // ---- Tracks in short: "f10 u8,2 k6,2 g5 f8 |" means 10 m flat, 2 m up in 8 m, a jump ramp of 6 m and 2 m high, a hole of 5 m, 8 m flat, finish ----
  // f flat · u/d up, down (soft) · l straight slope · h hill · v dip · w waves (length, height, how many) · k jump ramp · s step · g hole (length, then this much higher) · b rope bridge · c crumbling blocks · m moving platform (hole, length, move →, move ↑, seconds)
  // L loop · x crates (wide, high) · X boom box · B swinging ball (seconds, rope) · R spinning bar (length, seconds, height) · S seesaw · P block (length, height) · O block somewhere (how far from here, height of its top, length, how thick) · D ramp (length, height) · W pool (length, depth) · V fan (length, strength, height)
  // [i ice [u mud [e belt → [q belt ← [z booster [t trampoline … ] ends it · * bolts (how many, how high they arc) · + rocket can · F fuel · ! flag · ?1 hint · | finish
  const cosUp = t => t * t * (3 - 2 * t);
  R.lay = (T, text) => {
    const { h, o } = T, put = y => h.push(Math.round(y * 100) / 100), X = () => h.length - 1, rel = T.rel = T.rel || []; if (T.y == null) { T.y = 0; put(0); }
    const drop = () => { if (T.lip) { T.y = T.low; T.lip = 0; } };   // (a jump ramp ends in the air: whatever comes next starts at the old height)
    const hole = (n, up) => { const y = T.lip ? T.low : T.y; T.lip = 0; for (let i = 1; i < n; i++) h.push(null); T.y = y + (up || 0); put(T.y); };
    for (const tok of text.trim().split(/\s+/)) {
      const c = tok[0], a = tok.slice(1).split(',').map(Number), [n, b, e] = a, y0 = () => { drop(); return T.y; };
      if (c === 'f') { y0(); for (let i = 0; i < n; i++) put(T.y); }
      else if (c === 'u' || c === 'd') { const y = y0(), H = c === 'u' ? b : -b; for (let i = 1; i <= n; i++) put(y + H * cosUp(i / n)); T.y = y + H; }
      else if (c === 'l') { const y = y0(); for (let i = 1; i <= n; i++) put(y + b * i / n); T.y = y + b; }
      else if (c === 'h' || c === 'v') { const y = y0(), H = c === 'h' ? b : -b; for (let i = 1; i <= n; i++) { const t = i / n; put(y + H * cosUp(t < .5 ? t * 2 : 2 - t * 2)); } }
      else if (c === 'w') { const y = y0(); for (let i = 1; i <= n; i++) { const t = (i / n * e) % 1; put(y + (i === n ? 0 : b * cosUp(t < .5 ? t * 2 : 2 - t * 2))); } }
      else if (c === 'k') { const y = y0(); for (let i = 1; i <= n; i++) { const t = i / n; put(y + b * (t * t * .75 + t * .25)); } T.low = y; T.y = y + b; T.lip = 1; }
      else if (c === 's') { T.y = y0() + n; }
      else if (c === 'g') hole(n, b);
      else if (c === 'b' || c === 'c') { y0(); const x = X(); hole(n, b); o.push([c === 'b' ? 'B' : 'K', x, n]); }
      else if (c === 'm') { const y = y0(), x = X(); hole(n, a[5]); o.push(['M', x + (n - b) / 2 - e / 2, y + (a[6] || 0), b, e, a[3], a[4]]); }
      else if (c === 'L') { y0(); const r = n; for (let i = 0; i < Math.ceil(r) + 1; i++) put(T.y); o.push(['L', X(), r]); for (let i = 0; i < Math.ceil(r) + 1; i++) put(T.y); }
      else if (c === 'x') { y0(); put(T.y); o.push(['C', X(), n, b]); for (let i = 0; i < n + 1; i++) put(T.y); }
      else if (c === 'X') { y0(); put(T.y); o.push(['T', X()]); put(T.y); }
      else if (c === 'B') { y0(); o.push(['A', X(), b || 5, n]); }
      else if (c === 'R') { y0(); o.push(['R', X(), T.y + (e || 3), n, b]); }
      else if (c === 'S') { y0(); for (let i = 0; i < Math.ceil(n / 2) + 1; i++) put(T.y); o.push(['S', X(), n]); for (let i = 0; i < Math.ceil(n / 2) + 1; i++) put(T.y); }
      else if (c === 'P') { y0(); o.push(['P', X(), T.y, n, b]); for (let i = 0; i < n; i++) put(T.y); }
      else if (c === 'O') { y0(); o.push(['P', X() + n, Math.round((T.y + b - a[3]) * 100) / 100, e, a[3]]); }
      else if (c === 'D') { y0(); o.push(['D', X(), n, b]); for (let i = 0; i < Math.abs(n); i++) put(T.y); }
      else if (c === 'W') { const y = y0(), x = X(); for (let i = 1; i <= n; i++) put(y - b * Math.min(1, cosUp(Math.min(1, i / 5)), cosUp(Math.min(1, (n - i) / 5)))); o.push(['W', x, y - .5, n]); }
      else if (c === 'V') { o.push(['V', X(), n, b, e || 10]); }
      else if (c === '[') { y0(); T.on = [tok[1], X()]; }
      else if (c === ']') { const [t, x] = T.on, l = X() - x; o.push(t === 'i' ? ['I', x, l] : t === 'u' ? ['U', x, l] : t === 'e' ? ['E', x, l, 1] : t === 'q' ? ['E', x, l, -1] : t === 'z' ? ['Z', x, l] : ['J', x, l]); }
      else if (c === '*') for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0; rel.push(['o', X() + i * 1.7, .95 + (b || 0) * 4 * t * (1 - t) + (e || 0)]); }
      else if (c === '+' || c === 'F') rel.push([c === '+' ? 'r' : 'f', X(), 1.1 + (n || 0)]);
      else if (c === '!') { y0(); o.push(['F', X()]); }
      else if (c === '?') o.push(['H', X(), n]);
      else if (c === '|') { y0(); T.f = X(); for (let i = 0; i < 18; i++) put(T.y); }
    }
    return T;
  };
  // Things in the air get their real height once the ground under them is known
  R.settle = T => { const keep = []; for (const [k, x, y] of T.rel || []) { if (x > T.h.length - 2) keep.push([k, x, y]); else T.o.push([k, Math.round(x * 10) / 10, Math.round((base(T.h, x) + y) * 100) / 100]); } T.rel = keep; return T; };
  R.compile = (text, w = 0, n = '') => { const T = R.settle(R.lay({ n, w, h: [], o: [] }, text)); delete T.rel; delete T.y; delete T.on; delete T.low; delete T.lip; return T; };
  // ---- Tracks from links and saves: only known things and safe numbers get through ----
  const K = R.KINDS, snap = (v, a, b, s) => { v = +v; return Number.isFinite(v) ? Math.round(Math.max(a, Math.min(b, a + Math.round((v - a) / s) * s)) * 100) / 100 : null; };
  R.LONGEST = 700;   // ✏️ EDIT: how long an own track may be (meters)
  R.trackOf = j => {
    if (!j || typeof j !== 'object' || !Array.isArray(j.h)) return null; const h = j.h.slice(0, R.LONGEST + 19).map(v => v === null ? null : snap(v, -60, 90, .01)); if (h.length < 40 || !h.some(v => v !== null)) return null;
    const f = Math.max(20, Math.min(h.length - 19, Math.round(+j.f) || 0)); for (let i = 0; i < h.length; i++) if (h[i] === null && (i < 10 || i > f - 2)) h[i] = Math.round(base(h, i) * 100) / 100; h.length = f + 19;
    const o = []; for (const q of Array.isArray(j.o) ? j.o.slice(0, 200) : []) {
      const k = Array.isArray(q) && typeof q[0] === 'string' && Object.hasOwn(K, q[0]) && q[0] !== 'H' ? K[q[0]] : null; if (!k) continue; const x = snap(q[1], 2, h.length - 2, k.w != null && k.s || q[0] === 'B' || q[0] === 'K' ? 1 : .1), e = [q[0], x]; if (x === null) continue;
      if (k.y) { const y = snap(q[2], -60, 120, .01); if (y === null) continue; e.push(y); } k.p.forEach((p, i) => { let v = snap(q[i + (k.y ? 3 : 2)], p[1], p[2], p[3]); if (v === null || q[0] === 'D' && !v) v = p[4]; e.push(v); }); o.push(e);
    }
    return { n: String(j.n || 'My track').slice(0, 24), w: Math.max(0, Math.min(5, Math.round(+j.w) || 0)), h, o, f };
  };
  // A track as short text for a link. Two letters for every meter: how much higher than the meter before, in whole cm (exact, or a friend's ghost would drive on another road).
  // ! is a hole, + and three letters a height by itself, . and a letter means: this many times
  const AZ = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_', word = (v, n) => { let s = ''; for (; n--; v >>= 6) s = AZ[v & 63] + s; return s; };
  R.packTrack = t => {
    const L = []; let y = 0, z = ''; for (const v of t.h) { if (v === null) { L.push('!'); continue; } const a = Math.round(v * 100), d = a - y + 2048; L.push(d >= 0 && d < 4096 ? word(d, 2) : '+' + word(a + 8192, 3)); y = a; }
    for (let i = 0; i < L.length;) { let n = 1; while (L[i + n] === L[i] && n < 63) n++; z += n > 2 ? '.' + AZ[n] + L[i] : L[i].repeat(n); i += n; }
    return { n: t.n, w: t.w, f: t.f, h: z, o: t.o.filter(q => q[0] !== 'H').map(q => q[0] + q.slice(1).join()).join(';') };
  };
  R.unpackTrack = j => {
    if (!j || typeof j.h !== 'string' || j.h.length > 4000) return null; const h = [], s = j.h; let y = 0, i = 0; const read = n => { let v = 0; for (; n--; i++) { const k = i < s.length ? AZ.indexOf(s[i]) : -1; if (k < 0) return NaN; v = v * 64 + k; } return v; };
    while (i < s.length && h.length < 800) { let n = 1; if (s[i] === '.') { i++; n = read(1); } const c = s[i]; let d = 0; if (c === '!') i++; else if (c === '+') { i++; y = read(3) - 8192; } else d = read(2) - 2048; if (!Number.isFinite(n + d + y)) return null; for (; n > 0 && h.length < 800; n--) { y += d; h.push(c === '!' ? null : y / 100); } }
    return R.trackOf({ n: j.n, w: j.w, f: j.f, h, o: typeof j.o === 'string' && j.o ? j.o.split(';').map(q => [q[0], ...q.slice(1).split(',').map(Number)]) : [] });
  };
  // What you can pick up, in one list
  R.pickups = tr => tr.o.filter(o => 'orf'.includes(o[0]));
})(globalThis.RR);
