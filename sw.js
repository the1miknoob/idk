// Offline support: keeps copies of the site's pages in your browser, so they still open without internet.
//   · At the first visit: the parts every page needs (home, Games, the look, the shared scripts, fonts and icons).
//   · Every page somebody opens is saved together with its files.
//   · The other pages follow later, one at a time, when it doesn't hurt (site.js decides when), or all at once with "Save everything for offline".
// A page never mixes files of two versions. Every version of the site has a box of its own (the browser calls it a cache), and a page comes fresh from
// the internet or out of ONE box with all its files. An old box stays until every page in it is in the new one, so nothing gets lost in between.
// Live data (news, weather, maps…) is never stored here; it always comes fresh from the internet.
const VERSION = 'v61';   // ✏️ EDIT: count one up whenever any file of the site changes ("node ship.js" does it for you)

importScripts('site.js');   // (only for its list of pages: a page you add there works offline too, there's nothing to do here)

// ✏️ EDIT: files that a page's own scripts load (a Worker, a list of words, a map…), so they can't be found in its HTML. Addresses start in the page's folder.
// Everything the HTML names itself (src="…", href="…", url(…)) is found without a line here. Naming it anyway is fine.
const FILES = {
  'worlds/': ['w-grid.js', 'w-life.js', 'w-mind.js', 'w-motion.js', 'w-swarm.js', 'w-water.js'],
  'games/wildglow/': ['worker.js', 'mesh.js'],
  'games/sky-hop/': ['robot.js', 'worker.js'],
  'armor-sim/': ['sandbox.js', 'worker.js', 'workshop.html'],
  'dashboard/': ['arrange.js', 'bell.js', 'cal.js', 'custom.js', 'ics.js', 'life.js', 'line.js', 'read.js', 'school.js', 'sky.js'],
  'games/2048/': ['solver.js'],
  'games/songfall/': ['worker.js', 'listen.js', 'stretch.js', '../../beat-bakery/sounds.js'],
  'games/board-bench/': ['worker.js', 'think.js'],
  'music-player/': ['analyse.js', 'deck.js', 'dj.js', 'made.js', 'sounds.js', 'stats.js', 'viz.js'],
  'games/puzzle-pad/': ['maker.js'],
  'evolve/': ['worker.js'],
  'games/card-corner/': ['solver.js'],
  'games/snake/': ['ai.js', 'editor.js', 'extras.js', 'levels.js', 'modes.js', 'puzzle.js', 'puzzles.js'],
  'games/modified-chess/': ['own-worker.js'],
  'games/plug-dash/': ['worker.js'],
  'games/flaglands/': ['worker.js'],
  'code/': ['run.js'],
  'games/chess/': ['brain.js', 'lessons.js', 'tactics.js', 'far.js', 'ways.js', 'lookback.js', 'openings.js', 'kinds.js'],
  'games/word-hunt/': ['set.js', 'set.css', 'look.js', 'w5.js', 'words.js', 'cross-days.js', 'cross.js', 'guess.js', 'ladder.js', 'more.js', 'pot.js', 'search.js', 'w3.js', 'w4.js', 'w6.js', 'w7.js'],
  'world-watch/': ['../lib/countries-110m.json', '../lib/leaflet.css', '../lib/leaflet.js', '../lib/topojson-client.min.js', '../games/quizberry/flags.json', '../games/quizberry/shapes.json', 'flat.js', 'history.js', 'past.js', 'quiz.js', 'tools.js'],
  'nuke-sim/': ['../lib/countries-110m.json', '../lib/leaflet.js', '../lib/topojson-client.min.js', 'content.js', 'maplayer.js', 'app.js', 'effects.js', 'data/targets.js', 'data/cities.js', 'scenarios.js', 'render.js', 'camera.js', 'after.js', 'timeline.js', 'custom.js', 'sandbox.js', 'stories.js', 'numbers.js', 'compare.js'],
  'study/': ['books.json', 'own.js', 'coach.js', 'modes.js', 'modes.css', 'exam.js', 'extra.js', 'tower.js', 'planner.js'],
  'games/quizberry/': ['flags.json', 'shapes.json'],
  'games/rattle-rally/': ['day.js', 'bot.js', 'roads.js'],
  'teach-nib/': ['worker.js'],
  'games/who-took-it/': ['maker-worker.js'],
  'landia/': ['worker.js'],
};
// ✏️ EDIT: pages that can't do much without internet. They don't count for "38 of 47 pages work without internet"
const ONLINE = ['browser/', 'search/'];
// …and for these only the files they need to open and say so
const ONLY = { 'browser/': ['browser.js', 'extra.js', 'extra.css', 'uv-lite.js', 'baremux/index.js'],
  'search/': ['engine.js', 'seek.js', 'sums.js', 'facts.js', 'days.js', 'answers.js', 'cards.js', 'more.js', 'seek.css', '../browser/baremux/index.js', '../pencil-case/math.js', '../pencil-case/book.js', '../pencil-case/algebra.js', '../pencil-case/solve.js', '../pencil-case/elements.js', '../games/goals.js'] };
