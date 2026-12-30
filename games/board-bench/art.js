// Everything you see on the board, drawn in code. One unit is the size of a square, so the drawing doesn't care how big the screen is.
'use strict';
if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) { this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };
const TAU = Math.PI * 2, Looks = {};
// ✏️ EDIT: the colors of the wood and of the two players
const PAINT = {
  red: { top: '#ea4b3c', lite: '#ffa596', deep: '#c93526', edge: '#982619' }, blue: { top: '#2e78d8', lite: '#9cc8ff', deep: '#205fb4', edge: '#163f7c' },
  maple: { top: '#edc88e', alt: '#e0b374', line: '#a9743a', edge: '#a06c34' }, birch: { top: '#f7e3bd', alt: '#ecd2a2', line: '#a47a48', edge: '#b98a52' }, walnut: { top: '#94613a', alt: '#805130', line: '#5b371f', edge: '#56341d' },
  green: { top: '#43a06e', alt: '#3a9062', line: '#2a704b', edge: '#205a3b' }, sun: { top: '#ffc637', alt: '#f4b21f', line: '#b97a08', edge: '#b87a0a' }, night: { top: '#33415f', alt: '#2b3751', line: '#8fa2c8', edge: '#1c2538' }, sea: { top: '#3aa3c9', alt: '#3398bd', line: '#7cc9e4', edge: '#1f6b88' }, gold: '#ffd04a',
};
const Draw = {
  box(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); },
  grain(c, x, y, w, h, color, seed = 7, n = 8, r = .1) {   // thin lines like in real wood
    let q = seed * 7919; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647; c.save(); Draw.box(c, x, y, w, h, r); c.clip(); c.strokeStyle = color; c.globalAlpha = .16;
    for (let i = 0; i < n; i++) { const yy = y + h * (i + rnd()) / n, a = (rnd() - .5) * h * .09; c.lineWidth = .015 + rnd() * .045; c.beginPath(); c.moveTo(x - .1, yy); c.bezierCurveTo(x + w * .3, yy + a, x + w * .6, yy - a, x + w + .1, yy + a * .6); c.stroke(); } c.restore();
  },
  slab(c, x, y, w, h, r, p, deep = .22, seed = 3) {   // a flat block of wood with a dark edge below
    c.fillStyle = 'rgba(20,14,8,.16)'; Draw.box(c, x + .04, y + deep + .1, w - .08, h, r); c.fill(); c.fillStyle = p.edge; Draw.box(c, x, y + deep, w, h, r); c.fill(); c.fillStyle = p.top; Draw.box(c, x, y, w, h, r); c.fill(); Draw.grain(c, x, y, w, h, p.line, seed, Math.round(h * 1.4) + 2, r);
    c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = .04; Draw.box(c, x + .05, y + .05, w - .1, h - .1, Math.max(0, r - .05)); c.stroke();
  },
  piece(c, x, y, r, p, { z = 0, s = 1, a = 1, f = 0, back = p, king = false, k = 0 } = {}) {   // a round wooden piece; z: how high it is, f: how far it's turned over (0 to 1), k: which sign (0 dot, 1 ring)
    if (a <= 0 || s <= 0) return; c.save(); c.globalAlpha *= a; const flat = f % 1 ? Math.abs(Math.cos(f * Math.PI)) : 1, up = z * .55, over = f % 2 > .5 && f % 2 < 1.5, t = over ? back : p, u = over ? p : back, sign = over ? 1 - k : k;
    c.fillStyle = `rgba(20,12,4,${.26 / (1 + z)})`; c.beginPath(); c.ellipse(x + z * .12, y + r * .3 + z * .2, r * s * (1 + z * .08), r * s * .96 * Math.max(.25, flat), 0, 0, TAU); c.fill();
    c.translate(x, y - up); c.scale(s, s * Math.max(.08, flat)); c.fillStyle = f % 1 ? u.edge : t.edge; c.beginPath(); c.arc(0, r * .2 / Math.max(.3, flat), r, 0, TAU); c.fill(); c.fillStyle = t.top; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
    c.fillStyle = t.deep; c.beginPath(); c.arc(0, 0, r * .7, 0, TAU); c.fill(); c.fillStyle = t.top; c.beginPath(); c.arc(0, r * .06, r * .64, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = r * .09; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, r * .85, Math.PI * 1.08, Math.PI * 1.42); c.stroke();
    if (king) { c.restore(); c.save(); c.globalAlpha *= a; Draw.crown(c, x, y - up, r * .62 * s); } else if (sign) { c.strokeStyle = t.lite; c.lineWidth = r * .13; c.beginPath(); c.arc(0, r * .04, r * .26, 0, TAU); c.stroke(); } else { c.fillStyle = t.lite; c.beginPath(); c.arc(0, r * .04, r * .25, 0, TAU); c.fill(); }
    c.restore();
  },
  crown(c, x, y, r) { const d = (dy, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x - r, y + r * .62 + dy); c.lineTo(x - r, y - r * .42 + dy); c.lineTo(x - r * .45, y + r * .02 + dy); c.lineTo(x, y - r * .72 + dy); c.lineTo(x + r * .45, y + r * .02 + dy); c.lineTo(x + r, y - r * .42 + dy); c.lineTo(x + r, y + r * .62 + dy); c.closePath(); c.fill(); }; d(r * .2, '#a86c05'); d(0, PAINT.gold); },
  names(c, V, w, h, color, step = 1) {   // small letters and numbers at the edge
    c.fillStyle = color; c.font = '600 .27px Rubik, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const [x0, y0] = V.at(0);
    for (let i = 0; i < w; i += step) c.fillText('ABCDEFGHJKLMN'[i], x0 + i, V.h - .43); for (let i = 0; i < h; i += step) c.fillText(h - i, .21, y0 + i);
  },
};

