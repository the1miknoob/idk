'use strict';
/* Everything you see in the glass: the scene behind it, the balls, sparks, rings and numbers. It only looks at the rules (sim.js), it never changes them. */
const View = (() => {
  const { W, H, TOP, HANG, RADII } = MD, TAU = Math.PI * 2, mix = (a, b, f) => a + (b - a) * f;
  /* ---------- scenes: [is it dark?, wall, dark edge of the wall, paint] ---------- */
  const spots = (x, n, f) => { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) f(r() * W, r() * H, r(), i); };
  const box = (x, col, a, b, w, h, r = 0) => { x.fillStyle = col; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); }, dot = (x, col, a, b, r) => { x.fillStyle = col; x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); };
  const shape = (x, col, ...p) => { x.fillStyle = col; x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.fill(); };
  const hill = (x, col, y, h, w, off) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, H); for (let q = 0; q <= W; q += 6) x.lineTo(q, y - Math.sin((q + off) / w) * h); x.lineTo(W, H); x.fill(); };
  const SCENES = {
    space: [1, '#4d529a', '#363a72', x => { box(x, '#171a3a', 0, 0, W, H); box(x, '#1d1f49', 0, 210, W, H); box(x, '#252358', 0, 420, W, H); spots(x, 46, (a, b, r, i) => dot(x, i % 7 ? 'rgba(255,255,255,.5)' : '#ffd98a', a, b, 0.8 + r * 1.1)); dot(x, '#2f2b6b', 330, 660, 190); dot(x, '#37327b', 350, 690, 190); dot(x, '#2b2a63', 92, 190, 26); dot(x, '#322f70', 98, 196, 22); }],
    fruit: [0, '#c08a57', '#94653a', x => { box(x, '#d3ecfb', 0, 0, W, H); dot(x, '#fff3c4', 340, 130, 34); for (const [a, b] of [[70, 170], [250, 220]]) { box(x, '#eaf6fd', a, b, 92, 22, 11); box(x, '#eaf6fd', a + 20, b - 14, 46, 28, 14); } hill(x, '#c3e3b4', 420, 26, 70, 0); for (const [a, b, r] of [[80, 380, 44], [330, 370, 52], [205, 400, 34]]) { box(x, '#c9b08f', a - 6, b, 12, 90, 3); dot(x, '#a9d59a', a, b, r); dot(x, '#b5dda7', a - 6, b - 6, r * 0.78); } hill(x, '#b0d8a0', 510, 18, 54, 60); }],
    sports: [1, '#cfd6e6', '#98a2ba', x => { box(x, '#1f2540', 0, 0, W, H); spots(x, 34, (a, b, r) => dot(x, 'rgba(255,255,255,.45)', a, b * 0.7, 0.8 + r)); dot(x, '#4b7fc4', 330, 170, 34); dot(x, '#5d93d8', 326, 166, 28); hill(x, '#3a4163', 440, 14, 60, 20); hill(x, '#474f74', 500, 12, 80, 90); for (const [a, b, r] of [[90, 545, 30], [300, 570, 40], [200, 520, 16]]) { x.fillStyle = '#3a4163'; x.beginPath(); x.ellipse(a, b, r, r * 0.32, 0, 0, TAU); x.fill(); } box(x, '#5b6488', 78, 380, 4, 82); shape(x, '#e0726b', 82, 382, 126, 396, 82, 410); }],
    animals: [1, '#94643c', '#6b4526', x => { box(x, '#4b6780', 0, 0, W, H); for (const [a, b, w] of [[-20, 130, 170], [210, 180, 190], [60, 260, 150]]) { box(x, '#5a7891', a, b, w, 34, 17); box(x, '#5a7891', a + w * 0.25, b - 20, w * 0.45, 44, 22); } shape(x, '#e8d27a', 330, 214, 306, 262, 322, 262, 312, 304, 346, 250, 328, 250, 344, 214); }],
    sweets: [0, '#dd6d9e', '#b04a78', x => { box(x, '#ffe6f0', 0, 0, W, H); for (let i = 0; i < 7; i += 2) box(x, '#ffdcea', i * 60, 0, 60, H); for (const [a, b, r] of [[105, 230, 46], [310, 350, 58]]) { x.fillStyle = '#fbcadd'; for (let i = 0; i < 8; i++) { x.save(); x.translate(a, b); x.rotate(i / 8 * TAU); x.fillRect(-9, -r - 10, 18, 20); x.restore(); } dot(x, '#fbcadd', a, b, r); dot(x, '#ffe6f0', a, b, r * 0.42); } box(x, '#fbcadd', 0, 480, W, 26); for (let i = 0; i < 9; i++) dot(x, '#ffe6f0', 24 + i * 47, 493, 6); }],
    monsters: [0, '#69b0da', '#4186b3', x => { box(x, '#c4e7f8', 0, 0, W, H); for (let i = 0; i < 9; i++) shape(x, '#dff3fc', i * 50 - 10, 0, i * 50 + 34, 0, i * 50 + 12, 70 + (i * 53) % 90); for (const [a, h, w] of [[70, 190, 40], [118, 120, 30], [320, 230, 46], [372, 140, 34], [230, 90, 30]]) { shape(x, '#abd9f0', a - w, H, a - w * 0.5, H - h, a + w * 0.2, H - h - 26, a + w, H); shape(x, '#bbe2f5', a - w * 0.5, H - h, a + w * 0.2, H - h - 26, a + w * 0.1, H, a - w * 0.3, H); } }],
    robots: [1, '#8493ab', '#5a6880', x => { box(x, '#212f44', 0, 0, W, H); x.strokeStyle = '#293a53'; x.lineWidth = 2; for (let i = 1; i < 11; i++) { x.beginPath(); x.moveTo(i * 40, 0); x.lineTo(i * 40, H); x.stroke(); } for (let i = 1; i < 16; i++) { x.beginPath(); x.moveTo(0, i * 40); x.lineTo(W, i * 40); x.stroke(); } x.lineWidth = 26; x.strokeStyle = '#314560'; x.beginPath(); x.arc(210, 330, 84, Math.PI, TAU); x.stroke(); box(x, '#314560', 113, 330, 26, 70); box(x, '#314560', 281, 330, 26, 70); box(x, '#5b4456', 113, 400, 26, 28); box(x, '#3d5c78', 281, 400, 26, 28); }],
    gems: [1, '#94714c', '#694c2e', x => { box(x, '#352826', 0, 0, W, H); spots(x, 16, (a, b, r) => { x.save(); x.translate(a, b); x.rotate(r * 3); box(x, '#403130', -34 - r * 24, -20, 70 + r * 40, 44, 14); x.restore(); }); for (const [a, b, col] of [[80, 250, '#5b8c86'], [330, 190, '#8a5c84'], [290, 460, '#8f7a45'], [120, 500, '#50708f']]) shape(x, col, a, b - 12, a + 10, b - 2, a, b + 12, a - 10, b - 2); box(x, '#5c4330', 46, 0, 18, H); box(x, '#5c4330', 356, 0, 18, H); box(x, '#6a4e39', 0, 128, W, 18, 3); }],
    own: [0, '#8d9ac6', '#6572a0', x => { box(x, '#eef1f9', 0, 0, W, H); spots(x, 22, (a, b, r) => dot(x, '#e3e8f4', a, b, 8 + r * 20)); }],
  };
  const LIGHT = new Set(['fruit', 'sweets', 'monsters', 'own']), ready = new Map();
  function scene(name, sharp) {   // painted once, kept as a picture
    const night = Look.isDark(), key = name + sharp + night; let s = ready.get(key); if (s) return s; if (ready.size > 5) ready.clear();
    s = document.createElement('canvas'); s.width = W * sharp; s.height = H * sharp; const x = s.getContext('2d'); x.scale(sharp, sharp); SCENES[name][3](x); if (night && LIGHT.has(name)) box(x, 'rgba(12,18,38,.72)', 0, 0, W, H); ready.set(key, s); return s;
  }

  class Eye {   // one glass on the screen
    constructor() { this.fx = []; this.soft = new Map(); this.shake = 0; this.aimX = W / 2; this.t = 0; this.words = null; this.flash = 0; }
    clear() { this.fx = []; this.soft.clear(); this.shake = 0; this.words = null; }
    /* what just happened becomes sparks, rings and numbers */
    feed(ev, set, calm) {
      for (const e of ev) {
        if (e.e === 'hit') { for (const [id, s] of [[e.id, 1], [e.id2, 1]]) if (id >= 0) { const q = this.soft.get(id) || { v: 0, s: 0, a: 0 }; q.a = Math.atan2(e.ny, e.nx); q.s += Math.min(5.2, e.v / 170) * s; this.soft.set(id, q); } }
        else if (e.e === 'merge' || e.e === 'two') {
          const col = Balls.colorOf(set, e.t), r = RADII[e.t]; this.ring(e.x, e.y, r, col); this.sparks(e.x, e.y, r, col, (calm ? 5 : 9) + e.t + Math.min(8, e.chain * 2)); this.soft.set(e.id, { v: -0.24, s: 0, a: Math.PI / 2 });
          this.fx.push({ k: 'n', x: e.x, y: e.y - r * 0.2, vy: -46, life: 0.9, max: 0.9, text: '+' + e.pts, size: 15 + e.t }); if (!calm) this.shake = Math.min(7, this.shake + (e.t > 4 ? e.t * 0.45 : 0) + (e.chain > 2 ? e.chain * 0.7 : 0));
          if (e.chain > 1) this.words = { text: 'Chain ' + e.chain, x: Math.max(80, Math.min(W - 80, e.x)), y: Math.max(TOP + 40, e.y - r - 18), life: 1, big: Math.min(46, 22 + e.chain * 4) };
        }
        else if (e.e === 'boom') { this.ring(e.x, e.y, e.r, '#ffb347'); this.ring(e.x, e.y, e.r * 0.6, '#fff1c2'); this.sparks(e.x, e.y, 30, '#ff8f3f', 22); this.sparks(e.x, e.y, 20, '#5b6478', 10); if (!calm) this.shake = 7; }
        else if (e.e === 'pop' || e.e === 'zap') { const col = e.k ? '#9aa1ad' : Balls.colorOf(set, e.t); this.ring(e.x, e.y, e.r, col); this.sparks(e.x, e.y, e.r, col, 9); if (e.pts) this.fx.push({ k: 'n', x: e.x, y: e.y, vy: -40, life: 0.8, max: 0.8, text: '+' + e.pts, size: 15 }); }
        else if (e.e === 'crack') this.sparks(e.x, e.y, e.r, e.ice ? '#d9f3ff' : '#9aa1ad', e.left ? 6 : 14);
        else if (e.e === 'eat') this.fx.push({ k: 'e', x: e.x, y: e.y, hx: e.hx, hy: e.hy, r: e.r, t: e.t, o: e.k, life: 0.3, max: 0.3 });
      }
    }
    ring(x, y, r, col) { this.fx.push({ k: 'r', x, y, r, col, life: 0.38, max: 0.38 }); }
    sparks(x, y, r, col, n) { for (let i = 0; i < n && this.fx.length < 260; i++) { const a = Math.random() * TAU, v = 60 + Math.random() * 210; this.fx.push({ k: 's', x: x + Math.cos(a) * r * 0.7, y: y + Math.sin(a) * r * 0.7, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50, life: 0.35 + Math.random() * 0.4, max: 0.75, col, size: 3 + Math.random() * 5, a }); } }
    move(dt, aim) {
      this.t += dt; this.aimX += (aim - this.aimX) * Math.min(1, dt * 28); this.shake = Math.max(0, this.shake - dt * 22); if (this.words && (this.words.life -= dt) <= 0) this.words = null;
      for (const f of this.fx) { f.life -= dt; if (f.vy !== undefined) { f.y += f.vy * dt; if (f.k === 's') { f.x += f.vx * dt; f.vy += 700 * dt; } } } if (this.fx.length) this.fx = this.fx.filter(f => f.life > 0);
      for (const [id, q] of this.soft) { q.s += (-520 * q.v - 17 * q.s) * dt; q.v += q.s * dt; q.v = Math.max(-0.3, Math.min(0.26, q.v)); if (Math.abs(q.v) < 0.003 && Math.abs(q.s) < 0.06) this.soft.delete(id); }   // (every ball is a little spring)
    }
    ball(x, set, b, px, py, ang, mood, sharp) {
      const q = this.soft.get(b.id), age = b.age / 120, grow = b.hit && b.age < 80 && b.age >= 40 ? 1 + 0.12 * Math.sin(Math.min(1, (b.age - 40) / 34) * Math.PI) : 1, r = b.r * grow; x.save(); x.translate(px, py);
      if (q && Math.abs(q.v) > 0.004) { x.rotate(q.a); x.scale(1 - q.v, 1 + q.v * 0.8); x.rotate(-q.a); }
      const p = b.k ? Balls.special(b.k, b.hp) : Balls.picture(set, b.t, mood), k = r / b.full * p.half; x.save(); x.rotate(ang); x.drawImage(p, -k, -k, k * 2, k * 2); x.restore(); const s = Balls.shadow(), h = s.half * r / 60; if (b.k !== 3) x.drawImage(s, -h, -h, h * 2, h * 2);
      if (b.k === 1) { const lit = b.fuse > 0; x.strokeStyle = '#c9a26b'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, -r); x.quadraticCurveTo(3, -r - 9, 10, -r - 9); x.stroke(); if (lit) { dot(x, '#ffd43b', 11, -r - 10, 5 + Math.sin(age * 40) * 1.6); x.strokeStyle = '#ff6b4a'; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, r + 4, -TAU / 4, -TAU / 4 + TAU * b.fuse / 95); x.stroke(); } }
      if (b.ice) { const w = r * 1.02; x.fillStyle = 'rgba(196,234,255,.5)'; x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 2.5; x.beginPath(); x.arc(0, 0, w, 0, TAU); x.fill(); x.stroke(); x.lineWidth = 2; x.beginPath(); x.moveTo(-w * 0.5, -w * 0.3); x.lineTo(-w * 0.1, -w * 0.62); x.moveTo(-w * 0.55, w * 0.02); x.lineTo(w * 0.05, -w * 0.5); if (b.ice === 1) { x.moveTo(w * 0.7, -w * 0.5); x.lineTo(w * 0.3, -w * 0.05); x.lineTo(w * 0.5, w * 0.3); x.lineTo(w * 0.1, w * 0.75); } x.stroke(); }
      x.restore();
    }
    /* draws one glass. o: { set, aim: show the aim line, wait: 0..1 until the next drop, pick: ball chosen to pop, calm, sharp, dim } */
    draw(x, sim, f, o) {
      const { set, sharp } = o, [dark0, wall, edge] = SCENES[set], dark = dark0 || Look.isDark(), R = sim.R, now = this.t, soft = dark ? 'rgba(255,255,255,' : 'rgba(30,30,60,';
      x.save(); x.beginPath(); x.rect(0, 0, W, H); x.clip(); if (!o.bare) x.drawImage(scene(set, sharp), 0, 0, W, H);   // (bare: the scene lies on its own canvas below)
      if (set === 'animals') { const a = -sim.angle; x.save(); x.translate(W / 2, 440); x.rotate(a); for (const [y, col, s] of [[0, '#3f6b8a', 1], [46, '#36607e', -1], [96, '#2d5370', 1.4]]) { x.fillStyle = col; x.beginPath(); x.moveTo(-330, 400); for (let q = -330; q <= 330; q += 15) x.lineTo(q, y + Math.sin(q / 34 + (o.calm ? 0 : now * s)) * 7); x.lineTo(330, 400); x.fill(); } x.restore(); }
      if (this.shake > 0.2 && !o.calm) x.translate(Math.sin(now * 71) * this.shake, Math.cos(now * 83) * this.shake * 0.7);
      if (R.tilt) { x.save(); x.translate(W / 2, 100); x.rotate(-sim.angle); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, 46); x.stroke(); box(x, '#ffd166', -8, 44, 16, 20, 5); box(x, '#d99b2b', -10, 40, 20, 6, 3); box(x, '#d99b2b', -10, 62, 20, 5, 2); x.restore(); }
      /* the glass */
      if (R.l > 11) { box(x, 'rgba(0,0,0,.16)', 0, 0, R.l - 10, H); box(x, 'rgba(0,0,0,.16)', R.r + 10, 0, W, H); }
      box(x, wall, R.l - 10, 0, 10, H); box(x, wall, R.r, 0, 10, H); box(x, edge, R.l - 10, 0, 3, H); box(x, edge, R.r + 7, 0, 3, H);
      box(x, wall, R.l - 10, sim.fy, R.r - R.l + 20, H - sim.fy + 4); box(x, edge, R.l - 10, Math.max(sim.fy + 6, H - 4), R.r - R.l + 20, 60);
      if (sim.belt || R.belt) { const o2 = o.calm ? 0 : (((sim.n / 120) * sim.belt) % 24 + 24) % 24; x.save(); x.beginPath(); x.rect(R.l, sim.fy, R.r - R.l, 10); x.clip(); box(x, '#5a4256', R.l, sim.fy, R.r - R.l, 10); x.fillStyle = '#ffd166'; const s = sim.belt < 0 ? -1 : 1; for (let q = R.l - 24; q < R.r + 24; q += 24) { x.beginPath(); x.moveTo(q + o2, sim.fy + 2); x.lineTo(q + o2 + 5 * s, sim.fy + 5); x.lineTo(q + o2, sim.fy + 8); x.fill(); } x.restore(); }
      if (sim.hole) { const h = sim.hole, s = o.calm ? 0 : now * 1.6; for (const [k, a] of [[2.5, 0.1], [1.95, 0.16], [1.5, 0.24]]) dot(x, `rgba(150,120,255,${a})`, h.x, h.y, h.r * k); x.strokeStyle = '#b79bff'; x.lineWidth = 3; x.lineCap = 'round'; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(h.x, h.y, h.r * (1.25 + i * 0.32), s + i * 2.1, s + i * 2.1 + 1.5); x.stroke(); } dot(x, '#07060f', h.x, h.y, h.r); }
      /* the line */
      const late = sim.danger > 36 ? Math.min(1, sim.danger / MD.LATE) : 0; x.strokeStyle = late ? `rgba(255,86,86,${o.calm ? 0.95 : 0.6 + 0.4 * Math.sin(now * 9)})` : soft + '.42)'; x.lineWidth = late ? 3 : 2; x.setLineDash([9, 8]); x.beginPath(); x.moveTo(R.l, TOP); x.lineTo(R.r, TOP); x.stroke(); x.setLineDash([]);
      if (late) box(x, '#ff5656', R.l, TOP - 2, (R.r - R.l) * late, 4, 2);
      /* where the ball will land */
      if (o.aim && sim.cur >= 0 && !sim.state) {
        const r = MD.radiusOf(sim.cur), ax = sim.clampX(this.aimX, r), at = sim.landing(ax, r), t = MD.sizeOf(sim.cur), good = at.hit && !at.hit.k && !at.hit.ice && sim.cur < MD.ICE && (sim.cur === MD.JOKER || (t >= 0 && at.hit.t === t));
        x.strokeStyle = soft + '.3)'; x.lineWidth = 2; x.setLineDash([3, 7]); x.beginPath(); x.moveTo(ax, HANG + r); x.lineTo(at.x, at.y); x.stroke(); x.setLineDash([]); x.strokeStyle = good ? '#ffd43b' : soft + '.38)'; x.lineWidth = good ? 3 : 2; x.beginPath(); x.arc(at.x, at.y, r - 1, 0, TAU); x.stroke();
        if (good) { x.beginPath(); x.arc(at.hit.x, at.hit.y, at.hit.r + 3, 0, TAU); x.stroke(); }
      }
      for (const w of sim.bars) { x.lineCap = 'round'; x.strokeStyle = edge; x.lineWidth = w.r * 2; x.beginPath(); x.moveTo(w.x - w.cx, w.y - w.cy + 1.5); x.lineTo(w.x + w.cx + 0.01, w.y + w.cy + 1.5); x.stroke(); x.strokeStyle = wall; x.lineWidth = w.r * 2 - 4; x.beginPath(); x.moveTo(w.x - w.cx, w.y - w.cy - 0.5); x.lineTo(w.x + w.cx + 0.01, w.y + w.cy - 0.5); x.stroke(); if (w.spin) dot(x, edge, w.x, w.y, 4); }
      /* balls */
      for (const b of sim.bodies) { const px = mix(b.px, b.x, f), py = mix(b.py, b.y, f), fast = b.vy > 520, blink = (now + b.id * 1.37) % 4.3 < 0.13, mood = b.high && late ? 2 : fast ? 2 : b.age < 130 && b.age >= 40 && b.big ? 3 : blink ? 1 : 0; this.ball(x, set, b, px, py, mix(b.pa, b.a, f), mood, sharp); if (b.high && late) { x.strokeStyle = '#ff5656'; x.lineWidth = 3; x.beginPath(); x.arc(px, py, b.r + 3, -TAU / 4, -TAU / 4 + TAU * late); x.stroke(); } if (o.pick === b.id) { x.strokeStyle = '#ffd43b'; x.lineWidth = 4; x.beginPath(); x.arc(px, py, b.r + 5, 0, TAU); x.stroke(); } }
      if (sim.R.magnet && o.aim) { x.strokeStyle = 'rgba(124,220,255,.35)'; x.lineWidth = 2; x.setLineDash([4, 6]); const B = sim.bodies; for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) if (!B[i].k && !B[i].ice && !B[j].ice && B[i].t === B[j].t && Math.hypot(B[i].x - B[j].x, B[i].y - B[j].y) < 210) { x.beginPath(); x.moveTo(B[i].x, B[i].y); x.lineTo(B[j].x, B[j].y); x.stroke(); } x.setLineDash([]); }
      /* the claw with the next drop */
      if (sim.cur >= 0 && !sim.state) { const r = MD.radiusOf(sim.cur), ax = sim.clampX(this.aimX, r), up = o.wait > 0 ? o.wait * 26 : 0, y = HANG - up; box(x, edge, ax - 19, 0, 38, 13, 5); box(x, wall, ax - 19, 0, 38, 9, 5); x.strokeStyle = edge; x.lineWidth = 4; x.beginPath(); x.moveTo(ax, 9); x.lineTo(ax, Math.max(12, y - r)); x.stroke();
        x.globalAlpha = o.wait > 0 ? 0.55 : 1; const t = MD.sizeOf(sim.cur); this.ball(x, set, { id: -1, k: MD.kindOf(sim.cur), t, r: r * (1 - up / 90), full: r, age: 999, hit: 1, hp: 2, fuse: 0, ice: sim.cur >= MD.ICE ? 2 : 0 }, ax, y, 0, now % 3.7 < 0.12 ? 1 : 0, sharp); x.globalAlpha = 1; }
      this.sparkle(x, set, dark); x.restore();
    }
    sparkle(x, set, dark) {
      for (const f of this.fx) { const a = Math.max(0, f.life / f.max);
        if (f.k === 'r') { x.globalAlpha = a; x.strokeStyle = f.col; x.lineWidth = 2 + a * 7; x.beginPath(); x.arc(f.x, f.y, f.r * (1 + (1 - a) * 0.55), 0, TAU); x.stroke(); }
        else if (f.k === 's') { x.globalAlpha = Math.min(1, a * 1.8); x.save(); x.translate(f.x, f.y); x.rotate(f.a + f.life * 6); box(x, f.col, -f.size / 2, -f.size / 2, f.size, f.size, 1.5); x.restore(); }
        else if (f.k === 'e') { const k = a, px = mix(f.hx, f.x, k), py = mix(f.hy, f.y, k), p = f.o ? Balls.special(f.o, 1) : Balls.picture(set, f.t, 2); x.globalAlpha = k; x.drawImage(p, px - f.r * k, py - f.r * k, f.r * 2 * k, f.r * 2 * k); }
        else { x.globalAlpha = Math.min(1, a * 2); this.text(x, f.text, f.x, f.y, f.size, '#fff'); } }
      x.globalAlpha = 1; const w = this.words; if (w) { const s = 1 + Math.max(0, w.life - 0.8) * 1.6; x.globalAlpha = Math.min(1, w.life * 2.5); this.text(x, w.text, w.x, w.y - (1 - w.life) * 16, w.big * s, '#ffd43b'); x.globalAlpha = 1; }
    }
    text(x, t, a, b, size, col) { x.font = `800 ${size}px Rubik, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = size * 0.26; x.strokeStyle = 'rgba(24,20,48,.85)'; x.strokeText(t, a, b); x.fillStyle = col; x.fillText(t, a, b); }
  }
  return { Eye, SCENES, scene, redo: () => ready.clear() };
})();
