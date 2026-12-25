'use strict';
{ const OF = globalThis.OF, G = OF.G, el = OF.el, overlay = document.getElementById('overlay');
OF.Menu = { home() { G.stop(); }, pause() { overlay.className = 'overlay show'; overlay.textContent = ''; const c = el('div', 'card'); c.append(el('h2', '', 'Paused')); const b = el('button', 'btn gold', '▶ Continue'); b.onclick = () => G.pause(false); c.append(b); overlay.append(c); } };
window.__t = { G, OF, start: (cfg, o) => G.start(cfg, o) };
}
