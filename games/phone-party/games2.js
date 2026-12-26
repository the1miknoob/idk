'use strict';
// Scribble Chain · One Line Each · Most Likely To · Would You Rather · Quick, Three! · Mind Twins · Truth or Dare · Two Truths, One Lie · Hands Up If · True or Nonsense
const stopHere = () => run.round ? finish() : leave(); // the "Finish" key in games that run without a break
const point = (id, n = 1) => { run.pts[id] = (run.pts[id] || 0) + n; };
const tap = (text, fn, attrs) => h('button', { type: 'button', onclick: fn, ...attrs }, text);

// ---- Scribble Chain: draw, guess, draw the guess … ----
GAMES.chain = {
  name: 'Scribble Chain', line: 'Draw it, guess it, draw the guess. At the end you see what went wrong.', min: 3, mins: 8, tags: ['bus', 'draw'], cards: true,
  how: ['The first one draws a sentence. The next one only sees the drawing and writes what it is. The next one only sees that text and draws it, and so on.', 'At the end you watch the whole chain together. The funnier the mistakes, the better.'],
  opts: [{ id: 'time', name: 'Time to draw', picks: [[30, '30 s'], [60, '60 s'], [0, 'No limit']], def: 60 }],
  play(r) {
    const who = Rules.Chain.who(r.ids, tally('chain')), steps = [], idle = r.ids.filter(i => !who.includes(i)); let start = null;
    const go = i => {
      if (i === who.length) return ready(); const id = who[i], prev = steps[i - 1], draws = Rules.Chain.kind(i) === 'draw';
      const text = () => i ? prev.text : start.t;
      if (!i) return openFor(id, 'You draw first. Nobody else looks at the phone.', () => { const two = deal(Cards.list('scenes', levels()), own('scenes'), 2); screen({ body: [P('Only you look. What do you want to draw?', 'muted'), h('div.two', null, two.map(c => tap(c.t, () => { start = c; sheet(id, c.t, i); })))], title: round() }); });
      openFor(id, draws ? 'You get a sentence and draw it. Nobody else looks.' : 'You see a drawing and write what it is. Nobody else looks.', () => draws ? sheet(id, text(), i) : write(id, prev.lines, i));
    };
    const sheet = (id, text, i) => { const p = pad({}); let t = null; const done = () => { if (steps[i]) return; stop(t); p.stop(); steps[i] = { id, lines: p.lines }; snd.pass(); go(i + 1); }; screen({ body: [h('b', { style: 'font-size:19px;line-height:1.25' }, text), p.box, p.tools], foot: btn('Hide it and pass on →', () => p.lines.length ? done() : GS.toast('Draw something first. Anything!'), 'primary wide'), title: `${name(id)} draws` }); if (+r.opt.time) t = timer(+r.opt.time, done); };
    const write = (id, lines, i) => {
      const input = h('input.field', { type: 'text', maxlength: 60, placeholder: 'What is this?', 'aria-label': 'What do you see?', autocomplete: 'off', enterkeyhint: 'done' }), size = Math.floor(Math.min(innerWidth - 40, innerHeight * .46, 460)), done = () => { const t = input.value.replace(/\s+/g, ' ').trim(); if (!t) { input.focus(); return GS.toast('Write what you see. A wild guess is fine!'); } steps[i] = { id, text: t }; snd.pass(); go(i + 1); };
      input.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); done(); } }; screen({ body: [h('div.show', null, still(lines, size)), input], foot: btn('Hide it and pass on →', done, 'primary wide'), title: `${name(id)} guesses` });
    };
    const ready = () => screen({ body: [art(Art.pic('chain'), 'intro'), H('Show time!'), P('Put the phone where everybody can see it.'), idle.length ? P(`${list(idle)}: you play next round. Now you’re the jury!`, 'muted') : null], foot: btn('▶ Start the show', () => show(-1), 'gold wide'), title: round() });
    const show = i => {
      if (i === steps.length) return verdict(); const s = steps[i], next = btn(i === steps.length - 1 ? 'The end' : 'Next →', () => show(i + 1), 'primary wide', { 'data-key': 'ArrowRight' });
      if (i < 0) { snd.pass(); return screen({ body: [P('It all started with'), HUGE(`“${start.t}”`, 76, .4)], foot: next, title: 'The show' }); }
      if (s.text) { GS.sfx('pop'); return screen({ tint: color(s.id), body: [art(face(s.id, 'think'), 'mid'), P(`${name(s.id)} looked at it and wrote`), HUGE(`“${s.text}”`, 72, .32)], foot: next, title: 'The show' }); }
      const size = Math.floor(Math.min(innerWidth - 36, innerHeight * .56, 520)), c = still([], size), all = s.lines.reduce((n, l) => n + l.p.length / 2, 0); screen({ body: [h('b', { style: 'font-size:20px' }, `${name(s.id)} drew this`), h('div.show', null, c)], foot: next, title: 'The show' }); // the drawing appears line by line
      if (GS.calm()) paint(c.getContext('2d'), size * 2, s.lines); else { const len = Math.min(2.6, .6 + all / 260); const k = clock(len, () => paint(c.getContext('2d'), size * 2, s.lines), left => paint(c.getContext('2d'), size * 2, s.lines, Math.ceil(all * (1 - left / len)))); k.show = true; }
    };
    const ends = () => { const e = steps[steps.length - 1]; return e.text ? `“${e.text}”` : null; };
    const verdict = () => { const lastText = ends(), l = steps[steps.length - 1]; screen({ body: [H('Did it survive?'), h('div.two', { style: 'grid-template-columns:1fr 1fr' }, h('div', null, h('small', null, 'Start'), start.t), h('div', null, h('small', null, 'End'), lastText || still(l.lines, 110))), P('Is the end still the same thing as the start?')], foot: [btn('✕ Not at all', () => prizes(false)), btn('✓ Yes!', () => prizes(true), 'primary')], title: 'The show' }); };
    const prizes = ok => {
      const pts = {}; if (ok) who.forEach(i => { pts[i] = 1; }); const drawn = steps.filter(s => s.lines), said = steps.filter(s => s.text), size = Math.min(150, (innerWidth - 80) / 2), add = s => { pts[s.id] = (pts[s.id] || 0) + 2; GS.sfx('pop'); };
      const best = () => screen({ body: [H('The best drawing?'), h('div.thumbs', null, drawn.map(s => { const b = tap(name(s.id), () => { add(s); funny(); }); b.prepend(still(s.lines, size)); return b; }))], title: 'Two prizes' });
      const funny = () => said.length < 2 ? done() : screen({ body: [H('The funniest guess?'), h('div.thumbs', { style: 'display:grid' }, said.map(s => tap(`“${s.text}” (${name(s.id)})`, () => { add(s); done(); }, { style: 'padding:14px 18px;font-size:18px' })))], title: 'Two prizes' });
      const done = () => roundEnd({ title: ok ? 'The chain held!' : 'What a mess!', text: `From “${start.t}” to ${ends() || 'something else'}.`, node: btn('📥 Keep it as a picture', () => keep()), pts, next: () => GAMES.chain.play(r) }); best();
    };
    const keep = () => { // the whole chain as one picture
      const w = 720, one = s => s.lines ? w - 40 : 130, c = h('canvas'), x = c.getContext('2d'); c.width = w; c.height = 190 + steps.reduce((n, s) => n + one(s) + 62, 0); x.fillStyle = '#6d5bd0'; x.fillRect(0, 0, w, c.height); x.textAlign = 'center'; let y = 70;
      const text = (t, size, yy) => { x.fillStyle = '#fff'; let z = size; do { x.font = `700 ${z}px Rubik, sans-serif`; z -= 2; } while (x.measureText(t).width > w - 50 && z > 14); x.fillText(t, w / 2, yy); };
      text('It started with', 26, y); text(`“${start.t}”`, 44, y + 56); y += 110; for (const s of steps) { text(`${name(s.id)} ${s.lines ? 'drew' : 'wrote'}`, 26, y + 30); y += 48; if (s.lines) { const p = still(s.lines, (w - 40) / 2); x.drawImage(p, 20, y, w - 40, w - 40); y += w - 26; } else { text(`“${s.text}”`, 48, y + 62); y += 144; } }
      c.toBlob(async b => { const f = new File([b], 'scribble-chain.png', { type: 'image/png' }); try { if (navigator.canShare && navigator.canShare({ files: [f] }) && matchMedia('(pointer: coarse)').matches) return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; } const a = h('a', { href: URL.createObjectURL(b), download: 'scribble-chain.png' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); });
    };
    go(0);
  }
};

