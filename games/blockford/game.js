'use strict';
/* Blockford, part 10: the game itself: time, fingers, mouse and keys, the bars on the screen. */
const $ = q => document.querySelector(q), stage = $('#stage'), cv = $('#c'), KEY = 'blockford';
const ICON = { road: '🛣', avenue: '🛣', rail: '🚂', wire: '🔌', doze: '🚜', tree: '🌲', up: '⬆', down: '⬇' };
const DAY = 120;                                                             // ✏️ EDIT: seconds from one morning to the next
const TICKS = [0, 8, 24, 60];                                                // ✏️ EDIT: how fast time runs at each speed
const set = Object.assign({ music: true, sun: 'move', look: 'auto', seen: false }, GS.store.get(KEY + '-set', {})), keepSet = () => GS.store.set(KEY + '-set', set);
const G = { S: null, tool: '', group: -1, speed: 1, paused: false, view: '', plan: null, cur: -1, sel: -1, meta: {}, yaw: Math.PI / 4, vx: 0, vz: 0, busy: false };
const V = Scene(cv), life = V && Life(V); let S = null;
const say = (icon, text) => { GS.toast(icon + ' ' + text); GS.say(text); }, money = n => (n < 0 ? '−' : '') + Math.abs(Math.round(n)).toLocaleString('en-US');

// ---- sounds: little notes that always fit together ----
const NOTES = [262, 294, 330, 392, 440, 523, 587, 659, 784]; let lastPop = 0, tuneT = 0, tuneN = 4;
const snd = { pop: L => { const t = performance.now(); if (t - lastPop < 90) return; lastPop = t; GS.tone(NOTES[Math.min(8, 2 + L + (Math.random() * 3 | 0))], .12, 'triangle', .05); }, road: () => GS.tone(170, .06, 'square', .035), doze: () => GS.tone(130, .16, 'sawtooth', .05, 0, 60), build: () => { GS.tone(196, .09, 'triangle', .11); GS.tone(392, .16, 'triangle', .09, .08); }, no: () => GS.sfx('error'), coin: () => GS.tone(880, .08, 'triangle', .03, 0, 1175), fire: () => { for (let q = 0; q < 4; q++) GS.tone(q % 2 ? 600 : 800, .18, 'square', .035, q * .2); }, boom: () => GS.tone(70, 1.1, 'sawtooth', .07, 0, 28), rank: () => [523, 659, 784, 1047].forEach((f, q) => GS.tone(f, .22, 'triangle', .1, q * .11)) };
function tune(dt) { if (!set.music || GS.muted || !G.touched) return; tuneT -= dt; if (tuneT > 0) return; tuneT = [.6, .6, 1.2, 1.8][Math.random() * 4 | 0]; tuneN = clamp(tuneN + (Math.random() * 5 | 0) - 2, 0, 8); const low = V.night > .5 ? .5 : 1; GS.tone(NOTES[tuneN] * low, 1.3, 'sine', .018); if (Math.random() < .3) GS.tone(NOTES[(tuneN + 2) % 9] * low / 2, 1.8, 'sine', .016, .05); }

// ---- one city on the screen ----
function show(city, meta) {
  S = G.S = window.S = city; G.meta = meta || {}; G.sel = G.cur = -1; G.view = ''; V.view = 0; G.plan = null; V.setGhost(null); V.setCity(S); life.city(S); life.look(); const c = V.cam, g = S.gate[0], m = S.N / 2; c.x = m + .5; c.z = m + .5; c.size = meta && meta.zoom || (cv.clientWidth < cv.clientHeight ? 21 : 15); if (meta && meta.cam) [c.x, c.z, c.size, G.yaw] = meta.cam; c.yaw = G.yaw; V.day = meta && meta.day || .36; V.sync(true); paint(); hud();
}
const keep = () => { if (!S || G.meta.demo || G.meta.slot === undefined || !S.t && !S.past.length) return; const o = S.save(); o.meta = Object.assign({}, G.meta, { cam: [V.cam.x, V.cam.z, V.cam.size, G.yaw], day: V.day, people: S.people, when: Date.now() }); if (GS.store.set(KEY + '-city-' + G.meta.slot, o) === false) say('⚠', 'No room left to save this city'); GS.store.set(KEY + '-last', G.meta.slot); };

