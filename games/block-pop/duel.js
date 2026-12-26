'use strict';
// Block Pop for two: one board, everybody has three pieces, one move each. Popped blocks are points, times the number of lines.
let du = null; const GOALPTS = 100;   // ✏️ EDIT: who has this many points first, wins
myTurn = () => !du || !du.cpu || du.turn === 0;
const duName = i => du.cpu ? i ? 'Computer' : 'You' : 'Player ' + (i + 1);
function newPiece(old) { for (let t = 0; t < 40; t++) { const id = BP.pick(G, .7, t < 25 ? 9 : 4); if (id !== old && BP.somewhere(G, id)) return { id, c: 1 + Math.floor(BP.rnd(G) * 8) }; } return { id: 0, c: 4 }; }
function duelCard() {
  screen(false); tab('more'); $('under').hidden = false; $('restart').textContent = '↻ Start again'; const go2 = cpu => () => startDuel(cpu); if (!G || G.mode !== 'duel') startDuel(0);
  card(`<h2>One board, two players</h2><p>Take turns. A popped block is a point, two lines at once count double. First to ${GOALPTS} wins.</p><div class="row"><button class="btn primary" id="two">👥 Two players here</button></div><p class="line">or against the computer</p><div class="row"><button class="btn" id="e">Easy</button><button class="btn" id="m">Medium</button><button class="btn" id="h">Hard</button></div>`, { two: go2(0), e: go2(1), m: go2(2), h: go2(3) });
}
function startDuel(cpu) {
  fresh('duel', { set: { canKeep: false }, noDeal: true }); G.help = null; du = { cpu, turn: 0, pts: [0, 0], n: 0 };
  G.c = G.c.map((_, i) => ((i >> 3) * 5 + (i % N) * 3) % 11 === 0 ? 1 + i % 8 : 0); G.tray = Array(6).fill(null); G.tray = G.tray.map(() => newPiece()); $('hud').dataset.kind = ''; hud(); buttons(); layout(); GS.played('blockpop');
  tip(cpu ? 'You start. Leave no line that the computer can finish' : 'Player 1 starts', 5000);
}
HUDS.duel = () => [0, 1].map(i => `<div class="chip duel" id="du${i}"><small>${duName(i)}</small><b>0</b></div>`).join('');
MODES.duel = { share: () => null, hud() { for (const i of [0, 1]) { const el = $('du' + i); el.querySelector('small').textContent = duName(i); el.querySelector('b').textContent = du.pts[i]; el.classList.toggle('on', du.turn === i); } }, end() {
  const [a, b] = du.pts, win = a === b ? -1 : a > b ? 0 : 1, mine = du.cpu && win === 0; GS.sfx(du.cpu && win ? 'lose' : 'win'); if (win === 0 || !du.cpu) GS.confetti(); if (mine) { GS.result('blockpop-duel', du.cpu); hooks.won.forEach(f => f(du.cpu)); }
  card(`<h2>${win < 0 ? 'A draw!' : du.cpu ? win ? 'The computer wins' : 'You win!' : duName(win) + ' wins!'}</h2><div class="big">${a} : ${b}</div><p class="line">First to ${GOALPTS}</p><div class="row"><button class="btn primary" id="again">Play again</button><button class="btn" id="other">Change player</button></div>`, { again: () => startDuel(du.cpu), other: duelCard });
} };
hooks.put.push(e => {
  if (G.mode !== 'duel') return; const st = e.steps[0], got = st ? st.gone.length * (st.rows.length + st.cols.length) : 0; du.pts[du.turn] += got; du.n++; if (st) { const w = fx.words.find(w => w.text === '+' + st.pts); if (w) w.text = '+' + got; }
  G.combo = 0; G.tray[e.from] = newPiece(e.id); if (du.pts[du.turn] >= GOALPTS) { G.over = 'points'; return; }
  G.tray = [...G.tray.slice(3), ...G.tray.slice(0, 3)]; du.turn = 1 - du.turn; fitMemo.clear(); G.uses++; fx.deal = now() + (e.lines ? 420 : 160);
  while (!G.tray.slice(0, 3).some(p => BP.somewhere(G, p.id))) {   // nothing fits? The fullest row pops, and the points go to the other player
    const n = r => G.c.slice(r * N, r * N + N).filter(Boolean).length, r = [0, 1, 2, 3, 4, 5, 6, 7].sort((a, b) => n(b) - n(a))[0], o = 1 - du.turn, pay = n(r); du.pts[o] += pay;
    for (let c = 0; c < N; c++) { const i = r * N + c; if (G.c[i]) fx.old[i] = { c: G.c[i], k: 0, ice: 0, lock: 0, n: 0, at: now() + 500 + c * 40, d: 260, gone: true }; G.c[i] = 0; } fitMemo.clear(); G.uses++; tip(`${duName(du.turn)}: nothing fits. ${pay} points for ${duName(o) === 'You' ? 'you' : duName(o)}`, 5000);
    if (du.pts[o] >= GOALPTS) { G.over = 'points'; return; }
  }
  GS.say(`${duName(du.turn)}: your turn. ${du.pts[0]} to ${du.pts[1]}.`); if (du.cpu && du.turn === 1) think();
});
function think() { const g = G; setTimeout(() => { if (G !== g || G.over || G.mode !== 'duel' || du.turn !== 1) return; const m = BPAI.duel(G, du.cpu); if (!m) return; slowMove = 380; place(m.from, m.r, m.c); slowMove = 0; }, 1000 + Math.max(0, inFx - now())); }
