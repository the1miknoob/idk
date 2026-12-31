'use strict';
// ✏️ EDIT: the ready lists. One line each: group | emoji and name | things, with a comma between them. Every thing starts with its emoji.
const READY = `Food|🍿 Snacks|🍕 Pizza,🍔 Burger,🍟 Fries,🌮 Taco,🍿 Popcorn,🍩 Donut,🍪 Cookie,🍦 Ice cream,🥨 Pretzel,🌭 Hot dog,🍫 Chocolate,🧁 Cupcake
Food|🍎 Fruits|🍎 Apple,🍌 Banana,🍇 Grapes,🍉 Watermelon,🍓 Strawberry,🍍 Pineapple,🥭 Mango,🍒 Cherry,🍑 Peach,🥝 Kiwi,🍋 Lemon,🍐 Pear,🍊 Orange,🥥 Coconut
Food|🥦 Vegetables|🥕 Carrot,🥦 Broccoli,🌽 Corn,🍅 Tomato,🥒 Cucumber,🥔 Potato,🍆 Eggplant,🧅 Onion,🧄 Garlic,🥬 Lettuce,🍄 Mushroom,🌶️ Hot pepper
Food|🥞 Breakfast|🥞 Pancakes,🧇 Waffles,🥐 Croissant,🥣 Cereal,🍳 Fried egg,🥓 Bacon,🍞 Toast,🥯 Bagel,🍓 Fruit bowl,🧀 Cheese,🍯 Honey,💤 No breakfast
Food|🍨 Ice cream flavors|🍫 Chocolate,🍦 Vanilla,🍓 Strawberry,🍋 Lemon,🌿 Mint,🥜 Peanut,🥥 Coconut,🍪 Cookie dough,🍌 Banana,🥭 Mango,☕ Coffee,🍒 Cherry
Food|🧀 Pizza toppings|🧀 Extra cheese,🍄 Mushrooms,🍍 Pineapple,🌶️ Hot pepper,🧅 Onions,🍅 Tomatoes,🥓 Bacon,🌽 Corn,🌿 Basil,🐟 Tuna,🥚 Egg,🧄 Garlic
Food|🥤 Drinks|💧 Water,🥛 Milk,🧃 Juice,🥤 Cola,🍵 Tea,🍫 Hot chocolate,🍋 Lemonade,🧋 Bubble tea,🍓 Smoothie,🥥 Coconut water,🫧 Sparkling water,☕ Coffee
Food|🍰 Desserts|🍰 Cake,🥧 Pie,🧁 Cupcake,🍮 Pudding,🍩 Donut,🍪 Cookies,🍨 Sundae,🍫 Brownie,🍡 Mochi,🍬 Candy,🥮 Filled cake,🍓 Fruit salad
Food|🥪 On a sandwich|🧀 Cheese,🥜 Peanut butter,🍓 Jam,🍯 Honey,🥚 Egg,🐟 Tuna,🥑 Avocado,🥒 Cucumber,🍅 Tomato,🧈 Just butter,🍫 Chocolate spread,🥬 Lettuce
Animals and nature|🐶 Pets|🐶 Dog,🐱 Cat,🐰 Rabbit,🐹 Hamster,🐠 Fish,🐢 Turtle,🦜 Parrot,🐍 Snake,🦎 Lizard,🐴 Horse
Animals and nature|🦁 Wild animals|🦁 Lion,🐯 Tiger,🐘 Elephant,🦒 Giraffe,🐼 Panda,🐻 Bear,🐺 Wolf,🦊 Fox,🐵 Monkey,🦓 Zebra,🦘 Kangaroo,🐨 Koala,🦛 Hippo,🦥 Sloth
Animals and nature|🐬 Sea animals|🐬 Dolphin,🐳 Whale,🦈 Shark,🐙 Octopus,🐢 Turtle,🦀 Crab,🐡 Pufferfish,🦭 Seal,🐧 Penguin,🦑 Squid,🐚 Snail,🪸 Coral
Animals and nature|🦉 Birds|🦉 Owl,🦅 Eagle,🦜 Parrot,🐧 Penguin,🦩 Flamingo,🦆 Duck,🦢 Swan,🐔 Chicken,🦚 Peacock,🕊️ Dove,🦃 Turkey
Animals and nature|🐞 Little crawlers|🐝 Bee,🦋 Butterfly,🐞 Ladybug,🐜 Ant,🕷️ Spider,🐌 Snail,🦗 Cricket,🪱 Worm,🪲 Beetle,🦟 Mosquito,🪰 Fly
Animals and nature|⛅ Weather|☀️ Sunny,🌧️ Rain,❄️ Snow,⛈️ Storm,🌫️ Fog,💨 Wind,🌈 Rainbow,☁️ Cloudy,🥵 Very hot,🥶 Freezing
Animals and nature|🍂 Seasons and holidays|🌸 Spring,☀️ Summer,🍂 Fall,❄️ Winter,🎃 Halloween,🎄 Winter holidays,🎆 New Year,🎂 My birthday,🏖️ Summer break
School|📚 School subjects|➗ Math,🔬 Science,📖 English,🌍 Geography,🏛️ History,🎨 Art,🎵 Music,⚽ P.E.,💻 Computers,🗣️ Languages
School|✏️ In my pencil case|✏️ Pencil,🖊️ Pen,🖍️ Crayon,📏 Ruler,✂️ Scissors,🧴 Glue,🧽 Eraser,🖌️ Brush,📎 Paper clip,🧮 Calculator,🩹 Tape,🔖 Sticky notes
School|🎒 The school day|🔔 First bell,🥪 Lunch break,📝 Pop quiz,🚌 Bus ride,👥 Group work,🎤 Giving a talk,🏃 Sports day,🧪 Experiments,🎬 Movie in class,🗺️ School trip,📚 Library time,🏠 Going home
School|🐶 Homework excuses|🐶 The dog ate it,🚌 Left it on the bus,🔋 Laptop was empty,🌧️ It got wet,😴 I fell asleep,📅 I thought it was for Friday,👽 Aliens took it,🖨️ The printer broke,🤷 What homework?,🏠 It's at home
School|🧠 Ways to study|🃏 Flashcards,🎧 With music,🤫 In silence,👥 With friends,🌙 Late at night,🌅 Early in the morning,📝 Writing notes,🗣️ Explaining it,🎥 Watching videos,😬 At the last minute
Free time|⚽ Sports|⚽ Soccer,🏀 Basketball,🏈 Football,⚾ Baseball,🎾 Tennis,🏐 Volleyball,🏊 Swimming,🥊 Boxing,⛳ Golf,🏒 Hockey,🛹 Skateboarding,🚴 Cycling,🧗 Climbing
Free time|🎨 Hobbies|📖 Reading,🎨 Drawing,🎮 Gaming,🎵 Making music,🍳 Cooking,📷 Taking photos,⚽ Sports,🌱 Gardening,🧩 Puzzles,💃 Dancing,✍️ Writing,🧶 Knitting,🎣 Fishing
Free time|🎸 Instruments|🎸 Guitar,🎹 Piano,🥁 Drums,🎻 Violin,🎺 Trumpet,🎷 Saxophone,🎤 My voice,🪕 Banjo,🪗 Accordion,🪘 Hand drum,🔔 Triangle
Free time|🌧️ Rainy day ideas|🎲 Board games,🛏️ Pillow fort,🍪 Baking,🎬 Movie marathon,📖 Reading,🎨 Painting,😴 A long nap,🧩 Big puzzle,🥾 Going out anyway,🧹 Tidying up,🎮 Video games
Free time|🎡 Rides and fun fairs|🎢 Roller coaster,🎡 Ferris wheel,🎠 Carousel,🚗 Bumper cars,👻 Ghost train,🌊 Water slide,🎯 Throwing darts,🍭 Cotton candy,🪞 Mirror maze,🎪 Circus tent
Free time|🏕️ Vacations|🏖️ Beach,🏔️ Mountains,🏙️ Big city,🏕️ Camping,⛷️ Ski trip,🚢 Boat trip,🏝️ Tiny island,🐘 Safari,🏰 Old castles,🛋️ Staying home,👵 Visiting family
Free time|🚲 Ways to get around|🚲 Bike,🚶 Walking,🚗 Car,🚌 Bus,🚂 Train,✈️ Plane,🚢 Ship,🛴 Scooter,🛹 Skateboard,🚁 Helicopter,🎈 Hot-air balloon,🐴 Horse
Everyday life|🧹 Chores|🍽️ Doing the dishes,🧹 Sweeping,🗑️ Taking out the trash,🧺 Laundry,🛏️ Making the bed,🐕 Walking the dog,🪴 Watering plants,🛒 Shopping,🪟 Cleaning windows,🍳 Cooking,🧽 Cleaning the bath
Everyday life|😊 Small joys|🛏️ Fresh sheets,🌧️ Rain at night,🍞 Smell of fresh bread,🎁 Surprise gift,❄️ First snow,🐶 A dog says hello,🎵 New favorite song,☀️ First warm day,🔋 100% battery,📅 No plans today,🧦 Warm socks,🪙 Finding a coin
Everyday life|😤 Small annoyances|🧦 Wet socks,🐌 Slow internet,🔋 Empty battery,🦟 Mosquito at night,⏰ Monday alarm,🎧 Tangled cable,🧊 Cold shower,🧱 Stepping on a toy brick,🚪 Hitting your toe,🥣 Soggy cereal,🔇 "Can you hear me?"
Everyday life|👃 Smells|🍞 Fresh bread,🌧️ Rain on a warm road,🌲 Forest,📖 New book,🌊 The sea,🍿 Popcorn,🌿 Cut grass,🔥 Campfire,🧼 Clean laundry,🍊 Oranges,🌹 Roses,🧀 Old cheese
Everyday life|👕 Clothes|👕 T-shirt,👖 Jeans,🧥 Warm coat,👟 Sneakers,🧦 Fun socks,🧢 Cap,🧣 Scarf,🩳 Shorts,🥾 Boots,🩴 Flip-flops,🕶️ Sunglasses,👔 Shirt and tie
Everyday life|📅 Days of the week|😩 Monday,😐 Tuesday,🐪 Wednesday,🙂 Thursday,🎉 Friday,😎 Saturday,😴 Sunday
Everyday life|🕒 Times of the day|🌅 Sunrise,☕ Breakfast time,🌤️ Late morning,🍽️ Lunch,😴 After lunch,🌇 Golden hour,🍲 Dinner,🛋️ Evening,🌙 Midnight,🦉 3 in the morning
Everyday life|🎨 Colors|🔴 Red,🟠 Orange,🟡 Yellow,🟢 Green,🔵 Blue,🟣 Purple,🟤 Brown,⚫ Black,⚪ White,🩷 Pink,🩵 Light blue,🩶 Gray
What if|🦸 Superpowers|🕊️ Flying,👻 Being invisible,⏱️ Stopping time,💪 Super strength,🧠 Reading minds,🏃 Super speed,🐶 Talking to animals,🌊 Breathing under water,✨ Teleporting,🔮 Seeing the future,🐜 Getting tiny,❄️ Making ice
What if|🏝️ On a lonely island|🔪 Pocket knife,🔥 Matches,📖 A thick book,⛺ Tent,🪢 Long rope,🎣 Fishing rod,🔭 Telescope,🧴 Sun cream,🎸 Guitar,🍫 Chocolate,🐶 My dog,🛶 Canoe
What if|🧑‍🚀 Dream jobs|🧑‍🚀 Astronaut,👩‍🍳 Chef,🧑‍🚒 Firefighter,👩‍⚕️ Doctor,🧑‍🏫 Teacher,👩‍🎨 Artist,🧑‍💻 Game maker,🐠 Diver,✈️ Pilot,🦁 Zookeeper,🎤 Singer,🕵️ Detective,👩‍🔬 Scientist
What if|🦄 Creatures of legend|🐉 Dragon,🦄 Unicorn,🧜 Mermaid,🧚 Fairy,👻 Ghost,🧙 Wizard,🤖 Robot,👽 Alien,🧞 Genie,🧌 Troll,🔥 Phoenix
What if|🏡 Dream house extras|🏊 Pool,🎬 Movie room,🌳 Tree house,🛝 Slide to breakfast,📚 Secret library,🎮 Game room,🌌 Star roof,🐶 Dog garden,🍿 Popcorn machine,🚁 Helipad,🧖 Sauna`.split('\n').map(l => { const [group, name, things] = l.split('|'), at = name.indexOf(' '); return { group, emoji: name.slice(0, at), name: name.slice(at + 1), things: things.split(',') }; });
// This site's own games and apps come from the site's page list, with their icons
const ownLists = () => { const all = (window.SiteJump && SiteJump.pages || []).filter(p => p[2] && !/^(tier-list|games|your-data|games\/trophies)\/$/.test(p[2])), pick = kind => all.filter(p => p[4] === kind).map(p => ({ text: p[1], icon: p[2].replace(/\/$/, '').split('/').pop() })); return [{ group: 'Mishmash', emoji: '🎮', name: 'Mishmash games', things: pick('game') }, { group: 'Mishmash', emoji: '🧰', name: 'Mishmash apps', things: pick('app') }].filter(l => l.things.length > 2); };
// ✏️ EDIT: ready-made rows (name, color)
const ROW_SETS = [
  [['S', '#ff7f7f'], ['A', '#ffbf7f'], ['B', '#ffdf7f'], ['C', '#ffff7f'], ['D', '#bfff7f'], ['F', '#7fbfff']],
  [['Love it', '#ff8fb8'], ['Like it', '#ffc36b'], ['It\'s okay', '#ffe873'], ['Not for me', '#9fd8ff']],
  [['5 ⭐', '#ffcf40'], ['4 ⭐', '#ffdd7a'], ['3 ⭐', '#ffeaa8'], ['2 ⭐', '#d6dcec'], ['1 ⭐', '#b4bdd6']],
  [['Yes', '#7be495'], ['Maybe', '#ffe27a'], ['No', '#ff8a8a']],
  [['Every day', '#7be495'], ['Sometimes', '#b9ec7a'], ['Rarely', '#ffe27a'], ['Never', '#ff8a8a'], ['Never tried', '#cfcfcf']],
  Array.from({ length: 10 }, (_, i) => [String(i + 1), ['#ffcf40', '#dfe5f2', '#f0b48a', '#ff9d9d', '#ffbf7f', '#fff07f', '#bfff7f', '#7fffd0', '#7fd4ff', '#c2a5ff'][i]]),
];
if (typeof module !== 'undefined') module.exports = { READY, ROW_SETS };
