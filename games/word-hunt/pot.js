// Letter pot: make as many words as you can from six letters. Bronze is enough for the day, gold is for word fans.
'use strict';
// one six-letter word a day (made and checked by a program); its letters go into the pot
WH.POTS = /*POTS*/'shield frozen basket waiter thread mother return glider budget shrimp timber powder theory salmon ground splash gravel knight nearby reduce switch cinema nature update gather muscle donkey safari singer goblin growth bronze tablet forest mobile normal modern arrive female insect repeat golden hidden spirit online recipe income sleepy relief cousin violet branch island kidney closet bridge fourth effort strong record amount dollar breath faucet camera helmet barrel wooden marble seesaw reason magnet meadow farmer appear safety handle active target custom father ripple poison dancer report chosen carrot empire finger silver credit crayon result parade danger triple drawer second across answer rabbit sister palace prince sponge sticky crispy forget broken desert market street travel easily dragon border polite candle entire flower minute artist single inside sudden legend spider orange planet select detail secret driver escape blouse talent riddle hunger create string belong middle throne garlic narrow smooth castle person honest statue random option remote ladder ballet spring rescue supper tennis charge lawyer melody cruise silent wonder design oyster editor patrol season prison script nation advice thanks leader sunset friend double beaver lesson summer beyond asleep cereal badger almost simple notice shower health action tissue dinner repair winter weight barber stolen warmth'/*END*/.split(' ');
WH.potWords = (seed, lists) => { const have = {}; for (const l of seed) have[l] = (have[l] || 0) + 1; const fits = w => { const n = {}; for (const l of w) if ((n[l] = (n[l] || 0) + 1) > (have[l] || 0)) return false; return true; }; return [3, 4, 5, 6].flatMap(n => [...lists[n]].filter(fits)); };
WH.potPoints = w => [0, 0, 0, 1, 2, 4, 8][w.length];   // ✏️ EDIT: points for 3, 4, 5 and 6 letters
WH.potMedals = [.14, .36, .62];   // ✏️ EDIT: how much of all the points bronze, silver and gold need
WH.games.pot = c => {
  const { E, btn } = WH, seed = WH.POTS[c.no % WH.POTS.length], st = c.saved, all = WH.potWords(seed, WH.common).sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
  const total = all.reduce((n, w) => n + WH.potPoints(w), 0), need = WH.potMedals.map(p => Math.ceil(total * p)), NAMES = ['Bronze', 'Silver', 'Gold'];
  st.w = (Array.isArray(st.w) ? st.w : []).filter(w => typeof w === 'string' && WH.ok[w.length] && WH.ok[w.length].has(w) && WH.potWords(seed, { 3: [], 4: [], 5: [], 6: [], [w.length]: [w] }).length);
  let order = WH.mix([0, 1, 2, 3, 4, 5], WH.rng(c.no + 5)), used = [], over = false;
  if (order.map(i => seed[i]).join('') === seed) order.reverse();
  const points = () => st.w.reduce((n, w) => n + WH.potPoints(w), 0), stars = () => need.filter(n => points() >= n).length, known = () => st.w.filter(w => all.includes(w)).length;
  const short = () => `${st.w.length} words`;

  // the bar with its three medals, the word you're making, the pot, the words you found
  const bar = E('div', 'pot-bar'), fill = E('i'), num = E('b', 'pot-num'), word = E('div', 'pot-word'), pot = E('div', 'pot'), found = E('div', 'pot-found');
  bar.append(fill, ...need.map((n, i) => { const m = E('span', 'medal m' + i, ['🥉', '🥈', '🥇'][i]); m.style.left = n / need[2] * 100 + '%'; m.title = `${NAMES[i]}: ${n} points`; return m; }));
  const keys = [0, 1, 2, 3, 4, 5].map(i => { const b = E('button', 'pot-key'); b.type = 'button'; b.dataset.i = i; pot.append(b); return b; });
  const mixKey = E('button', 'pot-mix', '🔀'); mixKey.type = 'button'; mixKey.setAttribute('aria-label', 'Shuffle the letters'); mixKey.title = 'Shuffle (Space)'; pot.append(mixKey);
  c.play.append(num, bar, word, pot);
  const row = E('div', 'row'); row.append(btn('⌫ Delete', '', () => key('Backspace')), btn('✓ Enter', 'primary', () => key('Enter')), btn("🏁 I'm done", '', () => end())); found.setAttribute('aria-label', 'Words you found'); c.side.append(row, found);

  function render() {
    const p = points(), s = stars();
    num.textContent = `${p} points · ${s < 3 ? `${NAMES[s]} at ${need[s]}` : 'Gold! Can you find them all?'}`;
    fill.style.width = Math.min(100, p / need[2] * 100) + '%'; bar.querySelectorAll('.medal').forEach((m, i) => m.classList.toggle('won', i < s));
    word.replaceChildren(...(used.length ? used.map(i => E('i', 'tile typed', seed[i])) : [E('span', 'muted', st.w.length ? 'Tap or drag over the letters' : 'Drag over the letters to make a word')]));
    keys.forEach((b, i) => { const l = order[i]; b.textContent = seed[l]; b.classList.toggle('used', used.includes(l)); b.setAttribute('aria-pressed', used.includes(l)); });
    const by = n => st.w.filter(w => w.length === n);
    found.replaceChildren(...[6, 5, 4, 3].filter(n => by(n).length || all.some(w => w.length === n)).map(n => { const d = E('p', '', ''); d.append(E('small', '', `${n} letters ${by(n).filter(w => all.includes(w)).length}/${all.filter(w => w.length === n).length}`), ...by(n).map(w => E('span', all.includes(w) ? '' : 'extra', w))); return d; }));
  }
  const say = t => { c.line(t); };
  function add(l) { if (over || used.includes(l) || used.length >= 6) return; used.push(l); render(); GS.tone(330 + used.length * 55, .07, 'triangle', .1); }
  function enter() {
    const w = used.map(i => seed[i]).join(''); used = [];
    if (w.length < 3) { render(); return w && WH.shake(word, 'Words need 3 letters or more'); }
    if (st.w.includes(w)) { render(); return WH.shake(word, `You already have ${w.toUpperCase()}`); }
    if (!WH.ok[w.length].has(w)) { render(); return WH.shake(word, `${w.toUpperCase()} isn't in my list`); }
    const before = stars(), p = WH.potPoints(w), extra = !all.includes(w); c.began(); st.w.push(w); c.save(); const now = stars(); render();
    const fly = E('b', 'fly', '+' + p); word.append(fly); setTimeout(() => fly.remove(), 900); GS.sfx(w.length === 6 ? 'level' : w.length > 4 ? 'clear' : 'point');
    say(w.length === 6 ? `${w.toUpperCase()} uses all six letters! ${WH.mean[w] ? 'It means: ' + WH.mean[w] : ''}` : extra ? `${w.toUpperCase()} is a rare one. Bonus!` : WH.mean[w] ? `${w.toUpperCase()}: ${WH.mean[w]}` : `${w.toUpperCase()}, +${p}`);
    if (now > before) { c.mark(now, short()); GS.toast(`${['🥉', '🥈', '🥇'][now - 1]} ${NAMES[now - 1]}!${now === 1 && c.kind === 'daily' ? ' Good for today.' : ''}`, 2200); GS.sfx('win'); if (now === 3) GS.confetti(); } else if (now) c.mark(now, short());
    if (all.every(x => st.w.includes(x))) end();
  }
  function end(again) {
    if (over) return; if (!st.w.length && !again) return GS.toast('Find at least one word first');
    over = true; const miss = all.filter(w => !st.w.includes(w)).reverse(), s = stars();
    c.end({ stars: s, short: short(), again, title: `${s ? NAMES[s - 1] + '! ' : ''}${known()} of ${all.length} words`, words: [seed], note: miss.length ? 'You missed: ' + miss.slice(0, 26).join(', ') + (miss.length > 26 ? ` and ${miss.length - 26} more` : '') : 'You found every single one!' });
  }
  // drag over the letters, or tap them one by one
  let drag = null;
  pot.addEventListener('pointerdown', e => { const b = e.target.closest('.pot-key'); if (!b) return; e.preventDefault(); drag = { n: 1 }; const l = order[+b.dataset.i]; if (used[used.length - 1] === l) { used.pop(); drag = null; return render(); } drag.from = used.length; add(l); });
  const move = e => { if (!drag) return; const b = document.elementFromPoint(e.clientX, e.clientY), k = b && b.closest && b.closest('.pot-key'); if (!k) return; const l = order[+k.dataset.i]; if (used[used.length - 2] === l && drag.n > 1) { used.pop(); drag.n--; render(); } else if (!used.includes(l)) { if (drag.n === 1 && drag.from) used = used.slice(-1); add(l); drag.n++; } };
  const up = () => { if (drag && drag.n > 1) enter(); drag = null; };
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); c.off(() => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); });
  pot.addEventListener('click', e => { const b = e.target.closest('.pot-key'); if (b && !e.detail) add(order[+b.dataset.i]); });   // (Enter on a focused letter)
  const mix = () => { order = WH.mix(order, n => Math.floor(Math.random() * n)); pot.classList.remove('stir'); void pot.offsetWidth; pot.classList.add('stir'); render(); GS.sfx('place'); };
  mixKey.addEventListener('click', mix);
  function key(k) {
    if (over) return false;
    if (k === 'Enter') enter(); else if (k === 'Backspace') { used.pop(); render(); } else if (k === ' ') mix(); else if (k === 'Escape') { used = []; render(); }
    else if (/^[a-z]$/.test(k)) { const l = order.find(i => seed[i] === k && !used.includes(i)); if (l == null) { if (!seed.includes(k)) WH.shake(word, `There is no ${k.toUpperCase()} in the pot`); } else add(l); } else return false;
    return true;
  }
  render(); if (st.done) end(true);
  return { key, hint() {
    const w = [...all].reverse().find(x => !st.w.includes(x) && x.length < 6) || seed; if ((st.k || 0) >= 3) return GS.toast('Three hints is all you get');
    st.k = (st.k || 0) + 1; c.save(); say(`Try a word with ${w.length} letters: it starts with ${w[0].toUpperCase()}${w.length > 3 ? w[1].toUpperCase() : ''} and ends with ${w[w.length - 1].toUpperCase()}.`); GS.sfx('point');
  } };
};
