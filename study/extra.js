// Study Buddy: ▦ More (all the ways to study on one screen), 🗺 the mind map, 🔊 listening to your cards, and 📤 cards on paper or in another app.
(function () {
  'use strict';
  const K = window.Study.kit, M = window.StudyMemory, GS = window.GS, { esc } = K, X = window.StudyModes = window.StudyModes || {};
  const $ = (s, el) => el.querySelector(s), room = (box, name) => { box.innerHTML = `<h2 class="sr-only">${K.part()}</h2><div class="mode ${name}"></div>`; return box.lastChild; };
  const due = (p, c) => { const l = M.read(p.plan[c.id]); return !!l && l.due <= K.day(); };

  // ---------- ▦ every way to study. ✏️ EDIT: [tab, icon, name, one line about it] ----------
  const WAYS = [
    ['Learn it', [['learn', '🧠', 'Learn', 'Until you know every card'], ['cards', '🃏', 'Flashcards', 'Turn them round, one by one'], ['map', '🗺', 'Mind map', 'See how it all fits together'], ['listen', '🔊', 'Listen', 'Your cards out loud, hands free'], ['read', '📖', 'Read', 'The texts themselves']]],
    ['Test yourself', [['test', '📋', 'Practice test', 'Like a real one, with a score'], ['dump', '💡', 'Brain dump', 'Write down all you remember'], ['quiz', '❓', 'Quiz', 'Quick questions, answers right away'], ['write', '✍️', 'Write', 'Type every word yourself'], ['practice', '🧮', 'Math practice', 'New problems, as many as you like']]],
    ['Play', [['tower', '🏗', 'Tower duel', 'Against a friend, here or by link'], ['match', '🎯', 'Match', 'Find the pairs, as fast as you can']]],
    ['Get ready', [['plan', '📅', 'Plan for a test', 'What to do each day, in 10 minutes'], ['take', '📤', 'Print or take along', 'Cards on paper or in another app']]],
  ];
  function more(box, o) {
    const el = room(box, 'moreways'), p = K.prog(o.key), cards = o.items.map(i => i.card), n = cards.length, known = cards.filter(c => p.known[c.id]).length, wait = cards.filter(c => due(p, c)).length, tests = Array.isArray(p.tests) ? p.tests : [], tower = GS.best('study-tower');
    const has = id => id === 'plan' || !!document.getElementById('tab-' + id), log = K.store.get('study-log', {}) || {}, week = [6, 5, 4, 3, 2, 1, 0].map(k => +log[K.day() - k] || 0), sum = week.reduce((a, b) => a + b, 0), top = Math.max(...week, 1);
    const note = { learn: known ? `${known} of ${n} learned` : '', test: tests.length ? `Last time ${tests[tests.length - 1].pct}%` : '', dump: p.dump && p.dump.n ? `Your best: ${p.dump.best} of ${p.dump.n}` : '', quiz: p.quizBest != null ? `Your best: ${p.quizBest}%` : '', match: p.matchBest != null ? `Your best: ${(+p.matchBest).toFixed(1)} seconds` : '', tower: tower ? `Your best: ${tower} floors` : '' };
    const next = !n ? null : wait ? ['learn', '🔁', `Look back at ${wait} card${wait === 1 ? '' : 's'}`, 'It\'s the right moment: just before you\'d forget them'] : known < n * .6 ? ['learn', '🧠', known ? 'Go on learning' : 'Start with Learn', known ? `${known} of ${n} cards learned so far` : `${n} cards, seven at a time`] : !tests.length || tests[tests.length - 1].pct < 80 ? ['test', '📋', 'Take a practice test', 'You know enough to try a real one'] : known < n ? ['learn', '🧠', 'Learn the last ones', `Only ${n - known} to go`] : ['dump', '💡', 'Try a brain dump', 'Can you write it all down from memory?'];
    el.innerHTML = `${next ? `<button class="nextup" data-w="${next[0]}"><span class="ic" aria-hidden="true">${next[1]}</span><span><small>A good next step</small><b>${next[2]}</b><span>${next[3]}</span></span><i aria-hidden="true">→</i></button>` : ''}
      ${WAYS.map(([h, l]) => `<h3>${h}</h3><div class="ways">${l.filter(w => has(w[0])).map(([id, ic, name, line]) => `<button data-w="${id}"><span class="ic" aria-hidden="true">${ic}</span><span><b>${name}</b><small>${line}</small>${note[id] ? `<small class="yours">${note[id]}</small>` : ''}</span></button>`).join('')}</div>`).join('')}
      ${sum ? `<div class="week"><div class="wk" aria-hidden="true">${week.map(x => `<i style="height:${x ? 8 + 34 * x / top : 4}px" class="${x ? 'on' : ''}"></i>`).join('')}</div><p><b>${sum}</b> question${sum === 1 ? '' : 's'} answered in the last 7 days</p></div>` : ''}`;
    el.onclick = e => { const b = e.target.closest('[data-w]'); if (!b) return; GS.sfx('click'); if (b.dataset.w === 'plan') { history.pushState({}, '', location.pathname + '#plan'); K.side('plan', { id: 'new', key: o.key }); } else { K.setTab(b.dataset.w); scrollTo(0, 0); } };
  }

  // ---------- 🗺 the mind map: the topic in the middle, its parts around it, and the key words where they belong ----------
  const COLORS = ['#1f66d6', '#b3470b', '#177a45', '#8a3fc7', '#c2255c', '#0b7285', '#86590a', '#4b5fc9'];   // (white letters are easy to read on all of them)
  function branches(set) {
    const T = set.terms.filter(t => !t.main), used = new Set(), out = [], low = s => String(s).toLowerCase(), inIt = (text, w) => new RegExp(`(^|[^a-z])${low(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/e?s$/, '')}(e?s)?([^a-z]|$)`).test(text), say = x => (typeof x === 'string' ? x : x.t || x.text || '');
    for (const o of (set.notes.outline || []).slice(0, 12)) {
      const pts = (o.points || []).map(say), text = low(pts.join(' ')), l = []; for (const t of T) if (l.length < 5 && !used.has(t.term) && inIt(text, t.term)) { used.add(t.term); l.push({ w: t.term, d: t.def, x: pts.find(q => inIt(low(q), t.term)) || '' }); }
      if (l.length < 3) for (const f of set.facts) if (l.length < 3 && f.type !== 'term' && !used.has(f.answer) && pts.some(q => q === f.text)) { used.add(f.answer); l.push({ w: f.answer, d: f.text, x: '' }); }
      if (l.length && out.length < 6) out.push({ t: o.title, l });
    }
    const rest = T.filter(t => !used.has(t.term)); for (let k = 0; k < rest.length && out.length < (out.length > 3 ? 7 : 6) && k < 18; k += 6) out.push({ t: k ? 'And these' : out.length ? 'More key words' : 'Key words', l: rest.slice(k, k + 6).map(t => ({ w: t.term, d: t.def, x: '' })) });
    const time = (set.notes.timeline || []).slice(0, 6); if (time.length > 2) out.push({ t: 'Timeline', l: time.map(x => ({ w: String(x.year), d: say(x), x: '' })) }); return out;
  }
  function map(box, o) {
    const el = room(box, 'mapmode'), set = o.items.length ? o.items[0].set : K.cur.set, L = branches(set); let hide = false, seen = new Set(), at = null;
    if (L.length < 2) { el.innerHTML = '<div class="note"><h3>🗺 Mind map</h3><p>There\'s too little in this set for a map. Sets with notes and key words have one.</p></div>'; return; }
    const leaf = (b, l, i, k) => { const id = `${i}-${k}`, q = hide && !seen.has(id); return `<button data-l="${id}" class="${at === id ? 'at' : ''}${q ? ' q' : ''}">${q ? '?' : esc(l.w)}</button>`; };
    const branch = (b, i) => `<div class="br" style="--c:${COLORS[i % COLORS.length]}"><b>${esc(b.t)}</b><div>${b.l.map((l, k) => leaf(b, l, i, k)).join('')}</div></div>`;
    function draw() {
      const half = Math.ceil(L.length / 2);
      el.innerHTML = `<div class="row maptools"><button class="btn" data-a="hide" aria-pressed="${hide}">${hide ? '👁 Show all words' : '🙈 Hide the words'}</button><button class="btn" data-a="pic">🖼 Save as a picture</button></div><p class="muted small mapsay">${hide ? 'What belongs here? Think of it first, then tap the block.' : 'Tap a word to see what it means.'}</p>
        <div class="map"><svg aria-hidden="true"></svg><div class="side l">${L.slice(half).map((b, i) => branch(b, i + half)).join('')}</div><div class="hub">${esc(set.title)}</div><div class="side r">${L.slice(0, half).map(branch).join('')}</div></div><div class="mapcard" aria-live="polite"></div>`; lines(); card();
    }
    const spots = () => { const m = $('.map', el), r0 = m.getBoundingClientRect(), R = x => { const r = x.getBoundingClientRect(); return { x: r.left - r0.left, y: r.top - r0.top, w: r.width, h: r.height, t: x.textContent }; }; return { W: r0.width, H: r0.height, hub: R($('.hub', m)), br: [...m.querySelectorAll('.br')].map(b => ({ c: b.style.getPropertyValue('--c'), b: R($('b', b)), l: [...b.querySelectorAll('button')].map(R) })) }; };
    const wires = s => s.br.flatMap(b => {   // from the middle to each part, and from the part to its words
      const mid = r => r.x + r.w / 2, left = mid(b.b) < mid(s.hub), one = s.W < 640, out = [], cv = (x1, y1, x2, y2, w) => out.push({ c: b.c, w, p: [x1, y1, one && w > 3 ? x1 : (x1 + x2) / 2, one && w > 3 ? y2 : y1, one && w > 3 ? x1 : (x1 + x2) / 2, y2, x2, y2] });
      if (one) cv(18, s.hub.y + s.hub.h - 4, b.b.x + 4, b.b.y + b.b.h / 2, 4); else cv(mid(s.hub), s.hub.y + s.hub.h / 2, left ? b.b.x + b.b.w - 4 : b.b.x + 4, b.b.y + b.b.h / 2, 5);
      for (const l of b.l) { const a = mid(l) < mid(b.b); cv(a ? b.b.x + 4 : b.b.x + b.b.w - 4, b.b.y + b.b.h / 2, a ? l.x + l.w - 3 : l.x + 3, l.y + l.h / 2, 2.5); } return out;
    });
    function lines() { const s = spots(), v = $('svg', el); v.setAttribute('viewBox', `0 0 ${s.W} ${s.H}`); v.innerHTML = wires(s).map(w => `<path d="M${w.p[0]} ${w.p[1]}C${w.p.slice(2).map(n => n.toFixed(1)).join(' ')}" stroke="${w.c}" stroke-width="${w.w}"/>`).join(''); }
    function card() { const c = $('.mapcard', el); if (!at) { c.innerHTML = ''; return; } const [i, k] = at.split('-').map(Number), l = L[i].l[k]; c.innerHTML = `<div class="note" style="border-left:7px solid ${COLORS[i % COLORS.length]}"><h3>${esc(l.w)}</h3><p>${esc(l.d)}</p>${l.x && l.x !== l.d ? `<p class="muted">${esc(l.x)}</p>` : ''}</div>`; }
    function picture() {   // the same map, drawn into a picture you can keep or print
      const s = spots(), cv = document.createElement('canvas'), c = cv.getContext('2d'), z = 2, css = getComputedStyle(document.documentElement), col = n => css.getPropertyValue(n).trim(), pad = 24; cv.width = (s.W + pad * 2) * z; cv.height = (s.H + pad * 2) * z; c.scale(z, z); c.fillStyle = col('--bg'); c.fillRect(0, 0, cv.width, cv.height); c.translate(pad, pad); c.lineCap = 'round';
      for (const w of wires(s)) { c.strokeStyle = w.c; c.lineWidth = w.w; c.beginPath(); c.moveTo(w.p[0], w.p[1]); c.bezierCurveTo(...w.p.slice(2)); c.stroke(); }
      const put = (r, bg, fg, font, px) => { c.fillStyle = bg; c.beginPath(); c.roundRect(r.x, r.y, r.w, r.h, 11); c.fill(); c.fillStyle = fg; c.font = `${font} ${px}px Rubik, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; const out = []; let line = ''; for (const w of r.t.split(' ')) { if (line && c.measureText(line + ' ' + w).width > r.w - 18) { out.push(line); line = w; } else line = line ? line + ' ' + w : w; } out.push(line); out.forEach((t, i) => c.fillText(t, r.x + r.w / 2, r.y + r.h / 2 + (i - (out.length - 1) / 2) * px * 1.25)); };
      put(s.hub, col('--gold'), col('--on-gold'), 700, 20); for (const b of s.br) { put(b.b, b.c, '#fff', 600, 16); for (const l of b.l) put(l, col('--surface'), col('--text'), 500, 15.5); }
      cv.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${set.title} - mind map.png`.replace(/[\\/:*?"<>|]/g, ' '); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); }); GS.toast('🖼 Picture saved');
    }
    el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a;
      if (a === 'hide') { hide = !hide; seen = new Set(); at = null; draw(); $('[data-a="hide"]', el).focus({ preventScroll: true }); GS.sfx('click'); } else if (a === 'pic') picture();
      else if (b.dataset.l) { at = b.dataset.l; seen.add(at); const [i, k] = at.split('-').map(Number); el.querySelectorAll('.at').forEach(x => x.classList.remove('at')); b.classList.add('at'); b.classList.remove('q'); b.textContent = L[i].l[k].w; GS.sfx(hide ? 'pop' : 'click'); lines(); card(); const c = $('.mapcard', el); if (c.getBoundingClientRect().bottom > innerHeight) c.scrollIntoView({ block: 'nearest', behavior: GS.calm() ? 'auto' : 'smooth' }); if (hide && seen.size === L.reduce((n, x) => n + x.l.length, 0)) { GS.sfx('win'); GS.toast('That was the whole map!'); } }
    };
    draw(); const ro = new ResizeObserver(() => { if (!el.isConnected) ro.disconnect(); else lines(); }); ro.observe($('.map', el)); if (document.fonts) document.fonts.ready.then(() => { if (el.isConnected) lines(); });
  }

  // ---------- 🔊 listen: the question, time to think, the answer. For on the bus or while you tidy your room ----------
  function listen(box, o) {
    const el = room(box, 'listen'), synth = window.speechSynthesis, P = K.prefs, p = K.prog(o.key), todo = o.items.filter(i => !p.known[i.card.id]), own = o.key.startsWith('own:');
    if (!synth) { el.innerHTML = '<div class="note"><h3>🔊 Listen</h3><p>This browser can\'t read out loud, sorry.</p></div>'; return; }
    P.gap = P.gap || 4; let L = P.listenAll || !todo.length ? o.items : todo, k = 0, on = false, side = 0, run = 0, lock = null; const waits = new Set();
    const voices = () => synth.getVoices(), say = (t, lang) => new Promise(done => { const u = new SpeechSynthesisUtterance(String(t).replace(/_{3,}/g, ' blank ').slice(0, 400)); u.rate = P.rate || 1; const v = lang && voices().find(v => v.name === lang); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-US'; let over = false; const end = () => { if (!over) { over = true; done(); } }; u.onend = end; u.onerror = end; synth.speak(u); setTimeout(() => { if (!synth.speaking) end(); }, 1500 + String(t).length * 75); setTimeout(end, 4000 + String(t).length * 160); });
    const rest = ms => new Promise(r => { const t = setTimeout(() => { waits.delete(t); r(); }, ms); waits.add(t); });
    const draw = () => {
      const c = L[k].card; el.innerHTML = `<div class="note lis"><div class="qtop"><span>Card ${k + 1} of ${L.length}</span><span>${side ? 'The answer' : on ? 'Think of the answer…' : 'Press play'}</span></div><div class="bar"><i style="width:${100 * k / L.length}%"></i></div><div class="lcard" aria-live="off"><div class="big">${esc(c.front)}</div>${side ? `<hr><div>${esc(c.back)}</div>` : `<div class="think">${on ? `<i style="animation-duration:${P.gap}s"></i>` : ''}</div>`}</div>
        <div class="cardnav"><button class="btn" data-a="back" aria-label="Card before">⏮</button><button class="btn primary" data-a="play">${on ? '⏸ Pause' : '▶ Play'}</button><button class="btn" data-a="next" aria-label="Next card">⏭</button></div></div>
        <div class="setup lset"><div><div class="lbl">Time to think</div><div class="seg">${[2, 4, 7].map(s => `<button data-gap="${s}" class="${P.gap === s ? 'on' : ''}">${s} seconds</button>`).join('')}</div></div><div><div class="lbl">Speed</div><div class="seg">${[[.8, 'Slow'], [1, 'Normal'], [1.2, 'Fast']].map(([r, t]) => `<button data-rate="${r}" class="${(P.rate || 1) === r ? 'on' : ''}">${t}</button>`).join('')}</div></div>
        <div><div class="lbl">Which cards</div><div class="seg"><button data-all="" class="${L === todo ? 'on' : ''}"${todo.length ? '' : ' disabled'}>Not known yet (${todo.length})</button><button data-all="1" class="${L === todo ? '' : 'on'}">All (${o.items.length})</button></div></div>${own && voices().length ? `<label class="lbl">Voice for the words<select data-voice class="line"><option value="">English</option>${voices().map(v => `<option value="${esc(v.name)}"${v.name === P.voice ? ' selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('')}</select></label>` : ''}</div>`;
    };
    const stop = () => { run++; on = false; waits.forEach(clearTimeout); waits.clear(); synth.cancel(); if (lock) { lock.release().catch(() => {}); lock = null; } };
    async function play() {
      stop(); const me = run; on = true; try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(l => { if (run === me) lock = l; else l.release(); }, () => {}); } catch (e) {}   // (the screen stays on)
      while (on && run === me && el.isConnected) { side = 0; draw(); await say(L[k].card.front, own ? P.voice : ''); if (run !== me) return; await rest(P.gap * 1000); if (run !== me || !el.isConnected) break; side = 1; draw(); await say(L[k].card.back); if (run !== me) return; await rest(1300); if (run !== me) return; k = (k + 1) % L.length; K.count(1); }
      if (run === me) stop();
    }
    el.onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset, was = on; if (d.a === 'play') { if (on) { stop(); draw(); } else play(); } else if (d.a) { k = (k + (d.a === 'next' ? 1 : -1) + L.length) % L.length; side = 0; if (was) play(); else draw(); } else { if (d.gap) P.gap = +d.gap; else if (d.rate) P.rate = +d.rate; else if ('all' in d) { P.listenAll = !!d.all; L = d.all ? o.items : todo; k = 0; side = 0; } K.savePrefs(); if (was && 'all' in d) play(); else draw(); } const f = d.a && $(`[data-a="${d.a}"]`, el); if (f) f.focus({ preventScroll: true }); };
    el.onchange = e => { if ('voice' in e.target.dataset) { P.voice = e.target.value; K.savePrefs(); } };
    const gone = new MutationObserver(() => { if (!el.isConnected) { stop(); gone.disconnect(); } }); gone.observe(box, { childList: true }); addEventListener('popstate', stop, { once: true }); if (L.length) draw(); else el.innerHTML = '<div class="note"><p>No cards here yet.</p></div>';
  }

  // ---------- 📤 take your cards along ----------
  function take(box, o) {
    const el = room(box, 'take'), p = K.prog(o.key), name = o.items.length ? o.items[0].name : 'Cards'; let what = 'all';
    const list = () => o.items.filter(i => what === 'all' || what === 'todo' && !p.known[i.card.id] || what === 'term' && i.card.kind === 'term').map(i => [i.card.front, i.card.back]), flat = s => String(s).replace(/\s+/g, ' ').trim();
    const draw = () => { const n = list().length; el.innerHTML = `<div class="note"><h3>📤 Print or take along</h3><div class="seg">${[['all', 'All cards'], ['term', 'Key words'], ['todo', 'Not known yet']].map(([k, t]) => `<button data-k="${k}" class="${what === k ? 'on' : ''}" aria-pressed="${what === k}">${t}</button>`).join('')}</div><p class="muted" style="margin-top:12px">${n} card${n === 1 ? '' : 's'}</p>
      <div class="ways">${[['paper', '🖨️', 'Paper cards', 'Cut them out and fold them in the middle'], ['anki', '🗃', 'A file for Anki', 'Open it there with File, Import'], ['copy', '📋', 'Copy as a list', 'Paste it into any app that takes a list'], ['csv', '📊', 'A table (CSV)', 'For Excel, Sheets and others']].map(([a, ic, t, l]) => `<button data-a="${a}"${n ? '' : ' disabled'}><span class="ic" aria-hidden="true">${ic}</span><span><b>${t}</b><small>${l}</small></span></button>`).join('')}</div></div>`; };
    el.onclick = async e => {
      const b = e.target.closest('button'); if (!b) return; if (b.dataset.k) { what = b.dataset.k; draw(); return; } const L = list(), a = b.dataset.a;
      if (a === 'paper') K.sheet(`<div class="cut">${L.map(([f, r]) => `<div><span>${esc(f)}</span><span>${esc(r)}</span></div>`).join('')}</div>`);
      else if (a === 'anki') { K.file(`${name} for Anki.txt`, `#separator:tab\n#html:false\n#deck:${flat(name)}\n${L.map(c => c.map(flat).map(s => (/["]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)).join('\t')).join('\n')}\n`); GS.toast('⬇ File saved. In Anki: File, then Import', 3200); }
      else if (a === 'csv') { K.file(`${name}.csv`, '\ufeff' + L.map(c => c.map(s => { s = flat(s); return `"${(/^[=+\-@]/.test(s) ? "'" : '') + s.replace(/"/g, '""')}"`; }).join(',')).join('\r\n'), 'text/csv'); GS.toast('⬇ Table saved'); }
      else { try { await navigator.clipboard.writeText(L.map(c => c.map(flat).join('\t')).join('\n')); GS.toast(`📋 ${L.length} cards copied, a tab between word and meaning`, 2800); } catch (er) { GS.toast('Couldn\'t copy, sorry'); } }
    };
    draw();
  }
  Object.assign(X, { more, map, listen, take });
})();
