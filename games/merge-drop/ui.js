'use strict';
/* Menus and cards: the map, the daily drop, the duel, ball sets, your collection and your numbers */
const UI = (() => {
  const isWon = k => !!save.stars[k], key = (w, i) => w.id + '-' + (i + 1), wonIn = w => w.levels.filter((_, i) => isWon(key(w, i))).length, allWon = () => WORLDS.reduce((a, w) => a + wonIn(w), 0), sum = o => Object.values(o).reduce((a, b) => a + b, 0);
  const NEED = 3;   // ✏️ EDIT: so many levels of a world open the next world, and so many tries let you skip a level
  const worldOpen = n => n === 0 || wonIn(WORLDS[n - 1]) >= NEED || wonIn(WORLDS[n]) > 0, levelOpen = (n, i) => worldOpen(n) && (i === 0 || isWon(key(WORLDS[n], i)) || isWon(key(WORLDS[n], i - 1)) || (save.lost[key(WORLDS[n], i - 1)] || 0) >= NEED);
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }, ago = n => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const streak = () => { let n = 0, i = save.daily[today()] ? 0 : 1; while (save.daily[ago(i)]) { n++; i++; } return n; };
  const ball = (set, t, px = 64, mood = 0) => { const c = el('canvas', { width: px, height: px, 'aria-hidden': 'true' }); Balls.icon(c, set, t, mood); return c; };

  /* ---------- cards over the glass ---------- */
  const button = (text, act, cls = '', id = '') => { const b = el('button', { type: 'button', className: 'btn ' + cls, textContent: text, onclick: act }); if (id) b.id = id; return b; };
  function card(title, parts, buttons) { $('card').replaceChildren(el('h2', { textContent: title }), ...parts.filter(Boolean), el('div', { className: 'row' }, ...buttons.filter(Boolean))); $('overlay').classList.add('show'); }
  const p = (text, cls = '') => el('p', { textContent: text, className: cls }), big = n => el('div', { className: 'big', textContent: n.toLocaleString('en') });
  const stars = n => el('div', { className: 'stars', role: 'img', 'aria-label': `${n} of 3 stars` }, ...[1, 2, 3].map(i => el('span', { textContent: '⭐', className: i <= n ? 'on' : '' })));
  const film = () => run.film ? button('▶ Replay', replay) : null, toMap = () => { view('map'); };

  function over(s, best, isNew) {   // the normal game is over
    const b = s.bodies.reduce((m, o) => Math.max(m, o.t), Math.max(0, s.big)), c = ball(theme, b, 120, 3); c.id = 'biggest'; c.className = 'hero';
    card('It overflowed!', [c, p(`Biggest you made: ${Balls.SETS[theme].names[b]}`), big(s.score), isNew ? el('div', { className: 'new-best', textContent: '🏆 New best!' }) : p(`Best: ${best.toLocaleString('en')}` + (s.longest > 2 ? ` · Longest chain: ${s.longest}` : ''))], [button('Play again', newGame, 'primary', 'again'), film(), button('Look at the board', hideCard, '', 'look')]);
  }
  /* keeps what a finished level, daily drop or duel brought (right away, the card comes a moment later) */
  function record(won) {
    const m = run.mode, r = {};
    if (m === 'level') { const k = run.id; if (won) { r.stars = starsFor(run.level, sim.dropped); r.first = !isWon(k); r.better = r.stars > (save.stars[k] || 0); if (r.better) save.stars[k] = r.stars; if (r.first) { const h = 'swz'[allWon() % 3]; if (save.help[h] < 9) { save.help[h]++; r.gift = { s: 'Shake', w: 'Swap', z: 'Pop one' }[h]; } } GS.result('mergedrop-level', 1); GS.result('mergedrop-won', allWon()); } else save.lost[k] = (save.lost[k] || 0) + 1; }
    if (m === 'endless') { r.old = save.endless[run.world.id] || 0; r.isNew = r.old > 0 && sim.score > r.old; save.endless[run.world.id] = Math.max(r.old, sim.score); }
    if (m === 'daily') { const d = save.daily[run.key] || { best: 0, tries: 0, big: 0, chain: 0 }; r.old = d.best; r.isNew = d.tries > 0 && sim.score > d.best; if (sim.score >= d.best) { d.best = sim.score; d.big = Math.max(0, sim.big); d.chain = sim.longest; } d.tries++; save.daily[run.key] = d; GS.result('mergedrop-daily', 1); }
    if (m === 'duel' && run.skill !== 'friend') { save.duel[run.skill][won ? 0 : 1]++; if (won) GS.result('mergedrop-duel', 1); }
    return r;
  }
  function end(won) {
    const m = run.mode, r = run.result || {}, w = run.world, again = () => m === 'level' ? startLevel(w, run.i) : m === 'endless' ? startEndless(w) : m === 'daily' ? startDaily(run.key) : startDuel(run.skill);
    if (m === 'level' && won) {
      const n = WORLDS.indexOf(w), next = run.i < 5 ? [w, run.i + 1] : worldOpen(n + 1 < WORLDS.length ? n + 1 : 0) && n + 1 < WORLDS.length ? [WORLDS[n + 1], 0] : null, b = run.level.b;
      return card('Level done!', [stars(r.stars), p(`${sim.dropped} balls used` + (b && r.stars < 3 && b[2] ? `. For three stars: ${b[2]} or fewer.` : '')), r.gift ? p(`You got a helper: ${r.gift}`, 'gift') : null], [next ? button(run.i < 5 ? 'Next level' : 'Next world', () => startLevel(...next), 'primary') : button('To the map', toMap, 'primary'), r.stars < 3 ? button('Again', again) : null, next ? button('🗺 Map', toMap) : null]);
    }
    if (m === 'level') {
      const g = sim.goals.find(x => x.have < x.n), t = !g ? '' : g.k === 'make' ? `Still missing: ${g.n - g.have} × ${Balls.SETS[w.set].names[g.t]}` : g.k === 'last' ? 'So close!' : `You got ${g.have} of ${g.n}`, skip = save.lost[run.id] >= NEED && !isWon(run.id) && run.i < 5;
      return card(sim.state === 'over' ? 'It overflowed!' : 'No balls left', [g && g.k === 'make' ? Object.assign(ball(w.set, g.t, 120, 2), { className: 'hero' }) : null, p(t)], [button('Try again', again, 'primary'), sim.state === 'over' ? film() : null, skip ? button('Skip this level', () => startLevel(w, run.i + 1)) : null, button('🗺 Map', toMap)]);
    }
    if (m === 'endless') return card('It overflowed!', [p(w.name), big(sim.score), r.isNew ? el('div', { className: 'new-best', textContent: '🏆 New best!' }) : p('Best here: ' + Math.max(r.old || 0, sim.score))], [button('Play again', again, 'primary'), film(), button('🗺 Map', toMap)]);
    if (m === 'daily') { const d = save.daily[run.key]; return card(sim.state === 'over' ? 'It overflowed!' : 'Daily drop done!', [Object.assign(ball(w.set, Math.max(0, sim.big), 120, 3), { className: 'hero' }), big(sim.score), r.isNew ? el('div', { className: 'new-best', textContent: '🏆 Your best today!' }) : p(`Your best today: ${d.best}`), week()], [button('📤 Share', () => shareDaily(d), 'primary'), button('Try again', again), film()]); }
    const rob = run.skill !== 'friend', s = duel.s; card(rob ? (won ? 'You win!' : 'The computer wins') : won ? 'Left side wins!' : 'Right side wins!', [el('div', { className: 'big', textContent: `${s[0].score} : ${s[1].score}` }), p(rob ? `${{ easy: 'Easy', medium: 'Medium', hard: 'Hard' }[run.skill]}: you won ${save.duel[run.skill][0]} of ${sum(save.duel[run.skill])}` : `Rocks thrown: ${duel.sent[0]} and ${duel.sent[1]}`)], [button('Again', again, 'primary'), rob && won && run.skill !== 'hard' ? button('Harder', () => startDuel(run.skill === 'easy' ? 'medium' : 'hard')) : null, button('Other duel', () => menu('duel'))]);
  }
  const week = () => el('div', { className: 'week', role: 'img', 'aria-label': `Days in a row: ${streak()}` }, ...[6, 5, 4, 3, 2, 1, 0].map(n => { const d = save.daily[ago(n)], w = dailyFor(ago(n)).world, c = el('span', { className: d ? 'on' : '' }); c.append(d ? ball(w.set, d.big, 52) : '', el('small', { textContent: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'][new Date(Date.now() - n * 864e5).getDay()] })); return c; }));
  async function shareDaily(d) {
    const w = dailyFor(run.key || today()).world, day = new Date((run.key || today()) + 'T12:00').toLocaleDateString('en', { month: 'short', day: 'numeric' }), text = `🪐 Merge Drop, daily drop ${day} (${w.name})\n${d.best} points with ${DAILY_BALLS} balls\nBiggest: ${Balls.SETS[w.set].names[d.big]} · longest chain: ${d.chain}`, url = location.origin + location.pathname + '#daily';
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } } try { await navigator.clipboard.writeText(text + '\n' + url); GS.toast('Copied. Paste it to a friend.'); } catch (e) { prompt('Copy this:', text + ' ' + url); }
  }
  /* the start cards of the daily drop and the duel */
  function menu(what) {
    if (what === 'daily') { const k = today(), d = save.daily[k]; startDaily(k); tip(''); paused = true; const w = run.world, n = streak(); return card('Daily drop', [Object.assign(ball(w.set, 7, 120), { className: 'hero' }), p(`Today: ${w.name}. ${w.rule}.`), p(`${DAILY_BALLS} balls, the same for everybody.` + (d ? ` Your best today: ${d.best}.` : '')), week(), n > 1 ? p(`${n} days in a row!`) : null], [button(d ? 'Try again' : '▶ Play', () => { startDaily(k); }, 'primary'), d ? button('📤 Share', () => shareDaily(d)) : null]); }
    startDuel('easy'); tip(''); paused = true; brain = null; brain = { wait: 200, x: W / 2 };
    const pick = (s, ic, name, line) => el('button', { type: 'button', className: 'big-key' + (s === 'easy' ? ' first' : ''), onclick: () => startDuel(s) }, el('span', { className: 'ic', textContent: ic }), el('span', {}, el('b', { textContent: name }), el('small', { textContent: line })));
    const line = s => { const [a, b] = save.duel[s]; return a + b ? `You won ${a} of ${a + b}` : { easy: 'Slow and clumsy', medium: 'Thinks a little', hard: 'Fast and clever' }[s]; };
    card('Duel', [p('Chains and big balls throw rocks at the other side.'), el('div', { className: 'choices' }, pick('easy', '🙂', 'Easy', line('easy')), pick('medium', '🤖', 'Medium', line('medium')), pick('hard', '🔥', 'Hard', line('hard')), pick('friend', '👥', 'A friend', 'Two glasses, one screen'))], []);
  }
  function pause() { if (!run || run.done || show || paused || $('overlay').classList.contains('show')) return; paused = true; card('Paused', [], [button('▶ Go on', resume, 'primary'), run.mode === 'level' ? button('🗺 Map', toMap) : null]); }
  function resume() { paused = false; hideCard(); toGlass(); }

  /* ---------- the map ---------- */
  function map() {
    let next = null; WORLDS.forEach((w, n) => w.levels.forEach((l, i) => { if (!next && levelOpen(n, i) && !isWon(key(w, i))) next = key(w, i); }));
    $('worlds').replaceChildren(...WORLDS.map((w, n) => {
      const open = worldOpen(n), [, wall, edge] = View.SCENES[w.set], got = sum(Object.fromEntries(w.levels.map((_, i) => [i, save.stars[key(w, i)] || 0])));
      const path = el('div', { className: 'path' }, ...w.levels.map((l, i) => { const k = key(w, i), can = levelOpen(n, i), s = save.stars[k] || 0; return el('button', { type: 'button', className: 'lvl' + (s ? ' won' : '') + (k === next ? ' next' : ''), disabled: !can, 'aria-label': `${w.name} ${i + 1}, ${l.name}${can ? s ? `, ${s} of 3 stars` : '' : ', locked'}`, title: l.name, onclick: () => startLevel(w, i) }, el('b', { textContent: can ? i + 1 : '🔒' }), el('small', { textContent: s ? '⭐'.repeat(s) : '' })); }));
      const all = wonIn(w) >= NEED, free = el('button', { type: 'button', className: 'btn', disabled: !all, onclick: () => startEndless(w), textContent: save.endless[w.id] ? `♾ Best ${save.endless[w.id]}` : '♾ No end', title: all ? 'Play this world without an end' : `Win ${NEED} levels here first` });
      const pic = el('div', { className: 'wpic' }, el('canvas', { width: 420, height: 150, 'aria-hidden': 'true' })), x = pic.firstChild.getContext('2d'); x.drawImage(View.scene(w.set, 1), 0, 330, 420, 150, 0, 0, 420, 150); [3, 6, 9, 5, 2].forEach((t, j) => { const r = [30, 42, 54, 36, 24][j], cx = [52, 128, 226, 316, 380][j]; Balls.paint(x, w.set, t, cx, 146 - r, r); Balls.shade(x, cx, 146 - r, r); }); x.fillStyle = wall; x.fillRect(0, 144, 420, 6); if (!open) { x.fillStyle = 'rgba(15,18,35,.62)'; x.fillRect(0, 0, 420, 150); }
      return el('section', { className: 'world' + (open ? '' : ' shut'), 'aria-label': w.name }, pic, el('div', { className: 'whead' }, el('div', {}, el('h3', { textContent: `${n + 1}. ${w.name}` }), el('p', { textContent: open ? w.rule + '.' : `Win ${NEED} levels in ${WORLDS[n - 1].name} to open it.` })), el('span', { className: 'got', textContent: `⭐ ${got}/18` })), path, open ? free : null);
    }));
    $('mapsum').textContent = `${allWon()} of ${WORLDS.length * 6} levels · ⭐ ${sum(save.stars)} of ${WORLDS.length * 18}`; return next;
  }
  function view(v) { document.body.dataset.view = v; $('game').hidden = v !== 'play'; $('map').hidden = v !== 'map'; if (v === 'map') { if (run && run.mode === 'classic') saveClassic(); tabs('level'); map(); const n = document.querySelector('.lvl.next'); if (n) { n.scrollIntoView({ block: 'nearest' }); n.focus({ preventScroll: true }); } } }
  function tabs(m) { const on = m === 'endless' || m === 'level' ? 'level' : m; document.querySelectorAll('#modes button').forEach(b => { const y = b.dataset.v === on; b.classList.toggle('on', y); b.setAttribute('aria-pressed', y); }); }
  let last = ''; function ladder(set) { if (set === last) return; last = set; $('ladder').replaceChildren(...RADII.flatMap((_, t) => [t ? el('span', { className: 'arrow', textContent: '›' }) : null, Object.assign(ball(set, t, 60), { title: Balls.SETS[set].names[t] })]).filter(Boolean)); $('ladder').dataset.set = set; }

  /* ---------- windows: balls, collection, numbers ---------- */
  function open(title, ...parts) { const d = $('box'); d.replaceChildren(el('div', { className: 'boxhead' }, el('h2', { textContent: title }), el('button', { type: 'button', className: 'icon-btn', 'aria-label': 'Close', textContent: '✕', onclick: () => d.close() })), ...parts); if (!d.open) d.showModal(); }
  function chooseSet(s) { theme = s; GS.store.set('merge-theme', s); last = ''; shown = ''; hud(true); size(); }
  function balls(focus) {
    const grid = el('div', { className: 'sets' }, ...Object.entries(Balls.SETS).map(([k, s]) => el('button', { type: 'button', className: 'setkey' + (k === theme ? ' on' : ''), 'aria-pressed': k === theme, onclick: () => { chooseSet(k); balls(k); } }, el('span', {}, ball(k, 2, 56), ball(k, 5, 72), ball(k, 8, 56)), el('b', { textContent: s.name }))));
    open('Choose your balls', grid, theme === 'own' ? editor() : p('Used in the normal game and in duels. Every world on the map has its own set.', 'muted')); const b = focus && grid.querySelector('.on'); if (b) b.focus();
  }
  let slot = 0;
  function editor() {   // your own emoji or pictures
    const set = (v, i = slot) => { if (v !== null && !Balls.okOwn(v)) return GS.toast('That didn\'t work. Try one emoji.'); save.own = Balls.own.slice(); save.own[i] = v === null ? Balls.DEFAULT[i] : v; Balls.setOwn(save.own); keep(); Balls.onChange(); };
    const file = el('input', { type: 'file', accept: 'image/*', hidden: true, onchange: () => { if (file.files[0]) picture(file.files[0], set); file.value = ''; } }), now = Balls.own[slot], field = el('input', { className: 'field', type: 'text', value: now.startsWith('data:') ? '' : now, maxLength: 12, 'aria-label': 'Your emoji for ball ' + (slot + 1), autocomplete: 'off' });
    field.onchange = () => { const v = field.value.trim(); if (v) set(v); };
    return el('div', { className: 'own' }, el('p', { className: 'muted', textContent: 'Tap a ball, then give it an emoji or a picture. Pictures stay on this device.' }), el('div', { className: 'slots' }, ...RADII.map((_, i) => el('button', { type: 'button', className: i === slot ? 'on' : '', 'aria-label': `Ball ${i + 1}`, 'aria-pressed': i === slot, onclick: () => { slot = i; balls(); $('box').querySelectorAll('.slots button')[i].focus(); } }, ball('own', i, 88)))), el('div', { className: 'row' }, field, button('OK', () => field.onchange()), button('🖼 Picture', () => file.click()), button('↺ Back', () => set(null))), file);
  }
  Balls.onChange = () => { last = ''; shown = ''; if (theme === 'own' && run) hud(true); if ($('box').open && theme === 'own') balls(); };
  function picture(f, set) {   // cut to a small square; nothing leaves this device
    if (!/^image\//.test(f.type) || f.size > 3e7) return GS.toast('Please choose a picture.'); const url = URL.createObjectURL(f), im = new Image(), at = slot;
    im.onload = () => { try { const s = Math.min(im.naturalWidth, im.naturalHeight); if (!s) throw 0; const c = el('canvas', { width: 144, height: 144 }), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 144, 144); x.drawImage(im, (im.naturalWidth - s) / 2, (im.naturalHeight - s) / 2, s, s, 0, 0, 144, 144); set(c.toDataURL('image/jpeg', 0.8), at); } catch (e) { GS.toast('That picture can\'t be used.'); } URL.revokeObjectURL(url); }; im.onerror = () => { URL.revokeObjectURL(url); GS.toast('That picture can\'t be opened.'); }; im.src = url;
  }
  function collection() {
    let have = 0, all = 0; const rows = Object.entries(Balls.SETS).map(([k, s]) => { const m = save.made[k], n = m.filter(Boolean).length; have += n; all += 10; return el('section', {}, el('h3', { textContent: `${s.name} ${n}/10` }), el('div', { className: 'shelf' }, ...m.map((v, t) => { if (!t) return null; const c = ball(k, t, 88), x = c.getContext('2d'); if (!v) { x.globalCompositeOperation = 'source-in'; x.fillStyle = Look.isDark() ? '#3a4258' : '#cfd6e4'; x.fillRect(0, 0, 88, 88); } return el('div', { role: 'img', 'aria-label': v ? `${s.names[t]}, made ${v} times` : 'Not made yet' }, c, el('small', { textContent: v ? s.names[t] : '?' }), el('small', { className: 'muted', textContent: v ? '× ' + v : '' })); }))); });
    open('Your collection', p(`Everything you have made: ${have} of ${all}. Worlds and ball sets bring new ones.`, 'muted'), ...rows);
  }
  function numbers() {
    const s = save.st, mins = Math.round(s.time / 60), top = Math.max(1, ...save.last), rec = [['Best score', (GS.best('mergedrop') || 0).toLocaleString('en')], ['Longest chain', s.chain], ['Biggest ball', s.big ? `${s.big + 1} of 11` : 0], ['Balls dropped', s.drops.toLocaleString('en')], ['Merges', s.merges.toLocaleString('en')], ['Games finished', s.games], ['Levels won', `${allWon()} of ${WORLDS.length * 6}`], ['Stars', sum(save.stars)], ['Daily drops', Object.keys(save.daily).length], ['Days in a row', streak()], ['Duels won', sum(Object.fromEntries(Object.entries(save.duel).map(([k, v]) => [k, v[0]])))], ['Time played', mins < 60 ? mins + ' min' : Math.floor(mins / 60) + ' h ' + mins % 60 + ' min']];
    open('Your numbers', el('div', { className: 'nums' }, ...rec.map(([a, b]) => el('div', { className: 'chip' }, el('small', { textContent: a }), el('b', { textContent: b })))), save.last.length > 1 ? el('div', {}, el('h3', { textContent: 'Your last games' }), el('div', { className: 'bars', role: 'img', 'aria-label': 'Scores: ' + save.last.join(', ') }, ...save.last.map(v => el('span', { title: v, style: `height:${Math.max(4, v / top * 100)}%` })))) : p('Finish two normal games and you\'ll see your scores here.', 'muted'));
  }

  /* ---------- keys of the page ---------- */
  $('modes').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const v = b.dataset.v; if (v === 'classic') { if (run && run.mode === 'classic' && document.body.dataset.view === 'play') return; if (classic && !classic.state) goOn(); else newGame(); } else if (v === 'level') { paused = false; view('map'); } else menu(v); });
  $('restart').onclick = () => { const m = run.mode; if (m === 'classic') { if (sim.state || !sim.bodies.length || confirm('Start a new game?')) newGame(); } else if (m === 'level') startLevel(run.world, run.i); else if (m === 'endless') startEndless(run.world); else if (m === 'daily') startDaily(run.key); else menu('duel'); };
  $('pause').onclick = () => paused ? resume() : pause(); $('back').onclick = toMap; $('b-balls').onclick = () => balls(); $('b-coll').onclick = collection; $('b-nums').onclick = numbers; for (const k of 'swz') $('h-' + k).onclick = () => { help(k); if (picking < 0) toGlass(); };
  $('box').addEventListener('click', e => { if (e.target === $('box')) $('box').close(); });
  addEventListener('themechange', () => { View.redo(); last = ''; if (run) hud(true); if (document.body.dataset.view === 'map') map(); });
  return { view, tabs, ladder, over, end, record, pause, resume, menu, map, levelOpen, today, streak };
})();
/* ---------- go: straight into the normal game, or into what a link asks for ---------- */
if (!comeBack()) newGame(); if (location.hash === '#daily') UI.menu('daily'); else if (location.hash === '#levels') UI.view('map'); else if (location.hash === '#duel') UI.menu('duel');
document.fonts.ready.then(() => { Balls.forget(); hud(true); }).catch(() => {}); requestAnimationFrame(frame);
window.__t = { get aims() { return aims; }, get sim() { return sim; }, get run() { return run; }, get duel() { return duel; }, get show() { return show; }, get paused() { return paused; }, save, tick, startLevel, startEndless, startDaily, startDuel, UI, WORLDS, begin };   // (for tests)
