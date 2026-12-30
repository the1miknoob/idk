'use strict';
/* The helper that makes worlds in the background, so the map never stutters. */
importScripts('gen.js', 'names.js', 'nations.js', 'history.js', 'refit.js');
const L = self.Landia; let last = null;
onmessage = e => {
  const m = e.data; try {
    if (m.job === 'way') { postMessage({ id: m.id, step: 'done', w: L.way(last, m.a, m.b, m.y) }); return; }
    last = L.world(m.seed, m.o, m.strokes || [], (step, w) => postMessage({ id: m.id, step, w: w && { S: w.S, h: w.h, water: w.water, biome: w.biome, river: w.river, rivers: w.rivers, flux: w.flux, min: w.min, lake: w.lake, lakes: w.lakes, temp: w.temp, far: w.far } })); postMessage({ id: m.id, step: 'done', w: last });
  } catch (err) { postMessage({ id: m.id, step: 'error', text: String(err && err.stack || err).slice(0, 300) }); }
};
