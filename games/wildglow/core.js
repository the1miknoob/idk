'use strict';
// Wildglow, part 1: numbers, chance and all blocks. Runs in the page, in the worker and in Node (no pictures, no page parts in here).
// Whatever decides about the ground uses only + - * / and square roots, so a seed gives the same world in every browser.
(root => {
  const WG = root.WG = root.WG || {};
  const CH = 16, H = 128, SEA = 50;   // a chunk is 16×16 wide and 128 high, the sea stands at 50
  Object.assign(WG, { CH, H, SEA, VER: 1 });

  // ---- chance from a seed ----
  const mix = n => { n = Math.imul(n ^ n >>> 15, 0x2c1b3c6d); n = Math.imul(n ^ n >>> 12, 0x297a2d39); return (n ^ n >>> 15) >>> 0; };
  WG.hash = (s, a, b = 0, c = 0) => mix(mix(mix(s + Math.imul(a, 0x1f1f1f1f) | 0) + Math.imul(b, 0x5f356495) | 0) + Math.imul(c, 0x6c8e9cf5) | 0);
  WG.rand = (s, a, b, c) => WG.hash(s, a, b, c) / 4294967296;
  WG.rng = s => { s |= 0; const f = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.int = n => f() * n | 0; f.one = l => l[f() * l.length | 0]; f.in = (a, b) => a + f() * (b - a); return f; };
  WG.seedOf = t => { t = String(t).trim(); if (/^\d{1,10}$/.test(t)) return +t >>> 0; let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return mix(h); };
  const G2 = [1, 0, -1, 0, 0, 1, 0, -1, .7071, .7071, -.7071, .7071, .7071, -.7071, -.7071, -.7071], G3 = [1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1, 0, 1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, -1, 0, 1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1];
  // soft noise in two and three directions, about -1 to 1
  WG.Noise = class {
    constructor(seed) { const p = new Uint8Array(512), r = WG.rng(seed); for (let i = 0; i < 256; i++) p[i] = i; for (let i = 255; i > 0; i--) { const j = r.int(i + 1), t = p[i]; p[i] = p[j]; p[j] = t; } p.copyWithin(256, 0, 256); this.p = p; }
    n2(x, y) {
      const X = Math.floor(x), Y = Math.floor(y), p = this.p, fx = x - X, fy = y - Y, u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10), a = p[X & 255], b = p[(X + 1) & 255], yi = Y & 255, yj = (Y + 1) & 255;
      const g = (h, dx, dy) => G2[(h & 7) * 2] * dx + G2[(h & 7) * 2 + 1] * dy, n00 = g(p[a + yi], fx, fy), n10 = g(p[b + yi], fx - 1, fy), n01 = g(p[a + yj], fx, fy - 1), n11 = g(p[b + yj], fx - 1, fy - 1), l = n00 + u * (n10 - n00), r = n01 + u * (n11 - n01);
      return (l + v * (r - l)) * 1.5;
    }
    n3(x, y, z) {
      const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), p = this.p, fx = x - X, fy = y - Y, fz = z - Z, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz), xi = X & 255, xj = (X + 1) & 255, yi = Y & 255, yj = (Y + 1) & 255, zi = Z & 255, zj = (Z + 1) & 255;
      const a = p[xi], b = p[xj], aa = p[a + yi], ab = p[a + yj], ba = p[b + yi], bb = p[b + yj];
      const g = (h, dx, dy, dz) => { h = h % 12 * 3; return G3[h] * dx + G3[h + 1] * dy + G3[h + 2] * dz; };
      const x00 = g(p[aa + zi], fx, fy, fz), x10 = g(p[ba + zi], fx - 1, fy, fz), x01 = g(p[ab + zi], fx, fy - 1, fz), x11 = g(p[bb + zi], fx - 1, fy - 1, fz), y00 = g(p[aa + zj], fx, fy, fz - 1), y10 = g(p[ba + zj], fx - 1, fy, fz - 1), y01 = g(p[ab + zj], fx, fy - 1, fz - 1), y11 = g(p[bb + zj], fx - 1, fy - 1, fz - 1);
      const A = x00 + u * (x10 - x00), A2 = x01 + u * (x11 - x01), C = y00 + u * (y10 - y00), D = y01 + u * (y11 - y01), E = A + v * (A2 - A), F = C + v * (D - C);
      return E + w * (F - E);
    }
    fbm(x, y, n = 3) { let s = 0, a = 1, t = 0; for (let i = 0; i < n; i++) { s += this.n2(x, y) * a; t += a; a *= .5; x = x * 2 + 17.3; y = y * 2 + 9.1; } return s / t; }
  };

  // ---- all blocks ----
  // One line each: key | name | looks (side, top, bottom: pattern:colors) | seconds to dig by hand, tool, sound, letters | more
  // Letters: b can be built in every shape · o you see through · c two crossed pictures (plants) · n you walk through it · g falls down · q liquid · s makes room when you build there · t needs ground below · e shines by itself · ! only comes off with the right tool
  // ✏️ EDIT: names, colors and digging times are easy to change. Keep the order: saved worlds remember the numbers.
  const LIST = `
stone|Stone|rock:#97a2b8:#8792aa:#aab4c7|3 pick stone b!
slate|Dark stone|rock:#5f7488:#526679:#718799|4 pick stone b!|tier=2
deep|Deep rock|rock:#584a78:#4c3f69:#6b5c8e|5 pick stone b!|tier=4
dirt|Dirt|dirt:#a0714d:#8d6141:#b58560|.6 spade soil b
grass|Meadow grass|turf:#7ccb52:#a0714d:#5fae3c,blades:#7ccb52:#69b843:#97df6c,dirt:#a0714d:#8d6141:#b58560|.65 spade soil b|drop=dirt
fern|Forest floor|turf:#4fa463:#8f6446:#3a8a50,blades:#4fa463:#3f9054:#6cc07c,dirt:#a0714d:#8d6141:#b58560|.65 spade soil b|drop=dirt
mint|Mint grass|turf:#83dcb0:#a0714d:#5fc193,blades:#83dcb0:#6bcb9b:#a9efcb,dirt:#a0714d:#8d6141:#b58560|.65 spade soil b|drop=dirt
bog|Marsh grass|turf:#96a94c:#7a6148:#7b8e36,blades:#96a94c:#82953d:#b0c366,dirt:#a0714d:#8d6141:#b58560|.65 spade soil b|drop=dirt
snowy|Snowy grass|turf:#f2f7ff:#a0714d:#d5e2f5,snow:#f2f7ff:#dfe9f8:#ffffff,dirt:#a0714d:#8d6141:#b58560|.65 spade snow b|drop=dirt
spore|Spore grass|turf:#a583d8:#6d5570:#8763be,blades:#a583d8:#9170c6:#c3a6ee,dirt:#a0714d:#8d6141:#b58560|.65 spade soil b|drop=dirt
ash|Ash|dirt:#6f6a78:#5f5a68:#827d8c|.6 spade sand b
sand|Sand|sand:#f1dda3:#e4cc8b:#faecc2|.55 spade sand bg
redsand|Red sand|sand:#e6a467:#d68f52:#f2bb85|.55 spade sand bg
redrock|Red rock|rock:#cf7348:#bd633b:#de8a60|2.6 pick stone b!
band1|Orange band|band:#e8935a:#d98149:#f2a873|2.4 pick stone b!
band2|Cream band|band:#f0d3a4:#e3c18c:#f8e2be|2.4 pick stone b!
gravel|Gravel|pebble:#a7a3ab:#918d97:#bdb9c1|.7 spade sand bg
clay|Clay|dirt:#b5bfd6:#a4aec7:#c7d0e4|.8 spade soil b
mud|Mud|dirt:#6d5744:#5e4a39:#7e6753|.7 spade soil b
ice|Ice|ice:#a9dcf5:#8ecbed:#d5f0fc|1 pick glass bo
snow|Snow|snow:#f2f7ff:#dfe9f8:#ffffff|.45 spade snow b
mossy|Mossy stone|moss:#97a2b8:#76b35a:#8792aa|3 pick stone b!
pale|Pale rock|rock:#c3cde4:#b2bdd7:#d8e0f1|3.4 pick stone b!
floor|World floor|rock:#2c2540:#231d34:#3a3152|-1 pick stone
water|Water|water:#3fa9e0:#64c3f0:#2f93cc|-1 none water oqns
ember|Ember|ember:#ff8a2b:#ffc247:#e8551c|-1 none water oqnse|lite=14
coal|Coal in stone|ore:#97a2b8:#8792aa:#aab4c7:#2f3342:lump|3 pick stone !|drop=coal
copper|Copper in stone|ore:#97a2b8:#8792aa:#aab4c7:#ef8a4c:round|3.2 pick stone !|tier=2 drop=copperore
zap|Zapstone|ore:#5f7488:#526679:#718799:#4be0d0:bolt|3.6 pick stone !|tier=3 drop=zapdust lite=4
iron|Iron in stone|ore:#5f7488:#526679:#718799:#f0d8c8:square|4 pick stone !|tier=3 drop=ironore
amber|Amber in stone|ore:#5f7488:#526679:#718799:#ffc53d:drop|3.8 pick stone !|tier=2 drop=amber lite=6
crystal|Crystal in deep rock|ore:#584a78:#4c3f69:#6b5c8e:#ff8fd8:gem|5 pick stone !|tier=4 drop=crystal lite=5
star|Star ore|ore:#584a78:#4c3f69:#6b5c8e:#9fd0ff:star|7 pick stone !|tier=4 drop=starore lite=7
logpuff|Puff tree log|bark:#9a6a45:#855836:#b17e57,rings:#c99a66:#b38452:#9a6a45|1.05 axe wood b
logtall|Tall tree log|bark:#7d5a4b:#6b4a3d:#94705f,rings:#c08a68:#a87555:#7d5a4b|1.05 axe wood b
logpine|Pine log|bark:#6e5a54:#5d4a45:#836d66,rings:#d0a884:#ba9270:#6e5a54|1.05 axe wood b
logpalm|Palm log|hoops:#c8a06a:#b28a55:#d9b583,rings:#e3c28e:#cfac76:#c8a06a|1 axe wood b
logrose|Blossom log|bark:#6b4550:#5a3842:#82596a,rings:#e2a3a3:#cd8b8d:#6b4550|1.05 axe wood b
logwillow|Willow log|bark:#7c7a55:#696746:#94926b,rings:#c6c08c:#b0a975:#7c7a55|1.05 axe wood b
stem|Mushroom stem|bark:#efe6d6:#e0d4c0:#fbf5ea,rings:#f7f0e2:#e7dcc8:#efe6d6|1.2 axe wood b
logash|Burnt log|bark:#403a46:#332e39:#544d5b,rings:#7a6f7c:#665c69:#403a46|1.3 axe wood b
leafpuff|Puff leaves|leaf:#6cc24a:#55a838:#8fdc69|.3 axe leaf bl
leaftall|Tall tree leaves|leaf:#3f9a58:#2f8348:#5bb873|.3 axe leaf bl
leafpine|Pine needles|needle:#2f8577:#24705f:#46a493|.3 axe leaf bl
leafpalm|Palm leaves|leaf:#8ccf4d:#72b53a:#b0e873|.3 axe leaf bl
leafrose|Blossom leaves|leaf:#ff9ec4:#f281b0:#ffc4dc|.3 axe leaf bl
leafwillow|Willow leaves|needle:#a8b84c:#8fa03a:#c6d36c|.3 axe leaf bl
capred|Red mushroom cap|spots:#ef5b5b:#ffffff:#d84545|.6 axe cloth b
capblue|Blue glow cap|spots:#5b7cf0:#c9f4ff:#4564d6|.6 axe cloth be|lite=9
tuft|Tall grass|p_tuft:#69b843:#97df6c|.05 none leaf ctnos|drop=fiber
redbell|Red bell|p_flower:#4f9e46:#f2575e:#ffd75e|.05 none leaf ctno
sunny|Sunny|p_flower:#4f9e46:#ffcf33:#f08a24|.05 none leaf ctno
bluebud|Blue bud|p_flower:#4f9e46:#5a8cff:#ffffff|.05 none leaf ctno
snowdrop|Snow star|p_flower:#4f9e46:#ffffff:#ffcf33|.05 none leaf ctno
ferny|Fern|p_fern:#3f9a58:#5bb873|.05 none leaf ctnos|drop=fiber
berry|Berry bush|p_bush:#3f9a4c:#e2447a|.4 none leaf ctno
bush|Picked bush|p_bush:#3f9a4c:#3f9a4c|.4 none leaf ctno
reed|Reeds|p_reed:#7fae4e:#a5713d|.1 none leaf ctno
dry|Dry bush|p_twig:#a5713d|.05 none leaf ctnos|drop=stick
spike|Spike bulb|spikes:#57b878:#46a165:#e9ffd9|.8 axe leaf o|box=2,0,2,14,16,14
glowcap|Glow cap|p_cap:#e8dcc4:#58d6e8|.1 none leaf ctnoe|lite=9
bloom|Spark bloom|p_bloom:#4f9e8e:#ffe27a|.1 none leaf ctnoe|lite=8 drop=spark
shroom|Brown mushroom|p_cap:#f3e6cf:#b3703f|.05 none leaf ctno
lily|Lily pad|p_lily:#5fae3c:#ffb3d1|.05 none leaf no|box=1,0,1,15,1,15
s_puff|Puff tree seed|p_sap:#9a6a45:#6cc24a|.05 none leaf ctno
s_tall|Tall tree seed|p_sap:#7d5a4b:#3f9a58|.05 none leaf ctno
s_pine|Pine seed|p_sap:#6e5a54:#2f8577|.05 none leaf ctno
s_palm|Palm seed|p_sap:#c8a06a:#8ccf4d|.05 none leaf ctno
s_rose|Blossom seed|p_sap:#6b4550:#ff9ec4|.05 none leaf ctno
s_willow|Willow seed|p_sap:#7c7a55:#a8b84c|.05 none leaf ctno
grain|Goldgrain|p_grain:#c9b23c:#f3d35a|.05 none leaf ctno|crop=1
root|Sunroot|p_root:#5fae3c:#ff8a3d|.05 none leaf ctno|crop=1
bean|Sky beans|p_bean:#4f9e46:#7fb2ff|.05 none leaf ctno|crop=1
fluff|Fluff plant|p_fluff:#6a9a55:#ffffff|.05 none leaf ctno|crop=1
pepper|Fire pepper|p_pepper:#4f9e46:#f0402f|.05 none leaf ctno|crop=1
melon|Puffmelon|stripe:#f5b83d:#e39a24:#ffd56e|.8 axe wood b
garden|Garden soil|dirt:#a0714d:#8d6141:#b58560,furrow:#7a5238:#694530:#8d6246,dirt:#a0714d:#8d6141:#b58560|.6 spade soil |drop=dirt box=0,0,0,16,15,16
shard|Crystal shards|p_shard:#ff8fd8:#ffd3f1|.4 pick glass ctnoe|lite=7 drop=crystal
hush|Hush stone|rock:#33283f:#29203a:#473a58|6 pick stone b!|tier=4
plankpuff|Puff planks|plank:#cf9f69:#b98855:#e0b47f|1 axe wood b
planktall|Tall tree planks|plank:#b57f60:#9f6c4f:#c99475|1 axe wood b
plankpine|Pine planks|plank:#dcb995:#c7a37e:#ebcdac|1 axe wood b
plankpalm|Palm planks|plank:#edd09b:#d9b982:#f8e1b6|1 axe wood b
plankrose|Blossom planks|plank:#e9a9ac:#d69296:#f6c1c2|1 axe wood b
plankwillow|Willow planks|plank:#c1bd84:#aca76f:#d3cf9b|1 axe wood b
plankash|Burnt planks|plank:#5b5362:#4b4452:#6f6677|1 axe wood b
brick|Stone bricks|brick:#a3adc1:#858fa6:#b6c0d1|3 pick stone b!
brickslate|Dark bricks|brick:#647a8f:#4c6073:#778da1|3 pick stone b!
brickdeep|Deep bricks|brick:#65558a:#4c3f69:#78679f|3 pick stone b!
brickred|Red bricks|brick:#d06a53:#e9c9b5:#dd7f69|3 pick stone b!
bricksand|Sand bricks|brick:#eed79c:#d3b676:#f8e6b8|2.6 pick stone b!
bricksnow|Snow bricks|brick:#eaf2ff:#c5d5ee:#ffffff|1 spade snow b
brickmoss|Mossy bricks|brick:#8fae8a:#6f8a72:#a5c49b|3 pick stone b!
smooth|Smooth stone|flat:#b2bbcd:#9da7bb:#c4ccdb|3 pick stone b!
smoothslate|Smooth dark stone|flat:#6d8398:#5a6f83:#7f95a9|3 pick stone b!
tileblue|Blue tiles|check:#f3f7ff:#5b95e6|2.4 pick stone b!
tilered|Red tiles|check:#fff3e6:#e2685a|2.4 pick stone b!
cobble|Round stones|cobble:#9aa5ba:#7c879e:#b0bacb|2.6 pick stone b!
glass|Glass|glass:#dff3ff:#ffffff|.5 none glass bo
glassred|Red glass|glass:#ff8a8a:#ffd0d0|.5 none glass bo
glassgold|Yellow glass|glass:#ffd560:#fff0bd|.5 none glass bo
glassgreen|Green glass|glass:#7fdc8a:#cdf5d2|.5 none glass bo
glassblue|Blue glass|glass:#78aef8:#cfe2ff|.5 none glass bo
glasspink|Pink glass|glass:#f79ad6:#ffd9f0|.5 none glass bo
wool|White cloth|weave:#f5f2ea:#e4dfd2:#ffffff|.7 none cloth b
woolred|Red cloth|weave:#e5565a:#cf4349:#f27478|.7 none cloth b
woolorange|Orange cloth|weave:#f29543:#dd7f2e:#ffae66|.7 none cloth b
woolgold|Yellow cloth|weave:#f7cd46:#e4b72e:#ffdf72|.7 none cloth b
woolgreen|Green cloth|weave:#6fbf5b:#5aa847:#8ad477|.7 none cloth b
woolblue|Blue cloth|weave:#4f8be8:#3c75d1:#6fa4f5|.7 none cloth b
woolpurple|Purple cloth|weave:#9a6ce0:#8456cb:#b48bf0|.7 none cloth b
wooldark|Dark cloth|weave:#4a4a5e:#3b3b4d:#5e5e74|.7 none cloth b
plaster|White plaster|flat:#f6f4ee:#e7e3d8:#ffffff|1.6 pick stone b
plasterpeach|Peach plaster|flat:#ffc9a8:#f3b48f:#ffd9c0|1.6 pick stone b
plastergold|Yellow plaster|flat:#ffe08a:#f3cf6b:#ffebad|1.6 pick stone b
plastermint|Mint plaster|flat:#b4ecc8:#9bdcb2:#cdf6db|1.6 pick stone b
plastersky|Sky plaster|flat:#b5dcfb:#9bcaf0:#cfe9ff|1.6 pick stone b
plasterlilac|Lilac plaster|flat:#d7c4f7:#c4adeb:#e6d8ff|1.6 pick stone b
copperblock|Copper block|metal:#ef9a5f:#d67f45:#ffb887|3 pick metal b
ironblock|Iron block|metal:#d9dde8:#bcc2d2:#f1f3f9|3.6 pick metal b
amberblock|Amber block|gemblock:#ffc53d:#f3a71f:#ffe28a|2 pick glass be|lite=13
crystalblock|Crystal block|gemblock:#ff8fd8:#ee70c6:#ffc3ea|3 pick glass be|lite=8
starblock|Star block|gemblock:#86bdff:#65a2f2:#c6e1ff|4 pick metal be|lite=9
thatch|Thatch|straw:#e6c767:#d1ae4c:#f4dc8b|.8 axe leaf b
wicker|Wicker|weave:#d6a368:#bd8a50:#e8bb83|1 axe wood b
books|Bookshelf|books:#cf9f69:#e5565a:#4f8be8:#6fbf5b,plank:#cf9f69:#b98855:#e0b47f|1.2 axe wood b
crate|Crate|crate:#cf9f69:#a97a49:#e0b47f|1.2 axe wood b
hedge|Hedge|leaf:#4c9d3f:#3c8731:#69bd59|.4 axe leaf b
roofred|Red roof tiles|roof:#e0624f:#c44f3e:#f07f6d|2 pick stone b
roofblue|Blue roof tiles|roof:#5280c9:#406bb0:#6f9ade|2 pick stone b
roofgreen|Green roof tiles|roof:#4fa07a:#3d8864:#6cbb95|2 pick stone b
stick_|Glow stick|t_stick:#9a6a45:#ffd75e|.1 none wood noe|lite=12 box=6.5,0,6.5,9.5,11,9.5 wake=6
lamp|Lamp|lamp:#6b4a3d:#ffe9a6:#ffc53d|.4 none glass oe|lite=14 box=3,0,3,13,13,13 wake=10
sunlamp|Sun lamp|lamp:#d67f45:#fff6d0:#ffd75e|.6 none glass oe|lite=15 box=1,0,1,15,16,15 wake=18
paper|Paper lamp|paper:#ffb38a:#ffe3c9|.3 none cloth oe|lite=13 box=2,2,2,14,15,14 wake=8
door|Wooden door|door:#cf9f69:#a97a49:#ffd75e|1 axe wood o
irondoor|Iron door|door:#d9dde8:#aab1c4:#5a6478|2.4 pick metal o
nest|Sleeping nest|weave:#e5565a:#cf4349:#f27478,nest:#f5f2ea:#e5565a:#e8bb83,weave:#d6a368:#bd8a50:#e8bb83|.6 none cloth o|box=0,0,0,16,7,16
chest|Chest|chest:#cf9f69:#a97a49:#ffc53d,plank:#cf9f69:#b98855:#e0b47f|1.2 axe wood o|box=1,0,1,15,13,15
bench|Workbench|bench:#cf9f69:#a97a49:#d9dde8,benchtop:#e0b47f:#b98855:#d9dde8|1.2 axe wood
kiln|Kiln|kiln:#d06a53:#ffb03b:#a84e3b,flat:#c06049:#a84e3b:#d57b65|2 pick stone e|lite=9
pot|Cooking pot|pot:#5a6478:#e98a3c:#3f475a,potop:#5a6478:#e98a3c:#ffd75e|1 pick metal oe|lite=6 box=1,0,1,15,12,15
anvil|Anvil|flat:#6b7388:#575f73:#848ca1|2.4 pick metal o|box=1,0,4,15,12,12
gears|Gear bench|gears:#8fa3b8:#ef9a5f:#5a6478,benchtop:#c9d2de:#8fa3b8:#ef9a5f|2 pick metal
heart|Old lamp|heart:#c3cde4:#7d8bb0:#fff1b8|-1 none glass o|box=2,0,2,14,16,14
townlamp|Town lamp|heart:#e8bb83:#a97a49:#fff1b8|-1 none glass o|box=3,0,3,13,16,13
altar|Calling stone|altar:#33283f:#ff6b9a:#473a58,altartop:#33283f:#ff6b9a:#473a58|-1 none stone o|box=1,0,1,15,13,15
ladder|Ladder|ladder:#cf9f69:#a97a49|.5 axe wood no
sign|Sign|plank:#e0b47f:#b98855:#f0cb9b|.6 axe wood no
table|Table|plank:#cf9f69:#b98855:#e0b47f|1 axe wood o
stool|Stool|weave:#e5565a:#cf4349:#f27478|.7 axe wood o
flowerpot|Flower pot|flat:#d06a53:#b9573f:#e0826c|.3 none stone no
wire|Copper line|flat:#ef9a5f:#d67f45:#ffb887|.1 none metal not
lever|Lever|flat:#8792aa:#727d95:#a3adc1|.4 none stone no
button|Button|flat:#e5565a:#cf4349:#f27478|.3 none stone no
plate|Step plate|flat:#b2bbcd:#9da7bb:#c4ccdb|.5 none stone not
eye|Day eye|eye:#5b95e6:#ffd75e:#a97a49,eyetop:#5b95e6:#ffd75e:#a97a49|.8 none glass o|box=0,0,0,16,7,16
ticker|Ticker|ticker:#8fa3b8:#ef9a5f:#5a6478|.8 pick metal
flipper|Flipper|flipper:#8fa3b8:#e5565a:#6fbf5b|.8 pick metal
mover|Mover|mover:#8fa3b8:#ef9a5f:#5a6478,flat:#8fa3b8:#7a8ea4:#a5b7ca|1.6 pick metal
arm|Mover arm|crate:#cf9f69:#a97a49:#e0b47f|-1 none metal o
fan|Fan|fan:#8fa3b8:#ffffff:#5a6478,flat:#8fa3b8:#7a8ea4:#a5b7ca|1.4 pick metal
reaper|Harvester|reaper:#6fbf5b:#d9dde8:#ffc53d,flat:#8fa3b8:#7a8ea4:#a5b7ca|1.6 pick metal
bell|Bell|metal:#f7cd46:#dfae27:#ffe58f|1 pick metal o
siglamp|Signal lamp|siglamp:#6b7388:#ffd75e:#4a5166|.6 none glass b
rail|Rail|p_rail:#a97a49:#bcc2d2|.4 none metal no
fastrail|Fast rail|p_rail:#ef9a5f:#ffc53d|.4 none metal no
spring|Spring pad|spring:#ef5b9a:#ffd75e:#c13d78|.7 none cloth o|box=0,0,0,16,9,16
hotrock|Ember rock|ember2:#4a3a40:#ff8a2b:#5d4a50|3 pick stone be!|tier=2 lite=7
quilt|Patchwork|patch:#e5565a:#f7cd46:#4f8be8:#6fbf5b|.7 none cloth b
lantern2|Star lamp|lamp:#5a6fa8:#eaf3ff:#9fd0ff|.6 none glass oe|lite=15 box=2,0,2,14,15,14 wake=26
mirror|Light catcher|catcher:#ffc53d:#dff3ff:#a97a49|1 none glass oe|lite=11 box=3,0,3,13,14,13
s_melon|Young melon|p_bean:#5fae3c:#f5b83d|.05 none leaf ctno|crop=1`.trim().split('\n');
  const TEX = [], texOf = s => { let i = TEX.indexOf(s); if (i < 0) { i = TEX.length; TEX.push(s); } return i; };
  const N = LIST.length + 1, BLOCKS = [{ id: 0, key: 'air', name: 'Air', open: 1, see: 1, soft: 1, op: 0, tex: [0, 0, 0], snd: 'none', f: '' }], ID = { air: 0 };
  // fast tables: what light does, what you bump into, what hides the face next to it
  const OP = new Uint8Array(256), LITE = new Uint8Array(256), FULL = new Uint8Array(256), WALK = new Uint8Array(256), CROSS = new Uint8Array(256), LIQ = new Uint8Array(256);
  WALK[0] = 1;
  LIST.forEach((l, i) => {
    const [key, name, tex, how, more = ''] = l.split('|'), [hard, tool, snd, f = ''] = how.split(' '), t = tex.split(',').map(texOf), id = i + 1, x = Object.fromEntries(more.split(' ').filter(Boolean).map(p => p.split('='))), has = c => f.includes(c);
    const b = { id, key, name, tex: [t[0], t[1] === undefined ? t[0] : t[1], t[2] === undefined ? (t[1] === undefined ? t[0] : t[1]) : t[2]], hard: +hard, tool, snd, f, build: has('b'), see: has('o'), open: has('n'), fall: has('g'), liq: has('q'), soft: has('s'), rooted: has('t'), cross: has('c'), glow: has('e'), need: has('!'), leaf: has('l'), tier: +x.tier || 1, drop: x.drop || key, lite: +x.lite || 0, box: x.box ? x.box.split(',').map(Number) : null, wake: +x.wake || 0, crop: !!x.crop };
    BLOCKS[id] = b; ID[key] = id;
    OP[id] = b.liq ? (key === 'water' ? 2 : 1) : b.leaf ? 2 : b.see ? 0 : 15; LITE[id] = b.lite; FULL[id] = b.see || b.liq ? 0 : 1; WALK[id] = b.open ? 1 : 0; CROSS[id] = b.cross ? 1 : 0; LIQ[id] = b.liq ? 1 : 0;
  });
  Object.assign(WG, { BLOCKS, ID, TEX, OP, LITE, FULL, WALK, CROSS, LIQ, NB: N });

  // ---- what is in one cell ----  number of the block | shape << 8 | turn << 12 | on << 14
  // Shapes a building block can have. Every material can be built in all of them.
  WG.SHAPES = [['full', 'Full block'], ['half', 'Half block'], ['top', 'Upper half'], ['steps', 'Steps'], ['steps2', 'Steps, upside down'], ['slope', 'Roof slope'], ['post', 'Post'], ['fence', 'Fence'], ['wall', 'Thin wall'], ['flat', 'Flat plate']];
  const ON = 1 << 14, NOTE = 1 << 15; Object.assign(WG, { ON, NOTE });
  WG.cell = (key, sh = 0, dir = 0, on = 0) => (typeof key === 'number' ? key : ID[key]) | sh << 8 | (dir & 3) << 12 | (on ? ON : 0);
  // turn a box by quarter turns around the middle (0: front looks to +z, 1: to +x, 2: to -z, 3: to -x)
  const turn = (b, d) => { let [x0, y0, z0, x1, y1, z1] = b; for (let i = 0; i < d; i++) [x0, z0, x1, z1] = [z0, 16 - x1, z1, 16 - x0]; return [x0, y0, z0, x1, y1, z1]; };
  const SH = [[[0, 0, 0, 16, 16, 16]], [[0, 0, 0, 16, 8, 16]], [[0, 8, 0, 16, 16, 16]], [[0, 0, 0, 16, 8, 16], [0, 8, 0, 16, 16, 8]], [[0, 8, 0, 16, 16, 16], [0, 0, 0, 16, 8, 8]], [[0, 0, 0, 16, 4, 16], [0, 4, 0, 16, 8, 12], [0, 8, 0, 16, 12, 8], [0, 12, 0, 16, 16, 4]], [[5, 0, 5, 11, 16, 11]], [[0, 0, 6, 3, 16, 10], [13, 0, 6, 16, 16, 10], [3, 4, 7, 13, 7, 9], [3, 10, 7, 13, 13, 9]], [[0, 0, 0, 16, 16, 4]], [[0, 0, 0, 16, 2, 16]]];
  const OWN = {   // things with a form of their own: v → boxes
    door: v => (v & ON ? [[0, 0, 0, 3, 16, 16]] : [[0, 0, 0, 16, 16, 3]]), ladder: () => [[1, 0, 0, 3, 16, 2], [13, 0, 0, 15, 16, 2], [3, 2, 0, 13, 4, 2], [3, 7, 0, 13, 9, 2], [3, 12, 0, 13, 14, 2]], sign: () => [[1, 5, 0, 15, 14, 2], [7, 0, 0, 9, 5, 2]],
    table: () => [[0, 12, 0, 16, 16, 16], [1, 0, 1, 4, 12, 4], [12, 0, 1, 15, 12, 4], [1, 0, 12, 4, 12, 15], [12, 0, 12, 15, 12, 15]], stool: () => [[2, 6, 2, 14, 9, 14], [3, 0, 3, 5, 6, 5], [11, 0, 3, 13, 6, 5], [3, 0, 11, 5, 6, 13], [11, 0, 11, 13, 6, 13]],
    flowerpot: () => [[5, 0, 5, 11, 6, 11]], lever: v => (v & ON ? [[4, 0, 4, 12, 3, 12], [9, 3, 7, 11, 11, 9]] : [[4, 0, 4, 12, 3, 12], [5, 3, 7, 7, 11, 9]]), button: v => [[5, 0, 5, 11, v & ON ? 1 : 3, 11]], plate: v => [[1, 0, 1, 15, v & ON ? .5 : 1.5, 15]],
    arm: () => [[0, 0, 12, 16, 16, 16], [6, 6, 0, 10, 10, 12]], bell: () => [[4, 3, 4, 12, 12, 12], [3, 2, 3, 13, 4, 13], [7, 12, 7, 9, 16, 9]], anvil: () => [[1, 7, 4, 15, 12, 12], [4, 0, 5, 12, 7, 11]], paper: () => [[2, 2, 2, 14, 15, 14], [7, 15, 7, 9, 16, 9]],
    lamp: () => [[4, 1, 4, 12, 11, 12], [3, 0, 3, 13, 1, 13], [3, 11, 3, 13, 13, 13]], stick_: () => [[7, 0, 7, 9, 9, 9], [6, 9, 6, 10, 13, 10]] };
  OWN.irondoor = OWN.door;
  const cache = new Map();
  // the boxes of a cell in sixteenths, already turned (for bumping into, pointing at and drawing)
  WG.boxes = v => {
    const k = v & 0x7FFF, o = cache.get(k); if (o) return o; const b = BLOCKS[v & 255], sh = v >> 8 & 15, d = v >> 12 & 3; let r;
    if (!b || b.id === 0 || b.liq) r = []; else if (b.key === 'wire' || b.key === 'rail' || b.key === 'fastrail') r = [[0, 0, 0, 16, 1, 16]]; else if (OWN[b.key]) r = OWN[b.key](v); else if (b.box) r = [b.box]; else if (b.cross) r = [[2, 0, 2, 14, 13, 14]]; else r = SH[b.build ? sh : 0] || SH[0];
    r = r.map(x => turn(x, d)); cache.set(k, r); return r;
  };
  WG.isFull = v => FULL[v & 255] === 1 && (v & 0x0F00) === 0;   // fills its whole cell
  WG.opOf = v => { const id = v & 255, o = OP[id]; return o === 15 && v & 0x0F00 && BLOCKS[id].build ? 0 : o; };   // light goes past halves, posts and fences
  // the same as tables over every possible cell, because light and drawing ask millions of times
  const OPV = WG.OPV = new Uint8Array(65536), FULLV = WG.FULLV = new Uint8Array(65536); for (let v = 0; v < 65536; v++) if ((v & 255) < N) { OPV[v] = WG.opOf(v); FULLV[v] = WG.isFull(v) ? 1 : 0; }
  WG.FRONT = new Set(['kiln', 'chest', 'mover', 'fan', 'reaper', 'ticker', 'flipper', 'bench'].map(k => ID[k]));   // these have a front, the other sides are plain

  if (typeof module !== 'undefined') module.exports = WG;
})(typeof self !== 'undefined' ? self : globalThis);
