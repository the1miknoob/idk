'use strict';
/* The physics of Wobblings: blocks, joints with muscles, ground and water.
   Only + - * / and square roots are used here (no Math.sin), so the same creature does exactly the same on every device. */
(function (root) {
  const SUB = 4, H = 1 / (60 * SUB), IH = 60 * SUB;          // every picture is 4 tiny steps: that keeps joints calm
  // "soft" joints and ground: a tiny bit springy, so nothing can ever explode
  const soft = (hz, z) => { const o = 2 * Math.PI * hz, a1 = 2 * z + H * o, a2 = H * o * a1, a3 = 1 / (1 + a2); return { b: o / a1, m: a2 * a3, i: a3 }; };
  const JS = soft(60, 2), CS = soft(30, 10);
  const MU = 0.95, HID = 6;                                   // ✏️ EDIT: MU = how much the ground grips
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rnd = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  /* ---- The ground: a line of points. Every kind is always built the same way, so results can be compared. ---- */
  const cache = {};
  function ground(kind) {
    if (cache[kind]) return cache[kind];
    const X = [-14], Y = [0], F = [], r = rnd(7), END = 150;
    const to = (x, y, mu) => { X.push(x); Y.push(y); F.push(mu === undefined ? MU : mu); };
    const wave = u => { const p = u - Math.floor(u); return p < 0.5 ? 16 * p * (0.5 - p) : -16 * (p - 0.5) * (1 - p); };
    let x = 1.6, y = 0, k = 0;
    const make = {
      bumps() { while (x < END) { to(x, y); x += 0.35 + r() * 0.4; y = r() * Math.min(0.24, 0.06 + x * 0.006); } },
      hills() { while (x < END) { to(x, Math.min(0.85, 0.25 + x * 0.015) * (1 + wave((x - 1.6) / 7 - 0.25))); x += 0.25; } },
      stairs() { while (x < END) { to(x, y); y += Math.min(0.24, 0.06 + k * 0.012); to(x + 0.02, y); x += 0.75; k++; } },
      ice() { to(0.4, 0); to(END, 0, 0.06); },
      gaps() { x = 2.6; while (x < END) { const g = Math.min(1.3, 0.3 + k * 0.07); to(x, 0); to(x + 0.02, -2.5); to(x + g - 0.02, -2.5); to(x + g, 0); x += g + 2.4; k++; } },
      climb() { while (x < END) { to(x, y); x += 0.5; y += 0.5 * Math.min(1.3, 0.05 + k * 0.02); k++; } },
      mix() {
        while (x < END) {
          to(x, 0); for (let i = 0; i < 8; i++) { x += 0.45; to(x, r() * 0.16); } x += 0.5; to(x, 0); x += 1; to(x, 0);
          x += 3.2; to(x, 0, 0.1); x += 0.8; to(x, 0);
          for (let i = 1; i < 5; i++) { to(x + 0.02, i * 0.15); x += 0.7; to(x, i * 0.15); } for (let i = 3; i >= 0; i--) { to(x + 0.02, i * 0.15); x += 0.7; to(x, i * 0.15); }
          x += 1.2; const g = Math.min(1, 0.45 + k * 0.15); to(x, 0); to(x + 0.02, -2.5); to(x + g - 0.02, -2.5); x += g; to(x, 0); x += 1.6; k++;
        }
      }
    };
    const own = /^own:([0-9a-z]{40})$/.exec(kind);              // drawn by hand: 40 heights, one every half meter, over and over again
    if (own) while (x < END) for (const q of own[1]) { x += 0.5; to(x, parseInt(q, 36) * 0.05); } else if (make[kind]) make[kind]();
    to(Math.max(END, X[X.length - 1]) + 40, Y[Y.length - 1]);
    const n = X.length - 1, first = [], top = [];
    for (let b = 0, i = 0; b < 720; b++) {                    // a small index: which piece of ground is at which place
      const bx = -14 + b * 0.25; while (i < n - 1 && X[i + 1] < bx) i++; first.push(i);
      let m = -9; for (let j = i; j <= n && X[j] <= bx + 1.2 || j === i; j++) m = Math.max(m, Y[j], Y[Math.min(n, j + 1)]); top.push(m);
    }
    return (cache[kind] = { kind, n, X: Float64Array.from(X), Y: Float64Array.from(Y), F: Float64Array.from(F), first: Int16Array.from(first), top: Float64Array.from(top), water: kind === 'water' });
  }
  function heightAt(gr, x) {
    let i = gr.first[clamp(Math.floor((x + 14) * 4), 0, 719)]; while (i < gr.n - 1 && gr.X[i + 1] < x) i++;
    const t = clamp((x - gr.X[i]) / (gr.X[i + 1] - gr.X[i]), 0, 1); return gr.Y[i] + (gr.Y[i + 1] - gr.Y[i]) * t;
  }

  const inputs = P => 10 + 2 * (P - 1);
  const genes = P => 2 + 2 * P + HID * inputs(P) + (P - 1) * (HID + 3);      // clock, let-go time, body, brain

  /* ---- One creature in its own little world. body = [{p, x1, y1, x2, y2, w, far}], part 0 is the body with the eyes ---- */
  class Walker {
    constructor(body, g, env) {
      const P = body.length, load = env.load ? 1 : 0, ball = env.goal === 'throw' ? 1 : 0, n = P + load + ball;
      this.P = P; this.n = n; this.g = g; this.bodyDef = body; this.env = env; this.gr = ground(env.goal === 'swim' ? 'water' : env.ground);
      const F = () => new Float64Array(n);
      const px = this.px = F(), py = this.py = F(), c = this.c = F(), s = this.s = F(); this.a = F(); this.vx = F(); this.vy = F(); this.w = F();
      const m = this.m = F(), im = this.im = F(), ii = this.ii = F(), L = this.L = F(), W = this.W = F();
      this.par = new Int8Array(n); this.kind = new Int8Array(n);              // kind of joint: 0 muscle, 1 fixed, 2 pin, 3 none
      this.ax = F(); this.ay = F(); this.bx = F(); this.by = F(); this.jx = F(); this.jy = F(); this.jm = F(); this.jl = F(); this.jh = F();
      this.rax = F(); this.ray = F(); this.rbx = F(); this.rby = F(); this.k1 = F(); this.k2 = F(); this.k3 = F(); this.ka = F();
      this.lo = F(); this.hi = F(); this.tq = F(); this.goalA = F(); this.mg = F(); this.mb = F();
      const cir = [], sc = i => (g ? clamp(g[i] / 512, -0.4, 0.5) : 0), base = [];
      for (let i = 0; i < P; i++) {
        const q = body[i], dx = q.x2 - q.x1, dy = q.y2 - q.y1, l = Math.sqrt(dx * dx + dy * dy) || 0.1;
        base.push([(q.x1 + q.x2) / 2, (q.y1 + q.y2) / 2, l]);
        const fl = 1 + sc(2 + 2 * i), fw = 1 + 0.6 * sc(3 + 2 * i); L[i] = l * fl; W[i] = q.w * fw; c[i] = dx / l; s[i] = dy / l;
        if (i) {                                               // put it where it grows out of its parent, also when the parent's size has changed
          const p = q.p, b = base[p], ox = q.x1 - b[0], oy = q.y1 - b[1];
          const u = (ox * c[p] + oy * s[p]) * L[p] / b[2], v = (-ox * s[p] + oy * c[p]) * W[p] / body[p].w;
          this.par[i] = p; this.ax[i] = u; this.ay[i] = v; this.bx[i] = -L[i] / 2;
          px[i] = px[p] + c[p] * u - s[p] * v + c[i] * L[i] / 2; py[i] = py[p] + s[p] * u + c[p] * v + s[i] * L[i] / 2;
          this.lo[i] = q.lo === undefined ? -0.9 : q.lo; this.hi[i] = q.hi === undefined ? 0.9 : q.hi;
        }
        const len = L[i] + W[i], wd = W[i]; m[i] = len * wd; ii[i] = 12 / (m[i] * (len * len + wd * wd));
        const h = L[i] / 2;
        if (wd >= 0.28) { const cr = wd * 0.3, e = h + wd / 2 - cr, f = wd / 2 - cr; for (const [ex, ey] of [[e, f], [e, -f], [-e, f], [-e, -f]]) cir.push([i, ex, ey, cr]); }
        else { cir.push([i, h, 0, wd / 2]); if (!i) cir.push([i, -h, 0, wd / 2]); }
        if (L[i] > 0.75) { cir.push([i, 0, 0, wd / 2]); if (L[i] > 1.3) cir.push([i, h / 2, 0, wd / 2], [i, -h / 2, 0, wd / 2]); }
      }
      let M = 0; for (let i = 0; i < P; i++) M += m[i];
      for (let i = 1; i < P; i++) this.tq[i] = 0.15 * M * 9.8 * clamp(W[i] * W[i] / 0.017, 0.6, 2.6);      // ✏️ EDIT: 0.15 = how strong muscles are. Thicker = stronger, like real ones (it's the cut through the muscle that counts)
      for (let i = 1; i < P; i++) { const k = this.tq[i] / 0.45, g = this.mg[i] = 1 / (H * (0.05 * k + H * k)); this.mb[i] = H * k * g; }      // a muscle is a spring with a limit: full force when it's 0.45 rad (26 degrees) away from where the brain wants it
      let e = P;
      if (load) {                                              // the crate on its back
        const z = 0.5; m[e] = M * 0.6; ii[e] = 6 / (m[e] * z * z); c[e] = 1; L[e] = 0; W[e] = z; this.kind[e] = 1; this.par[e] = 0;
        const up = Math.abs(s[0]) > 0.7 ? L[0] / 2 + W[0] / 2 : W[0] / 2; px[e] = px[0]; py[e] = py[0] + up + z / 2;
        const oy = up; this.ax[e] = s[0] * oy; this.ay[e] = c[0] * oy; this.by[e] = -z / 2; const f = z / 2 - 0.05;
        for (const [ex, ey] of [[f, f], [f, -f], [-f, f], [-f, -f]]) cir.push([e, ex, ey, 0.05]); e++;
      }
      if (ball) {                                              // the ball sits at the end of the highest arm
        let hand = 0, hy = -9; for (let i = 1; i < P; i++) { const ty = py[i] + s[i] * L[i] / 2; if (ty > hy) { hy = ty; hand = i; } }
        const z = 0.13; m[e] = 0.06 * M; ii[e] = 2 / (m[e] * z * z); c[e] = 1; W[e] = z * 2; this.kind[e] = 2; this.par[e] = hand; this.ax[e] = L[hand] / 2 + (hand ? 0 : W[0] / 2);
        px[e] = px[hand] + c[hand] * this.ax[e]; py[e] = py[hand] + s[hand] * this.ax[e]; cir.push([e, 0, 0, z]); this.ball = e; this.hand = hand;
      }
      let mx = 0, my = 0, ma = 0, low = 9; for (let i = 0; i < n; i++) { im[i] = 1 / m[i]; if (i !== this.ball) { ma += m[i]; mx += m[i] * px[i]; my += m[i] * py[i]; } }
      const K = this.K = cir.length; this.ci = new Int8Array(K); this.cx = new Float64Array(K); this.cy = new Float64Array(K); this.cr = new Float64Array(K);
      cir.forEach((q, i) => { this.ci[i] = q[0]; this.cx[i] = q[1]; this.cy[i] = q[2]; this.cr[i] = q[3]; low = Math.min(low, py[q[0]] + s[q[0]] * q[1] + c[q[0]] * q[2] - q[3]); });
      for (const k of ['qn', 'qt', 'nx', 'ny', 'sep', 'rx', 'ry', 'mn', 'mt', 'mu']) this[k] = new Float64Array(K); this.on = new Uint8Array(K);
      const dx = -mx / ma, dy = this.gr.water ? -my / ma : 0.005 - low; for (let i = 0; i < n; i++) { px[i] += dx; py[i] += dy; }
      this.M = ma; this.y0 = my / ma + dy; this.h0 = Math.max(0.1, py[0]); this.touch = new Uint8Array(n);
      this.t = 0; this.score = 0; this.fit = 0; this.done = false; this.fell = false; this.mx = 0; this.my = this.y0; this.far = 0; this.farT = 0; this.air = 0;
      this.end = Math.round((env.time || 10) * 60); this.fall = env.fall !== false && !this.gr.water && env.goal !== 'jump';
      this.inp = new Float64Array(inputs(P)); this.hid = new Float64Array(HID); this.out = new Float64Array(P); this.inp[0] = 1;
      const v = g ? 2 * Math.PI * (1.05 + 0.8 * clamp(g[0] / 512, -1, 1)) / 30 : 0, v2 = v * v;      // the clock in its head: 0.3 to 2.5 beats a second
      this.ks = v * (1 - v2 / 6 * (1 - v2 / 20 * (1 - v2 / 42))); this.kc = 1 - v2 / 2 * (1 - v2 / 12 * (1 - v2 / 30)); this.cs = 0; this.cc = 1;
      this.letGo = g ? Math.round(60 * (1.6 + 1.3 * clamp(g[1] / 512, -1, 1))) : 1e9;
    }
    /* The brain: what it feels goes in, a target for every muscle comes out. 30 times a second. */
    think() {
      const { P, g, inp, hid, out, gr } = this, J = P - 1, I = inp.length; if (!g) return;
      const sn = this.cs * this.kc + this.cc * this.ks, cn = this.cc * this.kc - this.cs * this.ks, q = 1 / Math.sqrt(sn * sn + cn * cn); this.cs = sn * q; this.cc = cn * q;
      inp[1] = this.cs; inp[2] = this.cc; inp[3] = clamp(this.a[0], -2, 2); inp[4] = clamp(this.w[0] / 4, -2, 2); inp[5] = clamp(this.vx[0] / 2, -2, 2); inp[6] = clamp(this.vy[0] / 2, -2, 2);
      if (!gr.water) { const x = this.px[0], h = heightAt(gr, x); inp[7] = clamp((this.py[0] - h) / this.h0 - 1, -2, 2); inp[8] = clamp((heightAt(gr, x + 0.6) - h) * 3, -2, 2); inp[9] = clamp((heightAt(gr, x + 1.3) - h) * 3, -2, 2); }
      for (let i = 1; i < P; i++) { inp[9 + i] = this.a[i] - this.a[this.par[i]]; inp[9 + J + i] = this.touch[i]; }
      let k = 2 + 2 * P;
      for (let h = 0; h < HID; h++) { let v = 0; for (let i = 0; i < I; i++) v += inp[i] * g[k++]; v *= 0.001953125; hid[h] = v / Math.sqrt(1 + v * v); }
      for (let o = 1; o < P; o++) {
        let v = g[k++] + g[k++] * this.cs + g[k++] * this.cc; for (let h = 0; h < HID; h++) v += hid[h] * g[k++];
        v *= 0.001953125; v = v / Math.sqrt(1 + v * v); out[o] = v; this.goalA[o] = v < 0 ? -v * this.lo[o] : v * this.hi[o];
      }
    }
    step() {                                                   // 1/60 of a second
      const { n, P, px, py, c, s, a, vx, vy, w, im, ii, par, kind, ax, ay, bx, by, jx, jy, jm, jl, jh, rax, ray, rbx, rby, k1, k2, k3, ka, lo, hi, tq, goalA, mg, mb, K, ci, cx, cy, cr, qn, qt, nx, ny, sep, rx, ry, mn, mt, mu, on, gr } = this;
      const G = 9.8 * (this.env.grav || 1) * H, water = gr.water, limp = this.done ? 0.06 : 1; if (!this.done && !(this.t & 1)) this.think();
      const touch = this.touch; touch.fill(0); let hit = false;
      if (this.ball && kind[this.ball] === 2 && this.t >= this.letGo) { kind[this.ball] = 3; }
      for (let u = 0; u < SUB; u++) {
        if (water) this.drag(); else for (let i = 0; i < n; i++) vy[i] -= G;
        for (let i = 1; i < n; i++) {                          // joints: get ready, start with last time's forces
          if (kind[i] === 3) continue; const p = par[i];
          const ex = rax[i] = c[p] * ax[i] - s[p] * ay[i], ey = ray[i] = s[p] * ax[i] + c[p] * ay[i], fx = rbx[i] = c[i] * bx[i] - s[i] * by[i], fy = rby[i] = s[i] * bx[i] + c[i] * by[i];
          const mm = im[p] + im[i]; k1[i] = mm + ey * ey * ii[p] + fy * fy * ii[i]; k2[i] = -ey * ex * ii[p] - fy * fx * ii[i]; k3[i] = mm + ex * ex * ii[p] + fx * fx * ii[i]; ka[i] = 1 / (ii[p] + ii[i]);
          const qx = jx[i], qy = jy[i], z = jm[i] + jl[i] - jh[i];
          vx[p] -= im[p] * qx; vy[p] -= im[p] * qy; w[p] -= ii[p] * (ex * qy - ey * qx + z); vx[i] += im[i] * qx; vy[i] += im[i] * qy; w[i] += ii[i] * (fx * qy - fy * qx + z);
        }
        if (!water) for (let k = 0; k < K; k++) {              // where does which corner touch the ground?
          const b = ci[k], ox = c[b] * cx[k] - s[b] * cy[k], oy = s[b] * cx[k] + c[b] * cy[k], x = px[b] + ox, y = py[b] + oy, r = cr[k];
          const bk = clamp(Math.floor((x - r + 13.95) * 4), 0, 719); if (y - r > gr.top[bk] + 0.05) { on[k] = 0; qn[k] = qt[k] = 0; continue; }
          let best = 1e9, bnx = 0, bny = 1, out = false, bm = 0;
          for (let j = gr.first[bk]; j < gr.n && gr.X[j] < x + r + 0.05; j++) {
            const x1 = gr.X[j], y1 = gr.Y[j], ex = gr.X[j + 1] - x1, ey = gr.Y[j + 1] - y1, l2 = ex * ex + ey * ey, t = clamp(((x - x1) * ex + (y - y1) * ey) / l2, 0, 1);
            const dx = x - x1 - t * ex, dy = y - y1 - t * ey, d2 = dx * dx + dy * dy, side = ex * (y - y1) - ey * (x - x1) >= 0;
            if (d2 < best - 1e-9 || (d2 < best + 1e-9 && side && !out)) { best = d2; out = side; bm = gr.F[j]; const l = Math.sqrt(l2); if (side && d2 > 1e-10) { const d = Math.sqrt(d2); bnx = dx / d; bny = dy / d; } else { bnx = -ey / l; bny = ex / l; } }
          }
          const d = best > 1e8 ? 9 : (out ? 1 : -1) * Math.sqrt(best) - r; if (d > 0.05) { on[k] = 0; qn[k] = qt[k] = 0; continue; }
          on[k] = 1; sep[k] = d; nx[k] = bnx; ny[k] = bny; mu[k] = bm; const qx = ox - bnx * r, qy = oy - bny * r; rx[k] = qx; ry[k] = qy;
          const rn = qx * bny - qy * bnx, rt = -qx * bnx - qy * bny; mn[k] = 1 / (im[b] + ii[b] * rn * rn); mt[k] = 1 / (im[b] + ii[b] * rt * rt);
          const fx = bnx * qn[k] + bny * qt[k], fy = bny * qn[k] - bnx * qt[k]; vx[b] += im[b] * fx; vy[b] += im[b] * fy; w[b] += ii[b] * (qx * fy - qy * fx);
        }
        for (let pass = 0; pass < 2; pass++) {                 // first round pulls things together, second one takes out the extra speed
          for (let i = 1; i < n; i++) {
            if (kind[i] === 3) continue; const p = par[i], ip = ii[p], iq = ii[i], an = a[i] - a[p];
            if (kind[i] === 0) {                               // muscle: weaker the faster it already moves
              const dw = w[i] - w[p], mx = tq[i] * H * limp * Math.max(0.1, 1 - Math.abs(dw) * 0.055); let q = -(dw + mb[i] * (an - goalA[i]) + mg[i] * jm[i]) / (ip + iq + mg[i]); const nw = clamp(jm[i] + q, -mx, mx); q = nw - jm[i]; jm[i] = nw; w[p] -= ip * q; w[i] += iq * q;
            }
            if (kind[i] < 2) for (let e = 0; e < 2; e++) {     // a joint can only turn so far
              const sg = e ? -1 : 1, C = e ? hi[i] - an : an - lo[i]; let bi = 0, ms = 1, is = 0; const acc = e ? jh[i] : jl[i]; if (C > 0.4 && !acc) continue;
              if (C > 0) bi = C * IH; else if (!pass) { bi = JS.b * C; ms = JS.m; is = JS.i; }
              const nw = Math.max(0, acc - ka[i] * ms * (sg * (w[i] - w[p]) + bi) - is * acc), q = sg * (nw - acc); if (e) jh[i] = nw; else jl[i] = nw; w[p] -= ip * q; w[i] += iq * q;
            }
            const ex = rax[i], ey = ray[i], fx = rbx[i], fy = rby[i]; let ux = vx[i] - w[i] * fy - vx[p] + w[p] * ey, uy = vy[i] + w[i] * fx - vy[p] - w[p] * ex, ms = 1, is = 0;
            if (!pass) { ux += JS.b * (px[i] + fx - px[p] - ex); uy += JS.b * (py[i] + fy - py[p] - ey); ms = JS.m; is = JS.i; }
            const dt = 1 / (k1[i] * k3[i] - k2[i] * k2[i]), qx = -ms * dt * (k3[i] * ux - k2[i] * uy) - is * jx[i], qy = -ms * dt * (k1[i] * uy - k2[i] * ux) - is * jy[i];
            jx[i] += qx; jy[i] += qy; vx[p] -= im[p] * qx; vy[p] -= im[p] * qy; w[p] -= ip * (ex * qy - ey * qx); vx[i] += im[i] * qx; vy[i] += im[i] * qy; w[i] += iq * (fx * qy - fy * qx);
          }
          for (let k = 0; k < K; k++) if (on[k]) {             // ground: push out, then grip
            const b = ci[k], X = nx[k], Y = ny[k], qx = rx[k], qy = ry[k]; let bi = 0, ms = 1, is = 0; const d = sep[k];
            if (d > 0) bi = d * IH; else if (!pass) { bi = Math.max(CS.b * d, -3); ms = CS.m; is = CS.i; }
            const vn = (vx[b] - w[b] * qy) * X + (vy[b] + w[b] * qx) * Y, nn = Math.max(0, qn[k] - mn[k] * ms * (vn + bi) - is * qn[k]), q = nn - qn[k]; qn[k] = nn;
            vx[b] += im[b] * q * X; vy[b] += im[b] * q * Y; w[b] += ii[b] * q * (qx * Y - qy * X);
            const vt = (vx[b] - w[b] * qy) * Y - (vy[b] + w[b] * qx) * X, mf = mu[k] * nn, nt = clamp(qt[k] - mt[k] * vt, -mf, mf), f = nt - qt[k]; qt[k] = nt;
            vx[b] += im[b] * f * Y; vy[b] -= im[b] * f * X; w[b] += ii[b] * f * (-qx * X - qy * Y);
          }
          if (!pass) for (let i = 0; i < n; i++) {             // move
            px[i] += vx[i] * H; py[i] += vy[i] * H; const d = w[i] * H, d2 = d * d; a[i] += d;
            const sn = d * (1 - d2 / 6), cn = 1 - d2 / 2 * (1 - d2 / 12), C = c[i] * cn - s[i] * sn, S = s[i] * cn + c[i] * sn, q = 1 / Math.sqrt(C * C + S * S); c[i] = C * q; s[i] = S * q;
          }
          if (!pass) for (let k = 0; k < K; k++) if (on[k]) sep[k] = sep[k] > 0 ? Math.max(0, sep[k] + ((vx[ci[k]] - w[ci[k]] * ry[k]) * nx[k] + (vy[ci[k]] + w[ci[k]] * rx[k]) * ny[k]) * H) : 0;
        }
        for (let k = 0; k < K; k++) if (on[k] && qn[k] > 0) { const b = ci[k]; if (b < P) touch[b] = 1; if (b === 0) hit = true; if (b === this.ball && kind[b] === 3) this.landed = true; }
      }
      this.t++; if (!this.done) this.measure(hit);
    }
    drag() {                                                   // water: hard to push sideways, easy to slide along. That's how fins and tails work.
      const { P, n, L, W, c, s, vx, vy, w, im, ii } = this;
      for (let i = 0; i < n; i++) for (let e = -1; e < 2; e += 2) {
        const r = e * (L[i] + W[i]) * 0.3, qx = c[i] * r, qy = s[i] * r, ux = vx[i] - w[i] * qy, uy = vy[i] + w[i] * qx, vn = -ux * s[i] + uy * c[i], vt = ux * c[i] + uy * s[i], len = (L[i] + W[i]) * 0.5;
        const mn = 1 / (im[i] + ii[i] * r * r), an = 9 * len * Math.abs(vn) * H, at = (0.35 * len + 0.5 * W[i]) * Math.abs(vt) * H, fn = -vn * an / (1 + an / mn), ft = -vt * at / (1 + at * im[i]);
        const fx = -s[i] * fn + c[i] * ft, fy = c[i] * fn + s[i] * ft; vx[i] += im[i] * fx; vy[i] += im[i] * fy; w[i] += ii[i] * (qx * fy - qy * fx);
      }
    }
    measure(hit) {                                             // how good was it? score is what people see, fit is what decides who has children
      const { env, t, m, px, py, n } = this, sec = t / 60; let mx = 0, my = 0; for (let i = 0; i < n; i++) if (i !== this.ball) { mx += m[i] * px[i]; my += m[i] * py[i]; }
      this.mx = mx / this.M; this.my = my / this.M; const goal = env.goal;
      if (goal === 'jump') {
        if (t > 30) { let low = 9; for (let k = 0; k < this.K; k++) { const b = this.ci[k], x = px[b] + this.c[b] * this.cx[k] - this.s[b] * this.cy[k]; low = Math.min(low, py[b] + this.s[b] * this.cx[k] + this.c[b] * this.cy[k] - this.cr[k] - heightAt(this.gr, x)); } if (low > this.score) this.score = low; }
        if (this.my - this.y0 > this.far) this.far = this.my - this.y0; this.fit = this.score + 0.25 * this.far;
      } else if (goal === 'throw') {
        if (this.kind[this.ball] === 3) { this.score = Math.max(0, px[this.ball]); this.fit = px[this.ball]; if (this.landed || t >= this.end) this.done = true; } else this.fit = 0;
      } else {
        const v = this.mx, up = goal === 'climb' ? heightAt(this.gr, v) : 0; this.score = Math.max(0, goal === 'climb' ? up : v); this.fit = v + 4 * up + 0.06 * sec;
        if (v > this.far + 0.12) { this.far = v; this.farT = t; } if (t - this.farT > 210) this.done = true;      // stuck for 3.5 seconds: that's it
      }
      if (hit && this.fall && t > 12) { this.done = true; this.fell = true; if (goal !== 'throw') this.fit *= 0.75; if (goal === 'throw' && this.kind[this.ball] !== 3) this.score = 0; }
      if (t >= this.end && goal !== 'throw' || t >= this.end + 240) this.done = true;
    }
  }
  function trial(body, g, env) { const w = new Walker(body, g, env); while (!w.done) w.step(); return w; }
  const api = { Walker, trial, ground, heightAt, genes, inputs, HID, clamp, rnd };
  if (typeof module !== 'undefined') module.exports = api; else root.Phys = api;
})(typeof self !== 'undefined' ? self : this);
