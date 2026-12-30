'use strict';
// Listens to a song: how fast is it, where are the beats, what happens when. Only numbers in, numbers out: runs in a Worker and in Node.
{
const SF = globalThis.SF = globalThis.SF || {};
const { min, max, abs, round, floor, sqrt, log, exp, sin, cos, PI } = Math;
const pick = (a, q) => { const b = Float32Array.from(a).sort(); return b.length ? b[min(b.length - 1, floor(q * b.length))] : 0; };

/** Many samples, two ears → one ear and about 22,000 samples a second. That's enough to hear beats. */
SF.small = (ch, sr) => { const k = max(1, round(sr / 22050)), n = floor(ch[0].length / k), o = new Float32Array(n), g = 1 / k / ch.length; for (const c of ch) for (let i = 0, j = 0; i < n; i++) { let s = 0; for (let e = j + k; j < e; j++) s += c[j]; o[i] += s * g; } return { x: o, sr: sr / k }; };

const fft = N => {   // splits a bit of sound into its tones
  const bits = Math.log2(N), rev = new Uint16Array(N), C = new Float32Array(N / 2), S = new Float32Array(N / 2);
  for (let i = 0; i < N; i++) { let r = 0; for (let b = 0; b < bits; b++) if (i >> b & 1) r |= 1 << bits - 1 - b; rev[i] = r; } for (let i = 0; i < N / 2; i++) { C[i] = cos(2 * PI * i / N); S[i] = -sin(2 * PI * i / N); }
  return (re, im) => {
    for (let i = 0; i < N; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let h = 1, st = N / 2; h < N; h *= 2, st /= 2) for (let i = 0; i < N; i += 2 * h) for (let j = i, k = 0; j < i + h; j++, k += st) { const a = re[j + h], b = im[j + h], x = a * C[k] - b * S[k], y = a * S[k] + b * C[k]; re[j + h] = re[j] - x; im[j + h] = im[j] - y; re[j] += x; im[j] += y; }
  };
};
const EDGE = [30, 60, 90, 130, 180, 240, 310, 390, 480, 590, 720, 870, 1050, 1270, 1530, 1850, 2230, 2700, 3250, 3900, 4700, 5700, 6900, 8300, 10000], NB = EDGE.length - 1;
const LATE = .0018;   // the loudest change is seen a little after the sound really starts (measured with sounds whose start is known)

/** x: one ear, sr: samples per second, say(0..1): how far. Gives { dur, bpm, steady, sure, beats, meter, down, sub, pos, events, power, view, parts } or { quiet: true } */
SF.listen = (x, sr, say = () => {}) => {
  const dur = x.length / sr, blk = floor(sr * .05), rms = []; for (let i = 0; i + blk <= x.length; i += blk) { let s = 0; for (let j = i; j < i + blk; j++) s += x[j] * x[j]; rms.push(sqrt(s / blk)); }
  const loud = pick(rms, .95); if (!(loud > .0004) || dur < 1.5) return { dur, quiet: true };
  // ---- 1. How strong is every tone, 170 times a second ----
  const N = 1024, hop = round(sr * .0058), F = floor(x.length / hop) + 1, fps = sr / hop, go = fft(N), win = new Float32Array(N), re = new Float32Array(N), im = new Float32Array(N), gain = .12 / loud;
  for (let i = 0; i < N; i++) win[i] = (.5 - .5 * cos(2 * PI * i / N)) * gain * 4 / N;
  const bin = EDGE.map(f => min(N / 2 - 1, max(1, round(f * N / sr)))), Y = new Float32Array(F * NB), tot = new Float32Array(F);
  for (let b = 1; b <= NB; b++) if (bin[b] <= bin[b - 1]) bin[b] = bin[b - 1] + 1;
  for (let f = 0; f < F; f += 2) {   // (two pictures with one calculation)
    const p = f * hop - N / 2, q = p + hop; for (let i = 0; i < N; i++) { const a = p + i, b = q + i; re[i] = a >= 0 && a < x.length ? x[a] * win[i] : 0; im[i] = b >= 0 && b < x.length ? x[b] * win[i] : 0; } go(re, im);
    for (let b = 0; b < NB; b++) { let A = 0, B = 0; for (let k = bin[b]; k < bin[b + 1]; k++) { const m = N - k, r1 = re[k], r2 = re[m], i1 = im[k], i2 = im[m]; A += (r1 + r2) ** 2 + (i1 - i2) ** 2; B += (i1 + i2) ** 2 + (r2 - r1) ** 2; } A = sqrt(A) / 2; B = sqrt(B) / 2; Y[f * NB + b] = log(1 + 160 * A); tot[f] += A; if (f + 1 < F) { Y[(f + 1) * NB + b] = log(1 + 160 * B); tot[f + 1] += B; } }
    if (!(f & 2047)) say(.6 * f / F);
  }
  // ---- 2. Where does something new start? (a tone that's suddenly louder than it and its neighbours were just before) ----
  const lo = new Float32Array(F), mi = new Float32Array(F), hi = new Float32Array(F), all = new Float32Array(F), mu = 3;
  for (let f = mu; f < F; f++) for (let b = 0, i = f * NB, o = (f - mu) * NB; b < NB; b++) { const m = max(Y[o + b], b ? Y[o + b - 1] : 0, b < NB - 1 ? Y[o + b + 1] : 0), d = Y[i + b] - m; if (d > 0) { all[f] += d; if (b < 4) lo[f] += d; else if (b < 17) mi[f] += d; else hi[f] += d; } }
  const peak = pick(all, .985) || 1e-6, env = new Float32Array(F), dec = exp(-1 / fps / 3); let e = 0;
  for (let f = 0; f < F; f++) env[f] = e = max(all[f], e * dec); e = 0; for (let f = F - 1; f >= 0; f--) env[f] = max(env[f], e = max(all[f], e * dec));
  const nov = new Float32Array(F); for (let f = 0; f < F; f++) nov[f] = all[f] / max(env[f] ** .6 * peak ** .4, peak * .12);   // quiet parts count too
  const cum = new Float32Array(F + 1); for (let f = 0; f < F; f++) cum[f + 1] = cum[f] + nov[f]; const mean = (a, b) => { a = max(0, a); b = min(F, b); return (cum[b] - cum[a]) / max(1, b - a); };
  const ons = [], r = round(fps * .03), wide = round(fps * .12);
  for (let f = 1; f < F - 1; f++) {
    const v = nov[f]; if (v < .1 || v < nov[f - 1] || v <= nov[f + 1]) continue; let top = true; for (let g = max(0, f - r); g <= min(F - 1, f + r); g++) if (nov[g] > v) { top = false; break; }
    if (!top || v < mean(f - wide, f + wide) * 1.35 + .05) continue;
    const a = nov[f - 1], c = nov[f + 1], sh = (a - c) / (2 * (a - 2 * v + c) || 1), all3 = lo[f] + mi[f] + hi[f] + 1e-9; ons.push({ t: max(0, (f + sh) / fps - LATE), s: min(1.6, v), f, lo: lo[f] / all3, mi: mi[f] / all3, hi: hi[f] / all3 });
  }
  say(.68);
  if (ons.length < 3) return { dur, quiet: true };
  // ---- 3. How fast? Which distance between two hits comes again and again ----
  const o = new Float32Array(F), half = round(fps * .2); for (let f = 0; f < F; f++) o[f] = max(0, nov[f] - mean(f - half, f + half));
  const maxLag = min(F - 2, ceil(fps * 2.6)), ac = (from, to, L) => { let s = 0; for (let i = from + L; i < to; i++) s += o[i] * o[i - L]; return s / max(1, to - from); };
  function ceil(v) { return Math.ceil(v); }
  const acs = (from, to) => { const A = new Float32Array(maxLag + 2), z = ac(from, to, 0) || 1; for (let L = round(fps * .12); L <= maxLag; L++) A[L] = ac(from, to, L) / z; return A; };
  const at = (A, l) => { const i = floor(l); return i + 1 < A.length ? max(A[i], A[i + 1], A[max(0, i - 1)] * .9) : 0; };
  const PER = []; for (let b = 56; b <= 208; b *= 1.006) PER.push(60 / b);
  const rate = A => PER.map(T => { const L = T * fps; return (at(A, L) + .75 * at(A, 2 * L) + .35 * at(A, 3 * L) + .6 * at(A, 4 * L) + .35 * at(A, L / 2)) * exp(-.5 * (Math.log2(T / .5) / .85) ** 2) + 1e-4; });
  const A = acs(0, F), S = rate(A), tops3 = PER.map((T, i) => [S[i], T, i]).filter(([v, , i]) => v >= (S[i - 1] || 0) && v >= (S[i + 1] || 0)).sort((a, b) => b[0] - a[0]).slice(0, 5); let T = .5;
  const W = ons.map(n => n.s * (.6 + .8 * n.lo + .3 * n.mi)), wave = (fr, h, a = 0, b = ons.length) => { let c = 0, s = 0; for (let i = a; i < b; i++) { const p = 2 * PI * h * fr * ons[i].t; c += W[i] * cos(p); s += W[i] * sin(p); } return [c, s]; }, big = z => sqrt(z[0] ** 2 + z[1] ** 2);
  const fit = fr => big(wave(fr, 1)) + 1.1 * big(wave(fr, 2)) + .7 * big(wave(fr, 4)) + .5 * big(wave(fr, 3)), all1 = W.reduce((a, b) => a + b, 0); let bestF = 2, bestV = 0, top1 = -1;
  for (const [v0, T0] of tops3) {   // the five best guesses, measured exactly over the whole song: which one do the hits really follow?
    const f0 = 1 / T0; let step = min(.004, .25 / dur), F1 = f0, V1 = 0; const tr = fr => { const v = fit(fr); if (v > V1) { V1 = v; F1 = fr; } }; for (let fr = f0 * .965; fr <= f0 * 1.035; fr += step) tr(fr);
    for (let k = 0; k < 5; k++) { step /= 3; const c = F1; for (const m of [-2, -1, 1, 2]) tr(c + m * step); }
    const u = v0 * (.12 + (big(wave(F1, 1)) + big(wave(F1, 2)) + .6 * big(wave(F1, 4))) / all1); if (u > top1) { top1 = u; bestF = F1; bestV = V1; }
  }
  T = 1 / bestF;
  // ---- 4. Is the speed the same all the time? Look at short pieces: do they still sit on the same grid? ----
  const drift = []; for (let a = 0, w0 = 0; w0 < dur; w0 += 5) { while (a < ons.length && ons[a].t < w0) a++; let b = a; while (b < ons.length && ons[b].t < w0 + 10) b++; if (b - a < 5) continue; const z = wave(bestF, 2, a, b), q = wave(bestF, 4, a, b); let sw = 0; for (let i = a; i < b; i++) sw += W[i]; const whole = wave(bestF, 2), d = Math.atan2(z[0] * whole[1] - z[1] * whole[0], z[0] * whole[0] + z[1] * whole[1]) / (4 * PI * bestF); drift.push([abs(d), max(big(z), big(q), big(wave(bestF, 3, a, b)), big(wave(bestF, 1, a, b))) / sw]); }
  const clear = drift.filter(d => d[1] > .25), off = clear.length ? pick(clear.map(d => d[0]), .8) : 1; let beats, steady = clear.length >= drift.length * .75 && off < .033;
  const near = t => { const f = round((t + LATE) * fps); let m = 0; for (let g = max(0, f - 3); g <= min(F - 1, f + 3); g++) m = max(m, o[g] * (.7 + lo[g] / (all[g] + 1e-9))); return m; };
  if (steady) {
    T = 1 / bestF; let bp = 0, bv = -1; for (let p = 0; p < 1; p += 1 / 48) { let c = 0; for (const [i, n] of ons.entries()) { let u = (n.t * bestF - p) % 1; if (u < 0) u += 1; const d = min(u, 1 - u), h = abs(u - .5); c += W[i] * (exp(-((d * T / .022) ** 2)) + .42 * exp(-((h * T / .022) ** 2))); } if (c > bv) { bv = c; bp = p; } }
    let c = 0, w = 0; for (const [i, n] of ons.entries()) { let u = (n.t * bestF - bp) % 1; if (u < 0) u += 1; if (u > .5) u--; if (abs(u) * T < .035) { c += u * W[i]; w += W[i]; } } bp += w ? c / w : 0;
    beats = []; for (let t = (bp - floor(bp)) * T - T; t < dur + T; t += T) if (t > -.04) beats.push(max(0, t));
  } else {   // the speed changes: follow it piece by piece, then walk from beat to beat on the strongest path
    const seg = 8 * fps, hopS = fps, paths = []; let cost = null; const G = []; for (let c = 0; c < F; c += hopS) { const a = round(max(0, min(c - seg / 2, F - seg))), R = rate(acs(a, round(min(F, a + seg)))), m = max(...R); G.push(R.map(v => v / m)); }
    for (const g of G) { const n = new Float32Array(PER.length), from = new Int16Array(PER.length); for (let i = 0; i < PER.length; i++) { let b = -1e9, k = i; if (cost) for (let j = max(0, i - 14); j < min(PER.length, i + 15); j++) { const v = cost[j] - .02 * abs(i - j); if (v > b) { b = v; k = j; } } else b = 0; n[i] = b + g[i]; from[i] = k; } cost = n; paths.push(from); }
    let i = cost.indexOf(max(...cost)); const per = []; for (let k = paths.length - 1; k >= 0; k--) { per[k] = PER[i]; i = paths[k][i]; }
    const C = new Float32Array(F), back = new Int32Array(F).fill(-1); for (let f = 0; f < F; f++) { const P = per[min(per.length - 1, floor(f / hopS))] * fps; let b = 0, k = -1; for (let l = round(P * .72); l <= P * 1.38; l++) { const g = f - l; if (g < 0) break; const v = C[g] - 1.6 * (6 * log(l / P)) ** 2 * .6; if (v > b) { b = v; k = g; } } C[f] = b + o[f] * (.7 + lo[f] / (all[f] + 1e-9)); back[f] = k; }
    let f = F - 1, m = -1; for (let g = max(0, F - round(fps * 1.5)); g < F; g++) if (C[g] > m) { m = C[g]; f = g; } beats = []; while (f >= 0) { beats.unshift(f / fps - LATE); f = back[f]; }
    for (let k = 0; k < beats.length; k++) { let bestO = null; for (const n of ons) { if (n.t > beats[k] + .035) break; if (n.t > beats[k] - .035 && (!bestO || n.s > bestO.s)) bestO = n; } if (bestO) beats[k] = bestO.t; }
    beats = beats.map((b, k) => k && k < beats.length - 1 ? b * .5 + (beats[k - 1] + beats[k + 1]) * .25 : b);
    const d0 = beats.length > 1 ? beats[1] - beats[0] : .5, d1 = beats.length > 1 ? beats[beats.length - 1] - beats[beats.length - 2] : .5; while (beats[0] > d0 * .9) beats.unshift(beats[0] - d0); while (beats[beats.length - 1] < dur) beats.push(beats[beats.length - 1] + d1); if (beats[0] < -.04) beats.shift();
    T = pick(beats.slice(1).map((b, k) => b - beats[k]), .5);
  }
  // the beat is where the kicks and snares are, not in the middle between them
  const avg = [lo, mi, hi].map(a => { let s = 0; for (const v of a) s += v; return s / F + 1e-9; }), hitAt = t => { const f = round((t + LATE) * fps); let v = 0; [lo, mi, hi].forEach((a, k) => { let m = 0; for (let g = max(0, f - 3); g <= min(F - 1, f + 3); g++) m = max(m, a[g]); v += sqrt(m / avg[k]) * [1, .55, .35][k]; }); return v; };
  const sumAt = B => { let s = 0; for (const t of B) s += hitAt(t); return s / max(1, B.length); }, mids = beats.slice(1).map((b, i) => (b + beats[i]) / 2); if (SF.debug) console.log('on/off', (sumAt(beats) / sumAt(mids)).toFixed(3)); if (sumAt(mids) > sumAt(beats)) beats = mids;
  if (T > 60 / 76) { const b = []; beats.forEach((t, i) => { b.push(t); if (i + 1 < beats.length) b.push((t + beats[i + 1]) / 2); }); beats = b; T /= 2; } else if (T < 60 / 190) { const ev = beats.filter((t, i) => !(i & 1)), od = beats.filter((t, i) => i & 1); beats = sumAt(ev) >= sumAt(od) ? ev : od; T *= 2; }
  say(.8);
  // ---- 5. Bars: where is the one? In 4 or in 3? ----
  const Bn = beats.length, fr = t => min(F - 1, max(0, round((t + LATE) * fps))), spec = [], low = []; for (let i = 0; i < Bn; i++) { const a = fr(beats[i]), b = i + 1 < Bn ? fr(beats[i + 1]) : F, v = new Float32Array(NB); for (let f = a; f < b; f++) for (let k = 0; k < NB; k++) v[k] += Y[f * NB + k]; for (let k = 0; k < NB; k++) v[k] /= max(1, b - a); spec.push(v); let m = 0; for (let g = max(0, a - 4); g <= min(F - 1, a + 4); g++) m = max(m, lo[g]); low.push(m); }
  const far = (a, b) => { let s = 0; for (let k = 0; k < NB; k++) s += abs(a[k] - b[k]); return s; }, nrm = a => { const m = a.reduce((x, y) => x + y, 0) / a.length, s = sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length) || 1; return a.map(v => (v - m) / s); };
  const Q = 4096, go4 = fft(Q), tones = beats.map((t, i) => { const R = new Float32Array(Q), I = new Float32Array(Q), v = new Float32Array(12), p = round((t + .05) * sr); for (let j = 0; j < Q; j++) R[j] = (x[p + j] || 0) * (.5 - .5 * cos(2 * PI * j / Q)); go4(R, I); for (let k = round(80 * Q / sr); k < 1400 * Q / sr; k++) v[((round(12 * Math.log2(k * sr / Q / 440)) % 12) + 12) % 12] += (R[k] ** 2 + I[k] ** 2) ** .25; let s = 0; for (const q of v) s += q * q; s = sqrt(s) || 1; return v.map(q => q / s); });
  const chg = tones.map((v, i) => { if (!i) return 0; let s = 0; for (let k = 0; k < 12; k++) s += abs(v[k] - tones[i - 1][k]); return s; }), snare = beats.map(t => { const f = fr(t); let m = 0; for (let g = max(0, f - 4); g <= min(F - 1, f + 4); g++) m = max(m, mi[g] + hi[g]); return m; });   // (a new chord mostly starts with a new bar, the snare never does)
  const zl = nrm(low), zc = nrm(chg), zs = nrm(snare), feel = zl.map((v, i) => .7 * v + 1.4 * zc[i] - .25 * zs[i]); let meter = 4, down = 0, bm = -9;
  for (const m of [4, 3]) for (let p = 0; p < m; p++) { let s = 0, n = 0; for (let i = p; i < Bn; i += m) { s += feel[i]; n++; } let same = 0, c = 0; for (let i = m; i < Bn; i++) { same += feel[i] * feel[i - m]; c++; } const v = s / max(1, n) + .35 * same / max(1, c) - (m === 3 ? .22 : 0); if (v > bm) { bm = v; meter = m; down = p; } }
  // ---- 6. How is a beat divided? In 4 or in 3, and with how much swing: learned from where the hits really are ----
  const inBeat = n => { let a = 0, b = Bn - 1; while (a < b) { const m = a + b + 1 >> 1; if (beats[m] <= n.t + .001) a = m; else b = m - 1; } const len = (beats[a + 1] || beats[a] + T) - beats[a]; return [a, (n.t - beats[a]) / len]; }, U = ons.map(inBeat);
  const learn = k => { const pos = [0]; let miss = 0, w = 0; for (let j = 1; j < k; j++) { const c = []; ons.forEach((n, i) => { const d = U[i][1] - j / k; if (d > -.45 / k && d < .45 / k) c.push([U[i][1], n.s]); }); c.sort((a, b) => a[0] - b[0]); let s = c.reduce((a, b) => a + b[1], 0) / 2, p = j / k; if (c.length >= 4) for (const q of c) { s -= q[1]; if (s <= 0) { p = q[0]; break; } } pos.push(p * .85 + j / k * .15); } ons.forEach((n, i) => { const u = U[i][1]; let d = min(u, 1 - u); for (const p of pos) d = min(d, abs(u - p)); miss += n.s * min(.1, d); w += n.s; }); return { pos, miss: miss / w }; };
  const q4 = learn(4), q3 = learn(3), zone = (a, b) => ons.reduce((s, n, i) => s + (U[i][1] > a && U[i][1] < b ? n.s : 0), 0), three = zone(.29, .38) + zone(.615, .72) > 1.6 * (zone(.42, .58) + zone(.2, .285) + zone(.725, .8)), sub = three ? 3 : 4, pos = three ? q3.pos : q4.pos;
  // ---- 7. How loud is it where, and which tone starts with every hit ----
  const pw = []; for (let i = 0; i < Bn; i++) { const a = fr(beats[i]), b = i + 1 < Bn ? fr(beats[i + 1]) : F; let s = 0; for (let f = a; f < b; f++) s += tot[f]; pw.push(log(1 + 25 * s / max(1, b - a))); }
  const p0 = pick(pw, .06), p1 = pick(pw, .92), flat = (p1 - p0) / (p1 || 1) < .12, power = pw.map((v, i) => { const s = (pw[max(0, i - 1)] + 2 * v + pw[min(Bn - 1, i + 1)]) / 4; return pw[i] < p1 * .1 ? 0 : flat ? .7 : max(.05, min(1, (s - p0) / (p1 - p0 || 1))); });
  const M = 2048, go2 = fft(M), spect = c => { const R = new Float32Array(M), I = new Float32Array(M), p = round(c * sr); for (let i = 0; i < M; i++) { const a = p + i; R[i] = a >= 0 && a < x.length ? x[a] * (.5 - .5 * cos(2 * PI * i / M)) : 0; } go2(R, I); return [R, I]; };
  const b0 = round(170 * M / sr), b1 = round(3000 * M / sr);
  ons.forEach((n, i) => {
    if (!(i & 63)) say(.8 + .2 * i / ons.length); const [a, b] = spect(n.t + .004), [c, d] = spect(n.t - M / sr - .002); let m = 0, k = b0; for (let j = b0; j < b1; j++) { const v = max(0, sqrt(a[j] ** 2 + b[j] ** 2) - sqrt(c[j] ** 2 + d[j] ** 2)) / sqrt(j); if (v > m) { m = v; k = j; } } n.p = round(120 * Math.log2(k * sr / M / 440) + 690) / 10;
    let q = 0; for (let g = 1; g < NB; g++) if (EDGE[g] <= k * sr / M) q = g; const s = (f, g) => f < F ? Y[f * NB + g] : 0, st = max(s(n.f + 8, q), s(n.f + 5, q)); let f = n.f + 8; while (f < F && s(f, q) > st * .72 && f - n.f < fps * 6) f++; n.d = n.mi + n.hi * .3 > .4 && st > 1 ? round((f - n.f) / fps * 100) / 100 : 0;
    n.beat = U[i][0]; n.u = U[i][1];
  });
  // ---- 8. For the eyes: 8 bars of loudness, 20 times a second; and where a new part starts ----
  const V = floor(dur * 20) + 1, view = new Uint8Array(V * 8), tops = new Float32Array(8).fill(.01); for (let k = 0; k < 2; k++) for (let v = 0; v < V; v++) { const f = min(F - 1, round(v / 20 * fps)); for (let b = 0; b < 8; b++) { const y = (Y[f * NB + b * 3] + Y[f * NB + b * 3 + 1] + Y[f * NB + b * 3 + 2]) / 3; if (!k) tops[b] = max(tops[b], y); else view[v * 8 + b] = 255 * (y / tops[b]) ** 1.6; } }
  const bars = []; for (let i = down; i + meter <= Bn; i += meter) { const v = new Float32Array(NB); for (let j = 0; j < meter; j++) for (let k = 0; k < NB; k++) v[k] += spec[i + j][k] / meter; bars.push(v); }
  const newness = bars.map((v, i) => { if (i < 3 || i > bars.length - 3) return 0; const a = new Float32Array(NB), b = new Float32Array(NB); let na = 0, nb = 0; for (let j = max(0, i - 4); j < i; j++, na++) for (let k = 0; k < NB; k++) a[k] += bars[j][k]; for (let j = i; j < min(bars.length, i + 4); j++, nb++) for (let k = 0; k < NB; k++) b[k] += bars[j][k]; for (let k = 0; k < NB; k++) { a[k] /= na; b[k] /= nb; } return far(a, b) * (i % 4 ? .8 : 1); });
  const parts = [0], cand = newness.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]), got = []; for (const [v, i] of cand) { if (got.length >= min(9, bars.length / 6) || v <= 0) break; if (got.every(g => abs(g - i) >= 4)) got.push(i); } got.sort((a, b) => a - b).forEach(i => parts.push(beats[down + i * meter])); say(1);
  const sure = steady ? min(1, bestV / (W.reduce((a, b) => a + b, 0) * 1.6)) : .5;
  return { dur, bpm: 60 / T, steady, sure, beats: beats.map(t => round(t * 1e4) / 1e4), meter, down, sub, pos, events: ons.map(({ f, ...n }) => n), power, view, parts, loud };
};
}
if (typeof module !== 'undefined') module.exports = globalThis.SF;
