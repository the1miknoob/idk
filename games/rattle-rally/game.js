'use strict';
// Rattle Rally, part 9: the game itself: screens, buttons, sound, saving.
(R => {
  const $ = id => document.getElementById(id), { Run, DT, LEVELS, CARS, WORLDS, GAS, AGAIN } = R, KEY = 'rattle-rally', stage = $('stage'), art = new R.Art($('c'));
  const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])), int = (v, a, b, d = a) => Number.isFinite(+v) && v !== null ? Math.max(a, Math.min(b, Math.round(+v))) : d;
  const fmt = n => { const c = Math.floor(n / 1.2), m = Math.floor(c / 6000), s = c / 100 - m * 60; return m + ':' + s.toFixed(2).padStart(5, '0'); }, dark = () => document.documentElement.dataset.theme ? document.documentElement.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;

  // ---- what's saved ----
  const color = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : null;
  // A car from a save or a link: only known parts and safe numbers get through
  R.carOf = j => {
    if (!j || typeof j !== 'object') return null; const up = [0, 1, 2, 3].map(i => int(Array.isArray(j.up) ? j.up[i] : 0, 0, 5)), c = Array.isArray(j.c) ? j.c : [];
    if (typeof j.id === 'string' && Object.hasOwn(CARS, j.id)) { const o = CARS[j.id]; return { ...o, up, c: [color(c[0]) || o.c[0], color(c[1]) || o.c[1]] }; }
    if (typeof j.d !== 'string') return null; const d = j.d.split('|').slice(0, 9).map(r => [...r.slice(0, 14)].map(t => Object.hasOwn(R.PARTS, t) ? t : '.').join('')).join('|'); if (!d.includes('D')) return null;
    return { id: '', n: String(j.n || 'My car').slice(0, 20), d, c: [color(c[0]) || '#3d7bff', color(c[1]) || '#ffd34d'], up: [0, 0, 0, 0], k: {}, own: true };
  };
  R.carJson = c => c.id ? { id: c.id, up: c.up || [0, 0, 0, 0], c: c.c } : { d: c.d, c: c.c, n: c.n };
  const load = () => {
    let s = GS.store.get(KEY, null); if (!s || typeof s !== 'object' || Array.isArray(s)) s = {}; const o = { v: 1, best: {}, bolts: int(s.bolts, 0, 1e7, 0), cars: {}, car: typeof s.car === 'string' ? s.car : 'pip', mine: [], tracks: [], parts: Array.isArray(s.parts) ? s.parts.filter(p => typeof p === 'string' && Object.hasOwn(R.PARTS, p)) : [], ghost: s.ghost === 'robot' || s.ghost === 'off' ? s.ghost : 'best', day: {}, far: { m: int(s.far && s.far.m, 0, 1e6, 0) } };
    const good = b => b && typeof b === 'object' && Number.isFinite(b.n) && b.n > 0, run = b => ({ n: int(b.n, 1, 1e7), m: int(b.m, 0, 3, 1), k: typeof b.k === 'string' ? b.k : '', c: b.c, f: Array.isArray(b.f) ? b.f.map(x => int(x, 0, 1e7, 0)) : [] }); for (const k in s.best || {}) if (good(s.best[k])) o.best[k] = run(s.best[k]); if (good(s.day) && typeof s.day.key === 'string') o.day = { ...run(s.day), key: s.day.key };
    for (const t of Array.isArray(s.tracks) ? s.tracks.slice(0, 40) : []) { const q = R.trackOf(t); if (q) { if (good(t.b) && typeof t.b.k === 'string') q.b = run(t.b); o.tracks.push(q); } }
    for (const id in CARS) { const c = (s.cars || {})[id]; if (c && typeof c === 'object' || id === 'pip') { const q = R.carOf({ id, up: c && c.up, c: c && c.c }); o.cars[id] = { up: q.up, c: q.c }; } }
    for (const m of Array.isArray(s.mine) ? s.mine.slice(0, 24) : []) { const c = R.carOf({ ...m, id: 0 }); if (c) o.mine.push(R.carJson(c)); } return o;
  };
  const save = load(), keep = () => { GS.store.set(KEY, save); purse(); };
  const gold = l => R.GOLD && R.GOLD[l.id] ? R.GOLD[l.id][0] : Math.round(trackOf(l).f * 10), goals = g => [Math.round(g * 1.1), Math.round(g * 1.35)], medalOf = (n, g) => { const [a, b] = goals(g); return n <= a ? 3 : n <= b ? 2 : 1; };
  const trackOf = l => l.tr || (l.tr = R.compile(l.t, l.w, l.n)), done = () => LEVELS.filter(l => save.best[l.id]).length, open = i => i <= done() + 2;   // ✏️ EDIT: how many tracks you may skip (2)
  const purse = () => { document.querySelectorAll('.bolts').forEach(b => { b.textContent = save.bolts; }); $('medals').textContent = LEVELS.reduce((a, l) => a + (save.best[l.id] ? 1 : 0), 0); };
  const myCars = () => [...Object.keys(CARS).filter(id => save.cars[id]).map(id => ({ key: id, car: R.carOf({ id, ...save.cars[id] }) })), ...save.mine.map((m, i) => ({ key: 'm' + i, car: R.carOf(m) }))], myCar = () => (myCars().find(c => c.key === save.car) || myCars()[0]).car;

  // ---- sound: an engine that hums with the wheels, and a rocket ----
  const snd = {
    ac: null, start() { if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try {
      const a = this.ac = new C(), m = this.m = a.createGain(), f = this.f = a.createBiquadFilter(); m.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 500; this.o = ['sawtooth', 'square'].map((t, i) => { const o = a.createOscillator(), g = a.createGain(); o.type = t; g.gain.value = i ? .5 : .6; o.connect(g); g.connect(f); o.start(); return o; }); f.connect(m); m.connect(a.destination);
      const n = a.createBuffer(1, a.sampleRate, a.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = a.createBufferSource(); s.buffer = n; s.loop = true; const b = a.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = 700; b.Q.value = .6; this.j = a.createGain(); this.j.gain.value = 0; s.connect(b); b.connect(this.j); this.j.connect(a.destination); s.start(); } catch (e) { this.ac = null; } },
    hum(rpm, gas, fire) { if (!this.ac) return; const t = this.ac.currentTime, v = GS.muted ? 0 : 1; this.o[0].frequency.setTargetAtTime(46 + rpm * 120, t, .05); this.o[1].frequency.setTargetAtTime(23 + rpm * 60, t, .05); this.f.frequency.setTargetAtTime(260 + rpm * 700 + (gas ? 420 : 0), t, .06); this.m.gain.setTargetAtTime(v * (gas ? .05 : .026), t, .06); this.j.gain.setTargetAtTime(fire ? v * .16 : 0, t, .04); },
    off() { if (this.ac) { const t = this.ac.currentTime; this.m.gain.setTargetAtTime(0, t, .05); this.j.gain.setTargetAtTime(0, t, .05); } },
  };

  // ---- buttons ----
  let keysHeld = 0, padHeld = 0, joyHeld = 0, joyWas = 0, lastKey = false; const KEYS = { ArrowRight: 1, KeyD: 1, ArrowLeft: 2, KeyA: 2, ArrowUp: 4, KeyW: 4, ArrowDown: 8, KeyS: 8, Space: 16, ShiftLeft: 16, ShiftRight: 16 }, typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
  addEventListener('keydown', e => {
    lastKey = true; if (e.code === 'Escape' && shown()) { e.preventDefault(); if (e.repeat) return; if (view === 'play' && G && !G.end) return resume(); for (const k of ['no', 'ok', 'out', 'map']) { const q = $('card').querySelector(`[data-do=${k}]`); if (q) return q.click(); } return; }   // (Esc: out of every card)
    if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return; if (view !== 'play') { if (e.code === 'Escape' && view !== 'home' && !shown()) { e.preventDefault(); go(R.back ? R.back() : 'home'); } return; }
    if (e.code === 'KeyR' || e.code === 'Backspace') { e.preventDefault(); if (!e.repeat) again(); return; } if (e.code === 'KeyP' || e.code === 'Escape') { e.preventDefault(); if (!e.repeat) (shown() ? resume : pause)(); return; } if (shown()) return;
    const b = KEYS[e.code]; if (b) { e.preventDefault(); keysHeld |= b; press(); }
  });
  addEventListener('keyup', e => { const b = KEYS[e.code]; if (b) keysHeld &= ~b; }); addEventListener('blur', () => { keysHeld = padHeld = 0; showPads(); });
  const fingers = new Map(), showPads = () => { const b = keysHeld | padHeld | joyHeld; for (const p of stage.querySelectorAll('.pad')) p.classList.toggle('on', !!(b & +p.dataset.b)); };
  const under = e => { const p = document.elementFromPoint(e.clientX, e.clientY), q = p && p.closest && p.closest('.pad'); return q ? +q.dataset.b : 0; }, sum = () => { padHeld = 0; for (const v of fingers.values()) padHeld |= v; showPads(); };
  $('hud').addEventListener('pointerdown', e => { const q = e.target.closest('.pad'); if (!q) return; e.preventDefault(); lastKey = false; if (q.hasPointerCapture && q.hasPointerCapture(e.pointerId)) q.releasePointerCapture(e.pointerId); fingers.set(e.pointerId, +q.dataset.b); sum(); press(); GS.buzz(8); });
  addEventListener('pointermove', e => { if (fingers.has(e.pointerId)) { const b = under(e); if (b !== fingers.get(e.pointerId)) { fingers.set(e.pointerId, b); sum(); } } }); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (fingers.delete(e.pointerId)) sum(); });
  $('hud').addEventListener('contextmenu', e => e.preventDefault()); $('c').addEventListener('pointerdown', () => { if (view === 'play' && G && G.run.over === 'crash' && G.run.dead > 10) G.wake = true; });
  function gamepad() {   // right trigger or A: gas, left trigger or B: brake, stick: turn, X: rocket, Y: again, Start: pause
    if (!navigator.getGamepads) return; let b = 0, x = 0; for (const p of navigator.getGamepads()) if (p && p.connected) { const d = i => p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > .3), a = p.axes[0] || 0; if (d(7) || d(0)) b |= 1; if (d(6) || d(1)) b |= 2; if (a < -.35 || d(14)) b |= 4; if (a > .35 || d(15)) b |= 8; if (d(2) || d(5)) b |= 16; if (d(3)) x |= 1; if (d(9)) x |= 2; if (d(0)) x |= 4; }
    if (b !== joyHeld) { joyHeld = b; showPads(); if (b) press(); } const n = x & ~joyWas; joyWas = x; if (view === 'play') { if (n & 1) again(); if (n & 2) (shown() ? resume : pause)(); } if (n & 4 && (shown() || view === 'home')) { const q = shown() ? $('card').querySelector('.gold') : $('goPlay'); if (q) q.click(); }
  }

  // ---- driving ----
  let view = 'home', G = null, last = 0, acc = 0, slow = 0, shake = 0; const cam = { x: 0, y: 0, w: 24, fx: .36, fy: .6 }, shown = () => $('overlay').classList.contains('show');
  // m: what is being driven: { kind: 'level' | 'daily' | 'endless' | 'dare' | 'test', tr, car, id, gold, ghosts: [{ n, k, car, name }] }
  function play(m) {
    if (!m.car) m.car = myCar(); G = { m, tr: m.tr, car: m.car, run: new Run(m.tr, m.car), keys: [], go: false, end: 0, said: 0, crash: 0, splits: [], wake: false, ghosts: (m.ghosts || []).map(g => ({ run: new Run(m.tr, g.car), k: g.k, i: 0, car: g.car, name: g.name, f: [] })) };
    acc = 0; art.bits.length = 0; art.says.length = 0; closeCard(); go('play'); const f = document.activeElement; if (f && stage.contains(f)) f.blur();   // (or Space would press the last button again)
    follow(0, true); $('fire').hidden = !G.run.ch.cells.some(c => R.PARTS[c.t].jet);
  }
  function again() { if (!G) return; GS.sfx('click'); const m = G.m; if (m.fresh) m.fresh(m); play(m); if (keysHeld | padHeld | joyHeld) press(); }
  function press() { if (view === 'play' && G && !shown()) { snd.start(); if (G.run.over === 'crash') G.wake = true; } }
  function tick() {
    const r = G.run; let b = shown() ? 0 : keysHeld | padHeld | joyHeld; if (!G.go) { if (!(b & 31)) return false; G.go = true; GS.played(KEY); }
    if (r.over === 'crash') { if (r.dead > 150 || G.wake && r.dead > 28) { if (G.m.kind === 'endless') { if (!G.end) finish(); } else if (r.flags) b = AGAIN; else { const m = G.m; if (m.fresh) m.fresh(m); play(m); return false; } } else b = 0; } else G.wake = false;
    if (G.stuck && b & 31 && r.stuck > 700 && !r.tr.endless) b = AGAIN;
    if (r.over !== 'done' && G.keys.length < 80000) G.keys.push(b); r.step(b); for (const q of G.ghosts) if (q.i < q.k.length + 400) { q.run.step(q.k[q.i++] || 0); for (const e of q.run.ev) if (e[0] === 'flag') q.f[e[1]] = q.run.n; q.run.ev.length = 0; }
    for (const e of r.ev) happen(e); r.ev.length = 0; return true;
  }
  const DUST = [['#e9dcc0', '#cbb48c'], ['#ffd9a0', '#e0a86a'], ['#ffffff', '#dcecff'], ['#c9d0e2', '#8f9abf'], ['#fff0c0', '#e8cf8e'], ['#dfe2f2', '#a3a8c4']];
  function happen([k, x, y, z]) {   // what just happened: show it, let it sound
    const r = G.run, w = w0(); if (k === 'got') { const [, , X, Y] = [0, 0, y, z]; if (x === 'o') { art.puff(X, Y, 6, ['#ffc933', '#ffe08a'], 3); G.pitch = G.time0 && r.n - G.time0 < 60 ? Math.min(12, G.pitch + 1) : 0; G.time0 = r.n; GS.tone(660 * Math.pow(1.0595, G.pitch * 2), .09, 'square', .045); GS.tone(990 * Math.pow(1.0595, G.pitch * 2), .12, 'square', .03, .05); } else { art.puff(X, Y, 12, ['#ff4d5e', '#ffffff', '#ffd23e'], 5); GS.sfx('point'); art.say(x === 'r' ? 'Rocket filled!' : 'Fuel!', '#ffd23e'); } }
    else if (k === 'land') { if (r.n - (G.landed || 0) > 12) { G.landed = r.n; const f = Math.min(1, z / 14); art.puff(x, y, 3 + f * 9, DUST[w], 2 + f * 3); GS.tone(110, .1 + f * .06, 'sine', .05 + f * .1, 0, 45); if (f > .6) { shake = Math.max(shake, f * .22); GS.buzz(12); } } }
    else if (k === 'hit') { const f = Math.min(1, z / 6); art.puff(x, y, 4 + f * 8, ['#ffe066', '#ffffff', '#ff9d2e'], 4 + f * 4, 1, .16); GS.tone(190, .08, 'square', .03 + f * .05, 0, 70); shake = Math.max(shake, f * .3); }
    else if (k === 'lose') { GS.tone(300, .12, 'square', .06, 0, 90); shake = Math.max(shake, .3); if (!G.lost) { G.lost = 1; art.say('You lost a block!', '#ffd23e'); } }
    else if (k === 'smash') { art.puff(x, y, 9, ['#e0a055', '#b87636', '#f3c48a'], 6, 1, .34, .9); GS.tone(240 + Math.random() * 80, .07, 'square', .05, 0, 80); }
    else if (k === 'boom') { art.puff(x, y, 34, ['#ffffff', '#ffe066', '#ff9d2e', '#ff4d5e', '#4a5273'], 11, 1, .5, 1); GS.tone(130, .4, 'sawtooth', .16, 0, 30); shake = .7; GS.buzz(40); }
    else if (k === 'crash') { snd.off(); if (z !== 'fall') { art.puff(x, y, 22, ['#ffffff', '#ffe066', '#ff9d2e', G.car.c[0]], 9, 1, .34, .9); shake = .6; slow = GS.calm() ? 0 : .5; } GS.sfx('hit'); GS.tone(200, .35, 'sawtooth', .1, 0, 40); GS.buzz(60); art.say(z === 'fall' ? 'Whoops!' : 'Crash!', '#ff8a96'); GS.say('Crash. Press any button to go on.'); }
    else if (k === 'hop') { art.puff(x, y, 8, ['#ff4d6d', '#ffffff'], 5); GS.tone(180, .22, 'sine', .12, 0, 520); GS.buzz(12); } else if (k === 'zone') { art.say(WORLDS[x].n, '#ffffff'); GS.sfx('level'); if (WORLDS[x].g < 10) GS.toast('🌌 Moon base: less gravity here!'); }
    else if (k === 'flip') { art.say(x > 1 ? x + '× ' + y + '!' : y + '!', '#ffd23e'); GS.sfx('level'); } else if (k === 'air') { art.say('Big air!', '#7ff0dc'); GS.sfx('point'); }
    else if (k === 'flag') { G.splits[x] = r.n; const q = G.ghosts[0], t = q && q.f[x]; art.say(q ? t ? '+' + ((r.n - t) / 120).toFixed(2) + ' s' : 'You are ahead!' : 'Flag ' + x + '!', q && t ? '#ff9aa4' : '#8df0a8'); GS.sfx('place'); art.puff(r.flag, -R.base(r.tr.h, r.flag) - 1.5, 10, ['#2fc26a', '#ffffff'], 4); }
    else if (k === 'stuck') { art.say('Upside down? Press ' + (lastKey ? 'R' : '↻'), '#ffd23e'); G.stuck = 1; } else if (k === 'done') { const y0 = -R.base(r.tr.h, r.tr.f); if (G.slowed = !GS.calm()) slow = .5; for (let i = 0; i < 3; i++) art.puff(r.tr.f + 1 + i, y0 - 3.5, 22, ['#ff4d5e', '#ffd23e', '#3d8bff', '#2fc26a', '#ffffff'], 7, 1, .26, 1.8); GS.sfx('win'); G.end = 1; setTimeout(((g) => () => { if (G === g && view === 'play') finish(); })(G), 1150); }
    else if (k === 'empty') { G.end = 1; setTimeout(((g) => () => { if (G === g && view === 'play') finish(); })(G), 600); }
  }
  function follow(dt, now) {   // the camera looks ahead of the car
    const r = G.run, ch = r.ch, tall = art.H > art.W * 1.05, base = tall ? 14 + art.W / 90 : Math.max(19, Math.min(30, art.W / 38)), sp = r.over === 'crash' ? 0 : Math.sqrt(ch.vx * ch.vx + ch.vy * ch.vy), W = base + Math.min(tall ? 5 : 9, sp * .32), k = now ? 1 : 1 - Math.exp(-dt * 5.5);
    cam.fx = tall ? .34 : .36; cam.fy = tall ? .44 : art.H < 360 ? .56 : .58; cam.w += (W - cam.w) * (now ? 1 : 1 - Math.exp(-dt * 1.8)); cam.x += (ch.x + Math.max(-3, Math.min(tall ? 3.4 : 6, ch.vx * .3)) - cam.x) * k; let g = r.w.near(ch.x + 3); if (g > 1e8) g = ch.y + 1; const ty = Math.min(ch.y, r.w.lows[Math.max(0, Math.min(r.w.lows.length - 1, Math.round(ch.x)))] - 4) * .62 + Math.min(g - 1.2, ch.y + 5) * .38; cam.y += (ty - cam.y) * (now ? 1 : 1 - Math.exp(-dt * 7));
  }
  function effects(dt) {   // dust behind spinning wheels, smoke behind rockets
    const r = G.run, ch = r.ch, w = r.w; if (r.over === 'crash') return; for (const q of r.c.ws) if (q.on) { const B = w.bs[q.b], slip = Math.abs(B.w * B.r - (ch.vx * ch.c + ch.vy * ch.s)); if (B.tc && slip > 2.5 && Math.random() < dt * 34) art.puff(B.x - .1, B.y + B.r * .9, 1, B.tk === 2 ? ['#6d4a2c'] : DUST[w0()], 2.4, 1.4, .24, .5); if (B.wet && Math.random() < dt * 30 && Math.abs(ch.vx) > 2) art.puff(B.x, B.y - .4, 1, ['#dff4ff', '#9fd8ff'], 4, 2.2, .2, .6); }
    if (r.fire && Math.random() < dt * 50) for (const q of ch.cells) if (R.PARTS[q.t].jet) { const [jx, jy] = R.PARTS[q.t].jet, x = q.x - jx * .8, y = q.y - jy * .8; art.puff(ch.x + ch.c * x - ch.s * y, ch.y + ch.s * x + ch.c * y, 1, ['#ffffff', '#d5dbea', '#ffcf8a'], 1.6, .4, .3, .6); }
  }
  const w0 = () => G.tr.endless ? R.zoneOf(G.run.ch.x) : G.tr.w;
  // The time (or how far), the road ahead, and what the ghost does
  function hud() {
    const g = art.g, { W } = art, r = G.run, m = G.m, box = (x, y, w, h) => { g.fillStyle = 'rgba(16,22,43,.8)'; g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, 11) : g.rect(x, y, w, h); g.fill(); }, end = m.kind === 'endless'; g.textAlign = 'left'; g.textBaseline = 'middle';
    const s = end ? Math.max(0, Math.floor(r.top - 5)) + ' m' : fmt(r.n), big = W < 420 ? 20 : 25; g.font = `700 ${big}px Rubik, sans-serif`; const d = g.measureText('0').width + .5, wide = [...s].reduce((a, c) => a + (/\d/.test(c) ? d : g.measureText(c).width), 0); box(9, 9, wide + 24, big + 17); g.fillStyle = '#ffffff'; let x = 21; for (const c of s) { g.fillText(c, x, 10 + (big + 17) / 2); x += /\d/.test(c) ? d : g.measureText(c).width; }
    const y1 = big + 34; box(9, y1, 62, 26); g.fillStyle = '#ffc933'; g.beginPath(); for (let q = 0; q < 6; q++) g.lineTo(26 + Math.cos(q * Math.PI / 3) * 8, y1 + 13 + Math.sin(q * Math.PI / 3) * 8); g.fill(); g.fillStyle = '#2a2f4a'; g.beginPath(); g.arc(26, y1 + 13, 3, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.font = '700 15px Rubik, sans-serif'; g.fillText(r.bolts, 40, y1 + 14);
    const x0 = wide + 48, x1 = W - 114, w = x1 - x0; if (w > 60) { const y = 9 + (big + 17) / 2; if (end) { box(x0 - 8, y - 12, w + 16, 24); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x0 + 40, y - 4, w - 44, 8); g.fillStyle = r.fuel > .3 ? '#59d98a' : Math.sin(art.t * 9) > 0 ? '#ff4d5e' : '#ff9aa4'; g.fillRect(x0 + 40, y - 4, (w - 44) * r.fuel, 8); g.fillStyle = '#fff'; g.font = '600 13px Rubik, sans-serif'; g.fillText('Fuel', x0 + 4, y + .5); } else { const X = v => x0 + w * Math.max(0, Math.min(1, (v - 5) / (r.tr.f - 5))); box(x0 - 8, y - 12, w + 16, 24); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x0, y - 2, w, 4); g.fillStyle = '#ffd23e'; g.fillRect(x0, y - 2, X(r.top) - x0, 4); for (const f of r.marks) { g.fillStyle = f <= r.flag && r.flags ? '#59d98a' : '#ffffff'; g.fillRect(X(f) - 1.5, y - 7, 3, 14); } for (const q of G.ghosts) { g.fillStyle = 'rgba(200,214,255,.95)'; g.beginPath(); g.arc(X(q.run.ch.x), y, 5, 0, 7); g.fill(); } g.fillStyle = G.car.c[0]; g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); g.arc(X(r.ch.x), y, 6.5, 0, 7); g.fill(); g.stroke(); } }
    g.textBaseline = 'alphabetic'; const lv = Math.round(r.boost * 50) / 50; if (lv !== G.lv) { G.lv = lv; const f = $('fire'); f.style.setProperty('--lv', lv); f.dataset.full = lv > .55 ? 1 : 0; }
  }

  // ---- the start screen drives by itself ----
  let demo = null; function newDemo() { const L = LEVELS.filter(q => !/B|R|X|m\d/.test(q.t)), l = L[Math.floor(Math.random() * L.length)], own = l.car || ['pip', 'zip', 'bounce', 'pip', 'mag', 'both'][Math.floor(Math.random() * 6)], car = R.carOf({ id: own }); demo = { run: new Run(trackOf(l), car), car, v: 11 }; cam.x = demo.run.ch.x + 3; cam.y = demo.run.ch.y; }
  let scene = null; const showWorld = w => { const l = LEVELS.find(q => q.w === w); if (!scene || scene.w !== w) scene = { w, run: new Run(trackOf(l), CARS.pip) }; };

  let slowest = 0, spent = 0, count = 0;
  function frame(now) {
    requestAnimationFrame(frame); let dt = Math.min(.1, (now - last) / 1000); last = now; gamepad(); const own = R.frames[view]; if (own) return own(dt); const t0 = performance.now(); art.size(); art.calm = GS.calm();
    if (view === 'play' && G) {
      const held = shown() && !G.end; if (!held) { acc += dt * (slow > 0 ? .35 : 1); slow -= dt; let n = 0; const g = G; while (acc >= DT && n++ < 14) { acc -= DT; if (!tick()) { acc = 0; break; } if (G !== g) { acc = 0; break; } } if (n > 13) acc = 0; art.move(dt, G.run.w.g * .8); effects(dt); follow(dt); }
      const r = G.run, x = cam.x, y = cam.y; if (shake > .01 && !GS.calm()) { cam.x += (Math.random() - .5) * shake; cam.y += (Math.random() - .5) * shake; } shake *= Math.exp(-dt * 7); art.draw({ run: r, cam, a: G.go ? Math.min(1, acc / DT) : 1, world: G.tr.w, dark: dark(), col: G.car.c, mark: G.m.best ? G.m.best + 5 : 0, ghosts: G.go ? G.ghosts.map(q => ({ run: q.run, col: q.car.c })) : [], hints: true, touch: !lastKey && matchMedia('(pointer: coarse)').matches }); cam.x = x; cam.y = y; hud();
      if (!G.go && !shown()) { const g2 = art.g, s = lastKey || !matchMedia('(pointer: coarse)').matches ? 'Hold → to go' : 'Hold the gas to go'; g2.font = '700 19px Rubik, sans-serif'; const w = g2.measureText(s).width + 34, x0 = art.W / 2 - w / 2, y0 = art.H < 420 ? art.H - 66 : art.H * .2; g2.fillStyle = 'rgba(16,22,43,.8)'; g2.beginPath(); g2.roundRect ? g2.roundRect(x0, y0, w, 42, 13) : g2.rect(x0, y0, w, 42); g2.fill(); g2.fillStyle = '#ffffff'; g2.textAlign = 'center'; g2.fillText(s, art.W / 2, y0 + 28); }
      if (held || G.run.over) snd.off(); else if (G.go) { const ch = r.ch; let sp = 0, n = 0; for (const q of r.c.ws) if (q.on) { sp += Math.abs(r.w.bs[q.b].w - ch.w) / r.w.js[q.j].top; n++; } snd.hum(Math.min(1.2, n ? sp / n : 0), (keysHeld | padHeld | joyHeld) & 1, r.fire); }
    } else if (view === 'home') {
      if (!demo) newDemo(); const r = demo.run; acc += dt; let n = 0; while (acc >= DT && n++ < 14) { acc -= DT; r.step(R.pilot(r, demo.v)); r.ev.length = 0; } if (n > 13) acc = 0; if (r.over === 'done' && r.ch.x > r.tr.f + 6 || r.dead > 200 || r.stuck > 300) newDemo(); art.move(dt); const tall = art.H > art.W * 1.05, ch = demo.run.ch; cam.w = tall ? 15 : Math.max(20, art.W / 38); cam.fx = .42; const free = 1 - ($('home').firstElementChild.offsetHeight + 14) / art.H; cam.fy = Math.max(.2, free * (tall ? .74 : .8)); cam.x += (ch.x + 2 - cam.x) * (1 - Math.exp(-dt * 5)); cam.y += (ch.y - .4 - cam.y) * (1 - Math.exp(-dt * 4)); art.draw({ run: demo.run, cam, a: acc / DT, world: demo.run.tr.w, dark: dark(), col: demo.car.c });
    } else if (view === 'map' && scene) { art.move(dt); cam.w = Math.max(18, art.W / 34); cam.fx = .5; cam.fy = .8; cam.x = 26 + Math.sin(art.t * .06) * (GS.calm() ? 0 : 9); cam.y = -.5; art.draw({ run: scene.run, cam, a: 1, world: scene.w, dark: dark(), col: ['#000000', '#000000'], bare: true }); }
    spent = performance.now() - t0; if (++count > 20) slowest = Math.max(slowest * .995, spent);
  }

  // ---- cards ----
  function card(html, o = {}) { const c = $('card'); c.className = 'card ' + (o.cls || ''); c.innerHTML = html; $('overlay').classList.add('show'); for (const b of c.querySelectorAll('[data-do]')) b.onclick = () => { GS.sfx('click'); (o.on || {})[b.dataset.do](b); }; const f = c.querySelector('.gold') || c.querySelector('button'); if (f && (lastKey || joyHeld)) f.focus({ preventScroll: true }); return c; }
  const closeCard = () => { $('overlay').classList.remove('show'); $('card').innerHTML = ''; if (document.activeElement && stage.contains(document.activeElement) && document.activeElement.closest('.card')) document.activeElement.blur(); };
  function pause() { if (view !== 'play' || !G || shown() || G.end) return; keysHeld = padHeld = 0; snd.off(); card(`<h2>Pause</h2><p>${esc(G.m.title || G.tr.n || '')}</p><div class="row"><button class="btn gold" data-do="go">▶ Go on</button><button class="btn" data-do="again">↻ Start again</button><button class="btn" data-do="out">${G.m.back === 'edit' ? '✏ Back to drawing' : G.m.back === 'build' ? '🧱 Back to building' : G.m.kind === 'level' ? '🗺 Map' : '🏠 Menu'}</button></div>`, { on: { go: resume, again, out: () => leave() } }); }
  function resume() { if (shown() && !G.end) { closeCard(); $('pause').blur(); last = performance.now(); } }
  const leave = () => { snd.off(); closeCard(); const b = G.m.back || (G.m.kind === 'level' ? 'map' : 'home'); G = null; go(b); };
  const MED = ['', '🥉', '🥈', '🥇'], NAMES = ['', 'Bronze', 'Silver', 'Gold'];
  // The end of a drive: medal, time, what you found
  function finish() {
    const r = G.run, m = G.m, n = r.n; G.end = 2; snd.off(); if (m.finish) return m.finish(G, r); const old = save.best[m.id], medal = medalOf(n, m.gold), was = old ? old.m || medalOf(old.n, m.gold) : 0, isNew = !old || n < old.n; let found = r.bolts; for (let k = was + 1; k <= medal; k++) found += [0, 20, 30, 50][k];   // ✏️ EDIT: bolts for a new bronze, silver, gold medal
    save.bolts += found; if (isNew) save.best[m.id] = { n, m: Math.max(was, medal), k: R.packKeys(G.keys), c: R.carJson(G.car), f: G.splits.map(x => x || 0) }; else old.m = Math.max(was, medal);
    const i = LEVELS.findIndex(l => l.id === m.id), l = LEVELS[i]; let win = ''; if (l && l.win && !save.cars[l.win]) { const c = CARS[l.win]; save.cars[l.win] = { up: [0, 0, 0, 0], c: c.c.slice() }; save.car = l.win; win = l.win; } keep();
    GS.shareText = null; GS.result('rattle-rally-won', done()); GS.result('rattle-rally-gold', LEVELS.filter(q => save.best[q.id] && save.best[q.id].m === 3).length); if (medal === 3 && was < 3) GS.confetti(); if (isNew && old) GS.sfx('level');
    const [g3, g2] = goals(m.gold), next = i >= 0 && i + 1 < LEVELS.length && open(i + 1) ? i + 1 : -1, diff = old ? (n - old.n) / 120 : 0;
    const c = card(`<div class="duo"><div><div class="medal emoji">${MED[medal]}</div><h2>${NAMES[medal]}!</h2><div class="big">${fmt(n)}</div>${old ? `<p>${isNew ? `<span class="new-best">New best: ${(-diff).toFixed(2)} s faster</span>` : `Your best: ${fmt(old.n)}`}</p>` : ''}${R.GOLD && l && R.GOLD[l.id] && n < R.GOLD[l.id][0] ? '<p><span class="new-best">🤖 You beat the robot!</span></p>' : i === LEVELS.length - 1 && !old ? '<p>That was the last track. What a driver!</p>' : ''}<div class="goals">${medal < 3 ? `<span><span class="emoji">${MED[medal + 1]}</span> ${fmt(medal === 2 ? g3 : g2)}</span>` : ''}<span>🔩 +${found}</span>${r.flips ? `<span>🔄 ${r.flips} flip${r.flips > 1 ? 's' : ''}</span>` : ''}</div></div><div>${win ? `<div class="pickcar" style="grid-template-columns:1fr"><canvas id="winCar"></canvas><b>You won a new car: ${esc(CARS[win].n)}!</b></div>` : ''}<div class="row">${next >= 0 ? '<button class="btn gold" data-do="next">Next ▶</button>' : ''}<button class="btn${next < 0 ? ' gold' : ''}" data-do="again">↻ Again</button><button class="btn" data-do="map">🗺 Map</button>${R.shareRun ? '<button class="btn" data-do="share">🔗 Beat my ghost</button>' : ''}</div></div></div>`, { cls: 'two', on: { next: () => drive(next), again, map: leave, share: () => R.shareRun(m, save.best[m.id] || { n, k: R.packKeys(G.keys), c: R.carJson(G.car) }) } });
    if (win) R.Art.still($('winCar'), CARS[win]); GS.say(`${NAMES[medal]} medal. Your time: ${fmt(n)}.`); return c;
  }

  // ---- the map ----
  const levelMode = i => { const l = LEVELS[i], b = save.best[l.id], g = R.GOLD && R.GOLD[l.id], m = { kind: 'level', id: l.id, tr: trackOf(l), gold: gold(l), title: `${i + 1}. ${l.n}`, car: l.car ? R.carOf({ id: l.car, up: (save.cars[l.car] || {}).up, c: (save.cars[l.car] || {}).c }) : myCar(), fresh: q => { q.ghosts = ghosts(l); } }; m.ghosts = ghosts(l); return m; };
  const ghosts = l => { const b = save.best[l.id], g = R.GOLD && R.GOLD[l.id], L = []; const add = (k, car, name) => { const keys = R.unpackKeys(k || ''); if (keys && car) L.push({ k: keys, car, name }); }; if (save.ghost === 'best' && b) add(b.k, R.carOf(b.c), 'You'); if (save.ghost === 'robot' && g) add(g[1], { ...R.carOf({ id: l.car || g[2] || 'pip' }), c: ['#c9d2ee', '#58e0ff'] }, 'Robot'); return L; };
  const drive = i => play(levelMode(i)), nextUp = () => { const i = LEVELS.findIndex(l => !save.best[l.id]); return i < 0 ? Math.max(0, LEVELS.findIndex(l => save.best[l.id].m < 3)) : i; };   // (all done: the first one without gold)
  let world = LEVELS[nextUp()].w;
  function drawMap() {
    const has = w => LEVELS.some(l => l.w === w), W = $('worlds'); W.innerHTML = WORLDS.map((w, i) => { if (!has(i)) return ''; const f = LEVELS.findIndex(l => l.w === i), ok = open(f); return `<button role="tab" aria-selected="${i === world}" class="${i === world ? 'on' : ''}" data-w="${i}" aria-label="${w.n}${ok ? '' : ', still closed'}">${ok ? w.ic : '🔒'} <span>${w.n}</span></button>`; }).join(''); for (const b of W.children) b.onclick = () => { world = +b.dataset.w; GS.sfx('click'); drawMap(); };
    const road = $('road'), L = LEVELS.map((l, i) => [l, i]).filter(q => q[0].w === world), w = road.clientWidth || 340, h = road.clientHeight || 300, tall = h > w * .95, n = L.length, p = L.map((_, i) => tall ? [i % 2 ? 76 : 24, (i + .5) * 95 / n + 4] : [8 + i * 84 / (n - 1 || 1), 41 + 23 * Math.sin(i * 1.35)]), P = p.map(q => [q[0] * w / 100, q[1] * h / 100]); road.classList.toggle('tall', tall); let d = `M${P[0]}`; for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, e] = P[i]; d += tall ? ` C${a},${(b + e) / 2} ${c},${(b + e) / 2} ${c},${e}` : ` C${(a + c) / 2},${b} ${(a + c) / 2},${e} ${c},${e}`; }
    const cur = nextUp(); road.innerHTML = `<svg aria-hidden="true"><path d="${d}" fill="none" stroke="rgba(16,22,43,.3)" stroke-width="15" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-dasharray="1 15"/></svg>` + L.map(([l, i], q) => { const b = save.best[l.id], m = b ? b.m : 0, ok = open(i); return `<button class="node ${q % 2 ? 'odd' : ''} ${m ? 'm' + m : ''} ${i === cur ? 'now' : ''} ${ok ? '' : 'shut'}" style="left:${p[q][0]}%;top:${p[q][1]}%" data-i="${i}" aria-label="Track ${i + 1}, ${esc(l.n)}${m ? ', ' + NAMES[m] : ok ? '' : ', still closed'}"><b>${ok ? i + 1 : '🔒'}${m ? `<em class="emoji">${MED[m]}</em>` : l.win && !save.cars[l.win] ? '<em>🎁</em>' : ''}</b><small>${esc(l.n)}</small></button>`; }).join('');
    for (const b of road.querySelectorAll('.node')) b.onclick = () => { GS.sfx('click'); const i = +b.dataset.i; if (open(i)) levelCard(i); else GS.toast('🔒 Finish ' + (i - done() - 2) + ' more track' + (i - done() - 2 > 1 ? 's' : '') + ' first'); }; showWorld(world); $('wname').innerHTML = `${esc(WORLDS[world].n)} <small>${L.filter(q => save.best[q[0].id]).length} of ${L.length} done</small>`;
  }
  function mini(cv, tr) {   // the shape of a track, small
    const k = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight, g = cv.getContext('2d'); cv.width = W * k; cv.height = H * k; g.scale(k, k); const h = tr.h.slice(0, tr.f + 2), v = h.filter(y => y != null), lo = Math.min(...v), hi = Math.max(...v), z = Math.min(W / h.length, (H - 14) / Math.max(4, hi - lo)), th = (dark() ? R.NIGHT : R.DAY)[tr.w], sx = W / h.length, Y = y => H - 6 - (y - lo) * z; g.fillStyle = th.cap; let on = false; g.beginPath(); h.forEach((y, i) => { if (y == null) { if (on) g.lineTo((i - 1) * sx, H); on = false; } else { if (!on) g.moveTo(i * sx, H); g.lineTo(i * sx, Y(y)); on = true; } }); if (on) g.lineTo((h.length - 1) * sx, H); g.fill(); g.lineWidth = 2; for (const o of tr.o) if (o[0] === 'L') { g.strokeStyle = '#ff4d5e'; g.beginPath(); g.arc(o[1] * sx, Y(R.base(tr.h, o[1])) - o[2] * sx, o[2] * sx, 0, 7); g.stroke(); } else if (o[0] === 'B') { g.strokeStyle = '#c08a54'; g.beginPath(); g.moveTo(o[1] * sx, Y(R.base(tr.h, o[1]))); g.lineTo((o[1] + o[2]) * sx, Y(R.base(tr.h, o[1] + o[2]))); g.stroke(); } else if (o[0] === 'F') { g.fillStyle = '#2fc26a'; g.fillRect(o[1] * sx - 1, Y(R.base(tr.h, o[1])) - 9, 6, 5); g.fillRect(o[1] * sx - 1, Y(R.base(tr.h, o[1])) - 9, 1.5, 9); }
  }
  function levelCard(i) {
    const l = LEVELS[i], b = save.best[l.id], [g3, g2] = goals(gold(l)), cars = myCars(), rob = R.GOLD && R.GOLD[l.id];
    card(`<div class="duo"><div><h2>${i + 1}. ${esc(l.n)}</h2><canvas class="mini" id="mini" aria-hidden="true"></canvas><div class="goals"><span class="${b && b.m > 2 ? 'got' : ''}"><span class="emoji">🥇</span> ${fmt(g3)}</span><span class="${b && b.m > 1 ? 'got' : ''}"><span class="emoji">🥈</span> ${fmt(g2)}</span><span class="${b ? 'got' : ''}"><span class="emoji">🥉</span> finish</span></div>${b ? `<p>Your best: <b>${fmt(b.n)}</b></p>` : l.win && !save.cars[l.win] ? `<p>🎁 Finish it and win a new car</p>` : ''}</div><div><div class="pickcar" id="pick"></div>${rob || b ? `<div class="seg" role="group" aria-label="Ghost" style="margin-bottom:14px">${[['best', '👻 My best'], ['robot', '🤖 Robot'], ['off', 'No ghost']].map(([k, t]) => `<button data-do="g" data-g="${k}" class="${save.ghost === k ? 'on' : ''}">${t}</button>`).join('')}</div>` : ''}<div class="row"><button class="btn gold" data-do="go">▶ Drive</button><button class="btn" data-do="no">Back</button></div></div></div>`, { cls: 'two', on: { go: () => drive(i), no: closeCard, g: q => { save.ghost = q.dataset.g; keep(); for (const e of q.parentNode.children) e.classList.toggle('on', e === q); } } });
    mini($('mini'), trackOf(l)); carPick($('pick'), l.car);
  }
  // ◀ car ▶
  function carPick(box, fixed) {
    const cars = myCars(), i = Math.max(0, cars.findIndex(c => c.key === save.car)), c = fixed ? CARS[fixed] : cars[i].car, many = !fixed && cars.length > 1; box.innerHTML = `${many ? '<button class="icon-btn" aria-label="Car before">◀</button>' : '<span></span>'}<div><canvas></canvas><b>${esc(c.n)}</b>${fixed ? '<small class="muted">You drive this one here</small>' : ''}</div>${many ? '<button class="icon-btn" aria-label="Next car">▶</button>' : '<span></span>'}`; R.Art.still(box.querySelector('canvas'), c);
    if (many) box.querySelectorAll('button').forEach((b, k) => b.onclick = () => { GS.sfx('click'); save.car = cars[(i + (k ? 1 : cars.length - 1)) % cars.length].key; keep(); carPick(box); box.querySelectorAll('button')[k].focus(); });
  }

  // ---- screens ----
  R.frames = {};
  const onShow = R.onShow = { map: drawMap, home() { const i = nextUp(); $('goName').textContent = `${save.best[LEVELS[i].id] ? 'Get gold on track' : 'Track'} ${i + 1}: ${LEVELS[i].n}`; } };
  function go(v) { if (v !== 'play') GS.shareText = null; view = v; stage.dataset.view = v; if (v !== 'play') { closeCard(); snd.off(); if (v !== 'home') demo = null; } acc = 0; art.bits.length = 0; if (onShow[v]) onShow[v](); }
  stage.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) { GS.sfx('click'); go(b.dataset.go); } });
  $('goPlay').onclick = () => { GS.sfx('click'); drive(nextUp()); }; $('again').onclick = again; $('pause').onclick = pause; GS.onAway(pause);
  let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (view === 'map') drawMap(); }, 120); });
  Object.assign(R, { app: { shown, trackOf, cam, save, keep, play, go, card, closeCard, fmt, esc, int, art, myCars, myCar, carPick, mini, dark, medalOf, goals, finish, leave, again, stage, $, MED, NAMES, drive, get G() { return G; }, get view() { return view; }, done, open } });
  purse(); go('home'); requestAnimationFrame(t => { last = t; frame(t); });
  window.__t = { R, get G() { return G; }, get view() { return view; }, get spent() { return [spent, slowest]; }, drive, go, save, bits(b) { padHeld = b; if (b) press(); }, step(n, f) { for (let i = 0; i < n && G; i++) { if (f) padHeld = f(G.run); tick(); if (i % 2) { art.move(1 / 60); follow(1 / 60); } } } };   // (for tests)
})(globalThis.RR);
