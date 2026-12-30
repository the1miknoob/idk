// Quizberry: tables about the world. One line is one country, one place or one word, and rules.js turns every line into many questions.
(function (root) {
  'use strict';
  // ✏️ EDIT: code|name|capital|continent (* = lies on two)|area in 1000 km²|people in 2020 in millions|how well known (1 = everybody, 5 = experts)|a fact (~ = the name)
  const COUNTRIES = `AF|Afghanistan|Kabul|as|652|39|3|The Hindu Kush mountains cover much of ~.
AL|Albania|Tirana|eu|28.7|2.9|3|~ has beaches on two seas, the Adriatic and the Ionian.
DZ|Algeria|Algiers|af|2382|43|3|~ is the largest country in Africa, and most of it is the Sahara desert.
AD|Andorra|Andorra la Vella|eu|0.47|0.078|3|~ is a tiny country in the Pyrenees, between France and Spain.
AO|Angola|Luanda|af|1247|33|4|~ was once a colony of Portugal, and many people there speak Portuguese.
AG|Antigua and Barbuda|Saint John's|na|0.44|0.093|5|People say ~ has 365 beaches, one for every day of the year.
AR|Argentina|Buenos Aires|sa|2780|45|1|The tango comes from ~ and its neighbor Uruguay.
AM|Armenia|Yerevan|as*|29.7|2.8|4|~ was the first country to make Christianity its state religion, around the year 301.
AU|Australia|Canberra|oc|7692|25.7|1|More kangaroos than people live in ~.
AT|Austria|Vienna|eu|83.9|8.9|2|Mozart was born in Salzburg, which is in ~ today.
AZ|Azerbaijan|Baku|as*|86.6|10.3|4|~ is called the land of fire, because natural gas burns right out of the ground there.
BS|The Bahamas|Nassau|na|13.9|0.41|3|~ has about 700 islands, and pigs that swim live on one of them.
BH|Bahrain|Manama|as|0.78|1.5|4|~ is an island country, joined to Saudi Arabia by a long bridge.
BD|Bangladesh|Dhaka|as|148|167|3|A part of the largest mangrove forest in the world is in ~.
BB|Barbados|Bridgetown|na|0.43|0.28|4|~ is the most eastern island of the Caribbean.
BY|Belarus|Minsk|eu|208|9.6|3|Wild bison live in the old forests of ~.
BE|Belgium|Brussels|eu|30.5|11.5|1|~ is famous for waffles, chocolate and fries.
BZ|Belize|Belmopan|na|23|0.4|4|One of the longest coral reefs in the world lies off the coast of ~.
BJ|Benin|Porto-Novo|af|115|12.6|5|The old kingdom of Dahomey was in what is now ~.
BT|Bhutan|Thimphu|as|38.4|0.77|4|~ measures how happy its people are, not only how much money they make.
BO|Bolivia||sa|1099|12|3|The largest salt flat in the world is in ~.
BA|Bosnia and Herzegovina|Sarajevo|eu|51.2|3.3|3|The old bridge of Mostar is a famous sight in ~.
BW|Botswana|Gaborone|af|582|2.5|4|More elephants live in ~ than in any other country.
BR|Brazil|Brasília|sa|8515|213|1|~ covers almost half of South America.
BN|Brunei|Bandar Seri Begawan|as|5.8|0.44|5|~ is a small, rich country on the island of Borneo.
BG|Bulgaria|Sofia|eu|111|6.9|2|~ grows fields full of roses to make rose oil.
BF|Burkina Faso|Ouagadougou|af|274|21.5|5|The name ~ means "land of honest people".
BI|Burundi|Gitega|af|27.8|12|5|~ is a small country on Lake Tanganyika, in the middle of Africa.
KH|Cambodia|Phnom Penh|as|181|16.4|3|The flag of ~ shows the famous temple Angkor Wat.
CM|Cameroon|Yaoundé|af|475|26.5|3|~ has rainforest, dry land and a high volcano, so people call it "Africa in miniature".
CA|Canada|Ottawa|na|9985|38|1|~ has more lakes than any other country.
CV|Cape Verde|Praia|af|4.03|0.58|4|~ is a group of volcanic islands in the Atlantic.
CF|Central African Republic|Bangui|af|623|5.3|5|~ lies right in the middle of Africa, just as its name says.
TD|Chad|N'Djamena|af|1284|16.6|4|~ is named after a big lake, Lake Chad.
CL|Chile|Santiago|sa|756|19.3|2|~ is over 4,000 km long, but on average only about 180 km wide.
CN|China|Beijing|as|9600|1425|1|With all its parts, the Great Wall of ~ is over 20,000 km long.
CO|Colombia|Bogotá|sa|1142|51|2|~ is the only country in South America with a coast on the Pacific and on the Caribbean Sea.
KM|Comoros|Moroni|af|1.86|0.81|5|~ is a group of volcanic islands between Africa and Madagascar.
CG|Republic of the Congo|Brazzaville|af|342|5.7|4|The Congo, one of the deepest rivers in the world, gave ~ its name.
CD|DR Congo|Kinshasa|af|2345|93|3|A huge part of the second largest rainforest in the world is in ~.
CR|Costa Rica|San José|na|51.1|5.1|3|~ gave up its army in 1948.
CI|Ivory Coast|Yamoussoukro|af|322|27|3|~ grows more cocoa than any other country.
HR|Croatia|Zagreb|eu|56.6|4|2|~ has more than 1,000 islands.
CU|Cuba|Havana|na|110|11.3|2|~ is the largest island in the Caribbean.
CY|Cyprus|Nicosia|as*|9.25|1.2|3|~ has a map of itself on its flag.
CZ|Czechia|Prague|eu|78.9|10.6|2|The word "robot" was first used in a Czech play in 1920.
DK|Denmark|Copenhagen|eu|43.1|5.8|1|The flag of ~ is one of the oldest flags in the world that is still used.
DJ|Djibouti|Djibouti|af|23.2|1.1|5|A lake in ~ is the lowest point of Africa.
DM|Dominica|Roseau|na|0.75|0.072|5|~ has a lake that boils, because hot gas from a volcano comes up below it.
DO|Dominican Republic|Santo Domingo|na|48.7|11|3|~ shares its island with Haiti.
TL|East Timor|Dili|as*|14.9|1.3|5|~ became independent in 2002.
EC|Ecuador|Quito|sa|276|17.6|2|~ is named after the equator, which runs right through it.
EG|Egypt|Cairo|af*|1002|107|1|The Great Pyramid in ~ is about 4,500 years old.
SV|El Salvador|San Salvador|na|21|6.3|4|~ is the smallest country on the mainland of Central America.
GQ|Equatorial Guinea||af|28.1|1.6|5|~ is a country in Africa where Spanish is an official language.
ER|Eritrea|Asmara|af|118|3.6|5|~ has a long coast on the Red Sea.
EE|Estonia|Tallinn|eu|45.3|1.3|2|In ~ people have voted on the internet since 2005.
SZ|Eswatini|Mbabane|af|17.4|1.2|5|~ was called Swaziland until 2018, and a king rules it.
ET|Ethiopia|Addis Ababa|af|1104|117|3|The coffee plant comes from ~.
FJ|Fiji|Suva|oc|18.3|0.92|3|~ has more than 300 islands.
FI|Finland|Helsinki|eu|338|5.5|1|~ has about 188,000 lakes.
FR|France|Paris|eu|644|66|1|The national holiday of ~ is on July 14.
GA|Gabon|Libreville|af|268|2.3|5|Rainforest covers most of ~.
GM|The Gambia|Banjul|af|11.3|2.6|5|~ is the smallest country on the mainland of Africa.
GE|Georgia|Tbilisi|as*|69.7|3.8|3|People in ~ have made wine for about 8,000 years.
DE|Germany|Berlin|eu|358|83|1|~ was split into two countries from 1949 to 1990.
GH|Ghana|Accra|af|239|32|2|~ used to be called the Gold Coast.
GR|Greece|Athens|eu|132|10.6|1|The ancient Olympic Games were held in ~.
GD|Grenada|Saint George's|na|0.34|0.12|5|~ is called the spice island, because so much nutmeg grows there.
GT|Guatemala|Guatemala City|na|109|17|3|Old Maya pyramids stand in the jungle of ~.
GN|Guinea|Conakry|af|246|13|5|The river Niger starts in the mountains of ~.
GW|Guinea-Bissau|Bissau|af|36.1|2|5|~ has dozens of islands off its coast, and saltwater hippos live there.
GY|Guyana|Georgetown|sa|215|0.8|4|~ is the only country in South America with English as its official language.
HT|Haiti|Port-au-Prince|na|27.8|11.3|3|~ became free in 1804, after enslaved people rose up and won.
HN|Honduras|Tegucigalpa|na|112|10|4|The old Maya city of Copán is in ~.
HU|Hungary|Budapest|eu|93|9.7|2|The famous puzzle cube with six colors was invented in ~ in 1974.
IS|Iceland|Reykjavik|eu|103|0.37|1|~ has volcanoes, glaciers and hot springs.
IN|India|New Delhi|as|3287|1396|1|The game of chess most likely started in ~.
ID|Indonesia||as|1905|272|2|~ has more than 17,000 islands.
IR|Iran|Tehran|as|1648|87|2|Other countries called ~ Persia until 1935.
IQ|Iraq|Baghdad|as|438|43|2|One of the first kinds of writing was invented in what is now ~.
IE|Ireland|Dublin|eu|70.3|5|1|There are no wild snakes in ~.
IL|Israel||as|22|9|2|At the edge of ~ lies the Dead Sea, which is so salty that you float in it.
IT|Italy|Rome|eu|301|59.5|1|~ is shaped like a boot.
JM|Jamaica|Kingston|na|11|2.8|2|Reggae music comes from ~.
JP|Japan|Tokyo|as|378|125|1|~ has thousands of islands, but most people live on the four biggest ones.
JO|Jordan|Amman|as|89.3|10.9|3|The pink stone city of Petra is in ~.
KZ|Kazakhstan|Astana|as*|2725|19|3|~ is the largest country without a coast on an ocean.
KE|Kenya|Nairobi|af|580|52|2|Some of the best long-distance runners in the world come from ~.
KI|Kiribati|Tarawa|oc|0.81|0.13|5|~ lies north and south of the equator, and in the east and the west of the world.
KP|North Korea|Pyongyang|as|121|26|2|~ and South Korea have been two countries since 1948.
KR|South Korea|Seoul|as|100|52|1|The martial art taekwondo comes from ~.
KW|Kuwait|Kuwait City|as|17.8|4.4|3|~ is a small desert country between Iraq and Saudi Arabia.
KG|Kyrgyzstan|Bishkek|as|200|6.5|4|Most of ~ is high mountains.
LA|Laos|Vientiane|as|237|7.3|4|~ is the only country in Southeast Asia without a coast.
LV|Latvia|Riga|eu|64.6|1.9|2|About half of ~ is covered by forest.
LB|Lebanon|Beirut|as|10.5|5.7|3|The tree on the flag of ~ is a cedar.
LS|Lesotho|Maseru|af|30.4|2.3|4|~ lies completely inside South Africa.
LR|Liberia|Monrovia|af|111|5.1|4|Free Black people from the USA founded ~ in the 1800s.
LY|Libya|Tripoli|af|1760|6.7|3|Almost all of ~ is desert.
LI|Liechtenstein|Vaduz|eu|0.16|0.038|3|From ~ you have to cross at least two borders to get to the sea.
LT|Lithuania|Vilnius|eu|65.3|2.8|2|Basketball is the favorite sport of many people in ~.
LU|Luxembourg|Luxembourg|eu|2.59|0.63|2|~ is one of the smallest and richest countries in Europe.
MG|Madagascar|Antananarivo|af|587|28|2|Lemurs come from ~, and wild ones live almost nowhere else.
MW|Malawi|Lilongwe|af|118|19|5|The big lake in ~ has more kinds of fish than any other lake.
MY|Malaysia|Kuala Lumpur|as|330|33|2|~ has two big parts, with the sea between them.
MV|Maldives|Malé|as|0.3|0.51|3|~ is the flattest country: most of it is less than 2 meters above the sea.
ML|Mali|Bamako|af|1240|21|4|The old city of Timbuktu is in ~.
MT|Malta|Valletta|eu|0.32|0.52|2|Some temples in ~ are older than the pyramids.
MH|Marshall Islands|Majuro|oc|0.18|0.043|5|~ is made of low coral islands in the Pacific.
MR|Mauritania|Nouakchott|af|1031|4.5|5|One of the longest trains in the world carries iron through the desert of ~.
MU|Mauritius|Port Louis|af|2.04|1.27|4|The dodo, a bird that died out, lived only in ~.
MX|Mexico|Mexico City|na|1964|126|1|Corn was first grown in what is now ~, about 9,000 years ago.
FM|Micronesia|Palikir|oc|0.7|0.112|5|~ has about 600 islands, spread over a huge piece of the Pacific.
MD|Moldova|Chișinău|eu|33.8|3.1|3|~ has one of the largest wine cellars in the world.
MC|Monaco|Monaco|eu|0.002|0.037|2|~ is smaller than Central Park in New York.
MN|Mongolia|Ulaanbaatar|as|1564|3.3|3|There are at least as many horses as people in ~.
ME|Montenegro|Podgorica|eu|13.8|0.62|3|The name ~ means "black mountain".
MA|Morocco|Rabat|af|447|37|2|The old university of Fez in ~ was started in the year 859.
MZ|Mozambique|Maputo|af|799|31|4|~ has a long coast across the sea from Madagascar.
MM|Myanmar|Naypyidaw|as|677|53|4|Thousands of old temples stand in Bagan, in ~.
NA|Namibia|Windhoek|af|824|2.5|4|~ has one of the oldest deserts in the world, the Namib.
NR|Nauru||oc|0.021|0.012|5|~ is the smallest island country in the world.
NP|Nepal|Kathmandu|as|147|29|2|The flag of ~ is the only country flag that is not a rectangle.
NL|Netherlands|Amsterdam|eu|41.5|17.4|1|About a quarter of ~ lies lower than the sea.
NZ|New Zealand|Wellington|oc|268|5.1|1|~ was the first country where women could vote, in 1893.
NI|Nicaragua|Managua|na|130|6.8|4|The largest lake in Central America is in ~.
NE|Niger|Niamey|af|1267|24|5|~ is named after the river Niger.
NG|Nigeria|Abuja|af|924|208|2|~ has more people than any other country in Africa.
MK|North Macedonia|Skopje|eu|25.7|2.1|3|Lake Ohrid, one of the oldest lakes in Europe, is partly in ~.
NO|Norway|Oslo|eu|385|5.4|1|~ is famous for its fjords, long arms of the sea between high mountains.
OM|Oman|Muscat|as|310|4.5|4|~ is famous for frankincense, a tree resin that smells good when it burns.
PK|Pakistan|Islamabad|as|882|227|2|K2, the second highest mountain, stands on the border of ~ and China.
PW|Palau|Ngerulmud|oc|0.46|0.018|5|In one lake in ~ you can swim with jellyfish that hardly sting.
PS|Palestine||as|6|5|3|Olive trees have been grown in ~ for thousands of years.
PA|Panama|Panama City|na|75.4|4.3|2|The canal through ~ joins the Atlantic and the Pacific.
PG|Papua New Guinea|Port Moresby|oc|463|9.7|4|More than 800 languages are spoken in ~.
PY|Paraguay|Asunción|sa|407|6.6|3|The flag of ~ has a different picture on each side.
PE|Peru|Lima|sa|1285|33|2|Potatoes were first grown in the mountains of ~ and Bolivia.
PH|Philippines|Manila|as|300|112|2|~ has more than 7,000 islands.
PL|Poland|Warsaw|eu|313|38|1|Marie Curie, who won two Nobel Prizes, was born in ~.
PT|Portugal|Lisbon|eu|92.2|10.3|1|About half of all the cork in the world comes from ~.
QA|Qatar|Doha|as|11.6|2.8|2|~ is a small desert country with the sea on three sides.
RO|Romania|Bucharest|eu|238|19.3|2|A castle in ~ is famous because of the story of Dracula.
RU|Russia|Moscow|eu*|17098|146|1|~ has eleven time zones.
RW|Rwanda|Kigali|af|26.3|13|4|Wild mountain gorillas live in ~.
KN|Saint Kitts and Nevis|Basseterre|na|0.26|0.048|5|~ is the smallest country in the Americas.
LC|Saint Lucia|Castries|na|0.62|0.18|5|~ is one of the very few countries named after a woman, Saint Lucy.
VC|Saint Vincent and the Grenadines|Kingstown|na|0.39|0.105|5|~ is one big island with more than 30 small ones.
WS|Samoa|Apia|oc|2.84|0.21|4|~ skipped a whole day in 2011 to change its time zone.
SM|San Marino|San Marino|eu|0.061|0.034|3|~ says it is the oldest republic in the world, from the year 301.
ST|São Tomé and Príncipe|São Tomé|af|0.96|0.22|5|~ is one of the smallest countries in Africa: two islands almost on the equator.
SA|Saudi Arabia|Riyadh|as|2150|36|2|~ has no river that flows all year.
SN|Senegal|Dakar|af|197|16.4|3|~ is the most western country on the mainland of Africa.
RS|Serbia|Belgrade|eu|77.5|6.9|2|~ grows huge amounts of raspberries.
SC|Seychelles|Victoria|af|0.46|0.1|4|The largest seed in the world, the coco de mer, grows in ~.
SL|Sierra Leone|Freetown|af|71.7|8.2|4|Freed slaves founded the capital of ~, and its name still says so.
SG|Singapore|Singapore|as|0.73|5.7|2|~ is a city and a country at the same time.
SK|Slovakia|Bratislava|eu|49|5.5|2|~ and Czechia were one country until the end of 1992.
SI|Slovenia|Ljubljana|eu|20.3|2.1|2|More than half of ~ is forest.
SB|Solomon Islands|Honiara|oc|28.9|0.69|5|~ is a chain of hundreds of islands in the Pacific.
SO|Somalia|Mogadishu|af|638|16.5|3|~ has the longest coast on the mainland of Africa.
ZA|South Africa||af|1221|59|1|~ has three capital cities.
SS|South Sudan|Juba|af|644|10.6|4|~ became a country in 2011.
ES|Spain|Madrid|eu|506|47|1|The painter Pablo Picasso was born in ~.
LK|Sri Lanka||as|65.6|22|3|~ was called Ceylon until 1972.
SD|Sudan|Khartoum|af|1861|44|3|~ has more pyramids than Egypt.
SR|Suriname|Paramaribo|sa|164|0.61|5|~ is the smallest country in South America, and people there speak Dutch.
SE|Sweden|Stockholm|eu|450|10.4|1|Most Nobel Prizes are given out in ~.
CH|Switzerland|Bern|eu|41.3|8.6|1|~ has four national languages.
SY|Syria|Damascus|as|185|21|3|The capital of ~ is one of the oldest cities in the world.
TJ|Tajikistan|Dushanbe|as|143|9.5|5|More than 90 percent of ~ is mountains.
TZ|Tanzania|Dodoma|af|945|62|3|Kilimanjaro, the highest mountain in Africa, is in ~.
TH|Thailand|Bangkok|as|513|71|2|~ was never a colony of a European country.
TG|Togo|Lomé|af|56.8|8.4|5|~ is long and thin: its coast is only about 56 km long.
TO|Tonga|Nuku'alofa|oc|0.75|0.105|5|~ is a kingdom of about 170 islands.
TT|Trinidad and Tobago|Port of Spain|na|5.13|1.5|4|The steel drum was invented in ~.
TN|Tunisia|Tunis|af|164|12|3|The ruins of the old city of Carthage are in ~.
TR|Turkey|Ankara|as*|784|84|1|~ lies on two continents, Europe and Asia.
TM|Turkmenistan|Ashgabat|as|488|6.3|5|A big desert, the Karakum, covers most of ~.
TV|Tuvalu|Funafuti|oc|0.026|0.011|5|~ has only about 11,000 people.
UG|Uganda|Kampala|af|242|44|3|A big part of the largest lake in Africa, Lake Victoria, belongs to ~.
UA|Ukraine|Kyiv|eu|604|44|1|People see blue sky over yellow wheat fields in the flag of ~.
AE|United Arab Emirates|Abu Dhabi|as|83.6|9.3|2|~ is made of seven small states, called emirates.
GB|United Kingdom|London|eu|244|67|1|~ has four parts: England, Scotland, Wales and Northern Ireland.
US|United States|Washington, D.C.|na|9834|335|1|The flag of ~ has 50 stars, one for every state.
UY|Uruguay|Montevideo|sa|176|3.4|3|~ won the first soccer World Cup, in 1930.
UZ|Uzbekistan|Tashkent|as|447|34|4|The old Silk Road cities of Samarkand and Bukhara are in ~.
VU|Vanuatu|Port Vila|oc|12.2|0.31|5|On one island in ~ people jump from high towers with vines tied to their feet.
VA|Vatican City|Vatican City|eu|0.0005|0.0008|2|~ is the smallest country in the world, and it lies inside Rome.
VE|Venezuela|Caracas|sa|916|28.5|2|The highest waterfall in the world, Angel Falls, is in ~.
VN|Vietnam|Hanoi|as|331|97|2|~ is long and thin, with a coast of more than 3,000 km.
YE|Yemen|Sana'a|as|528|32|4|The word mocha comes from the name of a port in ~.
ZM|Zambia|Lusaka|af|753|19|4|Victoria Falls lies on the border of ~ and Zimbabwe.
ZW|Zimbabwe|Harare|af|391|15.7|3|~ is named after an old stone city, Great Zimbabwe.`;

  // Countries we say "the" with, in the middle of a sentence
  const THE = 'AE BS CD CF CG DO GB GM MH MV NL PH SB US VA'.split(' ');
  // Other names that also count when you type the answer
  const ALSO = { US: 'usa,us,america,united states of america,the states', GB: 'uk,great britain,britain', CZ: 'czech republic', NL: 'holland', CI: "cote d'ivoire", CV: 'cabo verde', TL: 'timor-leste', SZ: 'swaziland', MM: 'burma', MK: 'macedonia', CD: 'democratic republic of the congo,congo kinshasa,congo', CG: 'congo,congo brazzaville', TR: 'turkiye', AE: 'uae,emirates', BA: 'bosnia', TT: 'trinidad', RU: 'russian federation', VA: 'vatican', BS: 'bahamas', GM: 'gambia', KR: 'republic of korea', LA: 'lao' };
  const CAPITAL_ALSO = { US: 'washington,washington dc', UA: 'kiev', MX: 'ciudad de mexico', KZ: 'nur-sultan', GT: 'guatemala', KW: 'kuwait', PA: 'panama', MD: 'chisinau,kishinev', IN: 'delhi', VA: 'vatican' };
  // Flags that look (almost) the same never stand next to each other
  const TWINS = ['ID MC PL SG', 'TD RO MD AD', 'NL LU PY HR', 'IE CI IN NE', 'ML GN SN CM', 'AU NZ', 'SI SK RU', 'CO EC VE', 'HN NI SV GT AR', 'EG IQ SY YE SD', 'QA BH', 'NO IS', 'GH ET BO', 'JO PS KW AE', 'HU BG TJ IT', 'SE FI', 'CU PR', 'MY US LR', 'PW BD JP'];
  const NO_FLAG = ['AF'];   // more than one flag is in use
  // Borders far away from the main part of a country, or argued about: never right, and never used as a wrong answer
  const MAYBE = 'FR-BR FR-SR FR-NL ES-GB CY-GB RS-AL MA-MR MA-ES CA-DK EG-PS IL-PS JO-PS DZ-MR ZM-BW ZW-NA IL-SY IL-LB AM-TR MA-DZ LK-IN'.split(' ');
  // Who has a border with whom (read from the map itself, checked with a second source)
  const BORDERS = 'AF:CNIRPKTJTMUZ AL:GRMEMK DZ:LYMLNETN AD:ESFR AO:CDCGNAZM AR:BOBRCLPYUY AM:AZGEIR AT:CHCZDEHUITLISISK AZ:AMGEIRRUTR BD:INMM BY:LTLVPLRUUA BE:DEFRLUNL BZ:GTMX BJ:BFNENGTG BT:CNIN BO:ARBRCLPEPY BA:HRMERS BW:NAZAZW BR:ARBOCOGYPEPYSRUYVE BN:MY BG:GRMKRORSTR BF:BJCIGHMLNETG BI:CDRWTZ KH:LATHVN CM:CFCGGAGQNGTD CA:US CF:CDCGCMSDSSTD TD:CFCMLYNENGSD CL:ARBOPE CN:AFBTINKGKPKZLAMMMNNPPKRUTJVN CO:BRECPAPEVE CG:AOCDCFCMGA CD:AOBICFCGRWSSTZUGZM CR:NIPA CI:BFGHGNLRML HR:BAHUMERSSI CZ:ATDEPLSK DK:DE DJ:ERETSO DO:HT TL:ID EC:COPE EG:ILLYSD SV:GTHN GQ:CMGA ER:DJETSD EE:LVRU SZ:MZZA ET:DJERKESDSOSS FI:NORUSE FR:ADBECHDEESITLUMC GA:CGCMGQ GM:SN GE:AMAZRUTR DE:ATBECHCZDKFRLUNLPL GH:BFCITG GR:ALBGMKTR GT:BZHNMXSV GN:CIGWLRMLSLSN GW:GNSN GY:BRSRVE HT:DO HN:GTNISV HU:ATHRRORSSISKUA IN:BDBTCNMMNPPK ID:MYPGTL IR:AFAMAZIQPKTMTR IQ:IRJOKWSASYTR IE:GB IL:EGJO IT:ATCHFRSISMVA JO:ILIQSASY KZ:CNKGRUTMUZ KE:ETSOSSTZUG KP:CNKRRU KR:KP KW:IQSA KG:CNKZTJUZ LA:CNKHMMTHVN LV:BYEELTRU LB:SY LS:ZA LR:CIGNSL LY:DZEGNESDTDTN LI:ATCH LT:BYLVPLRU LU:BEDEFR MW:MZTZZM MY:BNIDTH ML:BFCIDZGNMRNESN MR:MLSN MX:BZGTUS MD:ROUA MC:FR MN:CNRU ME:ALBAHRRS MZ:MWSZTZZAZMZW MM:BDCNINLATH NA:AOBWZAZM NP:CNIN NL:BEDE NI:CRHN NE:BFBJDZLYMLNGTD NG:BJCMNETD MK:ALBGGRRS NO:FIRUSE OM:AESAYE PK:AFCNINIR PA:COCR PG:ID PY:ARBOBR PE:BOBRCLCOEC PL:BYCZDELTRUSKUA PT:ES QA:SA RO:BGHUMDRSUA RU:AZBYCNEEFIGEKPKZLTLVMNNOPLUA RW:BICDTZUG SM:IT SA:AEIQJOKWOMQAYE SN:GMGNGWMLMR RS:BABGHRHUMEMKRO SL:GNLR SK:ATCZHUPLUA SI:ATHRHUIT SO:DJETKE ZA:BWLSMZNASZZW SS:CDCFETKESDUG ES:ADFRPT SD:CFEGERETLYSSTD SR:BRGY SE:FINO CH:ATDEFRITLI SY:IQJOLBTR TJ:AFCNKGUZ TZ:BICDKEMWMZRWUGZM TH:KHLAMMMY TG:BFBJGH TN:DZLY TR:AZBGGEGRIQIRSY TM:AFIRKZUZ UG:CDKERWSSTZ UA:BYHUMDPLRORUSK AE:OMSA GB:IE US:CAMX UY:ARBR UZ:AFKGKZTJTM VA:IT VE:BRCOGY VN:CNKHLA YE:OMSA ZM:AOCDMWMZNATZZW ZW:BWMZZAZM';
  // Big cities that many people think are the capital
  const TRAPS = { AU: 'Sydney,Melbourne', TR: 'Istanbul', BR: 'Rio de Janeiro,São Paulo', CA: 'Toronto,Montreal', NZ: 'Auckland', CH: 'Zurich,Geneva', MA: 'Casablanca,Marrakesh', NG: 'Lagos', PK: 'Karachi,Lahore', VN: 'Ho Chi Minh City', US: 'New York City,Los Angeles', IN: 'Mumbai,Kolkata', CN: 'Shanghai', KZ: 'Almaty', MM: 'Yangon', ES: 'Barcelona', DE: 'Munich,Hamburg', IT: 'Milan,Venice', EC: 'Guayaquil', AE: 'Dubai', SA: 'Mecca,Jeddah', PL: 'Krakow', RU: 'Saint Petersburg', JP: 'Osaka,Kyoto', KR: 'Busan', PT: 'Porto', GB: 'Manchester,Edinburgh', FR: 'Lyon,Marseille', EG: 'Alexandria,Luxor', GR: 'Thessaloniki', SE: 'Gothenburg', NO: 'Bergen', BE: 'Antwerp,Bruges', AT: 'Salzburg', NL: 'Rotterdam', SY: 'Aleppo', BZ: 'Belize City', KE: 'Mombasa', CO: 'Medellín', CM: 'Douala', PH: 'Cebu City' };

  // ✏️ EDIT: state of the USA|capital|how well known|a big city that is not the capital
  const STATES = `Alabama|Montgomery|3|Birmingham
Alaska|Juneau|2|Anchorage
Arizona|Phoenix|2|Tucson
Arkansas|Little Rock|3|
California|Sacramento|2|Los Angeles
Colorado|Denver|2|
Connecticut|Hartford|4|
Delaware|Dover|4|Wilmington
Florida|Tallahassee|2|Miami
Georgia|Atlanta|2|Savannah
Hawaii|Honolulu|1|
Idaho|Boise|3|
Illinois|Springfield|3|Chicago
Indiana|Indianapolis|3|
Iowa|Des Moines|4|
Kansas|Topeka|4|Wichita
Kentucky|Frankfort|4|Louisville
Louisiana|Baton Rouge|3|New Orleans
Maine|Augusta|4|Portland
Maryland|Annapolis|4|Baltimore
Massachusetts|Boston|2|
Michigan|Lansing|4|Detroit
Minnesota|Saint Paul|3|Minneapolis
Mississippi|Jackson|4|
Missouri|Jefferson City|4|Saint Louis
Montana|Helena|4|Billings
Nebraska|Lincoln|4|Omaha
Nevada|Carson City|3|Las Vegas
New Hampshire|Concord|5|Manchester
New Jersey|Trenton|4|Newark
New Mexico|Santa Fe|3|Albuquerque
New York|Albany|2|New York City
North Carolina|Raleigh|4|Charlotte
North Dakota|Bismarck|4|Fargo
Ohio|Columbus|3|Cleveland
Oklahoma|Oklahoma City|2|Tulsa
Oregon|Salem|4|Portland
Pennsylvania|Harrisburg|4|Philadelphia
Rhode Island|Providence|4|
South Carolina|Columbia|4|Charleston
South Dakota|Pierre|5|Sioux Falls
Tennessee|Nashville|3|Memphis
Texas|Austin|2|Houston
Utah|Salt Lake City|2|
Vermont|Montpelier|5|Burlington
Virginia|Richmond|4|Virginia Beach
Washington|Olympia|3|Seattle
West Virginia|Charleston|5|
Wisconsin|Madison|4|Milwaukee
Wyoming|Cheyenne|4|`;
  const api = { COUNTRIES, THE, ALSO, CAPITAL_ALSO, TWINS, NO_FLAG, MAYBE, BORDERS, TRAPS, STATES };
  if (typeof module !== 'undefined') module.exports = api; else root.QWorld = api;
})(this);
