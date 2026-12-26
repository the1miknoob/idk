'use strict';
/* Crumbs, part 2: the engine. A world is a grid of tiny blocks, and step() lets every block do its thing once.
   Nothing in here draws or makes a sound, so the tests can run it without a browser.
   Why it is fast: the grid is cut into chunks of 16 x 16 blocks. A chunk where nothing happens falls asleep. */
const Engine = (() => {
  const { MATS, ID, VOID, KIND, RULES, BOOK, PAGE, NOTE } = typeof module !== 'undefined' ? require('./stuff.js') : Stuff;
  const { air: AIR, wall: WALL, sand: SAND, soil: SOIL, snow: SNOW, ash: ASH, coal: COAL, seed: SEED, spores: SPORES, sugar: SUGAR, salt: SALT, sodium: SODIUM, uranium: URANIUM, firework: FIREWORK, shards: SHARDS,
    water: WATER, saltw: SALTW, mud: MUD, lava: LAVA, acid: ACID, honey: HONEY, nitro: NITRO, wetcem: WETCEM, melt: MELT, steam: STEAM, smoke: SMOKE, gas: GAS, hydrogen: HYDROGEN, oxygen: OXYGEN, co2: CO2, cloud: CLOUD, storm: STORM, fumes: FUMES, bubble: BUBBLE,
    fire: FIRE, plasma: PLASMA, stone: STONE, wood: WOOD, glass: GLASS, ice: ICE, concrete: CONCRETE, brick: BRICK, diamond: DIAMOND, sponge: SPONGE, fuse: FUSE, dryice: DRYICE, vine: VINE, leaf: LEAF, flower: FLOWER, mushroom: MUSHROOM, sprout: SPROUT,
    battery: BATTERY, switch: SWITCH, lamp: LAMP, heater: HEATER, cooler: COOLER, touch: TOUCH, thermo: THERMO, diode: DIODE, not: NOT, door: DOOR, fan: FAN, turbine: TURBINE, pump: PUMP, chime: CHIME, belt: BELT, source: SOURCE, drain: DRAIN, porta: PORTA, portb: PORTB, hole: HOLE,
    ant: ANT, fish: FISH, bee: BEE, firefly: FIREFLY, goo: GOO } = ID;
  const CHUNK = 16, ROOM = 22, SPARK = 126; let room = ROOM;     // SPARK: a glowing bit that only looks pretty

  /* ---- tables: one number per material, so step() never has to look into objects ---- */
  const u8 = () => new Uint8Array(128), f32 = v => new Float32Array(128).fill(v), idOf = k => k ? ID[k.split(':')[0]] : 0;
  const kind = u8(), act = u8(), dens = u8(), open = u8(), slip = u8(), steep = u8(), floats = u8(), top = u8(), reach = u8(), level = u8(), airless = u8(), catches = u8(), burnStep = u8(), burnRate = u8(), burnTo = u8(), rub = u8(), wire = u8(), meltTo = u8(), touchy = u8(), thick = u8(), smoky = u8(), fadeP = u8(), hotTo = u8(), coldTo = u8(), tasty = u8(),
    soak = f32(1), born = f32(NaN), hotAt = f32(1e9), coldAt = f32(-1e9), lights = f32(1e9), meltAt = f32(1e9), flameT = f32(0), tough = f32(1), press = f32(1e9), boomSize = f32(0), boomGrow = f32(0), boomMax = f32(0), rise = f32(0), lightBy = f32(0);
  for (const m of MATS) {
    const i = m.id, k = m.kind;
    kind[i] = k; dens[i] = m.d || 0; open[i] = +(k === KIND.AIR || k === KIND.GAS || k === KIND.FLAME);
    act[i] = k === KIND.POWDER ? 1 : k === KIND.LIQUID ? 2 : k === KIND.GAS ? 3 : 0;
    slip[i] = Math.min(255, (m.go === undefined ? 1 : m.go) * 256); steep[i] = m.steep || 0; floats[i] = (m.float || 0) * 255; top[i] = m.top || 32; reach[i] = m.reach || 1;
    level[i] = +(k === KIND.LIQUID && m.go > .25); soak[i] = 1 / (m.hold || 1); if (m.born !== undefined) born[i] = m.born;
    tough[i] = m.tough === undefined ? 1 : m.tough; rub[i] = idOf(m.rub); press[i] = m.press || 1e9; wire[i] = m.wire || 0; rise[i] = (m.rise || 0) * 255; fadeP[i] = (m.fade || 0) * 1024 / 4;
    thick[i] = k === KIND.SOLID ? 2 : k === KIND.POWDER || k === KIND.LIQUID ? 1 : 0; tasty[i] = +(!!m.acid && k !== KIND.LIQUID);
    if (m.hot) { hotAt[i] = m.hot[0]; hotTo[i] = idOf(m.hot[1]); }
    if (m.cold) { coldAt[i] = m.cold[0]; coldTo[i] = idOf(m.cold[1]); }
    if (m.melts) { meltAt[i] = m.melts; meltTo[i] = idOf(m.meltsTo || m.key); }
    if (m.fuel) { const [c, t, to, f, l] = m.fuel; catches[i] = Math.max(1, c * 255); burnStep[i] = Math.max(1, Math.round(255 / t)); burnRate[i] = Math.min(255, 65025 / t / burnStep[i]); burnTo[i] = idOf(to); flameT[i] = f; lights[i] = l; airless[i] = +!!m.noAir; smoky[i] = +!m.flash; }
    if (m.boom) { [boomSize[i], boomGrow[i], boomMax[i]] = m.boom; lights[i] = m.lights; }
    hotAt[i] = Math.min(hotAt[i], meltAt[i], lights[i]);
  }
  Object.assign(hotAt, { [WATER]: 100, [SALTW]: 105, [MUD]: 100, [SPONGE]: 100, [ACID]: 140, [URANIUM]: 1250, [ANT]: 70, [BEE]: 70, [FIREFLY]: 70, [FISH]: 48, [CO2]: 4000, [SMOKE]: 4000, [STEAM]: 4000, [OXYGEN]: 4000, [FUMES]: 4000, [FIRE]: 4000 });
  Object.assign(coldAt, { [WATER]: 0, [SALTW]: -18, [STEAM]: 72, [CLOUD]: -3, [CO2]: -90, [GLASS]: -110, [MELT]: 1e9, [ANT]: -25, [BEE]: -25, [FISH]: -5, [FIREFLY]: -25 });
  for (const t of [TURBINE, LEAF, FLOWER, SPROUT, MUSHROOM]) thick[t] = 0;
  open[VOID] = 1; kind[VOID] = KIND.AIR;
  /* sinks[a, b]: how easily a falls into b (255 = freely) · lifts[a, b]: how easily a gas gets into b · rule[a, b]: what happens when they touch · flowK[a, b]: heat between them */
  const sinks = new Uint8Array(16384), lifts = new Uint8Array(16384), rule = new Int16Array(16384), flowK = new Float32Array(16384);
  for (const a of MATS) {
    const A = a.id << 7;
    sinks[A | VOID] = lifts[A | VOID] = 255;
    for (const b of MATS) {
      const i = A | b.id, d = (a.d || 0) - (b.d || 0), run = b.go === undefined ? 1 : b.go;
      flowK[i] = Math.sqrt((a.k || 0) * (b.k || 0)) * .24;
      if (a.kind === KIND.POWDER || a.kind === KIND.LIQUID || a.kind === KIND.BUG) {
        if (open[b.id]) sinks[i] = 255;
        else if (b.kind === KIND.LIQUID && d > 0) sinks[i] = Math.max(3, Math.min(a.kind === KIND.POWDER ? 190 : 130, 40 + d * 1.5) * (.05 + .95 * run));
        else if (b.kind === KIND.POWDER && a.kind === KIND.LIQUID && d > 0) sinks[i] = 70;
      } else if (a.kind === KIND.GAS || a.kind === KIND.FLAME) {
        if (b.kind === KIND.AIR) lifts[i] = 255;
        else if (b.kind === KIND.LIQUID && (a.rise || 0) >= 0) lifts[i] = Math.max(8, 170 * run);
        else if (open[b.id]) lifts[i] = (a.rise < 0 ? d > 0 : d < 0) ? 90 : 0;
        else if (b.kind === KIND.POWDER) lifts[i] = 5;
      }
    }
  }
  const setRule = (a, b, r) => { rule[a << 7 | b] = r; if (a !== b) rule[b << 7 | a] = -r; touchy[a] = touchy[b] = 1; };
  RULES.forEach((r, i) => { if (r) setRule(r.a, r.b, i); });
  const extra = (fn, b, list) => { const r = RULES.length; RULES.push({ fn, page: -1 }); for (const m of list) setRule(m.id, b, r); };
  const loose = MATS.filter(m => [KIND.POWDER, KIND.LIQUID, KIND.GAS, KIND.FLAME, KIND.BUG].includes(m.kind));
  extra('gone', DRAIN, loose); extra('port', PORTA, loose);
  for (const r of RULES) if (r) r.p32 = r.p * 4294967296;

  /* ---- the world that is running right now ---- */
  let cur = null, W = 0, H = 0, N = 0, NC = 0, CW = 0, CV = 0, AW = 0, AH = 0, type, tint, aux, life, burn, temp, speed, spark, moved, gate, chunkAt, airAt, awake, busy, warm, redraw, ap, ax, ay, bx, by, bp, wall;
  let tick = 0, now = 0, D = 1, S = 1, dx = 0, dy = 1, airOn = false, seed = 88172645;
  let que = new Int32Array(0), mark = new Uint16Array(0), markNo = 0, live = [], next = [], doors = [], booms = [], outs = null, wells = [], holes = [], bolts = [];
  const N4 = [1, 0, -1, 0], TURN = [0, 0, 0, 0], ROW = new Uint16Array(256), MAXF = 3500;
  const F = { n: 0, x: new Float32Array(MAXF), y: new Float32Array(MAXF), vx: new Float32Array(MAXF), vy: new Float32Array(MAXF), t: new Uint8Array(MAXF), c: new Uint8Array(MAXF), a: new Uint8Array(MAXF), T: new Float32Array(MAXF), l: new Int16Array(MAXF) };
  const ev = { boom: 0, bx: 0, by: 0, hiss: 0, zap: 0, splash: 0, pop: 0, whoosh: 0, crack: 0, light: 0, notes: [] };      // what could be heard since the last look
  const seen = new Uint8Array(BOOK.length), news = [];

  function make(w, h, warm0 = ROOM) {
    w = Math.max(64, Math.min(640, w + 3 >> 2 << 2)); h = Math.max(64, Math.min(640, h + 3 >> 2 << 2));
    const n = w * h, cw = Math.ceil(w / CHUNK), cv = Math.ceil(h / CHUNK), aw = w >> 2, ah = h >> 2, o = { w, h, cw, cv, aw, ah, tick: 0, gx: 0, gy: 1, edges: 0, sky: 'night', room: warm0, counting: false };
    for (const k of ['type', 'tint', 'aux', 'life', 'burn', 'speed', 'spark', 'moved', 'gate']) o[k] = new Uint8Array(n);
    o.temp = new Float32Array(n).fill(warm0); o.chunkAt = new Uint16Array(n); o.airAt = new Uint16Array(n);
    for (const k of ['awake', 'busy', 'warm', 'redraw']) o[k] = new Uint8Array(cw * cv);
    for (const k of ['ap', 'ax', 'ay', 'bx', 'by', 'bp']) o[k] = new Float32Array(aw * ah);
    o.wall = new Uint8Array(aw * ah);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { o.chunkAt[i] = (y >> 4) * cw + (x >> 4); o.airAt[i] = (y >> 2) * aw + (x >> 2); if (!x || !y || x === w - 1 || y === h - 1) o.type[i] = WALL; }
    o.redraw.fill(1);
    return o;
  }
  function use(o) {
    if (cur) cur.tick = tick;
    cur = o; W = o.w; H = o.h; N = W * H; CW = o.cw; CV = o.cv; NC = CW * CV; AW = o.aw; AH = o.ah; tick = o.tick; room = o.room;
    ({ type, tint, aux, life, burn, temp, speed, spark, moved, gate, chunkAt, airAt, awake, busy, warm, redraw, ap, ax, ay, bx, by, bp, wall } = o);
    N4[1] = W; N4[3] = -W; TURN[0] = -W; TURN[1] = 1; TURN[2] = W; TURN[3] = -1;                    // TURN: up, right, down, left
    if (que.length < N) { que = new Int32Array(N); mark = new Uint16Array(N); markNo = 0; }
    F.n = 0; live = []; next = []; doors = []; booms = []; wells = []; holes = []; bolts = [];
    for (let i = 0; i < N; i++) { if (gate[i]) doors.push(i); if (spark[i]) live.push(i); if (burn[i] && boomSize[type[i]]) booms.push(i); }
    airOn = true; rewall(true); redraw.fill(1); awake.fill(3); warm.fill(8); aim();
    return o;
  }

  /* ---- little helpers ---- */
  function rnd() { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed >>> 0; }
  const r01 = () => rnd() / 4294967296;
  const note = p => { if (p >= 0 && !seen[p] && cur.counting) { seen[p] = 1; news.push(p); } };
  function wake(i) { awake[chunkAt[i - W - 1]] = 3; awake[chunkAt[i - W + 1]] = 3; awake[chunkAt[i + W - 1]] = 3; awake[chunkAt[i + W + 1]] = 3; }
  function wipe(i) { type[i] = AIR; burn[i] = 0; spark[i] = 0; speed[i] = 0; wake(i); }
  function become(i, t) {
    type[i] = t; tint[i] = rnd(); aux[i] = 0; life[i] = 0; burn[i] = 0; speed[i] = 0; spark[i] = 0;
    const b = born[t]; if (b === b) { temp[i] = b; warm[chunkAt[i]] = 8; }
    wake(i);
  }
  const meltInto = (i, origin) => { const T = temp[i]; become(i, MELT); aux[i] = origin; temp[i] = T; };
  function go(i, j) {                                   // i moves to j, and what was in j comes to i
    const tj = type[j], ti = type[i];
    if (tj === VOID) { wipe(i); return; }
    const T = temp[i], U = temp[j];
    type[j] = ti; type[i] = tj;
    let q = tint[i]; tint[i] = tint[j]; tint[j] = q;
    q = aux[i]; aux[i] = aux[j]; aux[j] = q;
    q = life[i]; life[i] = life[j]; life[j] = q;
    q = burn[i]; burn[i] = tj === AIR ? 0 : burn[j]; burn[j] = q;
    q = speed[i]; speed[i] = 0; speed[j] = q;
    if (T > 40 || T < 5 || U > 40 || U < 5) { warm[chunkAt[i]] = 8; warm[chunkAt[j]] = 8; }
    temp[i] = U; temp[j] = T;
    if (spark[i] | spark[j]) { q = spark[i]; spark[i] = spark[j]; spark[j] = q; next.push(i, j); }
    moved[j] = now;
    wake(i); wake(j);
  }
  function aim() {                                      // which way is down in this step? (slanted gravity: it takes turns)
    const x = Math.abs(cur.gx), y = Math.abs(cur.gy);
    if (x + y < .15) { D = 0; S = 1; dx = dy = 0; return; }
    if (x && (!y || r01() * (x + y) < x)) { dx = Math.sign(cur.gx); dy = 0; D = dx; S = W; } else { dy = Math.sign(cur.gy); dx = 0; D = dy * W; S = 1; }
  }

  /* ---- when two blocks touch ---- */
  function react(i, t) {
    const b = t << 7; let r;
    if ((r = rule[b | type[i + 1]]) && doRule(r, i, i + 1)) return true;
    if ((r = rule[b | type[i - 1]]) && doRule(r, i, i - 1)) return true;
    if ((r = rule[b | type[i + W]]) && doRule(r, i, i + W)) return true;
    if ((r = rule[b | type[i - W]]) && doRule(r, i, i - W)) return true;
    return false;
  }
  function doRule(r, i, j) {                            // true = the block at i is something else now
    let a = i, b = j;
    if (r < 0) { r = -r; a = j; b = i; }
    const q = RULES[r];
    wake(i);
    if (q.fn) return FN[q.fn](a, b, q, i);
    if (rnd() >= q.p32) return false;
    if (q.min > temp[a] && q.min > temp[b]) return false;
    note(q.page);
    if (q.x === STEAM) ev.hiss++;
    if (q.x >= 0) q.x ? become(a, q.x) : wipe(a);
    if (q.y >= 0) q.y ? become(b, q.y) : wipe(b);
    return (a === i ? q.x : q.y) >= 0;
  }
  const FN = {
    eat(a, b, q, i) {                                   // acid
      if (rnd() >= q.p32) return false;
      note(q.page); ev.hiss++; wipe(b);
      const r = rnd() & 15; if (r < 5) r ? wipe(a) : become(a, FUMES);
      return i === b || type[i] !== ACID;
    },
    bang(a, b, q) { note(q.page); become(a, HYDROGEN); become(b, FIRE); booms.push(-b - 1); return true; },
    soak(a, b, q, i) {                                  // the water wanders through the sponge until it finds a dry spot
      for (let n = 0; n < 14 && aux[b] >= 8; n++) { const j = b + N4[rnd() & 3]; if (type[j] === SPONGE) b = j; }
      if (aux[b] >= 8) return false;
      aux[b]++; wipe(a); wake(b); note(q.page); return i === a;
    },
    drink(a, b, q, i) {                                 // vines: every bit has a little less strength than the one before
      if (rnd() & 7) return false;
      const e = life[b] || 90; if (e < 2) return false;
      const up = D ? -D : -W, r = rnd() >>> 8 & 7, j = b + (r < 3 ? up : r === 3 ? up + S : r === 4 ? up - S : r === 5 ? S : r === 6 ? -S : a - b), t = type[j];
      if (t !== WATER && (!open[t] || t === VOID)) return false;
      note(q.page); if (j !== a) wipe(a); become(j, VINE); life[j] = e - 1; return i === a;
    },
    sprout(a, b, q, i) {                                // a seed and something wet
      if (rnd() & 15) return false;
      const what = type[b]; let good = 0, sand = 0;
      for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const t = type[b + y * W + x]; if (t === SOIL || t === MUD || t === ASH || (what === SPORES && (t === WOOD || t === MUSHROOM))) good++; else if (t === SAND) sand++; }
      if (!good && (!sand || what === SPORES)) return false;
      if (type[a] === WATER) wipe(a);
      const h = tint[b]; plant(b, what === SPORES ? 4 : !good ? 3 : h < 120 ? 0 : h < 205 ? 1 : 2, 0, rnd() & 255);
      return true;
    },
    gone(a, b, q, i) { note(NOTE.swallow); wipe(i); return true; },
    port(a, b, q, i) {
      if (!outs || !(tick & 31)) { outs = []; for (let k = W; k < N - W; k++) if (type[k] === PORTB) outs.push(k); }
      for (let n = 0; n < 6 && outs.length; n++) {
        const j = outs[rnd() % outs.length] + N4[rnd() & 3];
        if (type[j] === AIR) { note(NOTE.teleport); const v = speed[i]; go(i, j); speed[j] = v; return true; }
      }
      return false;
    },
  };

  /* ---- how things move ---- */
  function fall(i, t) {
    if (!D || ((t === SOIL || t === SAND) && aux[i])) return;            // (ants press their tunnels firm)
    const d = i + D, b = t << 7, p = sinks[b | type[d]];
    if (p === 255) {
      if (floats[t] && (rnd() & 255) < floats[t]) { const j = d + (rnd() & 1 ? S : -S); wake(i); if (open[type[j]] && open[type[j - D]]) go(i, j); return; }
      const v = speed[i] < top[t] ? speed[i] + 1 : top[t];
      let j = d; for (let n = v >> 3; n > 0 && type[j] !== VOID && sinks[b | type[j + D]] === 255; n--) j += D;
      speed[i] = v; go(i, j); return;
    }
    const v = speed[i];
    if (p) {
      if (v > 13) splash(d, v);
      speed[i] = 0;
      if ((rnd() & 255) < p) go(i, d); else wake(i);
      return;
    }
    if (v) { speed[i] = 0; if (v > 9 && bump(i, d, t, v)) return; }
    if (type[d] === BELT) { ride(i, d); return; }
    const s = rnd() & 1 ? S : -S;
    if (!slide(i, t, s)) slide(i, t, -s);
  }
  function slide(i, t, s) {
    const a = i + s, e = a + D, b = t << 7, p = sinks[b | type[e]];
    if (!p || !sinks[b | type[a]] || (steep[t] && !sinks[b | type[e + D]])) return false;
    if ((rnd() & 255) >= slip[t] || (p < 255 && (rnd() & 255) >= p)) { wake(i); return true; }
    go(i, e); return true;
  }
  function bump(i, d, t, v) {                           // something hits the ground hard
    const g = type[d];
    if (t === NITRO) { note(NOTE.shock); ignite(i, t); return true; }
    if (g === CHIME) powered(d, CHIME);
    if (kind[t] === KIND.LIQUID && slip[t] > 150 && open[type[i - D]] && (rnd() & 255) < v * 2) { fly(i, (r01() - .5) * 2.2 * (dy ? 1 : .3) - dx * v * .04, (r01() - .5) * 2.2 * (dx ? 1 : .3) - dy * v * .04); return true; }
    return false;
  }
  function splash(d, v) {
    ev.splash++;
    for (let n = 0; n < 2; n++) { const j = d + (n ? (rnd() & 1 ? S : -S) : 0); if (level[type[j]] && open[type[j - D]]) fly(j, (r01() - .5) * 1.8 - dx * (.5 + v * .035), (r01() - .5) * 1.8 - dy * (.5 + v * .035)); }
  }
  function ride(i, d) {
    if (tick & 1) { wake(i); return; }
    const s = aux[d] & 1 ? S : -S, j = i + s;            // belts only know left and right
    if (open[type[j]]) { note(NOTE.carry); go(i, j); } else if (!open[type[j]] && type[j + D] === BELT) wake(i);
  }
  function flow(i, t) {
    const d = i + D, td = type[d], ta = type[i - S], tb = type[i + S], tu = type[i - D];
    if (td === t && ta === t && tb === t && tu === t) return;            // deep inside nothing changes
    if (touchy[t] && react(i, t)) return;
    if (airOn && blown(i, t)) return;
    if (!D) return;
    const b = t << 7;
    if (slip[t] < 255 && (rnd() & 255) >= slip[t]) { if (sinks[b | td] || open[ta] || open[tb]) wake(i); return; }
    const p = sinks[b | td];
    if (p === 255) {
      const v = speed[i] < top[t] ? speed[i] + 1 : top[t];
      let j = d; for (let n = v >> 3; n > 0 && type[j] !== VOID && sinks[b | type[j + D]] === 255; n--) j += D;
      speed[i] = v; life[i] &= 128; go(i, j); return;
    }
    const v = speed[i];
    if (p) { if (v > 13) splash(d, v); speed[i] = 0; if ((rnd() & 255) < p) { go(i, d); return; } wake(i); }
    if (v) { speed[i] = 0; if (v > 13 && bump(i, d, t, v)) return; }
    if (td === BELT) ride(i, d);
    let s = life[i] & 128 ? S : -S;
    if (sinks[b | type[d + s]] === 255 && open[type[i + s]]) { go(i, d + s); return; }
    if (sinks[b | type[d - s]] === 255 && open[type[i - s]]) { go(i, d - s); return; }
    const rest = life[i] & 127;                          // water that found no way down for a while lies still
    if (rest > 70 && (rnd() & 15)) return;
    for (let k = 0; k < 2; k++, s = -s) {
      let q = i;
      for (let n = reach[t]; n > 0; n--) {
        const e = q + s, te = type[e];
        if (!open[te]) { if (q === i && sinks[b | te] && !(rnd() & 3)) q = e; break; }
        q = e;
        if (te === VOID || sinks[b | type[q + D]] === 255) break;        // found a way down
      }
      if (q !== i) { life[i] = (s === S ? 128 : 0) | Math.min(127, rest + 1); go(i, q); return; }
    }
    if (level[t] && open[tu] && wells.length < 6 && !(rnd() & 7)) wells.push(i);
  }
  function drift(i, t) {
    if (touchy[t] && react(i, t)) return;
    wake(i);
    const r = rnd();
    if (fadeP[t] && (r & 1023) < fadeP[t] * 4 && !(r >>> 10 & 3)) { if (life[i] > 3) { wipe(i); return; } life[i]++; }
    if (airOn && gust(i, t)) return;
    const b = t << 7, q = r >>> 16 & 255, g = rise[t], s = r >>> 27 & 1 ? S : -S;
    let j;
    if (!D) j = i + N4[r >>> 28 & 3];
    else if (q < Math.abs(g)) { const u = g > 0 ? -D : D; j = i + u; if (lifts[b | type[j]] === 0) j = open[type[i + s]] && lifts[b | type[i + u + s]] ? i + u + s : i + s; }
    else if (q < 250) j = i + s;
    else j = i + (g > 0 ? D : -D);
    const tj = type[j], p = lifts[b | tj];
    if (p === 255 || (p && (rnd() & 255) < p)) { if (tj === POWDER_NONE) return; go(i, j); }
    else if (open[tj] && tj !== t && !(rnd() & 7)) go(i, j);
  }
  const POWDER_NONE = 255;
  function gust(i, t) {                                 // wind carries gases along
    const a = airAt[i], vx = ax[a], vy = ay[a], m = Math.abs(vx) + Math.abs(vy);
    if (m < .12 || (rnd() & 255) > m * 200) return false;
    const n = Math.min(4, 1 + (m * .8 | 0)); let k = i;
    for (let q = 0; q < n; q++) { const j = k + (r01() * m < Math.abs(vx) ? (vx > 0 ? 1 : -1) : (vy > 0 ? W : -W)); if (!open[type[j]] || type[j] === t) break; k = j; if (type[j] === VOID) break; }
    if (k === i) return false;
    go(i, k); return true;
  }
  function blown(i, t) {                                // strong wind moves sand and water too
    const a = airAt[i], vx = ax[a], vy = ay[a], m = Math.abs(vx) + Math.abs(vy), w = .35 + dens[t] * .0075;
    if (m < w) return false;
    if (m > w * 2.6 && !(rnd() & 3) && F.n < MAXF - 900) { const j = i + (vx > .3 ? 1 : vx < -.3 ? -1 : 0) + (vy > .3 ? W : vy < -.3 ? -W : 0); if (j !== i && open[type[j]]) { fly(i, vx * .45, vy * .45); return true; } }
    if (r01() * 3 > m - w) return false;
    const j = i + (r01() * m < Math.abs(vx) ? (vx > 0 ? 1 : -1) : (vy > 0 ? W : -W));
    if (!open[type[j]]) return false;
    go(i, j); return true;
  }

  /* ---- fire ---- */
  function light(i, T) { become(i, FIRE); life[i] = 10 + (rnd() & 15); if (T) temp[i] = T; }
  function flame(i, t) {
    if (react(i, t)) return;
    wake(i);
    const r = rnd(), l = life[i] || (t === PLASMA ? 40 : 18);
    if (l <= 1) { if (t === PLASMA) { light(i, 2500); return; } if (r & 3) wipe(i); else become(i, SMOKE); return; }
    life[i] = l - 1;
    if (t === FIRE && temp[i] < 700) temp[i] = 700;
    warm[chunkAt[i]] = 8;
    const j = i + N4[r >>> 4 & 3], tj = type[j];
    if ((catches[tj] || boomSize[tj]) && !burn[j] && (r >>> 8 & 255) < (boomSize[tj] ? 120 : catches[tj])) ignite(j, tj);
    if (!(r >>> 16 & 15)) { const a = airAt[i]; ax[a] -= dx * .06; ay[a] -= dy * .06; airOn = true; }
    if (airOn && gust(i, t)) return;
    const k = i - D + (r >>> 20 & 3 ? 0 : r >>> 22 & 1 ? S : -S);
    if (r >>> 23 & 1 && k !== i && open[type[k]] && type[k] !== t) go(i, k);
  }
  function ignite(i, t) {                               // set something on fire (or off)
    if (burn[i]) return;
    if (boomSize[t]) { burn[i] = 255; booms.push(i); wake(i); return; }
    if (!catches[t]) return;
    note(PAGE.burn[t]);
    if (t === FIREWORK) { launch(i); return; }
    burn[i] = 255; wake(i);
    if (!smoky[t]) booms.push(i);                        // gases go up in one step
  }
  function burning(i, t) {                              // true = it burned away
    wake(i);
    const r = rnd(), n = i + N4[r & 3], tn = type[n];
    if (tn === WATER || tn === SALTW || tn === CO2 || tn === MUD) { if (!airless[t]) { burn[i] = 0; temp[i] = Math.min(temp[i], 90); if (tn !== CO2 && tn !== MUD) { become(n, STEAM); ev.hiss++; } return false; } }
    temp[i] += (flameT[t] - temp[i]) * .1; warm[chunkAt[i]] = 8;
    if (t === FUSE) { if (!(r >>> 5 & 3)) sparkle(i, 1.1, 5, 8); }
    else if (tn === AIR || tn === SMOKE) { if ((r >>> 4 & 255) < (airless[t] ? 200 : 80)) light(n, flameT[t]); }
    else if (catches[tn] && !burn[n] && (r >>> 12 & 255) < catches[tn]) ignite(n, tn);
    else if (!airless[t] && !(r >>> 26 & 7) && !open[type[i + 1]] && !open[type[i - 1]] && !open[type[i + W]] && !open[type[i - W]]) { burn[i] = 0; return false; }      // no air, no fire
    if ((r >>> 20 & 255) <= burnRate[t]) {
      if (burn[i] <= burnStep[t]) {
        if (t === FUSE) for (let y = -W; y <= W; y += W) for (let x = -1; x < 2; x++) { const j = i + y + x, tj = type[j]; if (catches[tj] || boomSize[tj]) ignite(j, tj); }
        const to = burnTo[t], T = temp[i];
        if (to === MELT) { meltInto(i, ID.metal); temp[i] = T; } else if (to && (to !== ASH || rnd() & 1)) { become(i, to); temp[i] = Math.min(T, 420); if (to === COAL) temp[i] = 300; } else light(i);
        return true;
      }
      burn[i] -= burnStep[t];
    }
    return false;
  }
  function boomStep() {
    const list = booms; booms = [];
    let big = 0;
    for (const e of list) {
      const i = e < 0 ? -e - 1 : e, t = type[i];
      if (e < 0) { explode(i % W, i / W | 0, 5, 1200); continue; }
      if (!burn[i]) continue;
      if (!boomSize[t]) {                                // gas
        if (!catches[t] || smoky[t]) continue;
        for (let k = 0; k < 4; k++) { const j = i + N4[k]; if (type[j] === t && !burn[j] && rnd() & 1) { burn[j] = 255; booms.push(j); wake(j); } }
        light(i, flameT[t]); ap[airAt[i]] += t === HYDROGEN ? .5 : .22; airOn = true; ev.whoosh++;
        if (t === HYDROGEN) { if (!(rnd() & 3)) { become(i, STEAM); } if (!(rnd() & 31)) explode(i % W, i / W | 0, 4, 900); }
        continue;
      }
      if (big++ > 9) { booms.push(i); continue; }
      note(PAGE.burn[t]);
      // blocks that lie together go off together
      let head = 0, tail = 0, sx = 0, sy = 0; que[tail++] = i; const max = boomMax[t];
      light(i, 1500);
      while (head < tail) {
        const j = que[head++]; sx += j % W; sy += j / W | 0;
        for (let k = 0; k < 4 && tail < max; k++) { const q = j + N4[k]; if (type[q] === t) { light(q, 1500); que[tail++] = q; } }
      }
      explode(Math.round(sx / tail), Math.round(sy / tail), boomSize[t] + Math.sqrt(tail) * boomGrow[t], 1500);
    }
  }
  function explode(x, y, r, heat) {                     // rays go out in all directions, and every block in the way takes some of their power
    if (r > ev.boom) { ev.boom = r; ev.bx = x; ev.by = y; }
    airOn = true;
    const q = Math.ceil(r / 5), cx = x >> 2, cy = y >> 2;
    for (let b = -q; b <= q; b++) for (let a = -q; a <= q; a++) { const u = cx + a, v = cy + b, d = Math.hypot(a, b) / (q + 1); if (d < 1 && u >= 0 && v >= 0 && u < AW && v < AH) ap[v * AW + u] += r * .7 * (1 - d); }
    const rays = Math.min(280, r * 7 | 0), start = r01() * 6.28;
    for (let n = 0; n < rays; n++) {
      const an = start + n / rays * 6.2832, ux = Math.cos(an), uy = Math.sin(an);
      let e = r * (.7 + r01() * .55), px = x + .5, py = y + .5;
      while (e > 0) {
        px += ux; py += uy; e -= 1;
        const ix = px | 0, iy = py | 0;
        if (ix < 1 || iy < 1 || ix >= W - 1 || iy >= H - 1) break;
        const j = iy * W + ix, t = type[j];
        if (t === AIR) { if (e > r * .5 && !(rnd() & 7)) light(j, heat); continue; }
        if (open[t]) { if (catches[t]) ignite(j, t); continue; }
        e -= tough[t];
        if (e < 0) { if (e > -1.5 && rub[t]) { note(PAGE.boom[t]); ev.crack++; become(j, rub[t]); } break; }
        hurl(j, t, ux, uy, e, r, heat);
      }
    }
  }
  function hurl(j, t, ux, uy, e, r, heat) {
    if (boomSize[t] || (catches[t] && (t === FUSE || t === FIREWORK || kind[t] !== KIND.SOLID))) { ignite(j, t); if (t !== COAL) return; }
    if (t === COAL && e > 2 && r01() < .035) { note(NOTE.diamond); become(j, DIAMOND); return; }
    if (rub[t]) { note(PAGE.boom[t]); ev.crack++; become(j, rub[t]); }
    temp[j] += heat * .25 * e / r; warm[chunkAt[j]] = 8;
    const c = rnd() & 7;
    if (t === WATER && c < 2) { become(j, STEAM); return; }
    if (catches[t] && c < 4) { light(j); return; }
    if (kind[t] === KIND.SOLID && c < 2) { c ? light(j) : become(j, SMOKE); return; }
    const v = Math.min(4.6, .5 + e * .2) * (.6 + r01() * .7);
    if (!fly(j, ux * v - dx * .5, uy * v - dy * .5) && c < 5) wipe(j);
  }

  /* ---- things that fly through the air ---- */
  function fly(i, vx, vy) {
    if (F.n >= MAXF) return false;
    const n = F.n++; F.x[n] = i % W + .5; F.y[n] = (i / W | 0) + .5; F.vx[n] = vx; F.vy[n] = vy; F.t[n] = type[i]; F.c[n] = tint[i]; F.a[n] = aux[i]; F.T[n] = temp[i]; F.l[n] = 600;
    wipe(i); return true;
  }
  function toss(x, y, vx, vy, t, c, l) { if (F.n >= MAXF) return; const n = F.n++; F.x[n] = x; F.y[n] = y; F.vx[n] = vx; F.vy[n] = vy; F.t[n] = t; F.c[n] = c; F.a[n] = 0; F.T[n] = room; F.l[n] = l; }
  function sparkle(i, v, c, l) { const a = r01() * 6.28; toss(i % W + .5, (i / W | 0) + .5, Math.cos(a) * v * r01(), Math.sin(a) * v * r01() - dy * .3, SPARK, c, l + (rnd() & 7)); }
  function launch(i) { const t = tint[i]; ev.whoosh += 3; toss(i % W + .5, (i / W | 0) + .5, (r01() - .5) * .7 - dx * (2 + r01() * 1.4), (r01() - .5) * .7 - (D ? dy : 1) * (2 + r01() * 1.4), FIREWORK, t, 26 + (rnd() & 31)); wipe(i); }
  function burst(x, y, c) {                             // ✏️ EDIT: how fireworks open
    ev.pop += 2; ev.light = 1;
    const shape = c >> 5 & 3, n = shape === 3 ? 70 : 52, two = c * 7 & 15;
    for (let k = 0; k < n; k++) {
      const a = k / n * 6.2832 + r01() * .06, v = shape === 0 ? 1.7 : shape === 1 ? 1.9 * Math.sqrt(r01()) : shape === 2 ? (k & 1 ? 1.9 : 1) : 1.1 + .8 * Math.abs(Math.sin(a * 2.5));
      toss(x, y, Math.cos(a) * v, Math.sin(a) * v, SPARK, shape === 2 && k & 1 ? two : c & 15, 34 + (rnd() & 15));
    }
  }
  function flyStep() {
    for (let n = 0; n < F.n; n++) {
      const t = F.t[n], pretty = t === SPARK, rocket = t === FIREWORK && F.l[n] < 500;
      let vx = F.vx[n], vy = F.vy[n], x = F.x[n], y = F.y[n], gone = false;
      if (rocket) { if (!(tick & 1)) toss(x, y, (r01() - .5) * .3, dy * .3, SPARK, 5, 6 + (rnd() & 7)); vx *= .985; vy *= .985; }
      else { const g = pretty ? .025 : .1; vx += dx * g; vy += dy * g; const k = pretty ? .955 : .992; vx *= k; vy *= k; }
      for (const o of holes) {                           // black holes bend their way
        const ex = o.x - x, ey = o.y - y, d = Math.hypot(ex, ey);
        if (d < o.r + 1.5) { gone = true; o.ate++; break; }
        if (d < 150) { const f = (.5 + o.r * .16) / (3 + d * .28); vx = vx * .985 + ex / d * f; vy = vy * .985 + ey / d * f; }
      }
      if (airOn && x > 0 && y > 0 && x < W && y < H) { const a = airAt[(y | 0) * W + (x | 0)]; vx += (ax[a] * .5 - vx) * .02 * Math.min(1, Math.abs(ax[a])); vy += (ay[a] * .5 - vy) * .02 * Math.min(1, Math.abs(ay[a])); }
      F.l[n]--;
      if (!gone) {
        const s = Math.ceil(Math.max(Math.abs(vx), Math.abs(vy), 1)), ux = vx / s, uy = vy / s;
        for (let k = 0; k < s; k++) {
          const nx = x + ux, ny = y + uy, j = (ny | 0) * W + (nx | 0), tj = nx < 0 || ny < 0 || nx >= W || ny >= H ? VOID : type[j];
          if (tj === VOID) { gone = true; break; }
          if (open[tj]) { x = nx; y = ny; continue; }
          gone = true;
          if (rocket) { burst(x, y, F.c[n]); break; }
          if (pretty) break;
          if (!land(n, (y | 0) * W + (x | 0), t)) { gone = false; vx *= -.3; vy = -dy * .8; vx -= dx * .8; } break;
        }
      }
      if (!gone && F.l[n] <= 0) { gone = true; if (rocket) burst(x, y, F.c[n]); else if (!pretty) land(n, (y | 0) * W + (x | 0), t); }
      if (!gone) { const j = (y | 0) * W + (x | 0); if (j > W && j < N - W) redraw[chunkAt[j]] = 2; F.x[n] = x; F.y[n] = y; F.vx[n] = vx; F.vy[n] = vy; continue; }
      const l = --F.n; if (l !== n) { for (const k of FK) F[k][n] = F[k][l]; n--; }
    }
  }
  const FK = ['x', 'y', 'vx', 'vy', 't', 'c', 'a', 'T', 'l'];
  function land(n, i, t) {
    for (let k = 0; k < 9; k++) {
      const x = i % W; if (i < W || i >= N - W || x < 1 || x >= W - 1) return k > 0 ? false : true;
      if (open[type[i]]) { become(i, t); tint[i] = F.c[n]; aux[i] = F.a[n]; temp[i] = F.T[n]; moved[i] = now; if (temp[i] > 40) warm[chunkAt[i]] = 8; if (t === NITRO) ignite(i, t); return true; }
      i -= D || W; if (k === 4) i += S; }
    return F.l[n] <= 0;
  }

  /* ---- the air: one number for pressure and two for wind, for every 4 x 4 blocks ---- */
  function rewall(all) {
    for (let c = 0; c < NC; c++) {
      if (!all && !awake[c]) continue;
      const x0 = c % CW * 4, y0 = (c / CW | 0) * 4;
      for (let v = y0; v < y0 + 4 && v < AH; v++) for (let u = x0; u < x0 + 4 && u < AW; u++) {
        let s = 0; for (let y = v * 4, i = y * W + u * 4; y < v * 4 + 4; y++, i += W) s += thick[type[i]] + thick[type[i + 1]] + thick[type[i + 2]] + thick[type[i + 3]];
        wall[v * AW + u] = s >= 10 ? 1 : 0;
      }
    }
  }
  function airStep() {
    if (!(tick & 3)) rewall(false);
    let most = 0;
    const leak = cur.edges;
    for (let y = 0, a = 0; y < AH; y++) for (let x = 0; x < AW; x++, a++) {        // pressure pushes the wind
      if (wall[a]) { ax[a] = ay[a] = 0; ap[a] *= .9; continue; }
      const p = ap[a], l = x && !wall[a - 1] ? ap[a - 1] : x || !leak ? p : 0, r = x < AW - 1 && !wall[a + 1] ? ap[a + 1] : x < AW - 1 || !leak ? p : 0,
        u = y && !wall[a - AW] ? ap[a - AW] : y || !leak ? p : 0, d = y < AH - 1 && !wall[a + AW] ? ap[a + AW] : y < AH - 1 || !leak ? p : 0;
      let vx = (ax[a] + (l - r) * .2) * .985, vy = (ay[a] + (u - d) * .2) * .985;
      if ((vx > 0 && x < AW - 1 && wall[a + 1]) || (vx < 0 && x && wall[a - 1])) vx = 0;
      if ((vy > 0 && y < AH - 1 && wall[a + AW]) || (vy < 0 && y && wall[a - AW])) vy = 0;
      ax[a] = vx > 6 ? 6 : vx < -6 ? -6 : vx; ay[a] = vy > 6 ? 6 : vy < -6 ? -6 : vy;
    }
    for (let y = 0, a = 0; y < AH; y++) for (let x = 0; x < AW; x++, a++) {        // the wind moves the pressure, and carries itself along
      if (wall[a]) { bx[a] = by[a] = 0; bp[a] = ap[a]; continue; }
      const vl = x ? ax[a - 1] : 0, vr = x < AW - 1 ? ax[a + 1] : 0, vu = y ? ay[a - AW] : 0, vd = y < AH - 1 ? ay[a + AW] : 0;
      bp[a] = (ap[a] - (vr - vl + vd - vu) * .32) * .997;
      const vx = ax[a], vy = ay[a], b = (vx > .3 && x ? -1 : vx < -.3 && x < AW - 1 ? 1 : 0) + (vy > .3 && y ? -AW : vy < -.3 && y < AH - 1 ? AW : 0), c = b && !wall[a + b] ? a + b : a;
      bx[a] = vx * .62 + ax[c] * .3 + (vl + vr + (y ? ax[a - AW] : 0) + (y < AH - 1 ? ax[a + AW] : 0)) * .02;
      by[a] = vy * .62 + ay[c] * .3 + (vu + vd + (x ? ay[a - 1] : 0) + (x < AW - 1 ? ay[a + 1] : 0)) * .02;
      const m = Math.abs(bx[a]) + Math.abs(by[a]), p = Math.abs(bp[a]);
      if (m > most) most = m; if (p > most) most = p;
      if (m > .45) { const c2 = (y >> 2) * CW + (x >> 2); if (awake[c2] < 2) awake[c2] = 2; }
      if (bp[a] > 3.5) squeeze(x, y, bp[a]);
    }
    ax.set(bx); ay.set(by); ap.set(bp);
    if (most < .02) { airOn = false; ax.fill(0); ay.fill(0); ap.fill(0); }
  }
  function squeeze(x, y, p) {                           // too much pressure: weak walls burst
    const i = Math.max(1, Math.min(W - 2, x * 4 - 2 + rnd() % 8)) + W * Math.max(1, Math.min(H - 2, y * 4 - 2 + rnd() % 8)), t = type[i];
    if (press[t] > p) return;
    note(NOTE.burst); ev.crack += 2;
    if (rub[t]) become(i, rub[t]);
    const a = Math.atan2((i / W | 0) - y * 4 - 2, i % W - x * 4 - 2); fly(i, Math.cos(a) * 2.2, Math.sin(a) * 2.2);
  }
  function puff(i, p) { let a = airAt[i]; const u = D === W ? -AW : D === -W ? AW : D === 1 ? -1 : 1; for (let k = 0; k < 4 && wall[a]; k++) if (a + u >= 0 && a + u < AW * AH) a += u; ap[a] += p; airOn = true; }

  /* ---- heat walks from block to block ---- */
  function heatStep() {
    for (let c = 0; c < NC; c++) {
      if (!warm[c]) continue;
      warm[c]--;
      const cx = c % CW, cy = c / CW | 0, x0 = Math.max(1, cx * 16), x1 = Math.min(W - 1, cx * 16 + 16), y0 = Math.max(1, cy * 16), y1 = Math.min(H - 1, cy * 16 + 16);
      let hot = 0;
      for (let y = y0; y < y1; y++) for (let x = x0, i = y * W + x0; x < x1; x++, i++) {
        const t = type[i], b = t << 7, s = soak[t]; let a = temp[i];
        let j = i + 1, u = type[j], d = a - temp[j];
        if (d > .6 || d < -.6) { const q = d * flowK[b | u]; a -= q * s; temp[j] += q * soak[u]; if (q > .3 || q < -.3) { hot = 1; if ((x & 15) === 15) warm[chunkAt[j]] = 8; } }
        j = i + W; u = type[j]; d = a - temp[j];
        if (d > .6 || d < -.6) { const q = d * flowK[b | u]; a -= q * s; temp[j] += q * soak[u]; if (q > .3 || q < -.3) { hot = 1; if ((y & 15) === 15) warm[chunkAt[j]] = 8; } }
        if (t === AIR) a += (room - a) * .02; else if (a > 60 || a < -10) a += (room - a) * .0006;
        temp[i] = a;
        if (a > hotAt[t]) tooHot(i, t, a); else if (a < coldAt[t]) tooCold(i, t, a);
        if ((x === x0 && x > 1 && Math.abs(a - temp[i - 1]) > 12)) warm[c - 1] = 8;
        if ((y === y0 && y > 1 && Math.abs(a - temp[i - W]) > 12)) warm[c - CW] = 8;
      }
      if (hot) warm[c] = 8;
    }
  }
  const airNear = i => open[type[i + 1]] || open[type[i - 1]] || open[type[i + W]] || open[type[i - W]];
  function tooHot(i, t, a) {
    if (burn[i]) return;
    const r = rnd() & 255;
    switch (t) {
      case WATER: temp[i] = 100; if (r < 50 + (a - 100) * 3) { note(NOTE.boil); become(i, STEAM); puff(i, .55); ev.hiss++; } return;
      case SALTW: temp[i] = 105; if (r < 50 + (a - 105) * 3) { note(NOTE.boil2); become(i, r & 3 ? STEAM : SALT); temp[i] = 108; puff(i, .55); ev.hiss++; } return;
      case MUD: if (a > 400) { if (r < 40) { note(NOTE.bake); become(i, BRICK); } } else if (r < 3) { note(NOTE.dry); become(i, SOIL); } return;
      case SPONGE: if (aux[i]) { temp[i] = 100; if (r < 60) { const j = i + N4[r & 3]; if (type[j] === AIR) { aux[i]--; become(j, STEAM); note(NOTE.wring); wake(i); } } return; } break;
      case ACID: if (r < 40) { note(NOTE.shroomsoup); become(i, FUMES); } return;
      case URANIUM: note(NOTE.meltdown); explode(i % W, i / W | 0, 34, 6000); return;
      case ANT: case BEE: case FIREFLY: case FISH: if (r < 40) { become(i, ASH); } return;
      case CO2: case SMOKE: case STEAM: case OXYGEN: case FUMES: case FIRE: note(NOTE.plasma); become(i, PLASMA); return;
    }
    if (a > lights[t]) {
      if (boomSize[t] || airless[t] || kind[t] === KIND.GAS || airNear(i)) { if (r < 60) ignite(i, t); }
      else if (t === WOOD && r < 3) { note(NOTE.char); const T = a; become(i, COAL); temp[i] = T; }
      if (a < meltAt[t]) return;
    }
    if (a > meltAt[t]) { if (r < 70) { note(PAGE.melt[t]); meltInto(i, meltTo[t]); } return; }
    if (hotTo[t] !== undefined && a > (MATS[t].hot ? MATS[t].hot[0] : 1e9) && r < 60) {
      note(PAGE.hot[t]); const to = hotTo[t]; if (!to) { wipe(i); temp[i] = a; return; } become(i, to); if (born[to] !== born[to]) temp[i] = a; if (kind[to] === KIND.GAS) temp[i] = a;
    }
  }
  function tooCold(i, t, a) {
    if (t === MELT) { const o = aux[i]; if (a < meltAt[o] - Math.min(40, meltAt[o] * .3) && !(rnd() & 7)) { note(PAGE.set[o]); become(i, o); temp[i] = a; } return; }
    const r = rnd() & 255;
    switch (t) {
      case WATER: temp[i] = 0; if (r < 20 - a * 3) { note(NOTE.freeze); become(i, ICE); temp[i] = Math.min(-2, a); } return;
      case SALTW: if (r < 20) { note(NOTE.freeze2); become(i, ICE); temp[i] = a; } return;
      case STEAM: {
        if (r > 6) return;
        const h = D === W ? (i / W | 0) / H : D === -W ? 1 - (i / W | 0) / H : .5;
        if (h < .34 && r < 6 && !thickRoof(i)) { note(NOTE.tocloud); become(i, CLOUD); life[i] = 1; } else { note(NOTE.drop); become(i, WATER); temp[i] = 60; } return;
      }
      case CLOUD: if (r < 3) { note(NOTE.snowing); become(i, SNOW); } return;
      case CO2: if (r < 20) { note(NOTE.frostco2); become(i, DRYICE); temp[i] = a; } return;
      case GLASS: if (r < 30) { note(NOTE.crack); ev.crack++; become(i, SHARDS); temp[i] = a; } return;
      case ANT: case BEE: case FISH: case FIREFLY: if (r < 20) become(i, ICE); return;
    }
    if (r < 26 && coldTo[t]) { note(PAGE.cold[t]); become(i, coldTo[t]); temp[i] = a; }
  }
  const thickRoof = i => { for (let k = 1, j = i; k < 5; k++) { j -= D; if (j < W || j >= N - W) return false; if (!open[type[j]]) return true; } return false; };

  /* ---- electricity: a spark hops from block to block, 4 blocks in every step ---- */
  function zap(i, from) {
    const t = type[i], w = wire[t];
    if (!w) {
      if (gate[i] && gate[i] < 20) openDoor(i);
      else if (boomSize[t] || t === FUSE || t === FIREWORK || t === ID.thermite || (catches[t] && !smoky[t])) { note(NOTE.spark); ignite(i, t); }
      else if (t === CLOUD && !(rnd() & 7)) { note(NOTE.storm); become(i, STORM); life[i] = 6; }
      return;
    }
    if (spark[i]) return;
    if (t === SWITCH && !aux[i]) return;
    if (t === DIODE && i - from !== TURN[aux[i] & 3]) return;
    if (t === NOT) { if (i - from === TURN[aux[i] & 3]) { life[i] = 27; note(NOTE.flip); } return; }
    if (t === DOOR) { openDoor(i); return; }
    spark[i] = 4; next.push(i); wake(i);
    if (w === 2) powered(i, t);
  }
  function powerStep() {
    for (let k = 0; k < 4; k++) {
      const list = live.length ? live.concat(next) : next; next = []; live = [];
      for (let n = 0; n < list.length; n++) {
        const i = list[n], s = spark[i];
        if (!s) continue;
        const t = type[i], w = wire[t];
        if (s === 4) {
          if (w === 1) { zap(i + 1, i); zap(i - 1, i); zap(i + W, i); zap(i - W, i); if (t === SALTW && !(rnd() & 127)) { note(NOTE.split); become(i, rnd() % 3 ? HYDROGEN : OXYGEN); continue; } }
          else if (w === 3) zap(i + TURN[aux[i] & 3], i);
          else for (let q = 0; q < 4; q++) if (type[i + N4[q]] === t) zap(i + N4[q], i);
        }
        spark[i] = s - 1; redraw[chunkAt[i]] = 2;
        if (s > 1) live.push(i);
      }
    }
    if (live.length + next.length > 60000) { live.length = 0; next.length = 0; }
  }
  const pulse = i => { for (let k = 0; k < 4; k++) zap(i + N4[k], i); };
  function powered(i, t) {
    wake(i);
    if (t === LAMP) { life[i] = 255; note(NOTE.light); }
    else if (t === CHIME) { if (life[i] < 12) { note(NOTE.ring); let y = i / W | 0; if (type[i - W] !== CHIME) ev.notes.push(1 - y / H, tint[i] & 1); } life[i] = 24; }
    else { life[i] = 18; note(NOTE[t === HEATER ? 'heating' : t === COOLER ? 'cooling' : t === FAN ? 'blow' : 'pumping']); }
  }
  function openDoor(i) {
    note(NOTE.opendoor);
    let head = 0, tail = 0; que[tail++] = i; if (!gate[i]) { doors.push(i); wipe(i); } gate[i] = 26;
    while (head < tail && tail < 5000) { const j = que[head++]; for (let k = 0; k < 4; k++) { const q = j + N4[k]; if (type[q] === DOOR && !gate[q]) { gate[q] = 26; doors.push(q); wipe(q); que[tail++] = q; } else if (gate[q] && gate[q] < 26) { gate[q] = 26; que[tail++] = q; } } }
  }
  function doorStep() {
    let k = 0;
    for (let n = 0; n < doors.length; n++) {
      const i = doors[n];
      if (gate[i] > 1) { gate[i]--; doors[k++] = i; if (type[i] === DOOR) gate[i] = 0, k--; continue; }
      gate[i] = 0;
      if (!open[type[i]]) for (let q = 0; q < 4; q++) if (open[type[i + N4[q]]] && !gate[i + N4[q]]) { go(i, i + N4[q]); break; }
      become(i, DOOR);
    }
    doors.length = k;
  }

  /* ---- water finds its level: in pipes that are connected it ends up equally high everywhere ---- */
  function levelStep() {
    const list = wells; wells = [];
    let work = 0;
    for (const i of list) {
      const t = type[i]; if (!level[t] || work > 26000 || !D) continue;
      if (++markNo > 65000) { mark.fill(0); markNo = 1; }
      if (mark[i] === markNo) continue;
      let head = 0, tail = 0, lo = 1e9, hi = -1e9; const tops = [];
      que[tail++] = i; mark[i] = markNo;
      while (head < tail && tail < 24000) {
        const j = que[head++];
        if (open[type[j - D]] && tops.length < 3000) { const h = dy ? (j / W | 0) * dy : j % W * dx; tops.push(j); if (h < lo) lo = h; if (h > hi) hi = h; }       // a small h is high up
        for (let k = 0; k < 4; k++) { const q = j + N4[k]; if (type[q] === t && mark[q] !== markNo && speed[q] < 2) { mark[q] = markNo; que[tail++] = q; } }
      }
      work += tail;
      if (hi - lo < 2) continue;
      const from = [], to = [];
      for (const j of tops) { const h = dy ? (j / W | 0) * dy : j % W * dx; if (h === lo && from.length < 14) from.push(j); else if (h === hi && to.length < 14) to.push(j - D); }
      for (let k = 0; k < from.length && k < to.length; k++) if (open[type[to[k]]] && type[to[k]] !== VOID) { life[from[k]] = 0; go(from[k], to[k]); }
      wells.push(to.length ? to[0] : i);
    }
  }

  /* ---- everything that grows, walks, swims or runs on electricity ---- */
  function plant(i, sort, e, hue) {                     // sort: 0 tree, 1 flower, 2 grass, 3 cactus, 4 mushroom
    become(i, SPROUT); aux[i] = sort; tint[i] = hue === undefined ? rnd() & 255 : hue;
    life[i] = e || [26 + rnd() % 30, 7 + rnd() % 12, 3 + rnd() % 5, 14 + rnd() % 12, 4 + rnd() % 9][sort];
  }
  const soft = j => { const t = type[j]; return (open[t] && t !== VOID) || t === LEAF || t === WATER || t === SNOW; };
  function tip(j, sort, dir, e, hue) { become(j, SPROUT); aux[j] = sort | dir << 3; life[j] = e; tint[j] = hue; }
  function leafy(j, group) { if (type[j] !== WOOD && soft(j)) { become(j, LEAF); tint[j] = group << 6 | rnd() & 63; } }
  function crown(i, r, group) { for (let y = -r; y <= r; y++) for (let x = -r - 1; x <= r + 1; x++) if (x * x + y * y * 1.4 <= r * r + (rnd() & 3)) { const j = i + y * W + x; if (j > W && j < N - W && j % W > 0) leafy(j, group); } }
  function sprout(i) {
    wake(i);
    if ((tick + (tint[i] & 3)) & 3) return;
    const up = D ? -D : -W, sort = aux[i] & 7, dir = aux[i] >> 3 & 3, e = life[i], hue = tint[i], r = rnd(), s = r >>> 4 & 1 ? S : -S, big = r >>> 8;
    let j = i + up;
    if (sort === 0) {
      const col = hue % 11 < 6 ? 0 : hue % 11 < 8 ? 1 : hue % 11 < 9 ? 3 : 2;
      if (!dir) { if ((r & 15) < 4) j += r & 1 ? S : -S; } else j = (r & 7) < 3 ? i + (dir === 1 ? -S : S) : (r & 7) < 7 ? i + up + (dir === 1 ? -S : S) : j;
      const free = soft(j);
      become(i, WOOD);
      if (!dir) { if (e > 18 && soft(i + S)) become(i + S, WOOD); if (e > 36 && soft(i - S)) become(i - S, WOOD); }
      if (!free || e <= 3) { note(NOTE.tree); crown(i, dir ? 3 : 4 + (big & 1), col); return; }
      if (!dir && e < 34 && e > 7 && (big & 15) < 5 && soft(i + s + up)) tip(i + s + up, 0, s === S ? 2 : 1, Math.min(14, 4 + e * .4 | 0), hue);
      if (dir && !(big >>> 4 & 3)) crown(i, 2, col);
      tip(j, 0, dir, e - 1, hue);
    } else if (sort === 1) {
      const free = soft(j); become(i, LEAF); tint[i] = rnd() & 31;
      if (free && e > 1) { if (e === 5 && soft(i + s)) leafy(i + s, 0); tip(j, 1, 0, e - 1, hue); return; }
      note(NOTE.blossom); const c = hue % 6, wide = hue & 64;
      for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) { const d = Math.abs(x) + Math.abs(y); if (d > (wide ? 2 : 1)) continue; const q = i + y * W + x; if (q === i || soft(q)) { become(q, FLOWER); aux[q] = d ? c : 7; } }
    } else if (sort === 2) {
      const free = soft(j); become(i, LEAF); tint[i] = 64 | rnd() & 63; note(NOTE.grass);
      if (free && e > 1) tip((r & 7) ? j : soft(j + s) ? j + s : j, 2, 0, e - 1, hue);
      if (!dir && e > 2) for (const q of [i + s * 2, i - s * 3, i + s * 5]) if (q > W && q < N - W && soft(q) && (type[q + D] === SOIL || type[q + D] === MUD)) tip(q, 2, 1, 2 + (rnd() & 3), hue);
    } else if (sort === 3) {
      const free = soft(j); become(i, LEAF); tint[i] = 20;
      for (const q of dir ? [i + S] : [i - S, i + S]) if (soft(q)) { become(q, LEAF); tint[q] = q < i ? 44 : 4; }
      if (!free || e < 2) { note(NOTE.cactus); if (soft(i + up)) { become(i + up, FLOWER); aux[i + up] = hue % 6; } return; }
      if (!dir && (e === 9 || e === 6)) { const k = i + (e === 9 ? -S : S) * 2; if (soft(k) && soft(k + up)) { const o = i + (e === 9 ? -S : S) * 3; if (soft(o)) tip(o, 3, 1, 5, hue); become(k, LEAF); tint[k] = 20; } }
      tip(j, 3, dir, e - 1, hue);
    } else {
      const free = soft(j) || type[j] === MUSHROOM; become(i, MUSHROOM); note(NOTE.shroom);
      if (free && e > 1) { tip(j, 4, 0, e - 1, hue); return; }
      const w = 2 + (hue & 3), c = 1 + hue % 5;
      for (let y = 0; y < 3; y++) for (let x = -w + y; x <= w - y; x++) { const q = i + (dx ? x * W : x) + up * y; if (q > W && q < N - W && (q === i || soft(q))) { become(q, MUSHROOM); aux[q] = c; } }
    }
  }
  const RING = () => [-W, -W + 1, 1, W + 1, W, W - 1, -1, -W - 1];
  let ring = RING(), ringW = 0;
  const grips = (j, not) => { for (let k = 0; k < 8; k++) { const q = j + ring[k]; if (q !== not && thick[type[q]] && kind[type[q]] !== KIND.LIQUID || type[q] === LEAF) return true; } return false; };
  function antStep(i) {
    if (react(i, ANT)) return;
    wake(i);
    const t0 = type[i + D];
    if (!grips(i, i)) { if (D && (open[t0] || (kind[t0] === KIND.LIQUID && !(rnd() & 7)))) go(i, i + D); return; }
    if (kind[type[i - D]] === KIND.LIQUID && D) { if (!(rnd() & 7)) go(i, i - D); return; }
    if ((tick + tint[i]) & 1) return;
    let h = aux[i] & 7; const r = rnd(), load = life[i];
    if ((r & 31) < 5) h = h + (r & 32 ? 1 : 7) & 7;
    if (load && D && !(r >>> 6 & 7)) h = D === W ? 0 : D === -W ? 4 : D === 1 ? 6 : 2;                  // with dirt on its back: up and out
    if (!load && D && !(r >>> 6 & 7)) h = (D === W ? 4 : D === -W ? 0 : D === 1 ? 2 : 6) + [-2, -1, 0, 1, 2, 2, -2, 0][r >>> 12 & 7] & 7;
    const j = i + ring[h], t = type[j];
    if (open[t] && t !== VOID && t !== FIRE) {
      const k = j - D * 9;
      if (load && D && (r >>> 9 & 7) < 2 && k > W && k < N - W && open[type[k]] && open[type[j - D * 4]] && open[type[j - D * 2]]) { become(j, load); life[i] = 0; aux[i] = h + 4 & 7; }
      else if (grips(j, i)) { go(i, j); aux[j] = h; }
      else { if (load && (r >>> 9 & 3) === 0) { become(j, load); life[i] = 0; } aux[i] = h + (r & 64 ? 2 : 6) & 7; }
      return;
    }
    if (t === SUGAR || t === HONEY || t === SEED || t === MUSHROOM || t === FLOWER) {
      if (!(r >>> 9 & 3)) { if (speed[i] < 200) speed[i] += t === SUGAR || t === HONEY ? 25 : 10; note(t === SUGAR ? NOTE.antfood : -1); if (speed[i] >= 100) { speed[i] = 0; become(j, ANT); aux[j] = r & 7; } else wipe(j); }
    } else if ((t === SOIL || t === SAND || t === MUD || t === ASH || t === LEAF) && !load && (r >>> 9 & 7) < 3) {
      note(NOTE.dig); life[i] = t === LEAF ? 0 : t; wipe(j);
      for (let k = 0; k < 8; k++) { const q = j + ring[k]; if (type[q] === SOIL || type[q] === SAND) aux[q] = 1; }
      go(i, j); aux[j] = h; return;
    }
    aux[i] = h + (r & 128 ? 1 : 7) & 7;
  }
  const wet = t => t === WATER || t === SALTW;
  function fishStep(i) {
    if (react(i, FISH)) return;
    wake(i);
    const r = rnd(), d = i + (D || W);
    if (!wet(type[i + 1]) && !wet(type[i - 1]) && !wet(type[i + W]) && !wet(type[i - W])) {
      if (open[type[d]]) go(i, d); else if ((r & 31) === 0) { const j = i - (D || W) + (r & 64 ? S : -S); if (open[type[j]]) go(i, j); }
      if (!(r >>> 8 & 7) && ++life[i] > 90) { note(NOTE.fishdry); become(i, ASH); }
      return;
    }
    life[i] = 0;
    if ((tick + tint[i]) % 3) return;
    const s = aux[i] & 1 ? S : -S, j = i + ((r & 7) < 6 ? s : r & 8 ? W : -W), t = type[j];
    if (wet(t)) { go(i, j); if (!(r >>> 12 & 127)) aux[j] ^= 1; if (!(r >>> 19 & 1023)) { become(i, OXYGEN); } return; }
    if (t === LEAF || t === VINE || t === SEED || t === SUGAR || t === ANT || t === FLOWER || t === BUBBLE) {
      note(NOTE.fishfood); become(j, WATER); speed[i] += 20; if (speed[i] > 220) { speed[i] = 0; note(NOTE.fishkids); become(j, FISH); aux[j] = r & 1; }
    } else if ((r & 7) < 6) aux[i] ^= 1;
  }
  function fly2(i, t) {                                 // bees and fireflies
    if (react(i, t)) return;
    wake(i);
    if ((tick + tint[i]) & 1) return;
    const r = rnd(); let h = aux[i] & 7;
    if ((r & 15) < 4) h = h + (r & 16 ? 1 : 7) & 7;
    if (t === BEE && !(r >>> 5 & 7)) {
      for (let k = 0; k < 5; k++) { const x = i % W + rnd() % 41 - 20, y = (i / W | 0) + rnd() % 31 - 15; if (x > 0 && y > 0 && x < W && y < H && type[y * W + x] === FLOWER) { h = Math.round(Math.atan2(x - i % W, -(y - (i / W | 0))) / .7854) + 8 & 7; break; } }
    }
    const j = i + ring[h], tj = type[j];
    aux[i] = aux[i] & 248 | h;
    if (tj === FLOWER && t === BEE) {
      if (speed[i] < 250) speed[i]++;
      if (speed[i] > 25) { speed[i] = 0; const k = i + (D || W), what = r >>> 12 & 3 ? HONEY : SEED; if (open[type[k]]) { become(k, what); note(what === HONEY ? NOTE.honey : NOTE.pollen); } }
      aux[i] = h + 3 & 7; return;
    }
    if (open[tj] && tj !== VOID && tj !== FIRE) go(i, j); else if (tj !== FLOWER) aux[i] = h + 3 + (r >>> 20 & 1) & 7;
  }
  const PROGRAM = {
    [FIRE]: flame, [PLASMA]: flame, [SPROUT]: sprout, [ANT]: antStep, [FISH]: fishStep, [BEE]: fly2, [FIREFLY]: fly2,
    [CLOUD](i, t) {
      if (react(i, t)) return;
      wake(i);
      const r = rnd(), dark = t === STORM;
      if ((r & 8191) < (dark ? 5 : 3)) {                  // it rains from the bottom of thick clouds
        let j = i, n = 0; while (n++ < 40 && open[type[j]] && type[j] !== AIR && j > W && j < N - W) j += D || W;
        if (type[j] === AIR) { note(NOTE.rain); become(j, temp[i] < -1 ? SNOW : WATER); temp[j] = Math.min(room, temp[i]); if (!life[i]) life[i] = 6; if (--life[i] < 1) { wipe(i); return; } }
      }
      if (dark && !(r >>> 13 & 0x3ffff) && D) { strike(i); return; }
      if ((r >>> 13 & 15) > 1) return;
      const wind = Math.sin(tick / 1500 + cur.w) > -.2 ? 1 : -1, h = D ? (dy ? (dy > 0 ? (i / W | 0) / H : 1 - (i / W | 0) / H) : dx > 0 ? i % W / W : 1 - i % W / W) : .1, want = .05 + (tint[i] & 63) / 420, q = r >>> 17 & 7;
      const j = i + (q < 4 ? S * wind : q < 6 ? (h > want ? -D : h < want - .05 ? D : S * wind) : q === 6 ? S : -S);
      if (type[j] === AIR || (open[type[j]] && type[j] !== t && type[j] !== CLOUD)) go(i, j);
    },
    [BUBBLE](i, t) {
      if (react(i, t)) return;
      wake(i);
      const r = rnd();
      if (!(r & 511)) { ev.pop++; note(NOTE.pop); wipe(i); return; }
      if ((r >>> 9 & 7) > 1) return;
      const j = i + (r >>> 12 & 3 ? -(D || W) : r >>> 14 & 1 ? S : -S), tj = type[j];
      if (tj === AIR || (kind[tj] === KIND.LIQUID && tj !== SOAP_ID)) go(i, j); else if (thick[tj] && kind[tj] !== KIND.LIQUID && !(r >>> 16 & 7)) { ev.pop++; note(NOTE.pop); wipe(i); }
    },
    [WETCEM](i, t) { if (!(rnd() & 3) && ++aux[i] > 110) { note(NOTE.harden); become(i, CONCRETE); return; } wake(i); flow(i, t); },
    [URANIUM](i, t) {
      let n = 0; for (let k = 0; k < 4; k++) if (type[i + N4[k]] === URANIUM) n++;
      temp[i] += .12 + n * n * .055; warm[chunkAt[i]] = 8; wake(i);
      if (react(i, t)) return; fall(i, t);
    },
    [GOO](i, t) {
      wake(i);
      const r = rnd(), j = i + N4[r & 3], tj = type[j];
      if (!(r >>> 2 & 3)) { if (tasty[tj] && tj !== GOO) { if (!(r >>> 4 & 7)) { note(NOTE.gooeat); become(j, GOO); life[j] = 0; aux[i] = 0; } } else if (!(r >>> 7 & 15) && ++aux[i] > 60) { note(NOTE.goostarve); become(i, ASH); return; } }
      flow(i, t);
    },
    [BATTERY](i) { wake(i); if (!(tick % 12)) pulse(i); },
    [LAMP](i) { if (life[i]) { life[i] = life[i] > 9 ? life[i] - 9 : 0; wake(i); } },
    [CHIME](i) { if (life[i]) { life[i]--; wake(i); } },
    [HEATER](i) { if (life[i]) { life[i]--; wake(i); if (temp[i] < 1350) temp[i] += 26; warm[chunkAt[i]] = 8; } },
    [COOLER](i) { if (life[i]) { life[i]--; wake(i); if (temp[i] > -150) temp[i] -= 12; warm[chunkAt[i]] = 8; } },
    [TOUCH](i) {
      let on = false;
      for (let k = 0; k < 4; k++) { const d = kind[type[i + N4[k]]]; if (d === KIND.POWDER || d === KIND.LIQUID || d === KIND.BUG) on = true; }
      if (!on) { life[i] = 0; return; }
      life[i] = 20; wake(i); if (!(tick % 12)) { note(NOTE.weigh); spread(i, TOUCH); }
    },
    [THERMO](i) { if (temp[i] > 100) { life[i] = 20; wake(i); if (!(tick % 12)) { note(NOTE.feel); spread(i, THERMO); } } else { life[i] = 0; if (warm[chunkAt[i]]) wake(i); } },
    [NOT](i) {
      wake(i);
      const f = TURN[aux[i] & 3], back = i - f, side = Math.abs(f) === 1 ? W : 1;
      if (life[i]) life[i]--;
      for (const q of [back, i - side, i + side]) if (type[q] === NOT && life[q] > life[i] + 1) life[i] = life[q] - 1;
      if (!life[i] && !(tick % 12) && type[i + f] !== NOT) zap(i + f, i);
    },
    [FAN](i) {
      if (!life[i]) return;
      life[i]--; wake(i);
      const d = aux[i] & 3, f = TURN[d], j = i + f;
      if (type[j] === FAN || !open[type[j]]) return;
      let k = j; for (let n = 0; n < 7 && open[type[k]] && type[k] !== VOID; n++) { const a = airAt[k]; ax[a] += ((d === 1 ? 4 : d === 3 ? -4 : 0) - ax[a]) * .12; ay[a] += ((d === 2 ? 4 : d === 0 ? -4 : 0) - ay[a]) * .12; k += f; }
      airOn = true;
    },
    [TURBINE](i) {
      if (life[i]) { life[i]--; wake(i); }
      if (!airOn) return;
      const a = airAt[i], v = Math.max(Math.abs(ax[a]) + Math.abs(ay[a]), a ? Math.abs(ax[a - 1]) + Math.abs(ay[a - 1]) : 0, a < AW * AH - 1 ? Math.abs(ax[a + 1]) + Math.abs(ay[a + 1]) : 0);
      if (v > .4) { life[i] = 14; wake(i); if (!(tick % 12)) { note(NOTE.turn); spread(i, TURBINE); } }
    },
    [PUMP](i) {
      if (!life[i]) return;
      life[i]--; wake(i);
      const f = TURN[aux[i] & 3], from = i - f, t = type[from];
      if (t === PUMP || (kind[t] !== KIND.LIQUID && kind[t] !== KIND.GAS)) return;
      let j = i, n = 0; while (n++ < 400 && (type[j] === PUMP || (type[j] === t && kind[t] === KIND.LIQUID))) j += f;
      if (open[type[j]]) { go(from, j); speed[j] = 0; }
      else if (kind[t] === KIND.LIQUID && !sinks[1]) return;
    },
    [SOURCE](i) {
      wake(i);
      const r = rnd(), j = i + N4[r & 3], t = type[j];
      if (!aux[i]) { for (let k = 0; k < 4; k++) { const q = type[i + N4[k]]; if (q === SOURCE && aux[i + N4[k]]) { aux[i] = aux[i + N4[k]]; return; } if (q && q !== WALL && q !== VOID && q !== SOURCE && q !== DRAIN && thick[q] !== 2 | 0 || kind[q] === KIND.GAS || kind[q] === KIND.FLAME || kind[q] === KIND.BUG) { aux[i] = q; note(NOTE.copy); return; } } return; }
      if (kind[t] === KIND.LIQUID && kind[aux[i]] === KIND.GAS && !(r >>> 2 & 31)) { let k = j, n = 0; while (type[k] === t && n++ < 400) k -= D || W; if (open[type[k]] && type[k] !== VOID) { go(j, k); if (type[j] === AIR) { const T = temp[j]; become(j, aux[i]); temp[j] = T; } } return; }
      if (t === aux[i]) { if (born[t] === born[t]) temp[j] = born[t]; return; }          // (and it keeps its lava hot)
      if (t === AIR) { const c = aux[i]; if (c === ANT || c === FISH || c === BEE || c === FIREFLY) { if (r >>> 5 & 127) return; } become(j, c); if (born[c] !== born[c]) temp[j] = room; if (c === FISH || c === ANT) aux[j] = r >>> 12 & 7; }
    },
    [HOLE](i) {
      wake(i);
      const x = i % W, y = i / W | 0;
      let o = null; for (const h of found) if (Math.abs(h.sx / h.n - x) + Math.abs(h.sy / h.n - y) < 26) { o = h; break; }
      if (!o) found.push(o = { sx: 0, sy: 0, n: 0, ate: 0 });
      o.sx += x; o.sy += y; o.n++;
      const j = i + N4[rnd() & 3], t = type[j]; if (t && t !== HOLE && t !== WALL && t !== VOID) { note(NOTE.suck); wipe(j); o.ate++; }
    },
  };
  PROGRAM[STORM] = PROGRAM[CLOUD];
  const SOAP_ID = ID.soap;
  let found = [];
  function spread(i, t) { pulse(i); for (let k = 0; k < 4; k++) { let j = i + N4[k], n = 0; while (type[j] === t && n++ < 30) j += N4[k]; if (n && wire[type[j]]) zap(j, j - N4[k]); } }
  for (const t in PROGRAM) act[t] = 4;
  const PROG = Array.from({ length: 128 }, (_, t) => PROGRAM[t] || (() => {}));

  function holeStep() {                                 // black holes tear things loose, one block after the other
    const old = holes; holes = [];
    for (const o of found) {
      const h = { x: o.sx / o.n + .5, y: o.sy / o.n + .5, n: o.n, r: Math.sqrt(o.n / 3.14), ate: o.ate }, was = old.find(q => Math.hypot(q.x - h.x, q.y - h.y) < 12);
      if (was) h.ate += was.ate;
      const far = Math.min(110, 26 + h.r * 9), tries = 24 + h.n;
      for (let k = 0; k < tries; k++) {
        const a = r01() * 6.2832, d = h.r + 1 + r01() * r01() * far, x = h.x + Math.cos(a) * d | 0, y = h.y + Math.sin(a) * d | 0;
        if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) continue;
        const i = y * W + x, t = type[i]; if (t === AIR || t === WALL || t === HOLE || t === VOID || F.n > MAXF - 400) continue;
        if (kind[t] === KIND.SOLID && r01() * 6 < tough[t] * (.4 + d / far)) continue;
        note(NOTE.suck); const v = 1.5 + h.r * .06, side = 1; fly(i, (-Math.sin(a) * side * v - Math.cos(a) * .3), (Math.cos(a) * side * v - Math.sin(a) * .3)); F.a[F.n - 1] = aux[i];
      }
      if (h.ate > 260 && h.n < 180) { h.ate = 0; for (let k = 0; k < 40; k++) { const a = r01() * 6.2832, i = (h.y + Math.sin(a) * (h.r + .8) | 0) * W + (h.x + Math.cos(a) * (h.r + .8) | 0); if (i > W && i < N - W && type[i] !== HOLE && type[i] !== WALL && i % W > 0 && i % W < W - 1) { become(i, HOLE); break; } } }
      const a = (h.y >> 2) * AW + (h.x >> 2); if (a >= 0 && a < AW * AH) { ap[a] -= .25 + h.r * .05; airOn = true; }
      holes.push(h);
    }
    found = [];
  }

  /* ---- lightning ---- */
  function bolt(x0, y0, x1, y1) {
    const pts = [], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))); let off = 0, x = x0, y = y0;
    const px = -(y1 - y0) / n, py = (x1 - x0) / n;
    for (let k = 0; k <= n; k++) {
      off += (r01() - .5) * 2.4; off *= k > n * .8 ? .8 : .97;
      x = Math.round(x0 + (x1 - x0) * k / n + px * off); y = Math.round(y0 + (y1 - y0) * k / n + py * off);
      if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) { if (k > n * .5) break; continue; }
      const i = y * W + x, t = type[i];
      if (t === CLOUD && !(rnd() & 3)) { note(NOTE.storm); become(i, STORM); life[i] = 6; }
      if (catches[t] && open[t]) ignite(i, t);
      if (t === OXYGEN || t === GAS) temp[i] = 7000, warm[chunkAt[i]] = 8;
      if (!open[t] && k > 3) { pts.push(i); break; }
      pts.push(i); wake(i);
    }
    const i = pts[pts.length - 1]; if (!i) return;
    bolts.push({ pts, life: 9 }); ev.zap += 6; ev.light = 1;
    x = i % W; y = i / W | 0;
    if (!open[type[i]]) explode(x, y, 3.2, 900);
    for (let b = -3; b < 4; b++) for (let a = -3; a < 4; a++) {
      const j = i + b * W + a, d = a * a + b * b; if (d > 11 || x + a < 1 || x + a >= W - 1 || y + b < 1 || y + b >= H - 1) continue;
      const t = type[j];
      if (t === SAND && d < 8) { note(NOTE.fulgurite); become(j, GLASS); temp[j] = 700; }
      else if (wire[t]) zap(j, j); else if (catches[t] || boomSize[t]) { if (rnd() & 1) ignite(j, t); }
      temp[j] += 700; warm[chunkAt[j]] = 8;
    }
  }
  function strike(i) { let j = i, n = 0; while (open[type[j]] && n++ < 640 && j > W && j < N - W) j += D; bolt(i % W, i / W | 0, j % W + (rnd() % 9) - 4, j / W | 0); }

  /* ---- one step of the whole world ---- */
  function step() {
    if (ringW !== W) { ring = RING(); ringW = W; }
    tick++; now = tick & 255;
    aim();
    if (airOn) airStep();
    if (live.length || next.length) powerStep();
    if (doors.length) doorStep();
    if (tick & 1) heatStep();
    cellStep();
    if (found.length || holes.length) holeStep();
    if (booms.length) boomStep();
    if (F.n) flyStep();
    if (wells.length && !(tick % 3)) levelStep();
    for (let n = bolts.length - 1; n >= 0; n--) if (--bolts[n].life <= 0) { for (const i of bolts[n].pts) redraw[chunkAt[i]] = 2; bolts.splice(n, 1); }
  }
  function cellStep() {
    for (let c = 0; c < NC; c++) { const a = awake[c]; busy[c] = a; if (a) { awake[c] = a - 1; redraw[c] = 2; } }
    const tall = dy !== 0 || !D, rows = tall ? CV : CW, cols = tall ? CW : CV, end = (tall ? W : H) - 1, last = (tall ? H : W) - 1, down = D >= 0, left = tick & 1, one = tall ? 1 : W;
    for (let o = 0; o < rows; o++) {                     // from the bottom to the top, so falling things don't get in each other's way
      const row = down ? rows - 1 - o : o; let n = 0;
      for (let k = 0; k < cols; k++) if (busy[tall ? row * CW + k : k * CW + row]) ROW[n++] = k;
      if (!n) continue;
      for (let p = 0; p < CHUNK; p++) {
        const line = row * CHUNK + (down ? CHUNK - 1 - p : p);
        if (line < 1 || line >= last) continue;
        for (let q = 0; q < n; q++) {
          const k = ROW[left ? n - 1 - q : q], a = Math.max(1, k * CHUNK), b = Math.min(end, k * CHUNK + CHUNK);
          let i = tall ? line * W + (left ? b - 1 : a) : (left ? b - 1 : a) * W + line;
          for (let m = b - a, s = left ? -one : one; m > 0; m--, i += s) {
            const t = type[i];
            if (t === AIR) continue;
            const w = act[t];
            if (!w) { if (burn[i] && moved[i] !== now) burning(i, t); continue; }
            if (moved[i] === now) continue;
            if (burn[i] && smoky[t] && burning(i, t)) continue;
            if (w === 2) flow(i, t);
            else if (w === 1) { if (!((touchy[t] && react(i, t)) || (airOn && blown(i, t)))) fall(i, t); }
            else if (w === 3) drift(i, t);
            else PROG[t](i, t);
          }
        }
      }
    }
  }

  /* ---- for the page: put things into the world, look at it, keep it ---- */
  const inside = (x, y) => x > 0 && y > 0 && x < W - 1 && y < H - 1;
  function put(x, y, t, a) {                            // one block, no questions asked
    if (!inside(x, y)) return;
    const i = y * W + x; become(i, t); if (born[t] !== born[t]) temp[i] = room; gate[i] = 0;
    if (a !== undefined) aux[i] = a; else if (t === FISH || t === ANT || t === BEE || t === FIREFLY) aux[i] = rnd() & 7;
    if (t === CLOUD || t === STORM) life[i] = 6;
    if (t === PORTB || t === PORTA) outs = null;
  }
  function flood(x, y, fn, max = 60000) {               // every connected block of the same kind (switches, the bucket tool)
    if (!inside(x, y)) return 0;
    const t = type[y * W + x]; if (++markNo > 65000) { mark.fill(0); markNo = 1; }
    let head = 0, tail = 0; que[tail++] = y * W + x; mark[que[0]] = markNo;
    while (head < tail && tail < max) { const j = que[head++]; for (let k = 0; k < 4; k++) { const q = j + N4[k], qx = q % W; if (type[q] === t && mark[q] !== markNo && qx > 0 && qx < W - 1 && q > W && q < N - W) { mark[q] = markNo; que[tail++] = q; } } }
    const list = Array.from(que.subarray(0, tail)); if (fn) list.forEach(fn); return list.length;
  }
  const KEEP = ['type', 'tint', 'aux', 'life', 'burn', 'temp', 'gate'];
  const snapshot = () => { const s = { w: W, h: H, gx: cur.gx, gy: cur.gy, edges: cur.edges, sky: cur.sky, room }; for (const k of KEEP) s[k] = cur[k].slice(); return s; };
  function restore(s) {
    if (s.w !== W || s.h !== H) return false;
    for (const k of KEEP) cur[k].set(s[k]);
    spark.fill(0); speed.fill(0); ap.fill(0); ax.fill(0); ay.fill(0); cur.gx = s.gx; cur.gy = s.gy; setEdges(s.edges); cur.sky = s.sky; cur.room = s.room; use(cur); return true;
  }
  function setEdges(v) { cur.edges = v ? 1 : 0; const t = v ? VOID : WALL; for (let x = 0; x < W; x++) type[x] = type[N - 1 - x] = t; for (let y = 0; y < H; y++) type[y * W] = type[y * W + W - 1] = t; awake.fill(3); }
  function setGravity(x, y) { cur.gx = x; cur.gy = y; awake.fill(3); aim(); }
  function clear() { for (let i = 0; i < N; i++) if (i > W && i < N - W && i % W && i % W < W - 1) { type[i] = AIR; burn[i] = spark[i] = gate[i] = 0; temp[i] = room; } ap.fill(0); ax.fill(0); ay.fill(0); use(cur); }

  // a world as bytes: what every block is, plus the little extras some of them need (which way a fan blows, what a source makes …)
  const EXTRA = u8(); for (const t of [SOURCE, LAMP, DIODE, NOT, FAN, PUMP, BELT, SWITCH, MELT, SPONGE, LEAF, FLOWER, MUSHROOM, SPROUT, SOIL, SAND, ANT, FISH]) EXTRA[t] = 1;
  const SKIES = ['night', 'day', 'dusk', 'space', 'cave', 'plain'];
  const HEAD = 10;
  function encode(warmth) {
    const n = (W - 2) * (H - 2), out = new Uint8Array(HEAD + n * (warmth ? 3 : 2));
    out.set([1, W & 255, W >> 8, H & 255, H >> 8, Math.round(cur.gx * 100) + 100, Math.round(cur.gy * 100) + 100, cur.edges, Math.max(0, SKIES.indexOf(cur.sky)), Math.round(room) + 100]);
    for (let y = 1, k = HEAD; y < H - 1; y++) for (let x = 1; x < W - 1; x++, k++) {
      const i = y * W + x, t = gate[i] ? DOOR : type[i]; out[k] = t;
      if (EXTRA[t]) out[k + n] = t === LEAF ? tint[i] >> 6 : aux[i];
      if (warmth) { const b = born[t] === born[t] ? born[t] : room, d = temp[i] - b; if (Math.abs(d) > 25) out[k + 2 * n] = Math.max(1, Math.min(255, Math.round(d / 25) + 128)); }
    }
    return out;
  }
  function decode(b) {                                  // careful: these bytes can come from anybody's link
    if (!b || b.length < HEAD || b[0] !== 1) return null;
    const w = b[1] | b[2] << 8, h = b[3] | b[4] << 8, n = (w - 2) * (h - 2);
    if (w < 64 || h < 64 || w > 640 || h > 640 || w & 3 || h & 3 || b.length < HEAD + n * 2) return null;
    const o = make(w, h, Math.max(-60, Math.min(60, b[9] - 100))), was = cur, T = b.length >= HEAD + n * 3;
    use(o); o.gx = Math.max(-1, Math.min(1, (b[5] - 100) / 100)); o.gy = Math.max(-1, Math.min(1, (b[6] - 100) / 100)); o.sky = SKIES[b[8]] || 'night';
    for (let y = 1, k = HEAD; y < h - 1; y++) for (let x = 1; x < w - 1; x++, k++) {
      const t = b[k]; if (!t || t >= MATS.length) continue;
      put(x, y, t); const i = y * w + x, e = b[k + n];
      if (EXTRA[t]) { if (t === LEAF) tint[i] = (e & 3) << 6 | tint[i] & 63; else aux[i] = (t === SOURCE || t === MELT) && e >= MATS.length ? 0 : e; }
      if (t === MELT) temp[i] = (meltAt[aux[i]] < 1e9 ? meltAt[aux[i]] : 1000) + 200;
      if (t === SPROUT) life[i] = 12;
      if (T && b[k + 2 * n]) temp[i] = (born[t] === born[t] ? born[t] : room) + (b[k + 2 * n] - 128) * 25;
    }
    setEdges(b[7]); if (was) use(was);
    return o;
  }
  function aside(fn) {                                  // do something in another world, then come back as if nothing had happened
    const was = cur, n = F.n, keep = FK.map(k => F[k].slice(0, n)), s = seed; let out;
    try { out = fn(); } finally { if (was) { use(was); FK.forEach((k, q) => F[k].set(keep[q])); F.n = n; } seed = s; }
    return out;
  }
  return {
    aside, make, use, step, put, become, wipe, plant, explode, bolt, zap, ignite, pulse, flood, snapshot, restore, setEdges, setGravity, clear, encode, decode, note, fly, toss, light, inside, wake,
    F, SPARK, SKIES, ev, seen, news, open, kind, born, ROOM, CHUNK,
    get cur() { return cur; }, get W() { return W; }, get H() { return H; }, get tick() { return tick; }, get bolts() { return bolts; }, get holes() { return holes; }, get airOn() { return airOn; }, get D() { return D; }, get room() { return room; },
    wind(x, y, vx, vy, r) { for (let b = -r; b <= r; b += 4) for (let a = -r; a <= r; a += 4) if (a * a + b * b <= r * r && inside(x + a, y + b)) { const q = airAt[(y + b) * W + x + a]; ax[q] += vx; ay[q] += vy; } airOn = true; },
    warmth(x, y, r, d) { for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (a * a + b * b <= r * r && inside(x + a, y + b)) { const i = (y + b) * W + x + a; temp[i] = Math.max(-220, Math.min(5000, temp[i] + d)); warm[chunkAt[i]] = 8; wake(i); } },
    seeds(s) { seed = s | 1; },
  };
})();
if (typeof module !== 'undefined') module.exports = Engine;
