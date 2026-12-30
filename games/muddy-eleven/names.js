'use strict';
// Who is who: names of players, clubs, sponsors and leagues, all invented. A player's name and face come from one number.
(function (root) {
  // a random maker with a start number: the same number always gives the same list
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  // mixes numbers and words into one start number
  const hash = (...parts) => { let h = 2166136261; for (const p of parts) { const s = String(p); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ 47, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return h >>> 0; };

  // ✏️ EDIT: first names | first half of the last name | second half | skin tones (0 light .. 5 dark) | hair colors
  const PEOPLE = [
    ['Lars Ingrid Sven Freya Nils Astrid Signe Anders Tuva Aksel', 'Ostre Fjell Torv Snor Halv Elg Grim Sund', 'vik stad gaard holm dal mark by strand', '001', '0123'],
    ['Kofi Ama Chidi Ngozi Sekou Fatou Kwame Abena Tunde Efua', 'Ade Oko Dia Owu Keba Sarpo Boa Nkru', 'fola lomo bari mensi koro dele tani yemi', '45', '4'],
    ['Haru Yuki Kenji Aiko Ren Sora Mio Daichi Emi Taro', 'Hoshi Nishi Ao Taka Mori Ishi Kuro Kita', 'numa gawa hara zawa moto mura oka tani', '12', '4'],
    ['Mateo Lucia Pablo Rosa Tomas Ines Julio Carmen Paz Nico', 'Monte Campo Sol Palo Cala Vera Rio Pena', 'alto luna verde bravo mayor claro seco dorado', '123', '34'],
    ['Enzo Chiara Paolo Bianca Nino Giulia Dario Elisa Vito Carla', 'Tambe Pelli Buon Vento Marti Ferra Casa Brusco', 'rini cotti forte lini netti grassi bello letti', '12', '234'],
    ['Milan Vesna Goran Iva Pavel Zora Bojan Olga Marek Dana', 'Borov Vran Dub Medv Star Zim Krum Hrast', 'inski ovic arov ec enko ak ichev ica', '01', '1234'],
    ['Emre Leyla Tarik Selin Deniz Aylin Cem Elif Baris Defne', 'Kara Demir Yesil Bulut Tuz Kuzu Orman Yel', 'kaya oglu can soy er tas alp men', '123', '34'],
    ['Yusuf Amina Omar Salma Nour Karima Hadi Samira Idris Layla', 'Ben_ El_ Al_ Bou_', 'Hadari Kassar Rahali Samadi Tazi Farouni Zahrani Melouki', '234', '4'],
    ['Arjun Priya Ravi Meera Dev Anika Imran Sana Kiran Tara', 'Chand Sura Bala Nara Vija Kapa Devi Rana', 'war deva sena giri pati wala kar mani', '234', '4'],
    ['Bram Femke Jonas Greta Otto Lotte Timo Heidi Joost Anke', 'Groot Klein Apfel Wind Stein Molen Regen Butter', 'hoven huis baum meier brink kamp mann stra', '001', '0123'],
    ['Finn Maeve Owen Tess Callum Nia Jack Poppy Rory Isla', 'Penny Thistle Bramble Winter Fern Copper Mill Pud', 'wood worth bourne field wick well ham dle', '0015', '01234'],
    ['Joao Beatriz Caio Luana Rui Thais Davi Lia Bento Clara', 'Ribei Pinhal Couta Olivar Serra Casta Palmei Rocha', 'zinho nova dinha mar inho lves queira dal', '12345', '34'],
    ['Ji-woo Ha-eun Do-yun Seo-ah Eun-woo Bo-ra Tae-yang Mi-rae', 'Baek Noh Tak Pyo Ban Seom Guk Myeong', '-', '12', '4'],
    ['Tane Sina Keoni Leilani Manu Tavita Losa Ioane Malia Sione', 'Tau Lea Kea Mata Sama Tui Vai Lano', 'lofa vai toa loa nui lani tele mua', '34', '4'],
    ['Nikos Eleni Yannis Thalia Petros Daphne Stavros Zoe', 'Kala Mele Papa Theo Vasi Karo Lemo Fili', 'poulos dakis nidis tzis kos ridis vas matis', '12', '234'],
    ['Baraka Neema Juma Zawadi Otieno Wanja Hamisi Amani', 'Kipto Mwali Ndungo Wambo Karu Tembo Simba Nyoka', 'ra ngo mba ki ri wa ndo ni', '45', '4'],
    ['Linh Minh Anong Somchai Putri Bayu Jasmin Tala', 'Tran Sura Wata Budi Cahya Lang Dala Ngu', 'yen kit nara santo wati phan dee man', '23', '4'],
  ].map(([f, a, b, s, h]) => ({ f: f.split(' '), a: a.split(' '), b: b.split(' '), s, h }));
  const cache = new Map();
  // number -> { f first, l last, skin, hair, cut (hair style), beard }
  function person(n) {
    let p = cache.get(n); if (p) return p;
    const r = rng(hash('who', n)), c = PEOPLE[r() * PEOPLE.length | 0], pick = l => l[r() * l.length | 0];
    let l = pick(c.a) + (c.b[0] === '-' ? '' : pick(c.b)); l = l.replace('_', ' ').replace(/(.)\1\1/, '$1$1');
    p = { f: pick(c.f), l, skin: +pick(c.s), hair: +pick(c.h), cut: r() * 6 | 0, beard: r() < .16 };
    if (cache.size > 4000) cache.clear(); cache.set(n, p); return p;
  }
  const SKIN = ['#ffdfc4', '#f3c79f', '#dba577', '#b97f50', '#8d5a36', '#633d25'], HAIR = ['#f2cf63', '#d9803a', '#8a5330', '#4b3221', '#231c1f'];

  // ✏️ EDIT: the clubs: name | three letters | shirt | second color | pattern (0 plain, 1 stripes, 2 halves, 3 hoop, 4 sash)
  const CLUBS = `Saltwick Rovers|SAL|1f6fd6|ffffff|1;Pebbleford United|PEB|d8343c|ffffff|0;Grimsholt Town|GRI|2b2f45|ffd23f|3;Tarnbeck Athletic|TAR|1a8f5a|ffffff|2;Quillhaven Wanderers|QUI|7b3fc4|ffffff|4
Sporting Calabrava|CAL|f28a1c|2b2f45|1;Olympia Kastrovos|KAS|ffffff|1f6fd6|3;Butterbach 09|BUT|ffd23f|2b2f45|0;SV Regenbrink|REG|2aa7c9|ffffff|2;Racing Bellemoule|BEL|13294b|e2495c|4
Etoile Montfromage|MON|ffe27a|d8343c|4;AC Ventolino|VEN|0f7a4d|ffffff|0;Union Palomares Bay|PAL|e2495c|13294b|1;Atletico Riobravo|RIO|b3202c|ffffff|1;Timbalora Stars|TIM|1a8f5a|ffd23f|3
Harbour Mombaro|MOM|f28a1c|ffffff|0;Demirkale SK|DEM|8a1538|ffd23f|2;Lotuspur Tigers|LOT|ff9d2e|2b2f45|3;Snowby IK|SNO|bfe6ff|13294b|0;Tsukimori Herons|TSU|3344a8|ffffff|3
Baekdong Rockets|BAE|e8452c|13294b|2;Ngaruvai Islanders|NGA|12a594|ffffff|4;Port Albatross|ALB|ffffff|13294b|1;Windmolen 1911|WIN|ff7a1a|ffffff|2;Thistleburn Academy|THI|6a4fb3|ffe27a|1
Copperhill Miners|COP|a5562a|ffffff|0;Lantern Point|LAN|f5c518|1a8f5a|2;Dunmoor Harriers|DUN|46515f|ffffff|4;Crookbridge City|CRO|52b6f0|ffffff|0;Zimograd Bears|ZIM|7a1f2b|ffffff|3
El Hadari Falcons|HAD|0b6e4f|ffe27a|4;Kiptora Runners|KIP|13294b|7be0a0|1;Meloukia FC|MEL|c93f7a|ffffff|0;Vasilikos Anchors|VAS|1b4d8f|ffd23f|4;Fernwell Foresters|FER|2f6b2f|ffffff|1
Marshmallow Hill|MAR|ff9ec4|ffffff|2;Suragiri Monsoon|SUR|1f8fa8|ffd23f|0;Applecross Orchard|APP|8cc63f|b3202c|1;Gullhaven Boats|GUL|dfe7f2|1f6fd6|2;Stonesoup Village|STO|8a8f9c|2b2f45|3
Pudding Lane|PUD|5b3a29|ffe9c4|0;Kitamura Cranes|KIT|ffffff|d8343c|4;Owlery Park|OWL|4b4a8f|bfe6ff|2;Teapot Junction|TEA|e06a4e|ffffff|3`.split(/[;\n]/).map(s => { const [name, code, a, b, pat] = s.split('|'); return { name, code, a: '#' + a, b: '#' + b, pat: +pat }; });
  const SPONSORS = ['Captain Crumb Biscuits', 'Wobbly Shelves', 'Grandma Olga\'s Soup', 'Slowpost Parcels', 'Big Bean Coffee', 'Noodle Boat', 'Zebra Paint', 'Cloud Nine Mattresses', 'Ticktock Clocks', 'Happy Hippo Toothpaste', 'Umbrella & Sons', 'Left Sock Laundry', 'Moonlight Pizza', 'Rubber Duck Pools', 'Hum Fridges', 'Goodnight Garlic'];
  const LEAGUES = ['Crown League', 'Silver League', 'Harbor League', 'Meadow League'];   // from the top to the bottom
  const CUP = 'Teapot Cup';
  const STAFF = { pip: 'Pip', boss: 'Mrs. Tamberini', nils: 'Old Nils', doc: 'Doctor Rana' };   // assistant, head of the board, kit keeper, doctor
  const N = { rng, hash, person, SKIN, HAIR, CLUBS, SPONSORS, LEAGUES, CUP, STAFF };
  if (typeof module !== 'undefined' && module.exports) module.exports = N; else root.NAMES = N;
})(typeof window !== 'undefined' ? window : globalThis);
