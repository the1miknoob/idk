'use strict';
// Sky Hop, the rules of flying: fixed steps (60 a second), plain data, no screen. The page, the helper robot and the tests in Node all use this file.
// Only + - * / and floor, min, max, abs in here, no sin or pow: that's why the same taps give the same flight on every device.
const Rules = (() => {
  const DT = 1 / 60, H = 600, GROUND = 540, TOP = 22;
  // ✏️ EDIT: how each world feels. g = weight, hop = how strong a tap is, max = fastest fall, drag = how thick the air is, slow = how calm a boss is there, add = a tap pushes you a bit instead of starting a new hop
  const WORLDS = [
    { id: 'hills', name: 'Green hills', g: 1500, hop: 430, max: 900, drag: 0, slow: 1 },
    { id: 'canyon', name: 'Windy canyon', g: 1500, hop: 430, max: 900, drag: 0, slow: 1 },
    { id: 'reef', name: 'Deep reef', g: 560, hop: 240, max: 150, drag: 1, slow: 1.45 },
    { id: 'cave', name: 'Dark cave', g: 1350, hop: 405, max: 800, drag: 0, slow: 1 },
    { id: 'storm', name: 'Thunder sky', g: 1700, hop: 455, max: 950, drag: 0, slow: 1 },
    { id: 'space', name: 'Deep space', g: 430, hop: 200, max: 320, drag: 0, slow: 1.5, add: 1 },
  ];
  // ✏️ EDIT: the flyers. r = how big, g = how heavy, hop = how strong a tap is, kind = what a tap does
  const FLYERS = {
    blip: { r: 15, g: 1, hop: 1, kind: 'hop' },                       // the one you know
    pim: { r: 10, g: .92, hop: .8, kind: 'hop' },                     // tiny, with tiny hops
    klonk: { r: 18, g: 1.25, hop: 1.12, kind: 'hop', shield: 1 },     // heavy, but its helmet takes one bump
    gliss: { r: 14, g: 1, hop: 1, kind: 'glide', hold: 1 },           // hold: sink slowly
    puff: { r: 17, kind: 'lift', hold: 1 },                           // hold: rise, let go: sink
    topsy: { r: 15, kind: 'flip' },                                   // a tap turns up and down around
    boing: { r: 16, g: 1.05, hop: 1.05, kind: 'bounce' },             // floors and ceilings only make it bounce
    zig: { r: 12, kind: 'zig' },                                      // always slanted, a tap changes the direction
  };
  // ✏️ EDIT: the bosses. hp = how many sparks it takes, pace = steps between two tricks, wall = how wide the gap in its walls is, do = its tricks, one after the other
  const BOSSES = {
    huff: { name: 'Huff', hp: 3, pace: 100, wall: 236, do: ['wall', 'aim', 'wall', 'spark'] },
    twirl: { name: 'Twirl', hp: 3, pace: 106, wall: 236, do: ['gustup', 'wall', 'aim', 'gustdown', 'wall', 'spark'] },
    squiggle: { name: 'Squiggle', hp: 4, pace: 92, wall: 218, do: ['wall', 'aim', 'wall', 'fan', 'spark'] },
    flapjack: { name: 'Flapjack', hp: 4, pace: 98, wall: 216, do: ['aim', 'aim', 'fan', 'spark', 'wall', 'aim', 'wall', 'spark'] },
    rumble: { name: 'Rumble', hp: 4, pace: 94, wall: 216, do: ['beam', 'aim', 'beam', 'spark', 'bands', 'wall', 'beam', 'spark'] },
    gulp: { name: 'Gulp', hp: 5, pace: 64, wall: 180, do: ['fan', 'wall', 'flip', 'spark', 'beam', 'aim', 'flip', 'wall', 'spark'] },
  };
  // What happened in a step (added up in s.ev)
  const EV = { HOP: 1, GATE: 2, GEM: 4, STAR: 8, CRASH: 16, WIN: 32, FLIP: 64, BUMP: 128, SPARK: 256, WARN: 512, WORLD: 1024, BOSS: 2048, BOUNCE: 4096, SHOOT: 8192 };

  // ---------- Dice: the same number always throws the same row ----------
  function next(s) { s.r = (s.r + 0x6D2B79F5) | 0; let t = Math.imul(s.r ^ (s.r >>> 15), 1 | s.r); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  const dice = seed => { const s = { r: seed | 0 }; return () => next(s); };
  const hash = text => { let h = 2166136261; for (const c of String(text)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h | 0; };

  const wave = p => { const q = p - Math.floor(p), t = 1 - 4 * Math.abs(q - .5); return t * (1.5 - .5 * t * t); };   // swings from -1 to 1 and back
  const mid = (o, t) => o.amp ? o.y + o.amp * wave(t / o.per + o.ph) : o.y;                                             // where a thing (or the middle of a gap) is right now
  const gap = (o, t) => o.sq ? o.h - o.sq * (1 + wave(t / o.per + o.ph)) * .5 : o.h;                                    // sq: a gate that opens and closes
  // Does a ball touch a box? 0 no · 1 from the side · 2 landed on top · 3 from below
  function touch(x, y, r, l, t, e, b) {
    const dx = x - Math.max(l, Math.min(x, e)), dy = y - Math.max(t, Math.min(y, b));
    return dx * dx + dy * dy >= r * r ? 0 : Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 2 : 3) : 1;
  }

  // ---------- One flight ----------
  function start(L, fly = 'blip', o = {}) {
    const F = FLYERS[fly];
    return { t: 0, x: o.x || 0, y: 280, v: 0, up: 1, turn: 1, hold: 0, fly, p: 0, i: 0, z: 0, f: 0, k: 0, n: 0, stars: 0, gems: 0, got: [], shield: (F.shield || 0) + (o.shield || 0), safe: 0, over: 0, ev: 0, why: null, boss: null, r: L.seed ^ 77 };
  }
  // Touched something: it's over, or the helmet (or a bubble) takes it. how: see touch()
  function bump(s, F, W, how, why, edge) {
    if (s.safe > 0) { if (s.safe < 3) s.safe = 3; return; }
    if (F.kind === 'bounce' && how > 1) { s.y = how === 2 ? edge - F.r : edge + F.r; s.v = how === 2 ? -W.hop * .72 : Math.max(60, Math.abs(s.v) * .5); s.ev |= EV.BOUNCE; return; }
    if (s.shield > 0) { s.shield--; s.safe = 80; s.ev |= EV.BUMP; return; }
    s.over = 1; s.why = why; s.ev |= EV.CRASH;
  }
  function box(s, F, W, l, t, e, b, why) { const how = touch(s.x, s.y, F.r, l, t, e, b); if (how) bump(s, F, W, how, why, how === 2 ? t : b); }

  function step(L, s, down) {
    s.ev = 0; if (s.over) return s;
    const F = FLYERS[s.fly], press = down && !s.hold; s.hold = down ? 1 : 0; s.t++;
    if (L.more && s.x + 1900 > L.end) L.more();                                             // an endless flight grows while you fly
    while (s.p + 1 < L.parts.length && s.x >= L.parts[s.p + 1].x) { s.p++; s.ev |= EV.WORLD; }
    const P = L.parts[s.p]; let W = WORLDS[P.w], wind = 0, fast = 1;
    for (let i = s.z; i < L.zones.length; i++) {
      const z = L.zones[i]; if (z.x > s.x) break; if (z.x + z.w <= s.x) { if (i === s.z) s.z++; continue; }
      if (z.k === 'wind') wind += z.a; else if (z.k === 'fast') fast = z.f; else if (s.y > z.y) W = WORLDS[2];   // (a lake: under its top you swim)
    }
    if (s.boss) wind += s.boss.wind;
    while (s.f < L.flips.length && s.x >= L.flips[s.f]) { s.f++; s.up = -s.up; s.ev |= EV.FLIP; }
    s.x += P.v * fast * DT;
    // Up and down: this is where the flyers differ
    if (press) s.ev |= EV.HOP;
    if (F.kind === 'zig') { if (press) s.turn = -s.turn; s.v = s.turn * s.up * W.hop * .62 + wind * .09; }
    else if (F.kind === 'flip') {
      if (press) { s.turn = -s.turn; s.v *= .3; }
      const m = W.hop * .85; s.v += (W.g * .72 * s.turn * s.up + wind * .7) * DT; s.v = Math.max(-m, Math.min(m, s.v));
    } else if (F.kind === 'lift') {
      const m = Math.min(W.max, W.hop * .68); s.v += ((s.hold ? -.7 : .6) * W.g * s.up + wind * .6) * DT; s.v = Math.max(-m, Math.min(m, s.v));
    } else {
      let d = s.v * s.up; if (press) d = W.add ? Math.max(-W.hop * 1.3, d - W.hop * F.hop) : -W.hop * F.hop;
      d += (W.g * F.g + wind * s.up) * DT; if (W.drag) d -= d * W.drag * DT; d = Math.min(d, W.max);
      if (F.kind === 'glide' && s.hold && d > 0) d = Math.min(d, W.hop * .16);
      s.v = d * s.up;
    }
    s.y += s.v * DT; if (s.safe > 0) s.safe--;
    // The side you fall to hurts, the other side only stops you
    const low = GROUND - F.r, high = TOP + F.r;
    if (s.up > 0 ? s.y > low : s.y < high) {
      const soft = F.kind === 'bounce' || s.safe > 0; if (!soft) bump(s, F, W, 1, { k: s.up > 0 ? 'ground' : 'roof' });
      if (!s.over) { s.y = s.up > 0 ? low : high; s.v = -s.up * W.hop * .8; s.turn = -1; if (soft) s.ev |= EV.BOUNCE; }
    } else if (s.up > 0 ? s.y < high : s.y > low) { s.y = s.up > 0 ? high : low; s.v = 0; }
    // Gates, blocks and moving things
    for (let i = s.i; i < L.solids.length; i++) {
      const o = L.solids[i]; if (o.x > s.x + 40) break; if (o.x + o.w < s.x - 40) { if (i === s.i) s.i++; continue; }
      const m = mid(o, s.t);
      if (o.k === 'gate') { const h = gap(o, s.t) / 2; box(s, F, W, o.x, -300, o.x + o.w, m - h, { k: 'gate', i, up: 1 }); if (!s.over) box(s, F, W, o.x, m + h, o.x + o.w, 900, { k: 'gate', i, up: 0 }); }
      else if (o.k === 'block') box(s, F, W, o.x, m - o.h / 2, o.x + o.w, m + o.h / 2, { k: 'block', i });
      else { const dx = o.x + o.w / 2 - s.x, dy = m - s.y, R = o.w / 2 + F.r - 3; if (dx * dx + dy * dy < R * R) bump(s, F, W, 1, { k: 'ball', i }); }
      if (s.over) return s;
    }
    while (s.n < L.marks.length && L.marks[s.n] < s.x) { s.n++; s.ev |= EV.GATE; }
    for (let i = s.k; i < L.picks.length; i++) {
      const o = L.picks[i]; if (o.x > s.x + 60) break; if (o.x < s.x - 60) { if (i === s.k) s.k++; continue; }
      const dx = o.x - s.x, dy = o.y - s.y, R = F.r + (o.k === 'star' ? 22 : 18); if (dx * dx + dy * dy >= R * R) continue;
      if (o.k === 'star') { if (!(s.stars & 1 << o.n)) { s.stars |= 1 << o.n; s.ev |= EV.STAR; } } else if (!s.got.includes(i)) { s.got.push(i); s.gems++; s.ev |= EV.GEM; }
    }
    if (L.len && s.x >= L.len) {
      if (!L.boss) { s.over = 2; s.ev |= EV.WIN; }
      else { if (!s.boss) { const B = BOSSES[L.boss]; s.boss = { id: L.boss, hp: B.hp, max: B.hp, t: 0, k: 0, wait: 110, shots: [], wind: 0, hurt: 0, miss: 0 }; s.ev |= EV.BOSS; } fight(s, F, W); }
    }
    return s;
  }

  // ---------- A boss: tricks come one after the other, then a spark. Fly into the spark and it hits the boss ----------
  // q.x is how far a thing is in front of you, q.d = steps of warning before it starts
  function trick(s, a, slow) {
    const b = s.boss, put = q => b.shots.push(q), D = n => Math.round(n * slow), y = Math.max(70, Math.min(GROUND - 60, s.y));
    if (a === 'wall') put({ k: 'wall', x: 330, y: 180 + next(s) * 180, h: BOSSES[b.id].wall, w: 46, vx: 190 / slow, d: 0 });
    else if (a === 'aim') put({ k: 'ball', x: 225, y, r: 16, vx: 260 / slow, d: D(48) });
    else if (a === 'fan') for (const o of [-155, 0, 155]) { if (y + o > 30 && y + o < GROUND - 20) put({ k: 'ball', x: 225, y: y + o, r: 13, vx: 225 / slow, d: D(54) }); }
    else if (a === 'beam') put({ k: 'beam', x: 0, y, h: 16, t: D(20), d: D(78) });
    else if (a === 'bands') for (const o of [95, 455]) put({ k: 'beam', x: 0, y: o, h: 46, t: D(28), d: D(76) });
    else if (a === 'gustup' || a === 'gustdown') put({ k: 'gust', x: 0, y: 0, a: a === 'gustup' ? -480 : 420, t: 150, d: 30 });
    else if (a === 'flip') put({ k: 'flip', x: 0, y: 0, d: D(50) });
    else put({ k: 'spark', x: 300, y: 130 + next(s) * 280, r: 20, vx: 165 / slow, d: 0 });
    if (a !== 'spark' && a !== 'wall') s.ev |= EV.WARN;
  }
  function fight(s, F, W) {
    const b = s.boss, B = BOSSES[b.id], slow = W.slow; b.t++; if (b.hurt) b.hurt--;
    if (--b.wait <= 0) { const a = B.do[b.k++ % B.do.length]; trick(s, a, slow); b.wait = Math.round(B.pace * slow * (a.startsWith('gust') ? .5 : a === 'spark' ? 1.25 : 1)); }
    b.wind = 0; let hit = 0;
    for (const q of b.shots) {
      if (q.d > 0) { if (!--q.d) s.ev |= EV.SHOOT; continue; }
      if (q.k === 'gust') { b.wind = q.a; if (--q.t <= 0) q.x = -999; continue; }
      if (q.k === 'flip') { s.up = -s.up; s.ev |= EV.FLIP; q.x = -999; continue; }
      if (q.k === 'beam') { if (Math.abs(s.y - q.y) < q.h + F.r) bump(s, F, W, 1, { k: 'beam' }); if (--q.t <= 0) q.x = -999; if (s.over) return; continue; }
      q.x -= q.vx * DT;
      if (q.k === 'wall') { const l = s.x + q.x; box(s, F, W, l, -300, l + q.w, q.y - q.h / 2, { k: 'wall', up: 1 }); if (!s.over) box(s, F, W, l, q.y + q.h / 2, l + q.w, 900, { k: 'wall', up: 0 }); }
      else {
        const dy = q.y - s.y, good = q.k !== 'ball', R = (q.r || 20) + F.r + (good ? 6 : -3), near = q.x * q.x + dy * dy < R * R;
        if (near && q.k === 'ball') bump(s, F, W, 1, { k: 'shot' });
        else if (near && q.k === 'star') { s.stars |= 1 << q.n; s.ev |= EV.STAR; q.x = -999; }
        else if (near) { hit = 1; q.x = -999; } else if (q.k === 'spark' && q.x < -120) { b.miss++; q.x = -999; }
      }
      if (s.over) return;
    }
    if (hit) {
      b.hp--; b.hurt = 50; b.wait = Math.round(75 * slow); b.shots = b.shots.filter(q => q.k === 'star' || q.k === 'wall' && q.x < 40); s.ev |= EV.SPARK;
      if (b.hp <= 0) { s.over = 2; s.ev |= EV.WIN; return; }
      const n = b.max - b.hp; if (n < 3) b.shots.push({ k: 'star', n, x: 300, y: n === 1 ? 110 : 440, r: 20, vx: 190 / slow, d: 24 });   // two of the three stars fly by after a hit
    }
    b.shots = b.shots.filter(q => q.x > -300);
  }

  // ---------- The endless flight everybody knows, number by number as it always was ----------
  const classicStart = seed => ({ classic: 1, t: 0, r: seed | 0, x: 110, y: 280, v: 0, up: 1, turn: 1, hold: 0, fly: 'blip', pillars: [], stars: [], n: 0, stars3: 0, spawnIn: 0, far: 0, shield: 0, safe: 0, over: 0, ev: 0, why: null });
  const pillar = (s, x) => {
    const h = Math.max(135, 170 - s.n * 1.2), top = 80 + next(s) * (GROUND - 160 - h), hue = 190 + next(s) * 90, star = next(s) < 0.35;
    return { p: { x, top, gap: h, w: 70, passed: false, hue }, star: star ? { x: x + 35, y: top + h / 2, got: false } : null };
  };
  function classicStep(s, down) {
    s.ev = 0; if (s.over) return s;
    const press = down && !s.hold; s.hold = down ? 1 : 0; s.t++;
    if (press) { s.v = -430; s.ev |= EV.HOP; }
    s.v += 1500 * DT; s.y += s.v * DT; s.spawnIn -= DT;
    if (s.spawnIn <= 0) { const q = pillar(s, 440); s.pillars.push(q.p); if (q.star) s.stars.push(q.star); s.spawnIn = 1.55; }
    s.far += 150 * DT * (1 + Math.min(s.n, 60) * 0.006);
    for (const p of s.pillars) {
      p.x -= 150 * DT * (1 + Math.min(s.n, 60) * 0.006);
      if (!p.passed && p.x + p.w < s.x) { p.passed = true; s.n++; s.ev |= EV.GATE; }
      const r = 17; if (s.x + r > p.x && s.x - r < p.x + p.w && (s.y - r < p.top || s.y + r > p.top + p.gap)) { s.over = 1; s.ev |= EV.CRASH; s.why = { k: 'pillar', p, up: s.y - r < p.top ? 1 : 0 }; return s; }
    }
    for (const q of s.stars) {
      q.x -= 150 * DT * (1 + Math.min(s.n, 60) * 0.006);
      if (!q.got && (q.x - s.x) * (q.x - s.x) + (q.y - s.y) * (q.y - s.y) < 900) { q.got = true; s.n += 3; s.stars3++; s.ev |= EV.STAR; }
    }
    s.pillars = s.pillars.filter(p => p.x > -500); s.stars = s.stars.filter(q => q.x > -40 && !q.got);   // (pillars stay a bit longer than before, for wide screens)
    if (s.y + 17 > GROUND) { s.y = GROUND - 17; s.over = 1; s.ev |= EV.CRASH; s.why = { k: 'ground' }; return s; }
    if (s.y < -40) s.y = -40;
    return s;
  }
  // What comes next in the classic flight, for screens that are wider than the 400 dots of the first version (only for drawing)
  function classicAhead(s, wide) {
    const q = { r: s.r, n: s.n }, v = 150 * (1 + Math.min(s.n, 60) * .006), out = [];
    for (let x = 440 + s.spawnIn * v; x < wide; x += 1.55 * v) out.push(pillar(q, x));
    return out;
  }

  // ---------- A flight as a short text: the steps between the taps (for flyers you hold: finger down, finger up, …) ----------
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  function packTaps(list) { let o = '', last = 0; for (const t of list) { let d = t - last; last = t; while (d >= 1023) { o += '__'; d -= 1023; } o += d < 48 ? ABC[d] : ABC[48 + (d >> 6)] + ABC[d & 63]; } return o; }
  function unpackTaps(text) {
    const out = []; let t = 0; if (typeof text !== 'string' || text.length > 20000) return null;
    for (let i = 0; i < text.length; i++) { let d = ABC.indexOf(text[i]); if (d < 0) return null; if (d >= 48) { const e = ABC.indexOf(text[++i] || '!'); if (e < 0) return null; d = (d - 48) * 64 + e; if (d === 1023) { t += 1023; continue; } } t += d; out.push(t); }
    return out;
  }
  // Plays taps back: ask it once for every step
  function finger(taps, fly) { let i = 0, down = 0; const hold = FLYERS[fly].hold; return t => { if (hold) { while (i < taps.length && taps[i] <= t) { i++; down ^= 1; } return down; } if (i < taps.length && taps[i] <= t) { i++; return 1; } return 0; }; }

  return { DT, H, GROUND, TOP, WORLDS, FLYERS, BOSSES, EV, dice, hash, next, wave, mid, gap, start, step, classicStart, classicStep, classicAhead, packTaps, unpackTaps, finger };
})();
if (typeof module !== 'undefined') module.exports = Rules;