// The parts every page needs
const CORE = ['./', 'games/', 'games/trophies/', 'your-data/', '404.html', 'look.css', 'look.js', 'site.js', 'sign.js', 'home.js', 'home.css', 'data.js', 'xmas.js', 'xmas.css',
  'games/shared.css', 'games/shared.js', 'games/goals.js', 'fonts/rubik.woff2', 'fonts/rubik-ext.woff2', 'fonts/icons.woff2', 'fonts/jetbrains-mono.woff2', 'fonts/jetbrains-mono-ext.woff2',
  'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
// ✏️ EDIT: how long to wait for a slow connection before a page opens from its saved copy (in milliseconds)
const PATIENCE = 4000;

const BASE = new URL('./', self.location).href, BOX = 'mishmash-' + VERSION, NOTES = 'offline-notes', PAGES = SITE.PAGES.map(p => p[2]);
const PICTURE = /\.(svg|webp|png|jpe?g|gif)$/, STEADY = /\/(fonts|lib)\/|\.(svg|webp|png|jpe?g|gif)$/;   // (pictures, fonts and libraries: they can't break a page when they're from another version)
const HEAVY = /\/browser\/(uv|scramjet|epoxy|go)\//;   // the Browser's proxy: big, and no use without internet
// Libraries and fonts from these sites never change for a given address, so a saved copy is fine
const CDN = /^https:\/\/(cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com|cdnjs\.cloudflare\.com)\//;
const own = { ignoreVary: true }, wait = ms => new Promise(ok => setTimeout(ok, ms)), slug = a => a.replace(/\/$/, '').split('/').pop() || 'home';
// An answer nobody reads keeps its connection busy, and a browser only has six for a website: so say when it isn't needed
const drop = res => { if (res && res.body && !res.bodyUsed && !res.body.locked) res.body.cancel().catch(() => {}); };
async function each(list, n, run) { const q = [...list]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await run(q.shift()); })); }   // (n at a time)

// ---------- the boxes ----------
const number = name => +(/^(?:mishmash|mikaeel-site)-v(\d+)$/.exec(name) || [])[1] || 0;   // ("mikaeel-site" was the site's old name)
async function boxes() {   // this version's box first, then the others, the newest first
  return [BOX, ...(await caches.keys()).filter(n => /^(mishmash|mikaeel-site)-/.test(n) && n !== BOX).sort((a, b) => number(b) - number(a) || (a < b ? 1 : -1))];
}
const look = async (name, key) => (await caches.open(name)).match(key, own);
async function anywhere(key) { for (const n of await boxes()) { const hit = await look(n, key); if (hit) return hit; } }
const stamp = page => BASE + '.saved/' + page;   // a small note in the box: "this page is here with everything it needs"
const whole = async (name, page) => !!(await look(name, number(name) < 35 ? BASE + page : stamp(page)));   // (up to v34 a box always had everything)
async function findPage(page) {   // the newest box that has the whole page; if there's none, the newest that has at least a part of it
  let part = null;
  for (const n of await boxes()) { if (await whole(n, page)) return { box: n, whole: true }; if (!part && await look(n, BASE + page)) part = { box: n, whole: false }; }
  return part;
}
const checked = new Map();   // when a file was last compared with the website
async function put(key, res) { checked.set(key, Date.now()); await (await caches.open(BOX)).put(key, res.redirected ? new Response(res.body, { headers: res.headers }) : res); }

