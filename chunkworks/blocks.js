'use strict';
/* Chunkworks, part 1: every block there is. First the materials (what a block is made of), then the shapes (what form it has), then the pictures painted on them.
   One cell of a world is one number: material + 256 * shape, and 0 is air. Saved builds and links use these numbers, so never change an old one, only add new ones. */
{
const Y = globalThis.Y = globalThis.Y || {};
const MAT = Y.MAT = [], K = Y.K = {};   // the materials by number, and their numbers by short name (K.red, K.grass …)
Y.PLATE = 250; Y.MINE = 200; Y.MINES = 32;   // the board you build on · where your own colors start · how many of them fit
Y.GROUPS = [['color', 'Colors'], ['nature', 'Nature'], ['build', 'Building'], ['tech', 'Metal and tech'], ['glass', 'See-through'], ['light', 'Lights']];

/* number, short name, name, group, picture (one, or [top, sides, bottom]), extras:
   color = tint · a = see-through · gl = shine 0…1 · me = metal · e = glows · nw = glows at night · li = light it gives [red, green, blue] 0…15 · dim = takes some light away
   liq = liquid · ax = has a direction (like a tree trunk) · v = every block a tiny bit different · snd = its sound */
const add = (id, key, name, group, tex, x) => { MAT[id] = Object.assign({ id, key, name, group, tex: Array.isArray(tex) ? tex : [tex, tex, tex], color: '#ffffff', snd: 'stone' }, x); K[key] = id; };

/* ✏️ EDIT: the plain colors */
[[1, 'white', 'White', '#f7f9ff'], [2, 'lgray', 'Light gray', '#c3ccde'], [3, 'gray', 'Gray', '#8a95ab'], [4, 'dgray', 'Dark gray', '#4d576f'], [5, 'black', 'Black', '#1d2234'], [6, 'red', 'Red', '#e8324c'], [7, 'dred', 'Dark red', '#9a1b35'],
 [8, 'orange', 'Orange', '#ff811c'], [9, 'yellow', 'Yellow', '#ffc61c'], [10, 'cream', 'Cream', '#fde7b8'], [11, 'lime', 'Lime', '#a2dc37'], [12, 'green', 'Green', '#2dac53'], [13, 'dgreen', 'Dark green', '#17693f'], [14, 'mint', 'Mint', '#85e7c6'],
 [15, 'teal', 'Teal', '#0ea3a3'], [16, 'sky', 'Sky blue', '#5ac6fa'], [17, 'blue', 'Blue', '#1f64ff'], [18, 'navy', 'Navy', '#1d3084'], [19, 'violet', 'Violet', '#7a4fff'], [20, 'purple', 'Purple', '#a53fd5'], [21, 'pink', 'Pink', '#ff84bb'],
 [22, 'hotpink', 'Hot pink', '#f12f8b'], [23, 'skin', 'Peach', '#ffc49d'], [24, 'tan', 'Tan', '#d1a06a'], [25, 'brown', 'Brown', '#8c5634'], [26, 'dbrown', 'Dark brown', '#50301f']].forEach(([i, k, n, c]) => add(i, k, n, 'color', 'smooth', { color: c, gl: .1, snd: 'toy' }));

const GR = '#63c04b|#79d05b|#54ad3f|#97e077', SO = '#9b6a45|#b27e56|#835536';
add(30, 'grass', 'Grass', 'nature', ['grass|' + GR, 'grassSide|' + GR + '|' + SO, 'soil|' + SO], { v: 1, snd: 'soft' });
add(31, 'soil', 'Soil', 'nature', 'soil|' + SO, { v: 1, snd: 'soft' });
add(32, 'sand', 'Sand', 'nature', 'sand|#f3d794|#fbe6b2|#e2bf74', { v: 1, snd: 'soft' });
add(33, 'snow', 'Snow', 'nature', 'snow', { v: 1, snd: 'soft', gl: .12 });
add(34, 'stone', 'Stone', 'nature', 'stone|#9ba5b9|#adb6c8|#8791a6|#747e94', { v: 1 });
add(35, 'rock', 'Dark rock', 'nature', 'stone|#565f76|#667088|#4a5268|#3a4155', { v: 1 });
add(36, 'pebbles', 'Pebbles', 'nature', 'pebbles|#6f778b|#a9b2c4|#c3cad8|#8f99ae', { v: 1 });
add(37, 'redrock', 'Red rock', 'nature', ['stone|#d9794a|#e68d5c|#c9683c|#b15631', 'bands', 'stone|#c9683c|#d9794a|#b85a32|#a04b2a'], { v: 1 });
add(38, 'field', 'Field', 'nature', ['field', 'soil|' + SO, 'soil|' + SO], { snd: 'soft' });
add(39, 'mud', 'Clay', 'nature', 'soil|#c9896a|#d79c7e|#b67658', { v: 1, snd: 'soft' });
add(40, 'trunk', 'Tree trunk', 'nature', ['rings|#8a5a3a|#e0b27c|#c4925e', 'bark|#8a5a3a|#a06c48|#6f452b', 'rings|#8a5a3a|#e0b27c|#c4925e'], { ax: 1, snd: 'wood' });
add(41, 'birch', 'Birch trunk', 'nature', ['rings|#efe9dc|#f2d7a6|#dcb87e', 'birch', 'rings|#efe9dc|#f2d7a6|#dcb87e'], { ax: 1, snd: 'wood' });
add(42, 'leaves', 'Leaves', 'nature', 'leaves|#2f8a3f|#43a84b|#5fc45a|#85dd70', { v: 1, dim: 1, snd: 'leaf' });
add(43, 'pine', 'Pine leaves', 'nature', 'leaves|#15573f|#1f7050|#2d8a5f|#48a774', { v: 1, dim: 1, snd: 'leaf' });
add(44, 'blossom', 'Blossom', 'nature', 'leaves|#dc6d9f|#f08cb8|#ffaccd|#ffd3e4', { v: 1, dim: 1, snd: 'leaf' });
add(45, 'autumn', 'Autumn leaves', 'nature', 'leaves|#c65320|#e4762a|#f79a35|#ffc457', { v: 1, dim: 1, snd: 'leaf' });
add(46, 'hay', 'Hay', 'nature', 'hay', { ax: 1, snd: 'soft' });
add(47, 'moss', 'Mossy stone', 'nature', 'moss', { v: 1 });
add(48, 'ice', 'Ice', 'nature', 'ice', { a: 1, gl: .75, dim: 1, snd: 'glass' });
add(49, 'water', 'Water', 'nature', 'water', { a: 1, gl: .7, dim: 1, liq: 1, kind: 1, snd: 'water' });
add(50, 'lava', 'Lava', 'nature', 'lava', { e: 1, li: [15, 7, 2], liq: 1, kind: 2, snd: 'water' });
add(51, 'cactus', 'Cactus', 'nature', ['cactusTop', 'cactus', 'cactusTop'], { snd: 'soft' });
add(52, 'meadow', 'Flower field', 'nature', ['meadow|' + GR, 'grassSide|' + GR + '|' + SO, 'soil|' + SO], { v: 1, snd: 'soft' });
add(53, 'pumpkin', 'Pumpkin', 'nature', ['pumpkinTop', 'pumpkin', 'pumpkin'], { snd: 'wood' });
add(54, 'snowgrass', 'Snowy grass', 'nature', ['snow', 'grassSide|#f3f8ff|#ffffff|#dfeafa|#ffffff|' + SO, 'soil|' + SO], { v: 1, snd: 'soft' });
add(55, 'moonrock', 'Moon rock', 'nature', 'moon', { v: 1 });

add(60, 'bricks', 'Red bricks', 'build', 'bricks|32|64|#cf5a42|#bf4c36|#db6d52|#ecdccb');
add(61, 'sbricks', 'Stone bricks', 'build', 'bricks|64|64|#a3adc0|#95a0b4|#b0b9ca|#717b91');
add(62, 'wbricks', 'White bricks', 'build', 'bricks|32|64|#f3f4f8|#e8ebf2|#fcfcff|#c4cbdb');
add(63, 'dbricks', 'Dark bricks', 'build', 'bricks|32|64|#4f5871|#454d65|#5b657f|#2c3347');
add(64, 'planks', 'Wood planks', 'build', 'planks|#d99f5e|#cf9350|#e3ac6c|#a96f38', { snd: 'wood' });
add(65, 'lplanks', 'Light planks', 'build', 'planks|#f3dcae|#ecd19c|#f8e6c0|#cfac73', { snd: 'wood' });
add(66, 'dplanks', 'Dark planks', 'build', 'planks|#7c4e33|#70442b|#89583b|#4b2c1b', { snd: 'wood' });
add(67, 'rplanks', 'Red planks', 'build', 'planks|#c9423f|#bb3835|#d65350|#8a2427', { snd: 'wood' });
add(68, 'tiles', 'White tiles', 'build', 'tiles|#f5f8ff|#e9eff9|#b9c4d9', { gl: .4 });
add(69, 'btiles', 'Blue tiles', 'build', 'tiles|#3d8ff0|#2f7fe2|#dcecff', { gl: .45 });
add(70, 'checker', 'Checker floor', 'build', 'checker', { gl: .4 });
add(71, 'marble', 'Marble', 'build', 'marble', { gl: .4 });
add(72, 'roof', 'Red roof', 'build', 'roof|#dd5a43|#cf4c37|#e96c52|#a63524');
add(73, 'broof', 'Blue roof', 'build', 'roof|#4677d8|#3a69c9|#5588e6|#284d9c');
add(74, 'groof', 'Green roof', 'build', 'roof|#3f9d78|#348c69|#4eaf88|#226550');
add(75, 'droof', 'Dark roof', 'build', 'roof|#5a6480|#4e5872|#67718e|#363e55');
add(76, 'plaster', 'Plaster', 'build', 'plaster');
add(77, 'timber', 'Timber wall', 'build', ['planks|#7c4e33|#70442b|#89583b|#4b2c1b', 'timber', 'planks|#7c4e33|#70442b|#89583b|#4b2c1b'], { snd: 'wood' });
add(78, 'road', 'Road', 'build', 'road|0', { v: 1 });
add(79, 'roadline', 'Road with line', 'build', ['road|1', 'road|0', 'road|0'], { ax: 1 });
add(80, 'concrete', 'Concrete', 'build', 'concrete', { v: 1 });
add(81, 'rcloth', 'Red cloth', 'build', 'cloth|#d93a4e|#e8566a|#c02c40', { snd: 'soft' });
add(82, 'bcloth', 'Blue cloth', 'build', 'cloth|#3a63d9|#567ef0|#2c50c0', { snd: 'soft' });
add(83, 'ycloth', 'Yellow cloth', 'build', 'cloth|#f7c33c|#ffd766|#e2a91f', { snd: 'soft' });
add(84, 'books', 'Books', 'build', ['planks|#a9713f|#9d6636|#b57c49|#744622', 'books', 'planks|#a9713f|#9d6636|#b57c49|#744622'], { snd: 'wood' });
add(85, 'crate', 'Crate', 'build', 'crate', { snd: 'wood' });
add(86, 'window', 'Window', 'build', ['smoothtex|#f3f5fb', 'window|#f3f5fb|#ccd4e4', 'smoothtex|#f3f5fb'], { gl: .8, nw: 1, li: [6, 4, 2], kind: 4, snd: 'glass' });
add(87, 'wwindow', 'Wood window', 'build', ['planks|#7c4e33|#70442b|#89583b|#4b2c1b', 'window|#7c4e33|#5e3822', 'planks|#7c4e33|#70442b|#89583b|#4b2c1b'], { gl: .8, nw: 1, li: [6, 4, 2], kind: 4, snd: 'glass' });
add(88, 'straw', 'Straw roof', 'build', 'straw', { snd: 'soft' });

add(100, 'steel', 'Steel', 'tech', 'steel|#b9c3d4|#d6deea|#8f9bb0', { gl: .5, me: 1, snd: 'metal' });
add(101, 'dsteel', 'Dark steel', 'tech', 'steel|#5a657c|#76829b|#3e475c', { gl: .5, me: 1, snd: 'metal' });
add(102, 'tread', 'Grip plate', 'tech', 'tread', { gl: .45, me: 1, snd: 'metal' });
add(103, 'gold', 'Gold', 'tech', 'steel|#ffc83a|#ffe489|#d4931a', { gl: .6, me: 1, snd: 'metal' });
add(104, 'copper', 'Copper', 'tech', 'steel|#dc8455|#f3a87e|#b0613a', { gl: .55, me: 1, snd: 'metal' });
add(105, 'rust', 'Rust', 'tech', 'rust', { v: 1, snd: 'metal' });
add(106, 'hazard', 'Warning stripes', 'tech', 'hazard', { gl: .2, snd: 'metal' });
add(107, 'vent', 'Vent', 'tech', ['steel|#8994a9|#a5afc2|#6a758a', 'vent', 'steel|#8994a9|#a5afc2|#6a758a'], { gl: .35, me: 1, snd: 'metal' });
add(108, 'solar', 'Solar panel', 'tech', 'solar', { gl: .8, snd: 'glass' });
add(109, 'panel', 'Control panel', 'tech', ['steel|#5a657c|#76829b|#3e475c', 'panel', 'steel|#5a657c|#76829b|#3e475c'], { gl: .2, e: .9, li: [2, 5, 6], kind: 4, snd: 'metal' });
add(110, 'camo', 'Green camo', 'tech', 'camo|#6f7f45|#4f6236|#8f9a5c|#3b4a2c', { snd: 'metal' });
add(111, 'scamo', 'Sand camo', 'tech', 'camo|#d2b27a|#b8935a|#e4cb98|#96784a', { snd: 'metal' });
add(112, 'track', 'Tank track', 'tech', 'track', { snd: 'metal', ax: 1 });
add(113, 'chrome', 'Chrome', 'tech', 'smoothtex|#e6ecf5', { gl: 1, me: 1, snd: 'metal' });
add(114, 'tire', 'Tire', 'tech', 'tire', { snd: 'soft', ax: 1 });

[[120, 'glass', 'Glass', '#d8efff', .16], [121, 'bglass', 'Blue glass', '#3d8dff', .5], [122, 'gglass', 'Green glass', '#35c86b', .5], [123, 'rglass', 'Red glass', '#f23e56', .5], [124, 'yglass', 'Yellow glass', '#ffc933', .5],
 [125, 'vglass', 'Purple glass', '#a35bff', .5], [126, 'dglass', 'Dark glass', '#26304a', .66]].forEach(([i, k, n, c, a]) => add(i, k, n, 'glass', `glass|${c}|${a}`, { a: 1, gl: .85, kind: 3, snd: 'glass' }));

[[140, 'lamp', 'Warm lamp', '#ffc65c|#fff3cf', [15, 11, 5]], [141, 'wlamp', 'White lamp', '#d9ecff|#ffffff', [14, 14, 15]], [142, 'rlamp', 'Red light', '#ff4058|#ffb3ba', [15, 3, 3]], [143, 'olamp', 'Orange light', '#ff8a2b|#ffd4a1', [15, 7, 2]],
 [144, 'glamp', 'Green light', '#3ddc6c|#c4ffd2', [3, 15, 5]], [145, 'clamp', 'Blue light', '#35b8ff|#c7efff', [2, 9, 15]], [146, 'plamp', 'Pink light', '#ff5ac8|#ffd0f0', [15, 4, 12]], [147, 'vlamp', 'Purple light', '#9a5cff|#dfcbff', [9, 4, 15]]]
  .forEach(([i, k, n, c, l]) => add(i, k, n, 'light', 'lamp|' + c, { e: 1, li: l, snd: 'lamp' }));
add(148, 'lantern', 'Lantern', 'light', ['steel|#3a4258|#4f5872|#2a3042', 'lantern', 'steel|#3a4258|#4f5872|#2a3042'], { e: 1, li: [15, 10, 4], kind: 4, snd: 'lamp' });
add(149, 'crystal', 'Glow crystal', 'light', 'crystal', { e: .55, gl: .8, li: [4, 11, 13], snd: 'glass' });
for (let i = 0; i < Y.MINES; i++) add(Y.MINE + i, 'mine' + i, 'My color ' + (i + 1), 'mine', 'smooth', { color: '#ffffff', gl: .1, snd: 'toy', free: true });
add(Y.PLATE, 'plate', 'Building board', '', 'plate');

/* Which picture goes where: every different picture gets a layer, and LAY says which layer a material has on top, on its sides and below */
const TEX = Y.TEX = [], LAY = Y.LAY = new Uint8Array(768);
for (const m of MAT) if (m) m.tex.forEach((t, i) => { let l = TEX.indexOf(t); if (l < 0) l = TEX.push(t) - 1; LAY[m.id * 3 + i] = l; });

/* ---------- the shapes ----------
   A shape is a list of flat pieces (3 to 8 corners, in sixteenths of a block). A piece that lies on the outside of the cell knows which parts of that side it covers
   (a side is cut into 16 little triangles, one bit each), so pieces that nobody can see are never drawn. Sides: 0 +x · 1 -x · 2 up · 3 down · 4 +z · 5 -z */
const q = Math.SQRT1_2, NORMALS = Y.NORMALS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
for (const [a, b] of [[0, 1], [1, 2], [0, 2]]) for (const s of [1, -1]) for (const t of [1, -1]) { const n = [0, 0, 0]; n[a] = s * q; n[b] = t * q; NORMALS.push(n); }
const FLAT = [[2, 1], [0, 2], [0, 1]];   // the two directions on a side, by axis
const piece = pts => {
  const [a, b, c] = pts, u = b.map((x, i) => x - a[i]), v = c.map((x, i) => x - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n);
  let best = 0, bd = -2; NORMALS.forEach((m, i) => { const d = (m[0] * n[0] + m[1] * n[1] + m[2] * n[2]) / l; if (d > bd + 1e-6) { bd = d; best = i; } });
  const p = { pts, n: best, side: -1, mask: 0, exact: false }, ax = best >> 1;
  if (best < 6 && pts.every(t => t[ax] === (best & 1 ? 0 : 16))) {
    p.side = best; const [e, f] = FLAT[ax], P = pts.map(t => [t[e], t[f]]); let area = 0; P.forEach((s, i) => { const t = P[(i + 1) % P.length]; area += s[0] * t[1] - s[1] * t[0]; });
    const sg = Math.sign(area), inside = (x, y) => P.every((s, i) => { const t = P[(i + 1) % P.length]; return ((t[0] - s[0]) * (y - s[1]) - (t[1] - s[1]) * (x - s[0])) * sg >= -1e-6; });
    let bit = 0, cnt = 0; for (const cy of [4, 12]) for (const cx of [4, 12]) for (const [dx, dy] of [[2.6, 0], [-2.6, 0], [0, 2.6], [0, -2.6]]) { if (inside(cx + dx, cy + dy)) { p.mask |= 1 << bit; cnt++; } bit++; }
    p.exact = Math.abs(Math.abs(area / 2) - cnt * 16) < .01;
  }
  return p;
};
const quads = (x0, y0, z0, x1, y1, z1) => [[[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]],
  [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]]];
