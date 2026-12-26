'use strict';
// Card Corner: the menu, saved games, numbers, looks, hints and links. The tables themselves are in solo.js and duel.js.
const $ = id => document.getElementById(id), GAMES = Rules.GAMES;
const clock = t => (t >= 3600 ? (t / 3600 | 0) + ':' + String((t % 3600) / 60 | 0).padStart(2, '0') : String(t / 60 | 0)) + ':' + String(t % 60).padStart(2, '0');
// ✏️ EDIT: the menu: name, one line, the kinds of the game, the first tip, the rules
const MENU = {
  klondike: ['Klondike', 'The classic: build each suit from ace to king', { 1: '1 card', 3: '3 cards' }, 'Tap a card and it goes to the best place. You can drag it too.', ['Build the four suits at the ' + 'edge of the table, from ace up to king.', 'On the table, cards go down in turn: a red 6 on a black 7.', 'Move whole rows together. Only a king can start an empty column.', 'Tap the closed pile for new cards. With "3 cards" you get three at once.']],
  tripeaks: ['TriPeaks', 'One more or one less: clear three peaks', null, 'Tap a card that is one more or one less than the open one at the edge.', ['Take cards that are one more or one less than the open card. King and ace connect.', 'A closed card turns over when nothing lies on it.', 'No card fits? Tap the closed pile for a new one.', 'Clear all three peaks to win.']],
  spider: ['Spider', 'Make rows from king down to ace', { 1: '1 suit', 2: '2 suits', 4: '4 suits' }, 'Put cards in order: an 8 goes on a 9. Tap or drag.', ['Put cards on a card that is one higher: an 8 on a 9.', 'A row of one suit moves together. A full row from king to ace leaves the table.', 'Tap the closed pile for ten more cards. No column may be empty then.', 'Clear all eight rows to win. Start with 1 suit.']],
  freecell: ['FreeCell', 'All cards are open. Think ahead', null, 'Four free places can hold one card each. Tap a card to move it.', ['Build the four suits from ace up to king.', 'On the table, cards go down in turn: a red 6 on a black 7. Any card can start an empty column.', 'Four free places hold one card each. The more are free, the longer the rows you can move.', 'Nearly every deal can be won.']],
  pyramid: ['Pyramid', 'Find two cards that make 13', null, 'Tap two cards that make 13 together, like 6 and 7. Kings go alone.', ['Take two open cards that make 13: ace 1, jack 11, queen 12. A king is 13 and goes alone.', 'Tap one card and it finds its partner, or drag it onto the one you want.', 'You can use the open card at the edge too. You may go through the closed pile three times.', 'Clear the pyramid to win.']],
  golf: ['Golf', 'Quick rounds: one more or one less', { 1: 'Round', 2: 'Classic' }, 'Tap a card at the bottom of a column that is one more or one less than the open card.', ['Take the lowest card of a column if it is one more or one less than the open card.', 'In "Round" the king and the ace connect. In "Classic" they don\'t, that is harder.', 'No card fits? Tap the closed pile for a new one.', 'Clear all seven columns to win.']],
  yukon: ['Yukon', 'Every open card can move, with all on top of it', null, 'You can move any open card, even with a messy row on top of it.', ['Build the four suits from ace up to king.', 'Cards go down in turn: a red 6 on a black 7. Any open card can move, and everything on top comes along.', 'Only a king can start an empty column.', 'There is no closed pile: all cards are on the table.']],
};
const ALL = { ...MENU, ...(typeof Duel !== 'undefined' ? Duel.MENU : {}) }, isSolo = g => !!GAMES[g];
const kindName = (g, v) => (ALL[g][2] || {})[v] || '';

