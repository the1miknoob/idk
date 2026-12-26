/* ui.js: fingers, mouse, keys and the tool row. Look = move around, a part = build, eraser, copy and paste. */
'use strict';
const UI = (() => {
  const $ = id => document.getElementById(id), { K, KIND, ITEMS, RECIPES } = DATA, { DX, DY } = SIM, cv = $('c');
  const tool = { t: 'look', k: 0, d: 0, set: 0 };         // t: look, part, erase, copy, paste
  let sim, host, stroke = null, hover = null, picked = null, clip = null, cursor = null, undo = [], redo = [], planned = null, planKey = '', touch = false;
  const last = {};                                        // the recipe you used last, per machine
  const WHY = { ore: 'A drill needs ore below it.', wet: 'A pump goes on water or oil.', lake: 'It has to stand on water.', taken: 'Something is in the way.', water: 'Not on water.', rock: 'A rock is in the way.', edge: 'The land ends here.', site: 'Your big project stands here.' };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const pic = (what, px) => { const c = el('canvas'); ART.icon(c, what, px); c.setAttribute('aria-hidden', 'true'); return c; };
  const btn = (cls, text, f, name) => { const b = el('button', cls, text); b.type = 'button'; if (name) { b.setAttribute('aria-label', name); b.title = name; } b.onclick = f; return b; };

  $('parts').addEventListener('wheel', e => { if (e.deltaY) { e.preventDefault(); $('parts').scrollLeft += e.deltaY; } }, { passive: false });
  const more = () => { const p = $('parts'); p.classList.toggle('more', p.scrollLeft + p.clientWidth < p.scrollWidth - 8); };
  $('parts').addEventListener('scroll', more, { passive: true }); new ResizeObserver(more).observe($('parts'));
  let sayT = 0;
  function say(text, ms = 2600) { const s = $('say'); s.textContent = text; s.classList.toggle('on', !!text); clearTimeout(sayT); if (text && ms) sayT = setTimeout(() => s.classList.remove('on'), ms); }

  /* ---- choosing a tool ---- */
  function choose(t, k = 0, quiet = false) {
    if (t === 'part' && tool.t === 'part' && tool.k === k && !quiet) t = 'look';
    Object.assign(tool, { t, k, set: t === 'part' ? last[k] || 0 : 0 });
    if (t === 'part' && k === K.DRONE) { const c = {}; for (const m of sim.machs) if (m.k === k) c[m.set] = (c[m.set] || 0) + 1; tool.set = 1; while (c[tool.set] > 1) tool.set++; } stroke = null; planned = null; if (t !== 'look') pick(null);
    if (t === 'part' && (k === K.MAKER || k === K.MIXER || k === K.BUILDER) && host.recipes(k).length === 1) tool.set = host.recipes(k)[0].id;
    keys(); if (!quiet) GS.sfx('click');
    const drag = touch ? 'Drag' : 'Drag';
    if (!quiet) say(t === 'look' ? '' : t === 'erase' ? 'Tap or drag over things to remove them.' : t === 'copy' ? 'Drag a box around what you want to copy.' : t === 'paste' ? 'Tap to build it. Turn: ↻' : KIND[k].line, 3200);
    cv.style.cursor = t === 'look' ? 'grab' : 'crosshair';
  }
  function turn() {
    if (tool.t === 'paste') { clip = BUILD.turn(clip); planKey = ''; GS.sfx('click'); return; }
    if (picked && !sim.at[picked.y * sim.w + picked.x]) { act([Object.assign(sim.part(picked.x, picked.y), { d: sim.dir[picked.y * sim.w + picked.x] + 1 & 3 })], []); return; }
    tool.d = tool.d + 1 & 3; planKey = ''; GS.sfx('click');
  }
  function flip() { if (tool.t === 'paste') { clip = BUILD.flip(clip); planKey = ''; GS.sfx('click'); } }
  const TOOLS = [['look', '👆', 'Look', 'Look around (Esc)'], ['erase', '🗑', 'Erase', 'Erase (E)'], ['copy', '📋', 'Copy', 'Copy (C)'], ['turn', '↻', 'Turn', 'Turn (R)'], ['undo', '↶', 'Undo', 'Undo (Z)'], ['redo', '↶', 'Redo', 'Redo (Y)']];
  function build() {                                      // the key row, made new when something opens
    const a = $('tools'), b = $('parts'); a.textContent = b.textContent = '';
    for (const [t, ic, name, tip] of TOOLS) { const q = btn('tool', undefined, () => t === 'undo' ? back() : t === 'redo' ? forth() : t === 'turn' ? turn() : choose(t), tip); q.append(el('span', t === 'redo' ? 'flip' : '', ic), name); q.dataset.t = t; a.append(q); }
    host.parts().forEach((k, i) => { const q = btn('tool', undefined, () => choose('part', k), KIND[k].name + ': ' + KIND[k].line); if (i < 9) q.append(el('u', '', i + 1)); q.append(pic(-k, 36), KIND[k].name); q.dataset.k = k; b.append(q); });
    keys(); requestAnimationFrame(more);
  }
  function keys() {
    for (const q of $('tools').children) { const t = q.dataset.t; q.classList.toggle('on', t === tool.t || t === 'copy' && tool.t === 'paste'); if (t === 'undo') q.disabled = !undo.length; if (t === 'redo') q.disabled = !redo.length; }
    for (const q of $('parts').children) { const on = tool.t === 'part' && +q.dataset.k === tool.k; q.classList.toggle('on', on); q.setAttribute('aria-pressed', on); q.classList.toggle('tip', +q.dataset.k === host.tipKey() && !on); if (on && q.offsetLeft + q.offsetWidth > $('parts').scrollLeft + $('parts').clientWidth) $('parts').scrollLeft = q.offsetLeft - 60; }
  }

  /* ---- building ---- */
  function act(adds, dels, quiet) {
    if (!adds.length && !dels.length) return false;
    const b = sim.edit(adds, dels); if (!b.adds.length && !b.dels.length) return false;
    undo.push(b); if (undo.length > 200) undo.shift(); redo = [];
    if (!quiet) { GS.sfx(adds.length ? 'place' : 'pop'); GS.buzz(8); }
    for (const p of adds.slice(0, 12)) if (KIND[p.k].s > 1) VIEW.puff(p.x + KIND[p.k].s / 2, p.y + KIND[p.k].s / 2, KIND[p.k].s, '#fff');
    changed(); return true;
  }
  function changed() { planKey = ''; if (picked && !sim.part(picked.x, picked.y)) pick(null); else if (picked) pick([picked.x, picked.y]); keys(); host.changed(); }
  function back() { const u = undo.pop(); if (!u) return; redo.push(sim.edit(u.adds, u.dels)); GS.sfx('pop'); changed(); }
  function forth() { const u = redo.pop(); if (!u) return; undo.push(sim.edit(u.adds, u.dels)); GS.sfx('place'); changed(); }

  // where a machine lands when you point at fx, fy: the best free spot that has this block in it
  function spot(k, fx, fy, d) {
    const s = KIND[k].s, on = KIND[k].on; let best = null;
    for (let y = Math.floor(fy) - s + 1; y <= Math.floor(fy); y++) for (let x = Math.floor(fx) - s + 1; x <= Math.floor(fx); x++) {
      const no = sim.no(k, x, y); let v = -Math.hypot(x + s / 2 - fx, y + s / 2 - fy) - (no ? 9 : 0);
      if (on && !no) { const c = {}; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const g = sim.ground[(y + j) * sim.w + x + i]; if (on.includes(g)) c[g] = (c[g] || 0) + 1; } v += Math.max(0, ...Object.values(c)) * .6; }
      if (!on && !no && s > 1 && (host.snap() || sim.kind[Math.floor(fy) * sim.w + Math.floor(fx)] === K.BELT)) { let c = 0; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) if (sim.kind[(y + j) * sim.w + x + i] === K.BELT) c++; v += c; }
      if (!best || v > best.v) best = { v, x, y, no };
    }
    return best;
  }
  // what would be built or removed right now
  function plan() {
    const a = stroke || hover && !touch && { x: hover[0], y: hover[1] } || (cursor && { x: cursor[0] + .5, y: cursor[1] + .5 });
    if (!a || tool.t === 'look') return null;
    const b = stroke ? stroke.to : a, ax = Math.floor(a.x), ay = Math.floor(a.y), bx = Math.floor(b.x), by = Math.floor(b.y);
    const key = [tool.t, tool.k, tool.d, tool.set, ax, ay, bx, by, a.x * 4 | 0, a.y * 4 | 0, b.x * 2 | 0, b.y * 2 | 0, !!stroke, stroke && stroke.first].join();
    if (key === planKey) return planned; planKey = key;
    const p = { adds: [], dels: [] }, k = tool.k;
    const put = q => { q.bad = sim.no(q.k, q.x, q.y); p.adds.push(q); };
    if (tool.t === 'part') {
      if (k === K.BELT) { if (!sim.inside(ax, ay) || !sim.inside(bx, by)) return planned = null; p.adds = BUILD.route(sim, ax, ay, bx, by, stroke ? stroke.first : -1, host.can(K.SPLIT), tool.d); if (!p.adds.length && (ax !== bx || ay !== by)) p.why = 'No way through here.'; }
      else if (k === K.TIN) {
        let dx = bx - ax, dy = by - ay, d = tool.d; if (dx || dy) d = Math.abs(dx) >= Math.abs(dy) ? dx > 0 ? 0 : 2 : dy > 0 ? 1 : 3;
        const n = Math.max(1, Math.min(SIM.REACH, dx || dy ? Math.max(Math.abs(dx), Math.abs(dy)) : 3)); put({ k: K.TIN, x: ax, y: ay, d }); put({ k: K.TOUT, x: ax + DX[d] * n, y: ay + DY[d] * n, d });
      } else {
        const s = KIND[k].s, o = spot(k, a.x, a.y), dx = b.x - a.x, dy = b.y - a.y, h = Math.abs(dx) >= Math.abs(dy), n = stroke ? Math.min(30, Math.floor(Math.abs(h ? dx : dy) / s + .35)) : 0;
        for (let i = 0; i <= n; i++) put({ k, x: o.x + (h ? Math.sign(dx) * i * s : 0), y: o.y + (h ? 0 : Math.sign(dy) * i * s), d: tool.d, set: tool.set });
        if (p.adds[0].bad) p.why = WHY[p.adds[0].bad];
      }
    } else if (tool.t === 'paste') {
      const [w, h] = BUILD.size(clip); for (const q of BUILD.move(clip, Math.round(b.x - w / 2), Math.round(b.y - h / 2))) { put(q); if (!host.can(q.k)) q.bad = 'lock'; }
    } else if (stroke || tool.t === 'erase') {
      p.box = [Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx) + 1, Math.max(ay, by) + 1]; p.red = tool.t === 'erase';
      if (p.red) { const c = BUILD.cut(sim, p.box[0], p.box[1], p.box[2] - 1, p.box[3] - 1); p.dels = c.parts.map(q => [q.x + c.x, q.y + c.y, KIND[q.k].s]); if (!stroke) p.box = null; }
    }
    return planned = p;
  }
  function commit() {
    const p = plan(); stroke = null; planKey = '';
    if (!p) return;
    if (tool.t === 'copy') { const c = BUILD.cut(sim, p.box[0], p.box[1], p.box[2] - 1, p.box[3] - 1); if (!c.parts.length) { say('Nothing in there to copy.'); return; } clip = c.parts; choose('paste', 0, true); GS.sfx('click'); say('Copied. Tap to build it again, or keep it: ⏸ then Plans.', 4500); return; }
    const good = p.adds.filter(q => !q.bad);
    if (!good.length && !p.dels.length) { if (p.why) { say(p.why); GS.sfx('error'); } return; }
    const t = tool.t, k = tool.k;
    act(good, p.dels.map(d => [d[0], d[1]]));
    if (t === 'part' && good.length === 1 && (KIND[k].by || [K.MAKER, K.MIXER, K.BUILDER, K.FILTER].includes(k)) && !tool.set) { choose('look', 0, true); pick([good[0].x, good[0].y]); }
    if (k === K.DRONE && t === 'part') choose('part', k, true);
    host.built(k, good);
  }

  /* ---- fingers and mouse ---- */
  const ptr = new Map(); let down = null, pinch = null;
  const pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const tile = p => { const [x, y] = VIEW.toTile(p.x, p.y); return { x, y }; };
  cv.addEventListener('pointerdown', e => {
    touch = e.pointerType !== 'mouse'; cursor = null;
    try { cv.setPointerCapture(e.pointerId); } catch (_) { /* a test tap */ }
    const p = pos(e); ptr.set(e.pointerId, p);
    if (ptr.size === 2) { stroke = null; planned = null; planKey = ''; const [a, b] = [...ptr.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; down = null; return; }
    if (ptr.size > 1) return;
    pinch = null; down = { ...p, btn: e.button, pan: tool.t === 'look' || e.button > 0, moved: false, p };
    if (!down.pan) { const t = tile(p); stroke = { x: t.x, y: t.y, to: t, first: -1 }; planKey = ''; }
  });
  cv.addEventListener('pointermove', e => {
    const p = pos(e), old = ptr.get(e.pointerId);
    if (e.pointerType === 'mouse') { const t = tile(p); hover = [t.x, t.y]; touch = false; }
    if (!old) return;
    ptr.set(e.pointerId, p);
    if (pinch && ptr.size === 2) {
      const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
      VIEW.pan(x - pinch.x, y - pinch.y); if (d > 10 && pinch.d > 10) VIEW.zoom(d / pinch.d, x, y, false); pinch = { d, x, y }; return;
    }
    if (!down) return;
    if (!down.moved && Math.hypot(p.x - down.x, p.y - down.y) > (touch ? 9 : 4)) down.moved = true;
    if (down.pan) { if (down.moved) VIEW.pan(p.x - old.x, p.y - old.y); }
    else if (stroke) follow(p);
    down.p = p;
  });
  function follow(p) {
    const t = tile(p); stroke.to = t;
    if (stroke.first < 0) { const dx = t.x - stroke.x, dy = t.y - stroke.y; if (Math.max(Math.abs(dx), Math.abs(dy)) > .8) stroke.first = Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 0 : 2 : dy > 0 ? 1 : 3; }
  }
  function up(e) {
    if (!ptr.delete(e.pointerId)) return;
    if (pinch) { if (!ptr.size) { pinch = null; VIEW.snap(); } return; }
    if (!down) return;
    const d = down; down = null;
    if (e.type === 'pointercancel') { stroke = null; planKey = ''; return; }
    if (d.pan) { if (!d.moved) { if (d.btn === 2) choose('look'); else if (d.btn === 0) { const t = tile(d); tap(Math.floor(t.x), Math.floor(t.y)); } } }
    else if (stroke) commit();
  }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('pointerleave', () => { if (!down) { hover = null; planKey = ''; } });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('wheel', e => { e.preventDefault(); const p = pos(e); VIEW.zoom(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * .0035), p.x, p.y); }, { passive: false });
  function tap(x, y) { const p = sim.part(x, y); pick(p ? [p.x, p.y] : null); if (p) GS.sfx('click'); host.tapped(x, y, p); }
  function pick(at) { const p = at && sim.part(at[0], at[1]); picked = p ? { x: p.x, y: p.y, s: KIND[p.k].s, k: p.k } : null; host.info(p); }

  /* ---- keys ---- */
  const held = new Set();
  document.addEventListener('keydown', e => {
    if (!host || !host.on() || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || document.querySelector('dialog[open]')) return;
    const k = e.key.toLowerCase(), c = e.ctrlKey || e.metaKey, onKey = e.target.closest && e.target.closest('button, a');
    if (c && k === 'z') { e.preventDefault(); e.shiftKey ? forth() : back(); return; }
    if (c && k === 'y') { e.preventDefault(); forth(); return; }
    if (c && !'cv'.includes(k)) return;
    const arrow = { arrowright: 0, arrowdown: 1, arrowleft: 2, arrowup: 3 }[k];
    if (arrow !== undefined && !onKey) {
      e.preventDefault(); if (!cursor) cursor = [Math.floor(VIEW.cam.x), Math.floor(VIEW.cam.y)]; else { cursor[0] = Math.max(0, Math.min(sim.w - 1, cursor[0] + DX[arrow])); cursor[1] = Math.max(0, Math.min(sim.h - 1, cursor[1] + DY[arrow])); }
      hover = null; touch = false; const [x, y] = VIEW.toPx(cursor[0] + .5, cursor[1] + .5), m = 90; if (x < m || y < m + 40 || x > VIEW.w - m || y > VIEW.h - m - 60) VIEW.pan(-DX[arrow] * VIEW.cam.z, -DY[arrow] * VIEW.cam.z);
      if (stroke) { stroke.to = { x: cursor[0] + .5, y: cursor[1] + .5 }; if (stroke.first < 0) stroke.first = arrow; }
      return;
    }
    if (k === 'enter' && !onKey) { e.preventDefault(); if (!cursor) return; if (tool.t === 'look') tap(cursor[0], cursor[1]); else if (stroke) commit(); else { stroke = { x: cursor[0] + .5, y: cursor[1] + .5, to: { x: cursor[0] + .5, y: cursor[1] + .5 }, first: -1 }; if (tool.t === 'part' && ![K.BELT, K.TIN].includes(tool.k) || tool.t === 'paste') commit(); else say('Now move with the arrows, then Enter.'); } return; }
    if (k === 'escape') { if (stroke) { stroke = null; planKey = ''; } else if (tool.t !== 'look') choose('look'); else if (picked) pick(null); else host.pause(); return; }
    if (k === ' ' && onKey) return;
    if (k === ' ' || k === 'p') { e.preventDefault(); host.pause(); return; }
    if (/^[1-9]$/.test(k)) { const p = host.parts()[k - 1]; if (p) choose('part', p); }
    else if (k === 'r') turn(); else if (k === 'f') flip(); else if (k === 'e' || k === 'x') choose(tool.t === 'erase' ? 'look' : 'erase'); else if (k === 'c') choose('copy'); else if (k === 'v') { if (clip) choose('paste'); }
    else if (k === 'z') back(); else if (k === 'y') forth(); else if (k === 'h') host.home(); else if (k === '+' || k === '=') VIEW.zoom(1.25, VIEW.w / 2, VIEW.h / 2); else if (k === '-') VIEW.zoom(.8, VIEW.w / 2, VIEW.h / 2);
    else if (k === 'q') { const h = hover || cursor, p = h && sim.part(Math.floor(h[0]), Math.floor(h[1])); if (p && host.can(p.k)) { last[p.k] = p.set; choose('part', p.k, true); } }
    else if (k === 'delete' || k === 'backspace') { if (picked) act([], [[picked.x, picked.y]]); }
    else if ('wasd'.includes(k)) held.add(k); else host.key(k);
  });
  document.addEventListener('keyup', e => held.delete(e.key.toLowerCase())); window.addEventListener('blur', () => held.clear());
  function frame(dt) {                                    // moving with WASD, and at the edge while you draw
    let x = 0, y = 0; if (held.size) { x = held.has('d') - held.has('a'); y = held.has('s') - held.has('w'); }
    if (stroke && down && down.moved) { const p = down.p, m = 34, b = VIEW.h - VIEW.pads.b; x += p.x < m ? -1 : p.x > VIEW.w - m ? 1 : 0; y += p.y < m ? -1 : p.y > b - m / 2 ? 1 : 0; }
    if (x || y) { const v = dt * .55; VIEW.pan(-x * v, -y * v); if (stroke && down) follow(down.p); }
  }
  function extras(o) {
    const p = plan(); if (p) { o.adds = p.adds; o.dels = p.dels; o.box = p.box; o.boxRed = p.red; }
    else if (host.hint && host.hint()) o.adds = host.hint();
    o.pick = picked; o.cursor = cursor; o.grid = tool.t !== 'look'; return o;
  }
  return { use(s, h) { sim = s; host = h; undo = []; redo = []; stroke = picked = hover = cursor = null; planKey = ''; Object.assign(tool, { t: 'look', k: 0 }); $('info').hidden = true; build(); },
    build, keys, choose, act, pick, say, extras, frame, el, pic, btn, turn, flip, back, tool, last, setClip(l) { clip = l; choose(l ? 'paste' : 'look'); }, get clip() { return clip; }, get picked() { return picked; }, get busy() { return !!stroke; }, drop() { stroke = null; planKey = ''; } };
})();
