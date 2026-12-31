// The film of a shot (what run.js wrote down) and the painter that draws any moment of it, from any camera.
'use strict';
const Film = (() => {
  const E = window.ImpactEngine, V = window.Vehicles;
  const APPROACH = 0.95;   // ✏️ EDIT: seconds the shell takes to fly in before it hits
  // ✏️ EDIT: colors of the materials. Shells are warm, armor is cool.
  const COLORS = { rha: '#7d8dab', hhs: '#9fb1cf', cast: '#6b7890', mild: '#8d96a8', shot: '#e2703a', iron: '#5c6377', cap: '#b4492b', alu: '#c3cfe2', ti: '#a7b0cc', wha: '#6a55d8', wc: '#6a55d8', du: '#3f9a63', cu: '#f08c3a', au: '#f2c230', pu: '#58c07a', os: '#5d86c9', lead: '#8a86a8',
    al2o3: '#f4ecd6', sic: '#62748a', b4c: '#4a5870', diamond: '#aeeaf5', glass: '#a5dcf0', aramid: '#e9c557', uhmwpe: '#dde8f2', poly: '#bfe3f2', rubber: '#43465a', grp: '#9cc487', concrete: '#b9b3a6', brick: '#c4694a', sand: '#e6cd90', wood: '#c08d55', oak: '#a06d3e', stone: '#a8a49b', ice: '#bde7fb', pykrete: '#cde0dc', water: '#5aa9ee', era: '#f0643f', fill: '#ffd34d', motor: '#aab3c6' };
  const rgb = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)], mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
  const GLOW = [rgb('#ff6a1f'), rgb('#ffc53a'), rgb('#fff6d0')], pack = c => (255 << 24 | Math.max(0, Math.min(255, c[2])) << 16 | Math.max(0, Math.min(255, c[1])) << 8 | Math.max(0, Math.min(255, c[0]))) >>> 0;
  let LUT = null, LUTD = null, FAST = null;
  function luts() {   // every color a particle can have, worked out once: material, heat, how broken, on the outside or not, and a bit of variety
    LUT = new Uint32Array(E.MAT_KEYS.length << 10); LUTD = new Uint32Array(LUT.length); FAST = new Uint32Array(64);
    E.MAT_KEYS.forEach((k, m) => {
      const base = rgb(COLORS[k] || E.MATERIALS[k].color);
      for (let z = 0; z < 128; z++) for (let e = 0; e < 2; e++) for (let v = 0; v < 4; v++) {
        const heat = z & 15, br = z >> 4; let c = mix(base, [18, 22, 40], (e ? 0.26 : 0) + br * 0.035 + v * 0.035);
        if (heat > 1) { const g = (heat - 1) / 14; c = mix(c, g < 0.5 ? mix(GLOW[0], GLOW[1], g * 2) : mix(GLOW[1], GLOW[2], g * 2 - 1), Math.min(1, 0.25 + g * 1.5)); }
        const i = m << 10 | z << 3 | e << 2 | v; LUT[i] = pack(c); LUTD[i] = pack(mix(c, [18, 22, 40], 0.24));
      }
    });
    for (let i = 0; i < 64; i++) { const g = i / 63; FAST[i] = pack(g < 0.5 ? mix(rgb('#4a63c8'), rgb('#2fc4a4'), g * 2) : mix(rgb('#2fc4a4'), rgb('#ffd34d'), g * 2 - 1)); }
  }
  const seg = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

  class Reel {
    constructor(job) { this.job = job; this.frames = []; this.keys = []; this.k = -1; this.done = null; this.P = window.ArmorRun.projOf(job.proj); this.v = job.v || this.P.v; this.measureUp(); }
    measureUp() {   // the sizes the camera needs
      const J = this.job;
      if (J.veh) { this.veh = window.ArmorRun.vehOf(J.veh); this.vbox = V.bbox(this.veh, true); this.path = 0; const F = V.frameFor({ from: J.from, tilt: J.tilt || 0, at: J.at }); this.flip = [F.c, F.s]; this.xEnd = 0; return; }
      const last = J.plates[J.plates.length - 1], cos = p => Math.max(0.2, Math.cos(p.ang * Math.PI / 180));
      this.xEnd = (last.x || 0) + E.plateThickness(last) / cos(last); this.path = J.plates.reduce((t, p) => t + E.plateThickness(p) / cos(p), 0);
    }
    base(f) {
      const cap = f.n + 9000; this.f = f; this.q = f.q; this.h = f.h; this.n0 = this.n = f.n; this.cap = cap; this.L = f.L || 100;
      this.X = new Int16Array(cap); this.Y = new Int16Array(cap); this.Z = new Uint8Array(cap); this.mat = new Uint8Array(cap); this.kind = new Uint8Array(cap);
      this.DX = new Float32Array(cap); this.DY = new Float32Array(cap); this.SP = new Uint8Array(cap);
      this.X.set(f.X); this.Y.set(f.Y); this.Z.set(f.Z); this.mat.set(f.mat); this.kind.set(f.kind); this.k = -1; this.keys = [this.save()]; return this;
    }
    save() { return { k: this.k, n: this.n, X: this.X.slice(0, this.n), Y: this.Y.slice(0, this.n), Z: this.Z.slice(0, this.n) }; }
    grow(n) { if (n <= this.cap) return; this.cap = n + 6000; for (const a of ['X', 'Y', 'Z', 'mat', 'kind', 'DX', 'DY', 'SP']) { const b = new this[a].constructor(this.cap); b.set(this[a]); this[a] = b; } }
    add(frames) { for (const f of frames) { this.grow(f.n); if (f.mat) { const a = f.n - f.mat.length; this.mat.set(f.mat, a); this.kind.fill(1, a, f.n); } this.frames.push(f); } }
    get end() { return this.frames.length ? this.frames[this.frames.length - 1].p : 0; }
    at(p) { let a = 0, b = this.frames.length; while (a < b) { const m = (a + b) >> 1; if (this.frames[m].p <= p) a = m + 1; else b = m; } return a - 1; }
    seek(p) {   // put every particle where it is at this moment (between two pictures it slides)
      const k = this.at(p), F = this.frames;
      if (k < this.k) { let s = this.keys[0]; for (const c of this.keys) if (c.k <= k && c.k > s.k) s = c; this.X.set(s.X); this.Y.set(s.Y); this.Z.set(s.Z); this.n = s.n; this.k = s.k; }
      while (this.k < k) {
        const f = F[++this.k], { ids, xy, z } = f; this.n = f.n;
        for (let j = 0; j < ids.length; j++) { const i = ids[j]; this.X[i] = xy[2 * j]; this.Y[i] = xy[2 * j + 1]; this.Z[i] = z[j]; }
        if (this.k % 24 === 23 && !this.keys.some(c => c.k === this.k)) this.keys.push(this.save());
      }
      const { X, Y, DX, DY, SP } = this, n = this.n; for (let i = 0; i < n; i++) { DX[i] = X[i]; DY[i] = Y[i]; }
      SP.fill(0, 0, n); const g = F[k + 1];
      if (g && p >= 0) {
        const p0 = k < 0 ? 0 : F[k].p, u = Math.min(1, Math.max(0, (p - p0) / (g.p - p0))), jump = 40 * this.h / this.q, v = this.q / Math.max(0.5, g.t - (k < 0 ? 0 : F[k].t)) * 32;
        for (let j = 0; j < g.ids.length; j++) { const i = g.ids[j]; if (i >= n) break; const dx = g.xy[2 * j] - X[i], dy = g.xy[2 * j + 1] - Y[i], d = Math.abs(dx) + Math.abs(dy); if (d < jump) { DX[i] += dx * u; DY[i] += dy * u; } SP[i] = Math.min(63, d * v); }
      }
      this.cur = k < 0 ? null : F[k]; this.p = p;
      this.off = 0; if (p < 0) { const u = -p / APPROACH, slow = this.v / 1000 * this.f.dtF * 30 * APPROACH; this.off = -(u * u * (this.veh ? 2600 : this.start()) + u * slow); }
      return this;
    }
    cam(p, asp) {   // the camera by itself: wide while it flies in, close at the hit, a bit wider at the end. asp: height / width of the picture
      if (this.veh) { const a = V.bbox(this.veh, false), full = this.vbox, b = asp > 0.7 ? [Math.max(full[0], a[0] - 700), full[1], full[2] - 350, full[3]] : full, all = { x: (b[0] + b[1]) / 2, y: (b[2] + b[3]) / 2, w: Math.max((b[1] - b[0]) * 1.06, (b[3] - b[2]) * 1.16 / asp) }, h = this.job.at, near = { x: h[0] + (this.job.from === 'rear' ? -300 : 300), y: h[1], w: 1500 }, out = this.cue ? seg(this.cue, this.cue + 0.7, p) : 0, k = seg(-0.8, 0, p) * (1 - out); return { x: all.x + (near.x - all.x) * k, y: all.y + (near.y - all.y) * k, w: all.w + (near.w - all.w) * k }; }
      const L = Math.min(this.L, 1100), r = this.sizeY || (this.sizeY = E.makeShape(this.P.d).r * 2), T = this.xEnd;
      const back = L * 1.06 + this.start() + this.v / 1000 * this.f.dtF * 30 * APPROACH, a = { x: (T * 1.12 - back) / 2, w: Math.max((T * 1.12 + back) * 1.04, r * 3.4 / asp) }, b = { x: T * 0.42, w: Math.max(T * 1.9, r * 4.2, r * 3.4 / asp, L * 0.55) }, c = { x: T * 0.75, w: b.w * 1.4 };
      const k = seg(-0.6, 0.6, p), m = this.cue ? seg(this.cue - 0.5, this.cue + 0.6, p) : 0; let x = a.x + (b.x - a.x) * k, w = a.w + (b.w - a.w) * k; x += (c.x - x) * m; w += (c.w - w) * m;
      return { x, y: 0, w };
    }
  }

  Reel.prototype.start = function () { return Math.min(this.L, 1100) * 0.3 + 0.7 * (this.sizeY || (this.sizeY = E.makeShape(this.P.d).r * 2)); };   // how far away it waits: near enough to see it

  // ---------- the painter ----------
  const pc = document.createElement('canvas'), px = pc.getContext('2d', { willReadFrequently: true }); let img = null, buf = null;
  function particles(r, W, H, cam, s, view) {   // squares straight into the pixels: quick even with thousands of them
    if (!LUT) luts();
    if (!img || img.width !== W || img.height !== H) { pc.width = W; pc.height = H; img = px.createImageData(W, H); buf = new Uint32Array(img.data.buffer); } else buf.fill(0);
    const { DX, DY, Z, mat, kind, SP, q, n } = r, S = Math.max(1, Math.ceil(r.h * s * 1.03)), hs = S / 2, k = q * s, ox = W / 2 - cam.x * s - hs, oy = H / 2 + cam.y * s - hs, off = r.off * s, dk = S > 6 ? S - Math.max(1, Math.round(S * 0.16)) : S, fl = r.flip || [1, 0];
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) {
      const kd = kind[i]; if ((kd & 1) !== pass) continue;
      const z = Z[i]; if (!(z & 128)) continue;
      let x = DX[i] * k + ox, y = oy - DY[i] * k; if (off && pass) { x += off * fl[0]; y -= off * fl[1]; }
      x = Math.round(x); y = Math.round(y); if (x >= W || y >= H || x + S <= 0 || y + S <= 0) continue;
      const c = mat[i] << 10 | (z & 127) << 3 | (kd & 2) << 1 | (i * 7 & 3), a = view === 'speed' ? FAST[SP[i]] : view === 'plain' ? LUT[c & ~(15 << 3)] : LUT[c], d = view === 'speed' ? a : LUTD[c], x0 = x < 0 ? 0 : x, x1 = x + S > W ? W : x + S, y1 = y + S > H ? H : y + S;
      for (let yy = y < 0 ? 0 : y; yy < y1; yy++) { const col = yy - y >= dk ? d : a; for (let o = yy * W + x0, e = yy * W + x1; o < e; o++) buf[o] = col; }
    }
    px.putImageData(img, 0, 0); return pc;
  }
  let C = {};   // the page's colors, read again when the theme changes
  const colors = () => { const cs = getComputedStyle(document.documentElement), g = k => cs.getPropertyValue(k).trim(); C = { bg: g('--surface-2'), line: g('--border'), text: g('--text'), muted: g('--muted'), accent: g('--accent'), soft: g('--accent-soft'), on: g('--on-accent'), surface: g('--surface'), gold: g('--gold'), rim: g('--rim'), good: g('--good'), bad: g('--bad'), warn: g('--warn') }; };
  function grid(c, w, h, cam, s) {
    c.fillStyle = C.bg; c.fillRect(0, 0, w, h);
    let step = 10; while (step * s < 34) step *= step.toString()[0] === '2' ? 2.5 : 2;
    c.strokeStyle = C.line; c.lineWidth = 1; c.beginPath();
    for (let x = Math.ceil((cam.x - w / 2 / s) / step) * step; (x - cam.x) * s < w / 2; x += step) { const X = Math.round(w / 2 + (x - cam.x) * s) + 0.5; c.moveTo(X, 0); c.lineTo(X, h); }
    for (let y = Math.ceil((cam.y - h / 2 / s) / step) * step; (y - cam.y) * s < h / 2; y += step) { const Y = Math.round(h / 2 - (y - cam.y) * s) + 0.5; c.moveTo(0, Y); c.lineTo(w, Y); }
    c.stroke(); return step;
  }
  function tag(c, x, y, text, bg, fg, size = 13, align = 'center') {   // a small label on its own block
    c.font = `600 ${size}px Rubik, "Site Icons", sans-serif`; const w = c.measureText(text).width + size, l = align === 'left' ? x : align === 'right' ? x - w : x - w / 2;
    c.fillStyle = bg; c.beginPath(); c.roundRect(l, y - size * 0.85, w, size * 1.7, size * 0.45); c.fill(); c.fillStyle = fg; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(text, l + size / 2, y + size * 0.06); return w;
  }
  function boom(c, X, Y, R, u) {   // a burst made of blocks
    if (window.GS && GS.calm()) { c.globalAlpha = 0.35 * (1 - u); c.fillStyle = '#ffc53a'; c.beginPath(); c.arc(X, Y, R * 0.7, 0, 7); c.fill(); c.globalAlpha = 1; return; }
    for (let k = 0; k < 16; k++) { const a = k * 2.4 + 0.3, d = R * (0.2 + 0.8 * Math.sqrt(u)) * (0.45 + (k * 37 % 11) / 18), z = R * (0.34 - 0.3 * u) * (0.6 + (k * 13 % 7) / 9); c.globalAlpha = 1 - u; c.fillStyle = ['#ff6a1f', '#ffc53a', '#fff0b8'][k % 3]; c.fillRect(X + Math.cos(a) * d - z / 2, Y - Math.sin(a) * d - z / 2, z, z); }
    c.globalAlpha = 1;
  }
  // Paints one moment into a part of a canvas (x, y, w, h in CSS pixels). o: { cam, view, marks, label }
  function paint(c, r, p, x, y, w, h, dpr, o = {}) {
    if (!C.bg) colors();
    r.seek(p); const cam = o.cam || r.cam(p, h / w), s = w / cam.w; r.now = { cam, s, x, y, w, h };
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y);
    const step = grid(c, w, h, cam, s), sx = X => w / 2 + (X - cam.x) * s, sy = Y => h / 2 - (Y - cam.y) * s;
    if (r.veh && window.TankArt) TankArt.behind(c, r, sx, sy, s, C, p);
    if (!r.veh && o.marks !== false && r.job.plates.length) line(c, r, p, sx, sy, s, w, h, o);
    const pic = particles(r, Math.round(w * dpr), Math.round(h * dpr), cam, s * dpr, o.view); c.drawImage(pic, 0, 0, w, h);
    if (r.veh && window.TankArt) TankArt.front(c, r, sx, sy, s, C, p, o);
    for (let k = Math.max(0, r.k - 14); k <= r.k; k++) for (const e of r.frames[k].ev || []) { const u = (p - r.frames[k].p) / 0.42; if (e.k !== 'scab' && u < 1 && u >= 0) boom(c, sx(e.x), sy(e.y), Math.min(Math.max(26, e.r * s), w * 0.4), u); }
    if (!r.veh && o.marks !== false && p <= 0.02) paths(c, r, sx, sy, s, w, h);
    if (o.scale !== false) { const mm = step, wd = mm * s, t = mm >= 1000 ? mm / 1000 + ' m' : mm >= 10 ? mm / 10 + ' cm' : mm + ' mm'; c.fillStyle = C.muted; c.fillRect(12, 17, wd, 3); c.fillRect(12, 13, 2, 11); c.fillRect(10 + wd, 13, 2, 11); c.font = '600 12px Rubik, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(t, 18 + wd, 19); }
    c.restore();
  }
  function line(c, r, p, sx, sy, s, w) {   // the line it flies along
    if (p > 0.05) return; c.strokeStyle = C.accent; c.lineWidth = 2; c.setLineDash([7, 7]); c.globalAlpha = 0.6; c.beginPath(); c.moveTo(0, sy(r.job.aim || 0)); c.lineTo(sx(0), sy(r.job.aim || 0)); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
  }
  function paths(c, r, sx, sy, s, w, h) {   // how much armor is in its way, along the line it flies
    for (const p of r.job.plates) {
      const T = E.plateThickness(p), los = T / Math.max(0.2, Math.cos(p.ang * Math.PI / 180)), a = sx(p.x || 0), b = sx((p.x || 0) + los), y = sy(r.job.aim || 0); if (r.job.plates.length > 1 && b - a < 26) continue;
      c.strokeStyle = C.accent; c.lineWidth = 5; c.beginPath(); c.moveTo(a, y); c.lineTo(b, y); c.moveTo(a, y - 9); c.lineTo(a, y + 9); c.moveTo(b, y - 9); c.lineTo(b, y + 9); c.stroke();
      const t = los >= 10 ? Math.round(los) + ' mm' : los.toFixed(1) + ' mm'; tag(c, Math.min(w - 40, (a + b) / 2), y + 25, t, C.accent, C.on, 14);
    }
  }
  return { Reel, paint, colors, tag, boom, APPROACH, COLORS, seg, get C() { return C; } };
})();
