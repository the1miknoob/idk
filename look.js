// Runs on every page before anything is drawn, so nothing flashes: your light or dark choice, your own color and font (⚙️ Customize).
// It also runs the ☀/🌙 buttons: every button with data-theme-toggle. The colors themselves are in look.css.
(function () {
  'use strict';
  const root = document.documentElement, night = matchMedia('(prefers-color-scheme: dark)');
  const saved = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  // ✏️ EDIT: the fonts to pick from in ⚙️ Customize, besides the usual one
  const FONTS = {
    system: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    rounded: '"Nunito", ui-rounded, "SF Pro Rounded", system-ui, sans-serif',
    serif: 'ui-serif, Georgia, "Times New Roman", serif',
    mono: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
  };
  const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : night.matches;
  const isLight = hex => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 299 + (n >> 8 & 255) * 587 + (n & 255) * 114) / 1000 > 150; };   // a light color needs dark words on it
  const put = (k, v) => v ? root.style.setProperty(k, v) : root.style.removeProperty(k);

  function apply() {
    const t = saved('theme'); let s = {};
    try { s = JSON.parse(saved('app-settings')) || {}; } catch (e) {}
    if (t === 'light' || t === 'dark') root.dataset.theme = t; else delete root.dataset.theme;
    const c = /^#[0-9a-f]{6}$/i.test(s.accent || '') ? s.accent : '', ink = c && isLight(c), dark = isDark();
    put('--accent', c); put('--accent-soft', c && `color-mix(in srgb, ${c} 16%, var(--surface))`); put('--on-accent', c && (ink ? '#10162b' : '#ffffff'));
    // the big sign on the home page takes your color too
    const board = c && (dark ? `color-mix(in srgb, ${c} 42%, #0b1020)` : c), on = c && ink && !dark;
    put('--board', board); put('--board-2', board && `color-mix(in srgb, ${board} 94%, ${on ? '#000' : '#fff'})`);
    put('--on-board', on && '#10162b'); put('--on-board-2', c && (on ? '#10162b' : '#eef1fa')); put('--block', on && '#10162b'); put('--block-edge', c && (on ? '#000000' : `color-mix(in srgb, ${c} 45%, #fff)`));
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
    if (document.startViewTransition && !document.getElementById('site-calm') && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(refresh); else refresh();   // (a soft fade)
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-theme-toggle]')) setTheme(isDark() ? 'light' : 'dark'); });
  night.addEventListener('change', refresh);
  addEventListener('storage', e => { if (e.key === null || e.key === 'theme' || e.key === 'app-settings') refresh(); });
  addEventListener('DOMContentLoaded', () => { buttons(); document.dispatchEvent(new Event('themechange')); });
  window.Look = { refresh, setTheme, isDark, isLight, FONTS, get theme() { return saved('theme') || 'auto'; } };
  apply();
})();
