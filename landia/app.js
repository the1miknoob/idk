'use strict';
/* Landia: the page itself. Asks the helper for worlds, moves the map, and says what you tapped. */
(() => {
const L = Landia, { W, H } = L, $ = s => document.querySelector(s), box = $('#world'), map = $('#map'), ctx = map.getContext('2d'), calm = () => GS.calm();
// ✏️ EDIT: words for new worlds (every world has a code word, the same word always makes the same world)
const A1 = 'mossy sunny windy misty golden silver tiny giant sleepy happy brave quiet stormy frosty spicy lucky purple rusty salty wild curious merry crooked velvet'.split(' '), A2 = 'otter whale fox owl bear crab moth heron yak toad lynx goose beetle badger squid hare raven tapir newt bison gecko puffin'.split(' ');
const App = L.app = { w: null, seed: '', o: {}, year: 1, look: 'paper', view: { x: 256, y: 128, z: 3, w: 800, h: 500, d: 1 }, sel: null, tool: null, looks: {}, hooks: { load: [], year: [], draw: [], tap: [], edit: [], sheet: [] }, $ }, v = App.view, on = (k, ...a) => App.hooks[k].forEach(f => f(...a));
const blank = () => ({ v: 1, n: {}, own: {}, t: {}, f: {}, made: [], pins: [], strokes: [], moved: {} }); L.edits = blank(); App.blank = blank;

// ---- asking the helper for a world ----
let worker = null, job = 0, making = 0, next = null; const waiting = new Map();   // (one world at a time: while one is being made, only the last wish waits. making: the number of the running one, next: the wish)
const send = m => { if (m.job !== 'make') worker.postMessage(m); else if (!making) { making = m.id; worker.postMessage(m); } else if (next && next.fresh && !m.fresh) waiting.delete(m.id); else { if (next) waiting.delete(next.id); next = m; } }, freed = id => { if (id !== making) return; making = 0; const m = next; next = null; if (m && worker) send(m); };
const ask = (m, tell) => new Promise((ok, no) => {
  const id = ++job; waiting.set(id, { ok, no, tell }); const got = d => { const q = waiting.get(d.id); if (d.step === 'done' || d.step === 'error') freed(d.id); if (!q) return; if (d.step === 'done') { waiting.delete(d.id); q.ok(d.w); } else if (d.step === 'error') { waiting.delete(d.id); q.no(new Error(d.text)); } else q.tell && q.tell(d.step, d.w); };
  if (!worker) { try { worker = new Worker('worker.js'); worker.onmessage = e => got(e.data); worker.onerror = () => { for (const [k, q] of waiting) q.no(new Error('helper')); waiting.clear(); worker = null; making = 0; next = null; }; } catch (e) { worker = null; } }
  if (worker) send({ ...m, id }); else setTimeout(() => { try { got({ id, step: 'done', w: m.job === 'way' ? L.way(App.w, m.a, m.b, m.y) : L.world(m.seed, m.o, m.strokes) }); } catch (e) { no(e); } }, 30);
}); App.ask = ask;
const STEPS = { plates: ['Pushing plates together…', 22], rain: ['Letting it rain…', 48], land: ['Growing forests…', 66], people: ['People move in…', 80] }, busy = App.busy = (t, p) => { const b = $('#busy'); b.classList.toggle('on', !!t); if (t) { $('#busyText').textContent = t; b.style.setProperty('--p', p + '%'); } };
App.newSeed = () => { const r = n => Math.floor(Math.random() * n); return A1[r(A1.length)] + ' ' + A2[r(A2.length)] + ' ' + (1 + r(99)); };
let turn = 0; App.make = async (seed, o = {}, edits, year) => {
  const me = ++turn; seed = String(seed).slice(0, 60); App.play(false); App.close(); busy(...STEPS.plates); const ed = edits || blank();
  try {
    const w = await ask({ job: 'make', fresh: 1, seed, o, strokes: ed.strokes }, (step, land) => { if (me !== turn) return; if (STEPS[step]) busy(...STEPS[step]); if (land) { L.edits = blank(); L.prepare(land); App.land = land; App.play(false); App.w = null; App.seed = seed; if (App.look === 'paper') { frameAll(); home(false); } redraw(true); $('#wname').textContent = '…'; } }); if (me !== turn) return;
    App.seed = seed; App.o = o; L.edits = ed; L.edits.v++; App.w = w; App.land = w; L.prepare(w); L.prepPeople(w); const s = $('#year'); s.max = w.years; App.setYear(year || w.years); App.title(); redraw(true); home(true); busy(); GS.say('A new world: ' + App.worldName() + ', with ' + w.countries.filter(c => c.end === null).length + ' countries.'); on('load', w); App.keep();
  } catch (e) { if (me === turn) { busy(); GS.toast('That world broke. Try another one.'); console.error(e); } }
};
App.worldName = () => { const w = App.w; if (!w) return ''; if (L.edits.n.world) return L.edits.n.world; const l = w.lands.find(q => q.name); return l ? l.name : 'Landia'; };
App.title = () => { $('#wname').textContent = 'The world of ' + App.worldName(); };
App.keep = () => { GS.store.set('landia-now', { seed: App.seed, o: App.o, e: L.edits }); };
App.changed = (land) => { L.edits.v++; App.title(); if (App.w) App.w.g.st = null; redraw(land); App.keep(); on('edit'); };

// ---- the camera ----
const size = () => { const r = box.getBoundingClientRect(); v.w = Math.max(50, r.width); v.h = Math.max(50, r.height); v.d = Math.min(2, devicePixelRatio || 1); for (const c of [map]) { c.width = Math.round(v.w * v.d); c.height = Math.round(v.h * v.d); } on2('size'); limit(); redraw(true); }, on2 = k => { const l = App.looks[App.look]; if (l && l[k]) l[k](); };
const zMin = () => Math.min(v.h / H, v.w / W), zMax = 52, limit = App.limit = () => { v.z = Math.min(zMax, Math.max(zMin(), v.z)); v.x = ((v.x % W) + W) % W; const half = v.h / 2 / v.z; v.y = half * 2 >= H ? H / 2 : Math.min(H - half + 2, Math.max(half - 2, v.y)); };
const frameAll = () => { v.z = Math.max(zMin(), v.h / H * 1.12); }; let fly = null;
App.goto = (x, y, z, quick) => { if (App.looks[App.look] && App.looks[App.look].goto) App.looks[App.look].goto(x, y); z = Math.min(zMax, z || v.z); let dx = x - v.x; if (dx > W / 2) dx -= W; if (dx < -W / 2) dx += W; const low = !$('#sheet').hidden && innerWidth <= 760 ? v.h * .24 / z : 0; if (calm() || quick) { fly = null; v.x += dx; v.y = y + low; v.z = z; limit(); wake(); return; } fly = { t: 0, x: v.x, y: v.y, z: v.z, dx, dy: y + low - v.y, q: z / v.z }; wake(); };
const home = soft => { const w = App.land; let b = null; if (App.w) { const c = App.w.countries.filter(c => c.end === null).sort((a, b) => b.n - a.n)[0]; if (c) b = App.w.cities[c.cap]; } if (!b) { b = { x: 256, y: 128 }; let n = -1; for (let x = 20; x < W - 20; x += 12) { let k = 0; for (let y = 10; y < H - 10; y += 6) for (let i = -48; i < 48; i += 8) { const q = Math.floor(y) * W + x + i; if (x + i > 0 && x + i < W && w.water[q] !== 1) k++; } if (k > n) { n = k; b.x = x; } } } if (soft) App.goto(b.x, 128, Math.max(zMin(), v.h / H * 1.12)); else { v.x = b.x; v.y = b.y; limit(); } }; App.home = home;
const toWorld = App.toWorld = (px, py) => { if (App.look !== 'paper') return App.looks[App.look].at(px, py); return { x: (((v.x + (px - v.w / 2) / v.z) % W) + W) % W, y: v.y + (py - v.h / 2) / v.z }; }, toScreen = App.toScreen = (x, y) => { let dx = x - v.x; if (dx > W / 2) dx -= W; if (dx < -W / 2) dx += W; return [v.w / 2 + dx * v.z, v.h / 2 + (y - v.y) * v.z]; };
const zoomAt = App.zoomAt = (px, py, f) => { if (App.look !== 'paper') { App.looks[App.look].zoom(f); wake(); return; } const a = toWorld(px, py); v.z *= f; v.z = Math.min(zMax, Math.max(zMin(), v.z)); const dx = (px - v.w / 2) / v.z, dy = (py - v.h / 2) / v.z; v.x = a.x - dx; v.y = a.y - dy; limit(); moved = performance.now(); wake(); };

// ---- the pictures: painted a bit bigger than the screen, and only again when you stop moving ----
const mk = () => document.createElement('canvas'), pic = { base: { c: mk(), n: mk(), v: null, job: null, old: true }, top: { c: mk(), n: mk(), v: null, job: null, old: true } }, mini = { c: mk(), w: null, job: null }; let moved = 0, vx = 0, vy = 0;
const redraw = App.redraw = land => { pic.top.old = true; if (land) { pic.base.old = true; if (land !== 'view') mini.w = null; } on2('dirty'); wake(); };
const begin = k => { const p = pic[k], m = v.w * v.h > 1.2e6 ? .12 : .24, nv = { x: v.x, y: v.y, z: v.z, d: v.d, w: Math.ceil(v.w * (1 + m * 2)), h: Math.ceil(v.h * (1 + m * 2)), m }; const nw = Math.round(nv.w * nv.d), nh = Math.round(nv.h * nv.d), g = p.n.getContext('2d'); if (p.n.width !== nw || p.n.height !== nh) { p.n.width = nw; p.n.height = nh; } else { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, nw, nh); } p.at = performance.now(); p.nv = nv; p.old = false; p.job = k === 'base' ? L.basePaper(g, nv, App.land) : L.topPaper(g, nv, App.w, App.year, { plain: App.plain }); };
const fits = p => p.v && Math.abs(p.v.z / v.z - 1) < .004, covers = p => { if (!p.v) return false; let dx = Math.abs(p.v.x - v.x) % W; dx = Math.min(dx, W - dx); return dx * v.z < p.v.w * v.z / p.v.z / 2 - v.w / 2 + 1 && Math.abs(p.v.y - v.y) * v.z < p.v.h * v.z / p.v.z / 2 - v.h / 2 + 1; };
const step = (p, until) => { while (p.job && performance.now() < until) if (p.job.next().done) { p.job = null; const t = p.c; p.c = p.n; p.n = t; p.v = p.nv; } };
const paint = (g, p) => { if (!p.v) return; const s = v.z / p.v.z; let dx = p.v.x - v.x; dx -= Math.round(dx / W) * W; const w = p.v.w * s, h = p.v.h * s; g.drawImage(p.c, v.w / 2 + dx * v.z - w / 2, v.h / 2 + (p.v.y - v.y) * v.z - h / 2, w, h); };
const paper = now => {
  const land = App.land; if (!land) return false; const idle = now - moved > 110 && !fly, until = performance.now() + (idle && !playing ? 9 : 5); let more = false;
  if (mini.w !== land) { if (!mini.job) { mini.c.width = 1024; mini.c.height = 512; mini.job = L.basePaper(mini.c.getContext('2d'), { x: W / 2, y: H / 2, z: 2, w: 1024, h: 512, d: 1 }, land); } while (mini.job && performance.now() < until) if (mini.job.next().done) { mini.job = null; mini.w = land; } more = true; }
  for (const k of ['base', 'top']) { const p = pic[k]; if (k === 'top' && !App.w) { p.v = null; continue; } const bad = !fits(p) || !covers(p) || p.old; if (!p.job && bad && (idle || !covers(p) || k === 'top' && p.old) && !(k === 'top' && playing && now - (p.at || 0) < 160)) begin(k); if (p.job) { step(p, until); more = true; } else if (bad) more = true; }
  ctx.setTransform(v.d, 0, 0, v.d, 0, 0); ctx.fillStyle = L.PAPER.sea; ctx.fillRect(0, 0, v.w, v.h); if (mini.w === land) for (const o of L.copies(v)) { const s = v.z; ctx.drawImage(mini.c, v.w / 2 + (o - v.x) * s, v.h / 2 - v.y * s, W * s, H * s); } paint(ctx, pic.base); if (App.w) paint(ctx, pic.top); return more;
};
let run = 0, last = 0; const wake = App.wake = () => { if (!run && !document.hidden) { run = requestAnimationFrame(loop); last = 0; } };
const loop = t => {
  run = 0; const now = performance.now(), dt = last ? Math.min(.05, (t - last) / 1000) : .016; last = t; let more = false;
  if (fly) { fly.t = Math.min(1, fly.t + dt / .55); const e = L.smooth(fly.t); v.x = fly.x + fly.dx * e; v.y = fly.y + fly.dy * e; v.z = fly.z * Math.pow(fly.q, e); limit(); if (fly.t >= 1) fly = null; more = true; }
  if (!hands.size && (Math.abs(vx) > 6 || Math.abs(vy) > 6)) { v.x -= vx * dt / v.z; v.y -= vy * dt / v.z; const k = Math.pow(.02, dt); vx *= k; vy *= k; limit(); moved = now; more = true; } else if (!hands.size) vx = vy = 0;
  if (playing && App.w) { acc += dt * App.w.years / 42; if (acc >= 1) { const n = Math.floor(acc); acc -= n; if (App.year + n >= App.w.years) { App.setYear(App.w.years); App.play(false); } else App.setYear(App.year + n); } more = true; }
  if (App.look === 'paper') more = paper(now) || more; else { const l = App.looks[App.look]; ctx.setTransform(v.d, 0, 0, v.d, 0, 0); ctx.clearRect(0, 0, v.w, v.h); more = l.frame(ctx, dt, now) || more; }
  for (const f of App.hooks.draw) more = f(ctx, now) || more; if (more) { if (!run && !document.hidden) run = requestAnimationFrame(loop); } else last = 0;
};
document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });

