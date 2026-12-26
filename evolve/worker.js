'use strict';
/* A helper that tries out creatures in the background: gets brains, sends back how far they got. */
importScripts('phys.js', 'evo.js');
onmessage = e => {
  const { id, from, opt, list } = e.data, env = Evo.envOf(opt), fit = [], score = [], fell = [];
  for (const g of list) { const w = Phys.trial(opt.body, g, env); fit.push(w.fit); score.push(w.score); fell.push(w.fell ? 1 : 0); }
  postMessage({ id, from, fit, score, fell });
};
