'use strict';
// The robot that checks your own levels thinks in here
importScripts('rules.js', 'levels.js', 'robot.js');
onmessage = e => { const { id, m } = e.data; let p; try { p = Robot.prove(Levels.own(m, 1), 'blip', { max: 20000 }); } catch (x) { p = { ok: false, x: 0 }; } postMessage({ id, ok: p.ok, x: p.x || 0 }); };
