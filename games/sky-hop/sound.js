'use strict';
// Sky Hop, everything you hear: soft little sounds and a quiet tune for every world
const Sound = (() => {
  const t = (...a) => GS.tone(...a), S5 = [0, 2, 4, 7, 9], hz = (root, n) => root * Math.pow(2, (Math.floor(n / 5) * 12 + S5[(n % 5 + 5) % 5]) / 12);
  // ✏️ EDIT: the tunes: [beats a minute, how high, melody, bass]. Numbers are steps of the scale, . is a pause
  const TUNE = [[104, 262, '0.2.4...5.4.2...', '0...3...2...3...'], [96, 220, '4...3.2.0...2.3.', '0.......3...2...'], [76, 294, '4...7...6...5.3.', '0.......3.......'], [84, 196, '0.....2.....3.1.', '0.......0...1...'], [122, 175, '0.0.3.2.4.3.2.1.', '0.0.2.2.3.3.1.1.'], [70, 330, '7.......5...6...', '0.......4.......']];
  let m = TUNE[0], i = 0, wait = 0, bar = 0; const up = () => Rules.EV && 1;
  const S = {
    hop: k => t(300 * k, .1, 'sine', .07, 0, 520 * k), swim: () => t(210, .14, 'sine', .08, 0, 330), gate: n => t(hz(523, n % 8), .09, 'triangle', .06), gem: n => t(hz(784, n % 6), .07, 'sine', .06), star: () => [784, 988, 1319].forEach((f, k) => t(f, .13, 'triangle', .09, k * .07)),
    crash: () => { t(190, .22, 'triangle', .14, 0, 60); t(90, .2, 'square', .035, .02, 45); }, bump: () => { t(330, .1, 'square', .04, 0, 130); t(660, .12, 'triangle', .07, .06); }, bounce: () => t(160, .13, 'sine', .11, 0, 420), flip: () => { t(320, .2, 'sine', .08, 0, 760); t(760, .16, 'sine', .05, .1, 380); },
    spark: () => { [523, 784, 1047, 1568].forEach((f, k) => t(f, .12, 'square', .03, k * .05)); t(120, .3, 'sawtooth', .05, .1, 50); }, warn: () => t(620, .07, 'square', .022, 0, 560), shoot: () => t(240, .16, 'sawtooth', .035, 0, 90), boss: () => [196, 185, 175, 131].forEach((f, k) => t(f, .24, 'triangle', .11, k * .16)),
    world: () => [392, 523, 659, 784].forEach((f, k) => t(f, .2, 'sine', .08, k * .09)), win: () => [523, 659, 784, 1047, 1319].forEach((f, k) => t(f, .2, 'triangle', .1, k * .09)), buy: () => [659, 880, 1175].forEach((f, k) => t(f, .12, 'triangle', .09, k * .08)),
  };
  return { play: (n, k = 1) => S[n](k), theme(w) { if (m !== TUNE[w]) { m = TUNE[w]; i = 0; bar = 0; } }, music(dt, on) {
    if (!on || GS.muted) return; wait -= dt; if (wait > 0) return; const len = 30 / m[0] * (m[0] < 90 ? .9 : 1); wait = Math.max(0, wait + len); const k = i++ % 16; if (!k) bar = (bar + 1) % 8;
    if (m[3][k] !== '.') t(hz(m[1] / 2, +m[3][k]), len * 2, 'triangle', .035); if (m[2][k] !== '.' && bar > 1) t(hz(m[1], +m[2][k] + (bar > 5 ? 2 : 0)), len * 1.5, 'sine', .028); } };
})();
