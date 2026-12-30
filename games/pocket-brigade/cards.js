'use strict';
/* Pocket Brigade: all cards. One line is one card, the texts on the cards are made from it, so a text can never be wrong.
   Name | type + rarity + Fuel | what it does | picture
   type: A Attack, O Order, S System, J Junk     rarity: b start deck, c common, u special, r rare, t made in a fight
   6/9 = 6, and 9 when upgraded     x2 = two times     all / rnd = all enemies / a random one     1*armor = 1 for each Armor
   +draw 1 = only when upgraded     -once = only before     [combo] … = only if …     @turn … = each time that happens */
globalThis.PB = globalThis.PB || {};
{
  // ✏️ EDIT: change the numbers, or add your own cards (the name makes the id, so don't rename cards people have saved)
  const LINES = {
    brick: `
Shell shot|Ab1|dmg 6/9|shell speed
Sandbags|Ob1|armor 5/8|bags plain
Big gun|Ab2|dmg 10/14, crack 1/2|barrel burst
Ram|Ab1/0|dmg 1*armor|tank speed
Twin barrels|Ac1|dmg 4/6 x2|barrel*2 speed
Rolling cover|Ac1|dmg 5/7, armor 5/7|tank+shield dots
Steel wall|Oc2|armor 13/18|plates grid
Side gun|Ac0|dmg 4/7|shell*2 speed
Flatten|Ac2|dmg 14/19, weak 1/2|tank burst
Dust cloud|Oc1|weak 1 all, armor 5/8|cloud wave
Spare plates|Oc1|armor 6/9, draw 1|plates+gear dots
Spiked hull|Oc1|armor 5/7, spikes 2/3|spikes plain
Take aim|Oc1|aim 8/11, draw 1|scope grid
Ricochet|Ac1|dmg 3/4 x3 rnd|shell*3 stars
Hold the line|Oc1|armor 6/8, [low] armor 6/8|bags+flag rays
Dig in|Ou1|armor 6/9, dug 1|bags+tank dots
Plating|Su1|plate 3/4|plates hex
Fortress gun|Au2|dmg 15/19, [armor8] dmg 8/11|barrel+shield burst
Scrap armor|Ou1|armor 2/3*hand|gear*3 dots
Spike field|Su1|spikes 3/5|spikes*2 grid
Siege mode|Su1|power 2/3|tank grid
Double up|Ou1|armor 1*armor, -once|shield*2 rays
Shoulder charge|Au1|dmg 7/9, weak 1, crack 1|fist+plates speed
Heavy shell|Au3|dmg 26/34|shell burst
Range finder|Au1|dmg 5/7, aim 5/7|scope+shell speed
Field repair|Ou1|heal 6/9, once|wrench plain
Sweep fire|Au1|dmg 8/11 all|barrel wave
War machine|Sr2|power 1, @turn power 1/2|tank rays
Living wall|Sr2/1|mod keep, plate 2|plates+heart rays
Landslide|Ar1|+armor 5, dmg 1*armor all|rock burst
Broadside|ArX|dmg 8/11 xfuel|barrel*3 burst
Bunker|Or2|armor 22/30, once|bunker rays
Grudge|Sr1|@hurt power 1, +ready|fist rays
Reserve tank|Or0|fuel 2, +draw 1, once|can rays`,
    pip: `
Zap|Ab1|dmg 6/9|bolt speed
Dodge roll|Ob1|armor 5/8|boot speed
Gun drone|Ob1|drone gun 3/5|drone plain
All together|Ob1|act 1, +draw 1|drone*3 rays
Shield drone|Oc1|drone shield 3/5|sdrone plain
Pair of drones|Oc2|drone gun 3/4, drone shield 3/4|drone+sdrone dots
Dive|Ac1|crash 5/7|drone burst
Cover fire|Ac1|dmg 6/8, armor 1/2*drones|drone+shield speed
Tune up|Oc1|boost 1, draw 1/2|wrench+drone dots
Static|Ac1|dmg 6/8, weak 1/2|bolt wave
Scan|Oc0|crack 1/2|radar grid
Swarm fire|Ac1|dmg 5/6, dmg 2/3 xdrones rnd|drone*2 burst
Quick turn|Oc1|armor 5/7, [drones2] armor 4/6|jet wave
Rewire|Oc1|draw 2/3|chip grid
Red dot|Ac0|dmg 3/5, aim 2/3|scope speed
Zap drone|Ou1|drone zap 2/3|drone+bolt grid
Scout drone|Ou1/0|drone scout 1|drone+eye dots
Signal tower|Su1|signal 1, +draw 1|tower wave
Big hive|Su1|mod slots 2, drone gun 2/4|crate+drone hex
Flash hack|Ou1|weak 2/3 all|chip+bolt burst
Overdrive|Ou2/1|act 2|drone+flame speed
Feedback|Au2|dmg 7/9*drones|bolt*3 burst
Backup battery|Ou0|fuel 1, draw 1/2, once|battery plain
Landing pad|Su1|@launch armor 3/4|sdrone hex
Firewall|Ou2|armor 12/16, weak 1|shield+chip grid
Long range|Au1|dmg 8/11, [crack] draw 1/2|laser speed
Quick launch|Ou0|drone gun 2/3, once|drone speed
Mothership|Sr2|drone gun 3/4, @turn drone gun 3|saucer rays
Takeover|Or2/1|stun 1, crack 2, once|chip+eye rays
Firework|Ar1|crashall 4/5, drone gun 3|drone*3 burst
Full squadron|Or3/2|drone gun 4, drone shield 4, drone zap 2, once|drone+sdrone rays
Perfect signal|Sr2|signal 2/3|tower rays
Sky beam|Ar3|dmg 12/16 all, act 1|saucer burst
Twice as big|Or2/1|double, once|drone+star rays`,
    ember: `
Flame jab|Ab1|dmg 6/9|fist speed
Heat shield|Ob1|armor 5/8|shield+flame plain
Burner|Ab1|dmg 9/12, heat 3|flame burst
Vent|Ob0|cool 3, armor 3/6|fan wave
Rocket fist|Ac2|dmg 15/20, heat 3|rocket+fist speed
Sparks|Ac1|dmg 3/4 x3 rnd, heat 2|star*3 dots
Warm up|Oc0|heat 3, draw 1/2|thermo wave
Boiling point|Ac1|dmg 4/7+1*heat|thermo burst
Cool head|Oc1|cool 3/4, armor 8/11|drop+shield wave
Quick jab|Ac0|dmg 3/5, [combo] draw 1|fist plain
Afterburner|Oc1|armor 5/8, [hot] draw 2|jet+flame speed
Hot steel|Oc1|armor 10/13, heat 3|plates+flame plain
Roundhouse|Ac1|dmg 7/10 all, heat 2|boot burst
Follow-up|Ac1|dmg 6/8, [combo] dmg 6/8|fist*2 speed
Slipstream|Oc1|armor 5/7, [combo] armor 5/7|boot wave
Heat sink|Su1|@over armor 10/14|fan+shield hex
Overload|Ou1|armor 5/9, heat 10|core burst
Fuse box|Su1|mod overdmg 8/12, heat 3|core+bolt hex
Fireproof|Su1|mod overself 8, armor 6/10|shield+flame hex
Engine roar|Ou1|power 1/2, heat 4|gear+flame rays
Steam cannon|Au1|dmg 3/4*heat, cool 10|barrel+cloud wave
Hot wire|Ou0|fuel 1/2, heat 4|battery+flame dots
Flurry|Au2|dmg 3/4 x5|fist*3 burst
Chain kick|Au0|dmg 3/4*attacks|boot*2 speed
Rhythm|Su1|@attack armor 2/3|fist+shield hex
Pressure valve|Su1|@turn cool 2 & armor 4/6|fan hex
Red line|Au1|dmg 8/11, [hot] crack 2|laser+flame speed
Reactor heart|Sr1|@over power 2/3 & armor 6|core+heart rays
Supernova|Ar3|dmg 20/26 all, heat 5|sun burst
Steady burn|Sr2/1|mod hot 3|flame rays
Hundred fists|ArX|dmg 5/6 x2fuel|fist*3 rays
Ice core|Or1|cool 10, armor 3/4*cooled|core+drop wave
Perfect form|Sr2|@turn aim 7/10|scope+star rays
Volcano|Sr2|@end heat 2 & dmg 5/7 all|rock+flame rays`,
    moss: `
Thorn|Ab1|dmg 6/9|spikes speed
Bark|Ob1|armor 5/8|root plain
Spore puff|Ob1|toxin 5/7|mush wave
Little bite|Ab1|dmg 4/6, grow 3|jaws plain
Toxic dart|Ac1|dmg 5/7, toxin 3/4|drop speed
Seed bag|Oc1|add sprout 2/3|seed*3 dots
Creeper|Ac1|dmg 6/8, grow 4/5|vine speed
Moss coat|Oc1|armor 5/7, grow 2/3|leaf+shield plain
Compost|Oc1|useup 1, draw 2/3|crate+leaf dots
Stinkweed|Oc1|toxin 3/5 all|flower wave
Sticky sap|Oc1|armor 5/7, weak 1/2|drop+shield dots
Leaf storm|Ac1|dmg 6/8 all, add sprout 1|leaf*3 speed
Root hold|Oc1|armor 8/11, keep|root+shield grid
Thistle|Ac0|dmg 3/4, toxin 1/2|flower speed
Drain|Ac2|dmg 10/14, heal 3/4, once|jaws+heart wave
Rot|Ou1/0|toxin 1*toxin, once|mush*2 hex
Mulch|Su1|@gone armor 3/4|leaf*2 hex
Poison ivy|Su1|@attack toxin 1/2|vine+drop hex
Greenhouse|Su1|mod grow 3/4, draw 1|leaf+sun hex
Overgrowth|Au2|dmg 14/18, grow 8/10|vine burst
Pollen burst|Au1|dmg 3/4 x2, [toxin] draw 2|flower+star burst
Symbiosis|Ou1|armor 3/6+1*toxin|mush+shield wave
Dig up|Ou1/0|fetch 1|seed+root dots
Meat eater|Au1|dmg 10/14, [kill] maxhp 3/4, once|jaws burst
Seed rain|Su1|add sprout 1/2, @turn add sprout 1|seed+cloud hex
Sour brew|Ou1|toxin 4/6, grow 2/3|flask wave
Shed leaves|Ou1|shed 8/10|leaf*3 wave
Old oak|Sr3/2|@turn armor 4 & power 1|tree rays
Plague cloud|Or2|toxin 7/10 all, once|mush+cloud burst
Sour soil|Sr2/1|mod toxinstay|flask+root rays
World root|Ar2|dmg 8/10 all, grow 5/6|root burst
Sunlight|Or1/0|fuel 2, draw 2, once|sun rays
Bloom|Or1|burst, -once|flower burst
Graft|Or0|copy 1, once, +keep|seed*2 rays`,
    all: `
Med pack|Oc1|heal 4/7, once|med plain
Rations|Oc0|draw 2/3, once|can dots
Flash can|Oc0|weak 1/2 all, once|bomb+star burst
Humvee|Ac1|dmg 6/9, draw 1|truck speed
Trench|Oc2|armor 10/14, dug 1|bags*2 grid
Toolbox|Oc1/0|tune 1, draw 1|crate+wrench dots
Can opener|Ac1|strip, dmg 8/11|blade+can speed
Smoke screen|Oc1|armor 5/8, weak 1|cloud*2 wave
Warning shot|Ac0|dmg 3/5, crack 1, once|shell+star speed
Black Hawk|Ou1|draw 3/4|heli speed
C-130 drop|Ou1|gift 2/3, once|plane+crate wave
Patriot|Ou2|bubble 1/2, once|rocket+shield grid
Leopard 2|Au2|dmg 12/16, armor 6/8|tank+leaf speed
HIMARS|Au2|dmg 12/16 all|truck+rocket burst
Night vision|Su2/1|mod hand 1|eye grid
Radar sweep|Ou1|crack 1/2 all, draw 1|radar wave
Field kitchen|Su1|@win heal 5/8|can+heart hex
Old radio|Su1/0|@card%4 draw 1|radio hex
Clean-up|Ou0|clean, draw 1/2|crate+star plain
Rail gun|Au2|dmg 16/21, keep|laser grid
Stand by|Ou1|armor 5/8, later 1|clock+shield plain
A-10 run|Ar2|dmg 3/4 x7 rnd|plane+shell burst
Abrams|Ar3|dmg 22/28, armor 12/16|tank+star rays
F-35|Ar2|dmg 13/17, crack 2/3, ready|jet rays
Night bomber|Ar3|dmg 26/34 all, once|bomb*3 burst
Master plan|Or1/0|echo 1, once|map rays
Power core|Sr2/1|mod fuel 1|core rays
Rift blade|Ar1|dmg 10/14, [kill] fuel 1 & draw 2|blade rays
Time stop|Or3/2|stun 1 all, once|clock rays
Medal of honor|Sr1|power 1/2, grit 1|medal rays`,
    // cards you never choose: made in a fight, or put there by enemies and bad luck
    junk: `
Sprout|At0|dmg 5/7, once|seed+leaf plain
Scrap|Jt-|fleet|gear plain
Slime|Jt1|once|drop plain
Cinder|Jt-|@held hurt 2|flame plain
Glitch|Jt-|@drawn fuel -1|chip plain
Old wound|Jt-||heart plain
Leaky pack|Jt-|@held hurt 1|can plain`
  };

  /* The words on the cards. Touch one and this is what you read. icon, short text, good or bad for whoever has it */
  PB.WORDS = {
    fuel: ['Fuel', '⛽', 'You pay cards with it. You get 3 new Fuel each turn.'],
    armor: ['Armor', '🛡', 'Stops damage. It’s gone at the start of your next turn.'],
    power: ['Power', '💪', 'Attacks deal this much more damage with each hit.', 1],
    grit: ['Grit', '🧱', 'Cards that give Armor give this much more.', 1],
    aim: ['Aim', '🎯', 'Your next Attack deals this much more damage. Then it’s gone.', 1],
    plate: ['Plating', '🔩', 'Get this much Armor at the end of each turn.', 1],
    spikes: ['Spikes', '🌵', 'Whoever hits it takes this much damage.', 1],
    dug: ['Dug in', '🚧', 'Your Armor stays for the next turn. Goes down by 1 each turn.', 1],
    signal: ['Signal', '📡', 'Your drones do this much more.', 1],
    bubble: ['Bubble', '🫧', 'The next hit does nothing. One hit takes one Bubble.', 1],
    regen: ['Repair', '🔧', 'Heals this much each turn, then goes down by 1.', 1],
    later: ['Standby', '🔋', 'Get this much more Fuel next turn.', 1],
    echo: ['Echo', '🔁', 'Your next card works twice.', 1],
    weak: ['Weak', '👎', 'Its attacks deal a quarter less damage. Goes down by 1 each turn.', 0],
    crack: ['Cracked', '💔', 'Attacks hurt it half more. Goes down by 1 each turn.', 0],
    rusty: ['Rusty', '🌧', 'Cards give you a quarter less Armor. Goes down by 1 each turn.', 0],
    toxin: ['Toxin', '☣', 'Loses this much health each turn, Armor doesn’t help. Then it goes down by 1.', 0],
    stun: ['Stunned', '💫', 'Skips its next turn.', 0],
    jam: ['Jammed', '📳', 'Draw this many cards less next turn.', 0],
    ghost: ['Ghost', '👻', 'Takes only half damage. Goes down by 1 each turn.', 1],
    heat: ['Heat', '🌡', 'From 5 Heat you’re Hot. At 10 Heat you overheat.'],
    hot: ['Hot', '🔥', 'With 5 or more Heat your attacks deal 3 more damage with each hit.'],
    over: ['Overheat', '🌋', 'At 10 Heat: 12 damage to all enemies and 8 to you. Armor helps. Then Heat is 0 again.'],
    drone: ['Drones', '🚁', 'Each drone does its thing at the end of your turn. There’s room for 4. If you launch one more, the oldest crashes into an enemy for 2 times its number.'],
    grow: ['Grow', '🌱', 'Each time you play this card, its first number grows by this much until the fight ends.'],
    combo: ['Combo', '👊', 'Works if you already played an Attack this turn.'],
    once: ['Once', '✖', 'You can play it once in each fight. Then it’s used up.'],
    keep: ['Keep', '📌', 'Stays in your hand at the end of your turn.'],
    ready: ['Ready', '🏁', 'Is always in your first hand.'],
    fleet: ['Fleeting', '💨', 'If it’s in your hand at the end of your turn, it’s used up.'],
    sprout: ['Sprout', '🌿', 'A card for 0 Fuel: deal 5 damage. Once.'],
    junk: ['Junk', '🗑', 'Useless cards that get in your way. They’re gone after the fight.'],
    system: ['System', '⚛', 'Works for the whole fight as soon as you play it.'],
    order: ['Order', '📣', 'Blue cards: Armor, help and tricks.'],
    attack: ['Attack', '⚔', 'Red cards that deal damage.']
  };

  PB.idOf = name => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  PB.CARDS = {};
  for (const who in LINES) for (const line of LINES[who].trim().split('\n')) {
    const [name, code, fx, art] = line.split('|'), m = /^(\w)(\w)(.*)$/.exec(code), cost = m[3].split('/');
    PB.CARDS[PB.idOf(name)] = { id: PB.idOf(name), name, who, type: m[1], rar: m[2], cost: cost[0], costU: cost[1] || cost[0], src: fx, art };
  }
}