const SHAPES = Y.SHAPES = [], byKey = {};
const keyOf = L => L.map(p => p.map(t => t.join()).sort().join(';')).sort().join('|');
const shape = (id, list, boxes) => { const s = SHAPES[id] = { id, pieces: list.map(piece), boxes: boxes.map(b => b.map(t => t / 16)), cov: [0, 0, 0, 0, 0, 0], sides: 0, raw: list }; for (const p of s.pieces) if (p.side >= 0 && p.exact) s.cov[p.side] |= p.mask; s.cov.forEach((c, i) => { if (c === 0xFFFF) s.sides |= 1 << i; }); const k = keyOf(list); if (!(k in byKey)) byKey[k] = id; };
const boxy = (id, ...b) => shape(id, quads(...b), [b]);
const turnP = ([x, y, z]) => [16 - z, y, x], overP = ([x, y, z]) => [x, 16 - y, 16 - z], mapS = (L, f) => L.map(p => p.map(f)), mapB = (B, f) => B.map(b => { const a = f(b.slice(0, 3)), c = f(b.slice(3)); return [0, 1, 2].map(i => Math.min(a[i], c[i])).concat([0, 1, 2].map(i => Math.max(a[i], c[i]))); });
const family = (id, list, boxes) => { for (let r = 0, L = list, X = boxes; r < 4; r++, L = mapS(L, turnP), X = mapB(X, turnP)) { shape(id + r, L, X); shape(id + 4 + r, mapS(L, overP), mapB(X, overP)); } };   // four turns, right way up and upside down

