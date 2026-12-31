'use strict';
// Sky Hop, what comes towards you: short recipes become gates, winds, lakes, stars and gems. The same number always makes the same sky.
const Levels = (() => {
  const R = typeof Rules !== 'undefined' ? Rules : require('./rules.js'), { GROUND, DT, WORLDS, dice, mid } = R;
  // ✏️ EDIT: how fast each world goes by (v), the room between two gates (sp) and how far up or down the next gate may be (D)
  const FEEL = [{ v: 150, sp: 236, D: 165 }, { v: 152, sp: 240, D: 150 }, { v: 118, sp: 222, D: 105 }, { v: 148, sp: 236, D: 145 }, { v: 168, sp: 262, D: 155 }, { v: 134, sp: 250, D: 92 }];
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));

  // The builder: b.x is where the next thing goes, b.y the height the way is at, L.line the way through (for gems, stars and the robot)
  function builder(seed, lean) {
    const L = { seed, parts: [], solids: [], zones: [], picks: [], flips: [], marks: [], line: [[0, 280]], len: 0, boss: null, end: 0 };
    return { L, rnd: dice(seed), gem: dice(seed ^ 5150), lean, x: 430, y: 290, up: 1, w: 0, gap: 200, last: 0 };
  }
  function world(b, w, v, gap) { const f = FEEL[w], q = v / f.v; b.w = w; b.v = v; b.gap = gap; b.sp = f.sp * (1 + (q - 1) * .75); b.D = f.D; b.k = f.D / 165; b.L.parts.push({ x: b.L.parts.length ? b.x - 210 : 0, w, v }); }
  // When will a flyer be at x? (its speed never depends on the taps, so this is the same for everybody)
  function when(L, x) { let t = 0; for (let i = 0; i < L.parts.length; i++) { const p = L.parts[i], e = Math.min(x, L.parts[i + 1] ? L.parts[i + 1].x : x); if (e <= p.x) break; let far = e - p.x; for (const z of L.zones) if (z.k === 'fast') { const q = Math.min(e, z.x + z.w) - Math.max(p.x, z.x); if (q > 0) far -= q * (1 - 1 / z.f); } t += far / (p.v * DT); } return t; }

  function solid(b, o, way) {   // puts one thing down and remembers where to fly
    o.x = b.x; b.L.solids.push(o); const c = o.x + o.w / 2, y = way === undefined ? mid(o, when(b.L, c)) : way; b.L.line.push([c, y, o.h || 0, o.w]); b.y = y; if (!o.q) b.L.marks.push(o.x + o.w); b.x += b.sp;
  }
  function gate(b, y, o = {}) { const h = o.h || b.gap, a = o.amp || 0; solid(b, { k: 'gate', w: 64, h, amp: 0, per: 1, ph: 0, ...o, y: lim(y, 52 + h / 2 + a, GROUND - 32 - h / 2 - a) }); }
  function aim(b, big = 1) { const lo = 52 + b.gap / 2, hi = GROUND - 32 - b.gap / 2; let y, n = 0; do y = b.y + (b.rnd() * 2 - 1) * b.D * big; while ((y < lo || y > hi || Math.abs(y - b.y) < 26) && ++n < 30); return lim(y, lo, hi); }
  const zone = (b, k, o, make) => { const z = { k, x: b.x - b.sp * .42, w: 0, ...o }; b.L.zones.push(z); make(); z.w = b.x - b.sp * .72 - z.x; b.L.zones.sort((p, q) => p.x - q.x); };
  const slow = b => WORLDS[b.w].slow, side = b => b.y > 290 ? -1 : 1;

  // ---------- The letters of a recipe. n = how many ----------
  const MAKE = {
    g(b, n) { while (n--) gate(b, aim(b)); },                                                                                          // gates
    s(b, n) { const d = side(b), sp = b.sp; b.sp *= .74; while (n--) gate(b, b.y + d * 48 * b.k); b.sp = sp; b.x += sp * .26; },          // stairs
    z(b, n) { let d = side(b); while (n--) { gate(b, 288 + d * b.D * .6); d = -d; } },                                                  // high, low, high, low
    m(b, n) { while (n--) gate(b, aim(b, .7), { amp: (30 + b.rnd() * 26) * (b.k + 1) / 2, per: Math.round((140 + b.rnd() * 60) * slow(b)), ph: b.rnd() }); },      // moving gates
    p(b, n) { while (n--) gate(b, aim(b, .8), { h: b.gap + 20, sq: 46, per: Math.round((120 + b.rnd() * 50) * slow(b)), ph: b.rnd() }); },                      // gates that open and close
    t(b, n) { const sp = b.sp, h = Math.max(b.gap, 146) + 14; b.sp = 104; let d = side(b); for (let i = 0; i < n; i++) { gate(b, i ? b.y + d * (16 + b.rnd() * 18) * (b.k + 1) / 2 : aim(b, .7), { w: 104, h, q: i % 2 ? 0 : 1, t: 1 }); if (b.rnd() < .4 || b.y < 170 || b.y > 400) d = b.y < 170 ? 1 : b.y > 400 ? -1 : -d; } b.sp = sp; b.x += sp - 104; },   // a tunnel
    b(b, n) { while (n--) { const h = 116 + b.rnd() * 44, y = 262 + b.rnd() * 60, over = Math.abs((y - h / 2 + 22) / 2 - b.y) < Math.abs((y + h / 2 + GROUND) / 2 - b.y); solid(b, { k: 'block', w: 60, h, y, amp: 0, per: 1, ph: 0 }, over ? (y - h / 2 + 22) / 2 : (y + h / 2 + GROUND) / 2); } },   // floating blocks: over or under
    o(b, n) { const sp = b.sp; b.sp *= .82; while (n--) { const o = { k: 'ball', w: 44, y: 285, amp: 110 + b.rnd() * 40, per: Math.round((150 + b.rnd() * 60) * slow(b)), ph: b.rnd() }, y = mid(o, when(b.L, b.x + 22)); solid(b, o, y > 285 ? y - 135 : y + 135); } b.sp = sp; },   // things that swing up and down
    U(b, n) { zone(b, 'wind', { a: -.56 * WORLDS[b.w].g }, () => { while (n--) gate(b, aim(b), { h: b.gap + 8 }); }); },                   // wind from below: light, long hops
    D(b, n) { zone(b, 'wind', { a: .46 * WORLDS[b.w].g }, () => { while (n--) gate(b, aim(b, .85), { h: b.gap + 4 }); }); },               // wind from above: heavy, tap faster
    F(b, n) { const sp = b.sp; zone(b, 'fast', { f: 1.35 }, () => { b.sp *= 1.24; while (n--) gate(b, aim(b, .9)); b.sp = sp; }); },        // wind from behind: everything is faster
    w(b, n) { const sp = b.sp; b.sp *= 1.12; zone(b, 'pool', { y: 318 }, () => { while (n--) gate(b, b.rnd() < .5 ? 195 : 425, { h: b.gap + 14 }); }); b.sp = sp; },   // a lake: under the top you swim
    v(b) { b.L.flips.push(b.x - b.sp * .3); b.up = -b.up; b.x += b.sp * .42; },                                                          // upside down
    _(b, n) { b.x += b.sp * .4 * n; },                                                                                                  // a rest
  };
  const cook = (b, text) => { for (const w of text.split(' ')) MAKE[w[0]](b, +w.slice(1) || 1); };

  // Gems show the way, three between two gates
  function gems(b, from) {
    const l = b.L.line; for (let i = Math.max(1, from); i < l.length; i++) {
      const [x0, y0, , w0 = 0] = l[i - 1], [x1, y1, , w1 = 0] = l[i], a = x0 + w0 / 2 + 26, e = x1 - w1 / 2 - 26, r = b.gem(); if (e - a < 60 || r > .7) continue;
      if (!b.lean) for (const f of [0, .5, 1]) b.L.picks.push({ k: 'gem', x: a + (e - a) * f, y: y0 + (y1 - y0) * (.18 + f * .64) - (f === .5 ? 12 : 0) });
    }
  }
  // Three stars, always a little off the easy way
  function stars(b, list) {
    const l = b.L.line, rnd = dice(b.L.seed ^ 909);
    list.forEach((f, n) => {
      const i = Math.min(l.length - 2, 1 + Math.floor((l.length - 1) * f)), [x, y, h] = l[i], [x1, y1] = l[i + 1], up = rnd() < .5 ? -1 : 1, inside = h > 120 && rnd() < .5;
      const p = inside ? { x, y: y + up * (h / 2 - 27) } : { x: (x + x1) / 2, y: lim((y + y1) / 2 + up * 104 * (b.k + 1) / 2, 66, GROUND - 60) };
      b.L.picks = b.L.picks.filter(q => Math.abs(q.x - p.x) > 34 || Math.abs(q.y - p.y) > 34); b.L.picks.push({ k: 'star', n, ...p });
    });
  }
  const sort = L => { L.picks.sort((p, q) => p.x - q.x); return L; };

  // ---------- 48 levels in 6 worlds ----------
  // ✏️ EDIT: [name, recipe]. g gates · s stairs · z high and low · m moving gates · p open and close · t tunnel · b floating blocks · o swinging things · U D F wind from below, above, behind · v upside down · w a lake · _ a rest
  const LIST = [
    ['First hops', 'g5'], ['Up the hill', 's4 g3'], ['High and low', 'g2 z4 g2'], ['Block party', 'g2 b2 g2 b2'], ['Swinging gates', 'g2 m3 g2 m1'], ['The long barn', 'g2 t4 g2 t3'], ['Hill run', 'z3 m2 t3 b1 s3'], ['Huff the cloud', 'g3', 'huff'],
    ['A little lift', 'g2 U3 g2'], ['Heavy air', 'g2 D3 g2'], ['Up and down', 'U2 D2 U2 D2'], ['Wind in your back', 'g2 F4 g2'], ['Rope bridges', 'm2 U3 m2'], ['Narrow canyon', 't4 U2 t3 g1'], ['The great gust', 'U2 F3 D2 z3'], ['Twirl the whirlwind', 'U2 D1', 'twirl'],
    ['First dive', 'g6'], ['Jelly garden', 'g2 o3 g2'], ['Coral stairs', 's4 z3 g1'], ['Bubble lift', 'U3 g2 U2'], ['Sea tunnel', 't6 g2 t3'], ['The strong current', 'F4 o2 D2'], ['Jelly crowd', 'o3 m2 o2 z2'], ['Squiggle the squid', 'g2 o1', 'squiggle'],
    ['Lamp on', 'g6'], ['Bat stairs', 's3 o3 g2'], ['The low way', 't5 g2 t3'], ['Breathing rocks', 'p3 g2 p3'], ['The hidden lake', 'w3 g1 w3'], ['Warm air', 'U3 t3 U2 o2'], ['Lost in the dark', 't4 m3 p2 o2'], ['Flapjack the bat', 'g2 o1', 'flapjack'],
    ['First thunder', 'g3 z4'], ['Rain on top', 'D3 g2 D3'], ['Racing the storm', 'F4 m2 F3'], ['Spark balls', 'o3 b2 o3'], ['Between the clouds', 't5 D2 p2'], ['The flooded road', 'w3 F3 w2'], ['Eye of the storm', 'F3 z3 m2 D3'], ['Rumble the thunder', 'z2 D1', 'rumble'],
    ['Light as a feather', 'g6'], ['Rocks ahead', 'o4 g3'], ['Upside down', 'g2 v g3 v g2'], ['Old station', 't6 v t4'], ['Moving station', 'm3 v m3 v'], ['The other way', 'v z3 v o3 v s3'], ['Far from home', 't4 m2 v p3 v o2 z2'], ['Gulp the black hole', 'g2 v g1 v', 'gulp'],
  ];
  // The robots found these: how wide the gates are and how fast it goes, so that every level is a bit harder than the one before (tools: tune)
  const GAPS = [296,284,272,255,255,255,259,231,261,259,261,196,261,247,261,255,138,138,138,144,148,138,138,199,164,158,188,176,150,257,176,199,158,152,166,199,178,140,148,199,140,140,138,144,138,140,138,199], SEEDS = [100,101,102,151,104,105,154,107,204,109,254,111,256,113,114,163,116,261,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,279,136,137,138,139,140,285,142,239,144,193,146,147];
  function level(i, lean, o = {}) {
    const [name, text, boss] = LIST[i], w = i >> 3, b = builder(o.seed || SEEDS[i] || 100 + i, lean);
    world(b, w, FEEL[w].v * (i < 3 ? .84 + i * .04 : 1 + (i % 8) * .008), o.gap || GAPS[i] || 200); cook(b, text); if (b.up < 0) MAKE.v(b);
    gems(b, 1); stars(b, boss ? [.6] : [.22, .52, .84]); b.L.len = b.x - b.sp * .25; b.L.boss = boss || null; b.L.name = name; return sort(b.L);
  }

  // ---------- The endless flight: the world changes after every ten gates, and it goes on for as long as you can ----------
  const TOUR = [['g3', 's3', 'z3', 'm2', 'b2', 't4'], ['U3', 'D2', 'F3', 'g2', 'm2', 'z2'], ['g3', 'o2', 's3', 'U2', 't4', 'z2'], ['g3', 'o2', 'p2', 't4', 'w2', 'b1'], ['z3', 'D2', 'o2', 'F3', 'p2', 'm2'], ['g3', 'o2', 'm2', 'v g2 v', 't4', 'z2']];
  // ✏️ EDIT: the size of the gates in the first world and how much smaller they get from world to world
  const TOUR_GAP = 200, TOUR_LESS = 7, TOUR_MIN = 146;
  function tour(seed, o = {}) {
    const b = builder(seed, o.lean), L = b.L; let n = 0, order = [];
    L.more = () => {
      if (!order.length) { order = [0, 1, 2, 3, 4, 5]; if (n || o.mix) for (let i = 5; i > 0; i--) { const j = Math.floor(b.rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } if (n && order[0] === b.w) order.push(order.shift()); }
      const w = order.shift(), from = L.line.length, marks = L.marks.length + 10; if (n) b.x += 190;
      world(b, w, FEEL[w].v * Math.min(1.3, .96 + n * .025), Math.max(TOUR_MIN, TOUR_GAP - n * TOUR_LESS)); n++;
      if (n === 1) cook(b, 'g2'); let last = ''; while (L.marks.length < marks) { const t = TOUR[w][Math.floor(b.rnd() * TOUR[w].length)]; if (t !== last) cook(b, last = t); }
      gems(b, from); L.end = b.x; sort(L);
    };
    L.more(); return L;
  }

  // ---------- Your own levels: one letter per place, all the same distance ----------
  // [piece, height 0 to 9, size 0 to 4]. Pieces: g gate · m moving · p open and close · b block · o swinging thing · t tunnel · U D F wind · v upside down · w lake · * star · _ nothing
  function own(m, lean) {
    const b = builder(m.s || 7, lean), w = lim(m.w | 0, 0, 5); world(b, w, FEEL[w].v * [.8, 1, 1.2][lim(m.v | 0, 0, 2)], 180); b.sp *= .82; let stars = 0; const sp = b.sp, open = {}; b.L.at = [];
    const done = k => { if (open[k]) { open[k].w = b.x - sp * .5 - open[k].x; delete open[k]; } };
    m.c.forEach(([k, y0, z0], i) => {
      const y = 95 + lim(y0 | 0, 0, 9) * 43, h = 130 + lim(z0 | 0, 0, 4) * 26, x = b.x; b.L.at.push(x - (k === 't' && i && m.c[i - 1][0] === 't' ? sp - 104 : 0));
      if ('UDFw'.includes(k)) { if (open[k]) done(k); else { const o = k === 'U' ? { k: 'wind', a: -.56 * WORLDS[w].g } : k === 'D' ? { k: 'wind', a: .46 * WORLDS[w].g } : k === 'F' ? { k: 'fast', f: 1.35 } : { k: 'pool', y: 318 }; b.L.zones.push(open[k] = { ...o, x: x - sp * .5, w: 0 }); } b.x += sp * .5; }
      else if (k === 'g') gate(b, y, { h }); else if (k === 'm') gate(b, y, { h, amp: 44, per: Math.round(160 * slow(b)), ph: i * .37 % 1 }); else if (k === 'p') gate(b, y, { h: h + 16, sq: 46, per: Math.round(140 * slow(b)), ph: i * .37 % 1 });
      else if (k === 't') { const joined = i && m.c[i - 1][0] === 't'; if (joined) b.x -= sp - 104; b.sp = 104; gate(b, y, { w: 104, h: h + 10, t: 1 }); b.sp = sp; b.x += sp - 104; }
      else if (k === 'b') solid(b, { k: 'block', w: 60, h: 70 + z0 * 26, y, amp: 0, per: 1, ph: 0 }, y > 290 ? (y - 35 - z0 * 13) / 2 + 11 : (y + 35 + z0 * 13 + GROUND) / 2);
      else if (k === 'o') { const o = { k: 'ball', w: 44, y: 285, amp: 60 + z0 * 24, per: Math.round(170 * slow(b)), ph: y0 / 10 }, q = mid(o, when(b.L, x + 22)); solid(b, o, q > 285 ? q - 135 : q + 135); }
      else if (k === 'v') { b.L.flips.push(x); b.up = -b.up; b.x += sp * .5; } else { if (k === '*' && stars < 3) b.L.picks.push({ k: 'star', n: stars++, x, y }); b.x += sp * .6; }
    });
    for (const k in open) done(k); b.L.zones = b.L.zones.filter(z => z.w > 0).sort((p, q) => p.x - q.x); gems(b, 1); b.L.len = b.x + 20; b.L.stars = stars; b.L.name = m.n || 'My level'; return sort(b.L);
  }
  // The flight of the day: the date throws the dice, so it's the same for everybody
  const daily = day => { const r = dice(R.hash('sky hop ' + day)), ids = Object.keys(R.FLYERS); return { day, seed: R.hash('sky ' + day), fly: ids[Math.floor(r() * ids.length)] }; };
  return { FEEL, LIST, GAPS, SEEDS, level, tour, own, daily, when };
})();
if (typeof module !== 'undefined') module.exports = Levels;
