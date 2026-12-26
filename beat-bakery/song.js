'use strict';
// The song itself: how a beat is kept, scales and chords, and turning a whole song into a short text (for links and saving).
// No page and no sound in here, so it also runs in Node for the tests.
{
const BB = globalThis.BB = globalThis.BB || {};
const LIM = BB.LIM = { tracks: 12, pats: 16, bars: 4, ord: 64, name: 40, notes: 256, code: 60000 };
const clamp = BB.clamp = (v, lo, hi, d = lo) => { v = Math.round(+v); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; };
const mod = (a, n) => ((a % n) + n) % n;

// ✏️ EDIT: scales: [name, feeling, steps, the 7-note scale its chords come from]. (Only add at the end: saved songs keep the number.)
const MIN = [0, 2, 3, 5, 7, 8, 10], MAJ = [0, 2, 4, 5, 7, 9, 11];
BB.SCALES = [
  ['Minor', 'sad, cool', MIN], ['Major', 'happy', MAJ], ['Minor 5 notes', 'always fits', [0, 3, 5, 7, 10], MIN], ['Major 5 notes', 'sunny, always fits', [0, 2, 4, 7, 9], MAJ],
  ['Blues', 'smoky', [0, 3, 5, 6, 7, 10], MIN], ['Dorian', 'funky', [0, 2, 3, 5, 7, 9, 10]], ['Mixolydian', 'rock, relaxed', [0, 2, 4, 5, 7, 9, 10]], ['Phrygian', 'dark', [0, 1, 3, 5, 7, 8, 10]],
  ['Lydian', 'dreamy', [0, 2, 4, 6, 7, 9, 11]], ['Harmonic minor', 'mysterious', [0, 2, 3, 5, 7, 8, 11]], ['Desert', 'hot sand', [0, 1, 4, 5, 7, 8, 11]], ['Hirajoshi', 'quiet garden', [0, 2, 3, 7, 8], MIN],
  ['Whole tone', 'floating', [0, 2, 4, 6, 8, 10]], ['All 12 notes', 'no help', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], MIN],
];
BB.KEYS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
// what one block of a track plays: [name, scale steps on top of each other, keep it in this order?]
BB.STACKS = [['One note', [0]], ['Chord', [0, 2, 4]], ['Chord with 7', [0, 2, 4, 6]], ['Chord with 9', [0, 2, 4, 6, 8]], ['Open chord', [0, 4, 9], 1], ['Power chord', [0, 4, 7], 1], ['Hanging chord', [0, 3, 4]], ['Octaves', [0, 7], 1]];
BB.PLAY = ['Together', 'Strum', 'Up', 'Down', 'Up and down', 'Up, slower', 'Jumping'];
// the knobs of every track: [id, name, start value, what it does]
BB.KNOBS = [['cut', 'Filter', 50, 'left: dark, right: thin'], ['res', 'Edge', 10, 'makes the filter whistle'], ['drv', 'Dirt', 0, 'dirty and loud'], ['att', 'Soft start', 0, 'comes in slowly'], ['len', 'Length', 100, 'short or long'], ['rel', 'Fade out', 20, 'how long it rings after'],
  ['rev', 'Room', 0, 'sounds like in a big room'], ['eco', 'Echo', 0, 'repeats on the beat'], ['duck', 'Pump', 0, 'makes room for the kick'], ['wob', 'Wobble', 0, 'the filter goes up and down'], ['wsp', 'Wobble speed', 34, 'slow to fast'], ['sld', 'Slide', 0, 'notes glide into each other']];
const KD = Object.fromEntries(BB.KNOBS.map(k => [k[0], k[2]]));
BB.knob = (tr, k) => tr.k[k] === undefined ? KD[k] : tr.k[k];
BB.ECHO = [['1/4', 4], ['1/8 dotted', 3], ['1/8', 2], ['1/16', 1], ['1/2', 8]];   // echo times in steps
BB.AUTO = ['cut', 'vol', 'eco', 'rev', 'pan'];                                      // what you can draw as a curve

