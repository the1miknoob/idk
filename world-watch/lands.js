// World Watch: facts about every country. Written by hand and checked against the map by a script.
// One line is one country: code|name|capital|continent (* = lies on two)|area in 1000 km²|people in millions, about 2020|how well known (1 = everybody, 5 = experts)|
// capital's place|time zone of the capital|languages many people speak|money|name in the map file (empty = the same, - = too small to be on it)|neighbors|a fact (~ = the name)
(function (root) {
  'use strict';
  const TABLE = `AF|Afghanistan|Kabul|as|652|39|3|34.53,69.17|Asia/Kabul|Dari, Pashto|afghani||UZ TM TJ PK IR CN|The Hindu Kush mountains cover much of ~.
AL|Albania|Tirana|eu|28.7|2.9|3|41.33,19.82|Europe/Tirane|Albanian|lek||ME MK GR|~ has beaches on two seas, the Adriatic and the Ionian.
DZ|Algeria|Algiers|af|2382|43|3|36.75,3.06|Africa/Algiers|Arabic, Tamazight|dinar||TN NE MA MR ML LY|~ is the largest country in Africa, and most of it is the Sahara desert.
AD|Andorra|Andorra la Vella|eu|0.47|0.078|3|42.51,1.52|Europe/Andorra|Catalan|euro|-|ES FR|~ is a tiny country in the Pyrenees, between France and Spain.
AO|Angola|Luanda|af|1247|33|4|-8.84,13.23|Africa/Luanda|Portuguese, Umbundu|kwanza||ZM NA CD CG|~ was once a colony of Portugal, and many people there speak Portuguese.
AG|Antigua and Barbuda|Saint John's|na|0.44|0.093|5|17.12,-61.85|America/Antigua|English|East Caribbean dollar|-||People say ~ has 365 beaches, one for every day of the year.
AR|Argentina|Buenos Aires|sa|2780|45|1|-34.60,-58.38|America/Argentina/Buenos_Aires|Spanish|peso||UY PY CL BR BO|The tango comes from ~ and its neighbor Uruguay.
AM|Armenia|Yerevan|as*|29.7|2.8|4|40.18,44.51|Asia/Yerevan|Armenian|dram||TR IR GE AZ|~ was the first country to make Christianity its state religion, around the year 301.
AU|Australia|Canberra|oc|7692|25.7|1|-35.28,149.13|Australia/Sydney|English|Australian dollar|||More kangaroos than people live in ~.
AT|Austria|Vienna|eu|83.9|8.9|2|48.21,16.37|Europe/Vienna|German|euro||CH SK SI LI IT HU DE CZ|Mozart was born in Salzburg, which is in ~ today.
AZ|Azerbaijan|Baku|as*|86.6|10.3|4|40.41,49.87|Asia/Baku|Azerbaijani|manat||TR RU IR GE AM|~ is called the land of fire, because natural gas burns right out of the ground there.
BS|The Bahamas|Nassau|na|13.9|0.41|3|25.05,-77.35|America/Nassau|English|Bahamian dollar|||~ has about 700 islands, and pigs that swim live on one of them.
BH|Bahrain|Manama|as|0.78|1.5|4|26.23,50.59|Asia/Bahrain|Arabic|dinar|-||~ is an island country, joined to Saudi Arabia by a long bridge.
BD|Bangladesh|Dhaka|as|148|167|3|23.81,90.41|Asia/Dhaka|Bengali|taka||IN MM|A part of the largest mangrove forest in the world is in ~.
BB|Barbados|Bridgetown|na|0.43|0.28|4|13.10,-59.62|America/Barbados|English|Barbados dollar|-||~ is the most eastern island of the Caribbean.
BY|Belarus|Minsk|eu|208|9.6|3|53.90,27.57|Europe/Minsk|Belarusian, Russian|ruble||UA RU PL LT LV|Wild bison live in the old forests of ~.
BE|Belgium|Brussels|eu|30.5|11.5|1|50.85,4.35|Europe/Brussels|Dutch, French, German|euro||NL LU DE FR|~ is famous for waffles, chocolate and fries.
BZ|Belize|Belmopan|na|23|0.4|4|17.25,-88.76|America/Belize|English, Spanish|Belize dollar||MX GT|One of the longest coral reefs in the world lies off the coast of ~.
BJ|Benin|Porto-Novo|af|115|12.6|5|6.50,2.63|Africa/Porto-Novo|French, Fon, Yoruba|CFA franc||TG NG NE BF|The old kingdom of Dahomey was in what is now ~.
BT|Bhutan|Thimphu|as|38.4|0.77|4|27.47,89.64|Asia/Thimphu|Dzongkha|ngultrum||IN CN|~ measures how happy its people are, not only how much money they make.
BO|Bolivia||sa|1099|12|3|-19.04,-65.26|America/La_Paz|Spanish, Quechua, Aymara|boliviano||PE PY CL BR AR|The largest salt flat in the world is in ~.
BA|Bosnia and Herzegovina|Sarajevo|eu|51.2|3.3|3|43.86,18.41|Europe/Sarajevo|Bosnian, Croatian, Serbian|convertible mark|Bosnia and Herz.|RS ME HR|The old bridge of Mostar is a famous sight in ~.
BW|Botswana|Gaborone|af|582|2.5|4|-24.65,25.91|Africa/Gaborone|Tswana, English|pula||ZW ZA NA|More elephants live in ~ than in any other country.
BR|Brazil|Brasília|sa|8515|213|1|-15.79,-47.88|America/Sao_Paulo|Portuguese|real||VE UY SR PE PY GY FR CO AR BO|~ covers almost half of South America.
BN|Brunei|Bandar Seri Begawan|as|5.8|0.44|5|4.90,114.94|Asia/Brunei|Malay|Brunei dollar||MY|~ is a small, rich country on the island of Borneo.
BG|Bulgaria|Sofia|eu|111|6.9|2|42.70,23.32|Europe/Sofia|Bulgarian|euro||TR RS RO MK GR|~ grows fields full of roses to make rose oil.
BF|Burkina Faso|Ouagadougou|af|274|21.5|5|12.37,-1.52|Africa/Ouagadougou|Mooré, Dyula, French|CFA franc||TG NE ML GH CI BJ|The name ~ means "land of honest people".
BI|Burundi|Gitega|af|27.8|12|5|-3.43,29.93|Africa/Bujumbura|Kirundi, French|franc||TZ RW CD|~ is a small country on Lake Tanganyika, in the middle of Africa.
KH|Cambodia|Phnom Penh|as|181|16.4|3|11.56,104.92|Asia/Phnom_Penh|Khmer|riel||VN TH LA|The flag of ~ shows the famous temple Angkor Wat.
CM|Cameroon|Yaoundé|af|475|26.5|3|3.87,11.52|Africa/Douala|French, English|CFA franc||NG GA GQ CG TD CF|~ has rainforest, dry land and a high volcano, so people call it "Africa in miniature".
CA|Canada|Ottawa|na|9985|38|1|45.42,-75.70|America/Toronto|English, French|Canadian dollar||US|~ has more lakes than any other country.
CV|Cape Verde|Praia|af|4.03|0.58|4|14.93,-23.51|Atlantic/Cape_Verde|Portuguese, Cape Verdean Creole|escudo|-||~ is a group of volcanic islands in the Atlantic.
CF|Central African Republic|Bangui|af|623|5.3|5|4.39,18.56|Africa/Bangui|Sango, French|CFA franc|Central African Rep.|SS SD CD CG TD CM|~ lies right in the middle of Africa, just as its name says.
TD|Chad|N'Djamena|af|1284|16.6|4|12.13,15.06|Africa/Ndjamena|Arabic, French|CFA franc||SD NG NE LY CF CM|~ is named after a big lake, Lake Chad.
CL|Chile|Santiago|sa|756|19.3|2|-33.45,-70.67|America/Santiago|Spanish|peso||PE BO AR|~ is over 4,000 km long, but on average only about 180 km wide.
CN|China|Beijing|as|9600|1425|1|39.90,116.40|Asia/Shanghai|Mandarin and other Chinese languages|yuan||VN TJ RU PK KP NP MN LA KG KZ IN MM BT AF|With all its parts, the Great Wall of ~ is over 20,000 km long.
CO|Colombia|Bogotá|sa|1142|51|2|4.71,-74.07|America/Bogota|Spanish|peso||VE PE PA EC BR|~ is the only country in South America with a coast on the Pacific and on the Caribbean Sea.
KM|Comoros|Moroni|af|1.86|0.81|5|-11.70,43.26|Indian/Comoro|Comorian, Arabic, French|franc|-||~ is a group of volcanic islands between Africa and Madagascar.
CG|Republic of the Congo|Brazzaville|af|342|5.7|4|-4.26,15.28|Africa/Brazzaville|French, Lingala, Kituba|CFA franc|Congo|GA CD CM CF AO|The Congo, one of the deepest rivers in the world, gave ~ its name.
CD|DR Congo|Kinshasa|af|2345|93|3|-4.32,15.31|Africa/Kinshasa|French, Lingala, Swahili|franc|Dem. Rep. Congo|ZM UG TZ SS RW AO CG CF BI|A huge part of the second largest rainforest in the world is in ~.
CR|Costa Rica|San José|na|51.1|5.1|3|9.93,-84.08|America/Costa_Rica|Spanish|colón||PA NI|~ gave up its army in 1948.
CI|Ivory Coast|Yamoussoukro|af|322|27|3|6.83,-5.28|Africa/Abidjan|French, Dyula|CFA franc|Côte d'Ivoire|ML LR GN GH BF|~ grows more cocoa than any other country.
HR|Croatia|Zagreb|eu|56.6|4|2|45.81,15.98|Europe/Zagreb|Croatian|euro||SI RS ME HU BA|~ has more than 1,000 islands.
CU|Cuba|Havana|na|110|11.3|2|23.11,-82.37|America/Havana|Spanish|peso|||~ is the largest island in the Caribbean.
CY|Cyprus|Nicosia|as*|9.25|1.2|3|35.17,33.37|Asia/Nicosia|Greek, Turkish|euro|||~ has a map of itself on its flag.
CZ|Czechia|Prague|eu|78.9|10.6|2|50.08,14.44|Europe/Prague|Czech|koruna||SK PL DE AT|The word "robot" was first used in a Czech play in 1920.
DK|Denmark|Copenhagen|eu|43.1|5.8|1|55.68,12.57|Europe/Copenhagen|Danish|krone||DE|The flag of ~ is one of the oldest flags in the world that is still used.
DJ|Djibouti|Djibouti|af|23.2|1.1|5|11.59,43.15|Africa/Djibouti|Somali, Afar, French, Arabic|franc||SO ET ER|A lake in ~ is the lowest point of Africa.
DM|Dominica|Roseau|na|0.75|0.072|5|15.30,-61.39|America/Dominica|English, Creole|East Caribbean dollar|-||~ has a lake that boils, because hot gas from a volcano comes up below it.
DO|Dominican Republic|Santo Domingo|na|48.7|11|3|18.49,-69.93|America/Santo_Domingo|Spanish|peso|Dominican Rep.|HT|~ shares its island with Haiti.
TL|East Timor|Dili|as*|14.9|1.3|5|-8.56,125.56|Asia/Dili|Tetum, Portuguese|US dollar|Timor-Leste|ID|~ became independent in 2002.
EC|Ecuador|Quito|sa|276|17.6|2|-0.18,-78.47|America/Guayaquil|Spanish, Kichwa|US dollar||PE CO|~ is named after the equator, which runs right through it.
EG|Egypt|Cairo|af*|1002|107|1|30.04,31.24|Africa/Cairo|Arabic|pound||SD LY IL PS|The Great Pyramid in ~ is about 4,500 years old.
SV|El Salvador|San Salvador|na|21|6.3|4|13.69,-89.22|America/El_Salvador|Spanish|US dollar||HN GT|~ is the smallest country on the mainland of Central America.
GQ|Equatorial Guinea||af|28.1|1.6|5|3.75,8.78|Africa/Malabo|Spanish, Fang, French|CFA franc|Eq. Guinea|GA CM|~ is a country in Africa where Spanish is an official language.
ER|Eritrea|Asmara|af|118|3.6|5|15.32,38.93|Africa/Asmara|Tigrinya, Arabic|nakfa||SD ET DJ|~ has a long coast on the Red Sea.
EE|Estonia|Tallinn|eu|45.3|1.3|2|59.44,24.75|Europe/Tallinn|Estonian|euro||RU LV|In ~ people have voted on the internet since 2005.
SZ|Eswatini|Mbabane|af|17.4|1.2|5|-26.31,31.14|Africa/Mbabane|Swazi, English|lilangeni||MZ ZA|~ was called Swaziland until 2018, and a king rules it.
ET|Ethiopia|Addis Ababa|af|1104|117|3|9.03,38.74|Africa/Addis_Ababa|Amharic, Oromo, Somali, Tigrinya|birr||SS SD SO KE ER DJ|The coffee plant comes from ~.
FJ|Fiji|Suva|oc|18.3|0.92|3|-18.14,178.44|Pacific/Fiji|Fijian, English, Fiji Hindi|Fijian dollar|||~ has more than 300 islands.
FI|Finland|Helsinki|eu|338|5.5|1|60.17,24.94|Europe/Helsinki|Finnish, Swedish|euro||SE RU NO|~ has about 188,000 lakes.
FR|France|Paris|eu|644|66|1|48.86,2.35|Europe/Paris|French|euro||CH SR ES MC LU IT DE AD BE BR|The national holiday of ~ is on July 14.
GA|Gabon|Libreville|af|268|2.3|5|0.39,9.45|Africa/Libreville|French, Fang|CFA franc||CG GQ CM|Rainforest covers most of ~.
GM|The Gambia|Banjul|af|11.3|2.6|5|13.45,-16.58|Africa/Banjul|English, Mandinka|dalasi||SN|~ is the smallest country on the mainland of Africa.
GE|Georgia|Tbilisi|as*|69.7|3.8|3|41.72,44.79|Asia/Tbilisi|Georgian|lari||TR RU AZ AM|People in ~ have made wine for about 8,000 years.
DE|Germany|Berlin|eu|358|83|1|52.52,13.40|Europe/Berlin|German|euro||CH PL NL LU FR BE DK CZ AT|~ was split into two countries from 1949 to 1990.
GH|Ghana|Accra|af|239|32|2|5.60,-0.19|Africa/Accra|English, Akan|cedi||TG CI BF|~ used to be called the Gold Coast.
GR|Greece|Athens|eu|132|10.6|1|37.98,23.73|Europe/Athens|Greek|euro||TR MK AL BG|The ancient Olympic Games were held in ~.
GD|Grenada|Saint George's|na|0.34|0.12|5|12.05,-61.75|America/Grenada|English|East Caribbean dollar|-||~ is called the spice island, because so much nutmeg grows there.
GT|Guatemala|Guatemala City|na|109|17|3|14.63,-90.51|America/Guatemala|Spanish, Mayan languages|quetzal||MX HN BZ SV|Old Maya pyramids stand in the jungle of ~.
GN|Guinea|Conakry|af|246|13|5|9.54,-13.68|Africa/Conakry|French, Fula, Maninka|franc||SL SN ML LR GW CI|The river Niger starts in the mountains of ~.
GW|Guinea-Bissau|Bissau|af|36.1|2|5|11.86,-15.60|Africa/Bissau|Portuguese, Kriol|CFA franc||SN GN|~ has dozens of islands off its coast, and saltwater hippos live there.
GY|Guyana|Georgetown|sa|215|0.8|4|6.80,-58.16|America/Guyana|English, Guyanese Creole|Guyanese dollar||VE SR BR|~ is the only country in South America with English as its official language.
HT|Haiti|Port-au-Prince|na|27.8|11.3|3|18.54,-72.34|America/Port-au-Prince|Haitian Creole, French|gourde||DO|~ became free in 1804, after enslaved people rose up and won.
HN|Honduras|Tegucigalpa|na|112|10|4|14.07,-87.19|America/Tegucigalpa|Spanish|lempira||NI SV GT|The old Maya city of Copán is in ~.
HU|Hungary|Budapest|eu|93|9.7|2|47.50,19.04|Europe/Budapest|Hungarian|forint||UA SK SI RS RO HR AT|The famous puzzle cube with six colors was invented in ~ in 1974.
IS|Iceland|Reykjavik|eu|103|0.37|1|64.15,-21.94|Atlantic/Reykjavik|Icelandic|króna|||~ has volcanoes, glaciers and hot springs.
IN|India|New Delhi|as|3287|1396|1|28.61,77.21|Asia/Kolkata|Hindi, English, Bengali, Tamil and many more|rupee||PK NP CN BT MM BD|The game of chess most likely started in ~.
ID|Indonesia||as|1905|272|2|-6.21,106.85|Asia/Jakarta|Indonesian, Javanese|rupiah||TL PG MY|~ has more than 17,000 islands.
IR|Iran|Tehran|as|1648|87|2|35.69,51.39|Asia/Tehran|Persian|rial||TM TR PK IQ AF AZ AM|Other countries called ~ Persia until 1935.
IQ|Iraq|Baghdad|as|438|43|2|33.31,44.37|Asia/Baghdad|Arabic, Kurdish|dinar||TR SY SA KW JO IR|One of the first kinds of writing was invented in what is now ~.
IE|Ireland|Dublin|eu|70.3|5|1|53.35,-6.26|Europe/Dublin|English, Irish|euro||GB|There are no wild snakes in ~.
IL|Israel||as|22|9|2|31.78,35.22|Asia/Jerusalem|Hebrew, Arabic|shekel||SY LB JO PS EG|At the edge of ~ lies the Dead Sea, which is so salty that you float in it.
IT|Italy|Rome|eu|301|59.5|1|41.90,12.50|Europe/Rome|Italian|euro||VA CH SI SM AT FR|~ is shaped like a boot.
JM|Jamaica|Kingston|na|11|2.8|2|17.97,-76.79|America/Jamaica|English, Jamaican Patois|Jamaican dollar|||Reggae music comes from ~.
JP|Japan|Tokyo|as|378|125|1|35.68,139.69|Asia/Tokyo|Japanese|yen|||~ has thousands of islands, but most people live on the four biggest ones.
JO|Jordan|Amman|as|89.3|10.9|3|31.95,35.93|Asia/Amman|Arabic|dinar||SY SA IQ IL PS|The pink stone city of Petra is in ~.
KZ|Kazakhstan|Astana|as*|2725|19|3|51.17,71.43|Asia/Almaty|Kazakh, Russian|tenge||UZ TM RU KG CN|~ is the largest country without a coast on an ocean.
KE|Kenya|Nairobi|af|580|52|2|-1.29,36.82|Africa/Nairobi|Swahili, English|shilling||UG TZ SS SO ET|Some of the best long-distance runners in the world come from ~.
KI|Kiribati|Tarawa|oc|0.81|0.13|5|1.33,172.98|Pacific/Tarawa|Gilbertese, English|Australian dollar|-||~ lies north and south of the equator, and in the east and the west of the world.
KP|North Korea|Pyongyang|as|121|26|2|39.02,125.75|Asia/Pyongyang|Korean|won||KR RU CN|~ and South Korea have been two countries since 1948.
KR|South Korea|Seoul|as|100|52|1|37.57,126.98|Asia/Seoul|Korean|won||KP|The martial art taekwondo comes from ~.
KW|Kuwait|Kuwait City|as|17.8|4.4|3|29.38,47.98|Asia/Kuwait|Arabic|dinar||SA IQ|~ is a small desert country between Iraq and Saudi Arabia.
KG|Kyrgyzstan|Bishkek|as|200|6.5|4|42.87,74.59|Asia/Bishkek|Kyrgyz, Russian|som||UZ TJ KZ CN|Most of ~ is high mountains.
LA|Laos|Vientiane|as|237|7.3|4|17.98,102.63|Asia/Vientiane|Lao|kip||VN TH KH MM CN|~ is the only country in Southeast Asia without a coast.
LV|Latvia|Riga|eu|64.6|1.9|2|56.95,24.11|Europe/Riga|Latvian|euro||RU LT EE BY|About half of ~ is covered by forest.
LB|Lebanon|Beirut|as|10.5|5.7|3|33.89,35.50|Asia/Beirut|Arabic, French|pound||SY IL|The tree on the flag of ~ is a cedar.
LS|Lesotho|Maseru|af|30.4|2.3|4|-29.31,27.48|Africa/Maseru|Sesotho, English|loti||ZA|~ lies completely inside South Africa.
LR|Liberia|Monrovia|af|111|5.1|4|6.30,-10.80|Africa/Monrovia|English|Liberian dollar||SL GN CI|Free Black people from the USA founded ~ in the 1800s.
LY|Libya|Tripoli|af|1760|6.7|3|32.89,13.19|Africa/Tripoli|Arabic|dinar||TN SD NE EG TD DZ|Almost all of ~ is desert.
LI|Liechtenstein|Vaduz|eu|0.16|0.038|3|47.14,9.52|Europe/Vaduz|German|Swiss franc|-|CH AT|From ~ you have to cross at least two borders to get to the sea.
LT|Lithuania|Vilnius|eu|65.3|2.8|2|54.69,25.28|Europe/Vilnius|Lithuanian|euro||RU PL LV BY|Basketball is the favorite sport of many people in ~.
LU|Luxembourg|Luxembourg|eu|2.59|0.63|2|49.61,6.13|Europe/Luxembourg|Luxembourgish, French, German|euro||DE FR BE|~ is one of the smallest and richest countries in Europe.
MG|Madagascar|Antananarivo|af|587|28|2|-18.88,47.51|Indian/Antananarivo|Malagasy, French|ariary|||Lemurs come from ~, and wild ones live almost nowhere else.
MW|Malawi|Lilongwe|af|118|19|5|-13.96,33.77|Africa/Blantyre|Chichewa, English|kwacha||ZM TZ MZ|The big lake in ~ has more kinds of fish than any other lake.
MY|Malaysia|Kuala Lumpur|as|330|33|2|3.14,101.69|Asia/Kuala_Lumpur|Malay, English, Chinese, Tamil|ringgit||TH ID BN|~ has two big parts, with the sea between them.
MV|Maldives|Malé|as|0.3|0.51|3|4.18,73.51|Indian/Maldives|Dhivehi|rufiyaa|-||~ is the flattest country: most of it is less than 2 meters above the sea.
ML|Mali|Bamako|af|1240|21|4|12.64,-8.00|Africa/Bamako|Bambara, French|CFA franc||SN NE MR DZ BF CI GN|The old city of Timbuktu is in ~.
MT|Malta|Valletta|eu|0.32|0.52|2|35.90,14.51|Europe/Malta|Maltese, English|euro|-||Some temples in ~ are older than the pyramids.
MH|Marshall Islands|Majuro|oc|0.18|0.043|5|7.10,171.38|Pacific/Majuro|Marshallese, English|US dollar|-||~ is made of low coral islands in the Pacific.
MR|Mauritania|Nouakchott|af|1031|4.5|5|18.08,-15.98|Africa/Nouakchott|Arabic, Pulaar|ouguiya||SN DZ ML|One of the longest trains in the world carries iron through the desert of ~.
MU|Mauritius|Port Louis|af|2.04|1.27|4|-20.16,57.50|Indian/Mauritius|Mauritian Creole, English, French|rupee|-||The dodo, a bird that died out, lived only in ~.
MX|Mexico|Mexico City|na|1964|126|1|19.43,-99.13|America/Mexico_City|Spanish, Nahuatl|peso||US BZ GT|Corn was first grown in what is now ~, about 9,000 years ago.
FM|Micronesia|Palikir|oc|0.7|0.112|5|6.92,158.16|Pacific/Pohnpei|English, Chuukese|US dollar|-||~ has about 600 islands, spread over a huge piece of the Pacific.
MD|Moldova|Chișinău|eu|33.8|3.1|3|47.01,28.86|Europe/Chisinau|Romanian, Russian|leu||UA RO|~ has one of the largest wine cellars in the world.
MC|Monaco|Monaco|eu|0.002|0.037|2|43.73,7.42|Europe/Monaco|French|euro|-|FR|~ is smaller than Central Park in New York.
MN|Mongolia|Ulaanbaatar|as|1564|3.3|3|47.89,106.91|Asia/Ulaanbaatar|Mongolian|tögrög||RU CN|There are at least as many horses as people in ~.
ME|Montenegro|Podgorica|eu|13.8|0.62|3|42.43,19.26|Europe/Podgorica|Montenegrin, Serbian|euro||RS AL HR BA|The name ~ means "black mountain".
MA|Morocco|Rabat|af|447|37|2|34.02,-6.84|Africa/Casablanca|Arabic, Tamazight|dirham||DZ|The old university of Fez in ~ was started in the year 859.
MZ|Mozambique|Maputo|af|799|31|4|-25.97,32.58|Africa/Maputo|Portuguese, Makhuwa|metical||ZW ZM TZ SZ ZA MW|~ has a long coast across the sea from Madagascar.
MM|Myanmar|Naypyidaw|as|677|53|4|19.76,96.08|Asia/Yangon|Burmese|kyat||TH LA IN CN BD|Thousands of old temples stand in Bagan, in ~.
NA|Namibia|Windhoek|af|824|2.5|4|-22.56,17.08|Africa/Windhoek|English, Oshiwambo, Afrikaans|Namibian dollar||ZM ZA BW AO|~ has one of the oldest deserts in the world, the Namib.
NR|Nauru||oc|0.021|0.012|5|-0.55,166.92|Pacific/Nauru|Nauruan, English|Australian dollar|-||~ is the smallest island country in the world.
NP|Nepal|Kathmandu|as|147|29|2|27.72,85.32|Asia/Kathmandu|Nepali|rupee||IN CN|The flag of ~ is the only country flag that is not a rectangle.
NL|Netherlands|Amsterdam|eu|41.5|17.4|1|52.37,4.90|Europe/Amsterdam|Dutch|euro||BE DE|About a quarter of ~ lies lower than the sea.
NZ|New Zealand|Wellington|oc|268|5.1|1|-41.29,174.78|Pacific/Auckland|English, Māori|New Zealand dollar|||~ was the first country where women could vote, in 1893.
NI|Nicaragua|Managua|na|130|6.8|4|12.11,-86.24|America/Managua|Spanish|córdoba||CR HN|The largest lake in Central America is in ~.
NE|Niger|Niamey|af|1267|24|5|13.51,2.13|Africa/Niamey|Hausa, French|CFA franc||NG BJ BF ML DZ LY TD|~ is named after the river Niger.
NG|Nigeria|Abuja|af|924|208|2|9.08,7.40|Africa/Lagos|English, Hausa, Yoruba, Igbo|naira||TD CM BJ NE|~ has more people than any other country in Africa.
MK|North Macedonia|Skopje|eu|25.7|2.1|3|42.00,21.43|Europe/Skopje|Macedonian, Albanian|denar|Macedonia|RS BG GR AL|Lake Ohrid, one of the oldest lakes in Europe, is partly in ~.
NO|Norway|Oslo|eu|385|5.4|1|59.91,10.75|Europe/Oslo|Norwegian|krone||SE RU FI|~ is famous for its fjords, long arms of the sea between high mountains.
OM|Oman|Muscat|as|310|4.5|4|23.59,58.41|Asia/Muscat|Arabic|rial||YE AE SA|~ is famous for frankincense, a tree resin that smells good when it burns.
PK|Pakistan|Islamabad|as|882|227|2|33.68,73.05|Asia/Karachi|Urdu, English, Punjabi|rupee||IN IR AF CN|K2, the second highest mountain, stands on the border of ~ and China.
PW|Palau|Ngerulmud|oc|0.46|0.018|5|7.50,134.62|Pacific/Palau|Palauan, English|US dollar|-||In one lake in ~ you can swim with jellyfish that hardly sting.
PS|Palestine||as|6|5|3|31.90,35.20|Asia/Hebron|Arabic|shekel||JO IL EG|Olive trees have been grown in ~ for thousands of years.
PA|Panama|Panama City|na|75.4|4.3|2|8.98,-79.52|America/Panama|Spanish|balboa and US dollar||CO CR|The canal through ~ joins the Atlantic and the Pacific.
PG|Papua New Guinea|Port Moresby|oc|463|9.7|4|-9.44,147.18|Pacific/Port_Moresby|Tok Pisin, English and about 800 more|kina||ID|More than 800 languages are spoken in ~.
PY|Paraguay|Asunción|sa|407|6.6|3|-25.26,-57.58|America/Asuncion|Guaraní, Spanish|guaraní||BR AR BO|The flag of ~ has a different picture on each side.
PE|Peru|Lima|sa|1285|33|2|-12.05,-77.04|America/Lima|Spanish, Quechua|sol||BR BO CL EC CO|Potatoes were first grown in the mountains of ~ and Bolivia.
PH|Philippines|Manila|as|300|112|2|14.60,120.98|Asia/Manila|Filipino, English|peso|||~ has more than 7,000 islands.
PL|Poland|Warsaw|eu|313|38|1|52.23,21.01|Europe/Warsaw|Polish|złoty||UA SK RU CZ DE LT BY|Marie Curie, who won two Nobel Prizes, was born in ~.
PT|Portugal|Lisbon|eu|92.2|10.3|1|38.72,-9.14|Europe/Lisbon|Portuguese|euro||ES|About half of all the cork in the world comes from ~.
QA|Qatar|Doha|as|11.6|2.8|2|25.29,51.53|Asia/Qatar|Arabic|riyal||SA|~ is a small desert country with the sea on three sides.
RO|Romania|Bucharest|eu|238|19.3|2|44.43,26.10|Europe/Bucharest|Romanian|leu||UA RS BG HU MD|A castle in ~ is famous because of the story of Dracula.
RU|Russia|Moscow|eu*|17098|146|1|55.76,37.62|Europe/Moscow|Russian|ruble||UA KP CN MN KZ AZ GE BY LV EE FI NO LT PL|~ has eleven time zones.
RW|Rwanda|Kigali|af|26.3|13|4|-1.94,30.06|Africa/Kigali|Kinyarwanda, English, French|franc||UG TZ BI CD|Wild mountain gorillas live in ~.
KN|Saint Kitts and Nevis|Basseterre|na|0.26|0.048|5|17.30,-62.72|America/St_Kitts|English|East Caribbean dollar|-||~ is the smallest country in the Americas.
LC|Saint Lucia|Castries|na|0.62|0.18|5|14.01,-60.99|America/St_Lucia|English, Creole|East Caribbean dollar|-||~ is one of the very few countries named after a woman, Saint Lucy.
VC|Saint Vincent and the Grenadines|Kingstown|na|0.39|0.105|5|13.16,-61.22|America/St_Vincent|English|East Caribbean dollar|-||~ is one big island with more than 30 small ones.
WS|Samoa|Apia|oc|2.84|0.21|4|-13.83,-171.77|Pacific/Apia|Samoan, English|tala|-||~ skipped a whole day in 2011 to change its time zone.
SM|San Marino|San Marino|eu|0.061|0.034|3|43.94,12.45|Europe/San_Marino|Italian|euro|-|IT|~ says it is the oldest republic in the world, from the year 301.
ST|São Tomé and Príncipe|São Tomé|af|0.96|0.22|5|0.34,6.73|Africa/Sao_Tome|Portuguese|dobra|-||~ is one of the smallest countries in Africa: two islands almost on the equator.
SA|Saudi Arabia|Riyadh|as|2150|36|2|24.71,46.68|Asia/Riyadh|Arabic|riyal||YE AE JO IQ KW QA OM|~ has no river that flows all year.
SN|Senegal|Dakar|af|197|16.4|3|14.72,-17.47|Africa/Dakar|Wolof, French|CFA franc||ML GN GW GM MR|~ is the most western country on the mainland of Africa.
RS|Serbia|Belgrade|eu|77.5|6.9|2|44.79,20.45|Europe/Belgrade|Serbian|dinar||BG MK ME BA HR HU RO|~ grows huge amounts of raspberries.
SC|Seychelles|Victoria|af|0.46|0.1|4|-4.62,55.45|Indian/Mahe|Seychellois Creole, English, French|rupee|-||The largest seed in the world, the coco de mer, grows in ~.
SL|Sierra Leone|Freetown|af|71.7|8.2|4|8.48,-13.23|Africa/Freetown|English, Krio|leone||LR GN|Freed slaves founded the capital of ~, and its name still says so.
SG|Singapore|Singapore|as|0.73|5.7|2|1.29,103.85|Asia/Singapore|English, Mandarin, Malay, Tamil|Singapore dollar|-||~ is a city and a country at the same time.
SK|Slovakia|Bratislava|eu|49|5.5|2|48.15,17.11|Europe/Bratislava|Slovak|euro||UA HU AT CZ PL|~ and Czechia were one country until the end of 1992.
SI|Slovenia|Ljubljana|eu|20.3|2.1|2|46.06,14.51|Europe/Ljubljana|Slovene|euro||HR IT AT HU|More than half of ~ is forest.
SB|Solomon Islands|Honiara|oc|28.9|0.69|5|-9.43,159.95|Pacific/Guadalcanal|Pijin, English|Solomon Islands dollar|Solomon Is.||~ is a chain of hundreds of islands in the Pacific.
SO|Somalia|Mogadishu|af|638|16.5|3|2.04,45.34|Africa/Mogadishu|Somali, Arabic|shilling||KE ET DJ|~ has the longest coast on the mainland of Africa.
ZA|South Africa||af|1221|59|1|-25.75,28.19|Africa/Johannesburg|Zulu, Xhosa, Afrikaans, English and more|rand||ZW SZ MZ NA BW LS|~ has three capital cities.
SS|South Sudan|Juba|af|644|10.6|4|4.85,31.58|Africa/Juba|English, Juba Arabic, Dinka|pound|S. Sudan|UG CD CF SD ET KE|~ became a country in 2011.
ES|Spain|Madrid|eu|506|47|1|40.42,-3.70|Europe/Madrid|Spanish, Catalan, Galician, Basque|euro||FR AD PT|The painter Pablo Picasso was born in ~.
LK|Sri Lanka||as|65.6|22|3|6.90,79.90|Asia/Colombo|Sinhala, Tamil|rupee|||~ was called Ceylon until 1972.
SD|Sudan|Khartoum|af|1861|44|3|15.50,32.56|Africa/Khartoum|Arabic, English|pound||SS CF TD LY EG ER ET|~ has more pyramids than Egypt.
SR|Suriname|Paramaribo|sa|164|0.61|5|5.85,-55.20|America/Paramaribo|Dutch, Sranan Tongo|Surinamese dollar||FR BR GY|~ is the smallest country in South America, and people there speak Dutch.
SE|Sweden|Stockholm|eu|450|10.4|1|59.33,18.07|Europe/Stockholm|Swedish|krona||NO FI|Most Nobel Prizes are given out in ~.
CH|Switzerland|Bern|eu|41.3|8.6|1|46.95,7.45|Europe/Zurich|German, French, Italian, Romansh|Swiss franc||AT LI IT FR DE|~ has four national languages.
SY|Syria|Damascus|as|185|21|3|33.51,36.29|Asia/Damascus|Arabic|pound||TR IQ JO IL LB|The capital of ~ is one of the oldest cities in the world.
TJ|Tajikistan|Dushanbe|as|143|9.5|5|38.56,68.77|Asia/Dushanbe|Tajik|somoni||UZ KG CN AF|More than 90 percent of ~ is mountains.
TZ|Tanzania|Dodoma|af|945|62|3|-6.17,35.74|Africa/Dar_es_Salaam|Swahili, English|shilling||ZM UG CD BI RW KE MZ MW|Kilimanjaro, the highest mountain in Africa, is in ~.
TH|Thailand|Bangkok|as|513|71|2|13.76,100.50|Asia/Bangkok|Thai|baht||LA KH MY MM|~ was never a colony of a European country.
TG|Togo|Lomé|af|56.8|8.4|5|6.13,1.22|Africa/Lome|French, Ewe|CFA franc||BJ GH BF|~ is long and thin: its coast is only about 56 km long.
TO|Tonga|Nuku'alofa|oc|0.75|0.105|5|-21.14,-175.20|Pacific/Tongatapu|Tongan, English|paʻanga|-||~ is a kingdom of about 170 islands.
TT|Trinidad and Tobago|Port of Spain|na|5.13|1.5|4|10.65,-61.51|America/Port_of_Spain|English|Trinidad and Tobago dollar|||The steel drum was invented in ~.
TN|Tunisia|Tunis|af|164|12|3|36.81,10.18|Africa/Tunis|Arabic|dinar||LY DZ|The ruins of the old city of Carthage are in ~.
TR|Turkey|Ankara|as*|784|84|1|39.93,32.86|Europe/Istanbul|Turkish|lira||GE AM AZ IR IQ SY GR BG|~ lies on two continents, Europe and Asia.
TM|Turkmenistan|Ashgabat|as|488|6.3|5|37.95,58.38|Asia/Ashgabat|Turkmen|manat||UZ AF IR KZ|A big desert, the Karakum, covers most of ~.
TV|Tuvalu|Funafuti|oc|0.026|0.011|5|-8.52,179.20|Pacific/Funafuti|Tuvaluan, English|Australian dollar|-||~ has only about 11,000 people.
UG|Uganda|Kampala|af|242|44|3|0.35,32.58|Africa/Kampala|English, Swahili, Luganda|shilling||TZ RW CD SS KE|A big part of the largest lake in Africa, Lake Victoria, belongs to ~.
UA|Ukraine|Kyiv|eu|604|44|1|50.45,30.52|Europe/Kiev|Ukrainian|hryvnia||RO MD HU SK PL BY RU|People see blue sky over yellow wheat fields in the flag of ~.
AE|United Arab Emirates|Abu Dhabi|as|83.6|9.3|2|24.45,54.38|Asia/Dubai|Arabic|dirham||OM SA|~ is made of seven small states, called emirates.
GB|United Kingdom|London|eu|244|67|1|51.51,-0.13|Europe/London|English, Welsh, Scots|pound||IE|~ has four parts: England, Scotland, Wales and Northern Ireland.
US|United States|Washington, D.C.|na|9834|335|1|38.91,-77.04|America/New_York|English, Spanish|US dollar|United States of America|CA MX|The flag of ~ has 50 stars, one for every state.
UY|Uruguay|Montevideo|sa|176|3.4|3|-34.90,-56.19|America/Montevideo|Spanish|peso||AR BR|~ won the first soccer World Cup, in 1930.
UZ|Uzbekistan|Tashkent|as|447|34|4|41.30,69.24|Asia/Tashkent|Uzbek|som||KG TJ AF TM KZ|The old Silk Road cities of Samarkand and Bukhara are in ~.
VU|Vanuatu|Port Vila|oc|12.2|0.31|5|-17.73,168.32|Pacific/Efate|Bislama, English, French|vatu|||On one island in ~ people jump from high towers with vines tied to their feet.
VA|Vatican City|Vatican City|eu|0.0005|0.0008|2|41.90,12.45|Europe/Vatican|Italian, Latin|euro|-|IT|~ is the smallest country in the world, and it lies inside Rome.
VE|Venezuela|Caracas|sa|916|28.5|2|10.49,-66.88|America/Caracas|Spanish|bolívar||GY BR CO|The highest waterfall in the world, Angel Falls, is in ~.
VN|Vietnam|Hanoi|as|331|97|2|21.03,105.85|Asia/Ho_Chi_Minh|Vietnamese|dong||KH LA CN|~ is long and thin, with a coast of more than 3,000 km.
YE|Yemen|Sana'a|as|528|32|4|15.37,44.19|Asia/Aden|Arabic|rial||SA OM|The word mocha comes from the name of a port in ~.
ZM|Zambia|Lusaka|af|753|19|4|-15.42,28.28|Africa/Lusaka|English, Bemba, Nyanja|kwacha||ZW NA AO CD TZ MW MZ|Victoria Falls lies on the border of ~ and Zimbabwe.
ZW|Zimbabwe|Harare|af|391|15.7|3|-17.83,31.05|Africa/Harare|Shona, Ndebele, English|ZiG and US dollar||ZA BW ZM MZ|~ is named after an old stone city, Great Zimbabwe.`;
  // Places that aren't (or not everywhere counted as) countries of their own. The words stay neutral: who runs it, who claims it. They're never asked in a quiz.
  const OTHER = `TW|Taiwan|Taipei|as|36|23.6|2|25.03,121.57|Asia/Taipei|Mandarin, Taiwanese|New Taiwan dollar||||Taiwan has its own government. China says that it belongs to China. Only a few countries have official ties with Taiwan, many others work with it unofficially.
XK|Kosovo|Pristina|eu|10.9|1.8|3|42.66,21.17|Europe/Belgrade|Albanian, Serbian|euro||||Kosovo declared itself independent in 2008. About half of the world's countries recognize it. Serbia and others don't.
EH|Western Sahara||af|266|0.6|4|27.15,-13.2|Africa/El_Aaiun|Arabic|dirham|W. Sahara|||Morocco controls most of Western Sahara, and the Polisario Front holds a part of it. For the United Nations the question of who it belongs to is still open.
XC|Northern Cyprus||as|3.4|0.3|5|35.3,33.3|Asia/Nicosia|Turkish|lira|N. Cyprus|||The island of Cyprus has been divided since 1974. The north calls itself a country, but only Turkey recognizes it. For the United Nations it's a part of Cyprus.
XS|Somaliland||af|||5|9.56,44.06|Africa/Mogadishu|Somali|shilling|Somaliland|||Somaliland has run itself since 1991. Somalia sees it as a part of its country, and hardly any other country recognizes it as a state.
FK|Falkland Islands|Stanley|sa|12.2|0.0035|4|-51.69,-57.86|Atlantic/Stanley|English|Falkland pound|Falkland Is.|||The islands are run by the United Kingdom. Argentina also claims them and calls them Islas Malvinas.
GL|Greenland|Nuuk|na|2166|0.056|1|64.18,-51.72|America/Godthab|Greenlandic, Danish|krone||||Greenland is the largest island in the world. It belongs to the Kingdom of Denmark and has its own government.
NC|New Caledonia|Nouméa|oc|18.6|0.27|4|-22.27,166.45|Pacific/Noumea|French, Kanak languages|CFP franc||||New Caledonia belongs to France and decides many things by itself.
PR|Puerto Rico|San Juan|na|9.1|3.3|3|18.47,-66.11|America/Puerto_Rico|Spanish, English|US dollar||||Puerto Rico belongs to the United States, but it isn't one of the 50 states.
TF|French Southern Lands||an|||5|-49.35,70.22|Indian/Kerguelen|||Fr. S. Antarctic Lands|||Islands of France far in the south. Only scientists and their helpers stay there, and nobody lives there for good.
AQ|Antarctica||an|14000||1|-82,40|Etc/UTC|||Antarctica|||No country owns Antarctica. Since the Antarctic Treaty of 1959 it's kept for peace and science. Several countries claim parts of it, and the treaty leaves those claims open.`;
  // Countries with something special about the capital
  const CAPS = { BO: 'Sucre (the government works in La Paz)', ZA: 'Pretoria, Cape Town and Bloemfontein share the job', IL: 'Jerusalem is the seat of government. Most countries keep their embassies in Tel Aviv.', PS: 'Claims East Jerusalem. The government works in Ramallah.' };
  // Something about the borders you see on the map
  const NOTES = { PS: 'More than three quarters of the world\'s countries recognize Palestine as a state. Its borders with Israel are disputed.', IL: 'Its borders with Palestine and Syria are disputed.', IN: 'India, Pakistan and China each hold a part of Kashmir, and the lines there are disputed.', PK: 'India, Pakistan and China each hold a part of Kashmir, and the lines there are disputed.',
    CN: 'China also claims Taiwan, and some of its borders with India are disputed.', MA: 'Morocco also controls most of Western Sahara, which is disputed.', RS: 'Serbia sees Kosovo as a part of its country. Many other countries don\'t.', CY: 'The north of the island is run separately. Only Turkey recognizes it as a state.', SO: 'Somaliland in the north runs itself, but hardly any country recognizes it as a state.',
    FR: 'French Guiana in South America and islands like Réunion are parts of France too.', UA: 'Russia took over Crimea in 2014 and holds more of Ukraine\'s land since 2022. For the United Nations General Assembly it\'s all Ukraine.', RU: 'The map file draws Crimea with Russia, which has held it since 2014. For the United Nations General Assembly it belongs to Ukraine.', GE: 'Abkhazia and South Ossetia run themselves. Only Russia and a few others recognize them as states.' };
  const CRIMEA = { name: 'Crimea', ring: [[33.4, 46.25], [32.3, 45.4], [33.2, 44.4], [34.2, 44.2], [36.7, 45], [36.6, 45.5], [35.2, 45.5], [34.9, 46], [33.9, 46.2]], note: 'Russia has controlled Crimea since 2014. For the United Nations General Assembly and most countries it belongs to Ukraine.' };
  const CONT = { af: 'Africa', as: 'Asia', eu: 'Europe', na: 'North America', sa: 'South America', oc: 'Oceania', an: 'Antarctica' };
  // Big cities: they shine at night, and you can pick them for clocks. name|country|place|time zone (empty = the capital's)
  const CITIES = `New York|US|40.71,-74.01||Los Angeles|US|34.05,-118.24|America/Los_Angeles|Chicago|US|41.88,-87.63|America/Chicago|Denver|US|39.74,-104.99|America/Denver|Houston|US|29.76,-95.37|America/Chicago|Miami|US|25.76,-80.19||Atlanta|US|33.75,-84.39||San Francisco|US|37.77,-122.42|America/Los_Angeles|Seattle|US|47.61,-122.33|America/Los_Angeles|Anchorage|US|61.22,-149.9|America/Anchorage|Honolulu|US|21.31,-157.86|Pacific/Honolulu|Toronto|CA|43.65,-79.38||Montreal|CA|45.5,-73.57||Calgary|CA|51.05,-114.07|America/Edmonton|Vancouver|CA|49.28,-123.12|America/Vancouver|Monterrey|MX|25.69,-100.32||Guadalajara|MX|20.67,-103.35||São Paulo|BR|-23.55,-46.63||Rio de Janeiro|BR|-22.91,-43.17||Recife|BR|-8.05,-34.88|America/Recife|Manaus|BR|-3.12,-60.02|America/Manaus|Guayaquil|EC|-2.19,-79.89||Ushuaia|AR|-54.8,-68.3||Barcelona|ES|41.39,2.17||Milan|IT|45.46,9.19||Munich|DE|48.14,11.58||Hamburg|DE|53.55,9.99||Manchester|GB|53.48,-2.24||Tromsø|NO|69.65,18.96||Longyearbyen|NO|78.22,15.65||Saint Petersburg|RU|59.93,30.34||Yekaterinburg|RU|56.84,60.61|Asia/Yekaterinburg|Novosibirsk|RU|55.03,82.92|Asia/Novosibirsk|Vladivostok|RU|43.12,131.89|Asia/Vladivostok|Istanbul|TR|41.01,28.98||Dubai|AE|25.2,55.27||Karachi|PK|24.86,67||Lahore|PK|31.55,74.34||Mumbai|IN|19.08,72.88||Kolkata|IN|22.57,88.36||Bangalore|IN|12.97,77.59||Chennai|IN|13.08,80.27||Almaty|KZ|43.24,76.89||Shanghai|CN|31.23,121.47||Hong Kong|CN|22.32,114.17|Asia/Hong_Kong|Guangzhou|CN|23.13,113.26||Chongqing|CN|29.56,106.55||Osaka|JP|34.69,135.5||Busan|KR|35.18,129.08||Ho Chi Minh City|VN|10.82,106.63||Surabaya|ID|-7.26,112.75||Bali|ID|-8.65,115.22|Asia/Makassar|Sydney|AU|-33.87,151.21||Melbourne|AU|-37.81,144.96|Australia/Melbourne|Brisbane|AU|-27.47,153.03|Australia/Brisbane|Perth|AU|-31.95,115.86|Australia/Perth|Auckland|NZ|-36.85,174.76||Lagos|NG|6.52,3.38||Johannesburg|ZA|-26.2,28.05||Cape Town|ZA|-33.92,18.42||Casablanca|MA|33.57,-7.59||Alexandria|EG|31.2,29.92|`;

  const ll = s => s.split(',').map(Number), read = other => l => {
    const [cc, name, cap, cont, area, pop, level, at, tz, lang, money, map, near, fact, note] = l.split('|');
    return { cc, name, cap, cont: cont.slice(0, 2), two: cont.length > 2, area: +area || 0, pop: +pop || 0, level: +level, at: ll(at), tz, lang, money, map: map === '-' ? null : map || name.replace(/^The /, ''), near: near ? near.split(' ') : [], fact: (fact || '').replace(/~/g, name), note: note || NOTES[cc] || '', capText: CAPS[cc] || cap, other };
  };
  const list = TABLE.split('\n').map(read(false)), other = OTHER.split('\n').map(read(true)), all = [...list, ...other], by = {}, byMap = {};
  all.forEach(c => { by[c.cc] = c; if (c.map) byMap[c.map] = c; });
  byMap.eSwatini = by.SZ;   // (the map file writes it like this)
  const parts = CITIES.split('|'), cities = []; for (let i = 0; i + 3 < parts.length; i += 4) cities.push({ name: parts[i], cc: parts[i + 1], at: ll(parts[i + 2]), tz: parts[i + 3] || by[parts[i + 1]].tz });
  const capitals = list.filter(c => c.cap).map(c => ({ name: c.cap, cc: c.cc, at: c.at, tz: c.tz, capital: true }));
  const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ø/g, 'o').replace(/ł/g, 'l').replace(/&/g, 'and').replace(/^the /, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  // Other names people type
  const ALSO = { US: 'usa united states of america america', GB: 'uk great britain england scotland wales northern ireland', NL: 'holland', CZ: 'czech republic', CI: 'ivory coast', CD: 'dr congo congo kinshasa drc', CG: 'congo brazzaville', MM: 'burma', TR: 'turkiye', SZ: 'swaziland', TL: 'east timor', CV: 'cape verde', AE: 'uae emirates', KR: 'korea', VA: 'holy see', FK: 'malvinas', MK: 'macedonia', DE: 'deutschland', ES: 'espana', IN: 'bharat' };
  function find(q, n = 8) {   // countries and cities that fit what somebody types
    q = norm(q); if (!q) return [];
    const hit = [], put = (score, x) => hit.push({ score, ...x });
    all.forEach(c => { const s = norm(c.name), a = ALSO[c.cc] || ''; const k = s === q || q.length > 1 && (' ' + a + ' ').includes(' ' + q + ' ') ? 0 : s.startsWith(q) ? 1 : (' ' + s + ' ' + a).includes(' ' + q) ? 2 : q.length > 3 && s.includes(q) ? 4 : 9; if (k < 9) put(k + c.level / 10, { kind: 'land', cc: c.cc, name: c.name, at: c.at }); });
    [...capitals, ...cities].forEach(c => { const s = norm(c.name), k = s === q ? .05 : s.startsWith(q) ? 1.2 : (' ' + s).includes(' ' + q) ? 2.4 : 9; if (k < 9) put(k, { kind: 'city', cc: c.cc, name: c.name, at: c.at, tz: c.tz, capital: c.capital }); });
    return hit.sort((a, b) => a.score - b.score).slice(0, n);
  }
  const Lands = { list, other, all, by, byMap, cities, capitals, CONT, CRIMEA, find, norm };
  root.Lands = Lands; if (typeof module !== 'undefined' && module.exports) module.exports = Lands;
})(typeof self !== 'undefined' ? self : globalThis);
