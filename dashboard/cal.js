// Calendar (day, week, month), the day plan with blocks you drag, editing events, calendar files and printing the day.
'use strict';
(function () {
  const D = Dash, { el, esc, get, put, make, short, uid } = D, W = When, { num, day, ymd, pad } = W;
  const h24 = () => D.S().clock24, clock = at => W.clock(at, h24()), t12 = at => clock(at).replace(':00', ''), today = W.today, HUES = [222, 150, 8, 38, 280, 190, 330, 95];   // ✏️ EDIT: the colors of events (0 to 360 around the color wheel)
  const hueOf = x => x.kind === 'lesson' ? [...x.text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7) : x.kind === 'todo' ? 45 : x.kind === 'count' ? 330 : HUES[(x.e && x.e.c) || (x.kind === 'plan' ? 1 : x.kind === 'remind' ? 3 : 0)];
  const start = () => D.S().weekStart === 0 ? 0 : 1, weekOf = n => n - (W.wd(n) - start() + 7) % 7, item = e => get('events').find(x => x.id === e.id);
  const monthName = n => { const [y, m] = ymd(n); return `${new Date(y, m - 1, 1).toLocaleDateString('en', { month: 'long' })} ${y}`; }, whole = n => `${W.DAYS[W.wd(n)]}, ${new Date(ymd(n)[0], ymd(n)[1] - 1, ymd(n)[2]).toLocaleDateString('en', { month: 'long', day: 'numeric' })}`;

  // ================= Editing an event =================
  function editor(e, x) {   // e: an event (or the start of a new one) · x: the day of a repeating one that was tapped
    const old = e.id && item(e), v = structuredClone(old || e), k = D.repKey(v.rep), d = D.dialog(old ? 'Change event' : 'New event', `<form class="ev"><label>What<input class="field" name="text" maxlength="300" required value="${esc(v.text || '')}" placeholder="Soccer, dentist, party…"></label>
      <div class="fields"><label>Day<input class="field" type="date" name="day" required value="${v.day}"></label><label class="tm">From<input class="field" type="time" name="at" value="${W.clock(v.at ?? 960, true)}"></label><label class="tm">To<input class="field" type="time" name="to" value="${W.clock(((v.at ?? 960) + (v.mins || 60)) % 1440, true)}"></label><label class="ds">Days<input class="field" type="number" name="days" min="1" max="399" value="${v.days || 1}"></label></div>
      <label class="toggle">All day <input type="checkbox" name="all" ${v.at == null ? 'checked' : ''}></label>
      <div class="fields"><label>Repeat<select class="field" name="rep">${D.reps.concat(k === 'own' ? [['own', W.sayRep(v.rep, v.day)]] : []).map(([a, n]) => `<option value="${a}" ${a === k ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label><label class="un">Until<input class="field" type="date" name="until" value="${(v.rep && v.rep.until) || ''}"></label></div>
      <label>Place<input class="field" name="place" maxlength="200" value="${esc(v.place || '')}"></label><label>Notes<textarea class="field" name="note" rows="2" maxlength="1000">${esc(v.note || '')}</textarea></label>
      <div class="dotrow" role="group" aria-label="Color">${HUES.map((h, i) => `<button type="button" data-c="${i}" class="${i === (v.c || 0) ? 'on' : ''}" style="--h:${h}" aria-label="Color ${i + 1}"></button>`).join('')}</div>${v.tz ? `<p class="muted">Times are on the clocks in ${esc(v.tz.replace(/_/g, ' '))}.</p>` : ''}
      <div class="row-form keys-row"><button class="btn primary">✓ Save</button>${old ? `${old.rep && x ? '<button type="button" class="btn" data-a="one">🗑 Only this day</button>' : ''}<button type="button" class="btn" data-a="del">🗑 Delete${old.rep ? ' all' : ''}</button>` : ''}</div></form>`), f = d.querySelector('form'), g = f.elements;
    const sync = () => { f.classList.toggle('allday', g.all.checked); f.classList.toggle('reps', !!g.rep.value); }; f.oninput = sync; sync(); if (!old) g.text.focus();
    let mins = v.mins || 60; g.at.onchange = () => { const a = W.hm(g.at.value); if (a != null) g.to.value = W.clock((a + mins) % 1440, true); }; g.to.onchange = () => { mins = ((W.hm(g.to.value) - W.hm(g.at.value) + 1440) % 1440) || 1440; };
    f.onclick = ev => {
      const b = ev.target.closest('button'); if (!b) return; const l = get('events');
      if (b.dataset.c) { v.c = +b.dataset.c; f.querySelectorAll('[data-c]').forEach(q => q.classList.toggle('on', q === b)); }
      else if (b.dataset.a === 'del') { const i = l.indexOf(old); l.splice(i, 1); put('events'); d.close(); D.undo(`Deleted “${short(old.text)}”`, () => { get('events').splice(i, 0, old); put('events'); }); }
      else if (b.dataset.a === 'one') { old.ex = [...(old.ex || []), day(x.d)]; put('events'); d.close(); D.undo('Only this day is gone', () => { old.ex.pop(); put('events'); }); }
    };
    f.onsubmit = ev => {
      ev.preventDefault(); const o = { ...v, text: g.text.value.trim(), day: g.day.value }; if (!o.text || !W.isDay(o.day)) return; const at = W.hm(g.at.value);
      if (g.all.checked || at == null) { delete o.at; delete o.mins; delete o.tz; if (+g.days.value > 1) o.days = Math.min(399, +g.days.value); else delete o.days; } else { o.at = at; o.mins = mins; delete o.days; }
      if (g.rep.value !== 'own') { o.rep = D.repOf(g.rep.value, o.day); if (o.rep && o.rep.f === 'w' && o.rep.wd.length === 5) while (!o.rep.wd.includes(W.wd(num(o.day)))) o.day = day(num(o.day) + 1); } if (o.rep) { if (g.until.value && g.until.value >= o.day) o.rep.until = g.until.value; else delete o.rep.until; } else { delete o.rep; delete o.ex; }
      for (const q of ['place', 'note']) if (g[q].value.trim()) o[q] = g[q].value.trim(); else delete o[q]; const l = get('events'); if (old) l[l.findIndex(q => q.id === old.id)] = o; else l.push({ ...o, id: uid() }); put('events'); d.close(); if (window.GS) { GS.sfx('place'); if (!old) GS.result('dash-events', l.length); }
    };
  }
  function moved(x, n, at, mins) {   // a block was dragged somewhere else
    const e = item(x.e); if (!e) return; const l = get('events'), was = structuredClone(e), i = l.indexOf(e); let day1 = day(n), at1 = at; if (e.tz) { const ms = W.moment(n, at), w = ms + W.offset(ms, e.tz) * 60000; day1 = day(Math.floor(w / W.DAY)); at1 = Math.floor((w % W.DAY) / 60000); }
    if (e.rep) {   // only this one day moves, unless you say otherwise
      const one = { ...structuredClone(e), id: uid(), day: day1, at: at1, mins }; delete one.rep; delete one.ex; e.ex = [...(e.ex || []), day(x.d)]; l.push(one); put('events');
      D.whenLoaded(() => SiteJump.toast('Only this day was moved', 7000, { label: 'Move all', run: () => { const l = get('events').filter(q => q.id !== one.id), j = l.findIndex(q => q.id === e.id), by = num(day1) - x.d, s = { ...was, at: at1, mins, day: day(num(was.day) + by) }; if (s.rep.wd) s.rep.wd = s.rep.wd.map(w => (w + by + 70) % 7); if (s.rep.md > 0) s.rep.md = ymd(num(s.day))[2]; delete s.rep.nth; if (s.ex) s.ex = s.ex.map(q => day(num(q) + by)); if (j >= 0) l[j] = s; put('events', l); } }));
    } else { e.day = day1; e.at = at1; e.mins = mins; delete e.days; put('events'); D.undo(`Moved to ${W.sayDay(n, today())}, ${clock(at)}`, () => { const l = get('events'); l[l.findIndex(q => q.id === was.id)] = was; put('events'); }); }
  }

  // ================= A day (or a week) hour by hour =================
  const H = 48, snap = m => Math.round(m / 15) * 15;
  function hours(box, days, o = {}) {
    const all = D.agenda(days[0], days[days.length - 1]), t = today(), on = days.map(n => all.filter(x => x.n === n && x.at != null)), flat = on.flat(), a = Math.min(7, ...flat.map(x => Math.floor(x.at / 60))), z = Math.min(24, Math.max(22, ...flat.map(x => Math.ceil((x.at + (x.mins || 30)) / 60))));
    const whole = days.map(n => all.filter(x => (x.at == null || x.e && x.to > x.n) && x.n <= n && (x.to ?? x.n) >= n && (x.at == null))), y = m => (m / 60 - a) * H;
    box.innerHTML = `${days.length > 1 ? `<div class="dh"><i></i>${days.map(n => `<button type="button" data-day="${n}" class="${n === t ? 'now' : ''}">${W.DAYS[W.wd(n)].slice(0, 2)} <b>${ymd(n)[2]}</b></button>`).join('')}</div>` : ''}<div class="ad" ${whole.some(l => l.length) ? '' : 'hidden'}><i></i>${whole.map(l => `<div>${l.slice(0, 4).map(x => `<button type="button" class="ev-chip" data-i="${all.indexOf(x)}" style="--h:${hueOf(x)}">${esc(x.text)}</button>`).join('')}</div>`).join('')}</div>
      <div class="tg" style="height:${(z - a) * H}px"><div class="hr">${Array.from({ length: z - a }, (_, i) => `<span style="top:${i * H}px">${t12((a + i) * 60)}</span>`).join('')}</div>${days.map((n, i) => `<div class="col ${n === t ? 'now' : ''}" data-n="${n}">${n === t && W.mins() >= a * 60 ? `<hr style="top:${y(W.mins())}px">` : ''}</div>`).join('')}</div>`;
    const cols = [...box.querySelectorAll('.col')];
    on.forEach((l, c) => {   // things at the same time stand next to each other
      let group = [], end = -1; const flush = () => { const lanes = []; for (const x of group) { let i = lanes.findIndex(e => e <= x.at); if (i < 0) i = lanes.length; lanes[i] = x.at + Math.max(x.mins, 25); x.lane = i; } for (const x of group) x.of = lanes.length; group = []; };
      for (const x of l) { if (group.length && x.at >= end) { flush(); end = -1; } group.push(x); end = Math.max(end, x.at + Math.max(x.mins, 25)); } flush();
      for (const x of l) {
        const mine = x.kind === 'event' || x.kind === 'plan', todo = x.e && x.e.todo && get('todos').find(t => t.id === x.e.todo), done = x.e && x.e.done || todo && todo.done, len = Math.min(x.mins || 25, z * 60 - x.at), b = el(`<div class="blk ${x.kind} ${done ? 'done' : ''} ${len < 40 ? 'low' : ''}" ${mine ? 'tabindex="0" role="button"' : ''} style="--h:${hueOf(x)};top:${y(x.at)}px;height:${Math.max(23, len / 60 * H - 2)}px;left:${x.lane / x.of * 100}%;width:calc(${100 / x.of}% - 3px)"><b></b><small></small>${mine ? '<span class="rs"></span>' : ''}</div>`);
        b.querySelector('b').textContent = x.text; b.querySelector('small').textContent = `${clock(x.at)}${x.mins ? ' to ' + clock((x.at + x.mins) % 1440) : ''}${x.room ? ', ' + x.room : ''}${x.e && x.e.place ? ', ' + x.e.place : ''}`; b.setAttribute('aria-label', `${x.text}, ${b.querySelector('small').textContent}${mine ? '. Arrow keys move it, shift and arrow keys change how long it takes.' : ''}`); b.x = x;
        if (x.kind === 'plan') { const c = el(`<input type="checkbox" ${done ? 'checked' : ''} aria-label="Done: ${esc(x.text)}">`); c.onchange = () => { if (todo && !todo.done === c.checked) D.tick(todo, c.checked); const e = item(x.e); if (e) { if (c.checked) e.done = 1; else delete e.done; put('events'); } }; b.prepend(c); } cols[c].append(b);
      }
    });
    const minute = (col, cy) => a * 60 + (cy - col.getBoundingClientRect().top) / H * 60;
    box.onclick = e => { const b = e.target.closest('.ev-chip'), h = e.target.closest('[data-day]'); if (b) { const x = all[b.dataset.i]; if (x.e && x.kind !== 'remind') editor(x.e, x); } else if (h && o.day) o.day(+h.dataset.day); };
    box.onkeydown = e => {
      const b = e.target; if (!b.classList.contains('blk') || !b.x.e || !b.x.at && b.x.at !== 0) return; const x = b.x; if (e.key === 'Enter') { e.preventDefault(); return editor(x.e, x); } if (e.key === 'Delete') { const l = get('events'), i = l.indexOf(item(x.e)), was = l[i]; if (!x.e.rep) { l.splice(i, 1); put('events'); D.undo(`Deleted “${short(x.text)}”`, () => { get('events').splice(i, 0, was); put('events'); }); } else editor(x.e, x); return; }
      const up = e.key === 'ArrowUp' ? -15 : e.key === 'ArrowDown' ? 15 : 0, side = days.length > 1 ? (e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0) : 0; if (!up && !side || x.e.rep) return; e.preventDefault(); const q = item(x.e);
      if (e.shiftKey && up) q.mins = Math.max(15, x.mins + up); else if (q.tz) return; else { q.at = Math.max(0, Math.min(1425, x.at + up)); q.day = day(x.n + side); } put('events'); const again = [...document.querySelectorAll('.blk')].find(n => n.x && n.x.e && n.x.e.id === q.id); if (again) again.focus();
    };
    box.onpointerdown = e => {
      const col = e.target.closest('.col'), b = e.target.closest('.blk'); if (!col || e.button || e.target.closest('input') || b && !(b.x.kind === 'event' || b.x.kind === 'plan')) return;
      const x = b && b.x, rs = e.target.closest('.rs'), m0 = minute(col, e.clientY), touch = e.pointerType === 'touch'; let state = 0, n = x ? x.n : +col.dataset.n, at = x ? x.at : Math.floor(m0 / 30) * 30, mins = x ? x.mins || 30 : 60, ghost = b;
      const begin = () => { state = 1; if (!b) { ghost = el(`<div class="blk event"><b>New</b><small></small></div>`); ghost.style.cssText = '--h:222;left:0;width:calc(100% - 3px)'; col.append(ghost); } ghost.classList.add('lift', 'moving'); if (navigator.vibrate && touch) GS.buzz(12); };
      const hold = touch && !rs ? setTimeout(begin, 280) : 0, show = () => { ghost.style.top = y(at) + 'px'; ghost.style.height = Math.max(23, mins / 60 * H - 2) + 'px'; ghost.querySelector('small').textContent = `${clock(at)} to ${clock((at + mins) % 1440)}`; };
      const mv = ev => {
        if (!state) { if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 6) return; if (hold) return end(ev, true); begin(); } ev.preventDefault();
        const over = cols.find(c => { const r = c.getBoundingClientRect(); return ev.clientX >= r.left && ev.clientX < r.right; }) || col, m = minute(over, ev.clientY);
        if (rs || !b) { if (!b && m < at) { at = Math.max(a * 60, snap(m)); mins = Math.max(15, snap(m0) - at); } else mins = Math.max(15, snap(m - at)); } else { at = Math.max(0, Math.min(1425, snap(x.at + m - m0))); if (over !== ghost.parentNode) over.append(ghost); n = +over.dataset.n; } show();
        const s = box.closest('.box, .dlg-body') || box, r = s.getBoundingClientRect(); if (ev.clientY > Math.min(r.bottom, innerHeight) - 40) s.scrollTop += 9; else if (ev.clientY < Math.max(r.top, 0) + 40) s.scrollTop -= 9;
      }, stop = ev => { if (state) ev.preventDefault(); };
      const end = (ev, off) => {
        clearTimeout(hold); for (const [k, f] of [['pointermove', mv], ['pointerup', end], ['pointercancel', end]]) document.removeEventListener(k, f); document.removeEventListener('touchmove', stop); const did = state; state = 0; if (did) D.dragged(); if (ghost) ghost.classList.remove('lift', 'moving'); if (off === true || ev.type === 'pointercancel') { if (did) tell(); return; }
        if (!did) { if (b) editor(x.e, x); else editor({ text: '', day: day(n), at, mins: 60, ...(o.plan ? { plan: 1 } : {}) }); return; } if (b) { if (n === x.n && at === x.at && mins === x.mins) tell(); else moved(x, n, at, mins); } else { ghost.remove(); editor({ text: '', day: day(n), at, mins, ...(o.plan ? { plan: 1 } : {}) }); }
      }, tell = () => D.tell('events');
      for (const [k, f] of [['pointermove', mv], ['pointerup', end], ['pointercancel', end]]) document.addEventListener(k, f); document.addEventListener('touchmove', stop, { passive: false });
    };
    return { top: () => { const s = box.closest('.box.fixed') || box, m = days.includes(t) ? W.mins() - 60 : 8 * 60; s.scrollTop = Math.max(0, y(m)); }, minute, cols };
  }

  // ================= The month =================
  const line = x => { const li = el(`<li>${x.kind === 'todo' ? `<input type="checkbox" ${x.t.done ? 'checked' : ''}>` : `<i style="--h:${hueOf(x)}"></i>`}<button type="button"><b></b><small></small></button></li>`), b = li.querySelector('button'); b.firstChild.textContent = x.text; b.lastChild.textContent = [x.at != null ? clock(x.at) + (x.mins ? ' to ' + clock((x.at + x.mins) % 1440) : '') : x.kind === 'count' ? 'Countdown' : x.kind === 'todo' ? 'To-do' : 'All day', x.room, x.e && x.e.place, x.e && x.e.rep ? '🔁' : ''].filter(Boolean).join(' · ');
    if (x.t) { const c = li.querySelector('input'); c.setAttribute('aria-label', 'Done: ' + x.text); c.onchange = () => D.tick(x.t, c.checked); } b.onclick = () => { if (x.e && x.kind !== 'remind') editor(x.e, x); else if (x.t) D.need('read').then(() => D.need('line')).then(() => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); D.line.show('todo', x.t.id); }); else if (x.kind === 'lesson') D.open('school', s => s.edit()); }; return li; };
  function dayList(ul, n) { const l = D.agenda(n, n, { done: true }); for (const x of D.agenda(n - 60, n - 1, { free: true })) if (x.e && x.to >= n) l.unshift(x); ul.replaceChildren(...l.map(line)); if (!l.length) ul.append(el('<li class="empty">Nothing planned.</li>')); }
  function month(box, first, sel, o = {}) {   // o.big: with names in the days
    const a = weekOf(first), rows = Math.ceil((first - a + W.len(...ymd(first))) / 7), b = a + rows * 7 - 1, t = today(), by = {}; for (const x of D.agenda(a, b, { free: true, done: true })) if (x.kind !== 'plan') for (let n = Math.max(a, x.n); n <= Math.min(b, x.to ?? x.n); n++) (by[n] = by[n] || []).push(x);
    box.className = 'mon' + (o.big ? ' big' : ''); box.innerHTML = Array.from({ length: 7 }, (_, i) => `<span class="wd">${W.DAYS[(i + start()) % 7].slice(0, o.big ? 3 : 2)}</span>`).join('') + Array.from({ length: rows * 7 }, (_, i) => { const n = a + i, l = by[n] || [], [, m, d] = ymd(n); return `<button type="button" data-n="${n}" class="${m !== ymd(first)[1] ? 'out ' : ''}${n === t ? 'now ' : ''}${n === sel ? 'on' : ''}" ${n === sel ? 'aria-current="date"' : ''} aria-label="${whole(n)}${l.length ? `, ${l.length} thing${l.length > 1 ? 's' : ''}` : ''}"><b>${d}</b>${o.big ? l.slice(0, 3).map(x => `<span class="ev-chip" style="--h:${hueOf(x)}">${x.at != null ? `<small>${t12(x.at)}</small> ` : ''}${esc(x.text)}</span>`).join('') + (l.length > 3 ? `<small>+${l.length - 3} more</small>` : '') : `<i>${l.slice(0, 3).map(x => `<u style="--h:${hueOf(x)}"></u>`).join('')}</i>`}</button>`; }).join('');
    box.onclick = e => { const c = e.target.closest('[data-n]'); if (c) o.pick(+c.dataset.n); };
    box.onkeydown = e => { const c = e.target.closest('[data-n]'), by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (!c || !by) return; e.preventDefault(); o.pick(+c.dataset.n + by, true); };
  }
  const firstOf = n => { const [y, m] = ymd(n); return W.dn(y, m, 1); }, turn = (n, by) => { const [y, m] = ymd(n); return W.dn(y, m + by, 1); };
  const menu = (e, n) => D.pop(e.currentTarget, [{ ic: '➕', name: 'New event', run: () => editor({ text: '', day: day(n) }) }, { ic: '📄', name: 'Print my day', run: () => print(n) }, { ic: '📥', name: 'Open a calendar file (.ics)', run: load }, { ic: '📤', name: 'Save as a calendar file (.ics)', run: save }]);
  make.cal = box => {
    box.innerHTML = `<div class="box-head"><h2>📅 <span class="nm"></span></h2><span class="acts"><button type="button" class="dots" data-m="-1" aria-label="Month before">◀</button><button type="button" class="dots" data-m="1" aria-label="Next month">▶</button><button type="button" class="dots big" aria-label="Open the big calendar">⛶</button><button type="button" class="dots menu" aria-label="More for the calendar">⋯</button></span></div><div></div><div class="cal-day"><b></b><button type="button" class="link-btn">➕ Add</button></div><ul class="cal-list"></ul>`;
    let sel = today(), first = firstOf(sel), was = sel; const q = s => box.querySelector(s), grid = box.children[1];
    const draw = k => { if (k === 'day' && sel === was) { sel = today(); first = firstOf(sel); } was = today(); q('.nm').textContent = box.clientWidth < 400 ? monthName(first).replace(/^(\w{3})\w+/, '$1') : monthName(first); month(grid, first, sel, { pick(n, f) { sel = n; first = firstOf(n); draw(); if (f) grid.querySelector('.on').focus(); } }); q('.cal-day b').textContent = W.sayDay(sel, today()) + (Math.abs(sel - today()) < 7 ? `, ${W.MON[ymd(sel)[1] - 1]} ${ymd(sel)[2]}` : ''); dayList(q('.cal-list'), sel); };
    box.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { first = turn(first, +b.dataset.m); sel = firstOf(today()) === first ? today() : first; draw(); }); q('.cal-day button').onclick = () => editor({ text: '', day: day(sel) }); q('.big').onclick = () => big(sel); q('.menu').onclick = e => menu(e, sel);
    return { draw };
  };
  let view = ''; const small = () => innerWidth < 640;
  function big(sel) {
    if (!view) view = small() ? 'day' : 'week'; const d = D.dialog('Calendar', `<div class="cal-bar"><div class="seg" role="group" aria-label="View">${['day', 'week', 'month'].map(v => `<button type="button" data-v="${v}">${v[0].toUpperCase() + v.slice(1)}</button>`).join('')}</div><b></b><span><button type="button" class="icon-btn" data-go="-1" aria-label="Back">◀</button><button type="button" class="btn" data-go="0">Today</button><button type="button" class="icon-btn" data-go="1" aria-label="Forward">▶</button><button type="button" class="icon-btn" data-go="new" aria-label="New event">➕</button><button type="button" class="icon-btn" data-go="menu" aria-label="More for the calendar">⋯</button></span></div><div class="cal-main"></div>`, 'bigcal'), main = d.querySelector('.cal-main'); let fresh = true;
    function draw() {
      if (!d.isConnected) return; const keep = main.scrollTop, w = weekOf(sel); d.querySelectorAll('[data-v]').forEach(b => { b.classList.toggle('on', b.dataset.v === view); b.setAttribute('aria-pressed', b.dataset.v === view); }); d.querySelector('.cal-bar > b').textContent = view === 'day' ? W.sayDay(sel, today(), true) : monthName(view === 'week' ? w + 3 : sel); main.className = 'cal-main ' + view; main.onclick = main.onkeydown = main.onpointerdown = null;
      if (view === 'month') { const m = el('<div></div>'), ul = el('<ul class="cal-list"></ul>'); main.replaceChildren(m, ul); month(m, firstOf(sel), sel, { big: !small(), pick(n, f) { if (n === sel && !f && !small()) { view = 'day'; fresh = true; } sel = n; draw(); if (f) main.querySelector('.on').focus(); } }); dayList(ul, sel); }
      else if (view === 'week' && small()) main.replaceChildren(...Array.from({ length: 7 }, (_, i) => { const n = w + i, s = el(`<section><h3 class="${n === today() ? 'now' : ''}">${whole(n)}</h3><ul class="cal-list"></ul></section>`); dayList(s.lastChild, n); return s; }));
      else { const g = hours(main, view === 'day' ? [sel] : Array.from({ length: 7 }, (_, i) => w + i), { day: n => { sel = n; view = 'day'; fresh = true; draw(); } }); if (fresh) g.top(); else main.scrollTop = keep; } fresh = false;
    }
    d.querySelector('.cal-bar').onclick = e => { const b = e.target.closest('button'); if (!b) return; const go = b.dataset.go; if (b.dataset.v) view = b.dataset.v; else if (go === 'new') return editor({ text: '', day: day(sel), at: 960, mins: 60 }); else if (go === 'menu') return menu({ currentTarget: b }, sel); else if (go === '0') sel = today(); else sel = view === 'month' ? turn(sel, +go) : sel + go * (view === 'week' ? 7 : 1); fresh = true; draw(); };
    D.on('events todos countdowns school settings', () => { if (!main.querySelector('.lift')) draw(); }); draw();
  }

  // ================= The day plan =================
  function freeAt(n, mins) { let at = n === today() ? Math.ceil((W.mins() + 5) / 15) * 15 : 15 * 60; for (const x of D.agenda(n, n)) if (x.at != null && x.mins && x.at < at + mins && x.at + x.mins > at) at = x.at + x.mins; return at + mins <= 23 * 60 ? at : null; }
  function planTodo(t, n = today(), at) { if (at == null) { at = freeAt(n, 30); if (at == null) { n++; at = freeAt(n, 30) ?? 960; } } const e = { id: uid(), text: t.text, day: day(n), at, mins: 30, plan: 1, todo: t.id }; get('events').push(e); put('events'); D.undo(`Planned for ${W.sayDay(n, today())}, ${clock(at)}`, () => put('events', get('events').filter(x => x.id !== e.id))); if (window.GS) GS.result('dash-planned', D.agenda(n, n).filter(x => x.kind === 'plan').length); }
  make.plan = (box, tile) => {
    box.innerHTML = `<div class="box-head"><h2>🕒 <span class="nm"></span></h2><span class="acts"><button type="button" class="dots" data-m="-1" aria-label="Day before">◀</button><button type="button" class="dots" data-m="1" aria-label="Next day">▶</button><button type="button" class="dots menu" aria-label="More for the day plan">⋯</button></span></div><div class="tray"></div><div class="hours"></div>`;
    let n = today(), was = n, first = true, g = null; const q = s => box.querySelector(s), h = q('.hours'), tray = q('.tray');
    function draw(k) {
      if (box.querySelector('.lift')) return; if (k === 'minute') { const hr = h.querySelector('hr'); if (hr && g) { const a = Math.min(7, ...D.agenda(n, n).filter(x => x.at != null).map(x => Math.floor(x.at / 60))); hr.style.top = (W.mins() / 60 - a) * H + 'px'; } return; } if (k === 'day' && n === was) n = today(); was = today();
      q('.nm').textContent = n === today() ? 'Day plan' : W.sayDay(n, today()); const top = box.scrollTop, done = new Set(get('events').filter(e => e.todo && e.day >= day(today())).map(e => e.todo)), l = get('todos').filter(t => !t.done && !done.has(t.id) && t.at == null && (!t.due || t.due <= day(n))).sort((a, b) => (a.due || '9') < (b.due || '9') ? -1 : (a.due || '9') > (b.due || '9') ? 1 : 0).slice(0, 6);
      tray.innerHTML = l.length ? '<small>Tap a task to plan it, or drag it down</small>' + l.map(t => `<button type="button" data-id="${esc(t.id)}">${esc(short(t.text))}</button>`).join('') : ''; tray.hidden = !l.length; g = hours(h, [n], { plan: true }); if (first) { first = false; g.top(); } else box.scrollTop = top;
    }
    tray.onpointerdown = e => {
      const b = e.target.closest('button'); if (!b || e.button || e.pointerType === 'touch') return; let gh = null; const t = get('todos').find(x => x.id === b.dataset.id);
      const mv = ev => { if (!gh) { if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 6) return; gh = b.cloneNode(true); gh.className = 'ghost chipghost'; document.body.append(gh); } gh.style.transform = `translate(${ev.clientX - 20}px, ${ev.clientY - 14}px)`; };
      const end = ev => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', end); if (!gh) return; gh.remove(); tray.dragged = true; setTimeout(() => { tray.dragged = false; }, 0); const c = g.cols[0], r = c.getBoundingClientRect(); if (ev.clientX > r.left - 50 && ev.clientX < r.right && ev.clientY > r.top) planTodo(t, n, Math.max(0, Math.min(1425, snap(g.minute(c, ev.clientY))))); };
      document.addEventListener('pointermove', mv); document.addEventListener('pointerup', end);
    };
    tray.onclick = e => { const b = e.target.closest('button'); if (b && !tray.dragged) planTodo(get('todos').find(t => t.id === b.dataset.id), n); };
    box.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { n += +b.dataset.m; draw(); g.top(); }); q('.menu').onclick = e => D.pop(e.currentTarget, [{ ic: '📄', name: 'Print my day', run: () => print(n) }, { ic: '📅', name: 'Open the calendar', run: () => big(n) }, { ic: '🗑', name: 'Clear this plan', run: () => { const l = get('events'), k = l.filter(x => !(x.plan && x.day === day(n))); if (k.length === l.length) return; put('events', k); D.undo('Plan cleared', () => put('events', l)); } }]);
    return { draw };
  };

  // ================= Calendar files and printing =================
  const file = (name, text, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  const save = () => D.need('ics').then(() => { const l = [...get('events'), ...get('countdowns').map((c, i) => ({ id: 'count' + i, text: c.name, day: c.date, ...(c.y ? { rep: { f: 'y' } } : {}) }))]; if (!l.length) return D.toast('There are no events to save yet.'); file('my-calendar.ics', Ics.write(l), 'text/calendar'); D.toast(`Saved ${l.length} events. Other calendar apps can open this file.`, 5000); });
  const load = () => { const i = el('<input type="file" accept=".ics,text/calendar" hidden>'); document.body.append(i); i.onchange = async () => { const f = i.files[0]; i.remove(); if (!f) return; await D.need('ics'); bring(await f.text()); }; i.click(); };
  function bring(text) {
    const r = Ics.read(text), was = get('events'), same = new Set(was.map(e => [e.text, e.day, e.at].join('|'))), l = r.events.filter(e => !same.has([e.text, e.day, e.at].join('|'))); if (!r.events.length) return D.toast('No events found in that file.');
    if (l.length) put('events', [...was, ...l]); D.undo(`${l.length} new event${l.length === 1 ? '' : 's'}${r.events.length > l.length ? `, ${r.events.length - l.length} you had already` : ''}${r.first ? `. ${r.first} with an unusual repeat only show their first day` : ''}`, () => put('events', was));
  }
  function print(n) {
    document.querySelectorAll('#print').forEach(p => p.remove()); const l = D.agenda(n, n), p = el(`<div id="print"><h1>${whole(n)}</h1><div class="two"><section><h2>My day</h2><ul class="a"></ul></section><section><h2>To do</h2><ul class="b"></ul></section></div><h2>Notes</h2><div class="lines">${'<i></i>'.repeat(9)}</div></div>`);
    p.querySelector('.a').append(...l.filter(x => x.kind !== 'todo').map(x => { const li = el('<li><time></time><b></b></li>'); li.firstChild.textContent = x.at != null ? clock(x.at) : 'All day'; li.lastChild.textContent = x.text + (x.room ? ` (${x.room})` : ''); return li; })); p.querySelector('.b').append(...get('todos').filter(t => !t.done && (!t.due || t.due <= day(n))).slice(0, 22).map(t => { const li = el('<li><i></i><b></b></li>'); li.lastChild.textContent = t.text; return li; }));
    document.body.append(p); window.print();
  }
  D.cal = { editor, big, planTodo, bring, save, print };
})();
