// World Watch: things that happened, for the time line and the quiz. Written by hand, only well-known facts.
(function (root) {
  'use strict';
  // ✏️ EDIT: year (negative = BC)|month-day if it's sure|place|kind|title|one or two lines|the way of a journey (places with ; between them)
  // kinds: i invention, j journey, e empires and states, a art and buildings, s science and nature, p sports. A year like ~1450 means "about".
  const TABLE = `~-3200||31.32,45.64|i|Writing begins in Uruk|People in Mesopotamia pressed signs into clay to keep track of grain, animals and beer.
~-3000||51.18,-1.83|a|Work starts on Stonehenge|People came back to it for more than 1,000 years. The biggest stones weigh about 25 tons.
~-2600||27.33,68.14|e|Mohenjo-daro, a planned city|The cities of the Indus valley had straight streets, wells and covered drains.
~-2560||29.98,31.13|a|The Great Pyramid of Giza|For more than 3,800 years it was the tallest building made by people.
~-1750||32.54,44.42|e|The laws of Hammurabi|The king of Babylon had about 280 laws carved into stone, so that everybody could see them.
-776||37.64,21.63|p|The first Olympic Games we know of|For a long time, there was only one contest: a run of about 190 meters.
-753|04-21|41.89,12.49|e|Rome is founded, says the legend|The story tells of the twins Romulus and Remus, who were raised by a wolf.
~-508||37.97,23.72|e|Democracy in Athens|Citizens voted on laws themselves. Women and enslaved people weren't allowed to.
-331||31.2,29.92|e|Alexander founds Alexandria|The city in Egypt soon had the most famous library of the ancient world.
~-300||31.2,29.92|s|Euclid writes his book about geometry|People learned from it for more than 2,000 years.
~-240||24.09,32.9|s|Eratosthenes measures the Earth|He used shadows, a well and the distance between two cities, and came quite close.
-221||34.38,109.25|e|China becomes one empire|The first emperor had an army of thousands of clay soldiers made for his tomb.
-27|01-16|41.9,12.48|e|Augustus, the first Roman emperor|At its largest, the empire went all the way around the Mediterranean Sea.
79||40.75,14.49|s|Vesuvius covers Pompeii|The ash kept a Roman town as it was: streets, paintings, even loaves of bread.
80||41.89,12.49|a|The Colosseum opens|About 50,000 people could sit in it. That's as many as in a big stadium today.
~105||34.62,112.45|i|Paper in China|Cai Lun showed the emperor how to make paper from bark, rags and old nets.
537|12-27|41.01,28.98|a|Hagia Sophia is finished|For almost 1,000 years, no other cathedral was larger.
~628||25,72.2|s|Rules for zero|The Indian mathematician Brahmagupta wrote down how to calculate with zero.
800|12-25|41.9,12.45|e|Charlemagne is crowned emperor|He ruled over most of western Europe. As a grown man he still tried to learn to write, but it came too late.
~820||33.31,44.37|s|Algebra gets its name|Al-Khwarizmi in Baghdad wrote the book. The word "algorithm" comes from his own name.
868|05-11|40.04,94.8|i|The Diamond Sutra is printed|It's the oldest printed book that has its date in it. It was found in a cave in China.
~1000||51.6,-55.53|j|Vikings reach North America|Leif Erikson and his people built houses in Newfoundland, 500 years before Columbus.|64.1,-21.9;60.9,-46;51.6,-55.53
1088||44.49,11.34|s|A university in Bologna|It's often called the oldest university that still teaches.
~1150||13.41,103.87|a|Angkor Wat|The Khmer built one of the largest temples in the world, with a moat around it.
1206||47.2,102.8|e|Genghis Khan unites the Mongols|Their empire later became the largest in one piece that has ever existed.
1215|06-15|51.44,-0.56|e|Magna Carta|For the first time, an English king had to agree that the law counts for him too.
1271||45.44,12.33|j|Marco Polo sets out for China|He came back 24 years later, and his book made people in Europe curious.|45.44,12.33;32.9,35.1;27.1,56.3;39.5,76;42.4,116.2
~1300||-35.2,174|j|People reach New Zealand|Polynesian sailors found it in large canoes, guided by stars, waves and birds.|-17.6,-149.4;-21.2,-159.8;-35.2,174
1324||16.77,-3.01|j|Mansa Musa travels to Mecca|The king of Mali gave away so much gold in Cairo that gold lost value there.|11.4,-8.4;16.77,-3.01;30.04,31.24;21.4,39.8
1325||19.43,-99.13|e|Tenochtitlan|The Aztecs built their capital on an island in a lake. Today Mexico City is there.
1325|06-14|35.77,-5.8|j|Ibn Battuta starts to travel|He was away for most of 29 years and saw more of the world than almost anyone before him.|35.77,-5.8;30.04,31.24;21.4,39.8;36.2,44;28.6,77.2;4.2,73.5;24.9,118.6
1405|07-11|32.06,118.8|j|Zheng He sails with a giant fleet|Hundreds of Chinese ships visited Southeast Asia and India, later also Africa.|32.06,118.8;10.8,107;2.2,102.2;6.9,79.9;11.26,75.78
1436||43.77,11.26|a|The dome of Florence|Brunelleschi built the largest brick dome in the world, without a frame to hold it up.
~1450||50,8.27|i|Gutenberg prints with movable letters|Books in Europe became cheaper, and many more people could read them.
~1450||-13.16,-72.55|a|The Inca build Machu Picchu|The stones fit together so well that no mortar was needed.
1453|05-29|41.01,28.98|e|Constantinople becomes Ottoman|It was the end of the Eastern Roman Empire. The city is called Istanbul today.
1492|10-12|24.05,-74.5|j|Columbus reaches the Bahamas|He thought he was near Asia. People had lived in the Americas for many thousands of years.|37.23,-6.9;28.1,-17.1;24.05,-74.5
1498|05-20|11.26,75.78|j|Vasco da Gama reaches India|His ships went all the way around Africa.|38.7,-9.14;14.9,-23.5;-34.4,18.5;-3.2,40.1;11.26,75.78
~1503||43.77,11.26|a|Leonardo starts the Mona Lisa|He kept the small painting with him for the rest of his life.
1512|11-01|41.9,12.45|a|The ceiling of the Sistine Chapel|Michelangelo painted it in about four years, standing on a high platform.
1522|09-06|36.78,-6.35|j|The first trip around the world|Of five ships, one came back. Magellan had died on the way, and Elcano brought it home.|36.78,-6.35;28.1,-16.5;-22.9,-43.2;-52.5,-69;13.4,144.7;10.3,124;0.8,127.4;-34.4,18.5;14.9,-23.5;36.78,-6.35
1526||27.18,78.02|e|The Mughal Empire begins|It ruled large parts of India for more than 200 years.
1543||54.36,19.68|s|Copernicus puts the sun in the middle|His book says that the Earth moves around the sun, and not the other way around.
1599||51.51,-0.1|a|The Globe Theatre in London|Many of Shakespeare's plays were shown here. Most visitors stood in front of the stage.
1610|01-07|45.41,11.88|s|Galileo sees the moons of Jupiter|With a telescope he built himself. It showed that not everything goes around the Earth.
~1648||27.17,78.04|a|The Taj Mahal|The emperor Shah Jahan had it built for his wife Mumtaz Mahal. About 20,000 people worked on it.
1687|07-05|52.2,0.12|s|Newton explains gravity|The same force makes an apple fall and keeps the moon near the Earth.
1712||52.5,-2.1|i|Newcomen's steam engine|It pumped water out of coal mines. James Watt later made steam engines much better.
1770|04-29|-34,151.2|j|Cook lands in Botany Bay|Aboriginal people had lived in Australia for more than 50,000 years by then.|50.37,-4.14;-22.9,-43.2;-55.9,-67.3;-17.5,-149.5;-41.1,174;-34,151.2
1776|07-04|39.95,-75.15|e|The United States declare independence|Thirteen British colonies wanted to rule themselves.
1783|11-21|48.86,2.35|i|The first people fly|Two men floated over Paris for about 25 minutes, in a paper and cloth balloon full of hot air.
1789|07-14|48.85,2.37|e|The French Revolution|People in Paris stormed the Bastille, a prison. July 14 is France's national holiday.
1796|05-14|51.69,-2.46|s|The first vaccine|Edward Jenner protected a boy against smallpox. The word comes from vacca, Latin for cow.
1799|07-15|31.4,30.42|s|The Rosetta Stone is found|It has the same text in three scripts. That's how people learned to read hieroglyphs again.
1804|01-01|19.45,-72.68|e|Haiti becomes independent|People who had been enslaved freed themselves and founded their own state.
1822|09-07|-23.56,-46.6|e|Brazil becomes independent|A prince of Portugal declared it, and became the first emperor of Brazil.
1824|05-07|48.21,16.37|a|Beethoven's Ninth Symphony|He couldn't hear anymore. Somebody had to turn him around so that he could see the clapping.
1825|09-27|54.53,-1.55|i|The first public steam railway|It ran from Shildon and Darlington to Stockton in England.
~1826||46.73,4.86|i|The oldest photo that still exists|Nicéphore Niépce needed at least eight hours of light for the view from his window.
1831|12-27|50.37,-4.14|j|Darwin sets off on the Beagle|The trip took almost five years. What he saw led to his ideas about evolution.|50.37,-4.14;-13,-38.5;-55.9,-67.3;-0.7,-90.5;-33.9,151.2;-34,18.4;50.15,-5.07
1844|05-24|38.9,-77.01|i|Morse's telegraph|The first long message went from Washington to Baltimore in dots and dashes.
1859|11-24|51.51,-0.13|s|On the Origin of Species|Darwin explains how living things change over very long times.
1863|01-10|51.52,-0.15|i|The first underground railway|Trains with steam engines ran under London.
1863|10-26|51.52,-0.12|p|Football gets its rules|In a pub in London, clubs agreed on common rules for the first time.
1869||59.94,30.3|s|The periodic table|Dmitri Mendeleev left gaps for elements that nobody had found yet. He was right.
1869|11-17|30.6,32.3|i|The Suez Canal opens|Ships between Europe and Asia no longer had to sail around Africa.
1872|03-01|44.6,-110.5|s|Yellowstone, the first national park|It has about half of all geysers in the world.
1876|03-10|42.36,-71.06|i|A voice on the telephone|Alexander Graham Bell called his helper in the next room: "Mr. Watson, come here."
1879||40.57,-74.34|i|Edison's light bulb|Others had made bulbs before. His team made one that glowed for many hours.
1886|01-29|49.49,8.47|i|A car with a gas engine|Carl Benz got a patent for his three-wheeler. His wife Bertha made the first long trip with it.
1889|03-31|48.86,2.29|a|The Eiffel Tower opens|It should have been taken down after 20 years. For 41 years it was the tallest thing ever built.
1889||43.79,4.83|a|Van Gogh paints The Starry Night|He painted the view from his window in Saint-Rémy, and added a village.
1891|12-21|42.1,-72.59|p|The first basketball game|The teacher James Naismith used peach baskets. After each hit somebody had to climb up.
1893|09-19|-41.29,174.78|e|Women vote in New Zealand|It was the first country where all women could vote for parliament.
1895|11-08|49.79,9.93|s|Röntgen finds X-rays|One of the first pictures shows the hand of his wife, with her ring.
1895|12-28|48.87,2.33|a|The first cinema evening|The Lumière brothers showed ten short films in a café in Paris. Each took less than a minute.
1896|04-06|37.97,23.74|p|The first modern Olympic Games|Athletes from about 14 countries came to Athens. Winners got silver, not gold.
1903|07-01|48.7,2.46|p|The first Tour de France|Sixty riders started. Some stages were longer than 400 km and went on through the night.
1903|12-17|36.02,-75.67|i|The Wright brothers fly|The first flight with an engine took 12 seconds.
1905||46.95,7.45|s|Einstein's great year|He worked in a patent office in Bern and wrote papers that changed physics. One led to E = mc².
1911|12-14|-90,0|j|Amundsen reaches the South Pole|Five Norwegians got there first, on skis and with dog sleds.|-78.5,-164;-85.5,-165;-90,0
1912|01-06|50.11,8.68|s|The continents move|Alfred Wegener said that they were once one piece. Most people believed it only 50 years later.
1914|08-15|9.1,-79.7|i|The Panama Canal opens|Locks lift the ships 26 meters up to a lake, and down again on the other side.
1918|11-11|49.43,2.91|e|World War I ends|At 11 o'clock in the morning, the fighting stopped after more than four years.
1922|11-04|25.74,32.6|s|The tomb of Tutankhamun is found|It had been closed for more than 3,000 years. Clearing it took about ten years.
1928|09-28|51.52,-0.17|s|Penicillin|Alexander Fleming saw that a mold killed the bacteria in a dish he hadn't cleaned.
1930|07-13|-34.89,-56.15|p|The first football World Cup|Thirteen teams played in Uruguay, and Uruguay won.
1932|05-20|47.7,-53.2|j|Amelia Earhart crosses the Atlantic alone|She landed in a field in Northern Ireland after almost 15 hours.|47.7,-53.2;55,-7.3
1936||52.51,13.24|p|Jesse Owens wins four gold medals|The American runner and jumper was the star of the Olympic Games in Berlin.
1945|06-26|37.78,-122.42|e|The United Nations|Fifty countries signed the charter, to keep peace after two world wars. Today there are 193 members.
1945|09-02|35.35,139.76|e|World War II ends|Japan signed the surrender on a ship in Tokyo Bay. In Europe the war had ended in May.
1947|08-15|28.66,77.24|e|India becomes independent|Pakistan had become independent the day before. Mahatma Gandhi had long worked for freedom without violence.
1953|04-25|52.2,0.12|s|The shape of DNA|Watson and Crick described the double helix. X-ray pictures by Rosalind Franklin helped to find it.
1953|05-29|27.99,86.93|j|On top of Mount Everest|Tenzing Norgay from Nepal and Edmund Hillary from New Zealand were the first who surely got there.
1954|05-06|51.75,-1.25|p|A mile in less than four minutes|Roger Bannister was a medical student. Many people had thought it was impossible.
1957|03-06|5.55,-0.2|e|Ghana becomes independent|In 1960 alone, 17 more countries in Africa followed.
1957|10-04|45.92,63.34|s|Sputnik, the first satellite|It was as big as a beach ball, and its beeping could be heard on radios around the world.
1960|01-23|11.37,142.59|j|Down to the deepest place in the sea|Jacques Piccard and Don Walsh sank almost 11 km. The way down took nearly five hours.
1961|04-12|45.92,63.34|j|Yuri Gagarin, the first human in space|He went around the Earth once, in 108 minutes.
1963|06-16|45.92,63.34|j|Valentina Tereshkova, the first woman in space|She flew alone and went around the Earth 48 times.
1963|08-28|38.89,-77.05|e|"I have a dream"|Martin Luther King Jr. spoke to about 250,000 people about equal rights for all.
1967|12-03|-33.94,18.46|s|The first heart transplant|A team led by Christiaan Barnard did it in Cape Town.
1969|07-20|28.61,-80.6|j|People on the moon|Neil Armstrong and Buzz Aldrin walked on it, while Michael Collins flew around it. The trip started here.
1969|10-29|34.07,-118.44|i|The first message of the internet|It should have been "login", but after "lo" the computer crashed.
1973|04-03|40.76,-73.98|i|The first call with a cell phone|Martin Cooper stood on a street in New York. The phone weighed about a kilogram.
1977|09-05|28.5,-80.6|s|Voyager 1 sets off|It's now farther away than anything else people have made, and carries a golden record with greetings.
1980|05-08|46.23,6.13|s|Smallpox is gone|Vaccines made an end to the disease everywhere on Earth. It's the only human disease that's gone for good.
1989|03-12|46.23,6.05|i|An idea for the World Wide Web|Tim Berners-Lee wrote it down at CERN. His boss noted on it: "Vague but exciting."
1989|11-09|52.52,13.38|e|The Berlin Wall opens|It had divided the city for 28 years. A year later, Germany was one country again.
1990|04-24|28.6,-80.6|s|The Hubble telescope|Its first pictures were blurry. Astronauts later gave it a kind of glasses.
1991|12-26|55.75,37.62|e|The Soviet Union ends|It split up into 15 countries.
1994|04-27|-25.74,28.19|e|Everybody can vote in South Africa|Nelson Mandela became president, after 27 years in prison for fighting apartheid.
1996|07-05|55.86,-3.2|s|Dolly the sheep|She was the first mammal cloned from a grown animal's cell.
1997|05-11|40.76,-73.98|s|A computer beats the chess champion|Deep Blue won a match against Garry Kasparov.
1998|11-20|45.92,63.34|s|The space station begins|The first part flew up from Baikonur. People have lived up there without a break since 2000.
2003|04-14|38.99,-77.1|s|The human genome|Researchers from many countries finished reading almost all of our DNA.
2009|08-16|52.51,13.24|p|100 meters in 9.58 seconds|Usain Bolt from Jamaica ran it in Berlin.
2010|01-04|25.2,55.27|a|Burj Khalifa opens|At 828 meters it became the tallest building in the world.
2010|06-11|-26.23,27.98|p|The first World Cup in Africa|South Africa was the host, and everybody heard the vuvuzelas.
2012|07-04|46.23,6.05|s|The Higgs particle|Scientists at CERN found it almost 50 years after it had been predicted.
2015|12-12|48.94,2.44|e|The Paris Agreement|Almost all countries agreed to work against global warming.
2019|04-10|19.82,-155.48|s|The first picture of a black hole|Telescopes on several continents worked together like one as big as the Earth.
2021|12-25|5.24,-52.77|s|The James Webb telescope|It looks at light that has traveled for more than 13 billion years.`;
  const KINDS = { i: ['Inventions', '💡', '#a85b00'], j: ['Journeys', '⛵', '#1c6dd0'], e: ['States and empires', '👑', '#5b4bd6'], a: ['Art and buildings', '🏛', '#b8237f'], s: ['Science', '🔬', '#0b7a5b'], p: ['Sports', '🏅', '#c2410c'], b: ['Battles', '⚔', '#6b5a3a'] };
  const list = TABLE.split('\n').map(l => { const [y, day, at, kind, title, text, way] = l.split('|'); return { year: +y.replace('~', ''), about: y[0] === '~', day, at: at.split(',').map(Number), kind, title, text, way: way ? way.split(';').map(p => p.split(',').map(Number)) : null }; });
  list.forEach(e => { e.key = e.year + '-' + e.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 28).replace(/-$/, ''); });
  const say = e => `${e.about ? 'About ' : ''}${e.year < 0 ? `${-e.year} BC` : e.year < 1000 ? `AD ${e.year}` : e.year}`;
  function near(date) { const t = Date.UTC(2024, date.getMonth(), date.getDate()); return list.filter(e => e.day).map(e => { const [m, d] = e.day.split('-').map(Number), k = Math.abs(Date.UTC(2024, m - 1, d) - t) / 864e5; return { e, off: Math.min(k, 366 - k) }; }).sort((a, b) => a.off - b.off || b.e.year - a.e.year)[0]; }
  function today(date) { const n = near(date); if (!n) return null; const e = n.e, [m, d] = e.day.split('-').map(Number), when = new Date(2024, m - 1, d).toLocaleDateString('en-US', { month: 'long', day: 'numeric' }); return { id: 'past', icon: KINDS[e.kind][1], color: KINDS[e.kind][2], title: `${n.off ? 'Around this day' : 'On this day'}: ${e.title}`, sub: `${when}, ${say(e)}`, ll: e.at, z: 2.4, more: `<p>${e.text}</p>`, act: ['Open the time line', () => go('history', e.key)] }; }
  const Past = { list, KINDS, say, today, near }; root.Past = Past; if (typeof module !== 'undefined' && module.exports) module.exports = Past;
})(typeof self !== 'undefined' ? self : globalThis);
