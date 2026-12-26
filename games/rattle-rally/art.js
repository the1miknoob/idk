'use strict';
// Rattle Rally, part 8: how everything looks. Drawn in meters: one block is half a meter, y goes down.
(R => {
  const { NONE, Q, PARTS: P } = R, TAU = Math.PI * 2, hash = (a, b = 0) => { let t = Math.imul(a ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul(b + 7, 0xC2B2AE35); t ^= t >>> 15; t = Math.imul(t, 0x2C1B3C6D); return ((t ^ t >>> 13) >>> 0) / 4294967296; };
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), mem = new Map();
  const mix = (a, b, t) => { const k = a + b + t; let v = mem.get(k); if (!v) { const p = rgb(a), q = rgb(b); v = '#' + p.map((x, i) => Math.round(x + (q[i] - x) * t).toString(16).padStart(2, '0')).join(''); mem.set(k, v); } return v; };
  const dk = (c, t = .25) => mix(c, '#0a0f28', t), lt = (c, t = .25) => mix(c, '#ffffff', t);
  // ✏️ EDIT: the colors of the six worlds (cap: the top of the ground, soil: what's below it)
  const DAY = [
    { sky: '#8ed8ff', sun: '#fff3b8', cloud: '#ffffff', far: '#a5dcc0', mid: '#74c98a', cap: '#5cc653', soil: '#a8744a', deco: ['tree', 'tree', 'bush', 'flower', 'fence', 'rock'], leaf: '#37a64c' },
    { sky: '#ffd8a6', sun: '#fff6d6', cloud: '#fff0dc', far: '#f3b57c', mid: '#e08c55', cap: '#f0bd5c', soil: '#bf6640', deco: ['cactus', 'cactus', 'rock', 'dry', 'rock'], leaf: '#4f9d58' },
    { sky: '#c9e8ff', sun: '#ffffff', cloud: '#ffffff', far: '#a9cdef', mid: '#86b3e2', cap: '#ffffff', soil: '#6a90c2', deco: ['pine', 'pine', 'pine', 'snowman', 'crystal'], leaf: '#2f8a74' },
    { sky: '#c4cbe4', sun: '#fbe7b2', cloud: '#e6e9f5', far: '#9fa8c9', mid: '#7a84ab', cap: '#8f9abf', soil: '#4d5576', deco: ['barrel', 'lamp', 'pipe', 'gear', 'barrel'], leaf: '#ffb62e' },
    { sky: '#a4f0ee', sun: '#fff6c4', cloud: '#ffffff', far: '#6ed3e6', mid: '#46b9dc', cap: '#ffe39a', soil: '#dfa35c', deco: ['palm', 'palm', 'parasol', 'shell', 'rock'], leaf: '#2fae62' },
    { sky: '#1a2048', sun: '#5aa9ff', cloud: '#2a3266', far: '#2c3468', mid: '#3d467f', cap: '#dfe2f2', soil: '#8086ab', deco: ['rock', 'crater', 'dome', 'mast', 'rock'], leaf: '#7ad3ff', space: true },
  ];
  const NIGHT = DAY.map(t => t.space ? { ...t, sky: '#0a0d24', far: '#1b2148', mid: '#2a3160', cap: '#b7bcd8', soil: '#5a5f85' } : { ...t, sky: mix(t.sky, '#0c1236', .84), sun: '#f3f0d8', cloud: mix(t.cloud, '#16204a', .8), far: mix(t.far, '#101a42', .72), mid: mix(t.mid, '#101a42', .6), cap: mix(t.cap, '#13204a', .34), soil: mix(t.soil, '#0d1430', .5), leaf: mix(t.leaf, '#0d1840', .4), night: true });
  class Art {
    constructor(cv) { this.cv = cv; this.g = cv.getContext('2d'); this.bits = []; this.says = []; this.sp = new Map(); this.W = this.H = 1; this.k = 1; this.t = 0; this.deco = new WeakMap(); }
    size() { const w = this.cv.clientWidth || 300, h = this.cv.clientHeight || 200, k = Math.min(2, window.devicePixelRatio || 1); this.W = w; this.H = h; if (this.cv.width !== Math.round(w * k) || this.cv.height !== Math.round(h * k)) { this.cv.width = Math.round(w * k); this.cv.height = Math.round(h * k); } this.k = this.cv.width / w; }
    r(x, y, w, h, r, c) { const g = this.g; g.fillStyle = c; if (g.roundRect && r) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); } else g.fillRect(x, y, w, h); }
    key(x, y, w, h, r, c, e = .1) { this.r(x, y, w, h, r, dk(c)); this.r(x, y, w, h - e, r, c); }   // a block: darker edge below, like the keys of the site
    // ---- the car, painted once into its own small picture ----
    sprite(cells, col) {
      const k = col.join() + cells.map(q => q.t + q.c + '.' + q.r).join(); let s = this.sp.get(k); if (s) return s;
      if (this.sp.size > 60) this.sp.clear(); let x0 = 99, y0 = 99, x1 = -1, y1 = -1; for (const q of cells) { x0 = Math.min(x0, q.c); y0 = Math.min(y0, q.r); x1 = Math.max(x1, q.c + 1); y1 = Math.max(y1, q.r + 1); }
      const Z = 56, pad = 1, cv = document.createElement('canvas'); cv.width = (x1 - x0 + pad * 2) * Z; cv.height = (y1 - y0 + pad * 2) * Z; const g = this.g, h = this.g = cv.getContext('2d'); h.scale(Z, Z); h.translate(pad - x0, pad - y0);
      const at = {}; for (const q of cells) at[q.c + ',' + q.r] = q.t; for (const q of cells) this.part(q, at, col); this.g = g;
      s = { cv, x: (x0 - pad) * .5, y: (y0 - pad) * .5, w: cv.width / Z * .5, h: cv.height / Z * .5 }; this.sp.set(k, s); return s;
    }
    part({ t, c, r }, at, col) {   // one part, drawn 1 × 1 at c, r
      const g = this.g, has = (x, y) => { const q = at[(c + x) + ',' + (r + y)]; return q && q !== 'N' && q !== 'L'; }, U = has(0, -1), D = has(0, 1), L = has(-1, 0), E = has(1, 0), R_ = .24, tri = P[t].tri;
      const paint = t === 'A' ? col[1] : col[0], body = (k, seam = true) => { const rad = [!U && !L ? R_ : 0, !U && !E ? R_ : 0, !D && !E ? R_ : 0, !D && !L ? R_ : 0], o = .012; g.fillStyle = dk(k, .28); g.beginPath(); g.roundRect(c - o, r - o, 1 + 2 * o, 1 + 2 * o, rad); g.fill(); g.fillStyle = k; g.beginPath(); g.roundRect(c - o, r - o, 1 + 2 * o, (D ? 1 + 2 * o : .84), D ? rad : [rad[0], rad[1], .1, .1]); g.fill(); if (!U) this.r(c + (L ? 0 : .2), r + .09, 1 - (L ? 0 : .2) - (E ? 0 : .2), .11, .05, lt(k, .38)); if (seam) { g.fillStyle = dk(k, .14); if (E) g.fillRect(c + .975, r + (U ? 0 : .1), .05, D ? 1 : .8); if (D) g.fillRect(c, r + .975, 1, .05); } };
      if (tri) {
        const k = [at[(c - 1) + ',' + r], at[(c + 1) + ',' + r], at[c + ',' + (r + 1)]].filter(q => q === 'A').length > 1 ? col[1] : col[0], p = (off, f) => { g.fillStyle = f; g.beginPath(); for (let i = 0; i < 6; i += 2) g[i ? 'lineTo' : 'moveTo'](c + tri[i], r + tri[i + 1] - off * tri[i + 1]); g.closePath(); g.fill(); }; g.lineJoin = 'round'; p(0, dk(k, .28)); p(D ? 0 : .16, k);
        g.strokeStyle = lt(k, .38); g.lineWidth = .1; g.lineCap = 'round'; if (t === 'a' || t === 'b') { g.beginPath(); if (t === 'a') { g.moveTo(c + .16, r + .95); g.lineTo(c + .92, r + .19); } else { g.moveTo(c + .08, r + .19); g.lineTo(c + .84, r + .95); } g.stroke(); } return;
      }
      if (t === 'G') { body('#bfe9ff', false); this.r(c + .14, r + .16, .72, .6, .12, '#8fd3f7'); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.moveTo(c + .3, r + .72); g.lineTo(c + .6, r + .2); g.lineTo(c + .76, r + .2); g.lineTo(c + .46, r + .72); g.fill(); }
      else if (t === 'H') { body('#a7b0c6'); for (const [x, y] of [[.2, .24], [.8, .24], [.2, .72], [.8, .72]]) this.r(c + x - .06, r + y - .06, .12, .12, .06, '#6f7892'); }
      else if (t === 'D') { body(col[0], false); this.r(c + .1, r + (U ? .08 : .3), .8, U ? .84 : .62, .1, '#2a3050'); }
      else if (t === 'S') { body(col[0]); this.r(c + .26, r + .3, .48, .74, .12, dk(col[0], .5)); g.strokeStyle = '#ffffff'; g.lineWidth = .09; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 4; i++) { g.moveTo(c + .36, r + .42 + i * .15); g.lineTo(c + .64, r + .5 + i * .15); } g.stroke(); }
      else if (P[t].jet) { const [jx, jy] = P[t].jet; g.save(); g.translate(c + .5, r + .5); g.rotate(Math.atan2(jy, jx)); this.r(-.52, -.3, .22, .6, .05, '#4a5273'); this.r(-.36, -.4, .72, .8, .16, '#c9d0e2'); this.r(-.36, -.4, .72, .66, .16, '#eef1f8'); this.r(-.08, -.4, .16, .66, 0, '#ff4d5e'); g.fillStyle = '#ff4d5e'; g.beginPath(); g.moveTo(.34, -.36); g.lineTo(.56, -.02); g.lineTo(.34, .32); g.fill(); g.restore(); }
      else if (t === 'F') { body(lt(col[0], .12)); this.r(c + .02, r + .42, .96, .2, 0, lt(col[0], .7)); }
      else if (t === 'U') { this.r(c - .04, r - .02, 1.08, 1.02, .3, dk(col[0], .25)); this.r(c - .04, r - .02, 1.08, .88, .3, col[0]); this.r(c + .12, r + .1, .76, .14, .07, lt(col[0], .35)); this.r(c + .42, r + .42, .16, .16, .08, col[1]); }
      else if (t === 'N') { g.strokeStyle = '#8089a5'; g.lineWidth = .05; g.beginPath(); g.moveTo(c + .5, r + 1); g.lineTo(c + .5, r + .5); g.stroke(); this.r(c - .15, r - .75, 1.3, 1.35, .62, dk(col[1], .2)); this.r(c - .15, r - .75, 1.3, 1.22, .6, col[1]); this.r(c + .1, r - .52, .24, .4, .12, lt(col[1], .6)); }
      else if (t === 'L') { this.r(c - .02, r + .3, 1.04, .36, .1, dk(col[1], .25)); this.r(c - .02, r + .3, 1.04, .26, .1, col[1]); }
      else if (t === 'X') { this.r(c, r + .2, .7, .6, .16, '#7b85a3'); this.r(c + .6, r + .34, .24, .32, .08, '#3d4562'); }
      else if (t === 'Y') { body('#3d4562'); g.strokeStyle = '#58e0c8'; g.lineWidth = .1; g.beginPath(); g.ellipse(c + .5, r + .46, .3, .13, .6, 0, TAU); g.ellipse(c + .5, r + .46, .3, .13, -.6, 0, TAU); g.stroke(); }
      else if (t === 'K') { body('#3a4058'); this.r(c + .2, r + .34, .6, .3, .08, '#ffd23e'); }
      else body(paint);
    }
    wheelPic(t, col) {
      const k = 'w' + t + col[1]; let s = this.sp.get(k); if (s) return s; const N = 160, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'); g.translate(N / 2, N / 2); g.scale(N / 2.2, N / 2.2);
      const c = (r, f) => { g.fillStyle = f; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); }, n = t === 'W' ? 12 : 10; g.fillStyle = t === 'M' ? '#c22f45' : '#171b2c'; for (let i = 0; i < n; i++) { g.rotate(TAU / n); g.fillRect(.78, -.15, .25, .3); } c(.92, t === 'M' ? '#e8485e' : '#2b3047'); c(.7, t === 'M' ? '#c22f45' : '#1d2136');
      c(.56, t === 't' ? '#7d869f' : col[1]); c(.44, t === 't' ? '#98a1b8' : lt(col[1], .3)); g.fillStyle = dk(col[1], .35); for (let i = 0; i < 5; i++) { g.rotate(TAU / 5); g.fillRect(.24, -.07, .15, .14); } c(.13, '#2b3047'); s = { cv }; this.sp.set(k, s); return s;
    }
    robot(x, y, s, col, o = {}) {   // the driver: a robot, so nobody ever gets hurt
      const g = this.g; g.save(); g.translate(x, y); g.scale(s, s); if (o.a) g.rotate(o.a); this.r(-.04, -.78, .08, .3, 0, '#8089a5'); this.r(-.1, -.92, .2, .2, .1, o.fly ? '#ffd23e' : col[1]); this.r(-.45, -.52, .9, .94, .24, '#b7bfd4'); this.r(-.45, -.52, .9, .82, .24, '#f1f4fb'); this.r(-.33, -.3, .68, .42, .13, '#1c2340');
      const blink = (this.t + (o.id || 0)) % 3.4 < .12, h = o.fly ? .27 : blink ? .05 : .2, ex = o.look || 0; if (o.dizzy) { g.strokeStyle = '#58e0ff'; g.lineWidth = .07; g.lineCap = 'round'; for (const e of [-.14, .18]) { g.beginPath(); g.moveTo(e - .07, -.16); g.lineTo(e + .07, -.02); g.moveTo(e + .07, -.16); g.lineTo(e - .07, -.02); g.stroke(); } } else for (const e of [-.18, .1]) this.r(e + ex * .06, -.09 - h / 2, .13, h, .05, '#58e0ff'); g.restore();
    }
    // a and b: how far between the last step and this one (so it looks smooth on every screen)
    pos(b, a) { return [b.ox + (b.x - b.ox) * a, b.oy + (b.y - b.oy) * a, b.oc + (b.c - b.oc) * a, b.os + (b.s - b.os) * a]; }
    car(r, a, col, ghost) {
      const g = this.g, w = r.w, c = r.c, ch = r.ch; if (ghost) g.globalAlpha = .36;
      const ws = c.ws.filter(q => q.on).map(q => ({ q, p: this.pos(w.bs[q.b], a), r: w.bs[q.b].r }));
      if (r.over !== 'crash') {
        const [x, y, C, S] = this.pos(ch, a), sp = this.sprite(ch.cells, col); g.save(); g.transform(C, S, -S, C, x, y);
        if (r.fire) for (const q of ch.cells) if (P[q.t].jet) { const [jx, jy] = P[q.t].jet; for (let i = 0; i < 4; i++) { const n = hash(Math.floor(this.t * 40) + i, q.c), d = .32 + i * .2, s = (.34 - i * .06) * (.7 + n * .6); this.r(q.x - jx * d - s / 2 + (n - .5) * .08, q.y - jy * d - s / 2 + (n - .5) * .12, s, s, s * .3, ['#ffffff', '#ffe066', '#ffa62e', '#ff5a3c'][i]); } }
        for (const { q, p } of ws) { const j = w.js[q.j], lx = (p[0] - x) * C + (p[1] - y) * S, ly = -(p[0] - x) * S + (p[1] - y) * C; g.strokeStyle = '#39405e'; g.lineWidth = .16; g.beginPath(); g.moveTo(j.ax - j.ux * .4, j.ay - j.uy * .4); g.lineTo(lx, ly); g.stroke(); }
        g.drawImage(sp.cv, sp.x - c.cx, sp.y - c.cy, sp.w, sp.h);
        for (const q of ch.cells) if (q.t === 'D') { const open = !ch.cells.some(e => e.c === q.c && e.r === q.r - 1); this.robot(q.x, q.y + (open ? -.13 : .02), open ? .5 : .4, col, { fly: !!r.airN && r.airN > 20, look: Math.max(-1, Math.min(1, ch.vx / 8)), id: ghost ? 1 : 0 }); } else if (q.t === 'X') { const n = Math.abs(Math.sin(this.t * 30)) * .8 + .15; this.r(q.x + .2, q.y - n * .55, .08, n * 1.1, .04, '#e9edf5'); }
        g.restore();
        const T = ws.filter(e => e.q.t === 't'); if (T.length > 1) this.belt(T, C, S, col);
      }
      for (const { q, p, r: rad } of ws) { g.save(); g.transform(p[2], p[3], -p[3], p[2], p[0], p[1]); g.drawImage(this.wheelPic(q.t, col).cv, -rad * 1.1, -rad * 1.1, rad * 2.2, rad * 2.2); g.restore(); }
      if (r.over === 'crash') {   // the robot is fine: it floats down on its little parachute
        for (const q of c.ws) { const b = w.bs[q.b], p = this.pos(b, a); g.save(); g.transform(p[2], p[3], -p[3], p[2], p[0], p[1]); g.drawImage(this.wheelPic(q.t, col).cv, -b.r * 1.1, -b.r * 1.1, b.r * 2.2, b.r * 2.2); g.restore(); }
        const t = r.dead / 120, up = 3.4 * (1 - Math.pow(1 - Math.min(1, t * 1.6), 3)), x = ch.x + Math.min(2, Math.max(-2, ch.vx * .1)) * t, y = ch.y - up + Math.max(0, t - .7) * .8, sw = Math.sin(t * 2.4) * .22; g.save(); g.translate(x, y); g.rotate(sw * .6);
        if (t > .3) { const k = Math.min(1, (t - .3) * 4); g.strokeStyle = '#8089a5'; g.lineWidth = .035; g.beginPath(); for (const e of [-.8, -.3, .3, .8]) { g.moveTo(e * k, -1.25); g.lineTo(0, -.2); } g.stroke(); for (let i = 0; i < 5; i++) this.key((-1 + i * .4) * k, -1.75 - [0, .2, .28, .2, 0][i], .42 * k, .55, .12, i % 2 ? '#ffffff' : col[0], .07); }
        this.robot(0, 0, .55, col, { dizzy: t < .9 }); g.restore();
      }
      g.globalAlpha = 1;
    }
    belt(T, C, S, col) {   // the track of a tank: runs around all its rollers
      const g = this.g, ux = S, uy = -C, k = .06; T.sort((a, b) => a.q.c - b.q.c); const A = T[0], Z = T[T.length - 1], spin = Math.atan2(A.p[3], A.p[2]); g.beginPath();
      for (const e of T) g.lineTo(e.p[0] + ux * (e.r + k), e.p[1] + uy * (e.r + k)); g.arc(Z.p[0], Z.p[1], Z.r + k, Math.atan2(uy, ux), Math.atan2(-uy, -ux)); for (let i = T.length - 1; i >= 0; i--) { const e = T[i]; g.lineTo(e.p[0] - ux * (e.r + k), e.p[1] - uy * (e.r + k)); } g.arc(A.p[0], A.p[1], A.r + k, Math.atan2(-uy, -ux), Math.atan2(uy, ux)); g.closePath();
      g.fillStyle = 'rgba(23,27,44,.55)'; g.fill(); g.lineJoin = 'round'; g.strokeStyle = '#171b2c'; g.lineWidth = .17; g.stroke(); g.strokeStyle = '#59627f'; g.lineWidth = .1; g.setLineDash([.16, .16]); g.lineDashOffset = -spin * A.r; g.stroke(); g.setLineDash([]);
    }
    // ---- little flying blocks: dust, sparks, splashes, confetti ----
    puff(x, y, n, cols, v = 3, up = 1, size = .22, life = .7) { if (this.calm) n = Math.ceil(n / 3); for (let i = 0; i < n && this.bits.length < 260; i++) { const a = Math.random() * TAU, s = v * (.3 + Math.random()); this.bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - up * v * .6, l: life * (.6 + Math.random() * .7), m: life, s: size * (.6 + Math.random() * .8), c: cols[Math.floor(Math.random() * cols.length)], a: Math.random() * 6, w: (Math.random() - .5) * 12 }); } }
    say(text, c = '#ffffff') { this.says.push({ text, c, t: 0 }); if (this.says.length > 3) this.says.shift(); }
    move(dt, g = 12) { this.t += dt; for (let i = this.bits.length - 1; i >= 0; i--) { const b = this.bits[i]; b.l -= dt; if (b.l <= 0) { this.bits[i] = this.bits[this.bits.length - 1]; this.bits.pop(); continue; } b.vy += g * dt * (b.g ?? 1); b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; } for (const s of this.says) s.t += dt; this.says = this.says.filter(s => s.t < 1.7); }

    // ---- the whole picture. v: { run, a, cam {x, y, w, fx, fy}, world, dark, col, ghosts [{run, col}], hints, touch } ----
    draw(v) {
      const g = this.g, { W, H } = this, { run, cam, a } = v, z = W / cam.w, set = v.dark ? NIGHT : DAY, X0 = cam.x - W * cam.fx / z, Y0 = cam.y - H * cam.fy / z, X1 = X0 + W / z, Y1 = Y0 + H / z; this.z = z; this.X0 = X0; this.Y0 = Y0;
      const w = run.w, tr = run.tr, see = (x, m = 3) => x > X0 - m && x < X1 + m, road = () => g.setTransform(this.k * z, 0, 0, this.k * z, -X0 * z * this.k, -Y0 * z * this.k), Z = R.ZONE, end = tr.endless, TH = x => set[end ? R.zoneOf(x) : v.world];
      // the endless road goes from world to world: each stretch has its own sky and its own ground
      const segs = []; if (end) for (let k = Math.max(0, Math.floor(X0 / Z)); k * Z < X1; k++) segs.push([k ? Math.max(X0, k * Z) : X0, Math.min(X1, (k + 1) * Z), R.zoneOf(k * Z + 1)]); else segs.push([X0, X1, v.world]); const many = segs.length > 1;
      for (const [p, q, wi] of segs) { g.setTransform(this.k, 0, 0, this.k, 0, 0); if (many) { g.save(); g.beginPath(); g.rect((p - X0) * z, 0, (q - p) * z + 1, H); g.clip(); } this.back(set[wi], wi, end ? cam.x % 4000 : cam.x, z, end ? -H * cam.fy / z : Y0); if (many) g.restore(); }
      road(); segs.forEach(([p, q, wi], i) => this.plants(run, set[wi], p + (i ? 3 : 0), q - (i < segs.length - 1 ? 3 : 0))); for (const L of w.loops) if (see(L.x, L.r + 2)) this.ring(L, true);
      for (const o of tr.o) this.stand(o, tr, see, run);
      for (const q of w.waters) if (see((q.x0 + q.x1) / 2, (q.x1 - q.x0) / 2 + 2)) { g.fillStyle = v.dark ? '#123a78' : '#2f8fe0'; g.fillRect(q.x0, q.y, q.x1 - q.x0, 9); }
      for (const [p, q, wi] of segs) { if (many) { g.save(); g.beginPath(); g.rect(p, Y0, q - p, Y1 - Y0); g.clip(); } this.ground(w, set[wi], p, q, Y0, Y1); if (many) g.restore(); } this.strips(tr, w, X0, X1);
      if (end) for (let k = Math.max(1, Math.floor(X0 / Z)); k * Z < X1 + 6; k++) if (k * Z < tr.h.length - 2) this.gate(k * Z, -R.base(tr.h, k * Z), set[R.zoneOf(k * Z + 1)]);
      for (const b of w.bs) if (b.on && b.cat !== R.VEH && see(b.x, b.br + 2)) this.thing(b, a, TH(b.x), v.col);
      this.items(run, see); if (!v.bare) { for (const q of v.ghosts || []) if (q.run.over !== 'crash' || q.run.dead < 40) this.car(q.run, 1, q.col, true); this.car(run, a, v.col); } for (const L of w.loops) if (see(L.x, L.r + 2)) this.ring(L, false);
      for (const q of w.waters) if (see((q.x0 + q.x1) / 2, (q.x1 - q.x0) / 2 + 2)) this.water(q, w, v.dark);
      for (const F of w.fans) if (see((F.x0 + F.x1) / 2, 8)) { g.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 9; i++) { const u = (this.t * .9 + hash(i, 3)) % 1, x = F.x0 + (F.x1 - F.x0) * (.08 + .84 * hash(i, 9)); g.globalAlpha = Math.sin(u * Math.PI) * .7; g.fillRect(x, F.y1 - 9 - u * (F.y1 - F.y0 - 9), .07, .9); } g.globalAlpha = 1; }
      for (const b of this.bits) { g.globalAlpha = Math.min(1, b.l / b.m * 2); g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = b.c; g.fillRect(-b.s / 2, -b.s / 2, b.s, b.s); g.restore(); } g.globalAlpha = 1;
      g.setTransform(this.k, 0, 0, this.k, 0, 0); if (v.hints) for (const o of tr.o) if (o[0] === 'H' && see(o[1], 9) && R.HINTS[o[2]]) this.sign(R.HINTS[o[2]][v.touch ? 0 : 1], (o[1] - X0) * z, (-R.base(tr.h, o[1]) - Y0) * z);
      if (v.mark && see(v.mark, 9) && v.mark < tr.h.length - 2) this.sign('Your best: ' + Math.round(v.mark - 5) + ' m', (v.mark - X0) * z, (-R.base(tr.h, v.mark) - Y0) * z);
      if (this.says.length) { const s = this.says[this.says.length - 1], k = Math.min(1, s.t * 7), fs = Math.min(34, W / 13); g.globalAlpha = Math.min(1, (1.7 - s.t) * 3); g.font = `800 ${Math.round(fs * (.7 + .3 * k + (k < 1 ? .15 : 0)))}px Rubik, sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = '#10162b'; const y = H * .27 - s.t * 12; g.strokeText(s.text, W / 2, y); g.fillStyle = s.c; g.fillText(s.text, W / 2, y); g.globalAlpha = 1; }
    }
    gate(x, y, th) {   // where the next world of the endless road begins
      for (let i = 0; i < 9; i++) this.key(x - .3, y - .55 - i * .6, .6, .6, .1, i % 2 ? '#ffffff' : th.cap === '#ffffff' ? '#58b4ff' : th.cap, .08); this.key(x - .55, y - 6.3, 1.1, 1.1, .3, '#ffc933', .14); this.r(x - .2, y - 5.95, .4, .34, .1, '#ffffff');
    }
    back(th, wi, cx, z, Y0) {
      const { W, H } = this, g = this.g, big = Math.max(.7, Math.min(1.3, W / 900)), hz = H * .66 - (Y0 + 9) * z * .06; g.fillStyle = th.sky; g.fillRect(0, 0, W, H);
      if (th.space || th.night) { g.fillStyle = '#ffffff'; for (let i = 0; i < 46; i++) { const s = 1.2 + hash(i, 1) * 1.8; g.globalAlpha = .35 + .5 * hash(i, 5); g.fillRect((hash(i, 2) * W * 1.3 - cx * .4) % (W * 1.02) + (hash(i, 2) * W * 1.3 - cx * .4 < 0 ? W * 1.02 : 0), hash(i, 3) * H * .62, s, s); } g.globalAlpha = 1; }
      const sx = W * .78, sy = H * .2, s = 58 * big; if (wi === 5) { this.r(sx - s, sy - s, s * 2, s * 2, s * .7, '#2f7fe0'); this.r(sx - s * .7, sy - s * .6, s * .8, s * .55, s * .16, '#58c46a'); this.r(sx + s * .05, sy + s * .05, s * .65, s * .6, s * .16, '#58c46a'); this.r(sx - s * .55, sy + s * .45, s * .5, s * .2, s * .1, '#ffffff'); } else { g.globalAlpha = .35; this.r(sx - s * .85, sy - s * .85, s * 1.7, s * 1.7, s * .5, th.sun); g.globalAlpha = 1; this.r(sx - s * .55, sy - s * .55, s * 1.1, s * 1.1, s * .32, th.sun); }
      if (wi !== 5) for (let i = 0; i < 5; i++) { const w = (90 + hash(i, 4) * 70) * big, x = ((hash(i, 8) * 1500 + i * 330 - cx * 2.2 - this.t * 4) % (W + 300) + W + 300) % (W + 300) - 170, y = H * (.08 + .3 * hash(i, 6)), h = w * .2; this.r(x, y, w, h, h * .45, th.cloud); this.r(x + w * .2, y - h * .62, w * .5, h, h * .45, th.cloud); }
      const px = v => Math.round(v * this.k) / this.k, col = (par, u, fn, c, cap, ch) => { const o = cx * z * par, i0 = Math.floor(o / u) - 1, n = Math.ceil(W / u) + 2; for (let i = i0; i <= i0 + n; i++) { const y = px(hz - fn(i) * big), x = px(i * u - o), w = px((i + 1) * u - o) - x; this.r(x, y, w, H, [u * .16, u * .16, 0, 0], cap); g.fillStyle = c; g.fillRect(x, y + ch, w, H); } };   // (on whole pixels, or thin lines show up between the blocks)
      const sm = (i, a, b, c) => .5 + .5 * Math.sin(i * a + c) * Math.cos(i * b + c * 2), q = 13, st = v => Math.round(v / q) * q, u = 46 * big;
      if (wi === 1) { const m = (i, k, s) => { const c = Math.floor(i / k), h = hash(c, s); return h < .4 ? 10 : 40 + st(h * 110) + (i % k === 0 || (i + 1) % k === 0 ? -13 : 0); }; col(.1, u, i => 50 + m(i, 5, 1), th.far, lt(th.far, .22), 12); col(.24, u * 1.2, i => 8 + m(i, 4, 2) * .8, th.mid, lt(th.mid, .2), 12); }
      else if (wi === 2) { const pk = (i, k, s) => { const c = Math.floor(i / k), d = Math.abs(i - c * k - (k - 1) / 2) / (k / 2); return (1 - d) * (90 + hash(c, s) * 110); }; col(.1, u * .7, i => 60 + st(pk(i, 11, 1)), th.far, '#ffffff', th.night ? 0 : 16); col(.24, u * .8, i => 12 + st(pk(i, 9, 2) * .8), th.mid, lt(th.mid, .55), 13); }
      else if (wi === 3) { const f = (i, s) => 40 + st(hash(Math.floor(i / 2), s) * 120) + (hash(i, s + 5) > .84 ? 42 : 0); col(.1, u * .8, i => 40 + f(i, 1), th.far, lt(th.far, .16), 9); const o = cx * z * .24, uu = u * 1.1; col(.24, uu, i => f(i, 2) * .85, th.mid, lt(th.mid, .16), 9); g.fillStyle = th.night ? '#ffd36b' : '#c9d2ee'; for (let i = Math.floor(o / uu) - 1; i < (o + W) / uu + 1; i++) for (let k = 0; k < 3; k++) if (hash(i, k + 20) > .45 && f(i, 2) * .85 > 34 + k * 24) g.fillRect(i * uu - o + uu * .3, hz - f(i, 2) * .85 * big + 22 + k * 22, uu * .34, 9); }
      else if (wi === 4) { g.fillStyle = th.far; g.fillRect(0, hz - 46 * big, W, H); g.fillStyle = lt(th.far, .3); for (let i = 0; i < 14; i++) g.fillRect(((i * 137 - cx * 1.6 + this.t * 9) % (W + 90) + W + 90) % (W + 90) - 50, hz - 36 * big + (i % 5) * 13, 34, 4); col(.16, u, i => { const k = hash(Math.floor(i / 6), 3); return k > .55 ? st(26 + (1 - Math.abs((i % 6 + 6) % 6 - 2.5) / 3) * 90 * k) : -40; }, th.night ? '#2b6a63' : '#7ccf9a', lt(th.night ? '#2b6a63' : '#7ccf9a', .2), 10); }
      else { col(.1, u, i => st(56 + sm(i, .31, .17, 1) * 110), th.far, lt(th.far, .2), 11); col(.24, u * 1.15, i => st(8 + sm(i, .43, .23, 4) * 92), th.mid, lt(th.mid, .2), 12); }
    }
    path(w, i0, i1, dy) { const g = this.g, gy = w.gy; g.moveTo(i0 * Q, gy[i0] + dy); for (let i = i0 + 1; i <= i1; i++) g.lineTo(i * Q, gy[i] + dy); }
    ground(w, th, X0, X1, Y0, Y1) {
      const g = this.g, gy = w.gy, n = gy.length, a = Math.max(0, Math.floor(X0 / Q) - 2), b = Math.min(n - 1, Math.ceil(X1 / Q) + 2), runs = []; let s = -1; for (let i = a; i <= b + 1; i++) { const ok = i <= b && gy[i] < NONE; if (ok && s < 0) s = i; if (!ok && s >= 0) { if (i - 1 > s || i <= b) runs.push([s, i - 1]); s = -1; } }
      g.lineJoin = 'round'; g.lineCap = 'butt'; g.fillStyle = th.soil; for (const [p, q] of runs) { g.beginPath(); this.path(w, p, q, .1); g.lineTo(q * Q, Y1 + 1); g.lineTo(p * Q, Y1 + 1); g.fill(); }
      const d1 = dk(th.soil, .13), d2 = lt(th.soil, .1); for (let x = Math.floor(X0); x <= X1; x++) { const i = x * 4 + 2, y = i >= 0 && i < n - 2 ? gy[i] : NONE; if (y >= NONE || gy[i - 2] >= NONE || gy[i + 2] >= NONE) continue; const top = Math.max(y, gy[i - 2], gy[i + 2]) + .62; for (let r = Math.max(Math.ceil(top), Math.floor(Y0)); r < Y1; r++) { const h = hash(x, r); if (h < .3) this.r(x + .08, r + .08, h < .1 ? 1.5 : .84, .78, .18, h < .18 ? d1 : d2); } }
      const e = dk(th.cap, .26), l = lt(th.cap, .3); for (const [p, q] of runs) { g.strokeStyle = e; g.lineWidth = .56; g.beginPath(); this.path(w, p, q, .29); g.stroke(); g.fillStyle = e; for (let i = p + 2; i < q - 2; i += 3) { const h = hash(i, 5); if (h > .4) g.fillRect(i * Q, gy[i] + .4, .42, .18 + h * .26); } g.strokeStyle = th.cap; g.lineWidth = .42; g.beginPath(); this.path(w, p, q, .2); g.stroke(); g.fillStyle = th.cap; for (let i = p + 1; i < q - 1; i += 2) if (hash(i, 8) > .55) g.fillRect(i * Q, gy[i] + .3, .3, .22); g.strokeStyle = l; g.lineWidth = .11; g.beginPath(); this.path(w, p, q, .05); g.stroke(); }
    }
    strips(tr, w, X0, X1) {
      const g = this.g, C = { I: ['#bfeaff', '#ffffff'], U: ['#6d4a2c', '#8a6240'], E: ['#3c4461', '#ffcf3e'], Z: ['#ffc21f', '#5a3b00'], J: ['#ff4d6d', '#ffffff'] };
      for (const o of tr.o) { const c = C[o[0]]; if (!c || o[1] > X1 || o[1] + o[2] < X0) continue; let p = Math.max(0, Math.round(o[1] * 4)), q = Math.min(w.gy.length - 1, Math.round((o[1] + o[2]) * 4)); while (p < q && w.gy[p] >= NONE) p++; while (q > p && w.gy[q] >= NONE) q--; if (q - p < 2) continue;
        g.lineCap = 'round'; g.strokeStyle = dk(c[0], .3); g.lineWidth = .44; g.beginPath(); this.path(w, p, q, .24); g.stroke(); g.strokeStyle = c[0]; g.lineWidth = .32; g.beginPath(); this.path(w, p, q, .17); g.stroke(); g.lineCap = 'butt'; const m = o[0], t = this.t; g.strokeStyle = c[1];
        if (m === 'I') { g.lineWidth = .08; g.setLineDash([.7, .9, .25, 1.3]); g.beginPath(); this.path(w, p, q, .12); g.stroke(); } else if (m === 'U') { g.lineWidth = .1; g.setLineDash([.25, .8]); g.beginPath(); this.path(w, p, q, .15); g.stroke(); }
        else { g.lineWidth = m === 'J' ? .3 : .24; g.setLineDash(m === 'J' ? [.5, .5] : [.22, .55]); g.lineDashOffset = m === 'J' ? 0 : -t * (m === 'Z' ? 4 : 3) * (o[3] < 0 ? -1 : 1); g.beginPath(); this.path(w, p, q, .17); g.stroke(); g.lineDashOffset = 0; } g.setLineDash([]);
      }
    }
    ring(L, left) {   // a loop: colored blocks in a circle. Its left half stands behind the car, its right half in front
      const g = this.g, n = Math.round(L.r * 5.4 / 2) * 2, d = TAU / n; g.lineCap = 'butt'; for (let i = 0; i < n; i++) { const a = Math.PI / 2 - (i + 1) * d, m = a + d / 2; if ((Math.cos(m) < 0) !== left) continue; if (Math.sin(m) > .985) continue; g.strokeStyle = dk(i % 2 ? '#ff4d5e' : '#ffffff', .3); g.lineWidth = .5; g.beginPath(); g.arc(L.x, L.y, L.r + .27, a, a + d + .005); g.stroke(); g.strokeStyle = i % 2 ? '#ff4d5e' : '#ffffff'; g.lineWidth = .36; g.beginPath(); g.arc(L.x, L.y, L.r + .19, a, a + d + .005); g.stroke(); }
    }
    water(q, w, dark) {
      const g = this.g, i0 = Math.round(q.x0 * 4), i1 = Math.round(q.x1 * 4); g.fillStyle = dark ? 'rgba(40,110,200,.5)' : 'rgba(64,160,240,.5)'; g.beginPath(); g.moveTo(q.x0, q.y); for (let i = i0; i <= i1; i++) { const y = w.gy[i]; g.lineTo(i * Q, y >= NONE ? q.y + 9 : Math.max(q.y, y)); } g.lineTo(q.x1, q.y); g.fill(); g.fillStyle = dark ? '#7db8ff' : '#e4f6ff'; for (let x = q.x0; x < q.x1 - .4; x += .8) g.fillRect(x, q.y - .05 + Math.sin(this.t * 3 + x) * .06, .55, .1);
    }
    decoOf(run, i, th) {   // plants and other small things: always the same ones at the same place
      let m = this.deco.get(run.tr); if (!m) this.deco.set(run.tr, m = new Map()); if (m.has(i)) return m.get(i); const h = run.tr.h; let d = null;
      if (hash(i, 77) < .24 && i > 2 && i < h.length - 3 && h[i - 1] != null && h[i] != null && h[i + 1] != null && Math.abs(h[i + 1] - h[i - 1]) < .7 && !run.tr.o.some(o => o[0] === 'L' ? Math.abs(o[1] - i) < 3 : 'BKWMSPDFV'.includes(o[0]) && i > o[1] - 2 && i < o[1] + (o[0] === 'P' ? o[3] : +o[2] || 0) + 2) && Math.abs(run.tr.f - i) > 3) d = { k: th.deco[Math.floor(hash(i, 5) * th.deco.length)], y: -h[i], s: .8 + hash(i, 6) * .5 };
      m.set(i, d); return d;
    }
    plants(run, th, X0, X1) {
      const g = this.g, k = this.key.bind(this), L = th.leaf, wood = th.night ? '#5b4636' : '#94673f', st = th.night ? '#6b7392' : '#aab2c8', snow = th.night ? '#c3d0ee' : '#ffffff';
      for (let i = Math.max(0, Math.floor(X0) - 3); i <= X1 + 3; i++) {
        const d = this.decoOf(run, i, th); if (!d) continue; g.save(); g.translate(i, d.y + .1); g.scale(d.s, d.s);
        switch (d.k) {
          case 'tree': k(-.15, -1.3, .3, 1.4, .06, wood); k(-.95, -2.4, 1.9, 1.35, .3, L, .16); k(-.6, -3.2, 1.2, 1.1, .28, lt(L, .16), .14); break;
          case 'bush': k(-.75, -.6, 1.5, .7, .25, L); k(-.35, -.95, .8, .6, .22, lt(L, .16)); break;
          case 'flower': g.fillStyle = L; g.fillRect(-.04, -.6, .08, .6); { const c = ['#ff6b8b', '#ffd23e', '#ffffff', '#b78bff'][i & 3]; this.r(-.22, -.86, .44, .44, .12, c); this.r(-.09, -.73, .18, .18, .05, '#ff9d2e'); } break;
          case 'fence': for (const x of [-.8, 0, .8]) k(x - .09, -.8, .18, .85, .05, lt(wood, .3)); this.r(-1, -.62, 2, .14, .05, lt(wood, .4)); this.r(-1, -.34, 2, .14, .05, lt(wood, .4)); break;
          case 'rock': k(-.6, -.5, 1.2, .6, .18, st); k(-.2, -.75, .65, .5, .16, lt(st, .15)); break;
          case 'cactus': k(-.22, -2, .44, 2.1, .2, L); k(-.8, -1.35, .7, .3, .12, L); k(-.8, -1.8, .3, .7, .14, L); k(.15, -1, .7, .3, .12, L); k(.55, -1.55, .3, .8, .14, L); break;
          case 'dry': g.strokeStyle = wood; g.lineWidth = .1; g.beginPath(); for (const [x, y] of [[-.6, -.8], [-.25, -1.1], [.2, -1], [.6, -.7]]) { g.moveTo(0, 0); g.lineTo(x, y); } g.stroke(); break;
          case 'pine': k(-.13, -.6, .26, .7, .05, wood); for (const [w, y] of [[1.9, -1.25], [1.45, -1.95], [.95, -2.6]]) { k(-w / 2, y, w, .8, .16, L, .1); this.r(-w / 2, y, w, .26, .12, snow); } break;
          case 'snowman': k(-.5, -.75, 1, .85, .28, snow); k(-.34, -1.35, .68, .65, .22, snow); this.r(-.3, -1.62, .6, .16, .04, '#2b3047'); this.r(-.2, -1.95, .4, .36, .05, '#2b3047'); this.r(-.16, -1.16, .09, .09, 0, '#2b3047'); this.r(.08, -1.16, .09, .09, 0, '#2b3047'); this.r(.02, -1.02, .3, .1, .04, '#ff9d2e'); break;
          case 'crystal': for (const [x, h, w] of [[-.3, 1.1, .34], [.12, 1.6, .4], [.5, .8, .3]]) k(x - w / 2, -h, w, h, .1, '#8fe3ff'); break;
          case 'barrel': k(-.4, -.95, .8, 1, .14, ['#3d8bff', '#ff7a3c', '#35b57a'][i % 3]); this.r(-.4, -.66, .8, .1, 0, '#ffffff'); break;
          case 'lamp': g.fillStyle = '#525b7d'; g.fillRect(-.06, -2.6, .12, 2.7); this.r(-.06, -2.7, .9, .12, .05, '#525b7d'); this.r(.5, -2.62, .4, .24, .08, '#ffe066'); if (th.night) { g.globalAlpha = .16; g.fillStyle = '#ffe066'; g.beginPath(); g.moveTo(.55, -2.4); g.lineTo(.85, -2.4); g.lineTo(1.7, 0); g.lineTo(-.3, 0); g.fill(); g.globalAlpha = 1; } break;
          case 'pipe': k(-.35, -1.5, .7, 1.6, .06, '#6c77a0'); k(-.5, -1.7, 1, .4, .08, '#7f8ab5'); break;
          case 'gear': g.save(); g.translate(0, -.7); g.rotate(this.t * .6 * (i % 2 ? 1 : -1)); for (let q = 0; q < 8; q++) { g.rotate(TAU / 8); this.r(.5, -.14, .3, .28, .05, '#59638a'); } this.r(-.6, -.6, 1.2, 1.2, .6, '#6c77a0'); this.r(-.2, -.2, .4, .4, .2, '#3a4262'); g.restore(); break;
          case 'palm': for (let q = 0; q < 5; q++) k(-.13 + q * q * .035, -.55 - q * .5, .28, .56, .07, q % 2 ? wood : lt(wood, .12)); g.translate(.5, -2.75); for (const [x, y, w] of [[-1.35, .05, 1.2], [.1, .05, 1.2], [-1, -.32, 1], [0, -.32, 1], [-.3, -.55, .7]]) k(x, y, w, .3, .13, L); break;
          case 'parasol': g.fillStyle = '#ffffff'; g.fillRect(-.05, -1.9, .1, 2); for (let q = 0; q < 5; q++) k(-1.05 + q * .42, -2.05 - [0, .16, .22, .16, 0][q], .44, .5, .12, q % 2 ? '#ffffff' : ['#ff6b8b', '#3d8bff'][i % 2], .08); break;
          case 'shell': this.r(-.28, -.3, .56, .4, .18, '#ffb3c7'); this.r(-.04, -.28, .08, .32, 0, '#ff8fb0'); break;
          case 'crater': this.r(-1.1, -.12, 2.2, .3, .15, dk(th.cap, .2)); this.r(-.8, -.04, 1.6, .16, .08, dk(th.cap, .4)); break;
          case 'dome': this.r(-1, -.95, 2, 1.1, [.9, .9, 0, 0], '#9fd8ff'); this.r(-.7, -.6, .5, .34, .1, '#ffffff'); k(-1.15, -.2, 2.3, .34, .1, '#c9cee4'); break;
          case 'mast': g.fillStyle = '#aab2c8'; g.fillRect(-.05, -2.2, .1, 2.3); this.r(-.5, -2.4, 1, .3, .12, '#e9edf5'); this.r(-.09, -2.72, .18, .18, .09, Math.sin(this.t * 4 + i) > 0 ? '#ff4d5e' : '#7a2836'); break;
        }
        g.restore();
      }
    }
    stand(o, tr, see, run) {   // things that stand still: flags, the finish, posts
      const [k, x, a, b] = o, g = this.g; if (!see(x + (typeof a === 'number' && k !== 'P' && k !== 'M' ? Math.max(0, a) / 2 : 0), 24)) return; const y = -R.base(tr.h, x);
      if (k === 'F') { const on = run.marks.indexOf(x) < run.flags; this.key(x - .09, y - 2.7, .18, 2.75, .06, '#e9edf5', 0); for (let i = 0; i < 4; i++) this.key(x + .09 + i * .33, y - 2.65 + Math.sin(this.t * 5 + i) * .07 * (i + 1) * .5, .35, .85, .07, on ? '#2fc26a' : '#ff9d2e', .08); }
      else if (k === 'B') { for (const e of [x, x + a]) { const q = -R.base(tr.h, e); this.key(e - .16, q - 1.15, .32, 1.3, .08, '#8a5b36'); } }
      else if (k === 'S') { const u = a * .13; this.key(x - .5, y - u * .55, 1, u * .55 + .1, .1, '#7a5cff'); this.key(x - .28, y - u, .56, u * .5, .1, '#9d86ff'); }
      else if (k === 'V') { g.save(); if (tr.h[Math.floor(x) + 1] == null) g.translate(0, 4); this.key(x, y - .12, a, .5, .1, '#59638a'); g.fillStyle = '#c9d2ee'; for (let i = 0; i < a; i++) { const n = Math.abs(Math.sin(this.t * 14 + i)) * .36; g.fillRect(x + i + .5 - n, y - .06, n * 2, .12); } g.restore(); }
      else if (k === 'A') { g.strokeStyle = '#59638a'; g.lineWidth = .16; g.beginPath(); g.moveTo(x - 1.4, y); g.lineTo(x, y - a - .85); g.lineTo(x + 1.4, y); g.globalAlpha = .55; g.stroke(); g.globalAlpha = 1; }
      else if (k === 'M') { const [, X, Y, w, dx, dy] = o, cx = X + w / 2; g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = .1; g.setLineDash([.3, .35]); g.beginPath(); g.moveTo(cx, -Y + .25); g.lineTo(cx + dx, -Y - dy + .25); g.stroke(); g.setLineDash([]); }
    }
    finish(tr, see) { const x = tr.f, y = -R.base(tr.h, x); if (!see(x, 4)) return; for (const e of [-.05, 3.4]) for (let i = 0; i < 8; i++) this.r(x + e, y - 4 + i * .5, .5, .51, .06, i % 2 ? '#ffffff' : '#20263f'); for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) this.r(x - .05 + i * .494, y - 4.9 + j * .5, .5, .51, .06, (i + j) % 2 ? '#ffffff' : '#20263f'); }
    thing(b, a, th, col) {
      const g = this.g, [x, y, C, S] = this.pos(b, a), k = b.kind, w = b.w0, h = b.h0; g.save(); g.transform(C, S, -S, C, x, y);
      if (k === 'plank') { const l = b.seg; g.strokeStyle = '#7a5232'; g.lineWidth = .06; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -.8); g.moveTo(-l, -.8); g.lineTo(l, -.8); g.stroke(); this.key(-l + .02, 0, l * 2 - .04, .24, .07, '#c08a54', .07); }
      else if (k === 'saw') { this.key(-w / 2, 0, w, .3, .1, '#ffb62e', .08); g.fillStyle = '#ffffff'; for (const e of [-w / 2 + .3, w / 2 - .7]) g.fillRect(e, 0, .4, .22); }
      else if (k === 'crate') { this.key(-.45, -.45, .9, .9, .12, '#e0a055', .1); g.strokeStyle = '#b87636'; g.lineWidth = .08; g.strokeRect(-.31, -.31, .62, .55); g.beginPath(); g.moveTo(-.31, .24); g.lineTo(.31, -.31); g.stroke(); }
      else if (k === 'tnt') { this.key(-.45, -.45, .9, .9, .12, '#ff4d5e', .1); this.r(-.45, -.17, .9, .3, 0, '#ffffff'); this.r(-.14, -.15, .26, .26, .13, '#20263f'); this.r(.04, -.24, .07, .14, 0, '#ff9d2e'); }
      else if (k === 'crumb') { const n = b.cr > 0 ? Math.sin(this.t * 60) * .04 : 0; this.key(-.49 + n, 0, .98, .72, .12, mix(th.cap, '#c98a4a', .35), .1); g.strokeStyle = dk(th.cap, .45); g.lineWidth = .05; g.beginPath(); g.moveTo(-.2 + n, .02); g.lineTo(-.05, .25); g.lineTo(-.25, .5); g.moveTo(.25, .05); g.lineTo(.1, .3); g.stroke(); }
      else if (k === 'mover') { this.key(-w / 2, 0, w, .5, .14, '#ffb62e', .1); g.fillStyle = '#2b3047'; for (let i = .35; i < w - .3; i += .8) { g.beginPath(); g.moveTo(-w / 2 + i, .12); g.lineTo(-w / 2 + i + .28, .12); g.lineTo(-w / 2 + i + .12, .32); g.lineTo(-w / 2 + i - .16, .32); g.fill(); } for (const e of [-w / 2 + .5, w / 2 - .5]) { this.r(e - .2, .48, .4, .18, .05, '#59638a'); const f = .2 + hash(Math.floor(this.t * 30), Math.floor(e * 9)) * .25; this.r(e - .11, .66, .22, f, .06, '#6fe3ff'); } }
      else if (k === 'block' || k === 'wall') { const y0 = k === 'wall' ? 4.6 : 0; for (let i = 0; i < w; i += 1) for (let j = y0; j < h; j += 1) { const e = Math.min(1, w - i), f = Math.min(1, h - j); this.key(-w / 2 + i + .02, j + .02, e - .04, f - .03, .13, k === 'wall' ? (Math.round(i + j) % 2 ? '#ff4d5e' : '#ffffff') : mix(th.soil, th.cap, (i * 3 + j) % 2 ? .28 : .42), .1); } }
      else if (k === 'ramp') { const l = Math.abs(w), p = [[0, w > 0 ? 0 : -h], [l, w > 0 ? -h : 0], [l, .1], [0, .1]]; g.fillStyle = '#ff7a3c'; g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1])); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = .16; g.beginPath(); g.moveTo(p[0][0], p[0][1] + .06); g.lineTo(p[1][0], p[1][1] + .06); g.stroke(); g.fillStyle = 'rgba(16,22,43,.16)'; for (let i = 1; i < l; i += 1) { const t = w > 0 ? i / l : 1 - i / l; g.fillRect(i, -h * t + .15, .08, h * t); } }
      else if (k === 'ball') { g.restore(); g.save(); const m = b.mv; g.strokeStyle = '#59638a'; g.lineWidth = .13; g.setLineDash([.22, .1]); g.beginPath(); g.moveTo(m.x, m.y); g.lineTo(x, y); g.stroke(); g.setLineDash([]); this.key(m.x - .3, m.y - .3, .6, .6, .14, '#ffb62e'); this.r(x - .75, y - .75, 1.5, 1.5, .75, '#20263f'); this.r(x - .75, y - .75, 1.5, 1.38, .7, '#39405e'); this.r(x - .42, y - .5, .36, .26, .12, '#7a84ab'); }
      else if (k === 'bar') { const n = Math.max(2, Math.round(w / .8)); for (let i = 0; i < n; i++) this.r(-w / 2 + i * w / n, -.17, w / n + .01, .34, .05, i % 2 ? '#ffffff' : '#ff4d5e'); this.r(-.32, -.32, .64, .64, .32, '#20263f'); this.r(-.16, -.16, .32, .32, .16, '#ffd23e'); }
      else if (k.startsWith('bit:')) { const t = k.slice(4), s = { B: col[0], A: col[1], G: '#bfe9ff', H: '#a7b0c6', S: dk(col[0], .2), F: lt(col[0], .2), U: col[0], N: col[1], L: col[1] }[t] || (P[t] && P[t].tri ? col[0] : '#c9d0e2'); if (P[t] && P[t].tri) { const p = b.ps[0]; g.fillStyle = s; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); g.lineTo(p[4], p[5]); g.fill(); } else this.key(-.23, -.23, .46, .46, .1, s, .07); }
      g.restore();
    }
    items(run, see) {
      const g = this.g; this.finish(run.tr, see);
      for (let i = 0; i < run.items.length; i++) { if (run.got[i]) continue; const [k, x, h] = run.items[i]; if (!see(x, 1)) continue; const y = -h + Math.sin(this.t * 3 + x) * .08; g.save(); g.translate(x, y);
        if (k === 'o') { const s = Math.cos(this.t * 2.6 + x * .4); g.scale(Math.abs(s) * .85 + .15, 1); const hex = (r, dy, c) => { g.fillStyle = c; g.beginPath(); for (let q = 0; q < 6; q++) g.lineTo(Math.cos(q * TAU / 6) * r, Math.sin(q * TAU / 6) * r + dy); g.fill(); }; hex(.42, .05, '#b87700'); hex(.42, -.02, '#ffc933'); hex(.3, -.02, '#ffe08a'); g.fillStyle = '#8a5a00'; g.beginPath(); g.arc(0, -.02, .15, 0, TAU); g.fill(); }
        else if (k === 'r') { this.key(-.3, -.5, .6, 1, .16, '#ff4d5e'); this.r(-.3, -.16, .6, .32, 0, '#ffffff'); g.fillStyle = '#ff7a2e'; g.beginPath(); g.moveTo(0, -.12); g.lineTo(.13, .06); g.lineTo(0, .14); g.lineTo(-.13, .06); g.fill(); this.r(-.14, -.66, .28, .2, .05, '#59638a'); }
        else { this.key(-.38, -.45, .76, .95, .12, '#35b57a'); this.r(-.24, -.26, .48, .5, .08, '#ffffff'); g.fillStyle = '#35b57a'; g.beginPath(); g.moveTo(0, -.2); g.lineTo(.12, .04); g.arc(0, .06, .12, 0, Math.PI); g.fill(); this.r(.02, -.62, .3, .2, .05, '#1d7a4f'); }
        g.restore(); }
    }
    sign(text, x, y) {   // a board next to the road that says what to do
      const g = this.g, big = Math.max(13, Math.min(17, this.W / 26)), max = Math.min(230, this.W * .5); g.font = `600 ${big}px Rubik, sans-serif`; const L = ['']; for (const w of text.split(' ')) { const t = L[L.length - 1] ? L[L.length - 1] + ' ' + w : w; if (g.measureText(t).width > max && L[L.length - 1]) L.push(w); else L[L.length - 1] = t; } const w = Math.max(...L.map(t => g.measureText(t).width)) + 26, h = L.length * big * 1.25 + 18, top = y - h - 3.1 * this.z; g.fillStyle = '#8a5b36'; g.fillRect(x - 4, top + h - 4, 8, y - top - h + 6); this.r(x - w / 2, top, w, h, 11, '#c9cfdf'); this.r(x - w / 2, top, w, h - 5, 11, '#ffffff'); g.fillStyle = '#10162b'; g.textAlign = 'center'; g.textBaseline = 'middle'; L.forEach((t, i) => g.fillText(t, x, top + 9 + big * .62 + i * big * 1.25)); g.textBaseline = 'alphabetic';
    }
    // A car standing still in a small canvas (menus). d: its drawing, col: its colors
    static still(cv, car, o = {}) {
      const A = new Art(cv), k = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth || cv.width, H = cv.clientHeight || cv.height; cv.width = W * k; cv.height = H * k; const all = R.readCar(car.d).filter(q => q.ok || o.all); if (!all.length) return; let x0 = 99, y0 = 99, x1 = 0, y1 = 0; for (const q of all) { const r = P[q.t].r || .25; x0 = Math.min(x0, q.x - r); x1 = Math.max(x1, q.x + r); y0 = Math.min(y0, q.y - r - (q.t === 'N' ? .4 : 0)); y1 = Math.max(y1, q.y + r); }
      const z = Math.min((W - 8) / (x1 - x0 + .1), (H - 8) / (y1 - y0 + .35), o.max || 60), g = A.g; g.setTransform(z * k, 0, 0, z * k, (W / 2 - (x0 + x1) / 2 * z) * k, (H - 5 - y1 * z) * k); if (o.dim) { g.filter = 'grayscale(1) brightness(.75)'; g.globalAlpha = .55; }
      const body = all.filter(q => !R.wheel(q.t)), ws = all.filter(q => R.wheel(q.t)), s = A.sprite(body, car.c); g.strokeStyle = '#39405e'; g.lineWidth = .16; for (const q of ws) if (q.ux != null) { g.beginPath(); g.moveTo(q.x - q.ux * .5, q.y - q.uy * .5); g.lineTo(q.x, q.y); g.stroke(); }
      g.drawImage(s.cv, s.x, s.y, s.w, s.h); for (const q of body) if (q.t === 'D') { const open = !body.some(e => e.c === q.c && e.r === q.r - 1); A.t = 1; A.robot(q.x, q.y + (open ? -.13 : .02), open ? .5 : .4, car.c, { look: 1 }); } else if (q.t === 'X') A.r(q.x + .2, q.y - .4, .08, .8, .04, '#aab2c8');
      const T = ws.filter(q => q.t === 't').map(q => ({ q, p: [q.x, q.y, 1, 0], r: P[q.t].r })); if (T.length > 1) A.belt(T, 1, 0, car.c); for (const q of ws) { const r = P[q.t].r * 1.1; g.drawImage(A.wheelPic(q.t, car.c).cv, q.x - r, q.y - r, r * 2, r * 2); }
    }
  }
  Object.assign(R, { Art, DAY, NIGHT, mix, dk, lt });
})(globalThis.RR);
