'use strict';
// Every sound, made out of numbers: no files. Each one is calculated once into a short piece of audio and then played as often as you like,
// so even a slow phone keeps up. No page in here, so the tests can measure all sounds in Node.
{
const BB = globalThis.BB = globalThis.BB || {};
const SR = BB.SR = 44100, TAU = Math.PI * 2, { sin, exp, tanh, min, max, floor, abs, PI } = Math;
BB.rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

// ---- Tools ----
const gen = (sec, fn) => { const o = new Float32Array(floor(sec * SR)); for (let i = 0; i < o.length; i++) o[i] = fn(i / SR, i); return o; };
const blep = (p, d) => p < d ? (p /= d, p + p - p * p - 1) : p > 1 - d ? (p = (p - 1) / d, p * p + p + p + 1) : 0;   // rounds the corners of a wave, or high notes would sound like broken glass
const saw = (p = 0) => f => { const d = f / SR; p += d; if (p >= 1) p -= 1; return 2 * p - 1 - blep(p, d); };
const pulse = (w = .5, p = 0) => (f, ww = w) => { const d = f / SR; p += d; if (p >= 1) p -= 1; let q = p + 1 - ww; if (q >= 1) q -= 1; return (p < ww ? 1 : -1) + blep(p, d) - blep(q, d) + 1 - 2 * ww; };
const sine = (p = 0) => f => { p += f / SR; if (p >= 1) p -= 1; return sin(TAU * p); };
/** A sine that never changes its pitch: much quicker to calculate. */
const still = (f, p) => { const w = TAU * f / SR, c = 2 * Math.cos(w); let a = sin(TAU * p), b = sin(TAU * p - w); return () => { const y = c * a - b; b = a; a = y; return y; }; };
const tri = (p = 0) => f => { p += f / SR; if (p >= 1) p -= 1; return 1 - 4 * abs(p - .5); };
/** A filter that may move: type 'l' lets the low part through, 'h' the high part, 'b' the middle. */
const filt = (type, q = .7) => { let a = 0, b = 0, last = -1, a1 = 0, a2 = 0, a3 = 0; const k = 1 / q; return (x, f) => {
  if (abs(f - last) > last * .004) { last = f; const g = Math.tan(PI * min(f, SR * .45) / SR); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; }
  const v3 = x - b, v1 = a1 * a + a2 * v3, v2 = b + a2 * a + a3 * v3; a = 2 * v1 - a; b = 2 * v2 - b; return type === 'l' ? v2 : type === 'b' ? v1 * k : x - k * v1 - v2; }; };
const ad = (t, a, d) => t < a ? t / a : exp(-(t - a) / d);                        // up fast, down slowly
const sus = (t, a, d, s) => t < a ? t / a : s + (1 - s) * exp(-(t - a) / d);       // up, down to a level that stays
const metal = (R, f) => { const o = [2, 3.07, 4.16, 5.43, 6.79, 8.21].map(m => [pulse(.5, R()), m * f]); return () => { let x = 0; for (const [w, g] of o) x += w(g); return x / 6; }; };
/** A plucked string: a bit of noise runs round and round in a loop and gets softer. */
const string = (f, R, sec, { ring = 2, soft = .3, pick = .15, dull = .4 }) => {
  const total = SR / f - soft, n = floor(total), fr = total - n, line = new Float32Array(n + 3), L = line.length, damp = Math.pow(10, -3 / (f * ring)); let z = 0;
  for (let i = 0; i < n; i++) { z += (R() * 2 - 1 - z) * (1 - dull); line[i] = z; } const pp = max(1, floor(n * pick)), c = line.slice(); for (let i = 0; i < n; i++) line[i] = c[i] - c[(i + pp) % n]; let mean = 0; for (let i = 0; i < n; i++) mean += line[i] / n; for (let i = 0; i < n; i++) line[i] -= mean;
  let w = n, prev = 0; return gen(sec, () => { const x = line[(w - n + L) % L] * (1 - fr) + line[(w - n - 1 + L + L) % L] * fr, y = ((1 - soft) * x + soft * prev) * damp; prev = x; line[w % L] = y; w = (w + 1) % L + L; w = w >= 2 * L ? L : w; return y; });
};
const VOW = { ah: [800, 1180, 2900], oo: [340, 700, 2500], ee: [300, 2100, 3000], eh: [540, 1800, 2500], oh: [480, 860, 2550] };
const mouth = (q = 9) => { const F = [filt('b', q), filt('b', q * 1.2), filt('b', q * 1.3)]; return (x, v) => F[0](x, v[0]) + .55 * F[1](x, v[1]) + .3 * F[2](x, v[2]); };
const mix3 = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
const fall = (sec, f1, f0, tau, dec, more = {}) => R => { let p = 0; const h = filt('h'), { click = .3, dirt = 1, hold = 0, noise = 0 } = more; return gen(sec, t => { p += (f0 + (f1 - f0) * exp(-t / tau)) / SR; const n = R() * 2 - 1; return tanh(sin(TAU * p) * (t < hold ? 1 : exp(-(t - hold) / dec)) * dirt) + h(n, 1800) * (click * exp(-t / .0025) + noise * exp(-t / .03)); }); };

// ---- The sounds ---- (only add at the end of the list: saved songs keep a sound's number)
const INST = BB.INST = [], add = (group, id, name, o, make) => INST.push({ group, id, name, lv: 0, ...o, make });
const D = { drum: 1 };
add('Kick', 'kick', 'Round kick', D, (f, R) => fall(.5, 190, 48, .028, .15, { hold: .03, dirt: 1.4 })(R));
add('Kick', 'thump', 'House kick', D, (f, R) => fall(.42, 330, 51, .02, .12, { hold: .05, dirt: 2, click: .5 })(R));
add('Kick', 'boom', 'Boom kick', { drum: 1, lv: 1 }, (f, R) => fall(1.1, 150, 41, .04, .34, { hold: .05, dirt: 1.7 })(R));
add('Kick', 'dusty', 'Dusty kick', D, (f, R) => { const l = filt('l', .9), x = fall(.35, 160, 58, .03, .09, { hold: .02, dirt: 1.6, noise: .25 })(R); return x.map(v => Math.round(l(v, 2400) * 24) / 24); });
add('Kick', 'hard', 'Hard kick', D, (f, R) => fall(.5, 420, 50, .03, .16, { hold: .06, dirt: 7, click: .4 })(R));
add('Kick', 'gamekick', 'Game kick', D, () => { const o = tri(); return gen(.22, t => Math.round(o(60 + 420 * exp(-t / .03)) * exp(-t / .08) * 8) / 8); });
const snare = (sec, tone, tDec, nDec, hp, k) => (f, R) => { const a = sine(), b = sine(.1), h = filt('h', .8), l = filt('l', .7); return gen(sec, t => { const s = a(tone * (1 + .5 * exp(-t / .012))) + .6 * b(tone * 1.72); return tanh(1.4 * (k * s * exp(-t / tDec) + (1 - k) * 1.5 * l(h(R() * 2 - 1, hp), 11000) * (exp(-t / nDec) + .5 * exp(-t / .012)))); }); };
add('Snare', 'snare', 'Snare', D, snare(.4, 185, .07, .1, 1500, .42));
add('Snare', 'fat', 'Fat snare', D, snare(.5, 150, .11, .15, 900, .5));
add('Snare', 'tight', 'Tight snare', D, snare(.22, 230, .04, .05, 2500, .34));
add('Snare', 'dustysnare', 'Dusty snare', D, (f, R) => { const x = snare(.3, 200, .06, .08, 1000, .45)(f, R), l = filt('l'); return x.map(v => Math.round(l(v, 5200) * 20) / 20); });
add('Snare', 'rim', 'Rim click', { drum: 1, lv: -1 }, (f, R) => { const a = sine(), b = sine(.2); return gen(.12, t => (a(1720) * .7 + b(830)) * exp(-t / .011) + (R() - .5) * exp(-t / .002)); });
add('Snare', 'brush', 'Brush', { drum: 1, lv: -2 }, (f, R) => { const b = filt('b', .7); return gen(.35, t => b(R() * 2 - 1, 2600) * (ad(t, .03, .07) + .4 * ad(max(0, t - .05), .02, .05))); });
const clap = (gaps, tail, fc, q) => (f, R) => { const b = filt('b', q), h = filt('h'); return gen(.42, t => { let e = 0; for (const g of gaps) if (t >= g) e = max(e, exp(-(t - g) / .0055)); const z = gaps[gaps.length - 1]; if (t >= z) e = max(e, .75 * exp(-(t - z) / tail)); return h(b(R() * 2 - 1, fc), 500) * e; }); };
add('Snare', 'clap', 'Clap', D, clap([0, .011, .022, .034], .085, 1300, 1.1));
add('Snare', 'bigclap', 'Many hands', { drum: 1, lv: -1 }, clap([0, .008, .015, .027, .037, .05], .14, 1050, .8));
add('Snare', 'snap', 'Finger snap', { drum: 1, lv: -2 }, clap([0, .014], .028, 2300, 3));
add('Snare', 'gamesnare', 'Game snare', D, (f, R) => { let v = 0; return gen(.2, (t, i) => { if (i % 4 === 0) v = R() > .5 ? 1 : -1; return v * Math.round(exp(-t / .06) * 8) / 8; }); });
const hat = (dec, sec, hp = 7000, k = .5, a = .0006) => (f, R) => { const m = metal(R, 1100), h = filt('h', .9), h2 = filt('h'); return gen(sec, t => h2(h(m() * k * 1.6 + (R() * 2 - 1) * (1 - k), hp), hp * .8) * ad(t, a, dec)); };
add('Hat', 'hat', 'Closed hat', { drum: 1, shut: 1 }, hat(.026, .12));
add('Hat', 'tick', 'Tiny hat', { drum: 1, shut: 1, lv: -1 }, hat(.012, .06, 8500, .35));
add('Hat', 'openhat', 'Open hat', { drum: 1, open: 1 }, hat(.16, .55, 6500, .55));
add('Hat', 'shaker', 'Shaker', D, (f, R) => { const b = filt('b', 1.2); return gen(.16, t => b(R() * 2 - 1, 6800) * ad(t, .022, .03)); });
add('Hat', 'tamb', 'Tambourine', D, (f, R) => { const m = metal(R, 1650), h = filt('h', 1.2); return gen(.3, t => h(m() + (R() - .5) * .8, 6000) * (exp(-t / .02) + .5 * ad(max(0, t - .02), .01, .07))); });
add('Hat', 'ride', 'Ride', { drum: 1, lv: -1 }, (f, R) => { const m = metal(R, 710), b = filt('b', .8), h = filt('h'), p = sine(); return gen(1.3, t => (h(m(), 5200) * .8 + b(m(), 3300) * .35) * exp(-t / .38) + p(3140) * .12 * exp(-t / .2) + (R() - .5) * .5 * exp(-t / .003)); });
add('Hat', 'crash', 'Crash', { drum: 1, lv: 3 }, (f, R) => { const m = metal(R, 840), h = filt('h', .6); return gen(2.2, t => h(m() * .9 + (R() * 2 - 1) * .8, 3600 + 1800 * exp(-t / .3)) * ad(t, .002, .5)); });
const skin = (f0, dec, slap, up = .5) => (f, R) => { const a = sine(), b = sine(.2), n = filt('b', 1.5); return gen(dec * 5, t => (a(f0 * (1 + up * exp(-t / .02))) + .25 * b(f0 * 1.59) * exp(-t / (dec * .4))) * ad(t, .0008, dec) + n(R() * 2 - 1, f0 * 6) * slap * exp(-t / .008)); };
add('Drums', 'tomhi', 'High tom', D, skin(190, .13, .5)); add('Drums', 'tomlo', 'Low tom', D, skin(95, .2, .5));
add('Drums', 'conga', 'Conga', D, skin(210, .11, .9, .12)); add('Drums', 'bongo', 'Bongo', D, skin(390, .06, 1, .15));
add('Drums', 'cowbell', 'Cowbell', { drum: 1, lv: -2 }, () => { const a = pulse(), b = pulse(.5, .3), f = filt('b', 1.6); return gen(.35, t => f(a(562) + b(845), 1100) * (exp(-t / .06) * .8 + .3 * exp(-t / .015))); });
add('Drums', 'wood', 'Wood block', { drum: 1, lv: -2 }, (f, R) => { const a = sine(), b = sine(); return gen(.14, t => (a(930) + .6 * b(1480)) * exp(-t / .02) + (R() - .5) * .4 * exp(-t / .003)); });
add('Drums', 'clave', 'Clave', { drum: 1, lv: -3 }, () => { const a = sine(); return gen(.14, t => a(2460) * exp(-t / .022)); });
add('Drums', 'triangle', 'Triangle', { drum: 1, lv: -4 }, () => { const o = [2890, 5230, 8010, 9820].map((f, i) => [sine(i * .2), f, .5 - i * .1]); return gen(1.6, t => o.reduce((x, [w, f, a]) => x + w(f) * a, 0) * exp(-t / .35)); });
add('Drums', 'agogo', 'Metal bell', { drum: 1, lv: -3 }, () => { const a = sine(), b = sine(), c = sine(); return gen(.5, t => (a(905) + .5 * b(2170) * exp(-t / .06) + .3 * c(3440) * exp(-t / .03)) * exp(-t / .11)); });
// ✏️ EDIT: the funny ones
add('Funny', 'boing', 'Boing', D, () => { const a = tri(), l = filt('l'); return gen(.75, t => l(a(150 + 260 * t + (70 + 90 * exp(-t / .3)) * sin(TAU * 17 * t * (1 + t))), 2600) * ad(t, .002, .22)); });
add('Funny', 'bubble', 'Bubble', D, () => { const a = sine(); return gen(.13, t => a(380 * exp(t * 11)) * min(1, t / .004) * exp(-t / .05)); });
add('Funny', 'laser', 'Laser', { drum: 1, lv: -2 }, () => { const a = pulse(.3), l = filt('l', 2); return gen(.35, t => l(a(130 + 2900 * exp(-t / .055)), 5200) * exp(-t / .12)); });
add('Funny', 'frog', 'Frog', D, () => { const a = saw(), m = mouth(6); return gen(.4, t => m(a(92 + 30 * t), mix3(VOW.oh, VOW.eh, min(1, t * 4))) * (.5 + .5 * sin(TAU * 31 * t)) * ad(t, .03, .16)); });
add('Funny', 'duck', 'Quack', D, () => { const a = pulse(.22), m = mouth(7); return gen(.26, t => tanh(3 * m(a(255 - 220 * t + 30 * sin(TAU * 38 * t)), mix3([980, 1900, 2900], [620, 1500, 2700], min(1, t * 6)))) * ad(t, .012, .09)); });
add('Funny', 'cat', 'Meow', D, () => { const a = saw(), m = mouth(6); return gen(.65, t => m(a(430 + 260 * sin(PI * min(1, t / .5)) + 9 * sin(TAU * 7 * t)), t < .16 ? mix3(VOW.ee, VOW.ah, t / .16) : mix3(VOW.ah, VOW.oo, min(1, (t - .16) / .36))) * min(1, t / .05) * min(1, max(0, (.6 - t) / .25))); });
add('Funny', 'woof', 'Woof', D, (f, R) => { const a = saw(), m = mouth(4), n = filt('b', 1); return gen(.28, t => tanh(3 * (m(a(105 + 170 * sin(PI * min(1, t / .14))), mix3(VOW.oh, VOW.ah, min(1, t * 9))) + .3 * n(R() - .5, 900))) * ad(t, .012, .055)); });
add('Funny', 'knock', 'Knock knock', D, (f, R) => { const a = sine(), b = sine(); return gen(.42, t => { const u = t > .17 ? t - .17 : t; return (a(172) + .5 * b(415)) * exp(-u / .03) + (R() - .5) * .7 * exp(-u / .005); }); });
add('Funny', 'glass', 'Glass', { drum: 1, lv: -3 }, (f, R) => { const o = Array.from({ length: 14 }, () => [sine(R()), 1900 + R() * 6800, R() * .11, .03 + R() * .16]), h = filt('h'); return gen(.8, t => { let x = h(R() - .5, 4500) * exp(-t / .02) * 1.4; for (const [w, f, at, d] of o) { const y = w(f); if (t > at) x += y * .35 * exp(-(t - at) / d); } return x; }); });
add('Funny', 'horn', 'Party horn', { drum: 1, lv: 1 }, () => { const o = [1, 1.01, 1.262, 1.5, .5].map((m, i) => [saw(i * .17), m]), b = filt('b', 1.1); return gen(.9, t => tanh(2.6 * b(o.reduce((x, [w, m]) => x + w(466 * m * (t < .03 ? .86 + t * 4.6 : 1)), 0) / 2, 1500)) * min(1, t / .012) * min(1, max(0, (.85 - t) / .2))); });
add('Funny', 'hey', 'Hey!', { drum: 1, lv: 1 }, (f, R) => { const o = Array.from({ length: 7 }, () => [saw(R()), 140 + R() * 190, R() * .025]), m = mouth(5); return gen(.42, t => m(o.reduce((x, [w, f, d]) => x + (t > d ? w(f * (1.12 - .35 * t)) : 0), 0) / 4 + (R() - .5) * .5, mix3(VOW.eh, VOW.ee, min(1, t * 3.4))) * ad(t, .02, .13)); });
add('Funny', 'scratch', 'Scratch', D, (f, R) => { const b = filt('b', 1.6), a = saw(); return gen(.3, t => { const v = abs(sin(PI * t / .15)) * (t < .15 ? 1 : .75); return b((R() * 2 - 1) * .8 + a(90 + 500 * v) * .7, 500 + 2700 * v) * v * min(1, (.3 - t) / .03); }); });
add('Funny', 'robot', 'Beep boop', { drum: 1, lv: -2 }, () => { const a = pulse(.5), l = filt('l'); return gen(.24, t => l(a([880, 1320, 660, 990][min(3, floor(t / .055))]), 6000) * (t < .22 ? 1 : (.24 - t) / .02) * (.75 + .25 * exp(-(t % .055) / .02))); });
add('Funny', 'rise', 'Whoosh up', { drum: 1, lv: 1 }, (f, R) => { const b = filt('b', 1.8), a = saw(); return gen(1.9, t => (b(R() * 2 - 1, 300 * exp(t * 1.75)) + .12 * a(110 * exp(t * 1.1))) * Math.pow(t / 1.85, 1.6) * min(1, max(0, (1.88 - t) / .03))); });
add('Funny', 'impact', 'Big hit', { drum: 1, lv: 2 }, (f, R) => { const k = fall(2.4, 130, 34, .09, .55, { dirt: 2, click: .5 })(R), l = filt('l'); return k.map((x, i) => x * .8 + l(R() * 2 - 1, 250 + 6000 * exp(-i / SR / .12)) * .7 * exp(-i / SR / .35)); });

// Bass
const L = { loop: 1 }, S = { loop: 1, st: 1 }, bass = { base: 36, mono: 1 };
add('Bass', 'b808', 'Deep 808', { ...bass, lv: 1 }, (f, R) => { let p = 0; return gen(2.6, t => { p += f * (1 + 1.6 * exp(-t / .016)) / SR; return tanh(1.9 * sin(TAU * p) * (t < .08 ? 1 : exp(-(t - .08) / .75))) + (R() - .5) * .25 * exp(-t / .002); }); });
add('Bass', 'sub', 'Sub bass', { ...bass, ...L }, f => { const a = sine(), b = sine(), c = sine(); return gen(3.2, t => (a(f) + .3 * b(2 * f) + .12 * c(3 * f)) * sus(t, .006, .2, .8)); });
add('Bass', 'round', 'Round bass', { ...bass, ...L }, f => { const a = saw(), b = tri(), l = filt('l', 1); return gen(3.2, t => l(a(f) * .6 + b(f), f * (2.2 + 6 * exp(-t / .09))) * sus(t, .004, .35, .55)); });
add('Bass', 'pluckb', 'Pluck bass', bass, f => { const a = saw(), b = pulse(.5), l = filt('l', 1.6); return gen(1.2, t => l(a(f) + .7 * b(f * .998), f * (1.6 + 16 * exp(-t / .07))) * ad(t, .003, .28)); });
add('Bass', 'acid', 'Acid bass', { ...bass, ...L }, f => { const a = saw(), l = filt('l', 7), k = filt('l', 1); return gen(3.2, t => { const c = f * (2.5 + 22 * exp(-t / .11)); return tanh(1.5 * k(l(a(f), c), c * 2)) * sus(t, .003, .3, .5); }); });
add('Bass', 'growl', 'Growl bass', { ...bass, ...S }, (f, R) => { const o = [.993, 1, 1.0075, .5].map(m => [saw(R()), m]), l = filt('l', 1.3); return gen(3.4, t => tanh(1.6 * l(o.reduce((x, [w, m]) => x + w(f * m), 0) / 2.4, 260 + f * 7)) * sus(t, .008, .3, .85)); });
add('Bass', 'finger', 'Finger bass', bass, (f, R) => { const x = string(f, R, 2, { ring: 2.6, soft: .5, pick: .22, dull: .86 }), l = filt('l', .8), a = sine(); return x.map((v, i) => l(v * 3, 1500) + a(f) * .35 * ad(i / SR, .006, .5)); });
add('Bass', 'funkb', 'Funk bass', bass, (f, R) => { const x = string(f, R, 1.4, { ring: 1.8, soft: .22, pick: .09, dull: .45 }), l = filt('l', .9); return x.map((v, i) => tanh(2.4 * l(v, 5200) + (R() - .5) * .8 * exp(-i / SR / .003))); });
add('Bass', 'rubber', 'Rubber bass', bass, f => { let p = 0; return gen(1.3, t => { p += f / SR; return sin(TAU * p + (.4 + 3.2 * exp(-t / .06)) * sin(TAU * p * 2) + .5 * sin(TAU * p)) * ad(t, .003, .3); }); });
add('Bass', 'wobb', 'Robot bass', { ...bass, ...S }, (f, R) => { let p = R(); const a = pulse(.35, R()), b = saw(R()); return gen(3.4, t => { p += f / SR; return tanh(1.8 * (.5 * a(f * 1.004) + .5 * b(f * .997) + .7 * sin(TAU * p + 1.6 * sin(TAU * p * 3)))) * sus(t, .004, .3, .9); }); });

// Keys
add('Keys', 'epiano', 'Soft e-piano', {}, f => { let p = 0; return gen(3.2, t => { p += f / SR; const q = TAU * p; return (sin(q + 1.15 * exp(-t / .55) * sin(q)) + .16 * exp(-t / .07) * sin(q * 13.98)) * ad(t, .002, 1.05) * (1 + .12 * sin(TAU * 4.6 * t)); }); });
add('Keys', 'piano', 'Piano', {}, (f, R) => { const n = min(12, floor(9000 / f)), P = []; for (let k = 1; k <= n; k++) { const fk = f * k * Math.sqrt(1 + .00035 * k * k), a = abs(sin(PI * k * .13)) * 2.2 / Math.pow(k, 1.15) * exp(-k * f / 5200), d = 1.9 / (1 + .32 * k) * Math.pow(262 / f, .35); P.push([still(fk, R()), a * .6, exp(-1 / (d * SR))], [still(fk * 1.0009, R()), a * .4, exp(-1 / (d * 1.7 * SR))]); } const l = filt('l'); return gen(2.6, t => { let x = l(R() - .5, 1300) * .8 * exp(-t / .012); for (const q of P) { x += q[0]() * q[1]; q[1] *= q[2]; } return x * min(1, t / .0015); }); });
add('Keys', 'organ', 'Organ', L, f => { const o = [[.5, .6], [1, 1], [2, .55], [3, .35], [4, .22], [6, .12]].map(([m, a]) => [sine(), m, a]); return gen(3.2, t => o.reduce((x, [w, m, a]) => x + w(f * m * (1 + .0016 * sin(TAU * 6 * t))) * a, 0) * min(1, t / .008)); });
add('Keys', 'bell', 'Bells', { lv: -2 }, f => { let p = 0; return gen(3.4, t => { p += f / SR; const q = TAU * p; return (sin(q + 1.7 * exp(-t / .5) * sin(q * 3.5)) + .4 * sin(q * 2.01) * exp(-t / .5)) * ad(t, .002, .95); }); });
add('Keys', 'box', 'Music box', { lv: -2, base: 72 }, (f, R) => { const a = sine(), b = sine(), c = sine(); return gen(2, t => (a(f) + .22 * b(f * 3.01) * exp(-t / .12) + .12 * c(f * 6.2) * exp(-t / .04)) * ad(t, .001, .5) + (R() - .5) * .15 * exp(-t / .002)); });
add('Keys', 'marimba', 'Marimba', { lv: -1 }, (f, R) => { const a = sine(), b = sine(), c = sine(); return gen(1.2, t => a(f) * ad(t, .002, .24) + .35 * b(f * 3.93) * exp(-t / .05) + .12 * c(f * 9.2) * exp(-t / .015) + (R() - .5) * .25 * exp(-t / .003)); });
add('Keys', 'vibes', 'Vibes', { lv: -1 }, f => { const a = sine(), b = sine(); return gen(3, t => (a(f) + .22 * b(f * 4) * exp(-t / .25)) * ad(t, .003, 1) * (1 - .22 * (1 + sin(TAU * 5 * t)) / 2)); });
add('Keys', 'kalimba', 'Thumb piano', { lv: -1 }, (f, R) => { const a = sine(), b = sine(), l = filt('l'); return gen(1.6, t => a(f) * ad(t, .001, .38) + .22 * b(f * 5.4) * exp(-t / .03) + l(R() - .5, 700) * 1.6 * exp(-t / .012)); });
add('Keys', 'steel', 'Steel drum', { lv: -1 }, f => { const o = [[1, 1, .4], [2.005, .55, .3], [3.01, .22, .15], [4.1, .14, .08]].map(([m, a, d]) => [sine(), m, a, d]); return gen(1.8, t => o.reduce((x, [w, m, a, d]) => x + w(f * m * (1 + .012 * exp(-t / .03))) * a * exp(-t / d), 0) * min(1, t / .002)); });
add('Keys', 'clav', 'Funk keys', { lv: -1 }, (f, R) => { const x = string(f, R, 1.1, { ring: .9, soft: .08, pick: .06, dull: .2 }), b = filt('b', .8); return x.map(v => tanh(1.8 * (b(v, 1900) + v * .3))); });

// Pads and choirs (left and right are calculated apart, that makes them wide)
const saws = (n, det, fc, q, a) => (f, R) => { const o = Array.from({ length: n }, (_, i) => [saw(R()), 1 + det * (n > 1 ? i / (n - 1) * 2 - 1 : 0) + (R() - .5) * det * .3]), l = filt('l', q); return gen(3.6, t => l(o.reduce((x, [w, m]) => x + w(f * m), 0) / Math.sqrt(n), fc(f, t)) * min(1, t / a)); };
add('Pads', 'pad', 'Warm pad', S, saws(4, .006, f => 500 + f * 1.4, .8, .25));
add('Pads', 'strings', 'Strings', S, (f, R) => { const o = Array.from({ length: 5 }, () => [saw(R()), 1 + (R() - .5) * .011, R() * 6, 4.6 + R() * 1.4]), l = filt('l', .7), h = filt('h'); return gen(3.6, t => h(l(o.reduce((x, [w, m, p, v]) => x + w(f * m * (1 + .0028 * sin(TAU * v * t + p))), 0) / 2.2, 1100 + f * 3.2), 170) * min(1, t / .11)); });
add('Pads', 'choir', 'Choir', S, (f, R) => { const o = Array.from({ length: 4 }, () => [saw(R()), 1 + (R() - .5) * .012, R() * 6, 4.4 + R() * 1.3]), m = mouth(6), v = mix3(VOW.ah, VOW.oh, .5); return gen(3.6, t => m(o.reduce((x, [w, k, p, s]) => x + w(f * k * (1 + .005 * min(1, t * 2) * sin(TAU * s * t + p))), 0) / 2 + (R() - .5) * .35, v) * min(1, t / .16)); });
add('Pads', 'glasspad', 'Glass pad', S, (f, R) => { const o = [[1, 1], [2, .5], [3, .28], [4, .2], [5.02, .1]].flatMap(([m, a]) => [[still(f * m * (1 + (R() - .5) * .005), R()), a], [still(f * m * (1 + (R() - .5) * .005), R()), a * .8]]); return gen(3.6, t => o.reduce((x, [w, a]) => x + w() * a, 0) * min(1, t / .3)); });
add('Pads', 'night', 'Night pad', S, (f, R) => { const a = pulse(.5, R()), b = pulse(.5, R()), c = saw(R()), l = filt('l', 1.1), z = R() * 6; return gen(3.6, t => l(a(f, .5 + .32 * sin(TAU * .5 * t + z)) + b(f * 1.004, .5 + .3 * sin(TAU * .4 * t)) + .5 * c(f * .5), 420 + f * 1.1 + 260 * sin(TAU * .5 * t + z)) * min(1, t / .2)); });

// Plucked and short ones
add('Plucks', 'guitar', 'Guitar', {}, (f, R) => { const x = string(f, R, 2.4, { ring: 2.4, soft: .32, pick: .17, dull: .55 }), a = filt('b', 2), b = filt('b', 2.5); return x.map(v => v + .7 * a(v, 210) + .4 * b(v, 430)); });
add('Plucks', 'harp', 'Harp', {}, (f, R) => string(f, R, 2.6, { ring: 3, soft: .42, pick: .45, dull: .78 }));
add('Plucks', 'zither', 'Zither', { lv: -1 }, (f, R) => { const x = string(f, R, 2, { ring: 2, soft: .1, pick: .07, dull: .25 }), y = string(f * 1.003, R, 2, { ring: 1.4, soft: .15, pick: .11, dull: .3 }); return x.map((v, i) => v + .6 * y[i]); });
add('Plucks', 'muted', 'Muted guitar', {}, (f, R) => { const x = string(f, R, .5, { ring: .32, soft: .4, pick: .12, dull: .4 }), l = filt('l', 1.2); return x.map(v => l(v, 2600)); });
add('Plucks', 'pluck', 'Synth pluck', { st: 1 }, (f, R) => { const o = [.996, 1, 1.005].map(m => [saw(R()), m]), l = filt('l', 1.4); return gen(1.1, t => l(o.reduce((x, [w, m]) => x + w(f * m), 0), f * 1.2 + 6500 * exp(-t / .075)) * ad(t, .002, .2)); });
add('Plucks', 'stab', 'House stab', { st: 1 }, (f, R) => { const o = [.5, 1, 1.006, 1.4983].map((m, i) => [i % 2 ? saw(R()) : pulse(.4, R()), m]), l = filt('l', 1.8); return gen(.8, t => tanh(.8 * l(o.reduce((x, [w, m]) => x + w(f * m), 0), 420 + 3900 * exp(-t / .13))) * ad(t, .003, .16)); });

// Leads
const lead = { mono: 1, base: 72 };
add('Lead', 'game', 'Game lead', { ...lead, ...L, lv: -1 }, f => { const a = pulse(.25); return gen(3.2, t => a(f * (1 + .005 * min(1, max(0, t - .18) * 5) * sin(TAU * 6 * t))) * sus(t, .002, .12, .65)); });
add('Lead', 'trilead', 'Tiny flute', { ...lead, ...L }, f => { const a = tri(); return gen(3.2, t => Math.round(a(f * (1 + .004 * min(1, max(0, t - .2) * 5) * sin(TAU * 5.5 * t))) * 8) / 8 * min(1, t / .004)); });
add('Lead', 'sawlead', 'Saw lead', { ...lead, ...L }, (f, R) => { const a = saw(), b = saw(.4), l = filt('l', 1.5); return gen(3.4, t => { const v = f * (1 + .004 * min(1, max(0, t - .2) * 4) * sin(TAU * 5.4 * t)); return l(a(v) + b(v * 1.006), 1400 + f * 3 + 4000 * exp(-t / .12)) * sus(t, .004, .25, .7); }); });
add('Lead', 'bigsaws', 'Big saws', { ...S, base: 60 }, saws(7, .009, (f, t) => 2600 + f * 4 + 3500 * exp(-t / .2), .7, .006));
add('Lead', 'flute', 'Flute', { ...lead, ...L }, (f, R) => { const a = sine(), b = sine(), c = sine(), n = filt('b', 5); return gen(3.4, t => { const v = f * (1 + .005 * min(1, max(0, t - .15) * 3) * sin(TAU * 5.1 * t)); return (a(v) + .28 * b(v * 2) + .1 * c(v * 3)) * min(1, t / .05) + n(R() * 2 - 1, f * 1.02) * (.16 + .5 * exp(-t / .04)) * min(1, t / .012); }); });
add('Lead', 'whistle', 'Whistle', { ...lead, ...L }, (f, R) => { const a = sine(), n = filt('b', 9); return gen(3.4, t => (a(f * 2 * (1 - .05 * exp(-t / .03) + .008 * min(1, t * 4) * sin(TAU * 5.6 * t))) + n(R() * 2 - 1, f * 2) * .35) * min(1, t / .03)); });
add('Lead', 'brass', 'Brass', { loop: 1, st: 1, base: 60 }, (f, R) => { const o = [.997, 1, 1.004].map(m => [saw(R()), m]), l = filt('l', .9); return gen(3.4, t => l(o.reduce((x, [w, m]) => x + w(f * m * (1 - .02 * exp(-t / .03))), 0) / 1.8, f * 1.2 + 3600 * sus(t, .07, .25, .5)) * sus(t, .025, .3, .75)); });
add('Lead', 'violin', 'Violin', { ...lead, ...L }, (f, R) => { const a = saw(), b = [filt('b', 3), filt('b', 3), filt('b', 2.5)]; return gen(3.4, t => { const x = a(f * (1 + .0065 * min(1, max(0, t - .12) * 3) * sin(TAU * 5.7 * t))) + (R() - .5) * .12; return (b[0](x, 480) + b[1](x, 1250) * .8 + b[2](x, 2900) * .7 + x * .12) * min(1, t / .07); }); });
add('Lead', 'talk', 'Talking synth', { ...lead, ...L, base: 60 }, f => { const a = saw(), b = pulse(.3), m = mouth(8); return gen(3.4, t => tanh(1.8 * m(a(f) + .5 * b(f * 1.003), mix3(VOW.oo, VOW.ah, .5 - .5 * Math.cos(PI * min(1, t / .22)))))); });
add('Lead', 'softlead', 'Soft lead', { ...lead, ...L }, f => { const a = sine(), b = sine(); return gen(3.2, t => { const v = f * (1 + .006 * min(1, max(0, t - .2) * 4) * sin(TAU * 4.8 * t)); return (a(v) + .13 * b(v * 3)) * sus(t, .012, .4, .75); }); });

BB.byId = Object.fromEntries(INST.map((x, i) => [x.id, i]));
BB.GROUPS = ['Kick', 'Snare', 'Hat', 'Drums', 'Bass', 'Keys', 'Pads', 'Plucks', 'Lead', 'Funny'];
// ✏️ EDIT: how loud each kind is in the mix (in dB, measured the way ears hear it)
const LOUD = { Kick: -13.5, Snare: -16.5, Hat: -24, Drums: -18, Bass: -16.5, Keys: -22.5, Pads: -25.5, Plucks: -24.5, Lead: -22, Funny: -18 };

/** How loud a piece of sound is for ears: the loudest 150 ms, low rumble counts less and high tones more. */
BB.loud = x => { const h = filt('h', .5), s = filt('h', .7), w = floor(SR * .15), hop = floor(w / 3); const e = [0]; let c = 0; for (let i = 0; i < x.length + w; i++) { const v = i < x.length ? h(x[i], 38) : 0, y = v + .58 * s(v, 1500); c += y * y; if ((i + 1) % hop === 0) e.push(c); } let m = 0; for (let i = 0; i + 3 < e.length; i++) m = max(m, e[i + 3] - e[i]); return 10 * Math.log10(m / w + 1e-12); };
/** Calculates one sound at one pitch: { ch: [left, right?], loop: [from, to] in seconds or null } */
BB.render = (i, key) => {
  const it = INST[i], f = 440 * Math.pow(2, (key - 69) / 12), ch = []; let loop = null;
  for (let c = 0; c < (it.st ? 2 : 1); c++) {
    const x = it.make(f, BB.rng(i * 977 + c * 131 + 7)); let a = 0, b = 0; for (let j = 0; j < x.length; j++) { const y = x[j] - a + .9975 * b; a = x[j]; b = y; x[j] = y; }   // (takes away a shifted middle line)
    const up = it.drum ? 24 : 60; for (let j = 0; j < up; j++) x[j] *= j / up;
    if (it.loop) {   // the end melts into the part before the loop, so it can go round forever without a click
      const from = floor(SR * 1.1), long = Math.round(Math.round(1.9 * f) * SR / f), to = from + long, n = floor(SR * .35); loop = [from / SR, to / SR];
      for (let j = 0; j < n; j++) { const k = j / n, A = it.st ? Math.cos(k * PI / 2) : 1 - k, C = it.st ? sin(k * PI / 2) : k; x[to - n + j] = x[to - n + j] * A + x[from - n + j] * C; }
      for (let j = 0; to + j < x.length; j++) x[to + j] = x[from + j];
    } else { const n = min(floor(SR * .025), x.length >> 2); for (let j = 0; j < n; j++) x[x.length - 1 - j] *= j / n; }
    ch.push(x);
  }
  let pk = 0; for (const x of ch) for (const v of x) if (abs(v) > pk) pk = abs(v);
  const g = min(Math.pow(10, (LOUD[it.group] + it.lv - BB.loud(ch[0])) / 20), .98 / (pk || 1)); for (const x of ch) for (let j = 0; j < x.length; j++) x[j] *= g;
  return { ch, loop, key };
};
// As a Worker: the page asks for a sound, this answers with the numbers, and the page never stands still meanwhile.
if (typeof importScripts === 'function') onmessage = e => { const [i, key] = e.data; try { const r = BB.render(i, key); postMessage({ i, key, ch: r.ch, loop: r.loop }, r.ch.map(x => x.buffer)); } catch (err) { postMessage({ i, key, ch: null }); } };
}