// Which version is on the website right now? ('' when there's no answer.) If it's a newer one, its own sw.js takes over soon, and nothing new goes into this box
let asked = 0, answer = null;
function online(now) {
  if (!answer || Date.now() - asked > (now ? 1500 : 60000)) {
    asked = Date.now();
    answer = fetch(BASE + 'sw.js', { cache: 'no-cache' }).then(r => r.ok ? r.text() : (drop(r), '')).then(t => (/^const VERSION = '([\w.-]+)'/m.exec(t) || [])[1] || '').catch(() => '')
      .then(v => { if (!v) asked = Date.now() - 57000; else if (v !== VERSION) self.registration.update().catch(() => {}); return v; });
  }
  return answer;
}

// ---------- saving ----------
// sums.json has a fingerprint of every file (ship.js writes it), so a file that didn't change moves over from the old box without a download
let sums = null;
const fingerprints = () => sums = sums || look(BOX, BASE + 'sums.json').then(r => r ? r.json() : {}).then(s => s.v === VERSION && s.files || {}).catch(() => ({}));
const fingerprint = async res => [...new Uint8Array(await crypto.subtle.digest('SHA-1', await res.clone().arrayBuffer()))].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 10);
// Is this file from this version? (Just after an update the website is already one version further, and its files don't belong in this box)
async function ours(key, res) { const sum = (await fingerprints())[key.slice(BASE.length) || './']; return !sum || await fingerprint(res) === sum; }
async function bring(key, again) {   // makes sure this version's box has a file (again: even if it's there, look if it's still the same)
  let old = await look(BOX, key); if (old && !again) return;
  if (!old) for (const n of (await boxes()).slice(1)) if ((old = await look(n, key))) break;
  const sum = (await fingerprints())[key.slice(BASE.length) || './'];
  if (old && sum && await fingerprint(old) === sum) return put(key, old);
  const tag = old && old.headers.get('etag'), res = await fetch(key, tag ? { headers: { 'If-None-Match': tag } } : { cache: 'no-cache' });
  if (res.status === 304) return put(key, old);   // (the website says: not changed)
  if (!res.ok) { drop(res); throw res.status; }
  await put(key, res);
}
// The files an HTML or CSS file names, apart from the ones scripts put together (with ${…} in them)
const NAMED = /(?:\b(?:src|href)\s*=\s*|url\(\s*)["']?([^"'\s()<>#?]+\.(?:js|mjs|css|json|woff2|wasm|svg|webp|png|jpe?g|gif|mp3|ogg|wav|webm|mp4))\b/gi;
function named(text, at) {
  const all = new Set();
  for (const [, f] of text.matchAll(NAMED)) { if (/[${}]/.test(f)) continue; try { const u = new URL(f, at); if (u.href.startsWith(BASE) && !HEAVY.test(u.href)) all.add(u.href); } catch (e) {} }
  return [...all];
}
const saving = new Map(), failed = new Map();   // failed: pages that didn't come through, with [until when they're left alone, how often]
// ✏️ EDIT: how long before such a page is tried again: the first time, the second time, and from then on (in milliseconds). Often the internet was only gone for a moment
const AGAIN = [5000, 30000, 300000], resting = p => failed.has(p) && failed.get(p)[0] > Date.now();
function savePage(page) {   // the page and everything it needs. true: it's all there
  if (!saving.has(page)) saving.set(page, (async () => {
    if (await whole(BOX, page)) return true;
    if (await online() !== VERSION) return false;
    await bring(BASE + page);
    const text = await (await look(BOX, BASE + page)).text(), listed = (ONLY[page] || FILES[page] || []).map(f => new URL(f, BASE + page).href), found = ONLY[page] ? [] : named(text, BASE + page);
    const need = [...new Set([...listed, ...found.filter(k => !PICTURE.test(k))])], nice = new Set([BASE + `icons/${slug(page)}.svg`, BASE + `previews/${slug(page)}.webp`, ...(page ? found.filter(k => PICTURE.test(k)) : [])]);
    await each(need, 3, async k => {
      try { await bring(k); } catch (err) { if (err === 404 && !listed.includes(k)) return; throw err; }   // (a name in a comment, say)
      if (/\.css$/.test(k) && !CORE.includes(k.slice(BASE.length))) named(await (await look(BOX, k)).text(), k).forEach(f => nice.add(f));
    });
    await each(nice, 3, k => bring(k).catch(err => { if (err && err.name === 'QuotaExceededError') throw err; }));
    await put(stamp(page), new Response('ok')); failed.delete(page); await tidy(); return true;
  })().finally(() => saving.delete(page)));
  return saving.get(page);
}
async function tidy() {   // an old box goes once every page in it is in the new one too
  for (const n of (await boxes()).slice(1)) {
    if (number(n) > number(BOX) && (self.registration.installing || self.registration.waiting)) continue;   // (the next version is just moving in)
    const open = await self.clients.matchAll({ includeUncontrolled: true }); if (open.some(c => cameFrom.get(c.id) === n)) continue;   // (a page that came out of it is still open)
    let left = false; for (const p of PAGES) if (!(await whole(BOX, p)) && await whole(n, p)) { left = true; break; }
    if (left) continue;
    const from = await caches.open(n), to = await caches.open(BOX);   // (libraries from other websites move along)
    for (const r of await from.keys()) if (!r.url.startsWith(BASE) && !(await to.match(r, own))) await to.put(r, await from.match(r, own));
    await caches.delete(n);
  }
}
async function state(sizes) {   // for "38 of 47 pages work without internet · 9 MB"
  const all = await boxes(), pages = [], old = []; let left = 0, bytes = 0;
  for (const p of PAGES) {
    if (await whole(BOX, p)) { pages.push(p); continue; }
    if (!resting(p)) left++;
    for (const n of all.slice(1)) if (await whole(n, p)) { pages.push(p); old.push(p); break; }
  }
  if (sizes) for (const n of all) { const c = await caches.open(n); for (const r of await c.keys()) { const x = await c.match(r, own); if (x && x.type !== 'opaque') bytes += (await x.blob()).size; } }
  return { v: VERSION, pages, old, left, total: PAGES.filter(p => !ONLINE.includes(p)).length, online: ONLINE, ...(sizes ? { bytes } : {}) };
}
async function next(first = []) {   // saves one more page: your favorites and recent ones first, then pages that are only in an old box, then the rest
  const now = await state(), rank = p => { const i = first.indexOf(p); return i >= 0 ? i : now.old.includes(p) ? 100 : 200; };
  let page = null; for (const p of PAGES) if (!resting(p) && !(await whole(BOX, p)) && (page === null || rank(p) < rank(page))) page = p;
  let full = false;
  if (page !== null) try { if (!(await savePage(page))) throw 0; } catch (err) { const n = failed.has(page) ? failed.get(page)[1] : 0; failed.set(page, [Date.now() + AGAIN[Math.min(n, 2)], n + 1]); full = !!err && err.name === 'QuotaExceededError'; }
  return { ...(await state()), did: page, full, failed: PAGES.filter(resting).length };
}
self.addEventListener('message', e => {
  const m = e.data, port = e.ports && e.ports[0];
  if (m && m.offline === 'go') { self.skipWaiting(); return; }   // (a new version takes over at a quiet moment: a page that's just opening could get stuck when the old one stops)
  if (!m || !m.offline || !port) return;
  e.waitUntil((async () => {
    let out = null;
    try {
      if (m.again) failed.clear();
      if (m.offline === 'next') out = await next(Array.isArray(m.first) ? m.first : []);
      else { if (m.offline === 'page' && PAGES.includes(m.page)) await savePage(m.page).catch(() => {}); out = await state(m.offline === 'state'); }
    } catch (err) { out = { error: String(err) }; }
    port.postMessage(out);
  })());
});

self.addEventListener('install', e => e.waitUntil((async () => {
  sums = null; await bring(BASE + 'sums.json', true).catch(() => {}); sums = null;
  await each(CORE, 6, f => bring(new URL(f, BASE).href, true));   // (if one of these fails, the old version stays, and the browser tries again later)
  await each(PAGES, 6, p => bring(`${BASE}icons/${slug(p)}.svg`, true).catch(() => {}));
  for (const p of CORE) if (/\/$/.test(p)) await put(stamp(p.replace('./', '')), new Response('ok'));
  // (it doesn't take over by itself: site.js says when, see 'go')
})()));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
// Clicking a notification (the Dashboard's focus timer) brings its page back
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(all => { const c = all.find(x => x.url.includes('/dashboard/')) || all[0]; return c ? c.focus() : self.clients.openWindow('dashboard/'); }));
});

