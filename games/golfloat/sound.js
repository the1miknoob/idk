/* Golfloat: every sound is made here, live, from tones and soft noise. */
'use strict';
(function () {
let ac = null, noise = null, roll = null, last = {};
const on = () => !GS.muted, wake = () => { if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); const n = ac.sampleRate, b = noise = ac.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; } catch (e) { return false; } if (ac.state === 'suspended') ac.resume(); return true; };
addEventListener('pointerup', wake, { passive: true }); addEventListener('keydown', wake);
function hiss(f, q, vol, len, type = 'bandpass', to = f) { if (!ac || !on() || ac.state !== 'running') return; const t = ac.currentTime, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(40, to), t + len); b.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b); b.connect(g); g.connect(ac.destination); s.start(t, Math.random() * .5); s.stop(t + len + .02); }
const tone = (...a) => GS.tone(...a);
// ✏️ EDIT: how rolling sounds on each ground: pitch of the noise, how sharp, how loud
const GROUND = [[420, .8, .05], [1500, .5, .12], [2600, 5, .03], [900, .5, .08], [500, 1, .05], [300, 2, .06], [240, 2, .08], [900, 2, .07], [320, 3, .08], [700, 1.5, .06], [900, 2, .06]];
function rolling(v, mat) { // called for every picture: v is the speed on the ground, 0 = silent
  if (!ac || !noise) return; if (!roll) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = 'bandpass'; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(ac.destination); s.start(); roll = { b, g }; }
  const G = GROUND[mat] || GROUND[0], k = Math.min(1, v / 9), t = ac.currentTime; roll.b.frequency.setTargetAtTime(G[0] * (.7 + k * .9), t, .04); roll.b.Q.value = G[1]; roll.g.gain.setTargetAtTime(on() && v > .08 ? G[2] * Math.sqrt(k) * 1.5 : 0, t, .03); }
const once = (k, ms) => { const n = performance.now(); if (n - (last[k] || 0) < ms) return false; last[k] = n; return true; };
const NOTES = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];
const S = {
  hit(p) { hiss(1800, 1.2, .1 + p * .16, .05); tone(210 + p * 120, .07, 'triangle', .1 + p * .06, 0, 130); },
  wall(v) { if (!once('w', 45)) return; const k = Math.min(1, v / 8); hiss(1100, 2, .05 + k * .14, .05); tone(330 + k * 90, .06, 'triangle', .03 + k * .08, 0, 220); },
  bump(v) { if (!once('b', 60)) return; tone(300, .16, 'square', .05, 0, 760); tone(900, .1, 'sine', .07, .02, 1300); },
  land(v) { const k = Math.min(1, v / 8); hiss(300, .8, .06 + k * .16, .08, 'lowpass', 120); }, tramp() { tone(180, .22, 'sine', .14, 0, 620); }, spring() { tone(240, .25, 'triangle', .13, 0, 980); }, squeeze() { tone(700, .12, 'square', .05, 0, 300); },
  rim(v) { if (once('r', 50)) { tone(1250, .05, 'triangle', .06); hiss(2400, 3, .06, .03); } }, in() { [0, .07, .13, .18].forEach((d, i) => tone(760 - i * 90, .05, 'triangle', .09, d)); },
  splash() { hiss(900, .6, .3, .45, 'bandpass', 250); hiss(2600, .8, .1, .5); tone(340, .2, 'sine', .08, .05, 120); }, out() { tone(420, .3, 'triangle', .09, 0, 170); hiss(260, .7, .15, .12, 'lowpass'); }, crate(v) { hiss(700, .8, .3, .14); tone(170, .1, 'square', .06, 0, 90); },
  key() { tone(660, .09, 'square', .05); tone(990, .16, 'square', .05, .09); }, port() { tone(300, .22, 'sine', .11, 0, 1500); tone(1500, .2, 'sine', .06, .12, 500); }, load() { hiss(400, 1, .16, .2); tone(120, .5, 'triangle', .08, .1, 330); }, boom() { hiss(500, .5, .42, .4, 'lowpass', 70); tone(110, .3, 'sine', .18, 0, 45); },
  loop() { tone(320, .6, 'sine', .06, 0, 900); }, round() { tone(784, .08, 'triangle', .07); tone(1175, .16, 'triangle', .08, .08); }, drop() { tone(500, .3, 'triangle', .07, 0, 160); }, suck() { hiss(500, 2, .2, .35, 'bandpass', 2200); }, pop() { tone(420, .09, 'sine', .14, 0, 900); hiss(1500, 1, .1, .06); }, boost() { if (once('bo', 90)) tone(500, .12, 'sawtooth', .025, 0, 900); },
  win(best) { const L = best > 2 ? [0, 2, 4, 5, 7, 8] : best > 1 ? [0, 2, 3, 5] : best > 0 ? [0, 2, 3] : [2, 1]; L.forEach((n, i) => { tone(NOTES[n], .22, 'triangle', .1, i * .1); tone(NOTES[n] / 2, .25, 'sine', .06, i * .1); }); if (best > 0) { const d = L.length * .1; for (const n of [0, 2, 3, 5]) tone(NOTES[n], .7, 'triangle', .05, d); } },
  cheer(n) { for (let i = 0; i < n; i++) { const f = 420 + Math.random() * 380, d = .1 + Math.random() * .5; tone(f, .28, 'sawtooth', .012, d, f * 1.5); } hiss(1700, .7, .07, 1.1); }, aww() { for (const f of [392, 330]) tone(f, .5, 'triangle', .04, .15, f * .72); } };
window.GFS = { ev(n, v, o) { if (S[n] && on()) S[n](v, o); }, rolling };
})();
