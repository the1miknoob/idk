// ink.js: drawings. A drawing is a list of strokes, a stroke is [x, y, x, y, …] from 0 to 100.
// Here a drawing becomes numbers for the network, and the program makes drawings of its own.
'use strict';
const Ink = (() => {
  const G = 14, D = 7, IN = G * G + 4 * D * D;   // what Nib gets: 14×14 squares of ink, and 7×7 places with 4 directions of lines
  const P = Math.PI;
  // whatever comes in (links, old saves, a mouse gone mad) becomes a clean drawing with limits
  const tidy = s => (Array.isArray(s) ? s : []).slice(0, 60).map(l => { const o = []; if (Array.isArray(l) || ArrayBuffer.isView(l)) for (let i = 0; i + 1 < l.length && o.length < 800; i += 2) { const x = +l[i], y = +l[i + 1]; if (isFinite(x) && isFinite(y)) o.push(Math.max(-50, Math.min(150, x)), Math.max(-50, Math.min(150, y))); } return o; }).filter(l => l.length);
  const box = s => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const l of s) for (let i = 0; i < l.length; i += 2) { a = Math.min(a, l[i]); c = Math.max(c, l[i]); b = Math.min(b, l[i + 1]); d = Math.max(d, l[i + 1]); } return c < a ? null : { x: a, y: b, w: c - a, h: d - b }; };
  const length = s => { let n = 0; for (const l of s) for (let i = 2; i < l.length; i += 2) n += Math.hypot(l[i] - l[i - 2], l[i + 1] - l[i - 1]); return n; };

  // the drawing the way Nib sees it: moved to the middle, made the same size, then counted square by square
  function look(strokes, out = new Float32Array(IN), frame) {
    out.fill(0); const b = frame || box(strokes); if (!b) return out;
    const size = Math.max(b.w, b.h, 9), f = (G - 2.2) / size, ox = G / 2 - (b.x + b.w / 2) * f, oy = G / 2 - (b.y + b.h / 2) * f;
    const dot = (x, y, w) => { const X = x - .5, Y = y - .5, i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j; for (let q = 0; q < 4; q++) { const a = i + (q & 1), c = j + (q >> 1); if (a >= 0 && c >= 0 && a < G && c < G) out[c * G + a] += w * (q & 1 ? u : 1 - u) * (q >> 1 ? v : 1 - v); } };
    const way = (x, y, k, w) => { const X = x / 2 - .5, Y = y / 2 - .5, i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j; for (let q = 0; q < 4; q++) { const a = i + (q & 1), c = j + (q >> 1); if (a >= 0 && c >= 0 && a < D && c < D) out[G * G + k * D * D + c * D + a] += w * (q & 1 ? u : 1 - u) * (q >> 1 ? v : 1 - v); } };
    for (const l of strokes) {
      if (l.length < 4) { dot(l[0] * f + ox, l[1] * f + oy, 1); continue; }
      for (let i = 2; i < l.length; i += 2) {
        const x0 = l[i - 2] * f + ox, y0 = l[i - 1] * f + oy, dx = l[i] * f + ox - x0, dy = l[i + 1] * f + oy - y0, len = Math.hypot(dx, dy); if (!(len > 1e-6)) continue;
        const n = Math.min(400, Math.ceil(len / .34)), w = len / n; let a = Math.atan2(dy, dx) / P * 4; a = (a % 4 + 4) % 4; const k = Math.floor(a) % 4, part = a - Math.floor(a);
        for (let q = 0; q < n; q++) { const x = x0 + dx * (q + .5) / n, y = y0 + dy * (q + .5) / n; dot(x, y, w * 1.1); way(x, y, k, w * .55 * (1 - part)); way(x, y, (k + 1) % 4, w * .55 * part); }
      }
    }
    for (let i = 0; i < IN; i++) out[i] = out[i] >= 1 ? 1 : out[i];
    return out;
  }

  // the same drawing once more, but a bit different: turned, stretched, shaky. That's how Nib learns more from few examples.
  function vary(strokes, r, much = 1) {
    const b = box(strokes); if (!b) return [];
    const q = n => (r() * 2 - 1) * n * much, cx = b.x + b.w / 2, cy = b.y + b.h / 2, size = Math.max(b.w, b.h, 9), t = q(.26), sx = 1 + q(.2), sy = 1 + q(.2), k = q(.18), c = Math.cos(t), s = Math.sin(t), w = q(.035) * size, w2 = q(.035) * size, f = (2 + r() * 5) / size, f2 = (2 + r() * 5) / size, p = r() * 7, p2 = r() * 7;
    const many = strokes.length > 3, out = [];
    for (const l of strokes) {
      if (many && r() < .07 * much) continue;   // (people forget a line now and then)
      const mx = q(.022) * size, my = q(.022) * size, o = [];
      for (let i = 0; i < l.length; i += 2) { const x = (l[i] - cx) * sx, y = (l[i + 1] - cy) * sy, X = x + y * k, Y = y; o.push(X * c - Y * s + cx + mx + w * Math.sin(Y * f * 1.6 + p), X * s + Y * c + cy + my + w2 * Math.sin(X * f2 * 1.6 + p2)); }
      out.push(o);
    }
    return out.length ? out : strokes;
  }

  // ----- drawings the program makes itself -----
  const arc = (x, y, rx, ry = rx, a = 0, b = 360) => { const n = Math.max(5, Math.round(Math.abs(b - a) / 15)), s = []; for (let i = 0; i <= n; i++) { const t = (a + (b - a) * i / n) * P / 180; s.push(x + rx * Math.cos(t), y + ry * Math.sin(t)); } return s; };
  const rect = (x, y, w, h) => [x, y, x + w, y, x + w, y + h, x, y + h, x, y];
  const mirror = s => s.map(l => l.map((n, i) => i % 2 ? n : 100 - n));
  // a soft curve through a few points
  const curve = p => { const n = p.length / 2, at = i => { i = Math.max(0, Math.min(n - 1, i)); return [p[2 * i], p[2 * i + 1]]; }, o = []; for (let i = 0; i < n - 1; i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); for (let k = 0; k < 7; k++) { const t = k / 7, u = t * t, v = u * t; for (const z of [0, 1]) o.push(.5 * (2 * b[z] + (c[z] - a[z]) * t + (2 * a[z] - 5 * b[z] + 4 * c[z] - d[z]) * u + (3 * b[z] - a[z] - 3 * c[z] + d[z]) * v)); } } o.push(...at(n - 1)); return o; };
  // straight lines get many points and a shaky hand
  const hand = (s, r, much = 1) => { const p = r() * 9, q = r() * 9, t = (r() - .5) * .16 * much, c = Math.cos(t), z = Math.sin(t); return s.map(l => { const o = []; for (let i = 0; i < l.length; i += 2) { if (i) { const x = l[i - 2], y = l[i - 1], n = Math.min(30, Math.ceil(Math.hypot(l[i] - x, l[i + 1] - y) / 7)); for (let k = 1; k <= n; k++) o.push(x + (l[i] - x) * k / n, y + (l[i + 1] - y) * k / n); } else o.push(l[0], l[1]); } const e = r() * 6; for (let i = 0; i < o.length; i += 2) { const x = o[i] - 50 + Math.sin(o[i + 1] * .11 + p + e) * 1.3 * much, y = o[i + 1] - 50 + Math.sin(o[i] * .13 + q + e) * 1.3 * much; o[i] = 50 + x * c - y * z; o[i + 1] = 50 + x * z + y * c; } return o; }); };
  const eyes = (R, x, y, d) => R.p(.7) ? [arc(x - d, y, 1.6), arc(x + d, y, 1.6)] : [[x - d, y - 3, x - d, y + 3], [x + d, y - 3, x + d, y + 3]];
  // ✏️ EDIT: every line is one thing Nib's helper can draw. R(a, b) is a random number, R.p(.3) is "true" 3 times out of 10.
  const KINDS = {
    cat: R => { const w = R(25, 32), h = R(21, 27), y = 58, e = R(16, 24), s = [arc(50, y, w, h, -90, 270)]; for (const d of [-1, 1]) { s.push([50 + d * w * .9, y - h * .45, 50 + d * w * R(.82, 1), y - h - e * .55, 50 + d * w * .3, y - h * .95]); if (R.p(.9)) for (let i = 0; i < (R.p(.6) ? 3 : 2); i++) s.push([50 + d * w * .42, y + 5 + i * 3, 50 + d * (w + R(6, 14)), y + i * 6]); } s.push(...eyes(R, 50, y - 5, w * .38), [46, y + 5, 54, y + 5, 50, y + 9, 46, y + 5]); if (R.p(.6)) s.push(arc(45.5, y + 10, 4.5, 4, 0, 180), arc(54.5, y + 10, 4.5, 4, 0, 180)); return s; },
    house: R => { const w = R(44, 62), h = R(30, 42), x = 50 - w / 2, y = 90 - h, t = R(22, 34), d = R(9, 13), e = R(0, 6), s = [rect(x, y, w, h), [x - e, y, 50, y - t, x + w + e, y]], q = R(.15, .6) * (w - d); s.push([x + q, 90, x + q, 90 - h * .55, x + q + d, 90 - h * .55, x + q + d, 90]); if (R.p(.8)) s.push(rect(q < w / 2 - 8 ? x + w * .62 : x + w * .1, y + h * .2, w * .2, w * .2)); if (R.p(.4)) s.push([x + w * .72, y - t * .52, x + w * .72, y - t * .95, x + w * .84, y - t * .95, x + w * .84, y - t * .28]); return s; },
    sun: R => { const c = R(15, 21), n = Math.round(R(7, 12)), l = R(9, 17), a = R(0, 50), s = [arc(50, 50, c)]; for (let i = 0; i < n; i++) { const t = (a + i * 360 / n) * P / 180, u = c + R(4, 7); s.push([50 + u * Math.cos(t), 50 + u * Math.sin(t), 50 + (u + l) * Math.cos(t), 50 + (u + l) * Math.sin(t)]); } if (R.p(.25)) s.push(...eyes(R, 50, 46, 6), arc(50, 51, 8, 6, 20, 160)); return s; },
    moon: R => { const a = R(52, 66), k = R(.35, .6), x = 50 + 36 * Math.cos(a * P / 180), h = 36 * Math.sin(a * P / 180), o = arc(50, 50, 36, 36, -a, -360 + a), s = [o, arc(x, 50, 36 * k + 8, h, 90, 270)]; return R.p(.25) ? mirror(s) : s; },
    fish: R => { const w = R(24, 30), h = R(13, 20), s = [arc(44, 50, w, h, 0, 360), [44 + w * .92, 50, 44 + w + R(14, 22), 50 - R(11, 17), 44 + w + R(12, 18), 50 + R(11, 17), 44 + w * .92, 50], arc(44 - w * .55, 46, 2)]; if (R.p(.5)) s.push(arc(44 - w * .55, 52, 7, 9, -50, 50)); if (R.p(.5)) s.push([38, 50 - h * .95, 48, 50 - h - 9, 54, 50 - h * .85]); return R.p(.5) ? mirror(s) : s; },
    tree: R => { const w = R(5, 8), y = R(56, 64), s = [[50 - w, 94, 50 - w, y], [50 + w, 94, 50 + w, y]]; if (R.p(.65)) { const n = Math.round(R(6, 9)), rx = R(20, 26), ry = R(18, 23), o = []; for (let i = 0; i < n; i++) o.push(...arc(50 + rx * Math.cos(i / n * 2 * P + 1.6), 38 + ry * Math.sin(i / n * 2 * P + 1.6), 10, 10, i / n * 360 + 1, i / n * 360 + 175)); s.push(o); } else s.push(arc(50, 36, R(24, 30), R(22, 28), 90, 450)); return s; },
    flower: R => { const n = Math.round(R(5, 7)), c = R(6, 9), l = R(8, 11), s = [arc(50, 34, c)]; for (let i = 0; i < n; i++) { const t = i / n * 2 * P + .3; s.push(arc(50 + (c + l) * Math.cos(t), 34 + (c + l) * Math.sin(t), l, l * .8, i / n * 360 + 197, i / n * 360 + 557)); } s.push(curve([50, 34 + c + 2 * l, 50 + R(-4, 4), 78, 50, 97])); if (R.p(.75)) s.push(curve([50, 84, 62, 72, 70, 74, 62, 84, 50, 86])); return s; },
    star: R => { const o = [], a = R(-6, 6), k = R(.38, .5); if (R.p(.4)) for (let i = 0; i < 6; i++) o.push(50 + 40 * Math.cos((i * 144 - 90 + a) * P / 180), 50 + 40 * Math.sin((i * 144 - 90 + a) * P / 180)); else for (let i = 0; i <= 10; i++) { const q = i % 2 ? 40 * k : 40; o.push(50 + q * Math.cos((i * 36 - 90 + a) * P / 180), 50 + q * Math.sin((i * 36 - 90 + a) * P / 180)); } return [o]; },
    heart: R => { const o = [], w = R(1.9, 2.4), h = R(1.9, 2.4); for (let i = 0; i <= 26; i++) { const t = i / 26 * 2 * P; o.push(50 + w * 16 * Math.sin(t) ** 3, 48 - h * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))); } return [o]; },
    car: R => { const h = R(14, 19), t = R(14, 19), a = R(20, 28), b = R(70, 80), w = R(7, 9.5), s = [rect(8, 70 - h, 84, h), [a, 70 - h, a + R(7, 13), 70 - h - t, b - R(9, 14), 70 - h - t, b, 70 - h], arc(27, 72, w), arc(73, 72, w)]; if (R.p(.5)) s.push([50, 70 - h, 50, 70 - h - t]); return s; },
    boat: R => { const m = R(44, 54), t = R(8, 18), s = [[8, 66, 92, 66, R(74, 82), 88, R(18, 26), 88, 8, 66], [m, 66, m, t], [m + 2, t + 2, m + R(26, 34), 58, m + 2, 58]]; if (R.p(.6)) s.push([m - 2, t + 8, m - R(18, 28), 58, m - 2, 58]); return s; },
    happy: R => face(R, 1, 'round'), sad: R => face(R, -1, 'round'),
    circle: R => [arc(50, 50, R(32, 40), R(32, 40), R(-120, -60), R(-120, -60) + 360)],
    square: R => { const w = R(32, 38), h = R(31, 38); return [[50 - w, 50 - h, 50 + w, 50 - h, 50 + w, 50 + h, 50 - w, 50 + h, 50 - w, 50 - h]]; },
    triangle: R => { const t = R(-8, 8); return [[50 + t, 12, 90, R(80, 90), 10, R(80, 90), 50 + t, 12]]; },
    cup: R => { const w = R(20, 26), h = R(38, 48), x = 44, s = [[x - w, 90 - h, x - w * .86, 90, x + w * .86, 90, x + w, 90 - h, x - w, 90 - h], arc(x + w * .92, 90 - h * .55, R(11, 15), h * .27, -88, 88)]; if (R.p(.65)) for (let i = -1; i < 2; i++) s.push(curve([x + i * 11, 84 - h, x + i * 11 + 4, 76 - h, x + i * 11 - 3, 68 - h, x + i * 11 + 2, 60 - h])); return s; },
    umbrella: R => { const s = [arc(50, 50, 40, R(32, 40), 180, 360)], o = [], n = R.p(.5) ? 3 : 4; for (let i = 0; i < n; i++) o.push(...arc(10 + 80 / n * (i + .5), 50, 40 / n, 6, 180, 360)); s.push(o, [50, 44, 50, 84].concat(arc(43, 84, 7, 8, 0, 170))); return s; },
    apple: R => { const k = R(.9, 1.1); return [curve([50, 34, 34, 26, 16, 40, 20, 70, 38, 92, 50, 87, 62, 92, 80, 70, 84, 40, 66, 26, 50, 34].map((n, i) => i % 2 ? n : 50 + (n - 50) * k)), curve([50, 34, 50, 24, 55, 14])].concat(R.p(.75) ? [curve([53, 22, 64, 10, 76, 14, 66, 24, 53, 22])] : []); },
    snail: R => { const o = [], n = R(2.1, 2.8); for (let i = 0; i <= 50; i++) { const t = i / 50; o.push(56 + 26 * t * Math.cos(t * n * 2 * P + 1.6), 46 + 26 * t * Math.sin(t * n * 2 * P + 1.6)); } const s = [o, curve([90, 80, 60, 78, 30, 78, 18, 66, 12, 48, 20, 42, 26, 52, 34, 66]), [14, 46, 8, 32], [20, 43, 22, 30]]; return R.p(.4) ? mirror(s) : s; },
    ladder: R => { const n = Math.round(R(4, 6)), w = R(13, 19), s = [[50 - w, 6, 50 - w, 94], [50 + w, 6, 50 + w, 94]]; for (let i = 0; i < n; i++) s.push([50 - w, 16 + i * 70 / (n - 1), 50 + w, 16 + i * 70 / (n - 1)]); return s; },
    rocket: R => { const w = R(10, 14), s = [curve([50, 5, 50 - w, 24, 50 - w, 50, 50 - w, 70]), curve([50, 5, 50 + w, 24, 50 + w, 50, 50 + w, 70]), [50 - w, 70, 50 + w, 70], [50 - w, 52, 50 - w - 13, 74, 50 - w, 69], [50 + w, 52, 50 + w + 13, 74, 50 + w, 69], arc(50, 32, 5)]; if (R.p(.7)) s.push([44, 72, 46, 86, 50, 78, 54, 90, 57, 72]); return s; },
    cloud: R => { const k = R(.9, 1.1); return [curve([18, 68, 8, 56, 18, 44, 28, 46, 30, 30, 48, 24, 60, 36, 74, 32, 84, 44, 80, 50, 94, 58, 84, 70, 60, 70, 36, 70, 18, 68].map((n, i) => i % 2 ? 50 + (n - 50) * k : n))].concat(R.p(.4) ? [[30, 78, 26, 88], [50, 78, 46, 90], [70, 78, 66, 88]] : []); }
  };
  function face(R, mood, head) { const w = R(30, 36), h = R(30, 36), s = [head === 'square' ? rect(50 - w, 50 - h, 2 * w, 2 * h) : arc(50, 50, w, h, -90, 270)], m = R(12, 18), k = R(8, 13); s.push(...eyes(R, 50, 40, R(10, 13)), mood > 0 ? arc(50, 56, m, k, 15, 165) : arc(50, 56 + k + 5, m, k, 195, 345)); return s; }
  const random = r => { const R = (a, b) => a + (b - a) * r(); R.p = n => r() < n; return R; };
  const round = s => s.map(l => l.map(n => Math.round(n * 2) / 2));
  const make = (kind, r) => KINDS[kind] ? round(hand(KINDS[kind](random(r)), r)) : [];
  const makeFace = (mood, head, r) => round(hand(face(random(r), mood, head), r));

  // ----- short text for saves and links: 6 bits for every number, and points that add nothing are left out -----
  const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  function thin(l, e) { const n = l.length / 2; if (n < 3) return l; const keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1; const todo = [[0, n - 1]]; while (todo.length) { const [a, b] = todo.pop(), x = l[2 * a], y = l[2 * a + 1], dx = l[2 * b] - x, dy = l[2 * b + 1] - y, len = Math.hypot(dx, dy); let best = e, at = 0; for (let i = a + 1; i < b; i++) { const px = l[2 * i] - x, py = l[2 * i + 1] - y, d = len > .01 ? Math.abs(px * dy - py * dx) / len : Math.hypot(px, py); if (d > best) { best = d; at = i; } } if (at) { keep[at] = 1; todo.push([a, at], [at, b]); } } const o = []; for (let i = 0; i < n; i++) if (keep[i]) o.push(l[2 * i], l[2 * i + 1]); return o; }
  const toText = (s, e = 1) => { const b = box(s); if (!b) return ''; const f = 63 / Math.max(b.w, b.h, 9); return s.slice(0, 40).map(l => thin(l, e).slice(0, 160).map((n, i) => AZ[Math.max(0, Math.min(63, Math.round((n - (i % 2 ? b.y : b.x)) * f)))]).join('')).join('.'); };
  const fromText = t => { const s = String(t || '').slice(0, 6000).split('.').slice(0, 40).map(l => { const o = []; for (const c of l) { const n = AZ.indexOf(c); if (n < 0) return []; o.push(n); } if (o.length % 2) o.pop(); return o.slice(0, 160); }).filter(l => l.length), b = box(s); if (!b) return []; const f = 88 / 63; return s.map(l => l.map((n, i) => 50 + (n - (i % 2 ? b.y + b.h / 2 : b.x + b.w / 2)) * f)); };
  return { G, D, IN, KINDS: Object.keys(KINDS), tidy, box, length, look, vary, make, makeFace, curve, arc, hand, thin, toText, fromText, random };
})();
if (typeof module !== 'undefined') module.exports = Ink;
