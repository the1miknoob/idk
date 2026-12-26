'use strict';
// The window onto the battlefield: camera, units, shots, explosions and fog. It only looks at the match, it never changes it.
{
const OF = globalThis.OF, { T, I, H } = OF, TAU = Math.PI * 2, N0 = 32, MAX = 900;
const dirOf = (x, y) => Math.round(Math.atan2(y, x) / TAU * N0) & 31, rand = (a, b) => a + Math.random() * (b - a), calm = () => GS.calm();
const UP = 1.15;   // how high aircraft fly
const FIRE = ['#fff3c4', '#ffd24a', '#ff9a2e', '#f2622c'], SMOKE = ['#5b6070', '#7a8090', '#3f4454'];

class View {
  constructor(canvas, sim, me = -1) {   // me = the player who is looking; -1 sees everything
    this.c = canvas; this.g = canvas.getContext('2d', { alpha: false }); this.pics = new OF.Pics(); this.restS = 0; this.restT = 0; this.cam = { x: 0, y: 0, z: 32 }; this.pad = { l: 0, t: 0, r: 0, b: 0 }; this.dpr = 1; this.cw = this.ch = 1; this.time = 0; this.slow = 0;
    this.vz = new Float32Array(MAX); this.ph = new Float32Array(MAX); this.kick = new Float32Array(MAX); this.seen = new Int32Array(MAX); this.os = []; this.ox = new Float64Array(9000); this.oy = new Float64Array(9000); this.oa = new Float32Array(9000); this.on = 0; this.list = []; this.watch(sim, me);
  }
  watch(sim, me = -1) {
    this.s = sim; this.me = me; this.team = me >= 0 ? sim.P[me].team : -1; this.land = new OF.Ground(sim, sim.map.theme); this.fx = []; this.bits = []; this.marks = []; this.pops = []; this.pings = []; this.shake = 0; this.seen.fill(0); this.miniBase = null; this.zone = null;
    const { w, h } = sim; this.cam.x = w / 2; this.cam.y = h / 2; this.fogC = document.createElement('canvas'); this.fogC.width = w; this.fogC.height = h * 2; this.fogG = this.fogC.getContext('2d', { willReadFrequently: true }); this.fogI = this.fogG.createImageData(w, h * 2); this.fogA = new Float32Array(w * h * 2).fill(255); this.fogT = 0;
    this.pk = new Uint16Array(w * h * 2); for (let j = 0; j < h * 2; j++) for (let x = 0; x < w; x++) this.pk[j * w + x] = Math.min(h - 1, this.land.pick(x + .5, (j + .5) / 2) | 0) * w + x;
    const d = [1, 3, 5].map(i => parseInt(OF.DARK.slice(i, i + 2), 16)), a = this.fogI.data; for (let n = 0; n < a.length; n += 4) { a[n] = d[0]; a[n + 1] = d[1]; a[n + 2] = d[2]; a[n + 3] = 255; } this.fog(1);
  }
  size(w, h) { let d = Math.min(2, devicePixelRatio || 1); d = Math.min(d, Math.sqrt(5e6 / Math.max(1, w * h))); this.cw = w; this.ch = h; this.dpr = d; const W = Math.round(w * d), Q = Math.round(h * d); if (this.c.width !== W || this.c.height !== Q) { this.c.width = W; this.c.height = Q; } }
  // ---- camera
  get mid() { const p = this.pad; return [p.l + (this.cw - p.l - p.r) / 2, p.t + (this.ch - p.t - p.b) / 2]; }
  hold() { const { cam: c, pad: p, s } = this, a = (this.cw - p.l - p.r) / 2 / c.z, b = (this.ch - p.t - p.b) / 2 / c.z, lim = (v, half, n) => n < half * 2 - 2 ? n / 2 : Math.max(half - 1.5, Math.min(n - half + 1.5, v)); c.x = lim(c.x, a, s.w); c.y = lim(c.y, b, s.h); }
  toWorld(px, py) { const [a, b] = this.mid, x = this.cam.x + (px - a) / this.cam.z, v = this.cam.y + (py - b) / this.cam.z; return [x, this.land.pick(x, v)]; }
  toScreen(x, y, z = this.land.z(x, y)) { const [a, b] = this.mid; return [(x - this.cam.x) * this.cam.z + a, (y - z - this.cam.y) * this.cam.z + b]; }
  zoom(f, px, py) { const [a, b] = this.mid, c = this.cam, x = c.x + (px - a) / c.z, y = c.y + (py - b) / c.z, lo = Math.max(9, Math.min((this.cw - this.pad.l - this.pad.r) / (this.s.w + 2), (this.ch - this.pad.t - this.pad.b) / (this.s.h + 2))); c.z = Math.max(lo, Math.min(76, c.z * f)); c.x = x - (px - a) / c.z; c.y = y - (py - b) / c.z; this.hold(); }
  look(x, y) { this.cam.x = x; this.cam.y = y - this.land.z(x, y); this.hold(); }
  sees(x, y) { return this.team < 0 || this.s.vis[this.team][(Math.max(0, Math.min(this.s.h - 1, y)) | 0) * this.s.w + (Math.max(0, Math.min(this.s.w - 1, x)) | 0)] === 2; }
  shows(i) { const s = this.s; if (this.team < 0) return true; const o = s.own[i]; if (o >= 0 && s.P[o].team === this.team) return true; return T[s.type[i]].b ? s.knows(this.team, i) : s.sees(this.team, i); }
  // What is under the finger? Units first, then buildings
  hit(px, py, touch, ok = () => true) {
    const { s, cam } = this, [a, b] = this.mid, x = cam.x + (px - a) / cam.z, v = cam.y + (py - b) / cam.z; let best = -1, bd = 1;
    for (let i = 0; i < s.top; i++) { if (!s.on[i]) continue; const t = T[s.type[i]]; if (t.b || !this.shows(i) || !ok(i)) continue; const r = Math.max(t.r * 1.15, (touch ? 23 : 12) / cam.z), ex = s.x[i] - x, ey = s.y[i] - this.vz[i] - (t.cls === 2 ? .7 : .14) - v, d = Math.sqrt(ex * ex + ey * ey) / r; if (d < bd) { bd = d; best = i; } } if (best >= 0) return best;
    for (let i = 0; i < s.top; i++) { if (!s.on[i]) continue; const t = T[s.type[i]]; if (!t.b || !this.shows(i) || !ok(i)) continue; const y = s.y[i] - this.vz[i], m = touch && t.bw < 2 ? .25 : .02; if (Math.abs(s.x[i] - x) < t.bw / 2 + m && v < y + t.bh / 2 + m && v > y - t.bh / 2 - .75 && s.y[i] > bd) { bd = s.y[i]; best = i; } } return best;
  }
  // ---- fog
  fog(now) { const { s, fogA: A, fogI: im, pk, team } = this, v = team < 0 ? null : s.vis[team], d = im.data; let ch = false; for (let n = 0; n < A.length; n++) { const k = v ? v[pk[n]] : 2, to = k === 2 ? 0 : k ? 104 : 255, a = A[n]; if (a !== to) { const b = now || Math.abs(to - a) < 6 ? to : a + (to - a) * .34; A[n] = b; d[n * 4 + 3] = b; ch = true; } } if (ch || now) this.fogG.putImageData(im, 0, 0); }
  mist(g, S, X0, Y0, X1, Y1, sx, sy) {   // only where there is fog; big dark places are simply filled
    const { fogA: A } = this, { w, h } = this.s, N = 4, p = new Path2D(); let some = 0, full = 0; g.fillStyle = OF.DARK; const a0 = Math.max(0, X0 / N | 0), a1 = Math.min(Math.ceil(w / N) - 1, X1 / N | 0), b0 = Math.max(0, Y0 / N | 0), b1 = Math.min(Math.ceil(h / N) - 1, Y1 / N | 0);
    for (let b = b0; b <= b1; b++) { let run = -1; for (let a = a0; a <= a1 + 1; a++) { let lo = 255, hi = 0; if (a <= a1) for (let y = Math.max(0, b * N * 2 - 1); y <= Math.min(h * 2 - 1, (b + 1) * N * 2); y++) for (let x = Math.max(0, a * N - 1), n = y * w + x; x <= Math.min(w - 1, (a + 1) * N); x++, n++) { const v = A[n]; if (v < lo) lo = v; if (v > hi) hi = v; } const x0 = Math.round(sx(a * N)), y0 = Math.round(sy(b * N)), x1 = Math.round(sx(Math.min(w, (a + 1) * N))), y1 = Math.round(sy(Math.min(h, (b + 1) * N))); if (a <= a1 && lo > 254) { if (run < 0) run = x0; } else { if (run >= 0) { g.fillRect(run, y0, x0 - run, y1 - y0); run = -1; full++; } if (a <= a1 && hi > 0) { p.rect(x0, y0, x1 - x0, y1 - y0); some++; } } } }
    if (some) { g.save(); g.clip(p); g.imageSmoothingEnabled = true; g.drawImage(this.fogC, sx(0), sy(0), w * S, h * S); g.restore(); }
  }
  // ---- what happens: shots, hits, explosions
  bit(x, y, z, vx, vy, vz, t, s, c, k = 0) { if (this.bits.length < (this.slow > 1 ? 160 : 460)) this.bits.push({ x, y, z, vx, vy, vz, t, T: t, s, c, k }); }
  boom(x, y, r, o = {}) {
    const z = o.z ?? this.land.z(x, y), n = Math.round((o.n ?? 9 + r * 7) * (this.slow > 1 ? .4 : 1)), P = o.c || FIRE; this.fx.push({ k: 'boom', x, y, z, r, t: .32 + r * .07, T: .32 + r * .07, c: o.glow });
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = rand(.6, 2.6) * Math.sqrt(r); this.bit(x, y, z + .1, Math.cos(a) * v, Math.sin(a) * v * .8, rand(1.2, 3.6) * Math.sqrt(r), rand(.3, .75), rand(.05, .13) * Math.sqrt(r + .3), P[i % P.length], 0); }
    if (!o.glow) for (let i = 0; i < 3 + r * 3; i++) this.bit(x + rand(-.4, .4) * r, y + rand(-.3, .3) * r, z + .15, rand(-.2, .2), rand(-.15, .05), rand(.4, 1), rand(.7, 1.5), rand(.16, .3) * Math.sqrt(r), SMOKE[i % 3], 1);
    if (r > .7 && !o.air) { this.marks.push({ x, y, r: r * .75, t: 40 }); if (this.marks.length > 70) this.marks.shift(); } if (r > 1.3 && !calm()) { const [a, b] = this.toScreen(x, y); if (a > 0 && b > 0 && a < this.cw && b < this.ch) this.shake = Math.min(9, this.shake + r * 1.7); }
  }
  gunZ(i) { const t = T[this.s.type[i]]; return this.vz[i] + (t.b ? t.bw > 1 ? .75 : .56 : t.cls === 2 ? 1.1 : t.cls === 3 ? .1 : t.men ? .2 : .4); }
  glow(own) { return ['#9cc9ff', '#ffaba3', '#ffe08a', '#d9bcff'][own % 4]; }
  event(o) {
    const s = this.s, X = o.x, Y = o.y;
    switch (o.e) {
      case 'shot': {
        const i = o.i, t = T[s.type[i]]; if (!this.sees(o.x0, o.y0) && !this.sees(o.x1, o.y1)) return; let { x0, y0, x1, y1 } = o, z0 = this.gunZ(i), z1 = (o.j >= 0 ? this.vz[o.j] + (T[s.type[o.j]].b ? .3 : .16) : this.land.z(x1, y1)); const f = o.fx, g = this.glow(o.own); this.kick[i] = 1;
        if (t.men) { const m = OF.FORM[t.men][(Math.random() * t.men) | 0], c = s.bx[i], d = s.by[i]; x0 = s.x[i] + m[0] * c - m[1] * d + c * .2; y0 = s.y[i] + m[0] * d + m[1] * c + d * .2; }
        else if (!o.jump) { const e = t.b ? .66 : t.cls === 2 ? 1.1 : t.cls === 3 ? .3 : .7; x0 = s.x[i] + s.ux[i] * e; y0 = s.y[i] + s.uy[i] * e; }
        if (o.jump) z0 = z1;
        if (f === 'bullet') { this.fx.push({ k: 'tr', x0, y0, z0, x1: x1 + rand(-.15, .15), y1: y1 + rand(-.15, .15), z1, t: .1, T: .1, c: '#ffeeb0' }); this.flash(x0, y0, z0, .11); }
        else if (f === 'zap') this.fx.push({ k: 'ray', x0, y0, z0, x1, y1, z1, t: .1, T: .1, c: g, w: .045 });
        else if (f === 'lance') this.fx.push({ k: 'ray', x0, y0, z0, x1, y1, z1, t: .26, T: .26, c: g, w: .11 });
        else if (f === 'beam') this.fx.push({ k: 'ray', x0, y0, z0, x1, y1, z1, t: .2, T: .2, c: g, w: .12 });
        else if (f === 'burn') { this.fx.push({ k: 'ray', x0, y0, z0, x1, y1, z1, t: .22, T: .22, c: o.heat > 2 ? '#ff9b52' : o.heat > 1.4 ? '#ffd27a' : g, w: .06 + .05 * o.heat }); if (Math.random() < .5) this.bit(x1, y1, z1, rand(-.8, .8), rand(-.8, .4), rand(.6, 2), .35, .06, FIRE[1], 0); }
        else if (f === 'sweep') { this.fx.push({ k: 'ray', x0, y0, z0, x1, y1, z1, t: .28, T: .28, c: g, w: .26 }); this.boom(x1, y1, .6, { n: 5, glow: g, c: ['#ffffff', g] }); }
        else if (f === 'arc') this.fx.push({ k: 'arc', x0, y0, z0, x1, y1, z1, t: .2, T: .2, c: g, s: Math.random() });
        else if (f === 'flak') { this.fx.push({ k: 'tr', x0, y0, z0, x1, y1, z1: z1 + .1, t: .12, T: .12, c: '#ffd98a' }); this.bit(x1 + rand(-.4, .4), y1 + rand(-.4, .4), z1 + .1, 0, 0, .15, .5, .22, '#4a5060', 1); this.flash(x0, y0, z0, .12); }
        else if (f === 'flare') { this.fx.push({ k: 'ray', x0, y0, z0, x1, y1, z1, t: .16, T: .16, c: '#fff0b8', w: .1 }); this.fx.push({ k: 'boom', x: x1, y: y1, z: z1, r: .5, t: .2, T: .2, c: g }); }
        else if (f !== 'bomb' && f !== 'comet') { this.flash(x0, y0, z0, f === 'big' ? .42 : f === 'lob' ? .34 : .2, o.own); if (f === 'lob' || f === 'big') for (let k = 0; k < 4; k++) this.bit(x0, y0, z0, s.ux[i] * rand(.4, 1.3) + rand(-.3, .3), s.uy[i] * rand(.4, 1.3) + rand(-.3, .3), rand(.1, .5), rand(.4, .8), .2, SMOKE[k % 3], 1); }
        if (f === 'zap' || f === 'beam' || f === 'lance') this.bit(x1, y1, z1, rand(-1, 1), rand(-1, .6), rand(.4, 1.6), .25, .06, g, 0); else if (f === 'bullet' && Math.random() < .4) this.bit(x1, y1, z1, rand(-.7, .7), rand(-.7, .3), rand(.6, 1.4), .25, .045, '#fff0c0', 0);
        break; }
      case 'hit': if (!this.sees(X, Y)) return; { const f = o.fx, g = '#eaf6ff', air = o.j >= 0 && T[s.type[o.j]].cls === 3; if (f === 'crystal' || f === 'comet') this.boom(X, Y, f === 'comet' ? 2.1 : 1.3, { glow: g, c: ['#ffffff', '#c9f4ff', '#a9d9ff'], n: f === 'comet' ? 26 : 14 }); else this.boom(X, Y, f === 'bomb' ? 2 : f === 'lob' ? 1.35 : f === 'big' ? 1.2 : f === 'hail' ? .85 : f === 'rocket' ? .5 : .42, { n: f === 'shell' ? 4 : undefined, z: air ? this.vz[o.j] : undefined, air }); } break;
      case 'die': {
        const t = T[I[o.k]]; if (!this.sees(X, Y) && !(t.b && this.team < 0) && s.own[o.i] !== this.me) return; const z = this.vz[o.i], c = o.own >= 0 ? OF.TEAM[o.own % 4] : '#a3a9b5';
        if (t.b) { const k = t.bw * t.bh; this.fx.push({ k: 'ruin', x: X, y: Y, r: Math.max(t.bw, t.bh) * .5, t: Math.min(1.4, .3 + k * .13), T: 1, n: 0 }); this.boom(X, Y, 1 + k * .16, { n: 14 + k * 3 }); for (let i = 0; i < 6 + k * 3; i++) this.bit(X + rand(-.5, .5) * t.bw, Y + rand(-.5, .5) * t.bh, z + .3, rand(-2.4, 2.4), rand(-2, 1.4), rand(1.5, 4.6), rand(.8, 1.6), rand(.1, .24), i % 3 ? '#dfe3ea' : c, 0); this.marks.push({ x: X, y: Y, r: Math.max(t.bw, t.bh) * .62, t: 60 }); }
        else if (t.men) for (let i = 0; i < 5; i++) this.bit(X + rand(-.2, .2), Y + rand(-.2, .2), z + .1, rand(-.9, .9), rand(-.8, .5), rand(.8, 1.9), rand(.4, .7), rand(.06, .1), i % 2 ? c : '#d9dde6', 0);
        else { this.boom(X, Y, t.cls === 2 ? 2.4 : .75 + t.r * .8, { z, air: t.cls === 3 }); for (let i = 0; i < (t.cls === 2 ? 22 : 8); i++) this.bit(X, Y, z + .2, rand(-2.2, 2.2), rand(-2, 1.4), rand(1.6, 4), rand(.7, 1.3), rand(.09, .18), i % 3 ? c : '#4a5162', 0); }
        break; }
      case 'cash': if (o.own === this.me || this.me < 0) this.pop(X, Y - .3, '+' + o.n, '#ffd24a'); break;
      case 'dig': { const x = o.n % s.w + .5, y = (o.n / s.w | 0) + .5; if (this.sees(x, y)) for (let i = 0; i < 2; i++) this.bit(x + rand(-.3, .3), y + rand(-.2, .2), this.land.z(x, y) + .1, rand(-.5, .5), rand(-.5, .2), rand(1, 2), .45, .07, s.gem[o.n] ? '#7ff0e4' : '#ffd24a', 0); break; }
      case 'heal': if (this.shows(o.i) && Math.random() < .5) this.fx.push({ k: 'ring', x: s.x[o.i], y: s.y[o.i], r: T[s.type[o.i]].heal.r, t: .5, T: .5, c: s.P[o.own].side ? '#9ff3ff' : '#8df0a0', a: .35 }); break;
      case 'jump': for (const [x, y] of [[X, Y], [o.X, o.Y]]) { this.fx.push({ k: 'boom', x, y, z: this.land.z(x, y), r: .8, t: .3, T: .3, c: '#d6f2ff' }); for (let i = 0; i < 6; i++) this.bit(x, y, .1, rand(-1, 1), rand(-1, 1), rand(1, 3), .5, .08, '#d6f2ff', 0); } break;
      case 'rank': if (this.shows(o.i)) { this.pop(s.x[o.i], s.y[o.i] - .3, '★'.repeat(o.r), '#ffd24a'); } break;
      case 'start': case 'built': if (this.shows(o.i)) { const t = T[s.type[o.i]]; for (let i = 0; i < 4 + t.bw * t.bh; i++) { const a = Math.random() * TAU; this.bit(s.x[o.i] + Math.cos(a) * t.bw * .5, s.y[o.i] + Math.sin(a) * t.bh * .5, this.land.z(s.x[o.i], s.y[o.i]), Math.cos(a) * .5, Math.sin(a) * .4, .3, rand(.4, .8), rand(.14, .24), '#cfc4ae', 1); } if (o.e === 'built') this.fx.push({ k: 'ring', x: s.x[o.i], y: s.y[o.i], r: t.bw * .8, t: .5, T: .5, c: '#ffffff', a: .7 }); } break;
      case 'taken': this.fx.push({ k: 'ring', x: X, y: Y, r: 2, t: .8, T: .8, c: OF.TEAM[o.own % 4], a: 1 }); break;
      case 'sold': for (let i = 0; i < 10; i++) this.bit(X + rand(-.6, .6), Y + rand(-.6, .6), .2, rand(-.8, .8), rand(-.8, .4), rand(1.4, 3), .8, .1, '#ffd24a', 0); break;
      case 'pow': { const r = OF.POWERS[o.k].r; if (o.own === this.me || this.sees(X, Y)) this.fx.push({ k: 'ring', x: X, y: Y, r, t: o.k === 'scan' ? 1.4 : .9, T: o.k === 'scan' ? 1.4 : .9, c: o.k === 'fix' ? '#8df0a0' : o.k === 'strike' ? '#ff7a5e' : '#bfeaff', a: 1 }); break; }
      case 'alarm': if (o.own === this.me) this.ping(X, Y, '#ff5a4a'); break;
    }
  }
  flash(x, y, z, r, own) { this.fx.push({ k: 'pif', x, y, z, r, t: .07, T: .07, c: own >= 0 && this.s.P[own].side ? '#e8fbff' : '#fff1b8' }); }
  pop(x, y, s, c) { if (this.pops.length < 24) this.pops.push({ x, y, s, c, t: 1.1 }); }
  ping(x, y, c) { this.pings.push({ x, y, c, t: 2.4 }); if (this.pings.length > 5) this.pings.shift(); }
  mark(x, y, c, big) { this.fx.push({ k: 'go', x, y, c, t: .55, T: .55, r: big ? .9 : .55 }); }
  // ---- one picture. a = how far between two steps of the match (0…1)
  op(s, x, y, a = 1) { if (!s || this.on > 8990) return; const n = this.on++; this.os[n] = s; this.ox[n] = x; this.oy[n] = y; this.oa[n] = a; }
  draw(a, dt, ui = {}) {
    const { g, s, cam, dpr, land, pics, vz, ph, kick } = this, W = this.c.width, Q = this.c.height; this.time += dt; const now = this.time, fancy = this.slow < 1;
    let S = cam.z * dpr; const still = S === this.restS || (Math.abs(S - this.lastS) < .02 ? (this.restT += dt) > .16 : (this.restT = 0, false)); if (still && S !== this.restS) { const q = Math.max(8, Math.round(S)); cam.z = q / dpr; S = q; this.restS = S; } this.lastS = S; if (still) pics.size(S); pics.start(3); let [mx, my] = this.mid; mx = Math.round(mx * dpr); my = Math.round(my * dpr);
    if (this.shake > .1) { mx += rand(-1, 1) * this.shake * dpr * .5; my += rand(-1, 1) * this.shake * dpr * .5; this.shake *= Math.pow(.0025, dt); }
    const X0 = (Math.round(cam.x * S) - mx) / S, Y0 = (Math.round(cam.y * S) - my) / S, X1 = X0 + W / S, Y1 = Y0 + Q / S, sx = x => (x - X0) * S, sy = y => (y - Y0) * S;
    if ((this.fogT -= dt) <= 0) { this.fogT = .07; if (this.team >= 0) this.fog(); }
    g.globalAlpha = 1; g.fillStyle = OF.DARK; g.fillRect(0, 0, W, Q); land.show(g, X0, Y0, S, W, Q, still);
    const vis = this.team >= 0 ? s.vis[this.team] : null;
    // burnt ground
    for (let i = this.marks.length - 1; i >= 0; i--) { const m = this.marks[i]; m.t -= dt; if (m.t <= 0) { this.marks.splice(i, 1); continue; } if (m.x < X0 - 2 || m.x > X1 + 2 || m.y < Y0 - 2 || m.y > Y1 + 3) continue; g.fillStyle = `rgba(20,18,30,${Math.min(.26, m.t * .02)})`; const y = sy(m.y - land.z(m.x, m.y)); g.beginPath(); g.ellipse(sx(m.x), y, m.r * S, m.r * S * .74, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(sx(m.x), y, m.r * S * .6, m.r * S * .44, 0, 0, TAU); g.fill(); }
    // where may I build?
    if (ui.zone) { g.fillStyle = 'rgba(120,255,150,.17)'; const z = ui.zone, w = s.w; for (let y = Math.max(0, Y0 | 0); y < Math.min(s.h, Y1 + 2); y++) for (let x = Math.max(0, X0 | 0); x < Math.min(w, X1 + 1); x++) if (z[y * w + x]) g.fillRect(sx(x) + 1, sy(y - s.lv[y * w + x] * H) + 1, S - 2, S - 2); }
    this.on = 0; const w = s.w;
    // ore
    for (const n of s.oreT) { const o = s.ore[n]; if (!o || (vis && !vis[n])) continue; const x = n % w, y = n / w | 0, v = y - s.lv[n] * H; if (x < X0 - 1.5 || x > X1 + .5 || v < Y0 - 1.5 || v > Y1 + 1) continue; const gm = s.gem[n], k = o > (gm ? 700 : 440) ? 3 : o > (gm ? 350 : 200) ? 2 : o > 70 ? 1 : 0, h = (x * 7 + y * 13) % 5; this.op(pics.pic('ore', gm, k, h), sx(x + .5), sy(v + .55)); }
    // everything that stands or drives, from the back to the front
    const L = this.list; L.length = 0; const top = s.top;
    for (let i = 0; i < top; i++) {
      if (!s.on[i]) continue; const t = T[s.type[i]]; if (this.seen[i] !== s.ser[i]) { this.seen[i] = s.ser[i]; vz[i] = land.z(s.x[i], s.y[i]) + (t.cls === 3 ? .2 : 0); ph[i] = i * .37; kick[i] = 0; }
      const x = s.px[i] + (s.x[i] - s.px[i]) * a, y = s.py[i] + (s.y[i] - s.py[i]) * a; if (!t.b) { const ex = s.x[i] - s.px[i], ey = s.y[i] - s.py[i]; ph[i] += Math.sqrt(ex * ex + ey * ey) * 20 * dt; vz[i] += (land.z(x, y) + (t.cls === 3 ? UP : 0) - vz[i]) * Math.min(1, dt * (t.cls > 1 ? 4 : 16)); } if (kick[i] > 0) kick[i] = Math.max(0, kick[i] - dt * 7);
      const v = y - vz[i], m = t.b ? 2.4 : 1.6; if (x < X0 - m || x > X1 + m || v < Y0 - m || v > Y1 + m + 1 || !this.shows(i)) continue; L.push({ i, t, x, y, k: y + (t.cls === 3 ? 999 : 0) });
    }
    L.sort((p, q) => p.k - q.k);
    // rings under selected units
    const sel = ui.sel; if (sel && sel.size) { g.lineWidth = Math.max(1.5, S * .055); for (const e of L) if (sel.has(e.i)) { const { t, x, y, i } = e, own = s.own[i] === this.me; g.strokeStyle = own ? '#ffffff' : '#ff8f85'; g.fillStyle = own ? 'rgba(255,255,255,.2)' : 'rgba(255,110,100,.2)'; const Y = sy(y - (t.cls === 3 ? land.z(x, y) : vz[i])); g.beginPath(); if (t.b) g.roundRect(sx(x - t.bw / 2) - 2, Y - t.bh / 2 * S - 2, t.bw * S + 4, t.bh * S + 4, S * .2); else g.ellipse(sx(x), Y + S * .05, (t.r + .13) * S, (t.r + .08) * S * .82, 0, 0, TAU); g.fill(); g.stroke(); } }
    if (ui.reach) for (const [i, r] of ui.reach) { g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = dpr * 1.5; g.setLineDash([S * .25, S * .2]); g.beginPath(); g.ellipse(sx(s.x[i]), sy(s.y[i] - land.z(s.x[i], s.y[i])), r * S, r * S, 0, 0, TAU); g.stroke(); g.setLineDash([]); }
    const bars = [];
    for (const { i, t, x, y } of L) {
      const own = s.own[i], ty = s.type[i], X = sx(x), z = vz[i], Y = sy(y - z);
      if (t.b) this.house(i, t, own, X, Y, S, now);
      else if (t.men) {
        const all = OF.FORM[t.men], n = Math.max(1, Math.ceil((s.hp[i] + s.sh[i]) / (t.hp + s.maxSh(i)) * t.men - .01)), d = dirOf(s.bx[i], s.by[i]) & 30, c = Math.cos(d / N0 * TAU), e = Math.sin(d / N0 * TAU), walk = s.go1[i], men = []; for (let k = 0; k < n && k < all.length; k++) { const p = all[k]; men.push([p[0] * c - p[1] * e, p[0] * e + p[1] * c, k]); } men.sort((p, q) => p[1] - q[1]);
        for (const [u, v, k] of men) { const st = walk ? (ph[i] * 4.6 + k * 1.3) % 4 | 0 : 0, fr = t.side ? (Math.sin(now * 4 + i + k) > 0 ? 1 : 0) : st === 1 ? 1 : st === 3 ? 2 : 0; this.op(pics.pic('man', ty, own, d, fr), X + u * S, Y + v * S - (walk && st & 1 ? S * .025 : 0) - (kick[i] > .6 ? S * .01 : 0)); }
      } else {
        const d = dirOf(s.bx[i], s.by[i]), bob = t.cls === 1 || t.cls === 3 ? Math.sin(now * 2.2 + i) * .03 * S : 0, kx = t.tur ? s.ux[i] : s.bx[i], ky = t.tur ? s.uy[i] : s.by[i], k = kick[i] * S * .07; let v = 0;
        if (t.load && s.load[i] > 0) { const full = s.load[i] / t.load; v = full > 1.35 ? 3 : full > .5 ? 2 : 1; }
        if (t.cls === 3) this.op(pics.pic('shade', ty), X + S * .25, sy(y - land.z(x, y)) + S * .2);
        if (t.key === 'walker') { const q = s.bx[i], r = s.by[i]; for (const m of (r > 0 ? [-1, 1] : [1, -1]).sort((p, q0) => p * q - q0 * q)) { const p = ph[i] * 2.4 + (m > 0 ? Math.PI : 0), st = Math.sin(p) * .3, up = s.go1[i] ? Math.max(0, Math.cos(p)) * .18 : 0; this.op(pics.pic('foot', 0, own, d), X + (q * st - r * m * .34) * S, Y + (r * st + q * m * .34 - up) * S); } }
        if (t.key === 'legs') this.op((G, px, py) => OF.legs(G, px, py, S, d / N0 * TAU, ph[i], own, s.go1[i]), X, Y);
        this.op(pics.pic('body', ty, own, d, v), X - kx * k * .4, Y - ky * k * .4 + bob + (t.cls === 2 && s.go1[i] ? Math.abs(Math.sin(ph[i] * 2.4)) * S * .04 : 0)); if (t.tur) this.op(pics.pic('gun', ty, own, dirOf(s.ux[i], s.uy[i])), X - kx * k, Y - ky * k + bob);
        if (t.key === 'heli') this.op((G, px, py) => { const q = now * 26; G.globalAlpha = .16; G.fillStyle = '#e9edf5'; G.beginPath(); G.arc(px, py, S * .58, 0, TAU); G.fill(); G.globalAlpha = .8; G.strokeStyle = '#2d3345'; G.lineWidth = S * .055; G.beginPath(); for (const u of [q, q + Math.PI / 2]) { G.moveTo(px - Math.cos(u) * S * .58, py - Math.sin(u) * S * .58); G.lineTo(px + Math.cos(u) * S * .58, py + Math.sin(u) * S * .58); } G.stroke(); G.globalAlpha = 1; }, X, Y - S * .31 + bob);
        if (fancy && !t.men && s.go1[i] && t.cls === 0 && Math.random() < dt * 5) this.bit(x - s.bx[i] * .4 + rand(-.2, .2), y - s.by[i] * .4 + rand(-.1, .1), z, 0, 0, .25, rand(.35, .7), rand(.09, .16), '#d9cdb4', 1);
        if (s.hp[i] < t.hp * .4 && Math.random() < dt * 5) this.bit(x + rand(-.2, .2), y, z + .4, rand(-.1, .1), 0, rand(.5, .9), rand(.6, 1.1), rand(.12, .2), SMOKE[Math.random() * 3 | 0], 1);
      }
      const picked = sel && sel.has(i), hurt = s.hp[i] < t.hp - .5; if (!t.b && (picked || hurt || s.rank[i] || ui.hover === i || (t.sh && s.sh[i] < s.maxSh(i) - .5)) || t.b && (picked || hurt || ui.hover === i || s.prog[i] < 1)) bars.push(i, X, Y - (t.b ? (t.bh / 2 + (t.bw > 1 ? .55 : .6)) * S : t.cls === 2 ? 1.75 * S : (t.r + .34) * S), t.b ? t.bw * .8 : t.r * 1.9);
    }
    // now put all the pictures on the screen
    const { os, ox, oy, oa } = this; let al = 1; for (let n = 0; n < this.on; n++) { const o = os[n], X = ox[n], Y = oy[n]; if (oa[n] !== al) g.globalAlpha = al = oa[n]; if (typeof o === 'function') { o(g, X, Y); g.globalAlpha = al; } else if (o.S === S) g.drawImage(o.c, o.x, o.y, o.w, o.h, Math.round(X) - o.ax, Math.round(Y) - o.ay, o.w, o.h); else { const f = S / o.S; g.drawImage(o.c, o.x, o.y, o.w, o.h, X - o.ax * f, Y - o.ay * f, o.w * f, o.h * f); } } g.globalAlpha = 1; os.length = this.on;
    this.shots(g, a, S, sx, sy, dt, vis); this.effects(g, S, sx, sy, dt);
    if (this.team >= 0) this.mist(g, S, X0, Y0, X1, Y1, sx, sy); this.over(g, S, sx, sy, dt, ui, bars);
  }
  house(i, t, own, X, Y, S, now) {
    const s = this.s, pics = this.pics, ty = s.type[i], pic = pics.pic('house', ty, own), f = S / pic.S, p = s.prog[i], m = OF.HOUSE[t.key], x = s.x[i], y = s.y[i], z = this.vz[i], low = own >= 0 && s.P[own].low;
    if (p < 1) { this.op((G, a, b) => { const h = Math.round(pic.h * (.2 + p * .8)), l = Math.round(a - pic.ax * f), u = Math.round(b - pic.ay * f); G.globalAlpha = .28; G.drawImage(pic.c, pic.x, pic.y, pic.w, pic.h, l, u, pic.w * f, pic.h * f); G.globalAlpha = 1; G.drawImage(pic.c, pic.x, pic.y + pic.h - h, pic.w, h, l, u + (pic.h - h) * f, pic.w * f, h * f); G.fillStyle = s.P[own].side ? '#dffaff' : '#ffd24a'; G.globalAlpha = .85; G.fillRect(a - t.bw / 2 * S, u + (pic.h - h) * f, t.bw * S, Math.max(2, S * .05)); }, X, Y); return; }
    this.op(pic, X, Y); if (m.float) this.op(pics.pic('float', ty, own), X, Y - Math.sin(now * 1.6 + i) * S * .06);
    if (m.b) { const spin = m.spin, d = spin ? (low ? 0 : Math.floor(now * spin * 9 + i * 5)) & 31 : dirOf(s.ux[i], s.uy[i]), k = this.kick[i] * S * .06, at = m.at || [0, 0]; this.op(pics.pic('gun', ty, own, d), X + at[0] * S - s.ux[i] * k * !spin, Y + at[1] * S - s.uy[i] * k * !spin); }
    if (m.beam) { const q = own < 0 ? 3 : Math.abs(((now * 5 + i) % 12) - 6) | 0; this.op(pics.pic('beam', 0, own, q), X + S * .16, Y); }
    if (m.top) this.op((G, a, b) => { const X = a + m.top[0] * S, Y = b + (m.top[1] - m.top[2]) * S, q = now * 5 + i; G.fillStyle = 'rgba(16,20,38,.55)'; for (const [c, o] of [['rgba(16,20,38,.6)', 1.5], [OF.TEAM[own % 4], 0]]) { G.fillStyle = c; G.beginPath(); G.moveTo(X, Y - o); for (let k = 1; k < 5; k++) G.lineTo(X + k * S * .13, Y + Math.sin(q - k) * S * .035 - o); for (let k = 4; k >= 0; k--) G.lineTo(X + k * S * .13 + (o ? o : 0), Y + Math.sin(q - k) * S * .035 * (k > 0) + S * .3 + o); G.fill(); } }, X, Y);
    if (this.slow < 1 && own >= 0 && m.smoke && !low && Math.random() < .045) this.bit(x + m.smoke[0], y + m.smoke[1], z + m.smoke[2], rand(.05, .3), 0, rand(.3, .6), rand(1.2, 2.4), rand(.14, .26), '#e6e9f0', 1);
    const q = s.hp[i] / t.hp; if (q < .55 && Math.random() < (q < .28 ? .22 : .07)) { this.bit(x + rand(-.35, .35) * t.bw, y + rand(-.3, .3) * t.bh, z + .5, rand(-.1, .2), 0, rand(.5, 1), rand(.8, 1.6), rand(.18, .34), SMOKE[Math.random() * 3 | 0], 1); if (q < .28) this.bit(x + rand(-.3, .3) * t.bw, y + rand(-.3, .3) * t.bh, z + .4, 0, 0, rand(.5, 1.2), rand(.25, .5), rand(.12, .22), FIRE[Math.random() * 4 | 0], 2); }
    if (this.fixT !== (now * 3 | 0) && s.fix[i]) { this.fixT = now * 3 | 0; this.bit(x + rand(-.4, .4) * t.bw, y + rand(-.3, .3) * t.bh, z + .7, 0, 0, .7, .7, .13, '#8df0a0', 2); }
  }
  shots(g, a, S, sx, sy, dt, vis) {   // things that fly
    const s = this.s;
    for (const o of s.shots) {
      const ex = o.tx - o.x, ey = o.ty - o.y, d = Math.sqrt(ex * ex + ey * ey) || 1, v = Math.min(d, o.b > 0 ? 0 : o.v) * a, x = o.x + ex / d * v, y = o.y + ey / d * v; if (!this.sees(x, y)) continue; const own = s.P[o.p], all = Math.sqrt((o.tx - o.x0) * (o.tx - o.x0) + (o.ty - o.y0) * (o.ty - o.y0)) || 1, p = Math.min(1, Math.max(0, 1 - Math.sqrt((o.tx - x) * (o.tx - x) + (o.ty - y) * (o.ty - y)) / all));
      let z = this.land.z(o.x0, o.y0) * (1 - p) + this.land.z(o.tx, o.ty) * p + .32; const f = o.fx, u = o.j >= 0 && T[s.type[o.j]].cls === 3; if (f === 'lob' || f === 'crystal') z += 4 * p * (1 - p) * Math.min(3.4, all * .3); else if (f === 'hail') z += 4 * p * (1 - p) * Math.min(1.7, all * .22); else if (f === 'bomb' || f === 'comet') z = this.land.z(x, y) + UP * Math.max(0, (o.b - a) / 12); else if (u) z += p * (UP - .2); else if (T[s.type[o.i]].cls === 3) z += UP * (1 - p);
      const X = sx(x), Y = sy(y - z), vx = o.px2 === undefined ? ex / d : 0, dx = ex / d, dy = ey / d, big = f === 'big' || f === 'lob' || f === 'bomb' ? 1.6 : 1;
      if (f === 'crystal' || f === 'comet') { g.fillStyle = 'rgba(190,240,255,.4)'; const r = S * (f === 'comet' ? .34 : .2); g.beginPath(); g.arc(X, Y, r * 1.5, 0, TAU); g.fill(); g.fillStyle = '#f4fdff'; g.save(); g.translate(X, Y); g.rotate(this.time * 9); g.fillRect(-r * .6, -r * .6, r * 1.2, r * 1.2); g.restore(); if (Math.random() < .5) this.bit(x, y, z, 0, 0, 0, .35, .12, '#c9f4ff', 2); }
      else if (f === 'bomb') { g.fillStyle = '#23283a'; g.beginPath(); g.ellipse(X, Y, S * .13, S * .2, 0, 0, TAU); g.fill(); }
      else { const l = S * (f === 'shell' ? .3 : .26) * (big > 1 ? 1.1 : 1), w = S * .075 * big; g.lineCap = 'butt'; g.strokeStyle = f === 'shell' || f === 'big' || f === 'lob' ? 'rgba(255,214,120,.55)' : '#3c4357'; g.lineWidth = w; g.beginPath(); g.moveTo(X - dx * l, Y - dy * l); g.lineTo(X, Y); g.stroke(); g.fillStyle = f === 'shell' || f === 'big' || f === 'lob' ? '#fff3cf' : '#ffb13d'; g.fillRect(X - w * .7, Y - w * .7, w * 1.4, w * 1.4); if ((f === 'rocket' || f === 'hail' || f === 'lob') && Math.random() < dt * (this.slow ? 16 : 40)) this.bit(x - dx * .25, y - dy * .25, z, 0, 0, .1, rand(.3, .6), rand(.07, .13), '#e3e6ee', 1); }
    }
    for (const k of s.sky) { const y = sy(k.y - this.land.z(k.x, k.y)), x = sx(k.x), tk = k.t + a;
      if (k.k === 'strike') { if (tk < 34) { g.strokeStyle = `rgba(255,90,70,${.4 + .4 * Math.sin(tk * .7)})`; g.lineWidth = S * .08; g.beginPath(); g.ellipse(x, y, S * 2.6, S * 2.1, 0, 0, TAU); g.stroke(); } const p = (tk - 44) * .32; if (Math.abs(p) < 14) { const d = dirOf(k.dx, k.dy); g.globalAlpha = .9; for (const e of [-1, 0, 1]) { const o = this.pics.pic('body', I.bomber, k.p, d), X = sx(k.x + k.dx * (p - Math.abs(e) * 1.2) - k.dy * e * 1.5), Y = sy(k.y + k.dy * (p - Math.abs(e) * 1.2) + k.dx * e * 1.5 - 2.4), f = S / o.S; g.drawImage(o.c, o.x, o.y, o.w, o.h, X - o.ax * f, Y - o.ay * f, o.w * f, o.h * f); } g.globalAlpha = 1; } }
      else { const on = Math.min(1, tk / 20) * Math.min(1, (124 - tk) / 10), r = S * 1.7 * on, wob = 1 + Math.sin(this.time * 20) * .05; for (const [q, c] of [[1, 'rgba(255,240,170,.22)'], [.66, 'rgba(255,246,200,.4)'], [.3, 'rgba(255,255,255,.9)']]) { g.fillStyle = c; const R = r * q * wob; g.beginPath(); g.moveTo(x - R, -9); g.lineTo(x + R, -9); g.lineTo(x + R, y); g.ellipse(x, y, Math.max(0, R), Math.max(0, R * .7), 0, 0, Math.PI); g.closePath(); g.fill(); } if (on > .5 && Math.random() < .6) this.bit(k.x + rand(-1.2, 1.2), k.y + rand(-1, 1), this.land.z(k.x, k.y), rand(-1, 1), rand(-1, .4), rand(1, 4), .5, .12, FIRE[Math.random() * 4 | 0], 0); }
    }
  }
  effects(g, S, sx, sy, dt) {
    const F = this.fx, line = (o, w, c, al) => { g.globalAlpha = al; g.strokeStyle = c; g.lineWidth = Math.max(1, w * S); g.beginPath(); g.moveTo(sx(o.x0), sy(o.y0 - o.z0)); g.lineTo(sx(o.x1), sy(o.y1 - o.z1)); g.stroke(); }; g.lineCap = 'round';
    for (let i = F.length - 1; i >= 0; i--) {
      const o = F[i]; o.t -= dt; if (o.t <= 0) { F[i] = F[F.length - 1]; F.pop(); continue; } const p = 1 - o.t / o.T;
      if (o.k === 'tr') { const a = Math.max(0, p - .35), x = (q, r) => q + (r - q) * a, y = (q, r) => q + (r - q) * Math.min(1, p + .2); g.globalAlpha = .9; g.strokeStyle = o.c; g.lineWidth = Math.max(1, S * .04); g.beginPath(); g.moveTo(sx(x(o.x0, o.x1)), sy(x(o.y0 - o.z0, o.y1 - o.z1))); g.lineTo(sx(y(o.x0, o.x1)), sy(y(o.y0 - o.z0, o.y1 - o.z1))); g.stroke(); }
      else if (o.k === 'ray') { line(o, o.w * 2.4, o.c, .4 * (1 - p)); line(o, o.w, '#ffffff', 1 - p); }
      else if (o.k === 'arc') { for (const [w, c, al] of [[.2, o.c, .35], [.06, '#ffffff', 1]]) { g.globalAlpha = al * (1 - p); g.strokeStyle = c; g.lineWidth = Math.max(1, w * S); g.beginPath(); const X = o.x1 - o.x0, Y = o.y1 - o.z1 - o.y0 + o.z0, n = 6; g.moveTo(sx(o.x0), sy(o.y0 - o.z0)); for (let k = 1; k < n; k++) { const j = (OF.hash(k, o.s * 999 + p * 4, 5) - .5) * .5; g.lineTo(sx(o.x0 + X * k / n - Y * j * .5), sy(o.y0 - o.z0 + Y * k / n + X * j * .5)); } g.lineTo(sx(o.x1), sy(o.y1 - o.z1)); g.stroke(); } }
      else if (o.k === 'pif') { g.globalAlpha = 1; g.fillStyle = o.c; g.beginPath(); g.arc(sx(o.x), sy(o.y - o.z), o.r * S * (1.2 - p * .5), 0, TAU); g.fill(); }
      else if (o.k === 'boom') { const x = sx(o.x), y = sy(o.y - o.z - .1), r = o.r * S * (.35 + .65 * Math.sqrt(p)); if (p < .5) { g.globalAlpha = (1 - p * 2) * (calm() ? .5 : 1); g.fillStyle = o.c || (p < .2 ? '#fffbe6' : '#ffc24a'); g.beginPath(); g.arc(x, y, r * .72, 0, TAU); g.fill(); } g.globalAlpha = (1 - p) * .75; g.strokeStyle = o.c || '#ffdf9a'; g.lineWidth = S * .1 * (1 - p) + 1; g.beginPath(); g.ellipse(x, y, r, r * .8, 0, 0, TAU); g.stroke(); }
      else if (o.k === 'ring') { g.globalAlpha = (1 - p) * o.a; g.strokeStyle = o.c; g.lineWidth = Math.max(1.5, S * .07); const r = o.r * S * (.25 + .75 * Math.sqrt(p)); g.beginPath(); g.ellipse(sx(o.x), sy(o.y - this.land.z(o.x, o.y)), r, r * .9, 0, 0, TAU); g.stroke(); }
      else if (o.k === 'ruin') { o.n -= dt; if (o.n <= 0) { o.n = .13; this.boom(o.x + rand(-1, 1) * o.r, o.y + rand(-1, 1) * o.r, rand(.6, 1.1), { n: 6 }); } }
    }
    const G = this.bits; for (let i = G.length - 1; i >= 0; i--) {
      const b = G[i]; b.t -= dt; if (b.t <= 0) { G[i] = G[G.length - 1]; G.pop(); continue; } b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const p = b.t / b.T; if (b.k === 0) { b.vz -= 9 * dt; const gz = this.land.z(b.x, b.y); if (b.z < gz) { b.z = gz; b.vz *= -.35; b.vx *= .6; b.vy *= .6; } } const X = sx(b.x), Y = sy(b.y - b.z), r = b.s * S * (b.k === 1 ? 1.7 - p * .9 : .4 + p * .6); if (X < -20 || Y < -20 || X > this.c.width + 20 || Y > this.c.height + 20) continue; g.globalAlpha = b.k === 1 ? p * .5 : Math.min(1, p * 3); g.fillStyle = b.c; g.fillRect(X - r, Y - r, r * 2, r * 2);
    } g.globalAlpha = 1;
  }
  over(g, S, sx, sy, dt, ui, bars) {   // what has to stay readable: health, marks, the building in your hand
    const s = this.s, d = this.dpr;
    for (let n = 0; n < bars.length; n += 4) {
      const i = bars[n], X = bars[n + 1], Y = Math.round(bars[n + 2]), t = T[s.type[i]], w = Math.max(16 * d, bars[n + 3] * S), h = Math.max(3, Math.min(5 * d, S * .1)), x = Math.round(X - w / 2), q = Math.max(0, s.hp[i] / t.hp), m = s.maxSh(i), mine = s.own[i] >= 0 && (this.team < 0 || s.P[s.own[i]].team === this.team);
      if (t.b && s.prog[i] < 1) { g.fillStyle = 'rgba(12,16,32,.75)'; g.fillRect(x - d, Y - d, w + 2 * d, h + 2 * d); g.fillStyle = '#ffd24a'; g.fillRect(x, Y, w * s.prog[i], h); continue; }
      g.fillStyle = 'rgba(12,16,32,.72)'; g.fillRect(x - d, Y - d - (m ? h * .8 : 0), w + 2 * d, h + 2 * d + (m ? h * .8 : 0)); if (m) { g.fillStyle = '#7fe3ff'; g.fillRect(x, Y - h * .8, w * Math.min(1, s.sh[i] / m), h * .6); } g.fillStyle = mine ? q > .6 ? '#5fe07a' : q > .3 ? '#ffd24a' : '#ff6a55' : s.own[i] < 0 ? '#d5d9e2' : '#ff7a6a'; g.fillRect(x, Y, w * q, h);
      for (let k = 0; k < s.rank[i]; k++) { g.fillStyle = '#ffd24a'; g.fillRect(x + w + 2 * d + k * h * 1.3, Y - h * .4, h, h * 1.3); }
    }
    for (const o of this.fx) if (o.k === 'go') { const p = 1 - o.t / o.T, r = o.r * S * (1.25 - p * .8), x = sx(o.x), y = sy(o.y - this.land.z(o.x, o.y)); g.globalAlpha = 1 - p * p; g.strokeStyle = o.c; g.lineWidth = Math.max(2, S * .1); g.beginPath(); g.ellipse(x, y, r, r * .8, 0, 0, TAU); g.stroke(); g.fillStyle = o.c; g.fillRect(x - S * .06, y - S * .06, S * .12, S * .12); g.globalAlpha = 1; }
    if (ui.rally) for (const [i, x, y] of ui.rally) { const X = sx(x), Y = sy(y - this.land.z(x, y)); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.5 * d; g.setLineDash([6 * d, 5 * d]); g.beginPath(); g.moveTo(sx(s.x[i]), sy(s.y[i] - this.vz[i])); g.lineTo(X, Y); g.stroke(); g.setLineDash([]); g.fillStyle = '#23283a'; g.fillRect(X - d, Y - S * .7, 2 * d, S * .7); g.fillStyle = '#ffd24a'; g.fillRect(X + d, Y - S * .7, S * .36, S * .24); }
    if (ui.flags) for (const q of ui.flags) { const X = sx(q.x), Y = sy(q.y - this.land.z(q.x, q.y)), r = q.r * S * (1 + .04 * Math.sin(this.time * 4)); g.strokeStyle = q.c || '#ffd24a'; g.lineWidth = 2.5 * d; g.globalAlpha = .9; g.beginPath(); g.ellipse(X, Y, r, r * .85, 0, 0, TAU); g.stroke(); g.globalAlpha = .13; g.fillStyle = q.c || '#ffd24a'; g.fill(); g.globalAlpha = 1; const b = Math.abs(Math.sin(this.time * 3)) * S * .2; g.beginPath(); g.moveTo(X, Y - S * .3 - b); g.lineTo(X - S * .3, Y - S * .85 - b); g.lineTo(X + S * .3, Y - S * .85 - b); g.fill(); }
    this.signs = []; if (ui.flags && this.me >= 0) {   // the goal is somewhere else: a gold arrow at the edge shows the way
      const [ma, mb] = this.mid, p = this.pad, tall = this.cw < this.ch * .95, L = p.l + (tall ? 28 : 86), R = this.cw - p.r - 30, T0 = p.t + (tall ? 134 : 118), U = this.ch - p.b - (tall ? 124 : 92), n = GS.calm() ? 1 : 1 + .07 * Math.sin(this.time * 5);
      for (const q of ui.flags) { const [a, b] = this.toScreen(q.x, q.y); if (a > p.l && a < this.cw - p.r && b > p.t && b < this.ch - p.b) continue; const ex = a - ma, ey = b - mb, k = Math.min(ex > 0 ? (R - ma) / ex : ex < 0 ? (L - ma) / ex : 99, ey > 0 ? (U - mb) / ey : ey < 0 ? (T0 - mb) / ey : 99), y = mb + ey * k, r = 20 * d * n; let x = ma + ex * k; if (tall && x > this.cw - 78 && y < p.t + 186) x = this.cw - 84; this.signs.push({ x, y, q });
        g.save(); g.translate(x * d, y * d); g.fillStyle = 'rgba(12,16,32,.45)'; g.beginPath(); g.arc(0, 3 * d, r + 2 * d, 0, TAU); g.fill(); g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.rotate(Math.atan2(ey, ex)); g.fillStyle = '#23283a'; g.beginPath(); g.moveTo(r * .62, 0); g.lineTo(-r * .2, -r * .55); g.lineTo(-r * .2, -r * .2); g.lineTo(-r * .6, -r * .2); g.lineTo(-r * .6, r * .2); g.lineTo(-r * .2, r * .2); g.lineTo(-r * .2, r * .55); g.fill(); g.restore(); }
    }
    if (ui.ghost) { const q = ui.ghost, t = T[I[q.k]], z = this.land.z(q.x + .5, q.y + .5), X = sx(q.x), Y = sy(q.y - z); g.fillStyle = q.ok ? 'rgba(90,230,120,.42)' : 'rgba(255,80,70,.46)'; for (let b = 0; b < t.bh; b++) for (let a = 0; a < t.bw; a++) g.fillRect(X + a * S + 1, Y + b * S + 1, S - 2, S - 2); const o = this.pics.pic('house', I[q.k], this.me), f = S / o.S; g.globalAlpha = .82; g.drawImage(o.c, o.x, o.y, o.w, o.h, X + t.bw / 2 * S - o.ax * f, Y + t.bh / 2 * S - o.ay * f, o.w * f, o.h * f); g.globalAlpha = 1; g.strokeStyle = q.ok ? '#5fe07a' : '#ff6a55'; g.lineWidth = 2.5 * d; g.strokeRect(X, Y, t.bw * S, t.bh * S); if (t.w) { g.setLineDash([S * .25, S * .2]); g.strokeStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(X + S * t.bw / 2, Y + S * t.bh / 2, t.w.reach * S, 0, TAU); g.stroke(); g.setLineDash([]); } }
    if (ui.aim) { const { x, y, r, c } = ui.aim, X = sx(x), Y = sy(y - this.land.z(x, y)); g.strokeStyle = c; g.lineWidth = 2.5 * d; g.beginPath(); g.ellipse(X, Y, r * S, r * S * .9, 0, 0, TAU); g.stroke(); g.globalAlpha = .15; g.fillStyle = c; g.fill(); g.globalAlpha = 1; }
    g.textAlign = 'center'; for (let i = this.pops.length - 1; i >= 0; i--) { const o = this.pops[i]; o.t -= dt; if (o.t <= 0) { this.pops.splice(i, 1); continue; } const q = 1.1 - o.t; g.globalAlpha = Math.min(1, o.t * 2.5); g.font = `800 ${Math.max(12 * d, S * .36)}px Rubik, sans-serif`; g.lineWidth = 3 * d; g.lineJoin = 'round'; g.strokeStyle = 'rgba(12,16,32,.8)'; const X = sx(o.x), Y = sy(o.y - this.land.z(o.x, o.y) - .5 - q * .7); g.strokeText(o.s, X, Y); g.fillStyle = o.c; g.fillText(o.s, X, Y); } g.globalAlpha = 1;
    if (ui.box) { const [a, b, c, e] = ui.box.map(v => v * d); g.fillStyle = 'rgba(255,255,255,.16)'; g.strokeStyle = '#ffffff'; g.lineWidth = 2 * d; g.fillRect(Math.min(a, c), Math.min(b, e), Math.abs(c - a), Math.abs(e - b)); g.strokeRect(Math.min(a, c), Math.min(b, e), Math.abs(c - a), Math.abs(e - b)); }
    if (ui.cross) { const [a, b] = this.mid, X = a * d, Y = b * d, r = 13 * d; g.strokeStyle = 'rgba(12,16,32,.7)'; for (const w of [5, 2.2]) { g.lineWidth = w * d; g.beginPath(); g.arc(X, Y, r, 0, TAU); for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(X + u * r * .55, Y + v * r * .55); g.lineTo(X + u * r * 1.5, Y + v * r * 1.5); } g.stroke(); g.strokeStyle = '#ffffff'; } }
  }
  // ---- the small map
  mini(c, W, Qh) {
    const s = this.s, d = this.dpr, g = c.getContext('2d'); if (c.width !== Math.round(W * d) || c.height !== Math.round(Qh * d)) { c.width = Math.round(W * d); c.height = Math.round(Qh * d); } if (!this.miniBase || s.tick - this.miniT > 100 || s.tick < this.miniT) { this.miniBase = this.land.mini(s); this.miniT = s.tick; }
    const k = Math.min(c.width / s.w, c.height / s.h), ox = (c.width - s.w * k) / 2, oy = (c.height - s.h * k) / 2; this.miniK = [k / d, ox / d, oy / d]; g.fillStyle = OF.DARK; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false; g.drawImage(this.miniBase, ox, oy, s.w * k, s.h * k); g.imageSmoothingEnabled = true; if (this.team >= 0) g.drawImage(this.fogC, ox, oy, s.w * k, s.h * k);
    for (const own of [0, 1]) for (let i = 0; i < s.top; i++) { if (!s.on[i]) continue; const t = T[s.type[i]]; if (!!t.b !== !own || !this.shows(i)) continue; const o = s.own[i]; g.fillStyle = o < 0 ? '#ffffff' : OF.TEAM[o % 4]; const q = t.b ? Math.max(t.bw * k, 3 * d) : Math.max(2.4 * d, k * (t.cls === 2 ? 2.4 : 1.1)); g.fillRect(ox + s.x[i] * k - q / 2, oy + s.y[i] * k - q / 2, q, t.b ? Math.max(t.bh * k, 3 * d) : q); }
    const p = this.pad, z = this.cam.z, w = (this.cw - p.l - p.r) / z, h = (this.ch - p.t - p.b) / z; g.strokeStyle = '#ffffff'; g.lineWidth = 1.5 * d; g.strokeRect(ox + (this.cam.x - w / 2) * k, oy + (this.cam.y - h / 2) * k, w * k, h * k);
    for (let i = this.pings.length - 1; i >= 0; i--) { const q = this.pings[i]; q.t -= .1; if (q.t <= 0) { this.pings.splice(i, 1); continue; } g.strokeStyle = q.c; g.lineWidth = 2 * d; g.beginPath(); g.arc(ox + q.x * k, oy + q.y * k, (q.t % .8) * 14 * d, 0, TAU); g.stroke(); }
  }
}
OF.View = View;
}
