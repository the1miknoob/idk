// Quizberry: tables about history, people, music, sports, words, units and numbers.
(function (root) {
  'use strict';
  // ✏️ EDIT: year (minus = before our time)|what happened|how well known (1 = everybody)
  const EVENTS = `-2560|The Great Pyramid of Giza was built|2
-776|The first ancient Olympic Games were held|3
-221|China got its first emperor|4
-44|Julius Caesar was killed|2
79|A volcano buried Pompeii|2
476|The last Roman emperor in the west lost his throne|4
1066|William the Conqueror won the Battle of Hastings|3
1206|Genghis Khan became the leader of all Mongols|4
1215|The King of England agreed to the Magna Carta|3
1347|The plague called the Black Death reached Europe|3
1431|Joan of Arc died|3
1453|The Ottomans took the city of Constantinople|4
1492|Columbus reached America|1
1517|Martin Luther published his 95 theses|4
1522|The first ship came home from a trip around the world|3
1610|Galileo saw moons around Jupiter|3
1666|A great fire burned down much of London|3
1687|Isaac Newton published his law of gravity|3
1755|An earthquake destroyed Lisbon|4
1773|Angry people threw tea into the harbor of Boston|3
1776|The USA declared its independence|1
1781|The planet Uranus was discovered|3
1783|People first flew in a hot-air balloon|2
1789|The French Revolution began|1
1796|The first vaccine was given, against smallpox|3
1799|The Rosetta Stone was found in Egypt|4
1804|Haiti became independent|4
1815|Napoleon lost the Battle of Waterloo|2
1824|Louis Braille invented his writing for blind people|4
1837|Victoria became Queen of the United Kingdom|3
1846|The planet Neptune was discovered|3
1859|Charles Darwin published his book about evolution|2
1863|The first underground railway opened, in London|3
1865|Slavery was ended in the USA|2
1869|The Suez Canal opened|3
1876|Bell got the patent for the telephone|2
1879|Thomas Edison showed his light bulb|2
1886|Karl Benz got the patent for his first car|2
1889|The Eiffel Tower opened|2
1893|New Zealand let women vote, as the first country|3
1895|X-rays were discovered|3
1896|The first modern Olympic Games were held in Athens|2
1901|The first Nobel Prizes were given out|3
1903|The Wright brothers flew the first airplane with an engine|1
1905|Einstein published his first theory of relativity|3
1906|An earthquake destroyed much of San Francisco|4
1911|People first reached the South Pole|3
1912|The Titanic sank|1
1914|World War One began|1
1917|A revolution ended the rule of the tsar in Russia|2
1918|World War One ended|1
1920|All of the USA had to let women vote|3
1922|The tomb of Tutankhamun was found|2
1927|Charles Lindbergh flew alone across the Atlantic|3
1928|Penicillin was discovered|2
1929|The stock market in New York crashed|3
1930|The first soccer World Cup was held|2
1937|The Golden Gate Bridge opened|3
1939|World War Two began in Europe|1
1945|World War Two ended|1
1947|India became independent|2
1948|The United Nations wrote down the rights that every person has|3
1953|People first reached the top of Mount Everest|2
1955|Rosa Parks didn't give up her seat on the bus|3
1957|The first satellite flew into space|2
1961|The first person flew into space|2
1963|Martin Luther King gave his speech "I have a dream"|2
1967|A human heart was transplanted for the first time|3
1969|People first walked on the Moon|1
1971|The first email between two computers was sent|3
1973|The first call was made with a handheld mobile phone|3
1975|The Vietnam War ended|3
1977|The Voyager space probes were launched|3
1981|The first space shuttle flew into space|3
1986|A reactor exploded in Chernobyl|2
1989|The Berlin Wall fell|1
1990|The Hubble telescope was launched|3
1991|The Soviet Union ended|2
1994|Nelson Mandela became president of South Africa|2
1996|Dolly the cloned sheep was born|3
1998|The first part of the International Space Station was launched|3
2002|People first paid with euro coins and notes|2
2004|A huge tsunami hit the coasts of the Indian Ocean|3
2008|Barack Obama was elected president of the USA|2
2012|The Higgs particle was found|4
2015|A space probe first flew past Pluto|3
2019|The first photo of a black hole was shown|3
2020|Schools all over the world closed because of the coronavirus|1`;
  // name|field|what they did|how well known|one more sentence
  const PEOPLE = `Leonardo da Vinci|paint|painted the Mona Lisa|1|He also drew flying machines, 400 years before the first airplane.
Vincent van Gogh|paint|painted "The Starry Night"|1|He sold very few pictures while he was alive.
Michelangelo|paint|painted the ceiling of the Sistine Chapel|2|It took him about four years.
Pablo Picasso|paint|painted "Guernica"|2|The huge picture shows how terrible war is.
Claude Monet|paint|painted water lilies about 250 times|2|The pond was in his own garden.
Edvard Munch|paint|painted "The Scream"|2|He was from Norway.
Rembrandt|paint|painted "The Night Watch"|3|You can see it in Amsterdam.
Frida Kahlo|paint|painted dozens of pictures of herself in Mexico|2|She said: I paint myself because I am so often alone.
Johannes Vermeer|paint|painted "Girl with a Pearl Earring"|3|Only about 35 of his pictures are known.
Sandro Botticelli|paint|painted "The Birth of Venus"|4|It hangs in Florence.
Gustav Klimt|paint|painted "The Kiss"|3|There is real gold in the picture.
Salvador Dalí|paint|painted soft clocks that melt|3|He was from Spain.
Katsushika Hokusai|paint|made the picture "The Great Wave"|3|The small mountain in the back is Mount Fuji.
Auguste Rodin|paint|made the statue "The Thinker"|3|He was from France.
Ludwig van Beethoven|music|went on writing music after he became deaf|1|He never heard his Ninth Symphony himself.
Wolfgang Amadeus Mozart|music|wrote the opera "The Magic Flute"|1|He wrote his first music when he was five.
Johann Sebastian Bach|music|wrote the "Brandenburg Concertos"|3|He had 20 children.
Antonio Vivaldi|music|wrote "The Four Seasons"|2|In the music you can hear birds, a storm and ice.
Pyotr Tchaikovsky|music|wrote the ballet "Swan Lake"|2|He also wrote "The Nutcracker".
Frédéric Chopin|music|came from Poland and wrote mostly for the piano|3|He gave his first concert as a child.
Johann Strauss|music|wrote the waltz "The Blue Danube"|3|People play it in Vienna every New Year.
Georges Bizet|music|wrote the opera "Carmen"|3|He died before it became a success.
Edvard Grieg|music|wrote "In the Hall of the Mountain King"|4|He was from Norway.
George Frideric Handel|music|wrote the "Hallelujah" chorus|3|It is a part of his "Messiah".
Giuseppe Verdi|music|wrote the opera "Aida"|4|It tells a story from ancient Egypt.
William Shakespeare|write|wrote "Romeo and Juliet"|1|He also wrote "Hamlet" and "Macbeth".
Homer|write|told the story of the "Odyssey"|3|Nobody knows for sure who he was.
Miguel de Cervantes|write|wrote "Don Quixote"|2|The hero fights against windmills.
Jane Austen|write|wrote "Pride and Prejudice"|2|Her name wasn't on her books at first.
Charles Dickens|write|wrote "Oliver Twist"|2|As a boy he had to work in a factory.
Mary Shelley|write|wrote "Frankenstein"|2|She was only 18 when she started it.
Jules Verne|write|wrote "Around the World in Eighty Days"|2|He also wrote about submarines and trips to the Moon.
Mark Twain|write|wrote "The Adventures of Tom Sawyer"|2|His real name was Samuel Clemens.
Lewis Carroll|write|wrote "Alice in Wonderland"|2|He was also a math teacher.
Hans Christian Andersen|write|wrote "The Ugly Duckling"|2|He was from Denmark.
Johann Wolfgang von Goethe|write|wrote "Faust"|3|He worked on it for about 60 years.
Leo Tolstoy|write|wrote "War and Peace"|3|The book has more than 1,000 pages.
Robert Louis Stevenson|write|wrote "Treasure Island"|3|Our picture of pirates comes from this book.
Bram Stoker|write|wrote "Dracula"|3|He was from Ireland.
Arthur Conan Doyle|write|wrote the stories about Sherlock Holmes|2|He was a doctor.
George Orwell|write|wrote "Animal Farm"|3|In the book, animals take over a farm.
Antoine de Saint-Exupéry|write|wrote "The Little Prince"|2|He was a pilot.
Daniel Defoe|write|wrote "Robinson Crusoe"|3|The hero lives on an island for 28 years.
Victor Hugo|write|wrote "The Hunchback of Notre-Dame"|3|He also wrote "Les Misérables".
Aesop|write|told the fable of the tortoise and the hare|3|He lived in ancient Greece.
Albert Einstein|sci|found the formula E = mc²|1|It says that mass is a kind of energy.
Isaac Newton|sci|explained gravity|1|People say an apple gave him the idea.
Marie Curie|sci|discovered radium|1|She won Nobel Prizes in two sciences.
Charles Darwin|sci|explained how evolution works|1|He got many ideas on a trip around the world.
Galileo Galilei|sci|discovered four moons of Jupiter|2|He built his own telescope.
Nicolaus Copernicus|sci|said that Earth goes around the Sun|2|Most people believed that the Sun goes around Earth.
Alexander Fleming|sci|discovered penicillin|2|He found it by accident, because of some mold.
Gregor Mendel|sci|found the rules of heredity with pea plants|3|He was a monk.
Dmitri Mendeleev|sci|put the elements into the periodic table|2|He left gaps for elements that nobody had found yet.
Louis Pasteur|sci|gave pasteurized milk its name|2|Heating kills germs.
Edward Jenner|sci|made the first vaccine|3|It protected people against smallpox.
Wilhelm Röntgen|sci|discovered X-rays|3|The first X-ray of a person showed his wife's hand.
Johannes Kepler|sci|found out that planets move in ovals, not in circles|3|The right word for this oval is ellipse.
Jane Goodall|sci|watched wild chimpanzees for many years|2|She saw that chimpanzees use tools.
Pythagoras|sci|gave his name to a rule about right triangles|1|The rule is a² + b² = c².
Archimedes|sci|shouted "Eureka!" in the bathtub, people say|2|He had found out why things float.
Rosalind Franklin|sci|made X-ray pictures that helped to find the shape of DNA|3|DNA looks like a twisted ladder.
Michael Faraday|sci|found out how magnets can make electricity|4|Power plants still work this way.
Johannes Gutenberg|inv|printed books with metal letters|2|After that, books became much cheaper.
The Wright brothers|inv|flew the first airplane with an engine|1|The first flight took only 12 seconds.
Alexander Graham Bell|inv|got the patent for the telephone|1|The first words were a call to his helper.
Thomas Edison|inv|made a light bulb that burned for many hours|1|He tried thousands of materials.
Karl Benz|inv|built one of the first cars with a gasoline engine|2|His wife Bertha made the first long trip with it.
James Watt|inv|made the steam engine much better|2|The unit watt is named after him.
Alfred Nobel|inv|invented dynamite|2|He gave his money to the Nobel Prizes.
Louis Braille|inv|invented writing for blind people|2|He was blind himself, and only 15 years old.
Samuel Morse|inv|gave his name to a code of dots and dashes|2|SOS is three short, three long, three short.
Ada Lovelace|inv|wrote what is called the first computer program|2|That was in 1843, before there were computers.
Alan Turing|inv|helped to break secret codes in World War Two|3|He also asked if machines can think.
Tim Berners-Lee|inv|invented the World Wide Web|2|He gave it to everybody for free.
The Montgolfier brothers|inv|built the first hot-air balloon that carried people|3|Before that, they sent up a sheep, a duck and a rooster.
Cleopatra|lead|was the last queen of ancient Egypt|1|She spoke many languages.
Napoleon Bonaparte|lead|made himself Emperor of France|1|He was about as tall as most men of his time.
Nelson Mandela|lead|spent 27 years in prison and then became president|1|He was president of South Africa.
Mahatma Gandhi|lead|led India to independence without violence|1|He once walked almost 400 km to make salt from the sea.
Martin Luther King Jr.|lead|gave the speech "I have a dream"|1|He fought for equal rights in the USA, without violence.
George Washington|lead|was the first president of the USA|1|The capital is named after him.
Abraham Lincoln|lead|was president of the USA in the Civil War|2|He worked to end slavery.
Genghis Khan|lead|built the huge empire of the Mongols|2|It became the largest connected empire ever.
Joan of Arc|lead|led French soldiers when she was a teenager|2|She is a national hero in France.
Alexander the Great|lead|built an empire from Greece to India|3|He was only 32 when he died.
Tutankhamun|lead|became king of Egypt as a child|2|His golden mask is world famous.
Rosa Parks|lead|didn't give up her seat on a bus|2|Her courage started a big protest for equal rights.
Simón Bolívar|lead|helped to free South America from Spain|3|Bolivia is named after him.
Florence Nightingale|lead|made hospitals cleaner and safer|2|She was called the lady with the lamp.
Anne Frank|lead|wrote a famous diary while she was hiding|1|She was hiding from the Nazis in Amsterdam.
Christopher Columbus|expl|sailed from Spain to America in 1492|1|He thought he had reached Asia.
Marco Polo|expl|traveled from Venice to China|2|He was away for 24 years.
Ferdinand Magellan|expl|led the first trip around the world, but died on the way|2|Only one of his five ships made it all the way around.
James Cook|expl|made maps of New Zealand and the east of Australia|3|He sailed around the world twice.
Roald Amundsen|expl|led the first group to the South Pole|3|He used dogs to pull the sleds.
Neil Armstrong|expl|was the first person on the Moon|1|That was on July 20, 1969.
Yuri Gagarin|expl|was the first person in space|2|He flew once around Earth, in 108 minutes.
Valentina Tereshkova|expl|was the first woman in space|3|She flew around Earth 48 times.
Amelia Earhart|expl|was the first woman to fly alone across the Atlantic|3|She disappeared on a later flight.
Vasco da Gama|expl|found the way by sea from Europe to India|3|He sailed around Africa.
Edmund Hillary|expl|reached the top of Mount Everest with Tenzing Norgay|3|That was in 1953.`;
  const PLAYERS = `soccer|11|1\nbasketball|5|1\nvolleyball|6|2\nbeach volleyball|2|1\nice hockey|6|3\nhandball|7|2\nrugby union|15|3\nbaseball|9|3\ncricket|11|3\nwater polo|7|4\nAmerican football|11|3\nnetball|7|4\nAustralian football|18|5\ncurling|4|3\nfield hockey|11|3\npolo|4|4`;
  const MOVES = `score a slam dunk|Basketball|1\nknock down all ten pins with one ball|Bowling|1\ntake a penalty kick|Soccer|1|Rugby\nhit a home run|Baseball|1\nhit a shuttlecock over a net|Badminton|1\nshoot a puck into the goal|Ice hockey|1\nmake a hole in one|Golf|1\nswim on your back|Swimming|1\nride a wave on a board|Surfing|1\nhit the bull's eye with a small arrow you throw|Darts|1\npass a baton to the next runner|Relay race|1\nput the king in checkmate|Chess|1\nsay "love" for zero points|Tennis|2|Badminton\nsweep the ice in front of a sliding stone|Curling|2\nscore a try|Rugby|2|American football\nscore a touchdown|American football|2\nspike a ball over a high net|Volleyball|2\nhit the wicket with a ball|Cricket|2\ndo an ollie|Skateboarding|2\nfight with a foil or a sabre|Fencing|2\nwear a belt whose color shows how good you are|Judo|1\nbe knocked out in round three|Boxing|1\nride in a big group called the peloton|Cycling|3\nswing on the pommel horse|Gymnastics|3\nland a double axel|Figure skating|3\nhit a ball with a mallet while you ride a horse|Polo|3\nlift with the clean and jerk|Weightlifting|3\nuse an oar with seven other people|Rowing|2\nthrow the ball at the goal while you tread water|Water polo|2`;
  const PLAY = { 'a string instrument': 'Violin 1,Guitar 1,Harp 2,Cello 2,Double bass 2,Ukulele 2,Viola 3,Banjo 2,Sitar 4,Lute 4', 'a wind instrument made of brass': 'Trumpet 1,Trombone 2,Tuba 2,French horn 3', 'a woodwind instrument': 'Flute 1,Clarinet 2,Recorder 2,Saxophone 3,Oboe 3,Bassoon 4,Piccolo 4', 'a percussion instrument': 'Drum 1,Triangle 1,Xylophone 1,Tambourine 2,Cymbals 2,Maracas 2,Timpani 4,Castanets 3' };
  const UNITS = `meters|length|1\nkilograms|weight|1\nliters|volume|1\nhours|time|1\ndegrees Celsius|temperature|1\nsquare meters|area|1\nbytes|computer data|1\nknots|the speed of ships|2\ndecibels|how loud a sound is|2\nwatts|power|2\nvolts|electric voltage|2\nlight-years|distances in space|2\namperes|electric current|3\nnewtons|force|3\njoules|energy|3\npascals|pressure|3\nhertz|how often something swings per second|3\nohms|electric resistance|4`;
  // word|opposite|how hard|never offer
  const OPPOSITES = `hot|cold|1\nbig|small|1|narrow\nhappy|sad|1\nfast|slow|1\nopen|closed|1\nearly|late|1\nfull|empty|1\nrich|poor|1\nloud|quiet|1\nclean|dirty|1\nheavy|light|1\nstrong|weak|1\nwet|dry|1\nalways|never|1\nboring|exciting|1|energetic\ndeep|shallow|2\nwide|narrow|2|small\nancient|modern|2\nborrow|lend|2\naccept|refuse|2\nvictory|defeat|2|failure\nsuccess|failure|2|defeat\nattack|defend|2\nincrease|decrease|2|shrink\npolite|rude|2\nsmooth|rough|2\ncreate|destroy|2\nguilty|innocent|2\ntight|loose|2\nimport|export|2\ncruel|kind|2|friendly\nbrave|cowardly|3\nsharp|blunt|3\ntemporary|permanent|3\nexpand|shrink|3|decrease\nartificial|natural|3\npraise|criticize|3\nmajority|minority|3\ninhale|exhale|3\nrigid|flexible|3\ngenerous|stingy|3|cowardly\nhumble|arrogant|4|rude\nhostile|friendly|4|kind\nvague|precise|4|concise\nascend|descend|4\ntransparent|opaque|4\nvoluntary|compulsory|4\nfrugal|wasteful|4|careless\nnovice|expert|4\nverbose|concise|5|precise\nlethargic|energetic|5|exciting\nfertile|barren|5|empty,dry\nbenign|malignant|5\nmeticulous|careless|5|wasteful`;
  const SAME = `begin|start|1\nhappy|glad|1\nbig|large|1|enormous\nquick|fast|1\nangry|mad|1\nclever|smart|1\ngift|present|1\nscared|afraid|1|timid\nanswer|reply|1\nrepair|fix|1\nill|sick|1\nerror|mistake|1\ndifficult|hard|1\nrich|wealthy|2\nstrange|odd|2\nhuge|enormous|2|large\nbrave|courageous|2\nbuy|purchase|2\nhelp|assist|2\nshow|display|2\nchoose|select|2\nfinish|complete|2\ncalm|peaceful|2|quiet\nsilent|quiet|2|peaceful\nattempt|try|2\njourney|trip|2\nbrief|short|2\ngather|collect|2\nfunny|amusing|2|odd\nallow|permit|3\nlucky|fortunate|3\nessential|necessary|3\nconceal|hide|3\nvanish|disappear|3|hide\nenemy|foe|4\nshy|timid|4|afraid\nabundant|plentiful|4\nreluctant|unwilling|4\ndiligent|hard-working|4\ntrivial|unimportant|4|useless\nstubborn|obstinate|5|unwilling\ncandid|honest|5\nfutile|useless|5|unimportant\nobsolete|outdated|5|useless\nplausible|believable|5\nubiquitous|found everywhere|5|plentiful`;
  const IDIOMS = `It's raining cats and dogs|It is raining very hard|1\na piece of cake|Something very easy|1\nto have butterflies in your stomach|To be nervous|1|To become too scared to do it\nto be all ears|To listen carefully|1\nwhen pigs fly|Never|1|Almost never\nbreak a leg|Good luck|2\nonce in a blue moon|Almost never|2|Never\nto spill the beans|To tell a secret|2\nto be under the weather|To feel a bit ill|2\nto cost an arm and a leg|To be very expensive|2\nto hit the books|To study|2\nto kill two birds with one stone|To get two things done at once|2\nto be in hot water|To be in trouble|2\nto add fuel to the fire|To make a problem worse|2\nto call it a day|To stop working for today|2|To give up\nto pull someone's leg|To play a joke on someone|3\nto hit the nail on the head|To say exactly the right thing|3\nthe ball is in your court|It's your turn to decide|3\nto get cold feet|To become too scared to do it|3|To be nervous,To give up\nto beat around the bush|To talk without coming to the point|3\nto see eye to eye|To agree with each other|3\nto throw in the towel|To give up|3|To stop working for today,To become too scared to do it\nto burn the midnight oil|To work late into the night|3|To study\nto cry over spilled milk|To be sad about something you can't change|3\nto bite off more than you can chew|To try something too big for you|3\na blessing in disguise|Something good that looked bad at first|4\nthe last straw|One small problem too many|4\nto steal someone's thunder|To take the attention away from someone|4`;
  const ROOTS = `tele|far|telescope|2\nbio|life|biology|1\ngeo|earth|geography|1\nphoto|light|photograph|2\nhydro|water|hydropower|2\nmicro|small|microscope|1\nauto|self|automatic|2\nbi|two|bicycle|1\ntri|three|triangle|1\nocto|eight|octopus|1\npenta|five|pentagon|2\nhexa|six|hexagon|2\ndeca|ten|decade|2\ncent|hundred|century|2\npoly|many|polygon|3\nmono|one|monorail|2\nanti|against|antivirus|2\npre|before|prehistoric|2\nre|again|rebuild|1\nsub|under|submarine|2\ninter|between|international|3\ntrans|across|transatlantic|3\ntherm|heat|thermometer|2\nastro|star|astronomy|2\nchrono|time|chronological|3\npsycho|mind|psychology|3\ngraph|write|autograph|3\nphono|sound|phonograph|3\nneo|new|neolithic|4\nomni|all|omnivore|4\npseudo|false|pseudonym|4\nhemi|half|hemisphere|3`;
  const SPELL = `because|becouse|becaus|becuase|1\nfriend|freind|frend|friende|1\nbeautiful|beatiful|beautifull|beutiful|1\nlibrary|libary|librairy|liberry|1\nWednesday|Wensday|Wednessday|Wedensday|1\nisland|iland|ilsand|islend|1\nscience|sience|scince|sciense|1\nTuesday|Teusday|Tuseday|Tuesdey|1\nnecessary|neccessary|necesary|neccesary|2\ntomorrow|tommorow|tomorow|tommorrow|2\ndefinitely|definately|definitly|definetly|2\nseparate|seperate|separete|seperete|2\nreceive|recieve|receeve|receve|2\nbelieve|beleive|belive|beleeve|2\nweird|wierd|weerd|weired|2\nrestaurant|restaraunt|restaurent|resturant|2\nFebruary|Febuary|Februery|Feburary|2\nknowledge|knowlege|nowledge|knowledg|2\ncalendar|calender|calandar|callendar|3\ngovernment|goverment|governmant|govermant|3\ntongue|tounge|tonge|toungue|3\naccommodate|accomodate|acommodate|acomodate|4\nembarrassed|embarassed|embarrased|embarased|4\nrhythm|rythm|rhythem|rhytm|4\nprivilege|priviledge|privelege|privilige|4\nmillennium|millenium|milennium|milenium|4\nvacuum|vaccum|vacum|vacuume|4\nmischievous|mischievious|mischeivous|mischevous|5\nconscience|concience|consciense|conscence|5\noccurrence|occurence|ocurrence|occurrance|5\nquestionnaire|questionaire|questionnair|questionairre|5`;
  const FORMS = `What is the past of "go"?|went|goed|gone|wented|1\nWhat is the past of "eat"?|ate|eated|eaten|eat|1\nWhat is the past of "buy"?|bought|buyed|brought|boughten|2\nWhat is the past of "think"?|thought|thinked|thinks|taught|2\nWhat is the past of "swim"?|swam|swimmed|swum|swimed|2\nWhat is the past of "teach"?|taught|teached|teachs|thought|2\nWhat is the past of "catch"?|caught|catched|cought|catch|2\nWhat is the past of "write"?|wrote|writed|written|writ|1\nWhat is the past of "bring"?|brought|bringed|bought|brang|2\nWhat is the past of "see"?|saw|seed|seen|sawed|1\nWhat is the past of "run"?|ran|runned|run|runs|1\nWhat is the past of "sing"?|sang|singed|sung|song|2\nTwo children, but one …?|child|children|childs|childer|1\nOne mouse, two …?|mice|mouses|mices|mouse|1\nOne foot, two …?|feet|foots|feets|foot|1\nOne tooth, two …?|teeth|tooths|teeths|tooth|1\nOne sheep, two …?|sheep|sheeps|sheepes|shoop|2\nOne wolf, two …?|wolves|wolfs|wolfes|wolve|2\nOne goose, two …?|geese|gooses|geeses|goose|2\nOne leaf, two …?|leaves|leafs|leafes|leave|2\nOne potato, two …?|potatoes|potatos|potato's|potatoe|2\nOne ox, two …?|oxen|oxes|oxens|ox|4`;

  const ROMAN = [['M', 1000], ['CM', 900], ['D', 500], ['CD', 400], ['C', 100], ['XC', 90], ['L', 50], ['XL', 40], ['X', 10], ['IX', 9], ['V', 5], ['IV', 4], ['I', 1]], roman = n => ROMAN.reduce((s, [t, v]) => { while (n >= v) { s += t; n -= v; } return s; }, '');
  const SIDES = { 3: 'Triangle', 4: 'Square', 5: 'Pentagon', 6: 'Hexagon', 7: 'Heptagon', 8: 'Octagon', 9: 'Nonagon', 10: 'Decagon' };

  function build(k) {
    const { rows, table, combos, num, cap, add, wrongs, rng, one } = k, yr = y => y < 0 ? `${-y} BC` : y < 1000 ? `the year ${y}` : String(y), four = (r, right, make) => { const s = new Set([String(right)]), o = [right]; for (let i = 0; i < 200 && o.length < 4; i++) { const w = make(r, i); if (w === null || s.has(String(w))) continue; s.add(String(w)); o.push(w); } return o; };
    const EV = rows(EVENTS).map(([y, t, f]) => ({ y: +y, t, f: +f }));
    EV.forEach(e => add('year:' + e.t.slice(0, 40), 'history', e.f + 1, 'pick', r => { const age = 2030 - e.y, step = age > 1500 ? 200 : age > 700 ? 60 : age > 300 ? 25 : age > 80 ? 11 : 6; return { q: `${e.t}. In which year was that?`, a: four(r, e.y, () => { const y = e.y + (r() < .5 ? -1 : 1) * Math.round(step * (1 + r() * 2.4)); return y > 2024 || y === 0 ? null : y; }).filter((y, i, l) => l.findIndex(z => Math.abs(z - y) < step * .4) === i).concat(e.y - step * 4, e.y - step * 5, e.y - step * 6).slice(0, 4).map(yr), why: `That was in ${yr(e.y)}.` + (e.y < 0 ? '' : ` It's ${e.y >= 2000 ? 'in this century' : 'the ' + ((Math.ceil(e.y / 100) + 'th').replace('1th', '1st').replace('2th', '2nd').replace('3th', '3rd').replace('11st', '11th').replace('12nd', '12th').replace('13rd', '13th')) + ' century'}.`) }; }));
    const gap = m => (a, b) => Math.abs(a.y - b.y) >= m + (2030 - Math.min(a.y, b.y)) / 16, show = e => ({ t: e.t, v: yr(e.y).replace('the year ', 'year ') });
    combos('first', 'history', 90, EV, e => e.y, { two: 'What happened first?', less: true, gap: gap(6), d: -.3, show, why: g => `There are ${num(g[1].y - g[0].y)} years between them.` });
    combos('events', 'history', 50, EV, e => e.y, { order: ['Put them in order, the oldest first.', 'oldest', 'newest'], less: true, gap: gap(8), d: .6, show, why: g => `The first one happened ${num(g[3].y - g[0].y)} years before the last one.` });
    const fields = { paint: 'art', music: 'art', write: 'art', sci: 'science', inv: 'history', lead: 'history', expl: 'history' };
    const PP = rows(PEOPLE).map(([name, field, did, f, w]) => ({ name, field, did, f: +f, w })); for (const fd in fields) { const L = PP.filter(p => p.field === fd);
      table('who', fields[fd], L, { q: p => `Who ${p.did}?`, a: p => p.name, why: p => `${p.name} ${p.did}. ${p.w}` });
      table('did', fields[fd], L, { q: p => `What did ${p.name.replace('The ', 'the ')} do?`, a: p => cap(p.did), d: p => p.f + .6, why: p => `${p.name} ${p.did}. ${p.w}` }); }
    const NAMES = Object.keys(PLAY); NAMES.forEach(fam => PLAY[fam].split(',').forEach(s => { const m = /^(.*) (\d)$/.exec(s), n = m[1], f = +m[2]; add('play:' + n, 'art', f, 'pick', r => ({ q: `What kind of instrument is ${n === 'Cymbals' || n === 'Maracas' || n === 'Timpani' || n === 'Castanets' ? 'this: ' + n.toLowerCase() : (/^[AEIOU](?!ku)/.test(n) ? 'an ' : 'a ') + n.replace(/^(?!French)./, c => c.toLowerCase())}?`, a: [fam, ...wrongs(r, NAMES, 3, fam)].map(cap), why: { Saxophone: 'It is made of brass, but it has a wooden reed, so it is a woodwind instrument.', Flute: 'Most flutes are metal today, but they were made of wood before.' }[n] || `${n.replace(/s$/, 's')}: ${fam}.` }));
      if (f < 4) add('inst:' + n, 'art', f, 'pick', r => ({ q: `Which of these is ${fam}?`, a: [n, ...wrongs(r, NAMES.filter(x => x !== fam).flatMap(x => PLAY[x].split(',').filter(y => !/[4]$|Saxophone/.test(y)).map(y => y.slice(0, -2))), 3, n)], why: `${n}: ${fam}.` })); }));
    rows(PLAYERS).forEach(([s, n, f]) => add('players:' + s, 'sports', f, 'pick', r => ({ q: `How many players of one team are on the field in ${s}?`.replace('on the field in basketball', 'on the court in basketball').replace('on the field in ice', 'on the ice in ice').replace('on the field in curling', 'on the ice in curling').replace('on the field in water', 'in the water in water').replace(/on the field in (volleyball|beach|handball|netball)/, 'on the court in $1'), a: four(r, +n, () => { const v = +n + Math.round((r() - .5) * 9); return v > 0 ? v : null; }), why: `In ${s}, each team plays with ${n}${s === 'ice hockey' || s === 'handball' || s === 'soccer' || s === 'water polo' ? ', the goalkeeper included' : ''}.` })));
    table('move', 'sports', rows(MOVES).map(([name, s, f, not]) => ({ name, s, f: +f, not })), { q: x => `In which sport can you ${x.name}?`, a: x => x.s, why: x => `You do that in ${x.s === 'Relay race' ? 'a relay race' : x.s === 'American football' ? x.s : x.s.toLowerCase()}.` });
    table('unit', 'science', rows(UNITS).map(([name, w, f]) => ({ name, w, f: +f })), { q: x => `What do you measure in ${x.name}?`, a: x => cap(x.w), why: x => `${cap(x.name)} tell you about ${x.w}.` });
    const w4 = t => rows(t).map(([name, b, f, not]) => ({ name, b, f: +f, not }));
    table('opp', 'words', w4(OPPOSITES), { q: x => `What is the opposite of "${x.name}"?`, a: x => x.b, why: x => `"${cap(x.name)}" and "${x.b}" are opposites.` });
    table('same', 'words', w4(SAME), { q: x => `Which word means almost the same as "${x.name}"?`, a: x => x.b, why: x => `"${cap(x.name)}" and "${x.b}" mean almost the same.` });
    table('idiom', 'words', w4(IDIOMS), { q: x => `What do people mean by "${x.name}"?`, a: x => x.b, d: x => x.f + .4, why: x => `It has nothing to do with the real words. It means: ${x.b.charAt(0).toLowerCase() + x.b.slice(1)}.` });
    table('root', 'words', rows(ROOTS).map(([name, b, ex, f]) => ({ name, b, ex, f: +f })), { q: x => `What does "${x.name}" mean in a word like "${x.ex}"?`, a: x => cap(x.b), d: x => x.f + 1, why: x => `"${cap(x.name)}" stands for ${x.b}, so now you can guess more words with it.` });
    rows(SPELL).forEach(([a, b, c, d, f]) => add('spell:' + a, 'words', +f, 'pick', () => ({ q: 'Which word is written correctly?', a: [a, b, c, d], why: `It's ${a}: ${a.toUpperCase().split('').join('-')}.` })));
    rows(FORMS).forEach(([q, a, b, c, d, f]) => add('form:' + a, 'words', +f, 'pick', () => ({ q, a: [a, b, c, d], why: `"${cap(a)}" is one of the English words that don't follow the rule.` })));

    // numbers
    for (let i = 0; i < 24; i++) { const h = i % 12 + 1, m = [0, 30, 15, 45, 10, 20, 50, 40][i % 8], t = (a, b) => `${a}:${String(b).padStart(2, '0')}`; add('clock:' + (i + 1), 'tech', m % 15 ? 2 : 1, 'pick', r => ({ q: 'What time is it?', pic: { draw: 'clock', h, m }, a: four(r, t(h, m), (r, n) => one(r, [t(h % 12 + 1, m), t((h + 10) % 12 + 1, m), t(h, (m + 30) % 60), t(Math.floor(m / 5) || 12, h * 5 % 60)])), why: `The short hand shows the hour, the long one the minutes: ${t(h, m)}.` })); }
    for (let i = 1; i < 32; i++) add('bin:' + i, 'tech', i < 8 ? 3 : i < 16 ? 4 : 5, 'pick', r => ({ q: 'Computers count with on and off. Which number do these lamps show?', pic: { draw: 'lamps', n: i }, a: four(r, i, () => { const v = i + Math.round((r() - .5) * 10); return v > 0 && v < 32 ? v : null; }), why: `The lamps are worth ${i < 16 ? '8, 4, 2 and 1' : '16, 8, 4, 2 and 1'}. Add up the ones that are on: ${[16, 8, 4, 2, 1].filter(b => i & b).join(' + ')} = ${i}.`.replace(/on: (\d+) = \d+/, 'on: $1') }));
    [4, 6, 9, 11, 14, 15, 19, 24, 29, 30, 40, 45, 49, 50, 60, 66, 90, 99, 100, 110, 400, 500, 900, 1000, 1500, 1900, 1999, 2024].forEach(n => add('roman:' + n, 'tech', n < 12 ? 2 : n < 51 ? 3 : 4, 'pick', r => ({ q: `Which number is the Roman ${roman(n)}?`, a: four(r, n, (r, i) => { const v = one(r, [n + 1, n - 1, n + 10, n - 10, n + 5, n - 5, n + 100, n - 100, n * 2]); return v > 0 && (n > 200 || v < 200) ? v : null; }).map(String), why: 'I = 1, V = 5, X = 10, L = 50, C = 100, D = 500, M = 1000. A smaller one in front is taken away.' })));
    Object.keys(SIDES).forEach(n => add('poly:' + n, 'tech', n < 5 ? 1 : n < 7 || n == 8 ? 2 : 4, 'pick', r => ({ q: 'What is this shape called?', pic: { draw: 'poly', n: +n }, a: [SIDES[n], ...wrongs(r, Object.values(SIDES), 3, SIDES[n])], why: `It has ${n} sides.` })));
    [[1, 2], [1, 4], [3, 4], [1, 3], [2, 3], [1, 5], [2, 5], [4, 5], [1, 8], [3, 8], [5, 8], [1, 6]].forEach(([a, b]) => add(`pie:${a}-${b}`, 'tech', b < 5 ? 1 : 2, 'pick', r => ({ q: 'How much of the pie is purple?', pic: { draw: 'pie', a, b }, a: four(r, `${a}/${b}`, () => { const [c, d] = one(r, [[1, 2], [1, 4], [3, 4], [1, 3], [2, 3], [1, 5], [2, 5], [3, 5], [1, 8], [3, 8], [5, 8], [1, 6]]); return c / d === a / b ? null : `${c}/${d}`; }), why: `The pie has ${b} equal parts, and ${a} of them ${a > 1 ? 'are' : 'is'} purple.` })));
    [30, 45, 60, 90, 120, 135, 150, 180].forEach(n => add('angle:' + n, 'tech', n === 90 || n === 180 ? 2 : 3, 'pick', r => ({ q: 'How big is this angle, about?', pic: { draw: 'angle', n }, a: four(r, n, () => { const v = one(r, [30, 60, 90, 120, 150, 180, 45, 135]); return Math.abs(v - n) < 28 ? null : v; }).concat(210, 270).slice(0, 4).map(x => x + '°'), why: n === 90 ? 'A corner like in a square has 90 degrees.' : n === 180 ? 'A straight line has 180 degrees.' : `Compare it with a square corner, which has 90 degrees. This one is ${n < 90 ? 'smaller' : 'bigger'}.` })));
    for (let i = 0, seen = {}; i < 60; i++) { const r0 = rng('mul' + i), a = 3 + Math.floor(r0() * 10), b = 3 + Math.floor(r0() * 10), id = Math.min(a, b) + 'x' + Math.max(a, b); if (seen[id]) continue; seen[id] = 1; add('mul:' + id, 'tech', a < 6 && b < 6 ? 1 : a > 9 || b > 9 ? 3 : 2, 'pick', r => ({ q: `What is ${a} × ${b}?`, a: four(r, a * b, () => one(r, [a * b + a, a * b - a, a * b + b, a * b - b, a * b + 1, a * b + 10, a * b - 10])).map(String), why: `${a} × ${b} = ${a * b}. ${a > 2 && b === 9 ? `Trick: ${a} × 10 is ${a * 10}, and then take away ${a}.` : `You can also do ${a} × ${b - 1} = ${a * (b - 1)} and add ${a}.`}` })); }
    [[10, 50], [50, 80], [25, 40], [20, 50], [10, 90], [75, 40], [5, 100], [30, 200], [50, 30], [20, 200], [15, 100], [25, 200], [40, 50], [1, 300], [60, 50], [12, 50]].forEach(([p, n]) => add(`pct:${p}-${n}`, 'tech', p === 50 || p === 10 ? 2 : p === 12 || p === 15 ? 4 : 3, 'pick', r => ({ q: `What is ${p}% of ${n}?`, a: four(r, p * n / 100, (r, i) => { const v = p * n / 100 + one(r, [1, 2, 5, 10, -1, -2, -5, 20, 15]); return v > 0 ? v : null; }).map(String), why: `1% of ${n} is ${n / 100}, so ${p}% is ${p * n / 100}.` })));
    [['2, 4, 6, 8', 10, 'It goes up by 2 each time.'], ['5, 10, 15, 20', 25, 'It goes up by 5 each time.'], ['10, 20, 30, 40', 50, 'It goes up by 10 each time.'], ['1, 2, 4, 8', 16, 'Every number is twice the one before.'], ['3, 6, 12, 24', 48, 'Every number is twice the one before.'], ['1, 4, 9, 16', 25, 'They are square numbers: 1 × 1, 2 × 2, 3 × 3, 4 × 4, 5 × 5.'], ['1, 1, 2, 3, 5', 8, 'Every number is the sum of the two before it. These are the Fibonacci numbers.'], ['100, 90, 80, 70', 60, 'It goes down by 10 each time.'], ['1, 3, 9, 27', 81, 'Every number is three times the one before.'], ['64, 32, 16, 8', 4, 'Every number is half of the one before.'], ['2, 3, 5, 7, 11', 13, 'They are prime numbers.'], ['1, 3, 6, 10', 15, 'You add 2, then 3, then 4, then 5.'], ['1, 8, 27, 64', 125, 'They are cubes: 5 × 5 × 5 = 125.'], ['7, 14, 21, 28', 35, 'It goes up by 7 each time.'], ['50, 45, 40, 35', 30, 'It goes down by 5 each time.'], ['1, 10, 100, 1000', 10000, 'Every number is ten times the one before.'], ['2, 5, 11, 23', 47, 'Double it and add 1.'], ['0, 3, 8, 15', 24, 'You add 3, then 5, then 7, then 9.']].forEach(([s, n, w], i) => add('seq:' + (i + 1), 'tech', i < 3 || i === 7 ? 1 : i < 6 || i === 13 || i === 14 ? 2 : i < 12 || i === 15 ? 3 : 4, 'pick', r => ({ q: `Which number comes next? ${s}, …`, a: four(r, n, (r, i) => { const v = n + one(r, [1, -1, 2, -2, 5, -5, 3, 7, 10]); return v > 0 ? v : null; }).map(x => num(x)), why: w })));
    [7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47].forEach(n => add('prime:' + n, 'tech', n < 20 ? 3 : 4, 'pick', r => ({ q: 'Which of these is a prime number?', a: [n, ...wrongs(r, [9, 15, 21, 25, 27, 33, 35, 39, 49, 14, 22, 26].filter(x => Math.abs(x - n) < 20), 3, n)].map(String), why: `You can only divide ${n} by 1 and by itself.` })));

    // reading music, the sky
    ['E', 'F', 'G', 'A', 'B', 'C', 'D', 'E2', 'F2'].forEach((n, i) => add('notepic:' + n, 'art', 4, 'pick', r => ({ q: 'What is the name of this note?', pic: { draw: 'note', i }, a: [n[0], ...wrongs(r, ['A', 'B', 'C', 'D', 'E', 'F', 'G'], 3, n[0])], why: i % 2 ? 'The notes between the lines spell F, A, C, E from the bottom up.' : 'The notes on the lines are E, G, B, D, F from the bottom up.' })));
    [['whole', 'A whole note', 'It lasts four beats.'], ['half', 'A half note', 'It lasts two beats.'], ['quarter', 'A quarter note', 'It lasts one beat.'], ['eighth', 'An eighth note', 'It lasts half a beat.']].forEach(([id, a, w]) => add('longpic:' + id, 'art', 3, 'pick', r => ({ q: 'What is this called in music?', pic: { draw: 'long', id }, a: [a, ...wrongs(r, ['A whole note', 'A half note', 'A quarter note', 'An eighth note'], 3, a)], why: w })));
    ['C', 'D', 'E', 'F', 'G', 'A', 'B'].forEach((n, i) => add('keypic:' + n, 'art', 3, 'pick', r => ({ q: 'Which note is the marked key on a piano?', pic: { draw: 'piano', i }, a: [n, ...wrongs(r, ['A', 'B', 'C', 'D', 'E', 'F', 'G'], 3, n)], why: 'C is always the white key just left of the two black ones. From there, count up: C, D, E, F, G, A, B.' })));
    [['dipper', 'The Big Dipper', 'It is a part of the Great Bear and helps you to find the North Star.', 2], ['orion', 'Orion', 'The three stars in a row are the belt of the hunter.', 3], ['cassiopeia', 'Cassiopeia', 'It looks like a big W or M in the northern sky.', 3], ['cross', 'The Southern Cross', 'You see it from the southern half of Earth, and it is on the flag of Australia.', 3], ['swan', 'Cygnus, the swan', 'It flies along the Milky Way.', 4]].forEach(([id, a, w, d], _, L) => add('starpic:' + id, 'space', d, 'pick', r => ({ q: 'Which stars are these?', pic: { draw: 'stars', id }, a: [a, ...wrongs(r, L.map(x => x[1]), 3, a)], why: w })));
    [['new', 'New moon', 'The dark side points to us, so we see almost nothing.'], ['full', 'Full moon', 'The whole side that we see is lit by the Sun.'], ['half', 'Half moon', 'We see one half of the lit side.'], ['crescent', 'Crescent moon', 'Only a thin part of the lit side points to us.']].forEach(([id, a, w]) => add('moonpic:' + id, 'space', id === 'crescent' ? 2 : 1, 'pick', r => ({ q: 'What do you call the Moon when it looks like this?', pic: { draw: 'moon', id }, a: [a, ...wrongs(r, ['New moon', 'Full moon', 'Half moon', 'Crescent moon'], 3, a)], why: w })));
    [['H2O', 'Water', 'Two parts hydrogen, one part oxygen: H₂O.', 1], ['CO2', 'Carbon dioxide', 'One part carbon, two parts oxygen: CO₂. You breathe it out.', 2], ['O2', 'Oxygen gas', 'Two oxygen atoms hold on to each other: O₂.', 3], ['CH4', 'Methane', 'One carbon with four hydrogens: CH₄, the main part of natural gas.', 4], ['NH3', 'Ammonia', 'One nitrogen with three hydrogens: NH₃. It smells very strong.', 5]].forEach(([id, a, w, d]) => add('molpic:' + id, 'science', d, 'pick', r => ({ q: 'What is this molecule? (H = hydrogen, O = oxygen, C = carbon, N = nitrogen)'.replace(d < 3 ? ', N = nitrogen' : '\u0000', ''), pic: { draw: 'mol', id }, a: [a, ...wrongs(r, ['Water', 'Carbon dioxide', 'Oxygen gas', 'Methane', 'Ammonia', 'Table salt'], 3, a)], why: w })));
  }
  const api = { build, WEIGHT: { year: 3, first: 2.5, events: 1.2, who: 4, did: 2, play: 1.2, inst: 1.2, players: 1.2, move: 2.5, unit: 1.2, opp: 2, same: 2, idiom: 1.8, root: 1.5, spell: 1.5, form: 1, clock: 1, bin: 1, roman: 1, poly: 1, pie: .8, angle: .7, mul: 1, pct: .8, seq: 1, prime: .6, notepic: .7, longpic: .5, keypic: .6, starpic: 1, moonpic: .8, molpic: .8 } };
  if (typeof module !== 'undefined') module.exports = api; else root.QTables2 = api;
})(this);
