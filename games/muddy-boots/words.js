'use strict';
/* Turns the bare logic of a case into a little story: where it happens, what people say, why, and how it ends.
   ✏️ EDIT: every text here can be changed. {N} name, {he} {him} {his}, {at} place, {the} thing, {hour}. */
if (typeof require !== 'undefined' && typeof LOGIC === 'undefined') { globalThis.LOGIC = require('./logic.js'); Object.assign(globalThis, require('./people.js')); }
// places: id: [short name, 'where it is', color of its tile]
const PLACES = {
  kitchen: ['Kitchen', 'in the kitchen', '#f2a65a'], garden: ['Garden', 'in the garden', '#6cbf5f'], attic: ['Attic', 'in the attic', '#a98467'], cellar: ['Cellar', 'in the cellar', '#7d7f94'], bath: ['Bathroom', 'in the bathroom', '#62b8d9'], garage: ['Garage', 'in the garage', '#d96a5b'],
  gym: ['Gym', 'in the gym', '#e58a3c'], library: ['Library', 'in the library', '#9a6b4b'], music: ['Music room', 'in the music room', '#8f6fd0'], lab: ['Lab', 'in the lab', '#4fae9d'], lunch: ['Lunch room', 'in the lunch room', '#e0a92e'], playground: ['Playground', 'on the playground', '#5aa8e0'],
  pier: ['Pier', 'on the pier', '#5f9fc4'], boat: ['Boat', 'on the boat', '#3f7fc0'], lighthouse: ['Lighthouse', 'in the lighthouse', '#d9605b'], market: ['Fish market', 'at the fish market', '#58b0a6'], cafe: ['Café', 'in the café', '#b9805a'], beach: ['Beach', 'on the beach', '#e6bd5c'],
  lobby: ['Lobby', 'in the lobby', '#c2556b'], roof: ['Roof', 'on the roof', '#7a86b8'], pool: ['Pool', 'at the pool', '#45b3e0'], elevator: ['Elevator', 'in the elevator', '#8b95a5'], laundry: ['Laundry', 'in the laundry room', '#77b7e8'], ballroom: ['Ballroom', 'in the ballroom', '#a65fc0'],
  barn: ['Barn', 'in the barn', '#c25a45'], wheel: ['Big wheel', 'on the big wheel', '#e2719a'], pond: ['Duck pond', 'at the duck pond', '#4fa7b5'], pies: ['Pie stand', 'at the pie stand', '#e09a4a'], maze: ['Corn maze', 'in the corn maze', '#a3b53c'], stage: ['Stage', 'on the stage', '#b04a6a'],
  dino: ['Dino hall', 'in the dino hall', '#7fa06a'], mummy: ['Mummy room', 'in the mummy room', '#d0a95c'], space: ['Space room', 'in the space room', '#54599e'], shop: ['Gift shop', 'in the gift shop', '#e27a7a'], paintings: ['Painting hall', 'in the painting hall', '#5f8f8a'], tower: ['Clock tower', 'in the clock tower', '#8c7bb0'],
  engine: ['Engine', 'in the engine', '#5d6675'], dining: ['Dining car', 'in the dining car', '#c98a4a'], sleeping: ['Sleeping car', 'in the sleeping car', '#6f78c4'], mail: ['Mail car', 'in the mail car', '#d9a441'], luggage: ['Luggage car', 'in the luggage car', '#9b6f52'], view: ['Glass car', 'in the glass car', '#5fb0d0'],
  lift: ['Ski lift', 'on the ski lift', '#6fa8dc'], sauna: ['Sauna', 'in the sauna', '#c98455'], igloo: ['Igloo', 'in the igloo', '#8ecbe8'], hut: ['Wood hut', 'in the wood hut', '#a5704a'], rink: ['Ice rink', 'on the ice rink', '#79bfe0'], hill: ['Sled hill', 'on the sled hill', '#9fb7d9'],
};
// things: id: [short name, 'the …', what it was good for]
const THINGS = {
  ladder: ['Ladder', 'the ladder', 'With the ladder {he} climbed in through a window.'], umbrella: ['Umbrella', 'the umbrella', '{He} hid behind the umbrella and walked right past everybody.'], broom: ['Broom', 'the broom', 'With the broom {he} swept away {his} own footprints. Most of them.'], flashlight: ['Flashlight', 'the flashlight', 'With the flashlight {he} found the way in the dark.'],
  teapot: ['Teapot', 'the teapot', '{He} carried the teapot, so everybody thought {he} was only making tea.'], rope: ['Rope', 'the rope', 'With the rope {he} pulled it out through the window.'], skateboard: ['Skateboard', 'the skateboard', 'On the skateboard {he} was gone in three seconds.'], backpack: ['Backpack', 'the backpack', 'It fitted into the backpack. Just about.'],
  trumpet: ['Trumpet', 'the trumpet', '{He} played the trumpet so badly that everybody covered their ears and closed their eyes.'], ruler: ['Ruler', 'the ruler', 'With the ruler {he} opened the lock. Kids, a ruler is for lines.'], ball: ['Ball', 'the ball', '{He} rolled the ball down the hall. Everybody looked at the ball. Nobody looked at {him}.'], net: ['Net', 'the net', 'One throw with the net, and it was {his}.'],
  bucket: ['Bucket', 'the bucket', '{He} put the bucket over it and walked away, whistling.'], oar: ['Oar', 'the oar', 'With the oar {he} pushed it into a little boat.'], crackers: ['Crackers', 'the crackers', '{He} gave the guard dog all the crackers. The dog says thanks.'], whistle: ['Whistle', 'the whistle', 'One blow on the whistle, and everybody ran out to look.'],
  camera: ['Camera', 'the camera', '“Smile!” said {N}. The flash was so bright that nobody saw what happened next.'], newspaper: ['Newspaper', 'the newspaper', '{He} looked through two holes in the newspaper. Nobody noticed. Really, nobody.'], beard: ['Fake beard', 'the fake beard', 'With the fake beard even {his} own mother said “Good evening, sir”.'], radio: ['Radio', 'the radio', 'Over the radio {he} said “The boss wants to see you”, and the guard went away.'],
  suitcase: ['Suitcase', 'the suitcase', 'It left the house in the suitcase, between two pairs of socks.'], sunglasses: ['Sunglasses', 'the sunglasses', '{He} wore the sunglasses, so nobody saw where {he} was looking.'], cart: ['Cart', 'the cart', '{He} put it on the cart, threw hay over it and rolled away.'], balloon: ['Balloon', 'the balloon', '{He} tied it to the balloon. It flew over the fence all by itself.'],
  cowbell: ['Cowbell', 'the cowbell', '{He} rang the cowbell. Everybody went looking for the cow. There was no cow.'], magnifier: ['Magnifier', 'the magnifier', 'With the magnifier {he} looked so clever that nobody asked any questions.'], duster: ['Duster', 'the duster', 'With the duster {he} looked like the cleaner. Cleaners can go everywhere.'], glue: ['Glue', 'the glue', '{He} put glue on the guard’s chair. The guard is still sitting there.'],
  pillow: ['Pillow', 'the pillow', '{He} hid it under the pillow and pretended to snore.'], lantern: ['Lantern', 'the lantern', '{He} blew out the lantern. In the dark it only took a second.'], sandwich: ['Sandwich', 'the sandwich', '{He} held up the sandwich and said “I’m only having lunch”.'], cards: ['Cards', 'the cards', '{He} did a card trick. Everybody looked at the wrong hand.'],
  skis: ['Skis', 'the skis', 'On the skis {he} was down in the valley before anybody could say “Hey!”.'], shovel: ['Shovel', 'the shovel', 'With the shovel {he} hid it in the snow and built a snowman on top.'], scarf: ['Scarf', 'the scarf', '{He} pulled the scarf up to {his} eyes. Everybody does that when it’s cold.'], thermos: ['Hot cocoa', 'the hot cocoa', '{He} gave everybody hot cocoa. Everybody closed their eyes and said “Mmmh”.'],
};
/* themes. loot: id: [the thing that's gone, titles, how it starts, why (3 times), what comes after] */
const THEMES = {
  house: { name: 'At Grandma’s house', at: ['kitchen', 'garden', 'attic', 'cellar', 'bath', 'garage'], with: ['ladder', 'umbrella', 'broom', 'flashlight', 'teapot', 'rope'], loot: {
    cake: ['the birthday cake', ['The missing cake', 'The empty plate'], 'Grandma turns 80 today, but her birthday cake is gone. Only crumbs are left!', ['{N} only wanted to try one corner. A cake has four corners. Then it had none.', '{N} wanted to test if it was poisoned. It wasn’t. {He} tested all of it, to be sure.', '{N} says the cake was looking at {him}.'], '{N} baked a new one. It looks like a shoe, but it tastes great.'],
    spoon: ['the golden spoon', ['The golden spoon', 'Soup without a spoon'], 'Grandma’s golden spoon is gone. Now everybody eats soup with a fork, and it takes forever.', ['{N} needed a tiny mirror to check {his} teeth.', '{N} thought food tastes better from a golden spoon. It doesn’t.', '{N} wanted to play the spoons in a band. With one spoon.'], '{N} gave it back and had to eat three bowls of soup. With a fork.'],
    cuckoo: ['the cuckoo from the clock', ['The silent clock', 'No more cuckoo'], 'The clock strikes, the little door opens, and nobody comes out. The wooden cuckoo is gone!', ['It said cuckoo every hour, all night long. {N} just wanted to sleep.', '{N} wanted to show the bird the real world.', '{N} thought it was a real bird and wanted to feed it.'], 'The cuckoo is back in the clock. {N} got ear plugs as a present.'],
    pickles: ['the last jar of pickles', ['The pickle problem', 'Who loves pickles?'], 'There was one jar of pickles left, and everybody wanted it. Now it’s gone.', ['{N} wanted to win the pickle contest. There is no pickle contest.', '{N} couldn’t open the jar and was too shy to ask for help.', '{N} dreams about pickles. Every night.'], '{N} shared the pickles with everybody. There was one each.'] } },
  school: { name: 'At school', at: ['gym', 'library', 'music', 'lab', 'lunch', 'playground'], with: ['skateboard', 'backpack', 'trumpet', 'ruler', 'ball', 'umbrella'], loot: {
    trophy: ['the school trophy', ['The empty glass case', 'Trophy gone!'], 'The school won one single trophy in 100 years. This morning the glass case was empty.', ['{N} wanted to know how it feels to win something.', '{N} used it as a flower pot. The flower is doing very well.', '{N} only wanted to polish it, and then it got late.'], 'The trophy is back, cleaner than ever. {N} now polishes it every Friday.'],
    bell: ['the school bell', ['The lesson that never ends', 'No bell today'], 'Somebody has taken the school bell. Now nobody knows when the lesson is over!', ['{N} wanted a longer break and mixed something up.', '{N} thought: no bell, no school. That’s not how it works.', '{N} needed a very, very loud alarm clock.'], 'The bell is back. {N} was allowed to ring it once, and everybody cheered.'],
    test: ['the math test', ['The test is gone', 'A very lucky class'], 'The math test has disappeared one hour before the lesson. The class looks surprisingly happy.', ['{N} wanted to help the class. Nobody had asked.', '{N} folded a paper plane out of it. It flew really well.', '{N} was looking for something to write a shopping list on.'], 'The test was written after all. {N} got the question “How many tests are too many?”'],
    skeleton: ['the plastic skeleton', ['Where is Mister Bones?', 'The bone thief'], 'Mister Bones, the plastic skeleton from the biology room, is not at his place. He can’t have walked.', ['{N} needed a dance partner who doesn’t step on feet.', '{N} thought he looked cold and wanted to buy him a sweater.', '{N} wanted to win at hide and seek. Nobody finds Mister Bones.'], 'Mister Bones is back. He now wears a sweater, a present from {N}.'] } },
  harbor: { name: 'At the harbor', at: ['pier', 'boat', 'lighthouse', 'market', 'cafe', 'beach'], with: ['net', 'bucket', 'oar', 'rope', 'crackers', 'whistle'], loot: {
    parrot: ['the captain’s parrot', ['The silent parrot', 'Where is Captain Beak?'], 'The captain’s parrot is missing! He only knows one sentence: “Not my fault!”', ['{N} wanted to teach him a second sentence. He learned “Still not my fault!”', '{N} thought the parrot looked bored and took him to the movies.', 'The parrot told {N} that he was hungry. He lied.'], 'The parrot is back on his shoulder. The captain’s shoulder, not {N}’s.'],
    map: ['the treasure map', ['The map without a map', 'X marks nothing'], 'The old treasure map is gone. The captain is sure: somebody wants to dig without him!', ['{N} dug all night and found an old boot. And then the other one.', '{N} held the map upside down and dug in the wrong country.', '{N} thought the X was a place to sign.'], 'They looked for the treasure together. It was a box full of chocolate, from 1987.'],
    lamp: ['the lamp of the lighthouse', ['Dark night', 'The lighthouse is just a house'], 'The big lamp is gone. Without the light it’s only a house. A very thin house.', ['{N} is a little bit afraid of the dark. Now it’s out.', '{N} wanted to read one more chapter in bed.', '{N} thought it was a disco lamp and had a small party.'], 'The lamp shines again. {N} got a night light, shaped like a duck.'],
    sandwich2: ['the world’s longest sandwich', ['Nine meters of sandwich', 'The big bite'], 'The harbor wanted to break a record with a sandwich nine meters long. Now there’s only a pickle left.', ['{N} started at one end and forgot to stop.', '{N} wanted to share it with the gulls. The gulls didn’t share.', '{N} thought it was for everybody, and {he} is everybody’s best customer.'], '{N} has a stomach ache and a world record. Nobody else has ever eaten that much.'] } },
  hotel: { name: 'At the Grand Hotel', at: ['lobby', 'roof', 'pool', 'elevator', 'laundry', 'ballroom'], with: ['camera', 'newspaper', 'beard', 'radio', 'suitcase', 'sunglasses'], loot: {
    plans: ['the secret submarine plans', ['The submarine plans', 'Top secret!'], 'The plans of a new submarine are gone. The hotel is full of spies, and all of them say they are tourists.', ['{N} wanted to build it in {his} bathtub.', '{N} thought it was a drawing of a very big cucumber.', '{N} always wanted to say “I have the plans” into {his} sleeve.'], 'The plans are safe again. It turned out that somebody had drawn the submarine without a door.'],
    recipe: ['the recipe for the secret sauce', ['Sauce, sauce, who has the sauce?', 'The secret sauce'], 'The cook’s most secret recipe is gone. Without the sauce the noodles are only noodles.', ['{N} wanted to know what tastes so good. It’s butter. It’s always butter.', '{N} wanted to open a restaurant in {his} car.', '{N} put the sauce on everything. Even on cereal.'], '{N} promised to tell nobody that it’s butter. Oh no.'],
    key: ['the key to room 13', ['Room 13', 'The key that wasn’t there'], 'Nobody has ever been inside room 13. Now its golden key is gone from the wall.', ['{N} thought there was a pool full of jelly in room 13. There’s only a broom.', '{N} collects numbers and only the 13 was missing.', '{N} had locked {his} own shoes in there. Long story.'], 'Room 13 is open for everybody now. Please be nice to the broom.'],
    mustache: ['the hotel boss’s mustache', ['The stolen mustache', 'The naked lip'], 'The hotel boss woke up without his mustache. So it was never real! But who has it now?', ['{N} wanted to look five years older.', '{N} thought it was a caterpillar and wanted to save it.', '{N} needed it for {his} cat. The cat looks great.'], 'The boss has his mustache back. He wears it upside down, and nobody dares to tell him.'] } },
  fair: { name: 'At the village fair', at: ['barn', 'wheel', 'pond', 'pies', 'maze', 'stage'], with: ['cart', 'balloon', 'cowbell', 'trumpet', 'ladder', 'rope'], loot: {
    pumpkin: ['the giant pumpkin', ['The giant pumpkin', '200 kilos are missing'], 'The biggest pumpkin in the country is gone. It’s as big as a small car. How do you lose that?', ['{N} wanted to live in it. It has no toilet.', '{N} planned to make soup for the whole town. The pot was too small.', '{N} wanted to be the prince of pumpkins.'], 'The pumpkin won first prize, and {N} had to carry it home. It took nine hours.'],
    pig: ['Princess, the prize pig', ['Princess is missing', 'A pig on the run'], 'Princess, the cleanest pig in the world, isn’t in her bed. There’s only her little crown.', ['{N} thought Princess needed a day off from being clean.', '{N} took her for a walk. Then Princess took {N} for a walk.', '{N} wanted to ask her how she keeps her skin so soft.'], 'Princess is back. She is very muddy and has never been so happy.'],
    ribbon: ['the blue ribbon', ['The blue ribbon', 'First prize for nobody'], 'The blue ribbon for first prize is gone. Without it nobody can win, and nobody goes home.', ['{N} had a wonderful goat and nobody had noticed.', '{N} needed something blue for {his} hat.', '{N} came last eleven times and was tired of it.'], '{N} got a ribbon of {his} own. On it is written “Best thief of the day”.'],
    pie: ['the pie with twelve fruits', ['Twelve fruits', 'The pie is a lie'], 'The judges were ready with their forks. But the famous pie with twelve fruits is gone!', ['{N} wanted to count the fruits. There were only eleven. Then none.', '{N} says {he} slipped, with an open mouth.', '{N} heard that fruit is healthy, so {he} ate all of it.'], '{N} told the judges how it tasted. The pie won. Everybody had to believe {him}.'] } },
  museum: { name: 'At the museum', at: ['dino', 'mummy', 'space', 'shop', 'paintings', 'tower'], with: ['magnifier', 'duster', 'glue', 'flashlight', 'backpack', 'broom'], loot: {
    bone: ['the tail bone of the dinosaur', ['The bone thief', 'A dinosaur without an end'], 'The last bone of the dinosaur’s tail is gone. It looks like somebody took a bite out of the past.', ['{N} promised a very big bone to a very small dog.', '{N} thought it was a doorstop.', '{N} broke it by accident, hid it and was red as a tomato all day.'], 'The bone is back. It’s on the wrong way round, but the dinosaur isn’t complaining.'],
    sandal: ['the mummy’s left sandal', ['The left sandal', 'The mummy has cold feet'], 'The mummy has had two sandals for 3000 years. Since this morning it has one.', ['{N} had only one sandal too. Now {he} had a pair.', '{N} wanted to know which size a mummy wears. It’s 41.', '{N} wanted to see if the mummy would come and get it.'], '{N} knitted the mummy a pair of socks to say sorry.'],
    goose: ['the painting “Lady with Goose”', ['Lady without goose', 'The empty frame'], 'Only the empty frame is left of the famous painting “Lady with Goose”. The guard didn’t notice for two weeks.', ['{N} thought the goose looked exactly like {his} aunt.', '{N} wanted to paint a second goose, so the first one isn’t alone.', '{N} had a hole in the wall at home and needed something flat.'], 'The painting is back. It now has two geese, and more visitors than ever.'],
    moon: ['the moon rock', ['The moon rock', 'A small piece of moon'], 'The moon rock is gone. In its place lies a potato. Somebody hoped nobody would see it.', ['{N} wanted to know if the moon is made of cheese. It isn’t. Poor teeth.', '{N} needed one more stone for {his} garden path.', '{N} promised somebody the moon and had to start somewhere.'], 'The rock is back. The potato is still there too. It has its own sign now.'] } },
  train: { name: 'On the night train', at: ['engine', 'dining', 'sleeping', 'mail', 'luggage', 'view'], with: ['pillow', 'lantern', 'sandwich', 'cards', 'umbrella', 'suitcase'], loot: {
    horn: ['the horn of the train', ['The train that said nothing', 'No toot tonight'], 'The horn of the train is gone. The driver has to lean out of the window and shout “TOOT!”', ['It tooted eleven times a night. {N} had counted.', '{N} wanted it for {his} bike. The bike is now very scary.', '{N} just wanted to toot once. Only once in {his} life.'], 'The train toots again. {N} was allowed to do it at every station.'],
    muffin: ['the last chocolate muffin', ['The last muffin', 'Crumbs on the train'], 'One single chocolate muffin was left on the whole train. Eleven people wanted it. Now it’s gone.', ['{N} heard it call {his} name.', '{N} wanted to save it from the ten other people.', '{N} ate it in {his} sleep. {He} says.'], '{N} bought muffins for the whole train at the next station.'],
    tophat: ['the duke’s very tall hat', ['The very tall hat', 'The duke is cold'], 'The duke’s hat is one meter tall. It’s hard to lose it, but somebody made it.', ['{N} wanted to find out what’s inside. It’s a second, smaller hat.', '{N} used it as a tent for {his} teddy bear.', '{N} always wanted to be taller.'], 'The duke got his hat back and gave {N} the smaller one from inside.'],
    letters: ['a bag full of love letters', ['The love letters', 'The mail thief'], 'A whole bag of love letters is gone. Half of the country is waiting for an answer!', ['{N} wanted to see if there was one for {him}. There were three.', '{N} thought it was a very crunchy pillow.', '{N} wanted to correct the spelling.'], 'All the letters arrived. Next spring there are eleven weddings.'] } },
  snow: { name: 'In the snowy mountains', at: ['lift', 'sauna', 'igloo', 'hut', 'rink', 'hill'], with: ['skis', 'shovel', 'scarf', 'thermos', 'rope', 'lantern'], loot: {
    globe: ['the big snow globe', ['Snow without a globe', 'The little winter'], 'The old snow globe is gone. People say it snows for real whenever somebody shakes it.', ['{N} wanted school to be closed for snow and shook it for two hours.', '{N} thought there were real tiny people inside and wanted to help.', '{N} is always too warm.'], 'The globe is back. The snow outside is two meters high. {N} is shovelling.'],
    yeti: ['the yeti costume', ['The yeti is gone', 'Big feet, no yeti'], 'Every winter somebody plays the yeti for the tourists. Now the costume is gone, and two yetis were seen.', ['{N} was cold. Really cold.', '{N} wanted a hug, and everybody hugs the yeti.', '{N} met the other yeti. Nobody knows who that was.'], '{N} is now the official yeti of the mountain. {He} is very good at it.'],
    sled: ['the fastest sled of the world', ['The fastest sled', 'Red sled, dead end'], 'The race starts in one hour, and the fastest sled of the world is gone.', ['{N} only wanted to sit on it. It started by itself.', '{N} needed it to carry the shopping. The eggs didn’t make it.', '{N} wanted to come second just once. {He} usually comes last.'], '{N} drove in the race and came second. {He} cried a little.'],
    marsh: ['the bag of marshmallows', ['The marshmallow mystery', 'Sticky fingers in the snow'], 'The fire is burning, the sticks are ready, and the giant bag of marshmallows is gone.', ['{N} built a tiny snowman out of them. It’s very cute.', '{N} wanted to see how many fit into one mouth. It’s nineteen.', '{N} used them as ear plugs because of the singing.'], '{N} brought new ones. This time everybody got the same number. {N} got one less.'] } },
};
const CASE = (() => {
  const L = LOGIC, NUM = ['no', 'one', 'two', 'three', 'four', 'five'];
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1), hash = (a, b = 0) => { let h = Math.imul(a ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul(b + 77, 0xC2B2AE35); h ^= h >>> 13; h = Math.imul(h, 0x27D4EB2F); return (h ^ h >>> 15) >>> 0; };
  const list = (l, w = 'and') => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' ' + w + ' ' + l[l.length - 1];
  const fill = (s, p) => { const she = p.she; return s.replace(/\{(N|he|him|his|He|His)\}/g, (_, k) => k === 'N' ? p.name : ({ he: she ? 'she' : 'he', him: she ? 'her' : 'him', his: she ? 'her' : 'his', He: she ? 'She' : 'He', His: she ? 'Her' : 'His' })[k]); };

  // ---- casting: who takes part, where it is, what can be seen on them ----
  function cast(R, n, want = {}) {
    const ids = Object.keys(PEOPLE), who = []; for (const id of R.mix(ids)) if (who.length < n && !who.some(x => PEOPLE[x].name[0] === PEOPLE[id].name[0])) who.push(id);
    const theme = want.theme || R.pick(Object.keys(THEMES)), T = THEMES[theme], marks = {}, full = (1 << n) - 1;
    for (const id of ['button', 'mud', 'paint']) { let m = 0; for (const p of R.mix([...Array(n).keys()]).slice(0, 1 + R.int(n > 3 ? 2 : 1))) m |= 1 << p; marks[id] = m; }
    return { who, theme, loot: want.loot || R.pick(Object.keys(T.loot)), places: R.mix(T.at).slice(0, n), things: R.mix(T.with).slice(0, n), hour: 1 + R.int(6), marks, list: seen(who, marks, full) };
  }
  function seen(who, marks, full) {   // everything a clue can point at, with the suspects it fits
    const m = {}, put = (id, p) => { m[id] = (m[id] || 0) | 1 << p; };
    who.forEach((id, p) => { const l = PEOPLE[id].look; put('hair:' + l.hair[1], p); put('shoe:' + l.shoe, p); if (l.glasses) put('glasses', p); if (l.hat) put('hat', p); });
    Object.assign(m, marks); return Object.keys(m).filter(id => m[id] && m[id] !== full).map(id => ({ id, m: m[id], dog: TRAITS[id].dog }));
  }
  function build(seed, lv, want = {}) {
    const P = L.make(seed, lv, (R, n) => cast(R, n, want), { ...want.over, once: want.once }); if (!P) return null;
    const X = P.extra; P.R = null; delete P.extra; Object.assign(P, { who: X.who, theme: X.theme, loot: X.loot, places: X.places, things: X.things, hour: X.hour }); return dress(P, X.marks);
  }
  function dress(P, marks) {   // the values of every column with their words; only marks that matter are shown (and some that don't, in the harder levels)
    P.vals = P.cols.map(k => k === 'place' ? P.places : k === 'thing' ? P.things : k === 'time' ? Array.from({ length: P.n }, (_, i) => P.hour + i) : P.who);
    P.marks = {}; for (const id in marks) if (P.clues.some(c => c.see === id) || (P.lv > 2 && hash(P.seed, id.length) % 3 === 0)) P.marks[id] = marks[id];
    return P;
  }
  const person = (P, p) => PEOPLE[P.who[p]], short = (P, c, v) => P.cols[c] === 'place' ? PLACES[P.vals[c][v]][0] : P.cols[c] === 'thing' ? THINGS[P.vals[c][v]][0] : P.vals[c][v] + ':00';
  const at = (P, v) => PLACES[P.places[v]][1], the = (P, v) => THINGS[P.things[v]][1], oc = (P, v) => `${P.hour + v} o’clock`;
  // "was in the garden", "had the rope", "came at 3 o'clock" (no: the opposite)
  const did = (P, c, v, no) => { const k = P.cols[c]; return k === 'place' ? `was ${no ? 'not ' : ''}${at(P, v)}` : k === 'thing' ? (no ? `did not have ${the(P, v)}` : `had ${the(P, v)}`) : no ? `did not come at ${oc(P, v)}` : `came at ${oc(P, v)}`; };
  const ref = (P, [c, v], me) => !c ? (v === me ? 'I' : person(P, v).name) : P.cols[c] === 'place' ? `the person ${at(P, v)}` : P.cols[c] === 'thing' ? `the person with ${the(P, v)}` : `the person who came at ${oc(P, v)}`;
  const either = (P, c, vs) => { const k = P.cols[c]; return k === 'place' ? list(vs.map(v => at(P, v)), 'or') : k === 'thing' ? list(vs.map(v => the(P, v)), 'or') : `at ${list(vs.map(v => P.hour + v), 'or')} o’clock`; };

  // ---- one clue as a sentence. me = who says it (-1 the dog, -2 nobody: a plain sentence) ----
  function fact(P, cl, me = cl.by, h = 0) {
    const n = P.n, full = (1 << n) - 1, one = L.one, v1 = L.low;
    if (cl.t === 'xor') return `One of these is true, the other one is wrong. A: ${fact(P, cl.x, -2)} B: ${fact(P, cl.y, -2)}`;
    if (cl.t === 'ord') {
      const a = ref(P, cl.a, me), b = ref(P, cl.b, me), place = P.cols[cl.c] === 'place', mine = b === 'I';   // (turned round when the speaker is the second one)
      const how = place ? (cl.r === 'next' ? 'right next to' : mine ? 'to the right of' : 'to the left of') : (cl.r === 'just' ? (mine ? 'right after' : 'right before') : mine ? 'after' : 'before');
      const [s, o] = mine ? [b, a] : [a, b]; return cap(`${s} ${place ? 'was somewhere ' : 'came '}${how} ${o}.`).replace('somewhere right next', 'right next');
    }
    const [ac, av] = cl.a, k = P.cols[cl.c], who = L.bits(cl.m), no = full & ~cl.m;
    if (!ac) {
      const s = ref(P, cl.a, me);
      if (one(cl.m)) { const v = v1(cl.m); if (me === -1) return k === 'place' ? `A photo shows ${s} ${at(P, v)}.` : k === 'thing' ? `${s}’s name is on ${the(P, v)}.` : `The camera at the door shows ${s} at ${oc(P, v)}.`; if (me >= 0 && s !== 'I' && h % 2 && k === 'place') return `I saw ${s} ${at(P, v)}.`; if (me >= 0 && s !== 'I' && h % 2 && k === 'thing') return `I saw ${s} with ${the(P, v)}.`; return `${s} ${did(P, cl.c, v)}.`; }
      if (one(no)) { const v = v1(no); if (s === 'I' && h % 3 === 1) return `${cap(k === 'place' ? at(P, v) : k === 'thing' ? the(P, v) : 'at ' + oc(P, v))}? No, ${k === 'thing' ? 'I didn’t have that' : 'that wasn’t me'}.`; return `${s} ${did(P, cl.c, v, true)}.`; }
      return `${s} ${k === 'place' ? 'was' : k === 'thing' ? 'had' : 'came'} ${either(P, cl.c, who)}.`;
    }
    if (!cl.c) {
      if (cl.see) { const t = TRAITS[cl.see]; return `Somebody ${t.with} ${did(P, ac, av)}.`; }
      const names = who.map(p => person(P, p).name); if (k !== 'who' && me >= 0 && P.cols[ac] === 'place' && h % 2) return `I saw somebody ${at(P, av)}. It was ${list(names, 'or')}.`;
      return `${names.length > 1 ? cap(list(names, 'or')) : names[0]} ${did(P, ac, av)}.`;
    }
    // two things that belong together, or don't
    if (one(cl.m)) return cap(P.cols[ac] === 'place' && k === 'thing' && h % 2 ? `the person with ${the(P, v1(cl.m))} was ${at(P, av)}.` : `${ref(P, cl.a)} ${did(P, cl.c, v1(cl.m))}.`);
    if (one(no)) return cap(P.cols[ac] === 'place' && k === 'thing' ? `the person with ${the(P, v1(no))} was not ${at(P, av)}.` : `${ref(P, cl.a)} ${did(P, cl.c, v1(no), true)}.`);
    return cap(`${ref(P, cl.a)} ${k === 'place' ? 'was' : k === 'thing' ? 'had' : 'came'} ${either(P, cl.c, who)}.`);
  }
  // the whole thing somebody says: {pre, fact, post}. The fact is what counts, the rest is who they are
  function say(P, i) {
    const cl = P.clues[i], h = hash(P.seed + 13, i * 7 + 3), f = cl.text || fact(P, cl, cl.by, h);
    if (cl.text) return { pre: '', fact: f, post: '' };
    if (cl.by < 0) { const t = cl.see && TRAITS[cl.see]; return { pre: cl.t === 'xor' ? 'Potato found a torn note.' : t ? `Potato found ${t.found}.` : cl.a[0] && cl.c ? ['Potato sniffed it out.', 'Potato found a clue.'][h % 2] : 'Look what Potato found!', fact: f, post: cl.t !== 'xor' && h % 5 < 2 ? DOGS[(h >>> 4) % DOGS.length] : '' }; }
    const p = person(P, cl.by), first = P.clues.findIndex(c => c.by === cl.by) === i, o = first ? 0 : 1, pick = l => l[(hash(P.seed, cl.by) + o) % l.length], long = f.length > 85;
    return h % 3 === 0 && !long ? { pre: pick(p.pre), fact: f, post: '' } : { pre: '', fact: f, post: h % 11 === 10 || long ? '' : pick(p.post) };
  }
  const plain = (P, i) => { const s = say(P, i); return [s.pre, s.fact, s.post].filter(Boolean).join(' '); };
  // what a clue talks about: people and values, to light them up
  function about(P, cl) { if (cl.t === 'xor') { const a = about(P, cl.x), b = about(P, cl.y); return [...a, ...b]; } const o = [cl.a]; if (cl.b) o.push(cl.b); if (cl.t === 'in') { const full = (1 << P.n) - 1, m = L.bits(cl.m).length > 2 ? full & ~cl.m : cl.m; if (cl.c) for (const v of L.bits(m)) o.push([cl.c, v]); else if (!cl.see) for (const p of L.bits(m)) o.push([0, p]); } return o; }

  // ---- the start and the end of the story ----
  const loot = P => { const l = THEMES[P.theme].loot[P.loot], o = P.own; return o ? [l[0], o.title ? [o.title] : l[1], o.start || l[2], l[3], l[4]] : l; }, title = P => { const t = loot(P)[1]; return t[hash(P.seed, 5) % t.length]; };
  function intro(P) {
    const [gc, gv] = P.goal, k = P.cols[gc], it = loot(P)[0];
    const where = k === 'place' ? `It was ${at(P, gv)}. So the thief was there too.` : k === 'thing' ? `One thing is sure: the thief had ${the(P, gv)}.` : `It happened at ${oc(P, gv)}. So the thief came at that time.`;
    const ask = k === 'place' ? `Who was ${at(P, gv)}?` : k === 'thing' ? `Who had ${the(P, gv)}?` : `Who came at ${oc(P, gv)}?`;
    const rules = [k === 'place' || P.cols.length > 1 ? `Everybody was in a different place${P.cols.includes('thing') ? ', with a different thing' : ''}${P.cols.includes('time') ? ', and came at a different time' : ''}.` : ''];
    if (P.lies) rules.push('Careful: one of them is a liar! Everything the liar says is wrong. All the others tell the truth, and so does Potato. The liar isn’t always the thief.');
    if (P.clues.some(c => c.t === 'ord' && P.cols[c.c] === 'place')) rules.push('Left and right: like on the map.');
    if (P.clues.some(c => c.r === 'just')) rules.push('“Right after” means one hour later.');
    return { title: title(P), start: loot(P)[2], where, ask, rules, it };
  }
  function ending(P) {
    const p = P.S[0].find(q => P.S[P.goal[0]][q] === P.goal[1]), x = person(P, p), l = loot(P), h = hash(P.seed, 21), c = k => P.cols.indexOf(k), out = [], v = k => P.S[c(k)][p];
    let how = `${x.name} was ${at(P, v('place'))}`; if (c('time') > 0) how = `At ${oc(P, v('time'))} ${x.name} was ${at(P, v('place'))}`; out.push(how + ', and nobody was looking.');
    if (c('thing') > 0) out.push(fill(THINGS[P.things[v('thing')]][2], x)); out.push(fill(l[3][h % l[3].length], x)); if (P.lies) out.push(P.liar === p ? `And ${x.she ? 'she' : 'he'} lied about it, too.` : `The liar was ${person(P, P.liar).name}, just for fun.`);
    return { p, it: l[0], lines: out, after: fill(l[4], x) };
  }
  // how somebody looks, in words (for the line-up and for screen readers)
  function look(P, p) { const l = person(P, p).look, o = [`${l.hair[1]} hair`]; if (l.glasses) o.push('glasses'); if (l.hat) o.push('a hat'); o.push(`shoe size ${l.shoe}`); for (const id of ['mud', 'button', 'paint']) if (P.marks[id] >> p & 1) o.push({ mud: 'muddy boots', button: 'a missing button', paint: 'paint on one hand' }[id]); return cap(o.join(', ')) + '.'; }

  // ---- hints: the next thought in words. where = a small push, why = the whole thought ----
  function news(P, N, out) {   // what we know after crossing out: "So Mia was in the garden." or "So Tom was not in the garden."
    const M = L.copy(N); L.strike(M, out); const got = [], done = new Set();
    for (const [p, c] of out) if (L.one(M[c][p]) && !done.has(p + ' ' + c)) { done.add(p + ' ' + c); got.push(`${person(P, p).name} ${did(P, c, L.low(M[c][p]))}`); }
    if (got.length) return `So ${list(got.slice(0, 3))}.`;
    const by = {}; for (const [p, c, v] of out) (by[c + ' ' + v] = by[c + ' ' + v] || []).push(p);
    return Object.entries(by).slice(0, 3).map(([k, ps], i) => { const [c, v] = k.split(' ').map(Number); return `${i ? 'And' : 'So'} ${list(ps.map(p => person(P, p).name), 'and')} ${ps.length > 1 ? did(P, c, v, true).replace('was not', 'were not') : did(P, c, v, true)}.`; }).join(' ');
  }
  function thought(P, N, s, brief) {
    const nm = p => person(P, p).name, q = i => `“${fact(P, P.clues[i], P.clues[i].by, hash(P.seed + 13, i * 7 + 3))}”`, no = i => `clue ${i + 1}`, cl = P.clues[s.cl], by = cl && cl.by >= 0 ? nm(cl.by) : 'Potato', so = s.out && s.out.length ? news(P, N, s.out) : '';
    if (brief) return so || '';
    if (s.k === 'rest') { const left = L.bits(N[s.c][s.p]).length > 1; return left ? { where: `Who can still be the one who ${did(P, s.c, s.v)}?`, why: `Only ${nm(s.p)} is left. Nobody else can be the one who ${did(P, s.c, s.v)}. So it’s ${nm(s.p)}.` } : { where: `Look at ${nm(s.p)}.`, why: so }; }
    if (s.k === 'cross') return { where: `Look at ${nm(s.p)}.`, why: `${nm(s.p)} ${did(P, s.c, s.v)}. So nobody else can be there too.`.replace('be there too', P.cols[s.c] === 'place' ? 'be there too' : 'have that too') };
    if (s.k === 'say' || s.k === 'link' || s.k === 'ord') {
      const lie = s.neg ? `${by} is the liar, so the opposite is true. ` : '', see = cl.see && TRAITS[cl.see], fit = see && L.bits(cl.m).map(nm);
      const where = see ? `Look at ${no(s.cl)}, and then at the faces and the shoes. Who ${see.has}?` : s.k === 'say' ? `Read ${no(s.cl)} again.` : s.k === 'ord' ? `Look at ${no(s.cl)}, and at ${P.cols[cl.c] === 'place' ? 'the map' : 'the times'}. Who fits where?` : `Look at ${no(s.cl)} again. You know more now.`;
      return { where, why: `${lie}${see && !s.neg ? `Only ${list(fit)} ${fit.length > 1 ? see.have : see.has}.` : `Clue ${s.cl + 1} says: ${q(s.cl)}`} ${so}` };
    }
    if (s.k === 'xor') { const x = L.truth(P, N, cl.x), y = L.truth(P, N, cl.y), a = x >= 0 ? ['A', x, 'B'] : ['B', y, 'A']; return { where: `Look at ${no(s.cl)}. What do you know about A and B now?`, why: `${a[0]} ${a[1] ? 'is true' : 'can’t be true'}. So ${a[2]} is ${a[1] ? 'wrong' : 'true'}. ${so}` }; }
    if (s.k === 'pair') { const [a, b] = L.bits(s.m); return { where: `Look at ${nm(s.p)} and ${nm(s.q)}. What is left for these two?`, why: `${nm(s.p)} and ${nm(s.q)} have only ${short(P, s.c, a)} and ${short(P, s.c, b)} left. One has the first, one has the second. So nobody else can have them. ${so}` }; }
    if (s.k === 'clash') return { where: `Read ${no(s.cl)} and ${no(s.cl2)} together. Can both be true?`, why: `${by} says: ${q(s.cl)} ${nm(P.clues[s.cl2].by)} says: ${q(s.cl2)} Both can’t be true. So one of these two is the liar, and all the others tell the truth.` };
    if (s.k === 'honest') return { where: `Compare ${no(s.cl)} with what you know.`, why: `What ${by} says is true: ${q(s.cl)} The liar never says anything true. So ${by} is not the liar.` };
    if (s.k === 'caught') return { where: `Compare ${no(s.cl)} with what you know.`, why: `${by} says: ${q(s.cl)} That can’t be true. So ${by} is the liar!` };
    if (s.k === 'whatif') {
      const M = L.copy(N), tell = []; for (const st of s.chain) { if (st.k !== 'cross') { const t = thought(P, M, st, true); if (t) tell.push(t.replace(/^So /, 'Then ')); } L.strike(M, st.out); let g; while ((g = L.step(P, M, 1 << s.p, new Set())) && g.k === 'cross' && !L.broken(M)) L.strike(M, g.out); }
      return { where: `Try this: what if ${nm(s.p)} is the liar?`, why: `What if ${nm(s.p)} is the liar? Then all the others tell the truth, and what ${nm(s.p)} says is wrong. ${tell.slice(0, 4).join(' ')} But that doesn’t fit together. So ${nm(s.p)} is not the liar.` };
    }
    return { where: '', why: so };
  }
  // a wrong accusation: which clue speaks against it?
  function against(P, p) {
    const s = L.against(P, p), n = person(P, p).name, [gc, gv] = P.goal;
    if (s.direct) { const cl = P.clues[s.cl], t = cl.see && TRAITS[cl.see], q = `Look at clue ${s.cl + 1}: “${fact(P, cl, cl.by, hash(P.seed + 13, s.cl * 7 + 3))}”`; return { cl: s.cl, text: t && !s.neg ? `It can’t be ${n}. ${q} Now look at ${n}.` : s.neg ? `It can’t be ${n}. ${q} But that was a lie!` : `It can’t be ${n}. ${q}` }; }
    const c = s.cl >= 0 ? ` Look at clue ${s.cl + 1} again, together with what you know.` : ` Look at the notebook again: somebody else is left for that.`; return { cl: s.cl >= 0 ? s.cl : -1, text: `${n} ${did(P, gc, gv, true)}.${c}` };
  }
  return { build, cast, seen, dress, say, plain, fact, about, intro, ending, look, thought, news, against, person, short, did, ref, title, loot, at, the, oc, hash, fill, list, cap };
})();
if (typeof module !== 'undefined') module.exports = { CASE, PLACES, THINGS, THEMES };
