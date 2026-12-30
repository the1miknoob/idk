'use strict';
// No Clue · Act, Draw, Explain · Forehead · Splash, and the drawing pad for all games with a pencil

// ---- The drawing pad: a square picture. Lines are saved as numbers from 0 to 1, so every screen size shows the same picture ----
const PENS = ['#14182b', '#e0364b', '#1f7ae0', '#1f9d57', '#f5b800', '#8a4b1f'];
function paint(ctx, size, lines, upTo = Infinity) {
  ctx.clearRect(0, 0, size, size); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, size, size); ctx.lineCap = ctx.lineJoin = 'round'; let left = upTo;
  for (const l of lines) {
    if (left <= 0) break; const p = l.p, n = Math.min(p.length / 2, left); left -= n; ctx.strokeStyle = ctx.fillStyle = l.c; ctx.lineWidth = size * (l.w || .016); ctx.beginPath(); ctx.moveTo(p[0] * size, p[1] * size);
    if (n < 2) { ctx.arc(p[0] * size, p[1] * size, ctx.lineWidth / 2, 0, 7); ctx.fill(); continue; }
    for (let i = 1; i < n - 1; i++) { const x = p[i * 2] * size, y = p[i * 2 + 1] * size; ctx.quadraticCurveTo(x, y, (x + p[i * 2 + 2] * size) / 2, (y + p[i * 2 + 3] * size) / 2); }
    ctx.lineTo(p[n * 2 - 2] * size, p[n * 2 - 1] * size); ctx.stroke();
  }
}
const still = (lines, size, cls = '') => { const c = h('canvas' + cls, { width: size * 2, height: size * 2, style: `width:${size}px;height:${size}px`, role: 'img', 'aria-label': 'A drawing' }); paint(c.getContext('2d'), size * 2, lines); return c; };
// tools: colors, undo and clear. one = only one line is allowed (One Line Each)
function pad({ lines = [], pen = PENS[0], tools = true, one = false, onLine }) {
  const cv = h('canvas', { 'aria-label': 'Draw here with your finger or the mouse', role: 'img' }), box = h('div.cv', null, cv), ctx = cv.getContext('2d'), me = { lines, box, pen, locked: false, draw }; let size = 0, cur = null;
  function draw() { if (size) paint(ctx, cv.width, lines); }
  const fitIt = () => { const r = box.getBoundingClientRect(), s = Math.floor(Math.min(r.width, r.height - 6, 720)); if (s < 40 || s === size) return; size = s; cv.style.width = cv.style.height = s + 'px'; cv.width = cv.height = Math.round(s * Math.min(2, devicePixelRatio || 1)); draw(); };
  new ResizeObserver(fitIt).observe(box);
  const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height].map(v => Math.round(Math.max(0, Math.min(1, v)) * 1000) / 1000); };
  cv.onpointerdown = e => { if (me.locked || cur) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} cur = { id: e.pointerId, l: { c: me.pen, w: one ? .02 : .016, p: at(e) } }; lines.push(cur.l); draw(); };
  cv.onpointermove = e => { if (!cur || e.pointerId !== cur.id) return; for (const ev of (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e])) { const [x, y] = at(ev), p = cur.l.p, n = p.length; if (Math.hypot(x - p[n - 2], y - p[n - 1]) > .006 && n < 3000) p.push(x, y); } draw(); };
  cv.onpointerup = cv.onpointercancel = e => { if (!cur || e.pointerId !== cur.id) return; const l = cur.l; cur = null; if (one) me.locked = true; if (onLine) onLine(l); };
  me.undo = () => { if (cur || !lines.length) return; lines.pop(); me.locked = false; draw(); }; me.stop = () => { cur = null; me.locked = true; };
  me.tools = tools ? h('div.row', { style: 'justify-content:center;gap:7px' }, PENS.map((c, i) => h('button.icon-btn', { type: 'button', 'aria-label': ['Black', 'Red', 'Blue', 'Green', 'Yellow', 'Brown'][i], style: `width:40px;height:40px;background:${c};${i ? '' : 'outline:3px solid var(--link);outline-offset:2px'}`, onclick: e => { me.pen = c; [...e.currentTarget.parentNode.children].forEach(b => { b.style.outline = ''; }); e.currentTarget.style.outline = '3px solid var(--link)'; e.currentTarget.style.outlineOffset = '2px'; } })), h('button.icon-btn', { type: 'button', style: 'width:44px;height:40px', 'aria-label': 'Take the last line back', onclick: me.undo }, '↶')) : null;
  return me;
}