// ---- One Line Each: one picture together, one of you has no clue what it is ----
GAMES.line = {
  name: 'One Line Each', line: 'You draw one picture together, line by line. One of you has no clue what it is.', min: 3, mins: 6, tags: ['bus', 'draw'],
  how: ['Everybody sees the secret word, but one of you only sees “No clue!”', 'Then each of you draws one single line on the same picture, two times around. Who draws strange lines? Point at them!'],
  play(r) {
    const c = deal(Words.list('d', levels()), own('words')), { who, start } = Rules.Odd.deal(r.ids, tally('odd'), Math.random, 1), order = Rules.from(r.ids, start), topic = c.topic ? WORDS[c.topic].name : 'Your own cards', lines = [], turns = r.ids.length < 4 ? 3 : 2;
    const secret = id => () => secretCard(topic, who.includes(id) ? 'No clue!' : c.t, who.includes(id) ? 'Draw a line that could fit. Don’t get caught!' : 'You draw it together, one line each. Not too clear!');
    const pass = i => i < order.length ? secretTo(order[i], secret(order[i]), () => pass(i + 1), i === order.length - 1) : drawOne(0);
    const ink = id => Art.mix(color(id), '#14182b', .22), key = () => h('div.row', { style: 'justify-content:center;gap:4px 12px;font-weight:700;font-size:15px' }, order.map(id => h('span', { style: `display:inline-flex;align-items:center;gap:5px` }, h('i', { style: `width:14px;height:14px;border-radius:5px;background:${ink(id)}` }), name(id))));
    const drawOne = n => {
      if (n === turns * order.length) return look(); const id = order[n % order.length], ok = btn('Pass on →', () => { snd.pass(); drawOne(n + 1); }, 'primary', { disabled: true }), again = btn('↶ Again', () => { p.undo(); ok.disabled = again.disabled = true; }, '', { disabled: true });
      const p = pad({ lines, pen: ink(id), tools: false, one: true, onLine: () => { ok.disabled = again.disabled = false; } }); screen({ body: [h('div.row', { style: 'justify-content:center;flex-wrap:nowrap' }, h('div', { style: 'width:44px;flex:none' }, art(face(id))), h('b', { style: 'font-size:23px;line-height:1.15' }, `${name(id)}, draw one line`)), p.box], foot: [again, ok], title: `${topic} · lap ${Math.floor(n / order.length) + 1} of ${turns}` }); GS.say(`${name(id)}, draw one line`);
    };
    const look = () => screen({ body: [H('Who had no clue?'), h('div.show', null, still(lines, Math.floor(Math.min(innerWidth - 36, innerHeight * .5, 520)))), key()], foot: [btn('Vote', () => countdown(ask), 'primary wide')], title: topic });
    const ask = () => vote({ title: 'Who got the most fingers?', none: 'It’s a tie: look again', pick: id => id ? truth(r, { who, c, use: 'd', again: () => GAMES.line.play(r) }, [id]) : look() });
    pass(0);
  }
};

