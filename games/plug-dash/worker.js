'use strict';
// The helper robot thinks in here, so the page never stops moving.
importScripts('rules.js', 'robot.js');
onmessage = e => { const { id, level, o } = e.data; let L; try { L = Rules.compile(level); } catch (x) { return postMessage({ id, bad: true }); } if (!L.exit) return postMessage({ id, bad: true });
  let path = null, far = null; for (const g of o.tries || [2.2, 5]) { const j = Robot.search(L, { greed: g, max: o.max || 40000 }); j.run(1e9); if (j.path) { path = j.path; break; } far = j.end; }
  postMessage({ id, path, far: far && !path ? { x: far.s.x, y: far.s.y } : null }); };
