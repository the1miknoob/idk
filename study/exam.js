// Study Buddy's ways to study, part 2: 📋 the practice test (no help until you hand it in, then exactly what to go over again)
// and 💡 the brain dump (write down all you remember; every thing you get lights up a block).
// Saved: study-test (a test you're in the middle of), and with each set's progress: tests (your last scores) and dump (your best).
(function () {
  'use strict';
  const C = window.StudyCoach, M = window.StudyMemory, K = window.Study.kit, GS = window.GS, X = window.StudyModes, { esc } = K, { room, plural } = X;
  const $ = (s, el) => el.querySelector(s), clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const SECONDS = 45;   // ✏️ EDIT: time for one question, when you switch the clock on
  const KINDS = [['mc', 'Choose'], ['tf', 'True or false'], ['match', 'Match words'], ['type', 'Write']];

  // one answer in a test or a dump, for the memory. sure: you came up with it yourself
  function remember(i, right, sure) {
    if (!i || !i.card) return; const p = K.prog(i.key), c = i.card.id; p.learn = p.learn || {};
    if (!right) { if (p.plan[c]) p.plan[c] = M.next(p.plan[c], false, K.day()); delete p.known[c]; delete p.learn[c]; }
    else if (sure) { p.known[c] = 1; delete p.learn[c]; p.plan[c] = M.next(p.plan[c], true, K.day()); }
    else if (p.known[c]) { if (p.plan[c]) p.plan[c] = M.next(p.plan[c], true, K.day(), true); } else p.learn[c] = 1;
  }
  const label = i => (i.card.kind === 'fact' ? [i.card.back, i.card.more] : [i.card.front, i.card.back]);
  const goOver = L => `<ul class="got">${L.map(i => { const [a, b] = label(i); return `<li class="was"><b>${esc(a)}</b><span>${esc(b)}</span></li>`; }).join('')}</ul>`;
  // learn only these, right here, and then back
  function fix(box, o, items, back) {
    X.learn(box, { items, key: o.key + ' fix', only: true, stop: back, done: () => {
      GS.sfx('win'); const el = room(box, 'fixed'); el.innerHTML = `<div class="result note"><h3>That's sorted! 🎉</h3><p class="muted">You've now got ${items.length === 1 ? 'the one' : `the ${items.length}`} you missed. Tomorrow it asks you about them again.</p><div class="row"><button class="btn primary">Go on →</button></div></div>`;
      const b = $('button', el); b.onclick = back; b.focus({ preventScroll: true });
    } });
  }

  // ---------- 📋 the practice test ----------
  let TS = null;   // { key, test, ans: { question number: answer }, secs, limit, done, sent }
  const slim = t => ({ key: t.key, ans: t.ans, secs: t.secs, limit: t.limit, keys: t.keys, parts: t.test.parts.map(p => ({ ...p, qs: p.qs.map(q => ({ ...q, item: [q.item.key, q.item.card && q.item.card.id] })) })) });
  function saveTest() { if (TS && !TS.done) K.store.set('study-test', slim(TS)); else K.store.set('study-test', null); }
  function oldTest(key) {   // a test you were in the middle of
    const t = K.store.get('study-test', null); if (!t || t.key !== key || !Array.isArray(t.parts) || !Array.isArray(t.keys)) return null;
    try {
      const items = K.items(t.keys), find = ([k, id]) => items.find(i => i.key === k && (!id || i.card.id === id)); let total = 0;
      const parts = t.parts.map(p => ({ ...p, qs: p.qs.map(q => { const i = find(q.item); if (!i || typeof q.answer !== 'string') throw 0; total++; return { ...q, item: q.item[1] ? i : { key: i.key, set: i.set, card: null } }; }) }));
      return { key, keys: t.keys, test: { parts, total }, ans: t.ans || {}, secs: +t.secs || 0, limit: +t.limit || 0 };
    } catch (e) { return null; }
  }
  function test(box, o) {
    const p = K.prog(o.key), P = K.prefs, again = () => { TS = null; saveTest(); test(box, o); };
    if (!TS || TS.key !== o.key) TS = oldTest(o.key);
    if (TS) { TS.done ? marks(box, o, again) : paper(box, o, again); return; }
    const el = room(box, 'test'), kinds = Array.isArray(P.testKinds) && P.testKinds.length ? P.testKinds : KINDS.map(k => k[0]), more = K.index().filter(x => x.key !== o.key && K.cached(x.key)), past = Array.isArray(p.tests) ? p.tests : [];
    P.testN = P.testN || 20; const extra = new Set();
    const seg = (name, l, on) => `<div class="seg">${l.map(([k, t]) => `<button data-${name}="${k}" class="${on(k) ? 'on' : ''}" aria-pressed="${on(k)}">${t}</button>`).join('')}</div>`;
    el.innerHTML = `<div class="setup note"><div><h3>📋 Practice test</h3><p class="muted">Like a real one: no help until you hand it in. Then you see your score, and exactly what to go over again.</p></div>
      ${past.length ? `<div class="past" role="img" aria-label="Your last scores: ${past.slice(-8).map(t => t.pct + '%').join(', ')}">${past.slice(-8).map(t => `<span><i style="height:${Math.max(6, t.pct * .56)}px"></i>${t.pct}%</span>`).join('')}</div>` : ''}
      <div><div class="lbl">How many questions?</div>${seg('n', [[10, 10], [20, 20], [30, 30]], k => k === P.testN)}</div>
      <div><div class="lbl">Kinds of question</div>${seg('k', KINDS, k => kinds.includes(k))}</div>
      <div><div class="lbl">Time</div>${seg('t', [['', 'No limit'], ['1', `${SECONDS} seconds each`]], k => (k === '1') === !!P.testClock)}</div>
      ${more.length ? `<details class="also"><summary>➕ Mix in other sets</summary>${more.slice(0, 12).map(x => `<label class="toggle"><input type="checkbox" data-also="${esc(x.key)}"> ${esc(x.title)}</label>`).join('')}</details>` : ''}
      <div><button class="btn primary" data-start>Start the test →</button></div></div>`;
    el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if ('start' in d) {
        const keys = [o.key, ...extra], t = C.exam(K.items(keys), { n: P.testN, kinds }); if (t.total < 3) { GS.toast('There are too few cards for a test. Add a few more first', 2800); return; }
        TS = { key: o.key, keys, test: t, ans: {}, secs: 0, limit: P.testClock ? t.total * SECONDS : 0 }; GS.sfx('click'); paper(box, o, again, true); return;
      }
      if (d.n) P.testN = +d.n; else if (d.k) { const k = kinds.includes(d.k) ? kinds.filter(x => x !== d.k) : [...kinds, d.k]; if (k.length) P.testKinds = k; } else if ('t' in d) P.testClock = !!d.t; else return;
      K.savePrefs(); const keep = [...extra], opened = ($('.also', el) || {}).open; test(box, o); keep.forEach(k => { const i = [...box.querySelectorAll('[data-also]')].find(x => x.dataset.also === k); if (i) i.click(); }); if (opened) $('.also', box).open = true;
    };
    el.onchange = e => { const k = e.target.dataset.also; if (k) { if (e.target.checked) extra.add(k); else extra.delete(k); } };
  }
  const gap = s => esc(s).replace(/_{3,}/g, '<b>_____</b>');
  // the test itself. m: the marks, once it's handed in
  function sheet(T, m) {
    return T.test.parts.map((part, k) => `<div class="part"><h3>${'ABCD'[k]}. ${part.title}</h3>${part.kind === 'match' && !m ? '<p class="muted">Pick the right word for each meaning.</p>' : ''}${part.qs.map(q => {
      const v = T.ans[q.no], ok = m && C.right(q, v), text = part.kind === 'match' || part.kind === 'tf' ? gap(q.quote) : `${q.prompt === 'Fill in the blank' ? '' : `<span class="ask-it">${gap(q.prompt)}</span>`}${q.quote ? `<span>${gap(q.quote)}</span>` : ''}`;
      let body;
      if (m) body = `<p class="said">${ok ? '✅' : '❌'} ${v ? `<span>${ok ? '' : 'You said: '}${esc(v)}</span>` : '<span>No answer</span>'}${ok ? '' : ` <b>${esc(q.answer)}</b>`}</p>${!ok && q.explain && q.explain !== q.quote ? `<p class="muted small">${esc(q.explain)}</p>` : ''}`;
      else if (part.kind === 'type') body = `<input class="line" data-q="${q.no}" value="${esc(v || '')}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Answer ${q.no}" placeholder="Your answer">`;
      else if (part.kind === 'match') body = `<select data-q="${q.no}" aria-label="Word for number ${q.no}"><option value="">Choose…</option>${part.options.map(x => `<option${x === v ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select>`;
      else body = `<div class="opts${part.kind === 'tf' ? ' two' : ''}" role="radiogroup" aria-label="Question ${q.no}">${q.options.map((x, i) => `<label><input type="radio" name="tq${q.no}" data-q="${q.no}" value="${esc(x)}"${x === v ? ' checked' : ''}><span>${part.kind === 'tf' ? '' : `<i>${'abcdef'[i]}</i>`}${esc(x)}</span></label>`).join('')}</div>`;
      return `<div class="tq${m ? (ok ? ' ok' : ' no2') : ''}" id="tq${q.no}"><b class="no">${q.no}</b><div><div class="tx">${text}</div>${body}</div></div>`;
    }).join('')}</div>`).join('');
  }
  function paper(box, o, again, fresh) {
    const el = room(box, 'test'), T = TS, n = T.test.total, have = () => Object.values(T.ans).filter(Boolean).length; let sure = false;
    el.innerHTML = `<div class="paper"><div class="paper-top"><h2>Practice test</h2><span>${esc(K.items([o.key])[0].name)}${T.keys.length > 1 ? ` and ${T.keys.length - 1} more` : ''} · ${plural(n, 'question')}</span></div>${sheet(T)}</div>
      <div class="testbar"><span class="cnt" aria-live="off"></span><span class="clk"></span><button class="btn" data-quit>Stop</button><button class="btn primary" data-hand>Hand in</button></div>`;
    const bar = () => { $('.cnt', el).textContent = `${have()} of ${n} done`; }, tell = () => { $('.clk', el).textContent = `⏱ ${clock(T.limit ? Math.max(0, T.limit - T.secs) : T.secs)}`; };
    const hand = () => { clearInterval(tick); T.done = true; const all = T.test.parts.flatMap(p => p.qs); T.good = all.filter(q => C.right(q, T.ans[q.no])).length; T.pct = Math.round(100 * T.good / n);
      const p = K.prog(o.key), was = Array.isArray(p.tests) ? p.tests : []; T.best = was.length ? Math.max(...was.map(t => +t.pct || 0)) : null; for (const q of all) remember(q.item, C.right(q, T.ans[q.no]), q.kind === 'type');
      p.tests = [...was, { d: K.day(), pct: T.pct, n }].slice(-12); for (const k of T.keys) K.save(k); K.count(have()); K.result('study-test', 1); if (n >= 10) K.stat('test', x => Math.max(x, T.pct)); saveTest(); if (window.Goals) Goals.check(); GS.sfx(T.pct >= 50 ? 'win' : 'level'); if (T.pct >= 80) GS.confetti(); marks(box, o, again); };
    const tick = setInterval(() => { if (!el.isConnected || TS !== T) { clearInterval(tick); return; } if (document.hidden || !el.offsetParent) return; T.secs++; tell(); if (T.secs % 10 === 0) saveTest(); if (T.limit && T.secs >= T.limit) { GS.toast('⏱ Time\'s up!', 2600); hand(); } }, 1000);
    el.oninput = e => { const q = e.target.dataset.q; if (!q) return; T.ans[q] = e.target.value.trim(); bar(); saveTest(); sure = false; $('[data-hand]', el).textContent = 'Hand in'; };
    el.onclick = e => {
      if (e.target.closest('[data-quit]')) { const t = T; again(); if (have()) SiteJump.undo('Test stopped', () => { TS = t; test(box, o); }); return; }
      if (!e.target.closest('[data-hand]')) return; const open = T.test.parts.flatMap(p => p.qs).filter(q => !T.ans[q.no]);
      if (open.length && !sure) { sure = true; $('[data-hand]', el).textContent = 'Hand in anyway'; const q = $('#tq' + open[0].no, el); q.scrollIntoView({ block: 'center', behavior: GS.calm() ? 'auto' : 'smooth' }); q.classList.add('here'); setTimeout(() => q.classList.remove('here'), 1600); GS.toast(`${plural(open.length, 'question')} not answered yet`, 2400); return; }
      hand();
    };
    el.onkeydown = e => { if (e.key === 'Enter' && e.target.matches('.line')) { const L = [...el.querySelectorAll('.line')], x = L[L.indexOf(e.target) + 1]; if (x) x.focus(); else $('[data-hand]', el).focus(); } };
    X.setKeys({ el, key: null }); bar(); tell(); saveTest(); if (fresh) X.settle(el);
  }
  function marks(box, o, again) {
    const el = room(box, 'test'), T = TS, all = T.test.parts.flatMap(p => p.qs), bad = all.filter(q => !C.right(q, T.ans[q.no])), miss = bad.filter(q => q.item.card).map(q => q.item), better = T.best != null && T.pct > T.best;
    el.innerHTML = `<div class="result note"><div class="muted">${T.pct === 100 ? 'Perfect! 🏆' : T.pct >= 80 ? 'You\'re ready for the real one! 🌟' : T.pct >= 60 ? 'Nearly there! 👍' : T.pct >= 40 ? 'A good start. 💪' : 'Now you know what to learn. 💪'}</div><div class="score">${T.good} / ${all.length}</div><div class="muted">${T.pct}% · ${clock(T.secs)} minutes${better ? ' · <span class="new-best">Your best so far!</span>' : ''}</div>
      <div class="parts">${T.test.parts.map(p => { const g = p.qs.filter(q => C.right(q, T.ans[q.no])).length; return `<div><span>${p.title}</span><b>${g} / ${p.qs.length}</b><span class="bar"><i style="width:${100 * g / p.qs.length}%"></i></span></div>`; }).join('')}</div>
      ${miss.length ? `<h3>Go over ${miss.length === 1 ? 'this one' : `these ${miss.length}`} again</h3>${goOver(miss)}` : ''}
      <div class="row">${miss.length ? `<button class="btn primary" data-a="fix">🧠 Learn ${miss.length === 1 ? 'it' : `these ${miss.length}`} now</button>` : ''}<button class="btn${miss.length ? '' : ' primary'}" data-a="new">New test</button><button class="btn" data-a="print">🖨️ Print the test</button></div></div>
      <div class="paper marked"><div class="paper-top"><h2>Your test, marked</h2></div>${sheet(T, true)}</div>`;
    el.onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'fix') fix(box, o, miss, () => { TS = null; test(box, o); }); else if (b.dataset.a === 'new') again(); else print(T, o); };
    X.setKeys({ el, key: null }); X.settle(el); $('.btn.primary', el).focus({ preventScroll: true }); GS.say(`${T.good} of ${all.length} right`);
  }
  // the test on paper, with the answers on a page of their own
  function print(T, o) {
    const ABC = 'abcdefgh';
    K.sheet(`<h1>Test: ${esc(K.items([o.key])[0].name)}</h1><p class="who">Name: <u></u> Date: <u></u> Score: <u class="s"></u> / ${T.test.total}</p>${T.test.parts.map((p, k) => `<h2>${'ABCD'[k]}. ${p.title}</h2>${p.kind === 'match' ? `<p class="bank">${p.options.map(x => `<span>${esc(x)}</span>`).join('')}</p>` : ''}<ol start="${p.qs[0].no}">${p.qs.map(q => `<li>${p.kind === 'match' || p.kind === 'tf' ? gap(q.quote) : `${q.prompt === 'Fill in the blank' ? '' : gap(q.prompt)} ${q.quote ? gap(q.quote) : ''}`}${p.kind === 'mc' ? `<div class="o">${q.options.map((x, i) => `<span>${ABC[i]}. ${esc(x)}</span>`).join('')}</div>` : p.kind === 'tf' ? '<div class="o"><span>☐ True</span><span>☐ False</span></div>' : '<div class="ln"></div>'}</li>`).join('')}</ol>`).join('')}
      <div class="key"><h2>Answers</h2><ol>${T.test.parts.flatMap(p => p.qs).map(q => `<li>${q.kind === 'mc' ? ABC[q.options.indexOf(q.answer)] + '. ' : ''}${esc(q.answer)}</li>`).join('')}</ol></div>`);
  }

  // ---------- 💡 the brain dump ----------
  let DP = null;   // { key, list, found, text, hints, over }
  function dump(box, o) {
    const el = room(box, 'dump'), title = o.items.length ? o.items[0].name : '', p = K.prog(o.key), again = () => { DP = null; dump(box, o); };
    if (!DP || DP.key !== o.key) DP = { key: o.key, list: C.targets(o.items), found: new Set(), text: '', hints: 0, open: new Set() };
    const D = DP, L = D.list, n = L.length;
    if (n < 4) { el.innerHTML = '<div class="note"><h3>💡 Brain dump</h3><p>There\'s too little in this set for a brain dump. Add a few cards first.</p></div>'; DP = null; return; }
    const block = t => { const f = D.found.has(t.id), h = D.open.has(t.id); return `<span class="hb${f ? ' f' : ''}${D.over && !f ? ' m' : ''}" data-h="${esc(t.id)}">${f || D.over ? esc(t.label) : h ? esc(t.label.slice(0, 2)) + '…' : '?'}</span>`; };
    const groups = [['Key words', L.filter(t => t.sort === 'word')], ['Names, years and numbers', L.filter(t => t.sort !== 'word')]].filter(g => g[1].length);
    const walls = () => groups.map(([h, l]) => `<div class="hunt"><small>${h}</small>${l.map(block).join('')}</div>`).join('');
    if (D.over) {
      const miss = L.filter(t => !D.found.has(t.id)), pct = Math.round(100 * D.found.size / n);
      el.innerHTML = `<div class="result note"><div class="muted">${miss.length ? (pct >= 70 ? 'Wow, that\'s a lot! 🌟' : pct >= 35 ? 'Good going! 👍' : 'A good start. 💪') : 'Everything! 🏆'}</div><div class="score">${D.found.size} / ${n}</div><p class="muted">${D.was != null ? (D.found.size > D.was ? `Last time it was ${D.was}. You're getting better.` : `Your best is ${Math.max(D.was, D.found.size)}.`) : 'Writing from memory is one of the best ways to learn. Try again tomorrow and see how many you get.'}</p>${walls()}
        ${miss.length ? `<h3>What was missing</h3>${goOver(miss.map(t => t.item))}` : ''}<div class="row">${miss.length ? `<button class="btn primary" data-a="fix">🧠 Learn ${miss.length === 1 ? 'it' : `these ${miss.length}`} now</button>` : ''}<button class="btn${miss.length ? '' : ' primary'}" data-a="new">Try again</button></div></div>`;
      el.onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'fix') fix(box, o, miss.map(t => t.item), again); else again(); };
      X.setKeys({ el, key: null }); $('.btn.primary', el).focus({ preventScroll: true }); return;
    }
    el.innerHTML = `<div class="note"><h3>💡 Brain dump</h3><p>Write down everything you remember about <b>${esc(title)}</b>, in any order. No peeking! Each thing you get lights up a block.</p><textarea class="mine" rows="6" placeholder="Just start writing…" aria-label="Everything you remember about ${esc(title)}" spellcheck="false">${esc(D.text)}</textarea>
      <div class="dumpbar"><b class="cnt" aria-live="polite"></b><button class="btn" data-a="hint">💡 Hint</button><button class="btn primary" data-a="done">I'm done</button></div><p class="hintline" aria-live="polite"></p><div class="hw">${walls()}</div></div>`;
    const cnt = () => { $('.cnt', el).textContent = `${D.found.size} of ${n}`; }, tx = $('textarea', el); let wait = 0;
    const look = () => {
      D.text = tx.value; const fresh = C.spot(D.text, L.filter(t => !D.found.has(t.id))); if (!fresh.length) return;
      for (const t of fresh) { D.found.add(t.id); const b = [...el.querySelectorAll('[data-h]')].find(x => x.dataset.h === t.id); b.textContent = t.label; b.classList.add('f', 'pop'); } GS.sfx('point'); cnt(); if (D.found.size === n) end();
    };
    const end = () => {
      look(); if (D.over) return; D.over = true; const b = p.dump || {}; D.was = b.n === n && isFinite(b.best) ? b.best : null; for (const t of L) remember(t.item, D.found.has(t.id), false); p.dump = { best: Math.max(D.was || 0, D.found.size), n, d: K.day() };
      K.save(o.key); K.count(D.found.size); K.result('study-dump', D.found.size); GS.sfx('win'); if (D.found.size > n * .7) GS.confetti(); dump(box, o);
    };
    tx.oninput = () => { clearTimeout(wait); wait = setTimeout(look, 160); };
    el.onclick = e => {
      const a = (e.target.closest('[data-a]') || { dataset: {} }).dataset.a; if (a === 'done') { clearTimeout(wait); D.text = tx.value; if (!D.text.trim()) { GS.toast('Write down at least a word or two first', 2200); tx.focus(); return; } end(); }
      else if (a === 'hint') { const t = L.find(t => !D.found.has(t.id) && !D.open.has(t.id)); if (!t) return; D.open.add(t.id); const b = [...el.querySelectorAll('[data-h]')].find(x => x.dataset.h === t.id); b.textContent = t.label.slice(0, 2) + '…'; b.classList.add('pop'); b.scrollIntoView({ block: 'nearest' }); GS.sfx('place'); $('.hintline', el).innerHTML = `💡 <b>${esc(t.label.slice(0, 2))}…</b> ${esc(t.sort === 'word' ? t.d : t.d.replace(t.label, '_____'))}`; tx.focus({ preventScroll: true }); }
    };
    X.setKeys({ el, key: null }); cnt(); X.settle(el); if (matchMedia('(hover: hover)').matches) tx.focus({ preventScroll: true });
  }

  Object.assign(X, { test, dump, testNow: () => TS });
})();
