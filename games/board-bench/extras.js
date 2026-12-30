// Everything around the games: rules, options, your results, and the match with five mixed games.
'use strict';
const dlg = document.body.appendChild(el('dialog', { id: 'dlg', 'aria-labelledby': 'dlg-t' }));
function dialog(title, ...kids) { const x = el('button', { className: 'icon-btn close', textContent: '✕', 'aria-label': 'Close' }); x.onclick = () => dlg.close(); dlg.replaceChildren(el('div', { className: 'dlg-top' }, el('h2', { id: 'dlg-t', textContent: title }), x), ...kids); if (!dlg.open) dlg.showModal(); const first = dlg.querySelector('.primary'); if (first) first.focus({ preventScroll: true }); dlg.scrollTop = 0; return dlg; }   // (Enter does the main thing)
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
const toggle = (label, on, f, note) => { const i = el('input', { type: 'checkbox', checked: on }); i.onchange = () => f(i.checked); return el('label', { className: 'toggle' }, el('span', {}, label, note ? el('small', { className: 'muted', textContent: note }) : null), i); };

// ---------- Rules ----------
function rules(id = g && g.id) {
  if (!id) return; const box = el('div', { className: 'rules' }), list = RULES[id](); dialog(INFO[id].name, box, id === 'checkers' ? toggle('Flying kings', optOf(id) === 1, v => option(id, v), 'Kings go as far as they like. Counts from the next game.') : id === 'hex' ? toggle('Swap rule', optOf(id) === 1, v => option(id, v), 'The second player may take over the first piece. Counts from the next game.') : null, el('div', { className: 'row' }, (() => { const b = el('button', { className: 'btn primary', textContent: '✓ Got it' }); b.onclick = () => dlg.close(); return b; })()));
  list.forEach(([text, s, ui], k) => { const cv = el('canvas', { 'aria-hidden': 'true' }), V = Looks[id]; cv.style.aspectRatio = V.w / V.h; box.append(el('figure', {}, cv, el('figcaption', {}, el('b', { textContent: k + 1 }), text))); const u = ui === 'win' ? { win: Games[id].line(s) } : ui; picture(cv, id, s, { aim: -1, cursor: -1, ...u }); });
}
const option = (id, v) => { S.opts[id] = v ? 1 : 0; save(); GS.sfx('click'); };

// ---------- Options ----------
function options() {
  const names = [0, 1].map(k => { const i = el('input', { className: 'field', value: S.names[k], maxLength: 12, placeholder: COLORS[k], 'aria-label': `Name of ${COLORS[k]}`, autocomplete: 'off' }); i.oninput = () => { S.names[k] = clean(i.value); save(); if (g) chips(); }; return el('label', { className: 'nm nm' + k }, el('u'), i); });
  const first = el('div', { className: 'seg', role: 'group', 'aria-label': 'Who starts the next game?' }, ...[0, 1].map(v => { const b = el('button', { textContent: g && g.foe === 'cpu' ? ['You', FOES[g.level - 1][0]][v] : S.names[v] || COLORS[v], className: (S.first[g ? g.id : ''] || 0) === v ? 'on' : '' }); b.onclick = () => { S.first[g.id] = v; save(); first.querySelectorAll('button').forEach((x, k) => x.classList.toggle('on', k === v)); GS.sfx('click'); }; return b; }));
  dialog('Options', g && !['far', 'daily'].includes(g.foe) ? el('div', { className: 'opt' }, el('b', { textContent: 'Who starts the next game?' }), first) : null, toggle('Show possible moves', S.dots, v => { S.dots = v; save(); GS.sfx('click'); if (g) marks(); }), g && g.id === 'checkers' ? toggle('Flying kings', optOf('checkers') === 1, v => option('checkers', v), 'Counts from the next game.') : g && g.id === 'hex' ? toggle('Swap rule', optOf('hex') === 1, v => option('hex', v), 'The second player may take over the first piece.') : null, el('div', { className: 'opt' }, el('b', { textContent: 'Names for two people' }), el('div', { className: 'names' }, ...names)), el('p', { className: 'muted small keys', textContent: 'Keys: arrows and Enter to play, U to undo, H for a hint, Esc to let go of a piece.' }));
}

// ---------- Your results ----------
function results() {
  const t = el('div', { className: 'stats' }); t.append(el('span', { className: 'muted', textContent: 'Game' }), ...['Won', 'Lost', 'Best run'].map(x => el('span', { className: 'muted num', textContent: x })), el('span', { className: 'muted', textContent: 'Beaten' }));
  for (const id of IDS) { const x = stat(id); t.append(el('b', { textContent: INFO[id].name }), ...[x.w, x.l, x.top].map(v => el('span', { className: 'num', textContent: x.n ? v : '-' })), el('span', { className: 'pips', role: 'img', 'aria-label': FOES.filter((_, k) => x.by[k]).map(f => f[0]).join(', ') || 'nobody yet' }, ...x.by.map(v => el('i', { className: v ? 'on' : '' })))); }
  const beaten = IDS.reduce((a, id) => a + stat(id).by.filter(x => x).length, 0), two = IDS.reduce((a, id) => a + stat(id).two, 0);
  dialog('Your results', el('p', { textContent: `You have won ${wins()} games against the computer, and beaten ${beaten} of ${IDS.length * 4} computer players.${two ? ` You played ${two} games with other people.` : ''}` }), t, el('p', { className: 'muted small', textContent: 'The four fields stand for Twig, Plank, Oak and Old Root.' }));
}

