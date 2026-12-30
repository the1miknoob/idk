/* Blocktrack: menus (first version) */
(function () {
'use strict';
const BT = globalThis.BT, G = BT.G, $ = id => document.getElementById(id), card = $('card');
G.demoCam = (dt, list) => { G.da = (G.da || 0) + dt * .05; const l = list[0]; G.view.orbit(G.view.cams[0], [l.x, l.y, l.z], G.da + 2.4, .22, 15, .8); };
G.battle = o => { const S = new BT.Sim({ map: o.map || 'hills', level: o.level ?? 0, seed: o.seed || 3, night: o.night, weather: o.weather }), n = o.n || 3, me = S.add(o.tank || 'sherman', 0, ...BT.spot(S, 0, 0, n), { man: 1, name: 'You' }), pool = BT.TANKS.filter(t => t.era === me.T.era); for (let i = 1; i < n; i++) S.add(pool[(i * 3) % pool.length].id, 0, ...BT.spot(S, 0, i, n)); for (let i = 0; i < n; i++) S.add(pool[(i * 5 + 1) % pool.length].id, 1, ...BT.spot(S, 1, i, n)); S.goal = BT.GOAL[o.goal || 'last'](S); return [S, me]; };
G.menu = () => { const [S] = G.battle({ n: 4 }); G.sim = S; G.view.open(S); G.men = [{ t: S.tanks[0] }]; G.mode = 'menu'; card.innerHTML = '<h2>Blocktrack</h2><p>Drive, aim, and find the weak spot.</p><div class="row"><button class="btn gold primary" id="go">▶ Play</button></div>'; $('go').onclick = () => { const [S2, me] = G.battle({ n: 3 }); G.start(S2, [me]); }; G.showCard(); };
G.pause = () => { if (G.mode !== 'play') return; G.mode = 'pause'; card.innerHTML = '<h2>Pause</h2><div class="row"><button class="btn primary" id="on">▶ Go on</button></div>'; $('on').onclick = () => { G.mode = 'play'; G.hideCard(); }; G.showCard(); };
G.over = o => { G.mode = 'end'; card.innerHTML = '<h2>' + (o.win ? 'Lost this one' : 'You win!') + '</h2><p>' + o.why + '</p>'; G.showCard(); };
})();
