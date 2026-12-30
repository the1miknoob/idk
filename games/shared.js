// Shared helpers for every game page: saving, best scores, sounds, challenges and small UI bits. (Colors and light/dark: look.css and look.js)
(function () {
  const root = document.documentElement;
  const whenShown = run => { if (document.prerendering) document.addEventListener('prerenderingchange', run, { once: true }); else run(); };   // (pages can load ahead of time, see site.js: "Instant pages")

  // Saved data that's missing, broken or the wrong kind of thing (say, a word where a list should be) counts as not saved, so a page never gets stuck on it
  const fits = (v, d) => v != null && (d == null || (Array.isArray(d) ? Array.isArray(v) : typeof v === typeof d && !Array.isArray(v) && (typeof d !== 'number' || Number.isFinite(v))));
  const store = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return fits(v, d) ? v : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  };

  // Calm mode (⚙️ Customize), or the device's own "reduce motion" setting: no confetti, shaking or spinning
  const calm = () => !!store.get('app-settings', {}).calm || matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- Sounds (can be muted with the 🔊 button) ----
  let ac = null;
  let muted = store.get('games-muted', false);
  function tone(freq, dur = 0.1, type = 'triangle', vol = 0.2, delay = 0, slideTo = null) {
    if (muted) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      const t0 = ac.currentTime + delay;
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(ac.destination);
      o.start(t0); o.stop(t0 + dur + 0.02);
    } catch (e) {}
  }
  const SOUNDS = {
    click: () => tone(700, 0.05, 'triangle', 0.08),
    place: () => tone(330, 0.08, 'triangle', 0.2),
    pop: () => { tone(520, 0.08, 'sine', 0.2); tone(780, 0.1, 'sine', 0.15, 0.05); },
    clear: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, 'sine', 0.15, i * 0.06)),
    point: () => tone(880, 0.06, 'square', 0.06),
    flap: () => tone(400, 0.08, 'sine', 0.12, 0, 700),
    hit: () => tone(180, 0.25, 'sawtooth', 0.15, 0, 60),
    lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.18, 'triangle', 0.18, i * 0.12)),
    win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.16, 'sine', 0.16, i * 0.08)),
    error: () => tone(150, 0.15, 'square', 0.08),
    level: () => [440, 554, 659, 880].forEach((f, i) => tone(f, 0.12, 'sine', 0.15, i * 0.07)),
  };
  function sfx(name) { (SOUNDS[name] || (() => {}))(); if (BUZZ[name]) buzz(BUZZ[name]); }

  // ---- On a phone, big moments also give a short buzz (⚙️ Customize → "Vibrate in games" turns it off) ----
  // ✏️ EDIT: how long each one is, in milliseconds. A list means buzz, pause, buzz…
  const BUZZ = { place: 9, pop: 9, clear: [14, 40, 14], hit: 30, lose: [30, 60, 45], win: [16, 50, 16, 50, 40], level: [12, 40, 20], error: 18 };
  const phone = matchMedia('(pointer: coarse)');
  function buzz(ms) { if (!navigator.vibrate || !phone.matches || !touched || store.get('app-settings', {}).buzz === false || calm()) return; try { navigator.vibrate(ms); } catch (e) {} }
  function setMuted(m) {
    muted = m; store.set('games-muted', m);
    document.querySelectorAll('[data-mute-toggle]').forEach(b => { b.textContent = m ? '🔇' : '🔊'; b.title = m ? 'Sound off' : 'Sound on'; b.setAttribute('aria-pressed', !m); });
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-mute-toggle]')) setMuted(!muted); });

  // ---- Daily goals and trophies (goals.js) hear about every result ----
  const HERE = document.currentScript.src, early = [];
  function result(id, score, lowerIsBetter = false) { if (window.Goals) Goals.record(id, score, lowerIsBetter); else early.push([id, score, lowerIsBetter]); }
  if (!window.Goals) {
    const j = document.createElement('script'); j.src = new URL('goals.js', HERE).href;
    j.onload = () => { early.splice(0).forEach(r => Goals.record(...r)); whenShown(() => Goals.check()); };
    document.head.appendChild(j);
  }

  // ---- Sharing a score: the phone's share menu, or the clipboard ----
  // A game sets GS.shareText = () => 'I scored …' and its game-over card gets a "Challenge a friend" button.
  async function share(text, made = run) {
    const url = location.href.split(/[?#]/)[0] + (made && made.score > 0 ? `?beat=${made.id}.${made.score}` : ''), all = `${text}\n${url}`;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text: all }); } catch (e) {} return; }
    try { await navigator.clipboard.writeText(all); toast('Copied! Paste it anywhere 📋', 2200); } catch (e) { prompt('Copy your score:', all); }
  }

  // ---- A challenge: the link you share has your score in it (…/snake/?beat=snake-normal-walls.42), and your friend's page asks them to beat it ----
  // A game with more than one mode looks at GS.dare when it starts, to open in the mode your friend played.
  let run = null;   // the last score that was made here
  const dare = (() => { const m = /[?&]beat=([\w-]{1,40})\.(\d{1,9})(?:&|$)/.exec(location.search); return m && +m[2] > 0 ? { id: m[1], score: +m[2], beaten: false } : null; })();
  // ✏️ EDIT: how a score is written, for games where it isn't just a number of points
  const SHOW = { nightswarm: v => `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`, reaction: v => v + ' ms', aim: v => v + ' ms', memory: v => v + (v === 1 ? ' digit' : ' digits'), typerace: v => v + (v === 1 ? ' cup' : ' cups'), typequest: v => v + (v === 1 ? ' star' : ' stars') };
  const line = id => (window.SiteJump ? SiteJump.games : []).find(g => g.id === id || (g.modes && id.startsWith(g.id + '-'))) || {};   // (a game's own line in GAMES, site.js, can say it too: fmt)
  const written = (id, v) => (SHOW[id] || line(id).fmt || (id.startsWith('typing') ? n => n + ' words a minute' : n => n.toLocaleString('en')))(v);
  function dareBar() {
    if (!dare) return;
    const bar = document.createElement('p'), title = document.querySelector('.g-title'); if (!title) return;
    bar.className = 'dare'; bar.innerHTML = '<span></span><button type="button" aria-label="Close">✕</button>';
    bar.firstChild.textContent = `🎯 Your friend got ${written(dare.id, dare.score)}. Can you beat that?`;
    bar.lastChild.onclick = () => bar.remove();
    title.after(bar);
  }
  function dared(id, score, less) {   // every finished game: did they do it?
    if (!dare || dare.beaten || id !== dare.id || !(less ? score < dare.score : score > dare.score)) return;
    dare.beaten = true; store.set('games-dares', store.get('games-dares', 0) + 1); if (window.Goals) setTimeout(() => Goals.check(), 4200);
    const text = document.querySelector('.dare span'); if (text) text.textContent = `🏆 You beat your friend's ${written(id, dare.score)} with ${written(id, score)}!`;
    setTimeout(() => { sfx('win'); confetti(140); toast(`🏆 You beat your friend's ${written(id, dare.score)}!`, 3600); }, 500);
  }

  // ---- Links that carry something with them (a tier list, a wheel, your study cards): packed into the part after the # ----
  const pack = v => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(v)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  function unpack(s) { try { return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); } catch (e) { return null; } }   // (null when the link is broken)
  async function copyLink(url, msg = '🔗 Link copied!') { try { await navigator.clipboard.writeText(url); toast(msg, 2600); } catch (e) { prompt('Copy this link:', url); } }

  // ---- Best scores (shown on the Games page too) ----
  function best(id, score, lowerIsBetter = false) {
    const key = 'game-best-' + id;
    const saved = store.get(key, null), old = Number.isFinite(saved) ? saved : null;
    if (score === undefined) return old;
    const better = old === null || (lowerIsBetter ? score < old : score > old);
    if (better) store.set(key, score);
    result(id, score, lowerIsBetter);
    run = { id, score }; dared(id, score, lowerIsBetter);
    return { best: better ? score : old, isNew: better && old !== null, first: old === null };
  }
  let touched = false, waiting = null;   // (opening a page isn't playing yet: it counts from your first tap or key in the game)
  const touch = e => {
    if (touched || (e.key && (e.key === 'Tab' || e.ctrlKey || e.metaKey || e.altKey)) || (e.target.closest && e.target.closest('.g-nav, .sj-back, .dare'))) return;
    touched = true; ['pointerdown', 'keydown'].forEach(t => removeEventListener(t, touch, true)); if (waiting) played(waiting);
  };
  ['pointerdown', 'keydown'].forEach(t => addEventListener(t, touch, true));
  function played(id) {
    if (!touched) { waiting = id; return; }
    waiting = null;
    const s = store.get('games-played', {});
    s[id] = (s[id] || 0) + 1;
    store.set('games-played', s);
    store.set('games-last', { id, at: Date.now() });
    if (window.Goals) { Goals.playDay(); Goals.check(); }
  }
  // For games where you build something: call this when a player saves something of their own (there's a trophy for it)
  function made() { store.set('games-made', store.get('games-made', 0) + 1); if (window.Goals) Goals.check(); }

  // ---- Toast message ----
  let toastTimer;
  function toast(msg, ms = 1600) {
    let el = document.querySelector('.toast');
    if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); }
    const box = document.querySelector('dialog[open]') || document.body;   // (an open dialog covers everything outside it, so the message goes in there until it closes)
    if (el.parentNode !== box) box.appendChild(el);
    if (box !== document.body) box.addEventListener('close', () => { if (el.parentNode === box) document.body.appendChild(el); }, { once: true });
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), ms);
  }

  // (a dialog that opens while a message is showing would cover it, so the message moves in there)
  new MutationObserver(list => { const d = list.map(m => m.target).find(t => t.matches('dialog[open]')), el = document.querySelector('.toast.show'); if (d && el && !d.contains(el)) { d.appendChild(el); d.addEventListener('close', () => { if (el.parentNode === d) document.body.appendChild(el); }, { once: true }); } })
    .observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['open'] });

  // ---- Things a screen reader should say (moves, scores, results). Nothing shows on the screen ----
  let live = null, liveT = 0;
  function say(msg) {
    if (!live) { live = document.createElement('div'); live.className = 'sr-only'; live.setAttribute('role', 'status'); document.body.appendChild(live); }
    clearTimeout(liveT); liveT = setTimeout(() => { live.textContent = live.textContent === msg ? msg + ' ' : msg; }, 60);
  }

  // ---- Cards over a game (start, paused, game over) work like real pop-ups: the keyboard goes to their main button and stays inside ----
  function popup(el) {
    let from = null;
    const buttons = () => [...el.querySelectorAll('button, a[href], input, select, [tabindex="0"]')].filter(b => !b.disabled && b.offsetParent !== null);
    const shown = () => el.classList.contains('show');
    function sync(first) {
      if (!shown()) { if (el.contains(document.activeElement) || document.activeElement === document.body) { if (from && from.isConnected) from.focus({ preventScroll: true }); } from = null; return; }
      const card = el.querySelector('.card') || el, h = card.querySelector('h1, h2, h3');
      card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true');
      if (h) { h.id = h.id || el.id + '-title'; card.setAttribute('aria-labelledby', h.id); }
      if (el.contains(document.activeElement)) return;
      if (!from) from = document.activeElement === document.body ? null : document.activeElement;
      const row = card.querySelector('.row'), text = window.GS && GS.shareText && GS.shareText();
      if (text && row && card.querySelector('.big, .stats-grid') && !card.querySelector('.share')) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'btn share'; b.textContent = dare && dare.beaten ? '📤 Send it back' : '📤 Challenge a friend'; b.onclick = () => share(text); row.appendChild(b);
      }
      const go = el.querySelector('.btn.primary, .big-key.first') || buttons()[0];
      if (go && !(first && matchMedia('(pointer: coarse)').matches)) go.focus({ preventScroll: true });   // (on a phone, not before you've done anything)
      if (!first) say(card.innerText.replace(/\s*\n\s*/g, '. ').slice(0, 220));
    }
    new MutationObserver(() => sync(false)).observe(el, { attributes: true, attributeFilter: ['class'], childList: true, subtree: true });
    el.addEventListener('keydown', e => {
      if (e.key !== 'Tab') return;
      const all = buttons(), i = all.indexOf(document.activeElement); if (!all.length) return;
      if (e.shiftKey ? i <= 0 : i === all.length - 1) { e.preventDefault(); all[e.shiftKey ? all.length - 1 : 0].focus(); }
    });
    if (shown()) sync(true);
  }
  // ---- Buttons that look switched on also say so ----
  function pressed(box) {
    const go = () => box.querySelectorAll('button').forEach(b => { const on = String(b.classList.contains('on')); if (b.getAttribute('aria-pressed') !== on) b.setAttribute('aria-pressed', on); });
    go(); new MutationObserver(go).observe(box, { attributes: true, attributeFilter: ['class'], childList: true, subtree: true });
  }

  // ---- Swipe detection for touch screens ----
  function onSwipe(el, cb, min = 24) {
    let sx = 0, sy = 0, active = false;
    el.addEventListener('touchstart', e => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; active = true; }, { passive: true });
    el.addEventListener('touchmove', e => { if (active) e.preventDefault(); }, { passive: false });
    el.addEventListener('touchend', e => {
      if (!active) return; active = false;
      const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < min) return;
      cb(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    });
  }

  // ---- Full screen (computers and Android; iPhones only allow it for videos, so there the button stays away) ----
  function fullScreen() {
    const all = document.querySelectorAll('[data-full]'), can = document.fullscreenEnabled && !matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches; if (!can) return;
    const on = () => !!document.fullscreenElement;
    const draw = () => { root.classList.toggle('full', on()); all.forEach(b => { b.hidden = false; b.setAttribute('aria-pressed', on()); b.title = on() ? 'Leave full screen' : 'Full screen'; b.setAttribute('aria-label', b.title); }); dispatchEvent(new Event('resize')); };
    all.forEach(b => b.addEventListener('click', () => { b.blur(); (on() ? document.exitFullscreen() : root.requestFullscreen()).catch(() => {}); }));
    document.addEventListener('fullscreenchange', draw); draw();
  }

  // ---- "Play next": four games like the one you're in, the ones you never opened first ----
  function playNext() {
    const S = window.SiteJump, main = document.querySelector('main'), me = S && S.here(); if (!me || me[4] !== 'game' || !main) return;
    const list = S.similar(me[2]); if (!list.length) return;
    const box = document.createElement('section'); box.className = 'play-next'; box.innerHTML = `<h2>Play next</h2><div class="doors">${list.map(p => S.door(p, { short: true })).join('')}</div>`;
    main.appendChild(box); S.hearts(box);
  }

  // ---- Pause a game when you switch to another tab or app ----
  // Runs when the page is about to close or go to the background: a good moment to save
  function leaving(save) { addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); }); }
  function onAway(pause) { document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }); }

  // ---- Confetti burst ----
  function confetti(n = 80) {
    if (calm()) return;
    const c = document.createElement('canvas');
    c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:60';
    document.body.appendChild(c);
    const dpr = devicePixelRatio || 1; c.width = innerWidth * dpr; c.height = innerHeight * dpr;
    const x = c.getContext('2d'); x.scale(dpr, dpr);
    const colors = ['#e5484d', '#ffc53d', '#30a46c', '#0090ff', '#8e4ec6', '#ff8a3d', '#d6409f'];
    const ps = Array.from({ length: n }, () => ({
      x: innerWidth / 2, y: innerHeight / 3, vx: (Math.random() - .5) * 14, vy: -Math.random() * 12 - 4,
      r: Math.random() * 6.28, vr: (Math.random() - .5) * .3, c: colors[Math.floor(Math.random() * colors.length)], w: 6 + Math.random() * 6,
    }));
    let frames = 0;
    (function tick() {
      x.clearRect(0, 0, innerWidth, innerHeight);
      for (const p of ps) {
        p.vy += 0.35; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.vx *= 0.99;
        x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.w / 2, -p.w / 4, p.w, p.w / 2); x.restore();
      }
      if (++frames < 150) requestAnimationFrame(tick); else c.remove();
    })();
  }

  window.GS = { store, sfx, tone, buzz, best, played, made, result, share, shareText: null, dare, pack, unpack, copyLink, toast, say, popup, calm, onAway, leaving, onSwipe, confetti, setMuted, get muted() { return muted; } };
  setMuted(muted);
  addEventListener('DOMContentLoaded', () => {
    dareBar(); fullScreen(); playNext();
    document.querySelectorAll('.stage > .overlay, .overlay#overlay').forEach(popup);
    document.querySelectorAll('.seg').forEach(pressed);
  });
})();
