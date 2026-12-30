/* 2048: your numbers, and the replay of your best game (a seed and a list of moves is all it needs, so it also fits into a link) */
'use strict';
{
  const clean = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {}, get = k => clean(store.get(k, {})), N = v => Number.isFinite(+v) ? +v : 0;
  let counted = null;
  record = leaving => {   // a finished game counts, and the best one is kept
    if (!g || !g.log || mode !== 'play') return;
    const best = get('2048-replays'), old = clean(best[board]); if (g.score > N(old.score)) { best[board] = { seed: g.seed, from: g.from, log: g.log, score: g.score, at: Date.now() }; store.set('2048-replays', best); }
    if (leaving || counted === g || g.moves < 10) return; counted = g;
    const s = get('2048-stats'), k = R.biggest(g.cells); s.games = N(s.games) + 1; s.moves = N(s.moves) + g.moves; s.top = Math.max(N(s.top), k); s.tiles = clean(s.tiles); s.tiles[k] = N(s.tiles[k]) + 1; s.last = (Array.isArray(s.last) ? s.last : []).concat([[g.score, k]]).slice(-24); store.set('2048-stats', s);
  };
  $('numbers').onclick = () => {
    record(true); dialog('Your numbers', box => {
      const s = get('2048-stats'), tiles = clean(s.tiles), ks = Object.keys(tiles).map(Number).filter(k => k > 0 && k < 21 && N(tiles[k])), most = Math.max(1, ...ks.map(k => N(tiles[k]))), row = el('div', 'hud');
      for (const [t, v] of [['Games', num(N(s.games))], ['Moves', num(N(s.moves))], ['Biggest', s.top ? num(2 ** N(s.top)) : '–'], ['Best', num(GS.best('2048') || 0)]]) { const c = el('div', 'chip'); c.append(el('small', '', t), el('b', '', v)); row.append(c); } box.append(row);
      const r = clean(get('2048-replays')[board]), b = el('button', 'btn gold', `▶ Watch your best game${r.score ? ` (${num(N(r.score))})` : ''}`); b.disabled = !r.log; b.onclick = () => { $('dlg').close(); replay(board, r); }; const line = el('div', 'line'); line.style.margin = '16px 0'; line.append(b); box.append(line);
      if (ks.length) { box.append(el('h3', '', 'Your biggest tile in each game')); const chart = el('div', 'chart'); for (let k = Math.min(...ks); k <= Math.max(...ks); k++) { const c = el('div'), i = el('i'); i.style.height = N(tiles[k]) / most * 92 + 'px'; i.style.background = Art.COLORS[Math.min(k, Art.COLORS.length) - 1]; c.append(el('b', '', tiles[k] ? String(tiles[k]) : ''), i, el('small', '', num(2 ** k))); chart.append(c); } box.append(chart); }
      else box.append(el('p', 'muted', 'Finish a game and your numbers show up here.'));
      box.append(el('p', 'muted', 'The computer player made 2048 in 96 of 100 test games, and 8192 in 70 of them. 🤖')); box.lastChild.style.marginTop = '14px';
    });
  };

  // ---- The replay ---- links: board, seed and the moves, three of them in one letter (two on a honeycomb)
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', small = (log, hex) => { const b = hex ? 6 : 4, n = hex ? 2 : 3; let s = ''; for (let i = 0; i < log.length; i += n) { let v = 0; for (let k = 0; k < n; k++) v = v * b + (+log[i + k] || 0); s += ABC[v]; } return log.length + '.' + s; };
  const big = (t, hex) => { const m = /^(\d{1,5})\.([\w-]+)$/.exec(t), b = hex ? 6 : 4, n = hex ? 2 : 3; if (!m) return ''; let s = ''; for (const c of m[2]) { let v = ABC.indexOf(c), p = ''; for (let k = 0; k < n; k++) { p = v % b + p; v = Math.floor(v / b); } s += p; } return s.slice(0, +m[1]); };
  let start = null, list = [], at = 0, frames = [], play = false, timer = 0, link = '', from = '4';
  function replay(id, r) {
    const b = R.BOARDS[id]; if (!b || typeof r.log !== 'string') return; const x = R.start({ ...b, seed: N(r.seed) }); if (r.from && Array.isArray(r.from.cells) && r.from.cells.length === x.G.N) { if (r.from.cells.join() !== Array.from(x.cells).join() || N(r.from.score)) { x.cells = Uint8Array.from(r.from.cells); x.score = N(r.from.score); x.n = N(r.from.n); x.from = { cells: r.from.cells, n: x.n, score: x.score }; } }
    start = x; list = R.tokens(r.log); from = id; link = !N(x.from.score) && list.length < 6000 ? `${location.href.split(/[?#]/)[0]}#r=${id}.${N(r.seed)}.${small(r.log, b.hex)}` : ''; go('replay');
  }
  function to(i, slide) {
    i = Math.max(0, Math.min(list.length, i)); if (slide && i === at + 1) { const r = R.act(g, list[at]); if (r) { at = i; view.move(r, g, pace() > 90 ? 1 : .7); if (pace() > 90) sound(r); return hud(); } play = false; list.length = at; return hud(); }
    const k = Math.floor(i / 100); let f = frames[k]; if (!f) { let h = frames.length ? { ...frames[frames.length - 1], cells: frames[frames.length - 1].cells.slice() } : R.rerun(start, []); if (!frames.length) frames.push({ ...h, cells: h.cells.slice() }); while (frames.length <= k) { for (const t of list.slice(h.log.length, h.log.length + 100)) if (!R.act(h, t)) break; frames.push({ ...h, cells: h.cells.slice() }); } f = frames[k]; }
    g = { ...f, cells: f.cells.slice() }; for (let j = k * 100; j < i; j++) if (!R.act(g, list[j])) break; at = i; view.set(g); hud();
  }
  const pace = () => ({ 1: 420, 4: 110, 16: 24 })[$('r-speed').querySelector('.on').dataset.x];
  function hud() { chips('Score', num(g.score), 'Move', `${num(at)} / ${num(list.length)}`); $('r-at').value = at; $('r-play').textContent = play ? '⏸ Pause' : at >= list.length ? '↻ Again' : '▶ Play'; }
  function run() { clearTimeout(timer); if (!play || mode !== 'replay') return; if (document.hidden) { timer = setTimeout(run, 500); return; } if (at >= list.length) { play = false; hud(); return tip('That was the last move.'); } if (pace() < 30) to(at + 3); else to(at + 1, true); timer = setTimeout(run, pace()); }
  $('r-play').onclick = () => { if (!play && at >= list.length) to(0); play = !play; hud(); run(); }; $('r-at').oninput = () => { play = false; to(+$('r-at').value); }; $('r-back').onclick = () => go('play'); $('r-link').onclick = () => GS.copyLink(link, '🔗 Link copied! It shows this whole game.');
  $('r-speed').onclick = e => { const b = e.target.closest('button'); if (b) $('r-speed').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); };
  MODES.replay = {
    open() { frames = []; if (!start) return go('play'); $('r-at').max = list.length; $('r-link').hidden = !link; tip(`<b>A whole game, move by move.</b> ${R.BOARDS[from].name} board.`); play = true; to(0); timer = setTimeout(run, 700); }, close() { play = false; clearTimeout(timer); }, leave() {},
    key(e) { if (e.target.closest('button')) return false; if (e.code === 'Space' || e.code === 'KeyP') { $('r-play').click(); return true; } if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') { play = false; to(at + (e.code === 'ArrowRight' ? 1 : -1), e.code === 'ArrowRight'); return true; } if (e.code === 'Escape') { go('play'); return true; } return false; },
  };
  window.openLink = h => { const m = /^#r=(\w{1,8})\.(\d{1,10})\.(\d{1,5}\.[\w-]{1,4000})$/.exec(h), b = m && R.BOARDS[m[1]]; if (!b || !Object.hasOwn(R.BOARDS, m[1])) return false; const log = big(m[3], b.hex); if (!log) return false; replay(m[1], { seed: +m[2], log }); return true; };
}
