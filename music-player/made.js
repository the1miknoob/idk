'use strict';
// How rain, waves, a fire … are made: noise, filters and a lot of tiny drops, clicks and chirps. Runs in a Worker, so the page never waits for it.
(root => {
  const SR = 32000, rnd = Math.random;
  // ---------- One long piece of sound that can go round and round (its end melts into its start) ----------
  function loop(len, fill) {
    const over = SR, n = Math.round(len * SR), b = [new Float32Array(n), new Float32Array(n)];
    for (let c = 0; c < 2; c++) { const x = new Float32Array(n + over); fill(x, c); const y = b[c]; let top = 0; for (let i = 0; i < n; i++) { const k = i < over ? i / over : 1; y[i] = x[i] * Math.sqrt(k) + (i < over ? x[n + i] * Math.sqrt(1 - k) : 0); top = Math.max(top, Math.abs(y[i])); } for (let i = 0; i < n; i++) y[i] *= .5 / (top || 1); }
    return b;
  }
  const pass = (hz, high) => { const a = 1 - Math.exp(-2 * Math.PI * hz / SR); let y = 0; return x => { y += a * (x - y); return high ? x - y : y; }; };
  const white = () => rnd() * 2 - 1, soft = () => { let a = 0, b = 0, c = 0; return () => { const w = white(); a = .997 * a + .0299 * w; b = .985 * b + .0325 * w; c = .95 * c + .0483 * w; return a + b + c + .05 * w; }; };   // (every octave equally strong)
  const deep = () => { let y = 0; return () => (y = .998 * y + .02 * white()); };
  const add = (x, at, len, f) => { const a = Math.floor(at * SR), n = Math.min(x.length - a, Math.floor(len * SR)); for (let i = 0; i < n; i++) x[a + i] += f(i / SR); };
  const slow = (n, step) => { const p = Array.from({ length: n + 3 }, rnd); return t => { const i = Math.floor(t / step) % n, f = t / step % 1, s = f * f * (3 - 2 * f); return p[i] * (1 - s) + p[(i + 1) % n] * s; }; };
  const ALL = {   // name, icon, seconds, how it is made
    rain: ['Rain', '🌧', 22, x => { const p = soft(), h = pass(500, true), l = pass(7000), g = slow(12, 2); for (let i = 0; i < x.length; i++) x[i] = l(h(p())) * (.7 + .3 * g(i / SR)); for (let k = 0; k < 900; k++) { const f = 900 + rnd() * 3600, v = .05 + rnd() * rnd() * .35; add(x, rnd() * 22.8, .03, t => v * Math.exp(-t * 190) * Math.sin(2 * Math.PI * f * t * (1 + t * 6))); } }],
    storm: ['Thunder', '⛈', 40, x => { const p = deep(), l = pass(160), l2 = pass(90); const hits = [3, 17, 29].map(t => [t + rnd() * 4, .6 + rnd() * .4]); for (let i = 0; i < x.length; i++) { const t = i / SR; let g = .02; for (const [at, v] of hits) if (t > at) g += v * Math.min(1, (t - at) * 9) * Math.exp(-(t - at) * .55) * (.6 + .4 * Math.sin((t - at) * 7 + 3 * Math.sin((t - at) * 3))); x[i] = l2(l(p() * 9 * g)) * 6; } }],
    waves: ['Waves', '🌊', 36, (x, c) => { const p = soft(), l = pass(700), w = [9.1, 11.7]; for (let i = 0; i < x.length; i++) { const t = i / SR + c * .25; let g = .08; for (const T of [9, 12]) { const q = (t / T) % 1; g += Math.pow(Math.sin(Math.PI * Math.pow(q, .6)), 3) * .5; } const n = p(); x[i] = l(n) * g * 1.3 + (n - l(n)) * g * g * .75; } }],
    stream: ['Stream', '💧', 20, x => { const p = soft(), h = pass(350, true), l = pass(2600); for (let i = 0; i < x.length; i++) x[i] = l(h(p())) * .35; for (let k = 0; k < 1500; k++) { const f = 350 + rnd() * 1400, v = .03 + rnd() * .1, d = .03 + rnd() * .07; add(x, rnd() * 20.8, d, t => v * Math.sin(Math.PI * t / d) * Math.sin(2 * Math.PI * f * t * (1 + t * 9))); } }],
    wind: ['Wind', '💨', 30, (x, c) => { const p = soft(), g = slow(10, 3), g2 = slow(30, 1); let a = 0, b = 0; for (let i = 0; i < x.length; i++) { const t = i / SR + c * .4, v = .25 + .75 * g(t) * (.6 + .4 * g2(t)), f = 2 * Math.sin(Math.PI * (180 + 700 * v) / SR); a += f * (p() - a * .25 - b); b += f * a; x[i] = a * v * v; } }],
    fire: ['Campfire', '🔥', 24, x => { const p = deep(), l = pass(300), g = slow(24, 1); for (let i = 0; i < x.length; i++) x[i] = l(p()) * (.5 + .5 * g(i / SR)) * .8; for (let k = 0; k < 420; k++) { const v = rnd() * rnd() * .9, d = 160 + rnd() * 900, h = pass(700 + rnd() * 2500, true); add(x, rnd() * 24.8, .03, t => v * h(white()) * Math.exp(-t * d)); } }],
    night: ['Night', '🌙', 24, (x, c) => { const p = soft(), l = pass(400); for (let i = 0; i < x.length; i++) x[i] = l(p()) * .12; for (const [f, T, v] of [[4100, 1.3, .1], [4650, 1.71, .07], [3500, 2.4, .05]]) for (let t0 = c * .05; t0 < 25; t0 += T) for (let k = 0; k < 4; k++) add(x, t0 + k * .06, .045, t => v * Math.sin(Math.PI * t / .045) * Math.sin(2 * Math.PI * f * t)); }],
    train: ['Night train', '🚂', 19.2, x => { const p = deep(), l = pass(260), g = slow(8, 2.4); for (let i = 0; i < x.length; i++) x[i] = l(p()) * (.7 + .3 * g(i / SR)) * 1.4; for (let t0 = 0; t0 < 20; t0 += 1.6) for (const [o, v] of [[0, 1], [.16, .8], [.8, .7], [.96, .5]]) { const h = pass(900); add(x, t0 + o, .16, t => v * .6 * h(white()) * Math.exp(-t * 36) + v * .2 * Math.exp(-t * 26) * Math.sin(2 * Math.PI * 92 * t)); } }],
    clock: ['Clock', '🕒', 16, x => { for (let k = 0; k < 17; k++) add(x, k, .05, t => (k % 2 ? .7 : 1) * Math.exp(-t * 120) * (Math.sin(2 * Math.PI * (k % 2 ? 2100 : 2600) * t) + .4 * white())); }],
    brown: ['Deep noise', '⛰', 20, x => { const p = deep(); for (let i = 0; i < x.length; i++) x[i] = p(); }],
    pink: ['Soft noise', '🌫', 20, x => { const p = soft(); for (let i = 0; i < x.length; i++) x[i] = p(); }],
    fan: ['Fan', '🌀', 20, x => { const p = soft(), l = pass(900); for (let i = 0; i < x.length; i++) { const t = i / SR; x[i] = l(p()) * (.85 + .15 * Math.sin(2 * Math.PI * 7 * t)) + .012 * Math.sin(2 * Math.PI * 118 * t); } }],
  };
  const Made = { ALL, SR, make: id => loop(ALL[id][2], ALL[id][3]) };
  if (typeof module !== 'undefined') module.exports = Made; else root.Made = Made;
  if (typeof WorkerGlobalScope !== 'undefined' && root instanceof WorkerGlobalScope) root.onmessage = e => { const [l, r] = Made.make(e.data); root.postMessage({ id: e.data, l, r }, [l.buffer, r.buffer]); };
})(typeof self !== 'undefined' ? self : this);
