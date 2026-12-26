// Modified Chess: the drawings, colors, texts and lessons of the newer battles (their rules are in battles2.js, and what
// moves and flashes on the board is in show2.js). Drawings are 100×100, like in troops.js: side view, facing right (the page
// turns them around). The ones marked `flat` are seen from above and never turned around: the train, the fortress, the trucks.
(function (root) {
  'use strict';
  const { soldier } = root.CVT_TROOPS;
  const W = (x, y, r) => `<circle class="tt" cx="${x}" cy="${y}" r="${r}"/><circle class="tw2" cx="${x}" cy="${y}" r="${(r * .55).toFixed(1)}"/><circle class="th" cx="${x}" cy="${y}" r="${(r * .2).toFixed(1)}"/>`;
  const dots = (list, r) => list.map(([x, y]) => `<circle class="th" cx="${x}" cy="${y}" r="${r || 1.3}"/>`).join('');
  const FIRE = 'style="fill:#ffb02e;stroke:#c2570a"', BONE = 'style="fill:#f6efdc"';
  // ----- the train, from above (its front points up; the page turns each car along the rails) -----
  const WAGON = `${[16, 36, 56, 76].map(y => `<rect class="tt" x="19" y="${y}" width="8" height="12" rx="3"/><rect class="tt" x="73" y="${y}" width="8" height="12" rx="3"/>`).join('')}<rect class="tt" x="45" y="-3" width="10" height="106" rx="3"/>
      <rect class="ts" x="23" y="6" width="54" height="88" rx="7"/><rect x="28" y="11" width="44" height="78" rx="5"/>${dots([[32, 15], [68, 15], [32, 50], [68, 50], [32, 85], [68, 85]])}`;
  const hatch = (x, y) => `<circle class="ts" cx="${x}" cy="${y}" r="9"/><circle class="tt" cx="${x}" cy="${y}" r="6.5"/><path class="tw" d="M${x - 5} ${y + 1} Q${x} ${y - 8} ${x + 5} ${y + 1} Q${x} ${y + 4} ${x - 5} ${y + 1} Z"/>`;
  const rocketUp = (x, y) => `<path class="tw2" d="M${x - 4} ${y + 20} V${y + 5} H${x + 4} V${y + 20} Z"/><path d="M${x - 4} ${y + 5} Q${x - 3} ${y - 3} ${x} ${y - 5} Q${x + 3} ${y - 3} ${x + 4} ${y + 5} Z" style="fill:#d8402f"/>`;
  // ----- one plate of the walking fortress (they fit together into one big machine) -----
  const PLATE = '<rect x="-.8" y="-.8" width="101.6" height="101.6" class="ts" style="stroke-width:.8"/>';
  const SVG = {
    loco: `${[24, 42, 60].map(y => `<rect class="tt" x="20" y="${y}" width="9" height="14" rx="3"/><rect class="tt" x="71" y="${y}" width="9" height="14" rx="3"/>`).join('')}<path class="tl" d="M24 30 V68 M76 30 V68" style="stroke-width:3"/>
      <path class="tt" d="M27 16 L50 -1 L73 16 L68 22 H32 Z"/><path class="tl" d="M38 9 L42 20 M62 9 L58 20 M50 2 V20" style="stroke:#8b8f88"/>
      <rect class="ts" x="29" y="14" width="42" height="82" rx="6"/><rect x="33" y="12" width="34" height="56" rx="16"/><path class="tl" d="M33 31 H67 M33 46 H67"/>
      <circle class="tt" cx="50" cy="23" r="8.5"/><circle class="th" cx="50" cy="23" r="4.6"/><circle class="ty" cx="50" cy="38" r="5"/><circle class="ty" cx="50" cy="54" r="5"/>
      <rect class="tw" x="25" y="62" width="50" height="22" rx="4"/><path class="tl" d="M33 67 H67 M33 73 H67 M33 79 H67" style="opacity:.55"/><rect class="tt" x="32" y="86" width="36" height="9" rx="2"/>${dots([[38, 90], [45, 92], [51, 89], [57, 92], [63, 90]], 2)}<rect class="tt" x="45" y="95" width="10" height="8"/>`,
    guncar: `${WAGON}<circle class="ts" cx="50" cy="55" r="20"/><path class="tt" d="M45.5 2 H54.5 V44 H45.5 Z"/><rect class="tt" x="43" y="-2" width="14" height="8" rx="2"/><circle cx="50" cy="55" r="14.5"/><rect class="tt" x="43" y="52" width="14" height="9" rx="2"/><circle class="tw" cx="50" cy="45" r="2.6"/>`,
    troopcar: `${WAGON}<path class="tl" d="M36 13 V87 M64 13 V87" style="opacity:.5"/>${hatch(50, 26)}${hatch(50, 50)}${hatch(50, 74)}`,
    rocketcar: `${WAGON}<rect class="tt" x="31" y="18" width="38" height="60" rx="4"/>${[39, 50, 61].map(x => rocketUp(x, 25) + rocketUp(x, 53)).join('')}`,
    tailcar: `${WAGON}${Array.from({ length: 10 }, (_, k) => { const a = k * .6283, x = 50 + Math.cos(a) * 17, y = 44 + Math.sin(a) * 17; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="7" ry="4.6" style="fill:#c9ad78" transform="rotate(${Math.round(a * 57.3 + 90)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`; }).join('')}
      <path class="tt" d="M47 16 H53 V44 H47 Z"/><circle class="tw" cx="50" cy="46" r="8"/><circle cx="50" cy="82" r="4.5" style="fill:#ff4a3a"/>`,
    railman: soldier({ gear: 'cap', weapon: 'rifle', back: 'pack' }),

    // ----- zero gravity -----
    astro: `<path ${FIRE} d="M26 62 L20 80 L29 73 L34 84 L38 62 Z"/><rect class="tt" x="22" y="34" width="18" height="29" rx="7"/>
      <path class="ts" d="M40 60 L31 78 L42 85 L54 66 Z M50 62 L57 82 L68 79 L64 58 Z"/><rect class="tt" x="26" y="77" width="17" height="9" rx="4" transform="rotate(24 34 81)"/><rect class="tt" x="55" y="79" width="17" height="9" rx="4" transform="rotate(-12 63 83)"/>
      <path d="M36 42 Q36 35 44 35 H58 Q66 35 66 43 L65 64 H38 Z"/><rect class="tt" x="44" y="50" width="16" height="9" rx="2"/><circle class="tw" cx="48.5" cy="54.5" r="1.8"/><circle class="tw" cx="55" cy="54.5" r="1.8"/>
      <circle cx="52" cy="22" r="16.5"/><path class="tw" d="M49 12.5 Q66 10 67.5 22 Q67 33 51 32 Q45 23 49 12.5 Z"/><path class="tl" d="M56 16 Q62 16 63 21" style="stroke:#fff;stroke-width:2.4;stroke-linecap:round"/>
      <path d="M45 41 Q45 51 56 52 L69 50 L68 43.5 L57 44.5 Q53 44 52 40 Z"/><path class="tt" d="M65 42 H80 L83 37 H88 V55 H83 L80 50 H75 L73 58 H66 Z"/><circle class="tw" cx="90" cy="46" r="4.4"/>`,
    pod: `<path ${FIRE} d="M14 40 L1 46 L9 50 L1 56 L14 61 Z"/><path class="ts" d="M28 32 L12 11 L42 27 Z M28 68 L12 89 L42 73 Z"/><rect class="tt" x="11" y="37" width="12" height="27" rx="3"/>
      <path d="M20 36 Q28 26 46 26 H62 V74 H46 Q28 74 20 64 Z"/><path class="ts" d="M21 60 Q40 66 62 63 V74 H46 Q28 74 21 60 Z"/><circle class="tt" cx="42" cy="46" r="11"/><circle class="tw" cx="42" cy="46" r="7.6"/><path class="tl" d="M38 43 Q40 40 44 41" style="stroke:#fff;stroke-width:2"/>
      <rect class="tt" x="59" y="21" width="10" height="58" rx="3"/><path class="tw2" d="M69 25 L98 50 L69 75 Z"/><path class="tl" d="M76 31 Q80 50 75 70 M85 39 Q88 50 84 62" style="stroke-width:2"/>`,
    cruiser: `<path ${FIRE} d="M8 38 L-3 43 L8 48 Z M8 52 L-3 57 L8 61 Z"/><rect class="tt" x="6" y="37" width="9" height="12" rx="2"/><rect class="tt" x="6" y="51" width="9" height="11" rx="2"/><path d="M16 36 L10 13 L32 34 Z"/>
      <path d="M13 40 L28 33 H72 L94 45 L97 51 L88 57 H14 Z"/><path class="ts" d="M14 57 H88 L78 67 H24 Z"/><path class="ts" d="M36 33 L42 19 H60 L67 33 Z"/><path class="tw" d="M50 23 H60 L63 29 H49 Z"/><path class="tl" d="M46 19 V10 M41 13 H51"/>
      <path class="ts" d="M36 66 H64 L60 80 H42 Z"/><rect class="tt" x="54" y="69" width="40" height="8" rx="2"/><rect class="tt" x="88" y="65" width="10" height="16" rx="3"/>${[30, 40, 50, 60, 70, 80].map(x => `<circle class="tw" cx="${x}" cy="46" r="2.4"/>`).join('')}`,

    // ----- the void fleet -----
    raider: `<path ${FIRE} d="M16 44 L2 50 L16 56 Z" style="fill:#7ff7e2;stroke:#1d8f7f"/><path class="ts" d="M40 42 L16 10 L31 13 L66 44 Z M40 58 L16 90 L31 87 L66 56 Z"/><path d="M12 42 L36 36 H60 L97 50 L60 64 H36 L12 58 L22 50 Z"/>
      <path class="tw" d="M46 42 H60 L74 49 H44 Z"/><path class="tl" d="M30 58 H62"/><rect class="tt" x="28" y="13" width="20" height="4.4" rx="2" transform="rotate(12 38 15)"/><rect class="tt" x="28" y="82" width="20" height="4.4" rx="2" transform="rotate(-12 38 84)"/>`,
    tug: `<rect class="tt" x="4" y="38" width="12" height="9" rx="2"/><rect class="tt" x="4" y="53" width="12" height="9" rx="2"/><path d="M14 34 Q18 24 34 24 H46 Q58 28 58 50 Q58 72 46 76 H34 Q18 76 14 66 Z"/><path class="ts" d="M15 62 Q34 70 56 62 Q52 74 46 76 H34 Q18 76 15 62 Z"/><path class="tw" d="M36 32 H46 Q52 36 52 46 H34 Z"/>
      <path d="M92 20 V34 H78 Q66 38 66 50 Q66 62 78 66 H92 V80 H76 Q50 76 50 50 Q50 24 76 20 Z" style="fill:#e0483c"/><path class="tw2" d="M82 20 H93 V34 H82 Z M82 66 H93 V80 H82 Z"/>`,
    repulsor: `<rect class="tt" x="3" y="42" width="11" height="16" rx="3"/><path d="M12 36 L30 28 H50 V72 H30 L12 64 Z"/><path class="ts" d="M12 58 L50 60 V72 H30 L12 64 Z"/><path class="tw" d="M28 35 H42 V45 H24 Z"/><path class="ts" d="M50 34 L62 18 H70 V82 H62 L50 66 Z"/>
      <ellipse class="tt" cx="71" cy="50" rx="10" ry="33"/><ellipse class="tw2" cx="73" cy="50" rx="6.5" ry="24"/><ellipse class="tw" cx="75" cy="50" rx="4" ry="12"/><path class="tl" d="M84 24 Q94 50 84 76 M91 32 Q99 50 91 68" style="stroke:var(--tw);stroke-width:3;stroke-linecap:round"/>`,
    warden: `<path d="M10 36 L2 42 V58 L10 64 Z" class="tt"/><path class="ts" d="M22 34 L30 12 H46 L52 34 Z M22 66 L30 88 H46 L52 66 Z"/><path d="M8 34 H62 L84 42 V58 L62 66 H8 Z"/><path class="ts" d="M8 54 H84 V58 L62 66 H8 Z"/><path class="tt" d="M66 45 H97 V55 H66 Z"/><rect class="tt" x="90" y="41" width="8" height="18" rx="2"/>
      <path class="tw" d="M38 38 H56 L64 45 H38 Z"/><path class="ts" d="M14 26 H30 V34 H14 Z M14 66 H30 V74 H14 Z"/>${dots([[16, 41], [26, 41], [16, 48], [26, 48]], 1.7)}<circle class="tw" cx="38" cy="20" r="3.4"/><circle class="tw" cx="38" cy="80" r="3.4"/>`,

    // ----- the time travelers -----
    tmachine: `<path class="tt" d="M28 80 L20 95 H34 L40 84 Z M72 80 L80 95 H66 L60 84 Z"/><path class="tl" d="M50 17 V7" style="stroke-width:3"/><circle class="tw" cx="50" cy="6" r="5.5"/><rect class="tt" x="6" y="40" width="13" height="24" rx="4"/><rect class="tt" x="81" y="40" width="13" height="24" rx="4"/><path class="tl" d="M7 47 H18 M7 54 H18 M82 47 H93 M82 54 H93" style="stroke:var(--tw)"/>
      <circle cx="50" cy="52" r="35"/><circle class="ts" cx="50" cy="52" r="28"/><circle cx="50" cy="52" r="23" ${BONE}/><path class="tl" d="M50 32 V36.5 M50 67.5 V72 M30 52 H34.5 M65.5 52 H70 M36 38 L39 41 M64 38 L61 41 M36 66 L39 63 M64 66 L61 63" style="stroke-width:2.2"/>
      <path class="tl" d="M50 52 V38 M50 52 L60 58" style="stroke-width:3.6;stroke-linecap:round"/><circle cx="50" cy="52" r="3.4" style="fill:#d8402f"/>${dots([[24, 34], [76, 34], [24, 70], [76, 70]], 2)}`,
    raptor: `<path d="M36 47 Q17 44 2 28 Q8 52 34 62 Z"/><path d="M39 60 L32 74 L43 82 L38 93 H55 L50 86 L53 78 L46 72 L56 62 Z"/><path class="ts" d="M52 60 L60 72 L66 80 L63 93 H77 L73 86 L74 77 L66 69 L64 57 Z"/>
      <path d="M31 47 Q42 34 57 41 L56 33 Q60 17 72 13 Q82 11 95 21 L97 28 L79 32 Q71 38 69 53 Q61 67 45 67 Q31 64 31 47 Z"/><path class="ts" d="M77 32 L95 29.5 L79 40 Q75 40 77 32 Z"/><path d="M80 31.6 l2 4 l2 -4.4 Z M86 30.6 l2 3.6 l1.6 -4 Z" ${BONE}/>
      <circle class="tw" cx="77" cy="21" r="3.6"/><circle class="th" cx="78" cy="21" r="1.7"/><circle class="th" cx="93" cy="23" r="1"/><path class="ts" d="M63 52 L76 57 L81 52 L79 62 L64 60 Z"/><path class="tt" d="M37 43 L42 56 L46 39 Z M49 38.5 L53 52 L57 41 Z M22 44 L28 55 L31 47 Z M60 28 L68 33 L64 22 Z"/>`,
    mammoth: `<path class="ts" d="M14 60 V90 H28 V64 Z M44 64 V90 H58 V62 Z"/><path d="M8 54 Q6 28 34 24 Q56 20 66 34 L70 66 H66 V91 H52 V70 H34 V91 H20 V66 Q8 66 8 54 Z"/><path class="ts" d="M9 50 Q12 72 22 62 Q26 76 35 64 Q42 78 50 65 Q58 74 68 58 L67 48 Z"/>
      <path d="M22 25 Q36 20 52 25 L55 48 H20 Z" style="fill:#b8402f"/><path class="ty" d="M20 45 H55.5 L56 50 H19.5 Z"/><path d="M56 40 Q54 13 72 12 Q88 13 88 34 L86 50 Q87 66 96 72 L90 80 Q75 72 76 55 Q60 56 56 40 Z"/><path class="ts" d="M58 28 Q48 41 60 53 Q70 44 67 28 Z"/><path class="ts" d="M62 13 Q71 5 82 14 Q74 18 62 13 Z"/>
      <path d="M75 47 Q93 55 97 35 Q101 62 76 61 Z" ${BONE}/><circle class="th" cx="77" cy="32" r="2.4"/><rect class="tt" x="19" y="87" width="16" height="6" rx="2"/><rect class="tt" x="51" y="87" width="16" height="6" rx="2"/>`,
    catapult: `<path class="ts" d="M36 72 L52 26 H60 L48 72 Z"/><path d="M6 68 H94 V77 H6 Z"/><path class="ts" d="M52 26 H60 L76 72 H66 Z"/><circle class="tt" cx="56" cy="34" r="5"/><path d="M10 60 L62 28 L67 35 L15 67 Z"/><path class="tt" d="M1 52 Q3 70 20 68 L26 58 Q14 60 9 50 Z"/><circle cx="14" cy="50" r="11" style="fill:#9ca0a8"/><path class="tl" d="M8 47 Q12 42 17 45 M14 55 Q19 55 21 51"/>
      <path class="tl" d="M64 32 L84 68" style="stroke-width:2.4;stroke:#d9c08c"/><rect class="tt" x="79" y="56" width="11" height="12" rx="2"/>${W(22, 82, 11)}${W(78, 82, 11)}`,
    musket: soldier({ gear: '', weapon: 'long' }) + `<path class="tl" d="M40 36 L60 58" style="stroke:#f3ede0;stroke-width:3.4"/><path class="tt" d="M34 21 Q42 5 52 11 Q63 5 70 20 Q60 16.5 52 21 Q43 16.5 34 21 Z"/><path class="ty" d="M56 12 L63 5 L62 14 Z"/>`,
    hover: `<ellipse class="tw" cx="50" cy="87" rx="36" ry="5" style="opacity:.55;stroke:none"/><path class="ts" d="M6 66 L18 55 H84 L96 66 L86 78 H15 Z"/><path class="tw" d="M20 78 H34 L31 83 H23 Z M44 78 H58 L55 83 H47 Z M68 78 H82 L79 83 H71 Z"/><path d="M13 58 L26 43 H72 L90 58 Z"/><path d="M32 43 Q35 27 50 27 Q65 27 68 43 Z"/><path class="tw" d="M46 32 H61 L64 38 H45 Z"/>
      <path class="tt" d="M64 33 H90 V40 H64 Z"/><circle class="tw" cx="93" cy="36.5" r="5"/><path class="tl" d="M20 63 H80" style="stroke:var(--tw);stroke-width:2.4"/>`,

    // ----- the laser maze (the cannon is seen from above, pointing down the board) -----
    emitter: `<path class="tt" d="M18 6 H82 L97 34 L82 62 H18 L3 34 Z"/><path d="M23 10 H77 L90 34 L77 58 H23 L10 34 Z"/><path class="ts" d="M34 54 H66 V84 H34 Z"/><path class="tt" d="M29 82 H71 V95 H29 Z"/><path class="tw" d="M42 95 H58 V101 H42 Z"/><path class="tl" d="M34 62 H66 M34 69 H66 M34 76 H66" style="stroke-width:2.4"/>
      <circle class="ts" cx="50" cy="33" r="21"/><circle class="tt" cx="50" cy="33" r="16"/><circle class="tw" cx="50" cy="33" r="11"/><circle cx="50" cy="33" r="4.6" style="fill:#fff;stroke:none"/>${dots([[27, 16], [73, 16], [16, 34], [84, 34], [27, 52], [73, 52]], 2)}`,
    mbot: `<path class="tl" d="M44 24 V13" style="stroke-width:3"/><ellipse class="prop" cx="44" cy="12" rx="25" ry="3.6"/><path class="tl" d="M62 56 L80 62" style="stroke-width:5"/><path class="tl" d="M28 60 L18 72" style="stroke-width:5"/><path class="tt" d="M10 70 L20 66 L24 76 L18 74 L14 80 Z"/>
      <circle cx="44" cy="46" r="23"/><path class="ts" d="M22 53 Q44 66 66 53 Q62 69 44 69 Q26 69 22 53 Z"/><circle class="tt" cx="52" cy="43" r="12.5"/><circle class="tw" cx="53" cy="43" r="7.6"/><circle cx="55.5" cy="40.5" r="2.4" style="fill:#fff;stroke:none"/><rect class="tw2" x="78" y="38" width="9" height="46" rx="4" transform="rotate(20 82 61)"/><path class="tl" d="M83 48 L79 60" style="stroke:#fff;stroke-width:2"/>`,
    zapper: `<path class="ts" d="M34 62 L30 86 H45 L49 68 L53 86 H68 L64 62 Z"/><rect class="tt" x="26" y="84" width="21" height="8" rx="3"/><rect class="tt" x="51" y="84" width="21" height="8" rx="3"/><path d="M28 36 H70 L66 65 H32 Z"/><rect class="tt" x="40" y="46" width="18" height="11" rx="2"/><circle class="tw" cx="49" cy="51.5" r="3.4"/>
      <path d="M34 12 H62 Q68 12 68 18 V33 H34 Z"/><path class="tt" d="M46 18 H69 V26 H46 Z"/><rect class="tw" x="50" y="20" width="18" height="4" rx="2"/><path class="tl" d="M38 12 V4"/><circle class="tw" cx="38" cy="4" r="2.6"/><path class="ts" d="M34 38 H48 V52 H34 Z"/><path class="tt" d="M42 40 H86 V51 H42 Z"/><rect class="tt" x="80" y="36" width="9" height="19" rx="2"/><circle class="tw" cx="92" cy="45.5" r="4.4"/>`,
    prism: `<rect class="tt" x="8" y="70" width="82" height="20" rx="10"/>${[19, 33, 47, 61, 78].map(x => `<circle class="tw2" cx="${x}" cy="80" r="6.4"/><circle class="th" cx="${x}" cy="80" r="2"/>`).join('')}<path d="M6 71 L14 57 H78 L94 71 Z"/><path class="ts" d="M22 57 L28 48 H70 L76 57 Z"/>
      <path d="M50 4 L76 48 H24 Z" style="fill:#d9f7ff"/><path d="M50 4 L50 48 H24 Z" style="fill:#9fe6ff"/><path d="M50 22 L62 48 H50 Z" style="fill:#ffb3c6;stroke:none"/><path d="M50 32 L70 48 H60 Z" style="fill:#ffe08a;stroke:none"/><path class="tl" d="M50 4 L76 48 H24 Z M50 4 V48"/><circle class="tw" cx="50" cy="4" r="4"/>`,

    // ----- the mechs -----
    mstomp: `<rect class="tt" x="17" y="8" width="8" height="20" rx="2"/><path class="ts" d="M28 58 L20 74 L25 88 H42 L39 74 L48 60 Z M53 60 L61 74 L58 88 H76 L79 73 L70 57 Z"/><path class="tt" d="M16 85 H46 L50 95 H12 Z M53 85 H80 L88 95 H50 Z"/><path d="M18 30 L32 17 H66 L80 30 V54 L69 65 H31 L18 54 Z"/>
      <path class="tw" d="M50 23 H66 L74 31 V43 H50 Z"/><path class="tl" d="M61 23 V43"/><path class="ts" d="M20 48 H78 V54 L69 65 H31 L20 54 Z"/><path class="tt" d="M52 48 H88 V60 H52 Z"/><rect class="tt" x="84" y="44" width="12" height="20" rx="3"/><circle cx="42" cy="51" r="11"/><circle class="tt" cx="42" cy="51" r="4"/>`,
    mlong: `<path class="ts" d="M38 58 L26 72 L32 90 H42 L38 74 L50 62 Z M52 60 L62 73 L60 90 H71 L73 71 L62 57 Z"/><path class="tt" d="M24 87 H45 L48 95 H20 Z M56 87 H74 L80 95 H54 Z"/><path d="M30 30 L42 20 H60 L70 32 L66 60 H36 Z"/><path class="tw" d="M50 25 H60 L66 33 V41 H50 Z"/><path class="ts" d="M34 48 H68 L66 60 H36 Z"/>
      <path class="tt" d="M22 11 H99 V17 H60 L56 24 H34 L30 17 H22 Z"/><rect class="tt" x="44" y="3" width="17" height="7" rx="2"/><circle class="tw" cx="62" cy="6.5" r="3"/><path class="tl" d="M38 24 L34 34" style="stroke-width:5"/><path class="tl" d="M30 38 L18 30 L20 14" style="stroke-width:2.4"/>`,
    mhop: `<path class="ts" d="M42 56 L22 60 L34 78 L26 90 H38 L46 76 L36 66 L52 62 Z M56 56 L74 58 L64 74 L72 90 H84 L76 74 L86 58 L60 50 Z"/><path class="tt" d="M18 88 H42 L44 95 H16 Z M66 88 H90 L94 95 H66 Z"/><path d="M28 32 Q34 18 52 18 Q72 18 76 34 L72 54 H34 Z"/><path class="tw" d="M50 23 Q66 23 70 35 L69 44 H50 Z"/><path class="ts" d="M32 44 H74 L72 54 H34 Z"/>
      <path class="tt" d="M14 10 H46 V28 H14 Z"/>${[20, 30, 40].map(x => `<circle cx="${x}" cy="19" r="4" style="fill:#d8402f"/>`).join('')}<path class="tt" d="M58 6 H90 V20 H58 Z"/><path d="M90 6 L98 9.5 L90 13 Z M90 13 L98 16.5 L90 20 Z" style="fill:#d8402f"/>`,
    mtitan: `<path class="ts" d="M28 58 L18 74 L22 88 H44 L42 72 L50 60 Z M50 60 L60 72 L58 88 H80 L84 72 L72 57 Z"/><path class="tt" d="M12 84 H48 L52 97 H8 Z M52 84 H84 L93 97 H50 Z"/><path class="ty" d="M44 11 L38 -2 L50 5 L55 -5 L60 5 L72 -2 L66 11 Z"/><path d="M42 10 H68 L72 26 H40 Z"/><path class="tw" d="M54 14 H69 L71 21 H54 Z"/>
      <path d="M16 28 L32 20 H72 L88 30 L82 56 L72 66 H30 L20 56 Z"/><path class="ts" d="M20 48 L84 48 L82 56 L72 66 H30 L20 56 Z"/><circle class="tt" cx="54" cy="44" r="10"/><circle class="tw" cx="54" cy="44" r="6"/><path class="ty" d="M30 27 H76 L74 32 H31 Z"/><path d="M4 22 Q14 12 28 20 V44 Q14 48 4 40 Z"/><path class="tt" d="M22 48 H50 V60 H22 Z M76 36 H98 V47 H76 Z M76 50 H98 V60 H76 Z"/><circle class="ts" cx="77" cy="48" r="13"/><circle class="tt" cx="77" cy="48" r="5"/>`,
    pilot: soldier({ gear: '', weapon: '' }) + `<path d="M39 27 Q37 10 51 10 Q64 11 64 25 L63 31 H45 Z"/><path class="tw" d="M49 18 H64.5 V27 Q57 30 50 27 Z"/><path d="M44 37 Q40 46 47 50 L64 47 L63 42.5 L50 43.5 Q49 40 48 37 Z"/><path class="tt" d="M62 41 H76 V45 H68 L67 51 H62 Z"/><path class="tf" d="M41 52 H61 V55 H41 Z"/>`,

    // ----- the walking fortress: nine plates, seen from above; its face is at the front -----
    fleg: `<path class="tl" d="M58 58 L26 24" style="stroke:#15170f;stroke-width:27;stroke-linecap:round"/><path class="tl" d="M58 58 L26 24" style="stroke:var(--tt);stroke-width:23;stroke-linecap:round"/><path d="M101 22 Q58 24 41 41 Q24 58 22 101 H101 Z" class="ts"/><path d="M101 32 Q64 34 49 49 Q34 64 32 101 H101 Z"/><circle class="tt" cx="62" cy="62" r="15"/><circle class="tw2" cx="62" cy="62" r="9"/><circle class="th" cx="62" cy="62" r="3"/>
      <path class="tt" d="M4 30 L-6 14 L8 18 L8 -4 L20 10 L34 0 L31 17 Q34 32 22 34 Q10 36 4 30 Z"/><circle class="tw2" cx="19" cy="20" r="8"/>${dots([[88, 44], [44, 88], [90, 90]], 2)}`,
    fgate: `<path d="M-1 -1 H101 V64 L88 92 H12 L-1 64 Z"/><path class="ts" d="M-1 -1 H101 V12 H-1 Z"/><path class="tt" d="M8 24 L48 40 L46 52 Q26 54 14 44 Z M92 24 L52 40 L54 52 Q74 54 86 44 Z"/><path class="tw" d="M17 33 L42 43 L40 48 Q26 49 19 41 Z M83 33 L58 43 L60 48 Q74 49 81 41 Z"/>
      <path class="tt" d="M18 62 H82 L74 96 H26 Z"/><path d="M30 94 Q28 80 38 72 Q40 80 46 68 Q52 78 58 70 Q60 80 66 74 Q72 84 70 94 Z" ${FIRE}/><path d="M40 94 Q40 84 48 80 Q58 84 59 94 Z" style="fill:#ffe98a;stroke:none"/><path d="M20 62 l6 11 l6 -11 Z M34 62 l6 11 l6 -11 Z M54 62 l6 11 l6 -11 Z M68 62 l6 11 l6 -11 Z" ${BONE}/>${dots([[10, 6], [50, 6], [90, 6], [8, 70], [92, 70]], 2)}`,
    fcan: `${PLATE}<path d="M10 4 H101 V96 H10 Q2 50 10 4 Z"/><circle class="ts" cx="52" cy="50" r="30"/><path class="tt" d="M-12 40 H40 V48 H-12 Z M-12 53 H40 V61 H-12 Z"/><rect class="tt" x="-18" y="36" width="12" height="15" rx="2"/><rect class="tt" x="-18" y="50" width="12" height="15" rx="2"/><circle cx="54" cy="50" r="22"/><path class="ts" d="M42 38 H66 V62 H42 Z"/><circle class="tw" cx="54" cy="50" r="6"/>${dots([[18, 12], [90, 12], [18, 88], [90, 88]], 2)}`,
    frock: `${PLATE}<path d="M-1 10 Q50 -2 101 10 V101 H-1 Z"/><rect class="tt" x="14" y="16" width="72" height="66" rx="6"/>${[27, 42, 58, 73].map(x => rocketUp(x, 25) + rocketUp(x, 56)).join('')}<path class="ty" d="M8 88 H92 V94 H8 Z"/><path class="tl" d="M18 88 L12 94 M32 88 L26 94 M46 88 L40 94 M60 88 L54 94 M74 88 L68 94 M88 88 L82 94" style="stroke-width:3"/>`,
    fcore: `${PLATE}<rect x="4" y="4" width="92" height="92" rx="12"/><circle class="tt" cx="50" cy="50" r="38"/><circle class="tw" cx="50" cy="50" r="28"/><circle cx="50" cy="50" r="15" style="fill:#fff6cf;stroke:none"/><path class="tl" d="M50 14 V28 M50 72 V86 M14 50 H28 M72 50 H86 M25 25 L34 34 M66 66 L75 75 M75 25 L66 34 M34 66 L25 75" style="stroke:var(--tb);stroke-width:5"/>
      <g style="opacity:var(--seal,0);transition:opacity .5s"><circle class="ts" cx="50" cy="50" r="38"/><path class="tl" d="M50 12 V88 M17 31 L83 69 M83 31 L17 69" style="stroke-width:2.6"/><circle cx="50" cy="50" r="13"/><path class="tl" d="M43 50 V45 Q43 40 50 40 Q57 40 57 45 V50" style="stroke-width:3"/><rect class="ty" x="41" y="48" width="18" height="12" rx="2"/></g>`,

    // ----- the ambush -----
    bike: `<path class="tl" d="M24 76 L40 58 L64 60 L78 76" style="stroke-width:5"/>${W(22, 78, 15)}${W(78, 78, 15)}<path d="M34 54 L58 50 L72 56 L68 66 H42 Z"/><path class="tl" d="M68 58 L76 38 L70 35" style="stroke-width:4"/><rect class="tt" x="62" y="46" width="34" height="5" rx="2"/><circle class="tw" cx="80" cy="42" r="3.6"/><path class="tt" d="M14 60 H34 V65 H12 Z"/>
      <path class="ts" d="M42 30 L58 30 L60 52 L52 62 L44 60 L46 50 H40 Z"/><path d="M38 28 Q44 22 55 26 L74 38 L72 43 L54 38 L54 50 H38 Z"/><circle cx="52" cy="16" r="9.5"/><path class="tw" d="M52 12 H62 V19 H53 Z"/><path d="M42 18 L24 12 L28 20 L20 26 L42 25 Z" style="fill:#d8402f"/>`,
    buggy: `<path class="tl" d="M30 58 L38 30 H62 L76 56 M38 30 L52 58 M62 30 L52 58" style="stroke-width:4"/><path class="tt" d="M30 22 H42 V32 H30 Z"/><path class="tt" d="M40 22 H92 V28 H40 Z"/><rect class="tt" x="88" y="19" width="9" height="12" rx="2"/><path d="M8 56 H74 L95 64 V74 H10 Z"/><path class="ts" d="M10 66 H95 V74 H10 Z"/><circle cx="58" cy="46" r="7"/><path class="tw" d="M58 43 H66 V48 H59 Z"/><circle class="tw" cx="90" cy="65" r="3"/>
      <path class="tt" d="M4 46 H16 V58 H4 Z"/>${W(26, 78, 14)}${W(76, 78, 14)}<path class="tl" d="M10 54 V30" /><path d="M10 29 L26 33 L10 40 Z" style="fill:#d8402f"/>`,
    blocker: `<path d="M12 30 H62 V70 H12 Z"/><path class="ts" d="M12 56 H62 V70 H12 Z"/><path d="M62 38 H78 L86 54 V70 H62 Z"/><path class="tt" d="M66 43 H76 L81 53 H66 Z"/><rect class="tw" x="68" y="47" width="10" height="3"/><path class="tt" d="M84 52 L99 38 V84 L84 74 Z"/><path class="tl" d="M89 50 V76 M94 45 V80" style="stroke:var(--tw2)"/><path class="ts" d="M20 18 H44 V30 H20 Z"/><path class="tt" d="M40 21 H66 V26 H40 Z"/>${dots([[16, 34], [30, 34], [44, 34], [58, 34], [16, 52], [30, 52], [44, 52], [58, 52]], 1.6)}
      <path class="tl" d="M18 42 H56" style="stroke-width:3"/>${W(26, 78, 13)}${W(50, 78, 13)}${W(76, 78, 13)}`,
    lurker: soldier({ pose: 'kneel', gear: 'bandana', weapon: '' }) + `<path class="tt" d="M22 36 H78 V45 H22 Z"/><path class="tt" d="M16 33 H26 V48 H16 Z"/><path d="M78 34 L96 40.5 L78 47 Z" style="fill:#d8402f"/><path class="tt" d="M56 45 H62 V56 H56 Z"/><path d="M44 42 Q42 52 50 55 L61 52 L59 47 L51 49 Q49 46 49 42 Z"/>`,
    // your supply truck, from above
    truck: `${[16, 58, 74].map(y => `<rect class="tt" x="19" y="${y}" width="9" height="15" rx="3"/><rect class="tt" x="72" y="${y}" width="9" height="15" rx="3"/>`).join('')}<rect class="ts" x="26" y="6" width="48" height="90" rx="6"/><path d="M29 10 Q50 2 71 10 V32 H29 Z"/><path class="tw" d="M33 18 Q50 12 67 18 V27 H33 Z"/><rect x="25" y="35" width="50" height="60" rx="5"/><path class="tl" d="M25 47 H75 M25 59 H75 M25 71 H75 M25 83 H75" style="opacity:.45"/>
      <path class="ty" d="M50 50 L54 60 L65 60.5 L56.5 67 L59.5 78 L50 71.5 L40.5 78 L43.5 67 L35 60.5 L46 60 Z"/><circle class="ty" cx="33" cy="9" r="2.6"/><circle class="ty" cx="67" cy="9" r="2.6"/>`,
  };

  // ✏️ EDIT: which drawing each unit uses, and its colors (mark: where its number goes; turn: a plate of the fortress, turned)
  const ARM = { ts: '#46513f', tt: '#22261f', tw: '#c9a24a', tw2: '#b9beb2', flat: true }, SUIT = { draw: 'astro', ts: '#b35a22', tt: '#2b2f38', tw: '#8fe3ff', mark: [50, 41.5, 9] }, VOID = { ts: '#553a91', tt: '#241a3d', tw: '#6ff0d8', tw2: '#d5cdf0' };
  const IRON = { tb: '#737a8a', ts: '#525866', tt: '#2a2d36', tw: '#ffb02e', tw2: '#a9afbd', flat: true }, SAND = { ts: '#7a5a34', tt: '#2d2721', tw: '#bfe3f2', tw2: '#8d8374' };
  const LOOK = {
    loco: { draw: 'loco', tb: '#2f6b4d', ts: '#234c38', tt: '#1c1f1d', tw: '#b8402f', flat: true }, guncar: { draw: 'guncar', tb: '#667359', ...ARM }, troopcar: { draw: 'troopcar', tb: '#667359', ...ARM }, rocketcar: { draw: 'rocketcar', tb: '#667359', ...ARM }, tailcar: { draw: 'tailcar', tb: '#667359', ...ARM },
    railman: { draw: 'railman', tb: '#3d5a80', ts: '#2b3f5b', tt: '#1d222b', tw: '#bcd7e6' },
    astro1: { ...SUIT, tb: '#e58243' }, astro2: { ...SUIT, tb: '#e5a93a', ts: '#b37c1c' }, astro3: { ...SUIT, tb: '#d95f5f', ts: '#a33c3c' },
    pod1: { draw: 'pod', tb: '#c9483c', ts: '#93302a', tt: '#2b2f38', tw: '#8fe3ff', tw2: '#cfd6dd', mark: [69, 65, 10] }, pod2: { draw: 'pod', tb: '#d07a2c', ts: '#97531a', tt: '#2b2f38', tw: '#8fe3ff', tw2: '#cfd6dd', mark: [69, 65, 10] },
    cruiser: { draw: 'cruiser', tb: '#8796b5', ts: '#5d6985', tt: '#2a2f3d', tw: '#8fe3ff' },
    raider1: { draw: 'raider', tb: '#8a63d6', ...VOID, mark: [50, 54.5, 9] }, raider2: { draw: 'raider', tb: '#8a63d6', ...VOID, mark: [50, 54.5, 9] }, raider3: { draw: 'raider', tb: '#b05bc4', ...VOID, ts: '#7a3a8c', mark: [50, 54.5, 9] }, raider4: { draw: 'raider', tb: '#b05bc4', ...VOID, ts: '#7a3a8c', mark: [50, 54.5, 9] },
    tug1: { draw: 'tug', tb: '#7f8fd6', ...VOID, ts: '#5263a8', mark: [70, 56, 11] }, tug2: { draw: 'tug', tb: '#7f8fd6', ...VOID, ts: '#5263a8', mark: [70, 56, 11] }, repulsor: { draw: 'repulsor', tb: '#7f8fd6', ...VOID, ts: '#5263a8' }, warden: { draw: 'warden', tb: '#6a4bb5', ...VOID, ts: '#4a3183' },
    tmachine: { draw: 'tmachine', tb: '#d9a441', ts: '#a87524', tt: '#3a2f22', tw: '#6ff0ff' }, raptor: { draw: 'raptor', tb: '#6fa04a', ts: '#4d7431', tt: '#2f4a1f', tw: '#ffd23f' }, mammoth: { draw: 'mammoth', tb: '#8f6040', ts: '#6b442b', tt: '#33221a', tw: '#ffd23f' },
    catapult: { draw: 'catapult', tb: '#a8743f', ts: '#7a5128', tt: '#3a2a1c', tw: '#d9c08c', tw2: '#c39a62' }, musket1: { draw: 'musket', tb: '#3f62a8', ts: '#e8e2d2', tt: '#23252d', tw: '#ffd23f', mark: [51, 67, 9] }, musket2: { draw: 'musket', tb: '#b0413a', ts: '#e8e2d2', tt: '#23252d', tw: '#ffd23f', mark: [51, 67, 9] }, hover: { draw: 'hover', tb: '#b9c4d8', ts: '#7f8ca8', tt: '#2a3040', tw: '#5fe3ff' },
    emitter: { draw: 'emitter', tb: '#7a8296', ts: '#555c6e', tt: '#282b36', tw: '#ff4d4d', flat: true },
    mbot1: { draw: 'mbot', tb: '#45b8a5', ts: '#2c8475', tt: '#22303a', tw: '#ffe06b', tw2: '#d8f6ff', mark: [65, 60, 10] }, mbot2: { draw: 'mbot', tb: '#5aa6e0', ts: '#3a78ab', tt: '#22303a', tw: '#ffe06b', tw2: '#d8f6ff', mark: [65, 60, 10] }, mbot3: { draw: 'mbot', tb: '#c77fd6', ts: '#9455a3', tt: '#22303a', tw: '#ffe06b', tw2: '#d8f6ff', mark: [65, 60, 10] },
    zapper1: { draw: 'zapper', tb: '#8a93a6', ts: '#626a7c', tt: '#262a34', tw: '#ff5a4d' }, zapper2: { draw: 'zapper', tb: '#8a93a6', ts: '#626a7c', tt: '#262a34', tw: '#ff5a4d' }, zapper3: { draw: 'zapper', tb: '#8a93a6', ts: '#626a7c', tt: '#262a34', tw: '#ff5a4d' }, zapper4: { draw: 'zapper', tb: '#8a93a6', ts: '#626a7c', tt: '#262a34', tw: '#ff5a4d' }, prism: { draw: 'prism', tb: '#5f6f96', ts: '#43506f', tt: '#232733', tw: '#9df0ff', tw2: '#8a93a6' },
    mstomp: { draw: 'mstomp', tb: '#c0563a', ts: '#8c3b27', tt: '#2b2524', tw: '#ffdf8a' }, mlong: { draw: 'mlong', tb: '#4d9183', ts: '#33685d', tt: '#20302d', tw: '#ffdf8a' }, mhop: { draw: 'mhop', tb: '#d2a336', ts: '#9c7520', tt: '#2f2a1e', tw: '#bfeaff' }, mtitan: { draw: 'mtitan', tb: '#5b61b0', ts: '#3e4382', tt: '#222440', tw: '#ff8f5a' },
    pilot1: { draw: 'pilot', tb: '#e0e3ea', ts: '#5a6273', tt: '#262a33', tw: '#ff8f5a', mark: [51, 48, 8], tm: '#262a33' }, pilot2: { draw: 'pilot', tb: '#e8d9a0', ts: '#5a6273', tt: '#262a33', tw: '#ff8f5a', mark: [51, 48, 8], tm: '#262a33' }, pilot3: { draw: 'pilot', tb: '#a9d4e8', ts: '#5a6273', tt: '#262a33', tw: '#ff8f5a', mark: [51, 48, 8], tm: '#262a33' },
    fleg1: { draw: 'fleg', ...IRON, turn: 270 }, fleg2: { draw: 'fleg', ...IRON, turn: 180 }, fleg3: { draw: 'fleg', ...IRON }, fleg4: { draw: 'fleg', ...IRON, turn: 90 }, fgate: { draw: 'fgate', ...IRON, tb: '#7d6a62', ts: '#5e4d47' }, fcan1: { draw: 'fcan', ...IRON }, fcan2: { draw: 'fcan', ...IRON, turn: 180 }, frock: { draw: 'frock', ...IRON }, fcore: { draw: 'fcore', ...IRON, tw: '#ff8a2a' },
    bike1: { draw: 'bike', tb: '#b04a33', ...SAND, ts: '#5b4a3a' }, bike2: { draw: 'bike', tb: '#4d7a8a', ...SAND, ts: '#5b4a3a' }, buggy: { draw: 'buggy', tb: '#c08a3e', ...SAND }, block1: { draw: 'blocker', tb: '#8d7a5c', ...SAND, ts: '#6b5a40', mark: [63, 62.5, 9] }, block2: { draw: 'blocker', tb: '#8d7a5c', ...SAND, ts: '#6b5a40', mark: [63, 62.5, 9] }, lurker: { draw: 'lurker', tb: '#b04a33', ts: '#7a6a4a', tt: '#2d2721', tw: '#bfe3f2' },
    truck: { draw: 'truck', tb: '#f6f3ea', ts: '#c9c4b6', tt: '#4a4e5a', tw: '#a9d6ee', flat: true },   // (not a unit of its own: how one of your trucks looks)
  };

  const T = (title, icon, words, more) => ({ title: 'Chess vs ' + title, icon, isNew: true, ...words, ...more });
  // ✏️ EDIT: how each battle is named and explained on the page (rules: its line under "How to play")
  const TEXT = {
    train: T('Armored Train', '🚂', { one: 'unit', a: 'a unit', the: 'the train', many: 'units', Many: 'Units', are: 'is', win: 'wins', turn: 'The train\'s turn', count: 8, hpWord: 'armor', army: 'Train army', your: 'Your train', comp: 'Computer train' }, {
      pick: 'Pick one: fire, let a guard off, or put on full steam. Then the train rolls on by itself.', gone: 'destroyed', move: 'moves', tutKey: 'tutTrainDone',
      blurb: 'An armored train drives around and around the board, and it never stops! It runs over whatever is on the rails, friend or enemy. Throw the switch to send it somewhere else, and cut it in half with a good hit.', goal: 'Destroy every car and catch the guards!',
      chessSub: '16 pieces against a train that never stops.', enemySub: 'Keep rolling, run them over, get the king!',
      rules: 'after every turn of its army the train rolls 2 squares along the rails and runs over whatever is in the way. Whoever steps on a lever turns the switch, and the train takes the other way. Destroy a car and all the cars behind it stop; destroy the locomotive and the whole train stops.' }),
    zerog: T('Zero Gravity', '🪐', { one: 'raider', a: 'a raider', the: 'the space raiders', many: 'raiders', Many: 'Raiders', are: 'are', win: 'win', turn: 'Space raiders\' turn', count: 6, hpWord: 'armor', army: 'Raiders', your: 'Your raiders', comp: 'Computer raiders' }, {
      pick: 'Pick one raider: glide, bump an asteroid, ram or fire.', gone: 'sent home', move: 'glides', tutKey: 'tutZerogDone', board: 'space',
      blurb: 'A battle in space, where nothing stops by itself. Every piece glides until it hits the edge, somebody else or an asteroid, and every shot throws the shooter back the other way. Bump an asteroid and it flies off like a cannonball!', goal: 'Send every space raider home!',
      chessSub: '16 gliding pieces against 6 space raiders.', enemySub: 'Glide, ram and shoot. Get the king!',
      rules: 'every piece except the knight glides until something stops it (pawns glide up, and hit diagonally like always). A piece that glides into an asteroid sends it flying: it hits the first thing in its way for 1. Shooting pushes a raider back until something stops it.' }),
    blackhole: T('Black Hole', '🕳️', { one: 'ship', a: 'a ship', the: 'the void fleet', many: 'ships', Many: 'Ships', are: 'is', win: 'wins', turn: 'The void fleet\'s turn', count: 8, hpWord: 'armor', army: 'Void fleet', your: 'Your void fleet', comp: 'Computer void fleet' }, {
      pick: 'Pick one ship: fly, fire, or grab a piece and throw it into the hole.', gone: 'gone', move: 'flies', tutKey: 'tutHoleDone', board: 'space',
      blurb: 'There\'s a black hole in the middle of the board! Whatever stands right next to it is swallowed after the enemy\'s turn. Ships with gravity beams drag your pieces in, but your hits push the ships back too. And after a while the hole starts to grow…', goal: 'Get rid of the whole void fleet!',
      chessSub: '16 pieces around a hungry black hole.', enemySub: 'Drag them in. Get the king!',
      rules: 'after every turn of the void fleet, whatever is right next to the black hole falls in, friend or enemy. A piece that hits a ship without destroying it pushes it back 1 square, maybe right into the hole. After 16 turns the hole also pulls everything that is 2 squares away 1 square closer.' }),
    time: T('Time Travelers', '⏳', { one: 'unit', a: 'a unit', the: 'the time travelers', many: 'units', Many: 'Units', are: 'are', win: 'win', turn: 'Time travelers\' turn', count: 9, hpWord: 'health', army: 'Travelers', your: 'Your time travelers', comp: 'Computer time travelers' }, {
      pick: 'Pick one: move, attack, let a raptor out, or take back their last move.', gone: 'sent home', move: 'moves', tutKey: 'tutTimeDone', again: 'Time stands still for the other side.',
      blurb: 'An army from every age: raptors, a war mammoth, a catapult, musketeers and a tank from the future. Their time machine takes back your last move! Grab a time crystal and time stands still for the other side: you move twice.', goal: 'Send every time traveler back home!',
      chessSub: '16 pieces against 75 million years.', enemySub: 'Undo their moves, trample, bite. Get the king!',
      rules: 'the time machine can take back your last move: your piece goes back, and whatever it hit is as good as new. Then it recharges for 5 turns. Whoever steps on a time crystal moves again right away (each crystal works once). The mammoth charges up to 3 squares along its row or column.' }),
    laser: T('Laser Maze', '🔦', { one: 'robot', a: 'a robot', the: 'the laser base', many: 'robots', Many: 'Robots', are: 'is', win: 'wins', turn: 'The laser base\'s turn', count: 9, hpWord: 'armor', army: 'Laser base', your: 'Your laser base', comp: 'Computer laser base' }, {
      pick: 'Pick one robot: move, fire, or turn a mirror with a mirror bot.', gone: 'switched off', move: 'moves', tutKey: 'tutLaserDone', board: 'lab',
      blurb: 'One huge laser fires after every single move, and its beam bounces from mirror to mirror. Move a piece into a mirror to turn it. The robots aim the beam at you, so turn it around: their cannon can hit itself!', goal: 'Destroy the laser cannon, or all the other robots!',
      chessSub: '16 pieces between lasers and mirrors.', enemySub: 'Turn the mirrors and burn them. Get the king!',
      rules: 'the laser fires after every move, yours and theirs, and its beam burns right through 2 chess pieces in a row. A robot stops the beam and loses 2 armor. Move a piece into a mirror to turn it (your piece stays where it was). Pieces only scratch the cannon for 1, but its own beam takes 2 from it. Destroy it, or switch off all the other robots, and you win.' }),
    mechs: T('Mechs', '🕹️', { one: 'unit', a: 'a unit', the: 'the mechs', many: 'units', Many: 'Units', are: 'are', win: 'win', turn: 'The mechs\' turn', count: 7, hpWord: 'armor', army: 'Mech army', your: 'Your mechs', comp: 'Computer mechs' }, {
      pick: 'Pick one: walk, fire, or send a pilot to an empty mech.', gone: 'knocked out', move: 'walks', tutKey: 'tutMechDone',
      blurb: 'Giant fighting machines, and you can steal them! Knock a mech out with a move and your piece climbs into the cockpit: it can shoot now, and the mech takes the next hit for it. Two empty mechs are waiting on the board. Be faster than the pilots!', goal: 'Knock out every mech and pilot!',
      chessSub: '16 pieces that can climb into mechs.', enemySub: 'Stomp, shoot, climb in. Get the king!',
      rules: 'a piece that knocks out a mech with a move, or steps into an empty one, drives it: it still moves like before, but it can shoot too, and the first shot that hits it only destroys the mech. Pilots climb into empty mechs as well. Shoot a mech from far away and it stays there, empty.' }),
    fortress: T('Walking Fortress', '🏰', { one: 'part', a: 'a part of the fortress', the: 'the fortress', many: 'parts', Many: 'Parts', are: 'is', win: 'wins', turn: 'The fortress\'s turn', count: 9, hpWord: 'armor', army: 'Fortress', your: 'Your fortress', comp: 'Computer fortress' }, {
      pick: 'Pick a part to fire, or tap the reactor to walk.', gone: 'broken', move: 'walks', tutKey: 'tutFortDone',
      blurb: 'A fortress on legs, 3×3 squares big, stomps down the board and spits fire. Break it apart piece by piece, climb aboard through the holes and destroy the reactor in its belly!', goal: 'Break in and destroy the reactor!',
      chessSub: '16 pieces against one giant machine.', enemySub: 'Walk, burn, crush. Get the king!',
      rules: 'nine parts, each with its own armor. The reactor in the middle is sealed until 3 other parts are broken; destroy it and you win. Your pieces can stand on the squares of broken parts, and then they ride along. The fortress walks 1 square at a time over pawns, but bigger pieces block it, and with fewer than 3 legs it can\'t walk at all.' }),
    ambush: T('Ambush', '🚚', { one: 'raider', a: 'a raider', the: 'the raiders', many: 'raiders', Many: 'Raiders', are: 'are', win: 'win', turn: 'Raiders\' turn', count: 5, hpWord: 'armor', army: 'Raiders', your: 'Your raiders', comp: 'Computer raiders' }, {
      pick: 'Pick one raider: drive, block the road, or fire.', gone: 'chased away', move: 'drives', tutKey: 'tutAmbushDone',
      blurb: 'You\'re bringing three supply trucks through an ambush! The trucks drive by themselves, but only while one of your pieces is right next to them and the road is free. Get 2 of the 3 to the far side.', goal: 'Bring 2 of your 3 trucks to the far side!',
      chessSub: '13 pieces guarding 3 trucks.', enemySub: 'Block the road and stop 2 trucks (or get the king)!',
      rules: 'after the raiders\' turn every truck drives 1 square up the board, if one of your pieces is right next to it and nothing is in its way. A truck survives 1 hit; the second one destroys it. Bring 2 trucks to the last row and you win; lose 2 trucks (or your king) and the raiders win. After 12 turns one more raider shows up.' }),
  };

  // what the special squares of these battles are: [name, text] (shown when you tap one)
  const GROUND = {
    train: { lever: ['🔧 Switch lever', 'Whoever steps on it turns the switch: the train takes the short cut down the middle, or goes all the way around again.'] },
    zerog: { rock: ['🪐 Asteroid', 'It stops everything that glides into it, and then it flies off itself! It hits the first thing in its way for 1: a chess piece is gone, a raider loses 1 armor.'] },
    blackhole: { rock: ['🕳️ Black hole', 'Nothing comes out again. After every turn of the void fleet it swallows whatever is right next to it. After 16 turns it also pulls everything that\'s 2 squares away 1 square closer.'] },
    time: { crystal: ['💎 Time crystal', 'Step on it and time stands still for the other side: you move again right away. It works once.'] },
    laser: { rock: ['🔄 Mirror', 'The beam bounces off it. Move a piece into the mirror to turn it (your piece stays where it was). Mirror bots can turn it from up to 3 squares away.'] },
    mechs: { emstomp: ['🕹️ Empty Stomper', 'Nobody is at the controls! Step on it to climb in: then your piece can shoot 2 squares in any straight line for 2.'], emlong: ['🕹️ Empty Longshot', 'Nobody is at the controls! Step on it to climb in: then your piece can shoot 5 squares along rows and columns for 2.'],
      emhop: ['🕹️ Empty Hopper', 'Nobody is at the controls! Step on it to climb in: then your piece can shoot 4 squares diagonally for 2.'], emtitan: ['🕹️ Empty Titan', 'The biggest mech, and nobody is at the controls! Step on it to climb in: then your piece can shoot 3 squares in any straight line for 3.'] },
  };

  // ---------- the lessons (like the ones in game.js: squares are [x, y], x counts up the board from your back row) ----------
  const FORT = { fleg1: [0, 0], fgate: [0, 1], fleg2: [0, 2], fcan1: [1, 0], fcore: [1, 1], fcan2: [1, 2], fleg3: [2, 0], frock: [2, 1], fleg4: [2, 2] };
  // a fortress at row x, column y; other: { part: hp (0: it's broken) or [hp, turns to reload] }
  const fort = (x, y, other) => Object.entries(FORT).filter(([k]) => !other || other[k] !== 0).map(([k, [dx, dy]]) => [x + dx, y + dy, k, ...(other && other[k] ? [].concat(other[k]) : [])]);
  function lessons(P) {
    const act = (from, to, kind) => ({ wait: 'act', glow: [from, to], allow: a => a.from === P(...from) && a.to === P(...to) && (!kind || a.kind === kind) });
    const auto = (from, kind, to) => ({ wait: 'auto', auto: a => a.from === P(...from) && a.kind === kind && (!to || a.to === P(...to)) });
    const hello = (title, text) => ({ title, setup: 'start', wait: 'next', text }), ready = text => ({ title: 'Ready for battle!', setup: 'start', wait: 'done', text });
    const LEV = [[2, 3, 'lever'], [5, 2, 'lever']];
    return {
      train: [
        hello('All aboard!', 'An armored train drives around in circles, and it never stops. Destroy every car and catch the guards to win. The train wins if it gets your king.'),
        { title: 'It never stops', setup: { c: [[0, 4, 'k'], [5, 6, 'n'], [1, 2, 'p']], t: [[6, 5, 'loco'], [6, 4, 'guncar', 3, 2], [7, 1, 'railman']], turn: 't', g: LEV }, ...auto([7, 1], 'move'),
          text: 'After every turn of its army the train rolls 2 squares along the rails, and it runs over whatever is in the way. Your knight is standing on the rails. Watch…', after: 'Squashed! The red squares in front of the locomotive show where it\'s going. Don\'t stop there.' },
        { title: 'Throw the switch', setup: { c: [[0, 4, 'k'], [0, 2, 'n'], [1, 6, 'p']], t: [[6, 3, 'loco'], [6, 2, 'guncar', 3, 2]], g: LEV }, ...act([0, 2], [2, 3]),
          text: 'See the lever? Whoever steps on it turns the switch, and the train takes the other way. Move your knight onto the lever.', after: 'Click! The arrows changed: now the train takes the short cut down the middle.' },
        { title: 'Cut it in half', setup: { c: [[0, 0, 'k'], [1, 4, 'r'], [1, 6, 'p']], t: [[6, 5, 'loco'], [6, 4, 'guncar'], [6, 3, 'rocketcar', 2, 1], [6, 2, 'tailcar', 2, 1]], g: LEV }, ...act([1, 4], [6, 4]),
          text: 'Hit a car in the middle! Your rook hits for 3, and the gun car has 3 armor.', after: 'Boom! The two cars behind it are cut off: they can still shoot, but they\'ll never move again. Now get your rook off the rails before the train comes back around!' },
        { title: 'Full steam', setup: { c: [[0, 4, 'k'], [6, 5, 'r'], [1, 1, 'p']], t: [[6, 3, 'loco'], [6, 2, 'troopcar']], turn: 't', g: LEV }, wait: 'auto', auto: a => a.kind === 'steam' && a.steps === 2,
          text: 'The locomotive can also put on full steam: up to 2 extra squares, and then it still rolls its usual 2. Your rook thought it was far enough away…', after: 'That\'s why there are 4 red squares in front of it, not 2.' },
        { title: 'Stop it for good', setup: { c: [[0, 4, 'k'], [3, 0, 'q'], [1, 6, 'p']], t: [[6, 3, 'loco', 4], [6, 2, 'guncar', 3, 2], [6, 1, 'tailcar', 2, 1]], g: [[2, 3, 'lever']] }, ...act([3, 0], [6, 3]),
          text: 'Without the locomotive nothing rolls anymore. It has 4 armor left, and your queen hits for 4. Get it!', after: 'The whole train stands still. The rest is easy.' },
        { title: 'Drive the train', setup: { c: [[0, 1, 'k'], [4, 4, 'b'], [5, 6, 'r'], [1, 2, 'p']], t: [[6, 5, 'loco'], [6, 4, 'guncar'], [6, 3, 'troopcar']], turn: 't', g: LEV }, ...act([6, 4], [4, 4], 'fire'),
          text: 'You can command the train too. Fire with the gun car at the bishop, and see what the locomotive does all by itself.', after: 'Two pieces in one turn! Keep the other guards off the rails, though: the train runs over them too.' },
        ready('Stay off the rails, throw the switch when the train comes too close, and go for the locomotive. Good luck!')],
      zerog: [
        hello('Welcome to space', 'Six space raiders want your king, and there\'s no gravity up here. Send them all home to win.'),
        { title: 'Nothing stops by itself', setup: { c: [[0, 4, 'k'], [0, 1, 'r'], [1, 6, 'p']], t: [[7, 5, 'astro1', 2, 1]], g: [[4, 3, 'rock']] }, ...act([0, 1], [7, 1]),
          text: 'Your pieces glide until something stops them: the edge, another piece or an asteroid. Tap the rook, then the only square it can reach going up.', after: 'Wheee! A rook always goes all the way.' },
        { title: 'Knights are different', setup: { c: [[0, 4, 'k'], [2, 2, 'n'], [1, 6, 'p']], t: [[4, 3, 'astro1', 2, 1], [7, 6, 'cruiser', 5, 2]], g: [[3, 5, 'rock']] }, ...act([2, 2], [4, 3]),
          text: 'Knights have jump jets: they move like always and land exactly where they want. Hit the space trooper!', after: 'Got it! Knights are your best pieces up here.' },
        { title: 'Asteroids', setup: { c: [[0, 4, 'k'], [0, 3, 'r'], [1, 6, 'p']], t: [[7, 3, 'astro1', 1, 1], [7, 6, 'cruiser', 5, 2]], g: [[4, 3, 'rock'], [3, 1, 'rock']] }, ...act([0, 3], [3, 3]),
          text: 'Glide into an asteroid and it flies off like a cannonball, until it hits something. Line it up with the trooper and send your rook!', after: 'Strike! An asteroid takes 1 armor from whatever it hits, and a chess piece is gone at once. The raiders do this too, so look where the asteroids are.' },
        { title: 'Every shot kicks back', setup: { c: [[0, 4, 'k'], [2, 2, 'b'], [1, 6, 'p']], t: [[4, 2, 'astro1'], [7, 6, 'cruiser', 5, 2]], turn: 't', g: [[3, 5, 'rock']] }, ...auto([4, 2], 'fire'),
          text: 'The raiders shoot, and every shot pushes them back the other way. Watch the trooper…', after: 'It hit your bishop and flew backwards, all the way to the edge.' },
        { title: 'Ram pods', setup: { c: [[0, 4, 'k'], [1, 1, 'q'], [2, 5, 'p']], t: [[7, 1, 'pod1'], [7, 6, 'cruiser', 5, 2]], turn: 't', g: [[3, 5, 'rock']] }, ...auto([7, 1], 'ram'),
          text: 'A ram pod has no gun. It smashes into the first piece in its row or column, no matter how far away it is…', after: 'Ouch, the queen! Look for the long red lines, and put something small in the way.' },
        { title: 'Command the raiders', setup: { c: [[0, 1, 'k'], [6, 6, 'q'], [3, 2, 'p'], [1, 4, 'n']], t: [[6, 1, 'cruiser'], [7, 4, 'astro1', 2, 1]], turn: 't', g: [[2, 5, 'rock']] }, ...act([6, 1], [6, 6], 'fire'),
          text: 'Your turn to be the bad guy. In space a shell never slows down: fire the star cruiser at the queen, 5 squares away.', after: 'Hit, and the kick pushed the whole ship to the edge. Now it reloads for 2 turns.' },
        ready('Look along the rows, columns and diagonals before you move: whatever glides goes far. Good luck out there!')],
      blackhole: [
        hello('Don\'t fall in', 'In the middle of the board is a black hole, and around it the void fleet. Get rid of all 8 ships to win. They win if your king is gone.'),
        { title: 'It swallows everything', setup: { c: [[0, 4, 'k'], [3, 3, 'n'], [1, 6, 'p']], t: [[7, 6, 'raider1', 2, 1]], turn: 't', g: 'army' }, wait: 'auto', auto: a => a.kind === 'move' && a.to === P(6, 7),
          text: 'After every turn of the void fleet, the hole swallows whatever is right next to it. Your knight is too close. Watch…', after: 'Gone. You can move past the hole, but never end your turn right next to it.' },
        { title: 'Get out of there', setup: { c: [[0, 4, 'k'], [3, 2, 'q'], [1, 6, 'p']], t: [[7, 6, 'raider1', 2, 1]], g: 'army' }, ...act([3, 2], [1, 0]),
          text: 'Your queen is right next to the hole. One more enemy turn and she\'s gone. Move her to the glowing square!', after: 'Phew, saved.' },
        { title: 'Push them in', setup: { c: [[0, 4, 'k'], [7, 3, 'r'], [1, 6, 'p']], t: [[6, 3, 'warden', 5, 1], [7, 7, 'raider2', 2, 1]], g: 'army' }, ...act([7, 3], [6, 3]),
          text: 'The void cruiser has 5 armor, and your rook only hits for 3. But your hits also push a ship back 1 square, and look what\'s behind it!', after: 'Down it goes! That\'s the best way to beat the big ones.' },
        { title: 'Tractor ships', setup: { c: [[0, 4, 'k'], [2, 3, 'r'], [1, 6, 'p']], t: [[7, 3, 'tug1'], [7, 7, 'raider2', 2, 1]], turn: 't', g: 'army' }, ...auto([7, 3], 'tow'),
          text: 'A tractor ship grabs the first piece in a straight line and drags it 3 squares closer. If the hole is in between…', after: '…it never arrives. Stay out of line with a tractor ship on the other side of the hole.' },
        { title: 'It gets hungry', setup: 'start', wait: 'next', text: 'After 16 turns the hole starts to grow: then it also pulls everything that\'s 2 squares away 1 square closer, every turn. Don\'t wait too long.' },
        { title: 'Command the fleet', setup: { c: [[0, 1, 'k'], [2, 4, 'q'], [1, 0, 'p'], [1, 2, 'p']], t: [[1, 4, 'repulsor'], [7, 6, 'tug1', 2, 1]], turn: 't', g: 'army' }, ...act([1, 4], [2, 4], 'tow'),
          text: 'The repulsor throws the piece in front of it 3 squares away. Throw the queen into the black hole!', after: 'Bye-bye, queen! Careful with your own ships: the hole eats them too.' },
        ready('Keep your distance, hit ships from the outside so they\'re pushed in, and hurry before the hole grows. Good luck!')],
      time: [
        hello('What year is it?', 'An army from every age has arrived. Send them all back home to win. They win if they get your king.'),
        { title: 'Hit the musketeer', setup: { c: [[0, 4, 'k'], [3, 3, 'n'], [1, 1, 'p']], t: [[5, 4, 'musket1', 1, 1], [7, 3, 'tmachine'], [7, 6, 'mammoth', 3, 2]] }, ...act([3, 3], [5, 4]),
          text: 'Your knight can hit the musketeer. Do it, and remember this moment.', after: 'Good hit! But the time machine was watching…' },
        { title: 'Back in time', setup: 'keep', turn: 't', wait: 'auto', auto: a => a.kind === 'rewind', text: 'The time machine takes back your last move. Watch…',
          after: 'As if it never happened: your knight is back, and so is the musketeer. Now the machine needs 5 turns to recharge. That\'s your chance!' },
        { title: 'Time crystals', setup: { c: [[0, 4, 'k'], [2, 0, 'n'], [1, 6, 'p']], t: [[6, 2, 'tmachine', 2, 3], [7, 6, 'catapult', 2, 2]], g: 'army' }, ...act([2, 0], [4, 1]),
          text: 'Step on a time crystal and time stands still for the other side. Move your knight onto it.', after: 'Time stopped! You move again right away.' },
        { title: 'One more move', setup: 'keep', wait: 'act', glow: [[4, 1], [6, 2]], allow: a => a.from === P(4, 1) && a.to === P(6, 2), text: 'Use your extra move: hit the time machine before it wakes up. It has 2 health left.', after: 'Destroyed, and nobody could do anything about it. Each crystal works once, and the enemy can grab them too.' },
        { title: 'Raptors', setup: { c: [[0, 4, 'k'], [2, 3, 'b'], [1, 6, 'p']], t: [[5, 3, 'raptor'], [7, 3, 'tmachine', 4, 5]], turn: 't' }, ...auto([5, 3], 'move', [3, 3]),
          text: 'The time machine brought 3 raptors along. They run 3 squares and bite whatever is right next to them…', after: 'Now it\'s right next to your bishop, and hungry. Move away or get it first: a raptor only has 1 health.' },
        { title: 'The war mammoth', setup: { c: [[0, 4, 'k'], [3, 4, 'r'], [1, 1, 'p']], t: [[6, 4, 'mammoth'], [7, 2, 'tmachine', 4, 5]], turn: 't' }, ...auto([6, 4], 'trample'),
          text: 'The mammoth charges up to 3 squares along its row or column and tramples the first piece in its way…', after: 'Flat. After a charge it rests for 2 turns, so hit it then.' },
        { title: 'Command the time travelers', setup: { c: [[0, 1, 'k'], [3, 4, 'q'], [1, 2, 'p'], [2, 3, 'p']], t: [[6, 1, 'catapult'], [7, 3, 'tmachine', 4, 2], [5, 6, 'hover']], turn: 't' }, ...act([5, 6], [3, 4], 'fire'),
          text: 'Take command: the hover tank from the year 2300 shoots 2 squares in any straight line. Zap the queen!', after: 'The future is bright. During a battle, tap the time machine to take back their best move.' },
        ready('Go for the time machine first, and grab the crystals before they do. Good luck, whenever you are!')],
      laser: [
        hello('Mirrors everywhere', 'The laser base has one huge cannon that fires after every single move, yours and theirs. Destroy the cannon or all the other robots to win. It wins if it burns your king.'),
        { title: 'They aim with mirrors', setup: { c: [[0, 4, 'k'], [4, 6, 'b'], [1, 1, 'p']], t: [[7, 3, 'emitter'], [6, 2, 'mbot1']], turn: 't', m: [[4, 3, 0]] }, ...auto([6, 2], 'flip', [4, 3]),
          text: 'The thin red line shows where the beam goes right now. A mirror bot can turn any mirror up to 3 squares away, and then the laser fires…', after: 'Burned! The red squares show everything the beam could reach.' },
        { title: 'Turn it yourself', setup: { c: [[0, 4, 'k'], [2, 3, 'p'], [3, 6, 'r'], [1, 1, 'p']], t: [[7, 3, 'emitter'], [3, 0, 'zapper1', 2, 1], [7, 7, 'mbot1']], m: [[3, 3, 1]] }, ...act([2, 3], [3, 3], 'flip'),
          text: 'Oh no, the beam points at your rook! Move the pawn into the mirror: that turns it, and the pawn stays where it was.', after: 'The beam goes the other way now, and it burned one of their own robots. The laser doesn\'t care who it hits!' },
        { title: 'Back to the sender', setup: { c: [[0, 4, 'k'], [7, 7, 'r'], [1, 1, 'p']], t: [[7, 3, 'emitter'], [6, 0, 'mbot1']], m: [[4, 3, 1], [4, 6, 0], [7, 6, 0]] }, ...act([7, 7], [7, 6], 'flip'),
          text: 'Your pieces only scratch the cannon for 1, but its own beam takes 2 from it. Move your rook into the mirror next to it and see where the beam goes.', after: 'It shot itself! It will keep doing that after every move, until somebody turns a mirror again.' },
        { title: 'Get the mirror bots', setup: { c: [[0, 4, 'k'], [2, 2, 'b'], [1, 1, 'p']], t: [[7, 3, 'emitter'], [5, 5, 'mbot2'], [7, 6, 'zapper2', 3, 1]], m: [[4, 3, 0], [4, 0, 1]] }, ...act([2, 2], [5, 5]),
          text: 'Without mirror bots nobody can aim the laser at you. They have 2 armor, and your bishop hits for 2.', after: 'One less! Now they have a problem.' },
        { title: 'Command the laser base', setup: { c: [[0, 1, 'k'], [4, 0, 'q'], [2, 5, 'n'], [1, 2, 'p']], t: [[7, 3, 'emitter'], [5, 5, 'mbot1'], [7, 6, 'prism', 4, 1]], turn: 't', m: [[4, 3, 1], [4, 6, 1]] }, ...act([5, 5], [4, 3], 'flip'),
          text: 'Now you aim it. Tap the mirror bot, then the glowing mirror, and burn the queen.', after: 'Sizzle! Before you turn a mirror, always follow the beam to the end.' },
        ready('Follow the red line before every move. Turn mirrors, burn their robots, and point the beam at the cannon. Good luck!')],
      mechs: [
        hello('Steal a mech!', 'Mechs are strong, but you can take them over. Knock out every mech and every pilot to win. They win if they get your king.'),
        { title: 'Climb in', setup: { c: [[0, 4, 'k'], [2, 1, 'n'], [1, 6, 'p']], t: [[7, 5, 'mlong', 2, 2], [6, 5, 'pilot1', 1, 1]], g: [[4, 2, 'emstomp']] }, ...act([2, 1], [4, 2]),
          text: 'There\'s an empty mech on the board. Move your knight onto it!', after: 'Your knight drives a Stomper now! It still moves like a knight, but it can shoot too, and the mech takes the next hit for it.' },
        { title: 'Shoot!', setup: { c: [[0, 4, 'k'], [4, 2, 'n', { mech: 'mstomp' }], [1, 6, 'p']], t: [[6, 4, 'mhop'], [7, 0, 'pilot1', 1, 1]] }, ...act([4, 2], [6, 4], 'blast'),
          text: 'A Stomper shoots 2 squares in any straight line. Tap your knight, then the Hopper.', after: 'Knocked out from far away! The Hopper is still standing there, empty: whoever gets to it first can drive it.' },
        { title: 'Steal one', setup: { c: [[0, 4, 'k'], [1, 2, 'r'], [1, 6, 'p']], t: [[5, 2, 'mstomp', 3, 1], [7, 5, 'mlong', 2, 2]] }, ...act([1, 2], [5, 2]),
          text: 'When you knock a mech out by moving onto it, your piece climbs in at once. Your rook hits for 3: take the Stomper!', after: 'It\'s yours! Imagine doing that with the Titan…' },
        { title: 'Extra armor', setup: { c: [[0, 4, 'k'], [3, 4, 'q', { mech: 'mlong' }], [1, 6, 'p']], t: [[6, 4, 'mtitan'], [7, 0, 'pilot1', 1, 1]], turn: 't' }, ...auto([6, 4], 'fire'),
          text: 'The Titan shoots at your queen, but she\'s sitting in a mech. Watch…', after: 'Only the mech is gone. Your queen is fine!' },
        { title: 'Beware of the pilots', setup: { c: [[0, 4, 'k'], [2, 2, 'p'], [1, 6, 'p']], t: [[5, 4, 'pilot1'], [7, 6, 'mlong', 2, 2]], turn: 't', g: [[4, 5, 'emlong']] }, ...auto([5, 4], 'move', [4, 5]),
          text: 'Pilots look harmless. But when one of them reaches an empty mech…', after: '…there\'s one more mech against you. Get to the empty ones first, or catch the pilots: they only have 1 health.' },
        { title: 'Command the mechs', setup: { c: [[0, 1, 'k'], [4, 3, 'r'], [3, 3, 'b'], [1, 5, 'p']], t: [[6, 3, 'mtitan'], [7, 6, 'mhop', 2, 1]], turn: 't' }, ...act([6, 3], [4, 3], 'fire'),
          text: 'The Titan\'s cannons shoot through 2 pieces in a row. Fire!', after: 'Two at once. Now protect your Titan: nobody wants to see it on the other side!' },
        ready('Run to the empty mechs, steal more with rooks and the queen, and catch the pilots. Good luck!')],
      fortress: [
        hello('It has legs?!', 'This whole fortress is one enemy, made of nine parts. Destroy the reactor in the middle and it falls apart. It wins if it gets your king.'),
        { title: 'It walks', setup: { c: 'start', move: [[1, 3, 4, 3]], turn: 't' }, wait: 'auto', auto: a => a.kind === 'walk' && a.anchor === P(4, 2),
          text: 'The fortress walks 1 square at a time, right over your pawns. Bigger pieces stand their ground and block it. Watch the pawn in front of it…', after: 'Crunch! The red squares show where it can step or shoot next.' },
        { title: 'Break a leg', setup: { c: [[0, 4, 'k'], [2, 3, 'r'], [1, 4, 'p'], [1, 6, 'p']], t: fort(5, 3, { fleg1: [3, 0], fgate: [5, 1], fcan1: [4, 2], fcan2: [4, 2], frock: [4, 2] }) }, ...act([2, 3], [5, 3]),
          text: 'Every part has its own armor. Your rook can reach this leg. Break it!', after: 'Your rook climbed aboard! It stands where the leg was, and it rides along when the fortress walks. With fewer than 3 legs the fortress can\'t walk at all.' },
        { title: 'The seal', setup: { c: [[0, 4, 'k'], [5, 3, 'r'], [4, 6, 'b'], [1, 4, 'p']], t: fort(5, 3, { fleg1: 0, fleg3: 0, fleg2: [2, 0], fgate: [5, 1], fcan1: [4, 2], fcan2: [4, 2], frock: [4, 2] }) }, ...act([4, 6], [5, 5]),
          text: 'The lock on the reactor means it\'s sealed. It opens when 3 other parts are broken, and two are broken already. Break another leg with your bishop!', after: 'The seal is open! Now the reactor glows, and you can hit it.' },
        { title: 'Right into its heart', setup: { c: [[0, 4, 'k'], [5, 3, 'q'], [4, 6, 'b'], [1, 4, 'p']], t: fort(5, 3, { fleg1: 0, fleg2: 0, fleg3: 0, fgate: [5, 1], fcan1: [4, 2], fcan2: [4, 2], frock: [4, 2], fcore: [4, 1] }) }, ...act([5, 3], [6, 4]),
          text: 'Your queen is aboard, and the reactor has 4 armor left. She hits for 4. Finish it!', after: 'KABOOM! The whole fortress falls apart. That\'s how you win.' },
        { title: 'Command the fortress', setup: { c: [[0, 1, 'k'], [4, 3, 'p'], [4, 4, 'p'], [2, 6, 'n'], [1, 2, 'p']], t: fort(5, 3, { fgate: [5, 1] }), turn: 't' }, wait: 'act', glow: [[6, 4], [4, 3], [4, 4], [4, 5]], allow: a => a.kind === 'walk' && a.anchor === P(4, 3),
          text: 'Now you\'re the fortress. Tap the reactor to walk, then a glowing square in front of it. There are two pawns in the way…', after: 'Two pawns flat. Then it has to rest for 2 turns, but your guns can go on firing.' },
        ready('Break three parts, climb aboard and go for the reactor. Knights can jump right over the walls. Good luck!')],
      ambush: [
        hello('A dangerous road', 'You have to bring three supply trucks through an ambush. Get 2 of them to the last row to win. If you lose 2 trucks or your king, the raiders win.'),
        { title: 'Trucks need a guard', setup: { c: [[0, 6, 'k'], [2, 4, 'w'], [0, 3, 'r'], [1, 1, 'p']], t: [[7, 0, 'buggy', 2, 1]] }, ...act([0, 3], [2, 3]),
          text: 'The trucks drive by themselves, 1 square a turn, but only when one of your pieces is right next to them. Move your rook next to the truck.', after: 'The arrow in front of the truck means: off we go after the raiders\' turn!' },
        { title: 'Off we go', setup: 'keep', turn: 't', wait: 'auto', auto: a => a.kind === 'move', text: 'The raiders move, and then your truck drives on. Watch…', after: 'One square closer! Now your rook has to keep up with it.' },
        { title: 'Clear the road', setup: { c: [[0, 6, 'k'], [4, 1, 'w'], [3, 0, 'p'], [5, 5, 'r'], [1, 4, 'p']], t: [[5, 1, 'block1'], [7, 5, 'lurker', 1, 2]] }, ...act([5, 5], [5, 1]),
          text: 'Road blockers park right in front of your trucks, and then nothing moves. This one has 3 armor. Your rook hits for 3!', after: 'The road is free! Next turn move your rook out of the way too, or the truck will wait behind it.' },
        { title: 'One hit is OK', setup: { c: [[0, 6, 'k'], [3, 4, 'w'], [2, 3, 'n'], [1, 1, 'p']], t: [[6, 4, 'buggy'], [7, 0, 'bike1', 1, 1]], turn: 't' }, ...auto([6, 4], 'fire'),
          text: 'The raiders shoot at your trucks. Watch what happens…', after: 'It\'s smoking, but it still drives. A second hit would destroy it.' },
        { title: 'Through!', setup: { c: [[0, 6, 'k'], [6, 4, 'w'], [5, 3, 'n'], [1, 0, 'p'], [2, 1, 'w']], t: [[7, 0, 'buggy', 2, 1]], turn: 't' }, wait: 'auto', auto: a => a.kind === 'move', text: 'This truck is almost there. One more turn…', after: 'Made it! Two of these and you win, even if raiders are left.' },
        { title: 'Command the raiders', setup: { c: [[0, 6, 'k'], [3, 4, 'w', { hurt: 1 }], [2, 5, 'n'], [1, 1, 'p'], [1, 2, 'w'], [1, 7, 'w']], t: [[6, 4, 'lurker'], [7, 2, 'block1']], turn: 't' }, ...act([6, 4], [3, 4], 'fire'),
          text: 'As the raiders you stop the trucks. This one is already smoking: finish it with the rocket raider.', after: 'That\'s one. You can also just park a road blocker in front of the others.' },
        ready('Keep a piece next to every truck, clear the road in front, and don\'t forget your king. Good luck!')],
    };
  }
  root.CVT_NEW = { SVG, LOOK, TEXT, GROUND, lessons };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.CVT_NEW;
})(typeof window !== 'undefined' ? window : globalThis);
