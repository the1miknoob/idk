/* goals.js: what to do next, what every step opens, and research. */
'use strict';
const GOALS = (() => {
  const { K } = typeof DATA !== 'undefined' ? DATA : require('./data.js');
  // ✏️ EDIT: the goals. need = {thing: how many}, kinds and recipes = what opens when this goal starts,
  // big = a project that uses things from the yard's store, power = make this much power
  const list = [
    { t: 'First ore', need: { 1: 5 }, kinds: [K.BELT, K.DRILL], tip: 'Dig ore and bring it to the yard.' },
    { t: 'Hot plates', need: { 9: 10 }, kinds: [K.SMELT], recipes: [1, 2], tip: 'Put a smelter right on the belt.' },
    { t: 'Full speed', need: { 9: 50 }, tip: 'More drills next to the belt dig more.' },
    { t: 'Red metal', need: { 10: 20 }, tip: 'Copper is on the right side of the yard.' },
    { t: 'Gears', need: { 14: 10 }, kinds: [K.MAKER], recipes: [6], tip: 'Place a maker. Drag a belt from the smelter to it, and one from it to the yard.' },
    { t: 'Share it', need: { 14: 40, 9: 100 }, kinds: [K.SPLIT], tip: 'Drag out of the middle of a belt to split it.' },
    { t: 'Round things', need: { 16: 20 }, recipes: [8], tip: 'A maker needs gears and iron plates for wheels.' },
    { t: 'Bricks', need: { 11: 30 }, recipes: [3], tip: 'Stone is on the left. Smelters make bricks from it.' },
    { t: 'The wagon', big: 'wagon', need: { 16: 40, 14: 30, 11: 30, 10: 50 }, tip: 'Bring all parts to the yard. Watch it grow!' },
    { t: 'Wire', need: { 15: 60 }, recipes: [7], tip: 'One copper plate makes two pieces of wire.' },
    { t: 'Little brains', need: { 17: 20 }, recipes: [9], tip: 'A chip needs 3 wires and an iron plate.' },
    { t: 'Black gold', need: { 3: 40 }, tip: 'Coal is above the yard.' },
    { t: 'Steel', need: { 13: 20 }, recipes: [5], tip: 'Iron plates and coal in one smelter make steel.' },
    { t: 'Power on', power: 20, need: {}, kinds: [K.BURNER], tip: 'Bring coal to a burner. Power needs no cables.' },
    { t: 'Engines', need: { 19: 10 }, kinds: [K.BUILDER], recipes: [15], tip: 'A builder needs steel, gears and wire.' },
    { t: 'Shells', need: { 21: 40 }, recipes: [10], tip: 'Steel and coal in a maker.' },
    { t: 'Armor', need: { 22: 20 }, recipes: [16], tip: 'Steel and bricks in a builder.' },
    { t: 'The tank', big: 'tank', need: { 22: 30, 19: 15, 21: 50, 16: 40 }, tip: 'The second big project. All parts to the yard!' },
    { t: 'Clear as glass', need: { 12: 40 }, recipes: [4], tip: 'Sand is far up on the right. Smelters make glass.' },
    { t: 'Oil', need: { 8: 40 }, kinds: [K.PUMP], tip: 'A pump brings it up. Look left, below the yard.' },
    { t: 'Plastic', need: { 18: 40 }, kinds: [K.MIXER], recipes: [11], tip: 'Oil and coal in a mixer.' },
    { t: 'Computers', need: { 25: 10 }, recipes: [18], tip: 'Chips, plastic and glass in a builder.' },
    { t: 'Rocket fuel', need: { 23: 40 }, recipes: [13], tip: 'Oil and water in a mixer.' },
    { t: 'Rocket skin', need: { 24: 20 }, recipes: [17], tip: 'Steel, glass and plastic in a builder.' },
    { t: 'The rocket', big: 'rocket', need: { 24: 40, 19: 20, 23: 80, 25: 15 }, tip: 'Three, two, one …' },
    { t: 'Batteries', need: { 20: 30 }, recipes: [12], tip: 'Copper, steel and water in a mixer.' },
    { t: 'Robot muscles', need: { 27: 15 }, recipes: [19], tip: 'Wire, plastic and batteries in a builder.' },
    { t: 'Green glow', need: { 26: 10 }, recipes: [14], tip: 'Uranium and steel in a mixer. It is far down on the right.' },
    { t: 'Big power', power: 600, need: {}, kinds: [K.REACTOR], tip: 'Bring power rods and water to a reactor.' },
    { t: 'Power cores', need: { 28: 10 }, recipes: [20], tip: 'Rods, computers and armor in a builder.' },
    { t: 'The robot dino', big: 'dino', need: { 27: 40, 22: 60, 25: 30, 28: 15, 19: 30 }, tip: 'Something crazy to finish with. It will walk!' },
  ];
  // after the last goal: bigger and bigger orders, for ever
  const all = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28];
  const at = i => {
    if (i < list.length) return list[i];
    const n = i - list.length, a = all[(n * 7 + 3) % 20], b = all[(n * 11 + 9) % 20], c = all[(n * 3 + 15) % 20], size = 100 + n * 25, need = {};
    for (const q of [a, b, c]) need[q] = Math.round(size / (q > 18 ? 3 : 1) / 5) * 5;
    return { t: 'Big order ' + (n + 1), big: 'order', need, tip: 'The yard wants more and more. How far do you get?' };
  };
  // ✏️ EDIT: research. from = the goal it shows up at, cost = things from the yard's store, up = [what gets faster, step]
  const research = [
    { id: 'tunnel', name: 'Tunnels', line: 'Belts go below other things.', cost: { 9: 30, 14: 10 }, kinds: [K.TIN], from: 4 },
    { id: 'drill1', name: 'Better drills', line: 'All drills dig 1.5 times as fast.', cost: { 14: 30, 9: 60 }, up: ['drill', 1], from: 5 },
    { id: 'belt1', name: 'Faster belts', line: 'All belts move 1.5 times as fast.', cost: { 14: 40, 16: 10 }, up: ['belt', 1], from: 6 },
    { id: 'box', name: 'Boxes', line: 'Keep 200 things for later.', cost: { 9: 40, 16: 10 }, kinds: [K.BOX, K.BIN], from: 6 },
    { id: 'filter', name: 'Filters', line: 'Sort things that ride on one belt.', cost: { 14: 30, 10: 40 }, kinds: [K.FILTER], from: 7 },
    { id: 'smelt1', name: 'Hotter fire', line: 'All smelters work 1.5 times as fast.', cost: { 11: 40, 14: 30 }, up: ['smelt', 1], from: 8 },
    { id: 'maker1', name: 'Quick hands', line: 'Makers, mixers and builders work 1.5 times as fast.', cost: { 15: 60, 16: 30 }, up: ['maker', 1], from: 10 },
    { id: 'wheel', name: 'Water wheels', line: 'Free power on every lake.', cost: { 16: 30, 13: 15 }, kinds: [K.WHEEL], from: 13 },
    { id: 'belt2', name: 'Double belts', line: 'All belts move twice as fast.', cost: { 13: 40, 17: 30 }, up: ['belt', 2], from: 14 },
    { id: 'bigdrill', name: 'Big drills', line: 'One big drill digs like three small ones.', cost: { 13: 40, 19: 10 }, kinds: [K.BIGDRILL], from: 15 },
    { id: 'drill2', name: 'Diamond drills', line: 'All drills dig twice as fast.', cost: { 19: 15, 17: 40 }, up: ['drill', 2], from: 16 },
    { id: 'steam', name: 'Steam engines', line: 'Coal and water make 100 power.', cost: { 19: 15, 11: 60, 10: 80 }, kinds: [K.STEAM, K.PUMP], from: 16 },
    { id: 'drone', name: 'Drone pads', line: 'Drones fly things over everything.', cost: { 19: 15, 17: 40, 15: 80 }, kinds: [K.DRONE], from: 17 },
    { id: 'smelt2', name: 'White fire', line: 'All smelters work twice as fast.', cost: { 13: 60, 12: 30 }, up: ['smelt', 2], from: 19 },
    { id: 'solar', name: 'Sun panels', line: 'A little free power anywhere.', cost: { 12: 40, 17: 40 }, kinds: [K.SOLAR], from: 19 },
    { id: 'maker2', name: 'Robot hands', line: 'Makers, mixers and builders work twice as fast.', cost: { 18: 50, 25: 10 }, up: ['maker', 2], from: 22 },
    { id: 'belt3', name: 'Magnet belts', line: 'All belts move 2.5 times as fast.', cost: { 18: 60, 19: 30 }, up: ['belt', 3], from: 23 },
    { id: 'drill3', name: 'Laser drills', line: 'All drills dig 2.5 times as fast.', cost: { 25: 20, 20: 30 }, up: ['drill', 3], from: 26 },
    { id: 'smelt3', name: 'Plasma fire', line: 'All smelters work 2.5 times as fast.', cost: { 20: 30, 23: 60 }, up: ['smelt', 3], from: 26 },
    { id: 'maker3', name: 'Lightning hands', line: 'Makers, mixers and builders work 2.5 times as fast.', cost: { 27: 20, 25: 20 }, up: ['maker', 3], from: 27 },
  ];
  return { list, at, research };
})();
if (typeof module !== 'undefined') module.exports = GOALS;
