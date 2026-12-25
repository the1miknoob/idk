// Offline support: keeps a copy of the site so pages and games still open without internet.
// Live data (news, weather, maps…) is never stored here; it always comes fresh from the internet.
const VERSION = 'v34';   // ✏️ EDIT: count one up whenever something in the lists below changes
const PICTURES = ['2048', 'armor-sim', 'block-pop', 'browser', 'chess', 'dashboard', 'merge-drop', 'modified-chess', 'music-player', 'night-swarm', 'nuke-sim', 'reaction-lab', 'search', 'sky-hop', 'snake', 'spin-wheel', 'study', 'tier-list', 'typing-test', 'word-hunt', 'world-watch'].map(n => `previews/${n}.webp`);
const ICONS = ['2048', 'armor-sim', 'block-pop', 'browser', 'chess', 'dashboard', 'games', 'home', 'merge-drop', 'modified-chess', 'music-player', 'night-swarm', 'nuke-sim', 'reaction-lab', 'search', 'sky-hop', 'snake', 'spin-wheel', 'study', 'tier-list', 'trophies', 'typing-test', 'word-hunt', 'world-watch', 'your-data'].map(n => `icons/${n}.svg`);
const CACHE = 'mishmash-' + VERSION;
const PAGES = ['./', '404.html', 'look.css', 'look.js', 'site.js', 'sign.js', 'home.js', 'home.css', 'data.js', 'your-data/', 'xmas.js', 'xmas.css', 'lib/leaflet.js', 'lib/leaflet.css', 'lib/topojson-client.min.js', 'lib/countries-110m.json', 'fonts/rubik.woff2', 'fonts/rubik-ext.woff2', 'fonts/icons.woff2', 'fonts/jetbrains-mono.woff2', 'fonts/jetbrains-mono-ext.woff2', 'fonts/jost-500.woff2', 'fonts/jost-600.woff2', 'fonts/roboto-mono-500.woff2', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png',
  'music-player/', 'dashboard/', 'world-watch/', 'armor-sim/', 'armor-sim/engine.js', 'armor-sim/ballistics.js', 'armor-sim/vehicles.js', 'armor-sim/sandbox.js', 'typing-test/', 'tier-list/', 'spin-wheel/',
  'games/', 'games/shared.css', 'games/shared.js', 'games/goals.js', 'games/trophies/', 'games/pieces.js', 'games/block-pop/', 'games/merge-drop/', 'games/word-hunt/', 'games/word-hunt/words.js',
  'games/night-swarm/', 'games/sky-hop/', 'games/snake/', 'games/2048/', 'games/reaction-lab/', 'games/chess/', 'games/chess/engine.js', 'games/chess/puzzles.js', 'games/modified-chess/', 'games/modified-chess/rules.js', 'games/modified-chess/troops.js', 'games/modified-chess/game.js',
  'study/', 'study/brain.js', 'study/practice.js', 'study/study.js', 'browser/', 'browser/browser.js', 'browser/baremux/index.js', 'search/', 'search/engine.js', 'search/seek.js',
  'nuke-sim/', 'nuke-sim/data/cities.js', 'nuke-sim/data/targets.js', 'nuke-sim/content.js', 'nuke-sim/effects.js', 'nuke-sim/scenarios.js',
  'nuke-sim/maplayer.js', 'nuke-sim/render.js', 'nuke-sim/camera.js', 'nuke-sim/custom.js', 'nuke-sim/sandbox.js', 'nuke-sim/app.js'];
// Pictures, icons, fonts and libraries hardly ever change: the saved copy shows right away, and a new one is fetched for next time
const KEEP = /\/(icons|previews|fonts|lib|screenshots)\//;
// ✏️ EDIT: how long to wait for a slow connection before a page opens from its saved copy (in milliseconds)
const PATIENCE = 4000;
let slowUntil = 0;   // (after one page had to wait that long, the rest of it comes from the saved copies straight away)
// Libraries and fonts from these sites never change for a given address, so a saved copy is fine
const CDN = /^https:\/\/(cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com|cdnjs\.cloudflare\.com)\//;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll([...PAGES, ...ICONS, ...PICTURES].map(p => new Request(p, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => /^(mishmash|mikaeel-site)-/.test(k) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Clicking a notification (the Dashboard's focus timer) brings its page back
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(all => { const c = all.find(x => x.url.includes('/dashboard/')) || all[0]; return c ? c.focus() : self.clients.openWindow('dashboard/'); }));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (!url.pathname.startsWith(new URL('./', location).pathname)) return;
    if (url.pathname.startsWith(new URL('browser/go/', location).pathname)) return;   // pages opened in the Browser: its own proxy worker handles those
    e.respondWith(ownFile(e, req, url.origin + url.pathname));   // (saved without the ?… part, so a link with a challenge in it is still the same page)
  } else if (CDN.test(req.url)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    })));
  }
  // anything else (news, weather, map tiles…) goes straight to the internet
});

// Pages and code: the internet first, so updates show right away. No internet, or a very slow one? Then the saved copy.
async function ownFile(e, req, key) {
  const cache = await caches.open(CACHE), saved = await cache.match(key, { ignoreVary: true });
  const load = fetch(req).then(res => {
    if (res.status === 200) e.waitUntil(cache.put(key, res.clone()).catch(() => {}));
    if (saved && res.status >= 500) throw new Error('the server has a problem');   // (then the saved copy is better)
    return res;
  });
  e.waitUntil(load.catch(() => {}));
  if (saved && (KEEP.test(key) || Date.now() < slowUntil)) return saved;
  try {
    return await (saved ? Promise.race([load, new Promise((ok, no) => setTimeout(no, PATIENCE))]) : load);
  } catch (err) {
    if (saved) { slowUntil = Date.now() + 10000; return saved; }
    return (req.mode === 'navigate' && await cache.match('404.html')) || Response.error();
  }
}