// ---- Most Likely To ----
GAMES.likely = {
  name: 'Most Likely To', line: 'Who would most likely do this? Count to three and point!', min: 3, mins: 5, tags: ['bus', 'quick'],
  how: ['Read the question. On “Point!” everybody points at the person who fits best.', 'Whoever gets the most fingers gets the card. At the end you see who is who.'],
  play(r) {
    r.got = r.got || {}; const c = card('likely');
    screen({ both: `… ${c.t}?`, body: [P('Who would most likely'), HUGE(`${c.t}?`, 92, .42)], foot: [r.round ? btn('Finish', () => titles()) : btn('↻ Another one', () => GAMES.likely.play(r)), btn('3, 2, 1 …', () => countdown(() => vote({ title: 'Who got the most fingers?', text: `… ${c.t}`, none: 'A tie: nobody gets it', pick: id => {
      if (id) { point(id); (r.got[id] = r.got[id] || []).push(c.t); } r.round++; remember(); if (!id) return GAMES.likely.play(r); GS.sfx('pop');
      screen({ tint: color(id), body: [art(face(id, 'laugh'), 'who'), HUGE(name(id), 90, .2), P(`would most likely ${c.t}.`)], foot: [btn('Finish', () => titles()), btn('Next question', () => GAMES.likely.play(r), 'primary')], title: round() }); GS.say(`${name(id)} would most likely ${c.t}`);
    } })), 'primary')], title: round() });
    const titles = () => screen({ body: [H('Now you know each other'), h('div.titles', null, r.ids.filter(i => (r.got[i] || []).length).sort((a, b) => r.pts[b] - r.pts[a]).map(i => h('div', null, art(face(i, 'laugh')), h('div', null, h('b', null, name(i)), 'would ' + r.got[i].slice(0, 5).join('. Would ') + '.'))))], foot: btn('🏆 Give out stars', stopHere, 'gold wide'), title: r.id && GAMES.likely.name });
  }
};

