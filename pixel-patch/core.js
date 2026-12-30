'use strict';
// Pixel Patch, part 1: everything that calculates with pixels. It needs no page, so it also runs in Node.
// A picture ("doc") is never changed: every step makes a new one and shares all parts that stayed the same.
// So undo is simply "show the picture from before", and nothing can get mixed up.
//   doc = { w, h, f, l (the frame and layer you're on), pal: [colors you see], colors: [0, 0xRRGGBB, …],
//           layers: [{ name, show, alpha }], frames: [{ ms, cels: [one Uint8Array per layer] }] }
// A pixel is a number that points into "colors". 0 is see-through.
const PX = (() => {
  const MAX = 128, MAX_LAYERS = 8, MAX_FRAMES = 60, mod = (a, n) => ((a % n) + n) % n, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hex = c => '#' + c.toString(16).padStart(6, '0'), int = s => parseInt(s.slice(1), 16);
  // random numbers that can be repeated: the same seed gives the same row
  function dice(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // ---- colors: compared the way eyes see them (OKLab), not the way screens store them
  const LIN = Float64Array.from({ length: 256 }, (_, i) => (i /= 255) <= .04045 ? i / 12.92 : ((i + .055) / 1.055) ** 2.4);
  const gam = v => Math.round(255 * clamp(v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055, 0, 1)), labs = new Map();
  function lab(c) {
    let v = labs.get(c); if (v) return v;
    const r = LIN[c >> 16 & 255], g = LIN[c >> 8 & 255], b = LIN[c & 255];
    const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
    v = [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
    if (labs.size > 6e4) labs.clear(); labs.set(c, v); return v;
  }
  function unlab(L, a, b) {
    const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
    return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
  }
  // light 0 to 1, strength 0 to about .3, hue in degrees; too strong for a screen? then a bit softer
  function lch(L, C, h) { for (h *= Math.PI / 180; ; C *= .94) { const v = unlab(L, C * Math.cos(h), C * Math.sin(h)); if (C < .002 || v.every(x => x > -.002 && x < 1.002)) return gam(v[0]) << 16 | gam(v[1]) << 8 | gam(v[2]); } }
  const hue = c => { const [, a, b] = lab(c); return mod(Math.atan2(b, a) * 180 / Math.PI, 360); }, strength = c => Math.hypot(lab(c)[1], lab(c)[2]);
  const far = (a, b) => { const p = lab(a), q = lab(b); return (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; };
  function near(list, c) { let best = 0, d = 9; for (let i = 0; i < list.length; i++) { const e = far(list[i], c); if (e < d) { d = e; best = i; } } return best; }
  // one step lighter (and a bit warmer) or darker (and a bit cooler), like real light does it
  function shift(c, dir) {
    const [L] = lab(c), C = strength(c), h = hue(c), turn = clamp(mod((dir > 0 ? 95 : 285) - h + 180, 360) - 180, -12, 12);
    return lch(clamp(L + dir * .1, .1, .985), C < .02 ? C : C * (dir > 0 ? .95 : .97), C < .02 ? h : h + turn);
  }

  // ---- shapes made of cells: each of them calls put(x, y)
  function line(x0, y0, x1, y1, put) { const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; for (let e = dx + dy; ;) { put(x0, y0); if (x0 === x1 && y0 === y1) return; const t = 2 * e; if (t >= dy) { e += dy; x0 += sx; } if (t <= dx) { e += dx; y0 += sy; } } }
  function ring(x0, y0, x1, y1, put) { // an ellipse that fits exactly into a box
    let a = Math.abs(x1 - x0), b = Math.abs(y1 - y0), b1 = b & 1, dx = 4 * (1 - a) * b * b, dy = 4 * (b1 + 1) * a * a, e = dx + dy + b1 * a * a;
    if (x0 > x1) { x0 = x1; x1 += a; } if (y0 > y1) y0 = y1;
    y0 += b + 1 >> 1; y1 = y0 - b1; a *= 8 * a; b1 = 8 * b * b;
    do { put(x1, y0); put(x0, y0); put(x0, y1); put(x1, y1); const t = 2 * e; if (t <= dy) { y0++; y1--; e += dy += a; } if (t >= dx || 2 * e > dy) { x0++; x1--; e += dx += b1; } } while (x0 <= x1);
    while (y0 - y1 < b) { put(x0 - 1, y0); put(x1 + 1, y0++); put(x0 - 1, y1); put(x1 + 1, y1--); }
  }
  const star = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? .23 : .53, a = Math.PI * (i / 5 - .5); return [.5 + r * Math.cos(a), .53 + r * Math.sin(a)]; });
  const POLY = { tri: [[.5, -.02], [1.02, 1], [-.02, 1]], gem: [[.5, 0], [1, .5], [.5, 1], [0, .5]], star, heart: [[.5, 1], [0, .5], [0, .2], [.12, .04], [.3, 0], [.5, .17], [.7, 0], [.88, .04], [1, .2], [1, .5]], arrow: [[0, .3], [.5, .3], [.5, 0], [1, .5], [.5, 1], [.5, .7], [0, .7]] };
  function inside(p, x, y) { let on = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) on = !on; return on; }
  function shape(kind, x0, y0, x1, y1, full, put) {
    if (kind === 'line') return line(x0, y0, x1, y1, put);
    const ax = Math.min(x0, x1), ay = Math.min(y0, y1), w = Math.abs(x1 - x0) + 1, h = Math.abs(y1 - y0) + 1, on = new Uint8Array(w * h);
    if (kind === 'box') on.fill(1);
    else if (kind === 'circle') { const lo = new Int32Array(h).fill(w), hi = new Int32Array(h).fill(-1); ring(0, 0, w - 1, h - 1, (x, y) => { if (y >= 0 && y < h) { lo[y] = Math.min(lo[y], x); hi[y] = Math.max(hi[y], x); } }); for (let y = 0; y < h; y++) for (let x = Math.max(0, lo[y]); x <= hi[y] && x < w; x++) on[y * w + x] = 1; }
    else for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) on[y * w + x] = inside(POLY[kind], (x + .5) / w, (y + .5) / h) ? 1 : 0;
    const at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && on[y * w + x];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on[y * w + x] && (full || !at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1))) put(ax + x, ay + y);
  }
  const tips = {};
  function tip(size, round) { // the cells under a brush
    const key = size + (round ? 'r' : ''); if (tips[key]) return tips[key];
    const a = -(size - 1 >> 1), m = a + (size - 1) / 2, list = [];
    for (let y = a; y < a + size; y++) for (let x = a; x < a + size; x++) if (!round || size < 3 || (x - m) ** 2 + (y - m) ** 2 <= (size / 2) ** 2 + .3) list.push([x, y]);
    return tips[key] = list;
  }
  // takes the ugly corners out of a line drawn by hand: each cell touches the next one only once
  function clean(path) { const out = []; for (const p of path) { const n = out.length; if (n && out[n - 1][0] === p[0] && out[n - 1][1] === p[1]) continue; if (n > 1) { const a = out[n - 2], b = out[n - 1]; if (Math.abs(a[0] - p[0]) === 1 && Math.abs(a[1] - p[1]) === 1 && (b[0] === a[0] || b[1] === a[1])) out.pop(); } out.push(p); } return out; }
  // mode: 0 off, 1 left and right, 2 top and bottom, 3 both, 4 snowflake (eight times)
  function mirror(w, h, mode, x, y, put) { put(x, y); if (!mode) return; const X = w - 1 - x, Y = h - 1 - y; if (mode === 1) return put(X, y); if (mode === 2) return put(x, Y); put(X, y); put(x, Y); put(X, Y); if (mode === 4 && w === h) { put(y, x); put(Y, x); put(y, X); put(Y, X); } }
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  // draws a whole stroke on a copy. o: { tool, c, size, round, mirror, wrap, mask, level, to, seed, clean }
  function stroke(base, w, h, path, o) {
    const out = base.slice(), done = o.tool === 'shade' ? new Uint8Array(w * h) : null, cells = tip(o.size || 1, o.round);
    const put = (x, y) => {
      if (o.wrap) { x = mod(x, w); y = mod(y, h); } else if (x < 0 || y < 0 || x >= w || y >= h) return;
      const i = y * w + x; if (o.mask && !o.mask[i]) return;
      if (done) { if (!done[i]) { done[i] = 1; if (out[i]) out[i] = o.to(out[i]); } }
      else if (o.tool !== 'dither' || BAYER[(y & 3) * 4 + (x & 3)] < (o.level || 2) * 4) out[i] = o.tool === 'erase' ? 0 : o.c;
    };
    const list = o.clean && (o.size || 1) === 1 ? clean(path) : path;
    if (o.tool === 'spray') list.forEach((p, n) => { const r = dice((o.seed || 1) + n * 977), R = (o.size || 1) + 1.5; for (let k = 0; k < 2 + (o.size || 1); k++) { const a = r() * 6.283, q = Math.sqrt(r()) * R; mirror(w, h, o.mirror, Math.round(p[0] + Math.cos(a) * q), Math.round(p[1] + Math.sin(a) * q), put); } });
    else for (const p of list) for (const t of cells) mirror(w, h, o.mirror, p[0] + t[0], p[1] + t[1], put);
    return out;
  }
  function fill(cel, w, h, x, y, c, o = {}) { // all: every cell of that color, wrap: over the edges
    const from = cel[y * w + x], out = cel.slice(); if (from === c) return out;
    if (o.all) { for (let i = 0; i < out.length; i++) if (out[i] === from && (!o.mask || o.mask[i])) out[i] = c; return out; }
    const todo = [y * w + x];
    while (todo.length) {
      const i = todo.pop(); if (out[i] !== from || (o.mask && !o.mask[i])) continue; out[i] = c; const X = i % w, Y = (i - X) / w;
      if (X) todo.push(i - 1); else if (o.wrap) todo.push(i + w - 1); if (X < w - 1) todo.push(i + 1); else if (o.wrap) todo.push(i - w + 1);
      if (Y) todo.push(i - w); else if (o.wrap) todo.push(i + w * (h - 1)); if (Y < h - 1) todo.push(i + w); else if (o.wrap) todo.push(X);
    }
    return out;
  }

  // ---- pieces: something cut out that you can move, turn and put down again: { x, y, w, h, px }
  function cut(cel, w, h, r, mask) { const px = new Uint8Array(r.w * r.h), rest = cel.slice(); for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { const X = r.x + x, Y = r.y + y, i = Y * w + X; if (X < 0 || Y < 0 || X >= w || Y >= h || (mask && !mask[i])) continue; px[y * r.w + x] = cel[i]; rest[i] = 0; } return { rest, piece: { ...r, px } }; }
  function paste(cel, w, h, p, wrap) { const out = cel.slice(); for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const c = p.px[y * p.w + x]; let X = p.x + x, Y = p.y + y; if (wrap) { X = mod(X, w); Y = mod(Y, h); } if (c && X >= 0 && Y >= 0 && X < w && Y < h) out[Y * w + X] = c; } return out; }
  const remake = (p, w, h, from) => { const px = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px[y * w + x] = p.px[from(x, y)]; return { ...p, x: p.x + Math.floor((p.w - w) / 2), y: p.y + Math.floor((p.h - h) / 2), w, h, px }; };
  const turn = (p, right = true) => remake(p, p.h, p.w, right ? (x, y) => (p.h - 1 - x) * p.w + y : (x, y) => x * p.w + p.w - 1 - y);
  const flip = (p, up) => remake(p, p.w, p.h, up ? (x, y) => (p.h - 1 - y) * p.w + x : (x, y) => y * p.w + p.w - 1 - x);
  const grow = (p, w, h) => remake(p, w, h, (x, y) => Math.floor((y + .5) * p.h / h) * p.w + Math.floor((x + .5) * p.w / w));

  // ---- pictures
  const blank = (w, h) => new Uint8Array(w * h);
  function make(w, h, pal, name) { return { w, h, f: 0, l: 0, pal: pal.slice(), colors: [0], layers: [{ name: name || 'Layer 1', show: true, alpha: 1 }], frames: [{ ms: 150, cels: [blank(w, h)] }] }; }
  const cel = d => d.frames[d.f].cels[d.l];
  function setCel(d, c, f = d.f, l = d.l) { return { ...d, frames: d.frames.map((x, i) => i === f ? { ...x, cels: x.cels.map((y, j) => j === l ? c : y) } : x) }; }
  const mapCels = (d, fn) => { const seen = new Map(); return d.frames.map((x, f) => ({ ...x, cels: x.cels.map((c, l) => { if (!seen.has(c)) seen.set(c, fn(c, f, l)); return seen.get(c); }) })); };
  // the number of a color; new colors join the list. 255 are possible: then unused ones leave, after that the closest one is taken
  function colorAt(d, c) { let i = d.colors.indexOf(c, 1); if (i < 1) { if (d.colors.length < 256) i = d.colors.push(c) - 1; else i = near(d.colors.slice(1), c) + 1; } return i; }
  function tidy(d) { const used = new Uint8Array(256); mapCels(d, c => { for (const v of c) used[v] = 1; return c; }); const to = new Uint8Array(256), colors = [0]; d.colors.forEach((c, i) => { if (i && used[i]) { let k = colors.indexOf(c, 1); if (k < 1) k = colors.push(c) - 1; to[i] = k; } }); return { ...d, colors, frames: mapCels(d, c => c.map(v => to[v])) }; }
  const recolor = (d, fn) => tidy({ ...d, colors: d.colors.map((c, i) => i ? fn(c) : 0) });
  function usedColors(d) { const n = new Map(); mapCels(d, c => { for (const v of c) if (v) n.set(d.colors[v], (n.get(d.colors[v]) || 0) + 1); return c; }); return [...n].sort((a, b) => b[1] - a[1]).map(x => x[0]); }

  const addFrame = (d, copy = true) => { const at = d.frames[d.f], fr = copy ? { ms: at.ms, cels: at.cels.slice() } : { ms: at.ms, cels: at.cels.map(() => blank(d.w, d.h)) }; return { ...d, f: d.f + 1, frames: [...d.frames.slice(0, d.f + 1), fr, ...d.frames.slice(d.f + 1)] }; };
  const dropFrame = d => d.frames.length < 2 ? d : { ...d, f: Math.min(d.f, d.frames.length - 2), frames: d.frames.filter((_, i) => i !== d.f) };
  const swap = (list, a, b) => { list = list.slice(); const [x] = list.splice(a, 1); list.splice(b, 0, x); return list; };
  const moveFrame = (d, to) => ({ ...d, f: to, frames: swap(d.frames, d.f, to) });
  const addLayer = (d, name, copy) => ({ ...d, l: d.l + 1, layers: [...d.layers.slice(0, d.l + 1), copy ? { ...d.layers[d.l], name } : { name, show: true, alpha: 1 }, ...d.layers.slice(d.l + 1)], frames: d.frames.map(x => ({ ...x, cels: [...x.cels.slice(0, d.l + 1), copy ? x.cels[d.l] : blank(d.w, d.h), ...x.cels.slice(d.l + 1)] })) });
  const dropLayer = d => d.layers.length < 2 ? d : { ...d, l: Math.max(0, d.l - 1), layers: d.layers.filter((_, i) => i !== d.l), frames: d.frames.map(x => ({ ...x, cels: x.cels.filter((_, i) => i !== d.l) })) };
  const moveLayer = (d, to) => ({ ...d, l: to, layers: swap(d.layers, d.l, to), frames: d.frames.map(x => ({ ...x, cels: swap(x.cels, d.l, to) })) });
  const setLayer = (d, l, props) => ({ ...d, layers: d.layers.map((x, i) => i === l ? { ...x, ...props } : x) });
  function mergeDown(d) { if (!d.l) return d; const l = d.l, frames = d.frames.map(x => ({ ...x, cels: x.cels.map((c, i) => i === l - 1 ? c.map((v, k) => x.cels[l][k] || v) : c).filter((_, i) => i !== l) })); return { ...d, l: l - 1, layers: d.layers.filter((_, i) => i !== l), frames }; }
  // a new size: ax and ay say where the old picture stays (0 left or top, .5 middle, 1 right or bottom)
  function resize(d, w, h, ax = .5, ay = .5) { const ox = Math.floor((w - d.w) * ax), oy = Math.floor((h - d.h) * ay); return { ...d, w, h, frames: mapCels(d, c => paste(blank(w, h), w, h, { x: ox, y: oy, w: d.w, h: d.h, px: c })) }; }
  const whole = (d, fn) => { const p = fn({ x: 0, y: 0, w: d.w, h: d.h, px: d.frames[0].cels[0] }); return { ...d, w: p.w, h: p.h, frames: mapCels(d, c => fn({ x: 0, y: 0, w: d.w, h: d.h, px: c }).px) }; };
  // what you see: all layers on top of each other, as numbers a canvas understands (alpha, blue, green, red)
  const abgr = c => (0xff000000 | (c & 255) << 16 | c & 0xff00 | c >> 16) >>> 0, rgb = v => (v & 255) << 16 | v & 0xff00 | v >> 16 & 255;
  function compose(d, f = d.f, out = new Uint32Array(d.w * d.h), only) {
    const col = d.colors.map(abgr), n = d.w * d.h; out.fill(0);
    d.layers.forEach((l, i) => {
      if (!l.show || (only !== undefined && only !== i)) return; const c = d.frames[f].cels[i];
      if (l.alpha >= 1) { for (let k = 0; k < n; k++) if (c[k]) out[k] = col[c[k]]; return; }
      for (let k = 0; k < n; k++) if (c[k]) { const s = col[c[k]], b = out[k], ba = (b >>> 24) / 255, a = l.alpha + ba * (1 - l.alpha), mix = q => Math.round(((s >> q & 255) * l.alpha + (b >> q & 255) * ba * (1 - l.alpha)) / a); out[k] = (Math.round(a * 255) << 24 | mix(16) << 16 | mix(8) << 8 | mix(0)) >>> 0; }
    });
    return out;
  }

  // ---- history: undo and redo without end, plus the film of how the picture grew
  class History {
    constructor(doc, film) { this.now = doc; this.past = []; this.next = []; this.film = film || []; this.cut = []; this.shown = compose(doc); this.size = [doc.w, doc.h]; if (!film) this.film.push({ size: this.size, all: this.shown.slice() }); this.steps = 0; }
    // moving to another frame or layer is not a step
    go(doc) { this.now = doc; }
    push(doc) {
      if (doc === this.now) return; this.past.push(this.now); this.next = []; this.cut = []; this.now = doc; this.steps++;
      const pic = compose(doc), old = this.shown; let step;
      if (doc.w !== this.size[0] || doc.h !== this.size[1]) step = { size: [doc.w, doc.h], was: this.size, all: pic, old };
      else { const i = []; for (let k = 0; k < pic.length; k++) if (pic[k] !== old[k]) i.push(k); step = { i: Uint16Array.from(i), a: Uint32Array.from(i, k => old[k]), b: Uint32Array.from(i, k => pic[k]) }; }
      this.film.push(step); this.shown = pic; this.size = [doc.w, doc.h];
      if (this.past.length * doc.w * doc.h > 9e7) this.past.shift(); // 5000 steps with the biggest canvas, 90000 with 32 × 32
    }
    swap(from, to, films, back) { if (!from.length) return false; to.push(this.now); this.now = from.pop(); const s = films[0].pop(); if (s) { films[1].push(s); if (s.all) { this.shown = (back ? s.old : s.all).slice(); this.size = back ? s.was : s.size; } else { this.shown = this.shown.slice(); s.i.forEach((k, n) => { this.shown[k] = (back ? s.a : s.b)[n]; }); } } return true; }
    undo() { return this.swap(this.past, this.next, [this.film, this.cut], true); }
    redo() { return this.swap(this.next, this.past, [this.cut, this.film], false); }
  }

  // ---- small letters, 5 cells high: one digit per row, its bits are the cells ("2:" in front: 2 cells wide, otherwise 3)
  const FONT = {}; ('A25755 B65656 C34443 D65556 E74647 F74644 G34553 H55755 I72227 J11152 K55655 L44447 M5:hrlhh N4:9db99 O25552 P65644 Q4:699a5 R65655 S34216 T72222 U55557 V55552 W5:hhlla X55255 Y55222 Z71247 075557 126227 261247 361216 455711 574616 634757 771122 875757 975716 ' +
    '!1:11101 ?61202 .1:00001 ,2:00012 :1:01010 -00700 +02720 =07070 /11244 (2:12221 )2:21112 "55000 \'1:11000 #5:avava %51245 *52500 <12421 >42124 ♥5:avve4 ★5:4vea0').split(' ').forEach(s => { const m = s.match(/^(.)(?:(\d):)?(.{5})$/); FONT[m[1]] = [+(m[2] || 3), [...m[3]].map(c => parseInt(c, 32))]; });
  function letters(text, size, c) { // → a piece
    const list = [...text.toUpperCase().normalize('NFD')], cells = []; let x = 0, up = false;
    for (const ch of list) { if (/[\u0300-\u036f]/.test(ch)) { up = true; cells.push([x - 2, -2]); if (ch === '\u0308') cells[cells.length - 1][0]--, cells.push([x - 2, -2]); continue; } if (ch === ' ') { x += 3; continue; } const g = FONT[ch] || FONT['?']; g[1].forEach((row, y) => { for (let k = 0; k < g[0]; k++) if (row >> g[0] - 1 - k & 1) cells.push([x + k, y]); }); x += g[0] + 1; }
    const top = up ? 2 : 0, w = Math.max(1, x - 1) * size, h = (5 + top) * size, px = blank(w, h);
    for (const [a, b] of cells) for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const X = a * size + i; if (X >= 0 && X < w) px[((b + top) * size + j) * w + X] = c; }
    return { x: 0, y: 0, w, h, px };
  }
  return { MAX, MAX_LAYERS, MAX_FRAMES, mod, clamp, hex, int, dice, lab, unlab, lch, hue, strength, far, near, shift, line, shape, tip, clean, mirror, BAYER, stroke, fill, cut, paste, turn, flip, grow, blank, make, cel, setCel, mapCels, colorAt, tidy, recolor, usedColors, addFrame, dropFrame, moveFrame, addLayer, dropLayer, moveLayer, setLayer, mergeDown, resize, whole, abgr, rgb, compose, History, letters };
})();
if (typeof module !== 'undefined') module.exports = PX;
