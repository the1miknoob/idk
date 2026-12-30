// Moving, resizing, adding and removing tiles (finger, mouse or keyboard), and making boards.
'use strict';
(function () {
  const D = Dash, { $, el, esc } = D, grid = $('grid'); let on = false, foot = null;
  const list = () => D.board().tiles, at = id => list().findIndex(t => t.id === id), say = t => window.GS && GS.say(t);
  const sizes = t => D.cols() < 2 ? '' : `${Math.min(t.w, D.cols())} of ${D.cols()} columns wide, ${t.h ? t.h + ' high' : 'as high as it needs'}`;
  function shift(id, by) { const l = list(), i = at(id), j = i + by; if (i < 0 || j < 0 || j >= l.length) return; l.splice(j, 0, l.splice(i, 1)[0]); done(id); say(`Place ${j + 1} of ${l.length}`); }
  function wide(id, by) { const t = list()[at(id)]; t.w = Math.max(1, Math.min(D.cols(), t.w + by)); done(id); say(sizes(t)); }
  function high(id, by) { const t = list()[at(id)], x = D.live.get(id); if (!by) t.h = 0; else t.h = Math.max(160, Math.min(1600, Math.round((t.h || x.box.offsetHeight) / 40) * 40 + by * 40)); done(id); say(sizes(t)); }
  function remove(id) { const l = list(), i = at(id), t = l.splice(i, 1)[0], b = D.board(); D.saveBoards(); if (on) { cover(); const n = l[Math.min(i, l.length - 1)]; if (n) grip(n.id).focus(); } D.undo(`Removed ${D.KINDS[t.k].name}. What's in it stays saved.`, () => { b.tiles.splice(Math.min(i, b.tiles.length), 0, t); D.saveBoards(); if (on) cover(); }); }
  const grip = id => D.live.get(id).box.querySelector('.arr');
  function done(id) { D.saveBoards(); for (const x of D.live.values()) if (x.api && x.api.resize) x.api.resize(); if (on) { cover(); grip(id).focus(); } }
  function cover() {   // every tile gets a cover with its name and its keys
    const one = D.cols() < 2; grid.classList.toggle('one', one);
    list().forEach((t, i) => {
      const x = D.live.get(t.id); let a = x.box.querySelector('.arr'); const k = D.KINDS[t.k];
      if (!a) { x.box.append(a = el(`<div class="arr" tabindex="0" role="group"><span class="arr-grip" aria-hidden="true">⠿</span><b></b><span class="arr-keys"><button type="button" data-a="-1" aria-label="Move back">◀</button><button type="button" data-a="1" aria-label="Move on">▶</button><button type="button" class="w" data-a="size" aria-label="Size">⛶</button><button type="button" data-a="x" aria-label="Remove">✕</button></span><span class="rz" aria-hidden="true"></span></div>`)); a.dataset.id = t.id; }
      a.querySelector('b').textContent = `${k.ic} ${t.o.list || k.name}`; a.setAttribute('aria-label', `${k.name}, ${i + 1} of ${list().length}. ${sizes(t)}. Arrow keys move it, shift and arrow keys change the size, delete removes it.`);
      a.querySelector('[data-a="-1"]').textContent = one ? '▲' : '◀'; a.querySelector('[data-a="1"]').textContent = one ? '▼' : '▶'; [...x.box.children].forEach(c => { if (c !== a) c.inert = true; }); D.size(x);
    });
  }
  function start() {
    if (on) return stop(); on = true; grid.classList.add('arranging'); $('arrange').textContent = '✓ Done'; cover();
    foot = el(`<div class="arr-foot"><button type="button" class="btn" data-a="pick">➕ Add tiles</button><button type="button" class="btn" data-a="name">🏷 Board</button><button type="button" class="btn primary" data-a="done">✓ Done</button></div>`);
    foot.onclick = e => { const a = (e.target.closest('button') || { dataset: {} }).dataset.a; if (a === 'pick') pick(); else if (a === 'name') settings(); else if (a === 'done') stop(); }; document.body.append(foot); say('Arrange your tiles. Tab goes from tile to tile, arrow keys move a tile.');
  }
  function stop() { on = false; grid.classList.remove('arranging', 'one'); $('arrange').textContent = '✏ Arrange'; grid.querySelectorAll('.arr').forEach(a => a.remove()); grid.querySelectorAll('[inert]').forEach(c => { c.inert = false; }); if (foot) foot.remove(); foot = null; D.live.forEach(D.size); $('arrange').focus({ preventScroll: true }); }
  document.addEventListener('keydown', e => {
    if (!on || document.querySelector('dialog[open], .pop')) return; if (e.key === 'Escape') { e.preventDefault(); return stop(); }
    const a = document.activeElement; if (!a || !a.classList.contains('arr')) return; const id = a.dataset.id, k = e.key;
    if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); return remove(id); } if (!k.startsWith('Arrow')) return; e.preventDefault();
    if (e.shiftKey) k === 'ArrowLeft' ? wide(id, -1) : k === 'ArrowRight' ? wide(id, 1) : high(id, k === 'ArrowUp' ? -1 : 1); else shift(id, k === 'ArrowLeft' || k === 'ArrowUp' ? -1 : 1);
  });
  grid.addEventListener('click', e => {
    const b = on && e.target.closest('.arr button'); if (!b) return; const id = b.closest('.arr').dataset.id, t = list()[at(id)], a = b.dataset.a;
    if (a === 'x') remove(id); else if (a === 'size') D.pop(b, [...(D.cols() > 1 ? Array.from({ length: D.cols() }, (_, i) => ({ ic: '⇄', name: i ? `${i + 1} columns wide` : 'One column wide', on: t.w === i + 1, run: () => { t.w = i + 1; done(id); } })) : []), { ic: '✨', name: 'As high as it needs', on: !t.h, run: () => high(id, 0) }, ...[['Low', 240], ['Middle', 420], ['High', 640]].map(([n, h]) => ({ ic: '⇅', name: n, on: t.h === h, run: () => { t.h = h; done(id); } }))]); else shift(id, +a);
  });
  grid.addEventListener('pointerdown', e => {
    const a = on && e.target.closest('.arr'); if (!a || e.button || e.target.closest('button')) return; const id = a.dataset.id, x = D.live.get(id), box = x.box, t = x.t, rz = e.target.closest('.rz'), g = e.target.closest('.arr-grip'); if (e.pointerType === 'touch' && !g && !rz) return;
    e.preventDefault(); a.focus({ preventScroll: true }); let px = e.clientX, py = e.clientY, last = null, raf = 0, moved = false; const r0 = box.getBoundingClientRect(), gx = px - r0.left, gy = py - r0.top;
    const place = () => { box.style.transform = ''; const r = box.getBoundingClientRect(); box.style.transform = `translate(${px - gx - r.left}px, ${py - gy - r.top}px)`; };
    const move = ev => {
      px = ev.clientX; py = ev.clientY; if (!moved && Math.hypot(px - e.clientX, py - e.clientY) < 5) return; moved = true;
      if (rz) { const n = D.cols(), cw = grid.clientWidth / n; t.w = Math.max(1, Math.min(n, Math.round((r0.width + px - e.clientX) / cw))); const h = r0.height + py - e.clientY; if (Math.abs(py - e.clientY) > 16 || t.h) t.h = Math.max(160, Math.min(1600, Math.round(h / 20) * 20)); D.size(x); return; }
      box.classList.add('moving'); const under = document.elementsFromPoint(px, py).map(n => n.closest('#grid > .box')).find(b => b && b !== box);
      if (under && under !== last) { last = under; const l = list(), i = at(id), j = l.findIndex(y => D.live.get(y.id).box === under); if (j >= 0) { l.splice(j, 0, l.splice(i, 1)[0]); D.draw(); } } else if (!under) last = null; place();
    };
    const roll = () => { raf = requestAnimationFrame(roll); if (!moved || rz) return; const v = py < 70 ? py - 70 : py > innerHeight - 90 ? py - innerHeight + 90 : 0; if (v) { scrollBy(0, v / 6); place(); } };
    const end = () => { cancelAnimationFrame(raf); for (const [k, f] of [['pointermove', move], ['pointerup', end], ['pointercancel', end]]) document.removeEventListener(k, f); box.classList.remove('moving'); box.style.transform = ''; D.dragged(); if (moved) done(id); };
    for (const [k, f] of [['pointermove', move], ['pointerup', end], ['pointercancel', end]]) document.addEventListener(k, f); raf = requestAnimationFrame(roll);
  });
  grid.addEventListener('dblclick', e => { if (on && e.target.closest('.rz')) high(e.target.closest('.arr').dataset.id, 0); });
  addEventListener('resize', () => { if (on) cover(); }); D.on('boards', () => { if (on) setTimeout(cover, 0); });

  // ================= Adding tiles, boards =================
  function pick() {
    const d = D.dialog('Add tiles', '<p class="muted">Tap one to put it on this board, or to take it off again. What you wrote stays saved either way.</p><div class="kindlist"></div>'), box = d.querySelector('.kindlist');
    const draw = () => { box.innerHTML = Object.entries(D.KINDS).map(([k, x]) => { const n = list().filter(t => t.k === k).length; return `<button type="button" class="big-key ${n ? 'on' : ''}" data-k="${k}" ${x.many ? '' : `aria-pressed="${!!n}"`}><span class="ic">${x.ic}</span><span><b>${x.name}</b><small>${x.say}</small></span><i>${n && !x.many ? '✓' : '➕'}</i></button>`; }).join(''); };
    box.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k, l = list(), i = l.findIndex(t => t.k === k);
      if (i >= 0 && !D.KINDS[k].many) { l.splice(i, 1); D.saveBoards(); } else { const t = D.tile(k === 'cards' ? ['cards', 2] : k === 'plan' ? ['plan', 1, 560] : k); l.push(t); D.saveBoards(); const x = D.live.get(t.id); if (x) d.addEventListener('close', () => x.box.scrollIntoView({ block: 'center' }), { once: true }); }
      draw(); box.querySelector(`[data-k="${k}"]`).focus(); if (on) cover();
    }; draw();
  }
  function newBoard() {
    const d = D.dialog('A new board', `<p class="muted">Pick one to start from. You can change everything later.</p><div class="kindlist">${Object.entries(D.READY).map(([k, r]) => `<button type="button" class="big-key" data-k="${k}"><span class="ic">${r[0]}</span><span><b>${r[1]}</b><small>${r[2]}</small></span></button>`).join('')}</div>`);
    d.querySelector('.kindlist').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (D.boards().length >= 12) return D.toast('12 boards is the most this page can hold.'); const n = D.ready(b.dataset.k); if (b.dataset.k === 'empty') n.name = 'Board ' + (D.boards().length + 1); D.boards().push(n); D.saveBoards(); D.go(n.id); d.close(); if (window.GS) GS.result('dash-boards', D.boards().length); if (!n.tiles.length) pick(); };
  }
  function settings() {
    const b = D.board(), ICONS = ['🏠', '🎒', '🚀', '🕒', '🌿', '📚', '🎨', '🎮', '🏆', '🎵', '💡', '🌍', '🔬', '❤', '⭐', '🐾'];
    const d = D.dialog('This board', `<label>Name<input class="field" maxlength="24" value="${esc(b.name)}"></label><div class="picks gap" role="group" aria-label="Icon">${ICONS.map(i => `<button type="button" data-i="${i}" class="${i === b.ic ? 'on' : ''}" aria-label="Icon ${i}">${i}</button>`).join('')}</div><div class="row-form gap keys-row"><button type="button" class="btn" data-a="-1">← Move left</button><button type="button" class="btn" data-a="1">→ Move right</button><button type="button" class="btn" data-a="del">🗑 Delete board</button></div>`);
    d.querySelector('input').oninput = e => { b.name = e.target.value.trim() || 'Board'; D.saveBoards(); };
    d.onclick = e => {
      const t = e.target.closest('button'); if (!t) { if (e.target === d) d.close(); return; } const l = D.boards(), i = l.indexOf(b);
      if (t.dataset.i) { b.ic = t.dataset.i; d.querySelectorAll('[data-i]').forEach(x => x.classList.toggle('on', x === t)); D.saveBoards(); }
      else if (t.dataset.a === 'del') { if (l.length < 2) return D.toast('This is your only board. Make another one first.'); l.splice(i, 1); D.saveBoards(); D.go(l[Math.max(0, i - 1)].id); d.close(); D.undo(`Deleted the board “${b.name}”`, () => { l.splice(i, 0, b); D.saveBoards(); D.go(b.id); }); }
      else if (t.dataset.a) { const j = i + +t.dataset.a; if (j >= 0 && j < l.length) { l.splice(j, 0, l.splice(i, 1)[0]); D.saveBoards(); } }
    };
  }
  D.arrange = { toggle: start, start, stop, pick, newBoard, settings };
})();
