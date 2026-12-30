'use strict';
/* Hammock Isle: everything you can place. A thing is a little pile of blocks, written as "x y z width depth height color", blocks divided by /
   16 steps are one tile. The front looks to +y. Colors are the letters in PAL, 1 2 3 are the color you choose (normal, darker, lighter).
   After the color: * glows at night, ~ glass, o round, A or B roof (ridge along x or y), ^ pointed roof. Turning works by itself. */
(function (root) {
  const PAL = { w: '#c58a4f', W: '#8f5f35', p: '#e8c48f', g: '#6cbf4b', G: '#3f8f45', l: '#9bdc68', s: '#a9b0ba', S: '#7c8592', k: '#2f3542', K: '#565f70', x: '#fbfaf5', X: '#dfe3ea', r: '#e5524a', R: '#b23a3a', o: '#f2913d', O: '#c96c22', y: '#ffce3d', Y: '#e0a21f', b: '#4a90e2', B: '#2f5fa8', c: '#7fd0f0', C: '#3fb5b0', v: '#9b6fd6', V: '#6a48a8', i: '#f59ac0', I: '#d9608f', n: '#f3dfb8', N: '#d9b981', t: '#b8623e', T: '#8a4630', e: '#5b3c28', E: '#7a5236', f: '#ffe9a8' };
  const CATS = { garden: 'Garden', light: 'Lamps', edge: 'Fences', beach: 'Beach', play: 'Play', rest: 'Seats and beds', home: 'Furniture', cook: 'Kitchen and bath', music: 'Music', green: 'Plants in pots', rug: 'Rugs', show: 'Showpieces', season: 'Seasons' };
  const THINGS = [], BY = {};
  const add = (id, name, cat, w, d, price, where, colors, extra, m) => { price = price >= 850 ? Math.round(price * .018) * 100 : price; const o = { id, name, cat, w, d, price, where, colors: colors || '', m }; (extra || '').split(';').forEach(e => { const [k, v] = e.split(':'); if (k) o[k] = v || true; }); if (o.mk) o.mk = o.mk.split(',').map(n => { const [i, k] = n.split(' '); return [i, +k]; }); if (o.sit) o.sit = +o.sit; if (o.work) o.work = +o.work; o.lv = o.work ? 9 : price < 160 ? 0 : price < 420 ? 1 : price < 850 ? 2 : price < 3400 ? 3 : 4; THINGS.push(o); BY[id] = o; };

  // ✏️ EDIT: single things. id | name | group | tiles wide | tiles deep | price | o outside, i inside, b both | colors to choose | extras (mk: what you need to make it, sit: seat height, flat: you can walk on it) | blocks
  `campfire|Campfire|light|1|1|60|o||mk:branch 3,stone 2|4 4 0 8 8 1.5 S/5 3 1.5 2 10 2 W/9 3 1.5 2 10 2 W/3 7 3 10 2 2 w/6 6 4 4 4 5 o*/7 7 9 2 2 3 y*
hammock|Hammock|rest|2|1|180|o|rbygvio|mk:wood 3,reed 4;sit:7|1 7 0 2 2 16 W/29 7 0 2 2 16 W/3 4 9 4 8 1 1/7 4 7 5 8 1 x/12 4 6 8 8 1 1/20 4 7 5 8 1 x/25 4 9 4 8 1 1
bench|Park bench|rest|2|1|110|o|wbgrx|mk:wood 4;sit:7|2 4 0 3 8 5 S/27 4 0 3 8 5 S/1 4 5 30 8 2 1/1 3 7 30 2 7 1
logseat|Log seat|rest|1|1|40|o||mk:wood 1;sit:6|1 5 0 14 7 6 W/14.6 5.5 .5 .6 6 5 p
stump|Tree stump|rest|1|1|40|o||mk:wood 1;sit:6|4 4 0 8 8 6 Wo/4.7 4.7 6 6.6 6.6 .4 po/6.5 6.5 6.4 3 3 .2 wo
picnic|Picnic table|rest|2|2|240|o|wrgb|mk:wood 6|5 12 0 2 8 9 W/25 12 0 2 8 9 W/4 5 0 2 2 5 W/26 5 0 2 2 5 W/4 25 0 2 2 5 W/26 25 0 2 2 5 W/2 4 5 28 4 1.5 1/2 24 5 28 4 1.5 1/2 11 9 28 10 2 1/8 14 11 5 4 3 r/19 13 11 4 4 1 x
blanket|Picnic blanket|rest|2|2|90|o|rbygvi|mk:reed 4;flat|1 1 0 30 30 .5 1/1 8 .5 30 3 .1 x/1 20 .5 30 3 .1 x/8 1 .5 3 30 .1 x/20 1 .5 3 30 .1 x/17 4 .6 9 6 5 w/18 5 5.6 7 4 .5 x
parasol|Parasol|beach|1|1|120|o|rbygoi|mk:branch 4,reed 3|7 7 0 2 2 24 x/1 1 21 14 14 2 1/3 3 23 10 10 2 x/5 5 25 6 6 2 1
beachchair|Beach chair|beach|1|1|90|o|bryigo|mk:wood 2,reed 1;sit:4|2 2 0 1.5 11 3 w/12.5 2 0 1.5 11 3 w/2 3 3 12 10 1 1/2 1.5 4 12 2 10 1/2 6 4 12 1.5 .2 x/2 10 4 12 1.5 .2 x
sandcastle|Sand castle|beach|1|1|70|o||mk:shell 1,clay 1|2 2 0 12 12 4 n/2 2 4 4 4 4 n/10 2 4 4 4 4 n/2 10 4 4 4 4 n/10 10 4 4 4 4 n/6 6 4 4 4 8 n/7.6 7.6 12 .8 .8 5 W/8.4 7.6 14 3.5 .4 2.5 r/6.5 14 0 3 .3 3 N
surfboard|Surfboard|beach|1|1|210|o|cyrgi|mk:wood 3,shell 1|5 7 0 6 2 3 1/4 7 3 8 2 16 1/5 7 19 6 2 4 1/7.2 9 1 1.6 .3 20 x
rowboat|Rowing boat|beach|1|2|320|o|wbrgx|mk:wood 8|3 2 0 10 27 2 1/2 3 2 2 25 4 1/12 3 2 2 25 4 1/3 1 2 10 2 5 1/3 28 2 10 2 4 1/3 9 4 10 3 1 p/3 19 4 10 3 1 p/13 8 6 1.5 18 1 W
lifebuoy|Lifebuoy stand|beach|1|1|130|b|r|mk:wood 2|7 7 0 2 2 18 W/3 9 7 10 1.5 3 1/3 9 14 10 1.5 3 1/3 9 10 3 1.5 4 x/10 9 10 3 1.5 4 x
buoy|Old buoy|beach|1|1|150|o|royg||3 3 0 10 10 3 1o/4 4 3 8 8 5 xo/5 5 8 6 6 4 1o/7 7 12 2 2 4 S/6 6 16 4 4 3 r*
shellpile|Heap of shells|beach|1|1|60|b||mk:shell 3|3 3 0 10 10 2 n/4 4 2 4 3 3 i/9 5 2 3 4 3 x/5 9 2 5 3 3 o/7 7 5 3 3 3 C
well|Wishing well|garden|1|1|420|o|trbg|mk:stone 8,wood 3|2 2 0 12 12 7 so/4 4 6.8 8 8 .4 Bo/2 7 7 2 2 10 W/12 7 7 2 2 10 W/7 6.5 8 3 3 3 w/1 2.5 17 14 11 6 1A
fountain|Fountain|garden|2|2|1400|o|||2 2 0 28 28 5 so/4 4 4.7 24 24 .6 co/13 13 5 6 6 8 so/9 9 13 14 14 2 Xo/10 10 14.8 12 12 .5 co/14 14 15 4 4 5 c~
birdhouse|Birdhouse|garden|1|1|95|o|rbygio|mk:wood 2|7 7 0 2 2 14 W/4 5 14 8 7 7 1/6.7 12 16.5 2.6 .3 2.6 k/3 4 21 10 9 5 WB/7.3 12 15 1.4 2 .6 W
birdbath|Birdbath|garden|1|1|130|o||mk:stone 4|5 5 0 6 6 2 s/6.5 6.5 2 3 3 7 s/3 3 9 10 10 2 Xo/4 4 10.8 8 8 .4 co/9 5 11 2.5 2 2 b/8.6 5.5 12.5 1 1 1 y
beehive|Beehive|garden|1|1|260|o|ywc|mk:wood 4,honey 1|3 3 0 2 2 4 W/11 3 0 2 2 4 W/3 11 0 2 2 4 W/11 11 0 2 2 4 W/2 2 4 12 12 5 1/2 2 9 12 12 5 1/2 2 9 12.2 12.2 .5 W/1 1 14 14 14 2 x/6 14 5 4 .3 1.5 k
scarecrow|Scarecrow|garden|1|1|140|o|rbgv|mk:branch 4,reed 4|7.2 7 0 1.6 2 9 W/2 7 13 12 2 2 W/5 5.5 8 6 5 8 1/5 5 16 6 6 6 n/6.2 11 18.5 1 .3 1 k/9 11 18.5 1 .3 1 k/3.5 3.5 21.5 9 9 1 Y/5.5 5.5 22.5 5 5 3 Y/1 7 12 1.5 2 1.5 Y/13.5 7 12 1.5 2 1.5 Y
windmill|Little windmill|garden|2|2|2400|o|xcyi||6 6 0 20 20 14 1/8 8 14 16 16 12 1/9 9 26 14 14 9 t^/13 25.8 0 6 .6 11 W/14 23.6 17 4 .6 4 f*/14.5 23 26 3 3 3 k/15.4 25.5 14 1.2 1 27 W/3 25.5 27 26 1 1.2 W/12.4 25 29 3 .6 11 x/16.6 25 15 3 .6 11 x/3.6 25 24 11 .6 3 x/17.6 25 28.2 11 .6 3 x
whirly|Pinwheel|garden|1|1|65|o|rbyi|mk:branch 2,reed 1|7.4 7 0 1.2 1.2 15 x/3.5 8.3 14 4 .6 4 1/8.5 8.3 14 4 .6 4 y/3.5 8.3 18.5 4 .6 4 c/8.5 8.3 18.5 4 .6 4 1/7.3 8.9 17.5 1.4 .6 1.4 x
wheelbarrow|Wheelbarrow|garden|1|1|170|o|grby|mk:wood 3,stone 2|3 3 4 10 9 5 1/4 4 8.8 8 7 .5 e/6.5 0 0 3 3 4 k/3 11 0 1.5 1.5 4 W/11.5 11 0 1.5 1.5 4 W/3 12 6 1.5 4 1.5 W/11.5 12 6 1.5 4 1.5 W/5 5 9 3 3 3 g/8.5 6 9 3 3 4 i
sign|Wooden sign|garden|1|1|45|o||mk:branch 3|7 7 0 2 2 10 W/2 8 7 12 1.5 7 w/3.5 9.6 11.5 9 .2 1 W/3.5 9.6 9 6 .2 1 W
mailbox|Mailbox|garden|1|1|110|o|rbygx|mk:wood 2,stone 1|7 7 0 2 2 11 W/4.5 4 11 7 9 6 1/5.5 13 12.5 5 .3 3.5 2/11.6 5 13 .8 1 5 y
arch|Flower arch|garden|2|1|480|o|iyrvx|mk:branch 8,stone 2|2 6 0 3 4 22 x/27 6 0 3 4 22 x/2 6 22 28 4 3 x/1 5 20 5 6 5 G/26 5 20 5 6 5 G/8 5.4 24 6 5 4 G/17 5.4 24 6 5 4 G/2 9 24 3 3 3 1/10 9 27 3 3 2 1/19 9 27 3 3 2 1/27 9 24 3 3 3 1/1 9 12 3 3 3 1/28 9 14 3 3 3 1
gate|Garden gate|garden|2|1|190|o|xwgb|mk:wood 4|1 6 0 4 4 13 1/27 6 0 4 4 13 1/1.5 6.5 13 3 3 2 y/27.5 6.5 13 3 3 2 y
pond|Lily tub|garden|1|1|160|o||mk:clay 4|2 2 0 12 12 5 to/3.2 3.2 4.6 9.6 9.6 .6 bo/5 5 5.2 4 4 .4 g/8.5 8 5.2 3 3 .4 G/6 6 5.6 2 2 2 i
compost|Compost box|garden|1|1|85|o||mk:wood 2,reed 2|2 2 0 12 12 9 W/3 3 9 10 10 1.5 e/5 6 10.5 3 2 1 o/9 9 10.5 2 2 1 g
telescope|Telescope|show|1|1|900|b|bkrC||7 7 0 2 2 9 W/4 4 0 2 2 5 W/10 4 0 2 2 5 W/7 11 0 2 2 5 W/6 4 9 4 9 4 1/6 13 11 4 4 5 1/6.6 16.6 11.7 2.8 .3 3.6 c/6.7 2.5 9.5 2.6 2 2.6 Y
tent|Camping tent|play|2|2|360|o|oygbv|mk:reed 8,wood 3|2 3 0 28 26 20 1A/29 9 0 .7 14 11 k/14 5 0 5 22 .4 2
hottub|Hot tub|rest|2|2|1500|o|wbx|;sit:4|2 2 0 28 28 8 1o/4 4 7.6 24 24 .7 co/8 12 8 3 3 1 x/18 8 8 4 3 1.5 x/15 20 8 3 4 1 x/24 22 8 3 3 3 y
swing|Porch swing|rest|2|1|390|o|wrbgi|mk:wood 6,reed 4;sit:7|1 3 0 2 10 24 W/29 3 0 2 10 24 W/1 7 24 30 2 2 W/5 7.5 13 1 1 11 X/26 7.5 13 1 1 11 X/4 4 6 24 8 1.5 1/4 3 7.5 24 1.5 7 1
slide|Garden slide|play|1|2|560|o|rbyg||3 2 0 10 9 15 1/4 3 15 8 7 .5 x/3 2 15 1.5 9 5 y/11.5 2 15 1.5 9 5 y/3.5 11 10 9 5 2 x/3.5 16 7 9 5 2 x/3.5 21 4 9 5 2 x/3.5 26 1 9 5 2 x/4 .6 3 8 1.5 1 W/4 .6 7 8 1.5 1 W/4 .6 11 8 1.5 1 W
sandbox|Sandbox|play|2|2|230|o|wrby|mk:wood 4,clay 1|1 1 0 30 30 4 1/3 3 3.6 26 26 .8 n/8 8 4.4 6 6 5 N/18 16 4.4 5 5 3 b/22 8 4.4 1.5 6 1 r/9 20 4.4 4 4 2 n
seesaw|Seesaw|play|2|1|280|o|yrbg|mk:wood 4,stone 1|13 5 0 6 6 5 S/1 5.5 5 30 5 1.5 1/3 7 6.5 1.5 2 4 k/27 7 6.5 1.5 2 4 k
trampoline|Trampoline|play|2|2|700|o|bigo||3 3 0 2 2 6 S/27 3 0 2 2 6 S/3 27 0 2 2 6 S/27 27 0 2 2 6 S/2 2 6 28 28 1.5 1o/5 5 7.4 22 22 .4 ko
goalnet|Football goal|play|2|1|340|o|||1 8 0 1.5 1.5 14 x/29 8 0 1.5 1.5 14 x/1 8 14 29.5 1.5 1.5 x/2 3 0 28 .6 13 X~/20 12 0 4 4 4 x/21 16 1 2 .2 2 k
hoop|Basketball hoop|play|1|1|310|o|rbo||7 4 0 2 3 24 S/2 7 20 12 1 9 x/5 8 22 6 .3 4 1/5 8 20 6 5 .8 1/5.5 8.5 16.5 5 4 3.5 x~
pingpong|Table tennis|play|2|1|520|b|Cbg|mk:wood 6,stone 2|3 3 0 2 10 8 K/27 3 0 2 10 8 K/1 1 8 30 14 1.5 1/15.6 1 9.5 .8 14 2 x/1 7.7 9.5 30 .6 .1 x/6 5 9.5 3 2 .7 r/24 10 9.5 1 1 1 x
totem|Funny totem|show|1|1|450|o||mk:wood 8|4 4 0 8 8 8 t/4 4 8 8 8 8 y/4 4 16 8 8 8 C/5 12 3 2 .4 2 x/9 12 3 2 .4 2 x/6 12 .8 4 .4 1 k/5 12 11 2 .4 2 k/9 12 11 2 .4 2 k/6.5 12 9 3 1.5 1.5 o/5 12 19 2 .4 3 x/9 12 19 2 .4 3 x/1 6 17 3 4 5 r/12 6 17 3 4 5 r
fishstatue|Fish statue|show|1|1|800|b|sYcC||3 3 0 10 10 4 S/4 4 4 8 8 1.5 X/7 7 5.5 2 2 3 1/5 6 8 7 4 6 1/12 6.5 9 2 3 4 1/2 6.5 8 3 3 7 1/6 10 11 1.5 .4 1.5 k/7 7 14 3 2 2 1
starstatue|Star on a stone|show|1|1|1200|b|||3 3 0 10 10 5 S/4 4 5 8 8 1.5 s/6.5 7 6.5 3 2 4 Y/3 7 12 10 2 4 y*/6 7 9 4 2 11 y*/4.5 7.2 10 7 1.6 7 y*
snowman|Snowman|season|1|1|80|o|rbgv|mk:stone 2,branch 2;in:w|3 3 0 10 10 7 x/4 4 7 8 8 6 x/5 5 13 6 6 6 x/6 11 16 1 .4 1 k/9 11 16 1 .4 1 k/7.3 11 14.4 1.4 3 1.2 o/4.5 4.5 12 7 7 1.5 1/4.5 4.5 19 7 7 1 k/5.5 5.5 20 5 5 4 k/1 8 9 3 1 1 W/12 8 9 3 1 1 W
pumpkinlamp|Pumpkin lamp|season|1|1|120|b||mk:pumpkin 1;in:a|3 3 0 10 10 8 oo/2.5 6 1 11 4 6 O/7 7 8 2 2 3 G/5 13 4 2 .4 2 f*/9 13 4 2 .4 2 f*/5.5 13 1.5 5 .4 1.4 f*
maypole|Ribbon pole|season|1|1|210|o||mk:branch 6,reed 6;in:p|5 5 0 6 6 2 s/7.2 7.2 2 1.6 1.6 28 x/5.5 5.5 28 5 5 2 G/3 7 8 .8 .8 20 r/12.5 7 8 .8 .8 20 b/7 3 8 .8 .8 20 y/7 12.5 8 .8 .8 20 v/6.8 6.8 30 2.4 2.4 3 y
icecart|Ice cream cart|season|2|1|640|o|icy|in:u|4 4 4 22 9 11 1/3 3 15 24 11 1.5 x/5 13 1 4 1 5 k/21 13 1 4 1 5 k/26 6 11 5 2 1.5 W/4 7 16 1.5 1.5 14 x/1 2 29 20 12 2 1/4 4 31 14 8 2 x/19 6 16.5 3 3 3 n/19 6 19.5 3 3 3 r/12 13.2 8 4 .3 5 x
giftpile|Pile of presents|season|1|1|150|b|rgb|in:w|2 2 0 8 8 7 1/5 2 0 2 8.1 7.1 y/8.5 7 0 6 6 5 b/11 7 0 1.2 6.1 5.1 x/3 3 7 6 6 4 g/5.4 3 7 1.2 6.1 4.1 r/4.5 5 11 3 1.5 1.5 r
firlights|Fir with lights|season|1|1|380|b||mk:sap-fir 1,stardust 1;in:w|6.5 6.5 0 3 3 4 W/2 2 4 12 12 7 G^/3 3 9 10 10 7 G^/4.5 4.5 14 7 7 8 G^/7 7 21 2 2 2.5 y*/3 12 5.5 1.5 1.5 1.5 r*/12 5 5.5 1.5 1.5 1.5 b*/9 11 10 1.5 1.5 1.5 y*/11 8 10 1.5 1.5 1.5 i*/7 10 15 1.3 1.3 1.3 c*
kite|Kite on a string|season|1|1|140|o|rbyv|mk:branch 2,reed 2;in:pa|6 6 0 4 4 1.5 S/7.6 7.6 1.5 .8 .8 20 x/4 8 21 8 .8 4 1/2.5 8 25 11 .8 4 1/5 8 29 6 .8 4 1/7.4 8.8 21 1.2 .3 12 x/7 8 18 2 .6 2 y
lamppost|Lamp post|light|1|1|180|o|kGbR|mk:stone 4,wood 1|5.5 5.5 0 5 5 2 1/7 7 2 2 2 18 1/5 5 20 6 6 6 f*/4 4 26 8 8 1.5 1/6.5 6.5 27.5 3 3 1.5 1
stonelamp|Stone lantern|light|1|1|150|o||mk:stone 5|4 4 0 8 8 2 S/6 6 2 4 4 5 s/4 4 7 8 8 1.5 s/5 5 8.5 6 6 4.5 f*/2.5 2.5 13 11 11 4 S^
torch|Garden torch|light|1|1|55|o||mk:branch 2,reed 1|7 7 0 2 2 11 W/6 6 11 4 4 2 S/6.6 6.6 13 2.8 2.8 4 o*/7.3 7.3 17 1.4 1.4 2 y*
stringlights|Party lights|light|2|1|220|o||mk:branch 4,clay 2|1 7 0 2 2 22 W/29 7 0 2 2 22 W/3 7.6 19 26 .8 .5 k/5 7 16.5 2 2 2.5 y*/10 7 16 2 2 2.5 r*/15 7 15.6 2 2 2.5 c*/20 7 16 2 2 2.5 i*/25 7 16.5 2 2 2.5 l*
jarlamp|Firefly jar|light|1|1|90|b||mk:clay 1,reed 1|5 5 0 6 6 8 c~/5 5 8 6 6 1.5 W/6 6 2 1.3 1.3 1.3 f*/8.6 7 4 1.3 1.3 1.3 f*/7 9 5.5 1.3 1.3 1.3 f*
lavalamp|Blob lamp|light|1|1|240|b|rvCo||5 5 0 6 6 4 X/5.5 5.5 4 5 5 11 1~*/6.5 6.5 5 3 3 3 y*/7 7 10 2 2 2 y*/5.8 5.8 15 4.4 4.4 2.5 X
moonlamp|Moon lamp|light|1|1|760|b|||5 5 0 6 6 2 W/7 7 2 2 2 3 W/4 4 5 8 8 8 f*/6 12 9 2 .3 2 y*/9.5 12 6.5 1.5 .3 1.5 y*
mushlamp|Mushroom lamp|light|1|1|170|b|rvbo|mk:mushroom 3,clay 1|6 6 0 4 4 6 n/3 3 6 10 10 4 1*/4.5 4.5 10 7 7 2.5 1*/5 13 7.5 2 .3 2 x/10 13 7 1.5 .3 1.5 x/7 7 12.5 2 2 .3 x
cloudlamp|Cloud lamp|light|1|1|620|b|||7.4 7.4 0 1.2 1.2 14 X/5.5 5.5 0 5 5 1 X/2 4 14 12 8 5 x*/4 5 19 7 6 3 x*/1 6 15 3 5 3 x*
lighthouse|Lighthouse|show|2|2|5200|o|rbCo||4 4 0 24 24 4 S/6 6 4 20 20 12 x/7 7 16 18 18 11 1/8 8 27 16 16 11 x/9 9 38 14 14 9 1/7 7 47 18 18 2 S/11 11 49 10 10 8 f*/9 9 57 14 14 7 1^/13 26 4 6 .5 9 W/14 25 20 4 .4 4 c/14 24 31 4 .4 4 c
sundial|Sundial|garden|1|1|200|o||mk:stone 5|3 3 0 10 10 3 s/5 5 3 6 6 4 s/3 3 7 10 10 1.5 Xo/7.5 4 8.5 1 7 1 Y/7.5 4 9.5 1 3.5 2.5 Y
flagpole|Flag pole|show|1|1|160|o|rbygvok|mk:wood 2,reed 2|5.5 5.5 0 5 5 1.5 s/7.3 7.3 1.5 1.4 1.4 30 x/8.7 7.6 22 10 .7 7 1/8.7 7.5 24.5 10 .9 2 x/7 7 31.5 2 2 2 Y
crate|Wooden crate|home|1|1|45|b||mk:wood 1|2 2 0 12 12 11 w/2 14 0 12 .3 2 W/2 14 9 12 .3 2 W/14 2 0 .3 12 2 W/14 2 9 .3 12 2 W/7 14 2 2 .3 7 W
barrel|Barrel|home|1|1|75|b||mk:wood 2|3 3 0 10 10 12 wo/2.8 2.8 2 10.4 10.4 1.4 So/2.8 2.8 8.5 10.4 10.4 1.4 So/4 4 12 8 8 .4 Wo
basket|Reed basket|home|1|1|50|b||mk:reed 3|3 3 0 10 10 7 N/2.6 2.6 6 10.8 10.8 1.5 p/4 4 7.4 4 4 2.5 r/8 5 7.4 4 4 2.5 l/6 8 7.4 4 4 2.5 o
chest|Treasure chest|home|1|1|330|b|wbrv|mk:wood 5,stone 3|1 3 0 14 10 6 1/1 3 6 14 10 4 1/1 13 5.4 14 .4 1.2 Y/7 13 4 2 .7 3.4 y/3 13 0 1.4 .4 10 Y/11.6 13 0 1.4 .4 10 Y
plantpot|Leafy pot|green|1|1|70|b|txbyi|mk:clay 2|5 5 0 6 6 5 1o/6 6 4.8 4 4 .5 e/6.5 6.5 5 3 3 9 G/3.5 7 8 4 3 4 g/9 6 9 4 3 4 g/6 3.5 11 4 3 4 l/6 9 10 4 4 5 g
cactus|Cactus|green|1|1|85|b|toxC|mk:clay 2|4.5 4.5 0 7 7 5 1o/6 6 5 4 4 13 G/2.5 7 9 3.5 2 2 G/2.5 7 11 2 2 4 G/10 7 7 3.5 2 2 G/11.5 7 9 2 2 5 G/7 7 18 2 2 2 i
bonsai|Tiny old tree|green|1|1|280|b|bktC|mk:clay 2,wood 1|3 4 0 10 8 3 1/4 5 2.8 8 6 .6 e/7 7 3 2 2 5 W/5 7 7 3 2 2 W/2.5 5 9 6 6 4 G/8 6 10 5 5 3.5 g/5 6 13 5 5 3 g
fernpot|Hanging fern|green|1|1|110|b||mk:branch 3,reed 2|3 7 0 2 2 24 W/3 7 24 8 2 1.5 W/9.4 7.6 17 .8 .8 7 X/7 5 12 6 6 5 t/6 4 15 8 8 3 g/5 8 10 2 3 6 g/12 6 9 2 3 7 G/9 10 9 3 2 7 l
sunpot|Sunflower pot|green|1|1|95|b|tby|mk:clay 2|5 5 0 6 6 5 1o/7.4 7.4 5 1.2 1.2 11 G/4.5 7 8 3 2 1 g/9 7.5 10 3 2 1 g/4.5 7.6 14 7 2 7 y/6 9.6 15.5 4 .5 4 W
herbbox|Herb box|green|2|1|160|b|wxt|mk:wood 2,mint 1|1 4 0 30 8 6 1/2 5 5.6 28 6 .6 e/3 6 6 5 4 5 g/9 6 6 5 4 7 G/15 6 6 5 4 4 l/21 6 6 5 4 6 g/23 7 12 1.5 1.5 1.5 v/10 7 13 1.5 1.5 1.5 x
globe|Globe|home|1|1|350|b|||4.5 4.5 0 7 7 1.5 W/7 7 1.5 2 2 3 W/3 7.5 5 1 1 11 Y/4 4 5 8 8 8 b/5 12 8 3 .3 3 g/9 12 6 2.5 .3 2.5 g/12 5 9 .3 4 2.5 g/5 6 13 4 3 .3 x
aquarium|Aquarium|home|2|1|780|i|||1 2 0 30 11 7 W/2 3 7 28 9 12 c~/2 3 7 28 9 1.5 n/6 6 8.5 1.5 1.5 7 g/22 7 8.5 1.5 1.5 5 G/10 7 13 5 1.5 3 o/18 6 10.5 4 1.5 2.5 y/1 2 19 30 11 1.5 K
bookcase|Big bookcase|home|2|1|460|i|wWxbg|mk:wood 8|1 2 0 30 8 28 1/2.5 9.4 2 27 .8 7 2/2.5 9.4 11 27 .8 7 2/2.5 9.4 20 27 .8 6.5 2/3 9.8 2 3 .8 6 r/6.5 9.8 2 2.5 .8 5 b/9.5 9.8 2 4 .8 6 y/15 9.8 2 2.5 .8 5.5 g/22 9.8 2 6 .8 4 v/3 9.8 11 5 .8 4 C/11 9.8 11 2.5 .8 6 o/14 9.8 11 2.5 .8 5 x/18 9.8 11 3 .8 6 r/24 9.8 11 4 .8 5.5 b/4 9.8 20 2.5 .8 5.5 x/8 9.8 20 5 .8 4.5 i/20 9.8 20 3 .8 6 y/25 9.8 20 2.5 .8 5 g
fireplace|Fireplace|home|2|1|980|i|tsx|mk:stone 12,clay 4|1 2 0 30 9 17 1/0 1 17 32 11 2 W/8 11 0 16 .4 12 k/10 10 0 12 2 2 W/12 10.4 2 3 1.5 5 o*/16 10.4 2 4 1.5 7 y*/7 2 19 18 7 10 1/4 4 19 3 3 5 b/25 4 19 3 3 3 y
granclock|Tall clock|home|1|1|540|i|Wrk||3 3 0 10 9 4 1/4 4 4 8 7 15 1/3 3 19 10 9 9 1/4.5 12 20.5 7 .4 6 x/7.7 12.4 23 .7 .2 3 k/7.7 12.4 23 2.5 .2 .7 k/6 11 6 4 .4 10 c/7.3 11.4 7 1.4 .3 7 Y/3 3 28 10 9 3 1A
oldtv|Old TV|home|1|1|400|i|orCw||3 4 0 2 2 4 W/11 4 0 2 2 4 W/3 10 0 2 2 4 W/11 10 0 2 2 4 W/1 3 4 14 10 11 1/2.5 13 5.5 8.5 .4 8 c*/12 13 10.5 2 .5 2 x/12 13 7 2 .5 2 x/5 7 15 .7 .7 7 X/9.5 7 15 .7 .7 6 X
computer|Computer desk|home|2|1|690|i|xwk||1 3 9 30 12 2 1/2 4 0 2 10 9 1/20 4 0 10 10 9 1/6 5 11 10 1.5 2 K/5 4.6 13 13 1.5 9 K/6 6.1 14 11 .3 7 c*/6 11 11 9 3 .8 X/17 11 11 2 3 .8 X/21 14 2 8 .4 3 2/22 5 11 6 5 5 r
arcade|Game machine|play|1|1|850|b|vrbC||3 3 0 10 11 11 1/3 3 11 10 6 15 1/3.6 9 14 8.8 .4 7 k/4.6 9.4 15 3 .2 3 l*/8.6 9.4 17 2 .2 2 i*/3 9 11 10 5 1.5 k/5 11 12.5 1 1 2 r/9 11 12.5 1.4 1.4 .6 y/3 9 22 10 1.5 4 f*
chessbench|Board game table|play|1|1|260|b||mk:wood 3,stone 2|6 6 0 4 4 8 W/2 2 8 12 12 1.5 p/3 3 9.5 5 5 .2 W/8 8 9.5 5 5 .2 W/4 9 9.7 1.6 1.6 3 x/10 4 9.7 1.6 1.6 3 k/9 10 9.7 1.6 1.6 2 k/5 5 9.7 1.6 1.6 2 x
teddy|Big soft bear|play|1|1|300|b|wixc|mk:reed 8|4 5 0 3 7 3 1/9 5 0 3 7 3 1/4 4 2 8 6 7 1/4 3.6 9 8 7 7 1/3.6 5 15 3 2 3 1/9.4 5 15 3 2 3 1/6.5 10.6 10 3 .8 2.5 n/5.4 10.6 13 1 .3 1 k/9.6 10.6 13 1 .3 1 k/2 6 5 2 3 4 1/12 6 5 2 3 4 1
toyrobot|Toy robot|play|1|1|270|b|sCr|mk:stone 4,clay 2|5 6 0 2.5 4 4 K/8.5 6 0 2.5 4 4 K/4 5 4 8 6 7 1/5 6 11 6 5 5 1/6 11 13 1.3 .4 1.3 y*/8.8 11 13 1.3 .4 1.3 y*/7.6 8 16 .8 .8 3 r/2 6.5 6 2 3 4 K/12 6.5 6 2 3 4 K/6 11 6 4 .3 3 r
toyrocket|Toy rocket|play|1|1|320|b|xry|mk:clay 4,stone 3|5 5 2 6 6 14 1/5 5 16 6 6 6 r^/3 7 0 2 2 6 r/11 7 0 2 2 6 r/7 11 0 2 2 6 r/6.8 11 11 2.4 .4 2.4 c/6 6 0 4 4 2 K
trainset|Train set|play|2|2|660|b||mk:wood 4,stone 4|1 1 0 30 30 1.5 g/4 4 1.5 24 2.5 .5 W/4 25.5 1.5 24 2.5 .5 W/4 4 1.5 2.5 24 .5 W/25.5 4 1.5 2.5 24 .5 W/8 24.6 2 6 4 4 r/9 25 6 2 3 2 k/15 24.8 2 5 3.6 3 y/21 24.8 2 5 3.6 3 b/12 10 1.5 8 8 4 E/13.5 11.5 5.5 5 5 3 G/9 17 1.5 2 2 5 G
blockpile|Building blocks|play|1|1|80|b||mk:wood 1,clay 1|3 3 0 5 5 5 r/8.5 4 0 5 5 5 b/4 9 0 5 5 5 y/5.5 5.5 5 5 5 5 g/9.5 10 0 4 4 4 v
easel|Painting easel|play|1|1|210|b|cygi|mk:wood 3|4 9 0 1.4 1.4 22 W/10.6 9 0 1.4 1.4 22 W/7.3 3 0 1.4 1.4 18 W/2.5 10.4 8 11 .8 10 x/3.5 11.2 12 9 .3 5 1/3.5 11.2 9 9 .3 3 g/9.5 11.5 14 2 .2 2 y
piano|Piano|music|2|1|1300|i|kWxr|sound:piano|1 2 0 30 9 19 1/1 11 7 30 5 2.5 1/2 11.2 9.5 28 4.4 .7 x/4 11.2 10.1 1.2 2.6 .5 k/7 11.2 10.1 1.2 2.6 .5 k/12 11.2 10.1 1.2 2.6 .5 k/15 11.2 10.1 1.2 2.6 .5 k/18 11.2 10.1 1.2 2.6 .5 k/23 11.2 10.1 1.2 2.6 .5 k/26 11.2 10.1 1.2 2.6 .5 k/1 14 0 2 2 7 1/29 14 0 2 2 7 1/10 11 12 12 .5 5 x
guitar|Guitar|music|1|1|290|b|orbk|mk:wood 4,reed 2;sound:pluck|4 7 0 8 3 7 1/5 7 7 6 3 5 1/7 7.6 12 2 1.6 11 W/6.4 7.4 22 3.2 2 3 k/6.6 10 5 2.8 .2 2.8 k
drums|Drum kit|music|2|1|740|b|rbyk|sound:drum|10 3 0 12 9 11 1/11.5 12 1.5 9 .4 8 x/2 5 5 8 8 5 1o/2 5 10 8 8 .5 xo/5 8 0 1.5 1.5 5 X/23 4 6 7 7 4 1o/23 4 10 7 7 .5 xo/26 7 0 1.5 1.5 6 X/3 2 17 8 7 .8 Yo/6.5 4.5 0 1 1 17 X/22 2 19 8 7 .8 Yo/25.5 4.5 0 1 1 19 X
xylo|Chime bars|music|1|1|230|b||mk:wood 2,stone 3;sound:bell|1 4 5 14 1.5 2 W/1 11 5 14 1.5 2 W/2 4 0 1.5 1.5 5 W/12.5 11 0 1.5 1.5 5 W/2 11 0 1.5 1.5 5 W/2 2.5 7 2 11 1 r/4.5 3 7 2 10 1 o/7 3.5 7 2 9 1 y/9.5 4 7 2 8 1 g/12 4.5 7 2 7 1 b
gramo|Record player|music|1|1|520|b|Wrk|sound:record|3 3 0 10 10 7 1/4 4 7 8 8 .7 ko/7 7 7.7 2 2 .3 r/11 3 7 1.5 1.5 6 Y/7 1 12 7 5 3 Y/6 5 11 8 3 6 y
musicbox|Music box|music|1|1|190|b|vibC|mk:wood 2,stardust 1;sound:box|3 4 0 10 8 6 1/3 3 6 10 1.5 8 1/4 5 6 8 6 .4 Y/7 7 6.4 2 2 5 i/6 6.6 10 4 2.6 1 i/13 7 2 2.5 1 1 Y
stove|Wood stove|cook|1|1|350|b|Krx|mk:stone 6,clay 2|2 2 0 12 11 12 1/1.5 1.5 12 13 12 1 k/4 13 3 8 .4 5 o*/3.5 13 8.6 9 .5 .8 X/11 3 13 2.5 2.5 12 k/4 5 13 5 5 4 r
fridge|Round fridge|cook|1|1|600|i|cryxi||2 2 0 12 11 25 1/2 13 15 12 .4 .6 2/11 13 8 1 .8 6 X/11 13 17 1 .8 5 X/4 13.2 19 2 .3 2 y/7 13.2 21 2 .3 2 r
sink|Kitchen sink|cook|1|1|280|i|xwb||1 2 0 14 12 10 1/1 2 10 14 12 1.5 X/4 5 11.3 8 6 .4 S/7.4 3 11.5 1.2 1.2 5 S/7.4 3 16 1.2 4 1.2 S/2.5 14 2 5 .3 7 2/8.5 14 2 5 .3 7 2
counter|Kitchen counter|cook|1|1|200|i|xwb|mk:wood 3|1 2 0 14 12 10 1/1 2 10 14 12 1.5 W/2.5 14 1.5 11 .3 3.5 2/2.5 14 5.8 11 .3 3 2/3 4 11.5 6 4 1 p/10 5 11.5 3 3 4 r
kettle|Tea table|cook|1|1|180|b|Crb|mk:wood 2,clay 2|6.5 6.5 0 3 3 8 W/2 2 8 12 12 1.5 wo/4 5 9.5 5 5 4 1/9 6.5 11 2 2 1.5 1/5.6 6.6 13.5 1.8 1.8 1 k/10 9 9.5 2.5 2.5 2.5 x
cakestand|Cake stand|cook|1|1|250|b|xyi||5 5 0 6 6 1 1/7 7 1 2 2 7 1/2.5 2.5 8 11 11 1 1o/4.5 4.5 9 7 7 4 i/4.5 4.5 13 7 7 1.2 x/7 7 14.2 2 2 2 r
tub|Bathtub|cook|2|1|720|b|xcik||2 2 2 28 12 8 1/4 4 9.4 24 8 .8 c/3 3 0 3 2 2 Y/26 3 0 3 2 2 Y/3 11 0 3 2 2 Y/26 11 0 3 2 2 Y/26 7 10 1.4 1.4 5 S/8 6 10 4 4 2 x/14 7 10 5 3 1.4 x/21 5 10 3 3 2 y
toilet|The throne|cook|1|1|240|b|xiYb||5 5 0 6 8 5 1/4 5 5 8 10 1.5 1/4 2 5 8 3.5 9 1/5.5 7 6.4 5 6 .3 c/7 5.4 11 2 .4 1 Y
washstand|Mirror and basin|cook|1|1|300|i|xWC||6 5 0 4 4 9 1/2 3 9 12 9 3 1/4 5 11.8 8 5 .4 c/3 2 16 10 1 12 Y/4 3 17 8 .3 10 c/7.4 4 12 1.2 1.2 3 S
ruground|Round rug|rug|2|2|140|b|rbygviC|mk:reed 5;flat|1 1 0 30 30 .4 1o/4 4 .4 24 24 .1 xo/6 6 .5 20 20 .1 1o/12 12 .6 8 8 .1 xo
rugstripe|Striped rug|rug|2|3|170|b|bryigvk|mk:reed 6;flat|1 1 0 30 46 .4 x/1 5 .4 30 6 .1 1/1 17 .4 30 6 .1 1/1 29 .4 30 6 .1 1/1 41 .4 30 4 .1 1
rugstar|Star rug|rug|2|2|230|b|Bvkr|flat|1 1 0 30 30 .4 1/5 13 .4 22 6 .1 y/13 5 .4 6 22 .1 y/9 9 .5 14 14 .1 y
rugcheck|Checkered rug|rug|3|3|360|b|krbgC|flat|1 1 0 46 46 .4 x/1 1 .4 11 11 .1 1/24 1 .4 11 11 .1 1/12 12 .4 12 12 .1 1/35 12 .4 12 12 .1 1/1 24 .4 11 11 .1 1/24 24 .4 11 11 .1 1/12 35 .4 12 12 .1 1/35 35 .4 12 12 .1 1
rugmoon|Moon rug|rug|2|2|260|b|BkV|flat|1 1 0 30 30 .4 1o/8 7 .4 14 18 .1 fo/13 7 .5 12 15 .1 1o/24 22 .5 2 2 .1 y/6 24 .5 2 2 .1 y
ruggrass|Grass rug|rug|2|2|120|b||mk:reed 4;flat|1 1 0 30 30 1 g/5 6 1 1 1 1.4 G/14 20 1 1 1 1.4 G/24 9 1 1 1 1.4 l/20 25 1 2 2 1 x/9 14 1 2 2 1 y
doormat|Doormat|rug|1|1|35|b|wrbg|mk:reed 2;flat|1 4 0 14 9 .5 1/3 6 .5 10 1.5 .1 x/5 9 .5 6 1.5 .1 x
beanbag|Beanbag|rest|1|1|190|b|vrbgyoi|mk:reed 5;sit:5|2 2 0 12 12 5 1/3 2 5 10 6 5 1/4 7 5 8 6 1 3
cushions|Pile of pillows|rest|1|1|130|b||mk:reed 4;sit:4|2 2 0 11 10 3 r/4 5 0 11 10 2.8 b/3 3 3 9 9 3 y/6 4 6 7 7 3 i
bunk|Bunk bed|rest|1|2|880|i|wxbg|mk:wood 12;bed|1 1 0 2 2 26 1/13 1 0 2 2 26 1/1 29 0 2 2 26 1/13 29 0 2 2 26 1/1 1 5 14 30 3 1/2 3 8 12 26 1.5 b/3 4 9.5 8 5 1.5 x/1 1 18 14 30 3 1/2 3 21 12 26 1.5 r/3 4 22.5 8 5 1.5 x/15 23 3 1 1.2 20 W/15 28 3 1 1.2 20 W
coatrack|Coat stand|home|1|1|150|i||mk:branch 5|5 5 0 6 6 1.5 W/7.2 7.2 1.5 1.6 1.6 22 W/4 7 19 8 2 1.4 W/7 4 17 2 8 1.4 W/2.5 6.4 10 3 3.5 9 y/5.8 5.8 23.5 4.4 4.4 2.5 r
laundry|Washing line|garden|2|1|130|o||mk:branch 4,reed 2|1 7 0 2 2 19 W/29 7 0 2 2 19 W/3 7.7 17.5 26 .6 .5 x/5 7.5 9 5 .9 8.5 r/12 7.5 12 3 .9 5.5 x/16 7.5 12 3 .9 5.5 y/21 7.5 8 6 .9 9.5 b
jukebox|Jukebox|music|1|1|1100|b|roC|sound:juke|2 3 0 12 10 20 1/3.5 3 20 9 10 4 1/4 13 12 8 .4 8 f*/5 13.4 13 6 .3 1 1/5 13.4 15.5 6 .3 1 1/3 13 1 1.4 .4 19 y*/11.6 13 1 1.4 .4 19 y*/5 13 2 6 .4 8 k
neon|Neon palm|light|1|1|440|b|iCyv||4 6 0 8 4 2 k/7.4 7.4 2 1.2 1.2 12 l*/3 7.4 15 5 1.2 1.2 1*/8 7.4 15 5 1.2 1.2 1*/2 7.4 12 1.2 1.2 3 1*/12.8 7.4 12 1.2 1.2 3 1*/5 7.4 17 6 1.2 1.2 1*
snowglobe|Snow globe|show|1|1|480|b|Wrb||3 3 0 10 10 4 1o/4 4 4 8 8 9 c~/4.5 4.5 4 7 7 1.5 x/6 6 5.5 2 2 2 W/5 5 7 4 4 4 G^/9 8 5.5 2 2 2 r
skytower|Weather tower|show|2|2|500|o|cxvi|work:5000;verb:Weather;line:You choose the weather of the day.|4 4 0 24 24 4 S/9 9 4 14 14 20 1/8 8 24 16 16 2 2/10 10 26 12 12 12 3/8 8 38 16 16 2 2/14 14 40 4 4 5 X/17 9 45 9 9 8 f*/5 12 45 17 9 5 x/9 11 50 9 8 4 x/13 23 4 6 .5 10 W/14 23 15 4 .4 5 f*/14 22 29 4 .4 5 f*
balloon|Hot-air balloon|show|2|2|500|o|robv|work:12000;verb:Fly;line:See your whole island from above and land where you like.|6 6 0 20 20 1.5 W/11 11 2 10 10 7 w/10.5 10.5 8.5 11 11 1.5 E/11 11 10 .8 .8 9 e/20.2 11 10 .8 .8 9 e/11 20.2 10 .8 .8 9 e/20.2 20.2 10 .8 .8 9 e/10 10 19 12 12 4 3/6 6 23 20 20 6 1/3 3 29 26 26 8 x/3 3 37 26 26 6 1/6 6 43 20 20 6 1/10 10 49 12 12 3 3
dreamgate|Dream gate|show|2|1|500|o|vbiC|work:25000;verb:Dream;line:Walk into any season and any hour, without tea.|0 3 0 9 10 4 S/23 3 0 9 10 4 S/1.5 4.5 4 6 7 22 1/24.5 4.5 4 6 7 22 1/7.5 7.5 1 17 1.5 25 v*~/0 3.5 26 32 9 5 2/5 4 31 22 8 4 1/13 5 35 6 6 6 y*
starfountain|Star fountain|show|2|2|500|o|bvCi|work:50000;verb:Look;line:A present swims in it every day.|1 1 0 30 30 5 X/3.5 3.5 4.7 25 25 .6 c/11 11 5 10 10 7 1/7 7 12 18 18 3 X/8.5 8.5 14.8 15 15 .5 c/13 13 15 6 6 8 1/14.5 14 23 3 4 4 Y/9 14 29 14 4 4 y*/13 14 25 6 4 12 y*/5 5 5 2 2 9 c~/25 25 5 2 2 9 c~/25 5 5 2 2 9 c~/5 25 5 2 2 9 c~
goldtree|Golden tree|show|2|2|500|o||work:100000;verb:Look;line:Every day it drops something made of solid gold.|6 6 0 20 20 2 G/8 8 2 16 16 1 l/13 13 3 6 6 15 O/4 4 18 24 24 3 Y/3 3 21 26 26 6 y/6 6 27 20 20 2 Y/5 5 29 22 22 5 y/9 9 34 14 14 2 Y/8 8 36 16 16 5 y/12 12 41 8 8 5 y*/6 29 22 3 1 3 f*/20 29 24 3 1 3 f*/29 8 23 1 3 3 f*/29 20 21 1 3 3 f*
goldcup|Gold cup|show|1|1|950|b|||4 4 0 8 8 3 k/6.5 6.5 3 3 3 3 Y/4.5 4.5 6 7 7 6 y/2.5 7 8 2 2 3.5 Y/11.5 7 8 2 2 3.5 Y/5.5 5.5 12 5 5 .3 Y
planetlamp|Solar system|show|1|1|1700|b|||5 5 0 6 6 2 k/7.4 7.4 2 1.2 1.2 13 Y/5.5 5.5 13 5 5 5 y*/1 7.4 11 6.4 1 .8 Y/0 6.4 11 3 3 3 b/12 7.4 14 2 1 .8 Y/13 6.4 13.5 2.5 2.5 2.5 r/7.4 12 9 1 3 .8 Y/6 13 8 3.4 3.4 3.4 o
popcornbox|Popcorn machine|cook|1|1|580|b|ry||3 3 0 10 10 9 1/3.6 3.6 9 8.8 8.8 10 c~/4 4 9 8 8 4 n/3 3 19 10 10 2.5 1/5 13 3 6 .3 3 x/6 6 14 3 3 2 S
hotdogstand|Snack stall|cook|2|1|860|o|rgboi|mk:wood 10,clay 4|2 4 0 28 9 10 w/1 3 10 30 11 1.5 p/2 5 11.5 1.5 1.5 15 W/28.5 5 11.5 1.5 1.5 15 W/0 1 26 32 15 3 1/0 1 29 32 12 2 x/6 6 11.5 4 4 3 y/13 6 11.5 5 4 2 r/22 6 11.5 4 4 4 b/8 13 2 16 .3 6 x
stage|Little stage|music|3|2|1900|o|rvb||1 1 0 46 30 5 w/2 1 5 2 2 24 W/44 1 5 2 2 24 W/2 1 29 44 2 2 W/3 2 7 8 1.5 22 1/37 2 7 8 1.5 22 1/11 2 23 26 1.5 6 1/20 28 5 1 1 11 k/19.4 27.6 16 2.2 2.2 2.5 K/6 26 5 3 3 2 f*/39 26 5 3 3 2 f*
clocktower|Clock tower|show|2|2|4600|o|tsxb||4 4 0 24 24 5 S/6 6 5 20 20 26 1/4 4 31 24 24 14 x/3 3 45 26 26 12 W^/9 28 33 14 .5 10 f*/15.4 28.5 37 1.2 .3 5 k/15.4 28.5 37 4 .3 1.2 k/28 9 33 .5 14 10 f*/28.5 15.4 37 .3 1.2 5 k/13 26 5 6 .5 9 W/14 26 20 4 .4 5 c
greenhouse|Greenhouse|garden|3|2|3200|o|xCG||1 1 0 46 30 3 1/2 2 3 44 28 14 c~/1 1 17 46 30 10 c~A/1 1 3 1.5 1.5 14 1/45 1 3 1.5 1.5 14 1/1 29 3 1.5 1.5 14 1/45 29 3 1.5 1.5 14 1/20 30.6 0 8 .5 15 1/6 6 3 6 6 9 G/18 6 3 6 6 7 g/32 8 3 8 8 11 G/8 18 3 6 6 5 i/34 20 3 6 6 5 y`.split('\n').forEach(l => { const p = l.split('|'); add(p[0], p[1], p[2], +p[3], +p[4], +p[5], p[6], p[7], p[8], p[9]); });

  // Five furniture families, eight pieces each. a wood, b dark parts, k knobs, 1 the color you choose.
  const set = (id, name, a, b, k, cols, f, mk) => {
    const p = (i, n, cat, w, d, pr, ex, m) => add(id + i, name + ' ' + n, cat, w, d, Math.round(pr * f / 10) * 10, 'b', cols, ex, m.replace(/ a(?=[\/*o]|$)/g, ' ' + a).replace(/ q(?=[\/*o]|$)/g, ' ' + b).replace(/ j(?=[\/*o]|$)/g, ' ' + k));
    p('chair', 'chair', 'rest', 1, 1, 90, 'sit:8' + (mk ? ';mk:' + mk + ' 2' : ''), '3 3 0 2 2 6 q/11 3 0 2 2 6 q/3 11 0 2 2 6 q/11 11 0 2 2 6 q/3 3 6 10 10 1.5 a/3.6 4.6 7.5 8.8 8 1 1/3 3 7.5 10 1.6 9 a/5 4.6 10 6 .5 5 1');
    p('table', 'table', 'home', 1, 1, 130, mk ? 'mk:' + mk + ' 3' : '', '2 2 0 2 2 9 q/12 2 0 2 2 9 q/2 12 0 2 2 9 q/12 12 0 2 2 9 q/1 1 9 14 14 1.5 a/4 4 10.5 8 8 .3 1/6.5 6.5 10.8 3 3 3 j');
    p('desk', 'desk', 'home', 2, 1, 240, mk ? 'mk:' + mk + ' 5' : '', '2 4 0 2 2 9 q/2 12 0 2 2 9 q/20 4 0 10 10 9 a/21 14 1.5 8 .4 3 1/21 14 5.3 8 .4 3 1/1 3 9 30 12 1.5 a/5 5 10.5 7 5 .8 x/24 5 10.5 3 3 5 j');
    p('bed', 'bed', 'rest', 1, 2, 320, 'bed' + (mk ? ';mk:' + mk + ' 7' : ''), '1 1 0 14 30 4 a/1 1 4 14 2.5 8 a/3 3.5 5.5 10 .5 5 1/2 4 4 12 26 2.5 x/2 13 6.5 12 17 1 1/1.6 13 3 .5 17 4 1/13.9 13 3 .5 17 4 1/3.5 5 6.5 9 5 2 x/1 30 4 14 1 2 a');
    p('sofa', 'sofa', 'rest', 2, 1, 360, 'sit:7' + (mk ? ';mk:' + mk + ' 6,reed 4' : ''), '2 3 0 2 2 2 q/28 3 0 2 2 2 q/2 12 0 2 2 2 q/28 12 0 2 2 2 q/1 2 2 30 13 3.5 a/1 2 5.5 30 3 9 1/1 2 5.5 3.5 13 5 1/27.5 2 5.5 3.5 13 5 1/4.7 5 5.5 11 9.5 2 3/16 5 5.5 11 9.5 2 3');
    p('shelf', 'shelf', 'home', 1, 1, 210, mk ? 'mk:' + mk + ' 4' : '', '1 3 0 14 9 25 a/2.3 11.4 2 11.4 .8 6.5 q/2.3 11.4 10 11.4 .8 6.5 q/2.3 11.4 18 11.4 .8 5.5 q/3 11.8 2 2.5 .8 5.5 1/6 11.8 2 2 .8 4.5 x/9.5 11.8 2 3.5 .8 3.5 j/3.5 11.8 10 4 .8 3 j/9 11.8 10 2 .8 5.5 1/11.3 11.8 10 2 .8 5 x/4 11.8 18 6 .8 3 1');
    p('drawer', 'dresser', 'home', 1, 1, 230, mk ? 'mk:' + mk + ' 5' : '', '1 2 0 14 12 12 a/2.4 14 1 11.2 .5 3 1/2.4 14 4.6 11.2 .5 3 1/2.4 14 8.2 11.2 .5 3 1/7 14.5 2 2 .5 1 j/7 14.5 5.6 2 .5 1 j/7 14.5 9.2 2 .5 1 j/4 5 12 3 3 5 j');
    p('lamp', 'lamp', 'light', 1, 1, 150, mk ? 'mk:' + mk + ' 2,clay 1' : '', '4.5 4.5 0 7 7 1.5 q/7.2 7.2 1.5 1.6 1.6 14 a/3.5 3.5 15 9 9 7 1*/4.5 4.5 22 7 7 1 q');
  };
  // ✏️ EDIT: the furniture families: name, wood, dark parts, knobs, colors to choose, how expensive
  set('drift', 'Driftwood', 'p', 'N', 'c', 'cxiglo', 1, 'wood'); set('jelly', 'Jelly', '1', '2', 'x', 'irgcvy', 1.7); set('moss', 'Mossy', 'W', 'e', 'y', 'gGloy', 1.4, 'wood'); set('cloud', 'Cloud', 'x', 'X', 'c', 'cxiyl', 2.4); set('night', 'Midnight', 'B', 'k', 'y', 'vybrC', 3.4);

  // Fences, hedges and walls join with their neighbors by themselves: a post, and one arm for every side with a friend
  const JOIN = { fence: ['Wooden fence', 25, 'wxgb', 'wood 1', '6.5 6.5 0 3 3 10 1', 'x 4 1.4 2 1|x 7.5 1.4 2 1'], picket: ['White fence', 40, 'xiyc', '', '6 6 0 4 4 11 1/6.5 6.5 11 3 3 1.5 1', 'x 3 1 1.5 1|x 8 1 1.5 1|p 1 1.2 9 1'], hedge: ['Hedge', 45, '', 'reed 2', '4 4 0 8 8 11 G/5 5 11 6 6 .5 g', 'f 0 8 11 G|f 11 6 .5 g'], rope: ['Rope fence', 30, 'Wx', 'branch 2', '6.8 6.8 0 2.4 2.4 9 1', 'x 6 .9 1 n'], stonewall: ['Stone wall', 60, '', 'stone 2', '4.5 4.5 0 7 7 9 s/4 4 9 8 8 1.5 S', 'f 0 6 7.5 s|f 7.5 7 1.2 S'], brickwall: ['Brick wall', 80, 'txb', 'clay 2', '4.5 4.5 0 7 7 13 1/4 4 13 8 8 1.5 x', 'f 0 5 11 1|f 11 6 1.2 x'] };
  for (const id in JOIN) { const j = JOIN[id]; add(id, j[0], 'edge', 1, 1, j[1], 'o', j[2], j[3] ? 'mk:' + j[3] : '', j[4]); BY[id].join = true; }
  // mask: 1 = -x, 2 = +x, 4 = -y, 8 = +y
  function joined(id, mask) {
    const j = JOIN[id]; let m = j[4];
    j[5].split('|').forEach(a => { const [t, z, th, h, c] = a.split(' '), e = 8 - th / 2; for (let k = 0; k < 4; k++) if (mask >> k & 1) { if (t === 'p') { [2, 13].forEach(q => { const v = k % 2 ? q > 8 ? 13 : 11 : q > 8 ? 4 : 1.5; m += k < 2 ? `/${v} ${e + .6} ${z} 1.6 ${th} ${h} ${c}` : `/${e + .6} ${v} ${z} ${th} 1.6 ${h} ${c}`; }); } else m += k === 0 ? `/0 ${e} ${z} 8 ${th} ${h} ${c}` : k === 1 ? `/8 ${e} ${z} 8 ${th} ${h} ${c}` : k === 2 ? `/${e} 0 ${z} ${th} 8 ${h} ${c}` : `/${e} 8 ${z} ${th} 8 ${h} ${c}`; } });
    return m;
  }

  // ---- Buildings ----
  // a wall, b roof, c door, style 0 to 3. All are 3 by 3 tiles, the door is in the middle of the front.
  function house(a, b, c, style, up) {
    const h = up ? 30 : 20; let m = `3 3 0 42 38 2 S/4 4 2 40 36 ${h} ${a}/19 40 2 10 .8 15 ${c}/27 40.8 8 1 .5 1.4 y/16.5 40 0 15 6 1.6 s/7 40 9 8 .6 8 x/33 40 9 8 .6 8 x/8 40.5 10 6 .4 6 f*/34 40.5 10 6 .4 6 f*/44 10 9 .6 9 8 x/44.5 11 10 .4 7 6 f*/44 25 9 .6 9 8 x/44.5 26 10 .4 7 6 f*`;
    if (up) m += `/14 40 22 7 .6 7 x/14.8 40.5 23 5.4 .4 5 f*/27 40 22 7 .6 7 x/27.8 40.5 23 5.4 .4 5 f*`;
    const t = h + 2;
    m += [`/1 1 ${t} 46 42 17 ${b}A/8 9 ${t + 4} 6 6 16 T`, `/1 1 ${t} 46 42 18 ${b}^/34 10 ${t + 3} 6 6 14 S`, `/2 2 ${t} 44 40 4 ${b}/6 6 ${t + 4} 36 32 4 ${b}/11 11 ${t + 8} 26 22 4 ${b}/18 17 ${t + 12} 12 10 4 ${b}`, `/1 1 ${t} 46 42 17 ${b}B/33 7 ${t + 3} 6 6 15 T`][style || 0];
    return m + `/6 40 7 10 2 2 W/7 40.4 9 2 1.4 2 i/10 40.4 9 2 1.4 2 y/13 40.4 9 2 1.4 2 r`;
  }
  const MINE = [`2 5 0 28 24 22 oA/29 10 0 .8 13 13 k/3 1 0 2 2 3 W/28 27 0 2 2 3 W`, house('p', 't', 'W', 0), house('x', 'b', 'r', 0), house('n', 'R', 'g', 1, 1), house('x', 'G', 'y', 0, 1)];
  const MUSEUM = [`2 4 0 44 38 3 s/5 7 3 38 32 15 n/3 5 18 42 36 3 X/19 39 3 10 .6 12 W/7 38.6 3 4 3 15 x/37 38.6 3 4 3 15 x/6 6 21 36 34 9 CA`, `1 2 0 62 44 4 s/5 6 4 54 36 20 n/3 4 24 58 40 3 X/27 42 4 10 .6 14 W/7 42 4 4 3 20 x/17 42 4 4 3 20 x/43 42 4 4 3 20 x/53 42 4 4 3 20 x/22 44 4 20 3 2 X/4 5 27 56 38 12 CA/59 12 9 .6 9 11 c/59 28 9 .6 9 11 c`, `1 2 0 62 44 5 X/5 6 5 54 36 22 x/3 4 27 58 40 3 Y/27 42 5 10 .6 15 V/7 42 5 4 3 22 n/17 42 5 4 3 22 n/43 42 5 4 3 22 n/53 42 5 4 3 22 n/22 44 5 20 3 2 Y/4 5 30 56 38 10 CA/22 14 34 20 20 9 xo/22 14 43 20 20 10 C^/31 23 53 2 2 5 y*/59 12 10 .6 9 11 f*/59 28 10 .6 9 11 f*`];

  // text to blocks: [x, y, z, w, d, h, color letter, flags]
  const parse = m => m.split('/').map(b => { const p = b.trim().split(/\s+/); return [+p[0], +p[1], +p[2], +p[3], +p[4], +p[5], p[6][0], p[6].slice(1)]; });
  const T = { PAL, CATS, THINGS, BY, JOIN, joined, house, MINE, MUSEUM, parse };
  if (typeof module !== 'undefined') module.exports = T; else root.THINGS = T;
})(typeof window !== 'undefined' ? window : globalThis);
