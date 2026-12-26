// Study Buddy's plan for a test: pick the day, and every day it says what to do in about 10 minutes. It's worked out again each day
// from what you really know (memory.js), so a missed day just gets spread over the others.
// Saved: study-plans: [{ id, name, day (of the test), keys (which sets), mins, made, log: { day: { again: [cards], fresh: [cards], test, score, done } } }]
(function () {
  'use strict';
  const C = window.StudyCoach, M = window.StudyMemory, K = window.Study.kit, GS = window.GS, X = window.StudyModes, { esc } = K, { room, plural, levelOf } = X;
  const $ = (s, el) => el.querySelector(s);
  const MINS = [5, 10, 15, 20];   // ✏️ EDIT: how many minutes a day you can pick
  const KINDS = { new: ['🧠', 'New cards'], mix: ['🧠', 'New cards'], again: ['🔁', 'Look back'], test: ['📋', 'Practice test'], last: ['🔁', 'Go over the hard ones'], rest: ['💤', 'Free day'], day: ['🎯', 'Test day'] };

  const all = () => { const l = K.store.get('study-plans', []); return (Array.isArray(l) ? l : []).filter(p => p && typeof p.name === 'string' && Math.abs(p.day - K.day()) < 400 && Array.isArray(p.keys) && p.keys.some(k => typeof k === 'string' && K.cached(k))).map(p => ({ ...p, id: String(p.id), mins: MINS.includes(p.mins) ? p.mins : 10, log: p.log && typeof p.log === 'object' ? p.log : {} })); };
  const put = p => { const l = all().filter(x => x.id !== p.id); K.store.set('study-plans', [...l, p].sort((a, b) => a.day - b.day)); };
  const drop = id => K.store.set('study-plans', all().filter(x => x.id !== id));
  const text = (d, o) => new Date(d * 864e5).toLocaleDateString('en-US', { timeZone: 'UTC', ...(o || { weekday: 'long', month: 'long', day: 'numeric' }) });
  const inDays = n => (n < 0 ? 'over' : n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`);
  const idOf = i => i.key + '|' + i.card.id;

  // every card of the plan, the ones that matter most first, with the sets mixed
  function items(p) {
    const n = {}; return K.items(p.keys).map(i => { const k = i.key + i.card.kind; n[k] = (n[k] || 0) + 1; return { ...i, w: n[k] * (i.card.own ? .5 : i.card.kind === 'term' ? 1 : i.card.kind === 'fact' ? 1.4 : 2) }; }).sort((a, b) => a.w - b.w);
  }
  const make = (p, I, o) => M.schedule({ cards: I.map(i => ({ id: idOf(i), w: i.w, line: K.prog(i.key).plan[i.card.id] || (K.prog(i.key).known[i.card.id] ? [0, K.day()] : null) })), today: K.day(), test: p.day, mins: p.mins, tested: !!(p.log[K.day()] || {}).score, ...o });
  // what's on for today. The list is made once a day; a step is done when you got its cards right today
  function today(p, I) {
    const d = K.day(); let L = p.log[d];
    if (!L || !Array.isArray(L.again)) { const s = make(p, I); L = p.log[d] = { again: s.now.again, fresh: s.now.fresh, test: s.now.test }; put(p); }
    const by = new Map(I.map(i => [idOf(i), i])), open = ids => ids.map(x => by.get(x)).filter(i => i && !(levelOf(i) === 2 && (M.read(K.prog(i.key).plan[i.card.id]) || {}).last === d));
    const steps = [];
    if (L.again.length) steps.push({ id: 'again', ic: '🔁', name: `Go over ${plural(L.again.length, 'card')}`, line: 'Before you forget them', open: open(L.again) });
    if (L.fresh.length) steps.push({ id: 'fresh', ic: '🧠', name: `Learn ${plural(L.fresh.length, 'new card')}`, line: 'First pick the answer, then come up with it yourself', open: open(L.fresh) });
    if (L.test) steps.push({ id: 'test', ic: '📋', name: 'Quick test', line: L.score != null ? `${L.score} right` : `${M.NTEST} questions about everything so far`, open: L.score == null ? [1] : [] });
    const left = steps.filter(s => s.open.length), secs = left.reduce((s, x) => s + (x.id === 'test' ? M.NTEST * M.TIME.ask : x.open.length * M.TIME[x.id]), 0);
    return { L, steps, left, min: Math.max(1, Math.round(secs / 60)) };
  }
  const ready = (I, day) => (I.length ? Math.round(100 * I.reduce((s, i) => s + M.chance(K.prog(i.key).plan[i.card.id], day), 0) / I.length) : 0);

  // ---------- on the front page ----------
  function banner(el) {
    const d = K.day(); for (const p of all()) if (p.day < d - 3) drop(p.id);
    const L = all().filter(p => p.day >= d); if (!L.length) { el.innerHTML = '<button class="btn" data-plan="new">📅 Got a test soon? Make a plan</button>'; return; }
    el.innerHTML = L.map(p => {
      const I = items(p), t = I.length ? today(p, I) : { left: [], steps: [], min: 0 }, n = p.day - d;
      return `<div class="planb"><span class="cal" aria-hidden="true"><small>${text(p.day, { month: 'short' })}</small><b>${text(p.day, { day: 'numeric' })}</b></span><span class="t"><b>${esc(p.name)} ${inDays(n)}</b><small>${t.left.length ? `Today: ${esc(t.left.map(s => s.name.replace(/^Quick/, 'a quick')).join(', ').toLowerCase())} · ${plural(t.min, 'minute')}` : t.steps.length ? 'Done for today ✓' : 'A free day. Enjoy!'}</small></span>${t.left.length ? `<button class="btn gold" data-plan="${esc(p.id)}" data-go>${p.log[d].on ? 'Go on' : 'Start'} →</button>` : `<button class="btn" data-plan="${esc(p.id)}">Look at the plan</button>`}</div>`;
    }).join('') + '<button class="linkbtn more-plans" data-plan="new">➕ Plan for another test</button>';
  }

  // ---------- making a plan ----------
  function form(box, o, old) {
    const el = room(box, 'planner'), sets = K.index().filter(x => K.cached(x.key)), d = K.day(), iso = n => new Date(n * 864e5).toISOString().slice(0, 10);
    if (!sets.length) { el.innerHTML = '<button class="linkbtn back" data-out>← Study Buddy</button><div class="setup note"><h3>📅 A plan for your test</h3><p>First look up a topic, or make a set of your own. Then you can plan it up to the day of your test.</p><div><button class="btn primary" data-out>Find a topic →</button></div></div>'; el.onclick = e => { if (e.target.closest('[data-out]')) K.goHome(true); }; return; }
    const p = old ? { ...old, keys: old.keys.slice() } : { id: Date.now().toString(36), name: '', day: d + 7, keys: [o.key && sets.some(x => x.key === o.key) ? o.key : sets[0].key], mins: 10, made: d, log: {} }; let named = !!old;
    const title = () => (sets.find(x => x.key === p.keys[0]) || { title: 'My' }).title.replace(/\s*\(.*\)$/, '').slice(0, 34) + ' test'; if (!named) p.name = title();
    el.innerHTML = `<button class="linkbtn back" data-out>← ${old ? 'Back to the plan' : 'Study Buddy'}</button><div class="setup note"><div><h3>📅 ${old ? 'Change your plan' : 'When is your test?'}</h3>${old ? '' : '<p class="muted">You get a small plan for every day. It changes along with what you know.</p>'}</div>
      <div class="when"><input type="date" class="line" min="${iso(d)}" max="${iso(d + 200)}" value="${iso(p.day)}" aria-label="Day of the test"><div class="seg">${[[3, 'In 3 days'], [7, 'In a week'], [14, 'In 2 weeks']].map(([n, t]) => `<button data-in="${n}">${t}</button>`).join('')}</div></div>
      <div><div class="lbl">What's on the test?</div><div class="onit">${sets.slice(0, 20).map(x => `<label class="toggle"><input type="checkbox" data-key="${esc(x.key)}"${p.keys.includes(x.key) ? ' checked' : ''}><span>${esc(x.title)} <small class="muted">${plural(x.cards || 0, 'card')}</small></span></label>`).join('')}</div></div>
      <div><div class="lbl">How long do you want to study each day?</div><div class="seg">${MINS.map(m => `<button data-m="${m}">${m} min</button>`).join('')}</div></div>
      <label class="lbl">Name<input class="line" data-name maxlength="40" value="${esc(p.name)}" autocomplete="off"></label>
      <p class="fits" aria-live="polite"></p><div><button class="btn primary" data-make>${old ? 'Save' : 'Make my plan →'}</button></div></div>`;
    const draw = () => {
      el.querySelectorAll('[data-m]').forEach(b => { b.classList.toggle('on', +b.dataset.m === p.mins); b.setAttribute('aria-pressed', +b.dataset.m === p.mins); }); el.querySelectorAll('[data-in]').forEach(b => b.classList.toggle('on', p.day - d === +b.dataset.in));
      const I = items(p), n = p.day - d, s = I.length ? make({ ...p, log: {} }, I) : null, f = s ? Math.max(...s.days.map(x => x.fresh)) : 0;
      $('.fits', el).innerHTML = !s ? 'Pick at least one set.' : s.fits >= s.all ? `✅ ${plural(s.all, 'card')} ${inDays(n)}: ${f ? `about ${f} new ones a day at first. ` : ''}That fits.` : `💡 ${plural(s.all, 'card')} is a lot for ${p.mins} minutes a day. The ${s.fits} most important ones come first.${s.need ? ` With ${s.need} minutes a day you'd get to all of them.` : ''}`;
    };
    el.onchange = e => { const t = e.target; if (t.type === 'date') { const v = Date.parse(t.value) / 864e5; if (isFinite(v) && v >= d) p.day = Math.min(v, d + 200); else t.value = iso(p.day); } else if (t.dataset.key) { p.keys = t.checked ? [...p.keys, t.dataset.key] : p.keys.filter(k => k !== t.dataset.key); if (!named && p.keys.length) { p.name = title(); $('[data-name]', el).value = p.name; } } draw(); };
    el.oninput = e => { if ('name' in e.target.dataset) { p.name = e.target.value.trim().slice(0, 40); named = true; } };
    el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const D = b.dataset;
      if ('out' in D) { if (old) show(box, old.id); else K.goHome(true); return; }
      if (D.in) { p.day = d + +D.in; $('[type=date]', el).value = iso(p.day); } else if (D.m) p.mins = +D.m; else if ('make' in D) { if (!p.keys.length) { GS.toast('Pick at least one set', 2000); return; } p.name = p.name || title(); if (p.log[d] && !p.log[d].on) delete p.log[d]; if (old && p.log[d]) delete p.log[d].again; put(p); GS.sfx('level'); show(box, p.id); return; }
      GS.sfx('click'); draw();
    };
    X.setKeys({ el, key: null }); draw();
  }

  // ---------- the plan itself ----------
  function show(box, id) {
    const p = all().find(x => x.id === id); if (!p) return form(box, {}); const el = room(box, 'planner'), d = K.day(), I = items(p), n = p.day - d;
    if (!I.length) { drop(id); return form(box, {}); }
    const t = today(p, I), s = make(p, I, { done: 0 }), at = ready(I, p.day), will = Math.max(at, Math.round(s.ready * 94)), free = Array.isArray(p.free) ? p.free : [], missed = d > p.made && !((p.log[d - 1] || {}).done) && !free.includes(d - 1) && !(p.log[d] || {}).on;
    p.free = [...free.filter(x => x < d), ...s.days.filter(x => x.kind === 'rest').map(x => x.day)]; put(p);   // (a free day isn't a missed day)
    const past = []; for (let x = Math.max(p.made, d - 14); x < d; x++) past.push({ day: x, was: (p.log[x] || {}).done ? 2 : (p.log[x] || {}).on ? 1 : free.includes(x) ? 3 : 0 });
    const cell = x => { const k = x.day === d ? (t.left.length || !t.steps.length ? '' : 'did') : x.was != null ? (x.was === 2 ? 'did' : x.was === 1 ? 'half' : 'gone') : ''; const [ic, name] = x.was != null ? (x.was === 3 ? KINDS.rest : x.was === 2 ? ['✓', 'Done'] : x.was ? ['✓', 'Half done'] : ['', 'Not done']) : x.day === d && k ? ['✓', 'Done'] : KINDS[x.kind]; return `<li class="${k}${x.day === d ? ' now' : ''}${x.kind === 'day' ? ' goal' : ''}" title="${text(x.day)}: ${name}"><small>${x.day === d ? 'Today' : text(x.day, { weekday: 'short' })}</small><b aria-hidden="true">${ic}</b><small>${text(x.day, { day: 'numeric' })}</small><span class="sr-only">${name}</span></li>`; };
    const line = [...past, ...s.days.filter(x => x.day < p.day), { day: p.day, kind: 'day' }], tomorrow = s.days.find(x => x.day === d + 1);
    el.innerHTML = `<button class="linkbtn back" data-a="out">← Study Buddy</button>
      <div class="plan-top"><span class="cal big" aria-hidden="true"><small>${text(p.day, { month: 'short' })}</small><b>${text(p.day, { day: 'numeric' })}</b></span><div><h1>${esc(p.name)}</h1><p class="muted">${n < 0 ? 'The test is over. How did it go?' : n === 0 ? 'Today is the day. You can do this!' : `${text(p.day)}, ${inDays(n)}`}</p></div></div>
      ${n < 0 ? '' : `<div class="note today"><h3>${t.left.length ? `Today: ${plural(t.min, 'minute')}` : t.steps.length ? 'Done for today! 🎉' : 'A free day 💤'}</h3>${missed && t.left.length ? '<p class="muted">You skipped a day. No problem: it\'s spread over the other days now.</p>' : ''}
        ${t.steps.length ? `<ol class="todo">${t.steps.map(x => `<li class="${x.open.length ? '' : 'ok'}"><span class="ic" aria-hidden="true">${x.open.length ? x.ic : '✓'}</span><span><b>${x.name}</b><small>${x.open.length ? x.line : x.id === 'test' ? x.line : 'Done'}</small></span></li>`).join('')}</ol>` : '<p>Nothing to go over today. Your brain keeps sorting things while you rest.</p>'}
        ${t.left.length ? `<div class="row"><button class="btn gold big-go" data-a="go">${t.L.on ? 'Go on' : 'Start'} →</button></div>` : tomorrow && t.steps.length ? `<p class="muted">Tomorrow: ${[tomorrow.again && plural(tomorrow.again, 'card') + ' to go over', tomorrow.fresh && plural(tomorrow.fresh, 'new card'), tomorrow.test && 'a quick test'].filter(Boolean).join(', ') || 'a free day'}.</p>` : ''}</div>`}
      <div class="note"><h3>How ready are you?</h3><div class="readybar" role="img" aria-label="${at} percent now, ${will} percent with this plan"><i class="will" style="width:${will}%"></i><i style="width:${at}%"></i></div><p>${at < 3 ? 'You\'re just starting.' : `With what you know now, you'd remember about <b>${at}%</b> on the day of the test.`} ${n > 0 && will > at ? `If you follow the plan: about <b>${will}%</b>.` : ''}</p>${s.fits < s.all && n > 0 ? `<p class="muted">Not everything fits, so the most important cards come first.${s.need ? ` With ${s.need} minutes a day you'd get to all ${s.all}.` : ''}</p>` : ''}${X.wall(I)}</div>
      <div class="note"><h3>Your days</h3><ul class="days">${line.slice(0, 35).map(cell).join('')}${line.length > 35 ? '<li>…</li>' : ''}</ul><p class="legend muted">${[...new Set(s.days.filter(x => x.day < p.day).map(x => KINDS[x.kind].join(' ')))].map(k => `<span>${k}</span>`).join('')}</p></div>
      <div class="row planrow">${p.keys.map(k => K.index().find(x => x.key === k)).filter(Boolean).map(x => `<button class="btn" data-set="${esc(x.key)}">📝 ${esc(x.title)}</button>`).join('')}<button class="btn" data-a="cal">📅 Put it in my calendar</button><button class="btn" data-a="edit">⚙ Change</button><button class="btn" data-a="del">🗑 Remove</button></div>`;
    el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a;
      if (b.dataset.set) K.openKey(b.dataset.set, { push: true }); else if (a === 'out') K.goHome(true); else if (a === 'go') go(box, id); else if (a === 'edit') form(box, {}, p); else if (a === 'cal') calendar(p);
      else if (a === 'del') { drop(id); K.goHome(true); SiteJump.undo(`Removed the plan for ${p.name}`, () => { put(p); K.goHome(false); }); }
    };
    X.setKeys({ el, key: null }); document.title = `${p.name} · Study Buddy`; const g = $('.big-go', el); if (g) g.focus({ preventScroll: true });
  }
  // today's steps, one after the other
  function go(box, id) {
    const p = all().find(x => x.id === id); if (!p) return form(box, {}); const I = items(p), t = today(p, I), s = t.left[0], d = K.day(), back = () => { scrollTo(0, 0); show(box, id); };
    if (!s) { if (!t.L.done) { t.L.done = 1; put(p); K.result('study-plan', 1); K.stat('days', n => n + 1); GS.sfx('win'); GS.confetti(); } return back(); }
    if (!t.L.on) { t.L.on = 1; put(p); }
    if (s.id === 'test') return quiz(box, I, score => { p.log[d].score = score; put(p); go(box, id); }, back);
    X.learn(box, { items: s.open, key: `plan ${id} ${s.id} ${d}`, only: true, stop: back, done: () => { GS.sfx('level'); go(box, id); } });
    const h = document.createElement('p'); h.className = 'stephead'; h.innerHTML = `<b>${s.ic} ${s.name}</b> <span>Step ${t.steps.indexOf(s) + 1} of ${t.steps.length}</span>`; box.prepend(h); scrollTo(0, 0);
  }
  // ten mixed questions, one try each: the shakiest cards first
  function quiz(box, I, done, back) {
    const day = K.day(), line = i => K.prog(i.key).plan[i.card.id], seen = I.filter(i => M.read(line(i))).sort((a, b) => M.chance(line(a), day + 3) - M.chance(line(b), day + 3)), L = K.shuffle((seen.length >= 4 ? seen : I).slice(0, M.NTEST * 1.5 | 0)).slice(0, M.NTEST); let k = 0, good = 0;
    const next = () => {
      const i = L[k]; if (!i) { K.save(L[0].key); return done(`${good} of ${L.length}`); } const el = room(box, 'quick'), q = C.ask(i, k % 2, { want: k % 2 && K.prefs.noType ? 'mc' : '' });
      el.innerHTML = `<p class="stephead"><b>📋 Quick test</b> <span>${good} right so far</span></p><div class="qbox"><div class="qtop"><span>Question ${k + 1} of ${L.length}</span><button class="linkbtn" data-stop>Stop for now</button></div><div class="bar"><i style="width:${100 * k / L.length}%"></i></div><div class="q"></div></div>`; $('[data-stop]', el).onclick = back;
      const v = X.drawQ($('.q', el), q, a => {
        k++; const p = K.prog(i.key), c = i.card.id; if (a.right) { good++; p.plan[c] = M.next(p.plan[c], true, day, !!a.helped || q.kind === 'mc' || q.kind === 'tf'); } else { p.plan[c] = M.next(p.plan[c], false, day); delete p.known[c]; }
        K.save(i.key); K.count(1); GS.sfx(a.right ? 'pop' : 'error'); const fb = $('.fb', el);
        if (a.right) { if (q.kind !== 'self') fb.innerHTML = '<div class="feedback right">✅ Right!</div>'; setTimeout(() => { if (el.isConnected) next(); }, q.kind === 'self' ? 200 : 850); return; }
        fb.innerHTML = `<div class="feedback wrong">${X.why(q, a, i)}</div><div class="next"><button class="btn primary">Next →</button></div>`; const b = $('.next button', fb); b.onclick = next; setTimeout(() => b.focus({ preventScroll: true }), 30); $('.q', el).classList.add('told'); b.scrollIntoView({ block: 'nearest' });
      });
      X.setKeys({ el, key: v.key }); X.settle(el);
    };
    next();
  }
  // a file with a reminder for every day, for the calendar on your phone or laptop
  function calendar(p) {
    const f = d => new Date(d * 864e5).toISOString().slice(0, 10).replace(/-/g, ''), d = K.day(), clean = s => String(s).replace(/[\\;,]/g, '\\$&').replace(/\n/g, ' '), url = location.origin + location.pathname + '#plan', from = Math.min(p.day, (p.log[d] || {}).done ? d + 1 : d);
    const ev = [p.day > from && `BEGIN:VEVENT\r\nUID:${p.id}-a@mishmash\r\nDTSTAMP:${f(d)}T080000Z\r\nDTSTART:${f(from)}T170000\r\nDURATION:PT${p.mins}M\r\nRRULE:FREQ=DAILY;UNTIL=${f(p.day - 1)}T235900\r\nSUMMARY:${p.mins} minutes for ${clean(p.name)}\r\nDESCRIPTION:${url}\r\nURL:${url}\r\nBEGIN:VALARM\r\nACTION:DISPLAY\r\nTRIGGER:PT0M\r\nDESCRIPTION:${clean(p.name)}\r\nEND:VALARM\r\nEND:VEVENT`, `BEGIN:VEVENT\r\nUID:${p.id}-b@mishmash\r\nDTSTAMP:${f(d)}T080000Z\r\nDTSTART;VALUE=DATE:${f(p.day)}\r\nSUMMARY:${clean(p.name)}\r\nEND:VEVENT`].filter(Boolean);
    K.file(`${p.name}.ics`, `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Mishmash//Study Buddy//EN\r\n${ev.join('\r\n')}\r\nEND:VCALENDAR\r\n`, 'text/calendar'); GS.toast('📅 Open the file to add a reminder at 5 o\'clock every day', 3600);
  }

  // o: { id: a plan or 'new', go: start right away, key: a set for a new plan }
  function plan(box, o = {}) {
    const L = all().filter(p => p.day >= K.day() - 3); document.title = 'Plan for a test · Study Buddy';
    if (o.id === 'new' || !L.length) return form(box, o); const p = L.find(x => x.id === o.id) || L[0]; if (o.go) go(box, p.id); else show(box, p.id);
  }
  Object.assign(X, { plan, banner, plans: all });
})();
