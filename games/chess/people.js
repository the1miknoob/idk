// The opponents: how they look, talk and think. (How thinking like a person works is in brain.js, "Playing like a person".)
(function (root, factory) { const api = factory(); if (typeof module === 'object' && module.exports) module.exports = api; else root.ChessPeople = api; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  // ✏️ EDIT: names, numbers and words. elo: how strong; see: how often they notice what you can do to them (0 to 1); find: how often they notice their own
  // chances; noise: how much they wobble; depth / nodes: how far they think; like: what they love to do; book: how many opening moves they know;
  // pace: how long they wait (in milliseconds); old: which of the old levels (easy to expert) a win counts for.
  const LIST = [
    { id: 'pip', name: 'Pip', elo: 250, old: 'easy', about: 'Learned the rules last week.', pace: 700, depth: 2, see: .17, find: .38, noise: 105, like: { pawns: 25 },
      hi: ['Hi! Which way do pawns go again?', 'Yay, a game! Be nice, okay?'], take: ['I took something! Did you see?', 'Is this good? I think this is good!'], ouch: ['Oh! I did not see that.', 'Hey, I needed that one!'], check: 'Check! I know that word!',
      idle: ['The pawn is my favorite piece.', 'The horse is so hard to move.', 'I like it when they all line up.'], win: 'I won? I WON! Mom, look!', lost: 'Good game! Show me how you did that?', draw: 'A draw! So we both win, right?', back: 'Sure, I do that all the time.' },
    { id: 'mo', name: 'Mo', elo: 400, old: 'easy', about: 'Takes everything that can be taken.', pace: 650, depth: 2, see: .28, find: .55, noise: 85, like: { grab: 45 },
      hi: ['Hello. Is there food on this board?', 'Good, I came hungry.'], take: ['Yum.', 'Straight into my cheeks.'], ouch: ['My snack!', 'I was saving that one.'], check: 'Check. Hand him over.',
      idle: ['If I can take it, I take it.', 'So many tasty pawns.'], win: 'All full. Thanks for the meal!', lost: 'Still hungry. One more game?', draw: 'We share? Fine. Half each.', back: 'Give it back? But I was chewing!' },
    { id: 'zip', name: 'Zip', elo: 550, old: 'easy', about: 'Moves first, thinks later.', pace: 60, depth: 2, see: .45, find: .68, noise: 75, like: { check: 45, same: 25, grab: 15 },
      hi: ['Ready? Go! Your turn! Come on!', 'I already know my first ten moves!'], take: ['Ha! Too slow!', 'Got it! Next!'], ouch: ['Oops. Did not look.', 'Whatever! Moving on!'], check: 'Check check check!',
      idle: ['Thinking is for later.', 'Is it my turn? Is it now?'], win: 'Fastest win ever!', lost: 'I would have seen it. If I had looked.', draw: 'A draw? Quick, another one!', back: 'Go back? Hurry, hurry!' },
    { id: 'dot', name: 'Dot', elo: 700, old: 'medium', about: 'Lets her queen do all the work.', pace: 600, depth: 2, see: .62, find: .77, noise: 50, like: { queen: 42, keep: 160 }, book: 4, open: ['Early Queen', 'Center Game', 'Scandinavian'],
      hi: ['Meet my queen. She does everything.', 'My queen says hello.'], take: ['My queen was bored.', 'One more for the queen!'], ouch: ['Not so close to my queen!', 'She is not going to like that.'], check: 'Bow to the queen. Check!',
      idle: ['Where should my queen go next?', 'Who needs rooks?'], win: 'Long live the queen!', lost: 'Maybe I should use the others too.', draw: 'The queen calls it a tie.', back: 'The queen allows it. Once.' },
    { id: 'gus', name: 'Gus', elo: 850, old: 'medium', about: 'Hates losing even one pawn.', pace: 800, depth: 2, see: .67, find: .81, noise: 45, like: { pawnFear: 70, pawns: 6 }, book: 5, open: ['Queen\'s Pawn', 'London', 'French'],
      hi: ['Eight pawns. I counted them twice.', 'Please be careful with my pawns.'], take: ['One for my collection.', 'I wrote that one down.'], ouch: ['Not my pawn! Not little Peter!', 'That one had a name!'], check: 'Excuse me. Check.',
      idle: ['All my pawns are holding hands.', 'Every pawn counts.'], win: 'And look how many pawns I still have!', lost: 'At least I saved a few pawns.', draw: 'Not many pawns got hurt. Nice.', back: 'Careful people get a second chance.' },
    { id: 'tuck', name: 'Tuck', elo: 1000, old: 'medium', about: 'Hides his king and builds walls.', pace: 900, depth: 2, see: .8, find: .87, noise: 32, like: { castle: 120, home: 20 }, book: 6, open: ['London', 'Caro-Kann', 'Queen\'s Pawn', 'Philidor'],
      hi: ['No rush. First I lock my door.', 'Welcome. Mind the walls.'], take: ['Slowly, slowly, got it.', 'You came too close.'], ouch: ['Hm. A hole in my wall.', 'I felt that.'], check: 'Check. No hurry.',
      idle: ['My king is safe. Is yours?', 'Walls first. Then we will see.'], win: 'Slow and safe wins the game.', lost: 'You found the door. Well done.', draw: 'Nobody got in. I am happy.', back: 'Take your time. I always do.' },
    { id: 'fang', name: 'Fang', elo: 1150, old: 'hard', about: 'Always runs at your king.', pace: 450, depth: 3, see: .905, find: .95, noise: 20, like: { attack: 7, check: 16 }, book: 6, open: ['King\'s Gambit', 'Knight Attack', 'Dragon', 'Vienna'],
      hi: ['I can already smell your king.', 'Lock him up well. It will not help.'], take: ['Out of my way!', 'One guard less.'], ouch: ['Just a scratch!', 'I can win without that one.'], check: 'Run, little king! Check!',
      idle: ['Forward. Always forward.', 'Hiding will not help.'], win: 'Got him! Awooo!', lost: 'Great fight. I ran too fast.', draw: 'He got away. This time.', back: 'Go back, then. I am still coming.' },
    { id: 'hop', name: 'Hop', elo: 1300, old: 'hard', about: 'Loves knights more than anything.', pace: 600, depth: 3, see: .945, find: .97, noise: 14, like: { knight: 10 }, book: 7, open: ['Four Knights', 'Two Knights', 'Knight Opening', 'Alekhine'],
      hi: ['Two knights beat one queen!', 'Ready to jump?'], take: ['Hop, and gone!', 'You did not see me jump, did you?'], ouch: ['Croak! Not fair.', 'That was my landing spot.'], check: 'Hop! Check!',
      idle: ['Two steps and one to the side.', 'Straight lines are boring.'], win: 'Jumped right over you!', lost: 'I landed on the wrong stone.', draw: 'We both land on our feet.', back: 'Jump back, sure.' },
    { id: 'olga', name: 'Olga', elo: 1450, old: 'hard', about: 'Swaps everything and wins the end.', pace: 900, depth: 3, see: .968, find: .98, noise: 11, margin: 400, like: { swap: 22 }, book: 8, open: ['Spanish', 'exchange', 'Scotch', 'Queen\'s Gambit', 'Russian'],
      hi: ['Sit down, dear. Let us swap some pieces.', 'Tea first, dear. Then chess.'], take: ['One for me, one for you.', 'A fair swap, dear.'], ouch: ['Oh dear, that was not a swap.', 'Where did I put my glasses?'], check: 'Check, dear.',
      idle: ['The fewer pieces, the better I see.', 'My best plans come at the end.'], win: 'The end needs patience, dear.', lost: 'Wonderful, dear. Have a cookie.', draw: 'A nice even game, dear.', back: 'Of course, dear. We all slip.' },
    { id: 'jinx', name: 'Jinx', elo: 1600, old: 'hard', about: 'Gives pieces away to attack you.', pace: 500, depth: 5, nodes: 160000, see: .984, find: .99, noise: 8, margin: 260, like: { sac: 26, attack: 3 }, book: 9, open: ['Gambit', 'Knight Attack', 'Dragon'],
      hi: ['Take my pawn. Go on. I dare you.', 'I brought presents. Take one.'], take: ['You should have left that alone.', 'Just as I planned. Maybe.'], ouch: ['A present! You are welcome.', 'Did I drop that on purpose?'], check: 'Meow. Check.',
      idle: ['Safe is boring.', 'Pieces are there to be thrown.'], win: 'Worth every piece!', lost: 'Nine lives. Eight left.', draw: 'Even? Cats like that.', back: 'Scared? Fine, go back.' },
    { id: 'kit', name: 'Kit', elo: 1750, old: 'expert', about: 'Full of little traps.', pace: 500, nodes: 60000, see: .99, find: .99, noise: 7, margin: 90, like: { check: 6 }, book: 10, open: ['Sicilian', 'Italian', 'Nimzo', 'Two Knights'],
      hi: ['Look at every move twice. Or do not.', 'Nothing to see here. Go ahead.'], take: ['Snap! Did you see the trap?', 'Thanks, I was waiting for that.'], ouch: ['Hm. You looked twice.', 'Clever.'], check: 'Check. Careful now.',
      idle: ['There is a trap here. Or is there?', 'Which piece has no guard?'], win: 'That trap was three moves old.', lost: 'You tricked a fox. Not bad.', draw: 'Nobody fell in. That is rare.', back: 'You saw it. A bit late, but you saw it.' },
    { id: 'bruno', name: 'Bruno', elo: 1900, old: 'expert', about: 'Slow, strong, never in a hurry.', pace: 700, nodes: 90000, margin: 25, see: 1, find: 1, noise: 4, like: { castle: 10 }, book: 12, open: ['Queen\'s Gambit', 'Slav', 'Catalan', 'Caro-Kann', 'English'],
      hi: ['Good day. I have all the time in the world.', 'Sit. Play. No hurry.'], take: ['Mine.', 'Small things add up.'], ouch: ['Hrm.', 'That will cost me.'], check: 'Check.',
      idle: ['Every move a little better.', 'Strong squares. Strong tea.'], win: 'Step by step. Good game.', lost: 'You were stronger today. Respect.', draw: 'Even. That is fair.', back: 'Once is fine.' },
    { id: 'nova', name: 'Nova', elo: 2050, old: 'expert', about: 'Sees ten moves ahead.', pace: 400, nodes: 240000, book: 14, open: ['Spanish', 'Sicilian', 'King\'s Indian', 'Nimzo'],
      hi: ['I have seen this game. It was a good one.', 'Greetings, player from Earth.'], take: ['As expected.', 'That was step 14 of my plan.'], ouch: ['Interesting. Not in my plan.', 'A new idea! I will save it.'], check: 'Check. Nine moves to go.',
      idle: ['I see ten moves ahead. And you?', 'Your planet plays nice chess.'], win: 'It ended as I had seen it.', lost: 'I did not see that. Please teach me.', draw: 'Balance. Rare in space.', back: 'Time travel? Allowed.' },
    { id: 'stone', name: 'Old Stone', elo: 2200, old: 'expert', about: 'Has not moved in 500 years.', pace: 300, nodes: 1500000, ms: 2600, book: 14, open: ['Spanish', 'Queen\'s Gambit', 'Berlin', 'Slav'],
      hi: ['I have stood here for 500 years.', 'Another traveler. Sit.'], take: ['Dust.', 'Many have tried.'], ouch: ['A crack. It has been a while.', 'Hm. A brick fell out.'], check: 'The gate closes. Check.',
      idle: ['Time is on my side.', 'I do not move much. I do not have to.'], win: 'Still standing.', lost: 'You did what armies could not.', draw: 'You may rest here, traveler.', back: 'Stones forget nothing. But go on.' },
  ];
  const byId = id => LIST.find(p => p.id === id) || null;
  const OLD = { easy: 'mo', medium: 'gus', hard: 'fang', expert: 'jinx' };   // (settings and games saved before the opponents came)
  const idOf = level => byId(level) ? level : OLD[level] || 'mo';

  // ---------- Your rating ----------
  // Beat someone stronger and it goes up a lot, beat someone weaker and it goes up a little. The first game gives a first guess, the next ones move it quickly.
  const chance = (me, them) => 1 / (1 + Math.pow(10, (them - me) / 400));
  function rate(me, games, them, points, helped) {   // points: 1 win, .5 draw, 0 loss
    if (!games || !me) return Math.max(100, them + (points === 1 ? (helped ? 0 : 120) : points ? 0 : -120));
    let d = (games < 5 ? 80 : games < 15 ? 48 : 32) * (points - chance(me, them)); if (helped && d > 0) d /= 2;
    return Math.max(100, Math.round(me + (d > 0 ? Math.max(1, d) : d)));
  }
  // Who to play next: the first one you haven't beaten who isn't far too strong, else whoever is closest to you
  function suggest(me, rec, now) {
    const lost = id => (rec[id] || {}).row || 0, won = id => (rec[id] || {}).w || 0;
    if (!me) return byId(now) || LIST[1];
    const next = LIST.find(p => !won(p.id) && p.elo > me - 260); if (next && next.elo < me + 230 && lost(next.id) > -2) return next;
    return LIST.filter(p => lost(p.id) > -2 || p.elo < me).sort((a, b) => Math.abs(a.elo - me - 20) - Math.abs(b.elo - me - 20))[0] || LIST[0];
  }

  // ---------- Faces: blocks on a 64 x 64 tile ----------
  const R = (x, y, w, h, r, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`, C = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`, D = (d, f) => `<path d="${d}" fill="${f}"/>`;
  const L = (d, s, w = 3) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, flip = s => s + `<g transform="matrix(-1 0 0 1 64 0)">${s}</g>`;   // (the same on the other side)
  const INK = '#2a2230';
  function eyes(m, [a, b, y, s, col = INK, white]) {
    return [a, b].map((x, i) => {
      if (m === 'happy') return L(`M${x - s * .6} ${y + s * .25}q${s * .6} ${-s * .95} ${s * 1.2} 0`, white || col, s * .42);
      const big = m === 'wow' ? 1.25 : 1, w = s * big, up = m === 'think' ? -s * .2 : 0, px = m === 'think' ? s * .2 : 0, out = i ? 1 : -1;
      const ball = white ? R(x - w * .8, y - w * .8, w * 1.6, w * 1.6, w * .6, white) + R(x - w * .38 + px, y - w * .42 + up, w * .76, w * .84, w * .3, col) : R(x - w * .45, y - w * .55 + up, w * .9, w * 1.1, w * .4, col) + R(x - w * .2 + px, y - w * .36 + up, w * .32, w * .32, w * .16, '#fff');
      return ball + (m === 'sad' ? L(`M${x - out * s * .5} ${y - s * 1.2}l${out * s * 1.1} ${s * .45}`, white ? white : INK, 2.6) : '');
    }).join('');
  }
  function mouth(m, [x, y, w, col = INK]) {
    const h = w / 2;
    if (m === 'happy') return D(`M${x - h} ${y - 1}h${w}q0 ${w * .62} ${-h} ${w * .62}t${-h} ${-w * .62}z`, col) + R(x - h * .45, y + w * .3, h * .9, w * .2, w * .1, '#ff8a9b');
    if (m === 'sad') return L(`M${x - h} ${y + w * .3}q${h} ${-w * .42} ${w} 0`, col); if (m === 'wow') return R(x - w * .24, y - 1, w * .48, w * .6, w * .24, col);
    return m === 'think' ? L(`M${x - h * .5} ${y + 1}h${w * .6}`, col) : L(`M${x - h} ${y}q${h} ${w * .42} ${w} 0`, col);
  }
  const LOOK = {
    pip: { bg: '#8ed6ff', eyes: [22, 42, 31, 8], draw: m => R(28, 4, 8, 16, 4, '#ffd33d') + flip(R(18, 8, 8, 12, 4, '#ffd33d')) + R(9, 14, 46, 60, 16, '#ffd33d') + flip(R(12, 40, 8, 5, 2.5, '#ffab5e')) + (m === 'happy' || m === 'wow' ? R(27, 43, 10, 7, 3.5, '#d9640c') + R(26, 36, 12, 8, 4, '#ff8a24') : R(26, 37, 12, 9, 4.5, '#ff8a24') + L('M29 42h6', '#c85f0c', 2)) },
    mo: { bg: '#ffc98f', eyes: [21, 43, 28, 7], mouth: [32, 43, 9], draw: () => flip(C(14, 16, 8.5, '#a86a35') + C(14, 16, 4.5, '#f0b98a')) + R(8, 12, 48, 60, 18, '#c98847') + R(28, 12, 8, 15, 4, '#f8e2c4') + flip(R(5, 36, 25, 21, 10, '#f8e2c4')) + R(28, 33, 8, 6, 3, '#7a3f24') + R(28.5, 46, 7, 7, 1.5, '#fff') },
    zip: { bg: '#a9ecc0', eyes: [22, 42, 37, 8], mouth: [32, 48, 9], draw: () => R(17, -4, 11, 32, 5.5, '#dfe5f1') + R(20, 0, 5, 24, 2.5, '#ffaac2') + `<g transform="rotate(24 42 20)">${R(37, -3, 11, 32, 5.5, '#dfe5f1') + R(40, 1, 5, 24, 2.5, '#ffaac2')}</g>` + R(10, 18, 44, 54, 16, '#f7f9fd') + R(10, 23, 44, 7, 0, '#ff4d5e') + R(48, 25, 13, 5, 2.5, '#d9303f') + R(29, 42, 6, 4, 2, '#ff8fab') },
    dot: { bg: '#ffe48f', eyes: [25.5, 38.5, 37, 6.4, INK, '#fff'], mouth: [32, 47, 9, '#ffc2c8'], draw: () => flip(L('M22 14L15 5', INK) + C(14, 5, 3.6, INK)) + R(7, 12, 50, 62, 20, '#e8353f') + flip(C(14, 27, 4.4, INK) + C(12, 46, 4.4, INK)) + R(17, 25, 30, 38, 13, '#4a4256') + D('M22 20V8l5.5 5L32 5l4.5 8L42 8v12z', '#ffc933') },
    gus: { bg: '#cbbaff', eyes: [21, 43, 29, 5.6], mouth: [32, 49, 9], draw: () => R(8, 11, 48, 62, 19, '#75648a') + R(18, 37, 28, 22, 10, '#c4b1d2') + R(26, 35, 12, 9, 4.5, '#ff7f9b') + flip(`<rect x="11.5" y="21" width="18" height="15.500" rx="5" fill="#fff" stroke="#1fa595" stroke-width="3"/>`) + L('M30 27h4', '#1fa595') },
    tuck: { bg: '#ffcdbb', eyes: [24, 40, 33, 7.5], mouth: [32, 45, 14], draw: () => R(1, 32, 62, 44, 20, '#3a7d4c') + flip(R(5, 40, 9, 12, 3, '#2d633c')) + R(13, 14, 38, 48, 17, '#90d673') + flip(R(16, 41, 6, 4, 2, '#f5a07c')) + R(17, 10, 30, 8, 2, '#8790a4') + flip(R(17, 4, 7, 9, 1.5, '#a9b2c4')) + R(28.5, 4, 7, 9, 1.5, '#a9b2c4') },
    fang: { bg: '#3e4f94', eyes: [21, 43, 32, 6.6, INK, '#ffe06b'], mouth: [32, 47, 14], draw: () => flip(D('M9 28L10 3l19 14z', '#7785a8') + D('M14 19l1-8 8 6z', '#f0b6c2')) + R(9, 14, 46, 58, 17, '#98a5c6') + R(19, 36, 26, 28, 11, '#e6ebf6') + R(26.500, 34, 11, 7.5, 3.7, INK) + flip(D('M25 48l3 7 3-7z', '#fff')) + flip(L('M13 23l13 4', '#4c5880', 4)) },
    hop: { bg: '#ffe070', eyes: [18, 46, 18, 7.6, INK, '#fff'], mouth: [32, 37, 26], draw: () => flip(C(18, 18, 12, '#3fae5c')) + R(6, 20, 52, 52, 18, '#3fae5c') + R(14, 47, 36, 26, 12, '#bdf0a0') + flip(R(27, 29, 3, 3.6, 1.5, '#256b39') + R(9, 36, 7, 4, 2, '#ff9d8a')) },
    olga: { bg: '#d3ddff', eyes: [21.5, 42.5, 33, 7.4], draw: m => flip(D('M8 24L7 4l18 9z', '#7a4f30')) + R(8, 11, 48, 62, 18, '#a06f47') + D('M8 27q0-17 18-17h12q18 0 18 17-24-9-48 0z', '#8a4fd0') + flip(C(17, 18, 2, '#e5c9ff') + C(26, 14.500, 2, '#e5c9ff')) + flip(C(21.500, 33, 10.500, '#fdeed8')) + (m === 'wow' || m === 'happy' ? D('M29 45h6l-3 6z', '#d98a08') : '') + D('M27 39h10l-5 9z', '#ffb020') + L('M20 56q4 4 8 0M36 56q4 4 8 0', '#fdeed8', 2.6) },
    jinx: { bg: '#ff97c3', eyes: [21, 43, 32, 7.4, INK, '#d3f24e'], mouth: [32, 45, 9, '#ff97c3'], draw: () => flip(D('M8 30L10 4l19 13z', '#2b2d3b') + D('M13.500 20l1-9 8 6z', '#ff7fae')) + R(8, 14, 48, 58, 18, '#2b2d3b') + R(29, 39, 6, 4.4, 2.2, '#ff7fae') + flip(L('M3 40l12 2M4 48l11-1', '#8b90a8', 2)) },
    kit: { bg: '#b0ece0', eyes: [21, 43, 33, 7], mouth: [32, 52, 9], draw: () => flip(D('M7 30L8 2l21 14z', '#e06a1c') + D('M12.500 18l.5-8 8.500 6z', '#4a2a22')) + R(8, 13, 48, 60, 17, '#f58233') + D('M8 42q14-6 24 6 10-12 24-6v32H8z', '#fff5e6') + R(28, 43, 8, 6, 3, INK) + flip(L('M14 26l12 2.500', '#b04c0b', 3.6)) },
    bruno: { bg: '#a2d99b', eyes: [21, 43, 29, 6.4], mouth: [32, 47, 9], draw: () => flip(C(14, 16, 9.500, '#6b3f23') + C(14, 16, 5, '#c08a5f')) + R(7, 12, 50, 60, 19, '#83502f') + R(18, 36, 28, 20, 10, '#e0b68b') + R(26, 34, 12, 8.500, 4, '#2d1b14') + R(4, 57, 56, 12, 4, '#e5484d') + R(14, 57, 7, 12, 0, '#ffd9da') + R(43, 57, 7, 12, 0, '#ffd9da') },
    nova: { bg: '#2a2468', eyes: [18.5, 45.5, 34, 6.6, INK, '#fff'], mouth: [32, 47, 11], draw: m => C(8, 12, 1.6, '#fff') + C(56, 9, 1.4, '#fff') + C(54, 58, 1.6, '#fff') + L('M32 16V9', '#2fb3a5') + D('M32 1l2 4 4.500.5-3.300 3 1 4.500-4.200-2.300-4.200 2.300 1-4.500-3.300-3 4.500-.5z', '#ffd23f') + R(7, 15, 50, 38, 19, '#4fdccd') + R(15, 34, 34, 30, 15, '#4fdccd') + eyes(m, [32, 32, 24, 5.6, INK, '#fff']) },
    stone: { bg: '#ffb94f', eyes: [23, 41, 40, 6.6, INK, '#fff3b8'], mouth: [32, 53, 13], draw: () => R(8, 4, 12, 14, 2, '#a3abbe') + R(26, 4, 12, 14, 2, '#a3abbe') + R(44, 4, 12, 14, 2, '#a3abbe') + R(8, 13, 48, 13, 2, '#a3abbe') + R(12, 24, 40, 48, 1, '#8c94a9') + L('M12 48h6M46 48h6M20 58v6M44 58v6', '#717990', 2) + L('M42 13l-3 5 4 3-2 5', '#717990', 2) + R(6, 22, 16, 5.500, 2.700, '#63a653') + R(10, 25, 5, 7, 2.500, '#63a653') + flip(R(15, 29, 15, 5, 1.500, '#5c6378')) },
    bit: { bg: '#3a6bff', eyes: [25, 39, 31, 6.4, '#7af3ff'], mouth: [32, 38.500, 9, '#7af3ff'], draw: () => L('M32 14V6', '#c5cfe6') + C(32, 5.500, 4, '#ffc93c') + flip(R(3, 27, 9, 15, 3.500, '#a5b2d3')) + R(8, 12, 48, 45, 13, '#f1f4fc') + R(14, 19, 36, 28, 9, '#1b2242') + R(20, 59, 24, 12, 5, '#c5cfe6') },
  };
  function face(id, mood = 'ok') { const p = LOOK[id]; return p ? `<svg class="face-pic" viewBox="0 0 64 64" aria-hidden="true">${R(0, 0, 64, 64, 0, p.bg)}${p.draw(mood)}${eyes(mood, p.eyes)}${p.mouth ? mouth(mood, p.mouth) : ''}</svg>` : ''; }
  return { LIST, byId, idOf, rate, chance, suggest, face };
});
