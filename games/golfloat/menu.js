'use strict';
(function () { const G = GFG, $ = id => document.getElementById(id), stage = $('stage'); let i = 0; const C = GFW.C;
G.hud = () => { const p = G.players[G.cur]; $('hName').textContent = G.o.hole.n; $('hPar').textContent = 'Par ' + G.o.hole.p; $('hShots').textContent = p ? p.n : 0; const a = G.aim, w = $('pow'); w.hidden = !a; if (a) { const q = G.view.project(p.ball.x, p.ball.y, p.ball.z); w.textContent = a.power + '%'; w.style.left = q.x + 'px'; w.style.top = q.y + 22 + 'px'; } };
G.tip = (t, ms = 3000) => { $('tip').textContent = t; $('tip').classList.add('on'); clearTimeout(G.tt); G.tt = setTimeout(() => $('tip').classList.remove('on'), ms); };
const play = n => { i = n % 3; stage.classList.remove('menu'); $('overlay').classList.remove('show'); G.load({ hole: GFH[0].holes[i], theme: window.THEME || 'meadow', players: [{ name: 'You', c1: [1, 1, 1], c2: C('#ff5a5a'), k: 1 }], done: () => play(i + 1) }); };
if (G.boot()) play(0); window.__t = { G, play }; })();