const inst = i => (BB.INST && BB.INST[i]) || { drum: 1, group: 'Funny' };
BB.isDrum = tr => tr.i >= 240 ? tr.om !== 1 : !!inst(tr.i).drum;
BB.newTrack = (i = 0, more = {}) => ({ i, vol: 75, pan: 0, m: 0, s: 0, up: 0, ch: 0, ar: 0, om: 0, k: {}, ...more });
BB.newPat = (bars, tracks) => ({ bars, n: Array.from({ length: tracks }, () => []), au: Array(tracks).fill(null) });
BB.empty = () => ({ name: 'My beat', bpm: 100, swing: 0, key: 9, scale: 2, fx: { room: 40, time: 1, again: 35, tape: 0, vol: 80 }, tr: [BB.newTrack(0)], pt: [BB.newPat(1, 1)], ord: [0] });

// ---- Takes anything (an old save, a strange link) and gives back a song that is certainly fine, or null ----
BB.clean = o => {
  if (!o || typeof o !== 'object' || !Array.isArray(o.tr) || !o.tr.length || !Array.isArray(o.pt) || !o.pt.length) return null;
  const fx = o.fx && typeof o.fx === 'object' ? o.fx : {}, nInst = BB.INST ? BB.INST.length : 200;
  const s = {
    name: String(o.name === undefined ? '' : o.name).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, LIM.name) || 'My beat',
    bpm: clamp(o.bpm, 40, 220, 100), swing: clamp(o.swing, 0, 100, 0), key: clamp(o.key, 0, 11, 0), scale: clamp(o.scale, 0, BB.SCALES.length - 1, 0),
    fx: { room: clamp(fx.room, 0, 100, 40), time: clamp(fx.time, 0, BB.ECHO.length - 1, 1), again: clamp(fx.again, 0, 85, 35), tape: clamp(fx.tape, 0, 100, 0), vol: clamp(fx.vol, 0, 100, 80) },
  };
  s.tr = o.tr.slice(0, LIM.tracks).map(t => {
    t = t && typeof t === 'object' ? t : {}; let i = clamp(t.i, 0, 247, 0); if (i >= nInst && i < 240) i = 0;
    const k = {}; if (t.k && typeof t.k === 'object') for (const [id, , d] of BB.KNOBS) if (t.k[id] !== undefined) { const v = clamp(t.k[id], 0, 100, d); if (v !== d) k[id] = v; }
    return { i, vol: clamp(t.vol, 0, 100, 75), pan: clamp(t.pan, -50, 50, 0), m: t.m ? 1 : 0, s: t.s ? 1 : 0, up: clamp(t.up, -24, 24, 0), ch: clamp(t.ch, 0, BB.STACKS.length - 1, 0), ar: clamp(t.ar, 0, BB.PLAY.length - 1, 0), om: clamp(t.om, 0, 2, 0), k };
  });
  s.pt = o.pt.slice(0, LIM.pats).map(p => {
    p = p && typeof p === 'object' ? p : {}; const bars = clamp(p.bars, 1, LIM.bars, 1), len = bars * 16, N = Array.isArray(p.n) ? p.n : [], A = Array.isArray(p.au) ? p.au : [];
    return {
      bars,
      n: s.tr.map((t, ti) => {
        const seen = new Set(), out = [];
        for (const n of (Array.isArray(N[ti]) ? N[ti] : []).slice(0, LIM.notes * 2)) {
          if (!n || typeof n !== 'object') continue; const st = clamp(n.s, -1, 999, -1), d = clamp(n.d, -24, 39, 0); if (st < 0 || st >= len || seen.has(st * 100 + d)) continue; seen.add(st * 100 + d);
          out.push({ s: st, d, l: Math.min(clamp(n.l, 1, 64, 1), len - st), v: clamp(n.v, 1, 3, 2), r: clamp(n.r, 1, 4, 1) }); if (out.length >= LIM.notes) break;
        }
        return out.sort((a, b) => a.s - b.s || a.d - b.d);
      }),
      au: s.tr.map((t, ti) => { const a = A[ti]; return a && BB.AUTO.includes(a.k) && Array.isArray(a.p) ? { k: a.k, p: Array.from({ length: len }, (_, i) => clamp(a.p[i], 0, 31, 16)) } : null; }),
    };
  });
  s.ord = (Array.isArray(o.ord) ? o.ord : []).map(x => clamp(x, -1, 99, -1)).filter(x => x >= 0 && x < s.pt.length).slice(0, LIM.ord); if (!s.ord.length) s.ord = [0];
  return s;
};

