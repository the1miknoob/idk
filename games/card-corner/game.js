'use strict';
const $ = id => document.getElementById(id);
Solo.onchange = () => { $('moves').textContent = Solo.list.length; };
function start(g, v, no) { document.body.classList.add('playing'); $('play').hidden = false; $('gname').textContent = Rules.GAMES[g].name; $('tools').innerHTML = ['↶Undo', '↷Redo', '💡Hint', '🔮Can I win?', '🔄New', '☰More'].map(t => `<button><i>${[...t][0]}</i>${[...t].slice(1).join('')}</button>`).join(''); Solo.start(g, v, no); }
addEventListener('resize', () => Solo.resize());
addEventListener('keydown', e => { if (Solo.key(e)) e.preventDefault(); });
window.__t = { start, Solo, Rules, Felt };
start('klondike', 1, 7);
