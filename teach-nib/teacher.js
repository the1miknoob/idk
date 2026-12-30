// teacher.js: the lesson. It takes your examples, makes more of them (a bit turned, a bit shaky) and lets the network practise.
// It runs in a Worker (worker.js), or in the page in small slices when there is no Worker.
'use strict';
const Teacher = (() => {
  const N = typeof Net !== 'undefined' ? Net : require('./net.js'), I = typeof Ink !== 'undefined' ? Ink : require('./ink.js');
  // ✏️ EDIT: blocks in Nib's middle layer, how often it goes through all examples, and how many versions of your drawings it makes for each thing
  const HIDDEN = 24, PASSES = 40, COPIES = 70;
  // kinds: [{ ex: [strokes or Float32Array, …] }, …]   fair: every kind gets equally much practice, no matter how many examples it has
  function practice(kinds, r, o = {}) {
    const X = [], Y = [], copies = o.copies || Math.max(36, Math.round(COPIES * Math.min(1, 6 / kinds.length))), most = Math.max(1, ...kinds.map(k => k.ex.length));
    kinds.forEach((k, y) => {
      const ex = k.ex.filter(e => e && e.length); if (!ex.length) return;
      const n = o.fair === false ? Math.max(1, Math.round(copies * ex.length / most)) : Math.max(copies, ex.length);
      for (let i = 0; i < n; i++) {
        const e = ex[i % ex.length], first = i < ex.length; let x;
        if (Array.isArray(e)) x = I.look(first ? e : I.vary(e, r, o.much || 1));
        else { x = Float32Array.from(e); if (!first) { const up = 1 + (r() - .5) * .3, add = (r() - .5) * .12; for (let q = 0; q < x.length; q++) x[q] = x[q] * up + add + (r() - .5) * .08; } }
        X.push(x); Y.push(y);
      }
    });
    return { X, Y };
  }
  // gentle: slow at first, so that people can see the mistakes go down
  function lesson(kinds, o = {}) {
    const r = N.dice(o.seed || 11), { X, Y } = practice(kinds, r, o), size = X.length ? X[0].length : I.IN, of = o.passes || PASSES;
    const net = o.net || new N([size, ...(o.hidden || [HIDDEN]), Math.max(2, kinds.length)], { seed: o.seed || 11, act: o.act });
    let pass = 0;
    return { net, X, Y, step() { pass++; const q = net.pass(X, Y, { dice: r, batch: 12, how: 'smart', rate: (o.rate || .1) * (pass > of * .7 ? .35 : o.gentle ? Math.min(1, .004 + (pass / of / .5) ** 3) : 1), decay: 2e-4 }); return { pass, of, loss: q.loss, wrong: q.wrong, done: pass >= of || !X.length }; } };
  }
  // the whole lesson with pauses in between, so that people can watch and the page keeps answering
  function start(o, post) {
    const L = lesson(o.kinds, o), now = () => performance.now(); let on = true;
    const turn = () => { if (!on) return; const t = now(), q = L.step(), i = (q.pass * 7) % Math.max(1, L.X.length); post({ ...q, w: L.net.w.map(w => Float32Array.from(w)), sizes: L.net.sizes, act: L.net.act, x: L.X[i], y: L.Y[i] }); if (!q.done) setTimeout(turn, Math.max(4, (o.pace || 0) - (now() - t))); };
    setTimeout(turn, 0); return () => { on = false; };
  }
  return { practice, lesson, start, HIDDEN, PASSES };
})();
if (typeof module !== 'undefined') module.exports = Teacher;