// ---- A whole song as a short text: numbers are written with as few bits as they need ----
class Out { constructor() { this.b = []; this.n = 0; } put(v, bits) { for (let i = bits - 1; i >= 0; i--) { if (!(this.n & 7)) this.b.push(0); if ((v >> i) & 1) this.b[this.b.length - 1] |= 128 >> (this.n & 7); this.n++; } } }
class In { constructor(b) { this.b = b; this.n = 0; } get(bits) { let v = 0; if (this.n + bits > this.b.length * 8) throw 0; for (let i = 0; i < bits; i++, this.n++) v = v << 1 | (this.b[this.n >> 3] >> (7 - (this.n & 7)) & 1); return v; } }
const sum = b => { let h = 0x811c9dc5; for (const x of b) h = Math.imul(h ^ x, 0x01000193) >>> 0; return (h ^ h >>> 16) & 0xffff; };
const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

BB.pack = s => {
  const o = new Out(), name = new TextEncoder().encode(s.name), F = s.fx;
  o.put(name.length, 8); for (const c of name) o.put(c, 8);
  o.put(s.bpm, 8); o.put(s.swing, 7); o.put(s.key, 4); o.put(s.scale, 5); o.put(F.room, 7); o.put(F.time, 3); o.put(F.again, 7); o.put(F.tape, 7); o.put(F.vol, 7);
  o.put(s.tr.length, 4);
  for (const t of s.tr) {
    o.put(t.i, 8); o.put(t.vol, 7); o.put(t.pan + 50, 7); o.put(t.m, 1); o.put(t.s, 1); o.put(t.up + 24, 6); o.put(t.ch, 3); o.put(t.ar, 3); o.put(t.om, 2);
    for (const [k] of BB.KNOBS) { const has = t.k[k] !== undefined && t.k[k] !== KD[k]; o.put(+has, 1); if (has) o.put(t.k[k], 7); }
  }
  o.put(s.pt.length, 5);
  for (const p of s.pt) {
    o.put(p.bars - 1, 2);
    p.n.forEach((L, ti) => {
      o.put(L.length, 9); let at = 0, d = 0, l = 1;
      for (const n of L) {
        const g = n.s - at; at = n.s;
        if (g < 2) o.put(g, 2); else if (g < 6) { o.put(2, 2); o.put(g - 2, 2); } else { o.put(3, 2); o.put(g, 6); }
        o.put(+(n.d !== d), 1); if (n.d !== d) o.put(n.d + 24, 6); d = n.d;
        o.put(+(n.l !== l), 1); if (n.l !== l) o.put(n.l - 1, 6); l = n.l;
        const odd = n.v !== 2 || n.r !== 1; o.put(+odd, 1); if (odd) { o.put(n.v, 2); o.put(n.r - 1, 2); }
      }
      const a = p.au[ti]; o.put(+!!a, 1); if (a) { o.put(BB.AUTO.indexOf(a.k), 3); for (const v of a.p) o.put(v, 5); }
    });
  }
  o.put(s.ord.length, 7); for (const x of s.ord) o.put(x, 4);
  const c = sum(o.b), b = [c >> 8, c & 255, ...o.b]; let t = '1';   // the 1 is the version of this format
  for (let i = 0; i < b.length; i += 3) { const x = b[i] << 16 | (b[i + 1] || 0) << 8 | (b[i + 2] || 0); t += CHARS[x >> 18] + CHARS[x >> 12 & 63] + (i + 1 < b.length ? CHARS[x >> 6 & 63] : '') + (i + 2 < b.length ? CHARS[x & 63] : ''); }
  return t;
};
BB.unpack = text => {
  try {
    text = String(text); if (text[0] !== '1' || text.length > LIM.code || !/^[\w-]+$/.test(text)) return null;
    const b = []; let x = 0, n = 0; for (let i = 1; i < text.length; i++) { x = (x << 6 | CHARS.indexOf(text[i])) & 0xffff; n += 6; if (n >= 8) { n -= 8; b.push(x >> n & 255); } }
    const body = b.slice(2); if (sum(body) !== (b[0] << 8 | b[1])) return null;   // one wrong letter: better nothing than noise
    const q = new In(body), g = k => q.get(k), name = new TextDecoder().decode(Uint8Array.from({ length: g(8) }, () => g(8)));
    const s = { name, bpm: g(8), swing: g(7), key: g(4), scale: g(5), fx: { room: g(7), time: g(3), again: g(7), tape: g(7), vol: g(7) } };
    s.tr = Array.from({ length: g(4) }, () => { const t = { i: g(8), vol: g(7), pan: g(7) - 50, m: g(1), s: g(1), up: g(6) - 24, ch: g(3), ar: g(3), om: g(2), k: {} }; for (const [k] of BB.KNOBS) if (g(1)) t.k[k] = g(7); return t; });
    s.pt = Array.from({ length: g(5) }, () => {
      const p = { bars: g(2) + 1, n: [], au: [] };
      for (let ti = 0; ti < s.tr.length; ti++) {
        let at = 0, d = 0, l = 1; const L = []; for (let c = g(9); c > 0; c--) { const z = g(2); at += z < 2 ? z : z === 2 ? g(2) + 2 : g(6); if (g(1)) d = g(6) - 24; if (g(1)) l = g(6) + 1; let v = 2, r = 1; if (g(1)) { v = g(2); r = g(2) + 1; } L.push({ s: at, d, l, v, r }); }
        p.n.push(L); p.au.push(g(1) ? { k: BB.AUTO[g(3)], p: Array.from({ length: p.bars * 16 }, () => g(5)) } : null);
      }
      return p;
    });
    s.ord = Array.from({ length: g(7) }, () => g(4));
    return BB.clean(s);
  } catch (e) { return null; }
};

