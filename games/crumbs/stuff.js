'use strict';
/* Crumbs, part 1: what the little blocks can be made of, and what happens when two of them meet.
   ✏️ EDIT: this file is made for changing things. Change a number, reload the page, see what happens.
   (The order of the materials is saved in people's worlds: put new ones at the END of the list.) */
const Stuff = (() => {
  const AIR = 0, SOLID = 1, POWDER = 2, LIQUID = 3, GAS = 4, FLAME = 5, BUG = 6;      // how something moves
  const MATS = [], ID = {};
  const add = (key, name, kind, color, say, more) => { ID[key] = MATS.length; MATS.push({ key, name, kind, color, say, id: MATS.length, ...more }); };
  /* What the settings mean:
     d      how heavy (heavy things sink into lighter liquids)        go     how easily it slides or flows, 0 to 1
     reach  how far a liquid runs sideways in one step                top    how fast it can fall
     k      how well heat travels through it, 0 to 1                  hold   how much warmth it can store
     born   its temperature when it appears (°C)                      hot / cold  [temperature, what it turns into]
     melts  temperature where it melts (meltsTo: into melted …)       fuel   [catches fire 0 to 1, how long it burns, what's left, flame °C, lights by itself at °C]
     boom   [size, grows with amount, most blocks at once]            tough  how much of an explosion it takes to break it, rub: into what
     acid   how fast acid eats it (0 = never)                         press  the pressure that breaks it
     wire   1 = electricity runs through it, 2 = a machine that uses electricity         tab  where its key is, lock: 1 = you have to make it first */
  add('air', 'Nothing', AIR, '#000000', '', { k: .03 });
  add('wall', 'Wall', SOLID, '#6a748c #586178', 'Nothing can break it.', { tab: 'solid', k: .02, tough: 999, tex: 'wall' });
  // ---- powders ----
  add('sand', 'Sand', POWDER, '#f7d680 #e3b65c', 'Falls and makes piles. Very hot sand turns into glass.', { tab: 'powder', d: 150, go: .95, k: .25, melts: 950, meltsTo: 'glass', acid: .008, tough: .3 });
  add('soil', 'Dirt', POWDER, '#96643f #7c4e2f', 'Plants grow in it. Ants dig in it. Water makes it muddy.', { tab: 'powder', d: 135, go: .5, steep: 1, k: .15, hot: [1300, 'lava'], acid: .02, tough: .5 });
  add('gravel', 'Gravel', POWDER, '#a3aab8 #7f8695', 'Broken stone. Falls fast.', { tab: 'powder', d: 175, go: .7, k: .25, top: 40, hot: [1400, 'lava'], acid: .01, tough: .6 });
  add('salt', 'Salt', POWDER, '#ffffff #dde5f0', 'Melts ice. In water it lets electricity through.', { tab: 'powder', d: 128, go: .95, k: .2, acid: .04, melts: 800, tough: .3 });
  add('snow', 'Snow', POWDER, '#ffffff #e0efff', 'Light and cold. Melts when it gets warm.', { tab: 'powder', d: 50, go: .3, k: .12, hold: 1.5, top: 3, float: .45, born: -6, hot: [.5, 'water'], acid: .05, tough: .2 });
  add('ash', 'Ash', POWDER, '#b4b1ae #928e8b', 'What is left after a fire. Try it with oil.', { tab: 'powder', d: 92, go: .8, k: .1, top: 5, float: .3, tough: .1 });
  add('coal', 'Coal', POWDER, '#414654 #2b2e39', 'Burns long and hot. Something precious hides in it.', { tab: 'powder', d: 120, go: .6, k: .2, fuel: [.02, 1500, 'ash', 1150, 480], acid: .004, tough: .8 });
  add('gunpowder', 'Gunpowder', POWDER, '#686d7c #4d525f', 'One spark and it goes bang.', { tab: 'boom', d: 110, go: .9, k: .15, boom: [3, .85, 30], lights: 200, acid: .03, tough: .3 });
  add('cement', 'Cement', POWDER, '#d0d3d9 #b9bdc6', 'Add water, wait a moment, and it gets hard.', { tab: 'powder', d: 145, go: .8, k: .15, acid: .02, tough: .4 });
  add('seed', 'Seed', POWDER, '#d3a95c #8fc24f', 'Needs dirt and water. Then look what grows.', { tab: 'life', d: 88, go: .8, k: .1, fuel: [.1, 60, 'ash', 700, 220], acid: .05, tough: .2 });
  add('spores', 'Spores', POWDER, '#c0a4e8 #9579cb', 'On mud or wet wood they grow glowing mushrooms.', { tab: 'life', d: 80, go: .7, k: .1, top: 4, float: .4, fuel: [.1, 30, '', 700, 220], acid: .05, tough: .1 });
  add('sugar', 'Sugar', POWDER, '#fff4fa #f3d7e7', 'Ants love it. Acid does something strange to it.', { tab: 'powder', d: 118, go: .95, k: .15, fuel: [.05, 160, 'coal', 800, 330], tough: .3 });
  add('thermite', 'Thermite', POWDER, '#bb5c43 #8f929b', 'Hard to light, but then it melts even metal.', { tab: 'boom', d: 165, go: .8, k: .2, fuel: [.04, 150, 'melt:metal', 2700, 1000], noAir: 1, acid: .03, tough: .4 });
  add('sodium', 'Sodium', POWDER, '#dfe4ee #bcc4d2', 'A soft metal that really hates water.', { tab: 'boom', d: 90, go: .6, k: .5, fuel: [.05, 80, 'ash', 900, 300], wire: 1, tough: .4 });
  add('uranium', 'Uranium', POWDER, '#86ea52 #4fae2f', 'Warms itself up. A big pile gets dangerous. Keep it cool!', { tab: 'boom', d: 240, go: .7, k: .4, hold: 2, acid: .002, tough: 1 });
  add('firework', 'Firework', POWDER, '#ff6b98 #ffb63c', 'Light it and look up.', { tab: 'boom', d: 112, go: .8, k: .1, fuel: [.5, 9, '', 900, 200], acid: .03, tough: .4 });
  add('rust', 'Rust', POWDER, '#cb7041 #a35029', 'Old wet metal. Hot coal turns it back into metal.', { tab: 'powder', lock: 1, d: 180, go: .6, k: .3, melts: 1500, meltsTo: 'metal', tough: .4 });
  add('shards', 'Broken glass', POWDER, '#d6f3fa #a8dcea', 'Melt it to get your glass back.', { tab: 'powder', lock: 1, d: 158, go: .6, k: .2, melts: 1000, meltsTo: 'glass', tough: .4 });
  // ---- liquids ----
  add('water', 'Water', LIQUID, '#46a2ff #3189f0', 'Flows, puts out fires, freezes at 0 °C and boils at 100 °C.', { tab: 'liquid', d: 100, go: 1, reach: 7, k: .4, hold: 3, tough: .3 });
  add('saltw', 'Salt water', LIQUID, '#4fc3e8 #38a8d6', 'Electricity runs through it, and slowly splits it into two gases.', { tab: 'liquid', lock: 1, d: 104, go: 1, reach: 7, k: .4, hold: 3, wire: 1, tough: .3 });
  add('mud', 'Mud', LIQUID, '#835838 #67432a', 'Wet dirt. Dries when warm. Bake it quickly and you get bricks.', { tab: 'liquid', lock: 1, d: 130, go: .05, reach: 1, k: .25, hold: 2, acid: .02, tough: .5 });
  add('oil', 'Oil', LIQUID, '#5c4872 #46355a', 'Swims on water and burns well.', { tab: 'liquid', d: 80, go: .8, reach: 5, k: .15, fuel: [.12, 160, '', 1000, 250], shine: '#a184cc', tough: .3 });
  add('lava', 'Lava', LIQUID, '#ff7a1f #ff4d10', '1250 °C hot. Lights and melts things. Becomes stone when it cools down.', { tab: 'liquid', d: 190, go: .3, reach: 2, k: .35, hold: 12, born: 1250, cold: [700, 'stone'], tough: .6 });
  add('acid', 'Acid', LIQUID, '#c0f53a #93dd18', 'Eats almost everything. Not glass, not gold.', { tab: 'liquid', d: 106, go: .9, reach: 6, k: .3, hold: 2, tough: .3 });
  add('honey', 'Honey', LIQUID, '#ffb92b #f29d10', 'Slow and sticky. Bees make it.', { tab: 'liquid', lock: 1, d: 142, go: .06, reach: 1, k: .15, fuel: [.02, 200, 'coal', 700, 400], acid: .03, tough: .4 });
  add('mercury', 'Mercury', LIQUID, '#dbe2ee #a9b3c6', 'Liquid metal, very heavy. Electricity runs through it.', { tab: 'liquid', d: 230, go: .95, reach: 6, k: .7, hot: [357, 'fumes'], wire: 1, tough: .8 });
  add('nitro', 'Nitro', LIQUID, '#ff7d9b #ea4f78', 'Do not drop it. Do not heat it. Do not even look at it.', { tab: 'boom', d: 112, go: .9, reach: 5, k: .2, boom: [7, 1.9, 60], lights: 140, acid: .02, tough: .2 });
  add('nitrogen', 'Liquid nitrogen', LIQUID, '#d2f7ff #a0e4f8', 'Minus 196 °C. Freezes what it touches.', { tab: 'liquid', d: 72, go: 1, reach: 7, k: .5, hold: 7, born: -196, hot: [-120, 'air'], tough: .2 });
  add('soap', 'Soap', LIQUID, '#fbb0e6 #ea90d2', 'Makes bubbles in water and cleans up oil and goo.', { tab: 'liquid', lock: 1, d: 98, go: .5, reach: 4, k: .2, tough: .3 });
  add('wetcem', 'Wet cement', LIQUID, '#a2a7b0 #8d929c', 'Give it a few seconds and it is hard.', { tab: 'liquid', lock: 1, d: 160, go: .3, reach: 1, k: .25, acid: .02, tough: .5 });
  add('melt', 'Melted stuff', LIQUID, '#ff9a4a #ff6a2a', 'Becomes solid again when it cools down.', { d: 200, go: .5, reach: 3, k: .5, hold: 3, tough: .6 });
  // ---- gases ----
  add('steam', 'Steam', GAS, '#e4edf8 #cfdcec', 'Hot water in the air. Cools into drops, or into clouds up high.', { tab: 'gas', d: 3, rise: .8, k: .1, hold: 1.5, born: 130 });
  add('smoke', 'Smoke', GAS, '#7b8192 #626878', 'Goes up and fades away.', { tab: 'gas', d: 5, rise: .5, fade: .035, k: .04 });
  add('gas', 'Gas', GAS, '#c99dff #ad7cf0', 'You can not smell it. One flame and whoosh.', { tab: 'gas', d: 4, rise: .3, k: .05, fuel: [1, 1, '', 1500, 540], flash: 1 });
  add('hydrogen', 'Hydrogen', GAS, '#ffb7d4 #f59ac0', 'The lightest gas. Burns with a bang and leaves water.', { tab: 'gas', d: 1, rise: .9, k: .06, fuel: [1, 1, '', 1900, 500], flash: 1 });
  add('oxygen', 'Oxygen', GAS, '#93e3ff #74cdf2', 'Makes every fire bigger. Fish like it.', { tab: 'gas', d: 6, rise: .1, k: .05 });
  add('co2', 'CO2', GAS, '#aab6cc #94a1ba', 'Heavier than air. Puts out fires. Plants turn it into oxygen.', { tab: 'gas', d: 10, rise: -.5, k: .04 });
  add('cloud', 'Cloud', GAS, '#ffffff #dfe9f7', 'It rains. If it is cold, it snows.', { tab: 'gas', d: 2, k: .05 });
  add('storm', 'Storm cloud', GAS, '#69708c #565c76', 'Rain and lightning. Be careful with your trees.', { tab: 'gas', lock: 1, d: 2, k: .05 });
  add('fumes', 'Fumes', GAS, '#d3e24e #b5c733', 'Bad air. Plants and animals do not like it.', { tab: 'gas', lock: 1, d: 9, rise: -.15, fade: .006, k: .05 });
  add('bubble', 'Bubbles', GAS, '#eafaff #c8ecff', 'Pop!', { tab: 'gas', lock: 1, d: 6, k: .05 });
  add('fire', 'Fire', FLAME, '#ffb52e #ff6a1a', 'Lights wood, oil, coal and much more.', { tab: 'boom', d: 2, k: .55, hold: .5, born: 850 });
  add('plasma', 'Plasma', FLAME, '#e9b3ff #b06bff', 'Hotter than hot. 6000 °C.', { tab: 'boom', lock: 1, d: 2, k: .8, hold: .6, born: 6000 });
  // ---- solids ----
  add('stone', 'Stone', SOLID, '#98a0b2 #7d8598', 'Strong. Breaks into gravel when something explodes.', { tab: 'solid', k: .2, hold: 2, hot: [1400, 'lava'], acid: .006, tough: 3, rub: 'gravel', press: 12, tex: 'stone' });
  add('wood', 'Wood', SOLID, '#bb8450 #99683c', 'Easy to build with, easy to burn. Without air it turns into coal.', { tab: 'solid', k: .1, fuel: [.1, 460, 'ash', 900, 300], acid: .015, tough: 1.3, press: 8, tex: 'wood' });
  add('metal', 'Metal', SOLID, '#c1cbd9 #9ba6b7', 'Carries heat and electricity. Rusts in water. Melts at 1500 °C.', { tab: 'solid', k: .95, hold: 1.5, melts: 1500, wire: 1, tough: 5, press: 26, tex: 'metal' });
  add('gold', 'Gold', SOLID, '#ffd552 #f2b526', 'Acid can not touch it, but lava melts it.', { tab: 'solid', lock: 1, k: .9, hold: 1.5, melts: 1060, wire: 1, tough: 4, press: 20, tex: 'gold' });
  add('glass', 'Glass', SOLID, '#c4ecf8 #a3dcee', 'Acid can not eat it, but it breaks easily.', { tab: 'solid', k: .15, melts: 1100, tough: .8, rub: 'shards', press: 5, tex: 'glass' });
  add('ice', 'Ice', SOLID, '#c3eaff #9dd8f8', 'Frozen water. Salt and warmth melt it.', { tab: 'solid', k: .3, hold: 3, born: -10, hot: [1, 'water'], acid: .02, tough: .9, rub: 'snow', press: 5, tex: 'ice' });
  add('concrete', 'Concrete', SOLID, '#c0c4cd #a9adb8', 'Stands almost any bang.', { tab: 'solid', k: .15, hold: 2, hot: [1500, 'lava'], acid: .005, tough: 6, rub: 'gravel', press: 18, tex: 'concrete' });
  add('brick', 'Brick', SOLID, '#cf6049 #b24c37', 'Does not burn and does not melt. Good for ovens.', { tab: 'solid', k: .06, hold: 2, acid: .005, tough: 3.6, rub: 'gravel', press: 12, tex: 'brick' });
  add('wax', 'Wax', SOLID, '#fff2d4 #f4deb0', 'Melts at 60 °C and burns slowly like a candle.', { tab: 'solid', k: .1, melts: 60, fuel: [.02, 1400, '', 800, 230], tough: .7, press: 5, tex: 'wax' });
  add('obsidian', 'Obsidian', SOLID, '#4a3a70 #322650', 'Lava that froze in a blink. Very hard to break.', { tab: 'solid', lock: 1, k: .15, hold: 2, hot: [1700, 'lava'], tough: 11, press: 40, tex: 'obsidian' });
  add('diamond', 'Diamond', SOLID, '#c2f7ff #74dff7', 'The hardest thing there is.', { tab: 'solid', lock: 1, k: .95, tough: 30, tex: 'diamond' });
  add('sponge', 'Sponge', SOLID, '#ffdc5c #f0c13a', 'Soaks up water. Heat dries it again.', { tab: 'solid', k: .08, acid: .03, fuel: [.02, 200, 'ash', 700, 380], tough: .8, press: 8, tex: 'sponge' });
  add('rubber', 'Rubber', SOLID, '#33bfae #239c8e', 'Stops electricity and acid. Smells bad when it burns.', { tab: 'solid', k: .02, fuel: [.02, 420, 'fumes', 800, 420], tough: 3, press: 30, tex: 'rubber' });
  add('tnt', 'TNT', SOLID, '#ee4b39 #c93527', 'The more you put in one place, the bigger the bang.', { tab: 'boom', k: .1, boom: [6, 1.35, 90], lights: 240, acid: .02, tough: .4, tex: 'tnt' });
  add('fuse', 'Fuse', SOLID, '#dcb98f #a98457', 'Burns along slowly. Gives you time to run.', { tab: 'boom', k: .05, fuel: [1, 4, '', 700, 200], noAir: 1, acid: .03, tough: .5, tex: 'fuse' });
  add('dryice', 'Dry ice', SOLID, '#f4faff #cbdff2', 'Frozen CO2, minus 85 °C. Makes fog that crawls along the ground.', { tab: 'solid', k: .2, hold: 3, born: -85, hot: [-40, 'co2'], tough: .8, tex: 'dryice' });
  add('vine', 'Vine', SOLID, '#4cbb52 #318f40', 'Drinks water and climbs up.', { tab: 'life', k: .1, fuel: [.25, 90, 'ash', 750, 230], acid: .04, tough: .6, press: 7 });
  add('leaf', 'Leaves', SOLID, '#5cc85a #3a9c47', 'Turns CO2 into oxygen.', { tab: 'life', lock: 1, k: .08, fuel: [.3, 60, 'ash', 750, 230], cold: [-60, 'ash'], acid: .05, tough: .4, press: 6 });
  add('flower', 'Flower', SOLID, '#ff7eb0 #ffd24d', 'Bees come to visit it.', { tab: 'life', lock: 1, k: .08, fuel: [.12, 50, 'ash', 750, 230], cold: [-60, 'ash'], acid: .06, tough: .3, press: 6 });
  add('mushroom', 'Mushroom', SOLID, '#8ff0e0 #b58cff', 'Glows in the dark.', { tab: 'life', lock: 1, k: .08, fuel: [.06, 70, 'ash', 700, 230], acid: .06, tough: .3, press: 6 });
  add('sprout', 'Sprout', SOLID, '#9be15d #7fcf46', 'Still growing.', { k: .08, fuel: [.12, 40, 'ash', 700, 230], acid: .05, tough: .3 });
  // ---- machines ----
  add('wire', 'Wire', SOLID, '#e59a57 #c97a3a', 'Electricity runs along it.', { tab: 'power', k: .6, melts: 1080, wire: 1, acid: .02, tough: 1.5, tex: 'wire' });
  add('battery', 'Battery', SOLID, '#38cc7c #23a863', 'Sends out electricity all the time.', { tab: 'power', k: .2, acid: .01, tough: 2, tex: 'battery' });
  add('switch', 'Switch', SOLID, '#ff5a5a #38d67f', 'Tap it to turn it on and off.', { tab: 'power', k: .1, wire: 1, acid: .01, tough: 2, tex: 'switch' });
  add('lamp', 'Lamp', SOLID, '#fff1a8 #ffe16b', 'Shines when it gets electricity. Tap it with the lamp to change its color.', { tab: 'power', k: .1, wire: 2, acid: .01, tough: 1, tex: 'lamp', turn: 'color' });
  add('heater', 'Heater', SOLID, '#d1523f #a93d2d', 'Gets very hot with electricity.', { tab: 'power', k: .9, wire: 2, acid: .01, tough: 4, tex: 'heater' });
  add('cooler', 'Cooler', SOLID, '#4797da #3079b8', 'Gets very cold with electricity.', { tab: 'power', k: .9, wire: 2, acid: .01, tough: 4, tex: 'cooler' });
  add('touch', 'Touch pad', SOLID, '#eeb03c #c98d22', 'Gives electricity while something lies on it.', { tab: 'power', k: .1, acid: .01, tough: 2, tex: 'touch' });
  add('thermo', 'Heat sensor', SOLID, '#e069ab #ba4a88', 'Gives electricity while it is hotter than 100 °C.', { tab: 'power', k: .8, acid: .01, tough: 2, tex: 'thermo' });
  add('diode', 'One-way', SOLID, '#8a7ff5 #6a5fd8', 'Lets electricity through in one direction only.', { tab: 'power', k: .1, wire: 3, acid: .01, tough: 2, tex: 'arrow', turn: 'dir' });
  add('not', 'Flipper', SOLID, '#f58a48 #d36b2b', 'Gives electricity in front when it gets none from behind.', { tab: 'power', k: .1, wire: 4, acid: .01, tough: 2, tex: 'arrow', turn: 'dir' });
  add('door', 'Door', SOLID, '#a67f56 #856341', 'Opens while it has electricity.', { tab: 'power', k: .1, wire: 5, acid: .01, tough: 3, press: 16, tex: 'door' });
  add('fan', 'Fan', SOLID, '#a9bdd6 #879cb8', 'Blows when it has electricity.', { tab: 'power', k: .1, wire: 2, acid: .01, tough: 2, tex: 'arrow', turn: 'dir' });
  add('turbine', 'Turbine', SOLID, '#66c2bf #4a9c9b', 'Wind and rushing steam turn it. Then it makes electricity.', { tab: 'power', k: .3, acid: .01, tough: 3, tex: 'turbine' });
  add('pump', 'Pump', SOLID, '#5688dc #3f6cba', 'With electricity it moves liquids and gases, even uphill.', { tab: 'power', k: .2, wire: 2, acid: .01, tough: 3, tex: 'arrow', turn: 'dir' });
  add('chime', 'Chime', SOLID, '#f8d35c #dcae34', 'Rings when something hits it or sparks it. Higher up means higher notes.', { tab: 'power', k: .3, wire: 2, acid: .01, tough: 2, tex: 'chime' });
  add('belt', 'Belt', SOLID, '#5e667e #474e63', 'Carries things along.', { tab: 'power', k: .1, acid: .01, tough: 2, tex: 'arrow', turn: 'side' });
  add('source', 'Source', SOLID, '#ffffff #cfd6e6', 'Makes more and more of the first thing that touches it.', { tab: 'power', k: .02, tough: 999, tex: 'source' });
  add('drain', 'Drain', SOLID, '#3f465a #2c3243', 'Swallows everything that touches it.', { tab: 'power', k: .02, tough: 999, tex: 'drain' });
  add('porta', 'Portal in', SOLID, '#a768ff #7e3fe0', 'What goes in here comes out at the other portal.', { tab: 'power', k: .02, tough: 999, tex: 'portal' });
  add('portb', 'Portal out', SOLID, '#36dca8 #1fb488', 'Things come out here.', { tab: 'power', k: .02, tough: 999, tex: 'portal' });
  add('hole', 'Black hole', SOLID, '#0a0614 #1a1030', 'Pulls everything in and never gives it back.', { tab: 'boom', k: 0, tough: 999, tex: 'hole' });
  // ---- living things ----
  add('ant', 'Ant', BUG, '#ff6a4d #d5432f', 'Digs tunnels, carries dirt, loves sugar.', { tab: 'life', d: 90, k: .1, acid: .2, tough: .3 });
  add('fish', 'Fish', BUG, '#ff9d3c #ffd34d', 'Swims in water and eats plants. Do not forget the water.', { tab: 'life', d: 101, k: .2, acid: .2, tough: .3 });
  add('bee', 'Bee', BUG, '#ffd23c #3a2d1c', 'Flies from flower to flower and makes honey.', { tab: 'life', d: 20, k: .1, acid: .2, tough: .2 });
  add('firefly', 'Firefly', BUG, '#e8ff7a #c5f03a', 'A tiny light in the night.', { tab: 'life', d: 20, k: .1, acid: .2, tough: .2 });
  add('goo', 'Hungry goo', LIQUID, '#ff5fd2 #c93bff', 'Eats almost everything and grows. Soap and fire stop it.', { tab: 'life', d: 125, go: .12, reach: 1, k: .15, hot: [180, 'ash'], tough: .5 });
  const VOID = 127;      // the edge of an open world: things that reach it are gone

  /* ---- When two of them touch ----  'a b > what a becomes, what b becomes, how likely (0 to 1), hotter than (°C)'
     - means nothing is left, = means it stays what it is, !name is a small program in engine.js
     ✏️ EDIT: add your own reactions here. They show up in the book by themselves. */
  const PAIRS = `
    water lava > steam stone .4          saltw lava > steam stone .4         water fire > steam - .5             saltw fire > steam - .5
    water salt > saltw - .05             water sugar > = - .05               water soil > - mud .003             water cement > - wetcem .3
    saltw cement > - wetcem .3           water metal > = rust .0003          saltw metal > = rust .002           water acid > = water .006
    water soap > = bubble .03            saltw soap > = bubble .03           water dryice > = co2 .03            water nitrogen > ice - .3
    saltw nitrogen > ice - .3            water uranium > steam = .01         water sodium > !bang                saltw sodium > !bang
    acid sodium > !bang                  mud sodium > !bang                  water sponge > !soak                water vine > !drink
    water seed > !sprout                 mud seed > !sprout                  mud spores > !sprout                water spores > !sprout
    honey water > water = .001           salt snow > - saltw .03             salt ice > - saltw .01              ice lava > steam obsidian .3
    snow lava > steam obsidian .3        nitrogen lava > - obsidian .3       nitrogen fire > - - .7              acid ash > water - .08
    acid soap > water bubble .1          acid sugar > steam coal .08         acid salt > fumes - .04             acid metal > - hydrogen .02
    acid rust > water - .05              oil ash > soap - .04                oil soap > bubble - .02             mercury gold > = mercury .001
    mercury uranium > gold = .003        rust coal > metal co2 .02 600       sodium fumes > salt - .1            oxygen fire > fire = .4
    co2 fire > = smoke .8                co2 vine > oxygen = .008            co2 leaf > oxygen = .008            fumes vine > = ash .01
    fumes leaf > = ash .01               fumes flower > = ash .02            fumes ant > = ash .02               fumes bee > = ash .02
    salt vine > = ash .003               saltw vine > = ash .002             saltw flower > = ash .004           salt cloud > - water .1
    uranium vine > = goo .0004           uranium leaf > = goo .0004          uranium ant > = goo .003            uranium mushroom > = goo .001
    water fumes > acid - .004            goo soap > - bubble .15             goo salt > ash = .03                goo lava > ash = .2
    snow water > water = .004            honey soap > water = .02            oil lava > fire = .2                steam rust > = = 0
    mercury sodium > = - .02             mud cement > - wetcem .02           lava uranium > = - 0                gas oxygen > = = 0`;
  const RULES = [null], BOOK = [];
  const page = (key, a, b, out, text) => { BOOK.push({ id: BOOK.length, key, a, b, out: out.filter(Boolean), text }); return BOOK.length - 1; };
  const name = k => k.startsWith('melt:') ? 'melted ' + MATS[ID[k.slice(5)]].name.toLowerCase() : MATS[ID[k]].name.toLowerCase();
  for (const m of PAIRS.matchAll(/(\w+) (\w+) > (?:!(\w+)|([\w=-]+) ([\w=-]+) (\d*\.?\d+)(?: (\d+)(?!\w))?)/g)) {
    const [, a, b, fn, x, y, p, min] = m;
    if (!fn && !+p) continue;                                                  // chance 0 = switched off
    RULES.push({ a: ID[a], b: ID[b], x: x === '=' ? -1 : x === '-' ? 0 : ID[x], y: y === '=' ? -1 : y === '-' ? 0 : ID[y], p: fn ? 1 : +p, min: min ? +min : -999, fn: fn || '',
      page: fn === 'sprout' ? -1 : page(a + '+' + b, a, b, fn === 'bang' ? ['fire'] : fn === 'soak' ? [] : fn === 'drink' ? ['vine'] : [x, y].filter(k => k && k !== '=' && k !== '-'),
        fn === 'bang' ? 'A violent bang!' : fn === 'soak' ? 'The sponge drinks it up.' : fn === 'drink' ? 'The vine grows.' : '') });
  }
  // everything acid can eat, everything that burns, melts, freezes or breaks gets its own page
  const PAGE = { burn: {}, hot: {}, cold: {}, boom: {}, melt: {}, set: {} }, has = (a, b) => RULES.some(r => r && ((r.a === ID[a] && r.b === ID[b]) || (r.a === ID[b] && r.b === ID[a])));
  for (const m of MATS) {
    if (m.acid && !has('acid', m.key)) RULES.push({ a: ID.acid, b: m.id, x: -1, y: 0, p: m.acid, min: -999, fn: 'eat', page: m.key === 'sprout' ? -1 : page('acid+' + m.key, 'acid', m.key, [], 'The acid eats it.') });
    if (m.key === 'sprout') continue;
    if (m.fuel || m.boom) PAGE.burn[m.id] = page('burn:' + m.key, 'fire', m.key, [m.fuel && m.fuel[2]], m.boom ? 'Boom!' : m.key === 'firework' ? 'It flies up and bursts.' : m.key === 'hydrogen' ? 'Bang! Only water is left.' : m.flash ? 'Whoosh!' : 'It burns.');
    if (m.melts) { PAGE.melt[m.id] = page('melt:' + m.key, 'heat', m.key, ['melt:' + (m.meltsTo || m.key)], `At ${m.melts} °C.`); if (!m.meltsTo) PAGE.set[m.id] = page('set:' + m.key, 'cold', 'melt:' + m.key, [m.key], 'It gets hard again.'); }
    if (m.hot) PAGE.hot[m.id] = page('hot:' + m.key, 'heat', m.key, [m.hot[1] === 'air' ? '' : m.hot[1]], `At ${Math.round(m.hot[0])} °C.`);
    if (m.cold) PAGE.cold[m.id] = page('cold:' + m.key, 'cold', m.key, [m.cold[1]], `Below ${m.cold[0]} °C.`);
    if (m.rub) PAGE.boom[m.id] = page('boom:' + m.key, 'boom', m.key, [m.rub], 'It breaks.');
  }
  PAGE.set[ID.glass] = PAGE.set[ID.glass] || page('set:glass', 'cold', 'melt:glass', ['glass'], 'Clear and hard.');
  // and the ones with their own little programs
  const NOTE = {};
  for (const [key, a, b, out, text] of [
    ['boil', 'heat', 'water', 'steam', 'At 100 °C.'], ['boil2', 'heat', 'saltw', 'steam salt', 'The salt stays behind.'], ['freeze', 'cold', 'water', 'ice', 'Below 0 °C.'], ['freeze2', 'cold', 'saltw', 'ice', 'Needs minus 18 °C.'],
    ['drop', 'cold', 'steam', 'water', 'It turns into drops again.'], ['tocloud', 'cold', 'steam', 'cloud', 'High up in the sky.'], ['rain', 'cloud', 'cloud', 'water', 'Thick clouds make rain.'], ['snowing', 'cold', 'cloud', 'snow', 'Cold clouds make snow.'],
    ['dry', 'heat', 'mud', 'soil', 'It dries slowly.'], ['bake', 'heat', 'mud', 'brick', 'Quick and hot: over 400 °C.'], ['wring', 'heat', 'sponge', 'steam', 'A wet sponge dries.'], ['char', 'heat', 'wood', 'coal', 'Hot, but without any air.'], ['frostco2', 'cold', 'co2', 'dryice', 'Below minus 90 °C.'], ['crack', 'cold', 'glass', 'shards', 'Too cold for glass.'], ['shroomsoup', 'heat', 'acid', 'fumes', 'It boils away.'],
    ['harden', 'wetcem', 'wetcem', 'concrete', 'After a few seconds.'], ['tree', 'seed', 'water', 'wood leaf', 'On dirt: a tree!'], ['blossom', 'seed', 'water', 'flower', 'On dirt: a flower.'], ['grass', 'seed', 'water', 'leaf', 'On dirt: fresh grass.'], ['cactus', 'seed', 'sand', 'leaf flower', 'With a drop of water: a cactus.'], ['shroom', 'spores', 'mud', 'mushroom', 'It glows!'],
    ['dig', 'ant', 'soil', '', 'Ants dig tunnels.'], ['antfood', 'ant', 'sugar', 'ant', 'Well fed ants become more ants.'], ['fishfood', 'fish', 'leaf', '', 'Fish eat plants.'], ['fishkids', 'fish', 'fish', 'fish', 'Well fed fish become more fish.'], ['fishdry', 'fish', 'air', 'ash', 'A fish needs water.'], ['honey', 'bee', 'flower', 'honey', 'Bees make honey.'], ['pollen', 'bee', 'flower', 'seed', 'And they spread seeds.'],
    ['diamond', 'boom', 'coal', 'diamond', 'A bang right next to coal. With luck.'], ['fulgurite', 'power', 'sand', 'glass', 'Lightning melts sand.'], ['plasma', 'heat', 'gas', 'plasma', 'Any gas at 4000 °C.'], ['shock', 'nitro', 'boom', 'fire', 'It explodes when it falls.'], ['meltdown', 'uranium', 'uranium', 'fire', 'Too much, too hot: run!'], ['burst', 'steam', 'boom', '', 'Too much pressure breaks things.'],
    ['light', 'power', 'lamp', '', 'It shines.'], ['heating', 'power', 'heater', '', 'It glows.'], ['cooling', 'power', 'cooler', '', 'It freezes.'], ['opendoor', 'power', 'door', '', 'It opens.'], ['blow', 'power', 'fan', '', 'It blows.'], ['pumping', 'power', 'pump', '', 'It moves liquids.'], ['ring', 'power', 'chime', '', 'It plays a note.'], ['flip', 'power', 'not', '', 'Power behind, no power in front.'],
    ['turn', 'turbine', 'steam', '', 'Moving air makes electricity.'], ['weigh', 'touch', 'sand', '', 'Weight makes electricity.'], ['feel', 'heat', 'thermo', '', 'Heat makes electricity.'], ['split', 'power', 'saltw', 'hydrogen oxygen', 'Electricity splits water.'], ['storm', 'power', 'cloud', 'storm', 'Lightning makes a storm.'], ['spark', 'power', 'tnt', 'fire', 'A wire can light it.'],
    ['copy', 'source', 'water', 'water', 'It copies what it touches.'], ['swallow', 'drain', 'water', '', 'Gone.'], ['teleport', 'porta', 'portb', '', 'In here, out there.'], ['carry', 'belt', 'sand', '', 'It moves along.'], ['suck', 'hole', 'stone', '', 'Nothing gets away.'], ['gooeat', 'goo', 'wood', 'goo', 'It eats and grows.'], ['goostarve', 'goo', 'air', 'ash', 'Without food it dries up.'], ['pop', 'bubble', 'stone', '', 'Pop!'],
  ]) NOTE[key] = page(key, a, b, out.split(' '), text);

  const KIND = { AIR, SOLID, POWDER, LIQUID, GAS, FLAME, BUG };
  // tools that sit between the materials in the list
  const TOOLS = { bolt: { key: 'bolt', id: 200, name: 'Lightning', color: '#fff27a #ffd23c', tab: 'boom', say: 'Tap where it should strike.', tool: 1 }, heat: { key: 'heat', id: 201, name: 'Warm up', color: '#ff8a4a #ff5a2a', tab: 'boom', say: 'Makes things hotter while you hold.', tool: 1 }, cold: { key: 'cold', id: 202, name: 'Cool down', color: '#8fdcff #5ab8f5', tab: 'boom', say: 'Makes things colder while you hold.', tool: 1 }, wind: { key: 'wind', id: 203, name: 'Wind', color: '#dfe9f7 #b9cbe2', tab: 'gas', say: 'Drag to blow things away.', tool: 1 } };
  // ✏️ EDIT: the tabs, and what's in the first one
  const TABS = [['best', '⭐', 'Favorites'], ['powder', '🏖', 'Powders'], ['liquid', '💧', 'Liquids'], ['gas', '💨', 'Gases'], ['solid', '🧱', 'Solids'], ['boom', '💣', 'Fire and boom'], ['life', '🌱', 'Living things'], ['power', '⚡', 'Machines']];
  const BEST = ['sand', 'water', 'wood', 'fire', 'lava', 'stone', 'seed', 'soil', 'acid', 'ice', 'tnt', 'bolt', 'oil', 'cloud', 'ant'];
  const inTab = t => t === 'best' ? BEST.map(k => TOOLS[k] || MATS[ID[k]]) : [...MATS.filter(m => m.tab === t && !m.lock), ...Object.values(TOOLS).filter(m => m.tab === t), ...MATS.filter(m => m.tab === t && m.lock)];
  return { MATS, ID, VOID, KIND, RULES, BOOK, PAGE, NOTE, TOOLS, TABS, BEST, inTab, name };
})();
if (typeof module !== 'undefined') module.exports = Stuff;
