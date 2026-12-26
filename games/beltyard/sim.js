/* sim.js: the rules of the factory, 30 small steps a second. No drawing here, so it also runs in Node. */
'use strict';
const SIM = (() => {
  const { ITEMS, RECIPES, KIND, K, AUTO } = typeof DATA !== 'undefined' ? DATA : require('./data.js');
  const TPS = 30, L = 240, GAP = 120, NI = ITEMS.length, REACH = 6, BOXMAX = 200, HIST = 300, EVERY = 60;
  const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];          // 0 right, 1 down, 2 left, 3 up
  const { BELT, SPLIT, FILTER, TIN, TOUT, CROSS, HUB, BOX, BIN, SINK, SOURCE } = K;
  const SPEED = [16, 24, 32, 40];                        // ✏️ EDIT: belt speeds, in 1/240 blocks a step

  class Sim {
    constructor(w, h) {
      const N = w * h;
      Object.assign(this, { w, h, N, tick: 0, dirty: true, machs: [], order: [], ev: [], sat: 1, load: 0, supply: 0, demand: 0,
        up: { belt: 0, drill: 0, smelt: 0, maker: 0 }, at: new Array(N).fill(null) });
      for (const k of ['ground', 'kind', 'dir', 'set', 'n', 'n2', 'last', 'want', 'rr']) this[k] = new Uint8Array(N);
      // every belt block has room for 2 things (a crossing for 2 + 2): what, how far along (0 to 240), last move, side it came from
      this.it = new Uint8Array(N * 4); this.ps = new Int16Array(N * 4); this.mv = new Uint8Array(N * 4); this.fr = new Uint8Array(N * 4);
      this.nx = new Int32Array(N * 4);                    // where each side leads: block, -1 = nowhere, -2-i = machine i
      for (const k of ['stock', 'total', 'made', 'used']) this[k] = new Float64Array(NI);
      this.hist = { made: new Uint16Array(NI * HIST), used: new Uint16Array(NI * HIST), got: new Uint16Array(NI * HIST), at: 0, n: 0 };
      this.was = { made: new Float64Array(NI), used: new Float64Array(NI), got: new Float64Array(NI) };
    }

    /* ---- building ---- */
    inside(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
    no(k, x, y) {                                         // why a part can't stand here ('' = it can)
      const d = KIND[k]; let ok = 0;
      for (let j = 0; j < d.s; j++) for (let i = 0; i < d.s; i++) {
        if (!this.inside(x + i, y + j)) return 'edge';
        const t = (y + j) * this.w + x + i, g = this.ground[t];
        if (g > 8) return g === 9 ? 'rock' : 'site';
        if (this.at[t]) return 'taken';
        if (g === 7 && !d.wet) return 'water';
        if (d.on && d.on.includes(g)) ok++;
      }
      return d.on && !ok ? d.dry : '';
    }
    clear(t) { this.n[t] = this.n2[t] = this.want[t] = 0; }
    place(p) {
      const { k, x, y } = p, w = this.w, t = y * w + x;
      if (!KIND[k] || this.no(k, x, y)) return null;
      this.dirty = true;
      if (k < 10) {                                       // belts and friends: just the block itself
        if (this.kind[t] !== k && (this.kind[t] === CROSS || k === CROSS)) this.clear(t);
        this.kind[t] = k; this.dir[t] = p.d & 3; this.set[t] = p.set | 0;
        return p;
      }
      const d = KIND[k], m = { k, x, y, s: d.s, d: p.d | 0, set: p.set | 0, out: p.out | 0, r: 0, inv: [0, 0, 0], buf: 0, item: 0, pr: 0, busy: false,
        st: 1, miss: 0, idle: 0, rr: 0, outs: [], fixed: !!p.fixed, need: p.need | 0, rate: +p.rate || 0, fill: 0, bad: 0, badT: -999, ore: 0, i: 0, run: 0 };
      const cnt = new Uint8Array(16);
      for (let j = 0; j < d.s; j++) for (let i = 0; i < d.s; i++) {
        const q = t + j * w + i;
        this.clear(q); this.kind[q] = k; this.at[q] = m; cnt[this.ground[q]]++;
      }
      if (d.on) { for (const g of d.on) if (cnt[g] > (cnt[m.ore] || 0) || !m.ore && cnt[g]) m.ore = g; m.rate = cnt[m.ore] * (d.mine || 0); m.item = m.ore; }
      m.mix = p.mix | 0;
      if (k === SOURCE) { m.item = m.set; m.rate = m.rate || 2; }
      if (d.fuel) m.r = d.fuel; else if (d.makes && RECIPES[m.set] && RECIPES[m.set].by === k) m.r = m.set;
      this.machs.push(m);
      return m;
    }
    part(x, y) {                                          // what stands here, in the same words place() understands
      if (!this.inside(x, y)) return null;
      const t = y * this.w + x, k = this.kind[t], m = this.at[t];
      if (!k) return null;
      if (!m) return { k, x, y, d: this.dir[t], set: this.set[t] };
      const p = { k, x: m.x, y: m.y, d: m.d, set: m.set };
      if (m.out) p.out = m.out;
      if (m.fixed) { p.fixed = 1; p.need = m.need; p.rate = m.rate; p.mix = m.mix; }
      return p;
    }
    remove(x, y) {
      const p = this.part(x, y);
      if (!p || p.fixed) return null;
      const t = y * this.w + x, m = this.at[t];
      this.dirty = true;
      if (!m) { this.clear(t); this.kind[t] = this.set[t] = 0; return p; }
      for (let j = 0; j < m.s; j++) for (let i = 0; i < m.s; i++) { const q = (m.y + j) * this.w + m.x + i; this.kind[q] = 0; this.at[q] = null; }
      this.machs.splice(this.machs.indexOf(m), 1);
      return p;
    }
    edit(adds, dels) {                                    // remove and build in one go; gives back what undoes it
      const back = { adds: [], dels: [] };
      for (const [x, y] of dels || []) { const p = this.remove(x, y); if (p) back.adds.push(p); }
      for (const p of adds || []) {
        if (!KIND[p.k] || this.no(p.k, p.x, p.y)) continue;
        for (let j = 0; j < KIND[p.k].s; j++) for (let i = 0; i < KIND[p.k].s; i++) { const q = this.part(p.x + i, p.y + j); if (q) back.adds.push(q); }
        if (this.place(p)) back.dels.push([p.x, p.y]);
      }
      return back;
    }

    /* ---- who gives to whom: worked out again after every change ---- */
    look(t, s) {
      const x = t % this.w + DX[s], y = (t / this.w | 0) + DY[s];
      if (!this.inside(x, y)) return -1;
      const u = y * this.w + x, k = this.kind[u];
      if (!k || k === TOUT) return -1;
      if (k >= 10) return -2 - this.at[u].i;
      return (k === BELT || k === TIN) && this.dir[u] === ((s + 2) & 3) ? -1 : u;
    }
    link() {
      const { w, N, kind, dir, nx, machs } = this;
      this.dirty = false; nx.fill(-1);
      machs.forEach((m, i) => { m.i = i; });
      for (let t = 0; t < N; t++) {
        const k = kind[t], d = dir[t];
        if (!k || k >= 10) continue;
        if (k === BELT || k === TOUT) nx[t * 4 + d] = this.look(t, d);
        else if (k === TIN) {                             // the next exit in line
          for (let i = 1; i <= REACH; i++) {
            const x = t % w + DX[d] * i, y = (t / w | 0) + DY[d] * i, u = y * w + x;
            if (!this.inside(x, y) || kind[u] === TIN && dir[u] === d) break;
            if (kind[u] === TOUT && dir[u] === d) { nx[t * 4 + d] = u; break; }
          }
        } else for (let s = 0; s < 4; s++) nx[t * 4 + s] = this.look(t, s);
      }
      // the end of a line moves first, so everything behind it can close up
      const seen = new Uint8Array(N), order = [], stack = [];
      for (let t = 0; t < N; t++) {
        if (!kind[t] || kind[t] >= 10 || seen[t]) continue;
        stack.push(t);
        while (stack.length) {
          const u = stack[stack.length - 1];
          if (seen[u]) { stack.pop(); if (seen[u] === 1) { seen[u] = 2; order.push(u); } continue; }
          seen[u] = 1;
          for (let s = 0; s < 4; s++) { const v = nx[u * 4 + s]; if (v >= 0 && !seen[v]) stack.push(v); }
        }
      }
      this.order = Int32Array.from(order);
      for (const m of machs) this.findOuts(m);
    }
    around(m, f) {                                        // all blocks that touch a machine: f(block, side of the machine)
      for (let s = 0; s < 4; s++) for (let i = 0; i < m.s; i++) {
        const x = s === 0 ? m.x + m.s : s === 2 ? m.x - 1 : m.x + i, y = s === 1 ? m.y + m.s : s === 3 ? m.y - 1 : m.y + i;
        if (this.inside(x, y)) f(y * this.w + x, s);
      }
    }
    uses(o, item) {                                       // could this machine do something with it?
      const k = o.k;
      if (!item) return false;
      if (k === HUB || k === BIN || k === BOX) return true;
      if (k === SINK) return o.set === item;
      if (k === K.DRONE) return !o.set || true;
      if (k === K.TURRET) return item === 21;
      if (KIND[k].auto && !o.set) return !!AUTO[item];
      return !!(o.r && RECIPES[o.r].slot[item]);
    }
    // Machines put things on belts that start at them, or else on belts that pass by. Machines that touch pass things on directly.
    findOuts(m) {
      m.outs = [];
      if (!KIND[m.k].makes) return;
      const item = KIND[m.k].mine || m.k === SOURCE || m.k === BOX || m.k === K.DRONE ? m.item : m.r ? RECIPES[m.r].out : 0, A = [], B = [];
      this.around(m, (u, s) => {
        if (m.out && m.out - 1 !== s) return;
        const k = this.kind[u], side = (s + 2) & 3;
        if (k >= 10) {
          const o = this.at[u];
          if (o.k !== m.k && (this.uses(o, item) || m.mix && this.uses(o, m.mix)) && !A.some(q => q.to === -2 - o.i)) A.push({ to: -2 - o.i, side, u, s });
        } else if ((k === BELT || k === TIN) && this.dir[u] !== side && (m.out || !this.comesBack(u, m))) (this.dir[u] === s ? A : B).push({ to: u, side, u, s });
      });
      m.outs = A.length ? A : B;
    }
    comesBack(u, m) {                                     // is this belt one that brings things to the machine?
      const { nx, kind, w } = this, me = -2 - m.i, seen = [u];
      for (let q = 0; q < seen.length && q < 80; q++) for (let s = 0; s < 4; s++) {
        const v = nx[seen[q] * 4 + s];
        if (v === me) return true;
        if (v >= 0 && !seen.includes(v)) seen.push(v);
      }
      for (let t = u, i = 0; i < 8; i++) {                // or one that comes out of the splitter that feeds it?
        let f = -1;
        for (let s = 0; s < 4; s++) {
          const x = t % w + DX[s], y = (t / w | 0) + DY[s], v = y * w + x;
          if (this.inside(x, y) && kind[v] > 0 && kind[v] < 10 && nx[v * 4 + ((s + 2) & 3)] === t) f = v;
        }
        if (f < 0) return false;
        if (kind[f] === SPLIT || kind[f] === FILTER) for (let s = 0; s < 4; s++) if (nx[f * 4 + s] === me) return true;
        t = f;
      }
      return false;
    }

    /* ---- one step ---- */
    step() {
      if (this.dirty) this.link();
      this.tick++;
      this.stepBelts();
      this.stepMachines();
      if (this.tick % EVERY === 0) this.count();
    }
    // Give a thing to a belt or a machine. side = where it comes in, over = how far in it already is. When two want in, they take turns.
    pushTo(to, side, item, over, v) {
      if (to < 0) return to < -1 && this.accept(this.machs[-to - 2], item);
      const lane = this.kind[to] === CROSS && (side & 1), cnt = lane ? this.n2 : this.n, b = to * 4 + (lane ? 2 : 0), c = cnt[to], bit = 1 << side;
      if (c) {
        const free = this.ps[b + c - 1] - GAP;
        if (c > 1 || free < 0) { this.want[to] |= bit; return false; }
        if (over > free) over = free;
      }
      if (this.last[to] === side && (this.want[to] & ~bit) && this.kind[to] !== CROSS) { this.want[to] = bit; return false; }
      const i = b + c;
      this.it[i] = item; this.ps[i] = over; this.mv[i] = v; this.fr[i] = side; cnt[to] = c + 1;
      this.last[to] = side; this.want[to] &= ~bit;
      return true;
    }
    lane(t, b, cnt, v) {
      const { it, ps, mv, fr, n, kind, nx } = this, k = kind[t], c = cnt[t], p0 = ps[b], side = fr[b], item = it[b];
      let p = p0 + v, lim = L - 1, gone = false;
      if (k === SPLIT || k === FILTER) {
        if (p >= L) {
          const front = (side + 2) & 3;
          if (k === FILTER && (!this.set[t] || item === this.set[t]) || k === SPLIT && this.set[t]) gone = this.pushTo(nx[t * 4 + front], side, item, p - L, v);
          if (!gone && !(k === FILTER && (!this.set[t] || item === this.set[t]))) for (let i = 0; i < 4 && !gone; i++) {
            const s = (this.rr[t] + i) & 3;
            if (s === side || k === FILTER && s === front) continue;
            if (this.pushTo(nx[t * 4 + s], (s + 2) & 3, item, p - L, v)) { gone = true; this.rr[t] = (s + 1) & 3; }
          }
        }
      } else {
        const s = k === CROSS ? (side + 2) & 3 : this.dir[t], to = nx[t * 4 + s];
        if (to === -1) lim = L - 70;                      // an open end: stop before the edge
        else if (to >= 0 && kind[to] !== CROSS && n[to]) { const q = L + ps[to * 4 + n[to] - 1] - GAP; if (q < lim) lim = q; }
        if (p >= L) gone = this.pushTo(to, (s + 2) & 3, item, p - L, v);
      }
      if (gone) {
        cnt[t] = c - 1;
        if (c > 1) { it[b] = it[b + 1]; fr[b] = fr[b + 1]; ps[b] = ps[b + 1] + v; mv[b] = v; }
        return;
      }
      if (p > lim) p = lim > p0 ? lim : p0;
      ps[b] = p; mv[b] = p - p0;
      if (c > 1) { const o = ps[b + 1]; let q = o + v; if (q > p - GAP) q = p - GAP > o ? p - GAP : o; ps[b + 1] = q; mv[b + 1] = q - o; }
    }
    stepBelts() {
      const { order, n, n2, kind } = this, v = SPEED[this.up.belt] || SPEED[3];
      for (let q = 0; q < order.length; q++) {
        const t = order[q];
        if (n[t]) this.lane(t, t * 4, n, v);
        if (n2[t] && kind[t] === CROSS) this.lane(t, t * 4 + 2, n2, v);
      }
    }
    accept(m, item) {
      const k = m.k;
      if (k === HUB) { this.stock[item]++; this.total[item]++; if (this.ev.length < 60) this.ev.push([0, m, item]); return true; }
      if (k === BIN) { m.run = this.tick; return true; }
      if (k === BOX) {
        if (m.buf >= BOXMAX || m.buf && m.item !== item) return false;
        if (m.item !== item) { m.item = item; this.dirty = true; }
        m.buf++; return true;
      }
      if (k === SINK) {
        if (item !== m.set) { m.bad = item; m.badT = this.tick; return false; }
        m.fill++; this.total[item]++; if (this.ev.length < 60) this.ev.push([0, m, item]);
        return true;
      }
      if (k === K.DRONE || k === K.TURRET) return this.acceptMore ? this.acceptMore(m, item) : false;
      let q = m.r ? RECIPES[m.r].slot[item] : 0;
      if (!q && KIND[k].auto && !m.set && AUTO[item] && !m.busy && !m.buf && (m.idle > 60 || !m.r || !(m.inv[0] + m.inv[1]))) {
        m.r = AUTO[item]; m.inv.fill(0); m.idle = 0; this.dirty = true; q = RECIPES[m.r].slot[item];
      }
      if (!q) { m.bad = item; m.badT = this.tick; return false; }
      if (m.inv[q - 1] >= RECIPES[m.r].cap[q - 1]) return false;
      m.inv[q - 1]++;
      return true;
    }
    begin(m, r) {                                         // take what's needed for the next piece
      if (r.out && m.buf >= r.n * 3) { m.st = m.outs.length ? 2 : 6; return false; }
      for (let i = 0; i < r.in.length; i++) if (m.inv[i] < r.in[i][1]) { m.st = 1; m.miss = r.in[i][0]; m.idle++; return false; }
      for (let i = 0; i < r.in.length; i++) { m.inv[i] -= r.in[i][1]; this.used[r.in[i][0]] += r.in[i][1]; }
      m.busy = true; m.idle = 0; m.st = 0;
      return true;
    }
    stepMachines() {
      let sup = 0, dem = 0;
      const { sat, load, up } = this;
      for (const m of this.machs) {
        const d = KIND[m.k];
        if (d.mine) {
          if (m.buf >= 4) m.st = m.outs.length ? 2 : 6;
          else {
            if (d.power) dem += d.power;
            m.pr += m.rate * (1 + up.drill / 2) * (d.power ? sat : 1) / TPS; m.st = d.power && sat < .1 ? 3 : 0; m.run++;
            if (m.pr >= 1) { m.pr -= 1; m.buf++; this.made[m.item]++; }
          }
        } else if (m.r) {
          const r = RECIPES[m.r];
          if (m.busy || this.begin(m, r)) {
            let v = 1;
            if (d.gives) { sup += d.gives; v = load; } else { v = 1 + up[d.up] / 2; if (d.power) { dem += d.power; v *= sat; m.st = sat < .1 ? 3 : 0; } }
            m.pr += v / (r.time * TPS); m.run += v > .05 ? 1 : 0;
            if (m.pr >= 1) {
              m.pr -= 1; m.busy = false;
              if (r.out) { m.buf += r.n; m.item = r.out; this.made[r.out] += r.n; }
              if (!this.begin(m, r)) m.pr = 0;
            }
          }
        } else if (d.gives) { sup += d.gives * (m.k === K.WHEEL ? m.rate0 || 1 : 1); m.run++; m.st = 0; }
        else if (m.k === SOURCE) { m.st = 0; if (m.buf < 3) { m.pr += m.rate / TPS; if (m.pr >= 1) { m.pr -= 1; m.buf++; } } }
        else if (m.k === SINK) { if (m.rate && m.fill > 0) m.fill = Math.min(m.need + 1, Math.max(0, m.fill - m.rate * .75 / TPS)); }
        else if (d.makes && !m.set && m.k !== BOX && m.k !== K.DRONE) { m.st = d.auto ? 1 : 4; m.miss = 0; }
        if (m.buf > 0 && m.outs.length) this.hand(m);
      }
      if (this.stepMore) dem += this.stepMore();
      this.supply = sup; this.demand = dem;
      this.sat = dem > sup && !this.freePower ? sup / dem : 1; this.load = sup ? Math.min(1, dem / sup) : 0;
    }
    hand(m) {
      const o = m.outs, c = o.length;
      for (let i = 0; i < c; i++) {
        const q = o[(m.rr + i) % c];
        if (this.pushTo(q.to, q.side, m.item, 0, 0)) { m.buf--; m.rr = (m.rr + i + 1) % c; if (m.mix) m.item = m.item === m.set ? m.mix : m.set; return; }
      }
    }
    count() {                                             // every 2 seconds one more dot for the graphs
      const h = this.hist, w = this.was;
      for (let i = 1; i < NI; i++) for (const [k, now] of [['made', this.made], ['used', this.used], ['got', this.total]]) {
        h[k][i * HIST + h.at] = now[i] - w[k][i]; w[k][i] = now[i];
      }
      h.at = (h.at + 1) % HIST; h.n = Math.min(HIST, h.n + 1);
    }
    perMin(what, item, secs = 30) {                       // things a minute, over the last seconds
      const h = this.hist, n = Math.min(h.n, Math.max(1, Math.round(secs * TPS / EVERY)));
      let sum = 0;
      for (let i = 1; i <= n; i++) sum += h[what][item * HIST + (h.at - i + HIST) % HIST];
      return n ? sum * 60 * TPS / EVERY / n : 0;
    }
    flush() {                                             // everything empty again, the parts stay
      this.n.fill(0); this.n2.fill(0); this.want.fill(0); this.dirty = true;
      for (const m of this.machs) { m.inv = [0, 0, 0]; m.buf = m.pr = m.fill = m.idle = 0; m.busy = false; if (KIND[m.k].auto && !m.set) m.r = 0; }
    }
    solved() { let any = false; for (const m of this.machs) if (m.k === SINK) { any = true; if (m.fill < m.need) return false; } return any; }
    parts() { let c = 0; for (let t = 0; t < this.N; t++) if (this.kind[t] && this.kind[t] < 10) c++; for (const m of this.machs) if (!m.fixed) c++; return c; }

    /* ---- in one line: why does it stand still? ---- */
    why(m) {
      const nm = i => ITEMS[i] ? ITEMS[i].many : 'things', d = KIND[m.k];
      if (m.k === HUB || m.k === BIN) return d.line;
      if (m.k === BOX) return m.buf >= BOXMAX ? 'Full.' : m.buf ? 'Holds ' + m.buf + ' ' + nm(m.item) + '.' : 'Empty.';
      if (m.k === SINK) return 'Wants ' + nm(m.set) + (m.rate ? ', ' + Math.round(m.rate * 60) + ' a minute.' : '.');
      if (m.k === SOURCE) return 'Gives ' + nm(m.set) + (m.mix ? ' and ' + nm(m.mix) : '') + '.';
      if (m.k === K.TURRET) return m.inv[0] ? 'Has ' + m.inv[0] + ' shells.' : 'Needs shells. Bring them on a belt.';
      if (m.k === K.DRONE) return m.st === 2 ? 'Waits: no free pad with the same number.' : m.inv[0] || m.air ? 'Sends ' + nm(m.inv[1]) + ' to the other pad.' : m.buf ? 'Got ' + m.buf + ' ' + nm(m.item) + '. Drag a belt out of it.' : 'Bring things here on a belt. Build a second pad with the same number.';
      if (m.st === 4) return 'Choose what it makes.';
      if (m.st === 6) return 'No belt leads away. Drag one out of it.';
      if (m.st === 2) return 'Full: nobody takes the ' + nm(m.item) + '.';
      if (m.st === 3) return 'No power.';
      if (m.st === 1 && m.r) return (this.tick - m.badT < 60 && m.bad ? 'Can\'t use ' + nm(m.bad) + '. ' : '') + 'Needs ' + nm(m.miss) + '.';
      if (m.st === 1) return 'Waits for ' + (m.k === K.SMELT ? 'ore' : 'work') + '.';
      if (d.power && this.sat < .99) return 'Slow: only ' + Math.round(this.sat * 100) + '% power.';
      return d.mine ? 'Digs ' + nm(m.item) + '.' : d.gives ? 'Gives ' + d.gives + ' power.' : 'Works.';
    }

    /* ---- saving ---- */
    save() {
      const p = [], m = [], ch = String.fromCharCode; let s = '';
      for (let t = 0; t < this.N; t++) {
        const k = this.kind[t];
        if (!k || k >= 10) continue;
        p.push(k, t, this.dir[t], this.set[t]);
        for (const [c, b] of [[this.n[t], t * 4], [k === CROSS ? this.n2[t] : 0, t * 4 + 2]]) {
          s += c; for (let i = b; i < b + c; i++) s += ch(40 + this.it[i]) + ch(40 + (this.ps[i] >> 2) + 64 * this.fr[i]);
        }
      }
      for (const q of this.machs) m.push([q.k, q.y * this.w + q.x, q.d, q.set, q.out, q.r, q.inv.join('.'), q.buf, q.item, +q.pr.toFixed(3), q.busy ? 1 : 0, q.fixed ? 1 : 0, q.need, q.rate, q.link || 0]);
      return { w: this.w, h: this.h, t: this.tick, p, s, m, up: this.up, raid: this.raid ? { on: this.raid.on, wave: this.raid.wave, broken: this.raid.broken, beaten: this.raid.beaten } : null, stock: [...this.stock], total: [...this.total] };
    }
    restore(o) {                                           // onto the same ground; anything odd is skipped
      const s = String(o.s || ''); let at = 0;
      for (const q of o.m || []) {
        const m = this.place({ k: q[0], x: q[1] % this.w, y: q[1] / this.w | 0, d: q[2], set: q[3], out: q[4], fixed: q[11], need: q[12], rate: q[13] });
        if (!m) continue;
        if (RECIPES[q[5]] && RECIPES[q[5]].by === m.k) m.r = q[5];
        m.inv = String(q[6]).split('.').slice(0, 3).map(v => Math.min(99, v | 0)); while (m.inv.length < 3) m.inv.push(0);
        m.buf = q[7] | 0; if (!KIND[m.k].mine && ITEMS[q[8]]) m.item = q[8];
        if (m.buf && !ITEMS[m.item]) m.buf = 0;
        m.pr = +q[9] || 0; m.busy = !!q[10] && !!m.r; m.link = q[14] | 0;
      }
      const p = o.p || [];
      for (let i = 0; i + 3 < p.length; i += 4) {
        const t = p[i + 1], ok = this.place({ k: p[i], x: t % this.w, y: t / this.w | 0, d: p[i + 2], set: p[i + 3] });
        for (const b of [0, 2]) {
          const c = Math.min(2, s.charCodeAt(at++) - 48) || 0;
          for (let j = 0; j < c; j++, at += 2) {
            const it = s.charCodeAt(at) - 40, v = s.charCodeAt(at + 1) - 40, e = t * 4 + b + j;
            if (!ok || !ITEMS[it] || !(v >= 0 && v < 256)) continue;
            this.it[e] = it; this.ps[e] = (v & 63) * 4; this.fr[e] = v >> 6; this.mv[e] = 0; (b ? this.n2 : this.n)[t] = j + 1;
          }
        }
      }
      this.tick = o.t | 0; for (const k in this.up) this.up[k] = Math.min(3, (o.up || {})[k] | 0);
      for (const k of ['stock', 'total']) this[k].forEach((_, i) => { this[k][i] = Math.max(0, +(o[k] || [])[i] || 0); });
      if (o.raid && this.raids) { this.raid = { wave: Math.min(999, o.raid.wave | 0), beaten: o.raid.beaten | 0, broken: (Array.isArray(o.raid.broken) ? o.raid.broken : []).filter(p => p && KIND[p.k] && Number.isInteger(p.x) && Number.isInteger(p.y)) }; this.raid = Object.assign({ next: 0, bots: [], shots: [], seed: 5 + this.raid.wave }, this.raid); this.raids(!!o.raid.on); }
      this.was.got.set(this.total); this.dirty = true;
      return this;
    }
  }
  return { Sim, TPS, L, GAP, DX, DY, NI, REACH, HIST, BOXMAX, SPEED };
})();
if (typeof module !== 'undefined') module.exports = SIM;
