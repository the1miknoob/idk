// Quizberry: questions written by hand. Only things that stay true.
(function (root) {
  'use strict';
  // ✏️ EDIT: topic|how hard (1 to 5)|question|right answer|wrong|wrong|wrong|one sentence that explains it
  const PICK = `space|1|What is in the middle of our solar system?|The Sun|Earth|The Moon|Jupiter|All eight planets go around the Sun.
space|1|What is the Sun?|A star|A planet|A moon|A comet|It looks bigger than other stars because it is so close to us.
space|1|How long does Earth need for one trip around the Sun?|One year|One day|One month|One week|It takes 365 days and about 6 hours, so every fourth year gets an extra day.
space|1|Which planet is called the red planet?|Mars|Venus|Saturn|Neptune|There is rust in the dust of Mars.
space|1|What goes around Earth about once a month?|The Moon|The Sun|Mars|The North Star|One trip takes the Moon about 27 days.
space|2|How many planets are in our solar system?|8|7|9|10|Pluto was number nine until 2006. Now it is called a dwarf planet.
space|2|What is the name of our galaxy?|The Milky Way|Andromeda|Orion|The Big Dipper|It has more than 100 billion stars.
space|1|What pulls everything down to the ground?|Gravity|Magnets|Air|Light|Everything with mass pulls on everything else, and Earth is very big.
space|2|Why can't you hear sounds in space?|There is no air|It is too cold|It is too dark|It is too far away|Sound needs something to travel through, like air or water.
space|2|What is a shooting star?|A bit of rock that burns up in the air|A star that falls down|A planet far away|A lamp on a satellite|Most of them are not bigger than a grain of sand.
space|3|How long does sunlight need to reach Earth?|About 8 minutes|About 1 second|About 1 day|About 1 year|So you always see the Sun as it was 8 minutes ago.
space|4|Which star is the closest one to us, after the Sun?|Proxima Centauri|Sirius|The North Star|Betelgeuse|Its light still needs more than four years to reach us.
space|3|What is a light-year?|A distance|A time|A weight|A speed|It is how far light goes in one year: about 9.5 trillion kilometers.
space|1|What do we call a person who flies to space?|An astronaut|An astronomer|A geologist|A diver|In Russia they are called cosmonauts.
space|3|Why does the sea rise and fall every day?|Mostly because of the Moon|Mostly because of wind|Mostly because of rain|Mostly because of ships|The gravity of the Moon pulls on the water.
space|3|What happens in a solar eclipse?|The Moon covers the Sun|Earth covers the Sun|The Sun goes out|Clouds cover the Sun|Never look at it without special glasses.
space|4|What is the largest moon of Saturn called?|Titan|Europa|Io|Phobos|Titan has clouds, rain and lakes of liquid gas.
space|3|On which planet is the Great Red Spot?|Jupiter|Mars|Saturn|Venus|It is a storm that is bigger than Earth.
space|3|What flies around the Sun between Mars and Jupiter?|The asteroid belt|The Milky Way|A black hole|Pluto|Millions of pieces of rock are there.
space|4|Where is the highest volcano of the solar system?|On Mars|On Earth|On the Moon|On Jupiter|Olympus Mons is more than twice as high as Mount Everest.
space|2|What can get out of a black hole?|Nothing, not even light|Only light|Only gas|Only very fast rockets|That's why it looks black.
space|4|How old is the universe, about?|13.8 billion years|13.8 million years|100 billion years|10,000 years|Earth is much younger: about 4.5 billion years.
space|3|What was the first satellite called?|Sputnik|Apollo|Voyager|Hubble|The Soviet Union launched it in 1957.
space|3|Which spacecraft took the first people to the surface of the Moon?|Apollo 11|Apollo 13|Sputnik 1|Voyager 1|Neil Armstrong and Buzz Aldrin landed in July 1969.
space|3|What are comets mostly made of?|Ice and dust|Iron|Fire|Glass|Near the Sun the ice turns to gas, and the comet gets a tail.
space|5|Which of these spacecraft is the farthest from Earth?|Voyager 1|Hubble|Apollo 11|Sputnik 1|It was launched in 1977 and has left the area of the planets.
space|4|Which planet lies on its side while it spins?|Uranus|Mars|Earth|Jupiter|Maybe something big crashed into it long ago.
space|4|Which two planets have no moons?|Mercury and Venus|Mars and Earth|Jupiter and Saturn|Uranus and Neptune|They are the two planets closest to the Sun.
space|3|Why do we have summer and winter?|Because Earth is tilted|Because Earth is sometimes closer to the Sun|Because the Moon covers the Sun|Because the Sun gets colder|When the north leans toward the Sun, it is summer there.
space|5|How hot is the surface of the Sun, about?|5,500 °C|500 °C|100,000 °C|1 million °C|Deep inside it is much hotter: about 15 million degrees.
space|1|What do you use to look at stars and planets?|A telescope|A microscope|A thermometer|A stethoscope|Galileo looked at Jupiter with one in 1610.
sports|1|How long is a soccer match, without extra time?|90 minutes|60 minutes|45 minutes|120 minutes|It has two halves of 45 minutes.
sports|1|Which card does a soccer player get who must leave the field?|A red card|A yellow card|A green card|A blue card|Two yellow cards also make a red one.
sports|1|How many rings are in the Olympic sign?|5|4|6|7|They stand for five parts of the world.
sports|1|How often do the Summer Olympics take place?|Every 4 years|Every year|Every 3 years|Every 10 years|The Winter Olympics are two years after them.
sports|1|Which medal do you get for second place?|Silver|Gold|Bronze|Copper|First gets gold, third gets bronze.
sports|1|For which sport do you need a racket?|Tennis|Golf|Soccer|Judo|You also use one in badminton and squash.
sports|2|How many points do you get for a basketball shot from far away?|3|2|1|5|Shots from closer give 2 points, free throws give 1.
sports|2|How many holes are in a full round of golf?|18|9|12|24|The player with the fewest shots wins.
sports|2|How long is a marathon?|About 42 km|About 10 km|About 21 km|About 100 km|The exact distance is 42.195 km.
sports|2|What is a hat-trick?|Three goals by one player|Two goals in one minute|A goal with the head|A goal from the middle line|The word first came from cricket.
sports|2|Which chess piece can jump over others?|The knight|The bishop|The rook|The queen|It moves in the shape of an L.
sports|1|Which chess piece is the strongest?|The queen|The king|The pawn|The bishop|She moves as far as she wants in every direction.
sports|2|How many squares are on a chessboard?|64|36|81|100|8 rows with 8 squares each.
sports|3|In tennis, which score comes after 30?|40|35|45|50|You count 15, 30, 40, and then you can win the game.
sports|3|How many events are in a decathlon?|10|5|7|12|"Deca" stands for ten.
sports|3|Which three sports make a triathlon?|Swimming, cycling, running|Running, jumping, throwing|Skiing, shooting, skating|Rowing, running, climbing|They come right after each other, without a break.
sports|4|How many events are in a heptathlon?|7|5|8|12|"Hepta" stands for seven.
sports|3|Which swimming stroke is the fastest?|Front crawl|Breaststroke|Backstroke|Butterfly|That's why everybody swims it in freestyle races.
sports|3|What is the highest score in one game of bowling?|300|100|200|1,000|You need twelve strikes in a row.
sports|2|In which country did judo start?|Japan|China|Brazil|Russia|Judo means "the gentle way".
sports|2|Which sport is played at Wimbledon?|Tennis|Golf|Cricket|Rugby|It is the oldest tennis tournament in the world.
sports|4|What is it called in golf when you need one shot less than planned?|A birdie|An eagle|A bogey|A strike|Two shots less is an eagle, one more is a bogey.
sports|2|What color is the shirt of the leader in the Tour de France?|Yellow|Green|Red|Blue|The race goes over about 3,500 km in three weeks.
sports|1|What do you hit the ball with in baseball?|A bat|A racket|A club|Your foot|Baseball bats are made of wood or metal.
sports|4|How high does a basketball hoop hang?|3.05 m|2.43 m|2.75 m|4 m|That's exactly 10 feet.
sports|4|How wide is a big soccer goal?|7.32 m|5 m|6 m|10 m|And it is 2.44 m high.
sports|3|What is the white ball in pool called?|The cue ball|The eight ball|The snow ball|The puck|You hit it with a stick called the cue.
sports|5|In which sport do England and Australia play for the Ashes?|Cricket|Rugby|Rowing|Polo|It has been going on since 1882.
sports|3|What is the referee called in baseball and cricket?|The umpire|The captain|The coach|The keeper|Tennis has an umpire too.
sports|2|How many people play in a tennis doubles match?|4|2|3|6|Two on each side of the net.
sports|4|What does the word karate mean?|Empty hand|Strong foot|Black belt|Quiet mind|You fight without weapons.
sports|3|How long is an Olympic swimming pool?|50 m|25 m|75 m|100 m|So a race over 100 m has one turn.
sports|3|Which country won the most men's soccer World Cups up to 2022?|Brazil|Germany|Italy|Argentina|Brazil won five times.
sports|1|What does a goalkeeper try to do?|Stop the ball|Score with the head|Count the points|Blow the whistle|In soccer, only goalkeepers may use their hands in their own box.
tech|1|What do you type with?|A keyboard|A mouse|A speaker|A screen|The letters are in this order since the days of typewriters.
tech|1|What does "www" stand for?|World Wide Web|World With Wires|Wide Window Web|Web Without Walls|Tim Berners-Lee invented it around 1990.
tech|1|Which of these passwords is the safest?|Mango-rain-7-Tiger!|123456|password|qwerty|Long ones with several words are hard to guess and easy to remember.
tech|1|What does "AI" stand for?|Artificial intelligence|Automatic internet|Always interesting|All information|It means that computers do things that normally need thinking.
tech|1|What is a screenshot?|A picture of what your screen shows|A broken screen|A video call|A kind of mouse|Handy when you want to show somebody a problem.
tech|1|How many minutes are in an hour?|60|100|24|30|And a day has 24 hours.
tech|2|Which part of a computer does the calculating?|The CPU|The mouse|The fan|The battery|It does billions of tiny steps in one second.
tech|3|What does the memory called RAM do?|It holds data while the computer is on|It keeps files when the power is off|It cools the computer|It prints pages|When you turn the computer off, RAM forgets everything.
tech|2|How many bits are in one byte?|8|2|10|100|A bit is just a 0 or a 1.
tech|2|Which of these is the most data?|A terabyte|A gigabyte|A megabyte|A kilobyte|Each step is about 1,000 times bigger than the one before.
tech|1|What is a bug in a program?|A mistake in the code|A small robot|A hidden camera|A fast computer|Finding and fixing bugs is called debugging.
tech|2|What is phishing?|Tricking people to steal their passwords|A game about fish|Making a website faster|Copying music|Never type your password on a page you came to by a strange message.
tech|1|What does Ctrl + C do on most computers?|It copies|It pastes|It prints|It closes the window|And Ctrl + V pastes it. On a Mac it is Cmd + C.
tech|2|What does Ctrl + Z do on most computers?|It takes back the last step|It saves|It copies|It zooms in|Very useful after a mistake!
tech|2|What language are web pages written in?|HTML|Latin|MP3|USB|This page is written in HTML too.
tech|3|What does CSS change on a web page?|How it looks|Who can read it|How fast the internet is|When it was made|Colors, sizes and places are all written in CSS.
tech|2|What is an algorithm?|A plan with clear steps|A broken program|A kind of screen|A computer virus|A recipe for a cake is a kind of algorithm too.
tech|3|Which of these is a programming language?|JavaScript|Bluetooth|Ethernet|Firewall|The games on this site are written in it.
tech|2|What does a loop do in a program?|It repeats something|It stops the computer|It draws a circle|It deletes a file|"Do this ten times" is a loop.
tech|3|How do you write 5 times 3 in most programming languages?|5 * 3|5 x 3|5 : 3|5 # 3|The star means times, and / means divided by.
tech|4|What is 1 + 1 in binary?|10|2|11|20|Binary only has 0 and 1, so two is written as 10.
tech|4|Which number does the first thing in a list have in most programming languages?|0|1|-1|10|Programmers start to count at zero.
tech|3|What does the "s" in https tell you?|The connection is encrypted|The page is always honest|The page is small|The page is a shop|Nobody in between can read it, but the page itself can still be bad.
tech|2|What is the cloud?|Computers far away that you use over the internet|A weather app|A wireless mouse|A server in the sky|They stand in huge halls called data centers.
tech|2|What is a pixel?|One tiny dot of a picture|A small keyboard|A kind of cable|A music file|A full HD screen has about 2 million of them.
tech|3|Which three colors make all colors on a screen?|Red, green, blue|Red, yellow, blue|Black, white, gray|Pink, green, orange|Look very closely at an old screen, and you can see them.
tech|3|What does GPS use to find out where you are?|Satellites|Cameras on streets|Birds|Magnets|Your phone listens to at least four satellites.
tech|3|What are "if" and "else" for in a program?|To choose between two ways|To repeat something|To make it louder|To add numbers|If it rains, take an umbrella, else wear a cap.
tech|1|Which of these files is a picture?|cat.png|cat.mp3|cat.txt|cat.zip|jpg, gif and webp are pictures too.
tech|2|Which of these files is music?|song.mp3|song.jpg|song.txt|song.html|wav and ogg are sound files too.
tech|4|What is special about open source software?|Everybody may read and change the code|It only works online|It costs a lot|It has no mistakes|Large parts of the internet run on it.
tech|5|What is the hexadecimal number FF in normal numbers?|255|15|100|1,515|F is 15, so FF is 15 × 16 + 15.
tech|5|When is an XOR gate on?|When exactly one input is on|When both inputs are on|When no input is on|Always|XOR is short for "exclusive or".
tech|2|How many zeros does one million have?|6|5|7|9|1,000,000 is a thousand times a thousand.
tech|3|How many zeros does one billion have in English?|9|6|8|12|Be careful: in some languages a word that sounds like billion means 12 zeros.
tech|2|How many degrees does a full circle have?|360|100|180|400|A quarter turn has 90 degrees.
tech|3|What is the number pi, about?|3.14|2.41|1.43|4.13|The way around a circle is pi times as long as the way across.
tech|3|What is the square root of 81?|9|8|18|27|Because 9 × 9 = 81.
tech|4|What is 2 × 2 × 2 × 2 × 2 × 2 × 2 × 2 × 2 × 2?|1,024|20|512|2,048|Ten times doubled, starting with 1.
tech|2|How do you get the area of a rectangle?|Length times width|Length plus width|Length minus width|Four times the length|A room of 4 m by 3 m has 12 square meters.
tech|3|What do the three angles of a triangle add up to?|180°|90°|360°|270°|Cut off the corners of a paper triangle and put them together: they make a straight line.
tech|4|You throw a coin twice. How likely is heads both times?|1 in 4|1 in 2|1 in 3|1 in 8|There are four ways it can go, and only one has two heads.
tech|4|Five people all shake hands with each other once. How many handshakes is that?|10|5|20|25|4 + 3 + 2 + 1 = 10.
science|1|What do most plants need to grow?|Light and water|Milk and sugar|Only sand|Music|With light, they turn water and air into sugar.
science|1|At which temperature does water freeze?|0 °C|10 °C|50 °C|100 °C|In the USA people say 32 degrees Fahrenheit.
science|1|At which temperature does water boil by the sea?|100 °C|50 °C|80 °C|200 °C|High in the mountains it boils earlier.
science|1|What pumps the blood through your body?|The heart|The lungs|The stomach|The brain|It beats about 100,000 times a day.
science|1|What does a thermometer measure?|Temperature|Weight|Time|Speed|"Thermo" stands for heat.
science|1|Which sense do you use with your nose?|Smell|Taste|Touch|Sight|Without smell, food tastes boring.
science|1|What do magnets pull?|Iron|Wood|Plastic|Glass|Nickel and cobalt work too.
science|1|What is the fastest?|Light|Sound|A rocket|A race car|Light could go around Earth more than 7 times in one second.
science|2|What do your lungs do?|They take oxygen out of the air|They break down food|They clean your blood of salt|They make you hungry|You breathe about 20,000 times a day.
science|2|How many bones does an adult have?|206|100|350|52|More than half of them are in your hands and feet.
science|2|What is the largest organ of your body?|The skin|The heart|The liver|The brain|Spread out, it would be about as big as a bed sheet.
science|3|Which organs clean your blood and make urine?|The kidneys|The lungs|The muscles|The ears|They look like two big beans.
science|3|Where is the smallest bone of your body?|In the ear|In the nose|In the little toe|In the hand|It is only about 3 mm long.
science|3|What is the longest bone in your body?|The thigh bone|The upper arm bone|A rib|The shin bone|It makes up about a quarter of your height.
science|3|What do red blood cells carry around?|Oxygen|Sound|Bones|Light|Iron in them makes blood red.
science|2|Which gas do plants take out of the air to grow?|Carbon dioxide|Helium|Hydrogen|Neon|And they give back oxygen.
science|3|What makes leaves green?|Chlorophyll|Chlorine|Copper|Paint from the soil|It catches the light for the plant.
science|2|Why do you see lightning before you hear the thunder?|Light is faster than sound|Thunder starts later|Your ears are slow|Clouds hold the sound back|Count the seconds: 3 seconds mean about 1 km.
science|2|What are the three states of matter?|Solid, liquid, gas|Hot, warm, cold|Red, green, blue|Big, medium, small|Ice, water and steam are the same stuff in three states.
science|2|What does a vaccine do?|It trains your body to fight an illness|It makes you sleep|It gives you vitamins|It makes your bones harder|Your body then already knows the enemy.
science|3|What do antibiotics help against?|Bacteria|Viruses|Broken bones|Allergies|They don't help against a cold, because viruses cause it.
science|3|Which vitamin does your skin make in the sun?|Vitamin D|Vitamin C|Vitamin A|Vitamin K|You need it for strong bones.
science|2|What is the hardest natural material here?|Diamond|Gold|Glass|Wood|Only a diamond can scratch a diamond well.
science|4|Which part of a cell makes its energy?|The mitochondrion|The nucleus|The cell wall|The membrane|Muscle cells have thousands of them.
science|3|What is DNA?|The building plan of living things|A kind of sugar|A bone in the neck|A gas in the air|The DNA of one cell is about 2 meters long.
science|3|What is the middle of an atom called?|The nucleus|The shell|The electron|The pole|It is tiny: an atom is mostly empty space.
science|4|Which part of an atom has a negative charge?|The electron|The proton|The neutron|The nucleus|Protons are positive, neutrons have no charge.
science|4|What does a pH of 7 mean?|It is neutral|It is a strong acid|It is a strong base|It is radioactive|Pure water has a pH of 7. Lemon juice has about 2.
science|3|Which gas makes the bubbles in soda?|Carbon dioxide|Oxygen|Helium|Hydrogen|It hides in the drink until you open the bottle.
science|1|What are old bones that turned to stone called?|Fossils|Crystals|Statues|Magnets|Footprints and leaves can become fossils too.
science|2|What probably ended the time of the dinosaurs?|An asteroid|A flood of people|An illness of plants|A very long night on the Moon|It hit Earth 66 million years ago, where Mexico is today.
science|4|What is hot liquid rock deep under the ground called?|Magma|Lava|Marble|Coal|It is only called lava when it comes out.
science|2|How many colors do people usually count in a rainbow?|7|5|3|12|Red, orange, yellow, green, blue, indigo and violet.
science|4|How fast is light, about?|300,000 km per second|300,000 km per hour|1,000 km per second|340 m per second|340 meters per second is the speed of sound.
science|3|What does the E mean in E = mc²?|Energy|Electricity|Earth|Einstein|m is the mass, and c is the speed of light.
science|5|Which blood type can almost everybody get in an emergency?|O negative|AB positive|A positive|B positive|People with this type are called universal donors.
animals|1|What do pandas eat most of the time?|Bamboo|Fish|Nuts|Honey|They need up to 38 kg of it every day.
animals|1|How many legs does a spider have?|8|6|10|4|Insects have 6.
animals|1|How many legs does an insect have?|6|8|4|100|If it has 8, it's a spider or one of its relatives.
animals|1|What does a caterpillar turn into?|A butterfly or a moth|A spider|A snail|A worm|In between it rests in a hard shell.
animals|1|Which of these birds can't fly?|The penguin|The eagle|The swan|The duck|But it swims like a torpedo.
animals|1|Which animal builds dams in rivers?|The beaver|The fox|The goose|The hippo|Some beaver dams are hundreds of meters long.
animals|1|Which animal sleeps upside down?|The bat|The owl|The cat|The squirrel|Its feet hold on without any work.
animals|2|What do honeybees collect from flowers to make honey?|Nectar|Leaves|Seeds|Petals|For one jar of honey, bees visit about 2 million flowers.
animals|2|What does a koala eat?|Eucalyptus leaves|Bamboo|Fish|Bananas|These leaves are poison for most other animals.
animals|2|How do fish breathe?|With gills|With lungs|With their tails|They don't breathe|Gills take oxygen out of the water.
animals|2|What does "extinct" mean?|There are none left|It is very fast|It lives in water|It is dangerous|The dodo and the woolly mammoth are extinct.
animals|2|What do you call an animal that only eats plants?|A herbivore|A carnivore|An omnivore|A predator|Cows, rabbits and elephants are herbivores.
animals|3|What do you call an animal that is awake at night?|Nocturnal|Tropical|Extinct|Tame|Owls and hedgehogs are nocturnal.
animals|3|What do you call an animal that eats plants and meat?|An omnivore|A herbivore|A carnivore|A vegetarian|Bears, pigs and most people are omnivores.
animals|3|How many hearts does an octopus have?|3|1|2|8|Two for the gills and one for the rest of the body.
animals|4|Which animal has fingerprints almost like ours?|The koala|The cat|The horse|The crab|Even experts can mix them up.
animals|4|What is a female fox called?|A vixen|A doe|A mare|A hen|The male one is just called a dog or a fox.
animals|2|What is a male chicken called?|A rooster|A duck|A bull|A ram|A female one is a hen.
animals|3|What is a female horse called?|A mare|A cow|A ewe|A hen|A male one is a stallion.
animals|2|Which of these animals is the closest relative of people?|The chimpanzee|The pig|The dog|The dolphin|Our DNA is about 98 percent the same.
animals|2|Which dinosaur had three horns?|Triceratops|Stegosaurus|Velociraptor|Diplodocus|"Tri" stands for three.
animals|3|What does the word dinosaur mean?|Terrible lizard|Big bird|Old stone|Green giant|An English scientist invented the word in 1842.
animals|4|What do you call animals with a backbone?|Vertebrates|Invertebrates|Mollusks|Insects|Fish, frogs, snakes, birds and mammals all have one.
animals|5|Which of these mammals has no teeth?|The anteater|The bat|The mole|The hedgehog|It licks up ants with a tongue as long as your arm.
animals|3|What can an axolotl do?|Grow back a lost leg|Fly|Live for 500 years|Make silk|It lives in water and always looks like a baby.
animals|3|Which bird lays the largest eggs?|The ostrich|The eagle|The swan|The penguin|One egg is as heavy as about 24 chicken eggs.
world|1|What is the largest ocean?|The Pacific|The Atlantic|The Indian Ocean|The Arctic Ocean|It is larger than all the land on Earth together.
world|1|What is the largest continent?|Asia|Africa|Europe|Antarctica|More than half of all people live there.
world|1|On which continent is the South Pole?|Antarctica|Africa|Australia|South America|The ice there is about 2 km thick on average.
world|1|Which big river flows through the rainforest of Brazil?|The Amazon|The Nile|The Rhine|The Mississippi|It carries more water than any other river.
world|1|Which line goes around the middle of Earth?|The equator|The date line|The Arctic Circle|The North Pole|It is about 40,000 km long.
world|2|What is the largest hot desert?|The Sahara|The Gobi|The Kalahari|The Atacama|It is about as big as the USA.
world|2|What is the largest island in the world?|Greenland|Madagascar|Iceland|Great Britain|It is part of the Kingdom of Denmark, but governs itself.
world|2|Which country do people call the Land of the Rising Sun?|Japan|Thailand|India|Egypt|The sun is on its flag too.
world|2|Which ocean is between Africa and Australia?|The Indian Ocean|The Pacific|The Atlantic|The Arctic Ocean|It is the warmest ocean.
world|4|What is the deepest lake in the world?|Lake Baikal|Lake Victoria|Lake Superior|Loch Ness|It is in Russia and more than 1,600 meters deep.
world|3|What is the deepest place in the ocean?|The Mariana Trench|The Great Barrier Reef|The English Channel|The Black Sea|It is about 11 km deep.
world|3|Which mountains stand between Europe and Asia?|The Urals|The Alps|The Andes|The Rocky Mountains|They run through Russia from north to south.
world|2|In which mountains is Mount Everest?|The Himalayas|The Alps|The Andes|The Rocky Mountains|The Himalayas still grow a few millimeters every year.
world|2|Which sea is between Europe and Africa?|The Mediterranean Sea|The Baltic Sea|The North Sea|The Black Sea|At its narrowest place it is only 14 km wide.
world|4|Which water is between Asia and North America?|The Bering Strait|The Strait of Gibraltar|The English Channel|The Red Sea|In the middle, Russia and the USA are only 4 km apart.
world|3|Which big city lies on two continents?|Istanbul|Cairo|Moscow|Athens|One part is in Europe, the other one in Asia.
world|1|On which day do children in the USA say "trick or treat"?|Halloween|Easter|Thanksgiving|New Year|That's on October 31.
world|3|What is the festival of lights in India called?|Diwali|Carnival|Thanksgiving|Halloween|People light small oil lamps and candles.
world|1|What is the Japanese art of folding paper called?|Origami|Karaoke|Sushi|Judo|"Ori" means folding, "kami" means paper.
world|3|Which language is the first language of the most people?|Mandarin Chinese|English|Spanish|French|But if you count everybody who speaks it, English wins.
history|1|Who lived in castles and wore armor?|Knights|Cowboys|Astronauts|Gladiators|A full suit of armor weighed about 20 kg.
history|1|What did the ancient Egyptians build for their kings?|Pyramids|Igloos|Windmills|Lighthouses in the desert|About 120 of them still stand today.
history|1|What was the Titanic?|A ship|A train|An airplane|A castle|It hit an iceberg on its very first trip.
history|2|Which language did the ancient Romans speak?|Latin|English|Dutch|Turkish|Spanish, French and Italian all come from it.
history|2|What are the picture signs of ancient Egypt called?|Hieroglyphs|Runes|Comics|Braille|The Rosetta Stone helped people to read them again.
history|2|Who were the Vikings?|Seafarers from the north of Europe|Warriors from Japan|Kings of Egypt|Farmers from Peru|They sailed to America about 500 years before Columbus.
history|2|What were the warriors of old Japan called?|Samurai|Vikings|Gladiators|Musketeers|Most of them carried two swords.
history|2|What did gladiators do?|They fought in arenas|They built roads|They wrote laws|They sailed ships|Up to 50,000 people watched them in the Colosseum.
history|2|Which wall cut a city in two from 1961 to 1989?|The Berlin Wall|Hadrian's Wall|The Great Wall|The Wall of China Town|Families lived on both sides and couldn't meet.
history|3|Who built Machu Picchu?|The Inca|The Romans|The Vikings|The Mongols|They built it without wheels or iron tools.
history|3|What was the Silk Road?|Trade routes between China and Europe|A street in Paris|A race track|A river in India|Silk, spices, paper and ideas traveled along it.
history|4|What was the Cold War about?|The USA and the Soviet Union against each other|A fight at the South Pole|A war in a very cold winter|A fight between Norway and Sweden|The two sides never fought each other directly.
history|4|Which ship brought the Pilgrims to America in 1620?|The Mayflower|The Titanic|The Santa Maria|The Beagle|The trip took 66 days.
history|3|What did the ancient Egyptians write on?|Papyrus|Plastic|Silk|Glass|It was made of a water plant, and the word paper comes from it.
history|2|Which of these ages came first?|The Stone Age|The Bronze Age|The Iron Age|The Middle Ages|People made tools of stone for more than 2 million years.
history|3|In which city did people vote about 2,500 years ago?|Athens|London|Moscow|Berlin|But women and slaves were not allowed to vote.
history|4|Which animals did Hannibal take across the Alps to fight Rome?|Elephants|Camels|Lions|Bears|That was in the year 218 BC.
history|5|What is the wedge writing on old clay tablets called?|Cuneiform|Alphabet|Runes|Braille|People wrote it in Mesopotamia, where Iraq is today.
art|1|Which two paints make green?|Blue and yellow|Red and blue|Red and yellow|Black and white|More yellow makes a lighter green.
art|1|Which two paints make orange?|Red and yellow|Blue and yellow|Red and blue|Green and white|More red makes it darker.
art|1|How many strings does a normal guitar have?|6|4|8|10|A bass guitar usually has 4.
art|2|How many strings does a violin have?|4|5|6|7|They are G, D, A and E.
art|2|How many keys does a big piano have?|88|66|100|44|52 white ones and 36 black ones.
art|1|What do you call a group of people who sing together?|A choir|A museum|A ballet|A gallery|Many choirs sing in four voices.
art|3|What does "piano" mean in a piece of music?|Quiet|Loud|Fast|Slow|It is Italian. The instrument was first called "quiet-loud".
art|3|What does "forte" mean in a piece of music?|Loud|Quiet|Slow|Sad|It is Italian for strong.
art|3|What does "allegro" mean in a piece of music?|Fast and lively|Slow and sad|Very quiet|With many pauses|It is Italian for cheerful.
art|4|What does "crescendo" mean?|Slowly getting louder|Getting slower|Very short|A sudden stop|The sign for it looks like a long <.
art|2|What does a conductor do?|Leads the orchestra|Sells the tickets|Tunes the piano|Builds instruments|The small stick is called a baton.
art|2|What is a picture that artists paint of themselves called?|A self-portrait|A landscape|A still life|A sketchbook|A selfie is a quick kind of self-portrait.
art|3|What does a still life show?|Things like fruit and flowers|A battle|A sleeping person|A map|The things don't move, so painters had a lot of time.
art|3|How many lines does the staff for notes have?|5|4|6|8|Notes sit on the lines and between them.
art|3|In which city can you see the Mona Lisa?|Paris|Rome|London|Venice|She hangs in the museum called the Louvre.
art|2|How many musicians play in a quartet?|4|2|3|8|A trio has three, a duet two.
art|3|What is a short poem from Japan with 5, 7 and 5 syllables called?|A haiku|A sonnet|A limerick|A ballad|Many of them are about nature.
art|4|What does a sharp sign (♯) do to a note?|It makes it a half step higher|It makes it a half step lower|It makes it longer|It makes it louder|A flat sign (♭) makes it lower.
words|1|Which of these words is a color?|Purple|Purpose|People|Purse|Red and blue together make purple.
words|1|Which word means the day after today?|Tomorrow|Yesterday|Tonight|Weekend|And the day before today is yesterday.
words|2|Which word rhymes with "blue"?|Shoe|Blow|Bowl|Now|They look different, but they sound the same at the end.
words|2|Which word rhymes with "night"?|Bite|Weight|Eight|Knit|English spelling and sound often don't match.
words|4|Which word rhymes with "though"?|Go|Tough|Cough|Through|Four words end with "ough", and all sound different!
words|1|Which letter don't you hear in "knife"?|K|N|F|I|Hundreds of years ago, people did say the k.
words|2|Which letter don't you hear in "island"?|S|I|L|N|Somebody added the s because the Latin word "insula" has one.
words|3|What is a palindrome?|A word that reads the same backward|A very long word|A word without vowels|A secret code|"Mom" and "level" are palindromes.
words|3|Which of these words reads the same backward?|Racecar|Letter|Lemon|Rocket|Try it from the end: r-a-c-e-c-a-r.
words|2|What does "ASAP" mean?|As soon as possible|As slow as possible|Always say a please|After school at the park|People write it when something is urgent.
words|2|Which of these words came into English from German?|Kindergarten|Pizza|Karaoke|Taco|It means "garden of children".
words|2|Which letter is used the most in English?|E|A|T|S|About one of eight letters is an e.
words|3|What is a synonym?|A word that means almost the same|A word that means the opposite|A word that sounds the same|A very old word|Big and large are synonyms.
words|3|Which sentence about the dog is written correctly?|The dog wags its tail.|The dog wags it's tail.|The dog wags its' tail.|The dog wag its tail.|"It's" is short for "it is", so it doesn't fit here.
words|2|Which sentence about a friend is written correctly?|You're my best friend.|Your my best friend.|Youre my best friend.|You my best friend.|"You're" is short for "you are".
words|3|Which sentence with "there" is written correctly?|They're there with their dog.|There they're with their dog.|Their there with they're dog.|They're their with there dog.|They're = they are, their = it belongs to them, there = in that place.
flags|1|Which country has a maple leaf on its flag?|Canada|Austria|Sweden|Japan|Maple trees give the syrup for pancakes.
flags|1|How many stars are on the flag of the USA?|50|13|25|100|One for every state.
flags|1|Which colors does the flag of France have?|Blue, white and red|Green, white and red|Black, red and gold|Blue, yellow and red|French people just call it "the tricolor".
flags|1|What is on the flag of Japan?|A red circle|A red star|A white cross|A green moon|The circle stands for the sun.
flags|1|What do the flags of Sweden, Norway, Denmark, Finland and Iceland all have?|A cross|A star|A crown|A lion|It is called the Nordic cross.
flags|2|Which of these countries has a square flag?|Switzerland|Japan|Norway|Canada|The only other square one belongs to Vatican City.
flags|2|Which flag shows an eagle that eats a snake on a cactus?|Mexico|Spain|Egypt|Albania|An old story says that Mexico City was built where people saw this.
flags|3|Which of these flags shows a dragon?|Bhutan|China|Vietnam|Mongolia|People in Bhutan call their country the land of the thunder dragon.
flags|3|Which of these flags shows a green tree?|Lebanon|Israel|Greece|Jordan|The tree is a cedar.
flags|3|Which of these flags shows a temple?|Cambodia|Thailand|India|Nepal|It is Angkor Wat, more than 800 years old.
flags|2|What is in the corner of the flags of Australia and New Zealand?|The flag of the United Kingdom|A kangaroo|A crown|A sheep|Both countries used to be British colonies.
flags|4|How many stars are on the flag of Australia?|6|5|4|12|One big star and the five stars of the Southern Cross.
flags|3|What do the 13 stripes on the flag of the USA stand for?|The first 13 colonies|13 presidents|13 rivers|13 wars|They became the first 13 states.
flags|2|Which of these flags is not a rectangle?|Nepal|Bhutan|Bangladesh|Sri Lanka|It is made of two triangles that stand for mountains.
flags|5|What is the study of flags called?|Vexillology|Flagology|Geology|Numismatics|It comes from the Latin word for flag, "vexillum".
capitals|1|Which capital lies on the river Thames?|London|Paris|Dublin|Vienna|The Thames flows into the North Sea.
capitals|1|Which capital is famous for its canals and bikes?|Amsterdam|Athens|Ankara|Lima|There are more bikes than people there.
capitals|2|Which capital is called the City of Light?|Paris|Berlin|Oslo|Madrid|It was one of the first cities with street lamps.
capitals|4|Which of these capitals lies the highest above the sea?|Quito|Madrid|Bern|Tokyo|It is about 2,850 meters high, in the Andes.
capitals|4|Which capital was built from nothing in the 1950s?|Brasília|Ottawa|Cairo|Lima|From above, the old plan looks like an airplane.
capitals|4|Which capital was called Edo until 1868?|Tokyo|Seoul|Beijing|Bangkok|The new name means "eastern capital".
capitals|3|Which capital of a country lies the farthest north?|Reykjavik|Helsinki|Oslo|Moscow|In June it hardly gets dark there.
capitals|2|Which of these capitals lies by the sea?|Copenhagen|Vienna|Madrid|Prague|You can take a train over the sea from there to Sweden.
map|1|Which direction is at the top of most maps?|North|South|East|West|Some very old maps have the south at the top.
map|1|What do we call a book full of maps?|An atlas|A dictionary|A diary|A cookbook|It is named after Atlas, who carries the sky in Greek stories.
map|1|What shows you where north is?|A compass|A ruler|A clock|A scale|Its needle is a small magnet.`;

  // ✏️ EDIT: topic|how hard|T = true, F = nonsense|sentence|one sentence that explains it
  const TRUE = `space|1|F|The Moon makes its own light.|It only shines because the Sun lights it up.
space|1|T|The Sun is bigger than all planets together.|More than a million Earths would fit into it.
space|1|T|On the Moon you would weigh less than on Earth.|About six times less, so you could jump very high.
space|2|T|There are footprints on the Moon that are more than 50 years old.|There is no wind and no rain to wipe them away.
space|2|F|You can see the Great Wall from the Moon.|It is much too narrow. From the Moon you can't see any building.
space|2|F|Space begins right above the clouds.|Most people say it begins about 100 km above the ground.
space|3|T|Saturn would float on water, if there were a big enough bathtub.|For its size, Saturn is lighter than water.
space|3|T|People on the space station see about 16 sunrises a day.|They fly around Earth once every 90 minutes.
space|4|T|On Venus, one spin takes longer than one year.|Venus needs 243 days for one spin and 225 days for one trip around the Sun.
space|4|T|Sunsets on Mars are blue.|The fine dust in the air there lets the blue light through.
space|4|F|People float on the space station because there is no gravity.|There is a lot of gravity. They float because they are always falling around Earth.
space|4|F|Pluto is bigger than our Moon.|Our Moon is about one and a half times as wide.
sports|1|F|In golf, the player with the most shots wins.|You want to need as few shots as possible.
sports|1|F|In basketball, eleven players of one team are on the court.|It's only five.
sports|2|F|A boxing ring is round.|It is a square, even if it's called a ring.
sports|2|T|In chess, a pawn can become a queen.|It has to reach the other end of the board.
sports|3|T|You may score a goal right from a corner kick.|It's very hard, because the ball has to fly a curve.
sports|3|T|Basketball was first played with baskets for peaches.|Somebody had to climb up and get the ball after every point.
sports|3|T|Somebody has played golf on the Moon.|Astronaut Alan Shepard hit two balls there in 1971.
sports|3|F|Ice hockey pucks are made of metal.|They are made of hard rubber and get frozen before the game.
sports|4|T|In volleyball you may also play the ball with your foot.|Every part of the body is allowed.
sports|4|T|People once won Olympic medals for paintings and music.|There were art contests from 1912 to 1948.
sports|4|T|A badminton shuttlecock can fly faster than a race car.|The fastest hits go well over 400 km/h.
tech|1|F|A computer without internet can't do anything.|It can still write, count, draw and play. Only online things don't work.
tech|1|F|When you delete a photo that you sent, it's gone everywhere.|Other people may still have it, so think before you send.
tech|1|T|It's safer to use another password for every website.|Then one stolen password doesn't open all your doors.
tech|2|F|One kilobyte is more than one megabyte.|One megabyte is about 1,000 kilobytes.
tech|2|F|0.5 is bigger than 3/4.|3/4 is the same as 0.75.
tech|3|T|Zero is an even number.|You can divide it by 2 and nothing is left over.
tech|3|T|The first computer mouse was made of wood.|Doug Engelbart and his team built it in the 1960s.
tech|3|F|A private window makes you invisible on the internet.|It only forgets what you did on this device. Websites can still see you.
tech|4|T|The first big electronic computer in the USA was programmed by six women.|The machine was called ENIAC and filled a whole room.
tech|4|F|After five heads in a row, a coin is more likely to show tails.|A coin has no memory. It is always half and half.
tech|4|T|There are more ways to shuffle 52 cards than atoms on Earth.|The number of ways has 68 digits.
science|1|F|Sound is faster than light.|Light is almost a million times faster.
science|1|F|People can breathe in space without a suit.|There is no air at all.
science|2|T|Glass is made from sand.|The sand melts at about 1,700 °C.
science|2|T|Water gets bigger when it freezes.|That's why a full bottle can burst in the freezer.
science|2|F|We only use 10 percent of our brain.|We use all of it, just not everything at the same time.
science|2|F|Lightning never hits the same place twice.|High towers get hit many times a year.
science|2|F|Every metal sticks to a magnet.|Gold, copper and aluminum don't.
science|3|T|Bananas are berries, but strawberries are not.|For scientists, berries have their seeds inside.
science|3|T|Honey can stay good for many hundreds of years.|There is too little water in it for bacteria.
science|3|T|A newborn baby has more bones than you.|Many of them grow together later.
science|3|T|Your hair and your nails are made of the same stuff.|It is called keratin.
science|3|F|Without air, a hammer falls faster than a feather.|They fall equally fast. An astronaut showed it on the Moon.
science|4|T|There is gold in the water of the sea.|But so little that nobody can get it out cheaply.
animals|1|F|A spider is an insect.|It has eight legs, and insects have six.
animals|1|F|Penguins live at the North Pole.|They live in the southern half of the world. Polar bears live in the north.
animals|2|F|Bats are blind.|They can see, and in the dark they also find their way with sound.
animals|2|F|A goldfish forgets everything after three seconds.|It can remember things for months.
animals|2|F|Ostriches put their heads into the sand when they are scared.|They run away, or lie down flat on the ground.
animals|2|F|A camel keeps water in its hump.|There is fat in it, for days without food.
animals|3|T|Wombats make poop in the shape of cubes.|So it doesn't roll away from the places they want to mark.
animals|3|F|Bulls get angry because a cloth is red.|They hardly see red. It's the moving that makes them angry.
animals|3|T|Every dolphin has its own whistle, a bit like a name.|Others call it with exactly this whistle.
animals|3|T|Sea otters sometimes hold paws while they sleep.|So they don't drift away from each other.
animals|4|T|There were sharks before there were trees.|Sharks are more than 400 million years old.
animals|4|T|Some turtles can breathe through their bottom.|It helps them to stay under the ice in winter.
animals|5|T|A group of flamingos is called a flamboyance.|It means something very showy, and that fits.
world|1|F|Africa is one country.|It is a continent with 54 countries.
world|1|T|In the old town of Venice, the buses are boats.|It has canals instead of streets.
world|2|T|More people live in Asia than on all other continents together.|It's more than half of all people.
world|2|T|Nobody lives in Antarctica for a whole life.|Only scientists and helpers stay there for some months.
world|2|F|Greenland is bigger than Africa.|It only looks big on many maps. Africa is 14 times bigger.
world|3|F|The Sahara is all sand.|Only about a quarter is sand. The rest is stone and gravel.
world|3|F|Iceland is covered with more ice than Greenland.|It's the other way around: Greenland is mostly ice, Iceland is quite green.
world|3|T|Canada has the longest coast of all countries.|With all islands it's more than 200,000 km.
world|4|T|There is a village called Hell in Norway.|In winter it really freezes over.
history|1|F|People and big dinosaurs lived at the same time.|More than 60 million years are between them.
history|2|F|Vikings wore helmets with horns when they fought.|Nobody has ever found one. An opera made the idea famous.
history|2|F|Columbus crossed the ocean on a steamship.|He sailed with the wind, 300 years before the first steamships.
history|3|T|The Eiffel Tower was only meant to stand for 20 years.|It stayed because it was a good radio tower.
history|3|F|Albert Einstein was bad at math at school.|He was very good at it, even as a child.
history|3|F|Napoleon was much smaller than other men of his time.|He was about 1.69 m tall, and that was normal.
history|4|T|Cleopatra lived closer to the Moon landing than to the building of the Great Pyramid.|The pyramid was already 2,500 years old in her time.
history|4|T|There were still mammoths when the pyramids were built.|A small group lived on an island in the north of Russia.
history|4|T|The shortest war took less than one hour.|It was between Great Britain and Zanzibar in 1896.
history|4|T|The ancient Romans used old urine to wash clothes.|There is ammonia in it, and that takes out dirt.
history|5|T|The University of Oxford is older than the Aztec Empire.|People studied there more than 300 years earlier.
art|1|T|A harp has more strings than a guitar.|A big harp has 47 strings.
art|1|F|You play the violin with drumsticks.|You play it with a bow, and sometimes with your fingers.
art|2|T|Beethoven was deaf when he finished his Ninth Symphony.|He heard the music only in his head.
art|2|F|Shakespeare wrote "Frankenstein".|Mary Shelley wrote it, about 200 years after his death.
art|3|F|The Mona Lisa is as big as a door.|She is only 77 cm high and 53 cm wide.
art|4|T|The oldest instruments we know are flutes made of bone.|Some are about 40,000 years old.
art|4|T|The white statues of ancient Greece used to be colorful.|The paint came off over the centuries.
words|1|F|A library is a shop where you buy fruit.|You borrow books there. A shop for books is a bookstore.
words|3|T|The word "rhythm" has no a, e, i, o or u.|The y does the job.
words|3|T|"Queue" sounds just like its first letter.|The other four letters are waiting in line.
words|3|T|The name hippopotamus means "river horse".|It comes from Greek.
words|3|T|"The quick brown fox jumps over the lazy dog" has every letter of the alphabet.|A sentence like this is called a pangram.
words|4|T|The short word "set" has more than 100 meanings.|It has one of the longest entries in big dictionaries.
words|4|F|The English alphabet has more letters than any other.|The alphabet of Khmer, from Cambodia, has over 70.
flags|1|F|The flag of Italy is green, white and blue.|It is green, white and red.
flags|2|F|Every flag has some red in it.|Greece, Finland and Ukraine don't have any, for example.
flags|3|T|The flags of Romania and Chad look almost the same.|Only the blue is a little bit different.
flags|3|T|You see purple on almost no flag of a country.|Purple dye used to be more expensive than gold.
flags|4|F|Every star on the flag of Europe stands for one member country.|There have always been twelve stars, as a sign for unity.
flags|5|T|In 1936, two countries found out at the Olympics that their flags were the same.|They were Haiti and Liechtenstein, which then added a crown.
capitals|1|F|Rome is the capital of Greece.|Rome is the capital of Italy, and Athens is the capital of Greece.
capitals|1|F|Vienna is the capital of Germany.|Vienna is the capital of Austria, and Berlin is the capital of Germany.
capitals|2|F|The capital is always the biggest city of a country.|Not in Turkey, Australia, Canada or Brazil, for example.
capitals|3|T|Rio de Janeiro used to be the capital of Brazil.|In 1960 the new city Brasília took over.
capitals|3|T|The capital of the USA doesn't belong to any state.|D.C. stands for District of Columbia.
capitals|4|T|The full name of Bangkok has more than 160 letters.|People in Thailand just say Krung Thep.
map|1|F|Egypt is in South America.|It is in the north-east of Africa.
map|1|F|Spain is an island.|It has land borders with Portugal and France, for example.
map|3|T|There are two small countries completely inside Italy.|San Marino and Vatican City.
map|3|F|All of South America lies south of the equator.|Colombia, Venezuela and others are north of it.
map|4|T|Between Norway and North Korea there is only one country.|Russia has a border with both of them.
map|4|F|China uses five time zones.|The whole country uses the time of Beijing.
map|5|T|The state of the USA that is closest to Africa is Maine.|Its coast sticks out far to the east.`;
  const api = { PICK, TRUE };
  if (typeof module !== 'undefined') module.exports = api; else root.QFacts = api;
})(this);
