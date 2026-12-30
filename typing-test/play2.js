// ⌨ Robot race, the quest and two players on one keyboard (the stage, cards and drawing helpers come from play.js)
(function () {
  'use strict';
  const X = TT.play, { M, rr, block, txt, burst, parts, sky, label, say, robot, dot, smudge, track, tug, card, put, save, levels, LV } = X, G = TypeGames, E = TypeEngine, T = TypeTexts, { $, esc } = TT;
  const place = n => ['1st', '2nd', '3rd', '4th'][n - 1], CARS = [['#ffc53d', '#c98a00'], ['#e5686b', '#a83b3f'], ['#49b27d', '#2c7d53'], ['#5b8def', '#3560b5'], ['#aeb4c6', '#7c8296']];

  // ---------- Robot race ----------
  let cup = -1, R = null; const won = () => Math.max(0, Math.min(12, save().cup | 0)), top = () => Math.min(11, Math.max(won(), G.cupFor(TT.average() || 12)));
  const cupLine = () => `Cup ${cup + 1} of 12 ${cup < won() ? '🏆' : ''}`, cupText = () => `The fastest robot types ${G.CUPS[cup]} words a minute.`;
  M.race = {
    line: 'Every right letter moves your car. The robots start when you do.', box: true,
    opts() { if (cup < 0 || cup > top()) cup = Math.min(won(), top()); return `<div class="cup"><button class="icon-btn" id="c-less" aria-label="An easier cup">◀</button><b id="c-name">${cupLine()}</b><button class="icon-btn" id="c-more" aria-label="A harder cup">▶</button></div><p class="muted" id="c-text">${cupText()}</p>`; },
    wire() { const set = d => { cup = Math.max(0, Math.min(top(), cup + d)); $('c-name').textContent = cupLine(); $('c-text').textContent = cupText(); this.preview(); X.paint && X.paint(); }; if ($('c-less')) { $('c-less').onclick = () => set(-1); $('c-more').onclick = () => set(1); } },
    preview() { this.opts(); R = { robots: G.robots(cup, E.dice(cup)), at: [0, 0, 0], me: 0, over: 0 }; X.game = R; },
    start() {
      const rnd = E.dice(TT.seed()), src = new T.Source({ kind: 'sentences', lang: TT.opts.lang }, rnd).more([16, 16, 20, 24, 24, 28, 28, 32, 32, 36, 36, 40][cup]), g = (save().ghosts || {})[cup], marks = g && E.openMarks(g);
      if (!X.box) { X.box = new TypeBox.Box($('g-box'), { key, done: () => X.finish(), esc: () => $('g-pause').click() }, { lines: 2 }); $('g-box').classList.add('two'); }
      const len = src.words.join(' ').length; R = { robots: G.robots(cup, rnd), at: [0, 0, 0], ends: [0, 0, 0], me: 0, len, ghost: marks, words: src.words.length }; X.game = R; X.box.load(src, { strict: true }); R.run = X.box.run; say('Go when you like', 'The robots wait for your first key', 2.2);
    },
    step() { const r = R.run; if (!r.on) return; const s = (performance.now() - r.t0) / 1000; R.at = R.robots.map((b, i) => { const p = G.robotAt(b, s, R.len); if (p >= 1 && !R.ends[i]) { R.ends[i] = s; say(`${b.name} is ${place(R.ends.filter(Boolean).length)}`, '', 1); } return p; }); R.me = r.base / R.len + (r.have.length / R.len); if (R.ghost) { const m = R.ghost, i = m.findIndex(t => t > s * 1000); R.gh = i < 0 ? 1 : (i + (s * 1000 - (m[i - 1] || 0)) / Math.max(1, m[i] - (m[i - 1] || 0))) / m.length; } },
    draw(dt) { if (!R) return; const me = Math.min(1, R.me), l = [['You', me, ...CARS[0]], ...R.robots.map((b, i) => [`${b.name}, ${Math.round(b.wpm)}`, R.at[i], ...CARS[i + 1]])]; if (R.ghost) l.push(['Your best run', R.gh || 0, ...CARS[4], true]); track(l); parts(dt); },
    end() {
      const r = R.run.result(), w = Math.round(r.wpm), secs = r.secs, n = 1 + R.robots.filter((b, i) => G.robotAt(b, secs, R.len) >= 1).length, first = n === 1, fresh = first && cup >= won(); if (first) put({ cup: Math.max(won(), cup + 1) });
      const gs = save().ghosts || {}, old = gs[cup] && E.openMarks(gs[cup]), per = m => m[m.length - 1] / m.length; if (!old || per(R.run.marks) < per(old)) { gs[cup] = E.packMarks(R.run.marks); put({ ghosts: gs }); }
      TT.learn(R.run.hits); TT.count(secs, r.presses); GS.played('typing'); GS.best('typerace', won()); GS.result('typecup', first ? cup + 1 : 0); if (first) { GS.sfx('win'); GS.confetti(); } else GS.sfx('pop'); const was = cup; if (first && cup < 11) cup++; M.race.said = `⌨️ I came ${place(n)} in cup ${was + 1} of Robot race with ${w} words a minute. Can you beat that?`;
      card(fresh ? `🏆 Cup ${was + 1} is yours!` : first ? 'First again!' : n === 2 ? 'So close!' : 'The robots were faster', `<p class="big">${place(n)}</p><p>${w} words a minute · ${Math.round(r.acc)}% right</p>${this.opts()}`, first && was < 11 ? 'Next cup' : 'Race again');
    }, share: () => M.race.said,
  };
  function key(res, ch) { TT.sound(res === 'bad' ? 'bad' : ch === ' ' ? 'space' : 'key'); if (res === 'bad') { X.bang(.15); GS.tone(170, .07, 'square', .03); $('g-box').classList.remove('oops'); void $('g-box').offsetWidth; $('g-box').classList.add('oops'); } }

  // ---------- The quest ----------
  const talk = $('g-talk'); let Q = null, drawn = '', pop = 0;
  const FOE = {
    smudge: (x, y, s, t, h) => smudge(x, y, s, t, h), echo(x, y, s, t, h) { const c = X.c, f = GS.calm() ? 0 : Math.sin(t * 7) * s * .1; for (let i = 1; i < 4; i++) { c.strokeStyle = '#6fe0d640'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, s * (.45 + i * .16 + (t * .4 % 1) * .12), 0, 7); c.stroke(); } for (const k of [-1, 1]) { c.fillStyle = '#4d3f78'; c.beginPath(); c.moveTo(x + k * s * .2, y - s * .1); c.lineTo(x + k * s * .85, y - s * .35 + f); c.lineTo(x + k * s * .7, y + s * .15 + f); c.lineTo(x + k * s * .2, y + s * .2); c.fill(); } robot(x, y, s * .62, '#7a62b8', '#4d3f78', 1, h); },
    crane(x, y, s, t, h) { const c = X.c, f = GS.calm() ? 0 : Math.sin(t * 5) * s * .16, tri = (color, ...p) => { c.fillStyle = h ? '#ffd0d0' : color; c.beginPath(); p.forEach(([a, b], i) => i ? c.lineTo(x + a * s, y + b * s) : c.moveTo(x + a * s, y + b * s)); c.fill(); }; tri('#c9d2e6', [-.1, 0], [.55, -.62 + f / s], [.3, .16]); tri('#ffffff', [-.35, .05], [.4, .02], [0, .4]); tri('#e3e9f5', [-.05, 0], [-.5, -.6 - f / s], [.24, .06]); tri('#b2bdd6', [-.3, .06], [-.74, -.24], [-.2, .2]); tri('#e5484d', [-.74, -.24], [-.94, -.12], [-.66, -.13]); rr(x - s * .62, y - s * .16, 6, 6, 2, '#14161d'); },
    worm(x, y, s, t, h) { for (let i = 4; i >= 0; i--) { const w = GS.calm() ? 0 : Math.sin(t * 3 + i) * s * .05; block(x - s * .2 + i * s * .24, y + s * .06 + w - (i ? 0 : s * .12), s * .34, s * .4, h ? '#fff' : i % 2 ? '#7cbf5a' : '#94d470', '#4d8a35', s * .12, 4); } const w = GS.calm() ? 0 : Math.sin(t * 3) * s * .05; for (const k of [-.12, .06]) { rr(x + k * s - 2, y + s * .02 + w, s * .13, s * .13, 5, '#fff'); rr(x + k * s, y + s * .06 + w, s * .06, s * .07, 2, '#14161d'); } block(x - s * .22, y - s * .2 + w, s * .36, s * .1, '#5a3a8a', '#3b2460', 3, 2); },
    eraser(x, y, s, t, h) { const w = GS.calm() ? 0 : Math.sin(t * 2) * 4; block(x - s * .46, y - s * .62 + w, s * .92, s * 1.1, h ? '#fff' : '#f3a6b8', '#c06a80', s * .12, 7); rr(x - s * .46, y - s * .02 + w, s * .92, s * .5, 4, '#3f6fd1'); for (const k of [-1, 1]) { rr(x + k * s * .2 - s * .1, y - s * .4 + w, s * .2, s * .19, 5, '#fff'); rr(x + k * s * .2 - s * .04, y - s * .32 + w, s * .1, s * .1, 3, '#14161d'); } rr(x - s * .2, y - s * .12 + w, s * .4, s * .06, 3, '#14161d'); txt('NO', x, y + s * .23 + w, s * .24, '#ffffff'); }, flood() {},
  };
  const show = (w, gone) => [...w.text].map((ch, i) => { const rub = i >= w.text.length - gone && i >= w.n; return `<i class="${i < w.n ? 'ok' : rub ? 'rub' : ''}">${rub ? '_' : ch === ' ' ? '&nbsp;' : esc(ch)}</i>`; }).join('');
  function tell() {   // the text and the words under the scene (only touched when something changed)
    const n = Q.node, f = Q.foe, h = (f ? '' : `<p>${esc(n.text)}</p>`) + `<div class="q-words ${f && f.def.line ? 'long' : ''}">` + Q.opts.map(w => `<span class="q-word ${w.block ? 'guard' : f ? 'hit' : ''} ${Q.target === w ? 'on' : ''}"><span aria-hidden="true">${w.block ? '🛡' : f ? f.def.line ? '⬆' : '⚔' : '⌨'}</span><b>${show(w, Q.gone(w))}</b>${w.say ? `<small>${esc(w.say)}</small>` : w.block ? '<small>stops one hit</small>' : f && f.def.twice ? `<small>${f.again ? 'once more!' : 'twice'}</small>` : ''}</span>`).join('') + '</div>'; if (h !== drawn) { drawn = h; talk.innerHTML = h; }
  }
  M.quest = {
    line: 'All letters have been stolen! Type the words you see to go on, to fight and to hide.', opts: () => levels(), go: () => save().quest ? 'Go on' : 'Play', more: () => save().quest ? '<button class="btn" id="q-new">↺ From the start</button>' : '',
    wire() { if ($('q-new')) $('q-new').onclick = () => { put({ quest: null }); X.begin(); }; }, preview() { this.make(); talk.innerHTML = drawn = ''; },
    make(s = save().quest) { Q = new G.Quest({ rnd: E.dice(TT.seed()), lang: TT.opts.lang, wpm: TT.average(), touch: TT.touch, level: LV(), save: s }); Q.ev = []; X.game = Q; }, start() { this.make(); drawn = ''; tell(); GS.say(Q.node.text); },
    step(dt) { Q.step(dt); pop = Math.max(0, pop - dt); this.events(); if (Q.foe && Q.foe.def.rub) tell(); },
    events() {
      const fx = X.W * .73, fy = this.h * .55;
      for (const [e, a] of Q.ev.splice(0)) {
        if (e === 'enter') { if (!Q.over) put({ quest: Q.save }); GS.say(Q.node.text); drawn = ''; } if (e === 'hit') { TT.sound(); if (TT.opts.sound === 'off') GS.tone(540, .05, 'triangle', .05); } if (e === 'miss') { GS.tone(180, .07, 'square', .035); pop = .15; }
        if (e === 'strike') { burst(fx, fy, '#ffc53d', 14); GS.tone(600, .12, 'square', .06, 0, 220); X.bang(.25); } if (e === 'shield') GS.tone(420, .16, 'triangle', .1, 0, 620); if (e === 'twice') GS.tone(620, .1, 'sine', .08); if (e === 'blocked') { GS.tone(300, .12, 'square', .07); say('Blocked!', '', .8); }
        if (e === 'hurt') { X.bang(.7); burst(X.W * .24, this.h * .6, '#e5484d', 12); GS.tone(150, .25, 'sawtooth', .09, 0, 70); GS.buzz(50); } if (e === 'fight') { GS.sfx('level'); say(Q.foe.def.name, Q.foe.def.line ? 'Type the line before the ink gets you' : Q.foe.def.rub ? 'It rubs out letters. Remember them!' : Q.foe.def.twice ? 'Every word twice' : 'Type the left word to hit, the right one to block', 1.8); } if (e === 'beaten') { burst(fx, fy, '#5b8def', 34, 1.4); GS.sfx('win'); }
      } tell(); if (Q.over) X.finish();
    },
    get h() { return Math.max(70, X.H - talk.offsetHeight); },
    key(ch, t) { if (!this.on) { this.on = true; GS.played('typing'); } Q.key(ch, t / 1000); this.events(); }, draws() { tell(); },
    draw(dt) {
      if (!Q) return; const h = this.h, t = X.clock, f = Q.foe, id = Q.node.foe; X.tall(h, () => {
        const g = sky(Q.node.place), W = X.W, s = Math.min(h * .34, W * .16, 100); if (f && f.id === 'flood') { const y = h * (1 - .75 * f.bar); rr(0, y, W, h - y, 0, '#23264fe0'); for (let i = 0; i < 6; i++) block(W * .3 + i * W * .07, g - i * h * .1, W * .08, h, '#b8bdcf', '#8d93ab', 3, 0); dot(W * (.34 + f.line * .12), g - s * .5 - f.line * h * .17, s * .8, 1, t); } else dot(W * .24, g - s * .5, s, 1, t);
        if (id && FOE[id] && id !== 'flood' && !Q.over) FOE[id](W * .73, g - s * .62, s * 1.25, t, f && f.hurt > .2); if (f && f.shield) { X.c.strokeStyle = '#5b8def'; X.c.lineWidth = 5; X.c.beginPath(); X.c.arc(W * .24, g - s * .5, s * .85, 0, 7); X.c.stroke(); }
        const z = Math.max(15, Math.min(20, W / 30)); for (let i = 0; i < Q.max; i++) txt('♥', 18 + i * z * 1.25, 20, z * 1.35, i < Q.hearts ? '#e5484d' : '#8a8f9f80', 'center', 700, 'sans-serif');
        if (f) { const w = Math.min(230, W * .36), x = W - w - 14; if (!f.def.line) { rr(x, 12, w, 15, 7, '#14161d70'); rr(x, 12, Math.max(8, w * f.hp / f.all), 15, 7, '#49b27d'); } rr(x, 31, w, 9, 4, '#14161d70'); rr(x, 31, Math.max(4, w * f.bar), 9, 4, f.bar > .7 ? '#e5484d' : '#ffab3d'); }
      }); parts(dt);
    },
    end() {
      this.on = false; if (Q.won) { const s = Q.stars, b = save(); put({ stars: Math.max(b.stars | 0, s), quest: null }); GS.best('typequest', s); GS.sfx('win'); GS.confetti(120); return card('The letters are home!', `<p class="big">${'★'.repeat(s)}${'☆'.repeat(3 - s)}</p><p>${esc(Q.node.text)}</p><p>${Q.acc}% right · ${Q.lost} ${Q.lost === 1 ? 'heart' : 'hearts'} lost</p>`, 'Once more'); }
      put({ quest: { ...Q.save, hearts: Q.max } }); GS.sfx('lose'); card('Out of hearts', '<p>Dot takes a deep breath. You go on from right here, with all hearts.</p><p class="muted">The shield word is short: type it when the orange bar is nearly full.</p>', 'Try again');
    }, share: () => Q && Q.won ? `⌨️ I brought back the lost letters with ${Q.stars} of 3 stars. Can you do it too?` : null,
  };

  // ---------- Two on one keyboard ----------
  let D = null; const COL = ['Blue', 'Orange'];
  M.duel = {
    get line() { return TT.touch ? 'This one needs a real keyboard: two people share it. Connect one, or play it on a computer.' : 'Blue types with the left half of the keyboard, orange with the right half. Pull three times to win.'; },
    preview() { D = new G.Duel({ board: TT.board, lang: TT.opts.lang, rnd: E.dice(TT.seed()) }); D.time = 0; X.game = D; }, start() { this.preview(); say('Fingers ready', 'Blue: left half. Orange: right half', 2.6); GS.played('typing'); },
    step(dt) { D.step(dt); D.time += dt; for (const [e, s] of D.ev.splice(0)) { if (e === 'go') { say('Pull!', '', .8); GS.sfx('level'); } if (e === 'hit') GS.tone(s ? 620 : 470, .05, 'triangle', .06); if (e === 'miss') GS.tone(s ? 200 : 150, .08, 'square', .04); if (e === 'word') { burst(X.W * (s ? .75 : .25), X.H * .3, s ? '#e5792c' : '#2f8fe0', 9); D.words2 = (D.words2 || 0) + 1; } if (e === 'round') { GS.sfx('win'); burst(X.W / 2, X.H * .8, '#7a5a3a', 26, 1.4); if (!D.over) say(`${COL[s]} pulls it over!`, `${D.wins[0]} : ${D.wins[1]}`, 2.4); } if (e === 'over') { X.finish(); return; } } },
    key(ch, t, code) { D.key(code, ch); }, draw(dt) { if (!D) return; tug(D.rope, D.words, D.n); for (const s of [0, 1]) for (let i = 0; i < D.goal; i++) rr(X.W * (s ? .75 : .25) - 27 + i * 20, 14, 14, 14, 4, i < D.wins[s] ? s ? '#e5792c' : '#2f8fe0' : '#8a8f9f60'); parts(dt); },
    end() { const w = D.wins[0] > D.wins[1] ? 0 : 1; GS.confetti(); GS.result('typeduel', 1); card(`${COL[w]} wins!`, `<p class="big">${D.wins[0]} : ${D.wins[1]}</p><p>Mistakes: blue ${D.miss[0]}, orange ${D.miss[1]}</p>`, 'Again'); }, share: () => null,
  };
})();
