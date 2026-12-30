// To-dos: the list, the task board with columns, and "Next up" at the top of the page.
'use strict';
(function () {
  const D = Dash, { $, el, esc, get, put, data, make, short, uid } = D, W = When;
  const day20 = d => W.isDay(d) && d.startsWith('20'), hash = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 1e9, 7).toString(36);
  const minute = v => Number.isInteger(v) && v >= 0 && v < 1440;
  const repOk = r => r && typeof r === 'object' && 'dwmy'.includes(r.f || '?') && (r.until == null || W.isDay(r.until)) && (r.wd == null || Array.isArray(r.wd) && r.wd.every(w => w >= 0 && w < 7));
  const tidy = (o, i, seen) => {   // (kept from older versions: things without an id get one that's the same in every tab)
    o = { ...o, text: o.text.slice(0, 500) }; if (typeof o.id !== 'string' || seen.has(o.id)) o.id = 'o' + i + hash(o.text); seen.add(o.id);
    if (!minute(o.at)) delete o.at; if (!repOk(o.rep)) delete o.rep; if (typeof o.list !== 'string' || !o.list) delete o.list; return o;
  };
  data('todos', [], l => { const seen = new Set(); return l.filter(t => t && typeof t.text === 'string').map((t, i) => { t = tidy(t, i, seen); t.done = !!t.done; if (!day20(t.due)) { delete t.due; delete t.rep; } if (t.sub) t.sub = Array.isArray(t.sub) ? t.sub.filter(s => s && typeof s.text === 'string') : []; return t; }); });
  data('events', [], l => { const seen = new Set(); return l.filter(t => t && typeof t.text === 'string' && W.isDay(t.day)).map((t, i) => { t = tidy(t, i, seen); if (!(t.mins >= 0 && t.mins <= 20160)) delete t.mins; if (!(t.days >= 1 && t.days < 400)) delete t.days; if (t.ex && !Array.isArray(t.ex)) delete t.ex; if (t.tz && !W.zoneOk(t.tz)) delete t.tz; return t; }); });
  data('countdowns', [], l => l.filter(c => c && typeof c.name === 'string' && /^[1-9]\d{3,}-\d\d-\d\d$/.test(c.date)));
  data('reminders', [], l => l.filter(x => x && typeof x.text === 'string' && W.isDay(x.day)));
  data('habits', [], l => l.filter(h => h && typeof h.text === 'string').map((h, i) => ({ ...h, id: h.id || 'h' + i, log: h.log && typeof h.log === 'object' ? h.log : {} }))); data('goals', [], l => l.filter(g => g && typeof g.text === 'string'));
  data('done-log', {}); data('school', null);
  const lists = () => [...new Set(get('todos').map(t => t.list).filter(Boolean))].sort();

  // Ticks a task. One that repeats isn't over then: it moves on to its next day.
  function tick(t, on) {
    const now = W.today(), log = get('done-log'), was = structuredClone(t), k = on ? W.day(now) : t.on || W.day(now);
    let next = null;
    if (on && t.rep && t.due) { next = t.rep.count === 1 ? null : W.next({ day: t.due, rep: t.rep }, Math.max(now, W.num(t.due))); }
    if (next != null) { t.due = W.day(next); if (t.rep.count) t.rep = { ...t.rep, count: t.rep.count - 1 }; delete t.col; if (t.sub) t.sub.forEach(s => { s.done = false; }); }
    else { t.done = on; if (on) t.on = k; else delete t.on; if (on || t.col === 'done') delete t.col; }
    log[k] = Math.max(0, (log[k] || 0) + (on ? 1 : -1)); D.batch(() => { put('done-log'); put('todos'); });
    if (on && window.GS) { GS.sfx('point'); GS.result('dash-ticked', log[k]); }
    if (next != null) D.undo(`Done! Next time: ${W.sayDay(next, now)}`, () => { const i = get('todos').findIndex(x => x.id === was.id); if (i >= 0) get('todos')[i] = was; get('done-log')[k]--; put('todos'); });
  }
  function drop(gone, msg) {   // takes tasks out, with a way back
    const l = get('todos'), back = l.map((t, i) => [t, i]).filter(([t]) => gone(t)); put('todos', l.filter(t => !gone(t)));
    D.undo(msg, () => { const l = [...get('todos')]; back.forEach(([t, i]) => l.splice(Math.min(i, l.length), 0, t)); put('todos', l); });
  }
  function dueSay(t) {   // → what the little date button says, and its color
    if (!t.due) return ['📅', ''];
    const now = W.today(), n = W.num(t.due) - now;
    return [n < -1 ? `${-n} days late` : W.sayDay(now + n, now).replace(/^\w+, /, ''), n < 0 && !t.done ? 'set late' : n < 2 && !t.done ? 'set soon' : 'set'];
  }
  const meta = (t, chip) => [t.at != null && !(chip && t.due) ? '🕒 ' + W.clock(t.at, D.S().clock24) : '', t.rep ? '🔁 ' + W.sayRep(t.rep, t.due).replace(/ on (?:[A-Z][a-z]{2} \d+|the \d+\w\w)$/, '') : '', t.list ? '#' + t.list : '', t.sub && t.sub.length ? `✓ ${t.sub.filter(s => s.done).length}/${t.sub.length}` : ''].filter(Boolean);
  // Typing "friday 5pm" into the little field works too
  function add(text, list) {
    const r = window.Read && Read.read(text, new Date(), { h24: D.S().clock24, kind: 'todo' }), t = { id: uid(), text, done: false }, plain = { ...t };
    if (list) t.list = plain.list = list;
    if (r && r.day && !r.empty) { t.text = r.text; t.due = r.day; if (r.at != null) t.at = r.at; if (r.rep) t.rep = r.rep; if (r.list) t.list = r.list; if (r.pri) t.pri = 1; }
    get('todos').push(t); put('todos');
    if (t.due) D.whenLoaded(() => SiteJump.toast(`Due ${W.sayDay(W.num(t.due), W.today())}${t.at != null ? ', ' + W.clock(t.at, D.S().clock24) : ''}`, 6000, { label: 'Keep my words', run: () => { const l = get('todos'), i = l.findIndex(x => x.id === t.id); if (i >= 0) { l[i] = plain; put('todos'); } } }));
    return t;
  }

  // ================= The list =================
  const REPS = [['', 'Once'], ['d', 'Every day'], ['wd', 'School days'], ['w', 'Every week'], ['w2', 'Every 2 weeks'], ['m', 'Every month'], ['y', 'Every year']];
  const repKey = r => !r ? '' : r.f === 'w' && r.wd && r.wd.length === 5 ? 'wd' : r.f === 'w' && r.n === 2 ? 'w2' : (r.n || 1) > 1 || r.wd && r.wd.length > 1 || r.nth || r.until || r.count ? 'own' : r.f;
  const repOf = (k, due) => k === 'wd' ? { f: 'w', wd: [1, 2, 3, 4, 5] } : k === 'w2' ? { f: 'w', n: 2, wd: [W.wd(W.num(due))] } : k === 'w' ? { f: 'w', wd: [W.wd(W.num(due))] } : k ? { f: k } : undefined;
  D.reps = REPS; D.repKey = repKey; D.repOf = repOf;
  make.todo = (box, tile) => {
    box.classList.add('todo');
    box.innerHTML = `<div class="box-head"><h2>✅ <span class="nm">To-do</span> <span class="sub"></span></h2><span class="acts"><button type="button" class="link-btn clear">Clear done</button><button type="button" class="dots" aria-label="More for to-dos">⋯</button></span></div>
      <form class="row-form"><input class="field" placeholder="Add a task…" maxlength="200" aria-label="New task"><button class="btn primary" type="submit">Add</button></form>
      <div class="progress"><div></div></div><ul></ul><button type="button" class="link-btn more" hidden></button>`;
    const ul = box.querySelector('ul'), input = box.querySelector('form input'); let show = 60, opened = '';
    const mine = () => get('todos').filter(t => !tile.o.list || t.list === tile.o.list);
    const focus = (id, what) => { const li = [...ul.children].find(x => x.dataset.id === id), f = li && li.querySelector(what); if (f) f.focus(); };
    const save = (id, what) => { put('todos'); if (id) focus(id, what); };
    const GROUPS = ['Late', 'Today', 'Tomorrow', 'Next 7 days', 'Later', 'No date', 'Done'], group = t => { if (t.done) return 6; if (!t.due) return 5; const n = W.num(t.due) - W.today(); return n < 0 ? 0 : n < 2 ? n + 1 : n < 8 ? 3 : 4; };
    function row(t) {
      const li = el(`<li data-id="${esc(t.id)}" class="${t.done ? 'done' : ''}${t.pri && !t.done ? ' pri' : ''}${t.due ? ' dated' : ''}"><button class="grip" type="button" title="Drag to move (or use the ↑ ↓ keys)">⠿</button><input type="checkbox" ${t.done ? 'checked' : ''}><div class="mid"><span class="t" role="button" tabindex="0" title="Click to edit"></span><small></small></div><label class="when-due" title="When is it due?"><span></span><input type="date" min="2000-01-01" max="2099-12-31"></label><button class="x-btn" type="button">✕</button><button class="open" type="button" aria-expanded="${opened === t.id}">▾</button></li>`);
      const q = s => li.querySelector(s), m = meta(t, true); q('.t').textContent = t.text; if (m.length) q('small').textContent = m.join(' · '); else q('small').remove();
      q('.grip').setAttribute('aria-label', `Move “${t.text}”: use the up and down keys`); q('input').setAttribute('aria-label', `Done: ${t.text}`); q('.x-btn').setAttribute('aria-label', `Delete “${t.text}”`); q('.open').setAttribute('aria-label', `More about “${t.text}”`);
      q('input').onchange = e => { tick(t, e.target.checked); focus(t.id, 'input'); };
      q('.x-btn').onclick = () => drop(x => x.id === t.id, `Deleted “${short(t.text)}”`);
      const chip = q('.when-due'), date = chip.querySelector('input'), [say, cls] = dueSay(t); chip.firstChild.textContent = say + (t.due && t.at != null ? ', ' + W.clock(t.at, D.S().clock24) : ''); chip.className = 'when-due ' + cls; date.value = t.due || ''; date.setAttribute('aria-label', `When “${t.text}” is due${t.due ? ': ' + say : ''}`);
      date.onclick = () => { try { date.showPicker(); } catch (e) {} };
      date.onchange = () => { if (date.value && !day20(date.value)) return; if (date.value) t.due = date.value; else { delete t.due; delete t.rep; } save(t.id, '.when-due input'); };   // (half-typed years don't count)
      q('.t').onclick = () => edit(li, t); q('.t').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); edit(li, t); } };
      q('.open').onclick = () => { opened = opened === t.id ? '' : t.id; draw(); focus(t.id, '.open'); };
      if (opened === t.id) li.append(details(t));
      return li;
    }
    function details(t) {
      const d = el(`<div class="detail"><ul class="steps"></ul><form class="row-form"><input class="field" placeholder="Add a small step…" maxlength="200" aria-label="New step"><button class="btn" aria-label="Add step">➕</button></form>
        <div class="fields"><label>Time<input class="field" type="time" value="${t.at != null ? W.clock(t.at, true) : ''}"></label><label>Repeat<select class="field">${REPS.concat(repKey(t.rep) === 'own' ? [['own', W.sayRep(t.rep, t.due)]] : []).map(([k, n]) => `<option value="${k}" ${repKey(t.rep) === k ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
        <label>List<input class="field" data-f="list" maxlength="24" placeholder="School" list="todo-lists" value="${esc(t.list || '')}"></label></div>
        <div class="row-form keys-row"><button type="button" class="btn" data-a="pri" aria-pressed="${!!t.pri}">⭐ Important</button><button type="button" class="btn" data-a="focus">⏱ Focus</button><button type="button" class="btn" data-a="plan">🕒 Plan</button><button type="button" class="btn" data-a="del">🗑 Delete</button></div><datalist id="todo-lists">${lists().map(l => `<option value="${esc(l)}">`).join('')}</datalist></div>`);
      const steps = d.querySelector('.steps'), f = d.querySelector('form');
      (t.sub || []).forEach((s, i) => {
        const li = el(`<li class="${s.done ? 'done' : ''}"><input type="checkbox" ${s.done ? 'checked' : ''}><span class="t"></span><button class="x-btn" type="button">✕</button></li>`); li.querySelector('.t').textContent = s.text;
        li.querySelector('input').setAttribute('aria-label', 'Done: ' + s.text); li.querySelector('.x-btn').setAttribute('aria-label', 'Delete step ' + s.text);
        li.querySelector('input').onchange = e => { s.done = e.target.checked; put('todos'); const b = ul.querySelectorAll('.steps input')[i]; if (b) b.focus(); }; li.querySelector('.x-btn').onclick = () => { t.sub.splice(i, 1); put('todos'); };
        steps.append(li);
      });
      f.onsubmit = e => { e.preventDefault(); const v = f.firstElementChild.value.trim(); if (!v) return; (t.sub = t.sub || []).push({ text: v, done: false }); put('todos'); focus(t.id, '.detail form input'); };
      const need = () => { if (!t.due) t.due = W.day(W.today()); }, [time, rep, list] = d.querySelectorAll('.fields .field');
      time.onchange = () => { if (time.value) { const [h, m] = time.value.split(':'); t.at = h * 60 + +m; need(); } else delete t.at; save(t.id, '.fields input[type=time]'); };
      rep.onchange = () => { if (rep.value === 'own') return; if (rep.value) need(); t.rep = repOf(rep.value, t.due); if (!t.rep) delete t.rep; save(t.id, 'select'); };
      list.onchange = () => { const v = list.value.replace('#', '').trim(); if (v) t.list = v; else delete t.list; save(t.id, '[data-f=list]'); };
      d.querySelector('.keys-row').onclick = e => { const a = (e.target.closest('button') || { dataset: {} }).dataset.a; if (a === 'pri') { if (t.pri) delete t.pri; else t.pri = 1; save(t.id, '[data-a=pri]'); } else if (a === 'del') drop(x => x.id === t.id, `Deleted “${short(t.text)}”`); else if (a === 'focus') D.focusOn(t.text); else if (a === 'plan') D.open('cal', c => c.planTodo(t)); };
      return d;
    }
    function edit(li, t) {
      const b = el('<input class="field edit" maxlength="500" aria-label="Edit task">'); let over = false; b.value = t.text;
      const end = (keep, stay) => { if (over) return; over = true; const v = b.value.trim(); if (keep && !v) return drop(x => x.id === t.id, `Deleted “${short(t.text)}”`); const now = get('todos').find(x => x.id === t.id); if (keep && now) now.text = v; b.classList.remove('edit'); save(stay && t.id, '.t'); };
      b.onkeydown = e => { if (e.key === 'Enter') end(true, true); else if (e.key === 'Escape') { e.stopPropagation(); end(false, true); } }; b.onblur = () => end(true);
      li.querySelector('.mid').replaceWith(b); b.focus(); b.select();
    }
    function draw() {
      const all = mine(), byDate = tile.o.by === 'date', done = all.filter(t => t.done).length; let l = all;
      if (byDate) l = all.map((t, i) => [group(t), t, i]).sort((a, b) => a[0] - b[0] || (a[1].due || '') .localeCompare(b[1].due || '') || (a[1].at ?? 1440) - (b[1].at ?? 1440) || a[2] - b[2]).map(x => x[1]);
      const top = ul.scrollTop, frag = document.createDocumentFragment(); let g = -1;
      if (!l.length) frag.append(el('<li class="empty">Nothing to do. Nice!</li>'));
      for (const t of l.slice(0, show)) { if (byDate && group(t) !== g) { g = group(t); frag.append(el(`<li class="group">${GROUPS[g]}</li>`)); } frag.append(row(t)); }
      ul.replaceChildren(frag); ul.scrollTop = top; ul.classList.toggle('sorted', byDate); ul.classList.toggle('detailed', !!ul.querySelector('.detail'));
      box.querySelector('.nm').textContent = tile.o.list || 'To-do'; box.querySelector('.sub').textContent = all.length ? `${done}/${all.length}` : ''; box.querySelector('.progress > div').style.width = all.length ? done / all.length * 100 + '%' : '0'; box.querySelector('.clear').hidden = !done;
      const more = box.querySelector('.more'); more.hidden = l.length <= show; more.textContent = `Show more (${l.length - show})`;
    }
    box.querySelector('.more').onclick = () => { show += 100; draw(); };
    box.querySelector('form').onsubmit = e => { e.preventDefault(); const v = input.value.trim(); if (!v) return; const t = add(v, tile.o.list); input.value = ''; if (mine().length > show) { show = mine().length; draw(); } const li = [...ul.children].find(x => x.dataset.id === t.id); if (li) ul.scrollTop = li.offsetTop - ul.offsetTop - 60; };
    input.addEventListener('focus', () => D.need('read').catch(() => {}), { once: true });
    box.querySelector('.clear').onclick = () => { const n = mine().filter(t => t.done).length, ids = new Set(mine().filter(t => t.done).map(t => t.id)); drop(t => ids.has(t.id), `Cleared ${n} done task${n === 1 ? '' : 's'}`); input.focus(); };
    box.querySelector('.dots').onclick = e => D.pop(e.currentTarget, [{ ic: '↕'.replace('↕', '☰'), name: 'In my own order', on: tile.o.by !== 'date', run: () => { delete tile.o.by; D.saveBoards(); draw(); } }, { ic: '📅', name: 'Sorted by date', on: tile.o.by === 'date', run: () => { tile.o.by = 'date'; D.saveBoards(); draw(); } },
      { ic: '📋', name: 'All lists', on: !tile.o.list, run: () => { delete tile.o.list; D.saveBoards(); draw(); } }, ...lists().map(l => ({ ic: '🏷', name: l, on: tile.o.list === l, run: () => { tile.o.list = l; D.saveBoards(); draw(); } }))]);
    // Move a task by dragging ⠿, or with the up and down keys
    const place = (id, before) => { const l = get('todos'), t = l.splice(l.findIndex(x => x.id === id), 1)[0], i = before ? l.findIndex(x => x.id === before) : -1; l.splice(i < 0 ? l.length : i, 0, t); put('todos'); };
    ul.addEventListener('keydown', e => {
      if (!e.target.classList.contains('grip') || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') || tile.o.by === 'date') return;
      e.preventDefault(); const li = e.target.closest('li'), to = e.key === 'ArrowUp' ? li.previousElementSibling : li.nextElementSibling && li.nextElementSibling.nextElementSibling, id = li.dataset.id;
      if (e.key === 'ArrowUp' ? !to : !li.nextElementSibling) return; place(id, to && to.dataset.id); focus(id, '.grip');
    });
    ul.addEventListener('pointerdown', e => {
      const grip = e.target.closest('.grip'); if (!grip || e.button) return;
      e.preventDefault(); const li = grip.closest('li'); li.classList.add('drag');
      const move = ev => {
        const next = [...ul.children].filter(x => x !== li).find(x => { const b = x.getBoundingClientRect(); return ev.clientY < b.top + b.height / 2; }); if (next !== li.nextElementSibling) ul.insertBefore(li, next || null);
        const b = ul.getBoundingClientRect(); if (ev.clientY < b.top + 24) ul.scrollTop -= 8; else if (ev.clientY > b.bottom - 24) ul.scrollTop += 8;
      };
      const end = () => { for (const [k, f] of [['pointermove', move], ['pointerup', end], ['pointercancel', end]]) document.removeEventListener(k, f); li.classList.remove('drag'); D.dragged(); const next = li.nextElementSibling, prev = li.previousElementSibling; if (next && next.dataset.id) place(li.dataset.id, next.dataset.id); else if (prev && prev.dataset.id) { const l = get('todos'), i = l.findIndex(x => x.id === prev.dataset.id); place(li.dataset.id, l[i + 1] && l[i + 1].id !== li.dataset.id ? l[i + 1].id : l[i + 2] && l[i + 2].id); } };
      for (const [k, f] of [['pointermove', move], ['pointerup', end], ['pointercancel', end]]) document.addEventListener(k, f);
    });
    return { draw };
  };

  // ================= The task board =================
  const COLS = [['', 'To do'], ['doing', 'Doing'], ['done', 'Done']], colOf = t => t.done ? 'done' : t.col === 'doing' ? 'doing' : '';
  function toCol(t, c) { if (c === colOf(t)) return; if (c === 'done') tick(t, true); else { if (t.done) tick(t, false); if (c) t.col = c; else delete t.col; put('todos'); } }
  make.cards = (box, tile) => {
    box.classList.add('cards'); let at = '';
    box.innerHTML = `<div class="box-head"><h2>📋 Task board</h2><button type="button" class="dots" aria-label="More for the task board">⋯</button></div><div class="seg one" role="group" aria-label="Column"></div><div class="lanes"></div>`;
    const lanes = box.querySelector('.lanes'), seg = box.querySelector('.seg');
    function draw() {
      const l = get('todos').filter(t => !tile.o.list || t.list === tile.o.list), one = box.clientWidth < 520; box.classList.toggle('single', one);
      seg.innerHTML = COLS.map(([k, n]) => `<button type="button" data-c="${k}" class="${k === at ? 'on' : ''}">${n} ${l.filter(t => colOf(t) === k).length}</button>`).join(''); seg.hidden = !one;
      lanes.replaceChildren(...COLS.filter(([k]) => !one || k === at).map(([k, n]) => {
        const c = l.filter(t => colOf(t) === k), lane = el(`<div class="lane" data-c="${k}"><h3>${n} <span>${c.length}</span></h3><ul></ul>${k === 'done' ? '' : `<form><input class="field" placeholder="Add a card…" maxlength="200" aria-label="New card in ${n}"></form>`}</div>`);
        lane.querySelector('ul').append(...(k === 'done' ? c.slice(-30).reverse() : c.slice(0, 60)).map(t => { const m = [t.due ? '📅 ' + dueSay(t)[0] : '', ...meta(t)].filter(Boolean), i = COLS.findIndex(x => x[0] === k), li = el(`<li class="kc${t.pri ? ' pri' : ''}" tabindex="0" data-id="${esc(t.id)}"><b></b>${m.length ? '<small></small>' : ''}<span class="mv">${i ? `<button type="button" data-to="${COLS[i - 1][0]}" aria-label="Move to ${COLS[i - 1][1]}">←</button>` : ''}${i < 2 ? `<button type="button" data-to="${COLS[i + 1][0]}" aria-label="Move to ${COLS[i + 1][1]}">→</button>` : ''}</span></li>`); li.firstChild.textContent = t.text; if (m.length) li.querySelector('small').textContent = m.join(' · '); return li; }));
        const f = lane.querySelector('form'); if (f) f.onsubmit = e => { e.preventDefault(); const v = f.firstElementChild.value.trim(); if (!v) return; const t = add(v, tile.o.list); if (k) { t.col = k; put('todos'); } const i = lanes.querySelector(`[data-c="${k}"] input`); if (i) i.focus(); };
        return lane;
      }));
    }
    seg.onclick = e => { const b = e.target.closest('button'); if (b) { at = b.dataset.c; draw(); } };
    const move = (li, c) => { const t = get('todos').find(x => x.id === li.dataset.id), col = lanes.querySelector(`[data-c="${c}"]`); if (!t) return; toCol(t, c); const f = [...lanes.querySelectorAll('.kc')].find(x => x.dataset.id === t.id); if (f) f.focus(); if (!col && window.GS) GS.say(`Moved to ${COLS.find(x => x[0] === c)[1]}`); };
    lanes.onclick = e => { const b = e.target.closest('[data-to]'); if (b) move(b.closest('li'), b.dataset.to); };
    lanes.onkeydown = e => { const li = e.target; if (!li.classList || !li.classList.contains('kc')) return; const i = COLS.findIndex(x => x[0] === li.closest('.lane').dataset.c), j = i + (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0); if (j !== i && COLS[j]) { e.preventDefault(); move(li, COLS[j][0]); } };
    lanes.onpointerdown = e => {   // drag a card to another column (with a finger: hold it a moment first)
      const li = e.target.closest('.kc'); if (!li || e.button || e.target.closest('button') || box.classList.contains('single')) return;
      let on = false, ghost = null; const x0 = e.clientX, y0 = e.clientY, start = () => { on = true; ghost = li.cloneNode(true); ghost.className = 'kc ghost'; ghost.style.width = li.offsetWidth + 'px'; document.body.append(ghost); li.classList.add('moving'); go(e); };
      const hold = e.pointerType === 'touch' ? setTimeout(start, 260) : 0, lane = ev => { const l = document.elementsFromPoint(ev.clientX, ev.clientY).find(x => x.classList && x.classList.contains('lane')); return l && lanes.contains(l) ? l : null; };
      const go = ev => { ghost.style.transform = `translate(${ev.clientX - 40}px, ${ev.clientY - 20}px)`; lanes.querySelectorAll('.lane').forEach(l => l.classList.toggle('over', l === lane(ev))); };
      const mv = ev => { if (!on) { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return; if (hold) return end(ev); start(); } go(ev); }, stop = ev => { if (on) ev.preventDefault(); };
      const end = ev => { clearTimeout(hold); for (const [k, f] of [['pointermove', mv], ['pointerup', end], ['pointercancel', end]]) document.removeEventListener(k, f); document.removeEventListener('touchmove', stop); if (!on) return; D.dragged(); const l = ev.type === 'pointerup' && lane(ev); ghost.remove(); li.classList.remove('moving'); lanes.querySelectorAll('.over').forEach(x => x.classList.remove('over')); if (l) move(li, l.dataset.c); };
      for (const [k, f] of [['pointermove', mv], ['pointerup', end], ['pointercancel', end]]) document.addEventListener(k, f); document.addEventListener('touchmove', stop, { passive: false });
    };
    box.querySelector('.dots').onclick = e => D.pop(e.currentTarget, [{ ic: '📋', name: 'All lists', on: !tile.o.list, run: () => { delete tile.o.list; D.saveBoards(); draw(); } }, ...lists().map(l => ({ ic: '🏷', name: l, on: tile.o.list === l, run: () => { tile.o.list = l; D.saveBoards(); draw(); } }))]);
    return { draw, resize: draw };
  };

  // ================= What's on =================
  // Everything from day a to day b: events, tasks that are due, lessons, countdowns → [{ kind, n: day, at, mins, text, … }], in order
  function agenda(a, b, o = {}) {
    const out = W.expand(get('events'), a, b).map(x => ({ ...x, kind: x.e.todo || x.e.plan ? 'plan' : 'event', text: x.e.text, mins: x.at == null ? 0 : x.e.mins || 0 })), A = W.day(a), B = W.day(b);
    for (const t of get('todos')) if (t.due && t.due >= A && t.due <= B && (!t.done || o.done)) out.push({ kind: 'todo', t, n: W.num(t.due), at: t.at ?? null, mins: 0, text: t.text });
    for (const c of get('countdowns')) for (let y = 0; y < (c.y ? 2 : 1); y++) { const n = W.num(c.y ? (+A.slice(0, 4) + y) + c.date.slice(-6).replace('-02-29', W.len(+A.slice(0, 4) + y, 2) === 29 ? '-02-29' : '-02-28') : c.date); if (n >= a && n <= b) out.push({ kind: 'count', n, at: null, mins: 0, text: c.name, c }); }
    if (!o.free) out.push(...W.expand(get('reminders'), a, b).map(x => ({ ...x, kind: 'remind', text: x.e.text, mins: 0 })));
    if (get('school') && !o.free) for (let n = a; n <= Math.min(b, a + 40); n++) out.push(...W.lessons(get('school'), n).map(l => ({ ...l, kind: 'lesson', n })));
    return out.sort((x, y) => x.n - y.n || (x.at ?? -1) - (y.at ?? -1));
  }
  const ICON = { event: '📅', remind: '⏰', plan: '🕒', todo: '✅', lesson: '🏫', count: '🎉' };
  function nextUp() {
    const box = $('next'), now = W.today(), m = W.mins(), h24 = D.S().clock24, late = get('todos').filter(t => t.due && !t.done && W.num(t.due) < now).sort((a, b) => a.due < b.due ? -1 : 1);
    const coming = agenda(now, now + 7).filter(x => x.n > now || x.kind === 'todo' || x.at == null || x.at + Math.max(x.mins, 10) > m), today = coming.filter(x => x.n === now), l = [...late.slice(0, 2).map(t => ({ kind: 'todo', t, n: W.num(t.due), at: null, text: t.text, late: true })), ...today, ...(today.length < 3 ? coming.filter(x => x.n > now && x.kind !== 'lesson') : [])].slice(0, 5);
    box.hidden = !l.length; if (!l.length) return;
    const when = x => x.late ? dueSay(x.t)[0] : x.n === now ? x.at == null ? 'Today' : x.at > m && x.at - m < 60 ? `in ${x.at - m} min` : x.at <= m && x.mins ? 'now' : W.clock(x.at, h24) : `${W.sayDay(x.n, now)}${x.at != null ? ' ' + W.clock(x.at, h24) : ''}`;
    box.innerHTML = `<h2>Next up</h2><ul></ul>${late.length > 2 ? `<p>and ${late.length - 2} more that ${late.length === 3 ? 'is' : 'are'} late</p>` : ''}`;
    box.querySelector('ul').append(...l.map(x => { const li = el(`<li class="${x.late ? 'late' : ''}">${x.kind === 'todo' ? '<input type="checkbox">' : `<span class="ic">${ICON[x.kind]}</span>`}<b></b><time></time></li>`); li.querySelector('b').textContent = x.text; li.querySelector('time').textContent = when(x); if (x.t) { const c = li.querySelector('input'); c.setAttribute('aria-label', `Done: ${x.text}`); c.onchange = () => tick(x.t, true); } return li; }));
  }
  D.on('todos events countdowns reminders school settings day minute', nextUp);
  Object.assign(D, { agenda, tick, addTodo: add, lists, ICON, dueSay, nextUp, toCol });
})();