// ---- Notes, scales, chords ----
const steps = s => BB.SCALES[s.scale][2], parent = s => BB.SCALES[s.scale][3] || steps(s);
const semi = (d, sc) => sc[mod(d, sc.length)] + 12 * Math.floor(d / sc.length);
const near = (x, sc) => { let best = 0, bd = 99; for (let d = -sc.length * 2; d <= sc.length * 3; d++) { const e = Math.abs(semi(d, sc) - x); if (e < bd) { bd = e; best = d; } } return best; };
const keyUp = s => (s.key + 5) % 12 - 5;   // F# goes down instead of far up, so every key sounds equally high
BB.base = t => t.i >= 240 ? 60 : inst(t.i).base || 60;
/** Which piano keys (60 = middle C) this block plays. */
BB.keysOf = (s, t, n) => {
  if (BB.isDrum(t)) return [60 + n.d + t.up];
  const low = BB.base(t) + keyUp(s) + t.up; if (!t.ch) return [low + semi(n.d, steps(s))];
  const [, st, open] = BB.STACKS[t.ch], sc = parent(s), out = st.map(x => low + semi(n.d + x, sc));
  if (!open) for (let i = 0; i < out.length; i++) { while (out[i] > low + 9) out[i] -= 12; while (out[i] < low - 3) out[i] += 12; }   // turn the chord around until its notes lie close together: the hand hardly moves
  return [...new Set(out)].sort((a, b) => a - b);
};
BB.keyName = m => BB.KEYS[mod(m, 12)] + (Math.floor(m / 12) - 1);
BB.chordName = (s, d) => { const sc = parent(s), r = semi(d, sc), a = semi(d + 2, sc) - r, b = semi(d + 4, sc) - r; return BB.KEYS[mod(r + s.key, 12)] + (b === 6 ? '°' : b === 8 ? '+' : a === 3 ? 'm' : ''); };
BB.rowName = (s, t, d) => t.ch ? BB.chordName(s, d) : BB.isDrum(t) ? (d > 0 ? '+' + d : '' + d) : BB.KEYS[mod(semi(d, steps(s)) + s.key, 12)];
BB.perOct = (s, t) => BB.isDrum(t) ? 12 : (t.ch ? parent(s) : steps(s)).length;
/** The chord that sounds at this step (a step of the 7-note scale), read from the first track that plays chords. */
BB.chordAt = (s, p, step) => { for (let i = 0; i < s.tr.length; i++) { if (!s.tr[i].ch || BB.isDrum(s.tr[i]) || !p.n[i].length) continue; const L = p.n[i]; let c = L[L.length - 1]; for (const n of L) if (n.s <= step) c = n; return c.d; } return null; };
/** Does this note belong to that chord? */
BB.fits = (s, d, chord) => { const x = mod(semi(d, steps(s)), 12), sc = parent(s); return [0, 2, 4].some(k => mod(semi(chord + k, sc), 12) === x); };
/** A chord's lowest note as a step of the melody scale. */
BB.rootOf = (s, chord) => near(mod(semi(chord, parent(s)), 12), steps(s));
BB.toScale = (s, from, d) => near(semi(d, BB.SCALES[from][2]), steps(s));   // the same note after changing the scale
// ✏️ EDIT: chords that sound good one after the other: [name, chords counted from 0]
BB.PROGS = { minor: [['Hero', [0, 5, 2, 6]], ['Sad', [0, 3, 5, 4]], ['Night', [0, 6, 5, 6]], ['Two chords', [0, 5, 0, 5]], ['Going down', [0, 6, 5, 4]], ['Floating', [5, 6, 0, 2]], ['Tension', [0, 0, 3, 4]], ['Street', [0, 0, 5, 4]]],
  major: [['Happy', [0, 4, 5, 3]], ['Sunny', [0, 3, 4, 3]], ['Love', [0, 5, 3, 4]], ['Dreamy', [3, 4, 2, 5]], ['Jazzy', [1, 4, 0, 5]], ['Two chords', [0, 3, 0, 3]], ['Homesick', [5, 3, 0, 4]], ['Campfire', [0, 4, 3, 3]]] };
