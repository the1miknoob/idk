'use strict';
// Pixel Patch: the drawing area. It knows where each cell is on the screen and turns fingers, pen and mouse into cells.
class View {
  constructor(canvas, on) { // on: { paint, down, move, up, cancel, long, hover, tap }
    this.cv = canvas; this.x = canvas.getContext('2d'); this.on = on; this.w = this.h = 16; this.z = 8; this.ox = this.oy = 0; this.fitted = true; this.fingers = new Map(); this.pen = 0; this.dark = false; this.asked = false;
    new ResizeObserver(() => this.size()).observe(canvas); this.size(); this.listen();
  }
  // draw again with the next picture, never more often
  dirty() { if (!this.asked) { this.asked = true; requestAnimationFrame(() => { this.asked = false; this.render(); }); } }
  render() { const t0 = performance.now(), { x, cv } = this; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.imageSmoothingEnabled = false; this.on.paint(x, this); this.cost = performance.now() - t0; }
  size() { const r = this.cv.getBoundingClientRect(); if (r.width < 2) return; this.d = Math.min(2, window.devicePixelRatio || 1); const W = Math.round(r.width * this.d), H = Math.round(r.height * this.d); if (W !== this.cv.width || H !== this.cv.height) { this.cv.width = W; this.cv.height = H; } this.fitted ? this.fit() : this.stay(); }
  set(w, h) { if (w !== this.w || h !== this.h) { this.w = w; this.h = h; this.fit(); } }
  best() { const pad = this.pad || .4; return Math.max(1, Math.floor(Math.min(this.cv.width / (this.w + pad), this.cv.height / (this.h + pad)))); }
  fit() { this.fitted = true; this.z = this.best(); this.ox = Math.round((this.cv.width - this.w * this.z) / 2); this.oy = Math.round((this.cv.height - this.h * this.z) / 2); this.dirty(); }
  stay() { // the picture can't get lost outside
    const W = this.cv.width, H = this.cv.height, w = this.w * this.z, h = this.h * this.z, mx = W * .35, my = H * .35;
    this.ox = w < W ? Math.max(0, Math.min(W - w, this.ox)) : Math.max(W - w - mx, Math.min(mx, this.ox)); this.oy = h < H ? Math.max(0, Math.min(H - h, this.oy)) : Math.max(H - h - my, Math.min(my, this.oy)); this.dirty();
  }
  zoom(px, py, k) { const z = Math.max(this.best() * .7, Math.min(56 * this.d, this.z * k)), q = z / this.z; this.ox = px - (px - this.ox) * q; this.oy = py - (py - this.oy) * q; this.z = z; this.fitted = false; this.stay(); }
  crisp() { const z = Math.max(1, Math.round(this.z)); if (z !== this.z) this.zoom(this.cv.width / 2, this.cv.height / 2, z / this.z); this.z = z; this.ox = Math.round(this.ox); this.oy = Math.round(this.oy); this.dirty(); }
  show(cx, cy) { const m = this.z * 1.5, X = this.ox + (cx + .5) * this.z, Y = this.oy + (cy + .5) * this.z; if (X < m) this.ox += m - X; if (Y < m) this.oy += m - Y; if (X > this.cv.width - m) this.ox -= X - this.cv.width + m; if (Y > this.cv.height - m) this.oy -= Y - this.cv.height + m; this.dirty(); }
  px(e) { const r = this.cv.getBoundingClientRect(); return [(e.clientX - r.left) * this.cv.width / r.width, (e.clientY - r.top) * this.cv.height / r.height]; }
  cell(e) { const [a, b] = this.px(e); return [Math.floor((a - this.ox) / this.z), Math.floor((b - this.oy) / this.z)]; }

