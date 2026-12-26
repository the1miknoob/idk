// Chess vs Tanks (and Chess vs Aircraft): the rules and the computer player.
// (The rules count squares sideways: the chess army starts in columns 0-1 and the enemy in column 7. The page shows the
// board upright, with the chess army at the bottom.) The chess army starts on the left and a row of tanks waits on the right
// edge, facing it, like in the photo. Chess pieces move like in chess and attack a tank by moving onto it; a tank
// takes several hits. Each turn the tank army picks ONE vehicle, which either drives or fires. Tanks win by
// destroying the chess king; the chess army wins by destroying every tank.
(function (root) {
  'use strict';
  const N = 8;
  const at = (x, y) => y * N + x;
  const xy = i => [i % N, Math.floor(i / N)];
  const inside = (x, y) => x >= 0 && x < N && y >= 0 && y < N;
  const DIRS = {
    orth: [[1, 0], [-1, 0], [0, 1], [0, -1]],
    diag: [[1, 1], [1, -1], [-1, 1], [-1, -1]],
  };
  DIRS.all = DIRS.orth.concat(DIRS.diag);
  DIRS.fwd = [[-1, 0]];                       // straight ahead: the tanks face the chess army (down the board on the screen)
  DIRS.arc = [[-1, 0], [-1, -1], [-1, 1]];    // ahead and diagonally ahead
  DIRS.vert = [[0, -1], [0, 1]];              // out of an aircraft's side (left and right on the screen)

  // ✏️ EDIT: the tank army, top to bottom along the right edge (like the 7 vehicles in the photo).
  //   hp: hits it can take · move: squares it can drive in a turn (any direction) · crush: can run over pawns
  //   gun: which way it shoots (orth = along rows and columns, diag = diagonally, all = both), how far, and
  //        pierce: how many pieces in a row one shell goes through · indirect: rockets fly over everything
  //   reload: turns it has to wait after firing
  const TANKS = {
    kat: { name: 'Katyusha', what: 'Rocket launcher', hp: 1, move: 1, crush: false, gun: { dirs: 'diag', min: 2, range: 4, indirect: true }, reload: 3, mark: '02',
      about: 'Rockets fly over everything, diagonally, 2 to 4 squares away. Reloads for 3 turns.' },
    kv: { name: 'KV-2', what: 'Heavy howitzer tank', hp: 3, move: 1, crush: true, gun: { dirs: 'orth', range: 3, pierce: 2 }, reload: 2, mark: '',
      about: 'Its huge shell goes through the first piece and hits the one behind it. Up to 3 squares, in straight lines. Reloads for 2 turns.' },
    t35: { name: 'T-35', what: 'Giant five-turret tank', hp: 3, move: 1, crush: true, gun: { dirs: 'all', range: 1 }, reload: 1, mark: '',
      about: 'Five turrets: shoots anything right next to it, in any direction. Reloads for 1 turn.' },
    is: { name: 'IS-2', what: 'Long-gun heavy tank', hp: 2, move: 1, crush: true, gun: { dirs: 'fwd', range: 4 }, reload: 2, mark: '',
      about: 'Its long gun snipes straight ahead (down the board, at the chess army), up to 4 squares. Reloads for 2 turns.' },
    bmp: { name: 'BMP', what: 'Fast infantry vehicle', hp: 1, move: 2, crush: false, gun: { dirs: 'arc', range: 2 }, reload: 1, mark: '345',
      about: 'Fast. Shoots ahead and diagonally ahead, 2 squares. Reloads for 1 turn.' },
    t34a: { name: 'T-34-85', what: 'Upgraded medium tank', hp: 3, move: 2, crush: true, gun: { dirs: 'arc', range: 2 }, reload: 1, mark: '20',
      about: 'Drives 2 squares. Shoots ahead and diagonally ahead, 2 squares. Reloads for 1 turn.' },
    t34b: { name: 'T-34', what: 'Medium tank', hp: 2, move: 2, crush: true, gun: { dirs: 'arc', range: 2 }, reload: 1, mark: '100',
      about: 'Drives 2 squares. Shoots ahead and diagonally ahead, 2 squares. Reloads for 1 turn.' },

    // ✏️ EDIT: the air force (Chess vs Aircraft). fly: flies over everything (nothing blocks it).
    //   special run: a bombing run (flies 2-3 squares in a straight line and bombs every chess piece it passes over)
    //   special dive: a kamikaze drone (dives into a chess piece up to 3 squares away; both are destroyed)
    b17: { name: 'B-17', what: 'Heavy bomber', hp: 3, move: 1, fly: true, special: { kind: 'run', dirs: 'all', min: 2, max: 3 }, reload: 2, mark: '',
      about: 'Bombing run: flies 2 or 3 squares in a straight line and bombs every chess piece it passes over. Reloads for 2 turns.' },
    fighter: { name: 'Yak-3', what: 'Fighter plane', hp: 2, move: 4, fly: true, gun: { dirs: 'fwd', range: 3 }, reload: 1, mark: '7',
      about: 'The fastest: flies up to 4 squares. Its guns shoot straight ahead (down the board), 3 squares. Reloads for 1 turn.' },
    heli: { name: 'Mi-24', what: 'Attack helicopter', hp: 2, move: 2, fly: true, gun: { dirs: 'all', range: 2 }, reload: 1, mark: '',
      about: 'Hovers anywhere up to 2 squares away. Fires rockets in every direction, 2 squares. Reloads for 1 turn.' },
    gunship: { name: 'AC-130', what: 'Gunship', hp: 3, move: 1, fly: true, gun: { dirs: 'vert', range: 3 }, reload: 1, mark: '',
      about: 'Its big guns stick out of its side: they shoot left and right across the board, 3 squares, but never ahead. Reloads for 1 turn.' },
    stuka: { name: 'Stuka', what: 'Dive bomber', hp: 2, move: 2, fly: true, gun: { dirs: 'all', min: 2, range: 3, indirect: true }, reload: 2, mark: '',
      about: 'Dives and drops a bomb 2 or 3 squares away in a straight line, over everything. Reloads for 2 turns.' },
    drone: { name: 'Drone 1', what: 'Kamikaze drone', hp: 1, move: 3, fly: true, special: { kind: 'dive', dirs: 'all', range: 3 }, reload: 0, mark: '1',
      about: 'Flies 3 squares. Dives into a chess piece up to 3 squares away in a straight line: both are destroyed.' },
    drone2: { name: 'Drone 2', what: 'Kamikaze drone', hp: 1, move: 3, fly: true, special: { kind: 'dive', dirs: 'all', range: 3 }, reload: 0, mark: '2',
      about: 'Flies 3 squares. Dives into a chess piece up to 3 squares away in a straight line: both are destroyed.' },

    // ✏️ EDIT: the Kaiju (Chess vs Kaiju): one giant monster, 2×2 squares big.
    //   Stomp: steps 1 square any way, crushing the pawns where it steps (bigger pieces stand their ground and block it).
    //   Atomic breath: a beam up to 4 squares long along one of its rows or columns that destroys the first piece in the way.
    //   Tail swipe: hits every piece right next to it. Breath and swipe share one recharge (2 turns); it starts the battle charging.
    //   It's slow: after it acts, the chess army gets two moves in a row. At half health it gets angry and stops resting.
    kaiju: { name: 'Kaiju', what: 'Giant monster', hp: 20, move: 1, big: 2, slow: true, rage: 0.5, stompOnly: 'p', startCd: 2, mark: '',
      boss: { breath: { pierce: 1, range: 4, reload: 2 }, swipe: { reload: 2 } },
      about: 'Stomps 1 square, crushing pawns underfoot (bigger pieces block it). Atomic breath: a 4-square beam that destroys the first piece it hits. Tail swipe: hits every piece right next to it. Breath and swipe need 2 turns to recharge. It\'s slow, so you move twice for each of its moves, until it gets angry at half health.' },

    // ✏️ EDIT: the artillery battery (Chess vs Artillery). spot: a forward observer sees this many squares around it.
    //   gun.spotted: a howitzer fires anywhere on the board, at any chess piece a forward observer can see.
    how1: { name: 'Howitzer 1', what: 'Field gun', hp: 2, move: 1, gun: { spotted: true }, reload: 2, mark: '1', fx: 'drop', verb: 'shelled',
      about: 'Fires anywhere on the board, but only at pieces a forward observer can see (2 squares around one). Reloads for 2 turns. Knock out the observers and it\'s blind!' },
    how2: { name: 'Howitzer 2', what: 'Field gun', hp: 2, move: 1, gun: { spotted: true }, reload: 2, mark: '2', fx: 'drop', verb: 'shelled',
      about: 'Fires anywhere on the board, but only at pieces a forward observer can see (2 squares around one). Reloads for 2 turns. Knock out the observers and it\'s blind!' },
    fo1: { name: 'Observer 1', what: 'Forward observer', foot: true, hp: 1, move: 2, spot: 2, mark: '', fx: '',
      about: 'No gun: runs ahead and radios targets back to the howitzers. They can hit any piece within 2 squares of it.' },
    fo2: { name: 'Observer 2', what: 'Forward observer', foot: true, hp: 1, move: 2, spot: 2, mark: '', fx: '',
      about: 'No gun: runs ahead and radios targets back to the howitzers. They can hit any piece within 2 squares of it.' },
    mortar: { name: 'Mortar team', what: 'Mortar', foot: true, hp: 1, move: 1, gun: { dirs: 'all', min: 2, range: 3, indirect: true }, reload: 1, mark: '', fx: 'drop', verb: 'hit',
      about: 'Lobs a bomb over everything, in a straight line 2 or 3 squares away. Reloads for 1 turn.' },
    sniper: { name: 'Sniper', what: 'Sniper team', foot: true, hp: 1, move: 1, gun: { dirs: 'all', range: 6 }, reload: 2, mark: '', fx: 'snipe', verb: 'sniped',
      about: 'Lies flat and shoots up to 6 squares in any straight line (the first piece in the way). Reloads for 2 turns.' },
    mg: { name: 'MG team', what: 'Machine gun', foot: true, hp: 2, move: 1, gun: { dirs: 'arc', range: 3, pierce: 2 }, reload: 1, mark: '', fx: 'burst', verb: 'gunned down',
      about: 'Sprays bullets ahead and diagonally ahead, 3 squares, through 2 pieces in a row. Reloads for 1 turn.' },

    // ✏️ EDIT: the night raid (Chess vs Night Raid): special forces with night vision. The chess army can only see
    //   2 squares around its own pieces (that's on the page; the rules don't change). gun.splash: the blast also hits
    //   every chess piece right next to the target.
    op1: { name: 'Operator 1', what: 'Special forces', foot: true, hp: 1, move: 2, gun: { dirs: 'all', range: 2 }, reload: 1, mark: '1', fx: 'snipe', verb: 'took out',
      about: 'Moves 2 squares, unseen in the dark. Its silenced rifle shoots 2 squares in any straight line. Reloads for 1 turn.' },
    op2: { name: 'Operator 2', what: 'Special forces', foot: true, hp: 1, move: 2, gun: { dirs: 'all', range: 2 }, reload: 1, mark: '2', fx: 'snipe', verb: 'took out',
      about: 'Moves 2 squares, unseen in the dark. Its silenced rifle shoots 2 squares in any straight line. Reloads for 1 turn.' },
    op3: { name: 'Operator 3', what: 'Special forces', foot: true, hp: 1, move: 2, gun: { dirs: 'all', range: 2 }, reload: 1, mark: '3', fx: 'snipe', verb: 'took out',
      about: 'Moves 2 squares, unseen in the dark. Its silenced rifle shoots 2 squares in any straight line. Reloads for 1 turn.' },
    lead: { name: 'Team leader', what: 'Special forces', foot: true, hp: 2, move: 2, gun: { dirs: 'all', range: 2 }, reload: 1, mark: '', fx: 'snipe', verb: 'took out',
      about: 'Tougher than the others (2 health). Shoots 2 squares in any straight line. Reloads for 1 turn.' },
    nsniper: { name: 'Night sniper', what: 'Sniper', foot: true, hp: 1, move: 1, gun: { dirs: 'all', range: 4 }, reload: 2, mark: '', fx: 'snipe', verb: 'sniped',
      about: 'Sees in the dark through its scope: shoots up to 4 squares in any straight line. Reloads for 2 turns.' },
    breacher: { name: 'Breacher', what: 'Demolitions', foot: true, hp: 1, move: 2, gun: { dirs: 'all', range: 1, splash: true }, reload: 3, mark: '', fx: 'blast', verb: 'blew up',
      about: 'Sneaks up and blows up a piece right next to it, and the blast hits every piece next to that one too. Takes 3 turns to set up another charge.' },
    k9: { name: 'K9', what: 'Attack dog', foot: true, hp: 1, move: 2, gun: { dirs: 'all', range: 1 }, reload: 1, mark: '', fx: 'bite', verb: 'bit',
      about: 'Runs 2 squares and attacks a piece right next to it. Rests for 1 turn after.' },

    // ✏️ EDIT: the combat engineers (Chess vs Engineers). special lay: puts a mine on an empty square right next to it.
    //   clear: drives over mines (clearing them) · a minefield is laid out before the battle (see ARMIES below)
    eng1: { name: 'Engineer 1', what: 'Combat engineer', foot: true, hp: 1, move: 2, gun: { dirs: 'all', range: 2 }, special: { kind: 'lay', reload: 2 }, reload: 1, mark: '1', fx: 'snipe', verb: 'shot',
      about: 'Lays a new mine on an empty square right next to it (then needs 2 turns for the next one). Its rifle shoots 2 squares.' },
    eng2: { name: 'Engineer 2', what: 'Combat engineer', foot: true, hp: 1, move: 2, gun: { dirs: 'all', range: 2 }, special: { kind: 'lay', reload: 2 }, reload: 1, mark: '2', fx: 'snipe', verb: 'shot',
      about: 'Lays a new mine on an empty square right next to it (then needs 2 turns for the next one). Its rifle shoots 2 squares.' },
    dozer: { name: 'Bulldozer', what: 'Armored bulldozer', hp: 3, move: 1, crush: true, clear: true, mark: '', fx: '',
      about: 'No gun, but heavily armored. Runs over pawns, and drives over mines and barbed wire to clear them.' },
    petard: { name: 'Demolition tank', what: 'Engineer tank', hp: 3, move: 1, crush: true, gun: { dirs: 'arc', range: 2, splash: true }, reload: 2, mark: '', fx: 'shell', verb: 'blasted',
      about: 'Its short, fat gun throws a huge demolition charge 2 squares ahead or diagonally ahead. The blast also hits every piece next to the target. Reloads for 2 turns.' },
    flamer: { name: 'Flamethrower', what: 'Flame trooper', foot: true, hp: 1, move: 1, gun: { dirs: 'all', range: 2, pierce: 2 }, reload: 1, mark: '', fx: 'flame', verb: 'torched',
      about: 'A jet of fire 2 squares long, in any straight line, that burns 2 pieces in a row. Refuels for 1 turn.' },

    // ✏️ EDIT: the trenches (Chess vs Trenches). Pieces in a trench are safe from guns that shoot straight (only mortars
    //   and bombs that drop from above can hit them). Units in a trench take 1 less damage. move 0: it can't move.
    nest1: { name: 'MG nest 1', what: 'Machine gun nest', hp: 3, move: 0, gun: { dirs: 'arc', range: 4, pierce: 2 }, reload: 1, mark: '1', fx: 'burst', verb: 'gunned down',
      about: 'Dug in behind sandbags, it can\'t move. Sprays bullets ahead and diagonally ahead, 4 squares, through 2 pieces in a row. Reloads for 1 turn.' },
    nest2: { name: 'MG nest 2', what: 'Machine gun nest', hp: 3, move: 0, gun: { dirs: 'arc', range: 4, pierce: 2 }, reload: 1, mark: '2', fx: 'burst', verb: 'gunned down',
      about: 'Dug in behind sandbags, it can\'t move. Sprays bullets ahead and diagonally ahead, 4 squares, through 2 pieces in a row. Reloads for 1 turn.' },
    rifle1: { name: 'Riflemen 1', what: 'Rifle squad', foot: true, hp: 1, move: 1, gun: { dirs: 'all', range: 4 }, reload: 1, mark: '1', fx: 'snipe', verb: 'shot',
      about: 'Shoots 4 squares in any straight line. Reloads for 1 turn.' },
    rifle2: { name: 'Riflemen 2', what: 'Rifle squad', foot: true, hp: 1, move: 1, gun: { dirs: 'all', range: 4 }, reload: 1, mark: '2', fx: 'snipe', verb: 'shot',
      about: 'Shoots 4 squares in any straight line. Reloads for 1 turn.' },
    officer: { name: 'Officer', what: 'Captain', foot: true, hp: 2, move: 1, gun: { dirs: 'all', range: 1 }, reload: 1, mark: '', fx: 'snipe', verb: 'shot',
      about: 'Blows the whistle and leads the charge. Its pistol hits a piece right next to it. Has 2 health.' },
    tmortar: { name: 'Trench mortar', what: 'Mortar squad', foot: true, hp: 1, move: 1, gun: { dirs: 'all', min: 2, range: 4, indirect: true }, reload: 2, mark: '', fx: 'drop', verb: 'hit',
      about: 'Lobs bombs over everything, 2 to 4 squares away in a straight line: the only thing that can hit pieces in a trench. Reloads for 2 turns.' },
    landship: { name: 'Landship', what: 'The first kind of tank', hp: 4, move: 1, crush: true, gun: { dirs: 'vert', range: 3 }, reload: 1, mark: '', fx: 'shell', verb: 'shot',
      about: 'Slow but very tough (4 armor). Crushes pawns and barbed wire. Its guns stick out of its sides, so it shoots left and right across the board, 3 squares.' },

    // ✏️ EDIT: the drone swarm (Chess vs Drones). special jam: jams the radio of a chess piece up to `range` squares away
    //   (through anything), and that piece can't move on the chess army's next turn.
    swd: { name: 'Swarm drone', what: 'Kamikaze drone', hp: 1, move: 3, fly: true, special: { kind: 'dive', dirs: 'all', range: 2, splash: 'noking' }, reload: 0, mark: '',
      about: 'Flies 3 squares over everything. Dives into a chess piece up to 2 squares away in a straight line and explodes: the target and every piece next to it are hit (except the king, who is only hit if he\'s the target), and the drone is gone too.' },
    launcher: { name: 'Drone launcher', what: 'Launcher truck', hp: 3, move: 1, special: { kind: 'drop', cargo: 4, unit: 'swd' }, reload: 0, mark: '',
      about: 'Carries 4 more swarm drones and launches one onto an empty square right next to it each turn. Knock it out to stop the swarm!' },
    quad1: { name: 'Grenade drone 1', what: 'Quadcopter', hp: 1, move: 2, fly: true, gun: { dirs: 'all', range: 1, indirect: true }, reload: 1, mark: '1', fx: 'drop', verb: 'dropped a grenade on',
      about: 'Hovers over everything and drops a grenade on a piece right next to it. Reloads for 1 turn.' },
    quad2: { name: 'Grenade drone 2', what: 'Quadcopter', hp: 1, move: 2, fly: true, gun: { dirs: 'all', range: 1, indirect: true }, reload: 1, mark: '2', fx: 'drop', verb: 'dropped a grenade on',
      about: 'Hovers over everything and drops a grenade on a piece right next to it. Reloads for 1 turn.' },
    jammer: { name: 'Jammer', what: 'Electronic warfare truck', hp: 2, move: 1, special: { kind: 'jam', range: 3 }, reload: 2, mark: '',
      about: 'Jams the radio of a chess piece up to 3 squares away (through anything): that piece can\'t move on your next turn. Needs 2 turns to recharge.' },

    // ✏️ EDIT: the airborne army (Chess vs Paratroopers). special drop: drops a new unit onto an empty square right next to
    //   it, until its cargo is used up.
    plane1: { name: 'Transport 1', what: 'Transport plane', hp: 3, move: 2, fly: true, special: { kind: 'drop', cargo: 3, unit: 'para' }, reload: 0, mark: '1',
      about: 'Carries 3 paratroopers. Flies 2 squares over everything and drops one onto an empty square right next to it. Shoot it down and the ones still aboard are lost too!' },
    plane2: { name: 'Transport 2', what: 'Transport plane', hp: 3, move: 2, fly: true, special: { kind: 'drop', cargo: 3, unit: 'para' }, reload: 0, mark: '2',
      about: 'Carries 3 paratroopers. Flies 2 squares over everything and drops one onto an empty square right next to it. Shoot it down and the ones still aboard are lost too!' },
    para: { name: 'Paratrooper', what: 'Airborne soldier', foot: true, hp: 1, move: 1, gun: { dirs: 'all', range: 2 }, reload: 1, mark: '', fx: 'snipe', verb: 'shot',
      about: 'Jumps out of a transport plane and lands right next to it, then shoots 2 squares in any straight line. Reloads for 1 turn.' },
    packhow: { name: 'Pack howitzer', what: 'Airborne gun', foot: true, hp: 1, move: 1, gun: { dirs: 'all', min: 2, range: 4, indirect: true }, reload: 2, mark: '', fx: 'drop', verb: 'shelled',
      about: 'A small gun dropped in pieces. Lobs shells over everything, 2 to 4 squares away in a straight line. Reloads for 2 turns.' },
    jeep: { name: 'Airborne jeep', what: 'Gun jeep', hp: 2, move: 3, gun: { dirs: 'arc', range: 2 }, reload: 1, mark: '', fx: 'burst', verb: 'shot',
      about: 'Fast: drives 3 squares. Its machine gun shoots ahead and diagonally ahead, 2 squares. Reloads for 1 turn.' },

    // ✏️ EDIT: the mountain troops (Chess vs Mountains). Rocks block the way and straight shots; climb: can stand on rocks.
    //   special avalanche: from up on a rock, sends snow crashing down the board onto the first few pieces below it.
    alp1: { name: 'Alpine troops 1', what: 'Mountain soldiers', foot: true, climb: true, hp: 1, move: 1, gun: { dirs: 'all', range: 3 }, reload: 1, mark: '1', fx: 'snipe', verb: 'shot',
      about: 'Climbs onto rocks, where chess pieces can\'t follow (they can still hit it from next to the rock, for 1 less). Shoots 3 squares in any straight line. Reloads for 1 turn.' },
    alp2: { name: 'Alpine troops 2', what: 'Mountain soldiers', foot: true, climb: true, hp: 1, move: 1, gun: { dirs: 'all', range: 3 }, reload: 1, mark: '2', fx: 'snipe', verb: 'shot',
      about: 'Climbs onto rocks, where chess pieces can\'t follow (they can still hit it from next to the rock, for 1 less). Shoots 3 squares in any straight line. Reloads for 1 turn.' },
    alp3: { name: 'Alpine troops 3', what: 'Mountain soldiers', foot: true, climb: true, hp: 1, move: 1, gun: { dirs: 'all', range: 3 }, reload: 1, mark: '3', fx: 'snipe', verb: 'shot',
      about: 'Climbs onto rocks, where chess pieces can\'t follow (they can still hit it from next to the rock, for 1 less). Shoots 3 squares in any straight line. Reloads for 1 turn.' },
    msniper: { name: 'Mountain sniper', what: 'Sniper', foot: true, climb: true, hp: 1, move: 1, gun: { dirs: 'all', range: 6 }, reload: 2, mark: '', fx: 'snipe', verb: 'sniped',
      about: 'Climbs onto rocks and shoots up to 6 squares in any straight line. Reloads for 2 turns.' },
    sapper: { name: 'Avalanche team', what: 'Mountain engineers', foot: true, climb: true, hp: 1, move: 1, special: { kind: 'avalanche', charges: 1, range: 3, pierce: 3 }, reload: 1, mark: '',
      about: 'Once per battle, from up on a rock, it sets off an avalanche straight down the board that sweeps away every piece in the 3 squares below it.' },
    mgun: { name: 'Mountain gun', what: 'Pack gun', foot: true, hp: 1, move: 1, gun: { dirs: 'all', min: 2, range: 4, indirect: true }, reload: 2, mark: '', fx: 'drop', verb: 'shelled',
      about: 'A small gun carried up the mountain by mules. Lobs shells over everything, 2 to 4 squares away in a straight line. Reloads for 2 turns.' },
    skier: { name: 'Ski scout', what: 'Ski troops', foot: true, hp: 1, move: 3, gun: { dirs: 'arc', range: 2 }, reload: 1, mark: '', fx: 'snipe', verb: 'shot',
      about: 'Fast on skis: moves 3 squares (but can\'t climb rocks). Shoots ahead and diagonally ahead, 2 squares. Reloads for 1 turn.' },

    // ✏️ EDIT: the chemical troops (Chess vs Gas). gun.gas: fires a gas cloud instead of a shell. gasproof: walks through gas.
    cm1: { name: 'Gas mortar 1', what: 'Chemical mortar', foot: true, gasproof: true, hp: 1, move: 1, gun: { dirs: 'all', min: 2, range: 4, indirect: true, gas: true }, reload: 3, mark: '1', fx: 'gas',
      about: 'Lobs a gas shell over everything, 2 to 4 squares away in a straight line. The cloud covers that square and the 4 next to it for 2 turns: pieces in it can\'t move, and nobody can walk in (except the gas-proof units). Reloads for 3 turns.' },
    cm2: { name: 'Gas mortar 2', what: 'Chemical mortar', foot: true, gasproof: true, hp: 1, move: 1, gun: { dirs: 'all', min: 2, range: 4, indirect: true, gas: true }, reload: 3, mark: '2', fx: 'gas',
      about: 'Lobs a gas shell over everything, 2 to 4 squares away in a straight line. The cloud covers that square and the 4 next to it for 2 turns: pieces in it can\'t move, and nobody can walk in (except the gas-proof units). Reloads for 3 turns.' },
    haz1: { name: 'Hazmat team 1', what: 'Gas-mask soldiers', foot: true, gasproof: true, hp: 2, move: 2, gun: { dirs: 'all', range: 3 }, reload: 1, mark: '1', fx: 'snipe', verb: 'shot',
      about: 'Gas masks and suits: walks right through gas clouds. Shoots 3 squares in any straight line. Reloads for 1 turn.' },
    haz2: { name: 'Hazmat team 2', what: 'Gas-mask soldiers', foot: true, gasproof: true, hp: 2, move: 2, gun: { dirs: 'all', range: 3 }, reload: 1, mark: '2', fx: 'snipe', verb: 'shot',
      about: 'Gas masks and suits: walks right through gas clouds. Shoots 3 squares in any straight line. Reloads for 1 turn.' },
    haz3: { name: 'Hazmat team 3', what: 'Gas-mask soldiers', foot: true, gasproof: true, hp: 2, move: 2, gun: { dirs: 'all', range: 3 }, reload: 1, mark: '3', fx: 'snipe', verb: 'shot',
      about: 'Gas masks and suits: walks right through gas clouds. Shoots 3 squares in any straight line. Reloads for 1 turn.' },
    cbrnv: { name: 'CBRN vehicle', what: 'Sealed armored car', gasproof: true, hp: 3, move: 2, gun: { dirs: 'arc', range: 2 }, reload: 1, mark: '', fx: 'burst', verb: 'shot',
      about: 'Sealed against gas: drives right through the clouds. Its machine gun shoots ahead and diagonally ahead, 2 squares. Reloads for 1 turn.' },

    // ✏️ EDIT: the navy (Chess vs Navy). The top half of the board is sea. naval: moves only on water; sub: hides
    //   underwater, so it can only be hit from right next to it. Chess pieces can't go into the water, but they can hit a
    //   ship across it (and stay on the shore).
    battleship: { name: 'Battleship', what: 'Big gun warship', naval: true, hp: 4, move: 1, gun: { dirs: 'orth', range: 4 }, reload: 3, mark: '', fx: 'shell', verb: 'shelled',
      about: 'Huge guns: shoots 4 squares along rows and columns (the first piece in the way). 4 armor. Reloads for 3 turns.' },
    destroyer1: { name: 'Destroyer 1', what: 'Fast warship', naval: true, hp: 2, move: 2, gun: { dirs: 'all', range: 2 }, reload: 1, mark: '1', fx: 'shell', verb: 'shot',
      about: 'Sails 2 squares. Shoots 2 squares in any straight line. Reloads for 1 turn.' },
    destroyer2: { name: 'Destroyer 2', what: 'Fast warship', naval: true, hp: 2, move: 2, gun: { dirs: 'all', range: 2 }, reload: 1, mark: '2', fx: 'shell', verb: 'shot',
      about: 'Sails 2 squares. Shoots 2 squares in any straight line. Reloads for 1 turn.' },
    sub1: { name: 'Submarine 1', what: 'Submarine', naval: true, sub: true, hp: 1, move: 2, gun: { dirs: 'fwd', range: 4, pierce: 1 }, reload: 3, mark: '1', fx: 'torpedo', verb: 'torpedoed',
      about: 'Hides underwater: you can only hit it from right next to it. Fires a torpedo straight ahead (down the board), up to 4 squares. Reloads for 3 turns.' },
    sub2: { name: 'Submarine 2', what: 'Submarine', naval: true, sub: true, hp: 1, move: 2, gun: { dirs: 'fwd', range: 4, pierce: 1 }, reload: 3, mark: '2', fx: 'torpedo', verb: 'torpedoed',
      about: 'Hides underwater: you can only hit it from right next to it. Fires a torpedo straight ahead (down the board), up to 4 squares. Reloads for 3 turns.' },
    carrier: { name: 'Aircraft carrier', what: 'Carrier', naval: true, hp: 4, move: 1, special: { kind: 'drop', cargo: 2, unit: 'jet' }, reload: 0, mark: '',
      about: 'Carries 2 jets and launches one onto an empty square right next to it. 4 armor, but no guns of its own.' },
    jet: { name: 'Navy jet', what: 'Jet fighter', hp: 1, move: 3, fly: true, gun: { dirs: 'all', range: 2 }, reload: 1, mark: '', fx: 'burst', verb: 'strafed',
      about: 'Launched from the carrier. Flies 3 squares over everything, and its guns shoot 2 squares in any straight line. Reloads for 1 turn.' },
    gunboat: { name: 'Gunboat', what: 'Fast patrol boat', naval: true, hp: 1, move: 3, gun: { dirs: 'arc', range: 2 }, reload: 1, mark: '', fx: 'burst', verb: 'shot',
      about: 'The fastest boat: sails 3 squares. Shoots ahead and diagonally ahead, 2 squares. Reloads for 1 turn.' },

    // ✏️ EDIT: the beach landing (Chess vs Beach Landing). amphib: goes on water and land.
    lcvp1: { name: 'Landing craft 1', what: 'Landing boat', naval: true, hp: 2, move: 2, special: { kind: 'drop', cargo: 3, unit: 'marine' }, reload: 0, mark: '1',
      about: 'Carries 3 marines. Sails 2 squares and lets one off onto the land right next to it. Sink it and the marines still aboard are lost.' },
    lcvp2: { name: 'Landing craft 2', what: 'Landing boat', naval: true, hp: 2, move: 2, special: { kind: 'drop', cargo: 3, unit: 'marine' }, reload: 0, mark: '2',
      about: 'Carries 3 marines. Sails 2 squares and lets one off onto the land right next to it. Sink it and the marines still aboard are lost.' },
    marine: { name: 'Marines', what: 'Marine squad', foot: true, hp: 1, move: 2, gun: { dirs: 'all', range: 2 }, reload: 1, mark: '', fx: 'snipe', verb: 'shot',
      about: 'Storms the beach, moves up to 2 squares and shoots 2 squares in any straight line. Reloads for 1 turn.' },
    amtrac1: { name: 'Amphibious tank 1', what: 'Swimming tank', amphib: true, hp: 3, move: 2, crush: true, gun: { dirs: 'arc', range: 2 }, reload: 1, mark: '1', fx: 'shell', verb: 'shot',
      about: 'Swims through the water and drives up the beach. Runs over pawns. Shoots ahead and diagonally ahead, 2 squares. Reloads for 1 turn.' },
    amtrac2: { name: 'Amphibious tank 2', what: 'Swimming tank', amphib: true, hp: 3, move: 2, crush: true, gun: { dirs: 'arc', range: 2 }, reload: 1, mark: '2', fx: 'shell', verb: 'shot',
      about: 'Swims through the water and drives up the beach. Runs over pawns. Shoots ahead and diagonally ahead, 2 squares. Reloads for 1 turn.' },
    support: { name: 'Support destroyer', what: 'Warship', naval: true, hp: 3, move: 1, gun: { dirs: 'all', min: 2, range: 5, indirect: true }, reload: 2, mark: '', fx: 'drop', verb: 'shelled',
      about: 'Stays out at sea and lobs shells over everything, 2 to 5 squares away in a straight line. Reloads for 2 turns.' },

    // ✏️ EDIT: the air defense (Chess vs Air Defense). The missiles hit whatever the radar can see (2 squares around it).
    radar: { name: 'Radar', what: 'Radar truck', hp: 2, move: 1, spot: 2, mark: '',
      about: 'No gun, but its spinning radar sees everything up to 2 squares around it, and the missile launchers can hit anything it sees.' },
    sam1: { name: 'Missile launcher 1', what: 'Guided missiles', hp: 2, move: 1, gun: { spotted: true }, reload: 2, mark: '1', fx: 'missile', verb: 'hit',
      about: 'Fires a guided missile anywhere on the board, at any piece the radar can see (2 squares around it). Reloads for 2 turns. Knock out the radar and it\'s blind!' },
    sam2: { name: 'Missile launcher 2', what: 'Guided missiles', hp: 2, move: 1, gun: { spotted: true }, reload: 2, mark: '2', fx: 'missile', verb: 'hit',
      about: 'Fires a guided missile anywhere on the board, at any piece the radar can see (2 squares around it). Reloads for 2 turns. Knock out the radar and it\'s blind!' },
    apache1: { name: 'Attack helicopter 1', what: 'Gunship helicopter', hp: 2, move: 2, fly: true, gun: { dirs: 'all', range: 2 }, reload: 1, mark: '1', fx: 'hrockets', verb: 'rocketed',
      about: 'Flies 2 squares over everything and fires rockets 2 squares in any straight line. Reloads for 1 turn.' },
    apache2: { name: 'Attack helicopter 2', what: 'Gunship helicopter', hp: 2, move: 2, fly: true, gun: { dirs: 'all', range: 2 }, reload: 1, mark: '2', fx: 'hrockets', verb: 'rocketed',
      about: 'Flies 2 squares over everything and fires rockets 2 squares in any straight line. Reloads for 1 turn.' },
    flak: { name: 'Flak gun', what: 'Anti-aircraft gun', hp: 2, move: 1, gun: { dirs: 'all', range: 2 }, reload: 1, mark: '', fx: 'burst', verb: 'shot',
      about: 'Its twin barrels fire shells 2 squares in any straight line. Reloads for 1 turn.' },
    shorad: { name: 'AA vehicle', what: 'Mobile air defense', hp: 2, move: 2, gun: { dirs: 'arc', range: 2 }, reload: 1, mark: '', fx: 'burst', verb: 'shot',
      about: 'Drives 2 squares. Shoots ahead and diagonally ahead, 2 squares. Reloads for 1 turn.' },

    // ✏️ EDIT: the guerrillas (Chess vs Guerrillas). Units in the jungle are hidden from the chess army until one of its
    //   pieces is right next to them. tunnel: from a tunnel entrance, it can move to any other empty one.
    guer1: { name: 'Guerrilla 1', what: 'Jungle fighters', foot: true, tunnel: true, hp: 1, move: 1, gun: { dirs: 'all', range: 2 }, reload: 1, mark: '1', fx: 'snipe', verb: 'ambushed',
      about: 'Hides in the jungle, where you can\'t see it until one of your pieces is right next to it. From a tunnel entrance it can pop out of any other one. Shoots 2 squares. Reloads for 1 turn.' },
    guer2: { name: 'Guerrilla 2', what: 'Jungle fighters', foot: true, tunnel: true, hp: 1, move: 1, gun: { dirs: 'all', range: 2 }, reload: 1, mark: '2', fx: 'snipe', verb: 'ambushed',
      about: 'Hides in the jungle, where you can\'t see it until one of your pieces is right next to it. From a tunnel entrance it can pop out of any other one. Shoots 2 squares. Reloads for 1 turn.' },
    guer3: { name: 'Guerrilla 3', what: 'Jungle fighters', foot: true, tunnel: true, hp: 1, move: 1, gun: { dirs: 'all', range: 2 }, reload: 1, mark: '3', fx: 'snipe', verb: 'ambushed',
      about: 'Hides in the jungle, where you can\'t see it until one of your pieces is right next to it. From a tunnel entrance it can pop out of any other one. Shoots 2 squares. Reloads for 1 turn.' },
    rpg: { name: 'Rocket team', what: 'Bazooka fighters', foot: true, tunnel: true, hp: 1, move: 1, gun: { dirs: 'all', range: 3 }, reload: 3, mark: '', fx: 'hrockets', verb: 'blasted',
      about: 'Fires a rocket 3 squares in any straight line. Hides in the jungle and uses the tunnels. Reloads for 3 turns.' },
    technical: { name: 'Gun truck', what: 'Pickup with a machine gun', hp: 2, move: 2, gun: { dirs: 'arc', range: 2 }, reload: 1, mark: '', fx: 'burst', verb: 'shot',
      about: 'Drives 2 squares. Its machine gun shoots ahead and diagonally ahead, 2 squares. Reloads for 1 turn.' },

    // ✏️ EDIT: the spies (Chess vs Spies). special turn: turns a chess piece up to `range` squares away into a double agent, an
    //   enemy unit that moves and captures just like that chess piece (pawns march down the board).
    spy1: { name: 'Spy 1', what: 'Secret agent', foot: true, hp: 1, move: 2, special: { kind: 'turn', range: 3, reload: 5 }, reload: 0, mark: '1',
      about: 'No gun. It turns a chess piece up to 3 squares away (not the king) into a double agent: the piece switches sides! Needs 5 turns before it can turn another one.' },
    spy2: { name: 'Spy 2', what: 'Secret agent', foot: true, hp: 1, move: 2, special: { kind: 'turn', range: 3, reload: 5 }, reload: 0, mark: '2',
      about: 'No gun. It turns a chess piece up to 3 squares away (not the king) into a double agent: the piece switches sides! Needs 5 turns before it can turn another one.' },
    agent: { name: 'Double agent', what: 'A turned chess piece', agent: true, hp: 1, move: 0, reload: 0, mark: '',
      about: 'One of your pieces, turned by a spy! It moves and captures just like a chess piece of its kind (a pawn marches down the board). One hit catches it.' },
    spymaster: { name: 'Spymaster', what: 'Spy boss', foot: true, hp: 2, move: 1, gun: { dirs: 'all', range: 2 }, reload: 1, mark: '', fx: 'snipe', verb: 'shot',
      about: 'Runs the spy ring. Its silenced pistol shoots 2 squares in any straight line. Reloads for 1 turn.' },
    spycar: { name: 'Spy car', what: 'Gadget car', hp: 2, move: 3, gun: { dirs: 'arc', range: 2 }, reload: 1, mark: '', fx: 'burst', verb: 'shot',
      about: 'Fast: drives 3 squares. Hidden guns in the headlights shoot ahead and diagonally ahead, 2 squares. Reloads for 1 turn.' },

    // ✏️ EDIT: the swarm (Chess vs The Swarm). infect: a chess piece it destroys turns into a new unit of this kind.
    //   hole: from a hole, it can come out of any other hole.
    brood: { name: 'Brood mother', what: 'Giant bug', hp: 4, move: 1, special: { kind: 'drop', cargo: 3, unit: 'crawler' }, reload: 0, mark: '',
      about: 'Lays 3 more crawlers, one at a time, right next to it. 4 health. Destroy her to stop the swarm growing!' },
    crawler: { name: 'Crawler', what: 'Alien bug', hp: 1, move: 3, hole: true, gun: { dirs: 'all', range: 1 }, infect: 'grub', reload: 1, mark: '', fx: 'bite', verb: 'infected',
      about: 'Scuttles 3 squares and bites a piece right next to it. A piece it destroys turns into a grub! It can dive into one hole and come out of another.' },
    spitter: { name: 'Spitter', what: 'Acid bug', hp: 1, move: 1, hole: true, gun: { dirs: 'all', range: 3 }, reload: 2, mark: '', fx: 'acid', verb: 'melted',
      about: 'Spits acid 3 squares in any straight line. Reloads for 2 turns. Uses the holes too.' },
    grub: { name: 'Grub', what: 'Infected piece', hp: 1, move: 1, gun: { dirs: 'all', range: 1 }, reload: 1, mark: '', fx: 'bite', verb: 'bit',
      about: 'A chess piece that was infected by a crawler. It crawls 1 square and bites a piece right next to it. Reloads for 1 turn.' },

    // ✏️ EDIT: the robots (Chess vs Robots). core: if it's destroyed, every robot shuts down and the chess army wins.
    //   special repair: fixes 1 damage on a robot right next to it.
    core: { name: 'AI Core', what: 'Robot brain', core: true, hp: 8, move: 0, mark: '',
      about: 'The brain that runs every robot. It can\'t move or shoot, but if you destroy it, every robot shuts down and you win! 8 armor.' },
    turret1: { name: 'Laser turret 1', what: 'Sentry gun', hp: 2, move: 0, gun: { dirs: 'orth', range: 7, pierce: 2 }, reload: 2, mark: '1', fx: 'laser', verb: 'zapped',
      about: 'Bolted to the floor: it can\'t move. Fires a laser beam all the way along its row or column, through 2 pieces in a row. Recharges for 2 turns.' },
    turret2: { name: 'Laser turret 2', what: 'Sentry gun', hp: 2, move: 0, gun: { dirs: 'orth', range: 7, pierce: 2 }, reload: 2, mark: '2', fx: 'laser', verb: 'zapped',
      about: 'Bolted to the floor: it can\'t move. Fires a laser beam all the way along its row or column, through 2 pieces in a row. Recharges for 2 turns.' },
    mech: { name: 'Mech', what: 'Walking battle robot', hp: 4, move: 1, crush: true, gun: { dirs: 'all', range: 3, pierce: 2 }, reload: 1, mark: '', fx: 'shell', verb: 'blasted',
      about: 'A huge walking robot. Its cannons shoot 3 squares in any straight line, through 2 pieces in a row, and it steps on pawns. 4 armor. Reloads for 1 turn.' },
    bot1: { name: 'Robot 1', what: 'Robot soldier', hp: 2, move: 1, gun: { dirs: 'all', range: 3 }, reload: 1, mark: '1', fx: 'laser', verb: 'zapped',
      about: 'Its laser blaster shoots 3 squares in any straight line. 2 health. Recharges for 1 turn.' },
    bot2: { name: 'Robot 2', what: 'Robot soldier', hp: 2, move: 1, gun: { dirs: 'all', range: 3 }, reload: 1, mark: '2', fx: 'laser', verb: 'zapped',
      about: 'Its laser blaster shoots 3 squares in any straight line. 2 health. Recharges for 1 turn.' },
    fixer: { name: 'Repair drone', what: 'Flying robot', hp: 1, move: 2, fly: true, special: { kind: 'repair' }, reload: 1, mark: '',
      about: 'Flies 2 squares and fixes 1 damage on a robot right next to it. No gun.' },

    // ✏️ EDIT: the aliens (Chess vs Aliens). cloak: invisible to the chess army until one of its pieces is right next to it.
    tripod1: { name: 'Tripod 1', what: 'Alien walker', hp: 4, move: 1, crush: true, gun: { dirs: 'orth', range: 4, pierce: 2 }, reload: 2, mark: '1', fx: 'ray', verb: 'burned',
      about: 'A giant three-legged walker. Its heat ray burns 2 pieces in a row, up to 4 squares along its row or column. Steps on pawns. 4 armor. Recharges for 2 turns.' },
    tripod2: { name: 'Tripod 2', what: 'Alien walker', hp: 4, move: 1, crush: true, gun: { dirs: 'orth', range: 4, pierce: 2 }, reload: 2, mark: '2', fx: 'ray', verb: 'burned',
      about: 'A giant three-legged walker. Its heat ray burns 2 pieces in a row, up to 4 squares along its row or column. Steps on pawns. 4 armor. Recharges for 2 turns.' },
    saucer: { name: 'Flying saucer', what: 'Alien spaceship', hp: 2, move: 3, fly: true, gun: { dirs: 'all', range: 1 }, reload: 1, mark: '', fx: 'beamup', verb: 'beamed up',
      about: 'Flies 3 squares over everything and beams up a piece right next to it with its tractor beam. Recharges for 1 turn.' },
    cloak1: { name: 'Cloaked trooper 1', what: 'Invisible alien', cloak: true, hp: 1, move: 2, gun: { dirs: 'all', range: 2 }, reload: 1, mark: '1', fx: 'ray', verb: 'zapped',
      about: 'Invisible: you can\'t see it until one of your pieces is right next to it. Its ray gun shoots 2 squares in any straight line. Recharges for 1 turn.' },
    cloak2: { name: 'Cloaked trooper 2', what: 'Invisible alien', cloak: true, hp: 1, move: 2, gun: { dirs: 'all', range: 2 }, reload: 1, mark: '2', fx: 'ray', verb: 'zapped',
      about: 'Invisible: you can\'t see it until one of your pieces is right next to it. Its ray gun shoots 2 squares in any straight line. Recharges for 1 turn.' },
    cloak3: { name: 'Cloaked trooper 3', what: 'Invisible alien', cloak: true, hp: 1, move: 2, gun: { dirs: 'all', range: 2 }, reload: 1, mark: '3', fx: 'ray', verb: 'zapped',
      about: 'Invisible: you can\'t see it until one of your pieces is right next to it. Its ray gun shoots 2 squares in any straight line. Recharges for 1 turn.' },
  };
  const TANK_ROWS = ['kat', 'kv', 't35', 'is', 'bmp', 't34a', 't34b'];   // rows 0-6 of the right edge; row 7 is empty
  // ✏️ EDIT: the enemy armies you can fight (their units, top to bottom along the right edge)
  const ARMIES = {
    tanks: { rows: TANK_ROWS, name: 'tanks', one: 'tank', army: 'The tank army', allGone: 'Every tank is destroyed' },
    air: { rows: ['b17', 'fighter', 'heli', 'gunship', 'stuka', 'drone', 'drone2'], name: 'aircraft', one: 'aircraft', army: 'The air force', allGone: 'Every aircraft is shot down' },
    kaiju: { rows: ['kaiju'], place: [['kaiju', 6, 3]], name: 'the Kaiju', one: 'Kaiju', army: 'The Kaiju', allGone: 'The Kaiju is defeated!' },
    artillery: { rows: ['how1', 'fo1', 'mortar', 'sniper', 'mg', 'fo2', 'how2'], name: 'the artillery', one: 'unit', army: 'The artillery battery', allGone: 'The whole battery is knocked out',
      place: [['how1', 7, 1], ['how2', 7, 6], ['mortar', 7, 3], ['sniper', 7, 4], ['fo1', 6, 2], ['fo2', 6, 5], ['mg', 6, 4]] },
    // terrain: [x, y, 'mine' | 'wire' | 'trench'], laid out before the battle
    engineers: { rows: ['mortar', 'eng1', 'dozer', 'petard', 'flamer', 'mg', 'eng2'], name: 'the engineers', one: 'unit', army: 'The engineers', allGone: 'Every engineer unit is knocked out',
      place: [['mortar', 7, 1], ['dozer', 7, 3], ['petard', 7, 4], ['mg', 7, 6], ['eng1', 6, 0], ['flamer', 6, 2], ['eng2', 6, 7]],
      terrain: [[3, 0, 'mine'], [5, 1, 'mine'], [4, 2, 'mine'], [3, 4, 'mine'], [5, 5, 'mine'], [4, 6, 'mine'], [3, 7, 'mine']] },
    trenches: { rows: ['nest1', 'rifle1', 'tmortar', 'officer', 'rifle2', 'nest2', 'landship'], name: 'the trench army', one: 'unit', army: 'The trench army', allGone: 'The enemy trench is taken',
      place: [['nest1', 6, 1], ['rifle1', 6, 3], ['rifle2', 6, 4], ['nest2', 6, 6], ['tmortar', 7, 3], ['officer', 7, 4], ['landship', 7, 7]],
      terrain: [0, 1, 2, 3, 4, 5, 6, 7].map(y => [6, y, 'trench']).concat([0, 1, 2, 3, 4, 5, 6, 7].map(y => [2, y, 'trench']), [0, 1, 3, 4, 6, 7].map(y => [5, y, 'wire'])) },
    drones: { rows: ['quad1', 'swd', 'launcher', 'jammer', 'quad2'], name: 'the drones', one: 'drone', army: 'The drone swarm', allGone: 'The whole swarm is down',
      place: [['quad1', 7, 1], ['launcher', 7, 3], ['jammer', 7, 4], ['quad2', 7, 6], ['swd', 6, 1], ['swd', 6, 4], ['swd', 6, 6]] },
    para: { rows: ['plane1', 'para', 'packhow', 'jeep', 'plane2'], name: 'the paratroopers', one: 'unit', army: 'The airborne army', allGone: 'The whole airborne army is caught',
      place: [['plane1', 7, 0], ['plane2', 7, 7], ['packhow', 7, 3], ['jeep', 7, 4], ['para', 6, 2], ['para', 6, 5]] },
    mountain: { rows: ['alp1', 'alp2', 'msniper', 'sapper', 'mgun', 'skier', 'alp3'], name: 'the mountain troops', one: 'unit', army: 'The mountain troops', allGone: 'The mountain is taken',
      place: [['alp1', 6, 2], ['alp2', 5, 0], ['alp3', 5, 7], ['msniper', 5, 3], ['sapper', 6, 5], ['mgun', 7, 3], ['skier', 7, 4]],
      terrain: [[6, 2], [5, 0], [5, 7], [5, 3], [6, 5], [5, 4], [4, 1], [4, 6], [6, 7], [7, 0]].map(([x, y]) => [x, y, 'rock']) },
    gas: { rows: ['cm1', 'haz1', 'cbrnv', 'mg', 'haz2', 'haz3', 'cm2'], name: 'the chemical troops', one: 'unit', army: 'The chemical troops', allGone: 'Every chemical unit is knocked out' },
    navy: { rows: ['destroyer1', 'sub1', 'battleship', 'carrier', 'sub2', 'gunboat', 'destroyer2', 'jet'], name: 'the navy', one: 'ship', army: 'The navy', allGone: 'The whole fleet is sunk',
      place: [['destroyer1', 4, 1], ['gunboat', 4, 6], ['sub1', 5, 3], ['sub2', 5, 5], ['battleship', 6, 4], ['carrier', 7, 2], ['destroyer2', 6, 0]],
      terrain: [4, 5, 6, 7].flatMap(x => [0, 1, 2, 3, 4, 5, 6, 7].map(y => [x, y, 'water'])) },
    beach: { rows: ['lcvp1', 'amtrac1', 'support', 'amtrac2', 'lcvp2', 'marine'], name: 'the landing force', one: 'unit', army: 'The landing force', allGone: 'The landing is beaten back',
      place: [['lcvp1', 6, 1], ['amtrac1', 6, 3], ['amtrac2', 6, 5], ['lcvp2', 6, 6], ['support', 7, 4], ['marine', 5, 2], ['marine', 5, 5]],
      terrain: [6, 7].flatMap(x => [0, 1, 2, 3, 4, 5, 6, 7].map(y => [x, y, 'water'])).concat([0, 1, 2, 3, 4, 5, 6, 7].map(y => [5, y, 'sand'])) },
    airdef: { rows: ['sam1', 'flak', 'radar', 'apache1', 'apache2', 'shorad', 'sam2'], name: 'the air defense', one: 'unit', army: 'The air defense', allGone: 'The air defense is knocked out',
      place: [['sam1', 7, 1], ['radar', 7, 4], ['sam2', 7, 6], ['flak', 6, 3], ['shorad', 6, 5], ['apache1', 5, 1], ['apache2', 5, 6]] },
    guerrilla: { rows: ['guer1', 'guer2', 'rpg', 'technical', 'mortar', 'guer3', 'sniper'], name: 'the guerrillas', one: 'fighter', army: 'The guerrillas', allGone: 'Every guerrilla is caught',
      place: [['guer1', 5, 1], ['guer2', 4, 4], ['guer3', 5, 6], ['rpg', 6, 3], ['technical', 7, 4], ['mortar', 7, 1], ['sniper', 7, 6]],
      terrain: [[3, 1], [3, 2], [4, 0], [4, 1], [4, 2], [4, 4], [4, 5], [5, 1], [5, 2], [5, 3], [5, 5], [5, 6], [5, 7], [6, 2], [6, 3], [6, 5], [6, 6], [3, 5], [3, 6], [4, 6], [7, 6]].map(([x, y]) => [x, y, 'jungle'])
        .concat([[3, 0], [3, 7], [6, 1], [6, 7]].map(([x, y]) => [x, y, 'tunnel'])) },
    spies: { rows: ['spy1', 'spymaster', 'jammer', 'spycar', 'sniper', 'spy2', 'agent'], name: 'the spies', one: 'agent', army: 'The spy ring', allGone: 'The whole spy ring is caught',
      place: [['spy1', 6, 1], ['spy2', 6, 6], ['spymaster', 7, 3], ['jammer', 7, 4], ['spycar', 7, 1], ['sniper', 7, 6]] },
    swarm: { rows: ['brood', 'crawler', 'spitter', 'grub'], name: 'the swarm', one: 'bug', army: 'The swarm', allGone: 'The swarm is wiped out',
      place: [['brood', 7, 3], ['crawler', 6, 1], ['crawler', 6, 4], ['crawler', 6, 6], ['spitter', 7, 1], ['spitter', 7, 6]],
      terrain: [[5, 0], [5, 7], [3, 3], [7, 4]].map(([x, y]) => [x, y, 'hole']) },
    robots: { rows: ['turret1', 'bot1', 'core', 'mech', 'bot2', 'fixer', 'turret2'], core: 'core', name: 'the robots', one: 'robot', army: 'The robots', allGone: 'Every robot is scrapped',
      place: [['turret1', 7, 0], ['turret2', 7, 7], ['core', 7, 3], ['mech', 6, 4], ['bot1', 6, 2], ['bot2', 6, 5], ['fixer', 7, 4]] },
    aliens: { rows: ['tripod1', 'cloak1', 'saucer', 'cloak2', 'cloak3', 'tripod2'], name: 'the aliens', one: 'alien', army: 'The aliens', allGone: 'The alien invasion is beaten',
      place: [['tripod1', 7, 1], ['tripod2', 7, 6], ['saucer', 7, 3], ['cloak1', 6, 2], ['cloak2', 6, 4], ['cloak3', 5, 6]] },
    night: { rows: ['lead', 'op1', 'op2', 'op3', 'nsniper', 'breacher', 'k9'], night: true, name: 'the raiders', one: 'raider', army: 'The night raiders', allGone: 'Every raider is caught',
      place: [['nsniper', 7, 0], ['op1', 7, 2], ['lead', 7, 3], ['op2', 7, 4], ['op3', 7, 6], ['breacher', 6, 1], ['k9', 6, 5]] },
  };
  // The squares a unit covers (a big one covers big × big squares, from its top-left square `at`)
  const foot = (atSq, big) => { if (!big) return [atSq]; const out = []; for (let dy = 0; dy < big; dy++) for (let dx = 0; dx < big; dx++) out.push(atSq + dx + dy * N); return out; };
  const footOf = (u, i) => u.big ? foot(u.at, u.big) : [i];
  // Every unit once (a big unit is in several squares but counts once, from its top-left square): [[square, unit], …]
  function unitsOf(cells, side) {
    const out = [];
    for (let i = 0; i < N * N; i++) { const u = cells[i]; if (u && (!side || u.s === side) && (!u.big || u.at === i)) out.push([i, u]); }
    return out;
  }
  const armyOf = st => ARMIES[(st && st.army) || 'tanks'] || ARMIES.tanks;
  // The newer battles (battles2.js) bend the rules with hooks on their army: { start, moves, act, after, strikes, danger,
  // score, order, over }. The first 19 battles have none, so nothing changes for them.
  const NONE = {}, hooksOf = st => armyOf(st).hooks || NONE;
  // ✏️ EDIT: how hard each chess piece hits a tank, and the chess army's back row (top to bottom)
  const HIT = { p: 1, n: 2, b: 2, r: 3, q: 4, k: 2 };
  const BACK = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  const PIECE = { p: 'Pawn', n: 'Knight', b: 'Bishop', r: 'Rook', q: 'Queen', k: 'King' };
  const MAX_PLIES = 300;   // after this many moves in total the battle ends in a ceasefire (a draw)
  const QUIET_PLIES = 60;  // …and after this many moves in a row where nothing is hit

  function start(army) {
    army = ARMIES[army] ? army : 'tanks';
    const cells = new Array(N * N).fill(null);
    let id = 1;
    for (let y = 0; y < N; y++) {
      cells[at(0, y)] = { s: 'c', t: BACK[y], id: id++ };
      cells[at(1, y)] = { s: 'c', t: 'p', id: id++ };
    }
    if (ARMIES[army].place) {
      for (const [k, x, y] of ARMIES[army].place) {
        const T = TANKS[k], u = { s: 't', k, hp: T.hp, cd: T.startCd || 0, id: id++ };
        if (T.special && T.special.cargo) u.cargo = T.special.cargo;
        if (T.special && T.special.charges) u.charges = T.special.charges;
        if (T.big) { u.big = T.big; u.at = at(x, y); }
        for (const c of foot(at(x, y), T.big)) cells[c] = u;
      }
    } else ARMIES[army].rows.forEach((k, y) => { cells[at(7, y)] = { s: 't', k, hp: TANKS[k].hp, cd: 0, id: id++ }; if (TANKS[k].special && TANKS[k].special.cargo) cells[at(7, y)].cargo = TANKS[k].special.cargo; });
    const st = { cells, turn: 'c', ply: 0, quiet: 0, over: null, army };
    if (ARMIES[army].terrain) { st.terrain = new Array(N * N).fill(''); for (const [x, y, g] of ARMIES[army].terrain) st.terrain[at(x, y)] = g; }
    if (hooksOf(st).start) hooksOf(st).start(st);
    return st;
  }

  // ---------- what each side can do ----------
  // chess: { side:'c', kind:'move'|'attack', from, to }  (an attack that destroys the tank also moves onto its square)
  // the ground: '' (open), 'mine' (hidden), 'smine' (a mine the chess army has spotted), 'wire' or 'trench'
  const ground = (st, i) => st.terrain ? st.terrain[i] : '';
  const isMine = g => g === 'mine' || g === 'smine';
  const isGas = g => g === 'gas1' || g === 'gas2';   // a gas cloud (the number: how many more chess turns it lasts)
  // Chess pieces and the ground: barbed wire can't be crossed (only a pawn marching straight into it cuts it); knights
  // jump over it. A piece that stops on a mine is blown up with it (moving over one is fine). The chess army can't see
  // a mine until one of its pieces is right next to it.
  function chessActions(st, from) {
    const out = [], c = st.cells, u = c[from], [x, y] = xy(from);
    if (u.jam || isGas(ground(st, from))) return out;   // jammed, or choking in a gas cloud: it can't move this turn
    const add = (tx, ty) => {
      if (!inside(tx, ty)) return false;
      const t = c[at(tx, ty)], g = ground(st, at(tx, ty));
      if (g === 'wire') return false;
      if (g === 'rock' || isGas(g)) { if (t && t.s === 't') out.push({ side: 'c', kind: 'attack', from, to: at(tx, ty) }); return false; }   // rocks and gas block the way (a unit in them can still be hit)
      if (g === 'water') {   // pieces can't go into the water, but they can hit a ship across it (a submarine only from right next to it)
        if (t && t.s === 't' && (!TANKS[t.k].sub || Math.max(Math.abs(tx - x), Math.abs(ty - y)) <= 1)) out.push({ side: 'c', kind: 'attack', from, to: at(tx, ty) });
        return !t;
      }
      if (!t) { out.push({ side: 'c', kind: 'move', from, to: at(tx, ty) }); return true; }
      if (t.s === 't') out.push({ side: 'c', kind: 'attack', from, to: at(tx, ty) });
      return false;
    };
    const slide = dirs => dirs.forEach(([dx, dy]) => { for (let k = 1; k < N && add(x + dx * k, y + dy * k); k++); });
    switch (u.t) {
      case 'p': {   // pawns march to the right; they attack diagonally forward
        const wall = g => g === 'rock' || isGas(g) || g === 'water';
        if (inside(x + 1, y) && !c[at(x + 1, y)] && !wall(ground(st, at(x + 1, y)))) {
          if (x + 1 === N - 1) for (const promo of ['q', 'r', 'b', 'n']) out.push({ side: 'c', kind: 'move', from, to: at(x + 1, y), promo });   // promotion: pick what it becomes
          else out.push({ side: 'c', kind: 'move', from, to: at(x + 1, y) });
          if (x === 1 && !c[at(x + 2, y)] && ground(st, at(x + 1, y)) !== 'wire' && ground(st, at(x + 2, y)) !== 'wire' && !wall(ground(st, at(x + 2, y)))) out.push({ side: 'c', kind: 'move', from, to: at(x + 2, y) });
        }
        for (const dy of [-1, 1]) {
          if (!inside(x + 1, y + dy)) continue;
          const t = c[at(x + 1, y + dy)];
          if (t && t.s === 't') out.push({ side: 'c', kind: 'attack', from, to: at(x + 1, y + dy) });
        }
        // en passant: an enemy unit just moved 2 or more squares straight down the board and stopped right beside this
        // pawn, so it went through the square diagonally in front of it. The pawn steps into that square and hits it.
        if (st.ep && st.turn === 'c') {
          const [ex, ey] = xy(st.ep.target), t = c[st.ep.target];
          if (ex === x && Math.abs(ey - y) === 1 && t && t.s === 't' && !c[st.ep.sq] && !wall(ground(st, st.ep.sq)) && ground(st, st.ep.sq) !== 'wire')
            out.push({ side: 'c', kind: 'enpassant', from, to: st.ep.sq, hits: [st.ep.target] });
        }
        break;
      }
      case 'n': [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]].forEach(([dx, dy]) => add(x + dx, y + dy)); break;
      case 'b': slide(DIRS.diag); break;
      case 'r': slide(DIRS.orth); break;
      case 'q': slide(DIRS.all); break;
      case 'k': {
        DIRS.all.forEach(([dx, dy]) => add(x + dx, y + dy));
        // castling: the king and a rook that have never moved, nothing (and no mines, wire…) in between, and the king
        // doesn't start on, pass over or land on a square the enemy can hit (that's this game's "check")
        if (!u.moved && x === 0 && st.turn === 'c') {
          let d = null;
          for (const [ry, dir] of [[0, -1], [N - 1, 1]]) {
            const r = c[at(0, ry)];
            if (!r || r.s !== 'c' || r.t !== 'r' || r.moved) continue;
            let clear = true;
            for (let yy = y + dir; yy !== ry; yy += dir) if (c[at(0, yy)] || ground(st, at(0, yy))) clear = false;
            const ky = y + 2 * dir;
            if (!clear || ky < 0 || ky >= N) continue;
            d = d || danger(st);
            if ([y, y + dir, ky].some(yy => d.has(at(0, yy)))) continue;
            out.push({ side: 'c', kind: 'castle', from, to: at(0, ky), rookFrom: at(0, ry), rookTo: at(0, y + dir) });
          }
        }
        break;
      }
    }
    return out;
  }
  // the squares the forward observers can see (for the howitzers)
  function spotted(cells) {
    const seen = new Set();
    for (let i = 0; i < N * N; i++) {
      const u = cells[i];
      if (!u || u.s !== 't' || !TANKS[u.k].spot) continue;
      const [x, y] = xy(i), r = TANKS[u.k].spot;
      for (let tx = x - r; tx <= x + r; tx++) for (let ty = y - r; ty <= y + r; ty++) if (inside(tx, ty)) seen.add(at(tx, ty));
    }
    return seen;
  }
  // a blast hits its target and every chess piece right next to it
  function withSplash(cells, sq, spareKing) {
    const [x, y] = xy(sq), out = [sq];
    for (const [dx, dy] of DIRS.all) { const tx = x + dx, ty = y + dy, t = inside(tx, ty) && cells[at(tx, ty)]; if (t && t.s === 'c' && !(spareKing && t.t === 'k')) out.push(at(tx, ty)); }
    return out;
  }
  // The squares a tank's gun hits from where it stands: [[first hit, second hit…], …] (only squares with chess pieces)
  function gunTargets(cells, from, k, terrain) {
    const g = TANKS[k].gun, [x, y] = xy(from), out = [];
    if (g.spotted) {
      for (const i of spotted(cells)) if (cells[i] && cells[i].s === 'c') out.push([i]);
      return out;
    }
    for (const [dx, dy] of DIRS[g.dirs]) {
      if (g.indirect) {
        for (let d = g.min || 1; d <= g.range; d++) {
          const tx = x + dx * d, ty = y + dy * d;
          if (!inside(tx, ty)) break;
          const t = cells[at(tx, ty)];
          if (t && t.s === 'c') out.push([at(tx, ty)]);
        }
        continue;
      }
      const hits = [];
      for (let d = 1; d <= g.range; d++) {
        const tx = x + dx * d, ty = y + dy * d;
        if (!inside(tx, ty)) break;
        const t = cells[at(tx, ty)];
        if (terrain && terrain[at(tx, ty)] === 'rock' && !(t && t.s === 'c')) break;   // a rock is in the way
        if (!t) continue;
        if (t.s === 't') break;   // its own tanks are in the way
        if (terrain && terrain[at(tx, ty)] === 'trench') break;   // a piece in a trench ducks: the shot can't hit it
        hits.push(at(tx, ty));
        if (hits.length >= (g.pierce || 1)) break;
      }
      if (hits.length) out.push(g.splash ? withSplash(cells, hits[0]) : hits);
    }
    return out;
  }
  // Every way a loaded unit can hit chess pieces from where it is: [{ kind:'fire'|'run'|'dive', to, hits }]
  function strikes(cells, from, u, terrain) {
    const T = TANKS[u.k];
    if (T.big) return bossStrikes(cells, u);
    if (T.agent) return agentSteps(cells, from, u, terrain).caps.map(h => ({ kind: 'capture', to: h, hits: [h] }));
    if (u.cd) return [];
    const out = [], [x, y] = xy(from);
    if (T.gun) for (const hits of gunTargets(cells, from, u.k, terrain)) {
      if (!T.gun.gas) { out.push({ kind: 'fire', to: hits[0], hits }); continue; }
      if (terrain && isGas(terrain[hits[0]])) continue;   // (it's already in a cloud)
      const [gx, gy] = xy(hits[0]), cloud = [hits[0]];   // a gas shell: a cloud on the target and the 4 squares next to it
      for (const [dx, dy] of DIRS.orth) { const tx = gx + dx, ty = gy + dy; if (inside(tx, ty) && (!terrain || !terrain[at(tx, ty)] || isGas(terrain[at(tx, ty)]))) cloud.push(at(tx, ty)); }
      out.push({ kind: 'gas', to: hits[0], cloud, choke: cloud.filter(i => cells[i] && cells[i].s === 'c') });
    }
    // an avalanche: from up on a rock, snow crashes down the board (toward the chess army) onto the first pieces in its way
    const av = T.special;
    if (av && av.kind === 'avalanche' && u.charges > 0 && terrain && terrain[from] === 'rock') {
      const hits = [];
      for (let d = 1; d <= av.range && hits.length < av.pierce; d++) { const sq = at(x - d, y); if (x - d < 0) break; if (cells[sq] && cells[sq].s === 'c') hits.push(sq); }
      if (hits.length) out.push({ kind: 'avalanche', to: hits[0], hits });
    }
    const sp = T.special;
    if (sp && sp.dirs) for (const [dx, dy] of DIRS[sp.dirs]) {
      if (sp.kind === 'dive') {   // a kamikaze drone: into any chess piece up to `range` squares away, flying over the rest
        for (let d = 1; d <= sp.range; d++) {
          const tx = x + dx * d, ty = y + dy * d;
          if (!inside(tx, ty)) break;
          const t = cells[at(tx, ty)];
          if (t && t.s === 'c') out.push({ kind: 'dive', to: at(tx, ty), hits: sp.splash ? withSplash(cells, at(tx, ty), sp.splash === 'noking') : [at(tx, ty)] });
        }
      } else if (sp.kind === 'run') {   // a bombing run: to an empty square min-max squares away, bombing the chess pieces below the way
        const under = [];
        for (let d = 1; d <= sp.max; d++) {
          const tx = x + dx * d, ty = y + dy * d;
          if (!inside(tx, ty)) break;
          const t = cells[at(tx, ty)];
          if (!t && d >= sp.min && under.length) out.push({ kind: 'run', to: at(tx, ty), hits: under.slice() });
          if (t && t.s === 'c') under.push(at(tx, ty));
        }
      }
    }
    return out;
  }
  // The Kaiju: stomps (any time), and atomic breath and tail swipe (when recharged)
  function bossStrikes(cells, u) {
    const T = TANKS[u.k], B = T.boss, big = u.big, [x, y] = xy(u.at), mine = foot(u.at, big), out = [];
    // stomp: 1 square any way; the pieces where it steps are crushed (marks: the squares it steps onto)
    for (const [dx, dy] of DIRS[T.stompDirs || 'all']) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx + big > N || ny + big > N) continue;
      const entered = foot(at(nx, ny), big).filter(c => !mine.includes(c));
      if (entered.some(c => cells[c] && (cells[c].s === 't' || (T.stompOnly && !T.stompOnly.includes(cells[c].t))))) continue;
      const crushed = entered.filter(c => cells[c] && cells[c].s === 'c');
      out.push({ kind: crushed.length ? 'stomp' : 'move', to: entered[0], anchor: at(nx, ny), marks: entered, hits: crushed.length ? crushed : undefined });
    }
    if (u.cd) return out;
    // atomic breath: along each of its rows and columns, both ways; the first pieces in the way are destroyed
    const rays = [];
    for (let k = 0; k < big; k++) {
      rays.push([x - 1, y + k, -1, 0], [x + big, y + k, 1, 0], [x + k, y - 1, 0, -1], [x + k, y + big, 0, 1]);
    }
    for (const [sx, sy, dx, dy] of rays) {
      const hits = [];
      for (let tx = sx, ty = sy, d = 0; inside(tx, ty) && d < B.breath.range; tx += dx, ty += dy, d++) {
        const t = cells[at(tx, ty)];
        if (t && t.s === 'c') { hits.push(at(tx, ty)); if (hits.length >= B.breath.pierce) break; }
      }
      if (hits.length) out.push({ kind: 'breath', to: hits[0], hits, ray: [sx, sy, dx, dy] });
    }
    // tail swipe: everything right next to it
    const ring = [];
    for (let ty = y - 1; ty <= y + big; ty++) for (let tx = x - 1; tx <= x + big; tx++) {
      if (!inside(tx, ty) || mine.includes(at(tx, ty))) continue;
      const t = cells[at(tx, ty)];
      if (t && t.s === 'c') ring.push(at(tx, ty));
    }
    if (ring.length) out.push({ kind: 'swipe', to: ring[0], hits: ring });
    return out;
  }
  // A double agent moves like its chess piece (a pawn marches down the board): its moves, and its captures
  function agentSteps(cells, from, u, terrain) {
    const [x, y] = xy(from), moves = [], caps = [];
    const blocked = i => terrain && ['water', 'rock', 'wire'].includes(terrain[i]);
    const add = (tx, ty) => {
      if (!inside(tx, ty) || blocked(at(tx, ty))) return false;
      const t = cells[at(tx, ty)];
      if (!t) { moves.push(at(tx, ty)); return true; }
      if (t.s === 'c') caps.push(at(tx, ty));
      return false;
    };
    const slide = dirs => dirs.forEach(([dx, dy]) => { for (let k = 1; k < N && add(x + dx * k, y + dy * k); k++); });
    switch (u.as) {
      case 'p':
        if (inside(x - 1, y) && !cells[at(x - 1, y)] && !blocked(at(x - 1, y))) moves.push(at(x - 1, y));
        for (const dy of [-1, 1]) if (inside(x - 1, y + dy) && cells[at(x - 1, y + dy)] && cells[at(x - 1, y + dy)].s === 'c') caps.push(at(x - 1, y + dy));
        break;
      case 'n': [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]].forEach(([dx, dy]) => add(x + dx, y + dy)); break;
      case 'b': slide(DIRS.diag); break;
      case 'r': slide(DIRS.orth); break;
      default: slide(DIRS.all);   // the queen
    }
    return { moves, caps };
  }
  // tank or aircraft: { side:'t', kind:'move'|'crush'|'fire'|'run'|'dive', from, to, hits:[squares] }
  function tankActions(st, from) {
    const c = st.cells, u = c[from], T = TANKS[u.k];
    if (T.big) return bossStrikes(c, u).map(sk => ({ side: 't', from: u.at, ...sk }));
    if (T.agent) return agentSteps(c, from, u, st.terrain).moves.map(to => ({ side: 't', kind: 'move', from, to })).concat(strikes(c, from, u, st.terrain).map(sk => ({ side: 't', from, ...sk })));
    const out = [], [x, y] = xy(from);
    for (const [dx, dy] of DIRS.all) {
      for (let d = 1; d <= T.move; d++) {
        const tx = x + dx * d, ty = y + dy * d;
        if (!inside(tx, ty)) break;
        const t = c[at(tx, ty)], g = T.fly ? '' : ground(st, at(tx, ty));
        if ((isMine(g) && !T.clear) || (g === 'wire' && !T.crush && !T.clear) || (g === 'rock' && !T.climb) || (isGas(g) && !T.gasproof)) break;   // mines, wire, rocks and gas block the way
        if (!T.fly && ((T.naval && g !== 'water') || (!T.naval && !T.amphib && g === 'water'))) break;   // ships stay at sea; soldiers can't swim
        if (!t) { out.push({ side: 't', kind: 'move', from, to: at(tx, ty) }); if (isMine(g) || g === 'wire') break; continue; }
        if (T.fly) continue;   // aircraft fly over whatever is in the way
        if (T.crush && t.s === 'c' && t.t === 'p') out.push({ side: 't', kind: 'crush', from, to: at(tx, ty), hits: [at(tx, ty)] });
        break;
      }
    }
    // through the tunnels: from one entrance to any other empty one
    if (T.tunnel && ground(st, from) === 'tunnel') for (let i = 0; i < N * N; i++) if (i !== from && !c[i] && ground(st, i) === 'tunnel') out.push({ side: 't', kind: 'move', from, to: i, tunnel: true });
    if (T.hole && ground(st, from) === 'hole') for (let i = 0; i < N * N; i++) if (i !== from && !c[i] && ground(st, i) === 'hole') out.push({ side: 't', kind: 'move', from, to: i, tunnel: true });
    // a repair drone fixes a damaged robot next to it
    if (T.special && T.special.kind === 'repair' && !u.cd) for (const [dx, dy] of DIRS.all) {
      const tx = x + dx, ty = y + dy, t = inside(tx, ty) && c[at(tx, ty)];
      if (t && t.s === 't' && !t.big && t.hp < TANKS[t.k].hp) out.push({ side: 't', kind: 'repair', from, to: at(tx, ty) });
    }
    // a spy turns a chess piece right next to it (not the king) into a double agent
    if (T.special && T.special.kind === 'turn' && !u.cd) { const r = T.special.range || 1; for (let tx = x - r; tx <= x + r; tx++) for (let ty = y - r; ty <= y + r; ty++) {
      const t = inside(tx, ty) && c[at(tx, ty)];
      if (t && t.s === 'c' && t.t !== 'k') out.push({ side: 't', kind: 'turn', from, to: at(tx, ty), hits: [at(tx, ty)] });
    } }
    for (const sk of strikes(c, from, u, st.terrain)) out.push({ side: 't', from, ...sk });
    // a transport plane drops a paratrooper onto an empty square right next to it
    if (T.special && T.special.kind === 'drop' && u.cargo > 0) for (const [dx, dy] of DIRS.all) {
      const tx = x + dx, ty = y + dy;
      const gg = ground(st, at(tx, ty)), lands = TANKS[T.special.unit].fly ? !gg || gg === 'water' || gg === 'sand' : !gg || gg === 'sand';
      if (inside(tx, ty) && !c[at(tx, ty)] && lands) out.push({ side: 't', kind: 'drop', from, to: at(tx, ty) });
    }
    // a jammer jams a chess piece up to `range` squares away
    if (T.special && T.special.kind === 'jam' && !u.cd) for (let i = 0; i < N * N; i++) {
      const t = c[i];
      if (!t || t.s !== 'c' || t.jam) continue;
      const [tx, ty] = xy(i);
      if (Math.max(Math.abs(tx - x), Math.abs(ty - y)) <= T.special.range) out.push({ side: 't', kind: 'jam', from, to: i });
    }
    // an engineer lays a mine on an empty square right next to it
    if (T.special && T.special.kind === 'lay' && !u.cd) for (const [dx, dy] of DIRS.all) {
      const tx = x + dx, ty = y + dy;
      if (inside(tx, ty) && !c[at(tx, ty)] && !ground(st, at(tx, ty)) && tx > 0) out.push({ side: 't', kind: 'lay', from, to: at(tx, ty) });
    }
    return out;
  }
  function actionsFrom(st, from) {
    const u = st.cells[from];
    if (!u || u.s !== st.turn || st.over) return [];
    if (u.big) from = u.at;
    const list = u.s === 'c' ? chessActions(st, from) : tankActions(st, from), H = hooksOf(st);
    return H.moves ? H.moves(st, from, u, list) : list;
  }
  function actions(st) {
    if (st.over) return [];
    const out = [];
    for (const [i] of unitsOf(st.cells, st.turn)) out.push(...actionsFrom(st, i));
    // every piece that could move is jammed (or choking in gas): the chess army has to skip its turn
    // (in somebody's own battle: any army that can't move)
    if (!out.length && st.turn === 'c' && (hooksOf(st).pass || st.cells.some((u, i) => u && u.s === 'c' && (u.jam || isGas(ground(st, i)))))) out.push({ side: 'c', kind: 'pass', from: -1, to: -1 });
    // (newer battles) a unit that can't move and has nothing to shoot at just waits
    if (!out.length && st.turn === 't' && hooksOf(st).act) { const i = st.cells.findIndex(u => u && u.s === 't'); if (i >= 0) out.push({ side: 't', kind: 'wait', from: i, to: i }); }
    return out;
  }

  // ---------- doing it ----------
  // Returns the new state and what happened: { destroyed: [{sq, unit}], damaged: [{sq, unit, dmg}], promoted }
  function apply(st, a) {
    const cells = st.cells.slice(), ev = { destroyed: [], damaged: [], promoted: false };
    const mover = a.from >= 0 ? { ...cells[a.from] } : null;
    let terrain = st.terrain;
    const dig = (i, g) => { if (terrain === st.terrain) terrain = terrain ? terrain.slice() : new Array(N * N).fill(''); terrain[i] = g; };   // (the ground changes)
    // armor from the campaign's shop: the piece survives this hit, and the armor is gone
    const armor = h => { const u = cells[h]; if (!u || !u.sh || u.s !== 'c') return false; const v = { ...u }; if (!--v.sh) delete v.sh; cells[h] = v; (ev.blocked = ev.blocked || []).push(h); return true; };
    const H = hooksOf(st), X = H.act || H.after ? { st, a, cells, ev, mover, dig, get terrain() { return terrain; }, x: st.x } : null;
    if (X && H.act && H.act(X)) { /* a newer battle's own move: battles2.js did it all */ } else if (a.side === 'c') {
      if (mover && (a.kind === 'move' || a.kind === 'castle' || a.kind === 'enpassant')) mover.moved = true;   // (for castling)
      if (a.kind === 'pass') { /* every piece is jammed */ } else
      if (a.kind === 'castle') {   // the king moves 2 squares toward the rook, and the rook jumps over to the king's other side
        cells[a.to] = mover; cells[a.from] = null;
        cells[a.rookTo] = { ...cells[a.rookFrom], moved: true }; cells[a.rookFrom] = null;
        ev.castled = true;
      } else if (a.kind === 'enpassant') {   // the pawn steps into the square the unit went through, and hits it
        const sq = a.hits[0], orig = cells[sq], tank = { ...orig };
        tank.hp -= HIT.p;
        if (tank.hp <= 0) { ev.destroyed.push({ sq, unit: orig }); for (const i of footOf(orig, sq)) cells[i] = null; }
        else { ev.damaged.push({ sq, unit: tank, dmg: HIT.p }); for (const i of footOf(orig, sq)) cells[i] = tank; }
        cells[a.to] = mover; cells[a.from] = null; ev.enpassant = true;
      } else
      if (a.kind === 'attack') {
        const orig = cells[a.to], tank = { ...orig }, all = footOf(orig, a.to);
        const dmg = terrain && (terrain[a.to] === 'trench' || terrain[a.to] === 'rock') ? Math.max(1, HIT[mover.t] - 1) : HIT[mover.t];   // a unit in a trench or up on a rock takes 1 less
        tank.hp -= dmg;
        if (tank.hp <= 0) {
          ev.destroyed.push({ sq: a.to, unit: orig });
          for (const c of all) cells[c] = null;
          if (terrain && (terrain[a.to] === 'rock' || terrain[a.to] === 'water')) cells[a.from] = mover;   // (it can't climb up the rock or go into the water, so it stays where it was)
          else { mover.moved = true; cells[a.to] = mover; cells[a.from] = null; }
        } else {
          ev.damaged.push({ sq: a.to, unit: tank, dmg });
          for (const c of all) cells[c] = tank;
          const T = TANKS[tank.k];
          if (T.rage && tank.hp <= T.hp * T.rage && orig.hp > T.hp * T.rage) ev.rage = true;   // it just got angry
        }
      } else {
        cells[a.to] = mover; cells[a.from] = null;
        const g = terrain ? terrain[a.to] : '';
        if (isMine(g) && mover.sh) { delete mover.sh; (ev.blocked = ev.blocked || []).push(a.to); dig(a.to, ''); }
        else if (isMine(g)) { ev.mine = { sq: a.to, unit: mover, hidden: g === 'mine' }; cells[a.to] = null; dig(a.to, ''); }   // boom: the piece and the mine are both gone
        if (g === 'wire') { ev.cut = true; dig(a.to, ''); }   // a pawn cuts the wire
      }
      const [tx] = xy(a.to);
      if (a.kind !== 'pass' && mover.t === 'p' && cells[a.to] === mover && tx === N - 1) { mover.t = a.promo || 'q'; ev.promoted = mover.t; }
      // gas clouds thin out
      if (terrain && terrain.some(isGas)) for (let i = 0; i < N * N; i++) if (isGas(terrain[i])) dig(i, terrain[i] === 'gas2' ? 'gas1' : '');
      // jammed pieces get their radios back after sitting out a turn
      for (let i = 0; i < N * N; i++) if (cells[i] && cells[i].s === 'c' && cells[i].jam) cells[i] = { ...cells[i], jam: cells[i].jam - 1 };
    } else {
      if (a.kind === 'fire') {
        const infect = TANKS[mover.k].infect;
        for (const h of a.hits) {
          if (armor(h)) continue;
          ev.destroyed.push({ sq: h, unit: cells[h] });
          const was = cells[h]; cells[h] = null;
          if (infect && was.t !== 'k') {   // the piece turns into a grub
            let id = 0; for (const v of cells) if (v && v.id >= id) id = v.id + 1;
            cells[h] = { s: 't', k: infect, hp: TANKS[infect].hp, cd: 1, id }; (ev.infected = ev.infected || []).push(h);
          }
        }
        cells[a.from] = mover;   // (its own copy, which starts reloading below)
      } else if (a.kind === 'run') {   // the bomber flies on, and the pieces it passed over are bombed
        for (const h of a.hits) { if (armor(h)) continue; ev.destroyed.push({ sq: h, unit: cells[h] }); cells[h] = null; }
        cells[a.to] = mover; cells[a.from] = null;
      } else if (TANKS[mover.k].big) {   // the Kaiju: stomps (moving), or breathes / swipes (staying where it is)
        for (const h of a.hits || []) { if (a.anchor === undefined && armor(h)) continue; ev.destroyed.push({ sq: h, unit: cells[h] }); cells[h] = null; }
        if (a.anchor !== undefined) { for (const c of foot(mover.at, mover.big)) cells[c] = null; mover.at = a.anchor; }
        for (const c of foot(mover.at, mover.big)) cells[c] = mover;
      } else if (a.kind === 'dive') {   // the drone and its target (and with a big blast, the pieces next to it) are all gone
        for (const h of a.hits) { if (armor(h)) continue; ev.destroyed.push({ sq: h, unit: cells[h] }); cells[h] = null; }
        ev.lost = [{ sq: a.from, unit: cells[a.from] }]; cells[a.from] = null;
      } else if (a.kind === 'drop') {   // a paratrooper jumps out and lands next to the plane
        const sp = TANKS[mover.k].special;
        mover.cargo--; cells[a.from] = mover;
        let id = 0; for (const v of cells) if (v && v.id >= id) id = v.id + 1;
        cells[a.to] = { s: 't', k: sp.unit, hp: TANKS[sp.unit].hp, cd: 1, id };
        ev.dropped = a.to;
      } else if (a.kind === 'gas') {   // a gas shell: a cloud that lasts 2 chess turns
        cells[a.from] = mover; for (const i of a.cloud) dig(i, 'gas2'); ev.gassed = a.cloud;
      } else if (a.kind === 'avalanche') {   // the snow sweeps the pieces away
        for (const h of a.hits) { if (armor(h)) continue; ev.destroyed.push({ sq: h, unit: cells[h] }); cells[h] = null; }
        mover.charges--; cells[a.from] = mover;
      } else if (a.kind === 'repair') {   // the repair drone fixes 1 damage
        cells[a.from] = mover; cells[a.to] = { ...cells[a.to], hp: cells[a.to].hp + 1 }; ev.repaired = a.to;
      } else if (a.kind === 'turn') {   // the spy turns a chess piece: it's a double agent now
        const was = cells[a.to];
        let id = 0; for (const v of cells) if (v && v.id >= id) id = v.id + 1;
        cells[a.from] = mover; cells[a.to] = { s: 't', k: 'agent', as: was.t, hp: 1, cd: 1, id };
        ev.turned = { sq: a.to, unit: was };
      } else if (a.kind === 'jam') {   // the jammer jams a chess piece's radio
        cells[a.from] = mover; cells[a.to] = { ...cells[a.to], jam: 1 }; ev.jammed = a.to;
      } else if (a.kind === 'lay') {   // an engineer lays a mine
        dig(a.to, 'mine'); cells[a.from] = mover; mover.cd = TANKS[mover.k].special.reload;
      } else {
        if (a.kind === 'crush' || a.kind === 'capture') ev.destroyed.push({ sq: a.to, unit: cells[a.to] });
        cells[a.to] = mover; cells[a.from] = null;
        const g = terrain && !TANKS[mover.k].fly ? terrain[a.to] : '';
        if (isMine(g) || g === 'wire') { ev.cleared = g === 'wire' ? 'wire' : 'mine'; dig(a.to, ''); }   // the bulldozer clears a mine, a tank crushes the wire
      }
      // reloading: the tank that fired starts its wait; every other tank gets one turn closer to firing again
      const fired = a.kind === 'fire' || a.kind === 'run' || a.kind === 'breath' || a.kind === 'swipe' || a.kind === 'jam' || a.kind === 'gas' || a.kind === 'avalanche' || a.kind === 'turn' || a.kind === 'repair', copies = new Map();
      for (let i = 0; i < N * N; i++) {
        const u = cells[i];
        if (!u || u.s !== 't') continue;
        if (u === mover && fired) { const B = TANKS[u.k].boss; mover.cd = B ? B[a.kind].reload : a.kind === 'turn' ? TANKS[u.k].special.reload : TANKS[u.k].reload; continue; }
        if (u === mover && a.kind === 'lay') continue;
        if (u.cd) { if (!copies.has(u)) copies.set(u, { ...u, cd: u.cd - 1 }); cells[i] = copies.get(u); }
      }
    }
    // the chess army spots any mine right next to one of its pieces
    if (terrain && terrain.includes('mine')) for (let i = 0; i < N * N; i++) {
      if (terrain[i] !== 'mine') continue;
      const [mx, my] = xy(i);
      for (const [dx, dy] of DIRS.all) {
        const tx = mx + dx, ty = my + dy;
        if (inside(tx, ty) && cells[at(tx, ty)] && cells[at(tx, ty)].s === 'c') { dig(i, 'smine'); (ev.spotted = ev.spotted || []).push(i); break; }
      }
    }
    const hit = ev.destroyed.length || ev.damaged.length || ev.mine || ev.blocked;
    let turn = st.turn === 'c' ? 't' : 'c', bonus = false, rest = false;
    if (a.side === 't' && !st.bonus) {
      const m = unitsOf(cells, 't').find(([, u]) => u.id === mover.id), T = TANKS[mover.k];   // (the enemy always has a mover)
      const angry = m && T.rage && m[1].hp <= T.hp * T.rage;
      if (angry && T.rageTwice) { turn = 't'; bonus = true; }   // enraged: it acts again right away
      else if (m && T.slow && !angry) rest = true;               // a slow giant: it rests while the chess army moves twice
    }
    if (a.side === 'c' && st.rest) {   // the Kaiju was resting, so the chess army moves again
      const k = unitsOf(cells, 't').find(([, u]) => TANKS[u.k].slow);
      if (k && !(TANKS[k[1].k].rage && k[1].hp <= TANKS[k[1].k].hp * TANKS[k[1].k].rage)) { turn = 'c'; ev.again = true; }
    }
    // en passant: an enemy unit that just moved 2 or more squares straight down the board (toward the chess army)
    let ep;
    if (a.side === 't' && a.kind === 'move' && !a.tunnel && !mover.big) {
      const [fx, fy] = xy(a.from), [tx, ty] = xy(a.to);
      if (fy === ty && fx - tx >= 2 && tx + 1 < N) ep = { sq: at(tx + 1, ty), target: a.to };
    }
    const next = { cells, turn, bonus, rest: rest || undefined, again: ev.again || undefined, ep, terrain, ply: st.ply + 1, quiet: hit ? 0 : (st.quiet || 0) + 1, over: null, army: st.army || 'tanks' };
    if (st.kit) { next.kit = st.kit; if (a.side === 'c' && st.kit.skip) { next.turn = 'c'; next.kit = { ...st.kit, skip: 0 }; } }   // (the campaign: what's left of the helpers, and a frozen enemy)
    if (X) { next.x = X.x; if (H.after) { H.after(X, next); next.terrain = terrain; } }   // (what happens by itself: the train rolls, the black hole pulls…)
    next.over = result(next);
    return { st: next, ev };
  }
  // how much of each army is left, in % (chess pieces by their value; tanks by their armor)
  const START_C = 8 * 1 + 2 * 3 + 2 * 3 + 2 * 5 + 9;
  function strength(st) {
    let c = 0, t = 0, tMax = 0;
    const PTS = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
    const A = armyOf(st), cargoHp = k => TANKS[k].special && TANKS[k].special.cargo ? TANKS[k].special.cargo * TANKS[TANKS[k].special.unit].hp : 0;
    for (const [k] of A.place || A.rows.map(k => [k])) tMax += TANKS[k].hp + cargoHp(k);
    for (const [, u] of unitsOf(st.cells)) { if (u.s === 'c') c += PTS[u.t] || 0; else t += u.hp + (u.cargo ? u.cargo * TANKS[TANKS[u.k].special.unit].hp : 0); }
    return { c: Math.min(100, Math.round(c / START_C * 100)), t: Math.min(100, Math.round(t / tMax * 100)) };
  }
  function result(st) {
    let king = false, tanks = 0, army = 0;
    const own = hooksOf(st).over && hooksOf(st).over(st);   // (a newer battle's own way to win)
    if (own) return own.on ? null : own;   // ({ on: true }: go on, and leave out the usual ways to win below)
    for (const [, u] of unitsOf(st.cells)) { if (u.s === 't') tanks++; else if (u.t === 'k') king = true; else army++; }
    if (!tanks) return { winner: 'c', why: armyOf(st).allGone };
    if (armyOf(st).core && !unitsOf(st.cells, 't').some(([, u]) => u.k === armyOf(st).core)) return { winner: 'c', why: 'The AI Core is destroyed: every robot shuts down!' };
    if (!king) return { winner: 't', why: 'The king was destroyed' };
    if (!army) return { winner: 't', why: 'The king was left all alone and surrendered' };
    if (st.ply >= MAX_PLIES || st.quiet >= QUIET_PLIES) {
      // ceasefire: the army with more of its strength left wins
      const sc = strength(st), why = st.quiet >= QUIET_PLIES ? 'Ceasefire after 30 turns without a hit' : 'Ceasefire: the battle went on too long';
      const more = `${why}. Chess army: ${sc.c}% left, ${armyOf(st).name}: ${sc.t}% left.`;
      return sc.c === sc.t ? { winner: 'draw', why: more } : { winner: sc.c > sc.t ? 'c' : 't', why: more, ceasefire: true };
    }
    if (!actions({ ...st, over: null }).length) return { winner: st.turn === 'c' ? 't' : 'c', why: (st.turn === 'c' ? 'The chess army' : armyOf(st).army) + ' can\'t move' };
    return null;
  }

  // The squares a loaded tank or aircraft can hit right now (empty squares too): the red danger zones
  function danger(st) {
    const out = new Set(), c = st.cells;
    for (const [, u] of unitsOf(c, 't')) if (u.big) for (const sk of bossStrikes(c, u)) {
      // the Kaiju: everything next to it (stomp, swipe), and its breath's rays up to the pieces they'd hit
      for (const m of sk.marks || []) out.add(m);
      if (sk.kind === 'swipe') sk.hits.forEach(h => out.add(h));
    }
    for (const [, u] of unitsOf(c, 't')) if (u.big && !u.cd) {
      const [x, y] = xy(u.at);
      for (let k = 0; k < u.big; k++) for (const [sx, sy, dx, dy] of [[x - 1, y + k, -1, 0], [x + u.big, y + k, 1, 0], [x + k, y - 1, 0, -1], [x + k, y + u.big, 0, 1]]) {
        const B = TANKS[u.k].boss.breath;
        let n = 0;
        for (let tx = sx, ty = sy, d = 0; inside(tx, ty) && n < B.pierce && d < B.range; tx += dx, ty += dy, d++) { out.add(at(tx, ty)); if (c[at(tx, ty)]) n++; }
      }
    }
    for (const [i, u] of unitsOf(c, 't')) {
      if (TANKS[u.k].agent) for (const sk of strikes(c, i, u, st.terrain)) out.add(sk.to);
      if (TANKS[u.k].special && TANKS[u.k].special.kind === 'turn' && !u.cd) { const [x, y] = xy(i), r = TANKS[u.k].special.range || 1; for (let tx = x - r; tx <= x + r; tx++) for (let ty = y - r; ty <= y + r; ty++) if (inside(tx, ty) && (tx !== x || ty !== y)) out.add(at(tx, ty)); }
    }
    c.forEach((u, i) => {
      if (!u || u.s !== 't' || u.cd || u.big || TANKS[u.k].agent) return;
      const T = TANKS[u.k], [x, y] = xy(i);
      if (T.gun && T.gun.spotted) { for (const sq of spotted(c)) out.add(sq); return; }
      if (T.gun) for (const [dx, dy] of DIRS[T.gun.dirs]) {
        let pierced = 0;
        for (let d = 1; d <= T.gun.range; d++) {
          const tx = x + dx * d, ty = y + dy * d;
          if (!inside(tx, ty)) break;
          if (T.gun.indirect) { if (d >= (T.gun.min || 1)) out.add(at(tx, ty)); continue; }
          const t = c[at(tx, ty)];
          if (t && t.s === 't') break;
          if (ground(st, at(tx, ty)) === 'rock') break;
          if (ground(st, at(tx, ty)) === 'trench') { if (t) break; continue; }
          out.add(at(tx, ty));
          if (t && ++pierced >= (T.gun.pierce || 1)) break;
        }
      }
      if (T.special && T.special.kind === 'avalanche' && u.charges > 0 && ground(st, i) === 'rock') for (let d = 1; d <= T.special.range && x - d >= 0; d++) out.add(at(x - d, y));
      if (T.special && T.special.dirs) for (const [dx, dy] of DIRS[T.special.dirs]) {
        const reach = T.special.kind === 'dive' ? T.special.range : T.special.max - 1;
        for (let d = 1; d <= reach; d++) { const tx = x + dx * d, ty = y + dy * d; if (inside(tx, ty)) out.add(at(tx, ty)); }
      }
    });
    if (hooksOf(st).danger) hooksOf(st).danger(st, out);
    return out;
  }

  // The other way around, for whoever commands the enemy army: every square a chess piece can hit on its next move
  function chessDanger(st) {
    const out = new Set(), s = { ...st, turn: 't', over: null };   // (turn 't' leaves castling and en passant out)
    for (const [i, u] of unitsOf(st.cells, 'c')) {
      if (u.jam || isGas(ground(st, i))) continue;
      const [x, y] = xy(i);
      if (u.t === 'p') { for (const dy of [-1, 1]) if (inside(x + 1, y + dy)) out.add(at(x + 1, y + dy)); }
      else for (const a of hooksOf(st).moves ? hooksOf(st).moves(s, i, u, chessActions(s, i)) : chessActions(s, i)) out.add(a.to);
    }
    return out;
  }

  // ---------- the computer player ----------
  const VALUE = { p: 100, n: 310, b: 330, r: 500, q: 900, k: 0 };
  const tankValue = u => 160 + 170 * u.hp;
  const MINE_VALUE = 30;   // ✏️ EDIT: how much the computer engineers like having a mine on the board
  // Score from the chess army's side (bigger = better for chess)
  function evaluate(st) {
    if (st.over) return st.over.winner === 'c' ? 1e6 - st.ply : st.over.winner === 't' ? -1e6 + st.ply : 0;
    let s = 0, kingSq = -1, army = 0;
    const c = st.cells, tanks = [], H = hooksOf(st);
    for (const [i, u] of unitsOf(c)) {
      if (u.s === 'c') {
        s += VALUE[u.t];
        if (u.t === 'k') kingSq = i; else army++;
      } else {
        tanks.push(i);
        s -= u.k === 'agent' ? 120 + VALUE[u.as] : tankValue(u) + (u.cargo || 0) * 300 + (TANKS[u.k].core ? 700 : 0);   // (the AI Core: destroy it and you win)   // (paratroopers still aboard a plane; a double agent is worth its piece)
        if (u.cd) s += 25 * u.cd;   // a reloading tank is less of a danger
      }
    }
    const dist = (a, b) => Math.max(Math.abs(a % N - b % N), Math.abs(Math.floor(a / N) - Math.floor(b / N)));
    if (st.terrain) for (let i = 0; i < N * N; i++) {
      if (isMine(st.terrain[i])) s -= MINE_VALUE;
      if (isGas(st.terrain[i]) && c[i] && c[i].s === 'c') s -= 45;   // a piece choking in gas can't do anything
    }
    // both armies push forward (bolder the longer nothing happens); tanks hunt the king harder as the chess army shrinks
    const q = st.quiet || 0;
    for (const [i, u] of unitsOf(c)) {
      if (u.s === 'c') { if (u.t !== 'k') s += (i % N) * ((u.t === 'p' ? 12 : 6) + q * 1.5); }
      else s += (i % N) * (16 + q * 2.5);
    }
    if (kingSq >= 0) { const w = 3 + (15 - army) * 0.9; for (const t of tanks) s += dist(t, kingSq) * w; }
    // what's in danger: chess pieces in the line of fire of a loaded tank, and tanks a chess piece can hit
    const threats = [];   // value of each shot a loaded tank could take now
    let kingShot = false;
    for (const [i, u] of unitsOf(c, 't')) {
      if (u.cd && !u.big) continue;
      for (const sk of H.strikes ? H.strikes(st, i, u, strikes(c, i, u, st.terrain)) : strikes(c, i, u, st.terrain)) {
        if (!sk.hits) continue;
        let v = 0;
        for (const h of sk.hits) { if (c[h].t === 'k') kingShot = true; v += VALUE[c[h].t]; }
        if (sk.kind === 'dive') v -= tankValue(u);   // (a drone that dives is gone too)
        threats.push(v);
      }
    }
    threats.sort((p, q) => q - p);
    if (st.turn === 't') {
      if (kingShot) return -1e6 + st.ply + 1;   // the tanks shoot the king next
      s -= (threats[0] || 0) * 0.85;
    } else {
      let gain = 0;
      for (let i = 0; i < N * N; i++) {
        const u = c[i];
        if (!u || u.s !== 'c') continue;
        for (const a of H.moves ? H.moves(st, i, u, chessActions(st, i)) : chessActions(st, i)) {
          if (a.kind !== 'attack' && !a.dmg) continue;
          const t = c[a.to], dmg = a.dmg || HIT[u.t], v = 170 * Math.min(dmg, t.hp) + (t.hp <= dmg ? 160 : 0);
          if (v > gain) gain = v;
        }
      }
      // the chess army can save one piece (or hit back), but not everything that's in danger
      if (H.push) s -= (threats[0] || 0) * H.push;   // (newer battles: a threat always counts for something, so the computer goes for it)
      if (kingShot) s -= 700;
      s -= (kingShot ? (threats[0] || 0) : (threats[1] || 0)) * 0.45;
      s += gain * 0.5;
    }
    return H.score ? s + H.score(st) : s;
  }
  // a quick guess at which actions are good, so the search looks at them first
  function order(st, list) {
    const c = st.cells;
    const H = hooksOf(st);
    const score = a => {
      if (H.order) { const v = H.order(st, a); if (v !== undefined) return v; }
      if (a.side === 't') { if (a.kind === 'repair') return 20; if (a.kind === 'turn') return 200 + VALUE[c[a.to].t]; if (a.kind === 'lay' || a.kind === 'jam' || a.kind === 'gas') return 5; if (a.kind === 'drop') return 40; if (a.hits) return a.hits.reduce((s, h) => s + (c[h].t === 'k' ? 1e5 : VALUE[c[h].t]), 0); return 0; }
      if (a.kind === 'attack') return 1000 + HIT[c[a.from].t] * 100 - VALUE[c[a.from].t] / 10;
      if (a.kind === 'enpassant') return 1000 + HIT.p * 100;
      if (a.promo) return a.promo === 'q' ? 900 : 50;
      if (a.kind === 'castle') return 60;
      return 0;
    };
    return list.map(a => [score(a), a]).sort((p, q) => q[0] - p[0]).map(p => p[1]);
  }
  function negamax(st, depth, alpha, beta, budget) {
    const sign = st.turn === 'c' ? 1 : -1;
    if (depth === 0 || st.over || budget.n <= 0) return sign * evaluate(st);
    budget.n--;
    let best = -Infinity;
    for (const a of order(st, actions(st))) {
      const child = apply(st, a).st;
      const v = child.turn === st.turn ? negamax(child, depth - 1, alpha, beta, budget) : -negamax(child, depth - 1, -beta, -alpha, budget);
      if (v > best) best = v;
      if (v > alpha) alpha = v;
      if (alpha >= beta) break;
    }
    return best === -Infinity ? sign * evaluate(st) : best;
  }
  // ✏️ EDIT: how far ahead each level looks, and how much it plays by feel (random wobble)
  const LEVELS = { easy: { depth: 1, wobble: 140 }, medium: { depth: 2, wobble: 30 }, hard: { depth: 3, wobble: 0 } };
  function bestAction(st, level, rnd) {
    rnd = rnd || Math.random;
    // the computer's chess army doesn't know where the hidden mines are either (its moves are the same either way)
    if (st.turn === 'c' && st.terrain && st.terrain.includes('mine')) return bestAction({ ...st, terrain: st.terrain.map(g => g === 'mine' ? '' : g) }, level, rnd);
    const L = LEVELS[level] || LEVELS.medium;
    const list = order(st, actions(st));
    if (!list.length) return null;
    const budget = { n: 60000 };
    let best = null, bestV = -Infinity, alpha = -Infinity;
    for (const a of list) {
      const child = apply(st, a).st;
      const v = (child.turn === st.turn ? negamax(child, L.depth - 1, alpha - L.wobble, Infinity, budget) : -negamax(child, L.depth - 1, -Infinity, -alpha + L.wobble, budget)) + (L.wobble ? (rnd() - 0.5) * L.wobble : rnd() * 0.01);
      if (v > bestV) { bestV = v; best = a; }
      if (v > alpha) alpha = v;
    }
    return best;
  }

  const API = { ground, isMine, isGas, spotted, strength, foot, footOf, unitsOf, N, at, xy, TANKS, TANK_ROWS, ARMIES, armyOf, HIT, PIECE, MAX_PLIES, start, actions, actionsFrom, gunTargets, strikes, danger, chessDanger, apply, result, evaluate, bestAction, LEVELS, VALUE, DIRS };
  root.CVT = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
