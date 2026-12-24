// Shared by every page: quick-jump search (Ctrl+K or /), offline support, and the app shell when the site is installed as an app
// (a home button on every page, recently opened apps, calm mode and an offline notice). Settings come from the home screen's ⚙️ Customize.
(function () {
  'use strict';
  const ROOT = new URL('./', document.currentScript.src).href;   // the site's home folder, wherever this page is

  // ✏️ EDIT: every page you can jump to: [emoji, name, address, search words, kind ('app' or 'game'; 'home' = not an app), icon color, a line about it]
  const PAGES = [
    ['🏠', 'Home', '', 'start main about projects', 'home', '#5b5bd6', 'Back to the start'],
    ['🎵', 'Music Player', 'music-player/', 'songs audio play skins stickers', 'app', '#e0457b', 'Your songs, with skins, visualizers and stickers'],
    ['📊', 'Dashboard', 'dashboard/', 'clock weather todo notes timer countdown', 'app', '#3b82f6', 'Clock, weather, to-dos, notes and a focus timer'],
    ['📚', 'Study Buddy', 'study/', 'study learn flashcards quiz notes homework revise revision school test exam math maths history science geography practice research wikipedia', 'app', '#c026d3', 'Type any topic: notes, flashcards, a quiz and more'],
    ['🌐', 'Browser', 'browser/', 'web browser internet proxy surf tabs bookmarks history search websites sites', 'app', '#0284c7', 'Browse the web through a proxy, with tabs and bookmarks'],
    ['🔎', 'Seek', 'search/', 'search engine find look up web results images pictures videos news google duckduckgo bing define calculator', 'app', '#2563eb', 'Mikaeel\'s own search engine: web, images, videos and news'],
    ['☢️', 'Nuke Sim', 'nuke-sim/', 'nuclear war simulation missile icbm nuke bomb blast map world fallout nukemap simulator', 'app', '#b91c1c', 'A nuclear war simulation on a world map'],
    ['🛰️', 'World Watch', 'world-watch/', 'map news war conflicts earthquakes space live tv', 'app', '#0e9f9e', 'A live world map: news, earthquakes, storms, the space station'],
    ['🛡️', 'Tank Armor Sim', 'armor-sim/', 'tank shell armor penetration ricochet heat sim sandbox physics particles vehicle builder destruction turret rocket missile rpg motor tail fins projectile maker make your own shell custom aim-9 sidewinder amraam air-to-air fighter jet challenges volley burst formulas ballistic limit plutonium dart cannonball musket pykrete tiger panther maus t-34 sherman kv-1 churchill pershing leopard abrams t-90 bmp merkava armata t-14 bob semple', 'app', '#64748b', 'Fire shells at armor and at tanks made of particles'],
    ['🎮', 'Games Arcade', 'games/', 'all games play', 'app', '#8b5cf6', 'All the games in one place'],
    ['🏅', 'Trophies', 'games/trophies/', 'achievements goals streak stats scores best progress', 'app', '#d4a017', 'Your trophies, daily goals and best scores'],
    ['🧩', 'Block Pop', 'games/block-pop/', 'puzzle blocks', 'game', '#06b6d4', 'Fit the blocks, clear the lines'],
    ['🪐', 'Merge Drop', 'games/merge-drop/', 'planets merge puzzle', 'game', '#6366f1', 'Drop and merge the planets'],
    ['🔤', 'Word Hunt', 'games/word-hunt/', 'word daily guess', 'game', '#65a30d', 'Guess the word of the day'],
    ['🌙', 'Night Swarm', 'games/night-swarm/', 'survive action', 'game', '#4338ca', 'Survive the swarm for as long as you can'],
    ['🎈', 'Sky Hop', 'games/sky-hop/', 'tap fly arcade', 'game', '#0ea5e9', 'Tap to fly through the gaps'],
    ['🐍', 'Snake', 'games/snake/', 'classic arcade', 'game', '#16a34a', 'The classic: eat and grow'],
    ['🔢', '2048', 'games/2048/', 'tiles numbers puzzle', 'game', '#ca8a04', 'Slide the tiles to make 2048'],
    ['⚡', 'Reaction Lab', 'games/reaction-lab/', 'reaction time aim memory', 'game', '#ea580c', 'Test your reactions, aim and memory'],
    ['♟️', 'Chess', 'games/chess/', 'board strategy analysis puzzle puzzles checkmate mate pgn fen', 'game', '#78716c', 'Play the computer or a friend'],
    ['⚔️', 'Modified Chess', 'games/modified-chess/', 'chess vs tanks aircraft planes helicopter drones bomber kaiju monster boss artillery howitzer sniper mortar night raid special forces dark engineers mines minefield trenches barbed wire flamethrower ww1 drones swarm jammer electronic warfare paratroopers airborne parachute mountains alpine avalanche snow rocks gas hazmat cbrn chemical navy ships battleship submarine carrier beach landing marines air defense missiles radar helicopters guerrillas jungle tunnels ambush spies double agents swarm bugs aliens infection robots ai core laser ufo saucer tripod castling castle en passant promotion check war army battle strategy shoot military modes', 'game', '#6e2229', 'Chess in 19 battle modes: tanks, aircraft, a Kaiju, the navy, spies, robots, aliens and more'],
    ['⌨️', 'Typing Test', 'typing-test/', 'type typing wpm speed keyboard', 'app', '#d97706', 'How fast can you type?'],
    ['🏆', 'Tier List Maker', 'tier-list/', 'rank s tier', 'app', '#dc2626', 'Rank anything from S to F'],
    ['🎡', 'Spin the Wheel', 'spin-wheel/', 'random picker decide', 'app', '#22a35a', 'Can\'t decide? Let the wheel pick'],
    ['🔐', 'Your data', 'your-data/', 'privacy private backup back up restore export delete remove erase clear my data saved storage tracking cookies account', 'home', '#5b5bd6', 'What\'s saved here: back it up or delete it'],
  ];

  // ---------- Settings (changed on the home screen: ⚙️ Customize) ----------
  const DEFAULTS = {
    view: 'auto',            // home page: 'auto' (the app home screen when installed), 'app' or 'site'
    accent: '',              // your own accent color ('' = the usual purple)
    wall: 'aurora', dim: 35, // home screen background: 'aurora', 'gradient', 'dots', 'plain' or 'photo' (dim: how much darker your photo is made, %)
    font: 'grotesk', text: 100,
    icon: 'm', shape: 'rounded', labels: true, layout: 'grid', group: true,
    name: '', clock: true, greeting: true, search: true, cont: true, recent: true, dock: true, hour: 'auto', seconds: false,
    start: '',               // the app that opens when you launch the installed app ('' = the home screen)
    homeBtn: 'auto', corner: 'bl',   // the 🏠 button on other pages: 'auto' (only in the app), 'always' or 'never', and which corner
    calm: false,             // turn off animations on every page
    xmas: 'auto',            // the Christmas theme: 'auto' (on in December), 'on' or 'off'
  };
  function settings() {
    let s = null; try { s = JSON.parse(localStorage.getItem('app-settings')); } catch (e) {}
    return Object.assign({}, DEFAULTS, s && typeof s === 'object' ? s : {});
  }
  function saveSettings(s) { try { localStorage.setItem('app-settings', JSON.stringify(s)); } catch (e) {} }

  // Running as the installed app? (launching it opens ?source=app, remembered for the rest of the visit)
  const standalone = () => matchMedia('(display-mode: standalone), (display-mode: minimal-ui), (display-mode: fullscreen)').matches || navigator.standalone === true;
  try { if (/[?&]source=app\b/.test(location.search)) sessionStorage.setItem('in-app', '1'); } catch (e) {}
  const inApp = () => { if (standalone()) return true; try { return sessionStorage.getItem('in-app') === '1'; } catch (e) { return false; } };

  const here = () => { const p = location.href.split(/[?#]/)[0].replace(/index\.html$/, ''); return PAGES.find(x => ROOT + x[2] === p); };

  // ---------- Offline support (only on the real website, not when opened as a file) ----------
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    addEventListener('load', () => navigator.serviceWorker.register(ROOT + 'sw.js').catch(() => {}));
  }

  // ---------- Recently opened (for the home screen) ----------
  function recent() { try { const r = JSON.parse(localStorage.getItem('site-recent')); return Array.isArray(r) ? r : []; } catch (e) { return []; } }
  (function remember() {
    const p = here(); if (!p || !p[2]) return;
    const list = [{ p: p[2], t: Date.now() }, ...recent().filter(r => r && r.p !== p[2])].slice(0, 12);
    try { localStorage.setItem('site-recent', JSON.stringify(list)); } catch (e) {}
    try {   // every page you've ever opened (for the Explorer trophy)
      let v = JSON.parse(localStorage.getItem('site-visited')); if (!Array.isArray(v)) v = [];
      if (!v.includes(p[2])) localStorage.setItem('site-visited', JSON.stringify([...v, p[2]]));
    } catch (e) { try { localStorage.setItem('site-visited', JSON.stringify([p[2]])); } catch (er) {} }
  })();

  // ---------- The app shell ----------
  const css = document.createElement('style');
  css.textContent = `
    .site-home { position: fixed; z-index: 99990; width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; font-size: 20px; line-height: 1;
      text-decoration: none; background: rgba(18,22,34,.6); border: 1px solid rgba(255,255,255,.2); box-shadow: 0 6px 18px rgba(0,0,0,.3);
      -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); opacity: .8; transition: opacity .15s, transform .15s; -webkit-tap-highlight-color: transparent;
      -webkit-touch-callout: none; user-select: none; -webkit-user-select: none; }
    .site-home:hover, .site-home:focus-visible { opacity: 1; transform: scale(1.06); text-decoration: none; }
    .site-home:focus-visible { outline: 2px solid var(--site-accent, #8b8bf5); outline-offset: 2px; }
    .site-home.tl, .site-home.tr { top: calc(10px + env(safe-area-inset-top, 0px)); }
    .site-home.bl, .site-home.br { bottom: calc(12px + env(safe-area-inset-bottom, 0px)); }
    .site-home.tl, .site-home.bl { left: calc(10px + env(safe-area-inset-left, 0px)); }
    .site-home.tr, .site-home.br { right: calc(10px + env(safe-area-inset-right, 0px)); }
    .site-toast { position: fixed; left: 50%; bottom: calc(18px + env(safe-area-inset-bottom, 0px)); transform: translate(-50%, 20px); z-index: 99995; max-width: calc(100% - 32px);
      background: #151a26; color: #eef1f7; border: 1px solid #2c3550; border-radius: 999px; padding: 9px 16px; font: 14px/1.35 system-ui, sans-serif;
      box-shadow: 0 10px 30px rgba(0,0,0,.35); opacity: 0; pointer-events: none; transition: opacity .2s, transform .2s; }
    .site-toast.show { opacity: 1; transform: translate(-50%, 0); }
    .site-toast.has-btn.show { pointer-events: auto; } .site-toast.has-btn { display: flex; align-items: center; gap: 12px; padding: 7px 8px 7px 18px; width: max-content; }
    .site-toast button { border: 0; border-radius: 999px; padding: 7px 14px; background: #eef1f7; color: #151a26; font: 600 14px/1.3 system-ui, sans-serif; cursor: pointer; white-space: nowrap; }
    .site-toast button:hover { background: #fff; } .site-toast button:focus-visible { outline: 2px solid #8b8bf5; outline-offset: 2px; }`;
  document.head.appendChild(css);
  function applyCalm(on) {   // calm mode: no animations or smooth scrolling on any page
    let st = document.getElementById('site-calm');
    if (on && !st) { st = document.createElement('style'); st.id = 'site-calm'; st.textContent = '*, *::before, *::after { animation-duration: .001ms !important; animation-iteration-count: 1 !important; transition-duration: .001ms !important; scroll-behavior: auto !important; }'; document.head.appendChild(st); }
    if (!on && st) st.remove();
  }
  // The Christmas theme (xmas.js and xmas.css, only loaded while it's on). Pages about war stay as they are, and so does the Browser.
  const XMAS_SNOW = ['', 'games/', 'dashboard/', 'music-player/', 'study/', 'tier-list/', 'spin-wheel/'], XMAS_NEVER = ['nuke-sim/', 'world-watch/', 'armor-sim/', 'browser/'];
  function christmas(s = settings()) {
    const d = document.documentElement, p = here(), page = !p ? 'snow' : XMAS_NEVER.includes(p[2]) ? '' : XMAS_SNOW.includes(p[2]) ? 'snow' : 'still';   // still: snow lies on the boxes, but nothing moves
    const season = s.xmas === 'on' || new Date().getMonth() === 11;   // (month 11 is December)
    const mode = !page ? '' : season && s.xmas !== 'off' ? page : page === 'snow' && (season || d.dataset.xmas) ? 'off' : '';   // off: only the ❄ button, to turn it back on
    if (mode) d.dataset.xmas = mode; else delete d.dataset.xmas;
    if (window.Xmas) { Xmas.update(); return; }
    if (!mode || document.getElementById('xmas-js')) return;
    const j = document.createElement('script'); j.id = 'xmas-js'; j.src = ROOT + 'xmas.js';
    if (document.querySelector('link[href$="xmas.css"]')) { document.head.appendChild(j); return; }
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = ROOT + 'xmas.css'; l.onload = () => document.head.appendChild(j);   // (the look first, then the snow)
    document.head.appendChild(l);
  }
  let toastEl = null, toastT = 0;
  function toast(msg, ms = 3200, button = null) {   // a short message at the bottom; button: { label, run }
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'site-toast'; toastEl.setAttribute('role', 'status'); }
    const box = document.querySelector('dialog[open]') || document.body;   // (an open dialog covers everything outside it)
    if (toastEl.parentNode !== box) box.appendChild(toastEl);
    if (box !== document.body) box.addEventListener('close', () => { if (toastEl.parentNode === box) document.body.appendChild(toastEl); }, { once: true });   // (and stays when that dialog closes)
    const hide = () => { toastEl.classList.remove('show'); clearTimeout(toastT); };
    toastEl.textContent = msg; toastEl.classList.toggle('has-btn', !!button);
    if (button) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = button.label;
      b.addEventListener('click', () => { hide(); button.run(); });
      toastEl.appendChild(b);
    }
    requestAnimationFrame(() => toastEl.classList.add('show'));
    clearTimeout(toastT); toastT = setTimeout(hide, ms);
    toastEl.onpointerenter = () => clearTimeout(toastT); toastEl.onpointerleave = () => { toastT = setTimeout(hide, 2000); };
  }
  // "Deleted … · Undo": every tool on the site uses this one after removing something
  const undo = (msg, run) => toast(msg, 8000, { label: '↶ Undo', run });
  let homeEl = null;
  function homeButton(s = settings()) {   // a way home from every other page (the installed app has no address bar or back button on some phones)
    const show = here() !== PAGES[0] && (s.homeBtn === 'always' || (s.homeBtn === 'auto' && inApp()));
    if (!show) { if (homeEl) { homeEl.remove(); homeEl = null; } return; }
    if (!homeEl) {
      homeEl = document.createElement('a'); homeEl.href = ROOT; homeEl.textContent = '🏠'; homeEl.title = 'Home (hold it to jump anywhere)'; homeEl.setAttribute('aria-label', 'Home');
      let hold = 0, held = false;
      homeEl.addEventListener('pointerdown', () => { held = false; hold = setTimeout(() => { held = true; open(); }, 550); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => homeEl.addEventListener(t, () => clearTimeout(hold)));
      homeEl.addEventListener('click', e => { if (held) e.preventDefault(); });
      homeEl.addEventListener('contextmenu', e => e.preventDefault());
      document.body.appendChild(homeEl);
    }
    homeEl.className = 'site-home ' + (['tl', 'tr', 'bl', 'br'].includes(s.corner) ? s.corner : 'bl');
    if (s.accent) homeEl.style.setProperty('--site-accent', s.accent);
  }
  (function shell() {
    const s = settings();
    applyCalm(s.calm);
    const go = () => { homeButton(s); christmas(s); };
    if (document.body) go(); else addEventListener('DOMContentLoaded', go);
    if (inApp()) {
      addEventListener('offline', () => toast('📴 You\'re offline. Saved pages and games still work.'));
      addEventListener('online', () => toast('✅ Back online'));
    }
  })();

  // ---------- Search (Ctrl+K or /): every page, a few quick actions, sums, and a way on when it's none of those ----------
  let box = null, list = null, input = null, sel = 0, shown = [], opener = null;
  const darkNow = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; };
  const GAMES = PAGES.filter(p => p[4] === 'game');
  // ✏️ EDIT: things you can do from the search box: [emoji, name, search words, a line about it, what it does]
  const ACTIONS = [
    ['🎲', 'Play a random game', 'surprise random any game bored something fun', 'Something different every time', () => { location.href = ROOT + GAMES[Math.floor(Math.random() * GAMES.length)][2]; }],
    ['🌗', 'Switch light or dark', 'theme dark mode light mode night colors', 'For the whole site', () => {
      try { localStorage.setItem('theme', darkNow() ? 'light' : 'dark'); } catch (e) {}
      location.reload(); }],
    ['🧘', 'Calm mode on or off', 'calm animations motion still reduce snow', 'Turns off animations on every page', () => {
      const s = settings(); s.calm = !s.calm; saveSettings(s); applyCalm(s.calm); christmas(s); dispatchEvent(new Event('site-settings')); toast(s.calm ? '🧘 Calm mode is on' : 'Calm mode is off'); close(); }],
    ['🎄', 'Christmas theme on or off', 'christmas xmas snow snowflakes festive holiday winter', 'For the whole site', () => {
      const s = settings(), on = s.xmas === 'on' || (s.xmas === 'auto' && new Date().getMonth() === 11); s.xmas = on ? 'off' : 'on';
      saveSettings(s); christmas(s); dispatchEvent(new Event('site-settings')); toast(on ? 'Christmas theme is off' : '🎄 Christmas theme is on'); close(); }],
    ['🎨', 'Customize the home screen', 'customize settings accent color colour font wallpaper background name icons options preferences', 'Colors, font, background and more', () => { close(); location.href = ROOT + '#customize'; }],
  ];
  // A little calculator: + - * / ^ % and brackets. Gives null when it isn't a sum.
  function sum(text) {
    const s = text.replace(/\s+/g, '').replace(/[×x]/g, '*').replace(/÷/g, '/').replace(/,/g, '').replace(/=$/, '');
    if (!/^[\d.+\-*/^%()]+$/.test(s) || !/\d[+\-*/^%]/.test(s)) return null;
    let i = 0;
    const atom = () => {
      if (s[i] === '-') { i++; return -power(); }
      if (s[i] === '(') { i++; const v = plus(); if (s[i++] !== ')') throw 0; return v; }
      const m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i)); if (!m) throw 0;
      i += m[0].length; let v = +m[0]; if (s[i] === '%' && !/[\d(.]/.test(s[i + 1] || '')) { i++; v /= 100; } return v;
    };
    const power = () => { const v = atom(); if (s[i] === '^') { i++; return v ** power(); } return v; };
    const times = () => { let v = power(); while (/[*/%]/.test(s[i] || '')) { const o = s[i++], w = power(); v = o === '*' ? v * w : o === '/' ? v / w : v % w; } return v; };
    const plus = () => { let v = times(); while (/[+-]/.test(s[i] || '')) { const o = s[i++], w = times(); v = o === '+' ? v + w : v - w; } return v; };
    try { const v = plus(); return i === s.length && Number.isFinite(v) ? +v.toPrecision(12) : null; } catch (e) { return null; }
  }
  const SMALL = new Set('a an the for my me to of and or in on i want need some with how do does is it please go open find play'.split(' '));
  function find(text) {
    const q = text.trim().toLowerCase(), cur = here();
    const page = p => ({ e: p[0], label: p[1], note: p === cur ? 'you are here' : p[4] === 'game' ? 'game' : '', href: ROOT + p[2] });
    if (!q) return PAGES.map(page);
    const out = [], total = sum(q);
    if (total !== null) out.push({ e: '🧮', label: total.toLocaleString('en', { maximumFractionDigits: 10 }), note: 'copy the answer', run: () => { const t = String(total); navigator.clipboard ? navigator.clipboard.writeText(t).then(() => toast('Copied ' + t), () => toast(t)) : toast(t); close(); } });
    const all = q.split(/[^\p{L}\p{N}+#]+/u).filter(Boolean), words = all.filter(w => !SMALL.has(w)); if (!words.length) words.push(...all);
    // every word has to match: a name counts most, then the start of a search word, then anywhere (long words only)
    const score = (name, more) => {
      const n = name.toLowerCase(), m = (' ' + more.toLowerCase()); let t = 0;
      for (const w of words) { const v = n.startsWith(w) ? 6 : (' ' + n).includes(' ' + w) ? 5 : m.includes(' ' + w) ? 3 : w.length > 2 && n.includes(w) ? 2 : w.length > 3 && m.includes(w) ? 1 : 0; if (!v) return 0; t += v; }
      return t + (n === q ? 10 : 0);
    };
    const hits = [...PAGES.map(p => [score(p[1], p[3] + ' ' + p[6]), page(p)]), ...ACTIONS.map(a => [score(a[1], a[2]), { e: a[0], label: a[1], note: a[3], run: a[4] }])].filter(x => x[0]).sort((x, y) => y[0] - x[0]);
    out.push(...hits.map(x => x[1]));
    if (q.length > 1 && total === null) {
      const t = text.trim();
      out.push({ e: '📚', label: `Study “${t}”`, note: 'notes, flashcards, quiz', href: `${ROOT}study/?topic=${encodeURIComponent(t)}` }, { e: '🔎', label: `Search the web for “${t}”`, note: 'Seek', href: `${ROOT}search/?q=${encodeURIComponent(t)}` });
    }
    return out;
  }
  function build() {
    const st = document.createElement('style');
    st.textContent = `
      .sj-back { position: fixed; inset: 0; z-index: 99999; background: rgba(5,8,15,.5); -webkit-backdrop-filter: blur(3px); backdrop-filter: blur(3px); display: none; align-items: flex-start; justify-content: center; padding: 12vh 16px 16px;
        --b: #ffffff; --t: #16161a; --m: #5c5c66; --l: #e4e4df; --h: #ececfb; }
      .sj-back.dark { --b: #1a1a1f; --t: #ededf0; --m: #a0a0ab; --l: #2f2f38; --h: #2a2a45; }
      .sj-back.open { display: flex; }
      .sj { width: min(560px, 100%); background: var(--b); color: var(--t); border: 1px solid var(--l); border-radius: 18px; box-shadow: 0 24px 60px rgba(0,0,0,.4); overflow: hidden; font: 15px/1.4 "Space Grotesk", system-ui, sans-serif; text-align: left; }
      .sj input { width: 100%; box-sizing: border-box; margin: 0; padding: 17px 20px; border: none; border-radius: 0; border-bottom: 1px solid var(--l); background: transparent; color: inherit; font: inherit; font-size: 18px; outline: none; box-shadow: none; }
      .sj input::placeholder { color: var(--m); }
      .sj ul { list-style: none; margin: 0; padding: 8px; max-height: min(54vh, 440px); overflow: auto; overscroll-behavior: contain; }
      .sj li { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 11px; cursor: pointer; }
      .sj li[aria-selected="true"] { background: var(--h); }
      .sj li .e { font-size: 20px; width: 26px; flex: none; text-align: center; }
      .sj li b { font-weight: 500; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .sj li small { margin-left: auto; color: var(--m); font-size: 13px; flex: none; }
      .sj .sj-foot { padding: 9px 16px; border-top: 1px solid var(--l); color: var(--m); font-size: 13px; }
      .sj kbd { border: 1px solid var(--l); border-radius: 5px; padding: 0 5px; font: 11px ui-monospace, monospace; background: transparent; color: inherit; }
      @media (max-width: 520px) { .sj-back { padding: 10px; } .sj li small { display: none; } .sj .sj-foot { display: none; } }`;
    document.head.appendChild(st);
    box = document.createElement('div');
    box.className = 'sj-back';
    box.innerHTML = '<div class="sj" role="dialog" aria-modal="true" aria-label="Search the site"><input type="text" role="combobox" aria-expanded="true" aria-controls="sj-list" aria-autocomplete="list" placeholder="Search, or type a sum like 12*7" aria-label="Search the site" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"><ul role="listbox" id="sj-list" aria-label="Results"></ul><div class="sj-foot"><kbd>↑</kbd> <kbd>↓</kbd> to pick · <kbd>Enter</kbd> to go · <kbd>Esc</kbd> to close</div></div>';
    document.body.appendChild(box);
    list = box.querySelector('ul'); input = box.querySelector('input');
    input.addEventListener('input', () => { sel = 0; render(); });
    input.addEventListener('keydown', e => {
      e.stopPropagation();   // (games listen for keys too)
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % Math.max(shown.length, 1); mark(); }
      else if (e.key === 'Enter') { e.preventDefault(); pick(sel); }
      else if (e.key === 'Escape' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) { e.preventDefault(); close(); }
      else if (e.key === 'Tab') e.preventDefault();   // (this box is the only thing to use while it's open)
    });
    list.addEventListener('click', e => { const li = e.target.closest('li'); if (li) pick(+li.dataset.i, e.ctrlKey || e.metaKey); });
    list.addEventListener('pointermove', e => { const li = e.target.closest('li'); if (li && +li.dataset.i !== sel) { sel = +li.dataset.i; mark(true); } });
    box.addEventListener('pointerdown', e => { if (e.target === box) { e.preventDefault(); close(); } });
  }
  function pick(i, newTab) {
    const x = shown[i]; if (!x) return;
    if (x.run) x.run(); else if (newTab) window.open(x.href, '_blank', 'noopener'); else { close(); location.href = x.href; }
  }
  function mark(quiet) {
    [...list.children].forEach((li, i) => { li.setAttribute('aria-selected', i === sel); if (i === sel && !quiet) li.scrollIntoView({ block: 'nearest' }); });
    input.setAttribute('aria-activedescendant', 'sj-' + sel);
  }
  function render() {
    shown = find(input.value);
    list.innerHTML = '';
    shown.forEach((x, i) => {
      const li = document.createElement('li'); li.id = 'sj-' + i; li.dataset.i = i; li.setAttribute('role', 'option');
      const e = document.createElement('span'), b = document.createElement('b'), n = document.createElement('small');
      e.className = 'e'; e.setAttribute('aria-hidden', 'true'); e.textContent = x.e; b.textContent = x.label; n.textContent = x.note || '';
      li.append(e, b, n); list.appendChild(li);
    });
    mark();
  }
  function open() { if (!box) build(); if (box.classList.contains('open')) return; opener = document.activeElement; box.classList.toggle('dark', darkNow()); box.classList.add('open'); input.value = ''; sel = 0; render(); input.focus(); }
  function close() { if (!box || !box.classList.contains('open')) return; box.classList.remove('open'); input.blur(); if (opener && opener.focus) opener.focus({ preventScroll: true }); }
  addEventListener('keydown', e => {
    const a = document.activeElement, typing = !!a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable);
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); open(); }
    else if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && document.body.dataset.noSlash === undefined) { e.preventDefault(); open(); }
  });
  window.SiteJump = { open, close, pages: PAGES, root: ROOT, settings, saveSettings, DEFAULTS, inApp, standalone, recent, toast, undo, applyCalm, homeButton, christmas };
})();