boxy(0, 0, 0, 0, 16, 16, 16);
boxy(1, 0, 0, 0, 16, 8, 16); boxy(2, 0, 8, 0, 16, 16, 16); boxy(3, 8, 0, 0, 16, 16, 16); boxy(4, 0, 0, 0, 8, 16, 16); boxy(5, 0, 0, 8, 16, 16, 16); boxy(6, 0, 0, 0, 16, 16, 8);
const A = [0, 0, 0], B = [16, 0, 0], C = [16, 0, 16], D = [0, 0, 16], E = [0, 16, 0], F = [16, 16, 0], G = [16, 16, 16], H = [0, 16, 16];
const stairs = [[0, 0, 0, 16, 4, 16], [4, 4, 0, 16, 8, 16], [8, 8, 0, 16, 12, 16], [12, 12, 0, 16, 16, 16]];   // (what you walk on, on a slope)
family(8, [[A, B, C, D], [C, B, F, G], [D, G, F, A], [A, F, B], [D, C, G]], stairs);
family(16, [[A, B, C, D], [A, D, G], [A, G, B], [C, B, G], [D, C, G]], [[0, 0, 0, 16, 4, 16], [4, 4, 4, 16, 8, 16], [8, 8, 8, 16, 12, 16], [12, 12, 12, 16, 16, 16]]);
family(24, [[A, B, C, D], [A, G, F], [A, H, G], [C, B, F, G], [D, C, G, H], [A, F, B], [A, D, H]], [...stairs, [0, 4, 4, 4, 8, 16], [0, 8, 8, 8, 12, 16], [0, 12, 12, 12, 16, 16]]);
family(32, [[A, B, C, D], [C, B, F, G], [[0, 0, 0], [0, 0, 16], [0, 8, 16], [0, 8, 0]], [[8, 8, 0], [8, 8, 16], [8, 16, 16], [8, 16, 0]], [[0, 8, 16], [8, 8, 16], [8, 8, 0], [0, 8, 0]], [[8, 16, 16], G, F, [8, 16, 0]],
  [D, C, [16, 8, 16], [0, 8, 16]], [[8, 8, 16], [16, 8, 16], G, [8, 16, 16]], [B, A, [0, 8, 0], [16, 8, 0]], [[16, 8, 0], [8, 8, 0], [8, 16, 0], F]], [[0, 0, 0, 16, 8, 16], [8, 8, 0, 16, 16, 16]]);
