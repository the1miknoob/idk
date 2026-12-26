// Playing a friend far away, without a server: the whole game sits in a short link.
// You move and send the link, your friend opens it, moves and sends it back. Everything that comes in by a link is checked move by move.
'use strict';
window.Far = (() => {
  const KEY = 'chess-far', ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', count = () => game.moves.length;
  const MAX = 40;   // ✏️ EDIT: how many games by link are kept in the list
  let g = null, busy = false, fresh = false, timer = 0;   // g: the game on the board { id, me, kind, n, moves, state, names, sent, at }

  // ---------- The game as text. Every move is its number in the list of possible moves, so it's one letter most of the time ----------
  const nth = m => 'qrbnk'.indexOf(m.promo || '');
  const inOrder = l => [...l].sort((a, b) => a.from - b.from || a.to - b.to || nth(a) - nth(b));
  const begin = r => r.kind && window.Kinds ? Kinds.start(r.kind, r.n) : startPosition();
  const same = (a, b) => a.from === b.from && a.to === b.to && (a.promo || null) === (b.promo || null);
  function pack(positions, moves) { return moves.map((x, k) => { const i = inOrder(legalMoves(positions[k])).findIndex(m => same(m, x.m)); return i < 56 ? ABC[i] : ABC[56 + (i >> 6)] + ABC[i & 63]; }).join(''); }
  function unpack(pos, text) {   // the list of moves, or null when one of them isn't possible
    const out = [];
    for (let k = 0; k < text.length;) {
      let i = ABC.indexOf(text[k++]); if (i >= 56) i = (i - 56) * 64 + ABC.indexOf(text[k++] || '?');
      const m = i < 0 ? null : inOrder(legalMoves(pos))[i]; if (!m || out.length > 900) return null;
      out.push(m); pos = makeMove(pos, m); if (pos.kind && Kinds.ended(pos) && k < text.length) return null;
    }
    out.turn = pos.turn; return out;
  }
  const sum = s => { let h = 2166136261; for (let k = 0; k < s.length; k++) h = Math.imul(h ^ s.charCodeAt(k), 16777619); h ^= h >>> 15; return ABC[h & 63] + ABC[h >>> 6 & 63] + ABC[h >>> 12 & 63]; };   // (finds out when a part of the link got lost)
  const clean = s => [...String(s || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim()].slice(0, 14).join('');
  const to64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const from64 = s => { try { return clean(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); } catch (e) { return ''; } };
  // state: 0 playing, 1 the last mover offers a draw, 2 White gave up, 3 Black gave up, 4 both agreed on a draw
  function write(r) { const t = `1${r.id}${r.kind || 'n'}${ABC[r.n >> 6]}${ABC[r.n & 63]}${r.state}${r.moves}.${to64(r.names.w)}.${to64(r.names.b)}`; return `${t}.${sum(t)}`; }
  async function read(text) {
    const m = /^1([\w-]{6})([a-z])([\w-]{2})([0-4])([\w-]{0,1800})\.([\w-]{0,80})\.([\w-]{0,80})\.([\w-]{3})$/.exec(text);
    if (!m || sum(text.slice(0, -4)) !== m[8]) return { error: 'A part of this link got lost. Ask your friend to send it again.' };
    const r = { id: m[1], kind: m[2] === 'n' ? '' : m[2], n: ABC.indexOf(m[3][0]) * 64 + ABC.indexOf(m[3][1]), state: +m[4], moves: m[5], names: { w: from64(m[6]), b: from64(m[7]) } };
    if (r.kind) { try { await need('kinds.js'); } catch (e) { return { error: 'This kind of chess didn\'t load. Check your internet and open the link again.' }; } if (!Kinds.LIST[r.kind]) return { error: 'This kind of chess is newer than your page. Load the page again and open the link once more.' }; }
    const list = r.n < 960 && unpack(begin(r), r.moves); if (!list) return { error: 'There\'s a move in this link that isn\'t possible. Ask your friend to send it again.' };
    r.turn = list.turn; r.count = list.length; return r;
  }

  // ---------- The list of games ----------
  const good = r => r && typeof r === 'object' && /^[\w-]{6}$/.test(r.id) && /^[wb]$/.test(r.me) && /^[\w-]*$/.test(r.moves) && r.names && typeof r.names === 'object' && [0, 1, 2, 3, 4].includes(r.state) && Number.isInteger(r.n) && r.n >= 0 && r.n < 960;
  const all = () => store.get(KEY, []).filter(good).map(r => ({ ...r, names: { w: clean(r.names.w), b: clean(r.names.b) } }));
  function keep(r) {
    if (game.far === r.id && !busy) r.done = game.over; const was = all().find(x => x.id === r.id); r.at = was && was.moves === r.moves && was.state === r.state && was.sent === r.sent ? was.at : Date.now(); const l = all().filter(x => x.id !== r.id); l.unshift({ ...r }); l.sort((a, b) => (b.at || 0) - (a.at || 0));
    while (l.length > MAX) { let k = l.length - 1; while (k > 0 && !l[k].done) k--; l.splice(k > 0 ? k : l.length - 1, 1); }   // (finished games go first)
    store.set(KEY, l);
  }
  const myName = () => clean(store.get('chess-name', '')), pal = r => clean(r.names[other(r.me)]), palOr = (r, word = 'your friend') => pal(r) || word;
  const newId = () => { let s = ''; for (const x of crypto.getRandomValues(new Uint8Array(6))) s += ABC[x & 63]; return s; };
  function create(me, kind = '', names) {
    if (kind && !window.Kinds) return need('kinds.js').then(() => create(me, kind, names), () => { S.kind = ''; create(me, '', names); });
    const r = { id: newId(), me, kind, n: kind === 'x' ? Math.floor(Math.random() * 960) : 0, moves: '', state: 0, names: names || { w: '', b: '' }, sent: '' };
    r.names[me] = myName(); fresh = false; show(r); return r;
  }
  function show(r, news) {   // puts a game on the board; news: the last move is played in front of your eyes
    clearTimeout(timer); g = r; S.mode = 'far'; saveS(); store.set('chess-far-open', r.id); if (r.moves || news) keep(r);   // (saved first: a reload in the middle must not lose it)
    const list = unpack(begin(r), r.moves) || [], last = news && list.length && list.turn === r.me ? list.pop() : null;
    busy = true; newGame({ mode: 'far', far: r.id, human: r.me, kind: r.kind, n: r.n, moves: list, counted: true }); busy = false;
    const settle = () => { if (r.state > 1 && !game.over) { game.end = r.state === 4 ? { winner: 'draw', why: 'You both agreed' } : { winner: r.state === 2 ? 'b' : 'w', why: `${r.state === 2 ? 'White' : 'Black'} gave up` }; checkEnd(!news); render(); } keep(r); draw(); };
    if (last) timer = setTimeout(() => { if (game.far !== r.id || count() !== list.length) return; busy = true; play(last); busy = false; setTimeout(settle, 700); }, calm() ? 250 : 800); else settle();
    draw();
  }
  const mine = () => g.state === 4 ? g.by === g.me : g.state > 1 ? (g.state === 2 ? 'w' : 'b') === g.me : count() ? cur().turn !== g.me : g.me === 'b';   // was the last thing that happened yours?
  const mark = () => `${count()}:${g.state}`, unsent = () => mine() && g.sent !== mark();
  function save() { if (busy || !g || game.far !== g.id) return; const was = g.moves; g.moves = pack(game.positions, game.moves); if (g.moves !== was) g.state = 0; g.done = game.over; keep(g); if (unsent()) setTimeout(() => { const b = $('far-card').getBoundingClientRect(), more = b.bottom + 8 - innerHeight; if (more > 0 && more < 260) scrollBy({ top: more, behavior: calm() ? 'auto' : 'smooth' }); }, 380); }   // (so the key to send it is on the screen)

  // ---------- Sending and getting ----------
  const url = () => `${location.href.split(/[?#]/)[0]}#f=${write(g)}`;
  function words() {   // what goes along with the link
    if (g.state === 4) return 'Yes, let\'s call it a draw!'; if (g.state > 1) return 'I give up. Well played!';
    if (!count()) return 'Let\'s play chess! You start. Open the link, move, and send it back.';
    const { m, san } = game.moves[count() - 1]; if (g.kind === 'f' && !game.over) return `${count() < 3 ? 'Let\'s play chess in the fog! ' : ''}I made my move. Your turn!`; return `${count() < 3 ? 'Let\'s play chess! ' : ''}My move: ${spoken(m, san)}.${g.state === 1 ? ' Shall we call it a draw?' : ''}${game.over ? '' : ' Your turn!'}`;
  }
  async function send(copy) {
    const inp = $('far-name'); if (inp) { store.set('chess-name', clean(inp.value)); } g.names[g.me] = myName();
    const link = url(), done = () => { g.sent = mark(); fresh = false; keep(g); draw(); GS.result('chess-far', count()); };
    if (!copy && navigator.share) { try { await navigator.share({ title: 'Chess', text: words(), url: link }); done(); } catch (e) { if (e && e.name !== 'AbortError') { await GS.copyLink(link); done(); } } }
    else { await GS.copyLink(link); done(); }
  }
  async function arrive(text) {   // a link was opened
    history.replaceState(null, '', location.pathname + location.search);
    let t = text; try { t = decodeURIComponent(text); } catch (e) {} const r = await read(t.replace(/[^\w.-].*$/, ''));
    if (r.error) { await resume(); return trouble(r.error); }
    const { turn, count: n, ...rest } = r, old = all().find(x => x.id === r.id), take = o => { const x = { ...rest, me: o ? o.me : r.state === 2 ? 'b' : r.state === 3 ? 'w' : turn, sent: '' }; if (r.state === 4) x.by = other(x.me); x.names[x.me] = (o && o.names[x.me]) || myName() || x.names[x.me]; x.sent = o ? o.sent : ''; fresh = !o; Tabs.now && Tabs.now() !== 'play' && Tabs.go('play'); show(x, true); };
    if (!old) return take(null);
    if (r.moves === old.moves) { if (r.state > old.state) return take(old); show(old); return; }
    if (r.moves.startsWith(old.moves)) return take(old);
    if (old.moves.startsWith(r.moves)) { show(old); return GS.toast('You already have a newer move in this game', 3200); }
    show(old); ask(`${palOr(r, 'Your friend')} sent a different move than the one in your copy of this game.`, [['Use the new link', () => take(old), 1], ['Keep my copy', () => {}]]);
  }
  function ask(text, keys) {   // a small question over the board
    $('overlay-box').innerHTML = `<h2>Hmm</h2><p></p><div class="row">${keys.map((k, i) => `<button class="btn${k[2] ? ' gold' : ''}" data-k="${i}">${k[0]}</button>`).join('')}</div>`; $('overlay-box').querySelector('p').textContent = text;
    $('overlay').classList.add('show'); $('overlay-box').querySelectorAll('[data-k]').forEach(b => b.onclick = () => { $('overlay').classList.remove('show'); keys[+b.dataset.k][1](); });
  }
  const trouble = text => ask(text, [['OK', () => {}, 1]]);

  // ---------- What you see: the card at the board, the list, the names, the end ----------
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const ago = t => { const m = Math.max(0, Math.round((Date.now() - t) / 6e4)); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
  const nameKey = () => `<label class="far-nm">Your name <input id="far-name" maxlength="14" autocomplete="given-name" placeholder="if you like" value="${esc(myName())}"></label>`;
  function draw() {
    const box = $('far-card'), on = game.mode === 'far' && g && game.far === g.id && !puzzle; box.hidden = !on; list(); if (!on) return;
    const p = esc(palOr(g)), P = p[0].toUpperCase() + p.slice(1), key = (id, t, cls = '') => `<button class="btn ${cls}" data-far="${id}">${t}</button>`, last = count() ? game.moves[count() - 1] : null, side = g.me === 'w' ? 'White' : 'Black'; let h;
    if (busy || (!mine() && !count() && g.me === 'b')) h = '';
    if (unsent()) {
      const what = g.state > 1 ? 'Tell them' : count() ? 'Send my move' : 'Send the link';
      h = `<p>${g.state === 4 ? `It's a draw. Let ${p} know!` : g.state > 1 ? `You gave up. Let ${p} know!` : game.over ? `<b>Game over!</b> Send it, so ${p} sees it too.` : count() ? `<b>${esc(last.san)}</b> is on the board. Now send it to ${p}.` : `You play Black, so ${p} starts. Send the link!`}</p>${myName() && !$('far-name') ? '' : nameKey()}
        <div class="btns">${key('send', `📤 ${what}`, 'gold')}${key('copy', '🔗 Copy link')}${count() && g.state < 2 ? key('undo', '↶ Change it') : ''}${count() && !game.over ? `<label class="toggle">Offer a draw with it <input type="checkbox" id="far-draw"${g.state === 1 ? ' checked' : ''}></label>` : ''}</div>`;
    } else if (game.over) h = `<p><b>${game.result.winner === 'draw' ? 'Draw.' : game.result.winner === g.me ? 'You won!' : `${P} won.`}</b> ${esc(game.result.why)}.</p><div class="btns">${key('again', '↻ Play again', 'gold')}${mine() ? key('send', '📤 Send again') : ''}</div>`;
    else if (mine()) h = `<p><b>Waiting for ${p}.</b> They get your move, and send a link back. Open it and the game goes on here.</p><div class="btns">${key('send', '📤 Send again')}${key('copy', '🔗 Copy link')}</div>`;
    else if (!count()) h = `<p><b>You play White.</b> Move a piece, then send your friend the link. They move and send it back.</p>`;
    else if (g.state === 1) h = `<p><b>${P} offers a draw.</b> Say yes, or just move.</p><div class="btns">${key('yes', '🤝 Yes, a draw', 'gold')}</div>`;
    else h = `<p><b>${P}${g.kind === 'f' ? (last.m.captured ? ` took your ${NAME[last.m.captured.toLowerCase()]}` : ' moved in the fog') : `: ${esc(spoken(last.m, last.san))}`}.</b> ${fresh ? `You play ${side}${g.kind ? ` (${esc(Kinds.LIST[g.kind].name)})` : ''}. Move a piece, then send the link back.` : 'Your turn!'}</p>`;
    if (box.shows !== h) { const typed = $('far-name') && $('far-name').value; box.innerHTML = h; box.shows = h; if (typed != null && $('far-name')) $('far-name').value = typed; }
  }
  function list() {
    const l = all(), box = $('far-panel'); box.hidden = !(S.mode === 'far' || l.some(r => !r.done)); if (box.hidden) return;
    const row = r => { const n = r.moves.length, on = g && game.far === r.id, turn = on ? (game.over ? 'done' : unsent() ? 'Not sent yet' : mine() ? 'Waiting' : 'Your turn') : r.tag || ''; return `<div class="far-row${on ? ' on' : ''}"><button data-far-open="${r.id}"><i class="side ${r.me === 'b' ? 'b' : ''}"></i><span class="tx"><b>${esc(pal(r) || 'A friend')}</b><small>${r.kind && window.Kinds && Kinds.LIST[r.kind] ? esc(Kinds.LIST[r.kind].name) + ', ' : ''}${ago(r.at)}</small></span>${r.done ? '<em>Finished</em>' : turn && turn !== 'done' ? `<em class="${turn === 'Your turn' ? 'go' : ''}">${turn}</em>` : ''}</button><button class="icon-btn" data-far-del="${r.id}" aria-label="Throw away the game with ${esc(pal(r) || 'a friend')}">🗑</button></div>`; };
    if (g && game.far === g.id && !busy) { const me = l.find(r => r.id === g.id), tag = unsent() ? 'Not sent yet' : mine() ? 'Waiting' : 'Your turn'; if (me && me.tag !== tag) { me.tag = tag; g.tag = tag; store.set(KEY, l); } }
    const h = l.map(row).join('') || '<p class="moves-empty">Your games by link come here.</p>', el = $('far-list'); if (el.shows !== h) { el.innerHTML = h; el.shows = h; }
  }
  function overCard(r) {
    const p = esc(palOr(g)), won = r.winner === g.me, need = unsent();
    $('overlay-box').innerHTML = `<h2>${r.winner === 'draw' ? '🤝 Draw' : won ? '🏆 You won!' : `${p[0].toUpperCase() + p.slice(1)} won`}</h2><p>${esc(r.why)}</p><div class="row">${need ? '<button class="btn gold" id="far-tell">📤 Send it</button>' : ''}<button class="btn${need ? '' : ' gold'}" id="again">Play again</button><button class="btn" id="go-an">🔎 Look back</button><button class="btn" id="look">Look at the board</button></div>`;
    const t = $('far-tell'); if (t) t.onclick = () => { $('overlay').classList.remove('show'); send(); };
  }
  const again = () => create(other(g.me), g.kind, { ...g.names });   // (another game with the same friend, colors swapped)
  const bar = col => { const you = col === g.me, n = esc(you ? myName() || g.names[col] : pal(g)); return `<span class="dot" style="background:${col === 'w' ? '#fbfbfb' : '#1c1c22'}"></span>${you ? (n ? `${n} <small>(you)</small>` : 'You') : n || 'Your friend'}`; };
  function undo() { if (!count() || !unsent() || g.state > 1) return GS.toast(count() && mine() ? 'This move is sent already' : 'It\'s your turn now', 2400); game.moves.pop(); game.positions.pop(); game.over = false; game.result = null; game.end = null; viewIndex = null; selected = -1; targets = []; $('overlay').classList.remove('show'); checkEnd(true); render(); save(); draw(); }
  function giveUp() { if (game.over) return; g.state = g.me === 'w' ? 2 : 3; game.end = { winner: other(g.me), why: `${g.me === 'w' ? 'White' : 'Black'} gave up` }; checkEnd(false); keep(g); render(); draw(); }
  function back() { const id = store.get('chess-far-open', ''), l = all(), r = l.find(x => x.id === id) || l.find(x => !x.done); if (r && r.kind && !window.Kinds) return need('kinds.js').then(back, () => GS.toast('This game didn\'t load. Check your internet.')); if (r) show(r); else create(S.side === 'random' ? (Math.random() < .5 ? 'w' : 'b') : S.side, S.kind); }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-far]'), o = e.target.closest('[data-far-open]'), d = e.target.closest('[data-far-del]');
    if (b) ({ send: () => send(), copy: () => send(true), undo, again, yes: () => { g.state = 4; g.by = g.me; game.end = { winner: 'draw', why: 'You both agreed' }; checkEnd(false); keep(g); render(); draw(); } })[b.dataset.far]();
    else if (o) { const r = all().find(x => x.id === o.dataset.farOpen); if (r) (r.kind ? need('kinds.js') : Promise.resolve()).then(() => { fresh = false; show(r); seeBoard(); }, () => GS.toast('This game didn\'t load. Check your internet.')); }
    else if (d) { const r = all().find(x => x.id === d.dataset.farDel); if (!r || !confirm(`Throw away the game with ${pal(r) || 'your friend'}?`)) return; store.set(KEY, all().filter(x => x.id !== r.id)); if (game.far === r.id) { g = null; back(); } else list(); }
  });
  document.addEventListener('change', e => { if (e.target.id === 'far-draw') { g.state = e.target.checked ? 1 : 0; keep(g); } if (e.target.id === 'far-name') { store.set('chess-name', clean(e.target.value)); g.names[g.me] = myName(); keep(g); render(); } });
  return { arrive, back, create, show, save, draw, list, overCard, bar, undo, giveUp, again, read, write, pack, unpack, all, link: () => url(), now: () => g };
})();