// The truth comes out: who had no clue, and did you find them? (for No Clue and One Line Each)
function truth(r, { who, c, twin, use, again }, voted) {
  suspense(`${list(voted)}…`, () => {
    const found = who.filter(i => voted.includes(i)), all = found.length === who.length, f = found[0] || voted[0]; if (found.length) GS.sfx('win'); else snd.boo();
    const end = right => roundEnd({ title: !found.length ? `It was ${list(who)}!` : right ? 'Right! Saved at the last second.' : all ? `You found ${who.length > 1 ? 'both' : name(who[0])}!` : `Half right! It was ${list(who)}.`, text: twin ? `Most of you had “${c.a}”, ${list(who)} had “${c.b}”.` : `The word was “${c.t}”.`, pts: Rules.Odd.score(r.ids, who, voted, right), next: again });
    const guess = () => { // the one who was found may still guess the word
      const pool = c.topic ? Words.list(use, levels(), [c.topic]) : [...own('words'), ...Words.list(use, levels())], six = Rules.shuffle([c, ...Rules.shuffle(pool.filter(x => x.t !== c.t)).slice(0, 5)]);
      screen({ body: [H(`Last chance, ${list(found)}! What was the word?`), h('div.words', null, six.map(x => btn(x.t, () => { const ok = x.t === c.t; ok ? GS.sfx('win') : snd.no(); end(ok); })))], title: round() });
    };
    screen({ tint: color(f), body: [art(face(f, found.length ? 'wow' : 'sad'), 'who'), HUGE(found.length ? `${list(found)} had ${twin ? 'the other word' : 'no clue'}!` : `${list(voted)} knew the word!`, 60, .25), P(found.length ? (twin ? 'Well spotted!' : 'Well spotted! But there is one last chance…') : 'Oh no. Wrong one!')], foot: btn('Go on', found.length && !twin ? guess : () => end(false), 'primary wide'), title: round() });
  }, voted[0]);
}

// ---- No Clue ----
GAMES.odd = {
  name: 'No Clue', line: 'Everybody sees the secret word. One of you has no clue. Find out who!', min: 3, mins: 5, tags: ['bus', 'quick'],
  how: ['The phone goes around and everybody looks at the secret word. One of you only sees “No clue!”', 'Then everybody says one word about the secret. Not too clear! In the end you all point at somebody.'],
  opts: [{ id: 'see', name: 'Without a clue you see', picks: [['topic', 'Topic only'], ['none', 'Nothing'], ['twin', 'Similar word']], def: 'topic' }, { id: 'talk', name: 'Time to talk', picks: [[0, 'No limit'], [120, '2 min'], [240, '4 min']], def: 0 }],
  play(r) {
    const twin = r.opt.see === 'twin'; let c = twin ? deal(Words.twins(levels())) : deal(Words.list('s', levels()), own('words')); if (twin && Math.random() < .5) c = { ...c, a: c.b, b: c.a };
    const { who, start } = Rules.Odd.deal(r.ids, tally('odd')), two = who.length > 1, topic = c.topic ? WORDS[c.topic].name : 'Your own cards', tag = r.opt.see === 'topic' ? topic : twin ? 'Your word' : 'The secret word';
    const secret = id => () => { const no = who.includes(id); return twin ? secretCard(tag, no ? c.b : c.a, `${two ? 'Two of you have' : 'One of you has'} a different word. Maybe it’s you!`) : no ? secretCard(tag, 'No clue!', 'Act as if you knew it, and listen well.') : secretCard(tag, c.t, `${two ? 'Two of you have' : 'One of you has'} no clue. Don’t say too much!`); };
    const order = Rules.from(r.ids, nextUp()), pass = i => i < order.length ? secretTo(order[i], secret(order[i]), () => pass(i + 1), i === order.length - 1) : talk();
    const talk = () => {
      screen({ body: [art(face(start, 'think'), 'mid'), HUGE(`${name(start)} starts`, 62, .2), P('Everybody says one word about the secret, two times around. Then you vote.')], foot: [btn('👁 Forgot it?', () => screen({ body: [H('Who forgot the word?'), faces(r.ids, id => secretTo(id, secret(id), talk, true))], foot: btn('Back', talk) })), btn('Vote', () => countdown(ask), 'primary')], title: round() });
      if (r.opt.talk) timer(r.opt.talk, () => { GS.sfx('level'); countdown(ask); }); GS.say(`${name(start)} starts.`);
    };
    const ask = () => {
      if (!two) return vote({ title: 'Who got the most fingers?', pick: id => id ? show([id]) : screen({ body: [H('A tie!'), P('Everybody says one more word. Then point again.')], foot: btn('Vote again', () => countdown(ask), 'primary') }) });
      let got = []; const ok = btn('Show the truth', () => show(got), 'primary', { disabled: true }); screen({ body: [H('Who got the most fingers? Tap two.'), faces(r.ids, x => { got = x; ok.disabled = x.length !== 2; }, { multi: true })], foot: ok, title: round() });
    };
    const show = voted => truth(r, { who, c, twin, use: 's', again: () => GAMES.odd.play(r) }, voted);
    pass(0);
  }
};

