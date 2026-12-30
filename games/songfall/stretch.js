'use strict';
// Slower or faster without sounding deeper or higher: the sound is cut into short pieces that overlap, and every piece is moved a little until it fits the one before.
{
const SF = globalThis.SF = globalThis.SF || {};
SF.stretch = (ch, sr, speed, say = () => {}) => {
  const n = ch[0].length, W = Math.round(sr * .06) & ~1, H = W >> 1, S = Math.round(sr * .012), m = Math.floor(n / speed), out = ch.map(() => new Float32Array(m + W)), win = new Float32Array(W); for (let i = 0; i < W; i++) win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / W);
  const one = i => { let s = 0; for (const c of ch) s += c[i] || 0; return s; }; let prev = 0;
  for (let o = 0, k = 0; o < m; o += H, k++) {
    const want = Math.round(o * speed); let best = want;
    if (k) { let top = -1e9; const nat = prev + H; for (let step = 16, a = -S, b = S, c = 0; step >= 2; step >>= 2, a = best - want - 16, b = best - want + 16) { top = -1e9; const mid = best; for (let d = a; d <= b; d += step) { const p = want + d; if (p < 0 || p + H >= n) continue; c = 0; for (let i = 0; i < H; i += 6) c += one(p + i) * one(nat + i); if (c > top) { top = c; best = p; } } if (top === -1e9) best = mid; } }
    for (let q = 0; q < ch.length; q++) { const A = ch[q], O = out[q]; for (let i = 0; i < W; i++) O[o + i] += (A[best + i] || 0) * (k || i >= H ? win[i] : 1); } prev = best; if (!(k & 63)) say(o / m);
  }
  return out;
};
}
if (typeof module !== 'undefined') module.exports = globalThis.SF;