// ---------- The match: five mixed games, who wins three first ----------
const POOL = ['four', 'tumble', 'checkers', 'reversi', 'snails', 'dots', 'ultimate', 'mancala', 'five', 'hex', 'takeover'];   // ✏️ EDIT: the games that can come in a match
const goodMatch = m => { m = obj(m); return Array.isArray(m.list) && m.list.length === 5 && m.list.every(x => IDS.includes(x)) && [0, 1, 2, 3, 4].includes(m.i) && Array.isArray(m.score) && m.score.length === 2 && m.score.every(x => x >= 0 && x < 4) && ['cpu', 'two'].includes(m.foe) && [1, 2, 3, 4].includes(m.level) ? m : null; };
function match() {
  const old = goodMatch(S.more.match), foe = S.foe === 'cpu' ? 'cpu' : 'two', who = foe === 'cpu' ? ['You', FOES[S.level - 1][0]] : [0, 1].map(k => S.names[k] || COLORS[k]); let list = Think0(POOL).slice(0, 5); const box = el('ol', { className: 'mlist' }), show = () => box.replaceChildren(...list.map(id => el('li', { textContent: INFO[id].name })));
  show(); const names = foe === 'two' ? el('div', { className: 'names' }, ...[0, 1].map(k => { const i = el('input', { className: 'field', value: S.names[k], maxLength: 12, placeholder: COLORS[k], 'aria-label': `Name of ${COLORS[k]}`, autocomplete: 'off' }); i.oninput = () => { S.names[k] = clean(i.value); save(); }; return el('label', { className: 'nm nm' + k }, el('u'), i); })) : null;
  const go = el('button', { className: 'btn gold primary', textContent: '▶ Start the match' }), mix = el('button', { className: 'btn', textContent: '🔀 Other games' }), more = old ? el('button', { className: 'btn', textContent: `Go on: ${old.score[0]} to ${old.score[1]}` }) : null; mix.onclick = () => { list = Think0(POOL).slice(0, 5); show(); GS.sfx('click'); };
  go.onclick = () => { S.more.match = { list, i: 0, score: [0, 0], foe, level: S.level }; save(); dlg.close(); round(); }; if (more) more.onclick = () => { dlg.close(); round(); };
  dialog('Best of 5', el('p', { textContent: `${who[0]} against ${who[1]}. Five different games, and who wins three of them first wins the match.` }), names, box, el('div', { className: 'row' }, go, mix, more));
}
const Think0 = l => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };   // (mixed)
function round() { const m = goodMatch(S.more.match); if (!m) return; const id = m.list[m.i], red = m.i % 2; if (location.hash !== '#' + id) history.pushState(null, '', '#' + id); begin(id, { foe: m.foe, level: m.level, me: m.foe === 'cpu' ? red : 0, swap: red, extra: 'match' }); }
on('card', (title, text) => {
  if (!g || g.extra !== 'match') return; const m = goodMatch(S.more.match), w = cur().w; if (!m) return; const k = w < 2 ? colorOf(w) : -1; if (!g.scored) { g.scored = true; if (k >= 0) m.score[k]++; m.i++; m.over = m.score[0] > 2 || m.score[1] > 2 || m.i > 4; if (m.over) delete S.more.match; else S.more.match = m; save(); g.m = m; }
  const M = g.m || m, who = [0, 1].map(c => nameOf(c ^ g.swap)), end = M.over, best = M.score[0] === M.score[1] ? -1 : M.score[0] > M.score[1] ? 0 : 1, row = el('div', { className: 'row' }), add = (label, cls, f) => { const b = el('button', { className: 'btn ' + cls, textContent: label }); b.onclick = f; row.append(b); };
  if (end) { GS.result('bench-match', 1); if (best >= 0) GS.confetti(); } $('card').replaceChildren(el('h2', { textContent: end ? best < 0 ? 'Nobody wins the match!' : who[best] === 'You' ? 'You win the match!' : `${who[best]} wins the match!` : title }), el('p', { className: 'score' }, el('b', { className: 'c0', textContent: M.score[0] }), ' : ', el('b', { className: 'c1', textContent: M.score[1] })), el('p', { textContent: end ? `After ${M.i} games.` : `Next game: ${INFO[M.list[M.i]].name}` }), row);
  if (end) add('▶ Another match', 'gold primary', () => { shelf(); match(); }); else add('▶ Go on', 'gold primary', round); add('👀 See the board', '', () => $('overlay').classList.remove('show')); add('All games', '', shelf); $('overlay').classList.add('show'); return true;
});
on('again', () => { if (g && g.extra === 'match') { begin(g.id, { foe: g.foe, level: g.level, me: g.me, swap: g.swap, extra: 'match' }); return true; } });

// ---------- The keys on the shelf ----------
const special = (id, icon, title, line, f) => { let b = $(id); if (!b) { b = el('button', { className: 'big-key', id }, el('span', { className: 'ic' }), el('span', {}, el('b'), el('small'))); $('specials').append(b); } b.querySelector('.ic').textContent = icon; b.querySelector('b').textContent = title; b.querySelector('small').textContent = line; b.onclick = () => { GS.sfx('click'); f(); }; return b; };
on('shelf', () => { if (window.Daily) Daily.key(); const m = goodMatch(S.more.match); special('k-match', '🏆', 'Best of 5', m ? `Go on: ${m.score[0]} to ${m.score[1]}` : 'Five mixed games', match); });
$('rules').onclick = () => rules(); $('options').onclick = options; $('wins').closest('.chip').replaceWith(el('button', { className: 'btn', id: 'res', 'aria-label': 'Your results' }, '📊 ', el('span', { id: 'wins', textContent: '0' }), ' won')); $('res').onclick = results;
