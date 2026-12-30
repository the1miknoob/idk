'use strict';
/* Flipway, the game: modes, input, the loop, what happens when you crash or win. The menus are in menu.js. */
const FW = globalThis.FW, GS = window.GS, { clamp, step, start, DT, Sound } = FW, $ = i => document.getElementById(i), stage = $('stage'), cv = $('c');
const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const k in o) k in e && k !== 'list' ? e[k] = o[k] : e.setAttribute(k, o[k]); e.append(...kids.filter(k => k != null)); return e; };
// ---------- what is saved
const S = (() => { const d = GS.store.get('flipway', {}), s = d && typeof d === 'object' && !Array.isArray(d) ? d : {}, n = (v, f = 0) => Number.isFinite(v) ? v : f, o = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, a = (v, max) => [0, ...(Array.isArray(v) ? v : []).filter(i => Number.isInteger(i) && i > 0 && i < max)];
  const own = a(s.own, FW.CRAFTS.length), ownT = a(s.ownT, FW.TRAILS.length), stars = {}, skip = {}, pc = {}; for (let i = 0; i < 48; i++) { if (o(s.pc)[i]) pc[i] = Math.min(99, Math.max(0, Math.round(n(s.pc[i])))); if (o(s.stars)[i]) stars[i] = n(s.stars[i], 1) & 7; if (o(s.skip)[i]) skip[i] = 1; }
  const m = {}; for (const [k, v] of Object.entries(o(s.m))) m[k] = n(v); return { stars, skip, pc, own, ownT, m, gems: Math.max(0, n(s.gems)), craft: own.includes(s.craft) ? s.craft : 0, trail: ownT.includes(s.trail) ? s.trail : 0, ctrl: ['slide', 'thumbs', 'tilt'].includes(s.ctrl) ? s.ctrl : 'slide', help: s.help ? 1 : 0, music: s.music === false ? false : true, ghost: s.ghost === false ? false : true,
    act: Array.isArray(s.act) && s.act.length === 3 && s.act.every(i => Number.isInteger(i) && i >= 0) ? s.act : [0, 1, 2], make: s.make, done: n(s.done), best: n(s.best), day: o(s.day), last: n(s.last), told: o(s.told), wins: Array.isArray(s.wins) ? [n(s.wins[0]), n(s.wins[1])] : [0, 0] }; })();
