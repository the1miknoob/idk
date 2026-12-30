'use strict';
/* Twenty Down: all the items. c = kind, p = price and how good it is (1 to 5), n = name, t = what it does.
   Weapons: d = damage, pat = which tiles it hits. Armor and charms: mod = what they change (added up in rules.js). */
(function (G) {
  const TD = G.TD = G.TD || {}, I = TD.I = {};
  const add = (c, list) => { for (const k in list) { I[k] = list[k]; I[k].k = k; I[k].c = c; } };
  /* ✏️ EDIT: potions. Drink it, throw it, or pour it on your weapon. col = color, dr / th / we = the three lines on the card */
  add('potion', {
    p_heal: { n: 'healing potion', p: 2, col: '#ff5a78', sym: '♥', dr: 'Heals 12.', th: 'Heals everybody it hits. Hurts ghosts.', we: '' },
    p_fire: { n: 'fire potion', p: 2, col: '#ff7a1f', sym: 'f', dr: 'You breathe fire: 3 tiles in front of you burn.', th: 'Sets 5 tiles on fire. Loves oil and grass.', we: 'Your next 5 hits burn.' },
    p_frost: { n: 'frost potion', p: 2, col: '#7fd8ff', sym: '*', dr: 'Ice skin: blocks the next 6 damage.', th: 'Freezes monsters for 3 steps and turns water into ice.', we: 'Your next 5 hits slow and freeze.' },
    p_water: { n: 'water potion', p: 1, col: '#3f8cff', sym: 'w', dr: 'Washes off fire, poison and oil. Heals 2.', th: 'A big puddle. Puts out fire, carries sparks.', we: '' },
    p_oil: { n: 'oil potion', p: 1, col: '#8a6a2f', sym: 'o', dr: 'Yuck. Nothing can hold you for 15 steps.', th: 'A slippery puddle that burns like crazy.', we: '' },
    p_spark: { n: 'spark potion', p: 2, col: '#ffd52e', sym: 'z', dr: 'For 6 steps, whoever hits you gets a shock.', th: 'A shock of 5. In water it hits the whole puddle.', we: 'Your next 5 hits give a shock.' },
    p_poison: { n: 'poison potion', p: 1, col: '#7ccf3a', sym: 'x', dr: 'Bad idea. You are poisoned.', th: 'A cloud of poison gas. Gas burns, too!', we: 'Your next 5 hits poison.' },
    p_sleep: { n: 'sleep potion', p: 2, col: '#9a7bff', sym: 's', dr: 'You sleep for 3 steps and heal 9.', th: 'A cloud that makes everybody sleepy.', we: 'Your next 2 hits put monsters to sleep.' },
    p_smoke: { n: 'smoke potion', p: 1, col: '#9aa3b5', sym: 'm', dr: 'Nobody can see you for 8 steps.', th: 'Thick smoke. Nobody sees through it.', we: '' },
    p_might: { n: 'might potion', p: 2, col: '#e0453a', sym: '!', dr: 'You hit for 3 more, for 15 steps.', th: 'Whoever it hits gets stronger. Good for friends.', we: '' },
    p_haste: { n: 'quick potion', p: 2, col: '#2fd6a2', sym: '>', dr: 'Two steps at a time, for 8 steps.', th: 'Whoever it hits gets faster. Good for friends.', we: '' },
    p_stone: { n: 'stone potion', p: 2, col: '#8f8a80', sym: '#', dr: 'Hard skin: every hit is 3 weaker, for 12 steps.', th: 'Turns monsters to stone for 5 steps.', we: '' },
    p_ghost: { n: 'ghost potion', p: 3, col: '#e8ecff', sym: 'g', dr: 'Walk through walls for 6 steps.', th: 'Monsters it hits can not hurt anybody for 5 steps.', we: '' },
    p_grow: { n: 'growing potion', p: 3, col: '#4fb34a', sym: '+', dr: '3 more hearts, for the whole run.', th: 'Grass and bushes shoot up. Grass burns.', we: '' },
    p_friend: { n: 'friend potion', p: 3, col: '#ff8fd0', sym: '&', dr: 'You feel very pretty. Friends heal 8.', th: 'The monster helps you for 25 steps.', we: '' },
    p_acid: { n: 'acid potion', p: 2, col: '#c8f03c', sym: 'a', dr: 'Really? 6 damage.', th: '6 damage. Eats walls, doors, chests and armor.', we: 'Your next 5 hits go through armor and shields.' },
    p_honey: { n: 'honey potion', p: 1, col: '#ffb020', sym: 'h', dr: 'Sweet. Heals 6.', th: 'Sticky floor. Monsters get stuck, bees come running.', we: '' },
    p_feather: { n: 'feather potion', p: 2, col: '#bfe9ff', sym: '^', dr: 'You float over holes, lava, water and traps for 12 steps.', th: 'Lifts monsters up: the next push sends them twice as far.', we: '' },
    mix: { n: 'mixed potion', p: 0, col: '#ffffff', sym: '2', dr: 'Both at once.', th: 'Both at once.', we: '', hide: 1 }
  });
  /* ✏️ EDIT: scrolls. aim = what you have to choose first. In fire, a scroll goes off where it lies. In water, the ink runs. */
  add('scroll', {
    s_map: { n: 'scroll of maps', p: 1, t: 'Shows the whole floor, also the secret places.' },
    s_jump: { n: 'scroll of jumping', p: 2, aim: 'cell', r: 9, t: 'Jump to any free tile you can see.' },
    s_swap: { n: 'scroll of swapping', p: 2, aim: 'foe', r: 9, t: 'You and a monster change places.' },
    s_thunder: { n: 'scroll of thunder', p: 3, t: 'Lightning: 6 damage to every monster you see. More in water.' },
    s_dig: { n: 'scroll of digging', p: 1, aim: 'dir', r: 8, t: 'A tunnel through everything, 8 tiles long.' },
    s_quake: { n: 'scroll of rumbling', p: 2, t: 'Stones fall on everybody near you: 5 damage and dizzy. Breaks things.' },
    s_light: { n: 'scroll of daylight', p: 2, t: 'Bright light: monsters you see are blind for 4 steps, ghosts take 10.' },
    s_fear: { n: 'scroll of boo', p: 2, t: 'All monsters you see run away for 6 steps.' },
    s_twin: { n: 'scroll of twins', p: 2, t: 'A paper copy of you. Monsters hit the copy first.' },
    s_better: { n: 'scroll of better things', p: 4, aim: 'item', t: 'Makes a weapon, armor or charm better: +1.' },
    s_copy: { n: 'scroll of copies', p: 3, aim: 'item', t: 'Makes a second one of anything small in your bag.' },
    s_wall: { n: 'scroll of walls', p: 1, aim: 'cell', r: 6, t: 'Puts up a wall, three tiles wide.' },
    s_rain: { n: 'scroll of rain', p: 1, t: 'It rains. Fires go out, the floor is wet, and so are they.' },
    s_wind: { n: 'scroll of wind', p: 2, t: 'Blows everybody around you 4 tiles away. Gas and fire, too.' },
    s_home: { n: 'scroll of the way out', p: 2, t: 'Brings you to the stairs of this floor.' },
    s_stop: { n: 'scroll of a moment', p: 4, t: 'Everything else stands still for 3 steps.' },
    s_hush: { n: 'scroll of hush', p: 3, t: 'Every monster you see falls asleep, until something wakes it.' },
    s_blank: { n: 'empty scroll', p: 1, aim: 'item', t: 'Write another scroll of your bag on it.' }
  });
  /* ✏️ EDIT: weapons. pat: one = the tile in front, line2 = two in a row, wide = three in front, all = all around, shot = in a line, whip = pulls */
  add('weapon', {
    stick: { n: 'stick', p: 1, d: 2, pat: 'one', t: 'It is a stick.' },
    club: { n: 'club', p: 1, d: 3, pat: 'one', t: 'Simple. Works.' },
    ladle: { n: 'big ladle', p: 1, d: 2, pat: 'one', cook: 1, t: 'Potions on this weapon last 3 hits longer.' },
    dagger: { n: 'dagger', p: 1, d: 2, pat: 'one', back: 1, t: 'Hits sleeping, dizzy and blind monsters one more time.' },
    sword: { n: 'short sword', p: 2, d: 4, pat: 'one', t: 'A good plain sword.' },
    longsword: { n: 'long sword', p: 3, d: 6, pat: 'one', t: 'A very good plain sword.' },
    harpoon: { n: 'harpoon', p: 1, d: 2, pat: 'line2', t: 'Reaches two tiles.' },
    spear: { n: 'spear', p: 2, d: 3, pat: 'line2', t: 'Reaches two tiles and hits both.' },
    axe: { n: 'axe', p: 2, d: 4, pat: 'wide', t: 'Hits the three tiles in front of you.' },
    scythe: { n: 'scythe', p: 3, d: 4, pat: 'all', t: 'Hits everything around you.' },
    hammer: { n: 'hammer', p: 3, d: 7, pat: 'one', slow: 1, push: 1, loud: 1, t: 'Hits hard and pushes. After a hit your arms need one step of rest.' },
    whip: { n: 'whip', p: 2, d: 2, pat: 'whip', r: 3, t: 'Reaches three tiles and pulls the monster to you.' },
    sling: { n: 'sling', p: 1, d: 2, pat: 'shot', r: 5, t: 'Shoots little stones in a straight line, for free.' },
    bow: { n: 'bow', p: 3, d: 4, pat: 'shot', r: 7, t: 'Shoots in a straight line. Half as strong right next to you.' },
    torch: { n: 'burning torch', p: 2, d: 2, pat: 'one', e: 'fire', glow: 2, t: 'Sets on fire what it hits. More light.' },
    icepick: { n: 'ice pick', p: 3, d: 3, pat: 'one', e: 'cold', t: 'Every third hit freezes the monster.' },
    rod: { n: 'spark rod', p: 3, d: 3, pat: 'one', e: 'spark', t: 'The shock jumps to the next monster, and through water.' },
    pan: { n: 'iron pan', p: 2, d: 3, pat: 'one', bounce: 1, t: 'Things shot at you bounce back.' },
    broom: { n: 'broom', p: 2, d: 2, pat: 'wide', push: 2, t: 'Sweeps three tiles and pushes everything two tiles away.' },
    pick: { n: 'pickaxe', p: 2, d: 3, pat: 'one', dig: 1, t: 'Digs through walls. Walk into one.' },
    fork: { n: 'long fork', p: 4, d: 7, pat: 'line2', t: 'Reaches two tiles and hits both. For very big dinners.' },
    moon: { n: 'moon blade', p: 5, d: 8, pat: 'wide', t: 'Hits three tiles. Shines a little.', glow: 1 }
  });
  add('armor', {
    coat: { n: 'old coat', p: 1, mod: {}, t: 'Warm. That is all.' },
    cloak: { n: 'dark cloak', p: 2, mod: { quiet: 1 }, t: 'Sleeping monsters wake up much later.' },
    leather: { n: 'leather vest', p: 2, mod: { arm: 1 }, t: 'Every hit is 1 weaker.' },
    chain: { n: 'chain shirt', p: 3, mod: { arm: 2 }, t: 'Every hit is 2 weaker.' },
    plate: { n: 'plate armor', p: 4, mod: { arm: 4, loud: 1, hold: 1 }, t: 'Every hit is 4 weaker. Nobody can push you. Loud.' },
    rubber: { n: 'rubber suit', p: 3, mod: { arm: 1, nospark: 1 }, t: '1 weaker hits. Sparks do nothing.' },
    apron: { n: 'smith apron', p: 3, mod: { arm: 1, nofire: 1 }, t: '1 weaker hits. Fire does nothing.' },
    fur: { n: 'fur coat', p: 3, mod: { arm: 1, nocold: 1, noslip: 1 }, t: '1 weaker hits. No freezing, no slipping.' },
    thorns: { n: 'thorn vest', p: 3, mod: { arm: 1, thorns: 3 }, t: 'Who hits you takes 3 damage.' },
    mirrorv: { n: 'mirror vest', p: 4, mod: { arm: 2, bounce: 1 }, t: '2 weaker hits. Things shot at you bounce back.' }
  });
  /* ✏️ EDIT: charms. You wear two of them. */
  add('charm', {
    magnet: { n: 'coin magnet', p: 2, mod: { magnet: 1, coin: 1 }, t: 'Coins you see come to you, and there are more of them.' },
    socks: { n: 'warm socks', p: 2, mod: { noslip: 1, nocold: 1 }, t: 'No slipping, no freezing.' },
    boots: { n: 'rubber boots', p: 2, mod: { nospark: 1 }, t: 'Sparks do nothing to you.' },
    candle: { n: 'candle hat', p: 2, mod: { light: 2, oil: 60 }, t: 'You see further and the lamp lasts longer.' },
    clover: { n: 'four-leaf clover', p: 3, mod: { luck: 1 }, t: 'One more thing to choose from, everywhere.' },
    spring: { n: 'spring shoes', p: 3, mod: { leap: 1 }, t: 'You jump over holes, traps and lava one tile wide.' },
    tooth: { n: 'lucky tooth', p: 3, mod: { vamp: 1 }, t: 'Heals 1 whenever a monster is gone.' },
    glove: { n: 'iron glove', p: 2, mod: { dmg: 1 }, t: 'You hit for 1 more.' },
    belt: { n: 'tight belt', p: 2, mod: { arm: 1 }, t: 'Every hit on you is 1 weaker.' },
    heartc: { n: 'warm heart', p: 2, mod: { hp: 8 }, t: '8 more hearts.' },
    feather: { n: 'light feather', p: 2, mod: { quiet: 1, nofall: 1 }, t: 'Quiet steps. Falling down a hole does not hurt.' },
    bell: { n: 'cow bell', p: 1, mod: { loud: 1, dmg: 2 }, t: 'You hit for 2 more, and everybody hears you coming.' },
    needle: { n: 'cactus needle', p: 2, mod: { thorns: 2 }, t: 'Who hits you takes 2 damage.' },
    lens: { n: 'burning glass', p: 3, mod: { burn: 1 }, t: 'Fire you make burns monsters twice as hard.' },
    icecube: { n: 'ice cube', p: 3, mod: { shatter: 4 }, t: 'You hit frozen and stone monsters for 4 more.' },
    battery: { n: 'battery', p: 3, mod: { cd: 2 }, t: 'Your own skill is ready 2 steps earlier.' },
    sponge: { n: 'dry sponge', p: 2, mod: { nopoison: 1, soak: 1 }, t: 'Poison does nothing. In water you heal 1 every 3 steps.' },
    apple: { n: 'golden apple', p: 3, mod: { food: 5 }, t: 'Food heals 5 more.' },
    dice: { n: 'crooked dice', p: 3, mod: { every: 5 }, t: 'Every fifth hit does double damage.' },
    ring: { n: 'ring of rage', p: 3, mod: { rage: 3 }, t: 'With less than half of your hearts, you hit for 3 more.' },
    snailc: { n: 'snail shell', p: 2, mod: { block: 3 }, t: 'When you wait a step, hits are 3 weaker.' },
    whistle: { n: 'friend whistle', p: 2, mod: { friendhp: 6, frienddmg: 1 }, t: 'Friends get 6 more hearts and hit for 1 more.' },
    kite: { n: 'little kite', p: 3, mod: { fly: 1, windy: 1 }, t: 'You float over water, traps and holes, but every push sends you twice as far.' },
    coin: { n: 'heavy coin', p: 3, mod: { rich: 1 }, t: '1 more damage for every 40 coins you carry (up to 5).' }
  });
  /* ✏️ EDIT: things to throw and to use. st = how many come in one pile */
  add('tool', {
    stone: { n: 'stone', p: 1, st: 3, aim: 'cell', r: 6, t: 'Throw it: 2 damage. Also sets off traps.' },
    knives: { n: 'throwing knife', p: 1, st: 3, aim: 'cell', r: 6, t: 'Throw it: 4 damage. Pick it up again.' },
    bomb: { n: 'bomb', p: 2, st: 1, aim: 'cell', r: 5, t: 'Goes off after 2 steps: 10 damage around it. Breaks walls. Hates water.' },
    cracker: { n: 'firecracker', p: 1, st: 2, aim: 'cell', r: 7, t: 'Bang! Everybody runs there to look.' },
    net: { n: 'net', p: 1, st: 2, aim: 'cell', r: 5, t: 'Whoever is under it is stuck for 5 steps.' },
    beartrap: { n: 'snap trap', p: 1, st: 2, aim: 'cell', r: 1, t: 'Put it next to you. 6 damage and stuck for whoever steps in.' },
    bottle: { n: 'empty bottle', p: 1, st: 2, t: 'Fill it: water, oil, honey, gas, fire or a fountain, right where you stand or next to you.' },
    plank: { n: 'plank', p: 1, st: 2, aim: 'dir', r: 1, t: 'A bridge over holes, lava or water. Burns, though.' },
    bees: { n: 'jar of bees', p: 2, st: 1, aim: 'cell', r: 6, t: 'Three angry bees that do not like your enemies.' },
    bone: { n: 'bone', p: 1, st: 1, aim: 'cell', r: 7, t: 'Animals run to it and forget you for 5 steps.' },
    ladder: { n: 'rope ladder', p: 2, st: 1, t: 'Climb down right here, wherever you are.' },
    umbrella: { n: 'umbrella', p: 2, st: 1, t: 'Hold it up: nothing thrown or shot hits you for 10 steps.' },
    lampoil: { n: 'lamp oil', p: 1, st: 1, t: 'Fills your lamp again.' },
    glue: { n: 'repair kit', p: 3, st: 1, t: 'Heals friends and machines fully, or makes your armor +1.' }
  });
  add('food', {
    bread: { n: 'bread', p: 1, heal: 8, t: 'Heals 8.' }, apple2: { n: 'red apple', p: 1, heal: 5, t: 'Heals 5.' },
    cheese: { n: 'cheese', p: 1, heal: 7, bait: 1, t: 'Heals 7. Rats would do anything for it.' }, fish: { n: 'fried fish', p: 1, heal: 9, t: 'Heals 9.' },
    soup: { n: 'hot soup', p: 2, heal: 12, warm: 1, t: 'Heals 12 and warms you up: no freezing for 40 steps.' }, chili: { n: 'chili pepper', p: 2, heal: 3, fire: 1, t: 'Heals 3, and you breathe fire.' },
    cake: { n: 'whole cake', p: 3, heal: 30, t: 'Heals 30. Nobody has to know.' }, shroom: { n: 'odd mushroom', p: 1, heal: 6, odd: 1, t: 'Heals 6. Something else happens, too.' }
  });
  // special weapons get one of these words in front of their name
  TD.WORDS = {
    hot: { n: 'hot', t: 'Sets monsters on fire.', e: 'fire' }, cold: { n: 'frosty', t: 'Every third hit freezes.', e: 'cold' }, buzz: { n: 'buzzing', t: 'Hits give a shock.', e: 'spark' },
    heavy: { n: 'heavy', t: '2 more damage, but loud.', d: 2, loud: 1 }, springy: { n: 'springy', t: 'Pushes back 2 tiles.', push: 2 }, thirsty: { n: 'thirsty', t: 'Heals 2 whenever a monster is gone.', vamp: 2 },
    golden: { n: 'golden', t: 'Monsters drop 2 coins more.', gold: 2 }, sharp: { n: 'sharp', t: '1 more damage.', d: 1 }, sneaky: { n: 'sneaky', t: 'Hits twice as hard when they do not see you.', back: 1 }
  };
  TD.byKind = c => Object.keys(I).filter(k => I[k].c === c && !I[k].hide);
  // an item in the world: { k: its key, n: how many, q: +1 and so on, m: its word }
  TD.itemName = it => { const d = I[it.k]; if (it.k === 'mix') return I[it.a].n.replace(' potion', '') + ' and ' + I[it.b].n;
    return (it.m ? TD.WORDS[it.m].n + ' ' : '') + d.n + (it.q ? ' +' + it.q : ''); };
  TD.price = it => { const d = I[it.k], base = [0, 8, 16, 30, 50, 80][d.p] || 8; return Math.round((base + (it.q || 0) * 14 + (it.m ? 10 : 0)) * (d.st > 1 ? 0.8 : 1)); };
  if (typeof module !== 'undefined') module.exports = TD;
})(typeof window !== 'undefined' ? window : globalThis);
