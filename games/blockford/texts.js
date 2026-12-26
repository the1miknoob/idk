'use strict';
/* Blockford, part 8: the words. ✏️ EDIT: change any text here. */
const LINES = {
  road: 'Homes, shops and power all need roads. Drag to draw.', avenue: 'Room for three times more cars. Draw it over a full road.', rail: 'Trains need rails between two stations.', wire: 'Brings power over empty land and water.',
  home: 'People move in here. Paint next to a road.', shop: 'People buy things and work here.', factory: 'Lots of work, but dirty air. Keep away from homes.', office: 'Clean work for people who went to school.', field: 'A little work, no dirt.',
  wind: 'Clean power. Stronger on hills.', coal: 'A lot of power, a lot of dirt.', solar: 'Clean and quiet power.', reactor: 'Power for a whole big city, no dirt.', tower: 'A little water, works anywhere.', pump: 'A lot of water. Put it at the water.',
  school: 'Homes near a school can grow taller.', college: 'Offices and clean factories need it.', clinic: 'Keeps people near it healthy.', hospital: 'A clinic for a big city.', fire: 'Puts out fires near it.', police: 'People feel safe near it.', recycle: 'Cleans the air around it.',
  park: 'Makes people near it happy.', play: 'Kids love it, parents too.', plaza: 'A nice place to meet.', bigpark: 'Green, quiet, and it cleans the air.', sport: 'Fun for a whole part of town.', wheel: 'Fun, and tourists come for it.', museum: 'Tourists love it.', stadium: 'Big fun, big noise.', light: 'Pretty, needs water next to it.', statue: 'That is you, in gold.',
  bus: 'Fewer cars from the homes near it.', station: 'Connect two stations with rails: far fewer cars.', harbor: 'Work and tourists. Needs water.', airport: 'Thousands of tourists, and noise.', space: 'You can launch a rocket here.',
  doze: 'Takes anything away. Drag for more.', tree: 'Trees clean the air and look nice.', up: 'Makes the land one step higher.', down: 'One step lower. At the bottom there is water.',
};
const NAMES = { doze: 'Bulldozer', tree: 'Trees', up: 'Raise land', down: 'Lower land' };
const nameOf = id => NAMES[id] || THINGS[id].name;
// the groups in the bar at the bottom
const GROUPS = [
  ['🛣', 'Roads and rails', ['road', 'avenue', 'rail', 'wire'], 'Roads'], ['🏘', 'Homes and work', ['home', 'shop', 'factory', 'office', 'field'], 'Homes'], ['⚡', 'Power and water', ['wind', 'coal', 'solar', 'reactor', 'wire', 'tower', 'pump'], 'Power'],
  ['🏥', 'Schools and help', ['school', 'clinic', 'fire', 'police', 'recycle', 'college', 'hospital'], 'Help'], ['🌳', 'Parks and fun', ['park', 'play', 'plaza', 'bigpark', 'sport', 'light', 'wheel', 'museum', 'stadium', 'statue'], 'Fun'], ['🚂', 'Buses, trains and more', ['bus', 'station', 'rail', 'harbor', 'airport', 'space'], 'Trains'], ['🚜', 'Change the land', ['doze', 'tree', 'up', 'down'], 'Land'],
];
// why a lot is happy or not: [good, bad]
const WHY = {
  power: ['Power', 'No power'], water: ['Water', 'No water'], work: ['Everybody here has work', 'No work they can get to'], way: ['Short way to work', 'Long way to work'], late: ['', 'Stuck in traffic'], shop: ['Shops close by', 'No shops close by'], park: ['A park close by', 'No park close by'], school: ['A school close by', 'No school close by'], clinic: ['A clinic close by', 'No clinic close by'],
  safe: ['Feels safe', 'No police or fire station close by'], fun: ['Fun things to do', 'Nothing fun to do'], air: ['Clean air', 'Dirty air'], noise: ['', 'Noise'], view: ['A nice view'], tax: ['Low taxes', 'High taxes'], party: ['Street parties'], fest: ['The festival'], flu: ['', 'Many people are ill'], staff: ['Enough workers', 'Not enough workers'], buyers: ['Many people shop here', 'Few people live near'], quiet: ['', 'Shops close early'], college: ['A college close by', 'No college close by'], bus: ['Good buses and trains', ''], filter: ['', 'Clean chimneys cost money'],
};
const LACK = { power: 'power', water: 'water', school: 'a school close by', clinic: 'a clinic close by', park: 'a park close by', fun: 'something fun close by, like a fountain square', bus: 'a bus station or a train close by', college: 'a college close by', people: 'a bigger city' };
// what to do next: [icon, text]
const NEXT = {
  home: ['🏘', 'Paint homes next to the road: press and drag'], touch: ['🛣', 'These lots have no road next to them. Draw one.'], far: ['🛣', 'Your power or water is too far from the road. Draw a road to it.'], wait: ['👋', 'The first people are on their way'], power: ['⚡', 'Homes need power. Put a wind turbine next to a road'], shop: ['🏪', 'People want to shop. Paint some shops'], work: ['🏭', 'People need work. Paint factories, not too close to homes'], power2: ['⚡', 'Not enough power for everybody. Build more'],
  water: ['💧', 'People want tap water. Build a water tower next to a road'], water2: ['💧', 'Not enough water for everybody. Build more'], money: ['🪙', 'You spend more than you earn. Look at your money'], jam: ['🚗', 'Cars are stuck. Make full roads wide, or build a second way'], work2: ['🏭', 'Some people can\'t find work. Make room for more jobs'], fire: ['🔥', 'Something is burning! Build a fire station'],
  'more-home': ['🏘', 'More people want to move in. Paint more homes'], 'more-shop': ['🏪', 'More shops are wanted'], 'more-factory': ['🏭', 'More factories are wanted'], 'more-office': ['🏢', 'Offices are wanted. They need a school close by'], rank: ['⭐', ''],
};
const EVENT = { storm: ['⛈', 'A storm! Watch out for lightning'], heat: ['☀', 'It\'s very hot. People drink a lot more water'], snow: ['❄', 'So much snow! Cars are slow'], flu: ['🌡', 'Many people have the flu. Clinics help'], party: ['🎉', 'It\'s festival time! Everybody is happier'], tourists: ['📷', 'Your city is in the news. Tourists come!'], ufo: ['🛸', 'What is that in the sky?'] };
const PLAN = { from: 'Not yet', ban: 'Not allowed here', way: 'Something is in the way', same: 'Nothing to do here', edge: 'Too close to the edge', water: 'Can\'t stand in the water', steep: 'Too steep here', coast: 'Needs water next to it', one: 'One is enough', money: 'Not enough money' };
