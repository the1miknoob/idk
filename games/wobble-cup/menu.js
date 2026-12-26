'use strict';
const MENU = (() => {
  const $ = id => document.getElementById(id), card = $('card'), ov = $('overlay');
  const L = (c, o) => Object.assign({ c, skin: '#ffd9b0', hat: 'none', face: 0, pat: 0 }, o), team = (name, kind, c, lvl) => ({ name, kind, lvl, looks: [L(c, { hat: 'cap', pat: 1 }), L(c, { skin: '#8d5a34', face: 2, hat: 'banana' }), L(c, { skin: '#9fe3c0', face: 6 })] });
  function go(two, id) { ov.classList.remove('show'); GAME.start({ sports: [id || 'soccer'], to: 5, twists: true, sides: [team(two ? 'Blue' : 'You', 'me', '#2f6bff'), two ? team('Orange', 'me', '#ff7a1a') : team('Easy', 'bot', '#ff7a1a', 0)], done: r => { card.innerHTML = `<h2>${r.score.join(' : ')}</h2><button class="btn gold">Again</button>`; card.querySelector('button').onclick = () => go(two, id); ov.classList.add('show'); } }); }
  card.innerHTML = '<h2>Wobble Cup</h2><p>One key each. Hop, kick, fall over, win.</p><div class="row"><button class="btn gold">1 player</button><button class="btn">2 players</button></div>'; const b = card.querySelectorAll('button'); b[0].onclick = () => go(0); b[1].onclick = () => go(1);
  window.__t = { go, GAME };
  return { pause() { card.innerHTML = '<h2>Pause</h2><button class="btn gold">Go on</button>'; card.querySelector('button').onclick = () => { ov.classList.remove('show'); GAME.resume(); }; ov.classList.add('show'); } };
})();