// ---- what we remember. Broken or old saved data never stops the game ----------------------------------
const num = (x, d = 0) => Number.isFinite(x) && x >= 0 ? x : d;
const data = (() => {
  const r = GS.store.get('card-corner', {}), o = { wins: num(r.wins), g: {}, days: {}, kind: {}, sure: r.sure !== false, tips: {} };
  for (const k in r.g || {}) if (/^[a-z]+\d$/.test(k) && r.g[k] && typeof r.g[k] === 'object') { const x = r.g[k]; o.g[k] = { p: num(x.p), w: num(x.w), s: num(x.s), b: num(x.b), t: num(x.t), m: num(x.m) }; }
  for (const k in r.days || {}) if (+k > 0) o.days[+k] = num(r.days[k]); for (const g in ALL) { o.kind[g] = num((r.kind || {})[g]) || 0; o.tips[g] = num((r.tips || {})[g]); } return o;
})();
const keep = () => GS.store.set('card-corner', data);
const numbers = id => data.g[id] || (data.g[id] = { p: 0, w: 0, s: 0, b: 0, t: 0, m: 0 });
const pack = list => list.map(m => m.map(x => x.toString(36)).join('')).join(''), unpack = t => typeof t === 'string' ? (t.match(/[0-9a-z]{3}/g) || []).map(x => [...x].map(c => parseInt(c, 36))) : [];
const saves = (() => { const r = GS.store.get('card-corner-save', {}), o = {}; for (const g in ALL) if (r[g] && typeof r[g] === 'object') o[g] = r[g]; o.stash = {}; for (const g in MENU) if (r.stash && r.stash[g] && typeof r.stash[g] === 'object') o.stash[g] = r.stash[g]; return o; })();   // stash: your own game waits here while you play the deal of the day or a friend's cards
let later = 0; const store = () => { clearTimeout(later); later = 0; GS.store.set('card-corner-save', saves); };
function remember() {   // the running game, after every move
  const S = Solo; if (!S.on || !S.s) return; if (S.won) delete saves[S.s.g]; else saves[S.s.g] = { v: S.s.v, no: S.s.no, l: pack(S.list), t: S.t, at: Date.now(), day: S.info.day, rival: S.info.rival, helped: S.info.helped, c: S.info.c };
  if (!later) later = setTimeout(store, 500);
}
GS.leaving(() => { if (typeof Duel !== 'undefined' && Duel.on) Duel.save(); remember(); store(); keep(); });
const streakDays = () => { const d = Deals.today(); let n = 0, k = data.days[d] !== undefined ? d : d - 1; while (data.days[k] !== undefined) { n++; k--; } return n; };

// ---- the menu --------------------------------------------------------------------------------------------
const oneMore = { klondike: '🃏' };
function lobby() {
  if (Solo.on) { remember(); Solo.stop(); } if (typeof Duel !== 'undefined' && Duel.on) Duel.stop(); rest(); store(); document.body.classList.remove('playing'); $('play').hidden = true; $('overlay').classList.remove('show'); document.title = 'Card Corner · Mishmash';
  $('wins').textContent = data.wins; $('streak').textContent = streakDays();
  const open = Object.keys(saves).filter(g => isSolo(g) && saves[g].l).sort((a, b) => num(saves[b].at) - num(saves[a].at))[0], day = Deals.daily(Deals.today()), done = data.days[day.day] !== undefined, box = $('lobby');
  const tile = g => `<button class="tile" data-g="${g}">${Art.pic(g)}${saves[g] && (saves[g].l || !isSolo(g)) ? '<em>▶ Go on</em>' : ''}<span><b>${ALL[g][0]}</b><small>${ALL[g][1]}</small></span></button>`;
  box.innerHTML = `<div class="strip"><button class="go-on" data-g="${open || 'klondike'}"><span class="ic">▶</span><span><b>${open ? 'Go on with ' + MENU[open][0] : 'Play Klondike'}</b><small>${open ? `${saves[open].l.length / 3} moves, ${clock(num(saves[open].t))}` : 'The most famous solitaire. This deal can be won'}</small></span></button>
    <button class="go-on day" data-day><span class="ic">📅</span><span><b>Deal of the day: ${MENU[day.g][0]}</b><small>${done ? 'Done in ' + clock(data.days[day.day]) + '. A new one comes tomorrow' : 'Everybody gets the same cards today'}</small><span class="days" aria-hidden="true">${[6, 5, 4, 3, 2, 1, 0].map(k => `<i class="${data.days[day.day - k] !== undefined ? 'on' : ''}${k ? '' : ' now'}">${data.days[day.day - k] !== undefined ? '✓' : ''}</i>`).join('')}</span></span></button></div>
    <h2>Solitaires</h2><div class="tiles">${Object.keys(MENU).map(tile).join('')}</div>${typeof Duel !== 'undefined' ? `<h2>Against the computer</h2><div class="tiles">${Object.keys(Duel.MENU).map(tile).join('')}</div>` : ''}
    <div class="row"><button class="btn" data-do="looks">🎨 Looks of the cards</button><button class="btn" data-do="numbers">📊 Your numbers</button></div>`;
}
$('lobby').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; GS.sfx('click'); if (b.dataset.g) go(b.dataset.g); else if ('day' in b.dataset) playDay(); else if (b.dataset.do) DO[b.dataset.do](); });
let want = null; const special = (g, w) => { const s = saves[g]; if (s && s.l && !s.day && !s.rival) saves.stash[g] = s; delete saves[g]; want = w; };
const playDay = () => { const d = Deals.daily(Deals.today()), s = saves[d.g]; if (!(s && s.day === d.day)) special(d.g, { v: d.v, no: d.no, info: { day: d.day } }); go(d.g); };