const Ghosts = (() => { const g = GS.store.get('flipway-ghosts', {}); return g && typeof g === 'object' && !Array.isArray(g) ? g : {}; })();
const save = () => GS.store.set('flipway', S), saveGhost = (k, v) => { Ghosts[k] = v; const ks = Object.keys(Ghosts); if (ks.length > 60) delete Ghosts[ks[0]]; GS.store.set('flipway-ghosts', Ghosts); };
Sound.music = S.music;
// ---------- the machine
let E = null, G = null, phase = 'menu', acc = 0, lastT = 0, calm = GS.calm(), W = 0, H = 0; // phase: menu, ready, run, dead, won, pause
try { E = new FW.Engine(cv); } catch (e) { E = null; }
const phone = matchMedia('(pointer: coarse)');
function resize() { const r = stage.getBoundingClientRect(); W = r.width; H = r.height; if (E && W) E.size(W, H, window.devicePixelRatio || 1); }
// every player has his own runner, view and input
const pal = i => ({ name: '', col: FW.CRAFTS[0].boxes && FW.CRAFTS[0].col.map((c, k) => k > 2 ? c : FW.col([[0x2f6bff, 0x7aa5ff, 0x16337f], [0xff7a1c, 0xffb56b, 0x7a3208]][i][k])), boxes: FW.CRAFTS[0].boxes });
const player = (T, craft, trail, o) => { const q = start(o), v = new FW.View(E, craft, trail); v.reset(T, q); return { q, v, inp: { steer: 0, to: null, jump: false }, keys: [], ptr: new Map(), wait: 0 }; };
const Go = {
  level(i) { const T = FW.levelRoad(i, S.help ? 0.85 : 1); begin({ mode: 'level', i, T, o: { shields: FW.shieldsOf(i) + (S.help ? 2 : 0) }, key: 'L' + i + (S.help ? 'h' : ''), tries: G && G.mode === 'level' && G.i === i ? G.tries : 0 }); S.last = i; save(); },
  endless(seed, ghost) { seed = seed ?? (Math.random() * 2 ** 31 | 0); begin({ mode: 'endless', seed, T: FW.endless(seed), o: { shields: 1 + (S.help ? 2 : 0) }, old: ghost }); },
  day() { const d = FW.today(), seed = FW.hash('day' + d); if (S.day.d !== d) S.day = { d, best: 0 }; begin({ mode: 'day', day: d, seed, T: FW.endless(seed), o: { shields: 1 + (S.help ? 2 : 0) }, key: 'D' + d }); },
  friend(f) { const T = f.m === 'level' ? FW.levelRoad(f.i, 1) : FW.endless(f.s); begin({ mode: f.m, i: f.i, seed: f.s, friend: f, T, o: { shields: f.m === 'level' ? FW.shieldsOf(f.i) : 1 }, day: f.d }); },
  robot(i) { GS.toast('The robot looks at the road...'); setTimeout(() => { const T = FW.levelRoad(i, S.help ? 0.85 : 1), P = FW.plan(T, 0, T.finish); begin({ mode: 'level', i, T, o: { shields: 3 }, robot: FW.bot(T, P, 1, Math.random, true), tries: G && G.i === i ? G.tries : 0 }); run(); }, 60); },
  duel(hard = G && G.mode === 'duel' ? G.hard : 2) { const seed = Math.random() * 1e9 | 0; begin({ mode: 'duel', hard, seed, T: FW.duel(seed, hard), o: { forever: true } }); },
};
function begin(g) {
  if (!E) return; const c = FW.CRAFTS[S.craft], t = FW.TRAILS[S.trail]; G = g; calm = GS.calm(); g.tries = g.tries || 0; g.banked = 0; g.fromFlag = false;
  g.ps = g.mode === 'duel' ? [player(g.T, pal(0), FW.TRAILS[4], { ...g.o, x: -1 }), player(g.T, pal(1), FW.TRAILS[3], { ...g.o, x: 1 })] : [player(g.T, c, t, g.o)];
  const goal = g.friend ? (g.mode === 'level' ? 0 : g.friend.r) : g.mode === 'endless' ? S.best : g.mode === 'day' ? S.day.best : 0; g.gate = 0; if (goal > 80 && goal < 20000) { g.gate = FW.rowAt(g.T, goal); g.T.rows[g.gate].arch = 3; for (const P of g.ps) P.v.reset(g.T, P.q); } // a golden gate where the best run ended
  const old = g.friend ? g.friend.g : g.old || (S.ghost && g.key && Ghosts[g.key]); g.ghost = old ? FW.readGhost(old) : null; g.rec = FW.recorder(); g.stats = false;
  phase = 'ready'; hideCard(); playing(true); Sound.reset(); hud(true); Menu.hint(g); GS.played('flipway'); GS.say(Menu.title(g) + '. Steer or jump to start.'); }
function again(flag = false) { // straight back into the run
  if (!G) return; const g = G; if (g.robot) { Go.level(g.i); return; } if (g.mode === 'endless' && !g.friend) return Go.endless(), run(); if (g.mode === 'duel') return Go.duel();
  g.banked = 0; g.fromFlag = !!flag && !!g.snap; const P = g.ps[0]; P.q = start(g.fromFlag ? { ...g.o, p: g.snap.p + 0.5, x: 0, flag: g.snap.p, got: new Set(g.snap.got), gems: g.snap.gems, safe: 0.8 } : g.o); if (g.fromFlag) g.banked = g.snap.gems; else g.snap = null; P.v.reset(g.T, P.q); P.inp = { steer: P.inp.steer, to: null, jump: false }; for (const t of P.ptr.values()) { t.lane = P.q.x; t.x0 = t.x; }
  g.rec = FW.recorder(); g.stats = false; phase = 'ready'; hideCard(); playing(true); Sound.reset(); hud(true); run(); }
