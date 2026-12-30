'use strict';
// Pixel Patch: the studio. Fingers, pen, mouse and keys come in here, pictures go out.
const P = PX, $ = (s, from = document) => from.querySelector(s);
// makes an element: el('button', { class: 'btn', onclick }, 'text or more elements'). Text is always text, never HTML
function el(tag, props = {}, ...kids) { const n = document.createElement(tag); for (const k in props) { const v = props[k]; if (v === false || v === undefined || v === null) continue; if (k.startsWith('on')) n[k] = v; else if (k === 'class') n.className = v; else if (k === 'style') n.style.cssText = v; else n.setAttribute(k, v === true ? '' : v); } n.append(...kids.flat().filter(k => k !== null && k !== undefined && k !== false)); return n; }
const main = $('main'), studio = $('#studio'), touchy = matchMedia('(pointer: coarse)');

// ✏️ EDIT: how the studio starts for somebody new (mirror 1 = left and right are drawn at once)
const START = { tool: 'pen', size: 1, round: true, color: 0x2f6bff, last: 0xffffff, mirror: 1, exact: false, shape: 'circle', full: true, dir: -1, level: 2, all: false, wrap: false, look: true, onion: true, pal: 'Patch', letters: 1, strokes: 0, areas: false };
const saved = GS.store.get('pixel-patch', {}), S = { ...START }; if (saved && typeof saved === 'object') for (const k in START) if (typeof saved[k] === typeof START[k]) S[k] = saved[k];
const keep = () => GS.store.set('pixel-patch', S);
if (!document.getElementById('t-' + S.tool)) S.tool = 'pen'; S.size = P.clamp(S.size | 0, 1, 12); S.color &= 0xffffff;

// what you're working on. Lessons and games have their own, so your picture is never touched
let cur = { kind: 'draw', id: '', name: '', folder: '', hist: new P.History(P.make(16, 16, PALS.get('Patch').list)) };
const doc = () => cur.hist.now;
let sel = null, live = null, playing = false, playAt = 0, cursor = null, colors = {}, pops = [], wave = null;

