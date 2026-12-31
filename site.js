// Shared by every page: the lists of all pages and games, quick-jump search (Ctrl+K or /), offline support, and the app shell when the site is installed
// as an app (a home button on every page, recently opened apps, calm mode and an offline notice). Settings come from the home screen's ⚙️ Customize.
(function () {
  'use strict';
  // ---------- The lists ----------
  // To add a page: one line in PAGES, and for a game also one line in GAMES. Everything else finds it there: the home page, Games, the search, the app
  // home screen, trophies, "Play next" and offline support (sw.js reads this file too). Then run "node ship.js": it checks if anything is missing.

  // ✏️ EDIT: every page: [emoji, name, address, search words, kind ('app' or 'game'; 'home' = not an app), icon color, a line about it]
  // Its icon is icons/NAME.svg and its picture is previews/NAME.webp, where NAME is the last part of the address.
  const PAGES = [
    ['🏠', 'Home', '', 'start main about projects', 'home', '#1557ff', 'Back to the start'],
    ['🎵', 'Music Player', 'music-player/', 'songs audio play skins stickers equalizer eq lyrics karaoke dj mix deck scratch playlist albums rain waves noise sleep calm focus visualizer bpm', 'app', '#f2356f', 'Your songs, their words, rain sounds and a DJ table'],
    ['📊', 'Dashboard', 'dashboard/', 'clock weather todo to-do list tasks homework notes timer pomodoro focus countdown calendar ics events planner day plan timetable school schedule habits streak goals journal diary mood reminder start page kanban task board', 'app', '#1557ff', 'Your start page: calendar, to-dos, day plan, timetable and habits'],
    ['📚', 'Study Buddy', 'study/', 'study learn flashcards quiz notes plan planner practice test mind map listen anki print brain dump tower duel homework revise revision school test exam math maths history science geography practice research wikipedia sources textbook textbooks openstax essay notes pdf word powerpoint summary', 'app', '#0f9f94', 'Type any topic: notes, flashcards, a quiz and more'],
    ['🌐', 'Browser', 'browser/', 'web browser internet proxy surf tabs bookmarks history search websites sites tab groups pinned reader find in page', 'app', '#16a7c9', 'Browse with tab groups, a reader and saved tabs'],
    ['🔎', 'Seek', 'search/', 'search engine find look up web results images pictures videos news google duckduckgo bing define calculator unit converter time zones world clock timer stopwatch graph plot equation solver dice coin color picker days until countdown moon morse roman numerals binary random password', 'app', '#1577f2', 'Search the web, and get sums, units, times and graphs at once'],
    ['☢️', 'Nuke Sim', 'nuke-sim/', 'nuclear war simulation missile icbm nuke bomb blast map world fallout nukemap simulator nuclear winter history hiroshima treaties warheads cuban missile crisis petrov peace', 'app', '#2b2f3d', 'Why a nuclear war must never happen, on a world map'],
    ['🛰️', 'World Watch', 'world-watch/', 'map globe news war conflicts earthquakes space live tv countries flags capitals history timeline quiz geography clocks time zones distance size', 'app', '#0b6f78', 'A globe to turn: today, countries, history, quizzes'],
    ['🛡️', 'Tank Armor Sim', 'armor-sim/', 'tank shell armor penetration ricochet bounce heat sim sandbox physics particles slow motion replay experiments course quiz challenges cut open weak spot map charts vehicle builder destruction turret rocket missile rpg motor tail fins projectile maker workshop make your own shell custom aim-9 sidewinder amraam air-to-air fighter jet volley burst formulas ballistic limit plutonium dart cannonball musket pykrete tiger panther maus t-34 sherman kv-1 churchill pershing leopard abrams t-90 bmp merkava armata t-14 bob semple', 'app', '#5a6682', 'Fire at armor in slow motion and see why it bounces'],
    ['🎮', 'Games Arcade', 'games/', 'all games play', 'app', '#ff3d5e', 'All the games in one place'],
    ['🏅', 'Trophies', 'games/trophies/', 'achievements goals streak stats scores best progress', 'app', '#2a3568', 'Your trophies, daily goals and best scores'],
    ['🧩', 'Block Pop', 'games/block-pop/', 'puzzle blocks lines combo adventure levels gems ice daily puzzle duel two players zen falling', 'game', '#2a3568', 'Fit the blocks, pop the lines, 80 levels'],
    ['🪐', 'Merge Drop', 'games/merge-drop/', 'planets merge puzzle fruit balls levels worlds daily duel emoji animals robots gems friend', 'game', '#3a37b8', 'Drop, merge, 48 levels and duels'],
    ['🔤', 'Word Hunt', 'games/word-hunt/', 'word words daily guess crossword mini cross ladder search letters spelling four two words friend past days', 'game', '#0f8f6b', 'Six word games, new every day'],
    ['🌙', 'Night Swarm', 'games/night-swarm/', 'survive action survivor heroes weapons evolve bosses endless 2 players monsters bats shop maps', 'game', '#232a6e', 'Walk, dodge and grow stronger until the sun comes up'],
    ['🎈', 'Sky Hop', 'games/sky-hop/', 'tap fly arcade hop gaps levels worlds map boss wind water space ghost daily two players level maker', 'game', '#58bdf8', 'One thumb, six worlds, 48 levels'],
    ['🐍', 'Snake', 'games/snake/', 'classic arcade arena bosses puzzles two players maze portals level builder snakes', 'game', '#17794a', '18 ways to play: arenas, bosses, puzzles'],
    ['🔢', '2048', 'games/2048/', 'tiles numbers puzzle merge levels daily race robot computer honeycomb hexagon powers replay', 'game', '#f0a500', 'Slide, merge, 48 levels, a daily board'],
    ['⚡', 'Reaction Lab', 'games/reaction-lab/', 'reaction time test reflex sound choice go no go aim trainer clicks per second cps number memory digit span picture memory chimp order n back two back stroop color words mental rotation odd one out change blindness tracking sense of time brain training exercises levels daily check streak duel two players experiment', 'game', '#ff6a1a', '16 short tests for head and hands, a 60-second check and a duel'],
    ['♟️', 'Chess', 'games/chess/', 'board strategy analysis puzzle puzzles checkmate mate pgn fen learn lessons coach rating elo opponents opening openings rush friend link online clock blitz bullet 960 crazyhouse atomic king of the hill three check fog antichess variants', 'game', '#1f9d5f', 'Computer or a friend by link, lessons, 748 puzzles'],
    ['⚔️', 'Modified Chess', 'games/modified-chess/', 'campaign missions story daily battle of the day build your own battle maker editor chess vs tanks aircraft planes helicopter drones bomber kaiju monster boss artillery howitzer sniper mortar night raid special forces dark engineers mines minefield trenches barbed wire flamethrower ww1 drones swarm jammer electronic warfare paratroopers airborne parachute mountains alpine avalanche snow rocks gas hazmat cbrn chemical navy ships battleship submarine carrier beach landing marines air defense missiles radar helicopters guerrillas jungle tunnels ambush spies double agents swarm bugs aliens infection robots ai core laser ufo saucer tripod castling castle en passant promotion check war army battle strategy shoot military modes train rails zero gravity asteroids black hole time machine travel laser mirrors mechs walking fortress boss ambush convoy trucks', 'game', '#9a2743', 'Chess in 27 battle modes: tanks, a Kaiju, a black hole, laser mirrors, mechs you can steal and more'],
    ['🏰', 'Hold the Road', 'games/hold-the-road/', 'tower defense defence towers tank tanks army maze boss map maker level editor strategy chess base', 'game', '#2f7d32', 'Build towers, stop the giants'],
    ['🚗', 'Rattle Rally', 'games/rattle-rally/', 'car cars driving drive race racing physics hill climb hills jumps loops tank bike bathtub sofa build a car track editor level editor endless road fuel garage upgrades ghost daily', 'game', '#1c6fb8', 'Drive over hills and loops, build a car, draw your own tracks'],
    ['🧪', 'Crumbs', 'games/crumbs/', 'falling sand sandbox powder pixel physics chemistry lava water fire tnt volcano acid electricity wires experiment explosion world builder', 'game', '#6a34a3', 'Mix 89 materials and see what happens'],
    ['🪖', 'Orefront', 'games/orefront/', 'strategy rts real time tanks base building army robots campaign missions war map editor survival', 'game', '#257a45', 'Dig ore, build tanks, take the map'],
    ['🏃', 'Plug Dash', 'games/plug-dash/', 'platform platformer jump run dash robot parkour level editor maker build your own levels daily ghost', 'game', '#1f9d6b', 'Run, jump and dash. Then build your own levels'],
    ['🏙', 'Blockford', 'games/blockford/', 'city builder town mayor build roads houses traffic trains simulator blocks 3d', 'game', '#16a085', 'Build a city that lives'],
    ['🤖', 'Bot Burst', 'games/bot-burst/', '3d arena robots shooter first person fps aim shoot waves boss upgrades grapple hook slide dash parkour time trial ghost target practice missions', 'game', '#5a50ea', 'Burst robots into blocks in a 3D arena'],
    ['🏭', 'Beltyard', 'games/beltyard/', 'factory builder conveyor belt belts machines automation mine drill smelter gears robots drones rocket tank logistics puzzle engineer build', 'game', '#4a6fd0', 'Build belts and machines and grow a huge factory'],
    ['🚩', 'Flaglands', 'games/flaglands/', 'strategy war turn based hexagon hex tanks planes ships conquer map general campaign map maker two players', 'game', '#23a06f', 'Take the map, city by city'],
    ['✈', 'Blockwing', 'games/blockwing/', 'flight simulator plane planes jet fighter air battle dogfight aircraft helicopter drone spitfire f-16 landing carrier fly 3d two players split screen', 'game', '#3a8ee6', 'Fly 18 real aircraft in 3D: missions, races, landings'],
    ['🚀', 'Rocket Yard', 'rocket-yard/', 'rocket space orbit moon planet launch build simulator physics satellite station rover docking landing science spaceship', 'game', '#2f62d9', 'Build a rocket, fly it to the moon and beyond'],
    ['🃏', 'Card Corner', 'games/card-corner/', 'cards card games solitaire patience klondike spider freecell pyramid tripeaks golf yukon hearts crazy wild eights war battle memory pairs twenty-one 21 deck daily deal', 'game', '#1d7a56', 'Solitaire and friends: twelve card games'],
    ['🏆', 'Wobble Cup', 'games/wobble-cup/', 'sports two players 2 player soccer football basketball volleyball ice hockey tennis sumo tug of war dodgeball golf penalty race random funny wobbly ragdoll friends party tournament career hats one button', 'game', '#ff6d24', '15 silly sports for two, one key each'],
    ['🧠', 'Puzzle Pad', 'games/puzzle-pad/', 'sudoku mini sudoku killer sudoku cages mines minesweeper nonogram hidden picture logic lamps light up binary takuzu suns moons bridges hashi pipes pour water sort color tubes slide puzzle 15 puzzle daily puzzle brain teaser logic print', 'game', '#6d45c9', 'Sudoku, mines, hidden pictures and 7 more kinds'],
    ['🌀', 'Flipway', 'games/flipway/', 'runner run 3d road tunnel cube ball slope jump dodge gravity flip upside down speed endless race ghost levels two players make your own road', 'game', '#6d45de', 'Run up the walls of a road that rolls up'],
    ['📱', 'Phone Party', 'games/phone-party/', 'party games group friends family class trip bus one phone impostor spy secret word no clue charades act draw explain forehead guess would you rather most likely to truth or dare never have i ever hands up two truths and a lie werewolf mafia roles raccoon cookie water balloon drawing chain telephone finger duel reaction who starts finger picker teams multiplayer offline', 'game', '#c2336b', '16 party games with only one phone'],
    ['🃏', 'Pocket Brigade', 'games/pocket-brigade/', 'cards card battler deck builder deckbuilding roguelike tank drone mech robots monsters boss map army military sci-fi strategy daily', 'game', '#5f8f2f', 'Build a deck, beat robots and bosses'],
    ['🎲', 'Board Bench', 'games/board-bench/', 'board games boardgames checkers draughts reversi four in a row connect five in a row gomoku mill nine mens morris mancala hex dots and boxes ultimate tic-tac-toe tic tac toe noughts crosses fleet battle ships snails takeover tumble two players 2 player friend link computer puzzle win in 3 daily', 'game', '#a9743a', '13 board games for two or alone'],
    ['🎵', 'Songfall', 'games/songfall/', 'songfall rhythm music song beat tap lanes notes own song mp3 blocks fall keys drum dance runner map maker editor level daily', 'game', '#6d4cf0', 'Blocks fall in time with the music, even with your own songs'],
    ['🧠', 'Quizberry', 'games/quizberry/', 'quiz trivia questions flags capitals countries map geography tower daily learn knowledge buzzer party teacher class host quiz night', 'game', '#6a54e0', 'A big quiz with 4,200 questions and a tower'],
    ['🚩', 'Golfloat', 'games/golfloat/', 'mini golf minigolf putt putting crazy golf 3d ball hole in one loop windmill cannon portal magnet island sky course of the day daily build builder editor level maker party friends 2 player 4 players turns ghost replay film', 'game', '#1f7fc4', 'Mini golf on little islands in the sky'],
    ['🪖', 'Blocktrack', 'games/blocktrack/', 'tank tanks battle war armor armour 3d drive shoot tiger panther sherman t-34 abrams leopard maus campaign missions two players split screen', 'game', '#66733a', 'Drive 27 real tanks through a world of blocks'],
    ['👟', 'Muddy Eleven', 'games/muddy-eleven/', 'soccer football manager club team league cup tactics transfers stadium coach career season daily duel friend link', 'game', '#7a4a24', 'Run a tiny soccer club to the top'],
    ['⚙', 'Tumble Works', 'games/tumble-works/', 'machine contraption chain reaction domino dominoes physics build workshop ball basket cat gears pulley rope spring magnet fan rocket balloon lever logic levels daily puzzle sandbox egg car blimp marble run', 'game', '#16a57f', 'Build silly machines and watch them tumble'],
    ['🔎', 'Who Took It', 'games/who-took-it/', 'detective mystery crime case clues logic thief suspect liar spy whodunit puzzle think stories daily', 'game', '#1d6b4a', 'Be the detective: who took the cake?'],
    ['🪜', 'Twenty Down', 'games/twenty-down/', 'dungeon rpg roguelike turn based turns monsters boss bosses heroes loot items potions scrolls adventure knight cave floors stairs daily dungeon tactics quest strategy', 'game', '#4a3582', 'Twenty floors, and every step is a decision'],
    ['🌴', 'Hammock Isle', 'games/hammock-isle/', 'island cozy calm relaxing farm garden plant flowers fishing fish insects build decorate house neighbors animals museum shop seasons life sim', 'game', '#2bb3d6', 'Your own quiet little island'],
    ['🚢', 'Blocktide', 'games/blocktide/', 'ship ships warship navy naval sea battle boat submarine u-boat torpedo destroyer cruiser battleship carrier planes missiles bismarck yamato iowa hood 3d guns campaign missions two players split screen', 'game', '#1668ad', 'Command 40 real warships in 3D sea battles'],
    ['⛏', 'Wildglow', 'games/wildglow/', 'block world blocks survive survival craft dig mine build explore cave night light lamp boss animals 3d', 'game', '#4a60c0', 'Wake a sleeping world of blocks with your light'],
    ['⌨️', 'Typing Test', 'typing-test/', 'type typing wpm speed keyboard learn course lessons ten fingers touch typing thumbs weak keys falling words race quest certificate qwertz azerty dvorak colemak', 'app', '#5b46e8', 'Test your speed, learn to type, play'],
    ['🏆', 'Tier List Maker', 'tier-list/', 'rank s tier ranking rate best worst this or that a or b blind ranking bracket tournament knockout grid chart friends vote compare', 'app', '#323c63', 'Rank anything, alone or with friends'],
    ['🎡', 'Spin the Wheel', 'spin-wheel/', 'random picker decide wheel dice coin flip cards number yes no straws bottle marble race teams groups seating plan class names tournament matches knockout timer countdown stopwatch', 'app', '#1fa463', 'Wheels, dice, marble races, fair teams'],
    ['🧱', 'Chunkworks', 'chunkworks/', '3d build builder building blocks bricks cubes voxel castle house robot ship dragon city world island moon landscape sandbox creative model step by step instructions walk first person stl obj 3d print printer gif film picture to blocks art design', 'app', '#1557ff', 'Build anything in 3D, block by block'],
    ['💻', 'Code with Bix', 'code/', 'learn to code coding programming javascript js blocks robot turtle beginner lessons functions loops variables make games', 'app', '#1c8ee0', 'Learn to code with a small robot'],
    ['🐾', 'Wobblings', 'evolve/', 'evolution simulator evolve natural selection learn to walk creature creatures animals neural network brain ai genetic algorithm biology science ecosystem predator prey draw your own', 'app', '#8a4be0', 'Little block creatures learn to walk by themselves'],
    ['🎛', 'Beat Bakery', 'beat-bakery/', 'beat maker music maker make beats drums song studio synth piano loop sequencer producer drum machine melody bass wav midi', 'app', '#ff5f8f', 'Tap blocks, make beats, share them with a link'],
    ['💡', 'Lamp to Laptop', 'circuits/', 'circuit lab circuits logic gates and or not xor nand switch lamp wires electricity build a computer cpu processor binary adder memory counter chip simulator program truth table electronics', 'app', '#5650dd', 'Build circuits, from one lamp to your own computer'],
    ['✏️', 'Pencil Case', 'pencil-case/', 'school tools homework calculator scientific graphing graph equation solver steps algebra percent fractions unit converter periodic table elements chemistry balance molar mass physics formulas triangle geometry statistics matrix binary hex grade gpa final exam citation apa mla chicago bibliography word counter presentation timer random groups math maths', 'app', '#5b3df5', 'Every school tool in one place, with steps'],
    ['🎨', 'Pixel Patch', 'pixel-patch/', 'pixel art draw paint picture sprite animation frames gif color by numbers photo to pixels lessons learn drawing icon tiles palette', 'app', '#7c3aed', 'Draw pixel pictures and make them move'],
    ['🤖', 'Teach Nib', 'teach-nib/', 'ai artificial intelligence machine learning neural network brain robot train teach draw guess numbers handwriting maze car camera chatbot bias', 'app', '#7c3aed', 'Teach a small computer brain'],
    ['🌍', 'Landia', 'landia/', 'world map maker generator fantasy continents countries flags cities history planet globe story rpg atlas', 'app', '#1b6f86', 'A whole world in one tap, then make it yours'],
    ['🔮', 'Jar of Worlds', 'worlds/', 'simulator simulation science physics experiment sandbox particle life dots boids birds flock hawk slime fireflies planets gravity orbit moon galaxy double pendulum chaos gas heat magnets smoke fluid waves turing pattern leopard zebra rivers erosion lightning crystal snowflake game of life conway glider cellular automata sandpile forest fire town sharing cheating trust shells ants foxes rabbits food chain traffic jam cold illness virus spread plants l-system fractal mandelbrot zoom cloth maze sorting algorithm string sound', 'app', '#4a5cf5', '31 little worlds to stir, throw and guess'],
    ['🔐', 'Your data', 'your-data/', 'privacy private backup back up restore export delete remove erase clear my data saved storage tracking cookies account', 'home', '#5a6682', 'What\'s saved here: back it up or delete it'],
  ];

  // ✏️ EDIT: the games, one line each: { id: its name in GS.best() and GS.played(), page: its address (as above), tags: the kinds it belongs to, the main one first }
  // A line can also say: flag: a small sign on its picture. best: the words in front of its best score. fmt: how to write that score. less: true if lower is better.
  // modes: true if every mode has its own best score (snake-fast-walls…). playKey: its name in GS.played(), if that's another one.
  const time = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const GAMES = [
    { id: 'chessvstanks', page: 'games/modified-chess/', tags: ['Strategy', 'Action', '2 players'], flag: 'Start here', best: 'Battles won' },
    { id: 'blockpop', page: 'games/block-pop/', tags: ['Puzzle', 'Relaxing', '2 players'] },
    { id: 'mergedrop', page: 'games/merge-drop/', tags: ['Puzzle', 'Relaxing', '2 players'] },
    { id: 'wordhunt', page: 'games/word-hunt/', tags: ['Puzzle', 'Brain'], flag: 'Daily', best: 'Streak' },
    { id: 'nightswarm', page: 'games/night-swarm/', tags: ['Action', '2 players'], best: 'Best time', fmt: time },
    { id: 'skyhop', page: 'games/sky-hop/', tags: ['Quick', 'Action', '2 players', 'Building'] },
    { id: 'snake', page: 'games/snake/', tags: ['Quick', 'Action', 'Puzzle', '2 players', 'Building'], modes: true },
    { id: '2048', page: 'games/2048/', tags: ['Puzzle', 'Relaxing', 'Brain', '2 players'] },
    { id: 'reaction', page: 'games/reaction-lab/', tags: ['Quick', 'Brain', '2 players'], playKey: 'reactionlab', best: 'Fastest', less: true, fmt: v => v + '\u00a0ms' },
    { id: 'armor', page: 'armor-sim/', tags: ['Action', 'Strategy'], best: 'Targets destroyed' },
    { id: 'chess', page: 'games/chess/', tags: ['Strategy', 'Brain', '2 players'] },
    { id: 'hold-the-road', page: 'games/hold-the-road/', tags: ['Strategy', 'Building', 'Brain'] },
    { id: 'rattle-rally', page: 'games/rattle-rally/', tags: ['Action', 'Building'], best: 'Endless road', fmt: v => v.toLocaleString('en') + '\u00a0m' },
    { id: 'crumbs', page: 'games/crumbs/', tags: ['Building', 'Relaxing', 'Puzzle'], best: 'Discoveries' },
    { id: 'orefront', page: 'games/orefront/', tags: ['Strategy', 'Action', 'Building'] },
    { id: 'plug-dash', page: 'games/plug-dash/', tags: ['Action', 'Building'], fmt: v => v + (v === 1 ? ' star' : ' stars') },
    { id: 'blockford', page: 'games/blockford/', tags: ['Building', 'Strategy', 'Relaxing'] },
    { id: 'bot-burst', page: 'games/bot-burst/', tags: ['Action'] },
    { id: 'beltyard', page: 'games/beltyard/', tags: ['Building', 'Strategy', 'Puzzle'] },
    { id: 'flaglands', page: 'games/flaglands/', tags: ['Strategy', '2 players'] },
    { id: 'blockwing', page: 'games/blockwing/', tags: ['Action', '2 players'] },
    { id: 'rocket-yard', page: 'rocket-yard/', tags: ['Building', 'Brain'] },
    { id: 'card-corner', page: 'games/card-corner/', tags: ['Relaxing', 'Brain', 'Strategy'] },
    { id: 'wobble-cup', page: 'games/wobble-cup/', tags: ['2 players', 'Action', 'Quick'] },
    { id: 'puzzlepad', page: 'games/puzzle-pad/', tags: ['Puzzle', 'Brain', 'Relaxing'], flag: 'Daily', best: 'Solved' },
    { id: 'flipway', page: 'games/flipway/', tags: ['Action', 'Quick', '2 players'] },
    { id: 'phone-party', page: 'games/phone-party/', tags: ['Quick', '2 players', 'Brain'] },
    { id: 'pocket-brigade', page: 'games/pocket-brigade/', tags: ['Strategy', 'Brain'] },
    { id: 'board-bench', page: 'games/board-bench/', tags: ['2 players', 'Strategy', 'Brain'], flag: 'New', best: 'Games won' },
    { id: 'songfall', page: 'games/songfall/', tags: ['Action', 'Quick'] },
    { id: 'quizberry', page: 'games/quizberry/', tags: ['Brain', 'Quick', '2 players'] },
    { id: 'golfloat', page: 'games/golfloat/', tags: ['Relaxing', 'Building', '2 players'] },
    { id: 'blocktrack', page: 'games/blocktrack/', tags: ['Action', 'Strategy', '2 players'] },
    { id: 'muddy-eleven', page: 'games/muddy-eleven/', tags: ['Strategy', 'Building', 'Brain'] },
    { id: 'tumble-works', page: 'games/tumble-works/', tags: ['Puzzle', 'Building', 'Brain'] },
    { id: 'who-took-it', page: 'games/who-took-it/', tags: ['Brain', 'Puzzle'], fmt: n => n + (n === 1 ? ' solved case' : ' solved cases') },
    { id: 'twenty-down', page: 'games/twenty-down/', tags: ['Strategy', 'Brain', 'Action'] },
    { id: 'hammock-isle', page: 'games/hammock-isle/', tags: ['Relaxing', 'Building'] },
    { id: 'blocktide', page: 'games/blocktide/', tags: ['Action', 'Strategy', '2 players'] },
    { id: 'wildglow', page: 'games/wildglow/', tags: ['Building', 'Action'] },
  ];
  // ✏️ EDIT: the kinds of games (the buttons on the Games page, in this order), with other words people may type for them in the search
  const KINDS = {
    Strategy: 'think plan tactics war army battle commander',
    Action: 'shoot shooter shooting fight fighting arcade run jump dodge drive race racing fast',
    Puzzle: 'logic solve riddle',
    Brain: 'smart memory think quiz trivia school',
    Building: 'build builder make create craft design sandbox',
    Quick: 'short fast break minute bored',
    Relaxing: 'calm chill cozy easy slow',
    '2 players': 'two multiplayer friend friends versus together',
  };
  // ✏️ EDIT: new pages, the newest first (at most 8 count). They get a small gold "New" until you've opened them, and a shelf of their own
  const NEW = [
    'worlds/',
    'games/wildglow/',
    'games/blocktide/',
    'games/hammock-isle/',
    'landia/',
    'games/twenty-down/',
    'games/who-took-it/',
    'games/tumble-works/',
  ];
  // ✏️ EDIT: the shelves under the Games part of the home page. The app home screen groups its icons with the same list (there, the ones with "apps" come first).
  // tags: every game of these kinds lands on the shelf by itself. pages: addresses that go in front. rest: all the apps that aren't on another shelf.
  // A shelf stays away until it has 3 pages.
  const SHELVES = [
    { name: 'New', text: 'Just added', fresh: true },
    { name: 'Build something', text: 'Make your own world', tags: ['Building'] },
    { name: 'Strategy', text: 'Think first, then move', tags: ['Strategy'] },
    { name: 'Action', text: 'For quick hands', tags: ['Action'] },
    { name: 'Puzzles and brain', text: 'Make your head work', tags: ['Puzzle', 'Brain'] },
    { name: 'Quick breaks', text: 'A round takes a minute or two', tags: ['Quick'] },
    { name: 'Take it easy', text: 'No rush', tags: ['Relaxing'] },
    { name: 'Play with a friend', text: 'Two players, one screen', tags: ['2 players'] },
    { name: 'Study and tools', apps: true, rest: true },
    { name: 'Simulators', apps: true, pages: ['armor-sim/', 'world-watch/', 'nuke-sim/'] },
  ];
  if (!self.document) { self.SITE = { PAGES, GAMES, KINDS, NEW, SHELVES }; return; }   // (sw.js and ship.js only want the lists)

  const ROOT = new URL('./', document.currentScript.src).href;   // the site's home folder, wherever this page is
  const pageAt = address => PAGES.find(p => p[2] === address), gameAt = address => GAMES.find(g => g.page === address), tagsOf = address => (gameAt(address) || { tags: [] }).tags;
  const kindLink = tag => 'games/#' + tag.toLowerCase().replace(/\s+/g, '-');   // the Games page, showing only this kind

  const slug = address => address.replace(/\/$/, '').split('/').pop() || 'home';
  const icon = address => `${ROOT}icons/${slug(address)}.svg`;

  // ---------- Settings (changed on the home screen: ⚙️ Customize) ----------
  const DEFAULTS = {
    view: 'auto',            // home page: 'auto' (the app home screen when installed), 'app' or 'site'
    accent: '',              // your own accent color ('' = the usual blue)
    wall: 'blocks', dim: 35, // home screen background: 'blocks', 'aurora', 'gradient', 'dots', 'plain' or 'photo' (dim: how much darker your photo is made, %)
    font: 'grotesk', text: 100,
    icon: 'm', shape: 'rounded', labels: true, layout: 'grid', groups: 'auto', fresh: true, group: true,
    name: '', clock: true, greeting: true, search: true, cont: true, recent: true, dock: true, hour: 'auto', seconds: false,
    start: '',               // the app that opens when you launch the installed app ('' = the home screen)
    homeBtn: 'auto', corner: 'bl',   // the 🏠 button on other pages: 'auto' (only in the app), 'always' or 'never', and which corner
    calm: false,             // turn off animations on every page
    buzz: true,              // short vibrations in games, on phones
    xmas: 'auto',            // the Christmas theme: 'auto' (on in December), 'on' or 'off'
  };
  function settings() {
    let s = null; try { s = JSON.parse(localStorage.getItem('app-settings')); } catch (e) {}
    return Object.assign({}, DEFAULTS, s && typeof s === 'object' ? s : {});
  }
  function saveSettings(s) { try { localStorage.setItem('app-settings', JSON.stringify(s)); } catch (e) {} }

  // Running as the installed app? (launching it opens ?source=app, remembered for the rest of the visit)
  const standalone = () => matchMedia('(display-mode: standalone), (display-mode: minimal-ui), (display-mode: fullscreen)').matches || navigator.standalone === true;
  try { if (/[?&]source=app\b/.test(location.search)) sessionStorage.setItem('in-app', '1'); } catch (e) {}
  const inApp = () => { if (standalone()) return true; try { return sessionStorage.getItem('in-app') === '1'; } catch (e) { return false; } };

  const here = () => { const p = location.href.split(/[?#]/)[0].replace(/index\.html$/, ''); return PAGES.find(x => ROOT + x[2] === p); };

  // Pages can load ahead of time (see "Instant pages" below). One that has waited a while can be a bit old when you open it, because you
  // finished a game in the meantime: then it loads once more. (This has to come before anything else that waits for the page to be opened.)
  if (document.prerendering) {
    const saved = () => { try { return Object.keys(localStorage).sort().map(k => /^(app-wallpaper|site-visited|site-recent)$/.test(k) ? '' : k + '=' + localStorage.getItem(k)).join('\n'); } catch (e) { return ''; } }, was = saved();
    document.addEventListener('prerenderingchange', () => { if (saved() !== was) location.reload(); }, { once: true });
  }
  // Things that should only happen once you're really there (counting a visit, giving out trophies) wait for that
  const whenShown = run => { if (document.prerendering) document.addEventListener('prerenderingchange', run, { once: true }); else run(); };

  // ---------- Offline support (only on the real website, not when opened as a file). What's saved, and how, is in sw.js ----------
  const canSave = 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost');
  // What sw.js said last: { v: its version, pages: the ones that work without internet, left: how many it still has to save }
  function offlineNote() { try { const n = JSON.parse(localStorage.getItem('site-offline')); return n && Array.isArray(n.pages) ? n : null; } catch (e) { return null; } }
  const works = address => { const n = navigator.onLine === false && offlineNote(); return !n || n.pages.includes(address); };   // can this page be opened right now?
  async function askOffline(what, more = {}, ms = 60000) {   // 'state', 'next' (save one more page) or 'page' (save this one)
    if (!canSave) throw new Error('not here');
    const answer = await new Promise((ok, no) => {
      setTimeout(() => no(new Error('no answer')), ms);
      navigator.serviceWorker.ready.then(reg => { const c = new MessageChannel(); c.port1.onmessage = e => ok(e.data); reg.active.postMessage({ offline: what, ...more }, [c.port2]); });
    });
    if (answer && Array.isArray(answer.pages)) try { localStorage.setItem('site-offline', JSON.stringify({ v: answer.v, pages: answer.pages, left: answer.left })); } catch (e) {}
    return answer;
  }
  // The pages you haven't opened yet are saved later, one after the other, while you're looking around (not while you play), and only when it doesn't hurt:
  // not with data saver, not on mobile data or a slow connection, and on a phone only once you've really used the site.
  async function saveTheRest(me) {
    const c = navigator.connection || {}, phone = matchMedia('(pointer: coarse)').matches; let plays = 0; try { plays = Object.keys(JSON.parse(localStorage.getItem('games-played')) || {}).length; } catch (e) {}
    if (c.saveData || c.type === 'cellular' || /2g|3g/.test(c.effectiveType || '') || (phone && !plays && visited().length < 2 && !inApp())) return;
    if (me && (me[4] === 'game' || gameAt(me[2]) || ['world-watch/', 'nuke-sim/'].includes(me[2]))) return;
    for (let n = 0; n < 150; n++) {
      await new Promise(ok => setTimeout(ok, phone ? 2600 : 1300));
      if (document.hidden || navigator.onLine === false) continue;
      const r = await askOffline('next', { first: [...favorites(), ...recent().map(r => r && r.p)] }).catch(() => null);
      if (!r || r.error || r.full || !r.left) return;
    }
  }
  if (canSave) {
    const start = () => whenShown(async () => {
      let reg, last = Date.now(); try { reg = await navigator.serviceWorker.register(ROOT + 'sw.js', { updateViaCache: 'none' }); } catch (e) {} if (!reg) return;
      // A new version of sw.js takes over once you haven't touched anything for two seconds, so never while a page is just opening
      ['pointerdown', 'pointermove', 'keydown', 'wheel', 'visibilitychange'].forEach(t => addEventListener(t, () => { last = Date.now(); }, { passive: true, capture: true }));
      setInterval(() => { if (reg.waiting && Date.now() - last > 2000) reg.waiting.postMessage({ offline: 'go' }); }, 1000);
      await new Promise(ok => setTimeout(ok, 2500));
      const me = here(); if (me) await askOffline('page', { page: me[2] }).catch(() => {});   // (the first page you open is there before sw.js is, so it's saved now)
      saveTheRest(me);
    });
    if (document.readyState === 'complete') start(); else addEventListener('load', start);
  }

  // ---------- Recently opened (for the home screen) ----------
  function recent() { try { const r = JSON.parse(localStorage.getItem('site-recent')); return Array.isArray(r) ? r : []; } catch (e) { return []; } }
  whenShown(function remember() {
    const p = here(); if (!p || !p[2]) return;
    const list = [{ p: p[2], t: Date.now() }, ...recent().filter(r => r && r.p !== p[2])].slice(0, 12);
    try { localStorage.setItem('site-recent', JSON.stringify(list)); } catch (e) {}
    try {   // every page you've ever opened (for the Explorer trophy)
      let v = JSON.parse(localStorage.getItem('site-visited')); if (!Array.isArray(v)) v = [];
      if (!v.includes(p[2])) localStorage.setItem('site-visited', JSON.stringify([...v, p[2]]));
    } catch (e) { try { localStorage.setItem('site-visited', JSON.stringify([p[2]])); } catch (er) {} }
  });

  // ---------- Favorites: the hearts on the home page, on Games and at the top of every page ----------
  function favorites() { try { const l = JSON.parse(localStorage.getItem('site-favorites')); return Array.isArray(l) ? [...new Set(l)].filter(a => PAGES.some(p => p[2] && p[2] === a)) : []; } catch (e) { return []; } }
  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.500C5.600 15.900 3 12.500 3 9.100 3 6.300 5.100 4.300 7.600 4.300c1.800 0 3.500 1 4.400 2.700.9-1.700 2.600-2.700 4.400-2.700C18.900 4.300 21 6.300 21 9.100c0 3.400-2.600 6.800-9 11.400Z"/></svg>';
  function hearts(box = document) {   // draws every heart: data-heart="address of the page", or empty for the page you're on
    const mine = favorites();
    box.querySelectorAll('[data-heart]').forEach(b => {
      const p = b.dataset.heart ? PAGES.find(x => x[2] === b.dataset.heart) : here(); if (!p || !p[2]) { b.hidden = true; return; }
      const on = mine.includes(p[2]); b.type = 'button';
      if (!b.firstChild) b.innerHTML = HEART;
      b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', `${p[1]}: favorite`); b.title = on ? 'Take it out of your favorites' : 'Keep it in your favorites';
    });
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-heart]'), p = b && (b.dataset.heart ? PAGES.find(x => x[2] === b.dataset.heart) : here()); if (!p) return;
    e.preventDefault();
    const mine = favorites(), on = !mine.includes(p[2]), first = on && !mine.length;
    try { localStorage.setItem('site-favorites', JSON.stringify(on ? [...mine, p[2]] : mine.filter(a => a !== p[2]))); } catch (er) {}
    hearts(); dispatchEvent(new Event('favorites'));
    if (first) toast(`♥ ${p[1]} is a favorite now. You'll find it at the top of the home page.`, 4200); else toast(on ? `♥ ${p[1]} is a favorite` : `${p[1]} isn't a favorite anymore`, 1800);
  });
  addEventListener('storage', e => { if (e.key === 'site-favorites') { hearts(); dispatchEvent(new Event('favorites')); } });
  addEventListener('pageshow', e => { if (e.persisted) hearts(); });

  // ---------- What's new, and what you've already tried ----------
  function visited() { try { const v = JSON.parse(localStorage.getItem('site-visited')); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  const news = () => { const been = visited(); return new Set(NEW.slice(0, 8).filter(a => !been.includes(a) && pageAt(a))); };   // the new pages you haven't opened yet
  // Games that go well with this one: the same kind, and the ones you haven't tried first. Another mix every day
  function similar(address, n = 4) {
    const my = tagsOf(address), been = visited(), fresh = news(), day = Math.floor(Date.now() / 864e5);
    return GAMES.map((g, i) => [g, i]).filter(([g]) => g.page !== address && pageAt(g.page)).map(([g, i]) => {
      const same = g.tags.filter(t => my.includes(t)).length, mix = ((i + 1) * 7919 + day * 104729) % 101 / 101;
      return [pageAt(g.page), (same ? 1 + same * .35 : 0) + (been.includes(g.page) ? 0 : 1.2) + (fresh.has(g.page) ? .3 : 0) + mix * .8];
    }).sort((a, b) => b[1] - a[1]).slice(0, n).map(x => x[0]);
  }
  // Which pages stand on a shelf (see SHELVES): the ones named there first, then every game with its tags, and the ones you haven't tried in front
  function onShelf(s) {
    const been = visited(), list = s.fresh ? NEW.slice(0, 8) : [...(s.pages || []), ...GAMES.filter(g => (s.tags || []).some(t => g.tags.includes(t))).map(g => g.page),
      ...(s.rest ? PAGES.filter(p => p[4] === 'app' && !SHELVES.some(x => (x.pages || []).includes(p[2]))).map(p => p[2]) : [])];
    const all = [...new Set(list)].filter(pageAt); return s.apps ? all : [...all.filter(a => !been.includes(a)), ...all.filter(a => been.includes(a))];
  }

  // A door: a page's picture, icon, name and heart (some are written out in the home page's own HTML; the others are made here)
  const door = (p, o = {}) => {
    const fresh = !o.flag || o.flag === 'New' ? news().has(p[2]) : false, flag = fresh ? 'New' : o.flag;
    return `<div class="door${o.cls ? ' ' + o.cls : ''}${works(p[2]) ? '' : ' away'}"><div class="pic"><img src="${ROOT}previews/${slug(p[2])}.webp" width="800" height="500" alt=""${o.now ? '' : ' loading="lazy"'}></div>${flag ? `<span class="flag"${fresh ? ' data-new' : ''}>${flag}</span>` : ''}
    <div class="cap"><img src="${icon(p[2])}" width="34" height="34" alt=""><div class="name"><a href="${ROOT + p[2]}"><b>${p[1]}</b></a>${o.short ? '' : `<small>${o.text || p[6]}</small>`}</div>${o.heart === false ? '' : `<button class="heart" data-heart="${p[2]}"></button>`}</div></div>`;
  };
  // Puts "New" on doors that are in the HTML, takes it off once you've opened the page, and greys out doors that can't be opened without internet
  function signs(box = document) {
    const fresh = news();
    box.querySelectorAll('.door').forEach(d => {
      const a = d.querySelector('a[href]'), address = a && a.href.startsWith(ROOT) ? a.href.slice(ROOT.length).split(/[?#]/)[0] : null, f = d.querySelector('.flag'); if (!address) return;
      if (fresh.has(address) && !f) { const s = document.createElement('span'); s.className = 'flag'; s.dataset.new = ''; s.textContent = 'New'; d.querySelector('.pic').after(s); }
      else if (f && f.dataset.new !== undefined && !fresh.has(address)) f.remove();
      d.classList.toggle('away', !works(address));
    });
  }
  addEventListener('pageshow', e => { if (e.persisted) signs(); });
  ['online', 'offline'].forEach(t => addEventListener(t, () => signs()));

  // ---------- Instant pages: a page starts loading while you point at its link (Chrome, Edge) ----------
  // Pages that ask other websites for something (weather, news, maps, searches) only load once you really open them.
  (function instant() {
    if (!(window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules')) || location.protocol === 'file:') return;
    const path = new URL(ROOT).pathname, not = ['browser/*', 'search/*', 'world-watch/*', 'nuke-sim/*', 'dashboard/*', 'study/*', 'armor-sim/*'].map(a => ({ not: { href_matches: path + a } }));
    const s = document.createElement('script'); s.type = 'speculationrules';
    s.textContent = JSON.stringify({ prerender: [{ where: { and: [{ href_matches: path + '*' }, { not: { href_matches: path + '*\\?(.+)' } }, ...not] }, eagerness: 'moderate' }] });
    document.head.appendChild(s);
  })();
  // The icon you pressed glides to the title of the page it opens
  let pressedIcon = null;
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href]'); pressedIcon = a ? (a.closest('.door, .fav, .a-tile, .cont, .mini') || a).querySelector('img[src*="icons/"]') : null; }, true);
  addEventListener('pageswap', e => { if (!e.viewTransition || !pressedIcon) return; document.querySelectorAll('.h-ico').forEach(i => { i.style.viewTransitionName = 'none'; }); pressedIcon.style.viewTransitionName = 'page-icon'; });
  addEventListener('pageshow', e => { if (e.persisted) { if (pressedIcon) pressedIcon.style.viewTransitionName = ''; document.querySelectorAll('.h-ico').forEach(i => { i.style.viewTransitionName = ''; }); } });

  // ---------- The app shell ----------
  const css = document.createElement('style');
  css.textContent = `
    .site-home { position: fixed; z-index: 99990; width: 46px; height: 46px; display: block; opacity: .85; transition: opacity .15s, transform .15s; -webkit-tap-highlight-color: transparent; filter: drop-shadow(0 3px 6px rgba(0,0,0,.35));
      -webkit-touch-callout: none; user-select: none; -webkit-user-select: none; touch-action: none;
      scroll-margin: calc(4px + env(safe-area-inset-top, 0px)) calc(4px + env(safe-area-inset-right, 0px)) calc(4px + env(safe-area-inset-bottom, 0px)) calc(4px + env(safe-area-inset-left, 0px)); }   /* (this one only tells the script how close to the edges it may go) */
    .site-home.drag { opacity: 1; transform: scale(1.15); transition: transform .15s; cursor: grabbing; }
    .site-home.glide { transition: left .3s, top .3s, opacity .15s, transform .15s; }
    .site-home img { display: block; width: 100%; height: 100%; pointer-events: none; }
    .site-home:hover, .site-home:focus-visible { opacity: 1; transform: translateY(-2px); }
    .site-home:active { transform: translateY(2px); }
    .site-home:focus-visible { outline: 3px solid var(--site-accent, #6a97ff); outline-offset: 2px; border-radius: 12px; }
    .site-home.tl, .site-home.tr { top: calc(10px + env(safe-area-inset-top, 0px)); }
    .site-home.bl, .site-home.br { bottom: calc(12px + env(safe-area-inset-bottom, 0px)); }
    .site-home.tl, .site-home.bl { left: calc(10px + env(safe-area-inset-left, 0px)); }
    .site-home.tr, .site-home.br { right: calc(10px + env(safe-area-inset-right, 0px)); }
    .site-toast { position: fixed; left: 50%; bottom: calc(18px + env(safe-area-inset-bottom, 0px)); transform: translate(-50%, 20px); z-index: 99995; max-width: calc(100% - 32px);
      background: #10162b; color: #eef1fa; border-radius: 12px; padding: 12px 18px; font: 500 15px/1.35 "Site Icons", Rubik, system-ui, sans-serif;
      box-shadow: 0 0 0 1px rgba(255,255,255,.14), 0 10px 30px rgba(0,0,0,.35); opacity: 0; pointer-events: none; transition: opacity .2s, transform .2s; }
    .site-toast.show { opacity: 1; transform: translate(-50%, 0); }
    .site-toast.has-btn.show { pointer-events: auto; } .site-toast.has-btn { display: flex; align-items: center; gap: 14px; padding: 9px 9px 12px 18px; width: max-content; }
    .site-toast button { border: 0; border-radius: 9px; padding: 8px 14px; background: #fff; color: #10162b; font: inherit; font-weight: 600; cursor: pointer; white-space: nowrap; box-shadow: 0 3px 0 #8f9ab5; }
    .site-toast button:active { transform: translateY(3px); box-shadow: none; } .site-toast button:focus-visible { outline: 3px solid #6a97ff; outline-offset: 2px; }`;
  document.head.appendChild(css);
  function applyCalm(on) {   // calm mode: no animations or smooth scrolling on any page
    let st = document.getElementById('site-calm');
    if (on && !st) { st = document.createElement('style'); st.id = 'site-calm'; st.textContent = '*, *::before, *::after, ::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation-duration: .001ms !important; animation-iteration-count: 1 !important; transition-duration: .001ms !important; scroll-behavior: auto !important; }'; document.head.appendChild(st); }
    if (!on && st) st.remove();
  }
  // The Christmas theme (xmas.js and xmas.css, only loaded while it's on). Pages about war stay as they are, and so does the Browser.
  const XMAS_SNOW = ['', 'games/', 'dashboard/', 'music-player/', 'study/', 'tier-list/', 'spin-wheel/'], XMAS_NEVER = ['nuke-sim/', 'world-watch/', 'armor-sim/', 'browser/'];
  let snowComing = false;
  function christmas(s = settings()) {
    const d = document.documentElement, p = here(), page = !p ? 'snow' : XMAS_NEVER.includes(p[2]) ? '' : XMAS_SNOW.includes(p[2]) ? 'snow' : 'still';   // still: snow lies on the boxes, but nothing moves
    const season = s.xmas === 'on' || new Date().getMonth() === 11;   // (month 11 is December)
    const mode = !page ? '' : season && s.xmas !== 'off' ? page : page === 'snow' && (season || d.dataset.xmas) ? 'off' : '';   // off: only the ❄ button, to turn it back on
    if (mode) d.dataset.xmas = mode; else delete d.dataset.xmas;
    if (window.Xmas) { Xmas.update(); return; }
    if (!mode || snowComing) return;
    snowComing = true;
    const j = document.createElement('script'); j.id = 'xmas-js'; j.src = ROOT + 'xmas.js';
    if (document.querySelector('link[href$="xmas.css"]')) { document.head.appendChild(j); return; }
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = ROOT + 'xmas.css'; l.onload = () => document.head.appendChild(j);   // (the look first, then the snow)
    document.head.appendChild(l);
  }
  let toastEl = null, toastT = 0;
  function toast(msg, ms = 3200, button = null) {   // a short message at the bottom; button: { label, run }
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'site-toast'; toastEl.setAttribute('role', 'status'); }
    const box = document.querySelector('dialog[open]') || document.body;   // (an open dialog covers everything outside it)
    if (toastEl.parentNode !== box) box.appendChild(toastEl);
    if (box !== document.body) box.addEventListener('close', () => { if (toastEl.parentNode === box) document.body.appendChild(toastEl); }, { once: true });   // (and stays when that dialog closes)
    const hide = () => { toastEl.classList.remove('show'); clearTimeout(toastT); };
    toastEl.textContent = msg; toastEl.classList.toggle('has-btn', !!button);
    if (button) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = button.label;
      b.addEventListener('click', () => { hide(); button.run(); });
      toastEl.appendChild(b);
    }
    requestAnimationFrame(() => toastEl.classList.add('show'));
    clearTimeout(toastT); toastT = setTimeout(hide, ms);
    toastEl.onpointerenter = () => clearTimeout(toastT); toastEl.onpointerleave = () => { toastT = setTimeout(hide, 2000); };
  }
  // "Deleted … · Undo": every tool on the site uses this one after removing something
  const undo = (msg, run) => toast(msg, 8000, { label: '↶ Undo', run });

  // ---------- The home button (M) ----------
  // A way home from every other page (the installed app has no address bar, and on some phones no back button). Tap: home. Hold: jump to any page. Drag: move it.
  // Every page remembers its own spot, upright and sideways. Where you haven't moved it yet it uses the last spot you chose, and if it covers a button there it slides aside.
  // A spot is [x, y] from 0 (left, top) to 1 (right, bottom), so it fits every screen; a third number means it got there by itself.
  const SPOTS = 'site-home-spots', M = 46;
  let homeEl = null, grab = null, inTheWay = 0, watching = false;
  const spotName = () => (here() || ['', '', location.pathname])[2] + (innerWidth > innerHeight ? ' wide' : '');
  const goodSpot = a => Array.isArray(a) && a.length > 1 && [a[0], a[1]].every(n => typeof n === 'number' && n >= 0 && n <= 1);
  function spots() {
    let s = null; try { s = JSON.parse(localStorage.getItem(SPOTS)); } catch (e) {}
    return { last: s && goodSpot(s.last) ? s.last : null, at: Object.fromEntries(Object.entries((s && s.at) || {}).filter(([, a]) => goodSpot(a))) };
  }
  function keepSpot(spot) {   // (your own choice also counts for the pages where it only slid aside)
    const s = spots(), own = !spot[2]; if (own) { s.last = spot; for (const k in s.at) if (s.at[k][2]) delete s.at[k]; }
    s.at[spotName()] = spot; try { localStorage.setItem(SPOTS, JSON.stringify(s)); } catch (e) {}
  }
  const freshSpots = () => { try { localStorage.removeItem(SPOTS); } catch (e) {} };   // back to the corner from ⚙️ Customize, on every page
  function space() {   // where the M may be: the first and the last possible place, in pixels
    const c = getComputedStyle(homeEl), n = k => parseFloat(c['scrollMargin' + k]) || 4, d = document.documentElement;
    return { l: n('Left'), t: n('Top'), w: Math.max(1, d.clientWidth - M - n('Left') - n('Right')), h: Math.max(1, d.clientHeight - M - n('Top') - n('Bottom')) };
  }
  function putHome(spot) { const a = space(), s = homeEl.style; s.right = s.bottom = 'auto'; s.left = a.l + spot[0] * a.w + 'px'; s.top = a.t + spot[1] * a.h + 'px'; }
  function whereHome() { const a = space(), c = getComputedStyle(homeEl), part = n => Math.min(1, Math.max(0, n)); return [part((parseFloat(c.left) - a.l) / a.w), part((parseFloat(c.top) - a.t) / a.h)]; }

  // What would the M hide, standing here? 0: nothing. 1: something small that you could still scroll away. 2: something you can't get at
  let hidden = null;
  function covers(x, y, some = 1 / 4) {   // (some: how much of it is too much)
    let worst = 0; hidden = null;
    for (const dx of [2, M / 2, M - 2]) for (const dy of [2, M / 2, M - 2]) {
      const el = document.elementsFromPoint(x + dx, y + dy).find(e => !homeEl.contains(e)), tap = el && el.closest('a, button, input, select, textarea, summary, label, [role=button], [role=tab], [role=gridcell], [onclick]'); if (!tap || tap === hidden) continue;
      const r = tap.getBoundingClientRect(); if (r.width * r.height > innerWidth * innerHeight / 4) continue;   // (a whole board)
      let e = tap, stuck = true;
      for (; e && stuck; e = e.parentElement) {
        const root = e === document.documentElement, c = getComputedStyle(e); if (c.position === 'fixed' || c.position === 'sticky') break;
        if (root ? !/hidden|clip/.test(c.overflowY + getComputedStyle(document.body).overflowY) : /auto|scroll/.test(c.overflowY)) { const left = y > innerHeight / 2 ? e.scrollHeight - e.clientHeight - e.scrollTop : e.scrollTop; if (left > M) stuck = false; }
      }
      if (stuck) { hidden = tap; return 2; }
      const wide = Math.min(r.right, x + M) - Math.max(r.left, x), high = Math.min(r.bottom, y + M) - Math.max(r.top, y); if (wide * high > r.width * r.height * some) { hidden = tap; worst = 1; }
    }
    return worst;
  }
  let before = null;
  function sidestep() {   // looks every second. In the way for 2 seconds (4 if you could scroll): slide to the nearest free place at the edge of the screen
    if (!homeEl || grab || document.hidden || document.querySelector('dialog[open], .sj-back.open')) return;
    const mine = spots().at[spotName()]; if (mine && !mine[2]) return;   // (you put it there, so there it stays)
    const a = space(), [x, y] = whereHome(), from = [x * a.w, y * a.h], how = covers(a.l + from[0], a.t + from[1]);
    if (!how || (how === 1 && hidden !== before)) { inTheWay = how; before = hidden; return; }
    if (++inTheWay !== (how === 2 ? 2 : 4)) { if (inTheWay > 20) inTheWay = 0; return; }   // (no free place: look again in 20 seconds)
    const to = [], far = p => Math.hypot(p[0] - from[0], p[1] - from[1]);
    for (let v = 0; v <= a.h; v += 12) to.push([0, v], [a.w, v]);
    for (let u = 12; u < a.w; u += 12) to.push([u, 0], [u, a.h]);
    to.sort((p, q) => far(p) - far(q)); const ok = some => p => !covers(a.l + p[0], a.t + p[1], some), free = to.filter(p => far(p) < 180).find(ok(0)) || to.find(ok()); if (!free) return;   // (best: touching nothing at all)
    inTheWay = 0; const now = getComputedStyle(homeEl), s = homeEl.style; [s.left, s.top] = [now.left, now.top]; s.right = s.bottom = 'auto'; homeEl.offsetWidth; homeEl.classList.add('glide');
    const spot = [free[0] / a.w, free[1] / a.h, 1]; putHome(spot); keepSpot(spot); setTimeout(() => homeEl && homeEl.classList.remove('glide'), 400);
  }

  function makeHome() {
    const el = document.createElement('a'); el.href = ROOT; el.draggable = false; el.innerHTML = `<img src="${icon('')}" alt="" draggable="false">`; el.title = 'Home (drag it to move it, hold it to jump anywhere)'; el.setAttribute('aria-label', 'Home');
    let hold = 0, busy = false;   // busy: it was held or dragged, so letting go doesn't open the home page
    el.addEventListener('pointerdown', e => {
      if (e.button) return; e.stopPropagation(); busy = false; const r = [parseFloat(getComputedStyle(el).left), parseFloat(getComputedStyle(el).top)]; grab = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: e.clientX - r[0], dy: e.clientY - r[1] };
      try { el.setPointerCapture(e.pointerId); } catch (er) {}
      hold = setTimeout(() => { busy = true; grab = null; open(); }, 550);
    });
    el.addEventListener('pointermove', e => {
      if (!grab || e.pointerId !== grab.id) return; e.stopPropagation();
      if (!grab.moving) { if (Math.hypot(e.clientX - grab.x, e.clientY - grab.y) < 9) return; grab.moving = busy = true; clearTimeout(hold); el.classList.add('drag'); }
      const a = space(), part = n => Math.min(1, Math.max(0, n)); grab.spot = [part((e.clientX - grab.dx - a.l) / a.w), part((e.clientY - grab.dy - a.t) / a.h)]; putHome(grab.spot);
    });
    ['pointerup', 'pointercancel'].forEach(t => el.addEventListener(t, e => {
      clearTimeout(hold); e.stopPropagation(); const g = grab; grab = null;
      if (busy) { const stop = ev => { ev.preventDefault(); ev.stopPropagation(); }; addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => removeEventListener('click', stop, true), 300); }   // (letting go isn't a tap on what's under the finger now)
      if (!g || !g.moving) return;
      el.classList.remove('drag'); el.blur(); keepSpot(g.spot.map(n => Math.round(n * 1000) / 1000));
    }));
    ['touchstart', 'mousedown'].forEach(t => el.addEventListener(t, e => e.stopPropagation(), { passive: true }));   // (so a game doesn't take it for a move)
    el.addEventListener('click', e => { if (busy) e.preventDefault(); });
    el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('keydown', e => {   // Shift and an arrow key moves it too
      const d = e.shiftKey && { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation();
      const a = space(), p = whereHome(), spot = [p[0] + d[0] * 16 / a.w, p[1] + d[1] * 16 / a.h].map(n => Math.min(1, Math.max(0, n))); putHome(spot); keepSpot(spot);
    });
    document.body.appendChild(el); return el;
  }
  function homeButton(s = settings()) {
    const show = here() !== PAGES[0] && (s.homeBtn === 'always' || (s.homeBtn === 'auto' && inApp()));
    if (!show) { if (homeEl) { homeEl.remove(); homeEl = null; } return; }
    if (!homeEl) homeEl = makeHome();
    if (!watching) { watching = true; setInterval(sidestep, 1000); addEventListener('resize', () => { if (homeEl && !grab) homeButton(); }); }
    homeEl.className = 'site-home ' + (['tl', 'tr', 'bl', 'br'].includes(s.corner) ? s.corner : 'bl');
    if (s.accent) homeEl.style.setProperty('--site-accent', s.accent);
    const all = spots(), spot = all.at[spotName()] || all.last; if (spot) putHome(spot); else homeEl.style.left = homeEl.style.top = homeEl.style.right = homeEl.style.bottom = '';
  }
  (function shell() {
    const s = settings();
    applyCalm(s.calm);
    const go = () => { homeButton(s); whenShown(() => christmas(s)); };
    if (document.body) go(); else addEventListener('DOMContentLoaded', go);
    if (inApp()) {
      addEventListener('offline', () => toast('📴 You\'re offline. Saved pages and games still work.'));
      addEventListener('online', () => toast('✅ Back online'));
    }
  })();

  // ---------- Search (Ctrl+K or /): every page, a few quick actions, sums, and a way on when it's none of those ----------
  let box = null, list = null, input = null, sel = 0, shown = [], opener = null;
  const darkNow = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; };
  // ✏️ EDIT: things you can do from the search box: [emoji, name, search words, a line about it, what it does]
  const ACTIONS = [
    ['🎲', 'Play a random game', 'surprise random any bored something fun', 'Something different every time', () => { const all = PAGES.filter(p => p[4] === 'game'); location.href = ROOT + all[Math.floor(Math.random() * all.length)][2]; }],
    ['🌗', 'Switch light or dark', 'theme dark mode light mode night colors', 'For the whole site', () => {
      try { localStorage.setItem('theme', darkNow() ? 'light' : 'dark'); } catch (e) {}
      location.reload(); }],
    ['🧘', 'Calm mode on or off', 'calm animations motion still reduce snow', 'Turns off animations on every page', () => {
      const s = settings(); s.calm = !s.calm; saveSettings(s); applyCalm(s.calm); christmas(s); dispatchEvent(new Event('site-settings')); toast(s.calm ? '🧘 Calm mode is on' : 'Calm mode is off'); close(); }],
    ['🎄', 'Christmas theme on or off', 'christmas xmas snow snowflakes festive holiday winter', 'For the whole site', () => {
      const s = settings(), on = s.xmas === 'on' || (s.xmas === 'auto' && new Date().getMonth() === 11); s.xmas = on ? 'off' : 'on';
      saveSettings(s); christmas(s); dispatchEvent(new Event('site-settings')); toast(on ? 'Christmas theme is off' : '🎄 Christmas theme is on'); close(); }],
    ['🎨', 'Customize the home screen', 'customize settings accent color colour font wallpaper background name icons options preferences', 'Colors, font, background and more', () => { close(); location.href = ROOT + '#customize'; }],
    ['📥', 'Save everything for offline', 'offline download save without internet wifi plane train travel', 'So it all works without internet', () => { close(); location.href = ROOT + 'your-data/#offline'; }],
  ];
  // A little calculator: + - * / ^ % and brackets. Gives null when it isn't a sum.
  function sum(text) {
    const s = text.replace(/\s+/g, '').replace(/[×x]/g, '*').replace(/÷/g, '/').replace(/,/g, '').replace(/=$/, '');
    if (!/^[\d.+\-*/^%()]+$/.test(s) || !/\d[+\-*/^%]/.test(s)) return null;
    let i = 0;
    const atom = () => {
      if (s[i] === '-') { i++; return -power(); }
      if (s[i] === '(') { i++; const v = plus(); if (s[i++] !== ')') throw 0; return v; }
      const m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i)); if (!m) throw 0;
      i += m[0].length; let v = +m[0]; if (s[i] === '%' && !/[\d(.]/.test(s[i + 1] || '')) { i++; v /= 100; } return v;
    };
    const power = () => { const v = atom(); if (s[i] === '^') { i++; return v ** power(); } return v; };
    const times = () => { let v = power(); while (/[*/%]/.test(s[i] || '')) { const o = s[i++], w = power(); v = o === '*' ? v * w : o === '/' ? v / w : v % w; } return v; };
    const plus = () => { let v = times(); while (/[+-]/.test(s[i] || '')) { const o = s[i++], w = times(); v = o === '+' ? v + w : v - w; } return v; };
    try { const v = plus(); return i === s.length && Number.isFinite(v) ? +v.toPrecision(12) : null; } catch (e) { return null; }
  }
  // how many letters two words differ by: a wrong, missing or extra letter counts as 1, and so do two swapped ones
  function differ(a, b) {
    let before = [], row = [...Array(b.length + 1).keys()];
    for (let i = 1; i <= a.length; i++) {
      const next = [i];
      for (let j = 1; j <= b.length; j++) {
        next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1);
      }
      before = row; row = next;
    }
    return row[b.length];
  }
  const SMALL = new Set('a an the for my me to of and or in on i want need some with how do does is it please go open find play game games app apps page site'.split(' '));
  // ✏️ EDIT: words that mean about the same. Whoever types one of them also finds pages with the others
  const SAME = ['car cars drive driving race racing racer truck', 'war army battle military soldier soldiers fight fighting', 'draw drawing paint painting art sketch', 'music song songs beat beats sound piano', 'school homework study learn learning lesson class', 'space planet planets rocket stars moon', 'make create build builder building craft design', 'plane planes flight fly flying pilot jet', 'code coding program programming', 'math maths numbers calculate', 'film movie video', 'picture pictures photo image'].map(l => l.split(' '));
  const bare = w => w.length > 4 && !w.endsWith('ss') ? w.replace(/(ing|er|s)$/, '') : w;   // (puzzles → puzzle, building → build)
  const wordsOf = text => { const all = text.toLowerCase().split(/[^\p{L}\p{N}+#]+/u).filter(Boolean), big = all.filter(w => !SMALL.has(w)); return big.length ? big : all; };
  // How well pages fit what somebody typed: [[page, points], …], the best first. When nothing fits, it looks for typing mistakes (and says so: near).
  // name: what a page is called here (people can give apps their own names on the home screen)
  function match(text, pages = PAGES, name = p => p[1]) {
    const words = wordsOf(text), q = text.trim().toLowerCase(); if (!words.length) return [];
    const info = pages.map(p => ({ p, n: ' ' + (name(p) === p[1] ? p[1] : name(p) + ' ' + p[1]).toLowerCase(), tags: ' ' + tagsOf(p[2]).join(' ').toLowerCase(), more: ` ${p[3]} ${p[6]} ${tagsOf(p[2]).map(t => KINDS[t] || '').join(' ')} ${p[4] === 'game' ? 'game games' : 'app apps tool tools'}`.toLowerCase() }));
    const plain = (x, w) => x.n.startsWith(' ' + w) ? 6 : x.n.includes(' ' + w) ? 5 : x.tags.includes(' ' + w) ? 4 : x.more.includes(' ' + w) ? 3 : w.length > 2 && x.n.includes(w) ? 2 : w.length > 3 && x.more.includes(w) ? 1 : 0;
    // every word has to fit: a name counts most, then the kind of game, the start of a search word, anywhere (long words only), and last a word that means the same
    const points = (x, w) => plain(x, w) || (bare(w) !== w && plain(x, bare(w)) * .8) || (SAME.some(l => l.includes(w) && l.some(o => o !== w && (x.n + x.tags + x.more + ' ').includes(` ${o} `))) ? .5 : 0);
    const add = (x, how) => { let t = 0; for (const w of words) { const v = how(x, w); if (!v) return 0; t += v; } return t + (x.n.trim() === q ? 10 : 0); };
    const best = how => info.map(x => [x.p, add(x, how)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
    const hits = best(points); if (hits.length) return hits;
    const near = best((x, w) => {   // a typing mistake: nearly the same name or kind, or for a long word nearly the same search word
      if (points(x, w)) return points(x, w) + 1; if (w.length < 3) return 0;
      const long = w.length > 5, d = Math.min(...x.n.trim().split(' ').map(y => differ(w, y))), k = w.length > 4 ? Math.min(9, ...x.tags.trim().split(' ').filter(Boolean).map(y => differ(w, y))) : 9;
      return d <= (long ? 2 : 1) ? 5 - d : k < 2 ? 2 : long && x.more.trim().split(' ').some(y => differ(w, y) < 2) ? 1 : 0;
    });
    near.near = true; return near;
  }
  function find(text) {
    const q = text.trim().toLowerCase(), cur = here(), mine = favorites(), fresh = news();
    const page = (p, note) => ({ img: icon(p[2]), label: p[1], fresh: fresh.has(p[2]), note: p === cur ? 'you are here' : note || (mine.includes(p[2]) ? '♥ ' : '') + (tagsOf(p[2]).slice(0, 2).join(', ') || (p[4] === 'game' ? 'game' : '')), href: ROOT + p[2] });
    if (!q) {   // nothing typed yet: what you opened lately, your favorites, what's new, and then the rest
      const been = recent().map(r => r && pageAt(r.p)).filter(p => p && p !== cur).slice(0, 5), set = l => l.filter(p => !been.includes(p));
      return [...been.map(p => page(p, 'opened lately')), ...new Set([...set(PAGES.filter(p => mine.includes(p[2]))), ...set([...fresh].map(pageAt)), ...set(PAGES)])].map(x => Array.isArray(x) ? page(x) : x);
    }
    const out = [], total = sum(q);
    if (total !== null) out.push({ e: '🧮', label: total.toLocaleString('en', { maximumFractionDigits: 10 }), note: 'copy the answer', run: () => { const t = String(total); navigator.clipboard ? navigator.clipboard.writeText(t).then(() => toast('Copied ' + t), () => toast(t)) : toast(t); close(); } });
    if (/^(what'?s )?new(est)?$/.test(q) || q === 'latest') out.push(...NEW.slice(0, 8).map(pageAt).filter(Boolean).map(p => page(p)), { e: '✨', label: 'What\'s new', note: 'on the home page', href: ROOT + '#new' });
    // a kind of game ("puzzle", "build", "2 players"): the Games page with only those
    const words = wordsOf(q), kinds = (at) => q.length > 2 ? Object.keys(KINDS).filter(k => { const n = GAMES.filter(g => g.tags.includes(k)).length, t = ' ' + at(k).toLowerCase(); return n && words.every(w => t.includes(' ' + w) || (bare(w).length > 2 && t.includes(' ' + bare(w)))); }) : [];
    const kind = k => ({ img: icon('games/'), label: k === '2 players' ? 'Games for 2 players' : k + ' games', note: `${GAMES.filter(g => g.tags.includes(k)).length} of them`, href: ROOT + kindLink(k) }), named = kinds(k => k), meant = kinds(k => KINDS[k]).filter(k => !named.includes(k));
    out.push(...named.map(kind));
    const hits = match(q), acts = ACTIONS.map(a => { const n = a[1].toLowerCase(), m = ' ' + a[2]; let t = 0; for (const w of words) { const v = n.startsWith(w) ? 6 : (' ' + n).includes(' ' + w) ? 5 : m.includes(' ' + w) ? 3 : 0; if (!v) return [null, 0]; t += v; } return [{ e: a[0], label: a[1], note: a[3], run: a[4] }, t]; }).filter(x => x[1]);
    if (!hits.near) out.push(...[...hits.map(x => [page(x[0]), x[1]]), ...acts].sort((a, b) => b[1] - a[1]).map(x => x[0]), ...meant.map(kind));
    else { out.push(...acts.map(x => x[0]), ...meant.map(kind)); if (!acts.length && !meant.length && !named.length && total === null) out.push(...hits.slice(0, 4).map(x => page(x[0], 'did you mean this?'))); }
    if (q.length > 1 && total === null) {
      const t = text.trim();
      out.push({ img: icon('study/'), label: `Study “${t}”`, note: 'notes, flashcards, quiz', href: `${ROOT}study/?topic=${encodeURIComponent(t)}` }, { img: icon('search/'), label: `Search the web for “${t}”`, note: 'Seek', href: `${ROOT}search/?q=${encodeURIComponent(t)}` });
    }
    const seen = new Set(); return out.filter(x => !x.href || (!seen.has(x.href) && seen.add(x.href)));   // (nothing twice)
  }
  function build() {
    const st = document.createElement('style');
    st.textContent = `
      .sj-back { position: fixed; left: 0; right: 0; top: 0; height: 100%; box-sizing: border-box; z-index: 99999; background: rgba(8,12,26,.6); display: none; align-items: flex-start; justify-content: center; padding: min(12vh, 100px) 16px 16px;
        --b: #ffffff; --t: #10162b; --m: #545d78; --l: #dbe1ee; --h: #e2eaff; }
      .sj-back.dark { --b: #151c32; --t: #eef1fa; --m: #a3adc6; --l: #28324e; --h: #26376b; }
      .sj-back.open { display: flex; }
      .sj { display: flex; flex-direction: column; max-height: 100%; width: min(580px, 100%); background: var(--b); color: var(--t); border-radius: 16px; box-shadow: 0 24px 60px rgba(0,0,0,.4); overflow: hidden; font: 16px/1.4 "Site Icons", Rubik, system-ui, sans-serif; text-align: left; }
      .sj input { width: 100%; box-sizing: border-box; margin: 0; padding: 18px 20px; border: none; border-radius: 0; border-bottom: 2px solid var(--l); background: transparent; color: inherit; font: inherit; font-size: 19px; font-weight: 500; outline: none; box-shadow: none; }
      .sj input::placeholder { color: var(--m); font-weight: 400; opacity: 1; }
      .sj ul { list-style: none; margin: 0; padding: 8px; min-height: 0; max-height: 470px; overflow: auto; overscroll-behavior: contain; }
      .sj li { display: flex; align-items: center; gap: 12px; padding: 8px 12px; border-radius: 10px; cursor: pointer; min-height: 48px; }
      .sj li[aria-selected="true"] { background: var(--h); }
      .sj li .e { font-size: 22px; line-height: 1; width: 32px; height: 32px; flex: none; display: grid; place-items: center; } .sj li .e img { display: block; width: 32px; height: 32px; }
      .sj li b { font-weight: 500; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .sj li small { margin-left: auto; color: var(--m); font-size: 14px; flex: none; }
      .sj li .new { flex: none; padding: 1px 7px; border-radius: 6px; background: #ffc21a; color: #10162b; font-size: 12.5px; font-weight: 600; font-style: normal; }
      .sj .sj-foot { padding: 10px 18px; border-top: 2px solid var(--l); color: var(--m); font-size: 14px; }
      .sj kbd { border: 0; border-radius: 5px; padding: 1px 6px; font: 500 12.5px "Site Icons", Rubik, sans-serif; background: var(--l); color: inherit; box-shadow: none; }
      @media (max-height: 520px) { .sj-back { padding-top: 10px; } .sj input { padding: 11px 18px; } .sj .sj-foot { display: none; } }
      @media (max-width: 520px) { .sj-back { padding: 10px; } .sj li small { display: none; } .sj .sj-foot { display: none; } }`;
    document.head.appendChild(st);
    box = document.createElement('div');
    box.className = 'sj-back';
    box.innerHTML = '<div class="sj" role="dialog" aria-modal="true" aria-label="Search the site"><input type="text" role="combobox" aria-expanded="true" aria-controls="sj-list" aria-autocomplete="list" placeholder="Search, or type a sum like 12*7" aria-label="Search the site" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"><ul role="listbox" id="sj-list" aria-label="Results"></ul><div class="sj-foot"><kbd>↑</kbd> <kbd>↓</kbd> to pick · <kbd>Enter</kbd> to go · <kbd>Esc</kbd> to close</div></div>';
    document.body.appendChild(box);
    list = box.querySelector('ul'); input = box.querySelector('input');
    input.addEventListener('input', () => { sel = 0; render(); });
    input.addEventListener('keydown', e => {
      e.stopPropagation();   // (games listen for keys too)
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % Math.max(shown.length, 1); mark(); }
      else if (e.key === 'Enter') { e.preventDefault(); pick(sel); }
      else if (e.key === 'Escape' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) { e.preventDefault(); close(); }
      else if (e.key === 'Tab') e.preventDefault();   // (this box is the only thing to use while it's open)
    });
    list.addEventListener('click', e => { const li = e.target.closest('li'); if (li) pick(+li.dataset.i, e.ctrlKey || e.metaKey); });
    list.addEventListener('pointermove', e => { const li = e.target.closest('li'); if (li && +li.dataset.i !== sel) { sel = +li.dataset.i; mark(true); } });
    box.addEventListener('pointerdown', e => { if (e.target === box) { e.preventDefault(); close(); } });
  }
  function pick(i, newTab) {
    const x = shown[i]; if (!x) return;
    if (x.run) x.run(); else if (newTab) window.open(x.href, '_blank', 'noopener'); else { close(); location.href = x.href; }
  }
  function mark(quiet) {
    [...list.children].forEach((li, i) => { li.setAttribute('aria-selected', i === sel); if (i === sel && !quiet) li.scrollIntoView({ block: 'nearest' }); });
    input.setAttribute('aria-activedescendant', 'sj-' + sel);
  }
  function render() {
    shown = find(input.value);
    list.innerHTML = '';
    shown.forEach((x, i) => {
      const li = document.createElement('li'); li.id = 'sj-' + i; li.dataset.i = i; li.setAttribute('role', 'option');
      const e = document.createElement('span'), b = document.createElement('b'), n = document.createElement('small');
      e.className = 'e'; e.setAttribute('aria-hidden', 'true'); if (x.img) { const i = document.createElement('img'); i.src = x.img; i.alt = ''; e.append(i); } else e.textContent = x.e; b.textContent = x.label; n.textContent = x.note || '';
      li.append(e, b); if (x.fresh) { const s = document.createElement('i'); s.className = 'new'; s.textContent = 'New'; li.append(s); } li.append(n); list.appendChild(li);
    });
    mark();
  }
  const fit = () => { const v = window.visualViewport; if (box && v) { box.style.top = v.offsetTop + 'px'; box.style.height = v.height + 'px'; } };   // (a phone's keyboard covers the bottom of the page)
  if (window.visualViewport) ['resize', 'scroll'].forEach(t => visualViewport.addEventListener(t, () => { if (box && box.classList.contains('open')) fit(); }));
  function open() { if (!box) build(); if (box.classList.contains('open')) return; fit(); opener = document.activeElement; box.classList.toggle('dark', darkNow()); box.classList.add('open'); input.value = ''; sel = 0; render(); input.focus(); }
  function close() { if (!box || !box.classList.contains('open')) return; box.classList.remove('open'); input.blur(); if (opener && opener.focus) opener.focus({ preventScroll: true }); }
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && !e.defaultPrevented && box && box.classList.contains('open')) { e.preventDefault(); close(); return; }   // (wherever the focus is)
    const a = document.activeElement, typing = !!a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable);
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); open(); }
    else if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && document.body.dataset.noSlash === undefined) { e.preventDefault(); open(); }
  });
  hearts();
  window.SiteJump = { open, close, here, door, signs, icon, hearts, favorites, visited, news, similar, onShelf, match, kindLink, whenShown, offline: { can: canSave, ask: askOffline, note: offlineNote, works },
    pages: PAGES, games: GAMES, kinds: KINDS, shelves: SHELVES, fresh: NEW, root: ROOT, settings, saveSettings, DEFAULTS, inApp, standalone, recent, toast, undo, applyCalm, homeButton, freshSpots, christmas };
})();