// ---- Act, Draw, Explain ----
const DO = { act: ['Act it', 'Act it out! No sounds, no words.', 'a'], draw: ['Draw it', 'Draw it! No letters, no numbers.', 'd'], explain: ['Explain it', 'Explain it! Don’t say the forbidden words.', ''] };
const TEAM = [['Red team', '#ff7f74'], ['Blue team', '#62c8ff'], ['Yellow team', '#ffd43b']];
GAMES.act = {
  name: 'Act, Draw, Explain', line: 'Show as many words as you can before the time is up.', min: 3, mins: 10, tags: ['loud', 'draw'],
  how: ['Only one of you sees the words and acts, draws or explains them. The others shout what it is.', 'Playing alone: you and the one who guessed it get a point. Teams: only your own team may guess.'],
  opts: [{ id: 'how', name: '', picks: [['mix', 'Mix'], ['act', 'Act'], ['draw', 'Draw'], ['explain', 'Explain']], def: 'mix' }, { id: 'teams', name: 'Who with whom', picks: [[0, 'Everybody alone'], [2, '2 teams'], [3, '3 teams']], def: 0, when: n => n > 3 }, { id: 'time', name: 'Seconds', picks: [[45, '45'], [60, '60'], [90, '90']], def: 60 }],
  play(r) {
    const k = r.ids.length > 3 ? +r.opt.teams : 0; if (r.ids.length < k * 2) r.opt.teams = 2;
    if (!k) return actTurn(r); r.teams = Rules.teams(r.ids, Math.min(k, Math.floor(r.ids.length / 2)));
    screen({ body: [H('The teams'), h('div.board', null, r.teams.map((t, i) => h('div.paper', { style: `display:block;background:${TEAM[i][1]};color:#14182b;padding:10px 14px` }, h('b', { style: 'font-size:20px;display:block' }, TEAM[i][0]), list(t))))], foot: [btn('🔀 Mix again', () => GAMES.act.play(r)), btn('Start', () => actTurn(r), 'primary')], title: round() });
  }
};
function actTurn(r) {
  const n = r.turns = r.turns || 0, team = r.teams ? r.teams[n % r.teams.length] : null, id = team ? team[Math.floor(n / r.teams.length) % team.length] : nextUp(); r.turns++;
  const kinds = Object.keys(DO).filter(x => x !== r.lastKind), kind = r.opt.how === 'mix' ? Rules.one(kinds) : r.opt.how, [label, rule, use] = DO[kind], pts = {}, log = []; r.lastKind = kind; let t = null, sketch = null;
  const fresh = l => l.some(c => !S.used[Rules.key(c)]), word = () => kind === 'explain' ? deal(fresh(Words.taboo(levels())) ? Words.taboo(levels()) : Words.list('s', levels()), own('words')) /* all cards with forbidden words seen? Then normal words */ : deal(Words.list(use, levels()), own('words')); let c = null;
  const next = () => { c = word(); kind === 'draw' ? look() : view(); };
  const tag = () => h('span.tag', null, label), keys = extra => [extra, btn('✕ Skip', () => { log.push([c.t, 0]); snd.no(); next(); }, 'bad', { 'data-key': 'ArrowLeft' }), btn('✓ Got it', got, 'good', { 'data-key': 'ArrowRight' })];
  const view = () => { if (t) t.wait = false; screen({ keep: t, body: [tag(), HUGE(c.t, 110, kind === 'explain' ? .24 : .4), c.no ? h('div.paper', null, P('Don’t say', 'muted'), h('b', { style: 'font-size:clamp(19px,4.6vmin,30px);line-height:1.35' }, c.no.join(' · '))) : null], foot: keys(), title: `${name(id)} · ${label.toLowerCase()}` }); };
  // Drawing: first only the artist sees the word, then it hides and everybody may look
  const look = () => { t.wait = true; screen({ keep: t, body: [P('Only you look. Draw:'), HUGE(c.t, 96, .35)], foot: btn('Hide it and draw', () => { sketch = pad({}); board2(); }, 'primary wide'), title: `${name(id)} · draw it` }); };
  const board2 = () => { t.wait = false; const peek = btn('👁 Peek', null, 'hold'), sec = h('b', { style: 'min-height:1.3em;font-size:19px' }, 'What is it?'), on = v => { sec.textContent = v ? c.t : 'What is it?'; }; peek.onpointerdown = e => { e.preventDefault(); on(1); }; peek.onpointerup = peek.onpointerleave = peek.onpointercancel = () => on(0); peek.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); on(1); } }; peek.onkeyup = peek.onblur = () => on(0); screen({ keep: t, body: [sec, sketch.box, sketch.tools], foot: keys(peek), title: `${name(id)} draws` }); };
  function got() {
    const point = who => { [id, ...(who || [])].forEach(i => { pts[i] = (pts[i] || 0) + 1; }); log.push([c.t, 1]); snd.yes(); next(); };
    if (team) return point(team.filter(i => i !== id)); t.wait = true;
    screen({ keep: t, body: [H('Who guessed it?'), faces(r.ids.filter(i => i !== id), i => point([i]))], foot: btn('Nobody, go back', () => kind === 'draw' ? board2() : view()), title: round() });
  }
  const end = () => { GS.sfx('lose'); GS.buzz(200); const good = log.filter(l => l[1]).length, all = r.ids.length, full = r.turns % (r.teams ? r.teams.length : all) === 0;
    roundEnd({ title: good ? `Time’s up! ${good} ${good === 1 ? 'word' : 'words'}` : 'Time’s up!', text: full ? 'Everybody had a turn: a good moment to stop, or go on.' : null, node: log.length ? h('p.muted', null, log.map(l => (l[1] ? '✓ ' : '✕ ') + l[0]).join('   ')) : null, pts, label: 'Next turn', next: () => actTurn(r) }); };
  openFor(id, (team ? `${TEAM[r.teams.indexOf(team)][0]}: ` : '') + rule, () => countdown(() => { t = timer(+r.opt.time, end); next(); }, ['3', '2', '1', 'Go!']), `${name(id)}: hold to start`);
}

