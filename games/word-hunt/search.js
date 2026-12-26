// Word search: a theme a day, seven words on the list and one secret word that is only hinted at.
'use strict';
// ✏️ EDIT: the themes. "Name: words" with 4 to 8 letters each, at least nine words per theme. The last word of each theme is a secret one more often.
WH.THEMES = `In the sea: whale shark dolphin octopus crab coral seaweed turtle lobster shrimp seal starfish
On the farm: tractor chicken barn sheep horse goat farmer donkey rooster piglet scarecrow
In the kitchen: spoon kettle oven fridge plate knife recipe toaster frying sink blender
Fruit: banana cherry mango peach lemon grape apple orange melon papaya apricot kiwi
Vegetables: carrot potato onion pepper spinach broccoli lettuce pumpkin garlic radish celery
At school: pencil teacher ruler homework lesson eraser notebook chalk recess library backpack
In space: planet comet rocket galaxy orbit moon asteroid star crater eclipse telescope
Weather: thunder rainbow storm snow cloud breeze sunshine hail lightning fog frost drizzle
Sports: tennis soccer hockey swimming golf rugby archery running boxing judo volleyball
Making music: guitar piano violin trumpet drums flute harp melody rhythm singer clarinet
Birds: eagle parrot penguin robin pigeon ostrich swan flamingo raven sparrow peacock
Little crawlers: spider beetle ladybug ant wasp cricket moth snail worm bee mosquito
Colors: purple yellow orange green silver brown pink violet golden turquoise crimson
What you wear: jacket sweater scarf gloves jeans sock shirt boots skirt pajamas hoodie
Your body: elbow shoulder finger knee stomach ankle thumb neck forehead heart eyebrow
Camping: tent campfire lantern sleeping forest compass backpack torch hiking marshmallow stars
Winter: snowman icicle mittens sledge skating frozen penguin fireplace scarf cocoa blizzard
Summer: beach icecream sunburn swimming holiday lemonade picnic sandals sunscreen towel festival
In the city: traffic subway museum market skyline street statue bridge office station crossing
Jobs: doctor baker pilot plumber nurse firefighter painter lawyer farmer dentist engineer
On the move: bicycle train scooter tractor subway ferry airplane truck tram rocket helicopter
In the toolbox: hammer wrench pliers drill nail screw ladder saw tape toolbox glue sandpaper
Dessert: brownie pudding cookie cupcake waffle icecream pancake custard donut muffin cheesecake
Breakfast: cereal pancake bacon toast yogurt muffin honey omelet juice butter croissant
Forest: mushroom squirrel acorn moss owl hedgehog pinecone deer branch stream woodpecker
Desert: cactus camel oasis sand scorpion lizard dune snake mirage thirst rattlesnake
Jungle: monkey parrot tiger vine jaguar toucan snake waterfall gorilla orchid anaconda
In the castle: knight throne dungeon tower king armor banner jester queen drawbridge moat
Pirates: treasure parrot island cannon captain compass anchor hook sail map skeleton
Magic: wizard wand potion dragon unicorn spell crystal fairy goblin cauldron invisible
Solve the case: detective clue suspect footprint mystery witness secret thief alibi motive evidence
Computers: keyboard mouse screen internet software robot laptop printer folder password download
Games night: chess puzzle dice cards domino checkers memory riddle winner token scoreboard
At the movies: popcorn ticket actor screen comedy cartoon scene camera director trailer soundtrack
Around the house: window kitchen garage bedroom chimney attic basement balcony stairs bathroom roof
Garden: flower shovel bush tulip fence butterfly daisy seeds lawn watering sunflower
At the beach: bucket shell sandcastle wave towel surfing seagull umbrella pebble lifeguard palm
Baking: flour sugar butter dough oven vanilla cinnamon mixer cookie frosting chocolate
Pets: hamster kitten puppy goldfish rabbit parrot leash collar turtle guinea canary
Reptiles and frogs: lizard gecko python turtle crocodile chameleon frog iguana toad cobra salamander
Trees: willow maple birch palm cedar chestnut spruce cherry walnut pine eucalyptus
Flowers: daisy tulip rose sunflower orchid violet lily poppy lavender iris dandelion
Treasure chest: diamond ruby emerald gold pearl sapphire crown silver jewel necklace amethyst
At the airport: passport pilot suitcase runway ticket security window landing gate luggage departure
On stage: curtain actor costume spotlight ballet audience script dancer opera applause theater
Party: balloon music cake confetti dancing present candle friends games invitation surprise
Feelings: happy proud nervous excited angry curious lonely brave jealous grateful cheerful
Science class: atom magnet oxygen microscope gravity energy planet volcano fossil crystal experiment
Shapes: circle square triangle oval cube sphere cone pyramid star rectangle hexagon
Time: minute century second month calendar today clock decade hour yesterday midnight
In the mountains: summit glacier climber valley avalanche goat cliff trail cabin helmet eagle
By the river: bridge otter salmon canoe waterfall beaver stream fishing kayak pebble dragonfly
Building site: crane helmet bricks concrete ladder digger bulldozer window scaffold cement hammer
Dinosaur times: fossil jungle volcano meteor extinct giant claws swamp skeleton footprint museum
Spooky night: pumpkin ghost vampire skeleton candle witch cobweb haunted monster mummy moonlight
Circus: juggler clown acrobat trapeze ticket magician balloon tent parade unicycle tightrope
Snacks: popcorn pretzel peanut cracker chips cookie raisin granola cheese smoothie sandwich
Drinks: lemonade water cocoa milkshake smoothie juice coffee milk soda icetea
Sounds: whisper thunder splash whistle giggle knock buzz crackle echo rattle scream
Bedtime: pillow blanket dream story pajamas moonlight lullaby yawn teddy snoring nightlight`.split('\n').map(l => { const [name, w] = l.split(': '); return { name, words: w.split(' ').filter(x => x.length >= 4 && x.length <= 9) }; });
// a few days need another mix, so that no silly word shows up by accident (found by a program)
WH.SALT = /*SALT*/'0:20 3:2 4:1 7:1 9:7 10:1 13:1 14:2 15:2 17:3 18:3 19:2 21:1 22:13 25:3 26:2 27:4 29:2 30:1 31:1 32:2 33:2 35:4 37:2 38:1 40:3 41:2 42:6 48:1 49:6 52:2 53:13 58:3 60:1 61:1 62:3 64:5 67:6 68:1 70:1 71:1 72:3 73:1 74:4 78:5 79:6 82:1 83:1 84:2 85:1 86:2 87:2 90:3 93:29 95:1 96:2 97:13 100:1 101:1 105:4 108:4 113:2 114:2 115:1 118:1 119:1 120:5 121:1 122:1 123:2 124:1 125:2 126:6 129:1 131:4 132:1 133:3 136:2 138:1 139:6 141:4 143:2 144:1 145:2 146:1 147:2 150:1 153:4 154:1 157:2 159:1 160:1 161:3 165:3 166:3 167:1 168:3 169:1 170:2 174:1 175:1 177:3 179:2 180:2 183:1 185:6 186:1 188:2 189:5 190:1 191:1 194:4 196:1 197:2 199:1 200:1 202:2 203:1 205:9 207:2 210:2 211:1 213:18 215:5 216:1 218:1 220:4 221:1 223:4 225:1 226:1 228:1 229:1 230:2 231:9 233:2 234:5 235:1 236:1 237:1 240:3 243:3 245:3 246:2 248:1 249:8 251:1 252:1 254:4 257:1 258:5 259:3 260:3 262:2 263:2 266:3 273:7 275:1 276:1 277:2 278:1 280:2 281:12 283:2 287:5 290:5 292:5 294:7 295:2 298:1 302:1 303:4 305:10 309:13 310:1 315:1 317:1 318:1 319:2 320:6 321:4 325:4 326:2 327:2 330:1 331:1 332:5 333:10 334:4 335:4 336:1 337:8 338:3 344:3 345:1 347:1 348:1 349:1 350:2 351:2 353:5 354:4 357:1 359:2 362:1 364:5 365:1 367:2 369:1 371:1 372:2 377:2 378:6 379:7 382:4 384:1 386:3 388:1 389:1 390:3 392:7 393:24 394:3 395:1 396:1 399:1 400:1 401:3 402:1 405:7 406:2 408:2 413:2 416:2 417:3 419:7 420:7 423:2 425:8 426:7 428:3 429:7 432:5 433:5 434:2 437:15 438:2 439:3 440:2 441:3 442:9 443:2 444:1 445:1 447:1 449:1 450:3 452:4 453:78 454:3 455:1 456:1 457:2 460:2 461:4 465:1 466:1 467:6 471:5 475:1 477:1 478:4 479:2 480:5 483:1 484:3 485:2 486:1 488:7 490:2 491:1 493:1 498:5 501:2 503:2 504:1 505:5 506:1 508:1 510:2 514:4 515:2 517:5 520:2 522:1 523:5 524:1 525:2 526:1 528:2 529:2 531:5 533:3 534:3 537:2 538:2 540:3 543:5 544:3 545:7 546:11 548:1 549:9 550:1 554:1 555:1 559:2 561:1 563:8 564:1 565:14 566:3 571:3 572:1 573:9 575:5 581:3 582:1 584:4 585:4 586:1 587:2 589:13 591:4 594:7 596:4 597:2 599:2 600:1 605:9 606:1 607:2 611:2 612:5 616:1 617:1 619:4 622:1 625:12 626:3 628:1 629:2 630:4 631:1 632:4 633:9 635:4 637:5 640:10 641:1 642:4 643:1 644:2 646:3 647:5 648:3 649:1 650:2 653:1 654:3 655:2 656:1 657:1 660:9 661:3 662:1 663:4 665:4 668:1 670:2 671:9 672:1 675:6 676:2 677:7 678:1 679:5 680:1 682:2 685:3 686:5 688:3 689:4 690:9 691:1 692:1 693:20 694:2 695:1 696:3 698:1 701:4 705:1 708:1 709:1 710:1 712:2 713:3 714:3 715:3 717:3 718:4 719:4 720:2 721:1 724:3 726:1 727:2'/*END*/;
WH.searchGrid = (no, S = 9) => {
  const extra = (WH.SALT.match(new RegExp(`(?:^| )${no}:(\\d+)`)) || [])[1] | 0;
  for (let t = extra; ; t++) {
    const rnd = WH.rng(no * 97 + t * 7919 + 13), theme = WH.THEMES[no * 7 % WH.THEMES.length], picked = WH.mix(theme.words, rnd).slice(0, 8), g = Array(S * S).fill(''), spots = [];
    const DIR = [[1, 0], [0, 1], [1, 1], [1, -1]];
    const ok = [...picked].sort((a, b) => b.length - a.length).every(w => {
      for (let k = 0; k < 160; k++) {
        const [dx, dy] = DIR[rnd(4)], x = rnd(S), y = rnd(S), ex = x + dx * (w.length - 1), ey = y + dy * (w.length - 1); if (ex >= S || ey >= S || ey < 0) continue;
        const back = rnd(10) < 3, cells = [...w].map((l, i) => { const j = back ? w.length - 1 - i : i; return (y + dy * j) * S + x + dx * j; });
        if (cells.every((c, i) => !g[c] || g[c] === w[i]) && cells.some(c => !g[c])) { cells.forEach((c, i) => g[c] = w[i]); spots.push({ w, cells }); return true; }
      }
      return false;
    });
    if (!ok) continue;
    const letters = picked.join('') + 'aeinorstl'; for (let i = 0; i < g.length; i++) if (!g[i]) g[i] = letters[rnd(letters.length)];
    // every word may be in there only once
    const count = w => { let n = 0; for (let i = 0; i < g.length; i++) for (const [dx, dy] of [...DIR, ...DIR.map(([a, b]) => [-a, -b])]) { let x = i % S, y = Math.floor(i / S), k = 0; while (k < w.length && x >= 0 && y >= 0 && x < S && y < S && g[y * S + x] === w[k]) { x += dx; y += dy; k++; } if (k === w.length) n++; } return n; };
    if (picked.some(w => count(w) !== 1 || picked.some(v => v !== w && v.includes(w)))) continue;
    return { t, theme: theme.name, list: picked.slice(0, 7).sort((a, b) => a.length - b.length), secret: picked[7], g, S, spots };
  }
};
WH.games.search = c => {
  const { E, btn } = WH, P = WH.searchGrid(c.no % 728), S = P.S, st = c.saved, spot = w => P.spots.find(s => s.w === w).cells;
  st.f = (Array.isArray(st.f) ? st.f : []).filter((w, i, a) => (P.list.includes(w) || w === P.secret) && a.indexOf(w) === i);
  const NS = 'http://www.w3.org/2000/svg', box = E('div', 'ws'), svg = document.createElementNS(NS, 'svg'), list = E('div', 'ws-list'), title = E('b', 'ws-title', P.theme), clock = E('small', 'clock');
  box.style.setProperty('--s', S); svg.setAttribute('viewBox', `0 0 ${S} ${S}`); svg.setAttribute('aria-hidden', 'true'); box.append(svg);
  const cells = P.g.map((l, i) => { const b = E('button', 'ws-cell', l); b.type = 'button'; b.tabIndex = i ? -1 : 0; b.setAttribute('aria-label', `${l.toUpperCase()}, row ${Math.floor(i / S) + 1}, column ${i % S + 1}`); box.append(b); return b; });
  const head = E('div', 'ws-head'); head.append(title, clock); c.play.append(box); c.side.append(head, list);
  const stop = st.done ? () => {} : WH.clock(c, clock); let from = null, to = null, over = false, dragging = false, live = null;
  const path = (a, b) => { const dx = b % S - a % S, dy = Math.floor(b / S) - Math.floor(a / S), n = Math.max(Math.abs(dx), Math.abs(dy)); if (!n) return [a]; if (dx && dy && Math.abs(dx) !== Math.abs(dy)) return null; return Array.from({ length: n + 1 }, (x, i) => a + (Math.sign(dy) * S + Math.sign(dx)) * i); };
  const stroke = (p, cls) => { const l = document.createElementNS(NS, 'line'), q = i => [i % S + .5, Math.floor(i / S) + .5], [x1, y1] = q(p[0]), [x2, y2] = q(p[p.length - 1]); for (const [k, v] of Object.entries({ x1, y1, x2, y2, class: cls })) l.setAttribute(k, v); svg.append(l); return l; };
  const colorOf = w => 'c' + (w === P.secret ? 7 : P.list.indexOf(w));
  const left = () => P.list.filter(w => !st.f.includes(w)).length;
  function render() {
    list.replaceChildren(...P.list.map(w => { const e = E('span', st.f.includes(w) ? 'got ' + colorOf(w) : '', w); return e; }), E('span', 'secret' + (st.f.includes(P.secret) ? ' got c7' : ''), st.f.includes(P.secret) ? '✨ ' + P.secret : `❓ secret word: ${P.secret.length} letters, starts with ${P.secret[0].toUpperCase()}`));
    if (!over && !left() && !list.querySelector('.btn')) list.append(btn('🏁 Finish without the secret word', '', () => end()));
  }
  function show(p) { if (live) live.remove(); live = p ? stroke(p, 'live') : null; }
  function check(p) {
    const w = p && [...P.list, P.secret].find(x => !st.f.includes(x) && (spot(x).join() === p.join() || spot(x).join() === [...p].reverse().join())); show(null);
    if (!w) { if (p && p.length > 2) GS.sfx('error'); return false; }
    c.began(); st.f.push(w); c.save(); const l = stroke(spot(w), 'mark ' + colorOf(w)); l.style.animation = 'draw .3s ease both'; spot(w).forEach((k, i) => setTimeout(() => { cells[k].classList.remove('hop'); void cells[k].offsetWidth; cells[k].classList.add('hop'); }, i * 35));
    [523, 659, 784].forEach((f, i) => GS.tone(f * Math.pow(1.0595, st.f.length), .1, 'triangle', .12, i * .07)); GS.say(`Found ${w}. ${left()} to go.`); if (w === P.secret) { GS.toast('You found the secret word!', 2000); GS.confetti(); } render();
    if (!left() && st.f.includes(P.secret)) { over = true; stop(); setTimeout(end, 900); } else if (!left()) c.line('All seven found! Can you find the secret word too?');
    return true;
  }
  function end(again) {
    over = true; stop(); const all = st.f.includes(P.secret), t = st.t || 0; if (!all) stroke(spot(P.secret), 'mark c7'); list.remove(); head.remove();
    c.end({ stars: all ? 3 : 2, short: WH.time(t), title: all ? `All words and the secret one in ${WH.time(t)}!` : `All seven words in ${WH.time(t)}!`, again: again === true, note: `${P.theme}: ${P.list.join(', ')}. The secret word was ${P.secret.toUpperCase()}.` });
  }
  const cellAt = e => { const r = box.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * S), y = Math.floor((e.clientY - r.top) / r.height * S); return x >= 0 && y >= 0 && x < S && y < S ? y * S + x : null; };
  box.addEventListener('pointerdown', e => { if (over) return; const i = cellAt(e); if (i == null) return; e.preventDefault(); if (from != null && !dragging && from !== i) { const p = path(from, i); from = null; if (check(p)) return; } from = i; to = i; dragging = true; show([i]); try { box.setPointerCapture(e.pointerId); } catch (x) {} GS.tone(420, .05, 'triangle', .07); });
  box.addEventListener('pointermove', e => { if (!dragging || over) return; const i = cellAt(e); if (i == null || i === to) return; const p = path(from, i); if (p) { to = i; show(p); GS.tone(400 + p.length * 40, .04, 'triangle', .06); } });
  const up = () => { if (!dragging) return; dragging = false; if (to !== from) { check(path(from, to)); from = null; } else c.line('Now tap the last letter of the word, or drag.'); }; box.addEventListener('pointerup', up); box.addEventListener('pointercancel', () => { dragging = false; from = null; show(null); });
  for (const w of st.f) stroke(spot(w), 'mark ' + colorOf(w)); render(); if (st.done) end(true); else c.line('Drag over the words. They can also run at a slant or backwards.');
  return {
    key(k) {
      if (over) return false; const f = cells.indexOf(document.activeElement), step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -S, ArrowDown: S }[k];
      if (step) { let i = f < 0 ? 0 : f + step; if (f >= 0 && (i < 0 || i >= S * S || Math.abs(step) === 1 && Math.floor(i / S) !== Math.floor(f / S))) i = f; cells.forEach(b => b.tabIndex = -1); cells[i].tabIndex = 0; cells[i].focus(); if (from != null) { const p = path(from, i); if (p) show(p); } }
      else if ((k === 'Enter' || k === ' ') && f >= 0) { if (from == null) { from = f; show([f]); GS.say(`Start at ${P.g[f]}. Go to the last letter and press Enter.`); } else { const p = path(from, f); from = null; check(p); } }
      else if (k === 'Escape') { from = null; show(null); } else return false;
      return true;
    },
    hint() { const w = P.list.find(x => !st.f.includes(x)) || (!st.f.includes(P.secret) && P.secret); if (over || !w) return; st.h = (st.h || 0) + 1; c.save(); const b = cells[spot(w)[0]]; b.classList.remove('look'); void b.offsetWidth; b.classList.add('look'); c.line(`${w === P.secret ? 'The secret word' : w.toUpperCase()} starts at the flashing ${w[0].toUpperCase()}.`); GS.sfx('point'); },
  };
};
