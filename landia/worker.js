'use strict';
/* The helper that makes worlds in the background, so the map never stutters. */
importScripts('gen.js', 'names.js', 'nations.js', 'history.js');
const L = self.Landia;
onmessage = e => {
  const m = e.data, say = (step, x) => postMessage({ id: m.id, step, ...x }, x && x.w ? L.lists(x.w) : []);
  try {
    if (m.job === 'refit') { say('done', { w: L.refit(m.w, m.strokes), refit: true }); return; }
    say('plates'); const w = L.rawLand(m.seed, m.o); L.paint(w, m.strokes || []); say('rain'); L.finishLand(w, m.o);
    if (!m.quiet) postMessage({ id: m.id, step: 'land', w: { h: w.h, water: w.water, biome: w.biome, river: w.river, rivers: w.rivers, flux: w.flux, min: w.min, lake: w.lake, lakes: w.lakes, temp: w.temp } });
    say('people'); L.people(w, m.o); w.o = m.o; say('done', { w });
  } catch (err) { postMessage({ id: m.id, step: 'error', text: String(err && err.stack || err).slice(0, 300) }); }
};