// ---- Would You Rather ----
GAMES.rather = {
  name: 'Would You Rather', line: 'One of you picks in secret. The others guess: how well do you know each other?', min: 2, mins: 5, tags: ['bus', 'quick'],
  how: ['One of you picks A or B in secret.', 'On “Hands!” all the others show what they think: left hand for A, right hand for B. If you’re right, you get a point.'],
  play(r) {
    const id = nextUp(), c = card('rather'), n = name(id), two = (pick, mine) => h('div.two', null, ['a', 'b'].map((k, i) => { const kids = [h('small', null, pick ? (i ? 'B' : 'A') : i ? 'B: right hand' : 'A: left hand'), c[k]]; return pick ? h('button', { type: 'button', onclick: () => pick(k), 'data-key': i ? 'ArrowRight' : 'ArrowLeft' }, kids) : h('div' + (mine && mine !== k ? '.off' : ''), null, kids); }));
    openFor(id, 'Pick in secret. Then the others guess.', () => screen({ body: [H(`${n}, would you rather …`), two(k => { snd.pass(); ask(k); })], foot: btn('↻ Another question', () => { r.turn--; GAMES.rather.play(r); }, 'wide'), title: round() }));
    const ask = k => screen({ both: `${c.a} or ${c.b}?`, body: [H(`What would ${n} rather do?`), two(), P('Left hand for A, right hand for B. All at the same time!', 'muted')], foot: btn('3, 2, 1 …', () => countdown(() => { GS.sfx('pop'); let right = []; screen({ body: [H(`${n} would rather …`), two(null, k), r.ids.length > 2 ? P('Who was right? Tap them.') : P('Right or wrong?'), faces(r.ids.filter(i => i !== id), x => { right = x; }, { multi: true })], foot: btn('Count the points', () => roundEnd({ title: right.length === r.ids.length - 1 ? `You all know ${n}!` : right.length ? 'Some of you know a lot!' : `${n} is full of surprises!`, pts: Object.fromEntries(right.map(i => [i, 1])), label: 'Next one', next: () => GAMES.rather.play(r) }), 'primary wide'), title: round() }); GS.say(`${n} would rather ${c[k]}`); }, ['3', '2', '1', 'Hands!']), 'primary wide'), title: round() });
  }
};