// ---- fingers, mouse, wheel and keys ----
const hands = new Map(); let tap = null, pinch = null; const at = e => { const r = map.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
map.addEventListener('pointerdown', e => { try { map.setPointerCapture(e.pointerId); } catch (x) {} const p = at(e); hands.set(e.pointerId, p); fly = null; vx = vy = 0; tap = hands.size === 1 ? { p, t: performance.now(), far: 0 } : null; if (hands.size === 2) { const [a, b] = [...hands.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); App.brush && App.brush.end(true); } else if (App.brush && App.brush.on) App.brush.start(p, e); map.classList.add('hold'); wake(); });
map.addEventListener('pointermove', e => {
  const p = at(e), o = hands.get(e.pointerId); if (!o) { if (App.brush && App.brush.on) App.brush.hover(p); return; } hands.set(e.pointerId, p); const dx = p[0] - o[0], dy = p[1] - o[1];
  if (hands.size === 1) { if (tap) tap.far = Math.max(tap.far, Math.hypot(p[0] - tap.p[0], p[1] - tap.p[1])); if (App.brush && App.brush.on) { App.brush.move(p, e); return; } if (App.drag && App.drag(p, dx, dy)) return; if (tap && tap.far < 5) return; if (App.look === 'paper') { v.x -= dx / v.z; v.y -= dy / v.z; limit(); const now = performance.now(), dt = Math.max(8, now - moved); vx = vx * .6 + dx / dt * 400; vy = vy * .6 + dy / dt * 400; moved = now; } else App.looks[App.look].drag(dx, dy); wake(); }
  else if (hands.size === 2) { const [a, b] = [...hands.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (App.look === 'paper') { v.x -= dx / 2 / v.z; v.y -= dy / 2 / v.z; } else App.looks[App.look].drag(dx / 2, dy / 2, true); if (pinch) zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, d / pinch); pinch = d; moved = performance.now(); wake(); }
});
const up = e => { if (!hands.has(e.pointerId)) return; hands.delete(e.pointerId); if (hands.size < 2) pinch = null; if (!hands.size) map.classList.remove('hold'); if (performance.now() - moved > 60) vx = vy = 0; if (App.brush && App.brush.on) App.brush.end(e.type !== 'pointerup'); else if (App.dragEnd && App.dragEnd()) ; else if (tap && tap.far < 9 && e.type === 'pointerup' && performance.now() - tap.t < 600) click(tap.p); tap = null; wake(); }; map.addEventListener('pointerup', up); map.addEventListener('pointercancel', up);
let lastTap = 0; const click = p => { const now = performance.now(); if (now - lastTap < 280) { lastTap = 0; zoomAt(p[0], p[1], 1.9); return; } lastTap = now; const q = toWorld(p[0], p[1]); if (!q) return; for (const f of App.hooks.tap) if (f(q, p)) return; App.ask1(q, p); };
map.addEventListener('wheel', e => { e.preventDefault(); const p = at(e); fly = null; zoomAt(p[0], p[1], Math.pow(1.0016, -Math.max(-240, Math.min(240, e.deltaY * (e.deltaMode ? 30 : 1))))); }, { passive: false });
map.addEventListener('keydown', e => { const k = e.key, s = 60 / v.z, m = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[k]; if (m) { e.preventDefault(); if (App.look === 'paper') { v.x += m[0]; v.y += m[1]; limit(); moved = performance.now(); } else App.looks[App.look].drag(-m[0] * v.z, -m[1] * v.z); wake(); } else if (k === '+' || k === '=') zoomAt(v.w / 2, v.h / 2, 1.4); else if (k === '-') zoomAt(v.w / 2, v.h / 2, 1 / 1.4); else if (k === 'Enter') { e.preventDefault(); click([v.w / 2, v.h / 2]); } });
$('#zin').onclick = () => zoomAt(v.w / 2, v.h / 2, 1.6); $('#zout').onclick = () => zoomAt(v.w / 2, v.h / 2, 1 / 1.6);

// ---- what is here? ----
App.here = (q, p) => { // everything near a point, the most special thing first
  if (!App.w) return [];   // (a new world is being made)
  const w = App.w, l = [], r = App.look === 'paper' ? 20 / v.z : 3.4, y = App.year, st = L.yearState(w, y), c = Math.min(L.N - 1, Math.max(0, Math.floor(q.y) * W + Math.floor(q.x))), near = (list, x, yy, rr, k) => { let b = null, bd = rr * rr; for (const o of list) { let dx = Math.abs(x(o) - q.x); if (dx > W / 2) dx = W - dx; const d = dx * dx + (yy(o) - q.y) * (yy(o) - q.y); if (d < bd) { bd = d; b = o; } } if (b) l.push([k, b.id]); };
  const cx = o => o.c % W + .5, cy = o => Math.floor(o.c / W) + .5; if (L.edits.pins.length) { const i = L.edits.pins.findIndex(o => Math.hypot(o.x - q.x, o.y - q.y) < r); if (i >= 0) l.push(['pin', i]); } if (v.z > 3.4 || App.look !== 'paper') near(w.sights.filter(o => !o.gone), cx, cy, r, 'x'); near(w.cities.filter(o => o.from <= y && !o.gone && (v.z > 2.2 || st.caps.has(o.id) || o.score > 1)), cx, cy, r, 'p'); near(w.fires.filter(o => !o.gone), cx, cy, r * .9, 'f');
  let rv = -1, bd = Math.max(.8, 11 / v.z); for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const d = c + dy * W + dx; if (d > 0 && d < L.N && w.river[d] >= 0) { const e = Math.hypot(d % W + .5 - q.x, Math.floor(d / W) + .5 - q.y); if (e < bd) { bd = e; rv = w.river[d]; } } } if (rv >= 0) l.push(['r', rv]);
  const own = d => w.prov[d] >= 0 ? st.own[w.prov[d]] : -1, me = w.water[c] ? -1 : own(c); if (me >= 0) { const R = Math.max(1, Math.round(9 / v.z)); let o = -1; for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const d = c + dy * W + dx; if (d > 0 && d < L.N && !w.water[d]) { const e = own(d); if (e >= 0 && e !== me) o = e; } } if (o >= 0) l.push(['b', me + '-' + o]); l.push(['c', me]); }
  if (w.water[c] === 2) l.push(['l', w.lake[c]]); else if (w.water[c] === 1) l.push(['s', w.seaId[c]]); else { if (w.rangeId[c] >= 0) l.push(['m', w.rangeId[c]]); if (w.sandId[c] >= 0) l.push(['d', w.sandId[c]]); if (w.woodId[c] >= 0 && w.woods[w.woodId[c]].name) l.push(['w', w.woodId[c]]); l.push(['g', c]); if (w.landId[c] >= 0 && w.lands[w.landId[c]].name) l.push(['a', w.landId[c]]); } return l;
};
App.ask1 = (q, p) => { if (!App.w) return; const l = App.here(q, p); GS.sfx('click'); if (l.length) App.show(l, 0, q); };
App.show = (l, i, q) => { App.sel = { l, i, q }; if (App.sheet) App.sheet(l, i, q); wake(); }; App.close = () => { $('#sheet').hidden = true; App.sel = null; wake(); };

