'use strict';
// Everything is loaded: connect the buttons and show the page
// ✏️ EDIT: the order of the games
for (const id of ['odd', 'chain', 'act', 'forehead', 'splash', 'line', 'likely', 'night', 'duel', 'rather', 'three', 'sync', 'dare', 'lie', 'hands', 'facts', 'who']) if (GAMES[id]) { const g = GAMES[id]; delete GAMES[id]; GAMES[id] = g; }
$('#less').onclick = () => { setCount(S.people.length - 1); lobby(); };
$('#more').onclick = () => { setCount(S.people.length + 1); lobby(); $('#crew').scrollLeft = 9999; };
$('#b-names').onclick = namesDialog;
$('#b-stars').onclick = starsDialog;
$('#b-own').onclick = () => ownDialog();
// A game that fits the group and that you haven't played for the longest time
$('#b-lucky').onclick = () => {
  const ok = Object.keys(GAMES).filter(id => S.people.length >= GAMES[id].min && (filter === 'all' || GAMES[id].tags.includes(filter))), when = id => S.games.findLastIndex(g => g.id === id);
  const old = Math.min(...ok.map(when)); GS.sfx('level'); if (ok.length) openGame(Rules.one(ok.filter(id => when(id) === old)));
};
if (history.state && history.state.party) history.replaceState(null, ''); // the page was loaded again in the middle of a game
lobby();
window.__t = { get S() { return S; }, get run() { return run; }, play, openGame, finish, leave, set speed(v) { speed = v; }, get clocks() { return clocks.length; } }; // for tests
