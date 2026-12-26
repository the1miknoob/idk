// The ready-made battles of "Build your own battle". Each one was played many times by the computer against itself.
// ✏️ EDIT: change them or add your own! The board is written the way you see it (the enemy at the top, you at the bottom):
//   map:  K Q R B N P are the chess army, the other letters are in `who` (names of units from rules.js, a-q is a queen that changed sides…)
//   land: w water, r rocks, t trench, x barbed wire, m mine, s sand, j jungle, u tunnel, o bug hole
//   w: how the chess army wins (all, target, escape, hold), lim: turns, night: true, star: [row, column] of the target (1 is top left)
(function (root) {
  'use strict';
  const O = root.CVTOwn || require('./own.js');
  const TWIN = { q: 'a-q', r: 'a-r', b: 'a-b', n: 'a-n', p: 'a-p' };
  const LIST = [
    { k: 'closet', i: '🔥', tag: 'Tiny', n: 'Broom closet', s: 'A king, two dogs and a very big tank in a very small room.', who: { d: 'k9', t: 't35' },
      map: ['. . . . . . . .', '. . d t . d . .', '. . . . . . . .', '. . . . . . . .', '. . P P P P . .', '. . N K Q N . .', '. . . . . . . .', '. . . . . . . .'],
      land: ['rrrrrrrr', 'rr....rr', 'rr....rr', 'rr....rr', 'rr....rr', 'rr....rr', 'rrrrrrrr', 'rrrrrrrr'] },
    { k: 'twin', i: '👑', tag: 'Funny', n: 'Evil twins', s: 'Your chess army looked into a mirror. The mirror looked back.', who: TWIN,
      map: ['r n b q q b n r', 'p p p p p p p p', '. . . . . . . .', '. . . . . . . .', '. . . . . . . .', '. . . . . . . .', 'P P P P P P P P', 'R N B Q K B N R'] },
    { k: 'pawns', i: '⚔️', tag: 'Funny', n: 'Pawn parade', s: 'The big pieces are on holiday. The pawns said: we can do this.', who: { t: 't34a', b: 'bmp', k: 'kv' },
      map: ['. t . k . . t .', '. b . . . . b .', '. . . . . . . .', '. . . . . . . .', 'P P P P P P P P', 'P P P P P P P P', 'P P P . . P P P', '. . . . K . . .'] },
    { k: 'bridge', i: '🌊', tag: 'Classic', n: 'One bridge', s: 'One river, one bridge, and everybody wants to go first.', who: { a: 't34a', t: 't34b', k: 'kv', m: 'mortar', s: 'sniper' },
      map: ['. . . k . . m .', '. t . a . . t .', '. . . . . . . .', '. . . . . . . .', '. . . . . . . .', '. . P . . P . .', 'P P . P P . P P', 'R N B Q K B N R'],
      land: ['........', '........', '........', 'www..www', 'www..www', '........', '........', '........'] },
    { k: 'island', i: '🌊', tag: 'Hold out', n: 'Island holiday', s: 'The boat home comes in 15 turns. So do the submarines.', w: 'hold', lim: 15, who: { g: 'gunboat1', u: 'sub1', v: 'sub2', d: 'destroyer1', b: 'gunboat', s: 'support' },
      map: ['. b . . s . u .', '. . . . . . . .', '. . B P P N . .', 'd . R K R . . u', 'v . . P P . . d', '. . N . . B . .', '. . . . . . . .', '. v . . . . b .'],
      land: ['wwwwwwww', 'wwwwwwww', 'wws..sww', 'ww....ww', 'ww....ww', 'wws..sww', 'wwwwwwww', 'wwwwwwww'] },
    { k: 'escape', i: '👑', tag: 'Escape', n: 'The great escape', s: 'The king is behind enemy lines, in his pyjamas. Bring him home.', w: 'escape', lim: 25, who: { o: 'op1', p: 'op2', d: 'k9', r: 'rifle1', m: 'nest1' },
      map: ['. . . . . . . .', '. r . . m . . r', '. . . d . . . .', '. o . . . . p .', '. . . . . . . .', '. . . . . . . .', '. P N P P B P .', '. . R Q K R . .'],
      land: ['........', '..r..r..', 'j......j', 'j.r..r.j', '........', '..j..j..', '........', '........'] },
    { k: 'bugs', i: '🔥', tag: 'Classic', n: 'Bug hotel', s: 'Twelve holes, no reception, terrible breakfast.', who: { b: 'brood', c: 'crawler', s: 'spitter', g: 'grub' },
      map: ['. s . b . . s .', 'c . c s . c . c', '. g . . . . g .', '. . . . . . . .', '. . . . . . . .', '. . . . . . . .', 'P P P P P P P P', 'R N B Q K B N R'],
      land: ['..o..o..', '.o....o.', '........', 'o..oo..o', '.o....o.', '..o..o..', '........', '........'] },
    { k: 'rain', i: '🎯', tag: 'Hold out', n: 'Drone rain', s: 'It\'s raining drones. Stay under the pawns for 12 turns.', w: 'hold', lim: 12, who: { d: 'drone', e: 'drone2', l: 'launcher' },
      map: ['d . . l . l . e', '. . . . . . . .', 'e . . d . . . d', '. . . . . . . .', '. . . . . . . .', '. P P P P P P .', '. P N R B N P .', '. P R Q K P B .'] },
    { k: 'giants', i: '🦖', tag: 'Funny', n: 'Two giants, three queens', s: 'Somebody ordered one Kaiju and got two. Send all the queens we have.', who: { k: 'kaiju' },
      map: ['. . . . . . . .', '. k . . . k . .', '. . . . . . . .', '. . . . . . . .', '. . . . . . . .', '. . . . . . . .', 'P P Q . . P P P', '. . Q . K Q . .'] },
    { k: 'wall', i: '⭐', tag: 'Target', n: 'Behind the wall', s: 'The spymaster drinks tea behind three lines of wire. Spill it.', w: 'target', lim: 30, star: [1, 5], who: { n: 'nest1', o: 'nest2', m: 'tmortar', s: 'spymaster', r: 'rifle1', f: 'flamer' },
      map: ['. . m . s . . .', '. n . r . f o .', '. . . . . . . .', '. . . . . . . .', '. . . . . . . .', '. . . . . . . .', 'P P P P P P P P', 'R N B Q K B N R'],
      land: ['........', 'tttttttt', 'xx.xx.xx', '........', '.t....t.', '........', '........', '........'] },
    { k: 'mines', i: '💀', tag: 'Classic', n: 'Watch your step', s: 'The enemy lost the map of its own minefield. Good luck to both of you.', who: { e: 'eng1', f: 'eng2', m: 'mortar', d: 'dozer', p: 'petard', g: 'mg' },
      map: ['. m . p . . m .', 'e . g . d g . f', '. . . . . . . .', '. . . . . . . .', '. . . . . . . .', '. . . . . . . .', 'P P P P P P P P', 'R N B Q K B N R'],
      land: ['........', '........', 'm..m..m.', '.m..m..m', 'm..m..m.', '.m..m..m', '........', '........'] },
    { k: 'zoo', i: '🌙', tag: 'Night', n: 'Night at the zoo', s: 'Somebody left the gate open, and somebody else turned off the lights.', night: true, who: { d: 'k9', c: 'crawler', k: 'kaiju', s: 'spitter' },
      map: ['. . . . . . . .', '. d . k . . d .', '. . . . . . . .', '. c . . . . c .', '. . . . . . . .', '. . . . . . . .', 'P P P P P P P P', 'R N B Q K B N R'],
      land: ['........', '........', 'j......j', '..j..j..', '........', 'j......j', '........', '........'] },
    { k: 'sky', i: '🚀', tag: 'Hard', n: 'Don\'t look up', s: 'The ground is empty. That\'s the bad news.', who: { b: 'b17', h: 'heli', s: 'stuka', y: 'fighter', d: 'drone', g: 'gunship' },
      map: ['. b . g . . b .', 'y . s . . s . y', '. . . h d . . .', '. . . . . . . .', '. . . . . . . .', '. . . . . . . .', 'P P P P P P P P', 'R N B Q K B N R'] },
    { k: 'party', i: '🏰', tag: 'Huge', n: 'Everybody came', s: 'We invited every army for cake. Nobody brought cake.', who: { t: 't34b', h: 'heli', o: 'how1', f: 'fo1', e: 'eng1', r: 'rifle1', q: 'quad1', j: 'jeep', s: 'skier', z: 'haz1', g: 'flak', u: 'guer1', y: 'spycar', c: 'crawler', b: 'bot1', k: 'cloak1', d: 'k9', p: 'para', x: 'spitter' },
      map: ['o t x . . j g y', '. u b e . s . q', '. d c f k p . .', '. . . . . . . .', '. . . . . . . .', 'R B N . . N B R', 'P P P P P P P P', 'R N B Q K B N R'] },
  ];
  const LAND = { w: 'water', r: 'rock', t: 'trench', x: 'wire', m: 'mine', s: 'sand', j: 'jungle', u: 'tunnel', o: 'hole' };
  function read(b) {
    const c = new Array(64).fill(''), g = new Array(64).fill('');
    b.map.forEach((line, row) => line.split(/ +/).forEach((ch, col) => { if (ch !== '.') { const v = (b.who || {})[ch] || ch; c[col * 8 + 7 - row - (O.bigOf(v) ? 1 : 0)] = v; } }));   // (a giant's letter is its top left corner)
    (b.land || []).forEach((line, row) => [...line].forEach((ch, col) => { if (LAND[ch]) g[col * 8 + 7 - row] = LAND[ch]; }));
    return O.check({ ...b, c, g, vip: b.star ? (b.star[1] - 1) * 8 + 8 - b.star[0] : -1 });
  }
  const API = LIST.map(b => ({ k: b.k, tag: b.tag, d: read(b) }));
  root.CVTOwnList = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