// ---------- How each game looks. w, h: size in units · at(i): the middle of square i · base: what lies below the pieces · front: what lies above them ----------
const tray = p => ({ w: 8.84, h: 9.1, at: i => [.92 + i % 8, .92 + (i >> 3)], r: .4, turns: true, shape(c, i, g = 0) { const [x, y] = this.at(i); Draw.box(c, x - .47 - g, y - .47 - g, .94 + 2 * g, .94 + 2 * g, .12); }, ...p });
const discs = s => { const o = []; for (let i = 0; i < s.b.length; i++) if (s.b[i]) o.push({ c: i, o: s.b[i] - 1 }); return o; };
const holes = (V, n, r) => c => { for (let i = 0; i < n; i++) { const [x, y] = V.at(i); c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU, true); } };
function plate(c, V, n, x, y, w, h, r, p, seed) {   // a front with round holes in it
  const cut = holes(V, n, .41); c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); cut(c); c.fillStyle = p.top; c.fill('evenodd'); c.clip('evenodd'); Draw.grain(c, x, y, w, h, p.line, seed, 12, r); c.restore();
  c.lineWidth = .06; for (let i = 0; i < n; i++) { const [a, b] = V.at(i); c.strokeStyle = 'rgba(60,30,5,.38)'; c.beginPath(); c.arc(a, b, .43, Math.PI * .95, Math.PI * 2.05); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.arc(a, b, .44, Math.PI * .1, Math.PI * .9); c.stroke(); }
  c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = .05; Draw.box(c, x + .06, y + .06, w - .12, h - .12, r - .05); c.stroke();
}
Looks.four = {
  w: 7.7, h: 7.85, r: .43, top: .5, at: i => [.85 + i % 7, 1.55 + (i / 7 | 0)], items: discs, keys: () => range(7), drop: true,
  base(c) { for (const x of [.35, 6.15]) Draw.slab(c, x, 7.05, 1.2, .42, .16, PAINT.walnut, .16, 5); c.fillStyle = PAINT.maple.edge; Draw.box(c, .2, 1.13, 7.3, 6.2, .5); c.fill(); c.fillStyle = '#6b4322'; Draw.box(c, .3, 1.05, 7.1, 6, .45); c.fill(); },
  front(c) { plate(c, this, 42, .2, .93, 7.3, 6.2, .5, PAINT.maple, 11); },
  acts(B, s0, m, s1) { B.fall({ c: s1.at, o: s0.t }, this.top, 0); },
};
Looks.tumble = {
  w: 8.1, h: 8.95, r: .43, top: .52, at: i => [1.05 + i % 7, 1.75 + (i / 7 | 0)], items: discs, keys: () => range(7), drop: true, mid: [4.05, 4.75],
  floor(c) { Draw.slab(c, 1.5, 8.2, 5.1, .4, .18, PAINT.walnut, .16, 5); for (const x of [2.3, 5]) { c.fillStyle = PAINT.walnut.alt; Draw.box(c, x, 7.7, .8, .7, .1); c.fill(); } },
  base(c) { c.fillStyle = PAINT.sun.edge; Draw.box(c, .25, 1.12, 7.6, 7.4, 1.25); c.fill(); c.fillStyle = '#7a4b12'; Draw.box(c, .4, 1.1, 7.3, 7.3, 1.1); c.fill(); },
  front(c) { plate(c, this, 49, .25, .95, 7.6, 7.6, 1.25, PAINT.sun, 17); for (const [x, y] of [[.72, 1.42], [7.38, 1.42], [.72, 8.08], [7.38, 8.08]]) { c.fillStyle = PAINT.sun.edge; c.beginPath(); c.arc(x, y + .03, .15, 0, TAU); c.fill(); c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(x, y - .01, .12, 0, TAU); c.fill(); } },
  acts(B, s0, m, s1) {
    if (m < 7) return B.fall({ c: s1.at, o: s0.t }, this.top, 0); const { way } = Games.tumble.tilt(s0.b, m > 7);
    B.spin(m > 7 ? 1 : -1, 620, () => { for (const it of B.items) { const [x, y] = this.at(way[it.c][0]); it.x = x; it.y = y; } }); for (const it of B.items.slice()) if (way[it.c]) B.dropTo(it, this.at(way[it.c][1])[1], 640, way[it.c][1]);
  },
};
Looks.checkers = tray({
  items: s => discs(s).map(x => ({ ...x, o: x.o & 1, king: x.o > 1 })),
  base(c, B) { Draw.slab(c, .1, .1, 8.64, 8.64, .3, PAINT.walnut, .24); for (let i = 0; i < 64; i++) { const [x, y] = this.at(i), dark = (i >> 3) + (i & 7) & 1; c.fillStyle = dark ? '#b98350' : '#f6e0b4'; c.fillRect(x - .5, y - .5, 1.01, 1.01); Draw.grain(c, x - .5, y - .5, 1, 1, dark ? '#5b371f' : '#b98a52', i + 3, 3, 0); } c.strokeStyle = PAINT.walnut.line; c.lineWidth = .05; c.strokeRect(.42, .42, 8, 8); B.names(c, 8, 8, '#f0d3a4'); },
  acts(B, s0, m, s1) {
    const it = B.on(m.p[0]), fly = m.x.length; let t = 0; m.p.slice(1).forEach((to, k) => { const [x0, y0] = this.at(k ? m.p[k] : m.p[0]), [x, y] = this.at(to), ms = 150 + Math.hypot(x - x0, y - y0) * (fly ? 55 : 35); B.slide(it, to, t, ms, fly ? .9 : .12, !fly); if (fly) B.gone(m.x[k], t + ms * .55); t += ms + 40; }); it.c = m.p[m.p.length - 1];
    if (!it.king && s1.b[it.c] > 2) B.at(t, () => { it.king = true; Sound.crown(); });
  },
});
Looks.reversi = tray({
  turns: false, items: discs,
  base(c, B) { Draw.slab(c, .1, .1, 8.64, 8.64, .3, PAINT.walnut, .24); c.fillStyle = PAINT.green.top; c.fillRect(.42, .42, 8, 8); Draw.grain(c, .42, .42, 8, 8, '#0d3d24', 23, 16, 0); for (let i = 0; i < 64; i++) { const [x, y] = this.at(i); c.fillStyle = 'rgba(255,255,255,.07)'; Draw.box(c, x - .45, y - .45, .9, .9, .1); c.fill(); } c.strokeStyle = PAINT.green.line; c.lineWidth = .045; for (let k = 0; k <= 8; k++) { c.beginPath(); c.moveTo(.42 + k, .42); c.lineTo(.42 + k, 8.42); c.moveTo(.42, .42 + k); c.lineTo(8.42, .42 + k); c.stroke(); } B.names(c, 8, 8, '#f0d3a4'); },
  acts(B, s0, m) { B.put({ c: m, o: s0.t }, 0); const [x, y] = this.at(m); for (const i of Games.reversi.turned(s0.b, m, s0.t + 1)) { const [a, b] = this.at(i); B.flip(B.on(i), 120 + 75 * Math.max(Math.abs(a - x), Math.abs(b - y))); } },
});
Looks.five = {
  w: 11.94, h: 12.2, r: .43, at: i => [.97 + i % 11, .97 + (i / 11 | 0)], items: discs, cross: true, small: true,
  base(c, B) { Draw.slab(c, .1, .1, 11.74, 11.74, .35, PAINT.birch, .24, 9); c.strokeStyle = PAINT.birch.line; c.lineWidth = .045; c.lineCap = 'square'; for (let k = 0; k < 11; k++) { c.beginPath(); c.moveTo(.97 + k, .97); c.lineTo(.97 + k, 10.97); c.moveTo(.97, .97 + k); c.lineTo(10.97, .97 + k); c.stroke(); } c.fillStyle = PAINT.birch.line; for (const i of [24, 30, 60, 90, 96]) { const [x, y] = this.at(i); c.beginPath(); c.arc(x, y, .1, 0, TAU); c.fill(); } B.names(c, 11, 11, '#8a6233'); },
  acts(B, s0, m) { B.put({ c: m, o: s0.t }, 0); },
};