// ---- Forehead ----
const upNess = e => Math.cos((e.beta || 0) * Math.PI / 180) * Math.cos((e.gamma || 0) * Math.PI / 180); // 1: the screen looks at the ceiling, 0: straight ahead, -1: at the floor
GAMES.forehead = {
  name: 'Forehead', line: 'The word is on your forehead. The others explain it, you guess.', min: 2, mins: 8, tags: ['loud', 'quick'],
  how: ['Hold the phone on your forehead, screen to the others. They explain the word, you guess.', 'Right? Nod, so that the screen looks at the floor. Skip? Tilt it up to the ceiling. Or a friend taps the keys.'],
  opts: [{ id: 'by', name: 'Next word by', picks: [['tilt', 'Tilting the phone'], ['tap', 'Tapping']], def: matchMedia('(pointer: coarse)').matches ? 'tilt' : 'tap' }, { id: 'time', name: 'Seconds', picks: [[45, '45'], [60, '60'], [90, '90']], def: 60 }],
  play(r) {
    const id = nextUp(), lv = levels(), left = l => l.filter(c => !S.used[Rules.key(c)]).length; let pool = null, off = () => {};
    const topics = Rules.shuffle(Object.keys(WORDS)).map(t => [t, Math.min(16, left(Words.list('f', lv, [t])))]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]); // only topics with enough words you haven't seen
    const ready = async () => { // iPhones ask if tilting is allowed. If not, there are always the keys
      let tilt = r.opt.by === 'tilt' && 'DeviceOrientationEvent' in window; if (tilt && DeviceOrientationEvent.requestPermission) try { tilt = await DeviceOrientationEvent.requestPermission() === 'granted'; } catch (e) { tilt = false; }
      if (r.opt.by === 'tilt' && !tilt) noTilt(); countdown(() => go(tilt), ['On your forehead!', '3', '2', '1'], color(id));
    };
    const noTilt = () => GS.toast('This device doesn’t tell us how it is tilted. A friend taps: right for “Got it”, left to skip.', 4600);
    const go = tilt => {
      const log = []; let c = null, armed = false, busy = false, felt = 0; const t = timer(+r.opt.time, end), box = h('div.fh'), wrap = h('div.fh-in', null, box);
      const next = ok => { if (busy) return; if (c) { log.push([c.t, ok ? 1 : 0]); ok ? snd.yes() : snd.no(); GS.buzz(ok ? 60 : 25); busy = true; box.className = 'fh ' + (ok ? 'ok' : 'no'); box.firstChild.textContent = ok ? 'Yes!' : 'Skip'; fitAll(); return later(420, () => { busy = false; c = null; next(); }); } if (!left(pool)) pool = Words.list('f', lv); c = deal(pool, own('words')); box.className = 'fh'; box.firstChild.textContent = c.t; fitAll(); };
      box.append(HUGE('', 190, .62), h('button.fh-b', { type: 'button', 'data-key': 'ArrowLeft', onclick: () => next(0) }, '✕ Skip'), h('button.fh-b.r', { type: 'button', 'data-key': 'ArrowRight', onclick: () => next(1) }, '✓ Got it'));
      const feel = e => { if (e.beta == null) return; felt++; const u = upNess(e); if (Math.abs(u) < .42) armed = true; else if (armed && !busy && !held && Math.abs(u) > .62) { armed = false; next(u < 0 ? 1 : 0); } }; if (tilt) { addEventListener('deviceorientation', feel); later(2500, () => { if (!felt) noTilt(); }); } off = () => removeEventListener('deviceorientation', feel);
      screen({ keep: t, cls: 'solo fore', body: wrap, title: `${name(id)} guesses` }); next();
      function end() { off(); GS.sfx('lose'); GS.buzz(250); if (c && !busy) log.push([c.t, 0]); const sure = () => { const n = log.filter(l => l[1]).length; roundEnd({ title: `${name(id)}: ${n} ${n === 1 ? 'word' : 'words'}!`, pts: { [id]: n }, label: 'Next one', next: () => GAMES.forehead.play(r) }); };
        const wordsBox = h('div.words'), draw = () => wordsBox.replaceChildren(...log.map(l => btn((l[1] ? '✓ ' : '✕ ') + l[0], () => { l[1] = 1 - l[1]; draw(); }, l[1] ? 'primary' : '', { 'aria-pressed': String(!!l[1]) }))); draw();
        screen({ body: [H('Time’s up!'), P('Something wrong? Tap a word to change it.', 'muted'), wordsBox], foot: btn('Count the points', sure, 'gold wide'), title: round() }); }
    };
    const pick = list2 => { pool = list2; screen({ tint: color(id), body: [art(face(id, 'laugh'), 'who'), HUGE(`Ready, ${name(id)}?`, 60, .2), P(r.opt.by === 'tilt' ? 'Phone on your forehead, screen to the others. Nod for “Got it”, look up to skip.' : 'Phone on your forehead, screen to the others. A friend taps the right side for “Got it”, the left side to skip.')], foot: btn('▶ Start', ready, 'gold wide tall'), title: round() }); };
    screen({ tint: color(id), body: [art(face(id), 'mid'), HUGE(`${name(id)}, pick a topic!`, 54, .2), h('div.words', null, topics.map(k => btn(`${WORDS[k].ic} ${WORDS[k].name}`, () => pick(Words.list('f', lv, [k])))), btn('🎲 A bit of everything', () => pick(Words.list('f', lv))))], title: round() });
  }
};

