'use strict';
/* Draw your own creature: press on a block and pull, a new block grows out of it, with a joint and a muscle. */
App.draw = (() => {
  const MAX = 12, VIEW = 2.7; let parts, sel = 0, undo = [], drag = null, cur = null, both = true, dlg = null, c = null, info = null, btns = {}, hint = '';
  const START = [{ p: 0, x1: -0.35, y1: 0.2, x2: 0.35, y2: 0.2, w: 0.4 }], snap = v => Math.round(v * 20) / 20, len = q => Math.hypot(q.x2 - q.x1, q.y2 - q.y1);
  const copy = () => JSON.parse(JSON.stringify(parts)), keep = () => { undo.push(copy()); if (undo.length > 60) undo.shift(); };
  const hit = (x, y, slack) => { let best = -1, bd = 1e9; parts.forEach((q, i) => { if (q.far) return; const dx = q.x2 - q.x1, dy = q.y2 - q.y1, t = Phys.clamp(((x - q.x1) * dx + (y - q.y1) * dy) / (dx * dx + dy * dy), 0, 1), d = Math.hypot(x - q.x1 - t * dx, y - q.y1 - t * dy) - q.w / 2 - (i ? 0.02 : 0); if (d < slack && d < bd) { bd = d; best = i; } }); return best; };
  function grow(p, x1, y1, x2, y2) {
    const l = Math.hypot(x2 - x1, y2 - y1), more = both ? 2 : 1; if (l < 0.13) return false; if (parts.length + more > MAX) { say(`That's enough: ${MAX} blocks at most.`); GS.sfx('error'); return false; } if (l > 1.3) { x2 = x1 + (x2 - x1) * 1.3 / l; y2 = y1 + (y2 - y1) * 1.3 / l; }
    keep(); const q = parts[p], e = Math.hypot(x1 - q.x2, y1 - q.y2) < Math.max(0.12, q.w * 0.6) && p; if (e) { x1 = q.x2; y1 = q.y2; }      // near the end: exactly at the end
    const w = +(p ? Math.max(0.09, q.w * 0.8) : 0.17).toFixed(3), n = parts.length, one = { p, x1, y1, x2, y2, w }; parts.push(one); if (both) { one.tw = n + 1; parts.push({ p: q.tw || p, x1, y1, x2, y2, w, far: 1, tw: n }); } else if (q.far) one.far = 1;
    sel = n; GS.sfx('place'); say(parts.length < 4 ? 'Nice. Pull from the end of it to add the next piece.' : ''); return true;
  }
  const kids = i => { const s = new Set([i]); parts.forEach((q, k) => { if (k && s.has(q.p)) s.add(k); }); return s; };
  function remove() { if (!sel) { say('The body has to stay. Tap a leg first.'); return; } keep(); const out = kids(sel); if (parts[sel].tw) for (const k of kids(parts[sel].tw)) out.add(k); const map = [], left = []; parts.forEach((q, i) => { if (!out.has(i)) { map[i] = left.length; left.push(q); } }); for (const q of left) { q.p = map[q.p] || 0; if (q.tw) { if (map[q.tw] === undefined) delete q.tw; else q.tw = map[q.tw]; } } parts = left; sel = 0; GS.sfx('pop'); say(''); }
  function thick(f) { keep(); for (const i of [sel, parts[sel].tw]) if (i !== undefined) parts[i].w = Phys.clamp(+(parts[i].w * f).toFixed(3), i ? 0.07 : 0.2, i ? 0.4 : 0.8); GS.sfx('click'); }
  function long(f) {
    keep(); for (const i of [sel, parts[sel].tw]) if (i !== undefined) { const q = parts[i], l = len(q), n = Phys.clamp(l * f, 0.13, 1.3), dx = (q.x2 - q.x1) / l * (n - l), dy = (q.y2 - q.y1) / l * (n - l), old = Object.assign({}, q); if (i) { q.x2 += dx; q.y2 += dy; } else { q.x1 -= dx / 2; q.y1 -= dy / 2; q.x2 += dx / 2; q.y2 += dy / 2; }
      parts.forEach((k, j) => { if (!j || k.p !== i) return; const t = ((k.x1 - old.x1) * (old.x2 - old.x1) + (k.y1 - old.y1) * (old.y2 - old.y1)) / (l * l), mx = i ? dx * t : dx * (t - 0.5), my = i ? dy * t : dy * (t - 0.5); for (const z of kids(j)) { parts[z].x1 += mx; parts[z].x2 += mx; parts[z].y1 += my; parts[z].y2 += my; } }); }
    GS.sfx('click');
  }
  const say = t => { hint = t; if (info) info.textContent = t || (parts.length < 2 ? 'Press on the block and pull: a leg grows out of it.' : `${parts.length} of ${MAX} blocks. Tap one to change it, pull from it to add more.`); };
  function paint() {
    const [x, w, h] = fit(c), S = Math.min(w, h * 1.25) / VIEW, X = v => w / 2 + v * S, Y = v => h * 0.42 - v * S; c.map = { S, x: w / 2, y: h * 0.42 };
    x.fillStyle = css('--bg'); x.fillRect(0, 0, w, h); x.fillStyle = css('--border'); for (let g = -20; g <= 20; g++) { x.fillRect(X(g * 0.2), 0, 1, h); x.fillRect(0, Y(g * 0.2), w, 1); }
    const low = Math.min(...parts.map(q => Math.min(q.y1, q.y2) - q.w / 2)); x.fillStyle = css('--good'); x.fillRect(0, Y(low), w, 5);
    const bar = (q, f, d) => { const l = len(q), a = Math.atan2(q.y1 - q.y2, q.x2 - q.x1); x.save(); x.translate((X(q.x1) + X(q.x2)) / 2, (Y(q.y1) + Y(q.y2)) / 2 + d); x.rotate(a); Art.blk(x, -(l + q.w) * S / 2, -q.w * S / 2, (l + q.w) * S, q.w * S, q.w >= 0.28 ? q.w * S * 0.3 : q.w * S / 2, f); x.restore(); };
    const k = Art.col(3); parts.forEach((q, i) => { if (q.far) { const o = Object.assign({}, q, { x1: q.x1 + 0.05, x2: q.x2 + 0.05 }); bar(o, k.fe, 3); bar(o, k.f, 0); } });
    parts.forEach((q, i) => { if (q.far) return; bar(q, k.e, 4); bar(q, k.a, 0); if (i === sel) { const l = len(q); x.save(); x.translate((X(q.x1) + X(q.x2)) / 2, (Y(q.y1) + Y(q.y2)) / 2); x.rotate(Math.atan2(q.y1 - q.y2, q.x2 - q.x1)); x.strokeStyle = css('--text'); x.lineWidth = 3; x.setLineDash([6, 5]); Art.rr(x, -(l + q.w) * S / 2 - 3, -q.w * S / 2 - 3, (l + q.w) * S + 6, q.w * S + 6, q.w * S * 0.4); x.stroke(); x.restore(); } });
    const b = parts[0], up = Math.abs(b.y2 - b.y1) > Math.abs(b.x2 - b.x1), z = Math.min(0.13, b.w * 0.3) * S; for (let i = 0; i < 2; i++) { const ex = up ? X(b.x2 + b.w * 0.22) - i * z * 1.45 : X(b.x2 + 0.02) - i * z * 1.45, ey = up ? Y(b.y2) : Y(b.y2 + b.w * 0.14); Art.blk(x, ex - z / 2, ey - z / 2, z, z, z * 0.3, '#fff'); Art.blk(x, ex - z * 0.05, ey - z * 0.22, z * 0.5, z * 0.5, z * 0.15, '#151b30'); }
    parts.forEach((q, i) => { if (i && !q.far) { x.fillStyle = '#fff'; x.beginPath(); x.arc(X(q.x1), Y(q.y1), 4.5, 0, 7); x.fill(); } });
    const line = drag && drag.on ? drag : cur && cur.from >= 0 ? { x1: cur.x1, y1: cur.y1, x2: cur.x, y2: cur.y } : null; if (line) { x.strokeStyle = css('--accent'); x.lineWidth = 0.13 * S; x.lineCap = 'round'; x.globalAlpha = 0.6; x.beginPath(); x.moveTo(X(line.x1), Y(line.y1)); x.lineTo(X(line.x2), Y(line.y2)); x.stroke(); x.globalAlpha = 1; }
    if (cur) { x.strokeStyle = css('--text'); x.lineWidth = 2; x.beginPath(); x.moveTo(X(cur.x) - 9, Y(cur.y)); x.lineTo(X(cur.x) + 9, Y(cur.y)); x.moveTo(X(cur.x), Y(cur.y) - 9); x.lineTo(X(cur.x), Y(cur.y) + 9); x.stroke(); }
    btns.undo.disabled = !undo.length; btns.del.disabled = !sel; btns.go.disabled = parts.length < 2;
  }
  const at = e => { const r = c.getBoundingClientRect(), m = c.map; return [Phys.clamp((e.clientX - r.left - m.x) / m.S, -1.4, 1.4), Phys.clamp((m.y - e.clientY + r.top) / m.S, -1.6, 1.4)]; };
  const done = f => () => { f(); say(hint); paint(); };
  function build() {
    c = el('canvas', { tabIndex: 0, class: 'pad', role: 'application', 'aria-label': 'Drawing area. Arrow keys move, Enter starts and ends a block.' }); info = el('p', { class: 'muted', role: 'status' });
    const B = (t, name, f) => el('button', { class: 'btn', title: name, 'aria-label': name, onclick: done(f) }, t); btns = { undo: B('↶ Undo', 'Undo', () => { if (undo.length) { parts = undo.pop(); sel = 0; } }), del: B('🗑', 'Delete this block', remove), go: el('button', { class: 'btn gold', onclick: learn }, '▶ Let it learn') };
    const like = el('select', { class: 'field', 'aria-label': 'Start from a ready one', onchange: () => { if (!like.value) return; keep(); parts = JSON.parse(JSON.stringify(Evo.BODIES[like.value])); twin(); sel = 0; like.value = ''; say(''); paint(); } }, el('option', { value: '' }, 'Start from…'), ...Object.keys(Evo.BODIES).map(k => el('option', { value: k }, NAMES[k])));
    dlg = el('dialog', { class: 'drawer', 'aria-label': 'Draw your own creature' }, el('div', { class: 'head' }, el('h2', {}, 'Draw your creature'), el('button', { class: 'icon-btn', 'aria-label': 'Close', onclick: () => dlg.close() }, '✕')), info, c,
      el('div', { class: 'keysrow' }, B('➕ Thicker', 'Thicker', () => thick(1.18)), B('➖ Thinner', 'Thinner', () => thick(1 / 1.18)), B('↔ Longer', 'Longer', () => long(1.15)), B('Shorter', 'Shorter', () => long(1 / 1.15)), btns.del, btns.undo), flip('Left and right leg', 'Every new leg gets a twin on the other side', both, v => { both = v; }), el('div', { class: 'foot' }, like, btns.go)); dlg.querySelector('.keysrow').children[2].textContent = 'Longer'; document.body.append(dlg);
    c.onpointerdown = e => { const [x, y] = at(e), i = hit(x, y, 0.09); cur = null; if (i < 0) { say('Start on a block, then pull.'); return; } sel = i; drag = { i, x1: snap(x), y1: snap(y), x2: x, y2: y, on: false, px: e.clientX, py: e.clientY }; const q = parts[i]; if (hit(drag.x1, drag.y1, 0) !== i) { drag.x1 = x; drag.y1 = y; } if (!i) { drag.x1 = Phys.clamp(drag.x1, Math.min(q.x1, q.x2) - q.w / 2 + 0.04, Math.max(q.x1, q.x2) + q.w / 2 - 0.04); } c.setPointerCapture(e.pointerId); say(''); paint(); };
    c.onpointermove = e => { if (!drag) return; const [x, y] = at(e); drag.x2 = snap(x); drag.y2 = snap(y); if (Math.hypot(e.clientX - drag.px, e.clientY - drag.py) > 12) drag.on = true; paint(); };
    c.onpointerup = () => { const d = drag; drag = null; if (d && d.on) grow(d.i, d.x1, d.y1, d.x2, d.y2); say(hint); paint(); }; c.onpointercancel = () => { drag = null; paint(); };
    c.onkeydown = e => { const m = { ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, 0.05], ArrowDown: [0, -0.05] }[e.key]; if (!m && e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Delete') return; e.preventDefault(); cur = cur || { x: 0, y: 0.1, from: -1 }; if (m) { cur.x = +(cur.x + m[0]).toFixed(2); cur.y = +(cur.y + m[1]).toFixed(2); } else if (e.key === 'Delete') remove(); else if (cur.from < 0) { const i = hit(cur.x, cur.y, 0.06); if (i < 0) say('Move the cross onto a block first.'); else { sel = i; cur.from = i; cur.x1 = cur.x; cur.y1 = cur.y; say('Now move to where the new block should end and press Enter.'); } } else { grow(cur.from, cur.x1, cur.y1, cur.x, cur.y); cur.from = -1; } paint(); };
    new ResizeObserver(() => dlg.open && paint()).observe(c); dlg.addEventListener('close', () => { if (App.was === false) App.pause(false); });
  }
  const twin = () => { const near = parts.map((q, i) => i).filter(i => i && !parts[i].far), far = parts.map((q, i) => i).filter(i => parts[i].far); far.forEach(f => { const q = parts[f], n = near.find(i => !parts[i].tw && ['x1', 'y1', 'x2', 'y2'].every(k => Math.abs(parts[i][k] - q[k]) < 1e-6)); if (n) { parts[n].tw = f; q.tw = n; } }); };
  function learn() {
    const b = checkBody(parts.map(q => { const o = Object.assign({}, q); for (const k of ['x1', 'y1', 'x2', 'y2', 'w']) o[k] = +o[k].toFixed(3); return o; })); if (!b) { say('Something about it is too big or too small.'); return; }
    App.set.own = b; App.set.body = 'own'; App.was = null; dlg.close(); const water = App.set.goal === 'swim'; if (App.set.goal === 'throw' && !water) App.set.goal = 'walk'; GS.played('evolve'); GS.result('evolve-draw', 1); GS.sfx('level'); App.change('body', 'own'); openTab(App.task ? 'tasks' : 'body'); scrollTo({ top: 0, behavior: GS.calm() ? 'auto' : 'smooth' });
  }
  return () => { if (!dlg) build(); parts = App.set.own ? JSON.parse(JSON.stringify(App.set.own)) : JSON.parse(JSON.stringify(START)); twin(); undo = []; sel = 0; cur = null; hint = ''; App.was = App.paused; App.pause(true); dlg.showModal(); say(''); paint(); };
})();