  listen() {
    const c = this.cv, F = this.fingers, on = this.on; let mode = '', pinch = null, timer = 0, moved = 0, t0 = 0, most = 0;
    const stop = () => clearTimeout(timer), pair = () => { const [a, b] = [...F.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }; };
    c.addEventListener('contextmenu', e => e.preventDefault());
    c.addEventListener('pointerdown', e => {
      const [x, y] = this.px(e); try { c.setPointerCapture(e.pointerId); } catch (err) { /* already gone */ }
      F.set(e.pointerId, { x, y }); if (e.pointerType === 'pen') this.pen = Date.now(); if (F.size === 1) { t0 = e.timeStamp; moved = 0; most = 1; } else most = Math.max(most, F.size);
      if (F.size === 2) { stop(); if (mode === 'draw') on.cancel(); mode = 'pinch'; pinch = pair(); return; }
      if (F.size > 2) return;
      // with a pen, a hand may rest on the screen: then fingers only move the picture
      if (e.button === 1 || this.space || (e.pointerType === 'touch' && Date.now() - this.pen < 6e4)) { mode = 'pan'; return; }
      mode = 'draw'; on.down(...this.cell(e), e); timer = setTimeout(() => { if (mode === 'draw' && moved < 7 * this.d) { mode = 'held'; on.long(...this.cell(e), e); } }, 480);
    });
    c.addEventListener('pointermove', e => {
      const p = F.get(e.pointerId), [x, y] = this.px(e); if (!p) { if (e.pointerType !== 'touch') on.hover(...this.cell(e)); return; }
      const dx = x - p.x, dy = y - p.y; moved += Math.abs(dx) + Math.abs(dy);
      if (mode === 'draw') { for (const q of (e.getCoalescedEvents ? e.getCoalescedEvents() : [e]) || [e]) on.move(...this.cell(q), q, dx / this.z, dy / this.z); on.move(...this.cell(e), e, 0, 0); }
      p.x = x; p.y = y;
      if (mode === 'pinch' && F.size > 1) { const n = pair(); this.ox += n.x - pinch.x; this.oy += n.y - pinch.y; this.zoom(n.x, n.y, pinch.d > 10 ? n.d / pinch.d : 1); pinch = n; }
      if (mode === 'pan') { this.ox += dx; this.oy += dy; this.fitted = false; this.stay(); }
    });
    const end = e => {
      if (!F.has(e.pointerId)) return; F.delete(e.pointerId); stop(); if (mode === 'draw' && !F.size) on.up(e, moved / this.d, e.timeStamp - t0);
      if (mode === 'pinch' && F.size < 2) { this.crisp(); if (moved < 16 * this.d && e.timeStamp - t0 < 380 && !F.size) on.tap(most); if (F.size) mode = 'wait'; }
      if (mode === 'wait' && !F.size && moved < 16 * this.d && e.timeStamp - t0 < 380) on.tap(most);
      if (!F.size) mode = '';
    };
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end); c.addEventListener('pointerleave', () => { if (!F.size) on.hover(-9, -9); });
    c.addEventListener('wheel', e => { e.preventDefault(); const p = this.px(e); this.zoom(...p, Math.exp(-e.deltaY * (e.ctrlKey ? .01 : e.deltaMode ? .06 : .0022))); clearTimeout(this.wh); this.wh = setTimeout(() => this.crisp(), 160); }, { passive: false });
  }

  // ---- parts of the picture
  image(cv, alpha = 1, dx = 0, dy = 0) { const { x, z } = this; x.globalAlpha = alpha; x.drawImage(cv, this.ox + dx * this.w * z, this.oy + dy * this.h * z, this.w * z, this.h * z); x.globalAlpha = 1; }
  rows(fn) { const z = this.z, a = Math.max(0, Math.floor(-this.oy / z)), b = Math.min(this.h, Math.ceil((this.cv.height - this.oy) / z)); for (let y = a; y < b; y++) fn(y, Math.round(this.oy + y * z)); }
  // each filled cell gets a darker edge below and a light one on top, like all keys of this site
  blocks(data) {
    const { x, z, w, ox } = this, lo = Math.max(1, Math.round(z * .17)), thin = Math.max(1, Math.round(z / 22)), hi = Math.max(1, Math.round(z * .07)), dark = [];
    this.rows((y, Y) => { for (let a = 0; a < w; a++) { if (data[y * w + a] >>> 24 < 128) continue; const s = a; while (a < w && data[y * w + a] >>> 24 > 127) a++; dark.push(s, Y, a - s); } });
    const soft = Math.max(.5, Math.min(1, z / this.d / 22)); x.fillStyle = `rgba(12,16,32,${.21 * soft})`; for (let i = 0; i < dark.length; i += 3) x.fillRect(ox + dark[i] * z, dark[i + 1] + z - lo, dark[i + 2] * z, lo);
    x.fillStyle = 'rgba(255,255,255,.2)'; for (let i = 0; i < dark.length; i += 3) x.fillRect(ox + dark[i] * z, dark[i + 1], dark[i + 2] * z, hi);
    x.fillStyle = `rgba(12,16,32,${.17 * soft})`; for (let i = 0; i < dark.length; i += 3) for (let k = 0; k < dark[i + 2]; k++) x.fillRect(Math.round(ox + (dark[i] + k) * z), dark[i + 1], thin, z);
  }
  grid(color, step = 1) { const { x, z, w, h, ox, oy } = this, t = Math.max(1, Math.round(this.d * (step > 1 ? 1.5 : 1))); x.fillStyle = color; for (let i = step; i < w; i += step) x.fillRect(Math.round(ox + i * z), oy, t, h * z); for (let i = step; i < h; i += step) x.fillRect(ox, Math.round(oy + i * z), w * z, t); }
  box(cx, cy, w, h, color, t = 2, dash) { const { x, z } = this; t *= this.d; x.strokeStyle = color; x.lineWidth = t; x.setLineDash(dash ? dash.map(v => v * this.d) : []); x.strokeRect(this.ox + cx * z, this.oy + cy * z, w * z, h * z); x.setLineDash([]); }
}
