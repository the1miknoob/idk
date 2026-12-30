/* 2048: a board on the screen. The rules are always one step ahead: a move counts at once, and the tiles hurry after it, so no swipe is ever lost. */
'use strict';
const View = (() => {
  const { STAR, STONE, HOLE, CRATE, CRATE2 } = Rules, all = new Set(); let running = false;
  const SLIDE = 105, HURRY = 72;   // ✏️ EDIT: how long tiles slide (in thousandths of a second), normally and when you swipe fast
  const soft = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - (1 - t) ** 2.6, spring = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
  function tick(now) { let busy = false; for (const v of all) if (v.until > now - 40 || v.dirty) { v.draw(now); busy = busy || v.until > now; } if (busy) requestAnimationFrame(tick); else running = false; }
  const wake = () => { if (!running) { running = true; requestAnimationFrame(tick); } };
  return class View {
    constructor(canvas) { this.cv = canvas; this.c = canvas.getContext('2d'); this.G = null; this.list = []; this.at = []; this.bits = []; this.until = 0; this.last = 0; this.arrow = null; this.pick = null; this.top = 0; all.add(this); }
    // Show a board as it is, without moving anything
    set(g, appear) {
      this.G = g.G; this.cells = g.cells.slice(); this.list = []; this.bits = []; this.arrow = null; this.at = Array(g.G.N).fill(null); this.top = Rules.biggest(g.cells); this.fit(); const now = performance.now();
      g.cells.forEach((v, i) => { if (!v || v === STONE || v === HOLE) return; const s = this.at[i] = { v, i, x: this.X(i), y: this.Y(i), t0: 0, dur: 1 }; s.fx = s.tx = s.x; s.fy = s.ty = s.y; if (appear && !GS.calm()) s.show = s.born = now + i * 8; this.list.push(s); });
      this.busy(appear ? 500 : 0);
    }
    busy(ms) { this.until = Math.max(this.until, performance.now() + ms); this.dirty = true; wake(); }
    fit() {
      const w = this.cv.clientWidth, h = this.cv.clientHeight, dpr = Math.min(2, devicePixelRatio || 1); if (!w || !this.G) return;
      if (this.cv.width !== Math.round(w * dpr) || this.cv.height !== Math.round(h * dpr)) { this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr); }
      Object.assign(this, Art.place(this.G, w, h)); this.w = w; this.h = h; this.dpr = dpr; this.bg = null;
      for (const s of this.list) { const r = this.root(s); s.fx = s.tx = s.x = this.X(r.i); s.fy = s.ty = s.y = this.Y(r.i); }
      this.busy(0);
    }
    root(s) { while (s.into) s = s.into; return s; }
    // What just happened in the game (r comes from Rules.act), shown as movement
    move(r, g, pace = 1) {
      const now = performance.now(), calm = GS.calm(), dur = (now - this.last < 150 ? HURRY : SLIDE) * pace * (calm ? .8 : 1), end = now + dur, at = this.at; this.last = now; this.arrow = null; this.cells = g.cells.slice();
      for (const s of this.list) if (s.into && now - s.since > 60) { const m = this.root(s); s.end = 0; if (m.show > now) { m.show = m.pop = now; m.x = s.x; m.y = s.y; } }   // (fast fingers: what was about to merge has merged)
      this.list = this.list.filter(s => s.end !== 0);
      for (const [from, to, kind] of r.trace) {
        const s = at[from]; if (!s) continue; at[from] = null;
        if (kind === 0) { at[to] = s; s.i = to; }
        else if (kind === 2) { s.i = to; s.fall = end; s.end = end + 150; }
        else { const a = at[to], v = g.cells[to] === undefined ? s.v : g.cells[to], m = { v, i: to, x: a ? a.x : s.x, y: a ? a.y : s.y, show: end, pop: end, late: 1, burst: v }; if (a) { a.into = m; a.since = now; a.end = end; } s.into = m; s.since = now; s.end = end; at[to] = m; this.list.push(m); }
      }
      if (r.mix) { const was = at.slice(); r.mix.forEach(([a, b]) => { at[b] = was[a]; if (at[b]) at[b].i = b; }); }
      const c = r.token[0];
      if (c === 's') { const p = r.token.charCodeAt(1) - 48, q = r.token.charCodeAt(2) - 48, t = at[p]; at[p] = at[q]; at[q] = t; at[p].i = p; at[q].i = q; }
      if (c === 'h') { const s = at[r.token.charCodeAt(1) - 48]; if (s) { at[s.i] = null; s.end = now; this.burst(s.x, s.y, s.v, 14); } }
      if (c === 'd') { const s = at[r.token.charCodeAt(1) - 48]; if (s) { s.v++; s.pop = now; this.burst(s.x, s.y, s.v, 10); } }
      for (const b of r.broke) { const s = at[b], v = g.cells[b]; if (!s) continue; if (v === 63 || v === 62) { s.next = v; s.nextAt = end; } else { at[b] = null; s.end = end; s.crack = 1; } }
      if (r.born >= 0) { const s = at[r.born] = { v: g.cells[r.born], i: r.born, x: this.X(r.born), y: this.Y(r.born), show: now + dur * .62, born: now + dur * .62 }; this.list.push(s); }
      for (const s of this.list) {
        const to = this.root(s), tx = this.X(to.i), ty = this.Y(to.i); s.fx = s.x; s.fy = s.y; s.tx = tx; s.ty = ty; s.t0 = now; s.dur = dur;
        if (s.into && s.end > now) s.end = end; if (s.late && s.show > now) s.show = s.pop = end; else if (!s.late && s.show > now && s.i !== r.born) s.show = s.born = now;
      }
      const big = Rules.biggest(g.cells); if (big > this.top && big > 6 && this.top) { const i = g.cells.indexOf(big); if (!calm && i >= 0) this.bits.push({ ring: 1, x: this.X(i), y: this.Y(i), t0: end, life: 520, color: Art.color(big) }); } this.top = big;
      this.busy(dur + 620);
    }
    nudge(dir) { if (GS.calm()) return; const [dx, dy] = this.way(dir); this.shove = { t0: performance.now(), dx, dy }; this.busy(180); }   // nothing can move that way
    way(d) { const n = this.G.dirs[d], y = n.startsWith('up') ? -1 : n.startsWith('down') ? 1 : 0, x = n.endsWith('left') ? -1 : n.endsWith('right') ? 1 : 0; return this.G.hex && y ? [x * .5, y * .866] : [x, y]; }
    point(dir) { this.arrow = dir === null ? null : { dir, t0: performance.now() }; this.busy(dir === null ? 0 : 60000); }
    burst(x, y, v, n, size = 1) { if (GS.calm()) return; const color = v === CRATE || v === CRATE2 ? '#c98d4e' : v >= STAR ? '#ffc21a' : Art.color(v), t0 = performance.now(); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * .5, q = (.6 + Math.random() * .7) * this.s * .011 * size; this.bits.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - .3, t0, life: 380 + Math.random() * 180, color, r: this.s * (.035 + Math.random() * .045) }); } }
    cellAt(x, y) { let best = -1, m = this.s * .6; for (let i = 0; i < this.G.N; i++) { const d = Math.hypot(this.X(i) - x, this.Y(i) - y); if (d < m) { m = d; best = i; } } return best; }
    draw(now) {
      this.dirty = false; if (!this.w) return; const c = this.c, { dpr, w, h, s: size } = this, hex = this.G.hex, calm = GS.calm();
      if (!this.bg) { this.bg = document.createElement('canvas'); this.bg.width = this.cv.width; this.bg.height = this.cv.height; const b = this.bg.getContext('2d'); b.scale(dpr, dpr); Art.ground(b, this.G, this.cells, this.X, this.Y, size, this.gap); }
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.cv.width, this.cv.height); c.drawImage(this.bg, 0, 0); c.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (this.shove) { const t = (now - this.shove.t0) / 160; if (t >= 1) this.shove = null; else c.translate(this.shove.dx * Math.sin(t * 3.14) * size * .06, this.shove.dy * Math.sin(t * 3.14) * size * .06); }
      let gone = false;
      for (let pass = 0; pass < 2; pass++) for (const s of this.list) {
        const front = s.pop && now - s.pop < 170 && !s.into; if ((pass === 1) !== !!front) continue;
        if (s.next && now >= s.nextAt) { s.v = s.next; s.next = 0; this.burst(s.x, s.y, CRATE, 6); }
        const t = soft((now - s.t0) / s.dur); s.x = s.fx + (s.tx - s.fx) * t; s.y = s.fy + (s.ty - s.fy) * t;
        if (s.end !== undefined && now >= s.end) { if (s.crack) this.burst(s.x, s.y, CRATE, 12, 1.2); s.dead = gone = true; continue; }
        if (s.show && now < s.show) continue;
        if (s.burst) { if (s.burst > 5) this.burst(s.x, s.y, s.burst, Math.min(16, s.burst + 2), .8 + s.burst * .04); s.burst = 0; }
        let k = 1; if (s.born && now - s.born < 150) k = calm ? 1 : Math.max(.02, spring((now - s.born) / 150)); else if (s.pop && now - s.pop < 170 && !calm) k = 1 + (.1 + Math.min(12, s.v) * .009) * Math.sin((now - s.pop) / 170 * Math.PI);
        if (s.fall && now > s.fall) k = Math.max(.02, 1 - (now - s.fall) / 150);
        const p = Art.sprite(s.v, size, hex, dpr), q = p.width / dpr * k; if (this.pick && !this.pick(s.i)) c.globalAlpha = .35; c.drawImage(p, s.x - q / 2, s.y - q / 2, q, q); c.globalAlpha = 1;
      }
      if (gone) this.list = this.list.filter(s => !s.dead);
      for (const b of this.bits) {
        const t = (now - b.t0) / b.life; if (t < 0 || t >= 1) continue; c.globalAlpha = 1 - t;
        if (b.ring) { c.strokeStyle = b.color; c.lineWidth = size * .09 * (1 - t); c.beginPath(); c.arc(b.x, b.y, size * (.55 + t * 1.5), 0, 7); c.stroke(); }
        else { const e = now - b.t0, r = b.r * (1 - t * .5); c.fillStyle = b.color; c.fillRect(b.x + b.vx * e * .13 - r, b.y + b.vy * e * .13 + e * e * .00016 - r, r * 2, r * 2); }
      }
      c.globalAlpha = 1; if (this.bits.length && now > this.until - 60) this.bits = this.bits.filter(b => now - b.t0 < b.life);
      if (this.cursor >= 0 && this.pick) { c.strokeStyle = '#ffc21a'; c.lineWidth = size * .06; c.save(); c.translate(this.X(this.cursor), this.Y(this.cursor)); Art.form(c, size * 1.02, hex); c.stroke(); c.restore(); }
      if (this.arrow) this.drawArrow(c, now);
    }
    drawArrow(c, now) {   // the hint: big arrowheads that travel over the board
      const [dx, dy] = this.way(this.arrow.dir), m = Math.min(this.w, this.h), t = GS.calm() ? .55 : ((now - this.arrow.t0) / 1100) % 1, a = m * .115;
      c.save(); c.translate(this.w / 2, this.h / 2); c.rotate(Math.atan2(dy, dx)); c.lineJoin = c.lineCap = 'round';
      for (let i = 0; i < 3; i++) { const x = (-.3 + t * .34 + i * .17) * m, f = Math.sin(Math.min(1, Math.max(0, t * .5 + i * .25 + .1)) * Math.PI); c.globalAlpha = Math.max(.15, f); c.beginPath(); c.moveTo(x - a * .5, -a); c.lineTo(x + a * .5, 0); c.lineTo(x - a * .5, a); c.strokeStyle = '#10162b'; c.lineWidth = m * .062; c.stroke(); c.strokeStyle = '#ffc21a'; c.lineWidth = m * .036; c.stroke(); }
      c.restore();
    }
  };
})();
