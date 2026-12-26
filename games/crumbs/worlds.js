'use strict';
/* Crumbs, part 4: the ready-made worlds.
   ✏️ EDIT: a world is a little program that paints blocks. It has to look good on a tall phone and on a wide screen,
   so places are a part of the width W and the height H (W * .5 = the middle), and sizes are written as S(number). */
const Worlds = (() => {
  const NODE = typeof module !== 'undefined', { ID } = NODE ? require('./stuff.js') : Stuff, E = NODE ? require('./engine.js') : Engine;
  let sd = 1;
  const rnd = (a = 1, b) => { sd = sd * 16807 % 2147483647; const v = sd / 2147483647; return b === undefined ? v * a : a + v * (b - a); };
  // tiny letters, 3 blocks wide and 5 high: every digit is one row
  const FONT = { A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', J: '11152', K: '55655', L: '44447', M: '57755', N: '65555', O: '25552', P: '65644', Q: '25563', R: '65655', S: '34216', T: '72222', U: '55557', V: '55552', W: '55775', X: '55255', Y: '55222', Z: '71247', 0: '75557', 1: '26227', 2: '71747', 3: '71317', '!': '22202', '=': '07070', '+': '02720', '>': '42124' };

  function painter(ox = 0, oy = 0) {
    const W = E.W, H = E.H, o = E.cur, R = Math.round, s = Math.min(W, H) / 176, S = n => Math.max(1, R(n * s));
    const put = (x, y, m, a) => E.put(R(x) + ox, R(y) + oy, ID[m], a);
    const at = (x, y) => { x = R(x) + ox; y = R(y) + oy; return x > 0 && y > 0 && x < W - 1 && y < H - 1 ? o.type[y * W + x] : ID.wall; };
    const rect = (x0, y0, x1, y1, m, a) => { x0 = R(x0); y0 = R(y0); x1 = R(x1); y1 = R(y1); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y, m, a); };
    const box = (x0, y0, x1, y1, t, m) => { rect(x0, y0, x1, y0 + t - 1, m); rect(x0, y1 - t + 1, x1, y1, m); rect(x0, y0, x0 + t - 1, y1, m); rect(x1 - t + 1, y0, x1, y1, m); };
    const disc = (cx, cy, r, m, a, k = 1) => { for (let y = -Math.ceil(r * k); y <= r * k; y++) for (let x = -Math.ceil(r); x <= r; x++) if (x * x + y * y / k / k <= r * r + r * .4) put(cx + x, cy + y, m, a); };
    const line = (x0, y0, x1, y1, t, m, a) => { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)); for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n; rect(x - (t - 1) / 2, y - (t - 1) / 2, x + (t - 1) / 2, y + (t - 1) / 2, m, a); } };
    const path = (t, m, ...p) => { for (let k = 0; k + 3 < p.length; k += 2) { const [a, b, c, d] = p.slice(k); rect(Math.min(a, c), Math.min(b, d), Math.max(a, c) + t - 1, Math.max(b, d) + t - 1, m); } };      // corners only: right, then down …
    const under = (f, m, x0 = 1, x1 = W - 2, y1 = H - 2, thick = 1e9) => { for (let x = R(x0); x <= x1; x++) { const y = R(f(x)); for (let q = y; q <= Math.min(y1, y + thick - 1); q++) put(x, q, m); } };
    const top = x => { let y = 1; while (y < H - oy - 1 && E.open[at(x, y)]) y++; return y; };
    const leaf = (x, y, col = 0, force) => { if (!force && !E.open[at(x, y)]) return; put(x, y, 'leaf'); const i = (R(y) + oy) * W + R(x) + ox; if (o.type[i] === ID.leaf) o.tint[i] = col << 6 | rnd(64); };
    const grass = (x0, x1, much = .7, tall = 3) => { for (let x = R(x0); x <= x1; x++) if (rnd() < much) { const y = top(x); if (at(x, y) === ID.soil) for (let k = 0; k < 1 + rnd(tall) * rnd(); k++) leaf(x, y - 1 - k, rnd() < .4 ? 1 : 0); } };
    const flower = (x, c = rnd(6) | 0, h = 3 + rnd(4) | 0) => { const y = top(x); for (let k = 0; k < h; k++) leaf(x, y - 1 - k); const v = y - 1 - h; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) put(x + a, v + b, 'flower', a || b ? c : 7); };
    const crown = (a, b, r, col) => { for (let y = -R(r); y <= r; y++) for (let x = -R(r) - 1; x <= r + 1; x++) if (x * x + y * y * 1.4 <= r * r * (.75 + rnd(.5))) leaf(a + x, b + y, col); };
    const tree = (x, h, col = 0, y = top(x)) => {
      const w = h > 30 ? 3 : h > 17 ? 2 : 1; let cx = x;
      for (let k = 0; k < h; k++) {
        if (rnd() < .16) cx += rnd() < .5 ? -1 : 1;
        rect(cx, y - 1 - k, cx + (k < h * .55 ? w : Math.max(1, w - 1)) - 1, y - 1 - k, 'wood');
        if (k > h * .42 && k < h * .85 && rnd() < .17) { const d = rnd() < .5 ? -1 : 1, l = h * rnd(.14, .26); line(cx, y - 1 - k, cx + d * l, y - 1 - k - l * .7, 1, 'wood'); crown(cx + d * l, y - 1 - k - l * .7, h * .11 + 1.5, col); }
      }
      crown(cx, y - 1 - h, h * .22 + 2, col); crown(cx - h * .14, y - h * .9, h * .15 + 1, col); crown(cx + h * .16, y - h * .86, h * .15 + 1, col);
    };
    const pine = (x, h, y = top(x)) => { rect(x, y - h * .3, x + (h > 20 ? 1 : 0), y - 1, 'wood'); for (let k = 0; k < h * .85; k++) { const w = (k % 6 / 6 * .35 + .65) * k * .34 + 1; for (let q = -R(w); q <= w; q++) leaf(x + q, y - h + k); } };
    const lamp = (x, y, w, h, col) => { rect(x, y, x + w - 1, y + h - 1, 'lamp', col); rect(x + (w - 1 >> 1), y + h, x + (w >> 1), y + h, 'battery'); };
    const house = (x, w, h, m = 'wood', roof = 'brick', col = 0) => {
      x = R(x); w = R(w); h = R(h); const y = R(Math.max(top(x), top(x + w)));
      rect(x - 1, y, x + w + 1, y + S(4), 'stone'); rect(x - 2, y - h - 2, x + w + 2, y - 1, 'air'); box(x, y - h, x + w, y - 1, 2, m);
      for (let k = 0; k <= w / 2 + 2; k++) rect(x - 2 + k, y - h - 1 - k * .7, x + w + 2 - k, y - h - k * .7, roof);
      const n = w > 17 ? 2 : 1, q = Math.max(3, R(h * .3)); for (let k = 0; k < n; k++) lamp(R(x + w * (k + 1) / (n + 1) - q / 2) + (k ? 1 : 0), R(y - h * .72), q, q, col);
      return y;
    };
    const shroom = (x, h, c, y = top(x)) => { rect(x, y - h, x, y - 1, 'mushroom', 0); const w = 2 + (c & 1); for (let k = 0; k < 3; k++) rect(x - w + k, y - h - k, x + w - k, y - h - k, 'mushroom', c); };
    const bug = (m, x, y) => put(x, y, m);
    const text = (x, y, t, m = 'wall', big = 1) => { for (const ch of t) { const f = FONT[ch]; if (f) for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (+f[r] >> 2 - c & 1) rect(x + c * big, y + r * big, x + c * big + big - 1, y + r * big + big - 1, m); x += 4 * big; } };
    const zap = (x, y) => E.zap((R(y) + oy) * W + R(x) + ox, -1), fire = (x, y) => { const i = (R(y) + oy) * W + R(x) + ox; E.ignite(i, o.type[i]); };
    // for machines with a fixed size: a painter whose 0, 0 is the corner of a w x h place in the middle (and ground below it)
    const mid = (w, h, ground = 'stone') => { const y = R((H - h) * .62), p = painter(R((W - w) / 2), y); if (ground) rect(1, y + h, W - 2, H - 2, ground); return p; };
    return { W, H, S, put, at, rect, box, disc, line, path, under, top, leaf, grass, flower, tree, pine, lamp, house, shroom, bug, text, zap, fire, mid };
  }

  const LIST = [
    { id: 'valley', name: 'Little valley', sky: 'night', say: 'A waterfall, a warm house, and something hot under the ground.', build(p) {
      const { W, H, S, put, rect, disc, under, grass, tree, flower, house, bug, shroom } = p, a = Math.round(W * .25), b = Math.round(W * .66), level = Math.round(H * .74), cliff = Math.round(H * .45);
      const f = x => x < a ? cliff + (x < a - S(14) ? Math.sin(x / S(9)) * S(2) - S(1) : 0) : x < b ? level + S(4) + S(22) * Math.sin(Math.PI * (x - a) / (b - a)) : level - S(3) - (x - b) / (W - b) * S(13) - Math.sin((x - b) / S(11)) * S(2);
      under(f, 'stone'); under(f, 'soil', 1, a - S(14), H - 2, S(8)); under(f, 'soil', b + S(7), W - 2, H - 2, S(9)); under(f, 'sand', a + 1, b - 1, H - 2, S(3));
      for (let x = a; x < b; x++) rect(x, level + 1, x, f(x) - 1, 'water');
      rect(b - S(4), level - S(6), b + S(4), level, 'air'); rect(b + 1, level, b + S(4), level + S(9), 'air'); rect(b + 1, level + S(9), b + S(4), level + S(10), 'drain');       // what the lake has too much of runs away here
      rect(a - S(13), cliff - S(10), a - S(5), cliff - S(7), 'stone'); rect(a - S(13), cliff - S(8), a - S(9), cliff, 'stone'); rect(a - S(8), cliff - S(6), a - S(8), cliff - 1, 'source', ID.water); for (let k = 0; k < 3; k++) rect(a - S(6) + k * 2, cliff - S(6), a - S(6) + k * 2, cliff - S(4), 'source', ID.water);
      disc(W * .82, H * .9, S(21), 'air', undefined, .36); for (let x = -S(20); x <= S(20); x++) for (let y = 1; y < S(8); y++) if (p.at(W * .82 + x, H * .9 + y) === 0) put(W * .82 + x, H * .9 + y, 'lava');
      rect(W * .8, H * .9 - S(8), W * .8 + S(4), H * .9 - S(7), 'source', ID.lava); rect(W * .82 + S(20), H * .9, W * .82 + S(21), H * .9 + 1, 'drain');
      for (let k = 0; k < 9; k++) disc(rnd(W * .3, W * .97), rnd(H * .88, H * .97), rnd(.6, 2), k % 3 ? 'gold' : 'diamond');
      disc(W * .13, H * .8, S(17), 'air', undefined, .5); for (let x = -S(16); x <= S(16); x++) if (p.at(W * .13 + x, H * .8 + S(6)) === 0) rect(W * .13 + x, H * .8 + S(6), W * .13 + x, H * .8 + S(9), 'soil');
      for (let k = -2; k < 3; k++) { const x = Math.round(W * .13 + k * S(5.5)); let y = Math.round(H * .8); while (p.at(x, y) === 0) y++; shroom(x, S(3 + (k * k + 1) % 4 * 1.6), 1 + (k + 7) % 5, y); }
      house(W * .73, S(23), S(15)); tree(W * .06, S(27)); tree(W * .15, S(17), 3); tree(W * .94, S(32)); tree(W * .69 + S(3), S(13), 1); grass(1, a - S(14)); grass(b + S(6), W - 2);
      for (let k = 0; k < 5; k++) flower(W * (.88 + k * .02) - S(8), k); for (let k = 0; k < 3; k++) flower(W * (.02 + k * .04), k + 2);
      disc(W * .2, H * .13, S(9), 'cloud', undefined, .4); disc(W * .26, H * .115, S(7), 'cloud', undefined, .5);
      for (let k = 0; k < 6; k++) bug('fish', a + (b - a) * (.25 + k * .1), level + S(7 + k % 3 * 3)); for (let k = 0; k < 8; k++) bug('firefly', k < 3 ? W * (.05 + k * .06) : W * (.62 + k * .045), k < 3 ? cliff - S(24 + k * 6) : level - S(28 + k * 5 % 18));
    } },
    { id: 'volcano', name: 'Volcano', sky: 'dusk', say: 'It keeps throwing lava into the air. What happens to the trees, and to the sea?', build(p) {
      const { W, H, S, rect, disc, under, tree, put } = p, cx = Math.round(W / 2), top = H * .4, sea = H * .85, half = Math.min(W * .4, H * .52), c = Math.round(H * .74);
      under(x => { const d = Math.abs(x - cx) / half; return d < 1 ? top + (H * .92 - top) * Math.pow(d, .75) + Math.sin(x / 3) * 1.2 : H * .92 + Math.sin(x / S(9)) * S(1.5); }, 'stone');
      for (let x = 1; x < W - 1; x++) for (let y = Math.round(sea); y < H * .95; y++) if (p.at(x, y) === 0) put(x, y, 'water');
      disc(cx, c, S(17), 'obsidian'); rect(cx - S(6), top - S(2), cx + S(6), c, 'obsidian'); disc(cx, c, S(13), 'lava'); rect(cx - S(3), top - S(2), cx + S(3), c, 'lava');
      rect(cx - S(9), c + S(10), cx + S(9), c + S(12), 'source', ID.lava); rect(cx - 1, c + S(5), cx + 1, c + S(5) + 1, 'source', ID.hydrogen);
      for (const [q, h, col] of [[-.62, 18, 0], [-.44, 14, 1], [.5, 16, 0], [.68, 20, 2], [-.8, 13, 2]]) { const x = cx + q * half, y = p.top(x); rect(x - 2, y - 1, x + 3, y + S(4), 'soil'); tree(x, S(h), col); }
    } },
    { id: 'islands', name: 'Floating islands', sky: 'day', say: 'Portals at the bottom send the water back to the top, so it never stops.', build(p) {
      const { W, H, S, rect, put, grass, tree, flower, bug } = p;
      const isl = (cx, cy, r, way) => {                 // way: the side where the water runs over
        cx = Math.round(cx); cy = Math.round(cy); r = Math.round(r);
        for (let x = -r; x <= r; x++) { const d = Math.max(0, 1 - x * x / r / r), h = S(3) + r * .62 * Math.pow(d, .7) + Math.sin(x * .9) * 1.6 + Math.sin(x * .37) * 2; rect(cx + x, cy, cx + x, cy + h, 'stone'); rect(cx + x, cy, cx + x, cy + Math.min(h - 1, S(4)), 'soil'); }
        const q = Math.round(r * .3); rect(cx + way * q - S(1), cy, cx + way * q, cy, 'stone');
        const [a, b] = way > 0 ? [cx - q, cx + r] : [cx - r, cx + q]; rect(a - 2, cy, b + 2, cy + S(7), 'stone'); rect(way > 0 ? a : b - r * .8, cy, way > 0 ? a + r * .8 : b, cy + S(5), 'water'); rect(way > 0 ? a + r * .8 : a - 3, cy - 1, way > 0 ? b + 3 : b - r * .8, cy, 'air'); return [a, b];
      };
      const r = Math.min(W * .24, H * .3), a = isl(W * .28, H * .3, r, 1); isl(W * .72, H * .5, r * 1.05, -1); isl(W * .3, H * .72, r, 1);
      for (const [x, y] of [[.3, .3], [.7, .5], [.32, .72]]) for (let k = 0; k < S(150); k++) put(W * x - r * .15 + rnd(r * .3), H * y - S(3) - rnd(S(12)), 'water');
      rect(a[0] + 2, H * .3 - S(9), a[0] + S(9), H * .3 - S(8), 'portb'); rect(1, H - 5, W - 2, H - 3, 'porta');
      tree(W * .28 - r * .7, S(25), 3); tree(W * .72 + r * .75, S(30)); tree(W * .72 + r * .5, S(16), 1); tree(W * .3 - r * .75, S(22), 2);
      grass(1, W - 2, .8); for (let k = 0; k < 4; k++) { flower(W * .28 - r * (.45 + k * .13), k); flower(W * .72 + r * (.55 + k * .1), k + 1); }
      for (let k = 0; k < 3; k++) bug('bee', W * (.3 + k * .2), H * .2); for (let k = 0; k < 3; k++) { bug('fish', W * .72 - r * .2 + k * 4, H * .5 + 3); bug('fish', W * .3 + r * .1 + k * 4, H * .72 + 3); }
    } },
    { id: 'fireworks', name: 'Big fireworks', sky: 'night', say: 'The spark runs over the roofs. Sit back, or add more fireworks.', build(p) {
      const { W, H, S, rect, put, lamp, fire } = p, base = Math.round(H * .93), T = new Array(W).fill(base), tops = []; let x = 3, n = 0;
      rect(1, base, W - 2, H - 2, 'stone');
      while (x < W - S(12)) {
        const w = Math.min(W - 4 - x, S(rnd(15, 27))), h = S(rnd(14, H > W ? 78 : 56)), y = base - h, m = ['stone', 'brick', 'concrete', 'obsidian'][rnd(4) | 0];
        rect(x, y, x + w - 1, base, m); for (let q = x; q < x + w; q++) T[q] = y;
        for (let v = y + 4; v < base - 6; v += 8) for (let u = x + 3; u < x + w - 4; u += 7) if (rnd() < .55) lamp(u, v, 3, 3, [0, 0, 2, 4, 0][rnd(5) | 0]);
        tops.push([x + (w >> 1), y]); x += w + (n++ % 3 === 2 ? S(7) : 0);
      }
      for (let q = 2; q < W - 3; q++) { const a = T[q], b = T[q + 1]; put(q, a - 1, 'fuse'); if (b < a) rect(q, b - 1, q, a - 1, 'fuse'); if (b > a) rect(q + 1, a - 1, q + 1, b - 1, 'fuse'); }
      for (const [u, v] of tops) rect(u - 2, v - 4, u + 1, v - 2, 'firework');
      fire(tops[0][0] - 5, T[tops[0][0] - 5] - 1); fire(W - 4, T[W - 4] - 1);
    } },
    { id: 'tank', name: 'Fish tank', sky: 'plain', say: 'Fish eat plants. Well fed fish get babies. Drop in some food!', build(p) {
      const { W, H, S, rect, box, disc, bug, leaf, put } = p, x0 = Math.round(W * .07), x1 = Math.round(W * .93), y0 = Math.round(H * .22), y1 = Math.round(H * .84);
      rect(1, y1 + 3, W - 2, H - 2, 'wood'); box(x0, y0, x1, y1 + 2, 3, 'glass'); rect(x0 + 3, y0, x1 - 3, y0 + 2, 'air'); rect(x0 + 3, y0 + S(7), x1 - 3, y1 - 1, 'water');
      for (let x = x0 + 3; x < x1 - 2; x++) rect(x, y1 - S(6) - Math.sin(x / S(13)) * S(3), x, y1 - 1, 'sand');
      for (let k = 0; k < W / 14; k++) { const x = rnd(x0 + 8, x1 - 8), h = S(rnd(10, 46)), c = k % 4 === 0 ? 3 : k % 3 === 0 ? 1 : 0; for (let q = 0; q < h; q++) for (let d = 0; d < 2; d++) leaf(x + d + Math.sin(q / 5 + k) * 2, y1 - S(5) - q, c, 1); }
      const cx = Math.round(W * .68), b = y1 - S(4); rect(cx - S(13), b - S(20), cx + S(13), b, 'brick'); rect(cx - S(4), b - S(9), cx + S(4), b, 'water'); for (const q of [-13, 7]) { rect(cx + S(q), b - S(30), cx + S(q) + S(6), b, 'brick'); rect(cx + S(q) + S(2), b - S(26), cx + S(q) + S(4), b - S(21), 'water'); }
      const g = Math.round(W * .27); rect(g - S(6), b - S(6), g + S(6), b, 'wood'); rect(g - S(5), b - S(8), g + S(5), b - S(7), 'gold'); rect(g - 1, b - S(9), g, b - S(9), 'source', ID.oxygen);
      rect(W * .2, y0 - S(7), W * .8, y0 - S(5), 'lamp', 4); rect(W * .2, y0 - S(9), W * .8, y0 - S(8), 'battery'); rect(W * .2 - 2, y0 - S(12), W * .8 + 2, y0 - S(10), 'metal');
      for (let k = 0; k < 12; k++) bug('fish', rnd(x0 + 12, x1 - 12), rnd(y0 + S(14), y1 - S(36)));
    } },
    { id: 'ants', name: 'Ant farm', sky: 'day', say: 'Watch them dig. They are looking for the sugar.', build(p) {
      const { W, H, S, disc, under, grass, tree, flower, bug, shroom, top } = p, f = x => H * .32 + Math.sin(x / S(17)) * S(4) + Math.sin(x / S(7)) * S(1);
      under(f, 'soil'); under(x => H * .56 + Math.sin(x / S(23)) * S(5), 'sand', 1, W - 2, H - 2, S(6)); under(x => H * .8 + Math.sin(x / S(15) + 2) * S(4), 'gravel', 1, W - 2, H - 2, S(5)); under(x => H * .95 + Math.sin(x / S(8)) * S(1), 'stone');
      for (let k = 0; k < 10; k++) disc(rnd(W), rnd(H * .5, H * .92), S(rnd(3, 7)), 'stone', undefined, .7);
      for (let k = 0; k < 6; k++) disc(W * (.1 + k * .16), H * (.45 + (k * 7 % 5) * .09), S(rnd(4, 7)), 'sugar', undefined, .6);
      tree(W * .12, S(28)); tree(W * .8, S(22), 1); grass(1, W - 2, .75); for (let k = 0; k < 7; k++) flower(W * (.25 + k * .07));
      for (let k = 0; k < 18; k++) { const x = rnd(W * .2, W * .75); bug('ant', x, top(x) - 1); } disc(W * .5, f(W * .5) - S(3), S(4), 'sugar', undefined, .5);
    } },
    { id: 'dam', name: 'The dam', sky: 'day', say: 'Tap the red switch. Poor village!', build(p) {
      const { W, H, S, rect, under, house, tree, grass, text, bug, disc } = p, x0 = Math.round(W * .44), crest = Math.round(H * .36), bed = x => x < x0 ? H * .82 - Math.max(0, S(20) - x) : H * .82 + Math.sin((x - x0) / S(16)) * S(2);
      under(bed, 'stone'); under(bed, 'soil', x0 + S(24), W - 2, H - 2, S(7));
      for (let x = 1; x < x0; x++) rect(x, crest + S(6), x, bed(x) - 1, 'water');
      for (let y = crest; y <= bed(x0) + 2; y++) rect(x0, y, x0 + S(7) + (y - crest) * .13, y, 'stone');
      rect(x0 + S(3), crest + S(10), x0 + S(3) + 1, bed(x0) - S(4), 'tnt'); rect(x0 + S(3), crest, x0 + S(3) + 1, crest + S(10), 'wire');
      const q = x0 + S(3) - 2; rect(q, crest - 6, q + 5, crest - 1, 'switch', 0); rect(q + 6, crest - 6, q + 11, crest - 1, 'battery'); text(q - 3, crest - 15, 'TAP');
      const w = W - x0 - S(28), n = Math.max(2, Math.floor(w / S(30))); for (let k = 0; k < n; k++) house(x0 + S(28) + k * w / n, S(18), S(12 + k % 2 * 6), k % 2 ? 'brick' : 'wood', k % 2 ? 'wood' : 'brick', k * 2);
      for (let k = 0; k < n; k++) tree(x0 + S(28) + k * w / n + S(25), S(16 + k * 5 % 9), k % 2); grass(x0 + S(24), W - 2);
      for (let k = 0; k < 6; k++) bug('fish', x0 * (.2 + k * .12), H * .6 + k % 3 * 6); disc(W * .7, H * .14, S(9), 'cloud', undefined, .4); disc(W * .78, H * .12, S(7), 'cloud', undefined, .5);
    } },
    { id: 'chain', name: 'Chain reaction', sky: 'dusk', say: 'Tap the switch and follow it with your eyes.', build(p) {
      const q = p.mid(160, 136), { rect, box, path, line, text } = q;
      rect(0, 132, 159, 135, 'stone');
      box(6, 6, 34, 26, 2, 'wood'); rect(8, 6, 32, 7, 'air'); rect(8, 10, 32, 24, 'sand'); rect(17, 25, 23, 26, 'door'); rect(6, 27, 8, 60, 'wood'); rect(32, 27, 34, 60, 'wood'); rect(6, 58, 34, 60, 'wood'); rect(9, 56, 31, 57, 'touch');      // 1: sand falls on a touch pad
      rect(42, 8, 47, 13, 'switch', 0); rect(48, 8, 53, 13, 'battery'); path(1, 'wire', 41, 11, 37, 11); path(1, 'wire', 37, 11, 37, 29); path(1, 'wire', 24, 29, 37, 29); path(1, 'wire', 24, 26, 24, 29); text(43, 1, 'TAP');
      path(1, 'wire', 32, 56, 46, 56); rect(60, 58, 63, 131, 'stone'); path(1, 'fuse', 47, 56, 47, 72, 66, 72, 66, 60, 74, 60); rect(75, 58, 80, 60, 'tnt');                                                                                                                       // 2: a fuse
      box(62, 20, 102, 57, 2, 'glass'); rect(64, 20, 100, 21, 'air'); rect(64, 26, 100, 55, 'water'); rect(103, 40, 105, 66, 'stone');                                                                           // 3: a water tank
      line(64, 80, 128, 96, 3, 'stone'); rect(64, 77, 66, 84, 'stone');
      rect(127, 96, 129, 131, 'stone'); rect(146, 88, 148, 131, 'stone'); rect(130, 122, 145, 131, 'stone'); rect(130, 116, 145, 121, 'sodium');                                                                                                  // 4: sodium does not like water
      path(1, 'fuse', 143, 115, 145, 115); path(1, 'fuse', 145, 100, 145, 115); path(1, 'fuse', 145, 87, 145, 100); path(1, 'fuse', 145, 87, 153, 87); path(1, 'fuse', 153, 14, 153, 87); path(1, 'fuse', 112, 14, 153, 14);
      rect(110, 15, 156, 16, 'metal'); for (let k = 0; k < 5; k++) rect(113 + k * 9, 11, 116 + k * 9, 13, 'firework');                                                                                                                           // 5: hooray
      rect(20, 118, 44, 131, 'brick'); for (let k = 0; k < 3; k++) q.pine(14 + k * 15, 18 + k * 5, k === 1 ? 118 : 132);
    } },
    { id: 'steam', name: 'Power station', sky: 'dusk', say: 'Boiling water makes steam, steam turns the turbines, turbines make light.', build(p) {
      const q = p.mid(160, 136), { rect, box, text } = q;
      rect(0, 130, 159, 135, 'stone'); box(6, 60, 62, 129, 4, 'brick'); rect(10, 86, 58, 117, 'water'); rect(10, 118, 58, 121, 'heater'); rect(10, 122, 58, 125, 'battery'); rect(9, 92, 9, 96, 'source', ID.water);
      rect(59, 64, 62, 76, 'air'); rect(59, 60, 156, 63, 'brick'); rect(59, 77, 156, 80, 'brick'); rect(153, 60, 156, 80, 'brick'); rect(142, 34, 145, 63, 'brick'); rect(153, 34, 156, 63, 'brick'); rect(146, 34, 152, 63, 'air');
      [76, 98, 120].forEach((x, k) => { rect(x, 70, x + 3, 76, 'turbine'); rect(x + 1, 77, x + 2, 90, 'wire'); rect(x - 5, 91, x + 8, 100, 'lamp', [0, 4, 7][k]); rect(x - 6, 101, x + 9, 102, 'metal'); rect(x + 1, 103, x + 2, 129, 'metal'); });
      q.tree(140, 24); q.grass(66, 158);
    } },
    { id: 'logic', name: 'Thinking machine', sky: 'plain', say: 'Tap the switches. This is how a computer thinks.', build(p) {
      const q = p.mid(160, 136, null), { rect, path, text } = q, sw = (y, on) => { rect(4, y, 9, y + 5, 'battery'); rect(10, y, 15, y + 5, 'switch', on); };
      const not = (x, y, a = 1) => rect(x, y - 1, x + 2, y + 1, 'not', a);
      sw(4, 0); sw(20, 1); path(1, 'wire', 16, 6, 60, 6); path(1, 'wire', 16, 22, 60, 22); path(1, 'wire', 60, 6, 60, 22); path(1, 'wire', 60, 14, 121, 14); rect(122, 9, 132, 19, 'lamp', 3); text(74, 2, 'OR', 'metal', 2);
      sw(40, 1); sw(56, 0); path(1, 'wire', 16, 42, 35, 42); not(36, 42); path(1, 'wire', 39, 42, 60, 42); path(1, 'wire', 16, 58, 35, 58); not(36, 58); path(1, 'wire', 39, 58, 60, 58); path(1, 'wire', 60, 42, 60, 58); path(1, 'wire', 60, 50, 67, 50); not(68, 50); path(1, 'wire', 71, 50, 121, 50); rect(122, 45, 132, 55, 'lamp', 4); text(74, 37, 'AND', 'metal', 2);
      not(30, 78); path(1, 'wire', 33, 78, 60, 78); path(1, 'wire', 60, 78, 60, 88); path(1, 'wire', 14, 88, 60, 88); path(1, 'wire', 14, 78, 14, 88); path(1, 'wire', 14, 78, 29, 78); path(1, 'wire', 60, 83, 121, 83); rect(122, 78, 132, 88, 'lamp', 1); text(74, 70, 'BLINK', 'metal', 2);
      path(1, 'wire', 8, 104, 150, 104); path(1, 'wire', 8, 124, 150, 124); path(1, 'wire', 8, 104, 8, 124); path(1, 'wire', 150, 104, 150, 124); q.put(80, 104, 'diode', 1);                                                                         // one spark runs around for ever
      for (let k = 0; k < 9; k++) { rect(14 + k * 15, 98, 19 + k * 15, 103, 'lamp', k % 8); rect(14 + k * 15, 125, 19 + k * 15, 130, 'lamp', (8 - k) % 8); } q.zap(81, 104);
    } },
    { id: 'music', name: 'Rain music', sky: 'night', say: 'Every drop plays a note. The heaters bring the water back to the clouds.', build(p) {
      const { W, H, S, rect, disc, box } = p, n = Math.max(7, Math.round(W / 26)), base = Math.round(H * .93);
      rect(1, base, W - 2, H - 2, 'brick'); rect(4, base, W - 5, base + 1, 'heater'); rect(4, base + 2, W - 5, base + 3, 'battery');
      for (let k = 0; k < n; k++) { const x = Math.round(4 + k * (W - 8) / n), w = Math.round((W - 8) / n * .72), y = Math.round(H * (.4 + .42 * ((k * 5 + 2) % n) / n)); rect(x, y, x + w, y + 2, 'chime'); rect(x + (w >> 1), y + 3, x + (w >> 1) + 1, y + 4, 'metal'); }
      for (let k = 0; k < W / 24; k++) disc(12 + k * 24, H * .1 + Math.sin(k * 2) * S(5), S(9), 'cloud', undefined, .42); rect(4, base - 3, W - 5, base - 1, 'water');
    } },
    { id: 'space', name: 'Black hole', sky: 'space', g: [0, 0], edges: 1, say: 'Nothing gets away from it. Try to feed it!', build(p) {
      const { W, H, S, disc, rect, put } = p, cx = W / 2, cy = H / 2, u = Math.min(W, H * 1.3);
      const planet = (a, d, r, f) => f(Math.round(cx + Math.cos(a) * d * (W > H ? 1.5 : .95)), Math.round(cy + Math.sin(a) * d * (W > H ? .85 : 1.35)), S(r));
      planet(3.7, u * .3, 21, (x, y, r) => { disc(x, y, r, 'soil'); disc(x, y, r - 4, 'stone'); disc(x, y, r * .45, 'lava'); for (let k = 0; k < 60; k++) { const a = rnd(6.28); for (let q = 0; q < 1 + rnd(3); q++) p.leaf(x + Math.cos(a) * (r + 1 + q), y + Math.sin(a) * (r + 1 + q), k % 2); } });
      planet(.55, u * .33, 16, (x, y, r) => { disc(x, y, r, 'ice'); disc(x, y, r * .6, 'water'); disc(x, y, r * .25, 'gold'); });
      planet(2.4, u * .32, 13, (x, y, r) => { disc(x, y, r, 'brick'); disc(x, y, r * .6, 'gold'); for (let k = 0; k < 220; k++) { const a = rnd(6.28), d = r * rnd(1.45, 1.9); put(x + Math.cos(a) * d, y + Math.sin(a) * d * .4, 'gravel'); } });
      planet(5.6, u * .33, 11, (x, y, r) => { disc(x, y, r, 'obsidian'); disc(x, y, r * .7, 'uranium', undefined, 1); disc(x, y, r * .3, 'ice'); });
      for (let k = 0; k < 260; k++) { const a = rnd(6.28), d = rnd(u * .1, u * .15); put(cx + Math.cos(a) * d, cy + Math.sin(a) * d, ['gravel', 'gold', 'ice', 'gravel'][k & 3]); } disc(cx, cy, S(4), 'hole');
    } },
    { id: 'winter', name: 'Winter night', sky: 'night', room: -2, say: 'It is minus 2 degrees outside. The fire keeps the hut warm.', build(p) {
      const { W, H, S, rect, box, under, pine, disc, put, lamp, bug } = p, f = x => H * .74 + Math.sin(x / S(19) + 1) * S(5) + Math.sin(x / S(8)) * S(1.5), x = Math.round(W * .52), w = S(40), y = Math.round(H * .72), h = S(23);
      under(f, 'soil'); under(q => H * .9, 'stone'); under(q => f(q) - S(5), 'snow', 1, W - 2, H - 2, S(5));
      disc(W * .2, H * .79, S(24), 'ice', undefined, .3); rect(W * .2 - S(24), H * .7, W * .2 + S(24), H * .79 - 1, 'air');
      rect(x - 3, y - h - S(14), x + w + 3, y, 'air'); rect(x - 2, y, x + w + 2, H * .9, 'stone'); box(x, y - h, x + w, y, 3, 'wood');
      for (let k = 0; k <= w / 2 + 4; k++) { rect(x - 4 + k, y - h - 1 - k * .6, x + w + 4 - k, y - h - k * .6, 'wood'); } for (let k = 0; k <= w / 2 + 4; k++) for (const q of [x - 4 + k, x + w + 4 - k]) rect(q, y - h - 4 - k * .6, q, y - h - 2 - k * .6, 'snow');
      const c = x + w - S(12); rect(c, y - h - S(24), c + S(9), y - 1, 'brick'); rect(c + 2, y - h - S(24), c + S(9) - 2, y - 1, 'air'); rect(c - 1, y - S(8), c + 2, y - 3, 'air'); rect(c + 2, y - 1, c + S(9) - 2, y, 'source', ID.fire);
      lamp(x + S(6), y - S(16), S(6), S(6), 0); lamp(x + S(17), y - S(16), S(6), S(6), 0);
      for (const [q, k] of [[.05, 30], [.13, 22], [.42, 26], [.93, 34], [.35, 16]]) { const t = Math.round(W * q), v = p.top(t); pine(t, S(k), v + 2); for (let a = -S(k * .3); a <= S(k * .3); a++) { const b = p.top(t + a); if (rnd() < .7) put(t + a, b - 1, 'snow'); } }
      for (let k = 0; k < W / 30; k++) disc(15 + k * 30, H * .1 + Math.sin(k * 2.3) * S(6), S(13), 'cloud', undefined, .36);
    } },
    { id: 'storm', name: 'Thunderstorm', sky: 'night', say: 'Lightning hits the trees, rain puts out the fire. Who wins?', build(p) {
      const { W, H, S, disc, under, tree, grass, house, rect } = p, f = x => H * .82 + Math.sin(x / S(21)) * S(5) + Math.sin(x / S(9)) * S(1);
      under(f, 'soil'); under(x => H * .94, 'stone'); under(f, 'sand', W * .7, W - 2, H * .92); house(W * .78, S(22), S(14), 'metal', 'metal', 4);
      for (let k = 0; k < 7; k++) tree(W * (.05 + k * .095), S(rnd(18, 36)), [0, 0, 1, 2][k & 3]); grass(1, W * .7);
      for (let k = 0; k < W / 22; k++) disc(11 + k * 22, H * .12 + Math.sin(k * 2.1) * S(6), S(rnd(10, 15)), 'storm', undefined, .5);
    } },
    { id: 'reactor', name: 'Reactor', sky: 'cave', say: 'The water keeps it cool. Whatever you do, do not turn the switch off.', build(p) {
      const q = p.mid(160, 136, 'concrete'), { rect, box, path, text } = q;
      rect(0, 126, 159, 135, 'concrete'); box(48, 78, 112, 127, 4, 'concrete'); rect(52, 78, 108, 81, 'air'); rect(52, 92, 108, 123, 'water'); rect(48, 90, 51, 90, 'air'); rect(109, 90, 112, 90, 'air'); rect(47, 91, 47, 91, 'drain'); rect(113, 91, 113, 91, 'drain'); rect(0, 124, 1, 125, 'drain'); rect(158, 124, 159, 125, 'drain');
      for (let k = 0; k < 4; k++) { const x = 55 + k * 14; rect(x, 104, x + 7, 111, 'glass'); rect(x + 1, 104, x + 6, 110, 'uranium'); rect(x + 3, 112, x + 4, 123, 'glass'); }
      box(6, 8, 66, 46, 3, 'concrete'); rect(9, 8, 63, 10, 'air'); rect(9, 18, 63, 43, 'water'); for (let k = 0; k < 7; k++) rect(12 + k * 7, 16, 12 + k * 7, 17, 'source', ID.water); rect(54, 44, 59, 46, 'door'); rect(50, 47, 53, 72, 'concrete'); rect(60, 47, 63, 72, 'concrete');
      rect(88, 26, 93, 31, 'battery'); rect(82, 26, 87, 31, 'switch', 1); path(1, 'wire', 70, 28, 81, 28); path(1, 'wire', 70, 28, 70, 45); path(1, 'wire', 60, 45, 70, 45); text(81, 18, 'ON');
      rect(110, 86, 112, 89, 'thermo'); rect(113, 87, 122, 87, 'wire'); rect(123, 81, 133, 91, 'lamp', 1); rect(126, 92, 130, 125, 'metal');
    } },
    { id: 'acid', name: 'Acid test', sky: 'plain', say: 'What is stronger than acid? Wait and see.', build(p) {
      const q = p.mid(160, 136), { rect, text } = q;
      rect(0, 130, 159, 135, 'glass'); rect(0, 128, 159, 129, 'drain');
      [['wood', 'WOOD'], ['metal', 'IRON'], ['gold', 'GOLD'], ['stone', 'ROCK'], ['glass', 'GLASS'], ['brick', 'CLAY'], ['ice', 'ICE'], ['diamond', 'GEM']].forEach(([m, t], k) => { const x = 2 + k * 20; rect(x + 3, 20, x + 12, 22, 'glass'); rect(x + 7, 23, x + 8, 24, 'source', ID.acid); rect(x + 5, 23, x + 6, 27, 'glass'); rect(x + 9, 23, x + 10, 27, 'glass'); rect(x + 1, 58, x + 14, 80, m); rect(x + 3, 81, x + 12, 83, 'glass'); rect(x + 7, 84, x + 8, 112, 'glass'); text(x, 118, t, 'rubber'); });
    } },
    { id: 'hourglass', name: 'Hourglass', sky: 'dusk', say: 'Turn gravity around to start again.', flip: 2600, build(p) {
      const { W, H, S, rect, put, disc } = p, cx = Math.round(W / 2), cy = Math.round(H / 2), h = Math.round(Math.min(H * .42, W * .55)), w = Math.round(h * .62);
      for (let y = -h; y <= h; y++) { const d = Math.abs(y) / h, r = Math.round(2 + (w - 2) * Math.pow(Math.min(1, d * 1.25), 1.5)); rect(cx - r - 3, cy + y, cx - r - 1, cy + y, 'glass'); rect(cx + r + 1, cy + y, cx + r + 3, cy + y, 'glass'); if (y < -2 && y > -h * .82) rect(cx - r, cy + y, cx + r, cy + y, 'sand'); }
      for (const v of [cy - h - S(6), cy + h + 1]) { rect(cx - w - S(9), v, cx + w + S(9), v + S(5), 'wood'); } rect(cx - w - S(7), cy - h, cx - w - S(5), cy + h, 'wood'); rect(cx + w + S(5), cy - h, cx + w + S(7), cy + h, 'wood');
      if (cy + h + S(6) < H - 3) rect(1, cy + h + S(6) + 1, W - 2, H - 2, 'brick');
    } },
    { id: 'mine', name: 'Old mine', sky: 'cave', say: 'Full of gas, oil and coal. One little spark is enough.', build(p) {
      const { W, H, S, rect, disc, under, lamp, house, put, line, bug } = p, f = x => H * .24 + Math.sin(x / S(21)) * S(3);
      under(f, 'stone'); under(f, 'soil', 1, W - 2, H - 2, S(6)); for (let k = 0; k < 26; k++) disc(rnd(W), rnd(H * .36, H * .96), S(rnd(2, 6)), ['coal', 'soil', 'coal', 'gravel', 'gold'][k % 5], undefined, .6);
      for (let k = 0; k < 8; k++) disc(rnd(W), rnd(H * .6, H * .95), 1.4, 'diamond');
      const sh = Math.round(W * .22), rows = [.42, .62, .82].map(v => Math.round(H * v)); rect(sh - S(5), H * .2, sh + S(5), rows[2], 'air');
      rows.forEach((y, k) => { const a = k === 1 ? 6 : sh - S(5), b = W * (k === 0 ? .93 : k === 1 ? .7 : .95); for (let x = Math.round(a); x < b; x++) rect(x, y - S(12) + Math.sin(x / S(6)) * 1.5, x, y, 'air'); for (let x = a + S(16); x < b - 6; x += S(26)) { rect(x, y - S(13), x + 1, y, 'wood'); rect(x - S(6), y - S(14), x + S(7), y - S(13), 'wood'); } for (let x = a + S(30); x < b - 8; x += S(52)) lamp(x, y - S(12), 3, 2, 0); });
      disc(W * .6, H * .52, S(12), 'gas', undefined, .45); disc(W * .84, H * .56, S(13), 'gas', undefined, .5); disc(W * .84, H * .68, S(16), 'oil', undefined, .4); disc(W * .4, H * .72, S(13), 'oil', undefined, .35); disc(W * .1, H * .9, S(12), 'water', undefined, .5);
      rect(W * .8, rows[0] - S(5), W * .8 + S(8), rows[0], 'tnt'); rect(W * .5, rows[2] - S(4), W * .5 + S(7), rows[2], 'tnt'); rect(W * .86, rows[2] - S(6), W * .86 + S(9), rows[2], 'tnt'); rect(W * .35, rows[1] - 2, W * .35 + S(12), rows[1], 'gunpowder');
      house(W * .5, S(24), S(13)); p.tree(W * .82, S(20), 2); p.grass(1, W - 2, .5); for (let k = 0; k < 4; k++) bug('firefly', W * (.3 + k * .15), rows[k % 3] - S(6));
    } },
    { id: 'goo', name: 'Goo attack', sky: 'dusk', say: 'It eats the whole town! Soap stops it: tap the switch.', build(p) {
      const { W, H, S, rect, under, house, tree, grass, box, text, disc } = p, g = Math.round(H * .84), n = Math.max(3, Math.round(W / S(46)));
      under(x => g, 'stone'); under(x => g, 'soil', 1, W - 2, H - 2, S(5)); for (let k = 0; k < n; k++) { house(S(34) + k * (W - S(40)) / n, S(20), S(14 + k * 7 % 16), ['wood', 'brick', 'stone'][k % 3], k % 2 ? 'wood' : 'brick', k); tree(S(34) + k * (W - S(40)) / n + S(27), S(16 + k * 5 % 12), k % 3); } grass(S(20), W - 2);
      disc(S(10), g - S(8), S(9), 'goo'); rect(1, g - S(8), S(22), g + S(3), 'goo');
      const y = Math.round(H * .3), a = Math.round(W * .24), b = Math.round(W * .74), c = Math.round(W * .44); box(a, y - S(24), b, y, 3, 'glass'); rect(a + 3, y - S(24), b - 3, y - S(24) + 2, 'air'); rect(a + 3, y - S(17), b - 3, y - 3, 'soap'); rect(c, y - 2, c + S(20), y, 'door');
      rect(a - 8, y, c - 1, y, 'wire'); rect(a - 14, y - 3, a - 9, y + 2, 'switch', 0); rect(a - 20, y - 3, a - 15, y + 2, 'battery'); text(a - 18, y - 11, 'TAP');
    } },
    { id: 'gold', name: 'Golden heart', sky: 'plain', say: 'Tap the switch. The gold melts, runs down and gets hard in its new shape.', build(p) {
      const q = p.mid(160, 136), { rect, box, path, text, line } = q;
      rect(0, 132, 159, 135, 'stone'); box(42, 8, 118, 46, 4, 'brick'); rect(46, 8, 114, 11, 'air'); rect(46, 14, 114, 34, 'gold');
      for (const d of [-1, 1]) for (let k = 0; k < 33; k++) { const x = 80 + d * (3 + k), y = 34 - k * .2; rect(x, y, x, y + 3, 'heater'); rect(x, y + 4, x, 42, 'brick'); }
      rect(78, 28, 82, 60, 'air'); rect(78, 28, 82, 34, 'gold'); rect(75, 42, 77, 66, 'brick'); rect(83, 42, 85, 66, 'brick');
      rect(16, 20, 21, 25, 'battery'); rect(22, 20, 27, 25, 'switch', 0); path(1, 'wire', 28, 22, 34, 22); path(1, 'wire', 34, 5, 34, 28); path(1, 'wire', 34, 5, 125, 5); path(1, 'wire', 125, 5, 125, 28); path(1, 'wire', 34, 29, 46, 29); path(1, 'wire', 114, 29, 125, 29); text(21, 12, 'TAP');
      rect(50, 66, 110, 131, 'stone'); for (let y = 0; y < 60; y++) for (let x = -28; x <= 28; x++) { const u = x / 21, v = (25 - y) / 21, a = u * u + v * v - 1; if (a * a * a - u * u * v * v * v < 0) q.put(80 + x, 74 + y, 'air'); } rect(78, 60, 82, 80, 'air');
    } },
  ];
  function build(id, w, h) {                            // makes a world and starts it
    const v = LIST.find(q => q.id === id) || LIST[0]; sd = 7; for (const c of v.id) sd = sd * 31 + c.charCodeAt(0) & 0xffff | 1;
    const o = E.make(w, h, v.room === undefined ? undefined : v.room); o.sky = v.sky; o.name = v.name; o.flip = v.flip || 0; E.use(o); v.build(painter());
    if (v.edges) E.setEdges(1); if (v.g) E.setGravity(...v.g); return o;
  }
  return { LIST, build, painter };
})();
if (typeof module !== 'undefined') module.exports = Worlds;