// ---- starting a game: the address says which one, so "back" on a phone goes to the menu ---------------------
function go(g) { if (location.hash !== '#' + g) history.pushState(null, '', '#' + g); open(g); }
function open(g) {
  if (Solo.on) { remember(); Solo.stop(); } if (typeof Duel !== 'undefined' && Duel.on) Duel.stop(); rest(); document.body.classList.add('playing'); $('play').hidden = false; $('overlay').classList.remove('show'); document.title = ALL[g][0] + ' · Card Corner'; scrollTo(0, 0);
  if (!isSolo(g)) { Duel.start(g); return; }
  tools(); if (want) { const w = want; want = null; return deal(g, w.v, w.no, w.info); }
  if (!saves[g] && saves.stash[g]) { saves[g] = saves.stash[g]; delete saves.stash[g]; }
  const s = saves[g], ok = s && GAMES[g].variants.includes(s.v) && num(s.no) >= 1; if (ok) begin(g, s.v, s.no, { list: unpack(s.l), t: num(s.t), info: { day: num(s.day) || undefined, rival: num(s.rival) || undefined, helped: !!s.helped, c: !!s.c } });
  else deal(g, data.kind[g] || GAMES[g].variants[0]);
}
function pickNo(g, v) { const l = Deals.list(g + v), last = Solo.s && Solo.s.g === g ? Solo.s.no : 0; if (!data.sure || !l.length) return 1 + Math.floor(Math.random() * 99999); let n; do n = l[Math.floor(Math.random() * l.length)]; while (n === last && l.length > 1); return n; }
function deal(g, v, no = pickNo(g, v), info = {}) {
  const old = saves[g]; if (old && old.c && !(old.no === no && old.v === v)) { const n = numbers(g + old.v); n.s = 0; }   // left without winning: the row of wins ends
  if (!info.day && !info.rival) data.kind[g] = v; keep(); begin(g, v, no, { info }); GS.played('card-corner');
}
let tipT = 0;
function begin(g, v, no, opt) {
  $('overlay').classList.remove('show'); rest(); way = null; const day = opt.info && opt.info.day, sure = Deals.has(g + v, no);
  $('gname').innerHTML = `${MENU[g][0]}<small>${day ? 'Deal of the day' : [kindName(g, v), 'deal ' + no].filter(Boolean).join(' · ')}</small>`; $('gname').title = sure ? 'This deal can be won' : 'Nobody knows if this deal can be won';
  $('play').classList.remove('duel'); $('mlabel').textContent = 'Moves'; $('time').previousSibling.textContent = 'Time'; $('time').textContent = clock(opt.t || 0); Solo.start(g, v, no, opt);
  clearTimeout(tipT); if (opt.info && opt.info.rival) tipT = setTimeout(() => Felt.line(`Your friend won this deal in ${clock(opt.info.rival)}. Can you be faster?`, 5200), 1300);
  else if (data.tips[g] < 2 && !(opt.list || []).length) { data.tips[g]++; keep(); tipT = setTimeout(() => { if (Solo.on && Solo.s.g === g && !Solo.list.length) { const h = Rules.hint(Solo.s); if (h && h[0] !== GAMES[g].stock) Solo.show(h, MENU[g][3]); else Felt.line(MENU[g][3], 5000); } }, 1500); }
}
Solo.ontick = () => { $('time').textContent = clock(Solo.t); };
Solo.onchange = () => {
  const S = Solo, k = S.list.length; $('moves').textContent = k; const b = $('tools').querySelectorAll('button'); if (b.length > 5) { b[0].disabled = !k; b[1].disabled = !S.undone.length; }
  if (k && !S.info.c) { S.info.c = true; if (!S.info.helped) { numbers(S.s.g + S.s.v).p++; keep(); } } remember();
};
Solo.onstuck = () => { const S = Solo, C = GAMES[S.s.g]; if (!C.onWaste && !C.pairs) return; const s = S.s, left = s.p.slice(0, C.spots || C.cols).reduce((n, q) => n + q.length, 0); setTimeout(() => { if (Solo.s !== s) return; GS.sfx('lose'); card(`<h2>No moves left</h2><div class="big">${left}</div><p>${left === 1 ? 'card was' : 'cards were'} still on the table. So close!</p><div class="row"><button class="btn gold" data-do="again">↺ Same deal again</button><button class="btn" data-do="lastgood">Back to a good spot</button><button class="btn" data-do="fresh">New deal</button></div>`); }, 1500); };
function card(html) { $('card').innerHTML = html; $('overlay').classList.add('show'); }

