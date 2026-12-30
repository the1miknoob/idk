'use strict';
// Pixel Patch: frames (the film strip), layers, and the windows for magic, movements and random creatures.
let playT = 0, playFrom = 0;
// canvases that show a small film: [{ cv, pics, ms, w, h }]. They stop by themselves when they leave the page
const reels = new Set(); let reelOn = false;
function reel(cv, d) { cv.width = d.w; cv.height = d.h; const pics = d.frames.map((_, f) => cached(d, f).data), total = d.frames.reduce((a, f) => a + f.ms, 0); put(cv, pics[0], d.w, d.h); const r = { cv, pics, d, total, at: 0 }; for (const o of reels) if (o.cv === cv) reels.delete(o); if (pics.length > 1) { reels.add(r); if (!reelOn) { reelOn = true; requestAnimationFrame(spin); } } return cv; }
const frameAt = (d, t) => { let i = 0; const total = d.frames.reduce((a, f) => a + f.ms, 0); t %= total; while (t >= d.frames[i].ms) t -= d.frames[i++].ms; return i; };
function spin(t) { let any = false; for (const r of reels) { if (!r.cv.isConnected) { reels.delete(r); continue; } any = true; const f = GS.calm() && !r.always ? 0 : frameAt(r.d, t); if (f !== r.at) { r.at = f; put(r.cv, r.pics[f], r.d.w, r.d.h); } } reelOn = any; if (any) requestAnimationFrame(spin); }

