'use strict';
/* The songs, as text. mix.js turns them into sound. ✏️ EDIT: change a tune or a chord and listen!
   chords: one per bar (C+G: two in a bar). tunes: | between bars, 1 to 7 are the steps of the scale, - holds, . is silence, ^ one octave up, _ one down, # and b half a step
   patterns: x the whole chord, 0 1 2 3 its tones one by one; for the bass R root, F fifth, O octave, T third, S seventh, < > a step before the next root
   beats: k kick, s snare, c clap, h hat, o open hat, p shaker, q t u w extra drums (kit says which); x normal, X strong, o soft, r double
   plan: chords + how many bars (! = crash), then who plays what: d= drums, L: a tune, others = a pattern for every bar (they go round) */
{
const SF = globalThis.SF = globalThis.SF || {};
const kit = { k: 'kick', s: 'snare', c: 'clap', h: 'hat', o: 'openhat', p: 'shaker', q: 'tamb', t: 'tomlo', u: 'tomhi', w: 'wood' };
SF.SONGS = [
  { id: 'sunny', name: 'Sunny Side', line: 'Happy pop', bpm: 104, key: 72, art: 'meadow', kit, room: .6,
    tracks: { L: { i: 'marimba', db: 5, rev: .14 }, W: { i: 'whistle', db: 1, up: -1, rev: .22, echo: .12 }, K: { i: 'guitar', db: -4, lo: 55, pan: -.25 }, B: { i: 'finger', db: 1 }, A: { i: 'box', db: -4, lo: 72, pan: .35, rev: .3 }, P: { i: 'pad', db: -7, lo: 55 } },
    chords: { a: 'C G Am F', b: 'F G C Am F G C C', e: 'C' },
    tunes: { a: '5-3-5-6-|5---2-3-|1-1-2-3-|4---6---|5-3-5-6-|5--67-5-|6-5-3-2-|1-------', b: '^1-^1-7-6-|7-5-----|5-6-5-3-|3---1-2-|4-4-5-6-|7--6^2---|^1---5-3-|^1-------', c: '3-5-3-5-|2---5---|1-3-1-3-|4---5---', e: '1-------' },
    patterns: { 1: 'x-xx-xxx', 2: '0.2.3.2.', 3: '4.3.2.3.', 4: 'x-------', 5: 'R--RF-R-', 6: 'R-RRF-F<' },
    beats: { 0: { p: 'x.o.x.o.x.o.x.o.' }, 1: { k: 'x.......x.......', c: '....x.......x...', p: 'x.o.x.o.x.o.x.o.' }, 2: { k: 'x.....x.x.......', s: '....x.......x...', c: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', p: '..x...x...x...x.' }, 3: { k: 'x.......x.......', c: '....x...x.x.x...' }, f: { k: 'x.....x.x.......', s: '....x.......xxXX', h: 'x.x.x.x.x.......' } },
    plan: ['a2 K=1 d=0', 'a8 K=1 B=5 d=1111111f L:a', '!b8 K=1 B=6 d=2222222f W:b A=2 P=4', 'a4 K=4 B=5 A=3 d=333f L:c', '!b8 K=1 B=6 d=2222222f W:b L:b A=2 P=4', '!e1 K=4 B=4 L:e P=4'] },

  { id: 'boats', name: 'Paper Boats', line: 'Slow waltz', bpm: 100, meter: 3, key: 65, art: 'sea', kit: { ...kit, s: 'brush', q: 'triangle' }, room: 1,
    tracks: { L: { i: 'box', db: 5, up: 1, rev: .35, echo: .15 }, V: { i: 'flute', db: 2, up: 1, rev: .3 }, H: { i: 'harp', db: 0, lo: 53, pan: -.3, rev: .25 }, P: { i: 'strings', db: -5, lo: 55, rev: .3 }, B: { i: 'round', db: -3 } },
    chords: { a: 'F C/E Dm Bb F C/E Bb C', b: 'Bb C Am Dm Gm C F F', e: 'F F' },
    tunes: { a: '3-5-^1-|7---5-|6-5-3-|4-----|3-5-^1-|^2---7-|^1-6-4-|5-----', b: '6-6-^1-|7-6-5-|5-3-5-|6-----|4-4-6-|^2-7-5-|^1-5-3-|1-----', c: '6---^1-|^2---7-|^3-^2-^1-|6-----|4-6-^2-|^4-^2-7-|^1-----|^1-----', e: '^1-----|------' },
    patterns: { 1: '012321', 2: '024543', 3: 'x-----', 4: 'R-----', 5: 'R---F-' },
    beats: { 1: { s: '..x.x.', q: 'x.....' }, 2: { k: 'x.....', s: '..x.xo', p: 'x.x.x.' }, f: { k: 'x.....', s: '..xxxx', q: 'x.....' } },
    plan: ['a4 H=1 d=1', 'a8 H=1 B=4 d=1111111f L:a', 'b8 H=2 B=5 d=2222222f L:b P=3', 'a8 H=1 B=5 d=2222222f V:a P=3', '!b8 H=2 B=5 d=2222222f V:c L:b P=3', 'e2 H=1. B=4 P=3 L:e'] },

  { id: 'nightbus', name: 'Night Bus', line: 'Sleepy lo-fi', bpm: 82, swing: [.5, .58], key: 63, art: 'city', kit: { ...kit, k: 'dusty', s: 'dustysnare', h: 'tick', w: 'rim' }, kitMix: { h: { db: 2, pan: .2 } }, room: .7,
    tracks: { L: { i: 'vibes', db: 5, up: 1, rev: .25, echo: .2 }, V: { i: 'softlead', db: 2, up: 1, rev: .2, echo: .25 }, K: { i: 'epiano', db: -1, lo: 53, rev: .15, pan: -.15 }, B: { i: 'finger', db: 2 }, G: { i: 'muted', db: -3, lo: 60, pan: .4, rev: .2 }, P: { i: 'choir', db: -9, lo: 55 } },
    chords: { a: 'Fm9 Bb7 EbM9 Cm7', b: 'AbM7 Gm7 Fm7 Bb7 AbM7 Gm7 Cm7 Bb7', e: 'EbM9' },
    tunes: { a: '..6-^1-6-5-4-2-..|4---2---........|..5-7-5-3---2-1-|3-------..5-6-7-|^1---6-4-..4-5-6-|5---4-2-_7---....|1---2-3-5-------|3---2-1-........', b: '^1-------7-^1-..5-|7-------..5-3-5-|6---4-6-^1-----..|7---6-4-5-------|^1-------^2-^1-..5-|7-------^2---7---|^1---6-5-3-------|4---2---........', e: '5---------------' },
    patterns: { 1: 'x-----.x-x......', 2: 'x---..x-....x---', 3: 'R-----.R..F-R-..', 4: 'R--.R---F--.S-<-', 5: '....x.......x...', 6: 'x---------------' },
    beats: { 0: { h: 'x.x.x.x.x.x.x.x.' }, 1: { k: 'x......x..x.....', s: '....x.......x...', h: 'x.xox.xox.xox.xo' }, 2: { k: 'x..x...x..x.....', s: '....x..o.o..x...', h: 'x.xxx.xox.xxx.xo', p: '..x...x...x...x.' }, f: { k: 'x......x..x.....', s: '....x....o.xx.xx', h: 'x.x.x.x.x.......' } },
    plan: ['a4 K=1 d=00..', 'a8 K=1 B=3 d=1112111f L:a', '!b8 K=2 B=4 d=2222222f V:b G=5 P=6', 'a4 K=6 B=3 d=...f G=5', '!b8 K=2 B=4 d=2222222f V:b L:b G=5 P=6', 'e1 K=6 B=6 L:e'] },

  { id: 'island', name: 'Island Post', line: 'Beach party', bpm: 122, key: 74, art: 'beach', kit: { ...kit, q: 'conga', w: 'clave' }, kitMix: { q: { pan: -.3, rev: .1 } }, room: .6,
    tracks: { L: { i: 'steel', db: 5, rev: .2 }, V: { i: 'brass', db: 0, up: -1, rev: .15 }, K: { i: 'muted', db: 1, lo: 60, pan: .3 }, B: { i: 'finger', db: 2 }, O: { i: 'organ', db: -8, lo: 57 } },
    chords: { a: 'D A Bm G D A G+A D', b: 'G D A D G Bm A A', e: 'D' },
    tunes: { a: '5.53.5.6|5..2..2.|3.31.3.5|4--6--..|5.53.5.6|7--5--..|6.65.432|1--1--..', b: '^1-^1-7-6-|5---3---|5-5-6-7-|^1-----..|^1-^1-^2-^1-|7---6---|5-6-7-^2-|^2---7---', c: '......5-|......2-|......3-|....4-6-|......5-|......7-|....6-7-|^1-^1-....', e: '1--.....' },
    patterns: { 1: '.x.x.x.x', 2: '.xxx.x.x', 3: 'R-.F-.O-', 4: 'R-RF-RF<', 5: 'x-------' },
    beats: { 0: { w: 'x..x..x...x.x...', q: '..x..xx...x..xx.' }, 1: { k: 'x...x...x...x...', w: 'x..x..x...x.x...', q: '..x..xx...x..xx.', p: 'x.xxx.xxx.xxx.xx' }, 2: { k: 'x...x...x...x...', s: '...x..x....x..x.', q: '..x..xx...x..xx.', p: 'x.xxx.xxx.xxx.xx', o: '..x...x...x...x.' }, f: { k: 'x...x...x...x...', s: '...x..x.xx.xx.xX', p: 'x.xxx.xx' } },
    plan: ['a4 K=1 d=0', 'a8 K=1 B=3 d=1111111f L:a', '!b8 K=2 B=4 d=2222222f L:b O=5', 'a8 K=1 B=3 d=1111111f L:a V:c O=5', '!b8 K=2 B=4 d=2222222f L:b V:b O=5', '!e1 K=5 B=5 L:e O=5'] },

  { id: 'fridge', name: 'Funky Fridge', line: 'Kitchen funk', bpm: 106, key: 64, scale: 'dorian', art: 'kitchen', kit: { ...kit, s: 'tight', w: 'cowbell' }, kitMix: { w: { db: -4, pan: .3 } }, room: .45,
    tracks: { L: { i: 'brass', db: 5, rev: .12 }, V: { i: 'talk', db: 4.5, rev: .12, echo: .14 }, K: { i: 'clav', db: 0, lo: 57, pan: -.3 }, B: { i: 'funkb', db: 2 }, E: { i: 'epiano', db: -3, lo: 57, pan: .25, rev: .15 } },
    chords: { a: 'Em7 A7', b: 'CM7 D7 Em7 Em7 CM7 D7 G B7', e: 'Em7' },
    tunes: { a: '1..3..4..3..1...|4..6..4..3..1...|1..3..4.5-4-3-1-|_7.1-......_7.1-..|1..3..4..3..1...|4..6..7..6..4...|7-7-5-4-5-4-3-1-|1-......1-1-....', b: '5---5-3---1-3---|4---4-2---2-4---|5-------3---1---|....3-4-5-4-3-1-|5---5-3---1-3---|4---4-7---7-4---|^1---7-5---3-5---|2-------#7---5---', e: '1-..............' },
    patterns: { 1: 'x..x..x..xx.x...', 2: '..x..x.x..x..x.x', 3: 'R..R..O..R.S-O..', 4: 'R...R.OR..R.S.O.', 5: 'R--.R.F.O-S-F-<-', 6: 'x-----..x---....' , 7: 'x---------------' },
    beats: { 0: { w: 'x...x...x...x...', h: 'x.xxx.xxx.xxx.xx' }, 1: { k: 'x.....x...x.....', s: '....x..o.o..x..o', h: 'xxxxxxxxxxxxxxxx' }, 2: { k: 'x..x..x...x..x..', s: '....x..o.o..x..o', h: 'x.xxx.xxx.xxx.x.', o: '...............x', w: 'x...x...x...x...' }, f: { k: 'x.....x...x.....', s: '....x..o.xx.xxXX', h: 'xxxxxxxxx.......' } },
    plan: ['a4 K=1 B=3 d=0011', 'a8 K=1 B=34 d=1111111f L:a', '!b8 K=2 B=5 E=6 d=2222222f V:b', 'a4 B=3 d=111f', 'a8 K=12 B=34 d=2222222f L:a E=6', '!b8 K=2 B=5 E=6 d=2222222f V:b L:b', '!e1 K=7 B=7 L:e'] },

  { id: 'sand', name: 'Hot Sand', line: 'Desert drums', bpm: 116, key: 62, scale: 'desert', art: 'desert', kit: { ...kit, k: 'thump', s: 'conga', t: 'tomlo', w: 'bongo', q: 'tamb' }, kitMix: { s: { pan: .2 }, w: { pan: -.3 } }, room: .9,
    tracks: { L: { i: 'zither', db: 6, up: 0, rev: .2, echo: .12 }, V: { i: 'flute', db: 2, up: 1, rev: .3, echo: .12 }, K: { i: 'zither', db: -4, lo: 50, pan: -.35 }, B: { i: 'finger', db: 1 }, P: { i: 'strings', db: -6, lo: 50, rev: .3 } },
    chords: { a: 'D D D Eb Gm D Eb D', b: 'D Gm D D D Gm Eb D', e: 'D' },
    tunes: { a: '1---2-3-4-3-2-1-|2-1-_7-1-........|3---4-5-6-5-4-3-|4-3-2---........|6---6-5-4---4-5-|5---4-3-1-------|2-3-4-5-4-3-2-3-|1-------........', b: '^1---7-^1-5-------|6-5-4-5-3-------|^1---7-^1-^2-^1-7-6-|5-------........|^1---7-^1-^3---^1---|6---5-4-6-------|2-3-4-5-4-3-2-3-|1-------........', e: '1---------------' },
    patterns: { 1: '0..0..1.0..0..2.', 2: '0.120.120.120.12', 3: 'R..R..F.R...F...', 4: 'R..R..O.R..F..<.', 5: 'x---------------' },
    beats: { 0: { s: 'x..x..x.x..x..x.' }, 1: { k: 'x.....x...x.....', s: 'x..x..x.x..x..x.', w: '....x.......x.xx', q: '..x...x...x...x.' }, 2: { k: 'x...x...x...x...', s: 'x..xx.x.x..xx.x.', w: '..x.x..x..x.x.xx', q: 'x.xxx.xxx.xxx.xx', c: '....x.......x...' }, f: { k: 'x...x...x...x...', t: '........x.x.x.xx', u: 'x.x.x.x.....xxxx' } },
    plan: ['a4 K=1 d=00..', 'a8 K=1 B=3 d=1111111f L:a', '!b8 K=2 B=4 d=2222222f V:b P=5', 'a4 B=3 K=1 d=000f', 'a8 K=2 B=4 d=1111111f L:a P=5', '!b8 K=2 B=4 d=2222222f V:b L:b P=5', '!e1 K=5 B=5 L:e P=5'] },

  { id: 'neon', name: 'Neon Rain', line: 'Night drive', bpm: 110, key: 69, scale: 'minor', art: 'neon', kit: { ...kit, k: 'thump', s: 'fat' }, room: 1, duck: .45,
    tracks: { L: { i: 'sawlead', db: 2, rev: .25, echo: .25 }, B: { i: 'pluckb', db: 1 }, A: { i: 'pluck', db: -3, lo: 64, pan: .3, rev: .2, echo: .3 }, P: { i: 'night', db: -2, lo: 52, rev: .3 }, G: { i: 'bell', db: -2, up: 0, rev: .35, echo: .3 } },
    chords: { a: 'Am F C G', b: 'F G Am Am F G C E', e: 'Am' },
    tunes: { a: '1--3--5-|6-----5-|3--5--7-|7-----^1-|^1--7--5-|6---^1---|7--5--3-|4-3-2---', b: '^3---^1---|^2---^4-^3-|^3-^2-^1---|..5-^1-^2-|^3---^1---|^2---^4---|^5-----^4-|^2-----#7-', g: '5-------|1-------|5-------|2-------', e: '1-------' },
    patterns: { 1: 'RRRRRRRR', 2: 'RRORRRO<', 3: '0123201232012321', 4: 'x---------------', 5: '0.2.3.2.4.2.3.2.' },
    beats: { 0: { k: 'x...x...x...x...' }, 1: { k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...x.' }, 2: { k: 'x...x...x...x...', s: '....x.......x...', h: 'x.xxx.xxx.xxx.xx', o: '..x...x...x...x.' }, f: { k: 'x...x...x...x...', s: '....x.......x.xx', t: '........xx......', u: '..........xx....' } },
    plan: ['a4 A=5 P=4', 'a8 A=5 B=1 P=4 d=1111111f L:a', '!b8 A=3 B=2 P=4 d=2222222f L:b', 'a4 A=5 P=4 d=000f G:g', '!b8 A=3 B=2 P=4 d=2222222f L:b +hit', 'a4 A=3 B=2 P=4 d=222f L:a', '!e1 P=4 B=4 L:e'] },
  { id: 'disco', name: 'Kitchen Disco', line: 'House party', bpm: 124, key: 65, scale: 'minor', art: 'disco', kit: { ...kit, k: 'thump' }, room: .7, duck: .5,
    tracks: { L: { i: 'piano', db: 8, rev: .15 }, V: { i: 'strings', db: 7, up: 1, rev: .25 }, S: { i: 'stab', db: -1, lo: 60, rev: .15, echo: .15 }, B: { i: 'rubber', db: 2 }, P: { i: 'pad', db: -4, lo: 53 }, K: { i: 'piano', db: -3, lo: 60, pan: -.15 } },
    chords: { a: 'Fm7 Bbm7 Eb7 AbM7', b: 'Fm7 Bbm7 Eb7 AbM7', e: 'Fm7' },
    tunes: { a: '5..5..4..3..1...|4..4..3..1.._7...|2..2..4..2.._7...|3...5...7-......|5..5..4..3..1...|4..4..6..4..^1...|7..7..6..4..2...|3-......3-3-....', b: '^1---7-5---5-7---|^1---^1-7-6---4---|7---7-6-4---2---|5-------3-5-7---|^1---7-5---5-7---|^1---^1-^2-^3---^1---|^2---7-^2-^4---^2---|^3-------........', e: '1---------------' },
    patterns: { 1: '..x...x...x...x.', 2: 'x..x..x...x..x..', 3: 'R.OOR.OOR.OOR.O<', 4: 'R..R..R.O..R..<.', 5: 'x---------------' },
    beats: { 0: { k: 'x...x...x...x...' }, 1: { k: 'x...x...x...x...', c: '....x.......x...', o: '..x...x...x...x.' }, 2: { k: 'x...x...x...x...', c: '....x.......x...', o: '..x...x...x...x.', h: 'x.xxx.xxx.xxx.xx', q: '..x...x...x...x.' }, 3: { h: 'x.x.x.x.x.x.x.x.', c: '....x.......x...' }, f: { k: 'x...x...x.......', c: '....x.......xxxx', s: '........x.x.xxxx' } },
    plan: ['a4 d=0001 P=5', 'a8 S=1 B=4 d=1111111f L:a', '!b8 S=2 K=2 B=3 d=2222222f V:b P=5', 'a4 P=5 K=2 d=333f +rise', '!a8 S=1 B=3 d=2222222f L:a P=5', '!b8 S=2 K=2 B=3 d=2222222f V:b L:b P=5', '!e1 K=5 B=5 L:e'] },

  { id: 'giant', name: 'Little Giant', line: 'Big adventure', bpm: 120, key: 67, art: 'peaks', kit: { ...kit, k: 'boom', t: 'tomlo', u: 'tomhi' }, kitMix: { k: { rev: .12 }, t: { rev: .2, pan: -.3 }, u: { rev: .2, pan: .3 }, s: { rev: .15 } }, room: 1.05,
    tracks: { L: { i: 'brass', db: 4, rev: .28 }, V: { i: 'violin', db: 3, up: 1, rev: .3 }, S: { i: 'strings', db: 1, lo: 55, rev: .25 }, B: { i: 'round', db: 0 }, H: { i: 'harp', db: 1, lo: 62, rev: .25, pan: .3 }, C: { i: 'choir', db: -3, lo: 55, rev: .3 } },
    chords: { a: 'G D/F# Em C G/B C D D', b: 'Em C G D Em C Am D', e: 'G G' },
    tunes: { a: '1-----3--4--|5-----2-----|3-----4--5--|6-----4-----|5--6--7--^1--|6-----^1-----|7-----6--5--|5---------..', b: '^3--^3-^2^1-----|^1--^1-76-----|5--5-6^1-----|^2-----7-----|^3--^3-^2^3-----|^4-----^1-----|^4--^3--^2--^1--|^2---------..', e: '^1--1-11-----|------------' },
    patterns: { 1: 'x-.x-xx-.x-x', 2: '012345432101', 3: 'R-----F-----', 4: 'R--R-RR--R-R', 5: 'x-----------' },
    beats: { 0: { k: 'x...........', t: '......x..x.x' }, 1: { k: 'x.....x.....', t: '...x.x...x.x', p: 'x.xx.xx.xx.x' }, 2: { k: 'x.....x.....', s: '...x.x...x.x', c: '...x.....x..', t: 'x.....x.....', q: 'x.xx.xx.xx.x' }, f: { k: 'x.....x.....', t: '......xxx...', u: 'xxx.........', s: '.........xXX' } },
    plan: ['a4 H=2 d=0', 'a8 S=5 B=3 H=2 d=1111111f L:a', '!b8 S=1 B=4 C=5 d=2222222f V:b', 'a4 H=2 C=5 B=3 d=000f', '!a8 S=1 B=4 H=2 d=2222222f L:a', '!b8 S=1 B=4 C=5 d=2222222f V:b L:b', '!e2 S=5. B=5. C=5. L:e d=2.'] },

  { id: 'steam', name: 'Steam Kitchen', line: 'Quick swing', bpm: 158, swing: [1, .64], key: 70, art: 'club', kit: { ...kit, h: 'ride', q: 'hat', s: 'brush', w: 'snap' }, room: .6,
    tracks: { L: { i: 'brass', db: 3, up: -1, rev: .16 }, V: { i: 'vibes', db: 5, rev: .2 }, K: { i: 'piano', db: -2, lo: 56, pan: -.2, rev: .12 }, B: { i: 'finger', db: 3 } },
    chords: { a: 'Bb6 Gm7 Cm7 F7 Bb6 Gm7 Cm7+F7 Bb6', b: 'Eb6 Eb6 Bb6 Bb6 C7 C7 F7 F7', e: 'Bb6' },
    tunes: { a: '5-65.3-.|5-65.1-.|2-46.^1-.|7-65.4-.|5-65.3-.|5-65.^1-.|^1-76.4-2|1--1....', b: '4-4-6-^1-|^2-^1-6---|5-5-6-5-|3------.|#4-#4-6-^1-|^2---6---|7-7-^1-^2-|^4-^2-7-5-', c: '1.35.6.5|6.53.1..|2.46.^1.6|7.^27.5..|1.35.6.5|^1.65.3..|4.6^2.7.5|1..^1....', e: '1--.....' },
    patterns: { 1: '..x...x.', 2: '.x..x..x', 3: 'RTF<', 4: 'ROF<', 5: 'x-------', 6: 'x--x....' },
    beats: { 0: { w: '..x...x.' }, 1: { h: 'x.xxx.xx', q: '..x...x.', k: 'x...x...' }, 2: { h: 'x.xxx.xx', q: '..x...x.', k: 'x.o.x.o.', s: '..x..xx.' }, f: { h: 'x.x.....', s: '..xxxxXX', k: 'x...x...' } },
    plan: ['a4 B=34 d=0', 'a8 B=34 K=1 d=1111111f V:a', 'b8 B=43 K=2 d=2222222f L:b', 'a8 B=34 K=1 d=1111111f V:c', '!b8 B=43 K=2 d=2222222f L:b V:b', '!a8 B=34 K=2 d=2222222f L:a V:a', '!e1 K=6 B=5 L:e'] },

  { id: 'north', name: 'Northern Lights', line: 'Dreamy trance', bpm: 136, key: 64, scale: 'minor', art: 'north', kit: { ...kit, k: 'thump', s: 'bigclap' }, room: 1.1, duck: .6,
    tracks: { L: { i: 'bigsaws', db: 3, up: 1, rev: .25, echo: .2 }, S: { i: 'softlead', db: 3, up: 1, rev: .3, echo: .3 }, A: { i: 'pluck', db: 0, lo: 64, pan: .2, rev: .22, echo: .35 }, P: { i: 'glasspad', db: -2, lo: 52, rev: .3 }, B: { i: 'acid', db: -1 } },
    chords: { a: 'Em C G D', b: 'C D Em G C D Em Em', e: 'Em' },
    tunes: { a: '5-----3-|6---5-3-|5-----7-|4---2---|5-----3-|6---^1---|7-----5-|^2---7---', b: '^3--^2--^1-|^2--7--^2-|^1-----7-|5---7-^1-|^3--^2--^1-|^2--^4--^2-|^5-----^3-|^1------.', e: '1-------' },
    patterns: { 1: '0.12.01.2.10.12.', 2: '0213021302130213', 3: '..R...R...R...R.', 4: '.RRR.RRR.RRR.RRR', 5: 'x---------------' },
    beats: { 0: { k: 'x...x...x...x...' }, 1: { k: 'x...x...x...x...', o: '..x...x...x...x.', h: 'xxxxxxxxxxxxxxxx' }, 2: { k: 'x...x...x...x...', s: '....x.......x...', o: '..x...x...x...x.', h: 'x.xxx.xxx.xxx.xx' }, 3: { s: 'x...x...x...x...' }, 4: { s: 'xxxxxxxxxxxxxxxx' }, f: { k: 'x...x...x.......', s: '....x.......x.xx' } },
    plan: ['a4 A=1 P=5', 'a8 A=1 P=5 B=3 d=0001111f S:a', 'b8 A=2 P=5 B=3 d=1111111f S:b', 'a4 A=1 P=5 d=3334 +rise', '!b8 L:b A=2 P=5 B=4 d=2222222f +hit', '!a8 L:a A=1 P=5 B=4 d=2222222f', '!b8 L:b A=2 P=5 B=4 d=2222222f', 'e1 P=5 L:e'] },

  { id: 'picnic', name: 'Robot Picnic', line: 'Beepy game tune', bpm: 150, key: 67, art: 'pixel', kit: { ...kit, k: 'gamekick', s: 'gamesnare', h: 'tick' }, room: .5,
    tracks: { L: { i: 'game', db: 4, rev: .08, echo: .16 }, V: { i: 'trilead', db: 2, up: 1, rev: .12 }, A: { i: 'game', db: -7, lo: 60, pan: .35 }, B: { i: 'rubber', db: 1 }, S: { i: 'pluck', db: -4, lo: 60, pan: -.3 } },
    chords: { a: 'G D Em C G D C D', b: 'Em Bm C G Am C D D', e: 'G' },
    tunes: { a: '5.3.1.35|^2---7-5-|6.6.^1.76|6---4-5-|5.3.1.35|^2---^3-^2-|^1-7-6-5-|5-67^2---', b: '^3---^3^2^1-|7---7-^1-|^1---7-6-|5-----5-|6---6-7-|^1---^2-^1-|7-5-7-^2-|^2------.', c: '1.1.5.5.|7.7.5.5.|6.6.3.3.|4.4.6.6.|1.1.5.5.|7.7.^2.^2.|^1.^1.6.6.|7.5.7.^2.', e: '^1.5.1...' },
    patterns: { 1: '0123012301230123', 2: '0.1.2.1.0.1.2.1.', 3: 'R.O.R.O.', 4: 'R.RO.RO<', 5: 'x.x...x.' },
    beats: { 0: { h: 'x...x...x...x...' }, 1: { k: 'x.......x.......', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' }, 2: { k: 'x.....x.x.x.....', s: '....x.......x...', h: 'xxx.xxx.xxx.xxx.' }, f: { k: 'x.......x.......', s: '....x...x.x.xxxx' } },
    plan: ['a4 A=2 d=0', 'a8 A=2 B=3 d=1111111f L:a', '!b8 A=1 B=4 d=2222222f L:b S=5', 'a8 A=2 B=3 d=1111111f V:c', '!b8 A=1 B=4 d=2222222f L:b V:b S=5', '!a8 A=1 B=4 d=2222222f L:a S=5', '!e1 L:e'] },

  { id: 'socks', name: 'Socks of Steel', line: 'Final battle', bpm: 160, key: 60, scale: 'minor', art: 'forge', kit: { ...kit, k: 'hard', s: 'fat' }, room: .7,
    tracks: { L: { i: 'brass', db: 4, rev: .15 }, V: { i: 'sawlead', db: 3, up: 1, rev: .2, echo: .14 }, G: { i: 'growl', db: 0, bass: 36 }, S: { i: 'strings', db: 1, lo: 60, rev: .18 }, C: { i: 'choir', db: 0, lo: 55, rev: .3 } },
    chords: { a: 'Cm Cm Ab G Cm Ab Fm G', b: 'Cm Ab Eb Bb Cm Ab Fm G', e: 'Cm' },
    tunes: { a: '1.1.3.1.|1.1.4.3.|6.6.5.3.|2---_#7---|1.1.3.5.|6---5-3-|4-4-3-4-|5---5---', b: '^1---5---|6-5-6-^1-|7---5---|4---2-4-|5---3---|6---^1---|^1-7-6-4-|5---#7---', e: '1-..1-..' },
    patterns: { 1: 'R.RRR.RRR.RRR.RR', 2: 'R.R.R.R.R.R.F.<.', 3: 'x.x.x.x.x.x.x.x.', 4: 'x---------------', 5: 'x...x...' },
    beats: { 0: { k: 'x...x...x...x...', t: '..x...x...x...xx' }, 1: { k: 'x.x...x.x.x...x.', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' }, 2: { k: 'x.xxx.xxx.xxx.xx', s: '....x.......x...', q: 'x...x...x...x...', o: '..x...x...x...x.' }, f: { k: 'x.x.x.x.x.x.x.x.', s: '....x...', t: '........xxxx....', u: '............xxxx' } },
    plan: ['a4 G=2 d=0', 'a8 G=1 d=1111111f L:a', '!b8 G=2 S=3 d=2222222f V:b C=4', 'a4 C=4 S=3 d=000f', '!a8 G=1 S=3 d=2222222f L:a', '!b8 G=1 S=3 d=2222222f V:b L:b C=4', '!e1 G=5 S=5 L:e d=1'] },

  { id: 'thunder', name: 'Thunder Shoes', line: 'Super fast', bpm: 172, key: 62, scale: 'minor', art: 'storm', kit: { ...kit, k: 'hard', s: 'tight' }, room: .8, duck: .25,
    tracks: { L: { i: 'piano', db: 6, up: 1, rev: .2, echo: .15 }, V: { i: 'sawlead', db: 2, up: 1, rev: .22, echo: .2 }, B: { i: 'growl', db: 1 }, U: { i: 'sub', db: -1 }, P: { i: 'glasspad', db: -2, lo: 53, rev: .3 }, A: { i: 'pluck', db: -3, lo: 62, pan: .3, rev: .2, echo: .25 } },
    chords: { a: 'Dm Bb F C', b: 'Gm Bb Dm C', e: 'Dm' },
    tunes: { a: '1-3-5---|6---5-3-|5-5-7---|4---3-2-|1-3-5---|6---^1---|^3---^2-^1-|7---4---', b: '^1--^1--7-|6--6--5-|5-----3-|4---2---|^1--^1--^2-|^3--^3--^1-|^5---^3---|^2---7---', e: '1-------' },
    patterns: { 1: 'R-----R-..F-R---', 2: 'R-..R-O-..R-..<-', 3: 'x---------------', 4: '0.2.3.2.4.3.2.1.' },
    beats: { 0: { h: 'x.x.x.x.x.x.x.x.' }, 1: { k: 'x.........x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' }, 2: { k: 'x.........x.....', s: '....x..o.o..x..o', h: 'x.xxx.xxx.xxx.xx', q: '..x...x...x...x.' }, f: { k: 'x.........x.....', s: '....x..x.xx.xxXX', h: 'x.x.x.x.' } },
    plan: ['a4 P=3 A=4', 'a8 P=3 A=4 U=3 d=0000000f L:a +rise', '!a8 P=3 B=1 d=1111111f L:a', '!b8 P=3 B=2 A=4 d=2222222f V:b', 'a4 P=3 L:a', '!a8 P=3 B=1 A=4 d=2222222f V:a', '!b8 P=3 B=2 A=4 d=2222222f V:b L:b', '!e1 P=3 U=3 L:e'] },
];
SF.songById = id => SF.SONGS.find(s => s.id === id) || (SF.compose && /^d\d{8}$/.test(id) ? SF.compose(id) : null);
}
if (typeof module !== 'undefined') module.exports = globalThis.SF;
