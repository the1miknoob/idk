'use strict';
// Plug Dash, everything you hear: short sounds and a quiet little tune for every world.
const Sound = (() => {
  // ✏️ EDIT: the tunes. Numbers are steps of the scale, . is a pause. bpm = how fast, root = how high
  const SCALE = [0, 2, 4, 7, 9], MOOD = { garden: [104, 262, '0.2.4.2.5.4.2...', '0...0.3.2...3...'], workshop: [112, 220, '0.0.3.2.4.3.2.1.', '0.0.2.2.3.3.1.1.'], freezer: [88, 294, '4...7...6...5.3.', '0.......3.......'], disco: [120, 196, '0..3..5.4..2..3.', '0.0.0.0.3.3.2.2.'], cellar: [84, 165, '0.....2...3.....', '0.......1.......'] };
  let m = MOOD.garden, step = 0, wait = 0, on = false, bar = 0;
  const hz = (root, n) => root * Math.pow(2, (Math.floor(n / 5) * 12 + SCALE[(n % 5 + 5) % 5]) / 12), t = (...a) => GS.tone(...a);
  const want = () => window.Game ? Game.save.opt.music : true;
  function beat(len) {
    const i = step % 16; if (!i) bar = (bar + 1) % 8; const a = m[2][i], b = m[3][i]; step++;
    if (b !== '.') t(hz(m[1] / 2, +b), len * 1.8, 'triangle', .045); if (a !== '.' && bar > 1) t(hz(m[1], +a + (bar === 5 || bar === 7 ? 2 : 0)), len * 1.4, bar > 4 ? 'square' : 'sine', bar > 4 ? .011 : .035);
    if (m === MOOD.disco) { if (i % 4 === 0) t(110, .09, 'sine', .08, 0, 45); if (i % 4 === 2) t(5200, .03, 'square', .006); }
  }
  const S = {
    jump: k => t(330 * k, .11, 'square', .03, 0, 620 * k), land: () => t(130, .05, 'triangle', .05, 0, 80), dash: () => { t(760, .16, 'sawtooth', .035, 0, 170); t(1500, .08, 'sine', .03, 0, 500); }, spring: () => t(210, .24, 'triangle', .11, 0, 880), stomp: () => { t(300, .09, 'square', .05, 0, 120); t(620, .1, 'sine', .06, .05, 900); },
    crate: () => { t(150, .12, 'sawtooth', .07, 0, 50); t(90, .16, 'square', .05, .03, 40); }, fill: () => { t(880, .07, 'sine', .07); t(1320, .1, 'sine', .07, .06); }, key: () => [660, 880, 1175].forEach((f, i) => t(f, .1, 'triangle', .08, i * .07)), gem: () => [784, 988, 1175, 1568].forEach((f, i) => t(f, .14, 'sine', .09, i * .07)),
    cp: () => { t(523, .1, 'triangle', .09); t(784, .16, 'triangle', .09, .09); }, portal: () => { t(300, .14, 'sine', .08, 0, 1100); t(1100, .14, 'sine', .05, .08, 400); }, flip: k => t(260 * k, .22, 'sine', .09, 0, 620 * k), bump: () => t(170, .04, 'square', .03), crumble: () => t(105, .12, 'sawtooth', .03, 0, 70),
    plug: () => { t(90, .3, 'sawtooth', .09, 0, 40); t(700, .1, 'square', .05); t(1050, .16, 'square', .05, .1); }, win: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => t(f, .2, 'triangle', .1, .18 + i * .08)); t(60, .5, 'sawtooth', .04, .05, 120); }, die: () => { t(420, .1, 'square', .055, 0, 200); t(200, .22, 'triangle', .09, .07, 60); }, spawn: () => t(300, .12, 'sine', .06, 0, 700), spark: k => t(hz(784, k), .07, 'sine', .055)
  };
  return {
    play(n, k = 1) { S[n](k); }, theme(n) { m = MOOD[n] || MOOD.garden; step = 0; wait = 0; }, go() { on = true; }, hush() { on = false; },
    // in levels with beat blocks the tune follows the blocks: they swap on the first beat of a bar
    tick(L, s) { if (!L.hasBeat) return; const u = L.beat / 8; if (s.t % L.beat === 0) { t(700, .06, 'square', .03, 0, 900); } else if (s.t % L.beat === Math.round(u * 6) || s.t % L.beat === Math.round(u * 7)) t(520, .03, 'square', .018); if (want() && Math.floor(s.t / u) !== Math.floor((s.t - 1) / u)) { step = Math.floor(s.t / u); beat(u / 120); } },
    music(dt, L) { if (!on || !want() || L.hasBeat) return; const len = 60 / m[0] / 4 * 2; wait -= dt; if (wait <= 0) { wait += len; if (wait < -len) wait = 0; beat(len); } }
  };
})();