// ---- Splash ----
const balloonArt = '<svg viewBox="0 0 200 210" aria-hidden="true"><path d="M100 26L86 6H114Z" fill="#c2255c"/><ellipse cx="102" cy="120" rx="88" ry="86" fill="#c2255c"/><ellipse cx="99" cy="116" rx="85" ry="82" fill="#ff5c93"/><path d="M36 104Q42 66 78 56" fill="none" stroke="#ffd3e2" stroke-width="12" stroke-linecap="round"/><path d="M68 118Q76 108 84 118M116 118Q124 108 132 118" fill="none" stroke="#14182b" stroke-width="7" stroke-linecap="round"/><path d="M84 142Q100 158 116 142" fill="none" stroke="#14182b" stroke-width="7" stroke-linecap="round"/></svg>';
GAMES.splash = {
  name: 'Splash', line: 'Say something that fits, pass the phone on. Who holds the water balloon when it bursts?', min: 3, mins: 5, tags: ['loud', 'quick'],
  how: ['Say one thing that fits the topic, then pass the phone on, quickly! Nothing may be said twice.', 'The balloon bursts sooner or later. Nobody knows when. Everybody who stays dry gets a point.'],
  opts: [{ id: 'long', name: 'The balloon bursts', picks: [['fast', 'Soon'], ['mid', 'Sometime'], ['slow', 'Late']], def: 'mid' }],
  play(r) {
    let c = card('splash'); const first = r.wet || nextUp();
    const start = () => {
      const all = Rules.fuse(Math.random, ...{ fast: [8, 24], mid: [14, 45], slow: [28, 75] }[r.opt.long]), b = art(balloonArt, 'loon'), topic = HUGE(c.t, 58, .26); let drip = 0;
      const t = clock(all, burst, left => { const f = 1 - left / all; b.style.setProperty('--s', (.62 + f * .3 + Math.random() * .1).toFixed(3)); drip -= .05; if (drip <= 0) { drip = 1.05 - f * .55 - Math.random() * .25; GS.tone(620 + Math.random() * 200, .07, 'sine', .09, 0, 1150); } }); // it looks full early, so nobody can count on it
      screen({ keep: t, body: [topic, b], foot: btn('↻ Another topic', () => { c = card('splash'); topic.textContent = c.t; fitAll(); }, 'wide'), title: round(), cls: 'wetter' });
    };
    const burst = () => {
      GS.tone(900, .1, 'sawtooth', .2, 0, 90); for (let i = 0; i < 9; i++) GS.tone(300 + Math.random() * 900, .12, 'sine', .08, .04 + i * .035, 150); GS.buzz(400); GS.say('Splash!');
      const drops = h('div.drops', { 'aria-hidden': 'true' }, Array.from({ length: 26 }, (_, i) => h('i', { style: `--a:${i * 13.8}deg;--d:${25 + (i * 37) % 40}vmax;--z:${14 + (i * 23) % 34}px` }))); screen({ cls: 'solo soaked', body: [GS.calm() ? null : drops, HUGE('SPLASH!', 150, .4)], title: round() });
      later(1500, () => vote({ title: 'Who got wet?', none: null, pick: id => { r.wet = id; roundEnd({ title: `${name(id)} is soaked!`, text: 'Everybody else stays dry and gets a point.', node: art(face(id, 'wet'), 'mid'), pts: Object.fromEntries(r.ids.map(i => [i, i === id ? 0 : 1])), next: () => GAMES.splash.play(r) }); } }));
    };
    screen({ tint: color(first), body: [art(face(first), 'mid'), HUGE(c.t, 72, .3), P(`${name(first)} starts. Say something that fits and pass the phone on, quickly!`)], foot: [btn('↻ Another topic', () => { r.wet = first; GAMES.splash.play(r); }), btn('▶ Start', start, 'gold')], title: round() });
  }
};
