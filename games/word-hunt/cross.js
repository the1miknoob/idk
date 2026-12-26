// Mini crossword: the clue on top, the squares below. A finished word turns green, so you always know that you're right.
'use strict';
WH.games.cross = c => {
  const { E } = WH, sol = WH.CROSS[c.no % WH.CROSS.length], S = Math.sqrt(sol.length), st = c.saved, at = [...Array(S * S).keys()], white = i => sol[i] !== '.';
  // the words: across first, then down, with their little numbers
  const words = [], numbers = {}; let num = 0;
  for (const i of at) if (white(i)) {
    const x = i % S, y = Math.floor(i / S), runs = [[1, x && white(i - 1), S - x], [S, y && white(i - S), S - y]].map(([d, before, room], down) => { const cells = []; if (!before) for (let k = 0; k < room && white(i + k * d); k++) cells.push(i + k * d); return cells.length > 2 && { down, cells }; }).filter(Boolean);
    if (runs.length) { numbers[i] = ++num; for (const r of runs) { const w = r.cells.map(k => sol[k]).join(''); words.push({ ...r, num, w, clue: WH.mean[w] || '…' }); } }
  }
  words.sort((a, b) => a.down - b.down || a.num - b.num);
  st.g = Array.isArray(st.g) && st.g.length === S * S ? st.g.map((l, i) => white(i) && /^[a-z]$/.test(l) ? l : '') : at.map(() => '');
  const right = w => w.cells.every(k => st.g[k] === sol[k]), full = w => w.cells.every(k => st.g[k]), has = (i, down) => words.find(w => w.down === down && w.cells.includes(i));
  let word = words.find(w => !right(w)) || words[0], cell = word.cells.find(k => !st.g[k]) ?? word.cells[0], over = false, wrong = new Set();

  const bar = E('div', 'clue-bar'), prev = E('button', 'icon-btn', '◀'), next = E('button', 'icon-btn', '▶'), clue = E('button', 'clue'), clock = E('small', 'clock'), box = E('div', 'cross'), lists = [E('div', 'clues'), E('div', 'clues')];
  prev.setAttribute('aria-label', 'Clue before'); next.setAttribute('aria-label', 'Next clue'); for (const b of [prev, next, clue]) b.type = 'button'; bar.append(prev, clue, next);
  box.style.setProperty('--s', S); c.play.classList.add('cross-play');
  const cells = at.map(i => { if (!white(i)) { const d = E('i', 'block'); box.append(d); return d; } const b = E('button', 'cell'); b.type = 'button'; b.append(E('b')); if (numbers[i]) b.append(E('small', '', numbers[i])); b.addEventListener('click', () => { const other = has(i, 1 - word.down); if (i === cell && other) word = other; else if (!word.cells.includes(i)) word = has(i, word.down) || other; cell = i; render(); }); box.append(b); return b; });
  const items = words.map(w => { const b = E('button', 'clue-item'); b.type = 'button'; b.append(E('b', '', w.num), ' ' + w.clue); b.addEventListener('click', () => go(w)); return b; });
  lists.forEach((l, d) => l.append(E('h3', '', d ? 'Down' : 'Across'), ...items.filter((b, i) => words[i].down === d)));
  c.play.append(lists[0], box, lists[1]); const keys = WH.keyboard(false); c.side.prepend(bar); c.side.append(clock);
  const stop = st.done ? () => {} : WH.clock(c, clock);
  prev.addEventListener('click', () => turn(-1)); next.addEventListener('click', () => turn(1)); clue.addEventListener('click', () => { const o = has(cell, 1 - word.down); if (o) { word = o; render(); } });
  const go = w => { word = w; cell = w.cells.find(k => !st.g[k]) ?? w.cells[0]; render(); };
  const turn = d => { let i = words.indexOf(word); for (let k = 0; k < words.length; k++) { i = (i + d + words.length) % words.length; if (!right(words[i])) break; } go(words[i]); };
  function render() {
    at.forEach(i => { if (!white(i)) return; const b = cells[i], ws = [has(i, 0), has(i, 1)].filter(Boolean), ok = ws.some(right); b.firstChild.textContent = st.g[i]; b.className = 'cell' + (over || ok ? ' ok' : wrong.has(i) ? ' wrong' : '') + (!over && word.cells.includes(i) ? ' in' : '') + (!over && i === cell ? ' now' : ''); b.tabIndex = i === cell ? 0 : -1; b.setAttribute('aria-label', `${ws.map(w => `${w.num} ${w.down ? 'down' : 'across'}`).join(' and ')}, letter ${word.cells.includes(i) ? word.cells.indexOf(i) + 1 : ''}: ${st.g[i] ? st.g[i].toUpperCase() : 'empty'}`); });
    items.forEach((b, i) => { b.classList.toggle('on', words[i] === word); b.classList.toggle('ok', right(words[i])); });
    clue.replaceChildren(E('small', '', `${word.num} ${word.down ? 'down' : 'across'}, ${word.cells.length} letters`), E('span', '', word.clue));
  }
  function put(l, quiet) {
    c.began(); const before = words.filter(right); st.g[cell] = l; wrong.delete(cell); c.save();
    const now = words.filter(w => right(w) && !before.includes(w)), i = word.cells.indexOf(cell);
    if (words.every(right)) { over = true; stop(); render(); at.forEach(k => { if (white(k)) setTimeout(() => cells[k].classList.add('hop'), (k % S + Math.floor(k / S)) * 55); }); GS.sfx('clear'); return setTimeout(end, 900); }
    if (now.length) { GS.sfx('point'); GS.say(`${now.map(w => w.w).join(' and ')} is right.`); now.forEach(w => w.cells.forEach((k, n) => { cells[k].classList.remove('hop'); setTimeout(() => cells[k].classList.add('hop'), n * 50); })); } else if (!quiet) GS.sfx('click');
    if (at.every(k => !white(k) || st.g[k])) { wrong = new Set(at.filter(k => white(k) && st.g[k] !== sol[k])); GS.toast(`Almost! ${wrong.size} ${wrong.size === 1 ? 'letter is' : 'letters are'} wrong`); GS.sfx('error'); cell = [...wrong][0]; word = has(cell, word.down) || has(cell, 1 - word.down); }
    else if (right(word)) turn(1); else { const after = word.cells.slice(i + 1); cell = after.find(k => !st.g[k]) ?? word.cells.find(k => !st.g[k]) ?? after[0] ?? cell; }
    render();
  }
  function end(again) {
    const t = st.t || 0, n = words.length; keys.remove(); bar.remove(); clock.remove(); box.classList.add('small-on-phone');
    c.end({ stars: t <= n * 20 ? 3 : t <= n * 45 ? 2 : 1, short: WH.time(t), title: `Solved in ${WH.time(t)}!`, again: again === true, note: `${n} words. ${S === 7 ? 'That was the big Sunday one!' : 'They get bigger during the week, up to Sunday.'}` });   // ✏️ EDIT: 20 seconds a word for three stars, 45 for two
  }
  over = words.every(right); render(); if (over) end(true);
  return {
    key(k, e) {
      if (over) return false;
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -S, ArrowDown: S }[k];
      if (step) { let i = cell; for (;;) { const n = i + step; if (n < 0 || n >= S * S || Math.abs(step) === 1 && Math.floor(n / S) !== Math.floor(cell / S)) break; i = n; if (white(i)) break; } if (white(i)) { cell = i; const d = Math.abs(step) === 1 ? 0 : 1; word = has(i, d) || has(i, 1 - d); render(); if (document.activeElement && document.activeElement.closest('.cross')) cells[cell].focus(); } }
      else if (k === ' ') { const o = has(cell, 1 - word.down); if (o) word = o; render(); }
      else if (k === 'Tab' || k === 'Enter') turn(e && e.shiftKey ? -1 : 1);
      else if (k === 'Backspace') { if (!st.g[cell] || cells[cell].classList.contains('ok')) cell = word.cells[Math.max(0, word.cells.indexOf(cell) - 1)]; if (!(cells[cell].classList.contains('ok'))) st.g[cell] = ''; wrong.clear(); c.save(); render(); GS.sfx('place'); }
      else if (/^[a-z]$/.test(k)) put(k); else return false;
      return true;
    },
    hint() { if (over) return; if (st.g[cell] === sol[cell]) cell = word.cells.find(k => st.g[k] !== sol[k]) ?? at.find(k => white(k) && st.g[k] !== sol[k]); st.h = (st.h || 0) + 1; c.line(`The letter is ${sol[cell].toUpperCase()}.`); put(sol[cell]); },
  };
};
