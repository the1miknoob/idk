'use strict';
// Plug Dash, the page: buttons and keys, the camera, the clock, saving, and all the cards.
(function () {
  const $ = id => document.getElementById(id), R = Rules, EV = R.EV, HZ = R.HZ, KEY = 'plug-dash', body = document.body;
  const canvas = $('c'), ctx = canvas.getContext('2d', { alpha: false }), stage = $('stage'), overlay = $('overlay');
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};

  // --- what is saved
  const save = obj(GS.store.get(KEY, {})); save.lv = obj(save.lv);
  save.opt = Object.assign({ speed: 100, air: 0, safe: 0, inf: 0, ghost: 1, music: 1, all: 0 }, obj(save.opt)); if (!Array.isArray(save.mine)) save.mine = [];
  const ghosts = obj(GS.store.get(KEY + '-ghosts', {}));
  const keep = () => GS.store.set(KEY, save);
  const rec = id => obj(save.lv[id]), done = id => (rec(id).m & 1) > 0;
  const count = bit => LEVELS.reduce((n, l) => n + ((rec(l.id).m & bit) ? 1 : 0), 0), starsOf = m => (m & 1) + (m >> 1 & 1) + (m >> 2 & 1);
  const allStars = () => LEVELS.reduce((n, l) => n + starsOf(rec(l.id).m | 0), 0);
  // a level is open when the one before is done (or skipped); a new world already opens after four levels of the one before
  const isOpen = i => { const l = LEVELS[i]; if (!i || save.opt.all || done(l.id) || rec(LEVELS[i - 1].id).skip || done(LEVELS[i - 1].id)) return true; return l.n === 0 && LEVELS.filter(q => q.w === l.w - 1 && done(q.id)).length >= 4; };
  function chips() { $('stars').textContent = allStars(); $('gems').textContent = count(8) + '/' + LEVELS.length; }

  // --- little helpers for the page
  function el(tag, p, ...kids) { const e = document.createElement(tag); for (const k in p) if (k in e) e[k] = p[k]; else e.setAttribute(k, p[k]); e.append(...kids.filter(k => k !== null && k !== undefined && k !== false)); return e; }
  const btn = (text, fn, cls = '') => el('button', { className: 'btn ' + cls, type: 'button', onclick: fn }, text);
  function card(...kids) { $('card').replaceChildren(...kids.filter(Boolean)); overlay.classList.add('show'); setTimeout(() => { const b = overlay.classList.contains('show') && !document.querySelector('dialog[open]') && $('card').querySelector('.gold, .primary, .btn'); if (b) b.focus({ preventScroll: true }); }, 260); }
  const hideCard = () => { overlay.classList.remove('show'); canvas.focus({ preventScroll: true }); };
  const secs = t => (t / HZ).toFixed(t < HZ * 100 ? 2 : 1);

  // --- buttons, keys, thumbs, mouse and gamepad all end up in here
  const held = { l: 0, r: 0, j: 0, d: 0 }, thumb = { l: 0, r: 0, j: 0, d: 0 }, stick = { l: 0, r: 0, j: 0, d: 0 }, quick = { j: 0, d: 0 }, mouse = { on: false, x: 0, j: 0, d: 0 }, inp = { x: 0, j: false, d: false };
  let lastX = 1, device = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys';
  const CODES = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', Space: 'j', ArrowUp: 'j', KeyW: 'j', KeyZ: 'j', KeyK: 'j', KeyX: 'd', ShiftLeft: 'd', ShiftRight: 'd', KeyJ: 'd', KeyC: 'd' };
  const press = k => { if (k === 'l') lastX = -1; if (k === 'r') lastX = 1; if (k === 'j' || k === 'd') quick[k] = 1; };
  function readInput() {
    const l = held.l || thumb.l || stick.l, r = held.r || thumb.r || stick.r; inp.x = l && r ? lastX : l ? -1 : r ? 1 : 0;
    inp.j = !!(held.j || thumb.j || stick.j || mouse.j || quick.j); inp.d = !!(held.d || thumb.d || stick.d || mouse.d || quick.d); quick.j = quick.d = 0;
    if (mouse.on && !l && !r) { const dx = V.x + mouse.x / V.T - s.x - R.W / 2; inp.x = Math.abs(dx) < .7 ? 0 : Math.sign(dx); }
  }
  const letGo = () => { for (const o of [held, thumb, stick, quick]) for (const k in o) o[k] = 0; mouse.j = mouse.d = 0; fingers.clear(); showKeys(); };
  const playing = () => state === 'play' || state === 'ready' || state === 'dead' || state === 'won';
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return; const onBtn = e.target.closest && e.target.closest('button, a, input, select, textarea');
    if (window.Editor && Editor.on) return;
    if (e.code === 'Escape' || e.code === 'KeyP') { if (playing()) { e.preventDefault(); pause(); } else if (state === 'pause') { e.preventDefault(); resume(); } return; }
    if (!playing()) { if (e.repeat && onBtn && e.code === 'Space') e.preventDefault(); return; }
    if (e.code === 'KeyR' && !e.repeat) return again();
    const k = CODES[e.code]; if (!k) return; e.preventDefault(); if (e.repeat) return; mouse.on = false; device = 'keys'; if (onBtn) canvas.focus({ preventScroll: true }); held[k] = 1; press(k);
  });
  addEventListener('keyup', e => { const k = CODES[e.code]; if (k) { held[k] = 0; if (playing()) e.preventDefault(); } });
  addEventListener('blur', letGo);
  // thumbs may slide from one button to the other, and may miss them a bit
  const pad = $('pad'), keys = [...pad.querySelectorAll('button')], fingers = new Map();
  const showKeys = () => { for (const b of keys) { const k = b.dataset.k, on = [...fingers.values()].includes(k) ? 1 : 0; if (on && !thumb[k]) press(k); thumb[k] = on; b.classList.toggle('down', !!on); } };
  const nearest = (e, side) => { let best = null, bd = 1e9; for (const b of keys) { if (side && (side === 'lr') !== 'lr'.includes(b.dataset.k)) continue; const r = b.getBoundingClientRect(); if (!r.width) continue; const d = Math.hypot(e.clientX - r.left - r.width / 2, (e.clientY - r.top - r.height / 2) * .6); if (d < bd) { bd = d; best = b.dataset.k; } } return best; };
  pad.addEventListener('pointerdown', e => { e.preventDefault(); device = 'touch'; mouse.on = false; const k = nearest(e); if (!k) return; try { pad.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } fingers.set(e.pointerId, k); showKeys(); });
  pad.addEventListener('pointermove', e => { const k = fingers.get(e.pointerId); if (!k) return; const n = nearest(e, 'lr'.includes(k) ? 'lr' : 'jd'); if (n !== k) { fingers.set(e.pointerId, n); showKeys(); } });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(t, e => { if (fingers.delete(e.pointerId)) showKeys(); });
  pad.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') body.classList.add('touch'); }, { capture: true, passive: true });
  // only a mouse: the robot runs to the pointer, left button jumps, right button dashes
  canvas.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || !playing()) return; e.preventDefault(); canvas.focus({ preventScroll: true }); mouse.on = true; mouse.x = e.offsetX; if (e.button === 2) { mouse.d = 1; press('d'); } else { mouse.j = 1; press('j'); } });
  canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mouse.x = e.offsetX; });
  addEventListener('pointerup', e => { if (e.pointerType === 'mouse') mouse.j = mouse.d = 0; }); canvas.addEventListener('contextmenu', e => { if (playing()) e.preventDefault(); });
  let padWas = {};
  function gamepad() {
    const g = navigator.getGamepads && [...navigator.getGamepads()].find(p => p && p.connected); if (!g) return; const b = i => !!(g.buttons[i] && g.buttons[i].pressed), ax = g.axes[0] || 0, now = { l: ax < -.35 || b(14), r: ax > .35 || b(15), j: b(0), d: b(2) || b(1) || b(5) || b(7), p: b(9), a: b(8), u: b(12) || (g.axes[1] || 0) < -.5, n: b(13) || (g.axes[1] || 0) > .5 }, hit = k => now[k] && !padWas[k];
    if (playing()) { for (const k of ['l', 'r', 'j', 'd']) { if (hit(k)) { press(k); mouse.on = false; } stick[k] = now[k] ? 1 : 0; } if (hit('p')) pause(); else if (hit('a')) again(); }
    else if (hit('p') && state === 'pause') resume();
    else if (hit('l') || hit('r') || hit('u') || hit('n') || hit('j')) { const box = document.querySelector('dialog[open]') || (overlay.classList.contains('show') ? $('card') : body), all = [...box.querySelectorAll('button, input, a')].filter(x => x.offsetParent); const i = all.indexOf(document.activeElement); if (hit('j')) (all[i] || all[0]).click(); else if (all.length) all[(i + (hit('l') || hit('u') ? all.length - 1 : 1)) % all.length].focus(); }
    padWas = now;
  }

  // --- the picture's size and the camera
  const V = { w: 0, h: 0, dpr: 1, T: 40, cols: 20, rows: 13, x: 0, y: 0, shake: 0 };
  function size() {
    const r = stage.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); if (!r.width || !r.height) return; if (Math.abs(r.width - V.w) < .5 && Math.abs(r.height - V.h) < .5 && dpr === V.dpr) return;
    V.w = r.width; V.h = r.height; V.dpr = dpr; canvas.width = Math.round(V.w * dpr); canvas.height = Math.round(V.h * dpr);
    const t = Math.max(V.w / 25, Math.min(V.w / 12.4, Math.sqrt(V.w * V.h / 268)));   /* (on an upright phone about 12 blocks fit next to each other) */ V.T = Math.round(t * dpr) / dpr; V.cols = V.w / V.T; V.rows = V.h / V.T; Art.size(V.T * dpr); if (s) snap(); if (window.Editor && Editor.on) Editor.resized();
  }
  const clampCam = () => { V.x = V.cols >= L.w ? (L.w - V.cols) / 2 : Math.max(0, Math.min(L.w - V.cols, V.x)); V.y = V.rows >= L.h ? L.h - V.rows : Math.max(0, Math.min(L.h - V.rows, V.y)); };
  let lookX = 0, camY = 0;
  function camera(dt, x, y) {
    const want = s.face * Math.min(3, V.cols * (V.cols < 15 ? .22 : .13)) + (s.vx + s.ext) * .12;   /* (narrow picture: the robot stands further back, so you see as far ahead) */  lookX += (want - lookX) * (1 - Math.exp(-dt * 2.6));
    const tx = x + R.W / 2 + lookX - V.cols / 2, mid = V.rows * .52; V.x += (tx - V.x) * (1 - Math.exp(-dt * 9));
    if (s.ground || s.slide || Math.abs(y - camY) > V.rows * .24) camY += (y - camY) * (1 - Math.exp(-dt * (s.ground ? 8 : 14)));
    V.y += (camY - mid - V.y) * (1 - Math.exp(-dt * 9)); clampCam();
  }
  const snap = () => { lookX = s.face * 1.5; camY = s.y; V.x = s.x + lookX - V.cols / 2; V.y = s.y - V.rows * .52; clampCam(); };

  // --- playing
  let state = 'menu', L = null, s = null, lev = null, mode = 'story', help = {}, acc = 0, px = 0, py = 0, stop = 0, since = 0, demo = null, way = null, before = 'play';
  const run = { ticks: 0, falls: 0, pos: [], got: new Set(), row: 0, helped: false };
  const old = { ghost: null };
  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  // a ghost is a list of places, four ticks apart: mostly small steps (two letters), big jumps get five
  function packPos(a) { let out = '', x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { const nx = Math.max(0, Math.round(a[i] * 16)), ny = Math.max(0, Math.round((a[i + 1] + 8) * 16)), dx = nx - x, dy = ny - y; out += i && Math.abs(dx) < 32 && Math.abs(dy) < 32 ? B64[dx + 32] + B64[dy + 32] : '!' + B64[nx >> 6 & 63] + B64[nx & 63] + B64[ny >> 6 & 63] + B64[ny & 63]; x = nx; y = ny; } return out; }
  function unpackPos(t) { const a = []; let x = 0, y = 0; if (typeof t !== 'string') return null; for (let i = 0; i < t.length;) { if (t[i] === '!') { x = B64.indexOf(t[i + 1]) * 64 + B64.indexOf(t[i + 2]); y = B64.indexOf(t[i + 3]) * 64 + B64.indexOf(t[i + 4]); i += 5; } else { x += B64.indexOf(t[i]) - 32; y += B64.indexOf(t[i + 1]) - 32; i += 2; } a.push(x / 16, y / 16 - 8); } return a.every(Number.isFinite) ? a : null; }
  // the robot's way as places, and when it passed every checkpoint (so it can show the way from there)
  function wayOf(str, lv) { if (!str) return null; const pos = [], at = { '-1': 0 }; let n = 0; Robot.replay(lv, str, undefined, q => { if (++n % 4 === 0) pos.push(q.x, q.y); if (at[q.cp] === undefined) at[q.cp] = n; }); return { pos, at, len: n }; }

  function load(level, how) {
    lev = level; mode = how || 'story'; L = R.compile(level); s = R.fresh(L); state = 'ready'; acc = 0; stop = 0; way = null;
    run.ticks = run.falls = run.row = 0; run.pos = []; run.got.clear(); run.helped = false; px = s.x; py = s.y;
    old.ghost = save.opt.ghost && (mode === 'story' || mode === 'daily') ? unpackPos(ghosts[level.id]) : null;
    help = { air: save.opt.air, safe: !!save.opt.safe, inf: !!save.opt.inf };
    body.classList.toggle('nodash', !L.dash); body.classList.remove('menu'); $('bar').hidden = false; $('lvl').textContent = level.tag ? level.tag + ' ' + level.name : level.name; $('gemB').hidden = !L.gems.length; $('gemB').className = ''; tools();
    Art.setup(L, THEMES[level.theme] || THEMES.garden); size(); snap(); hud(true); Sound.theme(level.theme || 'garden'); GS.say(level.name);
  }
  function play(level, how) { demo = null; load(level, how); hideCard(); letGo(); GS.played(KEY); if (mode === 'story') { save.last = level.id; keep(); } if (level.wayOn) showWay(); }
  function showWay() { const str = lev.way || WAYS[lev.id]; if (!str) return; way = wayOf(str, L); way.t0 = lev.wayOn ? 0 : -((way.at[s.cp] || 0) - 10); way.from = run.ticks; }
  const again = () => { if (state === 'play') { R.step(L, s, { x: 0 }, {}); fall('again'); } else if (state === 'dead') since = 9; };
  function fall(why) { state = 'dead'; since = 0; run.falls += why === 'again' ? 0 : 1; if (why !== 'again') { Sound.play('die'); GS.buzz(40); V.shake = .5; stop = .05; } Art.fx('die', s.x + R.W / 2, s.y + R.H / 2); hud(true); }
  function respawn() { s = R.fresh(L, s); px = s.x; py = s.y; state = 'play'; acc = 0; Art.fx('spawn', s.x + R.W / 2, s.y + R.H / 2); Sound.play('spawn'); if (way && !lev.wayOn) { way.t0 = -((way.at[s.cp] || 0) - 10); way.from = run.ticks; } if (run.falls === 8 && !way && mode === 'story' && WAYS[lev.id]) GS.toast('💡 Stuck? Press pause, then "Show me the way"'); }

  function tick() {
    if (state === 'won') return;
    if (demo) { const c = demo.str[Math.floor(demo.n / Robot.TICK)]; if (!c || s.dead || s.won) { demo.wait = (demo.wait || 0) + 1; if (demo.wait > 200) attract(); return; } Object.assign(inp, Robot.unletter(c)); demo.n++; }
    else { readInput(); if (state === 'ready') { if (!inp.x && !inp.j && !inp.d) return; state = 'play'; Sound.go(); } }
    px = s.x; py = s.y; R.step(L, s, inp, demo ? undefined : help); run.ticks++; if (run.ticks % 4 === 0) run.pos.push(s.x, s.y);
    const x = s.x + R.W / 2, y = s.y + R.H / 2, e = s.ev, feet = s.g > 0 ? s.y + R.H : s.y, loud = !demo;
    if (e) {
      const say = (n, k) => { if (loud) Sound.play(n, k); };
      if (e & EV.jump) { say('jump'); Art.fx('jump', x, feet); } if (e & EV.wall) { say('jump', 1.15); Art.fx('wall', x - s.face * .3, y, -s.face); } if (e & EV.air) { say('jump', 1.3); Art.fx('ring', x, feet); }
      if (e & EV.land) { say('land'); Art.fx('land', x, feet); } if (e & EV.dash) { say('dash'); Art.fx('dash', x, y, s.ddir); if (loud) stop = .03; } if (e & EV.spring) { say('spring'); Art.fx('ring', x, feet); for (const d of Art.dyn) if (d.c === 'o' && Math.abs(d.x + .5 - x) < 1.2 && Math.abs(d.y + .5 - y) < 1.4) Art.fx('spring', 0, 0, d.i); }
      if (e & EV.stomp) { say('stomp'); Art.fx('poof', x, feet + .3); if (loud) stop = .04; } if (e & EV.crate) { say('crate'); Art.fx('crate', x + s.ddir * .8, y); V.shake = .25; } if (e & EV.fill) { say('fill'); Art.fx('star', x, y); }
      if (e & EV.key) { say('key'); Art.fx('star', x, y); GS.say('Key'); hud(true); } if (e & EV.gem) { say('gem'); Art.fx('gem', x, y); if (loud) { GS.say('Gem found'); GS.buzz(20); } hud(true); }
      if (e & EV.cp) { say('cp'); Art.fx('cp', x, y); if (loud) GS.say('Checkpoint'); } if (e & EV.portal) { px = s.x; py = s.y; say('portal'); Art.fx('portal', x, y); } if (e & EV.flip) { say('flip', s.g < 0 ? 1.3 : 1); Art.fx('ring', x, y); }
      if (e & EV.bump) say('bump'); if (e & EV.crumble) say('crumble'); if (e & EV.plug) { say('plug'); Art.fx('plug', x, y); V.shake = .6; stop = .09; if (loud) GS.say('Plug pulled'); }
      if (e & EV.win) { state = demo ? state : 'won'; since = 0; Art.fx('win', L.exit.x + .5, L.exit.y + .5); if (loud) { Sound.play('win'); GS.buzz(60); } }
      if (e & EV.die && !demo) { fall(s.why); return; }
    }
    const i = Math.floor(y) * L.w + Math.floor(x); if (L.T[i] === 39 && !run.got.has(i)) { run.got.add(i); run.row = run.ticks - (run.last || 0) < 60 ? Math.min(run.row + 1, 14) : 0; run.last = run.ticks; if (loud) Sound.play('spark', run.row); Art.fx('spark', Math.floor(x) + .5, Math.floor(y) + .5); }
    if (loud && L.timed) Sound.tick(L, s);
  }

  let shownT = '';
  function hud(all) { const t = (run.ticks / HZ).toFixed(1); if (t !== shownT || all) $('tm').textContent = shownT = t; if (all) { $('fallB').textContent = '💔 ' + run.falls; $('gemB').classList.toggle('got', !!s.gem); const n = L.keys.length; $('keyB').hidden = !n; if (n) $('keyB').textContent = '🔑 ' + L.keys.reduce((c, k, i) => c + (s.keys >> i & 1), 0) + '/' + n; } }

  let last = 0, ms = 0;
  const spot = (g, t) => { const i = Math.floor(t / 4) * 2, f = (t / 4) % 1; if (i < 0 || !g || i + 1 >= g.length) return null; const j = i + 3 < g.length && Math.abs(g[i + 2] - g[i]) < 1.5 ? i + 2 : i; return { x: g[i] + (g[j] - g[i]) * f, y: g[i + 1] + (g[j + 1] - g[i + 1]) * f, back: i > 1 && g[i] < g[i - 2] }; };
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; gamepad(); if (!s || document.hidden) return; const t0 = performance.now();
    if (window.Editor && Editor.on) { Editor.draw(ctx, V, dt); return; }
    const live = playing() || demo; if (stop > 0) stop -= dt;
    else if (state === 'dead') { since += dt; if (since > .46 || since > .2 && (held.j || thumb.j || quick.j)) respawn(); }
    else if (live && state !== 'pause') { acc += dt * HZ * (demo ? 1 : save.opt.speed / 100); let guard = 0; while (acc >= 1 && guard++ < 12) { acc--; tick(); if (state === 'dead' || stop > 0) break; } if (acc > 1) acc = 1; if (state === 'won') { const was = since; since += dt; if (was < 1.25 && since >= 1.25) finish(); } }
    const jump = Math.abs(s.x - px) + Math.abs(s.y - py) > 1.2, a = state === 'ready' || jump || s.dead || s.won ? 1 : Math.min(1, acc), x = px + (s.x - px) * a, y = py + (s.y - py) * a;
    if (state !== 'pause') camera(dt, x, y); V.shake = GS.calm() ? 0 : Math.max(0, V.shake - dt * 1.8);
    const t = Math.max(0, s.t - 1 + a); let help1 = null; if (way && state !== 'pause') { const w = run.ticks - way.from - way.t0; help1 = spot(way.pos, w); }
    Art.draw(ctx, V, { L, s, x, y, t, state, since, inp, got: run.got, ghost: demo ? null : spot(old.ghost, run.ticks + a), way: help1, wayName: lev.wayOn ? 'Robot' : 'Follow me', look: save.look | 0, device, demo: !!demo, still: state === 'pause' }, state === 'pause' ? 0 : dt);
    hud(); if (state !== 'pause' && !demo) Sound.music(dt, L); ms = ms * .95 + (performance.now() - t0) * .05;
  }

  // --- the end of a level
  // ✏️ EDIT: how many falls still give the "few falls" star
  const FALLS = 3;
  function finish() {
    const l = lev, fast = l.par ? run.ticks <= l.par * HZ && save.opt.speed === 100 : false, few = run.falls <= (l.falls === undefined ? FALLS : l.falls), gem = !!s.gem;
    if (mode !== 'story') { if (window.Extra) return Extra.finished({ level: l, mode, run, s, pos: packPos(run.pos), secs, fast, gem }); }
    const r = save.lv[l.id] = obj(save.lv[l.id]), was = r.m | 0, m = 1 | (fast ? 2 : 0) | (few ? 4 : 0) | (gem ? 8 : 0), first = !(was & 1); r.m = was | m; r.f = Math.min(r.f === undefined ? 999 : r.f, run.falls);
    const best = !r.t || run.ticks < r.t; if (best) { r.t = run.ticks; const g = packPos(run.pos); if (g.length < 9000) { ghosts[l.id] = g; GS.store.set(KEY + '-ghosts', ghosts); } } keep(); chips();
    GS.best(KEY, allStars()); GS.result(KEY + '-levels', count(1)); GS.result(KEY + '-gems', count(8)); GS.shareText = () => 'I have ' + allStars() + ' stars in Plug Dash';
    const mark = (on, ic, text, st) => el('div', { className: (on ? 'on ' : '') + (st ? 'st' : '') }, el('b', {}, ic), text), next = LEVELS[l.i + 1], fresh = (was | m) !== was && !first;
    card(el('h2', {}, first ? l.tag + ' done!' : best ? 'New best time!' : 'Done again!'), el('div', { className: 'big' }, secs(run.ticks) + ' s'),
      el('p', { className: 'muted' }, best && !first ? 'Faster than ever before.' : 'Best: ' + secs(r.t) + ' s'),
      el('div', { className: 'marks' }, mark(m & 1, '⭐', 'Finished', 1), mark(m & 2, '⭐', 'Under ' + l.par + ' s', 1), mark(m & 4, '⭐', (l.falls === undefined ? FALLS : l.falls) + ' falls or less', 1), mark(r.m & 8, '💎', gem ? 'Gem found' : r.m & 8 ? 'Gem (you have it)' : 'Hidden gem')),
      el('div', { className: 'row' }, next ? btn('▶ Next level', () => play(next), 'gold') : btn('🏆 The end', theEnd, 'gold'), btn('↻ Again', () => play(l)), btn('☰ Levels', levels)));
    GS.say('Level done in ' + secs(run.ticks) + ' seconds'); if (first && l.last || fresh && (r.m & 15) === 15) GS.confetti();
  }
  function theEnd() { card(el('h2', {}, '🔋 Fully charged!'), el('p', {}, 'You brought the little robot through the whole house. ' + allStars() + ' of ' + LEVELS.length * 3 + ' stars, ' + count(8) + ' of ' + LEVELS.length + ' gems.'), el('div', { className: 'row' }, btn('🔨 Build your own level', () => window.Extra && Extra.build(), 'gold'), btn('☰ Levels', levels))); GS.confetti(); }

  function pause() { if (!playing() || state === 'won') return; before = state === 'dead' ? 'dead' : state; state = 'pause'; letGo(); Sound.hush();
    const canShow = !!(lev.way || WAYS[lev.id]), nx = mode === 'story' && LEVELS[lev.i + 1];
    card(el('h2', {}, 'Paused'), el('p', { className: 'muted' }, lev.name + ' · ' + run.falls + (run.falls === 1 ? ' fall' : ' falls')), el('div', { className: 'row' }, btn('▶ Go on', resume, 'gold'), btn('↺ Start over', () => play(lev, mode)),
      canShow && btn(way ? '💡 Hide the way' : '💡 Show me the way', () => { if (way) way = null; else showWay(); resume(); }), nx && run.falls >= 5 && !done(lev.id) && btn('⏭ Skip', () => { save.lv[lev.id] = Object.assign(rec(lev.id), { skip: 1 }); keep(); play(nx); }),
      btn('⚙ Options', options), mode === 'story' ? btn('☰ Levels', levels) : btn('🏠 Menu', () => window.Extra && mode === 'test' ? Extra.back() : home()))); }
  function resume() { if (state !== 'pause') return; hideCard(); state = before; last = performance.now(); acc = 0; if (state === 'play') Sound.go(); help = { air: save.opt.air, safe: !!save.opt.safe, inf: !!save.opt.inf }; }
  GS.onAway(() => { if (state === 'play' || state === 'dead') pause(); }); $('pauseB').onclick = pause;

  // --- the start: the helper robot plays in the background
  function attract() { const list = LEVELS.filter(l => WAYS[l.id] && (l.i < 3 || done(l.id))), l = list[Math.floor(Math.random() * list.length)] || LEVELS[0]; const keepMode = mode; load(l, 'story'); mode = keepMode; state = 'menu'; demo = { str: WAYS[l.id] || '', n: 0 }; body.classList.add('menu'); $('bar').hidden = true; old.ghost = null; }
  function home() {
    attract(); chips(); Sound.hush(); const n = count(1), next = LEVELS.find(l => l.id === save.last && !done(l.id)) || LEVELS.find((l, i) => !done(l.id) && isOpen(i)) || LEVELS[0];
    card(el('h2', {}, 'Plug Dash'), el('p', {}, n ? 'Next stop: ' + next.tag + ' ' + next.name : 'Low battery! Run and jump to the socket.'), GS.dare && GS.dare.id === KEY && el('p', { className: 'muted' }, 'Your friend has ' + (GS.dare.score | 0) + ' stars. Can you get more?'),
      el('div', { className: 'row' }, btn(n ? '▶ Go on' : '▶ Play', () => play(next), 'gold'), btn('☰ Levels', levels), window.Extra && btn('🔨 Build', () => Extra.build()), window.Extra && btn('🎲 More', () => Extra.more())));
  }
  function tools() { const t = $('tools'); t.replaceChildren(btn('☰ Levels', levels), window.Extra && btn('🔨 Build', () => Extra.build()) || '', btn('⚙ Options', options)); }

  // --- pop-ups: levels and options
  let shown = 0;
  function levels(w) {
    const d = $('levelsD'), cur = LEVELS.find(l => l.id === save.last) || LEVELS[0]; if (typeof w !== 'number') { shown = lev && mode === 'story' && !demo ? lev.w : cur.w; if (state === 'play' || state === 'ready') pause(); } else shown = w;
    const grid = LEVELS.filter(l => l.w === shown).map(l => { const m = rec(l.id).m | 0, open = isOpen(l.i), st = el('i', {}); st.append(...[1, 2, 4].map(b => m & b ? el('em', {}, '⭐') : '·'), ' ', m & 8 ? el('em', { className: 'g' }, '💎') : '');
      return el('button', { type: 'button', 'aria-disabled': String(!open), 'aria-label': l.tag + ' ' + l.name + (open ? ', ' + starsOf(m) + ' stars' : ', locked'), onclick: () => { if (!open) return GS.toast('🔒 Finish the level before this one first'); d.close(); play(l); } }, el('b', {}, open ? l.tag : '🔒'), l.name, st); });
    d.replaceChildren(el('div', { className: 'top' }, el('h2', {}, 'Levels'), btn('✕ Close', () => d.close())), el('div', { className: 'worlds' }, ...WORLDS.map((q, i) => el('button', { type: 'button', className: i === shown ? 'on' : '', style: 'background:' + THEMES[q.theme].tab, onclick: () => levels(i) }, q.name, el('small', {}, LEVELS.filter(l => l.w === i).reduce((n, l) => n + starsOf(rec(l.id).m | 0), 0) + '/' + LEVELS.filter(l => l.w === i).length * 3 + ' ⭐')))), el('div', { className: 'lvls' }, ...grid)); if (!d.open) d.showModal();
  }
  // ✏️ EDIT: looks for the robot: name, gems you need
  const LOOKS = [['Classic', 0], ['Mint', 1], ['Bee', 3], ['Berry', 5], ['Penguin', 8], ['Pumpkin', 11], ['Ninja', 14], ['Royal', 18], ['Alien', 23], ['Gold', 30]];
  function options() {
    const d = $('optD'), o = save.opt, g = count(8), redo = () => { keep(); options(); };
    const seg = (key, list) => el('div', { className: 'seg', role: 'group' }, ...list.map(([v, t]) => el('button', { type: 'button', className: o[key] === v ? 'on' : '', 'aria-pressed': String(o[key] === v), onclick: () => { o[key] = v; redo(); } }, t)));
    const tog = (key, name, line) => el('label', { className: 'toggle' }, el('input', { type: 'checkbox', checked: !!o[key], onchange: e => { o[key] = e.target.checked ? 1 : 0; keep(); if (key === 'music' && !o.music) Sound.hush(); } }), el('span', {}, name, line && el('small', {}, line)));
    const looks = el('div', { className: 'looks' }, ...LOOKS.map(([n, need], i) => { const c = el('canvas', { width: 92, height: 92 }), ok = g >= need || o.all; Art.portrait(c, i, !ok); return el('button', { type: 'button', className: (save.look | 0) === i ? 'on' : '', 'aria-label': n + (ok ? '' : ', needs ' + need + ' gems'), onclick: () => { if (!ok) return GS.toast('💎 Find ' + need + ' gems to get this look'); save.look = i; redo(); } }, c, ok ? n : '💎 ' + need); }));
    d.replaceChildren(el('div', { className: 'top' }, el('h2', {}, 'Options'), btn('✓ Done', () => d.close(), 'primary')), el('div', { className: 'opt' },
      el('div', {}, el('b', { className: 't' }, 'Your robot'), looks), el('div', {}, el('b', { className: 't' }, 'Game speed'), el('small', {}, 'Slower is easier. Only the time star needs full speed.'), seg('speed', [[100, 'Full'], [85, '85%'], [70, '70%'], [50, 'Half']])),
      el('div', {}, el('b', { className: 't' }, 'Extra jumps in the air'), seg('air', [[0, 'None'], [1, 'One'], [2, 'Two'], [99, 'Endless']])), tog('safe', 'Nothing can hurt you', 'Only falling down still counts.'), tog('inf', 'Endless dash'), tog('ghost', 'Race against your best run'), tog('music', 'Music'), tog('all', 'Open everything', 'All levels and looks, right now.'))); if (!d.open) d.showModal();
  }
  for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', e => { if (e.target === d) d.close(); });

  window.Game = { play, home, card, el, btn, save, keep, ghosts, secs, unpackPos, packPos, wayOf, size, V, KEY, hideCard, chips, count, options, get state() { return state; }, set state(v) { state = v; }, get mode() { return mode; } };
  window.__t = { get s() { return s; }, get L() { return L; }, get run() { return run; }, get state() { return state; }, get ms() { return ms; }, get inp() { return inp; }, V, play, levels: LEVELS };
  if (window.Extra) Extra.init(); new ResizeObserver(size).observe(stage); tools(); size(); if (!(window.Extra && Extra.fromLink())) home(); requestAnimationFrame(frame);
})();
