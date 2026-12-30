'use strict';
/* Flipway, the sound: the music is played by the road itself, one step for every row, so it always fits your run. */
(() => {
const FW = globalThis.FW, GS = window.GS, S = FW.Sound = { music: true };
let last = -1, ac = null, wind = null;
const hz = n => 110 * Math.pow(2, n / 12), MINOR = [0, 3, 5, 7, 10, 12, 15, 17, 19], MAJOR = [0, 2, 4, 7, 9, 12, 14, 16, 19];
// ✏️ EDIT: the tune: which step of the scale is played on each of the 16 rows of a bar (. = silence), and the bass
const TUNES = ['0.2.4.2.5.4.2.1.', '4.42.4.57.75.4.2', '0247420246875420', '0..3..4.0..5..4.', '7.5.4.5.7.8.5.4.', '00.24.0245.42.0.', '0.4.7.4.8.7.4.2.', '0403050405070504'], BASS = '0..0..0.0..0.0..', CHORD = [0, 5, 3, 7];
S.reset = () => { last = -1; };
S.row = (T, q) => { // called every picture: plays the next row right on time
  const r = Math.floor(q.p) + 1; if (r <= last || !S.music || GS.muted) { if (r > last) last = r; return; } last = r; const R = T.rows[r]; if (!R) return;
  const rate = (q.boost > 0 ? FW.FEEL.boost : 1) * (q.slow > 0 ? 0.5 : 1) / R.beat, d = Math.max(0, (r - q.p) / rate), i = r % 16, bar = (r >> 4) % 4, w = R.w, sc = w === 3 || w === 7 || w === 2 ? MINOR : MAJOR, root = FW.MOOD[w].root + (q.side ? 5 : 0), ch = CHORD[bar], n = TUNES[w][i], b = BASS[i];
  if (i % 4 === 0) GS.tone(120, 0.09, 'sine', 0.13, d, 42); if (i % 2 === 1) GS.tone(5200, 0.015, 'square', 0.008, d); if (i % 8 === 4) GS.tone(900, 0.05, 'square', 0.018, d, 260);
  if (b !== '.') GS.tone(hz(root + ch - 12), R.beat * 1.3, 'triangle', 0.09, d);
  if (n !== '.' && r > 8) GS.tone(hz(root + ch + 12 + sc[+n]), R.beat * 0.9, w > 4 ? 'square' : 'triangle', w > 4 ? 0.022 : 0.05, d); };
S.wind = v => { // the rushing air: 0 is silent, 1 is fast
  if (GS.muted) v = 0; if (!ac) { if (!v) return; try { ac = new (window.AudioContext || window.webkitAudioContext)(); const n = ac.sampleRate, b = ac.createBuffer(1, n, n), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.Q.value = 0.7; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(ac.destination); s.start(); wind = { f, g }; } catch { return; } }
  if (!wind) return; if (v && ac.state === 'suspended') ac.resume().catch(() => {}); wind.g.gain.setTargetAtTime(v * 0.05, ac.currentTime, 0.12); wind.f.frequency.setTargetAtTime(300 + v * 1300, ac.currentTime, 0.12); };
let gemN = 0, gemT = 0;
S.fx = { gem() { const t = performance.now(); gemN = t - gemT < 1300 ? Math.min(gemN + 1, 9) : 0; gemT = t; GS.tone(hz(24 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21][gemN]), 0.12, 'sine', 0.13); GS.tone(hz(36 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21][gemN]), 0.08, 'sine', 0.05, 0.03); },
  jump() { GS.tone(300, 0.14, 'sine', 0.13, 0, 620); }, land() { GS.tone(150, 0.07, 'triangle', 0.13, 0, 80); }, launch() { GS.tone(220, 0.4, 'triangle', 0.14, 0, 980); GS.tone(440, 0.3, 'sine', 0.08, 0.05, 1500); }, boost() { GS.tone(180, 0.35, 'sawtooth', 0.06, 0, 720); },
  flip() { GS.tone(700, 0.22, 'sine', 0.13, 0, 240); GS.tone(240, 0.3, 'sine', 0.12, 0.2, 760); }, close() { GS.tone(1250, 0.05, 'triangle', 0.08); GS.tone(1650, 0.06, 'triangle', 0.06, 0.05); }, crash() { GS.tone(200, 0.35, 'sawtooth', 0.16, 0, 45); GS.tone(90, 0.4, 'square', 0.1, 0.02, 30); [520, 390, 610, 300].forEach((f, i) => GS.tone(f, 0.05, 'square', 0.05, 0.06 + i * 0.07)); },
  saved() { GS.tone(260, 0.2, 'sawtooth', 0.12, 0, 90); GS.tone(520, 0.25, 'sine', 0.1, 0.1, 780); }, shield() { GS.tone(523, 0.1, 'sine', 0.12); GS.tone(784, 0.16, 'sine', 0.12, 0.08); }, flag() { [659, 880].forEach((f, i) => GS.tone(f, 0.14, 'triangle', 0.12, i * 0.09)); }, won() { GS.sfx('win'); } };
})();
