'use strict';
// Listens to a whole song and finds out how loud it is, where it really starts and ends, its tempo, its key, how much energy it has, and its shape.
// The page runs it in a Worker (last lines), so the music never stutters. The tests run it in Node.
(function (root) {
  // ---------- How much of every tone is in a piece of sound ----------
  function fft(n) {
    const half = n / 2, bits = Math.log2(n), cos = new Float32Array(half), sin = new Float32Array(half), win = new Float32Array(n), rev = new Uint32Array(n), re = new Float32Array(n), im = new Float32Array(n);
    for (let i = 0; i < half; i++) { cos[i] = Math.cos(2 * Math.PI * i / n); sin[i] = -Math.sin(2 * Math.PI * i / n); }
    for (let i = 0; i < n; i++) { win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / n); let r = 0; for (let b = 0; b < bits; b++) if (i >> b & 1) r |= 1 << bits - 1 - b; rev[i] = r; }
    return (x, at, out) => {
      for (let i = 0; i < n; i++) { re[rev[i]] = (x[at + i] || 0) * win[i]; im[i] = 0; }
      for (let size = 2; size <= n; size *= 2) {
        const h = size / 2, step = n / size;
        for (let i = 0; i < n; i += size) for (let j = 0, k = 0; j < h; j++, k += step) {
          const a = i + j, b = a + h, tr = re[b] * cos[k] - im[b] * sin[k], ti = re[b] * sin[k] + im[b] * cos[k];
          re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        }
      }
      for (let i = 0; i < half; i++) out[i] = Math.sqrt(re[i] * re[i] + im[i] * im[i]);
      return out;
    };
  }
  const mix = chs => { if (chs.length < 2) return chs[0]; const [a, b] = chs, m = new Float32Array(a.length); for (let i = 0; i < m.length; i++) m[i] = (a[i] + b[i]) / 2; return m; };

  // ---------- Loudness, the way radio stations measure it (LUFS: 0 is the loudest, most songs are -7 to -20) ----------
  function loudness(chs, sr) {
    let K = Math.tan(Math.PI * 1681.974450955533 / sr), Q = .7071752369554196; const Vh = Math.pow(10, 3.999843853973347 / 20), Vb = Math.pow(Vh, .4996667741545416), a0 = 1 + K / Q + K * K;
    const b0 = (Vh + Vb * K / Q + K * K) / a0, b1 = 2 * (K * K - Vh) / a0, b2 = (Vh - Vb * K / Q + K * K) / a0, a1 = 2 * (K * K - 1) / a0, a2 = (1 - K / Q + K * K) / a0;
    K = Math.tan(Math.PI * 38.13547087602444 / sr); Q = .5003270373238773; const c = 1 + K / Q + K * K, c1 = 2 * (K * K - 1) / c, c2 = (1 - K / Q + K * K) / c;
    const step = Math.round(sr / 10), sums = new Float64Array(Math.max(1, Math.floor(chs[0].length / step))); let peak = 0;
    for (const x of chs.slice(0, 2)) {
      let x1 = 0, x2 = 0, y1 = 0, y2 = 0, z1 = 0, z2 = 0;
      for (let s = 0, i = 0; s < sums.length; s++) {
        let sum = 0;
        for (const end = Math.min(x.length, i + step); i < end; i++) {
          const v = x[i], y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2, z = y - 2 * y1 + y2 - c1 * z1 - c2 * z2;
          x2 = x1; x1 = v; y2 = y1; y1 = y; z2 = z1; z1 = z; sum += z * z; if (v > peak) peak = v; else if (-v > peak) peak = -v;
        }
        sums[s] += sum / step * (chs.length < 2 ? 2 : 1);
      }
    }
    const lufs = v => -.691 + 10 * Math.log10(v + 1e-12), blocks = [];
    for (let i = 0; i + 4 <= sums.length; i++) blocks.push((sums[i] + sums[i + 1] + sums[i + 2] + sums[i + 3]) / 4);
    if (!blocks.length) blocks.push(sums.reduce((a, v) => a + v, 0) / sums.length);
    const mean = a => a.reduce((s, v) => s + v, 0) / a.length, loud = blocks.filter(v => lufs(v) > -70); if (!loud.length) return { lufs: -70, peak };
    const gate = lufs(mean(loud)) - 10; return { lufs: Math.round(lufs(mean(loud.filter(v => lufs(v) > gate))) * 10) / 10, peak: Math.round(peak * 1000) / 1000 };
  }

  // ---------- Where the sound starts and ends (many files have silence around the song) ----------
  function edges(x, sr) {
    const step = Math.round(sr / 200), n = Math.ceil(x.length / step), top = new Float32Array(n); let max = 0;
    for (let k = 0; k < n; k++) { let m = 0; for (let i = k * step, e = Math.min(x.length, i + step); i < e; i++) { const v = Math.abs(x[i]); if (v > m) m = v; } top[k] = m; if (m > max) max = m; }
    const lim = Math.max(.0016, max * .004); let a = 0, b = n - 1; while (a < n && top[a] < lim) a++; while (b > a && top[b] < lim) b--;
    return a >= n ? { from: 0, to: x.length / sr } : { from: a * step / sr, to: Math.min(x.length, (b + 1) * step) / sr };
  }

  // ---------- Tempo: where do sounds begin, and how often? ----------
  const HOP = 256, FRAME = 1024, LATE = 0.65;   // (LATE: a beat shows up when about half of it is in the window; measured with the tests)
  function onsets(x, sr) {
    const run = fft(FRAME), mag = new Float32Array(FRAME / 2), n = Math.max(0, Math.floor((x.length - FRAME) / HOP)), all = new Float32Array(n), low = new Float32Array(n), bright = [0, 0];
    const cuts = [0]; for (let f = 90; f < sr / 2; f *= 1.35) cuts.push(Math.min(FRAME / 2, Math.max(cuts[cuts.length - 1] + 1, Math.round(f / sr * FRAME)))); const B = cuts.length - 1, before = new Float32Array(B);
    for (let t = 0; t < n; t++) {
      run(x, t * HOP, mag); let a = 0, l = 0;
      for (let b = 0; b < B; b++) {
        let s = 0; for (let i = cuts[b]; i < cuts[b + 1]; i++) s += mag[i] * mag[i]; const v = Math.log(1 + 6 * Math.sqrt(s)), d = v - before[b]; before[b] = v; bright[b * 2 > B ? 1 : 0] += Math.sqrt(s);
        if (t && d > 0) { a += d; if (b < 3) l += d; }
      }
      all[t] = a / B; low[t] = l / 3;
    }
    return { all, low, bright: bright[1] / (bright[0] + bright[1] || 1), rate: sr / HOP };
  }
  function tempo(on) {
    const { all, low, rate } = on, n = all.length; if (n < rate * 6) return {};
    const env = new Float32Array(n), w = Math.round(rate * .4); let sum = 0;   // take away what's always there, keep what stands out
    const raw = i => i >= 0 && i < n ? all[i] + low[i] : 0; for (let i = -w; i < n; i++) { sum += raw(i + w) - raw(i - w - 1); if (i >= 0) env[i] = Math.max(0, raw(i) - sum / (2 * w + 1)); }
    const lags = Math.min(n - 1, Math.round(rate * 8.2)), R = new Float32Array(lags + 1), m = Math.min(n, 60000); let zero = 0; for (let i = 0; i < m; i++) zero += env[i] * env[i]; if (!(zero > 1e-6)) return {};
    for (let l = 1; l <= lags; l++) { let s = 0; for (let i = l; i < m; i++) s += env[i] * env[i - l]; R[l] = s / zero * m / (m - l); }
    const at = l => { const i = Math.floor(l), f = l - i; return i + 1 > lags ? 0 : Math.max(R[i] * (1 - f) + R[i + 1] * f, 0); };
    const wide = l => Math.max(at(l - .6), at(l), at(l + .6));
    let best = 0, bpm = 0;
    for (let b = 62; b <= 190; b += .25) {
      const lag = 60 / b * rate; let on2 = 0, off = 0, k = 0; for (; k < 8 && (k + 1) * lag < lags; k++) { on2 += wide((k + 1) * lag); off += wide((k + .5) * lag); }
      const s = (on2 - .5 * off) / k * Math.exp(-.5 * Math.pow(Math.log2(b / 118) / .85, 2)); if (s > best) { best = s; bpm = b; }
    }
    if (!bpm) return {};
    // the whole song together tells the exact tempo
    const strong = f => { let re = 0, im = 0; for (let h = 1; h <= 2; h++) { const c = Math.cos(2 * Math.PI * f * h), s = Math.sin(2 * Math.PI * f * h); let a = 1, b = 0, x = 0, y = 0; for (let i = 0; i < n; i++) { x += env[i] * a; y += env[i] * b; const q = a * c - b * s; b = a * s + b * c; a = q; } if (h === 1) re = Math.hypot(x, y); else im = Math.hypot(x, y); } return re + im; };
    let top = 0, exact = bpm; for (const [span, step] of [[bpm * .025, Math.max(.02, 6 / (n / rate))], [Math.max(.04, 8 / (n / rate)), .004]]) { const mid = exact; for (let b = mid - span; b <= mid + span; b += step) { const s = strong(b / 60 / rate); if (s > top) { top = s; exact = b; } } }
    let total = 0; for (let i = 0; i < n; i++) total += env[i];
    const period = 60 / exact * rate; let phase = 0, most = -1;   // which of the possible places is the beat? The one with the low drum.
    for (let p = 0; p < period; p += .5) { let s = 0; for (let k = p; k < n - 1; k += period) { const i = Math.floor(k), f = k - i; s += (env[i] + 1.5 * low[i]) * (1 - f) + (env[i + 1] + 1.5 * low[i + 1]) * f; } if (s > most) { most = s; phase = p; } }
    let peaks = 0; const mean = total / n; for (let i = 1; i < n - 1; i++) if (env[i] > Math.max(mean * 2.2, .25) && env[i] >= env[i - 1] && env[i] > env[i + 1]) peaks++;
    const near = Math.round(exact); if (Math.abs(exact - near) < .03) exact = near;
    return { bpm: Math.round(exact * 100) / 100, beat: ((phase * HOP + FRAME * LATE) / (rate * HOP)) % (60 / exact), sure: Math.round(Math.min(1, best * 1.6) * 100) / 100, busy: peaks / (n / rate) };
  }

  // ---------- Key: which of the 12 notes are played most, and which scale do they fit? ----------
  const MAJOR = [.238, .006, .111, .006, .137, .094, .016, .214, .009, .080, .008, .081], MINOR = [.220, .006, .104, .123, .019, .103, .012, .214, .062, .022, .061, .052];
  function key(x, sr) {
    const N = 8192, run = fft(N), mag = new Float32Array(N / 2), found = [], notes = new Float32Array(12); let cx = 0, cy = 0;
    const lo = Math.ceil(60 / sr * N), hi = Math.floor(2000 / sr * N), hop = Math.max(N / 2, Math.floor(x.length / 1200));
    for (let p = 0; p + N <= x.length; p += hop) {
      run(x, p, mag); let max = 0; for (let i = lo; i < hi; i++) if (mag[i] > max) max = mag[i]; if (max < 1) continue;
      for (let i = lo; i < hi; i++) if (mag[i] > max * .06 && mag[i] > mag[i - 1] && mag[i] >= mag[i + 1]) {
        const a = Math.log(mag[i - 1] + 1e-9), b = Math.log(mag[i]), c = Math.log(mag[i + 1] + 1e-9), f = (i + .5 * (a - c) / (a - 2 * b + c || 1)) * sr / N, note = 69 + 12 * Math.log2(f / 440), v = Math.sqrt(mag[i] / max);
        found.push(note, v); cx += v * Math.cos(2 * Math.PI * note); cy += v * Math.sin(2 * Math.PI * note);
      }
    }
    if (found.length < 40) return null;
    const off = Math.atan2(cy, cx) / (2 * Math.PI);   // (not every song is tuned exactly the same)
    for (let i = 0; i < found.length; i += 2) notes[((Math.round(found[i] - off) % 12) + 12) % 12] += found[i + 1];
    const fit = (p, k) => { let a = 0, b = 0, mx = 0, my = 0; for (let i = 0; i < 12; i++) { mx += notes[i] / 12; my += p[i] / 12; } let s = 0; for (let i = 0; i < 12; i++) { const u = notes[(i + k) % 12] - mx, v = p[i] - my; s += u * v; a += u * u; b += v * v; } return s / Math.sqrt(a * b || 1); };
    let best = -2, out = null; for (let k = 0; k < 12; k++) for (const [m, p] of [[0, MAJOR], [12, MINOR]]) { const s = fit(p, k); if (s > best) { best = s; out = k + m; } }
    return best > .45 ? out : null;   // 0 to 11: C, C#, … major; 12 to 23: minor
  }

  // ---------- The shape of a song as bars ----------
  function shape(x, n = 200) {
    const out = new Uint8Array(n), step = x.length / n; let max = 1e-6; const v = new Float32Array(n);
    for (let k = 0; k < n; k++) { let s = 0, c = 0; for (let i = Math.floor(k * step), e = Math.floor((k + 1) * step); i < e; i += 3) { s += x[i] * x[i]; c++; } v[k] = Math.sqrt(s / (c || 1)); if (v[k] > max) max = v[k]; }
    for (let k = 0; k < n; k++) out[k] = Math.round(255 * v[k] / max); return out;
  }
  function bands(x, sr, rate = 100) {   // low, middle and high sounds apart, for the DJ decks
    const step = sr / rate, n = Math.floor(x.length / step), out = new Uint8Array(n * 3), a = 1 - Math.exp(-2 * Math.PI * 170 / sr), b = 1 - Math.exp(-2 * Math.PI * 2600 / sr); let l1 = 0, l2 = 0, m1 = 0, top = [1e-4, 1e-4, 1e-4]; const v = new Float32Array(n * 3);
    for (let k = 0, i = 0; k < n; k++) { let p = 0, q = 0, r = 0; for (const e = Math.floor((k + 1) * step); i < e; i++) { l1 += a * (x[i] - l1); l2 += a * (l1 - l2); m1 += b * (x[i] - m1); const mid = m1 - l1, hi = x[i] - m1; if (l2 > p) p = l2; else if (-l2 > p) p = -l2; if (mid > q) q = mid; else if (-mid > q) q = -mid; if (hi > r) r = hi; else if (-hi > r) r = -hi; }
      v[k * 3] = p; v[k * 3 + 1] = q; v[k * 3 + 2] = r; top = [Math.max(top[0], p), Math.max(top[1], q), Math.max(top[2], r)]; }
    const all = Math.max(...top); for (let i = 0; i < v.length; i++) out[i] = Math.min(255, Math.round(255 * Math.pow(v[i] / Math.max(top[i % 3], all * .25), .8))); return out;
  }

  function song(chs, sr) {
    const x = mix(chs), { lufs, peak } = loudness(chs, sr), on = onsets(x, sr), t = tempo(on), clamp = v => Math.max(0, Math.min(1, v));
    const energy = Math.round(100 * (.38 * clamp(((t.busy || 0) - .6) / 5) + .37 * clamp((lufs + 24) / 15) + .25 * clamp(on.bright * 2.6)));
    return { lufs, peak, ...edges(x, sr), bpm: t.sure > .12 ? t.bpm : null, beat: t.sure > .12 ? Math.round(t.beat * 1000) / 1000 : null, sure: t.sure || 0, key: key(x, sr), energy, shape: shape(x) };
  }
  const A = { song, loudness, edges, onsets, tempo, key, shape, bands, mix, fft };
  if (typeof module !== 'undefined') module.exports = A; else root.Analyse = A;
  if (typeof WorkerGlobalScope !== 'undefined' && root instanceof WorkerGlobalScope) root.onmessage = e => {
    const { id, job, chs, sr } = e.data; let out = null;
    try { if (job === 'song') out = song(chs, sr); else if (job === 'bands') out = { bands: bands(mix(chs), sr) }; else if (job === 'deck') { const x = mix(chs); out = { bands: bands(x, sr), ...song(chs, sr) }; } } catch (err) {}
    root.postMessage({ id, out });
  };
})(typeof self !== 'undefined' ? self : this);
