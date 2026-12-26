/* data.js: everything you can make and build. Used by the page and by the tests in Node. */
'use strict';
const DATA = (() => {
  // [name, how it is called in a sentence, color, darker color]
  const ITEMS = [null,
    ['Iron ore', 'iron ore', '#8fa9cc', '#5c7596'], ['Copper ore', 'copper ore', '#e58b4c', '#a9582a'],
    ['Coal', 'coal', '#4d5466', '#2b303d'], ['Stone', 'stone', '#b9b0a3', '#81796d'],
    ['Sand', 'sand', '#efd890', '#bfa257'], ['Uranium', 'uranium', '#86dd5a', '#4b962c'],
    ['Water', 'water', '#55b9f3', '#2b7eb8'], ['Oil', 'oil', '#6a5590', '#3f3160'],
    ['Iron plate', 'iron plates', '#cbd8e6', '#8598ae'], ['Copper plate', 'copper plates', '#f5a56c', '#bb6732'],
    ['Brick', 'bricks', '#d8674f', '#983e2d'], ['Glass', 'glass', '#c2eef5', '#76b8c8'],
    ['Steel', 'steel', '#7f90ae', '#4a5872'], ['Gear', 'gears', '#f4c44d', '#b4831b'],
    ['Wire', 'wire', '#ea7638', '#a4481a'], ['Wheel', 'wheels', '#545d70', '#2c323f'],
    ['Chip', 'chips', '#3fc07c', '#1e7c4b'], ['Plastic', 'plastic', '#f5a9d2', '#b9649a'],
    ['Engine', 'engines', '#e65f5f', '#9c3131'], ['Battery', 'batteries', '#55cbbc', '#278a7e'],
    ['Shell', 'shells', '#dcb64e', '#8f7020'], ['Armor', 'armor', '#92a35f', '#5a6735'],
    ['Rocket fuel', 'rocket fuel', '#ff9145', '#c05512'], ['Hull part', 'hull parts', '#eef2f7', '#a3adbe'],
    ['Computer', 'computers', '#6293f3', '#3159ad'], ['Power rod', 'power rods', '#b0f573', '#5fae2a'],
    ['Robot muscle', 'robot muscles', '#f26d93', '#b03a5c'], ['Power core', 'power cores', '#b991ff', '#7550c4'],
  ].map(a => a && { name: a[0], many: a[1], c: a[2], d: a[3] });

  const K = { BELT: 1, SPLIT: 2, FILTER: 3, TIN: 4, TOUT: 5, CROSS: 6, DRILL: 10, SMELT: 11, MAKER: 12, BOX: 13, BIN: 14, PUMP: 15,
    MIXER: 16, BUILDER: 17, BIGDRILL: 18, BURNER: 20, WHEEL: 21, SOLAR: 22, STEAM: 23, REACTOR: 24, DRONE: 25, TURRET: 26, HUB: 30, SOURCE: 31, SINK: 32 };

  // ✏️ EDIT: what every part is called, does and needs. s = size, power = what it eats, gives = power it makes, mine = things a second per ore block
  const KIND = [];
  const kind = (k, s, name, line, more) => { KIND[k] = Object.assign({ k, s, name, line }, more); };
  kind(K.BELT, 1, 'Belt', 'Carries things. Drag to draw.');
  kind(K.SPLIT, 1, 'Splitter', 'Shares what comes in between all ways out.');
  kind(K.FILTER, 1, 'Filter', 'Your chosen thing goes straight on, the rest goes to the sides.');
  kind(K.TIN, 1, 'Tunnel', 'Drag up to 7 blocks: goes below everything.');
  kind(K.TOUT, 1, 'Tunnel exit', 'Things come up here.');
  kind(K.CROSS, 1, 'Crossing', 'Two belts cross here without mixing.');
  kind(K.DRILL, 2, 'Drill', 'Digs up the ore below it.', { on: [1, 2, 3, 4, 5, 6], dry: 'ore', mine: .25, up: 'drill', makes: 1 });
  kind(K.SMELT, 2, 'Smelter', 'Melts ore into plates.', { up: 'smelt', makes: 1, auto: 1 });
  kind(K.MAKER, 2, 'Maker', 'Makes parts. You choose which.', { up: 'maker', makes: 1 });
  kind(K.BOX, 2, 'Box', 'Keeps up to 200 of one thing.', { makes: 1 });
  kind(K.BIN, 1, 'Bin', 'Makes things go away.');
  kind(K.PUMP, 2, 'Pump', 'Pumps water or oil.', { on: [7, 8], dry: 'wet', wet: 1, mine: .5, power: 4, up: 'drill', makes: 1 });
  kind(K.MIXER, 2, 'Mixer', 'Mixes plastic, batteries and fuel.', { power: 8, up: 'maker', makes: 1 });
  kind(K.BUILDER, 3, 'Builder', 'Builds big parts from up to 3 things.', { power: 15, up: 'maker', makes: 1 });
  kind(K.BIGDRILL, 3, 'Big drill', 'Digs three times as fast.', { on: [1, 2, 3, 4, 5, 6], dry: 'ore', mine: .3334, power: 10, up: 'drill', makes: 1 });
  kind(K.BURNER, 2, 'Burner', 'Burns coal, gives 20 power.', { gives: 20, fuel: 21 });
  kind(K.WHEEL, 2, 'Water wheel', 'Gives 6 power. Goes on water.', { on: [7], dry: 'lake', wet: 1, gives: 6 });
  kind(K.SOLAR, 2, 'Sun panel', 'Gives 4 power, needs nothing.', { gives: 4 });
  kind(K.STEAM, 3, 'Steam engine', 'Coal and water, gives 100 power.', { gives: 100, fuel: 22 });
  kind(K.REACTOR, 3, 'Reactor', 'Power rods and water, gives 600 power.', { gives: 600, fuel: 23 });
  kind(K.DRONE, 2, 'Drone pad', 'A drone flies things to another pad.', { power: 5, makes: 1 });
  kind(K.TURRET, 2, 'Turret', 'Shoots robots. Feed it shells.');
  kind(K.HUB, 4, 'Yard', 'Bring everything here.');
  kind(K.SOURCE, 2, 'Supply', 'Gives you things.', { makes: 1 });
  kind(K.SINK, 2, 'Truck', 'Wants things.');

  // ✏️ EDIT: recipes. [who makes it, [[thing, how many], …], what comes out, how many, seconds]
  const RECIPES = [null,
    [K.SMELT, [[1, 1]], 9, 1, 1], [K.SMELT, [[2, 1]], 10, 1, 1], [K.SMELT, [[4, 2]], 11, 1, 2], [K.SMELT, [[5, 2]], 12, 1, 2],
    [K.SMELT, [[9, 2], [3, 1]], 13, 1, 4],
    [K.MAKER, [[9, 2]], 14, 1, 2], [K.MAKER, [[10, 1]], 15, 2, 1], [K.MAKER, [[14, 1], [9, 1]], 16, 1, 2],
    [K.MAKER, [[15, 3], [9, 1]], 17, 1, 3], [K.MAKER, [[13, 1], [3, 1]], 21, 2, 2],
    [K.MIXER, [[8, 2], [3, 1]], 18, 2, 2], [K.MIXER, [[10, 1], [13, 1], [7, 2]], 20, 1, 3], [K.MIXER, [[8, 2], [7, 1]], 23, 1, 2],
    [K.MIXER, [[6, 2], [13, 1]], 26, 1, 4],
    [K.BUILDER, [[13, 1], [14, 2], [15, 2]], 19, 1, 4], [K.BUILDER, [[13, 2], [11, 2]], 22, 1, 3],
    [K.BUILDER, [[13, 2], [12, 2], [18, 1]], 24, 1, 4], [K.BUILDER, [[17, 2], [18, 1], [12, 1]], 25, 1, 4],
    [K.BUILDER, [[15, 4], [18, 2], [20, 1]], 27, 1, 4], [K.BUILDER, [[26, 1], [25, 1], [22, 2]], 28, 1, 6],
    [K.BURNER, [[3, 1]], 0, 0, 4], [K.STEAM, [[3, 1], [7, 2]], 0, 0, 3], [K.REACTOR, [[26, 1], [7, 10]], 0, 0, 20],
  ].map((a, id) => a && { id, by: a[0], in: a[1], out: a[2], n: a[3], time: a[4],
    slot: ITEMS.map((_, i) => a[1].findIndex(q => q[0] === i) + 1), cap: a[1].map(q => q[1] * 2 + 2) });
  const AUTO = [];            // a smelter picks its recipe by what comes in
  RECIPES.forEach(r => r && r.by === K.SMELT && r.in.forEach(q => { AUTO[q[0]] = AUTO[q[0]] || r.id; }));
  const madeBy = ITEMS.map((_, i) => RECIPES.find(r => r && r.out === i) || null);
  return { ITEMS, K, KIND, RECIPES, AUTO, madeBy };
})();
if (typeof module !== 'undefined') module.exports = DATA;
