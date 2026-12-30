'use strict';
// Pixel Patch: grabbing parts, letters, colors, and the keyboard.
// a small window: box('Title', ...things). Closes with Esc, the ✕ or a tap beside it
function box(title, ...kids) {
  const d = el('dialog', { class: 'wide', 'aria-label': title }, el('div', { class: 'row', style: 'justify-content:space-between;flex-wrap:nowrap;margin-bottom:8px' }, el('h2', { style: 'margin:0' }, title), el('button', { class: 'icon-btn', 'aria-label': 'Close', style: 'width:42px;height:42px;flex:none', onclick: () => d.close() }, '✕')), ...kids);
  d.onclick = e => { if (e.target === d) d.close(); }; d.onclose = () => { d.remove(); if (d.after) d.after(); }; document.body.append(d); d.showModal(); return d;
}
const btn = (label, act, c = '') => el('button', { class: 'btn ' + c, onclick: act }, label);
// finishes what's still open (a part in the air, a running film) before something bigger happens
function settle() { if (playing) Film.play(false); if (sel) Select.done(); path = from = null; live = null; }

let clip = null;
const Select = {
  down(x, y) { if (sel) { const r = sel.piece || sel.r; if (x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h) { this.lift(); sel.drag = [x, y, sel.piece.x, sel.piece.y]; return; } this.done(); } sel = { r: { x, y, w: 1, h: 1 }, start: [x, y] }; view.dirty(); },
  move(x, y) {
    if (!sel) return; if (sel.drag) { sel.piece.x = sel.drag[2] + x - sel.drag[0]; sel.piece.y = sel.drag[3] + y - sel.drag[1]; return this.show(); }
    if (sel.start) { const d = doc(), [a, b] = sel.start, u = P.clamp(Math.min(a, x), 0, d.w - 1), v = P.clamp(Math.min(b, y), 0, d.h - 1); sel.r = { x: u, y: v, w: P.clamp(Math.max(a, x), 0, d.w - 1) - u + 1, h: P.clamp(Math.max(b, y), 0, d.h - 1) - v + 1 }; view.dirty(); }
  },
  up() { if (!sel) return; if (sel.drag) sel.drag = null; else if (sel.start) { const r = sel.r; if (r.w * r.h === 1) this.grab(r.x, r.y); if (sel) sel.start = null; } drawOpts(); view.dirty(); },
  // a tap takes everything that hangs together
  grab(x, y) {
    const d = doc(), c = P.cel(d); if (x < 0 || y < 0 || x >= d.w || y >= d.h || !c[y * d.w + x]) { sel = null; return hint('Nothing here on this layer. Drag a box around something.'); }
    const mask = new Uint8Array(d.w * d.h), todo = [[x, y]]; let a = x, b = y, e = x, f = y;
    while (todo.length) { const [X, Y] = todo.pop(), i = Y * d.w + X; if (X < 0 || Y < 0 || X >= d.w || Y >= d.h || mask[i] || !c[i]) continue; mask[i] = 1; a = Math.min(a, X); b = Math.min(b, Y); e = Math.max(e, X); f = Math.max(f, Y); for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) todo.push([X + k, Y + j]); }
    sel = { r: { x: a, y: b, w: e - a + 1, h: f - b + 1 }, mask }; GS.tone(500, .06, 'sine', .06);
  },
  lift() { if (!sel.piece) { const q = P.cut(P.cel(doc()), doc().w, doc().h, sel.r, sel.mask); sel.rest = q.rest; sel.piece = q.piece; } },
  show() { live = P.setCel(doc(), P.paste(sel.rest, doc().w, doc().h, sel.piece, S.wrap)); refresh(); },
  done() { if (!sel) return; const d = sel.piece && live; sel = null; if (d) commit(d); else { live = null; refresh(); } drawOpts(); },
  act(fn) { this.lift(); sel.piece = fn(sel.piece); this.show(); GS.sfx('click'); },
  all() { const d = doc(); this.done(); if (S.tool !== 'select') setTool('select'); sel = { r: { x: 0, y: 0, w: d.w, h: d.h } }; drawOpts(); view.dirty(); },
  remove() { this.lift(); const d = P.setCel(doc(), sel.rest); sel = null; commit(d); drawOpts(); },
  put(piece) { settle(); S.tool = 'select'; sel = { r: piece, rest: P.cel(doc()), piece: { ...piece } }; this.show(); drawTools(); },
  opts() {
    const b = (n, l, f) => opt(n, l, undefined, f); return [b('Turn left', '↺', () => this.act(p => P.turn(p, false))), b('Turn right', '↻', () => this.act(p => P.turn(p))), b('Flip left and right', '⇄', () => this.act(p => P.flip(p))), b('Flip up and down', '⇅', () => this.act(p => P.flip(p, true))),
      b('Put down a copy', '📋 Copy', () => { this.lift(); sel.rest = P.paste(sel.rest, doc().w, doc().h, sel.piece, S.wrap); clip = { ...sel.piece }; sel.piece = { ...sel.piece, x: sel.piece.x + 1, y: sel.piece.y + 1 }; this.show(); hint('A copy. Drag it where you like.'); }), b('Twice as big', '×2', () => { const p = sel.piece || sel.r; if (p.w * 2 > 256 || p.h * 2 > 256) return hint('That is as big as it gets.'); this.act(q => P.grow(q, q.w * 2, q.h * 2)); }), b('Half as big', '÷2', () => this.act(q => P.grow(q, Math.max(1, q.w >> 1), Math.max(1, q.h >> 1)))), b('Delete', '🗑', () => this.remove()), b('Done', '✓ Done', () => this.done())];
  },
  letters() { // small letters: write, look, put them where you like
    const cv = el('canvas', { style: 'width:100%;height:90px;object-fit:contain;image-rendering:pixelated;background:var(--surface-2);border-radius:11px' }), field = el('input', { class: 'field', maxlength: 40, value: 'HI!', 'aria-label': 'Your words' }); let n = S.letters;
    const piece = () => P.letters(field.value.trim() || ' ', n, 1), show = () => { const p = piece(); put(cv, Uint32Array.from(p.px, v => v ? P.abgr(S.color) : 0), p.w, p.h); info.textContent = p.w > doc().w ? 'Wider than your picture: ' + p.w + ' of ' + doc().w + ' blocks.' : p.w + ' blocks wide, fits.'; }, info = el('p', { class: 'muted', style: 'margin:8px 0;font-size:14.5px' });
    const seg = el('div', { class: 'seg' }, [1, 2, 3].map(k => el('button', { class: k === n ? 'on' : '', onclick: e => { n = k; [...seg.children].forEach(b => b.classList.toggle('on', b === e.target)); show(); } }, ['Small', 'Medium', 'Big'][k - 1]))); field.oninput = show;
    const go = () => { S.letters = n; keep(); const p = piece(), c = P.colorAt(doc(), S.color), d = doc(); d1.close(); Select.put({ ...p, px: p.px.map(v => v ? c : 0), x: Math.max(0, d.w - p.w >> 1), y: Math.max(0, d.h - p.h >> 1) }); hint('Drag the words where you like, then tap Done.', 3600); }; field.onkeydown = e => { if (e.key === 'Enter') go(); };
    const d1 = box('Small letters', field, el('div', { style: 'height:10px' }), cv, info, el('div', { class: 'row', style: 'justify-content:space-between' }, seg, btn('Put them in', go, 'primary'))); show(); field.select(); d1.after = () => { if (S.tool === 'text') setTool('pen'); };
  },
};

