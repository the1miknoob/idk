'use strict';
// Card Corner: the games against the computer on the table. The rules and the thinking are in rivals.js.
const Duel = (() => {
  const { Eights, Hearts, Battle, Pairs, One, suit, rank, val, worth21 } = Rivals, F = Felt, el = F.el, LV = { 1: 'Easy', 2: 'Medium', 3: 'Hard' }, rnd = Math.random;
  const MENU = {
    eights: ['Wild Eights', 'Get rid of all your cards first', LV, 'Play a card with the same suit or the same number.', ['Play a card that has the same suit or the same number as the open one.', 'An 8 always fits, and you choose the next suit.', 'A 2: the next player takes two cards, or adds another 2. A queen: the next one is skipped. An ace: the other way round.', 'Nothing fits? Take a card. The first one without cards wins. On hard you start with two cards more.']],
    hearts: ['Hearts', 'Take as few points as you can', LV, 'Follow the suit if you can. Hearts and the queen of spades are bad.', ['Everybody plays one card. You must play the suit that came first, if you have it.', 'The highest card of that suit takes all four. Every heart in there is 1 bad point, the queen of spades is 13.', 'Before a round you give three cards away. Give the bad ones.', 'When somebody has 50 points, the one with the fewest wins. Somebody takes all 26? Then all the others get them.']],
    battle: ['Battle', 'The higher card wins. Good for little ones', LV, 'Choose one of your three cards. The higher one takes both.', ['Choose one of your three cards. The other side has chosen already.', 'The higher card takes both. The ace is the highest.', 'Same number? The cards stay there, and the next winner takes them all.', 'After 26 rounds the one with more cards wins.']],
    pairs: ['Pairs', 'Remember where the cards are', LV, 'Turn over two cards. Same number? They are yours.', ['Turn over two cards. If they have the same number you keep them and go on.', 'If not, they turn back and it\'s the other one\'s turn.', 'The one with more pairs wins. Easy has 12 cards, medium 18, hard 24.']],
    twentyone: ['Twenty-one', 'Come close to 21, but not over it', LV, 'Take cards until you are close to 21. Over 21 loses the round.', ['Take cards one by one, or stop. Over 21 and the round is lost.', 'Jack, queen and king count 10. An ace counts 11, or 1 if 11 is too much.', 'The one closer to 21 gets a star. 21 with two cards gives two stars.', 'Five stars win. The table tells you how risky one more card is.']],
  };
  const D = { on: false, g: '', s: null, lv: 1, MENU }; let timer = 0, picked = [], wish = -1, show = null, touch = [], seats = [], acts = null, tags = [], keys = false, low = 0, top = 0;
  const later = (ms, f) => { clearTimeout(timer); const s = D.s; timer = setTimeout(() => { if (D.on && D.s === s) { if (document.querySelector('dialog[open], .overlay.show')) return later(400, f); f(); } }, ms); }, name = p => p ? Art.BOTS[p - 1][0] : 'You', label = c => Rules.nameOf(c);
  const hud = (a, b, c, d) => { const x = document.querySelectorAll('.bar .chip'); [[a, b], [c, d]].forEach(([l, v], i) => { x[i].firstChild.textContent = l; x[i].lastChild.textContent = v; }); };
  // buttons above your cards
  function keysRow(list) { acts.replaceChildren(...list.map(([t, f, gold, pic]) => { const b = document.createElement('button'); b.className = 'btn' + (gold ? ' gold' : ''); if (pic !== undefined) { b.innerHTML = `<svg viewBox="0 0 100 100" width="30" height="30" aria-hidden="true">${Art.suit(pic, 50, 50, 90)}</svg>`; b.setAttribute('aria-label', t); b.style.background = 'var(--card)'; } else b.textContent = t; b.onclick = () => { GS.sfx('click'); f(); }; return b; })); acts.style.bottom = low + 'px'; }
  const bubble = (p, t) => { const s = seats[p]; if (!s) return; s.querySelector('.bub').textContent = t; s.classList.add('talk'); clearTimeout(s.off); s.off = setTimeout(() => s.classList.remove('talk'), 1700); };
  function tag(i, x, y, t, cls = '') { let e = tags[i]; if (!e) { e = tags[i] = document.createElement('div'); el.append(e); } e.className = 'tagx ' + cls; e.textContent = t; e.hidden = t === ''; e.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; }

  // your cards at the bottom: one row, or two on small phones
  function hand(list, opt = {}) {
    const { W, H, cw, ch } = F, n = list.length, one = cw + (n - 1) * Math.max(cw * .5, 38) <= W - 12 || n < 6, rows = one ? [list] : [list.slice(0, Math.ceil(n / 2)), list.slice(Math.ceil(n / 2))]; low = ch * (one ? 1 : 1.66) + 24;
    rows.forEach((r, k) => { const st = r.length > 1 ? Math.min(cw * 1.06, (W - 12 - cw) / (r.length - 1)) : 0, x0 = (W - st * (r.length - 1) - cw) / 2, y = H - 8 - ch - (rows.length - 1 - k) * ch * .66; r.forEach((c, i) => { F.put(c, x0 + i * st, y - (picked.includes(c) ? 16 : 0), 300 + k * 30 + i); F.els[c].classList.toggle('dim', !!opt.ok && !opt.ok.includes(c)); }); });
  }
  const put = (c, x, y, z, down = true, deep = false, tilt = 0) => { F.els[c].classList.remove('dim'); F.put(c, x, y, z, { down, deep, tilt }); };
  const seatAt = p => { const n = seats.length - 1, k = n === 1 ? .5 : n === 2 ? (p - .5) / 2 : [.17, .5, .83][p - 1]; return [F.W * k, 34]; };
  const sorted = h => h.slice().sort((a, b) => [0, 1, 2, 3].indexOf(suit(a)) - [0, 1, 2, 3].indexOf(suit(b)) || val(a) - val(b));
  function tap3(list, names) { touch = list; F.settle(240); F.lineAt(low + 54); F.els.forEach((e, c) => { const i = list.indexOf(c); e.tabIndex = i < 0 ? -1 : 0; if (i < 0) { e.setAttribute('aria-hidden', 'true'); e.removeAttribute('aria-label'); } else { e.removeAttribute('aria-hidden'); e.setAttribute('aria-label', names ? names(c, i) : label(c)); } }); if (keys && list.length && (document.activeElement === document.body || el.contains(document.activeElement) && !acts.contains(document.activeElement))) F.els[list.includes(document.activeElement.card) ? document.activeElement.card : list[0]].focus({ preventScroll: true }); }
  function seatInfo(f) { seats.forEach((e, p) => { if (!e) return; const [x, y] = seatAt(p); e.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; const [t, on] = f(p); e.querySelector('.n').textContent = t; e.classList.toggle('turn', !!on); }); }

  const GAME = {
    eights: {
      bots: 2, start: () => Eights.start(rnd, 3, D.lv > 2 ? 2 : 0), size: () => Math.min(F.W / 7.3, (F.H - 84) / (F.W < 600 ? 3.1 : 2.35) / 1.4, 100),
      draw() {
        const s = D.s, { W, H, cw, ch } = F, mine = s.turn === 0 && s.win < 0, ok = Eights.legal(s, 0); seatInfo(p => [s.h[p].length + (s.h[p].length === 1 ? ' card' : ' cards'), s.turn === p]); hand(sorted(s.h[0]), { ok: mine ? ok : [] });
        const y = top + (H - low - 40 - top - ch) / 2, x = W / 2; s.stock.forEach((c, i) => put(c, x - cw * 1.25, y - (i > 9 ? 2 : 0), i + 1, true, i < s.stock.length - 2)); s.pile.forEach((c, i) => put(c, x + cw * .25, y, i + 1, false, i < s.pile.length - 4, (c * 37 % 11 - 5) * 1.6));
        s.h.forEach((h, p) => { if (p) h.forEach((c, i) => put(c, seatAt(p)[0] - cw / 2, 8, i, true, true)); }); tag(0, x + cw * 1.25 + 36, y + ch / 2, '', 'suitx'); tags[0].hidden = false; tags[0].innerHTML = `<svg viewBox="0 0 100 100" width="34" height="34">${Art.suit(s.suit, 50, 50, 84)}</svg>`; tags[0].setAttribute('role', 'img'); tags[0].setAttribute('aria-label', 'Suit now: ' + Rules.SUIT[s.suit]);
        hud('Your cards', s.h[0].length, 'Suit', Rules.SUIT[s.suit]); tap3(mine ? sorted(ok) : []); F.els[s.stock[s.stock.length - 1]] && F.els[s.stock[s.stock.length - 1]].classList.toggle('glow', false);
      },
      step() {
        const s = D.s; this.draw(); if (s.win >= 0) return over(s.win === 0, s.win ? `${name(s.win)} was faster this time. You had ${s.h[0].length} card${s.h[0].length > 1 ? 's' : ''} left.` : 'You got rid of all your cards!');
        const next = () => this.step(); if (s.turn) return keysRow([]), later(GS.calm() ? 500 : 850, () => { const p = s.turn, b = Eights.bot(s, D.lv, rnd); if (b) { Eights.play(s, b.c, b.wish); F.snd.place(); const r = rank(b.c); bubble(p, r === 7 ? 'I want ' + Rules.SUIT[s.suit] + '!' : r === 1 ? 'Two for you!' : r === 11 ? 'Skip!' : r === 0 ? 'Other way!' : s.h[p].length === 1 ? 'Last card!' : ''); if (!seats[p].querySelector('.bub').textContent) seats[p].classList.remove('talk'); GS.say(`${name(p)} plays the ${label(b.c)}`); } else if (s.drew) Eights.pass(s); else { const g = Eights.take(s, rnd); F.snd.draw(); bubble(p, g.length > 1 ? `Oh no, ${g.length}!` : 'Hmm…'); } next(); });
        const ok = Eights.legal(s, 0), take = () => { const g = Eights.take(s, rnd); F.snd.draw(); GS.say('You got ' + g.map(label).join(', ')); next(); };
        keysRow(s.owe ? [[`Take ${s.owe} cards`, take, !ok.length]] : s.drew ? [['Keep it', () => { Eights.pass(s); next(); }]] : ok.length ? [] : [['Take a card', take, true]]); this.take = s.owe || !s.drew ? take : null; if (s.owe && ok.length) F.line('Add a 2, or take the cards.');
      },
      tap(c) { const s = D.s; if (s.stock.includes(c)) return this.take && s.turn === 0 ? (Eights.legal(s, 0).length && !s.owe ? F.line('You have a card that fits.') : this.take()) : 0; if (!s.h[0].includes(c) || s.turn) return; if (!Eights.fits(s, c)) { F.no(c); F.snd.no(); return F.line(s.owe ? 'Only a 2 helps now, or take the cards.' : `You need ${Rules.SUIT[s.suit]}, ${rank(s.pile[s.pile.length - 1]) === 7 ? '' : 'a ' + Rules.LONG[rank(s.pile[s.pile.length - 1])] + ' '}or an 8.`); }
        const go = w => { Eights.play(s, c, w); F.snd.place(); this.step(); }; if (rank(c) !== 7 || s.h[0].length === 1) return go(); picked = [c]; this.draw(); picked = []; F.line('Which suit do you want?', 4000); keysRow([0, 1, 2, 3].map(k => [Rules.SUIT[k], () => go(k), false, k])); const b = acts.querySelector('button'); if (keys) b.focus(); },
    },
    hearts: {
      bots: 3, start: () => Hearts.start(rnd, 50), size: () => Math.min(F.W / 7.3, (F.H - 80) / (F.W < 600 ? 3.75 : 2.95) / 1.4, 96),
      draw() {
        const s = D.s, { W, H, cw, ch } = F, mine = s.phase === 'play' && s.turn === 0 && s.t.length < 4, ok = mine ? Hearts.legal(s, 0) : []; seatInfo(p => [`${s.total[p] + (s.phase === 'play' ? s.got[p] : 0)} points`, s.phase === 'play' && s.turn === p && s.t.length < 4]);
        hand(sorted(s.h[0]), s.phase === 'give' ? {} : { ok }); s.h.forEach((h, p) => { if (p) h.forEach((c, i) => put(c, seatAt(p)[0] - cw / 2, 8, i, true, true)); });
        const x = W / 2 - cw / 2, a = top + 4, b = H - low - 8 - ch, gap = Math.max(0, Math.min(ch * 1.05, b - a)), mid = a + (b - a) / 2, P = [[x, a + gap / 2 + (b - a) / 2 - 0], [x - cw * 1.25, mid], [x, mid - gap / 2], [x + cw * 1.25, mid]]; P[0][1] = mid + gap / 2; const inT = s.t.map(t => t[1]);
        s.t.forEach(([p, c], i) => put(c, P[p][0], P[p][1], 100 + i, false)); s.out.forEach((o, c) => { if (o && !inT.includes(c)) { const w = this.home ? this.home[c] : 1; put(c, w ? seatAt(w)[0] - cw / 2 : W / 2 - cw / 2, w ? 8 : H + 20, c, true, true); } });
        hud('Your points', s.total[0] + (s.phase === 'play' ? s.got[0] : 0), 'Round', s.no + 1); tap3(s.phase === 'give' ? sorted(s.h[0]) : ok, c => label(c) + (picked.includes(c) ? ', chosen' : ''));
      },
      step() {
        const s = D.s; this.home = this.home || {}; this.draw();
        if (s.phase === 'give') { const to = name(Hearts.to(s)); if (!picked.length) F.line(`Choose three cards for ${to}. The bad ones!`, 4500); keysRow(picked.length === 3 ? [[`Give to ${to}`, () => { const g = [picked, ...[1, 2, 3].map(p => Hearts.pass3(s, p))]; picked = []; F.line(''); Hearts.give(s, g); F.snd.draw(); keysRow([]); this.step(); }, true]] : []); return; }
        keysRow([]); if (s.phase === 'score' || s.phase === 'end') return this.score();
        if (s.t.length === 4) return later(950, () => { const cs = s.t.map(t => t[1]), n = cs.reduce((k, c) => k + Rivals.pts(c), 0), w = Hearts.sweep(s); cs.forEach(c => { this.home[c] = w; }); if (n) { if (w) bubble(w, n > 12 ? 'Oh no, the queen!' : n > 1 ? `Ouch, ${n}!` : 'Ouch!'); else { GS.sfx(n > 12 ? 'hit' : 'error'); F.line(`You got ${n} point${n > 1 ? 's' : ''}.`); } } else F.snd.draw(); GS.say(`${name(w)} ${w ? 'takes' : 'take'} the cards`); this.step(); });
        if (s.turn) return later(s.t.length ? 480 : 700, () => { const p = s.turn, c = Hearts.bot(s, D.lv, rnd); Hearts.play(s, c); F.snd.place(); GS.say(`${name(p)}: ${label(c)}`); this.step(); });
      },
      tap(c) { const s = D.s; if (!s.h[0].includes(c)) return; if (s.phase === 'give') { if (picked.includes(c)) picked = picked.filter(x => x !== c); else if (picked.length < 3) picked.push(c); else return F.line('Three are enough. Tap one to take it back.'); GS.sfx('click'); return this.step(); } if (s.phase !== 'play' || s.turn || s.t.length > 3) return;
        if (!Hearts.play(s, c)) { F.no(c); F.snd.no(); return F.line(s.t.length ? (Hearts.legal(s, 0).every(x => suit(x) === suit(s.t[0][1])) ? `You have to play ${Rules.SUIT[suit(s.t[0][1])]}, because you have some.` : 'No points in the very first round.') : s.out.every(x => !x) ? 'The 2 of clubs starts.' : 'You can\'t start with hearts yet.'); } F.snd.place(); this.step(); },
      score() { const s = D.s, end = s.phase === 'end', order = [0, 1, 2, 3].sort((a, b) => s.total[a] - s.total[b]), rows = order.map(p => `<tr><th>${name(p)}</th><td>${s.got[p] ? '+' + s.got[p] : '0'}</td><td><b>${s.total[p]}</b></td></tr>`).join(''), t = `<table class="nums"><tr><td></td><td>This round</td><td>All</td></tr>${rows}</table>`; if (end) return over(s.win === 0, s.win ? `${name(s.win)} has the fewest points.` : 'You have the fewest points!', t); card(`<h2>${s.moon >= 0 ? (s.moon ? name(s.moon) + ' took all 26!' : 'You took all 26! Great trick!') : 'Round ' + (s.no + 1)}</h2>${t}<div class="row" style="margin-top:12px"><button class="btn gold" data-do="next">Next round</button></div>`); },
      next() { Hearts.deal(D.s, rnd); picked = []; this.home = {}; this.step(); },
    },
    battle: {
      bots: 1, start: () => Battle.start(rnd), size: () => Math.min(F.W / 4.4, (F.H - 70) / 3.35 / 1.4, 120),
      draw() {
        const s = D.s, { W, H, cw, ch } = F, x = W / 2, y = top + (H - 16 - top - ch * 2) / 2 + ch * .1; low = ch + 26; seatInfo(() => [`${s.won[1].length} cards`, false]); hand(s.h[0]);
        s.h[1].concat(s.d[1]).forEach((c, i) => put(c, seatAt(1)[0] - cw / 2, 0, i, true, true)); s.d[0].forEach((c, i) => put(c, 8, H - 8 - ch, i, true, i < s.d[0].length - 2)); s.won.forEach((l, p) => l.forEach((c, i) => { if (!show || !show.cs.includes(c)) put(c, W - cw - 8, p ? top - 4 : H - 8 - ch, i, true, i < l.length - 2); }));
        s.mid.forEach((c, i) => { if (!show || !show.cs.includes(c)) put(c, x - cw * .5 + (i % 2 ? 1 : -1) * cw * .62, y - 7 * (s.mid.length - i >> 1), 40 + i, false, false, i % 2 ? 4 : -4); }); if (s.theirs >= 0) put(s.theirs, x + cw * .12, y, 100, true); if (show) show.cs.forEach((c, i) => put(c, x - cw * .5 + (i ? 1 : -1) * cw * .62, y, 100 + i, false));
        tag(0, W - cw / 2 - 8, H - 12 - ch - 12, s.won[0].length ? s.won[0].length + ' won' : ''); hud('You', s.won[0].length, name(1), s.won[1].length); tap3(s.win < 0 && !show ? s.h[0] : []); F.lineAt(H - y + 9);   // (the message never covers the cards in the middle)
      },
      step() { const s = D.s; if (s.win < 0 && s.theirs < 0) Battle.lay(s, D.lv, rnd); this.draw(); if (s.win >= 0) over(s.win === 0, s.win === 2 ? 'Both have 26 cards. That almost never happens!' : `${s.won[0].length} cards for you, ${s.won[1].length} for ${name(1)}.`); },
      tap(c) { const s = D.s; if (show || !s.h[0].includes(c)) return; const t = s.theirs, w = Battle.play(s, c); if (w === null) return; show = { cs: [c, t] }; const theirs = s.theirs; this.draw(); F.snd.place(); const words = w < 0 ? 'Same number! The next one takes them all.' : w ? `${name(1)} takes them.` : 'You take them!'; setTimeout(() => { if (D.s === s) { if (!w) GS.sfx('point'); else F.snd.no(); F.line(`${label(c)[0].toUpperCase() + label(c).slice(1)} against ${label(t)}. ${words}`, 1500); } }, 330); later(w < 0 ? 1500 : 1250, () => { show = null; F.snd.draw(); this.step(); }); },
    },
    pairs: {
      bots: 1, start: () => Pairs.start(rnd, D.lv),
      size() { const n = D.s.c.length, h = F.H - 66; let best = 0; for (let c = 3; c <= n; c++) { const r = Math.ceil(n / c), w = Math.min((F.W - 12) / (c * 1.1), (h - 8) / (r * 1.1) / 1.4, 118); if (w > best) { best = w; this.cols = c; } } return best; },
      draw() { const s = D.s, { W, cw, ch } = F, n = s.c.length, C = this.cols, r = Math.ceil(n / C), gx = cw * 1.1, gy = ch * 1.1, x0 = (W - gx * C + cw * .1) / 2, y0 = 62 + (F.H - 62 - gy * r) / 2; seatInfo(p => [`${s.got[1]} pair${s.got[1] === 1 ? '' : 's'}`, s.turn === p]);
        s.c.forEach((f, i) => { const g = s.gone[i]; put(i, g < 0 ? x0 + (i % C) * gx : g ? seatAt(1)[0] - cw / 2 : W / 2 - cw / 2, g < 0 ? y0 + (i / C | 0) * gy : g ? -ch : F.H + 20, i + 1, !(s.open.includes(i) || g >= 0), false); }); hud('You', s.got[0], name(1), s.got[1]); tap3(s.turn === 0 && s.win < 0 ? s.c.map((_, i) => i).filter(i => s.gone[i] < 0 && !s.open.includes(i)) : [], (c, i) => `Card ${c + 1}, closed`); },
      step() { const s = D.s; this.draw(); if (s.win >= 0) return over(s.win === 0, s.win === 2 ? 'The same number of pairs for both.' : `${s.got[0]} pairs for you, ${s.got[1]} for ${name(1)}. You turned over cards ${s.tries} times.`);
        if (s.open.length === 2) return later(1050, () => { const hit = Pairs.close(s); if (hit) GS.sfx('pop'); else F.snd.draw(); if (hit && !s.turn) GS.say('A pair for you'); this.step(); }); if (s.turn) later(750, () => { const i = Pairs.bot(s, rnd); Pairs.flip(s, i, D.lv, rnd); F.snd.place(); GS.say(`${name(1)} turns over the ${label(s.c[i])}`); this.step(); }); },
      tap(i) { const s = D.s; if (s.turn || !Pairs.flip(s, i, D.lv, rnd)) return; F.snd.place(); GS.say(label(s.c[i])); this.step(); },
    },
    twentyone: {
      bots: 1, start: () => One.start(rnd), size: () => Math.min(F.W / 4.3, (F.H - 150) / 2.3 / 1.4, 118),
      draw() {
        const s = D.s, { W, H, cw, ch } = F, line = (l, y, z) => { const st = l.length > 1 ? Math.min(cw * 1.08, (W - 110 - cw) / (l.length - 1)) : 0; l.forEach((c, i) => put(c, (W - st * (l.length - 1) - cw) / 2 + i * st, y, z + i, z === 1 && i === 1 && s.phase === 'me')); return (W + st * (l.length - 1) + cw) / 2; }; low = 12;
        const y1 = 60, y2 = Math.min(H - 74 - ch, y1 + ch * 1.3 + (H - 74 - ch - y1 - ch * 1.3) * .75), a = line(s.h[1], y1, 1), b = line(s.h[0], y2, 60); s.d.forEach((c, i) => put(c, W > 600 ? W - cw - 12 : W - cw * .4, W > 600 ? 12 : -ch * .5, i, true, i < s.d.length - 1)); const stars = n => '★'.repeat(Math.min(5, n)) + '☆'.repeat(Math.max(0, 5 - n));
        seatInfo(() => [stars(s.stars[1]), s.phase === 'bot']); tag(0, Math.min(W - 26, b + 26), y2 + ch / 2, String(worth21(s.h[0])), worth21(s.h[0]) > 21 ? 'sum over' : 'sum'); tag(1, Math.min(W - 26, a + 26), y1 + ch / 2, s.phase === 'me' ? '?' : String(worth21(s.h[1])), worth21(s.h[1]) > 21 && s.phase !== 'me' ? 'sum over' : 'sum'); hud('Your stars', s.stars[0], name(1), s.stars[1]);
        tag(2, W / 2, y2 - 20, s.phase === 'me' ? `${Math.round(One.risk(s) * 100)} of 100 cards would be too much` : s.phase === 'done' ? (s.last < 0 ? 'Same for both: no star' : s.last ? `${name(1)} gets the star` : 'The star is yours!') : ''); tap3([]); F.lineAt(Math.max(12, H - y2 + 40));
      },
      step() { const s = D.s; this.draw(); if (s.phase === 'me') return keysRow([['One more card', () => { One.more(s); F.snd.place(); GS.say(`${label(s.h[0][s.h[0].length - 1])}. You have ${worth21(s.h[0])}`); this.step(); }, true], ['Stop here', () => { One.stop(s); this.step(); }]]); keysRow([]);
        if (s.phase === 'bot') return later(900, () => { if (One.bot(s, D.lv)) { One.more(s); F.snd.place(); } else One.stop(s); this.step(); }); if (s.last === 0) GS.sfx('point'); else if (s.last === 1) F.snd.no(); GS.say(`You have ${worth21(s.h[0])}, ${name(1)} has ${worth21(s.h[1])}`);
        if (s.win >= 0) return later(1300, () => over(s.win === 0, `${s.stars[0]} stars for you, ${s.stars[1]} for ${name(1)}, after ${s.round} rounds.`)); keysRow([['Next round', () => { One.deal(s, rnd); F.snd.draw(); this.step(); }, true]]); },
      tap() {},
    },
  };
  function over(won, text, more = '') {
    const n = numbers(D.g + D.lv), tie = D.s.win === 2 && (D.g === 'battle' || D.g === 'pairs'); delete saves[D.g]; D.done = true; if (won) { n.w++; n.s++; n.b = Math.max(n.b, n.s); data.wins++; GS.best('card-corner', data.wins); GS.result('card-won', 1); GS.sfx('win'); if (!GS.calm()) GS.confetti(); } else { if (!tie) n.s = 0; GS.sfx('lose'); } keep(); store(); const s = D.s;
    setTimeout(() => { if (D.on && D.s === s) card(`<h2>${won ? '🏆 You won!' : tie ? 'A draw!' : 'Not this time'}</h2><p>${text}</p>${more}<div class="row" style="margin-top:12px"><button class="btn gold" data-do="fresh">Play again</button>${won && D.lv < 3 ? `<button class="btn" data-do="harder">Harder: ${LV[D.lv + 1]}</button>` : !won && D.lv > 1 ? `<button class="btn" data-do="easier">Easier: ${LV[D.lv - 1]}</button>` : ''}<button class="btn" data-do="menu">All games</button></div>`); }, 900);
  }
  const whole = l => l.length === 52 && new Set(l).size === 52 && l.every(c => c >= 0 && c < 52), okay = (g, s) => { try { return s.g === g && (g === 'eights' ? whole([...s.h.flat(), ...s.pile, ...s.stock]) && s.h.length === 3 && s.win < 0 : g === 'hearts' ? whole([...s.h.flat(), ...s.out.map((o, c) => o ? c : -1).filter(c => c >= 0)]) && s.total.length === 4 && ['give', 'play', 'score'].includes(s.phase) : g === 'battle' ? whole([...s.d.flat(), ...s.h.flat(), ...s.mid, ...s.won.flat(), ...(s.theirs >= 0 ? [s.theirs] : [])]) : g === 'pairs' ? s.c.length > 11 && s.c.length === s.gone.length && s.win < 0 : whole([...s.d, ...s.h.flat()]) && s.win < 0); } catch (e) { return false; } };
  function start(g, lv) {
    clearTimeout(timer); const old = lv ? null : saves[g]; D.on = true; D.g = g; D.done = false; D.lv = lv || (old && LV[old.lv] ? old.lv : data.kind[g]) || 1; data.kind[g] = D.lv; picked = []; show = null; GAME[g].home = {};
    tools([['❓', 'How to play', 'rules', ''], ['🔄', 'New', 'new', 'N'], ['🎨', 'Looks', 'looks', ''], ['🃏', 'All games', 'menu', '']]); $('tools').style.gridTemplateColumns = 'repeat(4, minmax(0, 1fr))'; if (matchMedia('(orientation: landscape) and (max-height: 520px)').matches) $('tools').style.gridTemplateColumns = ''; $('gname').innerHTML = `${MENU[g][0]}<small>${LV[D.lv]}</small>`; $('gname').title = ''; $('play').classList.add('duel'); $('overlay').classList.remove('show');
    D.s = old && okay(g, old.s) ? old.s : null; const isNew = !D.s; if (isNew) { D.s = GAME[g].start(); numbers(g + D.lv).p++; keep(); } GS.played('card-corner');
    F.numbers = F.plain = false; F.make(g === 'pairs' ? D.s.c : [...Array(52).keys()]); seats = [null]; tags = []; for (let p = 1; p <= GAME[g].bots; p++) { const e = document.createElement('div'); e.className = 'seat'; e.innerHTML = `${Art.bot(p - 1)}<span><b>${name(p)}</b><small class="n"></small></span><i class="bub"></i>`; el.append(e); seats[p] = e; } acts = document.createElement('div'); acts.className = 'acts'; el.append(acts);
    F.fit(); fitCards(); F.still(() => F.els.forEach((e, c) => F.put(c, F.W / 2 - F.cw / 2, F.H / 2 - F.ch / 2, c, { down: true }))); requestAnimationFrame(() => requestAnimationFrame(() => { if (D.on && D.g === g) { GAME[g].step(); F.settle(260); if (isNew && data.tips[g] < 2) { data.tips[g]++; keep(); F.line(MENU[g][3], 5000); } } }));
  }
  function fitCards() { top = 74; low = 100; F.size(Math.floor(GAME[D.g].size())); }
  const again = lv => { const n = numbers(D.g + D.lv); if (!D.done) n.s = 0; delete saves[D.g]; start(D.g, lv); };
  Object.assign(D, {
    start, stop() { D.save(); D.on = false; clearTimeout(timer); }, resize() { if (!D.on) return; F.fit(); fitCards(); F.still(() => { GAME[D.g].draw(); acts.style.bottom = low + 'px'; }); F.settle(50); },
    save() { if (D.on && !D.done && D.s) saves[D.g] = { s: JSON.parse(JSON.stringify(D.s)), lv: D.lv, at: Date.now() }; },
    key(e) {
      const k = e.key; if (e.ctrlKey || e.metaKey || e.altKey) return false; const cur = document.activeElement && touch.indexOf(document.activeElement.card), dir = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -(GAME[D.g].cols && D.g === 'pairs' ? GAME[D.g].cols : 1), ArrowDown: D.g === 'pairs' ? GAME[D.g].cols : 1 }[k]; keys = true;
      if (dir && touch.length) { const i = cur < 0 || cur === undefined ? 0 : (cur + dir + touch.length) % touch.length; F.els[touch[i]].focus({ preventScroll: true }); return true; }
      if ((k === 'Enter' || k === ' ') && document.activeElement && document.activeElement.card >= 0) { GAME[D.g].tap(document.activeElement.card); return true; } if (k.toLowerCase() === 'd' && D.g === 'eights' && GAME.eights.take && !D.s.turn) { GAME.eights.tap(D.s.stock[D.s.stock.length - 1]); return true; } if (k.toLowerCase() === 'n') { D.DO.new(); return true; } return false;
    },
    DO: { fresh: () => again(D.lv), harder: () => again(D.lv + 1), easier: () => again(D.lv - 1), next: () => GAME[D.g].next(), new: () => dialog('New game', `<div class="seg" style="margin-bottom:12px">${[1, 2, 3].map(x => `<button data-v="${x}" class="${x === D.lv ? 'on' : ''}">${LV[x]}</button>`).join('')}</div><div class="row"><button class="btn gold" data-do="deal">New game</button></div>`), deal: () => { const on = document.querySelector('dialog .seg .on'); again(on ? +on.dataset.v : D.lv); } },
  });
  el.addEventListener('click', e => { if (!D.on || D.done) return; if (e.detail) keys = false; const c = e.target.closest('.pc'); if (c) GAME[D.g].tap(c.card); });
  return D;
})();