Solo.onwin = () => {
  const S = Solo, s = S.s, id = s.g + s.v, n = numbers(id), { day, rival, helped } = S.info; delete saves[s.g]; store(); rest(); GS.sfx('win'); let text = '', best = false;
  if (!helped) {
    data.wins++; n.w++; n.s++; n.b = Math.max(n.b, n.s); best = n.w > 1 && S.t < n.t; if (!n.t || S.t < n.t) n.t = S.t; if (!n.m || S.list.length < n.m) n.m = S.list.length; if (day && data.days[day] === undefined) data.days[day] = S.t; keep();
    GS.best('card-corner', data.wins); GS.result('card-won', 1); if (day) GS.result('card-day', 1);
  }
  const next = GAMES[s.g].variants[GAMES[s.g].variants.indexOf(s.v) + 1]; if (best) text = 'Your best time so far! '; else if (n.w > 1 && !helped) text = `Your best is ${clock(n.t)}. `;
  if (rival && !helped) text = S.t < rival ? `You beat your friend's ${clock(rival)}! ` : `Your friend needed ${clock(rival)}. `; if (day && !helped) text += streakDays() > 1 ? `${streakDays()} days in a row. ` : 'That was the deal of the day. ';
  const html = helped ? `<h2>That's how it goes</h2><p>The computer helped here, so this one doesn't count. Now you?</p><div class="row"><button class="btn gold" data-do="again">↺ Play this deal</button><button class="btn" data-do="fresh">New deal</button><button class="btn" data-do="menu">All games</button></div>`
    : `<h2>🏆 You won!</h2><div class="big">${clock(S.t)}</div><p>${text}${S.list.length} moves${n.s > 1 ? `, ${n.s} wins in a row` : ''}.</p><div class="row"><button class="btn gold" data-do="fresh">New deal</button><button class="btn" data-do="share">📤 Challenge a friend</button>${next && n.w ? `<button class="btn" data-do="harder">Harder: ${kindName(s.g, next)}</button>` : ''}<button class="btn" data-do="menu">All games</button></div>`;
  if (GS.calm()) card(html); else Felt.party(() => { if (Solo.s === s) card(html); });
};