// ---- showing it
const pic = el('canvas'), pc = pic.getContext('2d'), paper = el('canvas'), ghosts = [el('canvas'), el('canvas')]; let img = null, data = new Uint32Array(1);
function theme() {
  const c = getComputedStyle(document.documentElement), v = n => c.getPropertyValue(n).trim(), dark = document.documentElement.dataset.theme === 'dark' || P.lab(P.int(/^#[0-9a-f]{6}$/i.test(v('--bg')) ? v('--bg') : '#ffffff'))[0] < .5;
  colors = { dark, accent: v('--accent'), text: v('--text'), a: dark ? '#2b3452' : '#ffffff', b: dark ? '#242c48' : '#edf0f8', grid: dark ? 'rgba(180,195,240,.13)' : 'rgba(16,22,43,.1)', grid8: dark ? 'rgba(180,195,240,.3)' : 'rgba(16,22,43,.2)' }; paper.width = 0; refresh();
}
function put(cv, pixels, w, h) { if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer, pixels.byteOffset, w * h * 4), w, h), 0, 0); return cv; }
const thumb = (d, f = 0, cv = el('canvas')) => put(cv, P.compose(d, f), d.w, d.h);
function refresh() { // the picture changed: put its layers together again
  const d = live || doc(), f = playing ? playAt % d.frames.length : d.f;
  if (!img || img.width !== d.w || img.height !== d.h) { img = new ImageData(d.w, d.h); data = new Uint32Array(img.data.buffer); pic.width = d.w; pic.height = d.h; paper.width = 0; }
  if (!paper.width) { paper.width = d.w; paper.height = d.h; const x = paper.getContext('2d'); for (let i = 0; i < d.w * d.h; i++) { x.fillStyle = (i % d.w + Math.floor(i / d.w)) & 1 ? colors.b : colors.a; x.fillRect(i % d.w, Math.floor(i / d.w), 1, 1); } }
  P.compose(d, f, data); pc.putImageData(img, 0, 0);
  if (!playing && S.onion && d.frames.length > 1 && studio.classList.contains('film')) [-1, 1].forEach((k, i) => { if (d.frames[d.f + k]) thumb(d, d.f + k, ghosts[i]); });
  view.set(d.w, d.h); view.dirty();
}
function paint(x, v) {
  if (!pic.width || !paper.width) return; const d = live || doc(), z = v.z / v.d, onion = !playing && S.onion && d.frames.length > 1 && studio.classList.contains('film');
  if (S.wrap) for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) if (i || j) { v.image(paper, .6, i, j); v.image(pic, .75, i, j); }
  v.image(paper); if (cur.under) cur.under(x, v);
  if (onion) { if (d.f) v.image(ghosts[0], .3); if (d.f < d.frames.length - 1) v.image(ghosts[1], .16); }
  v.image(pic); const now = performance.now();
  if (wave) { const t = now - wave.t; let open = false; for (const [i, c, dist] of wave.cells) if (dist * 13 > t) { open = true; if (c >>> 24) { x.fillStyle = P.hex(P.rgb(c)); x.fillRect(v.ox + i % d.w * v.z, v.oy + Math.floor(i / d.w) * v.z, v.z, v.z); } else x.drawImage(paper, i % d.w, Math.floor(i / d.w), 1, 1, v.ox + i % d.w * v.z, v.oy + Math.floor(i / d.w) * v.z, v.z, v.z); } if (open) requestAnimationFrame(() => v.dirty()); else wave = null; }
  if (S.look && z >= 7) v.blocks(data); if (z >= 5) v.grid(colors.grid); if (z >= 3 && (d.w > 16 || d.h > 16)) v.grid(colors.grid8, 8);
  if (pops.length) { pops = pops.filter(p => now - p.t < 150); for (const p of pops) { const k = 1 - (now - p.t) / 150, g = v.z * .2 * k; x.fillStyle = P.hex(p.c); x.fillRect(v.ox + p.x * v.z - g, v.oy + p.y * v.z - g, v.z + 2 * g, v.z + 2 * g); x.fillStyle = `rgba(255,255,255,${.45 * k})`; x.fillRect(v.ox + p.x * v.z - g, v.oy + p.y * v.z - g, v.z + 2 * g, v.z + 2 * g); } if (pops.length) requestAnimationFrame(() => v.dirty()); }
  if (S.wrap) v.box(0, 0, d.w, d.h, colors.accent, 1.5);
  if (S.mirror && !playing && cur.kind !== 'numbers') { x.setLineDash([5 * v.d, 5 * v.d]); x.strokeStyle = colors.accent; x.lineWidth = 1.5 * v.d; x.beginPath(); const mx = v.ox + d.w * v.z / 2, my = v.oy + d.h * v.z / 2; if (S.mirror !== 2) { x.moveTo(mx, v.oy); x.lineTo(mx, v.oy + d.h * v.z); } if (S.mirror > 1) { x.moveTo(v.ox, my); x.lineTo(v.ox + d.w * v.z, my); } if (S.mirror === 4) { x.moveTo(v.ox, v.oy); x.lineTo(v.ox + d.w * v.z, v.oy + d.h * v.z); x.moveTo(v.ox + d.w * v.z, v.oy); x.lineTo(v.ox, v.oy + d.h * v.z); } x.stroke(); x.setLineDash([]); }
  if (sel) { const r = sel.piece || sel.r; v.box(r.x, r.y, r.w, r.h, '#fff', 3); v.box(r.x, r.y, r.w, r.h, '#1557ff', 2, [6, 4]); }
  if (cursor && !playing) { const n = ['pen', 'erase', 'shade', 'dither'].includes(S.tool) ? S.size : 1, a = Math.floor(cursor.x) - (n - 1 >> 1), b = Math.floor(cursor.y) - (n - 1 >> 1), big = Math.max(n, 9 * v.d / v.z), q = (big - n) / 2; v.box(a - q, b - q, n + 2 * q, n + 2 * q, '#fff', cursor.big ? 5 : 3.5); v.box(a - q, b - q, n + 2 * q, n + 2 * q, '#10162b', cursor.big ? 2.5 : 1.5); if (cursor.big) { x.fillStyle = S.tool === 'erase' ? '#fff' : P.hex(S.color); const s = 9 * v.d, X = v.ox + (a - q + n + 2 * q) * v.z + 3 * v.d, Y = v.oy + (b - q) * v.z - s - 3 * v.d; x.fillRect(X, Y, s, s); x.strokeStyle = '#fff'; x.lineWidth = 1.5 * v.d; x.strokeRect(X, Y, s, s); } }
  if (cur.over) cur.over(x, v);
}