// ---- Quick, Three! ----
GAMES.three = {
  name: 'Quick, Three!', line: 'Name three things in seven seconds. Harder than it sounds!', min: 2, mins: 5, tags: ['loud', 'quick'],
  how: ['When it’s your turn, name three things that fit before the time is up.', 'The others decide if they count. A point for every card you make.'],
  opts: [{ id: 'time', name: 'Seconds', picks: [[5, '5'], [7, '7'], [10, '10']], def: 7 }],
  play(r) {
    const id = nextUp(), c = card('three'); r.lap = (r.lap || 0) + 1;
    const next = () => { if (r.lap % r.ids.length) { r.round++; remember(); return GAMES.three.play(r); } const p = r.fresh || {}; r.fresh = {}; Object.keys(p).forEach(i => { r.pts[i] -= p[i]; }); roundEnd({ title: 'Everybody had a turn', pts: p, label: 'Go on', next: () => GAMES.three.play(r) }); };
    const judge = () => { snd.no(); screen({ body: [H(`Did ${name(id)} make it?`), P(`Three ${c.t}`, 'muted')], foot: [btn('✕ No', next, 'bad tall', { 'data-key': 'ArrowLeft' }), btn('✓ Yes', () => { point(id); r.fresh = r.fresh || {}; r.fresh[id] = (r.fresh[id] || 0) + 1; GS.sfx('point'); next(); }, 'good tall', { 'data-key': 'ArrowRight' })], title: round() }); };
    screen({ tint: color(id), body: [art(face(id, 'happy'), 'who'), HUGE(`Ready, ${name(id)}?`, 72, .24), P(`You have ${r.opt.time} seconds to name three things.`)], foot: [r.round ? btn('Finish', stopHere) : null, btn('▶ Go!', () => { screen({ body: [h('span.tag', null, `${name(id)}, name three`), HUGE(c.t, 92, .42)], foot: btn('Done!', judge, 'primary wide tall'), title: round() }); timer(+r.opt.time, judge); }, 'gold')], title: GAMES.three.name });
  }
};

// ---- Mind Twins ----
GAMES.sync = {
  name: 'Mind Twins', line: 'Two of you answer at the same time. Do you say the same?', min: 2, mins: 5, tags: ['loud', 'quick'],
  how: ['Two of you look at each other. On “Now!” both say an answer out loud.', 'The same answer? You both get a point. How many can you match before the time is up?'],
  opts: [{ id: 'time', name: 'Seconds', picks: [[30, '30'], [45, '45'], [60, '60']], def: 45 }],
  play(r) {
    const all = Rules.pairs(r.ids), i = r.pair = ((r.pair ?? -1) + 1) % all.length, two = all[i], after = all[(i + 1) % all.length]; let n = 0, asked = 0;
    const go = () => { const t = timer(+r.opt.time, end); const next = () => { const c = card('sync'), now = h('span.tag', { style: 'min-width:6em' }, 'Ready …'), keys = [btn('✕ Different', () => { snd.no(); next(); }, 'bad tall', { 'data-key': 'ArrowLeft', disabled: true }), btn('✓ The same!', () => { n++; snd.yes(); next(); }, 'good tall', { 'data-key': 'ArrowRight', disabled: true })]; asked++; screen({ keep: t, body: [HUGE(c.t, 100, .42), now], foot: keys, title: list(two) });
      [['2', 700], ['1', 1300], ['Now!', 1900]].forEach(([w, ms]) => later(ms, () => { now.textContent = w; snd.beep(w === 'Now!'); if (w === 'Now!') { now.style.cssText = 'min-width:6em;background:var(--gold);color:var(--on-gold)'; keys.forEach(b => { b.disabled = false; }); } })); }; next(); };
    const end = () => { GS.sfx('lose'); roundEnd({ title: `${n} ${n === 1 ? 'match' : 'matches'}!`, text: n > 7 ? 'Are you sure you aren’t twins?' : n > 3 ? 'You know each other well.' : 'Opposites are fun, too.', pts: Object.fromEntries(two.map(x => [x, n])), label: 'Next two', next: () => GAMES.sync.play(r) }); };
    screen({ body: [h('div.row', { style: 'justify-content:center;gap:18px' }, two.map(x => art(face(x, 'laugh'), 'mid'))), HUGE(list(two), 62, .22), P('Look at each other. When it says “Now!”, both of you say your answer. A friend holds the phone and taps.'), r.ids.length > 2 ? P(`After you: ${list(after)}`, 'muted') : null], foot: btn('▶ Start', () => countdown(go, ['3', '2', '1', 'Go!']), 'gold wide'), title: round() });
  }
};

