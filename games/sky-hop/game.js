'use strict';
// Sky Hop, the game itself: your taps, the flight, ghosts, crashes, scores and what's saved
const Game = (() => {
  const $ = id => document.getElementById(id), R = Rules, { EV, DT, GROUND } = R, cv = $('c'), lim = (v, a, b) => Math.max(a, Math.min(b, v)), num = (v, a, b) => Number.isFinite(v) ? lim(Math.floor(v), a, b) : a;
  // ---------- What's saved (old saves: skyhop-skin and the best score stay as they were) ----------
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, raw = obj(GS.store.get('skyhop-save', {})), KEYS = ['flights', 'gates', 'gems', 'stars', 'hops', 'wins', 'bosses', 'steps', 'days', 'w0', 'w1', 'w2', 'w3', 'w4', 'w5', 'up', 'low', 'ground', 'thing', 'spent', 'bumps'];
  const save = { gems: num(raw.gems, 0, 1e6), stars: {}, own: ['blip'], fly: 'blip', st: {}, m: Array.isArray(raw.m) ? raw.m.filter(q => Array.isArray(q) && q.every(Number.isFinite)).slice(0, 3) : [], done: num(raw.done, 0, 1e6), music: raw.music !== false, ghost: raw.ghost !== false, tries: {} };
  for (let i = 0; i < 48; i++) { const v = obj(raw.stars)[i]; if (Number.isFinite(v)) save.stars[i] = v & 15; }   // 8 = finished, 1 2 4 = the three stars
  for (const k of KEYS) save.st[k] = num(obj(raw.st)[k], 0, 1e9); if (Array.isArray(raw.own)) for (const f of raw.own) if (R.FLYERS[f] && !save.own.includes(f)) save.own.push(f); if (save.own.includes(raw.fly)) save.fly = raw.fly;
  let skin = GS.store.get('skyhop-skin', 0); if (!Art.SKINS[skin]) skin = 0; const best = id => GS.best(id) || 0; if (best('skyhop') < Art.SKINS[skin][3]) skin = 0;
  const ghosts = obj(GS.store.get('skyhop-ghosts', {})); let dirty = false;
  const keep = () => { GS.store.set('skyhop-save', { gems: save.gems, stars: save.stars, own: save.own, fly: save.fly, st: save.st, m: save.m, done: save.done, music: save.music, ghost: save.ghost }); dirty = false; };
  const count = (k, n = 1) => { save.st[k] += n; dirty = true; };
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

  // ---------- One flight. run.k: classic · tour · day · level · own · duel · demo ----------
  let run = null, state = 'menu', clock = 0, acc = 0, last = 0, T = 0, press = [0, 0], held = [0, 0], wait = 0, spin = 0, squash = 0, combo = 0, focus = 0, px = 0, warmed = 0;
  const alive = q => q.s.over !== 1;
  function ghostOf(g, name) { const taps = R.unpackTaps(g.t); return taps && R.FLYERS[g.f] ? { taps, fly: g.f, skin: num(g.k, 0, 7), name } : null; }
  function begin(o) {   // makes everything new and waits for your first tap
    const r = run = { ...o, taps: [], ghosts: [], seed: o.seed === undefined ? Math.random() * 2 ** 31 | 0 : o.seed | 0, fly: o.k === 'classic' ? 'blip' : o.fly || save.fly };
    if (r.k !== 'classic') r.L = r.k === 'level' ? Levels.level(r.i) : r.k === 'own' ? Levels.own(r.m) : Levels.tour(r.seed, { mix: r.k !== 'tour' }); const L = r.L, fresh = (f, x) => r.k === 'classic' ? R.classicStart(r.seed) : R.start(L, f, { x, shield: r.bubble ? 1 : 0 });
    r.s = fresh(r.fly); r.me = [{ s: r.s, skin, id: r.fly }]; if (r.k === 'duel') r.me = [{ s: fresh(r.fly, 0), skin: 1, id: r.fly, name: '1' }, { s: fresh(r.fly, -62), skin: 5, id: r.fly, name: '2' }], r.s = r.me[0].s;
    const mine = r.k === 'level' ? ghosts['L' + r.i] : r.k === 'day' ? ghosts.day && ghosts.day.d === r.day ? ghosts.day : null : null; for (const g of [save.ghost && mine && ghostOf(mine), r.friend && ghostOf(r.friend, 'Friend'), r.again && ghostOf(r.again, 'You')]) if (g) r.ghosts.push({ ...g, s: g.fly === r.fly || r.k !== 'classic' ? fresh(g.fly) : fresh('blip'), at: R.finger(g.taps, g.fly) });
    state = 'ready'; press = [0, 0]; held = [0, 0]; acc = 0; spin = 0; combo = 0; focus = 0; px = r.s.x; r.world = L ? L.parts[0].w : 0; Scene.calmDown(); Sound.theme(r.world); Menu.flying(true); hint(); return r;
  }
  const HOW = { hop: 'Tap to hop', glide: 'Tap to hop, hold to glide', lift: 'Hold to rise, let go to sink', flip: 'Tap to fall the other way', bounce: 'Tap to hop. Floors are fine!', zig: 'Tap to turn' };
  function hint(text) { const e = $('hint'), W = run && run.L && R.WORLDS[run.world]; e.textContent = text === undefined ? run.k === 'duel' ? 'Left side: player 1 · right side: player 2' : W && W.id === 'space' && R.FLYERS[run.fly].kind === 'hop' ? 'Tap softly: every tap adds a push' : HOW[R.FLYERS[run.fly].kind] : text; e.classList.toggle('show', !!e.textContent); }
  function tap(p) {
    if (state === 'crash') { if (clock > .32 && run.k !== 'classic' && !endless()) { restart(); } else return; }
    if (state === 'ready') { state = 'fly'; hint(''); Menu.strip(''); GS.played('skyhop'); count('flights'); } if (state !== 'fly') return; press[p] = 1; held[p] = 1;
  }
  const endless = () => ['classic', 'tour', 'day', 'duel'].includes(run.k);
  function restart() { const { k, i, seed, m, day, friend, bubble, fly, demo } = run; begin({ k, i, m, day, friend, bubble, demo, fly: k === 'demo' ? fly : k === 'day' || k === 'duel' || friend ? fly : undefined, seed: k === 'day' || friend ? seed : undefined }); }

  // One step of 1/60 second for everybody in the air
  function step() {
    const r = run; px = r.me[0].s.x; r.py = r.me.map(q => q.s.y); let over = 0;
    r.me.forEach((q, p) => {
      const s = q.s; if (s.over) { over++; return; } const F = R.FLYERS[s.fly]; let d = 0; if (press[p]) { if (s.hold) d = 0; else { d = 1; press[p] = 0; } } else d = F.hold ? held[p] : 0;
      if (p === 0 && (F.hold ? d !== s.hold : d)) r.taps.push(s.t + 1); if (r.k === 'classic') R.classicStep(s, d); else R.step(r.L, s, d); if (s.ev) events(q, p, r); if (s.over) over++;
    });
    for (const g of r.ghosts) if (!g.s.over) { const d = g.at(g.s.t + 1); r.k === 'classic' ? R.classicStep(g.s, d) : R.step(r.L, g.s, d); if (g.s.over === 1 && g.name) Scene.word(Scene.px, g.s.y - 30, g.name === 'You' ? 'Your last flight ended here' : 'Your friend crashed here', '#cfe6ff', 15); }
    if (over === r.me.length || (r.k === 'duel' && over)) finish();
  }
  function events(q, p, r) {
    const s = q.s, e = s.ev, x = Scene.px + (s.x - focusX()), W = r.L ? R.WORLDS[r.L.parts[s.p].w] : R.WORLDS[0], pal = Scene.PAL[r.world];
    if (e & EV.HOP) { count('hops'); Sound.play(W.id === 'reef' ? 'swim' : 'hop', p ? 1.25 : q.id === 'pim' ? 1.4 : q.id === 'klonk' ? .7 : 1); Scene.puff(x - 12, s.y + 14 * s.up, 3, { v: 60, vy: 60 * s.up, col: W.id === 'reef' ? 'rgba(220,245,255,.8)' : 'rgba(255,255,255,.75)', g: 0, life: .35 }); }
    if (e & EV.GATE) { count('gates'); count('w' + (r.L ? r.L.parts[s.p].w : 0)); combo++; if (endless()) Sound.play('gate', s.n - 1); }
    if (e & EV.GEM) { if (r.k !== 'own' && r.k !== 'demo') { save.gems++; count('gems'); Menu.gems(); } Sound.play('gem', s.gems); Scene.puff(x + 8, s.y, 4, { col: ['#39d5ff', '#c5f5ff'], g: 0, v: 120, life: .35, r: 3 }); }
    if (e & EV.STAR) { count('stars'); Sound.play('star'); Scene.puff(x + 10, s.y, 12, { col: ['#ffd23f', '#fff0a8'], life: .6 }); Scene.word(x + 20, s.y - 26, r.k === 'classic' ? '+3' : '⭐', '#ffd23f', 24); }
    if (e & EV.BUMP) { count('bumps'); Sound.play('bump'); Scene.shake(6); Scene.puff(x, s.y, 14, { col: ['#ffb703', '#fff', '#cfe6ff'] }); Scene.word(x, s.y - 34, 'Phew!', '#ffe08a'); }
    if (e & EV.BOUNCE) { squash = 1; Sound.play('bounce'); } if (e & EV.FLIP) { Sound.play('flip'); Scene.word(x + 30, 200, s.up < 0 ? 'Upside down!' : 'Right way up!', '#e2ccff', 22); }
    if (e & EV.WORLD && !r.shown) { r.world = r.L.parts[s.p].w; Sound.play('world'); Sound.theme(r.world); Scene.word(Scene.wide / 2, 210, R.WORLDS[r.world].name, '#fff', 30); GS.say(R.WORLDS[r.world].name); }
    if (e & EV.BOSS) { Sound.play('boss'); Scene.word(Scene.wide / 2, 190, `${R.BOSSES[r.L.boss].name}!`, '#fff', 34); setTimeout(() => state === 'fly' && Scene.word(Scene.wide / 2, 200, 'Catch the sparks ⚡', '#ffe14d', 22), 1100); }
    if (e & EV.SPARK) { Sound.play('spark'); Scene.shake(9); Scene.puff(Scene.px + 235, 270, 18, { col: ['#ffd23f', '#fff', '#ff9f5a'], v: 320 }); Scene.word(Scene.px + 220, 200, 'Hit!', '#ffe14d', 28); }
    if (e & EV.WARN) Sound.play('warn'); if (e & EV.SHOOT) Sound.play('shoot');
    if (e & EV.CRASH) { Sound.play('crash'); GS.buzz(40); Scene.shake(9); Scene.puff(x, s.y, 16, { col: [Art.OWN[q.id][0], '#fff', pal.ground[0]], v: 260 }); const y = s.why || {}; if (p === 0) Scene.hit(y); count(y.k === 'ground' ? 'ground' : y.up === 1 ? 'up' : y.up === 0 ? 'low' : 'thing'); Scene.word(Math.max(118, x + 24), lim(s.y - 40, 60, 480), y.k === 'ground' ? 'Down to the ground' : y.k === 'roof' ? 'Up to the ceiling' : y.up === 1 ? 'Too high' : y.up === 0 ? 'Too low' : 'Bonk!', '#fff', 22); q.fall = 0; }
  }
  const record = () => ({ f: run.fly, k: run.me[0].skin, t: R.packTaps(run.taps) });
  function finish() {
    const r = run, s = r.s; state = s.over === 2 ? 'won' : 'crash'; clock = 0; count('steps', s.t); hint('');
    if (r.k === 'level') {
      if (s.over === 2) {
        const had = save.stars[r.i] || 0, now = had | s.stars | 8, got = [1, 2, 4].filter(b => now & b && !(had & b)).length; save.stars[r.i] = now; r.gain = got * 5 + (had & 8 ? 0 : 10); save.gems += r.gain; count('wins'); if (r.L.boss) count('bosses'); save.tries[r.i] = 0; r.had = had;
        const g = ghosts['L' + r.i], bits = n => (n & 1) + (n >> 1 & 1) + (n >> 2 & 1); if (!r.bubble && (!g || bits(s.stars) >= num(g.s, 0, 3))) { ghosts['L' + r.i] = { ...record(), s: bits(s.stars) }; GS.store.set('skyhop-ghosts', ghosts); }
        GS.result('skyhop-level', r.i + 1); GS.result('skyhop-stars', bits(s.stars)); if (r.L.boss) GS.result('skyhop-boss', 1); Sound.play('win'); GS.confetti(r.L.boss ? 140 : 60);
      } else { save.tries[r.i] = (save.tries[r.i] || 0) + 1; r.far = Math.min(99, Math.round(s.x / r.L.len * (r.L.boss ? 50 : 100) + (s.boss ? (1 - s.boss.hp / s.boss.max) * 50 : 0))); }
    } else if (r.k === 'own') { if (s.over === 2) Sound.play('win'); r.far = Math.round(s.x / r.L.len * 100); }
    else if (r.k === 'classic') { r.before = best('skyhop'); r.res = GS.best('skyhop', s.n); save.gems += s.n; count('gems', s.n); if (r.res.isNew) GS.confetti(); }
    else if (r.k === 'tour') { r.res = GS.best('skyhop-tour', s.n); if (r.res.isNew && s.n > 9) GS.confetti(); }
    else if (r.k === 'day') { const g = ghosts.day && ghosts.day.d === r.day ? ghosts.day : null; if (!g) count('days'); r.res = { best: Math.max(s.n, g ? g.n : 0), isNew: !g || s.n > g.n, first: !g }; if (r.res.isNew) { ghosts.day = { ...record(), d: r.day, n: s.n }; GS.store.set('skyhop-ghosts', ghosts); } GS.result('skyhop-day', s.n); }
    keep(); Menu.gems(); Menu.missions(); setTimeout(() => run === r && (state === 'crash' || state === 'won') && Menu.ended(r), s.over === 2 ? 900 : endless() ? 620 : 380);
  }
  const link = (r, n) => { const u = new URL(location.href.split(/[?#]/)[0]); if (r.k === 'classic' || r.k === 'tour') u.searchParams.set('beat', `${r.k === 'classic' ? 'skyhop' : 'skyhop-tour'}.${n}`); return u.href + '#g=' + GS.pack({ m: r.k, s: r.seed, i: r.i, d: r.day, ...record() }); };
  function fromLink() {   // a friend's flight: only numbers and letters we know, and the score comes from flying it again right here
    const m = /#g=([\w-]+)/.exec(location.hash); if (!m) return null; const g = GS.unpack(m[1]); if (!g || !['classic', 'tour', 'day', 'level'].includes(g.m) || !R.FLYERS[g.f] || !Number.isInteger(g.s)) return null; const taps = R.unpackTaps(g.t); if (!taps) return null;
    if (g.m === 'level' && !Levels.LIST[g.i]) return null; const day = typeof g.d === 'string' && /^\d{4}-\d\d-\d\d$/.test(g.d) ? g.d : null; if (g.m === 'day' && !day) return null;
    const at = R.finger(taps, g.f), end = (taps[taps.length - 1] || 0) + 900; let s, L; if (g.m === 'classic') s = R.classicStart(g.s); else { L = g.m === 'level' ? Levels.level(g.i) : Levels.tour(g.s, { mix: g.m === 'day' }); s = R.start(L, g.f); } while (!s.over && s.t < end && s.t < 72000) L ? R.step(L, s, at(s.t + 1)) : R.classicStep(s, at(s.t + 1));
    return { k: g.m, seed: g.s, i: g.i, day, fly: g.f, friend: { f: g.f, k: g.k, t: g.t }, n: s.n, won: s.over === 2 };
  }

  // ---------- The picture, as often as the screen can ----------
  const focusX = () => { const a = run.me[0], b = run.me[1]; return a.s.x + (b && !alive(a) && alive(b) ? (b.s.x - a.s.x) * focus : 0); };
  function frame(now) {
    requestAnimationFrame(frame); let dt = Math.min(.05, (now - last) / 1000); last = now; if (document.hidden) return; if (Math.abs(dt - DT) < .0032) dt = DT; T += dt; clock += dt; const r = run; if (!r) return;
    if (state === 'fly') { acc += dt; let n = 0; while (acc >= DT - 1e-6 && state === 'fly' && n++ < 4) { step(); acc -= DT; } if (n >= 4) acc = 0; Sound.music(dt, save.music); if (dirty && r.s.t % 600 === 0) keep(); }
    if (state === 'crash') { for (const q of r.me) if (q.fall !== undefined) { q.fall += 1500 * dt * q.s.up; q.s.y = q.s.up > 0 ? Math.min(GROUND - 16, q.s.y + q.fall * dt) : Math.max(R.TOP + 16, q.s.y + q.fall * dt); } if (!endless() && clock > 1.15) restart(); }
    if (r.k === 'duel' && !alive(r.me[0])) focus = Math.min(1, focus + dt * 2); squash = Math.max(0, squash - dt * 4);
    picture(r, dt);
  }
  function picture(r, dt) {
    const s = r.s, L = r.L, a = state === 'fly' ? lim(acc / DT, 0, 1) : 1, rdy = state === 'ready' || state === 'menu', cl = r.k === 'classic', W = L ? R.WORLDS[L.parts[s.p].w] : R.WORLDS[0], bob = rdy ? Math.sin(T * 3) * 9 : 0, next = L && L.parts[s.p + 1];
    const x = cl ? s.far : focusX(), was = cl ? s.far - (state === 'fly' ? 2.5 : 0) : state === 'fly' ? x - (r.me[0].s.x - px) : x, look = (q, i, ghost) => { const f = q.s, y0 = !ghost && state === 'fly' && r.py ? r.py[i] : f.y, k = R.FLYERS[f.fly].kind; if (k === 'flip' && !ghost) spin += ((f.turn * f.up > 0 ? 0 : Math.PI) - spin) * Math.min(1, dt * 12); return { id: f.fly, y: y0 + (f.y - y0) * a + bob, rot: state === 'crash' && f.over === 1 ? Math.min(1.6, clock * 4) : lim(f.v / (cl ? 600 : W.hop * 1.4), -.55, 1.1), spin: ghost ? 0 : spin, skin: q.skin, hold: f.hold, up: f.up, over: f.over, safe: f.safe, shield: f.shield, squash: ghost ? 0 : squash, dx: cl ? 0 : f.x - x, ghost, name: q.name }; };
    const v = { s, L, a, x, px: was, y: (r.me[0].s.y) + bob, t: T, dt, time: cl ? s.t : s.t - 1, world: r.world, next: next ? next.w : r.world, edge: next ? next.x : 1e9, dark: L && r.world === 3 && r.k !== 'duel' && state !== 'edit', night: cl ? Math.min(1, s.n / 60) * .7 + (Look.isDark() ? .3 : 0) : 0, speed: state === 'fly' ? 150 : 0, cut: rdy, flyers: state === 'menu' && Menu.where !== 'home' || state === 'edit' ? [] : [...r.ghosts.filter(g => g.s.over !== 1).map(g => look(g, 0, 1)), ...r.me.map((q, i) => look(q, i))] };
    if (cl) { const ps = [...s.pillars, ...R.classicAhead(s, Scene.wide - Scene.px + 160).map(q => q.p)]; v.towers = ps.map(p => ({ kind: p.hue < 220 ? 2 : p.hue < 250 ? 0 : 1, x: p.x - 110 + Scene.px, a: p.top, b: p.top + p.gap })); v.stars = s.stars.map((q, i) => ({ x: q.x, y: q.y, id: i })); }
    Scene.draw(v); if (state === 'edit') { s.t++; Maker.mark(Scene.ctx); } else if (state !== 'menu') hud(r, s, L);
    if (next && warmed !== next.x && next.x - s.x < 900) { warmed = next.x; Scene.warm(next.w); }
  }
  function hud(r, s, L) {
    const c = Scene.ctx, w = Scene.wide, text = (q, x, y, px, col = '#fff') => { c.font = `800 ${px}px Rubik, sans-serif`; c.lineJoin = 'round'; c.lineWidth = px * .16; c.strokeStyle = 'rgba(12,16,44,.6)'; c.strokeText(q, x, y); c.fillStyle = col; c.fillText(q, x, y); }; c.textAlign = 'center';
    if (r.k === 'duel') { text(`${r.score[0]} : ${r.score[1]}`, w / 2, 62, 38); return; }
    if (endless()) { if (state !== 'ready') text(s.n, w / 2, 84, 54); return; }
    const l = 22, W2 = w - 100, p = lim(s.x / L.len, 0, 1); Art.box(c, l, 27, W2, 14, 7, 'rgba(12,16,44,.5)');
    if (s.boss) { const b = s.boss; for (let i = 0; i < b.max; i++) Art.box(c, l + 3 + i * (W2 - 6) / b.max, 30, (W2 - 6) / b.max - 3, 8, 4, i < b.hp ? '#ff5d72' : 'rgba(255,255,255,.18)'); } else Art.box(c, l + 3, 30, Math.max(8, (W2 - 6) * p), 8, 4, '#ffd23f');
    for (let i = 0; i < (r.k === 'own' ? L.stars : 3); i++) Art.star(c, l + 14 + i * 27, 60, 10, 0, !(s.stars & 1 << i));
  }

  // ---------- Taps, keys, a gamepad ----------
  const side = e => { if (run.k !== 'duel') return 0; const b = cv.getBoundingClientRect(); return e.clientX > b.left + b.width / 2 ? 1 : 0; }, fingers = new Map();
  cv.addEventListener('pointerdown', e => { e.preventDefault(); if (!run || state === 'menu' || state === 'edit') return; const p = side(e); fingers.set(e.pointerId, p); tap(p); });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (fingers.has(e.pointerId)) { held[fingers.get(e.pointerId)] = 0; fingers.delete(e.pointerId); } });
  const KEY = { Space: 0, KeyW: 0, ArrowUp: 1, Enter: 1, KeyL: 1 }, which = e => KEY[e.code] === undefined ? -1 : run && run.k === 'duel' ? KEY[e.code] : 0;
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'Escape' || e.code === 'KeyP') { if (e.key === 'Escape' && document.querySelector('dialog[open]')) return; if (Menu.back(e.key === 'Escape')) e.preventDefault(); return; }
    if (state === 'menu' || state === 'edit' || $('overlay').classList.contains('show') || (e.target.closest && e.target.closest('button, a, input') && e.code !== 'KeyW' && e.code !== 'ArrowUp')) return;
    if (e.code === 'KeyR' && !endless()) return restart(); const p = which(e); if (p < 0 || (e.code === 'Enter' && run.k !== 'duel')) return; e.preventDefault(); if (!e.repeat) tap(p);
  });
  addEventListener('keyup', e => { const p = which(e); if (p >= 0) held[p] = 0; });
  let pad = 0; setInterval(() => { if (state === 'menu' || !navigator.getGamepads) return; for (const g of navigator.getGamepads()) if (g) { const b = g.buttons.some((q, i) => i < 4 && q.pressed) ? 1 : 0; if (b && !pad) tap(0); if (!b && pad) held[0] = 0; pad = b; } }, 16);
  const pause = () => { if (state === 'fly') { state = 'pause'; keep(); Menu.paused(); } };
  GS.onAway(pause); GS.leaving(keep);
  const fit = () => Scene.size(cv); new ResizeObserver(fit).observe(cv); addEventListener('resize', fit); fit(); requestAnimationFrame(t => { last = t; frame(t); });
  return { save, keep, count, best, ghosts, today, begin, restart, pause, link, fromLink, get run() { return run; }, get state() { return state; }, set state(v) { state = v; acc = 0; }, get skin() { return skin; }, set skin(i) { skin = i; GS.store.set('skyhop-skin', i); }, tap, step, spend(n) { save.gems -= n; count('spent', n); keep(); } };
})();
