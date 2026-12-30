'use strict';
/* Pocket Brigade: gadgets (change the rules for the whole adventure), supplies (work once) and strange places.
   Gadget: Name | icon | s start, c common, u special, r rare, b from bosses, t twist of the day | for whom | what it does (same words as cards) */
globalThis.PB = globalThis.PB || {};
{
  const PB = globalThis.PB, fx = PB.fx;
  // ✏️ EDIT: your own gadgets
  const G = `
Patch kit|🧰|s|brick|@win heal 6
Remote control|🎮|s|pip|@start drone gun 2
Warm gloves|🧤|s|ember|@start heat 3, @turn=1 draw 1
Flower pot|🌷|s|moss|@start toxin 4 all, @win heal 4
Water bottle|💧|c|all|@win heal 4
Steel helmet|👷|c|all|@start armor 9
Old map|🗺|c|all|@turn=1 draw 2
Spare fuel|⛽|c|all|@turn=1 fuel 1
Target board|🎯|c|all|@start power 1
Thick vest|🧱|c|all|@start grit 1
Barbed belt|🌵|c|all|@start spikes 3
Megaphone|📣|c|all|@start crack 1 all
Stink bomb|☢|c|all|@start weak 1 all
Metronome|🥁|c|all|@attack%3 armor 4
Loud horn|🎺|c|all|@order%3 dmg 5 all
Candy bar|🍫|c|all|get maxhp 9
Piggy bank|💰|c|all|get bolts 130
Repair book|📖|c|all|get upgrade 2
Bandage roll|❤|c|all|@hurt=1 draw 2
Whistle|🎵|c|all|@kill draw 1 & fuel 1
Pocket watch|🕒|c|all|@turn=3 armor 14
Big magnet|🧲|c|all|mod bolts 35
Lunch box|🥕|c|all|get supply 2, mod bag 1
Sleeping bag|💤|c|all|mod rest 14
Good boots|👟|c|all|mod evade 5
Twin scope|🔭|u|all|@attack%6 aim 10
Coffee can|☕|u|all|@turn%3 fuel 1
Big backpack|🎒|u|all|mod bag 2, @win heal 2
Golden wrench|🔧|u|all|mod train2
Shovel|⛏|u|all|mod dig
Magnet boots|⚓|u|all|mod keeparmor 9
Echo box|🔊|u|all|@system draw 1 & armor 4
Recycling bin|♻|u|all|@gone armor 4
Field radio|📡|u|all|mod choice 1
Member card|🏷|u|all|mod shop 35
Slingshot|🪃|u|all|mod zerodmg 4
Sledgehammer|🔨|u|all|mod bigdmg 5
Umbrella|☂|u|all|mod maxhit 16
Rubber duck|🐥|u|all|@junk draw 1, @start armor 4
Domino|🁢|u|all|@card%7 draw 1
Lightning rod|⚡|u|all|@turn%2 dmg 5 rnd
Spare heart|💖|r|all|mod revive 40
Glass dome|🔮|r|all|@start bubble 1
War drum|🪘|r|all|@turn%2 power 1
Ice box|🧊|r|all|mod fuelkeep
Red button|🔴|r|all|@turn=2 dmg 18 all
Master key|🔑|r|all|mod elite2
Third hand|🤝|r|all|mod hand 1
Tow hook|🪝|u|brick|@turn=1 plate 2
Shell rack|🚀|c|brick|@start aim 9
Heavy tracks|🚜|r|brick|@turn armor 4
Antenna hat|📶|u|pip|@start signal 1
Extra pad|🚁|c|pip|mod slots 1, @start drone shield 2
Flight log|📋|r|pip|@launch%2 draw 1
Fire blanket|🧯|c|ember|mod overself 4
Spark plug|🔌|u|ember|@over fuel 1 & draw 1
Chili pepper|🌶|r|ember|mod hot 2
Watering can|🚿|u|moss|mod grow 2
Poison ring|💍|r|moss|mod toxinplus 1
Worm box|🐛|c|moss|@gone%2 draw 1
Nuclear battery|🔋|b|all|mod fuel 1, mod foepower 1
Heavy anchor|🪨|b|all|mod fuel 1, mod norest
Black flag|🏴|b|all|mod fuel 1, mod nobolts
Rusty heart|💔|b|all|mod fuel 1, get losehp 14
Bag of scrap|🗑|b|all|mod fuel 1, get scrap 2
Command chair|🪑|b|all|mod hand 2
Empty shelf|🧹|b|all|get remove 4
Golden toolbox|⚙|b|all|get upgrade 8
Iron tent|⛺|b|all|get maxhp 20, @win heal 6
Time glass|⏳|b|all|mod handkeep, mod hand 1
Full tank|⛽|t|all|mod fuel 1, mod foehp 25
Free drones|🚁|t|all|@start drone gun 4
Glass world|💥|t|all|@start power 2, mod foepower 2
Toxic air|☣|t|all|@start toxin 4 all, @turn=4 hurt 4
Bright idea|💡|t|all|mod hand 1
Rich uncle|💰|t|all|get bolts 200
Green thumb|🌱|t|all|@turn=1 add sprout 3
Old tank|🛡|t|all|@start armor 12, @start dug 1
Lucky dip|🎲|t|all|get cards 5
Night shift|🌙|t|all|@turn%4 stun 1 all, mod foehp 15`;
  PB.GADGETS = {};
  for (const line of G.trim().split('\n')) { const [name, icon, rar, who, f] = line.split('|'), id = PB.idOf(name); PB.GADGETS[id] = { id, name, icon, rar, who, fx: fx(f) }; }

  // supplies: use them once, in a fight
  const S = `
Grenade|💣|dmg 14 all
Energy drink|⚡|fuel 2
First aid|❤|heal 16
Smoke can|🌫|weak 3 all
Acid jar|🧪|crack 3
Steel spray|🛡|armor 15
Strong tea|☕|power 2
Card tin|🃏|draw 3
Toxic jar|☣|toxin 8
Mini drone|🚁|drone gun 5
Bubble gum|🫧|bubble 1
Freeze pill|🧊|stun 1
Tool tape|🔧|tune 1`;
  PB.SUPPLIES = {};
  for (const line of S.trim().split('\n')) { const [name, icon, f] = line.split('|'), id = PB.idOf(name); PB.SUPPLIES[id] = { id, name, icon, src: f, fx: fx(f) }; }

  /* Strange places. Title | icon | text | choice = what happens / choice = …
     hp -8, heal 15, maxhp 5, bolts 60 (or -60), gad, card (pick 1 of 3), rare (a rare one), remove, train, uprnd 2, swap, twin, supply 2, wound (an Old wound card), leak (a Leaky pack), elite (a hard fight),
     luck 50 ? this : that */
  const E = `
Vending machine|🥕|It hums. One button is sticky.|Pay 30 bolts = bolts -30, supply 2/Kick it = luck 60 ? supply 2 : hp -7/Walk on =
Sleeping giant|💤|A huge robot snores. Something shiny lies under its hand.|Sneak up = luck 60 ? gad : hp -14/Take only a few bolts = bolts 35/Tiptoe away =
Old training ground|🎯|Targets, sandbags, a friendly sergeant made of tin.|Train hard = hp -6, train/Throw a card away = remove/Take a nap = heal 12
The swap stand|🔄|“Your card for one of mine. No looking.”|Swap a card = swap/Swap two = swap, swap/No thanks =
Copy machine|📋|It still works. It smells of burnt toast.|Copy one of your cards = twin/Take it apart = bolts 55
Crashed ship|🚀|Smoke. Blinking lights. The door is half open.|Go in = gad, wound/Look around outside = supply 1, bolts 20/Leave it =
Hot spring|♨|Warm water in the middle of nowhere.|Jump in = heal 25/Fill your bottles = supply 2/Dive to the bottom = hp -9, maxhp 8
Card player|🃏|A robot shuffles cards faster than you can look.|Play for 40 bolts = bolts -40, luck 55 ? bolts 110 : bolts 0/Ask for a card = card/Say goodbye =
Broken bridge|🏗|You can jump, or take the long way.|Jump = luck 70 ? rare : hp -12/Long way = hp -4
Lost little robot|🤖|It beeps sadly and points at its empty battery.|Give it 45 bolts = bolts -45, gad/Give it a hug = maxhp 4/Take its spare parts = bolts 60, leak
The forge|🔥|The fire is still burning.|Forge one card = train/Forge two in the heat = hp -10, train, train/Warm your hands = heal 8
Signal from space|📡|A voice: “We need a hero. Or anyone, really.”|Answer = elite/Hang up = bolts 25
Mushroom ring|🍄|The mushrooms whisper your name.|Eat a red one = luck 50 ? maxhp 10 : hp -10/Eat a blue one = heal 10/Do not eat glowing mushrooms =
Junk mountain|🗑|Everybody throws things away here.|Throw a card on it = remove/Dig deep = hp -5, gad/Take bolts = bolts 40
Mirror hall|🔮|Your mirror picture winks at you.|Wink back = twin/Break the mirror = uprnd 2, wound/Leave quickly =
Wandering cook|🥕|“Soup! Bolts for soup!”|Buy soup for 25 = bolts -25, heal 22/Buy the secret soup for 50 = bolts -50, maxhp 9/Not hungry =
Locked vault|🔒|A keypad with four numbers.|Try your birthday = luck 35 ? rare, bolts 50 : hp -5/Blow it up = hp -12, rare/Move on =
Old friend|👋|You served together. She has a present for you.|A card = card/Some bolts = bolts 50/Her lucky charm = gad, hp -8
Wind tunnel|💨|It could blow the dust off your cards.|Stand in it = uprnd 1/Turn it to full power = uprnd 3, hp -11
Quiet library|📚|Rows and rows of plans. Nobody has read them for years.|Read all night = card, card/Read a little = card/Sleep between the books = heal 18`;
  PB.EVENTS = E.trim().split('\n').map(l => { const [name, icon, text, ch] = [l.split('|')[0], l.split('|')[1], l.split('|')[2], l.split('|').slice(3).join('|')];
    return { id: PB.idOf(name), name, icon, text, picks: ch.split('/').map(c => { const i = c.indexOf('='); return { label: c.slice(0, i).trim(), fx: c.slice(i + 1).trim() }; }) }; });

  /* What you find by playing. Points come from every adventure. ✏️ EDIT: how many points are needed */
  PB.RANKS = [
    { at: 25, who: 'pip' }, { at: 90, who: 'ember' }, { at: 180, who: 'moss' },
    { at: 280, cards: ['landslide', 'sky-beam', 'steam-cannon', 'graft'], gads: ['glass-dome', 'domino', 'echo-box'] }, { at: 400, cards: ['grudge', 'twice-as-big', 'chain-kick', 'symbiosis'], gads: ['war-drum', 'shell-rack', 'flight-log'] },
    { at: 540, cards: ['living-wall', 'firework', 'volcano', 'sour-soil'], gads: ['ice-box', 'umbrella', 'chili-pepper'] }, { at: 700, cards: ['a-10-run', 'time-stop', 'master-plan', 'rift-blade'], gads: ['third-hand', 'poison-ring', 'time-glass'] },
    { at: 880, cards: ['broadside', 'mothership', 'hundred-fists', 'world-root'], gads: ['spare-heart', 'command-chair', 'red-button'] }, { at: 1100, cards: ['f-35', 'night-bomber', 'power-core', 'medal-of-honor'], gads: ['master-key', 'heavy-tracks', 'golden-toolbox'] }
  ];
  /* The 15 steps of difficulty, each one adds something to the ones before */
  PB.STEPS = ['The normal adventure', 'All enemies have a bit more health', 'Elites hit harder', 'You find fewer bolts', 'Bosses have more health', 'Resting heals less', 'All enemies hit a bit harder', 'You start with an Old wound in your deck', 'Elites have more health', 'Traders ask for more bolts', 'Bosses hit harder', 'You start with less health', 'All enemies have even more health', 'Bosses heal you only halfway', 'All enemies hit even harder', 'Elites and bosses start with 2 Power'];
  PB.HEROES = {
    brick: { name: 'Brick', job: 'Tank commander', hp: 78, line: 'Stacks up Armor, then rams with it.', deck: 'shell-shot*4 sandbags*4 big-gun ram', gad: 'patch-kit', col: '#6f9440' },
    pip: { name: 'Pip', job: 'Drone pilot', hp: 70, line: 'Her drones work every turn, all by themselves.', deck: 'zap*4 dodge-roll*4 gun-drone all-together', gad: 'remote-control', col: '#3f86ea' },
    ember: { name: 'Ember', job: 'Mech fighter', hp: 78, line: 'The hotter, the stronger. Until it blows up.', deck: 'flame-jab*4 heat-shield*4 burner vent', gad: 'warm-gloves', col: '#f2762e' },
    moss: { name: 'Moss', job: 'Plant from far away', hp: 74, line: 'Toxin, and cards that grow each time.', deck: 'thorn*3 bark*4 spore-puff little-bite*2', gad: 'flower-pot', col: '#43b05c' }
  };
}
