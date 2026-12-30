/* 2048: the map with 48 levels and playing them. The levels themselves are in levels.js */
'use strict';
{
  const saved = () => { const s = store.get('2048-levels', {}); return { stars: s.stars && typeof s.stars === 'object' ? s.stars : {}, moves: s.moves && typeof s.moves === 'object' ? s.moves : {}, last: s.last }; };
  const starsOf = id => { const n = saved().stars[id]; return n >= 1 && n <= 3 ? n : 0; }, index = id => LEVELS.findIndex(l => l.id === id);
  // A level is open when one of the two before it is won. The first one of every world is always open: that's where its new idea is shown
  const isOpen = i => i % 6 === 0 || starsOf(LEVELS[i].id) > 0 || starsOf(LEVELS[i - 1].id) > 0 || (i % 6 > 1 && starsOf(LEVELS[i - 2].id) > 0);
  const goalText = goal => goal.make ? `Make ${num(2 ** goal.make)}` : goal.one ? 'Only one tile left' : goal.crates ? 'Break all crates' : 'Thaw all the ice';
  const row = n => '★'.repeat(n) + '☆'.repeat(3 - n);
  let L = null, ended = false;
  const count = () => { const c = g.cells; return L.goal.one ? R.count(c, v => v && v <= R.STAR) + ' tiles left' : L.goal.crates ? R.count(c, v => v === R.CRATE || v === R.CRATE2) + ' left' : L.goal.ice ? R.count(c, v => v > R.ICE && v < R.STAR) + ' frozen' : 'Biggest: ' + num(2 ** R.biggest(c)); };

  function showMap() {
    L = null; g = null; $('game').hidden = true; const box = $('map'); box.hidden = false; box.textContent = ''; chips('Stars', LEVELS.reduce((n, l) => n + starsOf(l.id), 0) + ' / 144'); const next = LEVELS.findIndex((l, i) => isOpen(i) && !starsOf(l.id));
    const top = el('div', 'm-top'), back = el('button', 'btn', '← Back to the game'); back.onclick = () => go('play'); top.append(back, el('p', 'muted', 'Every world has its own idea.')); const worlds = el('div', 'worlds');
    WORLDS.forEach((w, k) => {
      const card = el('section', 'world'), head = el('div', 'w-head'), pic = el('canvas'), text = el('div'), keys = el('div', 'lv'); pic.dataset.w = 54; text.append(el('h2', '', w.name), el('p', '', w.line)); head.append(pic, text); card.append(head, keys); worlds.append(card);
      LEVELS.slice(k * 6, k * 6 + 6).forEach((l, j) => {
        const i = k * 6 + j, n = starsOf(l.id), ok = isOpen(i), b = el('button', n ? 'won' : i === next ? 'next' : '', ok ? String(i + 1) : '🔒'); b.append(el('small', '', n ? row(n) : '')); b.disabled = !ok; b.title = l.name;
        b.setAttribute('aria-label', `Level ${i + 1}, ${l.name}. ${goalText(l.goal)}. ${n ? n + (n > 1 ? ' stars' : ' star') : ok ? 'Not won yet' : 'Locked'}`); b.onclick = () => play(i); keys.append(b);
      });
      const show = LEVELS[k * 6 + 1]; requestAnimationFrame(() => Art.mini(pic, R.shape(show.map, show.hex), R.cellsOf(show.map)));
    });
    box.append(top, worlds); GS.say('Level map. Press an open level to play it.');
  }
  function play(i) {
    L = LEVELS[i]; ended = false; $('map').hidden = true; $('game').hidden = false; hideCard(); const s = saved(); s.last = L.id; store.set('2048-levels', s);
    g = R.start({ map: L.map, hex: L.hex, seed: freshSeed(), tiles: L.drop ? 1 : 0, first: L.drop ? 2 : 0, stars: L.stars || 0 }); view.set(g, true); hud(); say(); GS.played('2048'); scrollTo({ top: 0 }); GS.say(`Level ${i + 1}, ${L.name}. ${goalText(L.goal)}. ${L.tip}`);
    if (i % 6 === 0 && !starsOf(L.id) && L.path) view.point(+L.path[0]);
  }
  const say = () => tip(`<b>${goalText(L.goal)}.</b> ${L.tip}`);
  function hud() {
    chips('Level', index(L.id) + 1, 'Moves', g.moves); $('undo').disabled = !g.log; const [a, b] = L.par, far = Math.ceil(b * 1.3), m = g.moves, pos = x => Math.min(100, x / far * 100) + '%';
    $('goalbar').innerHTML = `<p><span>${goalText(L.goal)}</span><b>${count()}</b></p><div class="par" role="img" aria-label="Three stars up to ${a} moves, two stars up to ${b}"><i style="width:${pos(m)}"></i><u style="left:${pos(a)}"></u><u style="left:${pos(b)}"></u></div><div class="par-t" aria-hidden="true"><span style="left:${pos(a)}">★★★ ${a}</span><span style="left:max(${pos(b)}, calc(${pos(a)} + 62px))">★★ ${b}</span></div>`;
  }
  function won() {
    ended = true; const n = g.moves <= L.par[0] ? 3 : g.moves <= L.par[1] ? 2 : 1, i = index(L.id), s = saved(), before = starsOf(L.id), h = g; s.stars[L.id] = Math.max(before, n); if (!(s.moves[L.id] <= g.moves)) s.moves[L.id] = g.moves; s.last = L.id; store.set('2048-levels', s); GS.result('2048-level', 1); GS.result('2048-levels', Object.keys(s.stars).length);
    setTimeout(() => {
      if (g !== h || mode !== 'levels') return; GS.sfx(n === 3 ? 'win' : 'level'); if (n === 3 || i === 47) GS.confetti(n === 3 ? 90 : 160); const more = LEVELS[i + 1];
      const html = `<div class="big-stars" role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map(k => `<span class="${k <= n ? 'on' : ''}" style="animation-delay:${k * .13}s">★</span>`).join('')}</div>`, line = `${g.moves} ${g.moves === 1 ? 'move' : 'moves'}.${n < 3 ? ` Three stars: ${L.par[0]} or fewer.` : ''}`;
      showCard(i === 47 ? 'You finished the last level!' : 'Level won!', line, [more ? ['Next level', () => play(i + 1), true] : ['To the map', showMap, true], ['Again', () => play(i)], ['🗺 Map', showMap]], { html });
    }, 480);
  }
  function lost(why) { ended = true; const h = g; setTimeout(() => { if (g !== h || !ended || mode !== 'levels') return; GS.sfx('lose'); showCard('Not this time', why, [['Try again', () => play(index(L.id)), true], ['Undo', undo], ['🗺 Map', showMap]]); }, 480); }
  const alone = () => L.goal.one ? 'No tile is left.' : 'No way left.';
  MODES.levels = {
    open() { showMap(); }, close() { $('map').hidden = true; $('game').hidden = false; L = null; }, can: () => !!L && !ended, tip: () => `<b>${goalText(L.goal)}.</b> ${L.tip}`,
    after() { hud(); if (R.reached(L.goal, g.cells)) won(); else if (R.stuck(g.G, g.cells) || !R.count(g.cells, v => v && v <= R.STAR)) lost(alone()); },
    undo() { ended = false; hud(); }, fresh() { if (L) play(index(L.id)); },
    async hint() {   // puzzles: the real shortest way from here. Other levels: the computer player
      if (L.drop) return Brain.ask(question(g, 1, true));
      const a = await Brain.ask({ ask: 'solve', map: g.map, hex: g.hex, cells: Array.from(g.cells), goal: L.goal }); if (!a.path) return { best: -1, say: 'From here it can’t be done any more. Take some moves back with <b>Undo</b>.' };
      return { best: +a.path[0], why: [a.path.length === 1 ? 'That is the last one!' : `Then ${a.path.length - 1} more, if you find the shortest way.`] };
    },
    key(e) { if (e.code === 'Escape' && L && !cardOpen()) { showMap(); return true; } },
  };
  $('mapkey').onclick = showMap; window.playLevel = play;
}
