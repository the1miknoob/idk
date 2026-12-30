// ⌨ The rules of the typing games (no drawing, so a robot can play them in Node to see if they're fair)
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined', T = node ? require('./texts.js') : root.TypeTexts;
  const bare = c => c.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace('ß', 's').replace('œ', 'o').replace('æ', 'a'), same = (a, b) => a !== undefined && b !== undefined && (a.toLowerCase() === b.toLowerCase() || bare(a) === bare(b));   // (in games é may be typed as e)
  const pool = lang => T.allWords(lang).filter(w => /^\p{L}+$/u.test(w)).map(w => w.toLowerCase()), clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  // ---------- Falling words ----------
  // ✏️ EDIT: for easy, normal, hard: lives (houses), how much of your own speed it asks for, seconds a word needs to fall
  const LEVELS = [{ name: 'Easy', lives: 5, load: .42, fall: 15 }, { name: 'Normal', lives: 5, load: .62, fall: 12 }, { name: 'Hard', lives: 4, load: .82, fall: 10 }];
  const GIFTS = { ice: ['snow', 'ice', 'cold', 'winter', 'frost'], bomb: ['boom', 'bang', 'blast'], heart: ['heal', 'repair', 'fix'] };
  class Fall {
    constructor({ level = 0, lang = 'en', wpm = 0, rnd, touch = false }) {
      this.L = LEVELS[level] || LEVELS[0]; this.rnd = rnd; this.pool = pool(lang); this.speed = clamp(wpm || (touch ? 13 : 15), 8, 140); this.lives = this.max = this.L.lives;
      Object.assign(this, { wave: 0, list: [], queue: [], target: null, boss: null, score: 0, combo: 0, top: 0, killed: 0, hits: 0, misses: 0, bosses: 0, cold: 0, rest: 0, time: 0, over: false, ev: [], id: 0 }); this.next();
    }
    get mult() { return 1 + Math.min(4, Math.floor(this.combo / 5)); }
    word(min, max) { const free = new Set(this.list.map(w => w.text[0])); if (this.boss) free.add(this.boss.text[0]); let w = ''; for (let i = 0; i < 60; i++) { w = this.rnd.of(this.pool); if (w.length >= min && w.length <= max && !free.has(w[0])) return w; } return w; }
    next() {   // the next wave. Every fifth one brings a boss
      this.wave++; const n = this.wave, L = this.L; this.cps = this.speed * 5 / 60 * L.load * (1 + .1 * (n - 1)); this.fall = Math.max(5, L.fall - n * .3); this.wait = 1; this.len = [n < 4 ? 2 : n < 9 ? 3 : 4, Math.min(11, 3 + Math.floor(n * .55))];
      if (n % 5 === 0) { const k = 3 + Math.floor(n / 5) * 2; this.boss = { id: ++this.id, boss: true, text: '', n: 0, left: k, all: k, x: .5, y: .1, hurt: 0 }; this.boss.text = this.word(4, 7); this.boss.v = .88 / ((k * 6.5) / this.cps * 1.5 + 8); this.bolt = 4; this.queue = []; this.ev.push(['boss']); }
      else { this.queue = Array(5 + Math.min(11, n)).fill('word'); if (n > 1) this.queue[2 + this.rnd.int(this.queue.length - 2)] = this.lives < this.max && this.rnd() < .5 ? 'heart' : this.rnd() < .5 ? 'ice' : 'bomb'; this.ev.push(['wave', n]); }
    }
    add(kind, text) { const lane = this.list.map(w => w.x); let x = .5; for (let i = 0; i < 14; i++) { x = .1 + this.rnd() * .8; if (lane.slice(-3).every(o => Math.abs(o - x) > .2)) break; } const w = { id: ++this.id, kind, text, n: 0, x, y: 0, v: 1 / (kind === 'bolt' ? Math.max(4.5, this.fall * .6) : this.fall) }; if (kind === 'bolt') { const side = this.rnd() < .5 ? -1 : 1; w.x = clamp(this.boss.x + side * (.24 + this.rnd() * .2), .07, .93); w.y = this.boss.y; } this.list.push(w); return w; }
    step(dt) {
      if (this.over) return; const L = this.L, k = this.cold > 0 ? .3 : 1; this.cold = Math.max(0, this.cold - dt); this.time += dt;
      if (this.rest > 0) { this.rest -= dt; if (this.rest <= 0) this.next(); return; }
      this.wait -= dt * k; if (this.wait <= 0 && this.queue.length) { const kind = this.queue.shift(), g = GIFTS[kind], w = this.add(kind, g ? this.rnd.of(g.filter(x => !this.list.some(o => o.text[0] === x[0]))) || this.word(3, 5) : this.word(...this.len)); this.wait = Math.min([5.5, 5, 4.5][LEVELS.indexOf(L)], (w.text.length + 1.5) / this.cps); }
      if (!this.list.length && this.queue.length) this.wait = Math.min(this.wait, .7);   // (nobody waits in front of an empty sky)
      const b = this.boss; if (b) { b.y += b.v * dt * k; b.x = .5 + Math.sin(this.time * .5) * .22; b.hurt = Math.max(0, b.hurt - dt); this.bolt -= dt * k; if (this.bolt <= 0 && b.y < .75) { this.bolt = Math.max(2.2, 5 / Math.max(.6, this.cps)); const c = 'asdfjklweruiopghty'.split('').filter(c => c !== b.text[0] && !this.list.some(w => w.text[0] === c)); this.add('bolt', this.rnd.of(c) || 'x'); } if (b.y >= .98) { this.land(b, 2); this.boss = null; } }
      for (const w of this.list) { w.y += w.v * dt * k; if (w.y >= 1) this.land(w, 1); } this.list = this.list.filter(w => w.y < 1);
      if (!this.over && !this.queue.length && !this.list.length && !this.boss) { this.rest = 1.6; this.ev.push(['clear', this.wave]); this.score += 50 * this.wave; }
    }
    land(w, n) { if (this.target === w) this.target = null; if (!w.boss && w.kind !== 'word' && w.kind !== 'bolt') return; this.combo = 0; this.lives = Math.max(0, this.lives - n); this.ev.push(['land', w, n]); if (!this.lives) { this.over = true; this.ev.push(['over']); } }
    key(ch, t = this.time) {   // one letter. The first one picks the word (the lowest that starts with it)
      if (this.over || !/\S/.test(ch)) return false;
      if (!this.target) { const all = this.list.filter(w => same(w.text[0], ch)).sort((a, b) => b.y - a.y); this.target = all[0] || (this.boss && same(this.boss.text[0], ch) ? this.boss : null); if (this.target) this.since = t; }
      const w = this.target; if (!w || !same(w.text[w.n], ch)) { this.misses++; this.combo = 0; this.ev.push(['miss']); return false; }
      w.n++; this.hits++; this.ev.push(['shot', w]); if (w.n >= w.text.length) this.kill(w, t); return true;
    }
    kill(w, t) {
      this.target = null; const len = w.text.length; if (len > 2 && t > this.since) this.speed = clamp(this.speed + ((len - 1) / (t - this.since) * 12 * .72 - this.speed) * .06, 8, 140);   // (it gets to know how fast you are)
      this.combo++; this.top = Math.max(this.top, this.combo); this.killed++; this.score += len * 10 * this.mult;
      if (w.boss) { w.left--; w.hurt = .4; w.n = 0; if (w.left > 0) { w.y = Math.max(.06, w.y - .05); w.text = this.word(4, 6 + Math.min(4, this.wave / 5)); this.ev.push(['hurt', w]); } else { this.boss = null; this.bosses++; this.score += 500 * this.bosses; this.lives = Math.min(this.max, this.lives + 1); this.list = []; this.ev.push(['won', w]); } return; }
      this.list = this.list.filter(x => x !== w); this.ev.push(['kill', w]);
      if (w.kind === 'ice') this.cold = 6; if (w.kind === 'heart') this.lives = Math.min(this.max, this.lives + 1);
      if (w.kind === 'bomb') { for (const x of this.list) { this.ev.push(['kill', x]); this.score += x.text.length * 5; } this.list = []; }
    }
    drop() { if (this.target) { this.target.n = 0; this.target = null; } }   // Backspace: let go of this word
    get acc() { const n = this.hits + this.misses; return n ? Math.round(100 * this.hits / n) : 100; }
  }

  // ---------- Robot race: 12 cups, the fastest robot of each one is a bit faster ----------
  // ✏️ EDIT: words a minute of the fastest robot
  const CUPS = [10, 14, 18, 23, 28, 34, 40, 46, 53, 60, 70, 80], NAMES = ['Bolt', 'Rusty', 'Pixel', 'Clank', 'Gizmo', 'Turbo', 'Beep', 'Copper'];
  const robots = (cup, rnd) => [1, .84, .68].map((f, i) => ({ name: NAMES[(cup * 3 + i) % NAMES.length], wpm: CUPS[cup] * f, wob: rnd() * 6, wave: .5 + rnd() * .6 }));
  const robotAt = (r, secs, letters) => Math.min(1, Math.max(0, r.wpm * 5 / 60 * (secs + .3 * (Math.sin(secs * r.wave + r.wob) - Math.sin(r.wob)) / r.wave)) / letters);   // 0 … 1 along the track
  const cupFor = wpm => { let c = 0; while (c < CUPS.length - 1 && CUPS[c] < wpm * .95) c++; return c; };

  // ---------- The quest: "The lost letters" ----------
  // ✏️ EDIT: the story. go: [word to type, where it leads, what it says] · foe: who you fight · then: what comes after
  const STORY = {
    start: { place: 'town', text: 'One morning, all the letters in Inkwell are gone. Signs are empty, books are white. You are Dot, the messenger, and a trail of ink leads out of town.', go: [['follow', 'smudge', 'Follow the ink']] },
    smudge: { place: 'forest', text: 'A blob of ink sits on the path. It is called Smudge, and it isn\'t friendly.', foe: 'smudge', then: 'fork' },
    fork: { place: 'forest', text: 'Smudge melts away. Behind it, the trail splits in two.', go: [['bridge', 'bridge', 'The short way, over the river'], ['cave', 'cave', 'Dark, but something glitters']] },
    bridge: { place: 'bridge', text: 'A bird of folded paper guards the bridge. Its wings are sharp.', foe: 'crane', then: 'camp' },
    cave: { place: 'cave', text: 'An echo lives in here. It wants to hear every word twice.', foe: 'echo', then: 'gem' },
    gem: { place: 'cave', text: 'The echo goes quiet. In the dark you find a heart of red glass. You have room for one more heart now!', give: 'heart', go: [['take', 'camp', 'Take it and go on']] },
    camp: { place: 'camp', text: 'Evening at the lake. A small fire, a sky full of stars. What will you do until morning?', go: [['rest', 'door', 'Sleep: all hearts are back'], ['train', 'door', 'Practice: your words hit harder']] },
    door: { place: 'library', text: 'The door of the great library talks: "What has many keys, but opens no lock?"', go: [['piano', 'inside', ''], ['pirate', 'wrong', ''], ['jailer', 'wrong', '']] },
    wrong: { place: 'library', text: '"No," sighs the door, "but nice try." It pinches your finger and opens anyway.', hurt: 1, go: [['ouch', 'worm', 'Go in']] },
    inside: { place: 'library', text: '"Correct!" laughs the door. "For that, take this feather. It makes your enemies slow."', give: 'feather', go: [['thanks', 'worm', 'Go in']] },
    worm: { place: 'library', text: 'Between the white pages lives the Bookworm. It eats only long words.', foe: 'worm', then: 'market' },
    market: { place: 'market', text: 'The night market. A friendly trader gives you one thing for free.', go: [['shield', 'stairs', 'Stops the first hit in every fight'], ['potion', 'stairs', 'Gives you two hearts, right now']] },
    stairs: { place: 'tower', text: 'The tower of the thief. Suddenly the door shuts and ink fills the room. Up the stairs, quick!', foe: 'flood', then: 'top' },
    top: { place: 'tower', text: 'At the top stands the thief: the Big Eraser. "Letters make so much noise," it rumbles. "I like it empty." It starts to rub out your words!', foe: 'eraser', then: 'end' },
    end: { place: 'town', text: 'The Eraser crumbles, and all the letters fly home. The signs can speak again, and the first word on the town gate is your name: DOT.', end: true },
  };
  // hp: letters needed · slow: seconds more between hits (more = easier) · len: how long the words are
  const FOES = { smudge: { name: 'Smudge', hp: 22, slow: 3, len: [3, 4] }, crane: { name: 'Paper Bird', hp: 32, slow: 1.8, len: [3, 5] }, echo: { name: 'Echo', hp: 34, slow: 2.4, len: [3, 5], twice: true }, worm: { name: 'Bookworm', hp: 48, slow: 2.6, len: [6, 9] }, flood: { name: 'The ink', hp: 0, slow: 3, line: ['Up the stairs, two at a time!', 'Do not look down, just run.', 'One more floor and we are safe!'] }, eraser: { name: 'The Big Eraser', hp: 84, slow: 2.2, len: [4, 7], rub: true } };
  const BLOCKS = 'block guard duck jump hide dodge shell armor parry cover'.split(' ');
  class Quest {
    constructor({ rnd, lang = 'en', wpm = 0, touch = false, level = 0, save = null }) {
      Object.assign(this, { rnd, level, touch, pool: pool(lang), speed: clamp(wpm || (touch ? 13 : 15), 8, 140), at: 'start', hearts: 5, max: 5, power: 1, items: [], lost: 0, hits: 0, misses: 0, time: 0, ev: [], target: null, foe: null, over: false });
      if (save && STORY[save.at] && Number.isFinite(save.hearts)) Object.assign(this, { at: save.at, max: clamp(save.max | 0, 5, 6), power: save.power === 1.5 ? 1.5 : 1, items: (Array.isArray(save.items) ? save.items : []).filter(x => ['heart', 'feather', 'shield'].includes(x)), lost: save.lost | 0, hits: save.hits | 0, misses: save.misses | 0 }), this.hearts = clamp(save.hearts | 0, 1, this.max);
      this.enter(this.at, true);
    }
    get save() { return { at: this.at, hearts: this.hearts, max: this.max, power: this.power, items: this.items, lost: this.lost, hits: this.hits, misses: this.misses }; }
    get node() { return STORY[this.at]; }
    enter(at, first = false) {
      this.at = at; const n = this.node; this.target = null; this.foe = null; this.opts = [];
      if (!first) { if (n.give && !this.items.includes(n.give)) { this.items.push(n.give); if (n.give === 'heart') { this.max = 6; this.hearts = this.max; } } if (n.hurt) this.hurt(n.hurt, 1); }
      if (n.go) this.opts = n.go.map(([text, to, say]) => ({ text, n: 0, to, say })); if (n.foe) this.opts = [{ text: 'ready', n: 0, fight: true, say: 'Start the fight' }];
      if (n.end) this.over = this.won = true; this.ev.push(['enter', at]);
    }
    hurt(n, least = 0) { this.hearts = Math.max(least, this.hearts - n); this.lost += n; this.ev.push(['hurt', n]); if (!this.hearts) { this.over = true; this.ev.push(['lost']); } }
    get cps() { return this.speed * 5 / 60 * [.62, .8, 1][this.level]; }
    newWord() { const f = this.foe, d = f.def; if (d.line) return d.line[f.line]; let w = ''; for (let i = 0; i < 80; i++) { w = this.rnd.of(this.pool); if (w.length >= d.len[0] && w.length <= d.len[1] && w !== f.was && (!f.block || w[0] !== f.block.text[0])) break; } return f.was = w; }
    fight() { const d = FOES[this.node.foe], hp = d.hp ? Math.round(d.hp * clamp(this.speed / 17, 1, 3.5)) : d.line.length; this.foe = { def: d, id: this.node.foe, hp, all: hp, bar: 0, line: 0, shield: this.items.includes('shield') ? 1 : 0, hurt: 0, again: 0 }; const f = this.foe; f.block = d.line ? null : { text: this.rnd.of(BLOCKS), n: 0, block: true }; f.word = { text: this.newWord(), n: 0, age: 0 }; this.opts = [f.word, ...(f.block ? [f.block] : [])]; this.pace(); this.ev.push(['fight']); }
    pace() { const f = this.foe; f.wait = (f.word.text.length + (f.block ? 3 : 0)) / this.cps + f.def.slow * clamp(16 / this.speed, .3, 1) * [1.15, .8, .5][this.level] + (this.items.includes('feather') ? 1.2 : 0); }   // seconds until it hits: always enough for the word in front of you
    step(dt) {
      this.time += dt; const f = this.foe; if (!f || this.over) return; f.hurt = Math.max(0, f.hurt - dt); f.word.age += dt; f.bar += dt / f.wait;
      if (f.bar >= 1) { f.bar = 0; if (f.shield) { f.shield = 0; this.ev.push(['blocked']); } else { this.hurt(1); if (this.over) return; } if (f.def.line) { f.word.n = 0; this.target = null; } }
    }
    key(ch, t = this.time) {
      if (this.over) return false; if (!this.target) { if (!/\S/.test(ch)) return false; this.target = this.opts.find(o => same(o.text[0], ch)) || null; this.since = t; }
      const w = this.target; if (!w || !same(w.text[w.n], ch)) { this.misses++; this.ev.push(['miss']); return false; }
      w.n++; this.hits++; this.ev.push(['hit', w]); if (w.n < w.text.length) return true; this.target = null;
      if (w.text.length > 3 && t > this.since) this.speed = clamp(this.speed + ((w.text.length - 1) / (t - this.since) * 12 * .75 - this.speed) * .1, 8, 140);
      if (w.fight) return this.fight(), true;
      if (w.to) { if (this.at === 'camp') { if (w.text === 'rest') this.hearts = this.max; else this.power = 1.5; } if (this.at === 'market') { if (w.text === 'potion') this.hearts = Math.min(this.max, this.hearts + 2); else this.items.push('shield'); } return this.enter(w.to), true; }
      const f = this.foe; if (w.block) { f.shield = 1; f.block = { text: this.rnd.of(BLOCKS.filter(b => b !== w.text && b[0] !== f.word.text[0])), n: 0, block: true }; this.opts = [f.word, f.block]; this.ev.push(['shield']); return true; }
      if (f.def.twice && !f.again) { f.again = 1; w.n = 0; w.age = 0; this.ev.push(['twice']); return true; } f.again = 0;
      f.hp = Math.max(0, f.hp - (f.def.line ? 1 : w.text.length * this.power * (f.def.twice ? 1.5 : 1))); f.hurt = .35; f.line++; f.bar = Math.max(0, f.bar - .45); this.ev.push(['strike', w]);
      if (f.hp <= 0) { this.ev.push(['beaten', f]); this.foe = null; this.enter(this.node.then); return true; }
      f.word = { text: this.newWord(), n: 0, age: 0 }; this.opts = [f.word, ...(f.block ? [f.block] : [])]; if (f.def.line) f.bar = 0; this.pace(); return true;
    }
    drop() { if (this.target) { this.target.n = 0; this.target = null; } }
    // The Eraser rubs out letters: which ones are gone (you have to remember them)
    gone(w) { const f = this.foe; if (!f || !f.def.rub || w.block) return 0; const wait = Math.max(1.4, 1.2 + w.text.length * .18); return clamp(Math.floor((w.age - wait) * 1.6), 0, Math.max(0, Math.floor(w.text.length * (f.hp < f.all / 2 ? .6 : .4)))); }
    get acc() { const n = this.hits + this.misses; return n ? Math.round(100 * this.hits / n) : 100; }
    get stars() { return !this.won ? 0 : this.lost <= 2 && this.acc >= 94 ? 3 : this.lost <= 6 ? 2 : 1; }
  }

  // ---------- Two players, one keyboard: each half of the keys belongs to one player ----------
  class Duel {
    constructor({ board, lang = 'en', rnd, wins = 3 }) {
      const side = c => { const w = board.where[c]; return w && !w.shift && !w.alt && w.finger !== 8 ? w.finger < 4 ? 0 : 1 : -1; }, of = (l, s) => l.filter(w => w.length > 1 && w.length < 7 && [...w].every(c => side(c) === s)); this.board = board; this.rnd = rnd; this.goal = wins;
      this.pool = [0, 1].map(s => { let l = of(pool(lang), s); if (l.length < 40) l = [...new Set([...l, ...of([...pool('en'), ...RIGHT], s)])]; if (l.length < 12) { const k = Object.keys(board.where).filter(c => /[a-z]/.test(c) && side(c) === s), v = []; for (const a of k) for (const b of k) if (a !== b && v.length < 60) v.push(a + b); l = l.concat(v); } return l; });
      Object.assign(this, { side, wins: [0, 0], ev: [], rope: 0, words: [], n: [0, 0], done: [0, 0], miss: [0, 0], over: false, wait: 3, long: 0 }); this.words = [this.draw(0), this.draw(1)];
    }
    draw(s) { const len = Math.min(5, 2 + Math.floor(this.done[s] / 4)); let w = ''; for (let i = 0; i < 60; i++) { w = this.rnd.of(this.pool[s]); if (w !== this.words[s] && Math.abs(w.length - len) <= (i > 30 ? 3 : 1)) break; } return w; }   // (both get words of the same length, longer and longer)
    step(dt) { this.long = this.wait > 0 ? 0 : this.long + dt; if (this.wait > 0) { this.wait = Math.max(0, this.wait - dt); if (!this.wait) this.ev.push(['go']); } }
    key(code, ch) {
      if (this.over || this.wait > 0) return -1; let s = this.side(ch.toLowerCase()); if (s < 0) return -1; const w = this.words[s];
      if (!same(w[this.n[s]], ch)) { this.miss[s]++; this.pull(s, -.006); this.ev.push(['miss', s]); return s; }
      this.n[s]++; this.pull(s, .012); this.ev.push(['hit', s]); if (this.n[s] >= w.length) { this.done[s]++; this.n[s] = 0; this.pull(s, .006 * w.length); this.words[s] = this.draw(s); this.ev.push(['word', s]); } return s;
    }
    pull(s, by) { by *= 1 + this.long / 12; this.rope = clamp(this.rope + (s ? by : -by), -1, 1); if (Math.abs(this.rope) >= .999) { const w = this.rope < 0 ? 0 : 1; this.wins[w]++; this.rope = 0; this.n = [0, 0]; this.done = [0, 0]; this.words = [this.draw(0), this.draw(1)]; this.wait = 3; this.ev.push(['round', w]); if (this.wins[w] >= this.goal) { this.over = true; this.ev.push(['over', w]); } } }
  }
  const RIGHT = 'ink pin lip hip pool pop loop pump plum plump junk join lily holy jolly holly puppy poppy pony hippo hook mop pill mill mini limp lump pink link monopoly phony onion opinion union million minimum noon moon lion nylon pulp lumpy jumpy hilly oil'.split(' ');   // (words for the right half of the keyboard are rare)
  const API = { LEVELS, Fall, CUPS, robots, robotAt, cupFor, STORY, FOES, Quest, Duel, same, pool };
  if (node) module.exports = API; else root.TypeGames = API;
})(typeof self !== 'undefined' ? self : this);