function run() { if (phase !== 'ready') return; phase = 'run'; acc = 0; $('tip').classList.remove('wait'); Menu.started(G); }
function pause() { if (phase !== 'run' && phase !== 'ready') return; phase = 'pause'; Sound.wind(0); Menu.pause(); }
function goOn() { if (phase !== 'pause') return; hideCard(); phase = 'ready'; playing(true); Menu.hint(G, true); }
function toMenu() { phase = 'menu'; Sound.wind(0); G = null; hud(false); playing(false); demo(); Menu.home(); }
const playing = on => { document.body.classList.toggle('on', on && (phone.matches || innerHeight < 521)); resize(); };
const hideCard = () => { $('ov').classList.remove('show'); $('tip').classList.remove('show'); if (document.activeElement && document.activeElement !== document.body && document.activeElement.blur) document.activeElement.blur(); };
// ---------- events of the road
function react(P, e) { const g = G, q = P.q, v = P.v, one = g.mode !== 'duel', t = typeof e === 'string' ? e : e[0]; if (Sound.fx[t]) Sound.fx[t]();
  if (t === 'land') { v.squash = Math.min(1, (q.hard || 8) / 16); } else if (t === 'jump' || t === 'launch') v.squash = -0.5;
  if (t === 'gem') { const T = g.T; FW.place(T, e[1] + 0.5, e[3] > 8 ? e[3] - 16 : e[3], 1, e[2], TMP); v.burst(TMP[0], TMP[1], TMP[2], 5, [FW.X.gem, FW.X.gem2], 4, 0.16); GS.buzz(8); }
  else if (t === 'smash') { v.smash(e[1], e[2], e[3]); if (!calm) v.shake = 0.8; }
  else if (t === 'saved') { GS.buzz(60); if (one) { Menu.flash(q.shields ? 'Shield used, ' + q.shields + ' left' : 'Last shield used!'); if (!calm) v.shake = 1; } }
  else if (t === 'shield') Menu.flash('Extra shield!'); else if (t === 'close') { if (one) { q.gems++; Menu.flash('Close one! +1', 'small'); } }
  else if (t === 'flag') { if (one) { g.snap = { p: q.flag, got: new Set(q.got), gems: q.gems }; Menu.flash('Flag! You can start again from here'); } }
  else if (t === 'boost') { GS.buzz(15); } else if (t === 'flip') { GS.buzz(20); for (const p of P.ptr.values()) { p.lane = q.x; p.x0 = p.x; } P.inp.to = P.inp.to == null ? null : q.x; }
  else if (t === 'crash') { v.crash(q); GS.buzz(120); Sound.wind(0); phase = 'dead'; g.t = 0; finish(false); }
  else if (t === 'won') { if (one) { phase = 'won'; g.t = 0; Sound.wind(0); finish(true); } else { phase = 'won'; g.t = 0; Sound.wind(0); Menu.duelEnd(g.ps.indexOf(P)); } } }
const TMP = new Float64Array(12);
function finish(won) { // count, save, then show the card
  const g = G, q = g.ps[0].q; if (g.stats || g.robot) return; g.stats = true; const add = Math.max(0, q.gems - g.banked); S.gems += add; g.add = add; g.m = FW.metres(g.T, q); if (!won) g.tries++;
  const c = S.m, one = { gems: q.gems, jumps: q.jumps, closes: q.closes, flips: q.flips, m: g.mode === 'level' || g.mode === 'made' ? 0 : g.m }; for (const k of ['jumps', 'closes', 'flips', 'boosts', 'launches', 'ring', 'roof']) c[k] = (c[k] || 0) + q[k]; c.gems = (c.gems || 0) + add; c.runs = (c.runs || 0) + 1; c.far = (c.far || 0) + g.m;
  if (g.mode === 'level') { if (won) { const need = Math.ceil(g.T.gems * 0.65), bits = 1 | (q.gems >= need ? 2 : 0) | (!q.hits && !g.fromFlag ? 4 : 0), had = S.stars[g.i] || 0; g.bits = bits; g.need = need; g.first = !had; S.stars[g.i] = had | bits; g.bonus = (g.first ? 10 : 0) + [2, 4].reduce((s, b) => s + (bits & b && !(had & b) ? 5 : 0), 0); S.gems += g.bonus; if (g.first) c.wins = (c.wins || 0) + 1; if (bits & 4 && !(had & 4)) c.clean = (c.clean || 0) + 1; c.level = Math.max(c.level || 0, g.i + 1);
      GS.result('flipway-won', c.wins || 1); if (!g.fromFlag && !g.friend) saveGhost(g.key, g.rec.text); } g.pc = Math.min(100, Math.floor(q.p / g.T.finish * 100)); if (!won) { g.top = g.pc > (S.pc[g.i] || 0); S.pc[g.i] = Math.max(S.pc[g.i] || 0, Math.min(99, g.pc)); } }
  else if (g.mode === 'made') { g.pc = Math.min(100, Math.floor(q.p / g.T.finish * 100)); if (won) { c.built = (c.built || 0) + (g.friendRoad ? 0 : 1); g.bonus = 0; } }
  else { if (g.mode === 'endless' && !g.friend) { const b = GS.best('flipway', g.m); g.isNew = g.m > S.best; if (g.isNew) { S.best = g.m; saveGhost('E', g.rec.text); S.bestSeed = g.seed; } g.best = Math.max(S.best, b && b.best || 0); }
    if (g.mode === 'day' && g.day === FW.today()) { if (S.day.d !== g.day) S.day = { d: g.day, best: 0 }; g.isNew = g.m > S.day.best; if (!S.day.count) { S.day.count = 1; c.days = (c.days || 0) + 1; } if (g.isNew) { S.day.best = g.m; for (const k in Ghosts) if (k[0] === 'D' && k !== g.key) delete Ghosts[k]; saveGhost('D' + g.day, g.rec.text); } g.best = S.day.best; GS.result('flipway-day', g.m); } }
  g.news = Menu.missions(one); Menu.bank(); if (won) { $('lab').textContent = '100%'; $('fill').style.transform = 'none'; } save(); }
