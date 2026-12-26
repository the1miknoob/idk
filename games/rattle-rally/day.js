'use strict';
// Rattle Rally: a helper in the background. The robot tests the track of the day here, so the page doesn't stand still.
importScripts('physics.js', 'cars.js', 'track.js', 'run.js', 'bot.js', 'roads.js');
onmessage = e => globalThis.RR.makeDay(String(e.data), d => postMessage(d));
