// The one line at the top: shows what it understood while you type, and puts it in the right place when you press Enter.
'use strict';
(function () {
  const D = Dash, { $, el, esc, get, put, short } = D, W = When, input = $('line'), out = $('line-out'), h24 = () => D.S().clock24;
  const KIND = { todo: ['✅', 'To-do'], event: ['📅', 'Event'], remind: ['⏰', 'Reminder'], count: ['⏳', 'Countdown'], habit: ['🔥', 'Habit'], goal: ['🎯', 'Goal'], note: ['📝', 'Note'], link: ['🔗', 'Quick link'], focus: ['⏱', 'Focus timer'] };
  const TILE = { event: 'cal', count: 'countdowns', habit: 'habits', goal: 'goals', note: 'notes', link: 'links' };
  const dmy = !/^en-(?:US|PH)|^en$/i.test(navigator.language || 'en');   // (3/4 is the 3rd of April in most countries, the 4th of March in some)
  let off = new Set(), flip = false, kind = '', r = null, last = '';
  const when = r => [r.day && W.sayDay(W.num(r.day), W.today()), r.at != null && W.clock(r.at, h24())].filter(Boolean).join(', ');
  function find(t) {   // things you have already
    t = t.toLowerCase(); if (t.length < 3) return []; const hit = s => String(s).toLowerCase().includes(t), l = [];
    for (const x of get('links')) if (hit(x.name) || hit(x.url)) l.push(['🔗', x.name, 'Open', () => window.open(x.url, '_blank', 'noopener')]);
    for (const x of get('todos')) if (l.length < 5 && hit(x.text)) l.push([x.done ? '✓' : '✅', x.text, x.due ? D.dueSay(x)[0] : 'To-do', () => show('todo', x.id)]);
    for (const x of get('events')) if (l.length < 7 && hit(x.text)) l.push(['📅', x.text, W.sayDay(W.num(x.day), W.today()), () => D.open('cal', c => c.editor(x))]);
    for (const x of get('countdowns')) if (l.length < 7 && hit(x.name)) l.push(['⏳', x.name, W.sayDay(D.nextDate(x), W.today()), () => show('countdowns')]);
    return l.slice(0, 5);
  }
  function show(k, id) {   // brings a tile into view, and adds it when this board doesn't have it
    let x = [...D.live.values()].find(x => x.t.k === k); if (!x) { D.board().tiles.push(D.tile(k)); D.saveBoards(); x = [...D.live.values()].find(x => x.t.k === k); }
    x.box.scrollIntoView({ block: 'center', behavior: D.calm() ? 'auto' : 'smooth' }); const li = id && [...x.box.querySelectorAll('[data-id]')].find(n => n.dataset.id === id), f = li && li.querySelector('.t'); if (f) f.focus();
  }
  function bits() {
    const b = [], add = (type, say, tap) => b.push(`<span class="bit">${tap ? `<button type="button" data-flip title="Morning or evening?">${esc(say)}</button>` : esc(say)}<button type="button" class="off" data-off="${type}" aria-label="Not ${esc(say)}: keep these words in the name">✕</button></span>`);
    if (r.day && r.ms == null) add('date', '📅 ' + W.sayDay(W.num(r.day), W.today()) + (r.days > 1 ? ` to ${W.sayDay(W.num(r.day) + r.days - 1, W.today(), true)}` : '')); if (r.ms != null) add('time', `⏰ in ${W.lasts(Math.max(1, Math.round((r.ms - Date.now()) / 60000)))}, at ${W.clock(r.at, h24())}`); else if (r.at != null) add('time', '🕒 ' + W.clock(r.at, h24()) + (r.mins ? ` to ${W.clock((r.at + r.mins) % 1440, h24())}` : ''), r.guess);
    if (r.rep) add('rep', '🔁 ' + W.sayRep(r.rep, r.day)); if (r.list) add('list', '#' + r.list); if (r.pri) add('pri', '⭐ Important'); return b.join('');
  }
  function draw() {
    const v = input.value.trim(); if (v !== last && !v.startsWith(last.slice(0, 3))) { off = new Set(); flip = false; kind = ''; } last = v; $('tries').hidden = true;
    if (!v) { out.hidden = true; r = null; return; }
    const sum = Read.sum(v); if (sum != null) { r = null; out.hidden = false; out.innerHTML = `<div class="got"><span class="big">🧮</span><b>= ${esc(sum.toLocaleString('en', { maximumFractionDigits: 10 }))}</b></div>`; return; }
    r = Read.read(v, new Date(), { dmy, h24: h24(), off, flip, kind: kind || undefined }); const k = KIND[r.kind], same = [r.kind, ...['todo', 'event', 'remind', 'count', 'note', 'habit'].filter(x => x !== r.kind)];
    out.hidden = false; const name = r.kind === 'note' && kind ? v : r.kind === 'link' ? r.text || r.url : r.kind === 'focus' ? `${r.mins || D.S().focusMin} minutes${r.text ? ': ' + r.text : ''}` : r.text, hits = find(v);
    out.innerHTML = `<div class="got"><span class="big">${k[0]}</span><b>${esc(name)}</b>${r.kind === 'note' || r.kind === 'link' || r.kind === 'focus' ? '' : bits()}</div><div class="kinds" role="group" aria-label="What is it?">${same.map(x => `<button type="button" data-k="${x}" class="${x === r.kind ? 'on' : ''}" aria-pressed="${x === r.kind}">${KIND[x][0]} ${KIND[x][1]}</button>`).join('')}</div>
      ${hits.length ? `<div class="found" role="group" aria-label="You have already">${hits.map((h, i) => `<button type="button" data-hit="${i}"><span>${h[0]}</span><span>${esc(short(h[1]))}</span><small>${esc(h[2])}</small></button>`).join('')}</div>` : ''}`;
    out.hits = hits;
  }
  // → what to undo, and where it can be seen
  function add(r, whole) {
    const id = D.uid(), base = { id, text: r.text.slice(0, 400) }, into = (k, x) => { get(k).push(x); put(k); return () => put(k, get(k).filter(y => y !== x && y.id !== id)); }, when = o => { for (const k of ['day', 'at', 'mins', 'days', 'rep', 'list']) if (r[k] != null) o[k] = r[k]; if (!o.day) o.day = W.day(W.today()); return o; };
    switch (r.kind) {
      case 'todo': return into('todos', { ...base, done: false, ...(r.day ? { due: r.day } : {}), ...(r.at != null ? { at: r.at } : {}), ...(r.rep ? { rep: r.rep } : {}), ...(r.list ? { list: r.list } : {}), ...(r.pri ? { pri: 1 } : {}) });
      case 'event': { const e = when(base); if (e.at != null && !e.mins) e.mins = 60; return into('events', e); }
      case 'remind': { const e = when(base); if (e.at == null) { const d = new Date(Date.now() + 3600000); e.at = W.mins(d); e.day = W.key(d); } if (r.ms) e.ms = r.ms; return into('reminders', e); }
      case 'count': return into('countdowns', { name: r.text.slice(0, 80), date: r.day || W.day(W.today() + 30), ...(r.rep ? { y: 1 } : {}) });
      case 'habit': return into('habits', { ...base, want: r.want || 7, log: {} });
      case 'goal': return into('goals', { ...base, now: 0, target: r.target || 1, unit: r.unit || '', ...(r.day ? { by: r.day } : {}), from: W.day(W.today()) });
      case 'note': { const was = get('notes'), t = kind ? whole : r.text; put('notes', was + (was && !was.endsWith('\n') ? '\n' : '') + t); return () => put('notes', was); }
      case 'link': { const x = D.addLink(r.url || r.text, r.text === r.url ? '' : r.url ? r.text : ''); if (!x) return null; return () => put('links', get('links').filter(y => y !== x)); }
      case 'focus': D.startFocus(r.mins, r.text); return () => put('timer', null);
    }
  }
  $('line-form').onsubmit = e => {
    e.preventDefault(); const v = input.value.trim(); draw(); if (!r || !v) return void input.focus();
    const got = r, back = add(got, v), k = KIND[got.kind], tile = TILE[got.kind], seen = !tile || [...D.live.values()].some(x => x.t.k === tile);
    if (!back) { D.toast('That doesn\'t look like a web address. Try one like example.com'); return; }
    if (window.GS) { GS.sfx('place'); GS.result('dash-lines', 1); }
    const w = got.kind === 'todo' || got.kind === 'event' || got.kind === 'remind' ? when(got) : '';
    input.value = ''; last = ''; off = new Set(); kind = ''; flip = false; r = null;
    out.hidden = false; out.innerHTML = `<div class="got" role="status"><span class="big">✓</span><b>${got.kind === 'focus' ? 'Go! ' : 'Added: '}${esc(short(got.text || got.url || k[1]))}</b><span class="sub">${k[0]} ${k[1]}${w ? ', ' + esc(w) : ''}${got.kind === 'remind' ? '. It rings while this page is open.' : ''}</span><button type="button" class="link-btn" data-undo>↶ Undo</button>${seen ? '' : `<button type="button" class="link-btn" data-tile>➕ Show ${D.KINDS[tile].name}</button>`}</div>`;
    out.querySelector('[data-undo]').onclick = () => { back(); out.hidden = true; input.value = v; input.focus(); draw(); }; const t = out.querySelector('[data-tile]'); if (t) t.onclick = () => { out.hidden = true; show(tile); };
    clearTimeout(out.timer); out.timer = setTimeout(() => { if (!input.value) out.hidden = true; }, 9000); input.focus();
  };
  input.addEventListener('input', draw);
  input.onkeydown = e => { if (e.key === 'Escape' && input.value) { e.stopPropagation(); input.value = ''; draw(); } };
  out.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.k) kind = d.k; else if (d.off) off.add(d.off); else if ('flip' in d) flip = !flip; else if (d.hit) { out.hits[d.hit][3](); return; } else return; draw(); input.focus();
  };
  D.line = { draw, show, try(t) { input.value = t; input.focus(); draw(); } }; if (input.value) draw();
})();
