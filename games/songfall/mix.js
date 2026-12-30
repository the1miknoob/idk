'use strict';
// Turns a song (chords, tunes and drum patterns as text, see songs.js) into real sound, and into a list of what happens when, for the map.
// The single sounds come from Beat Bakery's sounds.js. Runs in a Worker and in Node.
{
const SF = globalThis.SF = globalThis.SF || {};
const { min, max, abs, round, floor, exp, tanh, PI } = Math, SR = 44100;
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, KIND = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], M7: [0, 4, 7, 11], m7: [0, 3, 7, 10], s4: [0, 5, 7], s2: [0, 2, 7], d: [0, 3, 6], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], 9: [0, 4, 7, 14], m9: [0, 3, 10, 14], M9: [0, 4, 11, 14], p: [0, 7, 12], aug: [0, 4, 8] };
const SCALE = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], mixo: [0, 2, 4, 5, 7, 9, 10], desert: [0, 1, 4, 5, 7, 8, 11], lydian: [0, 2, 4, 6, 7, 9, 11] };
const chord = s => { const m = /^([A-G])([#b]?)([^/]*)(?:\/([A-G])([#b]?))?$/.exec(s), r = (a, b) => (NOTE[a] + (b === '#' ? 1 : b === 'b' ? 11 : 0)) % 12, root = r(m[1], m[2]); return { root, bass: m[4] ? r(m[4], m[5]) : root, tones: KIND[m[3]] }; };

/** Reads a song's plan and lists every note: { t, inst, key, d, v, tr, main } (t in beats at first) */
SF.score = song => {
  const M = song.meter || 4, ev = [], deg = SCALE[song.scale || 'major'], tracks = song.tracks, bounds = []; let bar = 0;
  const steps = (s, fn) => { const c = []; let mark = ''; for (const ch of s) { if (/[\^_#b]/.test(ch)) { mark += ch; continue; } c.push([ch, mark]); mark = ''; } const u = M / c.length; for (let i = 0; i < c.length; i++) { const [ch, mk] = c[i]; if (ch === '.' || ch === '-') continue; let j = i + 1; while (j < c.length && c[j][0] === '-') j++; fn(ch, mk, i * u, (j - i) * u, j === c.length); } };
  for (const line of song.plan) {
    const [head, ...rest] = line.split(' '), m = /^(!?)([a-z])(\d+)$/.exec(head), n = +m[3], CH = song.chords[m[2]].split(' '), at = bar * M; bounds.push(at);
    const chordAt = b => { const k = floor(b / M + 1e-6) % CH.length, two = CH[k].split('+'); return chord(two[min(two.length - 1, floor((b % M) / M * two.length + 1e-6))]); };
    if (m[1]) ev.push({ t: at, inst: 'crash', key: 60, d: 2, v: .8, tr: 'd', drum: 'crash' });
    for (const tok of rest) {
      if (tok === '+rise') { ev.push({ t: at + n * M - 4, inst: 'rise', key: 60, d: 4, v: .6, tr: 'd', fx: 1 }); continue; } if (tok === '+hit') { ev.push({ t: at, inst: 'impact', key: 60, d: 4, v: .7, tr: 'd', fx: 1 }); continue; }
      const [, tr, how, list] = /^(\w+)([=:])(.+)$/.exec(tok), T = tracks[tr];
      if (tr === 'd') { for (let b = 0; b < n; b++) { const p = song.beats[list[b % list.length]]; if (p) for (const c in p) steps(p[c], (ch, mk, t, d) => { const v = ch === 'X' ? 1 : ch === 'o' ? .4 : .75, inst = song.kit[c]; ev.push({ t: at + b * M + t, inst, key: 60, d: .5, v, tr: 'd', drum: c }); if (ch === 'r') ev.push({ t: at + b * M + t + d / 2, inst, key: 60, d: .5, v: .55, tr: 'd', drum: c, soft: 1 }); }); } continue; }
      if (how === ':') {                                                       // a tune: numbers are steps of the scale
        let b = 0; const tune = song.tunes[list].split('|'), out = [], up = 12 * (T.up || 0); let open = null;
        for (let i = 0; i < n; i++, b += M) { const s = tune[i % tune.length]; if (open && /^-/.test(s)) open.d += s.match(/^-+/)[0].length * M / s.replace(/[\^_#b]/g, '').length; steps(s, (ch, mk, t, d) => { const o = (mk.match(/\^/g) || []).length - (mk.match(/_/g) || []).length, a = mk.includes('#') ? 1 : mk.includes('b') ? -1 : 0; out.push(open = { t: at + b + t, inst: T.i, key: song.key + up + deg[(+ch - 1) % 7] + (ch > 7 ? 12 : 0) + 12 * o + a, d, v: .8, tr, main: T.main === undefined ? 1 : T.main }); }); }
        ev.push(...out); continue;
      }
      for (let b = 0; b < n; b++) {                                            // a pattern: x the whole chord, 0 1 2 its tones, R F O T S < > for the bass
        const p = song.patterns[list[b % list.length]]; if (!p) continue; const lo = T.lo || 55;
        steps(p, (ch, mk, t, d) => { const c = chordAt(b * M + t), B0 = T.bass || 36, root = k => { let r = B0 + ((k - B0) % 12 + 12) % 12; return r > B0 + 9 ? r - 12 : r; }, tones = c.tones.map(x => { let k = c.root + x; k += 12 * Math.ceil((lo - k) / 12); return k; }).sort((a, z) => a - z), add = (key, v = .8) => ev.push({ t: at + b * M + t, inst: T.i, key, d, v, tr, main: T.main || 0 }), r = root(c.bass), nx = root(chordAt(b * M + t + d).bass);
          if (ch === 'x' || ch === 'X') tones.forEach(k => add(k, (ch === 'X' ? 1 : .75))); else if (ch >= '0' && ch <= '9') add(tones[+ch % tones.length] + 12 * floor(+ch / tones.length)); else add(ch === 'R' ? r : ch === 'F' ? r + (c.tones.includes(6) ? 6 : 7) : ch === 'O' ? r + 12 : ch === 'T' ? r + c.tones[1] : ch === 'S' ? r + (c.tones[3] || 9) : ch === '<' ? nx - 1 : nx + 1); });
      }
    }
    bar += n;
  }
  const [su, sw] = song.swing || [1, .5], beat = 60 / song.bpm, time = b => { const u = b / su, k = floor(u + 1e-6), f = max(0, u - k); return (k + (f < .5 ? f * 2 * sw : sw + (f - .5) * 2 * (1 - sw))) * su * beat; };
  for (const e of ev) { const a = time(e.t), z = time(e.t + e.d); e.b = e.t; e.db = e.d; e.t = a; e.d = z - a; } ev.sort((a, b) => a.t - b.t);
  return { ev, beats: bar * M, dur: bar * M * beat + 2.2, meter: M, bounds: bounds.map(b => b * beat) };
};

/** The same facts listen() finds out about a file, but exact, because we know the notes. */
SF.songInfo = song => {
  const { ev, beats: n, dur, meter, bounds } = SF.score(song), beat = 60 / song.bpm, beats = Array.from({ length: n + 1 }, (_, i) => i * beat), [su, sw] = song.swing || [1, .5], events = [], power = new Float32Array(n + 1);
  const three = ev.some(e => e.main && abs(e.b * 3 - round(e.b * 3)) < .01 && abs(e.b * 4 - round(e.b * 4)) > .1), sub = three || (su === 1 && sw > .6) ? 3 : 4, pos = sub === 3 ? [0, 1 / 3, su === 1 && sw > .5 ? sw : 2 / 3] : su === .5 ? [0, sw / 2, .5, .5 + sw / 2] : [0, sw / 2, sw, sw + (1 - sw) / 2];
  const say = { k: [1, 0, 0, .62], s: [0, .6, .4, .66], c: [0, .5, .5, .6], crash: [.3, .2, .5, .9], h: [0, 0, 1, .16], o: [0, 0, 1, .3], p: [0, .2, .8, .14], q: [0, .4, .6, .24], t: [.4, .5, .1, .5], u: [.6, .4, 0, .5], w: [0, .6, .4, .4] };
  for (const e of ev) {
    if (e.fx) continue; const bass = !e.drum && e.key < 50, [lo, mi, hi, w] = e.drum ? say[e.drum] || say.q : bass ? [1, 0, 0, .42] : [0, 1, 0, e.main ? 1 : .3], b = min(n, floor(e.t / beat + 1e-6));
    const last = events[events.length - 1]; if (last && last.inst === e.inst && abs(last.t - e.t) < .001 && !e.drum) { last.s = min(1.3, last.s + .12); last.p = max(last.p, e.key); continue; }
    events.push({ t: e.t, s: e.v * w * (e.soft ? .4 : 1), w: 1, lo, mi, hi, p: e.key, d: e.main ? e.d : 0, main: e.main ? 1 : 0, beat: b, u: e.t / beat - b, inst: e.inst }); for (let q = b; q <= min(n, b + (e.drum ? 0 : e.db)); q++) power[q] += e.v * w;
  }
  const top = [...power].sort((a, b) => a - b)[floor(n * .85)] || 1, V = floor(dur * 20) + 1, view = new Uint8Array(V * 8); for (const e of ev) { const c = e.fx ? 7 : e.drum ? { k: 0, u: 1, t: 2, s: 3, c: 3, crash: 7, h: 7, o: 7 }[e.drum] ?? 6 : min(6, max(1, floor((e.key - 28) / 9))), a = round(e.t * 20), hold = e.drum ? 0 : e.d * 20; for (let k = 0; k < 14 + hold && a + k < V; k++) { const v = 255 * e.v * exp(-max(0, k - hold) / (e.drum ? 2.4 : 4)) * (e.drum || k < 3 ? 1 : .75); if (view[(a + k) * 8 + c] < v) view[(a + k) * 8 + c] = v; } }
  return { dur, bpm: song.bpm, steady: true, sure: 1, beats, meter, down: 0, sub, pos, events, power: [...power].map((v, i) => max(.05, min(1, (v + (power[i + 1] || v)) / 2 / top))), view, parts: bounds };
};

const bank = new Map(), sound = (id, key) => { const k = id + key; if (!bank.has(k)) bank.set(k, BB.render(BB.byId[id], key)); return bank.get(k); };
/** Plays the whole song into two long lists of numbers. speed .5 to 1.5 changes how fast, never how high. */
SF.mix = (song, { speed = 1, say = () => {}, from = 0, to = 1e9 } = {}) => {
  const slow = { ...song, bpm: song.bpm * speed }, { ev, dur } = SF.score(slow), n = floor(dur * SR), L = new Float32Array(n), R = new Float32Array(n), wetL = new Float32Array(n), wetR = new Float32Array(n), ech = new Float32Array(n), kicks = ev.filter(e => e.drum === 'k').map(e => e.t);
  const duck = new Float32Array((n >> 6) + 2).fill(1); if (song.duck) for (const k of kicks) for (let i = floor(k * SR / 64), j = 0; j < 220 && i + j < duck.length; j++) duck[i + j] = min(duck[i + j], 1 - song.duck * exp(-j * 64 / SR / .1));
  ev.forEach((e, q) => {
    if (!(q & 31)) say(.86 * q / ev.length); const zone = e.drum || e.fx || e.main ? e.key : round(e.key / 3) * 3, rate = 2 ** ((e.key - zone) / 12), s = sound(e.inst, zone), T = e.drum || e.fx ? (song.kitMix || {})[e.drum] || {} : song.tracks[e.tr], hum = e.main ? 1 : .94 + .12 * ((q * 7919 % 97) / 97), g = e.v * hum * 10 ** ((T.db || 0) / 20), pan = T.pan !== undefined ? T.pan : { h: .22, p: -.3, q: .35, t: -.25, o: .22 }[e.drum] || 0, gl = g * min(1, 1 - pan), gr = g * min(1, 1 + pan), wet = T.rev !== undefined ? T.rev : e.drum ? (e.drum === 'k' ? 0 : .07) : .16, dl = T.echo || 0, dk = T.duck !== false && !e.drum && !e.fx && song.duck;
    const a = floor(e.t * SR), A = s.ch[0], Bc = s.ch[1] || A, loop = s.loop && [floor(s.loop[0] * SR), floor(s.loop[1] * SR)], rel = T.rel || (s.loop ? .09 : .16), stop = e.drum || e.fx ? A.length : floor((e.d + (T.ring || 0)) * SR), end = stop + floor(rel * SR * 4), k = exp(-1 / (rel * SR)); let f = 1, p = 0;
    if (rate !== 1) { const len = A.length - 1; for (let i = 0; i < end && a + i < n; i++, p += rate) {   // (three neighbour tones share one sound, played a bit faster or slower: half the work before a song is ready)
      if (loop) { if (p >= loop[1]) p -= loop[1] - loop[0]; } else if (p >= len) break; if (i > stop) f *= k; const d = dk ? duck[a + i >> 6] * f : f, q0 = p | 0, z = p - q0, l = (A[q0] + (A[q0 + 1] - A[q0]) * z) * gl * d, r = (Bc[q0] + (Bc[q0 + 1] - Bc[q0]) * z) * gr * d;
      L[a + i] += l; R[a + i] += r; if (wet) { wetL[a + i] += l * wet; wetR[a + i] += r * wet; } if (dl) ech[a + i] += (l + r) * .5 * dl;
    } } else for (let i = 0; i < end && a + i < n; i++, p++) {
      if (loop) { if (p >= loop[1]) p -= loop[1] - loop[0]; } else if (p >= A.length) break; if (i > stop) f *= k; const d = dk ? duck[a + i >> 6] * f : f, l = A[p] * gl * d, r = Bc[p] * gr * d;
      L[a + i] += l; R[a + i] += r; if (wet) { wetL[a + i] += l * wet; wetR[a + i] += r * wet; } if (dl) ech[a + i] += (l + r) * .5 * dl;
    }
  });
  // echo (left, right, left…) and the room around it
  const D = floor(60 / slow.bpm * (song.echo || .75) * SR), eL = new Float32Array(D), eR = new Float32Array(D), size = song.room || .8, fb = .7 + .2 * size, h = n >> 1, wL = new Float32Array(h + 1), wR = new Float32Array(h + 1); say(.88);
  for (let i = 0, d = 0; i < n; i++) { const x = ech[i] + eR[d] * .42, y = eL[d]; eL[d] = x; eR[d] = y; if (++d === D) d = 0; wL[i >> 1] += (wetL[i] + y * .25) * .5; wR[i >> 1] += (wetR[i] + x * .1) * .5; L[i] += y * .8; R[i] += x * .8; }
  const ring = (inp, extra) => {   // (the room is calculated with half as many numbers: nobody hears that, and phones are ready sooner)
    const out = new Float32Array(h + 1); for (const x of [778, 808, 745, 711, 638, 678]) { const len = floor(x * 1.15) + extra, P = new Float32Array(len); let q = 0, f = 0; for (let i = 0; i < h; i++) { const u = P[q]; out[i] += u; f = u * .62 + f * .38; P[q] = inp[i] + f * fb; if (++q === len) q = 0; } }
    for (const x of [225, 441]) { const len = (x >> 1) + (extra >> 1), P = new Float32Array(len); let q = 0; for (let i = 0; i < h; i++) { const u = P[q], v = out[i] + u * .5; P[q] = v; out[i] = u - v; if (++q === len) q = 0; } } return out;
  }, oL = ring(wL, 0), oR = ring(wR, 12); for (let i = 0; i + 1 < n; i++) { const k = i >> 1, m = i & 1 ? .5 : 0; L[i] += (oL[k] * (1 - m) + (oL[k + 1] || 0) * m) * .16; R[i] += (oR[k] * (1 - m) + (oR[k + 1] || 0) * m) * .16; }
  let e = 0, c = 0; for (let i = 0; i < n; i += 7) { const v = L[i] + R[i]; if (v * v > 1e-6) { e += v * v / 4; c++; } } const g = 10 ** (-13.5 / 20) / Math.sqrt(e / max(1, c) || 1); let lim = 1; const edge = floor(1.6 * SR);   // every song equally loud, and no crackling in the loudest moments
  for (let i = 0; i < n; i++) { const l = L[i] * g, r = R[i] * g, m = max(abs(l), abs(r)), t = m > .8 ? .8 / m : 1; lim = t < lim ? t : lim + (1 - lim) * .00012; const f = i > n - edge ? (n - i) / edge : 1; L[i] = tanh(l * lim * 1.05) * f; R[i] = tanh(r * lim * 1.05) * f; }
  say(1); return { ch: [L, R], sr: SR, dur };
};
SF.forget = () => { for (const k of [...bank.keys()]) if (!/60$/.test(k)) bank.delete(k); };   // (the drums stay, every song needs them)
}
if (typeof module !== 'undefined') module.exports = globalThis.SF;
