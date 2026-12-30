'use strict';
// A turntable for the DJ mode, in the browser's own sound thread: it can play a song at any speed, backwards too, jump and go round in a loop without a click.
class Deck extends AudioWorkletProcessor {
  constructor() {
    super(); Object.assign(this, { L: null, R: null, ratio: 1, pos: 0, speed: 0, rate: 1, on: false, hand: null, a: -1, b: -1, slow: .0016, jump: 0, old: 0, n: 0 });
    this.port.onmessage = ({ data: m }) => {
      if (m.L) { this.L = m.L; this.R = m.R; this.ratio = m.sr / sampleRate; this.sr = m.sr; this.pos = 0; this.speed = 0; this.on = false; this.a = this.b = -1; }
      if (m.on !== undefined) { this.on = m.on; this.slow = m.slow || .0016; } if (m.rate !== undefined) this.rate = m.rate; if (m.hand !== undefined) this.hand = m.hand;
      if (m.at !== undefined && this.L) { this.old = this.pos; this.jump = 1; this.pos = Math.max(0, Math.min(this.L.length - 2, m.at * this.sr)); }
      if (m.by !== undefined && this.L) { this.old = this.pos; this.jump = 1; this.pos = Math.max(0, Math.min(this.L.length - 2, this.pos + m.by * this.sr)); }
      if (m.loop !== undefined) { this.a = m.loop ? m.loop[0] * this.sr : -1; this.b = m.loop ? m.loop[1] * this.sr : -1; }
    };
  }
  read(x, p) { const i = Math.floor(p), f = p - i, y0 = x[i - 1] || 0, y1 = x[i] || 0, y2 = x[i + 1] || 0, y3 = x[i + 2] || 0; return ((((3 * (y1 - y2) - y0 + y3) / 2 * f + 2 * y2 + y0 - (5 * y1 + y3) / 2) * f + (y2 - y0) / 2) * f + y1) / 32768; }
  process(inp, out) {
    const [l, r] = out[0], L = this.L; if (!L) return true; const R = this.R, len = L.length;
    for (let i = 0; i < l.length; i++) {
      const want = this.hand !== null ? this.hand : this.on ? this.rate : 0; this.speed += (want - this.speed) * (this.hand !== null ? .006 : this.slow); if (!want && Math.abs(this.speed) < .001) this.speed = 0;
      this.pos += this.speed * this.ratio; if (this.jump > 0) this.old += this.speed * this.ratio;
      if (this.b > this.a && this.a >= 0 && this.speed > 0 && this.pos >= this.b && this.pos < this.b + this.sr) { this.old = this.pos; this.jump = 1; this.pos -= this.b - this.a; }
      if (this.pos < 0) this.pos = 0; else if (this.pos >= len - 2) { this.pos = len - 2; if (this.on) { this.on = false; this.port.postMessage({ end: true }); } }
      const v = Math.min(1, Math.abs(this.speed) * 6); let a = this.read(L, this.pos), b = this.read(R, this.pos);
      if (this.jump > 0) { const j = this.jump; a = a * (1 - j) + this.read(L, this.old) * j; b = b * (1 - j) + this.read(R, this.old) * j; this.jump -= .004; }   // (a jump melts over a few milliseconds)
      l[i] = a * v; if (r) r[i] = b * v;
    }
    if (++this.n % 4 === 0) this.port.postMessage({ pos: this.pos / this.sr, speed: this.speed }); return true;
  }
}
class Tap extends AudioWorkletProcessor {   // writes down what comes out, for the recording
  constructor() { super(); this.on = true; this.port.onmessage = () => { this.on = false; }; }
  process([x]) { if (!this.on) return false; if (x.length) { const l = x[0], r = x[1] || l, o = new Int16Array(l.length * 2); for (let i = 0; i < l.length; i++) { o[i * 2] = Math.max(-1, Math.min(1, l[i])) * 32767; o[i * 2 + 1] = Math.max(-1, Math.min(1, r[i])) * 32767; } this.port.postMessage(o, [o.buffer]); } return true; }
}
registerProcessor('deck', Deck); registerProcessor('tap', Tap);