// ---------- input
const LEFT = { ArrowLeft: 1, KeyA: 1 }, RIGHT = { ArrowRight: 1, KeyD: 1 }, UP = { ArrowUp: 1, KeyW: 1, Space: 1 };
const who = code => G && G.mode === 'duel' ? (code.startsWith('Key') || code === 'Space' ? 0 : 1) : 0;
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '') || document.querySelector('dialog[open]')) return; const c = e.code, k = LEFT[c] ? -1 : RIGHT[c] ? 1 : 0;
  if (phase === 'run' || phase === 'ready') { if (e.target.closest && e.target.closest('button, a') && !stage.contains(e.target) && !k) return; if (k || UP[c]) { e.preventDefault(); if (e.repeat) return; const P = G.ps[who(c)]; if (G.robot && phase === 'run') return again(); P.inp.to = null; if (k) { P.keys = P.keys.filter(x => x !== c); P.keys.push(c); P.inp.steer = k; } else P.inp.jump = P.hold = true; run(); }
    else if (c === 'KeyP' || c === 'Escape') { e.preventDefault(); pause(); } else if (c === 'KeyR' && G.mode !== 'duel') { again(); } }
  else if (phase === 'pause' && (c === 'KeyP' || c === 'Escape')) { e.preventDefault(); goOn(); } else if (phase === 'menu' && (c === 'Enter' || c === 'Space') && e.target === document.body) { const b = $('card').querySelector('.gold, .primary'); if (b) { e.preventDefault(); b.click(); } } else if ((phase === 'dead' || phase === 'won') && G) { if (c === 'KeyR' || c === 'Space' && phase === 'dead' && G.t > 0.25 && !$('ov').classList.contains('show')) { e.preventDefault(); again(!!G.snap); } else if (c === 'Escape' && $('ov').classList.contains('show')) toMenu(); else if (k && G.ps[who(c)]) { const P = G.ps[who(c)]; P.keys.push(c); P.inp.steer = k; } } });
addEventListener('keyup', e => { if (!G) return; const P = G.ps[who(e.code)], c = e.code; if (LEFT[c] || RIGHT[c]) { P.keys = P.keys.filter(x => x !== c); const l = P.keys[P.keys.length - 1]; P.inp.steer = l ? (LEFT[l] ? -1 : 1) : 0; } if (UP[c]) P.hold = false; });
addEventListener('blur', () => { if (G) for (const P of G.ps) { P.keys = []; P.inp.steer = 0; P.hold = false; } });
const half = e => { if (!G || G.mode !== 'duel') return 0; const r = stage.getBoundingClientRect(); return r.width >= r.height ? (e.clientX - r.left < r.width / 2 ? 0 : 1) : (e.clientY - r.top > r.height / 2 ? 0 : 1); };
const perLane = () => clamp((G && G.mode === 'duel' && W >= H ? W / 2 : W) / 9, 26, 62), turnX = P => P.q.side && !calm ? -1 : 1;
function thumbs(P) { const n = [...P.ptr.values()].filter(t => !t.mouse); let s = 0; const r = stage.getBoundingClientRect(), i = G.ps.indexOf(P), w = G.mode === 'duel' && W >= H ? W / 2 : W, x0 = r.left + (G.mode === 'duel' && W >= H ? i * w : 0); for (const t of n) s += t.x - x0 < w / 2 ? -1 : 1; P.inp.steer = clamp(s, -1, 1); P.inp.to = null; }
cv.addEventListener('pointerdown', e => { if (phase === 'dead' && G.t > 0.25) return again(!!G.snap); if (phase !== 'run' && phase !== 'ready' || e.button > 0) return; e.preventDefault(); const P = G.ps[half(e)], mouse = e.pointerType === 'mouse'; if (G.robot) return again(); try { cv.setPointerCapture(e.pointerId); } catch {}
  if (mouse) { if (phase === 'run') P.inp.jump = true; run(); return; } const t = { x: e.clientX, x0: e.clientX, y: e.clientY, y0: e.clientY, lane: P.q.x, t: performance.now(), moved: 0, jumped: false }; if (P.ptr.size && (S.ctrl !== 'thumbs' || P.ptr.size === 1)) { P.inp.jump = true; t.jumped = true; } P.ptr.set(e.pointerId, t); if (S.ctrl === 'thumbs') thumbs(P); if (S.ctrl === 'tilt' && phase === 'run') P.inp.jump = true; run(); });