// ---- Truth or Dare ----
GAMES.dare = {
  name: 'Truth or Dare', line: 'The arrow picks somebody. Answer a question or do something silly.', min: 2, mins: 10, tags: ['bus'],
  how: ['The arrow stops at somebody. That person picks: truth or dare?', 'Do it and you get a point. You may always pass, nobody has to do anything.'],
  play(r) {
    const n = r.ids.length, id = Rules.pickFair(r.ids, tally('dare'))[0], at = r.ids.indexOf(id), wheel = h('div.wheel', null, r.ids.map((x, i) => { const a = i / n * 2 * Math.PI, f = art(face(x)); f.style.cssText = `left:${50 + 40 * Math.sin(a)}%;top:${50 - 40 * Math.cos(a)}%;${n > 8 ? 'width:17%' : ''}`; if (x === id) f.classList.add('hit'); return f; })), arrow = h('b');
    arrow.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 4L78 40H61V94H39V40H22Z" fill="#ffc21a" stroke="#8a6400" stroke-width="4" stroke-linejoin="round"/></svg>'; wheel.append(arrow);
    const spin = () => { go.disabled = true; arrow.style.transform = `rotate(${360 * 5 + at / n * 360}deg)`; if (GS.calm()) arrow.style.transition = 'none'; for (let i = 0; i < 18; i++) GS.tone(520, .03, 'square', .04, 2 * (i / 18) ** 1.9); later(GS.calm() ? 500 : 2150, () => { wheel.classList.add('was'); GS.sfx('pop'); later(750, choose); }); }, go = btn('Spin the arrow', spin, 'gold');
    const choose = () => { screen({ tint: color(id), body: [art(face(id, 'wow'), 'who'), HUGE(`${name(id)}!`, 90, .2), P('Truth or dare?')], foot: [btn('💬 Truth', () => show('truth'), 'primary tall'), btn('🔥 Dare', () => show('dare'), 'tall')], title: round() }); GS.say(`${name(id)}! Truth or dare?`); };
    const show = (kind, swapped) => { const c = card(kind), end = ok => { if (ok) { point(id); GS.sfx('point'); } r.round++; remember(); GAMES.dare.play(r); }; screen({ body: [h('span.tag', null, `${name(id)}: ${kind}`), HUGE(c.t, 72, .46)], foot: [btn('Pass', () => end(false)), swapped ? null : btn('↻ Another one', () => show(kind, true)), btn(kind === 'truth' ? '✓ Answered' : '✓ Done', () => end(true), 'primary wide')], title: round() }); };
    screen({ body: [wheel], foot: [r.round ? btn('Finish', stopHere) : null, go], title: round() });
  }
};

