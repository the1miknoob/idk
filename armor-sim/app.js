// Tank Armor Sim: the stage (film, camera, time), the workers, the first minute and the firing range.
// Other files add their own tab: course.js, tasks.js, tanks.js, charts.js. Building your own shells and tanks is in workshop.html.
'use strict';
const App = window.App = (() => {
  const AR = window.ArmorRun, E = window.ImpactEngine, $ = id => document.getElementById(id), cv = $('c'), ctx = cv.getContext('2d'), side = $('side');
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), obj = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  const save = obj(GS.store.get('armor-play', {})); for (const k of ['course', 'tasks', 'range']) save[k] = obj(save[k]);
  const keep = () => GS.store.set('armor-play', save);
  function el(tag, o = {}, ...kids) {   // makes an element; text always goes in as text
    const n = document.createElement(tag); for (const k in o) { if (k === 'on') for (const e in o.on) n.addEventListener(e, o.on[e]); else if (k === 'cls') n.className = o.cls; else if (k === 'text') n.textContent = o.text; else if (k in n && k !== 'list') n[k] = o[k]; else n.setAttribute(k, o[k]); }
    n.append(...kids.filter(k => k != null && k !== false)); return n;
  }
  const btn = (text, on, cls = '') => el('button', { type: 'button', cls: 'btn ' + cls, text, on: { click: on } });
  function slider(label, min, max, step, value, show, on) {
    const b = el('b', { text: show(value) }), i = el('input', { type: 'range', min, max, step, value }); i.setAttribute('aria-label', label); i.setAttribute('aria-valuetext', show(value));
    i.addEventListener('input', () => { b.textContent = show(+i.value); i.setAttribute('aria-valuetext', show(+i.value)); on(+i.value); }); return el('label', { cls: 'sl' }, el('span', {}, label, b), i);
  }
  const seg = (list, cur, on, label) => { const s = el('div', { cls: 'seg', role: 'group' }); s.setAttribute('aria-label', label); for (const [k, t] of list) s.append(el('button', { type: 'button', text: t, cls: k === cur ? 'on' : '', 'aria-pressed': String(k === cur), on: { click: () => { for (const b of s.children) { b.classList.toggle('on', b === event.currentTarget); b.setAttribute('aria-pressed', b === event.currentTarget); } on(k); } } })); return s; };

  // ---------- workers ----------
  const Lab = (() => {
    const on = new Map(), pool = []; let id = 0, dead = typeof Worker === 'undefined';
    const make = () => { try { const w = new Worker('worker.js'); w.load = 0; w.onmessage = e => { const h = on.get(e.data.id); if (h) h.cb(e.data); }; w.onerror = () => { if (dead) return; dead = true; for (const h of on.values()) h.again(); }; return w; } catch (e) { dead = true; return null; } };
    const pick = () => { if (dead) return null; if (!pool.length || pool.length < 2 && (navigator.hardwareConcurrency || 2) > 2 && pool[0].load > 0) { const w = make(); if (w) pool.push(w); } return dead ? null : pool.reduce((a, b) => (b.load < a.load ? b : a)); };
    function shoot(job, cb) {   // cb gets { frames, done } over and over; returns a way to stop it
      const my = ++id; let w = null, off = false;
      const end = () => { if (on.delete(my) && w) w.load--; };
      const here = () => { const r = new AR.Run(job); cb({ first: r.first, frames: [], done: null }); const go = () => { if (off) return; const over = r.work(9); cb({ frames: r.frames.splice(0), done: over ? { ...r.result, ms: r.ms, n: r.sim.n } : null }); if (!over) setTimeout(go, 4); else end(); }; go(); };
      on.set(my, { cb: m => { if (m.first) m = { first: m.first, frames: [], done: null }; if (m.error) { end(); here(); return; } if (m.done) end(); cb(m); }, again: () => { w = null; here(); } });
      w = pick(); if (w) { w.load++; w.postMessage({ id: my, job }); } else here();
      return () => { off = true; if (w) w.postMessage({ id: my, stop: 1 }); end(); };
    }
    const calc = (name, o) => new Promise(ok => { const my = ++id, here = () => { const g = AR.calc[name](o), go = () => { const t = performance.now(); let s; do s = g.next(); while (!s.done && performance.now() - t < 9); if (s.done) ok(s.value); else setTimeout(go, 4); }; go(); }; on.set(my, { cb: m => { on.delete(my); if (m.error) here(); else ok(m.value); }, again: here }); const w = pick(); if (w) w.postMessage({ id: my, calc: name, o }); else here(); });
    return { shoot, calc };
  })();

  // ---------- the stage ----------
  const S = { reels: [], p: -Film.APPROACH, on: false, rate: 1, cam: [], live: [], view: 'mat', fired: false, over: true, stops: [], end: null, dpr: 1, w: 0, h: 0 };
  const VIEWS = ['mat', 'heat', 'speed'], VIEW_NAMES = { mat: 'metal and heat', heat: 'metal only', speed: 'speed' };
  let raf = 0, last = 0, mode = null, sharp = 2, lag = 0;
  const loop = () => { if (!raf) raf = requestAnimationFrame(tick); };
  function size() { const b = cv.getBoundingClientRect(); S.dpr = Math.min(sharp, devicePixelRatio || 1); S.w = b.width; S.h = b.height; cv.width = Math.round(b.width * S.dpr); cv.height = Math.round(b.height * S.dpr); two(); loop(); }
  const wide = () => S.w > S.h * 1.35;
  function lanes() {   // one picture, or two: side by side if it's wide, else on top of each other
    const n = S.reels.length, { w } = S, h = n > 1 ? S.h - 60 : S.h;   // (two pictures stay clear of the replay bar)
     if (n < 2) return [[0, 0, w, h]];
    return wide() ? [[0, 0, w / 2 - 1, h], [w / 2 + 1, 0, w / 2 - 1, h]] : [[0, 0, w, h / 2 - 1], [0, h / 2 + 1, w, h / 2 - 1]];
  }
  const WORDS = { pen: 'Through!', stop: 'Stopped', rico: 'Bounced off', spall: 'Not through, but bits fly off', miss: 'Missed' };
  function show(jobs, keepCam) {   // puts shots on the stage, ready to fire
    halt(); S.reels = jobs.map(j => { const r = new Film.Reel(j); r.base(new AR.Run(j).first); return r; });
    S.p = -Film.APPROACH; S.fired = false; S.over = true; S.live = []; if (!keepCam) S.cam = []; $('cam').hidden = !S.cam.some(Boolean); $('replay').hidden = true;
    const st = $('stamps'); st.textContent = ''; jobs.forEach(() => st.append(el('div', { cls: 'stamp' }))); two(); loop();
  }
  function two() { const st = $('stamps'), n = S.reels.length > 1; st.className = 'stamps' + (n ? ' pair' : '') + (n && !wide() ? ' two' : ''); st.style.gridTemplateColumns = n && wide() ? '1fr 1fr' : ''; }
  function halt() { S.stops.forEach(f => f()); S.stops = []; S.on = false; }
  function fire(done) {   // works them out and plays the film at the same time
    if (S.on && !S.over) return; halt(); if (S.fired) { show(S.reels.map(r => r.job), true); }
    S.fired = true; S.over = false; S.on = true; S.p = -Film.APPROACH; S.end = done; last = 0; S.cues = 0; S.hit = false; count(); snd('fire');
    S.stops = S.reels.map(r => Lab.shoot(r.job, m => { if (m.first) { if (r.veh) r.base(m.first); return; } r.add(m.frames); if (m.done) { r.done = m.done; r.cue = r.frames.length ? (r.frames.find(f => f.t >= m.done.vt) || r.frames[r.frames.length - 1]).p : 0; speed(m.done, r); } loop(); }));
    bar(); loop();
  }
  function speed(d, r) { if (!r.veh && d.steps) { const v = d.n * d.steps / Math.max(1, d.ms); save.pace = Math.round(save.pace ? save.pace * 0.6 + v * 0.4 : v); } }   // how quick this device is (particles times steps per ms)
  const budget = () => { const v = save.pace || 0; return !v ? 2000 : v > 5000 ? 4000 : v > 1600 ? 3000 : v > 800 ? 2000 : v > 450 ? 1400 : 900; };   // fewer particles where it's slow
  let counted = false; function count() { if (!counted) { counted = true; GS.played('armor'); } }
  const allDone = () => S.reels.every(r => r.done), endOf = () => Math.max(0.1, ...S.reels.map(r => r.end));
  function tick(now) {
    raf = 0; if (document.hidden || !S.w || mode && mode.flat) return; const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    if (S.on) {
      if (dt) { lag = lag * 0.94 + dt * 0.06; if (lag > 0.03 && sharp > 1) { sharp = sharp > 1.4 ? 1.4 : 1; lag = 0.012; size(); } }   // a slow device: a bit less sharp, but smoother
      let v = S.rate; if (!allDone()) { const got = Math.min(...S.reels.map(r => (r.done ? Infinity : r.end))); v *= S.p < -0.12 ? 1 : clamp((got - S.p) / 0.3, 0, 1); }
      S.p += dt * v;
      if (!S.hit && S.p >= 0) { S.hit = true; if (!S.over) { snd('hit'); GS.buzz(20); } }
      S.reels.forEach((r, k) => { if (r.done && S.p >= r.cue && !(S.cues >> k & 1)) { S.cues |= 1 << k; if (!S.over) snd(r.done.v); } });
      if (allDone() && S.p >= endOf()) { S.p = endOf(); S.on = false; if (!S.over) { S.over = true; if (S.reels.some(r => r.done.v === 'rico')) GS.result('armor-bounce', 1); if (S.end) S.end(S.reels.map(r => r.done)); } bar(); }
    }
    draw(dt); if (S.on) loop();
  }
  function draw(dt = 0) {
    const L = lanes(); ctx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); if (L.length > 1) { if (!Film.C.bg) Film.colors(); ctx.fillStyle = Film.C.rim; ctx.fillRect(0, 0, S.w, S.h); ctx.fillStyle = Film.C.bg; ctx.fillRect(0, L[1][1] + L[1][3], S.w, S.h); }
    S.reels.forEach((r, k) => {
      const [x, y, w, h] = L[k]; let cam = S.cam[k];
      if (!cam) { const t = r.cam(S.p, h / w), c = S.live[k]; if (c && S.on && dt) { const e = 1 - Math.exp(-dt * 9); c.x += (t.x - c.x) * e; c.y += (t.y - c.y) * e; c.w += (t.w - c.w) * e; cam = c; } else cam = S.live[k] = { ...t }; }
      Film.paint(ctx, r, S.p, x, y, w, h, S.dpr, { cam, view: S.view === 'heat' ? 'plain' : S.view, marks: true });
      if (mode && mode.over) mode.over(ctx, r, k);
      const b = $('stamps').children[k], v = r.done && S.fired && S.p >= r.cue; if (b) { if (v && (!b.classList.contains('show') || r.veh)) { const t = (!r.veh || S.p >= r.end - 0.1) && mode && mode.stamp && mode.stamp(r.done, k); b.textContent = ''; if (S.reels.length > 1) b.append(el('small', { text: 'AB'[k] })); b.append((t && t[0]) || WORDS[r.done.v]); b.classList.toggle('win', !!(t && t[1])); } b.classList.toggle('show', !!v); }
    });
    if (S.fired) { const a = -Film.APPROACH, e = allDone() ? endOf() : Math.max(endOf(), 3.6); if (document.activeElement !== $('scrub') || S.on) $('scrub').value = 1000 * (S.p - a) / (e - a); }
  }
  function bar() { $('replay').hidden = !S.fired; $('pp').textContent = S.on ? '⏸' : '▶'; $('pp').setAttribute('aria-label', S.on ? 'Pause' : 'Play'); }
  $('pp').addEventListener('click', () => { if (!S.fired) return; if (!S.on && allDone() && S.p >= endOf() - 0.02) { S.p = -Film.APPROACH; S.hit = false; } S.on = !S.on; last = 0; bar(); loop(); });
  $('scrub').addEventListener('input', () => { const a = -Film.APPROACH, e = allDone() ? endOf() : Math.min(endOf(), 3.6); S.on = false; S.p = clamp(a + $('scrub').value / 1000 * (e - a), a, endOf()); if (allDone() && !S.over && S.p >= endOf() - 0.05) { S.on = true; } S.live = []; bar(); loop(); });
  const RATES = [[1, '1×', 'normal slow motion'], [0.5, '½×', 'half'], [0.25, '¼×', 'a quarter'], [2, '2×', 'double']]; let ri = 0;
  $('rate').addEventListener('click', () => { ri = (ri + 1) % 4; S.rate = RATES[ri][0]; $('rate').textContent = RATES[ri][1]; $('rate').setAttribute('aria-label', 'Speed: ' + RATES[ri][2]); });
  $('view').addEventListener('click', () => { S.view = VIEWS[(VIEWS.indexOf(S.view) + 1) % 3]; $('view').setAttribute('aria-label', 'Colors: ' + VIEW_NAMES[S.view]); GS.toast('Colors: ' + VIEW_NAMES[S.view]); loop(); });
  $('cam').addEventListener('click', () => { S.cam = []; S.live = []; $('cam').hidden = true; loop(); });
  // fingers and mouse: drag to look around, pinch or wheel to zoom, tap to aim (in the tanks tab)
  const at = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }, laneAt = (x, y) => Math.max(0, lanes().findIndex(l => x >= l[0] && x <= l[0] + l[2] && y >= l[1] && y <= l[1] + l[3]));
  const world = (x, y) => { const k = laneAt(x, y), n = S.reels[k] && S.reels[k].now; return n ? [n.cam.x + (x - n.x - n.w / 2) / n.s, n.cam.y - (y - n.y - n.h / 2) / n.s, k] : null; };
  const hands = new Map(); let moved = 0;
  function own(k) { if (!S.cam[k]) { const n = S.reels[k].now; S.cam[k] = { ...n.cam }; $('cam').hidden = false; } return S.cam[k]; }
  function zoom(k, f, x, y) { const n = S.reels[k].now; if (!n) return; const c = own(k), wx = c.x + (x - n.x - n.w / 2) * c.w / n.w, wy = c.y - (y - n.y - n.h / 2) * c.w / n.w, w = clamp(c.w * f, S.reels[k].h * 12, S.reels[k].veh ? 14000 : 9000); c.x = wx + (c.x - wx) * w / c.w; c.y = wy + (c.y - wy) * w / c.w; c.w = w; if (S.reels.length > 1) S.cam = S.reels.map(() => ({ ...c })); loop(); }
  cv.addEventListener('pointerdown', e => { if (!S.reels.length) return; hands.set(e.pointerId, at(e)); if (hands.size === 1) moved = 0; try { cv.setPointerCapture(e.pointerId); } catch (x) {} });
  cv.addEventListener('pointermove', e => {
    const a = hands.get(e.pointerId); if (!a) return; const b = at(e), k = laneAt(...b), n = S.reels[k] && S.reels[k].now; if (!n) return; moved += Math.hypot(b[0] - a[0], b[1] - a[1]); if (moved < 7) return;
    if (hands.size === 1) { const c = own(k); c.x -= (b[0] - a[0]) * c.w / n.w; c.y += (b[1] - a[1]) * c.w / n.w; if (S.reels.length > 1) S.cam = S.reels.map(() => ({ ...c })); loop(); }
    else { const o = [...hands].find(h => h[0] !== e.pointerId)[1], d0 = Math.hypot(a[0] - o[0], a[1] - o[1]), d1 = Math.hypot(b[0] - o[0], b[1] - o[1]); if (d0 > 8 && d1 > 8) zoom(k, d0 / d1, (b[0] + o[0]) / 2, (b[1] + o[1]) / 2); }
    hands.set(e.pointerId, b);
  });
  const up = e => { const a = hands.get(e.pointerId); hands.delete(e.pointerId); if (a && e.type === 'pointerup' && moved < 7 && mode && mode.tap) { const w = world(...a); if (w) mode.tap(w[0], w[1], w[2]); } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { if (!S.reels.length) return; e.preventDefault(); const [x, y] = at(e); zoom(laneAt(x, y), Math.exp(clamp(e.deltaY, -120, 120) * 0.0022), x, y); }, { passive: false });
  cv.addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (!S.reels.length || !S.reels[0].now) return; if (mode && mode.key && mode.key(e)) { e.preventDefault(); return; } if (d) { const c = own(0); c.x += d[0] * c.w * 0.08; c.y += d[1] * c.w * 0.08; if (S.reels.length > 1) S.cam = S.reels.map(() => ({ ...c })); e.preventDefault(); loop(); } else if (e.key === '+' || e.key === '=' || e.key === '-') { const n = S.reels[0].now; zoom(0, e.key === '-' ? 1.2 : 1 / 1.2, n.x + n.w / 2, n.y + n.h / 2); } });
  addEventListener('keydown', e => { if (e.target.closest && e.target.closest('input, select, textarea, button, a, summary, dialog') || $('dlg').open) return; if (e.key === ' ' || e.key === 'p') { e.preventDefault(); if (S.fired) $('pp').click(); else { const f = side.querySelector('.fire'); if (f) f.click(); } } else if (e.key === 'Enter' || e.key === 'f') { const f = side.querySelector('.fire'); if (f) f.click(); } });
  document.addEventListener('visibilitychange', () => { last = 0; if (!document.hidden) loop(); }); new ResizeObserver(size).observe(cv);
  new MutationObserver(() => { Film.colors(); loop(); if (mode && mode.theme) mode.theme(); }).observe(document.documentElement, { attributes: true });

  // ---------- sounds ----------
  function snd(k) {
    if (k === 'fire') { GS.tone(90, 0.28, 'sawtooth', 0.12, 0, 38); GS.tone(220, 0.09, 'square', 0.05, 0, 70); } else if (k === 'hit') { GS.tone(1250, 0.1, 'square', 0.05, 0, 500); GS.tone(130, 0.3, 'triangle', 0.16, 0, 48); }
    else if (k === 'pen') { GS.tone(300, 0.3, 'sawtooth', 0.07, 0, 90); GS.tone(700, 0.2, 'triangle', 0.08, 0.05, 260); } else if (k === 'rico') { GS.tone(620, 0.5, 'triangle', 0.13, 0, 1900); GS.tone(930, 0.4, 'sine', 0.06, 0.04, 2500); } else { GS.tone(190, 0.35, 'triangle', 0.16, 0, 120); GS.tone(380, 0.5, 'sine', 0.06, 0); }
  }

  // ---------- tabs ----------
  const modes = Object.create(null);
  function open(id, arg) { if (!modes[id]) id = 'range'; if (mode && mode.close) mode.close(); halt(); mode = modes[id]; save.tab = id; keep(); for (const b of $('tabs').children) { const on = b.dataset.m === id; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); } side.textContent = ''; $('stage').hidden = !!mode.flat; $('game').classList.toggle('flat', !!mode.flat); if (!S.w) size(); mode.open(arg); }
  $('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { GS.sfx('click'); open(b.dataset.m); } });
  const say = (h, ...ps) => { const d = el('div', { cls: 'say' }, el('h2', { text: h }), ...ps.filter(Boolean).map(p => (typeof p === 'string' ? el('p', { text: p }) : p))); d.setAttribute('aria-live', 'polite'); return d; };
  const plate = (t, ang = 0, mat = 'rha') => [{ x: 0, ang, len: 'auto', layers: [{ mat, t }] }];
  function art(c, P, dpr = 2) {   // a little side view of a shell, drawn from its real shape
    const sh = E.makeShape(P.d), W = c.width = 88 * dpr, H = c.height = 26 * dpr, g = c.getContext('2d'), k = Math.min(W * 0.94 / (sh.x1 - sh.x0), H * 0.84 / (2 * sh.r)), z = Math.max(1, dpr);
    for (let x = 0; x < W; x += z) for (let y = 0; y < H; y += z) { const m = sh.at((x + z / 2 - W / 2) / k + (sh.x0 + sh.x1) / 2, Math.abs(H / 2 - y - z / 2) / k); if (m) { g.fillStyle = Film.COLORS[m] || E.MATERIALS[m] && E.MATERIALS[m].color || '#888'; g.fillRect(x, y, z, z); } }
    return c;
  }
  return { AR, E, $, el, btn, slider, seg, side, save, keep, Lab, S, show, fire, halt, open, modes, say, plate, art, clamp, budget, loop, draw, snd, WORDS, allDone, get mode() { return mode; } };
})();