let mx = null; cv.addEventListener('pointermove', e => { if (phase !== 'run' && phase !== 'ready') { mx = null; return; }
  if (e.pointerType === 'mouse') { const P = G.ps[0]; if (G.mode === 'duel') return; if (mx != null) { const d = e.clientX - mx; P.mm = (P.mm || 0) + Math.abs(d); if (P.inp.to != null || P.mm > 14) { if (P.inp.to == null && !P.keys.length) P.inp.to = P.q.x; if (P.inp.to != null) P.inp.to += d / clamp(W / 15, 34, 70) * turnX(P); if (phase === 'ready' && P.mm > 40) run(); } } mx = e.clientX; return; }
  for (const P of G.ps) { const t = P.ptr.get(e.pointerId); if (!t) continue; const now = performance.now(); t.moved = Math.max(t.moved, Math.abs(e.clientX - t.x0) + Math.abs(e.clientY - t.y)); t.x = e.clientX; const dy = e.clientY; if (dy > t.y0) t.y0 = dy; else t.y0 += (dy - t.y0) * clamp((now - t.t) / 160, 0, 1) * 0.5; t.t = now;
    if (t.y0 - dy > 26) { P.inp.jump = true; t.y0 = dy; t.jumped = true; } if (S.ctrl === 'thumbs') thumbs(P); else if (S.ctrl === 'slide' && P.ptr.keys().next().value === e.pointerId) { if (t.sx === undefined) { t.sx = t.x0; t.lane = P.q.x; t.x0 = t.x; } P.inp.to = t.lane + (t.x - t.x0) / perLane() * turnX(P); } } });