// ---- strokes
let path = null, from = null, erasing = false, seed = 1, tick = 0, note = 0;
const shades = d => { const memo = {}; return i => memo[i] === undefined ? memo[i] = P.colorAt(d, PALS.step(d.colors[i], S.dir)) : memo[i]; };
// every color has its own soft note, so drawing sounds like a little music box
function ding(c) { const t = performance.now(); if (t - tick < 55) return; tick = t; const [L] = P.lab(c), scale = [0, 2, 4, 7, 9]; const n = Math.round(P.hue(c) / 36) % 10 + (L > .7 ? 5 : 0), k = scale[(n + note++ % 2) % 5] + 12 * Math.floor(n / 5); GS.tone(262 * 2 ** (k / 12), .07, 'triangle', .035); }
function applyPath() { const d = doc(), tool = erasing ? 'erase' : S.tool, c = tool === 'erase' ? 0 : P.colorAt(d, S.color); live = P.setCel(d, P.stroke(P.cel(d), d.w, d.h, path, { tool, c, size: S.size, round: S.round, mirror: S.mirror, wrap: S.wrap, level: S.level, to: shades(d), seed, clean: tool === 'pen', mask: sel && sel.mask })); refresh(); }
function applyShape(x, y, even) {
  const d = doc(), c = P.colorAt(d, S.color), q = P.cel(d).slice(); let [a, b] = from; if (even) { const n = Math.max(Math.abs(x - a), Math.abs(y - b)); x = a + (x < a ? -n : n); y = b + (y < b ? -n : n); }
  P.shape(S.shape, a, b, x, y, S.full, (X, Y) => P.mirror(d.w, d.h, S.mirror, X, Y, (u, w) => { if (S.wrap) { u = P.mod(u, d.w); w = P.mod(w, d.h); } if (u >= 0 && w >= 0 && u < d.w && w < d.h) q[w * d.w + u] = c; })); live = P.setCel(d, q); refresh();
}
function commit(d, silent) { // one finished step: into the history, onto the device
  live = null; const old = doc(); if (d && d !== old) { if (d.frames.length === old.frames.length && d.layers === old.layers && d.w === old.w && P.cel(d) !== P.cel(old) && P.cel(d).every((v, i) => v === P.cel(old)[i])) return refresh(), false; cur.hist.push(d); if (!silent && cur.kind === 'draw') S.strokes++; changed(); return true; } refresh(); return false;
}
function changed() { refresh(); buttons(); swatches(); if (window.Film) Film.draw(); if (window.Layers) Layers.draw(); save(); if (cur.change) cur.change(); }
function doFill(x, y) {
  const d = doc(), i = y * d.w + x, c = P.colorAt(d, S.color), before = data.slice(); if (x < 0 || y < 0 || x >= d.w || y >= d.h) return;
  let q = P.cel(d); const o = { all: S.all, wrap: S.wrap, mask: sel && sel.mask }; P.mirror(d.w, d.h, S.all ? 0 : S.mirror, x, y, (X, Y) => { q = P.fill(q, d.w, d.h, X, Y, c, o); });
  if (!commit(P.setCel(d, q))) return; GS.tone(300, .22, 'sine', .07, 0, 620);
  const cells = []; for (let k = 0; k < data.length; k++) if (data[k] !== before[k]) cells.push([k, before[k], Math.min(Math.hypot(k % d.w - x, Math.floor(k / d.w) - y), 22)]); if (cells.length < 5000 && !GS.calm()) { wave = { t: performance.now(), cells }; view.dirty(); } return i;
}
function pick(x, y) { const d = doc(); if (x < 0 || y < 0 || x >= d.w || y >= d.h) return; const v = data[y * d.w + x]; if (v >>> 24) { setColor(P.rgb(v)); GS.tone(700, .06, 'sine', .06); hint('Color picked'); } else hint('Nothing here yet to pick from'); }