window.Film = {
  go(i) { settle(); const d = doc(); cur.hist.go({ ...d, f: P.mod(i, d.frames.length) }); refresh(); this.draw(); if (window.Layers) Layers.draw(); },
  play(on) { if (on && doc().frames.length < 2) return hint('One frame can’t move yet. Tap ➕ or ✨ below.'); if (on) { settle(); playing = true; playFrom = performance.now(); playT = requestAnimationFrame(t => this.tick(t)); } else { playing = false; cancelAnimationFrame(playT); refresh(); } this.draw(); },
  tick(t) { if (!playing) return; const f = frameAt(doc(), Math.max(0, t - playFrom)); if (f !== playAt) { playAt = f; refresh(); } playT = requestAnimationFrame(q => this.tick(q)); },
  step(d) { settle(); if (commit(d)) return true; },
  add(copy) { const d = doc(); if (d.frames.length >= P.MAX_FRAMES) return hint('60 frames is the most.'); settle(); commit(P.addFrame(doc(), copy)); GS.sfx('place'); },
  draw() {
    const s = $('#strip'), d = doc(), many = d.frames.length > 1; if (many && cur.kind === 'draw') studio.classList.add('film');
    if (!studio.classList.contains('film')) return; const was = $('#frames'), at = was ? was.scrollLeft : 0, k = (ic, t, fn, c = '') => el('button', { class: 'k ' + c, 'aria-label': t, title: t, onclick: fn }, ic);
    if (was) was.remove(); // so its small pictures can be used again
    const list = el('div', { id: 'frames' }, d.frames.map((f, i) => { const b = el('button', { class: 'fr' + (i === d.f ? ' on' : ''), 'aria-label': 'Frame ' + (i + 1) + ' of ' + d.frames.length, 'aria-pressed': i === d.f, onclick: () => this.go(i) }); b.append(thumbOf(d, i), el('b', {}, String(i + 1))); return b; }));
    s.replaceChildren(el('button', { class: 'fr', id: 'mini', 'aria-label': playing ? 'Stop' : 'Play', title: playing ? 'Stop (P)' : 'Play (P)', onclick: () => this.play(!playing) }, reel(el('canvas'), d), el('i', {}, playing ? '⏹' : '▶')), list, k('➕', 'New frame, a copy of this one', () => this.add(true)), k('🗑', 'Delete this frame', () => { settle(); if (doc().frames.length < 2) return hint('That’s the only frame.'); commit(P.dropFrame(doc())); }), k('✨', 'Ready-made movements', () => this.moves()), k('⚙', 'Speed and order', () => this.options()));
    $('#frames').scrollLeft = at; const on = $('.fr.on', s); if (on) { const a = on.offsetLeft - list.offsetLeft; if (a < list.scrollLeft || a + 56 > list.scrollLeft + list.clientWidth) list.scrollLeft = a - list.clientWidth / 2 + 25; }
  },
  toggle() { const open = studio.classList.toggle('film'); if (doc().frames.length > 1 && !open) studio.classList.add('film'); this.draw(); view.size(); refresh(); if (doc().frames.length < 2 && open) this.moves(); else if (doc().frames.length > 1) this.play(!playing); },
  options() {
    settle(); const d = doc(), fps = Math.round(1000 / d.frames[d.f].ms * 10) / 10, onion = el('input', { type: 'checkbox', checked: S.onion, onchange: () => { S.onion = onion.checked; keep(); refresh(); } }); let v = d.frames[d.f].ms, b; const set = all => { b.close(); const e = doc(); commit({ ...e, frames: e.frames.map((f, i) => all || i === e.f ? { ...f, ms: v } : f) }); };
    const sl = Colors.slider('Per second', 25, fps, x => { v = Math.round(1000 / Math.max(1, x) / 10) * 10; }), shift = by => { const e = doc(), to = e.f + by; if (to < 0 || to >= e.frames.length) return; commit(P.moveFrame(e, to)); hint('Frame ' + (to + 1)); };
    b = box('Speed and order', el('p', { class: 'muted', style: 'margin:0 0 6px' }, 'How many pictures you see in one second:'), sl, el('div', { class: 'row' }, btn('For all frames', () => set(true), 'primary'), btn('Only frame ' + (d.f + 1), () => set(false))), el('div', { class: 'row', style: 'margin-top:16px' }, btn('← Move this frame', () => shift(-1)), btn('Move →', () => shift(1)), btn('➕ Empty frame', () => { b.close(); this.add(false); })), el('label', { class: 'toggle row', style: 'margin-top:14px;flex-wrap:nowrap' }, onion, 'Show the frames before and after as a shadow'));
  },
  empty() { return !doc().frames.some(f => f.cels.some(c => c.some(Boolean))); },
  moves() {
    settle(); if (this.empty()) return hint('Draw something first, then it can move.'); const d = doc(), one = { ...d, frames: [d.frames[d.f]], f: 0, colors: d.colors.slice() }, room = d.colors.length < 120; const b = box('Make it move', el('p', { class: 'muted', style: 'margin:0 0 10px' }, 'Tap one. Your picture gets the frames for it.'), el('div', { class: 'tiles' }, Magic.MOVES.filter(m => Magic.canMove(d, m[0]) && (m[0] !== 'Color party' || room)).map(m => { const t = el('button', { class: 'tile', onclick: () => { b.close(); const e = Magic.move(doc(), m[0]); commit(e); studio.classList.add('film'); this.draw(); view.size(); GS.sfx('level'); this.play(true); GS.result('pixel-patch-move', 1); hint('It’s alive! Tap the picture to stop.', 3200); } }), cv = el('canvas'); reel(cv, Magic.move(one, m[0])); t.append(cv, el('span', {}, m[0])); return t; })), el('div', { class: 'row' }, btn('✏ I draw the frames myself', () => { b.close(); this.add(true); hint('Frame 2: change it a little, then add the next.', 3600); })));
  },
  magic() {
    settle(); if (this.empty()) return this.critters(); let seed = Math.random() * 1e5 | 0; const d = doc(), grid = el('div', { class: 'tiles' }), fill = () => grid.replaceChildren(...Magic.FX.map(([name, fn]) => { const e = fn({ ...doc(), colors: doc().colors.slice() }, seed), t = el('button', { class: 'tile', onclick: () => { b.close(); const n = fn(doc(), seed); if (!commit(n)) return hint('That changed nothing here.'); GS.sfx('point'); hint(name === 'Face' ? 'Hello! Tap Magic again for other faces.' : name); } }); t.append(thumb(e, e.f), el('span', {}, name)); return t; }));
    const b = box('Magic', el('p', { class: 'muted', style: 'margin:0 0 10px' }, 'What your picture could look like. Tap to use it, undo takes it back.'), grid, el('div', { class: 'row' }, btn('🎲 Other faces and colors', () => { seed++; fill(); }))); fill();
  },
  critters() {
    settle(); let seed = Math.random() * 1e6 | 0; const d = doc(), n = d.w === d.h && d.w >= 12 && d.w <= 48 ? d.w : 16, grid = el('div', { class: 'tiles' }), fill = () => { grid.replaceChildren(...Array.from({ length: 12 }, () => { const c = Magic.critter(seed++, n, n, d.pal), t = el('button', { class: 'tile', 'aria-label': 'Random creature' , onclick: () => { b.close(); if (this.empty() && doc().w === n && cur.kind === 'draw') { const e = doc(); commit({ ...c, pal: e.pal }); } else { newPic(n, n, d.pal); commit(c); } GS.sfx('pop'); hint('Change it, color it, or tap 🎥 Animate.', 3600); } }); t.append(thumb(c)); return t; })); };
    const b = box('Random creatures', el('p', { class: 'muted', style: 'margin:0 0 10px' }, 'Tap one to work on it. What you had stays in Pictures.'), grid, el('div', { class: 'row' }, btn('🎲 More', fill, 'gold'))); fill();
  },
};
// small pictures of single frames are kept, so the strip stays fast
const thumbs = new WeakMap(); function cached(d, f) { const cels = d.frames[f].cels, sign = d.layers.map(l => l.show + '/' + l.alpha).join() + cels.length + '/' + d.colors.length, old = thumbs.get(cels[0]); if (old && old.sign === sign && old.colors === d.colors && old.cels.every((c, i) => c === cels[i])) return old; const e = { sign, cels, colors: d.colors, data: P.compose(d, f) }; thumbs.set(cels[0], e); return e; }
const thumbOf = (d, f) => { const e = cached(d, f); if (!e.cv || e.cv.isConnected) e.cv = put(el('canvas'), e.data, d.w, d.h); return e.cv; };

