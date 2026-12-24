// Shared helpers for every game page: theme, saving, best scores, sounds and small UI bits.
(function () {
  const root = document.documentElement;

  // Saved data that's missing, broken or the wrong kind of thing (say, a word where a list should be) counts as not saved, so a page never gets stuck on it
  const fits = (v, d) => v != null && (d == null || (Array.isArray(d) ? Array.isArray(v) : typeof v === typeof d && !Array.isArray(v) && (typeof d !== 'number' || Number.isFinite(v))));
  const store = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return fits(v, d) ? v : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  };

  // ---- Light / dark theme (shared with the rest of the site) ----
  const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  function applyTheme() {
    let t = null; try { t = localStorage.getItem('theme'); } catch (e) {}
    if (t) root.dataset.theme = t; else delete root.dataset.theme;
    applyLook();
    document.querySelectorAll('[data-theme-toggle]').forEach(b => b.textContent = isDark() ? '☀️' : '🌙');
    document.dispatchEvent(new Event('themechange'));
  }
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-theme-toggle]')) return;
    try { localStorage.setItem('theme', isDark() ? 'light' : 'dark'); } catch (err) {}
    applyTheme();
  });

  // ---- Your own accent color and font from the home screen's ⚙️ Customize ----
  const FONTS = { system: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', rounded: 'ui-rounded, "SF Pro Rounded", "Nunito", system-ui, sans-serif', serif: 'ui-serif, Georgia, "Times New Roman", serif', mono: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace' };
  function applyLook() {
    const s = store.get('app-settings', {}), hex = /^#[0-9a-f]{6}$/i.test(s.accent || '') ? s.accent : '';
    const put = (k, v) => v ? root.style.setProperty(k, v) : root.style.removeProperty(k);
    const n = parseInt(hex.slice(1), 16), light = hex && (((n >> 16) * 299 + (n >> 8 & 255) * 587 + (n & 255) * 114) / 1000 > 150);
    put('--accent', hex); put('--accent-soft', hex && `color-mix(in srgb, ${hex} 16%, var(--surface))`); put('--on-accent', hex && (light ? '#111114' : '#ffffff')); put('--font', FONTS[s.font]);
  }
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
  function sfx(name) { (SOUNDS[name] || (() => {}))(); }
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
    j.onload = () => { early.splice(0).forEach(r => Goals.record(...r)); Goals.check(); };
    document.head.appendChild(j);
  }

  // ---- Sharing a score: the phone's share menu, or the clipboard ----
  // A game sets GS.shareText = () => 'I scored …' and its game-over card gets a Share button.
  async function share(text) {
    const url = location.href.split(/[?#]/)[0], all = `${text}\n${url}`;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text: all }); } catch (e) {} return; }
    try { await navigator.clipboard.writeText(all); toast('Copied! Paste it anywhere 📋', 2200); } catch (e) { prompt('Copy your score:', all); }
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
    return { best: better ? score : old, isNew: better && old !== null, first: old === null };
  }
  function played(id) {
    const s = store.get('games-played', {});
    s[id] = (s[id] || 0) + 1;
    store.set('games-played', s);
    store.set('games-last', { id, at: Date.now() });
  }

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
        const b = document.createElement('button'); b.type = 'button'; b.className = 'btn share'; b.textContent = '📤 Share'; b.onclick = () => share(text); row.appendChild(b);
      }
      const go = el.querySelector('.btn.primary') || buttons()[0];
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

  window.GS = { store, sfx, tone, best, played, result, share, shareText: null, pack, unpack, copyLink, toast, say, popup, calm, onAway, leaving, onSwipe, confetti, isDark, applyTheme, setMuted, get muted() { return muted; } };
  applyTheme();
  setMuted(muted);
  addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.stage > .overlay, .overlay#overlay').forEach(popup);
    document.querySelectorAll('.seg').forEach(pressed);
  });
  addEventListener('storage', e => { if (e.key === 'theme' || e.key === 'app-settings') applyTheme(); });
})();
