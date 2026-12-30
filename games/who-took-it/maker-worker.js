'use strict';
// makes new cases in the background, so the page never stops
importScripts('logic.js', 'people.js', 'words.js');
onmessage = e => { const [seed, lv, want] = e.data; let P = null; try { P = CASE.build(seed, lv, want || {}); } catch (x) {} postMessage(P && JSON.parse(JSON.stringify(P, (k, v) => k === 'steps' ? undefined : v))); };
