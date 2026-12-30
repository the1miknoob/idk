// app.js: what all rooms share: tabs, Nib's face and voice, the glass forehead with the network, stars, windows, and the lesson helper
'use strict';
const $ = (s, r = document) => r.querySelector(s);
// el('button', { class: 'btn', text: 'Go', on: { click } }, …children): makes a piece of the page (texts always as text, never as HTML)
const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const k in o) { if (k === 'on') for (const n in o.on) e.addEventListener(n, o.on[n]); else if (k === 'text') e.textContent = o.text; else if (k === 'class') e.className = o.class; else if (k === 'value') e.value = o.value; else if (o[k] !== false && o[k] != null) e.setAttribute(k, o[k] === true ? '' : o[k]); } e.append(...kids.filter(k => k != null)); return e; };
const key = (text, act, cls = '', name) => el('button', { class: 'btn ' + cls, type: 'button', text, 'aria-label': name, title: name, on: { click: act } });

// a key that answers the moment the finger leaves it (right after quick strokes browsers sometimes swallow the click)
const quick = (b, act) => { let down = false; b.addEventListener('pointerdown', e => { down = e.pointerType === 'touch'; }); b.addEventListener('pointercancel', () => { down = false; }); b.addEventListener('pointerup', () => { if (!down) return; down = false; quick.at = performance.now(); act(); }); b.addEventListener('click', () => { if (performance.now() - (quick.at || -999) > 450) act(); }); return b; };

