'use strict';
/* Hammock Isle: everything you can catch, find, grow and cook. Pure data, runs in Node too.
   ✏️ EDIT: names, prices and lines. Every row is one thing, parts divided by |
   seasons: p spring, u summer, a autumn, w winter · times: m 5 to 9, d 9 to 17, e 17 to 21, n 21 to 5 · weather: r rain or snow, c clear · * always */
(function (root) {
  const rows = (text, keys) => text.trim().split('\n').map(l => { const p = l.trim().split('|'), o = {}; keys.split(' ').forEach((k, i) => { o[k] = p[i]; }); if (o.price) o.price = +o.price; if (o.size) o.size = +o.size; if (o.shy) o.shy = +o.shy; return o; });

  // water: s sea, d far out in the sea, p pond · size 1 small to 4 huge
  const FISH = rows(`
nibblet|Nibblet|s|*|*|*|1|12|slim|c|x|Small, shiny and everywhere. The bread roll of the sea.
sockherring|Sock herring|s|*|md|*|1|16|slim|X|r|Always swims in pairs. One is always missing.
pocketcod|Pocket cod|s|*|*|*|2|24|round|N|x|Fits in any pocket. Please don't try.
toastfish|Toast flounder|s|*|d|*|2|32|flat|p|W|Golden brown on both sides. Lands butter side down.
queueel|Queue eel|s|*|en|*|3|70|long|G|l|Always waits its turn. Very polite, very long.
pillowpuff|Pillow puffer|s|pu|de|*|2|58|puff|y|x|Gets big when it's scared. Also when it's happy.
brellajelly|Umbrella jelly|s|*|*|r|2|85|jelly|v|i|Only goes out when it rains. Very sensible.
sundaybream|Sunday bream|s|*|d|c|2|40|round|o|y|Does nothing all day and is very good at it.
lanternsnap|Lantern snapper|s|*|n|*|3|110|round|k|f|Carries its own night light. It isn't scared, it says.
pajamaperch|Pajama perch|s|*|n|*|2|36|round|b|x|Already dressed for bed.
shoelace|Shoelace eel|s|ua|*|*|1|30|long|r|x|Comes undone all the time.
creaseray|Crease ray|s|pua|d|*|3|90|ray|S|x|Flat as a shirt. Somebody ironed this one.
kiteray|Kite ray|d|u|d|c|4|230|ray|c|y|Flies under water. The string is long gone.
partywrasse|Party wrasse|s|u|de|*|2|75|slim|i|y|Throws a small party every time it's caught.
traffictang|Traffic tang|s|u|d|*|1|44|flat|r|g|Red in front, green at the back. Everyone else stops.
moonsquid|Moon squid|s|aw|n|c|3|180|squid|x|v|Writes poems in its own ink. None of them rhyme.
bookcrab|Book crab|s|*|e|*|1|38|crab|r|k|Walks sideways because it's reading.
fallenstar|Fallen star|s|*|n|c|1|65|star|y|o|Fell from the sky. That's what it tells everyone.
glovecrab|Glove crab|s|w|*|*|2|95|crab|b|x|Two gloves and eight cold feet.
frostcod|Frost cod|s|w|*|*|2|48|round|c|x|Says its ears are cold. It has no ears.
scarfeel|Scarf eel|s|w|mde|*|3|130|long|r|n|Likes to hang around your neck. Grandma approves.
flakefish|Flake fish|s|w|*|r|1|120|slim|x|c|No two are the same. All of them are white.
bakersole|Baker's sole|s|pa|m|*|2|52|flat|n|N|Gets up at four. Smells a bit like bread.
thunderbarb|Thunder barb|s|pu|*|r|3|210|round|K|y|Never touch it with wet hands. You have wet hands.
harpfish|Harp fish|s|pa|e|c|2|115|flat|v|y|Hums the same four notes all evening.
mullet|Captain's mullet|s|*|d|*|2|46|slim|B|x|Serious in the front, party at the tail.
longlunch|Long lunch|d|*|d|*|4|160|long|o|n|A fish so long that its two ends have never met.
anvil|Anvil fish|d|aw|*|*|4|240|box|S|K|Heavier than it looks, and it looks heavy.
wardrobe|Wardrobe fish|d|*|n|*|4|320|box|W|Y|Big and dark. Something may live inside.
grandpa|Grandpa fish|d|*|e|r|4|420|round|X|s|Older than the island. Has seen things. Won't say which.
pocketwhale|Pocket whale|d|uw|m|c|4|600|whale|b|x|The smallest whale in the world. Still too big for a bath.
mondaycarp|Monday carp|p|*|*|*|2|20|round|s|S|Needs five more minutes.
mudwaffle|Mud waffle|p|*|*|*|2|28|flat|E|N|Tastes like neither.
pennyfish|Penny fish|p|*|d|*|1|26|slim|o|Y|Make a wish, then put it back. Or don't.
teatrout|Tea trout|p|*|m|*|2|44|slim|t|n|Best after four to five minutes.
spoonfish|Spoon fish|p|*|e|*|2|50|slim|X|K|Good with soup. Bad in soup.
nightnoodle|Night noodle|p|*|n|*|2|62|long|k|v|Long, dark and slippery. Goes well with nothing.
glassguppy|Glass guppy|p|*|*|c|1|60|slim|c|c|You can see right through it. It doesn't mind.
tadpole|Question tad|p|pu|*|*|1|14|tad|k|G|Is it a frog yet? No. Is it a frog yet?
frog|Answer frog|p|pu|en|*|1|34|frog|g|l|It is a frog now.
lilypike|Lily pike|p|pua|d|*|3|100|long|G|i|Pretends to be a plant. Not very well.
mosskoi|Moss koi|p|p|*|*|3|140|round|l|x|Grows a small garden on its back.
blossomkoi|Blossom koi|p|p|d|c|2|125|round|i|x|Blushes when you look at it.
sunburn|Sunburn carp|p|u|d|c|2|70|round|r|n|Forgot the sunscreen. Again.
leaffish|Leaf fish|p|a|*|*|1|42|flat|o|t|Falls in autumn.
pumpkinpuff|Pumpkin puffer|p|a|en|*|2|135|puff|o|G|Practices its scary face all year.
fogloach|Fog loach|p|aw|m|*|2|88|long|X|c|Appears slowly. Leaves slowly.
icicle|Icicle fish|p|w|*|*|2|78|slim|c|x|Just hangs around.
slipperfish|Slipper fish|p|w|en|*|1|54|flat|i|n|Warm, soft, and never where you left it.
pondking|Pond king|p|*|en|r|4|380|round|g|Y|Wears a crown. Nobody knows who gave it to him.`, 'id name water season time sky size price shape c1 c2 line');

  // place: f flowers, t trees, g grass, w pond or sea edge, r rocks, l lamps, b beach · shy 1 calm to 3 very shy
  const BUGS = rows(`
pageturner|Page turner|f|pua|md|*|1|20|fly|x|c|Looks like an open book. Reads like one, too.
lemonflap|Lemon flap|f|pu|d|c|1|26|fly|y|x|Bright yellow. A little sour.
airmail|Air mail|f|ua|d|*|2|60|fly|b|r|Always delivers itself to the wrong flower.
curtainmoth|Curtain moth|l|*|n|*|1|30|moth|v|V|Closes at night.
jammoth|Jam moth|t|ua|en|*|1|34|moth|r|i|Loves light. And breakfast.
snowmoth|Snow moth|l|w|en|*|2|95|moth|x|c|Melts your heart. Not itself, luckily.
buttonbeetle|Button beetle|g|*|d|*|1|18|beetle|r|k|Four dots. Looks sewn on.
coinbeetle|Coin beetle|t|*|de|*|2|80|beetle|Y|W|Heads on one side. Also heads on the other.
knightbeetle|Knight beetle|t|u|en|*|3|240|horn|K|s|Brave, honest, afraid of birds.
beanbeetle|Bean beetle|t|pu|m|*|1|28|beetle|G|l|Looks like a bean. Has been planted twice.
candybug|Candy bug|f|u|d|c|2|70|beetle|i|x|Striped. Do not lick.
tileant|Tile ant|g|*|*|*|1|8|ant|t|e|Carries ten times its weight and complains about it.
choircricket|Choir cricket|g|ua|en|*|2|46|hop|g|G|Sings in a group. Is always the loudest.
sofahopper|Sofa hopper|g|pua|d|*|1|22|hop|l|y|Full of springs.
iceskater|Ice skater|w|w|d|*|2|90|skater|c|x|Does a little spin when nobody is looking.
puddleskater|Puddle skater|w|pua|md|*|1|24|skater|K|c|Walks on water. Doesn't make a fuss about it.
needlefly|Needle fly|w|u|d|*|2|65|dragon|b|c|Fast and thin. Sews up the sky.
kettlefly|Kettle dragonfly|w|a|de|*|2|85|dragon|r|o|Hums like water just before it boils.
dozybee|Dozy bee|f|pu|md|*|1|25|bee|y|k|Works hard, after a nap.
blanketbee|Blanket bee|f|pa|d|*|1|32|bee|o|x|So fluffy that it can't feel its own feet.
nightlight|Night light|g|u|n|*|1|40|glow|f|k|Blinks twice for yes.
bluelight|Blue light|w|pa|n|c|2|120|glow|c|k|Blinks once for maybe.
rainsnail|Rain snail|g|*|*|r|1|30|snail|i|n|Brought its own house. And a hood.
marblesnail|Marble snail|r|*|mn|*|1|36|snail|v|x|Rolls downhill, walks uphill.
beachrunner|Beach runner|b|*|d|*|2|42|ant|n|N|Always late. Never says for what.
shellbug|Shell bug|b|pua|me|*|1|20|beetle|x|i|Fell asleep in a shell and liked it.
notastick|Not a stick|t|pua|*|*|2|75|stick|W|w|Just a stick. Please walk on.
saladbug|Salad bug|t|ua|d|*|2|68|beetle|l|g|Nervous around lunch time.
rolypebble|Roly pebble|r|*|*|*|1|12|pill|s|S|Rolls up when you tell it a secret.
scarfbeetle|Scarf beetle|r|w|*|*|1|50|beetle|r|x|Dressed by its grandmother.
clockspider|Clock spider|t|aw|n|*|2|100|spider|k|Y|Eight legs, all on time.
emberbug|Ember bug|r|aw|e|*|2|110|beetle|o|r|Warm to the touch. Popular in winter.
curtainqueen|Queen of curtains|f|u|m|c|3|300|fly|V|Y|Lets you look. Not for long.
northflutter|Northern flutter|f|w|n|c|3|320|moth|C|v|Has the whole night sky on two wings.`, 'id name place season time sky shy price shape c1 c2 line');

  const SHELLS = rows(`
fanshell|Fan shell|10|fan|i|x|Good for one very small person on a hot day.
twistshell|Twist shell|14|cone|n|N|Put it to your ear: it's the neighbor's washing machine.
moonshell|Moon shell|18|round|x|X|Full once a month. The rest of the time, half.
stripecone|Stripe cone|16|cone|o|x|Looks like ice cream. We checked. It isn't.
bluemussel|Blue mussel|8|flat|B|c|Very strong. Never brags about it.
earshell|Ear shell|22|flat|C|v|Listens well. Keeps every secret.
buttonshell|Button shell|6|round|n|p|Lost by a very elegant crab.
sunshell|Sun shell|26|fan|y|o|Still warm in the evening.
nightshell|Night shell|34|cone|V|k|Only washes up when it thinks nobody sees it.
glassdrop|Sea glass|12|round|C|c|Was a bottle once. Has been traveling since.
crownshell|Crown shell|55|cone|Y|y|The queen of the beach wants it back.
coralbit|Coral bit|20|coral|I|i|Looks like a tiny tree with big plans.`, 'id name price shape c1 c2 line');

  // Dug out of the ground at the little crosses. The last part is its block model (see things.js for how that works).
  const RELICS = rows(`
oldkey|Old key|60|Opens a door. We don't know which. We don't have that many doors.|3 7 0 6 3 2 Y/9 7.5 0 6 2 2 Y/12 9.5 0 1.5 2 2 Y
tinrobot|Tin robot|140|Walks two steps, then thinks about its life.|5 6 0 2 4 3 K/9 6 0 2 4 3 K/4 5 3 8 6 6 s/5 5.5 9 6 5 5 X/5.5 10.5 11 1.5 .5 1.5 r*/9 10.5 11 1.5 .5 1.5 r*
remote|Remote control|45|Controls nothing, but in a very convincing way.|5 3 0 6 11 2 k/6 4 2 4 2 .6 r/6 7 2 1.5 1.5 .6 X/8.5 7 2 1.5 1.5 .6 X/6 10 2 4 2 .6 K
stonebun|Stone bun|80|Baked a very long time ago. Still not done.|4 4 0 9 9 4 N/5 5 4 7 7 2 n/7 7 6 2 2 .6 W
tinyanchor|Tiny anchor|70|For ships that weigh less than a sandwich.|7 7 1 2 2 10 S/4 7 9 8 2 1.5 S/3 7 0 10 2 2 S/3 7 2 2 2 2 S/11 7 2 2 2 2 S
halfmug|Half a mug|30|Half empty. The other half is full of sand.|5 5 0 6 6 7 b/6 6 7 4 4 .4 e/11 7 2 2 2 4 b
dinotooth|Big old tooth|160|Somebody forgot to floss about a million years ago.|5 5 0 6 5 3 n/6 5.5 3 4 4 4 x/7 6 7 2 3 3 x
clockface|Stopped clock|90|Right twice a day. That's more than most of us.|3 6 0 10 3 10 W/4 9 1 8 .6 8 x/7.5 9.6 5 1 .4 3 k/7.5 9.6 4.5 3 .4 1 r
goldduck|Golden bath duck|260|Somewhere a king is taking a very boring bath.|4 5 0 8 6 4 Y/5 6 4 5 5 4 y/9.5 7 5 2.5 2.5 1.2 o
mapbit|Piece of a map|50|Shows this exact beach. X marks where you're standing.|3 3 0 10 10 .6 n/5 5 .6 2 5 .3 g/8 8 .6 3 1 .3 r/9 7 .6 1 3 .3 r
marble|Cloud marble|65|There's a tiny storm inside. It's rather angry.|5 5 0 6 6 6 c/6.5 6.5 6 3 3 .6 x
fossilfern|Stone fern|110|A plant that decided to stay.|3 3 0 10 10 2 S/7.5 4 2 1 8 .5 l/5 5 2 6 1 .5 l/5 7 2 6 1 .5 l/6 9 2 4 1 .5 l
fossilsnail|Stone snail|120|The slowest snail on record.|3 3 0 10 10 2 s/5 5 2 6 6 2 N/6.5 6.5 4 3 3 1.5 n
crownbit|Bent crown|300|The pond king says he has never seen it. He's blushing.|4 4 0 9 9 3 Y/4 4 3 2 2 3 Y/11 4 3 2 2 3 Y/4 11 3 2 2 3 Y/11 11 3 2 2 3 Y/7.5 12.6 1 2 .6 1.5 r
gamecart|Very old game|130|You have to blow into it first.|3 6 0 10 3 9 K/4.5 9 3 7 .6 5 v/4.5 9 1 7 .6 1 k
teaspoon|Left-handed spoon|25|Works in both hands. Prefers one.|4 7 0 9 1.5 1 X/2 6 0 4 3.5 1.4 X
bottleship|Ship in a bottle|180|Nobody knows how it got in. The crew would like to get out.|2 5 0 11 6 6 c~/13 7 1 2 2 3 W/5 7 1 6 2 1.5 w/7.5 7.5 2.5 1 1 3 x
moonrock|Moon stone|220|Jumps a little higher than other stones.|4 4 0 8 7 5 X/6 6 5 4 3 1 s/5 10.6 2 2 .5 1.5 s
buttonjar|Jar of buttons|75|All of them are from the same missing shirt.|4 4 0 8 8 8 c~/5 5 0 6 6 5 r/6 6 5 2 2 1 y/8.5 7 5 2 2 1 b/4 4 8 8 8 2 W
tinystatue|Statue of nobody|150|Looks a bit like you from the left.|4 4 0 8 8 3 S/6 6 3 4 3 6 s/6 5.5 9 4 4 4 s`, 'id name price line m');
  RELICS.forEach(r => { r.price = +r.price; });

  // ---- Flowers: 6 kinds, 9 colors. x white, y yellow and r red come from seeds, all others from crossing. ----
  const FLOWERS = { tulip: 'Tulip', daisy: 'Daisy', poppy: 'Poppy', bell: 'Bellflower', star: 'Star lily', rose: 'Rose' };
  const HUES = { x: 'white', y: 'yellow', r: 'red', o: 'orange', i: 'pink', b: 'blue', v: 'purple', g: 'green', k: 'black' };
  // ✏️ EDIT: what two colors make (chances out of 100, the rest looks like one of the parents)
  const MIX = { ry: { o: 65 }, rx: { i: 65 }, xx: { b: 35 }, br: { v: 65 }, by: { g: 65 }, vv: { k: 35 }, bi: { v: 50 }, oy: { y: 40 }, bv: { k: 20 }, bo: { g: 30 }, iy: { o: 50 }, gr: { o: 30 }, kv: { k: 60 } };
  const cross = (a, b, roll) => { const m = MIX[[a, b].sort().join('')] || {}; let at = roll * 100; for (const c in m) { if (at < m[c]) return c; at -= m[c]; } return at % 2 < 1 ? a : b; };

  // ---- Fields: step = minutes for each of 3 steps, again = keeps giving after the first harvest ----
  const CROPS = rows(`
radish|Radish|1|8|22|0|I|x|Ready before you've put the shovel away.
carrot|Carrot|3|12|34|0|o|g|Good for the eyes. Has never needed glasses.
mint|Mint|4|14|20|1|G|l|Will grow anywhere. Has tried everywhere.
berry|Strawberry|6|20|24|1|r|y|Nobody has ever eaten just one.
wheat|Wheat|5|10|26|0|Y|y|Bread, before.
tomato|Tomato|10|24|30|1|r|G|A fruit. Please don't put it in fruit salad.
corn|Corn|15|22|58|0|y|g|All ears.
pumpkin|Pumpkin|40|40|150|0|o|G|Takes its time. Worth the wait. Heavy.`, 'id name step seed price again c1 c2 line');
  CROPS.forEach(c => { c.step = +c.step; c.seed = +c.seed; c.again = c.again === '1'; });

  const FRUIT = rows(`
apple|Apple|14|r|G|Keeps the doctor away. We don't have a doctor. It works.
pear|Pear|15|l|G|Shaped like a pear. Of course it is.
cherry|Cherry|16|R|g|Always comes with a friend.
lemon|Lemon|17|y|G|Has an opinion about everything.
coconut|Coconut|20|W|n|Hard outside, soft inside. Like Clack.
peach|Peach|18|o|i|Fuzzy. Don't mention it.
mushroom|Mushroom|18|t|n|Popped up overnight. Didn't say hello.
honey|Honey|40|Y|y|The bees said yes. We asked.`, 'id name price c1 c2 line');

  const STUFF = rows(`
branch|Branch|4|W|w|A stick with potential.
wood|Wood|8|w|p|Good for nearly everything.
stone|Stone|6|s|S|Doesn't do much. Does it well.
clay|Clay|9|t|T|Mud with a plan.
reed|Reed|5|l|Y|Tall grass that wants to be a basket.
stardust|Star dust|90|f|Y|Fell off a star. It won't miss it.`, 'id name price c1 c2 line');

  // needs: any small fish = fish, any big one = bigfish, any flower = flower · gift: fast feet, luck (better fish), eyes (more insects), dream
  const DISHES = rows(`
toast|Toast|wheat 1|32||bread|p|W|Simple. Perfect. Slightly too dark.
jam|Berry jam|berry 2|68|fast|jar|r|n|On bread, on pancakes, on your sleeve.
minttea|Mint tea|mint 1|30|eyes|cup|l|x|Wakes you up very politely.
popcorn|Popcorn|corn 1|72||bowl|y|r|Goes off like applause.
salad|Crunchy salad|radish 1,tomato 1|68|fast|bowl|g|r|You can hear people eat it from here.
mushroompan|Mushroom pan|mushroom 2|48||pan|t|n|Smells like a walk in the woods.
fishsoup|Fish soup|fish 1,carrot 1|80|luck|bowl|o|c|The spoon stands up by itself.
fishrolls|Fish rolls|fish 1,reed 1|62|luck|rolls|x|G|Six rolls. There were eight.
lemonade|Lemonade|lemon 2|46|fast|cup|y|c|Makes your whole face small.
coconutmilk|Coconut shake|coconut 2|56||cup|x|W|A holiday in a cup.
applepie|Apple pie|apple 2,wheat 1|76||pie|p|r|Best while too hot.
pearcrumble|Pear crumble|pear 2,wheat 1|78||pie|N|l|The crumbs are the point.
cherrycake|Cherry cake|cherry 2,wheat 1|82||cake|R|x|One cherry per slice. Look again: two.
peachtart|Peach tart|peach 2,wheat 1|84||pie|o|n|Tastes like the last day of school.
fruitsalad|Fruit salad|apple 1,pear 1,cherry 1|66|fast|bowl|i|y|No tomatoes. We talked about this.
pancakes|Pancakes|wheat 1,berry 1|74|fast|cake|p|r|A tower. It leans.
carrotcake|Carrot cake|carrot 2,wheat 1|120|eyes|cake|o|x|A vegetable in its best clothes.
coconutcake|Coconut cake|coconut 1,wheat 1|66||cake|x|n|Snows a little on every bite.
skewer|Veggie skewer|tomato 1,corn 1,mushroom 1|130||rolls|r|y|Everything tastes better on a stick.
pizza|Island pizza|tomato 1,wheat 1,mushroom 1|105||pie|r|y|Round, so it fits every hunger.
pumpkinsoup|Pumpkin soup|pumpkin 1|190|eyes|bowl|o|n|Like a blanket, but soup.
honeybread|Honey bread|honey 1,wheat 1|90|fast|bread|Y|p|Sticky fingers guaranteed.
feast|Captain's feast|bigfish 1,lemon 1,radish 1|210|luck|pan|b|y|Feeds six. Or Magnus.
partycake|Party cake|berry 2,wheat 2,honey 1|230||cake|i|y|Comes with candles and one wish.
dreamtea|Dream tea|mint 1,flower 1|60|dream|cup|v|f|Drink it in your hammock and wake up in another season.`, 'id name need price gift shape c1 c2 line');
  DISHES.forEach(d => { d.need = d.need.split(',').map(n => { const [id, k] = n.split(' '); return [id, +k]; }); });

  const TREES = { apple: 'Apple tree', pear: 'Pear tree', cherry: 'Cherry tree', lemon: 'Lemon tree', peach: 'Peach tree', palm: 'Palm tree', oak: 'Oak tree', fir: 'Fir tree' };

  // Everything that can be in the bag, by id: { kind, name, price, … }
  const ALL = {}; const add = (list, kind) => list.forEach(o => { o.kind = kind; ALL[o.id] = o; });
  add(FISH, 'fish'); add(BUGS, 'bug'); add(SHELLS, 'shell'); add(RELICS, 'relic'); add(CROPS, 'crop'); add(FRUIT, 'fruit'); add(STUFF, 'stuff'); add(DISHES, 'dish');
  CROPS.forEach(c => { ALL['seed-' + c.id] = { id: 'seed-' + c.id, kind: 'seed', crop: c.id, name: c.name + ' seeds', price: Math.round(c.seed / 4), c1: c.c1, c2: c.c2, line: 'Plant them in the ground and water them.' }; });
  for (const k in FLOWERS) for (const c in HUES) { const id = 'fl-' + k + '-' + c; ALL[id] = { id, kind: 'flower', flower: k, hue: c, name: HUES[c][0].toUpperCase() + HUES[c].slice(1) + ' ' + FLOWERS[k].toLowerCase(), price: c === 'k' ? 90 : c === 'g' || c === 'v' ? 45 : c === 'b' ? 35 : c === 'o' || c === 'i' ? 22 : 8, line: '' }; if ('xyr'.includes(c)) ALL['fs-' + k + '-' + c] = { id: 'fs-' + k + '-' + c, kind: 'fseed', flower: k, hue: c, name: HUES[c][0].toUpperCase() + HUES[c].slice(1) + ' ' + FLOWERS[k].toLowerCase() + ' seeds', price: 5, line: 'Plant them anywhere on grass.' }; }
  for (const k in TREES) ALL['sap-' + k] = { id: 'sap-' + k, kind: 'sapling', tree: k, name: TREES[k] + ' (small)', price: 20, line: 'Give it some room. It has plans.' };

  const DATA = { FISH, BUGS, SHELLS, RELICS, FLOWERS, HUES, MIX, cross, CROPS, FRUIT, STUFF, DISHES, TREES, ALL,
    SEASONS: { p: 'Spring', u: 'Summer', a: 'Autumn', w: 'Winter' }, TIMES: { m: 'Morning', d: 'Daytime', e: 'Evening', n: 'Night' } };
  if (typeof module !== 'undefined') module.exports = DATA; else root.DATA = DATA;
})(typeof window !== 'undefined' ? window : globalThis);
