'use strict';
// The hard work happens here, next to the page, so the page never stands still: playing the songs into sound, and listening to yours.
importScripts('../../beat-bakery/sounds.js', 'core.js', 'listen.js', 'mapper.js', 'mix.js', 'songs.js', 'compose.js', 'stretch.js');
let hits = null;
onmessage = e => {
  const { id, job, ...a } = e.data; let last = -1; const say = k => { if (k - last > .03) { last = k; postMessage({ id, at: k }); } }, done = (r, move = []) => postMessage({ id, done: r }, move);
  try {
    if (job === 'song') { const m = SF.mix(SF.songById(a.song), { speed: a.speed || 1, say }); SF.forget(); done(m, m.ch.map(c => c.buffer)); }
    else if (job === 'hits') { hits = hits || a.list.map(n => BB.render(BB.byId[n], 60).ch[0]); done(hits); }
    else if (job === 'listen') { const r = SF.listen(new Float32Array(a.x), a.sr, say); done(r); }
    else if (job === 'stretch') { const c = SF.stretch(a.ch.map(b => new Float32Array(b)), a.sr, a.speed, say); done({ ch: c, sr: a.sr }, c.map(x => x.buffer)); }
  } catch (err) { postMessage({ id, error: String(err && err.message || err) }); }
};