// ---- every picture ----
let lazy = 0, last = 0, acc = 0, hudT = 0, slowN = 0, frames = 0, saveT = 0; const idle = () => document.hidden || !S;
function loop(t) {
  requestAnimationFrame(loop); if (idle()) { last = t; return; } if ((G.paused || G.busy) && !fingers.size && !held.size && !G.view && lazy++ % 3) return;   // paused: fewer pictures, saves battery
  const real = (t - last) / 1000, dt = Math.min(.1, real); last = t; const open = $('#overlay').classList.contains('show'), run = G.meta.demo ? 1 : open || G.paused || G.busy ? 0 : G.speed;
  if (set.look === 'auto' && !G.busy && !G.paused && real < .5) { frames++; if (real > .027) slowN++; if (frames > 70) { if (slowN > 42 && V.dpr > .8) { V.dpr = Math.max(.75, V.dpr * .8); life.max = Math.max(140, life.max - 80); V.shadows = false; } frames = slowN = 0; } }
  if (run && !G.meta.demo) { acc += dt * TICKS[run]; const t0 = performance.now(); while (acc >= 1) { acc--; S.tick(); if (performance.now() - t0 > 7) { acc = 0; break; } } news(); saveT += dt; if (saveT > 20) { saveT = 0; keep(); } }
  if (set.sun === 'move') { if (run) V.day = (V.day + dt / DAY * (V.day > .84 || V.day < .2 ? 1.7 : 1)) % 1; } else V.day = set.sun === 'night' ? .93 : .42;
  const s = (S.t / MONTH + 2) % 12 / 3, winter = s % 4 >= 3 ? Math.min(1, (s - 3) * 5, (4 - s) * 5) * .85 : 0; V.season = s; V.snow += ((S.now && S.now.id === 'snow' ? 1 : winter) - V.snow) * Math.min(1, dt * 2); V.calm = GS.calm(); 
  move(dt); if (G.meta.demo && !V.calm) G.yaw += dt * .03; V.cam.yaw += (G.yaw - V.cam.yaw) * Math.min(1, dt * 9); V.grid += ((G.tool ? 1 : 0) - V.grid) * Math.min(1, dt * 8); V.view += ((G.view ? 1 : 0) - V.view) * Math.min(1, dt * 7);
  V.begin(); life.draw(run ? dt * [1, 1, 1.6, 2.2][run] : 0); V.frame(dt); tune(dt); hudT -= dt; if (hudT < 0) { hudT = .3; hud(); life.look(); if (G.view) paint(); if (G.live) G.live(); if (run && !G.meta.demo) checkGoals(); }
}
function news() {
  for (const e of S.out.splice(0)) {
    if (e.e === 'grow') snd.pop(e.lv); else if (e.e === 'rank') { snd.rank(); GS.confetti(); const r = RANKS[e.r], now = LIST.filter(id => id && THINGS[id].from === r[0] && !S.ban.includes(id)); say('🏆', r[1] + '!' + (now.length && !S.open ? ' New: ' + now.map(id => THINGS[id].name).join(', ') : '')); bar(); if (G.group >= 0) tray(); GS.best(KEY, S.best); }
    else if (e.e === 'fire') { snd.fire(); say('🔥', S.count.fire ? 'Fire! The fire station is on it' : 'Fire! A fire station would help'); G.goTo = e.i; } else if (e.e === 'ruin') say('🔥', 'A building burned down'); else if (e.e === 'event') { say(...EVENT[e.id]); if (e.id === 'party' || e.id === 'tourists') snd.rank(); }
    else if (e.e === 'month') { if (S.books.sum > 0) snd.coin(); }
  }
}
life && (life.onThunder = () => setTimeout(snd.boom, 300));