const Colors = {
  slider(name, max, value, act) { const out = el('output', {}, String(Math.round(value))), i = el('input', { type: 'range', min: 0, max, value, 'aria-label': name, oninput: () => { out.textContent = i.value; act(+i.value); } }); const l = el('label', { class: 'slide' }, name, i, out); l.set = v => { i.value = v; out.textContent = String(Math.round(v)); }; return l; },
  edit() {
    const old = S.color; let c = old, L = P.lab(c)[0] * 100, C = P.strength(c) * 360, H = P.hue(c); const demo = el('div', { style: 'height:64px;border-radius:13px;box-shadow:inset 0 -9px 0 rgba(12,16,32,.2);margin-bottom:10px;display:grid;grid-template-columns:repeat(5,1fr);overflow:hidden' }), code = el('input', { class: 'field', style: 'width:118px', maxlength: 7, 'aria-label': 'Color code', spellcheck: 'false' });
    const row = () => { demo.replaceChildren(...[-2, -1, 0, 1, 2].map(k => { let v = c; for (let i = 0; i < Math.abs(k); i++) v = P.shift(v, Math.sign(k)); return el('button', { style: `border:0;cursor:pointer;background:${P.hex(v)};box-shadow:inset 0 -9px 0 rgba(12,16,32,.2)`, 'aria-label': (k < 0 ? 'Darker' : k ? 'Lighter' : 'This color') + ' ' + P.hex(v), onclick: () => take(v) }); })); if (document.activeElement !== code) code.value = P.hex(c); };
    const show = () => { c = P.lch(L / 100, C / 360, H); row(); }, take = v => { c = v; L = P.lab(v)[0] * 100; C = P.strength(v) * 360; H = P.hue(v); s[0].set(H); s[1].set(C); s[2].set(L); row(); }; code.oninput = () => { if (/^#?[0-9a-f]{6}$/i.test(code.value)) take(P.int('#' + code.value.replace('#', ''))); };
    const s = [this.slider('Color', 360, H, v => { H = v; show(); }), this.slider('Strength', 100, C, v => { C = v; show(); }), this.slider('Light', 100, L, v => { L = v; show(); })], d = doc(), used = P.usedColors(d).includes(old);
    const b = box('Mix a color', demo, ...s, el('div', { class: 'row', style: 'margin-top:8px' }, code, btn('Use it', () => { b.close(); if (!d.pal.includes(c) && d.pal.length < 64) cur.hist.go({ ...doc(), pal: [...d.pal, c] }); setColor(c); save(); }, 'primary'), used ? btn('Change it everywhere', () => { b.close(); settle(); const e = P.recolor(doc(), v => v === old ? c : v); commit({ ...e, pal: e.pal.map(v => v === old ? c : v) }); setColor(c); }) : null), el('p', { class: 'muted', style: 'font-size:14px;margin:10px 0 0' }, used ? 'Change it everywhere: every block with this color gets the new one.' : 'New colors join your palette.')); row();
  },
  use(list, name, too) { settle(); let d = doc(); if (too) d = P.recolor(d, c => list[P.near(list, c)]); d = { ...d, pal: list.slice(0, 64) }; if (too) commit(d); else { cur.hist.go(d); save(); } S.pal = name; if (!list.includes(S.color)) S.color = list[P.near(list, S.color)]; keep(); changed(); },
  mine() { const m = GS.store.get('pixel-patch-pals', []); return Array.isArray(m) ? m.filter(p => p && typeof p.name === 'string' && Array.isArray(p.list) && p.list.length && p.list.every(c => Number.isInteger(c) && c >= 0 && c < 1 << 24)).slice(0, 60) : []; },
  stripe: list => el('span', { style: 'display:grid;grid-template-columns:repeat(' + Math.min(list.length, list.length > 18 ? 11 : 9) + ',1fr);border-radius:8px;overflow:hidden;min-height:38px;align-self:stretch' }, list.slice(0, 44).map(c => el('i', { style: 'min-height:12px;background:' + P.hex(c) }))),
  palettes() {
    const too = el('input', { type: 'checkbox' }), mine = this.mine(), tile = (name, list, del) => el('div', { style: 'position:relative' }, el('button', { class: 'tile', style: 'width:100%;height:100%', onclick: () => { b.close(); this.use(list, name, too.checked); hint(name); } }, this.stripe(list), el('span', {}, name)), del ? el('button', { class: 'icon-btn', style: 'position:absolute;right:-5px;top:-7px;width:40px;height:40px', 'aria-label': 'Delete the palette ' + name, onclick: e => { GS.store.set('pixel-patch-pals', this.mine().filter(p => p.name !== name)); e.target.parentNode.remove(); } }, '🗑') : null);
    const used = P.usedColors(doc()), name = el('input', { class: 'field', style: 'flex:1;min-width:130px', maxlength: 24, placeholder: 'Name for these colors', 'aria-label': 'Name for these colors' });
    const b = box('Palettes', el('label', { class: 'toggle row', style: 'margin-bottom:12px;flex-wrap:nowrap' }, too, 'Also repaint my picture with the new colors'), el('div', { class: 'tiles' }, mine.map(p => tile(p.name, p.list, true)), used.length > 1 ? tile('From this picture', used) : null, PALS.all.map(p => tile(p.name, p.list))), el('div', { class: 'row' }, name, btn('Save my colors', () => { const n = name.value.trim() || 'My colors ' + (mine.length + 1); GS.store.set('pixel-patch-pals', [{ name: n, list: doc().pal }, ...this.mine().filter(p => p.name !== n)].slice(0, 60)); b.close(); GS.toast('✓ Saved: ' + n); })));
  },
};

// ---- keyboard: letters choose tools, arrows move a cursor, space paints
const KEYS = { b: 'pen', e: 'erase', g: 'fill', u: 'shape', h: 'shade', d: 'dither', a: 'spray', s: 'select', t: 'text', i: 'pick' }; let holding = false;
addEventListener('keydown', e => {
  if (main.dataset.on !== 'draw' || document.querySelector('dialog[open]') || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey, d = doc(), onKey = e.target.tagName === 'BUTTON'; if (cur.key && cur.key(e, k)) return e.preventDefault();
  if (mod) { if (k === 'z') { e.shiftKey ? redo() : undo(); } else if (k === 'y') redo(); else if (k === 'a') Select.all(); else if (k === 'c' && sel) { Select.lift(); clip = { ...sel.piece }; Select.show(); hint('Copied'); } else if (k === 'x' && sel) { Select.lift(); clip = { ...sel.piece }; Select.remove(); } else return; return e.preventDefault(); }
  if (e.altKey) return; const step = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k];
  if (step) { if (onKey) return; e.preventDefault(); if (sel && sel.piece) { sel.piece.x += step[0]; sel.piece.y += step[1]; return Select.show(); } if (!cursor) cursor = { x: d.w / 2 - 1 | 0, y: d.h / 2 | 0 }; else { cursor.x = P.clamp(Math.floor(cursor.x) + step[0] * (e.shiftKey ? 4 : 1), 0, d.w - 1); cursor.y = P.clamp(Math.floor(cursor.y) + step[1] * (e.shiftKey ? 4 : 1), 0, d.h - 1); } cursor.big = true; if (holding) drag(cursor.x, cursor.y); view.show(cursor.x, cursor.y); clearTimeout(this.sayT); this.sayT = setTimeout(() => { const v = data[Math.floor(cursor.y) * d.w + Math.floor(cursor.x)]; GS.say(`Column ${Math.floor(cursor.x) + 1}, row ${Math.floor(cursor.y) + 1}, ${v >>> 24 ? P.hex(P.rgb(v)) : 'empty'}`); }, 350); return; }
  if ((k === ' ' || k === 'enter') && !onKey) { e.preventDefault(); if (cursor && cursor.big) { if (!holding && !e.repeat) { holding = true; press(Math.floor(cursor.x), Math.floor(cursor.y)); } } else if (k === ' ') view.space = true; return; }
  if (e.repeat && !'+-[]zy'.includes(k)) return;
  if (KEYS[k] && !(cur.fixed && k === 't')) { setTool(KEYS[k]); if (k === 't') Select.letters(); } else if (k === 'z') undo(); else if (k === 'y') redo(); else if (k === 'm') $('#b-mirror').click(); else if (k === 'x') $('#b-exact').click(); else if (k === '0') view.fit(); else if (k === '+' || k === '=') view.zoom(view.cv.width / 2, view.cv.height / 2, 1.25); else if (k === '-') view.zoom(view.cv.width / 2, view.cv.height / 2, .8); else if (k === '[' || k === ']') { S.size = P.clamp(S.size + (k === ']' ? 1 : -1), 1, 12); drawOpts(); view.dirty(); hint('Size ' + S.size, 900); } else if (k === 'p') Film.play(!playing); else if (k === ',' || k === '.') Film.go(d.f + (k === '.' ? 1 : -1)); else if (k === 'escape') { if (sel) Select.done(); else if (playing) Film.play(false); else return; } else if (k === 'delete' || k === 'backspace') { if (sel) Select.remove(); } else if (/^[1-9]$/.test(k) && d.pal[k - 1] !== undefined) setColor(d.pal[k - 1]); else return;
  e.preventDefault();
});
addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') { view.space = false; if (holding) { holding = false; release(); } } });
addEventListener('blur', () => { view.space = false; if (holding) { holding = false; release(); } });

// Chrome on phones swallows a tap that comes right after a fast stroke (it thinks you're stopping a scroll). Colors and tools
// are tapped exactly then, so a key that got the finger but no click is pressed from here
let finger = null, mine = 0;
addEventListener('pointerdown', e => { finger = e.pointerType === 'touch' && e.target.closest ? { b: e.target.closest('button'), x: e.clientX, y: e.clientY, t: e.timeStamp } : null; }, true);
addEventListener('click', e => { if (e.isTrusted && finger && performance.now() - mine < 350) { e.stopImmediatePropagation(); e.preventDefault(); } if (finger) finger.b = null; }, true);
addEventListener('pointerup', e => { const f = finger; if (!f || !f.b || f.b.id === 'dab' || Math.hypot(e.clientX - f.x, e.clientY - f.y) > 12 || e.timeStamp - f.t > 600) return; setTimeout(() => { if (finger === f && f.b && f.b.isConnected && !f.b.disabled) { const b = f.b; f.b = null; mine = performance.now(); b.click(); } }, 90); }, true);
