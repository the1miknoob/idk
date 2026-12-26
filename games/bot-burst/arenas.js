'use strict';
// Bot Burst: the arenas. Each one is built by a few lines; w.turn repeats a corner four times.
// ✏️ EDIT: colors, sizes and places of blocks. box(x, y, z, wide, high, deep, color, material): x and z are the middle, y is the bottom. The start is 0, 0, 0.
(function () {
const BB = globalThis.BB = globalThis.BB || {};
const four = (w, f) => { for (let k = 0; k < 4; k++) { w.turn = k; f(k); } w.turn = 0; };
// materials: 0 block, 1 floor tiles, 2 stripes (watch out), 3 belt, 4 glowing, 5 hot
BB.ARENAS = {
  yard: {
    name: 'Sunny yard', line: 'Jump pads, a lift and lots of cover', ico: '☀',
    look: { sun: [.45, .8, .3], sunC: '#fff0d0', sunP: 2.3, sky: '#3f8df0', far: '#bfe3ff', up: '#a9c8ff', down: '#c9b7a0', fog: .0045, clouds: 1 },
    col: { floor: '#cfd8ea', wall: '#5877e8', wall2: '#4562d0', a: '#ff8563', b: '#ffc94a', c: '#2ebfa9', d: '#8f74f2', e: '#f4f6ff', g1: '#ffcf4a', g2: '#4fe3ff' },
    build(w) {
      w.start = [0, 0, 14, 0]; w.box(0, -1, 0, 54, 1, 54, 'floor', 1); w.box(0, 0, 0, 12, 2, 12, 'e', 1);
      w.mover(0, 1.6, 0, 3.4, .5, 3.4, 'b', 2, { k: 'lift', d: [0, 5.5, 0], T: 9 });
      four(w, k => {
        w.box(0, 0, -26.5, 54, 5, 1, 'wall'); w.box(0, 5, -26.5, 54, .5, 1.4, 'wall2'); w.look(0, 3.2, -25.95, 30, .25, .12, k & 1 ? 'g1' : 'g2', 4);
        w.box(-21, 0, -21, 10, 3, 10, 'abcd'[k]); w.stairs(-16, 0, -22, 1, 0, 4, 6, 'e'); w.box(-25, 3, -25, 2, 2, 2, 'e'); w.look(-21, 3, -16.3, 9, .5, .3, 'e');
        w.stairs(0, 0, -6, 0, -1, 4, 4, 'e'); w.box(0, 7, -5.4, 11, .5, 3, 'abcd'[(k + 1) % 4]); w.box(-6.2, 2, -6.2, 1.4, 5.5, 1.4, 'e'); w.look(-6.2, 7.5, -6.2, .7, .7, .7, 'g1', 4);
        w.box(-9.5, 0, -14, 3.4, 1.3, 1.2, 'abcd'[(k + 2) % 4]); w.box(-14.5, 0, -7, 1.3, 2.6, 4.4, 'abcd'[(k + 3) % 4]); w.box(9, 0, -17.5, 2, 2, 2, 'abcd'[k]); w.box(9.7, 2, -17.2, 1, 1, 1, 'e'); w.box(-21, 0, -6, 2.4, 1.2, 2.4, 'e'); w.box(6.5, 0, -11, 1.2, 1.2, 1.2, 'abcd'[(k + 1) % 4]);
        w.pad(0, 0, -21, 0, 7.6, -5.4, 1.45); w.spawn([-22, 0, -12], [16, 0, -23], [-23, 3, -19]); w.high([-22, 3, -22], [0, 7.5, -5.4]);
      });
      for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 46 + i % 5 * 9, h = 5 + i * 7 % 13; w.look(Math.cos(a) * r, -6, Math.sin(a) * r, 7 + i % 3 * 3, h + 6, 7 + i % 4 * 2, 'abcd'[i % 4]); } // far away blocks
      w.look(0, -7, 0, 190, .5, 190, 'c');
    },
  },
};
if (typeof module !== 'undefined') module.exports = BB;
})();