// ---------- Sounds of wood ----------
const Sound = {
  knock(p = 1, d = 0, v = 1) { GS.tone(430 * p, .06, 'triangle', .17 * v, d, 150 * p); GS.tone(1500 * p, .018, 'square', .022 * v, d, 600); }, slide(d = 0) { GS.tone(150, .13, 'sawtooth', .018, d, 260); }, flip(k = 0, d = 0) { GS.tone(560 + k * 45, .045, 'triangle', .09, d, 880 + k * 45); },
  take(d = 0) { GS.tone(300, .09, 'triangle', .15, d, 90); GS.tone(900, .05, 'square', .025, d, 200); }, crown() { [660, 880, 1175].forEach((f, i) => GS.tone(f, .12, 'triangle', .1, i * .07)); }, creak(d = 0) { GS.tone(120, .5, 'sawtooth', .02, d, 190); }, seed(k, d = 0) { GS.tone(720 + k * 38, .04, 'triangle', .1, d, 420 + k * 30); }, splash(d = 0) { GS.tone(520, .22, 'sine', .08, d, 160); }, boom(d = 0) { GS.tone(190, .3, 'sawtooth', .07, d, 45); GS.tone(90, .35, 'triangle', .16, d, 40); }, line(d = 0) { GS.tone(300, .07, 'triangle', .13, d, 520); },
};

