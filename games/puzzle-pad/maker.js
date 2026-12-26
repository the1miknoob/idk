'use strict';
// Makes puzzles in the background, so the page never stops moving while a hard one is being made.
importScripts('logic.js', 'logic-grid.js', 'pictures.js', 'logic-more.js');
onmessage = e => { const { id, k, l, s } = e.data; try { postMessage({ id, P: self.PP.make(k, l, s) }); } catch (err) { postMessage({ id, error: String(err) }); } };
