'use strict';
const CHAPTERS = ['First light'];
const LEVELS = [
  { id: 'lamp', ch: 0, name: 'Turn on the lamp', text: 'Pull a wire from the switch to the lamp. Then press the switch.', why: 'Current flows from the switch to the lamp.', in: 'switch', out: 'lamp', wide: 14, parts: [], f: a => a, n: [0, 0], guide: 1, auto: 1, sol: 'lamp = switch', hints: ['Start at the dot on the right of the switch.'] },
  { id: 'xor', ch: 0, name: 'Light on the stairs', text: 'Two switches, one lamp. The lamp is on when the switches are different.', why: 'x', in: 'A B', out: 'lamp', parts: ['not', 'and', 'or'], f: (a, b) => a ^ b, n: [4, 6], sol: 'lamp = and(or(A,B), not(and(A,B)))', hints: ['x'] },
];
if (typeof module !== 'undefined') module.exports = { LEVELS, CHAPTERS };
