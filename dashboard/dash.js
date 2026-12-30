// The heart of the dashboard: what's saved, how it looks, the boards with their tiles, and getting the other parts only when somebody needs them.
'use strict';
(function () {
  const $ = id => document.getElementById(id), root = document.documentElement;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const short = t => t.length > 28 ? t.slice(0, 27).trim() + '…' : t;
  const whenLoaded = f => document.readyState === 'complete' ? f() : addEventListener('load', f, { once: true });
  const calm = () => window.GS ? GS.calm() : matchMedia('(prefers-reduced-motion: reduce)').matches;
  const toast = (...a) => whenLoaded(() => SiteJump.toast(...a)), undo = (msg, run) => whenLoaded(() => SiteJump.undo(msg, run));

  // ================= What's saved =================
  // Everything is in this browser under names that start with "dash-". Missing, broken or the wrong kind of thing counts as not saved, so the page never gets stuck on it.
  const fits = (v, d) => v != null && (d == null || (Array.isArray(d) ? Array.isArray(v) : typeof v === typeof d && !Array.isArray(v) && (typeof d !== 'number' || Number.isFinite(v))));
  const cache = new Map(), raw = new Map(), EMPTY = {}, CLEAN = {}, subs = [];
  const read = k => { try { return localStorage.getItem('dash-' + k); } catch (e) { return null; } };
  const newcomer = !['todos', 'notes', 'links', 'countdowns', 'focus-log', 'sessions', 'timer', 'place', 'settings', 'bg-image', 'boards', 'events'].some(k => read(k) != null);
  const data = (k, empty, clean) => { EMPTY[k] = empty; CLEAN[k] = clean; };
  function get(k) {
    if (cache.has(k)) return cache.get(k);
    const text = read(k), d = EMPTY[k]; let v = null; try { v = JSON.parse(text); } catch (e) {}
    if (!fits(v, d)) v = d === undefined ? null : structuredClone(d);
    if (CLEAN[k]) v = CLEAN[k](v);
    raw.set(k, text); cache.set(k, v); return v;
  }
  let full = 0;
  function put(k, v = get(k)) {
    let ok = true; const text = JSON.stringify(v); cache.set(k, v);
    try { localStorage.setItem('dash-' + k, text); raw.set(k, text); } catch (e) { ok = false; if (Date.now() - full > 8000) { full = Date.now(); toast('⚠ Not saved: the storage of this browser is full. A smaller background picture helps.', 7000); } }
    tell(k); return ok;
  }
  // Somebody wants to know when something changes: on('todos events', f)
  const on = (keys, run) => subs.push({ keys: keys.split(' '), run });
  let hold = null;
  function tell(k) {
    if (hold) return void hold.add(k);
    for (const t of live.values()) if (t.api && t.kind.on.includes(k)) t.api.draw(k);
    for (const s of subs) if (s.keys.includes(k)) s.run(k);
  }
  function batch(run) { hold = new Set(); try { run(); } finally { const all = hold; hold = null; all.forEach(tell); } }
  // Several tabs: what you change in one shows up in the others straight away, so they never overwrite each other. Looking at a tab again checks once more (phones put tabs to sleep).
  const busy = () => document.querySelector('.edit, li.drag, .moving');
  let waiting = new Set();
  function renew(k) { if (!cache.has(k)) return; if (busy()) return void waiting.add(k); cache.delete(k); tell(k); }
  addEventListener('storage', e => { if (e.key === null) [...cache.keys()].forEach(renew); else if (e.key.startsWith('dash-')) renew(e.key.slice(5)); });
  function check() { if (document.hidden) return; for (const k of [...cache.keys()]) if (raw.has(k) && raw.get(k) !== read(k)) renew(k); }
  document.addEventListener('visibilitychange', check); addEventListener('pageshow', check);
  document.addEventListener('focusout', () => { if (waiting.size) setTimeout(() => { if (busy()) return; const w = waiting; waiting = new Set(); w.forEach(renew); }, 60); });

  // ================= Other parts, only when they're needed =================
  const parts = {};
  const need = name => parts[name] || (parts[name] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = name + '.js'; s.onload = ok; s.onerror = () => { delete parts[name]; s.remove(); no(new Error(name)); }; document.head.append(s); }));

  // ================= Settings and look =================
  const DEFAULTS = {   // ✏️ EDIT: what somebody new starts with
    name: '', accent: null, font: 'Rubik', bg: 'none', bgDim: 0, cardAlpha: 100, radius: 14, clock24: false, seconds: false, unit: 'c', focusMin: 25, shortMin: 5, longMin: 15, sound: true, notify: false,
    order: ['weather', 'todo', 'focus', 'notes', 'links', 'countdowns', 'quote'], hidden: [], weekStart: 1, remind: 10,
  };
  const FONTS = [['Rubik', 'Usual'], ['Poppins', 'Clean'], ['Comic Neue', 'Comic'], ['Playfair Display', 'Fancy'], ['JetBrains Mono', 'Code'], ['Orbitron', 'Sci-fi']];
  // Rubik and JetBrains Mono come with the site. The other fonts come from Google Fonts, only once you pick one (or open ⚙ Customize to look at them).
  const WEB_FONTS = { 'Poppins': 'Poppins:wght@400;500;700', 'Comic Neue': 'Comic+Neue:wght@400;700', 'Playfair Display': 'Playfair+Display:ital,wght@0,400;0,700;1,700', 'Orbitron': 'Orbitron:wght@500;700;900' };
  function loadFont(name) {
    const q = WEB_FONTS[name]; if (!q || document.querySelector(`link[data-font="${name}"]`)) return;
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.dataset.font = name; l.href = `https://fonts.googleapis.com/css2?family=${q}&display=swap`; document.head.appendChild(l);
  }
  const BACKGROUNDS = {
    none: ['None', ''], sky: ['Living sky', ''], sunset: ['Sunset', 'linear-gradient(135deg,#ff7e5f,#feb47b)'], ocean: ['Ocean', 'linear-gradient(135deg,#2193b0,#6dd5ed)'],
    aurora: ['Aurora', 'linear-gradient(135deg,#00c9a7,#845ec2)'], candy: ['Candy', 'linear-gradient(135deg,#f093fb,#f5576c)'], forest: ['Forest', 'linear-gradient(135deg,#134e5e,#71b280)'], midnight: ['Midnight', 'linear-gradient(135deg,#0f2027,#203a43,#2c5364)'],
    peach: ['Peach', 'linear-gradient(135deg,#ffecd2,#fcb69f)'], galaxy: ['Galaxy', 'radial-gradient(circle at 30% 20%,#5b2a86,transparent 50%),radial-gradient(circle at 80% 70%,#1f4e8c,transparent 50%),#0b0b1a'], image: ['My picture', ''],
  };
  data('settings', {}, saved => {   // your settings, minus anything that isn't the right kind of thing
    const s = structuredClone(DEFAULTS); if (newcomer) s.bg = 'sky';   // (new visitors start with the living sky, everybody else keeps what they had)
    for (const k in s) if (k in saved && (s[k] === null ? saved[k] === null || /^#[\da-f]{6}$/i.test(saved[k]) : fits(saved[k], s[k]))) s[k] = saved[k];
    if (saved.font === 'Space Grotesk' && saved.radius === 18) s.radius = DEFAULTS.radius;   // (the look before December 2026, never changed: use the new corners)
    if (!FONTS.some(f => f[0] === s.font)) s.font = DEFAULTS.font;
    for (const k of ['focusMin', 'shortMin', 'longMin']) if (!(s[k] >= 1 && s[k] <= 600)) s[k] = DEFAULTS[k];
    return s;
  });
  data('bg-image', null); data('place', null); data('weather', null);
  const S = () => get('settings');
  function set(k, v) { S()[k] = v; put('settings'); }

  // Keeps everything readable on a background: picks white or dark words for the top of the page, and stops the cards from getting so see-through that small words in them disappear
  let photoLight = null, solid = 100;   // (how light your own picture is · how solid the cards really are)
  const rgb = hex => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const lumOf = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
  const contrast = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
  function readable() {
    const s = S(), bg = BACKGROUNDS[s.bg] ? s.bg : 'none', css = getComputedStyle(root), dim = 1 - s.bgDim / 100; solid = s.cardAlpha;
    let behind = null;
    if (bg === 'image') { if (photoLight) behind = photoLight; else measurePhoto(); }
    else if (bg === 'sky') behind = window.Sky ? Sky.behind : null;
    else if (bg !== 'none') { const all = BACKGROUNDS[bg][1].match(/#[\da-f]{6}/gi).map(rgb); behind = [0, 1, 2].map(i => all.reduce((s, c) => s + c[i], 0) / all.length); }
    else behind = rgb(css.getPropertyValue('--bg').trim());
    if (behind) {
      behind = behind.map(v => v * (bg === 'none' ? 1 : dim));
      const light = lumOf(behind) > .2, surface = rgb(css.getPropertyValue('--surface').trim()), muted = lumOf(rgb(css.getPropertyValue('--muted').trim()));
      document.body.classList.toggle('on-light', light); document.body.classList.toggle('on-dark', !light);
      while (solid < 100 && contrast(muted, lumOf(surface.map((v, i) => (v * solid + behind[i] * (100 - solid)) / 100))) < 3.6) solid++;
    }
    root.style.setProperty('--card-alpha', solid + '%'); D.solid = solid;
  }
  function measurePhoto() {
    const src = get('bg-image'); if (!src) return;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = 12; const x = c.getContext('2d'); x.drawImage(img, 0, 0, 12, 12);
      const d = x.getImageData(0, 0, 12, 12).data, sum = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) sum[j] += d[i + j];
      photoLight = sum.map(v => v / 144); readable();
    };
    img.src = src;
  }
  function look() {
    // your own color and font for this page go on the body, so without one the page uses the ones picked for the whole site
    const s = S(), css = (k, v) => v ? document.body.style.setProperty(k, v) : document.body.style.removeProperty(k), bg = BACKGROUNDS[s.bg] ? s.bg : 'none';
    Look.paint(s.accent, document.body); loadFont(s.font); css('--font', s.font !== DEFAULTS.font && `"${s.font}"`); root.style.setProperty('--radius', s.radius + 'px');
    if (bg !== 'sky' && window.Sky) Sky.stop();
    if (bg === 'sky') need('sky').then(() => { if (S().bg === 'sky') { $('bg').style.background = ''; Sky.start($('bg')); readable(); } }, () => {});
    else $('bg').style.background = bg === 'image' ? (get('bg-image') ? `center / cover no-repeat url("${get('bg-image')}")` : '') : BACKGROUNDS[bg][1];
    $('bg-dim').style.opacity = bg === 'none' ? 0 : s.bgDim / 100;
    document.body.classList.toggle('has-bg', bg !== 'none'); document.body.classList.toggle('glass', s.cardAlpha < 100);
    readable(); clock();
  }
  on('settings bg-image', k => { if (k === 'bg-image') photoLight = null; look(); });
  document.addEventListener('themechange', () => { if (window.Sky) Sky.draw(); readable(); Look.paint(S().accent, document.body); });

  // ================= Clock & greeting =================
  let shown = '';
  function clock() {
    const s = S(), now = new Date(), h = now.getHours(), at = When.clock(When.mins(now), s.clock24).split(' '), sec = s.seconds ? When.pad(now.getSeconds()) : '', stamp = [at, sec, s.name, root.dataset.xmas, When.key(now)].join();
    if (stamp === shown) return;
    if (shown && shown.slice(-10) !== stamp.slice(-10)) tell('day');   // (midnight: "today" means another day now)
    shown = stamp;
    $('clock').innerHTML = `${at[0]}${sec ? `<span class="sec">${sec}</span>` : ''}${at[1] ? `<span class="ampm">${at[1]}</span>` : ''}`;
    $('date').textContent = now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    const part = root.dataset.xmas === 'snow' ? 'Happy holidays' : h < 5 ? 'Up late' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : h < 22 ? 'Good evening' : 'Good night', g = $('greeting');
    g.textContent = part + (s.name ? ', ' : ''); if (s.name) { const b = document.createElement('b'); b.textContent = s.name; g.append(b); } g.append(' ' + (h < 5 ? '🌙' : h < 12 ? '☀️' : h < 17 ? '🌤️' : h < 22 ? '🌆' : '🌙'));
    tell('minute');
  }

  // ================= Tiles and boards =================
  // file: the script that knows how to draw it · on: the saved things it shows · many: a board can have more than one
  const KINDS = {
    todo: { ic: '✅', name: 'To-do', say: 'Tasks with dates, repeats, lists and small steps', file: 'todo', on: ['todos', 'day'], many: true },
    cal: { ic: '📅', name: 'Calendar', say: 'Your month, week and day, with repeats', file: 'cal', on: ['events', 'todos', 'countdowns', 'school', 'settings', 'day'] },
    plan: { ic: '🕒', name: 'Day plan', say: 'Drag blocks of time onto your day', file: 'cal', on: ['events', 'todos', 'school', 'settings', 'day', 'minute'] },
    weather: { ic: '🌤️', name: 'Weather', say: 'Now and the next 5 days', file: 'tiles', on: ['place', 'weather', 'settings', 'day'] },
    focus: { ic: '⏱️', name: 'Focus timer', say: 'Work a while, then a break', file: 'tiles', on: ['timer', 'focus-log', 'sessions', 'settings', 'day'] },
    notes: { ic: '📝', name: 'Notes', say: 'Write anything, on as many pages as you like', file: 'tiles', on: ['notes', 'pages'], many: true },
    links: { ic: '🔗', name: 'Quick links', say: 'Your favorite sites, one tap away', file: 'tiles', on: ['links'] },
    countdowns: { ic: '⏳', name: 'Countdowns', say: 'Days until something nice', file: 'tiles', on: ['countdowns', 'day'] },
    habits: { ic: '🔥', name: 'Habits', say: 'Streaks that forgive a missed day', file: 'life', on: ['habits', 'day'] },
    goals: { ic: '🎯', name: 'Goals', say: 'Count up to something big', file: 'life', on: ['goals', 'day'] },
    journal: { ic: '📖', name: 'Journal', say: 'Your mood and a few lines a day, with a lock if you like', file: 'life', on: ['journal', 'day'] },
    school: { ic: '🏫', name: 'Timetable', say: 'Your lessons, and what comes next', file: 'school', on: ['school', 'settings', 'day', 'minute'] },
    cards: { ic: '📋', name: 'Task board', say: 'Move tasks from to do to done', file: 'todo', on: ['todos', 'day'] },
    month: { ic: '📊', name: 'Month in numbers', say: 'What you did this month', file: 'life', on: ['todos', 'events', 'habits', 'focus-log', 'focus-by', 'done-log', 'journal', 'day'] },
    quote: { ic: '💡', name: "Today's thought", say: 'A short line to start with', file: 'tiles', on: [] },
  };
  // ✏️ EDIT: the ready-made boards. Each tile is [kind, how many columns wide, how high (0 = as high as it needs)]
  const READY = {
    home: ['🏠', 'Home', 'A bit of everything', ['todo', 'cal', 'weather', 'focus', 'habits', 'links', 'notes', 'countdowns']],
    school: ['🎒', 'School', 'Timetable, homework and tests', ['school', ['todo', 1, 0, { list: '' }], 'cal', 'focus', 'countdowns', 'notes']],
    plan: ['🕒', 'My day', 'Plan today, hour by hour', [['plan', 1, 620], 'todo', 'focus', 'habits', 'journal']],
    project: ['🚀', 'Projects', 'A board with cards, goals and notes', [['cards', 2], 'goals', ['notes', 2, 320], 'month']],
    calm: ['🌿', 'Calm', 'Only a few quiet things', ['journal', 'habits', 'quote', 'weather']],
    empty: ['✨', 'Empty', 'Start from nothing', []],
  };
  const tile = t => { const [k, w = 1, h = 0, o = {}] = [].concat(t); return { id: uid(), k, w, h, o }; };
  const ready = k => ({ id: uid(), ic: READY[k][0], name: READY[k][1], tiles: READY[k][3].map(tile) });
  data('boards', null, v => {
    const list = v && Array.isArray(v.list) ? v.list.filter(b => b && Array.isArray(b.tiles)).map(b => ({
      id: String(b.id || uid()), ic: typeof b.ic === 'string' ? b.ic.slice(0, 4) : '📌', name: typeof b.name === 'string' && b.name.trim() ? b.name.slice(0, 24) : 'Board',
      tiles: b.tiles.filter(t => t && Object.hasOwn(KINDS, t.k)).map(t => ({ id: String(t.id || uid()), k: t.k, w: Math.min(4, Math.max(1, Math.round(t.w) || 1)), h: Math.min(1600, Math.max(0, Math.round(t.h) || 0)), o: t.o && typeof t.o === 'object' && !Array.isArray(t.o) ? t.o : {} })),
    })) : [];
    if (list.length) return { list };
    if (newcomer) return { list: [ready('home')] };
    const s = S(), order = [...new Set([...s.order.filter(k => DEFAULTS.order.includes(k)), ...DEFAULTS.order])];   // somebody who was here before: the same tiles in the same order
    return { list: [{ id: 'first', ic: '🏠', name: 'Home', tiles: order.filter(k => !s.hidden.includes(k)).map(k => ({ ...tile(k), id: 'first-' + k })) }] };
  });
  let cur = null; try { cur = sessionStorage.getItem('dash-board') || JSON.parse(read('board')); } catch (e) {}
  const boards = () => get('boards').list, board = () => boards().find(b => b.id === cur) || boards()[0];
  const live = new Map(), make = {};   // the tiles you see: id → { t, box, api, kind } · make.todo = (box, tile) => ({ draw })
  const GAP = 20, ROW = 4;
  const fit = box => { box.style.gridRowEnd = `span ${Math.ceil((box.offsetHeight + GAP) / ROW)}`; };   // the grid has thin rows and every card takes as many as it needs, so there are no gaps between cards of different heights
  const ro = window.ResizeObserver ? new ResizeObserver(all => all.forEach(x => x.target.isConnected && fit(x.target))) : null;
  const cols = () => getComputedStyle($('grid')).gridTemplateColumns.split(' ').length;
  function size(x) { const w = Math.min(x.t.w, cols()); x.box.style.gridColumn = w > 1 ? `span ${w}` : ''; x.box.style.height = x.t.h ? x.t.h + 'px' : ''; x.box.classList.toggle('fixed', !!x.t.h); x.box.classList.toggle('wide', w > 1); if (ro) fit(x.box); }
  function mount(t) {
    const kind = KINDS[t.k], box = el(`<section class="box" data-widget="${t.k}" data-id="${esc(t.id)}" aria-label="${kind.name}"></section>`), x = { t, box, kind, api: null };
    live.set(t.id, x);
    const go = () => { if (live.get(t.id) !== x) return; box.textContent = ''; x.api = make[t.k](box, t); x.api.draw(); };
    const get = () => { box.innerHTML = `<div class="box-head"><h2>${kind.ic} ${kind.name}</h2></div><p class="empty">Loading…</p>`; need(kind.file).then(go, () => { box.querySelector('.empty').innerHTML = `Couldn't load this part. <button class="link-btn">Try again</button>`; box.querySelector('button').onclick = get; }); };
    if (make[t.k]) go(); else get();
    return x;
  }
  function draw() {   // makes the page show the board that's chosen: keeps the tiles that are there already
    const b = board(), grid = $('grid'), ids = new Set(b.tiles.map(t => t.id)); cur = b.id;
    for (const [id, x] of live) if (!ids.has(id)) { if (x.api && x.api.stop) x.api.stop(); if (ro) ro.unobserve(x.box); x.box.remove(); live.delete(id); }
    let at = grid.firstElementChild;
    for (const t of b.tiles) {
      const old = live.get(t.id), x = old || mount(t); x.t = t; if (old && x.api && x.api.tile) x.api.tile(t);
      if (x.box === at) at = at.nextElementSibling; else grid.insertBefore(x.box, at);
      size(x); if (!old && ro) ro.observe(x.box);
    }
    grid.classList.toggle('none', !b.tiles.length); if (!b.tiles.length && !grid.querySelector('.none-yet')) { const p = el('<p class="none-yet">This board is empty. <button class="btn primary">➕ Add tiles</button></p>'); p.querySelector('button').onclick = () => open('arrange', a => a.pick()); grid.append(p); } else if (b.tiles.length) grid.querySelectorAll('.none-yet').forEach(p => p.remove());
    bar();
  }
  function bar() {
    const l = boards();
    $('tabs').innerHTML = l.map(b => `<button type="button" data-b="${esc(b.id)}" class="${b.id === cur ? 'on' : ''}" ${b.id === cur ? 'aria-current="true"' : ''}>${esc(b.ic)} ${esc(b.name)}</button>`).join('') + '<button type="button" class="plus" aria-label="New board" title="New board">➕</button>';
  }
  function go(id) { cur = id; try { sessionStorage.setItem('dash-board', id); if (read('boards')) localStorage.setItem('dash-board', JSON.stringify(id)); } catch (e) {} draw(); }
  const open = (part, run) => need(part).then(() => run(D[part]), () => toast("Couldn't load this part. Check your internet and try again."));
  function saveBoards() { put('boards'); }
  on('boards', () => draw());
  let width = 0; addEventListener('resize', () => { const n = cols(); if (n !== width) { width = n; live.forEach(size); } });

  // A small menu that opens under a button: [{ ic, name, run, on }]
  function pop(anchor, items) {
    document.querySelectorAll('.pop').forEach(p => p.remove());
    const p = el('<div class="pop" role="menu"></div>'), close = back => { p.remove(); document.removeEventListener('pointerdown', out, true); removeEventListener('scroll', gone, true); if (back) anchor.focus(); }, out = e => { if (!p.contains(e.target)) close(); }, gone = e => { if (!p.contains(e.target)) close(); };
    for (const i of items) if (i) { const b = el(`<button type="button" role="menuitem"></button>`); b.textContent = `${i.ic || ''} ${i.name}`.trim(); if (i.on) b.className = 'on'; b.onclick = () => { close(true); i.run(); }; p.append(b); }
    (anchor.closest('dialog') || document.body).append(p);
    const a = anchor.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
    p.style.left = Math.max(8, Math.min(innerWidth - w - 8, a.right - w)) + 'px'; p.style.top = (a.bottom + h + 8 > innerHeight && a.top > h + 8 ? a.top - h - 6 : Math.min(a.bottom + 6, innerHeight - h - 8)) + 'px';
    p.onkeydown = e => { const all = [...p.children], i = all.indexOf(document.activeElement); if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); close(true); } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); all[(i + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length].focus(); } };
    p.firstElementChild.focus(); setTimeout(() => { document.addEventListener('pointerdown', out, true); addEventListener('scroll', gone, true); }, 0);
  }
  // A window on top of the page
  function dialog(title, html, cls = '') {
    const d = el(`<dialog class="${cls}" aria-label="${esc(title)}"><div class="dlg-head"><h2>${esc(title)}</h2><button type="button" class="icon-btn" aria-label="Close">✕</button></div><div class="dlg-body">${html}</div></dialog>`);
    d.querySelector('.icon-btn').onclick = () => d.close(); d.addEventListener('click', e => { if (e.target === d) d.close(); }); d.addEventListener('close', () => d.remove());
    document.body.append(d); d.showModal(); return d;
  }

  // Some phones swallow the first tap after a drag. Then the button is pressed from here.
  let dragEnd = 0; const dragged = () => { dragEnd = Date.now(); };
  document.addEventListener('pointerup', e => {
    if (e.pointerType !== 'touch' || Date.now() - dragEnd > 2000) return; const b = e.target.closest('button'); if (!b) return;
    let got = false; const yes = () => { got = true; }; b.addEventListener('click', yes, { once: true }); setTimeout(() => { b.removeEventListener('click', yes); if (!got && b.isConnected) b.click(); }, 130);
  }, true);

  const D = window.Dash = { dragged, $, el, esc, uid, short, get, put, on, tell, batch, data, need, open, S, set, look, readable, solid, FONTS, BACKGROUNDS, DEFAULTS, loadFont, KINDS, READY, ready, tile, make, live, cols, size, fit, boards, board, go, draw, saveBoards, pop, dialog, toast, undo, calm, clock, newcomer, whenLoaded, busy, has: k => read(k) != null };
  D.start = () => {
    width = cols(); if (ro) $('grid').classList.add('packed');
    look(); draw(); setInterval(clock, 1000);
    $('tabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('plus')) open('arrange', a => a.newBoard()); else if (b.dataset.b === cur) open('arrange', a => a.start()); else go(b.dataset.b); };
    $('arrange').onclick = () => open('arrange', a => a.toggle()); $('open-settings').onclick = () => open('custom', c => c.open());
    $('line').addEventListener('focus', () => need('read').then(() => need('line')), { once: true });
    document.addEventListener('keydown', e => {   // on a start page you just start to type
      if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey || ' /?'.includes(e.key) || e.defaultPrevented || document.querySelector('dialog[open], .pop, .arranging') || /^(?:INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(document.activeElement.tagName) || document.activeElement.isContentEditable) return;
      $('line').focus();
    });
    const later = window.requestIdleCallback || (f => setTimeout(f, 400)); whenLoaded(() => later(() => need('bell').catch(() => {})));
  };
})();