boxy(40, 5, 0, 5, 11, 16, 11); boxy(41, 0, 5, 5, 16, 11, 11); boxy(42, 5, 5, 0, 11, 11, 16);
boxy(44, 0, 0, 0, 16, 2, 16); boxy(45, 0, 14, 0, 16, 16, 16); boxy(46, 0, 0, 0, 2, 16, 16); boxy(47, 14, 0, 0, 16, 16, 16); boxy(48, 0, 0, 0, 16, 16, 2); boxy(49, 0, 0, 14, 16, 16, 16);
{ const o = [[5, 0], [11, 0], [16, 5], [16, 11], [11, 16], [5, 16], [0, 11], [0, 5]], ring = f => { const lo = o.map(p => f(p, 0)), hi = o.map(p => f(p, 16)); return [lo, hi.slice().reverse(), ...o.map((_, i) => { const j = (i + 1) % 8; return [lo[j], lo[i], hi[i], hi[j]]; })]; };
  shape(52, ring(([a, b], h) => [a, h, b]), [[0, 0, 0, 16, 16, 16]]); shape(53, ring(([a, b], h) => [h, b, a]), [[0, 0, 0, 16, 16, 16]]); shape(54, ring(([a, b], h) => [b, a, h]), [[0, 0, 0, 16, 16, 16]]); }
{ const t = [8, 8, 8], L = [[A, B, C, D], [D, C, t], [C, B, t], [B, A, t], [A, D, t]]; shape(56, L, [[0, 0, 0, 16, 4, 16], [4, 4, 4, 12, 8, 12]]); shape(57, mapS(L, overP), [[0, 12, 0, 16, 16, 16]]); }
boxy(58, 4, 0, 4, 12, 8, 12); boxy(59, 4, 8, 4, 12, 16, 12); boxy(60, 0, 4, 4, 8, 12, 12); boxy(61, 8, 4, 4, 16, 12, 12); boxy(62, 4, 4, 0, 12, 12, 8); boxy(63, 4, 4, 8, 12, 12, 16);
boxy(64, 0, 0, 0, 16, 16, 16); boxy(65, 0, 0, 0, 16, 16, 16);   // whole blocks that lie on their side: along x, along z

/* What a shape becomes when a build is turned or mirrored */
const become = f => { const t = new Uint8Array(256); for (const s of SHAPES) if (s) t[s.id] = byKey[keyOf(mapS(s.raw, f))] ?? s.id; return t; };
Y.TURN = become(turnP); Y.TURN[64] = 65; Y.TURN[65] = 64; Y.FLIPX = become(([x, y, z]) => [16 - x, y, z]); Y.FLIPY = become(([x, y, z]) => [x, 16 - y, z]); Y.FLIPZ = become(([x, y, z]) => [x, y, 16 - z]);
for (const t of [Y.FLIPX, Y.FLIPY, Y.FLIPZ]) { t[64] = 64; t[65] = 65; }
Y.valid = v => v === 0 || !!(MAT[v & 255] && (v & 255) !== Y.PLATE && SHAPES[v >> 8]);

/* The forms you pick in the menu. The right turn is found by itself: from the side you tap and the way you look. "turn" is how often you pressed the turn key */
Y.FORMS = [['block', 'Block', 0], ['half', 'Half', 1], ['slope', 'Slope', 11], ['corner', 'Corner', 18], ['inner', 'Inside corner', 26], ['steps', 'Steps', 35], ['round', 'Round', 52], ['pole', 'Pole', 40], ['plate', 'Thin plate', 44], ['tip', 'Tip', 56], ['small', 'Small block', 58]];
Y.orient = (form, mat, d, up, fx, fz, turn) => {   // d: the side you tapped · up: how high on it (0…1) · fx, fz: the way you look
  const over = d === 3 || (d !== 2 && up > .5), way = Math.abs(fx) > Math.abs(fz) ? (fx > 0 ? 0 : 2) : (fz > 0 ? 1 : 3), ax = d < 2 ? 1 : d < 4 ? 0 : 2, on = [2, 3, 0, 1, 4, 5][d];
  const flip = o => (o ^ (turn >> 2 & 1)) ? 4 : 0, r = b => b + (way + turn) % 4 + flip(over);
  if (form === 'block') return MAT[mat].ax ? [0, 64, 65][(ax + turn) % 3] : 0;
  if (form === 'half') return [1, 2, 3, 4, 5, 6][((over ? 1 : 0) + turn) % 6];
  if (form === 'slope') return r(8); if (form === 'steps') return r(32);
  if (form === 'corner' || form === 'inner') return (form === 'corner' ? 16 : 24) + ((fx > 0 ? (fz > 0 ? 0 : 3) : (fz > 0 ? 1 : 2)) + turn) % 4 + flip(over);
  if (form === 'round') return 52 + (ax + turn) % 3; if (form === 'pole') return 40 + (ax + turn) % 3;
  if (form === 'plate') return 44 + (on + turn) % 6; if (form === 'small') return 58 + (on + turn) % 6;
  return (over ? 1 : 0) ^ (turn & 1) ? 57 : 56;
};

/* ---------- the pictures ----------
   Every picture is painted here by code, 128 x 128 dots, so nothing has to be loaded. at() paints things that hang over the edge again on the other side, so pictures fit together without a seam */
const S = 128; let g, seed;
const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const R = (a, b) => a + rnd() * (b - a), one = l => l[rnd() * l.length | 0], soft = a => { g.globalAlpha = a; };
const bg = c => { g.fillStyle = c; g.fillRect(0, 0, S, S); };
const rr = (x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.fill(); };
const at = (x, y, r, f) => { for (const a of [-S, 0, S]) for (const b of [-S, 0, S]) if (x + a > -r && x + a < S + r && y + b > -r && y + b < S + r) { g.save(); g.translate(x + a, y + b); f(); g.restore(); } };
const dot = (x, y, r, c, sq = 1, rot = 0) => at(x, y, r, () => { g.rotate(rot); g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, r, r * sq, 0, 0, 7); g.fill(); });
const many = (n, f) => { for (let i = 0; i < n; i++) f(R(0, S), R(0, S), i); };
const pen = (pts, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); };
const area = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.fill(); };
const wave = (y, a, n, c, w, ph = 0) => { const p = []; for (let x = -8; x <= S + 8; x += 4) p.push([x, y + Math.sin((x / S * n + ph) * Math.PI * 2) * a]); pen(p, c, w); };
const key = (c, hi, lo, r = 10) => { bg(lo); rr(1.5, 1.5, 125, 120.5, r, hi); rr(4.5, 5, 119, 114, r - 2, c); };   // a face like one of the site's keys: bright on top, a darker edge below

