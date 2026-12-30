'use strict';
/* Twenty Down: the words. The log tells every step in a sentence, and the big moments are kept for "The story of this run".
   ✏️ EDIT: write as many lines as you like for every moment. {A} = hero, {b} = monster, {i} = item, {n} = number */
(function (G) {
  const TD = G.TD = G.TD || {}, { M, I } = TD;
  const W = TD.SAY = {
    start: ['{A} goes down the stairs with a {w} and a lot of hope.', '{A} takes the {w}, says goodbye to the sun, and starts walking down.', 'Somebody has to get the sunstone back. Today it is {A}, with a {w}.'],
    world: ['{n}. {t}'], floor: ['Floor {n}. It smells different here.', 'Floor {n}. The stairs behind you get dark.', 'Floor {n}. Somewhere, something scratches.'],
    hit: ['You hit {b} for {n}.', 'Bonk. {n} for {b}.', 'You swing the {w} at {b}: {n}.'], clang: ['Clang! {B} hides behind its shield. Try the side.'], split: ['The blob is two blobs now.', 'Plop. One more blob.'],
    gone: ['{B} puffs into little blocks.', '{B} is gone. Only dust is left.', 'Poof. No more {bb}.'], dead: ['{A} ran out of hearts. It was {b}.', 'This was the last floor for now. {A} can thank {b} for that.'],
    saved: ['{A} was gone for a moment, and then came back, because giving up is boring.'], dogout: ['Biscuit needs a nap. He will be back.'], dogback: ['Biscuit is back, and wags his tail.'], friendout: ['{B} is tired and goes home.'], boss: ['{B} is no more! The gate opens.', '{B} falls into a hundred blocks. The gate opens.'],
    fall: ['{A} jumped into a hole. On purpose, of course.'], pushed: ['{B} falls down the hole. "Aaaaah", it says, and then nothing.', 'Down goes {b}. It may be waiting for you below.'], fellhere: ['Look who is here: {b}, the one you pushed down. It is not happy.'], ink: ['The ink runs. An empty scroll is left.'], trap: ['Click. That was a trap.', 'Click. Oh.'],
    key: ['A key! Now, where is its door?'], found: ['You find: {i}.', 'Into the bag: {i}.'], secret: ['{A} walked through a wall that was not really a wall.', 'A secret room! It smells of old socks and gold.'], unlock: ['The door opens.'], dig: ['You dig. Dust everywhere.', 'One wall less.'],
    fount: ['Cold, clear water. All hearts are full.'], freed: ['{B} is free, and comes along.'], tip: ['{A} tipped over a fire bowl.'], win: ['{A} holds the sunstone. Up there, the morning begins.'], grab: ['{B} pulls you close. Too close.'], steal: ['{B} took your {i} and runs!'], crash: ['Crash! {B} sees stars.', '{B} finds the wall, head first.'], eat: ['It eats the fire. Its belly glows.'],
    dud: ['The bomb goes "pfff". Water.'], mimic: ['That pot has teeth!'], notice: ['{B} has seen you.', '{B} looks up. Oh no.'], dim: ['Your lamp burns low.'], dark: ['Your lamp is out. Things in the dark get brave.'], heard: ['Something heard you in the dark.'],
    charm: ['{B} looks at {A} with big, loving eyes.'], better: ['{I} is better now.'], burnt: ['The {i} burns, and its magic goes off!'], tame: ['{B} is your friend now. Forever, it seems.'], oil: ['The lamp is bright again.'], eat_ok: ['You eat: {i}. Yum.', '{I}. Exactly what you needed.'], eat_odd: ['You eat the odd mushroom. The walls smile at you.'],
    equip: ['You take the {i}.'], mix: ['You shake it. Now you have: {i}.'], throw: ['You throw the {i}. Crash!'], pour: ['You pour the {i} on your {w}.'], drink: ['You drink the {i}.', 'Gulp. {I}.'], read: ['You read the {i}.', 'You read the {i} out loud, to be safe.'], brew: ['You brew: {i}.'],
    trick: ['{A} learned something on the stairs: {n}.'], chest: ['From the chest: {i}.'], story: ['{A} {t}.'], buy: ['You buy: {i}.']
  };
  const TALE = { start: 1, world: 0, dead: 1, saved: 1, boss: 1, fall: 1, pushed: 1, fellhere: 1, secret: 1, freed: 1, tip: 1, win: 1, charm: 1, tame: 1, story: 1, chest: 0, dogout: 0 };
  const TYPES = { fire: 'the fire', cold: 'the cold', spark: 'the sparks', poison: 'the poison', blast: 'an explosion', fall: 'the hard floor', acid: 'the wrong drink', hit: 'a trap' };
  TD.foeName = k => { const d = M[k] || TD.F[k]; return d ? d.n : TYPES[k] || k; };
  const the = k => { if (TYPES[k]) return TYPES[k]; const n = TD.foeName(k); return /^[A-Z]/.test(n) ? n : 'the ' + n; }, cap = s => s ? s[0].toUpperCase() + s.slice(1) : '';
  TD.the = the; TD.cap = cap;
  TD.say = (S, key, v = {}) => { const a = W[key]; if (!a) return; if (key === 'story' && !v.t) return; const i = v.i ? TD.itemName(v.i) : '', w = v.w ? TD.itemName(v.w) : '', b = v.b ? the(v.b) : '';
    const t = a[(S.turn * 7 + S.log.length * 3 + S.depth) % a.length].replace(/\{(\w+)\}/g, (_, q) => ({ A: TD.HEROES[S.hero].n, b, B: cap(b), bb: v.b ? TD.foeName(v.b) : '', i, I: cap(i), w, n: v.n, t: v.t, d: S.depth })[q]);
    const last = S.log[S.log.length - 1]; if (last && last.t === t && last.d === S.depth) last.n = (last.n || 1) + 1; else S.log.push({ t, d: S.depth }); if (S.log.length > 60) S.log.shift(); if (TALE[key] && S.tale.length < 40) S.tale.push({ d: S.depth, t }); };
  if (typeof module !== 'undefined') module.exports = TD;
})(typeof window !== 'undefined' ? window : globalThis);