const lift = e => { if (!G) return; if (e.pointerType === 'mouse') return; for (const P of G.ps) { const t = P.ptr.get(e.pointerId); if (!t) continue; if (e.type === 'pointerup' && !t.jumped && t.moved < 12 && S.ctrl === 'slide' && phase === 'run' && G.time > 0.3) P.inp.jump = true; P.ptr.delete(e.pointerId); if (S.ctrl === 'thumbs') thumbs(P); else if (!P.ptr.size) P.inp.to = null; } };
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift); cv.addEventListener('contextmenu', e => e.preventDefault()); cv.addEventListener('pointerleave', () => { mx = null; });
let zero = null; addEventListener('deviceorientation', e => { if (S.ctrl !== 'tilt' || !G || phase !== 'run' && phase !== 'ready') return; const a = screen.orientation ? screen.orientation.angle : 0, v = a === 90 ? e.beta : a === 270 ? -e.beta : a === 180 ? -e.gamma : e.gamma; if (v == null) return; if (zero == null || phase === 'ready') zero = clamp(v, -12, 12); const s = (v - zero) / 16; G.ps[0].inp.steer = Math.abs(s) < 0.08 ? 0 : clamp(s, -1, 1); G.ps[0].inp.to = null; });
// ---------- the loop
let show = null; // the road behind the menu, driven by the computer
function demo() { if (!E) return; const T = FW.endless(FW.DEMO.seed), P = player(T, FW.CRAFTS[S.craft], FW.TRAILS[S.trail], {}); show = { T, P, g: FW.readGhost(FW.DEMO.run), t: calm ? 9 : 0 }; }
const perf = { n: 0, sum: 0, slow: 0, js: 0 };
function tick(now) { requestAnimationFrame(tick); if (!E || document.hidden) { lastT = now; return; } const raw = (now - lastT) / 1000, dt = clamp(raw, 0, 0.05); lastT = now; const t0 = performance.now(); if (!W) resize();
  if (phase === 'menu') { if (!show) demo(); if (!E.menuOff) { const P = show.P; const at = FW.ghostAt(show.g, show.t += calm ? 0 : dt * 0.85); if (!at) return demo(); Object.assign(P.q, at); P.q.on = P.q.h < 0.08; P.q.h = Math.max(0, P.q.h); P.q.got.add(FW.id(Math.floor(P.q.p), P.q.side, FW.lane(P.q.x))); P.v.update(P.q, dt, null, calm); E.clear(); P.v.draw(P.q, [0, 0, 1, 1, W / H]); } return; }
  const g = G; if (!g) return;
  if (phase === 'run') { acc += dt; g.time = (g.time || 0) + dt;
    while (acc >= DT && phase === 'run') { acc -= DT; for (const P of g.ps) { const q = P.q, inp = g.robot ? g.robot(P.q) : P.inp; if (P.hold && q.on) inp.jump = true; if (calm && q.side && inp.to == null && !g.robot) { inp.steer *= -1; step(g.T, q, inp); inp.steer *= -1; } else step(g.T, q, inp); inp.jump = false; if (g.ps.length === 1) g.rec.add(q); if (q.ev.length) { const ev = q.ev.splice(0); for (const e of ev) react(P, e); } if (phase !== 'run') break; } }
    if (phase === 'run') { const q = g.ps[0].q; if (g.gate && q.p > g.gate) { g.gate = 0; Menu.flash(g.friend ? 'Past your friend!' : 'New best!'); GS.sfx('level'); } Sound.row(g.T, q); Sound.wind(calm ? 0 : (q.boost > 0 ? 1 : 0.45) * clamp((g.T.rows[Math.floor(q.p)].len / g.T.rows[Math.floor(q.p)].beat - 8) / 16, 0.1, 1)); Menu.live(g, dt); } }
  if (phase === 'dead' || phase === 'won') { const was = g.t; g.t += dt; const at = phase === 'dead' ? 0.7 : 1; if (phase === 'won') for (const P of g.ps) { P.q.p += dt / g.T.rows[Math.floor(P.q.p)].beat * Math.max(0, 1 - g.t * 0.5); P.q.h *= 0.9; } if (was < at && g.t >= at && g.mode !== 'duel') Menu.end(g, phase === 'won'); }
  E.clear(); const n = g.ps.length, wide = W >= H; g.ps.forEach((P, i) => { const q = P.q, k = phase === 'run' ? acc : 0, r = g.T.rows[Math.floor(q.p)], p = q.p, x = q.x; q.p = Math.min(Math.floor(p) + 0.999, p + k / r.beat); q.x += q.vx * k; if (phase !== 'pause') P.v.update(q, phase === 'ready' ? dt * 0.6 : dt, P.inp, calm);
    let gh = null; if (g.ghost && phase === 'run' && !g.fromFlag) { gh = FW.ghostAt(g.ghost, q.t); if (gh) gh.craft = g.friend ? FW.CRAFTS[g.friend.c] || FW.CRAFTS[0] : FW.CRAFTS[S.craft]; } if (n > 1) { const o = g.ps[1 - i].q; gh = { ...o, craft: g.ps[1 - i].v.craft }; }
    P.v.draw(q, n === 1 ? [0, 0, 1, 1, W / H] : wide ? [i ? 0.502 : 0, 0, 0.498, 1, W / 2 / H] : [0, i ? 0.503 : 0, 1, 0.497, W / (H / 2)], gh); q.p = p; q.x = x; });
  const js = performance.now() - t0; perf.js += (js - perf.js) * 0.05; if (raw < 0.2) { perf.sum += raw; if (++perf.n >= 45) { const ms = perf.sum / perf.n * 1000; if (perf.was && ms > perf.was * 0.93) { E.scale = Math.min(1, E.scale / 0.8); perf.stop = true; resize(); } else if (ms > 22 && E.scale > 0.5 && !perf.stop) { perf.was = ms; E.scale = Math.max(0.5, E.scale * 0.8); resize(); } else perf.was = 0; perf.n = perf.sum = 0; // (when a smaller picture doesn't help, it's not the picture)
      } } }
GS.onAway(() => { if (phase === 'run') pause(); Sound.wind(0); }); GS.leaving(save);
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (phase === 'run') pause(); }); cv.addEventListener('webglcontextrestored', () => { E.init(); });
window.__t = { get g() { return G; }, get phase() { return phase; }, Go, S, perf, E, again, run, pause, toMenu, get show() { return show; }, Ghosts };
