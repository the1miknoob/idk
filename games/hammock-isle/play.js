'use strict';
/* Hammock Isle: walking, tapping, using things. The loop that keeps the island alive. */
(function (root) {
  const R = root.R, W = root.World, K = root.Blocks, P = root.People, $ = id => document.getElementById(id), GS = root.GS;
  const G = root.Game = { spots: [], aim: null, s: null, shift: 0, fast: 1, t: 0, mode: 'title', me: { x: 19, y: 28, z: 0, dir: 0, w: 0, pose: '' }, way: null, then: null, actors: [], folk: {}, bugs: [], fx: [], floats: [], keys: {}, hold: null, seed: null, dirty: false, visit: false, blockTap: 0 };
  G.now = () => Date.now() + G.shift; G.rnd = Math.random; G.env = () => R.env(G.s, G.now());
  G.free = () => G.mode === 'walk';

  // ---- Little signs: a tip, a note about something new, numbers that fly up ----
  let tipT = 0; G.tip = (text, ms = 2600) => { if (!text) return; const e = $('tip'); e.textContent = text; e.classList.add('show'); clearTimeout(tipT); tipT = setTimeout(() => e.classList.remove('show'), ms); GS.say(text); };
  const noteQ = []; let noteOn = false;
  G.note = (id, title, small, isNew) => { noteQ.push([id, title, small, isNew]); if (!noteOn) nextNote(); };
  function nextNote() { const n = noteQ.shift(), box = $('notes'); box.textContent = ''; noteOn = !!n; if (!n) return; const e = document.createElement('div'); e.className = 'hi-note'; if (n[0]) e.append(K.icon(n[0], 46)); const d = document.createElement('div'); d.append(n[1]); if (n[3]) { const q = document.createElement('span'); q.className = 'new'; q.textContent = 'New'; d.append(' ', q); } if (n[2]) { const q = document.createElement('small'); q.textContent = n[2]; d.append(q); } e.append(d); box.append(e); GS.say(n[1] + (n[2] ? '. ' + n[2] : '')); setTimeout(nextNote, noteQ.length > 2 ? 900 : n[3] ? 2700 : 1700); }
  G.float = (x, y, z, id, text) => G.floats.push({ x, y, z, id, text, t: G.t });
  G.puff = (x, y, z, n, col, up = 14) => { if (GS.calm()) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) G.fx.push({ x: x + .5, y: y + .5, z: z + 3, vx: (Math.random() - .5) * 2.4, vy: (Math.random() - .5) * 2.4, vz: 12 + Math.random() * up, t: 0, life: .5 + Math.random() * .4, col: Array.isArray(col) ? col[i % col.length] : col, r: .8 + Math.random() }); };

  // ---- Results of an action: into the bag, onto the screen ----
  G.got = (o, x, y) => {
    if (!o) return; if (o.sfx && root.Sound) root.Sound.fx(o.sfx); if (o.say) G.tip(o.say); (o.got || []).forEach(([id, n], i) => { G.floats.push({ x, y, z: 16 + W.ground(x, y), id, text: '+' + n, t: G.t + i * .18 }); if (o.fresh && o.fresh.includes(id)) { const a = root.DATA.ALL[id]; G.note(id, a.name, a.line, true); } });
    G.changed(); };
  // after any change: goals, signs, save
  G.changed = () => { G.dirty = true; if (root.UI) root.UI.signs(); };
  G.redo = (x, y) => { W.refresh(G.now()); if (x !== undefined) W.dirty(x, y); else W.dirty(); };
  let saveT = 0; G.save = () => { if (!G.s || G.visit || G.mode === 'title' && !G.s.flags.started) return; G.s.last = G.now(); G.s.px = Math.round(G.me.x * 10) / 10; G.s.py = Math.round(G.me.y * 10) / 10; try { localStorage.setItem('hammock-isle', R.save(G.s)); } catch (e) {} G.dirty = false; };

  // ---- Walking ----
  const dirOf = (dx, dy, old) => Math.abs(Math.abs(dx) - Math.abs(dy)) < .15 ? (dy > 0 && (old === 0 || old === 2) ? 0 : dy < 0 && (old === 0 || old === 2) ? 2 : dx > 0 ? 3 : 1) : Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 3 : 1 : dy > 0 ? 0 : 2; G.dirOf = dirOf;
  const tileOf = m => [Math.floor(m.x + .5), Math.floor(m.y + .5)]; G.tileOf = tileOf;
  G.face = (x, y) => { G.me.dir = dirOf(x - G.me.x, y - G.me.y, G.me.dir); };
  G.go = (goal, then) => { const [x, y] = tileOf(G.me), p = R.path(G.s, x, y, goal); if (!p) { G.way = null; return false; } G.way = p; G.then = then || null; G.me.pose = ''; return true; };
  // move somebody along a list of tiles; true when there
  function follow(m, way, speed, dt) { if (!way.length) return true; const [x, y] = way[0], dx = x - m.x, dy = y - m.y, d = Math.hypot(dx, dy), s = speed * dt; if (d <= s) { m.x = x; m.y = y; way.shift(); return !way.length; } m.x += dx / d * s; m.y += dy / d * s; m.dir = dirOf(dx, dy, m.dir); m.w = Math.sin((m.step = (m.step || 0) + dt * speed * 3.1)); return false; }
  G.follow = follow;
  G.height = (m, dt) => { const g = W.ground(m.x + .5, m.y + .5); m.floor = g; const v = R.inside(Math.floor(m.x + .5), Math.floor(m.y + .5)) ? g : 0; if (Math.abs(m.z - v) > .3) { m.z += (v - m.z) * Math.min(1, dt * 14); m.hop = (m.hop || 0) + dt; } else { m.z = v; m.hop = 0; } };
  function keysMove(dt) {
    const k = G.keys, u = (k.right ? 1 : 0) - (k.left ? 1 : 0), v = (k.down ? 1 : 0) - (k.up ? 1 : 0); if (!u && !v) return false; const l = Math.hypot(u, v), sp = speed() * dt; let dx = (u + v) / l * .7071 * sp, dy = (v - u) / l * .7071 * sp; if (u && v) { const q = Math.SQRT2 * .72; dx *= q; dy *= q; }
    const m = G.me, s = G.s, ok = (x, y) => { const h = R.step(s, ...tileOf(m)); for (const [a, b] of [[.28, .28], [.72, .28], [.28, .72], [.72, .72]]) { const i = Math.floor(x + a), j = Math.floor(y + b); if (!R.canWalk(s, i, j) || Math.abs(R.step(s, i, j) - h) > 1) return false; } return true; };
    G.way = null; m.pose = ''; const x0 = m.x, y0 = m.y, stuck = !ok(m.x, m.y); if (stuck || ok(m.x + dx, m.y)) m.x += dx; if (stuck || ok(m.x, m.y + dy)) m.y += dy;
    // caught on a corner: slide around it
    if (m.x === x0 && m.y === y0) { const q = sp * .7, i = Math.round(m.x), j = Math.round(m.y); if (Math.abs(dx) > 1e-4 && ok(m.x + dx, j)) m.y += R.clamp(j - m.y, -q, q); else if (Math.abs(dy) > 1e-4 && ok(i, m.y + dy)) m.x += R.clamp(i - m.x, -q, q); }
    if (stuck && !R.canWalk(s, ...tileOf(m))) { m.x = x0; m.y = y0; } m.dir = dirOf(dx, dy, m.dir); if (m.x !== x0 || m.y !== y0) m.w = Math.sin((m.step = (m.step || 0) + dt * 12)); else m.w = 0; return true;
  }
  const speed = () => 4 * (G.s.luck && G.s.luck.k === 'fast' && G.now() < G.s.luck.until ? 1.45 : 1);

  // ---- What the big button would do right now ----
  G.near = () => {
    if (!G.s || !G.free()) return null; const s = G.s, now = G.now(), [x, y] = tileOf(G.me), fx = [0, -1, 0, 1][G.me.dir], fy = [1, 0, -1, 0][G.me.dir]; let best = null, bv = -1e9; const see = (v, t) => { if (v > bv) { bv = v; best = t; } };
    for (const id in G.folk) { const f = G.folk[id]; if (f.gone) continue; const d = Math.hypot(f.x - G.me.x, f.y - G.me.y); if (d < 2.1) see((f.news ? 60 : 22) - d * 6, { k: 'folk', id, label: 'Talk', ic: '💬' }); } if (G.guest) { const d = Math.hypot(G.guest.x - G.me.x, G.guest.y - G.me.y); if (d < 2.6) see(58 - d * 6, { k: 'guest', label: 'Look', ic: '✨' }); }
    for (const b of G.bugs) { const d = Math.hypot(b.x - G.me.x, b.y - G.me.y); if (d < 2.6) see(48 - d * 6, { k: 'bug', b, label: 'Catch', ic: '🐞' }); }
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const o = R.itemAt(s, x + i, y + j); if (!o) continue; const q = R.verb(s, o, now); if (!q) continue; const d = Math.hypot(i, j), k = R.kindOf(o), front = i === fx && j === fy ? 5 : 0; let v = 14 - d * 3 + front; if (o.i[0] === '+' || o.i === 'dig') v += 34; else if (k === 'c') v += R.ripe(o, now) ? 30 : R.thirsty(o, now) ? 26 : -30; else if (k && !R.ripe(o, now)) v += R.thirsty(o, now) ? 22 : -30; else if (k === 't' && !R.rested(o, /oak|fir/.test(o.i) ? R.REST.wood : R.REST.fruit, now)) v -= 12; else if ((o.i === 'rock' || o.i === 'reed') && !R.rested(o, R.REST[o.i], now)) v -= 24; else if (/home|museum|shop/.test(o.i)) v += 6; if (v > 0) see(v, { k: 'item', o, label: q[0], ic: q[1] }); }
    if (G.seed && s.bag[G.seed]) for (const [i, j] of [[fx, fy], [0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]]) if (!R.canPlant(s, G.seed, x + i, y + j)) { see(45, { k: 'plant', x: x + i, y: y + j, label: 'Plant', ic: '🌱' }); break; }
    if (s.flags.rod) for (let r = 1; r < 4; r++) { const i = x + fx * r, j = y + fy * r; if (R.waterAt(s, i, j) && r > 1 - (R.waterAt(s, x + fx * 3, y + fy * 3) ? 0 : 1)) { see(16 - r, { k: 'fish', x: i, y: j, label: 'Fish', ic: '🐟' }); if (r > 1) break; } }
    return best;
  };
  G.act = t => {
    t = t || G.near(); if (!t || !G.free()) return; const s = G.s, now = G.now(), m = G.me; G.way = null; m.w = 0;
    if (t.k === 'folk') { const f = G.folk[t.id]; G.face(f.x, f.y); f.dir = dirOf(m.x - f.x, m.y - f.y, f.dir); f.way = null; f.wait = 3; root.Talk.open(t.id); return; }
    if (t.k === 'guest') { G.face(G.guest.x, G.guest.y); root.Talk.guest(); return; }
    if (t.k === 'bug') return catchBug(t.b);
    if (t.k === 'plant') { G.face(t.x, t.y); if (R.plant(s, G.seed, t.x, t.y, now)) { root.Sound.fx('dig'); G.puff(t.x, t.y, W.ground(t.x, t.y), 6, '#8f5f35', 6); if (!s.bag[G.seed]) G.setSeed(null); G.redo(t.x, t.y); G.changed(); } return; }
    if (t.k === 'fish') { G.face(t.x, t.y); root.Fish.cast(t.x, t.y); return; }
    const o = t.o, q = R.kindOf(o); G.face(o.x + (R.size(o)[0] - 1) / 2, o.y + (R.size(o)[1] - 1) / 2);
    if (G.visit && !(root.THINGS.BY[o.i] && root.THINGS.BY[o.i].sit)) { G.tip('This is your friend\'s island. You can walk around and look.'); return; }
    if (o.i === 'home') return root.Inside.open('home'); if (o.i === 'museum') return root.Inside.open('museum'); if (o.i === 'shop') return root.Talk.open('clack'); if (o.i[0] === '@') { const f = G.folk[o.i.slice(1)]; G.tip(f && !f.gone ? root.FOLK.BY[o.i.slice(1)].name + ' is out for a walk.' : 'Nobody is home.'); return; }
    if (q === 'f' && R.ripe(o, now)) return root.UI.flower(o);
    const th = root.THINGS.BY[o.i]; if (th) { if (th.work) return root.Extra.work(o); if (/campfire|stove/.test(o.i)) return root.UI.open('cook'); if (o.i === 'hammock') { sit(o, true); return; } if (th.sit || th.bed) return sit(o); if (th.sound) { root.Sound.play(th.sound); G.puff(o.x, o.y, W.ground(o.x, o.y) + 12, 4, ['#ffce3d', '#ff9fc6'], 8); return; } return; }
    m.pose = ''; m.swing = .25; const out = R.useItem(s, o, now, G.rnd), z = W.ground(o.x, o.y); if (out.shake || o.i === 'rock' || o.i === 'reed') o.sh = G.t; if (out.wet && out.sfx) G.puff(o.x, o.y, z + 4, 9, ['#7fd0f0', '#bfe8fa'], 5); else if (out.shake && out.got.length) G.puff(o.x, o.y, z + 18, 8, W.season === 'w' ? '#ffffff' : W.season === 'a' ? '#f2913d' : '#7fc855', 3); else if (o.i === 'rock' && out.got.length) G.puff(o.x, o.y, z + 4, 7, '#c2c8d0', 8); else if (o.i === 'dig') G.puff(o.x, o.y, z, 9, '#8f5f35', 9);
    if (out.grown) { G.puff(o.x, o.y, z + 6, 8, ['#ffce3d', '#9bdc68'], 9); root.Sound.fx('grow'); } G.redo(o.x, o.y); G.got(out, o.x, o.y); if (q === 'f') G.bloom(); };
  function sit(o, rest) { const [w, d] = R.size(o), m = G.me; m.back = [m.x, m.y]; m.x = o.x + (w - 1) / 2; m.y = o.y + (d - 1) / 2; m.dir = (o.r || 0) & 3; m.pose = 'sit'; m.lift = root.THINGS.BY[o.i].sit || 6; if (rest) root.UI.rest(); }
  G.stand = () => { const m = G.me; if (m.pose === 'sit' && m.back) { [m.x, m.y] = m.back; m.back = null; } m.pose = ''; m.lift = 0; };
  G.setSeed = id => { G.seed = id; root.UI.signs(); };

  // ---- Insects: they sit still, look up, and hop away when you grab at the wrong moment ----
  function spawnBugs(dt) {
    const s = G.s, e = G.env(), now = G.now(); for (let i = G.bugs.length - 1; i >= 0; i--) { const b = G.bugs[i]; b.age += dt; if (b.age > b.life || Math.hypot(b.x - G.me.x, b.y - G.me.y) > 16) G.bugs.splice(i, 1); }
    if (G.bugs.length >= 5 || (G.bugT = (G.bugT || 0) - dt) > 0) return; G.bugT = 2.5 + Math.random() * 3; for (let n = 0; n < 12; n++) {
      const a = Math.random() * 7, r = 3 + Math.random() * 7, x = Math.round(G.me.x + Math.cos(a) * r), y = Math.round(G.me.y + Math.sin(a) * r); if (!R.inside(x, y)) continue; const o = R.itemAt(s, x, y), v = s.g[R.at(x, y)]; let place = ''; if (o) { const k = R.kindOf(o); if (k === 'f' && R.ripe(o, now)) place = 'f'; else if (k === 't') place = 't'; else if (o.i === 'rock') place = 'r'; else if (W.lights.some(l => Math.hypot(l.x - x - .5, l.y - y - .5) < 1)) place = 'l'; } else if (!(v >> 4)) place = v ? '' : R.waterAt(s, x, y) === 'd' ? '' : 'w'; else place = (v & 15) === 1 ? 'b' : (v & 15) === 0 ? 'g' : '';
      if (place === 'g' && Math.random() < .55) continue; if (!place) continue; let bx = x, by = y; if (o && 'trl'.includes(place)) { const q = [[0, 1], [1, 0]].find(([i, j]) => R.canWalk(s, x + i, y + j)); if (!q) continue; bx = x + q[0] * .62; by = y + q[1] * .62; } if (G.bugs.some(b => Math.hypot(b.x - bx, b.y - by) < 2)) continue; const b = R.bugFor(s, e, place, now, G.rnd); if (!b) continue; G.bugs.push({ id: b.id, x: bx, y: by, z: place === 't' ? 7 : place === 'f' ? 10 : place === 'l' ? 12 : place === 'w' ? 0 : 0, hx: bx, hy: by, place, shy: b.shy, age: 0, life: 40 + Math.random() * 40, ph: Math.random() * 9, hops: 0, dir: Math.random() * 4 | 0 }); return; } }
  G.bugLooks = b => { const T = 3.4 - b.shy * .5; return (G.t + b.ph) % T > T * (.86 - b.shy * .16); };   // true: it is watching you
  function catchBug(b) { const m = G.me; G.face(b.x, b.y); m.pose = 'net'; m.poseT = .45; root.Sound.fx('swish'); if (G.bugLooks(b) && G.s.st.bug > 1) { b.hops++; if (b.hops > 3) { G.bugs.splice(G.bugs.indexOf(b), 1); G.tip('It is gone. There will be others.'); return; } for (let n = 0; n < 12; n++) { const a = Math.random() * 7, x = b.x + Math.cos(a) * 2.4, y = b.y + Math.sin(a) * 2.4; if (b.place === 'w' ? R.waterAt(G.s, x, y) : R.canWalk(G.s, Math.round(x), Math.round(y))) { b.tx = x; b.ty = y; break; } } b.ph = Math.random() * 9; if (b.hops < 2) G.tip('It saw you. Wait until it stops looking.'); return; } const i = G.bugs.indexOf(b); if (i >= 0) G.bugs.splice(i, 1); const c = R.caught(G.s, b.id, G.now(), G.rnd), a = root.DATA.ALL[b.id]; root.Sound.fx(c.isNew ? 'new' : 'catch'); G.puff(b.x, b.y, W.ground(b.x, b.y) + b.z, 7, ['#ffffff', '#ffce3d'], 6); if (c.isNew) G.note(b.id, a.name, a.line, true); else G.float(b.x, b.y, 12, b.id, '+1'); G.changed(); }

  // ---- A tap on the island ----
  // the tile closest to x, y that you can walk to
  const closest = (x, y) => { const [mx, my] = tileOf(G.me); let bd = 1e9, to = [mx, my]; R.path(G.s, mx, my, (a, b) => { const d = Math.hypot(a - x, b - y); if (d < bd) { bd = d; to = [a, b]; } return false; }); return to; };
  const walkTo = (x, y, then) => { const [a, b] = closest(x, y); G.go((p, q) => p === a && q === b, then); G.mark = { x: a, y: b, t: G.t }; return [a, b]; };
  // a tap on water always does something: with a rod you fish there, or as near to it as you can get
  const water = (x, y) => {
    const s = G.s; if (!s.flags.rod) { walkTo(x, y); if (!G.noRod) { G.noRod = 1; G.tip('Nice water. A fishing rod would be good now.'); } return; }
    if (G.go((a, b) => { const d = Math.hypot(a - x, b - y); return d < 3.4 && d > .9; }, () => G.act({ k: 'fish', x, y }))) return;
    const [a, b] = closest(x, y); let c = null, cd = 1e9; for (let j = -3; j < 4; j++) for (let i = -3; i < 4; i++) { const d = Math.hypot(i, j), q = Math.hypot(a + i - x, b + j - y); if (d > .9 && d < 3.4 && q < cd && R.waterAt(s, a + i, b + j)) { cd = q; c = [a + i, b + j]; } }
    if (R.waterAt(s, x, y) === 'd' && (G.farTip = (G.farTip || 0) + 1) < 3) G.tip('Too far out. Build a pier, then you can fish out there.'); walkTo(x, y, c && (() => G.act({ k: 'fish', x: c[0], y: c[1] })));
  };
  G.tapAt = (px, py) => {
    if (!G.free() || !G.s) return; const s = G.s, now = G.now(); if (G.me.pose === 'sit') G.stand(); const sp = G.spots.find(q => Math.abs(q.X - px * W.k) < q.r && Math.abs(q.Y - py * W.k) < q.r); if (sp && sp.at) { if (sp.at.water) water(sp.at.x, sp.at.y); else G.go((a, b) => Math.abs(a - sp.at.x) + Math.abs(b - sp.at.y) === 1, () => G.act({ k: 'plant', x: sp.at.x, y: sp.at.y })); return; }
    const e = sp && sp.e || W.hit(px, py, q => q.who || q.bug || q.guest, 2.5, true) || W.hit(px, py, q => q.o && (q.o.i[0] === '+' || q.o.i === 'dig'), 7, true) || W.hit(px, py, q => q.o && R.verb(s, q.o, now), 1), p = W.toTile(px, py), beside = (o, d = 1) => { const [w, h] = R.size(o); return (x, y) => x >= o.x - d && x < o.x + w + d && y >= o.y - d && y < o.y + h + d && (x >= o.x && x < o.x + w || y >= o.y && y < o.y + h || d > 1); };
    G.mark = null; if (e && e.who) { const f = G.folk[e.who]; f.wait = 6; f.way = null; const x = Math.round(f.x), y = Math.round(f.y); G.go((a, b) => Math.hypot(a - x, b - y) < 1.6, () => G.act({ k: 'folk', id: e.who })) || G.act({ k: 'folk', id: e.who }); return; }
    if (e && e.guest) { G.go((a, b) => Math.hypot(a - G.guest.x, b - G.guest.y) < 2.6, () => G.act({ k: 'guest' })) || G.act({ k: 'guest' }); return; }
    if (e && e.bug) { const b = e.bug; if (!G.go((a, c) => Math.hypot(a - b.x, c - b.y) < 1.9, () => G.bugs.includes(b) && G.act({ k: 'bug', b }))) G.tip('Too far away from here.'); return; }
    if (e && !G.seed || e && (R.kindOf(e.o) === 'c' || R.kindOf(e.o) === 't' && G.seed)) { const o = e.o, act = () => s.it.includes(o) && G.act({ k: 'item', o }); if (o.i === 'home' || o.i === 'museum' || o.i[0] === '@') { const [w, d] = R.size(o), mx = o.x + (w === 4 ? 2 : 1); if (G.go((x, y) => y === o.y + d && Math.abs(x - mx) < 1.1, act) || G.go(beside(o), act)) return; } else if (G.go(beside(o), act) || G.go(beside(o, 2), act)) return; G.tip('There is no way to get there. A path or a pier would help.'); return; }
    if (p.water) return water(p.x, p.y);
    if (G.seed && !R.canPlant(s, G.seed, p.x, p.y)) { const x = p.x, y = p.y; if (G.go((a, b) => Math.abs(a - x) + Math.abs(b - y) === 1, () => G.act({ k: 'plant', x, y }))) return; } else if (G.seed) G.tip(R.canPlant(s, G.seed, p.x, p.y));
    walkTo(p.x, p.y); };

  // ---- The hot-air balloon: see the whole island, land where you like ----
  G.fly = () => { G.mode = 'fly'; G.flyZoom = W.zoom; G.hideMe = true; W.setZoom(Math.min(W.w / 1280, W.h / 720) / 2 / W.k); G.drawAll = true; root.Sound.fx('goal'); G.tip('Your whole island! Tap where you want to land.', 5000); root.UI.signs(); };
  G.land = (px, py) => { const m = G.me; if (px !== undefined) { const p = W.toTile(px, py); [m.x, m.y] = closest(p.x, p.y); } G.mode = 'walk'; G.hideMe = false; W.setZoom(G.flyZoom); m.z = W.ground(m.x, m.y); W.look(m.x + .5, m.y + .5, m.z); G.drawAll = true; G.puff(m.x, m.y, m.z, 9, '#ffffff', 5); root.UI.signs(); root.UI.act(); };

  // ---- One step of time ----
  G.step = dt => {
    G.t += dt; const m = G.me, s = G.s, moving = G.free() && keysMove(dt); if (!moving && G.way) { if (follow(m, G.way, speed(), dt)) { G.way = null; m.w = 0; const f = G.then; G.then = null; if (f) f(); } } else if (!moving) m.w = 0;
    if (G.press && G.free() && G.t - G.press.t > .28) { const p = W.toTile(G.press.x, G.press.y); if ((G.press.n = (G.press.n || 0) + dt) > .12) { G.press.n = 0; G.press.walk = true; const [a, b] = tileOf(m); if (Math.hypot(p.x - a, p.y - b) > .9) { const q = R.path(s, a, b, (x, y) => x === p.x && y === p.y, 500); if (q) { G.way = q; G.then = null; } } } }
    if (m.poseT && (m.poseT -= dt) <= 0) { m.poseT = 0; m.pose = ''; } if (m.pose !== 'sit') G.height(m, dt); else { m.floor = W.ground(m.x + .5, m.y + .5); m.z = m.floor + m.lift - 1; }
    if (root.Folk) root.Folk.step(dt); if (root.UI.tick) root.UI.tick(dt); if (!G.visit && G.mode !== 'title') spawnBugs(dt); if (root.Fish) root.Fish.step(dt);
    for (const b of G.bugs) { if (b.tx !== undefined) { const d = Math.hypot(b.tx - b.x, b.ty - b.y); if (d < .1) b.tx = undefined; else { b.x += (b.tx - b.x) / d * dt * 5; b.y += (b.ty - b.y) / d * dt * 5; b.jump = Math.sin(Math.min(1, d / 2.4) * 3.14) * 9; } } else b.jump = 0; }
    for (let i = G.fx.length - 1; i >= 0; i--) { const f = G.fx[i]; f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.vz -= 46 * dt; if (f.t > f.life) G.fx.splice(i, 1); } for (let i = G.floats.length - 1; i >= 0; i--) if (G.t - G.floats[i].t > 1.3) G.floats.splice(i, 1);
    // plants that grew, the clock, saving
    if ((G.growT = (G.growT || 0) - dt) <= 0) { G.growT = 1; tickSecond(); } if (G.dirty && (saveT += dt) > 1.5) { saveT = 0; G.save(); }
    const e = G.env(); W.setTime(e.hour, e.sky, e.season, s.south); if (W.again) { W.again = false; G.redo(); }
    if (G.mode !== 'build') { const fly = G.mode === 'fly', tx = fly ? 0 : (m.x - m.y) * 16, ty = fly ? 312 : (m.x + m.y + 1) * 8 - m.z - (G.lookUp || 0), k = 1 - Math.exp(-dt * 5); W.cam.x += (tx - W.cam.x) * k; W.cam.y += (ty - W.cam.y) * k; }
  };
  let grown = ''; function tickSecond() { const now = G.now(); let k = ''; for (const o of G.s.it) { const q = R.kindOf(o); if (q) k += R.growth(o, now).at; if (q === 't' || o.i === 'reed') k += R.rested(o, o.i === 'reed' ? R.REST.reed : R.REST.fruit, now) ? 'a' : 'b'; } if (k !== grown) { grown = k; G.redo(); G.bloom(); } if (root.Life) G.aim = G.visit ? null : root.Life.aim(G.s, G.me, now, G.seed); if (root.UI) root.UI.signs(); if (root.Life && !G.visit) root.UI.day(); }
  G.bloom = () => { const now = G.now(); if (G.visit) return; for (const o of G.s.it) if (o.n && R.kindOf(o) === 'f' && R.ripe(o, now)) { delete o.n; const id = 'fl-' + o.i.slice(2).replace(':', '-'); if (R.note(G.s, id)) { G.note(id, root.DATA.ALL[id].name, 'A new color just opened!', true); root.Sound.fx('new'); } G.dirty = true; } };

  // ---- Drawing on top of the island ----
  const actorsNow = () => { const m = G.me, a = [], blink = (G.t % 4.3) < .12, bs = K.turn(P.me(G.s.me, m.w, m.pose, blink), 1, 1, m.dir); if (!G.hideMe) a.push({ x: m.x, y: m.y, z: m.z + Math.abs(m.w) * .7, floor: m.floor, bs, me: 1 }); if (root.Folk) root.Folk.draw(a); if (G.guest) a.push(G.guest); if (root.Build && root.Build.on) root.Build.actor(a);
    for (const b of G.bugs) { const S = W.S, d = root.DATA.ALL[b.id], air = 'fly moth bee dragon glow'.includes(d.shape), z = W.ground(b.x + .5, b.y + .5) + b.z + (b.jump || 0) + (air ? 5 + Math.sin(G.t * 3 + b.ph) * 1.6 : 0); const p = K.item(b.id, S * .62); a.push({ x: b.x, y: b.y, z, bug: b, box: [[1, 1, -2, 13, 13, 12]], shadow: [[5, 5, 0, 6, 6, 3, '', '']], floor: W.ground(b.x + .5, b.y + .5), noShade: b.place === 't', light: d.shape === 'glow' ? 22 : 0, draw: (c, X, Y, q) => { const f = air && !GS.calm() ? .72 + Math.abs(Math.sin(G.t * 11 + b.ph)) * .28 : 1; c.save(); c.translate(X, Y + 8 * q - 5 * q * .62); c.scale(f, 1); c.drawImage(p.c, -p.x, -p.y); c.restore(); if (G.bugLooks(b) && Math.hypot(b.x - G.me.x, b.y - G.me.y) < 5) { c.fillStyle = '#fff'; c.beginPath(); c.arc(X, Y - 9 * q, 4.4 * q, 0, 7); c.fill(); c.fillStyle = '#2f3542'; c.beginPath(); c.arc(X + Math.sin(G.t * 4) * q, Y - 9 * q, 2 * q, 0, 7); c.fill(); } } }); }
    return a; };
  const icons = {}; function over(c, S) {
    for (const f of G.fx) { c.globalAlpha = Math.min(1, (f.life - f.t) * 4); c.fillStyle = f.col; const r = f.r * S; c.fillRect(W.sx(f.x, f.y) - r, W.sy(f.x, f.y, f.z) - r, r * 2, r * 2); } c.globalAlpha = 1; if (root.Fish) root.Fish.draw(c, S); }
  // the arrow over the thing a newcomer needs next; at the edge of the picture when it's farther away. A tap on it goes there.
  function arrow(c, S) {
    const a = G.aim, f = a && a.who && G.folk[a.who]; if (!a || a.bar !== undefined || G.mode !== 'walk' || root.UI.name || G.way || a.o && !G.s.it.includes(a.o) || a.who && (!f || f.gone || f.news || f.want)) return;
    const [w, d] = a.o ? R.size(a.o) : [1, 1], x = f ? f.x : a.x, y = f ? f.y : a.y, z = f ? 36 : a.o ? R.kindOf(a.o) === 't' ? 44 : a.o.i === 'rock' ? 20 : 12 : a.water ? -4 : 6, k = W.k, m = 15 * S, X = W.sx(x + w / 2, y + d / 2), Y = W.sy(x + w / 2, y + d / 2, W.ground(x, y) + z) - 8 * S, X1 = R.clamp(X, m, W.w - m), Y1 = R.clamp(Y, 60 * k + m, W.h - 78 * k - m), off = Math.hypot(X1 - X, Y1 - Y) > 3 * S, an = off ? Math.atan2(Y - Y1, X - X1) : Math.PI / 2, b = GS.calm() ? 0 : Math.abs(Math.sin(G.t * 3.2)) * 4 * S;
    c.save(); c.translate(X1 - Math.cos(an) * b, Y1 - Math.sin(an) * b); c.rotate(an); c.beginPath(); c.moveTo(-8 * S, -3.4 * S); c.lineTo(0, -3.4 * S); c.lineTo(0, -8 * S); c.lineTo(9 * S, 0); c.lineTo(0, 8 * S); c.lineTo(0, 3.4 * S); c.lineTo(-8 * S, 3.4 * S); c.closePath(); c.lineJoin = 'round'; c.lineWidth = 3.4 * S; c.strokeStyle = '#2b2410'; c.stroke(); c.lineWidth = 1.2 * S; c.fillStyle = c.strokeStyle = '#ffce3d'; c.fill(); c.stroke(); c.restore();
    G.spots.push({ X: X1, Y: Y1, r: Math.max(12 * S, 22 * k), aim: 1, e: f ? { who: a.who } : a.o ? { o: a.o } : null, at: a.x !== undefined && !a.o ? a : null });
  }
  function top(c, S) { G.spots = []; if (root.Folk) root.Folk.signs(c, S); arrow(c, S); c.font = `700 ${Math.round(7.4 * S)}px Rubik, sans-serif`; c.textBaseline = 'middle'; for (const f of G.floats) { const p = G.t - f.t; if (p < 0) continue; const X = W.sx(f.x + .5, f.y + .5), Y = W.sy(f.x + .5, f.y + .5, f.z) - Math.min(1, p * 1.6) * 16 * S; c.globalAlpha = Math.min(1, (1.3 - p) * 3); if (f.id) { const q = icons[f.id + S] || (icons[f.id + S] = K.item(f.id, S * .8)); c.drawImage(q.c, X - q.c.width - S, Y - q.c.height / 2); } if (f.text) { c.lineWidth = S * 2; c.strokeStyle = 'rgba(31,41,71,.85)'; c.lineJoin = 'round'; c.strokeText(f.text, X + S * 2, Y); c.fillStyle = '#fff'; c.fillText(f.text, X + S * 2, Y); } } c.globalAlpha = 1; }
  function under(c, S) { const mk = G.mark; if (mk && G.t - mk.t < .6) { const p = (G.t - mk.t) / .6, r = 6 + p * 4, X = W.sx(mk.x + .5, mk.y + .5), Y = W.sy(mk.x + .5, mk.y + .5, W.ground(mk.x, mk.y)); c.strokeStyle = `rgba(255,255,255,${.9 * (1 - p)})`; c.lineWidth = 1.6 * S; c.beginPath(); c.ellipse(X, Y, r * S * 1.3, r * S * .65, 0, 0, 7); c.stroke(); } if (root.Build) root.Build.under(c, S); }
  G.draw = () => { const e = G.env(); W.draw({ t: G.t, calm: GS.calm(), actors: actorsNow(), under, over, top, water: root.Fish && root.Fish.water, sky: e.sky, snow: e.snow, hour: e.hour, lamp: G.mode === 'title' ? null : { x: G.me.x + .5, y: G.me.y + .5 }, all: G.drawAll }); G.drawAll = false; };

  let last = 0; G.ms = 0; function frame(t) { requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (document.hidden || !G.s || G.inside) { if (G.inside && !document.hidden) root.Inside.frame(dt); return; } const a = performance.now(); for (let i = 1; i < G.fast; i++) { G.shift += dt * 1000; G.step(dt); } G.step(dt); G.draw(); G.ms = G.ms * .95 + (performance.now() - a) * .05; }
  G.start = () => { W.cv = $('c'); W.ctx = W.cv.getContext('2d'); W.zoom = GS.store.get('hammock-isle-zoom', innerWidth < 500 ? 1.1 : 1.25); W.resize(); new ResizeObserver(() => { W.resize(); if (G.s && !G.inside) G.draw(); }).observe($('stage')); requestAnimationFrame(frame); };
  G.enter = s => { G.s = W.s = s; G.me = { x: Math.round(s.px), y: Math.round(s.py), z: 0, dir: 0, w: 0, pose: '' }; if (!R.canWalk(s, G.me.x, G.me.y)) { const p = R.findSpot(s, 1, 1, G.me.x, G.me.y, 40); if (p) [G.me.x, G.me.y] = p; } G.bugs = []; G.seed = null; W.cells.clear(); W.sea = null; const e = G.env(); W.setTime(e.hour, e.sky, e.season, s.south); W.again = false; G.redo(); G.me.z = W.ground(G.me.x, G.me.y); W.look(G.me.x + .5, G.me.y + .5, 0); G.drawAll = true; };
  root.addEventListener('pagehide', () => G.save()); document.addEventListener('visibilitychange', () => { if (document.hidden) G.save(); });
})(window);
