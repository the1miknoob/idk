'use strict';
// A worker: programs run in here, away from the page. (Even if somebody found a hole in exec.js there'd be nothing to
// steal: no page, no saved data, and the ways to the network are gone. When a program hangs, the page just ends this worker.)
importScripts('lang.js', 'exec.js', 'world.js', 'paint.js', 'levels.js');
const find = id => CHAPTERS.flatMap(c => c.levels).find(l => l.id === id) || {};
for (const k of ['fetch', 'XMLHttpRequest', 'WebSocket', 'WebTransport', 'EventSource', 'BroadcastChannel', 'indexedDB', 'caches', 'importScripts', 'Worker', 'SharedWorker', 'Request', 'cookieStore']) { try { Object.defineProperty(self, k, { value: undefined, configurable: false, writable: false }); } catch (e) { /* not there anyway */ } }
onmessage = ({ data: m }) => {
  let r;
  if (m.job === 'robot') r = World.runAll(m.src, find(m.level));
  else if (m.job === 'paint') r = Paint.runAll(m.src, find(m.level));
  else if (m.job === 'live') r = Paint.live(m.src);
  else if (m.job === 'tick') r = Paint.tick(m.input);
  postMessage({ id: m.id, r });
};
