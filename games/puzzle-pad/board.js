'use strict';
// The board: one drawing (SVG) that every kind of puzzle puts its cells into.
// It takes care of fingers, mouse and arrow keys, zooming, the colors of a hint and the little waves. One cell is 40 units wide.
const B = (() => {
  const NS = 'http://www.w3.org/2000/svg', PAD = 4, box = document.getElementById('board'), { range } = PP;
  const el = (tag, at, to) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (to) to.append(e); return e; };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  let G = null, V, geo, svg, main, layer, over, ring, fx, clip, rows = [], cols = [], cells = [], last = [], lastOver = '', lastClue = [];
  let W = 0, H = 0, s0 = 1, z = 1, tx = 0, ty = 0, LS = 0, TS = 0, byKeys = false;

  function open(view, game) {
    V = view; G = game; geo = V.size(G.P); z = 1; tx = ty = 0; last = []; lastOver = ''; lastClue = []; touches.clear(); stroke = pinch = null;
    geo.left = geo.left || 0; geo.top = geo.top || 0;
    box.textContent = ''; svg = el('svg', { 'aria-hidden': 'true' }, box);   // (the box has the name; what's under the cursor is said out loud)
    clip = el('rect', {}, el('clipPath', { id: 'pp-clip' }, svg));
    main = el('g', {}, el('g', { 'clip-path': 'url(#pp-clip)' }, svg));
    el('g', {}, main).innerHTML = V.under ? V.under(G.P, geo) : '';
    layer = el('g', {}, main); over = el('g', { class: 'over' }, main);
    ring = el('rect', { class: 'ring', width: 40, height: 40, rx: 7 }, main); fx = el('g', { class: 'fx' }, main);
    cells = range(V.count ? V.count(G.P) : geo.X.length * geo.Y.length).map(i => { const [x, y] = at(i); return el('g', { class: 'in' }, el('g', { class: 'cell', transform: `translate(${x} ${y})` }, layer)); });
    rows = V.clue ? geo.Y.map(() => el('g', { class: 'clue' }, svg)) : []; cols = V.clue ? geo.X.map(() => el('g', { class: 'clue' }, svg)) : [];
    if (W) fit(W, H); draw();
  }
  const at = i => geo.at ? geo.at(i) : [geo.X[i % geo.X.length], geo.Y[i / geo.X.length | 0]];
  const units = () => geo ? [geo.left + geo.W + 2 * PAD, geo.top + geo.H + 2 * PAD] : [1, 1];

  // as big as the room allows (the page tells us how much there is)
  function fit(w, h) {
    if (!geo) return; const [uw, uh] = units(); s0 = Math.min(w / uw, h / uh, (V.max || (geo.W < 280 ? 92 : 64)) / 40);
    W = Math.floor(uw * s0); H = Math.floor(uh * s0); svg.setAttribute('width', W); svg.setAttribute('height', H); box.style.width = W + 'px'; box.style.height = H + 'px'; place();
  }
  function place() {
    const s = s0 * z, k = z > 1 ? Math.max(s0, Math.min(s, .56)) : s0;   // (numbers beside the board don't grow as much as the cells, so more of the picture fits)
    LS = geo.left * k; TS = geo.top * k;
    const mw = W - LS, mh = H - TS, fw = (geo.W + 2 * PAD) * s, fh = (geo.H + 2 * PAD) * s;
    tx = fw <= mw + 1 ? (mw - fw) / 2 : clamp(tx, mw - fw, 0); ty = fh <= mh + 1 ? (mh - fh) / 2 : clamp(ty, mh - fh, 0);
    main.setAttribute('transform', `translate(${LS + tx + PAD * s} ${TS + ty + PAD * s}) scale(${s})`);
    const m = z > 1 ? 0 : 8; clip.setAttribute('x', LS - m); clip.setAttribute('y', TS - m); clip.setAttribute('width', mw + 2 * m); clip.setAttribute('height', mh + 2 * m);
    const put = (g, x, y, on) => { g.setAttribute('transform', `translate(${x} ${y}) scale(${k})`); g.style.display = on ? '' : 'none'; };
    rows.forEach((g, r) => { const y = TS + ty + (PAD + geo.Y[r] + 20) * s; put(g, LS, y, y > TS + 4 && y < H - 3); });
    cols.forEach((g, c) => { const x = LS + tx + (PAD + geo.X[c] + 20) * s; put(g, x, TS, x > LS + 4 && x < W - 3); });
  }

  // only what looks different from before is drawn again
  function draw() {
    if (!G) return;
    cells.forEach((g, i) => { const t = V.cell(i, G); if (t !== last[i]) { g.innerHTML = t; last[i] = t; } });
    if (V.after) V.after(G, cells);
    const o = V.over ? V.over(G, geo) : ''; if (o !== lastOver) { over.innerHTML = o; lastOver = o; }
    if (V.clue) rows.concat(cols).forEach((g, i) => { const t = V.clue(i, G, geo); if (t !== lastClue[i]) { g.innerHTML = t; lastClue[i] = t; } });
    const on = G.sel >= 0 && !G.done && (V.ring || byKeys) && !(V.noRing && !byKeys); ring.style.display = on ? '' : 'none';
    if (on) { const [x, y] = V.ringAt ? V.ringAt(G.sel, G) : at(G.sel); ring.setAttribute('x', x); ring.setAttribute('y', y); }
  }
  // extra colors of a cell: what the hint talks about, and mistakes
  let plain = false;   // (true while drawing for paper)
  const cls = i => {
    if (plain || !G) return ''; const h = G.hint; let c = '';
    if (h) c = h.at.includes(i) ? ' at' : h.mid && h.mid.includes(i) ? ' mid' : h.see && h.see.includes(i) ? ' see' : ' dim';
    return G.bad && G.bad.includes(i) ? c + ' bad' : c;
  };

  // a wave of little jumps, starting at one cell
  function wave(list, from, step = 34) {
    if (GS.calm()) return; const [x0, y0] = at(Math.max(0, from));
    list.forEach(i => { const g = cells[i]; if (!g) return; const [x, y] = at(i), d = Math.hypot(x - x0, y - y0) / 40 * step; g.style.animation = 'none'; void g.getBBox; requestAnimationFrame(() => { g.style.animation = `pp-pop .42s ${d | 0}ms both`; }); setTimeout(() => { g.style.animation = ''; }, d + 520); });
  }
  let tagTimer;
  function tag(i, text) {   // a little bubble over a cell (how many cells the finger has painted)
    clearTimeout(tagTimer); if (!text) { fx.textContent = ''; return; }
    const [x, y] = at(i), up = y > 60 || geo.top ? -26 : 66; fx.innerHTML = `<g transform="translate(${x + 20} ${y + up}) scale(${1 / Math.max(.55, s0 * z)})"><rect x="-19" y="-14" width="38" height="28" rx="8" class="tag"/><text y="6" class="tagtext">${text}</text></g>`;
    tagTimer = setTimeout(() => { fx.textContent = ''; }, 900);
  }

  // ---- zoom: two fingers, the zoom key, or Ctrl and the mouse wheel ----
  const top = () => Math.max(1, Math.min(6, 44 / (40 * s0)));
  function zoomTo(nz, x = W / 2, y = H / 2) {   // keep the spot under the fingers where it is
    const old = s0 * z, ux = (x - LS - tx) / old, uy = (y - TS - ty) / old; z = clamp(nz, 1, top());
    const s = s0 * z, k = z > 1 ? Math.max(s0, Math.min(s, .56)) : s0; tx = x - geo.left * k - ux * s; ty = y - geo.top * k - uy * s; place();
  }
  function show(i) {   // bring a cell into view (when you move with the arrow keys)
    if (z <= 1) return; const s = s0 * z, [x, y] = at(i), a = (x + PAD) * s + tx, b = (y + PAD) * s + ty, m = 50 * s, mw = W - LS, mh = H - TS;
    if (a < 10 * s) tx += 10 * s - a; else if (a + m > mw) tx -= a + m - mw; if (b < 10 * s) ty += 10 * s - b; else if (b + m > mh) ty -= b + m - mh; place();
  }

  // ---- fingers and mouse ----
  const touches = new Map(); let stroke = null, pinch = null;
  const find = (a, u) => { if (u < -10 || u > a[a.length - 1] + 50) return -1; let i = 0; while (i < a.length - 1 && u > (a[i] + 40 + a[i + 1]) / 2) i++; return i; };
  const spot = e => { const r = svg.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  function hit(e, rough) {
    const [x, y] = spot(e), s = s0 * z; if (!rough && (x < LS - 6 || y < TS - 6)) return -1;
    const ux = (x - LS - tx) / s - PAD, uy = (y - TS - ty) / s - PAD; if (V.hit) return V.hit(ux, uy, G, geo);
    const c = find(geo.X, ux), r = find(geo.Y, uy); return c < 0 || r < 0 ? -1 : r * geo.X.length + c;
  }
  box.addEventListener('pointerdown', e => {
    if (!G || e.button > 2) return; byKeys = false; const p = spot(e); touches.set(e.pointerId, p); try { box.setPointerCapture(e.pointerId); } catch (_) { /* gone already */ }
    if (touches.size === 2) {
      if (stroke && !stroke.over && V.cancel) V.cancel(G); clearTimeout(stroke && stroke.timer); stroke = null;
      const [a, b] = [...touches.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; return;
    }
    const i = hit(e); stroke = { i, now: i, x: p[0], y: p[1], alt: e.button === 2 || e.ctrlKey, pan: i < 0 || (z > 1 && !V.drag), moved: false };
    if (G.done || G.frozen) { stroke.over = true; return; }
    if (i >= 0 && V.down && !stroke.pan) V.down(i, G, stroke);
    if (i >= 0 && V.hold && !stroke.alt) stroke.timer = setTimeout(() => { if (stroke && !stroke.moved) { stroke.over = true; GS.buzz(18); V.hold(i, G); } }, 360);
  });
  box.addEventListener('pointermove', e => {
    if (!G || !touches.has(e.pointerId)) return; const p = spot(e), old = touches.get(e.pointerId); touches.set(e.pointerId, p);
    if (pinch && touches.size === 2) {
      const [a, b] = [...touches.values()], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; tx += x - pinch.x; ty += y - pinch.y; pinch.x = x; pinch.y = y;
      zoomTo(pinch.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / Math.max(20, pinch.d), x, y); return;
    }
    if (!stroke) return;
    if (!stroke.moved && Math.hypot(p[0] - stroke.x, p[1] - stroke.y) > 9) { stroke.moved = true; clearTimeout(stroke.timer); }
    if (stroke.pan) { if (stroke.moved && z > 1) { tx += p[0] - old[0]; ty += p[1] - old[1]; place(); } return; }
    if (stroke.over || !V.drag) return;
    const i = hit(e, true); if (i >= 0 && i !== stroke.now) { stroke.now = i; V.drag(i, G, stroke); }
  });
  const end = e => {
    if (!touches.delete(e.pointerId)) return; if (pinch) { if (!touches.size) pinch = null; return; }
    const s = stroke; stroke = null; if (!s || !G) return; clearTimeout(s.timer); if (s.over) return;
    const same = !s.moved || hit(e) === s.i;
    if (e.type === 'pointerup' && s.i >= 0 && V.tap && same && !(s.pan && s.moved)) V.tap(s.i, G, s); if (V.up) V.up(G, s);
  };
  box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
  box.addEventListener('contextmenu', e => e.preventDefault());
  box.addEventListener('wheel', e => { if (!G || !e.ctrlKey || top() <= 1) return; e.preventDefault(); const [x, y] = spot(e); zoomTo(z * Math.exp(-e.deltaY / 200), x, y); }, { passive: false });

  // ---- arrow keys ---- (the page calls this for every key while a puzzle is open)
  function arrow(dx, dy, shift) {
    byKeys = true; if (V.steer) return V.steer(dx, dy, G); if (shift && V.shift) return V.shift(dx, dy, G); const w = geo.X.length, h = geo.Y.length;
    if (G.sel < 0) G.sel = V.start ? V.start(G) : 0; else if (V.arrow) V.arrow(dx, dy, G); else G.sel = ((G.sel / w | 0) + dy + h) % h * w + (G.sel % w + dx + w) % w;
    if (V.moved) V.moved(G); show(G.sel); draw(); GS.say(V.label(G.sel, G));
  }
  const where = i => `Row ${(i / geo.X.length | 0) + 1}, column ${i % geo.X.length + 1}: `;
  return { open, fit, units, draw, cls, wave, tag, zoomTo, show, arrow, where, at, el,
    get zoom() { return z; }, get canZoom() { return top() > 1.25; }, get maxZoom() { return top(); }, get cell() { return 40 * s0 * z; }, get geo() { return geo; }, set plain(on) { plain = on; }, set keys(on) { byKeys = on; }, get keys() { return byKeys; },
    point(i) { const r = svg.getBoundingClientRect(), s = s0 * z, [x, y] = at(i); return { x: r.left + LS + tx + (PAD + x + 20) * s, y: r.top + TS + ty + (PAD + y + 20) * s }; } };
})();
