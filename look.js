// Runs on every page before anything is drawn, so nothing flashes: your light or dark choice, your own color and font (⚙️ Customize).
// It also runs the ☀/🌙 buttons: every button with data-theme-toggle. The colors themselves are in look.css.
(function () {
  'use strict';
  const root = document.documentElement, night = matchMedia('(prefers-color-scheme: dark)');
  root.classList.add('filling'); addEventListener('DOMContentLoaded', () => root.classList.remove('filling'), { once: true });   // (html.filling: the page's scripts haven't filled everything in yet. Pages hide half-empty parts with it, so nothing jumps)
  // older iPhones can't draw round corners on a canvas by themselves
  if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = Path2D.prototype.roundRect = function (x, y, w, h, r = 0) {
    const [a, b = a, c = a, d = b] = [].concat(r).map(v => Math.max(0, Math.min(+v || 0, Math.abs(w) / 2, Math.abs(h) / 2)));
    this.moveTo(x + a, y); this.arcTo(x + w, y, x + w, y + h, b); this.arcTo(x + w, y + h, x, y + h, c); this.arcTo(x, y + h, x, y, d); this.arcTo(x, y, x + w, y, a); this.closePath();
  };
  const own = 'own' in document.currentScript.dataset;   // (the Browser and Seek have their own settings for the look: <script src="look.js" data-own>. They only use Look.paint)
  const saved = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  // ✏️ EDIT: the fonts to pick from in ⚙️ Customize, besides the usual one
  const FONTS = {
    system: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    rounded: '"Nunito", ui-rounded, "SF Pro Rounded", system-ui, sans-serif',
    serif: 'ui-serif, Georgia, "Times New Roman", serif',
    mono: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
  };
  const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : night.matches;
  const HEX = /^#[0-9a-f]{6}$/i;

  // ---- Any color someone picks stays easy to read: the words on it turn white or dark, and links in it get darker (or lighter, in the dark) until they stand out ----
  const INK = [16, 22, 43], WHITE = [255, 255, 255], BLACK = [0, 0, 0];
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), toHex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  const blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);   // (t: how much of b)
  const light = c => { const [r, g, b] = c.map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
  const contrast = (a, b) => { const x = light(a), y = light(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };   // (4.5 and up is easy to read)
  const until = (c, to, good, most = 1) => { for (let t = 0; t <= most; t += .02) { const d = blend(c, to, t); if (good(d)) return d; } };
  function behind(c, need) {   // the color a button gets, and the color of the words on it
    const dark = until(c, BLACK, d => contrast(d, WHITE) >= need, .2);   // (a little darker is enough for white words? otherwise dark words)
    return dark ? [dark, WHITE] : [until(c, WHITE, d => contrast(d, INK) >= need), INK];
  }
  function paint(hex, el = root, dark = isDark()) {   // gives an element (and everything in it) this color, or with no color: the usual one
    const put = (k, v) => v ? el.style.setProperty(k, v) : el.style.removeProperty(k);
    if (!HEX.test(hex || '')) { ['--accent', '--accent-soft', '--accent-edge', '--on-accent', '--link'].forEach(k => put(k, '')); return; }
    const c = rgb(hex), [back, words] = behind(c, 4.6), key = toHex(back), on = [dark ? '#28335a' : '#d3e2f3', toHex(blend(rgb(dark ? '#151c32' : '#ffffff'), back, .2))].map(rgb);   // (on: the hardest places for a link to stand out)
    put('--accent', key); put('--accent-soft', `color-mix(in srgb, ${key} 16%, var(--surface))`); put('--accent-edge', `color-mix(in srgb, ${key} 68%, #000)`); put('--on-accent', toHex(words));
    put('--link', toHex(until(c, dark ? WHITE : BLACK, d => on.every(o => contrast(d, o) >= 4.55))));
  }
  const put = (k, v) => v ? root.style.setProperty(k, v) : root.style.removeProperty(k);

  function apply() {
    const t = saved('theme'); let s = {};
    try { s = JSON.parse(saved('app-settings')) || {}; } catch (e) {}
    if (t === 'light' || t === 'dark') root.dataset.theme = t; else delete root.dataset.theme;
    const c = HEX.test(s.accent || '') ? s.accent : '', dark = isDark();
    paint(c);
    // the big sign on the home page takes your color too
    const [board, words] = !c ? [] : dark ? [blend(rgb(c), [11, 16, 32], .6), WHITE] : behind(rgb(c), 5.6), ink = words === INK;
    put('--board', c && toHex(board)); put('--board-2', c && toHex(blend(board, ink ? BLACK : WHITE, .05)));
    put('--on-board', c && toHex(words)); put('--on-board-2', c && toHex(blend(words, board, .06))); put('--block', c && toHex(words)); put('--block-edge', c && toHex(ink ? BLACK : blend(WHITE, board, .5)));
    put('--font', FONTS[s.font]);
    if (s.font === 'rounded' && !document.getElementById('font-nunito')) { const l = document.createElement('link'); l.id = 'font-nunito'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;800&display=swap'; document.head.appendChild(l); }
  }
  function buttons() {
    const dark = isDark();
    document.querySelectorAll('[data-theme-toggle]').forEach(b => { b.textContent = dark ? '☀️' : '🌙'; b.title = b.ariaLabel = dark ? 'Switch to light' : 'Switch to dark'; });
    const m = document.querySelector('meta[name="theme-color"]'); if (!m) return;   // the phone's own bar at the top takes the page's color
    const board = root.dataset.view === 'site' && getComputedStyle(root).getPropertyValue('--board').trim(), page = getComputedStyle(document.body).backgroundColor;
    if (board && board[0] === '#') m.content = board; else if (page && page !== 'rgba(0, 0, 0, 0)') m.content = page;
  }
  function refresh() { apply(); if (document.body) buttons(); document.dispatchEvent(new Event('themechange')); }
  function setTheme(t) {   // 'light', 'dark', or 'auto': whatever the device uses
    try { t === 'auto' ? localStorage.removeItem('theme') : localStorage.setItem('theme', t); } catch (e) {}
    if (document.startViewTransition && !document.getElementById('site-calm') && !matchMedia('(prefers-reduced-motion: reduce)').matches) { const v = document.startViewTransition(refresh); for (const p of [v.ready, v.finished]) p.catch(() => {}); } else refresh();   // (a soft fade)
  }
  if (!own) {
    document.addEventListener('click', e => { if (e.target.closest('[data-theme-toggle]')) setTheme(isDark() ? 'light' : 'dark'); });
    night.addEventListener('change', refresh);
    addEventListener('storage', e => { if (e.key === null || e.key === 'theme' || e.key === 'app-settings') refresh(); });
    addEventListener('DOMContentLoaded', () => { buttons(); document.dispatchEvent(new Event('themechange')); });
  }
  window.Look = { refresh, setTheme, isDark, paint, FONTS, get theme() { return saved('theme') || 'auto'; } };
  if (!own) apply();
})();
