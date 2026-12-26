// Study Buddy's ways to study, part 1: 🧠 Learn (until you know every card), 📋 the practice test and 💭 the brain dump.
// The questions and marks come from coach.js, when a card comes back from memory.js; study.js opens these in its tabs (window.Study.kit is its toolbox).
// Saved with each set's progress (study-prog:…): learn (cards you're halfway with), mix (words you mixed up), tests, dump.
(function () {
  'use strict';
  const C = window.StudyCoach, M = window.StudyMemory, K = window.Study.kit, GS = window.GS, { esc } = K;
  const ROUND = 7;       // ✏️ EDIT: how many cards one round of Learn is about
  const QUICK = 850;     // ✏️ EDIT: how long "Right!" stays before the next question comes (in milliseconds)
  const $ = (s, el) => el.querySelector(s), plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  // the mode that's open gets the keys
  let now = null;
  document.addEventListener('keydown', e => { if (now && now.key && now.el.isConnected && now.el.offsetParent && !e.ctrlKey && !e.metaKey && !e.altKey && !document.querySelector('dialog[open]')) now.key(e); });
  const room = (box, name) => { box.innerHTML = `<h2 class="sr-only">${K.part()}</h2><div class="mode ${name}"></div>`; return box.lastChild; };
  // put the start of a mode right under the tabs when it doesn't fit on the screen
  const settle = el => { const y = el.getBoundingClientRect().top, bar = document.getElementById('tabs'), h = el.offsetParent && bar.offsetParent ? bar.offsetHeight + 36 : 16; if (el.getBoundingClientRect().bottom > innerHeight && Math.abs(y - h) > 24) scrollTo({ top: scrollY + y - h }); };
  const typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);

  // ---------- how far you are, as a wall: every card is a block (0 new, 1 halfway, 2 learned) ----------
  const levelOf = i => { const p = K.prog(i.key), id = i.card.id; if (p.known[id]) { const l = M.read(p.plan[id]); return l && l.due <= K.day() ? 1 : 2; } return p.learn && p.learn[id] ? 1 : 0; };
  function wall(items, at) {
    const L = items.map(levelOf), n = [0, 1, 2].map(k => L.filter(x => x === k).length);
    return `<div class="wall${L.length > 80 ? ' many' : ''}" role="img" aria-label="${n[2]} of ${L.length} learned, ${n[1]} halfway">${L.map((l, k) => `<i class="l${l}${items[k] === at ? ' at' : ''}"></i>`).join('')}</div>
      <p class="wall-key"><span><i class="l2"></i>${n[2]} learned</span><span><i class="l1"></i>${n[1]} halfway</span><span><i class="l0"></i>${n[0]} new</span></p>`;
  }

  // ---------- one question on the screen, used by Learn ----------
  // done({ right, given, helped, skipped }) comes once, as soon as you answered
  function drawQ(el, q, done) {
    const boxes = n => C.hint(q, n).map(c => (c === ' ' ? '<b class="sp"></b>' : `<b>${c == null ? '' : esc(c)}</b>`)).join('');
    let helped = 0, over = false;
    el.innerHTML = `<div class="prompt${q.prompt.length > 130 ? ' long' : ''}">${esc(q.prompt)}</div>${q.quote ? `<div class="quote">${esc(q.quote).replace('_____', '<b>_____</b>')}</div>` : ''}
      ${q.kind === 'type' ? '<div class="letters" hidden></div><form class="typein"><input autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Type your answer" aria-label="Your answer"><button class="btn primary">Check</button></form>'
    : q.kind === 'self' ? '<div class="selfbox"><button class="btn primary" data-look>Show the answer</button></div>'
      : `<div class="answers" role="group" aria-label="Answers">${q.options.map((o, i) => `<button data-o="${i}"><kbd>${i + 1}</kbd><span>${esc(o)}</span></button>`).join('')}</div>`}
      <div class="qhelp">${q.kind === 'type' || q.kind === 'mc' && q.options.length > 2 ? '<button class="btn" data-hint>💡 Hint</button>' : ''}${q.kind === 'self' ? '' : '<button class="btn" data-skip>I don\'t know yet</button>'}</div><div class="fb" aria-live="polite"></div>`;
    const end = (right, given, skipped) => { if (over) return; over = true; $('.qhelp', el).remove(); done({ right, given, helped, skipped }); };
    const pick = o => {
      if (over) return; const right = o === q.answer;
      el.querySelectorAll('[data-o]').forEach(b => { const t = q.options[+b.dataset.o]; b.disabled = true; if (t === q.answer) b.classList.add('right'); else if (t === o) b.classList.add('wrong'); });
      end(right, o, o == null);
    };
    const look = () => {
      if (over || !$('[data-look]', el)) return; GS.sfx('click');
      $('.selfbox', el).innerHTML = `<div class="quote ans">${esc(q.answer)}${q.explain && q.explain !== q.answer ? `<small>${esc(q.explain)}</small>` : ''}</div><div class="cardnav"><button class="btn bad" data-self="0">✗ Not yet</button><button class="btn good" data-self="1">✓ I knew it</button></div>`;
      $('[data-self="1"]', el).focus({ preventScroll: true }); GS.say(q.answer);
    };
    const hint = () => {
      const b = $('[data-hint]', el); if (!b || over) return; helped++; GS.sfx('place');
      if (q.kind === 'type') { const l = $('.letters', el); l.hidden = false; l.innerHTML = boxes(helped); GS.say(`It starts with ${q.answer[0]} and has ${q.answer.length} letters`); if (helped > 1 || q.answer.length < 5) b.remove(); else b.innerHTML = '💡 More letters'; $('input', el).focus(); }
      else { const no = C.hint(q); el.querySelectorAll('[data-o]').forEach(x => { if (no.includes(q.options[+x.dataset.o])) { x.disabled = true; x.classList.add('off'); } }); b.remove(); }
    };
    if (q.kind === 'type') {
      const inp = $('input', el); if (!document.activeElement.matches('#tabs :focus-visible')) inp.focus({ preventScroll: true });
      $('form', el).addEventListener('submit', e => { e.preventDefault(); if (over) return; const v = inp.value.trim(); if (!v) { inp.focus(); return; } const right = C.right(q, v); inp.readOnly = true; inp.classList.add(right ? 'right' : 'wrong'); end(right, v); });
    }
    else if (document.activeElement === document.body) { const p = $('.prompt', el); p.tabIndex = -1; p.focus({ preventScroll: true }); }   // (with the Tab key you go on from the question)
    el.onclick = e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      if (b.dataset.o != null) pick(q.options[+b.dataset.o]); else if ('look' in b.dataset) look(); else if (b.dataset.self) end(b.dataset.self === '1', null); else if ('hint' in b.dataset) hint();
      else if ('skip' in b.dataset) { if (q.kind === 'type') { $('input', el).readOnly = true; end(false, '', true); } else pick(null); }
    };
    return { key(e) {
      if (over || typing()) return false;
      if (/^[1-9]$/.test(e.key) && q.options && q.options[+e.key - 1] && !el.querySelectorAll('[data-o]')[+e.key - 1].disabled) pick(q.options[+e.key - 1]);
      else if (e.key === ' ' && $('[data-look]', el)) { e.preventDefault(); look(); }
      else if ($('[data-self]', el) && (e.key === '1' || e.key === '2')) end(e.key === '2', null);
      else if (e.key.toLowerCase() === 'h') hint(); else return false;
      return true;
    } };
  }
  const source = (i, s) => { const x = i && K.source(i.key, s); return x ? `<small class="muted src-line">${x.ic} From ${esc(x.name)}</small>` : ''; };
  // after a mistake: the right answer, why, and what you picked really is, next to each other
  function why(q, a, item) {
    const t = q.item && !q.item.card ? null : C.about(q.lie && a.given === 'True' ? q.lie : a.given, q, item.set), tf = q.kind === 'tf';
    const word = item.card && item.card.kind === 'term' ? item.card.front : q.answer, mean = item.card && item.card.kind === 'term' ? item.card.back : q.explain;
    if (t && !a.skipped) return `<p><b>${tf ? (q.answer === 'False' ? 'It\'s false.' : 'It\'s true.') : 'Not quite.'}</b> Don't mix these two up:</p><div class="vs"><div class="ok"><small>${tf ? 'This one goes with it' : 'The answer'}</small><b>${esc(tf ? (item.card.kind === 'term' ? word : item.card.back) : word)}</b><span>${esc(mean)}</span></div><div><small>${tf ? 'This is something else' : 'You said'}</small><b>${esc(t.t)}</b><span>${esc(t.d)}</span></div></div>`;
    return `<p><b>${a.skipped ? '💡 No problem.' : tf ? (q.answer === 'False' ? 'It\'s false.' : 'It\'s true.') : 'Not quite.'}</b>${tf ? '' : ` The answer is <b>${esc(q.answer)}</b>.`}</p>${q.explain ? `<p class="ex">${esc(q.explain)}</p>` : ''}`;
  }

  // ---------- 🧠 Learn: first you choose, then you come up with it yourself. What goes wrong comes back soon ----------
  // o: { items, key (to carry on when you come back), only: these are all to be done, done(result), stop() }
  let LN = null;
  function learn(box, o) {
    const el = room(box, 'learn'), what = K.prefs.learn || 'all', kindOf = i => (i.card.own ? 'mine' : i.card.kind);
    const all = o.only ? o.items : o.items.filter(i => what === 'all' || kindOf(i) === what || what === 'term' && i.card.kind === 'term');
    if (!all.length && what !== 'all') { K.prefs.learn = 'all'; K.savePrefs(); return learn(box, o); }
    if (!LN || LN.key !== o.key || LN.only !== !!o.only || LN.what !== what) LN = { key: o.key, only: !!o.only, what, group: [], turn: 0, round: 0, asked: 0, good: 0, list: [], done: new Set() };
    const S = LN, id = i => i.key + '|' + i.card.id, lev = i => (S.only && !S.done.has(id(i)) ? Math.min(1, levelOf(i)) : levelOf(i));
    S.group = S.group.map(g => ({ ...g, i: all.find(i => id(i) === g.id) })).filter(g => g.i);
    // the next few cards: due ones first, then halfway ones, then new ones, with the kinds of card mixed
    const nextGroup = () => {
      const open = all.filter(i => lev(i) < 2), n = {}, rank = new Map(open.map(i => [i, n[i.card.kind] = (n[i.card.kind] || 0) + 1]));
      const cls = i => (S.only ? 0 : K.prog(i.key).known[i.card.id] ? 0 : lev(i) ? 1 : 2);
      open.sort((a, b) => cls(a) - cls(b) || rank.get(a) - rank.get(b));
      S.group = open.slice(0, S.only && open.length < ROUND + 4 ? open.length : ROUND).map(i => ({ id: id(i), i, last: -9, wrong: 0 })); S.list = S.group.slice(); S.round++; S.asked = 0; S.good = 0;
    };
    const mark = (i, right, helped) => {   // what one answer changes: the card's level, and when it comes back
      const p = K.prog(i.key), c = i.card.id, was = p.known[c], up = right && !helped; p.learn = p.learn || {};
      if (up && lev(i) >= 1) { p.known[c] = 1; delete p.learn[c]; p.plan[c] = M.next(p.plan[c], true, K.day()); S.done.add(id(i)); }
      else if (up) p.learn[c] = 1;
      else if (!right) { if (was || p.plan[c]) p.plan[c] = M.next(p.plan[c], false, K.day()); delete p.known[c]; delete p.learn[c]; S.done.delete(id(i)); }
      K.save(i.key); K.count(1);
    };
    const ask = () => {
      const open = S.group.filter(g => lev(g.i) < 2); if (!open.length) return S.list.length ? pause() : (nextGroup(), S.group.length ? ask() : finish());
      const rest = open.filter(g => S.turn - g.last > 2), g = (rest.length ? rest : open).sort((a, b) => a.last - b.last)[0], p = K.prog(g.i.key);
      const level = lev(g.i), q = C.ask(g.i, level, { mix: (p.mix || {})[g.i.card.id], want: level && K.prefs.noType ? 'mc' : '' }); g.last = ++S.turn;
      el.innerHTML = `${wall(all, g.i)}<div class="qbox"><div class="qtop"><span>${level ? 'Now without help' : 'Pick the answer'}</span><span>${plural(open.length, 'card')} left in this round</span></div><div class="q"></div></div>${foot()}`;
      const box = $('.q', el), view = drawQ(box, q, a => {
        S.asked++; if (a.right) S.good++; else { g.wrong++; if (a.given && q.kind === 'mc') { const t = C.about(a.given, q, g.i.set); if (t) { p.mix = p.mix || {}; p.mix[g.i.card.id] = [...new Set([t.t, ...(p.mix[g.i.card.id] || [])])].slice(0, 3); } } }
        mark(g.i, a.right, a.helped); GS.sfx(a.right ? (lev(g.i) === 2 ? 'point' : 'pop') : 'error'); if (window.Goals) Goals.check();
        const w = document.createElement('div'); w.innerHTML = wall(all, g.i); $('.wall', el).replaceWith(w.firstChild); $('.wall-key', el).replaceWith(w.lastElementChild); $('.wall .at', el).classList.add('pop');
        const fb = $('.fb', box), good = a.right && q.kind !== 'self';
        if (a.right) { if (q.kind !== 'self') fb.innerHTML = `<div class="feedback right">✅ ${a.helped ? 'Right! Next time without the hint.' : lev(g.i) === 2 ? 'Learned!' : 'Right!'}</div>`; }
        else fb.innerHTML = `<div class="feedback wrong">${why(q, a, g.i)}${source(g.i, q.s)}</div><div class="next">${q.kind === 'type' && !a.skipped ? '<button class="btn" data-ok>I was right</button>' : ''}<button class="btn primary" data-next>Next →</button></div>`;
        const go = () => { if (now && now.wait) clearTimeout(now.wait); if (el.isConnected && box.isConnected) { ask(); settle(el); } };
        now = { el, key: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }, wait: a.right ? setTimeout(go, good ? QUICK : 250) : 0 };
        if (!a.right) { const b = $('[data-next]', fb); b.onclick = go; if (q.kind !== 'type') b.focus({ preventScroll: true }); box.classList.add('told'); if ($('.vs', fb)) box.classList.add('pair2'); fb.lastElementChild.scrollIntoView({ block: 'nearest', behavior: GS.calm() ? 'auto' : 'smooth' }); const ok = $('[data-ok]', fb); if (ok) ok.onclick = () => { g.wrong--; S.good++; p.known[g.i.card.id] = 1; p.plan[g.i.card.id] = M.next(null, true, K.day()); S.done.add(id(g.i)); K.save(g.i.key); go(); }; }
        else box.addEventListener('click', go);
      });
      now = { el, key: view.key };
    };
    const foot = () => (S.only ? `<p class="count"><button class="linkbtn" data-stop>Stop for now</button></p>` : `<details class="how"><summary>⚙ Change what it asks</summary><div><div class="seg">${[['all', 'Everything'], ['term', 'Key words'], ['fact', 'Facts'], ['ask', 'Questions'], ['mine', 'My cards']].filter(k => k[0] === 'all' || o.items.some(i => (k[0] === 'mine' ? i.card.own : i.card.kind === k[0] && !(k[0] === 'term' && !o.items.some(x => x.card.kind !== 'term'))))).map(([k, l]) => `<button data-what="${k}" class="${what === k ? 'on' : ''}" aria-pressed="${what === k}">${l}</button>`).join('')}</div>
      <label class="toggle"><input type="checkbox" data-type ${K.prefs.noType ? '' : 'checked'}> Ask me to type answers</label></div></details>`);
    const pause = () => {   // a round is over: a look back, and on to the next
      const left = all.filter(i => lev(i) < 2).length, list = S.list.map(g => ({ ...g, i: all.find(i => id(i) === g.id) })).filter(g => g.i); S.list = []; S.group = [];
      GS.sfx(left ? 'level' : 'win'); K.result('study-round', 1); if (!left) return finish(list);
      el.innerHTML = `${wall(all)}<div class="result note"><h3>Round ${S.round} done! 🎉</h3><p class="muted">${plural(list.length, 'more card')} in your head, ${S.good} of ${S.asked} answers right.</p><ul class="got">${list.map(g => `<li class="${g.wrong ? 'was' : ''}"><b>${esc(g.i.card.kind === 'fact' ? g.i.card.back : g.i.card.front)}</b><span>${esc(g.i.card.kind === 'fact' ? g.i.card.more : g.i.card.back)}</span>${g.wrong ? '<small>Took a few tries</small>' : ''}</li>`).join('')}</ul>
        <div class="row"><button class="btn primary" data-more>Next round →</button><button class="btn" data-stop>Stop for now</button></div><p class="muted small">${plural(left, 'card')} to go. Everything is saved.</p></div>${foot()}`;
      now = { el, key: null }; $('[data-more]', el).focus({ preventScroll: true }); el.scrollIntoView({ block: 'nearest' });
    };
    const finish = () => {
      now = { el, key: null };
      if (o.done) { const r = { n: all.length }; LN = null; return o.done(r); }
      GS.confetti(); el.innerHTML = `${wall(all)}<div class="result note"><h3>You know all ${all.length} cards! 🏆</h3><p class="muted">They come back on the front page just before you'd forget them. Now see if you can do it like in a real test.</p><div class="row"><button class="btn primary" data-tab-to="test">📋 Take a practice test</button><button class="btn" data-tab-to="tower">🎮 Play Tower duel</button><button class="btn" data-again>Learn them again</button></div></div>${foot()}`;
      $('.btn.primary', el).focus({ preventScroll: true }); LN = null;
    };
    el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if ('more' in d) { nextGroup(); ask(); } else if ('stop' in d) { if (o.stop) o.stop(); else K.setTab('more'); } else if (d.tabTo) K.setTab(d.tabTo);
      else if ('again' in d) { for (const i of all) { const p = K.prog(i.key); delete p.known[i.card.id]; } K.save(all[0].key); learn(box, o); }
      else if (d.what) { K.prefs.learn = d.what; K.savePrefs(); learn(box, o); const h = $('.how', box); if (h) h.open = true; }
    });
    el.addEventListener('change', e => { if ('type' in e.target.dataset) { K.prefs.noType = !e.target.checked; K.savePrefs(); GS.toast(e.target.checked ? 'It asks you to type now and then' : 'No typing: choose, or think and check', 2200); } });
    if (S.group.some(g => lev(g.i) < 2)) ask(); else if (!all.length) { el.innerHTML = '<div class="note"><p>No cards here yet. Add some in Flashcards.</p></div>'; } else { S.list = []; nextGroup(); if (S.group.length) ask(); else finish(); }
    settle(el);
  }

  Object.assign(window.StudyModes = window.StudyModes || {}, { learn, wall, drawQ, why, source, room, settle, plural, levelOf, setKeys: m => { now = m; } });
})();