window.Layers = {
  draw() { document.querySelectorAll('.layers').forEach(n => this.fill(n)); },
  open() { box('Layers', el('p', { class: 'muted', style: 'margin:0 0 8px' }, 'Like see-through sheets: the top one covers the ones below.'), this.fill(el('div', { class: 'layers' }))); },
  fill(n) {
    const d = doc(), k = (ic, t, fn, off) => el('button', { class: 'k', style: 'flex:1;min-width:42px', 'aria-label': t, title: t, disabled: off, onclick: () => { settle(); fn(); } }, el('i', {}, ic), el('small', {}, t.split(',')[0])), one = d.layers.length < 2, full = d.layers.length >= P.MAX_LAYERS;
    n.replaceChildren(...d.layers.map((l, i) => { const cv = put(el('canvas'), P.compose({ ...d, layers: d.layers.map((x, j) => ({ ...x, show: j === i, alpha: 1 })) }), d.w, d.h); return el('div', { class: 'lay' + (i === d.l ? ' on' : '') }, el('button', { class: 'icon-btn', style: 'width:40px;height:40px', 'aria-label': (l.show ? 'Hide ' : 'Show ') + l.name, onclick: () => { settle(); commit(P.setLayer(doc(), i, { show: !l.show })); } }, l.show ? '👁' : '🙈'), cv, el('button', { class: 'nm', 'aria-label': l.name + (i === d.l ? ', you draw here. Tap to rename' : ', draw here'), onclick: () => { settle(); if (i !== doc().l) { cur.hist.go({ ...doc(), l: i }); refresh(); this.draw(); hint('You draw on: ' + l.name); } else { const v = prompt('Name of this layer:', l.name); if (v && v.trim()) commit(P.setLayer(doc(), i, { name: v.trim().slice(0, 24) })); } } }, l.name), el('button', { class: 'o', 'aria-label': 'Strength of ' + l.name + ': ' + l.alpha * 100 + ' percent', onclick: () => { settle(); commit(P.setLayer(doc(), i, { alpha: l.alpha > .3 ? l.alpha - .25 : 1 })); } }, l.alpha * 100 + '%')); }).reverse(),
      el('div', { class: 'row', style: 'gap:5px;margin-top:8px;flex-wrap:nowrap' }, k('➕', 'New', () => { commit(P.addLayer(doc(), 'Layer ' + (doc().layers.length + 1))); hint('New sheet on top'); }, full), k('📋', 'Copy', () => commit(P.addLayer(doc(), (doc().layers[doc().l].name + ' copy').slice(0, 24), true)), full), k('▲', 'Up', () => commit(P.moveLayer(doc(), doc().l + 1)), d.l >= d.layers.length - 1), k('▼', 'Down', () => commit(P.moveLayer(doc(), doc().l - 1)), !d.l), k('⬇', 'Merge, with the layer below', () => commit(P.mergeDown(doc())), !d.l), k('🗑', 'Delete', () => commit(P.dropLayer(doc())), one)));
    return n;
  },
};
$('#side').append(el('div', { class: 'panel', style: 'padding:12px 10px' }, el('div', { class: 'lab', style: 'margin:0 4px 6px' }, 'Layers'), el('div', { class: 'layers' })));
