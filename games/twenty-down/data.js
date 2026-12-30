'use strict';
/* Twenty Down: worlds, monsters, heroes and tricks. Only plain data, so it also runs in Node for the robots. */
(function (G) {
  const TD = G.TD = G.TD || {};
  // what a tile is made of
  TD.T = { WALL: 0, FLOOR: 1, DOOR: 2, PIT: 3, LAVA: 4, LOCKA: 5, LOCKB: 6, DOWN: 7, UP: 8, CRACK: 9, GATE: 10, WOOD: 11, ROCK: 12 };
  // what lies on top of it
  TD.L = { NONE: 0, GRASS: 1, WATER: 2, ICE: 3, OIL: 4, HONEY: 5, WEB: 6, ASH: 7 };
  TD.GAS = { POISON: 1, SLEEP: 2, SMOKE: 3 };

  TD.WORLDS = [
    { n: 'The Cellars', t: 'Barrels, bread and things that nibble.' },
    { n: 'The Wild Greenhouse', t: 'Somebody forgot to water it. Or to stop.' },
    { n: 'The Pump Works', t: 'Water and sparks. Mind your feet.' },
    { n: 'The Ice Store', t: 'Very slippery. Very funny, if it is not you.' },
    { n: 'The Furnace', t: 'The sunstone is close. So is everything hot.' }];

  /* ✏️ EDIT: the monsters. hp = hearts, d = how hard it hits, w = world (0 to 4), c = how much of the floor's danger it uses up,
     ai = how it thinks (see foes.js), t = its line in the book. weak and no: what hurts it twice, what doesn't hurt it. */
  const M = TD.M = {
    rat: { n: 'crumb rat', hp: 3, d: 1, w: 0, c: 1, ai: 'chase', animal: 1, t: 'Bites when it is next to you. Never comes alone. Loves food.' },
    moth: { n: 'lamp moth', hp: 2, d: 1, w: 0, c: 1, ai: 'chase', fly: 1, light: 1, animal: 1, weak: 'fire', t: 'Can not stay away from a flame. Even when it should.' },
    jam: { n: 'jam blob', hp: 6, d: 1, w: 0, c: 2, ai: 'chase', split: 1, weak: 'cold', t: 'Falls apart into two when you hit it and it is not done yet.' },
    cork: { n: 'cork popper', hp: 3, d: 2, w: 0, c: 2, ai: 'shoot', r: 5, t: 'Shoots corks in a straight line. Step out of the line.' },
    pot: { n: 'fake pot', hp: 5, d: 3, w: 0, c: 2, ai: 'chase', mimic: 1, t: 'A pot that breathes. Look twice.' },
    mole: { n: 'step mole', hp: 4, d: 2, w: 0, c: 2, ai: 'dig', animal: 1, t: 'Digs under the floor and comes up next to you.' },
    doorman: { n: 'doorman', hp: 11, d: 5, w: 0, c: 4, ai: 'heavy', big: 1, elite: 1, t: 'Lifts its club for one step, then hits the three tiles in front of it. Then it needs a rest.' },
    cheese: { n: 'The Great Cheese', hp: 28, d: 4, w: 0, ai: 'cheese', big: 1, boss: 1, t: 'Rolls until it hits a wall. Then it is dizzy. Rats come for the crumbs.' },

    thorn: { n: 'thorn pot', hp: 5, d: 2, w: 1, c: 2, ai: 'shoot', still: 1, r: 6, plant: 1, weak: 'fire', t: 'Can not walk. Shoots thorns in straight lines.' },
    hopper: { n: 'green hopper', hp: 6, d: 2, w: 1, c: 2, ai: 'hop', animal: 1, t: 'Jumps two tiles, also over things.' },
    puff: { n: 'puffcap', hp: 4, d: 2, w: 1, c: 1, ai: 'boom', gas: 1, plant: 1, weak: 'fire', no: 'poison', t: 'Swells up next to you and bursts into poison gas. Hit it from far away.' },
    bee: { n: 'grumpy bee', hp: 2, d: 1, w: 1, c: 1, ai: 'chase', spd: 2, fly: 1, animal: 1, honey: 1, t: 'Two steps for every one of yours. Forgets you when it smells honey.' },
    vine: { n: 'grab vine', hp: 8, d: 2, w: 1, c: 3, ai: 'grab', still: 1, r: 4, plant: 1, weak: 'fire', no: 'poison', t: 'Pulls you close from up to four tiles away, in a straight line.' },
    snail: { n: 'tank snail', hp: 8, d: 3, w: 1, c: 3, ai: 'chase', slow: 1, front: 1, animal: 1, trail: 5, t: 'Nothing gets through from the front. Walk around it, or push it.' },
    scare: { n: 'scarecrow', hp: 15, d: 6, w: 1, c: 5, ai: 'heavy', big: 1, elite: 1, plant: 1, weak: 'fire', grassy: 1, t: 'Swings a rake at three tiles. Heals while it stands in grass. Burns well.' },
    bloom: { n: 'Queen Bloom', hp: 50, d: 5, w: 1, ai: 'bloom', big: 1, still: 1, boss: 1, plant: 1, weak: 'fire', t: 'Her roots come up where the floor cracks. Hates fire, loves grass.' },

    eel: { n: 'spark eel', hp: 8, d: 4, w: 2, c: 3, ai: 'eel', swim: 1, animal: 1, no: 'spark', t: 'Lives in water and shocks everybody who stands in it.' },
    drip: { n: 'big drip', hp: 10, d: 3, w: 2, c: 2, ai: 'chase', trail: 2, no: 'fire', weak: 'spark', t: 'Leaves puddles everywhere. Sparks go right through it.' },
    windup: { n: 'wind-up bot', hp: 11, d: 5, w: 2, c: 3, ai: 'chase', rhythm: 4, machine: 1, weak: 'spark', t: 'Three steps, then it has to wind itself up again. That is your moment.' },
    imp: { n: 'tap imp', hp: 7, d: 1, w: 2, c: 2, ai: 'thief', t: 'Grabs something out of your bag and runs. Catch it to get it back.' },
    coil: { n: 'coil', hp: 9, d: 4, w: 2, c: 3, ai: 'coil', still: 1, machine: 1, no: 'spark', weak: 'water', t: 'Every third step it shocks everything two tiles around it.' },
    spray: { n: 'hose head', hp: 9, d: 2, w: 2, c: 3, ai: 'shoot', r: 6, shove: 3, wets: 1, machine: 1, t: 'Its water does not hurt much, but it pushes you three tiles.' },
    diver: { n: 'deep diver', hp: 22, d: 7, w: 2, c: 6, ai: 'heavy', big: 1, elite: 1, no: 'fire', weak: 'spark', t: 'A heavy suit with something in it. Slow, and it hits three tiles.' },
    pump: { n: 'The Old Pump', hp: 72, d: 6, w: 2, ai: 'pump', big: 1, still: 1, boss: 1, machine: 1, no: 'fire', t: 'Floods the room, then sends sparks through the water. Stand somewhere dry.' },

    snow: { n: 'snowroller', hp: 9, d: 5, w: 3, c: 3, ai: 'charge', no: 'cold', weak: 'fire', t: 'Rolls in a straight line and gets dizzy when it hits a wall.' },
    fox: { n: 'frost fox', hp: 9, d: 4, w: 3, c: 3, ai: 'chase', spd: 2, grip: 1, animal: 1, no: 'cold', weak: 'fire', t: 'Two steps for every one of yours. Never slips.' },
    icicle: { n: 'icicle bat', hp: 7, d: 5, w: 3, c: 3, ai: 'lob', r: 5, e: 'cold', fly: 1, no: 'cold', weak: 'fire', t: 'Drops ice on the tile you stand on. Be somewhere else.' },
    draught: { n: 'draught', hp: 9, d: 4, w: 3, c: 4, ai: 'chase', ghost: 1, chill: 1, no: 'cold poison', weak: 'fire light', t: 'Comes through walls. Its touch freezes. Hates fire and light.' },
    shard: { n: 'mirror shard', hp: 10, d: 6, w: 3, c: 3, ai: 'mirror', no: 'cold', t: 'Does what you do, the other way round. Walk it into something bad.' },
    mitten: { n: 'kind mitten', hp: 10, d: 2, w: 3, c: 3, ai: 'help', no: 'cold', t: 'Heals its friends. Very nice of it. Get it first.' },
    ox: { n: 'frost ox', hp: 32, d: 9, w: 3, c: 7, ai: 'charge', big: 1, elite: 1, grip: 1, animal: 1, no: 'cold', t: 'Looks at you, scrapes the floor, runs. Then hits a wall, if you are quick.' },
    icebox: { n: 'Mister Icebox', hp: 95, d: 8, w: 3, ai: 'icebox', big: 1, boss: 1, machine: 1, no: 'cold', weak: 'fire', t: 'A fridge with a temper. Opens its door and blows everything away.' },

    ember: { n: 'ember', hp: 8, d: 4, w: 4, c: 2, ai: 'chase', hot: 1, no: 'fire', weak: 'water cold', t: 'Sets everything on fire, also you. Water puts it out.' },
    crab: { n: 'coal crab', hp: 14, d: 6, w: 4, c: 4, ai: 'chase', arm: 4, no: 'fire', weak: 'water cold', t: 'Its shell stops four damage. Water cracks the shell.' },
    toad: { n: 'lava toad', hp: 14, d: 6, w: 4, c: 4, ai: 'lob', r: 5, e: 'fire', animal: 1, no: 'fire', weak: 'cold', t: 'Spits fire at the tile you stand on.' },
    bellows: { n: 'bellows', hp: 13, d: 3, w: 4, c: 3, ai: 'shoot', r: 6, shove: 4, fans: 1, machine: 1, no: 'fire', t: 'Blows you four tiles away. Often towards something hot.' },
    smith: { n: 'little smith', hp: 16, d: 5, w: 4, c: 4, ai: 'smith', no: 'fire', t: 'Makes a new ember every fifth step. Stop the hammer.' },
    cart: { n: 'cannon cart', hp: 18, d: 9, w: 4, c: 5, ai: 'lob', r: 7, bomb: 1, machine: 1, weak: 'spark', t: 'Fires bombs over things. You have one step to leave.' },
    knight: { n: 'furnace knight', hp: 40, d: 11, w: 4, c: 8, ai: 'heavy', big: 1, elite: 1, front: 1, no: 'fire', weak: 'cold', t: 'A shield in front, a hammer behind it. Slow to turn.' },
    eater: { n: 'The Lamp Eater', hp: 130, d: 10, w: 4, ai: 'eater', big: 1, boss: 1, no: 'poison', weak: 'light', t: 'It swallowed the sunstone, and it is still hungry for light.' }
  };
  /* friends: they come along when you free them (and Biscuit, who always does) */
  TD.F = {
    dog: { n: 'Biscuit', hp: 9, d: 2, spd: 2, t: 'A good dog. Fetches things and bites.' },
    pip: { n: 'Pip', hp: 9, d: 2, r: 5, t: 'A small robot that shoots peas.' },
    moss: { n: 'Moss', hp: 22, d: 2, taunt: 1, t: 'A tortoise. Monsters like to hit its shell instead of you.' },
    glim: { n: 'Glim', hp: 7, d: 2, fly: 1, glow: 3, t: 'A firefly. Makes your light bigger.' },
    bock: { n: 'Bock', hp: 12, d: 2, shove: 2, t: 'A goat. Pushes monsters two tiles away.' },
    hoot: { n: 'Doctor Hoot', hp: 8, d: 1, fly: 1, heal: 12, t: 'An owl. Heals you by 1 every 12 steps.' },
    soot: { n: 'Soot', hp: 9, d: 2, spd: 2, coins: 1, t: 'A cat. Finds a coin whenever a monster is gone.' }
  };

  /* ✏️ EDIT: the heroes. kit = what they start with, skill = their own key, cd = steps until it is ready again */
  TD.HEROES = {
    guard: { n: 'Bruno', job: 'the guard', hp: 32, kits: [['club', 'coat', 'bread'], ['pan', 'coat', 'p_stone']], skill: 'Shove', cd: 5, aim: 'dir', r: 1,
      t: 'Strong and easy. Shoves monsters into walls, fire and holes.', s: 'Pushes the monster next to you 3 tiles. If it hits something, that hurts. Waiting a step puts the shield up: 2 damage less.', mod: { block: 2, hold: 1 } },
    sneak: { n: 'Tilly', job: 'the sneak', hp: 17, kits: [['dagger', 'cloak', 'p_smoke'], ['knives:4', 'coat', 's_hush']], skill: 'Dash', cd: 6, aim: 'dir', r: 3,
      t: 'Quick and quiet. Hits three times as hard when a monster does not see it coming.', s: 'Runs 3 tiles in one step, right through monsters, and cuts them on the way.', mod: { back: 3, quiet: 1 }, need: '' },
    brewer: { n: 'Olga', job: 'the brewer', hp: 21, kits: [['ladle', 'coat', 'p_oil', 'p_fire'], ['ladle', 'coat', 'p_water', 'p_spark']], skill: 'Brew', cd: 11, aim: '',
      t: 'Throws potions all day. Can mix two into one.', s: 'Makes one potion. The next one is always shown, so you can plan. Poison gas does nothing to her.', mod: { nopoison: 1, mix: 1, throwr: 0 }, need: 'Reach floor 3' },
    fisher: { n: 'Kaj', job: 'the fisher', hp: 19, kits: [['harpoon', 'coat', 'fish'], ['whip', 'coat', 'net:2']], skill: 'Hook', cd: 6, aim: 'dir', r: 6,
      t: 'Fights from two tiles away. The hook pulls everything.', s: 'Pulls the first monster or thing in the line to you. The monster is dizzy for a step. On a wall it pulls you there.', mod: {}, need: 'Reach floor 5' },
    digger: { n: 'Berta', job: 'the digger', hp: 21, kits: [['pick', 'coat', 'bomb:2'], ['pick', 'coat', 'plank:2']], skill: 'Block', cd: 0, aim: 'dir', r: 1,
      t: 'Walks through walls. Well, after a moment.', s: 'Walk into a wall to dig through it. Every wall gives you a stone, and with a stone you can build a wall.', mod: { dig: 1 }, need: 'Win against a boss' },
    keeper: { n: 'Nilo', job: 'and Biscuit the dog', hp: 18, kits: [['stick', 'coat', 'bone:2'], ['sling', 'coat', 'cheese']], skill: 'Fetch', cd: 5, aim: 'cell', r: 6,
      t: 'Never alone. The dog bites, fetches and is very good.', s: 'Send Biscuit to a tile: he bites what is there (it gets dizzy) or brings you what lies there. Animals you feed become friends.', mod: { feed: 1, friendhp: 0 }, need: 'Free a friend' }
  };

  /* ✏️ EDIT: tricks. After every floor you pick one of three. max = how often you can take it, h = only for this hero, mod = what it changes */
  TD.TRICKS = {
    arms: { n: 'Strong arms', t: 'You hit for 1 more.', max: 4, mod: { dmg: 1 } },
    heart: { n: 'Big heart', t: '6 more hearts, filled right away.', max: 5, mod: { hp: 6 } },
    skin: { n: 'Thick skin', t: 'Every hit on you is 1 weaker.', max: 2, mod: { arm: 1 } },
    first: { n: 'First hit', t: 'A monster with all its hearts takes 2 more damage.', max: 2, mod: { first: 2 } },
    finish: { n: 'Clean sweep', t: 'Monsters with 2 hearts or less are gone after any hit.', max: 1, mod: { finish: 2 } },
    fireproof: { n: 'Fireproof', t: 'Fire can not hurt you. Walk through it, if you like.', max: 1, mod: { nofire: 1 } },
    rubber: { n: 'Rubber feet', t: 'Sparks can not hurt you and you never slip.', max: 1, mod: { nospark: 1, noslip: 1 } },
    lungs: { n: 'Good lungs', t: 'Gas does nothing to you.', max: 1, mod: { nopoison: 1, nosleep: 1 } },
    kick: { n: 'Kick', t: 'Barrels, crates and pots you walk into fly 4 tiles and hit for 5.', max: 1, mod: { kick: 1 } },
    wide: { n: 'Big splash', t: 'Potions you throw reach one tile further.', max: 1, mod: { throwr: 1 } },
    bottle: { n: 'Last drops', t: 'Every third potion you use is not used up.', max: 1, mod: { keepp: 3 } },
    book: { n: 'Bookworm', t: 'Every third scroll you read is not used up.', max: 1, mod: { keeps: 3 } },
    breath: { n: 'Second breath', t: 'Once per floor, a hit that would end you leaves you with 1 heart.', max: 1, mod: { revive: 1 }, rare: 1 },
    purse: { n: 'Deep pockets', t: 'You find half as many coins again, and your bag has 2 more places.', max: 1, mod: { coin: 1, bag: 2 } },
    lamp: { n: 'Long light', t: 'You see 2 tiles further and the lamp lasts longer.', max: 1, mod: { light: 2, oil: 80 } },
    bump: { n: 'Heavy hand', t: 'What you hit moves back one tile.', max: 1, mod: { push: 1 } },
    lunch: { n: 'Good lunch', t: 'Food heals 4 more.', max: 2, mod: { food: 4 } },
    traps: { n: 'Trap friend', t: 'Traps do nothing to you. They still work on monsters.', max: 1, mod: { trapsafe: 1 } },
    pals: { n: 'Good company', t: 'Friends get 6 more hearts and hit for 1 more.', max: 2, mod: { friendhp: 6, frienddmg: 1 } },
    patience: { n: 'Patience', t: 'After you waited a step, your next hit does 2 more.', max: 2, mod: { patient: 2 } },
    crowd: { n: 'Back to the wall', t: 'With two or more monsters next to you, you hit for 2 more.', max: 1, mod: { crowd: 2 } },
    rest: { n: 'Good sleeper', t: 'You heal 6 more on every staircase.', max: 2, mod: { rest: 6 } },
    quick: { n: 'Quick skill', t: 'Your own skill is ready 2 steps earlier.', max: 2, mod: { cd: 2 }, not: 'digger' },
    thrower: { n: 'Good arm', t: 'Things you throw hit for 2 more.', max: 2, mod: { arrow: 2 } },
    wall3: { n: 'Shield wall', t: 'With the shield up, monsters that hit you get dizzy.', max: 1, mod: { stagger: 1, block: 1 }, h: 'guard' },
    shove2: { n: 'Big shove', t: 'Shove pushes 2 tiles further and hurts more.', max: 1, mod: { shove: 2 }, h: 'guard' },
    drum: { n: 'Loud voice', t: 'Shove also hits the monsters beside the first one.', max: 1, mod: { shovew: 1 }, h: 'guard' },
    knives: { n: 'Knife belt', t: 'You find 3 throwing knives on every new floor.', max: 1, mod: { belt: 1 }, h: 'sneak' },
    dash2: { n: 'Long dash', t: 'Dash goes 2 tiles further and cuts twice as deep.', max: 1, mod: { dash: 2 }, h: 'sneak' },
    fade: { n: 'Fade', t: 'After a dash nobody sees you for 2 steps.', max: 1, mod: { fade: 2 }, h: 'sneak' },
    brew2: { n: 'Double pot', t: 'Brew makes two of the same potion.', max: 1, mod: { brew: 1 }, h: 'brewer' },
    taste: { n: 'Taste test', t: 'Every potion you drink or brew also heals you by 2.', max: 1, mod: { sip: 2 }, h: 'brewer' },
    pour: { n: 'Long pour', t: 'A potion on your weapon lasts twice as long.', max: 1, mod: { coat: 5 }, h: 'brewer' },
    hook2: { n: 'Barbed hook', t: 'The hook hurts for 4.', max: 1, mod: { hook: 4 }, h: 'fisher' },
    line: { n: 'Long line', t: 'Pulled monsters are dizzy for one more step.', max: 1, mod: { hookstun: 1 }, h: 'fisher' },
    wet: { n: 'At home in water', t: 'In water you hit for 3 more.', max: 1, mod: { waterdmg: 3 }, h: 'fisher' },
    stones: { n: 'Stone thrower', t: 'You can throw your blocks: 5 damage. And every wall gives two.', max: 1, mod: { blocks: 1 }, h: 'digger' },
    quake: { n: 'Hard hat', t: 'Explosions and falling stones do nothing to you.', max: 1, mod: { noblast: 1 }, h: 'digger' },
    gems: { n: 'Good nose', t: 'Every fourth wall you dig has coins in it.', max: 1, mod: { gem: 1 }, h: 'digger' },
    treats: { n: 'Bigger dog', t: 'Biscuit gets 8 more hearts and bites for 2 more.', max: 2, mod: { dog: 1 }, h: 'keeper' },
    pack: { n: 'Pack leader', t: 'You hit for 2 more while a friend is next to you.', max: 1, mod: { pack: 2 }, h: 'keeper' },
    bark: { n: 'Loud bark', t: 'When Biscuit arrives, monsters next to him run away for 3 steps.', max: 1, mod: { bark: 3 }, h: 'keeper' }
  };

  /* ✏️ EDIT: how hard it is. Every step keeps the rules of the steps before it. */
  TD.LEVELS = [
    { n: 'Easy', t: 'More hearts, weaker monsters, and you can take one step back.' },
    { n: 'Normal', t: 'The way it is meant to be.' },
    { n: 'Hard 1', t: 'More monsters.' }, { n: 'Hard 2', t: 'Shops cost half as much again.' }, { n: 'Hard 3', t: 'Bosses have more hearts.' },
    { n: 'Hard 4', t: 'Your lamp burns faster.' }, { n: 'Hard 5', t: 'Less food.' }, { n: 'Hard 6', t: 'Monsters hit for 1 more.' },
    { n: 'Hard 7', t: 'Staircases heal you less.' }, { n: 'Hard 8', t: 'Four hearts less, and big monsters come early.' }];

  // the same seed always gives the same row of numbers. o.r is the only thing that changes, so it can be saved.
  TD.rnd = o => { o.r = (o.r + 0x6D2B79F5) | 0; let t = Math.imul(o.r ^ o.r >>> 15, 1 | o.r); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  TD.ri = (o, n) => Math.floor(TD.rnd(o) * n);
  TD.pick = (o, a) => a[Math.floor(TD.rnd(o) * a.length)];
  TD.shuffle = (o, a) => { for (let i = a.length - 1; i > 0; i--) { const j = TD.ri(o, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  TD.hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h | 0; };
  TD.DX = [0, 1, 0, -1]; TD.DY = [-1, 0, 1, 0];
  if (typeof module !== 'undefined') module.exports = TD;
})(typeof window !== 'undefined' ? window : globalThis);
