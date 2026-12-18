// Modified Chess: the drawings of the soldiers, their gear, vehicles, ships, spies, bugs, robots and aliens (for every
// mode except tanks, aircraft and the Kaiju, which are in game.js). Side view, facing right (the page flips them to
// face the chess army), on a 100×100 square. Colors come from each unit's look in game.js: --tb uniform or paint,
// --ts darker cloth, --tt dark gear, boots and tires, --tw lenses, windows and glowing bits, --tw2 wheel hubs.
(function (root) {
  'use strict';
  const SK = '#e2b48c';
  const parts = {
    boots: (x1, x2) => `<rect class="tt" x="${x1}" y="85" width="12" height="6" rx="2"/><rect class="tt" x="${x2}" y="85" width="12" height="6" rx="2"/>`,
    legsStand: `<path class="ts" d="M39 60 L37 86 H48 L50 70 L52 86 H63 L61 60 Z"/>`,
    legsKneel: `<path class="ts" d="M38 62 L33 78 L33 88 H44 L45 80 L50 72 L66 76 L68 88 H78 L76 72 Q74 66 64 64 L60 60 Z"/>`,
    torso: `<path d="M37 41 Q38 34 46 33 H55 Q62 34 63 41 L62 63 H38 Z"/><rect class="ts" x="40" y="47" width="20" height="7" rx="1.5"/><path class="tl" d="M50 34 V63"/>`,
    head: (gear) => {
      let h = `<circle cx="51" cy="25" r="8" style="fill:${SK}"/><circle class="th" cx="55.5" cy="24" r="1.2"/>`;
      if (gear === 'helmet') h += `<path class="tb" d="M41 26 Q40 13 51 13 Q61 13 62 25 L64 26.5 H40 Z"/>`;
      if (gear === 'nvg') h += `<path class="tt" d="M41 26 Q40 13 51 13 Q61 13 62 25 L63 26 H40 Z"/><rect class="tt" x="55" y="17" width="8" height="5" rx="1.5"/><circle class="tw" cx="63" cy="19.5" r="2.2"/>`;
      if (gear === 'beret') h += `<path class="tt" d="M42 22 Q42 14 51 14 Q60 15 60 21 L58 22 Z"/>`;
      if (gear === 'brodie') h += `<path class="tb" d="M38 22 Q42 12 51 12 Q60 12 64 22 Q51 25 38 22 Z"/>`;
      if (gear === 'cap') h += `<path class="tt" d="M42 20 Q42 13 51 13 Q59 13 60 19 L66 21 Q60 23 42 22 Z"/><rect class="ts" x="43" y="18" width="16" height="3"/>`;
      if (gear === 'wool') h += `<path class="ts" d="M42 22 Q41 12 51 12 Q60 12 60 22 Z"/><circle class="tw" cx="51" cy="11" r="3"/><path class="tl" d="M42 20 H60"/>`;
      if (gear === 'gasmask') h += `<path class="ts" d="M41 26 Q40 13 51 13 Q61 13 62 25 L63 26 H40 Z"/><path class="tt" d="M47 22 Q52 19 60 21 L61 31 Q56 35 49 32 Z"/><circle class="tw" cx="57" cy="24" r="2.4"/><rect class="tt" x="56" y="30" width="8" height="7" rx="2"/>`;
      if (gear === 'bandana') h += `<path class="tb" d="M42 22 Q42 13 51 13 Q60 13 60 21 L60 23 H42 Z"/><path class="tb" d="M42 20 L35 26 L38 28 L43 23 Z"/>`;
      if (gear === 'fedora') h += `<path class="tt" d="M38 22 Q51 25 64 22 L62 20 H58 Q58 12 51 12 Q44 12 44 20 H40 Z"/><rect class="ts" x="44" y="17.5" width="14" height="2.5"/><path class="tt" d="M50 24 H60 V27 H50 Z"/>`;
      if (gear === 'hood') h += `<path class="tb" d="M42 30 Q38 14 51 12 Q63 13 61 24 L58 22 Q50 19 45 24 Z"/>`;
      return h;
    },
    rifle: `<path class="tt" d="M44 43 H80 V46.5 H58 L55 52 H50 L51 46.5 H44 Z"/><rect class="tt" x="62" y="41" width="6" height="2.5"/>`,
    armRifle: `<path d="M44 37 Q40 46 47 50 L60 47 L58 43 L49 44 Q49 40 48 37 Z"/><circle cx="60" cy="45" r="3" style="fill:${SK}"/>`,
    longRifle: `<path class="tt" d="M40 43 H94 V46 H60 L57 51 H51 L52 46 H40 Z"/><rect class="tt" x="58" y="39" width="12" height="3.5" rx="1"/><circle class="tw" cx="70" cy="40.7" r="1.6"/>`,
    mg: `<path class="tt" d="M40 42 H88 V47 H64 L60 53 H54 L55 47 H40 Z"/><rect class="tt" x="60" y="38" width="12" height="4.5"/><path class="tl" d="M80 47 L76 58 M80 47 L86 58"/><rect class="ts" x="58" y="47" width="8" height="8" rx="1"/>`,
    binos: `<path d="M44 37 Q40 44 47 46 L56 30 L52 28 Z"/><rect class="tt" x="55" y="20" width="9" height="6" rx="2"/><circle class="tw" cx="64" cy="23" r="2"/>`,
    radio: `<rect class="tt" x="28" y="38" width="11" height="20" rx="2"/><path class="tl" d="M31 38 L26 10"/><circle class="th" cx="26" cy="10" r="1.6"/>`,
    pack: `<rect class="ts" x="29" y="38" width="10" height="18" rx="3"/>`,
  };
  const soldier = ({ pose = 'stand', gear = 'helmet', weapon = 'rifle', back = '' } = {}) => {
    const legs = pose === 'kneel' ? parts.legsKneel + `<rect class="tt" x="31" y="85" width="13" height="6" rx="2"/><rect class="tt" x="67" y="85" width="12" height="6" rx="2"/>` : parts.legsStand + parts.boots(36, 52);
    const w = weapon === 'rifle' ? parts.rifle + parts.armRifle : weapon === 'mg' ? parts.mg + parts.armRifle : weapon === 'binos' ? parts.binos : weapon === 'long' ? parts.longRifle + parts.armRifle : '';
    const lift = pose === 'kneel' ? 'transform="translate(0 6)"' : '';
    return `${back === 'radio' ? `<g ${lift}>${parts.radio}</g>` : back === 'pack' ? `<g ${lift}>${parts.pack}</g>` : ''}${legs}<g ${lift}>${parts.torso}${parts.head(gear)}${w}</g>`;
  };
  // a soldier lying flat (the sniper)
  const prone = (gear = 'hood') => `<path class="ts" d="M8 80 Q10 74 18 74 L44 72 L46 82 L12 84 Q8 84 8 80 Z"/><rect class="tt" x="4" y="76" width="8" height="7" rx="2"/>
    <path d="M40 70 Q44 64 54 64 L66 66 Q70 70 66 76 L42 80 Z"/>
    <circle cx="74" cy="64" r="7" style="fill:${SK}"/>${gear === 'hood' ? `<path class="tb" d="M66 66 Q64 54 75 54 Q84 55 82 62 L80 61 Q74 58 70 64 Z"/>` : `<path class="tt" d="M66 64 Q65 54 75 54 Q83 55 83 61 L84 63 H66 Z"/><rect class="tt" x="77" y="56" width="7" height="5" rx="1.5"/><circle class="tw" cx="84" cy="58.5" r="2"/>`}
    <path class="tt" d="M54 72 H98 V75 H70 L66 80 H60 L61 75 H54 Z"/><rect class="tt" x="66" y="68" width="12" height="3.5" rx="1"/><circle class="tw" cx="78" cy="69.7" r="1.5"/><path class="tl" d="M90 75 L88 84 M90 75 L94 84"/>
    <path class="ts" d="M14 74 Q20 66 30 70 Q38 64 46 70" style="opacity:.8"/>`;
  const WHEEL = (x, y, r) => `<circle class="tt" cx="${x}" cy="${y}" r="${r}"/><circle class="ts" cx="${x}" cy="${y}" r="${r * .55}"/><circle class="th" cx="${x}" cy="${y}" r="${r * .2}"/>`;
  const SVG = {
    // a towed field howitzer: long barrel up at an angle, shield, split trail, two wheels
    howitzer: `<path class="ts" d="M8 86 L40 70 L44 74 L14 90 Z"/><path class="ts" d="M14 90 L42 76" style="opacity:0"/>
      <path class="tt" d="M44 64 L90 30 L93 34 L50 70 Z"/><rect class="tt" x="86" y="28" width="9" height="7" rx="1.5" transform="rotate(-36 90 31)"/>
      <path d="M38 58 L66 52 L70 74 L42 80 Z"/><path class="ts" d="M44 66 L64 62 L65 70 L46 74 Z"/>
      <path d="M30 66 L52 60 L56 70 L34 76 Z"/>${WHEEL(52, 80, 11)}`,
    // a mortar: a short tube on a base plate with a kneeling soldier dropping a round in
    mortar: `<path class="tt" d="M60 86 L80 40 L86 42 L68 88 Z"/><rect class="tt" x="56" y="85" width="22" height="5" rx="2"/><path class="tl" d="M78 52 L90 86 M76 56 L72 86"/>
      ${soldier({ pose: 'kneel', gear: 'helmet', weapon: '' }).replace('<g ', '<g transform="translate(-18 0)" ').replace(/<g transform="translate\(0 6\)">/g, '<g transform="translate(-18 6)">')}
      <path d="M30 44 Q44 36 72 34 L72 38 Q50 42 36 50 Z"/><circle cx="74" cy="36" r="3" style="fill:${SK}"/><rect class="ts" x="74" y="32" width="5" height="9" rx="2"/>`,
    fo: soldier({ gear: 'helmet', weapon: 'binos', back: 'radio' }),
    sniper: prone('hood'),
    mg: soldier({ pose: 'kneel', gear: 'helmet', weapon: 'mg', back: 'pack' }),
    op: soldier({ gear: 'nvg', weapon: 'rifle', back: 'pack' }),
    lead: soldier({ gear: 'nvg', weapon: 'rifle', back: 'radio' }),
    nsniper: prone('nvg'),
    breacher: soldier({ pose: 'stand', gear: 'nvg', weapon: '', back: 'pack' }) + `<rect class="tt" x="58" y="40" width="14" height="10" rx="2"/><rect style="fill:#c9372c" x="60" y="42" width="10" height="6" rx="1"/><path class="tl" d="M65 40 Q66 34 72 32"/><circle class="tw" cx="72" cy="32" r="1.8"/><path d="M44 37 Q40 46 47 50 L60 46 L58 42 L49 43 Q49 40 48 37 Z"/>`,
    // a dog in a tactical vest
    k9: `<path class="ts" d="M18 60 Q10 54 8 44 Q14 52 22 54 Z"/><path d="M20 52 Q24 46 40 46 H62 Q70 46 72 52 L70 66 H24 Q18 62 20 52 Z"/>
      <path d="M26 64 L22 88 H30 L34 66 Z M60 64 L64 88 H72 L68 64 Z M36 64 L34 86 H41 L44 66 Z M54 64 L54 86 H61 L62 66 Z"/>
      <path class="tt" d="M34 47 H62 V62 H34 Z"/><rect class="ts" x="40" y="51" width="12" height="6" rx="1"/>
      <path d="M64 50 Q66 36 76 34 L90 40 Q94 44 90 47 L78 50 Q74 54 68 56 Z"/><path d="M72 36 L70 24 L78 33 Z"/><circle class="th" cx="80" cy="39" r="1.5"/><circle class="th" cx="92" cy="42" r="2"/>`,
  };
  const ROAD = (xs, y, r) => xs.map(x => `<circle class="tw2" cx="${x}" cy="${y}" r="${r}"/><circle class="th" cx="${x}" cy="${y}" r="${(r * .3).toFixed(1)}"/>`).join('');
  const TRACK = (x, y, w, h, wheels) => `<rect class="tt" x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}"/>` + ROAD(wheels, y + h / 2, h * .32);
  Object.assign(SVG, {
    // an engineer sweeping for mines: a detector pole out in front, a shovel on his back
    engineer: `<path class="tl" d="M30 30 L40 70" style="stroke-width:3"/><path class="ts" d="M36 66 L44 64 L46 76 L38 78 Z"/>` + soldier({ gear: 'helmet', weapon: '' }) +
      `<path class="tt" d="M56 47 L84 82" style="stroke:var(--tt);stroke-width:3.2;fill:none"/><ellipse class="tt" cx="86" cy="85" rx="9" ry="3.5"/><rect class="ts" x="54" y="44" width="8" height="6" rx="1.5"/>
       <path d="M44 37 Q40 46 47 50 L58 50 L57 45 L49 44 Q49 40 48 37 Z"/><circle cx="58" cy="47.5" r="3" style="fill:${SK}"/>`,
    // an armored bulldozer: tracks, a box body, a cab, and a big blade in front
    dozer: TRACK(14, 70, 62, 18, [24, 36, 48, 60, 70]) + `<path d="M16 70 L18 50 H60 L66 70 Z"/><path class="ts" d="M22 50 L26 34 H50 L54 50 Z"/><rect class="tw" x="30" y="38" width="16" height="9" rx="1.5"/>
      <rect class="tt" x="58" y="40" width="5" height="12"/><path class="tl" d="M66 62 L80 58 M66 74 L80 70"/>
      <path class="ts" d="M78 46 Q90 48 92 62 Q92 78 84 92 L78 92 Q84 76 84 64 Q82 52 76 50 Z"/>`,
    // the demolition tank: a squat tank with a short, fat gun
    petard: TRACK(10, 68, 74, 20, [21, 33, 45, 57, 69, 77]) + `<path d="M8 68 L12 56 H74 L88 62 L86 68 Z"/><path d="M30 56 L33 42 Q34 38 40 38 H58 Q63 38 64 42 L66 56 Z"/>
      <rect class="ts" x="62" y="41" width="18" height="12" rx="3"/><rect class="tt" x="78" y="39.5" width="6" height="15" rx="2"/><rect class="ts" x="16" y="60" width="10" height="4" rx="1"/>`,
    // a flame trooper: fuel tanks on his back, a flame gun with a pilot light
    flamer: `<rect class="ts" x="24" y="36" width="8" height="26" rx="4"/><rect class="ts" x="31" y="36" width="8" height="26" rx="4"/><path class="tl" d="M30 62 Q34 70 46 56"/>` + soldier({ gear: 'helmet', weapon: '' }) +
      `<path class="tt" d="M44 44 H78 L82 41 V49 L78 47 H58 L55 53 H50 L51 47 H44 Z"/><circle style="fill:#ffb02e" cx="84" cy="45" r="3"/>
       <path d="M44 37 Q40 46 47 50 L60 47 L58 43 L49 44 Q49 40 48 37 Z"/><circle cx="60" cy="45" r="3" style="fill:${SK}"/>`,
    // a machine gun nest: a ring of sandbags, a gunner's helmet and the barrel poking out
    nest: `<circle cx="50" cy="40" r="7" style="fill:${SK}"/><path class="tb" d="M40 41 Q39 28 50 28 Q61 28 61 40 L63 41.5 H38 Z"/>
      <path class="tt" d="M52 50 H94 V55 H52 Z"/><rect class="tt" x="56" y="45" width="12" height="6"/><path class="tl" d="M90 55 L88 62"/>
      <path class="ts" d="M8 90 Q6 80 16 78 H34 Q42 78 42 86 L40 92 H10 Z"/><path class="ts" d="M40 90 Q38 80 48 78 H66 Q74 78 74 86 L72 92 H42 Z"/><path class="ts" d="M70 90 Q68 80 78 78 H88 Q96 78 95 86 L93 92 H72 Z"/>
      <path class="ts" d="M20 76 Q18 66 28 64 H46 Q54 64 54 72 L52 78 H22 Z"/><path class="ts" d="M50 76 Q48 66 58 64 H76 Q84 64 84 72 L82 78 H52 Z"/>
      <path class="tl" d="M18 84 H34 M50 84 H64 M80 84 H90 M30 70 H44 M60 70 H74"/>`,
    // a rifleman with a bayonet and a wide flat helmet
    rifleman: soldier({ gear: 'brodie', weapon: 'rifle', back: 'pack' }) + `<path class="tl" d="M80 44.5 L91 44.5" style="stroke-width:2"/>`,
    // the officer: a peaked cap, a pistol raised, a whistle
    officer: soldier({ gear: 'cap', weapon: '' }) + `<path d="M46 37 Q42 30 52 22 L56 25 Q50 30 51 37 Z"/><circle cx="54" cy="22" r="3" style="fill:${SK}"/><path class="tt" d="M54 14 H62 V18 H57 V21 H54 Z"/>
      <path class="tl" d="M56 30 L60 33" style="stroke-width:2"/><circle class="tw" cx="61" cy="33.5" r="1.8"/>`,
    // the landship: the first kind of tank, a rhombus with tracks all the way round and a gun sticking out of its side
    landship: `<path class="tt" d="M6 64 L20 32 H80 L95 64 L82 90 H18 Z"/><path d="M12 64 L24 38 H76 L89 64 L78 84 H22 Z"/>` + [24, 36, 48, 60, 72].map(x => `<circle class="tw2" cx="${x}" cy="80" r="3.4"/>`).join('') +
      `<path class="ts" d="M38 52 H62 L66 68 H34 Z"/><rect class="tt" x="62" y="56" width="20" height="5" rx="1.5"/><rect class="tw" x="42" y="56" width="5" height="4"/><rect class="tw" x="52" y="56" width="5" height="4"/>
       <path class="tl" d="M24 38 L12 64 M76 38 L89 64"/><rect class="ts" x="44" y="26" width="14" height="8" rx="1.5"/>`,
  });
  const TIRE = (x, y, r) => `<circle class="tt" cx="${x}" cy="${y}" r="${r}"/><circle class="tw2" cx="${x}" cy="${y}" r="${(r * .5).toFixed(1)}"/><circle class="th" cx="${x}" cy="${y}" r="${(r * .18).toFixed(1)}"/>`;
  const howitzer = SVG.howitzer;
  Object.assign(SVG, {
    // a grenade drone: a quadcopter with a grenade hanging underneath
    gdrone: `<rect class="tt" x="19" y="33" width="4" height="8"/><rect class="tt" x="77" y="33" width="4" height="8"/>
      <path class="rot" d="M7 33 H35" style="stroke-width:2.2"/><path class="rot" d="M65 33 H93" style="stroke-width:2.2"/>
      <rect class="tt" x="18" y="39.5" width="64" height="3.6" rx="1.5"/><rect x="34" y="36" width="32" height="14" rx="6"/>
      <circle class="tw" cx="62" cy="43" r="3.2"/><path class="tl" d="M50 50 V58"/>
      <ellipse class="ts" cx="50" cy="64" rx="6" ry="7.5"/><path class="tl" d="M45 61 H55 M45 66 H55"/><rect class="tt" x="47" y="55" width="6" height="3.5" rx="1"/>`,
    // a drone launcher truck: a rack of drones on rails on its back
    launcher: `${TIRE(24, 80, 9)}${TIRE(50, 80, 9)}${TIRE(76, 80, 9)}<path d="M10 76 V58 H70 V76 Z"/><path d="M70 76 V50 Q70 46 74 46 H84 L92 60 V76 Z"/><path class="tw" d="M76 50 H83 L89 60 H76 Z"/>
      <path class="ts" d="M12 58 L22 36 H62 L66 58 Z"/><path class="tl" d="M18 50 H64 M22 42 H62"/>
      <g class="tt"><rect x="24" y="30" width="14" height="5" rx="2"/><rect x="42" y="30" width="14" height="5" rx="2"/><rect x="26" y="40" width="14" height="5" rx="2"/><rect x="44" y="40" width="14" height="5" rx="2"/></g>`,
    // an electronic warfare truck: a big dish, a mast and a box full of radios
    jammer: `${TIRE(24, 80, 9)}${TIRE(50, 80, 9)}${TIRE(76, 80, 9)}<path d="M10 76 V54 H66 V76 Z"/><path d="M66 76 V48 Q66 44 70 44 H82 L92 58 V76 Z"/><path class="tw" d="M72 48 H81 L88 58 H72 Z"/>
      <rect class="ts" x="14" y="58" width="48" height="12" rx="2"/><path class="tl" d="M30 58 V70 M46 58 V70"/>
      <path class="tl" d="M24 54 V18" style="stroke-width:2.4"/><path class="tl" d="M18 26 H30 M20 20 H28" /><circle class="tw" cx="24" cy="16" r="2.4"/>
      <path class="tl" d="M48 54 V42"/><path class="ts" d="M34 30 Q48 46 64 34 Q56 24 44 22 Z"/><path class="tl" d="M49 33 L58 26"/><circle class="th" cx="58" cy="26" r="1.8"/>`,
    // a twin-engine transport plane with its side door open
    transport: `<path d="M8 44 L12 26 Q14 22 18 24 L28 40 Z"/><path class="ts" d="M4 46 L24 45 L24 49 L6 50 Z"/>
      <path d="M10 44 Q30 37 62 37 L82 38 Q94 41 94 48 Q92 55 80 56 L28 56 Q14 55 10 50 Z"/><path class="tw" d="M84 40 Q92 43 92 47 L84 46 Z"/>
      <g class="tw">${[34, 42, 50, 58, 66].map(x => `<rect x="${x}" y="42" width="4.5" height="4" rx="1.2"/>`).join('')}</g><rect class="tt" x="22" y="43" width="7" height="11" rx="1"/>
      <path class="ts" d="M44 50 L70 50 L66 60 L46 60 Z"/><rect class="tt" x="56" y="45" width="16" height="9" rx="4"/><circle class="prop" cx="74" cy="49.5" r="9"/>`,
    // a paratrooper: a parachute pack on his back and a reserve chute on his chest
    para: soldier({ gear: 'helmet', weapon: 'rifle', back: 'pack' }) + `<rect class="tt" x="40" y="54" width="14" height="7" rx="2"/><path class="tl" d="M40 36 L60 62 M60 36 L40 62" style="stroke-width:1.6;opacity:.7"/>`,
    // a small gun that is dropped in pieces
    packhow: `<g transform="translate(14 22) scale(.78)">${howitzer}</g>`,
    // a jeep with a machine gun on a post
    jeep: `${TIRE(26, 80, 10)}${TIRE(72, 80, 10)}<path d="M8 74 V62 Q8 58 12 58 H60 L66 48 H70 L72 58 H88 Q94 58 94 64 V74 Z"/><path class="tl" d="M64 58 L70 40"/>
      <path class="ts" d="M14 62 H56 V70 H14 Z"/><path class="tt" d="M34 58 V38 M34 40 H60 V43.5 H40 L38 47 H34 Z"/><rect class="tt" x="40" y="36" width="8" height="5"/>
      <circle cx="28" cy="46" r="6" style="fill:${SK}"/><path class="tb" d="M21 47 Q20 37 28 37 Q36 37 36 46 L37 47.5 H20 Z"/>`,
  });
  const TIRE2 = (x, y, r) => `<circle class="tt" cx="${x}" cy="${y}" r="${r}"/><circle class="tw2" cx="${x}" cy="${y}" r="${(r * .5).toFixed(1)}"/><circle class="th" cx="${x}" cy="${y}" r="${(r * .18).toFixed(1)}"/>`;
  Object.assign(SVG, {
    // alpine troops: a knitted cap, a coil of rope over the shoulder and an ice axe
    alpine: soldier({ gear: 'wool', weapon: 'rifle', back: 'pack' }) + `<circle class="tl" cx="50" cy="46" r="7" style="stroke:#c9a35f;stroke-width:2.4"/><path class="tt" d="M30 34 L36 60" style="stroke:var(--tt);stroke-width:2.2"/><path class="tt" d="M26 34 H35 L33 37 Z"/>`,
    // a sniper lying in the snow (white camouflage)
    msniper: prone('hood'),
    // the avalanche team: a box of explosives on his back and a detonator in his hands
    sapper: `<rect class="ts" x="26" y="36" width="13" height="20" rx="2"/><path class="tl" d="M28 42 H37 M28 48 H37"/><rect style="fill:#c9372c" x="29" y="37.5" width="7" height="3" rx="1"/>` + soldier({ gear: 'wool', weapon: '' }) +
      `<rect class="tt" x="56" y="42" width="10" height="9" rx="2"/><rect class="tw" x="59" y="38" width="3" height="5"/><path d="M44 37 Q40 46 47 50 L58 48 L57 44 L49 44 Q49 40 48 37 Z"/><circle cx="58" cy="46" r="3" style="fill:${SK}"/>`,
    // a ski scout: leaning forward on skis, poles behind
    skier: `<g transform="rotate(8 50 88)">${soldier({ gear: 'wool', weapon: 'rifle' })}</g><path class="tt" d="M14 91 H86 Q92 91 94 86 L92 86 Q90 89 86 89 H14 Z"/><path class="tl" d="M40 52 L22 88 M44 50 L30 88" style="stroke-width:1.8"/>`,
    // a hazmat soldier: a sealed suit and a gas mask
    hazmat: soldier({ gear: 'gasmask', weapon: 'rifle', back: 'pack' }) + `<path class="tl" d="M40 36 Q36 44 38 54" style="stroke-width:1.6"/><rect class="tt" x="38" y="60" width="24" height="4" rx="1.5"/>`,
    // a gas mortar: a soldier in a gas mask with a mortar tube
    cmortar: `<path class="tt" d="M60 86 L80 40 L86 42 L68 88 Z"/><rect class="tt" x="56" y="85" width="22" height="5" rx="2"/><path class="tl" d="M78 52 L90 86 M76 56 L72 86"/><rect class="tw" x="76.5" y="44" width="5" height="4" rx="1" transform="rotate(22 79 46)"/>
      <g transform="translate(-18 0)">${soldier({ pose: 'kneel', gear: 'gasmask', weapon: '' }).replace(/<g transform="translate\(0 6\)">/g, '<g transform="translate(0 6)">')}</g>
      <path d="M30 44 Q44 36 72 34 L72 38 Q50 42 36 50 Z"/><circle cx="74" cy="36" r="3" style="fill:${SK}"/>`,
    // a sealed armored car with a gas detector mast
    cbrnv: `${TIRE2(22, 80, 10)}${TIRE2(48, 80, 10)}${TIRE2(76, 80, 10)}<path d="M8 74 V56 L18 44 H68 L80 52 H90 Q94 52 94 58 V74 Z"/><path class="tw" d="M70 48 L78 53 H70 Z"/>
      <path class="ts" d="M14 58 H84 V66 H14 Z"/><path class="tl" d="M30 58 V66 M52 58 V66"/><rect class="tt" x="40" y="38" width="16" height="7" rx="2"/><rect class="tt" x="54" y="40" width="18" height="4" rx="1.5"/>
      <path class="tl" d="M24 44 V26"/><path class="ts" d="M20 26 H28 V22 H20 Z"/><circle class="tw" cx="24" cy="20" r="2.2"/>`,
  });
  const WAKE = `<path d="M2 74 Q14 70 26 74 T50 74 T74 74 T98 74" fill="none" stroke="#e8f4ff" stroke-width="2.4" stroke-linecap="round" opacity=".9"/>`;
  Object.assign(SVG, {
    // a battleship: a long grey hull, two big gun turrets, a tower and a funnel
    battleship: `<path d="M2 58 L98 58 L90 72 L10 72 Z"/><path class="ts" d="M6 64 H94"/><path class="ts" d="M10 66 L90 66 L88 70 L12 70 Z"/>
      <path d="M30 58 V46 H40 V38 H50 V30 H56 V38 H60 V58 Z"/><rect class="tw" x="50" y="33" width="5" height="3"/><path class="ts" d="M62 58 V44 H70 V58 Z"/><rect class="tt" x="62" y="40" width="8" height="5"/>
      <path d="M72 58 V52 Q72 48 76 48 H84 Q88 48 88 52 V58 Z"/><rect class="tt" x="86" y="50" width="12" height="2.6" rx="1"/><rect class="tt" x="86" y="54" width="12" height="2.6" rx="1"/>
      <path d="M12 58 V52 Q12 48 16 48 H24 Q28 48 28 52 V58 Z"/><rect class="tt" x="2" y="50" width="12" height="2.6" rx="1"/><rect class="tt" x="2" y="54" width="12" height="2.6" rx="1"/>${WAKE}`,
    // a destroyer: a slimmer hull, one turret at the front, a funnel
    destroyer: `<path d="M4 60 L96 60 L86 72 L12 72 Z"/><path class="ts" d="M12 66 L88 66 L86 70 L14 70 Z"/>
      <path d="M38 60 V48 H52 V42 H58 V60 Z"/><rect class="tw" x="52" y="44.5" width="5" height="3"/><path class="ts" d="M28 60 V50 H35 V60 Z"/><rect class="tt" x="28" y="46" width="7" height="5"/>
      <path d="M66 60 V54 Q66 51 70 51 H76 Q80 51 80 54 V60 Z"/><rect class="tt" x="78" y="53" width="14" height="2.6" rx="1"/>${WAKE}`,
    // a submarine, low in the water: just the top of the hull and the conning tower
    sub: `<path class="tt" d="M8 66 Q8 60 20 60 H80 Q94 60 96 66 Z"/><path d="M8 66 Q8 61 20 61 H80 Q93 61 95 66" fill="none"/><path d="M40 61 V48 Q40 44 44 44 H58 Q62 44 62 48 V61 Z"/>
      <rect class="tt" x="50" y="34" width="2.4" height="10"/><rect class="tt" x="45" y="38" width="2" height="6"/><rect class="tw" x="53" y="47" width="5" height="3"/>
      <path d="M0 68 Q12 64 24 68 T48 68 T72 68 T100 68" fill="none" stroke="#e8f4ff" stroke-width="2.6" stroke-linecap="round"/>`,
    // an aircraft carrier: a flat deck with a jet on it and the island on the side
    carrier: `<path d="M2 56 H98 L92 72 L8 72 Z"/><path class="ts" d="M2 56 H98 V60 H2 Z"/><path class="tl" d="M10 58 H26 M34 58 H50 M58 58 H74" style="stroke:#f1efe4;stroke-width:1.2"/>
      <path d="M66 56 V40 H80 V56 Z"/><rect class="tw" x="68" y="43" width="10" height="4"/><rect class="tt" x="72" y="32" width="2.4" height="8"/>
      <path class="tt" d="M20 54 L44 52 L46 54 L22 56 Z"/><path class="tt" d="M24 54 L28 48 L31 48 L30 54 Z"/>${WAKE}`,
    // a fast gunboat with a machine gun on the front
    gunboat: `<path d="M10 62 L94 58 L84 72 L16 72 Z"/><path class="ts" d="M16 66 L88 64 L84 70 L18 70 Z"/><path d="M30 62 V52 H52 L56 60 Z"/><path class="tw" d="M44 54 H51 L54 59 H44 Z"/>
      <rect class="tt" x="62" y="54" width="20" height="3" rx="1"/><rect class="tt" x="64" y="56" width="4" height="4"/>${WAKE}`,
    // a landing craft: a boxy boat with a ramp at the front and helmets peeking over the side
    lcvp: `<path d="M8 56 H78 L94 50 L92 72 H14 Z"/><path class="ts" d="M78 56 L94 50 L92 72 H82 Z"/>
      <g>${[26, 38, 50, 62].map(x => `<path class="ts" d="M${x - 5} 56 Q${x - 5} 48 ${x} 48 Q${x + 5} 48 ${x + 5} 56 Z"/>`).join('')}</g>
      <rect class="tt" x="10" y="48" width="10" height="8"/>${WAKE}`,
    // a marine: helmet with a cover, rifle, pack
    marine: soldier({ gear: 'helmet', weapon: 'rifle', back: 'pack' }) + `<path class="ts" d="M41 25 Q40 15 51 14 Q61 14 62 24 Z" style="opacity:.55"/>`,
    // an amphibious tank: a boat-shaped hull on tracks, with a small turret
    amtrac: `<rect class="tt" x="10" y="70" width="80" height="18" rx="9"/>${[20, 32, 44, 56, 68, 80].map(x => `<circle class="tw2" cx="${x}" cy="79" r="5"/>`).join('')}
      <path d="M6 70 L12 52 H76 L96 62 L92 70 Z"/><path class="ts" d="M12 58 H80"/><path d="M34 52 L37 42 H58 L61 52 Z"/><rect class="ts" x="58" y="44.5" width="26" height="3.6" rx="1.5"/>`,
  });
  const TIRE3 = (x, y, r) => `<circle class="tt" cx="${x}" cy="${y}" r="${r}"/><circle class="tw2" cx="${x}" cy="${y}" r="${(r * .5).toFixed(1)}"/><circle class="th" cx="${x}" cy="${y}" r="${(r * .18).toFixed(1)}"/>`;
  Object.assign(SVG, {
    // a radar truck: a big curved radar dish on a mast
    radar: `${TIRE3(24, 80, 9)}${TIRE3(50, 80, 9)}${TIRE3(76, 80, 9)}<path d="M10 76 V56 H66 V76 Z"/><path d="M66 76 V50 Q66 46 70 46 H82 L92 60 V76 Z"/><path class="tw" d="M72 50 H81 L88 60 H72 Z"/>
      <rect class="ts" x="14" y="60" width="48" height="10" rx="2"/><path class="tl" d="M38 56 V34" style="stroke-width:3"/><path class="ts" d="M18 18 Q38 34 58 18 L56 14 Q38 28 20 14 Z"/><path class="tl" d="M38 26 V34 M28 22 L38 30 M48 22 L38 30"/>`,
    // a missile launcher: a truck with a rack of missile tubes pointing up
    sam: `${TIRE3(24, 80, 9)}${TIRE3(50, 80, 9)}${TIRE3(76, 80, 9)}<path d="M10 76 V58 H66 V76 Z"/><path d="M66 76 V50 Q66 46 70 46 H82 L92 60 V76 Z"/><path class="tw" d="M72 50 H81 L88 60 H72 Z"/>
      <g transform="rotate(-32 30 56)"><rect class="ts" x="14" y="40" width="44" height="16" rx="2"/><path class="tl" d="M14 45.5 H58 M14 50.5 H58"/><circle class="tt" cx="58" cy="43" r="2"/><circle class="tt" cx="58" cy="48" r="2"/><circle class="tt" cx="58" cy="53" r="2"/></g>`,
    // a slim attack helicopter: tandem cockpit, stub wings with rocket pods, a gun under the nose
    apache: `<rect class="tt" x="50" y="19" width="3" height="8"/><path class="rot" d="M8 19.5 H94" style="stroke-width:2.6"/>
      <path d="M30 40 L6 37 L6 41 L30 45 Z"/><path d="M6 37 L3 28 L7.5 28 L11 37 Z"/><circle class="prop" cx="5" cy="30" r="5"/>
      <path d="M30 38 Q34 30 52 29 L70 31 Q84 34 88 42 Q87 48 78 49 L36 49 Q30 47 30 42 Z"/><path class="tw" d="M58 31 L70 32 L76 38 L58 38 Z"/><path class="tw" d="M70 33 Q80 35 84 41 L74 40 Z"/>
      <rect class="ts" x="42" y="47" width="26" height="4" rx="1.5"/><rect class="tt" x="44" y="51" width="10" height="6" rx="3"/><rect class="tt" x="56" y="51" width="10" height="6" rx="3"/>
      <path class="tt" d="M80 49 L86 55 L84 57 L78 51 Z"/><path class="tl" d="M40 49 L36 58 H62 M66 49 L70 58"/>`,
    // a flak gun: twin barrels pointing up on a platform with a shield
    flak: `<path class="ts" d="M10 88 H90 L84 78 H16 Z"/><path d="M30 78 L34 60 H66 L70 78 Z"/><path class="tt" d="M48 62 L86 28 L89 31 L52 66 Z"/><path class="tt" d="M44 64 L80 22 L83 25 L48 68 Z"/>
      <path d="M36 70 L40 50 Q42 46 48 46 H54 L56 70 Z"/><circle class="tt" cx="50" cy="64" r="5"/>`,
    // a mobile air defense vehicle: tracks, a turret with a radar and two short cannons
    shorad: `<rect class="tt" x="10" y="70" width="80" height="18" rx="9"/>${[20, 32, 44, 56, 68, 80].map(x => `<circle class="tw2" cx="${x}" cy="79" r="5"/>`).join('')}
      <path d="M6 70 L12 56 H80 L94 64 L92 70 Z"/><path d="M32 56 L36 42 H62 L66 56 Z"/><rect class="tt" x="60" y="44" width="24" height="3" rx="1"/><rect class="tt" x="60" y="50" width="24" height="3" rx="1"/>
      <path class="tl" d="M44 42 V30"/><path class="ts" d="M36 30 H52 L50 24 H38 Z"/>`,
    // a guerrilla fighter: a headscarf and a rifle
    guer: soldier({ gear: 'bandana', weapon: 'rifle', back: '' }) + `<path class="tl" d="M40 36 L60 60" style="stroke:#3a2a1a;stroke-width:2.4"/>`,
    // a rocket team: a launcher tube on the shoulder
    rpg: soldier({ gear: 'bandana', weapon: '' }) + `<path class="tt" d="M24 34 L88 26 L89 30 L25 38 Z"/><path class="ts" d="M84 23 L96 21 L96 33 L85 32 Z"/><path d="M44 37 Q40 46 47 50 L58 44 L56 39 L49 42 Q49 39 48 37 Z"/><circle cx="57" cy="40" r="3" style="fill:${SK}"/>`,
    // a gun truck: a pickup with a machine gun in the back
    technical: `${TIRE3(26, 80, 10)}${TIRE3(74, 80, 10)}<path d="M8 74 V58 H52 V50 Q52 44 58 44 H70 L80 56 H90 Q94 56 94 62 V74 Z"/><path class="tw" d="M58 48 H68 L76 56 H58 Z"/>
      <path class="ts" d="M12 62 H50 V70 H12 Z"/><path class="tt" d="M26 58 V36 M26 38 H50 V41.5 H32 L30 45 H26 Z"/><rect class="tt" x="30" y="34" width="8" height="5"/>`,
  });
  const TIRE4 = (x, y, r) => `<circle class="tt" cx="${x}" cy="${y}" r="${r}"/><circle class="tw2" cx="${x}" cy="${y}" r="${(r * .5).toFixed(1)}"/><circle class="th" cx="${x}" cy="${y}" r="${(r * .18).toFixed(1)}"/>`;
  Object.assign(SVG, {
    // a spy: a fedora, dark glasses and a long coat with the collar up
    spy: `<path class="ts" d="M36 40 L32 86 H68 L64 40 Z"/><path class="tt" d="M36 86 H48 V90 H36 Z M52 86 H64 V90 H52 Z"/>` + `<path d="M37 41 Q38 34 46 33 H55 Q62 34 63 41 L66 84 H34 Z"/><path class="tl" d="M50 34 V84 M43 34 L50 46 L57 34"/><path class="ts" d="M40 36 L44 30 L50 40 Z M60 36 L56 30 L50 40 Z"/>` +
      `<circle cx="51" cy="25" r="8" style="fill:${SK}"/><path class="tt" d="M38 22 Q51 25 64 22 L62 20 H58 Q58 12 51 12 Q44 12 44 20 H40 Z"/><rect class="ts" x="44" y="17.5" width="14" height="2.5"/><path class="tt" d="M50 24 H60 V27 H50 Z"/>
      <path d="M60 48 Q68 52 70 60 L66 62 Q62 56 58 54 Z"/><rect class="tt" x="64" y="58" width="9" height="5" rx="1"/>`,
    // the spymaster: a suit, a tie, a briefcase
    spymaster: `<path class="tt" d="M38 62 L36 86 H48 L50 70 L52 86 H64 L62 62 Z"/><path class="tt" d="M35 86 H48 V91 H35 Z M52 86 H65 V91 H52 Z"/>` +
      `<path d="M37 41 Q38 34 46 33 H55 Q62 34 63 41 L62 64 H38 Z"/><path style="fill:#f1efe4" d="M46 33 L50 44 L54 33 Z"/><path style="fill:#c9372c" d="M49 35 H51 L52 46 L50 49 L48 46 Z"/>` +
      `<circle cx="51" cy="25" r="8" style="fill:${SK}"/><path class="tt" d="M43 22 Q42 15 51 15 Q59 15 60 22 Q56 19 51 19 Q46 19 43 22 Z"/><rect class="ts" x="62" y="58" width="16" height="12" rx="2"/><path class="tl" d="M66 58 V55 H74 V58"/>`,
    // a spy car: a long, low sports car
    spycar: `${TIRE4(24, 78, 9)}${TIRE4(76, 78, 9)}<path d="M4 74 Q4 64 14 62 L34 60 Q42 48 56 48 Q68 48 76 58 L92 62 Q98 64 98 72 V74 Z"/><path class="tw" d="M40 60 Q46 52 56 52 Q64 52 70 58 Z"/>
      <path class="ts" d="M8 68 H94"/><rect class="tw" x="92" y="64" width="5" height="4" rx="1"/><rect class="tt" x="86" y="70" width="10" height="2" rx="1"/>`,
    // the brood mother: a huge bug with a fat egg sac
    brood: `<path class="ts" d="M6 62 Q4 40 26 38 Q44 36 50 50 Q52 66 34 74 Q14 80 6 62 Z"/><path class="tl" d="M14 48 Q24 46 30 54 M12 60 Q24 58 32 66"/>
      <g class="tl" style="stroke-width:3"><path d="M44 66 L36 86 M52 68 L50 90 M62 68 L66 90 M70 64 L80 84"/></g>
      <path d="M40 50 Q46 34 66 34 Q86 36 90 52 Q90 66 70 70 L52 70 Q40 64 40 50 Z"/><circle class="tw" cx="80" cy="46" r="4"/><circle class="tw" cx="72" cy="42" r="3"/>
      <path class="tt" d="M88 54 L98 52 L96 58 Z M86 60 L96 64 L90 66 Z"/>`,
    // a crawler: a fast, low bug with pincers
    crawler: `<g class="tl" style="stroke-width:2.6"><path d="M30 66 L18 84 M40 68 L34 88 M56 68 L60 88 M66 66 L76 84"/></g>
      <path d="M14 62 Q14 48 34 46 L60 46 Q80 48 82 60 Q80 72 60 72 L34 72 Q14 72 14 62 Z"/><path class="ts" d="M30 48 Q40 56 30 70 M46 46 Q56 58 46 72"/>
      <circle class="tw" cx="74" cy="54" r="3.4"/><path class="tt" d="M80 58 Q92 52 96 58 Q90 58 86 62 Z M80 64 Q92 68 96 64 Q90 62 86 60 Z"/>`,
    // a spitter: a bug with a swollen acid sac and a long neck
    spitter: `<g class="tl" style="stroke-width:2.6"><path d="M32 70 L24 88 M44 72 L42 90 M56 72 L60 90"/></g><ellipse class="tw" cx="34" cy="56" rx="20" ry="16"/>
      <path d="M44 60 Q50 50 60 46 L70 40 Q80 36 84 44 Q84 52 76 54 L62 62 Q52 70 44 66 Z"/><circle class="tt" cx="76" cy="44" r="3"/><path class="tt" d="M84 46 L94 44 L92 50 Z"/>
      <path class="tl" d="M24 50 Q30 46 36 50 M26 60 Q34 56 42 60" style="stroke:#3a6a14"/>`,
    // a grub: a fat, curled larva
    grub: `<path d="M20 74 Q12 60 24 52 Q38 44 56 48 Q76 52 80 66 Q82 80 66 82 L32 82 Q22 82 20 74 Z"/><path class="tl" d="M34 50 Q38 66 34 80 M48 48 Q52 66 48 82 M62 52 Q66 68 62 82"/><circle class="tt" cx="74" cy="62" r="3"/>`,
  });
  Object.assign(SVG, {
    // the AI Core: a glowing brain in a glass dome on a big machine
    core: `<path class="ts" d="M14 90 H86 L80 70 H20 Z"/><rect x="22" y="56" width="56" height="16" rx="3"/><path class="tl" d="M30 60 H44 M30 66 H40 M56 60 H70 M60 66 H70"/>
      <circle class="tw" cx="50" cy="64" r="4"/><path class="ts" d="M26 56 Q26 18 50 16 Q74 18 74 56 Z" style="opacity:.55"/>
      <path class="tw" d="M36 46 Q34 30 46 28 Q52 22 58 28 Q68 30 66 44 Q64 52 50 52 Q38 52 36 46 Z"/><path class="tl" d="M50 28 V52 M40 36 Q46 38 44 44 M60 36 Q54 38 56 44"/>`,
    // a laser turret: a cannon on a three-legged mount
    turret: `<path class="tl" d="M50 66 L28 90 M50 66 L72 90 M50 66 V90" style="stroke-width:4;stroke:var(--tt)"/><circle class="tt" cx="50" cy="64" r="8"/>
      <path d="M30 60 Q30 40 50 40 Q70 40 70 60 Z"/><rect class="ts" x="62" y="46" width="30" height="8" rx="3"/><rect class="tw" x="88" y="47.5" width="6" height="5" rx="2"/><circle class="tw" cx="46" cy="50" r="4"/>`,
    // a mech: a walking battle robot with a cannon arm
    mech: `<path d="M32 70 L26 90 H38 L42 72 Z M60 70 L66 90 H78 L70 72 Z"/><path class="tt" d="M22 90 H40 V94 H22 Z M62 90 H80 V94 H62 Z"/>
      <path d="M28 40 Q28 30 40 30 H64 Q76 30 76 42 L72 70 H32 Z"/><path class="tw" d="M54 36 H70 L68 44 H54 Z"/><path class="tl" d="M36 52 H68 M36 60 H68"/>
      <rect class="ts" x="70" y="44" width="10" height="14" rx="3"/><rect class="tt" x="78" y="48" width="18" height="6" rx="2"/><rect class="ts" x="18" y="40" width="12" height="20" rx="3"/>`,
    // a robot soldier: boxy head with a glowing visor, a blaster
    bot: `<path class="tt" d="M38 64 L36 88 H47 L50 72 L53 88 H64 L62 64 Z"/><path d="M36 40 Q36 34 44 34 H58 Q64 34 64 40 L62 66 H38 Z"/><rect class="ts" x="40" y="44" width="20" height="10" rx="2"/><circle class="tw" cx="50" cy="49" r="3"/>
      <rect x="40" y="14" width="22" height="18" rx="4"/><rect class="tw" x="48" y="19" width="14" height="5" rx="2"/><path class="tl" d="M44 14 V8"/><circle class="tw" cx="44" cy="7" r="2"/>
      <path class="tt" d="M52 44 H82 V48 H60 L58 54 H52 Z"/><rect class="tw" x="80" y="44.5" width="4" height="3" rx="1"/>`,
    // a repair drone: a small flying robot with a wrench arm
    fixer: `<rect class="tt" x="19" y="33" width="4" height="8"/><rect class="tt" x="77" y="33" width="4" height="8"/><path class="rot" d="M7 33 H35" style="stroke-width:2.2"/><path class="rot" d="M65 33 H93" style="stroke-width:2.2"/>
      <rect class="tt" x="18" y="39.5" width="64" height="3.6" rx="1.5"/><circle cx="50" cy="46" r="11"/><circle class="tw" cx="54" cy="45" r="3.5"/>
      <path class="tl" d="M50 57 L60 66" style="stroke-width:2.4"/><path class="ts" d="M58 64 L66 62 L68 66 L64 70 L60 68 Z"/>`,
    // a tripod: a tall three-legged alien walker with a dome head and a heat ray
    tripod: `<path class="tl" d="M50 46 L24 92 M50 46 L76 92 M50 46 L52 92" style="stroke-width:3.4;stroke:var(--tt)"/>
      <path d="M28 38 Q28 18 50 16 Q74 18 74 38 Q74 46 50 48 Q28 46 28 38 Z"/><path class="ts" d="M28 38 Q50 30 74 38 Q74 46 50 48 Q28 46 28 38 Z"/>
      <circle class="tw" cx="62" cy="30" r="5"/><rect class="tt" x="70" y="34" width="20" height="5" rx="2"/><circle class="tw" cx="90" cy="36.5" r="3"/>`,
    // a flying saucer with a dome and lights
    saucer: `<path class="ts" d="M38 36 Q38 22 50 22 Q62 22 62 36 Z" style="opacity:.7"/><ellipse cx="50" cy="42" rx="42" ry="10"/><ellipse class="ts" cx="50" cy="46" rx="26" ry="5"/>
      <circle class="tw" cx="22" cy="42" r="2.6"/><circle class="tw" cx="36" cy="44.5" r="2.6"/><circle class="tw" cx="50" cy="45.5" r="2.6"/><circle class="tw" cx="64" cy="44.5" r="2.6"/><circle class="tw" cx="78" cy="42" r="2.6"/>`,
    // a cloaked alien trooper: a big head, huge eyes, a ray gun
    alien: `<path class="tt" d="M40 64 L38 88 H48 L50 72 L52 88 H62 L60 64 Z"/><path d="M38 40 Q38 34 46 34 H56 Q62 34 62 40 L60 66 H40 Z"/>
      <path d="M36 20 Q36 6 50 6 Q66 6 66 20 Q66 32 52 34 Q38 32 36 20 Z"/><path class="tt" d="M50 18 Q56 14 62 18 Q60 24 54 24 Z"/><path class="tt" d="M40 18 Q44 15 48 18 Q47 23 43 23 Z"/>
      <path class="tt" d="M52 44 H74 L78 41 V51 L74 48 H60 L58 54 H52 Z"/><circle class="tw" cx="79" cy="46" r="3"/>`,
  });
  root.CVT_TROOPS = { SVG, soldier, prone };
})(typeof window !== 'undefined' ? window : globalThis);