const PAINT = {
  smooth() { key('#f1f1f1', '#ffffff', '#cfcfcf'); }, smoothtex(c) { key(c, '#ffffff', '#b9c3d6'); },
  plate() { bg('#d3dcee'); rr(1.2, 1.2, 125.6, 125.6, 7, '#e9eef9'); },
  grass(a, b, c, d) { bg(a); soft(.55); many(7, (x, y) => dot(x, y, R(14, 25), b, .7)); many(7, (x, y) => dot(x, y, R(10, 20), c, .65)); soft(1); many(24, (x, y, i) => at(x, y, 12, () => { const k = i % 3 ? d : c; pen([[0, 5], [-5, -3]], k, 2.6); pen([[0, 5], [0, -6]], k, 2.6); pen([[0, 5], [5, -3]], k, 2.6); })); },
  meadow(...c) { PAINT.grass(...c); for (let i = 0; i < 9; i++) { const x = (i % 3) * 42 + R(8, 34), y = (i / 3 | 0) * 42 + R(8, 34), k = one(['#ffffff', '#ff8fc0', '#ffd23f', '#b18bff', '#ff6a6a']); at(x, y, 14, () => { for (let j = 0; j < 5; j++) { const t = j * 1.2566; g.fillStyle = k; g.beginPath(); g.arc(Math.cos(t) * 5.4, Math.sin(t) * 5.4, 4.3, 0, 7); g.fill(); } g.fillStyle = k === '#ffd23f' ? '#ff9a2e' : '#ffc61c'; g.beginPath(); g.arc(0, 0, 3.6, 0, 7); g.fill(); }); } },
  soil(a, b, c) { bg(a); many(9, (x, y) => dot(x, y, R(7, 12), c, R(.6, .9), R(0, 3))); many(12, (x, y) => dot(x, y, R(3.5, 8), b, R(.6, .9), R(0, 3))); },
  grassSide(a, b, c, d, s1, s2, s3) { PAINT.soil(s1, s2, s3); const p = [[0, 0]], q2 = [[0, 0]]; for (let x = 0; x <= S; x += 2) { const w = Math.sin(x / S * Math.PI * 8) * 5 + Math.sin(x / S * Math.PI * 4 + 1) * 4; p.push([x, 44 + w]); q2.push([x, 51 + w]); } p.push([S, 0]); q2.push([S, 0]); soft(.35); area(q2, '#3b2212'); soft(1); area(p, a); for (let i = 0; i < 9; i++) at(i * 14.2 + R(0, 6), R(10, 32), 10, () => { pen([[0, 5], [0, -5]], i % 2 ? d : c, 3); }); rr(0, 0, S, 5, 0, b); },
  sand(a, b, c) { bg(a); for (let i = 0; i < 5; i++) { wave(i * 25.6 + 14, 4, i % 2 ? 2 : 1, c, 2.5, i * .3); wave(i * 25.6 + 10.5, 4, i % 2 ? 2 : 1, b, 3, i * .3); } many(14, (x, y) => dot(x, y, 1.8, c)); },
  snow() { bg('#f1f6ff'); soft(.8); many(7, (x, y) => dot(x, y, R(14, 24), '#e2ecfb', .6)); soft(1); many(9, (x, y) => dot(x, y, R(7, 13), '#ffffff', .6)); many(5, (x, y) => at(x, y, 7, () => { pen([[-4, 0], [4, 0]], '#cfe0f7', 2); pen([[0, -4], [0, 4]], '#cfe0f7', 2); })); },
  stone(a, b, c, d) { bg(a); soft(.75); many(6, (x, y) => dot(x, y, R(17, 30), b, R(.4, .7), R(-.5, .5))); many(6, (x, y) => dot(x, y, R(13, 24), c, R(.4, .7), R(-.5, .5))); soft(1); many(4, (x, y) => { let t = R(0, 6); const p = [[0, 0]]; for (let j = 0; j < 3; j++) { t += R(-.8, .8); const l = p[p.length - 1]; p.push([l[0] + Math.cos(t) * 11, l[1] + Math.sin(t) * 11]); } at(x, y, 36, () => { pen(p.map(k => [k[0], k[1] + 2]), b, 2.4); pen(p, d, 2.6); }); }); },
  moon() { bg('#c3c9d8'); soft(.7); many(7, (x, y) => dot(x, y, R(16, 26), '#d2d7e3', .6)); soft(1); [[34, 38, 17], [92, 30, 9], [84, 88, 21], [26, 100, 10], [58, 70, 6]].forEach(([x, y, r]) => { dot(x, y + 2, r, '#e3e7f0'); dot(x, y, r, '#a3abbf'); dot(x + 1, y + 2.5, r * .78, '#b1b8ca'); }); },
  moss() { PAINT.stone('#9ba5b9', '#adb6c8', '#8791a6', '#747e94'); many(9, (x, y) => { dot(x, y, R(11, 18), '#5fa548', .7); dot(x + 6, y - 5, R(7, 11), '#7cc25c', .7); }); },
  pebbles(base, ...c) { bg(base); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = j * 32 + 16 + (i % 2 ? 9 : -5) + R(-2, 2), y = i * 32 + 16 + R(-2, 2), r = R(13.5, 16.5), t = R(-.4, .4); dot(x, y + 2, r, '#00000022', .86, t); dot(x, y, r - 1, one(c), .86, t); dot(x - 4, y - 5, r * .4, '#ffffff55', .6, t); } },
  bands() { const c = ['#d9794a', '#c9683c', '#eda06c', '#b85a32', '#e28a58', '#cf7143', '#f0b27f']; let y = -6; for (let i = 0; y < S + 8; i++) { const h = [22, 13, 9, 24, 15, 10, 28, 12][i % 8]; const p = [[0, S + 9], [0, y]]; for (let x = 0; x <= S; x += 4) p.push([x, y + Math.sin(x / S * Math.PI * 2 * (1 + i % 2) + i) * 2.6]); p.push([S, S + 9]); area(p, c[i % 7]); y += h; } },
  field() { bg('#7f5232'); for (let i = 0; i < 4; i++) { rr(i * 32 + 4, -8, 24, S + 16, 8, '#96643f'); rr(i * 32 + 8, -8, 8, S + 16, 4, '#a87450'); for (let j = 0; j < 4; j++) { const y = j * 32 + 12 + (i % 2) * 10; dot(i * 32 + 13, y, 6, '#4fae45', .55, -.7); dot(i * 32 + 20, y, 6, '#74cc5c', .55, .7); } } },
  bark(a, b, c) { bg(a); for (let i = 0; i < 8; i++) { const x = i * 16, o = R(0, S); for (const y of [o - S, o, o + S]) { rr(x + 2, y - 50, 6, 58, 3, b); rr(x + 10, y - 20, 3.6, 72, 1.8, c); rr(x + 2, y + 18, 6, 44, 3, i % 2 ? b : c); } } },
  rings(a, b, c) { bg(a); rr(7, 7, 114, 114, 26, b); [44, 31, 19, 8].forEach((r, i) => { g.strokeStyle = c; g.lineWidth = 4.5; g.beginPath(); g.ellipse(64 + i, 64 - i, r, r * .96, 0, 0, 7); g.stroke(); }); dot(66, 62, 4, c); },
  birch() { bg('#f2ede2'); soft(.6); many(6, (x, y) => dot(x, y, R(12, 20), '#e4dccb', .4)); soft(1); many(10, (x, y) => at(x, y, 26, () => rr(-R(8, 17), -2.4, R(17, 32), R(4, 6.5), 2.4, '#4b4650'))); },
  leaves(a, b, c, d) { bg(a); const leaf = (n, k, r) => many(n, (x, y) => dot(x, y, r, k, .56, R(0, 6.3))); leaf(14, b, 17); leaf(15, c, 14.5); leaf(11, d, 11); },
  hay() { bg('#e9bf4b'); for (let i = 0; i < 40; i++) { const x = i * 3.2, y = R(-60, 90); rr(x, y, 2.4, R(40, 90), 1.2, one(['#f6d673', '#cf9f30', '#ffe28c', '#ddb03e'])); } for (const y of [28, 92]) { rr(-4, y, S + 8, 9, 0, '#a9622c'); rr(-4, y, S + 8, 3, 0, '#c47a3d'); } },
  straw() { bg('#d9ab45'); for (let r = 3; r >= -1; r--) { rr(-4, r * 32 + 26, S + 8, 12, 0, '#a67a28'); for (let i = 0; i < 26; i++) rr(i * 5 + (r % 2 ? 2 : 0), r * 32 - 2, 4.4, 32 + R(-4, 4), 2, one(['#f0cb66', '#e2b750', '#cf9c38', '#f8da83'])); } },
  ice() { g.clearRect(0, 0, S, S); bg('#a9dcfbd9'); soft(.7); area([[0, 90], [90, 0], [116, 0], [0, 116]], '#dff4ffcc'); area([[70, 128], [128, 70], [128, 82], [82, 128]], '#dff4ffcc'); soft(1); pen([[22, 26], [44, 44], [40, 66]], '#f4fcff', 2.6); pen([[92, 84], [104, 104]], '#f4fcff', 2.6); },
  water() { g.clearRect(0, 0, S, S); bg('#2f8fe8c4'); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) at(j * 64 + (i % 2 ? 46 : 14) + R(-4, 4), i * 32 + 16, 30, () => { g.strokeStyle = i % 2 ? '#8fd4ffd8' : '#64baf8d8'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-17, 2); g.quadraticCurveTo(-8, -8, 0, 1); g.quadraticCurveTo(8, 9, 17, 0); g.stroke(); }); },
  lava() { bg('#ff7417'); many(8, (x, y) => dot(x, y, R(15, 24), '#ffa62b', .7, R(0, 3))); many(7, (x, y) => dot(x, y, R(8, 13), '#ffe06a', .7, R(0, 3))); many(6, (x, y) => dot(x, y, R(9, 15), '#a5300f', .55, R(0, 3))); },
  cactus() { bg('#2f8848'); for (let i = 0; i < 4; i++) { rr(i * 32 + 3, -8, 26, S + 16, 11, '#48ab58'); rr(i * 32 + 8, -8, 8, S + 16, 4, '#66c46c'); for (let j = 0; j < 4; j++) at(i * 32 + 19, j * 32 + (i % 2 ? 8 : 22), 8, () => { pen([[-4, -4], [4, 4]], '#f0f7d8', 2); pen([[-4, 4], [4, -4]], '#f0f7d8', 2); }); } },
  cactusTop() { bg('#2f8848'); rr(6, 6, 116, 116, 30, '#48ab58'); rr(24, 24, 80, 80, 24, '#66c46c'); for (let i = 0; i < 8; i++) { const t = i * .785; pen([[64 + Math.cos(t) * 18, 64 + Math.sin(t) * 18], [64 + Math.cos(t) * 44, 64 + Math.sin(t) * 44]], '#3c9a4d', 4); } dot(64, 64, 9, '#ff7eb2'); dot(64, 64, 4, '#ffd23f'); },
  pumpkin() { bg('#d96c12'); for (let i = 0; i < 4; i++) { rr(i * 32 + 2, 2, 28, 122, 13, '#f78c22'); rr(i * 32 + 7, 10, 8, 98, 4, '#ffb050'); } },
  pumpkinTop() { bg('#d96c12'); for (let i = 0; i < 8; i++) at(64, 64, 200, () => { g.rotate(i * .785); g.fillStyle = i % 2 ? '#f78c22' : '#ff9d38'; g.beginPath(); g.ellipse(42, 0, 40, 17, 0, 0, 7); g.fill(); }); dot(64, 64, 15, '#4c8a35'); dot(61, 61, 7, '#74b04e'); },
  bricks(h, w, a, b, c, m) { bg(m); h = +h; w = +w; for (let r = 0; r < S / h; r++) for (let i = -1; i < S / w; i++) { const x = i * w + (r % 2 ? w / 2 : 0), y = r * h, k = one([a, a, b, c]), d = h > 40 ? 3.5 : 2.6, q2 = h > 40 ? 8 : 5; if (x + w <= 0) continue; const f = (X, col) => { rr(X + d, y + d, w - 2 * d, h - 2 * d, q2, col); rr(X + d + 3, y + d + 1.5, w - 2 * d - 6, 3, 1.5, '#ffffff40'); rr(X + d + 3, y + h - d - 4.5, w - 2 * d - 6, 3, 1.5, '#00000022'); }; f(x, x < 0 || x + w > S ? a : k); } },
  planks(a, b, c, m) { bg(m); for (let r = 0; r < 4; r++) { const k = [a, c, b, a][r], j = [38, 96, 18, 70][r]; for (const [x, w] of [[j - S, S], [j, S]]) { rr(x + 1.2, r * 32 + 1.4, w - 2.4, 29.4, 3.5, k); rr(x + 4, r * 32 + 3, w - 8, 2.4, 1, '#ffffff33'); g.fillStyle = m; for (const nx of [x + 7, x + w - 7]) { g.beginPath(); g.arc(nx, r * 32 + 16, 2.1, 0, 7); g.fill(); } } soft(.45); wave(r * 32 + 12, 1.6, 1 + r % 2, m, 1.6, r * .27); wave(r * 32 + 21, 2, 2 - r % 2, m, 1.6, r * .4); soft(1); } },
  tiles(a, b, m) { bg(m); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { rr(j * 64 + 2, i * 64 + 2, 60, 60, 8, (i + j) % 2 ? b : a); rr(j * 64 + 7, i * 64 + 6, 34, 6, 3, '#ffffff80'); rr(j * 64 + 7, i * 64 + 6, 6, 22, 3, '#ffffff80'); } },
  checker() { bg('#9aa4ba'); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { rr(j * 64 + 1, i * 64 + 1, 62, 62, 5, (i + j) % 2 ? '#2a3147' : '#f6f8fe'); rr(j * 64 + 7, i * 64 + 6, 30, 5, 2.5, (i + j) % 2 ? '#ffffff2a' : '#ffffff'); } },
  marble() { key('#f3f4f9', '#ffffff', '#cdd3e0', 6); soft(.55); for (let i = 0; i < 5; i++) { const p = []; let x = R(0, S), y = 4; while (y < 120) { p.push([Math.max(5, Math.min(122, x)), y]); x += R(-16, 20); y += R(9, 18); } pen(p, i % 2 ? '#aab4c8' : '#c6cddb', i % 2 ? 2 : 4); } soft(1); },
  roof(a, b, c, m) { bg(m); for (let r = 4; r >= -1; r--) for (let i = -1; i < 5; i++) { const x = i * 32 + (r & 1 ? 16 : 0), y = r * 32 - 8, k = [a, b, c, a, b][((i & 3) * 3 + (r & 3) * 2 + (r & 1 && i === 3 ? 0 : 0)) % 5]; rr(x + .5, y + 3, 31, 40, 13, m); rr(x + 1.2, y, 29.6, 39, 12.5, k); rr(x + 7, y + 27, 13, 4, 2, '#ffffff38'); } },
  plaster() { bg('#f7ecd9'); soft(.7); many(16, (x, y) => at(x, y, 20, () => { g.rotate(R(-.5, .5)); rr(-R(8, 16), -2, R(18, 32), 4, 2, one(['#fff8ea', '#ecdfc7'])); })); soft(1); },
  timber() { PAINT.plaster(); const beam = p => { pen(p.map(t => [t[0], t[1] + 1.5]), '#4b2c1b', 17); pen(p, '#7c4e33', 14); }; g.lineCap = 'butt'; beam([[16, 118], [112, 10]]); rr(0, 0, S, 13, 0, '#7c4e33'); rr(0, 115, S, 13, 0, '#7c4e33'); rr(0, 0, 13, S, 0, '#7c4e33'); rr(115, 0, 13, S, 0, '#7c4e33'); rr(0, 13, S, 2, 0, '#4b2c1b'); rr(13, 113, 102, 2.5, 0, '#8f6040'); rr(0, 0, S, 2.5, 0, '#94643f'); },
  road(l) { bg('#4c5468'); many(40, (x, y, i) => dot(x, y, R(1.5, 3.2), i % 2 ? '#5d667c' : '#40475a')); if (+l) rr(56, 14, 16, 100, 6, '#f4f6fc'); },
  concrete() { bg('#c9cfda'); soft(.7); many(7, (x, y) => dot(x, y, R(14, 26), '#d6dbe4', .6)); many(5, (x, y) => dot(x, y, R(10, 18), '#bcc3d0', .6)); soft(1); rr(0, 0, S, 2.5, 0, '#dde2ea'); rr(0, 125, S, 3, 0, '#aab2c2'); rr(125.5, 0, 2.5, S, 0, '#b3bbca'); for (const x of [18, 110]) for (const y of [18, 110]) { dot(x, y, 4.5, '#a7afbf'); dot(x, y + 1, 3, '#969fb1'); } },
  cloth(a, b, c) { bg(a); for (let i = -4; i < 8; i++) { pen([[i * 32, -4], [i * 32 + 136, 132]], c, 3.4); pen([[i * 32, 132], [i * 32 + 136, -4]], c, 3.4); } for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) dot(j * 32 + 16, i * 32 + (0) + 2, 5.5, b); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) dot(j * 32, i * 32 + 18, 5.5, b); },
  books() { bg('#5f3d25'); for (let r = 0; r < 2; r++) { rr(4, r * 62 + 6, 120, 54, 3, '#3b2415'); let x = 7; while (x < 116) { const w = Math.min(R(9, 17), 121 - x), h = R(36, 49), k = one(['#e8324c', '#1f64ff', '#ffc61c', '#2dac53', '#a53fd5', '#ff811c', '#f3f5fb', '#0ea3a3']); rr(x, r * 62 + 59 - h, w - 1.5, h, 2, k); rr(x + 2, r * 62 + 59 - h + 7, w - 5.5, 4, 1, '#ffffff99'); rr(x + 2, r * 62 + 50, w - 5.5, 3, 1, '#00000033'); x += w; } } },
  crate() { PAINT.planks('#d9a765', '#d09b57', '#e2b374', '#a2703a'); pen([[18, 18], [110, 110]], '#8a5a2c', 19); pen([[18, 18], [110, 110]], '#c08a4c', 14); for (const [x, y, w, h] of [[0, 0, S, 18], [0, 110, S, 18], [0, 0, 18, S], [110, 0, 18, S]]) { rr(x, y, w, h, 2, '#8a5a2c'); rr(x + 1.5, y + 1.5, w - 3, h - 3.5, 2, '#c99355'); } for (const x of [9, 119]) for (const y of [9, 119]) dot(x, y, 3, '#7a4c22'); },
  window(a, b) { key(a, '#ffffff', b, 6); for (const x of [13, 67]) for (const y of [13, 67]) { rr(x - 2, y - 2, 52, 52, 6, b); g.save(); g.beginPath(); g.rect(x, y, 48, 48); g.clip(); g.clearRect(x, y, 48, 48); soft(.5); rr(x, y, 48, 48, 4, '#69b8f2'); g.globalCompositeOperation = 'source-atop'; soft(1); area([[x, y + 34], [x + 34, y], [x + 46, y], [x, y + 46]], '#a9dbff'); g.restore(); } },
  steel(a, b, c) { key(a, b, c, 7); g.strokeStyle = c; g.lineWidth = 2; g.strokeRect(17, 17, 94, 92); for (const x of [11, 117]) for (const y of [12, 113]) { dot(x, y + 1, 4, c); dot(x, y, 3.4, b); } soft(.35); area([[24, 92], [96, 20], [106, 20], [24, 102]], '#ffffff'); soft(1); },
  tread() { bg('#a9b3c5'); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) at(j * 32 + 16, i * 32 + 16, 16, () => { g.rotate((i + j) % 2 ? .785 : -.785); rr(-11, -2.6, 22, 8, 4, '#8590a5'); rr(-11, -4, 22, 7, 3.5, '#d6deea'); }); },
  rust() { bg('#9c5a3c'); many(9, (x, y) => dot(x, y, R(12, 24), '#b56a41', .7, R(0, 3))); many(9, (x, y) => dot(x, y, R(7, 14), '#7f4430', .7, R(0, 3))); many(8, (x, y) => dot(x, y, R(4, 8), '#d38a52', .7, R(0, 3))); many(4, (x, y) => dot(x, y, R(8, 13), '#8b97ab', .5, R(0, 3))); },
  hazard() { bg('#ffc61c'); for (let i = -2; i < 5; i++) area([[i * 64, 128], [i * 64 + 32, 128], [i * 64 + 160, 0], [i * 64 + 128, 0]], '#232a3e'); rr(0, 0, S, 3, 0, '#ffffff55'); rr(0, 124, S, 4, 0, '#00000033'); },
  vent() { key('#8994a9', '#a5afc2', '#6a758a', 7); for (let i = 0; i < 5; i++) { rr(16, 16 + i * 20, 96, 13, 5, '#2e3549'); rr(16, 24 + i * 20, 96, 5, 2.5, '#4a5369'); } },
  solar() { bg('#dfe7f4'); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { rr(j * 32 + 1.5, i * 32 + 1.5, 29, 29, 3, (i + j) % 2 ? '#1d3f8f' : '#214aa6'); rr(j * 32 + 15, i * 32 + 1.5, 1.6, 29, 0, '#5c84d6'); } soft(.16); area([[0, 100], [100, 0], [128, 0], [0, 128]], '#ffffff'); soft(1); },
  panel() { key('#4a546b', '#66718b', '#333b4e', 7); const glow = f => { g.save(); g.globalCompositeOperation = 'destination-out'; soft(.5); g.fillStyle = '#000'; f(); g.restore(); }; const scr = (x, y, w, h, c) => { rr(x - 2.5, y - 2.5, w + 5, h + 5, 5, '#232a3b'); rr(x, y, w, h, 3, c); }; scr(15, 15, 58, 42, '#0f6a5a'); pen([[19, 46], [30, 34], [38, 40], [50, 24], [58, 30], [69, 20]], '#5effc0', 3.4); scr(84, 15, 29, 42, '#173f82'); for (let i = 0; i < 4; i++) rr(88, 21 + i * 9, [20, 13, 17, 9][i], 4.4, 2, '#7fd0ff'); const L = ['#ff4b60', '#ffc61c', '#47e07b', '#4fc3ff', '#ffffff', '#ff8a2b']; for (let i = 0; i < 6; i++) { rr(14 + i * 17.4, 70, 13, 13, 4, '#232a3b'); rr(15.5 + i * 17.4, 71, 10, 10, 3, L[i]); } rr(15, 94, 98, 17, 6, '#2b3347'); for (let i = 0; i < 3; i++) { rr(22 + i * 31, 100, 23, 4, 2, '#76829b'); rr(26 + i * 31 + i * 4, 96, 8, 13, 3, '#dfe6f3'); } glow(() => { g.fillRect(15, 15, 58, 42); g.fillRect(84, 15, 29, 42); g.fillRect(14, 70, 100, 13); }); },
  camo(a, b, c, d) { bg(a); const blob = (n, k) => many(n, (x, y) => { const t = R(0, 3); dot(x, y, R(17, 25), k, .6, t); dot(x + R(8, 18), y + R(-8, 8), R(11, 17), k, .7, t + 1); }); blob(4, b); blob(4, c); blob(3, d); },
  track() { bg('#262c3d'); for (let i = 0; i < 4; i++) { rr(2, i * 32 + 2, 124, 27, 5, '#434c62'); rr(6, i * 32 + 4, 116, 5, 2.5, '#647089'); for (const x of [16, 72]) rr(x, i * 32 + 12, 40, 13, 4, '#2f3649'); } },
  tire() { bg('#232838'); for (let i = 0; i < 8; i++) { rr(4, i * 16 + 2, 54, 11, 4, '#3a4256'); rr(70, i * 16 + 8 - (i === 7 ? 0 : 0), 54, 11, 4, '#3a4256'); } rr(58, 0, 12, S, 0, '#1a1e2b'); },
  glass(c, a) { g.clearRect(0, 0, S, S); soft(+a); bg(c); soft(.85); g.strokeStyle = c === '#d8efff' ? '#f4fbff' : c; g.lineWidth = 7; g.strokeRect(3, 3, 122, 122); soft(.4); area([[16, 74], [74, 16], [94, 16], [16, 94]], '#ffffff'); area([[16, 104], [104, 16], [111, 16], [16, 111]], '#ffffff'); soft(1); },
  lamp(a, b) { bg(a); rr(4, 4, 120, 120, 14, b); const q2 = g.createRadialGradient(64, 60, 6, 64, 64, 62); q2.addColorStop(0, '#ffffff'); q2.addColorStop(.55, b); q2.addColorStop(1, a); rr(9, 9, 110, 110, 18, q2); },
  lantern() { bg('#2f364a'); rr(1.5, 1.5, 125, 120, 8, '#454e66'); rr(5, 6, 118, 114, 7, '#363e54'); for (const [x, y, w, h] of [[14, 16, 46, 94], [68, 16, 46, 94]]) { g.clearRect(x, y, w, h); soft(.5); rr(x, y, w, h, 0, '#ffb63d'); soft(1); } g.save(); g.globalCompositeOperation = 'source-atop'; for (const x of [37, 91]) { const q2 = g.createRadialGradient(x, 64, 4, x, 64, 48); q2.addColorStop(0, '#fffbe0'); q2.addColorStop(1, '#ffb03a'); rr(x - 23, 16, 46, 94, 0, q2); } g.restore(); },
  crystal() { bg('#35c9e8'); [[[0, 0], [70, 0], [40, 50], [0, 60]], [[70, 0], [128, 0], [128, 40], [84, 58], [40, 50]], [[0, 60], [40, 50], [54, 98], [18, 128], [0, 128]], [[40, 50], [84, 58], [54, 98]], [[84, 58], [128, 40], [128, 128], [96, 128]], [[54, 98], [84, 58], [96, 128], [18, 128]]].forEach((p, i) => area(p, ['#7deaf9', '#4ed4f0', '#27b4da', '#c2f8ff', '#1f9fca', '#5fdcf3'][i])); },
};
/* Paints one picture. The same words always give the same picture */
Y.paint = (spec, ctx) => { g = ctx; const [name, ...a] = spec.split('|'); seed = 7; for (const c of spec) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619); g.save(); g.clearRect(0, 0, S, S); PAINT[name](...a); g.restore(); };
Y.TS = S;