BB.progs = s => BB.PROGS[parent(s)[2] === 4 ? 'major' : 'minor'];
/** The note a first tap puts on an empty step: always one that fits. */
BB.autoNote = (s, pi, ti, step) => {
  const t = s.tr[ti], p = s.pt[pi], L = p.n[ti]; if (BB.isDrum(t)) return t.om === 2 ? mod(step >> 1, 8) : 0;
  const len = p.bars * 16, slot = Math.floor(step / (len >= 64 ? 16 : 8)) % 4; if (t.ch) return BB.progs(s)[0][1][slot];
  const c = BB.chordAt(s, p, step), chord = c === null ? 0 : c, root = BB.rootOf(s, chord); if (inst(t.i).group === 'Bass') return root > 4 ? root - steps(s).length : root;
  let prev = null; for (const n of L) if (n.s < step) prev = n; const from = prev ? prev.d : root, wish = from + [1, -1, 2, -2, 1, -1, -2, 2][(step * 7 + L.length * 3) % 8], n7 = steps(s).length;
  let best = from, bd = 99; for (let d = -2; d < n7 * 2; d++) { const e = Math.abs(d - wish) + (BB.fits(s, d, chord) ? 0 : 1.4) + (d === from ? .8 : 0); if (e < bd) { bd = e; best = d; } } return best;
};
BB.count = s => s.pt.reduce((a, p) => a + p.n.reduce((b, l) => b + l.length, 0), 0);
BB.seconds = s => s.ord.reduce((a, i) => a + s.pt[i].bars * 16, 0) * 15 / s.bpm;
}
