'use strict';
// Your songs in other orders: albums, artists, lists (some fill themselves) and what plays next. Also the menu behind ••• and the small player at the bottom.
const Shelf = (() => {
  const view = $('shelf'), tabs = $('shelf-tabs'); let tab = 'songs', deep = null, lists = [], shown = 200, plays = {}, lastAt = {};
  const by = id => tracks.find(t => t.id === id);
  // a song with everything we know, for sorting and rules
  const facts = () => tracks.map(t => { const m = more.get(t.id) || {}; return { ...m, id: t.id, name: t.name, artist: t.artist || '', secs: t.duration || 0, added: t.addedAt || 0, plays: plays[t.id] || 0, last: lastAt[t.id] || 0, words: !!m.lyrics, cover: t.cover }; });
  const pic = (t, cls = 'thumb') => { const p = make('span', cls), u = t && coverUrlFor(t); if (u) p.style.backgroundImage = `url("${u}")`; else p.textContent = '♪'; return p; };
  const songs = n => n + (n === 1 ? ' song' : ' songs');
  const mins = l => { const m = Math.round(l.reduce((a, s) => a + (s.secs || 0), 0) / 60); return m > 90 ? `${Math.floor(m / 60)} h ${m % 60} min` : m + ' min'; };

  // ---------- Own lists: saved in the browser as "lists" ----------
  const keep = () => db.putFile('lists', lists);
  async function start() {
    const l = await db.getFile('lists'); if (Array.isArray(l)) lists = l.filter(x => x && typeof x.name === 'string' && (Array.isArray(x.ids) || Array.isArray(x.rules)));
    const st = Lib.Stats.fix(await db.getFile('stats')); Object.assign(Track, { st }); plays = Lib.Stats.plays(st); const last = await db.getFile('last'); if (last && typeof last === 'object') lastAt = last; draw();
  }
  const songsOf = l => l.ids ? l.ids.map(by).filter(Boolean).map(t => t.id) : Lib.smart(facts(), l).map(s => s.id);

  // ---------- Drawing ----------
  function row(t, i, ids, name, extra = []) {
    const li = make('li', t === tracks[current] ? 'playing' : ''), meta = key('meta', '', () => t === tracks[current] ? togglePlay() : Flow.list(name, ids, i), 'Play ' + t.name); meta.append(make('span', 'name', t.name), make('span', 'by', t.artist || ''));
    li.append(make('span', 'num', String(i + 1)), pic(t), meta, make('span', 'dur', fmt(t.duration)), ...extra, key('mini dots', '•••', () => menu(t), 'More for ' + t.name)); return li;
  }
  function songList(ids, name, extra) { const ul = make('ul', 'shelf-list'); ids.slice(0, shown).forEach((id, i) => { const t = by(id); if (t) ul.append(row(t, i, ids, name, extra ? extra(t, i) : [])); }); if (ids.length > shown) ul.append(key('btn', `Show more (${ids.length - shown})`, () => { shown += 200; draw(); })); return ul; }
  function head(title, sub, ids, cover, keys = []) {
    const h = make('div', 'shelf-head'), text = make('div'), r = make('div', 'row'), back = key('btn', '← Back', () => { deep = null; shown = 200; draw(); });
    const some = ids.length > 0; r.append(back, ...(some ? [key('btn gold', '▶ Play', () => Flow.list(title, ids)), key('btn', '🔀 Shuffle', () => Flow.list(title, ids, 0, true)), key('btn', '➕ Next up', () => { ids.forEach(id => Flow.add(id)); say(songs(ids.length) + ' added to Next up'); })] : []), ...keys);
    text.append(make('h3', '', title), make('p', 'muted', sub)); h.append(pic(cover, 'pic'), text); return [h, r];
  }
  function tile(cover, name, sub, open, icon) { const b = key('tile', '', open), p = icon ? make('span', 'pic icon', icon) : pic(cover, 'pic'); b.append(p, make('b', '', name), make('small', '', sub)); return b; }
  const none = text => make('p', 'muted none', text);
  function draw() {
    tabs.hidden = tracks.length < 2 && !lists.length; if (tabs.hidden && tab !== 'songs') tab = 'songs';
    tabs.querySelectorAll('button').forEach(b => { b.classList.toggle('on', b.dataset.shelf === tab); b.setAttribute('aria-pressed', b.dataset.shelf === tab); if (b.dataset.shelf === 'next') b.textContent = queue.length ? `Next up (${queue.length})` : 'Next up'; });
    $('songs-view').hidden = tab !== 'songs'; $('toggle-search').hidden = tab !== 'songs'; view.hidden = tab === 'songs'; const n = Info.waiting().length, h = $('busy-hint'); h.hidden = !n; h.textContent = n ? `Listening to your songs for tempo and loudness: ${n} to go` : '';
    if (tab === 'songs') return; const all = facts(), out = [];
    if (tab === 'albums' || tab === 'artists') {
      const g = tab === 'albums' ? Lib.albums(all) : Lib.artists(all), one = deep && g.find(a => a.key === deep);
      if (one) { const ids = one.songs.map(s => s.id), c = one.songs.find(s => s.cover); out.push(...head(one.name, [tab === 'albums' ? one.artist : '', one.year, songs(ids.length), mins(one.songs)].filter(Boolean).join(' · '), ids, c && by(c.id)), songList(ids, one.name)); }
      else if (!g.length) out.push(none(tab === 'albums' ? 'None of your songs says which album it is from. You can add it with ••• and “Edit”.' : 'None of your songs says who made it. You can add it with ••• and “Edit”.'));
      else { const box = make('div', 'tiles' + (tab === 'artists' ? ' round' : '')); g.slice(0, 400).forEach(a => { const c = a.songs.find(s => s.cover); box.append(tile(c && by(c.id), a.name, tab === 'albums' ? a.artist || songs(a.songs.length) : songs(a.songs.length), () => { deep = a.key; shown = 200; draw(); })); }); out.push(box); }
    } else if (tab === 'lists') {
      const l = deep && [...lists, ...Lib.READY].find(x => x.id === deep);
      if (l) { const ids = songsOf(l), mine = lists.includes(l); out.push(...head(l.name, `${songs(ids.length)} · ${l.ids ? mins(ids.map(id => ({ secs: by(id).duration }))) : 'fills itself'}`, ids, by(ids[0]), mine ? [key('btn', '✏ ' + (l.ids ? 'Rename' : 'Rules'), () => l.ids ? naming(l) : rules(l)), key('btn', '🗑', () => { const at = lists.indexOf(l); lists.splice(at, 1); keep(); deep = null; draw(); if (window.SiteJump) SiteJump.undo(`Deleted ${l.name}`, () => { lists.splice(at, 0, l); keep(); draw(); }); }, 'Delete this list')] : []));
        out.push(ids.length ? songList(ids, l.name, mine && l.ids ? (t, i) => [key('mini', '↑', () => { if (!i) return; const at = l.ids.indexOf(t.id), up = l.ids.indexOf(ids[i - 1]); l.ids.splice(at, 1); l.ids.splice(up, 0, t.id); keep(); draw(); }, 'Move up'), key('mini', '✕', () => { l.ids = l.ids.filter(x => x !== t.id); keep(); draw(); }, 'Take out of the list')] : null) : none(l.ids ? 'Empty. Press ••• on a song and “Add to a list”.' : 'No song fits yet. This list fills itself.')); }
      else { const box = make('div', 'tiles'); for (const x of lists) { const ids = songsOf(x), c = ids.map(by).find(t => t && t.cover); box.append(tile(c, x.name, (x.ids ? '' : '✨ ') + songs(ids.length), () => { deep = x.id; draw(); }, c ? '' : x.ids ? '📋' : '✨')); } for (const x of Lib.READY) { const ids = songsOf(x); if (ids.length) box.append(tile(null, x.name, songs(ids.length), () => { deep = x.id; draw(); }, x.icon)); }
        const r = make('div', 'row'); r.append(key('btn primary', '➕ New list', () => naming()), key('btn', '✨ New smart list', () => rules())); out.push(r, box); }
    } else {
      const ids = queue.filter(by), l = Flow.order(), cur = l.indexOf(Flow.base ? tracks.indexOf(by(Flow.base)) : current), after = S.shuffle ? [] : l.slice(cur + 1, cur + 9).map(i => tracks[i].id);
      if (ids.length) { const r = make('div', 'row'); r.append(make('p', 'muted grow', 'These songs come first.'), key('btn', '🗑 Clear', () => { queue = []; Flow.again(); Flow.keepQueue(); })); const ul = make('ul', 'shelf-list'); ids.forEach((id, i) => { const t = by(id), li = row(t, i, ids, '', [key('mini', '↑', () => { if (i) { queue.splice(queue.indexOf(id), 1); queue.splice(i - 1, 0, id); Flow.again(); Flow.keepQueue(); } }, 'Earlier'), key('mini', '✕', () => { queue.splice(i, 1); Flow.again(); Flow.keepQueue(); }, 'Take out')]); li.querySelector('.meta').onclick = () => { queue.splice(i, 1); history.push(current); Flow.keepQueue(); load(tracks.indexOf(t)); }; ul.append(li); }); out.push(r, ul); }
      else out.push(none('Nothing waiting. Press ••• on any song, then “Play next”.'));
      out.push(make('h3', '', S.shuffle ? 'Then: shuffled' + (from ? ' from ' + from.name : '') : 'Then' + (from ? ' from ' + from.name : ''))); if (after.length) { const ul = make('ul', 'shelf-list'); after.forEach((id, i) => { const t = by(id), li = row(t, i, [], ''); li.querySelector('.meta').onclick = () => { history.push(current); load(tracks.indexOf(t)); }; ul.append(li); }); out.push(ul); }
    }
    const f = document.activeElement && view.contains(document.activeElement) ? [...view.querySelectorAll('button')].indexOf(document.activeElement) : -1; view.replaceChildren(...out); if (f >= 0) { const b = view.querySelectorAll('button'); if (b.length) b[Math.min(f, b.length - 1)].focus({ preventScroll: true }); }
  }
  function go(t) { tab = t; deep = null; shown = 200; draw(); tabs.scrollIntoView({ block: 'nearest' }); }
  tabs.querySelectorAll('button').forEach(b => { b.onclick = () => go(b.dataset.shelf); });

  // ---------- Making lists ----------
  function naming(l, first) { sheet('name', l ? 'Rename the list' : 'New list', (body, d) => { const f = make('input', 'field'); f.value = l ? l.name : ''; f.placeholder = 'Name, like “Bus ride”'; f.maxLength = 60; f.setAttribute('aria-label', 'Name of the list'); const ok = () => { const n = f.value.trim() || 'My list'; if (l) l.name = n; else { l = { id: newId(), name: n, ids: first ? [first.id] : [], at: Date.now() }; lists.unshift(l); if (first) say(`Added to ${n}`); else { tab = 'lists'; deep = l.id; } } keep(); d.close(); draw(); }; f.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); ok(); } };   // (without that, Enter would also press the key behind the window)
      const r = make('div', 'row'); r.append(key('btn primary', '✅ ' + (l ? 'Save' : 'Make the list'), ok)); body.append(f, r); setTimeout(() => f.focus(), 50); }); }
  function rules(l) {
    const n = l ? structuredClone(l) : { id: newId(), name: '', any: false, rules: [{ f: 'bpm', op: '>', v: 120 }], sort: 'plays', limit: 0 };
    sheet('rules', l ? 'Rules of the list' : 'New smart list', (body, d) => {
      const name = make('input', 'field'), box = make('div'), found = make('p', 'muted'), any = make('div', 'seg'), pickOne = (opts, v, run, label) => { const s = make('select', 'field'); opts.forEach(([k, t]) => { const o = make('option', '', t); o.value = k; s.append(o); }); s.value = v; s.onchange = () => run(s.value); s.setAttribute('aria-label', label); return s; };
      name.value = n.name; name.placeholder = 'Name, like “Fast ones for running”'; name.maxLength = 60; name.setAttribute('aria-label', 'Name of the list'); const count = () => { const c = Lib.smart(facts(), n).length; found.textContent = `${songs(c)} fit right now`; };
      function paint() {
        picks(any, [[false, 'All rules fit'], [true, 'One is enough']], n.any, v => { n.any = v; paint(); });
        box.replaceChildren(...n.rules.map((r, i) => { const k = Lib.FIELDS[r.f][1], row = make('div', 'rule'), v = make('input', 'field'); v.value = r.v ?? ''; v.type = k === 'n' ? 'number' : 'text'; v.setAttribute('aria-label', 'Value'); v.oninput = () => { r.v = v.value; count(); };
          row.append(pickOne(Object.entries(Lib.FIELDS).map(([f, a]) => [f, a[0]]), r.f, f => { const t = Lib.FIELDS[f][1]; Object.assign(r, { f, op: t === 'n' ? '>' : 'has', v: t === 'y' ? 'yes' : '' }); paint(); }, 'What'), k === 'y' ? pickOne([['yes', 'Yes'], ['no', 'No']], r.v === 'no' ? 'no' : 'yes', x => { r.v = x; count(); }, 'Yes or no') : pickOne(k === 'n' ? [['>', 'more than'], ['<', 'less than'], ['=', 'exactly']] : [['has', 'has in it'], ['is', 'is'], ['not', 'without']], r.op, x => { r.op = x; count(); }, 'How'), ...(k === 'y' ? [] : [v]), key('mini', '✕', () => { n.rules.splice(i, 1); paint(); }, 'Remove this rule')); return row; }), key('btn', '➕ One more rule', () => { n.rules.push({ f: 'artist', op: 'has', v: '' }); paint(); })); count();
      }
      const sort = pickOne([['plays', 'Most played first'], ['added', 'Newest first'], ['last', 'Last played first'], ['bpm', 'Slow to fast'], ['energy', 'Most energy first'], ['name', 'By name']], n.sort || 'name', v => { n.sort = v; }, 'Order'), r = make('div', 'row');
      r.append(key('btn primary', '✅ Save', () => { n.name = name.value.trim() || 'Smart list'; if (l) lists[lists.indexOf(l)] = n; else lists.unshift(n); keep(); tab = 'lists'; deep = n.id; d.close(); draw(); })); body.append(name, any, box, sort, found, r); paint();
    });
  }

  // ---------- The menu of a song ----------
  function love(t) { if (!t) return; const m = infoOf(t); m.fav = !m.fav; saveInfo(t); say(m.fav ? `❤ ${t.name} is a favorite` : `${t.name} is not a favorite anymore`); draw(); }
  function menu(t) {
    const m = infoOf(t); sheet('song', t.name, (body, d) => {
      const item = (icon, name, line, run) => { const b = key('big-key', '', () => { d.close(); run(); }), s = make('span'); s.append(make('b', '', name), ...(line ? [make('small', '', line)] : [])); b.append(make('span', 'ic', icon), s); return b; }, box = make('div', 'song-keys');
      box.append(item('⏭', 'Play next', '', () => { Flow.add(t.id, true); say(`${t.name} comes next`); }), item('➕', 'Add to Next up', '', () => { Flow.add(t.id); say(`${t.name} added to Next up`); }), item(m.fav ? '💔' : '❤', m.fav ? 'No favorite anymore' : 'Favorite', '', () => love(t)), item('📋', 'Add to a list', '', () => choose(t)), item('✏', 'Edit', 'Name, artist, album …', () => edit(t)), item('🎤', 'Lyrics', m.lyrics ? 'Change the words' : 'Add the words', () => { if (t !== tracks[current]) load(tracks.indexOf(t), false); if (!S.lyricsOn) Words.flip(); Words.edit(); }));
      const g = make('dl', 'facts'), fact = (k, v) => { if (v) g.append(make('dt', '', k), make('dd', '', v)); }, fits = m.key != null ? tracks.filter(o => o !== t && Lib.Keys.fits(m.key, (more.get(o.id) || {}).key)).length : 0;
      fact('Artist', t.artist); fact('Album', [m.album, m.year].filter(Boolean).join(' · ')); fact('Kind', m.genre); fact('Tempo', m.bpm && Math.round(m.bpm) + ' beats a minute'); fact('Key', Lib.Keys.name(m.key) && Lib.Keys.name(m.key) + (fits ? ` · fits with ${songs(fits)}` : '')); fact('Energy', m.energy != null && '▮'.repeat(Math.max(1, Math.round(m.energy / 10))) + '▯'.repeat(10 - Math.max(1, Math.round(m.energy / 10)))); fact('Loudness', m.lufs > -60 && `${m.lufs} LUFS`); fact('Played', plays[t.id] ? plays[t.id] + ' times' : 'Not yet'); fact('File', m.file); body.append(box, g);
    });
  }
  function choose(t) { const mine = lists.filter(l => l.ids); if (!mine.length) return naming(null, t); sheet('choose', 'Add to a list', (body, d) => { const box = make('div', 'song-keys'); mine.forEach(l => { const has = l.ids.includes(t.id), b = key('btn', (has ? '✓ ' : '') + l.name, () => { if (!has) { l.ids.push(t.id); keep(); say(`Added to ${l.name}`); draw(); } d.close(); }); box.append(b); }); box.append(key('btn primary', '➕ New list', () => { d.close(); naming(null, t); })); body.append(box); }); }
  function edit(t) {
    const m = infoOf(t); sheet('edit', 'Edit the song', (body, d) => {
      const f = {}, add = (k, label, v, type = 'text') => { const l = make('label', 'edit-row', label), i = make('input', 'field'); i.type = type; i.value = v ?? ''; i.maxLength = 200; l.append(i); body.append(l); f[k] = i; }; add('name', 'Name', t.name); add('artist', 'Artist', t.artist); add('album', 'Album', m.album); add('year', 'Year', m.year, 'number'); add('genre', 'Kind of music', m.genre); add('track', 'Number on the album', m.track, 'number');
      const r = make('div', 'row'); r.append(key('btn primary', '✅ Save', async () => { t.name = f.name.value.trim() || t.name; t.artist = f.artist.value.trim(); for (const k of ['album', 'genre']) { const v = f[k].value.trim(); if (v) m[k] = v; else delete m[k]; } for (const k of ['year', 'track']) { const v = parseInt(f[k].value, 10); if (v > 0) m[k] = v; else delete m[k]; } d.close(); await db.putTrack(t); await saveInfo(t); if (t === tracks[current]) show(current); else render(); draw(); })); body.append(r);
    });
  }

  // ---------- Listening is counted here, only on this device ----------
  const Track = { st: Lib.Stats.fix(null), id: null, heard: 0, counted: false, new: 0, at: 0 };
  onAudio('timeupdate', () => {
    const t = tracks[current], now = Date.now(); if (!t || audio.paused) { Track.at = 0; return; } if (Track.id !== t.id) Object.assign(Track, { id: t.id, heard: 0, counted: false, at: now }); const d = Track.at ? Math.min(2, (now - Track.at) / 1000) : 0; Track.at = now; Track.heard += d; Track.new += d;
    if (!Track.counted && Track.heard > Math.min(30, (audio.duration || 60) / 2)) { Track.counted = true; flush(t, 1); } else if (Track.new > 15) flush(t, 0);
  });
  addEventListener('mp-song', () => { Track.id = null; if (tab !== 'songs') draw(); }); addEventListener('mp-again', () => { if (!Flow.loop) Track.id = null; });
  function flush(t, n) { if (!Track.new && !n) return; Lib.Stats.add(Track.st, { id: t.id, name: t.name, artist: t.artist }, Track.new, n); Track.new = 0; if (n) { plays[t.id] = (plays[t.id] || 0) + 1; } lastAt[t.id] = Date.now(); db.putFile('stats', Track.st); db.putFile('last', lastAt); total(); }
  function total() { const s = Object.values(Track.st.months).reduce((a, m) => a + m.s, 0), v = { minutes: Math.floor(s / 60), days: Lib.Stats.streak(Track.st), songs: Object.keys(plays).length }; try { localStorage.setItem('mp-totals', JSON.stringify(v)); } catch (e) {} }
  onAudio('pause', () => { const t = tracks[current]; if (t && Track.id === t.id) flush(t, 0); }); addEventListener('pagehide', () => { const t = tracks[current]; if (t && Track.id === t.id) flush(t, 0); });

  // ---------- Small player at the bottom while the big one is out of sight ----------
  const bar = make('div', 'mini-player'), mp = key('icon-btn', '▶', togglePlay, 'Play'), mt = key('mini-title', '', () => $('player').scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }), 'Show the player'); let mc = make('span', 'thumb'); bar.append(mc, mt, key('icon-btn', '⏮', prev, 'Previous'), mp, key('icon-btn', '⏭', () => next(), 'Next')); bar.hidden = true; document.body.append(bar); let away = false;
  const paint = () => { const t = tracks[current]; bar.hidden = !(away && t); document.body.classList.toggle('has-mini', !bar.hidden); if (!t) return; mt.replaceChildren(make('b', '', t.name), make('small', '', t.artist || '')); mp.textContent = audio.paused ? '▶' : '⏸'; mp.setAttribute('aria-label', audio.paused ? 'Play' : 'Pause'); const n = pic(t); mc.replaceWith(n); mc = n; };
  new IntersectionObserver(e => { away = !e[e.length - 1].isIntersecting; paint(); }, { threshold: .15 }).observe($('player')); onAudio('play', paint); onAudio('pause', paint); addEventListener('mp-song', paint);
  let soonT = 0; const later = () => { clearTimeout(soonT); soonT = setTimeout(draw, 120); }; for (const e of ['mp-info', 'mp-queue']) addEventListener(e, later); new MutationObserver(later).observe($('list'), { childList: true });
  return { start, draw, menu, love, tab: go, facts, by, lists: () => lists, stats: () => Track.st, flush: () => { const t = tracks[current]; if (t) flush(t, 0); }, sum(secs) { Lib.Stats.add(Track.st, null, secs); db.putFile('stats', Track.st); total(); } };
})();
$('to-eq').onclick = () => { dlg.close(); openEq(); };