// ---------- opening ----------
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (!url.pathname.startsWith(new URL(BASE).pathname) || HEAVY.test(url.pathname) || url.pathname.endsWith('/sw.js')) return;   // (browser/go/: pages opened in the Browser, its own proxy worker handles those)
    const key = url.origin + url.pathname.replace(/\/index\.html$/, '/');   // (saved without the ?… part, so a link with a challenge in it is still the same page)
    e.respondWith((req.mode === 'navigate' ? openPage(e, key) : openFile(e, key).then(r => STEADY.test(key) ? r : askAgain(r))).catch(() => fetch(req)));
  } else if (CDN.test(req.url)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(BOX).then(c => c.put(req, copy)).catch(() => {}); }
      return res;
    })));
  }
  // anything else (news, weather, map tiles…) goes straight to the internet
});

// The website says a file is good for ten minutes, and the browser remembers that and doesn't even ask here again. Right after an update a new page
// would then get an old script. So scripts and styles go out with "ask again each time" (that's quick, the answer comes from the saved copies)
function askAgain(res) {
  if (res.status !== 200 || !/max-age=[1-9]/.test(res.headers.get('cache-control') || '')) return res;
  const headers = new Headers(res.headers); headers.set('cache-control', 'no-cache'); return new Response(res.body, { status: 200, statusText: res.statusText, headers });
}
let slowUntil = 0;   // (after one page had to wait too long, the next ones come from the saved copies straight away)
// Where an open page came from: 'net' (the internet), 'new' (the internet, and it's not the page that's saved) or the name of a box. Its files come from the same place.
// Boxes are written down too, for when the browser puts this script to sleep in between.
const cameFrom = new Map(); let notes = null;
async function placeOf(id) {
  if (!id || cameFrom.has(id)) return cameFrom.get(id);
  notes = notes || look(NOTES, BASE + 'notes').then(r => r ? r.json() : {}).catch(() => ({}));
  return (await notes)[id];
}
async function came(id, from) {
  if (!id) return; cameFrom.set(id, from); if (cameFrom.size > 60) cameFrom.delete(cameFrom.keys().next().value);
  if (number(from)) try { await (await caches.open(NOTES)).put(BASE + 'notes', new Response(JSON.stringify(Object.fromEntries([...cameFrom].filter(x => number(x[1])).slice(-20))))); } catch (err) {}
}

