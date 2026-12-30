// worker.js: lets Nib practise beside the page, so that drawing and buttons never get stuck
'use strict';
importScripts('net.js', 'ink.js', 'digits.js', 'teacher.js');
let stop = null;
onmessage = e => { const o = e.data || {}; if (stop) stop(); stop = null; if (o.do !== 'teach') return; if (o.from) { o.net = Net.load(o.from); if (o.digits) Digits.addPractice(o); } stop = Teacher.start(o, m => postMessage({ ...m, id: o.id })); };
