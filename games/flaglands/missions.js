'use strict';
/* missions.js: the campaign. ✏️ EDIT: maps, units, texts and goals are all here.
   map letters: . grass  - road  f forest  h hills  m mountain  s swamp  r river  = bridge  ~ sea  o reef
   H B F A W T = your capital, city, factory, airport, harbor, bunker · K R G P X U V = the same (and radar) in red
   C E Q Y M L D = free city, factory, airport, harbor, gold mine, lab, radar · J i j = green capital, city, factory · O q z = yellow ones
   units: 'x,y name health' with * = the special one, ! = guards its place, !! = never moves */
(function (root) {
const FL = root.FL || require('./rules.js');
const LET = { H: ['hq', 0], B: ['city', 0], F: ['factory', 0], A: ['airport', 0], W: ['harbor', 0], T: ['bunker', 0], K: ['hq', 1], R: ['city', 1], G: ['factory', 1], P: ['airport', 1], X: ['harbor', 1], U: ['bunker', 1], V: ['radar', 1], C: ['city', -1], E: ['factory', -1], Q: ['airport', -1], Y: ['harbor', -1], M: ['mine', -1], L: ['lab', -1], D: ['radar', -1], J: ['hq', 2], i: ['city', 2], j: ['factory', 2], O: ['hq', 3], q: ['city', 3], z: ['factory', 3] };
FL.MISSIONS = [
  { n: 'The first flag', d: 'Learn to move and to attack.', goal: 'Take the red city.', par: 5, lose: 0, map: `
~~..f...~~
~..ff..f.~
..........
.B--.--R..
..f...h...
~..h.....~
~~..f..~~~`, u: ['2,3 tank; 2,2 inf; 1,4 inf', '4,3 inf 5 !!; 7,3 inf 6 !!'], win: ['take R'], teach: 1,
    radio: [['start', 'rosa', 'Hi! I am Rosa. Marshal Zinc took all our flags. Let us bring them back!'], ['take', 'rosa', 'Our flag is up. What a start!']] },
  { n: 'Coins and tanks', d: 'Cities pay coins, coins buy units.', goal: 'Take the red capital and hold it for 1 round.', par: 9, lose: 2, money: [600, 200], allow: 'inf scout tank', map: `
~~....f..~~~~
~.C..ff...C.~
....-...h....
.H-F-........
....--.---K..
.f...--...R..
.C....f...f..
~...ff..C...~
~~~.....~~~~~`, u: ['2,2 inf; 2,4 inf; 1,4 inf', '9,3 inf !; 8,5 inf; 11,5 inf !!'],
    radio: [['start', 'rosa', 'Every city pays coins. Send soldiers into the free ones.'], ['r2', 'rosa', 'Tap the factory with the gold plus. A tank would be great.'], ['siege', 'rosa', 'We are in! Stay there for one round.']] },
  { n: 'Big guns', d: 'Artillery hits from far away.', goal: 'Take the red bunker.', par: 8, lose: 2, th: 'desert', money: [300, 0], allow: 'inf scout tank arty', map: `
~~..mm...mm~~
~...m.f.m...~
.B...-..mR...
..-.f--..-h..
.F---..--U-R.
..-..f..f-h..
.C..h....m...
~..f..m.mm..~
~~~...mm..~~~`, u: ['3,3 arty; 3,5 arty; 4,4 tank; 2,3 inf; 2,5 inf', '9,4 rpg !!; 8,3 inf !; 8,5 tank 8 !; 10,4 inf !'], win: ['take U'],
    radio: [['start', 'otto', 'Otto here! Artillery shoots over 2 or 3 fields, and nobody can hit back. Boom!'], ['r2', 'otto', 'Remember: artillery moves OR shoots. Never both.']] },
  { n: 'The broken bridge', d: 'Engineers build a way over the river.', goal: 'Take the red capital.', par: 11, lose: 3, money: [400, 200], allow: 'inf rpg eng scout tank arty', map: `
~~...fr..~~~~
~.B..rr..R..~
..-.f.r..-...
.F-...rf.-h..
..----r----K.
..h...r..-...
.C..f.r.f-R..
~..f..r.h...~
~~~...r..~~~~`, u: ['4,4 eng; 4,3 eng; 3,3 tank; 3,5 tank; 2,3 inf', '8,4 rpg !; 9,3 inf !; 8,6 inf !; 10,4 tank 8 !!'],
    radio: [['start', 'rosa', 'They broke the bridge! Move an engineer next to the river, then tap Bridge.'], ['bridge', 'rosa', 'That is what I call a bridge. Tanks, go!']] },
  { n: 'Into the mist', d: 'You only see what your units see.', goal: 'Find the red radar and take it.', par: 13, lose: 4, th: 'snow', fog: 1, money: [400, 0], allow: 'inf rpg scout tank arty', map: `
~~..ff....ff.~~
~.B...f.f....V~
..-ff.....ff...
.F-..f.hh...f..
..---..ff.-----
.C..-f...-.f.R.
....---.--.ff..
~.ff..-C-.....~
~..f.f....f..~~
~~~....ff..~~~~`, u: ['3,4 scout; 3,6 scout; 2,4 inf; 3,3 inf; 4,4 tank', '6,1 inf !; 7,4 rpg !; 10,2 inf !; 12,3 inf !; 11,5 tank !; 12,1 inf !!'], win: ['take V'],
    radio: [['start', 'nia', 'Nia here. They hide in the forests. Send the scout cars first, they see far.'], ['r3', 'nia', 'Next to a forest you see who is in it. Go slowly.']] },
  { n: 'Rotor day', d: 'Helicopters, and what stops them.', goal: 'Take the red airport.', par: 8, lose: 4, th: 'desert', money: [900, 300], allow: 'inf rpg eng scout tank arty flak heli', map: `
~~~....ff..~~~~
~..B-..f...-P.~
..f.-......-...
.F--A-.hh.--K..
...f.--..--f...
.C....-M-....R.
..ff..f.f..h...
~...h.....ff..~
~~.C...f...C.~~
~~~~..ff...~~~~`, u: ['3,3 flak; 5,3 heli; 3,4 inf; 4,5 inf; 5,4 tank', '10,2 heli; 10,5 heli; 11,2 inf !; 9,4 tank; 12,2 inf !'], win: ['take P'],
    radio: [['start', 'kit', 'Kit Falcon, best pilot in the world. Helicopters eat tanks. Keep your anti-air close!'], ['r3', 'kit', 'Helicopters get well on an airport. Pilots too.']] },
  { n: 'Hold the hill', d: 'They come from all sides.', goal: 'Hold your capital until round 8 is over.', par: 0, lose: 6, hold: 8, money: [700, 0], allow: 'inf rpg eng scout tank arty flak', map: `
~~.........~~
~..f...f....~
...-------...
.f.-.hh.f-...
...-hHBh-..f.
.f.-h.Fh-....
...-.hh..-...
..f-------...
~...f..f...f~
~~~.....~~~~~`, u: ['4,4 inf; 7,4 rpg; 5,3 inf; 6,6 tank; 5,5 arty', '1,2 inf; 11,3 inf'], win: ['hold 8'], waves: '2 0,4 scout; 2 12,4 inf; 3 6,9 inf; 3 5,0 inf; 4 12,5 tank; 4 0,5 inf; 5 5,0 scout; 5 11,2 inf; 5 1,7 inf; 6 12,5 tank; 6 0,4 tank; 7 6,9 inf; 7 5,0 rpg; 7 12,4 scout',
    radio: [['start', 'rosa', 'They want this hill. Hills and cities protect our units, so stay on them.'], ['r4', 'rosa', 'Trucks and tanks are coming. Buy what you need!'], ['r7', 'rosa', 'Nearly there. Hold on!']] },
  { n: 'Island hop', d: 'Soldiers and tanks go by boat.', goal: 'Take the red capital.', par: 10, lose: 5, money: [900, 300], allow: 'inf rpg eng tank arty ship sub', map: `
~~~~~~~~~~~~~~~~~
~...~~~~C.~~~...~
~.B.~~~~..~~~.R..
.F-.W~~~~~~~X-.f~
.-H.~~~f.~~~~-K.~
..f.~~~.C~~~~.R.~
~..~~~~~~~~~~f..~
~~~~~M.~~~~C.~~~~
~~~~~..~~~~..~~~~
~~~~~~~~~~~~~~~~~`, u: ['3,2 inf; 3,4 inf; 3,5 inf; 1,5 rpg; 2,3 tank; 5,3 ship', '13,5 inf !; 14,3 tank !!; 11,3 ship 6'],
    radio: [['start', 'marlow', 'Marlow Tide, at your service. Just walk into the water, your units take a boat by themselves.'], ['r2', 'marlow', 'Boats can not fight. Let the destroyer sail with them.']] },
  { n: 'Special delivery', d: 'Bring the truck through safely.', goal: 'Bring the supply truck to the white city on the right.', par: 8, lose: 3, late: 20, th: 'desert', fog: 1, money: [300, 0], allow: 'inf rpg eng scout tank arty', map: `
~~..f....ff...~~~
~B...f.h....f..~~
.---..ff.mm..f...
....--..f.m.f..C.
.F.f.---...------
.....f..---.f.-..
~.C.ff.h..ff..f..
~~...f....f..h.~~
~~~~..ff....~~~~~`, u: ['2,2 truck *; 3,2 tank; 4,3 tank; 3,3 inf; 4,4 inf; 5,3 scout', '6,2 inf !; 8,3 rpg 7 !; 9,6 inf !; 12,3 inf !; 12,5 scout !; 14,3 tank 7 !!'], win: ['reach C'], lost: 1,
    radio: [['start', 'nia', 'This truck carries parts for our labs. It has no gun. Drive in front of it and look into the forests.'], ['r3', 'nia', 'Quiet here. Too quiet.']] },
  { n: 'Cut off', d: 'An army without a way home gets weak.', goal: 'Destroy the red tank army.', par: 9, lose: 6, th: 'snow', money: [900, 200], allow: 'inf rpg eng scout tank arty flak heli', map: `
~~...ff.mm...~~
~.B...f.m..R..~
..-..h..m..-...
.F--...m..f-.R.
..-.f..m....-..
.H--.......---.
..-.f..m....-..
.A..h..m..f.-R.
~...f..mm...-.~
~~~..ff.m..~~~~`, u: ['2,4 inf; 3,3 inf; 3,6 rpg; 2,6 tank; 3,5 tank; 1,6 heli; 2,8 heli; 2,2 arty', '6,4 heavy * !; 6,5 heavy * !; 6,6 heavy * !; 5,5 heavy * !; 7,5 arty *; 8,4 flak *; 8,6 tank *; 11,2 inf !!; 13,6 inf !!; 12,4 inf !'], win: ['kill *'], trench: '6,4 6,5 6,6 5,5',
    radio: [['start', 'ada', 'Ada Volt. I did the math: these tanks are too strong from the front. But every unit needs a way home.'], ['r2', 'ada', 'Fly over the mountains and take their cities. Units marked with ! are cut off and get weaker.']] },
  { n: 'Silent deep', d: 'Submarines hunt a giant.', goal: 'Sink the red battleship.', par: 6, lose: 2, money: [900, 300], allow: 'inf ship sub', map: `
~~~~~~~~~~~~~~~~~
~..~~~~~o~~~~..~~
~W.~~~~~~~~~~.R.~
.B.~~o~~~~~o~.R.~
..~~~~~~..~~~~..~
~~~~~~~.C~~~~~~~~
~~o~~~~~~~~~o~~~~
~~~~~~~~~~~~~~~~~
~..~~~~o~~~~~~..~
~C..~~~~~~o~~.C.~
~~~~~~~~~~~~~~~~~`, u: ['4,3 sub; 4,4 sub; 4,5 sub; 3,2 ship; 1,3 inf', '13,5 battle *; 11,5 ship; 12,6 ship; 12,3 ship; 13,8 sub; 14,3 inf !!'], win: ['kill *'], soft: 1,
    radio: [['start', 'marlow', 'A battleship! Its guns reach 4 fields. But it can not see submarines, only destroyers can.'], ['r2', 'marlow', 'Hit it from two sides at once. That is worth a lot.']] },
  { n: 'Uneasy friends', d: 'Two enemies are one too many.', goal: 'Take the red capital. Green does not have to be your enemy.', par: 12, lose: 7, dip: 1, money: [700, 700, 700], gen: ['rosa', 'zinc', 'nia'], allow: 'inf rpg eng scout tank arty flak', map: `
~~~....f...~~~~~~
~..B-.......f...~
..-..ff..C...-.R.
.H--F.....h.--K..
..-..f.hh...-G...
.C..-..hMh..-..R.
...f.-..h..f.....
~.f...--.--..f..~
~~..C..-f..C...~~
~~~...iJj..~~~~~~
~~~~..i...~~~~~~~`, u: ['2,2 inf; 3,4 inf; 4,2 tank', '13,3 tank; 13,4 inf; 14,2 inf; 12,5 tank', '6,8 inf; 8,8 inf; 7,8 tank'], win: ['out 1'], friend: 1,
    radio: [['start', 'rosa', 'Nia thinks we broke a promise. Tap the hands button and offer her a truce. A present helps.'], ['truce', 'nia', 'Fine. But I do not forget.']] },
  { n: 'The titan', d: 'A walking fortress.', goal: 'Stop the Titan.', par: 10, lose: 6, th: 'moon', money: [1600, 0], tech: 'drone hover field beam walk engine', allow: 'inf rpg eng scout tank arty flak drone hover laser shield walker', map: `
~~..ff....mm.~~
~.B...f..m....~
..-.h...f...R..
.F--..f....-...
..-..m..hh.-U..
.H----.-----...
..-..f..h..-...
.B..h...f..-R..
~..f..m....f..~
~~~...mm..~~~~~`, u: ['3,4 walker; 4,3 laser; 4,6 shield; 3,6 hover; 3,3 inf; 1,6 rpg; 2,4 arty', '13,5 titan * ; 11,4 tank; 11,6 tank; 10,3 inf'], win: ['kill *'],
    radio: [['start', 'ada', 'That is the Titan. Normal shots just tickle it. Stand next to it from many sides, every friend adds 10 percent.'], ['r2', 'ada', 'The factory can build the new machines. Lasers reach 3 fields.']] },
  { n: 'The last flag', d: 'Everything you have learned.', goal: 'Take both enemy capitals.', par: 17, lose: 12, th: 'snow', fog: 1, weather: 1, tech1: 1, money: [1700, 900, 1000, 900], side: [0, 1, 0, 1], gen: ['pick', 'zinc', 'nia', 'otto'], map: `
~~~~~~~...f...~~~~~~~
~~...f..mm..-..f.C.~~
~.B.....m...-....q..~
.F--.f..C..h-..f.-zf.
.H---....--..-----O..
.-A..hh.-.ff..h..-...
.-...h..-M...L...-q..
.W---.---.f...--.-..~
~~~o~~~~-..C..=~~~~~~
~~~~~~~..--...r.X..~~
~.C.f...i-.f..r..R..~
...i-.-..f..E.=---K..
.j--J-..hh..--..-G.f.
~.f.-.i...f....RP...~
~~~...f..~~~~...f~~~~`, u: ['3,3 inf; 3,5 inf; 4,4 tank; 2,2 scout', '17,11 inf; 16,12 inf; 17,10 tank; 15,11 scout', '4,11 inf; 3,13 inf; 5,12 tank', '16,3 inf; 16,5 inf; 15,4 tank'],
    radio: [['start', 'rosa', 'This is it. Green fights with us. Red and Yellow stand together.'], ['r3', 'nia', 'We come from the south. Meet you in the middle.'], ['r5', 'zinc', 'You... came... far. This... ends... here.']] }
];
/* turn a mission into a map and a game. hard = 1 easy, 2 normal, 3 hard */
FL.mission = (k, hard = 1, gen = 'rosa') => {
  const m = FL.MISSIONS[k], rows = m.map.trim().split('\n'), w = Math.max(...rows.map(r => r.length)), h = rows.length, b = [], u = [], find = c => { const L = []; rows.forEach((r, y) => [...r].forEach((q, x) => { if (q === c) L.push(y * w + x); })); return L; };
  const t = rows.map((r, y) => [...r.padEnd(w, '~')].map((c, x) => { if (LET[c]) { b.push([y * w + x, LET[c][0], LET[c][1]]); return '.'; } return c; }).join('')).join('');
  const put = (txt, team, add) => txt.split(';').forEach(q => { const p = q.trim().split(' '), wave = add ? +p.shift() : 0, [x, y] = p[0].split(',').map(Number), hp = p.slice(2).find(a => a > 0), e = [y * w + x, p[1], team, hp ? +hp : 0, 0, p.includes('*') ? 'star' : '', p.includes('!!') ? 2 : p.includes('!') ? 1 : 0]; if (add) add.push([wave, ...e]); else u.push(e); });
  m.u.forEach((q, i) => put(q, i)); const waves = []; if (m.waves) put(m.waves, 1, waves);
  const teams = m.u.map((_, i) => { const g = (m.gen || [])[i]; return { ai: i ? hard : 0, side: m.side ? m.side[i] : i, gen: g === 'pick' ? gen : g === 'zinc' ? '' : g || '', face: g === 'zinc' || (i === 1 && !g) ? 'zinc' : '', money: Math.round((m.money || [0, 0])[i] * (i === 0 ? [0, 1.4, 1, 1][hard] : [0, .5, 1, 1.15][hard]) / 50) * 50 }; });
  const goals = { win: (m.win || []).map(q => { const [k, v] = q.split(' '); return k === 'hold' ? { k, n: +v } : k === 'kill' ? { k, tag: 'star' } : k === 'out' ? { k, team: +v } : { k, at: find(v), tag: 'star' }; }), lose: [] }; if (m.lost) goals.lose.push({ k: 'lost', tag: 'star' }); if (m.late) goals.lose.push({ k: 'late', n: m.late });
  const s = FL.start({ w, h, t, b, u, th: m.th, name: m.n }, { teams, fog: m.fog, weather: m.weather, seed: 7 + k, goals, waves, opt: { tech: m.tech1 || 0, dip: m.dip || 0, dom: 0, quit: 0, cap: 22, allow: m.allow ? m.allow.split(' ') : null } }); if (m.trench) for (const q of m.trench.split(' ')) { const [x, y] = q.split(',').map(Number); s.f[y * w + x] = 1; } if (hard < 2 && m.soft) for (const u of s.units) if (u.tag && u.team) u.hp = 7; if (m.tech) m.tech.split(' ').forEach(q => { s.teams[0].tech[q] = 1; }); return s;
};
if (typeof module !== 'undefined') module.exports = FL;
})(typeof self !== 'undefined' ? self : globalThis);