function down(x, y, e) {
  if (playing) return Film.play(false); const d = doc(); if (cur.down) return cur.down(x, y, e);
  if (S.exact && e.pointerType === 'touch') { if (!cursor) cursor = { x: d.w / 2, y: d.h / 2, big: true }; return; }
  if (e.pointerType !== 'touch' && !S.exact) cursor = { x, y }; press(x, y, e);
}
function press(x, y, e = {}) {
  const d = doc(), out = x < 0 || y < 0 || x >= d.w || y >= d.h; erasing = S.tool === 'erase' || e.button === 2 || !!(e.buttons & 32); seed = Math.random() * 1e6 | 0;
  if (!d.layers[d.l].show) return hint('This layer is hidden. Show it in Layers first.');
  if (S.tool === 'select' && !erasing) return Select.down(x, y);
  if (S.tool === 'pick' || e.altKey) return pick(x, y); if (S.tool === 'fill' && !erasing) return doFill(x, y);
  if (S.tool === 'shape' && !erasing) { from = [x, y]; applyShape(x, y); return; }
  if (S.tool === 'text') return Select.letters(); path = [[x, y]]; applyPath(); if (!erasing) ding(S.color); if (!out && !GS.calm() && !erasing && S.tool === 'pen' && S.size < 4) P.mirror(d.w, d.h, S.mirror, x, y, (a, b) => pops.push({ x: a, y: b, c: S.color, t: performance.now() }));
}
function drag(x, y, e = {}) {
  if (from) return applyShape(x, y, e.shiftKey); if (S.tool === 'select' && !erasing) return Select.move(x, y); if (!path) { if (S.tool === 'pick' && e.pointerType) pick(x, y); return; }
  const [a, b] = path[path.length - 1]; if (a === x && b === y) return; let n = 0; P.line(a, b, x, y, (X, Y) => { if (n++) path.push([X, Y]); }); applyPath(); if (!erasing) ding(S.color);
}
function release() { const was = from; from = null; if (S.tool === 'select' && !erasing) return Select.up(); if (path || was) { path = null; const ok = commit(live); if (ok) coach(); } }
const drop = () => { path = from = null; live = null; if (sel && sel.drag) sel.drag = null; refresh(); };
const view = new View($('#c'), {
  paint, down,
  move(x, y, e, dx, dy) { if (cur.move) return cur.move(x, y, e, dx, dy); if (S.exact && e.pointerType === 'touch') { const d = doc(); if (!cursor) return; const a = Math.floor(cursor.x), b = Math.floor(cursor.y); cursor.x = P.clamp(cursor.x + dx, 0, d.w - .01); cursor.y = P.clamp(cursor.y + dy, 0, d.h - .01); if (dabbing && (a !== Math.floor(cursor.x) || b !== Math.floor(cursor.y))) drag(Math.floor(cursor.x), Math.floor(cursor.y)); view.show(Math.floor(cursor.x), Math.floor(cursor.y)); return; } if (cursor && e.pointerType !== 'touch') { cursor.x = x; cursor.y = y; } drag(x, y, e); },
  up(e, moved, ms) { if (cur.up) return cur.up(e); if (S.exact && e.pointerType === 'touch') { if (moved < 9 && ms < 320 && cursor && !dabbing) { press(Math.floor(cursor.x), Math.floor(cursor.y)); release(); } return; } release(); },
  cancel: drop, tap(n) { if (cur.kind !== 'numbers') n > 2 ? redo() : undo(); },
  long(x, y, e) { if (cur.down || S.exact || S.tool === 'select') return; if (e.pointerType === 'touch' && ['pen', 'shade', 'dither', 'spray'].includes(S.tool)) { drop(); pick(x, y); GS.buzz(15); } },
  hover(x, y) { if (S.exact && touchy.matches) return; const d = doc(), on = x >= 0 && y >= 0 && x < d.w && y < d.h; if (!on && !cursor) return; cursor = on ? { x, y } : null; view.dirty(); },
});
// exact work: one finger moves the cursor, the other one holds this key
let dabbing = false; const dab = $('#dab');
dab.onpointerdown = e => { e.preventDefault(); if (!cursor) cursor = { x: doc().w / 2, y: doc().h / 2 }; cursor.big = true; dabbing = true; dab.classList.add('hold'); press(Math.floor(cursor.x), Math.floor(cursor.y)); view.dirty(); };
['pointerup', 'pointercancel', 'pointerleave'].forEach(t => dab.addEventListener(t, () => { if (dabbing) { dabbing = false; dab.classList.remove('hold'); release(); } }));

