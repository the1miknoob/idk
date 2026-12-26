'use strict';
// Cookie Thieves · Finger Duel · Who Starts?

// ---- Cookie Thieves: raccoons at night, votes by day. The phone tells the story ----
// ✏️ EDIT: who lives in the village, and what the phone says in the morning
const ROLES = {
  thief: ['Raccoon', 'You steal cookies at night. By day, act innocent!', 'Whose cookies do you steal?'],
  owl: ['Owl', 'You see in the dark. Every night you check one person.', 'Who do you watch tonight?'],
  dog: ['Dog', 'Every night you guard one jar, never the same twice in a row.', 'Whose jar do you guard?'],
  goose: ['Goose', 'You want the others to vote for you. Act a bit strange!', 'Who looks suspicious to you?'],
  squirrel: ['Squirrel', 'You hid a second jar. The first robbery doesn’t hurt you.', 'Who looks suspicious to you?'],
  neighbor: ['Neighbor', 'You love your cookies. Listen well and find the raccoons.', 'Who looks suspicious to you?']
};
const STORY = {
  robbed: ['{n} wakes up, reaches for the cookie jar and finds one sad crumb.', 'A scream from the kitchen! {n}’s jar is as empty as a Monday fridge.', 'Tiny footprints lead away from {n}’s window. The cookies are gone.', '{n} dreamed of cookies. Somebody else ate them.', 'All that’s left in {n}’s jar is a note: “Yum.”', 'Even the lid of {n}’s jar has been licked clean.', '{n} counts the cookies. Zero. Counts again. Still zero.', 'The whole village smells of butter and crime. {n} has been robbed!'],
  saved: ['Somebody came for the cookies, but a loud “Woof!” chased them away. Nothing is missing!', 'A raccoon tail got stuck in a door last night. All cookies are safe!', 'The dog looks very proud this morning. No cookies were stolen!'],
  spare: ['A jar was robbed, but its owner just smiles. There was a second one!', 'One jar is empty, and still nobody is sad. Clever squirrel!'],
  calm: ['A quiet night. Everybody slept well. A bit too well?', 'The village wakes up. All jars are full, for now.', 'Nothing happened last night. But somebody is up to something.']
};
GAMES.night = {
  name: 'Cookie Thieves', line: 'At night, raccoons steal cookies. By day the village votes: who was it?', min: 4, mins: 15, tags: ['bus'], cards: false,
  how: ['Everybody gets a secret role. At night the phone goes around and everybody taps somebody, so nobody can see who the raccoons are.', 'By day you talk, then point at somebody. The village wins when all raccoons are caught. The raccoons win when they are as many as the others.'],
  opts: [{ id: 'talk', name: 'Time to talk', picks: [[0, 'No limit'], [120, '2 min'], [240, '4 min']], def: 0 }],
  play(r) {
    const N = Rules.Night, s = N.start(r.ids, tally('night')), dark = { cls: 'night' }, role = id => ROLES[s.role[id]], a = x => (/^[aeiou]/i.test(x) ? 'an ' : 'a ') + x;
    const thieves = r.ids.filter(i => s.role[i] === 'thief');
    const night = () => { const all = Rules.from(N.alive(s), nextAlive()), go = i => i === all.length ? morning() : openFor(all[i], s.night === 1 ? 'Look at your secret role. Nobody else looks!' : `Night ${s.night}. Nobody else looks!`, () => room(all[i], () => go(i + 1), i === all.length - 1)); go(0); };
    const nextAlive = () => { const live = N.alive(s); return live[r.turn++ % live.length]; };
    // At night everybody sees the same kind of screen and taps somebody
    const room = (id, done, isLast) => {
      const me = s.role[id], bad = me === 'thief', raid = N.raid(s), mates = thieves.filter(i => i !== id && !s.out.includes(i)), agreed = mates.filter(i => s.picks[i]).map(i => `${name(i)} picked ${name(s.picks[i])}`).join('. ');
      const extra = bad && mates.length ? `With you: ${list(mates)}. ${raid ? agreed : ''}` : me === 'owl' && Object.keys(s.seen).length ? Object.entries(s.seen).map(([i, v]) => `${name(i)}: ${v === 'thief' ? 'raccoon!' : 'no raccoon'}`).join('. ') : '';
      screen({ ...dark, body: [h('span.tag', null, `Night ${s.night} · ${name(id)}`), H(`You are the ${role(id)[0]}`.replace('the Neighbor', 'a Neighbor').replace('the Raccoon', 'a Raccoon')), P(role(id)[1]), extra ? P(extra) : null, h('b', { style: 'font-size:19px' }, bad && !raid ? 'Nobody steals tonight. Who should look guilty?' : role(id)[2]), faces(N.targets(s, id), t => { const saw = N.pick(s, id, t); GS.sfx('click');
        screen({ ...dark, body: [art(face(t, 'sleep'), 'mid'), H(me === 'owl' ? `${name(t)} is ${saw === 'thief' ? 'a raccoon!' : 'no raccoon.'}` : me === 'dog' ? `You sit next to ${name(t)}’s jar.` : bad && raid ? `You sneak to ${name(t)}.` : `You keep an eye on ${name(t)}.`), P('Good night!')], foot: btn(isLast ? 'Hide it. Good morning!' : 'Hide and pass on →', () => { snd.pass(); done(); }, 'primary wide'), title: '' }); })], title: '' });
    };
    const morning = () => screen({ tint: '#ffd43b', body: [HUGE('Good morning!', 80, .25), P('Put the phone in the middle, everybody listens.')], foot: btn('What happened?', dawn, 'primary wide'), title: 'Cookie Thieves' });
    const dawn = () => {
      const d = N.dawn(s), feel = Object.entries(d.feel).sort((x, y) => y[1] - x[1]).slice(0, 3), text = Rules.one(STORY[d.robbed ? 'robbed' : d.spare ? 'spare' : d.saved ? 'saved' : 'calm']).replace('{n}', d.robbed ? name(d.robbed) : ''); d.robbed ? snd.boo() : GS.sfx('level');
      screen({ body: [d.robbed ? art(face(d.robbed, 'sad'), 'who') : null, h('h2', { style: 'font-weight:700' }, text), d.robbed ? P(`${name(d.robbed)} was ${a(role(d.robbed)[0].toLowerCase())} and is out. Shh, don’t say anything!`) : null, feel.length ? h('div.paper', { style: 'padding:12px 16px;gap:2px' }, P('Who the village dreamed of', 'muted'), h('b', { style: 'font-size:18px' }, feel.map(([i, n]) => `${name(i)} ${n}×`).join('   '))) : null], foot: btn('Go on', () => win() || talk(), 'primary wide'), title: `Day ${s.night - 1}` }); GS.say(text);
    };
    const talk = () => { screen({ body: [H('Who are the raccoons?'), P(`Talk, ask, accuse. ${N.alive(s).filter(i => s.role[i] === 'thief').length > 1 ? 'There are still some around.' : 'There is one left.'}`), h('div.row', { style: 'justify-content:center;gap:6px 14px' }, N.alive(s).map(i => h('div', { style: 'width:62px;font-weight:700;font-size:14px;overflow:hidden;text-overflow:ellipsis' }, art(face(i, 'think')), name(i))))], foot: btn('Vote', () => countdown(ask), 'primary wide'), title: `Day ${s.night - 1}` }); if (+r.opt.talk) timer(+r.opt.talk, () => { GS.sfx('level'); countdown(ask); }); };
    const ask = () => vote({ title: 'Who got the most fingers?', ids: N.alive(s), none: 'A tie: nobody goes home', pick: id => id ? suspense(`${name(id)} is …`, () => sent(id), id) : night() });
    const sent = id => { N.vote(s, id); const bad = s.role[id] === 'thief'; bad ? GS.sfx('win') : snd.boo(); screen({ tint: color(id), body: [art(face(id, bad ? 'thief' : s.role[id] === 'goose' ? 'laugh' : 'sad'), 'who'), HUGE(`${a(role(id)[0].toLowerCase())}!`, 90, .22), P(bad ? 'Caught with crumbs in the fur!' : s.role[id] === 'goose' ? 'Honk! That’s exactly what the goose wanted: 3 points.' : 'Oh no. The raccoons giggle.')], foot: btn('Go on', () => win() || night(), 'primary wide'), title: `Day ${s.night - 1}` }); };
    const win = () => { const w = N.winner(s); if (!w) return false; w === 'town' ? GS.sfx('win') : GS.sfx('lose');
      roundEnd({ title: w === 'town' ? 'The village wins!' : 'The raccoons win!', text: w === 'town' ? 'All raccoons are caught. Cookies for everybody!' : 'They ate everything. Not even crumbs are left.', node: P(r.ids.map(i => `${name(i)}: ${role(i)[0]}`).join(' · '), 'muted'), pts: N.score(s, w), next: () => GAMES.night.play(r) }); return true; };
    night();
  }
};