// ---- the thinking worker: hints, "can I still win?", the way back ------------------------------------------
let brain = null, asked = 0, way = null, playing = 0; const waits = new Map();
function ask(list, opt) {
  const { g, v, no } = Solo.s; if (!brain) { brain = new Worker('solver.js'); brain.onmessage = e => { const f = waits.get(e.data.id); waits.delete(e.data.id); if (f) f(e.data); }; brain.onerror = () => { waits.forEach(f => f({ r: 'maybe', n: 0 })); waits.clear(); }; }
  return new Promise(ok => { const id = ++asked; waits.set(id, ok); brain.postMessage({ id, g, v, no, list, ...opt }); });
}
function rest() { if (brain) { brain.terminate(); brain = null; } waits.clear(); clearTimeout(playing); playing = 0; }
const same = list => Solo.on && pack(Solo.list) === pack(list);
function onWay() { if (!way) return null; const all = way.base + way.l, cur = pack(Solo.list); return all.startsWith(cur) && cur.length >= way.base.length ? unpack(all.slice(cur.length, cur.length + 3))[0] || null : null; }
async function hint() {
  if (!Solo.on || Solo.won) return; const now = Solo.glowing(); if (now) { Solo.play(now); return; }
  let m = onWay(); if (!m) { const list = Solo.list.slice(), slow = setTimeout(() => Felt.line('Thinking…', 1500), 350), r = await ask(list, { ms: 1100, max: 25000, width: Solo.s.g === 'spider' ? 150 : 0 }); clearTimeout(slow); if (!same(list)) return; if (r.r === 'yes') { way = { base: pack(list), l: pack(r.moves) }; m = onWay(); } }
  m = m || Rules.hint(Solo.s); if (m) Solo.show(m); else Felt.line('I see no good move here. Try Undo, or a new deal.');
}
async function canWin() {
  if (!Solo.on || Solo.won) return; const list = Solo.list.slice(); Felt.line('🔮 Trying thousands of ways…', 12000);
  const r = await ask(list, { ms: 6000, max: 110000, width: Solo.s.g === 'spider' ? 400 : 0 }); if (!same(list)) return; Felt.line('');
  const back = list.length ? '<button class="btn gold" data-do="lastgood">↶ Back to a good spot</button>' : '<button class="btn gold" data-do="fresh">New deal</button>';
  if (r.r === 'yes') { way = { base: pack(list), l: pack(r.moves) }; ask2('Yes, you can still win!', '<p>I found a way from here. (I can see the closed cards too.)</p>', '<button class="btn gold" data-do="hint">💡 Show the next move</button><button class="btn" data-do="watch">▶ Let the computer play</button>'); }
  else if (r.r === 'no') ask2('No, not from here', '<p>I tried every possible way. But a few moves earlier it may still work.</p>', back);
  else ask2('I don\'t know', `<p>I looked at ${r.n.toLocaleString('en')} positions and found no way from here. That doesn't mean there is none.</p>`, back);
}
const ask2 = (t, html, keys) => dialog(t, html + `<div class="row">${keys}</div>`);
// if a position can be won, every earlier one can be won too. So the last good spot is found by halving, like looking up a word
async function lastGood() {
  $('overlay').classList.remove('show'); const list = Solo.list.slice(), n = list.length; Felt.line('🔮 Looking for the last good spot…', 15000); const good = async k => { const r = await ask(list.slice(0, k), { ms: 1600, max: 40000, width: Solo.s.g === 'spider' ? 200 : 0 }); if (r.r === 'yes') way = { base: pack(list.slice(0, k)), l: pack(r.moves) }; return r.r === 'yes'; };
  if (!await good(0) && !Deals.has(Solo.s.g + Solo.s.v, Solo.s.no)) { if (same(list)) Felt.line('I found no way to win this deal at all. Better take a new one.', 5000); return; }
  let lo = 0, hi = n; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (await good(mid)) lo = mid; else hi = mid; if (!same(list)) return; }
  if (!same(list)) return; Solo.undo(n - lo); Felt.line(lo ? `Back ${n - lo} move${n - lo > 1 ? 's' : ''}. From here I know a way to win.` : 'Back at the start. From here it can be won.', 4500);
}
function watch() {   // the computer plays its way; any tap stops it
  if (!onWay()) return; Solo.info.helped = true; Felt.line('Tap anywhere to stop.', 2500); const stop = () => { clearTimeout(playing); playing = 0; removeEventListener('pointerdown', stop, true); removeEventListener('keydown', stop, true); }; setTimeout(() => { addEventListener('pointerdown', stop, true); addEventListener('keydown', stop, true); }, 300);
  const next = () => { const m = onWay(); if (!m || !Solo.on || Solo.won) return stop(); Solo.play(m); if (!Solo.won) playing = setTimeout(next, 210); else stop(); }; playing = setTimeout(next, 500);
}

