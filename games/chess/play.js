// Playing against the opponents: faces, words, your rating, the ladder, hints with a reason, "why was that bad?"
'use strict';
const Play = (() => {
  const Pe = ChessPeople, num = n => Number.isFinite(n) ? n : 0, obj = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  const me = () => { const m = obj(store.get('chess-me', {})); return { r: num(m.r), n: num(m.n), top: num(m.top), rec: obj(m.rec) }; }, rec = (m, id) => { const r = obj(m.rec[id]); return { w: num(r.w), d: num(r.d), l: num(r.l), row: num(r.row), own: r.own ? 1 : 0 }; };
  let talkTimer = 0, quiet = 0, mood = 'ok', last = null, note = null, hintStep = null;
  const foe = () => game.mode === 'ai' ? Pe.byId(game.level) : null, any = l => Array.isArray(l) ? l[Math.floor(Math.random() * l.length)] : l;

  // ---------- The brain runs in a background worker, so the page stays smooth. Without workers it thinks right here. ----------
  let worker = null, asks = 0; const waiting = new Map();
  try { worker = new Worker('brain.js'); worker.onmessage = e => { const w = waiting.get(e.data.id); waiting.delete(e.data.id); if (w) w.done(e.data.answer); }; worker.onerror = () => { worker = null; const all = [...waiting.values()]; waiting.clear(); all.forEach(w => w.done(here(w))); }; } catch (e) { worker = null; }
  const here = w => { const arg = w.what === 'look' ? { ...w.arg, ms: 400 } : w.arg; try { return ChessBrain[w.what](w.line, arg); } catch (e) { return null; } };
  const ask = (what, line, arg) => new Promise(done => { const w = { what, line, arg, done }; if (!worker) return setTimeout(() => done(here(w)), 0); waiting.set(++asks, w); worker.postMessage({ id: asks, what, line, arg }); });
  const slim = m => m && { from: m.from, to: m.to, promo: m.promo || null };
  function lineOf(ply = game.positions.length - 1) {   // the game so far, for the brain (it needs the moves since the last capture or pawn move, to see repeats)
    const pos = game.positions[ply], k = ply - Math.min(pos.half, ply, 100), mv = game.moves.map(x => slim(x.m));
    return { from: game.positions[k], moves: mv.slice(k, ply), pos, sans: game.fen || ply > 30 ? null : game.moves.slice(0, ply).map(x => x.san), last: mv[ply - 1], mine: mv[ply - 2] };
  }
  async function think() {   // the opponent's move
    const p = foe() || Pe.LIST[1], t = performance.now(), slow = setTimeout(() => { if (!$('say').classList.contains('show')) setMood('think'); }, 350), room = game.clock ? Ways.spare(cur().turn) : 1e9, { id, depth, nodes, see, find, noise, like, margin, book, open } = p, m = game.kind ? await Kinds.think(p.elo, room) : await ask('pick', lineOf(), room < 1e9 ? { id, depth, nodes, see, find, noise, like, margin, book, open, ms: Math.min(p.ms || 1e9, Math.max(40, room)) } : p.id), wait = Math.min(room, (game.moves.length < 4 ? .5 : 1) * p.pace * (.6 + Math.random() * .8)) - (performance.now() - t);
    if (wait > 0) await new Promise(done => setTimeout(done, wait)); clearTimeout(slow); if (mood === 'think' && !$('say').classList.contains('show')) setMood('ok'); return m;
  }

  // ---------- Faces and words ----------
  function setMood(m) { mood = m; const f = $('foe-face'); if (f) f.innerHTML = Pe.face(game.level, m); }
  function say(text, m = 'ok', ms = 4600) {
    const p = foe(); if (!p || !text || puzzle || game.clock) return;   // (with clocks everybody keeps quiet)
    const s = $('say'); s.textContent = text; s.classList.add('show'); setMood(m); quiet = 3; GS.say(`${p.name} says: ${text}`);
    clearTimeout(talkTimer); talkTimer = setTimeout(hush, ms);
  }
  function hush() { clearTimeout(talkTimer); $('say').classList.remove('show'); if (game && foe()) setMood('ok'); }
  function bar(col) {   // the name part of a player's bar
    if (game.mode === 'far') return Far.bar(col);
    const p = foe(); if (!p) return `<span class="dot" style="background:${col === 'w' ? '#fbfbfb' : '#1c1c22'}"></span>${col === 'w' ? 'White' : 'Black'}`;
    if (col === game.human) { const m = me(); return `<span class="dot" style="background:${col === 'w' ? '#fbfbfb' : '#1c1c22'}"></span>You${m.r ? `<small class="elo">${m.r}</small>` : ''}`; }
    return `<button class="face" id="foe-face" data-ladder aria-label="${p.name}, rating ${p.elo}. Choose another opponent">${Pe.face(p.id, mood)}</button><span class="nm"><b>${p.name}</b><small>${p.elo}</small></span>`;
  }
  function started() { hush(); note = null; hintStep = null; mood = 'ok'; drawNote(); drawCard(); if (game.kind && !game.moves.length && !game.wait) Kinds.hello(); const p = foe(); if (p && !game.moves.length && !puzzle) setTimeout(() => { if (foe() === p && game.moves.length < 2 && !puzzle) say(any(p.hi), 'happy', 5200); }, 500); }
  function moved(m, san) {   // after every move in a game
    hintStep = null; const p = foe(); if (!p || puzzle) return; quiet--;
    if (game.practice && LookBack.tried(m)) return;
    const mine = colorOf(m.piece) === game.human, big = m.captured && VALUE[m.captured.toLowerCase()] >= 300;
    if (mine) judge(m); if (game.over) return;
    if (big) say(any(mine ? p.ouch : p.take), mine ? 'sad' : 'happy'); else if (quiet > 0) return;
    else if (!mine && san.includes('+') && Math.random() < .6) say(p.check, 'happy'); else if (Math.random() < .09) say(any(p.idle));
  }

  // ---------- The end of a game: your rating and your record ----------
  function over(result, counted) {
    const p = foe(); last = null; if (!p) return;
    if (counted) {
      const m = me(), r = rec(m, p.id), pts = result === 'draw' ? .5 : result === game.human ? 1 : 0, was = m.r; m.r = Pe.rate(m.r, m.n, p.elo, pts, game.helped); m.n++;
      if (pts === 1) { r.w++; r.row = Math.max(1, r.row + 1); if (!game.helped) r.own = 1; } else if (pts) { r.d++; r.row = 0; } else { r.l++; r.row = Math.min(-1, r.row - 1); }
      m.top = Math.max(m.top || 0, m.r); m.rec = { ...m.rec, [p.id]: r }; store.set('chess-me', m); last = { was, now: m.r, first: !was, new: pts === 1 && r.w === 1 };
      GS.best('chess-rating', m.top); if (pts === 1) GS.result('chess-ladder', Pe.LIST.filter(x => rec(m, x.id).w).length);
    }
    setTimeout(() => say(result === 'draw' ? p.draw : result === game.human ? p.lost : p.win, result === 'draw' ? 'think' : result === game.human ? 'sad' : 'happy', 9000), 300);
  }
  function overCard(r) {
    const p = foe(), won = r.winner === game.human, m = me(), next = Pe.suggest(m.r, m.rec, p.id), d = last && last.now - last.was;
    const change = !last ? '' : last.first ? `<p class="rated">Your first rating: <b>${last.now}</b></p>` : `<p class="rated">Your rating: <b>${last.now}</b> <span class="${d < 0 ? 'down' : 'up'}">${d > 0 ? '+' : ''}${d}</span></p>`;
    $('overlay-box').innerHTML = `<div class="over-face">${Pe.face(p.id, r.winner === 'draw' ? 'think' : won ? 'sad' : 'happy')}</div><h2>${r.winner === 'draw' ? 'Draw' : won ? `You beat ${p.name}!` : `${p.name} wins`}</h2><p>${r.why}${last && last.new ? '. New on your ladder!' : ''}</p>${change}
      <div class="row two">${next.id !== p.id ? `<button class="btn gold" id="next-foe">Play ${next.name} (${next.elo})</button>` : ''}<button class="btn ${next.id === p.id ? 'gold' : ''}" id="again">Play again</button><button class="btn" id="go-an">🔎 Look back</button><button class="btn" id="look">Look at the board</button></div>`;
    const n = $('next-foe'); if (n) n.onclick = () => choose(next.id);
  }

  // ---------- The ladder ----------
  const medal = r => r.own ? '<span class="won gold" title="Won without help">⭐</span>' : r.w ? '<span class="won" title="Won with help">✓</span>' : '';
  function choose(id) { const l = $('ladder'); if (l.open) l.close(); S.mode = 'ai'; S.level = id; saveS(); if (puzzle) setPuzzle(null); newGame(); seeBoard(); }
  function ladder() {
    const m = me(), next = Pe.suggest(m.r, m.rec, game.level), won = Pe.LIST.filter(p => rec(m, p.id).w).length; let you = !!m.r, h = '';
    for (const p of [...Pe.LIST].reverse()) {
      if (you && m.r >= p.elo) { h += `<li class="you"><span>You are here: <b>${m.r}</b></span></li>`; you = false; }
      const r = rec(m, p.id); h += `<li><button data-foe="${p.id}" class="${p.id === next.id ? 'next' : ''}${p.id === game.level && game.mode === 'ai' ? ' now' : ''}">${Pe.face(p.id, r.w ? 'sad' : 'ok')}<span class="tx"><b>${p.name}</b><small>${p.about}</small>${p.id === next.id ? '<i>Try this one next</i>' : ''}</span><span class="no"><b>${p.elo}</b>${r.w + r.d + r.l ? `<small>${r.w} won, ${r.l} lost</small>` : ''}</span>${medal(r)}</button></li>`;
    }
    if (you) h += `<li class="you"><span>You are here: <b>${m.r}</b></span></li>`;
    $('ladder-list').innerHTML = h; $('ladder-sum').textContent = `${won} of ${Pe.LIST.length} beaten${m.r ? `. Your rating: ${m.r}, best ever ${m.top || m.r}` : '. Your first game gives you a rating'}.`;
    $('ladder').showModal(); const n = $('ladder-list').querySelector('.next'); if (n) { n.scrollIntoView({ block: 'center' }); n.focus({ preventScroll: true }); }
  }
  function drawCard() {   // "Play against" in the side panel
    const m = me(), p = Pe.byId(S.level), next = Pe.suggest(m.r, m.rec, p.id), r = rec(m, p.id);
    const card = `<button class="foe" data-ladder>${Pe.face(p.id)}<span class="tx"><b>${p.name} <em>${p.elo}</em></b><small>${p.about}</small><small>${r.w} won, ${r.d} drawn, ${r.l} lost</small></span></button><div class="btns"><button class="btn" data-ladder>🏆 All ${Pe.LIST.length}</button>${next.id !== p.id ? `<button class="btn gold" data-foe="${next.id}">Try ${next.name} ${next.elo}</button>` : `<button class="btn" data-foe="${Pe.LIST[Math.min(Pe.LIST.length - 1, Pe.LIST.indexOf(p) + 1)].id}">Harder</button>`}</div>`, box = $('foe-card'); if (box.shows !== card) { box.innerHTML = card; box.shows = card; }   // (only when it changed, or the keyboard would lose its place)
    const all = Object.values(stats).reduce((a, s) => [a[0] + (s.w || 0), a[1] + (s.d || 0), a[2] + (s.l || 0)], [0, 0, 0]); $('st-w').textContent = all[0]; $('st-d').textContent = all[1]; $('st-l').textContent = all[2]; $('st-r').textContent = m.r || 'none yet';
  }

  // ---------- The coach: hints with a reason, and "why was that bad?" ----------
  async function hint() {
    if (game.kind) return Kinds.hint();
    const pos = cur(); if (hintStep && hintStep.pos === pos) return showHint(2);
    $('thinking').classList.add('on'); const r = await ask('look', lineOf(), { nodes: 250000, ms: 1500, top: 1 }); $('thinking').classList.remove('on'); if (cur() !== pos || !r || !r[0]) return;
    const m = legalMoves(pos).find(x => x.from === r[0].from && x.to === r[0].to && (x.promo || null) === r[0].promo); if (!m) return;
    hintStep = { pos, m, ...ChessCoach.hint(pos, m, r[0].mate) }; if (game.mode === 'ai') game.helped = true; showHint(1);
  }
  function showHint(step) {
    const h = hintStep; selected = -1; targets = []; hintMove = step === 1 ? { from: h.m.from, to: h.m.from, piece: h.m.piece } : h.m;
    note = { text: step === 1 ? h.push : h.say, btns: step === 1 ? [['Show me', 'more']] : [], mood: step === 1 ? 'think' : 'happy' }; render(); drawNote(); GS.say(note.text);
  }
  async function judge(m) {   // was your move a big mistake? (looked at right after it, before the opponent answers)
    note = null; drawNote(); if (S.tips === false || game.over || game.kind) return; const g = game, ply = g.positions.length - 1, opt = { nodes: 45000, ms: 700, top: 1 };
    const [was, now] = await Promise.all([ask('look', lineOf(ply - 1), opt), ask('look', lineOf(ply), opt)]); if (game !== g || !was || !now || !was[0] || !now[0] || g.positions.length <= ply) return;
    const best = was[0], r = now[0], left = -r.score, lost = Math.min(best.score, 1200) - Math.max(left, -1200); if (lost < 230 || left > 450 || best.score < -600 || (best.from === m.from && best.to === m.to)) return;
    const find = (pos, x) => legalMoves(pos).find(y => y.from === x.from && y.to === x.to && (y.promo || null) === x.promo), rm = find(g.positions[ply], r), bm = find(g.positions[ply - 1], best); if (!rm) return;
    note = { ply, text: 'Oh! That was a big mistake.', mood: 'wow', btns: [['Why?', 'why'], ['Take it back', 'back']], why: ChessCoach.why(g.positions[ply], rm, r.mate, g.positions[ply - 1], bm), arrows: [[rm, '#e5484d']] }; drawNote();
  }
  function drawNote() {
    const n = $('coach'); n.classList.toggle('show', !!note); if (!note) return; n.classList.toggle('long', !!note.lb);
    n.innerHTML = `<span class="face sm">${Pe.face('bit', note.mood)}</span><p></p>${(note.btns || []).map(([t, k]) => `<button class="btn" data-note="${k}">${t}</button>`).join('')}`; n.querySelector('p').textContent = note.text;
  }
  function noteClick(k) {
    if (k.startsWith('lb-')) return LookBack.click(k); if (k === 'kd-rules') return Kinds.rules();
    if (k === 'more') return showHint(2);
    if (k === 'why') { note = { ...note, text: note.why, btns: [['Take it back', 'back'], ['Play on', 'on']], show: true }; viewIndex = note.ply < game.positions.length - 1 ? note.ply : null; render(); drawNote(); GS.say(note.text); }
    if (k === 'on') { note = null; viewIndex = null; render(); drawNote(); }
    if (k === 'back') { const n = note; note = null; if (thinking || firing) return GS.toast('One moment'); while (game.positions.length > n.ply) { game.moves.pop(); game.positions.pop(); } tookBack(); game.over = false; game.result = null; viewIndex = null; selected = -1; targets = []; hintMove = null; $('overlay').classList.remove('show'); checkEnd(true); render(); save(); drawNote(); maybeComputer(); }
  }
  const arrows = ply => note && note.show && ply === note.ply ? note.arrows : [];
  function tookBack() { const p = foe(); if (!p) return; if (!game.helped && !game.counted) GS.toast('With a hint or a take-back, a win gives half the points', 2800); game.helped = true; say(p.back, 'think'); }

  function start() {
    document.addEventListener('click', e => {
      const l = e.target.closest('[data-ladder]'), f = e.target.closest('[data-foe]'), n = e.target.closest('[data-note]'); if (l) ladder(); else if (n) noteClick(n.dataset.note);
      else if (f) { if (otherWaits() && !confirm(WAITS)) return; if (!puzzle && game.mode === 'ai' && game.moves.length > 1 && !game.over && !game.practice && !confirm(leaveText())) return; if (!puzzle) gaveUp(); choose(f.dataset.foe); }
    });
    $('say').addEventListener('click', hush);
    const wide = matchMedia('(min-width: 861px), (max-height: 480px) and (min-width: 640px)'), place = () => { const c = $('coach'), f = $('far-card'); if (wide.matches) $('coach-slot').append(f, c); else $('overlay').before(f, c); }; place(); wide.addEventListener('change', place);   // (next to the board when there's room, else over the bottom bar)
  }
  // Leaving a real game in the middle is a loss (or nobody would ever lose), but only after ten moves of your own
  const real = () => foe() && !game.fen && !game.counted && !game.over && game.moves.length >= 20;
  const leaveText = () => real() ? `Give up this game? Then ${foe().name} wins it.` : 'Start a new game? This one will be lost.';
  function gaveUp() { if (!real()) return; const st = stats[foe().old] || { w: 0, l: 0, d: 0 }; st.l++; stats[foe().old] = st; store.set('chess-stats', stats); const m = me(), p = foe(), r = rec(m, p.id); m.r = Pe.rate(m.r, m.n, p.elo, 0); m.n++; r.l++; r.row = Math.min(-1, r.row - 1); m.rec = { ...m.rec, [p.id]: r }; store.set('chess-me', m); game.counted = true; }
  return { ask, lineOf, slim, think, say, hush, bar, started, moved, over, overCard, ladder, drawCard, hint, arrows, tookBack, start, leaveText, gaveUp, foe, me, setNote: n => { note = n; drawNote(); }, leftNote: ply => { if (note && note.lb && note.ply >= 0 && note.ply !== ply) { note = null; drawNote(); } }, setMood };
})();