// ---- Finger Duel: 2 to 4 fingers on one phone ----
const DUEL = { green: 'Tap when it turns green!', same: 'Tap when both pictures are the same!', color: 'Tap when the word has the right color!', sum: 'Tap when the sum is right!', topic: '', five: '', mash: 'Tap as fast as you can!' };
const INKS = { red: '#d8293a', blue: '#1f6fe0', green: '#158a48', yellow: '#b98200' };
GAMES.duel = {
  name: 'Finger Duel', line: 'Phone on the table, fingers ready. The fastest one wins!', min: 2, mins: 4, tags: ['quick', 'loud'], cards: false,
  how: ['Put the phone flat on the table. Everybody gets a side.', 'Do what the middle says and tap your own side first. Too early? Then you’re out for this round. Three points win the duel.'],
  opts: [{ id: 'k', name: 'Fingers', picks: [[2, '2'], [3, '3'], [4, '4']], def: 2, when: n => n > 2 }],
  play(r) {
    const k = Math.min(+r.opt.k || 2, r.ids.length), who = Rules.Duel.next(r.ids, tally('duel'), k);
    screen({ body: [h('div.row', { style: 'justify-content:center;gap:16px' }, who.map(x => h('div', { style: 'font-weight:800;font-size:19px' }, art(face(x, 'sly'), 'mid'), name(x)))), H(`${list(who)}!`.length > 40 ? 'You play!' : list(who) + '!'), P('Phone flat on the table. Everybody taps their own color. Three points win.')], foot: btn('▶ Start', () => arena(r, who), 'gold wide'), title: round() });
  }
};
function arena(r, who) {
  const k = who.length, score = who.map(() => 0), keys = k === 2 ? ['a', 'l'] : k === 3 ? ['q', 'a', 'l'] : ['q', 'o', 'a', 'l'], box = h('div.arena.p' + k), mid = [h('div.mid-a.up'), h('div.mid-a')], center = h('div.center', null, mid); let out = [], hits = null, plan = null, step = null, order = [], no = 0;
  const zones = who.map((id, i) => { const z = h('button.zone', { type: 'button', style: `background:${color(id)}`, 'aria-label': `${name(id)} taps here` }, h('span', null, h('b', null, name(id)), h('i'), h('small.keys', null, keys[i].toUpperCase()))); z.onpointerdown = e => { e.preventDefault(); hit(i); }; return z; }); box.append(...zones, center);
  const paintScore = () => zones.forEach((z, i) => { z.querySelector('i').textContent = '●'.repeat(score[i]) + '○'.repeat(3 - score[i]); }), show = (make, cls = '') => { mid.forEach(m => { m.className = 'mid-a ' + (m === mid[0] ? 'up ' : '') + cls; m.replaceChildren(...[make()].flat()); }); };
  const text = (t, size = 1) => () => h('b', { style: `font-size:${size}em` }, t), onKey = e => { const i = keys.indexOf(e.key.toLowerCase()); if (i >= 0 && !e.repeat && !held) { e.preventDefault(); hit(i); } }; addEventListener('keydown', onKey);
  const over = () => removeEventListener('keydown', onKey), draw = s => () => s.pair && plan.kind === 'same' ? s.pair.map(p => art(Art.sign(p), 'sign')) : s.pair ? h('b', { style: `color:${INKS[s.pair[1]]};font-size:1.5em` }, s.pair[0].toUpperCase()) : h('b', { style: `font-size:${s.text.length > 12 ? 1 : 1.35}em` }, s.text);
  const next = () => {
    if (Math.max(...score) > 2) return done(); out = []; hits = null; zones.forEach(z => { z.className = 'zone'; z.querySelector('b').textContent = name(who[zones.indexOf(z)]); });
    if (!order.length) order = Rules.shuffle(Rules.Duel.kinds); const kind = no++ ? order.pop() : 'green'; let words = null, label = DUEL[kind];
    if (kind === 'topic') { const t = Rules.one(['animals', 'food', 'jobs', 'wear']), other = Object.keys(WORDS).filter(x => !['doing', 'ideas', 'shows', 'party', 'story', 'school', t].includes(x) && !(t === 'wear' && x === 'sport') && x !== 'nature'); words = { good: Words.list('', [1], [t]).map(w => w.t), bad: Words.list('', [1], other).map(w => w.t) }; label = `Tap when you see ${{ animals: 'an animal', food: 'food or a drink', jobs: 'a job', wear: 'something to wear' }[t]}!`; }
    plan = Rules.Duel.plan(kind, Math.random, words); if (kind === 'five') label = `Count in your head. Tap after ${plan.target} seconds!`; show(text(label, .74)); snd.beep(); GS.say(label);
    later(kind === 'five' || kind === 'topic' ? 3000 : 2300, () => { if (kind === 'mash') { hits = who.map(() => 0); show(text('Go!', 1.6), 'hot'); snd.beep(true); later(5000, () => { const m = Math.max(...hits), w = hits.filter(x => x === m).length === 1 ? hits.indexOf(m) : -1, h2 = hits; hits = null; zones.forEach((z, i) => { z.querySelector('b').textContent = h2[i] + ' taps'; }); won(w); }); }
      else if (kind === 'five') { const t0 = performance.now(); hits = who.map(() => null); hits.t0 = t0; show(text('Go!', 1.6), 'hot'); snd.beep(true); later(900, () => show(text('…', 1.6))); step = later(plan.target * 1000 + 4500, five); } else run2(0); });
  };
  const run2 = i => { const s = plan.steps[i]; if (!s) return won(-1); step = s; show(plan.kind === 'green' ? text(s.hit ? 'NOW!' : 'Wait …', 1.6) : draw(s), plan.kind === 'green' ? (s.hit ? 'go' : 'wait') : ''); if (plan.kind !== 'green') GS.tone(420, .03, 'square', .03); s.off = later(s.ms, () => run2(i + 1)); };
  const five = () => { const t = hits; hits = null; let w = -1, best = 99; t.forEach((x, i) => { if (x == null) return; const d = Math.abs(x - plan.target); zones[i].querySelector('b').textContent = x.toFixed(2) + ' s'; if (d < best) { best = d; w = i; } }); won(w); };
  function hit(i) {
    if (!plan || out.includes(i) || held) return; if (plan.kind === 'mash') { if (hits) { hits[i]++; zones[i].classList.toggle('tick'); } return; }
    if (plan.kind === 'five') { if (hits && hits[i] == null) { hits[i] = (performance.now() - hits.t0) / 1000; zones[i].classList.add('did'); GS.sfx('click'); if (hits.every(x => x != null)) { stop(step); later(500, five); } } return; }
    if (!step || !plan.steps.includes(step)) return; if (step.hit) { stop(step.off); return won(i); }
    out.push(i); zones[i].classList.add('early'); zones[i].querySelector('b').textContent = 'Too early!'; snd.no(); if (out.length >= k - 1) { stop(step.off); won(who.findIndex((_, x) => !out.includes(x))); }
  }
  const won = i => { plan = null; step = null; if (i >= 0) { score[i]++; zones[i].classList.add('won'); GS.sfx('point'); GS.buzz(40); show(text(`${name(who[i])}!`, 1.2), 'hot'); GS.say(`${name(who[i])} gets the point`); } else show(text('Nobody!', 1.2)); paintScore(); later(1700, next); };
  const done = () => { over(); const w = score.indexOf(Math.max(...score)); GS.sfx('win'); roundEnd({ title: `${name(who[w])} wins the duel!`, pts: Object.fromEntries(who.map((id, i) => [id, i === w ? 4 : score[i]])), label: 'Next duel', next: () => GAMES.duel.play(r) }); };
  screen({ cls: 'solo fight', body: box, title: '' }); paintScore(); next();
  const watch = setInterval(() => { if (!box.isConnected) { over(); clearInterval(watch); } }, 500); // the game was stopped: let go of the keys
}

