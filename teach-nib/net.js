// net.js: a small neural network in plain JavaScript. It runs in the page, in a Worker and in Node.
// A network is layers of blocks. Every block adds up its inputs times its own numbers ("weights") and bends the result.
// Learning: guess, see how wrong it was, and move every weight a tiny bit in the direction that makes the mistake smaller.
'use strict';
const Net = (() => {
  // dice that can be repeated: the same seed always rolls the same numbers
  const dice = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const bell = r => Math.sqrt(-2 * Math.log(1 - r() * .999999)) * Math.cos(6.283185 * r());
  const SHAPES = { tanh: 1, relu: 1, sigmoid: 1 }, LEAK = .02;
  // how the three ways to learn use the same speed: a "smart" step needs a smaller number than a plain one
  const PACE = { step: 1, roll: .2, smart: .06 };
  const sane = n => n === n && n > -1e6 && n < 1e6 ? n : 0;

  class Net {
    constructor(sizes, o = {}) {
      const A = o.exact ? Float64Array : Float32Array, r = dice(o.seed === undefined ? 7 : o.seed);
      this.sizes = sizes.slice(); this.act = SHAPES[o.act] ? o.act : 'tanh'; this.t = 0;
      this.a = sizes.map(n => new A(n)); this.d = sizes.map(n => new A(n));
      this.w = []; this.g = []; this.m = []; this.v = [];
      for (let l = 1; l < sizes.length; l++) {
        const n = sizes[l - 1], k = (n + 1) * sizes[l], w = new A(k), size = Math.sqrt((this.act === 'relu' ? 2 : 1) / n);
        for (let i = 0; i < k; i++) w[i] = (i + 1) % (n + 1) ? bell(r) * size : 0;   // (every block's last number is its "bias": a push of its own)
        this.w.push(w); this.g.push(new A(k)); this.m.push(new A(k)); this.v.push(new A(k));
      }
    }
    get count() { return this.w.reduce((s, w) => s + w.length, 0); }
    // forward: numbers in, chances out (they add up to 1)
    run(x) {
      const first = this.a[0], last = this.w.length - 1; for (let i = 0; i < first.length; i++) first[i] = sane(x[i]);
      for (let l = 0; l <= last; l++) {
        const w = this.w[l], A = this.a[l], O = this.a[l + 1], n = A.length, m = O.length;
        for (let j = 0, k = 0; j < m; j++) { let s = 0; for (let i = 0; i < n; i++) s += w[k++] * A[i]; O[j] = s + w[k++]; }
        if (l < last) { if (this.act === 'tanh') for (let j = 0; j < m; j++) O[j] = Math.tanh(O[j]); else if (this.act === 'relu') for (let j = 0; j < m; j++) O[j] = O[j] > 0 ? O[j] : LEAK * O[j]; else for (let j = 0; j < m; j++) O[j] = 1 / (1 + Math.exp(-O[j])); }
        else { let top = -Infinity, sum = 0; for (let j = 0; j < m; j++) if (O[j] > top) top = O[j]; for (let j = 0; j < m; j++) sum += O[j] = Math.exp(O[j] - top); for (let j = 0; j < m; j++) O[j] /= sum; }
      }
      return this.a[last + 1];
    }
    // backward: how much did each weight add to the mistake? (adds it to this.g, gives back how wrong the guess was)
    blame(y) {
      const L = this.w.length, out = this.a[L], loss = -Math.log(Math.max(1e-7, out[y]));
      for (let j = 0; j < out.length; j++) this.d[L][j] = out[j] - (j === y ? 1 : 0);
      for (let l = L - 1; l >= 0; l--) {
        const w = this.w[l], g = this.g[l], A = this.a[l], D = this.d[l], E = this.d[l + 1], n = A.length, m = E.length;
        if (l) D.fill(0);
        for (let j = 0, k = 0; j < m; j++, k += n + 1) { const e = E[j]; if (!e) continue; for (let i = 0; i < n; i++) g[k + i] += e * A[i]; g[k + n] += e; if (l) for (let i = 0; i < n; i++) D[i] += e * w[k + i]; }
        if (l) { if (this.act === 'tanh') for (let i = 0; i < n; i++) D[i] *= 1 - A[i] * A[i]; else if (this.act === 'relu') for (let i = 0; i < n; i++) D[i] *= A[i] > 0 ? 1 : LEAK; else for (let i = 0; i < n; i++) D[i] *= A[i] * (1 - A[i]); }
      }
      return loss;
    }
    // one step after n examples: 'step' = straight on, 'roll' = with a run-up, 'smart' = every weight finds its own pace
    move(n, o = {}) {
      const how = PACE[o.how] ? o.how : 'smart', rate = Math.min(10, Math.max(0, o.rate === undefined ? .1 : o.rate)) * PACE[how], decay = o.decay || 0; this.t++;
      let size = 0; for (const g of this.g) for (let i = 0; i < g.length; i++) { g[i] = sane(g[i] / n); size += g[i] * g[i]; }
      size = Math.sqrt(size); const cut = size > 5 ? 5 / size : 1;   // (never a giant leap: that is how networks break)
      const b1 = 1 - Math.pow(.9, this.t), b2 = 1 - Math.pow(.999, this.t);
      for (let l = 0; l < this.w.length; l++) {
        const w = this.w[l], g = this.g[l], m = this.m[l], v = this.v[l];
        for (let i = 0; i < w.length; i++) {
          const s = g[i] * cut + decay * w[i]; let d;
          if (how === 'step') d = s; else if (how === 'roll') d = m[i] = .9 * m[i] + s; else { m[i] = .9 * m[i] + .1 * s; v[i] = .999 * v[i] + .001 * s * s; d = m[i] / b1 / (Math.sqrt(v[i] / b2) + 1e-7); }
          const z = w[i] - rate * d; w[i] = z > 40 ? 40 : z < -40 ? -40 : z === z ? z : 0;
        }
        g.fill(0);
      }
    }
    // look at every example once, in a new order. Gives back {loss: how wrong on average, wrong: part of wrong guesses}
    pass(X, Y, o = {}) {
      const n = X.length, size = Math.max(1, o.batch || 10), r = o.dice || Math.random; if (!n) return { loss: 0, wrong: 0 };
      if (!this.order || this.order.length !== n) this.order = Array.from({ length: n }, (_, i) => i);
      const q = this.order; for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = q[i]; q[i] = q[j]; q[j] = t; }
      let loss = 0, wrong = 0, k = 0;
      for (let i = 0; i < n; i++) { const e = q[i]; this.run(X[e]); if (this.top() !== Y[e]) wrong++; loss += this.blame(Y[e]); if (++k === size || i === n - 1) { this.move(k, o); k = 0; } }
      return { loss: loss / n, wrong: wrong / n };
    }
    test(X, Y) { let loss = 0, wrong = 0; for (let i = 0; i < X.length; i++) { this.run(X[i]); loss -= Math.log(Math.max(1e-7, this.a[this.a.length - 1][Y[i]])); if (this.top() !== Y[i]) wrong++; } return { loss: loss / (X.length || 1), wrong: wrong / (X.length || 1) }; }
    top() { const o = this.a[this.a.length - 1]; let b = 0; for (let i = 1; i < o.length; i++) if (o[i] > o[b]) b = i; return b; }
    // as short text: every weight becomes one or two letters-worth of bytes
    save(bits = 16) {
      const top = bits === 8 ? 127 : 32767, scales = [], bytes = [];
      for (const w of this.w) { let s = 1e-6; for (const n of w) s = Math.max(s, Math.abs(n)); scales.push(s.toPrecision(6)); s = +s.toPrecision(6); for (const n of w) { const q = Math.max(-top, Math.min(top, Math.round(n / s * top))); if (bits === 8) bytes.push(q & 255); else bytes.push(q & 255, q >> 8 & 255); } }
      let t = ''; for (let i = 0; i < bytes.length; i += 4096) t += String.fromCharCode(...bytes.slice(i, i + 4096));
      return ['nib1', this.sizes.join('-'), this.act, bits === 8 ? 8 : 16, scales.join('_'), btoa(t)].join(';');
    }
    static load(text) {   // gives null when anything about the text is wrong
      try {
        const [tag, sizes, act, bits, scales, data] = String(text).split(';'), S = sizes.split('-').map(Number), Z = scales.split('_').map(Number), two = bits === '16', top = two ? 32767 : 127;
        if (tag !== 'nib1' || !SHAPES[act] || !two && bits !== '8' || S.length < 2 || S.length > 7 || S.some(n => !(n >= 1 && n <= 1024 && n % 1 === 0)) || Z.length !== S.length - 1 || Z.some(n => !(n > 0 && n <= 41))) return null;
        let need = 0; for (let l = 1; l < S.length; l++) need += (S[l - 1] + 1) * S[l]; if (need > 80000) return null;
        const t = atob(data); if (t.length !== need * (two ? 2 : 1)) return null;
        const net = new Net(S, { act }); let p = 0;
        net.w.forEach((w, l) => { for (let i = 0; i < w.length; i++) { let q = t.charCodeAt(p++); if (two) { q |= t.charCodeAt(p++) << 8; q = q << 16 >> 16; } else q = q << 24 >> 24; w[i] = q / top * Z[l]; } });
        return net;
      } catch (e) { return null; }
    }
    copyFrom(b) { this.w.forEach((w, l) => w.set(b.w[l])); return this; }
  }
  Net.dice = dice; Net.bell = bell;
  return Net;
})();
if (typeof module !== 'undefined') module.exports = Net;