// ---- the numbers on top and the hint ----
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], dateText = (t = S.t) => { const m = (t / MONTH | 0) + 2; return MONTHS[m % 12] + ', year ' + ((m / 12 | 0) + 1); };
const text = (el, s) => { if (el.textContent !== s) el.textContent = s; };
function hud() {
  if (G.meta.demo) return; text($('#money'), S.free ? '∞' : money(S.money)); const n = S.books.sum || 0; text($('#net'), S.free || !S.books.in ? '' : (n >= 0 ? '+' : '−') + money(Math.abs(n))); $('#net').className = n < 0 ? 'down' : 'up'; text($('#people'), S.people.toLocaleString('en-US')); text($('#happy'), S.people ? Math.round(S.happy) + '%' : '-'); $('[data-open=mood] span').textContent = S.happy < 45 ? '😕' : '🙂';
  text($('#date'), (G.meta.stars !== undefined || G.meta.goals ? '⭐ ' : '📅 ') + (innerWidth < 1000 ? dateText().replace(', year', '') : dateText())); const w = $('#want').querySelectorAll('i'); ['home', 'shop', 'factory', 'office'].forEach((id, q) => { w[q].style.height = clamp(8 + S.want[id] * 38, 3, 46) + 'px'; });
  document.querySelectorAll('#speed button').forEach(b => { const on = G.paused ? b.dataset.s === '0' : +b.dataset.s === G.speed; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  const h = hintNow(), el = $('#hint'); el.hidden = !h || !$('#sheet').hidden && innerWidth < 700; if (h) { text(el.children[0], h[0]); text(el.children[1], h[1]); el.dataset.tool = h[2] || ''; }
}
function hintNow() { const n = S.next(), id = n[0]; if (id.startsWith('sad-')) { const w = WHY[id.slice(4)]; return [w && ICONS4[id.slice(4)] || '🙂', (w ? w[1] : '') + '. ' + (n[2] > 1 ? n[2] + ' people would be happier' : ''), n[1]]; } if (id === 'rank') { const r = RANKS[S.rank + 1]; return r && !S.open ? ['⭐', 'Grow to ' + r[0].toLocaleString('en-US') + ' people to become a ' + r[1].toLowerCase(), ''] : null; } return [...NEXT[id], n[1]]; }
const ICONS4 = { park: '🌳', school: '🏫', clinic: '🏥', shop: '🏪', safe: '👮', fun: '🎡', power: '⚡', water: '💧', work: '🏭', air: '🌫', noise: '🔊', late: '🚗', way: '🚗', tax: '🪙', flu: '🌡' };

// ---- tools ----
const locked = id => { const d = THINGS[id]; return S.ban.includes(id) ? 'ban' : d && !S.open && (d.from || 0) > S.best ? 'from' : ''; };
function bar() { const el = $('#bar'); el.textContent = ''; GROUPS.forEach(([icon, name, ids, short], g) => { const b = document.createElement('button'), s = document.createElement('small'); s.textContent = short; b.append(icon, s); b.setAttribute('aria-label', name); b.title = name + ' (' + (g + 1) + ')'; b.classList.toggle('on', G.group === g); b.setAttribute('aria-expanded', G.group === g); b.onclick = () => { G.group = G.group === g ? -1 : g; GS.sfx('click'); bar(); tray(); }; el.append(b); }); }
const pics = {};
function tray() {
  const el = $('#tray'); el.hidden = G.group < 0; if (G.group < 0) return; el.textContent = ''; closeSheet(); for (const id of GROUPS[G.group][2]) {
    const d = THINGS[id], shut = locked(id), b = document.createElement('button'), s = document.createElement('small'); b.className = 'item' + (G.tool === id ? ' on' : '') + (shut ? ' shut' : ''); b.dataset.id = id; b.title = LINES[id]; if (ICON[id]) { const i = document.createElement('span'); i.className = 'ic'; i.textContent = ICON[id]; b.append(i); } else b.append(pics[id] || (pics[id] = V.thumb(id, id === 'factory' || id === 'shop' ? 2 : 1))); b.append(nameOf(id)); s.textContent = shut === 'from' ? '🔒 ' + d.from + ' people' : shut ? '🔒' : S.free ? 'free' : '🪙 ' + (d ? money(d.price) : { doze: 2, tree: 6 }[id] || 45); s.style.fontFamily = '"Site Icons", Rubik, sans-serif'; b.append(s); b.onclick = () => { if (shut) { snd.no(); say('🔒', shut === 'ban' ? 'Not allowed in this city' : nameOf(id) + ': grow to ' + d.from + ' people first'); return; } pickTool(id); }; el.append(b); }
}
function pickTool(id) { G.tool = G.tool === id ? '' : id; G.plan = null; V.setGhost(null); G.sel = -1; if (G.tool) { GS.sfx('click'); closeSheet(); const g = GROUPS.findIndex(q => q[2].includes(id)); if (G.group >= 0 || !G.tool) G.group = innerWidth < 700 || innerHeight < 500 ? -1 : g; bar(); } tray(); line(); paint(); if (G.tool) cv.focus({ preventScroll: true }); }
function line() { const id = G.tool, el = $('#line'); el.hidden = !id && !S.past.length; $('#drop').hidden = !id; el.children[0].textContent = id ? nameOf(id) : 'Undo'; el.children[1].textContent = id ? LINES[id] : ''; $('#undo').disabled = !S.past.length; el.style.display = !id && !S.past.length ? 'none' : ''; }
function undo() { const u = S.undo(); if (!u) { snd.no(); return; } snd.road(); V.sync(true); life.look(); GS.say('Undone'); line(); paint(); hud(); }

// ---- colors on the ground: plans, reach and views ----
const TINT = { home: [70, 200, 100], shop: [70, 140, 255], factory: [255, 175, 40], office: [165, 105, 240], field: [215, 160, 80] };
function paint() {
  if (!S) return; const a = V.tiles, N = S.N; a.fill(0); const put = (i, c, al) => { a[i * 4] = c[0]; a[i * 4 + 1] = c[1]; a[i * 4 + 2] = c[2]; a[i * 4 + 3] = al; }; if (G.view) VIEWS[G.view].paint(put); const d = THINGS[G.tool];
  if (d && (d.zone || d.power > 0 || d.water > 0) && !G.view) for (let i = 0; i < S.A; i++) if (S.road(i)) for (let q = 0; q < 4; q++) for (let f = 1; f < 3; f++) { const x = i % N + DX[q] * f, y = ((i / N) | 0) + DY[q] * f, j = x + y * N; if (x >= 0 && y >= 0 && x < N && y < N && !S.k[j] && S.h[j]) put(j, TINT[G.tool] || [255, 255, 255], 90); }
  const p = G.plan; if (d && d.size && d.reach && p && p.at !== undefined) { const c = (d.size - 1) / 2, x0 = p.at % N + c, y0 = ((p.at / N) | 0) + c; for (let i = 0; i < S.A; i++) { const r = ((i % N - x0) ** 2 + (((i / N) | 0) - y0) ** 2) / (d.reach * d.reach); if (r < 1) put(i, [90, 200, 255], 110 - r * 60); } }
  if (p) for (const [i, ok] of p.list) put(i, ok && p.ok ? TINT[G.tool] || (G.tool === 'doze' ? [255, 90, 70] : [255, 255, 255]) : [255, 60, 50], 238); if (G.sel >= 0) { const o = S.org(G.sel), s = (T[S.k[o]] || {}).size || 1; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) put(o + x + y * N, [255, 225, 90], 238); } if (G.cur >= 0 && G.keys && !p) put(G.cur, [255, 255, 255], 238); V.tilesNew = true;
}
function preview(i, x, y) {
  const tip = $('#tip'); if (!G.tool || i < 0) { if (G.plan) { G.plan = null; V.setGhost(null); paint(); } tip.hidden = true; return; } const N = S.N, d = THINGS[G.tool], a = G.from >= 0 && !(d && d.size) ? G.from : i, key = [G.tool, a, i, S.past.length].join(); if (key !== G.planKey || !G.plan) { G.planKey = key; G.plan = S.plan(G.tool, a % N, (a / N) | 0, i % N, (i / N) | 0); if (d && d.size && G.plan.at !== undefined) { const at = G.plan.at; let rot = 0, best = 9; for (let q = 0; q < 4; q++) for (let f = 1; f < 3; f++) { const c = at % N + (q === 0 ? d.size - 1 + f : q === 2 ? -f : (d.size - 1) >> 1), e = ((at / N) | 0) + (q === 1 ? d.size - 1 + f : q === 3 ? -f : (d.size - 1) >> 1), j = c + e * N; if (c >= 0 && e >= 0 && c < N && e < N && S.road(j) && f < best) { best = f; rot = (q + 3) % 4; } } G.plan.face = best < 9; V.setGhost(G.tool, at, G.plan.level || S.h[at] || 1, rot, G.plan.ok); } else V.setGhost(null); paint(); }
  const p = G.plan; tip.hidden = false; tip.className = p.ok ? '' : 'bad'; tip.textContent = p.ok ? (S.free ? nameOf(G.tool) : p.cost ? '−' + money(p.cost) : 'free') + (p.n > 1 && !(d && d.size) ? '  (' + p.n + ')' : '') + (d && d.size && !p.face && d.gives !== 'park' ? '  Needs a road' : '') : PLAN[p.why] || ''; if (!tip.textContent) tip.hidden = true; const w = tip.offsetWidth; tip.style.transform = `translate(${clamp(x - w / 2, 4, V.w - w - 4)}px,${Math.max(4, y - (G.touch ? 74 : 44))}px)`;
}
function build() { const p = G.plan; if (!p) return false; if (!p.ok) { if (p.why !== 'same') { snd.no(); GS.say(PLAN[p.why] || ''); } return false; } S.apply(p); if (G.tool === 'doze') snd.doze(); else if (THINGS[G.tool] && THINGS[G.tool].size) snd.build(); else snd.road(); GS.buzz(8); V.sync(V.calm); life.look(); GS.say(nameOf(G.tool) + (p.cost ? ', ' + p.cost + ' coins' : '')); G.plan = null; G.planKey = ''; line(); hud(); return true; }

// ---- fingers and mouse ----
const fingers = new Map(); let grab = null, pinch = null, moved = 0; const spot = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, floor = (x, y) => { V.pick(x, y, UP); return V.hit.slice(); };
const hold = () => { const c = V.cam; c.x = clamp(c.x, 0, S.N); c.z = clamp(c.z, 0, S.N); c.size = clamp(c.size, 6, S.N * 1.25); };
function zoom(f, x = V.w / 2, y = V.h / 2) { V.aim(); const a = floor(x, y); V.cam.size *= f; hold(); V.aim(); const b = floor(x, y); V.cam.x += a[0] - b[0]; V.cam.z += a[1] - b[1]; hold(); }
cv.addEventListener('pointerdown', e => {
  if (!S || G.meta.demo) return; G.touched = true; G.keys = false; cv.classList.remove('keys'); cv.setPointerCapture(e.pointerId); const [x, y] = spot(e); fingers.set(e.pointerId, [x, y]); G.touch = e.pointerType === 'touch'; G.vx = G.vz = 0; moved = 0;
  if (fingers.size === 2) { G.from = -1; G.plan = null; V.setGhost(null); $('#tip').hidden = true; paint(); const [a, b] = [...fingers.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; grab = null; G.pinched = true; return; } G.pinched = false;
  if (G.tool && e.button === 0) { G.from = V.pick(x, y); preview(G.from, x, y); } else grab = floor(x, y); e.preventDefault(); cv.focus({ preventScroll: true });
});
cv.addEventListener('pointermove', e => {
  if (!S || G.meta.demo) return; const [x, y] = spot(e), f = fingers.get(e.pointerId); if (!f) { if (e.pointerType !== 'touch') { G.keys = false; const i = V.pick(x, y); G.cur = i; if (G.tool) preview(i, x, y); } return; } moved += Math.hypot(x - f[0], y - f[1]); fingers.set(e.pointerId, [x, y]);
  if (pinch && fingers.size >= 2) { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, g = floor(pinch.x, pinch.y), h = floor(mx, my); V.cam.x += g[0] - h[0]; V.cam.z += g[1] - h[1]; V.aim(); zoom(clamp(pinch.d / Math.max(20, d), .8, 1.25), mx, my); pinch = { d, x: mx, y: my }; return; } if (G.pinched) return;
  if (G.from >= 0 && G.tool) { const i = V.pick(x, y); if (i >= 0) preview(i, x, y); G.edge = [x, y]; } else if (grab && moved > 5) { const h = floor(x, y), a = grab[0] - h[0], b = grab[1] - h[1]; V.cam.x += a; V.cam.z += b; hold(); V.aim(); const t = performance.now(), k = 1000 / Math.max(8, t - (G.mt || 0)); G.mt = t; G.vx = G.vx * .6 + a * k * .4; G.vz = G.vz * .6 + b * k * .4; }
});
const up = e => { if (!fingers.delete(e.pointerId)) return; if (fingers.size) { pinch = null; return; } pinch = null; G.edge = null; const [x, y] = spot(e); if (e.type === 'pointercancel') { G.from = -1; G.plan = null; V.setGhost(null); paint(); $('#tip').hidden = true; return; } if (G.pinched) { G.pinched = false; return; } if (G.from >= 0 && G.tool) { const d = THINGS[G.tool]; if (d && d.size) { const i = V.pick(x, y); preview(i, x, y); } build(); G.from = -1; $('#tip').hidden = true; if (e.pointerType === 'touch') V.setGhost(null); paint(); } else if (moved < 9 && e.button === 0) { const i = V.pick(x, y); look(i); } else if (performance.now() - (G.mt || 0) > 60) G.vx = G.vz = 0; grab = null; G.from = -1; };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault()); cv.addEventListener('pointerleave', () => { if (!fingers.size) { $('#tip').hidden = true; if (G.plan) { G.plan = null; V.setGhost(null); paint(); } } });
cv.addEventListener('wheel', e => { if (!S || G.meta.demo) return; e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -120, 120) * .0016), ...spot(e)); }, { passive: false });
function look(i) { if (i >= 0 && S.k[i] > 5) { G.sel = i; GS.sfx('click'); openSheet('info'); } else { G.sel = -1; closeSheet(); } paint(); }
function move(dt) { const c = V.cam, k = c.size * .9 * dt, w = held, r = V.R || [1, 0, 0]; let u = 0, v = 0; if (w.has('KeyA')) u--; if (w.has('KeyD')) u++; if (w.has('KeyW')) v++; if (w.has('KeyS')) v--; if (G.edge && G.touch) { const m = 34; if (G.edge[0] < m) u--; if (G.edge[0] > V.w - m) u++; if (G.edge[1] < m) v++; if (G.edge[1] > V.h - m - 60) v--; } if (u || v) { c.x += (r[0] * u + r[2] * v) * k; c.z += (r[2] * u - r[0] * v) * k; hold(); } else if (!grab && Math.abs(G.vx) + Math.abs(G.vz) > .05) { c.x += G.vx * dt; c.z += G.vz * dt; const f = Math.exp(-dt * 5); G.vx *= f; G.vz *= f; hold(); } }

