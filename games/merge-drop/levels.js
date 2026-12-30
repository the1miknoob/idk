'use strict';
/* The worlds and their levels. A robot has played every level in Node: the numbers in "b" come from its games. */
const { BOMB, JOKER, ROCK, ICE } = typeof module === 'undefined' ? MD : require('./sim.js');
const make = (t, n = 1) => ({ k: 'make', t, n }), goal = (k, n = 1) => ({ k, n });

/* ✏️ EDIT: every world has a name, a ball set, one line about its rule, and numbers that change how it plays (all of them: RULES in sim.js).
   A level is { name, goals, b: [how many balls you get, two stars, three stars], …more rules }. b: 0 = no end of balls. safe: nothing can go wrong. */
const WORLDS = [
  { id: 'orchard', name: 'Orchard', set: 'fruit', rule: 'Two of the same become a bigger one', rules: {}, levels: [
    { name: 'Two make one', goals: [make(2, 2)], b: 0, safe: true, l: 140, r: 280, tiers: [0, 1], queue: [1, 1, 1, 1], tip: 'Aim and drop. Two of the same become a bigger one.' },
    { name: 'Chain reaction', goals: [goal('chain', 3)], b: 0, safe: true, l: 160, r: 260, tiers: [1, 1, 1], start: [[4, 199, 571], [3, 228, 506], [2, 190, 462]], queue: [2, 1, 1], tip: 'Drop it on the one that looks the same, and watch.' },
    { name: 'A full basket', goals: [make(5)], b: 0 },
    { name: 'Count your balls', goals: [make(6)], b: [29, 18, 15], tip: 'From here on you only get so many balls.' },
    { name: 'Twins', goals: [make(5, 2)], b: [22, 15, 11] },
    { name: 'The coconut', goals: [make(7)], b: [50, 37, 31] } ] },
  { id: 'moon', name: 'Moon park', set: 'sports', rule: 'Balls are light here. They float and bounce', rules: { g: 330, bounce: 0.52, air: 0.9985, roll: 0.992 }, levels: [
    { name: 'Light as a feather', goals: [make(3, 2)], b: 0, safe: true, l: 90, r: 330, tiers: [0, 1, 1], tip: 'On the moon balls fall slowly and jump.' },
    { name: 'Bounce around', goals: [make(5)], b: [21, 10, 7] },
    { name: 'Pins', goals: [make(5, 2)], b: [28, 18, 14], bars: [{ x: 110, y: 330 }, { x: 210, y: 270 }, { x: 310, y: 330 }, { x: 160, y: 410 }, { x: 260, y: 410 }] },
    { name: 'The thin tower', goals: [make(6)], b: [31, 17, 14], l: 100, r: 320 },
    { name: 'High points', goals: [goal('score', 260)], b: [41, 32, 29] },
    { name: 'Moon giant', goals: [make(7)], b: [58, 44, 36], bars: [{ x: 210, y: 340, len: 50, spin: 0.7 }] } ] },
  { id: 'storm', name: 'Storm boat', set: 'animals', rule: 'The boat rocks, and everything rolls along', rules: { tilt: 0.2, tiltT: 9 }, levels: [
    { name: 'All aboard', goals: [make(3, 2)], b: 0, safe: true, tilt: 0.16, tiers: [0, 1, 1], tip: 'The boat rocks. The lamp shows which way is down.' },
    { name: 'Rocking', goals: [make(5)], b: [13, 7, 4] },
    { name: 'Two rooms', goals: [make(5, 2)], b: [26, 14, 12], bars: [{ x: 210, y: 545, len: 60, a: 1.5708, r: 9 }] },
    { name: 'Big waves', goals: [make(6)], b: [30, 20, 16], tilt: 0.36, tiltT: 7 },
    { name: 'Hold on', goals: [goal('last')], b: [40, 0, 0], l: 128, r: 292, tip: 'Drop all your balls, and don\'t let it overflow.' },
    { name: 'Hurricane', goals: [make(7)], b: [46, 38, 29], tilt: 0.42, tiltT: 5.5 } ] },
  { id: 'sweets', name: 'Sweet factory', set: 'sweets', rule: 'The floor moves and takes the balls along', rules: { belt: 120, beltT: 6 }, levels: [
    { name: 'The moving floor', goals: [make(3, 2)], b: 0, safe: true, tiers: [0, 1, 1], tip: 'The floor moves. Watch where your balls go.' },
    { name: 'Rainbow', goals: [make(5)], b: [12, 7, 5], mix: [[JOKER, 0.16]], queue: [2, JOKER], tip: 'A rainbow ball merges with whatever it touches first.' },
    { name: 'The mixer', goals: [make(5, 2)], b: [20, 15, 13], bars: [{ x: 210, y: 455, len: 80, spin: 1.1, r: 9 }] },
    { name: 'Going up', goals: [make(6)], b: [23, 18, 14], lift: 170, liftT: 9, belt: 0, tip: 'This floor goes up and down.' },
    { name: 'Sorting line', goals: [goal('score', 330)], b: [40, 35, 32], belt: 170, bars: [{ x: 110, y: 400, len: 62, a: 0.35, r: 8 }, { x: 310, y: 400, len: 62, a: -0.35, r: 8 }], mix: [[JOKER, 0.06]] },
    { name: 'Rush hour', goals: [make(7)], b: [41, 28, 23], bars: [{ x: 125, y: 440, len: 58, spin: 1.3, r: 8 }, { x: 295, y: 440, len: 58, spin: -1.3, r: 8 }], mix: [[JOKER, 0.06]] } ] },
  { id: 'ice', name: 'Ice cave', set: 'monsters', rule: 'Slippery! Ice melts when something merges next to it', rules: { grip: 0.01, roll: 0.998, bounce: 0.1, air: 0.998 }, levels: [
    { name: 'Melt it', goals: [goal('thaw', 2)], b: 0, safe: true, cold: 1, l: 90, r: 330, start: [[ICE + 3, 150, 578], [ICE + 3, 270, 578]], tiers: [0, 1, 1], queue: [1, 1, 2, 2], tip: 'Merge two right next to the ice. That melts it.' },
    { name: 'Slippery', goals: [make(5)], b: [14, 9, 5] },
    { name: 'Deep freeze', goals: [goal('thaw', 3)], b: [40, 24, 17], start: [[ICE + 3, 60, 578], [ICE + 4, 150, 571], [ICE + 2, 225, 584], [ICE + 4, 300, 571], [ICE + 3, 375, 578]] },
    { name: 'Ice cubes', goals: [make(6)], b: [32, 26, 20], mix: [[ICE, 0.16]] },
    { name: 'Ski jump', goals: [make(5, 2)], b: [21, 15, 14], bars: [{ x: 95, y: 330, len: 85, a: 0.45, r: 8 }, { x: 325, y: 440, len: 85, a: -0.45, r: 8 }], mix: [[ICE, 0.08]] },
    { name: 'Ice king', goals: [make(7)], b: [49, 39, 30], mix: [[ICE, 0.12]], start: [[ICE + 4, 60, 571], [ICE + 4, 360, 571]] } ] },
  { id: 'magnet', name: 'Magnet lab', set: 'robots', rule: 'The same kinds pull each other', rules: { magnet: 1500, grip: 0.15 }, levels: [
    { name: 'Pulled together', goals: [make(4)], b: 0, safe: true, tiers: [0, 1, 1], start: [[2, 60, 584], [2, 360, 584]], tip: 'Look: the same kinds pull each other.' },
    { name: 'Attraction', goals: [make(6)], b: [24, 17, 12] },
    { name: 'Long chain', goals: [goal('chain', 4)], b: [40, 26, 14] },
    { name: 'Through the wall', goals: [make(6)], b: [21, 13, 9], bars: [{ x: 210, y: 520, len: 85, a: 1.5708, r: 9 }] },
    { name: 'Pin field', goals: [make(6, 2)], b: [45, 36, 29], bars: [{ x: 80, y: 420 }, { x: 165, y: 350 }, { x: 255, y: 350 }, { x: 340, y: 420 }, { x: 210, y: 470 }] },
    { name: 'Super magnet', goals: [make(8)], b: [63, 56, 48], magnet: 2300 } ] },
  { id: 'mine', name: 'Gem mine', set: 'gems', rule: 'Rocks never merge. Bombs break them, and so do merges next to them', rules: { hp: 2 }, levels: [
    { name: 'First blast', goals: [goal('rocks', 3)], b: 0, safe: true, l: 110, r: 310, start: [[ROCK, 150, 587], [ROCK, 210, 587], [ROCK, 270, 587]], queue: [BOMB, 1, 1, BOMB], mix: [[BOMB, 0.3]], tiers: [1, 1, 1], tip: 'Drop the bomb on the rocks. It clears rocks and small balls.' },
    { name: 'Crack them', goals: [goal('rocks', 3)], b: [49, 19, 13], hp: 1, start: [[ROCK, 70, 587], [ROCK, 160, 587], [ROCK, 260, 587], [ROCK, 350, 587]], tip: 'No bombs here. A merge right next to a rock breaks it, too.' },
    { name: 'Rock slide', goals: [goal('rocks', 9)], b: [27, 21, 16], mix: [[BOMB, 0.17]], start: [[ROCK, 60, 587], [ROCK, 120, 587], [ROCK, 180, 587], [ROCK, 240, 587], [ROCK, 300, 587], [ROCK, 360, 587], [ROCK, 90, 540], [ROCK, 210, 540], [ROCK, 330, 540]] },
    { name: 'Stony ground', goals: [make(6)], b: [38, 24, 18], mix: [[ROCK, 0.1], [BOMB, 0.1]] },
    { name: 'Long shift', goals: [goal('last')], b: [46, 0, 0], l: 112, r: 308, mix: [[ROCK, 0.2], [BOMB, 0.12]] },
    { name: 'The treasure', goals: [make(6), goal('rocks', 4)], b: [62, 50, 41], mix: [[ROCK, 0.1], [BOMB, 0.09]] } ] },
  { id: 'hole', name: 'Black hole', set: 'space', rule: 'It swallows what comes close. Only the four biggest are safe', rules: { g: 1100, bounce: 0.25, hole: { x: 210, y: 300, r: 24, pull: 2600, reach: 150 } }, levels: [
    { name: 'Feed it', goals: [goal('feed', 4)], b: 0, safe: true, hole: { x: 210, y: 330, r: 30, pull: 3600, reach: 210 }, tip: 'The hole is hungry. Drop some balls right into it.' },
    { name: 'Keep away', goals: [make(5)], b: [21, 13, 7], hole: { x: 320, y: 330, r: 24, pull: 2600, reach: 150 } },
    { name: 'On the move', goals: [make(6)], b: [40, 30, 21], hole: { x: 210, y: 290, r: 24, pull: 2600, reach: 140, move: 130, T: 12 } },
    { name: 'Snack time', goals: [goal('feed', 8), make(5)], b: [50, 43, 36], hole: { x: 210, y: 320, r: 26, pull: 2800, reach: 150, move: 90, T: 9 } },
    { name: 'Space storm', goals: [make(6)], b: [34, 25, 22], tilt: 0.3, tiltT: 8, hole: { x: 210, y: 300, r: 24, pull: 2400, reach: 130 } },
    { name: 'The last giant', goals: [make(8)], b: [86, 76, 59], magnet: 900, hole: { x: 210, y: 250, r: 24, pull: 2400, reach: 120, move: 140, T: 14 }, mix: [[JOKER, 0.05]] } ] },
];
/* what a level hands to the rules */
const rulesFor = (w, l) => { const { name, b, tip, ...more } = l; return { ...w.rules, ...more, balls: b ? b[0] : 0 }; };
const starsFor = (l, used) => !l.b || !l.b[1] ? 3 : used <= l.b[2] ? 3 : used <= l.b[1] ? 2 : 1;
/* A world without an end, and the daily drop: another world every day, the same balls for everybody */
const EXTRA = { orchard: {}, moon: {}, storm: {}, sweets: { mix: [[JOKER, 0.05]] }, ice: { mix: [[ICE, 0.08]] }, magnet: {}, mine: { mix: [[ROCK, 0.08], [BOMB, 0.08]] }, hole: { hole: { x: 210, y: 290, r: 24, pull: 2600, reach: 140, move: 130, T: 12 } } };
const endlessRules = w => ({ ...w.rules, ...EXTRA[w.id] });
const DAILY_BALLS = 40;   // ✏️ EDIT
function dailyFor(key) { const [y, m, d] = key.split('-').map(Number), n = Math.floor(Date.UTC(y, m - 1, d) / 864e5), w = WORLDS[((n % WORLDS.length) + WORLDS.length) % WORLDS.length]; return { world: w, seed: Math.imul(n, 2654435761) | 0, rules: { ...endlessRules(w), balls: DAILY_BALLS, goals: [] } }; }
if (typeof module !== 'undefined') module.exports = { WORLDS, rulesFor, starsFor, endlessRules, dailyFor, DAILY_BALLS };
