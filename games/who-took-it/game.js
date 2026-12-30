'use strict';
/* The office: menu, start and end of a case, hints, points, saving. The notebook itself is in book.js. */
const GAME = (() => {
  const $ = id => document.getElementById(id), KEY = 'who-took-it', esc = BOOK.esc, sheet = $('sheet');
  // ✏️ EDIT: the five levels and the ranks (from how many points on)
  const LEVELS = [null, ['Easy', 'Who was where?'], ['Medium', 'And who had what?'], ['Tricky', 'Left and right, before and after'], ['Hard', 'One of them is lying'], ['Very hard', 'Five suspects, a liar and torn notes']];
  const RANKS = [[0, 'Intern'], [30, 'Helper'], [90, 'Junior detective'], [200, 'Detective'], [400, 'Senior detective'], [700, 'Inspector'], [1100, 'Chief inspector'], [1700, 'Master detective'], [2600, 'Legend of Puddle Hill']];
  const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {}, load = () => { const d = obj(GS.store.get(KEY, {})); for (const k of ['done', 'days', 'tales', 'open', 'seen']) d[k] = obj(d[k]); const ok = x => Array.isArray(x) && x[0] >= 1 && x[0] <= 3 && x[1] >= 0; for (const k in d.done) if (!ok(d.done[k])) delete d.done[k]; for (const k in d.days) { d.days[k] = obj(d.days[k]); for (const j in d.days[k]) if (!ok(d.days[k][j])) delete d.days[k][j]; } d.pts = +d.pts || 0; d.more = +d.more || 0; return d; };
  let D = load(), G = null, timer = 0, worker = null; const save = () => GS.store.set(KEY, D);
  const today = () => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; }, shift = (d, n) => { const t = new Date(d + 'T12:00'); t.setDate(t.getDate() + n); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; }, dayNo = d => Math.round((new Date(d + 'T12:00Z') - new Date('2026-01-01T12:00Z')) / 864e5);
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, paws = n => '🐾'.repeat(n);
  // one missed day doesn't break the streak, two do
  function streak() { let n = 0, off = 0; for (let i = 0; off < 2 && i < 4000; i++) if (Object.keys(obj(D.days[shift(today(), -i)])).length) { n++; off = 0; } else if (i) off++; return n; }
  const solvedCount = () => Object.keys(D.done).length + Object.values(D.days).reduce((a, d) => a + Object.keys(obj(d)).length, 0) + D.more, rank = () => { let r = 0; RANKS.forEach((x, i) => { if (D.pts >= x[0]) r = i; }); return r; };

  // ---- which case is it? c12 ready case, d2026-12-30e / …h case of the day, x5-123 one more, own… made by somebody ----
  const FIRST = () => CASE.dress({ n: 3, k: 1, lies: false, liar: -1, lv: 1, seed: 7, score: 2, cols: ['who', 'place'], who: ['mia', 'otto', 'zed'], theme: 'house', loot: 'cake', places: ['garden', 'kitchen', 'bath'], things: [], hour: 3, S: [[0, 1, 2], [0, 2, 1]], goal: [1, 1],
    clues: [{ t: 'in', a: [0, 0], c: 1, m: 1, by: 0 }, { t: 'in', a: [1, 2], c: 0, m: 2, see: 'glasses', by: -1 }, { t: 'in', a: [0, 2], c: 1, m: 3, by: 2 }] }, {});
  const lvOf = n => Math.ceil(n / 20), small = n => n > 1 && n < 8 ? { over: { n: 3, clues: 4, score: [2, 6] } } : {};
  function find(id, ok) {
    if (id === 'c1') return ok(FIRST()); let m;
    if ((m = /^c(\d+)$/.exec(id)) && m[1] <= 100) { const n = +m[1], lv = lvOf(n); return ok(CASE.build(SEEDS.c[lv][(n - 1) % 20 - (lv === 1 ? 1 : 0)], lv, { ...small(n), once: 1 })); }
    if ((m = /^d(\d{4}-\d\d-\d\d)([eh])$/.exec(id))) { const l = SEEDS[m[2]], i = ((dayNo(m[1]) % l.length) + l.length) % l.length; return ok(CASE.build(l[i], m[2] === 'e' ? (i % 3 === 2 ? 3 : 2) : i % 2 ? 5 : 4, { once: 1 })); }
    if ((m = /^x([1-5])-(\d+)$/.exec(id))) {
      const lv = +m[1], here = () => ok(CASE.build(+m[2], lv)); GS.toast('Potato is looking for a new case …');
      try { worker = worker || new Worker('maker-worker.js'); worker.onmessage = e => e.data ? ok(CASE.dress(e.data, e.data.marks)) : here(); worker.onerror = () => { worker = null; here(); }; worker.postMessage([+m[2], lv]); } catch (e) { setTimeout(here, 30); } return;
    }
    if (id === 'own' && window.MAKER) return ok(MAKER.current());
    ok(null);
  }
  const label = id => id[0] === 'c' ? `Case ${id.slice(1)}` : id[0] === 'd' ? (id.slice(1, 11) === today() ? 'Today’s case' : id.slice(1, 11)) : id === 'own' ? 'Homemade case' : 'One more case', starOf = id => id[0] === 'c' ? D.done[id] : id[0] === 'd' ? obj(D.days[id.slice(1, 11)])[id[11]] : null;

  // ---- the menu ----
  function scene(place, who, big, extra = '') { const w = big ? Math.min(1100, $('home').clientWidth || innerWidth - 28) : Math.min(540, innerWidth - 20), h = big ? Math.max(150, Math.min(240, innerHeight * .3)) : Math.max(130, Math.min(210, innerHeight * .27)), W = Math.round(Math.max(120, 100 * w / h)); return `<div class="scene">${ART.room(place, W)}<div class="cast">${who.map(b => ART.body(PEOPLE[b.id || b].look, b)).join('')}</div>${extra}</div>`; }
  const next = () => { for (let i = 1; i <= 100; i++) if (!D.done['c' + i]) return i; return 0; };
  function menu() {
    const n = next(), open = Object.keys(D.open).reverse().find(k => k !== 'own' && (k[0] !== 'd' || k.slice(1, 11) === today())), fresh = !Object.keys(D.done).length && !open, r = rank(), up = RANKS[r + 1], day = obj(D.days[today()]), s = streak(), lv = D.lv || lvOf(n || 100);
    $('rank').innerHTML = `<div class="chip"><small>You are</small><b>${RANKS[r][1]}</b></div><div class="chip"><small>${up ? 'Next rank' : 'Points'}</small><b>${D.pts}${up ? ' / ' + up[0] : ''}</b></div>`;
    const go = open || (n ? 'c' + n : 'x5');
    $('tab-cases').innerHTML = `<section class="hero">${scene('kitchen', ['mia', 'gus', 'rosa', 'zed'], true, `<div class="loot">${ART.pic('pies')}</div>`)}<div class="txt"><div><h2>${fresh ? 'Somebody took the cake!' : open ? 'Your case is still open' : n ? 'The next case is waiting' : 'You solved all 100 cases!'}</h2><p>${fresh ? 'Read what people say, look closely, and find out who it was.' : `${solvedCount()} solved so far${s > 1 ? `, ${s} days in a row` : ''}.`}</p></div><button class="btn gold" data-go="${go}">▶ ${fresh ? 'Find the thief' : open ? 'Go on: ' + label(open) : n ? 'Case ' + n : 'One more case'}</button></div></section>
      <div class="days">${[['e', 'Case of the day', 'Easy, the same one for everybody'], ['h', 'Hard case of the day', 'Somebody is lying']].map(([k, t, l]) => `<button class="big-key${day[k] ? ' on' : ''}" data-go="d${today()}${k}"><span class="ic">${k === 'e' ? '📅' : '🎭'}</span><span><b>${t}</b><small>${day[k] ? `Solved in ${mmss(day[k][1])} ${paws(day[k][0])}` : l}</small></span></button>`).join('')}</div>
      <h2 class="sect">100 cases</h2><div class="seg menu" id="lvs" role="group" aria-label="Level">${[1, 2, 3, 4, 5].map(i => `<button data-lv="${i}" class="${i === lv ? 'on' : ''}" aria-pressed="${i === lv}" aria-label="Level ${i}: ${LEVELS[i][0]}">${i}</button>`).join('')}</div>
      <p><b>${LEVELS[lv][0]}</b> <span class="muted">${LEVELS[lv][1]}</span></p><div class="nums">${Array.from({ length: 20 }, (_, i) => { const k = (lv - 1) * 20 + i + 1, d = D.done['c' + k]; return `<button data-go="c${k}" class="${d ? 'won' : ''}${k === n ? ' now' : ''}" aria-label="Case ${k}${d ? ', solved, ' + d[0] + ' of 3 paws' : ''}">${k}${d ? `<i style="--n:${d[0]}"></i>` : ''}</button>`; }).join('')}</div>
      <div class="row" style="margin-top:16px"><button class="btn" data-more="${lv}">🎲 One more case like these</button></div>`;
  }
  function tab(t) { $('menu').querySelectorAll('button').forEach(b => { const on = b.dataset.tab === t; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); for (const x of ['cases', 'stories', 'board', 'make']) $('tab-' + x).hidden = x !== t; if (t === 'cases') menu(); else dispatchEvent(new CustomEvent('wt-tab', { detail: t })); }

  // ---- a case: the start card, the notebook, the accusation, the end ----
  function show(html, cls = '') { sheet.className = 'sheet ' + cls; const was = sheet.open && sheet.contains(document.activeElement) ? BOOK.mark(document.activeElement) : ''; sheet.innerHTML = html; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; const b = (was && sheet.querySelector(was)) || sheet.querySelector('.primary, .gold:not([disabled])') || sheet.querySelector('button'); if (b) b.focus({ preventScroll: true }); }
  // ✏️ EDIT: what's new in a level, on the start card of its first case
  const NEW = { c21: 'New: everybody also had a thing with them. That’s the second column in your notebook.', c41: 'New: times! And “left” and “right” are like on the map.', c61: 'New: one of them lies! Two people can’t both be right? Then one of these two is the liar. Mark the liar in the last column.', c81: 'New: torn notes. One of the two sentences on them is true, the other one is wrong.' };
  function start(id) {
    if (id === 'x5') id = 'x5-' + (Date.now() % 1e6);
    find(id, P => {
      if (!P) return GS.toast('This case can’t be opened.');
      const I = CASE.intro(P); G = Object.assign({ P, id, title: I.title, undo: [], used: 0, t: 0, hints: 0, wrong: 0 }, BOOK.blank(P)); const o = obj(D.open[id]);
      try { if (o.M && o.M.length === P.k + 1 && o.M.every(r => r.length === P.n) && o.seed === P.seed) for (const k of ['M', 'Y', 'LM', 'LY', 'used', 't', 'hints', 'wrong', 'clue']) if (o[k] !== undefined) G[k] = o[k]; BOOK.derive(G); } catch (e) { Object.assign(G, BOOK.blank(P)); }
      if (!(G.clue < P.clues.length)) G.clue = 0; const again = o.t > 0; GS.played(KEY);
      if (id === 'c1' && !again) return enter();   // (the very first one starts at once, Potato explains it on the way)
      show(`${scene(P.places[P.goal[0] === 1 ? P.goal[1] : 0], P.who)}<div class="in"><h2>${esc(I.title)}</h2><p>${esc(I.start)}</p><p>${esc(I.where)} <b>${esc(I.ask)}</b></p>${NEW[id] ? `<p class="fresh"><b>${NEW[id]}</b></p>` : ''}${I.rules.filter(Boolean).map(r => `<p class="rule">${esc(r)}</p>`).join('')}<div class="row"><button class="btn primary" data-s="enter">▶ ${again ? 'Go on' : 'Start'}</button><button class="btn" data-s="close">Not now</button></div></div>`);
    });
  }
  function enter() {
    if (sheet.open) sheet.close(); $('home').hidden = true; $('play').hidden = false; document.body.classList.add('playing'); document.body.classList.toggle('calm', GS.calm()); $('play').classList.toggle('first', G.id === 'c1'); scrollTo(0, 0);
    BOOK.open(G, onChange); coach(); clearInterval(timer); timer = setInterval(tick, 1000); clock(); GS.say(CASE.intro(G.P).ask); const me = $('book').querySelector('.sel'); if (me) me.focus({ preventScroll: true });
    GS.shareText = () => `I’m solving “${G.title}” in Who Took It`;
  }
  const tick = () => { if (!document.hidden && !sheet.open && G) { G.t++; clock(); if (G.t % 10 === 0) keep(); } }, clock = () => { const s = $('play').querySelector('.ttl small'); if (s) s.textContent = `${label(G.id)} · ${mmss(G.t)}`; };
  function keep() { if (!G || G.over) return; const o = { seed: G.P.seed }; for (const k of ['M', 'Y', 'LM', 'LY', 'used', 't', 'hints', 'wrong', 'clue']) o[k] = G[k]; delete D.open[G.id]; D.open[G.id] = o; const ks = Object.keys(D.open); while (ks.length > 5) delete D.open[ks.shift()]; save(); }
  function onChange() { keep(); coach(); $('hint').hidden = true; if (!G.said && !G.broken && LOGIC.solved(G.N) && (!G.P.lies || LOGIC.one(G.D))) { G.said = true; GS.toast('The notebook is full. Do you know who it was?'); } }
  function leave() { const own = G && G.id === 'own' && window.MAKER && MAKER.M; keep(); clearInterval(timer); G = null; if (sheet.open) sheet.close(); $('play').hidden = true; $('play').innerHTML = ''; $('home').hidden = false; document.body.classList.remove('playing'); GS.shareText = null; tab(own ? 'make' : 'cases'); scrollTo(0, 0); }

  // ---- Potato helps: first a small push, then the whole thought, then he writes it down ----
  function bark() { if (GS.muted) return; GS.tone(420, .07, 'sawtooth', .05, 0, 210); GS.tone(380, .09, 'sawtooth', .05, .13, 180); }
  function potato(html, btns = '') { const h = $('hint'); h.innerHTML = `${ART.dog()}<p>${html}</p><div class="row">${btns}<button class="btn" data-h="ok">OK</button></div>`; h.hidden = false; h.scrollTop = 0; const b = h.querySelector('button'); if (b) b.focus({ preventScroll: true }); GS.say(h.querySelector('p').textContent); }
  function hint(deep) {
    const { P, N, D: liar } = G; BOOK.shut(); bark();
    for (let c = 1; c <= P.k; c++) for (let p = 0; p < P.n; p++) if (!(N[c][p] >> P.S[c][p] & 1)) { const bad = []; for (let d = 1; d <= P.k; d++) for (let q = 0; q < P.n; q++) if (G.M[d][q] >> P.S[d][q] & 1 || (G.Y[d][q] >= 0 && G.Y[d][q] !== P.S[d][q])) bad.push([d, q]); const [d, q] = bad[0] || [c, p]; BOOK.select(q, d); return potato(`Something in the notebook isn’t right. Look at <b>${esc(BOOK.name(q))}</b> again.`, '<button class="btn primary" data-h="clean">Clean that up</button>'); }
    if (P.lies && !(liar >> P.liar & 1)) return potato('Something isn’t right with the liar. Think about that again.', '<button class="btn primary" data-h="clean">Clean that up</button>');
    const s = LOGIC.step(P, N, liar); if (!s) return potato('Everything is in your notebook. You know who it was!');
    const t = CASE.thought(P, N, s); G.step = s; G.hints++; if (s.cl >= 0 && G.clue !== s.cl) { const h = G.hints; BOOK.clue(s.cl, true); G.hints = h; }
    if (deep) potato(esc(t.why), '<button class="btn primary" data-h="write">Write it down</button>'); else potato(esc(t.where), '<button class="btn primary" data-h="more">Tell me more</button>');
  }
  function onHint(a) {
    if (a === 'more') return hint(true); if (a === 'seen') { D.seen[G.id] = 1; save(); coach(); return BOOK.size(); } $('hint').hidden = true;
    if (a === 'write' && G.step) { const s = G.step; if (s.out.length) BOOK.select(s.out[0][0], s.out[0][1]); BOOK.edit(() => { for (const [p, c, v] of s.out) G.M[c][p] |= 1 << v; if (s.D) { const left = LOGIC.bits(s.D); if (left.length === 1) G.LY = left[0]; else G.LM = (1 << G.P.n) - 1 & ~s.D; } }, 'place'); }
    if (a === 'clean') BOOK.edit(() => { const P = G.P; for (let c = 1; c <= P.k; c++) for (let p = 0; p < P.n; p++) { G.M[c][p] &= ~(1 << P.S[c][p]); if (G.Y[c][p] !== P.S[c][p]) G.Y[c][p] = -1; } if (P.lies) { G.LM &= ~(1 << P.liar); if (G.LY !== P.liar) G.LY = -1; } }, 'click');
  }
  // the first case explains itself, one small thing at a time
  function coach() {
    const c = $('coach'); if (!G || !c) return; let t = '';
    if (G.id === 'c1') {
      const N = G.N, ok = N[1][0] === 1, two = N[1][1] === 4, off = !(N[1][0] & 1) || !(N[1][1] & 4) || !(N[1][2] & 2);
      t = off ? 'Hm, that’s not what the clue says. Press <b>↶</b> at the top to take it back.' : !ok ? 'Hi, I’m Potato! The birthday cake was in the kitchen, and now it’s gone. Mia says she was in the garden. Write that down: tap <b>Garden</b>.' : !two && G.clue !== 1 ? 'See? The notebook crossed out the garden for the others. Now read clue <b>2</b>. I found it myself!' : !two && G.sel[0] !== 1 ? 'Who wears glasses? Tap the square next to him in the notebook.' : !two ? 'Yes, Otto! So he was in the bathroom. Tap <b>Bathroom</b>.' : 'Now only the kitchen is left for Zed. And that’s where the cake was! Press <b>Accuse</b>.';
    } else if (!D.seen[G.id]) t = { c2: 'The picture means <b>yes</b>, the ✗ below means <b>no</b>. Stuck? Press the button with my face.', c3: 'Tap a <b>face</b> to look closely. Shoes and buttons can tell you something!' }[G.id] || '';
    c.hidden = !t; if (t && c.dataset.t !== t) { c.dataset.t = t; c.innerHTML = ART.dog() + `<p>${t}</p>${G.id === 'c1' ? '' : '<div class="row"><button class="btn" data-h="seen">Got it</button></div>'}`; GS.say(c.textContent); }
  }
  // ---- the accusation ----
  let pickd = [];
  function accuse() {
    const P = G.P; BOOK.shut(); $('hint').hidden = true; const [gc, gv] = P.goal, p = P.S[0].find(q => G.N[gc][q] === 1 << gv); pickd = [p === undefined ? -1 : p]; for (let c = 1; c <= P.k; c++) pickd[c] = c === gc ? gv : p !== undefined && LOGIC.one(G.N[c][p]) ? LOGIC.low(G.N[c][p]) : -1; drawAccuse();
  }
  function drawAccuse(msg = '') {
    const P = G.P, [gc] = P.goal, Q = { place: 'Where was the thief?', thing: 'With what?', time: 'When?' }; let h = `<div class="in"><h2>Who was it?</h2><p class="muted">${esc(CASE.intro(P).where)}</p>${msg}<div class="choose" role="group" aria-label="Who was it?">${P.S[0].map(p => `<button data-p="${p}" class="${pickd[0] === p ? 'on' : ''}" aria-pressed="${pickd[0] === p}">${BOOK.face(p)}${esc(BOOK.name(p))}</button>`).join('')}</div>`;
    for (let c = 1; c <= P.k; c++) if (c !== gc) h += `<b>${Q[P.cols[c]]}</b><div class="choose" role="group" aria-label="${Q[P.cols[c]]}">${P.vals[c].map((_, v) => `<button data-c="${c}" data-v="${v}" class="${pickd[c] === v ? 'on' : ''}" aria-pressed="${pickd[c] === v}">${BOOK.tile(P, c, v)}${CASE.short(P, c, v)}</button>`).join('')}</div>`;
    const ready = pickd.every(x => x >= 0); show(h + `<div class="row"><button class="btn gold" data-s="judge"${ready ? '' : ' disabled'}>${pickd[0] < 0 ? 'Choose somebody' : `It was ${esc(BOOK.name(pickd[0]))}!`}</button><button class="btn" data-s="close">Think again</button></div></div>`);
  }
  function judge() {
    const P = G.P, [gc, gv] = P.goal, p = pickd[0];
    if (P.S[gc][p] !== gv) { G.wrong++; GS.sfx('error'); const a = CASE.against(P, p); if (a.cl >= 0) { BOOK.clue(a.cl, true); } keep(); return show(`<div class="in"><div style="width:96px;margin:0 auto">${ART.face(PEOPLE[P.who[p]].look, { mood: 'flat' })}</div><h2>No, it wasn’t ${esc(BOOK.name(p))}.</h2><p>${esc(a.text)}</p><p class="muted">No problem. Every good detective is wrong sometimes.</p><div class="row"><button class="btn primary" data-s="close">Look again</button></div></div>`); }
    for (let c = 1; c <= P.k; c++) if (P.S[c][p] !== pickd[c]) { G.wrong++; GS.sfx('error'); const v = pickd[c]; pickd[c] = -1; keep(); return drawAccuse(`<p style="color:var(--bad)"><b>${esc(BOOK.name(p))} is right! But ${CASE.short(P, c, v)} isn’t.</b> Look at the clues once more.</p>`); }
    finish();
  }
  function finish() {
    const P = G.P, id = G.id, E = CASE.ending(P), n = Math.max(1, 3 - (G.hints > 0 ? 1 : 0) - (G.hints > 5 ? 1 : 0) - (G.wrong > 0 ? 1 : 0)), res = [n, G.t, G.hints, G.wrong], old = starOf(id), r0 = rank(); G.over = true; clearInterval(timer); delete D.open[id];
    const worth = id === 'own' ? 0 : [0, 6, 10, 16, 24, 36][P.lv] + (id[0] === 'd' ? 10 : 0), gain = old ? 0 : Math.round(worth * (n + 3) / 6); D.pts += gain;
    if (id[0] === 'c') { if (!old || n > old[0] || (n === old[0] && G.t < old[1])) D.done[id] = res; } else if (id[0] === 'd') { const d = id.slice(1, 11); D.days[d] = obj(D.days[d]); if (!old) D.days[d][id[11]] = res; } else D.more++;
    (D.wall = Array.isArray(D.wall) ? D.wall : []).push([id === 'own' ? 'x' : id, P.who[E.p], P.loot, G.title.slice(0, 60), n]); D.wall = D.wall.slice(-60); save(); GS.best(KEY, solvedCount()); GS.result('took-won', 1); if (id[0] === 'd') GS.result('took-day', 1); if (P.lies) GS.result('took-liar', 1);
    GS.sfx('win'); if (!GS.calm()) setTimeout(GS.confetti, 250); const r1 = rank(), nx = id[0] === 'c' ? next() : 0, me = PEOPLE[P.who[E.p]];
    const text = `I found the thief in “${G.title}” in ${mmss(G.t)} ${paws(n)}${G.hints ? '' : ', without a hint'}. Who Took It, ${label(id).toLowerCase()}`; GS.shareText = () => text;
    show(`${scene(P.places[P.S[1][E.p]], [{ id: P.who[E.p], mood: 'oops', marks: BOOK.marks(E.p) }], false, `<div class="loot">${ART.pic(P.loot)}</div><div class="stamp">SOLVED</div>`)}<div class="in"><h2>It was ${esc(me.name)}!</h2><p>${E.lines.map(esc).join(' ')}</p><p>${esc(E.after)}</p><p><span class="paws emoji" role="img" aria-label="${n} of 3 paws">${paws(n)}</span> <b>${mmss(G.t)}</b> <span class="muted">${G.hints ? `${G.hints} ${G.hints > 1 ? 'hints' : 'hint'}` : 'no hints'}${G.wrong ? `, ${G.wrong} wrong` : ''}${gain ? `, +${gain} points` : ''}</span></p>${r1 > r0 ? `<p><b>🎖 New rank: ${RANKS[r1][1]}!</b></p>` : ''}<div class="row">${nx ? `<button class="btn primary" data-s="next" data-n="${nx}">Case ${nx} ▶</button>` : id[0] === 'x' ? `<button class="btn primary" data-s="more" data-n="${P.lv}">One more ▶</button>` : ''}<button class="btn" data-s="share">📤 Tell a friend</button><button class="btn" data-s="office">Office</button></div></div>`);
    GS.say(`Solved! It was ${me.name}. ${E.lines.join(' ')}`);
  }

  // ---- taps and keys ----
  sheet.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const s = b.dataset.s;
    if (b.dataset.p !== undefined) { pickd[0] = +b.dataset.p; GS.sfx('click'); const P = G.P; for (let c = 1; c <= P.k; c++) if (c !== P.goal[0] && LOGIC.one(G.N[c][pickd[0]])) pickd[c] = LOGIC.low(G.N[c][pickd[0]]); return drawAccuse(); } if (b.dataset.c) { pickd[+b.dataset.c] = +b.dataset.v; GS.sfx('click'); return drawAccuse(); }
    if (s === 'enter') enter(); else if (s === 'close') sheet.close(); else if (s === 'judge') judge(); else if (s === 'share') GS.share(GS.shareText(), null); else if (s === 'office') leave(); else if (s === 'next') { sheet.close(); G = null; start('c' + b.dataset.n); } else if (s === 'more') { sheet.close(); start(`x${b.dataset.n}-${Date.now() % 1e6}`); }
  });
  sheet.addEventListener('close', () => { if (G && G.over) leave(); else if (G && $('play').hidden) G = null; });
  $('home').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.tab) { GS.sfx('click'); tab(b.dataset.tab); } else if (b.dataset.go) { GS.sfx('click'); start(b.dataset.go); } else if (b.dataset.lv) { D.lv = +b.dataset.lv; save(); GS.sfx('click'); menu(); const x = $('lvs').querySelector('.on'); if (x) x.focus({ preventScroll: true }); } else if (b.dataset.more) start(`x${b.dataset.more}-${Date.now() % 1e6}`); });
  $('play').addEventListener('click', e => {
    const b = e.target.closest('button'), d = b && b.dataset; if (!b) { const c = e.target.closest('[data-clue]'); if (c && +c.dataset.clue !== G.clue) BOOK.clue(+c.dataset.clue); return; }
    if (d.a === 'back') leave(); else if (d.a === 'undo') BOOK.undo(); else if (d.a === 'hint') hint(); else if (d.a === 'accuse') accuse(); else if (d.a === 'shut') BOOK.shut();
    else if (d.h) onHint(d.h); else if (d.yes) BOOK.yes(+d.yes); else if (d.no) BOOK.no(+d.no); else if (d.look) BOOK.lineup(+d.look); else if (d.row) { BOOK.select(+d.row, G.sel[1]); GS.sfx('click'); } else if (d.tab) BOOK.clue(+d.tab); else if (d.used) { G.used ^= 1 << +d.used; GS.sfx('click'); BOOK.drawClues(); keep(); } else if (d.p) { GS.sfx('click'); BOOK.select(+d.p, +d.c); coach(); }
  });
  GS.onSwipe($('play'), dir => { if (G && !G.over && (dir === 'left' || dir === 'right') && swipe) BOOK.clue(G.clue + (dir === 'left' ? 1 : -1)); }); let swipe = false; $('play').addEventListener('pointerdown', e => { swipe = !!e.target.closest('.right'); }, true);
  addEventListener('keydown', e => {
    if (!G || $('play').hidden || sheet.open || e.ctrlKey && e.key !== 'z' || e.metaKey || e.altKey) return; const [p, c] = G.sel, P = G.P, cols = [...Array(P.k).keys()].map(x => x + 1).concat(P.lies ? [BOOK.LIE] : []), at = cols.indexOf(c), k = e.key.toLowerCase(), dg = /^Digit([1-5])$/.exec(e.code); let hit = true;
    if (k === 'escape') { if (!BOOK.shut()) { if (!$('hint').hidden) $('hint').hidden = true; else leave(); } } else if (e.target.closest('.men, #hint') && !/^[hl]$/.test(k)) hit = false; else if (k.startsWith('arrow')) { const np = Math.max(0, Math.min(P.n - 1, p + (k === 'arrowdown') - (k === 'arrowup'))), nc = cols[Math.max(0, Math.min(cols.length - 1, at + (k === 'arrowright') - (k === 'arrowleft')))]; BOOK.select(np, nc); const b = $('book').querySelector(`[data-p="${np}"][data-c="${nc}"]`); if (b) b.focus({ preventScroll: true }); }
    else if (dg && +dg[1] <= (c === BOOK.LIE ? 2 : P.n)) (e.shiftKey || c === BOOK.LIE ? BOOK.yes : BOOK.no)(+dg[1] - 1); else if (k === 'n' || k === '.') BOOK.clue(G.clue + 1); else if (k === 'b' || k === ',') BOOK.clue(G.clue - 1); else if (k === 'h') hint(!$('hint').hidden); else if (k === 'l') BOOK.shut() || BOOK.lineup(p); else if (k === 'u' || k === 'z') BOOK.undo(); else if (k === 'a') accuse(); else hit = false;
    if (hit) e.preventDefault();
  });
  GS.leaving(() => { if (G) keep(); });
  ART.sprite(); tab('cases');
  return { start, enter, leave, tab, menu, show, scene, save, find, esc, mmss, paws, solvedCount, streak, rank, RANKS, LEVELS, get D() { return D; }, set G(x) { G = x; }, get G() { return G; } };
})();
window.__t = GAME;