// A page: the internet first, so updates show right away. No internet, or a very slow one? Then the saved copy, with all its files
async function openPage(e, key) {
  const page = key.slice(BASE.length), have = await findPage(page), id = e.resultingClientId, version = online(true);
  const saved = async () => { await came(id, have.box); return look(have.box, key); }, mine = have && have.box === BOX ? await look(BOX, key) : null;
  const load = fetch(e.request.url, { cache: 'no-cache', redirect: 'manual', credentials: 'same-origin' }), changed = res => !mine || !res.headers.get('etag') || res.headers.get('etag') !== mine.headers.get('etag');
  let used = false;   // (does the page read this answer, or did it get a saved copy?)
  e.waitUntil(load.then(async res => {
    const copy = res.status === 200 ? res.clone() : null, current = copy && await version === VERSION; await wait(60); if (!used) drop(res);
    if (!current || !await ours(key, copy)) { drop(copy); return; }
    if (changed(res)) { const box = await caches.open(BOX); if (PAGES.includes(page) && !CORE.includes(page || './')) await box.delete(stamp(page)); await put(key, copy); } else drop(copy);
    if (PAGES.includes(page)) { await wait(2500); if (await online(true) === VERSION) await savePage(page); }   // (after the page itself has loaded)
  }).catch(() => {}));
  if (have && Date.now() < slowUntil) return saved();
  try {
    const res = await (have ? Promise.race([load, wait(PATIENCE).then(() => { throw 0; })]) : load);
    if (have && res.status >= 500) throw 0;   // (the server has a problem: then the saved copy is better)
    used = true; await came(id, changed(res) ? 'new' : 'net'); return res;
  } catch (err) {
    if (have) { slowUntil = Date.now() + 10000; return saved(); }
    if (PAGES.includes(page + '/')) return Response.redirect(key + '/' + new URL(e.request.url).search);   // (typed without the last /)
    return (await anywhere(BASE + '404.html')) || Response.error();   // (404.html says if it's just not saved yet)
  }
}
// How long the website says a file may be used without asking again (GitHub: ten minutes)
const young = (key, res) => { const keep = +(/max-age=(\d+)/.exec(res.headers.get('cache-control') || '') || [])[1] || 0; return Date.now() - (checked.get(key) || 0) < Math.min(keep, 600) * 1000; };
async function openFile(e, key) {
  const from = await placeOf(e.clientId), picture = PICTURE.test(key), steady = STEADY.test(key), boxed = number(from) > 0;
  if (boxed) { const hit = await look(from, key); if (hit) return hit; }
  const mine = await look(BOX, key), keep = async copy => { if (copy.status === 200 && await online() === VERSION && await ours(key, copy)) await put(key, copy); else drop(copy); };
  if (picture) {   // a saved picture shows right away; if it's an old one, a new one is fetched for next time
    const hit = mine || await anywhere(key);
    if (hit) { if (!mine || Date.now() - (checked.get(key) || Date.parse(mine.headers.get('date')) || 0) > 864e5) e.waitUntil(fetch(key, { cache: 'no-cache' }).then(keep).catch(() => {})); return hit; }
  }
  const said = mine ? await Promise.race([online(), wait(1500).then(() => '')]) : '', other = !!said && said !== VERSION;
  if (mine && said === VERSION && (steady || (from === 'net' && young(key, mine)))) return mine;
  const load = fetch(e.request, { cache: 'no-cache' }); let used = false;
  e.waitUntil(load.then(async r => { const copy = r.clone(); await wait(60); if (!used) drop(r); await keep(copy); }).catch(() => {}));
  try {
    const res = await (mine && !other ? Promise.race([load, wait(PATIENCE).then(() => { throw 0; })]) : load);
    if (mine && !other && res.status >= 500) throw 0;
    used = true; return res;
  } catch (err) {
    if (mine && !other && !boxed) { slowUntil = Date.now() + 10000; return mine; }
    const hit = (steady || from === undefined) && await anywhere(key); if (hit) return hit;   // (undefined: a Worker, or this script was asleep)
    return (picture && await drawn(key)) || Response.error();
  }
}
async function drawn(key) {   // no picture saved, no internet: the project's icon on a quiet background
  const name = (/previews\/([\w-]+)\.webp$/.exec(key) || [])[1], icon = name && await anywhere(`${BASE}icons/${name}.svg`); if (!icon) return null;
  const svg = (await icon.text()).replace(/<svg[^>]*>/, '<svg x="54" y="22" width="52" height="52" viewBox="0 0 96 96">').replace(/<\?xml[^>]*>/, '');
  return new Response(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 100"><path fill="#9fb0d3" d="M0 0h160v100H0z"/>${svg}</svg>`, { headers: { 'content-type': 'image/svg+xml' } });
}
