'use strict';
/* Night Swarm, part 1: everything there is (heroes, weapons, helpers, enemies, bosses, maps, the shop).
   Only lists and numbers, so this is the best file to play around in. ✏️ EDIT: any number or text below. */
(root => {
  const NS = root.NS = root.NS || {};
  NS.DAWN = 600;        // ✏️ EDIT: a night is this many seconds long
  NS.WEAPONS_MAX = 5; NS.HELPERS_MAX = 5;

  // ======================= Heroes =======================
  // The first three keep their places: older saves remember a hero by its number. `plus` = what is special (same names as in HELPERS).
  NS.HEROES = [
    { id: 'lumi', name: 'Lumi', job: 'Lantern mage', arm: 'bolt', hp: 100, speed: 150, plus: { area: .1 }, trait: 'Everything Lumi does reaches 10% wider.', cost: 0 },
    { id: 'bram', name: 'Bram', job: 'Sturdy knight', arm: 'blades', hp: 130, speed: 135, plus: { armor: 1 }, trait: 'Takes more hits, but walks slower.', cost: 0 },
    { id: 'zip', name: 'Zip', job: 'Quick sprite', arm: 'lightning', hp: 100, speed: 175, plus: {}, trait: 'Runs fast, but takes fewer hits.', cost: 0 },
    { id: 'basil', name: 'Basil', job: 'Very brave cook', arm: 'bread', hp: 110, speed: 145, plus: { heal: 1 }, trait: 'Hearts heal Basil twice as much.', cost: 100 },
    { id: 'mills', name: 'Mills', job: 'Soldier', arm: 'rifle', hp: 115, speed: 148, plus: { haste: .08 }, trait: 'All weapons fire 8% faster.', cost: 200 },
    { id: 'tilda', name: 'Tilda', job: 'Engineer', arm: 'tank', hp: 115, speed: 148, plus: { dur: .35 }, trait: 'Everything Tilda builds lasts 35% longer.', cost: 300 },
    { id: 'rusty', name: 'Rusty', job: 'Old robot', arm: 'beam', hp: 120, speed: 138, plus: { regen: .5 }, trait: 'Repairs itself, half a point every second.', cost: 400 },
    { id: 'fern', name: 'Fern', job: 'Gardener', arm: 'thorns', hp: 100, speed: 150, plus: { luck: .3 }, trait: 'Lucky: more crates and more fourth cards.', cost: 500 },
    { id: 'hana', name: 'Hana', job: 'Ladybug keeper', arm: 'bugs', hp: 90, speed: 155, plus: { magnet: .5 }, trait: 'Light flies to Hana from far away.', cost: 600 },
    { id: 'otto', name: 'Otto', job: 'Magician', arm: 'dice', hp: 95, speed: 150, plus: { cards: 1 }, trait: 'Always picks from one card more.', cost: 800 },
    { id: 'jun', name: 'Jun', job: 'Painter', arm: 'paint', hp: 100, speed: 166, plus: { wise: .1 }, trait: 'Fast, and learns 10% more from light.', cost: 900 },
    { id: 'pip', name: 'Pip', job: 'Astronaut', arm: 'hole', hp: 115, speed: 144, plus: { greed: .3 }, trait: 'Finds 30% more coins.', cost: 1200 },
  ];

  // ======================= Weapons =======================
  // Numbers: d damage, cd seconds between shots, n how many, r size, p how many enemies one shot goes through, t how long it lasts, v speed, k push.
  // Steps 2 to 8: letter + number: n1 = one more, d30 = 30% more damage, c15 = 15% faster, r20 = 20% bigger, t30 = 30% longer, p1 = goes through one more, v15 = 15% longer reach.
  // Evolving: at step 8, with the right helper (`with`), a golden card appears. `need` = what you must have done before it shows up at all.
  const W = (id, icon, name, what, unit, base, steps, helper, evo, evoWhat, color, need) => ({ id, icon, name, what, unit, base, steps: steps.split(' '), with: helper, evo, evoWhat, color, need });
  NS.ARMS = [
    W('bolt', '🔮', 'Magic Bolt', 'Flies at the nearest enemy.', 'bolt', { d: 20, cd: .78, n: 1, r: 8, p: 2, t: 1.1, v: 430, k: 60 }, 'n1 d40 p1 n1 c20 d50 n2,p2,d40', 'book', 'Star Choir', 'Every bolt bursts into three small stars.', '#b18cff'),
    W('blades', '🌀', 'Orbit Blades', 'Circle around you and cut what comes close.', 'blade', { d: 16, n: 2, r: 62, v: 2.7, k: 130 }, 'n1 d30 r15 n1 d40 n1 n1,d30', 'boots', 'Saw Halo', 'A second, wider ring turns the other way.', '#cfd8e6'),
    W('aura', '💡', 'Lantern Glow', 'Burns and slows everything near you.', '', { d: 6.5, r: 64, k: 0 }, 'r15 d30 r15 d40 r15 d50 r15,d60', 'heart', 'Small Sun', 'Much bigger, and heals you when something pops inside.', '#ffb84d'),
    W('lightning', '⚡', 'Lightning', 'Strikes enemies anywhere near you.', 'strike', { d: 22, cd: 1.45, n: 1, r: 34, k: 40 }, 'n1 d30 r25 n1 c15 d40 n2', 'clock', 'Thunder Web', 'Every strike jumps on to four more enemies.', '#7df9ff'),
    W('nova', '❄️', 'Frost Nova', 'A ring of cold bursts out from you and freezes.', '', { d: 21, cd: 3.2, r: 118, t: 1, k: 30 }, 'r15 d40 c15 t40 d40 r20 c20,d30', 'ice', 'Deep Winter', 'Frozen enemies burst into ice splinters when they pop.', '#9be4ff'),
    W('rifle', '🔫', 'Burst Rifle', 'Shoots to the front and to the back.', 'shot', { d: 8, cd: 1, n: 4, r: 5, p: 3, t: .8, v: 620, k: 70 }, 'n1 d60 p1 n1,d60 c20 d100 n2,p2,d90', 'spring', 'Iron Rain', 'Shoots to all four sides.', '#ffe08a'),
    W('bread', '🍞', 'Bread Boomerang', 'A long loaf flies out and comes back.', 'loaf', { d: 15, cd: 1.8, n: 1, r: 15, t: 1.7, v: 340, k: 90 }, 'd30 n1 r25 c15 d40 n1 n1,d30', 'twin', 'Golden Loaf', 'Twice as big, and it flies a second round.', '#e0a458'),
    W('soup', '☕', 'Hot Soup', 'Pots splash and leave burning puddles.', 'pot', { d: 6, cd: 2.5, n: 1, r: 44, t: 3, k: 0 }, 'n1 d30 r20 t30 n1 d40 n1,r15', 'match', 'Volcano Soup', 'Every puddle ends in a big bang.', '#ff8a3d'),
    W('mines', '💣', 'Step Mines', 'You drop them while you walk.', 'mine', { d: 24, cd: 1.4, n: 1, r: 60, t: 14, k: 220 }, 'd30 c15 r20 n1 d40 c20 n1,d30', 'lens', 'Chain Party', 'Every bang throws three little mines.', '#ff6b6b'),
    W('tank', '🪖', 'Toy Tank', 'Parks where you stand and shoots shells.', 'tank', { d: 15, cd: 6.6, n: 1, r: 34, t: 7, v: 420, k: 90 }, 'd40 t25 n1 r25 d50 c20 n1', 'armor', 'Tank Parade', 'The tanks drive along with you.', '#8fbf5a'),
    W('drone', '🚁', 'Buddy Drone', 'Follows the strongest enemy near you and zaps it.', 'drone', { d: 10, n: 1, r: 230, k: 0 }, 'd50 n1 d70 r25 n1 d100 n1,d90', 'eye', 'Storm Drones', 'Every zap jumps to three more enemies.', '#6fe3c1'),
    W('rocket', '🚀', 'Rockets', 'Fly into the thickest crowd.', 'rocket', { d: 26, cd: 2.2, n: 1, r: 58, t: 3, v: 280, k: 160 }, 'n1 d30 r20 c15 n1 d40 n2', 'power', 'Firework Show', 'Every bang throws six sparks.', '#ff7ab8'),
    W('beam', '🔦', 'Search Light', 'A long beam that turns around you.', 'beam', { d: 11, n: 1, r: 180, v: 1.8, k: 40 }, 'r15 d30 n1 d30 r15 d40 n1', 'lens', 'Daylight', 'Reaches over the whole screen, one beam more.', '#fff3b0'),
    W('hammer', '🔨', 'Big Hammer', 'Slams down in front of you and throws enemies back.', '', { d: 34, cd: 1.6, r: 66, k: 380, n: 1 }, 'd30 r15 c15 n1 d40 r20 c20,d30', 'scarf', 'Earthquake', 'Every slam sends a wave through the ground.', '#d6b28a', ['kills', 300]),
    W('tire', '🛞', 'Bouncing Tire', 'Jumps from enemy to enemy and off the screen edges.', 'tire', { d: 11, cd: 2.7, n: 1, r: 13, t: 5, v: 310, k: 110 }, 'n1 d30 t30 n1 d40 r25 n2', 'spring', 'Monster Tire', 'Twice as big, and every bounce makes it faster.', '#8c93a8', ['time', 240]),
    W('wind', '💨', 'Storm Fan', 'Blows a wide gust where you walk.', 'gust', { d: 16, cd: 1.9, n: 1, r: 40, t: 1, v: 330, k: 460 }, 'd30 r25 n1 c15 d40 r20 n1,d30', 'magnet', 'Tornado', 'The gusts become storms that suck everything in, and bring you the light.', '#c8f0ea', ['kills', 1000]),
    W('bugs', '🐞', 'Ladybug Box', 'Ladybugs hunt by themselves.', 'ladybug', { d: 8, cd: 2.6, n: 2, r: 7, t: 4, v: 250, k: 20 }, 'n1 d40 n2 t40 n2 d60 n4', 'regen', 'Red Cloud', 'Every enemy they pop sends out a new ladybug.', '#ff5a4d', ['jobs', 2]),
    W('hole', '🕳', 'Pocket Hole', 'Pulls a whole crowd into one spot.', 'hole', { d: 5, cd: 4.6, n: 1, r: 80, t: 2.4, k: 0 }, 'r20 d30 c15 t30 d40 n1 r20,d30', 'sand', 'Big Nothing', 'Bigger, and it ends with a huge bang.', '#8a6bff', ['boss', 1]),
    W('paint', '🎨', 'Paint Trail', 'Leaves burning colors wherever you walk.', '', { d: 5, r: 25, t: 2.7, k: 0 }, 'd50 r20 t30 d50 r20 t30 d80', 'boots', 'Rainbow Road', 'Much wider, and you run faster.', '#ff9ff3', ['time', 360]),
    W('dice', '🎲', 'Lucky Dice', 'Rolls 1 to 6: that many times the damage. A 6 explodes.', 'die', { d: 12, cd: 1.35, n: 1, r: 46, t: 1.1, v: 350, k: 80 }, 'n1 d40 c15 n1 d50 r30 n2,d50', 'clover', 'Golden Dice', 'Never rolls below 4, and a 6 can drop a coin.', '#ffffff', ['games', 5]),
    W('thorns', '🌵', 'Cactus Garden', 'Cacti grow under enemies and hold them.', 'cactus', { d: 6.5, cd: 3.1, n: 2, r: 36, t: 5, k: 0 }, 'n1 d30 r20 t30 n1 d40 n2', 'regen', 'Cactus Bloom', 'At the end every cactus shoots needles all around.', '#6fd36b', ['level', 25]),
    W('shot', '🎯', 'Long Shot', 'One line through everything, aimed at the strongest enemy.', 'shot', { d: 62, cd: 2.3, n: 1, r: 11, k: 60 }, 'd30 c15 n1 d40 c15 d40 n1,d30', 'eye', 'Silver Line', 'The line stays and burns for a moment.', '#e8f1ff', ['boss', 3]),
    W('anchor', '⚓', 'Dragging Anchor', 'Swings behind you on a chain. The faster, the harder.', 'anchor', { d: 24, n: 1, r: 21, v: 92, k: 200 }, 'd30 r20 v15 d40 r20 d40 n1', 'wrap', 'Twin Anchors', 'Two huge anchors that never stop swinging.', '#8fa3bf', ['maps', 2]),
    W('train', '🚂', 'Ghost Train', 'Rushes right through the thickest crowd.', 'train', { d: 58, cd: 7, n: 1, r: 27, v: 640, k: 260 }, 'd30 c15 d40 n1 c15 d40 n1', 'pig', 'Night Express', 'Double speed, and a second train crosses the first.', '#7de0ff', ['wins', 1]),
    W('egg', '🥚', 'Big Egg', 'Rolls into the crowd and grows. Then it hatches with a bang.', 'egg', { d: 17, cd: 3.4, n: 1, r: 13, t: 2.6, v: 200, k: 120 }, 'd30 n1 t25 r20 d40 c20 n1,d30', 'candle', 'Dragon Egg', 'Hatches in a ring of fire that keeps burning.', '#ffe9c9', ['jobs', 6]),
    W('drum', '🥁', 'Night Drum', 'Hits all around you to the beat. Every fourth beat is huge.', '', { d: 7, cd: .62, r: 84, k: 70 }, 'd30 r15 d30 r15 d50 c15 r20,d40', 'clock', 'Big Drop', 'Every second beat is huge.', '#ff7a7a', ['level', 40]),
  ];

  // ======================= Helpers =======================
  // `plus` is added for every step (5 steps). more: extra shots, only at steps 2 and 4, so it's not too strong.
  const H = (id, icon, name, what, plus, max = 5) => ({ id, icon, name, what, plus, max });
  NS.HELPERS = [
    H('boots', '👟', 'Swift Boots', 'Walk 8% faster', { speed: .08 }),
    H('heart', '❤️', 'Big Heart', '+20 health, and heals you', { hp: 20 }),
    H('magnet', '🧲', 'Magnet', 'Light flies to you from 30% farther', { magnet: .3 }),
    H('power', '💪', 'Power Gem', '10% more damage', { might: .1 }),
    H('clock', '⏱️', 'Clockwork', 'Weapons fire 7% faster', { haste: .07 }),
    H('armor', '🛡️', 'Armor', 'Every hit hurts 1 less', { armor: 1 }),
    H('regen', '🌿', 'Regrowth', 'Heals half a point every second', { regen: .5 }),
    H('lens', '🔎', 'Big Lens', 'Weapons are 9% bigger', { area: .09 }),
    H('twin', '👥', 'Twin Charm', 'One more shot at steps 2 and 4', { more: .5 }, 4),
    H('sand', '⏳', 'Hourglass', 'Everything lasts 12% longer', { dur: .12 }),
    H('spring', '🚀', 'Tight Spring', 'Shots fly 12% faster and push harder', { pspd: .12, push: .2 }),
    H('clover', '🌱', 'Clover', '12% more luck: crates, fourth cards', { luck: .15 }),
    H('pig', '🪙', 'Piggy Bank', '15% more coins', { greed: .15 }),
    H('book', '📖', 'Old Book', 'Light teaches you 8% more', { wise: .08 }),
    H('eye', '👁', 'Sharp Eye', '7% chance to hit twice as hard', { crit: .07 }),
    H('wrap', '🔷', 'Bubble Wrap', 'Stops one hit, then grows back. Each step 15% faster', { wrap: 1 }),
    H('candle', '🔥', 'Second Candle', 'Once a night you get up again with half your health', { candle: 1 }, 1),
    H('ice', '🌡', 'Cold Hands', '6% of your hits freeze for a second', { ice: .06 }),
    H('match', '✨', 'Matchbox', '8% of your hits set enemies on fire', { match: .08 }),
    H('scarf', '💥', 'Red Scarf', 'Up to 14% more damage, the less health you have', { scarf: .14 }),
  ];

  // ======================= Enemies =======================
  // ai: walk, weave, charge, shoot, bomb, jump, ghost, dig, nest, thief, fly, heal. More: heavy (can't be pushed much), shield (half damage from the front), split, spikes, slowy, trail
  const E = (id, name, r, hp, sp, dmg, xp, ai, color, more) => Object.assign({ id, name, r, hp, sp, dmg, xp, ai, color }, more);
  NS.FOES = [
    E('bat', 'Bat', 10, 8, 92, 6, 1, 'weave', '#9b7bff'), E('slime', 'Slime', 13, 22, 52, 8, 2, 'walk', '#5fd068'), E('wisp', 'Wisp', 12, 32, 76, 10, 3, 'weave', '#7df9ff'),
    E('brute', 'Brute', 22, 150, 42, 16, 8, 'walk', '#ff5d5d', { heavy: 1 }), E('rattler', 'Rattler', 12, 16, 66, 7, 1, 'walk', '#e9e3cf'), E('boo', 'Boo', 13, 28, 58, 9, 3, 'ghost', '#c9d6ff'), E('digger', 'Digger', 14, 44, 70, 11, 4, 'dig', '#b98a5e'),
    E('crab', 'Crab', 14, 34, 60, 9, 3, 'weave', '#ff8a5c', { shield: 1 }), E('gull', 'Gull', 11, 12, 130, 7, 1, 'fly', '#eef4ff'), E('jelly', 'Jelly', 15, 30, 46, 8, 2, 'walk', '#ff9ad5', { split: 2 }), E('barrel', 'Barrel', 15, 52, 44, 13, 4, 'charge', '#c98b4a'), E('puffer', 'Puffer', 14, 26, 50, 8, 3, 'walk', '#ffd35c', { spikes: 6 }),
    E('snowman', 'Snowman', 15, 40, 40, 8, 4, 'shoot', '#f2f7ff'), E('slider', 'Slider', 12, 24, 58, 9, 2, 'charge', '#4a6fa8'), E('yak', 'Yak', 23, 170, 40, 16, 8, 'walk', '#a9764f', { heavy: 1 }), E('flake', 'Flake', 10, 13, 84, 5, 1, 'weave', '#bfeaff', { slowy: 1 }),
    E('buzzer', 'Buzzer', 9, 9, 120, 5, 1, 'fly', '#9aa7bd'), E('fuel', 'Walking Fuel', 14, 30, 62, 18, 3, 'bomb', '#ff6a4d'), E('guard', 'Tin Guard', 14, 44, 42, 9, 4, 'shoot', '#a8b8cc'), E('zoomer', 'Zoomer', 12, 26, 52, 10, 2, 'charge', '#ffcf40'),
    E('shroom', 'Shroomer', 14, 30, 44, 8, 2, 'walk', '#e8534f', { cloud: 1 }), E('hound', 'Night Hound', 13, 22, 100, 9, 2, 'walk', '#6d7cc4'), E('owl', 'Hooter', 13, 28, 88, 9, 3, 'charge', '#b08a62'), E('stump', 'Stump', 23, 180, 36, 17, 8, 'walk', '#8a6240', { heavy: 1 }), E('spider', 'Leggy', 13, 26, 60, 9, 3, 'jump', '#7a5cff'),
    E('rat', 'Rat', 9, 9, 104, 5, 1, 'walk', '#a2a6b8'), E('bin', 'Bin Biter', 18, 95, 30, 11, 7, 'nest', '#4fae7b', { heavy: 1, kid: 'rat' }), E('flicker', 'Flicker', 12, 26, 64, 9, 3, 'ghost', '#ff4fd8'), E('cone', 'Coney', 13, 34, 56, 9, 2, 'walk', '#ff8b2e', { shield: 1 }), E('vacuum', 'Dusty', 13, 40, 96, 6, 5, 'thief', '#d7dde8'),
    E('alien', 'Little Green', 12, 18, 68, 8, 1, 'walk', '#7be35a'), E('saucer', 'Saucer', 14, 36, 54, 9, 4, 'shoot', '#9fb4ff'), E('moonworm', 'Moon Worm', 14, 48, 72, 11, 4, 'dig', '#d79bff'), E('crystal', 'Crystal', 15, 34, 48, 9, 3, 'walk', '#5ce8e0', { split: 3 }), E('hopper', 'Hopper', 12, 22, 62, 9, 2, 'jump', '#ffb3c9'),
    E('spark', 'Sparky', 12, 24, 74, 16, 3, 'bomb', '#ffe94d'), E('goo', 'Green Goo', 14, 32, 46, 8, 2, 'walk', '#9dff4a', { trail: 1 }), E('glitch', 'Glitch', 12, 28, 70, 9, 3, 'ghost', '#4dffd2'), E('corebot', 'Core Guard', 22, 160, 40, 17, 8, 'walk', '#7a8cff', { heavy: 1, shield: 1 }), E('fixer', 'Fixer', 13, 40, 50, 7, 5, 'heal', '#ff7a9c'),
  ];
  NS.FOES.forEach((f, i) => { f.i = i; });
  NS.foe = id => NS.FOES.findIndex(f => f.id === id);

  // ======================= Bosses =======================
  // moves: slam, charge, fan, spiral, rain, ring, laser, summon, jump, cross, bombs, dig. They take turns; before each one you see where it will hit.
  const Bo = (id, name, r, hp, sp, dmg, moves, color, kid, tip) => ({ id, name, r, hp, sp, dmg, moves: moves.split(' '), color, kid, tip });
  NS.BOSSES = [
    Bo('king', 'Shadow King', 40, 1800, 52, 20, 'slam summon charge', '#6b3fa8', 'bat', 'Step out of the red circle, then hit back.'),
    Bo('bell', 'The Bell Ringer', 42, 5400, 50, 22, 'ring slam ring summon', '#c9a227', 'rattler', 'Every ring has a gap. Walk through it.'),
    Bo('ink', 'Captain Ink', 42, 1500, 54, 20, 'rain fan summon', '#4a5fd0', 'gull', 'Keep walking while the ink falls.'),
    Bo('crane', 'Iron Crane', 44, 7500, 38, 24, 'jump cross fan', '#e0912f', 'barrel', 'Watch the shadow: that is where it lands.'),
    Bo('moth', 'Lamp Moth', 38, 1900, 58, 18, 'spiral charge fan', '#d9b3ff', 'flake', 'Circle with the spiral, not against it.'),
    Bo('yeti', 'Grandpa Frost', 46, 9500, 46, 24, 'charge rain slam charge', '#dbefff', 'slider', 'He rushes in a straight line. Step aside.'),
    Bo('bomber', 'Night Bomber', 46, 8800, 60, 22, 'bombs fan bombs summon', '#7f8da3', 'buzzer', 'Bombs fall in a row. Walk sideways.'),
    Bo('oak', 'Old Oak', 48, 6500, 34, 24, 'cross summon ring rain', '#6f9a4a', 'shroom', 'Roots come up along the red lines.'),
    Bo('truck', 'Garbage King', 46, 8800, 48, 24, 'charge charge summon slam', '#3f9b75', 'rat', 'He rushes twice in a row.'),
    Bo('worm', 'The Big Worm', 42, 1700, 50, 20, 'dig spiral dig ring', '#c07bff', 'alien', 'The ground shakes where it comes up.'),
    Bo('mother', 'Mothership', 48, 5200, 54, 24, 'laser summon spiral laser', '#8fa6ff', 'saucer', 'First the thin line, then the ray.'),
    Bo('core', 'The Core', 46, 2900, 52, 26, 'spiral ring laser rain', '#59ffb0', 'spark', 'It knows four attacks. Stay calm and watch the red.'),
  ];

  // ======================= Maps =======================
  // foes: [who, from which second, how often]. boss: at half time and at 9:00. solid: things you walk around (kind, size, how many: 0 to 1)
  const M = (id, icon, name, rule, line, ground, solid, boss, foes) => ({ id, icon, name, rule, line, ground, solid, boss, foes: foes.map(([a, b, c]) => [NS.foe(a), b, c]) });
  NS.MAPS = [
    M('grave', '🪦', 'Old Graveyard', 'fog', 'Fog comes at 3:00 and 7:00. Light is worth double in it.', ['#1c3a33', '#1f4038', '#19342e', '#2c5548'], [['stone', 15, .34], ['tree', 17, .12]], ['king', 'bell'],
      [['bat', 0, 10], ['slime', 25, 8], ['rattler', 60, 9], ['wisp', 110, 7], ['boo', 150, 5], ['brute', 190, 2.4], ['digger', 260, 4]]),
    M('harbor', '⚓', 'Iron Harbor', 'tide', 'Every minute the tide pushes everything to one side.', ['#23405a', '#274764', '#1f3a52', '#3a6485'], [['box', 34, .3], ['barrels', 16, .2]], ['ink', 'crane'],
      [['crab', 0, 7], ['gull', 0, 8], ['jelly', 40, 7], ['barrel', 110, 5], ['puffer', 170, 6], ['brute', 230, 2.5]]),
    M('snow', '❄️', 'Snow Base', 'ice', 'The ground is ice: you slide.', ['#54779c', '#5b80a6', '#4d6f93', '#8fb3d3'], [['rock', 22, .22], ['pine', 18, .2]], ['moth', 'yeti'],
      [['flake', 0, 7], ['slider', 20, 7], ['snowman', 80, 2.8], ['wisp', 140, 6], ['yak', 180, 2.6], ['bat', 0, 5]]),
    M('airfield', '✈️', 'Night Airfield', 'planes', 'Planes land here. Lure the swarm onto the runway.', ['#333c4a', '#384252', '#2e3643', '#566377'], [['barrels', 16, .2], ['rock', 20, .08]], ['king', 'bomber'],
      [['buzzer', 0, 9], ['zoomer', 15, 7], ['guard', 80, 4], ['fuel', 120, 5], ['rattler', 60, 7], ['corebot', 210, 2.2]]),
    M('forest', '🌲', 'Deep Forest', 'fire', 'Campfires heal you until they burn out.', ['#1d3f27', '#21472c', '#193822', '#33663f'], [['pine', 19, .5], ['log', 18, .16]], ['worm', 'oak'],
      [['shroom', 0, 7], ['hound', 20, 8], ['bat', 0, 6], ['owl', 90, 5], ['spider', 140, 6], ['stump', 180, 2.6]]),
    M('city', '🏙', 'Sleeping City', 'cars', 'Robot cars race through the streets and hit everything.', ['#2b2f45', '#30344c', '#262a3e', '#4b5170'], [['lamp', 9, .3], ['box', 30, .14]], ['moth', 'truck'],
      [['rat', 0, 10], ['cone', 25, 7], ['flicker', 90, 5], ['bin', 120, 2.2], ['vacuum', 150, 2], ['hound', 180, 6], ['brute', 220, 2.4]]),
    M('moon', '🌙', 'Moon Base', 'meteor', 'Everything you push flies twice as far. Stay out of the meteor circles.', ['#4a4d66', '#50536e', '#44475e', '#75799b'], [['rock', 24, .24], ['crater', 0, .3]], ['worm', 'mother'],
      [['alien', 0, 10], ['hopper', 20, 7], ['saucer', 80, 4], ['crystal', 110, 6], ['moonworm', 180, 5], ['corebot', 230, 2.2]]),
    M('reactor', '☢️', 'Old Reactor', 'pulse', 'Your weapons fire 15% faster. Every 40 seconds a wave rolls out: find its gap.', ['#26343a', '#2a3a41', '#222e34', '#3f5a5f'], [['pillar', 22, .26], ['barrels', 16, .22]], ['ink', 'core'],
      [['goo', 0, 9], ['spark', 25, 6], ['glitch', 70, 6], ['fixer', 130, 2.4], ['corebot', 170, 2.6], ['buzzer', 40, 6]]),
  ];

  // ✏️ EDIT: some maps are nastier than others. This number evens it out: above 1 makes the enemies there tougher, below 1 weaker
  [1.28, .99, .8, .79, 1.02, 1.05, .87, .95].forEach((v, i) => { NS.MAPS[i].tough = v; });

  // ======================= How hard =======================
  // hp, count, speed, damage of the enemies, coins for you. ✏️ EDIT: make the first one easier or harder
  NS.STEPS = [
    { name: 'Calm night', hp: 0.74, count: 0.74, sp: 0.86, dmg: 0.5, coins: 1, line: 'Good for your first nights. You get up again once.', soft: 1 },
    { name: 'Normal night', hp: 0.79, count: 0.84, sp: 0.92, dmg: 0.64, coins: 1.3, line: 'The swarm is awake.' },
    { name: 'Loud night', hp: 0.88, count: 0.92, sp: 0.95, dmg: 0.69, coins: 1.6, line: 'More of them, and tougher.' },
    { name: 'Wild night', hp: 1.32, count: 1.03, sp: 0.985, dmg: 0.9, coins: 2, line: 'Twice as many chiefs.', chiefs: 2 },
    { name: 'Red night', hp: 1.56, count: 1.13, sp: 1.02, dmg: 1.01, coins: 2.5, line: 'Hearts are rare.', chiefs: 2, hearts: .4 },
    { name: 'Storm night', hp: 1.68, count: 1.2, sp: 1.04, dmg: 1.06, coins: 3, line: 'Bosses come in pairs.', chiefs: 2, hearts: .4, pairs: 1 },
    { name: 'Endless dark', hp: 1.88, count: 1.32, sp: 1.07, dmg: 1.13, coins: 3.8, line: 'Only for heroes with a full shop.', chiefs: 3, hearts: .4, pairs: 1 },
    { name: 'Last night', hp: 2.25, count: 1.45, sp: 1.1, dmg: 1.24, coins: 5, line: 'Nobody has seen the sun come up here.', chiefs: 3, hearts: .25, pairs: 1 },
  ];

  // ======================= The shop: for coins, forever =======================
  // [id, icon, name, one line, how many steps, first price, what one step adds]
  NS.SHOP = [
    ['might', '💪', 'Strong arms', '5% more damage', 5, 60, { might: .05 }], ['hp', '❤️', 'Good breakfast', '+10 health', 5, 50, { hp: 10 }], ['speed', '👟', 'New laces', 'Walk 3% faster', 4, 70, { speed: .03 }],
    ['haste', '⏱️', 'Warm hands', 'Weapons fire 3% faster', 4, 90, { haste: .03 }], ['area', '🔎', 'Wide angle', 'Weapons are 4% bigger', 4, 80, { area: .04 }], ['magnet', '🧲', 'Long arms', 'Light comes from 20% farther', 3, 60, { magnet: .2 }],
    ['wise', '📖', 'Homework', 'Learn 5% more from light', 4, 80, { wise: .05 }], ['greed', '🪙', 'Deep pockets', '10% more coins', 4, 70, { greed: .1 }], ['armor', '🛡️', 'Thick jacket', 'Every hit hurts 1 less', 2, 220, { armor: 1 }],
    ['regen', '🌿', 'Plasters', 'Heals 0.2 every second', 3, 120, { regen: .2 }], ['luck', '🌱', 'Lucky sock', '10% more luck', 3, 90, { luck: .1 }], ['reroll', '🔄', 'New cards', 'One more reroll a night', 3, 80, { reroll: 1 }],
    ['ban', '✕', 'Never again', 'Throw one more card out for good', 3, 80, { ban: 1 }], ['start', '⬆', 'Head start', 'Begin with one level more', 2, 250, { start: 1 }], ['candle', '🔥', 'Spare candle', 'Get up again once a night', 1, 600, { candle: 1 }],
    ['card', '🃏', 'Big hand', 'Always one card more to pick from', 1, 900, { cards: 1 }], ['slot', '🎒', 'Bigger backpack', 'Room for a sixth weapon', 1, 1200, { slot: 1 }],
  ];
  NS.price = (item, have) => Math.round(item[5] * Math.pow(1.75, have) / 5) * 5;

  // ======================= Twists for the night of the day =======================
  NS.TWISTS = [
    { id: 'rush', name: 'Double speed', line: 'You and the swarm are 25% faster.' }, { id: 'giant', name: 'Giants', line: 'Fewer enemies, but big ones.' }, { id: 'coins', name: 'Coin rain', line: 'Three times as many coins.' },
    { id: 'glass', name: 'Glass night', line: 'You hit twice as hard, and so do they.' }, { id: 'swarm', name: 'Real swarm', line: 'Twice as many enemies, half as tough.' }, { id: 'gift', name: 'Birthday', line: 'A present every 90 seconds.' }, { id: 'tiny', name: 'Three weapons', line: 'Only room for three weapons.' },
  ];
  if (typeof module !== 'undefined') module.exports = NS;
})(typeof window !== 'undefined' ? window : globalThis);
