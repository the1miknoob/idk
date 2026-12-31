'use strict';
// Wildglow, part 8: every thing you can carry, how to make it, what it does. Also what chests hold, what creatures leave and what villagers trade.
(root => {
  const WG = root.WG, { BLOCKS, ID } = WG, ITEM = WG.ITEM = {};
  // key | name | drawing:colors | what it does
  // ✏️ EDIT: names, food values (20 is a full belly), colors
  const LIST = `
stick|Stick|stick:#9a6a45|
fiber|Plant fiber|fiber:#8fbf5a|
spark|Spark|spark:#ffe27a:#ffc53d|tip=Light in your hand. Lamps need it, and the old lamps too.
coal|Coal|lump:#454b60|
copperore|Raw copper|lump:#ef8a4c|
ironore|Raw iron|lump:#e8cdbb|
starore|Raw star ore|lump:#9fd0ff|
copperbar|Copper bar|bar:#ef9a5f|
ironbar|Iron bar|bar:#d9dde8|
starbar|Star bar|bar:#86bdff|
zapdust|Zap dust|dust:#4be0d0|tip=Carries power in machines.
amber|Amber|gem:#ffc53d|tip=Holds light for a long time.
crystal|Crystal|gem:#ff8fd8|
wooltuft|Wool|puff:#f5f2ea|
rope|Rope|rope:#d6a368|
thread|Thread|thread:#c9d4ff|
shell|Hard shell|shell:#8fa3b8|
feather|Feather|feather:#ffffff|
frostcore|Frost core|core:#7cc4f0:#e6f7ff|
embercore|Ember core|core:#e8551c:#ffd75e|
dust|Hush dust|dust:#7a68a8|tip=What is left when a Hush creature bursts.
gear|Gear|gear:#ef9a5f|
flour|Flour|sack:#f3ead8:#e0b47f|
melonseed|Melon seeds|seeds:#f5b83d|plant=melon
berries|Berries|berries:#e2447a:#4f9e46|food=3
puffapple|Puff apple|fruit:#ef5b5b:#4f9e46|food=4
palmnut|Palm nut|egg:#a5713d|food=4
egg|Egg|egg:#fbf3e2|food=2
fish|Fish|fish:#6fa9e8|food=2
slice|Melon slice|slice:#ff8a5c:#4f9e46|food=4
roastfish|Roast fish|fish:#d98a4a|food=8
roastroot|Roast sunroot|skewer:#ff8a3d:#ffb35c|food=8
bread|Bread|bread:#dba25c|food=9
soup|Mushroom soup|bowl:#9a6a45:#e8c89a:#b3703f|food=10
pie|Berry pie|pie:#dba25c:#b9803f:#e2447a|food=13
stew|Bean stew|bowl:#d06a53:#c98a4a:#7fb2ff|food=13
hotpot|Fire skewer|skewer:#f0402f:#ff8a3d|food=9 warm=60
omelet|Omelet|pie:#ffd75e:#f3a71f:#6cc24a|food=9
salad|Fruit bowl|bowl:#cf9f69:#ef5b5b:#6cc24a|food=11
cake|Glow cake|cake:#ffd9a8:#e2447a|food=20 heal=6
tea|Glow tea|potion:#ffd75e|food=2 see=180 tip=You see well in the dark for 3 minutes.
swift|Swift tea|potion:#5fd6c0|food=2 fast=90 tip=You run faster for a while.
salve|Sun salve|potion:#ff8fb8|heal=10 tip=Heals 5 hearts at once.
bomb|Dust bomb|bomb:#7a68a8:#ff8a2b|throw=bomb tip=Throw it and step back. Breaks soft rock.
arrow|Arrow|arrow:#d9dde8|
sparkarrow|Spark arrow|arrow:#ffd75e|tip=Lights up what it hits.
bucket|Bucket|bucket:#c3cbd8:#8792aa|use=bucket stack=1
waterbucket|Water bucket|bucket:#c3cbd8:#3fa9e0|use=pour stack=1
rake|Rake|hoe:#97a2b8|use=rake stack=1 tip=Turns grass into garden soil.
shears|Shears|shears:#d9dde8:#e5565a|use=shears stack=1 tip=Cuts wool from Mops. It doesn't hurt.
rod|Fishing rod|rod:#9a6a45:#e5565a|use=rod stack=1
hook|Rope hook|hook:#d9dde8:#d6a368|use=hook stack=1 tip=Pulls you to where it lands.
spy|Spyglass|spy:#d6a368:#7d5236|use=spy stack=1
boat|Boat|boat|use=boat stack=1
cart|Cart|cart:#8fa3b8|use=cart stack=1
whistle|Pet whistle|bell:#f7cd46|use=whistle stack=1 tip=Calls your animals.
bow|Bow|bow:#9a6a45|gun=bow dmg=6 cd=.7 stack=1 tip=Hold to pull, let go to shoot.
starbow|Star bow|bow:#86bdff|gun=bow dmg=12 cd=.6 stack=1
staff|Spark staff|staff:#ffc53d|gun=staff dmg=5 cd=.35 stack=1 tip=Throws sparks from your bag. They light the way.
lampcap|Lamp cap|cap:#e0a030:#ffe27a|wear=head def=1 perk=lamp stack=1 tip=Light wherever you go.
divemask|Dive mask|mask:#3f8de0:#cfeeff|wear=head def=1 perk=dive stack=1 tip=Breathe under water.
featherboots|Feather boots|boots:#f3f6ff|wear=feet def=1 perk=soft stack=1 tip=No fall ever hurts.
embercloak|Ember cloak|cloak:#d6452b:#ffc53d|wear=body def=3 perk=fire stack=1 tip=Ember can't burn you.
glider|Leaf glider|glider:#6cc24a|wear=back perk=glide stack=1 tip=Hold jump in the air to glide.
woodshield|Wooden shield|shield:#cf9f69:#a97a49|wear=arm def=2 stack=1
ironshield|Iron shield|shield:#d9dde8:#5b95e6|wear=arm def=4 stack=1
mudpie|Mud pie|pie:#7a5f48:#5e4a39:#e2447a|call=mumble tip=Old Mumble in the marsh loves this.
hotnut|Fire nut|egg:#f0402f|call=grindle tip=Something in the red canyon would wake up for this.
silverbell|Silver bell|bell:#e6ecff|call=owl tip=Ring it on the pale peaks.
coldheart|Cold heart|core:#4f8be8:#dff3ff|call=kiln tip=The Kiln King in the ash land hates it.
lastlight|Last light|core:#ffc53d:#ffffff|call=hush tip=For the Hush itself, far below the mushrooms.`.trim().split('\n');
  const put = (key, name, art, x = {}) => { ITEM[key] = Object.assign({ key, name, art, stack: 99 }, x); };
  for (const l of LIST) { const [key, name, art, more = ''] = l.split('|'), x = {}; const t = more.indexOf('tip='); if (t >= 0) x.tip = more.slice(t + 4); for (const p of (t >= 0 ? more.slice(0, t) : more).split(' ').filter(Boolean)) { const [k, v] = p.split('='); x[k] = isNaN(v) ? v : +v; } put(key, name, art, x); }
  // tools, weapons and armor in five materials
  const MAT = [['wood', 'Wooden', '#cf9f69'], ['stone', 'Stone', '#97a2b8'], ['copper', 'Copper', '#ef9a5f'], ['iron', 'Iron', '#d9dde8'], ['star', 'Star', '#86bdff']];
  MAT.forEach(([m, n, c], i) => {
    const t = { tier: i + 1, stack: 1 }; put(m + 'axe', n + ' axe', 'axe:' + c, { tool: 'axe', dmg: [2, 3, 4, 5, 7][i], cd: .6, ...t }); put(m + 'pick', n + ' pick', 'pick:' + c, { tool: 'pick', dmg: [2, 2, 3, 4, 5][i], cd: .5, ...t }); put(m + 'spade', n + ' spade', 'spade:' + c, { tool: 'spade', dmg: [1, 2, 2, 3, 4][i], cd: .5, ...t });
    put(m + 'sword', n + ' sword', 'sword:' + c + ':#ffc53d', { gun: 'sword', dmg: [3, 4, 6, 8, 12][i], cd: .36, reach: 3.4, ...t, tip: 'Quick. Good against many at once.' }); put(m + 'hammer', n + ' hammer', 'hammer:' + c, { gun: 'hammer', dmg: [5, 7, 10, 14, 20][i], cd: .95, reach: 3.2, knock: 2.4, ...t, tip: 'Slow and strong. Breaks shells and throws back.' }); put(m + 'spear', n + ' spear', 'spear:' + c, { gun: 'spear', dmg: [3, 4, 5, 7, 10][i], cd: .55, reach: 5, ...t, tip: 'Long. Hits before they can reach you.' });
  });
  [['woven', 'Woven', '#8fbf5a', [1, 1, 1]], ['copper', 'Copper', '#ef9a5f', [2, 3, 2]], ['iron', 'Iron', '#d9dde8', [3, 5, 3]], ['star', 'Star', '#86bdff', [4, 7, 4]]].forEach(([m, n, c, d]) => [['helm', 'hat', 'head'], ['vest', 'vest', 'body'], ['boots', 'boots', 'feet']].forEach(([k, w, s], i) => put(m + k, n + ' ' + w, k + ':' + c, { wear: s, def: d[i], stack: 1 })));
  for (const b of BLOCKS) if (b.id && !ITEM[b.key]) ITEM[b.key] = { key: b.key, name: b.name, block: b.id, stack: 99 };
  ITEM.nest.tip = 'Sleep here at night. You also wake up here if you fall.'; ITEM.stick_.tip = 'Light. Wakes a small piece of land.'; ITEM.lamp.tip = 'Wakes the land 10 blocks around it.'; ITEM.sunlamp.tip = 'Wakes the land 18 blocks around it.'; ITEM.lantern2.tip = 'Wakes the land 26 blocks around it.'; ITEM.mirror.tip = 'Catches a spark every morning.';
  // what counts as "any plank" and so on
  const GROUP = WG.GROUP = { plank: ['Any planks', BLOCKS.filter(b => /^plank/.test(b.key)).map(b => b.key)], log: ['Any log', BLOCKS.filter(b => /^log|^stem$/.test(b.key)).map(b => b.key)], rock: ['Any stone', ['stone', 'slate', 'redrock', 'pale', 'deep', 'mossy', 'cobble']], flower: ['Any flower', ['redbell', 'sunny', 'bluebud', 'snowdrop']], fruit: ['Any fruit', ['berries', 'puffapple', 'palmnut', 'slice']], leaf: ['Any leaves', BLOCKS.filter(b => /^leaf/.test(b.key)).map(b => b.key)], shroom: ['Any mushroom', ['shroom', 'glowcap']] };
  WG.STATION = { '-': ['By hand', null], b: ['Workbench', 'bench'], k: ['Kiln', 'kiln'], p: ['Cooking pot', 'pot'], a: ['Anvil', 'anvil'], g: ['Gear bench', 'gears'] };

  // what you make | where | from what.   # means any of a group
  // ✏️ EDIT: prices of everything. A test walks the whole list and tells if something can't be reached.
  const R = [], rec = (out, st, from, cat) => { const [k, n] = out.split('*'); R.push({ i: R.length, out: k, n: +(n || 1), st, cat, from: from.split(' ').map(f => { const [a, c] = f.split('*'); return [a, +(c || 1)]; }) }); };
  const add = (cat, t) => t.trim().split('\n').forEach(l => { const [o, s, f] = l.split('|'); rec(o, s, f, cat); });
  for (const w of ['puff', 'tall', 'pine', 'palm', 'rose', 'willow', 'ash']) rec('plank' + w + '*4', '-', 'log' + w, 'Build');
  add('Tools', `
stick*4|-|#plank*2
bench|-|#plank*4
rope|-|fiber*3
rake|b|stick*2 #rock*2
kiln|b|#rock*8 clay*2
pot|b|#rock*5 copperbar
anvil|b|copperbar*4 #rock*4
gears|b|copperbar*3 #plank*4 gear*2
gear*2|a|copperbar
copperbar|k|copperore coal
ironbar|k|ironore coal
starbar|a|starore*2 amber coal*2
thread*2|b|fiber*4
bucket|a|ironbar*2
shears|a|ironbar stick
shears|b|copperbar*2 stick
rod|b|stick*3 thread*2
hook|a|ironbar rope*3
spy|b|glass*2 copperbar
boat|b|#plank*6
cart|g|ironbar*3 gear*2
whistle|a|copperbar feather
chest|b|#plank*6
nest|-|#plank*2 wool*2
nest|-|fiber*8 #leaf*4`);
  MAT.forEach(([m], i) => { const s = ['b', 'b', 'a', 'a', 'a'][i], q = ['#plank', '#rock', 'copperbar', 'ironbar', 'starbar'][i]; for (const [t, n, k] of [['pick', 3, 2], ['axe', 3, 2], ['spade', 1, 2]]) rec(m + t, i ? s : '-', q + '*' + n + ' stick*' + k, 'Tools'); for (const [t, n, k] of [['sword', 2, 1], ['hammer', 5, 2], ['spear', 1, 3]]) rec(m + t, i ? s : '-', q + '*' + n + ' stick*' + k, 'Fight'); });
  for (const [k, n] of [['helm', 3], ['vest', 5], ['boots', 2]]) { rec('woven' + k, '-', 'fiber*' + n * 2, 'Fight'); for (const m of ['copper', 'iron', 'star']) rec(m + k, 'a', m + 'bar*' + n, 'Fight'); }
  add('Fight', `
bow|b|stick*3 thread*2
starbow|a|starbar*2 thread*4 crystal
arrow*8|b|stick*2 #rock feather
arrow*8|b|stick*2 #rock fiber*2
sparkarrow*6|b|arrow*6 spark
staff|a|copperbar*2 amber spark*4
bomb*3|b|dust*2 coal*2 rope
woodshield|b|#plank*6 rope
ironshield|a|ironbar*4 #plank*2
lampcap|b|wool amber spark*2
divemask|a|glass*2 copperbar*2 rope
featherboots|b|feather*6 wool*2
embercloak|b|embercore*3 wool*4 thread*2
glider|b|#leaf*12 stick*6 thread*4
salve*2|p|#flower*3 spark
mudpie|p|mud*3 #shroom*3 berries*3
hotnut|p|palmnut*2 pepper*3 amber
silverbell|a|ironbar*4 feather*2 spark*3
coldheart|a|frostcore*3 ice*6 crystal*2
lastlight|a|starbar*2 amber*3 spark*10`);
  add('Light', `
stick_*4|-|stick coal
stick_*3|-|stick spark
paper*2|b|fiber*4 stick spark
lamp|b|glass copperbar spark*2
sunlamp|b|glass*2 copperbar*3 amber spark*4
lantern2|a|starbar crystal*2 spark*8
mirror|g|glass*3 amber*2 copperbar*2
capblue*2|b|glowcap*3 #plank
amberblock|a|amber*4
crystalblock|a|crystal*4
starblock|a|starbar*2 crystal*2`);
  add('Food', `
roastfish|k|fish coal
roastroot*2|k|root*2 coal
flour|b|grain*2
bread|k|flour coal
soup|p|#shroom*3 root
pie|p|flour berries*3 egg
stew|p|bean*2 root berries
hotpot|p|pepper root
omelet|p|egg*2 #shroom
salad|p|#fruit*4
cake|p|flour*2 egg*2 spark #fruit*2
tea|p|glowcap*2 #flower
swift|p|bluebud*2 pepper spark
slice*4|-|melon
melonseed*2|-|slice`);
  add('Machines', `
wire*8|b|copperbar zapdust
lever|b|stick #rock
button|b|#rock zapdust
plate|b|#rock*2 zapdust
door*2|b|#plank*4
irondoor*2|a|ironbar*3 zapdust
siglamp|g|glass copperbar zapdust
eye|g|glass zapdust*2 copperbar
ticker|g|gear*2 zapdust*2
flipper|g|gear zapdust*2 copperbar
mover|g|ironbar*2 gear*2 zapdust*2
fan|g|copperbar*2 gear zapdust
reaper|g|ironbar*2 gear*2 zapdust*2 shears
bell|a|copperbar*3
spring|b|wool shell zapdust
rail*12|a|ironbar*2 stick*2
fastrail*4|a|copperbar*2 zapdust stick`);
  add('Build', `
brick*4|b|stone*4
brickslate*4|b|slate*4
brickdeep*4|b|deep*4
brickred*4|k|clay*4 coal
bricksand*4|k|sand*4 coal
bricksnow*4|-|snow*4
brickmoss*4|b|stone*4 #leaf
mossy*2|b|stone*2 #leaf
smooth*4|k|stone*4 coal
smoothslate*4|k|slate*4 coal
cobble*4|b|stone*4
glass*4|k|sand*4 coal
thatch*4|b|fiber*4 grain
thatch*2|b|fiber*6
wicker*4|b|stick*6
crate*2|b|#plank*4
books*2|b|#plank*4 fiber*3
hedge*4|b|#leaf*4 stick
roofred*6|k|clay*3 redbell
roofblue*6|k|clay*3 bluebud
roofgreen*6|k|clay*3 #leaf
tilered*4|k|clay*2 sand redbell
tileblue*4|k|clay*2 sand bluebud
copperblock|a|copperbar*4
ironblock|a|ironbar*4
wool|-|wooltuft*3
wool|-|fluff*3
quilt*4|b|wool*4 thread
ladder*4|b|stick*5
sign*2|b|#plank*2 stick
table|b|#plank*3
stool*2|b|#plank*2 fiber*2
flowerpot*2|k|clay*2 coal
s_puff|-|leafpuff*4
s_tall|-|leaftall*4
s_pine|-|leafpine*4
s_palm|-|leafpalm*4
s_rose|-|leafrose*4
s_willow|-|leafwillow*4`);
  const DYE = [['red', 'redbell'], ['gold', 'sunny'], ['green', '#leaf'], ['blue', 'bluebud']]; for (const [c, d] of DYE) { rec('wool' + c + '*4', 'b', 'wool*4 ' + d, 'Build'); rec('glass' + c + '*4', 'k', 'glass*4 ' + d, 'Build'); }
  add('Build', `
woolorange*4|b|wool*4 root
woolpurple*4|b|wool*4 berries*2
wooldark*4|b|wool*4 coal
glasspink*4|k|glass*4 berries*2
plaster*4|k|clay*2 sand*2 coal
plasterpeach*4|b|plaster*4 root
plastergold*4|b|plaster*4 sunny
plastermint*4|b|plaster*4 #leaf
plastersky*4|b|plaster*4 bluebud
plasterlilac*4|b|plaster*4 berries`);
  WG.RECIPES = R;
  // everything free building offers, in the order of the book
  WG.ALLBLOCKS = BLOCKS.filter(b => b.id && !['floor', 'arm', 'heart', 'townlamp', 'altar', 'bush', 'ember', 'hush'].includes(b.key)).map(b => b.key);

  // what comes out of things: block key → [thing, how many, chance]
  WG.DROPS = { tuft: [['fiber', 1, .7]], ferny: [['fiber', 1, .8]], dry: [['stick', 1, 1]], berry: [['berries', 2, 1]], grain: [['grain', 3, 1]], root: [['root', 3, 1]], bean: [['bean', 3, 1]], fluff: [['fluff', 3, 1]], pepper: [['pepper', 3, 1]], s_melon: [['melonseed', 1, 1]], bloom: [['spark', 2, 1]], ember: [], spike: [['fiber', 2, 1]], floor: [], ice: [['ice', 1, 1]] };
  for (const [l, f] of [['puff', 'puffapple'], ['palm', 'palmnut'], ['tall', 'stick'], ['pine', 'stick'], ['rose', 'puffapple'], ['willow', 'stick']]) WG.DROPS['leaf' + l] = [['leaf' + l, 1, .55], [f, 1, .13], ['s_' + l, 1, .1]];
  // chests: level 1 (ruins), 2 (vaults), 3 (bosses): [thing, from, to, weight]
  WG.LOOT = [[['stick_', 3, 8, 9], ['bread', 1, 3, 8], ['coal', 3, 8, 8], ['copperbar', 1, 4, 8], ['spark', 2, 6, 9], ['rope', 1, 4, 5], ['arrow', 4, 12, 6], ['wool', 1, 4, 6], ['melonseed', 1, 3, 4], ['bean', 1, 4, 4], ['salve', 1, 2, 5], ['stonesword', 1, 1, 3], ['wovenvest', 1, 1, 3], ['glass', 2, 6, 4]], [['ironbar', 1, 4, 9], ['amber', 1, 4, 9], ['spark', 4, 10, 9], ['zapdust', 2, 6, 6], ['crystal', 1, 2, 4], ['salve', 1, 3, 6], ['copperspear', 1, 1, 4], ['copperhelm', 1, 1, 4], ['bomb', 2, 4, 5], ['cake', 1, 1, 4], ['hook', 1, 1, 3], ['divemask', 1, 1, 2], ['glider', 1, 1, 2]], [['starore', 1, 3, 9], ['crystal', 2, 4, 9], ['amber', 2, 5, 8], ['cake', 1, 3, 6]]];
  WG.fillChest = (level, r) => { const o = new Array(16).fill(null), t = WG.LOOT[level - 1], sum = t.reduce((a, b) => a + b[3], 0); for (let n = 3 + r.int(3) + level; n > 0; n--) { let q = r() * sum, e = t[0]; for (const x of t) { q -= x[3]; if (q < 0) { e = x; break; } } const at = r.int(16); if (!o[at]) o[at] = { k: e[0], n: e[1] + r.int(e[2] - e[1] + 1) }; } return o; };
  // villagers: [you give, you get]; each knows three or four of their trade
  WG.TRADES = { smith: [['coal*8', 'copperbar*2'], ['copperbar*5', 'ironbar*2'], ['spark*6', 'ironsword'], ['amber*3', 'ironhelm'], ['spark*4', 'copperpick']], cook: [['berries*8', 'pie*2'], ['fish*3', 'soup*2'], ['grain*6', 'bread*3'], ['spark*5', 'cake']], farmer: [['fiber*10', 'melonseed*3'], ['#flower*4', 'bean*4'], ['spark*2', 'fluff*4'], ['dust*4', 'pepper*3'], ['grain*8', 'egg*3']], maker: [['#plank*16', 'glass*8'], ['wool*4', 'paper*4'], ['clay*8', 'roofred*16'], ['spark*3', 'lamp*2'], ['dust*6', 'gear*4']], guide: [['spark*3', '@map'], ['dust*5', 'hook'], ['spark*8', 'glider'], ['feather*4', 'whistle'], ['amber*2', '@boss']] };
  // ---- the bag ----  slots: {k, n} or null
  const count = (s, k) => { let n = 0; if (k[0] === '#') { const g = GROUP[k.slice(1)][1]; for (const q of s) if (q && g.includes(q.k)) n += q.n; } else for (const q of s) if (q && q.k === k) n += q.n; return n; };
  WG.bag = {
    count, room: (s, k) => s.some(q => !q || q.k === k && q.n < ITEM[k].stack),
    add(s, k, n = 1) { const m = ITEM[k].stack; for (const q of s) if (q && q.k === k && q.n < m) { const a = Math.min(n, m - q.n); q.n += a; n -= a; if (!n) return 0; } for (let i = 0; i < s.length; i++) if (!s[i]) { const a = Math.min(n, m); s[i] = { k, n: a }; n -= a; if (!n) return 0; } return n; },
    take(s, k, n = 1) { const g = k[0] === '#' ? GROUP[k.slice(1)][1] : [k]; for (let i = s.length - 1; i >= 0 && n; i--) if (s[i] && g.includes(s[i].k)) { const a = Math.min(n, s[i].n); s[i].n -= a; n -= a; if (!s[i].n) s[i] = null; } return n; },
    can: (s, r, have) => (r.st === '-' || have.has(r.st)) && r.from.every(([k, n]) => count(s, k) >= n)
  };
  WG.nameOf = k => (k[0] === '#' ? GROUP[k.slice(1)][0] : ITEM[k] ? ITEM[k].name : k);
  if (typeof module !== 'undefined') module.exports = WG;
})(typeof self !== 'undefined' ? self : globalThis);
