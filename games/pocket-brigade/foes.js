'use strict';
/* Pocket Brigade: all enemies. Name | health | has from the start | moves | order of the moves | special
   order: "a|b cd" = first a, then b, then c or d, and again from b. After // comes what it does with less than half its health. */
globalThis.PB = globalThis.PB || {};
{
  const PB = globalThis.PB, fx = PB.fx;
  // ✏️ EDIT: make enemies stronger or weaker
  const LINES = `
Scrap Rat|12-15||a Bite: dmg 5; b Squeak: armor 4, power 1|a ab|
Rust Walker|30-34||a Stomp: dmg 9; b Brace: armor 7, dmg 4; c Clank: dmg 5, weak 1|a b ac|
Tin Turret|24-28||a Load: aim 6, armor 5; b Boom: dmg 8|a b|
Sand Crab|20-24|armor 8|a Pinch: dmg 7; b Hide: armor 9|a ab|
Buzz Cutter|16-19||a Slice: dmg 3 x2; b Spin up: power 2|a a b|
Oil Blob|28-32||a Splash: dmg 4, add slime 1; b Slap: dmg 8|a b|@half split oil-drop 2
Oil Drop|10-12||a Slap: dmg 4; b Splash: add slime 1|ab|
Magnet Bot|26-30||a Pull: add scrap 2; b Smash: dmg 8; c Hum: armor 6, dmg 4|a b c b|
Walking Mine|18-21||a Tick: armor 4; b Tock: armor 4; c Boom: dmg 20, die|a b c|
Crate Snapper|32-36||a Chomp: dmg 11; b Lid shut: armor 8; c Chew: dmg 4 x2|b a c|
Dust Buggy|24-28||a Ram: dmg 5, power 1; b Drift: dmg 3 x2|a a b|
Fix-it Bot|18-22||a Repair: heal 7 team; b Zap: dmg 5; c Weld: armor 5 team|b ac|
Wrecking Crane|66-72||a Swing: dmg 14; b Wind up: power 2, armor 6; c Chain whip: dmg 5 x2, crack 1|b a c|
Furnace Hound|58-64||a Fire breath: dmg 7, add cinder 1; b Bite: dmg 12; c Howl: power 2, weak 1|c|a b ab|
Gate Guard|34-37||a Wall: armor 7 team; b Spear: dmg 9; c Cross: dmg 4 x2|abc|@friend power 3
The Compactor|130-130||a Press: dmg 15; b Swallow: add scrap 2, armor 10; c Crush: dmg 6 x2, crack 1; d Full power: power 3, armor 8|b a c // d|a c a b|
Dune Empress|122-122|armor 12|a Claws: dmg 6 x2; b Call: call sand-crab 1, armor 8; c Slam: dmg 15; d Shell: armor 14, spikes 2|b|a c d a // d|c a a b|
Rail King|118-118||a Charge: aim 13, armor 8; b Rail shot: dmg 11; c Smoke: dmg 7, weak 2; d Whistle: power 2, crack 1|c a b // d|a b c a b|
Spore Puff|26-30||a Puff: toxin 3; b Bump: dmg 8|a b ab|@death toxin 2
Marsh Leech|38-42||a Suck: dmg 9, heal 9; b Slither: dmg 7, weak 1; c Swell: armor 8, power 1|a b c|
Glow Frog|42-46||a Tongue: dmg 13; b Hop: dmg 6, bubble 1; c Croak: jam 1, power 2|a b ac|
Vine Grabber|48-54||a Squeeze: dmg 10, rusty 1; b Grab: dmg 7, jam 1; c Root: armor 12|a c ab|
Thorn Beetle|40-44|spikes 3|a Horn: dmg 12; b Shell: armor 11, spikes 1; c Roll: dmg 5 x2|a b ac|
Mud Golem|78-84||a Slam: dmg 18; b Ooze: armor 8, add slime 2; c Slow punch: dmg 11, weak 1|c b a|
Swamp Light|24-28||a Fade: dmg 6, ghost 2; b Burn: dmg 12|a b|
Egg Sac|30-34||a Wobble: armor 8; b Hatch: split hatchling 2|a a b|
Hatchling|20-23||a Peck: dmg 8; b Flap: dmg 4 x2|ab|
Needler|32-36||a Sting: dmg 3 x3; b Drill: dmg 10, crack 1; c Buzz: armor 5, power 1|a b ac|
Cap Trooper|36-40||a Spear: dmg 11; b Rally: power 2 team; c Guard: armor 8 team|a bc a|
Wild Mech|64-70||a Vine whip: dmg 7 x2; b Reboot: armor 12, heal 6; c Cannon: dmg 19|a b c|
Bog Titan|118-126||a Fist: dmg 21; b Sink: armor 16, rusty 2; c Mudslide: dmg 8 x2, add slime 2|c a b|
Mirror Moth|98-104||a Dust: weak 2, crack 1; b Wing blades: dmg 6 x3; c Mirror: armor 12, spikes 2; d Dive: dmg 17|a|b c d b|@order%4 power 1
Hive Mother|104-110||a Brood: call needler 1; b Spit: dmg 12, toxin 2; c Screech: power 2 team; d Stab: dmg 17|a|b d c d|
Old Grumble|240-240||a Big tongue: dmg 20; b Gulp: heal 12, armor 10, jam 1; c Belly flop: dmg 26; d Croak: power 2, weak 2; e Chew: dmg 7 x3|d|a e b c // d|c a e b|
The Thornheart|230-230|spikes 3|a Lash: dmg 7 x3; b Roots: armor 18, rusty 2; c Bloom: power 2, spikes 1; d Crush: dmg 23|b|a d c a // c|a d a b|
Mother Mold|220-220||a Spore rain: toxin 5; b Children: call spore-puff 2; c Smother: dmg 19, weak 1; d Feast: heal 14, power 2; e Slap: dmg 8 x2|a b|c e a d // b|c d e a|
Sentry Eye|50-56||a Beam: dmg 17; b Focus: aim 13, armor 8; c Scan: dmg 9, crack 2|c a b a|
Vanguard|66-72||a Burst fire: dmg 6 x3; b Cover: armor 15, power 1; c Rifle: dmg 18|a b c|
Flicker|48-54||a Phase: dmg 12, ghost 2; b Strike: dmg 21|a b|
Gravity Cube|80-88||a Press down: dmg 12, leak 1; b Pull: armor 15, jam 1; c Drop: dmg 26|a b c|
Repair Orb|40-46||a Patch: heal 16 team; b Shock: dmg 12; c Shell: armor 11 team|b ac|
Plasma Lancer|70-76||a Lance: dmg 23; b Charge: armor 10, power 3; c Sweep: dmg 8 x2, crack 1|c b a|
Nano Cloud|34-38||a Sting: dmg 4 x3; b Copy itself: call nano-cloud 1|a b a a|
Aegis Unit|74-80||a Shield all: armor 13 team; b Bash: dmg 16, weak 1; c Mirror: armor 10, spikes 4|a b cb|
Void Jelly|58-64||a Drain: dmg 10, leak 1; b Sting: dmg 13, toxin 3; c Drift: heal 10, ghost 1|b a c|
Jammer|46-52||a Noise: add glitch 2; b Static: dmg 14; c Blackout: rusty 2, weak 2|a b c b|
Clone Cell|60-66||a Grab: dmg 15; b Swell: armor 10, power 2|a ab|@half split half-clone 2
Half Clone|26-30||a Punch: dmg 11; b Double punch: dmg 6 x2|ab|
Fort Drone|22-26||a Zap: dmg 10; b Lock on: crack 1, armor 6|a ab|
Thread Bot|24-28||a Poke: dmg 9; b Stitch: heal 12 team|a ab|
Exo Champion|168-176||a Fists: dmg 7 x4; b Taunt: armor 14, power 3; c Uppercut: dmg 29, crack 1|b c a|
Time Keeper|158-166||a Tick: armor 18, jam 1; b Tock: dmg 23, leak 1; c Strike twelve: dmg 35|a b c|@card%9 power 1
Red Sun|90-96||a Flare: dmg 19; b Heat wave: dmg 8, add cinder 2|a b|@friend power 5
Blue Sun|90-96||a Freeze ray: dmg 14, jam 1; b Ice shell: armor 15 team|b a|@friend power 5
Admiral Zero|350-350||a Broadside: dmg 7 x4; b Battle plan: armor 20, power 2; c Call drones: call fort-drone 2; d Final order: dmg 38; e Saber: dmg 24, weak 1|c|e b a d // b|a d c e|
The Hollow Sun|370-370||a Flare: dmg 26, add cinder 1; b Pull in: armor 20, jam 1, leak 1; c Collapse: dmg 42; d Corona: spikes 3, power 2; e Sparks: dmg 6 x4|a|b c d e // d|e b c a|
Mother Loom|340-340||a Weave: call thread-bot 2; b Needle rain: dmg 5 x5; c Cut: dmg 30; d Knot: armor 18, rusty 2, weak 1; e Tighten: power 3, armor 12|a|b c d // e a|b c d c|`;

  PB.FOES = {};
  const order = s => { const [a, b] = s.includes('|') ? s.split('|') : ['', s]; const w = x => x.trim() ? x.trim().split(/\s+/) : []; return { first: w(a), loop: w(b) }; };
  for (const line of LINES.trim().split('\n')) {
    // the order of moves may have a | itself, so the last part is the special one
    const p = line.split('|'), name = p[0], pas = p[p.length - 1], pat = p.slice(4, -1).join('|').split('//'), id = PB.idOf(name), moves = {};
    for (const m of p[3].split(';')) { const r = /^\s*(\w) ([^:]+): (.*)$/.exec(m); moves[r[1]] = { name: r[2], fx: fx(r[3]) }; }
    PB.FOES[id] = { id, name, hp: p[1].split('-').map(Number), start: fx(p[2]), moves, pat: order(pat[0]), pat2: pat[1] && order(pat[1]), pas: fx(pas) };
  }

  /* The three areas and who you can meet there. easy: the first fights of an area */
  PB.AREAS = [
    { name: 'Rust Fields', line: 'Old machines that woke up.', easy: 'rust-walker/scrap-rat scrap-rat/sand-crab/buzz-cutter scrap-rat/tin-turret', hard: 'oil-blob/magnet-bot scrap-rat/walking-mine buzz-cutter/crate-snapper fix-it-bot/dust-buggy scrap-rat/rust-walker tin-turret/sand-crab sand-crab/dust-buggy fix-it-bot/buzz-cutter buzz-cutter scrap-rat/walking-mine magnet-bot',
      elite: 'wrecking-crane/furnace-hound/gate-guard gate-guard', boss: ['the-compactor', 'dune-empress', 'rail-king'] },
    { name: 'Glow Marsh', line: 'Everything here is alive. Even the mud.', easy: 'marsh-leech/glow-frog/spore-puff swamp-light/thorn-beetle/needler', hard: 'mud-golem/vine-grabber spore-puff/egg-sac cap-trooper/cap-trooper needler/wild-mech/thorn-beetle marsh-leech/glow-frog swamp-light/spore-puff spore-puff needler/cap-trooper cap-trooper/vine-grabber glow-frog/hatchling hatchling egg-sac',
      elite: 'bog-titan/mirror-moth/hive-mother', boss: ['old-grumble', 'the-thornheart', 'mother-mold'] },
    { name: 'Star Fort', line: 'The last stop. It’s cold and it hums.', easy: 'sentry-eye/vanguard/flicker fort-drone/clone-cell/void-jelly', hard: 'gravity-cube/plasma-lancer repair-orb/vanguard aegis-unit/nano-cloud nano-cloud/sentry-eye jammer/void-jelly flicker/clone-cell fort-drone/plasma-lancer sentry-eye/gravity-cube repair-orb/jammer vanguard/fort-drone fort-drone flicker/aegis-unit void-jelly',
      elite: 'exo-champion/time-keeper/red-sun blue-sun', boss: ['admiral-zero', 'the-hollow-sun', 'mother-loom'] }
  ];
  for (const a of PB.AREAS) for (const k of ['easy', 'hard', 'elite']) a[k] = a[k].split('/').map(g => g.split(' '));
}
