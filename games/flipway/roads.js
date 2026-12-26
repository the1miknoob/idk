'use strict';
/* Flipway, the roads: pieces, levels, the endless road and the missions. All text you can edit. */
(() => {
const FW = globalThis.FW, { N, C, lane, clamp } = FW;
/* ✏️ EDIT: the pieces. One line: name, how hard (1 to 9), how the road is rolled up (0 flat, 0.5 half pipe, 1 tunnel, -1 pole you run around on the outside), then its rows from near to far.
   In a row every letter is one lane:  . floor   _ hole   # high block   = low block (jump)   * gem   ' gem up in the air   , gem over a hole   > speed pad   ^ launch pad   o flip pad
   s block that slides   r spinning arm   p piston that is up when you come   q piston that is down   x floor that drops away   + floor that comes late   ~ bar over your head   S shield
   Short ways: 1 3 5 7 = plain road this wide, 0 = nothing at all, T = full ring, 7x3 = three times. After a colon comes the road above your head. */
const TEXT = `
line 1 0 | 7 ...*... ...*... ...*... 7x2
sway 1 0 | ...*... ..*.... .*..... .*..... ..*.... ...*... ....*.. .....*. .....*. ....*..
post 1 0 | 7 ...#... 7 .....*. .....*. 7
side 1 0 | 7 ###.... ###..*. ###..*. 7x2
gate 1 0 | 7 ##...## ##.*.## 7x3
zig 2 0 | 7 ####... ####.*. 7x3 ...#### .*.#### 7x2
pins 2 0 | .#...#. 7 ...#*.. 7 .#...#. 7
doors 3 0 | 7 ##..### ##.*### 7x3 ###..## ###*.## 7x2
slalom 3 0 | #...... ##..... ###..*. 7x2 ......# .....## .*..### 7
funnel 2 0 | #.....# ##...## ##.*.## ##.*.## #.....# 7
gate2 4 0 | 7 ###.### 7 ...*... 7 ###.### 7x2
maze 5 0 | 7 ###.### 7x3 #.###.# .*..... 7x2 ###.### 7x2
comb 5 0 | 7 #.#.#.# 7x3 .#.#.#. 7x2 ...*... #.#.#.# 7x2
worm 6 0 | 7x2 ..##### ..##### #..#### ##..### ###..## ####*.# #####.. #####.. 7
wall3 6 0 | 7 ####.## 7x3 ##.#### 7x3 ####.## 7 ...*...
gap1 1 0 | 7x2 0 ...*... 7x4
gap2 2 0 | 7x2 0 __,____ 7x4
gaps 3 0 | 7x2 0x2 7x4 0x2 7x3
hopgem 1 0 | 7 ...'... 7x2 7 ...'... 7x3
hurdle 2 0 | 7x2 ======= 7x4
hurdles 3 0 | 7 ======= 7x4 ======= 7x4 ======= 7x3
lowzig 3 0 | 7 ====#.. ..*.... 7x3 ..#==== 7x2 ....*.. 7
mix 5 0 | 7 ###=### 7x4 =##=##= 7x3
duck 4 0 | 7x2 ======= 7x4 ~~~~~~~ ...*... 7x3
narrow 1 0 | 5 3 .*. .*. 3 5
beam 3 0 | 5 3 1x2 * 1x2 3 5
beamgap 4 0 | 5 3x2 0 _,_ 3x2 5
bridge 3 0 | 7 ....___ ...____ .*.____ ...____ ....___ 7
isles 3 0 | 7 ....___ .*..___ ....___ ___.... ___..*. ___.... 7
isles2 5 0 | 7 ...____ ...____ .*.____ ____... ____.*. ____... 7x2
stones 5 0 | 7x2 0 5 0 5 0 7x3
holes 4 0 | 7 ..___.. ..___.* 7x2 ___.___ ___*___ 7x2
tube 1 1 | helix
bottom 2 1 | bottom
ringdoor 3 1 | ringdoor
split 3 1 | split
missing 3 1 | missing
tubegap 3 1 | Tx2 0x2 Tx5
stripes 4 1 | stripes
spiral 5 1 | spiral
ringzig 5 1 | ringzig
fan 4 1 | fan
fan2 6 1 | fan2
ringlow 4 1 | ringlow
half 2 .5 | half
half2 4 .5 | half2
slide1 2 0 | 7x2 ...s... 7 ..*.... 7
slide2 4 0 | 7 .ss..#. 7 ...*... 7 .#..ss. 7
slide3 5 0 | 7 s..s..s 7x2 .s.s.s. ...*... 7x2
press 6 0 | 7 ##s.s## 7x3 #s.s### ..*.... 7
pist1 3 0 | 7 ppppqqq .....*. 7x2 qqqpppp .*..... 7
pist2 4 0 | 7 ppqqppp 7x3 pppqqpp 7x3 pqqpppp 7
pist3 6 0 | 7 ppqpppp 7x3 ppppqpp 7x3 pqppppp .*..... 7
crumb 3 0 | 7x2 ...xxxx ..*xxxx 7x3 xxxx... xxxx*.. 7x2
late 2 0 | 7x2 +++++++ +++*+++ +++++++ 7x2
latepath 4 0 | 7 _+++___ _+++___ +++____ +*+____ _+++___ __+++__ ___+++_ 7
flip1 2 0 | 7x2 ooooooo 7 0:7 0:7 0:...*... 0:...*... 0:7 0:ooooooo 0:ooooooo 7x4
flipwall 4 0 | 7x2 ooooooo 7 0:7 0:###.... 0:###..*. 0:7 0:7 0:...#### 0:.*.#### 0:7 0:ooooooo 0:ooooooo 7x4
fliplane 3 0 | 7x2 .ooooo. 7:7 7:7 #######:7 #######:...*... #######:7 7:7 7:ooooooo 7:ooooooo 7x3
flipgap 5 0 | 7x2 ooooooo 7 0:7 0:7 0:7 0 0:___,___ 0:7 0:7 0:ooooooo 0:ooooooo 7x4
fliphop 5 0 | 7 ooooooo 7 0:7 0:...*... 0:ooooooo 0:ooooooo 7x2 ooooooo 7 0:7 0:...*... 0:ooooooo 0:ooooooo 7x3
updown 6 0 | 7 ooooooo 7 0:7 0:=======  0:7 0:7 0:7 0:##...## 0:ooooooo 0:ooooooo 7x2 ##...## 7
boost1 1 0 | 7 ..>>>.. ...*... ...*... 7x3
boostgap 3 0 | 7 >>>>>>> 7x2 0 __,____ 0 7x4
boosthurdle 4 0 | >>>>>>> 7x2 ======= 7x5 ======= 7x4
boostzig 5 0 | >>>>>>> 7 ####... ####.*. 7x3 ...#### ...#### 7x2
launch1 2 0 | 7 ^^^^^^^ 0 ___,___ ___,___ 0 7x5
launch2 4 0 | 7 ^^^^^^^ 0 ___,___ ___,___ 0 7 ^^^^^^^ 0 ___,___ ___,___ 0 7x4
tramp 5 0 | 7 ^^^^^^^ 0 ____,__ ____,__ 0 __..... __^^^^^ 0 __,____ __,____ 0 .....__ 7x3
pole 1 -1 | poleline
polezig 3 -1 | polezig
polegap 3 -1 | Tx2 0x2 Tx5
polering 3 -1 | polering
polespiral 5 -1 | polespiral
polefan 5 -1 | polefan
polemix 6 -1 | polemix
shield 1 0 | 7 ...S... 7x3`;
// The round pieces are made by small formulas: i is the row, j the lane around (-7 to 8, 0 is the bottom)
const ring = (rows, f) => Array.from({ length: rows }, (_, i) => Array.from({ length: N }, (_, k) => f(i, k - 7)).join('')), dist = (a, b) => Math.abs(((a - b + 24) % 16 + 16) % 16 - 8), W = t => Math.round(t);
const ROUND = {
  helix: () => ring(10, (i, j) => i > 0 && i < 9 && j === i - 1 ? '*' : '.'),
  bottom: () => ring(10, (i, j) => i > 2 && i < 6 && dist(j, 0) < 4 ? '#' : i > 2 && i < 6 && j === 5 ? '*' : '.'),
  ringdoor: () => ring(12, (i, j) => (i === 3 || i === 4) && dist(j, 3) > 2 || (i === 9 || i === 10) && dist(j, -2) > 2 ? '#' : i === 4 && j === 3 || i === 10 && j === -2 ? '*' : '.'),
  split: () => ring(10, (i, j) => i > 2 && i < 7 && (dist(j, 0) < 2 || dist(j, 8) < 2) ? '#' : i > 3 && i < 6 && j === 4 ? '*' : '.'),
  missing: () => ring(11, (i, j) => i > 2 && i < 8 && dist(j, 0) < 4 ? '_' : i > 3 && i < 7 && j === -5 ? '*' : '.'),
  stripes: () => ring(14, (i, j) => i > 1 && i < 12 && ((j + 16) & 3) === 2 ? '_' : i === 5 && dist(j, 0) < 2 || i === 9 && dist(j, 4) < 2 ? '#' : i === 8 && j === 0 ? '*' : '.'),
  spiral: () => ring(18, (i, j) => i < 2 || i > 15 || dist(j, W((i - 2) * 0.62)) < 3 ? (i > 3 && i < 15 && i % 3 === 0 && j === W((i - 2) * 0.62) ? '*' : '.') : '_'),
  ringzig: () => ring(16, (i, j) => i % 5 === 3 && dist(j, (i - 3) * 0.8) > 2 ? '#' : i % 5 === 3 && j === (i - 3) * 0.8 ? '*' : '.'),
  fan: () => ring(12, (i, j) => (i === 3 || i === 8) && ((j + (i > 5 ? 20 : 16)) & 7) < 2 ? 'r' : i === 6 && j === 3 ? '*' : '.'),
  fan2: () => ring(14, (i, j) => (i === 2 || i === 6 || i === 10) && ((j + 16 + (i >> 1)) & 3) < 2 ? 'r' : i === 8 && j === 0 ? '*' : '.'),
  ringlow: () => ring(12, (i, j) => i === 3 ? '=' : i === 8 ? (dist(j, 0) < 4 ? '#' : '=') : i === 6 && j === 0 ? '*' : '.'),
  half: () => Array.from({ length: 8 }, (_, i) => i > 1 && i < 6 ? '...#####.*.' : '...........'),
  half2: () => Array.from({ length: 12 }, (_, i) => i > 1 && i < 4 ? '....#######' : i > 7 && i < 10 ? '#######.*..' : '...........'),
  poleline: () => ring(9, (i, j) => i > 0 && i < 8 && j === W(i * 0.7) - 2 ? '*' : '.'),
  polezig: () => ring(14, (i, j) => i === 3 && dist(j, 1) < 3 || i === 7 && dist(j, -3) < 3 || i === 11 && dist(j, 1) < 3 ? '#' : i === 9 && j === 0 ? '*' : '.'),
  polering: () => ring(12, (i, j) => i === 3 || i === 8 ? '=' : i === 6 && j === 0 ? '*' : '.'),
  polespiral: () => ring(18, (i, j) => i < 2 || i > 15 || dist(j, W((i - 2) * 0.5)) < 3 ? (i > 3 && i < 15 && i % 3 === 0 && j === W((i - 2) * 0.5) ? '*' : '.') : '_'),
  polefan: () => ring(13, (i, j) => (i === 3 || i === 7 || i === 11) && ((j + 16 + i) & 3) < 2 ? 'r' : i === 9 && j === 0 ? '*' : '.'),
  polemix: () => ring(16, (i, j) => i === 3 && dist(j, 0) < 3 ? '#' : i === 7 ? '=' : i > 10 && i < 13 ? (dist(j, 0) < 2 ? '_' : j === 3 ? '*' : '.') : '.'),
};
const CH = { '.': 1, _: 0, '#': 2, '=': 3, '|': 4, '^': 5, '>': 6, o: 7, s: 8, r: 9, p: 10, q: 11, x: 12, '+': 13, '~': 14, '*': [1, 1], "'": [1, 2], ',': [0, 2], S: [1, 3] };
const PLAIN = n => '.'.repeat(n), P = FW.pieces = {};
for (const line of TEXT.trim().split('\n')) { const [head, body] = line.split('|'), [name, d, bend] = head.trim().split(' '), rows = [];
  for (const t of body.trim().split(/\s+/)) { if (ROUND[t]) { rows.push(...ROUND[t]()); continue; } const m = t.match(/^([\dT*])x(\d+)$/); for (let i = 0; i < (m ? +m[2] : 1); i++) rows.push(m ? m[1] : t); }
  P[name] = { name, d: +d, bend: +bend, rows }; }
const wide = t => t === 'T' ? PLAIN(N) : t === '0' ? '' : /^\d$/.test(t) ? PLAIN(+t) : t, flipT = t => t.length === N ? [...t.slice(0, 15)].reverse().join('') + t[15] : [...t].reverse().join('');
function paint(t, turn = 0, mirror = false) { // one row of text becomes lanes
  t = wide(t); if (mirror) t = flipT(t); const c = new Uint8Array(N), g = new Uint8Array(N), o = (t.length - 1) >> 1; let any = false;
  for (let i = 0; i < t.length; i++) { const v = CH[t[i]] ?? 1, k = lane(i - o + turn); if (typeof v === 'number') c[k] = v; else { c[k] = v[0]; g[k] = v[1]; any = true; } }
  return [c, any ? g : null]; }

const mix = s => { let a = s >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const LANES = { 0: 7, 0.5: 11, 1: 16, '-1': 16 };
class Road {
  constructor(seed, o = {}) { this.seed = seed >>> 0; this.rnd = mix(this.seed); this.rows = []; this.bend = 0; this.finish = 0; this.gems = 0; this.wild = o.wild ?? 1; this.rails = !!o.rails; this.w = o.w || 0; this.names = []; this.speed = o.speed || (() => [0.2, 18]); this.more = o.more || null; const r = this.rnd; this.f = [r() * 6, r() * 6, r() * 6, r() * 6]; }
  row(t, bend, turn, mirror) {
    const [a, b] = String(t).split(':'), [c, g] = paint(a, turn, mirror), R = { c, g, rc: null, rg: null, bend, w: this.w, flag: 0, arch: 0 }, i = this.rows.length, [beat, v] = this.speed(i);
    if (b != null) [R.rc, R.rg] = paint(b, turn, mirror);
    if (this.rails && bend === 0) for (const s of [-4, 4]) if (c[lane(s - Math.sign(s))]) c[lane(s)] = C.rail;
    for (const x of [R.g, R.rg]) if (x) for (const v of x) if (v === 1 || v === 2) this.gems++;
    const e = clamp(i / 24, 0, 1), k = this.wild * e, f = this.f; // the road winds gently: how far it points sideways and up or down
    R.beat = beat; R.len = beat * v; R.yaw = k * (0.42 * Math.sin(i * 0.043 + f[0]) + 0.24 * Math.sin(i * 0.019 + f[1])); R.pitch = -0.05 * e + k * (0.13 * Math.sin(i * 0.061 + f[2]) + 0.06 * Math.sin(i * 0.027 + f[3]));
    this.rows.push(R); return R; }
  to(bend) { // roll the road up or open it again, slowly enough to get back to the middle
    const from = this.bend; if (from === bend) return; if (from * bend < 0 || Math.abs(from) === 1 && Math.abs(bend) === 0.5) { this.to(0); return this.to(bend); }
    const up = Math.abs(bend) > Math.abs(from), seq = Math.abs(from - bend) > 0.6 ? up ? [7, 9, 11, 13, 15, 16] : [16, 16, 15, 13, 13, 11, 11, 9, 9, 7] : up ? [7, 9, 11] : [11, 9, 9, 7], n = seq.length;
    seq.forEach((w, i) => { const u = clamp((i + (up ? 1 : -1)) / (n - 1), 0, 1), s = u * u * (3 - 2 * u); this.row(w === 16 ? 'T' : PLAIN(w), w === 16 && !up ? from : from + (bend - from) * s, 0); }); this.bend = bend; if (!up && !bend) this.rest(this.rows[this.rows.length - 1].beat < 0.185 ? 3 : 2); }
  rest(n = 2) { for (let i = 0; i < n; i++) this.row(PLAIN(LANES[this.bend]), this.bend, 0); }
  piece(t) { // "zig" as it is, "zig!" mirrored, "fan+4" turned around the tunnel
    const m = t.match(/^(\w+?)(!?)(?:\+(\d+))?$/), p = P[m && m[1]]; if (!p) throw Error('no piece called ' + t);
    this.to(p.bend); this.names.push([this.rows.length, t]); for (const r of p.rows) this.row(r, p.bend, +(m[3] || 0), !!m[2]); this.rest(p.bend && Math.abs(p.bend) === 1 ? 1 : this.rows[this.rows.length - 1].beat < 0.16 ? 4 : this.rows[this.rows.length - 1].beat < 0.185 ? 3 : 2); }
  end() { this.to(0); this.rest(2); this.finish = this.rows.length; this.rows[this.finish - 1].arch = 2; this.rest(60); return this; }
  need(n) { while (this.rows.length < n) { if (this.more) this.more(this); else this.rest(8); } }
}

/* ✏️ EDIT: the 8 worlds and their 48 levels: name | pieces. The road gets a flag halfway by itself from level 5 on. */
const WORLDS = [['Morning Mile', 'Steer left and right'], ['Blue Bay', 'Jump over it'], ['Roll-Up', 'Run up the walls'], ['Night Works', 'Watch what moves'], ['Upside Down', 'Flip to the ceiling'], ['Fast Lane', 'Speed and big jumps'], ['High Poles', 'Run around the outside'], ['Storm Road', 'Everything at once']];
const LEVELS = `
First steps | line post line side line gate line
Left, right | line side post sway side! gate line
Swing | sway zig line zig! post funnel sway
No more rails | line side gate zig pins sway zig!
Little doors | gate zig doors line pins doors! funnel sway
Morning mix | zig doors pins slalom gate2 slalom! funnel sway doors!
First hop | line gap1 hopgem gap1 line gap2 hopgem gap1
Stepping out | gap2 side hopgem gap2 zig narrow gap2 hopgem gap2
Hurdles | hurdle line hurdle lowzig hurdles post hurdle hopgem hurdles
Thin planks | narrow gap2 bridge line beam bridge! narrow hurdles beam
Islands | isles gap2 bridge isles! hurdles beamgap isles gaps hopgem
Bay run | gaps beam lowzig hurdles isles! stones doors beamgap isles2 gaps
It rolls! | line tube bottom tube! line half tube bottom+3
Up the wall | half tube bottom half! ringdoor tube! bottom+13 split
Round trip | tube ringdoor split missing tubegap ringdoor! missing+4 tube!
Missing floor | missing tubegap missing+8 gaps bottom tubegap split+4 stripes half2
Corkscrew | tube spiral split+4 ringlow spiral! half2 stripes+2 tubegap
Big pipe | ringzig tubegap stripes ringlow half2 fan ringzig! spiral missing+5
Watch it move | slide1 line slide1! gate slide2 line slide1 slide2! hopgem
Pistons | pist1 line pist1! slide1 pist2 hurdle pist1
Shaky ground | crumb gap2 late crumb! slide2 late latepath crumb
Propeller | tube fan bottom fan! split ringlow fan+3 fan2 half2
Trust the road | late latepath slide3 crumb latepath! pist2 late isles latepath
Night shift | press pist2 slide3 fan2 crumb! latepath pist3 press! gaps slide3!
Flip! | line flip1 line flip1 hopgem gap2 flip1
Ceiling run | flip1 zig flipwall gap2 flipwall! flip1 doors
Pick a side | fliplane slide1 fliplane! flipwall hurdle fliplane pist1 flip1
Upside gaps | flipgap hurdles flipwall beam flipgap! fliplane! stones flip1
Flip flop | fliphop doors flipgap pist2 fliphop slide2 flipwall! fliphop
Which way is up? | updown fliphop tube fan flipgap crumb updown! ringzig fliphop flipwall
Full speed | boost1 line boostgap boost1 zig boostgap boost1 boosthurdle
Big jumps | launch1 side launch1 boostgap launch2 line launch1 gaps
Trampolines | launch2 zig tramp gap2 launch1 tramp! boosthurdle launch2
Rush hour | boostzig boosthurdle maze boostgap worm boostzig! wall3 boostgap
Air time | launch2 flip1 tramp boostgap isles2 launch1 fliphop tramp!
Red line | boostzig tramp worm! boosthurdle comb launch2 slide3 boostgap wall3 tramp!
On the pole | line pole polezig pole! polegap line polering pole
All around it | polezig polering pole polezig! polegap duck polespiral
Twisted pole | polespiral polegap polefan! pist2 polespiral! polering polezig
Pole and pipe | polemix tube fan2 polegap ringzig polefan flip1 polespiral
Wobbly tower | polefan crumb polemix latepath! polespiral stones polefan+2 polezig!
Top of the world | polemix! fan2 polefan updown polespiral! wall3 polemix tramp polering
Dark clouds | duck slide3 ringzig fliphop boostzig polemix pist3 isles2
Heavy rain | press fan2 tramp comb flipgap polefan worm crumb! gaps
Thunder | maze pist3 spiral fliphop boosthurdle duck polemix! press! stones
Eye of the storm | mix updown stripes+2 wall3 tramp! fan2! polespiral pist3! flipgap!
Last mile | comb worm! boostzig ringzig! fliphop duck polefan mix pist3 isles2 launch2
Home run | press wall3 fan2 updown tramp polemix worm comb! ringzig fliphop boostzig pist3 stones launch2 sway`.trim().split('\n').map((l, i) => { const [name, p] = l.split('|'); return { name: name.trim(), pieces: p.trim().split(/\s+/), w: i / 6 | 0, i }; });
// ✏️ EDIT: how fast the levels are: seconds per row (smaller is faster) and blocks per second
const levelBeat = i => 0.25 - 0.088 * Math.pow(i / 47, 0.8), levelSpeed = i => 12 + 13 * Math.pow(i / 47, 0.85);
const shieldsOf = i => i < 1 ? 5 : i < 2 ? 4 : i < 12 ? 3 : i < 30 ? 2 : 1;
function levelRoad(i, slow = 1) { const L = LEVELS[i], beat = levelBeat(i) / slow, v = levelSpeed(i) * slow, T = new Road(hash('level' + i), { w: L.w, rails: i < 3, wild: 0.35 + 0.65 * Math.min(1, i / 14), speed: () => [beat, v] });
  T.level = i; T.rest(i < 3 ? 11 : 9); const mid = Math.ceil(L.pieces.length / 2); L.pieces.forEach((p, k) => { if (k === mid && i > 3) { T.to(0); T.rest(1); T.row('7', 0, 0).flag = 1; T.rest(2); } T.piece(p); }); return T.end(); }

// The endless road: parts of about 8 pieces, each in its own world, harder and faster every time. It never ends and is the same for the same seed.
const HOME = [['line', 'sway', 'post', 'side', 'gate', 'zig', 'pins', 'doors', 'slalom', 'funnel', 'gate2', 'maze', 'comb', 'worm', 'wall3'], ['gap1', 'gap2', 'gaps', 'hopgem', 'hurdle', 'hurdles', 'lowzig', 'mix', 'narrow', 'beam', 'beamgap', 'bridge', 'isles', 'isles2', 'stones', 'holes', 'duck'],
  ['tube', 'bottom', 'ringdoor', 'split', 'missing', 'tubegap', 'stripes', 'spiral', 'ringzig', 'fan', 'fan2', 'ringlow', 'half', 'half2'], ['slide1', 'slide2', 'slide3', 'press', 'pist1', 'pist2', 'pist3', 'crumb', 'late', 'latepath'], ['flip1', 'flipwall', 'fliplane', 'flipgap', 'fliphop', 'updown'], ['boost1', 'boostgap', 'boosthurdle', 'boostzig', 'launch1', 'launch2', 'tramp'], ['pole', 'polezig', 'polegap', 'polering', 'polespiral', 'polefan', 'polemix']];
const ALL = HOME.flat();
function endless(seed) {
  const order = [0, 1, 2, 5, 3, 4, 6, 7]; let part = -1, left = 0, last = '', round = 0;
  const T = new Road(seed, { wild: 1, speed: i => { const u = 1 - Math.exp(-i / 900); return [0.235 - 0.09 * u, 13 + 15 * u]; }, more(T) {
    const rnd = T.rnd, i = T.rows.length;
    if (left-- <= 0) { part++; left = 6 + (rnd() * 3 | 0); round = part / 8 | 0; T.to(0); T.w = order[part % 8]; T.rest(3); if (part) T.rows[T.rows.length - 2].arch = 1; if (part && part % 2 === 0) T.piece('shield'); }
    const hard = clamp(1.4 + i / 210, 1, 6.5), home = T.w === 7 ? ALL : rnd() < 0.72 ? HOME[T.w] : ALL; let best = 'line', score = -9;
    for (let k = 0; k < 7; k++) { const n = home[rnd() * home.length | 0], p = P[n], s = -Math.abs(p.d - hard) - (p.d > hard + 0.8 ? 6 : 0) - (n === last ? 5 : 0) - (p.bend !== T.bend && Math.abs(p.bend) === 1 && T.w !== 2 && T.w !== 6 ? 0.8 : 0) + rnd() * 1.6; if (s > score) { score = s; best = n; } }
    last = best; T.piece(best + (rnd() < 0.5 ? '!' : '') + (Math.abs(P[best].bend) === 1 ? '+' + (rnd() * 5 | 0) * (P[best].bend > 0 ? 1 : 0) : '')); } });
  T.endless = true; T.rest(10); T.need(60); return T; }
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
// A road with an end for two players: how hard goes from 1 to 6
function duel(seed, hard = 2) { const T = new Road(seed, { w: seed % 8, speed: () => [0.245 - hard * 0.013, 12.5 + hard * 1.9] }), r = T.rnd; T.rest(10); let last = ''; for (let i = 0; i < 14; i++) { let n; do n = ALL[r() * ALL.length | 0]; while (n === last || P[n].d > hard + 0.5 || P[n].d < hard - 2.5); last = n; T.piece(n + (r() < 0.5 ? '!' : '')); } T.duel = true; return T.end(); }

/* ✏️ EDIT: missions. text, what counts, how many, 1 = in one single run (0 = all runs together), gems you get */
const MISSIONS = [['Collect 15 gems', 'gems', 15, 0, 15], ['Finish level 2', 'level', 2, 2, 15], ['Jump 10 times', 'jumps', 10, 0, 15], ['Get 300 m far on the endless road', 'm', 300, 1, 20], ['Finish 3 levels', 'wins', 3, 0, 20], ['Pass 5 blocks very closely', 'closes', 5, 0, 20], ['Collect 12 gems in one run', 'gems', 12, 1, 20], ['Win a level without a hit', 'clean', 1, 0, 25], ['Ride 5 speed pads', 'boosts', 5, 0, 20], ['Run 60 rows inside tunnels', 'ring', 60, 0, 25], ['Get 600 m far on the endless road', 'm', 600, 1, 30], ['Play the road of the day', 'days', 1, 0, 25], ['Jump 15 times in one run', 'jumps', 15, 1, 25], ['Finish level 12', 'level', 12, 2, 40], ['Pass 4 blocks very closely in one run', 'closes', 4, 1, 30], ['Use 6 launch pads', 'launches', 6, 0, 25], ['Collect 30 gems in one run', 'gems', 30, 1, 35], ['Flip 10 times', 'flips', 10, 0, 30], ['Win 5 levels without a hit', 'clean', 5, 0, 40], ['Make your own road and finish it', 'built', 1, 0, 40], ['Get 1,000 m far on the endless road', 'm', 1000, 1, 45], ['Run 60 rows on the ceiling', 'roof', 60, 0, 35], ['Finish level 24', 'level', 24, 2, 60], ['Collect 250 gems', 'gems', 250, 0, 50], ['Finish a race with two players', 'duels', 1, 0, 25], ['Get 1,500 m far on the endless road', 'm', 1500, 1, 60], ['Pass 60 blocks very closely', 'closes', 60, 0, 50], ['Flip 8 times in one run', 'flips', 8, 1, 50], ['Finish level 36', 'level', 36, 2, 80], ['Win 15 levels without a hit', 'clean', 15, 0, 80], ['Get 2,500 m far on the endless road', 'm', 2500, 1, 100], ['Collect 1,000 gems', 'gems', 1000, 0, 100], ['Finish level 48', 'level', 48, 2, 150]];
// Metres you have come: the real length of the road behind you
const rowAt = (T, m) => { let s = 0, r = 0; T.need(2); const o = T.rows[0].len * FW.P0; while (s - o < m) { T.need(r + 2); s += T.rows[r++].len; } return r; };
const metres = (T, q) => { if (!T.sum) T.sum = [0]; const r = Math.min(Math.floor(q.p), T.rows.length - 1); while (T.sum.length <= r) T.sum.push(T.sum[T.sum.length - 1] + T.rows[T.sum.length - 1].len); return Math.max(0, Math.round(T.sum[r] + (q.p % 1) * T.rows[r].len - T.rows[0].len * FW.P0)); };
const DEMO = { seed: 8, run: 'AgEPgEPgEOgEPgEOgEPgEPgEPgEOiEPmEOnEPnEOnEQnEOnEPnEOnEPnEOnEPnEPnEPnEPnEOkEPgEOfEPfEPfEPfEOeEPbEPZEOXEPXEOZEQbEPfEOgEPkEOmEPoEPoEPmEPjEPhEOfEPfEPfEOfEQfEOfEPfEPfEOfEPfEPfEPfEPfEPfEOfEPfEPfEPjEPlEPoEPoEOoEPkEPiEPfEPdEPbEPXEPXEOYEPbEPdEPgEPgEPgEPgEPgEOgEQgEPgEPgEOiEPmEPnEPnEQnEOnEPnEPnEPnEPnEPnEPkJPjLPfLPbKPXGPVEPYEPYEPaEPcEPfEPfEPfEPfEPfEPfEPfEPfEPfEPfEPfEQfEPfEPfEPfEOfEPfEPfEQfEPfEPfEPfEPfEPfEPfEQfEPfEPfEPfEPfEPfEPfEQfEPfEPfEPfEPfIPfLPfLQfKPfGPfEPfGPfKPfLPfLQfIPfEPfEPfEPfEPfEPfEQfEQfEPfGPfKPfLPfLPfIQfEPfEPfEPfEQfEPfEPfEQfGPfJPfLPfLPfJQfEPfEQfJPfLPfLPfKQfGPfEPfEQfEPfEPfEQfEPfEPfEPfJQfLQfLPfJPfFPfEQfEPfEQfEPfEPfEQfEPfIPfLQfLQfJPfGPfEQfHPfLPfLPfKRfHPfEPfEQbEPXEPTEQSHQSKPSLPSKQSHPSEPPEQPEQPEPPEQPEPPEPPEQPEPPERPEPPEPPEQPEPPEPPEQPEQPEQPEPPEPSIQWLPaLQdKQhGQjEPjEPjHQjKPjLQjLQjHQjEPjEQjEPjEPjEQjEQjEQjFPjJQjLPjLQjJPjERjEPjEQjHPjKQjLPjKQjHQjEQjEQjEPjIQjLPjLQjKQjFQjEPjEQjEQjEPjEQjEQjEQjEPjEQjEQjEPjEQjEQjEQjEQjEPjEQjEQjEPjERjEPjEQjEQjEPjEQjEQjEQjEQjEQjEPjEQjEQjIPjLRjLQjJPjFQjEQjEQhEPgERgEQgEPgEQgEQgEQgEPgERgEQgEQgEPgEQgEQgEQgEQgEQgEQgEQgEQgEPgEQgERgEQgEQgEPgEQgEQgEQgERgEPgEQgEQgEQgEQgEQfEQaEQWEQSEQSIQSLQSLQSKRSFPQEQQEQQEQQEQQEQQERQEQQEQQEQQEPQEQQEQQERQEQQEQQEQQEQQEQRFQVJRZLQdLQhIQkEQkEQkEQkERi5Qg1QftQdkQgkQgkQgkRgkQgkQgkQfaQdXQbRQZHRZEQZEQZEQZEQZEQZEQZERZEQYEQUEQPERLEQLEQLERLEQLEQLEQLEQLEQLEQLERLERLEQLEQLEQLEQLEQLERLERLEQLEQLEQLEQLEQIJSDLQALQ8JQ4EQ4ER4EQ1ERwEQsEQsERsEQsEQsEQsERsERsEQsEQsEQoERjEQfERbEQYERYEQYEQYEQYERYEQYERYEQYERYEQYEQYERYEQYERYERYEQYEQYERYEQYEQYESYEQYEQZEReEQfEQfERfERfEQfERfEQfERfIQfNQfQSfSQfSQfRRfOQfLRfFQfERfERfEQfERdEQbERbEQbESbEQbEVbEXbEWbJWbL' }; // the robot's run behind the menu (made by a script; make a new one when you change pieces)
Object.assign(FW, { DEMO, Road, WORLDS, LEVELS, MISSIONS, levelRoad, levelBeat, levelSpeed, shieldsOf, endless, duel, hash, mix, today, metres, rowAt, HOME });
if (typeof module !== 'undefined') module.exports = FW;
})();
