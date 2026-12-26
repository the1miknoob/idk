// Plays battles in the background, the computer against itself: for "How fair is it?" and "Surprise me" (builder.js)
importScripts('rules.js', 'own.js');
const O = self.CVTOwn;
onmessage = e => {
  const { d, n, level, lucky } = e.data;
  if (lucky) { postMessage({ made: O.toLink(O.lucky()) }); return; }
  const D = O.check(d); if (!D) return;
  O.load(D);
  for (let k = 0; k < n; k++) { const r = O.play(level); postMessage({ w: r.winner, t: r.turns }); }
};
