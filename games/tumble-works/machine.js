'use strict';
/* Tumble Works: reading, checking and packing machines, and the rules of the hand (snap, no two things in one place). Runs in Node too. */
(function (root) {
  const node = typeof module !== 'undefined', E = node ? require('./engine.js') : root.Engine, P = node ? require('./parts2.js') : root.Parts, { PARTS, Sim } = P;
  const FEET = {};
  // how far a part reaches up and down from its middle (measured once by building it)
  function feet(t, n) { const k = t + '/' + (n || ''); if (!FEET[k]) { const S = new Sim({ w: 2000, h: 2000, p: [{ i: 1, t, x: 1000, y: 1000, n, e: [1000, 950, 1000, 1050] }] }), q = S.list[0], D = PARTS[t]; let up = D.h / 2, down = D.h / 2, side = D.w / 2; if (q.b) { up = down = side = -1e9; for (const b of [q.b, q.beam]) if (b) for (const s of b.shapes) { up = Math.max(up, 1000 - s.y0 - 0.8); down = Math.max(down, s.y1 - 1000 - 0.8); side = Math.max(side, s.x1 - 1000 - 0.8); } } FEET[k] = { up, down, side }; } return FEET[k]; }

  // "plank 120 200 15 n60 f; basket 300 _; button 40 _ #a >b" : kind x y [angle] [f mirrored] [n setting] [c color] [* goal] [#name] [>wires]. "_" stands on the floor, "_300" stands on something whose top is at 300
  function parse(text, h, from = 1, lock = 1) {
    const out = [], names = {}, wires = [];
    for (const one of text.split(/[;\n]/)) { const w = one.trim().split(/\s+/); if (!w[0]) continue; const t = w[0], D = PARTS[t]; if (!D) throw new Error('unknown part ' + t); const p = { i: from + out.length, t }; if (lock) p.z = 1; const num = [];
      for (const s of w.slice(1)) { if (s === 'f') p.f = 1; else if (s === '*') p.s = 1; else if (s[0] === '#') names[s.slice(1)] = p.i; else if (s[0] === '>') wires.push([p, s.slice(1).split(',')]); else if (/^n-?\d/.test(s)) p.n = +s.slice(1); else if (/^c\d/.test(s)) p.c = +s.slice(1); else num.push(s); }
      const y = s => s[0] === '_' ? (s.length > 1 ? +s.slice(1) : h) - feet(t, p.n).down : +s;
      if (t === 'rope' || t === 'band') { p.e = num.slice(0, 4).map(Number); p.x = (p.e[0] + p.e[2]) / 2; p.y = (p.e[1] + p.e[3]) / 2; } else { p.x = +num[0]; p.y = y(num[1]); if (t === 'pulley') p.e = num.slice(2, 6).map(Number); else if (num[2]) p.a = +num[2]; } out.push(p); }
    for (const [p, l] of wires) p.to = l.map(n => names[n] || +n).filter(Boolean); return out;
  }
  // "plank/60@15:2" : kind / length @ angle : how many (~ mirrored)
  function parseBar(text) { return (text || '').split(/\s+/).filter(Boolean).map(s => { const m = s.match(/^([a-z0-9]+?)(?:\/(\d+))?(?:@(-?\d+))?(~)?(?::(\d+))?$/); if (!m || !PARTS[m[1]]) throw new Error('unknown bar part ' + s); return { t: m[1], n: m[2] ? +m[2] : undefined, a: m[3] ? +m[3] : 0, f: m[4] ? 1 : 0, left: m[5] ? +m[5] : 1 }; }); }

  const THIN = ['plank', 'ice', 'bouncy', 'ramp', 'curve', 'tube', 'glass', 'belt', 'funnel']; // fixed bars may cross each other
  const bodies = q => [q.b, q.beam].filter(Boolean);
  function clash(S, q) { // is this part inside of something else?
    if (!q) return false; for (const b of bodies(q)) for (const s of b.shapes) for (const o of S.W.shapes) { const c = o.b; if (c === b || c.tag === q || c === S.base || (c.water && b.kind !== 2)) continue; if (b.grp && b.grp === c.grp) { const D = c.tag.d, dx = c.x - b.x, dy = c.y - b.y; if (Math.sqrt(dx * dx + dy * dy) < q.d.r + D.r - 6) return true; continue; }
      const mine = !c.tag ? !!b.kind || THIN.indexOf(q.t) < 0 : b.kind || c.kind || !(THIN.indexOf(q.t) >= 0 && THIN.indexOf(c.tag.t) >= 0); if (!mine) continue; if (s.x0 > o.x1 || o.x0 > s.x1 || s.y0 > o.y1 || o.y0 > s.y1) continue; const m = E.meet(s, o, 0); if (m.n && Math.min(m.s0, m.n > 1 ? m.s1 : 0) < -2.5) return true; }
    return false;
  }
  function snap(M, S, p, free) { // S: the machine at rest (p itself is left out). Puts p on the grid, onto the ground below it, teeth into teeth
    const D = PARTS[p.t], g = free ? 1 : 10, x0 = p.x, y0 = p.y; p.x = Math.round(p.x / g) * g; p.y = Math.round(p.y / g) * g;
    if (D.sit && !(p.a % 360)) { const f = feet(p.t, p.n).down; let best = free ? 8 : 20, y = null; const see = (top, a, b) => { const d = Math.abs(y0 + f - top); if (d < best && x0 > a - 6 && x0 < b + 6) { best = d; y = top - f; } }; see(M.h, 0, M.w); for (const s of S.W.shapes) if (s.n && s.b.tag && s.b.tag.p.i !== p.i && s.b.tag.t !== 'domino' && !s.b.tag.beam) for (let k = 0; k < s.n; k++) if (s.uy[k] < -0.9999) { const j = (k + 1) % s.n; see(s.wy[k], s.wx[k], s.wx[j]); } if (y !== null) p.y = y; }
    if (D.gear) { const near = []; for (const q of S.list) { if (q.p.i === p.i) continue; const to = q.d.gear ? [[q.x, q.y, q.d.r]] : q.t === 'belt' ? [-1, 1].map(s => { const [a, b] = S.at(q, s * (q.n / 2 - 12), 0); return [a, b, 14]; }) : []; for (const [a, b, r] of to) { const dx = x0 - a, dy = y0 - b, d = Math.sqrt(dx * dx + dy * dy), R = r + D.r; if (d > 1 && Math.abs(d - R) < 18) near.push([a, b, R, dx / d, dy / d, Math.abs(d - R)]); } }
      near.sort((a, b) => a[5] - b[5]); if (near.length > 1) { const [a, b, R] = near[0], [c, d, Q] = near[1], dx = c - a, dy = d - b, l = Math.sqrt(dx * dx + dy * dy); if (l > 1 && l < R + Q) { const u = (R * R - Q * Q + l * l) / (2 * l), h = Math.sqrt(Math.max(0, R * R - u * u)), mx = a + dx / l * u, my = b + dy / l * u, sg = (x0 - mx) * -dy + (y0 - my) * dx > 0 ? 1 : -1, X = mx - dy / l * h * sg, Y = my + dx / l * h * sg; if (Math.abs(X - x0) + Math.abs(Y - y0) < 34) { p.x = X; p.y = Y; return p; } } } if (near.length) { const [a, b, R, ux, uy] = near[0]; p.x = a + ux * R; p.y = b + uy * R; return p; } }
    const f = feet(p.t, p.n); p.x = Math.max(6, Math.min(M.w - 6, p.x)); if (D.sit) p.y = Math.min(p.y, M.h - (p.a % 180 ? 10 : f.down)); p.y = Math.max(6, Math.min(M.h - 6, p.y)); return p;
  }
  const without = (M, i) => Object.assign({}, M, { p: M.p.filter(q => q.i !== i) });
  function settle(M, p, free) { // snaps, and when there's something in the way, looks around for the nearest free place. Says if it found one
    const S = new Sim(without(M, p.i)); snap(M, S, p, free); const x = p.x, y = p.y, ok = () => { const T = new Sim(Object.assign({}, M, { p: M.p.filter(q => q.i !== p.i).concat(p) })); return !clash(T, T.by[p.i]); }; if (ok()) return true;
    for (const r of [10, 20, 30, 45, 60]) for (const [a, b] of [[0, -1], [1, 0], [-1, 0], [0, 1], [0.7, -0.7], [-0.7, -0.7], [0.7, 0.7], [-0.7, 0.7]]) { p.x = x + a * r; p.y = y + b * r; snap(M, S, p, free); if (ok()) return true; } p.x = x; p.y = y; return false;
  }

  // packing for links and saves: every part is a short list, everything that comes in is checked
  const r1 = v => Math.round(v * 10) / 10;
  function pack(M) { return { v: 1, n: M.n || '', w: M.w, h: M.h, g: M.g || 1, k: M.k || 0, p: M.p.map(p => { const o = [p.t, r1(p.x), r1(p.y), r1(p.a || 0), p.f ? 1 : 0, p.n === undefined ? null : p.n, p.i, p.to || 0, p.e ? p.e.map(r1) : 0, p.s ? 1 : 0, p.c === undefined ? null : p.c, p.z ? 1 : 0]; while (o.length > 7 && !o[o.length - 1]) o.pop(); return o; }) }; }
  function unpack(o) { const num = (v, a, b, d) => typeof v === 'number' && v === v ? Math.max(a, Math.min(b, v)) : d; if (!o || typeof o !== 'object' || !Array.isArray(o.p)) return null; const M = { n: String(o.n || '').slice(0, 40), w: num(o.w, 200, 3000, 900), h: num(o.h, 200, 1600, 600), g: num(o.g, 0.05, 2, 1), k: num(o.k, 0, 6, 0), p: [] }, ids = new Set();
    for (const a of o.p.slice(0, 260)) { if (!Array.isArray(a) || !Object.prototype.hasOwnProperty.call(PARTS, a[0]) || PARTS[a[0]].hidden) continue; const p = { t: a[0], x: num(a[1], 0, M.w, 50), y: num(a[2], 0, M.h, 50), i: Math.floor(num(a[6], 1, 9999, 0)) }; if (!p.i || ids.has(p.i)) { p.i = 1; while (ids.has(p.i)) p.i++; } ids.add(p.i); if (a[3]) p.a = num(a[3], -720, 720, 0); if (a[4]) p.f = 1; if (typeof a[5] === 'number') p.n = num(a[5], 0, 400, 0); if (Array.isArray(a[7])) p.to = a[7].filter(x => typeof x === 'number').slice(0, 12); if (PARTS[p.t].ends) { p.e = [0, 1, 2, 3].map(k => num(Array.isArray(a[8]) ? a[8][k] : 0, 0, k % 2 ? M.h : M.w, 50)); } if (a[9]) p.s = 1; if (typeof a[10] === 'number') p.c = Math.floor(num(a[10], 0, 6, 0)); if (a[11]) p.z = 1; if (PARTS[p.t].len) p.n = num(p.n, 30, 400, PARTS[p.t].n); M.p.push(p); } return M; }

  const api = { feet, parse, parseBar, clash, snap, settle, pack, unpack, without, THIN }; if (node) module.exports = api; else root.Machine = api;
})(typeof self !== 'undefined' ? self : this);
