// The campaign's 30 missions: who talks, who fights, and what the stars are for. (campaign.js is the part you see.)
// This file also runs without a page, so every mission can be tested by letting the computer play it many times.
(function (root) {
  'use strict';
  if (!root.CVT && typeof require === 'function') { require('./rules.js'); require('./battles2.js'); require('./own.js'); }
  const R = root.CVT, O = root.CVTOwn, N = R.N, SQ = N * N, { at, xy } = R, own = R.ARMIES.own;

  // ✏️ EDIT: the five parts of the world
  const CHAPTERS = [
    { n: 'Buttercup Meadow', s: 'Somebody drove a tank over the king\'s breakfast.' },
    { n: 'Mount Yikes', s: 'Cold feet, loud guns and a very long train.' },
    { n: 'Soggy Bay', s: 'Chess pieces can\'t swim. The enemy can.' },
    { n: 'The Fizz Works', s: 'Doctor Fizz says it\'s perfectly safe. It\'s not.' },
    { n: 'Clank City', s: 'General Clank is at home. Ring the bell.' },
  ];
  // ✏️ EDIT: what stars can buy (cost: one number for every time you can buy it)
  const UPS = [
    { k: 'pawn', ic: '♟', n: 'More pawns', s: 'One more pawn joins you.', cost: [1, 2, 3] },
    { k: 'vest', ic: '🛡', n: 'Armor vests', s: 'Two of your pawns survive one hit.', cost: [2, 3, 4] },
    { k: 'med', ic: '➕', n: 'Field doctor', s: 'Once per battle: your best lost piece comes back.', cost: [4] },
    { k: 'air', ic: '🎯', n: 'Airstrike', s: 'Once per battle: 2 damage on any enemy you see. It doesn\'t cost a move.', cost: [4, 6] },
    { k: 'knight', ic: '♞', n: 'Extra knight', s: 'Sir Clop brings his cousin.', cost: [5] },
    { k: 'bishop', ic: '♝', n: 'Extra bishop', s: 'One more bishop joins you.', cost: [5] },
    { k: 'helm', ic: '👑', n: 'King\'s helmet', s: 'Your king survives one hit.', cost: [6] },
    { k: 'ice', ic: '❄', n: 'Freeze ray', s: 'Once per battle: the enemy misses a turn.', cost: [7] },
    { k: 'rook', ic: '♜', n: 'Extra rook', s: 'One more rook joins you.', cost: [8] },
    { k: 'queen', ic: '♛', n: 'Second queen', s: 'Queen Zuri calls her sister.', cost: [14] },
  ];
  // ✏️ EDIT: the missions! The board is written the way you see it (the enemy at the top). K Q R B N P are the chess army,
  // the other letters are in `who`. land: w water, r rocks, t trench, x wire, m mine, s sand, j jungle, u tunnel, o bug hole
  //   w: all, target (with star: [row, column]), escape, hold (with lim: turns) · reach: [piece, row counted from below, 0 to 7]
  //   waves: [turn, who, column] · army: one of the 27 battles instead of a map (cut: pieces that stay home) · side 't': you play the other side
  //   keep: lose at most this many pieces for a star · quick: win in this many turns for a star · ko: knock out this many instead
  //   solo: nothing from the shop helps here · show: the new unit (its picture is on the mission's card)
  const TWIN = { q: 'a-q', r: 'a-r', b: 'a-b', n: 'a-n', p: 'a-p' };
  const LIST = [
    // ---------- 1: Buttercup Meadow ----------
    { n: 'Breakfast is late', i: '⚔️', show: 't34b', who: { t: 't34b', b: 'bmp' }, keep: 3, quick: 14,
      map: ['..t..t..', '........', '...b....', '........', '........', '..P..P..', '.PNPPBP.', '..RQK...'],
      talk: [['king', 'Who parked a tank on my breakfast?'], ['pip', 'Three tanks, sir. And they\'re not parked.'], ['clop', 'Then we un-park them. Move onto a tank to hit it!']],
      end: ['king', 'My toast is flat. This means war.'], tip: 'A T-34 has 2 armor. The queen hits for 4, a knight or bishop for 2.' },
    { n: 'The pancake thief', i: '🎯', w: 'target', star: [1, 4], show: 'kv', who: { v: 'kv', t: 't34b', b: 'bmp' }, keep: 4, quick: 14,
      map: ['...v....', '.t....t.', '........', '..b..b..', '........', '........', '.PPPPPP.', '.RNQK.N.'],
      talk: [['king', 'That big tank has my pancakes!'], ['queen', 'A KV-2. Three armor, and its shell goes through two pieces.'], ['clop', 'So we don\'t stand in a line. Got it.']],
      end: ['king', 'Cold pancakes. Still the best day of my life.'], tip: 'The big tank only shoots straight ahead, back and sideways. Come from a corner.' },
    { n: 'A royal walk', i: '👑', w: 'escape', lim: 20, show: 'bmp', who: { t: 't34b', b: 'bmp' }, keep: 3, quick: 11,
      map: ['........', '..t..b..', 'b.......', '........', '..N.....', '...P.B..', '...PKP..', '...R.R..'],
      talk: [['king', 'I went for a walk. Now there are tanks on my walk.'], ['pip', 'The castle is up there, sir. Get to the top row!'], ['king', 'Kings don\'t run. We hurry.']],
      end: ['pip', 'You did run, sir.'], tip: 'You don\'t have to beat everybody. Clear one side, then hurry.' },
    { n: 'Pawn stars', i: '⭐', reach: ['p', 7], show: 'is', who: { i: 'is', t: 't34b', b: 'bmp' }, keep: 5, quick: 12,
      map: ['i..t..i.', '........', '....b...', '........', '........', '........', 'PPPPPPPP', '.N..K.N.'],
      talk: [['pip', 'If I reach the top row, I turn into a queen. Right?'], ['queen', 'Right. Then there are two of us.'], ['pip', 'Is that a problem?'], ['queen', 'Only if you touch my crown.']],
      end: ['pip', 'I was a queen for a whole minute!'], tip: 'Send pawns on both sides. The tanks can\'t watch everybody.' },
    { n: 'One bridge, many engines', i: '🌊', w: 'hold', lim: 14, show: 't34a', who: { t: 't34b', a: 't34a' }, keep: 3, ko: 3,
      map: ['..t..t..', '........', '........', '........', '........', '..PPPP..', '.PN..NP.', '.R.QK.R.'], land: ['........', '........', '........', 'ww...www', 'ww...www', '........', '........', '........'],
      waves: [[2, 'bmp', 1], [2, 'bmp', 6], [3, 't34a', 3], [4, 't34b', 0], [5, 't34b', 5], [5, 'bmp', 2], [7, 't34a', 4], [8, 'jeep', 6], [9, 't34b', 3], [10, 't34a', 1], [11, 'jeep', 4]],
      talk: [['pip', 'One river, one bridge, and a lot of engines.'], ['clop', 'Hold out for 14 turns. Then the rain comes and they rust.'], ['king', 'Is that a plan or a weather report?']],
      end: ['clop', 'Listen. Drip, drip, squeak. Told you.'], tip: 'Everybody has to come over the bridge. Point your rooks and your queen at it.' },
    { n: 'The big parade', i: '💀', boss: 1, w: 'target', star: [1, 4], show: 'landship', who: { l: 'landship', a: 't34a', k: 'kat', f: 't35', i: 'is', t: 't34b', v: 'kv', b: 'bmp' }, keep: 7, quick: 16,
      map: ['a.klf.i.', 't..v..b.', '........', '........', '........', '........', 'PPPPPPPP', 'RNBQKBNR'],
      talk: [['clank', 'I am General Clank! Today this meadow, tomorrow the whole board!'], ['king', 'You could have knocked.'], ['clank', 'I did. With a tank.']],
      end: ['clank', 'My beautiful landship! Fine. Catch me in the mountains!'], tip: 'General Clank sits in the landship with the star. Forget the others and get him.' },
    // ---------- 2: Mount Yikes ----------
    { n: 'Higher ground', i: '⛰️', show: 'alp1', who: { a: 'alp1', b: 'alp2', m: 'msniper', s: 'skier' }, keep: 6, quick: 20,
      map: ['.a.m..b.', '........', '..s..s..', '........', '........', '........', 'PPPPPPPP', 'RNBQKB.R'], land: ['.r.r..r.', '........', '........', '.r...r..', '...r....', '........', '........', '........'],
      talk: [['pip', 'They\'re standing on the rocks. Is that allowed?'], ['clop', 'For them, yes. We can\'t climb. We can only jump.'], ['queen', 'Hit them from right below. It works, it just hurts less.']],
      end: ['pip', 'My ears popped.'], tip: 'Rocks block shots too. Hide behind one until you\'re close.' },
    { n: 'Thunder behind the hill', i: '🎯', w: 'target', star: [2, 3], show: 'fo1', who: { h: 'how1', j: 'how2', o: 'fo1', g: 'mg' }, keep: 4, quick: 16,
      map: ['h.....j.', '..o..g..', '........', '........', '........', '........', '.PPPPPP.', '.NBQKBR.'], land: ['........', '........', '..r..r..', '........', 'r......r', '........', '........', '........'],
      talk: [['king', 'BOOM. Where does that come from?'], ['queen', 'Big guns behind the hill. They\'re blind without their lookout.'], ['clop', 'So we break the binoculars. And the man behind them.']],
      end: ['queen', 'No eyes, no boom.'], tip: 'The howitzers hit anything the observer can see. Stay more than 2 squares away from him until you strike.' },
    { n: 'Cloudy, with drones', i: '🚀', w: 'hold', lim: 14, show: 'drone', who: { d: 'drone', e: 'drone2', y: 'fighter', h: 'heli' }, keep: 4, ko: 4,
      map: ['d.hy.he.', '........', '........', '........', '........', '.PPPPPP.', '.PNR.NP.', '.PBQKBP.'],
      waves: [[2, 'drone', 1], [2, 'drone2', 6], [3, 'stuka', 2], [4, 'heli', 3], [5, 'drone', 0], [5, 'drone2', 7], [6, 'heli', 5], [7, 'stuka', 4], [8, 'heli', 1], [9, 'drone', 3], [9, 'drone2', 5], [10, 'stuka', 2], [11, 'heli', 6]],
      talk: [['pip', 'Weather report: cloudy, with a chance of drones.'], ['king', 'How long does it last?'], ['pip', 'Fourteen turns, sir. Stay under the umbrella.'], ['clop', 'We\'re the umbrella, aren\'t we.']],
      end: ['king', 'Nobody touches the sky for a week.'], tip: 'A drone hits one piece and is gone. Keep pawns around the king, and hit whatever lands next to you.' },
    { n: 'The queen takes a shortcut', i: '👑', reach: ['q', 0], solo: 1, show: 'rifle1', who: { r: 'rifle1', s: 'rifle2' }, keep: 3, quick: 10,
      map: ['.Q......', '........', '.....s..', '........', '......r.', '........', '...PPP..', '....KN..'], land: ['r.r.....', 'r.r..r..', '..r.....', 'xxx.rx.x', '........', 'xx.xx.xx', '........', '........'],
      talk: [['queen', 'I took a shortcut. I\'m behind the enemy now.'], ['king', 'Can you come home for dinner?'], ['queen', 'Maybe. Tell Clop to make some noise.']],
      end: ['queen', 'Don\'t ask. Just pass the potatoes.'], tip: 'Rifles need a turn to reload. Let them shoot at somebody else first.' },
    { n: 'Snowball effect', i: '⛰️', w: 'escape', lim: 25, show: 'sapper', who: { z: 'sapper', a: 'alp1', s: 'skier', u: 'mgun' }, keep: 4, quick: 15,
      map: ['.z.u..z.', '........', 's......s', '...a....', '........', '........', '.PNPPBP.', '...RKR..'], land: ['........', '.r....r.', '........', '...r....', 'r......r', '..r..r..', '........', '........'],
      talk: [['clop', 'Nobody sneeze. This mountain falls on people.'], ['king', 'Ah. Ah. AAAH.'], ['pip', 'Sir. No.']],
      end: ['king', 'Choo.'], tip: 'An avalanche team can only do it once. After that it\'s just two people with a shovel.' },
    { n: 'The Clank Express', i: '💀', boss: 1, army: 'train', show: 'loco', keep: 9, quick: 28,
      talk: [['clank', 'All aboard the Clank Express! Next stop: your castle!'], ['clop', 'I hate trains. They never stop for sugar.'], ['queen', 'Then we take it apart. Car by car.']],
      end: ['clank', 'You broke my train! I\'m going to the beach.'], tip: 'The train moves by itself after every turn. Never stop on the rails in front of it.' },
    // ---------- 3: Soggy Bay ----------
    { n: 'Boats? Boats!', i: '🌊', show: 'destroyer1', who: { d: 'destroyer1', e: 'destroyer2', g: 'gunboat', b: 'battleship' }, keep: 4, quick: 28,
      map: ['...b....', '.g....g.', '..d..e..', '........', '........', '........', 'PPPPPPPP', 'RNBQKBNR'], land: ['wwwwwwww', 'wwwwwwww', 'wwwwwwww', 'ww....ww', '........', '........', '........', '........'],
      talk: [['bub', 'Ahoy! Captain Bubbles here. This is my bath now.'], ['pip', 'Can we swim?'], ['queen', 'No. But we can hit a boat from the beach.']],
      end: ['bub', 'Blub.'], tip: 'Your pieces can shoot across the water like on open ground. They just can\'t go in.' },
    { n: 'Hop, hop, horse', i: '🌙', reach: ['n', 7], solo: 1, show: 'gunboat', who: { g: 'gunboat', d: 'gunboat' }, keep: 1, quick: 7,
      map: ['........', '........', 'g.......', '......d.', '........', '........', '.P...P..', '..NKNB..'], land: ['ww.ww.ww', 'w.w..w.w', '.ww.w.w.', 'w..ww.ww', 'ww.w.w.w', 'w.w..w.w', 'w......w', 'w......w'],
      talk: [['king', 'Somebody has to reach the lighthouse at the top.'], ['clop', 'Water everywhere. Knights jump over water.'], ['pip', 'Have you done this before?'], ['clop', 'I once jumped over a cow.']],
      end: ['clop', 'Splash count: zero.'], tip: 'Look two hops ahead. One knight can draw the boats away while the other one goes.' },
    { n: 'Who\'s in the bushes?', i: '🌙', show: 'guer1', who: { v: 'guer1', w: 'guer2', x: 'guer3', p: 'rpg', t: 'technical' }, keep: 7, quick: 22,
      map: ['..t..p..', '.v....w.', '....x...', '........', '........', '........', 'PPPPPPPP', 'RNBQK.NR'], land: ['jj.jj.jj', 'jj....jj', 'u..jjj.u', '.jj...j.', 'j..u.jj.', '........', '........', '........'],
      talk: [['pip', 'That bush just coughed.'], ['clop', 'Bushes don\'t cough.'], ['pip', 'That one did. And it has a rocket.']],
      end: ['pip', 'Sorry, bush.'], tip: 'You only see who hides in the jungle when you\'re right next to them. Move in pairs.' },
    { n: 'Daisy', i: '🦖', side: 't', show: 'kaiju', who: { k: 'kaiju' }, solo: 1, quick: 10, hurt: 14,
      map: ['........', '...k....', '........', '........', '........', '........', 'P..PP..P', 'RN.QKB..'],
      talk: [['bub', 'I found a Kaiju on the beach. She\'s called Daisy.'], ['clank', 'Ha! My own tin chess army will stop her!'], ['pip', 'Can we borrow Daisy for a minute?']],
      end: ['bub', 'Good girl. Who wants a boat? You want a boat!'], tip: 'Daisy is slow, but her breath burns a whole line. Stay away from the queen and the rooks.' },
    { n: 'Beach party', i: '🔥', show: 'lcvp1', who: { l: 'lcvp1', g: 'gunboat', a: 'amtrac1' }, keep: 5, quick: 30,
      map: ['.l...g..', '........', '........', '........', '........', '..P..P..', 'PP.PP.PP', 'RNBQKBNR'], land: ['wwwwwwww', 'wwwwwwww', 'wwwwwwww', 'ssssssss', 'ss.ss.ss', '.tt..tt.', '........', '........'],
      waves: [[4, 'lcvp2', 5], [6, 'amtrac1', 2], [9, 'gunboat', 6]],
      talk: [['bub', 'I invited some friends to the beach.'], ['king', 'How many friends?'], ['bub', 'How big is your beach?']],
      end: ['king', 'Party\'s over. Take your towels.'], tip: 'Hit the landing craft before they open. In a trench you\'re safe from straight shots.' },
    { n: 'The floating castle', i: '💀', boss: 1, w: 'target', star: [1, 4], show: 'carrier', who: { c: 'carrier', b: 'battleship', d: 'destroyer1', e: 'destroyer2', g: 'gunboat', s: 'sub1' }, keep: 5, quick: 30,
      map: ['.b.c....', 'g.....s.', '...d..e.', '........', '........', '........', 'PPPPPPPP', 'RNBQKBNR'], land: ['wwwwwwww', 'wwwwwwww', 'wwwwwwww', 'w.ww.www', '........', '........', '........', '........'],
      talk: [['bub', 'Behold! My floating castle. It has planes AND a slide.'], ['pip', 'A slide?!'], ['king', 'Focus, Pip.']],
      end: ['bub', 'All right, I give up. I only joined Clank for the hat.'], tip: 'The carrier has 4 armor. The queen can sink it in one hit, if she gets a clear line.' },
    // ---------- 4: The Fizz Works ----------
    { n: 'Who smells that?', i: '🔥', show: 'cm1', who: { a: 'cm1', b: 'cm2', h: 'haz1', v: 'cbrnv' }, keep: 4, quick: 16,
      map: ['.a....b.', '...h....', '.....v..', '........', '........', '........', 'PPPPPPPP', 'RNBQKBNR'],
      talk: [['fizz', 'Welcome to the Fizz Works! Please don\'t breathe.'], ['king', 'It smells like old socks.'], ['fizz', 'Thank you! It took me years.']],
      end: ['fizz', 'My socks! I mean, my science!'], tip: 'Pieces in a gas cloud can\'t move for a while. Don\'t keep them all in one place.' },
    { n: 'One of us is a spy', i: '🎯', w: 'target', star: [1, 5], show: 'spy1', who: { s: 'spy1', m: 'spymaster', c: 'spycar', j: 'jammer', p: 'sniper' }, keep: 4, quick: 16,
      map: ['..j.m...', '...s..c.', '........', '........', '........', '........', 'PPPPPPPP', 'RNBQKBNR'],
      talk: [['queen', 'Somebody here works for Doctor Fizz.'], ['pip', 'It\'s not me.'], ['clop', 'That\'s what a spy would say.'], ['pip', 'It\'s REALLY not me.']],
      end: ['queen', 'It was the coffee machine.'], tip: 'A spy can turn your piece into an enemy. Keep your queen more than 3 squares away.' },
    { n: 'Lights out', i: '🌙', w: 'escape', lim: 30, night: true, show: 'k9', who: { o: 'op1', p: 'op2', d: 'k9', l: 'lead' }, keep: 4, quick: 16,
      map: ['........', '.o....p.', '...l....', 'd......d', '........', '........', '.PPPPPP.', '.RNQKBN.'], land: ['........', '........', '..r..r..', '........', '.r....r.', '...r....', '........', '........'],
      talk: [['king', 'Who turned off the lights?'], ['fizz', 'I\'m saving energy. For my lasers.'], ['clop', 'I hear dogs.'], ['king', 'Are they nice dogs?']],
      end: ['king', 'One of them was nice.'], tip: 'You only see 2 squares around your pieces. Send somebody ahead of the king.' },
    { n: 'Under the floor', i: '🔥', w: 'target', star: [1, 4], show: 'brood', who: { b: 'brood', c: 'crawler', s: 'spitter' }, keep: 3, quick: 17,
      map: ['...b....', '.c....c.', '...s....', '........', '........', '........', 'PPPPPPPP', 'RNBQKBNR'], land: ['........', '.o....o.', '........', 'o..o...o', '.....o..', '..o.....', '........', '........'],
      talk: [['pip', 'The floor is knocking.'], ['fizz', 'Those are my bugs. They dig. They bite. They love feet.'], ['pip', 'I have feet!']],
      end: ['fizz', 'Now who will eat my leftovers?'], tip: 'Bugs jump from hole to hole. Put a piece on a hole to close it.' },
    { n: 'A very quiet plan', i: '💀', reach: ['p', 7], solo: 1, show: 'eng1', who: { e: 'eng1', g: 'mg' }, keep: 4, quick: 13,
      map: ['...g....', '.e......', '........', '........', '........', '........', '.PPPPPP.', '..N.KN..'], land: ['........', '........', 'm..m..m.', '........', '.m..m..m', '........', '........', '........'],
      talk: [['pip', 'I have a plan. I walk through the minefield. Quietly.'], ['queen', 'That\'s not a plan. That\'s a noise.'], ['pip', 'I\'ll walk on my toes.']],
      end: ['pip', 'Tippy, tippy, top!'], tip: 'You see a mine once a piece stands right next to it. Look first, then step.' },
    { n: 'Doctor Fizz has a pet', i: '💀', boss: 1, w: 'target', star: [2, 4], show: 'kaiju', who: { k: 'kaiju', s: 'spitter', g: 'grub' }, keep: 6, quick: 20,
      map: ['......s.', '...k....', '........', '.g......', '........', '........', 'PPPPPPPP', 'RNBQKBNR'],
      talk: [['fizz', 'This is Tulip, Daisy\'s little sister. She\'s bigger.'], ['king', 'How is the little one bigger?'], ['fizz', 'I fed her science.']],
      end: ['fizz', 'Down, Tulip! All right. I\'ll tell you where Clank lives.'], tip: 'Tulip is slow: you move twice for each of her moves. Hit her with everything, then step away.' },
    // ---------- 5: Clank City ----------
    { n: 'Crossing the street', i: '👑', gift: { pawn: 1, helm: 1 }, w: 'escape', lim: 25, show: 'turret1', who: { t: 'turret1', u: 'turret2', b: 'bot1' }, keep: 4, quick: 9,
      map: ['........', 't......u', '...b....', '........', '........', '........', '.PPPPPP.', '.RNQKBR.'], land: ['........', '........', '.r....r.', '........', '..r.....', '........', '........', '........'],
      talk: [['king', 'Clank lives across the street. Is the light green?'], ['pip', 'The light is a laser, sir.'], ['king', 'A green one?']],
      end: ['king', 'We looked left, right and left again.'], tip: 'A laser turret has to reload for 2 turns after a shot. That\'s when you cross.' },
    { n: 'Hall of mirrors', i: '⭐', army: 'laser', show: 'emitter', keep: 9, quick: 28,
      talk: [['clank', 'My laser bounces off mirrors. You can\'t win.'], ['queen', 'It also bounces back.'], ['clank', 'I did not think of that.']],
      end: ['queen', 'I look great in every single mirror.'], tip: 'Watch where the beam goes before you move. It fires after every turn.' },
    { n: 'Finders keepers', i: '⭐', army: 'mechs', gift: { pawn: 2, knight: 1 }, show: 'mtitan', keep: 9, quick: 28,
      talk: [['pip', 'There are giant robots. And the doors are open.'], ['clop', 'Don\'t touch anything.'], ['pip', 'I\'m already sitting in one.']],
      end: ['pip', 'Can I keep it?'], tip: 'Knock out the pilot, then walk into the empty mech. Now it\'s yours.' },
    { n: 'Uninvited guests', i: '👽', w: 'hold', lim: 14, show: 'tripod1', who: { a: 'cloak1', b: 'cloak2', t: 'tripod1', u: 'tripod2', s: 'saucer' }, keep: 5, ko: 5,
      map: ['..t..u..', '.s....a.', '........', '........', '........', '........', 'PPPPPPPP', 'RNBQKBNR'],
      waves: [[2, 'saucer', 6], [3, 'cloak2', 1], [4, 'bot1', 2], [5, 'saucer', 4], [7, 'R', 0], [7, 'N', 7], [8, 'saucer', 2], [9, 'cloak3', 5], [10, 'bot2', 5], [11, 'saucer', 1]],
      talk: [['clank', 'A flying saucer? That\'s not one of mine!'], ['king', 'Then whose is it?'], ['clank', 'I don\'t know. But I want it off my roof.'], ['queen', 'Hold out. More of us are on the way.']],
      end: ['clank', 'You saved my roof. I still have to beat you, though.'], tip: 'Cloaked troopers are invisible until they shoot. Help comes on turn 7.' },
    { n: 'Everybody came', i: '🏰', show: 'mech', who: { t: 't34b', h: 'heli', g: 'gunboat', r: 'rifle1', m: 'mech', j: 'jeep' }, keep: 12, quick: 35,
      map: ['..t.m.h.', '.r....j.', '........', '........', '........', '........', 'PPPPPPPP', 'RNBQKBNR'],
      waves: [[4, 't34a', 1], [4, 'N', 1], [7, 'bot1', 6], [7, 'B', 5], [10, 'stuka', 3], [10, 'Q', 3]],
      talk: [['clank', 'Everybody! Attack! I made snacks for afterwards!'], ['king', 'He made snacks?'], ['bub', 'We\'re coming to help you, king! With old friends.']],
      end: ['pip', 'The snacks were actually good.'], tip: 'Help arrives on turns 4, 7 and 10. Don\'t throw your army away before that.' },
    { n: 'One good game', i: '👑', boss: 1, w: 'target', star: [1, 5], show: 'mech', who: { ...TWIN, m: 'mech' }, keep: 13, quick: 40,
      map: ['r.bqmbn.', 'p.pppp.p', '........', '........', '........', '........', 'PPPPPPPP', 'RNBQKBNR'],
      talk: [['clank', 'No more tanks. Just you, me and 64 squares.'], ['king', 'Wait. You wanted to play CHESS? All this time?'], ['clank', 'Nobody ever asked me.'], ['king', 'Well. White or black?']],
      end: ['clank', 'Good game. Same time tomorrow? I\'ll bring a new battle every day.'], tip: 'Clank is the machine with the star. He plays like a king now, so go through the middle.' },
  ];
  LIST.forEach((m, k) => { m.id = 'm' + (k + 1); m.nr = k + 1; m.ch = Math.floor(k / 6); m.side = m.side || 'c'; });
  const byId = id => LIST.find(m => m.id === id);

  // ---------- from the map to a battle ----------
  const LAND = { w: 'water', r: 'rock', t: 'trench', x: 'wire', m: 'mine', s: 'sand', j: 'jungle', u: 'tunnel', o: 'hole' };
  const NAME = { p: 'pawn', n: 'knight', q: 'queen' };
  function data(m) {
    if (m.D) return O.check(m.D);
    const c = new Array(SQ).fill(''), g = new Array(SQ).fill('');
    m.map.forEach((line, row) => [...line].forEach((ch, col) => { if (ch !== '.') { const v = (m.who || {})[ch] || ch; c[col * N + 7 - row - (O.bigOf(v) ? 1 : 0)] = v; } }));
    (m.land || []).forEach((line, row) => [...line].forEach((ch, col) => { if (LAND[ch]) g[col * N + 7 - row] = LAND[ch]; }));
    const big = m.star && c[(m.star[1] - 1) * N + 8 - m.star[0]] ? 0 : 1;   // (a giant's square is one lower)
    const D = O.check({ n: m.n, s: m.talk[0][1], i: m.i, c, g, w: m.w || 'all', lim: m.lim, night: m.night, f: m.f, vip: m.star ? (m.star[1] - 1) * N + 8 - m.star[0] - big : -1 });
    if (m.reach) D.aim = `Bring a ${NAME[m.reach[0]]} to the ${m.reach[1] ? 'top' : 'bottom'} row.` + (m.lim ? ` You have ${O.turns(m.lim)}.` : '');
    return D;
  }
  const goal = m => m.army ? null : m.side === 't' ? 'Get the king!' : m.reach ? data(m).aim : O.goal(data(m), 'c');
  // a free square for somebody new: near column `col`, on the first rows of its own side
  function room(cells, terrain, c, col) {
    const mine = O.isChess(c), rows = c === 'P' ? [1, 2, 3] : mine ? [0, 1, 2] : [7, 6, 5];
    for (const x of rows) for (let d = 0; d < N; d++) for (const y of d ? [col - d, col + d] : [col]) if (y >= 0 && y < N && !cells[at(x, y)] && O.fits(c, terrain ? terrain[at(x, y)] : '', at(x, y))) return at(x, y);
    return -1;
  }
  const newId = cells => cells.reduce((n, u) => u && u.id >= n ? u.id + 1 : n, 1);
  const EXTRA = { pawn: ['P', [2, 5, 0]], knight: ['N', [6]], bishop: ['B', [2]], rook: ['R', [7]], queen: ['Q', [3]] };

  // what a mission changes about the rules (own.js asks these)
  function more(m) {
    const W = m.waves || [], T = m.reach;
    return {
      after(X, next) {
        let x = next.x || {}, k = x.wave || 0; const cells = next.cells;
        if (X.a.side === 'c' && X.ev.destroyed.length) x = { ...x, ko: (x.ko || 0) + X.ev.destroyed.length };
        if (T && T[0] === 'p' && X.ev.promoted) x = { ...x, goal: 1 };
        const foes = () => cells.some(u => u && u.s === 't');
        while (k < W.length && (next.ply >= 2 * W[k][0] || !foes())) {   // more fighters come in (at once when nobody is left)
          const turn = W[k][0];
          for (; k < W.length && W[k][0] === turn; k++) { const [, c, col] = W[k], i = room(cells, next.terrain, c, col); if (i >= 0) cells[i] = O.make(c, i, newId(cells)); }
          x = { ...x, wave: k };
        }
        next.x = x;
      },
      over(st) {
        if (!T) return null;
        const won = st.x && st.x.goal; let any = won, there = won;
        st.cells.forEach((u, i) => { if (u && u.s === 'c' && u.t === T[0]) { any = true; if (xy(i)[0] === T[1] && T[0] !== 'p') there = true; } });
        if (!st.cells.some(u => u && u.s === 'c' && u.t === 'k')) return null;
        return there ? { winner: 'c', why: `The ${NAME[T[0]]} made it` } : any ? null : { winner: 't', why: T[0] === 'q' ? 'The queen is lost' : `No ${NAME[T[0]]} is left` };
      },
      score(st) {
        if (!T) return 0;
        let best = 0;
        st.cells.forEach((u, i) => { if (u && u.s === 'c' && u.t === T[0]) { const d = 7 - Math.abs(xy(i)[0] - T[1]); best = Math.max(best, d * 60 + d * d * 12); } });
        return best;
      },
    };
  }
  // Loads the mission. Gives back the army's name for R.start.
  const plus = (m, ups) => { const o = { ...ups }; for (const k in m.gift) o[k] = (o[k] || 0) + m.gift[k]; return o; };
  function load(m, ups = {}) {
    ups = plus(m, ups);
    if (m.army) return m.army;
    const D = data(m);
    if (!m.solo && m.side === 'c') for (const [k, [c, cols]] of Object.entries(EXTRA)) for (let j = 0; j < (ups[k] || 0); j++) { const i = room(D.c, D.g, c, cols[j % cols.length]); if (i >= 0) D.c[i] = c; }
    O.load(D); own.more = more(m);
    return 'own';
  }
  // The fresh start gets its armor, its extra pieces (in one of the 27 battles) and its once-per-battle helpers
  function dress(st, m, ups = {}) {
    ups = plus(m, ups);
    const cells = st.cells, on = !m.solo && m.side === 'c';
    if (m.army) {
      for (const c of m.cut || []) { const i = cells.findIndex(u => u && u.s === 'c' && u.t === c); if (i >= 0) cells[i] = null; }
      if (on) for (const [k, [c, cols]] of Object.entries(EXTRA)) for (let j = 0; j < (ups[k] || 0); j++) { const i = room(cells, st.terrain, c, cols[j % cols.length]); if (i >= 0) cells[i] = O.make(c, i, newId(cells)); }
    }
    if (on && ups.vest) { let n = ups.vest * 2; for (const y of [3, 4, 2, 5, 1, 6, 0, 7]) for (let x = N - 1; x >= 0 && n; x--) { const u = cells[at(x, y)]; if (u && u.s === 'c' && u.t === 'p' && !u.sh) { cells[at(x, y)] = { ...u, sh: 1 }; n--; break; } } }
    if (on && ups.helm) { const i = cells.findIndex(u => u && u.s === 'c' && u.t === 'k'); cells[i] = { ...cells[i], sh: 1 }; }
    const men = cells.filter(u => u && u.s === 'c');
    st.kit = { n: men.length, all: men.map(u => [u.id, u.t]), hp: R.unitsOf(cells, 't').reduce((a, [, u]) => a + u.hp, 0), air: on ? ups.air || 0 : 0, med: on ? ups.med || 0 : 0, ice: on ? ups.ice || 0 : 0 };
    return st;
  }
  // ---------- the stars ----------
  function facts(m, st) {
    const x = st.x || {}, came = m.waves ? m.waves.slice(0, x.wave || 0).filter(w => O.isChess(w[1])).length : 0, k = st.kit || { n: 16, hp: 0 };
    return { turns: Math.ceil(st.ply / 2), lost: Math.max(0, k.n + came + (k.back || 0) - st.cells.filter(u => u && u.s === 'c').length - (m.army ? x.saved || 0 : 0)), ko: x.ko || 0, hurt: Math.max(0, k.hp - R.unitsOf(st.cells, 't').reduce((a, [, u]) => a + u.hp, 0)) };
  }
  const aims = m => ['Win the battle', m.hurt ? `Take less than ${m.hurt} damage` : m.keep === 0 ? 'Lose no piece' : `Lose at most ${m.keep} ${m.keep === 1 ? 'piece' : 'pieces'}`, m.ko ? `Knock out ${m.ko} enemies` : `Win in ${m.quick} turns or less`];
  function stars(m, st) {
    const won = !!st.over && st.over.winner === m.side, f = facts(m, st);
    return [won, won && (m.hurt ? f.hurt < m.hurt : f.lost <= m.keep), won && (m.ko ? f.ko >= m.ko : f.turns <= m.quick)];
  }
  const API = { LIST, CHAPTERS, UPS, NAME, byId, data, goal, load, dress, facts, aims, stars, room, newId };
  root.CVTMissions = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