// ---- keyboard: arrows move a marker, Enter starts and ends a drag ----
const held = new Set(); addEventListener('keyup', e => held.delete(e.code)); addEventListener('blur', () => held.clear());
addEventListener('keydown', e => {
  if (!S || G.meta.demo || $('#overlay').classList.contains('show') || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return; const c = e.code, btn = e.target.tagName === 'BUTTON' || e.target.tagName === 'A'; G.touched = true;
  if (c === 'Escape') { if (!$('#sheet').hidden) closeSheet(); else if (G.from >= 0) { G.from = -1; G.plan = null; V.setGhost(null); $('#tip').hidden = true; paint(); } else if (G.tool) pickTool(G.tool); else if (G.group >= 0) { G.group = -1; bar(); tray(); } return; }
  if (c === 'KeyP' || (c === 'Space' && !btn)) { e.preventDefault(); G.paused = !G.paused; hud(); GS.say(G.paused ? 'Paused' : 'Running'); } else if (/^Key[WASD]$/.test(c)) held.add(c); else if (c === 'KeyQ' || c === 'KeyE') G.yaw += (c === 'KeyQ' ? -1 : 1) * Math.PI / 2; else if (c === 'KeyZ') undo(); else if (c === 'KeyB') pickTool('doze'); else if (c === 'KeyV') openSheet('views'); else if (c === 'Equal' || c === 'NumpadAdd') zoom(.8); else if (c === 'Minus' || c === 'NumpadSubtract') zoom(1.25);
  else if (/^Digit[1-7]$/.test(c)) { $('#bar').children[+c[5] - 1].click(); const f = $('#tray button'); if (f && !$('#tray').hidden) f.focus(); } else if (e.target === cv && (c.startsWith('Arrow') || c === 'Enter')) {
    e.preventDefault(); const N = S.N; if (G.cur < 0) G.cur = clamp(V.cam.x | 0, 0, N - 1) + clamp(V.cam.z | 0, 0, N - 1) * N; G.keys = true; cv.classList.add('keys'); const q = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].indexOf(c), turn = ((Math.round((G.yaw - Math.PI / 4) / (Math.PI / 2)) % 4) + 4) % 4; if (q >= 0) { const d = (q - turn + 4) % 4, x = clamp(G.cur % N + DX[d], 0, N - 1), y = clamp((G.cur / N | 0) + DY[d], 0, N - 1); G.cur = x + y * N; }
    const x = G.cur % N, y = (G.cur / N) | 0, d = THINGS[G.tool], p = V.where(x + .5, S.high(G.cur) * UP, y + .5); if (p[0] < 70 || p[1] < 110 || p[0] > V.w - 70 || p[1] > V.h - 150) { V.cam.x += (x + .5 - V.cam.x) * .5; V.cam.z += (y + .5 - V.cam.z) * .5; }
    if (c === 'Enter') { if (!G.tool) { look(G.cur); return; } if (d && d.size) { preview(G.cur, ...p); build(); } else if (!(G.from >= 0)) G.from = G.cur; else { preview(G.cur, ...p); build(); G.from = -1; } } else { const k = S.k[G.cur]; GS.say(k ? (S.lv[G.cur] || !T[k].zone ? T[k].name : T[k].name + ', empty lot') : S.h[G.cur] ? 'land' : 'water'); } preview(G.tool ? G.cur : -1, ...p); paint(); }
});