// ---- Two Truths, One Lie ----
GAMES.lie = {
  name: 'Two Truths, One Lie', line: 'Tell three things about yourself. One of them is a lie. Who finds it?', min: 3, mins: 8, tags: ['bus'],
  how: ['Think of three short stories about yourself: two are true, one is a lie.', 'The others show with their fingers which one they don’t believe. A point for everybody who is right, and for you for everybody you fooled (3 at most).'],
  play(r) {
    const id = nextUp(), n = name(id), ideas = h('div.words'), roll = () => ideas.replaceChildren(...deal(Cards.list('lie', levels()), [], 3).map(c => h('div.paper', { style: 'padding:12px;font-weight:600' }, c.t))); roll();
    const tell = lie => screen({ tint: color(id), body: [art(face(id, 'sly'), 'who'), HUGE(`${n}, tell us!`, 64, .2), P('Three things: 1, 2 and 3. The others may ask questions.')], foot: btn('Vote', () => countdown(() => suspense('The lie was …', () => reveal(lie), id), ['3', '2', '1', 'Fingers!']), 'primary wide'), title: 'Show 1, 2 or 3 fingers' });
    const reveal = lie => { let right = []; GS.sfx('win'); const rest = r.ids.filter(i => i !== id); screen({ body: [HUGE(`Number ${lie}!`, 110, .24), P('Who showed the right number? Tap them.'), faces(rest, x => { right = x; }, { multi: true })], foot: btn('Count the points', () => roundEnd({ title: right.length ? `${right.length} of ${rest.length} found it` : `${n} fooled everybody!`, pts: { ...Object.fromEntries(right.map(i => [i, 1])), [id]: Math.min(3, rest.length - right.length) }, label: 'Next one', next: () => GAMES.lie.play(r) }), 'primary wide'), title: round() }); };
    screen({ tint: color(id), body: [art(face(id, 'think'), 'mid'), HUGE(`${n}, it’s your turn`, 56, .2), P('Think of two true things about yourself and one lie. Some ideas:'), ideas], foot: [btn('↻ Other ideas', roll), btn('I have three', () => openFor(id, 'Which one will be your lie? Pick it in secret.', () => screen({ body: [H('My lie is number …'), h('div.row', { style: 'justify-content:center' }, [1, 2, 3].map(k => btn(String(k), () => { snd.pass(); tell(k); }, '', { style: 'width:86px;height:96px;font-size:44px;font-weight:800' }))), P('Then tell your three things in this order.', 'muted')], title: round() })), 'primary')], title: round() });
  }
};

// ---- Hands Up If ----
GAMES.hands = {
  name: 'Hands Up If', line: 'Hands up if you have ever done this. The most adventurous one wins.', min: 2, mins: 5, tags: ['bus', 'quick'],
  how: ['Put the phone in the middle. Read the sentence. Have you done it? Hand up, and tap your face.', 'Every hand is a point. The best part: ask for the story!'],
  play(r) {
    const c = card('hands'); let up = [];
    screen({ both: `… ${c.t}`, body: [P('Hands up if you have ever'), HUGE(c.t, 74, .3), P('Hand up? Tap your face.', 'muted'), faces(r.ids, x => { up = x; }, { multi: true })], foot: [r.round ? btn('Finish', stopHere) : btn('↻ Another one', () => GAMES.hands.play(r)), btn('Next →', () => { up.forEach(i => point(i)); r.round++; remember(); GAMES.hands.play(r); }, 'primary', { 'data-key': 'ArrowRight' })], title: round() });
  }
};

// ---- True or Nonsense ----
GAMES.facts = {
  name: 'True or Nonsense', line: 'A real fact or made up? Thumbs up or thumbs down!', min: 2, mins: 5, tags: ['bus', 'quick'],
  how: ['Read the sentence. On “Thumbs!” everybody shows thumbs up for true or thumbs down for nonsense.', 'Then you see the truth, and why. A point for everybody who was right.'],
  play(r) {
    const c = deal(Cards.facts(levels())); let right = [];
    screen({ both: c.t, body: [P('True or nonsense?', 'muted'), HUGE(c.t, 72, .46)], foot: [r.round ? btn('Finish', stopHere) : null, btn('3, 2, 1 …', () => countdown(() => { GS.sfx(c.yes ? 'pop' : 'error');
      screen({ body: [HUGE(c.yes ? 'True!' : 'Nonsense!', 88, .2), P(c.t), h('p', null, h('b', null, c.why)), P('Who was right? Tap them.', 'muted'), faces(r.ids, x => { right = x; }, { multi: true })], foot: btn('Next →', () => { right.forEach(i => point(i)); r.round++; remember(); GAMES.facts.play(r); }, 'primary wide'), title: round() }); GS.say(`${c.yes ? 'True' : 'Nonsense'}. ${c.why}`);
    }, ['3', '2', '1', 'Thumbs!']), 'primary')], title: round() });
  }
};
