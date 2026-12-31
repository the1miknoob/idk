// Works out one shot and writes down everything that moves, so the page can play it like a film: forwards, backwards, slowly.
// The physics is all in engine.js and vehicles.js (nothing here changes a result). This file runs in three places:
// in a Worker (worker.js), in the page itself if there are no Workers, and in Node for the tests.
(function (root, factory) {
  const node = typeof module === 'object' && module.exports;
  const api = node ? factory(require('./engine.js'), require('./vehicles.js'), require('./ballistics.js')) : factory(root.ImpactEngine, root.Vehicles, root.Ballistics);
  if (node) module.exports = api; else root.ArmorRun = api;
})(typeof self !== 'undefined' ? self : this, function (E, V, B) {
  'use strict';
  const FPS = 30, DEG = Math.PI / 180;
  // ✏️ EDIT: how many particles a shot gets. FAIR is what experiments and challenges always use, so they come out the same on every device.
  const FAIR = 2000, BUDGETS = [900, 1400, 2000, 3000, 5000], TANK = [7000, 10000, 15000];

  const own = new Map();
  function projOf(p) {   // an id from the library, or the settings of a shell from the workshop
    if (typeof p === 'string') return E.PROJECTILES.find(x => x.id === p) || E.PROJECTILES.find(x => x.id === 'ap88');
    const key = JSON.stringify(p); if (!own.has(key)) own.set(key, E.customProjectile(p)); return own.get(key);
  }
  const vehOf = v => (typeof v === 'string' ? V.VEHICLES.find(x => x.id === v) || V.VEHICLES[0] : v);

  // ---------- one shot ----------
  // job: { proj, v, aim, plates, budget } or, for a vehicle, { proj, v, veh, from, tilt, at, budget }. film: false only works out the result.
  class Run {
    constructor(job, film = true) {
      this.job = job; this.film = film; this.frames = []; this.play = 0; this.done = false; this.verdict = null; this.vt = 0; this.seen = 0; this.last = null;
      const P = this.P = { ...projOf(job.proj) }; if (job.v > 0) P.v = job.v;
      if (job.veh) {
        const veh = this.veh = vehOf(job.veh), run = this.vr = V.buildVehicle(veh, job.budget || TANK[1]);
        this.sim = run.sim; this.shot = { from: job.from || 'front', tilt: job.tilt || 0, at: job.at || aimOf(veh) };
        this.miss = job.idle || !V.aimShot(run, this.shot, P, null); this.group = run.group || []; this.f = run.frame;
      } else {
        const scene = { plates: job.plates, proj: { ...P, aim: job.aim || 0 } };
        scene.h = job.h || E.pickH(scene, job.budget || FAIR); this.sim = new E.Sim(scene); this.f = null;
      }
      this.st = this.vr ? V.states(this.vr) : null; this.dtF = this.pace();
      this.g = this.go();
      if (film) this.base();
    }
    pace() {   // how much time passes in the sim during one picture, so a film lasts about four seconds
      const P = this.P, s = this.sim, v = P.v / 1000, L = s.shape ? s.shape.x1 - s.shape.x0 : 100;
      const path = this.vr ? this.group.reduce((t, h) => t + h.T / Math.max(0.2, h.cos), 0) : this.job.plates.reduce((t, p) => t + E.plateThickness(p) / Math.max(0.25, Math.cos(p.ang * DEG)), 0) + (this.job.plates[this.job.plates.length - 1].x || 0);
      const est = P.kind === 'ke' ? (L + path * 1.2) / v * 0.8 + 110 : path / 3 + 200;
      return Math.min(14, Math.max(0.5, est / 118));
    }
    base() {   // where everything is before the shot
      const s = this.sim, n = s.n, q = this.q = s.h / (this.vr ? 20 : 50), X = this.X = new Int16Array(s.cap), Y = this.Y = new Int16Array(s.cap), Z = this.Z = new Uint8Array(s.cap);
      const mat = new Uint8Array(n), kind = new Uint8Array(n);
      this.n = n;
      for (let i = 0; i < n; i++) { this.look(i); X[i] = this.qx; Y[i] = this.qy; Z[i] = this.qz; mat[i] = s.mat[i]; kind[i] = (s.body[i] === 0 ? 1 : 0) | (s.nadj[i] <= 4 ? 2 : 0); }
      this.first = { n, q, h: s.h, X: X.slice(0, n), Y: Y.slice(0, n), Z: Z.slice(0, n), mat, kind, dtF: this.dtF, L: s.shape ? s.shape.x1 - s.shape.x0 : 0, st: this.st, miss: this.miss };
    }
    look(i) {   // one particle, in whole numbers: place, and heat (0 to 15) with how broken it is (0 to 7) and whether it's still there
      const s = this.sim, f = this.f; let x = s.px[i], y = s.py[i];
      if (f) { const a = f.O[0] + f.c * x - f.s * y; y = f.O[1] + f.s * x + f.c * y; x = a; }
      x = Math.round(x / this.q); y = Math.round(y / this.q);
      this.qx = x < -32767 ? -32767 : x > 32767 ? 32767 : x; this.qy = y < -32767 ? -32767 : y > 32767 ? 32767 : y;
      const heat = Math.max(0, Math.min(15, Math.round((s.T[i] - 293) / 90))), nb = s.nbond[i], br = nb ? Math.min(7, Math.round(7 * Math.max(0, nb - s.nadj[i]) / nb)) : 0;
      this.qz = heat | br << 4 | (s.alive[i] ? 128 : 0);
    }
    snap(step = 1 / FPS) {   // write down what changed since the last picture
      this.play += step;
      if (!this.film) return;
      const s = this.sim, n0 = this.n, n = s.n;
      if (this.X.length < n) for (const k of ['X', 'Y', 'Z']) { const a = new this[k].constructor(s.cap); a.set(this[k]); this[k] = a; }
      const { X, Y, Z } = this, ids = [], xy = [], z = [];
      for (let i = 0; i < n; i++) {
        this.look(i);
        const dx = this.qx - X[i], dy = this.qy - Y[i];
        if (i < n0 && dx < 3 && dx > -3 && dy < 3 && dy > -3 && this.qz === Z[i]) continue;
        X[i] = this.qx; Y[i] = this.qy; Z[i] = this.qz; ids.push(i); xy.push(this.qx, this.qy); z.push(this.qz);
      }
      const fr = { p: this.play, t: s.time, n, ids: Uint16Array.from(ids), xy: Int16Array.from(xy), z: Uint8Array.from(z) };
      if (n > n0) fr.mat = s.mat.slice(n0, n);
      this.n = n;
      const ev = []; while (this.seen < s.events.length) { const e = s.events[this.seen++], p = this.f ? this.f.toV([e.x, e.y]) : [e.x, e.y]; ev.push({ k: e.type, x: p[0], y: p[1], r: e.r || 0, big: !!e.big, era: !!e.era }); }
      if (ev.length) fr.ev = ev;
      if (s.res && s.res.vel) { fr.sp = Math.hypot(s.res.vel[0], s.res.vel[1]) * 1000; fr.dp = s.res.depth; }
      if (this.st) fr.st = this.st.slice();
      if (this.deb) { const m = V.turretMove(this.deb); if (m) fr.tur = [m.x0, m.y0, m.x, m.y, m.a]; }
      this.frames.push(fr);
    }
    // Same steps, same checks, same order as the workshop's loop, so the same shot ends the same way
    *go() {
      const s = this.sim, run = this.vr; let next = s.time + this.dtF, boom = -1, c = 0;
      if (this.miss) { this.result = { v: 'miss' }; this.done = true; return; }
      const zones = () => { if (!run || s.steps % 4) return false; const o = V.zoneTick(run, 4); this.st = V.states(run); if (o.booms) { boom = o.booms[0]; return true; } return false; };
      const pic = d => { if (s.time >= next) { this.snap(); next = s.time + d; } };
      while (s.steps < 60000) {
        s.step(); pic(this.dtF);
        if (zones()) break;
        if (s.steps % 40 === 0) { if (!this.verdict) { const v = s.verdict(); if (v) { this.verdict = v; this.vt = s.time; } } else if (s.time - this.vt > 90) break; }
        if (++c % 8 === 0) yield;
      }
      const v = this.verdict = this.verdict || s.settleVerdict() || 'stop', r = run ? s.res || s.measure() : s.measure();
      this.result = { v, vt: this.vt, depth: r.depth, resid: r.residual * 1000, broken: s.broken, steps: s.steps, spall: r.spall, massLeft: r.massLeft, time: s.time };
      if (run) yield* this.inside(boom, zones);
      this.snap(); this.done = true;
    }
    *inside(boom, zones) {   // a vehicle: what the bits do once they're in
      const s = this.sim, run = this.vr; let c = 0;
      if (boom < 0) {
        V.settle(run); const t0 = s.time; let next = t0;
        while (s.time - t0 < V.AIR) {
          s.step(); if (s.time >= next) { this.snap(); next = s.time + this.dtF * 12; }
          if (zones()) break;
          if (s.steps % 40 === 0 && V.busy(run) === 0) break;
          if (++c % 8 === 0) yield;
        }
      }
      const booms = boom >= 0 ? [{ k: boom, t: 0 }] : []; let fl = null;
      if (boom < 0) {   // loose bits fly on in straight lines
        const before = V.states(run); fl = V.launch(run); const after = V.states(run);
        const far = Math.min(9000, Math.max(0, ...fl.pieces.map(p => p.stop), ...fl.frags.map(f => (f.delay || 0) + f.stop))), vs = Math.max(2500, far / 1.1);
        const at = after.map((a, k) => { if (a === before[k]) return 0; let t = Infinity; for (const p of fl.pieces) for (const h of p.hits) if (h.k === k) t = Math.min(t, h.t / vs); for (const f of fl.frags) for (const h of f.hits) if (h.k === k) t = Math.min(t, ((f.delay || 0) + h.t) / vs); return isFinite(t) ? t : 0; });
        run.veh.modules.forEach((m, k) => { if (m.type === 'ammo' && after[k] === 2 && !run.boomed.includes(k)) { run.boomed.push(k); booms.push({ k, t: at[k] }); } });
        booms.sort((a, b) => a.t - b.t);
        const end = booms.length ? booms[0].t : fl.pieces.length || fl.frags.length ? far / vs + 0.3 : 0;
        for (let tp = 0; tp < end; tp += 1 / FPS) { V.placeFlight(run, fl, () => tp * vs); this.st = after.map((a, k) => (tp >= at[k] ? a : before[k])); this.snap(); yield; }
        V.landFlight(run, fl); this.st = after;
      }
      for (const b of booms) {   // ammo goes off: real physics again for a moment, then the pieces fly and fall
        V.ammoBlast(run, b.k); this.boom = b.k; this.st = V.states(run); const t0 = s.time; let next = t0;
        while (s.time - t0 < 200) { s.step(); if (s.time >= next) { this.snap(); next = s.time + 7; } if (++c % 4 === 0) yield; }
      }
      if (booms.length) { this.deb = V.makeDebris(run); let k = 0; while (!this.deb.done && k++ < 330) { V.stepDebris(run, this.deb, 1 / 60); if (k % 3 === 0) this.snap(1 / 20); yield; } }
      const f = V.fateOf(run); this.st = f.states; Object.assign(this.result, { fate: f.fate.id, text: f.fate.text, badge: f.fate.badge, states: f.states, boom: this.boom });
    }
    work(ms) {   // go on for about this long; true when it's finished
      const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()), t0 = now();
      while (!this.done && now() - t0 < ms) this.g.next();
      this.ms = (this.ms || 0) + now() - t0; return this.done;
    }
    all() { while (!this.done) this.g.next(); return this.result; }
  }
  const aimOf = veh => { if (veh.aim) return veh.aim; const b = V.bbox(veh, false); return [b[0], b[2] + (b[3] - b[2]) * 0.45]; };
  const result = job => new Run(job, false).all();

  // ---------- flying there ----------
  const weigh = new Map();
  function massOf(P) {   // roughly, in kg: the shape spun round its long axis
    if (weigh.has(P.id)) return weigh.get(P.id);
    const sh = E.makeShape(P.d), n = 60, dx = (sh.x1 - sh.x0) / n, dy = sh.r / 24, t = P.d.tail; let g = 0;
    for (let x = sh.x0 + dx / 2; x < sh.x1; x += dx) for (let y = dy / 2; y < sh.r; y += dy) { const m = sh.at(x, y); if (m) g += 2 * Math.PI * y * dy * dx * (E.MATERIALS[m] ? E.MATERIALS[m].rho : 1.6) / 1000; }
    if (t && t.at + t.len > P.d.len) g += Math.PI * t.r * t.r * t.len * t.rho / 1000;
    weigh.set(P.id, g / 1000); return g / 1000;
  }
  function speedAt(P, d) {   // air slows it down: light and wide things most (a motor keeps a rocket going)
    if (!d || P.d.tail && P.d.tail.tube) return P.v;
    if (P.d.shape === 'rod') return P.v * Math.exp(-5.5e-5 * d);   // (a heavy, thin dart hardly slows down)
    const r = E.makeShape(P.d).r / 1000, cd = /ball|musket|cannon|cube|anvil/.test(P.id + P.d.shape) ? 0.9 : 0.3;
    return P.v * Math.exp(-0.5 * 1.225 * cd * Math.PI * r * r / Math.max(0.002, massOf(P)) * d);
  }

  // ---------- the quick way: formulas (for charts and maps) ----------
  const block = (t, ang, mat = 'rha') => B.stationsFromPlates([{ x: 0, ang, len: 'auto', layers: [{ mat, t }] }], 0);
  const beats = r => r.verdict === 'pen' || r.verdict === 'spall';
  function through(P, v, ang, mat) {   // the thickest upright or tilted plate it still beats (mm)
    let a = 0, b = 1600; const S = { ...P, v };
    for (let k = 0; k < 10; k++) { const m = (a + b) / 2; if (beats(B.solve(S, block(m, ang, mat)))) a = m; else b = m; }
    return a;
  }
  const scaled = (g, s) => g.map(h => ({ ...h, T: h.T * s, part: { ...h.part, layers: h.part.layers.map(l => ({ ...l, t: l.t * s })) } }));
  function* map(o) {   // a vehicle, row by row: how strong is the armor there against this shell? (1 = just enough)
    const veh = vehOf(o.veh), P = { ...projOf(o.proj) }, geo = V.geometry(veh), b = V.bbox(veh, false), side = o.from === 'top', lo = side ? b[0] : b[2], hi = side ? b[1] : b[3], n = o.rows || 56, out = [];
    if (o.v) P.v = o.v;
    for (let k = 0; k < n; k++) {
      const u = lo + (k + 0.5) * (hi - lo) / n, at = side ? [u, b[3]] : [o.from === 'rear' ? b[1] : b[0], u], g = V.firstArmor(veh, { from: o.from || 'front', tilt: o.tilt || 0, at }, geo);
      if (!g.length) { out.push(null); continue; }
      const r = B.solve(P, B.stationsFromGroup(g)); let x = 0.12, y = 6;   // how many times thicker could it be and still lose?
      for (let i = 0; i < 9; i++) { const m = Math.sqrt(x * y); if (beats(B.solve(P, B.stationsFromGroup(scaled(g, m))))) x = m; else y = m; }
      out.push({ u, s: 1 / x, v: r.verdict, at, hit: V.entryPoint(veh, { from: o.from || 'front', tilt: o.tilt || 0, at }), parts: g.map(h => ({ n: h.part.n, t: h.T, a: Math.round(Math.acos(Math.min(1, h.cos)) / DEG), los: Math.round(h.T / Math.max(0.05, h.cos)) })) });
      yield;
    }
    return { rows: out, lo, hi };
  }
  function* chart(o) {   // how thick a plate it beats: by distance and by tilt, for each shell, and a table of both for one plate
    const out = { dist: [], tilt: [], grid: null };
    for (const id of o.shells) {
      const P = projOf(id), a = [], b = [];
      for (let k = 0; k <= 10; k++) { a.push(through(P, speedAt(P, k * 300), o.ang || 0)); yield; }
      for (let k = 0; k <= 15; k++) { b.push(through(P, speedAt(P, o.d || 0), k * 5)); yield; }
      out.dist.push(a); out.tilt.push(b);
    }
    if (o.grid) { const P = projOf(o.grid); out.grid = []; for (let k = 0; k <= 6; k++) { const row = []; for (let j = 0; j <= 7; j++) { row.push(through(P, speedAt(P, k * 500), j * 10)); yield; } out.grid.push(row); } }
    return out;
  }
  const calc = { map, chart };
  return { Run, FAIR, BUDGETS, TANK, FPS, projOf, vehOf, aimOf, result, massOf, speedAt, through, calc, map, chart };
});
