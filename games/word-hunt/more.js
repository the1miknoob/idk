// "More": today's stars, the bigger games, a word for a friend, and the calendar with past days.
'use strict';
WH.games.more = c => {
  const { E, btn, G, SET, plain } = WH, page = c.play, NAMES = { word: "Today's word" };
  const nameOf = g => NAMES[g] || G[g].name, dayStars = d => SET.reduce((n, g) => n + (d[g] ? d[g][0] : 0), 0), dayDone = d => SET.filter(g => d[g]).length;
  const big = (icon, name, small, fn, on) => { const b = E('button', 'big-key' + (on ? ' on' : '')), t = E('span'); b.type = 'button'; t.append(E('b', '', name), E('small', '', small)); b.append(E('span', 'ic', icon), t); b.addEventListener('click', () => { GS.sfx('click'); fn(); }); return b; };
  page.classList.add('more-page');
  if (c.id === 'past') past(); else menu();
  return {};

  function menu() {
    const all = WH.past(), d = plain(all[WH.day()]), n = dayDone(d), top = E('div', 'panel day-card'), dots = E('div', 'day-row');
    for (const g of SET) { const b = E('button', 'day-game' + (d[g] ? ' got' : '')); b.type = 'button'; b.append(E('b', '', $w(g)), d[g] ? WH.starRow(d[g][0]) : E('span', 'muted', 'open'), E('small', 'muted', d[g] ? d[g][1] : '')); b.setAttribute('aria-label', `${nameOf(g)}: ${d[g] ? `${d[g][0]} of 3 stars, ${d[g][1]}` : 'not played yet'}`); b.addEventListener('click', () => WH.go(g)); dots.append(b); }
    const full = Object.keys(all).filter(k => dayDone(plain(all[k])) === 6).length, stars = Object.values(all).reduce((x, v) => x + dayStars(plain(v)), 0);
    top.append(E('h2', '', n ? `Today: ${dayStars(d)} of 18 stars` : 'Six games every day'), dots, E('p', 'muted small', n ? `${stars} ${stars === 1 ? 'star' : 'stars'} so far${full ? `, ${full} full ${full === 1 ? 'day' : 'days'}` : ''}. New games at midnight.` : 'The same puzzles for everybody, new ones at midnight.'));
    if (n) top.append(btn('📋 Share my day', n === 6 ? 'gold' : 'primary', WH.shareSet));
    const done = id => d[id] ? `Today: ${d[id][1]}` : '', keys = E('div', 'more-keys');
    keys.append(big('🧩', 'Four words at once', done('four') || '9 tries, for word pros', () => WH.go('four')),
      ...[4, 6, 7].map(l => big('🔤', `${l} letters`, done('w' + l) || 'A new word every day', () => WH.go('w' + l))),
      big('🎁', 'A word for a friend', 'Pick a word, send a link', () => friend()), big('📅', 'Past days', 'Play the days you missed', () => WH.go('past')));
    page.replaceChildren(top, keys);
  }
  function $w(g) { return { word: 'Word', twins: 'Two', pot: 'Pot', ladder: 'Ladder', cross: 'Cross', search: 'Search' }[g]; }

  function friend() {
    const box = E('form', 'panel friend'), word = E('input', 'field'), from = E('input', 'field'), note = E('p', 'muted'), link = E('div', 'row'), id = (el, x, t) => { el.id = x; const l = E('label', '', t); l.htmlFor = x; return l; };
    word.maxLength = 7; word.autocomplete = 'off'; word.autocapitalize = 'none'; word.spellcheck = false; from.maxLength = 16; from.autocomplete = 'off'; from.value = String(GS.store.get('wordhunt-name', '') || '').slice(0, 16);
    note.setAttribute('role', 'status'); note.textContent = 'Any real word with 4 to 7 letters. Your friend gets 6 tries.';
    const go = E('button', 'btn primary', '🔗 Make the link'); link.append(go, btn('← Back', '', menu));
    box.append(E('h2', '', 'A word for a friend'), id(word, 'f-word', 'Your secret word'), word, id(from, 'f-from', 'Your name (if you like)'), from, note, link); page.replaceChildren(box); word.focus();
    box.addEventListener('submit', async e => {
      e.preventDefault(); const w = word.value.trim().toLowerCase(), who = from.value.trim(); note.className = 'bad';
      if (!/^[a-z]+$/.test(w)) return note.textContent = 'Only the letters a to z, please.'; if (w.length < 4 || w.length > 7) return note.textContent = 'The word needs 4 to 7 letters.';
      try { await WH.load(`w${w.length}.js`); } catch (x) { return note.textContent = 'That did not load. Are you online?'; }
      if (!WH.ok[w.length].has(w)) return note.textContent = `"${w}" isn't in my word list, so your friend could never type it. Try another one.`;
      GS.store.set('wordhunt-name', who); const url = location.href.split(/[?#]/)[0] + '#w=' + WH.friend.make(w, who);
      note.className = ''; note.textContent = 'Done! The link does not show the word. Send it to your friend.'; const show = E('input', 'field'); show.readOnly = true; show.value = url; show.setAttribute('aria-label', 'The link'); show.addEventListener('focus', () => show.select());
      link.replaceChildren(show, btn('📋 Copy the link', 'primary', () => GS.copyLink(url)), btn('▶ Try it', '', () => WH.go('friend', { code: url.split('#w=')[1] })), btn('🔁 Another word', '', friend)); GS.sfx('point'); GS.result('word-friend', 1);
    });
  }

  // the calendar: every day of this year and later, with its stars
  function past(day) {
    const today = WH.day(), date = n => new Date(2026, 0, 1 + n), num = d => Math.round((d - new Date(2026, 0, 1)) / 864e5), all = WH.past(), show = date(day ?? today - 1); let y = show.getFullYear(), m = show.getMonth();
    const box = E('div', 'panel cal-box'), pickBox = E('div', 'cal-games'); page.replaceChildren(box, pickBox);
    const draw = () => {
      const head = E('div', 'row cal-head'), first = new Date(y, m, 1), days = new Date(y, m + 1, 0).getDate(), grid = E('div', 'cal'), can = d => num(d) >= 0 && num(d) < today;
      const step = (s, t, fn, off) => { const b = E('button', 'icon-btn', s); b.type = 'button'; b.setAttribute('aria-label', t); b.disabled = off; b.addEventListener('click', fn); return b; };
      head.append(step('◀', 'Month before', () => { m--; if (m < 0) { m = 11; y--; } draw(); }, num(first) <= 0), E('b', '', first.toLocaleDateString('en', { month: 'long', year: 'numeric' })), step('▶', 'Next month', () => { m++; if (m > 11) { m = 0; y++; } draw(); }, num(new Date(y, m + 1, 1)) >= today));
      ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach(x => grid.append(E('small', 'muted', x))); for (let i = (first.getDay() + 6) % 7; i > 0; i--) grid.append(E('i'));
      for (let i = 1; i <= days; i++) { const d = new Date(y, m, i), n = num(d), r = plain(all[n]), k = dayDone(r), b = E('button', 'cal-day' + (k === 6 ? ' full' : k ? ' some' : '') + (n === day ? ' on' : ''), i); b.type = 'button'; b.disabled = !can(d); if (k) b.append(E('small', '', `${k}/6`)); b.setAttribute('aria-label', `${WH.date(n)}${k ? `, ${k} of 6 done` : ''}`); b.addEventListener('click', () => { day = n; GS.sfx('click'); draw(); games(n); }); grid.append(b); }
      box.replaceChildren(head, grid);
    };
    const games = n => { const d = plain(all[n]); pickBox.replaceChildren(E('h3', '', WH.date(n)), ...SET.map(g => big(d[g] ? '✓' : '▶', nameOf(g).replace("Today's", 'The'), d[g] ? `${d[g][1]}, ${d[g][0]} of 3 stars` : 'Play', () => WH.go(g === 'word' ? 'w5' : g, { day: n }), !!d[g]))); if (pickBox.getBoundingClientRect().bottom > innerHeight) pickBox.scrollIntoView({ block: 'nearest', behavior: GS.calm() ? 'auto' : 'smooth' }); };
    draw(); if (day != null) games(day); else pickBox.append(E('p', 'muted', 'Pick a day to see its six games.'));
  }
};
