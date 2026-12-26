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
        w.lamp(-15, 11, -15); w.pad(0, 0, -21, 0, 7.6, -5.4, 1.45); w.spawn([-22, 0, -12], [16, 0, -23], [-23, 3, -19]); w.high([-22, 3, -22], [0, 7.5, -5.4]);
      });
      for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 46 + i % 5 * 9, h = 5 + i * 7 % 13; w.look(Math.cos(a) * r, -6, Math.sin(a) * r, 7 + i % 3 * 3, h + 6, 7 + i % 4 * 2, 'abcd'[i % 4]); } // far away blocks
      w.look(0, -7, 0, 190, .5, 190, 'c');
    },
  },
  clouds: {
    name: 'Cloud tops', line: 'Islands in the air. Push robots over the edge!', ico: '🪂', open: true, middle: [0, 2.6, 0],
    look: { sun: [-.5, .62, .4], sunC: '#ffdcb0', sunP: 1.95, sky: '#5f7be8', far: '#ffc9b8', up: '#c3b8ff', down: '#e8b9a8', fog: .004, clouds: 1 },
    col: { floor: '#dccdd4', a: '#ff9a8a', b: '#ffd36b', c: '#5fd0c0', d: '#a58bf5', e: '#fff8f2', g1: '#ffd36b', g2: '#ff8be0' },
    build(w) {
      w.half = [31, 31]; w.start = [0, 0, 5, 0]; w.top = 14; w.box(0, -2, 0, 17, 2, 17, 'floor', 1); w.box(0, 0, 0, 4, 1.8, 4, 'a'); w.look(0, 1.8, 0, 2, .3, 2, 'g1', 4);
      four(w, k => {
        const c = 'abcd'[k], y = k & 1 ? 2 : 1; w.box(0, y - 2, -23, 16, 2, 13, 'floor', 1); w.look(0, y - 5, -23, 9, 3, 7, c); w.stairs(0, 0, -16.5, 0, 1, 4, y * 2, 'e'); w.box(0, -.5, -12, 4, .5, 9.5, c); w.look(-2.3, 0, -12, .3, .4, 8, 'g2', 4); w.look(2.3, 0, -12, .3, .4, 8, 'g2', 4);
        w.box(-23, 2, -23, 11, 2, 11, c, 1); w.box(-23, 4, -26, 4, 2.4, 2, 'e'); w.box(-12.5, y - .5, -23, 11, .5, 3, 'e'); w.box(-23, 1.5, -13, 3, .5, 11, 'e'); w.box(5.5, y, -25.5, 2.4, 1.3, 2.4, c); w.box(-5, y, -20, 3, 1.2, 1.2, 'abcd'[(k + 1) % 4]); w.box(-6.5, 0, -6.5, 1.4, 1.2, 1.4, 'abcd'[(k + 2) % 4]);
        w.mover(-14, 1.2, -14, 3.4, .5, 3.4, 'b', 2, { k: 'lift', d: [5.5, 0, 5.5], T: 8, ph: k / 4 }); w.lamp(-13, 9.5, -10); w.pad(5.5, y, -19, -23, 4.2, -23, 1.6); w.spawn([-3, y, -26], [-23, 4, -21], [4, y, -21]); w.high([-23, 6.4, -26]);
      });
      for (let i = 0; i < 34; i++) { const a = i * 2.4, r = 44 + i % 6 * 12, y = -24 + i * 11 % 30; w.look(Math.cos(a) * r, y, Math.sin(a) * r, 8 + i % 4 * 4, 3 + i % 3 * 2, 8 + i % 3 * 4, i % 3 ? 'e' : 'abcd'[i % 4]); }
    },
  },
  works: {
    name: 'Night shift', line: 'Moving belts and heavy presses', ico: '🏭', need: 30,
    look: { own: 1, sun: [.3, .85, -.42], sunC: '#8fa8ff', sunP: .75, sky: '#141a3c', far: '#2a2f66', up: '#5a68c8', down: '#54467a', amb: 1.5, fog: .008, stars: 1, glow: 1.5 },
    col: { floor: '#7d86ad', wall: '#4b5488', a: '#ff7a5c', b: '#ffc93f', c: '#35c9b4', d: '#9a7cff', e: '#c9d2f2', k: '#5a639a', g1: '#ff9f43', g2: '#4fe3ff', g3: '#ff5ab0' },
    build(w) {
      w.half = [25, 25]; w.start = [0, 0, 5, 0]; w.top = 12; w.box(0, -1, 0, 52, 1, 52, 'floor', 1); w.box(0, 0, 0, 5, 2.2, 5, 'k'); w.box(0, 2.2, 0, 2.4, 3.4, 2.4, 'e'); w.look(0, 5.6, 0, 1.4, 1.2, 1.4, 'g1', 4);
      four(w, k => {
        const g = ['g1', 'g2', 'g3', 'g2'][k]; w.box(0, 0, -25.5, 52, 8, 1, 'wall'); w.look(0, 6.4, -24.9, 40, .3, .2, g, 4); for (const x of [-15, 0, 15]) w.look(x, 0, -24.8, .8, 8, .5, 'k');
        w.box(0, 0, -11.5, 30, .35, 4, 'k', 3, { belt: [[4.5, 0], [0, 4.5], [-4.5, 0], [0, -4.5]][k] }); w.look(0, .1, -13.7, 30, .5, .3, 'b', 2); w.look(0, .1, -9.3, 24, .5, .3, 'b', 2);
        w.mover(-6.5, .4, -11.5, 3.4, 2.4, 3.4, 'a', 2, { k: 'crush', d: [0, 4.4, 0], T: 5, ph: k / 4 }); w.box(-6.5, 7.4, -11.5, 2, 2, 2, 'e'); w.look(-6.5, 9, -11.5, 1, 4, 1, 'k');
        w.box(4, 4, -22.6, 34, .5, 4.4, 'e', 1); w.stairs(-13, 0, -22.6, -1, 0, 3.6, 8, 'c', .56, .8); w.box(-20.5, 0, -14, 2.6, 2.6, 2.6, 'd'); w.box(9, 0, -17, 3.6, 1.3, 1.3, 'b'); w.box(16, 4.5, -21, 2, 1.3, 2, 'abcd'[k]); w.look(9, 3.6, -20.5, 8, .2, .2, g, 4); w.box(-15, 0, -16.5, 1.4, 1.4, 1.4, 'a'); w.box(4.8, 0, -5.4, 2.4, 1.2, 1.2, 'abcd'[k]);
        w.pad(-3.4, 0, -20, 4, 4.8, -22.6, 1.1); w.spawn([-21, 0, -21], [20, 0, -20], [12, 4.5, -22.5]); w.high([2, 4.5, -23], [14, 4.5, -23]);
      });
    },
  },
  ice: {
    name: 'Ice hall', line: 'The floor is slippery. Slide around!', ico: '❄', need: 80,
    look: { sun: [-.4, .6, -.5], sunC: '#fff3e0', sunP: 1.9, sky: '#4aa8e8', far: '#d8f1ff', up: '#a8d4ff', down: '#a8c8e0', fog: .008, clouds: .7 },
    col: { floor: '#a9d2ec', wall: '#6fb4e8', a: '#ff8f7a', b: '#ffd36b', c: '#4fc4d8', d: '#8aa0f5', e: '#ffffff', g1: '#7de8ff', g2: '#ff9ad5' },
    build(w) {
      w.half = [27, 27]; w.start = [0, 0, 15, 0]; w.slip = .2; w.top = 16; w.box(0, -1, 0, 56, 1, 56, 'floor', 1); w.box(0, 0, 0, 9, 4, 9, 'e'); w.box(0, 4, 0, 5, 1.4, 5, 'c'); w.look(0, 5.4, 0, 1.6, 3, 1.6, 'g1', 4);
      four(w, k => {
        w.box(0, 0, -27.5, 56, 6, 1, 'wall'); w.box(0, 6, -27.5, 56, .8, 1.8, 'e'); w.stairs(0, 0, -4.5, 0, -1, 4.6, 8, 'e', .5, .7); w.box(-22, 0, -22, 9, 1.6, 9, 'e'); w.box(-23, 1.6, -23, 5, 1.6, 5, 'c'); w.look(-23, 3.2, -23, 1, 3, 1, 'g2', 4); w.box(-12, 0, -12, 4.6, 2.2, 1.2, 'd'); w.box(-14, 0, -9.6, 1.2, 1.4, 3.6, 'abcd'[k]); w.box(11, 0, -19, 5, 1.2, 1.4, 'abcd'[(k + 1) % 4]); w.box(5.5, 0, -14.5, 1.5, 3, 1.5, 'e'); w.look(5.5, 3, -14.5, .7, .9, .7, 'g1', 4);
        w.mover(-9, 0, -20, 3, .6, 3, 'b', 2, { k: 'lift', d: [-6, 4.4, 0], T: 9, ph: k / 4 }); w.lamp(-14, 10.5, -14); w.pad(14, 0, -12, 0, 5.6, 0, 1.6); w.spawn([-22, 1.6, -18.6], [22, 0, -12], [0, 0, -25]); w.high([-20, 1.6, -20], [-3, 4, -3]);
      });
      for (let i = 0; i < 24; i++) { const a = i * 2.4, r = 48 + i % 5 * 9; w.look(Math.cos(a) * r, -5, Math.sin(a) * r, 9, 9 + i * 7 % 16, 9, i % 2 ? 'e' : 'wall'); } w.look(0, -6, 0, 200, .5, 200, 'floor');
    },
  },
  kiln: {
    name: 'Hot floor', line: 'The glowing floor throws you up and hurts', ico: '🔥', need: 150,
    look: { own: 1, sun: [.35, .8, .45], sunC: '#ffc9a0', sunP: 1.15, sky: '#2a1838', far: '#6a2f3a', up: '#8a6a9c', down: '#b05a3c', amb: 1.25, fog: .007, stars: .5, glow: 1.2 },
    col: { floor: '#ff7a2a', wall: '#59405e', a: '#e8705a', b: '#ffc04a', c: '#5ab8b0', d: '#9a80d8', e: '#cdbccb', k: '#7a6480', g1: '#ffb84a', g2: '#ff6a4a' },
    build(w) {
      w.half = [26, 26]; w.start = [0, 1.4, 4, 0]; w.top = 13; w.box(0, -1, 0, 54, 1.2, 54, 'floor', 5, { hot: 1 }); w.box(0, 0, 0, 13, 1.4, 13, 'k', 1); w.box(0, 1.4, 0, 3, 2.4, 3, 'a'); w.look(0, 3.8, 0, 1.4, .8, 1.4, 'g1', 4);
      four(w, k => {
        w.box(0, 0, -26.5, 54, 7, 1, 'wall'); w.look(0, 5, -25.9, 26, .3, .2, 'g2', 4); w.box(0, .9, -11, 4, .5, 9.5, 'e'); w.box(0, 0, -20.5, 15, 1.4, 9.5, 'k', 1); w.box(-20.5, 0, -20.5, 9.5, 2.8, 9.5, 'k', 1); w.box(-11.4, .9, -21, 9, .5, 3.4, 'e'); w.box(-21, .9, -11.4, 3.4, .5, 9, 'e'); w.box(4.5, 1.4, -22, 3.4, 1.3, 1.3, 'abcd'[k]); w.box(-4.6, 1.4, -18, 1.4, 2.6, 1.4, 'abcd'[(k + 1) % 4]); w.box(-23, 2.8, -23, 3, 2, 3, 'abcd'[(k + 2) % 4]); w.box(4.6, 1.4, -4.6, 1.4, 1.3, 1.4, 'b'); w.look(-16.4, 2.8, -16.4, .8, .9, .8, 'g1', 4);
        w.mover(-11, .3, -11, 4.4, 1.3, 4.4, 'c', 2, { k: 'lift', d: [0, -1.7, 0], T: 7, ph: k / 4 }); w.lamp(-10.5, 9, -13); w.pad(5.5, 1.4, -17, -20.5, 3, -20.5, 1.5); w.spawn([-20.5, 2.8, -18.5], [-3, 1.4, -23.4], [5, 1.4, -19]); w.high([-20, 2.8, -23], [6, 1.4, -23.5]);
      });
    },
  },
  moon: {
    name: 'Low moon', line: 'You weigh less here. Jump really high!', ico: '🪐', need: 250, open: true, middle: [0, 3, 0],
    look: { own: 1, sun: [.6, .55, .35], sunC: '#fff0e0', sunP: 2.1, sky: '#070a22', far: '#1c2250', up: '#5a66a8', down: '#4a4578', amb: 1.4, fog: .003, stars: 1.3, glow: 1.3 },
    col: { floor: '#a8adc8', a: '#ff8a6a', b: '#ffd05a', c: '#4fd0c0', d: '#a088ff', e: '#e2e6f8', k: '#767c9c', g1: '#4fe3ff', g2: '#ff7ad0', blue: '#4a8af0', green: '#5ac888' },
    build(w) {
      w.g = 10.5; w.half = [32, 32]; w.start = [0, 0, 13, 0]; w.top = 20; w.low = -16; w.box(0, -3, 0, 40, 3, 40, 'floor', 1); w.box(0, 0, 0, 7, 3, 7, 'k', 1); w.box(0, 6.8, 0, 9, 1, 9, 'e', 1); w.look(0, 7.8, 0, 1.4, 1.4, 1.4, 'g1', 4);
      four(w, k => {
        w.stairs(0, 0, -3.5, 0, -1, 3.4, 6, 'e'); w.box(0, -2.6, -25, 14, 3.4, 10, 'k', 1); w.box(-13, 0, -13, 6, 1, 6, 'k'); w.box(-13, 1, -13, 3.6, 1, 3.6, 'k'); w.box(-24, 1, -24, 10, 2, 10, 'floor', 1); w.look(-24, -2, -24, 5, 3, 5, 'k'); w.box(-14.4, 2, -24.5, 10, .5, 3, 'e'); w.box(-8.3, .8, -24.5, 2.8, 1.2, 3, 'e'); w.box(-24.5, .8, -8.3, 3, 1.2, 2.8, 'e'); w.box(-24.5, 2, -14.4, 3, .5, 10, 'e'); w.box(-13, 9 + k, -4, 6, .8, 6, 'abcd'[k], 1); w.look(-13, 7.6 + k, -4, 2, 1.4, 2, 'g2', 4); w.box(11, 0, -15, 3, 1.6, 1.4, 'abcd'[(k + 1) % 4]); w.box(7, 0, -9, 1.6, 2.4, 1.6, 'abcd'[(k + 2) % 4]); w.box(4, .8, -27, 2, 1.6, 2, 'abcd'[(k + 3) % 4]);
        w.mover(6, 5, -14, 4, .5, 4, 'b', 2, { k: 'spin', r: 7, T: 26, ph: 0 }); w.pad(-4, .8, -22, 0, 7.9, -2.5, 2.4); w.pad(17, 0, -6, 13, 9 + (k + 2) % 4 + .9, 4, 2.4); w.spawn([-24, 3, -24], [4, .8, -23], [16, 0, -16]); w.high([-24, 3, -27], [-3, 7.8, -3]);
      });
      w.look(70, 26, -120, 34, 34, 34, 'blue'); w.look(66, 32, -104, 16, 12, 6, 'green'); w.look(80, 48, -108, 18, 13, 12, 'e'); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 46 + i % 6 * 10, s = 2 + i % 4 * 2; w.look(Math.cos(a) * r, -18 + i * 13 % 46, Math.sin(a) * r, s, s, s, 'k'); }
    },
  },
  clock: {
    name: 'Clockwork', line: 'Blocks that turn, walls that come and go', ico: '⚙', need: 400,
    look: { sun: [.5, .7, -.35], sunC: '#ffe9c8', sunP: 2, sky: '#2f9e9a', far: '#d8f0d0', up: '#a8d8d0', down: '#c8b890', fog: .006, clouds: .8 },
    col: { floor: '#e6dcc0', wall: '#c8914a', a: '#e8684a', b: '#ffcf4a', c: '#2f9e9a', d: '#6a7ae0', e: '#fff6e0', k: '#8a6a4a', g1: '#ffd36b', g2: '#5ff0e0' },
    build(w) {
      w.half = [26, 26]; w.start = [0, 0, 18, 0]; w.top = 15; w.box(0, -1, 0, 54, 1, 54, 'floor', 1); w.box(0, 0, 0, 7, 5.6, 7, 'k'); w.box(0, 5.6, 0, 9, .6, 9, 'e', 1); w.look(0, 6.2, 0, 1.6, 2.4, 1.6, 'g1', 4); for (let i = 0; i < 5; i++) w.mover(0, 2.6 + (i & 1) * 1.5, 0, 4, .6, 4, 'bacd'[i % 4], 2, { k: 'spin', r: 9.5, T: 20, ph: i / 5 });
      four(w, k => {
        w.box(0, 0, -26.5, 54, 6, 1, 'wall'); w.look(0, 4.4, -25.9, 34, .3, .2, k & 1 ? 'g1' : 'g2', 4); w.look(-13, 0, -25.8, 2, 6, .6, 'k'); w.look(13, 0, -25.8, 2, 6, .6, 'k'); w.box(-21, 0, -21, 9, 4, 9, 'abcd'[k]); w.stairs(-16.5, 0, -21, 1, 0, 4, 8, 'e', .5, .7); w.box(-23.5, 4, -23.5, 2, 2, 2, 'e'); w.mover(-11, -3, -13, 6, 3, 1.4, 'd', 2, { k: 'rise', d: [0, 3, 0], T: 14, ph: k / 4 }); w.mover(13, -3, -9, 1.4, 3, 6, 'a', 2, { k: 'rise', d: [0, 3, 0], T: 14, ph: k / 4 + .5 }); w.box(6, 0, -16, 3, 1.3, 1.3, 'abcd'[(k + 1) % 4]); w.box(-18, 0, -8, 2, 2, 2, 'abcd'[(k + 2) % 4]);
        w.mover(0, -.4, -13.4, 3, .7, 3, 'b', 2, { k: 'lift', d: [0, 6.6, 0], T: 11, ph: k / 4 }); w.lamp(-12, 11, -8); w.pad(-6, 0, -22, -21, 4.2, -21, 1.3); w.spawn([-19, 4, -19], [20, 0, -22], [0, 0, -23]); w.high([-20, 4, -24], [-3.6, 6.2, -3.6]);
      });
      for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 46 + i % 5 * 9; w.look(Math.cos(a) * r, -5, Math.sin(a) * r, 8, 8 + i * 5 % 14, 8, 'abcdk'[i % 5]); } w.look(0, -6, 0, 190, .5, 190, 'floor');
    },
  },
};
if (typeof module !== 'undefined') module.exports = BB;
})();