/* One block as a small picture, for the buttons: seen from the corner, three sides in three shades */
Y.pictures = null;   // (gl.js puts the painted pictures in here: one canvas for each layer)
Y.icon = (ctx, v, cx, cy, size) => {
  const m = MAT[v & 255], s = SHAPES[v >> 8] || SHAPES[0], u = size / 2 / .866, X = [u * .866, u * .5], Z = [-u * .866, u * .5], O = [cx, cy], pt = p => [O[0] + (p[0] / 16 - .5) * X[0] + (p[2] / 16 - .5) * Z[0], O[1] + (p[0] / 16 - .5) * X[1] + (p[2] / 16 - .5) * Z[1] - (p[1] / 16 - .5) * u];
  const see = s.pieces.filter(p => { const n = NORMALS[p.n]; return n[0] + n[1] + n[2] > .1; }).map(p => ({ p, d: p.pts.reduce((a, t) => a + t[0] + t[1] + t[2], 0) / p.pts.length })).sort((a, b) => a.d - b.d);
  for (const { p } of see) {
    const n = NORMALS[p.n], lay = v >> 8 === 64 ? (p.n < 2 ? 0 : 1) : v >> 8 === 65 ? (p.n > 3 ? 0 : 1) : n[1] > .6 ? 0 : n[1] < -.6 ? 2 : 1, ey = [0, -u];
    const ux = Math.abs(n[1]) > .9 ? X : Math.abs(n[0]) > .6 ? [-Z[0], -Z[1]] : X, vy = Math.abs(n[1]) > .9 ? Z : [0, u];
    ctx.save(); ctx.beginPath(); p.pts.forEach((t, i) => { const [a, b] = pt(t); i ? ctx.lineTo(a, b) : ctx.moveTo(a, b); }); ctx.closePath(); ctx.clip();
    const o = pt(Math.abs(n[1]) > .9 ? [0, p.pts[0][1], 0] : Math.abs(n[0]) > .6 ? [16, 16, 16] : [0, 16, 16]);
    ctx.save(); if (m.color !== '#ffffff') { ctx.fillStyle = m.color; ctx.fillRect(cx - size, cy - size, size * 2, size * 2); ctx.globalCompositeOperation = 'multiply'; }
    ctx.transform(ux[0] / S, ux[1] / S, vy[0] / S, vy[1] / S, o[0], o[1]); const im = Y.pictures && Y.pictures[LAY[m.id * 3 + lay]]; if (im) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) ctx.drawImage(im, a * S, b * S); ctx.restore();
    const dark = n[1] > .9 ? 0 : n[1] > .6 ? .06 : n[0] > .6 ? .3 : .15; if (dark && !m.e) { ctx.fillStyle = `rgba(12,18,48,${dark})`; ctx.fillRect(cx - size, cy - size, size * 2, size * 2); }
    ctx.restore();
  }
};
}
