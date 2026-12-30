'use strict';
/* Pocket Brigade: turns the data lines into short sentences. Words in <u data-w> can be touched, then they explain themselves. */
globalThis.PB = globalThis.PB || {};
{
  const PB = globalThis.PB, CARDS = PB.CARDS;
  const W = PB.word = (k, t) => `<u data-w="${k}">${t || PB.WORDS[k][0]}</u>`;
  const B = (v, base) => `<b${base === undefined || v === base ? '' : v > base ? ' class="hi"' : ' class="lo"'}>${v}</b>`;
  const s = (n, a, b) => n + ' ' + (n === '<b>1</b>' || n === '1' || n === 1 ? a : b || a + 's');
  const ord = n => n + (n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');
  const SRC = { heat: () => W('heat') + ' you have', drones: () => 'drone you have', hand: () => 'other card in your hand', attacks: () => 'Attack you played before it this turn', toxin: () => W('toxin') + ' it has', cooled: () => W('heat') + ' you lost', armor: () => W('armor') + ' you have' };
  const KIND = { gun: n => `a gun drone: ${n} damage each turn`, shield: n => `a shield drone: ${n} ${W('armor')} each turn`, zap: n => `a zap drone: ${n} damage to all each turn`, scout: () => 'a scout drone: draws 1 more card each turn' };
  const TOYOU = /^(weak|crack|rusty|toxin|stun|jam|leak)$/, OWN = /^(power|grit|aim|plate|spikes|dug|signal|bubble|later|echo|regen|ghost)$/;
  // the number of one part, with everything that changes it right now (then it's green or red)
  function N(o, x) {
    const base = (x.up ? o.nu : o.n) + (x.grow && o === x.main ? x.grow : 0);
    if (x.F && o.op === 'dmg') { const c = { attack: x.attack, aim: x.aim, bonus: x.bonus }; return B(PB.amount(x.F, x.F.me, o.to ? null : x.F.foes[x.tgt], base, c, !x.used && !!x.aim), x.up ? o.nu : o.n); }
    if (x.F && o.op === 'armor' && x.card) return B(Math.floor((base + (x.F.me.s.grit || 0)) * (x.F.me.s.rusty ? .75 : 1)), x.up ? o.nu : o.n);
    return B(base, x.up && o.nu !== o.n ? o.n : base === (x.up ? o.nu : o.n) ? undefined : o.n);
  }
  const SAY = {
    dmg(o, x) {
      const t = o.t ? (x.up ? o.tu : o.t) : 1, per = x.up ? o.peru : o.per, to = o.to === 'all' ? ' to all enemies' : o.to === 'rnd' ? (t > 1 && !o.tsrc ? ', each time to a random enemy' : ' to a random enemy') : '';
      if (o.tsrc === 'fuel') return `Use up all your ${W('fuel')}. For each, deal ${N(o, x)} damage${t > 1 ? ' ' + t + ' times' : ''}${to}`;
      if (o.tsrc) return `For each ${SRC[o.tsrc]()}, deal ${N(o, x)} damage${to}`;
      const base = o.n || o.nu, now = x.F && o.per ? ` (now ${B(PB.amount(x.F, x.F.me, o.to ? null : x.F.foes[x.tgt], PB.val(x.F, o, { up: x.up, tgt: x.tgt, look: 1, grow: x.grow, main: x.main }), { attack: x.attack, aim: x.aim, bonus: x.bonus }, !!x.aim))})` : '';
      return (o.per ? base ? `Deal ${N(o, x)} damage, plus ${per} for each ${SRC[o.src]()}` : per === 1 ? `Deal as much damage as you have ${W('armor')}` : `Deal ${B(per, o.per)} damage for each ${SRC[o.src]()}` : `Deal ${N(o, x)} damage`) + (t > 1 ? ' ' + B(t, o.t) + ' times' : '') + to + now;
    },
    armor(o, x) { const per = x.up ? o.peru : o.per; if (o.src === 'armor') return `Double your ${W('armor')}`; if (o.per && !o.n && !o.nu) return `Get ${B(per, o.per)} ${W('armor')} for each ${SRC[o.src]()}`; return `Get ${N(o, x)} ${W('armor')}` + (o.per ? `, plus ${per} for each ${SRC[o.src]()}` : ''); },
    draw: (o, x) => 'Draw ' + s(N(o, x), 'card'), fuel: (o, x) => o.n < 0 ? 'Lose ' + -o.n + ' ' + W('fuel') : `Get ${N(o, x)} ${W('fuel')}`,
    heat: (o, x) => `Get ${N(o, x)} ${W('heat')}`, cool: (o, x) => o.n >= 10 ? `Lose all your ${W('heat')}` : `Lose ${N(o, x)} ${W('heat')}`,
    drone: (o, x) => 'Launch ' + KIND[o.arg](N(o, x)), act: o => `All your ${W('drone', 'drones')} act now` + (o.n > 1 ? ' <b>' + o.n + '</b> times' : ''),
    crash: (o, x) => `Your oldest ${W('drone', 'drone')} crashes into the enemy: ${N(o, x)} times its number as damage`, crashall: (o, x) => `All your ${W('drone', 'drones')} crash into random enemies: ${N(o, x)} times their numbers as damage`,
    boost: (o, x) => `All your ${W('drone', 'drones')} get +${N(o, x)}`, double: () => `Double the numbers of all your ${W('drone', 'drones')}`,
    add: (o, x) => `Put ${N(o, x)} ${W('sprout', o.n > 1 || x.up && o.nu > 1 ? 'Sprouts' : 'Sprout')} into your hand`, useup: () => 'Use up another card from your hand', fetch: () => 'Take a card from the discard pile', tune: () => 'Upgrade a card in your hand for this fight', copy: () => 'Copy a card in your hand',
    gift: (o, x) => `Get ${N(o, x)} random cards. They cost 0 this turn`, clean: () => `Use up all ${W('junk')} in your hand. Draw a card for each`, shed: (o, x) => `Use up your whole hand. Get ${N(o, x)} ${W('armor')} for each card`, strip: () => `Break its ${W('armor')}`, burst: () => `It loses as much health as it has ${W('toxin')}`,
    heal: (o, x) => 'Heal ' + N(o, x), maxhp: (o, x) => `Get ${N(o, x)} more max health for good`, hurt: (o, x) => `Lose ${N(o, x)} health`, stun: o => (o.to === 'all' ? 'All enemies are ' : 'The enemy is ') + W('stun'), echo: () => `Your next card works twice`, later: (o, x) => `Get ${N(o, x)} more ${W('fuel')} next turn`
  };
  const FOESAY = {   // the same for enemies: "Deals 6 damage"
    dmg: (o, x) => `Deals ${x.F ? B(PB.amount(x.F, x.f, x.F.me, o.n, {}, !!x.f.s.aim)) : B(o.n)} damage` + (o.t > 1 ? ' ' + o.t + ' times' : ''), armor: o => (o.to ? 'All of them get ' : 'Gets ') + o.n + ' ' + W('armor'), heal: o => (o.to ? 'Heals all of them by ' : 'Heals ') + o.n,
    add: o => `Puts ${o.n} ${CARDS[o.arg].name} (${W('junk')}) into your pile`, call: o => `Calls ${o.n} ${PB.FOES[o.arg].name}` + (o.n > 1 ? 's' : ''), split: o => `Turns into ${o.n} ${PB.FOES[o.arg].name}s`, die: () => 'Then it’s gone', zapdrone: () => 'Takes down a drone'
  };
  const T1 = { attack: 'Attack', order: 'Order', card: 'card', system: 'System', launch: 'drone', gone: 'card', over: 'overheating' };
  const TRIG = o => o.every ? (o.trig === 'turn' ? `Every ${ord(o.every)} turn, ` : o.trig === 'gone' ? `Every ${ord(o.every)} card you use up: ` : `Every ${ord(o.every)} ${T1[o.trig]} you ${o.trig === 'launch' ? 'launch' : 'play'}: `)
    : ({ turn: o.at === 1 ? 'On your first turn, ' : o.at ? `On turn ${o.at}, ` : 'At the start of each turn, ', end: 'At the end of each turn, ', start: 'At the start of each fight, ', win: 'After each fight you win, ', attack: 'Each time you play an Attack, ', order: 'Each time you play an Order, ', card: 'Each time you play a card, ', system: 'Each time you play a System, ',
      gone: 'Each time a card is used up, ', over: `Each time you ${W('over', 'overheat')}, `, hurt: o.at ? 'The first time you lose health in a fight, ' : 'Each time you lose health, ', launch: 'Each time you launch a drone, ', kill: 'Each time you beat an enemy, ', junk: 'Each time you draw Junk, ', held: 'If it’s in your hand at the end of your turn, ', drawn: 'When you draw it, ',
      half: 'At half health, ', death: 'When it’s beaten, ', friend: 'When its friend is beaten, ', hit: 'Each time you hit it, ' })[o.trig];
  const COND = { combo: () => W('combo') + ': ', hot: () => `If you’re ${W('hot')}, `, low: () => 'If you have half of your health or less, ', kill: () => 'If that beats an enemy, ', weak: () => `If it’s ${W('weak')}, `, crack: () => `If it’s ${W('crack')}, `, toxin: () => `If it has ${W('toxin')}, ` };
  const cond = k => { const m = /^(\D+)(\d+)$/.exec(k); return m ? `If you have ${m[2]} or more ${m[1] === 'drones' ? 'drones' : W(m[1])}, ` : COND[k](); };
  // rules that stay changed. ✏️ EDIT: the texts
  const MODS = {
    keep: () => `Your ${W('armor')} stays from turn to turn`, slots: n => `Room for ${n} more ${W('drone', 'drones')}`, overdmg: n => `${W('over', 'Overheating')} deals ${n} more damage to enemies`, overself: n => `${W('over', 'Overheating')} hurts you ${n} less`, hot: n => `Being ${W('hot')} gives ${n} more damage`, grow: n => `Cards with ${W('grow')} grow ${n} more`,
    toxinstay: () => `${W('toxin')} on enemies never goes down`, toxinplus: n => `Each time you give ${W('toxin')}, give ${n} more`, hand: n => `Draw ${s(n, 'more card', 'more cards')} each turn`, fuel: n => `Get ${n} more ${W('fuel')} each turn`, keeparmor: n => `Up to ${n} ${W('armor')} stays for the next turn`, fuelkeep: () => `${W('fuel')} you don’t use stays for the next turn`,
    handkeep: () => 'You keep the cards in your hand at the end of your turn', zerodmg: n => `Attacks that cost 0 deal ${n} more damage`, bigdmg: n => `Attacks that cost 2 or more deal ${n} more damage`, maxhit: n => `One hit can never take more than ${n} health`, revive: n => `Once in an adventure: when you’re beaten, get up again with ${n}% health`,
    bolts: n => `Fights give ${n}% more bolts`, shop: n => `Everything at the trader costs ${n}% less`, rest: n => `Resting at a camp heals ${n} more`, dig: () => 'At camps you can dig for a gadget', train2: () => 'Training at a camp upgrades 2 cards', choice: n => `Choose from ${n} more card after fights`, bag: n => `Room for ${n} more supplies`,
    foehp: n => `But enemies have ${n}% more health`, elite2: () => 'Elites drop 2 gadgets', norest: () => 'But you can’t rest at camps', nobolts: () => 'But you find no more bolts', foepower: n => `But enemies start with ${n} ${W('power')}`, evade: n => `Heal ${n} each time you enter a strange place`
  };
  const GETS = { cards: n => `Start with ${n} more random cards`, maxhp: n => `Get ${n} more max health`, bolts: n => `Get ${n} bolts right away`, upgrade: n => `Upgrade ${n} random cards right away`, remove: n => `Remove ${n} cards from your deck`, scrap: n => `But you get ${n} Old wound card`, supply: n => `Get ${n} random supplies`, losehp: n => `But you lose ${n} max health` };
  const low = t => t[0] === '<' ? t : t[0].toLowerCase() + t.slice(1);
  function part(o, x) {
    if (o.only !== undefined && o.only !== (x.up ? 1 : 0)) return '';
    if (o.op === 'on') { const p = o.fx.map(y => part(y, { ...x, card: null, attack: false })).filter(Boolean); return TRIG(o) + p.map(low).join(' and '); }
    if (o.op === 'if') return cond(o.cond) + o.fx.map(y => part(y, x)).map(low).join(' and ');
    if (o.op === 'mod') return MODS[o.arg](x.up ? o.nu : o.n);
    if (o.op === 'get') return GETS[o.arg](o.n);
    if (o.op === 'grow') return `${W('grow')} ${B((x.up ? o.nu : o.n) + (x.F ? x.F.mods.grow || 0 : 0), o.n)}`;
    if (o.op === 'once' || o.op === 'keep' || o.op === 'ready' || o.op === 'fleet') return W(o.op);
    if (x.foe) { if (FOESAY[o.op]) return FOESAY[o.op](o, x); if (TOYOU.test(o.op)) return `You get ${o.n} ${W(o.op === 'leak' ? 'fuel' : o.op, o.op === 'leak' ? 'Fuel less next turn' : 0)}`; if (OWN.test(o.op)) return (o.to ? 'All of them get ' : 'Gets ') + o.n + ' ' + W(o.op); }
    if (o.op === 'toxin' && o.src) return `Double its ${W('toxin')}`;
    if (SAY[o.op]) { const t = SAY[o.op](o, x); if (o.op === 'dmg') x.used = 1; return t; }
    if (TOYOU.test(o.op)) return (o.to === 'all' ? 'All enemies get ' : o.to === 'rnd' ? 'A random enemy gets ' : 'The enemy gets ') + N(o, x) + ' ' + W(o.op);
    if (OWN.test(o.op)) return `Get ${N(o, x)} ${W(o.op)}`;
    return '';
  }
  const join = l => l.filter(Boolean).map(t => t + '.').join(' ');
  // text of a card. F: the fight (then the numbers are the real ones of this moment)
  PB.text = (card, F, tgt) => {
    const d = CARDS[card.c], cost = F ? PB.cost(F, card) : 1, attack = d.type === 'A';
    const x = { card, up: card.u, F, tgt, attack, aim: attack && F ? F.me.s.aim || 0 : 0, grow: card.g || 0, main: PB.fx(d.src).find(o => /^(dmg|armor|toxin)$/.test(o.op)), bonus: F && attack ? (cost === 0 ? F.mods.zerodmg || 0 : cost >= 2 ? F.mods.bigdmg || 0 : 0) : 0 };
    const t = join(PB.fx(d.src).map(o => part(o, x))); return (cost === null || d.cost === '-' ? 'Can’t be played. ' : '') + t;
  };
  PB.fxText = list => join(list.map(o => part(o, {})));
  PB.moveText = (F, f, m) => join(m.fx.map(o => part(o, { foe: 1, F: F, f })));
  PB.pasText = d => join(d.pas.map(o => part(o, { foe: 1 })));
  PB.wordsIn = html => [...new Set([...html.matchAll(/data-w="(\w+)"/g)].map(m => m[1]))];
  PB.plain = html => html.replace(/<[^>]+>/g, '');
}
