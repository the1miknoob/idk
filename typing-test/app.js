// ⌨ What all parts of the page share: settings, what we know about your keys, your keyboard, sounds, days, and which part is shown
(function () {
  'use strict';
  const E = TypeEngine, L = TypeLayouts, T = TypeTexts, $ = id => document.getElementById(id), S = GS.store;
  const obj = (k, d = {}) => { const x = S.get(k, d); return x && typeof x === 'object' ? x : d; };
  const day = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const TT = window.TT = { $, esc, day, obj, opts: T.options(S.get('typing-opts', {})), model: E.model(S.get('typing-keys', null)), touch: matchMedia('(pointer: coarse)').matches };
  TT.saveOpts = () => S.set('typing-opts', TT.opts);
  TT.seed = () => Math.random().toString(36).slice(2, 9);
  TT.learn = hits => { E.learn(TT.model, hits); S.set('typing-keys', E.tidy(TT.model)); };
  const SOUNDS = ['off', 'soft', 'wood', 'bubble', 'machine']; if (!SOUNDS.includes(TT.opts.sound)) TT.opts.sound = 'off';

  // ---------- Your keyboard: chosen, asked from the browser, or found out while you type ----------
  const kb = obj('typing-board'), seen = {}; let wait = 0; const mine = kb.mine && typeof kb.mine === 'object' ? kb.mine : {};
  TT.auto = kb.auto !== false; TT.board = L.board(L.LAYOUTS[kb.id] ? kb.id : 'qwerty', mine);
  TT.onBoard = [];   // who wants to know when it changes
  TT.setBoard = (id, auto = false) => { TT.auto = auto; if (id !== TT.board.id) for (const c in mine) delete mine[c]; TT.board = L.board(id, mine); S.set('typing-board', { id: TT.board.id, auto, mine }); TT.onBoard.forEach(f => f()); };
  function check() {
    wait = 0; const id = TT.auto ? L.detect(seen, TT.board.id) : TT.board.id, plain = L.board(id).keys; let change = id !== TT.board.id; if (change) for (const c in mine) delete mine[c];
    for (const c in seen) if (plain[c] && plain[c][0] !== seen[c] && !(mine[c] && mine[c][0] === seen[c]) && TT.auto && !/[a-z]/.test(seen[c] + plain[c][0])) { mine[c] = [seen[c], shifted[c] || (seen[c].toUpperCase() !== seen[c] ? seen[c].toUpperCase() : '')]; change = true; }
    if (change) TT.setBoard(id, TT.auto);
  }
  const shifted = {};
  TT.learnKey = e => {   // (only looks; the work comes when the key is on the screen)
    if (!e.code || !e.key || e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey || (e.getModifierState && (e.getModifierState('CapsLock') || e.getModifierState('AltGraph')))) return;
    if (e.shiftKey) { shifted[e.code] = e.key; return; } if (seen[e.code] === e.key) return; seen[e.code] = e.key; if (!wait) wait = setTimeout(check, 400);
  };
  if (navigator.keyboard && navigator.keyboard.getLayoutMap && !TT.touch) navigator.keyboard.getLayoutMap().then(m => { for (const [c, k] of m) if (k.length === 1) seen[c] = k; check(); }, () => {});

  // ---------- Sounds for the keys, made here (off at first) ----------
  // ✏️ EDIT: [note, seconds, shape, how loud, wait, slides to]
  const KEY = { soft: [[1750, .022, 'sine', .035]], wood: [[340, .045, 'triangle', .09, 0, 190]], bubble: [[520, .05, 'sine', .07, 0, 930]], machine: [[2500, .01, 'square', .018], [190, .035, 'triangle', .08, 0, 90]] };
  TT.sound = (kind = 'key') => { const set = KEY[TT.opts.sound]; if (!set) return; const f = kind === 'space' ? .62 : kind === 'bad' ? .42 : .94 + Math.random() * .12; for (const [n, s, w, v, d = 0, to] of set) GS.tone(n * f, s * (kind === 'space' ? 1.5 : 1), w, v, d, to ? to * f : undefined); };

  // ---------- One line for each day you type: [tests, seconds, keys, all speeds added, best, all "keys right" added] ----------
  const okDay = d => Array.isArray(d) && d.length === 6 && d.every(Number.isFinite);
  TT.log = () => { const l = S.get('typing-log', []); return Array.isArray(l) ? l.filter(x => x && Number.isFinite(x.wpm) && Number.isFinite(x.at)) : []; };
  TT.days = () => {
    let d = S.get('typing-days', null); if (d && typeof d === 'object' && !Array.isArray(d)) { for (const k in d) if (!okDay(d[k])) delete d[k]; return d; }
    d = {}; for (const x of TT.log()) { const m = /(time|words)-(\d+)/.exec(x.test || ''), n = m ? +m[2] : 30, secs = m && m[1] === 'words' ? n / Math.max(1, x.wpm) * 60 : n, a = d[day(x.at)] || (d[day(x.at)] = [0, 0, 0, 0, 0, 0]); a[0]++; a[1] += Math.round(secs); a[2] += Math.round(x.wpm * 5 * secs / 60); a[3] += x.wpm; a[4] = Math.max(a[4], x.wpm); a[5] += Number.isFinite(x.acc) ? x.acc : 100; }
    return d;   // (tests from before there were days)
  };
  TT.count = (secs, keys, wpm = null, acc = 0) => { const d = TT.days(), a = d[day()] || (d[day()] = [0, 0, 0, 0, 0, 0]); a[1] += Math.round(secs); a[2] += keys; if (wpm !== null) { a[0]++; a[3] += wpm; a[4] = Math.max(a[4], wpm); a[5] += acc; } S.set('typing-days', d); };
  TT.average = (n = 10) => { const l = TT.log().filter(x => !/numbers|code/.test(x.test || '')).slice(-n); return l.length ? Math.round(l.reduce((s, x) => s + x.wpm, 0) / l.length) : 0; };   // your speed now (0 = we don't know yet)

  // ---------- Sharing: the phone's share menu, or the clipboard ----------
  TT.share = async (text, url) => { const all = `${text}\n${url}`; if (navigator.share && TT.touch) { try { await navigator.share({ text: all }); } catch (e) {} return; } try { await navigator.clipboard.writeText(all); GS.toast('Copied! Paste it anywhere 📋', 2200); } catch (e) { prompt('Copy this:', all); } };
  TT.home = () => location.href.split(/[?#]/)[0];

  // ---------- Which part is shown. The address remembers it, so "back" works ----------
  TT.parts = {}; TT.view = 'test';
  TT.go = to => { const h = to === 'test' ? '' : '#' + to; if (location.hash === h) route(); else if (h) location.hash = h; else { history.pushState(null, '', TT.home()); route(); } };
  function route() {
    const [name, ...rest] = location.hash.slice(1).split('/'), v = ['learn', 'games', 'you'].includes(name) ? name : 'test', was = TT.parts[TT.view];
    if (was && was.hide) was.hide(); document.body.classList.remove('typing', 'kb'); TT.view = v;
    for (const p of ['test', 'learn', 'games', 'you']) $('v-' + p).hidden = p !== v;
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
    if (TT.parts[v]) TT.parts[v].show(rest.map(decodeURIComponent)); fit();
  }
  addEventListener('hashchange', route); addEventListener('popstate', () => { if (!location.hash) route(); });
  $('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { scrollTo(0, 0); TT.go(b.dataset.v); } });
  const GAME = { typefall: 'fall', typerace: 'race', typequest: 'quest' };
  TT.start = () => { const g = GS.dare && GAME[GS.dare.id]; if (g && !location.hash) history.replaceState(null, '', location.href + '#games/' + g); route(); };   // (a challenge from a game opens that game)

  // ---------- A phone with its own keyboard open: only the words stay ----------
  const vv = window.visualViewport; let tall = 0, wide = 0;
  function fit() {
    if (!vv) return; if (Math.abs(innerWidth - wide) > 60) { wide = innerWidth; tall = 0; } tall = Math.max(tall, vv.height, TT.touch ? Math.min(innerHeight, screen.height * .8) : 0);
    const a = document.activeElement, on = !!a && a.classList.contains('keys-in') && !!a.offsetParent && TT.touch && vv.height * vv.scale < tall * .8, st = document.body.style, was = document.body.classList.contains('kb');
    document.body.classList.toggle('kb', on); st.setProperty('--vv', Math.round(vv.height) + 'px'); st.setProperty('--lines', on ? Math.max(1, Math.min(3, Math.floor((vv.height - 62) / 38))) : 3);
    if (on) { scrollTo(0, 0); if (vv.offsetTop > 2) document.querySelector('main').style.transform = `translateY(${vv.offsetTop}px)`; } if (!on || vv.offsetTop <= 2) document.querySelector('main').style.transform = '';
    if (on !== was) { const b = window.TypeBox && TypeBox.current; if (b && b.run) b.layout(); if (TT.onFit) TT.onFit(on); }
  }
  if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); } addEventListener('focusin', () => setTimeout(fit, 60)); addEventListener('focusout', () => setTimeout(fit, 160));
  for (const ev of ['mousemove', 'pointerdown']) addEventListener(ev, () => document.body.classList.remove('typing'), { passive: true });
  if (GS.calm()) document.documentElement.classList.add('calm');
})();
