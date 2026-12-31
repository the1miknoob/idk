// Charts: how thick a plate each shell gets through, by distance and by tilt, and a map of both for one plate (worked out with the formulas)
'use strict';
(() => {
  const { AR, el, side, btn, slider, info, art } = App, SER = ['#2f6bff', '#e2703a', '#1f9d63'], PICK = ['ap75', 'ap88', 'ap122', 'cr76', 'ds105', 'fs2', 'fs3', 'heat75', 'heat120'];
  let on = ['ap88', 'cr76', 'heat75'], data = null, g = 'ap88', T = 100, my = 0, cs = [], point = [null, null], cell = null, foot = [];
  const nice = m => { for (const s of [50, 100, 200, 250, 500, 1000]) if (m / s <= 6) return s; return 2000; };
  function setup(c) { const b = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); c.width = b.width * d; c.height = b.height * d; const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.font = '500 12.5px Rubik, sans-serif'; return [x, b.width, b.height]; }
  function lines(k, rows, xs, unit) {
    const [c, w, h] = setup(cs[k]), C = (Film.colors(), Film.C), L = 44, B = h - 30, top = Math.max(...rows.flat(), 50) * 1.08, st = nice(top), X = i => L + i / (xs.length - 1) * (w - L - 24), Y = v => B - v / top * (B - 12);
    c.fillStyle = C.surface; c.fillRect(0, 0, w, h); c.strokeStyle = C.line; c.fillStyle = C.muted; c.textAlign = 'right'; c.textBaseline = 'middle'; for (let v = 0; v <= top; v += st) { c.beginPath(); c.moveTo(L, Y(v)); c.lineTo(w - 10, Y(v)); c.stroke(); c.fillText(v, L - 7, Y(v)); }
    c.textAlign = 'center'; xs.forEach((x, i) => { if (i % (k ? 3 : 2) === 0) c.fillText(x + (i ? '' : unit), X(i) + (i ? 0 : 8), h - 14); });
    rows.forEach((r, j) => { c.strokeStyle = SER[j]; c.lineWidth = 3.5; c.lineJoin = 'round'; c.beginPath(); r.forEach((v, i) => (i ? c.lineTo(X(i), Y(v)) : c.moveTo(X(i), Y(v)))); c.stroke(); });
    const i = point[k] == null ? null : Math.max(0, Math.min(xs.length - 1, Math.round((point[k] - L) / (w - L - 24) * (xs.length - 1)))); if (i !== null) { c.strokeStyle = C.muted; c.lineWidth = 1; c.beginPath(); c.moveTo(X(i), 8); c.lineTo(X(i), B); c.stroke(); rows.forEach((r, j) => { c.fillStyle = SER[j]; c.beginPath(); c.arc(X(i), Y(r[i]), 5.5, 0, 7); c.fill(); }); }
    foot[k].textContent = ''; on.forEach((id, j) => foot[k].append(el('span', {}, el('i', { style: 'background:' + SER[j] }), `${info(id)[1]}: ${Math.round(rows[j][i || 0])} mm`))); foot[k].append(el('span', { cls: 'muted', text: k ? `at ${xs[i || 0]}°` : `at ${xs[i || 0]} m` }));
  }
  const best = (d, a) => { const G = data.grid, i = Math.min(5.999, d / 500), j = Math.min(6.999, a / 10), i0 = Math.floor(i), j0 = Math.floor(j), u = i - i0, v = j - j0; return (G[i0][j0] * (1 - u) + G[i0 + 1][j0] * u) * (1 - v) + (G[i0][j0 + 1] * (1 - u) + G[i0 + 1][j0 + 1] * u) * v; };
  const NX = 30, NY = 14;
  function map() {
    const [c, w, h] = setup(cs[2]), C = Film.C, L = 44, B = h - 30, cw = (w - L - 10) / NX, ch = (B - 8) / NY; c.fillStyle = C.surface; c.fillRect(0, 0, w, h);
    for (let x = 0; x < NX; x++) for (let y = 0; y < NY; y++) { const b = best((x + 0.5) * 100, (y + 0.5) * 5); c.fillStyle = b >= T * 1.3 ? '#e5484d' : b >= T ? '#f58a2c' : b >= T * 0.75 ? '#8fc46a' : '#30a46c'; c.fillRect(L + x * cw, B - (y + 1) * ch, cw - 1.5, ch - 1.5); }
    c.fillStyle = C.muted; c.textBaseline = 'middle'; c.textAlign = 'right'; for (let a = 0; a <= 60; a += 20) c.fillText(a + '°', L - 7, B - a / 5 * ch - (a ? 0 : 7)); c.textAlign = 'center'; for (let d = 500; d <= 2500; d += 1000) c.fillText(d + ' m', L + d / 100 * cw, h - 14);
    if (cell) { c.strokeStyle = C.text; c.lineWidth = 3; c.strokeRect(L + cell[0] * cw - 1, B - (cell[1] + 1) * ch - 1, cw + 1, ch + 1); }
    foot[2].textContent = ''; if (cell) { const d = cell[0] * 100 + 50, a = cell[1] * 5 + 2; foot[2].append(el('span', { text: `${d} m, tilted ${a}°: ${best(d, a) >= T ? 'goes through' : 'the plate holds'}` }), btn('🔥 Fire this one', () => App.open('range', { A: { p: g, t: T, a, d, m: 'rha', r: '' } }), 'gold')); } else for (const [col, t] of [['#e5484d', 'goes through'], ['#f58a2c', 'just about'], ['#8fc46a', 'just holds'], ['#30a46c', 'holds']]) foot[2].append(el('span', {}, el('i', { style: 'background:' + col }), t));
  }
  const draw = () => { if (!data || !cs[0].isConnected) return; lines(0, data.dist, [...Array(11)].map((_, i) => i * 300), ' m'); lines(1, data.tilt, [...Array(16)].map((_, i) => i * 5), '°'); map(); };
  function load() { const id = ++my; App.Lab.calc('chart', { shells: on, grid: g }).then(r => { if (id === my) { data = r; draw(); } }); }
  App.modes.charts = {
    flat: true, theme: draw,
    open() {
      side.textContent = ''; data = null; foot = [0, 1, 2].map(() => el('div', { cls: 'key-map', style: 'min-height:44px;align-items:center' })); cs = ['Chart: thickness by distance', 'Chart: thickness by tilt', 'Map of distance and tilt'].map(t => el('canvas', { role: 'img', 'aria-label': t }));
      const picks = el('div', { cls: 'picks', role: 'group', 'aria-label': 'Shells to compare (up to three)' }); for (const id of PICK) picks.append(el('button', { type: 'button', text: info(id)[1], cls: on.includes(id) ? 'on' : '', 'aria-pressed': String(on.includes(id)), on: { click: e => { const b = e.currentTarget; if (on.includes(id)) { if (on.length < 2) return; on = on.filter(x => x !== id); } else { if (on.length > 2) { const o = on.shift(); [...picks.children][PICK.indexOf(o)].classList.remove('on'); } on.push(id); } b.classList.toggle('on', on.includes(id)); for (const [i, q] of [...picks.children].entries()) q.setAttribute('aria-pressed', on.includes(PICK[i])); load(); } } }));
      const gs = el('select', { 'aria-label': 'Shell for the map', on: { change: () => { g = gs.value; load(); } } }, ...PICK.map(id => el('option', { value: id, text: info(id)[1] }))); gs.value = g;
      const card = (t, p, k, ...more) => el('div', { cls: 'panel' }, el('h2', { text: t }), el('p', { cls: 'fact', text: p }), ...more, cs[k], foot[k]);
      side.append(el('div', {}, el('div', { cls: 'lab', text: 'Compare up to three shells' }), picks), el('div', { cls: 'charts' }, card('Far away, thinner plates', 'The thickest upright steel plate it still gets through, in mm.', 0), card('Tilt helps a lot', 'The same, but close up and with the plate tilted more and more.', 1), card('Does this plate hold?', 'Tap a square, then fire that shot.', 2, gs, slider('Plate', 10, 500, 5, T, v => v + ' mm of steel', v => { T = v; if (data) map(); }))), el('p', { cls: 'fact', text: 'These charts come from classic formulas, not from the block simulation. They can disagree a bit near the limit, just like real tests do.' }));
      cs.forEach((c, k) => { const f = e => { const b = c.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; if (!data) return; if (k < 2) { point[k] = x; draw(); } else { const cw = (b.width - 54) / NX, ch = (b.height - 38) / NY; cell = [Math.max(0, Math.min(NX - 1, Math.floor((x - 44) / cw))), Math.max(0, Math.min(NY - 1, Math.floor((b.height - 30 - y) / ch)))]; map(); } }; c.addEventListener('pointerdown', f); if (k < 2) c.addEventListener('pointermove', f); }); load();
    },
  };
  addEventListener('resize', () => { if (App.mode === App.modes.charts) draw(); });
})();
