'use strict';
// Hold the Road: everything you can change without touching the rules. Towers, enemies, maps, missions and the camp.
// (Node reads this file too: a computer player tests every map with it.)
const RoadData = (() => {
  // ✏️ EDIT: the towers. cost = coins, range and splash = in tiles, rate = shots a second, dmg = damage of one hit.
  // up = level 2. a and b = the two ways it can go, a2 and b2 = their last step: [name, what's new, coins, new numbers].
  const towers = {
    gun: { name: 'Gun', cost: 70, line: 'Quick little shots, also at things that fly. Weak against armor.',
      st: { do: 'shoot', shot: 'bullet', range: 2.4, rate: 4, dmg: 5, air: 1, ground: 1, hp: 100 }, up: ['Level 2', 'Hits much harder', 60, { dmg: 8, rate: 4.4, hp: 130 }],
      a: ['Storm gun', 'Shoots at 2 enemies at once', 170, { many: 2, dmg: 11, rate: 4.8, hp: 180 }], a2: ['Hurricane', 'Shoots at 4 enemies at once', 420, { many: 4, dmg: 17, rate: 5.2, range: 2.7, hp: 240 }],
      b: ['Sniper', 'Sees very far. One heavy shot that goes through armor', 180, { shot: 'ray', range: 5, rate: .6, dmg: 105, ap: 1, mode: 'strong', hp: 160 }], b2: ['Eagle eye', 'Three times the damage, and the target stops for a moment', 450, { dmg: 320, range: 6, rate: .65, stun: .5, hp: 220 }] },
    cannon: { name: 'Cannon', cost: 110, line: 'Strong shells against armor. Can\'t hit things that fly.',
      st: { do: 'shoot', shot: 'ball', range: 2.5, rate: .9, dmg: 40, ap: .4, splash: .5, ground: 1, hp: 130 }, up: ['Level 2', 'Bigger shells', 90, { dmg: 66, rate: .95, splash: .6, hp: 170 }],
      a: ['Armor breaker', 'Every hit takes away armor for good', 210, { dmg: 145, strip: 5, range: 2.8, hp: 220 }], a2: ['Can opener', 'Huge hits, takes away much more armor', 520, { dmg: 360, strip: 12, rate: 1, range: 3, hp: 300 }],
      b: ['Blast cannon', 'Big explosions that push enemies back', 200, { splash: 1.1, dmg: 76, push: .3, hp: 220 }], b2: ['Earthquake', 'Even bigger, pushes them far back', 480, { splash: 1.45, dmg: 165, push: .5, rate: 1, hp: 300 }] },
    freeze: { name: 'Freezer', cost: 90, line: 'Cold air slows down everything around it.',
      st: { do: 'cold', range: 1.7, slow: .3, dps: 1.5, hp: 100 }, up: ['Level 2', 'Colder, and reaches farther', 70, { range: 2, slow: .4, dps: 2.5, hp: 130 }],
      a: ['Deep freeze', 'Every few seconds everything near it freezes solid', 180, { ice: 4.6, iceTime: 1.1, hp: 180 }], a2: ['Ice age', 'Freezes longer, and it hurts', 400, { ice: 4, iceTime: 1.9, iceDmg: 55, range: 2.3, hp: 240 }],
      b: ['Brittle ice', 'Cold enemies take 25% more damage', 180, { weak: .25, slow: .45, hp: 180 }], b2: ['Glass', 'Cold enemies take 50% more damage', 380, { weak: .5, slow: .5, range: 2.4, dps: 6, hp: 240 }] },
    rocket: { name: 'Rockets', cost: 150, line: 'Rockets chase their target. Best against things that fly.',
      st: { do: 'missile', range: 3.3, rate: .8, dmg: 32, splash: .5, airx: 1.6, air: 1, ground: 1, mode: 'air', hp: 110 }, up: ['Level 2', 'Stronger rockets', 110, { dmg: 50, rate: .85, range: 3.6, hp: 150 }],
      a: ['Rocket rain', '5 rockets at a time, each at its own target', 230, { salvo: 5, dmg: 26, rate: .6, hp: 200 }], a2: ['Rocket storm', '9 rockets at a time', 540, { salvo: 9, dmg: 36, rate: .68, range: 4, hp: 260 }],
      b: ['Big one', 'One giant rocket that reaches the whole map', 260, { shot: 'big', range: 40, rate: .165, dmg: 360, splash: 1.1, mode: 'strong', hp: 200 }], b2: ['Bigger one', 'Almost three times the damage', 620, { dmg: 1000, rate: .185, splash: 1.4, hp: 260 }] },
    tank: { name: 'Your tank', cost: 230, line: 'Tap it, then tap where it should drive. It runs over small things.', max: 3,
      st: { do: 'tank', range: 2.2, rate: 1.3, dmg: 30, splash: .35, ground: 1, speed: 1.7, ram: 35, hp: 420 }, up: ['Level 2', 'A bigger gun and more armor', 150, { dmg: 47, rate: 1.4, hp: 650 }],
      a: ['Iron wall', 'Enemies on the road can\'t get past it', 260, { wall: 1, dmg: 78, rate: 1.15, hp: 1700, speed: 1.3 }], a2: ['Fortress', 'Hard to break, with a huge gun', 620, { dmg: 200, rate: 1.2, splash: .7, hp: 5000, ram: 90 }],
      b: ['Raider', 'Fast, shoots quickly, also at things that fly', 260, { dmg: 27, rate: 4.2, splash: 0, air: 1, speed: 3, ram: 90, range: 2.5, hp: 800 }], b2: ['Wolf', 'Twice as strong, with rockets', 600, { dmg: 46, rate: 5, pods: 90, speed: 3.6, ram: 200, range: 2.8, hp: 1200 }] },
    mines: { name: 'Mine layer', cost: 120, line: 'Keeps putting mines on the road next to it.',
      st: { do: 'mines', range: 2, every: 3.4, max: 5, dmg: 62, splash: .65, ground: 1, hp: 120 }, up: ['Level 2', 'Better mines, and more of them', 90, { every: 3, max: 7, dmg: 98, hp: 160 }],
      a: ['Heavy mines', 'Few, but they stop what they hit', 200, { every: 4.4, max: 5, dmg: 310, splash: 1, stun: .8, hp: 210 }], a2: ['Monster mines', 'Almost three times the damage', 480, { dmg: 860, splash: 1.2, stun: 1.2, hp: 280 }],
      b: ['Jumping mines', 'Twice as many. They also jump at things that fly', 190, { every: 1.7, max: 12, dmg: 112, air: 1, hp: 210 }], b2: ['Triple mines', 'Every mine works three times', 450, { charges: 3, dmg: 160, max: 14, range: 2.4, hp: 280 }] },
    laser: { name: 'Laser', cost: 210, line: 'The longer the beam burns, the stronger it gets. Armor doesn\'t help.',
      st: { do: 'laser', range: 2.6, dps: 31, ramp: 3, air: 1, ground: 1, hp: 110 }, up: ['Level 2', 'A stronger beam', 160, { dps: 50, range: 2.8, hp: 150 }],
      a: ['Prism', 'The beam jumps on to 2 more enemies', 280, { hop: 2, dps: 62, hp: 200 }], a2: ['Rainbow', 'It jumps on to 5 more', 640, { hop: 5, dps: 102, range: 3.1, hp: 260 }],
      b: ['Cutter', 'Burns through everything in one long line', 280, { cut: 4.2, range: 4.2, dps: 84, hp: 200 }], b2: ['Sun cutter', 'Longer, and more than twice as hot', 640, { cut: 5.2, range: 5.2, dps: 172, hp: 260 }] },
    radar: { name: 'Radar', cost: 110, line: 'Shows hidden enemies. Towers near it see farther.',
      st: { do: 'radar', range: 2.7, boost: .12, hp: 90 }, up: ['Level 2', 'Reaches farther, helps more', 80, { range: 3.2, boost: .2, hp: 120 }],
      a: ['Command post', 'Towers near it also shoot 20% faster', 190, { fast: .2, hp: 170 }], a2: ['War room', 'Towers near it shoot 40% faster', 420, { fast: .4, range: 3.6, boost: .25, hp: 230 }],
      b: ['Sky eye', 'Shows everything hidden. Enemies near it take 20% more damage', 220, { sky: 1, weak: .2, hp: 170 }], b2: ['Marker', 'Enemies near it take 40% more damage', 460, { weak: .4, range: 4.2, hp: 230 }] },
    arty: { name: 'Artillery', cost: 180, line: 'Shoots very far, but not close by. You can aim it at one spot.',
      st: { do: 'lob', range: 5.2, min: 1.5, rate: .31, dmg: 78, splash: .95, ground: 1, deep: 1, hp: 120 }, up: ['Level 2', 'Bigger shells', 130, { dmg: 124, range: 5.8, hp: 160 }],
      a: ['Cluster shells', 'Every shell falls apart into 5 small bombs', 250, { bits: 5, dmg: 74, splash: .7, hp: 210 }], a2: ['Carpet', '9 small bombs, much stronger', 580, { bits: 9, dmg: 125, rate: .36, hp: 270 }],
      b: ['Fire shells', 'The ground keeps burning', 240, { dmg: 125, fire: 46, fireTime: 4, hp: 210 }], b2: ['Volcano', 'A bigger, hotter, longer fire', 560, { dmg: 190, fire: 125, fireTime: 6, splash: 1.25, hp: 270 }] },
    jam: { name: 'Jammer', cost: 140, line: 'Turns off shields, healers and enemy guns near it.',
      st: { do: 'jam', range: 2.2, slow: .12, hp: 110 }, up: ['Level 2', 'Reaches farther', 100, { range: 2.7, slow: .18, hp: 150 }],
      a: ['Short circuit', 'Every 5 seconds everything near it stops', 230, { pulse: 5, stun: 1, hp: 200 }], a2: ['Blackout', 'Stops them longer, and it hurts', 500, { pulse: 4.6, stun: 1.8, zap: 90, range: 3, hp: 260 }],
      b: ['Hacker', 'Takes over an enemy. It turns around and fights for you', 280, { hack: 13, hp: 200 }], b2: ['Master hacker', 'Takes over twice as many, also big ones', 600, { hack: 6.5, big: 1, range: 3, hp: 260 }] },
    fix: { name: 'Repair crew', cost: 100, line: 'Repairs the towers near it.',
      st: { do: 'fix', range: 2.2, heal: 11, hp: 150 }, up: ['Level 2', 'Works twice as fast', 70, { heal: 24, range: 2.6, hp: 200 }],
      a: ['Scrap yard', 'Enemies that fall near it give 30% more coins', 150, { scrap: .3, hp: 260 }], a2: ['Gold mine', '60% more coins', 320, { scrap: .6, range: 3, hp: 320 }],
      b: ['Road block', 'Builds a wall on the road that stops enemies', 180, { block: 380, every: 14, hp: 260 }], b2: ['Spike wall', 'A much stronger wall that hurts', 400, { block: 1500, spike: 45, every: 12, hp: 320 }] },
    field: { name: 'Airfield', cost: 260, line: 'Its plane circles wherever you send it, as far as you like.',
      st: { do: 'field', fly: 'scout', planes: 1, range: 1.6, dmg: 17, rate: 3.2, air: 1, ground: 1, hp: 160 }, up: ['Level 2', 'A stronger plane', 180, { dmg: 27, rate: 3.4, hp: 210 }],
      a: ['Bomber', 'Drops bombs on the road below it', 320, { fly: 'bomb', dmg: 108, rate: 1.8, splash: .85, air: 0, hp: 270 }], a2: ['Bomber pair', 'Two bombers with bigger bombs', 700, { planes: 2, dmg: 165, splash: 1, hp: 340 }],
      b: ['Fighters', 'Two fast jets. They see hidden enemies, best against things that fly', 300, { fly: 'jet', planes: 2, dmg: 25, rate: 3, airx: 1.8, see: 1, range: 1.8, hp: 270 }], b2: ['Jet squad', 'Four jets', 680, { planes: 4, dmg: 46, hp: 340 }] },
    pawn: { name: 'Pawn', cost: 45, line: 'Hits the 4 corners next to it. After 40 enemies it becomes a queen!', chess: 1,
      st: { do: 'pawn', range: 1.6, rate: 1.1, dmg: 11, ground: 1, promo: 40, ap: .5, hp: 90 }, up: ['Level 2', 'Hits harder', 35, { dmg: 20, hp: 120 }],
      a: ['Pawn wall', 'Stronger for every pawn next to it', 90, { team: .3, dmg: 36, hp: 300 }], a2: ['Steel wall', 'Much stronger together', 200, { team: .5, dmg: 75, hp: 700 }],
      b: ['Runner', 'Needs only 20 enemies to become a queen', 90, { promo: 20, dmg: 33, rate: 1.3, hp: 160 }], b2: ['Last step', 'Hits all 8 tiles around it, needs only 12', 200, { promo: 12, dmg: 55, eight: 1, rate: 1.4, hp: 200 }] },
    knight: { name: 'Knight', cost: 170, line: 'Jumps like in chess: two tiles ahead, one to the side. Lands hard.', chess: 1,
      st: { do: 'knight', range: 2.7, every: 1.9, dmg: 62, splash: .7, stun: .25, ground: 1, hp: 130 }, up: ['Level 2', 'Lands harder', 120, { dmg: 102, hp: 170 }],
      a: ['Fork', 'Hits 2 places at once', 240, { forks: 2, dmg: 138, hp: 220 }], a2: ['Royal fork', 'Hits 4 places at once', 560, { forks: 4, dmg: 235, every: 1.8, hp: 280 }],
      b: ['War horse', 'Jumps on from hit to hit, up to 3 times', 240, { chain: 3, dmg: 122, hp: 220 }], b2: ['Wild horse', 'Up to 6 jumps', 560, { chain: 6, dmg: 225, every: 1.7, hp: 280 }] },
    rook: { name: 'Rook', cost: 190, line: 'Shoots along its whole row or column, through everything.', chess: 1,
      st: { do: 'line', range: 16, dirs: 4, rate: .65, dmg: 21, ground: 1, hp: 200 }, up: ['Level 2', 'Hits harder', 130, { dmg: 36, hp: 260 }],
      a: ['Castle', 'Shoots all 4 ways at once and protects the towers next to it', 260, { all: 1, guard: 1, dmg: 62, hp: 500 }], a2: ['High castle', 'Twice the damage', 580, { dmg: 160, rate: .72, hp: 800 }],
      b: ['Charging rook', 'Rolls down the road itself and pushes everything back', 260, { charge: 1, dmg: 145, rate: .26, push: .8, hp: 400 }], b2: ['Bulldozer', 'More than twice the damage, sooner back', 560, { dmg: 420, rate: .31, push: 1.2, hp: 600 }] },
    queen: { name: 'Queen', cost: 480, line: 'Shoots 8 ways, as far as the map goes. Also at things that fly.', chess: 1,
      st: { do: 'line', range: 16, dirs: 8, rate: 1, dmg: 48, air: 1, ground: 1, hp: 260 }, up: ['Level 2', 'Hits harder', 320, { dmg: 86, hp: 340 }],
      a: ['Star queen', 'Shoots all 8 ways at once', 520, { all: 1, dmg: 112, hp: 440 }], a2: ['Supernova', 'Twice the damage', 1100, { dmg: 300, rate: 1.1, hp: 600 }],
      b: ['Royal court', 'All chess pieces near her are 35% faster', 450, { court: .35, dmg: 145, hp: 440 }], b2: ['Grand court', '70% faster', 900, { court: .7, dmg: 300, hp: 600 }] },
    wall: { name: 'Block', cost: 12, line: 'Just a block. Enemies have to go around it.', st: { do: 'none', range: 0, hp: 300 }, only: 'open' }
  };

  // ✏️ EDIT: the enemies. hearts = what you lose when it gets through, threat = how much of a wave it takes up.
  const foes = {
    truck: { name: 'Truck', hp: 45, speed: 1, coin: 6, hearts: 1, threat: 1, gap: .9, size: .3, line: 'Nothing special, but there are a lot of them.', weak: 'Everything works' },
    buggy: { name: 'Buggy', hp: 27, speed: 1.9, coin: 5, hearts: 1, threat: .9, gap: .5, size: .24, line: 'Very fast, breaks easily.', weak: 'Gun, freezer' },
    tank: { name: 'Tank', hp: 125, speed: .75, armor: 8, coin: 15, hearts: 2, threat: 3.3, gap: 1.4, size: .36, line: 'Small shots just bounce off.', weak: 'Cannon, laser, sniper' },
    heavy: { name: 'Heavy tank', hp: 430, speed: .5, armor: 17, coin: 42, hearts: 4, threat: 10, gap: 2.6, size: .45, line: 'Slow, with very thick armor.', weak: 'Armor breaker, laser, heavy mines' },
    box: { name: 'Box truck', hp: 150, speed: .8, armor: 2, coin: 9, hearts: 2, threat: 5, gap: 1.8, size: .38, burst: ['buggy', 4], line: 'Break it and 4 buggies jump out.', weak: 'Freezer, explosions' },
    cube: { name: 'Big cube', hp: 230, speed: .7, coin: 10, hearts: 3, threat: 7, gap: 2.2, size: .4, burst: ['cube2', 2], line: 'Falls apart into 2 smaller cubes, and those into 2 more.', weak: 'Explosions, prism laser' },
    cube2: { name: 'Cube', hp: 95, speed: .95, coin: 6, hearts: 2, threat: 2.4, gap: 1, size: .3, burst: ['cube3', 2], hide: 1 },
    cube3: { name: 'Small cube', hp: 36, speed: 1.3, coin: 3, hearts: 1, threat: .8, gap: .6, size: .22, hide: 1 },
    drone: { name: 'Drone', hp: 20, speed: 1.5, air: 1, coin: 4, hearts: 1, threat: .8, gap: .35, size: .22, line: 'Small, and never alone. Flies straight to your base.', weak: 'Rockets, gun' },
    heli: { name: 'Helicopter', hp: 135, speed: .95, armor: 2, air: 1, coin: 16, hearts: 2, threat: 4, gap: 1.6, size: .38, gun: { r: 1.7, dmg: 9, every: 1 }, line: 'Flies over everything and shoots at your towers.', weak: 'Rockets, fighters' },
    bomber: { name: 'Bomber', hp: 310, speed: .85, armor: 3, air: 1, coin: 28, hearts: 3, threat: 7.5, gap: 2.6, size: .5, bombs: { every: 1.1, dmg: 45, r: .85 }, line: 'Drops bombs on the towers below it.', weak: 'Rockets, fighters, laser' },
    ghost: { name: 'Ghost car', hp: 72, speed: 1.15, hidden: 1, coin: 12, hearts: 1, threat: 2.4, gap: 1, size: .3, line: 'Towers can\'t see it, only a radar can.', weak: 'Radar, freezer, mines' },
    shield: { name: 'Shield truck', hp: 120, speed: .8, armor: 2, coin: 20, hearts: 2, threat: 4.6, gap: 3, size: .34, few: 1, bubble: { r: 1.7, sh: 42, every: 6 }, line: 'Puts a shield around everybody near it.', weak: 'Jammer, sniper' },
    mender: { name: 'Repair van', hp: 125, speed: .85, coin: 18, hearts: 2, threat: 4, gap: 3, size: .33, few: 1, heal: { r: 1.8, hps: 15 }, line: 'Repairs the others while they drive.', weak: 'Jammer, sniper' },
    horn: { name: 'Horn car', hp: 115, speed: 1, coin: 17, hearts: 2, threat: 3.6, gap: 3, size: .32, few: 1, boost: { r: 1.9, x: 1.4 }, line: 'Its music makes everybody near it faster.', weak: 'Jammer, freezer' },
    spark: { name: 'Spark car', hp: 125, speed: .95, coin: 18, hearts: 2, threat: 4, gap: 2.4, size: .32, few: 1, zap: { r: 2.1, every: 4.6, time: 2.4 }, line: 'Turns off the tower next to it for a moment.', weak: 'Anything that shoots far, jammer' },
    launcher: { name: 'Rocket truck', hp: 175, speed: .7, armor: 3, coin: 22, hearts: 2, threat: 4.8, gap: 2.2, size: .37, gun: { r: 3, dmg: 34, every: 2.8, rocket: 1 }, line: 'Shoots rockets at your towers from far away.', weak: 'Artillery, jammer, repair crew' },
    digger: { name: 'Digger', hp: 205, speed: .8, armor: 4, coin: 21, hearts: 2, threat: 5, gap: 1.9, size: .36, dig: { every: 5, time: 3 }, line: 'Dives under the road. Nothing sees it down there.', weak: 'Mines, artillery, freezer' },
    boat: { name: 'Gunboat', hp: 165, speed: .75, armor: 2, coin: 17, hearts: 2, threat: 4.2, gap: 1.9, size: .38, on: 'water', gun: { r: 2, dmg: 9, every: 1 }, line: 'Comes down the river and shoots at your towers.', weak: 'Anything near the water' },
    engine: { name: 'Train', hp: 520, speed: .55, armor: 9, coin: 45, hearts: 5, threat: 24, gap: 14, size: .42, on: 'rail', wagons: 5, line: 'Stop the engine first, then the wagons roll slower.', weak: 'Cannon, mines, everything along the rails' },
    wagon: { name: 'Wagon', hp: 175, speed: .55, armor: 2, coin: 9, hearts: 2, threat: 3, gap: 1, size: .38, on: 'rail', burst: ['truck', 1], hide: 1 },
    stomper: { name: 'Stomper', boss: 1, hp: 1500, speed: .42, armor: 6, coin: 190, hearts: 10, threat: 50, gap: 9, size: .7, gun: { r: 2.6, dmg: 16, every: .8, part: 'gun' }, stomp: { every: 5, r: 1.7, time: 1.8 },
      parts: [['leg', 430], ['leg', 430], ['gun', 300], ['gun', 300]], line: 'A giant walker. Its steps shake your towers.', weak: 'Shoot off a leg to slow it down, and the guns to save your towers' },
    ship: { name: 'Land ship', boss: 1, hp: 2700, speed: .33, armor: 13, coin: 260, hearts: 12, threat: 75, gap: 12, size: .85, gun: { r: 3, dmg: 26, every: 1, part: 'gun' }, hatch: { every: 6, kind: 'truck', n: 2 },
      parts: [['leg', 600], ['leg', 600], ['gun', 380], ['gun', 380], ['gun', 380], ['hatch', 450]], line: 'A fortress on tracks. Trucks keep rolling out of the back.', weak: 'Close the back door first, then break the tracks' },
    crab: { name: 'Iron crab', boss: 1, hp: 2900, speed: .42, armor: 9, coin: 280, hearts: 12, threat: 80, gap: 12, size: .8, claw: { every: 4.5, r: 1.9, dmg: 200 },
      parts: [['leg', 420], ['leg', 420], ['leg', 420], ['leg', 420], ['claw', 480], ['claw', 480], ['shell', 900]], line: 'Its claws break towers, its shell stops almost everything.', weak: 'Crack the shell, then hit the soft part' },
    whale: { name: 'Sky whale', boss: 1, hp: 2500, speed: .36, armor: 4, air: 1, coin: 270, hearts: 12, threat: 80, gap: 12, size: .9, hatch: { every: 5.5, kind: 'drone', n: 3 }, bombs: { every: 1.4, dmg: 38, r: .9 },
      parts: [['leg', 380], ['leg', 380], ['leg', 380], ['leg', 380], ['hatch', 500], ['dome', 600]], line: 'A flying giant full of drones. Its dome keeps making new shields.', weak: 'Rockets and fighters. Pop the dome first' }
  };

  // ✏️ EDIT: how hard it is. hp and speed of the enemies, your hearts, coins at the start (all times the normal amount).
  const levels = {
    easy: { name: 'Easy', hp: .68, speed: .94, hearts: 25, start: 1.25, score: 1 },
    normal: { name: 'Normal', hp: 1, speed: 1, hearts: 20, start: 1, score: 1.5 },
    hard: { name: 'Hard', hp: 1.32, speed: 1.05, hearts: 15, start: 1, score: 2 },
    crazy: { name: 'Crazy', hp: 1.75, speed: 1.1, hearts: 10, start: 1, score: 3 }
  };

  // ✏️ EDIT: the maps, 16 tiles wide and 10 tall.
  // .ground  #road  S or 1 2 3 = start  B or a b = base  =bridge  D drawbridge  ~water  T tree  R rock  h hill (towers see farther)  i ice (enemies slide)  L lamp
  // pool = which enemies come, and from which wave on. power = how big the waves are. pay = more coins for every enemy (1.3 = 30% more). gives = towers you get here.
  const maps = [
    { id: 'first', name: 'First road', line: 'A quiet road. Learn how it works.', land: 'grass', waves: 10, power: 6, coins: 210, gives: ['gun', 'cannon', 'freeze'], at: [1.4, 8.3],
      pool: { truck: 1, buggy: 3, tank: 5 }, script: ['truck*6', 'truck*9', 'buggy*8', 'truck*10 buggy*4', 'tank*3', 'truck*12 buggy*6', 'tank*4 truck*8', 'buggy*20', 'tank*5 truck*10 buggy*6', 'heavy*1 tank*4 truck*10'],
      rows: ['................', '.T..........T...', 'S######.........', '......#....T....', '..T...#..#####..', '......#..#...#..', '...T..####...#..', '.............##B', '..T.....T.......', '................'] },
    { id: 'pines', name: 'Pine hill', line: 'Drones fly over the trees. Rockets help.', land: 'forest', waves: 12, power: 6.6, coins: 230, gives: ['rocket'], at: [4.2, 8],
      pool: { truck: 1, buggy: 2, drone: 3, tank: 4, heli: 8, box: 10 },
      rows: ['TT..TT....TTT..T', 'T..........T...T', 'S####..#####...T', '....#..#...#..T.', '.T..#..#.T.#....', '.TT.#..#...#..T.', '....####...#....', 'T..........####B', 'TT...T..T......T', 'TTT.TT.TTT..T.TT'] },
    { id: 'cross', name: 'Crossroads', line: 'Two roads that cross. Drive your own tank!', land: 'grass', waves: 13, power: 6.8, coins: 280, gives: ['tank', 'mines'], at: [7.2, 8.4],
      pool: { truck: 1, buggy: 2, tank: 3, box: 4, drone: 5, mender: 7, heli: 9, heavy: 11 },
      ways: ['0,3 8,3 8,6 15,6', '4,0 4,8 9,8 9,6 15,6'],
      rows: ['....2.......T...', '.T..#...........', '....#....T......', '1########....T..', '....#...#.......', '.T..#...#..T....', '....#...#######B', '....#....#......', '.T..######...T..', '................'] },
    { id: 'field', name: 'Open field', line: 'No road at all. Build a maze and make them walk.', land: 'meadow', waves: 14, power: 6.7, coins: 340, gives: ['laser'], at: [10.2, 7.9], open: 1,
      pool: { truck: 1, buggy: 2, cube: 4, tank: 5, drone: 6, box: 8, mender: 9, heavy: 12 },
      rows: ['................', '...R........R...', '................', '......R..R......', 'S..............B', '................', '......R..R......', '................', '...R........R...', '................'] },
    { id: 'night', name: 'Night shift', line: 'Towers only see what is in the light.', land: 'night', waves: 15, power: 7.1, pay: 1.1, coins: 270, gives: ['radar'], at: [13.4, 8.3], night: 1,
      pool: { truck: 1, buggy: 2, ghost: 3, tank: 4, drone: 5, box: 6, heli: 8, cube: 9, heavy: 11, mender: 12 },
      rows: ['................', 'S#######....T...', '..T....#........', '.......#..#####.', '.L.....#..#...#.', '.......####...#.', '..T......L....#.', '...############.', '...#.......T....', '...####B........'] },
    { id: 'bridge', name: 'Drawbridge', line: 'Tap the bridge to open it. Whoever is on it falls in.', land: 'grass', waves: 15, power: 9, coins: 280, gives: ['arty'], at: [14.4, 5.4], boss: { 15: 'stomper' },
      pool: { truck: 1, buggy: 2, tank: 3, box: 5, drone: 5, cube: 7, ghost: 8, heavy: 9, heli: 10, mender: 11 },
      rows: ['.......~~.......', '.T.####==#####..', '...#...~~....#..', 'S###...~~.T..#..', '...#...~~....#..', '...#.T.~~.####..', '...#...~~.#.....', '...####DD##..T..', '.T.....~~.#.....', '.......~~.####B.'] },
    { id: 'hills', name: 'High ground', line: 'Towers on a hill see farther.', land: 'rocky', waves: 16, power: 14.5, coins: 280, gives: ['jam', 'knight'], at: [11.4, 5.2],
      pool: { truck: 1, buggy: 2, tank: 3, shield: 4, horn: 6, drone: 6, box: 8, heli: 9, heavy: 10, ghost: 11, cube: 12, mender: 13 },
      rows: ['...........RR...', 'S########.....R.', '..R.....#.......', '..hhh...#..hhh..', '..hhh...#..hhh..', '........#.......', '.########.......', '.#....R...R.....', '.#############B.', '................'] },
    { id: 'rails', name: 'Railway', line: 'Here comes the train.', land: 'plain', waves: 16, power: 8.2, coins: 300, gives: ['fix'], at: [8.6, 5.6], rail: '0,5 15,5', boss: { 5: 'engine', 10: 'engine', 16: 'engine*2' },
      pool: { truck: 1, buggy: 2, digger: 3, tank: 4, launcher: 6, drone: 7, shield: 8, box: 9, heli: 11, heavy: 12, cube: 13 },
      ways: ['0,1 5,1 5,8 9,8 9,1 13,1 13,5 15,5'],
      rows: ['................', 'S#####...#####..', '.....#...#...#..', '.T...#.T.#...#..', '.....#...#...#..', '.....#...#...##B', '.....#...#......', '.T...#...#..T...', '.....#####......', '................'] },
    { id: 'river', name: 'Two rivers', line: 'Boats come too. The end of the river is your harbor.', land: 'grass', waves: 17, power: 7.2, pay: 1.15, coins: 340, gives: ['field'], at: [5.6, 5], water: '3.5,0 3.5,4 9.5,4 9.5,8 15,8', boss: { 17: 'stomper' },
      pool: { truck: 1, boat: 2, buggy: 3, tank: 4, bomber: 6, drone: 6, box: 7, digger: 8, launcher: 9, heavy: 11, shield: 12, ghost: 13, cube: 14 },
      rows: ['...~~...........', '...~~..########.', 'S##==###......#.', '...~~...T.....#.', '...~~~~~~~~...#.', '.T.......~~...#.', '..#######==####.', '..#..T...~~.....', '..#......~~~~~~~', '..####B.........'] },
    { id: 'front', name: 'Moving front', line: 'A clean wave pushes the front back. Every leak brings it closer.', land: 'mud', waves: 18, power: 8, coins: 330, gives: ['pawn', 'rook'], at: [2.4, 5.4], front: [4, 1, 9],
      pool: { truck: 1, tank: 2, buggy: 3, spark: 4, launcher: 5, heavy: 7, drone: 7, shield: 9, digger: 10, horn: 11, bomber: 12, cube: 13, mender: 14 },
      rows: ['................', '.....####...T...', '.T...#..#.......', 'S#####..#..####.', '........#..#..#.', '..T.....####..#.', '..............#.', '.....T..R.....##', '...............#', '.T..........T..B'] },
    { id: 'storm', name: 'Sandstorm', line: 'In a storm towers see less. A radar still sees everything.', land: 'desert', waves: 18, power: 9.4, coins: 300, gives: [], at: [1.4, 2.6], storm: [34, 11], boss: { 12: 'stomper', 18: 'ship' },
      pool: { truck: 1, buggy: 1, tank: 3, ghost: 4, horn: 5, box: 6, digger: 7, launcher: 8, heli: 9, heavy: 10, spark: 11, cube: 12, bomber: 14, shield: 15 },
      rows: ['..R...........R.', '.######...#####.', '.#....#...#...#.', 'S#.R..#...#.R.#.', '......#...#...#.', '......#.R.#...#.', '.R....#...#...#.', '......#####...#.', '..R...........#B', '.........R......'] },
    { id: 'ice', name: 'Ice pass', line: 'On the ice they slide past you quickly.', land: 'snow', waves: 18, power: 8.6, coins: 310, gives: [], at: [4, 1.8], boss: { 10: 'stomper', 18: 'crab' },
      pool: { truck: 1, buggy: 2, tank: 3, drone: 4, cube: 5, mender: 6, box: 7, heli: 8, horn: 9, heavy: 10, digger: 12, shield: 13, bomber: 14, spark: 15 },
      rows: ['T..T......T...T.', 'S###iiii###.....', '..........#..T..', '.T...T....#.....', '...###iii##.....', '...#.......T....', 'T..#..T.........', '...###iiiii###B.', '..T.....T.......', 'T.....T.....T..T'] },
    { id: 'two', name: 'Two bases', line: 'They come from the middle and go both ways.', land: 'city', waves: 18, power: 6, pay: 1.8, coins: 420, gives: ['queen'], at: [6.9, 2.5], boss: { 9: 'stomper', 18: 'whale' },
      pool: { truck: 1, buggy: 2, tank: 3, drone: 4, box: 5, ghost: 6, launcher: 7, heli: 8, shield: 9, spark: 10, heavy: 11, cube: 12, bomber: 13, horn: 14, digger: 15 },
      rows: ['.......1........', '.T.....#..#####b', '.#######..#.....', '.#........#...T.', '.#...R....#####.', '.#####....R...#.', '.T...#........#.', '.....#..#######.', 'a#####..#.....T.', '........2.......'] },
    { id: 'chess', name: 'Chessboard', line: 'Only chess pieces can stand here.', land: 'chess', waves: 16, power: 11, coins: 330, gives: [], at: [9.6, 1.6], only: ['pawn', 'knight', 'rook', 'queen'], boss: { 16: 'stomper' },
      pool: { truck: 1, buggy: 2, tank: 3, cube: 5, box: 7, mender: 8, heavy: 10, horn: 11, shield: 13 },
      rows: ['................', 'S######....####.', '......#....#..#.', '......#....#..#.', '..#####....#..#.', '..#........#..#.', '..#...######..#.', '..#...#.......#.', '..#####.......#B', '................'] },
    { id: 'ring', name: 'Ring road', line: 'They drive around the lake almost twice.', land: 'autumn', waves: 20, power: 10, pay: 1.3, coins: 320, gives: [], at: [12.2, 2.4], boss: { 8: 'stomper', 14: 'crab', 20: 'ship' },
      pool: { truck: 1, buggy: 2, tank: 2, drone: 3, box: 4, ghost: 5, horn: 6, shield: 7, heavy: 8, digger: 9, launcher: 10, heli: 11, cube: 12, spark: 13, mender: 14, bomber: 15 },
      ways: ['0,2 12,2 12,7 3,7 3,2 12,2 12,7 15,7'],
      rows: ['.T............T.', '................', 'S############...', '...#........#...', '...#..~~~~..#...', '...#..~~~~..#...', '...#........#...', '...############B', '................', '..T..........T..'] },
    { id: 'last', name: 'Last stand', line: 'Three roads. Every boss. One base.', land: 'dark', waves: 25, power: 9, pay: 1.3, coins: 420, gives: [], at: [14.5, 1.7], boss: { 6: 'stomper', 11: 'ship', 16: 'crab', 21: 'whale', 25: 'stomper ship crab whale' },
      pool: { truck: 1, buggy: 1, tank: 2, drone: 3, box: 4, ghost: 5, launcher: 6, shield: 7, heli: 8, heavy: 9, spark: 10, cube: 11, digger: 12, bomber: 13, mender: 14, horn: 15 },
      rows: ['1##.............', '..#....######...', '..######....#...', '....R...###.#...', '2#####..#.#.#...', '.....####.#####B', '....R.......#...', '..######....#...', '..#....######...', '3##.............'] }
  ];

  // ✏️ EDIT: the camp. cost = stars for each step, mod = what every step changes.
  const camp = [
    ['coins', '🪙', 'Full chest', 'Start every battle with 40 more coins', [2, 3, 4], { start: 40 }],
    ['hearts', '❤', 'Thick gate', '3 more hearts', [2, 3, 4], { hearts: 3 }],
    ['dmg', '💥', 'Better shells', 'All towers hit 5% harder', [3, 4, 5, 6], { dmg: .05 }],
    ['range', '🔭', 'Good glasses', 'All towers see 4% farther', [3, 4, 5], { range: .04 }],
    ['price', '🔨', 'Handy builders', 'New towers cost 4% less', [3, 4, 5], { price: -.04 }],
    ['up', '🧠', 'Quick learners', 'Upgrades cost 4% less', [3, 4, 5], { up: -.04 }],
    ['sell', '🔁', 'Fair trade', 'Get 12% more back when you sell', [1, 2], { sell: .12 }],
    ['cool', '📻', 'Fast radio', 'Call-ins are ready 12% sooner', [2, 3, 4], { cool: -.12 }],
    ['strike', '✈', 'Bigger bombs', 'Your air strike hits 30% harder', [2, 3, 4], { strike: .3 }],
    ['armor', '🛡', 'Strong walls', 'Towers take 20% less damage', [2, 3], { armor: -.2 }],
    ['early', '⏩', 'Early bird', '30% more coins when you call a wave early', [2, 3], { early: .3 }],
    ['tank', '🪖', 'Tank school', 'Your tank hits 15% harder', [2, 3], { tank: .15 }],
    ['chess', '👑', 'Chess club', 'Chess pieces hit 8% harder', [2, 3, 4], { chess: .08 }],
    ['save', '💰', 'Piggy bank', '3% more of your coins after every wave (30 at most)', [3, 4], { save: .03 }],
    ['drop', '📦', 'Supply plane', 'A new call-in: a box full of coins', [4], { drop: 1 }],
    ['free', '🎁', 'Welcome gift', 'Your first gun in every battle is free', [3], { free: 1 }]
  ];

  // ✏️ EDIT: missions: [id, text, what's counted, how many, stars]. (rules.js and game.js count these things)
  const missions = [
    ['win1', 'Win your first battle', 'win', 1, 1], ['kill1', 'Stop 500 enemies', 'kills', 500, 1], ['kill2', 'Stop 5,000 enemies', 'kills', 5000, 3],
    ['air', 'Shoot down 150 flying enemies', 'air', 150, 1], ['ghost', 'Stop 60 hidden enemies', 'hidden', 60, 1], ['boss', 'Beat 5 bosses', 'boss', 5, 2],
    ['parts', 'Shoot 20 parts off bosses', 'parts', 20, 1], ['early', 'Call 40 waves early', 'early', 40, 1], ['fall', 'Drop 20 enemies off the drawbridge', 'fall', 20, 1],
    ['tank', 'Stop 150 enemies with your own tank', 'by-tank', 150, 1], ['pawn', 'Turn 5 pawns into queens', 'promo', 5, 1], ['hack', 'Take over 20 enemies', 'hack', 20, 1],
    ['mines', 'Stop 200 enemies with mines', 'by-mines', 200, 1], ['plane', 'Stop 200 enemies with planes', 'by-field', 200, 1], ['train', 'Stop 8 trains', 'trains', 8, 1],
    ['few', 'Win a battle with 6 towers or fewer', 'few', 1, 2], ['clean', 'Win 5 battles without losing a heart', 'clean', 5, 2], ['hard', 'Win 4 maps on Hard', 'hard', 4, 2],
    ['crazy', 'Win a map on Crazy', 'crazy', 1, 3], ['endless', 'Reach wave 30 in endless', 'top-endless', 30, 2], ['daily', 'Play the daily battle on 5 days', 'daily', 5, 2], ['maker', 'Win on a map you made yourself', 'maker', 1, 1]
  ];

  // The extra rules a daily battle can have: [name, what it changes]
  const twists = [
    ['Double trouble: twice the enemies, twice the coins', { power: 1.7, coin: 1.15, start: 1.6 }], ['Everybody is in a hurry', { speed: 1.3, hp: .85 }], ['Big and slow', { speed: .75, hp: 1.35 }],
    ['Everything is on sale: towers cost 25% less', { price: .75, hp: 1.15 }], ['Rich start, but few coins later', { start: 3, coin: .72 }], ['Foggy: towers see less', { range: .85, dmg: 1.1 }], ['A quiet day', {}],
    ['Your towers hit twice as hard, so do they', { dmg: 1.9, hp: 1.8, harm: 2 }]
  ];
  return { towers, foes, levels, maps, camp, missions, twists };
})();
if (typeof module !== 'undefined') module.exports = RoadData;