// ---- keys under the table ------------------------------------------------------------------------------------
const TOOLS = [['↶', 'Undo', 'undo', 'U'], ['↷', 'Redo', 'redo', 'R'], ['💡', 'Hint', 'hint', 'H'], ['🔮', 'Can I win?', 'canwin', 'W'], ['🔄', 'New', 'new', 'N'], ['☰', 'More', 'more', 'M']];
function tools(list = TOOLS) { $('tools').innerHTML = list.map(([i, t, d, k]) => `<button data-do="${d}" title="${t}${k ? ' (' + k + ')' : ''}"><i aria-hidden="true">${i}</i>${t}</button>`).join(''); $('tools').style.gridTemplateColumns = ''; }
const dlg = document.createElement('dialog'); document.body.append(dlg);
function dialog(title, html) { dlg.innerHTML = `<h2>${title}</h2>${html}<div class="row" style="margin-top:14px"><button class="btn" data-x>Close</button></div>`; dlg.setAttribute('aria-label', title); if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; }
const shareLink = () => { const s = Solo.s, u = location.href.split('#')[0]; GS.copyLink(`${u}#${s.g}-${s.v}-${s.no}${Solo.won ? '-' + Math.max(1, Solo.t) : ''}`, Solo.won ? '🔗 Link copied. Your friend gets the same cards and sees your time!' : '🔗 Link copied. Your friend gets the same cards!'); };
const DO = {
  undo: () => Solo.undo(), redo: () => Solo.redo(), hint, canwin: canWin, lastgood: lastGood, watch, menu: () => { if (location.hash) history.pushState(null, '', location.pathname + location.search); lobby(); },
  fresh: () => deal(Solo.s.g, Solo.s.v), harder: () => { const v = GAMES[Solo.s.g].variants; deal(Solo.s.g, v[v.indexOf(Solo.s.v) + 1]); }, share: shareLink,
  again: () => { const { g, v, no } = Solo.s, { day, rival } = Solo.info; deal(g, v, no, { day, rival }); },
  new: () => {
    const { g, v } = Solo.s, C = GAMES[g]; if (!Solo.list.length && C.variants.length < 2) return deal(g, v);
    dialog('New deal', `${C.variants.length > 1 ? `<div class="seg" style="margin-bottom:12px">${C.variants.map(x => `<button data-v="${x}" class="${x === v ? 'on' : ''}">${kindName(g, x)}</button>`).join('')}</div>` : ''}
      <div class="row"><button class="btn gold" data-do="deal">New cards</button><button class="btn" data-do="again">↺ Same cards</button></div>
      <label class="toggle" style="margin:14px 0"><input type="checkbox" id="sure" ${data.sure ? 'checked' : ''}> <span>Only deals that can be won</span></label>${g === 'spider' ? '<p class="muted">With 4 suits nobody knows which deals can be won. Very hard!</p>' : ''}
      <div class="row"><label for="no">Deal number</label><input id="no" class="field" inputmode="numeric" maxlength="5" style="width:96px" placeholder="1 to 99999"><button class="btn" data-do="number">Play it</button></div>`);
  },
  deal: () => { const on = dlg.querySelector('.seg .on'); deal(Solo.s.g, on ? +on.dataset.v : Solo.s.v); },
  number: () => { const n = parseInt($('no').value, 10), on = dlg.querySelector('.seg .on'); if (!(n >= 1 && n <= 99999)) return GS.toast('Type a number from 1 to 99999.'); deal(Solo.s.g, on ? +on.dataset.v : Solo.s.v, n); },
  more: () => dialog(ALL[Solo.s.g][0], `<div class="more">${[['rules', '❓', 'How to play'], ['looks', '🎨', 'Looks'], ['numbers', '📊', 'Your numbers'], ['share', '📤', 'Share these cards'], ['again', '↺', 'Start again'], ['menu', '🃏', 'All card games']].map(([d, i, t]) => `<button class="big-key" data-do="${d}"><span class="ic">${i}</span><span><b>${t}</b></span></button>`).join('')}</div>`),
  rules: () => { const g = Solo.on ? Solo.s.g : Duel.g; dialog('How to play ' + ALL[g][0], `<ul class="rules">${ALL[g][4].map(t => `<li>${t}</li>`).join('')}</ul><p class="muted keys">Keys: ${isSolo(g) ? '<kbd>arrows</kbd> go around, <kbd>Enter</kbd> best place, <kbd>Space</kbd> pick up and put down, <kbd>D</kbd> new cards, <kbd>U</kbd> undo, <kbd>H</kbd> hint, <kbd>1</kbd> to <kbd>9</kbd> column, <kbd>P</kbd> pause.' : '<kbd>arrows</kbd> choose a card, <kbd>Enter</kbd> play it, <kbd>P</kbd> pause.'}</p>`); },
  looks: () => {
    const L = Felt.look, sw = { green: '#1d7a56', blue: '#1f5fb8', plum: '#7a3f9c', clay: '#a8512f', slate: '#44506b' };
    dialog('Looks of the cards', `<div class="backs">${Object.entries(Art.BACKS).map(([k, b]) => `<button data-back="${k}" class="${L.back === k ? 'on' : ''}" ${data.wins < b[4] ? 'disabled' : ''} aria-label="${b[0]}${data.wins < b[4] ? ', opens after ' + b[4] + ' wins' : ''}">${Art.svg(Art.back(k))}<small>${data.wins < b[4] ? b[4] + ' wins' : b[0]}</small></button>`).join('')}</div>
      <div class="felts" role="group" aria-label="Color of the table">${Object.entries(sw).map(([k, c]) => `<button data-felt="${k}" class="${L.felt === k ? 'on' : ''}" aria-label="Table ${k}" style="background:${c}"></button>`).join('')}</div>
      ${[['four', 'Four colors', 'Clubs green, diamonds blue'], ['big', 'Extra big numbers', ''], ['dark', 'Dark cards', ''], ['left', 'Left-handed', 'New cards on the left side'], ['up', 'Safe cards go up by themselves', '']].map(([k, t, l]) => `<label class="toggle look"><input type="checkbox" data-look="${k}" ${L[k] ? 'checked' : ''}> <span><b>${t}</b>${l ? `<small>${l}</small>` : ''}</span></label>`).join('')}`);
  },
  numbers: () => {
    const rows = Object.keys(data.g).filter(k => data.g[k].p || data.g[k].w).map(k => { const n = data.g[k], g = k.slice(0, -1), v = +k.slice(-1); if (!ALL[g]) return ''; return `<tr><th>${ALL[g][0]}${kindName(g, v) ? `<small>${kindName(g, v)}</small>` : ''}</th><td>${n.w} of ${Math.max(n.p, n.w)}</td><td>${n.p ? Math.min(100, Math.round(n.w / Math.max(n.p, n.w) * 100)) : 0}%</td><td>${n.t ? clock(n.t) : '-'}</td><td>${n.b}</td></tr>`; }).join('');
    dialog('Your numbers', rows ? `<div class="scroll"><table class="nums"><tr><td></td><td>Won</td><td>Win rate</td><td>Best time</td><td>In a row</td></tr>${rows}</table></div><p class="muted">${data.wins} wins in all. Daily deals: ${Object.keys(data.days).length}.</p>` : '<p>Play a game first, then you see your wins, best times and rows of wins here.</p>');
  },
  pause: () => { if ($('overlay').classList.contains('show')) return; card('<h2>⏸ Paused</h2><p>The clock stands still.</p><div class="row"><button class="btn gold" data-do="resume">▶ Go on</button><button class="btn" data-do="menu">All games</button></div>'); }, resume: () => $('overlay').classList.remove('show'),
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (e.target === dlg) return dlg.close(); if (!b || $('lobby').contains(b)) return;
  if (dlg.contains(b)) {
    const d = b.dataset; if ('x' in d) return dlg.close(); if (d.back) { Felt.setLook({ back: d.back }); return mark(b); } if (d.felt) { Felt.setLook({ felt: d.felt }); return mark(b); } if (d.v) return mark(b);
    if (d.do && !['rules', 'looks', 'numbers', 'number', 'share'].includes(d.do)) dlg.close();
  }
  if (b.id === 'back') return DO.menu(); const f = b.dataset.do && (Duel_do(b.dataset.do) || DO[b.dataset.do]); if (f) { if (b.closest('.card') && !['share'].includes(b.dataset.do)) $('overlay').classList.remove('show'); f(b); if (b.dataset.do === 'number' && dlg.open && +$('no').value >= 1 && +$('no').value <= 99999) dlg.close(); }
});
const mark = b => { b.parentNode.querySelectorAll('.on').forEach(x => x.classList.remove('on')); b.classList.add('on'); }, Duel_do = k => typeof Duel !== 'undefined' && Duel.on ? Duel.DO[k] : null;
dlg.addEventListener('change', e => { const t = e.target; if (t.id === 'sure') { data.sure = t.checked; keep(); } if (t.dataset.look) { Felt.setLook({ [t.dataset.look]: t.checked }); refit(); } });
$('table').addEventListener('pointerdown', () => { if (Felt.party.on) Felt.party.skip(); });

