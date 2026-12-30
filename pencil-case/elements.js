'use strict';
/* All 118 elements. One line each: symbol|name|atomic mass (rounded; [ ] = most long-lived form)|kind|electronegativity|found in|where you meet it
   kinds: a alkali metal, e alkaline earth metal, t transition metal, p other metal, m half metal, n nonmetal, h halogen, g noble gas, l lanthanide, c actinide, u not known for sure */
(function (root) {
const DATA = `H|Hydrogen|1.008|n|2.2|1766|The lightest of all. Stars shine by fusing it.
He|Helium|4.0026|g||1868|Fills party balloons and makes voices squeaky.
Li|Lithium|6.94|a|0.98|1817|In the batteries of phones and electric cars.
Be|Beryllium|9.0122|e|1.57|1798|Light and stiff, used for mirrors in space telescopes.
B|Boron|10.81|m|2.04|1808|In glass that can stand heat.
C|Carbon|12.011|n|2.55||In all living things, in pencils and in diamonds.
N|Nitrogen|14.007|n|3.04|1772|78% of the air.
O|Oxygen|15.999|n|3.44|1774|21% of the air. We need it to breathe.
F|Fluorine|18.998|h|3.98|1886|In toothpaste (as fluoride) and on non-stick pans.
Ne|Neon|20.18|g||1898|Glows red-orange in neon signs.
Na|Sodium|22.99|a|0.93|1807|Half of table salt. The pure metal reacts wildly with water.
Mg|Magnesium|24.305|e|1.31|1755|Burns with a blinding white light. Plants need it for their green.
Al|Aluminium|26.982|p|1.61|1825|Cans, foil and planes. The most common metal in the Earth's crust.
Si|Silicon|28.085|m|1.9|1824|In computer chips, sand and glass.
P|Phosphorus|30.974|n|2.19|1669|In bones, in DNA and on the side of a matchbox.
S|Sulfur|32.06|n|2.58||Yellow. Some of its compounds smell of rotten eggs.
Cl|Chlorine|35.45|h|3.16|1774|Keeps pools clean. The other half of table salt.
Ar|Argon|39.95|g||1894|Almost 1% of the air. Used inside light bulbs.
K|Potassium|39.098|a|0.82|1807|In bananas and potatoes. Nerves need it.
Ca|Calcium|40.078|e|1|1808|In bones, teeth, milk and chalk.
Sc|Scandium|44.956|t|1.36|1879|Makes aluminium stronger, for bikes and planes.
Ti|Titanium|47.867|t|1.54|1791|Strong and light. Artificial hips are made of it.
V|Vanadium|50.942|t|1.63|1801|Makes steel tougher, for tools.
Cr|Chromium|51.996|t|1.66|1797|The shiny layer on taps. Keeps steel from rusting.
Mn|Manganese|54.938|t|1.55|1774|In steel and in batteries.
Fe|Iron|55.845|t|1.83||The main part of steel. Your blood needs it to carry oxygen.
Co|Cobalt|58.933|t|1.88|1735|Makes glass deep blue. In many batteries.
Ni|Nickel|58.693|t|1.91|1751|In coins and stainless steel.
Cu|Copper|63.546|t|1.9||In almost every electric cable.
Zn|Zinc|65.38|t|1.65|1746|Protects steel from rust. Brass is copper with zinc.
Ga|Gallium|69.723|p|1.81|1875|Melts in your hand, at 30 °C. In LEDs.
Ge|Germanium|72.63|m|2.01|1886|In lenses for heat cameras.
As|Arsenic|74.922|m|2.18||A famous poison. Also in fast computer chips.
Se|Selenium|78.971|n|2.55|1817|In Brazil nuts. The body needs a tiny bit.
Br|Bromine|79.904|h|2.96|1826|One of only two elements that are liquid at room temperature.
Kr|Krypton|83.798|g|3|1898|In some very bright lamps.
Rb|Rubidium|85.468|a|0.82|1861|In very exact clocks.
Sr|Strontium|87.62|e|0.95|1790|Makes fireworks red.
Y|Yttrium|88.906|t|1.22|1794|Helped to make the red in old TV screens.
Zr|Zirconium|91.224|t|1.33|1789|In nuclear reactors and in fake diamonds.
Nb|Niobium|92.906|t|1.6|1801|In strong magnets, like those of hospital scanners.
Mo|Molybdenum|95.95|t|2.16|1778|Keeps steel hard when it gets hot.
Tc|Technetium|[97]|t|1.9|1937|The lightest element without a stable form. Helps doctors see inside the body.
Ru|Ruthenium|101.07|t|2.2|1844|Makes other metals harder, for electric contacts.
Rh|Rhodium|102.91|t|2.28|1803|Cleans the exhaust of cars. One of the rarest metals.
Pd|Palladium|106.42|t|2.2|1803|Soaks up hydrogen like a sponge.
Ag|Silver|107.87|t|1.93||Conducts electricity better than any other metal.
Cd|Cadmium|112.41|t|1.69|1817|In old rechargeable batteries. Poisonous.
In|Indium|114.82|p|1.78|1863|In touch screens, as a see-through layer.
Sn|Tin|118.71|p|1.96||In solder, and on food cans against rust.
Sb|Antimony|121.76|m|2.05||Makes plastics harder to burn.
Te|Tellurium|127.6|m|2.1|1782|In some solar panels.
I|Iodine|126.9|h|2.66|1811|Your thyroid needs it. That's why it's added to salt.
Xe|Xenon|131.29|g|2.6|1898|In very bright car and cinema lamps.
Cs|Caesium|132.91|a|0.79|1860|Atomic clocks use it: a second is defined by it.
Ba|Barium|137.33|e|0.89|1772|Makes fireworks green.
La|Lanthanum|138.91|l|1.1|1839|In camera lenses.
Ce|Cerium|140.12|l|1.12|1803|Makes the sparks in lighters.
Pr|Praseodymium|140.91|l|1.13|1885|In strong magnets.
Nd|Neodymium|144.24|l|1.14|1885|In the strongest magnets, for headphones and motors.
Pm|Promethium|[145]|l||1945|Radioactive and extremely rare in nature.
Sm|Samarium|150.36|l|1.17|1879|In magnets that don't mind heat.
Eu|Europium|151.96|l||1901|Glows under UV light. Made the red in color TVs.
Gd|Gadolinium|157.25|l|1.2|1880|Makes the pictures of hospital scanners clearer.
Tb|Terbium|158.93|l||1843|Glows green in lamps and screens.
Dy|Dysprosium|162.5|l|1.22|1886|Keeps magnets strong when they get hot.
Ho|Holmium|164.93|l|1.23|1878|Used for extremely strong magnetic fields.
Er|Erbium|167.26|l|1.24|1843|Makes the light in internet cables stronger.
Tm|Thulium|168.93|l|1.25|1879|In small X-ray machines you can carry.
Yb|Ytterbium|173.05|l||1878|In lasers and very exact clocks.
Lu|Lutetium|174.97|l|1.27|1907|In medical scanners.
Hf|Hafnium|178.49|t|1.3|1923|In reactors and in computer chips.
Ta|Tantalum|180.95|t|1.5|1802|In tiny parts of phones that store electricity.
W|Tungsten|183.84|t|2.36|1783|Melts at 3422 °C, higher than any other metal.
Re|Rhenium|186.21|t|1.9|1925|In the hottest parts of jet engines.
Os|Osmium|190.23|t|2.2|1803|The densest element: one liter weighs more than 22 kg.
Ir|Iridium|192.22|t|2.2|1803|Asteroids carry it. A thin layer marks the end of the dinosaurs.
Pt|Platinum|195.08|t|2.28|1748|In jewelry and in the exhaust of cars, to clean it.
Au|Gold|196.97|t|2.54||Never rusts. Even spacecraft are covered with it.
Hg|Mercury|200.59|t|2||The only metal that is liquid at room temperature. Poisonous.
Tl|Thallium|204.38|p|1.62|1861|Very poisonous.
Pb|Lead|207.2|p|2.33||Heavy and soft. Poisonous, so it's no longer in paint and petrol.
Bi|Bismuth|208.98|p|2.02||Grows crystals in rainbow colors.
Po|Polonium|[209]|p|2|1898|Found by Marie and Pierre Curie, named after Poland.
At|Astatine|[210]|h|2.2|1940|So rare that there's less than a spoonful on the whole Earth.
Rn|Radon|[222]|g||1899|A radioactive gas that can collect in cellars.
Fr|Francium|[223]|a||1939|Half of it is gone after 22 minutes.
Ra|Radium|[226]|e|0.9|1898|Made old watches glow, until people saw how dangerous it is.
Ac|Actinium|[227]|c|1.1|1899|So radioactive that it glows pale blue.
Th|Thorium|232.04|c|1.3|1828|Could be used as fuel for reactors.
Pa|Protactinium|231.04|c|1.5|1913|Very rare, hardly used for anything.
U|Uranium|238.03|c|1.38|1789|Fuel for nuclear power plants.
Np|Neptunium|[237]|c|1.36|1940|The first element after uranium, named after Neptune.
Pu|Plutonium|[244]|c|1.28|1940|Powers space probes far away from the Sun.
Am|Americium|[243]|c||1944|A tiny bit of it is in many smoke detectors.
Cm|Curium|[247]|c||1944|Named after Marie and Pierre Curie.
Bk|Berkelium|[247]|c||1949|Named after the city of Berkeley.
Cf|Californium|[251]|c||1950|Helps to start nuclear reactors.
Es|Einsteinium|[252]|c||1952|Named after Albert Einstein.
Fm|Fermium|[257]|c||1952|Named after Enrico Fermi.
Md|Mendelevium|[258]|c||1955|Named after Mendeleev, who made the periodic table.
No|Nobelium|[259]|c||1966|Named after Alfred Nobel.
Lr|Lawrencium|[262]|c||1961|Named after Ernest Lawrence, who built particle accelerators.
Rf|Rutherfordium|[267]|t||1969|Named after Ernest Rutherford, who found the nucleus of the atom.
Db|Dubnium|[268]|t||1970|Named after Dubna, a research town in Russia.
Sg|Seaborgium|[269]|t||1974|Named after Glenn Seaborg, while he was still alive.
Bh|Bohrium|[270]|t||1981|Named after Niels Bohr.
Hs|Hassium|[269]|t||1984|Named after Hesse, a part of Germany.
Mt|Meitnerium|[278]|u||1982|Named after Lise Meitner, who helped to discover how atoms split.
Ds|Darmstadtium|[281]|u||1994|Named after Darmstadt, the city where it was made.
Rg|Roentgenium|[282]|u||1994|Named after Wilhelm Röntgen, who found X-rays.
Cn|Copernicium|[285]|u||1996|Named after Copernicus.
Nh|Nihonium|[286]|u||2004|Named after Japan (Nihon).
Fl|Flerovium|[289]|u||1999|Named after a lab in Dubna.
Mc|Moscovium|[290]|u||2003|Named after the Moscow region.
Lv|Livermorium|[293]|u||2000|Named after Livermore, a city in California.
Ts|Tennessine|[294]|u||2010|Named after Tennessee.
Og|Oganesson|[294]|u||2002|Named after Yuri Oganessian. Only a few atoms were ever made.`;
const KIND = { a: 'Alkali metal', e: 'Alkaline earth metal', t: 'Transition metal', p: 'Other metal', m: 'Half metal (metalloid)', n: 'Nonmetal', h: 'Halogen', g: 'Noble gas', l: 'Lanthanide', c: 'Actinide', u: 'Not known for sure' };
const GAS = 'H He N O F Ne Cl Ar Kr Xe Rn'.split(' '), NOBLE = [2, 10, 18, 36, 54, 86, 118], ORDER = '1s 2s 2p 3s 3p 4s 3d 4p 5s 4d 5p 6s 4f 5d 6p 7s 5f 6d 7p'.split(' '), MAX = { s: 2, p: 6, d: 10, f: 14 };
// where nature doesn't follow the simple order: one electron moves from … to …
const MOVE = { 24: '4s3d', 29: '4s3d', 41: '5s4d', 42: '5s4d', 44: '5s4d', 45: '5s4d', 46: '5s4d5s4d', 47: '5s4d', 57: '4f5d', 58: '4f5d', 64: '4f5d', 78: '6s5d', 79: '6s5d', 89: '5f6d', 90: '5f6d5f6d', 91: '5f6d', 92: '5f6d', 93: '5f6d', 96: '5f6d', 103: '6d7p' };
function electrons(z) { const c = {}; let r = z; for (const o of ORDER) { if (!r) break; const n = Math.min(r, MAX[o[1]]); c[o] = n; r -= n; } const m = MOVE[z] || ''; for (let i = 0; i < m.length; i += 4) { c[m.slice(i, i + 2)]--; const t = m.slice(i + 2, i + 4); c[t] = (c[t] || 0) + 1; } const shells = [0, 0, 0, 0, 0, 0, 0]; for (const o in c) shells[+o[0] - 1] += c[o]; while (!shells[shells.length - 1]) shells.pop(); return { c, shells }; }
const EL = DATA.split('\n').map((l, i) => { const [s, name, m, k, en, y, f] = l.split('|'), z = i + 1, per = NOBLE.findIndex(n => z <= n) + 1, before = per > 1 ? NOBLE[per - 2] : 0, p = z - before, len = NOBLE[per - 1] - before; let g = p <= 2 ? p : 18 - (len - p); if (z === 1) g = 1; if (z === 2) g = 18; const low = (z > 56 && z < 72) || (z > 88 && z < 104); return { z, s, name, mass: +m.replace(/[[\]]/g, ''), long: m[0] === '[', k, en: en ? +en : null, y, f, per, g: low ? null : g, col: low ? (z < 72 ? z - 54 : z - 86) : g, row: low ? per + 3 : per, state: z > 99 ? '' : GAS.includes(s) ? 'gas' : s === 'Br' || s === 'Hg' ? 'liquid' : 'solid' }; });
const BY = Object.fromEntries(EL.map(e => [e.s, e]));
Object.assign(root, { EL, BY, KIND, electrons });
})(typeof module !== 'undefined' ? module.exports : window.PC);
