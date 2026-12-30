/* 2048: how everything looks. Every tile is drawn once in the size it's needed and kept as a small picture. */
'use strict';
const Art = (() => {
  const { ICE, STAR, STONE, CRATE, CRATE2, HOLE } = Rules;
  // ✏️ EDIT: the color of every block, and the color of its number (2, 4, 8 … 2048, then the bigger ones)
  const COLORS = ['#eef1fa', '#c6d6ff', '#8fb4ff', '#2f6df0', '#1c45b8', '#0b7c86', '#15834a', '#a9d42f', '#ffc21a', '#ff8b2b', '#dc2a4b', '#7a35c9', '#b8277f', '#2b2f4a', '#ffffff', '#10162b', '#10162b'];
  const INK = '#10162b', inks = [INK, INK, INK, '#fff', '#fff', '#fff', '#fff', INK, INK, INK, '#fff', '#fff', '#fff', '#ffc21a', '#dc2a4b', '#7ff0c0', '#ff9ad5'];
  const TRAY = '#1b2444', SLOT = '#2a3663';
  // A theme: { name, line, colors: the ground of every tile, draw: a list of drawings (box from -50 to 50) }. The first one has only numbers. More of them are in themes.js
  const THEMES = { blocks: { name: 'Numbers', line: 'The normal blocks' } };
  const S = { theme: 'blocks', nums: true };
  const kind = v => v > ICE && v < STAR ? v - ICE : v, at = (l, k) => l[Math.min(k, l.length) - 1];
  const color = v => at((THEMES[S.theme] || {}).colors || COLORS, kind(v)), short = n => n >= 100000 ? Math.round(n / 1000) + 'k' : String(n);

  function box(c, x, y, w, h, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); }
  function comb(c, s, r = s * .12) {   // a honeycomb cell, s wide, with round corners
    const R = s / Math.sqrt(3), p = Array.from({ length: 6 }, (_, i) => [R * Math.sin(i * Math.PI / 3), -R * Math.cos(i * Math.PI / 3)]);
    c.beginPath(); p.forEach((a, i) => { const b = p[(i + 1) % 6], o = p[(i + 5) % 6]; if (!i) c.moveTo((a[0] + o[0]) / 2, (a[1] + o[1]) / 2); c.arcTo(a[0], a[1], b[0], b[1], r); }); c.closePath();
  }
  const form = (c, s, hex, k = 1) => hex ? comb(c, s * k) : box(c, -s * k / 2, -s * k / 2, s * k, s * k, Math.max(3, s * .11));

  function thing(c, v, s, hex) {   // everything that isn't a number
    const u = s / 100; c.save(); c.scale(u, u); c.lineJoin = c.lineCap = 'round';
    if (v === STONE) {
      c.fillStyle = '#4b5470'; form(c, 98, hex); c.fill(); c.save(); form(c, 98, hex); c.clip(); c.fillStyle = '#79839f'; c.fillRect(-50, -58, 100, 98); c.fillStyle = '#8f99b5'; c.beginPath(); c.moveTo(-50, -60); c.lineTo(50, -60); c.lineTo(14, -14); c.lineTo(-22, -6); c.lineTo(-50, 12); c.fill();
      c.strokeStyle = '#5a6482'; c.lineWidth = 4; c.beginPath(); c.moveTo(14, -14); c.lineTo(24, 12); c.lineTo(8, 40); c.moveTo(24, 12); c.lineTo(50, 20); c.moveTo(-22, -6); c.lineTo(-30, 24); c.stroke(); c.restore();
    } else if (v === CRATE || v === CRATE2) {
      c.fillStyle = '#7d4f22'; form(c, 94, hex); c.fill(); c.save(); form(c, 94, hex); c.clip(); c.fillStyle = '#c98d4e'; c.fillRect(-50, -60, 100, 98); c.strokeStyle = '#8f5d2b'; c.lineWidth = 5; c.beginPath(); for (const y of [-24, 2]) { c.moveTo(-50, y); c.lineTo(50, y); } c.stroke();
      c.lineWidth = 12; c.strokeStyle = '#a9702f'; c.beginPath(); c.moveTo(-40, 32); c.lineTo(40, -42); c.stroke();
      if (v === CRATE2) { c.fillStyle = '#5d6786'; c.fillRect(-32, -60, 13, 120); c.fillRect(19, -60, 13, 120); c.fillStyle = '#c9d1e6'; for (const x of [-25.5, 25.5]) for (const y of [-34, 24]) { c.beginPath(); c.arc(x, y, 3.6, 0, 7); c.fill(); } }
      else { c.strokeStyle = '#5b3816'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(-8, -48); c.lineTo(2, -30); c.lineTo(-8, -16); c.lineTo(4, -2); c.stroke(); }
      c.restore();
    } else if (v === HOLE) {
      for (const [r, f] of [[46, '#39477c'], [41, '#10183a'], [31, '#0a0f27'], [19, '#04060f']]) { c.fillStyle = f; c.beginPath(); c.arc(0, r === 46 ? 0 : 2, r, 0, 7); c.fill(); }
    } else if (v === STAR) {
      c.fillStyle = '#c98a00'; form(c, 100, hex); c.fill(); c.save(); form(c, 100, hex); c.clip(); c.fillStyle = '#fff3cf'; c.save(); c.translate(0, -8); form(c, 100, hex); c.fill(); c.restore(); c.restore(); star(c, 0, -3, 36, '#ffb400', '#c98a00');
    }
    c.restore();
  }
  function star(c, x, y, r, fill, edge) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .48 : r; c.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); } c.closePath(); c.fillStyle = fill; c.strokeStyle = edge; c.lineWidth = r * .14; c.lineJoin = 'round'; c.stroke(); c.fill(); }
  function tile(c, v, s, hex, o = S) {   // one tile, its middle at 0, 0
    if (v >= STAR) return thing(c, v, s, hex);
    const k = kind(v), T = THEMES[o.theme] || THEMES.blocks, ground = at(T.colors || COLORS, k), drawn = T.draw && T.draw[Math.min(k, T.draw.length) - 1], text = short(2 ** k), deep = s * .075;
    c.save(); form(c, s, hex); c.fillStyle = ground; c.fill(); c.fillStyle = 'rgba(8,12,30,.24)'; c.fill(); c.save(); form(c, s, hex); c.clip(); c.translate(0, -deep); form(c, s, hex); c.fillStyle = ground; c.fill();
    if (drawn) { c.save(); const z = s / 100 * (o.nums ? hex ? .7 : .82 : hex ? .8 : .94); c.translate(0, o.nums ? -s * (hex ? .06 : .085) : s * .02); c.scale(z, z); c.lineJoin = c.lineCap = 'round'; drawn(c); c.restore(); }
    c.restore(); c.textAlign = 'center'; c.textBaseline = 'middle';
    if (!drawn) { const n = text.length; c.fillStyle = T.colors ? '#fff' : at(inks, k); c.font = `800 ${s * (hex ? .9 : 1) * (n < 3 ? .42 : n < 4 ? .36 : n < 5 ? .3 : .24)}px Rubik, sans-serif`; try { c.letterSpacing = `${-s * .01}px`; } catch (e) {} c.fillText(text, 0, -s * .02); }
    else if (o.nums) { const f = Math.max(9, s * (text.length < 4 ? .2 : .175)); c.font = `800 ${f}px Rubik, sans-serif`; const w = c.measureText(text).width + f * .75, h = f * 1.32, y = (hex ? .335 : .395) * s - deep * .2; c.fillStyle = '#10162b'; box(c, -w / 2, y - h / 2, w, h, h * .38); c.fill(); c.fillStyle = '#fff'; c.fillText(text, 0, y + f * .05); }
    if (v > ICE) {   // frozen
      form(c, s, hex); c.save(); c.clip(); c.fillStyle = 'rgba(190,232,255,.52)'; c.fillRect(-s, -s, 2 * s, 2 * s); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = s * .035; c.beginPath(); c.moveTo(-s * .5, -s * .08); c.lineTo(-s * .08, -s * .5); c.moveTo(-s * .5, s * .08); c.lineTo(-s * .3, -s * .12); c.stroke(); c.restore(); form(c, s * .955, hex); c.strokeStyle = '#eaf8ff'; c.lineWidth = s * .06; c.stroke();
    }
    c.restore();
  }
  const kept = new Map();
  function sprite(v, s, hex, dpr) {   // the picture of a tile, with a little room around it
    const key = [v, s, hex, dpr, S.theme, S.nums].join('|'); let p = kept.get(key); if (p) return p;
    if (kept.size > 400) kept.clear();
    p = document.createElement('canvas'); p.width = p.height = Math.ceil(s * (hex ? 1.2 : 1.04) * dpr); const c = p.getContext('2d'); c.translate(p.width / 2, p.height / 2); c.scale(dpr, dpr); tile(c, v, s, hex); kept.set(key, p); return p;
  }
  // The tray under the tiles
  function ground(c, G, cells, X, Y, s, gap) {
    const full = !G.hex && G.N === G.wide * G.rows; c.fillStyle = TRAY;
    if (full) { box(c, X(0) - s / 2 - gap, Y(0) - s / 2 - gap, G.wide * (s + gap) + gap, G.rows * (s + gap) + gap, Math.max(6, s * .16)); c.fill(); }
    else for (let i = 0; i < G.N; i++) { c.save(); c.translate(X(i), Y(i)); form(c, s + gap * 2.6, G.hex); c.fill(); c.restore(); }
    for (let i = 0; i < G.N; i++) { c.save(); c.translate(X(i), Y(i)); if (cells[i] === STONE || cells[i] === HOLE) thing(c, cells[i], s, G.hex); else { c.fillStyle = SLOT; form(c, s, G.hex); c.fill(); } c.restore(); }
  }
  // Where the cells of a board are in a box of w × h
  function place(G, w, h, thin) {
    const gap = thin || Math.max(3, Math.round(Math.min(w, h) * .1 / Math.max(G.wide, G.rows))), side = gap * (G.hex ? 1.4 : 1), rows = G.hex ? (G.rows - 1) * .866 : G.rows - 1;
    const s = Math.min((w - 2 * side - (G.wide - 1) * gap) / G.wide, (h - 2 * side - rows * gap) / (rows + (G.hex ? 1.1547 : 1))), step = s + gap, ox = (w - (G.wide - 1) * step) / 2, oy = (h - rows * step) / 2;
    return { s, gap, step, X: i => ox + G.x[i] * step, Y: i => oy + G.y[i] * step };
  }
  // A small still picture of a board (maps, menus, what the computer thinks about)
  function mini(canvas, G, cells, plain) {
    const dpr = Math.min(2, devicePixelRatio || 1), w = canvas.clientWidth || +canvas.dataset.w || 80, h = canvas.clientHeight || w; if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    const c = canvas.getContext('2d'), p = place(G, w, h, Math.max(1, w * .02)); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h); ground(c, G, cells, p.X, p.Y, p.s, p.gap);
    for (let i = 0; i < G.N; i++) { const v = cells[i]; if (!v || v === STONE || v === HOLE) continue; c.save(); c.translate(p.X(i), p.Y(i)); if (plain && v < STAR) { form(c, p.s, G.hex); c.fillStyle = at(COLORS, kind(v)); c.fill(); } else tile(c, v, p.s, G.hex); c.restore(); }
  }
  return { S, THEMES, COLORS, TRAY, SLOT, color, tile, sprite, ground, place, mini, star, box, form, clear: () => kept.clear() };
})();
