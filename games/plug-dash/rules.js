'use strict';
// Plug Dash, the rules. No drawing in here: the page, the helper robot and the tests all play by exactly the same rules.
// One tile = 1. The clock ticks 120 times a second, always the same, so every run can be repeated exactly.
(function (root) {
  const HZ = 120, DT = 1 / HZ, W = .66, H = .84, E = 1e-6;   // W and H: how big the robot is

  // ✏️ EDIT: how the robot moves. Speeds are tiles a second, times are ticks (120 = 1 second)
  const MOVE = {
    run: 7.6, acc: 75, brake: 85, airAcc: 58, airBrake: 40, iceAcc: 15, iceBrake: 4,
    jump: 17, grav: 46, fall: 15.5, hang: 2.6, cut: .45,      // hang: near the top of a jump you float a moment
    coyote: 11, buffer: 14,                                    // you may jump a bit too late, or press a bit too early
    slide: 3.2, wallX: 8.4, wallY: 15.4, wallLock: 17, wallCoyote: 10,
    dash: 19.5, dashFor: 18, dashEnd: 9, dashCool: 24, spring: 21.5, wind: 3.7, belt: 3.6
  };
  const EV = { jump: 1, land: 2, wall: 4, dash: 8, spring: 16, stomp: 32, key: 64, gem: 128, cp: 256, crate: 512, fill: 1024, portal: 2048, flip: 4096, die: 8192, win: 16384, plug: 32768, crumble: 65536, bump: 262144, air: 524288 };

  /* What the letters in a level mean:
     # block   = ice   % crumbles   - thin (jump up through it)   { } belts   ^ pins   o spring   @ crate (dash breaks it)
     S start   E socket (goal)   C checkpoint   G gem   k key   D door   * battery (dash again)   ' spark (just for fun)
     x dust bunny (jump on it)   z tack ball (don't)   m bubble (bounces you)   s saw   h v saw that moves   r spinning chain   c nail gun
     M platform sideways   W platform up and down   : end of a rail   t toaster   f fan up   < > fans   n gravity up   u gravity down
     A B beat blocks   i j beat lasers   J K blocks that swap when you jump   1 2 3 4 portals in pairs   p plate   P gate   l lamp   X boss   ! boss plug */
  const code = c => c.charCodeAt(0), HARD = new Uint8Array(128);   // 1 = always solid, 2 = solid now and then
  for (const c of '#={}tcf<>ij') HARD[code(c)] = 1; for (const c of 'ABJKDP%@') HARD[code(c)] = 2;
  const ICE = 61, THIN = 45, CRUMBLE = 37, CRATE = 64, NONE = [], BUG = 100000;
  const SIN = Array.from({ length: 256 }, (_, i) => Math.round(Math.sin(i / 128 * Math.PI) * 1e4) / 1e4);   // rounded, so all browsers agree
  const sin = a => SIN[((a % 256) + 256 & 255)];
  const ease = u => u * u * (3 - 2 * u);
  const toward = (a, b, d) => a < b ? Math.min(b, a + d) : Math.max(b, a - d);

  // --- from letters to a level
  function compile(def) {
    const rows = typeof def.map === 'string' ? def.map.split('\n') : def.map, h = rows.length, w = Math.max(...rows.map(r => r.length)), T = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) T[y * w + x] = x < rows[y].length ? code(rows[y][x]) & 127 : 46;
    const at = (x, y) => x < 0 || x >= w ? 35 : y >= h ? 46 : T[Math.max(0, y) * w + x], hard = (x, y) => HARD[at(x, y)] > 0;
    const shut = (x, y) => x < 0 || x >= w || y < 0 || y >= h || hard(x, y) || at(x, y) === 58;
    const L = { def, w, h, T, dir: new Uint8Array(w * h), wind: new Uint8Array(w * h), start: { x: 1, y: 1, g: 1 }, exit: null, cps: [], gems: [], keys: [], plugs: [], plates: [], plats: [], mov: [], lamps: [], sparks: [], link: {}, boss: null, timed: false,
      beat: Math.round((+def.beat || 1.5) * HZ), dash: def.dash ? 1 : 0, echo: Math.round((+def.echo || 0) * HZ), echoes: Math.min(3, def.echoes || 1), chase: +def.chase || 0, rise: +def.rise || 0 };
    // a thing on a rail goes to and fro until something is in its way; it starts where it was drawn
    const rail = (m, up, speed, walk) => {
      const n = m.n || 1, y0 = m.y, x0 = m.x; let a = up ? y0 : x0, b = a;
      const rowFree = v => { for (let j = 0; j < n; j++) if (shut(x0 + j, v)) return false; return true; };
      const floor = v => !shut(v, y0) && at(v, y0) !== 94 && (hard(v, y0 + 1) || at(v, y0 + 1) === THIN);
      if (up) { while (rowFree(a - 1)) a--; while (rowFree(b + 1)) b++; }
      else if (walk) { while (floor(a - 1)) a--; while (floor(b + 1)) b++; }
      else { while (!shut(a - 1, y0)) a--; while (!shut(b + n, y0)) b++; }
      const f = b > a ? ((up ? y0 : x0) - a) / (b - a) : 0; let lo = 0, hi = 1;
      for (let k = 0; k < 24; k++) { const q = (lo + hi) / 2; if ((walk ? q : ease(q)) < f) lo = q; else hi = q; }
      m.up = up; m.walk = walk; m.lo = a; m.hi = b; m.per = Math.max(60, Math.round(2 * (b - a) / speed * HZ)); m.off = Math.round(lo / 2 * m.per); if (up) m.off = m.per - m.off;
      L.timed = true; return m;
    };
    const ports = {};
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, c = String.fromCharCode(T[i]), spot = { x, y, i, g: !hard(x, y + 1) && at(x, y + 1) !== THIN && y > 0 && hard(x, y - 1) ? -1 : 1 };
      if (c === '^' || c === 'o') L.dir[i] = hard(x, y + 1) || at(x, y + 1) === THIN ? 0 : y > 0 && hard(x, y - 1) ? 1 : hard(x - 1, y) ? 2 : hard(x + 1, y) ? 3 : 0;
      else if (c === 'S') L.start = spot; else if (c === 'E') L.exit = spot; else if (c === 'C') L.cps.push(spot); else if (c === 'G') L.gems.push(spot);
      else if (c === 'k') L.keys.push(spot); else if (c === '!') L.plugs.push(spot); else if (c === 'p') L.plates.push(spot); else if (c === 'l') L.lamps.push(spot); else if (c === "'") L.sparks.push(spot);
      else if (c === 'X') L.boss = { k: def.boss || 'toaster', x: x + .5, y: y + 1 };
      else if (c === 'M' || c === 'W') { if (x === 0 || T[i - 1] !== T[i]) { let n = 1; while (x + n < w && T[i + n] === T[i]) n++; L.plats.push(rail({ k: c, x, y, n }, c === 'W', 3)); } }
      else if (c === 't') { L.plats.push({ k: 't', x, y, n: 1 }); L.timed = true; }
      else if (c === 'h' || c === 'v') L.mov.push(rail({ k: 's', x, y }, c === 'v', 4.4)); else if (c === 's') L.mov.push({ k: 's', x, y, lo: x, hi: x, per: 60, off: 0 });
      else if (c === 'x' || c === 'z') L.mov.push(rail({ k: c, x, y }, false, 1.7, true));
      else if (c === 'm') L.mov.push({ k: 'm', x, y }); else if (c === 'r') { L.mov.push({ k: 'r', x, y, turn: x & 1 ? 1 : -1 }); L.timed = true; }
      else if (c === 'c') { const d = hard(x - 1, y) ? 1 : -1; let r = 0; while (!hard(x + d * (r + 1), y) && r < 40) r++; L.mov.push({ k: 'c', x, y, d, r }); L.timed = true; }
      else if (c === 'i' || c === 'j') { let r = 0; while (y + r + 1 < h && !hard(x, y + r + 1)) r++; L.mov.push({ k: 'i', x, y, r, odd: c === 'j' ? 1 : 0 }); L.timed = L.hasBeat = true; }
      else if (c === 'f') { for (let k = 1; k <= 7 && y - k >= 0 && !hard(x, y - k); k++) L.wind[i - k * w] |= 1; }
      else if (c === '<' || c === '>') { const d = c === '<' ? -1 : 1; for (let k = 1; k <= 9 && !hard(x + d * k, y); k++) L.wind[i + d * k] |= d < 0 ? 2 : 4; }
      else if (c >= '1' && c <= '4') { if (ports[c] !== undefined) { L.link[i] = ports[c]; L.link[ports[c]] = i; } ports[c] = i; }
      else if (c === 'A' || c === 'B') L.timed = L.hasBeat = true;
    }
    if (def.order) L.plugs = def.order.map(k => L.plugs[k]);
    if (L.boss) L.timed = true;
    return L;
  }

  // --- where moving things are at a tick (a fraction is fine, the drawing uses that)
  const P = { x: 0, y: 0 };
  function glide(m, t) { if (m.hi <= m.lo) return m.lo; let u = ((t + m.off) % m.per) / m.per * 2; if (u > 1) u = 2 - u; return m.lo + (m.hi - m.lo) * (m.walk ? u : ease(u)); }
  function platAt(p, t) {
    if (p.k === 't') { const u = ((t + 180) % 300) / HZ, q = u / .75 - 1; P.x = p.x; P.y = p.y - (u < 1.5 ? 4.3 * (1 - q * q) : 0); }
    else if (p.up) { P.x = p.x; P.y = glide(p, t); } else { P.x = glide(p, t); P.y = p.y; }
    return P;
  }
  function movAt(m, t) { if (m.per === undefined) { P.x = m.x; P.y = m.y; } else if (m.up) { P.x = m.x; P.y = glide(m, t); } else { P.x = glide(m, t); P.y = m.y; } return P; }
  const odd = (L, t) => Math.floor(t / L.beat) % 2;                // which half of the beat it is
  const laserOn = (L, m, t) => odd(L, t) === m.odd && t % L.beat > 14;
  const NAIL = { every: 200, speed: 6.4 };
  function echoAt(L, s, k) {                                        // where you were a few seconds ago
    const need = L.echo * (k + 1) / 4, n = s.hist.length / 2, j = n - need; if (!L.echo || j < 0) return null;
    const a = Math.floor(j) * 2, f = (s.t % 4) / 4, b = Math.min(a + 2, s.hist.length - 2);
    return { x: s.hist[a] + (s.hist[b] - s.hist[a]) * f, y: s.hist[a + 1] + (s.hist[b + 1] - s.hist[a + 1]) * f };
  }

  // --- the big ones. Everything they throw follows from the clock, so nothing has to be remembered
  const THROW = [-8, 5, -4, 9, -6, 3, 7, -10, -3, 10];
  function bossThings(L, s) {
    const b = L.boss, out = []; if (!b || s.boss >= L.plugs.length) return out;
    const n = Math.min(2, s.boss), t = s.t - s.bt - 70; if (t < 0) return out;
    if (b.k === 'toaster') { const gap = [120, 92, 70][n]; for (let k = Math.floor(t / gap); k >= 0 && t - k * gap < 330; k--) { const a = (t - k * gap) * DT; out.push({ k: 'burnt', x: b.x + THROW[(k * 3 + n) % 10] * a, y: b.y - 1.6 - 15 * a + 11 * a * a, r: .4 }); } }
    if (b.k === 'boombox') {
      const gap = [190, 160, 130][n], v = [6, 6.8, 7.6][n];
      for (let k = Math.floor(t / gap); k >= 0 && t - k * gap < 300; k--) { const a = (t - k * gap) * DT; for (const d of [-1, 1]) out.push({ k: 'wave', x: b.x + d * (1 + v * a), y: b.y - .35, r: .36 }); }
      if (n) for (let k = Math.floor(t / 80); k >= 0 && t - k * 80 < 260; k--) out.push({ k: 'note', x: b.x + THROW[(k * 3 + 1) % 10] * 1.05, y: -.6 + 5.5 * (t - k * 80) * DT, r: .34 });
    }
    if (b.k === 'vacuum') { const gap = [150, 120, 95][n]; for (let k = Math.floor(t / gap); k >= 0 && t - k * gap < 420; k--) { const a = (t - k * gap) * DT, hop = Math.abs(((a * 1.5) % 1) * 2 - 1); out.push({ k: 'fluff', x: b.x - 2 - 5.4 * a, y: b.y - .45 - (k % 2 ? 2.4 * (1 - hop * hop) : 0), r: .38 }); } }
    return out;
  }
  const bossPull = (L, s) => L.boss && L.boss.k === 'vacuum' && s.boss < L.plugs.length && (s.t - s.bt) % 420 > 210 ? [2.2, 2.9, 3.5][Math.min(2, s.boss)] : 0;

  // --- a new try, from the start or from the last checkpoint
  function fresh(L, old) {
    const c = old && old.cp >= 0 && L.cps[old.cp] || L.start;
    return { t: 0, x: c.x + .5 - W / 2, y: c.g > 0 ? c.y + 1 - H : c.y, vx: 0, vy: 0, g: c.g, face: 1, ground: 1, surf: 35, ride: -1, pvx: 0, pvy: 0, ext: 0, coy: 0, buf: 0, dbuf: 0, pj: 0, pd: 0, rise: 0,
      wc: 0, wdir: 0, slide: 0, lock: 0, ldir: 0, dash: 0, ddir: 1, dashes: L.dash, cool: 0, air: 0, jp: 0, port: -1, gate: 0, gone: NONE, keys: old ? old.keys : 0, gem: old ? old.gem : 0, cp: old ? old.cp : -1, cps: old ? old.cps : 0,
      boss: old ? old.boss : 0, bt: 0, hist: NONE, chase: c.x - 9, flood: c.y + 8, dead: 0, why: '', won: 0, ev: 0 };
  }

  const since = (s, i) => { const g = s.gone; for (let k = 0; k < g.length; k += 2) if (g[k] === i) return g[k + 1]; return -1; };
  const mark = (s, i, t) => { const g = []; for (let k = 0; k < s.gone.length; k += 2) if (s.gone[k] !== i) g.push(s.gone[k], s.gone[k + 1]); g.push(i, t); s.gone = g; };   // always a new list: the robot copies states a lot
  const crumbled = (s, i) => { const a = since(s, i); return a >= 0 && s.t >= a + 52 && s.t <= a + 340; };
  const resting = (s, i, n = 270) => { const a = since(s, i); return a >= 0 && s.t < a + n; };

  function solid(L, s, x, y) {                                      // the tile's letter when it's solid now, else 0
    if (x < 0 || x >= L.w) return 35; if (y >= L.h) return 0; if (y < 0) y = 0;   // the top row goes on upward for ever
    const i = y * L.w + x, c = L.T[i], k = HARD[c]; if (!k) return 0; if (k === 1) return c;
    switch (c) {
      case 65: return odd(L, s.t) ? 0 : c; case 66: return odd(L, s.t) ? c : 0; case 74: return s.jp ? 0 : c; case 75: return s.jp ? c : 0;
      case 68: return s.keys === (1 << L.keys.length) - 1 ? 0 : c; case 80: return s.gate > s.t ? 0 : c; case CRUMBLE: return crumbled(s, i) ? 0 : c; default: return since(s, i) < 0 ? c : 0;
    }
  }

  // Moving only looks at rows and columns we newly enter. So a block that appears around the robot never traps it.
  function moveX(L, s, dx, own) {
    if (!dx) return 0;
    const r = dx > 0, side = r ? s.x + W : s.x, from = Math.floor(r ? side - E : side + E), to = Math.floor(r ? side + dx - E : side + dx + E);
    if (to !== from) {
      const r0 = Math.floor(s.y + E), r1 = Math.floor(s.y + H - E); let a = solid(L, s, to, r0), b = r1 === r0 ? a : solid(L, s, to, r1);
      if (own && s.dash && (a === CRATE || b === CRATE)) { if (a === CRATE) { mark(s, r0 * L.w + to, 1e9); a = 0; } if (b === CRATE) { mark(s, r1 * L.w + to, 1e9); b = 0; } s.ev |= EV.crate; }
      if (a || b) {
        if (own && r0 !== r1 && !a !== !b) {                        // only just missed the edge? then help a little
          const g = s.g > 0, foot = g ? b : a, deep = g ? s.y + H - r1 : r0 + 1 - s.y, high = g ? r0 + 1 - s.y : s.y + H - r1;
          if (foot && deep < (s.dash ? .42 : .24) && (s.dash || s.vy * s.g >= 0)) { s.y = g ? r1 - H : r0 + 1; s.x += dx; return 0; }
          if (!foot && s.dash && high < .42) { s.y = g ? r0 + 1 : r1 - H; s.x += dx; return 0; }
        }
        s.x = r ? to - W : to + 1; return r ? 1 : -1;
      }
    }
    s.x += dx; return 0;
  }
  function moveY(L, s, dy) {
    if (!dy) return 0;
    const d = dy > 0, side = d ? s.y + H : s.y, from = Math.floor(d ? side - E : side + E), to = Math.floor(d ? side + dy - E : side + dy + E);
    if (to !== from) {
      const c0 = Math.floor(s.x + E), c1 = Math.floor(s.x + W - E), land = dy * s.g > 0; let a = solid(L, s, c0, to), b = c1 === c0 ? a : solid(L, s, c1, to);
      if (land && d && to >= 0 && to < L.h) { if (!a && L.T[to * L.w + c0] === THIN) a = THIN; if (!b && c1 < L.w && L.T[to * L.w + c1] === THIN) b = THIN; }
      if (a || b) {
        if (!land && c0 !== c1 && !a !== !b) { const p = a ? c0 + 1 - s.x : s.x + W - c1; if (p < .38) { s.x += a ? p : -p; s.y += dy; return 0; } }   // the head only touched a corner: slip around it
        s.y = d ? to - H : to + 1;
        if (land) for (let c = c0; c <= c1; c++) if ((c === c0 ? a : b) === CRUMBLE) { const i = Math.max(0, to) * L.w + c, z = since(s, i); if (z < 0 || s.t > z + 340) { mark(s, i, s.t); s.ev |= EV.crumble; } }
        return Math.floor(s.x + W / 2) === c0 ? a || b : b || a;
      }
    }
    s.y += dy; return 0;
  }
  const wallAt = (L, s, d) => { const c = solid(L, s, Math.floor(d > 0 ? s.x + W + .08 : s.x - .08), Math.floor(s.y + H / 2)); return c && c !== ICE; };
  const inBox = (s, x, y, w, h) => s.x < x + w && s.x + W > x && s.y < y + h && s.y + H > y;
  const inBall = (s, x, y, r) => { const dx = x - Math.max(s.x, Math.min(x, s.x + W)), dy = y - Math.max(s.y, Math.min(y, s.y + H)); return dx * dx + dy * dy < r * r; };
  const die = (s, why, o) => { if (o && o.safe && why !== 'fall' || s.won) return; s.dead = 1; s.why = why; s.ev |= EV.die; };

  // --- one tick. inp: x -1/0/1, j and d are the held buttons. o: help options { air: extra jumps, safe, inf: endless dash }
  function step(L, s, inp, o) {
    if (s.dead || s.won) { s.ev = 0; return; }
    const t = ++s.t, m = MOVE, ix = inp.x; let g = s.g; s.ev = 0;
    s.buf = inp.j && !s.pj ? m.buffer : s.buf ? s.buf - 1 : 0; s.dbuf = inp.d && !s.pd ? m.buffer : s.dbuf ? s.dbuf - 1 : 0; s.pj = inp.j ? 1 : 0; s.pd = inp.d ? 1 : 0;
    if (s.lock) s.lock--; if (s.cool) s.cool--; if (s.wc) s.wc--;
    if (s.port >= 0 && !inBox(s, s.port % L.w, Math.floor(s.port / L.w), 1, 1)) s.port = -1;
    // carried by a platform, a belt or the wind
    if (s.ride >= 0) {
      const p = L.plats[s.ride]; platAt(p, t - 1); const ax = P.x, ay = P.y; platAt(p, t); const bx = P.x, by = P.y, oy = s.y; s.pvx = (bx - ax) * HZ; s.pvy = (by - ay) * HZ;
      moveX(L, s, bx - ax); s.y = g > 0 ? by - H : by + .3;
      const r = Math.floor(g > 0 ? s.y + E : s.y + H - E); if (solid(L, s, Math.floor(s.x + E), r) || solid(L, s, Math.floor(s.x + W - E), r)) { s.y = oy; s.ride = -1; }   // no squeezing: the platform goes on without us
    } else if (s.ground) s.pvx = s.pvy = 0;
    const cx = Math.floor(s.x + W / 2), cy = Math.floor(s.y + H / 2), wind = cx >= 0 && cx < L.w && cy >= 0 && cy < L.h ? L.wind[cy * L.w + cx] : 0;
    let push = s.ground ? s.surf === 123 ? -m.belt : s.surf === 125 ? m.belt : 0 : 0; if (wind & 2) push -= m.wind; if (wind & 4) push += m.wind; if (L.boss) push += Math.sign(L.boss.x - s.x) * bossPull(L, s);
    s.ext = toward(s.ext, push, 26 * DT);
    // running
    if (ix && !s.lock) s.face = ix;
    if (!s.dash) {
      const d = s.lock ? s.ldir : ix, fast = d && s.vx * d > m.run, ice = s.surf === ICE;
      s.vx = toward(s.vx, d * m.run, DT * (s.ground ? fast ? 26 : ice ? d ? m.iceAcc : m.iceBrake : d ? m.acc : m.brake : fast ? 9 : d ? m.airAcc : m.airBrake));
    }
    // falling
    let v = s.vy * g; s.slide = 0;                                 // v is measured the way gravity pulls: more than 0 = falling
    if (!s.dash) {
      v += m.grav * DT * (!s.ground && inp.j && Math.abs(v) < m.hang ? .5 : 1);
      if (!s.ground && v > 0 && ix && wallAt(L, s, ix)) s.slide = ix;
      const max = s.slide ? m.slide : m.fall; if (v > max) v = Math.max(max, v - 90 * DT);
      if (s.rise && !inp.j) { if (v < -3) v *= m.cut; s.rise = 0; }
      if (wind & 1) { if (v * g > -7.5) v -= g * 100 * DT; }
    }
    if (s.ground) { s.coy = m.coyote; s.wc = 0; s.air = o && o.air || 0; if (!s.dash) s.dashes = L.dash; }
    else { if (s.coy) s.coy--; const d = ix && wallAt(L, s, ix) ? ix : wallAt(L, s, s.face) ? s.face : wallAt(L, s, -s.face) ? -s.face : 0; if (d) { s.wdir = d; s.wc = m.wallCoyote; } }
    if (o && o.inf && L.dash) s.dashes = 1;
    // jumping
    if (s.buf) {
      if (s.coy) { v = -m.jump + Math.min(0, s.pvy * g) * .55; if (s.pvx) s.vx += s.pvx * .5; if (s.dash) s.vx = s.ddir * 12.5; s.ev |= EV.jump; }
      else if (s.wc) { v = -m.wallY; s.vx = -s.wdir * m.wallX; s.face = s.ldir = -s.wdir; s.lock = m.wallLock; s.wc = 0; s.ev |= EV.wall; }
      else if (s.air) { s.air--; v = -m.jump * .92; s.ev |= EV.air; }
      if (s.ev & (EV.jump | EV.wall | EV.air)) { s.buf = s.coy = s.dash = 0; s.rise = 1; s.jp ^= 1; s.ride = -1; s.pvx = s.pvy = 0; }
    }
    // dashing
    if (s.dbuf && s.dashes && !s.cool && !s.dash) { s.ddir = s.face = s.slide ? -s.slide : ix || s.face; s.dash = m.dashFor; s.dashes--; s.dbuf = s.rise = s.lock = 0; s.cool = m.dashCool; s.ride = -1; s.ev |= EV.dash; }
    if (s.dash) { v = 0; s.vx = s.ddir * m.dash; if (!--s.dash) s.vx = s.ddir * m.dashEnd; }
    // moving
    s.vy = v * g; const feet = g > 0 ? s.y + H : s.y, hit = moveX(L, s, (s.vx + s.ext) * DT, true); if (hit) { if (s.vx * hit > 0) s.vx = 0; if (s.ext * hit > 0) s.ext = 0; s.dash = 0; }
    const was = s.ground, tile = moveY(L, s, s.vy * DT); s.ground = 0; let ride = -1;
    if (tile) { if (v > 0) { s.ground = 1; s.surf = tile; if (!was) s.ev |= EV.land; } else { s.rise = 0; if (v < -4) s.ev |= EV.bump; } s.vy = 0; }
    if (v >= 0 && !s.dash) for (let k = 0; k < L.plats.length; k++) {   // did the feet go through the top of a platform?
      const p = L.plats[k]; platAt(p, t); const x = P.x, y = P.y; if (s.x + W <= x || s.x >= x + p.n) continue;
      platAt(p, t - 1); const now = g > 0 ? s.y + H : s.y, top = g > 0 ? y : y + .3, old = g > 0 ? P.y : P.y + .3;
      if ((feet - old) * g <= .02 && (now - top) * g >= 0) { s.y = g > 0 ? top - H : top; ride = k; s.vy = 0; s.surf = 35; if (!was) s.ev |= EV.land; s.ground = 1; break; }
    }
    s.ride = ride;
    if (s.y > L.h + .6 || s.y < -4 && g < 0) return die(s, 'fall', o);
    touch(L, s, o); if (!s.dead) meet(L, s, o, inp);
    if (L.echo && t % 4 === 0) { s.hist = s.hist.concat(s.x, s.y); if (s.hist.length > L.echo * L.echoes / 2 + 2) s.hist = s.hist.slice(2); }
    if (L.chase) { s.chase += L.chase * DT * (s.x - s.chase > 12 ? 1.8 : 1); if (s.x < s.chase - .2) die(s, 'chase', o); }
    if (L.rise) { s.flood -= L.rise * DT * (s.flood - s.y > 9 ? 1.8 : 1); if (s.y + H * .7 > s.flood) die(s, 'flood', o); }
  }

  // --- the tiles we are in
  function touch(L, s, o) {
    const x0 = Math.max(0, Math.floor(s.x)), x1 = Math.min(L.w - 1, Math.floor(s.x + W)), y0 = Math.max(0, Math.floor(s.y)), y1 = Math.min(L.h - 1, Math.floor(s.y + H)), mx = s.x + W / 2, my = s.y + H / 2;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * L.w + x, c = L.T[i]; if (c === 46 || c === 35) continue;
      const near = Math.abs(mx - x - .5) < .75 && Math.abs(my - y - .5) < .8, d = L.dir[i];
      if (c === 94) {                                              // pins only hurt when you come from the pointy side, and their box is a bit smaller than they look
        if (d === 0 ? s.vy >= 0 && inBox(s, x + .17, y + .58, .66, .42) : d === 1 ? s.vy <= 0 && inBox(s, x + .17, y, .66, .42) : d === 2 ? s.vx <= 0 && inBox(s, x, y + .17, .42, .66) : s.vx >= 0 && inBox(s, x + .58, y + .17, .42, .66)) return die(s, 'pins', o);
      } else if (c === 111) {
        const g = s.g; let go = 0;
        if (d === 0 && s.vy >= 0 && inBox(s, x + .08, y + .62, .84, .38)) { s.vy = -MOVE.spring; go = 1; } else if (d === 1 && s.vy <= 0 && inBox(s, x + .08, y, .84, .38)) { s.vy = MOVE.spring; go = 1; }
        else if (d > 1 && inBox(s, d === 2 ? x : x + .62, y + .08, .38, .84)) { s.ldir = s.face = d === 2 ? 1 : -1; s.vx = s.ldir * 13.5; s.vy = -11 * g; s.lock = 20; go = 1; }
        if (go) { s.rise = s.coy = s.dash = s.ground = 0; s.ride = -1; s.dashes = L.dash; s.ev |= EV.spring; }
      } else if (c === 67) { if (near) { const k = L.cps.findIndex(q => q.i === i); if (k !== s.cp && !(s.cps & 1 << k)) { s.cps |= 1 << k; s.cp = k; s.ev |= EV.cp; } } }
      else if (c === 71) { const k = L.gems.findIndex(q => q.i === i); if (near && !(s.gem & 1 << k)) { s.gem |= 1 << k; s.ev |= EV.gem; } }
      else if (c === 107) { const k = L.keys.findIndex(q => q.i === i); if (near && !(s.keys & 1 << k)) { s.keys |= 1 << k; s.ev |= EV.key; } }
      else if (c === 42) { if (near && L.dash && !s.dashes && !resting(s, i)) { mark(s, i, s.t); s.dashes = 1; s.cool = 0; s.ev |= EV.fill; } }
      else if (c === 110 || c === 117) { const g = c === 110 ? -1 : 1; if (s.g !== g && Math.abs(mx - x - .5) < .6 && Math.abs(my - y - .5) < .6) { s.g = g; s.vy *= .4; s.coy = s.rise = s.ground = 0; s.ride = -1; s.dashes = L.dash; s.ev |= EV.flip; } }
      else if (c >= 49 && c <= 52) { const to = L.link[i]; if (to !== undefined && s.port !== i && s.port !== to && Math.abs(mx - x - .5) < .55 && Math.abs(my - y - .5) < .6) { s.x = to % L.w + .5 - W / 2; s.y = Math.floor(to / L.w) + .5 - H / 2; s.port = to; s.ride = -1; s.ground = 0; s.ev |= EV.portal; return; } }
      else if (c === 112) { if (inBox(s, x + .1, y + .6, .8, .4)) s.gate = s.t + 40; }
      else if (c === 33) { const p = L.plugs[s.boss]; if (p && p.i === i && near) { s.boss++; s.bt = s.t; s.ev |= EV.plug; } }
      else if (c === 69 && near && s.boss >= L.plugs.length) { s.won = 1; s.ev |= EV.win; return; }
    }
  }

  // --- everything that moves
  function meet(L, s, o, inp) {
    const t = s.t, mx = s.x + W / 2;
    const bounce = v => { s.vy = -s.g * v; s.rise = s.coy = s.dash = s.ground = 0; s.dashes = L.dash; s.air = o && o.air || 0; s.ev |= EV.stomp; };
    for (let k = 0; k < L.mov.length; k++) {
      const m = L.mov[k];
      if (m.k === 'c') { if (Math.abs(s.y + H / 2 - m.y - .5) < 1) for (let q = (t % NAIL.every) * DT * NAIL.speed; q < m.r + .4; q += NAIL.every * DT * NAIL.speed) if (inBox(s, m.x + .5 + m.d * (q + .3) - .28, m.y + .4, .56, .2)) return die(s, 'nail', o); continue; }
      if (m.k === 'i') { if (Math.abs(mx - m.x - .5) < 1 && laserOn(L, m, t) && inBox(s, m.x + .38, m.y + 1, .24, m.r)) return die(s, 'laser', o); continue; }
      if (m.k === 'r') { if (Math.abs(mx - m.x - .5) < 4) for (let q = 1; q <= 3; q++) { const a = t * m.turn * 256 / 380; if (inBall(s, m.x + .5 + sin(Math.floor(a) + 64) * q * .85, m.y + .5 + sin(Math.floor(a)) * q * .85, .27)) return die(s, 'chain', o); } continue; }
      movAt(m, t); const x = P.x, y = P.y; if (Math.abs(mx - x - .5) > 1.6) continue;
      if (m.k === 's') { if (inBall(s, x + .5, y + .5, .6)) return die(s, 'saw', o); }
      else if (m.k === 'm') { if (s.vy * s.g > 0 && !resting(s, BUG + k) && inBall(s, x + .5, y + .5, .52)) { mark(s, BUG + k, t); bounce(inp.j ? 17.5 : 15); } }
      else if (since(s, BUG + k) < 0 && inBox(s, x + .12, y + .4, .76, .6)) {
        if (m.k === 'x' && (s.dash || s.g > 0 && s.vy > 0 && s.y + H < y + .85)) { mark(s, BUG + k, 1e9); if (s.dash) { s.ev |= EV.stomp; s.dashes = L.dash; } else bounce(inp.j ? 17 : 13); }
        else return die(s, m.k === 'x' ? 'bunny' : 'tack', o);
      }
    }
    if (L.echo) for (let k = 0; k < L.echoes; k++) {
      const e = echoAt(L, s, k); if (!e) continue; if (Math.abs(e.x - s.x) < W * .68 && Math.abs(e.y - s.y) < H * .68) return die(s, 'echo', o);
      for (const p of L.plates) if (e.x < p.x + .9 && e.x + W > p.x + .1 && e.y < p.y + 1 && e.y + H > p.y + .6) s.gate = t + 40;
    }
    if (L.boss) for (const b of bossThings(L, s)) if (inBall(s, b.x, b.y, b.r)) return die(s, 'boss', o);
  }

  const api = { HZ, DT, W, H, MOVE, EV, HARD, BUG, NAIL, compile, fresh, step, solid, platAt, movAt, echoAt, bossThings, bossPull, laserOn, odd, since, resting, crumbled, sin };
  if (typeof module !== 'undefined') module.exports = api; else root.Rules = api;
})(typeof self !== 'undefined' ? self : this);
