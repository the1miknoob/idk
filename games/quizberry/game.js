// Quizberry: the screens and the ways to play alone. Questions come from rules.js, pictures from art.js, the tower and the party modes have their own files.
'use strict';
const QB = window.QB = (() => {
  const $ = s => document.querySelector(s), A = QArt, Q = Quiz, { TOPICS, TIDS } = Q;
  const home = $('#home'), play = $('#play'), page = $('#page'), top = $('#top'), askBox = $('#ask'), ans = $('#ans'), fb = $('#fb'), overlay = $('#overlay'), card = $('#card');
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), one = l => l[Math.floor(Math.random() * l.length)];
  const today = () => { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); };

  // ---------- what is saved (a broken value falls back to a fresh one) ----------
  const FRESH = { lv: 'easy', xp: {}, seen: {}, right: {}, miss: {}, recent: [], rounds: 0, day: 0, marks: '', streak: 0, days: 0, tower: {}, words: false, pal: ['', '', '', ''] };
  const old = GS.store.get('quizberry', {}), D = {}; for (const k in FRESH) D[k] = old && typeof old[k] === typeof FRESH[k] && old[k] !== null && Array.isArray(old[k]) === Array.isArray(FRESH[k]) ? old[k] : FRESH[k];
  if (!Q.LEVELS[D.lv]) D.lv = 'easy'; D.recent = D.recent.filter(id => Q.byId.has(id)); for (const id in D.miss) if (!Q.byId.has(id)) delete D.miss[id];
  for (const o of [D.xp, D.seen, D.right]) for (const k in o) if (!TOPICS[k] || !(o[k] >= 0)) delete o[k];
  const save = () => GS.store.set('quizberry', D);

  // ---------- sounds ----------
  const yes = n => { [0, 1, 2].forEach(i => GS.tone(392 * 2 ** (([0, 4, 7][i] + Math.min(n, 8)) / 12), .13, 'triangle', .13, i * .07)); GS.buzz(18); }, no = () => { GS.tone(233, .16, 'triangle', .13); GS.tone(175, .26, 'triangle', .13, .13); GS.buzz(60); };

  // ---------- which screen ----------
  let S = null, q = null, map = null, order = [];
  function show(name) { home.hidden = name !== 'home'; play.hidden = name !== 'play'; page.hidden = name !== 'page'; document.body.classList.toggle('playing', name !== 'home'); if (name !== 'play' && map) { map.stop(); map = null; } scrollTo(0, 0); }
  const close = () => overlay.classList.remove('show');
  function pop(html, keys = {}) { card.innerHTML = html; overlay.classList.add('show'); card.querySelectorAll('[data-do]').forEach(b => { b.onclick = () => { GS.sfx('click'); close(); keys[b.dataset.do](); }; }); }

  const MODES = [['tower', '🏗', 'The tower', () => D.tower.f > 1 ? `You're on floor ${Math.min(100, D.tower.f)} of 100` : '100 floors, harder and harder'], ['daily', '📅', 'Daily quiz', () => D.day === today() ? `Done today: ${D.marks.split('1').length - 1} of 10` : 'Ten questions, the same for everybody'], ['hearts', '❤', 'Three hearts', () => GS.best('quizberry') ? `Your best: ${GS.best('quizberry')}` : 'How far do you get?'], ['clock', '⏱', '60 seconds', () => GS.best('quizberry-clock') ? `Your best: ${GS.best('quizberry-clock')}` : 'As many as you can'], ['buzz', '🔔', 'Buzzers', () => '2 to 4 players, one device'], ['show', '🎤', 'Quiz night', () => 'Teams and a big screen'], ['learn', '📚', 'Learn', () => { const n = Object.keys(D.miss).length; return n ? `${n} to practice` : 'Mistakes come back until you know them'; }], ['own', '✏', 'Your own quiz', () => 'Write one and send a link'], ['stats', '📊', 'Your levels', () => { const n = Object.values(D.right).reduce((a, b) => a + b, 0); return n ? `${n.toLocaleString('en-US')} right so far` : 'One for every topic'; }]];
  const extra = {};   // other files put their modes here
  const modeKey = m => `<button class="big-key" data-m="${m[0]}"><span class="ic">${m[1]}</span><span><b>${m[2]}</b><small>${m[3]()}</small></span></button>`;
  function goHome() {
    stop(); show('home'); GS.shareText = null;
    home.innerHTML = `<div class="hero">${A.berry('happy')}<h2>${D.rounds ? one(['Ready for ten more?', 'What will you find out today?', 'Ten questions. Let’s go!']) : 'Hi, I’m Bery! Can you answer ten questions?'}</h2>
      <div class="row"><button class="btn gold" id="start">▶ Play</button><div class="seg" role="group" aria-label="How hard">${Object.keys(Q.LEVELS).map(l => `<button data-lv="${l}" class="${l === D.lv ? 'on' : ''}" aria-pressed="${l === D.lv}">${l[0].toUpperCase() + l.slice(1)}</button>`).join('')}</div></div></div>
      <div class="modes two">${MODES.slice(0, 2).map(modeKey).join('')}</div>
      <h2 class="sec">Pick a topic</h2><div class="topics">${TIDS.map(t => `<button data-t="${t}" style="--tc:${TOPICS[t].color}"><span class="ic">${TOPICS[t].ic}</span><span>${TOPICS[t].name}<small>Level ${Q.levelOf(D.xp[t] || 0)}</small></span></button>`).join('')}</div>
      <h2 class="sec">More ways to play</h2><div class="modes">${MODES.slice(2).map(modeKey).join('')}</div>
      <label class="toggle"><input type="checkbox" id="words" ${D.words ? 'checked' : ''}> Only questions with words (no flags, maps or pictures)</label><p class="muted" id="credits">Made from ${(Math.floor(Q.pool.length / 100) * 100).toLocaleString('en-US')} questions. Flags: country-flag-icons (<a href="LICENSE-flags.txt">MIT</a>). Map shapes: world-atlas (<a href="LICENSE-world-atlas.txt">ISC</a>), made from Natural Earth. The quiz asks about the 193 members of the United Nations, Vatican City and Palestine.</p>`;
    home.querySelector('#start').onclick = () => { GS.sfx('click'); begin('ten'); };
    home.querySelectorAll('[data-lv]').forEach(b => { b.onclick = () => { D.lv = b.dataset.lv; save(); GS.sfx('click'); home.querySelectorAll('[data-lv]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); }; });
    home.querySelectorAll('[data-t]').forEach(b => { b.onclick = () => { GS.sfx('click'); begin('ten', { topic: b.dataset.t }); }; });
    home.querySelectorAll('[data-m]').forEach(b => { b.onclick = () => { GS.sfx('click'); extra[b.dataset.m] ? extra[b.dataset.m]() : begin(b.dataset.m); }; });
    home.querySelector('#words').onchange = e => { D.words = e.target.checked; save(); };
  }

  // ---------- choosing the next question ----------
  const picture = e => /^(flag|flags|flagt|shape|map|clock|bin|poly|pie|angle)$/.test(e.fam) || /pic$/.test(e.fam);
  function fresh(s, opt) {   // a question that hasn't been there for a long time
    const not = D.words ? ['map'].concat(opt.not || []) : opt.not, t = opt.topic || s.bag(), lo = opt.lo || 1, hi = opt.hi || 5, band = Q.byTopic[t].filter(e => e.d >= lo && e.d <= hi).length;
    const used = new Set([...D.recent.filter(id => Q.byId.get(id).topic === t).slice(-Math.max(1, Math.floor(band * .6))), ...s.used]); let id;   // after a while the old ones come back, so an easy round stays easy
    for (let i = 0; i < 40; i++) { id = Q.choose(Math.random, { ...opt, topic: t, used, last: s.last, not }); const e = Q.byId.get(id); if (!(D.words || s.noPics) || !picture(e)) break; used.add(id); }
    s.last = Q.byId.get(id).fam; s.used.add(id); return id;
  }
  const remember = id => { D.recent = D.recent.filter(x => x !== id); D.recent.push(id); if (D.recent.length > 700) D.recent.splice(0, 100); };
  const topics = () => D.words ? TIDS.filter(t => t !== 'flags') : TIDS;

  // ---------- the ways to play alone ----------
  const start = {
    ten(s, o) {
      s.n = 10; const [lo, hi] = Q.LEVELS[D.lv];
      if (o.ids) { s.ids = o.ids; s.friend = o.score; } else if (!D.rounds && !o.topic && !D.words) s.ids = Q.FIRST.filter(id => Q.byId.has(id)); else s.ids = [];
      while (s.ids.length < 10) s.ids.push(fresh(s, { topic: o.topic, lo, hi: s.ids.length < 6 ? hi : Math.max(lo, hi), not: ['type'].concat(s.ids.filter(i => /map|order/.test(Q.byId.get(i).k)).length > 2 ? ['map', 'order'] : []) }));
      s.next = () => s.ids[s.i];
      s.top = () => dots(s) + `<span class="tag">${Math.min(s.i + 1, s.n)}/${s.n}</span>`;
      s.end = () => { const [w, m] = s.score === 10 ? ['Perfect!', 'win'] : s.score > 7 ? ['Brilliant!', 'win'] : s.score > 4 ? ['Well done!', 'point'] : ['Good try!', 'point']; GS.sfx(m); if (s.score > 8) GS.confetti(); GS.result('quizberry-ten', s.score);
        const up = !o.topic && s.score > 8 && { easy: 'medium', medium: 'hard' }[D.lv];
        endCard(w, s.score, `of ${s.n} right` + (s.friend >= 0 ? `. Your friend had ${s.friend}.` : ''), [up ? ['up', `Try ${up}`, () => { D.lv = up; save(); begin('ten', o.topic ? { topic: o.topic } : {}); }] : null, ['again', '▶ Play again', () => begin('ten', o.topic ? { topic: o.topic } : {})], s.missed.length ? ['practice', '📚 Practice mistakes', () => begin('learn', { ids: s.missed.map(m => m.id) })] : null, ['send', '🔗 Same ten for a friend', () => { GS.copyLink(location.href.split('#')[0] + '#r=' + GS.pack({ r: s.ids, s: s.score }), 'Link copied. Send it to a friend!'); finish(true); }]]); };
    },
    daily(s) {
      if (D.day === today()) { dailyCard(); return false; }
      const day = today(); s.ids = Q.daily(day); s.n = 10; s.rand = Q.rng('answers' + day); s.next = () => s.ids[s.i]; s.top = () => dots(s) + `<span class="tag">${Math.min(s.i + 1, 10)}/10</span>`;
      s.end = () => { D.streak = D.day === day - 1 ? D.streak + 1 : 1; D.day = day; D.days++; D.marks = s.marks.join(''); save(); GS.result('quizberry-daily', 1); GS.best('quizberry-day', s.score); GS.sfx('win'); if (s.score > 7) GS.confetti(); dailyCard(s); };
    },
    hearts(s) {
      s.hearts = 3; s.next = () => { const n = s.score; return fresh(s, n < 5 ? { lo: 1, hi: 1 } : n < 11 ? { lo: 1, hi: 2 } : n < 20 ? { lo: 2, hi: 3 } : n < 32 ? { lo: 3, hi: 4 } : { lo: 3, hi: 5 }); };
      s.top = () => `<span class="hearts" role="img" aria-label="${s.hearts} hearts left">${[0, 1, 2].map(i => `<span class="${i < s.hearts ? '' : 'off'}">❤</span>`).join('')}</span><span style="flex:1"></span><span class="tag big">${s.score}</span>`;
      s.after = ok => { if (!ok) s.hearts--; return s.hearts > 0; };
      s.end = () => best(s, 'quizberry', 'right answers with three hearts', 'hearts');
    },
    clock(s) {
      s.left = 60; s.quick = true; s.next = () => fresh(s, { ...(s.i < 8 ? { lo: 1, hi: 1 } : s.i < 16 ? { lo: 1, hi: 2 } : { lo: 2, hi: 3 }), not: ['map', 'order', 'type'] });
      s.top = () => `<div class="bar ${s.left < 10 ? 'low' : ''}"><i style="transform:scaleX(${s.left / 60})"></i></div><span class="tag" id="sec">${Math.ceil(s.left)} s</span><span class="tag big">${s.score}</span>`;
      s.note = 'The clock starts with your first answer.'; s.after = ok => { if (!ok) s.left = Math.max(0, s.left - 3); return s.left > 0; };
      s.end = () => best(s, 'quizberry-clock', 'right answers in 60 seconds', 'clock');
    },
    learn(s, o) {
      if (!o.topic && !o.ids) { learnMenu(); return false; }
      s.queue = (o.ids || []).map(id => ({ id, due: 0, need: 1 })); s.only = !!o.ids; s.known = 0; const [lo, hi] = Q.LEVELS[D.lv];
      s.next = () => { const w = s.queue.filter(x => x.due <= s.i).sort((a, b) => a.due - b.due)[0] || (s.only || s.queue.length > 5 ? s.queue[0] : null); s.item = w || null; if (w) return w.id; return s.only ? null : fresh(s, { topic: o.topic, lo, hi }); };
      s.after = ok => { let w = s.item; if (ok) { if (w && --w.need <= 0) { s.queue.splice(s.queue.indexOf(w), 1); s.known++; } else if (w) w.due = s.i + 6; else s.known++; } else { if (!w) s.queue.push(w = { id: q.id }); w.need = 2; w.due = s.i + 3; } return true; };
      s.top = () => `<span class="tag">✓ ${s.known} known</span><span style="flex:1"></span><span class="tag">${s.queue.length ? `↻ ${s.queue.length} coming back` : ''}</span>`;
      s.end = () => { GS.sfx('win'); endCard(s.known ? 'Good work!' : 'See you soon!', s.known, 'questions you know now', [['again', '▶ Go on', () => learnMenu()]]); };
    }
  };
  const dots = s => `<div class="dots" role="img" aria-label="${s.score} right so far">${Array.from({ length: s.n }, (_, i) => `<i class="${i < s.marks.length ? s.marks[i] ? 'ok' : 'no' : i === s.i ? 'now' : ''}">${i < s.marks.length ? s.marks[i] ? '✓' : '✕' : ''}</i>`).join('')}</div>`;

  function begin(mode, o = {}) {
    stop(); const s = { mode, o, i: 0, score: 0, streak: 0, top_: 0, marks: [], missed: [], used: new Set(), ups: [], bag: Q.bag(Math.random, topics()) };
    if ((start[mode] || extra.start[mode])(s, o) === false) return; S = s; GS.played('quizberry'); show('play'); play.className = mode;
    $('#tower').hidden = mode !== 'tower'; S.title = o.title || ''; nextQ();
  }
  function stop() { if (S) { cancelAnimationFrame(S.raf); clearTimeout(S.timer); S = null; } if (map) { map.stop(); map = null; } q = null; close(); }

  async function nextQ() {
    const s = S; if (!s) return; clearTimeout(s.timer); const id = s.next(); if (!id) return finish();
    let n = s.make ? s.make(id) : Q.ask(id, s.rand || Math.random); const needF = n.pic && n.pic.flag || n.a && n.a.some(x => x.flag), needS = n.k === 'map' || n.pic && n.pic.shape;
    if (needF && !A.ready.flags() || needS && !A.ready.shapes()) {
      try { await Promise.race([Promise.all([needF && A.needFlags(), needS && A.needShapes()]), new Promise((_, no) => setTimeout(no, 9000))]); } catch (e) { if (needF && !(n.pic && n.pic.flag) && n.k === 'two') { /* fine without the little flags */ } else { s.noPics = true; GS.toast('No internet for the pictures. Here is another question.'); const id2 = fresh(s, { lo: 1, hi: 3 }); if (s.ids) s.ids[s.i] = id2; n = Q.ask(id2); } }
      if (S !== s) return;
    }
    q = n; q.done = false; order = []; if (!s.make) remember(n.id); draw(); drawTop();
    if (s.i < 3 && (!A.ready.flags() || !A.ready.shapes()) && !D.words) setTimeout(() => { A.needFlags().then(() => A.needShapes()).catch(() => {}); }, 600);
  }
  function drawTop() { if (!S) return; top.innerHTML = `<button class="icon-btn" id="quit" aria-label="Pause or stop" title="Pause or stop">⏸</button>` + S.top(); top.querySelector('#quit').onclick = pause; }

  // ---------- showing a question ----------
  const BADGE = i => `<span class="n" aria-hidden="true">${i + 1}</span>`;
  function draw() {
    if (map) { map.stop(); map = null; } play.classList.remove('done'); play.style.setProperty('--tc', TOPICS[q.topic] ? TOPICS[q.topic].color : '#5b45c9'); fb.hidden = true;
    const t = TOPICS[q.topic]; askBox.innerHTML = `<div class="qcard in">${A.berry('idle', S.streak > 4 ? 'cool' : '')}<span class="topic">${t ? t.ic + ' ' + t.name : '✏ ' + esc(S.title || '')}</span><h2 tabindex="-1"></h2>${q.pic ? `<div class="pic">${A.pic(q.pic)}</div>` : ''}${q.k === 'map' ? '<div class="mapbox"></div>' : ''}</div>`;
    askBox.querySelector('h2').textContent = q.q; ans.className = q.k; ans.innerHTML = '';
    if (q.k === 'map') {
      map = A.map(askBox.querySelector('.mapbox'), q.target, q.id + (S.i % 7), id => answer(id), () => { const b = ans.querySelector('.btn'); b.disabled = false; });
      ans.innerHTML = '<div class="row wide touch"><button class="btn primary" disabled>✓ This one</button></div>'; ans.querySelector('.btn').onclick = () => map && map.pick();
    } else if (q.k === 'type') {
      ans.innerHTML = '<input class="wide" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" maxlength="40" aria-label="Your answer" placeholder="Your answer"><div class="row wide"><button class="btn primary">✓ Check</button><button class="btn" id="idk">I don’t know</button></div>';
      const inp = ans.querySelector('input'); ans.querySelector('.primary').onclick = () => inp.value.trim() ? answer(inp.value) : inp.focus(); ans.querySelector('#idk').onclick = () => answer(''); inp.onkeydown = e => { if (e.key === 'Enter' && inp.value.trim()) { e.preventDefault(); e.stopPropagation(); answer(inp.value); } };
      if (matchMedia('(hover: hover)').matches) inp.focus();
    } else if (q.k === 'order') { q.show.forEach((it, i) => key(q.items[it], i, () => put(it))); const row = ans.appendChild(document.createElement('div')); row.className = 'row wide'; row.innerHTML = `<span class="muted">Tap the ${esc(q.ends[0])} one first.</span>`; }
    else { if (q.a.every(x => x.flag && !x.v)) ans.classList.add('flags'); else if (q.k === 'pick' && q.a.every(x => x.t.length < 14)) ans.classList.add('short'); q.a.forEach((x, i) => key(x, i, () => answer(i))); }
    if (S.note && !S.i) { const p = ans.appendChild(document.createElement('p')); p.className = 'muted wide'; p.style.textAlign = 'center'; p.textContent = S.note; }
    if (S.tools) S.tools(ans);
    if (q.k !== 'type') askBox.querySelector('h2').focus({ preventScroll: true });
  }
  function key(x, i, fn) {
    const b = document.createElement('button'), flagOnly = x.flag && ans.classList.contains('flags'); b.className = 'a'; b.innerHTML = BADGE(i) + (x.flag && A.ready.flags() ? A.flag(x.flag, flagOnly ? 'Flag ' + (i + 1) : '') : x.em ? `<span class="em">${x.em}</span>` : '');
    if (!flagOnly) { const s = document.createElement('span'); s.textContent = x.t; b.append(s); } b.onclick = () => { if (!q.done) fn(); }; ans.append(b); return b;
  }
  function put(it) {   // order: every tap gives the next place, a second tap takes it back
    const at = order.indexOf(it); if (at >= 0) order.splice(at); else order.push(it); GS.sfx('place'); if (order.length === 3) order.push([0, 1, 2, 3].find(x => !order.includes(x)));
    [...ans.querySelectorAll('.a')].forEach((b, i) => { const n = order.indexOf(q.show[i]); b.classList.toggle('on', n >= 0); b.querySelector('.n').textContent = n >= 0 ? n + 1 : '·'; b.setAttribute('aria-label', q.items[q.show[i]].t + (n >= 0 ? `, place ${n + 1}` : '')); });
    const row = ans.querySelector('.row'); if (order.length === 4) { row.innerHTML = '<button class="btn primary">✓ Check</button><button class="btn">↺ Again</button>'; row.firstChild.onclick = () => answer(order.slice()); row.lastChild.onclick = () => { order = []; put(q.show[0]); put(q.show[0]); }; } else row.innerHTML = `<span class="muted">${order.length ? 'And the next one?' : `Tap the ${esc(q.ends[0])} one first.`}</span>`;
  }

  // ---------- the answer ----------
  const rightText = () => q.k === 'map' ? '' : q.k === 'type' ? q.right : q.k === 'order' ? q.items.map(x => x.t).join(', ') : q.a[q.right].t;
  function answer(x) {
    if (!q || q.done || !S) return; q.done = true; q.at = performance.now(); let ok, note = '';
    if (q.k === 'map') { ok = x === q.target; map.show(x); } else if (q.k === 'type') { const t = Q.typed(x, q.ok, q.not); ok = t > 0; if (t === 1) note = `It's written ${q.right}. `; } else if (q.k === 'order') ok = x.join() === '0,1,2,3'; else ok = x === q.right;
    const s = S; s.marks.push(ok ? 1 : 0); if (ok) { s.score++; s.streak++; } else { s.streak = 0; s.missed.push({ id: q.id, q: q.q, a: rightText() || (Q.C[q.target] || {}).name, why: q.why }); }
    if (TOPICS[q.topic]) { const t = q.topic, was = Q.levelOf(D.xp[t] || 0); D.seen[t] = (D.seen[t] || 0) + 1; if (ok) { D.right[t] = (D.right[t] || 0) + 1; D.xp[t] = (D.xp[t] || 0) + q.d; const now = Q.levelOf(D.xp[t]); if (now > was) { s.ups.push(t); if (!s.quick) GS.toast(`⭐ ${TOPICS[t].name}: level ${now}`, 2200); } if (D.miss[q.id] && --D.miss[q.id] <= 0) delete D.miss[q.id]; } else { delete D.miss[q.id]; D.miss[q.id] = 2; const m = Object.keys(D.miss); if (m.length > 150) delete D.miss[m[0]]; } save(); }
    ok ? yes(s.streak) : no(); const go = s.after ? s.after(ok, x) : true; s.over = !go;
    // show what was right
    play.classList.add('done'); const keys = [...ans.querySelectorAll('.a')];
    if (q.k === 'order') { ans.innerHTML = ''; q.items.forEach((it, i) => { const b = key(it, i, () => {}); b.classList.add(x[i] === i ? 'ok' : 'no'); b.setAttribute('aria-disabled', 'true'); const v = document.createElement('small'); v.textContent = it.v; b.querySelector('span:last-of-type').append(v); }); }
    else if (q.k === 'type') { ans.innerHTML = ''; const b = key({ t: q.right }, 0, () => {}); b.classList.add('ok', 'wide'); b.querySelector('.n').textContent = '✓'; b.setAttribute('aria-disabled', 'true'); }
    else if (q.k === 'map') ans.innerHTML = '';
    else keys.forEach((b, i) => { b.setAttribute('aria-disabled', 'true'); const n = b.querySelector('.n'); if (i === q.right) { b.classList.add('ok'); n.textContent = '✓'; } else if (i === x) { b.classList.add('no', 'hit'); n.textContent = '✕'; } else b.classList.add('dim'); if (i === x && ok) b.classList.add('hit'); if (q.a[i].v || (q.a[i].flag && ans.classList.contains('flags'))) { const v = document.createElement('small'); v.textContent = q.a[i].v || q.a[i].t; (b.querySelector('span:last-of-type:not(.n)') || b.appendChild(document.createElement('span'))).append(v); } });
    const old = askBox.querySelector('.berry'); if (old) old.outerHTML = A.berry(ok ? 'happy' : 'sad', ok && s.streak > 4 ? 'cool' : '');
    drawTop(); const word = ok ? s.streak > 2 && s.streak % 5 === 0 ? `${s.streak} in a row!` : one(['Right!', 'Yes!', 'Exactly!', 'That’s it!', 'Well done!']) : s.shielded ? 'The shield saved you.' : one(['Not quite.', 'Good try.', 'Not this time.']);
    GS.say(`${word} ${ok ? '' : `The right answer: ${rightText() || (Q.C[q.target] || {}).name}. `}${note}${q.why || ''}`);
    if (s.quick && go) { s.timer = setTimeout(next, ok ? 520 : 1500); return; }
    fb.hidden = false; fb.className = ok ? 'good' : 'bad'; fb.innerHTML = `<p><b></b><span></span></p><button class="btn primary">${go && !(s.n && s.i + 1 >= s.n) ? 'Next ▶' : 'Finish 🏁'}</button>`; fb.querySelector('b').textContent = (ok ? '✓ ' : '✕ ') + word; fb.querySelector('span').textContent = note + (q.why || ''); const b = fb.querySelector('.btn'); b.onclick = next; b.focus({ preventScroll: true });
    if (fb.getBoundingClientRect().bottom > innerHeight) fb.scrollIntoView({ block: 'end', behavior: GS.calm() ? 'auto' : 'smooth' });
  }
  function next() { if (!S || !q || !q.done || performance.now() - q.at < 260) return; S.i++; if (S.over || S.n && S.i >= S.n) finish(); else if (S.between && S.between()) return; else nextQ(); }

  // ---------- the end ----------
  let done = null;
  function finish(again) { if (again) return done && done(); const s = S; if (!s) return; cancelAnimationFrame(s.raf); if (!s.counted) { s.counted = true; D.rounds++; save(); } done = () => s.end(); s.end(); }
  const missList = s => s.missed.length ? `<div class="miss" tabindex="0" role="group" aria-label="What went wrong">${s.missed.slice(-12).map(m => `<div>${esc(m.q)}<b>${esc(m.a)}</b></div>`).join('')}</div>` : '';
  function endCard(title, big, line, keys, more = '') {
    const ups = S && S.ups.length ? `<p>⭐ ${[...new Set(S.ups)].map(t => `${TOPICS[t].name}: level ${Q.levelOf(D.xp[t])}`).join(', ')}</p>` : ''; keys = keys.filter(Boolean); const map = { home: goHome }; keys.forEach(k => { map[k[0]] = k[2]; });
    pop(`<h2>${title}</h2><div class="big">${big}</div><p>${line}</p>${more}${ups}${S ? missList(S) : ''}<div class="row">${keys.map((k, i) => `<button class="btn ${i ? '' : 'primary'}" data-do="${k[0]}">${k[1]}</button>`).join('')}<button class="btn" data-do="home">🏠 All games</button></div>`.replace('All games', 'Menu'), map);
  }
  function best(s, id, line, mode) { const b = GS.best(id, s.score); GS.sfx(b.isNew ? 'win' : 'lose'); if (b.isNew && s.score > 4) GS.confetti(); GS.shareText = () => `I got ${s.score} ${line} in Quizberry`; endCard(b.isNew && !b.first ? 'A new best!' : s.score > 9 ? 'Well done!' : 'Good try!', s.score, line, [['again', '▶ Play again', () => begin(mode)]], b.isNew ? '' : `<p>Your best: ${b.best}</p>`); }
  function dailyCard(s) {
    const marks = D.marks.split(''), n = marks.filter(x => x === '1').length, date = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric' }); GS.shareText = null;
    pop(`<h2>Daily quiz, ${date}</h2><div class="big">${n}</div><p>of 10 right</p><div class="dots" style="margin:0 0 14px">${marks.map(x => `<i class="${x === '1' ? 'ok' : 'no'}">${x === '1' ? '✓' : '✕'}</i>`).join('')}</div>${s ? missList(s) : ''}<p>${D.streak > 1 ? `🔥 ${D.streak} days in a row. ` : ''}New questions tomorrow.</p><div class="row"><button class="btn primary" data-do="share">📤 Share the result</button><button class="btn" data-do="home">🏠 Menu</button></div>`, { home: goHome, share: async () => { const t = `Quizberry daily quiz, ${date}: ${n} of 10\n${marks.map(x => x === '1' ? '🟪' : '⬜').join('')}\n${location.href.split('#')[0]}`; try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); GS.toast('Copied. Paste it anywhere!'); } } catch (e) { /* closed the share window */ } dailyCard(s); } });
  }
  function learnMenu() {
    stop(); const n = Object.keys(D.miss).length;
    pop(`<h2>Learn</h2><p>What you get wrong comes back until you know it.</p><div class="row" style="display:grid;grid-template-columns:1fr 1fr;gap:9px">${n ? `<button class="btn primary" data-do="miss" style="grid-column:1/-1">↻ My ${n} mistake${n > 1 ? 's' : ''}</button>` : ''}${topics().map(t => `<button class="btn" data-do="${t}" style="font-size:15px;padding:8px">${TOPICS[t].ic} ${TOPICS[t].name}</button>`).join('')}<button class="btn" data-do="home" style="grid-column:1/-1">🏠 Menu</button></div>`, { home: goHome, miss: () => begin('learn', { ids: Object.keys(D.miss).reverse().slice(0, 40) }), ...Object.fromEntries(TIDS.map(t => [t, () => begin('learn', { topic: t })])) });
  }

  // ---------- pause, clock, keyboard ----------
  function pause() { if (!S || overlay.classList.contains('show')) return; S.paused = true; const s = S; pop(`<h2>Pause</h2><p>${s.mode === 'tower' ? 'Your floor is saved.' : 'Take your time.'}</p><div class="row"><button class="btn primary" data-do="on">▶ Go on</button>${s.mode === 'learn' && s.i ? '<button class="btn" data-do="end">🏁 Finish</button>' : ''}<button class="btn" data-do="home">🏠 Menu</button></div>`, { on: () => { s.paused = false; }, end: () => finish(), home: goHome }); }
  let lastT = 0; function tick(t) { requestAnimationFrame(tick); const dt = Math.min(.1, (t - lastT) / 1000); lastT = t; if (!S || S.mode !== 'clock' || S.paused || !q || q.done || !S.i || overlay.classList.contains('show')) return; const was = Math.ceil(S.left); S.left -= dt; if (Math.ceil(S.left) !== was) { if (S.left < 5 && S.left > 0) GS.tone(660, .05, 'square', .05); drawTop(); } else { const i = top.querySelector('.bar i'); if (i) i.style.transform = `scaleX(${Math.max(0, S.left / 60)})`; } if (S.left <= 0) { q.done = true; finish(); } }
  requestAnimationFrame(tick);
  GS.onAway(() => { if (S && S.mode === 'clock' && !(q && q.done && S.over)) pause(); });
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const open = overlay.classList.contains('show'), typing = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
    if (e.key === 'Escape') { if (open) { const on = card.querySelector('[data-do=on]') || card.querySelector('[data-do=home]'); if (on) on.click(); } else if (S) pause(); else if (!page.hidden) goHome(); return; }
    if (open || typing || play.hidden || !q || !S) return;
    if (/^[1-4]$/.test(e.key) && !q.done) { const b = ans.querySelectorAll('.a')[e.key - 1]; if (b) { e.preventDefault(); b.click(); } } else if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('button, a, canvas')) { e.preventDefault(); if (q.done) next(); else if (q.k === 'order' && order.length === 4) answer(order.slice()); } else if (e.key.toLowerCase() === 'p') pause(); else if (S.onKey) S.onKey(e.key.toLowerCase());
  });

  const api = { $, D, S: () => S, q: () => q, save, esc, one, start, extra, begin, stop, goHome, show, pop, close, nextQ, next, finish, endCard, fresh, draw, drawTop, answer, today, topics, ans, page, play, card, overlay, map: () => map };
  extra.start = {}; window.__t = api;
  addEventListener('DOMContentLoaded', () => { if (!home.innerHTML) goHome(); const h = location.hash; if (h.startsWith('#r=')) { const p = GS.unpack(h.slice(3)), ids = p && Array.isArray(p.r) ? p.r.filter(id => Q.byId.has(id)).slice(0, 10) : []; if (ids.length === 10) pop(`<h2>A friend sent you ten questions</h2><p>${p.s >= 0 && p.s <= 10 ? `They had ${Math.floor(p.s)} right. Can you do better?` : 'How many do you know?'}</p><div class="row"><button class="btn primary" data-do="go">▶ Play</button><button class="btn" data-do="home">🏠 Menu</button></div>`, { go: () => begin('ten', { ids, score: p.s >= 0 && p.s <= 10 ? Math.floor(p.s) : undefined }), home: goHome }); else GS.toast('This link is broken. Play a new round instead!'); } else if (h.startsWith('#q=') && extra.open) extra.open(h.slice(3)); if (/^#[rq]=/.test(h)) history.replaceState(null, '', location.pathname); });
  return api;
})();