const refit = () => { if (Solo.on) Solo.resize(); else if (typeof Duel !== 'undefined' && Duel.on) Duel.resize(); };
let sized = 0; addEventListener('resize', () => { cancelAnimationFrame(sized); sized = requestAnimationFrame(refit); });
addEventListener('keydown', e => {
  if (dlg.open || e.defaultPrevented || $('play').hidden || e.target.closest && e.target.closest('input, .g-nav')) return; const k = e.key.toLowerCase(), plain = !(e.ctrlKey || e.metaKey || e.altKey), up = $('overlay').classList.contains('show');
  if (plain && k === 'p') { e.preventDefault(); if (!up) DO.pause(); else if ($('card').querySelector('[data-do=resume]')) DO.resume(); return; } if (up) { if (k === 'escape' && $('card').querySelector('[data-do=resume]')) DO.resume(); return; }
  const T = Solo.on ? Solo : typeof Duel !== 'undefined' && Duel.on ? Duel : null; if (T && T.key(e)) { e.preventDefault(); return; }
  const f = plain && !e.repeat && Solo.on && { h: hint, w: canWin, n: DO.new, m: DO.more }[k]; if (f) { e.preventDefault(); f(); }
});
function route() {
  if (dlg.open) dlg.close(); const h = location.hash.slice(1), m = /^([a-z]+)-(\d)-(\d{1,5})(?:-(\d{1,5}))?$/.exec(h);
  if (m && GAMES[m[1]] && GAMES[m[1]].variants.includes(+m[2]) && +m[3] >= 1) { history.replaceState(null, '', '#' + m[1]); const s = saves[m[1]]; if (Solo.on) { remember(); Solo.stop(); } if (!(s && s.no === +m[3] && s.v === +m[2])) special(m[1], { v: +m[2], no: +m[3], info: { rival: +m[4] || undefined } }); open(m[1]); return; }
  if (ALL[h]) open(h); else lobby();
}
addEventListener('popstate', route); addEventListener('hashchange', () => { if (location.hash.includes('-')) route(); });
window.__t = { Solo, Rules, Felt, data, saves, ask, deal, DO, get way() { return way; } };
route();
