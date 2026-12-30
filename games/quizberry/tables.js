// Quizberry: tables about places, animals, space and science. Every line becomes several questions (see build at the end). More tables are in tables2.js.
(function (root) {
  'use strict';
  // ✏️ EDIT: famous place|country|how well known (1 = everybody)|one sentence|never offer as a wrong answer
  const PLACES = `the Eiffel Tower|FR|1|It stands in Paris and opened in 1889.
the Colosseum|IT|1|It is an arena in Rome, almost 2,000 years old.
the Taj Mahal|IN|1|An emperor built it in Agra for his wife, who had died.
the pyramids of Giza|EG|1|They were built as tombs for kings about 4,500 years ago.
the Statue of Liberty|US|1|It was a gift from France and stands in New York.
Big Ben|GB|1|Big Ben is really the name of the big bell in the London clock tower.
the Great Wall|CN|1|It was built over hundreds of years to keep enemies out.
the Leaning Tower of Pisa|IT|1|It leans because the ground under it is soft.
the Great Barrier Reef|AU|1|It is the largest coral reef in the world.
Mount Fuji|JP|1|It is a volcano and the highest mountain in the country.
the Sydney Opera House|AU|1|Its roof looks like big white sails.
the Golden Gate Bridge|US|1|The red bridge is in San Francisco.
Machu Picchu|PE|2|It is an old Inca town high in the mountains.
Stonehenge|GB|2|The big stones were put up about 4,500 years ago.
the Acropolis|GR|2|The temples on this hill in Athens are almost 2,500 years old.
the Sagrada Família|ES|2|Builders started this church in Barcelona in 1882.
the Brandenburg Gate|DE|2|It stands in the middle of Berlin.
Christ the Redeemer|BR|2|The big statue looks over Rio de Janeiro from a mountain.
Mount Rushmore|US|2|The faces of four presidents are cut into the rock.
the Burj Khalifa|AE|2|It opened in 2010 and is over 800 meters tall.
Pompeii|IT|2|A volcano buried this town in the year 79.
Red Square|RU|2|It is next to the Kremlin in Moscow.
the Forbidden City|CN|2|It was the palace of the emperors in Beijing.
Loch Ness|GB|2|People tell stories about a monster in this lake in Scotland.
Death Valley|US|2|It is one of the hottest places on Earth.
the stone city of Petra|JO|3|Its tombs and temples are cut right into pink rock.
Angkor Wat|KH|3|It is one of the largest temples in the world.
Chichén Itzá|MX|3|Its big step pyramid was built by the Maya.
Hagia Sophia|TR|3|It was built as a church in Istanbul almost 1,500 years ago.
the Alhambra|ES|3|It is a palace of the Moorish kings in Granada.
Neuschwanstein Castle|DE|3|A king of Bavaria had it built in the 1800s.
the Little Mermaid statue|DK|3|The small statue in Copenhagen shows a fairy tale by Andersen.
the CN Tower|CA|3|It is 553 meters tall and stands in Toronto.
Table Mountain|ZA|3|It is flat on top and stands next to Cape Town.
Uluru|AU|3|It is a huge red rock in the middle of the country.
the Galápagos Islands|EC|3|Giant tortoises live there, and Charles Darwin visited them.
the Matterhorn|CH|3|This pointed mountain stands on the border with Italy.|Italy
the Terracotta Army|CN|3|Thousands of clay soldiers guard the tomb of an emperor.
the Serengeti|TZ|3|Huge herds of wild animals move through it every year.|Kenya
the Atacama Desert|CL|3|It is one of the driest places on Earth.|Peru
Easter Island|CL|4|It is famous for its huge stone heads.
the Atomium|BE|4|It looks like an iron crystal, made 165 billion times bigger.
Timbuktu|ML|4|This old desert city was a center of learning.
the Blue Lagoon|IS|4|It is a warm bath between fields of lava.
the Charles Bridge|CZ|4|It crosses the river in the old part of Prague.
the Cliffs of Moher|IE|4|They stand up to 214 meters above the sea.
the Plitvice Lakes|HR|4|They are 16 lakes joined by waterfalls.
Halong Bay|VN|4|More than a thousand rocky islands stand in the sea there.
Borobudur|ID|5|It is the largest Buddhist temple in the world.
the temples of Bagan|MM|5|More than 2,000 old temples stand there.`;
  // dish|country|how well known|never offer
  const DISHES = `Sushi|JP|1
Pizza|IT|1
Tacos|MX|1
Baguette|FR|1
Paella|ES|2
Kimchi|KR|2|North Korea
Goulash|HU|2|Austria,Czechia,Slovakia,Germany
Pierogi|PL|2|Ukraine,Slovakia
Pad thai|TH|2
Wiener schnitzel|AT|2
Moussaka|GR|3|Turkey,Bulgaria,Serbia,North Macedonia
Cheese fondue|CH|2|France,Italy
Pho|VN|3
Poutine|CA|3
Haggis|GB|3
Pastel de nata|PT|3
Stroopwafel|NL|3
Smørrebrød|DK|3|Norway,Sweden
Bibimbap|KR|4|North Korea
Injera|ET|4|Eritrea
Biltong|ZA|4|Namibia,Botswana
Ceviche|PE|4|Ecuador,Chile,Mexico
Tagine|MA|4|Algeria,Tunisia
Pelmeni|RU|4|Ukraine,Belarus
Nasi goreng|ID|4|Malaysia,Singapore,Brunei
Adobo|PH|5|Mexico,Spain,Peru
Khachapuri|GE|5`;
  // word|language|how well known|never offer
  const HELLO = `Hola|Spanish|1\nBonjour|French|1\nCiao|Italian|1\nGuten Tag|German|1\nOlá|Portuguese|2\nKonnichiwa|Japanese|2\nNi hao|Chinese|2\nNamaste|Hindi|2\nAloha|Hawaiian|2\nMerhaba|Turkish|3\nAnnyeong|Korean|3\nShalom|Hebrew|3\nJambo|Swahili|3\nPrivet|Russian|3\nCześć|Polish|3\nYassas|Greek|3\nXin chào|Vietnamese|4\nDobrý den|Czech|4\nSzia|Hungarian|4\nKia ora|Māori|4\nSawasdee|Thai|4\nTerve|Finnish|4\nDia duit|Irish|5`;
  const THANKS = `Danke|German|1\nMerci|French|1\nGracias|Spanish|1\nGrazie|Italian|1\nObrigado|Portuguese|2\nArigato|Japanese|2\nDank je|Dutch|2\nTack|Swedish|3\nSpasibo|Russian|3\nDziękuję|Polish|3\nTeşekkür ederim|Turkish|3\nXièxie|Chinese|3\nShukran|Arabic|3\nKiitos|Finnish|4\nKöszönöm|Hungarian|4\nGamsahamnida|Korean|4\nEfcharistó|Greek|4\nMahalo|Hawaiian|4\nAsante|Swahili|4\nToda|Hebrew|4\nDěkuji|Czech|4\nMulțumesc|Romanian|4\nCảm ơn|Vietnamese|4\nSalamat|Filipino|4\nDiolch|Welsh|5`;
  const SPEAK = `BR|Portuguese|1\nAR|Spanish|1\nMX|Spanish|1\nAT|German|1\nAU|English|1\nNZ|English|1\nTR|Turkish|1\nUS|English|1\nEG|Arabic|2\nCL|Spanish|2\nPE|Spanish|2\nCU|Spanish|2\nMC|French|2\nIL|Hebrew|2\nSA|Arabic|2\nIQ|Arabic|2\nCO|Spanish|2\nCY|Greek|3\nLI|German|3\nSM|Italian|3\nIR|Persian|3\nJM|English|3\nDZ|Arabic|3\nMD|Romanian|4\nAO|Portuguese|4\nSR|Dutch|5`;
  // country|money|how well known|never offer
  const MONEY = `JP|yen|1\nGB|pound|1\nUS|dollar|1\nDE|euro|1\nFR|euro|1\nIT|euro|1\nCN|yuan|2\nIN|rupee|2\nRU|ruble|2\nCH|franc|2\nPL|złoty|2\nBR|real|2\nMX|peso|2\nTR|lira|2\nSE|krona|2|krone,koruna\nDK|krone|2|krona,koruna\nNO|krone|2|krona,koruna\nCZ|koruna|3|krona,krone\nHU|forint|3\nKR|won|3\nTH|baht|3\nZA|rand|3\nIL|shekel|3\nUA|hryvnia|3\nSA|riyal|3|real,riel\nAE|dirham|3\nRO|leu|3\nPH|peso|3\nVN|dong|4\nID|rupiah|4|rupee\nMY|ringgit|4\nNG|naira|4\nGH|cedi|4\nKE|shilling|4\nET|birr|4\nMA|dirham|4\nGE|lari|4\nKZ|tenge|4\nBD|taka|4\nPE|sol|4\nAL|lek|4\nMN|tugrik|5\nKH|riel|5|dollar,riyal,real\nMM|kyat|5\nPY|guarani|5\nCR|colón|5\nGT|quetzal|5\nHN|lempira|5\nAO|kwanza|5\nBW|pula|5\nBT|ngultrum|5|rupee`;
  const RIVERS = `London|Thames|1\nParis|Seine|1\nCairo|Nile|1\nRome|Tiber|2\nVienna|Danube|2\nBudapest|Danube|2\nCologne|Rhine|2\nHamburg|Elbe|2\nNew York City|Hudson|2\nBaghdad|Tigris|3\nPrague|Vltava|3\nWarsaw|Vistula|3\nFlorence|Arno|3\nLisbon|Tagus|3\nTurin|Po|3\nFrankfurt|Main|3\nWashington, D.C.|Potomac|3\nBelgrade|Danube|3|Sava\nKhartoum|Nile|3\nDublin|Liffey|4\nMontreal|Saint Lawrence|4\nSeoul|Han|4\nKinshasa|Congo|3\nVaranasi|Ganges|3\nBangkok|Chao Phraya|5\nPhnom Penh|Mekong|4`;
  // mountain|meters|how well known|where
  const PEAKS = `Mount Everest|8849|1|Nepal and China\nK2|8611|2|Pakistan and China\nAconcagua|6961|3|Argentina\nDenali|6190|3|Alaska\nKilimanjaro|5895|2|Tanzania\nMount Elbrus|5642|4|Russia\nMount Kenya|5199|3|Kenya\nMount Ararat|5137|4|Turkey\nMont Blanc|4806|2|France and Italy\nMatterhorn|4478|2|Switzerland and Italy\nMauna Kea|4207|4|Hawaii\nMount Fuji|3776|1|Japan\nTeide|3715|4|the Canary Islands\nZugspitze|2962|3|Germany\nMount Olympus|2917|2|Greece\nMount Kosciuszko|2228|5|Australia\nBen Nevis|1345|3|Scotland\nVesuvius|1281|2|Italy\nTable Mountain|1085|3|South Africa`;

  // ✏️ EDIT: animal|kind|weight in kg|top speed in km/h|years it can live|baby|where wild ones live|how well known|a fact
  const ANIMALS = `Blue whale|mammal|130000|50|85|||1|A blue whale is the largest animal that has ever lived.
African elephant|mammal|5000|40|65|calf|Africa|1|An elephant is the heaviest animal on land.
Giraffe|mammal|1000|56|25|calf|Africa|1|A giraffe has only seven bones in its neck, just like you.
Hippo|mammal|1500|30|45|calf|Africa|2|Hippos can't really swim: they walk on the ground under water.
Rhino|mammal|2000|50|45|calf||2|The horn of a rhino is made of the same stuff as your nails.
Lion|mammal|180|80|14|cub||1|Lions sleep up to 20 hours a day.
Tiger|mammal|200|60|15|cub|Asia|1|No two tigers have the same stripes.
Cheetah|mammal|50|105|12|cub||1|The cheetah is the fastest animal on land, but only for a short time.
Polar bear|mammal|450|40|25|cub|the Arctic|1|Under its white fur, the skin of a polar bear is black.
Giant panda|mammal|100|30|20|cub|Asia|1|Pandas eat bamboo for more than ten hours a day.
Wolf|mammal|40|60|13|pup||1|Wolves talk to each other by howling over many kilometers.
Zebra|mammal|300|64|25|foal|Africa|1|Every zebra has its own pattern of stripes.
Horse|mammal|500|70|28|foal||1|Horses can sleep while they stand.
Cow|mammal|650|40|20|calf||1|A cow has one stomach with four parts.
Pig|mammal|200|18|18|piglet||1|Pigs are clever and learn tricks as fast as dogs.
Sheep|mammal|75|40|11|lamb||1|Sheep remember the faces of other sheep for years.
Goat|mammal|60|25|16|kid||2|The eyes of a goat have pupils like flat rectangles.
Cat|mammal|4.5|48|15|kitten||1|Cats sleep about 13 to 16 hours a day.
Dog|mammal||||puppy||1|A dog can smell thousands of times better than you.
Rabbit|mammal|2|40|9|||1|The front teeth of a rabbit never stop growing.
Mouse|mammal|0.02|13|2|||1|A mouse can fit through a hole as small as a coin.
Gorilla|mammal|160|40|38|infant|Africa|2|Gorillas build a new nest to sleep in every evening.
Red kangaroo|mammal|70|65|20|joey|Australia|1|A kangaroo can jump about 8 meters far in one jump.
Koala|mammal|10|||joey|Australia|1|Koalas sleep about 20 hours a day.
Platypus|mammal|1.5||15||Australia|2|The platypus is one of the very few mammals that lay eggs.
Bat|mammal|||||a|2|Bats are the only mammals that can really fly.
Dolphin|mammal|250|35|45|calf||1|Dolphins breathe air, so they have to come up again and again.
Orca|mammal|5000|55|60|calf||2|The orca is really the largest kind of dolphin.
Hedgehog|mammal|0.8|6|5|||2|A hedgehog has about 5,000 spines.
Sloth|mammal|5|0.3|25||South America|2|A sloth comes down from its tree only about once a week.
Llama|mammal|130|55|18|||2|A llama that is angry may spit.
Beaver|mammal|20||11|kit||2|The front teeth of a beaver are orange, because there is iron in them.
Moose|mammal|450|55|18|calf||3|A moose can dive to eat plants at the bottom of a lake.
Camel|mammal|500|65|40|calf||1|The hump of a camel is full of fat, not water.
Bald eagle|bird|5||25|eaglet|North America|2|A bald eagle isn't bald: white feathers cover its head.
Ostrich|bird|110|70|45|chick|Africa|1|The ostrich is the largest bird, and its eyes are bigger than its brain.
Emperor penguin|bird|30|9|20|chick|Antarctica|1|Emperor penguin fathers keep the egg warm on their feet.
Barn owl|bird|0.5|80|4|owlet||2|Owls fly almost without any sound.
Swan|bird|11|80|20|cygnet||2|A swan has more bones in its neck than a giraffe.
Duck|bird|1.1|80|8|duckling||1|The feathers of a duck are oily, so water rolls off.
Goose|bird|4|80|20|gosling||2|Wild geese fly in a V shape to save strength.
Chicken|bird|2.5|14|7|chick||1|The red jungle fowl is the wild ancestor of all chickens.
Hummingbird|bird|0.004|50|4|||2|Hummingbirds are the only birds that can fly backward.
Flamingo|bird|3|55|30|||1|Flamingos are pink because of what they eat.
Kiwi|bird|2.5||||New Zealand|2|A kiwi can't fly, and it smells with the tip of its beak.
Crocodile|reptile|450|17|70|hatchling||1|Crocodiles are closer relatives of birds than of lizards.
Snake|reptile||||||1|Snakes smell with their tongue.
Giant tortoise|reptile|250|0.4|150|||2|Giant tortoises can live for more than 150 years.
Komodo dragon|reptile|70|20|30||Asia|3|The Komodo dragon is the largest lizard in the world.
Chameleon|reptile|0.1||5|||2|A chameleon can look in two directions at the same time.
Frog|amphibian|0.05|||tadpole||1|Frogs drink through their skin.
Salamander|amphibian||||||2|Many salamanders can grow a lost leg back.
Great white shark|fish|1000|50|70|pup||1|A shark has no bones: its skeleton is made of cartilage.
Whale shark|fish|15000|10|90|||3|The whale shark is the largest fish, but it eats tiny plankton.
Seahorse|fish|0.01|0.1|3|fry||2|Among seahorses, the father carries the babies.
Goldfish|fish|0.1||10|||1|A goldfish can remember things for months.
Honeybee|insect|0.0001|24|||a|1|Bees dance to show each other where the flowers are.
Butterfly|insect|0.0005||||a|1|Butterflies taste with their feet.
Ant|insect|0.000005||||a|1|An ant can carry many times its own weight.
Ladybug|insect|0.00002||||a|1|One ladybug can eat about 50 plant lice a day.
Spider|arachnid||||||1|Spiders have eight legs, so they are not insects.
Scorpion|arachnid||||||2|Scorpions glow blue-green under ultraviolet light.
Crab|crustacean||||||2|A crab has ten legs, and two of them are claws.
Lobster|crustacean||||||3|The blood of a lobster is blue-ish, because there is copper in it.
Octopus|mollusk||||||1|An octopus has three hearts and nine brains.
Snail|mollusk|0.01|0.05|5|||1|A snail has thousands of tiny teeth on its tongue.`;
  const NOISE = `cow|moos|1\ncat|meows|1\ndog|barks|1\nlion|roars|1\nduck|quacks|1\nbee|buzzes|1\npig|oinks|1\nsnake|hisses|1|A cat\nwolf|howls|2|A dog\nowl|hoots|2\nfrog|croaks|2|A crow\nhorse|neighs|2\nsheep|bleats|3\nmouse|squeaks|2\nelephant|trumpets|3\ncrow|caws|3\ndonkey|brays|4`;
  const GROUPS = `fish|a school|1\nwolves|a pack|1\nbees|a swarm|1|a colony\nlions|a pride|2\ncows|a herd|1\nsheep|a flock|2|a herd\nants|a colony|2|a swarm\nwhales|a pod|3|a school\nyoung puppies born together|a litter|3\ncrows|a murder|5|a flock\nowls|a parliament|5|a flock`;

  // planet|km across|how long a year is|days in a year|how well known|a fact
  const PLANETS = `Mercury|4879|88 days|88|2|A year on Mercury takes only 88 days.
Venus|12104|225 days|225|2|Venus is the hottest planet, even hotter than Mercury.
Earth|12742|365 days|365|1|Earth is the only planet we know with life on it.
Mars|6779|687 days|687|1|Mars is red because there is rust in its dust.
Jupiter|139820|12 years|4333|1|Jupiter is so big that all the other planets would fit inside it.
Saturn|116460|29 years|10759|1|The rings of Saturn are made of ice and rock.
Uranus|50724|84 years|30687|2|Uranus lies on its side while it goes around the Sun.
Neptune|49244|165 years|60190|2|The fastest winds of all planets blow on Neptune.`;
  // The periodic table, in order: symbol name how-well-known
  const ELEMENTS = 'H Hydrogen 1,He Helium 1,Li Lithium 2,Be Beryllium 4,B Boron 3,C Carbon 1,N Nitrogen 1,O Oxygen 1,F Fluorine 2,Ne Neon 2,Na Sodium 2,Mg Magnesium 2,Al Aluminum 2,Si Silicon 2,P Phosphorus 2,S Sulfur 2,Cl Chlorine 2,Ar Argon 3,K Potassium 2,Ca Calcium 1,Sc Scandium 5,Ti Titanium 2,V Vanadium 5,Cr Chromium 3,Mn Manganese 4,Fe Iron 1,Co Cobalt 3,Ni Nickel 2,Cu Copper 1,Zn Zinc 2,Ga Gallium 4,Ge Germanium 4,As Arsenic 3,Se Selenium 4,Br Bromine 3,Kr Krypton 3,Rb Rubidium 5,Sr Strontium 4,Y Yttrium 5,Zr Zirconium 5,Nb Niobium 5,Mo Molybdenum 5,Tc Technetium 5,Ru Ruthenium 5,Rh Rhodium 5,Pd Palladium 4,Ag Silver 1,Cd Cadmium 4,In Indium 5,Sn Tin 2,Sb Antimony 5,Te Tellurium 5,I Iodine 2,Xe Xenon 4,Cs Cesium 4,Ba Barium 4,La Lanthanum 5,Ce Cerium 5,Pr Praseodymium 5,Nd Neodymium 5,Pm Promethium 5,Sm Samarium 5,Eu Europium 4,Gd Gadolinium 5,Tb Terbium 5,Dy Dysprosium 5,Ho Holmium 5,Er Erbium 5,Tm Thulium 5,Yb Ytterbium 5,Lu Lutetium 5,Hf Hafnium 5,Ta Tantalum 5,W Tungsten 3,Re Rhenium 5,Os Osmium 5,Ir Iridium 4,Pt Platinum 2,Au Gold 1,Hg Mercury 2,Tl Thallium 5,Pb Lead 2,Bi Bismuth 4,Po Polonium 4,At Astatine 5,Rn Radon 3,Fr Francium 5,Ra Radium 3,Ac Actinium 5,Th Thorium 4,Pa Protactinium 5,U Uranium 2,Np Neptunium 4,Pu Plutonium 2,Am Americium 4,Cm Curium 4,Bk Berkelium 5,Cf Californium 5,Es Einsteinium 4,Fm Fermium 5,Md Mendelevium 5,No Nobelium 5,Lr Lawrencium 5,Rf Rutherfordium 5,Db Dubnium 5,Sg Seaborgium 5,Bh Bohrium 5,Hs Hassium 5,Mt Meitnerium 5,Ds Darmstadtium 5,Rg Roentgenium 5,Cn Copernicium 5,Nh Nihonium 5,Fl Flerovium 5,Mc Moscovium 5,Lv Livermorium 5,Ts Tennessine 5,Og Oganesson 5';
  const ABOUT = { H: 'Hydrogen is the lightest element, and stars are mostly made of it', He: 'Helium is lighter than air, so it makes balloons fly', Li: 'Lithium is used in the batteries of phones', C: 'Pencils, coal and diamonds are all made of carbon', N: 'About 78 percent of the air is nitrogen', O: 'You breathe oxygen in all the time', F: 'Fluorine helps to protect teeth in toothpaste', Ne: 'Neon glows red-orange in signs', Na: 'Sodium is one half of table salt, and the symbol comes from "natrium"', Mg: 'Magnesium burns with a very bright white light', Al: 'Aluminum is a light metal for foil, cans and planes', Si: 'Computer chips are made of silicon', S: 'Sulfur is yellow, and its gases smell like rotten eggs', Cl: 'Chlorine keeps the water in swimming pools clean', K: 'Bananas have potassium in them, and the symbol comes from "kalium"', Ca: 'Calcium makes your bones and teeth hard', Ti: 'Titanium is strong and light, good for planes and bone screws', Fe: 'Iron rusts, and the symbol comes from the Latin word "ferrum"', Cu: 'Copper carries electricity well, and the symbol comes from "cuprum"', Zn: 'Zinc protects steel against rust', Ag: 'The symbol of silver comes from the Latin word "argentum"', Sn: 'The symbol of tin comes from the Latin word "stannum"', I: 'Your body needs a tiny bit of iodine', W: 'Tungsten melts at a higher temperature than any other metal, and it is also called wolfram', Pt: 'Platinum is a rare metal for jewelry and for cleaning car fumes', Au: 'The symbol of gold comes from the Latin word "aurum"', Hg: 'Mercury is a metal that is liquid at room temperature', Pb: 'Lead is a heavy metal, and the symbol comes from "plumbum"', U: 'Uranium is used in nuclear power plants', Pu: 'Plutonium is named after Pluto', Rn: 'Radon is a gas that comes out of the ground', Br: 'Bromine is one of only two elements that are liquid at room temperature', Ra: 'Marie and Pierre Curie discovered radium', Po: 'Marie Curie named polonium after Poland', Es: 'Einsteinium is named after Albert Einstein', Eu: 'Europium is named after Europe', Am: 'Americium is used in some smoke detectors', Cr: 'Chromium makes metal shiny' };
  const GASES = 'H He N O F Ne Cl Ar Kr Xe Rn'.split(' ');

  function build(k) {
    const { rows, table, combos, C, the, The, num, cap, add, wrongs, rng } = k, f = x => ({ ...x, f: +x.f });
    // around the world
    table('place', 'world', rows(PLACES).map(([name, c, f, w, not]) => ({ name, c, f: +f, w, not })), { q: x => `In which country can you visit ${x.name}?`, a: x => C[x.c].name, why: x => x.w });
    table('dish', 'world', rows(DISHES).map(([name, c, f, not]) => ({ name, c, f: +f, not })), { q: x => `Which country is famous for ${x.name.toLowerCase()}?`, a: x => C[x.c].name, why: x => `${x.name} ${/s$/.test(x.name) ? 'are' : 'is'} a famous food from ${the(C[x.c])}.` });
    table('hello', 'world', rows(HELLO).map(([name, l, f]) => ({ name, l, f: +f })), { q: x => `"${x.name}" means hello. In which language?`, a: x => x.l, why: x => `"${x.name}" is a greeting in ${x.l}.` });
    table('thanks', 'world', rows(THANKS).map(([name, l, f]) => ({ name, l, f: +f })), { q: x => `"${x.name}" means thank you. In which language?`, a: x => x.l, why: x => `"${x.name}" is how you say thanks in ${x.l}.` });
    const langs = 'Spanish,Portuguese,English,French,German,Arabic,Italian,Dutch,Greek,Turkish,Russian,Persian,Hebrew,Romanian'.split(','); rows(SPEAK).forEach(([c, l, f]) => add('speak:' + c, 'world', +f + 1, 'pick', r => ({ q: `Which language do most people speak in ${the(C[c])}?`, a: [l, ...wrongs(r, langs, 3, l)], why: `Most people in ${the(C[c])} speak ${l}.` })));
    table('money', 'world', rows(MONEY).map(([c, m, f, not]) => ({ id: c, m, f: +f, not })), { q: x => `What is the money called in ${the(C[x.id])}?`, a: x => x.m, d: x => x.f + (x.m === 'euro' ? 0 : .6), why: x => `In ${the(C[x.id])} you pay with the ${x.m}.` });
    table('river', 'world', rows(RIVERS).map(([name, v, f, not]) => ({ name, v, f: +f, not })), { q: x => `Which river flows through ${x.name}?`, a: x => 'The ' + x.v, d: x => x.f + 1, why: x => `The ${x.v} flows through ${x.name}.` });
    const P = rows(PEAKS).map(([t, m, f, w]) => ({ t, m: +m, f: +f, w }));
    combos('peak', 'world', 40, P, x => x.m, { two: 'Which mountain is higher?', gap: (a, b) => Math.abs(a.m - b.m) > 350, show: x => ({ t: x.t, v: num(x.m) + ' m' }), why: g => `${g[0].t} (${g[0].w}) is ${num(Math.round((g[0].m - g[1].m) / 100) * 100)} meters higher than ${g[1].t}.` });
    combos('peaks', 'world', 14, P, x => x.m, { order: ['Put the mountains in order, the highest first.', 'highest', 'lowest'], gap: (a, b) => Math.abs(a.m - b.m) > 500, d: .5, show: x => ({ t: x.t, v: num(x.m) + ' m' }), why: g => `${g[0].t} is the highest of these four. It is in ${g[0].w}.` });

    // animals
    const A = rows(ANIMALS).map(([name, kind, kg, kmh, years, baby, home, f, fact]) => ({ name, kind, kg: +kg, kmh: +kmh, years: +years, baby, home: home === 'a' ? '' : home, f: +f, fact })), an = s => (/^[AEIOU]/.test(s) ? 'an ' : 'a ') + s.toLowerCase().replace('african', 'African').replace('komodo', 'Komodo'), kinds = ['mammal', 'bird', 'reptile', 'fish', 'insect', 'amphibian', 'arachnid', 'crustacean', 'mollusk'], what = { arachnid: 'arachnid (spider family)', crustacean: 'crustacean (crab family)', mollusk: 'mollusk (snail family)' }, W = x => what[x] || x;
    const more = (n, w) => n < 1.9 ? '' : n > 1000 ? `That's more than a thousand times as ${w}. ` : `That's about ${Math.round(n)} times as ${w}. `;
    A.forEach(x => { const tricky = /Blue whale|Dolphin|Orca|Bat|Platypus|penguin|Ostrich|Spider|Scorpion|Octopus|Salamander|Seahorse|Kiwi/.test(x.name); if (/shark/i.test(x.name) && x.name !== 'Whale shark') return; if (!/^(Goldfish|Mouse|Cat|Dog|Cow|Pig|Horse|Sheep|Goat)$/.test(x.name)) add('kind:' + x.name, 'animals', tricky ? 2 : x.f + (x.kind === 'mollusk' || x.kind === 'crustacean' ? 2 : 0), 'pick', r => ({ q: `What kind of animal is ${an(x.name)}?`, a: [W(x.kind), ...[...(tricky ? { mammal: ['fish', 'bird'], bird: ['mammal'], arachnid: ['insect'], mollusk: ['fish'], amphibian: ['reptile'], fish: ['mammal', 'reptile'] }[x.kind] || [] : []), ...wrongs(r, kinds.slice(0, 6), 3, x.kind)].filter((v, i, l) => l.indexOf(v) === i && v !== x.kind).slice(0, 3)].map(cap), why: x.fact })); });
    kinds.slice(0, 5).forEach(kind => A.filter(x => x.kind === kind).slice(0, 8).forEach(x => add('is:' + x.name, 'animals', x.f + (/Blue whale|Dolphin|Penguin/i.test(x.name) ? 1 : 0), 'pick', r => ({ q: `Which of these animals is ${/^[aeiou]/.test(kind) ? 'an' : 'a'} ${kind}?`, a: [x, ...wrongs(r, A.filter(y => y.kind !== kind), 3, x.name, y => y.name || y)].map(y => y.name), why: x.fact }))));
    const babies = A.filter(x => x.baby); babies.forEach(x => add('baby:' + x.name, 'animals', { kitten: 1, puppy: 1, chick: 1, lamb: 1, piglet: 1, cub: 1, calf: 2, duckling: 1, foal: 2, joey: 2, tadpole: 2 }[x.baby] || 3, 'pick', r => ({ q: `What is a baby ${x.name.toLowerCase().replace('african ', '').replace('emperor ', '').replace('red ', '').replace('barn ', '').replace('great white ', '')} called?`, a: [x.baby, ...wrongs(r, babies.map(y => y.baby).filter(b => !(x.baby === 'pup' || x.baby === 'puppy' ? ['pup', 'puppy', 'cub'] : /^(chick|eaglet|owlet|cygnet|duckling|gosling)$/.test(x.baby) ? ['chick', 'eaglet', 'owlet', 'hatchling'] : x.baby === 'fry' || x.baby === 'infant' || x.baby === 'hatchling' ? ['chick', 'pup'] : x.baby === 'kit' ? ['kitten', 'pup'] : ['kit']).includes(b)), 3, x.baby)].map(b => 'A ' + b).map(b => b.replace(/^A ([aeiou])/, 'An $1')), why: `A baby ${x.name.toLowerCase().replace('african', 'African')} is ${/^[aeiou]/.test(x.baby) ? 'an' : 'a'} ${x.baby}. ${x.fact}` })));
    const homes = ['Africa', 'Asia', 'Australia', 'South America', 'North America', 'Antarctica', 'the Arctic', 'Europe']; A.filter(x => x.home).forEach(x => add('home:' + x.name, 'animals', x.f, 'pick', r => ({ q: `Where do ${x.name.toLowerCase().replace('african ', '').replace('komodo', 'Komodo')}${/ostrich|platypus/i.test(x.name) ? 'es' : 's'} live in the wild?`.replace('elephants', 'the largest elephants'), a: [x.home, ...wrongs(r, homes.filter(h => !(x.home === 'New Zealand' && h === 'Australia') && !(x.home === 'the Arctic' && /Europe|Asia|North/.test(h)) && !(x.name === 'Kiwi' && h === 'Asia') && !(x.name === 'Sloth' && h === 'North America') && !(x.name === 'Ostrich' && h === 'Australia')), 3, x.home)].map(cap), why: x.fact })));
    combos('heavy', 'animals', 50, A.filter(x => x.kg), x => x.kg, { two: 'Which animal is heavier?', min: 1.9, show: x => ({ t: x.name, v: x.kg >= 1000 ? 'about ' + num(x.kg / 1000) + ' tons' : x.kg >= 1 ? 'about ' + num(x.kg) + ' kg' : x.kg >= .001 ? 'about ' + num(x.kg * 1000) + ' g' : 'less than 1 g' }), why: g => more(g[0].kg / g[1].kg, 'heavy') + g[0].fact });
    combos('speed', 'animals', 40, A.filter(x => x.kmh), x => x.kmh, { two: 'Which animal is faster?', min: 1.5, show: x => ({ t: x.name, v: 'up to about ' + x.kmh + ' km/h' }), why: g => more(g[0].kmh / g[1].kmh, 'fast') + g[0].fact });
    combos('old', 'animals', 34, A.filter(x => x.years), x => x.years, { two: 'Which animal can live longer?', min: 2, d: .5, show: x => ({ t: x.name, v: 'about ' + x.years + ' years' }), why: g => g[0].fact });
    combos('weigh', 'animals', 24, A.filter(x => x.kg >= .004), x => x.kg, { order: ['Put the animals in order, the heaviest first.', 'heaviest', 'lightest'], min: 2.2, d: .4, show: x => ({ t: x.name, v: x.kg >= 1000 ? 'about ' + num(x.kg / 1000) + ' tons' : x.kg >= 1 ? 'about ' + num(x.kg) + ' kg' : x.kg >= .001 ? 'about ' + num(x.kg * 1000) + ' g' : 'less than 1 g' }), why: g => g[0].fact });
    table('noise', 'animals', rows(NOISE).map(([name, n, f, not]) => ({ name, n, f: +f, not })), { q: x => `Which animal ${x.n}?`, a: x => cap(/^[aeiou]/.test(x.name) ? 'an ' + x.name : 'a ' + x.name), why: x => `In English you say that ${/^[aeiou]/.test(x.name) ? 'an' : 'a'} ${x.name} ${x.n}.` });
    table('group', 'animals', rows(GROUPS).map(([name, n, f, not]) => ({ name, n: cap(n), f: +f, not: not && cap(not) })), { q: x => `What do you call a group of ${x.name}?`, a: x => x.n, why: x => `The English word for a group of ${x.name} is "${x.n.toLowerCase()}".` });

    // space
    const E = rows(PLANETS).map(([name, km, y, days, f, fact], i) => ({ name, km: +km, y, days: +days, f: +f, fact, i: i + 1 })), th = ['', 'closest to the Sun', 'number two, counted from the Sun', 'number three, counted from the Sun', 'number four, counted from the Sun', 'number five, counted from the Sun', 'number six, counted from the Sun', 'number seven, counted from the Sun', 'the farthest from the Sun'];
    E.forEach(p => { add('planet:' + p.name, 'space', [1, 8, 3].includes(p.i) ? 1 : 3, 'pick', r => ({ q: `Which planet is ${th[p.i]}?`, a: [p.name, ...wrongs(r, E.map(x => x.name), 3, p.name)], why: p.fact })); add('planetpic:' + p.name, 'space', p.f, 'pick', r => ({ q: 'Which planet is this?', pic: { draw: 'planet', n: p.name }, a: [p.name, ...wrongs(r, E.filter(x => !(p.name === 'Uranus' && x.name === 'Neptune') && !(p.name === 'Neptune' && x.name === 'Uranus') && !(p.name === 'Mercury' && x.name === 'Venus')).map(x => x.name), 3, p.name)], why: p.fact })); });
    combos('psize', 'space', 20, E, x => x.km, { two: 'Which planet is bigger?', min: 1.4, show: x => ({ t: x.name, v: num(x.km) + ' km across' }), why: g => g[0].fact });
    combos('pyear', 'space', 14, E, x => x.days, { two: 'Where does a year last longer?', d: .7, show: x => ({ t: x.name, v: x.y }), why: g => `${g[0].name} is farther from the Sun, so it needs more time for one trip around it.` });
    combos('porder', 'space', 14, E, x => x.i, { order: ['Put the planets in order, the one closest to the Sun first.', 'closest', 'farthest'], less: true, d: .4, min: 1, show: x => ({ t: x.name, v: 'number ' + x.i }), why: () => 'From the Sun: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune.' });
    combos('pbig', 'space', 8, E, x => x.km, { order: ['Put the planets in order, the biggest first.', 'biggest', 'smallest'], min: 1.08, d: 1, show: x => ({ t: x.name, v: num(x.km) + ' km across' }), why: g => g[0].fact });

    // elements
    const X = ELEMENTS.split(',').map((s, i) => { const [id, name, f] = s.split(' '); return { id, name, f: +f, n: i + 1 }; }), latin = 'Na K Fe Ag Sn Sb W Au Hg Pb Cu'.split(' '), say = x => `${ABOUT[x.id] || `${x.name} is number ${x.n} in the periodic table`}.`;
    X.forEach(x => {
      add('sym:' + x.id, 'science', x.f + (latin.includes(x.id) ? 1 : 0), 'pick', r => ({ q: `Which element has the symbol ${x.id}?`, a: [x, ...wrongs(r, [...X.filter(y => y.name[0] === x.id[0] && Math.abs(y.f - x.f) < 2).slice(0, 2), ...X.filter(y => Math.abs(y.f - x.f) < 2)], 3, x.name, y => y.name || y)].map(y => y.name), why: say(x) }));
      add('chem:' + x.id, 'science', x.f + (latin.includes(x.id) ? 1 : 0), 'pick', r => ({ q: `What is the symbol for the element ${x.name.toLowerCase()}?`, a: [x.id, ...wrongs(r, X.filter(y => y.id[0] === x.name[0]).map(y => y.id), 2, x.id), ...wrongs(r, X.filter(y => y.f < 4 && y.id[0] !== x.name[0]).map(y => y.id), 3, x.id)].slice(0, 4), why: say(x) }));
      if (x.f < 3) add('atom:' + x.id, 'science', x.f + 2, 'pick', r => ({ q: `Which element is number ${x.n} in the periodic table?`, a: [x.name, ...wrongs(r, X.filter(y => y.f < 4 && Math.abs(y.n - x.n) < 25).map(y => y.name), 3, x.name)], why: say(x) }));
      if (GASES.includes(x.id)) add('gas:' + x.id, 'science', x.f + 1, 'pick', r => ({ q: 'Which of these elements is a gas at room temperature?', a: [x.name, ...wrongs(r, X.filter(y => y.f < 4 && !GASES.includes(y.id)).map(y => y.name), 3, x.name)], why: say(x) }));
    });
  }
  const api = { build, ELEMENTS, PLANETS, ANIMALS, WEIGHT: { place: 3, dish: 2, hello: 1.5, thanks: 1, speak: 1.5, money: 2, river: 1.5, peak: 1, peaks: .6, kind: 2, is: 1.5, baby: 2, home: 1.5, heavy: 1.5, speed: 1.5, old: 1, weigh: 1, noise: 1, group: 1, planet: 1, planetpic: 2, psize: 1, pyear: .7, porder: 1, pbig: .5, sym: 2, chem: 1.2, atom: .5, gas: .7 } };
  if (typeof module !== 'undefined') module.exports = api; else root.QTables = api;
})(this);