// ---- Who Starts? All fingers on the phone, it picks one ----
GAMES.who = {
  name: 'Who Starts?', line: 'Everybody puts a finger on the screen. The phone picks one of you, or makes two teams.', min: 2, mins: 1, tags: ['bus', 'quick'], cards: false, tool: true,
  how: ['Everybody puts one finger on the screen and keeps it there. After a moment the phone picks.', 'Too many people for one screen, or no touch screen? Let it pick a name.'],
  opts: [{ id: 'mode', name: 'Pick', picks: [['one', 'One of us'], ['two', 'Two teams']], def: 'one' }],
  play(r) {
    const area = h('div.touch-area'), tip = h('div.tip', null, h('h2', null, 'All fingers on the screen!'), h('p.muted', null, 'Keep them there until the phone has picked.')), dots = new Map(); let wait = null, fixed = false, k = 0; area.append(tip);
    const place = (d, e) => { d.style.left = e.clientX + 'px'; d.style.top = e.clientY + 'px'; }, clear = () => { dots.forEach(d => d.remove()); dots.clear(); fixed = false; tip.style.display = ''; area.className = 'touch-area'; };
    const again = () => { stop(wait); if (fixed) return; tip.style.display = dots.size ? 'none' : ''; if (dots.size > 1) wait = later(1700, choose); };
    const choose = () => { fixed = true; const all = [...dots.values()]; if (r.opt.mode === 'two') { Rules.shuffle(all).forEach((d, i) => { d.style.setProperty('--c', i % 2 ? '#62c8ff' : '#ff7f74'); d.classList.add('team'); d.textContent = i % 2 ? 'B' : 'A'; }); GS.sfx('win'); } else { const w = Rules.one(all); all.forEach(d => d.classList.add(d === w ? 'yes' : 'no')); GS.sfx('win'); } GS.buzz(120); };
    area.onpointerdown = e => { e.preventDefault(); if (fixed && ![...dots.keys()].some(x => x > 0 && dots.get(x).down)) clear(); if (fixed) return; try { area.setPointerCapture(e.pointerId); } catch (x) {} const d = h('i.dot', { style: `--c:${Art.LOOKS[[0, 6, 2, 4, 8, 9, 1, 5, 3, 7, 10, 11][k++ % 12]][0]}` }); d.down = true; place(d, e); area.append(d); dots.set(e.pointerId, d); GS.tone(300 + dots.size * 90, .08, 'sine', .1); again(); };
    area.onpointermove = e => { const d = dots.get(e.pointerId); if (d && !fixed) place(d, e); }; area.onpointerup = area.onpointercancel = e => { const d = dots.get(e.pointerId); if (!d) return; d.down = false; if (!fixed) { d.remove(); dots.delete(e.pointerId); again(); } };
    screen({ cls: 'solo', body: [area, h('div', { style: 'position:absolute;bottom:20px;z-index:3' }, btn('🎲 Pick a name instead', () => { if (r.opt.mode === 'two') { const [x, y] = Rules.teams(r.ids, 2); return screen({ body: [H('Two teams'), h('div.two', null, h('div', null, list(x)), h('div', null, list(y)))], foot: [btn('Back', () => GAMES.who.play(r)), btn('↻ Again', e => { GAMES.who.play(r); document.querySelector('#p-body .btn').click(); }, 'primary')], title: 'Who Starts?' }); } const id = Rules.one(r.ids); suspense('And it is …', () => { GS.sfx('win'); screen({ tint: color(id), body: [art(face(id, 'laugh'), 'who'), HUGE(`${name(id)}!`, 110, .25)], foot: [btn('Other games', leave), btn('↻ Again', () => GAMES.who.play(r), 'primary')], title: 'Who Starts?' }); }); }))], title: 'Who Starts?' });
  }
};