// ---- undo, colors, tools
function undo() { if (sel && sel.piece) { sel = null; live = null; refresh(); drawOpts(); return; } if (cur.hist.undo()) { sel = null; live = null; GS.tone(420, .07, 'triangle', .05, 0, 300); changed(); } else hint('Nothing left to undo'); }
function redo() { if (cur.hist.redo()) { sel = null; live = null; GS.tone(300, .07, 'triangle', .05, 0, 420); changed(); } }
function buttons() { $('#b-undo').disabled = !cur.hist.past.length; $('#b-redo').disabled = !cur.hist.next.length; }
function setColor(c, quiet) { if (c !== S.color) S.last = S.color; S.color = c; if (['erase', 'pick', 'select'].includes(S.tool)) setTool(S.tool === 'select' ? 'pen' : 'pen'); keep(); swatches(); if (!quiet) view.dirty(); }
function setTool(t) { if (t !== 'select' && sel) Select.done(); S.tool = t; keep(); drawTools(); view.dirty(); }
function drawTools() { document.querySelectorAll('#tools [id^="t-"]').forEach(b => { const on = b.id === 't-' + S.tool; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); for (const [id, on] of [['b-mirror', S.mirror], ['b-exact', S.exact], ['b-tile', S.wrap], ['b-look', S.look]]) { $('#' + id).classList.toggle('on', !!on); $('#' + id).setAttribute('aria-pressed', !!on); } dab.classList.toggle('show', S.exact); drawOpts(); }
function swatches() {
  const d = doc(), extra = P.usedColors(d).filter(c => !d.pal.includes(c)).slice(0, 32), key = [...d.pal, 'x', ...extra, S.color].join(), box = $('#pal'); const now = $('#now'); now.style.background = P.hex(S.color); now.setAttribute('aria-label', 'Change this color, ' + P.hex(S.color)); if (box.dataset.key === key) return; box.dataset.key = key;
  const make = c => el('button', { class: 'sw' + (c === S.color ? ' on' : ''), style: '--c:' + P.hex(c), 'aria-label': 'Color ' + P.hex(c), 'aria-pressed': c === S.color, onclick: () => { setColor(c); ding(c); } }), at = box.scrollLeft;
  box.replaceChildren(...d.pal.map(make), ...extra.map(make), cur.fixed ? '' : el('button', { class: 'sw more', 'aria-label': 'More colors and palettes', title: 'More colors and palettes', onclick: () => Colors.palettes() }, '🎨')); box.scrollLeft = at;
}
const pixelIcon = (n, fn) => { let r = ''; fn((x, y) => { r += `<rect x="${x}" y="${y}" width="1.02" height="1.02"/>`; }); const s = el('span'); s.innerHTML = `<svg width="22" height="22" viewBox="0 0 ${n} ${n}" fill="currentColor" aria-hidden="true">${r}</svg>`; return s.firstChild; };
function opt(name, label, on, act, tip) { const b = el('button', { class: 'o' + (on ? ' on' : ''), 'aria-pressed': on === undefined ? undefined : !!on, 'aria-label': tip || (typeof label === 'string' ? undefined : name), title: tip || name, onclick: () => { act(); keep(); drawOpts(); view.dirty(); } }, label); return b; }
const SHAPES = { line: 'Line', box: 'Box', circle: 'Circle', tri: 'Triangle', gem: 'Diamond', star: 'Star', heart: 'Heart', arrow: 'Arrow' };
function drawOpts() {
  const o = $('#opts'), t = S.tool, list = [], at = o.scrollLeft, sizes = () => [1, 2, 3, 4, 6, 8, 12].map(n => opt('Size ' + n, pixelIcon(12, put => P.tip(n, S.round).forEach(([x, y]) => put(x + 5 + (n > 10 ? 0 : 0), y + 5))), S.size === n, () => { S.size = n; }, 'Size ' + n));
  if (sel && t === 'select') list.push(...Select.opts());
  else if (t === 'shape') list.push(...Object.keys(SHAPES).map(k => opt(SHAPES[k], pixelIcon(11, put => P.shape(k, 0, k === 'line' ? 9 : 0, 10, k === 'line' ? 1 : 10, k !== 'box' && k !== 'circle', put)), S.shape === k, () => { S.shape = k; })), opt('Filled', 'Filled', S.full, () => { S.full = !S.full; }));
  else if (t === 'fill') list.push(opt('Touching cells', 'Only this spot', !S.all, () => { S.all = false; }), opt('Same color everywhere', 'This color everywhere', S.all, () => { S.all = true; }));
  else if (t === 'shade') list.push(opt('Darker', 'Darker', S.dir < 0, () => { S.dir = -1; }), opt('Lighter', 'Lighter', S.dir > 0, () => { S.dir = 1; }), ...sizes());
  else if (t === 'dither') list.push(...[1, 2, 3].map(n => opt(n * 25 + ' percent dots', pixelIcon(8, put => { for (let i = 0; i < 64; i++) if (P.BAYER[(i >> 3 & 3) * 4 + (i & 3)] < n * 4) put(i & 7, i >> 3); }), S.level === n, () => { S.level = n; }, n * 25 + ' percent dots')), ...sizes());
  else if (t === 'select') list.push(el('span', { class: 'muted' }, 'Tap a thing to grab it, or drag a box.'), opt('Everything', 'All', undefined, () => Select.all())); else if (t === 'pick') list.push(el('span', { class: 'muted' }, 'Tap a color in your picture.')); else if (t === 'text') list.push(el('span', { class: 'muted' }, 'Tap the picture to write.'));
  else list.push(...sizes(), opt('Round tip', 'Round', S.round, () => { S.round = !S.round; }));
  o.replaceChildren(...list); o.scrollLeft = at;
}
let hintT = 0; function hint(t, ms = 2600) { const h = $('#hint'); h.textContent = t; h.classList.add('show'); GS.say(t); clearTimeout(hintT); hintT = setTimeout(() => h.classList.remove('show'), ms); }
// ✏️ EDIT: small tips, shown once, after that many strokes
const TIPS = { 1: 'Nice! Both sides are drawn at once.', 4: 'Tap ✨ Magic to add a face or light.', 9: 'Two fingers zoom. Tap with two fingers to undo.', 16: 'Tap 🎥 Animate to make it move.' }; function coach() { if (cur.kind === 'draw' && TIPS[S.strokes]) hint(touchy.matches ? TIPS[S.strokes] : TIPS[S.strokes].replace('Two fingers zoom. Tap with two fingers to undo.', 'The mouse wheel zooms. Z takes a step back.'), 4200); keep(); }
document.querySelectorAll('#tools [id^="t-"]').forEach(b => { b.onclick = () => { setTool(b.id.slice(2)); GS.sfx('click'); if (S.tool === 'text') Select.letters(); }; });
$('#b-undo').onclick = undo; $('#b-redo').onclick = redo; $('#b-fit').onclick = () => view.fit();
$('#b-mirror').onclick = () => { const names = ['Mirror off', 'Mirror: left and right', 'Mirror: top and bottom', 'Mirror: four times', 'Mirror: snowflake']; S.mirror = (S.mirror + 1) % (doc().w === doc().h ? 5 : 4); hint(names[S.mirror]); keep(); drawTools(); view.dirty(); };
$('#b-exact').onclick = () => { S.exact = !S.exact; const d = doc(); cursor = S.exact ? { x: Math.floor(d.w / 2), y: Math.floor(d.h / 2), big: true } : null; if (S.exact) hint(touchy.matches ? 'Slide anywhere to move the cursor. Tap to paint, or hold Paint.' : 'Arrow keys move the cursor, space paints.', 4200); keep(); drawTools(); view.dirty(); if (!touchy.matches) view.cv.focus(); };
$('#b-tile').onclick = () => { S.wrap = !S.wrap; view.pad = S.wrap ? Math.max(6, doc().w * .7) : 0; view.fit(); hint(S.wrap ? 'Your picture repeats. Lines go over the edge and come back.' : 'Single picture again'); keep(); drawTools(); refresh(); };
$('#b-menu').onclick = () => Menu.open(); $('#b-share').onclick = () => Share.open(); $('#b-photo').onclick = () => Photo.open(); $('#b-magic').onclick = () => Film.magic(); $('#b-dice').onclick = () => Film.critters(); $('#b-move').onclick = () => Film.toggle(); $('#b-layers').onclick = () => Layers.open();
$('#b-look').onclick = () => { S.look = !S.look; hint(S.look ? 'Blocks' : 'Flat dots'); keep(); drawTools(); view.dirty(); };
$('#now').onclick = () => Colors.edit();
