// write.js: the fifth room. Nib counts which letter follows which, and writes new text in the same style.
'use strict';
App.room('write', (() => {
  const dice = Net.dice(Date.now() & 0xffffff), W = Words; let who = 'Pirate', mine = GS.store.get('teach-nib-text', ''), unit = 'letters', memory = 3, wild = 10, w = null, on = false, acc = 0, lastT = 0, glass, paper, ui, me, now = null, shown = 0, lastPick = '';
  const LONG = 620, source = () => who === 'Mine' ? mine : W.TEXTS[who];
  function learn(talk) { w = new W.Writer(source(), { unit, memory }); now = w.next(wild / 10); shown = 0; lastPick = ''; paint(); me.dirty = true; if (talk) App.say(talk, 'calm'); }
  function run(v) { if (v && !w.list.length) { App.say('I need a text to learn from. Paste one below!', 'puzzled'); v = false; } if (v && w.text.length >= LONG) learn(); on = v; lastT = 0; acc = 0; ui.go.textContent = on ? '⏸ Pause' : '✏ Write'; App.face.busy = on; if (v) GS.played('teach-nib'); }
  // the text so far; pieces that stand in the example word for word are marked
  function paint() { const m = w.marks(), s = w.text; paper.replaceChildren(); let i = 0; while (i < s.length) { let j = i; while (j < s.length && m[j] === m[i]) j++; paper.append(m[i] ? el('mark', { text: s.slice(i, j) }) : s.slice(i, j)); i = j; } if (on) paper.append(el('span', { class: 'pen' })); if (!s) paper.append(el('span', { class: 'muted', text: who === 'Mine' && !mine ? 'Paste a text below. Then I learn to write like that.' : `I have read the text "${who}". Press Write!` })); paper.scrollTop = 1e6; ui.copy.textContent = s.length > 30 ? `Copied word for word: ${Math.round(w.share() * 100)}%` : ''; }
  function finish() {
    run(false); const s = w.share(); paint(); App.star('write'); if (who === 'Mine') App.star('mytext'); if (s > .6) { App.star('copy'); App.say(`${Math.round(s * 100)}% is copied from the text. I remember so much that I only repeat it.`, 'puzzled'); } else if (unit === 'letters' && memory < 3) App.say('Funny words! I only look at the last ' + (memory === 1 ? 'letter' : memory + ' letters') + '. Let me remember more.', 'puzzled'); else App.say('Done! It sounds right, but I do not understand one word of it.', 'happy'); GS.result('teach-nib-wrote', 1);
  }
  function paintGlass() {
    const { x, w: B, h: H } = App.pen(glass), after = now ? now.after : [], show = t => t === ' ' ? '␣' : t === '\n' ? '↵' : t, tail = w.out.slice(-(unit === 'words' ? 3 : 9)), used = after.length, wide = B < 430; x.textBaseline = 'middle'; x.fillStyle = '#c4cbe6'; x.font = '600 12.5px Rubik, sans-serif'; x.textAlign = 'left'; const lw = B * (wide ? .47 : .5); x.fillText('I look at this', 12, 15); x.fillText('What comes next?', lw + 18, 15);
    if (unit === 'letters') { const n = Math.max(6, Math.min(9, Math.floor((lw - 14) / 22))), z = Math.min(30, (lw - 14) / n), l = tail.slice(-n), y = H / 2 - z / 2 + 6; l.forEach((t, i) => { const on2 = i >= l.length - used, X = 12 + (n - l.length + i) * z; App.block(x, X, y, z - 3, z + 4, 5, on2 ? '#ffd640' : '#2b3566'); x.fillStyle = on2 ? '#10162b' : '#c4cbe6'; x.font = `700 ${z * .62}px Rubik, sans-serif`; x.textAlign = 'center'; x.fillText(show(t), X + (z - 3) / 2, y + z / 2 + 3); }); }
    else { const z = Math.min(30, (H - 34) / 3); tail.forEach((t, i) => { const on2 = i >= tail.length - used, y = 28 + i * z; App.block(x, 12, y, lw - 14, z - 4, 5, on2 ? '#ffd640' : '#2b3566'); x.fillStyle = on2 ? '#10162b' : '#c4cbe6'; x.font = `700 ${Math.min(16, z * .55)}px Rubik, sans-serif`; x.textAlign = 'left'; x.fillText(show(t).slice(0, 16), 20, y + z / 2 - 1); }); }
    const L = now ? now.list.slice(0, H > 170 ? 7 : 5) : [], rh = (H - 34) / Math.max(L.length, 4), bw = B - lw - 30; L.forEach((q, i) => { const y = 28 + i * rh, h = Math.min(26, rh - 3); App.block(x, lw + 18, y, bw, h, 5, '#242e5c'); x.globalAlpha = .6; App.block(x, lw + 18, y, Math.max(5, bw * q.p), h, 5, App.TINT[i]); x.globalAlpha = 1; x.fillStyle = '#fff'; x.font = `700 ${Math.min(15, h * .72)}px Rubik, sans-serif`; x.textAlign = 'left'; x.fillText(show(q.t).slice(0, 12), lw + 26, y + h / 2 + 1); x.textAlign = 'right'; x.fillText(Math.round(q.p * 100) + '%', lw + 12 + bw, y + h / 2 + 1); });
  }
  return {
    icon: '📝', name: 'Write',
    make(box, low) {
      me = this; glass = el('canvas', { 'aria-label': 'The last letters, and how likely each next letter is', role: 'img' }); paper = el('div', { class: 'sheet', tabindex: 0, 'aria-label': 'What Nib writes' });
      const area = el('textarea', { class: 'field', rows: 6, maxlength: 40000, 'aria-label': 'Your own text', placeholder: 'Paste or type a text here: a story, a song you wrote, your messages. The longer, the better. It stays on this device.' }); area.value = mine;
      const texts = App.seg('Text to learn from', [...Object.keys(W.TEXTS).map(n => [n, n]), ['Mine', 'Mine']], who, v => { who = v; run(false); learn(v === 'Mine' ? (mine ? 'I have read your text. Press Write!' : 'Paste your own text below, then I learn from it.') : `I read "${v}" and count which letter comes after which.`); if (v === 'Mine') { area.scrollIntoView({ block: 'center' }); area.focus({ preventScroll: true }); } });
      const mem = App.stepper('Remembers', () => memory, d => { memory = Math.max(unit === 'words' ? 1 : 0, Math.min(unit === 'words' ? 3 : 8, memory + d)); const go = on; learn(memory ? `I choose the next ${unit === 'words' ? 'word' : 'letter'} by looking at the last ${memory}.` : 'I only know which letters are common. That will be soup!'); if (go) run(true); });
      const units = App.seg('Piece by piece', [['letters', 'Letters'], ['words', 'Words']], unit, v => { unit = v; memory = v === 'words' ? 1 : 3; mem.querySelector('b').textContent = memory; const go = on; learn(v === 'words' ? 'Now I put whole words after each other.' : 'Now I write letter by letter.'); if (go) run(true); });
      ui = { go: key('✏ Write', () => run(!on), 'gold go'), copy: el('div', { class: 'chipline low' }) };
      box.append(el('div', { class: 'glass' }, glass), el('div', { class: 'pad' }, paper, ui.copy), el('div', { class: 'ctl' }, texts, el('div', { class: 'tools' }, ui.go, key('↺ New', () => { learn(); run(true); }), units), el('div', { class: 'tools' }, mem, App.slider('Wild', 1, 25, wild, v => v < 6 ? 'boring' : v < 15 ? 'normal' : 'crazy', v => { wild = v; now = w.next(v / 10); me.dirty = true; }))));
      low.append(el('div', { class: 'panel' }, el('b', { text: 'Your own text' }), area, el('div', { class: 'row', style: 'margin-top:10px' }, key('📖 Learn this text', () => { mine = area.value.slice(0, 40000); GS.store.set('teach-nib-text', mine); who = 'Mine'; for (const b of texts.children) b.classList.toggle('on', b.textContent === 'Mine'); if (mine.trim().length < 60) { learn('That is very short. Give me at least a few sentences.'); return; } learn(); run(true); App.say('I have read your text. Now I write like that!', 'happy'); $('#say').scrollIntoView({ block: 'center' }); }, 'primary'))),
        el('p', { class: 'fact' }, el('b', { text: 'And the big chat AIs? ' }), 'They also write one small piece after another and choose by chance, just like here. But they do not count. They use a huge network of the kind in the room "Draw", with billions of numbers instead of a few thousand, trained on an enormous amount of text and then on feedback from people. And they look back over thousands of words, not just a few letters. They can still write things that sound right and are wrong.'));
      learn();
    },
    show() { App.say('I read a text and count what comes after what. Then I write my own. Press Write!', 'calm'); },
    hide() { run(false); },
    frame(t) {
      if (on) { const dt = Math.min(80, lastT ? t - lastT : 16); lastT = t; acc += dt / 1000 * (unit === 'words' ? 7 : 26); let did = false; while (acc >= 1 && on) { acc--; const q = w.write(dice, wild / 10); if (!q || w.text.length >= LONG) { finish(); break; } lastPick = q.t; did = true; } if (did && on) { now = w.next(wild / 10); paint(); this.dirty = true; } }
      if (this.dirty) { this.dirty = false; paintGlass(); }
    },
    test: { run, learn, get s() { return { w, on, who }; } }
  };
})());
