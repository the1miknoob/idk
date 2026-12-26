'use strict';
/* Chunkworks, part 5: the models. A pen draws every one of them in steps, so the page can show it as a picture, put it into your world, or let you build it step by step like a set.
   ✏️ EDIT: add your own: model('id', 'Name', how hard (1 to 4), (p, s) => { s('What this step is'); p.box(x, y, z, width, height, depth, K.red); … }). The front looks to +z */
{
const Y = globalThis.Y, { K, World, Pen, F } = Y, MODELS = Y.MODELS = [], made = {}, model = (id, name, level, f) => MODELS.push({ id, name, level, f });
const shell = (p, x, y, z, w, h, d, m) => { p.box(x, y, z, w, 1, d, m); p.box(x, y + h - 1, z, w, 1, d, m); return p.walls(x, y + 1, z, w, h - 2, d, m); };
const ring = (cx, cy, r, f, n = 90) => { const seen = new Set(); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, x = Math.round(cx + r * Math.cos(a)), y = Math.round(cy + r * Math.sin(a)), k = x + ',' + y; if (!seen.has(k)) { seen.add(k); f(x, y, seen.size); } } };

model('duck', 'Duck', 1, (p, s) => {
  s('The belly'); p.box(1, 0, 1, 3, 1, 4, K.yellow).box(1, 0, 0, 3, 1, 1, K.yellow, F.uzp).box(1, 0, 5, 3, 1, 1, K.yellow, F.uzm);
  s('The body'); p.box(1, 1, 0, 3, 1, 6, K.yellow);
  s('Wings and tail'); p.both(4, () => p.box(0, 1, 1, 1, 1, 3, K.cream, F.hxp)); p.box(1, 2, 0, 3, 1, 1, K.yellow, F.zm);
  s('The head'); p.box(1, 2, 3, 3, 2, 3, K.yellow).box(1, 4, 3, 3, 1, 3, K.yellow, F.hb);
  s('Eyes and beak'); p.both(4, () => p.put(1, 3, 6, K.black, F.szm)); p.box(1, 2, 6, 3, 1, 1, K.orange, F.ht);
});
model('mushroom', 'Mushroom', 1, (p, s) => {
  s('A bit of grass'); p.disc(4, 0, 4, 3.4, K.grass);
  s('The stem'); p.disc(4, 1, 4, 1.2, K.cream, 3);
  s('The hat'); p.disc(4, 4, 4, 3.4, K.red);
  s('More hat'); p.disc(4, 5, 4, 2.9, K.red).disc(4, 6, 4, 1.6, K.red);
  s('White dots'); for (const [x, y, z] of [[7, 4, 5], [5, 4, 7], [1, 4, 4], [3, 4, 1], [6, 5, 6], [2, 5, 6], [6, 5, 2], [4, 6, 5]]) p.put(x, y, z, K.white);
  s('A small one next to it'); p.put(6, 1, 6, K.cream, F.py).put(6, 2, 6, K.orange, F.hb);
});
model('snowman', 'Snowman', 1, (p, s) => {
  s('The big ball'); p.egg(4, 2, 4, 2.9, 2.4, 2.9, K.snow);
  s('The middle ball'); p.egg(4, 5, 4, 2.3, 1.9, 2.3, K.snow);
  s('A warm scarf'); p.disc(4, 7, 4, 2.3, K.red, 1, F.hb); p.put(5, 6, 6, K.red, F.lzm);
  s('The head'); p.egg(4, 8, 4, 1.7, 1.6, 1.7, K.snow);
  s('The hat'); p.disc(4, 10, 4, 1.9, K.black, 1, F.hb); p.box(3, 10, 3, 3, 2, 3, K.black);
  s('Eyes, nose and buttons'); p.both(8, () => p.put(3, 8, 6, K.black, F.szm)); p.put(4, 8, 6, K.orange, F.pz).put(4, 8, 7, K.orange, F.szm); p.put(4, 6, 6, K.black, F.szm).put(4, 5, 7, K.black, F.szm);
  s('Arms'); p.both(8, () => p.put(1, 5, 4, K.trunk, F.px).put(0, 5, 4, K.trunk, F.px).put(0, 6, 4, K.trunk, F.py));
});
model('apple', 'Apple tree', 1, (p, s) => {
  s('Grass'); p.disc(4, 0, 4, 3.4, K.grass);
  s('The trunk'); p.box(4, 1, 4, 1, 5, 1, K.trunk); p.put(5, 1, 4, K.trunk, F.xm).put(3, 1, 4, K.trunk, F.xp).put(4, 1, 5, K.trunk, F.zm);
  s('The leaves'); p.egg(4, 7, 4, 3.4, 2.3, 3.4, K.leaves, (x, y, z) => y < 7 && !(x === 4 && z === 4 && y < 6));
  s('More leaves'); p.egg(4, 7, 4, 3.4, 2.9, 3.4, K.leaves, (x, y) => y > 6);
  s('Apples'); for (const [x, y, z, f] of [[2, 4, 4, F.st], [5, 4, 6, F.st], [6, 4, 3, F.st], [5, 7, 8, F.szm], [3, 8, 8, F.szm], [8, 7, 5, F.sxm], [8, 8, 3, F.sxm], [4, 10, 5, F.sb]]) p.put(x, y, z, K.red, f);
  s('A box to put them in'); p.put(6, 1, 6, K.crate, F.hb).put(2, 1, 6, K.red, F.sb);
});
model('fish', 'Goldfish', 1, (p, s) => {
  s('A stand'); p.box(4, 0, 1, 3, 1, 3, K.bcloth).put(5, 1, 2, K.steel, F.py);
  s('The body'); p.egg(5, 4, 2, 3.4, 2.3, 1.45, x => x === 4 || x === 7 ? K.white : K.orange);
  s('The tail'); p.put(1, 4, 2, K.orange).box(0, 3, 2, 1, 3, 1, K.orange).put(-1, 5, 2, K.orange).put(-1, 6, 2, K.orange, F.xm).put(-1, 3, 2, K.orange).put(-1, 2, 2, K.orange, F.uxm);
  s('Fins'); p.put(4, 7, 2, K.orange, F.xp).put(5, 7, 2, K.orange).put(6, 7, 2, K.orange, F.xm).put(5, 3, 4, K.orange, F.lzm).put(5, 3, 0, K.orange, F.lzp);
  s('Eyes'); p.put(7, 4, 4, K.black, F.szm).put(7, 4, 0, K.black, F.szp).put(9, 4, 2, K.red, F.sxm);
});
model('cat', 'Cat', 2, (p, s) => {
  s('The body'); p.box(0, 0, 0, 5, 2, 4, K.orange).box(1, 0, 3, 3, 2, 1, K.cream);
  s('Paws and tail'); p.both(4, () => p.put(1, 0, 4, K.cream)); p.put(4, 0, -1, K.orange).put(5, 0, -1, K.orange).box(5, 0, 0, 1, 1, 2, K.orange).put(5, 0, 2, K.cream);
  s('The head'); shell(p, 0, 2, 1, 5, 3, 3, K.orange);
  s('Stripes'); p.put(2, 4, 1, K.brown).put(2, 4, 2, K.brown); p.both(4, () => p.put(0, 3, 2, K.brown).put(0, 1, 1, K.brown));
  s('Ears'); p.both(4, () => p.put(0, 5, 2, K.orange, F.xm).put(1, 5, 2, K.pink, F.lb));
  s('The face'); p.both(4, () => p.put(1, 4, 4, K.lime, F.szm)); p.box(1, 2, 4, 3, 1, 1, K.cream, F.hzm).put(2, 3, 4, K.hotpink, F.szm);
});
model('cake', 'Birthday cake', 2, (p, s) => {
  s('A big plate'); p.disc(5, 0, 5, 5.4, K.white, 1, F.ht);
  s('Chocolate cake'); p.disc(5, 1, 5, 4.4, K.brown, 2);
  s('Cream on top'); p.disc(5, 3, 5, 4.4, K.cream); for (const [x, z] of [[5, 9], [3, 8], [8, 7], [9, 4], [7, 1], [1, 6], [2, 2]]) p.put(x, 2, z, K.cream);
  s('The second cake'); p.disc(5, 4, 5, 2.4, K.pink, 2);
  s('Strawberries'); for (const [x, z] of [[5, 9], [8, 8], [9, 5], [8, 2], [5, 1], [2, 2], [1, 5], [2, 8]]) p.put(x, 4, z, K.red, F.sb);
  s('More cream'); p.disc(5, 6, 5, 2.4, K.white);
  s('Candles'); [[3, 5, K.sky], [5, 3, K.lime], [7, 5, K.hotpink], [5, 7, K.yellow], [5, 5, K.violet]].forEach(([x, z, m]) => p.put(x, 7, z, m, F.py).put(x, 8, z, K.olamp, F.sb));
});
model('chest', 'Treasure chest', 2, (p, s) => {
  s('The floor'); p.box(0, 0, 0, 8, 1, 5, K.dplanks);
  s('The walls'); p.walls(0, 1, 0, 8, 2, 5, K.rplanks);
  s('Golden corners'); for (const x of [0, 7]) for (const z of [0, 4]) p.box(x, 0, z, 1, 3, 1, K.gold); p.box(3, 1, 5, 2, 2, 1, K.gold, F.lzm);
  s('Treasure'); p.box(1, 1, 1, 6, 1, 3, K.gold); p.put(1, 2, 1, K.gold, F.sb).put(2, 2, 3, K.crystal, F.tip).put(3, 2, 2, K.gold, F.hb).put(4, 2, 3, K.gold, F.sb).put(5, 2, 2, K.rglass, F.sb).put(6, 2, 3, K.gold, F.hb).put(6, 2, 1, K.crystal, F.tip).put(4, 2, 1, K.gold, F.tip).put(2, 2, 1, K.gglass, F.sb);
  s('The open lid'); p.box(0, 3, -1, 8, 3, 1, K.rplanks); p.box(0, 2, -1, 8, 1, 1, K.dplanks, F.uzp); p.box(0, 5, 0, 8, 1, 1, K.rplanks, F.uzm);
  s('Gold on the lid'); for (const x of [0, 7]) p.box(x, 3, -1, 1, 3, 1, K.gold); p.box(3, 3, 0, 2, 1, 1, K.gold, F.lzm);
});
model('arcade', 'Arcade machine', 2, (p, s) => {
  s('The bottom'); shell(p, 0, 0, 0, 5, 3, 4, K.violet); p.box(1, 0, 4, 3, 1, 1, K.dsteel, F.lzm);
  s('Joystick and buttons'); p.box(0, 3, 0, 5, 1, 5, K.black); p.put(1, 4, 4, K.red, F.py).put(3, 4, 4, K.yellow, F.sb).put(2, 4, 4, K.lime, F.lb); p.box(0, 2, 4, 5, 1, 1, K.violet, F.uzm);
  s('Two sides'); p.both(4, () => { p.box(0, 4, 0, 1, 4, 3, K.violet); p.box(0, 4, 3, 1, 1, 1, K.violet, F.zm); });
  s('The screen'); p.box(1, 4, 0, 3, 4, 1, K.violet).box(1, 4, 1, 3, 3, 1, K.panel).box(1, 7, 1, 3, 1, 1, K.black);
  s('The top'); p.box(0, 8, 0, 5, 1, 4, K.hotpink).box(0, 9, 0, 5, 1, 3, K.hotpink, F.hb);
  s('Lights'); p.box(0, 8, 4, 5, 1, 1, K.wlamp, F.lzm); p.both(4, () => p.put(0, 7, 3, K.plamp, F.szm)); p.put(2, 10, 1, K.yellow, F.sb);
});
model('robot', 'Robot', 2, (p, s) => {
  s('Feet'); p.both(7, () => p.box(1, 0, 1, 2, 1, 3, K.dsteel).box(1, 0, 4, 2, 1, 1, K.dsteel, F.zm));
  s('Legs'); p.both(7, () => p.box(1, 1, 1, 2, 2, 2, K.steel));
  s('The body'); shell(p, 1, 3, 0, 6, 4, 4, K.sky);
  s('A screen on the belly'); p.box(2, 4, 4, 4, 2, 1, K.panel, F.lzm).put(2, 3, 4, K.yellow, F.lzm).put(5, 3, 4, K.red, F.lzm);
  s('Arms'); p.both(7, () => p.box(0, 6, 1, 1, 1, 2, K.dsteel).box(0, 4, 1, 1, 2, 2, K.steel).box(0, 3, 1, 1, 1, 2, K.yellow));
  s('The head'); p.box(3, 7, 1, 2, 1, 2, K.dsteel); shell(p, 2, 8, 0, 4, 3, 4, K.sky);
  s('The face'); p.both(7, () => p.put(2, 9, 4, K.clamp, F.szm).put(1, 9, 1, K.yellow, F.ox)); p.box(3, 8, 4, 2, 1, 1, K.dsteel, F.lzm);
  s('Antenna'); p.put(3, 11, 1, K.dsteel, F.py).put(3, 12, 1, K.rlamp, F.sb);
});
model('car', 'Little car', 1, (p, s) => {
  s('The wheels'); for (const x of [0, 4]) for (const z of [1, 6]) p.put(x, 0, z, K.tire, F.ox);
  s('The bottom'); p.box(1, 0, 0, 3, 1, 8, K.dgray, F.ht);
  s('The body'); p.box(0, 1, 0, 5, 1, 8, K.red);
  s('Lights'); p.put(0, 1, 7, K.wlamp).put(4, 1, 7, K.wlamp).put(0, 1, 0, K.rlamp).put(4, 1, 0, K.rlamp).box(1, 1, 8, 3, 1, 1, K.chrome, F.lzm);
  s('Seats and front'); p.box(1, 2, 2, 1, 1, 1, K.tan, F.hb).box(3, 2, 2, 1, 1, 1, K.tan, F.hb).box(0, 2, 6, 5, 1, 2, K.red, F.lb).put(3, 2, 4, K.black, F.szm);
  s('Windows'); p.box(0, 2, 5, 5, 1, 1, K.bglass, F.zm).box(0, 2, 0, 5, 1, 1, K.bglass, F.zp); p.both(4, () => p.box(0, 2, 1, 1, 1, 4, K.bglass));
  s('The roof'); p.box(0, 3, 1, 5, 1, 4, K.red, F.lb).put(2, 3, 2, K.red);
});
model('rocket', 'Rocket', 2, (p, s) => {
  s('The launch pad'); p.disc(4, 0, 4, 4.6, K.concrete); for (const [x, z] of [[1, 1], [7, 1], [1, 7], [7, 7]]) p.put(x, 0, z, K.hazard);
  s('The engine'); p.disc(4, 1, 4, 1.1, K.dsteel); p.both(8, () => p.put(3, 1, 3, K.olamp, F.sb).put(3, 1, 5, K.olamp, F.sb));
  s('The body'); p.disc(4, 2, 4, 2.3, K.white, 3);
  s('Higher'); p.disc(4, 5, 4, 2.3, K.red).disc(4, 6, 4, 2.3, K.white, 3).disc(4, 9, 4, 2.3, K.red);
  s('A window'); p.box(3, 7, 6, 3, 1, 1, K.bglass).put(4, 5, 7, K.yellow, F.lzm);
  s('Fins'); p.both(8, () => p.put(1, 2, 4, K.red).put(1, 1, 4, K.red).put(0, 1, 4, K.red, F.xp).put(1, 3, 4, K.red, F.xp)); p.put(4, 2, 7, K.red).put(4, 1, 7, K.red).put(4, 1, 8, K.red, F.zm).put(4, 3, 7, K.red, F.zm).put(4, 2, 1, K.red).put(4, 1, 1, K.red).put(4, 1, 0, K.red, F.zp).put(4, 3, 1, K.red, F.zp);
  s('The nose'); p.disc(4, 10, 4, 1.6, K.white, 2).disc(4, 12, 4, 1.1, K.red).put(4, 13, 4, K.red, F.tip);
});
model('boat', 'Sailing boat', 2, (p, s) => {
  s('The bottom'); p.box(1, 0, 0, 7, 1, 3, K.dplanks).box(0, 0, 0, 1, 1, 3, K.dplanks, F.uxp).box(8, 0, 0, 1, 1, 3, K.dplanks, F.uxm);
  s('The sides'); p.walls(0, 1, 0, 9, 1, 3, K.red).put(9, 1, 1, K.red, F.uxm); p.box(1, 1, 1, 7, 1, 1, K.planks, F.lb).box(2, 1, 1, 1, 1, 1, K.planks, F.hb);
  s('The mast'); p.box(4, 1, 1, 1, 9, 1, K.planks, F.py);
  s('The big sail'); [3, 3, 3, 2, 2, 1, 1].forEach((n, k) => p.box(4 - n, 3 + k, 1, n, 1, 1, K.white, F.lzp));
  s('The small sail'); [4, 3, 3, 2, 1].forEach((n, k) => p.box(5, 2 + k, 1, n, 1, 1, K.rcloth, F.lzp));
  s('A flag'); p.box(2, 10, 1, 2, 1, 1, K.yellow, F.lzp).put(4, 10, 1, K.planks, F.py).put(0, 2, 1, K.lantern, F.sb);
});
model('ufo', 'Flying saucer', 2, (p, s) => {
  s('The stand'); p.disc(6, 0, 6, 2.3, K.dsteel).box(6, 1, 6, 1, 2, 1, K.gglass);
  s('The bottom'); p.disc(6, 3, 6, 2.6, K.dsteel).put(6, 3, 6, K.glamp);
  s('The big ring'); p.disc(6, 4, 6, 5.3, K.steel);
  s('Lights all around'); [[11, 6], [10, 9], [6, 11], [3, 10], [1, 6], [2, 3], [6, 1], [9, 2]].forEach(([x, z], i) => p.put(x, 4, z, i % 2 ? K.plamp : K.glamp));
  s('The upper ring'); p.disc(6, 5, 6, 3.6, K.lgray).disc(6, 5, 6, 1.8, K.dsteel);
  s('A pilot'); p.put(6, 6, 6, K.lime, F.oy).put(6, 7, 6, K.lime).put(6, 7, 7, K.black, F.lzm);
  s('The glass dome'); p.egg(6, 6, 6, 2.6, 3.2, 2.6, K.bglass, (x, y, z) => y > 5 && Math.hypot((x - 6) / 1.6, (y - 6) / 2.2, (z - 6) / 1.6) > 1);
});
model('house', 'Little house', 2, (p, s) => {
  s('The floor'); p.box(0, 0, 0, 7, 1, 6, K.sbricks).box(1, 0, 1, 5, 1, 4, K.planks);
  s('Four corners'); for (const x of [0, 6]) for (const z of [0, 5]) p.box(x, 1, z, 1, 3, 1, K.trunk);
  s('The walls'); p.walls(0, 1, 0, 7, 3, 6, K.plaster); for (const x of [0, 6]) for (const z of [0, 5]) p.box(x, 1, z, 1, 3, 1, K.trunk);
  s('Door and windows'); p.box(3, 1, 5, 1, 2, 1, K.dplanks).box(1, 2, 5, 1, 1, 1, K.wwindow).box(5, 2, 5, 1, 1, 1, K.wwindow); for (const x of [0, 6]) p.box(x, 2, 2, 1, 1, 2, K.wwindow); p.box(3, 2, 0, 1, 1, 1, K.wwindow);
  s('Under the roof'); for (const x of [0, 6]) for (let k = 0; k < 3; k++) p.box(x, 4 + k, k, 1, 1, 6 - 2 * k, K.timber);
  s('The roof'); for (const [a, b, c, v] of Y.roofCells(0, 4, -1, 7, 8, 'z', true)) p.put(a, b, c, K.roof, v);
  s('The chimney'); p.box(5, 6, 1, 1, 3, 1, K.bricks).put(5, 9, 1, K.dgray, F.hb);
  s('In front of it'); p.put(3, 0, 6, K.sbricks, F.hb).put(3, 0, 7, K.pebbles, F.lb).put(1, 0, 6, K.leaves).put(5, 0, 6, K.leaves).put(1, 1, 6, K.pink, F.sb).put(5, 1, 6, K.yellow, F.sb).put(4, 3, 6, K.lantern, F.szm);
});
model('dino', 'Long-necked dino', 2, (p, s) => {
  s('Four legs'); for (const x of [4, 8]) for (const z of [0, 4]) p.box(x, 0, z, 2, 3, 1, K.green).box(x, 0, z, 2, 1, 1, K.dgreen);
  s('The belly'); p.box(4, 2, 1, 6, 1, 3, K.lime);
  s('The body'); p.box(3, 3, 0, 8, 2, 5, K.green).box(4, 5, 1, 6, 1, 3, K.green);
  s('The tail'); p.box(1, 3, 1, 2, 2, 3, K.green).box(-1, 3, 2, 2, 1, 1, K.green).box(-3, 2, 2, 2, 1, 1, K.green).put(-1, 2, 2, K.green, F.uxp).put(-4, 2, 2, K.green, F.xp).put(-1, 4, 2, K.green, F.xp);
  s('The neck'); p.box(10, 5, 1, 2, 1, 3, K.green).box(11, 4, 1, 1, 1, 3, K.green).box(11, 6, 1, 2, 2, 3, K.green).box(11, 8, 1, 2, 3, 3, K.green);
  s('The head'); p.box(11, 11, 1, 3, 2, 3, K.green).box(14, 11, 1, 2, 1, 3, K.green).box(14, 12, 1, 1, 1, 3, K.green, F.xm);
  s('Eyes and spots'); for (const [z, f, g] of [[4, F.szm, F.lzm], [0, F.szp, F.lzp]]) p.put(13, 12, z, K.black, f); for (const z of [-1, 5]) for (const [x, y] of [[4, 4], [6, 3], [8, 4], [10, 3]]) p.put(x, y, z, K.lime, z < 0 ? F.lzp : F.lzm); p.put(5, 6, 2, K.lime, F.lb).put(8, 6, 2, K.lime, F.lb);
});
model('train', 'Steam train', 3, (p, s) => {
  s('The rails'); for (let x = -1; x < 13; x += 2) p.box(x, 0, -1, 1, 1, 7, K.dplanks, F.hb); for (const z of [0, 4]) p.box(-1, 0, z, 14, 1, 1, K.dsteel, F.hb);
  s('The wheels'); for (const z of [0, 4]) for (const x of [1, 3, 5, 9]) p.put(x, 1, z, K.red, F.oz); p.box(0, 1, 1, 11, 1, 3, K.black);
  s('The floor'); p.box(-1, 2, 0, 12, 1, 5, K.dgray);
  s('The boiler'); p.box(3, 3, 1, 7, 3, 3, K.dgreen); for (const x of [4, 7]) p.box(x, 3, 1, 1, 3, 3, K.gold);
  s('The front'); p.box(10, 3, 1, 1, 3, 3, K.black).put(11, 4, 2, K.wlamp, F.sxm).box(11, 2, 1, 1, 1, 3, K.red).box(11, 1, 0, 1, 1, 5, K.red, F.xm);
  s('Chimney and bell'); p.box(9, 6, 2, 1, 2, 1, K.black, F.oy).put(9, 8, 2, K.dgray, F.hb).put(6, 6, 2, K.gold, F.hb).put(5, 6, 2, K.dgreen, F.oy);
  s('The cab'); p.walls(-1, 3, 0, 4, 1, 5, K.red); for (const x of [-1, 2]) for (const z of [0, 4]) p.box(x, 4, z, 1, 2, 1, K.red); p.box(2, 4, 1, 1, 2, 3, K.window);
  s('The roof'); p.box(-2, 6, -1, 6, 1, 7, K.dgray, F.hb);
  s('Steam'); p.put(8, 9, 2, K.white, F.st).put(7, 10, 2, K.white).put(6, 11, 2, K.white).put(6, 11, 3, K.white, F.hb).put(5, 12, 2, K.white, F.sb);
});
model('heli', 'Helicopter', 2, (p, s) => {
  s('The skids'); for (const z of [0, 4]) { p.box(1, 0, z, 6, 1, 1, K.dsteel, F.px); for (const x of [2, 5]) p.put(x, 1, z, K.dsteel, F.py); }
  s('The floor'); p.box(1, 2, 0, 6, 1, 5, K.navy).box(7, 2, 1, 1, 1, 3, K.navy, F.uxm);
  s('The cabin'); p.box(1, 3, 0, 1, 3, 5, K.yellow).box(2, 3, 0, 2, 3, 1, K.yellow).box(2, 3, 4, 2, 3, 1, K.yellow).put(5, 3, 1, K.dgray, F.hb).put(5, 3, 3, K.dgray, F.hb);
  s('Windows'); for (const z of [0, 4]) p.box(4, 3, z, 3, 2, 1, K.bglass).box(4, 5, z, 3, 1, 1, K.yellow); p.box(7, 3, 1, 1, 1, 3, K.bglass).box(7, 4, 1, 1, 1, 3, K.bglass, F.xm).box(6, 4, 1, 1, 1, 3, K.bglass);
  s('The roof'); p.box(1, 5, 1, 6, 1, 3, K.yellow).box(2, 6, 1, 3, 1, 3, K.navy, F.hb);
  s('The tail'); p.box(-4, 4, 2, 5, 1, 1, K.yellow).put(0, 3, 2, K.yellow, F.uxp).box(-5, 4, 2, 1, 3, 1, K.yellow).put(-4, 5, 2, K.yellow, F.xm).put(-5, 6, 3, K.dsteel, F.lzm).put(-5, 5, 3, K.dsteel, F.lzm).put(-5, 7, 2, K.rlamp, F.sb);
  s('The big rotor'); p.put(3, 6, 2, K.dsteel).put(3, 7, 2, K.dsteel); p.box(-2, 7, 2, 5, 1, 1, K.dgray, F.px).box(4, 7, 2, 5, 1, 1, K.dgray, F.px).box(3, 7, -3, 1, 1, 5, K.dgray, F.pz).box(3, 7, 3, 1, 1, 5, K.dgray, F.pz);
});
model('tank', 'Tank', 3, (p, s) => {
  s('The tracks'); p.both(8, () => p.box(0, 0, 1, 2, 1, 9, K.track).box(0, 1, 0, 2, 1, 11, K.track).box(0, 0, 0, 2, 1, 1, K.track, F.uzp).box(0, 0, 10, 2, 1, 1, K.track, F.uzm));
  s('The wheels'); p.both(8, () => { for (const z of [2, 4, 6, 8]) p.put(-1, 0, z, K.dsteel, F.lxp); });
  s('The middle'); p.box(2, 1, 0, 5, 1, 11, K.camo).box(2, 0, 1, 5, 1, 9, K.dgray, F.ht);
  s('The top'); p.box(0, 2, 0, 9, 1, 9, K.camo).box(0, 2, 9, 9, 1, 2, K.camo, F.hb).box(2, 2, 9, 5, 1, 2, K.camo, F.zm); p.box(2, 2, 9, 5, 1, 1, K.camo);
  s('The turret'); p.box(2, 3, 1, 5, 2, 5, K.camo).box(2, 3, 6, 5, 1, 1, K.camo).box(2, 4, 6, 5, 1, 1, K.camo, F.zm); p.both(8, () => p.box(1, 3, 1, 1, 1, 5, K.camo).box(1, 4, 1, 1, 1, 5, K.camo, F.xp));
  s('The gun'); p.box(4, 3, 7, 1, 1, 6, K.dsteel, F.oz).put(4, 3, 7, K.camo).put(4, 3, 13, K.black, F.oz);
  s('Hatch, lamps, antenna'); p.box(3, 5, 2, 2, 1, 2, K.dsteel, F.hb).put(6, 5, 1, K.dsteel, F.py).put(6, 6, 1, K.dsteel, F.py).put(5, 5, 4, K.dsteel, F.pz); p.both(8, () => p.put(1, 3, 9, K.lamp, F.sb).put(0, 3, 1, K.crate, F.hb));
});
model('glider', 'Star glider', 3, (p, s) => {
  s('Landing legs'); p.put(5, 0, 9, K.dsteel, F.py); p.both(10, () => p.put(3, 0, 2, K.dsteel, F.py));
  s('The hull'); p.box(4, 1, 0, 3, 1, 11, K.white).box(4, 1, 11, 3, 1, 2, K.white, F.hb).box(4, 1, 13, 3, 1, 1, K.white, F.zm).box(4, 2, 1, 3, 1, 5, K.white);
  s('The cockpit'); p.box(4, 2, 6, 3, 1, 3, K.dgray, F.hb).box(4, 2, 9, 3, 1, 1, K.vglass, F.zm).box(4, 2, 8, 3, 1, 1, K.vglass).box(4, 3, 6, 3, 1, 2, K.vglass).box(4, 3, 8, 3, 1, 1, K.vglass, F.zm).box(4, 3, 5, 3, 1, 1, K.white, F.zp);
  s('The wings'); p.both(10, () => { [8, 7, 5, 4, 2].forEach((n, k) => p.box(3 - k, 1, 0, 1, 1, n, k === 1 ? K.blue : K.white).put(3 - k, 1, n, k === 1 ? K.blue : K.white, F.zm)); });
  s('The engines'); p.both(10, () => p.box(3, 2, 0, 1, 1, 4, K.steel, F.oz).put(3, 2, -1, K.clamp, F.szp).put(1, 2, 0, K.steel, F.oz).put(1, 2, 1, K.steel, F.oz).put(1, 2, -1, K.clamp, F.szp)); p.box(4, 1, -1, 3, 1, 1, K.clamp, F.lzp);
  s('The fins'); p.both(10, () => p.put(-1, 2, 0, K.blue).put(-1, 2, 1, K.blue, F.zm).put(-1, 3, 0, K.blue, F.zm).put(-1, 1, 2, K.rlamp, F.szm)); p.box(5, 3, 1, 1, 1, 2, K.blue).put(5, 3, 3, K.blue, F.zm).put(5, 4, 1, K.blue, F.zm);
});
model('light', 'Lighthouse', 3, (p, s) => {
  s('Rocks in the sea'); p.egg(6, 0, 6, 6.2, 2.4, 6.2, (x, y, z) => (x * 7 + z * 5 + y * 3) % 4 ? K.stone : K.rock);
  s('The first stripe'); p.disc(6, 2, 6, 3.3, K.white, 3);
  s('Red and white'); p.disc(6, 5, 6, 3, K.red, 3).disc(6, 8, 6, 2.6, K.white, 3);
  s('Higher'); p.disc(6, 11, 6, 2.3, K.red, 3);
  s('Door and windows'); p.box(6, 2, 9, 1, 2, 1, K.dplanks).put(6, 1, 11, K.sbricks, F.stzm).put(6, 6, 9, K.wwindow).put(8, 9, 6, K.wwindow).put(6, 12, 8, K.wwindow).put(7, 3, 10, K.lantern, F.szm);
  s('The balcony'); p.disc(6, 14, 6, 3.6, K.dplanks); ring(6, 6, 3.4, (x, z) => p.put(x, 15, z, K.white, F.py));
  s('The big lamp'); p.box(6, 15, 6, 1, 2, 1, K.lamp); for (let a = 5; a < 8; a++) for (let c = 5; c < 8; c++) if (a !== 6 || c !== 6) p.box(a, 15, c, 1, 2, 1, (a - 6) * (c - 6) ? K.red : K.glass, (a - 6) * (c - 6) ? F.py : 0);
  s('The roof'); p.roof(4, 17, 4, 5, 5, K.red, '', K.red);
});
model('bridge', 'Stone bridge', 3, (p, s) => {
  s('The river'); p.box(0, 0, 0, 19, 1, 7, K.sand).box(4, 0, 0, 11, 1, 7, K.water).box(0, 0, 0, 3, 1, 7, K.grass).box(16, 0, 0, 3, 1, 7, K.grass);
  const top = x => Math.round(1 + 4.3 * Math.sqrt(Math.max(0, 1 - ((x - 9) / 9.4) ** 2))), low = x => Math.abs(x - 9) < 6 ? Math.floor(4.2 * Math.sqrt(1 - ((x - 9) / 6.2) ** 2)) : 0;
  s('Both ends'); for (let x = 0; x < 19; x++) if (Math.abs(x - 9) > 5) p.box(x, 1, 1, 1, Math.max(0, top(x) - 1), 5, K.sbricks);
  s('The arch'); for (let x = 4; x < 15; x++) if (Math.abs(x - 9) < 6) p.box(x, low(x) + 1, 1, 1, Math.max(1, top(x) - low(x) - 1), 5, K.sbricks);
  s('The way across'); for (let x = 0; x < 19; x++) { const h = top(x), l = top(x - 1), r = top(x + 1); p.box(x, h, 2, 1, 1, 3, K.pebbles, h > l && x < 9 ? F.stx : h > r && x > 9 ? F.stxm : 0); }
  s('Two little walls'); for (const z of [1, 5]) for (let x = 0; x < 19; x++) p.box(x, top(x), z, 1, 2, 1, K.sbricks).put(x, top(x) + 1, z, K.sbricks, F.hb);
  s('Lamps'); for (const z of [1, 5]) for (const x of [2, 9, 16]) p.put(x, top(x) + 1, z, K.sbricks).put(x, top(x) + 2, z, K.dsteel, F.py).put(x, top(x) + 3, z, K.lantern, F.sb);
  s('Bushes and reeds'); p.put(1, 1, 0, K.leaves).put(17, 1, 6, K.leaves).put(0, 1, 6, K.blossom).put(18, 1, 0, K.blossom); for (const [x, z] of [[3, 6], [15, 0], [3, 0]]) p.box(x, 1, z, 1, 2, 1, K.green, F.py);
});
model('dragon', 'Dragon', 4, (p, s) => {
  const R = K.red, D = K.dred, G = K.yellow;
  s('Feet'); p.both(12, () => p.box(3, 0, 3, 2, 1, 4, R).put(3, 0, 7, K.cream, F.sb).put(4, 0, 7, K.cream, F.sb).box(3, 1, 3, 2, 2, 3, R));
  s('The body'); p.egg(6, 4, 4, 2.9, 3.3, 3.2, (x, y, z) => z > 5 && Math.abs(x - 6) < 2 ? G : R);
  s('The tail'); p.box(5, 1, 0, 3, 2, 2, R).box(5, 1, -2, 3, 1, 2, R).box(6, 0, -5, 2, 1, 4, R).box(7, 0, -6, 3, 1, 1, R).put(10, 0, -6, D).put(10, 1, -6, D, F.tip).put(11, 0, -6, D, F.xm);
  s('The neck'); p.box(5, 7, 4, 3, 2, 3, R).box(5, 7, 7, 3, 1, 1, G, F.hzm).box(5, 9, 5, 3, 2, 3, R).box(5, 9, 8, 3, 1, 1, G, F.hzm);
  s('The head'); p.box(4, 11, 5, 5, 2, 4, R).box(5, 11, 9, 3, 1, 3, R).box(5, 12, 9, 3, 1, 1, R, F.zm).box(5, 10, 9, 3, 1, 2, G, F.ht);
  s('Face and horns'); p.both(12, () => p.put(4, 12, 9, K.lime, F.szm).put(5, 12, 11, D, F.sb).put(4, 13, 5, K.cream).put(4, 14, 4, K.cream, F.tip).put(4, 13, 4, K.cream, F.uzp).put(5, 10, 11, K.white, F.st));
  s('Fire'); p.box(5, 11, 12, 3, 1, 1, K.olamp).put(6, 11, 13, K.lava).put(5, 11, 13, K.olamp, F.hzm).put(7, 11, 13, K.olamp, F.hzm).put(6, 11, 14, K.olamp, F.szm);
  s('Spikes on the back'); for (const [y, z] of [[13, 6], [11, 4], [9, 3], [8, 2]]) p.put(6, y, z, D, F.tip); p.put(6, 3, 0, D, F.tip).put(6, 2, -2, D, F.tip).put(7, 1, -4, D, F.tip);
  s('The bones of the wings'); p.both(12, () => p.put(3, 5, 4, D).put(3, 6, 4, D).line([2, 6, 4], [-3, 11, 4], D).line([-3, 11, 4], [-8, 9, 4], D).put(-3, 12, 4, K.cream, F.tip));
  s('The wings'); p.both(12, () => { [[2, 5, 5], [1, 5, 6], [0, 4, 7], [-1, 3, 8], [-2, 4, 9], [-3, 3, 10], [-4, 4, 10], [-5, 5, 9], [-6, 4, 9], [-7, 6, 8]].forEach(([x, a, b]) => { for (let y = a; y <= b; y++) if (!p.get(x, y, 4)) p.put(x, y, 4, K.orange, F.hzm); }); });
});
model('wheel', 'Big wheel', 4, (p, s) => {
  const X = 13, H = 14, C = [K.red, K.orange, K.yellow, K.lime, K.teal, K.blue, K.violet, K.hotpink];
  s('The ground'); p.box(4, 0, 0, 19, 1, 9, K.concrete).box(4, 0, 0, 19, 1, 1, K.tiles).box(4, 0, 8, 19, 1, 1, K.tiles);
  s('Four legs'); for (const z of [2, 6]) p.line([7, 1, z], [X, H, z], K.dsteel).line([19, 1, z], [X, H, z], K.dsteel);
  s('The middle'); p.box(X, H, 2, 1, 1, 5, K.yellow); p.box(X - 1, H - 1, 4, 3, 3, 1, K.yellow);
  s('The spokes'); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4 + Math.PI / 8, x = Math.round(10 * Math.cos(a)), y = Math.round(10 * Math.sin(a)); p.line([X - x, H - y, 4], [X + x, H + y, 4], K.white, F.hzm); } p.box(X - 1, H - 1, 4, 3, 3, 1, K.yellow);
  s('The ring'); ring(X, H, 10, (x, y) => p.put(x, y, 4, K.white));
  s('Lights'); ring(X, H, 10, (x, y, n) => { if (n % 4 === 2) p.put(x, y, 4, K.lamp); });
  s('Eight cabins'); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8, x = Math.round(X + 10 * Math.cos(a)), y = Math.round(H + 10 * Math.sin(a)); p.box(x - 1, y - 3, 3, 3, 1, 3, C[i]).box(x - 1, y - 2, 3, 3, 1, 3, K.glass).box(x, y - 2, 4, 1, 1, 1, K.tan, F.sb).box(x - 1, y - 1, 3, 3, 1, 3, C[i], F.hb).put(x, y - 1, 4, C[i]); }
  s('The ticket house'); p.box(20, 1, 6, 2, 2, 2, K.sky).put(20, 2, 8, K.wwindow, F.lzm).put(21, 2, 8, K.wwindow, F.lzm).roof(19, 3, 5, 4, 4, K.red, '', K.red);
});
model('treehouse', 'Tree house', 4, (p, s) => {
  s('The big trunk'); p.disc(8, 0, 8, 7.4, K.grass).disc(8, 1, 8, 1.9, K.trunk, 8); for (const [x, z, f] of [[5, 8, F.xp], [11, 8, F.xm], [8, 11, F.zm], [8, 5, F.zp]]) p.put(x, 1, z, K.trunk, f);
  s('Beams'); p.box(3, 8, 8, 11, 1, 1, K.trunk, F.ax).box(8, 8, 3, 1, 1, 11, K.trunk, F.az); p.box(7, 1, 7, 3, 8, 3, K.trunk);
  s('The floor'); p.box(3, 9, 3, 11, 1, 11, K.planks);
  s('A fence'); for (let i = 3; i < 14; i++) for (const [x, z] of [[i, 3], [i, 13], [3, i], [13, i]]) if (!(z === 13 && x > 11)) p.put(x, 10, z, K.dplanks, (i % 2 ? F.py : z === x ? F.py : x === i ? F.px : F.pz));
  s('The hut'); p.walls(5, 10, 5, 7, 3, 6, K.lplanks); for (const x of [5, 11]) for (const z of [5, 10]) p.box(x, 10, z, 1, 3, 1, K.trunk); p.box(7, 10, 10, 1, 2, 1, 0).put(9, 11, 10, K.wwindow).put(10, 11, 10, K.wwindow).box(11, 11, 7, 1, 1, 2, K.wwindow).box(5, 11, 7, 1, 1, 2, K.wwindow);
  s('A roof of straw'); p.roof(4, 13, 4, 9, 8, K.straw, '');
  s('A ladder'); for (let y = 0; y < 9; y++) p.put(12, y + 1, 14, K.dplanks, y % 2 ? F.lzm : F.hzm); p.put(12, 9, 14, K.planks);
  s('Branches and leaves'); p.box(8, 13, 8, 1, 7, 1, K.trunk); p.egg(8, 20, 8, 6.4, 3.6, 6.4, K.leaves, (x, y, z) => (x * 13 + y * 7 + z * 11) % 9 > 0 || Math.hypot(x - 8, z - 8) < 4); p.egg(2, 15, 3, 2.4, 1.9, 2.4, K.leaves).egg(14, 16, 2, 2.6, 2, 2.6, K.leaves).line([5, 12, 5], [3, 14, 4], K.trunk).line([11, 13, 5], [13, 15, 3], K.trunk);
  s('Lanterns'); p.put(6, 12, 11, K.lantern, F.szm).put(8, 12, 11, K.lantern, F.szm).put(13, 11, 13, K.lantern, F.sb).put(3, 11, 13, K.lantern, F.sb).put(3, 8, 3, K.lantern, F.st).put(4, 1, 12, K.pink, F.sb).put(12, 1, 4, K.yellow, F.sb).put(3, 1, 9, K.leaves);
});
model('station', 'Space station', 4, (p, s) => {
  const tube = (x, n, m) => { for (let a = x; a < x + n; a++) { p.box(a, 5, 10, 1, 3, 1, m).box(a, 5, 12, 1, 3, 1, m).put(a, 5, 11, m).put(a, 7, 11, m); } };
  s('A stand'); p.disc(11, 0, 11, 3.4, K.dsteel).box(11, 1, 11, 1, 3, 1, K.steel);
  s('The middle'); shell(p, 9, 4, 9, 5, 5, 5, K.lgray); p.box(10, 5, 14, 3, 2, 1, K.bglass, F.lzm);
  s('The long tubes'); tube(3, 6, K.white); tube(14, 6, K.white);
  s('Rings and windows'); for (const x of [3, 8, 14, 19]) p.box(x, 4, 10, 1, 1, 3, K.dsteel, F.ht).box(x, 8, 10, 1, 1, 3, K.dsteel, F.hb).box(x, 5, 9, 1, 3, 1, K.dsteel, F.hzp).box(x, 5, 13, 1, 3, 1, K.dsteel, F.hzm); for (const x of [5, 6, 16, 17]) p.put(x, 6, 12, K.bglass).put(x, 7, 11, K.bglass);
  s('Both ends'); p.box(2, 5, 10, 1, 3, 3, K.dsteel).box(20, 5, 10, 1, 3, 3, K.dsteel).put(1, 6, 11, K.clamp, F.sxp); 
  s('Arms for the sun panels'); for (const x of [5, 17]) p.box(x, 6, 3, 1, 1, 7, K.dsteel, F.pz).box(x, 6, 13, 1, 1, 7, K.dsteel, F.pz);
  s('Sun panels'); for (const x of [5, 17]) for (const z of [1, 15]) { p.box(x - 2, 6, z, 2, 1, 7, K.solar, F.lb).box(x + 1, 6, z, 2, 1, 7, K.solar, F.lb); p.box(x, 6, z, 1, 1, 7, K.dsteel, F.pz); }
  s('A small ship docks'); p.box(21, 5, 10, 2, 3, 3, K.white).box(23, 5, 10, 1, 3, 3, K.gold).put(24, 6, 11, K.dsteel, F.ox).box(22, 6, 13, 1, 1, 1, K.vglass, F.lzm);
  s('Dish and antennas'); p.put(11, 9, 11, K.dsteel, F.py).put(11, 10, 11, K.dsteel, F.py).disc(11, 11, 11, 1.6, K.white, 1, F.lb).put(11, 11, 11, K.dsteel, F.py).put(11, 12, 11, K.rlamp, F.sb).put(9, 9, 9, K.dsteel, F.py).put(9, 10, 9, K.dsteel, F.py).put(13, 9, 13, K.glamp, F.sb).put(6, 8, 11, K.steel, F.hb).put(16, 8, 11, K.copper, F.hb);
});
model('ship', 'Old sailing ship', 4, (p, s) => {
  const half = x => x < 3 ? 2 : x < 18 ? 3 : x < 21 ? 2 : x < 23 ? 1 : 0;
  s('The bottom'); for (let x = 1; x < 22; x++) p.box(x, 0, 5 - Math.max(0, half(x) - 1), 1, 1, Math.max(0, half(x) - 1) * 2 + 1, K.dbricks && K.dplanks);
  s('The sides'); for (let y = 1; y < 4; y++) for (let x = 0; x < 22 + y; x++) { const h = half(Math.max(0, x - y + 1)); p.put(x, y, 5 - h, y === 2 ? K.cream : K.rplanks).put(x, y, 5 + h, y === 2 ? K.cream : K.rplanks); } p.box(0, 1, 3, 1, 3, 5, K.rplanks);
  s('The deck'); for (let x = 1; x < 23; x++) { const h = half(Math.max(0, x - 2)) - 1; if (h >= 0) p.box(x, 3, 5 - h, 1, 1, h * 2 + 1, K.planks); }
  s('The cabin'); p.walls(0, 4, 2, 6, 2, 7, K.rplanks).box(5, 4, 5, 1, 2, 1, K.dplanks); for (const z of [2, 8]) p.put(2, 5, z, K.wwindow).put(3, 5, z, K.wwindow); for (const z of [4, 6]) p.put(0, 5, z, K.wwindow); p.box(0, 6, 2, 6, 1, 7, K.planks);
  s('Rails'); for (let x = 6; x < 24; x++) { const h = half(Math.max(0, x - 2)); p.put(x, 4, 5 - h, K.dplanks, F.hb).put(x, 4, 5 + h, K.dplanks, F.hb); } for (const z of [2, 8]) p.box(0, 7, z, 6, 1, 1, K.dplanks, F.px); p.box(0, 7, 3, 1, 1, 5, K.dplanks, F.pz);
  s('Three masts'); p.box(9, 4, 5, 1, 14, 1, K.trunk, F.oy).box(16, 4, 5, 1, 12, 1, K.trunk, F.oy).box(3, 7, 5, 1, 7, 1, K.trunk, F.oy); p.line([23, 4, 5], [28, 7, 5], K.trunk, F.px);
  s('Beams'); for (const [x, y, w] of [[9, 9, 4], [9, 14, 3], [16, 8, 4], [16, 13, 3], [3, 11, 3]]) p.box(x, y, 5 - w, 1, 1, w * 2 + 1, K.dplanks, F.pz);
  s('Sails'); const sail = (x, y, w, h, m) => { for (let k = 0; k < h; k++) for (let c = -w; c <= w; c++) p.put(x + 1, y + k, 5 + c, m ? (c & 1 ? K.red : K.white) : K.white, F.lxm); }; sail(9, 10, 3, 4); sail(9, 15, 2, 2); sail(16, 9, 3, 4, true); sail(16, 14, 2, 1); sail(3, 8, 2, 3);
  s('Flags and lanterns'); p.box(7, 17, 5, 2, 1, 1, K.blue, F.lzm).put(9, 18, 5, K.gold, F.sb).box(14, 15, 5, 2, 1, 1, K.blue, F.lzm); for (const z of [2, 8]) p.put(0, 8, z, K.lantern, F.sb); p.put(6, 5, 4, K.lantern, F.sxm).put(12, 4, 5, K.crate).put(13, 4, 5, K.crate, F.hb).put(12, 4, 4, K.crate, F.hb).put(20, 4, 5, K.dsteel, F.hb);
});
model('castle', 'Castle', 4, (p, s) => {
  const T = [[4, 4], [24, 4], [4, 24], [24, 24]];
  s('Grass and water'); p.disc(14, 0, 14, 19.4, K.grass); for (let z = -4; z < 33; z++) for (let x = -4; x < 33; x++) { const d = Math.max(Math.abs(x - 14), Math.abs(z - 14)); if (d > 13 && d < 16 && p.get(x, 0, z)) p.put(x, 0, z, K.water); }
  s('The walls'); for (const [x, z, w, d] of [[4, 3, 21, 2], [4, 24, 21, 2], [3, 4, 2, 21], [24, 4, 2, 21]]) p.box(x, 1, z, w, 6, d, K.sbricks);
  s('Teeth on the walls'); for (let i = 4; i < 25; i++) for (const [x, z] of [[i, 2], [i, 26], [2, i], [26, i]]) { p.put(x, 6, z, K.stone, x === 2 ? F.uxp : x === 26 ? F.uxm : z === 2 ? F.uzp : F.uzm); if (i % 2) p.put(x, 7, z, K.sbricks); else p.put(x, 7, z, K.sbricks, F.hb); }
  s('Four towers'); for (const [x, z] of T) p.disc(x, 1, z, 3.2, K.sbricks, 10).disc(x, 11, z, 3.7, K.stone);
  s('Windows'); for (const [x, z] of T) for (const [a, c] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) p.put(x + a, 8, z + c, K.window).put(x + a, 4, z + c, K.dgray);
  s('Blue roofs'); for (const [x, z] of T) p.roof(x - 4, 12, z - 4, 9, 9, K.broof, '');
  s('The gate'); p.box(10, 1, 24, 9, 9, 4, K.sbricks).box(12, 1, 23, 5, 5, 6, 0).box(13, 6, 23, 3, 1, 6, 0); for (let x = 12; x < 17; x++) for (let y = 3; y < 7; y++) if (!p.get(x, y, 27)) p.put(x, y, 27, K.dsteel, x % 2 ? F.lzm : F.py); for (let x = 10; x < 19; x++) p.put(x, 10, 27, K.sbricks, x % 2 ? F.hb : 0).put(x, 10, 24, K.sbricks, x % 2 ? F.hb : 0); p.box(12, 0, 28, 5, 1, 4, K.dplanks);
  s('The big hall'); p.box(9, 0, 8, 11, 1, 9, K.checker); p.walls(9, 1, 8, 11, 8, 9, K.wbricks); for (const x of [11, 13, 15, 17]) p.box(x, 4, 16, 1, 3, 1, K.wwindow); for (const z of [10, 12, 14]) p.box(9, 4, z, 1, 3, 1, K.wwindow).box(19, 4, z, 1, 3, 1, K.wwindow); p.box(14, 1, 16, 1, 3, 1, K.dplanks);
  s('Its roof'); p.roof(8, 9, 7, 13, 11, K.broof, 'z'); for (const x of [9, 19]) for (let k = 0; k < 5; k++) p.box(x, 9 + k, 8 + k, 1, 1, 9 - 2 * k, K.wbricks);
  s('Path, trees and flags'); for (let z = 17; z < 24; z++) p.box(13, 0, z, 3, 1, 1, K.pebbles); for (const [x, z] of [[8, 20], [20, 20], [21, 8], [7, 9]]) p.box(x, 1, z, 1, 2, 1, K.trunk).egg(x, 4, z, 1.6, 1.8, 1.6, K.leaves); for (const [x, z] of T) p.box(x, 16, z, 1, 3, 1, K.dsteel, F.py).box(x + 1, 18, z, 2, 1, 1, K.red, F.lzm); for (const x of [11, 17]) p.put(x, 4, 28, K.lantern, F.szm); p.put(12, 1, 20, K.lantern, F.sb).put(16, 1, 20, K.lantern, F.sb);
});