// ---------- One board on one canvas: draws, moves the pieces, knows which square is under the finger ----------
function Board(cv) {
  const c = cv.getContext('2d'), B = { items: [], swap: 0, ui: {}, V: null }; let W = 0, H = 0, d = 1, px = 1, ox = 0, oy = 0, layers = {}, run = [], raf = 0, done = null, angle = 0, clock = 0, turned = false;
  const ease = t => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t), calm = () => GS.calm(), hue = o => PAINT[o ^ B.swap ? 'blue' : 'red'];
  B.hue = hue; B.names = (x, w, h, col) => { if (px > 25) Draw.names(x, B.V, w, h, col); }; B.on = i => B.items.find(x => x.c === i);
  B.set = (V, s, { swap = 0, turn = false } = {}) => { B.stop(); const base = V; turned = turn && V.turns; B.V = turned ? Object.assign(Object.create(base), { at: i => { const [x, y] = base.at(i); return [base.w - x, (base.mirror || base.w) - y]; } }) : V; B.swap = swap; B.s = s; B.ui = {}; B.size(true); B.show(s); };
  B.show = s => { B.s = s; B.items = B.V.items(s).map(it => { const [x, y] = it.x === undefined ? B.V.at(it.c) : [it.x, it.y]; return { x, y, z: 0, s: 1, a: 1, f: 0, ...it, x, y }; }); draw(); };
  const layer = fn => { if (!fn) return null; const l = document.createElement('canvas'); l.width = cv.width; l.height = cv.height; const x = l.getContext('2d'); x.setTransform(d * px, 0, 0, d * px, d * ox, d * oy); fn.call(B.V, x, B); return l; };
  B.size = force => { const w = cv.clientWidth, h = cv.clientHeight, dd = Math.min(2, window.devicePixelRatio || 1); if (!w || !h || !B.V || (!force && w === W && h === H && dd === d)) return; W = w; H = h; d = dd; cv.width = Math.round(W * d); cv.height = Math.round(H * d); px = Math.min(W / B.V.w, H / B.V.h); ox = (W - B.V.w * px) / 2; oy = (H - B.V.h * px) / 2; B.px = px; layers = { floor: layer(B.V.floor), base: layer(B.V.base), front: layer(B.V.front) }; draw(); };
  const units = () => c.setTransform(d * px, 0, 0, d * px, d * ox, d * oy), stick = l => { if (l) { c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(l, 0, 0); } };
  function draw() {
    if (!B.V || !W) return; if (B.ui.tilt) angle = B.ui.tilt; const V = B.V, ui = B.ui, t = calm() ? 0 : clock; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); stick(layers.floor);
    c.save(); const turnTo = () => { if (angle) { const [x, y] = V.mid, k = 1 / (Math.abs(Math.cos(angle)) + Math.abs(Math.sin(angle)) * .92); units(); c.translate(x, y); c.rotate(angle); c.scale(k, k); c.translate(-x, -y); } else units(); }, paste = l => { if (!l) return; if (angle) { turnTo(); c.drawImage(l, -ox / px, -oy / px, W / px, H / px); } else stick(l); };
    paste(layers.base); turnTo(); (V.under || Marks.under).call(V, c, B, t); for (const it of B.items.slice().sort((a, b) => a.z - b.z || a.y - b.y)) (V.item || Marks.item).call(V, c, it, B); paste(layers.front); turnTo(); if (V.labels) V.labels(c, B); Marks.over(c, B, t); c.restore();
  }
  B.draw = draw; B.busy = () => run.length > 0;
  const needs = () => run.length || B.ui.hint || (B.ui.win && !calm()); let before = 0;
  function frame(now) { raf = 0; const dt = Math.min(50, now - before || 16); before = now; clock += dt; for (const r of run) { r.t += dt; if (r.t < 0) continue; const p = Math.min(1, r.t / r.ms); r.f(p); if (p >= 1) r.over = true; } run = run.filter(r => !r.over); draw(); if (!run.length && done) { const f = done; done = null; f(); } if (needs()) wake(); }
  const wake = () => { if (!raf) { before = performance.now(); raf = requestAnimationFrame(frame); } }; B.wake = wake;
  const add = (delay, ms, f) => { const k = calm() ? .35 : 1; run.push({ t: -delay * k, ms: Math.max(1, ms * k), f }); wake(); }, sec = t => t / 1000 * (calm() ? .35 : 1);
  B.at = (delay, f) => add(delay, 1, f);
  const make = it => { const [x, y] = B.V.at(it.c); const o = { x, y, z: 0, s: 1, a: 0, f: 0, ...it }; B.items.push(o); return o; };
  B.put = (it, t = 0) => { const o = make(it); add(t, 170, p => { o.a = Math.min(1, p * 3); o.z = 1.3 * (1 - p * p); if (p >= 1) o.z = 0; }); add(t + 170, 90, p => { o.s = 1 + .07 * Math.sin(p * Math.PI); }); Sound.knock(.9 + (it.c % 7) * .03, sec(t + 150)); return o; };
  B.dropTo = (it, y, t, k = 0) => { let from = null; const run1 = p => { if (from === null) from = it.y; const l = y - from, q = p < .72 ? (p / .72) ** 2 : 1 - .09 * Math.sin((p - .72) / .28 * Math.PI) * (l > .5 ? 1 : 0); it.y = from + l * q; if (p >= 1) it.y = y; }; const [, y0] = it.a ? [0, it.y] : [0, B.V.top], ms = 170 + 150 * Math.sqrt(Math.max(.2, Math.abs(y - y0))); add(t, ms, run1); Sound.knock(1.25 - (y / B.V.h) * .5, sec(t + ms * .72), Math.abs(y - y0) < .2 ? 0 : .9); return ms; };
  B.fall = (it, y0, t) => { const o = make(it), y = o.y; o.y = y0; o.a = 1; B.dropTo(o, y, t); return o; };
  B.slide = (it, to, t, ms, hop = 0, quiet = false) => { const [x, y] = B.V.at(to); let a = null; add(t, ms, p => { if (!a) { a = [it.x, it.y]; it.top = 1; } const q = ease(p); it.x = a[0] + (x - a[0]) * q; it.y = a[1] + (y - a[1]) * q; it.z = hop * Math.sin(p * Math.PI) + (p < 1 ? .02 : 0); }); if (quiet) Sound.slide(sec(t)); Sound.knock(1.05, sec(t + ms * .92)); };
  B.gone = (i, t) => { const it = typeof i === 'object' ? i : B.on(i); if (!it) return; add(t, 230, p => { it.z = 1.6 * p; it.s = 1 - p * .5; it.a = 1 - p; if (p >= 1) B.items = B.items.filter(x => x !== it); }); Sound.take(sec(t)); };
  B.flip = (it, t) => { const o = it.o; let k = B.flips = (B.flips || 0) + 1; add(t, 330, p => { it.f = p; it.z = .8 * Math.sin(p * Math.PI); if (p >= 1) { it.f = 0; it.z = 0; it.o = 1 - o; } }); Sound.flip(k % 14, sec(t + 160)); };
  B.spin = (dir, ms, then) => { if (calm()) { B.at(0, then); return; } add(0, ms, p => { angle = dir * Math.PI / 2 * ease(p); if (p >= 1) { angle = 0; then(); } }); Sound.creak(); };
  B.add = add; B.sec = sec; B.make = make;
  B.play = (s0, m, s1, then) => { B.stop(); if (B.s !== s0) B.show(s0); B.flips = 0; B.s = s1; done = () => { B.show(s1); if (then) then(); }; B.V.acts(B, s0, m, s1); if (!run.length) add(0, 1, () => {}); };
  B.stop = () => { run = []; angle = 0; const f = done; done = null; if (f) f(); };   // (jumps to the end of a move that is still running)
  B.hit = (x, y, reach = .8) => { const r = cv.getBoundingClientRect(), u = (x - r.left - ox) / px, v = (y - r.top - oy) / px; if (B.V.hit) return B.V.hit(u, v, B); let best = -1, bd = reach; const n = B.V.n || B.s.b.length; for (let i = 0; i < n; i++) { const [a, b] = B.V.at(i), q = B.V.drop ? Math.abs(a - u) : Math.hypot(a - u, b - v); if (q < bd) { bd = q; best = i; } } return best; };
  B.where = i => { const [x, y] = B.V.at(i); return [ox + x * px, oy + y * px]; }; B.toUnits = (x, y) => { const r = cv.getBoundingClientRect(); return [(x - r.left - ox) / px, (y - r.top - oy) / px]; };
  return B;
}
// ---------- Marks: possible moves, the last move, hints, the keyboard cursor, the winning line ----------
const Marks = {
  shape(c, V, i, g = 0) { if (V.shape) return V.shape(c, i, g); const [x, y] = V.at(i); c.beginPath(); c.arc(x, y, .46 + g, 0, TAU); },
  under(c, B) { const { V, ui } = B; for (const i of ui.last || []) if (!V.drop) { Marks.shape(c, V, i, .02); c.fillStyle = 'rgba(255,214,74,.5)'; c.fill(); } for (const i of ui.must || []) { Marks.shape(c, V, i, .02); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill(); } },
  item(c, it, B) { const lift = B.ui.sel === it.c && !it.top ? .32 : 0; Draw.piece(c, it.x, it.y, this.r * (this.scale || 1), B.hue(it.o), { ...it, z: it.z + lift, back: B.hue(1 - it.o), k: it.o ^ B.swap }); },
  over(c, B, t) {
    const { V, ui, s } = B, own = B.hue(s.t);
    for (const i of ui.dots || []) { const [x, y] = V.at(i); c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(x, y, V.dot || .17, 0, TAU); c.fill(); c.fillStyle = own.top; c.beginPath(); c.arc(x, y, (V.dot || .17) - .05, 0, TAU); c.fill(); }
    for (const i of ui.take || []) { Marks.shape(c, V, i, .05); c.strokeStyle = '#fff'; c.lineWidth = .16; c.stroke(); c.strokeStyle = '#1b1f2e'; c.lineWidth = .09; c.setLineDash([.2, .16]); c.stroke(); c.setLineDash([]); }
    if (ui.last && V.front && V.drop) for (const i of ui.last) { const [x, y] = V.at(i); c.strokeStyle = PAINT.gold; c.lineWidth = .08; c.beginPath(); c.arc(x, y, .43, 0, TAU); c.stroke(); }
    if (ui.aim >= 0 && ui.aim !== null) { const [x, y] = V.at(ui.aim); if (V.cross && ui.finger) { c.strokeStyle = own.top; c.globalAlpha = .5; c.lineWidth = .07; c.beginPath(); c.moveTo(x, .5); c.lineTo(x, V.h - .8); c.moveTo(.5, y); c.lineTo(V.w - .5, y); c.stroke(); c.globalAlpha = 1; } if (V.ghost) V.ghost(c, ui.aim, B); else { if (V.drop) Draw.piece(c, x, V.top, V.r, own, { k: s.t ^ B.swap }); c.globalAlpha = .55; Draw.piece(c, x, y, V.r, own, { k: s.t ^ B.swap }); c.globalAlpha = 1; } }
    if (ui.win) ui.win.forEach((i, k) => { Marks.shape(c, V, i, .02 + .03 * Math.sin(t / 160 - k)); c.strokeStyle = '#fff'; c.lineWidth = .16; c.stroke(); c.strokeStyle = PAINT.gold; c.lineWidth = .09; c.stroke(); });
    if (ui.hint) { const g = .04 + .05 * Math.sin(t / 170); const l = ui.hint; if (l.length > 1) { c.strokeStyle = PAINT.gold; c.lineWidth = .13; c.lineCap = 'round'; c.setLineDash([.02, .22]); c.beginPath(); l.forEach((i, k) => { const [x, y] = V.at(i); if (k) c.lineTo(x, y); else c.moveTo(x, y); }); c.stroke(); c.setLineDash([]); } for (const i of l) { Marks.shape(c, V, i, g); c.strokeStyle = 'rgba(60,30,0,.55)'; c.lineWidth = .17; c.stroke(); c.strokeStyle = PAINT.gold; c.lineWidth = .1; c.stroke(); } }
    if (ui.cursor >= 0 && ui.cursor !== null) { Marks.shape(c, V, ui.cursor, .04); c.strokeStyle = '#fff'; c.lineWidth = .15; c.stroke(); c.strokeStyle = '#1b1f2e'; c.lineWidth = .07; c.stroke(); }
  },
};
