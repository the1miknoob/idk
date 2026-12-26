'use strict';
// ✏️ EDIT: all levels. maps: see world.js · tools: the blocks you get · sense: what Bix can feel · par: so many commands for three stars
const CHAPTERS = [
  { name: 'First steps', theme: 'meadow', line: 'Commands, one after the other', levels: [
    { id: 'a1', name: 'Hello, Bix', maps: ['>..F'], tools: ['move'], par: 3, text: 'This is Bix. Tap `move` until Bix gets to the flag, then press Run.', hints: ['How many tiles are between Bix and the flag? Count the flag too.', 'You need `move` three times.'], sol: 'move();move();move();' },
  ] },
];
if (typeof module !== 'undefined') module.exports = CHAPTERS;
