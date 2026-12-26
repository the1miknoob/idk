'use strict';
/* Chunkworks, part 6: the page. The camera, fingers, mouse and keys, the tools, and the keys on the screen */
{
const Y = globalThis.Y, { MAT, K, SHAPES, NORMALS } = Y, $ = id => document.getElementById(id), stage = $('stage'), canvas = $('c'), ui = $('ui'), KEY = 'chunkworks';
/* ✏️ EDIT: how it feels: turning, zooming, how softly the camera follows, how long it coasts, how wide it sees */
const FEEL = { turn: .0056, wheel: .0014, ease: 16, coast: 5, fov: 36, near: 2.5, far: 240 };

/* What's saved between visits: the tools and blocks you use */
const START = { verb: 'add', tool: 'one', form: 'block', turn: 0, slots: [K.red, K.white, K.planks, K.bricks, K.grass, K.window, K.roof, K.lamp, K.glass], slot: 0, h: 1, hollow: false, half: false, two: '', mx: false, mz: false, tips: 0, tab: 'color', id: '' };
const S = Object.assign({}, START, (v => v && typeof v === 'object' && !Array.isArray(v) ? v : {})(GS.store.get(KEY, null)));
if (!Array.isArray(S.slots) || S.slots.length !== 9) S.slots = START.slots.slice(); S.slots = S.slots.map((m, i) => MAT[m] && MAT[m].group ? m : START.slots[i]); if (!(S.slot >= 0 && S.slot < 9)) S.slot = 0; S.h = Math.max(1, Math.min(48, S.h | 0)); if (!['add', 'remove', 'paint'].includes(S.verb)) S.verb = 'add'; if (!Y.FORMS.some(f => f[0] === S.form)) S.form = 'block'; S.turn = S.turn | 0;
const A = Y.app = { S, world: null, scene: null, view: null, hook: null, walk: null, sel: null, stamp: null, on: {}, more: [] }, keep = A.keep = () => GS.store.set(KEY, S), calm = () => GS.calm(), touchy = () => matchMedia('(hover: none) and (pointer: coarse)').matches, mat = A.mat = () => S.slots[S.slot];
const el = A.el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const k in o) if (k === 'text') e.textContent = o[k]; else if (k.startsWith('on')) e[k] = o[k]; else if (k === 'html') e.innerHTML = o[k]; else if (o[k] !== undefined && o[k] !== false) e.setAttribute(k === 'cls' ? 'class' : k, o[k]); e.append(...kids.filter(k => k !== null && k !== undefined)); return e; };
/* the tools' own pictures */
const SVG = { add: '<path d="M12 5v14M5 12h14"/>', remove: '<path d="M5 12h14"/>', paint: '<path d="M14.5 4.5l5 5-8 8c-1.6 1.6-4 .9-5-.1s-1.7-3.4-.1-5z"/><path d="M6.4 17.6L3.5 20.500"/>', one: '<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9"/>', draw: '<path d="M4 20l1.200-4.500L16 4.700a2 2 0 0 1 3 0l.4.400a2 2 0 0 1 0 2.900L8.500 18.800z"/>', line: '<path d="M5 19L19 5"/><circle cx="5" cy="19" r="2.200"/><circle cx="19" cy="5" r="2.200"/>', box: '<path d="M4 9h11v11H4zM4 9l5-5h11l-5 5M20 4v11l-5 5"/>', ball: '<circle cx="12" cy="12" r="8.500"/><path d="M8 9.500a5 5 0 0 1 3-2.500"/>', tower: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.700 3.100 3 7 3s7-1.300 7-3V6"/>', roof: '<path d="M2.500 17L9 6h9l3.500 11zM9 6l5.500 11"/>', fill: '<path d="M11 3l8 8-7.500 7.500a2 2 0 0 1-2.800 0l-5.200-5.200a2 2 0 0 1 0-2.800z"/><path d="M20.500 15.500c1 1.600 1.300 2.300 1.300 3a1.700 1.700 0 0 1-3.400 0c0-.7.400-1.400 1.300-3"/>', select: '<path d="M4 8V5.500A1.500 1.500 0 0 1 5.500 4H8M12 4h1M16 4h2.500A1.500 1.500 0 0 1 20 5.500V8M20 12v1M20 16v2.500a1.500 1.500 0 0 1-1.500 1.500H16M12 20h-1M8 20H5.500A1.500 1.500 0 0 1 4 18.500V16M4 12v-1"/>', pick: '<path d="M13 6l5 5M20.300 3.700a2.400 2.400 0 0 0-3.400 0L14 6.600 17.400 10l2.900-2.900a2.400 2.400 0 0 0 0-3.400zM15 8l-9 9-2 3.500L7.500 19l8.500-9"/>', mirror: '<path d="M12 3v18M9 7l-5.500 10H9zM15 7l5.500 10H15z"/>', cells: '<path d="M4 4h6.500v6.500H4zM13.500 4H20v6.500h-6.500zM4 13.500h6.500V20H4zM13.500 13.500H20V20h-6.500z"/>' };
const svg = A.svg = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SVG[n]}</svg>`;
const VERBS = [['add', 'Add'], ['remove', 'Remove'], ['paint', 'Paint']];
const TOOLS = [['one', 'One', 'One block at a time'], ['draw', 'Draw', 'Draw with blocks'], ['line', 'Line', 'A straight line or a wall'], ['box', 'Box', 'A box, a floor or walls'], ['ball', 'Ball', 'A ball or a dome'], ['tower', 'Tower', 'A round tower'], ['roof', 'Roof', 'A roof made of slopes'], ['fill', 'Fill', 'All blocks that belong together'], ['select', 'Select', 'Copy, move, turn or remove a part'], ['pick', 'Pick', 'Pick up a block from your build']];
if (!TOOLS.some(t => t[0] === S.tool) || S.tool === 'pick' || S.tool === 'select') S.tool = 'one';

/* ---------- the camera: it always glides softly to where it should be (goal) ---------- */
const cam = A.cam = { yaw: .72, pitch: .5, dist: 90, t: [32, 20, 32] }, goal = A.goal = { yaw: .72, pitch: .5, dist: 90, t: [32, 20, 32] }, spin = [0, 0];
let cur = null, raf = 0, last = 0, clock = 0, quality = 1, slow = 0, lastTouch = 0, turning = false, moving = false, lost = false; A.idle = false;
const stats = A.stats = { cpu: 0, frames: 0 }, need = A.need = () => { if (!raf && !lost && !document.hidden) { if (!last) last = performance.now(); raf = requestAnimationFrame(frame); } };
const eyeOf = A.eyeOf = c => { const p = Math.cos(c.pitch); return [c.t[0] + c.dist * p * Math.sin(c.yaw), c.t[1] + c.dist * Math.sin(c.pitch), c.t[2] + c.dist * p * Math.cos(c.yaw)]; };
const limit = () => { goal.pitch = Math.max(A.world && A.world.floor ? .04 : -.9, Math.min(1.553, goal.pitch)); goal.dist = Math.max(FEEL.near, Math.min(FEEL.far, goal.dist)); const w = A.world; if (w) goal.t = goal.t.map((v, i) => Math.max(-20, Math.min([w.W, w.H, w.D][i] + 20, v))); };
/* how much of the picture is covered by keys at the bottom: the middle of the view moves up a little. (A.box = the frame of the camera: then the build belongs in there) */
const lift = () => { if (A.box) return Math.max(-.5, Math.min(.6, 1 - 2 * A.box.y / Math.max(1, stage.clientHeight))); const s = stage.getBoundingClientRect(), phone = innerWidth < 761 && innerHeight > 520, l = $('start').classList.contains('show') ? [phone && $('start').querySelector('.card')] : ui.classList.contains('off') || A.walk || A.fov || A.flat ? [] : [phone && ui.querySelector('.tools'), $('bar'), A.hook && $('opts').firstElementChild]; let top = s.bottom; for (const e of l) if (e) { const r = e.getBoundingClientRect(); if (r.height && r.top > s.top + s.height * .3) top = Math.min(top, r.top); } return Math.max(0, Math.min(.5, (s.bottom - top - 24) / s.height)); };
let up0 = 0;   // where the middle is right now (it glides there)
const fit = A.fit = (snap, b = A.world.bounds()) => {
  const w = A.world, keysOn = !ui.classList.contains('off'), big = innerWidth > 760, q = Y.frame(b || [w.W * .3, 0, w.D * .3, w.W * .7, 5, w.D * .7], goal.yaw, goal.pitch, FEEL.fov, stage.clientWidth / Math.max(1, stage.clientHeight), A.box ? .88 * A.box.w / stage.clientWidth : !big ? .97 : keysOn ? .8 : .9, A.box ? .85 * A.box.h / stage.clientHeight : (1 - lift()) * (big ? .92 : .8)); goal.t = q.t; goal.dist = Math.max(8, q.dist); limit(); if (snap) { Object.assign(cam, goal, { t: goal.t.slice() }); up0 = lift(); } need();
};
const near = (a, b) => a + Math.round((b - a) / (Math.PI * 2)) * Math.PI * 2;   // the same angle, as few turns away as possible

function frame(now) {
  raf = 0; if (lost || document.hidden) return; const real = now - last, dt = Math.min(.05, Math.max(.001, real / 1000)), t0 = performance.now(); last = now; let go = false; const w = A.world, sc = A.scene; if (!w) return;
  if (A.walk) go = A.walk.step(dt) || go;
  else {
    if (!turning && Math.abs(spin[0]) + Math.abs(spin[1]) > .01) { goal.yaw += spin[0] * dt; goal.pitch += spin[1] * dt; const f = Math.exp(-dt * FEEL.coast); spin[0] *= f; spin[1] *= f; limit(); go = true; }
    if (A.idle && !calm()) { goal.yaw += dt * .13; go = true; }
    const k = calm() ? 1 : 1 - Math.exp(-dt * FEEL.ease), L = lift() - up0; let d = Math.abs(L); up0 += L * k; for (const q of ['yaw', 'pitch', 'dist']) { const e = goal[q] - cam[q]; cam[q] += e * k; d += Math.abs(e) / (q === 'dist' ? goal.dist : 1); } cam.t = cam.t.map((v, i) => { const e = goal.t[i] - v; d += Math.abs(e) / goal.dist; return v + e * k; }); if (d > .0004) go = true; else { Object.assign(cam, goal, { t: goal.t.slice() }); }
  }
  w.update(); const left = sc.refresh(Math.max(w.big ? 7 : 14, Math.min(90, real * .45)), cur && cur.eye); if (left) go = true; else w.big = false;
  if (fx.length) go = true; if (!calm() && now - lastTouch < 120000 && (A.flow || A.alive && A.alive())) go = true; if (go) clock += dt; if (A.tick && A.tick(dt)) go = true;
  /* a slow graphics card gets a smaller picture while something moves, and the full one as soon as it stands still */
  if (go && moving && !left) { slow = real > 27 ? slow + 1 : real < 18 ? Math.max(0, slow - .25) : slow; if (slow > 14 && quality > .5) { quality *= .82; slow = 0; } } const full = !go; moving = go;
  draw(full ? 1 : quality, dt); stats.cpu = performance.now() - t0; stats.frames++; if (go) need(); else last = 0;
}
function camera(w, h, o = {}) { if (A.walk) return Y.camera(A.walk.eye, A.walk.yaw, A.walk.pitch, A.walk.fov, w / h, { near: .08 }); const fov = A.fov || FEEL.fov, tan = a => Math.tan(a * Math.PI / 360), d = cam.dist * tan(FEEL.fov) / tan(fov); return Y.camera(eyeOf({ ...cam, dist: d }), cam.yaw, cam.pitch, fov, w / h, { up: up0, near: Math.max(.3, d * .015), flat: A.flat ? cam.dist * tan(FEEL.fov) : 0, ...o }); }
A.camera = camera; A.light = h => { const L = Y.light(h ?? A.world.meta.hour ?? 10.5); return A.mood ? A.mood(L) : L; }; A.touch = () => { lastTouch = performance.now(); need(); };
function draw(q, dt) {
  const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; const dpr = Math.min(2, devicePixelRatio || 1) * q; A.view.size(Math.max(2, Math.round(w * dpr)), Math.max(2, Math.round(h * dpr))); cur = A.cur = camera(w, h);
  const lines = [], ghosts = [], solid = board(A.world); for (const f of A.more) f(lines, solid, dt); overlay(lines, ghosts, dt); A.view.draw(A.cutout || A.scene, cur, A.light(), { time: clock, solid, bare: A.bare, lines, ghosts, fog: fogOf() });
  if (!A.walk) $('cube').firstElementChild.style.transform = `rotateX(${-cam.pitch}rad) rotateY(${-cam.yaw}rad)`;
}
const fogOf = A.fogOf = () => { const n = Math.max(A.world.W, A.world.D); return A.walk ? [n * .5, n * 1.9, .6] : [cam.dist + n * .5, cam.dist + n * 2.6, .5]; };
/* the board under the build: a plate with a darker edge, like the keys on this site */
const board = A.board = w => { if (!w.floor || A.bare) return []; const c = w.floor === Y.PLATE ? [.8, .85, .94] : Y.sample[w.floor].map(v => v * .82 + .03), d = c.map(v => v * .72); return [-.7, -1.2, -.7, w.W + 1.4, 1.18, w.D + 1.4, ...c, 1, 1, -.7, -2, -.7, w.W + 1.4, .8, w.D + 1.4, ...d, 1, 1]; };

/* ---------- little effects, and lines around things ---------- */
const fx = A.fx = [];
const cube = (l, x, y, z, w, h, d, c, a, lit = 0) => l.push(x, y, z, w, h, d, c[0], c[1], c[2], a, lit);
const wire = A.wire = (l, a, b, c, col, al, k = 1) => { const t = Math.max(.018, (A.walk ? 6 : cam.dist) * .0017) * k, [x0, y0, z0] = a, [x1, y1, z1] = b; for (const y of [y0, y1]) for (const z of [z0, z1]) cube(l, x0 - t, y - t, z - t, x1 - x0 + 2 * t, 2 * t, 2 * t, col, al); for (const x of [x0, x1]) for (const z of [z0, z1]) cube(l, x - t, y0 + t, z - t, 2 * t, y1 - y0 - 2 * t, 2 * t, col, al); for (const x of [x0, x1]) for (const y of [y0, y1]) cube(l, x - t, y - t, z0 + t, 2 * t, 2 * t, z1 - z0 - 2 * t, col, al); };
const popAt = (x, y, z) => { if (calm()) return; fx.push({ t: 0, d: .24, f(l, k) { const s = 1.03 + .3 * k, o = (s - 1) / 2; cube(l, x - o, y - o, z - o, s, s, s, [1, 1, 1], (1 - k) * .42); } }); };
const burst = (x, y, z, c, n = 9) => { if (calm()) return; for (let i = 0; i < n && fx.length < 160; i++) { const p = [x + .2 + Math.random() * .6, y + .2 + Math.random() * .6, z + .2 + Math.random() * .6], v = [(Math.random() - .5) * 5, 2 + Math.random() * 3.500, (Math.random() - .5) * 5], s = .1 + Math.random() * .16; fx.push({ t: 0, d: .45 + Math.random() * .25, f(l, k, dt) { v[1] -= 17 * dt; for (let j = 0; j < 3; j++) p[j] += v[j] * dt; const q = s * (1 - k * .7); cube(l, p[0], p[1], p[2], q, q, q, c, 1, 1); } }); } };
A.burst = burst; A.popAt = popAt;
const WHITE = [1, 1, 1], RED = [1, .2, .3], DARK = [.05, .08, .2], BLUE = [.2, .45, 1];
let hover = null, stroke = null, kc = null;   // what the mouse points at · what a finger is drawing · the keyboard's cursor
A.setHover = h => { hover = h; };
/* a small world with one block (or a stamp) in it, to show it before it's there */
const ghostOf = (w, h, d, f, old) => { if (old) old.free(); const g = new Y.World(w, h, d, 0); f(g); g.update(); const s = new Y.Scene(A.view, g); s.refresh(); return s; };
let one = null, oneV = -1; const oneGhost = v => { if (oneV !== v) { one = ghostOf(3, 3, 3, g => g.set(1, 1, 1, v), one); oneV = v; } return one; };
A.ghostOf = ghostOf;
function overlay(l, ghosts, dt) {
  for (let i = fx.length - 1; i >= 0; i--) { const e = fx[i]; e.t += dt; if (e.t >= e.d) fx.splice(i, 1); else e.f(l, e.t / e.d, dt); }
  if (A.hook && A.hook.draw) A.hook.draw(l, ghosts, clock); const w = A.world;
  if (S.mx && !A.hook) cube(l, (A.mid[0] + 1) / 2 - .02, 0, 0, .04, Math.min(w.H, 24), w.D, BLUE, .16); if (S.mz && !A.hook) cube(l, 0, 0, (A.mid[1] + 1) / 2 - .02, w.W, Math.min(w.H, 24), .04, BLUE, .16);
  if (A.sel) wire(l, A.sel.a, A.sel.b.map(v => v + 1), 0, WHITE, .95, 1.4), wire(l, A.sel.a, A.sel.b.map(v => v + 1), 0, BLUE, .9, .8);
  if (A.stamp && A.stamp.at) { ghosts.push({ scene: A.stamp.scene, at: A.stamp.at, alpha: .82 }); wire(l, A.stamp.at, A.stamp.at.map((v, i) => v + [A.stamp.w, A.stamp.h, A.stamp.d][i]), 0, WHITE, .9, .9); }
  if (stroke && stroke.cells) { const c = S.verb === 'remove' ? RED : Y.sample[mat()], a = S.verb === 'remove' ? .5 : .74; for (const [x, y, z] of stroke.cells.length > 6000 ? stroke.cells.slice(0, 6000) : stroke.cells) cube(l, x + .02, y + .02, z + .02, .96, .96, .96, c, a, 1); return; }
  if (kc) { wire(l, kc, kc.map(v => v + 1), 0, WHITE, 1, 1.5); wire(l, kc, kc.map(v => v + 1), 0, S.verb === 'remove' ? RED : BLUE, 1, .9); if (kc.from) wire(l, kc.from.map((v, i) => Math.min(v, kc[i])), kc.from.map((v, i) => Math.max(v, kc[i]) + 1), 0, BLUE, .8); return; }
  if (!hover || A.stamp || A.hook && !A.walk) return; const h = hover;
  if (S.verb === 'add' && !['pick', 'select'].includes(S.tool)) { if (!w.has(h.nx, h.ny, h.nz) || w.get(h.nx, h.ny, h.nz) && !wet(w.get(h.nx, h.ny, h.nz))) return; const v = valueAt(h); ghosts.push({ scene: oneGhost(v), at: [h.nx - 1, h.ny - 1, h.nz - 1], alpha: .62 }); wire(l, [h.nx, h.ny, h.nz], [h.nx + 1, h.ny + 1, h.nz + 1], 0, WHITE, .75, .7); }
  else if (!h.floor) wire(l, [h.x, h.y, h.z], [h.x + 1, h.y + 1, h.z + 1], 0, S.verb === 'remove' && S.tool !== 'pick' && S.tool !== 'select' ? RED : S.verb === 'paint' && S.tool !== 'pick' ? Y.sample[mat()] : WHITE, 1, 1.3);
}

/* ---------- sound: every kind of block has its own, and quick building climbs up a little tune ---------- */
const TUNE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 21, 19, 16, 14, 12, 9, 7, 4, 2]; let combo = 0, comboAt = 0;
const SND = { toy: [[440, .09, 'sine', .13], [880, .05, 'triangle', .035]], wood: [[330, .07, 'triangle', .14], [165, .04, 'square', .022]], stone: [[247, .06, 'triangle', .13], [123, .09, 'sine', .13]], metal: [[660, .16, 'triangle', .06], [990, .22, 'sine', .045]], glass: [[1046, .2, 'sine', .07], [1568, .14, 'sine', .03]], soft: [[220, .09, 'sine', .17]], leaf: [[294, .05, 'sine', .09], [440, .05, 'sine', .05]], water: [[392, .13, 'sine', .12]], lamp: [[698, .16, 'sine', .08], [1046, .2, 'sine', .04]] };
const sound = A.sound = (m, down) => { const now = performance.now(); combo = now - comboAt < 650 ? combo + 1 : 0; comboAt = now; const k = 2 ** (TUNE[combo % TUNE.length] / 12) * (down ? .7 : 1); (SND[MAT[m] && MAT[m].snd] || SND.toy).forEach(([f, s, t, v], i) => GS.tone(f * k, s, t, v, i * .012, down ? f * k * .55 : m === K.water ? f * k * 1.5 : undefined)); };

/* ---------- building ---------- */
const wet = v => !!(MAT[v & 255] && MAT[v & 255].liq), said = {}; const tell = A.tell = t => { if (performance.now() - (said[t] || -9e9) > 2500) { said[t] = performance.now(); GS.toast(t); } };
const rayOf = A.rayOf = (x, y) => { const r = canvas.getBoundingClientRect(); return cur.ray((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2); }, rayAt = A.rayAt = (x, y) => { if (!cur) return null; const q = rayOf(x, y); return A.world.ray(...q.o, ...q.d); };
const valueAt = A.valueAt = h => { const m = mat(); return m | Y.orient(S.form, m, h.d, h.inner ? 0 : h.p[1] - Math.floor(h.p[1] + 1e-6), cur.f[0], cur.f[2], S.turn) << 8; };
const repaint = (v, m) => m | (v >> 8 > 63 && !MAT[m].ax ? 0 : v & 0xFF00);
const mirrored = c => { const f = (i, t) => { if (!S[i ? 'mz' : 'mx']) return; c = c.concat(c.map(([x, y, z, v]) => [i ? x : A.mid[0] - x, y, i ? A.mid[1] - z : z, v ? v & 255 | t[v >> 8] << 8 : 0])); }; f(0, Y.FLIPX); f(1, Y.FLIPZ); return c; };
/* puts a list of cells [x, y, z, value] into the world. This is the only place where building happens */
const change = A.change = cells => { let n = 0; for (const [x, y, z, v] of mirrored(cells)) if (A.world.set(x, y, z, v)) { n++; if (v && wet(v)) A.flow = true; } if (n) { need(); A.changed(); } return n; };
A.changed = () => { $('undo').disabled = !A.world.done.length && !A.world.op; $('redo').disabled = !A.world.undone.length; if (A.on.change) A.on.change(); };
const act = A.act = (h, verb = S.verb) => {
  if (!h) return false; const w = A.world; let c;
  if (verb === 'add') { const { nx: x, ny: y, nz: z } = h; if (!w.has(x, y, z)) { tell(y >= w.H ? 'That’s as high as this world goes.' : 'This is the edge of your world.'); GS.sfx('error'); return false; } const o = w.get(x, y, z); if (o && !wet(o)) return false; c = [x, y, z, valueAt(h)]; }
  else if (h.floor) { if (verb === 'remove') tell('Tap a block to take it away.'); return false; } else c = [h.x, h.y, h.z, verb === 'remove' ? 0 : repaint(h.v, mat())];
  const old = w.get(...c); w.begin(); const n = change([c]); w.end(); if (!n) return false; A.changed();
  for (const [x, y, z, v] of mirrored([c])) { if (verb === 'remove') burst(x, y, z, Y.sample[old & 255]); else popAt(x, y, z); } sound(verb === 'remove' ? old & 255 : mat(), verb === 'remove'); GS.buzz(verb === 'remove' ? 12 : 8); done(verb); return true;
};
/* a cell on a flat side, under the finger: for drawing and for shapes */
const onPlane = (s, x, y) => {
  const r = canvas.getBoundingClientRect(), q = cur.ray((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), a = s.d >> 1, k = q.d[a]; let t = Math.abs(k) < 1e-6 ? 1e6 : (s.at - q.o[a]) / k; if (t < 0) t = 400; const w = A.world, lim = [w.W, w.H, w.D];
  return [0, 1, 2].map(i => i === a ? s.a[a] : Math.max(0, Math.min(lim[i] - 1, Math.floor(q.o[i] + q.d[i] * t))));
};
const between = (a, b) => { const n = Math.max(1, ...a.map((v, i) => Math.abs(b[i] - v))), o = []; for (let k = 0; k <= n; k++) o.push(a.map((v, i) => Math.round(v + (b[i] - v) * k / n))); return o; };
/* the cells of a shape from corner a to corner b on a side. It grows away from that side when you add, and into it when you remove or paint */
const shapeCells = (kind, a, b, d, h, add) => {
  const ax = d >> 1, [u, v] = [[2, 1], [0, 2], [0, 1]][ax], s = (d & 1 ? -1 : 1) * (add ? 1 : -1), w = A.world, out = [], put = (p, q, k, sh) => { const c = [0, 0, 0]; c[u] = p; c[v] = q; c[ax] = a[ax] + k * s; if (w.has(...c)) out.push(sh === undefined ? c : [...c, sh]); }, u0 = Math.min(a[u], b[u]), u1 = Math.max(a[u], b[u]), v0 = Math.min(a[v], b[v]), v1 = Math.max(a[v], b[v]), r = Math.hypot(b[u] - a[u], b[v] - a[v]);
  if (kind === 'line') for (const c of between(a, b)) for (let k = 0; k < h; k++) put(c[u], c[v], k);
  if (kind === 'box') for (let k = 0; k < h; k++) for (let q = v0; q <= v1; q++) for (let p = u0; p <= u1; p++) if (!S.hollow || p === u0 || p === u1 || q === v0 || q === v1) put(p, q, k);
  if (kind === 'tower') { const R = Math.round(r) + .4; for (let k = 0; k < h; k++) for (let q = -Math.ceil(R); q <= R; q++) for (let p = -Math.ceil(R); p <= R; p++) { const e = Math.hypot(p, q); if (e <= R && (!S.hollow || e > R - 1.05)) put(a[u] + p, a[v] + q, k); } }
  if (kind === 'ball') { const R = Math.round(r) + .35, m = S.half ? 0 : Math.round(r); for (let k = S.half ? 0 : -Math.ceil(R); k <= R; k++) for (let q = -Math.ceil(R); q <= R; q++) for (let p = -Math.ceil(R); p <= R; p++) { const e = Math.hypot(p, q, k); if (e <= R && (!S.hollow || e > R - 1.1)) put(a[u] + p, a[v] + q, k + m); } }
  if (kind === 'roof') { const y = d === 2 ? a[1] : Math.min(a[1], b[1]), x0 = Math.min(a[0], b[0]), z0 = Math.min(a[2], b[2]); for (const [x, Yy, z, sh] of Y.roofCells(x0, y, z0, Math.abs(a[0] - b[0]) + 1, Math.abs(a[2] - b[2]) + 1, S.two, S.hollow)) if (w.has(x, Yy, z)) out.push([x, Yy, z, sh]); }
  return out;
};
const paintCells = (cells, v, verb = S.verb) => { const w = A.world, m = mat(); return cells.map(([x, y, z, sh]) => { const o = w.get(x, y, z); if (verb === 'add') return o && !wet(o) ? null : [x, y, z, sh === undefined ? v : m | sh << 8]; if (!o) return null; return [x, y, z, verb === 'remove' ? 0 : repaint(o, m)]; }).filter(Boolean); };
const isShape = t => ['line', 'box', 'ball', 'tower', 'roof'].includes(t);
A.last = null;   // the shape you made last: its height and form can still be changed with the keys above the blocks
const makeShape = L => { const w = A.world; w.begin(); const n = change(paintCells(shapeCells(L.kind, L.a, L.b, L.d, S.h, L.verb === 'add'), L.v, L.verb)); const step = w.end(); A.changed(); L.step = step; return n; };
const redoShape = () => { const L = A.last, w = A.world; if (!L || !L.step || w.done[w.done.length - 1] !== L.step) { need(); return; } w.undo(); w.undone.pop(); makeShape(L); need(); };
const finishShape = s => { const L = A.last = { kind: S.tool, a: s.a, b: s.b, d: s.d, v: s.v, verb: S.verb }; const n = makeShape(L); if (n) { sound(S.verb === 'remove' ? s.old & 255 || mat() : mat(), S.verb === 'remove'); GS.buzz(15); GS.say(n + (n === 1 ? ' block' : ' blocks')); done(S.verb); } options(); };
/* fill: everything that belongs together. Adding puts a new layer on the whole side you tapped */
const fillFrom = h => {
  const w = A.world, seen = new Set(), out = [], q = [], N = NORMALS[h.d], verb = S.verb, ax = h.d >> 1;
  if (verb === 'add') { const v = valueAt(h), ok = (x, y, z) => (h.floor ? w.has(x, 0, z) : w.has(x, y, z) && w.get(x, y, z) === h.v) && (o => !o || wet(o))(w.get(x + N[0], y + N[1], z + N[2])) && w.has(x + N[0], y + N[1], z + N[2]); q.push([h.x, h.y, h.z]); while (q.length && out.length < 20000) { const [x, y, z] = q.pop(), k = x + (z + y * 200) * 200; if (seen.has(k) || !ok(x, y, z)) continue; seen.add(k); out.push([x + N[0], y + N[1], z + N[2], v]); for (let a = 0; a < 3; a++) if (a !== ax) for (const s of [1, -1]) { const c = [x, y, z]; c[a] += s; q.push(c); } } return out; }
  if (h.floor) return []; const m = h.v & 255; q.push([h.x, h.y, h.z]); while (q.length && out.length < 60000) { const [x, y, z] = q.pop(), k = x + (z + y * 200) * 200; if (seen.has(k) || !w.has(x, y, z)) continue; const o = w.get(x, y, z); if (!o || (o & 255) !== m) continue; seen.add(k); out.push([x, y, z, verb === 'remove' ? 0 : repaint(o, mat())]); for (let a = 0; a < 3; a++) for (const s of [1, -1]) { const c = [x, y, z]; c[a] += s; q.push(c); } } return out;
};
const pick = (h, back = true) => { if (!h || h.floor) return; const m = h.v & 255; if (!MAT[m].group) return; const i = S.slots.indexOf(m); if (i >= 0) S.slot = i; else S.slots[S.slot] = m; GS.sfx('click'); GS.say(MAT[m].name); if (back && S.tool === 'pick') setTool(A.before || 'one'); bar(); keep(); };

/* ---------- a part of the build: select, copy, move, turn ---------- */
const inSel = f => { const { a, b } = A.sel; for (let y = a[1]; y <= b[1]; y++) for (let z = a[2]; z <= b[2]; z++) for (let x = a[0]; x <= b[0]; x++) f(x, y, z); };
const grab = () => { const { a, b } = A.sel, s = { w: b[0] - a[0] + 1, h: b[1] - a[1] + 1, d: b[2] - a[2] + 1 }; s.cells = new Uint16Array(s.w * s.h * s.d); inSel((x, y, z) => { s.cells[x - a[0] + (z - a[2] + (y - a[1]) * s.d) * s.w] = A.world.get(x, y, z); }); return s.cells.some(v => v) ? s : null; };
const useStamp = A.useStamp = (s, at) => { if (A.stamp && A.stamp.scene) A.stamp.scene.free(); A.stamp = s; if (s) { s.scene = ghostOf(s.w, s.h, s.d, g => { for (let i = 0; i < s.cells.length; i++) if (s.cells[i]) g.set(i % s.w, i / (s.w * s.d) | 0, (i / s.w | 0) % s.d, s.cells[i]); }); s.at = at || s.at || null; if (!s.at) { const w = A.world, c = cur ? w.ray(cur.eye[0], cur.eye[1], cur.eye[2], ...cur.f) : null; stampTo(c || { nx: w.W >> 1, ny: 0, nz: w.D >> 1, d: 2 }); } A.sel = null; hover = null; } options(); need(); };
const stampTo = h => { const s = A.stamp, w = A.world; if (!h || !s) return; const x = h.d === 0 ? h.nx : h.d === 1 ? h.nx - s.w + 1 : h.nx - (s.w >> 1), z = h.d === 4 ? h.nz : h.d === 5 ? h.nz - s.d + 1 : h.nz - (s.d >> 1), y = h.d === 3 ? h.ny - s.h + 1 : h.ny; s.at = [Math.max(0, Math.min(w.W - s.w, x)), Math.max(0, Math.min(w.H - s.h, y)), Math.max(0, Math.min(w.D - s.d, z))]; need(); };
const remake = (s, W, D, f, t) => { const c = new Uint16Array(s.cells.length); for (let i = 0; i < c.length; i++) { const v = s.cells[i]; if (!v) continue; const x = i % s.w, y = i / (s.w * s.d) | 0, z = (i / s.w | 0) % s.d, [a, b] = f(x, z); c[a + (b + y * D) * W] = v & 255 | t[v >> 8] << 8; } return { ...s, w: W, d: D, cells: c, scene: s.scene }; };
const turnStamp = () => { const s = A.stamp, n = remake(s, s.d, s.w, (x, z) => [s.d - 1 - z, x], Y.TURN); useStamp(n, s.at && s.at.map((v, i) => i === 1 ? v : Math.max(0, v + (i ? (s.d - s.w) >> 1 : (s.w - s.d) >> 1)))); GS.sfx('click'); };
const flipStamp = () => { const s = A.stamp; useStamp(remake(s, s.w, s.d, (x, z) => [s.w - 1 - x, z], Y.FLIPX), s.at); GS.sfx('click'); };
const putStamp = A.putStamp = () => { const s = A.stamp, w = A.world; if (!s || !s.at) return; const c = []; for (let i = 0; i < s.cells.length; i++) if (s.cells[i]) c.push([s.at[0] + i % s.w, s.at[1] + (i / (s.w * s.d) | 0), s.at[2] + (i / s.w | 0) % s.d, s.cells[i]]); w.begin(); const n = change(c); w.end(); A.changed(); if (n) { GS.sfx('place'); GS.buzz(20); GS.say('Put down ' + n + ' blocks'); if (s.once) useStamp(null); } need(); };
const selDo = what => {
  const w = A.world; if (what === 'none') { A.sel = null; options(); need(); return; } const { a } = A.sel;
  if (what === 'copy' || what === 'move') { const s = grab(); if (!s) return tell('There are no blocks in there.'); if (what === 'move') { s.once = true; w.begin(); const c = []; inSel((x, y, z) => c.push([x, y, z, 0])); change(c); w.end(); } useStamp(s, a.slice()); GS.sfx('click'); GS.toast(what === 'copy' ? 'Copied. Tap where it should go.' : 'Tap where it should go.'); return; }
  const c = []; inSel((x, y, z) => { const o = w.get(x, y, z); if (o) c.push([x, y, z, what === 'delete' ? 0 : repaint(o, mat())]); }); w.begin(); const n = change(c); w.end(); A.changed(); if (n) sound(mat(), what === 'delete'); if (what === 'delete') { A.sel = null; options(); }
};
const selectFrom = s => { const w = A.world, lo = s.a.map((v, i) => Math.min(v, s.b[i])), hi = s.a.map((v, i) => Math.max(v, s.b[i])); if (s.d === 2) { let top = lo[1]; for (let y = lo[1]; y < w.H; y++) for (let z = lo[2]; z <= hi[2]; z++) for (let x = lo[0]; x <= hi[0]; x++) if (w.get(x, y, z)) top = y; hi[1] = top; } A.sel = { a: lo, b: hi }; };

/* ---------- fingers and mouse ----------
   Tap = do it. Dragging turns the view, or draws when a drawing tool is on and you start on a block. Two fingers: move, zoom, twist. Right mouse button: turn, or a quick "take away" */
const P = new Map(); let g = null;   // the fingers that are down, and what they're doing
const start = (kind, e, o = {}) => { g = { kind, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), trail: [], ...o }; };
const turnBy = A.turnBy = (dx, dy) => { goal.yaw -= dx * FEEL.turn; goal.pitch += dy * FEEL.turn; limit(); need(); };
const slide = A.slide = (dx, dy) => { const k = 2 * goal.dist * Math.tan(FEEL.fov * Math.PI / 360) / Math.min(stage.clientHeight, stage.clientWidth); goal.t = goal.t.map((v, i) => v - cur.r[i] * dx * k + cur.u[i] * dy * k); limit(); need(); };
const zoom = A.zoom = (f, x, y) => { const h = x === undefined ? null : rayAt(x, y), nd = Math.max(FEEL.near, Math.min(FEEL.far, goal.dist * f)); f = nd / goal.dist; let p = h && h.p; if (!p && x !== undefined) { const r = canvas.getBoundingClientRect(), q = cur.ray((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), k = goal.dist / Math.max(.2, q.d[0] * cur.f[0] + q.d[1] * cur.f[1] + q.d[2] * cur.f[2]); p = q.o.map((v, i) => v + q.d[i] * k); } if (p) goal.t = goal.t.map((v, i) => v + (p[i] - v) * (1 - f)); goal.dist = nd; limit(); need(); };
const begin = (tool, h, e) => {   // a drawing tool starts on a block
  const add = S.verb === 'add' && tool !== 'select', a = add ? [h.nx, h.ny, h.nz] : tool === 'select' && h.floor ? [h.nx, h.ny, h.nz] : [h.x, h.y, h.z]; if (!A.world.has(...a)) return false; const ax = h.d >> 1;
  stroke = { tool, d: h.d, a, b: a.slice(), at: h.inner ? h.p[ax] : (h.d & 1 ? (h.floor ? 0 : [h.x, h.y, h.z][ax]) : [h.x, h.y, h.z][ax] + 1), v: valueAt(h), old: h.v, last: null, n: 0 }; hover = null; kc = null;
  if (tool === 'draw') A.world.begin(); strokeTo(e.clientX, e.clientY); return true;
};
const strokeTo = (x, y) => {
  const s = stroke, w = A.world; if (!s) return;
  if (s.tool === 'draw') {
    let path; if (S.verb === 'paint') { const h = rayAt(x, y); path = []; if (s.sx !== undefined) { const n = Math.ceil(Math.hypot(x - s.sx, y - s.sy) / 7); for (let i = 1; i < n; i++) { const q = rayAt(s.sx + (x - s.sx) * i / n, s.sy + (y - s.sy) * i / n); if (q && !q.floor) path.push([q.x, q.y, q.z]); } } if (h && !h.floor) path.push([h.x, h.y, h.z]); s.sx = x; s.sy = y; } else { const c = onPlane(s, x, y); path = between(s.last || c, c); s.last = c; }
    const c = paintCells(path, s.v), k = change(c); if (k) { s.n += k; const p = c[c.length - 1]; if (p) S.verb === 'remove' ? burst(p[0], p[1], p[2], Y.sample[s.old & 255], 4) : popAt(p[0], p[1], p[2]); sound(S.verb === 'remove' ? s.old & 255 : mat(), S.verb === 'remove'); GS.buzz(6); } return;
  }
  s.b = onPlane(s, x, y); const u = s.b.map((v, i) => Math.abs(v - s.a[i]) + 1), b = $('big');
  if (s.tool === 'select') { selectFrom(s); } else s.cells = shapeCells(s.tool, s.a, s.b, s.d, S.h, S.verb === 'add').slice(0, 6001);
  const dims = u.filter((_, i) => i !== s.d >> 1), r = Math.round(Math.hypot(dims[0] - 1, dims[1] - 1)) * 2 + 1; b.textContent = s.tool === 'line' ? Math.max(...dims) + ' long' : s.tool === 'ball' || s.tool === 'tower' ? r + ' wide' : dims.join(' × '); b.hidden = false; const q = stage.getBoundingClientRect(); b.style.left = Math.min(q.width - 90, x - q.left) + 'px'; b.style.top = Math.min(q.height - 40, y - q.top) + 'px'; need();
};
const endStroke = ok => { const s = stroke; stroke = null; $('big').hidden = true; if (!s) return; if (s.tool === 'draw') { A.world.end(); A.changed(); if (!ok) A.world.undo(); else if (s.n) done(S.verb); } else if (ok) { if (s.tool === 'select') { options(); GS.sfx('click'); } else finishShape(s); } need(); };
const tap = A.tap = (h, x, y, verb) => {
  if (A.hook && A.hook.tap) return A.hook.tap(x, y, h); if (A.stamp) { const was = A.stamp.at && A.stamp.at.join(), pt = A.lastPointer; stampTo(h); if (h && (pt === 'mouse' || was === A.stamp.at.join())) putStamp(); return; } if (!h) { if (A.sel) selDo('none'); return; }
  const t = S.tool; if (t === 'pick') return pick(h); if (t === 'fill' && !verb) { const c = fillFrom(h); if (!c.length) return; A.world.begin(); const n = change(c); A.world.end(); A.changed(); if (n) { sound(S.verb === 'remove' ? h.v & 255 : mat(), S.verb === 'remove'); GS.buzz(15); GS.say(n + ' blocks'); done(S.verb); } return; }
  act(h, verb);
};
canvas.addEventListener('pointerdown', e => {
  if (A.walk) return; e.preventDefault(); canvas.focus({ preventScroll: true }); lastTouch = performance.now(); A.lastPointer = e.pointerType; if (A.idle) { A.idle = false; } try { canvas.setPointerCapture(e.pointerId); } catch (_) {} P.set(e.pointerId, { x: e.clientX, y: e.clientY }); spin[0] = spin[1] = 0; kc = null;
  if (!$('pop').hidden) { closePop(); g = null; if (P.size < 2) start('none', e); return; }
  if (P.size === 2) { if (stroke) endStroke(false); clearTimeout(g && g.hold); const [a, b] = [...P.values()]; g = { kind: 'two', d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; hover = null; need(); return; } if (P.size > 2) return;
  const h = rayAt(e.clientX, e.clientY), free = !A.stamp && !A.hook;
  if (e.button === 1 || e.button === 0 && e.shiftKey) return start('slide', e); if (e.button === 2) return start('right', e, { h });
  if (A.hook && A.hook.down && A.hook.down(e.clientX, e.clientY)) return start('hook', e);
  if (free && h && (S.tool === 'draw' || S.tool === 'select' || isShape(S.tool)) && begin(S.tool, h, e)) return start('stroke', e);
  start('maybe', e, { h }); if (e.pointerType !== 'mouse') { if (free) { hover = h; need(); } g.hold = free && h && S.tool === 'one' ? setTimeout(() => { if (g && g.kind === 'maybe') { hover = null; if (begin('draw', h, { clientX: g.x, clientY: g.y })) { g.kind = 'stroke'; GS.buzz(25); } } }, 360) : 0; }
});
canvas.addEventListener('pointermove', e => {
  if (A.walk) return; lastTouch = performance.now(); const p = P.get(e.pointerId);
  if (!p) { if (e.pointerType === 'mouse') { A.lastPointer = 'mouse'; mouse = [e.clientX, e.clientY]; if (!g) need(); } return; }
  p.x = e.clientX; p.y = e.clientY; if (!g) return;
  if (g.kind === 'two') { if (P.size < 2) return; const [a, b] = [...P.values()], d = Math.hypot(a.x - b.x, a.y - b.y), t = Math.atan2(b.y - a.y, b.x - a.x), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; slide(x - g.x, y - g.y); if (d > 10 && g.d > 10) zoom(g.d / d, x, y); let r = t - g.a; r -= Math.round(r / Math.PI / 2) * Math.PI * 2; if (Math.abs(r) < .5) { goal.yaw += r; limit(); } g = { kind: 'two', d, a: t, x, y }; done('turn'); return; }
  const dx = e.clientX - g.x, dy = e.clientY - g.y, far = Math.hypot(e.clientX - g.x0, e.clientY - g.y0) > (e.pointerType === 'mouse' ? 4 : 9);
  if (g.kind === 'maybe' && far) { clearTimeout(g.hold); g.kind = 'turn'; hover = null; } if (g.kind === 'right' && far) { g.kind = 'turn'; hover = null; }
  if (g.kind === 'turn') { turning = true; canvas.classList.add('turning'); turnBy(dx, dy); g.trail.push([performance.now(), dx, dy]); if (g.trail.length > 6) g.trail.shift(); done('turn'); } else if (g.kind === 'slide') slide(dx, dy); else if (g.kind === 'stroke') strokeTo(e.clientX, e.clientY); else if (g.kind === 'hook') A.hook && A.hook.down && A.hook.down(e.clientX, e.clientY); else if (g.kind === 'maybe' && e.pointerType !== 'mouse' && hover) hover = rayAt(e.clientX, e.clientY);
  g.x = e.clientX; g.y = e.clientY; need();
});
const up = (e, ok) => {
  if (!P.delete(e.pointerId) || !g) return; const k = g, fast = performance.now() - k.t < 700; clearTimeout(k.hold); canvas.classList.remove('turning');
  if (k.kind === 'two') { if (P.size === 1) { const p = [...P.values()][0]; g = { kind: 'turn', x: p.x, y: p.y, x0: p.x, y0: p.y, trail: [], t: 0 }; } else if (!P.size) g = null; turning = false; return; } if (P.size) return; g = null; turning = false;
  if (k.kind === 'turn' && ok && !calm()) { const now = performance.now(), T = k.trail, i = T.findIndex(t => now - t[0] < 130), l = i < 0 ? [] : T.slice(i); if (l.length) { const s = Math.max(16, now - (i ? T[i - 1][0] : Math.max(k.t, l[0][0] - 60))) / 1000; spin[0] = -l.reduce((a, t) => a + t[1], 0) * FEEL.turn / s; spin[1] = l.reduce((a, t) => a + t[2], 0) * FEEL.turn / s; } }
  if (k.kind === 'stroke') endStroke(ok); if (e.pointerType !== 'mouse') hover = null; if (ok && k.kind === 'maybe' && (fast || e.pointerType === 'mouse')) tap(rayAt(e.clientX, e.clientY), e.clientX, e.clientY); if (ok && k.kind === 'right') { if (A.stamp) useStamp(null); else if (!A.hook) tap(rayAt(e.clientX, e.clientY), e.clientX, e.clientY, 'remove'); } need();
};
canvas.addEventListener('pointerup', e => up(e, true)); canvas.addEventListener('pointercancel', e => up(e, false)); canvas.addEventListener('contextmenu', e => e.preventDefault());
let mouse = null; canvas.addEventListener('pointerleave', () => { mouse = null; hover = null; need(); });
A.tick = () => { if (mouse && !g && !A.walk && !A.idle) { const h = rayAt(mouse[0], mouse[1]); if (A.stamp) { if (h) stampTo(h); } else hover = h; if (A.hook && A.hook.over) A.hook.over(mouse[0], mouse[1]); } return false; };
canvas.addEventListener('wheel', e => { if (A.walk) return; e.preventDefault(); lastTouch = performance.now(); A.idle = false; zoom(Math.exp(Math.max(-120, Math.min(120, e.deltaY * (e.deltaMode ? 30 : 1))) * FEEL.wheel * (e.ctrlKey ? 4 : 1)), e.clientX, e.clientY); done('turn'); }, { passive: false });

/* the little cube at the top right */
{ const c = $('cube'); let d = null; c.addEventListener('pointerdown', e => { d = { x: e.clientX, y: e.clientY, far: 0, v: e.target.dataset && e.target.dataset.v }; try { c.setPointerCapture(e.pointerId); } catch (_) {} spin[0] = spin[1] = 0; A.idle = false; }); c.addEventListener('pointermove', e => { if (!d) return; const x = e.clientX - d.x, y = e.clientY - d.y; d.far += Math.abs(x) + Math.abs(y); d.x = e.clientX; d.y = e.clientY; if (d.far > 5) turnBy(x * 2, y * 2); }); c.addEventListener('pointerup', () => { if (d && d.far <= 5 && d.v) look(d.v); d = null; done('turn'); });
  c.addEventListener('keydown', e => { const k = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[e.key]; if (k) { e.preventDefault(); e.stopPropagation(); turnBy(...k); } }); const look = A.look = v => { if (v === 'top') goal.pitch = 1.553; else if (v === 'low') goal.pitch = -.9; else { goal.yaw = near(+v * Math.PI / 2, goal.yaw); goal.pitch = .12; } goal.yaw = near(goal.yaw, cam.yaw); limit(); need(); };
  const sides = c.firstElementChild.children, z = 'translateZ(19px)'; ['rotateX(90deg)', 'rotateY(0deg)', 'rotateY(90deg)', 'rotateY(180deg)', 'rotateY(-90deg)', 'rotateX(-90deg)'].forEach((r, i) => { sides[i].style.transform = r + ' ' + z; }); }

/* ---------- the keyboard: arrows move a cursor through the world, so everything works without a mouse ---------- */
const heading = () => { const a = Math.round(cam.yaw / (Math.PI / 2)), s = Math.round(Math.sin(a * Math.PI / 2)), c = Math.round(Math.cos(a * Math.PI / 2)); return { f: [-s, 0, -c], r: [c, 0, -s] }; };
const moveKc = d => { const w = A.world; if (!kc) { const h = w.ray(...cur.eye, ...cur.f), c = h ? [h.nx, h.ny, h.nz] : goal.t.map(Math.floor); kc = c.map((v, i) => Math.max(0, Math.min([w.W, w.H, w.D][i] - 1, v))); } else { const f = kc.from; kc = kc.map((v, i) => Math.max(0, Math.min([w.W, w.H, w.D][i] - 1, v + d[i]))); kc.from = f; } hover = null; goal.t = goal.t.map((v, i) => { const m = goal.dist * .28, e = kc[i] + .5 - v; return Math.abs(e) > m ? v + e - Math.sign(e) * m : v; }); const v = w.get(...kc); GS.say(`${v ? MAT[v & 255].name : 'Empty'}, ${kc[0] + 1}, ${kc[1] + 1}, ${kc[2] + 1}`); if (A.stamp) stampTo({ nx: kc[0], ny: kc[1], nz: kc[2], d: 2 }); need(); };
const kcDo = verb => {
  if (!kc) return moveKc([0, 0, 0]); if (A.stamp) return putStamp(); if (A.hook) return A.hook.key && A.hook.key(kc); const w = A.world, h = { x: kc[0], y: kc[1], z: kc[2], nx: kc[0], ny: kc[1], nz: kc[2], d: 2, p: kc.map(v => v + .01), v: w.get(...kc), floor: false }, t = S.tool;
  if (verb !== 'remove' && (isShape(t) || t === 'select')) { if (!kc.from) { kc.from = kc.slice(0, 3); GS.say('First corner. Go to the other corner and press Enter.'); tell('Now go to the other corner and press Enter.'); need(); return; } const s = { a: kc.from, b: kc.slice(0, 3), d: 2, v: valueAt(h), old: 0 }; kc.from = null; if (t === 'select') { A.sel = { a: s.a.map((v, i) => Math.min(v, s.b[i])), b: s.a.map((v, i) => Math.max(v, s.b[i])) }; options(); need(); } else { if (S.verb === 'add') S.h = Math.max(S.h, Math.abs(s.a[1] - s.b[1]) + 1); s.b[1] = s.a[1]; finishShape(s); } return; }
  if (t === 'pick') return h.v && pick(h); if (t === 'fill' && verb !== 'remove') { h.floor = false; if (S.verb === 'add') { h.y = kc[1] - 1; h.v = w.get(kc[0], kc[1] - 1, kc[2]); if (!h.v) h.floor = kc[1] === 0; } return tap(h); } if ((verb || S.verb) !== 'add' && !h.v) return; act(h, verb);
};
document.addEventListener('keydown', e => {
  if (!A.world || document.querySelector('dialog[open]') || $('start').classList.contains('show') || e.target.closest('input, textarea, select, dialog')) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, mod = e.ctrlKey || e.metaKey, onKey = e.target.closest('button, a') && e.target !== canvas; lastTouch = performance.now(); A.idle = false;
  if (A.walk) return A.walk.key(e, true); if (mod) { if (k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); } else if (k === 'y') { e.preventDefault(); redo(); } else if (k === 'c' && A.sel) { e.preventDefault(); selDo('copy'); } else if (k === 'x' && A.sel) { e.preventDefault(); selDo('move'); } else if (k === 's' && A.on.save) { e.preventDefault(); A.on.save(true); } return; } if (e.altKey) return;
  const H = heading(), mv = { ArrowUp: H.f, ArrowDown: H.f.map(v => -v), ArrowLeft: H.r.map(v => -v), ArrowRight: H.r, PageUp: [0, 1, 0], PageDown: [0, -1, 0] }[e.key];
  if (mv && !(onKey && e.target.id === 'cube')) { e.preventDefault(); if (e.shiftKey) { turnBy(e.key === 'ArrowLeft' ? 60 : e.key === 'ArrowRight' ? -60 : 0, e.key === 'ArrowUp' ? 45 : e.key === 'ArrowDown' ? -45 : 0); return; } if (onKey) canvas.focus(); moveKc(mv); return; }
  if ((k === ' ' || k === 'Enter') && !onKey) { e.preventDefault(); kcDo(); return; } if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); A.sel ? selDo('delete') : kcDo('remove'); return; }
  if (k === 'Escape') { if (!$('pop').hidden) closePop(true); else if (A.stamp) useStamp(null); else if (A.sel) selDo('none'); else if (kc) { kc = null; need(); } else if (A.hook && A.hook.stop) A.hook.stop(); return; }
  const f = { w: () => slide(0, 60), s: () => slide(0, -60), a: () => slide(60, 0), d: () => slide(-60, 0), q: () => turnBy(-70, 0), e: () => turnBy(70, 0), '+': () => zoom(.86), '=': () => zoom(.86), '-': () => zoom(1.16), f: () => fit(), z: undo, y: redo, r: () => A.stamp ? turnStamp() : turnBlock(), x: () => setVerb(S.verb === 'remove' ? 'add' : 'remove'), c: () => setVerb(S.verb === 'paint' ? 'add' : 'paint'), i: () => mouse && hover ? pick(hover) : kc && pick({ v: A.world.get(...kc) }), m: () => openPop('blocks'), t: () => openPop('tools'), b: () => openPop('forms'), l: () => openPop('layers'), n: () => { A.setHour(A.light().night > .5 ? 10.5 : 21.5); }, h: () => A.on.help && A.on.help(), '?': () => A.on.help && A.on.help(), g: () => A.on.walk && A.on.walk(), p: () => A.on.photo && A.on.photo() }[k];
  if (f) { e.preventDefault(); f(); } else if (k >= '1' && k <= '9') { S.slot = +k - 1; GS.say(MAT[mat()].name); bar(); keep(); need(); }
});
document.addEventListener('keyup', e => { if (A.walk) A.walk.key(e, false); });

/* ---------- the keys on the screen ---------- */
const icon = A.icon = (v, px = 38) => { const c = document.createElement('canvas'), s = Math.min(2, devicePixelRatio || 1) * px; c.width = c.height = Math.round(s); Y.icon(c.getContext('2d'), v, s / 2, s / 2, s * .49); return c; };
const formIcon = (f, m) => { const F = Y.FORMS.find(x => x[0] === f); return icon((MAT[m] ? m : K.red) | F[2] << 8); };
const undo = () => { const s = A.world.undo(); if (!s) { tell('Nothing to undo.'); return; } GS.sfx('click'); A.last = null; options(); A.changed(); need(); }, redo = () => { if (!A.world.redo()) return; GS.sfx('click'); A.changed(); need(); };
A.undo = undo; A.redo = redo; const setVerb = A.setVerb = v => { S.verb = v; if (S.tool === 'pick' || S.tool === 'select') setTool('one'); tools(); keep(); GS.say(VERBS.find(x => x[0] === v)[1]); need(); };
const setTool = A.setTool = t => { if (t === 'pick' && S.tool !== 'pick') A.before = S.tool === 'select' ? 'one' : S.tool; if (t !== 'select') A.sel = null; S.tool = t; A.last = null; if (kc) kc.from = null; tools(); options(); keep(); need(); };
const turnBlock = () => { S.turn = (S.turn + 1) % 24; GS.sfx('click'); keep(); need(); if (S.form === 'block' && !MAT[mat()].ax) tell('This block looks the same from all sides. Try another shape.'); };
const button = (id, name, html, on, f, cls = 'k two') => el('button', { cls: cls + (on ? ' on' : ''), 'aria-label': name, title: name, 'aria-pressed': on ? 'true' : 'false', html, onclick: () => { GS.sfx('click'); f(); }, 'data-id': id });
function tools() {
  $('verbs').replaceChildren(...VERBS.map(([v, n]) => { const b = button(v, n, svg(v) + `<small>${n}</small>`, S.verb === v && S.tool !== 'pick' && S.tool !== 'select', () => setVerb(v)); b.classList.add(v); return b; }));
  $('all').replaceChildren(...TOOLS.map(([t, n, d]) => { const b = button(t, d, svg(t) + `<small>${n}</small>`, S.tool === t, () => setTool(t)); return b; }), Object.assign(button('mirror', 'Mirror: build both sides at once', svg('mirror') + '<small>Mirror</small>', S.mx || S.mz, () => { S.mx || S.mz ? (S.mx = S.mz = false) : (S.mx = true); if (S.mx) GS.toast('Mirror is on: the other side builds itself.'); tools(); options(); keep(); need(); })));
  const T = TOOLS.find(t => t[0] === S.tool), t = button('tool', 'Tool: ' + T[2], svg(S.tool) + `<small>${T[1]}</small>`, S.tool !== 'one', () => togglePop('tools')), f = button('form', 'Shape', '', false, () => togglePop('forms')); const fi = formIcon(S.form, mat()); fi.style.cssText = 'width:24px;height:24px'; f.append(fi, el('small', { text: 'Shape' })); f.classList.remove('on'); const r = button('turn', 'Turn the block', '<span>↻</span><small>Turn</small>', false, turnBlock); r.hidden = S.form === 'block' && !MAT[mat()].ax; $('small').replaceChildren(t, f, r);
}
function bar() {
  const n = innerWidth < 761 || innerHeight < 521 ? 6 : 9; if (S.slot >= n) { const m = mat(); S.slot = n - 1; S.slots[S.slot] = m; } const f = button('form', 'Shape: ' + Y.FORMS.find(x => x[0] === S.form)[1], '', false, () => togglePop('forms'), 'k slot big-only'); f.append(formIcon(S.form, mat())); const r = button('turn', 'Turn the block (R)', '↻', false, turnBlock, 'k slot big-only'); r.disabled = S.form === 'block' && !MAT[mat()].ax;
  $('bar').replaceChildren(f, r, el('span', { cls: 'line big-only' }), ...S.slots.slice(0, n).map((m, i) => { const b = el('button', { cls: 'k slot' + (i === S.slot ? ' on' : ''), title: MAT[m].name, 'aria-label': MAT[m].name, 'aria-pressed': i === S.slot, onclick: () => { if (S.slot === i) { togglePop('blocks'); return; } S.slot = i; sound(m); bar(); keep(); need(); } }, el('i', { text: i + 1 }), icon(m)); return b; }), el('span', { cls: 'line big-only' }), el('button', { cls: 'k slot', 'aria-label': 'All blocks', title: 'All blocks (M)', html: svg('cells'), 'aria-expanded': 'false', id: 'blocks', onclick: () => { GS.sfx('click'); togglePop('blocks'); } })); if (A.scene) tools();
}
A.bar = bar;
const stepper = (name, get, set, lo, hi) => { const n = el('span', { cls: 'n', text: get() }), go = d => () => { const v = Math.max(lo, Math.min(hi, get() + d)); if (v !== get()) { set(v); n.textContent = v; GS.sfx('click'); } }; return [el('b', { text: name }), el('button', { cls: 'k', 'aria-label': 'Less ' + name.toLowerCase(), text: '−', onclick: go(-1) }), n, el('button', { cls: 'k', 'aria-label': 'More ' + name.toLowerCase(), text: '+', onclick: go(1) })]; };
const flag = (name, on, f) => el('button', { cls: 'k' + (on ? ' on' : ''), 'aria-pressed': on, text: name, onclick: () => { GS.sfx('click'); f(); options(); keep(); } });
/* the keys that belong to the tool you're using, right above the blocks */
function options() {
  const t = S.tool, o = $('opts'), T = (...k) => o.replaceChildren(el('div', { cls: 'tray' }, ...k)); if (A.hook) { o.replaceChildren(...(A.hook.options ? [A.hook.options()] : [])); return; }
  if (A.stamp) return T(el('button', { cls: 'k on', text: '✓ Put it here', onclick: putStamp }), el('button', { cls: 'k', text: '↻ Turn', onclick: turnStamp }), el('button', { cls: 'k', text: '⇄ Flip', onclick: flipStamp }), el('button', { cls: 'k', text: '✕ Done', onclick: () => useStamp(null) }));
  if (A.sel) { const s = A.sel; return T(el('b', { text: s.a.map((v, i) => s.b[i] - v + 1).join(' × ') }), ...[['copy', 'Copy'], ['move', 'Move'], ['paint', 'Paint'], ['delete', '🗑 Delete']].map(([k, n]) => el('button', { cls: 'k', text: n, onclick: () => selDo(k) })), ...stepper('Height', () => s.b[1] - s.a[1] + 1, v => { s.b[1] = s.a[1] + v - 1; need(); }, 1, A.world.H - s.a[1]), el('button', { cls: 'k', 'aria-label': 'Nothing selected', text: '✕', onclick: () => selDo('none') })); }
  const k = []; if (['line', 'box', 'tower'].includes(t)) k.push(...stepper(S.verb === 'add' ? 'Height' : 'Depth', () => S.h, v => { S.h = v; redoShape(); keep(); }, 1, 48)); if (['box', 'tower'].includes(t)) k.push(flag('Only walls', S.hollow, () => { S.hollow = !S.hollow; redoShape(); })); if (t === 'ball') k.push(flag('Half', S.half, () => { S.half = !S.half; redoShape(); }), flag('Hollow', S.hollow, () => { S.hollow = !S.hollow; redoShape(); })); if (t === 'roof') k.push(flag('All sides', !S.two, () => { S.two = ''; redoShape(); }), flag('Two sides ↔', S.two === 'x', () => { S.two = 'x'; redoShape(); }), flag('Two sides ↕', S.two === 'z', () => { S.two = 'z'; redoShape(); }), flag('Hollow', S.hollow, () => { S.hollow = !S.hollow; redoShape(); }));
  if (S.mx || S.mz) { if (k.length) k.push(el('span', { cls: 'line' })); k.push(el('b', { text: 'Mirror' }), flag('↔', S.mx, () => { S.mx = !S.mx; tools(); need(); }), flag('↕', S.mz, () => { S.mz = !S.mz; tools(); need(); }), el('button', { cls: 'k', text: 'Put it here', title: 'Moves the mirror to where you look', onclick: () => { const h = A.world.ray(...cur.eye, ...cur.f) || { p: goal.t }; A.mid = [Math.round(h.p[0] * 2) - 1, Math.round(h.p[2] * 2) - 1]; GS.sfx('click'); need(); } })); [...k].forEach(b => { if (b.textContent === '↔') b.setAttribute('aria-label', 'Mirror left and right'); if (b.textContent === '↕') b.setAttribute('aria-label', 'Mirror front and back'); }); } if (k.length) T(...k); else o.replaceChildren();
}
A.options = options; A.tools = tools;

/* what opens above the keys */
let popKind = ''; const closePop = A.closePop = back => { const p = $('pop'); if (p.hidden) return; p.hidden = true; p.className = 'pop'; popKind = ''; for (const b of document.querySelectorAll('[aria-expanded="true"]')) b.setAttribute('aria-expanded', 'false'); if (back) canvas.focus({ preventScroll: true }); }, togglePop = k => popKind === k ? closePop() : openPop(k);
const POPS = A.pops = {
  blocks(p) {
    const grid = el('div', { cls: 'cells' }), tabs = el('div', { cls: 'tabs', role: 'group', 'aria-label': 'Kinds of blocks' }), groups = [...Y.GROUPS, ['mine', 'My colors']];
    const show = k => { S.tab = k; keep(); [...tabs.children].forEach(b => { b.classList.toggle('on', b.dataset.k === k); b.setAttribute('aria-pressed', b.dataset.k === k); }); grid.replaceChildren(...MAT.filter(m => m && m.group === k && !m.free).map(m => el('button', { cls: 'cell' + (m.id === mat() ? ' on' : ''), onclick: () => { choose(m.id); show(k); } }, icon(m.id), el('span', { text: m.name })))); if (k === 'mine') grid.append(el('button', { cls: 'cell', html: '<span style="font-size:26px;line-height:38px">➕</span><span>New color</span>', onclick: newColor })); };
    const newColor = () => { const i = el('input', { type: 'color', value: '#ff66aa' }); i.style.cssText = 'position:fixed;left:50%;top:50%;opacity:0;pointer-events:none'; document.body.append(i); i.onchange = () => { const m = MAT.find(m => m && m.group === 'mine' && m.free); if (!m) tell('You already have 32 colors of your own.'); else { A.world.mine[m.id] = i.value; A.view.colors(A.world.mine); choose(m.id); show('mine'); } i.remove(); }; i.click(); };
    tabs.append(...groups.map(([k, n]) => el('button', { text: n, 'data-k': k, onclick: () => { GS.sfx('click'); show(k); } }))); p.append(tabs, grid); show(groups.some(x => x[0] === S.tab) ? S.tab : 'color'); return 'blocks';
  },
  forms(p) { p.append(el('h2', { text: 'Shape' }), el('div', { cls: 'cells' }, ...Y.FORMS.map(([f, n]) => el('button', { cls: 'cell' + (S.form === f ? ' on' : ''), onclick: () => { S.form = f; S.turn = 0; GS.sfx('click'); keep(); bar(); closePop(true); need(); } }, formIcon(f, mat()), el('span', { text: n }))))); },
  tools(p) { p.append(el('h2', { text: 'Tools' }), el('div', { cls: 'cells' }, ...TOOLS.map(([t, n, d]) => el('button', { cls: 'cell' + (S.tool === t ? ' on' : ''), title: d, html: svg(t) + `<span>${n}</span>`, onclick: () => { GS.sfx('click'); setTool(t); closePop(true); if (t !== 'one') GS.toast(d + (t === 'fill' || t === 'pick' ? ': tap a block.' : ': drag over your build.')); } })))); for (const [k, n] of [['mx', 'Mirror left and right'], ['mz', 'Mirror front and back']]) p.append(el('label', { cls: 'toggle' }, el('span', { text: n }), Object.assign(el('input', { type: 'checkbox', onchange: e => { S[k] = e.target.checked; tools(); options(); keep(); need(); } }), { checked: S[k] }))); },
  light(p) { p.classList.add('side'); const name = h => h < 5.5 || h > 20.5 ? 'Night' : h < 9 ? 'Morning' : h < 16.5 ? 'Day' : 'Evening', t = el('span', { cls: 'muted' }), r = el('input', { type: 'range', min: 0, max: 24, step: .1, 'aria-label': 'Time of day', oninput: () => { A.setHour(+r.value); show(); } }), show = () => { const h = A.world.meta.hour ?? 10.5; r.value = h; t.textContent = name(h); }; p.append(el('h2', {}, el('span', { text: 'Sun and night' }), t), r, el('div', { cls: 'quick' }, ...[['Morning', 7.6], ['Day', 10.5], ['Evening', 18.700], ['Night', 21.5]].map(([n, h]) => el('button', { cls: 'btn', text: n, onclick: () => { GS.sfx('click'); A.setHour(h); show(); } })))); show(); if (A.on.lightPop) A.on.lightPop(p); return 'light'; },
  layers(p) { p.classList.add('side'); const w = A.world, t = el('span', { cls: 'muted' }), r = el('input', { type: 'range', min: 1, max: w.H, step: 1, 'aria-label': 'Show layers up to', oninput: () => set(+r.value) }), set = n => { w.setCut(n); r.value = w.cut; t.textContent = w.cut >= w.H ? 'all' : `1 to ${w.cut} of ${w.H}`; $('layers').classList.toggle('on', w.cut < w.H); need(); }; p.append(el('h2', {}, el('span', { text: 'Layers' }), t), el('p', { text: 'Hide the upper layers to see and build inside.' }), r, el('div', { cls: 'quick' }, el('button', { cls: 'btn', 'aria-label': 'One layer less', text: '↓', onclick: () => set(w.cut - 1) }), el('button', { cls: 'btn', 'aria-label': 'One layer more', text: '↑', onclick: () => set(w.cut + 1) }), el('button', { cls: 'btn', text: 'Show all', style: 'grid-column: span 2', onclick: () => { set(w.H); GS.sfx('click'); } }))); const b = w.bounds(); set(w.cut >= w.H && b ? Math.min(w.H, b[4] + 2) : w.cut); if (w.cut === (b ? b[4] + 2 : 0)) $('layers').classList.remove('on'); return 'layers'; },
};
const openPop = A.openPop = k => { const p = $('pop'); closePop(); p.replaceChildren(); p.hidden = false; popKind = k; const b = $(POPS[k](p) || ''); if (b) b.setAttribute('aria-expanded', 'true'); const f = p.querySelector('.on, button, input'); if (f && !touchy()) f.focus({ preventScroll: true }); };
const choose = A.choose = m => { const i = S.slots.indexOf(m); if (i >= 0 && i < (innerWidth < 761 || innerHeight < 521 ? 6 : 9)) S.slot = i; else S.slots[S.slot] = m; sound(m); GS.say(MAT[m].name); bar(); keep(); done('pick'); need(); };
A.setHour = h => { A.world.meta.hour = h; need(); if (A.on.change) A.on.change(); };
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('pop').hidden && !document.querySelector('dialog[open]')) { closePop(true); e.stopImmediatePropagation(); } }, true);
$('undo').onclick = undo; $('redo').onclick = redo; $('fit').onclick = () => { GS.sfx('click'); goal.yaw = near(.72, cam.yaw); goal.pitch = .5; fit(); }; $('light').onclick = () => { GS.sfx('click'); togglePop('light'); }; $('layers').onclick = () => { GS.sfx('click'); if (A.world.cut < A.world.H && popKind !== 'layers') openPop('layers'); else togglePop('layers'); };

/* ---------- the first steps, taught by doing: one line at a time, and it goes on as soon as you've done it ---------- */
const TIPS = [['add', () => (touchy() ? 'Tap' : 'Click') + ' a block to put one on it.', 2], ['turn', () => touchy() ? 'Drag to turn. Two fingers zoom and move.' : 'Drag to turn. Scroll to zoom.', 6], ['remove', () => 'Press Remove and ' + (touchy() ? 'tap' : 'click') + ' a block to take it away.', 1], ['pick', () => 'Now pick another block down here, or look at all of them.', 1]]; let count = 0;
const tip = A.tip = (text, x) => { const t = $('tip'); t.replaceChildren(); if (text) t.append(el('span', { text }), el('button', { 'aria-label': 'Close this tip', text: '✕', onclick: x || (() => { S.tips = 99; keep(); tip(''); }) })); }, showTip = () => { const t = TIPS[S.tips]; if (!A.hook) tip(t ? t[1]() : ''); };
const done = A.done = what => { const t = TIPS[S.tips]; if (!t || A.hook || $('start').classList.contains('show')) return; if (what === t[0] && ++count >= t[2]) { count = 0; S.tips++; keep(); showTip(); if (!TIPS[S.tips]) { GS.sfx('point'); tip('That’s all you need. There’s much more under ☰ Menu.'); setTimeout(() => { if ($('tip').textContent.startsWith('That')) tip(''); }, 6000); } } };
A.showTip = showTip;

/* ---------- another world ---------- */
const setWorld = A.setWorld = (w, o = {}) => { if (A.scene) A.scene.free(); closePop(); A.stamp = A.sel = A.last = hover = kc = stroke = null; A.world = w; w.big = true; A.scene = new Y.Scene(A.view, w); A.mid = [w.W - 1, w.D - 1]; A.view.colors(w.mine); S.slots = S.slots.map((m, i) => MAT[m].free ? START.slots[i] : m); A.flow = false; for (let i = 0; i < w.data.length && !A.flow; i++) if (w.data[i] !== 0xFFFF && wet(w.data[i])) A.flow = true; $('layers').classList.remove('on'); if (!o.keepCam) { goal.yaw = near(o.yaw ?? .72, cam.yaw); goal.pitch = o.pitch ?? .5; fit(o.snap); } bar(); options(); A.changed(); last = 0; A.touch(); };
A.showUi = on => { ui.classList.toggle('off', !on); need(); };
const noGl = () => { ui.remove(); $('start').classList.add('show'); $('start').replaceChildren(el('div', { cls: 'card' }, el('h2', { text: 'No 3D here' }), el('p', { text: 'This page needs WebGL 2 to draw in 3D, and your browser doesn’t have it or has it turned off. Try a newer browser, or turn on graphics acceleration in its settings.' }), el('a', { cls: 'btn gold', href: '../', text: 'Back to Mishmash' }))); };
A.begin = f => {
  try { A.view = new Y.View(canvas); } catch (e) { console.warn(e.message); noGl(); return; }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; }); canvas.addEventListener('webglcontextrestored', () => { lost = false; A.view.start(); A.view.colors(A.world.mine); A.scene.parts = []; A.world.dirty.fill(1); one = null; oneV = -1; if (A.stamp) useStamp({ ...A.stamp, scene: null }); if (A.hook && A.hook.renew) A.hook.renew(); need(); });
  let wide = 0; new ResizeObserver(() => { const k = (innerWidth < 761) + 2 * (innerHeight < 521); if (k !== wide) { wide = k; bar(); } need(); }).observe(stage); document.addEventListener('visibilitychange', () => { last = 0; if (!document.hidden) need(); }); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', need); f();
};
globalThis.__t = A;
}
