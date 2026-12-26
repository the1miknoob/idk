'use strict';
/* Crumbs, part 3: the looks. It turns blocks into colors and adds the light that hot and glowing things give.
   ✏️ EDIT: the colors of the materials are in stuff.js, the patterns (bricks, planks, chevrons …) are here in TEX. */
const Art = (() => {
  const { MATS, ID, KIND } = typeof module !== 'undefined' ? require('./stuff.js') : Stuff;
  const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const clamp = v => v < 0 ? 0 : v > 255 ? 255 : v | 0;
  const pack = (r, g, b, a = 255) => (clamp(a) << 24 | clamp(b) << 16 | clamp(g) << 8 | clamp(r)) >>> 0;
  const mixc = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const hash = (x, y, s = 0) => { let n = x * 374761393 + y * 668265263 + s * 1442695041 | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  const smooth = (x, y, s, size) => { const f = 16 / size, u = x / size, v = y / size, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, h = (p, q) => hash((p % f + f) % f, (q % f + f) % f, s); return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; };
  const DARK = rgb('#2b3044'), WHITE = [255, 255, 255];
  const LAMPS = ['#ffe28a', '#ff5a5a', '#ff9a3c', '#5df08a', '#4fe3ff', '#5a8bff', '#b77bff', '#ff7fd0'].map(rgb);
  const PETALS = ['#ff7eb6', '#ff5757', '#6fa8ff', '#ffffff', '#b98bff', '#ff9f45', '#ffe06b', '#ffc93c'].map(rgb);
  const CAPS = ['#f3e6cf', '#58f0e0', '#b98bff', '#8df06a', '#ff86c8', '#ffb35a', '#f3e6cf', '#f3e6cf'].map(rgb);
  const LEAVES = [['#63cf5e', '#2f9446'], ['#b4e052', '#74b436'], ['#ffab4a', '#e2602f'], ['#ffc1da', '#f283b0']].map(p => p.map(rgb));
  const SPARKS = ['#fff3b0', '#ff5f7e', '#ffb02e', '#6dff9c', '#59d8ff', '#ffd98a', '#c78bff', '#ff8bd8', '#ffffff', '#ff7a3c', '#a8ff5a', '#7fa4ff', '#ffe14f', '#ff4fa0', '#5affe0', '#ff9d9d'].map(rgb);
  const chev = (d, x, y) => { const u = Math.abs((d & 1 ? y : x) - 3.5), v = d === 1 ? x + u : d === 3 ? 7 - x + u : d === 2 ? y + u : 7 - y + u; return ((v + 8.5 | 0) & 7); };

  /* patterns for things that stay where they are: (x, y in a tile, colors) → color, and maybe how solid it looks (0 to 255) */
  const TEX = {
    wall: (x, y, a, b) => { const u = x & 7, v = y & 7; return u === 0 || v === 0 ? mixc(a, WHITE, .16) : u === 7 || v === 7 ? mixc(b, [0, 0, 0], .3) : mixc(a, b, .3 + hash(x, y) * .5); },
    stone: (x, y, a, b) => { const n = smooth(x, y, 3, 4), c = Math.abs(smooth(x, y, 9, 8) - .5) < .035; return mixc(mixc(a, b, n * 1.1), [30, 34, 52], c ? .22 : hash(x, y, 1) * .08); },
    wood: (x, y, a, b) => { const g = hash(x, 0, 5) * .6 + hash(x, y >> 2, 6) * .4; return mixc(mixc(a, b, g), [60, 34, 14], x % 8 === 7 ? .28 : hash(x, y, 2) * .07); },
    metal: (x, y, a, b) => { const s = x + y & 15; return (x === 2 || x === 10) && y === 2 ? mixc(b, [30, 40, 60], .4) : y === 15 ? mixc(b, [30, 40, 60], .25) : mixc(mixc(a, b, .25 + smooth(x, y, 4, 8) * .6), WHITE, s < 2 ? .35 : s === 7 ? .15 : 0); },
    gold: (x, y, a, b) => mixc(mixc(a, b, smooth(x, y, 2, 4)), [255, 250, 220], (x - y & 15) < 2 ? .5 : hash(x, y, 8) > .96 ? .8 : 0),
    glass: (x, y, a) => { const s = x + y & 15; return [...mixc(a, WHITE, s > 3 && s < 6 ? .7 : .1), s > 3 && s < 6 ? 128 : s === 8 ? 100 : 62]; },
    ice: (x, y, a, b) => { const s = x * 2 + y & 15, l = Math.abs(smooth(x, y, 7, 8) - .5) < .04; return [...mixc(mixc(a, b, smooth(x, y, 5, 4)), WHITE, l ? .75 : s < 2 ? .3 : 0), 222]; },
    concrete: (x, y, a, b) => mixc(mixc(a, b, hash(x, y, 3) * .8), [60, 66, 84], x === 15 || y === 15 ? .22 : 0),
    brick: (x, y, a, b) => { const r = y >> 2, u = x + (r & 1) * 4 & 15; return (y & 3) === 3 || (u & 7) === 7 ? rgb('#e2cdb9') : mixc(mixc(a, b, hash(u >> 3, r, 4)), WHITE, (y & 3) === 0 ? .12 : 0); },
    wax: (x, y, a, b) => mixc(a, b, smooth(x, y, 6, 8)),
    obsidian: (x, y, a, b) => { const s = x * 3 + y * 5 & 31; return mixc(mixc(a, b, smooth(x, y, 1, 4)), [190, 150, 255], s < 2 ? .55 : s === 9 ? .22 : 0); },
    diamond: (x, y, a, b) => { const u = x & 7, v = y & 7; return u + v === 7 ? [255, 255, 255] : u + v < 7 ? mixc(a, WHITE, u > v ? .5 : .15) : mixc(b, a, u > v ? .5 : 0); },
    sponge: (x, y, a, b) => hash(x >> 1, y >> 1, 12) > .74 ? mixc(b, [130, 90, 10], .45) : mixc(a, b, hash(x, y, 1)),
    rubber: (x, y, a, b) => (x + y & 3) === 0 ? mixc(b, [0, 0, 0], .12) : (x - y & 3) === 0 ? mixc(a, WHITE, .1) : a,
    tnt: (x, y, a, b) => { const u = x & 7; if (y > 5 && y < 10) return (y === 7 || y === 8) && (x * 5 & 7) < 3 ? [80, 50, 50] : [255, 240, 214]; return u === 7 ? mixc(b, [60, 0, 0], .35) : u < 2 ? mixc(a, WHITE, .2) : mixc(a, b, u / 8); },
    fuse: (x, y, a, b) => (x + y & 3) < 2 ? a : b,
    dryice: (x, y, a, b) => mixc(a, b, hash(x, y, 7) * .7 + smooth(x, y, 2, 4) * .4),
    wire: (x, y, a, b) => (x + y & 3) === 0 ? mixc(a, WHITE, .3) : (x + y & 3) === 2 ? b : a,
    battery: (x, y, a, b) => { const u = x & 7, v = y & 7; return v < 2 ? (u > 1 && u < 6 ? [214, 220, 232] : [58, 66, 90]) : (u === 3 || u === 4) && v > 2 && v < 7 || (v === 4 || v === 5) && u > 1 && u < 6 ? [240, 255, 246] : u === 7 || v === 7 ? b : a; },
    heater: (x, y, a, b) => { const v = y & 3, z = (x >> 1 & 1) + 1; return v === z ? mixc(a, [255, 190, 120], .55) : mixc(b, [40, 10, 10], .35); },
    cooler: (x, y, a, b) => { const v = y & 3, z = (x >> 1 & 1) + 1; return v === z ? mixc(a, WHITE, .65) : mixc(b, [10, 20, 50], .3); },
    touch: (x, y, a, b) => (x + y >> 2 & 1) ? a : mixc(b, [40, 30, 10], .45),
    thermo: (x, y, a, b) => { const u = x & 7, v = y & 7; return (u === 3 || u === 4) && v > 0 && v < 7 ? (v > 3 ? [255, 70, 70] : WHITE) : u === 7 || v === 7 ? b : a; },
    door: (x, y, a, b) => (y & 3) === 3 ? mixc(b, [30, 20, 10], .4) : (y & 3) === 0 ? mixc(a, WHITE, .16) : (x & 7) === 7 ? b : a,
    chime: (x, y, a, b) => (x & 3) === 3 ? mixc(b, [60, 40, 0], .5) : (x & 3) === 0 ? mixc(a, WHITE, .4) : a,
    drain: (x, y, a, b) => (x & 3) === 0 || (y & 3) === 0 ? mixc(a, WHITE, .18) : mixc(b, [0, 0, 0], .35),
  };
  // the ones with a direction get 4 small tiles of 8 x 8
  const TILE4 = {
    arrow: (d, x, y, a, b) => { const v = chev(d, x, y); return v === 2 || v === 3 ? mixc(a, WHITE, .75) : v === 4 ? mixc(b, DARK, .35) : x === 0 || y === 0 ? mixc(a, WHITE, .1) : mixc(a, b, .6); },
    turbine: (d, x, y, a, b) => { const u = x - 3.5, v = y - 3.5, r = Math.hypot(u, v), n = ((Math.atan2(v, u) + d * .3927) / 1.5708 % 1 + 1) % 1; return r > 4.4 ? mixc(b, DARK, .5) : r < 1 ? WHITE : n < .42 ? mixc(a, WHITE, .35) : mixc(b, DARK, .3); },
    switch: (d, x, y) => { const on = d & 1, c = on ? [56, 214, 127] : [255, 90, 90], u = x > 0 && x < 7 && y > 0 && y < 7, k = on ? y < 4 : y > 3; return !u ? [58, 66, 90] : k ? mixc(c, WHITE, y === (on ? 1 : 4) ? .45 : .1) : mixc(c, [20, 24, 40], .62); },
  };

  const base = new Uint32Array(32768), lite = new Uint32Array(32768), dark = new Uint32Array(32768), mode = new Uint8Array(128), kind = new Uint8Array(128), firm = new Uint8Array(128), hotLook = new Uint8Array(128);
  const TINT = 0, POS = 1, DIR = 2, WAVE = 3, GROUP = 4, OWN = 5;
  function set(id, k, c, up = .22, down = .2) {
    const a = c.length > 3 ? c[3] : 255, n = id << 8 | k;
    base[n] = pack(c[0], c[1], c[2], a); const l = mixc(c, WHITE, up), d = mixc(c, [14, 16, 38], down);
    lite[n] = pack(l[0], l[1], l[2], a < 200 ? a + 90 : a); dark[n] = pack(d[0], d[1], d[2], a);
  }
  for (const m of MATS) {
    const [a, b = a] = m.color.split(' ').map(rgb), t = m.id;
    kind[t] = m.kind; firm[t] = +(m.kind === KIND.SOLID || m.kind === KIND.POWDER); hotLook[t] = +(firm[t] || m.key === 'melt');
    for (let k = 0; k < 256; k++) {
      const x = k & 15, y = k >> 4;
      if (TEX[m.tex]) { mode[t] = POS; set(t, k, TEX[m.tex](x, y, a, b)); }
      else if (TILE4[m.tex]) { mode[t] = DIR; set(t, k, TILE4[m.tex](k >> 6, k & 7, k >> 3 & 7, a, b)); }
      else if (m.kind === KIND.LIQUID) { mode[t] = WAVE; set(t, k, [...mixc(b, a, k / 255), m.key === 'water' || m.key === 'saltw' || m.key === 'nitrogen' ? 226 : 246], m.shine ? .4 : .42, .15); }
      else if (m.kind === KIND.GAS) { mode[t] = TINT; set(t, k, [...mixc(a, b, hash(k, 1)), { cloud: 238, storm: 240, smoke: 120, steam: 120, bubble: 90 }[m.key] || 118], .1, .12); }
      else { mode[t] = TINT; set(t, k, mixc(mixc(a, b, hash(k, 2)), [0, 0, 0], hash(k, 3) * .06), m.kind === KIND.POWDER ? .16 : .2, .16); }
    }
  }
  for (let k = 0; k < 256; k++) {
    const g = k >> 5, j = hash(k, 9);
    set(ID.leaf, k, mixc(LEAVES[k >> 6][0], LEAVES[k >> 6][1], (k & 63) / 63));
    set(ID.flower, k, mixc(PETALS[g], [80, 20, 60], j * .16)); set(ID.mushroom, k, mixc(CAPS[g], [40, 20, 70], j * .18));
    set(ID.lamp, k, mixc(mixc(LAMPS[g], DARK, .72), mixc(LAMPS[g], WHITE, .45), Math.min(1, (k & 31) / 15)), .12, .1);
    const s = Math.sin(k / 256 * 6.2832) * .5 + .5;
    for (const key of ['porta', 'portb']) { const [a, b] = MATS[ID[key]].color.split(' ').map(rgb); mode[ID[key]] = OWN; set(ID[key], k, mixc(mixc(b, DARK, .35), mixc(a, WHITE, s > .8 ? .55 : 0), s)); }
    set(ID.hole, k, [8, 5, 16]);
    // lava: 0 is dark crust, 255 is nearly white hot
    const v = k / 255; set(ID.lava, k, v < .3 ? mixc([96, 22, 22], [214, 48, 14], v / .3) : v < .65 ? mixc([214, 48, 14], [255, 126, 26], (v - .3) / .35) : mixc([255, 126, 26], [255, 226, 110], (v - .65) / .35), .22, .12);
    set(ID.fire, k, v < .3 ? [...mixc([170, 40, 30], [255, 96, 24], v / .3), 150 + v * 300] : v < .7 ? [...mixc([255, 96, 24], [255, 190, 60], (v - .3) / .4), 245] : [...mixc([255, 190, 60], [255, 250, 210], (v - .7) / .3), 255]);
    set(ID.plasma, k, mixc([140, 70, 255], [255, 235, 255], s));
  }
  mode[ID.leaf] = TINT; for (const k of ['flower', 'mushroom']) mode[ID[k]] = GROUP;
  for (const k of ['lamp', 'lava', 'fire', 'plasma', 'source', 'hole', 'melt', 'turbine', 'belt', 'switch', 'soil', 'sponge']) mode[ID[k]] = OWN;
  const RAMP = new Uint32Array(256);                    // how hot things glow: from 450 °C on, red, orange, white
  for (let k = 0; k < 256; k++) { const v = k / 255, c = v < .35 ? mixc([120, 16, 10], [255, 72, 20], v / .35) : v < .7 ? mixc([255, 72, 20], [255, 190, 70], (v - .35) / .35) : mixc([255, 190, 70], [255, 252, 235], (v - .7) / .3); RAMP[k] = pack(...c, Math.min(235, 40 + v * 420)); }
  const WAVES = new Uint8Array(256); for (let k = 0; k < 256; k++) WAVES[k] = 127 + 127 * Math.sin(k / 256 * 6.2832);
  const HEAT = [[-200, '#e8fbff'], [-60, '#7fd0ff'], [0, '#3a6df0'], [22, '#1d2342'], [60, '#4b2a7c'], [120, '#a02a86'], [300, '#e8443c'], [700, '#ff9a2e'], [1300, '#ffe66b'], [3000, '#ffffff']].map(([t, c]) => [t, rgb(c)]);
  const heatColor = T => { let k = 1; while (k < HEAT.length - 1 && T > HEAT[k][0]) k++; const [a, p] = HEAT[k - 1], [b, q] = HEAT[k], c = mixc(p, q, Math.max(0, Math.min(1, (T - a) / (b - a)))); return pack(c[0], c[1], c[2]); };

  const over = (c, d) => {                               // color d (with its strength in the top byte) over color c
    const a = d >>> 24, n = 255 - a;
    return ((c >>> 24 > a ? c >>> 24 : a) << 24 | ((c >>> 16 & 255) * n + (d >>> 16 & 255) * a >> 8) << 16 | ((c >>> 8 & 255) * n + (d >>> 8 & 255) * a >> 8) << 8 | ((c & 255) * n + (d & 255) * a >> 8)) >>> 0;
  };
  const tone = (c, k) => pack(...mixc([c & 255, c >>> 8 & 255, c >>> 16 & 255], k < 0 ? [10, 12, 30] : WHITE, Math.abs(k)), c >>> 24);

  /* ---- the light: a small, soft picture that is added on top ---- */
  function lights(w, h) { const gw = w + 3 >> 2, gh = h + 3 >> 2; return { gw, gh, r: new Float32Array(gw * gh), g: new Float32Array(gw * gh), b: new Float32Array(gw * gh), t: new Float32Array(gw * gh) }; }
  const { lava: LAVA, fire: FIRE, plasma: PLASMA, lamp: LAMP, water: WATER, saltw: SALTW, source: SOURCE, hole: HOLE, melt: MELT, turbine: TURBINE, belt: BELT, switch: SWITCH, uranium: URANIUM, mushroom: MUSHROOM, porta: PORTA, portb: PORTB, firefly: FIREFLY, fish: FISH, ant: ANT, bee: BEE, soil: SOIL, sponge: SPONGE, storm: STORM, chime: CHIME, goo: GOO, acid: ACID, steam: STEAM, smoke: SMOKE, cloud: CLOUD, glass: GLASS, fuse: FUSE, firework: FIREWORK } = ID;
  const bugs = [];

  /* ---- one chunk of blocks → pixels (and light) ---- */
  function chunk(o, px, L, c, t) {
    const { w, h, type, tint, aux, life, burn, temp, spark } = o, x0 = c % o.cw * 16, y0 = (c / o.cw | 0) * 16, x1 = Math.min(w - 1, x0 + 16), y1 = Math.min(h - 1, y0 + 16);
    for (let y = y0 >> 2; y < Math.min(L.gh, (y0 >> 2) + 4); y++) for (let x = x0 >> 2; x < Math.min(L.gw, (x0 >> 2) + 4); x++) { const g = y * L.gw + x; L.r[g] = L.g[g] = L.b[g] = 0; }
    const glow = (x, y, r, g, b) => { const k = (y >> 2) * L.gw + (x >> 2); L.r[k] += r; L.g[k] += g; L.b[k] += b; };
    for (let y = Math.max(1, y0); y < y1; y++) for (let x = Math.max(1, x0), i = y * w + x; x < x1; x++, i++) {
      const m = type[i];
      if (!m) { px[i] = 0; continue; }
      const T = temp[i], f = tint[i], M = m << 8;
      let k = f, table = base, col = -1;
      switch (mode[m]) {
        case POS: k = (y & 15) << 4 | x & 15; break;
        case DIR: k = (aux[i] & 3) << 6 | (y & 7) << 3 | x & 7; break;
        case WAVE: k = (WAVES[x * 5 + (y >> 1) * 3 + (t >> 1) & 255] + WAVES[y * 11 - x * 3 - (t >> 2) & 255] >> 1) * .8 + (f & 47) | 0; if (k > 255) k = 255; break;
        case GROUP: k = (aux[i] & 7) << 5 | f & 31; if (m === MUSHROOM && aux[i]) { const p = CAPS[aux[i] & 7]; glow(x, y, p[0] * .00016, p[1] * .00016, p[2] * .00016); } break;
        case OWN:
          if (m === LAVA) { k = (T - 740) * .17 + (WAVES[x * 4 + y * 3 + (t >> 2) & 255] + WAVES[y * 7 - x * 5 + (t >> 3) & 255]) * .28 + (f & 31) | 0; k = k < 0 ? 0 : k > 255 ? 255 : k; const v = k * .0004; glow(x, y, .02 + v * .5, .008 + v * .3, .002); }
          else if (m === FIRE) { k = Math.min(255, (life[i] || 16) * 11 + (f & 31) + (T > 1600 ? 60 : 0)); glow(x, y, .085, .045, .014); }
          else if (m === PLASMA) { k = f + t * 9 & 255; glow(x, y, .1, .06, .16); }
          else if (m === LAMP) { const l = life[i], g = aux[i] & 7; k = g << 5 | (l > 120 ? 31 : l >> 2); if (l > 0) { const p = LAMPS[g], v = Math.min(1, l / 120) * .0005; glow(x, y, p[0] * v, p[1] * v, p[2] * v); } }
          else if (m === SOURCE) { const u = x & 7, v = y & 7; if (aux[i] && u > 1 && u < 6 && v > 1 && v < 6) { col = base[aux[i] << 8 | (mode[aux[i]] === POS ? (y & 15) << 4 | x & 15 : aux[i] === FIRE ? 200 : 128 + (f & 63))] | 0xff000000; } else col = pack(...(u === 0 || v === 0 ? [255, 255, 255] : u === 7 || v === 7 ? [150, 160, 190] : mixc(rgb('#dfe4f2'), rgb('#ff9ad5'), (x + y + (t >> 3) & 15) < 3 ? .6 : 0))); }
          else if (m === HOLE) { const e = type[i - 1] !== HOLE || type[i + 1] !== HOLE || type[i - w] !== HOLE || type[i + w] !== HOLE; if (e) { col = (f + (t >> 1) & 31) < 14 ? pack(214, 170, 255) : pack(150, 92, 240); glow(x, y, .06, .035, .1); } }
          else if (m === MELT) { const q = aux[i] || LAVA; col = tone(base[q << 8 | (mode[q] === POS ? WAVES[x * 9 + y * 5 + (t >> 1) & 255] : f)] | 0xff000000, .12); }
          else if (m === TURBINE) k = (life[i] ? t >> 2 & 3 : 0) << 6 | (y & 7) << 3 | x & 7;
          else if (m === BELT) { const r = aux[i] & 1; k = (r ? 1 : 3) << 6 | (y & 7) << 3 | (r ? x - (t >> 2) & 7 : x + (t >> 2) & 7); }
          else if (m === SWITCH) k = (aux[i] & 1) << 6 | (y & 7) << 3 | x & 7;
          else if (m === SOIL) { if (aux[i]) table = lite; }
          else if (m === SPONGE) { k = (y & 15) << 4 | x & 15; if (aux[i]) col = over(base[M | k], (Math.min(190, aux[i] * 22) << 24 | 0xe0903a) >>> 0); }
          else if (m === PORTA || m === PORTB) { k = x * 18 + y * 26 + t * 5 & 255; m === PORTA ? glow(x, y, .022, .01, .04) : glow(x, y, .006, .036, .022); }
          break;
      }
      if (col < 0) {
        const a = type[i - w], b = type[i + w];
        if (firm[m]) { if (!firm[a]) table = lite; else if (!firm[b]) table = dark; if (m === GLASS && (type[i - 1] !== GLASS || type[i + 1] !== GLASS || b !== GLASS)) table = lite; }
        else if (kind[m] === KIND.LIQUID) { if (a !== m && kind[a] !== KIND.LIQUID && !firm[a]) table = lite; }
        else if (m === CLOUD || m === STORM) { if (!type[b]) table = dark; }
        else if (m === ID.bubble) table = f & 3 ? base : lite;
        col = table[M | k];
      }
      if (T > 460 && hotLook[m]) { const v = Math.min(255, (T - 460) * .17) | 0; col = over(col, RAMP[v]); const g = v * .00032; glow(x, y, g, g * .45, g * .12); }
      if (burn[i]) { const e = f * 7 + t * 5 & 255; if (e < 150) { col = over(col, RAMP[90 + (e >> 1)]); glow(x, y, .035, .016, .004); } else if (m !== FUSE) col = tone(col, -.35); }
      if (spark && spark[i] > 1) { col = pack(225, 250, 255); glow(x, y, .05, .09, .12); }
      else if (m === URANIUM) glow(x, y, .006, .022, .004);
      else if (m === GOO) glow(x, y, .012, .004, .014);
      else if (m === ACID) glow(x, y, .004, .008, .001);
      else if (m === CHIME && life[i] > 8) { col = pack(255, 252, 226); glow(x, y, .05, .04, .02); }
      if (kind[m] === KIND.BUG) { bugs.push(i); if (m !== ANT) { px[i] = m === FISH ? base[WATER << 8 | 128] : 0; continue; } }
      px[i] = col;
    }
  }

  /* ---- what is drawn over the blocks: animals, things that fly, lightning ---- */
  const FISHES = [['#ff8a3c', '#fff1e0'], ['#ffd23c', '#ff9d2e'], ['#5fb0ff', '#c5f0ff'], ['#ff7fc0', '#ffd0ea'], ['#ff5f5f', '#ffffff'], ['#a98bff', '#e6dcff']].map(p => p.map(rgb));
  function dot(o, px, x, y, c) { if (x > 0 && y > 0 && x < o.w - 1 && y < o.h - 1) { const i = y * o.w + x; if (!firm[o.type[i]]) { px[i] = c; o.redraw[o.chunkAt[i]] = 2; } } }
  function animals(o, px, L, t) {
    for (const i of bugs) {
      const x = i % o.w, y = i / o.w | 0, m = o.type[i], f = o.tint[i], r = o.aux[i] & 1 ? 1 : -1;
      if (m === FISH) {
        const [a, b] = FISHES[f % 6], A = pack(...a), B = pack(...b), wag = t + f >> 3 & 1;
        for (const [u, v, c] of [[1, 0, A], [0, -1, A], [0, 0, A], [0, 1, B], [-1, -1, A], [-1, 0, B], [-1, 1, A], [-2, 0, A], [-3, wag ? -1 : 0, B], [-3, wag ? 0 : 1, B]]) dot(o, px, x + u * r, y + v, c);
        px[i + r] = px[i + r] && !firm[o.type[i + r]] ? pack(24, 26, 44) : px[i + r]; px[i] = A;
      } else if (m === ANT) { const h = o.aux[i] & 7, u = [0, 1, 1, 1, 0, -1, -1, -1][h], v = [-1, -1, 0, 1, 1, 1, 0, -1][h]; dot(o, px, x - u, y - v, base[ANT << 8 | 7]); if (o.life[i]) dot(o, px, x + u, y + v, base[o.life[i] << 8 | 90]); }
      else if (m === BEE) { const w = t >> 1 & 1; px[i] = pack(255, 210, 60); dot(o, px, x - 1, y, pack(52, 40, 30)); dot(o, px, x + 1, y, pack(52, 40, 30)); dot(o, px, x + (w ? 0 : 1), y - 1, pack(235, 245, 255, 220)); }
      else if (m === FIREFLY) { const v = .35 + .65 * (Math.sin(t * .05 + f) * .5 + .5); px[i] = pack(232, 255, 122, 120 + 135 * v); const g = (y >> 2) * L.gw + (x >> 2); L.r[g] += .55 * v; L.g[g] += .7 * v; L.b[g] += .16 * v; }
    }
    bugs.length = 0;
  }
  function flying(o, px, L, F, bolts, t) {
    for (let n = 0; n < F.n; n++) {
      const x = F.x[n] | 0, y = F.y[n] | 0, m = F.t[n]; if (x < 1 || y < 1 || x >= o.w - 1 || y >= o.h - 1) continue;
      const i = y * o.w + x, g = (y >> 2) * L.gw + (x >> 2); o.redraw[o.chunkAt[i]] = 2;
      if (m === 126 || m === FIREWORK) { const p = SPARKS[m === FIREWORK ? 5 : F.c[n] & 15], v = Math.min(1, F.l[n] / 16); if (F.l[n] < 14 && (F.l[n] + n & 1)) continue; px[i] = pack(p[0], p[1], p[2], 255 * v + 60); L.r[g] += p[0] * .0011 * v; L.g[g] += p[1] * .0011 * v; L.b[g] += p[2] * .0011 * v; }
      else { let c = base[m << 8 | (mode[m] === POS ? (y & 15) << 4 | x & 15 : m === LAVA ? 190 : F.c[n])] | 0xff000000; const T = F.T[n]; if (m === LAVA) { L.r[g] += .07; L.g[g] += .03; } else if (T > 460) { c = over(c, RAMP[Math.min(255, (T - 460) * .17) | 0]); L.r[g] += .05; L.g[g] += .02; } px[i] = c >>> 0; }
    }
    for (const b of bolts) { const v = b.life / 9; for (const i of b.pts) { const x = i % o.w, y = i / o.w | 0, g = (y >> 2) * L.gw + (x >> 2); px[i] = pack(255, 255, 235); if (b.life > 4 && x < o.w - 2) px[i + 1] = pack(190, 215, 255, 220); L.r[g] += .5 * v; L.g[g] += .55 * v; L.b[g] += .8 * v; o.redraw[o.chunkAt[i]] = 2; } }
  }
  function shine(L, out) {                               // blur it and write it as a picture (black = no light)
    const { gw, gh, t } = L;
    for (const a of [L.r, L.g, L.b]) {
      const k = a === L.r ? 0 : a === L.g ? 1 : 2; let src = a;
      for (let pass = 0; pass < 2; pass++) {
        for (let y = 0; y < gh; y++) for (let x = 0, i = y * gw; x < gw; x++, i++) t[i] = src[i] * .4 + ((x ? src[i - 1] : 0) + (x < gw - 1 ? src[i + 1] : 0)) * .21 + ((x > 1 ? src[i - 2] : 0) + (x < gw - 2 ? src[i + 2] : 0)) * .09;
        if (!L.u) L.u = new Float32Array(gw * gh);
        for (let y = 0; y < gh; y++) for (let x = 0, i = y * gw; x < gw; x++, i++) L.u[i] = t[i] * .4 + ((y ? t[i - gw] : 0) + (y < gh - 1 ? t[i + gw] : 0)) * .21 + ((y > 1 ? t[i - 2 * gw] : 0) + (y < gh - 2 ? t[i + 2 * gw] : 0)) * .09;
        src = L.u;
      }
      for (let i = 0; i < gw * gh; i++) { const v = L.u[i]; out[i * 4 + k] = v > 0 ? 200 * v / (v + .55) * 1.25 : 0; }
    }
    for (let i = 0; i < gw * gh; i++) out[i * 4 + 3] = 255;
  }

  /* ---- the picture behind the blocks ---- ✏️ EDIT: colors from top to bottom */
  const SKY = { night: ['#0b1030', '#151d4a', '#27306b', '#41407f'], day: ['#58b4fb', '#83cbff', '#b4e2ff', '#dcf3ff'], dusk: ['#2a1f5c', '#6b3480', '#c9527a', '#ff9a6a'], space: ['#05040e', '#0a0820', '#120c2e', '#0a0820'], cave: ['#1d1826', '#19151f', '#15121b', '#120f17'], plain: ['#1c2338', '#1c2338', '#1a2034', '#181e30'] };
  function sky(w, h, name, px) {
    const S = (SKY[name] || SKY.night).map(rgb), P = (x, y, c, a = 1) => { if (x >= 0 && y >= 0 && x < w && y < h) { const i = y * w + x, o = px[i]; px[i] = pack(...mixc([o & 255, o >>> 8 & 255, o >>> 16 & 255], c, a)); } };
    for (let y = 0; y < h; y++) { const v = Math.floor(y / h * 28) / 28 * 3, k = Math.min(2, v | 0), c = mixc(S[k], S[k + 1], v - k), q = pack(...c); px.fill(q, y * w, y * w + w); }
    const disc = (cx, cy, r, c, a = 1) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * .6) P(cx + x, cy + y, c, a); };
    const hills = (at, size, c, s) => { for (let x = 0; x < w; x++) { const u = x / 46, y = h * at - size * (Math.sin(u * 1.3 + s) * .5 + Math.sin(u * 2.9 + s * 3) * .28 + Math.sin(u * .53 + s * 7) * .6); for (let v = Math.max(0, Math.round(y)); v < h; v++) P(x, v, c, .9); } };
    if (name === 'night' || name === 'space' || name === 'dusk') {
      const n = w * h / (name === 'space' ? 190 : name === 'dusk' ? 900 : 420);
      for (let k = 0; k < n; k++) { const x = hash(k, 1, 5) * w | 0, y = hash(k, 2, 5) * h * (name === 'space' ? 1 : .7) | 0, a = .25 + hash(k, 3, 5) * .7, c = hash(k, 4, 5) > .8 ? [255, 214, 170] : [214, 226, 255]; P(x, y, c, a); if (k % 19 === 0) for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) P(x + u, y + v, c, a * .4); }
    }
    if (name === 'space') { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = Math.sin(x / 34 + Math.sin(y / 27) * 1.6) * Math.sin(y / 41 + Math.sin(x / 39) * 1.4); if (n > .25) P(x, y, y / h + n > .9 ? [84, 40, 140] : [30, 60, 130], Math.floor((n - .25) * 8) / 8 * .5); } }
    if (name === 'night') { const r = Math.max(7, Math.min(w, h) / 17 | 0), cx = w * .8 | 0, cy = h * .17 | 0; disc(cx, cy, r + 5, [90, 100, 170], .18); disc(cx, cy, r + 2, [120, 130, 200], .2); disc(cx, cy, r, [246, 240, 214]); disc(cx - r / 3 | 0, cy - r / 4 | 0, r / 5 | 0, [220, 212, 190]); disc(cx + r / 3 | 0, cy + r / 3 | 0, r / 4 | 0, [224, 216, 194]); disc(cx + r / 4 | 0, cy - r / 2 | 0, r / 7 | 0, [224, 216, 194]); hills(.74, h * .09, [32, 40, 92], 1); hills(.84, h * .07, [25, 32, 76], 4); }
    if (name === 'day') { const r = Math.max(8, Math.min(w, h) / 16 | 0); disc(w * .16 | 0, h * .16 | 0, r + 4, [255, 244, 190], .4); disc(w * .16 | 0, h * .16 | 0, r, [255, 226, 110]); hills(.76, h * .08, [150, 208, 232], 2); hills(.86, h * .06, [120, 190, 210], 5); }
    if (name === 'dusk') { const r = Math.max(10, Math.min(w, h) / 11 | 0); disc(w * .7 | 0, h * .66 | 0, r + 5, [255, 190, 120], .25); disc(w * .7 | 0, h * .66 | 0, r, [255, 214, 130]); hills(.76, h * .09, [110, 48, 104], 3); hills(.87, h * .06, [70, 34, 86], 6); }
    if (name === 'cave') for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = smooth(x & 63, y & 63, 21, 16) + smooth(x, y, 22, 8) * .5; if (n > .85) P(x, y, [44, 36, 56], .55); else if (n < .45) P(x, y, [10, 8, 14], .5); }
    if (name === 'plain') for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!(x & 15) || !(y & 15)) P(x, y, [90, 104, 150], .13);
    return px;
  }
  /* ---- a little sample of a material, for keys and for the book ---- */
  function sample(id, n, px) {
    const heat = id === 'heat', q = heat || id === 'cold' || id === 'power' || id === 'boom' ? 0 : id;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const m = q, f = hash(x, y, m) * 255 | 0, M = m << 8; let k = f;
      if (mode[m] === POS || m === SPONGE) k = (y & 15) << 4 | x & 15; else if (mode[m] === DIR) k = (id === ID.fan ? 0 : 1) << 6 | (y & 7) << 3 | x & 7; else if (mode[m] === WAVE) k = WAVES[x * 14 + y * 9 & 255] * .7 + (f & 63) | 0;
      else if (m === LAVA) k = 90 + WAVES[x * 16 + y * 22 & 255] * .5 | 0; else if (m === FIRE) k = Math.min(255, y / n * 230 + (f & 63)) | 0; else if (m === LAMP) k = 31; else if (m === MUSHROOM) k = 1 + (y > n / 2 ? 0 : 0) << 5 | f & 31; else if (m === ID.flower) k = (x + y >> 2) % 5 << 5 | f & 31; else if (m === ID.leaf) k = f & 63;
      else if (m === TURBINE || m === BELT) k = 64 | (y & 7) << 3 | x & 7; else if (m === SWITCH) k = 64 | (y & 7) << 3 | x & 7; else if (m === PORTA || m === PORTB) k = x * 18 + y * 26 & 255;
      let c = m === SOURCE ? pack(...((x & 7) > 1 && (x & 7) < 6 && (y & 7) > 1 && (y & 7) < 6 ? [255, 154, 213] : [236, 240, 250])) : m === HOLE ? (Math.hypot(x - n / 2 + .5, y - n / 2 + .5) < n * .36 ? pack(8, 5, 16) : Math.hypot(x - n / 2 + .5, y - n / 2 + .5) < n * .46 ? pack(190, 140, 255) : pack(40, 26, 74)) : m === MELT ? pack(...mixc([255, 110, 40], [255, 200, 90], f / 255)) : (y === 0 && kind[m] !== KIND.GAS && kind[m] !== KIND.FLAME ? lite : base)[M | k];
      px[y * n + x] = (c | 0xff000000) >>> 0;
    }
    return px;
  }
  /* ---- looking at one layer only: heat, air or electricity ---- */
  function layer(o, px, view) {
    const { w, h, type, temp, ap, ax, ay, airAt, spark, life } = o;
    for (let y = 1; y < h - 1; y++) for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) {
      const m = type[i], edge = m && firm[m] && (!firm[type[i - w]] || !firm[type[i + 1]]);
      if (view === 'heat') { const c = LUTH[Math.max(0, Math.min(1023, (temp[i] + 220) * .32 | 0))]; px[i] = edge ? tone(c, .3) : m && !firm[m] && m !== FIRE ? tone(c, .1) : c; }
      else if (view === 'air') { const a = airAt[i], p = ap[a], v = Math.min(1, (Math.abs(ax[a]) + Math.abs(ay[a])) * .5), k = Math.max(-1, Math.min(1, p * .5)); px[i] = m && firm[m] ? (edge ? pack(120, 130, 160) : pack(62, 70, 96)) : pack(24 + (k > 0 ? 230 * k : 0) + v * 60, 28 + v * 190, 60 + (k < 0 ? -190 * k : 0) + v * 120); }
      else px[i] = spark[i] > 1 ? pack(235, 252, 255) : spark[i] ? pack(90, 180, 255) : MATS[m] && MATS[m].wire ? pack(64, 96, 168) : m && MATS[m].tab === 'power' ? (life[i] ? pack(255, 214, 90) : pack(120, 100, 60)) : m ? (edge ? pack(52, 58, 80) : pack(34, 39, 58)) : pack(18, 21, 34);
    }
  }
  const LUTH = new Uint32Array(1024); for (let k = 0; k < 1024; k++) LUTH[k] = heatColor(k / .32 - 220);
  return { chunk, animals, flying, shine, lights, sky, sample, layer, SKY, LAMPS, rgb, mixc, pack, hash };
})();
if (typeof module !== 'undefined') module.exports = Art;
