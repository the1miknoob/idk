// The frame around every word game next to the daily word: today's puzzles, saving, the keys, the end card and sharing.
// Each game lives in its own small file (guess.js, pot.js, ladder.js …) and loads when somebody opens it.
'use strict';
(() => {
  const { $, plain, S } = WH;
  const E = WH.E = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const btn = WH.btn = (txt, cls, fn) => { const b = E('button', 'btn ' + cls, txt); b.type = 'button'; b.addEventListener('click', fn); return b; };

  // ---------- Words ----------
  // WH.words(4, 'able you can do it\n…', packed common words, packed other words): answers with their meaning, and what you may type
  WH.mean = {}; WH.list = { 5: ANSWERS }; WH.ok = { 5: ALLOWED }; WH.common = {};
  WH.words = (len, text, common = '', more = '') => {
    const own = text.trim().split('\n').map(l => { const w = l.slice(0, len); WH.mean[w] = l.slice(len + 1); return w; });
    if (len !== 5) WH.list[len] = own;
    WH.common[len] = new Set([...unpackWords(common, len), ...own]);
    WH.ok[len] = new Set([...(WH.ok[len] || []), ...WH.common[len], ...unpackWords(more, len)]);
  };
  // the same "random" numbers on every device, so everybody gets the same puzzle
  WH.rng = seed => { let a = (seed * 2654435761) >>> 0; return n => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) % n; }; };
  WH.mix = (list, rnd) => { list = [...list]; for (let i = list.length - 1; i > 0; i--) { const j = rnd(i + 1); [list[i], list[j]] = [list[j], list[i]]; } return list; };
  WH.time = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  // ---------- The games ----------
  const G = {
    twins: { name: 'Two words at once', file: 'guess', data: [5], n: 2, len: 5, tries: 7, how: ['Find two hidden words in 7 tries.', 'Every guess counts for both boards. The two bars on a key show what you know about that letter: left bar for the left word, right bar for the right one.'] },
    four: { name: 'Four words at once', file: 'guess', data: [5], tab: 'more', n: 4, len: 5, tries: 9, how: ['Find four hidden words in 9 tries.', 'Every guess counts for all four boards. The four bars on a key are the four boards, in the same order.'] },
    w5: { name: 'The word of the day', as: 'word', file: 'guess', data: [5], tab: 'more', n: 1, len: 5, tries: 6, how: ['Find the hidden 5-letter word in 6 tries.'] },
    w4: { name: '4 letters', file: 'guess', data: [4], tab: 'more', n: 1, len: 4, tries: 6, how: ['Like the daily word, with 4 letters. Short words are harder than you think!'] },
    w6: { name: '6 letters', file: 'guess', data: [6], tab: 'more', n: 1, len: 6, tries: 6, how: ['Like the daily word, with 6 letters.'] },
    w7: { name: '7 letters', file: 'guess', data: [7], tab: 'more', n: 1, len: 7, tries: 6, how: ['Like the daily word, with 7 letters.'] },
    pot: { name: 'Letter pot', file: 'pot', data: [3, 4, 5, 6], how: ['Make words from the six letters in the pot. Use each letter once per word, 3 letters or more.', 'Long words fill the pot faster. One word uses all six letters!', 'Bronze is enough for the day. Go on for silver and gold.'] },
    ladder: { name: 'Word ladder', file: 'ladder', data: [4], how: ['Get from the top word to the gold word at the bottom.', 'Change one letter at a time. Every step has to be a real word.', 'Tap the letter you want to change, then tap the new one. ⌫ takes a step back.'] },
    cross: { name: 'Mini crossword', file: 'cross', data: [3, 4, 5, 6, 7], how: ['Read the clue and fill in the word. Tap a square to pick a word, tap it again to turn from across to down.', 'With keys: arrows move, Space turns, Tab goes to the next clue.'] },
    search: { name: 'Word search', file: 'search', data: [], how: ['Find the words from the list. They run across, down or at a slant, some of them backwards.', 'Drag over a word, or tap its first and its last letter.', 'One extra word is not on the list. You only get a hint about it.'] },
    friend: { name: 'A word from a friend', file: 'guess', data: [5], tab: 'more', n: 1, tries: 6, how: ['A friend picked this word for you. Find it in 6 tries!'] },
    more: { name: 'More word games', file: 'more', data: [], tab: 'more', how: ['Every day has six word games. Each one gives you up to 3 stars.', 'Come back tomorrow for six new ones. Everybody gets the same puzzles, so you can compare.'] },
    past: { name: 'Past days', file: 'more', data: [], tab: 'more', how: ['Pick a day you missed and play it. Past days give stars too, but no streak.'] },
  };
  WH.G = G;
  const play = E('div', 'play'), line = E('p', 'tell'), side = E('div', 'side');
  line.setAttribute('role', 'status');
  let c = null, part = null, offs = [], ended = null;
  const CYCLE = 728;   // (104 weeks, then the puzzles start again)
  const free = () => plain(GS.store.get('wordhunt-free', {})), today = () => { const v = plain(GS.store.get('wordhunt-set', {})); return v.day === WH.day() ? v : { day: WH.day() }; };

  WH.leave = () => { offs.forEach(f => f()); offs = []; part = c = ended = null; };
  WH.open = async (id, opt = {}) => {
    const g = G[id]; if (!g) return;
    await WH.load(...g.data.map(n => `w${n}.js`), ...(g.file === 'cross' ? ['cross-days.js'] : []), g.file + '.js');
    if (id === 'friend') { const f = WH.friend.read(opt.code); if (f && f.word.length !== 5) await WH.load(`w${f.word.length}.js`); if (!f || !WH.ok[f.word.length].has(f.word)) { GS.toast('This link is broken. Ask your friend for a new one.'); return WH.go('word'); } opt = { ...opt, ...f }; }
    WH.leave();
    WH.now = id; WH.tab = g.tab || id;
    $('g-word').hidden = true; const box = $('g-set'); box.hidden = false; box.className = 'game g-' + g.file;
    play.className = 'play'; play.removeAttribute('style'); play.replaceChildren(); side.replaceChildren(); line.textContent = ''; box.replaceChildren(play, line, side);
    const kind = id === 'friend' ? 'friend' : opt.day != null && opt.day !== WH.day() ? 'past' : opt.kind || 'daily', plainPage = g.file === 'more';
    $('mode').style.visibility = plainPage || kind === 'friend' ? 'hidden' : ''; $('hint').style.visibility = plainPage ? 'hidden' : '';
    document.querySelectorAll('#mode button').forEach(b => b.classList.toggle('on', b.dataset.v === (kind === 'free' ? 'practice' : kind === 'daily' ? 'daily' : '')));
    history.replaceState(null, '', id === 'friend' ? location.hash : '#' + id);
    let no = kind === 'past' ? opt.day : WH.day(), saved = {};
    if (kind === 'daily') saved = plain(today()[id]);
    if (kind === 'free') {
      saved = opt.fresh ? {} : plain(free()[id]);
      if (!Number.isInteger(saved.no) || saved.done) saved = { no: (WH.day() + 40 + Math.floor(Math.random() * (CYCLE - 80))) % CYCLE };   // (some other day's puzzle, never one from this month)
      no = saved.no;
    }
    const me = c = {
      ...g, ...opt, id, kind, no, saved, play, side, box,
      save() { if (kind === 'daily') { if (no !== WH.day()) return; const t = today(); t[id] = saved; GS.store.set('wordhunt-set', t); } else if (kind === 'free') { const f = free(); f[id] = saved; GS.store.set('wordhunt-free', f); } },
      line(t) { line.textContent = t; }, off(f) { offs.push(f); },
      began() { if (!saved.on) { saved.on = 1; GS.played('wordhunt'); } },
      mark(stars, short) { if (kind === 'daily' || kind === 'past') WH.note(no, g.as || id, stars, short, kind === 'past'); },   // (good enough for today, but you may go on)
      end(r) { if (c === me) finish(me, r); },
    };
    $('puzzle-no').textContent = plainPage ? '' : kind === 'daily' ? `Puzzle #${no + 1}` : kind === 'past' ? WH.date(no) : kind === 'friend' ? '' : 'Practice';
    part = WH.games[g.file](me); WH.ticks();
    if (!plainPage && !ended) GS.say(`${g.name}. ${g.how[0]}`);
  };
  WH.fresh = () => { if (c && (c.kind === 'daily')) WH.open(c.id); };
  WH.kind = v => WH.open(c.id, { kind: v === 'practice' ? 'free' : 'daily' });
  WH.hint = () => { if (ended) GS.toast('This one is finished'); else if (part && part.hint) part.hint(); };
  WH.date = no => new Date(2026, 0, 1 + no).toLocaleDateString('en', { weekday: 'short', day: 'numeric', month: 'short' });
  WH.help = () => {
    let d = $('how2'); if (!d) { d = E('dialog', 'how'); d.id = 'how2'; document.body.append(d); }
    const g = G[c.id], row = E('div', 'row'); row.style.cssText = 'justify-content:center;margin-top:12px'; row.append(btn("Let's play!", 'primary', () => d.close()));
    d.replaceChildren(E('h2', '', g.name), ...g.how.map(t => E('p', '', t)), row); d.showModal();
  };

  // ---------- A word for a friend: the link carries the word mixed up, so nobody reads it by accident ----------
  WH.friend = {
    make(word, from) { const key = 1 + Math.floor(Math.random() * 60000), r = WH.rng(key), t = [...new TextEncoder().encode(word + '|' + from)], all = [key >> 8, key & 255, t.reduce((a, b) => (a * 31 + b) % 251, 7), ...t.map(b => b ^ r(256))]; return btoa(String.fromCharCode(...all)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
    read(code) {
      try {
        const b = [...atob(String(code).slice(0, 120).replace(/-/g, '+').replace(/_/g, '/'))].map(x => x.charCodeAt(0)), r = WH.rng(b[0] * 256 + b[1]), t = b.slice(3).map(x => x ^ r(256)); if (t.reduce((a, x) => (a * 31 + x) % 251, 7) !== b[2]) return null;
        const m = /^([a-z]{4,7})\|([^\n]{0,16})$/u.exec(new TextDecoder().decode(new Uint8Array(t))); return m && { word: m[1], from: m[2].trim() };
      } catch (e) { return null; }
    },
  };

  // ---------- Keys: the ones on the screen and the real ones ----------
  WH.keyboard = (enter = true) => {
    const k = E('div', 'keyboard');
    ['qwertyuiop', 'asdfghjkl', (enter ? '+' : '') + 'zxcvbnm-'].forEach((row, i) => {
      const r = E('div', 'krow'); if (i === 1) r.append(E('span', 'spacer'));
      for (const l of row) { const b = E('button', 'key' + (l === '+' || l === '-' ? ' wide' : ''), l === '+' ? 'Enter' : l === '-' ? '⌫' : l); b.type = 'button'; b.dataset.k = l === '+' ? 'Enter' : l === '-' ? 'Backspace' : l; if (l === '-') b.setAttribute('aria-label', 'Delete'); r.append(b); }
      if (i === 1) r.append(E('span', 'spacer')); k.append(r);
    });
    k.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b && part) { part.key(b.dataset.k); b.blur(); } });
    side.replaceChildren(k); return k;
  };
  addEventListener('keydown', e => {
    if (WH.now === 'word' || !part || !part.key || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open], .sj-back.open')) return;
    const on = e.target.closest && e.target.closest('button, a, input, select'), k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (on && (on.tagName === 'INPUT' || k === 'Enter' || k === ' ' || k === 'Tab') && !on.closest('.play')) return;
    if (/^[a-z]$/.test(k) && on && !on.closest('.play')) on.blur();
    if (part.key(k, e)) e.preventDefault();
  });
  WH.shake = (el, msg) => { if (el && !GS.calm()) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); } GS.toast(msg); GS.sfx('error'); };
  // a clock that only runs while you look at it
  WH.clock = (me, el) => {
    let last = performance.now(); el.textContent = WH.time(me.saved.t = +me.saved.t || 0);
    const id = setInterval(() => { const n = performance.now(); if (!document.hidden && !document.querySelector('dialog[open]')) me.saved.t += Math.min(1200, n - last) / 1000; last = n; el.textContent = WH.time(me.saved.t); }, 500);
    const stop = () => { clearInterval(id); me.save(); }; me.off(stop); return stop;
  };

  // ---------- The end card: stars, what the words mean, and the next game ----------
  // r = { stars: 0 to 3, short: '6/7', title: 'You found both!', words: ['topic'], squares: '🟩…', extra: [buttons], again: true when you only look at it again }
  const starRow = n => { const s = E('span', 'stars'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', `${n} of 3 stars`); for (let i = 0; i < 3; i++) s.append(E('i', i < n ? 'won' : '', '⭐')); return s; };
  WH.starRow = starRow;
  function finish(me, r) {
    ended = r; me.saved.done = 1; me.save(); if (me.saved.h && r.stars > 1) r.stars--;   // (a hint costs a star)
    if (me.kind === 'daily') WH.note(me.no, me.id, r.stars, r.short); else if (me.kind === 'past') WH.note(me.no, me.as || me.id, r.stars, r.short, true);
    const all = WH.ticks(), next = WH.next(), daily = me.kind === 'daily', inSet = WH.SET.includes(me.id), k = E('div', 'done-card');
    const head = E('div', 'done-head'); head.append(starRow(r.stars), E('b', '', r.title)); k.append(head);
    for (const w of r.words || []) if (WH.mean[w]) { const p = E('p', 'means'); p.append(E('b', '', w), ' ' + WH.mean[w]); k.append(p); }
    if (r.note) k.append(E('p', 'means muted', r.note));
    const row = E('div', 'row');
    if (daily && next) row.append(btn('▶ Next: ' + $('set').querySelector(`[data-g=${next}]`).title, 'gold', () => WH.go(next)));
    if (daily && !next) { row.append(btn('🎉 Share the whole day', 'gold', WH.shareSet)); if (!r.again && inSet) { GS.confetti(); GS.toast('All six games done today!', 2600); } }
    row.append(btn('📋 Share', '', () => share(me, r)), ...(r.extra || []));
    if (me.kind !== 'friend') row.append(btn(me.kind === 'free' ? '🔁 Another one' : '🔁 Practice', me.kind === 'free' ? 'primary' : '', () => WH.open(me.id, { kind: 'free', fresh: true })));
    if (me.kind === 'past') row.append(btn('📅 Past days', '', () => WH.go('past')));
    k.append(row); if (daily && inSet) k.append(E('p', 'muted small', `${all} of ${WH.SET.length} games done today`));
    side.replaceChildren(k); line.textContent = '';
    if (!r.again) { GS.say(`${r.title} ${r.stars} of 3 stars.`); GS.sfx(r.stars ? 'win' : 'lose'); if (r.stars === 3) GS.confetti(); if (innerHeight < k.getBoundingClientRect().bottom) k.scrollIntoView({ block: 'end', behavior: GS.calm() ? 'auto' : 'smooth' }); }
  }
  const copy = async text => { try { await navigator.clipboard.writeText(text); GS.toast('Copied! Paste it anywhere 📋'); } catch (e) { prompt('Copy your result:', text); } };
  const page = () => location.href.split(/[?#]/)[0];
  function share(me, r) {
    const day = me.kind === 'daily' ? ` #${me.no + 1}` : me.kind === 'past' ? ` #${me.no + 1}` : me.kind === 'friend' ? '' : ' (practice)';
    copy(`Word Hunt: ${me.name}${day}\n${r.short}${me.saved.h ? ' 💡' : ''} ${'⭐'.repeat(r.stars)}\n${r.squares ? r.squares + '\n' : ''}${page()}${me.kind === 'friend' ? '' : '#' + me.id}`);
  }
  const ICON = { word: '🔤', twins: '👀', pot: '🧪', ladder: '🪜', cross: '✏', search: '🔎' };
  WH.setText = () => {
    const d = plain(WH.past()[WH.day()]), done = WH.SET.filter(g => d[g]);
    const names = { word: 'Word', twins: 'Two words', pot: 'Letter pot', ladder: 'Ladder', cross: 'Crossword', search: 'Word search' };
    return `Word Hunt, day ${WH.day() + 1}: ${done.reduce((n, g) => n + d[g][0], 0)} of 18 ⭐\n${done.map(g => `${ICON[g]} ${names[g]} ${d[g][1]} ${'⭐'.repeat(d[g][0])}`).join('\n')}\n${page()}`;
  };
  WH.shareSet = () => copy(WH.setText());
})();
