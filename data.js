// What this site keeps in your browser: which page it belongs to, backing it up, putting it back and deleting it. And how much of it works without internet.
// Used by the "Your data" page (your-data/) and by ⚙️ Customize on the home screen.
(function () {
  'use strict';
  // ✏️ EDIT: [emoji, name, page, which saved names belong to it, what that is, its databases, who the page talks to ('' = nobody)]
  // A new page doesn't need a line here, as long as its saved names start with its own address (sky-hop-…). Add one if it keeps a database or talks to a service.
  const GROUPS = [
    ['📊', 'Dashboard', 'dashboard/', /^dash-/, 'To-dos, events, notes, timetable, habits, goals, journal, links, countdowns, focus time, your boards, weather place and settings', [], 'Open-Meteo, for the weather, once you pick a place.'],
    ['📚', 'Study Buddy', 'study/', /^study-/, 'Your topics, your own cards, notes, scores and review days', [], 'Wikipedia, free school textbooks, NASA and other free places, for the topics you look up. They get the topic, nothing else. Your own texts and files stay on your device.'],
    ['🎵', 'Music Player', 'music-player/', /^mp-/, 'Your songs, their covers and order, and the player\'s look', ['music-player'], ''],
    ['🎨', 'Pixel Patch', 'pixel-patch/', /^pixel-patch/, 'Your pictures, films and lessons', ['pixel-patch'], ''],
    ['🧱', 'Chunkworks', 'chunkworks/', /^chunkworks/, 'Everything you built', ['chunkworks'], ''],
    ['🥁', 'Beat Bakery', 'beat-bakery/', /^beat-?bakery/, 'Your beats, songs and own sounds', ['beat-bakery'], ''],
    ['⛏', 'Wildglow', 'games/wildglow/', /^wildglow/, 'Your worlds, records and settings', ['wildglow'], ''],
    ['🎶', 'Songfall', 'games/songfall/', /^songfall/, 'Songs you keep there, your maps and results', ['songfall'], ''],
    ['🎮', 'Games and trophies', 'games/', /^(game-best-(?!armor)|games?-|goals|trophies|chess-|cvt-|wordhunt-|blockpop-|merge|swarm-|skyhop-|snake-|2048-|lab-)/, 'Best scores, trophies, streaks, saved games and settings', [], ''],
    ['🏆', 'Tier List Maker', 'tier-list/', /^tierlist/, 'Your lists and the pictures in them', ['tierlist-pics'], ''],
    ['🎡', 'Spin the Wheel', 'spin-wheel/', /^wheel/, 'Your wheels and past winners', [], ''],
    ['⌨️', 'Typing Test', 'typing-test/', /^typing-/, 'Your past tests and settings', [], ''],
    ['🛡️', 'Tank Armor Sim', 'armor-sim/', /^(armor-|game-best-armor)/, 'Your tanks, your shells, challenges and settings', [], ''],
    ['☢️', 'Nuke Sim', 'nuke-sim/', /^nuke-/, 'Whether you\'ve seen the start screen, your speed, your own scenarios and the stories you\'ve read', [], 'Esri, for the satellite map pictures.'],
    ['🛰️', 'World Watch', 'world-watch/', /^worldwatch/, 'Your places and clocks, layers, quiz settings, and the tab you had open', [], 'News, earthquake, weather, flight, space, market and map services. Its 📡 Status tab names every one. YouTube only after you pick a channel.'],
    ['🔎', 'Seek', 'search/', /^seek-/, 'Its settings, your lists, saved searches and picked websites. What you search for is only kept if you switch that on.', [], 'Free proxy servers run by other people, which pass your search to DuckDuckGo, Bing, Mojeek and others. Wikipedia directly.'],
    ['🌐', 'Browser', 'browser/', /^(browser-|__uv|(localhost|[a-z0-9-]+(\.[a-z0-9-]+)+)(:\d+)?@)/i, 'Bookmarks, history, open and saved tabs, tab groups, settings, and what websites you opened saved', ['$scramjet', '__op'], 'Free proxy servers run by other people, and every website you open. Don\'t type passwords there.'],
    ['⚙️', 'Home screen and settings', '', /^(app-|site-|theme$)/, 'Light or dark, your name, home screen, background photo and recent pages', [], ''],
  ];
  const say = (msg, ms) => window.SiteJump && SiteJump.toast(msg, ms);
  const all = () => { const out = []; try { for (let i = 0; i < localStorage.length; i++) out.push(localStorage.key(i)); } catch (e) {} return out; };
  const more = new Map(), start = (key, name) => name.length > 1 && (key.startsWith(name) || key.startsWith(name.replace(/-/g, '')));
  function groupOf(key) {
    const known = GROUPS.find(g => g[3].test(key)), S = window.SiteJump; if (known || !S) return known || null;
    const slug = p => p[2].replace(/\/$/, '').split('/').pop(), p = S.pages.filter(p => start(key, slug(p))).sort((a, b) => slug(b).length - slug(a).length)[0];   // (the longest name that fits)
    if (p ? p[4] === 'game' : S.games.some(g => start(key, g.id))) return GROUPS.find(g => g[2] === 'games/');
    if (p && !more.has(p[2])) more.set(p[2], [p[0], p[1], p[2], null, 'What you made there, and its settings', [], '']);
    return p ? more.get(p[2]) : null;
  }
  const groups = () => { all().forEach(groupOf); return [...GROUPS, ...more.values()]; };
  const keysOf = g => all().filter(k => groupOf(k) === g);   // (g = null: things that belong to no page)
  const bytes = keys => keys.reduce((n, k) => n + k.length + (localStorage.getItem(k) || '').length, 0);
  const dropDB = name => new Promise(res => { try { const d = indexedDB.deleteDatabase(name); d.onsuccess = d.onerror = d.onblocked = res; } catch (e) { res(); } setTimeout(res, 2500); });

  // ---- the databases of some pages, as text for the backup file. Songs aren't in it, they're too big ----
  // ✏️ EDIT: which databases a backup has
  const IN_BACKUP = ['pixel-patch', 'chunkworks', 'beat-bakery', 'wildglow'];
  const KINDS = { Uint8Array, Uint8ClampedArray, Int8Array, Uint16Array, Int16Array, Uint32Array, Int32Array, Float32Array, Float64Array };   // (lists of numbers: JSON can't hold them, so they become text)
  const text64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
  const flat = v => {
    if (v instanceof ArrayBuffer) return { $: 'ArrayBuffer', b: text64(new Uint8Array(v)) };
    if (ArrayBuffer.isView(v)) return { $: v.constructor.name, b: text64(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)) };
    if (v instanceof Date) return { $: 'Date', b: +v };
    return Array.isArray(v) ? v.map(flat) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, flat(x)])) : v;
  };
  const full = v => {
    if (Array.isArray(v)) return v.map(full); if (!v || typeof v !== 'object') return v;
    if (v.$ === 'Date') return new Date(+v.b);
    if (v.$ === 'ArrayBuffer' || Object.hasOwn(KINDS, v.$)) { const u = Uint8Array.from(atob(String(v.b)), c => c.charCodeAt(0)), K = KINDS[v.$]; return K ? new K(u.buffer, 0, Math.floor(u.length / K.BYTES_PER_ELEMENT)) : u.buffer; }
    return Object.fromEntries(Object.entries(v).filter(([k]) => k !== '__proto__').map(([k, x]) => [k, full(x)]));
  };
  const answer = q => new Promise((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  async function readDB(name) {   // null: there's none on this device (and none is made)
    const r = indexedDB.open(name); r.onupgradeneeded = () => r.transaction.abort(); let db; try { db = await answer(r); } catch (e) { return null; }
    try {
      const stores = []; for (const n of db.objectStoreNames) { const s = db.transaction(n).objectStore(n), [keys, rows] = await Promise.all([answer(s.getAllKeys()), answer(s.getAll())]); stores.push({ n, path: s.keyPath, auto: s.autoIncrement, rows: rows.map((x, i) => [keys[i], flat(x)]) }); }
      return stores.some(s => s.rows.length) ? { v: db.version, stores } : null;
    } catch (e) { return null; } finally { db.close(); }
  }
  async function writeDB(name, d) {
    let r = indexedDB.open(name, d.v), db; r.onupgradeneeded = () => { for (const s of d.stores) if (!r.result.objectStoreNames.contains(s.n)) r.result.createObjectStore(s.n, { keyPath: s.path, autoIncrement: !!s.auto }); };
    try { db = await answer(r); } catch (e) { db = await answer(indexedDB.open(name)); }   // (a newer one is here already)
    let n = 0; for (const s of d.stores) if (db.objectStoreNames.contains(s.n)) { const t = db.transaction(s.n, 'readwrite'), box = t.objectStore(s.n); for (const [k, v] of s.rows) { try { await answer(box.keyPath ? box.put(full(v)) : box.put(full(v), k)); n++; } catch (e) {} } }
    db.close(); return n;
  }

  async function backup() {
    const data = {}; for (const k of all()) data[k] = localStorage.getItem(k);
    const dbs = {}, big = []; for (const n of IN_BACKUP) { const d = await readDB(n); if (!d) continue; const g = GROUPS.find(g => g[5].includes(n)); if (JSON.stringify(d).length > 9e7) big.push(g[1]); else dbs[n] = d; }
    const blob = new Blob([JSON.stringify({ site: 'mishmash', version: 1, saved: new Date().toISOString(), data, dbs })], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `mishmash-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    const made = Object.values(dbs).reduce((n, d) => n + d.stores[0].rows.length, 0); say(`⬇️ Backed up ${Object.keys(data).length + made} things${big.length ? `. Too big for it: ${big.join(' and ')}` : ''}`, big.length ? 7000 : undefined);
  }
  async function restore(file) {
    let b = null; try { b = JSON.parse(await file.text()); } catch (e) {}
    if (!b || !['mishmash', 'mikaeel'].includes(b.site) || !b.data || typeof b.data !== 'object') { say('That isn\'t a backup from this site.'); return; }   // ("mikaeel" was the site's old name: backups from then still work)
    const items = Object.entries(b.data).filter(([k, v]) => typeof k === 'string' && typeof v === 'string');
    const dbs = Object.entries(b.dbs && typeof b.dbs === 'object' ? b.dbs : {}).filter(([n, d]) => IN_BACKUP.includes(n) && d && Array.isArray(d.stores) && d.stores.every(s => s && typeof s.n === 'string' && Array.isArray(s.rows) && s.rows.every(Array.isArray))), made = dbs.reduce((n, [, d]) => n + (d.stores[0] ? d.stores[0].rows.length : 0), 0);
    const when = b.saved ? new Date(b.saved).toLocaleDateString() : 'an earlier day';
    if (!confirm(`Restore ${items.length + made} things from the backup made on ${when}? Anything with the same name on this device is replaced.`)) return;
    let n = 0; for (const [k, v] of items) { try { localStorage.setItem(k, v); n++; } catch (e) {} }
    for (const [name, d] of dbs) { try { if (await writeDB(name, d)) n += d.stores[0].rows.length; } catch (e) {} }
    say(`⬆️ Restored ${n} things. Reloading…`); setTimeout(() => location.reload(), 900);
  }
  async function wipe() {   // everything this site keeps in this browser: saved data, songs, and what the Browser's websites left behind
    if (!confirm('Delete everything you\'ve saved on this site, in this browser?\n\nThat\'s your scores, trophies, to-dos, notes, study cards, tier lists, pictures, builds, songs, settings: all of it. It can\'t be undone, so press Cancel and make a backup first if you might want it back.')) return;
    try { localStorage.clear(); sessionStorage.clear(); } catch (e) {}
    await Promise.all(GROUPS.flatMap(g => g[5]).map(dropDB));
    location.href = location.pathname;
  }
  // Deletes what one page saved. Saved text can come back with Undo; songs and websites' data can't, so it asks first.
  async function forget(g, done) {
    const keys = keysOf(g), was = keys.map(k => [k, localStorage.getItem(k)]), name = g ? g[1] : 'Other things', dbs = g ? g[5] : [];
    if (dbs.length && !confirm(`Delete everything saved by ${name}? (${g[4]}.) It can't be undone.`)) return;
    keys.forEach(k => localStorage.removeItem(k)); await Promise.all(dbs.map(dropDB)); done();
    if (dbs.length) say(`Deleted what ${name} saved`);
    else SiteJump.undo(`Deleted what ${name} saved`, () => { was.forEach(([k, v]) => { try { localStorage.setItem(k, v); } catch (e) {} }); done(); });
  }

  // ---------- "38 of 47 pages work without internet", and a button that saves the rest (sw.js does the saving) ----------
  function offlineBox(el, button = 'btn') {
    const S = window.SiteJump, O = S && S.offline, name = a => (S.pages.find(p => p[2] === a) || ['', a])[1], list = l => l.length > 5 ? `${l.slice(0, 4).map(name).join(', ')} and ${l.length - 4} more` : l.map(name).join(', ').replace(/, ([^,]*)$/, ' and $1');
    let now = null, busy = false, say = '';
    el.classList.add('o-box');
    const size = n => n < 1e6 ? `${Math.max(1, Math.round(n / 1000))} KB` : `${(n / 1e6).toFixed(n < 1e7 ? 1 : 0)} MB`;
    function draw() {
      if (!now) { el.innerHTML = `<p>${say || 'Counting the saved pages…'}</p>`; return; }
      const pages = S.pages.map(p => p[2]).filter(a => !now.online.includes(a)), left = pages.filter(a => !now.pages.includes(a)), n = pages.length - left.length, had = el.querySelector('button') === document.activeElement;
      el.innerHTML = `<p><b>${left.length ? `${n} of ${pages.length} pages work without internet` : `All ${pages.length} pages work without internet`}</b>${now.bytes ? ` · ${size(now.bytes)}` : ''}</p>
        <div class="bar" role="progressbar" aria-label="Saved for offline" aria-valuemin="0" aria-valuemax="${pages.length}" aria-valuenow="${n}"><i style="--w:${n / pages.length * 100}%"></i></div>
        ${left.length || busy ? `<button class="${button}" type="button">${busy ? 'Stop' : '📥 Save everything for offline'}</button>` : ''}
        <small role="status">${say || (busy ? `Saving ${name(left[0])}…` : left.length ? `Not saved yet: ${list(left)}. A page is also saved when you open it.` : 'You can close this and go anywhere.')}</small>
        ${now.online.length ? `<small>${list(now.online.filter(a => S.pages.some(p => p[2] === a)))} always need the internet.</small>` : ''}`;
      const b = el.querySelector('button'); if (b) { b.addEventListener('click', () => busy ? (busy = false) : save()); if (had) b.focus({ preventScroll: true }); }
    }
    const state = async ms => { const s = await O.ask('state', {}, ms); if (s && s.pages) now = s; };
    async function save() {
      busy = true; say = ''; draw(); let bytes = now.bytes, first = true, r = null;
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}   // (asks the browser not to throw it away when space gets tight)
      while (busy) {
        r = await O.ask('next', { again: first, first: [...S.favorites(), ...S.recent().map(x => x && x.p)] }).catch(() => null); first = false;
        if (!r || !r.pages || r.full) break;
        now = { ...r, bytes }; if (!r.left) break; draw();
      }
      busy = false;
      say = r && r.full ? 'There\'s no more room on this device. What\'s saved keeps working.' : !r || !r.pages ? 'That didn\'t work. Try again in a moment.' : r.failed && !r.left ? 'Some pages didn\'t come through. Is your internet working? Try again in a moment.' : '';
      await state().catch(() => {}); draw();
    }
    if (!O || !O.can) { say = 'This browser can\'t save pages for offline.'; draw(); return; }
    draw(); state(9000).catch(() => { say = 'Nothing is saved yet. Open the page again in a moment to see how it\'s going.'; }).then(draw);
  }
  window.SiteData = { GROUPS, groups, keysOf, bytes, backup, restore, wipe, forget, offlineBox };
})();
