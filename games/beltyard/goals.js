/* goals.js: what to do next, and what every step opens. */
'use strict';
const GOALS = (() => {
  const { K } = DATA;
  // ✏️ EDIT: the goals. need = {thing: how many}, kinds and recipes = what opens when this goal starts, big = a project that uses things from the yard's store
  const list = [
    { t: 'First ore', need: { 1: 5 }, kinds: [K.BELT, K.DRILL], tip: 'Dig ore and bring it to the yard.' },
    { t: 'Hot plates', need: { 9: 10 }, kinds: [K.SMELT], recipes: [1, 2], tip: 'Put a smelter right on the belt.' },
    { t: 'Full speed', need: { 9: 50 }, tip: 'More drills next to the belt dig more.' },
    { t: 'Red metal', need: { 10: 20 }, tip: 'Copper is on the right side of the yard.' },
    { t: 'Gears', need: { 14: 10 }, kinds: [K.MAKER], recipes: [6], tip: 'Put a maker on the iron plate belt.' },
    { t: 'Share it', need: { 14: 40, 9: 100 }, kinds: [K.SPLIT], tip: 'Drag out of the middle of a belt to split it.' },
    { t: 'Round things', need: { 16: 20 }, recipes: [8], tip: 'Wheels need gears and iron plates in one maker.' },
    { t: 'Bricks', need: { 11: 30 }, recipes: [3], tip: 'Stone is on the left. Smelters make bricks from it.' },
    { t: 'The wagon', big: 'wagon', need: { 16: 40, 14: 30, 11: 40, 10: 60 }, tip: 'Bring all parts to the yard.' },
  ];
  const at = i => list[Math.min(i, list.length - 1)];
  return { list, at };
})();
