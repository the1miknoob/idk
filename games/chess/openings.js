// The opening trainer (learn it move by move, then play it by yourself) and a small explorer of the opening book.
'use strict';
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Openings = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  // ✏️ EDIT: the openings. First line: name | the side you play | how hard (1 easy, 3 hard) | what it's like. Then one move per line with a reason.
  const TEXT = `
Italian Game | w | 1 | Quick, friendly and good for everybody. The bishop looks at f7.
e4 Take the middle. Now your queen and a bishop can come out.
e5 Black wants a part of the middle too.
Nf3 The knight comes out and attacks the pawn on e5.
Nc6 Black guards it.
Bc4 The bishop looks at f7, the weakest spot next to the king.
Bc5 Black does the same.
c3 A quiet helper: soon you can push to d4.
Nf6 This attacks your pawn on e4.
d3 Now e4 is guarded.
d6 Black opens a way for the other bishop.
O-O Castle! Your king is safe, and your plan is to push d4 later.

Stop the early queen | b | 1 | Some people try to checkmate you in four moves. This is how you laugh about it.
e4 White starts in the middle.
e5 You take your part of it.
Qh5 The queen comes out much too early. She looks at e5 and f7.
Nc6 Guard the pawn on e5 first.
Bc4 Careful! Now queen and bishop both look at f7. That would be checkmate.
g6 Push the queen away. The checkmate is gone.
Qf3 She tries it again, straight down to f7.
Nf6 The knight blocks the way, and comes out to a great square.
Ne2 White's queen stands in the way of the own knight.
Bg7 Your bishop comes out, and soon you castle. White has lost a lot of time!

London System | w | 1 | The same easy setup against almost everything. A wall of pawns and a strong bishop.
d4 Take the middle with this pawn. The queen guards it already.
d5 Black does the same.
Bf4 The bishop comes out first, before the pawns close the door.
Nf6 A normal knight move.
e3 Now the wall stands: d4 is guarded.
c5 Black attacks your wall.
c3 One more brick. If Black takes, you take back with a pawn.
Nc6 More pressure on d4.
Nd2 This knight helps from the second row, so the pawn on c3 isn't blocked.
e6 Black opens a way for the bishop.
Ngf3 All pieces look at the middle. Next you castle.

Knight Attack | w | 2 | A wild one! You jump at f7 and the black king has to run.
e4 Take the middle.
e5 Black answers.
Nf3 Attack the pawn on e5.
Nc6 It's guarded.
Bc4 The bishop looks at f7.
Nf6 Black attacks e4 and forgets about f7.
Ng5 Jump! Knight and bishop both attack f7 now.
d5 Black closes the bishop's line.
exd5 Take the pawn.
Nxd5 This looks normal, but it's a mistake!
Nxf7 You give the knight to pull the king out.
Kxf7 The king has to take it.
Qf3+ Check, and the knight on d5 is attacked twice. The king must go for a walk to keep it.

Spanish Game | w | 2 | The most famous opening of all. You press on the knight that guards e5.
e4 Take the middle.
e5 Black does too.
Nf3 Attack the pawn on e5.
Nc6 The knight guards it.
Bb5 Press on the guard! If he goes away, e5 falls.
a6 Black asks the bishop what he wants.
Ba4 He steps back but keeps looking at the knight.
Nf6 Black attacks e4.
O-O Castle first. If Black takes on e4, you get the pawn back.
Be7 Black gets ready to castle too.
Re1 Now the rook guards e4, and everything is in order.

Scotch Game | w | 2 | Open the middle at once. Lots of room for your pieces.
e4 Take the middle.
e5 Black answers.
Nf3 Attack e5.
Nc6 Guarded.
d4 Break the middle open right now!
exd4 Black takes.
Nxd4 Your knight stands big and strong in the middle.
Nf6 Black attacks e4.
Nc3 Guard it with the other knight.
Bb4 The bishop holds your knight in place.
Nxc6 Swap the knights first.
bxc6 Black takes back.
Bd3 Now e4 is safe, and you castle next.

Queen's Gambit | w | 2 | You offer a pawn at the side to rule the middle.
d4 Take the middle.
d5 Black stops you from pushing on.
c4 The gambit! If Black takes this pawn, you get the middle.
e6 Black holds on to d5.
Nc3 One more attacker on d5.
Nf6 One more guard.
Bg5 The bishop holds the knight in place, because the queen is behind him.
Be7 Now the knight can move again.
e3 A solid move that lets the other bishop out.
O-O Black castles.
Nf3 Your last knight comes out. Your pieces stand well.

King's Gambit | w | 3 | Very old and very brave. You give a pawn and attack.
e4 Take the middle.
e5 Black answers.
f4 Offer a pawn! You want the middle and an open line for your rook.
exf4 Black takes it.
Nf3 Important: this stops the queen from giving check on h4.
g5 Black wants to keep the pawn.
h4 Hit the chain of pawns right away.
g4 The pawn chases your knight.
Ne5 Jump into the middle and look at g4 and f7.
Nf6 Black attacks e4.
Bc4 The bishop aims at f7. Exciting times!

English Opening | w | 2 | A quiet start from the side. Your bishop will rule the long line.
c4 Look at the middle from the side.
e5 Black takes room.
Nc3 The knight looks at d5.
Nf6 So does this one.
g3 Make a home for your bishop.
d5 Black opens the middle.
cxd5 Take.
Nxd5 Take back.
Bg2 Now the bishop looks through the whole board, and the knight on d5 feels it.

Sicilian Dragon | b | 3 | You fight back from the side. Your bishop breathes fire down the long line.
e4 White takes the middle.
c5 Fight for d4 from the side. Now the game isn't the same on both sides.
Nf3 White gets ready for d4.
d6 This stops a pawn on e5 and frees your bishop.
d4 White opens the middle.
cxd4 Swap a side pawn for a middle pawn. Good deal!
Nxd4 White takes back.
Nf6 Attack the pawn on e4.
Nc3 It's guarded.
g6 Build a house for your bishop. These pawns look like a dragon.
Be2 White gets ready to castle.
Bg7 The dragon wakes up and looks down the long line.
O-O White castles.
O-O So do you. Later you attack on the c line.

French Defense | b | 2 | Solid like a wall. Then you hit White's pawns from the side.
e4 White takes the middle.
e6 A small step that gets d5 ready.
d4 White takes more room.
d5 Now attack e4.
e5 White pushes past.
c5 Hit the bottom of the pawn chain.
c3 White guards d4.
Nc6 One more attacker on d4.
Nf3 One more guard.
Qb6 The queen attacks d4 and b2 at once. White has to be careful.

Caro-Kann Defense | b | 1 | Calm and safe. Your bishop gets out before the door closes.
e4 White takes the middle.
c6 Get d5 ready, and keep the way free for your bishop.
d4 White takes more room.
d5 Attack e4.
Nc3 White guards it.
dxe4 Take!
Nxe4 White takes back.
Bf5 Your bishop comes out with an attack on the knight.
Ng3 The knight attacks your bishop.
Bg6 Step back. You're solid, and White has to find a plan.

Scandinavian Defense | b | 1 | You attack the pawn with your very first move. Easy to remember.
e4 White takes the middle.
d5 Attack it at once!
exd5 White takes.
Qxd5 Your queen takes back.
Nc3 The knight attacks your queen.
Qa5 A good place: nobody can chase her easily here.
d4 White takes room.
Nf6 Your knight comes out.
Nf3 So does this one.
Bf5 Bishop out first, then e6. Your setup is done.

King's Indian Defense | b | 3 | Let White build a big middle. Then you blow it up.
d4 White starts with the queen's pawn.
Nf6 Stop e4 for now.
c4 White takes more room.
g6 Make a home for the bishop.
Nc3 White gets e4 ready.
Bg7 The bishop looks at the middle from far away.
e4 Now White has a very big middle.
d6 Stop e5.
Nf3 White brings the knights out.
O-O Your king is safe already.
Be2 White wants to castle too.
e5 Now hit the middle! Later you attack White's king.

Slav Defense | b | 2 | The solid answer to the Queen's Gambit. Your bishop stays free.
d4 White starts.
d5 Stop White from pushing on.
c4 The Queen's Gambit.
c6 Guard d5 with a pawn, and keep the bishop's way open.
Nf3 A knight comes out.
Nf6 Yours too.
Nc3 More pressure on d5.
dxc4 Now take! White needs time to get it back.
a4 White stops you from guarding it with b5.
Bf5 The bishop is out, and he stops e4. You're doing well.`;
  const LIST = TEXT.trim().split(/\n\s*\n/).map(t => { const [head, ...rows] = t.split('\n'), [name, side, hard, about] = head.split('|').map(x => x.trim()); return { id: name.toLowerCase().replace(/[^a-z]+/g, '-'), name, side, hard: +hard, about, moves: rows.map(r => { const i = r.indexOf(' '); return { san: r.slice(0, i), why: r.slice(i + 1) }; }) }; });
  if (typeof document === 'undefined') return { LIST };

  // ---------- The trainer ----------
  let at = null;   // { o, k: how far, test: by yourself, slips }
  const got = () => { const s = store.get('chess-openings', {}); return s && typeof s === 'object' ? s : {}; }, stars = n => '★'.repeat(n) + '☆'.repeat(3 - n), findSAN = san => { const all = legalMoves(cur()); return all.find(m => plainSAN(toSAN(cur(), m, all)) === plainSAN(san)); };
  function drawSide() {
    const s = got(), part = (side, title) => `<div class="label">${title}</div>` + LIST.filter(o => o.side === side).sort((a, b) => a.hard - b.hard).map(o => `<button class="lesson op${at && at.o === o ? ' on' : ''}" data-op="${o.id}"><span><b>${o.name}</b><small>${o.about}</small></span><span class="stars ${s[o.id] ? 'got' : ''}" aria-label="${s[o.id] | 0} of 3 stars">${stars(Math.min(3, s[o.id] | 0))}</span></button>`).join('');
    $('learn-side').innerHTML = `${Learn.tabs('openings')}<p class="moves-empty">First you learn it move by move, then you play it by yourself.</p><button class="btn" data-op="explore" style="width:100%;margin-top:8px">📖 Look around in the opening book</button>${part('w', 'When you play White')}${part('b', 'When you play Black')}`;
  }
  function board(side) {
    Task.close(); Play.hush(); Play.setNote(null); const pos = startPosition(); game = { positions: [pos], fen: '', moves: [], mode: 'friend', level: S.level, human: side, over: false, result: null, counted: true, wait: false };
    selected = -1; targets = []; hintMove = null; viewIndex = null; review = null; analysisRun++; thinking = false; flipped = side === 'b'; cursor = flipped ? 12 : 52; $('overlay').classList.remove('show'); delete document.body.dataset.puzzle; document.body.dataset.task = 'open';
  }
  const row = keys => { $('task-row').innerHTML = keys.map(([t, k, c]) => `<button class="btn ${c || ''}" data-op="${k}">${t}</button>`).join(''); };
  function open(o, test) {
    at = { o, k: 0, test: !!test, slips: 0 }; board(o.side); puzzle = { task: true, done: false, move, side: o.side, opening: true }; drawSide(); step(true);
  }
  const mine = () => cur().turn === at.o.side;
  function step(first) {   // your turn, or the other side answers
    const { o, k, test } = at, x = o.moves[k]; if (!x) return done(); const last = k && !first ? o.moves[k - 1] : null;
    if (!mine()) { thinking = true; render(); const a = at; setTimeout(() => { if (at !== a || !puzzle || !puzzle.opening) return; thinking = false; const m = findSAN(x.san); if (m) playNow(m, false); at.k++; step(); }, first ? 700 : 620); if (first) Task.talk(`${o.name}. ${o.about}`, 'happy', '', 'You play Black'); return; }
    if (test) { hintMove = null; Task.talk(k < 2 ? 'Now by yourself! What\'s your first move?' : 'And now?', 'ok', '', o.name); row([['💡 Hint', 'hint'], ['Watch it again', 'learn']]); }
    else { const m = findSAN(x.san); hintMove = m; Task.talk(`${last ? `${last.why} ` : ''}Now you: ${x.why}`, 'ok', '', `${o.name}, ${Math.ceil((k + 1) / 2)} of ${Math.ceil(o.moves.length / 2)}`); row([['I know this one: test me', 'test']]); }
    render();
  }
  function move(chosen) {
    const x = at.o.moves[at.k], all = legalMoves(cur()), good = chosen.find(m => plainSAN(toSAN(cur(), m, all)) === plainSAN(x.san));
    if (!good) { at.slips += at.test ? 1 : 0; selected = -1; targets = []; render(); GS.sfx('error'); return Task.talk(at.test ? 'That\'s a move, but not the one of this opening. Try again!' : 'Follow the green arrow first. You can try other moves later.', 'think', 'bad', at.o.name); }
    hintMove = null; playNow(good, false); at.k++; if (at.k >= at.o.moves.length) return done(); step();
  }
  function done() {
    puzzle.done = true; hintMove = null; const { o, test, slips } = at, lastWhy = o.moves[o.moves.length - 1].why;
    if (!test) { Task.talk(`${lastWhy} That's the whole opening! Now try it by yourself.`, 'happy', 'ok', o.name); row([['▶ By myself', 'test', 'gold'], ['Watch it again', 'learn']]); return render(); }
    const n = slips < 1 ? 3 : slips < 3 ? 2 : 1, s = got(); if (n > (s[o.id] | 0)) { s[o.id] = n; store.set('chess-openings', s); } GS.sfx('level'); GS.confetti(60); GS.result('chess-opening', 1); drawSide();
    Task.talk(slips ? `You know it! ${slips === 1 ? 'One slip' : `${slips} slips`}. Try once more for three stars, or play on.` : 'Perfect, not one slip! Now play on from here.', 'happy', 'ok', `${o.name}: ${stars(n)}`); row([[`▶ Play on against ${ChessPeople.byId(S.level).name}`, 'play', 'gold'], ['↺ Once more', 'test'], ['Next opening', 'next']]); render();
  }
  function hint() { const m = findSAN(at.o.moves[at.k].san); at.slips++; selected = -1; targets = []; hintMove = at.hinted === at.k ? m : { from: m.from, to: m.from }; Task.talk(at.hinted === at.k ? at.o.moves[at.k].why : `Look at the ${NAME[m.piece.toLowerCase()]} on ${sqName(m.from)}.`, 'think', '', at.o.name); at.hinted = at.k; render(); }
  function playOn() {   // the opening is on the board, now a real game goes on from there
    const o = at.o, moves = game.moves.map(x => Play.slim(x.m)); at = null; const old = store.get('chess-game', null); if (old && old.moves && old.moves.length > 9 && !old.over && !confirm('You have a game that isn\'t finished. Start this one instead?')) { puzzle = null; Task.close(); return Tabs.go('play'); }
    document.body.dataset.tab = 'play'; Task.close(); puzzle = null; S.mode = 'ai'; saveS(); Tabs.mark('play'); newGame({ mode: 'ai', level: S.level, human: o.side, moves, counted: true }); GS.toast(`${o.name}. Your move!`, 2400);
  }

  // ---------- The explorer: which moves does the book know from here? ----------
  function next(sans) {
    const map = new Map(); for (const l of ChessBook.LINES) { if (l.moves.length <= sans.length || !sans.every((s, i) => plainSAN(s) === plainSAN(l.moves[i]))) continue; const m = plainSAN(l.moves[sans.length]), e = map.get(m) || { san: l.moves[sans.length], names: [], n: 0 }; e.n++; if (!e.names.includes(l.name)) e.names.push(l.name); map.set(m, e); }
    return [...map.values()].sort((a, b) => b.n - a.n);
  }
  function explore(sans) { at = null; board('w'); for (const x of Array.isArray(sans) ? sans : []) { const m = findSAN(x), all = legalMoves(cur()); if (!m) break; game.moves.push({ m, san: toSAN(cur(), m, all) }); game.positions.push(makeMove(cur(), m)); } puzzle = { task: true, done: false, side: '', opening: true, move: chosen => { playNow(chosen.find(m => m.promo === 'q') || chosen[0], false); page(); } }; page(); }
  function page() {
    const sans = game.moves.map(x => x.san), l = next(sans), name = ChessBook.nameOf(sans);
    Task.talk(l.length ? (sans.length ? 'Tap a move from the book, or play your own on the board.' : 'What can you play first? Tap a move from the book, or play one on the board.') : 'The book ends here. From now on you have to think for yourself!', l.length ? 'ok' : 'happy', '', name || 'The opening book'); row([['↶ Back', 'undo'], ['⏮ Start', 'explore'], ['Flip', 'flip']]);
    const max = l.length ? l[0].n : 1; $('learn-side').innerHTML = `${Learn.tabs('openings')}<button class="btn" data-op="list" style="width:100%;margin-top:10px">← All openings</button><div class="label">${name || 'First moves'}${sans.length ? `: ${sans.slice(-6).join(' ')}` : ''}</div>${l.map(e => `<button class="lesson op" data-op-move="${e.san}"><span><b>${e.san}</b><small>${e.names.slice(0, 3).join(', ')}${e.names.length > 3 ? ' and more' : ''}</small></span><i class="often" style="--n:${(e.n / max * 100).toFixed(0)}%" title="${e.n} lines in the book"></i></button>`).join('') || '<p class="moves-empty">No more moves in the book.</p>'}`; render();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-op]'), m = e.target.closest('[data-op-move]'); if (m && !at) { const x = findSAN(m.dataset.opMove); if (x) { playNow(x, false); page(); } return; } if (!b) return;
    const k = b.dataset.op, o = LIST.find(x => x.id === k); if (o) { open(o); return seeBoard(); }
    if (k === 'explore') { explore(); seeBoard(); } else if (k === 'list') start(); else if (k === 'undo') { if (game.moves.length) { game.moves.pop(); game.positions.pop(); } page(); } else if (k === 'flip') { flipped = !flipped; render(); }
    else if (!at) return; else if (k === 'test') open(at.o, true); else if (k === 'learn') open(at.o); else if (k === 'hint') hint(); else if (k === 'play') playOn(); else if (k === 'next') { const s = got(), i = LIST.indexOf(at.o); open([...LIST.slice(i + 1), ...LIST.slice(0, i)].find(x => !s[x.id]) || LIST[(i + 1) % LIST.length]); }
  });
  function start() { const s = got(); open(LIST.find(o => !s[o.id]) || LIST[0]); }
  return { LIST, start, next, explore };
});