// ---- the time line ----
let playing = false, acc = 0; App.setYear = y => { if (!App.w) return; y = Math.max(1, Math.min(App.w.years, Math.round(y))); App.year = y; $('#year').value = y; $('#yearLab').innerHTML = '<small>Year</small>' + y; redraw(); on('year', y); };
App.play = b => { if (b && !App.w) return; playing = b; if (b && App.year >= App.w.years) App.setYear(1); $('#play').textContent = b ? '⏸' : '▶'; $('#play').setAttribute('aria-label', b ? 'Stop' : 'Play the history'); wake(); }; $('#play').onclick = () => { App.play(!playing); GS.sfx('click'); }; $('#year').oninput = e => { App.play(false); App.setYear(+e.target.value); }; $('#year').onchange = () => { if (App.sel && !$('#sheet').hidden) App.show(App.sel.l, App.sel.i, App.sel.q); };
addEventListener('keydown', e => { if (e.key === ' ' && !/^(INPUT|TEXTAREA|BUTTON|SELECT)$/.test(document.activeElement.tagName) && !document.querySelector('dialog[open]')) { e.preventDefault(); App.play(!playing); } if (e.key === 'Escape' && !document.querySelector('dialog[open]') && App.sel) { App.close(); map.focus(); } }); GS.onAway(() => App.play(false));
$('#bNew').onclick = () => { GS.sfx('pop'); GS.played('landia'); App.make(App.newSeed(), App.o); }; $('#looks').onclick = e => { const b = e.target.closest('button'); if (b) App.setLook(b.dataset.look); };
App.setLook = k => { if (k !== 'paper' && !App.looks[k]) return; const o = App.looks[App.look]; if (o && o.leave) o.leave(); App.look = k; $('#gl').hidden = k === 'paper'; for (const b of $('#looks').children) { b.classList.toggle('on', b.dataset.look === k); b.setAttribute('aria-pressed', b.dataset.look === k); } GS.sfx('click'); on2('enter'); redraw(); };
new ResizeObserver(size).observe(box);
window.__t = App;

})();
