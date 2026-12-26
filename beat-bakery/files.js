'use strict';
// What a step really plays (rolls, chords, little runs), and making files: WAV (sound) and MIDI (notes for other music programs). Runs in Node too.
{
const BB = globalThis.BB = globalThis.BB || {};
/** How much later this step comes with swing, in steps. (66 is the classic shuffle.) */
BB.late = (s, step) => step & 1 ? s.swing / 200 : 0;
/** Everything a track plays in this step: [{ at: when (in steps, from this step), keys, len (in steps), v: 1 to 3, d }] */
BB.hits = (s, pi, ti, step) => {
  const t = s.tr[ti], out = []; for (const n of s.pt[pi].n[ti]) {
    if (n.s > step) break; const chord = t.ch && t.ar && !BB.isDrum(t); if (n.s < step && !(chord && t.ar > 1 && step < n.s + n.l)) continue;
    const keys = BB.keysOf(s, t, n);
    if (chord && t.ar > 1) {   // one chord note after the other
      const slow = t.ar === 5, i = slow ? (step - n.s) >> 1 : step - n.s; if (slow && (step - n.s) & 1) continue;
      const K = [...keys, keys[0] + 12], N = K.length, at = t.ar === 3 ? N - 1 - i % N : t.ar === 4 ? Math.abs((i + N - 1) % (2 * N - 2) - (N - 1)) : t.ar === 6 ? [0, 2, 1, 2, N - 1, 2, 1, 2][i % 8] : i % N;
      out.push({ at: 0, keys: [K[Math.min(at, N - 1)]], len: slow ? 1.9 : .95, v: n.v, d: n.d }); continue;
    }
    if (chord) { keys.forEach((k, i) => out.push({ at: i * .16, keys: [k], len: n.l - i * .16, v: n.v, d: n.d })); continue; }
    for (let i = 0; i < n.r; i++) out.push({ at: i / n.r, keys, len: n.r > 1 ? 1 / n.r : n.l, v: n.v, d: n.d, roll: i });
  }
  return out;
};

// ---- WAV: 44 bytes that say what it is, then the numbers ----
BB.wav = (chs, rate) => {
  const n = chs[0].length, c = chs.length, out = new DataView(new ArrayBuffer(44 + n * c * 2)), text = (at, s) => { for (let i = 0; i < 4; i++) out.setUint8(at + i, s.charCodeAt(i)); };
  text(0, 'RIFF'); out.setUint32(4, 36 + n * c * 2, true); text(8, 'WAVE'); text(12, 'fmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, c, true); out.setUint32(24, rate, true); out.setUint32(28, rate * c * 2, true); out.setUint16(32, c * 2, true); out.setUint16(34, 16, true); text(36, 'data'); out.setUint32(40, n * c * 2, true);
  const a = new Int16Array(out.buffer, 44); let k = 0; for (let i = 0; i < n; i++) for (let j = 0; j < c; j++) { const x = chs[j][i]; a[k++] = x >= 1 ? 32767 : x <= -1 ? -32767 : Math.round(x * 32767); }
  return new Uint8Array(out.buffer);
};

// ---- MIDI ----
const PROG = { b808: 38, sub: 38, round: 39, pluckb: 38, acid: 38, growl: 87, finger: 33, funkb: 36, rubber: 39, wobb: 87, epiano: 4, piano: 0, organ: 16, bell: 14, box: 10, marimba: 12, vibes: 11, kalimba: 108, steel: 114, clav: 7, pad: 89, strings: 48, choir: 52, glasspad: 92, night: 95, guitar: 24, harp: 46, zither: 107, muted: 28, pluck: 84, stab: 62, game: 80, trilead: 79, sawlead: 81, bigsaws: 90, flute: 73, whistle: 78, brass: 61, violin: 40, talk: 85, softlead: 82 };
const DRUM = { kick: 36, thump: 36, boom: 35, dusty: 36, hard: 36, gamekick: 35, snare: 38, fat: 38, tight: 40, dustysnare: 38, rim: 37, brush: 38, clap: 39, bigclap: 39, snap: 39, gamesnare: 40, hat: 42, tick: 44, openhat: 46, shaker: 82, tamb: 54, ride: 51, crash: 49, tomhi: 50, tomlo: 45, conga: 63, bongo: 60, cowbell: 56, wood: 76, clave: 75, triangle: 81, agogo: 67 };
const vlq = n => { const b = [n & 127]; while (n >>= 7) b.unshift(n & 127 | 128); return b; };   // (how MIDI writes big numbers)
const str = s => [...new TextEncoder().encode(s)];
const chunk = (id, b) => [...str(id), b.length >>> 24 & 255, b.length >> 16 & 255, b.length >> 8 & 255, b.length & 255, ...b];
BB.midi = (s, order = s.ord) => {
  const TICK = 24, usq = Math.round(6e7 / s.bpm), tracks = [], name = t => t.i >= 240 ? 'Own sound' : BB.INST[t.i].name;   // 24 ticks for one step, 96 for a beat
  const total = order.reduce((a, i) => a + s.pt[i].bars * 16, 0) * TICK;
  const make = (ev, title) => { ev.sort((a, b) => a.t - b.t || a.on - b.on); const b = [0, 0xff, 3, ...vlq(str(title).length), ...str(title)]; let at = 0; for (const e of ev) { b.push(...vlq(e.t - at), ...e.b); at = e.t; } b.push(...vlq(Math.max(0, total - at)), 0xff, 0x2f, 0); return chunk('MTrk', b); };
  tracks.push(make([{ t: 0, on: 0, b: [0xff, 0x51, 3, usq >> 16 & 255, usq >> 8 & 255, usq & 255] }, { t: 0, on: 0, b: [0xff, 0x58, 4, 4, 2, 24, 8] }], s.name));
  let ch = 0; s.tr.forEach((t, ti) => {
    const drum = BB.isDrum(t), c = drum ? 9 : ch; if (!drum) { ch++; if (ch === 9) ch++; }
    const it = t.i >= 240 ? { id: 'own' } : BB.INST[t.i], ev = drum ? [] : [{ t: 0, on: 0, b: [0xc0 | c, PROG[it.id] || 0] }, { t: 0, on: 0, b: [0xb0 | c, 7, Math.round(t.vol * 1.27)] }]; let at = 0; const ends = {};
    for (const pi of order) { const len = s.pt[pi].bars * 16; for (let st = 0; st < len; st++) for (const h of BB.hits(s, pi, ti, st)) for (const k of h.keys) {
      const key = Math.max(0, Math.min(127, drum ? DRUM[it.id] || 60 + ti : k)), a = Math.round((at + st + BB.late(s, st) + h.at) * TICK), b = Math.max(a + 2, Math.min(total, Math.round(a + (drum ? .5 : h.len) * TICK)));
      const old = ends[key]; if (old && old.t > a) old.t = a;   // the same key can't be down twice
      const off = { t: b, on: 0, b: [0x80 | c, key, 0] }; ends[key] = off; ev.push({ t: a, on: 1, b: [0x90 | c, key, [0, 54, 92, 122][h.v]] }, off);
    } at += len; }
    tracks.push(make(ev, name(t)));
  });
  return Uint8Array.from([...chunk('MThd', [0, 1, tracks.length >> 8, tracks.length & 255, 0, TICK * 4]), ...tracks.flat()]);
};
}
