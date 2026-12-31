'use strict';
// Wildglow, part 9: the rules. Walking, digging, building, bag, food, day and night, water, plants, and how light wakes the land.
// No pictures and no page in here: a computer player plays the very same rules in Node.
(root => {
  const WG = root.WG, { ID, BLOCKS, ITEM, ON, SEA, H, bag, SIDE } = WG;
  const pk = WG.pk = (x, y, z) => ((x + 32768) * 65536 + z + 32768) * 128 + y, unpk = WG.unpk = k => { const y = k % 128, q = (k - y) / 128, z = q % 65536; return [(q - z) / 65536 - 32768, y, z - 32768]; };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), TURF = new Set(['grass', 'fern', 'mint', 'bog', 'snowy', 'spore'].map(k => ID[k])), SAP = { [ID.s_puff]: 'puff', [ID.s_tall]: 'tall', [ID.s_pine]: 'pine', [ID.s_palm]: 'palm', [ID.s_rose]: 'rose', [ID.s_willow]: 'willow' };
  // ✏️ EDIT: how it feels to play
  const TUNE = WG.TUNE = { day: 440, night: 230, walk: 4.7, run: 7, swim: 3, fly: 12, jump: 8.5, gravity: 25, reach: 5, hurt: { easy: .4, normal: 1, hard: 1.5, free: 0 }, digSpeed: [1, 2.4, 3.6, 5, 6.8, 9.5], wakeHeart: 80, wakeTown: 36 };
  const GIFT = WG.GIFT = [['shears', 1], ['bow', 1, 'arrow', 20], ['glider', 1], ['featherboots', 1], ['boat', 1, 'rod', 1], ['hook', 1], ['tea', 4], ['bomb', 8], ['salve', 5], ['lampcap', 1], ['spy', 1, 'crystal', 3], ['ironbar', 6, 'embercore', 2]];

  WG.Game = class {
    constructor(o = {}) {
      this.seed = o.seed >>> 0; this.mode = o.mode || 'easy'; this.free = this.mode === 'free'; this.diff = ['easy', 'normal', 'hard', 'free'].includes(this.mode) ? this.mode : 'normal';
      this.land = new WG.Land(this.seed); this.w = new WG.World(this.land); this.w.remote = !!o.remote; this.r = WG.rng(WG.hash(this.seed, 4242)); const s = this.start = this.land.spawn();
      this.p = { x: s.x, y: s.y, z: s.z, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: -.08, r: .3, h: 1.75, eye: 1.6, step: .6, hp: 20, food: 20, air: 12, ground: false, fly: false, cool: 0, safe: 0, bob: 0, lift: 0 };
      this.inv = new Array(32).fill(null); this.sel = 0; this.wear = {}; this.shape = 0; this.t = .07; this.day = 1; this.time = 0; this.rain = 0; this.wet = 0; this.ev = []; this.drops = []; this.mobs = []; this.shots = []; this.rides = []; this.fx = {};
      this.sources = new Map(); this.lit = new Set(); this.crops = new Map(); this.boxes = new Map(); this.signs = new Map(); this.powers = {}; this.stats = { dug: 0, built: 0, made: {}, burst: {}, seen: {}, walked: 0, deep: 99, tamed: 0, slept: 0, traded: 0 }; this.flow = new Set(); this.flowT = 0; this.todo = []; this.spots = {}; this.dig = null; this.nest = null; this.acc = 0; this.tick = 0; this.have = new Set(['-']);
    }
    emit(t, o = {}) { o.t = t; this.ev.push(o); if (this.ev.length > 400) this.ev.splice(0, 200); }
    say(text) { this.emit('say', { text }); }
    get(x, y, z) { return this.w.get(x, y, z); }
    // ---- every change of a cell goes through here ----
    put(x, y, z, v, quiet) {
      const o = this.w.get(x, y, z); if (o === v || !this.w.set(x, y, z, v)) return false; const k = pk(x, y, z), a = o & 255, b = v & 255, B = BLOCKS[b]; this.emit('cell', { x, y, z, v, o });
      const wk = B.wake; if (wk) this.sources.set(k, { x: x + .5, y, z: z + .5, r: wk, k: 0 }); else if (BLOCKS[a].wake) { const s = this.sources.get(k); if (s) s.end = true; }
      if (B.crop && b !== a || SAP[b]) this.crops.set(k, 20 + this.r() * 30); else if (!B.crop) this.crops.delete(k); if (a !== b || b === ID.water) this.wakeUp(x, y, z);
      if (WG.WIRED && (WG.WIRED[a] || WG.WIRED[b]) || b === ID.mirror) this.power && this.power.touch(x, y, z); if (!quiet && !WG.WALK[b] !== !WG.WALK[a] && this.power) this.power.near(x, y, z);
      return true;
    }
    wakeUp(x, y, z) {   // look after the neighbors: water, falling sand, plants without ground
      for (let d = 0; d < 7; d++) { const s = d < 6 ? SIDE[d] : [0, 0, 0], X = x + s[0], Y = y + s[1], Z = z + s[2], v = this.get(X, Y, Z), id = v & 255; if (WG.LIQ[id] || !v) this.flow.add(pk(X, Y, Z)); const b = BLOCKS[id];
        if (d === 2 && b.rooted && !WG.FULL[this.get(X, Y - 1, Z) & 255] && (this.get(X, Y - 1, Z) & 255) !== ID.garden) this.crack(X, Y, Z); else if (b.fall && id && v < 256 && Y > 0) { const u = this.get(X, Y - 1, Z); if (!u || WG.LIQ[u & 255] || WG.CROSS[u & 255]) { let q = Y - 1; while (q > 1 && (!(this.get(X, q - 1, Z)) || WG.LIQ[this.get(X, q - 1, Z) & 255])) q--; this.todo.push([.12, () => { if (this.get(X, Y, Z) !== v) return; this.put(X, Y, Z, 0); this.put(X, q, Z, v); this.emit('fall', { x: X, y: q, z: Z, v }); }]); } } }
    }
    crack(x, y, z) { const v = this.get(x, y, z); this.put(x, y, z, 0); for (const [k, n] of this.dropsOf(v)) this.drop(k, n, x + .5, y + .3, z + .5); this.emit('broke', { x, y, z, v }); }
    dropsOf(v) { const b = BLOCKS[v & 255], l = WG.DROPS[b.key], st = v >> 8 & 15; if (b.crop) return st < 3 ? [[b.key === 's_melon' ? 'melonseed' : b.key, 1]] : l.map(d => [d[0], d[1]]); if (!l) return b.hard < 0 ? [] : [[b.drop, 1]]; return l.filter(d => this.r() < d[2]).map(d => [d[0], d[1]]); }
    drop(k, n, x, y, z, vx = (this.r() - .5) * 2.4, vy = 3 + this.r() * 1.5, vz = (this.r() - .5) * 2.4) { if (this.drops.length > 160) this.drops.shift(); this.drops.push({ k, n, x, y, z, vx, vy, vz, r: .12, h: .24, age: 0 }); }
    give(k, n = 1) { const rest = bag.add(this.inv, k, n); if (rest < n) this.emit('got', { k, n: n - rest }); if (rest) this.drop(k, rest, this.p.x, this.p.y + 1, this.p.z); this.changed = true; this.refresh(); }
    held() { return this.inv[this.sel]; }
    it() { const h = this.held(); return h ? ITEM[h.k] : null; }
    perk(k) { for (const s in this.wear) if (this.wear[s] && ITEM[this.wear[s]].perk === k) return true; return false; }
    armor() { let d = 0; for (const s in this.wear) if (this.wear[s]) d += ITEM[this.wear[s]].def || 0; return d; }

    // ---- how awake the land is (0 asleep to 1 awake) ----
    wakeAt(x, z) { let m = 0; for (const s of this.sources.values()) { const r = s.r * s.k, dx = x - s.x, dz = z - s.z; if (dx > r || dx < -r || dz > r || dz < -r || r < 1) continue; const q = 1 - Math.sqrt(dx * dx + dz * dz) / r; if (q > 0) m = Math.max(m, Math.min(1, q * 4)); if (m === 1) return 1; } return m; }
    lightAt(x, y, z) { const l = this.w.light(Math.floor(x), Math.floor(y), Math.floor(z)); return Math.max((l >> 4) * this.sun(), l & 15); }
    sun() { return clamp(Math.sin(this.t * Math.PI * 2) * 3 + .35, .12, 1); }
    get dark() { return this.t > .53 && this.t < .97; }
    groundAt(x, z, from = H - 1) { x = Math.floor(x); z = Math.floor(z); for (let y = Math.min(H - 1, Math.floor(from)); y > 0; y--) { const v = this.get(x, y, z); if (v && !WG.WALK[v & 255]) return y + (WG.isFull(v) ? 1 : (WG.boxes(v)[0] || [0, 0, 0, 0, 16])[4] / 16); } return 1; }
    price(p) { return p.t === 'town' ? 5 : p.i || p.j ? 5 + Math.min(9, this.lit.size) : 3; }
    wakePlace(p, x, y, z) {
      const need = this.price(p), have = bag.count(this.inv, 'spark'); if (this.lit.has(p.id)) { this.say(p.t === 'town' ? 'This village is awake.' : 'This land is awake. Look at your map to travel between lamps.'); return; }
      if (!this.free && have < need) { this.say('It needs ' + need + ' sparks. You have ' + have + '. Look for glowing flowers.'); this.emit('sound', { s: 'no' }); return; }
      if (!this.free) bag.take(this.inv, 'spark', need); this.changed = true; this.lit.add(p.id); this.put(x, y, z, this.get(x, y, z) | ON); this.sources.set('p' + p.id, { x: x + .5, y, z: z + .5, r: p.t === 'town' ? TUNE.wakeTown : TUNE.wakeHeart, k: 0, slow: 1 });
      this.emit('wake', { x: x + .5, y: y + .5, z: z + .5, p }); const n = p.t === 'town' ? 30 : 70, R = p.t === 'town' ? 14 : 34; for (let i = 0; i < n; i++) { const a = this.r() * 6.283, d = 3 + Math.sqrt(this.r()) * R; this.todo.push([.6 + d * .07, () => this.sprout(Math.floor(x + Math.cos(a) * d), Math.floor(z + Math.sin(a) * d))]); }
      if (p.t === 'heart') { const g = GIFT[p.land]; this.todo.push([1.6, () => { if (p.i || p.j) for (let i = 0; i < g.length; i += 2) this.give(g[i], g[i + 1]); else this.give('stick_', 6); }]); }
    }
    sprout(x, z) { const y = Math.floor(this.groundAt(x, z)); if (y > H - 3 || y < 2 || this.get(x, y, z)) return; if (TURF.has(this.get(x, y - 1, z))) { this.put(x, y, z, [ID.redbell, ID.sunny, ID.bluebud, ID.snowdrop, ID.tuft, ID.berry][this.r.int(6)]); this.emit('sprout', { x, y, z }); } }

    // ---- one small step of time (always 1/60 second) ----  I: {mx, mz (-1 to 1), jump, down, run, dig, aim}
    step(I, dt = 1 / 60) { this.p.sneak = !!I.down && !this.p.fly;
      this.time += dt; this.tick++; const p = this.p; if (!this.stop) { const was = this.t; this.t += dt * .5 / (this.t < .5 ? TUNE.day : TUNE.night); if (this.t >= 1) { this.t -= 1; this.newDay(); } if (was < .5 && this.t >= .5) this.emit('night'); }
      for (let i = this.todo.length - 1; i >= 0; i--) { const q = this.todo[i]; q[0] -= dt; if (q[0] <= 0) { this.todo.splice(i, 1); q[1](); } }
      this.walk(I, dt); this.hands(I, dt); this.fall(dt); if (this.tick % 6 === 0) this.slow(.1); if (WG.mobStep) WG.mobStep(this, dt); if (this.power) this.power.step(dt);
    }
    newDay() { this.day++; this.emit('morning'); for (const s of this.w.edits.keys()) { if (this.mirrors) break; } for (const [k, v] of this.catchers || []) { const [x, y, z] = unpk(k); if ((this.get(x, y, z) & 255) === ID.mirror) this.drop('spark', 2, x + .5, y + 1, z + .5); } this.wet = this.r() < .3 ? 1 : 0; }
    slow(dt) {   // ten times a second
      const p = this.p; this.rain += clamp((this.wet && this.t > .1 && this.t < .42 ? 1 : 0) - this.rain, -.02, .02);
      for (const [k, s] of this.sources) { if (s.end) { s.k -= dt * 1.2; if (s.k <= 0) this.sources.delete(k); this.moving = true; } else if (s.k < 1) { s.k = Math.min(1, s.k + dt * (s.slow ? .22 : .8)); this.moving = true; } }
      if (!this.free) {
        const hard = this.diff === 'hard' ? 1.35 : this.diff === 'easy' ? .7 : 1; p.food = Math.max(0, p.food - dt * hard * (p.running ? .055 : .02)); if (p.hp < 20 && p.food > 5 && p.safe < this.time - 4) { p.hp = Math.min(20, p.hp + dt * (.35 + (this.fx.heal ? 1 : 0))); p.food = Math.max(0, p.food - dt * .06); } else if (p.food <= 0 && this.diff !== 'easy' && p.hp > (this.diff === 'hard' ? 0 : 6)) this.hurt(dt * .4, null, true);
        const head = WG.liquidAt(this.w, p.x, p.y + p.eye, p.z); if (head === ID.water && !this.perk('dive')) { p.air -= dt; if (p.air <= 0) { this.hurt(1.6 * dt * 5, null, true); } } else p.air = Math.min(12, p.air + dt * 6); if ((WG.liquidAt(this.w, p.x, p.y + .2, p.z) === ID.ember) && !this.perk('fire') && this.tick % 30 === 0) this.hurt(4, null);
      }
      for (const k in this.fx) { this.fx[k] -= dt; if (this.fx[k] <= 0) delete this.fx[k]; } if (this.tick % 12 === 0) this.water(); if (this.tick % 60 === 0) this.grow(1); if (this.tick % 90 === 0) this.refresh();
      const d = Math.floor(p.y); if (d < this.stats.deep) this.stats.deep = d; if (this.tick % 180 === 0 && this.sources.size) { const a = this.r() * 6.283, q = 6 + this.r() * 26, x = Math.floor(p.x + Math.cos(a) * q), z = Math.floor(p.z + Math.sin(a) * q); if (this.wakeAt(x, z) > .5 && this.sprouted !== this.day * 40) { this.sprouted = (this.sprouted || 0) + 1; if (this.sprouted < 300) this.sprout(x, z); } }
    }
    refresh() {   // which work places are close by (the book shows what you can make here)
      const h = new Set(['-']), p = this.p, X = Math.floor(p.x), Y = Math.floor(p.y), Z = Math.floor(p.z), want = {}; for (const k in WG.STATION) if (WG.STATION[k][1]) want[ID[WG.STATION[k][1]]] = k; for (let y = Y - 2; y <= Y + 3; y++) for (let z = Z - 4; z <= Z + 4; z++) for (let x = X - 4; x <= X + 4; x++) { const s = want[this.get(x, y, z) & 255]; if (s) h.add(s); } if (this.free) for (const k in WG.STATION) h.add(k); this.have = h;
    }

    // ---- walking ----
    walk(I, dt) {
      const p = this.p, w = this.w; if (p.dead) return; if (!w.has(Math.floor(p.x), Math.floor(p.z))) return; p.lift *= Math.exp(-14 * dt); p.cool = Math.max(0, p.cool - dt); if (p.ride) { WG.ride(this, I, dt); return; }
      const m = Math.hypot(I.mx, I.mz), k = m > 1 ? 1 / m : 1, sy = Math.sin(p.yaw), cy = Math.cos(p.yaw), wet = WG.liquidAt(w, p.x, p.y + .5, p.z), deep = WG.liquidAt(w, p.x, p.y + 1.1, p.z), cell = w.get(Math.floor(p.x), Math.floor(p.y + .3), Math.floor(p.z)) & 255, lad = cell === ID.ladder; p.running = !!(I.run && m > .5 && (this.free || p.food > 2) && !I.down);
      let sp = p.fly ? TUNE.fly * (I.run ? 1.8 : 1) : wet ? TUNE.swim * (I.run ? 1.35 : 1) : p.running ? TUNE.run : TUNE.walk; if (I.down && !p.fly && !wet) sp *= .4; if (this.fx.fast) sp *= 1.35; if (p.slow > 0) { p.slow -= dt; sp *= .55; } if (this.powers.owl && !p.ground && !wet) sp *= 1.1; const glide = !p.ground && I.jump && p.vy < 0 && !wet && !lad && !p.fly && (this.perk('glide') || this.powers.owl); if (glide) sp = 8.5;
      const tx = (-sy * I.mz + cy * I.mx) * k * sp, tz = (-cy * I.mz - sy * I.mx) * k * sp, a = 1 - Math.exp(-dt * (p.fly ? 7 : p.ground ? 13 : wet ? 5 : glide ? 2 : 4.5)); p.vx += (tx - p.vx) * a; p.vz += (tz - p.vz) * a;
      if (p.fly) { p.vy += (((I.jump ? 1 : 0) - (I.down ? 1 : 0)) * 9 - p.vy) * (1 - Math.exp(-dt * 9)); } else if (lad) { p.vy = I.jump || I.mz > .2 && p.pitch > -.7 ? 3.4 : I.down ? 0 : I.mz > .2 ? -3 : -1.4; if (I.down) p.vy = 0; p.top = p.y; } else if (wet) { p.vy += ((I.jump ? 3.4 : I.down ? -3.4 : deep ? -.6 : -1.6) - p.vy) * (1 - Math.exp(-dt * 5)); if (I.jump && !deep && (p.hitX || p.hitZ)) p.vy = 6.5; p.top = p.y; } else { p.vy -= TUNE.gravity * dt; if (glide) { p.vy = Math.max(p.vy, -1.7); p.top = p.y; p.gliding = true; } else p.gliding = false; if (p.vy < -48) p.vy = -48; }
      if (I.jump && p.ground && !p.fly && !lad) { p.vy = TUNE.jump * (this.powers.mumble ? 1.22 : 1); p.ground = false; p.jumped = true; this.emit('jump'); }
      const x0 = p.x, z0 = p.z, was = p.ground, vy = p.vy; if (I.down && was && !p.fly) { for (const [q, e, f] of [['vx', dt, 0], ['vz', 0, dt]]) if (WG.free(w, p.x + p[q] * e, p.y - .6, p.z + p[q] * f, p.r, .5)) p[q] = 0; }
      WG.move(w, p, p.vx * dt, p.vy * dt, p.vz * dt); if (p.hitY) p.vy = 0; if (p.hitX) p.vx *= .3; if (p.hitZ) p.vz *= .3; if (p.top === undefined || p.y > p.top) p.top = p.y;
      if ((p.hitX || p.hitZ) && was && m > .4 && I.auto && !I.down && !wet) { const fx = Math.floor(p.x + tx / sp * .62), fz = Math.floor(p.z + tz / sp * .62), fy = Math.floor(p.y + .05); if (!WG.WALK[w.get(fx, fy, fz) & 255] && WG.free(w, p.x + tx / sp * .5, p.y + 1.02, p.z + tz / sp * .5, p.r, p.h)) { p.vy = TUNE.jump * .93; p.ground = false; } }
      if (p.ground && !was) { const under = w.get(Math.floor(p.x), Math.floor(p.y - .1), Math.floor(p.z)) & 255, d = (p.top || p.y) - p.y; if (under === ID.spring && !I.down) { p.vy = 16; p.ground = false; this.emit('spring'); } else if (d > .7) this.emit('land', { d, b: under }); if (d > 4.2 && !this.perk('soft') && !this.powers.owl && under !== ID.spring && !p.fly && !this.free) this.hurt((d - 3.4) * 1.1, null, true); p.top = p.y; } else if (p.ground) p.top = p.y;
      const dx = p.x - x0, dz = p.z - z0, d = Math.hypot(dx, dz); this.stats.walked += d; if (p.ground || wet) { const b0 = Math.floor(p.bob / 2.1); p.bob += d; if (Math.floor(p.bob / 2.1) !== b0) this.emit('step', { b: wet || w.get(Math.floor(p.x), Math.floor(p.y - .1), Math.floor(p.z)) & 255 }); } p.wet = wet; p.speed = d / dt; if (p.y < -5) { p.y = 100; p.vy = 0; }
    }
    hurt(n, from, plain) {
      const p = this.p; if (this.free || p.dead || n <= 0) return; if (!plain) { if (p.safe > this.time - .45) return; n *= TUNE.hurt[this.diff] * (1 - Math.min(.7, this.armor() * .035)); if (this.powers.grindle) n *= .8; } p.hp -= n; if (n > .3) { p.safe = this.time; this.emit('hurt', { n, from }); } if (from && !plain) { const a = Math.hypot(p.x - from.x, p.z - from.z) || 1; p.vx += (p.x - from.x) / a * 6; p.vz += (p.z - from.z) / a * 6; p.vy = Math.max(p.vy, 3.5); }
      if (p.hp <= 0) this.faint();
    }
    faint() {
      const p = this.p; p.hp = 0; p.dead = true; p.ride = null; this.falls = (this.falls || 0) + 1; this.emit('faint', { x: p.x, y: p.y, z: p.z }); if (this.diff !== 'easy') { const l = this.inv.filter(Boolean); if (l.length) { this.bundle = { x: Math.floor(p.x), y: Math.floor(p.y), z: Math.floor(p.z), items: l }; this.inv.fill(null); this.changed = true; } }
    }
    rise() { const p = this.p, s = this.nest && (this.get(this.nest.x, this.nest.y, this.nest.z) & 255 || !this.w.has(this.nest.x, this.nest.z)) ? { x: this.nest.x + .5, y: this.nest.y + 1, z: this.nest.z + .5 } : this.start; Object.assign(p, { x: s.x, y: s.y, z: s.z, vx: 0, vy: 0, vz: 0, hp: 20, food: Math.max(p.food, 10), air: 12, dead: false, top: s.y, safe: this.time + 3 }); for (const m of this.mobs) if (m.foe && !m.boss) m.gone = true; if (this.dark) { this.t = 0; this.newDay(); } this.emit('rise'); }

    // ---- hands: digging, building, using ----
    dir() { const p = this.p, c = Math.cos(p.pitch); return [-Math.sin(p.yaw) * c, Math.sin(p.pitch), -Math.cos(p.yaw) * c]; }
    eye() { return [this.p.x, this.p.y + this.p.eye, this.p.z]; }
    look(aim, wet) { const d = aim || this.dir(), o = this.eye(), r = TUNE.reach + (this.free ? 2 : 0), h = WG.ray(this.w, o, d, r, wet), m = WG.mobRay ? WG.mobRay(this, o, d, Math.min(h ? h.t : 99, Math.max(r, (this.it() || {}).reach || 3.4))) : null; return { h, m, d, o }; }
    digTime(v) { const b = BLOCKS[v & 255], it = this.it(); if (this.free) return b.key === 'floor' ? 1e9 : .14; if (b.hard < 0) return 1e9; const right = it && it.tool === b.tool, t = right ? it.tier : 0; if (b.need && t < b.tier) return 1e9; return b.hard / (TUNE.digSpeed[t] * (this.powers.grindle ? 1.5 : 1)) + .02; }
    why(v) { const b = BLOCKS[v & 255], T = ['Wooden', 'Stone', 'Copper', 'Iron', 'Star'][b.tier - 1]; return b.hard < 0 ? 'This can\'t be broken.' : 'Too hard. You need ' + (T === 'Iron' ? 'an iron' : 'a ' + T.toLowerCase()) + ' pick' + (b.tier < 5 ? ' or a better one.' : '.'); }
    hands(I, dt) {
      const p = this.p; if (p.dead) return; const L = this.look(I.aim), h = L.h, it = this.it(); this.tgt = h; this.mob = L.m; if (p.ride && !I.dig) { this.dig = null; return; }
      if (it && it.gun === 'bow') { if (I.dig && bag.count(this.inv, 'arrow') + bag.count(this.inv, 'sparkarrow') + (this.free ? 1 : 0) > 0) { p.pull = Math.min(1, (p.pull || 0) + dt / .75); return; } if (I.dig && !p.told) { p.told = true; this.say('You need arrows. The book shows how to make them.'); } if (p.pull > .15) { const s = this.free || bag.take(this.inv, 'sparkarrow') ? this.free || bag.take(this.inv, 'arrow') ? 'arrow' : '' : 'sparkarrow'; if (s) this.shoot('arrow', L.d, 14 + p.pull * 26, it.dmg * (.35 + p.pull * .65), s === 'sparkarrow'); this.changed = true; } p.pull = 0; return; } p.pull = 0;
      if (it && it.gun === 'staff' && I.dig) { if (!p.cool) { p.cool = it.cd; if (this.free || !bag.take(this.inv, 'spark')) { this.shoot('spark', L.d, 24, it.dmg + (this.powers.hush ? 4 : 0), true); this.changed = true; } else { this.say('The staff needs sparks.'); p.cool = 1; } } return; }
      if (I.dig && L.m && !this.dig) { if (!p.cool) this.hit(L.m, it); return; } if (I.dig && it && it.gun && !p.cool && (!h || !this.dig)) { p.cool = it.cd; this.emit('swing'); }
      if (!I.dig || !h) { if (this.dig) { this.dig = null; this.emit('digstop'); } return; }
      const k = pk(h.x, h.y, h.z); if (!this.dig || this.dig.k !== k || this.dig.v !== h.v) this.dig = { k, x: h.x, y: h.y, z: h.z, v: h.v, f: h.f, n: 0, t: this.digTime(h.v), beat: 0 }; const D = this.dig; D.f = h.f;
      if (D.t > 1e8) { if (!D.told) { D.told = true; this.say(this.why(h.v)); this.emit('sound', { s: 'no' }); } return; } D.n += dt; D.beat -= dt; if (D.beat <= 0) { D.beat = .22; this.emit('dig', { x: h.x, y: h.y, z: h.z, v: h.v, f: h.f, at: h.at }); }
      if (D.n >= D.t) { this.breakAt(h.x, h.y, h.z); this.dig = null; }
    }
    breakAt(x, y, z) {
      const v = this.get(x, y, z), b = BLOCKS[v & 255]; if (!v) return; this.stats.dug++; if (!this.free) for (const [k, n] of this.dropsOf(v)) this.drop(k, n, x + .5, y + .3, z + .5); const k = pk(x, y, z), q = this.boxes.get(k) || (b.key === 'chest' ? this.chest(x, y, z) : null); if (q) { for (const s of q) if (s) this.drop(s.k, s.n, x + .5, y + .5, z + .5); this.boxes.delete(k); } this.signs.delete(k); if (this.nest && b.key === 'nest' && this.nest.x === x && this.nest.z === z) this.nest = null;
      this.put(x, y, z, b.key === 'ice' && !this.free ? 0 : 0); this.emit('broke', { x, y, z, v }); if (b.key === 'door' || b.key === 'irondoor') for (const d of [1, -1]) if ((this.get(x, y + d, z) & 255) === b.id) { this.put(x, y + d, z, 0); break; }
    }
    shoot(kind, d, sp, dmg, lite) { const o = this.eye(); this.shots.push({ kind, x: o[0] + d[0] * .4, y: o[1] + d[1] * .4 - .08, z: o[2] + d[2] * .4, vx: d[0] * sp, vy: d[1] * sp + (kind === 'arrow' ? 1 : 0), vz: d[2] * sp, dmg, lite, mine: true, age: 0 }); this.p.cool = .3; this.emit('shoot', { kind }); }
    hit(m, it) { const p = this.p; p.cool = it && it.cd || .42; this.emit('swing'); if (WG.mobHit) WG.mobHit(this, m, (it && it.dmg || 1.5) * (p.vy < -2 && !p.ground ? 1.4 : 1) * (this.powers.kiln ? 1.25 : 1), p, it && it.gun === 'hammer' ? 'hammer' : it && it.gun || '', it && it.knock || 1); }

    // the "use" key: things you touch first, then what is in your hand
    use(aim) {
      const it = this.it(), L = this.look(aim, it && it.use === 'bucket'), h = L.h, p = this.p; if (p.dead) return ''; if (p.ride) { WG.leave(this); return 'leave'; } if (L.m && !L.m.foe && WG.mobUse) { const r = WG.mobUse(this, L.m, it); if (r) return r; } else if (L.m && L.m.foe) { if (!p.cool) this.hit(L.m, it); return 'hit'; }
      if (h && !p.sneak) { const r = this.touch(h, it); if (r) return r; }
      if (!it) return ''; if (it.food || it.heal || it.see || it.fast) { if (it.food && !it.heal && !it.see && !it.fast && p.food > 19 && p.hp > 19 && !this.free) { this.say('You are full.'); return ''; } this.eat(it); return 'eat'; }
      if (it.wear) { this.puton(this.sel); return 'wear'; } if (it.throw) { this.shots.push({ kind: 'bomb', x: L.o[0], y: L.o[1], z: L.o[2], vx: L.d[0] * 13, vy: L.d[1] * 13 + 3, vz: L.d[2] * 13, age: 0, mine: true, dmg: 14 }); if (!this.free) bag.take(this.inv, it.key); this.changed = true; this.emit('shoot', { kind: 'bomb' }); return 'throw'; }
      if (it.use) return this.tool(it, h, L) || ''; if (it.plant && h) return this.seedAt(ID[it.plant], h) ? 'place' : ''; if (it.block && h) return this.place(it.block, h, L) ? 'place' : ''; return '';
    }
    eat(it) { const p = this.p; if (!this.free) bag.take(this.inv, it.key); this.changed = true; p.food = Math.min(20, p.food + (it.food || 0)); if (it.heal) p.hp = Math.min(20, p.hp + it.heal); if (it.see) this.fx.see = it.see; if (it.fast) this.fx.fast = it.fast; if (it.warm) this.fx.warm = it.warm; this.emit('eat', { k: it.key }); }
    puton(i) { const q = this.inv[i]; if (!q) return; const it = ITEM[q.k]; if (!it.wear) return; const old = this.wear[it.wear]; this.wear[it.wear] = q.k; this.inv[i] = old ? { k: old, n: 1 } : null; this.changed = true; this.emit('wear', { k: q.k }); }
    takeoff(s) { const k = this.wear[s]; if (!k || !bag.room(this.inv, k)) return; bag.add(this.inv, k); delete this.wear[s]; this.changed = true; }
    chest(x, y, z) { const k = pk(x, y, z); let b = this.boxes.get(k); if (!b) { const e = this.w.edits.get(WG.ckey(x >> 4, z >> 4)), own = e && e.has(y << 8 | (z & 15) << 4 | x & 15); let lv = 0; if (!own) for (const p of this.land.near(x >> 4, z >> 4)) { this.land.stamp(p); for (const s of p.spots) if (s.chest && s.x === x && s.y === y && s.z === z) lv = s.chest; if (p.t === 'town' && Math.abs(p.x - x) < 17 && Math.abs(p.z - z) < 17) lv = lv || 1; } b = lv ? WG.fillChest(lv, WG.rng(WG.hash(this.seed, x, y, z))) : new Array(16).fill(null); this.boxes.set(k, b); if (lv) this.stats.chests = (this.stats.chests || 0) + 1; } return b; }
    touch(h, it) {
      if ((this.get(h.x, h.y, h.z) & 255) === ID.siglamp && this.mobs.some(m => m.boss && !m.gone) && WG.lampOn(this, h.x, h.y, h.z)) return 'lamp';   // in the fights with the owl and the Hush you light these by hand
      const { x, y, z, v } = h, id = v & 255, key = BLOCKS[id].key;
      if (key === 'door') { const on = v ^ ON; this.put(x, y, z, on, true); for (const d of [1, -1]) { const u = this.get(x, y + d, z); if ((u & 255) === id && (u & ON) === (v & ON)) { this.put(x, y + d, z, u ^ ON, true); break; } } this.emit('sound', { s: 'door', x, y, z }); return 'door'; }
      if (key === 'irondoor') { this.say('Iron doors open with power: a lever, a button or a step plate.'); return 'no'; } if (key === 'chest') { this.chest(x, y, z); this.emit('open', { kind: 'chest', x, y, z }); return 'open'; } if (['bench', 'kiln', 'pot', 'anvil', 'gears'].includes(key)) { this.refresh(); this.emit('open', { kind: 'book', st: Object.keys(WG.STATION).find(k => WG.STATION[k][1] === key) }); return 'open'; }
      if (key === 'nest') { this.nest = { x, y, z }; this.sleep(); return 'sleep'; } if (key === 'heart' || key === 'townlamp') { const near = this.land.near(x >> 4, z >> 4).find(p => p.x === x && p.z === z); if (near) this.wakePlace(near, x, y, z); return 'heart'; }
      if (key === 'altar') { const near = this.land.near(x >> 4, z >> 4).find(p => p.t === 'boss' && p.x === x && p.z === z); if (near) this.call(near, it); return 'call'; } if (key === 'sign') { this.emit('open', { kind: 'sign', x, y, z }); return 'open'; } if (key === 'berry') { this.put(x, y, z, ID.bush); this.give('berries', 2 + this.r.int(2)); this.crops.set(pk(x, y, z), 90); this.emit('sound', { s: 'pick' }); return 'pick'; }
      if ((BLOCKS[id].crop && (v >> 8 & 15) >= 3)) { for (const [k, n] of this.dropsOf(v)) this.give(k, n - 1); this.put(x, y, z, id); this.crops.set(pk(x, y, z), 40); this.emit('sound', { s: 'pick' }); this.stats.crops = (this.stats.crops || 0) + 1; return 'pick'; }
      if ((key === 'lever' || key === 'button' || key === 'bell' || key === 'ticker') && this.power) { this.power.push(x, y, z); return 'push'; } if (key === 'stool') { this.emit('sit', { x, y, z }); return ''; } return '';
    }
    call(p, it) { const T = { mumble: 'mudpie', grindle: 'hotnut', owl: 'silverbell', kiln: 'coldheart', hush: 'lastlight' }[p.v]; if (this.mobs.some(m => m.boss)) return; if (this.powers[p.v] && !(it && it.key === T)) { this.say('It is quiet here now.'); return; } if (!this.free && !(it && it.key === T)) { this.say('Something sleeps here. It wants: ' + ITEM[T].name + '.'); this.spots[p.id] = 1; return; } if (!this.free) bag.take(this.inv, T); this.changed = true; if (WG.boss) WG.boss(this, p); }
    sleep() { if (this.t < .47) { this.say('This is your home now. You can sleep here when it gets dark.'); this.emit('sound', { s: 'pick' }); return; } if (this.mobs.some(m => m.foe && !m.calm && Math.hypot(m.x - this.p.x, m.y - this.p.y, m.z - this.p.z) < 14)) { this.say('You can\'t sleep, something is close.'); return; } this.t = .005; this.p.hp = Math.min(20, this.p.hp + 12); this.stats.slept++; for (const m of this.mobs) if (m.foe) m.gone = true; this.newDay(); this.emit('slept'); }
    facing() { const s = Math.sin(this.p.yaw), c = Math.cos(this.p.yaw); return Math.abs(c) > Math.abs(s) ? (c > 0 ? 0 : 2) : s > 0 ? 1 : 3; }
    seedAt(id, h) { let { x, y, z } = h; if (h.f !== 2 || (h.v & 255) !== ID.garden) { this.say('Seeds need garden soil. Use a rake on grass.'); return false; } if (this.get(x, y + 1, z)) return false; if (!this.free) bag.take(this.inv, this.held().k); this.changed = true; this.put(x, y + 1, z, id === ID.melon ? ID.s_melon : id); this.emit('placed', { x, y: y + 1, z, v: id }); return true; }
    place(id, h, L) {
      const b = BLOCKS[id], s = SIDE[h.f]; let { x, y, z } = h; const natural = (h.v & 0xF00) === 256 && h.f === 2 && !this.w.edits.get(WG.ckey(x >> 4, z >> 4))?.has(y << 8 | (z & 15) << 4 | x & 15), soft = BLOCKS[h.v & 255].soft || natural; if (!soft) { x += s[0]; y += s[1]; z += s[2]; } const o = this.get(x, y, z); if (y < 1 || y > H - 2) return false; if (o && !WG.LIQ[o & 255] && !BLOCKS[o & 255].soft && !(soft && x === h.x && y === h.y && z === h.z)) return false;
      if (b.crop) return this.seedAt(id, h); const under = this.get(x, y - 1, z); if (b.rooted && !(WG.FULL[under & 255] && !(under & 0xF00))) { this.say('This needs solid ground below it.'); return false; } if (SAP[id] && !TURF.has(under & 255) && ![ID.dirt, ID.sand].includes(under & 255)) { this.say('Trees grow on grass, dirt or sand.'); return false; } if (b.key === 'lily') return false;
      let sh = b.build ? this.shape : 0, dir = this.facing(); const frac = h.at[1] - Math.floor(h.at[1] - 1e-6 * (h.f === 3 ? -1 : 1)); if ((sh === 1 || sh === 3 || sh === 5) && (h.f === 3 || h.f !== 2 && frac > .5) && sh !== 5) sh++; const dirs = sh >= 3 && sh !== 6 && sh !== 9 || !b.build && (WG.FRONT.has(id) || ['door', 'irondoor', 'ladder', 'sign', 'nest', 'rail', 'fastrail', 'lever', 'anvil', 'arm'].includes(b.key)); let v = WG.cell(id, sh, dirs ? dir : 0);
      if (b.key === 'rail' || b.key === 'fastrail') v = WG.cell(id, 0, dir & 1); const p = this.p; if (!WG.WALK[id]) { for (const q of WG.boxes(v)) for (const e of [p, ...this.mobs]) if (!e.gone && x + q[3] / 16 > e.x - e.r + .02 && x + q[0] / 16 < e.x + e.r - .02 && z + q[5] / 16 > e.z - e.r + .02 && z + q[2] / 16 < e.z + e.r - .02 && y + q[4] / 16 > e.y + .02 && y + q[1] / 16 < e.y + e.h - .02) { if (e === p && p.y >= y + q[4] / 16 - .62 && WG.free(this.w, p.x, y + q[4] / 16, p.z, p.r, p.h)) { p.y = y + q[4] / 16; p.top = p.y; } else return false; } }
      if (b.key === 'door' || b.key === 'irondoor') { const u = this.get(x, y + 1, z); if (u && !BLOCKS[u & 255].soft) { this.say('A door needs two free cells above each other.'); return false; } this.put(x, y + 1, z, v); }
      if (!this.free) bag.take(this.inv, this.held().k); this.changed = true; this.put(x, y, z, v); this.stats.built++; if (b.key === 'mirror') { (this.catchers = this.catchers || new Map()).set(pk(x, y, z), 1); } if (b.key === 'nest') this.nest = { x, y, z }; this.emit('placed', { x, y, z, v }); return true;
    }
    tool(it, h, L) {
      const p = this.p; if (it.use === 'rake') { if (!h) return ''; const id = h.v & 255; if ((TURF.has(id) || id === ID.dirt) && !BLOCKS[this.get(h.x, h.y + 1, h.z) & 255].build) { if (this.get(h.x, h.y + 1, h.z)) this.crack(h.x, h.y + 1, h.z); this.put(h.x, h.y, h.z, ID.garden); this.emit('placed', { x: h.x, y: h.y, z: h.z, v: ID.dirt }); return 'rake'; } this.say('Use the rake on grass or dirt.'); return ''; }
      if (it.use === 'bucket') { if (!h || (h.v & 255) !== ID.water) { this.say('Fill the bucket at still water.'); return ''; } this.put(h.x, h.y, h.z, 0); this.inv[this.sel] = { k: 'waterbucket', n: 1 }; this.changed = true; this.emit('sound', { s: 'splash' }); return 'fill'; } if (it.use === 'pour') { if (!h) return ''; const s = BLOCKS[h.v & 255].soft ? [0, 0, 0] : SIDE[h.f], X = h.x + s[0], Y = h.y + s[1], Z = h.z + s[2], o = this.get(X, Y, Z); if (o && !BLOCKS[o & 255].soft && !WG.LIQ[o & 255]) return ''; if ((o & 255) === ID.ember) this.put(X, Y, Z, ID.hotrock); else this.put(X, Y, Z, ID.water); if (!this.free) this.inv[this.sel] = { k: 'bucket', n: 1 }; this.changed = true; this.emit('sound', { s: 'splash' }); return 'pour'; }
      if (it.use === 'hook') { if (p.cool) return ''; p.cool = .9; const q = WG.ray(this.w, L.o, L.d, 26); this.emit('hook', { at: q && q.at }); if (q) { const k = 1.15; p.vx = (q.at[0] - p.x) * k * 1.5; p.vz = (q.at[2] - p.z) * k * 1.5; p.vy = clamp((q.at[1] - p.y) * k + 8, 5, 21); p.ground = false; p.y += .02; p.top = -99; p.hooked = this.time; } return 'hook'; }
      return WG.toolUse ? WG.toolUse(this, it, h, L) : '';
    }
    make(r) { if (!this.free && !bag.can(this.inv, r, this.have)) return false; if (!this.free) for (const [k, n] of r.from) bag.take(this.inv, k, n); this.stats.made[r.out] = (this.stats.made[r.out] || 0) + r.n; this.give(r.out, r.n); this.emit('made', { k: r.out, n: r.n }); return true; }

    // ---- things that lie around fly to you ----
    fall(dt) { const p = this.p; for (let i = this.drops.length - 1; i >= 0; i--) { const d = this.drops[i]; d.age += dt; const dx = p.x - d.x, dy = p.y + .9 - d.y, dz = p.z - d.z, q = dx * dx + dy * dy + dz * dz; if (d.age > 300) { this.drops.splice(i, 1); continue; } if (!p.dead && d.age > .35 && q < 9 && bag.room(this.inv, d.k)) { const l = Math.sqrt(q) || 1; if (l < .7) { this.drops.splice(i, 1); this.give(d.k, d.n); continue; } const s = 11 * dt / l; d.x += dx * s; d.y += dy * s; d.z += dz * s; d.vx = d.vy = d.vz = 0; continue; } if (!d.rest || this.tick % 20 === i % 20) { const wet = WG.liquidAt(this.w, d.x, d.y + .1, d.z); d.vy = wet ? Math.min(1.2, d.vy + 9 * dt) : d.vy - 18 * dt; WG.move(this.w, d, d.vx * dt, d.vy * dt, d.vz * dt); if (d.ground) { d.vx *= .8; d.vz *= .8; d.vy = 0; } d.rest = d.ground && Math.abs(d.vx) < .02; } }
      const b = this.bundle; if (b && !p.dead && Math.hypot(p.x - b.x - .5, p.y - b.y, p.z - b.z - .5) < 2.2) { this.bundle = null; for (const s of b.items) this.give(s.k, s.n); this.say('You have your things back.'); } }

    // ---- water flows a little, plants grow in awake land ----
    water() {
      let n = 0; const W = ID.water; for (const k of this.flow) { if (++n > 60) break; this.flow.delete(k); const [x, y, z] = unpk(k), v = this.get(x, y, z), id = v & 255; if (!this.w.has(x, z) || id === W && !(v >> 8 & 15) && n > 0 && !this.near(x, y, z)) { continue; } if (v && id !== W && !BLOCKS[id].soft && !WG.CROSS[id]) continue; if (id === W && !(v >> 8 & 15)) continue;
        let want = 0, src = 0; if ((this.get(x, y + 1, z) & 255) === W) want = 1; for (const d of [0, 1, 4, 5]) { const X = x + SIDE[d][0], Z = z + SIDE[d][2], u = this.get(X, y, Z); if ((u & 255) !== W) { continue; } const l = u >> 8 & 15, below = this.get(X, y - 1, Z); if (!l) src++; if ((!l || WG.FULL[below & 255]) && l < 6 && (!want || l + 1 < want)) want = l + 1; } const u = this.get(x, y - 1, z); if (src > 1 && (WG.FULL[u & 255] || u === W)) want = 16; const nv = want === 16 ? W : want ? W | want << 8 : 0; if (nv === v || !want && id !== W) continue; if (v && id !== W) this.crack(x, y, z); if ((this.get(x, y - 1, z) & 255) === ID.ember) this.put(x, y - 1, z, ID.hotrock); this.put(x, y, z, nv); }
    }
    near() { return true; }
    grow(dt) {
      for (const [k, t] of this.crops) { const [x, y, z] = unpk(k); if (!this.w.has(x, z)) continue; const a = this.wakeAt(x, z), wet = this.rain > .3 ? 1.6 : 1; if (a < .25) continue; if (t > 0) { this.crops.set(k, t - dt * (.5 + a) * wet); continue; } const v = this.get(x, y, z), id = v & 255, b = BLOCKS[id];
        if (id === ID.bush) { this.put(x, y, z, ID.berry); continue; } if (SAP[id]) { this.crops.delete(k); this.tree(SAP[id], x, y, z); continue; } if (!b.crop) { this.crops.delete(k); continue; } const s = v >> 8 & 15; if (s < 3) { this.w.set(x, y, z, id | s + 1 << 8); this.emit('cell', { x, y, z, v: id | s + 1 << 8, o: v }); this.emit('sprout', { x, y, z }); this.crops.set(k, 26 + this.r() * 22); if (s === 2) { this.crops.delete(k); if (id === ID.s_melon) this.put(x, y, z, ID.melon); } } }
    }
    tree(t, x, y, z) { this.put(x, y, z, 0); const l = []; this.land.grow(t, x, y - 1, z, this.r.int(1e9), (X, Y, Z, v, hard) => { const o = this.get(X, Y, Z); if (!o || WG.CROSS[o & 255] || BLOCKS[o & 255].leaf && !BLOCKS[v & 255].leaf || hard && Y < y) l.push([X, Y, Z, v]); }, 0); for (const [X, Y, Z, v] of l) if (!(Y >= y && Math.abs(X + .5 - this.p.x) < .8 && Math.abs(Z + .5 - this.p.z) < .8 && Math.abs(Y - this.p.y) < 2)) this.put(X, Y, Z, v, true); this.stats.trees = (this.stats.trees || 0) + 1; this.emit('tree', { x, y, z }); }
  };
  if (typeof module !== 'undefined') module.exports = WG;
})(typeof self !== 'undefined' ? self : globalThis);