/* a finished model: { w, h, d, cells, n, steps: [{ name, cells: [[x, y, z, value], …] }] }. A cell belongs to the step that touched it last */
Y.build = id => {
  if (made[id]) return made[id]; const M = MODELS.find(m => m.id === id); if (!M) return null; const w = new World(56, 32, 56, 0), p = new Pen(w, 12, 0, 12), when = new Map(), names = [], set = w.set.bind(w);
  w.set = (x, y, z, v) => { when.set(x + y * 64 + z * 4096, names.length - 1); return set(x, y, z, v); }; M.f(p, t => names.push(t)); w.set = set;
  const b = w.bounds(), steps = names.map(name => ({ name, cells: [] })), o = { id, name: M.name, level: M.level, w: b[3] - b[0] + 1, h: b[4] - b[1] + 1, d: b[5] - b[2] + 1, n: 0 }; o.cells = new Uint16Array(o.w * o.h * o.d);
  w.each((x, y, z, v) => { const X = x - b[0], Yy = y - b[1], Z = z - b[2]; o.cells[X + (Z + Yy * o.d) * o.w] = v; o.n++; steps[when.get(x + y * 64 + z * 4096)].cells.push([X, Yy, Z, v]); }); o.steps = steps.filter(s => s.cells.length); return made[id] = o;
};
if (typeof module !== 'undefined') module.exports = Y;
}
