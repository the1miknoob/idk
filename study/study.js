// Study Buddy: the page. sources.js asks Wikipedia, school textbooks and more, brain.js makes the notes and questions, own.js opens your own files,
// practice.js makes math problems; this file is the screens.
// Saved in this browser: study-index (your study sets), study-set:<lang>:<title> (each set, so it opens instantly and offline),
// study-prog:<lang>:<title> (cards you know, best scores, your own notes and cards, when to review each card) and study-prefs.
(function () {
  'use strict';
  const B = window.StudyBrain, P = window.StudyPractice, S = window.StudySources, M = window.StudyMemory, GS = window.GS;
  // the part that reads Word, PowerPoint and PDF files only comes along when somebody opens one
  const fileReader = () => (window.StudyOwn ? Promise.resolve(window.StudyOwn) : new Promise((yes, no) => { const x = document.createElement('script'); x.src = 'own.js'; x.onload = () => yes(window.StudyOwn); x.onerror = () => { x.remove(); no(Object.assign(new Error('Can\'t open files right now. Check your connection and try again, or paste the text.'), { sorry: true })); }; document.head.append(x); }));
  if (!B || !P || !S || !M || !GS) return;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = GS.store;
  const prefs = Object.assign({ simple: false, defsFirst: false, deck: 'all', quizN: 10, kinds: ['mc', 'tf', 'type'], level: 1, off: S.PLACES.filter(p => p.start === false).map(p => p.id) }, store.get('study-prefs', {}) || {});
  if (!Array.isArray(prefs.off)) prefs.off = [];   // (the places that are switched off)
  const savePrefs = () => store.set('study-prefs', prefs);
  const shuffle = arr => B.shuffle(arr, Math.random);

  // ✏️ EDIT: the ideas on the start page: [icon, topic, its color, a quick question about it, the right answer, two wrong ones, what to say after]
  const EXAMPLES = [
    ['🌱', 'Photosynthesis', '#168a43', 'Which gas do plants take in to make their food?', 'Carbon dioxide', ['Oxygen', 'Nitrogen'], 'Plants take in carbon dioxide and give off oxygen.'],
    ['🏰', 'French Revolution', '#b3242c', 'What did a crowd in Paris storm on 14 July 1789?', 'The Bastille', ['The Louvre', 'The Eiffel Tower'], 'It was a fortress used as a prison. France still celebrates that day.'],
    ['📐', 'Pythagorean theorem', '#1557ff', 'The two short sides of a right triangle are 3 and 4. How long is the long side?', '5', ['6', '7'], '3² + 4² = 25, and 5² = 25.'],
    ['🪐', 'Solar System', '#2c2f80', 'Which planet is the biggest?', 'Jupiter', ['Saturn', 'Neptune'], 'All the other planets together would fit inside it.'],
    ['🦖', 'Dinosaur', '#5f7016', 'Which of these are living dinosaurs?', 'Birds', ['Crocodiles', 'Lizards'], 'Birds come from small dinosaurs with feathers.'],
    ['🌋', 'Volcano', '#d2470f', 'What is melted rock called while it is still under the ground?', 'Magma', ['Lava', 'Ash'], 'Once it comes out, it\'s called lava.'],
    ['🏛️', 'Ancient Egypt', '#9a6a0c', 'What were the great pyramids?', 'Tombs for kings', ['Palaces', 'Grain stores'], 'The biggest one was built for King Khufu, about 4,500 years ago.'],
    ['🥧', 'Fractions', '#0b7f97', 'Which is bigger?', '1/3', ['1/4', 'They\'re the same'], 'A pizza cut in 3 has bigger slices than one cut in 4.'],
    ['⚛️', 'Atom', '#b52a70', 'What is in the middle of an atom?', 'The nucleus', ['An electron', 'Nothing'], 'It\'s tiny, but nearly all of an atom\'s weight is in there.'],
    ['🚩', 'American Revolution', '#23479c', 'When did the United States declare independence?', '1776', ['1492', '1865'], 'On 4 July 1776. That\'s why the Fourth of July is a holiday.'],
    ['🫀', 'Human heart', '#cc1f3f', 'How many chambers does your heart have?', '4', ['2', '3'], 'Two atria at the top and two ventricles below.'],
    ['🧮', 'Quadratic equation', '#0c7a68', 'x² = 9. What can x be?', '3 or −3', ['Only 3', '4.5'], 'Because −3 × −3 is 9 too.'],
  ];
  // (a third word: it's opened from ▦ More, and only then has a tab)
  const TABS = [['notes', '📝 Notes'], ['learn', '🧠 Learn'], ['cards', '🃏 Flashcards'], ['quiz', '❓ Quiz'], ['match', '🎯 Match'], ['write', '✍️ Write'], ['practice', '🧮 Practice'], ['read', '📖 Read'],
    ['test', '📋 Practice test', 'x'], ['dump', '💡 Brain dump', 'x'], ['tower', '🏗 Tower duel', 'x'], ['map', '🗺 Mind map', 'x'], ['listen', '🔊 Listen', 'x'], ['take', '📤 Print or take along', 'x'], ['more', '▦ More']];

  // ---------- your saved study sets ----------
  const keyOf = (lang, title) => `${lang}:${title}`;
  const index = () => { const l = store.get('study-index', []); return Array.isArray(l) ? l.filter(x => x && typeof x.key === 'string' && typeof x.title === 'string') : []; };
  const cached = key => store.get('study-set:' + key, null);
  // the sets that are in a plan for a test: those have to stay
  const planned = () => { const l = store.get('study-plans', []); return new Set((Array.isArray(l) ? l : []).flatMap(p => (p && Array.isArray(p.keys) ? p.keys : []))); };
  function remember(set, query) {
    const key = keyOf(set.lang, set.title), old = index().find(x => x.key === key);
    const qs = [...new Set([...(old ? old.qs || [] : []), (query || set.query || '').toLowerCase(), set.title.toLowerCase()].filter(Boolean))].slice(-6);
    const list = [{ key, title: set.title, lang: set.lang, desc: set.description, image: set.image, cards: B.cards(set).length, qs, at: Date.now() }, ...index().filter(x => x.key !== key)];
    // the 20 newest stay, and every set with something of your own in it: that can't be looked up again
    let n = 0; const inPlan = planned(), yours = x => x.lang === 'own' || inPlan.has(x.key) || (p => p.own.length || p.notes.trim())(progOf(x.key)), keep = list.filter(x => ++n <= 20 || yours(x));
    for (const gone of list) if (!keep.includes(gone)) { try { localStorage.removeItem('study-set:' + gone.key); localStorage.removeItem('study-prog:' + gone.key); } catch (e) {} }
    store.set('study-index', keep); saveSet(key, set);
  }
  function saveSet(key, set) {
    for (let tries = 0; tries < 8; tries++) {   // (if the browser's storage is full, drop the oldest saved copies to make room)
      try { localStorage.setItem('study-set:' + key, JSON.stringify({ ...set, busy: undefined })); return true; } catch (e) {
        const inPlan = planned(), oldest = index().filter(x => x.key !== key && x.lang !== 'own').sort((a, b) => inPlan.has(b.key) - inPlan.has(a.key)).reverse().find(x => localStorage.getItem('study-set:' + x.key)); if (!oldest) return false;
        try { localStorage.removeItem('study-set:' + oldest.key); } catch (er) {}
      }
    }
    return false;
  }
  function forget(key) {
    store.set('study-index', index().filter(x => x.key !== key));
    try { localStorage.removeItem('study-set:' + key); localStorage.removeItem('study-prog:' + key); } catch (e) {}
  }
  const progOf = key => {
    const p = store.get('study-prog:' + key, {}) || {};
    const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    p.known = obj(p.known); p.hide = obj(p.hide); p.goals = obj(p.goals); p.plan = obj(p.plan); p.notes = typeof p.notes === 'string' ? p.notes : '';
    p.own = (Array.isArray(p.own) ? p.own : []).filter(c => c && typeof c.front === 'string' && typeof c.back === 'string' && c.id);
    return { quizBest: null, matchBest: null, writeBest: null, ...p, practice: { right: 0, tries: 0, streak: 0, best: 0, ...(p.practice || {}) } };
  };
  const saveProg = () => { if (cur) store.set('study-prog:' + cur.key, { ...cur.prog, at: Date.now() }); };
  const knownCount = c => c.cards.filter(x => c.prog.known[x.id]).length;

  // ---------- your own cards, hidden cards ----------
  // The cards of a set: yours first, then the ones from the article, minus the ones you hid
  const cardsOf = (set, prog) => prog.own.map(c => ({ id: c.id, front: c.front, back: c.back, more: '', kind: 'term', own: true })).concat(B.cards(set)).filter(c => !prog.hide[c.id]);
  // The set the quiz, match and write use: with your cards in it, and without the hidden ones
  const liveSet = () => liveOf(cur.set, cur.prog);
  function liveOf(set, prog) {
    const own = prog.own.map(c => ({ term: c.front, def: c.back, more: '', masked: B.mask(c.back, c.front), lc: false, own: true }));
    return { ...set, terms: own.concat(set.terms.filter(t => !prog.hide['t:' + t.term])), facts: set.facts.filter(f => !prog.hide[f.id]), open: (set.open || []).filter(q => !prog.hide[q.id]) };
  }
  function refreshCards() {   // after adding, changing or hiding cards
    cur.cards = cardsOf(cur.set, cur.prog); saveProg();
    store.set('study-index', index().map(x => x.key === cur.key ? { ...x, cards: cur.cards.length } : x));
    const n = $('#s-count'); if (n) n.textContent = `${cur.cards.length} card${cur.cards.length === 1 ? '' : 's'}`;
    QZ = null; WR = null;
  }
  // ---------- where things come from ----------
  const say = x => (typeof x === 'string' ? x : (x && (x.t || x.text)) || '');   // (older sets have plain sentences, newer ones also say where each one is from)
  const web = u => (/^https:\/\//.test(u || '') ? esc(u) : '');
  const sourcesOf = set => (Array.isArray(set.sources) && set.sources.length ? set.sources : set.url ? [{ ...S.place('wiki'), id: 'wiki', place: 'wiki', name: `${set.lang === 'simple' ? 'Simple English ' : ''}Wikipedia`, title: set.title, url: set.url }] : []);
  const srcOf = (set, id) => { const l = sourcesOf(set); return l.find(x => x.id === (id || 'wiki')) || (id ? null : l[0]); };
  const from = (set, id) => { const x = sourcesOf(set).length > 1 && srcOf(set, id); return x ? ` <small class="from" title="${esc(`${x.name}: ${x.title}`)}">${esc(x.tag || x.name)}</small>` : ''; };
  // Your own texts in a set, made ready again (for when the rest is looked up again)
  const ownPieces = set => (set && set.reads || []).filter(r => /^own/.test(r.s)).map(r => S.fromText(r.title, r.secs.map(x => `== ${x.title} ==\n${x.text}`).join('\n'), r.title, r.s));

  // "word - meaning" lines (or word, tab, meaning: what Quizlet and spreadsheets give you) into cards
  function readList(text) {
    const out = []; out.skipped = [];   // (skipped: the lines it couldn't use)
    for (const line of String(text).split(/\r?\n/)) {
      if (!line.trim()) continue;
      const m = line.trim().match(/^(.+?)(?:\t+|\s+[-–—=]\s+|\s*[:;=]\s+|\s*[=;]\s*)(.+)$/) || line.trim().match(/^([^,]+),\s*([^,]+)$/);
      const front = m && m[1].trim().slice(0, 200), back = m && m[2].trim().slice(0, 400);
      if (front && back && out.length < 300) out.push({ front, back }); else out.skipped.push(line.trim());
    }
    return out;
  }
  let made = 0;
  const newCard = (front, back) => ({ id: `o:${Date.now().toString(36)}${(++made).toString(36)}`, front, back });

  // ---------- reviewing: a card you know comes back after a day, then after longer and longer (sooner when you forget it): memory.js works out when ----------
  const dayNow = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
  function plan(prog, id, know) {
    prog.plan[id] = M.next(prog.plan[id], know, dayNow());
    if (know) prog.known[id] = 1; else delete prog.known[id];
  }
  function dueCards() {   // every card from every set that's due for a look
    const now = dayNow(), out = [];
    for (const x of index()) {
      const set = cached(x.key); if (!set) continue;
      const prog = progOf(x.key);
      for (const c of cardsOf(set, prog)) if (prog.plan[c.id] && prog.plan[c.id][1] <= now) out.push({ key: x.key, title: x.title, card: c });
    }
    return out;
  }
  let RV = null;   // the review in progress: { list, i, right, open }
  function startReview() { const list = shuffle(dueCards()).slice(0, 40); if (!list.length) return; RV = { list, i: 0, right: 0, open: false }; show('review'); drawReview(true); }
  function drawReview(first) {
    const el = $('#review'), it = RV.list[RV.i];
    if (!it) {
      const left = dueCards().length; GS.sfx('win'); if (RV.right >= RV.list.length * .8) GS.confetti();
      el.innerHTML = `<div class="result note"><div class="muted">Review done! 🎉</div><div class="score">${RV.right} / ${RV.list.length}</div><p class="muted">The ones you knew come back in a few days, the others tomorrow.</p><div class="row" style="justify-content:center;margin-top:14px">${left ? `<button class="btn primary" data-rv="more">${left} more →</button>` : ''}<button class="btn${left ? '' : ' primary'}" data-rv="out">Done</button></div></div>`;
      el.querySelector('.primary').focus(); return;
    }
    const c = it.card, big = s => s.length < 60 ? 'big' : 'mid';
    el.innerHTML = `<div class="qbox"><div class="qtop"><span>🔁 Review · ${RV.i + 1} of ${RV.list.length}</span><button class="linkbtn" data-rv="out">Stop</button></div>
      <div class="bar" style="margin-bottom:16px"><i style="width:${100 * RV.i / RV.list.length}%"></i></div>
      <div class="rv-card" aria-live="polite"${RV.open ? '' : ' data-rv="open"'}><span class="tag">${esc(it.title)}</span><div class="${big(c.front)}">${esc(c.front)}</div>${RV.open ? `<hr><div class="${big(c.back)}">${esc(c.back)}</div>${c.more ? `<small>${esc(c.more)}</small>` : ''}` : ''}</div>
      <div class="cardnav">${RV.open ? '<button class="btn bad" data-rv="no">✗ Forgot it</button><button class="btn good" data-rv="yes">✓ Knew it</button>' : '<button class="btn primary" data-rv="open">Show the answer</button>'}</div></div>`;
    el.querySelector(RV.open ? '[data-rv="yes"]' : 'button[data-rv="open"]').focus({ preventScroll: true });
  }
  $('#review').addEventListener('click', e => {
    const b = e.target.closest('[data-rv]'); if (!b || !RV) return;
    const a = b.dataset.rv;
    if (a === 'open') { RV.open = true; GS.sfx('click'); drawReview(); }
    else if (a === 'yes' || a === 'no') {
      const it = RV.list[RV.i], prog = progOf(it.key); plan(prog, it.card.id, a === 'yes'); store.set('study-prog:' + it.key, { ...prog, at: Date.now() });
      if (a === 'yes') RV.right++; GS.sfx(a === 'yes' ? 'pop' : 'place'); RV.i++; RV.open = false; drawReview();
    } else if (a === 'more') startReview(); else { RV = null; goHome(false); }
  });

  // ---------- screens ----------
  let cur = null;   // the open study set: { key, set, prog, cards, math, tab }
  function show(id) {
    for (const s of ['home', 'loading', 'msg', 'set', 'review', 'side']) $('#' + s).hidden = s !== id;
    stopSpeaking();
    $('#credit').hidden = id === 'set' && !!cur && cur.set.lang === 'own';
    if (id === 'home') { document.title = 'Study Buddy · Mishmash'; renderRecent(); progs.clear(); drawPlans(); }
  }
  function renderRecent() {
    const list = index(), due = dueCards().length;
    $('#recent-wrap').hidden = !list.length;
    $('#due').hidden = !due; $('#due-n').textContent = `${due} card${due === 1 ? '' : 's'} to review today`;
    $('#recent').innerHTML = list.map(x => {
      const p = progOf(x.key), k = Object.keys(p.known).length, pct = x.cards ? Math.round(100 * Math.min(k, x.cards) / x.cards) : 0;
      return `<div class="setcard" role="button" tabindex="0" data-key="${esc(x.key)}">${x.image ? `<img src="${esc(x.image)}" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'ph',textContent:'📘'}))">` : '<span class="ph">📘</span>'}
        <span class="txt"><b>${esc(x.title)}${x.lang === 'own' ? ' ✏️' : ''}</b><small>${x.lang === 'simple' ? 'Simpler words · ' : ''}${k} of ${x.cards || '?'} cards known${p.quizBest != null ? ` · best quiz ${p.quizBest}%` : ''}</small><span class="bar"><i style="width:${pct}%"></i></span></span>
        <button class="x" data-forget="${esc(x.key)}" aria-label="Remove ${esc(x.title)}" title="Remove">✕</button></div>`;
    }).join('');
  }
  $('#examples').innerHTML = EXAMPLES.map(([e, t, c]) => `<button data-try="${esc(t)}" style="--c:${c}"><i aria-hidden="true">${e}</i><span>${esc(t).replace('Photosyn', 'Photo&shy;syn')}</span></button>`).join('');
  // the quick question: a different one every day, and more if you like them
  let askNo = dayNow();
  function drawAsk(focus) {
    const [, topic, , ask, right, wrong, why] = EXAMPLES[askNo % EXAMPLES.length], list = shuffle([right, ...wrong]), el = $('#ask');
    el.innerHTML = `<h2 id="ask-h">Quick question</h2><p class="q">${esc(ask)}</p><div class="answers">${list.map(a => `<button data-a="${esc(a)}">${esc(a)}</button>`).join('')}</div><div aria-live="polite"></div>`;
    if (focus) el.querySelector('[data-a]').focus();
    el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.study) { $('#q').value = topic; study(topic); return; }
      if (b.dataset.more) { askNo++; drawAsk(true); return; }
      if (!b.dataset.a) return;
      const ok = b.dataset.a === right; GS.sfx(ok ? 'pop' : 'error');
      el.querySelectorAll('[data-a]').forEach(x => { x.disabled = true; if (x.dataset.a === right) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); });
      el.lastElementChild.innerHTML = `<p class="say"><b>${ok ? 'Right!' : `The answer: ${esc(right)}.`}</b> ${esc(why)}</p><div class="row"><button class="btn primary" data-study="1">Study this topic</button><button class="btn" data-more="1">Another question</button></div>`;
      el.querySelector('[data-more]').focus({ preventScroll: true });
    };
  }
  drawAsk();
  $('#examples').addEventListener('click', e => { const b = e.target.closest('[data-try]'); if (b) { $('#q').value = b.dataset.try; study(b.dataset.try); } });
  $('#recent').addEventListener('click', e => {
    const x = e.target.closest('[data-forget]');
    if (x) {
      e.stopPropagation();
      const key = x.dataset.forget, was = { index: store.get('study-index', []), set: localStorage.getItem('study-set:' + key), prog: localStorage.getItem('study-prog:' + key) }, name = (index().find(i => i.key === key) || {}).title || 'the set';
      forget(key); renderRecent();
      SiteJump.undo(`Removed ${name}`, () => { store.set('study-index', was.index); try { if (was.set) localStorage.setItem('study-set:' + key, was.set); if (was.prog) localStorage.setItem('study-prog:' + key, was.prog); } catch (er) {} renderRecent(); });
      return;
    }
    const c = e.target.closest('[data-key]'); if (c) openKey(c.dataset.key, { push: true });
  });
  $('#recent').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-key]')) { e.preventDefault(); openKey(e.target.dataset.key, { push: true }); } });
  $('#simple').checked = prefs.simple;
  $('#simple').addEventListener('change', e => { prefs.simple = e.target.checked; savePrefs(); });

  // ---------- searching, with suggestions as you type ----------
  const q = $('#q'), sugg = $('#sugg');
  let sugT = 0, sugList = [], sugAt = -1;
  const hideSugg = () => { sugg.hidden = true; sugList = []; sugAt = -1; q.removeAttribute('aria-activedescendant'); };
  function drawSugg() {
    sugg.innerHTML = sugList.map((t, i) => `<button type="button" role="option" id="sg${i}" class="${i === sugAt ? 'on' : ''}" data-s="${esc(t)}">${esc(t)}</button>`).join('');
    sugg.hidden = !sugList.length;
    if (sugAt >= 0) q.setAttribute('aria-activedescendant', 'sg' + sugAt); else q.removeAttribute('aria-activedescendant');
  }
  q.addEventListener('input', () => {
    clearTimeout(sugT); const v = q.value.trim();
    if (v.length < 2) return hideSugg();
    sugT = setTimeout(async () => {
      try { const f = fetch.bind(window), list = prefs.off.includes('wiki') ? await S.suggest(v, f) : await B.suggest(v, prefs.simple ? 'simple' : 'en', f).catch(() => S.suggest(v, f)); if (q.value.trim() === v) { sugList = list.slice(0, 7); sugAt = -1; drawSugg(); } } catch (e) { hideSugg(); }
    }, 220);
  });
  q.addEventListener('keydown', e => {
    if (!sugList.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {   // (around the list and back to what you typed)
      e.preventDefault(); const n = sugList.length; sugAt = ((sugAt + 1 + (e.key === 'ArrowDown' ? 1 : -1) + n + 1) % (n + 1)) - 1; drawSugg();
    }
    else if (e.key === 'Escape') hideSugg();
    else if (e.key === 'Enter' && sugAt >= 0) { e.preventDefault(); const t = sugList[sugAt]; q.value = t; study(t, { title: t }); }
  });
  sugg.addEventListener('mousedown', e => e.preventDefault());
  sugg.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) { q.value = b.dataset.s; study(b.dataset.s, { title: b.dataset.s }); } });
  q.addEventListener('blur', () => setTimeout(hideSugg, 120));
  $('#form').addEventListener('submit', e => { e.preventDefault(); study(q.value); });

  // ---------- researching a topic ----------
  let ST = new Map();   // every place it asks: [how it's going, what it found]
  function drawSteps() {
    $('#steps').innerHTML = [...ST].map(([id, [state, note]], i) => { const p = S.place(id); return `<li class="${state === 'ask' ? 'now' : state === 'ok' ? 'done' : 'none'}" style="--i:${i}"><span class="dot" aria-hidden="true">${state === 'ok' ? '✓' : p.ic}</span><span>${esc(p.name)}${state === 'ask' ? '…' : ''}${state === 'ask' ? '' : `<small>${state === 'ok' ? esc(note || 'Found something') : state === 'none' ? 'Nothing about this' : 'Didn\'t answer'}</small>`}</span></li>`; }).join('');
  }
  let busy = 0;
  // o.text: pieces of your own text that go with it, o.as: what the set is called then
  async function study(query, o = {}) {
    query = String(query || '').trim(); if (!query) { q.focus(); return; }
    hideSugg();
    const lang = o.lang || (prefs.simple ? 'simple' : 'en'), want = (o.title || query).toLowerCase();
    const hit = !o.fresh && !o.text && index().find(x => x.lang === lang && (x.title.toLowerCase() === want || (x.qs || []).includes(query.toLowerCase())));
    if (hit && cached(hit.key)) return openKey(hit.key, { push: o.push !== false, tab: o.tab });
    const my = ++busy, mine = o.text || (o.fresh && o.title ? ownPieces(cached(keyOf(lang, o.title))) : []); let up = false;
    ST = new Map(); $('#load-t').textContent = o.as ? o.as.title : query; show('loading'); drawSteps(); GS.say(`Looking up ${query}`);
    const first = set => { if (my !== busy || up) return; up = true; remember(set, query); open(set, { push: o.push !== false, tab: o.tab }); };
    try {
      const res = await S.research(query, { lang, title: o.title, off: prefs.off, extra: mine.length ? mine : undefined, as: o.as, fetch: fetch.bind(window),
        onStep: (id, state, note) => { if (my !== busy || up) return; ST.set(id, [state, note]); drawSteps(); }, onSet: first, onMore: set => { if (up) later(set); } });
      if (up) { later(res); return; }
      if (my !== busy) return;
      if (res.notFound) return message(`<h2>🤔 I couldn't find “${esc(query)}”</h2><p class="muted">Check the spelling, or try fewer or simpler words.</p><div class="row" style="justify-content:center;margin-top:16px"><button class="btn primary" data-home>Search again</button></div>`);
      if (res.choose) return message(`<h2>“${esc(query)}” can mean a few things</h2><p class="muted">Which one do you want to study?</p><div class="choices">${res.options.map(r => `<button data-pick="${esc(r.title)}" data-lang="${res.lang}"><b>${esc(r.title)}</b><small>${esc(r.snippet.slice(0, 140))}</small></button>`).join('')}</div><div class="row" style="justify-content:center;margin-top:16px"><button class="btn" data-home>Search for something else</button></div>`);
      if (res.thin) return message(`<h2>📄 There isn't much to study in “${esc(res.title)}”</h2><p class="muted">I only found a few lines about it. Try a bigger topic.</p><div class="row" style="justify-content:center;margin-top:16px"><button class="btn primary" data-home>Search again</button></div>`);
      first(res);
    } catch (err) {
      if (my !== busy) return;
      if (o.text) { first(S.compose({ query, lang: 'own', title: query, ...o.as }, o.text)); GS.toast('Nobody online answered, so this is only from your text', 3600); return; }
      const off = !navigator.onLine, saved = index().filter(x => cached(x.key)).slice(0, 6);
      message(`<h2>${off ? '📴 You\'re offline' : '😕 Nobody answered'}</h2><p class="muted">${off ? 'Looking up something new needs the internet.' : 'Wikipedia and the other places can\'t be reached right now. Try again in a moment.'}${saved.length ? ' You can still study your saved sets:' : ''}</p>
        ${saved.length ? `<div class="choices">${saved.map(x => `<button data-key="${esc(x.key)}"><b>${esc(x.title)}</b></button>`).join('')}</div>` : ''}
        <div class="row" style="justify-content:center;margin-top:16px"><button class="btn primary" data-retry>Try again</button><button class="btn" data-home>Back</button></div>`);
      $('#msg [data-retry]').onclick = () => study(query, o);
    }
  }
  // Something more came in for a set that's already open: it goes at the end, and nothing you're looking at moves or changes
  function later(set) {
    const key = keyOf(set.lang, set.title), here = cur && cur.key === key; if (!index().some(x => x.key === key)) return;   // (removed in the meantime)
    saveSet(key, set);
    if (here) { cur.set = set; const have = new Set(cur.cards.map(c => c.id)); cur.cards = cur.cards.concat(cardsOf(set, cur.prog).filter(c => !have.has(c.id))); }
    store.set('study-index', index().map(x => (x.key === key ? { ...x, cards: here ? cur.cards.length : B.cards(set).length, image: x.image || set.image } : x)));
    if (here) { head(); freshNotes(); }
  }
  function message(html) { $('#msg').innerHTML = html; show('msg'); }
  $('#msg').addEventListener('click', e => {
    const p = e.target.closest('[data-pick]'), k = e.target.closest('[data-key]');
    if (p) study(p.dataset.pick, { title: p.dataset.pick, lang: p.dataset.lang });
    else if (k) openKey(k.dataset.key, { push: true });
    else if (e.target.closest('[data-home]')) goHome(true);
  });
  function goHome(push) { if (push) history.pushState({}, '', location.pathname); cur = null; show('home'); q.focus(); }

  // ---------- an open study set ----------
  function openKey(key, o = {}) { const s = cached(key); if (s) open(s, o); else { const x = index().find(i => i.key === key); if (x) study(x.title, { title: x.title, lang: x.lang, fresh: true }); } }
  function open(set, o = {}) {
    const key = keyOf(set.lang, set.title);
    store.set('study-index', [{ ...(index().find(x => x.key === key) || {}), key, title: set.title, lang: set.lang, desc: set.description, image: set.image, cards: B.cards(set).length, at: Date.now() }, ...index().filter(x => x.key !== key)]);
    const mine = set.lang === 'own', m = mine ? { math: false } : P.detect(set.query, set.title, set.description);
    const prog = progOf(key); progs.clear();
    cur = { key, set, prog, cards: cardsOf(set, prog), math: m.math ? (m.ids.length ? m.ids : P.SKILLS.map(s => s.id)) : null };
    const bare = mine && !set.text, has = t => (t !== 'practice' || cur.math) && !(bare && (t === 'notes' || t === 'read' || t === 'map')), tab = TABS.some(t => t[0] === o.tab) && has(o.tab) ? o.tab : bare ? 'cards' : 'notes';   // (bare: only cards you typed, so no notes)
    store.set('study-index', index().map(x => x.key === key ? { ...x, cards: cur.cards.length } : x));
    $('#s-title').textContent = set.title;
    $('#s-desc').textContent = set.description ? set.description.charAt(0).toUpperCase() + set.description.slice(1) : '';
    const img = $('#s-img'); img.hidden = !set.image; img.onerror = () => { img.hidden = true; }; if (set.image) img.src = set.image;
    $('#s-meta').innerHTML = `${bare ? '' : '<button class="linkbtn" data-act="sources" id="s-src"></button>'}<span id="s-count"></span>${mine ? '<button class="linkbtn" data-act="rename">✏️ Rename</button>' : '<button class="linkbtn" data-act="fresh" title="Look it up again">🔄 Refresh</button>'}<button class="linkbtn" data-act="share">🔗 Share</button><button class="linkbtn" data-act="new">🔎 ${mine ? 'Back to Study Buddy' : 'New topic'}</button>`;
    head();
    $('#s-others').hidden = !(set.others && set.others.length);
    $('#s-others').innerHTML = set.others && set.others.length ? 'Not what you meant? ' + set.others.slice(0, 5).map(r => `<button data-pick="${esc(r.title)}">${esc(r.title)}</button>`).join('') : '';
    $('#tabs').innerHTML = TABS.filter(t => has(t[0])).map(([id, label, x]) => `<button role="tab" id="tab-${id}" data-tab="${id}"${x ? ' hidden data-x' : ''} aria-selected="false" aria-controls="pane">${label}</button>`).join('');
    document.title = `${set.title} · Study Buddy`;
    show('set'); scrollTo(0, 0);
    setTab(tab, o.push ? 'push' : 'replace');
  }
  function head() {   // the line under the title
    const n = sourcesOf(cur.set).length, b = $('#s-src'); $('#s-count').textContent = `${cur.cards.length} card${cur.cards.length === 1 ? '' : 's'}`;
    if (b) b.textContent = `📚 ${n} source${n === 1 ? '' : 's'}${cur.set.busy ? ', still looking…' : ''}`;
  }
  function urlFor(tab) { return cur.set.lang === 'own' ? `?own=${encodeURIComponent(cur.set.title)}#${tab}` : `?topic=${encodeURIComponent(cur.set.title)}${cur.set.lang === 'simple' ? '&lang=simple' : ''}#${tab}`; }
  function setTab(tab, how = 'replace') {
    if (!cur) return;
    cur.tab = tab; cur.wait = false; stopSpeaking();
    document.querySelectorAll('#tabs [data-tab]').forEach(b => { const on = b.dataset.tab === tab; b.setAttribute('aria-selected', on); if ('x' in b.dataset) b.hidden = !on; b.tabIndex = on ? 0 : -1; if (on) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
    $('#pane').setAttribute('aria-labelledby', 'tab-' + tab);
    if (how === 'push') history.pushState({ topic: cur.set.title }, '', urlFor(tab)); else history.replaceState({ topic: cur.set.title }, '', urlFor(tab));
    const el = $('#pane'); el.className = 'pane'; void el.offsetWidth;
    (({ notes: paneNotes, cards: paneCards, quiz: paneQuiz, match: paneMatch, write: paneWrite, practice: panePractice, read: paneRead })[tab] || paneLater)(el);
  }
  $('#tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) setTab(b.dataset.tab); });
  $('#tabs').addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const bs = [...document.querySelectorAll('#tabs [data-tab]:not([hidden])')], i = bs.findIndex(b => b.dataset.tab === cur.tab), n = bs[(i + (e.key === 'ArrowRight' ? 1 : -1) + bs.length) % bs.length];
    setTab(n.dataset.tab); n.focus();
  });
  $('#s-meta').addEventListener('click', async e => {
    const a = e.target.closest('[data-act]'); if (!a) return;
    if (a.dataset.act === 'share') { shareSet(); return; }
    if (a.dataset.act === 'sources') { setTab('notes'); const h = $('#src-h'); h.scrollIntoView({ block: 'center', behavior: GS.calm() ? 'auto' : 'smooth' }); h.focus({ preventScroll: true }); return; }
    if (a.dataset.act === 'rename') { openMine(); $('#mine-title').focus(); $('#mine-title').select(); return; }
    if (a.dataset.act === 'fresh') study(cur.set.title, { title: cur.set.title, lang: cur.set.lang, fresh: true, tab: cur.tab, push: false });
    else if (a.dataset.act === 'new') goHome(true);
  });
  $('#s-others').addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (b) study(b.dataset.pick, { title: b.dataset.pick, lang: cur.set.lang }); });

  // ---------- ✏️ my cards: type them, or paste a list ----------
  const box = $('#mine-box');
  let changing = null;   // the card being changed
  let asked = false;     // whether "Done" already pointed out something that isn't a card yet
  function blankSet(title) { return { v: 1, own: true, query: '', lang: 'own', title, description: 'My own cards', image: '', url: '', made: Date.now(), others: [], notes: { summary: [], keyFacts: [], outline: [], timeline: [], glossary: [] }, terms: [], facts: [], sections: [], words: 0 }; }
  function openMine(fresh) {   // fresh: making a new set
    changing = null; asked = false; box.dataset.fresh = fresh ? '1' : '';
    const mine = !fresh && cur.set.lang === 'own';
    $('#mine-h').textContent = fresh ? 'Make your own set' : `My cards for ${cur.set.title}`;
    $('#mine-name').hidden = !fresh && !mine; $('#mine-title').value = mine ? cur.set.title : ''; $('#mine-list-text').value = ''; $('#mine-front').value = $('#mine-back').value = '';
    drawMine(); box.showModal(); (fresh ? $('#mine-title') : $('#mine-front')).focus();
  }
  function drawMine() {
    const list = box.dataset.fresh || !cur ? [] : cur.prog.own;
    $('#mine-cards').innerHTML = list.map(c => `<li><span><b>${esc(c.front)}</b> ${esc(c.back)}</span><button class="btn" data-change="${esc(c.id)}" aria-label="Change ${esc(c.front)}">✏️</button><button class="btn" data-del="${esc(c.id)}" aria-label="Delete ${esc(c.front)}">🗑</button></li>`).join('');
    $('#mine-add').textContent = changing ? 'Save' : 'Add';
    countList();
  }
  function countList() {
    const list = readList($('#mine-list-text').value), n = list.length, bad = list.skipped;
    $('#mine-n').textContent = !n && bad.length ? 'No cards found yet. Put a dash, a colon or a tab between the word and its meaning.'
      : !n ? '' : `${n} card${n === 1 ? '' : 's'} found${bad.length ? n >= 300 ? `. That's the most at once, so ${bad.length} more will wait` : `, but not in ${bad.length === 1 ? 'this line' : `${bad.length} lines, like this one`}: “${bad[0].slice(0, 60)}”. It needs a dash or a colon in the middle` : ''}`;
    $('#mine-save').disabled = !n && !box.dataset.fresh;
  }
  $('#mine-list-text').addEventListener('input', countList);
  function ready() {   // a new set is made as soon as the first card is
    if (!box.dataset.fresh) return true;
    let title = $('#mine-title').value.trim().slice(0, 60); if (!title) { $('#mine-title').focus(); GS.toast('Give your set a name first'); return false; }
    title = freeName(title);
    const set = blankSet(title); remember(set, ''); open(set, { push: true, tab: 'cards' });
    box.dataset.fresh = ''; $('#mine-title').value = title; $('#mine-h').textContent = `My cards for ${title}`; return true;
  }
  function freeName(title) { let name = title, n = 2; while (index().some(x => x.key === keyOf('own', name))) name = `${title} ${n++}`; return name; }   // ("French 2" if you already have a "French")
  function renameSet(name) {   // your own sets only
    const was = cur.key, title = String(name).trim().slice(0, 60); if (!title || title === cur.set.title) { $('#mine-title').value = cur.set.title; return; }
    const set = { ...cur.set, title: freeName(title) }, key = keyOf('own', set.title);
    if (!store.set('study-set:' + key, set) || !store.set('study-prog:' + key, { ...cur.prog, at: Date.now() })) { forget(key); GS.toast('Couldn\'t rename it: this browser\'s storage is full'); return; }
    store.set('study-index', index().map(x => x.key === was ? { ...x, key, title: set.title, qs: [set.title.toLowerCase()] } : x));
    if (planned().has(was)) store.set('study-plans', store.get('study-plans', []).map(p => (p && Array.isArray(p.keys) && p.keys.includes(was) ? { ...p, keys: p.keys.map(k => (k === was ? key : k)), log: {} } : p)));
    forget(was); cur.set = set; cur.key = key; document.title = `${set.title} · Study Buddy`;
    $('#s-title').textContent = $('#mine-title').value = set.title; $('#mine-h').textContent = `My cards for ${set.title}`;
    history.replaceState(history.state, '', urlFor(cur.tab)); GS.toast(`Renamed to “${set.title}”`);
  }
  $('#mine-title').addEventListener('change', () => { if (!box.dataset.fresh && cur && cur.set.lang === 'own') renameSet($('#mine-title').value); });
  $('#mine-title').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (box.dataset.fresh) $('#mine-front').focus(); else $('#mine-title').blur(); } });
  // Both of these give back false when something still needs you
  function addTyped() {
    const front = $('#mine-front').value.trim(), back = $('#mine-back').value.trim();
    if (!front || !back) { (front ? $('#mine-back') : $('#mine-front')).focus(); return false; }
    if (!ready()) return false;
    if (changing) { changing.front = front; changing.back = back; changing = null; } else cur.prog.own.push(newCard(front, back));
    refreshCards(); $('#mine-front').value = $('#mine-back').value = ''; drawMine(); return true;
  }
  function addPasted() {
    const list = readList($('#mine-list-text').value), n = list.length, left = list.skipped;
    if (!ready()) return false;
    if (n) { cur.prog.own.push(...list.map(c => newCard(c.front, c.back))); refreshCards(); $('#mine-list-text').value = left.join('\n'); drawMine(); GS.toast(`Added ${n} card${n === 1 ? '' : 's'}${left.length ? `. ${left.length} line${left.length === 1 ? ' is' : 's are'} still in the box` : ''}`, left.length ? 3200 : undefined); }
    return !left.length;
  }
  $('#mine-form').addEventListener('submit', e => { e.preventDefault(); if (addTyped()) { $('#mine-front').focus(); GS.sfx('pop'); } });
  $('#mine-save').addEventListener('click', addPasted);
  $('#mine-cards').addEventListener('click', e => {
    const c = e.target.closest('[data-change]'), d = e.target.closest('[data-del]'), own = cur.prog.own;
    if (c) { changing = own.find(x => x.id === c.dataset.change); $('#mine-front').value = changing.front; $('#mine-back').value = changing.back; drawMine(); $('#mine-front').focus(); }
    if (d) { const i = own.findIndex(x => x.id === d.dataset.del), gone = own.splice(i, 1)[0]; if (changing === gone) changing = null; refreshCards(); drawMine(); SiteJump.undo('Card deleted', () => { own.splice(i, 0, gone); refreshCards(); drawMine(); }); }
  });
  // Done also keeps whatever is still in the boxes, so nothing you typed is lost
  $('#mine-done').addEventListener('click', () => {
    const typed = $('#mine-front').value.trim() || $('#mine-back').value.trim(), pasted = $('#mine-list-text').value.trim();
    const all = !typed && !pasted ? !box.dataset.fresh || !$('#mine-title').value.trim() || ready() : (!typed || addTyped()) && (!pasted || addPasted());
    if (all || asked) { box.close(); return; }
    if (box.dataset.fresh) return;   // (it only needs a name, and says so)
    asked = true; if (typed && $('#mine-front').value + $('#mine-back').value) GS.toast('That card needs both sides. Press Done again to leave it out.', 3200);
    else { $('#mine-list-text').focus(); GS.toast('Some lines aren\'t cards yet. Fix them, or press Done again to leave them out.', 3600); }
  });
  box.addEventListener('cancel', () => {   // Esc: gone, but you can have it back
    const ids = ['#mine-title', '#mine-front', '#mine-back', '#mine-list-text'], was = ids.map(i => $(i).value), fresh = !!box.dataset.fresh, key = cur && cur.key;
    if (!was.slice(fresh ? 0 : 1).some(v => v.trim()) || changing) return;
    SiteJump.undo('Closed without adding what you typed', () => { if (!fresh && (!cur || cur.key !== key)) return; openMine(fresh); ids.forEach((id, i) => { $(id).value = was[i]; }); countList(); });
  });
  box.addEventListener('close', () => { if (cur && cur.tab === 'cards') paneCards($('#pane')); });
  $('#make-own').addEventListener('click', () => openMine(true));
  $('#due-go').addEventListener('click', startReview);

  // Sharing: the link opens the same topic, and carries your own cards with it
  function shareSet() {
    const own = (cur.set.text ? cur.cards : cur.prog.own).map(c => [c.front, c.back]), base = location.href.split(/[?#]/)[0] + urlFor('').replace(/#$/, '');
    let n = own.length, url = base;
    while (n && (url = `${base}#cards=${GS.pack(own.slice(0, n))}`).length > 7000) n--;
    if (!n) url = base;
    GS.copyLink(url, n ? `🔗 Link copied, with ${n < own.length ? `the first ${n} of ` : ''}${cur.set.text ? 'its' : 'your'} ${own.length === 1 ? 'card' : `${own.length} cards`} in it` : undefined);
  }
  function takeShared(key, title, lang, code) {   // cards from a link: only words, a sensible number of them, and none you already have
    let list = GS.unpack(code);
    list = (Array.isArray(list) ? list : []).filter(c => Array.isArray(c) && typeof c[0] === 'string' && typeof c[1] === 'string' && c[0].trim() && c[1].trim()).slice(0, 300).map(c => [c[0].trim().slice(0, 200), c[1].trim().slice(0, 400)]);
    if (lang === 'own' && !cached(key) && list.length) remember(blankSet(String(title).slice(0, 60)), '');
    const prog = progOf(key), have = new Set(prog.own.map(c => c.front + '\n' + c.back)), fresh = list.filter(c => !have.has(c.join('\n')));
    if (fresh.length) { prog.own.push(...fresh.map(c => newCard(c[0], c[1]))); store.set('study-prog:' + key, prog); setTimeout(() => GS.toast(`Added ${fresh.length} shared card${fresh.length === 1 ? '' : 's'}`, 2600), 500); }
    history.replaceState(null, '', location.pathname + location.search + '#cards');
  }

  // ---------- 📝 notes ----------
  function notesText() {
    const set = cur.set, n = set.notes, out = [set.title, set.description || ''], part = (h, l) => { if (l && l.length) out.push('', h, ...l); }, dots = l => (l || []).map(x => '• ' + say(x));
    part('SUMMARY', n.summary.length ? [n.summary.join(' ')] : []); part('GOALS', dots(set.goals)); part('MAIN IDEAS', dots(set.points)); part('KEY FACTS', dots(n.keyFacts)); part('AT A GLANCE', (set.table || []).map(r => `${r[0]}: ${r[1]}`));
    part('TIMELINE', n.timeline.map(t => `${t.year}: ${t.text}`)); part('KEY WORDS', n.glossary.map(t => `${t.term}: ${t.def}`)); part('FORMULAS', (set.forms || []).map(f => (f.name ? f.name + ': ' : '') + f.text));
    for (const o of n.outline) part(o.title.toUpperCase(), dots(o.points));
    part('WHERE THE WORD COMES FROM', set.origin ? [set.origin.t] : []); part('IN THEIR OWN WORDS', (set.quotes || []).map(x => `“${x.t}” (${x.from})`));
    part('MY NOTES', cur.prog.notes.trim() ? [cur.prog.notes.trim()] : []);
    part('SOURCES', sourcesOf(set).map(s => [s.name, s.title, s.by, s.lic, s.url].filter(Boolean).join(', ')));
    return out.join('\n');
  }
  // The blocks of the notes: [a name for it, what's in it]
  function blocks() {
    const set = cur.set, n = set.notes, out = [], add = (k, h) => { if (h) out.push([k, h]); }, L = k => (Array.isArray(set[k]) ? set[k] : []), item = x => `<li>${esc(say(x))}${from(set, x.s)}</li>`, away = 'target="_blank" rel="noopener"';
    add('sum', n.summary.length && `<h3>📝 Summary</h3><p>${esc(n.summary.join(' '))}${from(set, set.sumFrom)}</p>`);
    add('goals', L('goals').length && `<h3>🎯 Goals</h3><p class="muted">Tick what you can do already.</p><div class="goals">${L('goals').map(g => `<label><input type="checkbox" data-goal="${esc(g)}"><span>${esc(g)}</span></label>`).join('')}</div>`);
    add('points', L('points').length && `<h3>💡 Main ideas</h3><ul>${L('points').map(item).join('')}</ul>`);
    add('facts', n.keyFacts.length && `<h3>⭐ Key facts</h3><ul>${n.keyFacts.map(item).join('')}</ul>`);
    add('table', L('table').length && `<h3>🔢 At a glance</h3><dl class="glance">${L('table').map(r => `<div><dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd></div>`).join('')}</dl>`);
    add('time', n.timeline.length && `<h3>🗓️ Timeline</h3><ul class="tl">${n.timeline.map(t => `<li><b>${esc(t.year)}</b>${esc(t.text)}</li>`).join('')}</ul>`);
    add('words', n.glossary.length && `<h3>🏷️ Key words</h3><div class="gloss">${n.glossary.map(t => `<div><b>${esc(t.term)}</b><span>${esc(t.def)}</span></div>`).join('')}</div>`);
    add('forms', L('forms').length && `<h3>📐 Formulas</h3><dl class="glance">${L('forms').map(f => `<div>${f.name ? `<dt>${esc(f.name)}</dt>` : ''}<dd>${esc(f.text)}</dd></div>`).join('')}</dl>`);
    add('examples', L('examples').length && `<h3>✏️ Worked examples</h3>${L('examples').map(e => `<details><summary>${esc(e.title || e.q.slice(0, 90))}</summary><p>${esc(e.q)}</p><ol>${e.steps.map(t => `<li>${esc(t)}</li>`).join('')}</ol></details>`).join('')}`);
    n.outline.forEach(o => add('o:' + o.title, `<h3>${esc(o.title)}</h3><ul>${o.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>`));
    if (set.poem) { const l = set.poem.lines.map(x => (x.trim() ? `<div>${esc(x)}</div>` : '<br>')), most = 32; add('poem', `<h3>📝 ${esc(set.poem.title)}</h3><p class="muted">by ${esc(set.poem.by)}</p><div class="poem">${l.slice(0, most).join('')}</div>${l.length > most ? `<details><summary>Read the rest</summary><div class="poem">${l.slice(most).join('')}</div></details>` : ''}`); }
    add('quotes', L('quotes').length && `<h3>💬 In their own words</h3>${L('quotes').map(x => `<blockquote><p>“${esc(x.t)}”</p><small>${esc(x.from)}</small></blockquote>`).join('')}`);
    add('pics', L('pics').length && `<h3>🖼 Pictures</h3><div class="pics">${L('pics').filter(p => web(p.url)).map(p => `<a href="${web(p.link)}" ${away}><img src="${web(p.url)}" alt="" loading="lazy"><span>${esc(p.title)}</span></a>`).join('')}</div>`);
    add('origin', set.origin && `<h3>🔤 Where the word comes from</h3><p>${esc(set.origin.t)}</p>`);
    out.push(['mine', '']);
    if (cur.cards.length > 5) add('go', '<h3>🧠 Now make it stick</h3><p>Reading is a start. You remember things by asking yourself about them.</p><div class="row"><button class="btn primary" data-tab-to="learn">Learn the cards</button><button class="btn" data-tab-to="more">▦ More ways to study</button></div>');
    const list = sourcesOf(set), names = st => (set.tried || []).filter(t => t[1] === st && !list.some(x => x.place === t[0])).map(t => S.place(t[0]).name), none = names('none'), fail = names('fail'), old = !set.v || set.v < 2;
    add('src', `<h3 id="src-h" tabindex="-1">📚 Sources</h3><ul class="srcs">${list.map(x => `<li><span class="ic" aria-hidden="true">${S.place(x.place).ic}</span><span><b>${esc(x.name)}</b>${x.title ? `<br>${web(x.url) ? `<a href="${web(x.url)}" ${away}>${esc(x.title)} ↗</a>` : esc(x.title)}` : ''}<small>${[x.by && esc(x.by), web(x.licUrl) ? `<a href="${web(x.licUrl)}" ${away}>${esc(x.lic)}</a>` : esc(x.lic || ''), web(x.more) && `<a href="${web(x.more)}" ${away}>Read the whole book for free ↗</a>`].filter(Boolean).join(' · ')}</small></span></li>`).join('')}</ul>
      ${set.lang === 'own' && list.length < 2 ? '' : '<p class="muted small">Shortened and made into notes, cards and questions by this page.</p>'}${old && set.lang !== 'own' ? '<p class="small">This set is only from Wikipedia. Look it up again to add school textbooks and more.</p>' : ''}${none.length ? `<p class="muted small">Nothing about this in: ${esc(none.join(', '))}.</p>` : ''}${fail.length ? `<p class="muted small">Didn't answer: ${esc(fail.join(', '))}.</p>` : ''}
      <div class="row">${set.lang === 'own' ? '' : `<button class="btn" data-act="again">🔄 Look it up again</button><button class="btn" data-act="where">⚙ Choose the sources</button>`}<button class="btn" data-act="text">📄 Add my own text</button></div>`);
    if (set.lang !== 'own') add('more', `<h3>🔎 Go further</h3><div class="further">${S.further(set.title, set.kind).map(([name, url, line]) => `<a href="${web(url)}" ${away}><b>${esc(name)} ↗</b><small>${esc(line)}</small></a>`).join('')}</div>`);
    return out;
  }
  function block(k, h) {
    const x = document.createElement('section'); x.className = 'note'; x.dataset.b = k; x.was = h;
    if (k === 'mine') x.innerHTML = `<h3>✏️ My notes</h3><textarea class="mine" id="mine" placeholder="Write your own notes here. They're saved as you type." aria-label="My notes">${esc(cur.prog.notes)}</textarea>`; else fill(x, h);
    return x;
  }
  function fill(x, h) {
    x.was = h; x.innerHTML = h; x.querySelectorAll('[data-goal]').forEach(b => { b.checked = !!cur.prog.goals[b.dataset.goal]; });
    x.querySelectorAll('.pics img').forEach(i => { i.onerror = () => { const a = i.closest('a'), s = i.closest('section'); a.remove(); if (s && !s.querySelector('.pics a')) s.remove(); }; });
  }
  function paneNotes(el) {
    el.innerHTML = `<div class="tools"><button class="btn" data-act="speak">🔊 Read aloud</button><button class="btn" data-act="copy">📋 Copy</button><button class="btn" data-act="download">⬇️ Download</button><button class="btn" data-act="print">🖨️ Print</button></div>`;
    blocks().forEach(([k, h]) => el.append(block(k, h)));
    let t = 0;
    $('#mine', el).addEventListener('input', e => { cur.prog.notes = e.target.value; clearTimeout(t); t = setTimeout(saveProg, 400); });
    el.onchange = e => { const g = e.target.dataset.goal; if (g == null) return; if (e.target.checked) cur.prog.goals[g] = 1; else delete cur.prog.goals[g]; saveProg(); GS.sfx(e.target.checked ? 'pop' : 'click'); };
    el.onclick = async e => {
      const b = e.target.closest('[data-act]'); if (!b || cur.tab !== 'notes') return; const a = b.dataset.act;
      if (a === 'speak') speak(notesText().replace(/\nSOURCES\n[\s\S]*$/, ''), b);
      else if (a === 'copy') { try { await navigator.clipboard.writeText(notesText()); GS.toast('📋 Notes copied'); } catch (er) { GS.toast('Couldn\'t copy, sorry'); } }
      else if (a === 'download') { const l = document.createElement('a'); l.href = URL.createObjectURL(new Blob([notesText()], { type: 'text/plain' })); l.download = `${cur.set.title} - study notes.txt`; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(l.href), 3000); }
      else if (a === 'print') print();
      else if (a === 'again') study(cur.set.title, { title: cur.set.title, lang: cur.set.lang, fresh: true, push: false });
      else if (a === 'where') openWhere(b); else if (a === 'text') openText(true);
    };
  }
  // New things in open notes: only where you're not looking. What's in view waits until you scroll on
  function freshNotes() {
    const el = $('#pane'); if (!cur || cur.tab !== 'notes' || $('#set').hidden) return;
    const have = new Map([...el.querySelectorAll('[data-b]')].map(x => [x.dataset.b, x])), seen = x => { const r = x.getBoundingClientRect(); return r.bottom > 70 && r.top < innerHeight; };
    const hold = [...have.values()].find(seen), top = hold && hold.getBoundingClientRect().top; let last = $('.tools', el); cur.wait = false;
    for (const [k, h] of blocks()) {
      const x = have.get(k);
      if (x) { if (x.was !== h) { if (seen(x) && k !== 'src') cur.wait = true; else fill(x, h); } last = x; }
      else if (last.getBoundingClientRect().bottom > 0 && last.getBoundingClientRect().bottom < innerHeight - 30) cur.wait = true;
      else { const y = block(k, h); last.after(y); last = y; }
    }
    if (hold && hold.isConnected) { const d = hold.getBoundingClientRect().top - top; if (Math.abs(d) > 1) scrollBy(0, d); }
  }
  let calmT = 0; addEventListener('scroll', () => { if (!cur || !cur.wait) return; clearTimeout(calmT); calmT = setTimeout(freshNotes, 220); }, { passive: true });

  // read aloud (one sentence at a time, so long notes don't get cut off)
  let speakBtn = null;
  function stopSpeaking() { try { speechSynthesis.cancel(); } catch (e) {} if (speakBtn) { speakBtn.textContent = speakBtn.dataset.label || '🔊 Read aloud'; speakBtn = null; } }
  function speak(text, btn) {
    if (!('speechSynthesis' in window)) { GS.toast('Your browser can\'t read aloud, sorry'); return; }
    if (speakBtn === btn) { stopSpeaking(); return; }
    stopSpeaking();
    speakBtn = btn; btn.dataset.label = btn.dataset.label || btn.textContent; btn.textContent = '⏹ Stop';
    const parts = B.sentences(text.replace(/\n+/g, '. ').replace(/\.\s*\./g, '.')).filter(Boolean);
    parts.forEach((s, i) => {
      const u = new SpeechSynthesisUtterance(s.replace(/•/g, '')); u.lang = 'en'; u.rate = 0.98;
      if (i === parts.length - 1) u.onend = () => { if (speakBtn === btn) stopSpeaking(); };
      speechSynthesis.speak(u);
    });
  }

  // ---------- 🃏 flashcards ----------
  let FC = null;   // { list, pos, flipped }
  function deck() {
    const c = cur.cards;
    if (prefs.deck === 'top') return topTen();
    if (prefs.deck === 'mine') return c.filter(x => x.own);
    if (prefs.deck === 'terms') return c.filter(x => x.kind === 'term');
    if (prefs.deck === 'facts') return c.filter(x => x.kind === 'fact');
    if (prefs.deck === 'asks') return c.filter(x => x.kind === 'ask');
    if (prefs.deck === 'todo') return c.filter(x => !cur.prog.known[x.id]);
    return c;
  }
  function topTen() {   // the ten that matter most: the main key words and the strongest facts
    const w = cur.cards.filter(x => x.kind === 'term' && !x.own).slice(0, 6), f = cur.cards.filter(x => x.kind === 'fact').slice(0, 10 - w.length);
    return w.concat(f);
  }
  function paneCards(el, keep) {
    if (prefs.deck === 'mine' && !cur.prog.own.length || prefs.deck === 'top' && cur.cards.length < 16 || prefs.deck === 'asks' && !cur.cards.some(x => x.kind === 'ask')) prefs.deck = 'all';
    if (!keep || !FC) FC = { list: deck(), pos: 0, flipped: false };
    const todo = cur.cards.filter(x => !cur.prog.known[x.id]).length, known = knownCount(cur);
    const mineN = cur.prog.own.length, own = cur.set.lang === 'own' && !cur.set.text, asksN = cur.cards.filter(x => x.kind === 'ask').length, DECKS = own ? [['all', `All (${cur.cards.length})`], ['todo', `Not known yet (${todo})`]] : [['all', `All (${cur.cards.length})`], ...(cur.cards.length > 15 ? [['top', '⭐ Top 10']] : []), ...(mineN ? [['mine', `Mine (${mineN})`]] : []), ['terms', `Key words (${cur.cards.filter(x => x.kind === 'term').length})`], ['facts', `Facts (${cur.cards.filter(x => x.kind === 'fact').length})`], ...(asksN ? [['asks', `Questions (${asksN})`]] : []), ['todo', `Not known yet (${todo})`]];
    const c = FC.list[FC.pos];
    let card;
    if (!FC.list.length) card = !cur.cards.length ? '<div class="note" style="text-align:center"><p>No cards yet.</p><div class="row" style="justify-content:center;margin-top:10px"><button class="btn primary" data-act="add">＋ Add cards</button></div></div>' : `<div class="note" style="text-align:center"><p>${prefs.deck === 'todo' ? '🎉 You know every card in this set!' : 'No cards here.'}</p><div class="row" style="justify-content:center;margin-top:10px"><button class="btn primary" data-act="all">Study all of them again</button></div></div>`;
    else if (!c) card = `<div class="note" style="text-align:center"><h3>🎉 That's the whole pile!</h3><p>You know ${known} of the ${cur.cards.length} cards.</p><div class="row" style="justify-content:center;margin-top:12px">${todo ? `<button class="btn primary" data-act="todo">Study the ${todo} you don't know yet</button>` : ''}<button class="btn" data-act="again">Go through again</button></div></div>`;
    else {
      const swap = prefs.defsFirst && c.kind === 'term', front = swap ? c.back : c.front, back = swap ? c.front : c.back;
      const big = s => s.length < 60 ? 'big' : 'mid', sr = !c.own && srcOf(cur.set, c.s);
      card = `<div class="flip${FC.flipped ? ' turned' : ''}" id="flip" role="button" tabindex="0" aria-roledescription="flashcard">
        <div class="in"><div class="face front" aria-hidden="${FC.flipped}"><span class="tag">${c.kind === 'term' ? (swap ? 'What is it called?' : 'What is it?') : c.kind === 'ask' ? 'Question' : 'Fill the gap'}</span><div><div class="${big(front)}">${esc(front)}</div></div></div>
        <div class="face back" aria-hidden="${!FC.flipped}"><span class="tag">${cur.prog.known[c.id] ? '✓ You know this one' : 'Answer'}</span><div><div class="${big(back)}">${esc(back)}</div>${c.more ? `<small>${esc(c.more)}</small>` : ''}</div>${sr ? `<span class="src">${S.place(sr.place).ic} ${esc(sr.name)}</span>` : ''}</div></div></div>
        <div class="cardnav"><button class="btn" data-act="prev" aria-label="Back one">←</button><button class="btn bad" data-act="learn">✗ Still learning</button><button class="btn good" data-act="know">✓ I know it</button><button class="btn" data-act="next" aria-label="Next">→</button></div>
        <p class="count">Card ${FC.pos + 1} of ${FC.list.length}<span class="keys"> · <kbd>Space</kbd> turn · <kbd>←</kbd> <kbd>→</kbd> move · <kbd>1</kbd> still learning · <kbd>2</kbd> know it</span> · <button class="linkbtn" data-act="hide">${c.own ? 'Delete this card' : 'Hide this card'}</button></p>`;
    }
    el.innerHTML = `<div class="deckbar"><div class="seg" id="decks">${DECKS.map(([k, l]) => `<button data-deck="${k}" class="${prefs.deck === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <div class="row"><button class="btn" data-act="add">＋ ${mineN || own ? 'My cards' : 'Add my own'}</button><button class="btn" data-act="shuffle" aria-label="Shuffle">🔀<span class="long"> Shuffle</span></button><button class="btn" data-act="swap" aria-pressed="${prefs.defsFirst}">⇄ ${prefs.defsFirst ? 'Words first' : 'Meanings first'}</button></div></div>
      <div class="bar" style="margin:0 0 6px" title="Cards you know"><i style="width:${Math.round(100 * known / Math.max(1, cur.cards.length))}%"></i></div>
      <p class="count" style="margin:0 0 14px">${known} of ${cur.cards.length} known</p>${card}`;
    const flip = $('#flip', el);
    if (flip) { flip.addEventListener('click', turn); GS.onSwipe(flip, d => { if (d === 'left') mark(false); else if (d === 'right') mark(true); }); }
  }
  function hideCard() {
    const c = FC.list[FC.pos]; if (!c) return;
    const at = FC.pos, redo = () => { refreshCards(); FC.list = FC.list.filter(x => cur.cards.some(y => y.id === x.id)); FC.pos = Math.min(at, FC.list.length); FC.flipped = false; paneCards($('#pane'), true); };
    const own = c.own && cur.prog.own.find(x => x.id === c.id), i = own ? cur.prog.own.indexOf(own) : -1, key = cur.key;
    if (own) cur.prog.own.splice(i, 1); else cur.prog.hide[c.id] = 1;
    redo();
    SiteJump.undo(own ? 'Card deleted' : 'Card hidden', () => { if (!cur || cur.key !== key) return; if (own) cur.prog.own.splice(i, 0, own); else delete cur.prog.hide[c.id]; refreshCards(); FC.list.splice(Math.min(at, FC.list.length), 0, c); FC.pos = at; paneCards($('#pane'), true); });
  }
  function turn() { FC.flipped = !FC.flipped; { const c = FC.list[FC.pos], swap = prefs.defsFirst && c.kind === 'term'; GS.say(FC.flipped === swap ? c.front : c.back); } const f = $('#flip'); if (f) { f.classList.toggle('turned', FC.flipped); f.querySelector('.front').setAttribute('aria-hidden', FC.flipped); f.querySelector('.back').setAttribute('aria-hidden', !FC.flipped); } GS.sfx('click'); }
  function move(d) { FC.pos = Math.max(0, Math.min(FC.list.length, FC.pos + d)); FC.flipped = false; paneCards($('#pane'), true); }
  function mark(know) {
    const c = FC.list[FC.pos]; if (!c) return;
    plan(cur.prog, c.id, know);
    saveProg(); if (window.Goals) Goals.check(); GS.sfx(know ? 'pop' : 'place'); move(1);
  }
  document.addEventListener('click', e => {
    if (!cur || cur.tab !== 'cards') return;
    const d = e.target.closest('#pane [data-deck]'), a = e.target.closest('#pane [data-act]');
    if (d) { prefs.deck = d.dataset.deck; savePrefs(); paneCards($('#pane')); return; }
    if (!a) return;
    const act = a.dataset.act;
    if (act === 'add') { openMine(); return; }
    if (act === 'hide') { hideCard(); return; }
    if (act === 'prev') move(-1); else if (act === 'next') move(1); else if (act === 'know') mark(true); else if (act === 'learn') mark(false);
    else if (act === 'shuffle') { FC.list = shuffle(FC.list); FC.pos = 0; FC.flipped = false; paneCards($('#pane'), true); }
    else if (act === 'swap') { prefs.defsFirst = !prefs.defsFirst; savePrefs(); FC.flipped = false; paneCards($('#pane'), true); }
    else if (act === 'todo') { prefs.deck = 'todo'; savePrefs(); paneCards($('#pane')); }
    else if (act === 'all') { prefs.deck = 'all'; savePrefs(); paneCards($('#pane')); }
    else if (act === 'again') { FC.pos = 0; FC.flipped = false; paneCards($('#pane'), true); }
  });
  document.addEventListener('keydown', e => {
    if (!cur || $('#set').hidden || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) return;
    if (cur.tab === 'cards' && FC && FC.list[FC.pos]) {
      if (e.key === ' ' || (e.key === 'Enter' && document.activeElement.id === 'flip')) { e.preventDefault(); turn(); }
      else if (e.key === 'ArrowRight' && !e.target.closest('#tabs')) move(1); else if (e.key === 'ArrowLeft' && !e.target.closest('#tabs')) move(-1);
      else if (e.key === '1') mark(false); else if (e.key === '2') mark(true);
    } else if (cur.tab === 'quiz' && QZ && QZ.qs[QZ.i] && !QZ.done) {
      const q = QZ.qs[QZ.i];
      if (!QZ.answered && q.options && /^[1-6]$/.test(e.key) && q.options[+e.key - 1]) answerQuiz(q.options[+e.key - 1]);
      else if (QZ.answered && e.key === 'Enter') { e.preventDefault(); nextQuiz(); }
    }
  });

  // ---------- ❓ quiz ----------
  let QZ = null;   // { qs, i, score, wrong, answered, done }
  function paneQuiz(el) {
    if (QZ && QZ.key === cur.key && !QZ.done && QZ.qs.length) { drawQuiz(); return; }
    const kinds = [['mc', 'Multiple choice'], ['tf', 'True or false'], ['type', 'Type the answer']];
    el.innerHTML = `<div class="setup note">
      <h3>❓ Quiz yourself on ${esc(cur.set.title)}</h3>
      ${cur.prog.quizBest != null ? `<p class="muted">Your best: <b>${cur.prog.quizBest}%</b></p>` : ''}
      <div><div class="lbl">How many questions?</div><div class="seg" id="qn">${[5, 10, 15, 20].map(n => `<button data-n="${n}" class="${prefs.quizN === n ? 'on' : ''}">${n}</button>`).join('')}</div></div>
      <div><div class="lbl">Kinds of question</div><div class="seg" id="qk">${kinds.map(([k, l]) => `<button data-k="${k}" class="${prefs.kinds.includes(k) ? 'on' : ''}" aria-pressed="${prefs.kinds.includes(k)}">${l}</button>`).join('')}</div></div>
      <div><button class="btn primary" id="qstart">Start the quiz →</button></div></div>`;
    $('#qn', el).addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (!b) return; prefs.quizN = +b.dataset.n; savePrefs(); paneQuiz(el); });
    $('#qk', el).addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k; prefs.kinds = prefs.kinds.includes(k) ? (prefs.kinds.length > 1 ? prefs.kinds.filter(x => x !== k) : prefs.kinds) : [...prefs.kinds, k]; savePrefs(); paneQuiz(el); });
    $('#qstart', el).addEventListener('click', () => startQuiz(B.quiz(liveSet(), { n: prefs.quizN, kinds: prefs.kinds, seed: Date.now() })));
  }
  function startQuiz(qs, again) {   // again: only the ones you got wrong, which doesn't count for your best score
    if (!qs.length) { GS.toast(cur.set.lang === 'own' ? 'Add at least 4 cards to make a quiz' : 'Not enough here to make a quiz, sorry', 2600); return; }
    QZ = { key: cur.key, qs, i: 0, score: 0, wrong: [], answered: false, done: false, again: !!again };
    drawQuiz();
  }
  function drawQuiz() {
    const el = $('#pane'), q = QZ.qs[QZ.i];
    if (!q) return endQuiz();
    el.innerHTML = `<div class="qbox"><div class="qtop"><span>Question ${QZ.i + 1} of ${QZ.qs.length}</span><span>✓ ${QZ.score} right</span></div>
      <div class="bar" style="margin-bottom:16px"><i style="width:${100 * QZ.i / QZ.qs.length}%;background:var(--accent)"></i></div>
      <div class="prompt${q.prompt.length > 130 ? ' long' : ''}">${esc(q.prompt)}</div>${q.quote ? `<div class="quote">${esc(q.quote).replace('_____', '<b>_____</b>')}</div>` : ''}
      ${q.kind === 'type' ? `<form class="typein" id="qform"><input id="qin" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Type your answer" aria-label="Your answer"><button class="btn primary">Check</button><button type="button" class="btn" id="qskip">I don't know</button></form>`
        : `<div class="answers" role="group" aria-label="Answers">${q.options.map((o, i) => `<button data-o="${i}"><kbd>${i + 1}</kbd><span>${esc(o)}</span></button>`).join('')}</div>`}
      <div id="qfb" aria-live="polite"></div></div>`;
    if (q.kind === 'type') { $('#qform').addEventListener('submit', e => { e.preventDefault(); if (QZ.answered) nextQuiz(); else if ($('#qin').value.trim()) answerQuiz($('#qin').value); else $('#qin').focus(); }); $('#qskip').addEventListener('click', () => { if (!QZ.answered) answerQuiz(''); }); $('#qin').focus(); }
    else { $('.answers', el).addEventListener('click', e => { const b = e.target.closest('[data-o]'); if (b && !QZ.answered) answerQuiz(q.options[+b.dataset.o]); }); }
  }
  function answerQuiz(given) {
    const q = QZ.qs[QZ.i], right = q.kind === 'type' ? B.check(given, q.answer) : given === q.answer;
    QZ.answered = true; const sr = q.s && sourcesOf(cur.set).length > 1 && srcOf(cur.set, q.s);
    if (right) QZ.score++; else QZ.wrong.push({ ...q, given: given || '(skipped)' });
    GS.sfx(right ? 'pop' : 'error');
    if (q.kind === 'type') { const i = $('#qin'); i.classList.add(right ? 'right' : 'wrong'); i.readOnly = true; $('#qskip').hidden = true; }
    else document.querySelectorAll('.answers [data-o]').forEach(b => { const o = q.options[+b.dataset.o]; b.disabled = true; if (o === q.answer) b.classList.add('right'); else if (o === given) b.classList.add('wrong'); });
    $('#qfb').innerHTML = `<div class="feedback ${right ? 'right' : 'wrong'}">${right ? '✅ Right!' : `${given ? '❌ Not quite.' : '💡'} The answer is <b>${esc(q.answer)}</b>.`}${q.explain ? `<br><small class="muted">${esc(q.explain)}</small>` : ''}${sr ? `<br><small class="muted">${S.place(sr.place).ic} From ${esc(sr.name)}</small>` : ''}</div>
      <div class="next"><button class="btn primary" id="qnext">${QZ.i + 1 < QZ.qs.length ? 'Next →' : 'See my score'}</button></div>`;
    const nb = $('#qnext'); nb.addEventListener('click', nextQuiz); if (q.kind !== 'type') nb.focus();
  }
  function nextQuiz() { QZ.i++; QZ.answered = false; drawQuiz(); }
  function endQuiz() {
    QZ.done = true;
    const pct = Math.round(100 * QZ.score / QZ.qs.length), first = cur.prog.quizBest == null, better = !QZ.again && (first || pct > cur.prog.quizBest);
    if (better) { cur.prog.quizBest = pct; saveProg(); }
    GS.sfx(pct >= 60 ? 'win' : 'lose'); if (pct >= 80 && better) GS.confetti();
    const msg = pct === 100 ? 'Perfect! 🏆' : pct >= 80 ? 'Great job! 🌟' : pct >= 60 ? 'Nice work! 👍' : pct >= 40 ? 'Getting there! 💪' : 'Keep practising! 📚';
    $('#pane').innerHTML = `<div class="result note"><div class="muted">${esc(msg)}</div><div class="score">${QZ.score} / ${QZ.qs.length}</div><div class="muted">${pct}%${better && !first ? ' · <span class="new-best">New best!</span>' : !first ? ` · best ${cur.prog.quizBest}%` : ''}</div>
      <div class="row" style="justify-content:center;margin-top:14px">${QZ.wrong.length ? `<button class="btn primary" id="qretry">🔁 Try the ${QZ.wrong.length} I got wrong</button>` : ''}<button class="btn${QZ.wrong.length ? '' : ' primary'}" id="qnew">New quiz</button></div>
      ${QZ.wrong.length ? `<div class="review"><h3 style="margin-top:8px">To go over</h3>${QZ.wrong.map(w => `<div>${w.quote ? esc(w.quote) : esc(w.prompt)}<small>You said: ${esc(w.given)} · Answer: <b>${esc(w.answer)}</b></small></div>`).join('')}</div>` : ''}</div>`;
    const retry = $('#qretry'); if (retry) retry.addEventListener('click', () => startQuiz(shuffle(QZ.wrong.map(({ given, ...q }) => ({ ...q, options: q.options && (q.keep ? q.options : shuffle(q.options)) }))), true));
    $('#qnew').addEventListener('click', () => { QZ = null; paneQuiz($('#pane')); });
  }

  // ---------- 🎯 match ----------
  let MT = null;
  function paneMatch(el) {
    const pairs = liveSet().terms.filter(t => t.def.length <= 120);
    if (pairs.length < 3) { el.innerHTML = '<div class="note"><p>There aren\'t enough key words for a matching game yet. It needs at least 3.</p></div>'; return; }
    const pick = shuffle(pairs).slice(0, Math.min(6, pairs.length));
    MT = { left: shuffle(pick), right: shuffle(pick), sel: null, done: 0, miss: 0, t0: 0, n: pick.length };
    el.innerHTML = `<div class="qtop" style="max-width:760px;margin:0 auto 10px"><span>Match each word to what it means</span><span id="mtime">⏱ 0.0 s</span></div>
      <div class="match"><div class="col">${MT.left.map((t, i) => `<button data-side="l" data-i="${i}">${esc(t.term)}</button>`).join('')}</div>
      <div class="col">${MT.right.map((t, i) => `<button data-side="r" data-i="${i}">${esc(t.masked)}</button>`).join('')}</div></div>
      <p class="count">${cur.prog.matchBest ? `Your best: ${cur.prog.matchBest.toFixed(1)} s` : 'Tap a word, then what it means.'}</p>`;
    $('.match', el).addEventListener('click', e => {
      const b = e.target.closest('[data-side]'); if (!b || b.classList.contains('done')) return;
      if (!MT.t0) { MT.t0 = performance.now(); tickMatch(); }
      const prev = MT.sel;
      if (!prev || prev.dataset.side === b.dataset.side) { if (prev) prev.classList.remove('sel'); MT.sel = b; b.classList.add('sel'); return; }
      const l = prev.dataset.side === 'l' ? prev : b, r = l === prev ? b : prev;
      if (MT.left[+l.dataset.i] === MT.right[+r.dataset.i]) { l.classList.add('done'); r.classList.add('done'); MT.done++; GS.sfx('pop'); if (MT.done === MT.n) endMatch(); }
      else { MT.miss++; [l, r].forEach(x => { x.classList.remove('shake'); void x.offsetWidth; x.classList.add('shake'); }); GS.sfx('error'); }
      prev.classList.remove('sel'); MT.sel = null;
    });
  }
  function tickMatch() { if (!MT || !MT.t0 || MT.end || cur.tab !== 'match') return; const t = $('#mtime'); if (t) t.textContent = `⏱ ${((performance.now() - MT.t0) / 1000).toFixed(1)} s`; requestAnimationFrame(tickMatch); }
  function endMatch() {
    MT.end = performance.now(); const s = (MT.end - MT.t0) / 1000 + MT.miss * 2, better = !cur.prog.matchBest || s < cur.prog.matchBest;
    if (better) { cur.prog.matchBest = +s.toFixed(1); saveProg(); GS.confetti(); }
    GS.sfx('win');
    $('#pane').innerHTML = `<div class="result note"><div class="muted">All matched! 🎯</div><div class="score">${s.toFixed(1)} s</div><div class="muted">${MT.miss ? `(${MT.miss} wrong ${MT.miss === 1 ? 'try' : 'tries'} added ${MT.miss * 2} s)` : 'No mistakes!'}${better ? ' · <span class="new-best">New best!</span>' : ` · best ${cur.prog.matchBest} s`}</div>
      <div class="row" style="justify-content:center;margin-top:12px"><button class="btn primary" id="magain">Play again</button></div></div>`;
    $('#magain').focus({ preventScroll: true });
    $('#magain').addEventListener('click', () => paneMatch($('#pane')));
  }

  // ---------- ✍️ write: type the answers ----------
  let WR = null;
  function paneWrite(el) {
    if (!WR || WR.key !== cur.key || WR.done) WR = { key: cur.key, list: shuffle(cur.cards).filter(c => c.kind !== 'ask').filter(c => c.kind === 'fact' || c.front.split(' ').length <= 4).slice(0, 12), i: 0, right: 0, wrong: [], done: false, answered: false, again: false };
    const c = WR.list[WR.i];
    if (!c) return endWrite(el);
    const isTerm = c.kind === 'term', prompt = isTerm ? c.back : c.front, answer = isTerm ? c.front : c.back;
    el.innerHTML = `<div class="qbox"><div class="qtop"><span>${WR.i + 1} of ${WR.list.length}</span><span>✓ ${WR.right} right</span></div>
      <div class="prompt">${isTerm ? 'What is this called?' : 'Fill in the blank'}</div><div class="quote">${esc(prompt).replace('_____', '<b>_____</b>')}</div>
      <form class="typein" id="wform"><input id="win" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Type it" aria-label="Your answer"><button class="btn primary">Check</button><button type="button" class="btn" id="wskip">I don't know</button></form>
      <div id="wfb" aria-live="polite"></div><p class="count">Small spelling mistakes are fine.</p></div>`;
    $('#win').focus();
    let skip = false;
    $('#wskip').addEventListener('click', () => { skip = true; $('#wform').requestSubmit(); });
    $('#wform').addEventListener('submit', e => {
      e.preventDefault();
      if (WR.answered) { WR.i++; WR.answered = false; paneWrite(el); return; }
      const v = $('#win').value; if (!v.trim() && !skip) { $('#win').focus(); return; }
      const ok = !skip && B.check(v, answer); $('#wskip').hidden = true; WR.answered = true; $('#win').readOnly = true; $('#win').classList.add(ok ? 'right' : 'wrong');
      if (ok) WR.right++; else WR.wrong.push({ prompt, answer, given: v || '(skipped)', card: c });
      GS.sfx(ok ? 'pop' : 'error');
      $('#wfb').innerHTML = `<div class="feedback ${ok ? 'right' : 'wrong'}">${ok ? `✅ Right! <b>${esc(answer)}</b>` : `❌ It's <b>${esc(answer)}</b>.`}${c.more ? `<br><small class="muted">${esc(c.more)}</small>` : ''}</div>
        <div class="next">${ok || skip ? '' : '<button type="button" class="btn" id="wmine">I was right</button>'}<button type="button" class="btn primary" id="wnext">Next → <kbd>Enter</kbd></button></div>`;
      $('#wnext').addEventListener('click', () => { WR.i++; WR.answered = false; paneWrite(el); });
      const mine = $('#wmine'); if (mine) mine.addEventListener('click', () => { WR.right++; WR.wrong.pop(); WR.i++; WR.answered = false; paneWrite(el); });
    });
  }
  function endWrite(el) {
    WR.done = true; const n = WR.list.length, pct = n ? Math.round(100 * WR.right / n) : 0, first = cur.prog.writeBest == null, better = !WR.again && (first || pct > cur.prog.writeBest);
    if (better && n) { cur.prog.writeBest = pct; saveProg(); }
    GS.sfx(pct >= 60 ? 'win' : 'lose');
    el.innerHTML = `<div class="result note"><div class="score">${WR.right} / ${n}</div><div class="muted">${pct}%${better || cur.prog.writeBest == null ? '' : ` · best ${cur.prog.writeBest}%`}</div>
      <div class="row" style="justify-content:center;margin-top:12px">${WR.wrong.length ? `<button class="btn primary" id="wretry">🔁 Try the ${WR.wrong.length === 1 ? 'one' : WR.wrong.length} I got wrong</button>` : ''}<button class="btn${WR.wrong.length ? '' : ' primary'}" id="wagain">Go again</button></div>
      ${WR.wrong.length ? `<div class="review"><h3 style="margin-top:8px">To go over</h3>${WR.wrong.map(w => `<div>${esc(w.prompt)}<small>You wrote: ${esc(w.given)} · Answer: <b>${esc(w.answer)}</b></small></div>`).join('')}</div>` : ''}</div>`;
    $('#wagain').addEventListener('click', () => { WR = null; paneWrite(el); });
    const retry = $('#wretry'); if (retry) retry.addEventListener('click', () => { WR = { key: cur.key, list: shuffle(WR.wrong.map(w => w.card)), i: 0, right: 0, wrong: [], done: false, answered: false, again: true }; paneWrite(el); });
  }

  // ---------- 🧮 math practice ----------
  let PR = null;
  function panePractice(el) {
    const ids = cur.math || [];
    if (!PR || !ids.includes(PR.skill)) PR = { skill: ids[0], q: null };
    const st = cur.prog.practice, LV = [[1, 'Easy'], [2, 'Medium'], [3, 'Hard']];
    if (!PR.q) PR.q = P.make(PR.skill, prefs.level);
    const q = PR.q, chips = () => [['Right', `${st.right}/${st.tries}`], ['Streak', st.streak], ['Best', st.best]].map(([l, v]) => `<div class="chip"><small>${l}</small><b>${v}</b></div>`).join('');
    el.innerHTML = `<div class="qbox">
      ${ids.length > 1 ? `<div class="seg" id="pskill" style="margin-bottom:10px">${ids.map(id => { const s = P.SKILLS.find(x => x.id === id); return `<button data-s="${id}" class="${id === PR.skill ? 'on' : ''}">${s.emoji} ${esc(s.name)}</button>`; }).join('')}</div>` : ''}
      <div class="deckbar"><div class="seg" id="plevel">${LV.map(([v, l]) => `<button data-l="${v}" class="${prefs.level === v ? 'on' : ''}">${l}</button>`).join('')}</div>
      <div class="hud" id="phud">${chips()}</div></div>
      <div class="prompt" style="font-size:27px;margin-top:10px">${esc(q.q)}</div>
      <form class="typein" id="pform"><input id="pin" inputmode="text" autocomplete="off" placeholder="Your answer" aria-label="Your answer"><button class="btn primary">Check</button></form>
      <div id="pfb" aria-live="polite"></div>
      <div class="next"><button type="button" class="btn" id="psteps">💡 How to solve it</button><button type="button" class="btn" id="pskip">New question →</button></div>
      <div id="pstepsbox"></div></div>`;
    const showSteps = () => { $('#pstepsbox').innerHTML = `<div class="steps-box"><b>How to solve it</b><ol>${q.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>`; };
    $('#pin').focus();
    $('#pform').addEventListener('submit', e => {
      e.preventDefault();
      if (PR.answered) { PR.q = null; PR.answered = false; panePractice(el); return; }
      const v = $('#pin').value; if (!v.trim()) return;
      const ok = q.check(v); PR.answered = true; $('#pin').readOnly = true; $('#pin').classList.add(ok ? 'right' : 'wrong');
      st.tries++; if (ok) { st.right++; st.streak++; st.best = Math.max(st.best, st.streak); } else st.streak = 0;
      saveProg(); $('#phud').innerHTML = chips(); $('#pskip').textContent = 'Next →'; GS.sfx(ok ? 'pop' : 'error'); if (ok && st.streak > 0 && st.streak % 10 === 0) GS.confetti();
      $('#pfb').innerHTML = `<div class="feedback ${ok ? 'right' : 'wrong'}">${ok ? `✅ Right!${st.streak >= 3 ? ` 🔥 ${st.streak} in a row` : ''}` : `❌ The answer is <b>${esc(q.a)}</b>.`} <span class="muted keys">Press <kbd>Enter</kbd> for the next one.</span></div>`;
      if (!ok) showSteps();
    });
    $('#psteps').addEventListener('click', showSteps);
    $('#pskip').addEventListener('click', () => { PR.q = null; PR.answered = false; panePractice(el); });
    const sk = $('#pskill', el); if (sk) sk.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) { PR = { skill: b.dataset.s, q: null }; panePractice(el); } });
    $('#plevel', el).addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (b) { prefs.level = +b.dataset.l; savePrefs(); PR.q = null; PR.answered = false; panePractice(el); } });
  }

  // ---------- 📖 read the texts themselves ----------
  function paneRead(el) {
    const set = cur.set, wiki = (set.sections || []).length ? [{ title: set.title, s: 'wiki', secs: set.sections }] : [], mine = (set.reads || []).filter(r => /^own/.test(r.s)), list = mine.concat(wiki, (set.reads || []).filter(r => !/^own/.test(r.s)));
    const at = cur.read = Math.max(0, Math.min(cur.read || 0, list.length - 1)), r = list[at]; if (!r) { el.innerHTML = '<div class="note"><p>There\'s no text to read in this set.</p></div>'; return; }
    const s = srcOf(set, r.s) || {}, secs = r.secs, words = secs.reduce((n, x) => n + x.text.split(' ').length, 0);
    el.innerHTML = `${list.length > 1 ? `<div class="texts" role="group" aria-label="What to read">${list.map((x, i) => { const z = srcOf(set, x.s) || {}; return `<button data-r="${i}" aria-pressed="${i === at}"><span aria-hidden="true">${S.place(z.place).ic}</span><span>${esc(x.title)}<small>${esc(z.name || '')}</small></span></button>`; }).join('')}</div>` : ''}
      <div class="tools">${web(s.url) ? `<a class="btn" href="${web(s.url)}" target="_blank" rel="noopener">Open it on ${esc(s.place === 'book' ? 'openstax.org' : s.name)} ↗</a>` : ''}</div><p class="muted small">${[s.by && `By ${esc(s.by)}`, s.place === 'book' ? 'free at openstax.org' : '', esc(s.lic || ''), `${Math.max(1, Math.round(words / 200))} min to read`].filter(Boolean).join(' · ')}</p><div class="read">${secs.map((x, i) => `
      ${i ? `<${x.level > 1 ? 'h4' : 'h3'}>${esc(x.title)} <button class="linkbtn" data-say="${i}" aria-label="Read ${esc(x.title)} aloud">🔊</button></${x.level > 1 ? 'h4' : 'h3'}>` : `<p class="muted"><button class="linkbtn" data-say="0">🔊 Read aloud</button></p>`}
      ${x.text.split('\n').map(p => `<p>${esc(p)}</p>`).join('')}`).join('')}</div>`;
    el.querySelector('.read').addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (b) speak(secs[+b.dataset.say].text, b); });
    const t = $('.texts', el); if (t) t.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (!b) return; cur.read = +b.dataset.r; stopSpeaking(); paneRead(el); $(`[data-r="${cur.read}"]`, el).focus({ preventScroll: true }); });
  }

  // ---------- ⚙ which places it asks ----------
  const wbox = $('#where-box'); let wasOff = '';
  function openWhere() { wasOff = prefs.off.slice().sort().join(); drawWhere(); wbox.showModal(); }
  function drawWhere() { $('#where-list').innerHTML = S.PLACES.map(p => `<label class="toggle"><span class="ic" aria-hidden="true">${p.ic}</span><span class="txt"><b>${esc(p.name)}</b><small>${esc(p.line)}</small></span><input type="checkbox" data-place="${p.id}"${prefs.off.includes(p.id) ? '' : ' checked'}></label>`).join(''); drawAsks(); }
  function drawAsks() { const on = S.PLACES.filter(p => !prefs.off.includes(p.id)), n = on.length - 2; $('#asks').textContent = `Looks in ${on.slice(0, 2).map(p => (p.id === 'book' ? 'school textbooks' : p.name)).join(n > 0 ? ', ' : ' and ')}${n > 0 ? ` and ${n} more place${n === 1 ? '' : 's'}` : ''}.`; }
  $('#where-list').addEventListener('change', e => {
    const id = e.target.dataset.place, off = new Set(prefs.off); if (e.target.checked) off.delete(id); else off.add(id);
    if (off.has('wiki') && off.has('book')) { e.target.checked = true; GS.toast('Wikipedia or the textbooks has to stay on', 2600); return; }   // (the others only add to these)
    prefs.off = [...off]; savePrefs(); drawAsks();
  });
  $('#where-all').addEventListener('click', () => { prefs.off = []; savePrefs(); drawWhere(); });
  $('#where-done').addEventListener('click', () => wbox.close());
  wbox.addEventListener('close', () => { if (cur && !$('#set').hidden && cur.set.lang !== 'own' && prefs.off.slice().sort().join() !== wasOff) study(cur.set.title, { title: cur.set.title, lang: cur.set.lang, fresh: true, tab: cur.tab, push: false }); });
  $('#where').addEventListener('click', openWhere); drawAsks();

  // ---------- 📄 your own text or file ----------
  const tbox = $('#text-box'), tin = $('#text-in');
  function openText(add) {   // add: goes into the open set
    tbox.dataset.add = add ? '1' : ''; $('#text-h').textContent = add ? `Add your own text to ${cur.set.title}` : 'Use your own text';
    $('#text-name').hidden = $('#text-net').hidden = !!add; $('#text-make').textContent = add ? 'Add it' : 'Make my set'; countText(); tbox.showModal();
  }
  function countText(problem) {
    const v = tin.value.trim(), n = v ? v.split(/\s+/).length : 0, el = $('#text-n'); el.classList.toggle('oops', !!problem);
    el.textContent = problem || (!n ? '' : `${n.toLocaleString('en-US')} word${n === 1 ? '' : 's'}. ${n < 40 ? 'A bit more makes better questions.' : 'That\'s enough for a set.'}`);
  }
  tin.addEventListener('input', () => countText());
  async function openFiles(files) {
    for (const f of [...files].slice(0, 12)) {
      $('#text-n').classList.remove('oops'); $('#text-n').textContent = `Opening ${f.name}…`;
      try {
        const r = await (await fileReader()).read(f, (i, n) => { $('#text-n').textContent = `Reading page ${i} of ${n}…`; });
        tin.value = (tin.value.trim() ? tin.value.trim() + '\n\n' : '') + r.text; if (!$('#text-title').value.trim()) $('#text-title').value = r.title; countText();
      } catch (e) { countText(e.sorry ? e.message : `I couldn't read ${f.name}. You can still open it, copy the text and paste it here.`); return; }
    }
  }
  $('#text-file').addEventListener('change', e => { openFiles(e.target.files); e.target.value = ''; });
  $('#text-open').addEventListener('click', () => $('#text-file').click());
  addEventListener('dragover', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
  addEventListener('drop', e => { if (!e.dataTransfer || !e.dataTransfer.files.length) return; e.preventDefault(); const files = [...e.dataTransfer.files]; if (!tbox.open) { if (document.querySelector('dialog[open]')) return; openText(false); } openFiles(files); });
  $('#text-make').addEventListener('click', () => {
    const raw = tin.value.trim(), add = !!tbox.dataset.add; if (raw.length < 60) { tin.focus(); countText('Paste your text first: a few sentences, or lines like “word: meaning”.'); return; }
    const firstLine = (raw.split('\n').find(l => l.trim()) || '').replace(/^[=#\s]+|[=:\s]+$/g, ''), name = $('#text-title').value.trim().slice(0, 60) || (firstLine.length < 50 ? firstLine : 'My text');
    const n = add ? sourcesOf(cur.set).filter(x => x.place === 'own').length : 0, piece = S.fromText(name, raw, add ? (firstLine.length < 50 ? firstLine : `My text${n ? ' ' + (n + 1) : ''}`) : name, n ? 'own' + (n + 1) : 'own');
    if (piece.terms.length + piece.facts.length < 2) { countText('I couldn\'t find enough to ask about in it. Whole sentences work best, or lines like “word: meaning”.'); return; }
    if (add) { const was = cur.cards.length; if (!cur.set.v || cur.set.v < 2) cur.set = S.modern(cur.set); S.grow(cur.set, piece, true); later(cur.set); QZ = null; WR = null; setTab('notes'); GS.toast(`Added: ${cur.cards.length - was} more cards`, 2600); }
    else {
      const as = { lang: 'own', title: freeName(name), own: true, text: true, description: 'From my own text' };
      if ($('#text-online').checked) study(name, { text: [piece], as }); else { const set = S.compose(as, [piece]); if (!saveSet(keyOf('own', as.title), set)) { countText('This browser\'s storage is full. Remove an old set first.'); return; } remember(set, ''); open(set, { push: true }); }
    }
    tin.value = $('#text-title').value = ''; tbox.close();
  });
  $('#text-close').addEventListener('click', () => tbox.close());
  $('#use-text').addEventListener('click', () => openText(false));

  // ---------- more ways to study: their files come along when somebody opens one ----------
  const FILES = { learn: ['coach', 'modes'], test: ['coach', 'modes', 'exam'], dump: ['coach', 'modes', 'exam'], tower: ['coach', 'tower'], plan: ['coach', 'modes', 'planner'], map: ['extra'], listen: ['extra'], take: ['extra'], more: ['extra'] };
  const got = {}, HERE = (document.currentScript || {}).src || location.href;
  const need = f => got[f] || (got[f] = new Promise((yes, no) => {
    const css = /css$/.test(f), x = document.createElement(css ? 'link' : 'script'); x.onload = () => yes(); x.onerror = () => { delete got[f]; x.remove(); no(new Error(f)); };
    if (css) { x.rel = 'stylesheet'; x.href = new URL(f, HERE).href; } else x.src = new URL(f + '.js', HERE).href; document.head.appendChild(x);
  }));
  const way = async id => { const css = need('modes.css'); for (const f of FILES[id]) await need(f); await css; return window.StudyModes[id]; };
  function paneLater(el) {
    const id = cur.tab, key = cur.key; el.innerHTML = '';
    way(id).then(f => { if (cur && cur.key === key && cur.tab === id) f(el, { key, items: kit.items([key]) }); })
      .catch(e => { console.error(e); if (cur && cur.tab === id) el.innerHTML = `<div class="note"><p>That part didn't come through. Are you online?</p><div class="row"><button class="btn primary" data-tab-to="${id}">Try again</button></div></div>`; });
  }
  document.addEventListener('click', e => { const b = e.target.closest('#pane [data-tab-to]'); if (b && cur) { setTab(b.dataset.tabTo); scrollTo({ top: 0 }); } });
  // screens that aren't about one set: the plan for a test, a duel somebody sent you
  function side(id, o) { cur = null; show('side'); scrollTo(0, 0); const el = $('#side'); el.innerHTML = ''; return way(id).then(f => { if (!el.hidden) f(el, o || {}); }, () => message('<p>That part didn\'t come through. Are you online?</p>')); }
  function drawPlans() { const el = $('#plans'), any = store.get('study-plans', []); el.innerHTML = ''; if (Array.isArray(any) && any.length) way('plan').then(() => { if (!$('#home').hidden) window.StudyModes.banner(el); }).catch(e => console.error(e)); else if (index().length) el.innerHTML = '<button class="btn" data-plan="new">📅 Got a test soon? Make a plan</button>'; }
  $('#plans').addEventListener('click', e => { const b = e.target.closest('[data-plan]'); if (b) { history.pushState({}, '', location.pathname + '#plan'); side('plan', { id: b.dataset.plan, go: 'go' in b.dataset }); } });

  // The toolbox for those files. An "item" is a card with its set: { key, set, card, name }
  const progs = new Map();
  const kit = {
    $, esc, web, store, prefs, savePrefs, shuffle, index, cached, sourcesOf, setTab, goHome, openKey, openMine, side, show, S, TABS, need, get cur() { return cur; }, day: dayNow,
    prog: key => (cur && cur.key === key ? cur.prog : progs.get(key) || progs.set(key, progOf(key)).get(key)),
    save: key => { if (cur && cur.key === key) saveProg(); else store.set('study-prog:' + key, { ...kit.prog(key), at: Date.now() }); },
    items: keys => keys.flatMap(key => { const set = cur && cur.key === key ? cur.set : cached(key); if (!set) return []; const prog = kit.prog(key), live = liveOf(set, prog); return cardsOf(set, prog).map(card => ({ key, set: live, card, name: set.title })); }),
    source: (key, s) => { const set = cur && cur.key === key ? cur.set : cached(key), x = set && sourcesOf(set).length > 1 && srcOf(set, s); return x ? { ic: S.place(x.place).ic, name: x.name } : null; },
    // something to print that isn't the page: the page itself stays out of it
    sheet: html => { const x = document.createElement('div'); x.id = 'sheet'; x.innerHTML = html; document.body.append(x); document.body.classList.add('sheet'); const end = () => { x.remove(); document.body.classList.remove('sheet'); removeEventListener('afterprint', end); }; addEventListener('afterprint', end); setTimeout(() => print(), 60); },
    file: (name, text, type) => { const l = document.createElement('a'); l.href = URL.createObjectURL(new Blob([text], { type: type || 'text/plain' })); l.download = name.replace(/[\\/:*?"<>|]/g, ' '); document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(l.href), 3000); },
    count: n => { const l = store.get('study-log', {}) || {}, d = dayNow(); l[d] = (+l[d] || 0) + n; for (const k of Object.keys(l)) if (k < d - 60) delete l[k]; store.set('study-log', l); },
    part: () => esc(((cur && TABS.find(t => t[0] === cur.tab)) || [0, '📅 Plan for a test'])[1].replace(/^\S+\s/, '')),   // (the name of the open part, for screen readers)
    stat: (name, f) => { const l = store.get('study-stats', {}) || {}, was = +l[name] || 0; store.set('study-stats', { ...l, [name]: f(was) }); if (window.Goals) Goals.check(); },   // (for the trophies: days, test)
    result: (id, n) => { if (GS.result) GS.result(id, n); },
  };

  // ---------- the address bar: ?topic=…&lang=simple#quiz ----------
  function route(push) {
    const u = new URLSearchParams(location.search), mine = u.get('own'), topic = u.get('topic') || mine, lang = mine ? 'own' : u.get('lang') === 'simple' ? 'simple' : 'en', shared = /^#cards=/.test(location.hash) ? location.hash.slice(7) : '', tab = shared ? 'cards' : location.hash.slice(1);
    if (!topic && /^#duel=/.test(location.hash)) { side('tower', { link: location.hash.slice(6) }); return; }
    if (!topic && location.hash === '#plan') { side('plan'); return; }
    if (!topic) { cur = null; show('home'); return; }
    if (cur && cur.set.title === topic && cur.set.lang === lang) { if (tab && tab !== cur.tab && TABS.some(t => t[0] === tab)) setTab(tab); return; }
    const k = keyOf(lang, topic);
    if (shared) takeShared(k, topic, lang, shared);
    if (lang === 'own') { if (cached(k)) open(cached(k), { tab, push }); else { cur = null; show('home'); } return; }
    if (cached(k)) open(cached(k), { tab, push });
    else study(topic, { title: topic, lang, tab, push: false });
  }
  addEventListener('popstate', () => route(false));
  window.Study = { kit, study, later, freshNotes, get current() { return cur; }, setTab, get quiz() { return QZ; }, get match() { return MT; }, get write() { return WR; }, get practice() { return PR; } };   // (for tests)
  route(false);
})();
