'use strict';
// Orefront: every unit, building, upgrade and power with its numbers. sim.js plays by them, art.js draws them.
// ✏️ EDIT: this is the file to play with. cost = ore · secs = seconds to make · hp = health · sh = shield · v = tiles a second ·
//          eye = how far it sees · reach = how far it shoots (tiles) · dmg = damage of one shot · gap = pause between shots (20 = one second)
{
const OF = globalThis.OF = globalThis.OF || {};

// How much of its damage a shot does to:  troops, light vehicles, heavy vehicles, buildings, aircraft
const HIT = OF.HIT = {
  bullet: [1, .7, .28, .2, .6],
  shell:  [.45, 1, 1, .7, 0],
  rocket: [.35, .9, 1.3, .6, 1.2],
  blast:  [1, .8, .5, 1.3, 0],
  beam:   [.7, 1, .95, .6, .9],
  arc:    [1.25, .9, .6, .35, .6],
  flak:   [0, 0, 0, 0, 1],
  bomb:   [1, 1, .85, 1.6, 0],
};
const GROUND = 0, HOVER = 1, GIANT = 2, AIR = 3;   // how something gets around: hover also crosses water, giants step over everything but buildings

// air: 0 = can't shoot up, 1 = shoots at both, 2 = only shoots up.  tur = has a turret that turns by itself.  fly = speed of the shot (none = hits at once)
const UNITS = {
  // ---- Anvil: people, steel and big guns -------------------------------------------------
  truck:  { side: 0, at: 'factory', name: 'Ore truck', cost: 600, secs: 8, hp: 560, armor: 1, v: 1.9, turn: .16, eye: 5, r: .42, load: 200, line: 'Digs ore and brings it home. More trucks, more tanks.' },
  rifle:  { side: 0, at: 'barracks', name: 'Rifle squad', cost: 120, secs: 4, hp: 220, armor: 0, v: 1.6, turn: .5, eye: 6.5, r: .33, men: 4, w: { k: 'bullet', fx: 'bullet', dmg: 9, gap: 8, reach: 4.6, air: 1 }, line: 'Cheap and quick to make. Good against troops.' },
  rocket: { side: 0, at: 'barracks', name: 'Rocket squad', cost: 240, secs: 6, hp: 170, armor: 0, v: 1.45, turn: .5, eye: 6.5, r: .33, men: 3, w: { k: 'rocket', fx: 'rocket', dmg: 46, gap: 44, reach: 5.4, air: 1, fly: .42 }, line: 'Hits tanks and aircraft hard. Weak against troops.' },
  engi:   { side: 0, at: 'barracks', name: 'Engineer', cost: 350, secs: 7, hp: 130, armor: 0, v: 1.6, turn: .5, eye: 6, r: .3, men: 1, take: 1, line: 'Takes over a building: pumps, towers, even enemy factories.' },
  scout:  { side: 0, at: 'factory', name: 'Fox', cost: 260, secs: 5, hp: 250, armor: 1, v: 3.6, turn: .22, tur: .3, eye: 9.5, r: .36, w: { k: 'bullet', fx: 'bullet', dmg: 7, gap: 5, reach: 4.4, air: 1 }, line: 'Fast car that sees far. Chases troops and trucks.' },
  tank:   { side: 0, at: 'factory', name: 'Badger', cost: 600, secs: 9, hp: 560, armor: 2, v: 1.9, turn: .12, tur: .14, eye: 7, r: .44, w: { k: 'shell', fx: 'shell', dmg: 48, gap: 34, reach: 5.2, air: 0, fly: .8 }, line: 'The tank for every day. Good against vehicles.' },
  aa:     { side: 0, at: 'factory', name: 'Skywatch', cost: 450, secs: 7, hp: 360, armor: 1, v: 2.2, turn: .16, tur: .3, eye: 8.5, r: .42, w: { k: 'flak', fx: 'flak', dmg: 17, gap: 8, reach: 8, air: 2, spl: 1 }, line: 'Shoots aircraft out of the sky. Only aims up.' },
  mlrs:   { side: 0, at: 'factory', needs: 'radar', name: 'Hailstorm', cost: 800, secs: 11, hp: 260, armor: 1, v: 1.7, turn: .13, tur: .12, eye: 7, r: .44, w: { k: 'blast', fx: 'hail', dmg: 30, gap: 104, reach: 8, min: 2, air: 0, spl: 1.1, fly: .4, n: 6, miss: 1.1, lob: 1 }, line: 'Six rockets at once. Great against groups, but breaks easily.' },
  mender: { side: 0, at: 'factory', needs: 'radar', name: 'Wrench', cost: 500, secs: 8, hp: 320, armor: 1, v: 2, turn: .16, eye: 6, r: .42, heal: { hp: 9, r: 3.6 }, line: 'Repairs everything of yours near it.' },
  arty:   { side: 0, at: 'factory', needs: 'lab', name: 'Longshot', cost: 950, secs: 13, hp: 270, armor: 1, v: 1.2, turn: .1, tur: .06, eye: 6, r: .46, w: { k: 'blast', fx: 'lob', dmg: 150, gap: 118, reach: 13, min: 4, air: 0, spl: 1.5, fly: .36, miss: .9, lob: 1 }, line: 'Shoots very far. Needs friends in front who see the enemy.' },
  heavy:  { side: 0, at: 'factory', needs: 'lab', name: 'Rhino', cost: 1250, secs: 16, hp: 1350, armor: 2, v: 1.25, turn: .08, tur: .1, eye: 7, r: .56, w: { k: 'shell', fx: 'shell', dmg: 56, gap: 36, reach: 5.6, air: 0, fly: .8, n: 2 }, line: 'Two guns and very thick armor. Slow.' },
  heli:   { side: 0, at: 'airfield', name: 'Dragonfly', cost: 850, secs: 11, hp: 330, armor: 4, cls: AIR, v: 3.2, turn: .2, eye: 8, r: .5, w: { k: 'rocket', fx: 'rocket', dmg: 27, gap: 36, reach: 4.8, air: 0, fly: .5, n: 2 }, line: 'Flies over everything and hunts tanks.' },
  bomber: { side: 0, at: 'airfield', needs: 'lab', name: 'Thunderhead', cost: 1300, secs: 15, hp: 380, armor: 4, cls: AIR, v: 4.6, turn: .09, eye: 7, r: .6, bomb: 1, w: { k: 'bomb', fx: 'bomb', dmg: 330, gap: 20, reach: .7, air: 0, spl: 2, fly: .1 }, line: 'One huge bomb, then it flies home to load again.' },
  walker: { side: 0, at: 'factory', needs: 'lab', one: 1, name: 'Stomper', cost: 3000, secs: 36, hp: 4600, armor: 2, cls: GIANT, v: .95, turn: .05, tur: .06, eye: 9, r: .95, w: { k: 'shell', fx: 'big', dmg: 190, gap: 42, reach: 7, air: 0, spl: 1.2, fly: .7 }, line: 'The giant. Walks over cliffs, trees and water. Afraid of aircraft.' },
  // ---- Prism: machines of glass and light -------------------------------------------------
  sipper: { side: 1, at: 'factory', name: 'Sipper', cost: 550, secs: 7, hp: 260, sh: 200, armor: 1, cls: HOVER, v: 2.3, turn: .3, eye: 5, r: .4, load: 160, line: 'Collects ore. Floats over water, carries a little less.' },
  spark:  { side: 1, at: 'barracks', name: 'Sparks', cost: 110, secs: 3.5, hp: 95, sh: 85, armor: 0, v: 2.1, turn: .6, eye: 6, r: .32, men: 3, w: { k: 'bullet', fx: 'zap', dmg: 9, gap: 6, reach: 3, air: 1 }, line: 'Three quick little bots. Strong up close against troops.' },
  lance:  { side: 1, at: 'barracks', name: 'Lancers', cost: 260, secs: 6, hp: 90, sh: 95, armor: 0, v: 1.6, turn: .5, eye: 6.5, r: .33, men: 2, w: { k: 'rocket', fx: 'lance', dmg: 50, gap: 46, reach: 5.6, air: 1 }, line: 'Long light spears against tanks and aircraft.' },
  hack:   { side: 1, at: 'barracks', name: 'Whisper', cost: 350, secs: 7, hp: 70, sh: 80, armor: 0, v: 1.9, turn: .5, eye: 6, r: .3, men: 1, take: 1, line: 'Talks a building into joining you.' },
  glint:  { side: 1, at: 'factory', name: 'Glint', cost: 250, secs: 5, hp: 120, sh: 110, armor: 1, cls: HOVER, v: 4.2, turn: .3, tur: .4, eye: 9.5, r: .34, w: { k: 'bullet', fx: 'zap', dmg: 7, gap: 5, reach: 4, air: 1 }, line: 'The fastest thing on the map. Sees far, crosses water.' },
  facet:  { side: 1, at: 'factory', name: 'Facet', cost: 620, secs: 9, hp: 300, sh: 240, armor: 2, cls: HOVER, v: 2.3, turn: .25, tur: .2, eye: 7, r: .43, w: { k: 'beam', fx: 'beam', dmg: 37, gap: 27, reach: 5, air: 0 }, line: 'A floating tank. Pull it back and its shield grows again.' },
  flare:  { side: 1, at: 'factory', name: 'Flare', cost: 450, secs: 7, hp: 190, sh: 180, armor: 1, cls: HOVER, v: 2.4, turn: .3, tur: .3, eye: 8.5, r: .4, w: { k: 'flak', fx: 'flare', dmg: 34, gap: 16, reach: 8, air: 2, spl: .9 }, line: 'Burns aircraft with hot light. Only aims up.' },
  arc:    { side: 1, at: 'factory', needs: 'radar', name: 'Tangle', cost: 800, secs: 11, hp: 240, sh: 220, armor: 1, cls: HOVER, v: 1.9, turn: .2, tur: .3, eye: 7, r: .42, w: { k: 'arc', fx: 'arc', dmg: 38, gap: 30, reach: 5, air: 1, chain: 4 }, line: 'Its lightning jumps from one enemy to the next.' },
  halo:   { side: 1, at: 'factory', needs: 'radar', name: 'Halo', cost: 500, secs: 8, hp: 180, sh: 220, armor: 1, cls: HOVER, v: 2.1, turn: .2, eye: 6, r: .42, heal: { sh: 9, r: 3.8 }, line: 'Fills up the shields of your units near it, even in a fight.' },
  shard:  { side: 1, at: 'factory', needs: 'lab', name: 'Shatter', cost: 950, secs: 13, hp: 140, sh: 140, armor: 1, cls: HOVER, v: 1.4, turn: .1, tur: .08, eye: 6, r: .44, w: { k: 'blast', fx: 'crystal', dmg: 125, gap: 112, reach: 12, min: 4, air: 0, spl: 1.8, fly: .4, miss: .8, lob: 1 }, line: 'Throws crystals very far. They burst into splinters.' },
  slab:   { side: 1, at: 'factory', needs: 'lab', name: 'Slab', cost: 1200, secs: 16, hp: 640, sh: 600, armor: 2, cls: HOVER, v: 1.5, turn: .12, tur: .12, eye: 7, r: .56, w: { k: 'beam', fx: 'burn', dmg: 5.4, gap: 4, reach: 5.4, air: 0, ramp: 3 }, line: 'Its beam gets hotter the longer it stays on one enemy.' },
  wasp:   { side: 1, at: 'airfield', name: 'Wasp', cost: 650, secs: 9, hp: 130, sh: 130, armor: 4, cls: AIR, v: 4, turn: .25, eye: 8, r: .44, w: { k: 'beam', fx: 'zap', dmg: 12, gap: 8, reach: 3.8, air: 1 }, line: 'A fighter: hits ground units and other aircraft.' },
  comet:  { side: 1, at: 'airfield', needs: 'lab', name: 'Comet', cost: 1250, secs: 15, hp: 180, sh: 190, armor: 4, cls: AIR, v: 5, turn: .1, eye: 7, r: .56, bomb: 1, w: { k: 'bomb', fx: 'comet', dmg: 280, gap: 20, reach: .7, air: 0, spl: 2.4, fly: .1 }, line: 'Drops a ball of light, then goes home to charge.' },
  legs:   { side: 1, at: 'factory', needs: 'lab', one: 1, name: 'Longlegs', cost: 3000, secs: 36, hp: 1950, sh: 1950, armor: 2, cls: GIANT, v: 1.15, turn: .07, tur: .08, eye: 9, r: .95, w: { k: 'beam', fx: 'sweep', dmg: 62, gap: 16, reach: 7.2, air: 0, spl: 1.1 }, line: 'The giant on four glass legs. Steps over cliffs and water. Afraid of aircraft.' },
};
const TROOPS = ['engi', 'hack'];

// Buildings. Both sides have the same kinds, but with their own names, looks and numbers. pow = power it makes (+) or needs (-). near = how far around it you can build.
const HOUSES = {
  hq:       { names: ['Command post', 'Heart'], bw: 3, bh: 3, cost: 2500, secs: 40, hp: 3400, pow: 30, eye: 8, near: 8, lines: ['The middle of your base. You can build around it.', 'The middle of your base. You can build around it.'] },
  power:    { names: ['Power plant', 'Sunstone'], bw: 2, bh: 2, cost: 300, secs: 7, hp: 760, pow: 100, eye: 5, near: 4, lines: ['Makes power. Without enough of it everything gets slow.', 'Makes power. You can build further out around it.'] },
  refinery: { names: ['Refinery', 'Well'], bw: 3, bh: 2, cost: 1200, secs: 13, hp: 1150, pow: -20, eye: 6, near: 5, needs: 'power', free: ['truck', 'sipper'], lines: ['Trucks bring ore here. Comes with one truck.', 'Sippers bring ore here. Comes with one.'] },
  barracks: { names: ['Barracks', 'Nest'], bw: 2, bh: 2, cost: 400, secs: 9, hp: 850, pow: -15, eye: 6, near: 4, needs: 'power', lines: ['Trains troops and engineers.', 'Wakes up small bots.'] },
  factory:  { names: ['Tank factory', 'Forge'], bw: 3, bh: 2, cost: 1000, secs: 13, hp: 1350, pow: -30, eye: 6, near: 4, needs: 'refinery', lines: ['Builds trucks, tanks and bigger things.', 'Builds everything that floats.'] },
  turret:   { names: ['Gun tower', 'Needle'], bw: 1, bh: 1, cost: 400, secs: 7, hp: 650, pow: -10, eye: 7.5, near: 2, needs: 'barracks', lines: ['Guards your base against everything on the ground.', 'A light beam that guards your base.'],
              ws: [{ k: 'shell', fx: 'shell', dmg: 44, gap: 26, reach: 6.6, air: 0, fly: .8 }, { k: 'beam', fx: 'beam', dmg: 33, gap: 20, reach: 6.4, air: 0 }], tur: .16 },
  flak:     { names: ['Flak tower', 'Thorn'], bw: 1, bh: 1, cost: 400, secs: 7, hp: 600, pow: -10, eye: 8.5, near: 2, needs: 'barracks', lines: ['Guards your base against aircraft.', 'Guards your base against aircraft.'],
              ws: [{ k: 'flak', fx: 'flak', dmg: 20, gap: 8, reach: 9, air: 2, spl: 1 }, { k: 'flak', fx: 'flare', dmg: 40, gap: 16, reach: 9, air: 2, spl: .9 }], tur: .25 },
  radar:    { names: ['Radar', 'Eye'], bw: 2, bh: 2, cost: 700, secs: 11, hp: 720, pow: -30, eye: 11, near: 4, needs: 'factory', lines: ['Opens better units and your first special powers.', 'Opens better units and your first special powers.'] },
  airfield: { names: ['Airfield', 'Sky ring'], bw: 3, bh: 2, cost: 900, secs: 12, hp: 950, pow: -30, eye: 7, near: 4, needs: 'radar', lines: ['Builds aircraft and loads their bombs.', 'Builds aircraft and charges their bombs.'] },
  lab:      { names: ['Lab', 'Mind'], bw: 2, bh: 2, cost: 1500, secs: 18, hp: 900, pow: -40, eye: 6, near: 4, needs: 'radar', lines: ['Opens the biggest units, upgrades and the strongest power.', 'Opens the biggest units, upgrades and the strongest power.'] },
  cannon:   { names: ['Fort gun', 'Burner'], bw: 2, bh: 2, cost: 1200, secs: 15, hp: 1300, pow: -30, eye: 9, near: 2, needs: 'lab', lines: ['A very big gun for your base. Shoots far.', 'A hot beam that melts even giants.'],
              ws: [{ k: 'blast', fx: 'lob', dmg: 150, gap: 76, reach: 11, min: 2.5, air: 0, spl: 1.5, fly: .42, miss: .5, lob: 1 }, { k: 'beam', fx: 'burn', dmg: 9, gap: 4, reach: 8.4, air: 0, ramp: 3 }], tur: .07 },
  outpost:  { names: ['Outpost', 'Seed'], bw: 2, bh: 2, cost: 500, secs: 10, hp: 850, pow: 0, eye: 8, near: 8, needs: 'refinery', far: 1, lines: ['Goes anywhere you can see right now. Then build around it.', 'Goes anywhere you can see right now. Then build around it.'] },
};
// These belong to nobody until an engineer takes them
const WILD = {
  pump:     { name: 'Ore pump', bw: 2, bh: 2, cost: 800, secs: 1, hp: 900, pow: 0, eye: 5, near: 3, income: 9, line: 'Gives ore all the time to whoever owns it. Send an engineer.' },
  tower:    { name: 'Watchtower', bw: 1, bh: 1, cost: 300, secs: 1, hp: 500, pow: 0, eye: 12, near: 0, tall: 1, line: 'Whoever owns it sees far. Send an engineer.' },
};

// One list with everything; the rules use the number of a type, everything else its key ('tank', 'factory0')
const T = OF.T = [], I = OF.I = {};
const put = (key, o) => { o.key = key; o.id = T.length; I[key] = o.id; if (o.w) o.w = { spl: 0, min: 0, fly: 0, ...o.w }; T.push(o); };
for (const k in UNITS) put(k, { cls: GROUND, sh: 0, armor: 0, role: k, ...UNITS[k] });
for (const k in HOUSES) for (const side of [0, 1]) {
  const h = HOUSES[k], o = { ...h, b: 1, role: k, side, armor: 3, name: h.names[side], line: h.lines[side], cls: GROUND, sh: 0, r: (h.bw + h.bh) / 4 };
  if (h.ws) o.w = h.ws[side]; if (h.free) o.free = h.free[side];
  if (side) { o.sh = Math.round(h.hp * .35); o.hp = Math.round(h.hp * .62); if (k === 'power') o.near = 8; }   // Prism buildings are thinner, but have a shield
  put(k + side, o);
}
for (const k in WILD) put(k, { ...WILD[k], b: 1, role: k, side: -1, armor: 3, cls: GROUND, sh: 0, r: (WILD[k].bw + WILD[k].bh) / 4 });

// What the lab can find out. m = what changes (dmg, arm, v, load, sh: times this; reach: plus this; wait: ticks until shields grow back)
OF.UPS = [
  { key: 'plates', side: 0, name: 'Thicker plates', cost: 900, secs: 28, line: 'Everything takes 15% less damage', m: { arm: 1.18 }, ic: '🛡' },
  { key: 'shells', side: 0, name: 'Hotter shells', cost: 900, secs: 28, line: 'All shots hit 15% harder', m: { dmg: 1.15 }, ic: '🔥' },
  { key: 'beds', side: 0, name: 'Bigger beds', cost: 600, secs: 20, line: 'Trucks carry 30% more', m: { load: 1.3 }, ic: '📦' },
  { key: 'engine', side: 0, name: 'Better engines', cost: 700, secs: 24, line: 'Everything moves 12% faster', m: { v: 1.12 }, ic: '⚙' },
  { key: 'barrels', side: 0, name: 'Longer barrels', cost: 800, secs: 26, line: 'All guns reach a bit further', m: { reach: .7 }, ic: '🎯' },
  { key: 'deep', side: 1, name: 'Deep shields', cost: 900, secs: 28, line: 'Shields hold 30% more', m: { sh: 1.3 }, ic: '🛡' },
  { key: 'bright', side: 1, name: 'Brighter beams', cost: 900, secs: 28, line: 'All shots hit 15% harder', m: { dmg: 1.15 }, ic: '🔥' },
  { key: 'greedy', side: 1, name: 'Greedy sippers', cost: 600, secs: 20, line: 'Sippers carry 30% more', m: { load: 1.3 }, ic: '📦' },
  { key: 'glide', side: 1, name: 'Smooth glide', cost: 700, secs: 24, line: 'Everything moves 12% faster', m: { v: 1.12 }, ic: '💨' },
  { key: 'quick', side: 1, name: 'Quick charge', cost: 800, secs: 26, line: 'Shields start growing back much sooner', m: { wait: 45 }, ic: '⚡' },
];
// Special powers: wait = seconds until you can use it again, r = size
OF.POWERS = {
  scan:   { side: -1, name: 'Scan', needs: 'radar', wait: 40, r: 8, ic: '📡', line: 'Shows a part of the map for 10 seconds' },
  fix:    { side: 0, name: 'Repair drop', needs: 'radar', wait: 90, r: 4, ic: '🧰', line: 'Repairs everything of yours in a circle' },
  strike: { side: 0, name: 'Air strike', needs: 'lab', wait: 140, r: 2.4, ic: '✈', line: 'Five bombs in a row' },
  blink:  { side: 1, name: 'Jump', needs: 'radar', wait: 90, r: 2.5, ic: '💫', line: 'Your selected units jump to a place you can see' },
  ray:    { side: 1, name: 'Sunbeam', needs: 'lab', wait: 140, r: 2.2, ic: '☀', line: 'A beam from the sky burns for 5 seconds' },
};
OF.SIDES = [
  { name: 'Anvil', line: 'Thick armor and big guns. Slow, but hard to stop.', truck: 'truck' },
  { name: 'Prism', line: 'Fast, floats over water, and its shields grow back.', truck: 'sipper' },
];
OF.HOUSES = Object.keys(HOUSES); OF.UNITS = Object.keys(UNITS); OF.TAKERS = TROOPS;
// What a weapon is good at, for the info texts
OF.goodAt = t => { if (!t.w) return []; const h = HIT[t.w.k], out = []; if (t.w.air === 2) return ['aircraft']; if (h[0] >= .9) out.push('troops'); if (Math.max(h[1], h[2]) >= .95) out.push('vehicles'); if (h[3] >= 1) out.push('buildings'); if (t.w.air && h[4] >= .85) out.push('aircraft'); return out; };
if (typeof module !== 'undefined') module.exports = OF;
}
