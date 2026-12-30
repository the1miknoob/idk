// draw.js: the first room. Draw, tap what it is, press Teach, and Nib guesses while you draw.
'use strict';
App.room('draw', (() => {
  const MAX = 10, NEED = 3, READY = 6, dice = Net.dice(Date.now() & 0xffffff), cap = s => s[0].toUpperCase() + s.slice(1);
  // ✏️ EDIT: sets people can start with (every name needs a drawing helper in ink.js)
  const SETS = [['Cat and house', ['cat', 'house']], ['Happy and sad', ['happy', 'sad']], ['Circle, square, triangle', ['circle', 'square', 'triangle']], ['Fish, boat, car, rocket', ['fish', 'boat', 'car', 'rocket']], ['Ten things at once', ['sun', 'moon', 'cloud', 'tree', 'flower', 'fish', 'snail', 'umbrella', 'cup', 'heart']]];
  let kinds = [], net = null, ink = [], probs = null, learn = null, pick = null, view = null, glass, pad, ui = {}, stale = false, guessAt = 0, told = '', streak = 0, robot = null, from = 0, seen = new Float32Array(Ink.IN), layout, me;
  const drawn = () => kinds.reduce((n, k) => n + k.ex.length, 0), clean = s => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 14);
  const keepNow = () => GS.store.set('teach-nib-now', { k: kinds.map(k => [k.name, k.ex.map(e => Ink.toText(e))]), net: net && !stale ? net.save(16) : '' });
  function read(o) {   // (checks everything: it may come from a link or an old save)
    if (!o || !Array.isArray(o.k)) return null; const k = o.k.slice(0, MAX).map(q => Array.isArray(q) && Array.isArray(q[1]) ? { name: clean(q[0]) || 'Thing', ex: q[1].slice(0, 40).map(Ink.fromText).filter(e => e.length) } : null).filter(Boolean); if (!k.length) return null;
    const n = typeof o.net === 'string' ? Net.load(o.net) : null; return { kinds: k, net: n && n.sizes[0] === Ink.IN && n.sizes[n.sizes.length - 1] === Math.max(2, k.length) ? n : null };
  }
  const start = names => { kinds = names.map(n => ({ name: cap(n), ex: [] })); net = null; view = null; ink = []; probs = null; told = ''; stale = false; };

  // ----- what Nib says next (one step at a time) -----
  function guide() {
    for (const b of ui.keys.children) b.classList.remove('next'); ui.go.classList.remove('next'); ui.hint.textContent = ''; const i = kinds.findIndex(k => k.ex.length < NEED), k = kinds[i], ready = kinds.filter(q => q.ex.length).length > 1;
    ui.ready.hidden = !!net || drawn() > 6; ui.one.hidden = !ui.ready.hidden; if (learn) return;
    if (net && !stale) { if (!ink.length) { ui.hint.textContent = 'Draw something, I guess'; if (!told) App.say(kinds.length === 2 ? `Now draw ${kinds[0].name} or ${kinds[1].name}. I guess while you draw!` : 'Draw one of these things. I guess while you draw!', 'happy'); } return; }
    if (ink.length && k) { ui.keys.children[i].classList.add('next'); if (!robot) App.say(`Finished? Tap "${k.name}" below. Then I know what it is.`); return; }
    if (k && !(stale && ready)) { ui.hint.textContent = 'Draw here: ' + k.name; App.say(!drawn() ? `Hi, I'm Nib. I know nothing yet! Draw for me: ${k.name}.` : k.ex.length ? `Thanks! One more ${k.name}. (${k.ex.length} of ${NEED})` : `Good. Now draw this: ${k.name}. ${NEED} times, please.`, drawn() ? 'happy' : 'calm'); return; }
    ui.go.classList.add('next'); ui.hint.textContent = stale ? '' : 'Ready!'; App.say(stale ? 'I got new examples. Press Teach!' : `I have ${drawn()} drawings now. Press "Teach Nib"!`, 'wow');
  }
  function keys() {
    ui.keys.replaceChildren(...kinds.map((k, i) => el('button', { class: 'kind', type: 'button', 'aria-label': `${k.name}, ${k.ex.length} drawings`, on: { click: () => tap(i) } }, el('i', { style: 'background:' + App.TINT[i] }), el('span', { text: k.name }), el('small', { text: k.ex.length }))), ...(kinds.length < MAX ? [el('button', { class: 'kind add', type: 'button', 'aria-label': 'Teach a new thing', on: { click: more } }, '➕ New')] : []));
    ui.trays.replaceChildren(...kinds.map((k, i) => el('button', { class: 'tray', type: 'button', 'aria-label': `Change ${k.name}`, on: { click: () => change(i) } }, el('i', { style: 'background:' + App.TINT[i] }), el('b', { text: k.name }), ...k.ex.slice(-9).reverse().map(App.thumb), k.ex.length ? null : el('span', { class: 'muted', text: 'No drawings yet' }))));
    $('#bench').classList.toggle('many', kinds.length > 5); me.dirty = true;
  }
  function tap(i) {
    if (learn && learn.show) return; const k = kinds[i]; if (!ink.length) { App.say(k.ex.length ? 'Draw something first, then tap what it is.' : `Draw this first: ${k.name}. Then tap here.`); GS.sfx('error'); return; }
    const old = net && !stale && probs ? net.top() : -1; robot = null; k.ex.push(Ink.tidy(ink)); if (k.ex.length > 30) k.ex.shift(); GS.sfx('pop'); GS.buzz(12); const was = ink; ink = []; probs = null; told = '';
    if (net) { if (old === i) { streak++; App.say(`Yes! I was right. (${streak} in a row)`, 'happy'); App.star('right'); GS.result('teach-nib-right', streak); if (streak >= 3) App.star('streak'); told = 'x'; } else if (old >= 0) { streak = 0; App.say(`Oh, that's ${k.name}? Thanks, I'm learning that now.`, 'wow'); App.star('fix'); told = 'x'; } teach(false); }
    keys(); fly(was, i); keepNow(); guide();
  }
  // the drawing hops onto its key
  function fly(s, i) { if (App.calm()) return; const t = App.thumb(s), a = pad.getBoundingClientRect(), b = ui.keys.children[i].getBoundingClientRect(); t.style.cssText = `position:fixed;z-index:30;pointer-events:none;background:none;left:${a.left + a.width / 2 - 70}px;top:${a.top + a.height / 2 - 70}px;width:140px;height:140px`; document.body.append(t); const m = t.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${b.left + b.width / 2 - a.left - a.width / 2}px,${b.top + b.height / 2 - a.top - a.height / 2}px) scale(.18)`, opacity: .6 }], { duration: 330, easing: 'ease-in' }); m.onfinish = m.oncancel = () => t.remove(); }

  // ----- the lesson: with a show on the paper, or quietly after every new example -----
  function teach(show) {
    if (kinds.filter(k => k.ex.length).length < 2) { App.say('I need two different things. Then I can learn what makes them different.', 'puzzled'); GS.sfx('error'); return; }
    if (show) { ink = []; probs = null; robot = null; pick = null; GS.played('teach-nib'); }
    learn = { show, hist: [], pass: 0, of: Teacher.PASSES, card: null, t0: 0 }; App.face.busy = true; ui.go.disabled = show; ui.hint.textContent = ''; if (show) App.say('I look at your drawings again and again. After every mistake I change my blocks a tiny bit.', 'calm');
    App.teach({ kinds: kinds.map(k => ({ ex: k.ex })), seed: 11 + drawn(), pace: show ? 72 : 8, passes: show ? 40 : 26 }, m => {
      if (!learn) return; if (!view || view.sizes.join() !== m.sizes.join()) view = new Net(m.sizes, { act: m.act }); view.w.forEach((w, l) => w.set(m.w[l])); learn.pass = m.pass; learn.of = m.of; learn.hist.push(m.wrong); me.dirty = true;
      if (show && (!App.calm() || m.pass % 5 === 0)) { const k = kinds[m.y] || kinds[0], e = k.ex[m.pass % k.ex.length]; if (e) { Ink.look(e, seen); view.run(seen); learn.card = { e, y: m.y, ok: view.top() === m.y }; if (!App.calm()) GS.tone(learn.card.ok ? 520 + m.pass * 9 : 190, .05, 'triangle', .035); } App.face.x = Math.sin(m.pass * 1.3); }
      if (m.done) { net = view; view = null; learn = null; stale = false; App.face.busy = false; App.face.x = 0; ui.go.disabled = false; if (show) { told = ''; GS.sfx('win'); App.star('teach'); if (kinds.length > 2) App.star('three'); if (kinds.length > 9) App.star('ten'); if (kinds.some(k => !Ink.KINDS.includes(k.name.toLowerCase()))) App.star('own'); GS.result('teach-nib-taught', 1); } keepNow(); keys(); if (ink.length) guess(); guide(); }
    });
    keys(); guide();
  }
  function guess() {
    if (!net || stale || !ink.length || Ink.length(ink) < 4) { probs = null; return; } Ink.look(ink, seen); probs = Array.from(net.run(seen)); const b = net.top(), p = probs[b], n = kinds[b].name, second = probs.map((v, i) => [v, i]).sort((a, c) => c[0] - a[0])[1]; const s = Math.min(99, Math.round(p * 100)); told = 'x';
    App.say(p > .88 ? `${n}! I'm ${s}% sure.` : p > .6 ? `Maybe ${n}? ${s}% sure.` : `Hmm. ${n} or ${kinds[second[1]].name}?`, p > .88 ? 'happy' : 'puzzled', false); if (p > .9 && ink.length === 1) App.star('quick');
    guessAt = performance.now() + 900;
  }
  function wipe() { robot = null; ink = []; probs = null; told = ''; me.dirty = true; guide(); }
  // the program draws one, line by line (nice to watch, and for people without a mouse or finger)
  function robotDraws() { const can = kinds.filter(k => Ink.KINDS.includes(k.name.toLowerCase())), k = can[Math.floor(dice() * can.length)], s = k ? Ink.make(k.name.toLowerCase(), dice) : (() => { const q = kinds[Math.floor(dice() * kinds.length)]; return q.ex.length ? Ink.vary(q.ex[Math.floor(dice() * q.ex.length)], dice) : []; })(); if (!s.length) return; wipe(); robot = { s, l: 0, i: 2 }; ui.hint.textContent = ''; }
  function ready() { for (const k of kinds) { const n = k.name.toLowerCase(); if (Ink.KINDS.includes(n)) while (k.ex.length < READY) k.ex.push(Ink.make(n, dice)); } keys(); keepNow(); if (kinds.every(k => k.ex.length)) teach(true); else guide(); }

  // ----- windows -----
  function more() {
    const f = el('input', { class: 'field', maxlength: 14, 'aria-label': 'Name of the new thing', placeholder: 'For example: my dog', autocomplete: 'off' }), add = (n, full) => { n = clean(n); if (!n) { f.focus(); return; } if (kinds.some(k => k.name.toLowerCase() === n.toLowerCase())) { GS.toast('Nib has that name already'); return; } const k = { name: n, ex: [] }; if (full) while (k.ex.length < READY) k.ex.push(Ink.make(n.toLowerCase(), dice)); kinds.push(k); stale = !!net; ink = []; probs = null; told = ''; d.close(); GS.sfx('place'); keys(); keepNow(); guide(); };
    const d = App.win('Teach a new thing', el('form', { class: 'row', on: { submit: e => { e.preventDefault(); add(f.value); } } }, f, el('button', { class: 'btn primary', text: 'Add it' })), el('p', { class: 'muted', text: 'Or take one with ready-made drawings:' }), el('div', { class: 'picks' }, ...Ink.KINDS.filter(n => !kinds.some(k => k.name.toLowerCase() === n)).map(n => el('button', { type: 'button', text: cap(n), on: { click: () => add(cap(n), true) } })))); f.focus();
  }
  function change(i) {
    const k = kinds[i], f = el('input', { class: 'field', maxlength: 14, value: k.name, 'aria-label': 'Name' }), box = el('div', { class: 'thumbs' }), n = () => k.name.toLowerCase(), fill = () => box.replaceChildren(...k.ex.map((e, j) => el('button', { type: 'button', 'aria-label': `Remove drawing ${j + 1}`, on: { click: () => { k.ex.splice(j, 1); touched(); } } }, App.thumb(e)))), touched = () => { stale = !!net; fill(); keys(); keepNow(); };
    f.addEventListener('change', () => { const c = clean(f.value); if (c) k.name = c; f.value = k.name; keys(); keepNow(); }); fill();
    const d = App.win('Change: ' + k.name, f, el('p', { class: 'muted', text: 'Tap a drawing to remove it.' }), box, el('div', { class: 'row' }, Ink.KINDS.includes(n()) ? key('➕ 5 ready-made', () => { for (let q = 0; q < 5 && k.ex.length < 30; q++) k.ex.push(Ink.make(n(), dice)); touched(); }) : null, kinds.length > 2 ? key('🗑 Remove this thing', () => { kinds.splice(i, 1); net = null; stale = false; probs = null; d.close(); keys(); keepNow(); guide(); }) : null)); d.addEventListener('close', () => { told = ''; guide(); });
  }
  const list = () => GS.store.get('teach-nib-saved', []).filter(q => q && q.d && typeof q.name === 'string').slice(0, 12), link = k => location.href.split('#')[0] + '#nib=' + GS.pack({ k: k.map(q => [q.name, q.ex.slice(-(k.length > 5 ? 4 : 6)).map(e => Ink.toText(e, 2))]) });
  const store = name => { const l = list(); l.unshift({ name: clean(name) || kinds.map(k => k.name).join(', ').slice(0, 24), d: { k: kinds.map(k => [k.name, k.ex.map(e => Ink.toText(e))]), net: net && !stale ? net.save(16) : '' } }); const ok = GS.store.set('teach-nib-saved', l.slice(0, 12)); GS.toast(ok ? 'Saved on this device' : 'No room left on this device'); App.star('save'); };
  function use(q, talk) { const r = read(q); if (!r) { GS.toast('This one is broken, sorry'); return false; } App.quit(); learn = null; App.face.busy = false; ui.go.disabled = false; kinds = r.kinds; net = r.net; stale = false; ink = []; probs = null; told = ''; streak = 0; keys(); keepNow(); if (net) guide(); else if (kinds.filter(k => k.ex.length).length > 1) { teach(true); if (talk) App.say(talk, 'happy'); } else guide(); return true; }
  function library() {
    const f = el('input', { class: 'field', maxlength: 14, placeholder: 'Give it a name', 'aria-label': 'Name for this Nib', autocomplete: 'off' }), rows = el('div'), fill = () => rows.replaceChildren(...list().map((q, i) => el('div', { class: 'line' }, el('span', {}, el('b', { text: q.name }), el('small', { text: (Array.isArray(q.d.k) ? q.d.k : []).map(z => String(z && z[0])).join(', ').slice(0, 60) })), key('Open', () => { if (use(q.d)) d.close(); }), key('🗑', () => { const l = list(); l.splice(i, 1); GS.store.set('teach-nib-saved', l); fill(); }, 'sq', 'Delete ' + q.name)))); fill();
    const d = App.win('My Nibs', el('div', { class: 'row' }, f, key('💾 Save this Nib', () => { store(f.value); f.value = ''; fill(); }, 'primary'), key('🔗 Copy a link', () => { GS.copyLink(link(kinds), '🔗 Copied! Your drawings are in the link, nothing else'); App.star('share'); })), rows, el('p', { class: 'muted', text: 'Start again with a new Nib:' }), el('div', { class: 'picks' }, ...SETS.map(([n, s]) => el('button', { type: 'button', text: n, on: { click: () => { App.quit(); learn = null; App.face.busy = false; ui.go.disabled = false; start(s); d.close(); if (s.length > 2 || s[0] !== 'cat') ready(); else { keys(); keepNow(); guide(); } } } }))));
  }

  // ----- pictures -----
  function paint(t) {
    if (robot) { const l = robot.s[robot.l]; for (let q = 0; q < 2 && l; q++) if (robot && robot.i === 2) { ink.push(l.slice(0, 4)); robot.i = 4; } else if (robot && robot.i < l.length) { ink[ink.length - 1].push(l[robot.i], l[robot.i + 1]); robot.i += 2; } else if (robot) { robot.l++; robot.i = 2; if (robot.l >= robot.s.length) { robot = null; } break; } if (net) guess(); else if (!robot) guide(); me.dirty = true; }
    if (guessAt && t > guessAt && probs && !from) { guessAt = 0; GS.say($('#say').textContent); }
    if (!me.dirty) return; me.dirty = false;
    const { x, w, h } = App.pen(pad), C = App.C; x.fillStyle = C.border; for (let a = 22; a < w; a += 26) for (let b = 22; b < h; b += 26) x.fillRect(a, b, 2, 2);
    if (learn && learn.show) {
      const top = h * .6; if (learn.card) { const c = learn.card, s = Math.min(top - 14, w * .5); App.block(x, w / 2 - s / 2, 12, s, s, 16, C.bg); App.drawInk(x, c.e, { fit: s * .7, x: w / 2, y: 12 + s / 2, width: Math.max(3, s * .035) }); App.block(x, w / 2 - s / 2 - 7, 12, 7, s, 3, App.TINT[c.y]); x.font = `800 ${s * .22}px Rubik, sans-serif`; x.textAlign = 'center'; x.fillStyle = c.ok ? C.good : C.bad; x.fillText(c.ok ? '✓' : '✗', w / 2 + s / 2 + 26, 12 + s / 2 + s * .08); }
      const bw = (w - 36) / learn.of, bh = h - top - 40; learn.hist.forEach((v, i) => App.block(x, 18 + i * bw, h - 32 - Math.max(3, bh * Math.min(1, v * 1.7)), bw - 1.5, Math.max(3, bh * Math.min(1, v * 1.7)), 2, v > .25 ? C.bad : v > .05 ? C.gold : C.good));
      x.font = '600 14px Rubik, sans-serif'; x.textAlign = 'left'; x.fillStyle = C.text; x.fillText(`Mistakes: ${Math.round((learn.hist[learn.hist.length - 1] || 0) * 100)} of 100`, 18, h - 12); x.textAlign = 'right'; x.fillStyle = C.muted; x.fillText(`Practice ${learn.pass} of ${learn.of}`, w - 18, h - 12);
    } else App.drawInk(x, ink, { scale: h / 100, width: Math.max(5, h * .02) });
    const n = learn && learn.show && view ? view : net || view; if (n && !(learn && learn.show)) { Ink.look(ink, seen); n.run(seen); }
    const k = Math.max(2, kinds.length), names = Array.from({ length: k }, (_, i) => kinds[i] ? kinds[i].name : '…'), same = n && n.sizes[2] === k; layout = App.drawNet(glass, { pic: seen, hid: n ? n.a[1] : blank, out: same && (probs || learn && learn.show) ? n.a[2] : [], w: same && (ink.length || learn) ? n.w[1] : null, w0: n ? n.w[0] : null, names, pick: n && !learn ? pick : null, sure: !!probs, busy: learn && learn.show }); if (!n && !ink.length) return;
  }
  const blank = new Float32Array(24);
  return {
    icon: '✏', name: 'Draw',
    make(box, low) {
      me = this; pad = el('canvas', { 'aria-label': 'Paper to draw on', role: 'img' }); glass = el('canvas', { 'aria-label': "Nib's brain: what it sees, its 24 blocks, and its guess", role: 'img' });
      ui = { keys: el('div', { class: 'kinds', role: 'group', 'aria-label': 'What is it?' }), go: key('Teach Nib', () => teach(true), 'gold go'), ready: key('✨ Ready-made', ready, '', 'Use ready-made drawings'), one: key('🎲 Draw one', robotDraws, '', 'Let the program draw one'), hint: el('div', { class: 'hint' }), trays: el('div', { class: 'trays' }) };
      box.append(el('div', { class: 'glass' }, glass), el('div', { class: 'pad' }, pad, ui.hint), el('div', { class: 'ctl' }, ui.keys, el('div', { class: 'tools' }, key('↶', () => { robot = null; ink.pop(); if (ink.length) { guess(); me.dirty = true; if (!net) guide(); } else wipe(); }, 'sq', 'Undo the last line'), key('🗑', wipe, 'sq', 'Clear the paper'), ui.ready, ui.one, ui.go)));
      low.append(el('div', { class: 'row' }, el('h2', { style: 'font-size:21px;font-weight:700;flex:1', text: 'What Nib learns from' }), key('📂 My Nibs', library)), ui.trays);
      // drawing: strokes in units of the paper's height
      const at = e => { const r = pad.getBoundingClientRect(); return [(e.clientX - r.left) / r.height * 100, (e.clientY - r.top) / r.height * 100]; }; let line = null;
      pad.addEventListener('pointerdown', e => { if (learn && learn.show || e.button > 0 || from) return; e.preventDefault(); if (robot) { robot = null; ink = []; } from = e.pointerId; try { pad.setPointerCapture(from); } catch (z) {} pick = null; line = at(e); ink.push(line); ui.hint.textContent = ''; me.dirty = true; });
      pad.addEventListener('pointermove', e => { const r = pad.getBoundingClientRect(); App.face.x = Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width * 2 - 1)); App.face.y = Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height * 2 - .4)); if (e.pointerId !== from || !line) return; for (const q of e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]) { const p = at(q), n = line.length; if (Math.hypot(p[0] - line[n - 2], p[1] - line[n - 1]) > .7 && n < 1600) line.push(...p); } me.fresh = me.dirty = true; });
      const up = e => { if (e.pointerId !== from) return; from = 0; line = null; if (net && !stale) guess(); else guide(); me.dirty = true; }; pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
      glass.addEventListener('pointerdown', e => { if (!net || learn || !layout) return; const r = glass.getBoundingClientRect(), i = layout.find(e.clientX - r.left, e.clientY - r.top); pick = i < 0 || i === pick ? null : i; me.dirty = true; if (pick != null) { App.say('This block wakes up when there are lines in the yellow places. Lines in the blue places put it to sleep.', 'wow'); App.star('block'); } });
      let friend = null; if (location.hash.startsWith('#nib=')) { friend = read(GS.unpack(location.hash.slice(5, 40000))); history.replaceState(null, '', location.pathname); if (!friend) GS.toast('This link is broken, sorry'); }
      const mine = read(GS.store.get('teach-nib-now', null)); if (mine) { kinds = mine.kinds; net = mine.net; stale = !net && kinds.filter(k => k.ex.length >= NEED).length > 1; if (friend && drawn()) store('Before the link'); } else start(SETS[0][1]);
      if (friend) { kinds = friend.kinds; net = null; stale = false; this.gift = true; }
    },
    show() { keys(); told = ''; if (this.gift) { this.gift = false; teach(true); App.say('A friend sent me to you! I practise their drawings first.', 'happy'); } else guide(); },
    hide() { if (learn) { App.quit(); learn = null; App.face.busy = false; ui.go.disabled = false; stale = !net; } robot = null; },
    frame(t) { if (this.fresh) { this.fresh = false; if (net && !stale) guess(); } paint(t); },
    test: { get s() { return { kinds, net, ink, probs, learn }; }, ready, library, link: () => link(kinds) }
  };
})());
App.begin();
