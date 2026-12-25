// What this site keeps in your browser: which page it belongs to, backing it up, putting it back and deleting it.
// Used by the "Your data" page (your-data/) and by ⚙️ Customize on the home screen.
(function () {
  'use strict';
  // ✏️ EDIT: [emoji, name, page, which saved names belong to it, what that is, its databases, who the page talks to ('' = nobody)]
  const GROUPS = [
    ['📊', 'Dashboard', 'dashboard/', /^dash-/, 'To-dos, notes, links, countdowns, focus time, your weather place and settings', [], 'Open-Meteo, for the weather, once you pick a place.'],
    ['📚', 'Study Buddy', 'study/', /^study-/, 'Your topics, your own cards, notes, scores and review days', [], 'Wikipedia, for the topics you look up.'],
    ['🎵', 'Music Player', 'music-player/', /^mp-/, 'Your songs, their covers and order, and the player\'s look', ['music-player'], ''],
    ['🎮', 'Games and trophies', 'games/', /^(game-best-(?!armor)|games?-|goals|trophies|chess-|cvt-|wordhunt-|blockpop-|merge|swarm-|skyhop-|snake-|2048-|lab-)/, 'Best scores, trophies, streaks, saved games and settings', [], ''],
    ['🏆', 'Tier List Maker', 'tier-list/', /^tierlist/, 'Your lists and the pictures in them', [], ''],
    ['🎡', 'Spin the Wheel', 'spin-wheel/', /^wheel/, 'Your wheels and past winners', [], ''],
    ['⌨️', 'Typing Test', 'typing-test/', /^typing-/, 'Your past tests and settings', [], ''],
    ['🛡️', 'Tank Armor Sim', 'armor-sim/', /^(armor-|game-best-armor)/, 'Your tanks, your shells, challenges and settings', [], ''],
    ['☢️', 'Nuke Sim', 'nuke-sim/', /^nuke-/, 'Whether you\'ve seen the start screen, and your speed', [], 'Esri, for the satellite map pictures.'],
    ['🛰️', 'World Watch', 'world-watch/', /^worldwatch/, 'Which layers and tab you had open', [], 'News, earthquake, weather, flight, space, market and map services. Its 📡 Status tab names every one. YouTube only after you pick a channel.'],
    ['🔎', 'Seek', 'search/', /^seek-/, 'Its settings. Your searches aren\'t kept.', [], 'Free proxy servers run by other people, which pass your search to DuckDuckGo, Bing, Mojeek and others. Wikipedia directly.'],
    ['🌐', 'Browser', 'browser/', /^(browser-|__uv|(localhost|[a-z0-9-]+(\.[a-z0-9-]+)+)(:\d+)?@)/i, 'Bookmarks, history, open tabs, settings, and what websites you opened saved', ['$scramjet', '__op'], 'Free proxy servers run by other people, and every website you open. Don\'t type passwords there.'],
    ['⚙️', 'Home screen and settings', '', /^(app-|site-|theme$)/, 'Light or dark, your name, home screen, background photo and recent pages', [], ''],
  ];
  const say = (msg, ms) => window.SiteJump && SiteJump.toast(msg, ms);
  const all = () => { const out = []; try { for (let i = 0; i < localStorage.length; i++) out.push(localStorage.key(i)); } catch (e) {} return out; };
  const groupOf = key => GROUPS.find(g => g[3].test(key)) || null;
  const keysOf = g => all().filter(k => groupOf(k) === g);   // (g = null: things that belong to no page)
  const bytes = keys => keys.reduce((n, k) => n + k.length + (localStorage.getItem(k) || '').length, 0);
  const dropDB = name => new Promise(res => { try { const d = indexedDB.deleteDatabase(name); d.onsuccess = d.onerror = d.onblocked = res; } catch (e) { res(); } setTimeout(res, 2500); });

  function backup() {
    const data = {}; for (const k of all()) data[k] = localStorage.getItem(k);
    const blob = new Blob([JSON.stringify({ site: 'mishmash', version: 1, saved: new Date().toISOString(), data })], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `mishmash-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    say(`⬇️ Backed up ${Object.keys(data).length} things`);
  }
  async function restore(file) {
    let b = null; try { b = JSON.parse(await file.text()); } catch (e) {}
    if (!b || !['mishmash', 'mikaeel'].includes(b.site) || !b.data || typeof b.data !== 'object') { say('That isn\'t a backup from this site.'); return; }   // ("mikaeel" was the site's old name: backups from then still work)
    const items = Object.entries(b.data).filter(([k, v]) => typeof k === 'string' && typeof v === 'string');
    const when = b.saved ? new Date(b.saved).toLocaleDateString() : 'an earlier day';
    if (!confirm(`Restore ${items.length} things from the backup made on ${when}? Anything with the same name on this device is replaced.`)) return;
    let n = 0; for (const [k, v] of items) { try { localStorage.setItem(k, v); n++; } catch (e) {} }
    say(`⬆️ Restored ${n} things. Reloading…`); setTimeout(() => location.reload(), 900);
  }
  async function wipe() {   // everything this site keeps in this browser: saved data, songs, and what the Browser's websites left behind
    if (!confirm('Delete everything you\'ve saved on this site, in this browser?\n\nThat\'s your scores, trophies, to-dos, notes, study cards, tier lists, songs, settings: all of it. It can\'t be undone, so press Cancel and make a backup first if you might want it back.')) return;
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
  window.SiteData = { GROUPS, keysOf, bytes, backup, restore, wipe, forget };
})();
