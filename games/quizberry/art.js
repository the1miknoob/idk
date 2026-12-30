// Quizberry: everything you can look at. Bery (the berry with eyes), flags, outlines and the map you tap on.
(function () {
  'use strict';
  const Art = window.QArt = {}, $c = document.createElement('canvas').getContext('2d');
  // ---------- Bery ----------
  const MOUTH = { idle: '<path d="M41 62q9 7 18 0" fill="none" stroke="#21164f" stroke-width="4.5" stroke-linecap="round"/>', happy: '<path d="M37 59h26q-2 15-13 15T37 59z" fill="#21164f"/><path d="M43 69q7-5 14 0-3 5-7 5t-7-5z" fill="#ff8fa3"/>', sad: '<path d="M41 68q9-8 18 0" fill="none" stroke="#21164f" stroke-width="4.5" stroke-linecap="round"/>', wow: '<ellipse cx="50" cy="66" rx="6" ry="7.5" fill="#21164f"/>' };
  Art.berry = (mood = 'idle', extra = '') => `<svg class="berry ${mood}" viewBox="0 0 100 100" aria-hidden="true"><rect x="8" y="20" width="84" height="78" rx="33" fill="#3a2a94"/><rect x="8" y="16" width="84" height="76" rx="33" fill="#6a54e0"/><path d="M18 40q4-17 22-20" fill="none" stroke="#a698ff" stroke-width="6" stroke-linecap="round"/>
    <path d="M50 3l7 10 12-4-3 11 9 7-13 2q-12 5-24 0l-13-2 9-7-3-11 12 4z" fill="#33a852"/><path d="M50 3l7 10 12-4-3 11 9 7-13 2-12 2z" fill="#278a42"/>
    <g>${[33, 67].map(x => `<ellipse cx="${x}" cy="47" rx="11" ry="${mood === 'wow' ? 13 : 12}" fill="#fff"/><circle cx="${x + (mood === 'sad' ? -2 : 1)}" cy="${mood === 'sad' ? 52 : 49}" r="6" fill="#21164f"/><circle cx="${x + 3}" cy="46" r="2" fill="#fff"/><ellipse class="lid" cx="${x}" cy="47" rx="12" ry="13" fill="#6a54e0" style="transform:scaleY(0)"/>`).join('')}</g>${MOUTH[mood] || MOUTH.idle}<circle cx="21" cy="62" r="5" fill="#ff8fa3" opacity=".7"/><circle cx="79" cy="62" r="5" fill="#ff8fa3" opacity=".7"/>${extra === 'cool' ? '<path d="M14 40h72v5q-3 15-16 15-11 0-15-13-5-3-10 0-4 13-15 13-13 0-16-15z" fill="#16131f"/><path d="M24 46l9 0M61 46l9 0" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>' : ''}</svg>`;

  // ---------- files that are only loaded when a question needs them ----------
  let flags = null, shapes = null; const wait = {};
  const load = (name, then) => wait[name] || (wait[name] = fetch(name + '.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(then).catch(e => { delete wait[name]; throw e; }));
  Art.needFlags = () => load('flags', j => { flags = j; });
  Art.needShapes = () => load('shapes', j => { shapes = decode(j); });
  Art.ready = { flags: () => !!flags, shapes: () => !!shapes };
  Art.flag = (id, name) => { const f = flags && flags[id]; return f ? `<svg class="flag" viewBox="${f[0]}" ${name ? `role="img" aria-label="${name}"` : 'aria-hidden="true"'}>${f[1]}</svg>` : ''; };

  // Turns the packed borders back into points
  function decode(S) {
    const arcs = S.arcs.map(s => { const o = []; let i = 0, x = 0, y = 0; const read = () => { let r = 0, k = 0, b; do { b = s.charCodeAt(i++) - 63; r |= (b & 31) << k; k += 5; } while (b >= 32); return r & 1 ? ~(r >> 1) : r >> 1; }; while (i < s.length) { x += read(); y += read(); o.push([x / 100, y / 100]); } return o; });
    const line = r => { const o = []; r.forEach(i => { const a = i < 0 ? arcs[~i].slice().reverse() : arcs[i]; a.forEach((p, k) => { if (k || !o.length) o.push(p); }); }); return o; };
    const box = ring => ring.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [1e9, 1e9, -1e9, -1e9]), out = { c: {}, o: S.o.map(p => p.map(line)) };
    for (const id in S.c) { const polys = S.c[id].map(p => p.map(line)); out.c[id] = { id, polys, boxes: polys.map(p => box(p[0])), main: box(polys[0][0]) }; }
    return out;
  }
  Art.shape = id => {   // only the main land and islands close to it, so the outline is big
    const c = shapes && shapes.c[id]; if (!c) return ''; const [a, b, x, y] = c.main, pad = Math.max(x - a, y - b) * .28, use = c.polys.filter((p, i) => { const q = c.boxes[i]; return q[0] > a - pad && q[2] < x + pad && q[1] > b - pad && q[3] < y + pad; });
    let B0 = [1e9, 1e9, -1e9, -1e9]; const co = Math.cos((b + y) / 2 * Math.PI / 180), d = use.map(p => p.map(r => 'M' + r.map(q => { const X = q[0] * co * 20, Y = -q[1] * 20; B0 = [Math.min(B0[0], X), Math.min(B0[1], Y), Math.max(B0[2], X), Math.max(B0[3], Y)]; return X.toFixed(1) + ' ' + Y.toFixed(1); }).join('L') + 'z').join('')).join('');
    return `<svg class="shape" viewBox="${B0[0]} ${B0[1]} ${B0[2] - B0[0]} ${B0[3] - B0[1]}" role="img" aria-label="The outline of a country"><path fill-rule="evenodd" d="${d}"/></svg>`;
  };

  // ---------- the map: shows a part of the world with the country somewhere in it ----------
  Art.map = (box, target, seed, done, say) => {
    const cv = box.appendChild(document.createElement('canvas')), g = cv.getContext('2d'), c = shapes.c[target]; cv.tabIndex = 0; cv.setAttribute('role', 'application'); cv.setAttribute('aria-label', 'Map. Move the cross with the arrow keys, Enter chooses.');
    let W = 0, H = 0, s = 1, lon, lat, co, over = null, cross = null, state = null; const small = [];
    const [a, b, x, y] = c.main, midLat = (b + y) / 2;
    const X = q => W / 2 + (q - lon) * co * s, Y = q => H / 2 - (q - lat) * s;
    function fit() {
      const R = box.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); W = R.width; H = R.height; if (!W) return; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cw = (x - a) * Math.cos(midLat * Math.PI / 180), ch = y - b, side = Math.max(14, Math.min(120, Math.max(cw, ch) * 3.1)), r = Quiz.rng(seed); s = Math.min(W, H) / side;
      const offX = (r() - .5) * Math.max(0, W / s - cw) * .62, offY = (r() - .5) * Math.max(0, H / s - ch) * .55; lat = Math.max(-58 + H / s / 2, Math.min(80 - H / s / 2, midLat + offY)); if (H / s > 138) lat = 12; co = Math.cos(Math.min(62, Math.abs(lat)) * Math.PI / 180); lon = (a + x) / 2 + offX / co;
      small.length = 0; for (const id in shapes.c) { const m = shapes.c[id].main, w = Math.max((m[2] - m[0]) * co, m[3] - m[1]) * s, px = X((m[0] + m[2]) / 2), py = Y((m[1] + m[3]) / 2); if (w < 15 && px > 4 && py > 4 && px < W - 4 && py < H - 4) small.push({ id, px, py }); }
      draw();
    }
    const path = polys => { g.beginPath(); for (const p of polys) for (const r of p) { r.forEach((q, i) => i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1]))); g.closePath(); } };
    function draw() {
      if (!W) return; const dark = document.documentElement.dataset.theme === 'dark'; g.fillStyle = dark ? '#17324d' : '#bfe3f7'; g.fillRect(0, 0, W, H); g.lineJoin = 'round';
      g.fillStyle = dark ? '#33485a' : '#dfe6e0'; path(shapes.o); g.fill();
      for (const id in shapes.c) { const k = shapes.c[id], m = k.boxes; if (!m.some(q => X(q[2]) > 0 && X(q[0]) < W && Y(q[1]) > 0 && Y(q[3]) < H)) continue; path(k.polys); g.fillStyle = state && id === target ? '#0b7f4d' : state && id === state.pick ? '#cf1f3c' : id === over ? '#ffc21a' : dark ? '#5b7f63' : '#8fcf8a'; g.fill('evenodd'); g.lineWidth = 1.1; g.strokeStyle = dark ? '#17324d' : '#fff'; g.stroke(); }
      small.forEach(q => { g.beginPath(); g.arc(q.px, q.py, 9, 0, 7); g.lineWidth = 2; g.strokeStyle = state && q.id === target ? '#0b7f4d' : state && q.id === state.pick ? '#cf1f3c' : q.id === over ? '#a86f00' : dark ? '#cfe3d2' : '#3c6b45'; g.stroke(); });
      if (state) { label(target, '#075a36'); if (state.pick && state.pick !== target) label(state.pick, '#93142a'); }
      if (cross && !state) { g.strokeStyle = '#d11'; g.lineWidth = 3; g.beginPath(); g.moveTo(cross[0] - 13, cross[1]); g.lineTo(cross[0] + 13, cross[1]); g.moveTo(cross[0], cross[1] - 13); g.lineTo(cross[0], cross[1] + 13); g.stroke(); }
    }
    function label(id, color) { const m = shapes.c[id].main, t = Quiz.C[id].name; g.font = '700 15px Rubik, sans-serif'; const w = g.measureText(t).width + 16, px = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, X((m[0] + m[2]) / 2))), top = Math.max(16, Math.min(H - 16, Y((m[1] + m[3]) / 2) + (id === target ? 0 : 0))); const py = id !== target && state.y && Math.abs(state.y - top) < 28 && Math.abs(state.x - px) < (w + state.w) / 2 ? (state.y > H / 2 ? state.y - 30 : state.y + 30) : top; if (id === target) Object.assign(state, { x: px, y: py, w }); g.fillStyle = color; g.beginPath(); g.roundRect(px - w / 2, py - 13, w, 26, 8); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, px, py + 1); }
    function at(px, py, reach) { let best = null, bd = reach; small.forEach(q => { const d = Math.hypot(q.px - px, q.py - py); if (d < Math.max(11, bd * .6)) { bd = d; best = q.id; } }); if (best) return best; for (const id in shapes.c) { const k = shapes.c[id]; if (!k.boxes.some(m => px > X(m[0]) - 2 && px < X(m[2]) + 2 && py > Y(m[3]) - 2 && py < Y(m[1]) + 2)) continue; path(k.polys); $c.setTransform(1, 0, 0, 1, 0, 0); if (g.isPointInPath(px * g.getTransform().a, py * g.getTransform().a, 'evenodd')) return id; } return null; }
    const spot = e => { const R = cv.getBoundingClientRect(); return [e.clientX - R.left, e.clientY - R.top]; };
    const choose = id => { if (state || !id) return; over = id; draw(); done(id); };
    cv.addEventListener('pointermove', e => { if (state || e.pointerType === 'touch') return; const id = at(...spot(e), 14); if (id !== over) { over = id; draw(); } });
    cv.addEventListener('click', e => { if (state) return; const id = at(...spot(e), 26); if (!id) return; if (e.pointerType === 'touch' && over !== id) { over = id; draw(); say(id); } else choose(id); });
    cv.addEventListener('keydown', e => { const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (state) return; if (m) { e.preventDefault(); cross = cross || [W / 2, H / 2]; const k = e.shiftKey ? 34 : 13; cross = [Math.max(3, Math.min(W - 3, cross[0] + m[0] * k)), Math.max(3, Math.min(H - 3, cross[1] + m[1] * k))]; over = at(cross[0], cross[1], 14); draw(); } else if (e.key === 'Enter' && cross) { e.preventDefault(); e.stopPropagation(); choose(over); } });
    const ro = new ResizeObserver(fit); ro.observe(box); fit();
    return { show(pick) { state = { pick }; over = null; draw(); }, pick: () => choose(over), draw, stop: () => ro.disconnect(), spotOf: id => { const m = shapes.c[id].main, R = cv.getBoundingClientRect(); const q = small.find(z => z.id === id); if (q) return [R.left + q.px, R.top + q.py]; for (let i = 0; i < 900; i++) { const px = X(m[0] + (m[2] - m[0]) * ((i * .618) % 1)), py = Y(m[1] + (m[3] - m[1]) * ((i * .379) % 1)); if (px > 0 && py > 0 && px < W && py < H && at(px, py, 0) === id) return [R.left + px, R.top + py]; } return null; } };
  };
  Art.pic = p => p.flag ? Art.flag(p.flag, 'A flag') : p.shape ? Art.shape(p.shape) : p.draw && Art.draw && Art.draw[p.draw] ? Art.draw[p.draw](p) : '';
})();