const App = (() => {
  // ✏️ EDIT: the colors of the things Nib learns (first thing = first color)
  const TINT = ['#ffb02e', '#4dabff', '#5fd068', '#ff7a6b', '#b98cff', '#2fd3c5', '#ff8fc8', '#c8d64b', '#d99a6c', '#9fb0d0'];
  const rooms = {}, order = [], C = {}, calm = () => GS.calm();
  const saved = GS.store.get('teach-nib', {}), save = { ...saved, stars: saved.stars && typeof saved.stars === 'object' && !Array.isArray(saved.stars) ? saved.stars : {} };
  const keep = () => GS.store.set('teach-nib', save);
  const colors = () => { const s = getComputedStyle(document.documentElement); for (const n of ['text', 'surface', 'surface-2', 'bg', 'muted', 'accent', 'gold', 'good', 'bad', 'edge', 'border']) C[n] = s.getPropertyValue('--' + n).trim(); for (const r of order) rooms[r].dirty = true; face.dirty = true; };
  new MutationObserver(colors).observe(document.documentElement, { attributes: true });

  // sharp canvases that know their size
  const sizes = new WeakMap(), watch = new ResizeObserver(l => { for (const e of l) sizes.set(e.target, { w: e.contentRect.width, h: e.contentRect.height }); for (const r of order) rooms[r].dirty = true; face.dirty = true; });
  function pen(c) { let r = sizes.get(c); if (!r || r.w < 2) { if (!r) watch.observe(c); r = { w: c.clientWidth, h: c.clientHeight }; sizes.set(c, r); } const k = Math.min(2, window.devicePixelRatio || 1), W = Math.max(1, Math.round(r.w * k)), H = Math.max(1, Math.round(r.h * k)); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const x = c.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, r.w, r.h); return { x, w: r.w, h: r.h }; }
  const block = (x, a, b, w, h, r, color) => { if (!(w > 0 && h > 0)) return; x.fillStyle = color; x.beginPath(); if (x.roundRect) x.roundRect(a, b, w, h, Math.max(0, Math.min(r, w / 2, h / 2))); else x.rect(a, b, w, h); x.fill(); };

  // ----- Nib -----
  const face = { mood: 'calm', x: 0, y: 0, gx: 0, gy: 0, blink: 0, next: 2000, busy: false, dirty: true };
  function drawFace(t) {
    if (t > face.next) { face.blink = t + 130; face.next = t + 2200 + Math.random() * 3000; }
    face.gx += (face.x - face.gx) * .25; face.gy += (face.y - face.gy) * .25;
    const shut = t < face.blink && !calm(), sig = [shut, face.gx.toFixed(1), face.gy.toFixed(1), face.mood, face.busy && Math.floor(t / 160) % 2].join(); if (sig === face.sig && !face.dirty) return; face.sig = sig; face.dirty = false;
    const { x, w, h } = pen($('#face')), u = w / 78; x.scale(u, u); const m = face.mood, up = m === 'wow' ? -2 : 0;
    block(x, 37, 6, 4, 12, 1, C.muted); block(x, 33, 1, 12, 9, 3, face.busy && Math.floor(t / 160) % 2 && !calm() ? '#fff' : face.busy || m === 'happy' ? '#ffc21a' : C.edge);
    block(x, 2, 26, 6, 16, 3, C.muted); block(x, 70, 26, 6, 16, 3, C.muted);
    block(x, 7, 14, 64, 46, 12, 'rgba(0,0,0,.35)'); block(x, 7, 14, 64, 46, 12, C.accent); block(x, 12, 20, 54, 30, 9, '#161d3d');
    for (const s of [-1, 1]) {
      const cx = 39 + s * 13, cy = 33 + up;
      if (shut) { block(x, cx - 7, cy - 1, 14, 3, 1.5, '#fff'); continue; }
      if (m === 'happy') { x.strokeStyle = '#fff'; x.lineWidth = 3.6; x.lineCap = 'round'; x.beginPath(); x.arc(cx, cy + 3, 5.6, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); continue; }
      const big = m === 'wow' ? 2 : 0; block(x, cx - 7 - big / 2, cy - 8 - big / 2, 14 + big, 15 + big, 5, '#fff'); block(x, cx - 3 + face.gx * 3.4, cy - 4 + face.gy * 3.4, 6, 8, 2.5, '#10162b');
      if (m === 'puzzled') block(x, cx - 7, s < 0 ? cy - 13 : cy - 9, 14, 2.6, 1, '#fff');
    }
    x.strokeStyle = '#fff'; x.lineWidth = 2.6; x.lineCap = 'round'; x.beginPath(); if (m === 'happy') x.arc(39, 41, 5, .2, Math.PI - .2); else if (m === 'sad') x.arc(39, 48.5, 4, Math.PI + .4, -.4); else if (m === 'wow') x.arc(39, 45, 2.2, 0, 7); else { x.moveTo(36, 45); x.lineTo(42, m === 'puzzled' ? 43.5 : 45); } x.stroke();
  }
  // Nib talks: one short sentence at a time. loud = screen readers should say it too
  function say(text, mood = 'calm', loud = true) { const p = $('#say'); if (p.textContent !== text) p.textContent = text; face.mood = mood; if (loud) GS.say(text); }

  // ----- the glass forehead: what Nib sees → its blocks → its guess -----
  const lit = v => { const a = Math.min(1, Math.abs(v)) ** .75, to = v > 0 ? [255, 214, 64] : [72, 140, 255]; return `rgb(${[46, 57, 104].map((c, i) => Math.round(c + (to[i] - c) * a)).join()})`; };
  // o: { pic: 14×14 numbers, hid: blocks, out: chances, w: weights of the last layer, w0: first layer, names, pick }
  function drawNet(c, o) {
    const { x, w: W, h: H } = pen(c), G = Ink.G, none = W < 60 || H < 40; if (none) return null; const tight = W < 430, S = Math.min(H - 20, W * (tight ? .25 : .29)), px = tight ? 9 : 13, py = (H - S) / 2, b = S / G, n = o.hid.length, hx = px + S + W * (tight ? .05 : .075), hw = W * (tight ? .23 : .27), k = o.names.length, ox = hx + hw + W * (tight ? .055 : .075), rh = Math.min(38, (H - 10) / k), oy = (H - rh * k) / 2;
    let cols = 1, s = 0; for (let q = 1; q <= n; q++) { const z = Math.min(hw / q, (H - 18) / Math.ceil(n / q)); if (z > s) { s = z; cols = q; } } s = Math.min(s, 34);
    const rows = Math.ceil(n / cols), hy = (H - rows * s) / 2, sx = hx + (hw - cols * s) / 2, at = i => [sx + (i % cols + .5) * s, hy + (Math.floor(i / cols) + .5) * s];
    // threads: the ones that count most for this guess
    const line = (a, b2, v, top) => { const p = Math.abs(v) / (top || 1); if (p < .12) return; x.globalAlpha = Math.min(.85, p); x.strokeStyle = v > 0 ? '#ffd640' : '#488cff'; x.lineWidth = .7 + p * 2; x.beginPath(); x.moveTo(a[0], a[1]); x.bezierCurveTo((a[0] + b2[0]) / 2, a[1], (a[0] + b2[0]) / 2, b2[1], b2[0], b2[1]); x.stroke(); };
    if (o.w && o.pick == null) {
      let top = 0; const L = []; for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) { const v = o.hid[i] * o.w[j * (n + 1) + i]; top = Math.max(top, Math.abs(v)); L.push([v, i, j]); }
      L.sort((a, q) => Math.abs(q[0]) - Math.abs(a[0])); for (const [v, i, j] of L.slice(0, 34)) line(at(i), [ox, oy + (j + .5) * rh], v, top);
      if (o.w0) { const m = Ink.IN + 1; for (let j = 0; j < n; j++) { let q = 0, z = 0; for (let i = 0; i < G * G; i++) { const v = o.pic[i] * o.w0[j * m + i]; if (Math.abs(v) > Math.abs(z)) { z = v; q = i; } } if (z) line([px + (q % G + .5) * b, py + (Math.floor(q / G) + .5) * b], at(j), z, .5); } }
    }
    x.globalAlpha = 1;
    let most = 1e-6; if (o.pick != null) for (let i = 0; i < G * G; i++) most = Math.max(most, Math.abs(o.w0[o.pick * (Ink.IN + 1) + i]));
    for (let i = 0; i < G * G; i++) { const v = o.pick != null ? o.w0[o.pick * (Ink.IN + 1) + i] / most : o.pic[i]; block(x, px + (i % G) * b + .4, py + Math.floor(i / G) * b + .4, b - .8, b - .8, b * .22, o.pick != null ? lit(v) : v > .02 ? lit(v) : '#242e5c'); }
    for (let i = 0; i < n; i++) { const [a, q] = at(i), z = s * .82; block(x, a - z / 2, q - z / 2 + z * .1, z, z, z * .24, 'rgba(0,0,0,.35)'); block(x, a - z / 2, q - z / 2, z, z * .94, z * .24, lit(o.hid[i])); if (o.pick === i) { x.strokeStyle = '#fff'; x.lineWidth = 2.5; x.strokeRect(a - z / 2 - 2, q - z / 2 - 2, z + 4, z + 4); } }
    const f = Math.max(10.5, Math.min(15, rh * .55)), bw = W - ox - (tight ? 8 : 12); let best = 0; for (let j = 1; j < k; j++) if (o.out[j] > o.out[best]) best = j;
    for (let j = 0; j < k; j++) {
      const p = o.out[j] || 0, y = oy + j * rh, h = Math.min(28, rh - 2), q = y + (rh - h) / 2; block(x, ox, q, bw, h, 6, '#242e5c'); x.globalAlpha = .55; if (p > .01) block(x, ox, q, Math.max(6, bw * p), h, 6, TINT[j % 10]); x.globalAlpha = 1; block(x, ox - 3, q, 6, h, 2, TINT[j % 10]);
      x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.font = `${j === best && o.sure ? 800 : 600} ${f}px Rubik, sans-serif`; const t = o.sure || o.busy ? Math.round(p * 100) + '%' : ''; x.textAlign = 'right'; x.fillText(t, ox + bw - 6, q + h / 2 + 1); const room = bw - 16 - (t ? x.measureText('100%').width : 0); x.textAlign = 'left'; let nm = o.names[j]; while (nm.length > 2 && x.measureText(nm).width > room) nm = nm.slice(0, -1); x.fillText(nm, ox + 9, q + h / 2 + 1);
    }
    return { find: (X, Y) => { for (let i = 0; i < n; i++) { const [a, q] = at(i); if (Math.abs(X - a) <= s / 2 && Math.abs(Y - q) <= s / 2) return i; } return -1; } };
  }
  // a drawing on a canvas; fit = in the middle and as big as the place
  function drawInk(x, strokes, o = {}) { let f = o.scale || 1, ox = o.x || 0, oy = o.y || 0; if (o.fit) { const b = Ink.box(strokes); if (!b) return; f = o.fit / Math.max(b.w, b.h, 9); ox -= (b.x + b.w / 2) * f; oy -= (b.y + b.h / 2) * f; } x.strokeStyle = o.color || C.text; x.lineWidth = o.width || 6; x.lineCap = x.lineJoin = 'round'; for (const l of strokes) { x.beginPath(); x.moveTo(l[0] * f + ox, l[1] * f + oy); if (l.length < 4) x.lineTo(l[0] * f + ox + .1, l[1] * f + oy); for (let i = 2; i < l.length; i += 2) x.lineTo(l[i] * f + ox, l[i + 1] * f + oy); x.stroke(); } }
  // a small picture of a drawing
  function thumb(strokes) { const N = 'http://www.w3.org/2000/svg', s = document.createElementNS(N, 'svg'), b = Ink.box(strokes) || { x: 0, y: 0, w: 1, h: 1 }, z = Math.max(b.w, b.h, 9) * 1.24; s.setAttribute('viewBox', [b.x + b.w / 2 - z / 2, b.y + b.h / 2 - z / 2, z, z].map(n => n.toFixed(1)).join(' ')); s.setAttribute('class', 'thumb'); s.setAttribute('aria-hidden', 'true'); for (const l of strokes) { const p = document.createElementNS(N, 'polyline'); p.setAttribute('points', (l.length < 4 ? [...l, l[0] + .1, l[1]] : l).map(n => n.toFixed(1)).join(' ')); p.setAttribute('fill', 'none'); p.setAttribute('stroke', 'currentColor'); p.setAttribute('stroke-width', (z * .06).toFixed(2)); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round'); s.append(p); } return s; }

  // ----- lessons: in a Worker when there is one, otherwise here in small slices -----
  let worker, job = 0, stop = null, hear = null, last = null;
  const here = o => { stop = Teacher.start(o.from ? Digits.addPractice({ ...o, net: Net.load(o.from) }) : o, m => hear && hear(m)); };
  function teach(o, on) {
    const id = ++job; if (stop) stop(); stop = null; hear = m => { if (id === job) on(m); }; last = o;
    if (worker === undefined) try { worker = new Worker('worker.js'); worker.onmessage = e => { if (e.data.id === job && hear) hear(e.data); }; worker.onerror = () => { const again = worker && last; worker = null; if (again) here(last); }; } catch (e) { worker = null; }
    if (worker) worker.postMessage({ ...o, id, do: 'teach' }); else here(o);
  }
  const quit = () => { job++; if (stop) stop(); if (worker) worker.postMessage({ do: 'stop' }); };

  // paper to draw on: gives strokes in units of the paper's height (0 to 100), and Nib's eyes follow the pen
  function paper(c, o) {
    let id = 0, line = null; const at = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.height * 100, (e.clientY - r.top) / r.height * 100]; };
    c.addEventListener('pointerdown', e => { if (e.button > 0 || id || !o.can()) return; e.preventDefault(); id = e.pointerId; try { c.setPointerCapture(id); } catch (z) {} line = at(e); o.down(line); });
    c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); face.x = Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width * 2 - 1)); face.y = Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height * 2 - .4)); if (e.pointerId !== id || !line) return; const all = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const q of all.length ? all : [e]) { const p = at(q), n = line.length; if (Math.hypot(p[0] - line[n - 2], p[1] - line[n - 1]) > .7 && n < 1600) line.push(...p); } o.move(); });
    const up = e => { if (e.pointerId !== id) return; id = 0; line = null; o.up(); }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    return { get busy() { return !!id; } };
  }
  // − 3 + and a slider, both with a name
  const stepper = (name, get, set) => { const b = el('b', { text: get() }), go = d => { set(d); b.textContent = get(); GS.sfx('click'); }; return el('div', { class: 'step', role: 'group', 'aria-label': name }, el('button', { type: 'button', text: '−', 'aria-label': name + ' less', on: { click: () => go(-1) } }), el('span', {}, el('small', { text: name }), b), el('button', { type: 'button', text: '+', 'aria-label': name + ' more', on: { click: () => go(1) } })); };
  const slider = (name, min, max, value, write, on) => { const b = el('b', { text: write(value) }), i = el('input', { type: 'range', min, max, step: 1, value, 'aria-label': name, on: { input: () => { b.textContent = write(+i.value); on(+i.value); } } }); return el('label', { class: 'slide' }, el('span', {}, name + ' ', b), i); };
  const seg = (name, list, now, on) => { const box = el('div', { class: 'seg', role: 'group', 'aria-label': name }, ...list.map(([id, text]) => el('button', { type: 'button', text, class: id === now ? 'on' : '', 'aria-pressed': String(id === now), on: { click: e => { for (const b of box.children) { b.classList.toggle('on', b === e.currentTarget); b.setAttribute('aria-pressed', b === e.currentTarget); } GS.sfx('click'); on(id); } } }))); return box; };

  // for people who use keys: arrows move a small frame over the picture, Enter puts something there
  function cursor(c, cols, rows, act) { const q = { i: cols >> 1, j: rows >> 1, on: false }, show = v => { q.on = v; if (App.now) App.now.dirty = true; }; c.tabIndex = 0; c.addEventListener('focus', () => show(c.matches(':focus-visible'))); c.addEventListener('blur', () => show(false)); c.addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { q.i = (q.i + d[0] + cols) % cols; q.j = (q.j + d[1] + rows) % rows; } else if (e.key === 'Enter' || e.key === ' ') act(q.i, q.j); else return; show(true); e.preventDefault(); }); return q; }
  // P (or the space bar when nothing is chosen) starts and pauses
  addEventListener('keydown', e => { const a = document.activeElement, free = !a || a === document.body; if (e.ctrlKey || e.metaKey || e.altKey || a && /INPUT|TEXTAREA/.test(a.tagName) && a.type !== 'range' || document.querySelector('dialog[open]') || !App.now || !App.now.toggle) return; if (e.key.toLowerCase() === 'p' || e.key === ' ' && free) { App.now.toggle(); e.preventDefault(); } });

  // a window on top of the page
  function win(title, ...kids) { const d = el('dialog', { 'aria-label': title }, el('h2', { text: title }), el('button', { class: 'icon-btn shut', 'aria-label': 'Close', text: '✕', on: { click: () => d.close() } }), ...kids); d.addEventListener('click', e => { if (e.target === d) d.close(); }); d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); return d; }

  // ----- rooms -----
  function room(id, r) { rooms[id] = r; order.push(id); }
  function open(id) {
    if (!rooms[id]) id = order[0]; const r = rooms[id], old = App.now; if (old === r) return; if (old) { old.box.classList.remove('on'); old.low.classList.remove('on'); if (old.hide) old.hide(); }
    if (!r.box) { r.box = el('div', { class: 'room' }); r.low = el('div', { class: 'under' }); $('#bench').append(r.box); $('#under').append(r.low); r.make(r.box, r.low); }
    App.now = r; r.box.classList.add('on'); r.low.classList.add('on'); r.dirty = true; $('#bench').classList.remove('many'); $('#bench').dataset.room = id; face.busy = false; face.x = face.y = 0; for (const b of $('#rooms').children) { const on = b.dataset.id === (r.quiet ? 'draw' : id); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
    save.room = id; keep(); r.show();
  }
  function tick(t) { requestAnimationFrame(tick); if (document.hidden || !App.now) return; drawFace(t); const r = App.now; if (r.frame) r.frame(t); }
  function begin() {
    colors(); const bar = $('#rooms');
    for (const id of order) if (!rooms[id].quiet) bar.append(el('button', { type: 'button', 'data-id': id, on: { click: () => { GS.sfx('click'); open(id); } } }, el('span', { text: rooms[id].icon, 'aria-hidden': 'true' }), rooms[id].name));
    bar.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const n = bar.children.length, i = ([...bar.children].findIndex(b => b.classList.contains('on')) + d + n) % n; open(bar.children[i].dataset.id); bar.children[i].focus(); e.preventDefault(); });
    App.stars(); open(location.hash.startsWith('#nib=') || rooms[save.room] && rooms[save.room].quiet ? 'draw' : save.room); if (document.fonts) document.fonts.ready.then(colors); requestAnimationFrame(tick);
  }
  return { TINT, C, face, save, keep, calm, pen, block, say, drawNet, drawInk, thumb, paper, stepper, slider, seg, cursor, lit, teach, quit, win, room, rooms, open, begin, star() {}, stars() {}, now: null };
})();
