// Modified Chess (Chess vs Tanks and Chess vs Aircraft): the page (board, effects, sounds, menus). The rules and the computer player are in rules.js.
(function () {
  'use strict';
  const R = window.CVT, store = GS.store, N = R.N;
  const $ = id => document.getElementById(id);
  const calm = GS.calm;
  const wait = ms => new Promise(r => setTimeout(r, calm() ? Math.min(ms, 60) : ms));

  // ---------- drawings ----------
  // The chess pieces are in ../pieces.js (the same drawings as the Chess game)
  // Vehicles, side view, facing right (they're flipped to face the chess army on the left)
  const WHEELS = (xs, y, r) => xs.map(x => `<circle class="tw" cx="${x}" cy="${y}" r="${r}"/><circle class="th" cx="${x}" cy="${y}" r="${(r * .28).toFixed(1)}"/>`).join('');
  const TANK_SVG = {
    // pawn: a small light tank
    p: `<rect class="tt" x="13" y="65" width="72" height="20" rx="10"/>${WHEELS([24, 36.5, 49, 61.5, 74], 75, 6.2)}
      <path d="M10 66 L14 55 H70 L87 62 L86 66 Z"/>
      <rect class="ts" x="63" y="45.5" width="27" height="4.2" rx="1.6"/>
      <path d="M32 55 L35 44 Q36 40 40 40 H57 Q62 40 63.5 44 L66 55 Z"/>
      <rect x="41" y="36.3" width="9" height="4.2" rx="1.6"/>`,
    // knight: an infantry fighting vehicle (fast, with a long sloped nose)
    n: `<rect class="tt" x="9" y="69" width="80" height="15" rx="7.5"/>${WHEELS([18, 30, 42, 54, 66, 78], 76.5, 5.2)}
      <path d="M7 70 L9 57 H55 L93 66 L91 70 Z"/>
      <path class="tl" d="M63 60.5 L66.5 69 M72 62.5 L74.5 69 M81 64.5 L82.5 69"/>
      <rect class="ts" x="54" y="50.8" width="30" height="2.8" rx="1.1"/>
      <path d="M35 57 L38.5 48.5 H52.5 L56.5 57 Z"/>
      <rect class="ts" x="40" y="44" width="12" height="3.6" rx="1.6"/>
      <rect class="ts" x="12" y="60" width="7" height="7" rx="1"/>`,
    // bishop: a rocket launcher (its rails point diagonally, like a bishop moves)
    b: `<rect class="tt" x="14" y="68" width="68" height="17" rx="8.5"/>${WHEELS([24, 35.5, 47, 58.5, 70], 76.5, 5.6)}
      <g transform="rotate(-34 40 52)">
        <path class="ts" d="M82 44.5 l6 2.2 -6 2.2 Z M82 49.5 l6 2.2 -6 2.2 Z M82 54.5 l6 2.2 -6 2.2 Z"/>
        <rect x="18" y="43" width="65" height="14" rx="2"/>
        <path class="tl" d="M21 48 H82 M21 52.5 H82"/>
      </g>
      <path class="ts" d="M29 58 L37 45.5 L43 47 L37 58 Z"/>
      <path d="M11 68 L14 57 H70 L85 63 L84 68 Z"/>`,
    // rook: a heavy tank with a tall box turret (a castle on tracks)
    r: `<rect class="tt" x="9" y="67" width="82" height="18" rx="9"/>${WHEELS([19, 31, 43, 55, 67, 79], 76, 5.6)}
      <path d="M7 67 L10 57 H76 L92 63 L91 67 Z"/>
      <rect class="ts" x="70" y="33" width="19" height="8.5" rx="2"/>
      <rect x="85.5" y="31" width="6" height="12.5" rx="1.8"/>
      <path d="M27 57 V26 Q27 23 30 23 H65 Q68 23 69 26 L72 57 Z"/>
      <rect x="33" y="18.5" width="13" height="5" rx="1.6"/>
      <path class="tl" d="M28 51 H71.4"/>
      <circle class="th" cx="31.5" cy="27.5" r="1.1"/><circle class="th" cx="64" cy="27.5" r="1.1"/><circle class="th" cx="31.5" cy="47" r="1.1"/><circle class="th" cx="66" cy="47" r="1.1"/>`,
    // queen: a giant tank with five turrets (the strongest piece)
    q: `<rect class="tt" x="5" y="69" width="90" height="15" rx="7.5"/>${WHEELS([13.5, 24, 34.5, 45, 55.5, 66, 76.5, 87], 76.8, 4.4)}
      <path class="ts" d="M5 61 H95 V70 Q95 72 93 72 H7 Q5 72 5 70 Z"/>
      <path class="tt" d="M14 66.5 h5 v2.4 h-5 Z M30 66.5 h5 v2.4 h-5 Z M46 66.5 h5 v2.4 h-5 Z M62 66.5 h5 v2.4 h-5 Z M78 66.5 h5 v2.4 h-5 Z"/>
      <path d="M4 61 L6 52 H83 L96 57 L96 61 Z"/>
      <rect class="ts" x="2.5" y="47.8" width="10" height="2.4" rx="1"/>
      <path d="M10 52 L11.5 45 H23 L25 52 Z"/>
      <rect class="ts" x="80" y="47.6" width="13.5" height="2.6" rx="1"/>
      <path d="M68 52 L69.5 45 H80 L82 52 Z"/>
      <rect class="ts" x="62" y="41.3" width="33" height="3.8" rx="1.4"/>
      <path d="M34 52 L36 39 Q37 35 41 35 H58 Q62 35 63 39 L65 52 Z"/>
      <path class="tl" d="M35 33 Q49.5 26.5 64 33 M38.5 31 V35 M60.5 31 V35"/>`,
    // king: the command tank, with a long gun and a flag
    k: `<rect class="tt" x="9" y="67" width="80" height="18" rx="9"/>${WHEELS([19, 31, 43, 55, 67, 79], 76, 5.6)}
      <path class="tl" d="M33.5 40 L27 6.5" style="stroke-width:1.6"/>
      <path class="tf" d="M27.6 7.5 L45 12 L29 17 Z"/>
      <path d="M7 67 L10 56 H72 L90 62 L89 67 Z"/>
      <rect class="ts" x="67" y="44.2" width="27" height="3.9" rx="1.4"/>
      <rect x="91" y="42.6" width="6.5" height="7" rx="1.4"/>
      <path d="M28 56 Q29 40 48 38.5 Q64 38 69 48 L71 56 Z"/>
      <rect x="37" y="34.2" width="10" height="5.5" rx="2"/>`,
  };
  // the IS-2 is the long-gun tank without the command flag
  TANK_SVG.is = TANK_SVG.k.replace(/<path class="tl" d="M33\.5 40[^>]*>/, '').replace(/<path class="tf"[^>]*>/, '');
  // Aircraft, side view, facing right (flipped to face the chess army). Classes as for the tanks, plus:
  // tw glass, tf the red-white-blue roundel, ty yellow, prop a spinning propeller, rot a spinning rotor blade.
  const ROUNDEL = (x, y, r) => `<circle class="tf" cx="${x}" cy="${y}" r="${r}"/><circle cx="${x}" cy="${y}" r="${(r * .62).toFixed(1)}" style="fill:#f4f1e8;stroke:none"/><circle cx="${x}" cy="${y}" r="${(r * .3).toFixed(1)}" style="fill:#2f5aa8;stroke:none"/>`;
  const AIR_SVG = {
    // the B-17 heavy bomber: four engines, a glass nose and a tall tail
    ab17: `<path d="M10 37 L14 17 Q18 13 22 17 L31 33 Z"/>
      <path class="ts" d="M5 41 L23 40 L23 43.5 L7 44.5 Z"/>
      <path d="M10 37 Q30 31 60 31.5 L82 32.5 Q92 35 92 41 Q90 46 80 47 L30 47.5 Q16 46.5 10 42 Z"/>
      <path class="tw" d="M84 33.6 Q92 36 92 41 Q90 45 85 46 Z"/>
      <path class="tw" d="M71 33.2 h8 l1.5 3 h-9.5 Z"/>
      <circle class="tw" cx="56" cy="31" r="3.4"/>
      <path class="ts" d="M38 43.5 L74 43.5 L80 48.5 L34 50 Z"/>
      <rect class="tt" x="46" y="46" width="12" height="5" rx="2.2"/><ellipse class="prop" cx="59.5" cy="48.5" rx="1.6" ry="7.5"/>
      <rect class="tt" x="61" y="46" width="12" height="5" rx="2.2"/><ellipse class="prop" cx="74.5" cy="48.5" rx="1.6" ry="7.5"/>
      ${ROUNDEL(24, 40.5, 4)}`,
    // the Yak-3 fighter: small, fast, one propeller
    afighter: `<path d="M14 40 L16 25 Q19 22 22 26 L29 37 Z"/>
      <path class="ts" d="M9 41.5 L26 40.5 L26 43.5 L11 44.5 Z"/>
      <path d="M14 40 Q30 34 62 34.5 L78 36.5 Q84 38.5 84 41.5 Q82 45 76 45 L30 46 Q18 45 14 42 Z"/>
      <path class="tw" d="M44 35 Q50 27.5 58 29.5 L61 35 Z"/>
      <path class="ts" d="M40 43.5 L70 43.5 L66 49 L38 49 Z"/>
      <path class="tf" d="M83.5 38.5 Q90 41.5 83.5 44.5 Z"/>
      <ellipse class="prop" cx="87.5" cy="41.5" rx="1.5" ry="11"/>
      ${ROUNDEL(32, 41, 3.4)}`,
    // the Mi-24 attack helicopter: a big rotor, two glass cockpits, rocket pods
    aheli: `<rect class="tt" x="50" y="19" width="3" height="7"/>
      <path class="rot" d="M10 19.5 H92" style="stroke-width:2.6"/>
      <path d="M31 40 L7 36.5 L7 41 L31 46.5 Z"/>
      <path d="M7 37 L4 27 L8.5 27 L12 37 Z"/>
      <circle class="prop" cx="6" cy="29" r="5.5"/>
      <path class="ts" d="M41 30 Q45 23 57 24 L62 30 Z"/>
      <path d="M30 38 Q34 30 50 30 L66 31.5 Q80 35.5 84 44 Q84 50 76 51 L38 51 Q30 50 30 44 Z"/>
      <path class="tw" d="M61 31.8 Q68.5 31 70.5 37 L61 38 Z"/>
      <path class="tw" d="M71 36.5 Q79 37.5 82.5 44 L72 44 Z"/>
      <path class="ts" d="M43 45 L61 45 L59 48.5 L41 48.5 Z"/>
      <rect class="tt" x="45" y="48" width="13" height="4.5" rx="2.2"/>
      <circle class="tt" cx="46" cy="53.5" r="2.4"/><circle class="tt" cx="73" cy="53.5" r="2.4"/>
      ${ROUNDEL(40, 41.5, 3.6)}`,
    // the AC-130 gunship: a big transport plane with guns sticking out of its side
    agunship: `<path d="M8 34 L12 9 Q15 6 19 9 L29 29 Z"/>
      <path class="ts" d="M4 37 L24 36 L24 39.5 L6 40.5 Z"/>
      <path d="M8 34 Q14 28 30 28 L74 28 Q88 29 92 36 Q93 44 86 47 L22 48 Q12 46 8 40 Z"/>
      <path class="ts" d="M40 26.5 L74 26.5 L70 22 L44 22 Z"/>
      <rect class="tt" x="58" y="20.5" width="14" height="5" rx="2"/><ellipse class="prop" cx="73.5" cy="23" rx="1.6" ry="8.5"/>
      <rect class="tt" x="45" y="21.5" width="11" height="4.2" rx="2"/><ellipse class="prop" cx="57.2" cy="23.6" rx="1.4" ry="7"/>
      <path class="tw" d="M80 31 L88.5 33.5 L88.5 36.5 L80 35.5 Z"/>
      <path class="ts" d="M30 43.5 L58 43.5 Q60 48 56 50 L32 50 Z"/>
      <rect class="tt" x="36" y="47" width="3.2" height="9" rx="1"/><rect class="tt" x="44" y="47" width="3.2" height="10" rx="1"/><rect class="tt" x="52" y="47" width="2.6" height="7" rx="1"/>
      ${ROUNDEL(24, 38, 4)}`,
    // the Stuka dive bomber: bent wings, fixed wheels in big covers, a bomb under its belly
    astuka: `<path d="M12 38 L15 24 Q18 21 22 25 L27 36 Z"/>
      <path class="ts" d="M7 39.5 L25 38.5 L25 41.5 L9 42.5 Z"/>
      <path d="M12 38 Q26 33 58 33.5 L76 35.5 Q82 37.5 82 40.5 Q80 44 74 44 L28 45 Q16 44 12 41 Z"/>
      <path class="tw" d="M38 34 Q46 27 62 28.5 L64 34 Z"/>
      <path class="ty" d="M74 35.8 L77.5 36.6 L77.5 43.6 L74 44 Z"/>
      <path class="ts" d="M36 43.5 L48 49 L62 43.5 L66 44.5 L48 53 L33 44.5 Z"/>
      <path class="tt" d="M56 44 L59 53 L55 53 Z"/><ellipse class="tt" cx="57.5" cy="55" rx="5" ry="3"/>
      <ellipse class="tt" cx="44" cy="48.5" rx="8" ry="2.6"/><path class="tt" d="M35 46 L37 48.5 L35 51 Z"/>
      <path class="tt" d="M81.5 37 Q87 40 81.5 43 Z"/><ellipse class="prop" cx="85" cy="40" rx="1.5" ry="10"/>
      ${ROUNDEL(30, 40, 3.4)}`,
    // a kamikaze drone: four rotors, a camera eye and a warhead
    adrone: `<rect class="tt" x="19" y="33" width="4" height="8"/><rect class="tt" x="77" y="33" width="4" height="8"/>
      <path class="rot" d="M7 33 H35" style="stroke-width:2.2"/><path class="rot" d="M65 33 H93" style="stroke-width:2.2"/>
      <rect class="tt" x="18" y="39.5" width="64" height="3.6" rx="1.5"/>
      <rect x="34" y="36" width="32" height="14" rx="6"/>
      <circle class="tw" cx="62" cy="43" r="3.2"/><circle class="tf" cx="62" cy="43" r="1.3"/>
      <path class="tt" d="M42 50 L58 50 L56 56 Q50 59 44 56 Z"/>`,
  };
  Object.assign(TANK_SVG, AIR_SVG);
  // the Kaiju: a giant monster, seen from the front (its back spikes glow when its breath is ready, and its eyes go red when it's angry)
  Object.assign(TANK_SVG, (window.CVT_TROOPS || {}).SVG || {});   // soldiers and their gear (troops.js)
  const NEWS = window.CVT_NEW || { SVG: {}, LOOK: {}, TEXT: {}, GROUND: {}, lessons: () => ({}) };   // the newer battles: troops2.js (drawings, texts, lessons), show2.js (what they show)
  Object.assign(TANK_SVG, NEWS.SVG);
  TANK_SVG.kaiju = `<path class="ts" d="M60 78 Q84 86 92 72 Q97 60 88 50 Q86 47 84 50 Q90 60 84 68 Q76 76 60 70 Z"/>
      <g class="kd"><path d="M30 40 L17 31 L26 30 L16 20 L28 22 L22 9 L34 18 L36 6 L43 22 Z"/><path d="M70 40 L83 31 L74 30 L84 20 L72 22 L78 9 L66 18 L64 6 L57 22 Z"/></g>
      <path d="M29 66 Q22 80 23 90 Q24 93 28 93 H43 Q46 92 45 88 Q45 80 47 72 Z"/>
      <path d="M71 66 Q78 80 77 90 Q76 93 72 93 H57 Q54 92 55 88 Q55 80 53 72 Z"/>
      <path class="kt" d="M24 93 l2 -4 l2 4 Z M30 93 l2 -4 l2 4 Z M36 93 l2 -4 l2 4 Z M60 93 l2 -4 l2 4 Z M66 93 l2 -4 l2 4 Z M72 93 l2 -4 l2 4 Z"/>
      <path d="M50 24 Q73 25 77 47 Q81 70 64 80 Q50 86 36 80 Q19 70 23 47 Q27 25 50 24 Z"/>
      <path class="ts" d="M23 50 Q22 68 34 78 Q24 72 23 50 Z M77 50 Q78 68 66 78 Q76 72 77 50 Z"/>
      <path class="kb" d="M50 38 Q63 40 64 56 Q64 72 50 78 Q36 72 36 56 Q37 40 50 38 Z"/>
      <path class="tl" d="M40 48 Q50 51 60 48 M38 56 Q50 59 62 56 M39 64 Q50 67 61 64 M42 71 Q50 74 58 71"/>
      <path d="M27 44 Q15 49 14 59 Q15 63 19 62 Q20 56 31 53 Z"/>
      <path d="M73 44 Q85 49 86 59 Q85 63 81 62 Q80 56 69 53 Z"/>
      <path class="kt" d="M14 59 l-1 5 l3 -2 Z M17 61 l0 5 l2 -3 Z M86 59 l1 5 l-3 -2 Z M83 61 l0 5 l-2 -3 Z"/>
      <path d="M50 4 Q67 4 69 18 Q70 29 61 34 Q56 37 50 37 Q44 37 39 34 Q30 29 31 18 Q33 4 50 4 Z"/>
      <path class="ts" d="M33 13 Q38 9 45 12 L44 16 Q38 14 33 17 Z M67 13 Q62 9 55 12 L56 16 Q62 14 67 17 Z"/>
      <path class="tt" d="M38 25 Q50 31 62 25 Q60 34 50 35 Q40 34 38 25 Z"/>
      <path class="kt" d="M40 26 l2 3 l2 -2 Z M45 28 l1.5 3 l1.5 -2.5 Z M52 28 l1.5 2.5 l1.5 -3 Z M57 27 l1.5 2 l2 -3 Z M44 34 l1.5 -2.5 l1.5 2.5 Z M53 34 l1.5 -2.5 l1.5 2.5 Z"/>
      <path class="ke" d="M36 17 L45 19.5 L44 23 L37 20.5 Z"/><path class="ke" d="M64 17 L55 19.5 L56 23 L63 20.5 Z"/>
      <circle class="th" cx="47" cy="11" r="1"/><circle class="th" cx="53" cy="11" r="1"/>`;
  // ✏️ EDIT: how each vehicle looks (which drawing, its colors, where its number is painted), like the toys in the photo
  const LOOK = {
    kat: { draw: 'b', tb: '#6b7564', ts: '#4d5548', tt: '#22251f', tw: '#7b8473', mark: [48, 62.5, 9] },
    kv: { draw: 'r', tb: '#3f4c2b', ts: '#2c361e', tt: '#191c12', tw: '#58643f' },
    t35: { draw: 'q', tb: '#dcdad0', ts: '#b5b2a6', tt: '#4a4944', tw: '#8c897f', to: '#2e2d29' },
    is: { draw: 'is', tb: '#4e6b34', ts: '#3a5026', tt: '#1d2414', tw: '#64804a' },
    bmp: { draw: 'n', tb: '#51584f', ts: '#3b4139', tt: '#1e211d', tw: '#6a7168', mark: [69, 63.5, 8.5] },
    t34a: { draw: 'p', tb: '#5b635c', ts: '#434a44', tt: '#1f2220', tw: '#737b74', mark: [50.5, 48, 10] },
    t34b: { draw: 'p', tb: '#a28d5f', ts: '#7d6b44', tt: '#2b261c', tw: '#8f7d55', mark: [50.5, 48, 9] },
    // the air force (tw is the glass)
    b17: { draw: 'ab17', tb: '#6f7356', ts: '#545840', tt: '#2a2c22', tw: '#bcd7e6' },
    fighter: { draw: 'afighter', tb: '#7d8a63', ts: '#5b6747', tt: '#22261b', tw: '#bcd7e6', mark: [55, 41, 8] },
    heli: { draw: 'aheli', tb: '#5c6b4b', ts: '#46523a', tt: '#1f241a', tw: '#a9cbe0' },
    gunship: { draw: 'agunship', tb: '#8d928c', ts: '#6d726d', tt: '#2b2d2b', tw: '#a9cbe0', to: '#1f211f' },
    stuka: { draw: 'astuka', tb: '#7b8063', ts: '#5e6249', tt: '#252720', tw: '#bcd7e6' },
    drone: { draw: 'adrone', tb: '#4c4f55', ts: '#36383d', tt: '#1b1c1f', tw: '#9fc6dd', mark: [50, 43, 8] },
    drone2: { draw: 'adrone', tb: '#9c8f6c', ts: '#7b7054', tt: '#2a2720', tw: '#9fc6dd', mark: [50, 43, 8] },
    // the Kaiju (tw is its back spikes, when they're not glowing)
    kaiju: { draw: 'kaiju', tb: '#4f6b4a', ts: '#3a5236', tt: '#1d2a1b', tw: '#5d7f7a' },
    // the artillery battery (soldiers: tb uniform, ts trousers and pouches, tt boots and gear, tw lenses)
    how1: { draw: 'howitzer', tb: '#6a7350', ts: '#4e5639', tt: '#23261a', tw: '#bcd7e6', mark: [44, 66, 9] },
    how2: { draw: 'howitzer', tb: '#6a7350', ts: '#4e5639', tt: '#23261a', tw: '#bcd7e6', mark: [44, 66, 9] },
    fo1: { draw: 'fo', tb: '#6d7a4f', ts: '#4f5a37', tt: '#262a1c', tw: '#bcd7e6' },
    fo2: { draw: 'fo', tb: '#7a7a52', ts: '#5a5a3a', tt: '#262a1c', tw: '#bcd7e6' },
    mortar: { draw: 'mortar', tb: '#6d7a4f', ts: '#4f5a37', tt: '#262a1c', tw: '#bcd7e6' },
    sniper: { draw: 'sniper', tb: '#7d8456', ts: '#5c6440', tt: '#262a1c', tw: '#bcd7e6' },
    mg: { draw: 'mg', tb: '#6d7a4f', ts: '#4f5a37', tt: '#262a1c', tw: '#bcd7e6' },
    // the night raiders (tw: the green glow of their night-vision goggles)
    op1: { draw: 'op', tb: '#3b4250', ts: '#2a303b', tt: '#121419', tw: '#6dff7a', mark: [50, 58.5, 8] },
    op2: { draw: 'op', tb: '#3b4250', ts: '#2a303b', tt: '#121419', tw: '#6dff7a', mark: [50, 58.5, 8] },
    op3: { draw: 'op', tb: '#3b4250', ts: '#2a303b', tt: '#121419', tw: '#6dff7a', mark: [50, 58.5, 8] },
    lead: { draw: 'lead', tb: '#45503d', ts: '#323b2c', tt: '#121419', tw: '#6dff7a' },
    nsniper: { draw: 'nsniper', tb: '#3b4250', ts: '#2a303b', tt: '#121419', tw: '#6dff7a' },
    breacher: { draw: 'breacher', tb: '#3b4250', ts: '#2a303b', tt: '#121419', tw: '#6dff7a' },
    k9: { draw: 'k9', tb: '#8a6a45', ts: '#6b5032', tt: '#2a2b2e', tw: '#6dff7a' },
    // the engineers
    eng1: { draw: 'engineer', tb: '#6d7a4f', ts: '#4f5a37', tt: '#262a1c', tw: '#bcd7e6', mark: [50, 58.5, 8] },
    eng2: { draw: 'engineer', tb: '#6d7a4f', ts: '#4f5a37', tt: '#262a1c', tw: '#bcd7e6', mark: [50, 58.5, 8] },
    dozer: { draw: 'dozer', tb: '#b8933a', ts: '#8c6f2a', tt: '#2a261a', tw: '#bcd7e6', tw2: '#8a8f7c' },
    petard: { draw: 'petard', tb: '#5f6b48', ts: '#465036', tt: '#22261a', tw: '#bcd7e6', tw2: '#7b8270' },
    flamer: { draw: 'flamer', tb: '#6d7a4f', ts: '#4f5a37', tt: '#262a1c', tw: '#bcd7e6' },
    // the drone swarm
    swd: { draw: 'adrone', tb: '#8c3a2e', ts: '#6a2a20', tt: '#1b1c1f', tw: '#ffb02e' },
    quad1: { draw: 'gdrone', tb: '#4c4f55', ts: '#5d6b3a', tt: '#1b1c1f', tw: '#9fc6dd', mark: [50, 43, 8] },
    quad2: { draw: 'gdrone', tb: '#4c4f55', ts: '#5d6b3a', tt: '#1b1c1f', tw: '#9fc6dd', mark: [50, 43, 8] },
    launcher: { draw: 'launcher', tb: '#5f6b48', ts: '#465036', tt: '#22261a', tw: '#bcd7e6', tw2: '#7b8270' },
    jammer: { draw: 'jammer', tb: '#5f6b48', ts: '#465036', tt: '#22261a', tw: '#9fe3ff', tw2: '#7b8270' },
    // the airborne army
    plane1: { draw: 'transport', tb: '#6f7356', ts: '#545840', tt: '#2a2c22', tw: '#bcd7e6', mark: [80, 54, 8] },
    plane2: { draw: 'transport', tb: '#6f7356', ts: '#545840', tt: '#2a2c22', tw: '#bcd7e6', mark: [80, 54, 8] },
    para: { draw: 'para', tb: '#7a7650', ts: '#5a5a3a', tt: '#262a1c', tw: '#bcd7e6' },
    packhow: { draw: 'packhow', tb: '#6a7350', ts: '#4e5639', tt: '#23261a', tw: '#bcd7e6' },
    jeep: { draw: 'jeep', tb: '#6d7a4f', ts: '#4f5a37', tt: '#262a1c', tw: '#bcd7e6', tw2: '#7b8270' },
    // the mountain troops (snow camouflage)
    alp1: { draw: 'alpine', tb: '#e9ecef', ts: '#9aa3ad', tt: '#2b2f36', tw: '#c9372c', mark: [50, 60.5, 8] },
    alp2: { draw: 'alpine', tb: '#e9ecef', ts: '#9aa3ad', tt: '#2b2f36', tw: '#c9372c', mark: [50, 60.5, 8] },
    alp3: { draw: 'alpine', tb: '#e9ecef', ts: '#9aa3ad', tt: '#2b2f36', tw: '#c9372c', mark: [50, 60.5, 8] },
    msniper: { draw: 'msniper', tb: '#eef1f4', ts: '#c3cad2', tt: '#2b2f36', tw: '#9fc6dd' },
    sapper: { draw: 'sapper', tb: '#e9ecef', ts: '#9aa3ad', tt: '#2b2f36', tw: '#ffd23f' },
    mgun: { draw: 'packhow', tb: '#7d8590', ts: '#5d646d', tt: '#23262b', tw: '#bcd7e6' },
    skier: { draw: 'skier', tb: '#e9ecef', ts: '#9aa3ad', tt: '#2b2f36', tw: '#c9372c' },
    // the chemical troops (yellow suits, gas masks)
    cm1: { draw: 'cmortar', tb: '#e3c83a', ts: '#b39a22', tt: '#2b2b26', tw: '#a6d64a', mark: [64, 70, 8] },
    cm2: { draw: 'cmortar', tb: '#e3c83a', ts: '#b39a22', tt: '#2b2b26', tw: '#a6d64a', mark: [64, 70, 8] },
    haz1: { draw: 'hazmat', tb: '#e3c83a', ts: '#b39a22', tt: '#2b2b26', tw: '#9fe3ff', mark: [50, 58.5, 8] },
    haz2: { draw: 'hazmat', tb: '#e3c83a', ts: '#b39a22', tt: '#2b2b26', tw: '#9fe3ff', mark: [50, 58.5, 8] },
    haz3: { draw: 'hazmat', tb: '#e3c83a', ts: '#b39a22', tt: '#2b2b26', tw: '#9fe3ff', mark: [50, 58.5, 8] },
    cbrnv: { draw: 'cbrnv', tb: '#6b7a5a', ts: '#4f5a40', tt: '#22261a', tw: '#a6d64a', tw2: '#7b8270' },
    // the navy (battleship grey)
    battleship: { draw: 'battleship', tb: '#8b939b', ts: '#6b737b', tt: '#2b2f33', tw: '#bcd7e6' },
    destroyer1: { draw: 'destroyer', tb: '#8b939b', ts: '#6b737b', tt: '#2b2f33', tw: '#bcd7e6', mark: [30, 66, 8] },
    destroyer2: { draw: 'destroyer', tb: '#8b939b', ts: '#6b737b', tt: '#2b2f33', tw: '#bcd7e6', mark: [30, 66, 8] },
    sub1: { draw: 'sub', tb: '#4a5058', ts: '#3a3f45', tt: '#24282d', tw: '#bcd7e6', mark: [49, 54, 8] },
    sub2: { draw: 'sub', tb: '#4a5058', ts: '#3a3f45', tt: '#24282d', tw: '#bcd7e6', mark: [49, 54, 8] },
    carrier: { draw: 'carrier', tb: '#7d858d', ts: '#5d656d', tt: '#2b2f33', tw: '#bcd7e6' },
    jet: { draw: 'afighter', tb: '#5d6f86', ts: '#45546a', tt: '#1f2530', tw: '#bcd7e6' },
    gunboat: { draw: 'gunboat', tb: '#6f7a66', ts: '#566050', tt: '#22261e', tw: '#bcd7e6' },
    // the beach landing
    lcvp1: { draw: 'lcvp', tb: '#6d7a5a', ts: '#4f5a40', tt: '#22261a', tw: '#bcd7e6', mark: [50, 64, 8] },
    lcvp2: { draw: 'lcvp', tb: '#6d7a5a', ts: '#4f5a40', tt: '#22261a', tw: '#bcd7e6', mark: [50, 64, 8] },
    marine: { draw: 'marine', tb: '#5f6b48', ts: '#465036', tt: '#22261a', tw: '#bcd7e6' },
    amtrac1: { draw: 'amtrac', tb: '#5f6b48', ts: '#465036', tt: '#22261a', tw: '#bcd7e6', tw2: '#7b8270', mark: [50, 64, 8] },
    amtrac2: { draw: 'amtrac', tb: '#5f6b48', ts: '#465036', tt: '#22261a', tw: '#bcd7e6', tw2: '#7b8270', mark: [50, 64, 8] },
    support: { draw: 'destroyer', tb: '#7d858d', ts: '#5d656d', tt: '#2b2f33', tw: '#bcd7e6' },
    // the air defense
    radar: { draw: 'radar', tb: '#6b7a5a', ts: '#4f5a40', tt: '#22261a', tw: '#bcd7e6', tw2: '#7b8270' },
    sam1: { draw: 'sam', tb: '#6b7a5a', ts: '#4f5a40', tt: '#22261a', tw: '#bcd7e6', tw2: '#7b8270', mark: [50, 72, 8] },
    sam2: { draw: 'sam', tb: '#6b7a5a', ts: '#4f5a40', tt: '#22261a', tw: '#bcd7e6', tw2: '#7b8270', mark: [50, 72, 8] },
    apache1: { draw: 'apache', tb: '#55604a', ts: '#424b3a', tt: '#1f241a', tw: '#a9cbe0', mark: [48, 42, 8] },
    apache2: { draw: 'apache', tb: '#55604a', ts: '#424b3a', tt: '#1f241a', tw: '#a9cbe0', mark: [48, 42, 8] },
    flak: { draw: 'flak', tb: '#6b7a5a', ts: '#4f5a40', tt: '#22261a', tw: '#bcd7e6' },
    shorad: { draw: 'shorad', tb: '#6b7a5a', ts: '#4f5a40', tt: '#22261a', tw: '#bcd7e6', tw2: '#7b8270' },
    // the guerrillas
    guer1: { draw: 'guer', tb: '#6a5a3a', ts: '#4a4030', tt: '#22201a', tw: '#bcd7e6', mark: [50, 58.5, 8] },
    guer2: { draw: 'guer', tb: '#6a5a3a', ts: '#4a4030', tt: '#22201a', tw: '#bcd7e6', mark: [50, 58.5, 8] },
    guer3: { draw: 'guer', tb: '#6a5a3a', ts: '#4a4030', tt: '#22201a', tw: '#bcd7e6', mark: [50, 58.5, 8] },
    rpg: { draw: 'rpg', tb: '#7a6a48', ts: '#4a4030', tt: '#22201a', tw: '#bcd7e6' },
    technical: { draw: 'technical', tb: '#c9c3b0', ts: '#9a9484', tt: '#22201a', tw: '#bcd7e6', tw2: '#8a8676' },
    // the spies
    spy1: { draw: 'spy', tb: '#8a7a5a', ts: '#5e5240', tt: '#1e1c1a', tw: '#bcd7e6', mark: [50, 70, 8] },
    spy2: { draw: 'spy', tb: '#7a6a7a', ts: '#544a54', tt: '#1e1c1a', tw: '#bcd7e6', mark: [50, 70, 8] },
    spymaster: { draw: 'spymaster', tb: '#3a3f4a', ts: '#2a2e36', tt: '#16181c', tw: '#bcd7e6' },
    spycar: { draw: 'spycar', tb: '#9aa3ad', ts: '#6f7780', tt: '#1e2024', tw: '#9fd0ff', tw2: '#c9ced4' },
    // the swarm
    brood: { draw: 'brood', tb: '#5b3f6b', ts: '#8a5a9a', tt: '#1f1626', tw: '#9ad14a' },
    crawler: { draw: 'crawler', tb: '#6b4a7a', ts: '#4a3256', tt: '#1f1626', tw: '#9ad14a' },
    spitter: { draw: 'spitter', tb: '#5b6b3a', ts: '#4a5630', tt: '#1f2616', tw: '#a6e24a' },
    grub: { draw: 'grub', tb: '#d9c9a8', ts: '#b8a684', tt: '#3a2a1a', tw: '#9ad14a' },
    // the robots
    core: { draw: 'core', tb: '#6f7a86', ts: '#9fd8ff', tt: '#2a3038', tw: '#ff4fd8' },
    turret1: { draw: 'turret', tb: '#8a929c', ts: '#5d656e', tt: '#2a3038', tw: '#ff3b3b', mark: [50, 52, 8] },
    turret2: { draw: 'turret', tb: '#8a929c', ts: '#5d656e', tt: '#2a3038', tw: '#ff3b3b', mark: [50, 52, 8] },
    mech: { draw: 'mech', tb: '#7d8a96', ts: '#5d6974', tt: '#262c33', tw: '#ff3b3b' },
    bot1: { draw: 'bot', tb: '#a8b1bb', ts: '#7d8690', tt: '#2a3038', tw: '#ff3b3b', mark: [50, 60, 8] },
    bot2: { draw: 'bot', tb: '#a8b1bb', ts: '#7d8690', tt: '#2a3038', tw: '#ff3b3b', mark: [50, 60, 8] },
    fixer: { draw: 'fixer', tb: '#e3c83a', ts: '#9aa3ad', tt: '#2a3038', tw: '#7cf0ff' },
    // the aliens
    tripod1: { draw: 'tripod', tb: '#6a8a7a', ts: '#4a6a5a', tt: '#1f2a24', tw: '#7cff9a', mark: [44, 30, 8] },
    tripod2: { draw: 'tripod', tb: '#6a8a7a', ts: '#4a6a5a', tt: '#1f2a24', tw: '#7cff9a', mark: [44, 30, 8] },
    saucer: { draw: 'saucer', tb: '#a8b1bb', ts: '#7cf0ff', tt: '#2a3038', tw: '#7cff9a' },
    cloak1: { draw: 'alien', tb: '#7cbf6a', ts: '#5a9a4a', tt: '#1f2a1a', tw: '#7cff9a', mark: [50, 58, 8] },
    cloak2: { draw: 'alien', tb: '#7cbf6a', ts: '#5a9a4a', tt: '#1f2a1a', tw: '#7cff9a', mark: [50, 58, 8] },
    cloak3: { draw: 'alien', tb: '#7cbf6a', ts: '#5a9a4a', tt: '#1f2a1a', tw: '#7cff9a', mark: [50, 58, 8] },
    // the trenches (old-fashioned khaki)
    nest1: { draw: 'nest', tb: '#7b6a4a', ts: '#b99868', tt: '#2b241a', tw: '#d9cfa0', mark: [24, 86, 8] },
    nest2: { draw: 'nest', tb: '#7b6a4a', ts: '#b99868', tt: '#2b241a', tw: '#d9cfa0', mark: [24, 86, 8] },
    rifle1: { draw: 'rifleman', tb: '#7b6a4a', ts: '#5d5036', tt: '#2b241a', tw: '#d9cfa0', mark: [50, 58.5, 8] },
    rifle2: { draw: 'rifleman', tb: '#7b6a4a', ts: '#5d5036', tt: '#2b241a', tw: '#d9cfa0', mark: [50, 58.5, 8] },
    officer: { draw: 'officer', tb: '#86744f', ts: '#5d5036', tt: '#2b241a', tw: '#e8c35a' },
    tmortar: { draw: 'mortar', tb: '#7b6a4a', ts: '#5d5036', tt: '#2b241a', tw: '#d9cfa0' },
    landship: { draw: 'landship', tb: '#6f6a50', ts: '#545038', tt: '#2a281c', tw: '#1c1a12', tw2: '#8a8670' },
  };
  Object.assign(LOOK, NEWS.LOOK);
  // ✏️ EDIT: how each enemy army is named on the page
  const ARMY_TEXT = {
    tanks: { title: 'Chess vs Tanks', icon: '🪖', one: 'tank', a: 'a tank', the: 'the tanks', many: 'tanks', Many: 'Tanks', are: 'are', win: 'win', turn: 'Tanks\' turn', count: 7, hpWord: 'armor',
      army: 'Tank army', your: 'Your tanks', comp: 'Computer tanks', pick: 'Pick one tank: drive it, or fire at a target.', gone: 'destroyed', move: 'drives',
      blurb: 'A chess army against a row of tanks that drive, shoot and run over pawns.', goal: 'Destroy every tank!',
      chessSub: '16 pieces against 7 tanks. Swarm them!', enemySub: 'Drive, aim and fire. Get the king!', tutKey: 'tutDone' },
    air: { title: 'Chess vs Aircraft', icon: '✈️', one: 'aircraft', a: 'an aircraft', the: 'the aircraft', many: 'aircraft', Many: 'Aircraft', are: 'are', win: 'win', turn: 'Aircraft\'s turn', count: 7, hpWord: 'armor',
      army: 'Air force', your: 'Your air force', comp: 'Computer air force', pick: 'Pick one aircraft: fly it, or attack a target.', gone: 'shot down', move: 'flies',
      blurb: 'A chess army against an air force that flies over everything: bombers, a gunship, a helicopter, a fighter and kamikaze drones.', goal: 'Shoot down every aircraft!',
      chessSub: '16 pieces against 7 aircraft. Shoot them down!', enemySub: 'Fly, bomb and dive. Get the king!', tutKey: 'tutAirDone' },
    kaiju: { title: 'Chess vs Kaiju', icon: '🦖', one: 'Kaiju', a: 'the Kaiju', the: 'the Kaiju', many: 'Kaiju', Many: 'Kaiju', are: 'is', win: 'wins', turn: 'The Kaiju\'s turn', count: 1, hpWord: 'health', boss: true,
      army: 'The Kaiju', your: 'Your Kaiju', comp: 'Computer Kaiju', pick: 'Tap the Kaiju: stomp, breathe fire or swipe your tail.', gone: 'defeated', move: 'stomps',
      blurb: 'A chess army against one giant monster. It stomps pawns flat, breathes a burning beam and swipes its tail. It\'s slow, so you get two moves for each of its moves, until it gets angry.', goal: 'Bring down the Kaiju!',
      chessSub: '16 pieces against one giant monster. Bring it down!', enemySub: 'Stomp, burn and smash. Get the king!', tutKey: 'tutKaijuDone' },
    artillery: { title: 'Chess vs Artillery', icon: '🎯', one: 'unit', a: 'a unit', the: 'the artillery', many: 'units', Many: 'Units', are: 'is', win: 'wins', turn: 'The artillery\'s turn', count: 7, hpWord: 'health',
      army: 'Artillery battery', your: 'Your artillery', comp: 'Computer artillery', pick: 'Pick one unit: move it, or fire at a target.', gone: 'knocked out', move: 'moves',
      blurb: 'A chess army against an artillery battery: two howitzers that can hit anything their forward observers can see, a mortar, a sniper and a machine gun team.', goal: 'Knock out the whole battery!',
      chessSub: '16 pieces against 7 units. Take out the observers first!', enemySub: 'Spot, aim and fire. Get the king!', tutKey: 'tutArtDone' },
    engineers: { title: 'Chess vs Engineers', icon: '💣', one: 'unit', a: 'a unit', the: 'the engineers', many: 'units', Many: 'Units', are: 'are', win: 'win', turn: 'Engineers\' turn', count: 7, hpWord: 'health',
      army: 'Combat engineers', your: 'Your engineers', comp: 'Computer engineers', pick: 'Pick one unit: move it, fire, or lay a mine.', gone: 'knocked out', move: 'moves',
      blurb: 'Combat engineers have buried mines in the middle of the board, and you can\'t see them until one of your pieces is right next to one. They lay more as they go, backed by a flamethrower, a bulldozer and a demolition tank.', goal: 'Find the mines and knock out every unit!',
      chessSub: '16 pieces against 7 units and a hidden minefield.', enemySub: 'Lay mines and blast away. Get the king!', tutKey: 'tutEngDone' },
    trenches: { title: 'Chess vs Trenches', icon: '🪖', one: 'unit', a: 'a unit', the: 'the trench army', many: 'units', Many: 'Units', are: 'is', win: 'wins', turn: 'The trench army\'s turn', count: 7, hpWord: 'health',
      army: 'Trench army', your: 'Your trench army', comp: 'Computer trench army', pick: 'Pick one unit: move it, or fire.', gone: 'knocked out', move: 'moves',
      blurb: 'Two lines of trenches face each other across no man\'s land. Pieces in a trench are safe from straight shots; only mortars can drop bombs into them. Cut through the barbed wire and storm the enemy trench!', goal: 'Take the enemy trench!',
      chessSub: '16 pieces against machine gun nests, riflemen, a mortar and a landship.', enemySub: 'Hold the trench. Get the king!', tutKey: 'tutTrenchDone' },
    drones: { title: 'Chess vs Drones', icon: '🛸', one: 'drone', a: 'a drone', the: 'the drones', many: 'drones', Many: 'Drones', are: 'are', win: 'win', turn: 'Drones\' turn', count: 7, hpWord: 'health',
      army: 'Drone swarm', your: 'Your drone swarm', comp: 'Computer drone swarm', pick: 'Pick one: fly, dive, drop a grenade, jam or launch.', gone: 'brought down', move: 'flies',
      blurb: 'A drone swarm: kamikaze drones that explode next to your pieces, grenade drones, a launcher truck full of spare drones, and a jammer truck that jams your pieces so they can\'t move.', goal: 'Bring down the whole swarm!',
      chessSub: '16 pieces against a swarm of drones and a jammer.', enemySub: 'Swarm, dive and jam. Get the king!', tutKey: 'tutDroneDone' },
    para: { title: 'Chess vs Paratroopers', icon: '🪂', one: 'unit', a: 'a unit', the: 'the paratroopers', many: 'units', Many: 'Units', are: 'are', win: 'win', turn: 'Paratroopers\' turn', count: 12, hpWord: 'health',
      army: 'Airborne army', your: 'Your airborne army', comp: 'Computer airborne army', pick: 'Pick one: fly, drop a paratrooper, move or fire.', gone: 'caught', move: 'moves',
      blurb: 'Two transport planes each carry 3 paratroopers and drop them right next to themselves, anywhere on the board, even behind your lines. There\'s also a pack howitzer and a fast gun jeep.', goal: 'Shoot down the planes and catch every paratrooper!',
      chessSub: '16 pieces against planes full of paratroopers.', enemySub: 'Fly in and drop behind their lines. Get the king!', tutKey: 'tutParaDone' },
    mountain: { title: 'Chess vs Mountains', icon: '🏔️', one: 'unit', a: 'a unit', the: 'the mountain troops', many: 'units', Many: 'Units', are: 'are', win: 'win', turn: 'Mountain troops\' turn', count: 7, hpWord: 'health',
      army: 'Mountain troops', your: 'Your mountain troops', comp: 'Computer mountain troops', pick: 'Pick one unit: climb, fire, or set off an avalanche.', gone: 'knocked out', move: 'climbs',
      blurb: 'A battle in the mountains. Rocky peaks block your pieces and straight shots, but alpine troops climb right up onto them. Watch out for the sniper and the avalanche!', goal: 'Take the mountain!',
      chessSub: '16 pieces against 7 mountain units among the rocks.', enemySub: 'Climb, snipe and start an avalanche. Get the king!', tutKey: 'tutMtnDone' },
    gas: { title: 'Chess vs Gas', icon: '☣️', one: 'unit', a: 'a unit', the: 'the chemical troops', many: 'units', Many: 'Units', are: 'are', win: 'win', turn: 'Chemical troops\' turn', count: 7, hpWord: 'health',
      army: 'Chemical troops', your: 'Your chemical troops', comp: 'Computer chemical troops', pick: 'Pick one unit: move, fire, or fire a gas shell.', gone: 'knocked out', move: 'moves',
      blurb: 'Gas mortars fire clouds that stop your pieces from moving for 2 turns, and nobody can walk into a cloud, except the hazmat teams in gas masks, who walk right through them.', goal: 'Knock out every chemical unit!',
      chessSub: '16 pieces against gas clouds and hazmat teams.', enemySub: 'Gas them and close in. Get the king!', tutKey: 'tutGasDone' },
    navy: { title: 'Chess vs Navy', icon: '⚓', one: 'ship', a: 'a ship', the: 'the navy', many: 'ships', Many: 'Ships', are: 'is', win: 'wins', turn: 'The navy\'s turn', count: 9, hpWord: 'armor',
      army: 'The fleet', your: 'Your fleet', comp: 'Computer fleet', pick: 'Pick one ship: sail it, or fire.', gone: 'sunk', move: 'sails',
      blurb: 'The top half of the board is the sea. A battleship, destroyers, submarines, a gunboat and an aircraft carrier bombard the shore. Your pieces can\'t go into the water, but they can hit ships across it (submarines only from right next to them).', goal: 'Sink the whole fleet!',
      chessSub: '16 pieces on the shore against 7 warships.', enemySub: 'Bombard the shore. Get the king!', tutKey: 'tutNavyDone' },
    beach: { title: 'Chess vs Beach Landing', icon: '🏖️', one: 'unit', a: 'a unit', the: 'the landing force', many: 'units', Many: 'Units', are: 'is', win: 'wins', turn: 'The landing force\'s turn', count: 11, hpWord: 'health',
      army: 'Landing force', your: 'Your landing force', comp: 'Computer landing force', pick: 'Pick one: sail, land marines, drive or fire.', gone: 'beaten back', move: 'moves',
      blurb: 'Landing craft full of marines and amphibious tanks are coming ashore, with a destroyer firing from the sea. Stop them on the beach!', goal: 'Beat back the landing!',
      chessSub: '16 pieces defending the beach.', enemySub: 'Storm the beach. Get the king!', tutKey: 'tutBeachDone' },
    airdef: { title: 'Chess vs Air Defense', icon: '📡', one: 'unit', a: 'a unit', the: 'the air defense', many: 'units', Many: 'Units', are: 'is', win: 'wins', turn: 'The air defense\'s turn', count: 7, hpWord: 'armor',
      army: 'Air defense', your: 'Your air defense', comp: 'Computer air defense', pick: 'Pick one unit: move it, or fire.', gone: 'knocked out', move: 'moves',
      blurb: 'An air defense base: a radar, two guided-missile launchers that hit anything the radar can see, a flak gun, an AA vehicle and a squadron of attack helicopters.', goal: 'Knock out the air defense!',
      chessSub: '16 pieces against missiles, radar and helicopters.', enemySub: 'Spot, lock on and fire. Get the king!', tutKey: 'tutAirDefDone' },
    guerrilla: { title: 'Chess vs Guerrillas', icon: '🌴', one: 'fighter', a: 'a fighter', the: 'the guerrillas', many: 'fighters', Many: 'Fighters', are: 'are', win: 'win', turn: 'Guerrillas\' turn', count: 7, hpWord: 'health',
      army: 'Guerrillas', your: 'Your guerrillas', comp: 'Computer guerrillas', pick: 'Pick one fighter: sneak, use a tunnel, or ambush.', gone: 'caught', move: 'sneaks',
      blurb: 'Guerrilla fighters hide in the jungle, where you can\'t see them until one of your pieces is right next to them, and they pop out of tunnels to ambush you.', goal: 'Catch every guerrilla!',
      chessSub: '16 pieces against fighters hiding in the jungle.', enemySub: 'Hide, tunnel and ambush. Get the king!', tutKey: 'tutGuerDone' },
    spies: { title: 'Chess vs Spies', icon: '🕶️', one: 'agent', a: 'an agent', the: 'the spies', many: 'agents', Many: 'Agents', are: 'are', win: 'win', turn: 'Spies\' turn', count: 6, hpWord: 'health',
      army: 'Spy ring', your: 'Your spy ring', comp: 'Computer spy ring', pick: 'Pick one: sneak, turn a piece, or fire.', gone: 'caught', move: 'sneaks',
      blurb: 'A spy ring! Spies turn your pieces into double agents that switch sides and fight against you, backed by a spymaster, a gadget car, a sniper and a radio-jamming van.', goal: 'Catch the whole spy ring!',
      chessSub: '16 pieces against spies who can turn them.', enemySub: 'Turn their pieces against them. Get the king!', tutKey: 'tutSpyDone' },
    swarm: { title: 'Chess vs The Swarm', icon: '🦠', one: 'bug', a: 'a bug', the: 'the swarm', many: 'bugs', Many: 'Bugs', are: 'is', win: 'wins', turn: 'The swarm\'s turn', count: 9, hpWord: 'health',
      army: 'The swarm', your: 'Your swarm', comp: 'Computer swarm', pick: 'Pick one bug: crawl, bite, spit or lay eggs.', gone: 'squashed', move: 'crawls',
      blurb: 'An alien bug swarm crawls out of holes in the ground. Crawlers infect the pieces they bite and turn them into grubs, spitters spit acid, and the brood mother lays more crawlers.', goal: 'Wipe out the swarm!',
      chessSub: '16 pieces against a growing bug swarm.', enemySub: 'Bite, infect and spread. Get the king!', tutKey: 'tutSwarmDone' },
    robots: { title: 'Chess vs Robots', icon: '🤖', one: 'robot', a: 'a robot', the: 'the robots', many: 'robots', Many: 'Robots', are: 'are', win: 'win', turn: 'Robots\' turn', count: 7, hpWord: 'armor',
      army: 'Robot army', your: 'Your robots', comp: 'Computer robots', pick: 'Pick one robot: move, fire, or repair.', gone: 'scrapped', move: 'rolls',
      blurb: 'A robot army run by its AI Core: laser turrets, a mech, robot soldiers and a repair drone. Destroy the AI Core and every robot shuts down!', goal: 'Destroy the AI Core (or scrap every robot)!',
      chessSub: '16 pieces against a robot army and its AI Core.', enemySub: 'Guard the Core and zap them. Get the king!', tutKey: 'tutRobotDone' },
    aliens: { title: 'Chess vs Aliens', icon: '👽', one: 'alien', a: 'an alien', the: 'the aliens', many: 'aliens', Many: 'Aliens', are: 'are', win: 'win', turn: 'Aliens\' turn', count: 6, hpWord: 'health',
      army: 'Alien invaders', your: 'Your aliens', comp: 'Computer aliens', pick: 'Pick one alien: move, fire, or beam something up.', gone: 'beaten', move: 'moves',
      blurb: 'An alien invasion: giant tripod walkers with heat rays, a flying saucer that beams pieces up, and cloaked troopers you can\'t see until one of your pieces is right next to them.', goal: 'Beat the alien invasion!',
      chessSub: '16 pieces against tripods, a saucer and invisible troopers.', enemySub: 'Cloak, beam and burn. Get the king!', tutKey: 'tutAlienDone' },
    night: { title: 'Chess vs Night Raid', icon: '🌙', one: 'raider', a: 'a raider', the: 'the raiders', many: 'raiders', Many: 'Raiders', are: 'are', win: 'win', turn: 'Raiders\' turn', count: 7, hpWord: 'health',
      army: 'Night raiders', your: 'Your raiders', comp: 'Computer raiders', pick: 'Pick one raider: sneak, or attack.', gone: 'caught', move: 'sneaks',
      blurb: 'A battle at night: special forces with night-vision goggles sneak through the dark. You can only see 2 squares around your own pieces, so watch for shots from the shadows.', goal: 'Catch every raider!',
      chessSub: '16 pieces in the dark against 7 raiders.', enemySub: 'You see everything in the dark. Get the king!', tutKey: 'tutNightDone' },
  };
  Object.assign(ARMY_TEXT, NEWS.TEXT);
  if (window.CVTOwn) Object.defineProperty(ARMY_TEXT, 'own', { value: window.CVTOwn.TEXT });   // the battle somebody made (own.js). It's not in the list of battles.
  const AT = () => ARMY_TEXT[(st && st.army) || S.army] || ARMY_TEXT.tanks;
  const cap = t => t[0].toUpperCase() + t.slice(1);
  const angry = u => { const T = R.TANKS[u.k]; return !!T.rage && u.hp <= T.hp * T.rage; };
  document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <linearGradient id="charcoal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#646877"/><stop offset="1" stop-color="#3b3e4a"/></linearGradient>
    <linearGradient id="ivory" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e9eaef"/></linearGradient>
    ${CHESS_PIECES.symbols()}
    ${Object.entries(TANK_SVG).map(([t, d]) => `<symbol id="t-${t}" viewBox="0 0 100 100">${d}</symbol>`).join('')}
  </defs></svg>`);
  function tankSVG(k, as) {
    if (k === 'agent') return `<svg class="pc agent" viewBox="0 0 100 100"><use href="#p-${as || 'p'}"/></svg>`;
    const L = LOOK[k], T = R.TANKS[k] || {};
    const vars = `--tb:${L.tb};--ts:${L.ts};--tt:${L.tt};--tw:${L.tw}${L.to ? ';--to:' + L.to : ''}${L.tw2 ? ';--tw2:' + L.tw2 : ''}${L.tm ? ';--tm:' + L.tm : ''}`;
    const mark = T.mark && L.mark ? `<text class="mk" x="${L.mark[0]}" y="${L.mark[1]}" style="font-size:${L.mark[2]}px">${T.mark}</text>` : '';
    const way = !L.flat ? ' transform="matrix(-1 0 0 1 100 0)"' : L.turn ? ` transform="rotate(${L.turn} 50 50)"` : '';   // (drawings seen from above aren't turned around)
    return `<svg class="tk${L.flat ? ' flat' : ''}" viewBox="0 0 100 100" style="${vars}"><use href="#t-${L.draw}"${way}/>${mark}</svg>`;
  }
  const pieceSVG = t => `<svg class="pc" viewBox="0 0 100 100"><use href="#p-${t}"/></svg>`;
  const unitName = u => u.s === 'c' ? R.PIECE[u.t] : R.TANKS[u.k].name;

  // ---------- settings and saving ----------
  let S = Object.assign({ side: 'c', level: 'medium', army: 'tanks', danger: true, seen: false }, store.get('cvt-settings', {}));
  const saveS = () => store.set('cvt-settings', S);
  let st, hist = [], log = [], sel = -1, acts = [], busy = false, lastMove = null, run = 0;
  const human = side => !!tut || S.side === '2p' || S.side === side;
  function save() { if (tut) return; store.set('cvt-game', { side: S.side, level: S.level, st, hist: hist.slice(-80), log: log.slice(0, 60), lastMove, mode: MODE ? [MODE.key, MODE.tag()] : undefined }); }

  let SHOW = null;   // the newer battles (show2.js), set below
  let OWN = null;    // build your own battle (builder.js), set at the end
  let MODE = null;   // what this battle belongs to: the campaign (campaign.js) or the battle of the day (daily.js)
  const MODES = {}, leaveMode = () => { if (MODE) { const m = MODE; MODE = null; m.leave(); } };
  // ---------- the board ----------
  // The board is shown upright, like a chess board: the chess army at the bottom marching up, the enemy at the top.
  // (The rules count squares sideways: column 0 is the chess army's back row. These turn one into the other.)
  const toScreen = i => { const [x, y] = R.xy(i); return { col: y, row: N - 1 - x }; };
  const fromScreen = (col, row) => R.at(N - 1 - row, col);
  const squares = $('squares'), clicks = $('clicks'), units = $('units'), fx = $('fx');
  // gas clouds float above the pieces
  const clouds = document.createElement('div'), cloudEls = [];
  clouds.className = 'clouds'; units.after(clouds);
  for (let row = 0; row < N; row++) for (let col = 0; col < N; col++) {
    const i = fromScreen(col, row);
    const sq = document.createElement('div');
    if ((col + row) % 2) sq.className = 'dk';
    sq.dataset.i = i;
    squares.appendChild(sq);
    const b = document.createElement('button');
    b.dataset.i = i;
    clicks.appendChild(b);
    cloudEls[i] = clouds.appendChild(document.createElement('div'));
  }
  // where a unit's picture goes (a big unit, like the Kaiju, from the top-left of all its squares)
  function screenSpot(u, i) {
    if (!u.big) { const { col, row } = toScreen(i); return { x: col, y: row }; }
    const cells = R.foot(u.at, u.big).map(toScreen);
    return { x: Math.min(...cells.map(c => c.col)) / u.big, y: Math.min(...cells.map(c => c.row)) / u.big };
  }
  const unitEls = new Map();   // unit id → its element
  const elOn = i => { const u = st.cells[i]; return u ? unitEls.get(u.id) : null; };   // the picture of whatever stands on square i
  const CARGO = { swd: '🛸', jet: '✈️', marine: '🪖', railman: '🪖', raptor: '🦖' };   // (what a unit carries)
  function unitHTML(u) {
    if (u.s === 'c' && (u.mech || u.t === 'w')) return SHOW.pieceHTML(u);
    const shield = u.sh ? '<svg class="armor" viewBox="0 0 20 20" role="img" aria-label="Armor"><path d="M10 1l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V4z" fill="#3b8cff" stroke="#fff" stroke-width="1.6"/></svg>' : '';
    if (u.s === 'c') return pieceSVG(u.t) + shield + (u.jam ? '<div class="jam" title="Jammed: it can\'t move this turn">⚡</div>' : '');
    const T = R.TANKS[u.k];
    if (T.agent) return tankSVG('agent', u.as) + '<div class="shades" title="Double agent">🕶️</div>';
    if (T.big) return tankSVG(u.k) + `<div class="hp boss${angry(u) ? ' low' : ''}"><b style="width:${u.hp / T.hp * 100}%"></b></div>` + (u.cd ? `<div class="reload" title="Recharging its breath">⟳${u.cd}</div>` : '');
    const pips = Array.from({ length: T.hp }, (_, k) => `<i${k >= u.hp ? ' class="gone"' : ''}></i>`).join('');
    return tankSVG(u.k) + `<div class="hp${u.hp <= 1 && T.hp > 1 ? ' low' : ''}">${pips}</div>` + (u.cd ? `<div class="reload" title="Reloading">⟳${u.cd}</div>` : '') + (u.cargo ? `<div class="cargo" title="${u.cargo} aboard">${CARGO[T.special.unit] || '🪂'}${u.cargo}</div>` : '');
  }
  function drawUnits() {
    const seen = new Set();
    R.unitsOf(st.cells).forEach(([i, u]) => {
      seen.add(u.id);
      let el = unitEls.get(u.id);
      if (!el) { el = document.createElement('div'); el.className = 'unit ' + (u.s === 'c' ? 'chess' : 'tank' + (R.TANKS[u.k].fly ? ' air' : '') + (u.big ? ' big' : '') + (R.TANKS[u.k].naval ? ' ship' : '') + (R.TANKS[u.k].sub ? ' sub' : '')); units.appendChild(el); unitEls.set(u.id, el); }
      const spot = screenSpot(u, i);
      el.style.setProperty('--x', spot.x); el.style.setProperty('--y', spot.y);
      if (SHOW && NEWS.TEXT[st.army]) SHOW.dress(el, u, i, st);
      const key = u.s === 'c' ? u.t + (u.sh ? 's' : '') + (u.jam ? 'j' : '') + (SHOW ? SHOW.pieceKey(u) : '') : u.k + (u.as || '') + u.hp + '/' + u.cd + '/' + (u.cargo || '');
      el.classList.toggle('jammed', !!u.jam);
      if (el.dataset.key !== key) { el.innerHTML = unitHTML(u); el.dataset.key = key; }
      el.dataset.sq = i;
      el.classList.toggle('vip', !!u.vip);   // (the target in somebody's own battle)
      if (u.big) { el.classList.toggle('charged', !u.cd); el.classList.toggle('angry', angry(u)); }
    });
    for (const [id, el] of unitEls) if (!seen.has(id)) { el.remove(); unitEls.delete(id); }
  }
  // the squares a loaded tank or aircraft can hit right now (empty squares too), for the red danger zones
  const dangerSquares = () => R.danger({ ...st, cells: st.cells.map((u, i) => u && u.s === 't' && jungleHidden(i) ? null : u) });   // (hidden guerrillas don't give themselves away)
  // Chess vs Night Raid: the chess army only sees 2 squares around its own pieces (the raiders see everything).
  // (Only on the page, for the person commanding the chess army: the rules and the computer don't change.)
  function seenSquares() {
    if (!st || !R.ARMIES[st.army || 'tanks'].night || st.over || (!tut && S.side === 't')) return null;
    const seen = new Set();
    st.cells.forEach((u, i) => {
      if (!u || u.s !== 'c') return;
      const [x, y] = R.xy(i);
      for (let tx = x - 2; tx <= x + 2; tx++) for (let ty = y - 2; ty <= y + 2; ty++) if (tx >= 0 && ty >= 0 && tx < N && ty < N) seen.add(R.at(tx, ty));
    });
    return seen;
  }
  let seen = null;
  const dark = i => !!seen && !seen.has(i);
  // Chess vs Guerrillas: a unit in the jungle is hidden from the chess army until one of its pieces is right next to it
  function jungleHidden(i) {
    const v0 = st.cells[i], cloaked = !!v0 && v0.s === 't' && !!R.TANKS[v0.k].cloak;   // (a cloaked alien is hidden anywhere)
    if ((!cloaked && (!st.terrain || st.terrain[i] !== 'jungle')) || st.over || (!tut && S.side === 't')) return false;
    const [x, y] = R.xy(i);
    for (let tx = x - 1; tx <= x + 1; tx++) for (let ty = y - 1; ty <= y + 1; ty++) {
      if (tx < 0 || ty < 0 || tx >= N || ty >= N) continue;
      const v = st.cells[R.at(tx, ty)];
      if (v && v.s === 'c') return false;
    }
    return true;
  }
  const veiled = i => dark(i) || (!!st.cells[i] && st.cells[i].s === 't' && jungleHidden(i));   // an enemy you can't see
  // the ground (mines, barbed wire, trenches). Hidden mines only show for the person commanding the engineers (faded).
  const ground = i => R.ground(st, i);
  const showHidden = () => tut ? !!TUT[tut.i].showMines : S.side === 't';
  let REPLAY = null, MEDALS = null;   // hints and looking back (replay.js), medals (medals.js)
  const calmClass = () => document.documentElement.classList.toggle('calm', calm()); calmClass();   // (extras.css: no hopping and blinking)
  function render() {
    if (REPLAY) REPLAY.fresh();
    const NEW2 = SHOW && SHOW.isNew(st);   // (one of the newer battles)
    drawUnits();
    seen = seenSquares();
    $('board').classList.toggle('night', !!R.ARMIES[st.army || 'tanks'].night);
    for (const [, el] of unitEls) el.classList.toggle('hidden', el.classList.contains('tank') && veiled(+el.dataset.sq));
    const danger = new Set([...((tut ? TUT[tut.i].danger !== false : S.danger) && !st.over ? (!tut && S.side === 't' ? R.chessDanger(st) : dangerSquares()) : [])].filter(i => !dark(i)));
    const glow = new Set(tut && TUT[tut.i].glow && (!tut.ok || TUT[tut.i].wait === 'next') ? TUT[tut.i].glow.map(([x, y]) => P(x, y)) : []);
    // chess pieces that can hit a tank right now (shown to the tank commander)
    const threatened = new Set();
    if (human('t') && st.turn === 't' && !st.over) {
      st.cells.forEach((u, i) => { if (u && u.s === 'c') for (const a of R.actionsFrom({ ...st, turn: 'c' }, i)) if (a.kind === 'attack' || a.kind === 'blast') threatened.add(a.to); });
    }
    [...squares.children].forEach(sq => {
      const i = +sq.dataset.i;
      sq.classList.toggle('danger', danger.has(i));
      sq.classList.toggle('sel', i === sel);
      sq.classList.toggle('from', !!lastMove && lastMove.from === i && i !== sel && !dark(i));
      sq.classList.toggle('to', !!lastMove && lastMove.to === i && i !== sel && !dark(i));
      sq.classList.toggle('fog', dark(i));
      const g = ground(i);
      sq.classList.toggle('g-mine', g === 'smine' || (g === 'mine' && showHidden()));
      sq.classList.toggle('g-hid', g === 'mine' && showHidden());
      sq.classList.toggle('g-wire', g === 'wire');
      sq.classList.toggle('g-trench', g === 'trench');
      sq.classList.toggle('g-rock', g === 'rock');
      sq.classList.toggle('g-water', g === 'water');
      sq.classList.toggle('g-jungle', g === 'jungle');
      sq.classList.toggle('g-tunnel', g === 'tunnel');
      sq.classList.toggle('g-hole', g === 'hole');
      sq.classList.toggle('g-sand', g === 'sand');
      const cl = cloudEls[i];
      cl.classList.toggle('gas', R.isGas(g)); cl.classList.toggle('thin', g === 'gas1');
    });
    if (SHOW) SHOW.paint(st);
    for (const [, el] of unitEls) el.classList.toggle('threat', !!(threatened.has(+el.dataset.sq) || (st.cells[+el.dataset.sq] && st.cells[+el.dataset.sq].big && R.footOf(st.cells[+el.dataset.sq]).some(c => threatened.has(c)))));   // (!! so it's never left undefined, which would flip it)
    [...clicks.children].forEach(b => {
      const i = +b.dataset.i;
      const here = acts.filter(x => (x.to === i && !x.marks) || (x.hits && x.hits.includes(i)) || (x.marks && x.marks.includes(i))), a = here.find(x => x.kind === 'fire') || here[0];
      b.className = (!a ? '' : NEW2 && SHOW.button(a) ? SHOW.button(a) : a.kind === 'castle' ? 'dot castle' : a.kind === 'enpassant' ? (a.to === i || veiled(i) ? 'dot' : 'hit') : a.kind === 'lay' || a.kind === 'drop' || a.kind === 'repair' ? 'dot lay' + (a.kind === 'drop' ? ' drop' : a.kind === 'repair' ? ' fix' : '') : a.kind === 'jam' ? 'hit jam' : a.kind === 'turn' ? 'hit turn' : a.kind === 'move' || veiled(i) ? 'dot' + (a.side === 'c' && ground(i) === 'smine' ? ' boom' : a.side === 'c' && danger.has(i) ? ' risky' : '') : a.kind === 'crush' || a.kind === 'stomp' ? 'crush' : 'hit') + (glow.has(i) ? ' glow' : '');
      const u = veiled(i) ? null : st.cells[i], { col, row } = toScreen(i);
      b.setAttribute('aria-label', `Row ${N - row}, column ${col + 1}${u ? ': ' + (u.s === 'c' ? 'chess ' + unitName(u) : unitName(u) + ', ' + u.hp + ' armor') : ''}${danger.has(i) ? ', in danger' : ''}${a ? ' (' + (a.kind === 'move' ? 'move here' : a.kind === 'castle' ? 'castle here' : a.kind === 'enpassant' && a.to === i ? 'en passant: step here' : NEW2 && a.kind !== 'attack' && SHOW.LABEL[a.kind] ? SHOW.LABEL[a.kind].replace(/^\S+ /, '').toLowerCase() : 'attack') + ')' : ''}`);
    });
    drawArmies();
    drawStatus();
    drawInfo();
    $('undo').disabled = busy || !hist.length || !!tut;
  }
  function drawArmies() {
    const tanks = new Map(st.cells.filter(u => u && u.s === 't').map(u => [u.k, u]));
    const A = R.ARMIES[st.army || 'tanks'];
    if (AT().boss) {
      const T = R.TANKS[A.rows[0]], b = R.unitsOf(st.cells, 't')[0], hp = b ? b[1].hp : 0;
      $('tank-army').innerHTML = `<span class="bossbar${b && angry(b[1]) ? ' low' : ''}" title="${T.name}: ${hp} of ${T.hp} health"><i style="width:${hp / T.hp * 100}%"></i></span><b class="bossnum">${b && angry(b[1]) ? '😡 ' : ''}${hp}/${T.hp}</b>`;
    } else {
      const count = {}; R.unitsOf(st.cells, 't').forEach(([, u]) => { count[u.k] = (count[u.k] || 0) + 1; });
      $('tank-army').innerHTML = A.rows.filter(k => k !== 'agent' || count[k]).map(k => `<span class="${count[k] ? '' : 'lost'}" title="${R.TANKS[k].name}">${tankSVG(k)}${count[k] > 1 ? `<b class="cnt">×${count[k]}</b>` : ''}</span>`).join('');
    }
    const have = {}; st.cells.forEach(u => { if (u && u.s === 'c') have[u.t] = (have[u.t] || 0) + 1; });
    const w = st.army === 'ambush' ? 3 : 0, full = A.men || { k: 1, q: 1, r: 2, b: 2, n: 2, p: 8 - w, w };   // (w: the trucks you guard)
    let html = '';
    for (const t of ['w', 'k', 'q', 'r', 'b', 'n', 'p']) {
      const n = have[t] || 0;
      for (let k = 0; k < Math.max(n, full[t]); k++) html += `<span class="${k < n ? '' : 'lost'}">${t === 'w' ? tankSVG('truck') : pieceSVG(t)}</span>`;
    }
    $('chess-army').innerHTML = html;
    $('top-name').textContent = tut ? AT().army : S.side === 't' ? AT().your : S.side === '2p' ? AT().army : AT().comp;
    $('bottom-name').textContent = tut ? 'Chess army' : S.side === 'c' ? 'Your chess army' : S.side === '2p' ? 'Chess army' : 'Computer chess army';
  }
  // "check": the chess king stands on a square an enemy can hit right now
  function checked() {
    const k = st.cells.findIndex(u => u && u.s === 'c' && u.t === 'k');
    return k >= 0 && dangerSquares().has(k) && !dark(k);
  }
  let allRules = false;
  $('all-rules').onclick = () => { allRules = !allRules; $('all-rules').textContent = allRules ? 'Show only this battle\'s rules' : 'Show the rules of every battle'; drawStatus(); };
  function drawStatus() {
    const el = $('status'), side = st.turn === 'c' ? 'chess army' : AT().many, at = AT();
    $('mode-pill').textContent = at.icon + ' ' + at.title + ' ▾';
    drawLatest();
    $('rules').querySelectorAll('[data-title]').forEach(li => { li.hidden = !allRules && li.dataset.title !== at.title; });   // (just this battle's rules)
    document.title = at.title + ' · Modified Chess';
    document.body.classList.toggle('own-on', st.army === 'own' && !tut && !MODE); document.body.classList.toggle('mode-on', !!MODE && !tut);
    const extra = MODE && !tut ? MODE.status() : ''; $('new').textContent = MODE && !tut ? MODE.label : '＋ New battle'; $('new').classList.toggle('primary', !MODE || !!tut); $('new').style.order = MODE && !tut ? 5 : ''; // in the campaign, Undo and Hint come first
    let txt, sub = '';
    // the slow Kaiju: the chess army moves twice for each of its moves
    const jammed = st.turn === 'c' ? st.cells.map((u, i) => u && u.s === 'c' && (u.jam || R.isGas(ground(i))) ? R.PIECE[u.t].toLowerCase() : null).filter(Boolean) : [];
    const slow = st.turn !== 'c' ? '' : (st.again ? ' ' + (at.again || 'The Kaiju is still catching its breath.') : st.rest ? ' The Kaiju is slow: you get 2 moves in a row.' : '') +
      (jammed.length ? ` ⚡ Can't move this turn (jammed or in gas): ${jammed.join(', ')}.` : '');
    const own = SHOW && SHOW.isNew(st) ? SHOW.status(st) : '';   // (the newer battles have one more thing to say)
    if (tut) { txt = '🎓 Tutorial'; sub = `Lesson ${tut.i + 1} of ${TUT.length}: ${TUT[tut.i].title}`; }
    else if (st.over) {
      txt = st.over.winner === 'draw' ? '🤝 Ceasefire' : st.over.winner === 'c' ? '♟ The chess army wins' : `${at.icon} ${cap(at.the)} ${at.win}`;
      sub = st.over.why;
    } else if (busy && !human(st.turn)) { txt = st.turn === 'c' ? 'The chess army is thinking…' : `${cap(at.the)} ${at.are} thinking…`; }
    else if (human(st.turn) && st.turn === 'c' && checked()) { txt = '⚠️ Check!'; sub = (S.side === '2p' ? 'The chess king' : 'Your king') + ' is on a red square: an enemy can hit him. Move him, or block or take the threat.' + slow + own; }
    else if (S.side === '2p') { txt = st.turn === 'c' ? (st.again ? '♟ Chess army: move again!' : '♟ Chess army\'s turn') : `${at.icon} ${at.turn}`; sub = (st.turn === 'c' ? `Move a chess piece, or move onto ${at.a} to hit it.` + slow : at.pick) + own; }
    else if (human(st.turn)) { txt = st.again ? 'Move again!' : 'Your move'; sub = (st.turn === 'c' ? `Move a chess piece, or move onto ${at.a} to hit it.` + slow : at.pick) + own; }
    else txt = 'The ' + side + '…';
    $('status-text').textContent = txt;
    $('status-sub').textContent = sub + extra;
    el.classList.toggle('thinking', busy && !st.over && !human(st.turn));
    $('level-box').style.display = S.side === '2p' ? 'none' : '';
    const en = ARMY_TEXT[S.army] || ARMY_TEXT.tanks;
    $('enemy-side').textContent = en.icon + ' ' + cap(en.the.replace(/^the /, ''));
    document.querySelectorAll('[data-set]').forEach(g => g.querySelectorAll('button').forEach(b => b.classList.toggle('on', S[g.dataset.set] === b.dataset.v)));
    $('danger').checked = S.danger;
  }
  // ✏️ EDIT: what each kind of ground does (shown when you tap it)
  const GROUND = {
    smine: ['💣 Mine', 'A piece that stops here is blown up, and the mine with it. Moving over it is fine. Enemy units can\'t step here (except the bulldozer, which clears it).'],
    mine: ['💣 Hidden mine', 'The chess army can\'t see this mine until one of its pieces is right next to it. A piece that stops here is blown up.'],
    wire: ['🧷 Barbed wire', 'Chess pieces can\'t cross it. A pawn marching straight into it cuts it, and knights can jump over it. Tanks and the bulldozer crush it.'],
    jungle: ['🌴 Jungle', 'Guerrillas hiding in the jungle are invisible until one of your pieces is right next to them. Your pieces can move through it.'],
    hole: ['🕳️ Bug hole', 'Bugs can dive into one hole and crawl out of any other one. Stand a piece on a hole to block it.'],
    tunnel: ['🕳️ Tunnel entrance', 'A guerrilla standing here can pop out of any other tunnel entrance in one move. Stand a piece on an entrance to block it.'],
    water: ['🌊 Sea', 'Chess pieces can\'t go into the water, but they can hit a ship across it and stay on the shore. A submarine can only be hit from right next to it.'],
    sand: ['🏖️ Beach', 'Sand: anyone can walk here. Marines land here from the landing craft.'],
    rock: ['⛰️ Rocks', 'Chess pieces can\'t climb onto rocks or move through them, and rocks block straight shots. Alpine troops climb right up: you can still hit a unit up there from next to the rock (for 1 less), but your piece stays where it is.'],
    gas2: ['☣️ Gas cloud', 'Pieces in the cloud can\'t move until it clears (in 2 turns), and nobody can walk in, except the gas-proof units. You can still hit a unit inside, but your piece will be stuck in the gas too.'],
    gas1: ['☣️ Gas cloud', 'Pieces in the cloud can\'t move until it clears (next turn), and nobody can walk in, except the gas-proof units. You can still hit a unit inside, but your piece will be stuck in the gas too.'],
    trench: ['🪖 Trench', 'A piece in a trench is safe from guns that shoot straight: only mortars and bombs dropping from above can hit it. Units in a trench take 1 less damage.'],
  };
  let groundSq = -1;   // an empty square with something on the ground, that was tapped
  function drawInfo() {
    const u = sel >= 0 ? st.cells[sel] : null;
    const g = groundSq >= 0 && (!st.cells[groundSq] || veiled(groundSq)) ? ground(groundSq) : '';
    const G2 = (NEWS.GROUND[st.army] || {})[g];
    if (!u && G2) { $('info').innerHTML = `<div class="pic"><div class="gpic">${SHOW.groundPic(st, g)}</div></div><div><h3>${G2[0]}</h3><p>${G2[1]}</p></div>`; return; }
    if (!u && g && GROUND[g] && (g !== 'mine' || showHidden())) {
      $('info').innerHTML = `<div class="pic"><div class="gpic g-${g === 'smine' ? 'mine' : R.isGas(g) ? 'gas' : g}"></div></div><div><h3>${GROUND[g][0]}</h3><p>${GROUND[g][1]}</p></div>`;
      return;
    }
    if (!u) {
      const at = AT(), rows = R.ARMIES[st.army || 'tanks'].rows, pic = rows[Math.min(2, rows.length - 1)];
      $('info').innerHTML = `<div class="pic">${tankSVG(pic)}</div><div><h3>Pick ${st.turn === 'c' ? 'a chess piece' : at.a}</h3><p>${st.turn === 'c'
        ? `Tap one of your pieces to see where it can go. ${at.boss ? 'A red ring means you can hit the Kaiju.' : `Red circles are ${at.many} you can hit.`}`
        : `Tap ${at.a} to see where it can go and what it can hit.`}</p></div>`;
      return;
    }
    const P2 = u.s === 'c' && SHOW && SHOW.isNew(st) ? SHOW.pieceInfo(u, st) : null;
    if (P2) { $('info').innerHTML = `<div class="pic">${P2.pic || pieceSVG(u.t)}</div><div><h3>${P2.title || R.PIECE[u.t]}</h3><p>${P2.text}</p><div class="stats">${(P2.stats || [`💥 ${R.HIT[u.t]} damage`]).map(t => `<span>${t}</span>`).join('')}</div></div>`; return; }
    if (u.s === 'c') {
      $('info').innerHTML = `<div class="pic">${pieceSVG(u.t)}</div><div><h3>${R.PIECE[u.t]}</h3><p>Moves like a chess ${R.PIECE[u.t].toLowerCase()}${u.t === 'p' ? ' (up the board)' : ''}. Hits ${AT().a} for ${R.HIT[u.t]}.${ground(sel) === 'trench' ? ' In a trench: safe from straight shots.' : ''}${u.jam ? ' ⚡ Jammed: it can\'t move this turn.' : ''}${R.isGas(ground(sel)) ? ' ☣️ Stuck in a gas cloud: it can\'t move until it clears.' : ''}</p>
        <div class="stats"><span>💥 ${R.HIT[u.t]} damage</span></div></div>`;
      return;
    }
    const T = R.TANKS[u.k], stats = [];
    if (T.agent) {
      $('info').innerHTML = `<div class="pic">${tankSVG('agent', u.as)}</div><div><h3>Double agent <span class="muted" style="font-weight:400;font-size:13px">a turned ${R.PIECE[u.as].toLowerCase()}</span></h3><p>${T.about}</p><div class="stats"><span>❤️ 1 health</span><span>♟ moves like a ${R.PIECE[u.as].toLowerCase()}</span></div></div>`;
      return;
    }
    if (T.big) {
      stats.push(`❤️ ${u.hp}/${T.hp} health`, '🦶 stomps 1, crushing pawns', '🔥 breath: 4 squares', '🌀 tail swipe');
      stats.push(u.cd ? `⟳ recharging: ${u.cd} turn${u.cd > 1 ? 's' : ''}` : '✅ breath and tail ready');
      stats.push(angry(u) ? '😡 angry: no more resting' : '💤 slow: you move twice');
    } else {
      const own = SHOW && SHOW.isNew(st) ? SHOW.stats(T, u) : { more: [] };
      stats.push(T.foot ? `❤️ ${u.hp}/${T.hp} health` : `🛡️ ${u.hp}/${T.hp} armor`, own.move ? own.move : T.fly ? `✈️ flies ${T.move}, over everything` : T.naval ? `⚓ sails ${T.move}` : T.foot ? `🥾 moves ${T.move}` : `🛞 drives ${T.move}`);
      if (T.spot && T.gun) stats.push(`📻 spots ${T.spot} squares around it`);
      if (T.spot && !T.gun && T.foot) stats.push(`📻 spots ${T.spot} squares around it`);
      if (T.gun && T.gun.spotted) stats.push('🎯 fires at whatever the observers see');
      if (T.gun && T.gun.splash) stats.push('🧨 the blast hits pieces next to the target');
      if (T.special && T.special.kind === 'jam') stats.push('📡 jams a piece 3 squares away');
      if (T.climb) stats.push('🧗 climbs rocks');
      if (T.tunnel || T.hole) stats.push(T.hole ? '🕳️ uses the holes' : '🕳️ uses the tunnels');
      if (T.infect) stats.push('🦠 turns pieces it destroys into grubs');
      stats.push(...own.more);
      if (T.core && !T.part) stats.push('🧠 destroy it and every robot shuts down');
      if (T.cloak) stats.push('👻 invisible until you\'re right next to it');
      if (T.special && T.special.kind === 'repair') stats.push('🔧 repairs a robot next to it');
      if (T.special && T.special.kind === 'turn') stats.push(`🕶️ turns a piece ${T.special.range} squares away`);
      if (T.spot && !T.gun && !T.foot) stats.push(`📡 sees ${T.spot} squares around it`);
      if (T.naval) stats.push(T.sub ? '🌊 underwater: hit it from right next to it' : '🌊 stays at sea');
      if (T.amphib) stats.push('🌊 swims and drives');
      if (T.gasproof) stats.push('😷 walks through gas');
      if (T.gun && T.gun.gas) stats.push('☣️ fires gas clouds');
      if (u.charges !== undefined) stats.push(u.charges ? '🏔️ avalanche ready (from up on a rock)' : '🏔️ avalanche used');
      if (T.special && T.special.kind === 'dive' && T.special.splash) stats.push('💥 the blast hits pieces next to the target');
      if (u.cargo !== undefined) stats.push(`${CARGO[T.special.unit] || '🪂'} ${u.cargo} aboard`);
      if (T.crush) stats.push('⛓ runs over pawns');
      if (T.special && T.special.kind === 'run') stats.push('💣 bombing run');
      if (T.special && T.special.kind === 'dive') stats.push('💥 kamikaze');
      if (T.gun || T.special) stats.push(u.cd ? `⟳ reloading: ${u.cd} turn${u.cd > 1 ? 's' : ''}` : '✅ loaded');
    }
    $('info').innerHTML = `<div class="pic">${tankSVG(u.k)}</div><div><h3>${T.name} <span class="muted" style="font-weight:400;font-size:13px">${T.what}</span></h3><p>${T.about}</p>
      <div class="stats">${stats.map(t => `<span>${t}</span>`).join('')}</div></div>`;
  }
  let actPly = null;   // (the move being played right now)
  const drawLog = () => { $('log').innerHTML = log.filter(l => !l.quiet).slice(0, 30).map(l => `<li class="${l.side}">${l.text}</li>`).join('') || '<li>The battle is about to begin.</li>'; };
  function addLog(text, side, quiet) {   // quiet: a plain move, only shown next to the board
    log.unshift({ text, side, ply: actPly, quiet });
    log = log.slice(0, 60);
    drawLog();
    GS.say(text.replace(/[^\p{L}\p{N}\p{P}\p{Zs}]/gu, '').trim());
    drawLatest();
  }
  // What just happened, right next to the board: everything the enemy did since your last move
  function drawLatest() {
    const mine = S.side === 't' ? 't' : 'c'; let k = hist.length - 1;
    while (k >= 0 && hist[k].st.turn !== mine) k--;   // your last move
    const from = k >= 0 ? hist[k].st.ply : 0, list = log.filter(l => l.side !== mine && Number.isFinite(l.ply) && l.ply >= from).slice(0, 4);
    $('latest').innerHTML = (S.side === '2p' ? log.filter(l => !l.quiet).slice(0, 1) : list).reverse().map(l => `<li>${l.text}</li>`).join('');
  }

  // ---------- effects ----------
  function center(i) { const { col, row } = toScreen(i), s = $('board').clientWidth / N; return { x: (col + .5) * s, y: (row + .5) * s, s }; }
  function fxEl(cls, x, y, w, h) {
    const el = document.createElement('div');
    el.className = cls; el.style.width = w + 'px'; el.style.height = (h || w) + 'px';
    el.style.transform = `translate(${x - w / 2}px, ${y - (h || w) / 2}px)`;
    fx.appendChild(el);
    return el;
  }
  const gone = (el, a) => { a.onfinish = () => el.remove(); return a; };
  // play a one-off CSS animation on a unit (and take the class off afterwards, so its other animations carry on)
  const pulse = (el, cls, ms) => { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); clearTimeout(el['t' + cls]); el['t' + cls] = setTimeout(() => el.classList.remove(cls), ms); };
  function flash(x, y, size) {
    const f = fxEl('flash', x, y, size);
    gone(f, f.animate([{ transform: f.style.transform + ' scale(.3)', opacity: 1 }, { transform: f.style.transform + ' scale(1.3)', opacity: 0 }], { duration: 240, easing: 'ease-out' }));
  }
  function explode(i, big, wood) {
    const { x, y, s } = center(i);
    const bm = fxEl('boom', x, y, s * (big ? 1.7 : 1.2));
    gone(bm, bm.animate([{ transform: bm.style.transform + ' scale(.2)', opacity: 1 }, { transform: bm.style.transform + ' scale(1)', opacity: .9, offset: .45 }, { transform: bm.style.transform + ' scale(1.15)', opacity: 0 }], { duration: big ? 650 : 480, easing: 'ease-out' }));
    if (calm()) return;
    for (let k = 0; k < (big ? 14 : 9); k++) {
      const ang = Math.random() * Math.PI * 2, d = s * (.45 + Math.random() * (big ? .9 : .55));
      const sp = fxEl(wood && k % 2 ? 'splinter' : 'spark', x, y, wood && k % 2 ? 7 : 6, wood && k % 2 ? 4 : 6);
      const t0 = sp.style.transform;
      gone(sp, sp.animate([{ transform: t0, opacity: 1 }, { transform: `translate(${x - 3 + Math.cos(ang) * d}px, ${y - 3 + Math.sin(ang) * d + s * .2}px) rotate(${Math.random() * 720}deg)`, opacity: 0 }], { duration: 420 + Math.random() * 300, easing: 'cubic-bezier(.2,.7,.4,1)' }));
    }
    for (let k = 0; k < (big ? 6 : 3); k++) {
      const ox = (Math.random() - .5) * s * .6, w = s * (.55 + Math.random() * .4);
      const sm = fxEl('smoke', x + ox, y, w), t0 = sm.style.transform;
      gone(sm, sm.animate([{ transform: t0 + ' scale(.4)', opacity: 0 }, { transform: t0 + ' scale(1)', opacity: .9, offset: .25 }, { transform: `translate(${x + ox - w / 2 + (Math.random() - .5) * s * .4}px, ${y - w / 2 - s * (big ? 1.1 : .7)}px) scale(1.7)`, opacity: 0 }], { duration: 1100 + k * 160, delay: 100 + k * 70, easing: 'ease-out', fill: 'backwards' }));
    }
    if (big || !wood) { const b = $('board'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
  }
  function floatText(i, text) {
    const { x, y, s } = center(i);
    const el = fxEl('dmg', x, y - s * .2, 40, 22);
    el.textContent = text;
    el.style.textAlign = 'center';
    const t0 = el.style.transform;
    gone(el, el.animate([{ transform: t0, opacity: 1 }, { transform: t0 + ` translateY(${-s * .6}px)`, opacity: 0 }], { duration: 900, easing: 'ease-out' }));
  }
  function dust(i) {
    if (calm()) return;
    const { x, y, s } = center(i);
    for (let k = 0; k < 3; k++) {
      const d = fxEl('dust', x + (k - 1) * s * .25, y + s * .28, s * .45), t0 = d.style.transform;
      gone(d, d.animate([{ transform: t0 + ' scale(.5)', opacity: .9 }, { transform: t0 + ' translateY(-6px) scale(1.5)', opacity: 0 }], { duration: 650 + k * 80, easing: 'ease-out' }));
    }
  }
  // a shell from a tank's gun (on the left of the drawing, since they face left) to the squares it hits
  async function shoot(from, hits) {
    const a = center(from), b = center(hits[hits.length - 1]), s = a.s;
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
    const mx = a.x + dx / len * s * .46, my = a.y - s * .03 + dy / len * s * .3;
    sound('cannon');
    flash(mx, my, s * .9);
    const sh = fxEl('shell', 0, 0, s * .7, 4), ang = Math.atan2(b.y - my, b.x - mx);
    const at = (x, y) => `translate(${x}px, ${y - 2}px) rotate(${ang}rad) translateX(${-s * .7}px)`;
    const ms = Math.min(300, 90 + len / s * 40);
    gone(sh, sh.animate([{ transform: at(mx, my) }, { transform: at(b.x, b.y) }], { duration: ms, easing: 'linear' }));
    await wait(ms * (hits.length > 1 ? .55 : 1));
    for (const h of hits) { explode(h, false, true); sound('boom'); if (hits.length > 1) await wait(ms * .45); }
  }
  // a Katyusha salvo: rockets arc over the board onto the target
  async function rockets(from, to, straight) {
    const a = center(from), b = center(to), s = a.s;
    for (let k = 0; k < 4; k++) {
      setTimeout(() => {
        sound('rocket');
        const sx = a.x - s * .1, sy = a.y - s * .25, ex = b.x + (Math.random() - .5) * s * .35, ey = b.y + (Math.random() - .5) * s * .35;
        const peak = straight ? (sy + ey) / 2 - s * .15 : Math.min(sy, ey) - s * (1 + Math.random() * .4);
        const r = fxEl('rocket', sx, sy, 10, 4), frames = [];
        for (let f = 0; f <= 12; f++) {
          const t = f / 12, x = (1 - t) * (1 - t) * sx + 2 * (1 - t) * t * ((sx + ex) / 2) + t * t * ex, y = (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * peak + t * t * ey;
          const t2 = Math.min(1, t + .05), x2 = (1 - t2) * (1 - t2) * sx + 2 * (1 - t2) * t2 * ((sx + ex) / 2) + t2 * t2 * ex, y2 = (1 - t2) * (1 - t2) * sy + 2 * (1 - t2) * t2 * peak + t2 * t2 * ey;
          frames.push({ transform: `translate(${x - 5}px, ${y - 2}px) rotate(${Math.atan2(y2 - y, x2 - x)}rad)` });
          if (!calm() && f % 3 === 1) setTimeout(() => { const p = fxEl('smoke', x, y, s * .3), t0 = p.style.transform; gone(p, p.animate([{ transform: t0 + ' scale(.5)', opacity: .7 }, { transform: t0 + ' scale(1.6)', opacity: 0 }], { duration: 700 })); }, t * 520);
        }
        gone(r, r.animate(frames, { duration: 520, easing: 'ease-in' }));
      }, k * 110);
    }
    await wait(520 + 110 * 3);
    explode(to, true, true); sound('boom');
  }
  // ----- the air force -----
  const unitAt = i => [...unitEls.values()].find(e => +e.dataset.sq === i);
  // a bomb falls onto a square and blows up
  async function bombFall(i) {
    const { x, y, s } = center(i);
    const b = fxEl('bomb', x, y - s * .8, 7, 13), t0 = b.style.transform;
    sound('whistle');
    await new Promise(r => { const an = b.animate([{ transform: t0, opacity: 1 }, { transform: t0 + ` translateY(${s * .8}px)`, opacity: 1 }], { duration: calm() ? 40 : 300, easing: 'ease-in' }); an.onfinish = () => { b.remove(); r(); }; });
    explode(i, true, true); sound('boom');
  }
  // the B-17 flies its run, and bombs drop on the pieces below
  async function bombingRun(a) {
    const el = unitAt(a.from), [tx0, ty0] = R.xy(a.to), [fx0, fy0] = R.xy(a.from), dest = toScreen(a.to), tx = dest.col, ty = dest.row;
    const len = Math.max(Math.abs(tx0 - fx0), Math.abs(ty0 - fy0)), ms = 260 * len;
    sound('plane');
    if (el) { el.style.transition = `transform ${ms}ms linear`; el.style.setProperty('--x', tx); el.style.setProperty('--y', ty); el.style.zIndex = 3; }
    for (const h of a.hits) { const [hx, hy] = R.xy(h), d = Math.max(Math.abs(hx - fx0), Math.abs(hy - fy0)); setTimeout(() => bombFall(h), ms * (d - .6) / len); }
    await wait(ms + 380);
    if (el) { el.style.transition = ''; el.style.zIndex = ''; }
  }
  // a drone dives into its target, and both blow up
  async function kamikaze(a) {
    const el = unitAt(a.from), { col: tx, row: ty } = toScreen(a.to);
    sound('whoosh');
    if (el) { el.style.transition = 'transform .32s ease-in'; el.style.setProperty('--x', tx); el.style.setProperty('--y', ty); el.style.zIndex = 3; }
    await wait(320);
    if (el) el.style.visibility = 'hidden';
    explode(a.to, true, true); sound('boom');
    for (const h of (a.hits || []).slice(1)) explode(h, false, true);
    await wait(200);
  }
  // the jammer: radio waves fly to a chess piece, and its radio goes dead
  async function jamFx(a) {
    const A = center(a.from), B = center(a.to), s = A.s;
    sound('jam');
    for (let k = 0; k < 3; k++) setTimeout(() => {
      const w = fxEl('wave', A.x, A.y - s * .3, s * .5), t0 = w.style.transform;
      gone(w, w.animate([{ transform: t0 + ' scale(.4)', opacity: .95 }, { transform: `translate(${B.x - s * .25}px, ${B.y - s * .25}px) scale(1.3)`, opacity: .25 }], { duration: 520, easing: 'ease-in' }));
    }, k * 130);
    await wait(680);
    ping(a.to);
  }
  // a gas shell drops, and the cloud puffs out
  async function gasFx(a) {
    const c = center(a.from);
    flash(c.x - c.s * .3, c.y - c.s * .25, c.s * .7); sound('thump');
    await wait(220);
    const { x, y, s } = center(a.to), b = fxEl('bomb', x, y - s * .8, 7, 13), t0 = b.style.transform;
    sound('whistle');
    await new Promise(r => { b.animate([{ transform: t0 }, { transform: t0 + ` translateY(${s * .8}px)` }], { duration: calm() ? 40 : 280, easing: 'ease-in' }).onfinish = () => { b.remove(); r(); }; });
    sound('hiss');
    for (const i of a.cloud) { const q = center(i), f = fxEl('puff', q.x, q.y, s * 1.2), t1 = f.style.transform; gone(f, f.animate([{ transform: t1 + ' scale(.2)', opacity: .95 }, { transform: t1 + ' scale(1.1)', opacity: 0 }], { duration: 750, easing: 'ease-out' })); }
    await wait(320);
  }
  // an avalanche: snow tumbles down the board onto the pieces below
  async function avalancheFx(a) {
    const A = center(a.from), B = center(a.hits[a.hits.length - 1]), s = A.s;
    sound('rumble'); shakeBoard();
    for (let k = 0; k < 10; k++) setTimeout(() => {
      const r = s * (.22 + Math.random() * .25), ox = (Math.random() - .5) * s * .7;
      const sn = fxEl('snow', A.x + ox, A.y, r), t0 = sn.style.transform;
      gone(sn, sn.animate([{ transform: t0, opacity: 1 }, { transform: `translate(${B.x + ox - r / 2}px, ${B.y + s * .35 - r / 2}px) rotate(420deg)`, opacity: .9 }], { duration: 540, easing: 'ease-in' }));
    }, k * 45);
    await wait(580);
    for (const h of a.hits) explode(h, false, true);
    shakeBoard();
    await wait(220);
  }
  // a torpedo: a dark shape with a white wake, racing through the water
  async function torpedo(from, to) {
    const A = center(from), B = center(to), s = A.s, ang = Math.atan2(B.y - A.y, B.x - A.x), len = Math.hypot(B.x - A.x, B.y - A.y);
    sound('whoosh');
    const t = fxEl('torp', 0, 0, s * .45, 6), at = (x, y) => `translate(${x}px, ${y - 3}px) rotate(${ang}rad) translateX(${-s * .22}px)`;
    const ms = Math.min(700, 160 + len / s * 110);
    gone(t, t.animate([{ transform: at(A.x, A.y + s * .15) }, { transform: at(B.x, B.y) }], { duration: ms, easing: 'linear' }));
    await wait(ms);
    explode(to, true, true); sound('boom');
  }
  // a splash in the water (a marine jumping off a landing craft)
  function splash(i) {
    const { x, y, s } = center(i), r = fxEl('ping', x, y + s * .25, s * .8), t0 = r.style.transform;
    r.style.borderColor = '#e8f4ff';
    gone(r, r.animate([{ transform: t0 + ' scaleY(.4) scale(.3)', opacity: 1 }, { transform: t0 + ' scaleY(.4) scale(1.3)', opacity: 0 }], { duration: 520, easing: 'ease-out' }));
  }
  // a paratrooper floats down under a parachute (or a drone shoots off the launcher truck)
  async function dropFx(a, kind) {
    const B = center(a.to), s = B.s;
    if (kind === 'swd') { const A = center(a.from); flash(A.x, A.y - s * .3, s * .7); sound('rocket'); await wait(250); return; }
    if (kind === 'jet') { const A = center(a.from); flash(A.x, A.y - s * .2, s * .6); sound('plane'); await wait(300); return; }
    if (kind === 'marine') { splash(a.from); sound('whoosh'); await wait(250); splash(a.to); await wait(150); return; }
    sound('whoosh');
    const c = fxEl('chute', B.x, B.y - s * 1.1, s * .9), t0 = c.style.transform;
    await new Promise(r => { c.animate([{ transform: t0, opacity: 0 }, { transform: t0, opacity: 1, offset: .15 }, { transform: t0 + ` translateY(${s * 1.0}px)`, opacity: 1, offset: .9 }, { transform: t0 + ` translateY(${s * 1.05}px)`, opacity: 0 }], { duration: calm() ? 60 : 760, easing: 'ease-out' }).onfinish = () => { c.remove(); r(); }; });
  }
  // the Stuka dips, and its bomb falls on the target
  async function diveBomb(from, to) {
    const el = unitAt(from);
    if (el) el.querySelector('svg').animate([{ transform: 'translateY(0) rotate(0)' }, { transform: 'translateY(12%) rotate(-12deg)' }, { transform: 'translateY(0) rotate(0)' }], { duration: 520, easing: 'ease-in-out' });
    await wait(180);
    await bombFall(to);
  }
  // the fighter's machine guns: a quick burst of tracers
  async function burst(from, to) {
    const a = center(from), b = center(to), s = a.s;
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, ang = Math.atan2(dy, dx);
    const mx = a.x + dx / len * s * .46, my = a.y + dy / len * s * .3;
    sound('mg');
    for (let k = 0; k < 4; k++) {
      setTimeout(() => {
        const sh = fxEl('shell', 0, 0, s * .35, 3), at = (x, y) => `translate(${x}px, ${y - 1.5 + (k % 2 ? 2 : -2)}px) rotate(${ang}rad) translateX(${-s * .35}px)`;
        gone(sh, sh.animate([{ transform: at(mx, my) }, { transform: at(b.x, b.y) }], { duration: 150, easing: 'linear' }));
        flash(mx, my, s * .45);
      }, k * 70);
    }
    await wait(4 * 70 + 150);
    explode(to, false, true); sound('boom');
  }
  // a chess piece charges at a tank and comes back (unless the tank is destroyed)
  async function charge(from, to, kills) {
    const el = [...unitEls.values()].find(e => +e.dataset.sq === from);
    const a = center(from), b = center(to), dx = (b.x - a.x) * .6, dy = (b.y - a.y) * .6;
    sound('whoosh');
    if (el) {
      const base = getComputedStyle(el).transform;
      el.style.zIndex = 3;
      await new Promise(r => { const an = el.animate([{ transform: base }, { transform: `${base} translate(${dx / el.clientWidth * 100}%, ${dy / el.clientHeight * 100}%)` }], { duration: 170, easing: 'ease-in' }); an.onfinish = r; });
      el.style.zIndex = '';
    }
    sound(kills ? 'boom' : 'clank');
    if (kills) explode(to, true, false);
    else { pulse(elOn(to), 'hurt', 400); explodeSmall(to); }
    if (el && !kills) el.animate([{ transform: `${getComputedStyle(el).transform} translate(${dx / el.clientWidth * 100}%, ${dy / el.clientHeight * 100}%)` }, { transform: getComputedStyle(el).transform }], { duration: 200, easing: 'ease-out' });
  }
  // ---------- soldiers ----------
  // a single rifle shot: a thin, quick streak of light
  async function snipe(from, to) {
    const a = center(from), b = center(to), s = a.s, ang = Math.atan2(b.y - a.y, b.x - a.x), len = Math.hypot(b.x - a.x, b.y - a.y);
    sound('crack');
    flash(a.x + Math.cos(ang) * s * .42, a.y - s * .08 + Math.sin(ang) * s * .42, s * .5);
    const t = document.createElement('div');
    t.className = 'tracer'; t.style.width = len + 'px';
    t.style.transform = `translate(${a.x}px, ${a.y - s * .08}px) rotate(${ang}rad)`;
    fx.appendChild(t);
    gone(t, t.animate([{ opacity: 0 }, { opacity: 1, offset: .2 }, { opacity: 0 }], { duration: 300 }));
    await wait(100);
    explode(to, false, true);
  }
  // a laser (red) or alien ray (green): a bright beam to the last piece it hits
  async function laser(from, hits, kind) {
    const a = center(from), b = center(hits[hits.length - 1]), s = a.s, ang = Math.atan2(b.y - a.y, b.x - a.x);
    const x0 = a.x + Math.cos(ang) * s * .35, y0 = a.y - s * .1 + Math.sin(ang) * s * .35, len = Math.hypot(b.x - x0, b.y - y0) + s * .1, h = s * (kind === 'beamup' ? .5 : .16);
    sound(kind === 'laser' ? 'zap' : 'ray');
    const f = document.createElement('div');
    f.className = 'beam ' + (kind === 'laser' ? 'laser' : 'ray'); f.style.width = len + 'px'; f.style.height = h + 'px';
    f.style.transform = `translate(${x0}px, ${y0 - h / 2}px) rotate(${ang}rad)`;
    fx.appendChild(f);
    gone(f, f.animate([{ clipPath: 'inset(0 100% 0 0)', opacity: 1 }, { clipPath: 'inset(0 0 0 0)', opacity: 1, offset: .3 }, { clipPath: 'inset(0 0 0 0)', opacity: .9, offset: .7 }, { opacity: 0 }], { duration: kind === 'beamup' ? 800 : 480, easing: 'ease-out' }));
    await wait(kind === 'beamup' ? 420 : 200);
    if (kind === 'beamup') { for (const h2 of hits) { puff(h2, 'rgba(160,255,190,.85)'); ping(h2); } sound('whoosh'); }
    else for (const h2 of hits) explode(h2, false, true);
    await wait(160);
  }
  // acid: a green, sizzling streak
  async function acid(from, to) {
    const a = center(from), b = center(to), s = a.s, ang = Math.atan2(b.y - a.y, b.x - a.x), len = Math.hypot(b.x - a.x, b.y - a.y);
    sound('hiss');
    const t = document.createElement('div');
    t.className = 'tracer acid'; t.style.width = len + 'px';
    t.style.transform = `translate(${a.x}px, ${a.y - s * .05}px) rotate(${ang}rad)`;
    fx.appendChild(t);
    gone(t, t.animate([{ clipPath: 'inset(0 100% 0 0)', opacity: 1 }, { clipPath: 'inset(0 0 0 0)', opacity: 1, offset: .5 }, { opacity: 0 }], { duration: 420 }));
    await wait(220);
    explode(to, false, true);
  }
  // a green puff where a piece turns into something else (a grub, a double agent)
  function puff(i, color) {
    const { x, y, s } = center(i), f = fxEl('puff', x, y, s * 1.2), t0 = f.style.transform;
    if (color) f.style.background = `radial-gradient(circle, ${color}, rgba(0,0,0,0) 70%)`;
    gone(f, f.animate([{ transform: t0 + ' scale(.2)', opacity: .95 }, { transform: t0 + ' scale(1.1)', opacity: 0 }], { duration: 700, easing: 'ease-out' }));
  }
  // a radio call: rings around the forward observer that spotted the target
  function ping(i) {
    const { x, y, s } = center(i), r = fxEl('ping', x, y - s * .25, s * .9), t0 = r.style.transform;
    gone(r, r.animate([{ transform: t0 + ' scale(.3)', opacity: 1 }, { transform: t0 + ' scale(1.5)', opacity: 0 }], { duration: 560, easing: 'ease-out' }));
  }
  // a howitzer or mortar: (the observer radios the target in,) the gun fires, and the shell drops out of the sky
  async function artillery(a, u) {
    const T = R.TANKS[u.k];
    if (T.gun.spotted) {
      const [tx, ty] = R.xy(a.to);
      const fo = R.unitsOf(st.cells, 't').find(([i, v]) => { const sp = R.TANKS[v.k].spot, [x, y] = R.xy(i); return sp && Math.max(Math.abs(x - tx), Math.abs(y - ty)) <= sp; });
      if (fo) { ping(fo[0]); setTimeout(() => ping(fo[0]), 180); sound('radio'); await wait(420); }
    }
    const c = center(a.from);
    if (T.fx === 'missile') { await rockets(a.from, a.to, false); return; }   // a guided missile
    flash(c.x - c.s * .3, c.y - c.s * .25, c.s * .8); sound(T.gun.spotted ? 'cannon' : 'thump');
    await wait(240);
    await bombFall(a.to);
  }
  // a jet of fire along the line
  async function flame(from, hits) {
    const a = center(from), b = center(hits[hits.length - 1]), s = a.s, ang = Math.atan2(b.y - a.y, b.x - a.x);
    const x0 = a.x + Math.cos(ang) * s * .4, y0 = a.y - s * .05 + Math.sin(ang) * s * .4, len = Math.hypot(b.x - x0, b.y - y0) + s * .25, h = s * .38;
    sound('flame');
    const f = document.createElement('div');
    f.className = 'beam fire'; f.style.width = len + 'px'; f.style.height = h + 'px';
    f.style.transform = `translate(${x0}px, ${y0 - h / 2}px) rotate(${ang}rad)`;
    fx.appendChild(f);
    gone(f, f.animate([{ clipPath: 'inset(0 100% 0 0)', opacity: 1 }, { clipPath: 'inset(0 0 0 0)', opacity: 1, offset: .4 }, { clipPath: 'inset(0 0 0 0)', opacity: 0 }], { duration: 640, easing: 'ease-out' }));
    await wait(260);
    for (const h2 of hits) explode(h2, false, true);
    await wait(200);
  }
  // a quick lunge at the target and back (the breacher planting its charge, the dog)
  async function lunge(from, to, hit) {
    const el = unitAt(from), a = center(from), b = center(to);
    if (!el) { await hit(); return; }
    const base = getComputedStyle(el).transform, d = `translate(${(b.x - a.x) * .55 / el.clientWidth * 100}%, ${(b.y - a.y) * .55 / el.clientHeight * 100}%)`;
    el.style.zIndex = 3;
    await new Promise(r => { el.animate([{ transform: base }, { transform: `${base} ${d}` }], { duration: 170, easing: 'ease-in' }).onfinish = r; });
    await hit();
    await new Promise(r => { el.animate([{ transform: `${base} ${d}` }, { transform: base }], { duration: 220, easing: 'ease-out' }).onfinish = r; });
    el.style.zIndex = '';
  }

  // ---------- the Kaiju ----------
  function shakeBoard() { const b = $('board'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
  function bigCenter(anchor, big) {
    const cs = R.foot(anchor, big).map(center);
    return { x: cs.reduce((t, c) => t + c.x, 0) / cs.length, y: cs.reduce((t, c) => t + c.y, 0) / cs.length, s: cs[0].s };
  }
  // stomp: the ground shakes where it lands, and the pawns under its feet are crushed (after it has stepped)
  function stompLanding(a, ev) {
    shakeBoard(); sound('stomp');
    for (const m of a.marks) dust(m);
    for (const d of ev.destroyed) explode(d.sq, false, true);
    if (ev.destroyed.length) setTimeout(() => sound('crunch'), 60);
  }
  // atomic breath: a glowing beam from the side of the Kaiju to the piece it hits
  async function breathFx(a) {
    const [sx, sy] = a.ray, first = center(R.at(sx, sy)), end = center(a.to), s = first.s;
    const [dx, dy] = [a.ray[2], a.ray[3]];   // (in the rules' squares; on screen a column is y, and up is +x)
    const x0 = first.x - dy * s * .5, y0 = first.y + dx * s * .5;
    const len = Math.hypot(end.x - x0, end.y - y0) + s * .2, ang = Math.atan2(end.y - y0, end.x - x0), h = s * .34;
    pulse(unitAt(a.from), 'roar', 650);
    sound('roar');
    await wait(260);
    const beam = document.createElement('div');
    beam.className = 'beam'; beam.style.width = len + 'px'; beam.style.height = h + 'px';
    beam.style.transform = `translate(${x0}px, ${y0 - h / 2}px) rotate(${ang}rad)`;
    fx.appendChild(beam);
    sound('breath');
    gone(beam, beam.animate([{ clipPath: 'inset(0 100% 0 0)', opacity: 1 }, { clipPath: 'inset(0 0 0 0)', opacity: 1, offset: .35 }, { clipPath: 'inset(0 0 0 0)', opacity: 1, offset: .75 }, { clipPath: 'inset(0 0 0 0)', opacity: 0 }], { duration: 760, easing: 'ease-out' }));
    flash(x0, y0, s * .9);
    await wait(280);
    explode(a.to, true, true); sound('boom');
    await wait(360);
  }
  // tail swipe: a shock ring around the Kaiju, and every piece next to it is hit
  async function swipeFx(a) {
    const u = st.cells[a.from], c = bigCenter(u.at, u.big);
    pulse(unitAt(a.from), 'swipe', 550);
    sound('swipe');
    await wait(180);
    const r = fxEl('ring', c.x, c.y, c.s * 2.4), t0 = r.style.transform;
    gone(r, r.animate([{ transform: t0 + ' scale(.55)', opacity: .95 }, { transform: t0 + ' scale(1.6)', opacity: 0 }], { duration: 480, easing: 'ease-out' }));
    shakeBoard();
    await wait(140);
    for (const h of a.hits) explode(h, false, true);
    sound('crunch');
    await wait(380);
  }
  // the Kaiju falls: explosions all over it
  function kaijuFalls(sq, unit) {
    sound('roar');
    R.foot(unit.at, unit.big).forEach((c, k) => setTimeout(() => { explode(c, true, false); sound('boom'); }, 120 + k * 150));
  }
  function explodeSmall(i) {
    const { x, y, s } = center(i);
    for (let k = 0; k < 7; k++) {
      const ang = Math.random() * Math.PI * 2, d = s * (.3 + Math.random() * .3);
      const sp = fxEl('spark', x, y, 5), t0 = sp.style.transform;
      gone(sp, sp.animate([{ transform: t0, opacity: 1 }, { transform: `translate(${x + Math.cos(ang) * d}px, ${y + Math.sin(ang) * d}px)`, opacity: 0 }], { duration: 380 + Math.random() * 200, easing: 'ease-out' }));
    }
  }

  // ---------- sounds ----------
  let ac = null;
  function sound(kind) {
    if (GS.muted) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      const now = ac.currentTime;
      const tone = (f, t0, dur, vol, type = 'triangle', slide) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = type; o.frequency.setValueAtTime(f, now + t0);
        if (slide) o.frequency.exponentialRampToValueAtTime(slide, now + t0 + dur);
        g.gain.setValueAtTime(0.0001, now + t0); g.gain.exponentialRampToValueAtTime(vol, now + t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, now + t0 + dur);
        o.connect(g).connect(ac.destination); o.start(now + t0); o.stop(now + t0 + dur + 0.02);
      };
      const noise = (len, cut, vol, fall, type = 'lowpass', sweep) => {
        const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * len), ac.sampleRate), d = buf.getChannelData(0);
        for (let k = 0; k < d.length; k++) d[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / d.length, fall);
        const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
        src.buffer = buf; f.type = type; f.frequency.setValueAtTime(cut, now); if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, now + len); g.gain.value = vol;
        src.connect(f).connect(g).connect(ac.destination); src.start();
      };
      if (kind === 'move') { tone(520, 0, 0.06, 0.18); tone(330, 0.03, 0.07, 0.14); }   // a wooden clack
      if (kind === 'tank') { tone(70, 0, 0.35, 0.25, 'sawtooth', 55); noise(0.35, 300, 0.25, 1); }
      if (kind === 'cannon') { noise(0.35, 1800, 0.45, 3.5); tone(90, 0, 0.22, 0.5, 'sine', 45); }
      if (kind === 'boom') { noise(0.9, 900, 0.55, 2.2); tone(55, 0, 0.5, 0.5, 'sine', 30); }
      if (kind === 'rocket') noise(0.45, 600, 0.25, 0.6, 'bandpass', 2400);
      if (kind === 'clank') { tone(880, 0, 0.12, 0.18, 'square', 620); tone(1320, 0.01, 0.1, 0.1, 'square'); }
      if (kind === 'plane') { tone(95, 0, 0.6, 0.18, 'sawtooth', 120); tone(190, 0.05, 0.5, 0.06, 'square', 230); }
      if (kind === 'mg') for (let k = 0; k < 4; k++) { const t0 = k * 0.07; tone(160, t0, 0.04, 0.3, 'square', 60); }
      if (kind === 'whistle') tone(1400, 0, 0.3, 0.07, 'sine', 380);
      if (kind === 'whoosh') noise(0.18, 900, 0.18, 1.2, 'bandpass', 2600);
      if (kind === 'crunch') { noise(0.3, 1400, 0.45, 2); tone(140, 0, 0.18, 0.3, 'square', 60); }
      if (kind === 'zap') { tone(1400, 0, 0.18, 0.08, 'square', 300); tone(900, 0.02, 0.16, 0.06, 'sawtooth', 200); }
      if (kind === 'ray') { tone(300, 0, 0.5, 0.07, 'sine', 1200); tone(310, 0, 0.5, 0.05, 'triangle', 1250); }
      if (kind === 'hiss') noise(0.9, 2600, 0.16, 0.6, 'highpass');
      if (kind === 'rumble') { noise(1.1, 220, 0.6, 1.1); tone(45, 0, 1, 0.4, 'sine', 28); }
      if (kind === 'jam') { tone(180, 0, 0.5, 0.05, 'square', 900); noise(0.5, 1500, 0.12, 0.8, 'bandpass', 400); }
      if (kind === 'clink') { tone(1500, 0, 0.05, 0.08, 'square', 900); tone(700, 0.06, 0.08, 0.1, 'triangle'); }
      if (kind === 'snip') { noise(0.05, 4000, 0.3, 2, 'highpass'); tone(2400, 0, 0.04, 0.08, 'square'); }
      if (kind === 'flame') { noise(0.6, 300, 0.4, 0.6, 'bandpass', 1400); noise(0.4, 1200, 0.15, 1, 'highpass'); }
      if (kind === 'crack') { noise(0.14, 2600, 0.5, 4, 'highpass'); tone(820, 0, 0.05, 0.12, 'square', 260); }
      if (kind === 'thump') { tone(130, 0, 0.2, 0.45, 'sine', 55); noise(0.16, 600, 0.3, 3); }
      if (kind === 'radio') { tone(1250, 0, 0.06, 0.07, 'square'); tone(930, 0.09, 0.06, 0.07, 'square'); noise(0.25, 1800, 0.05, 1, 'bandpass', 2600); }
      if (kind === 'bark') { tone(430, 0, 0.09, 0.22, 'sawtooth', 300); tone(390, 0.15, 0.1, 0.2, 'sawtooth', 260); }
      if (kind === 'step') { noise(0.08, 700, 0.18, 2); noise(0.08, 700, 0.14, 2); }
      if (kind === 'stomp') { tone(52, 0, 0.55, 0.6, 'sine', 30); noise(0.5, 260, 0.5, 2.2); }
      if (kind === 'roar') { tone(120, 0, 0.9, 0.2, 'sawtooth', 70); tone(178, 0.04, 0.8, 0.12, 'sawtooth', 95); noise(0.9, 900, 0.22, 1.1, 'bandpass', 320); }
      if (kind === 'breath') { noise(0.75, 500, 0.35, 0.7, 'bandpass', 3200); tone(260, 0, 0.6, 0.08, 'sawtooth', 700); }
      if (kind === 'swipe') noise(0.32, 400, 0.45, 1, 'bandpass', 1900);
      if (SHOW && SHOW.sounds[kind]) SHOW.sounds[kind](tone, noise);   // (the newer battles bring their own)
      if (kind === 'win') [523, 659, 784, 1047, 1319].forEach((f, k) => tone(f, k * 0.09, 0.18, 0.16, 'sine'));
      if (kind === 'lose') [392, 330, 262, 196].forEach((f, k) => tone(f, k * 0.13, 0.2, 0.18));
    } catch (e) {}
  }

  // what the newer battles show on the board (show2.js), with everything it may use from here
  SHOW = window.CVT_SHOW && window.CVT_NEW ? window.CVT_SHOW({ center, fxEl, gone, pulse, explode, explodeSmall, floatText, dust, shoot, charge, lunge, ping, shakeBoard, sound, wait, calm, elOn, unitEls, tankSVG, pieceSVG, get S() { return S; } }) : null;

  // ---------- playing ----------
  const theName = n => /\d$/.test(n) ? n : 'The ' + n;   // ("The Kaiju", but just "Operator 2")
  function describe(a, u, ev) {
    const you = side => S.side === side ? 'your ' : S.side === '2p' ? 'the ' : 'the ';
    const victims = ev.destroyed.map(d => d.unit);
    if (a.side === 'c') {
      if (a.kind !== 'attack') return null;
      const T = R.TANKS[(victims[0] || ev.damaged[0].unit).k];
      if (T.big) {
        if (victims.length) return `🏆 ${R.PIECE[u.t]} brought down ${you('t')}Kaiju!`;
        return `🔨 ${R.PIECE[u.t]} hit ${you('t')}Kaiju for ${R.HIT[u.t]} (${ev.damaged[0].unit.hp} health left)`;
      }
      if (T.agent) return `🎯 ${R.PIECE[u.t]} caught ${you('t')}double agent ${R.PIECE[(victims[0] || {}).as] ? R.PIECE[victims[0].as].toLowerCase() : ''}!`;
      if (victims.length) return `💥 ${R.PIECE[u.t]} ${T.fly ? 'shot down' : 'destroyed'} ${/\d$/.test(T.name) && you('t') === 'the ' ? '' : you('t')}${T.name}!`;
      return `🔨 ${R.PIECE[u.t]} hit ${you('t')}${T.name} for ${ev.damaged[0].dmg}${ev.damaged[0].dmg < R.HIT[u.t] && !NEWS.TEXT[st.army] ? ' (it\'s in a trench)' : ''} (${ev.damaged[0].unit.hp} ${T.foot ? 'health' : 'armor'} left)`;
    }
    const T = R.TANKS[u.k];
    if (a.kind === 'crush') return `⛓ ${T.name} ran over ${you('c')}pawn`;
    const names = victims.map(v => you('c') + R.PIECE[v.t].toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' and $1');
    if (a.kind === 'capture') return `🕶️ The double agent ${R.PIECE[u.as].toLowerCase()} captured ${names}!`;
    if (T.big) return a.kind === 'stomp' ? `🦶 The Kaiju stomped on ${names}!` : a.kind === 'breath' ? `🔥 Atomic breath burned ${names}!` : a.kind === 'swipe' ? `🌀 Tail swipe! It hit ${names}` : null;
    if (a.kind === 'fire' && T.verb) return `${T.infect || u.k === 'grub' ? '🦠' : { laser: '🔴', ray: '🟢', beamup: '🛸', drop: '💥', snipe: '🎯', burst: '🔫', blast: '🧨', bite: '🐕', acid: '🧪', torpedo: '🌊', missile: '🚀', hrockets: '🚀', flame: '🔥' }[T.fx] || '💥'} ${T.name} ${T.verb} ${names}${victims.length > 1 ? '!' : ''}`;
    if (a.kind === 'avalanche') return `🏔️ Avalanche! The snow swept away ${names}!`;
    if (a.kind === 'run') return `💣 ${T.name} bombing run hit ${names}!`;
    if (a.kind === 'dive') return `💥 ${T.name} dived into ${names}. ${victims.length > 1 ? 'Boom!' : 'Both are gone!'}`;
    if (a.kind === 'fire' && T.fly) return `${{ fighter: '🔫', heli: '🚀', stuka: '💣', gunship: '💥' }[u.k] || '💥'} ${T.name} ${{ stuka: 'bombed', heli: 'rockets hit' }[u.k] || 'shot'} ${names}`;
    if (a.kind === 'fire') return `${u.k === 'kat' ? '🚀' : '💥'} ${T.name} ${u.k === 'kat' ? 'rockets hit' : 'shot'} ${victims.map(v => you('c') + R.PIECE[v.t].toLowerCase()).join(' and ')}${victims.length > 1 ? ' with one shell!' : ''}`;
    return null;
  }
  async function perform(a) {
    const before = st, u = before.cells[a.from], my = ++run;
    busy = true; sel = -1; acts = []; closeChoice();
    hist.push({ st: before, log: log.slice(), lastMove }); actPly = before.ply;
    const { st: next, ev } = R.apply(before, a);
    render();
    const NEW2 = SHOW && SHOW.isNew(before), ctx = { a, u, ev, before, next, alive: () => my === run, show: s => { if (my === run) { st = s; render(); } } };
    const own = NEW2 ? SHOW.play(ctx) : null;   // (a newer battle's special action shows itself)
    // the animation first, then the new position
    if (own) await own;
    else if (a.side === 'c') {
      if (a.kind === 'attack') {
        const big = before.cells[a.to].big;
        await charge(a.from, a.to, ev.destroyed.length > 0 && !big);
        if (big && ev.destroyed.length) { kaijuFalls(a.to, ev.destroyed[0].unit); await wait(900); }
        else if (!ev.destroyed.length) floatText(a.to, '−' + ev.damaged[0].dmg); else await wait(160);
        if (ev.rage) { pulse(elOn(a.to), 'roar', 650); sound('roar'); shakeBoard(); await wait(500); }
      } else if (a.kind === 'enpassant') {   // the pawn lunges at the unit that went past it
        await charge(a.from, a.hits[0], ev.destroyed.length > 0);
        if (!ev.destroyed.length) floatText(a.hits[0], '−' + ev.damaged[0].dmg); else await wait(160);
      } else if (a.kind === 'castle') { sound('move'); setTimeout(() => sound('move'), 140); }
      else sound('move');
    } else if (u.big) {
      if (a.kind === 'breath') await breathFx(a);
      else if (a.kind === 'swipe') await swipeFx(a);
      else sound('tank');   // (it lands, and stomps, once it has moved: see below)
    } else if (a.kind === 'fire' && R.TANKS[u.k].fx) {   // soldiers and their guns
      const F = R.TANKS[u.k].fx;
      if (F === 'drop' || F === 'missile') await artillery(a, u);
      else if (F === 'hrockets') await rockets(a.from, a.to, true);
      else if (F === 'snipe') await snipe(a.from, a.to);
      else if (F === 'burst') { await burst(a.from, a.hits[a.hits.length - 1]); for (const h of a.hits.slice(0, -1)) explode(h, false, true); }
      else if (F === 'blast') await lunge(a.from, a.to, async () => { sound('boom'); a.hits.forEach((h, k) => explode(h, k === 0, true)); shakeBoard(); await wait(120); });
      else if (F === 'bite') await lunge(a.from, a.to, async () => { sound('bark'); explode(a.to, false, true); await wait(80); });
      else if (F === 'flame') await flame(a.from, a.hits);
      else if (F === 'torpedo') await torpedo(a.from, a.to);
      else if (F === 'acid') await acid(a.from, a.to);
      else if (F === 'laser' || F === 'ray' || F === 'beamup') await laser(a.from, a.hits, F);
      else if (R.TANKS[u.k].gun.splash) { await shoot(a.from, [a.hits[0]]); a.hits.slice(1).forEach(h => explode(h, false, true)); shakeBoard(); }
      else await shoot(a.from, a.hits);
    } else if (a.kind === 'turn') { ping(a.from); sound('radio'); await wait(260); ping(a.to); await wait(240); }
    else if (a.kind === 'repair') { await lunge(a.from, a.to, async () => { sound('clink'); const q = center(a.to), r = fxEl('ping', q.x, q.y, q.s * .8); r.style.borderColor = '#ffd23f'; gone(r, r.animate([{ transform: r.style.transform + ' scale(.3)', opacity: 1 }, { transform: r.style.transform + ' scale(1.3)', opacity: 0 }], { duration: 500 })); await wait(150); }); }
    else if (a.kind === 'capture') sound('move');
    else if (a.kind === 'jam') await jamFx(a);
    else if (a.kind === 'gas') await gasFx(a);
    else if (a.kind === 'avalanche') await avalancheFx(a);
    else if (a.kind === 'drop') await dropFx(a, R.TANKS[u.k].special.unit);
    else if (a.kind === 'pass') await wait(300);
    else if (a.kind === 'lay') {   // an engineer kneels and buries a mine
      await lunge(a.from, a.to, async () => { sound('clink'); await wait(120); });
    } else if (a.kind === 'fire') {
      if (u.k === 'kat' || u.k === 'heli') await rockets(a.from, a.to, u.k === 'heli');
      else if (u.k === 'stuka') await diveBomb(a.from, a.to);
      else if (u.k === 'fighter') await burst(a.from, a.to);
      else await shoot(a.from, a.hits);
    } else if (a.kind === 'run') await bombingRun(a);
    else if (a.kind === 'dive') await kamikaze(a);
    else if (a.kind === 'crush') { sound('tank'); dust(a.from); }
    else if (R.TANKS[u.k].fly) sound('plane');
    else if (R.TANKS[u.k].foot) sound(u.k === 'k9' ? 'bark' : 'step');
    else { sound('tank'); dust(a.from); }
    if (my !== run) return;
    if (NEW2) { await SHOW.after(ctx); if (my !== run) return; }   // (what happens by itself: the train rolls, the laser fires…)
    st = next; lastMove = { from: a.from, to: a.to };
    if (a.kind === 'crush' || a.kind === 'capture') { setTimeout(() => { explode(a.to, false, true); sound('crunch'); }, 260); }
    if (ev.turned) { puff(a.to, 'rgba(60,40,30,.8)'); addLog(`🕶️ ${R.TANKS[u.k].name} turned ${S.side === 'c' ? 'your' : 'the'} ${R.PIECE[ev.turned.unit.t].toLowerCase()} into a double agent!`, 't'); }
    if (ev.infected) setTimeout(() => { ev.infected.forEach(i => puff(i)); sound('hiss'); }, 250);
    if (ev.repaired) addLog(`🔧 ${R.TANKS[u.k].name} fixed ${R.TANKS[before.cells[a.to].k].name} (+1)`, 't');
    if (ev.infected) addLog(`🦠 The bite infected it: it's a grub now!`, 't');
    if (u.big && (a.kind === 'stomp' || a.kind === 'move')) setTimeout(() => stompLanding(a, ev), 380);
    if (ev.mine) setTimeout(() => { explode(ev.mine.sq, true, false); sound('boom'); }, 200);
    if (a.tunnel) { const el = unitEls.get(u.id); if (el) { el.style.opacity = 0; setTimeout(() => { el.style.opacity = ''; dust(a.to); }, 450); } dust(a.from); sound('whoosh'); addLog(`🕳️ ${R.TANKS[u.k].name} went into a tunnel and popped out somewhere else!`, 't'); }
    if (ev.cut) sound('snip');
    if (ev.cleared === 'mine') setTimeout(() => { explodeSmall(a.to); sound('boom'); }, 300);
    if (ev.spotted) setTimeout(() => { ev.spotted.forEach(ping); sound('radio'); }, 250);
    const news = NEW2 ? SHOW.tell(ctx) : [], text = news.own || (ev.blocked && !ev.destroyed.length) ? null : describe(a, u, ev);
    if (ev.blocked) { addLog('🛡 The armor held! It\'s gone now, but your piece is fine.', 'c'); sound('clink'); }
    if (text) addLog(text, a.side);
    else if (!tut && S.side !== '2p' && a.side !== S.side && a.kind === 'move' && !a.tunnel) {   // a plain enemy move: say who moved (if you can see it)
      const hid = a.side === 't' && veiled(a.to);
      addLog(hid ? '👀 An enemy moved somewhere you can\'t see' : `➡️ ${a.side === 't' ? theName(R.TANKS[u.k].name) : 'The ' + R.PIECE[u.t].toLowerCase()} moved`, a.side, true);
    }
    for (const [t, side] of news) addLog(t, side);
    if (ev.rage) { addLog('😡 The Kaiju is angry! It stops resting: one move each from now on.', 't'); GS.toast('😡 The Kaiju is angry! No more double moves.'); }
    if (ev.promoted) { const nm = R.PIECE[ev.promoted].toLowerCase(); addLog(`👑 A pawn reached the far side and became a ${nm}!`, 'c'); if (S.side !== 't') GS.toast(`👑 Your pawn became a ${nm}!`); }
    if (ev.castled) addLog(`🏰 Castled! The king tucked in behind the rook.`, 'c');
    if (ev.enpassant) { const T = R.TANKS[(ev.destroyed[0] || ev.damaged[0]).unit.k]; addLog(`♟ En passant! The pawn caught the ${T.name} as it went past${ev.destroyed.length ? ' and destroyed it!' : ` (${ev.damaged[0].unit.hp} left)`}`, 'c'); }
    const yours = S.side === 'c' ? 'your ' : 'the ';
    if (ev.mine) addLog(`💥 ${cap(yours)}${R.PIECE[ev.mine.unit.t].toLowerCase()} stepped on ${ev.mine.hidden ? 'a hidden' : 'a'} mine!`, 't');
    if (ev.spotted) addLog(`🔍 ${cap(yours)}${R.PIECE[u.t] ? R.PIECE[u.t].toLowerCase() : 'army'} spotted ${ev.spotted.length > 1 ? ev.spotted.length + ' mines' : 'a mine'}!`, 'c');
    if (ev.cut) addLog(`✂️ ${cap(yours)}pawn cut through the barbed wire`, 'c');
    if (ev.cleared) addLog(ev.cleared === 'mine' ? `🚜 The ${R.TANKS[u.k].name.toLowerCase()} cleared a mine` : `🧷 The ${R.TANKS[u.k].name.toLowerCase()} crushed the barbed wire`, 't');
    if (a.kind === 'gas') { const stuck = a.choke.map(i => R.PIECE[before.cells[i].t].toLowerCase()); addLog(`☣️ ${R.TANKS[u.k].name} fired a gas shell!${stuck.length ? ` ${cap(S.side === 'c' ? 'your ' : 'the ')}${stuck.join(', ').replace(/, ([^,]*)$/, ' and $1')} ${stuck.length > 1 ? 'are' : 'is'} stuck in the cloud.` : ''}`, 't'); }
    if (a.kind === 'jam') addLog(`📡 The jammer jammed ${S.side === 'c' ? 'your' : 'the'} ${R.PIECE[st.cells[a.to].t].toLowerCase()}: it can't move next turn!`, 't');
    if (a.kind === 'drop') addLog({ swd: '🛸 The launcher sent out another drone!', jet: '✈️ The carrier launched a jet!', marine: `🏖️ ${R.TANKS[u.k].name} landed marines on the beach!`, railman: '🪖 A rail guard jumped off the train!', raptor: '🦖 A raptor came out of the time machine!' }[R.TANKS[u.k].special.unit] || `🪂 ${R.TANKS[u.k].name} dropped a paratrooper!`, 't');
    if (a.kind === 'pass') addLog(st.army === 'own' ? '⏭ The chess army can\'t move, so it skipped a turn.' : '⚡ Every piece that could move was jammed, so the chess army skipped a turn.', 'c');
    if (a.kind === 'lay') addLog(`🧰 ${R.TANKS[u.k].name} laid a mine${showHidden() ? '' : ' somewhere next to it'}!`, 't');
    if (MODE && !tut) MODE.moved(before, a, ev);
    render();
    save();
    if (NEW2) { await SHOW.then(ctx); if (my !== run) return; }
    await wait(u && u.big ? 620 : a.side === 't' || a.kind === 'attack' ? 380 : 260);
    if (my !== run) return;
    busy = false;
    if (tut) return tutDone();
    if (st.over) return gameOver();
    render();
    next_();
  }
  function next_() {
    if (!tut && !st.over && human(st.turn)) {   // every piece is jammed: skip the turn
      const list = R.actions(st);
      if (list.length === 1 && (list[0].kind === 'pass' || list[0].kind === 'wait')) { const my = run; setTimeout(() => { if (my === run && !busy) perform(list[0]); }, 900); }
    }
    if (tut || st.over || human(st.turn)) { render(); return; }
    busy = true; render();
    const my = run;
    setTimeout(() => {
      if (my !== run) return;
      const a = R.bestAction(st, S.level);
      if (!a) { busy = false; render(); return; }
      perform(a);
    }, 420);
  }
  function gameOver() {
    render();
    const fresh = MEDALS ? MEDALS.over(st, st.over.winner === S.side, S.side !== '2p' && st.over.winner !== 'draw' && st.over.winner !== S.side) : 0;
    if (MODE) {   // (the campaign and the battle of the day have their own end card)
      const w = st.over.winner === S.side;
      if (w) GS.best('chessvstanks', (store.get('game-best-chessvstanks', 0) || 0) + 1);
      GS.played('chessvstanks'); store.set('cvt-game', null); MODE.over(st.over, w); return;
    }
    const o = st.over, won = S.side !== '2p' && o.winner === S.side, lost = S.side !== '2p' && o.winner !== 'draw' && o.winner !== S.side;
    const left = st.cells.filter(u => u && u.s === 'c').length, tanks = R.unitsOf(st.cells, 't'), boss = AT().boss;
    const at = AT(), title = o.winner === 'draw' ? '🤝 Ceasefire' : won ? '🎉 Victory!' : lost ? '💥 Defeat' : o.winner === 'c' ? '♟ The chess army wins!' : `${at.icon} ${cap(at.the)} ${at.win}!`;
    $('card').innerHTML = `<h2>${title}</h2><p>${o.why}</p>
      <div class="end-stats"><div><b>${Math.ceil(st.ply / 2)}</b>turns</div><div><b>${(R.ARMIES[st.army].chess || 16) - left - ((st.x && st.x.saved) || 0)}</b>chess pieces lost</div>${boss ? `<div><b>${R.TANKS[R.ARMIES[st.army].rows[0]].hp - (tanks[0] ? tanks[0][1].hp : 0)}</b>damage to the Kaiju</div>` : `<div><b>${R.unitsOf(R.start(st.army).cells, 't').reduce((n, [, u]) => n + 1 + (u.cargo || 0), 0) - tanks.reduce((n, [, u]) => n + 1 + (u.cargo || 0), 0)}</b>${at.many} ${at.gone}</div>`}</div>
      <div class="row"><button class="btn primary" id="again">Play again</button>${S.side !== '2p' ? '<button class="btn" id="swap">Switch sides</button>' : ''}<button class="btn" id="look">Look at the board</button></div>`;
    $('overlay').classList.add('show');
    $('again').onclick = () => newGame();
    if ($('swap')) $('swap').onclick = () => { S.side = S.side === 'c' ? 't' : 'c'; saveS(); newGame(); };
    $('look').onclick = () => $('overlay').classList.remove('show');
    if (REPLAY && hist.length) $('look').after(REPLAY.button());
    if (MEDALS && !OWN_ON()) MEDALS.card($('card'), st, won, fresh);
    if (won) { sound('win'); GS.confetti(120); } else if (lost) sound('lose');
    if (OWN && st.army === 'own') OWN.over(o, won, lost); else
    if (won) { const m = store.get('cvt-modes', []); if (!m.includes(st.army)) { m.push(st.army); store.set('cvt-modes', m); } GS.result('battle-won', 1); }
    if (won && st.army !== 'own') { const k = 'cvt-wins-' + S.side + '-' + S.level; store.set(k, store.get(k, 0) + 1); GS.best('chessvstanks', (store.get('game-best-chessvstanks', 0) || 0) + 1); }
    GS.played('chessvstanks');
    store.set('cvt-game', null);
  }
  const OWN_ON = () => st.army === 'own';
  function newGame() {
    calmClass();
    endTutorial(); actPly = null; if (REPLAY) REPLAY.leave();
    if (OWN && S.army === 'own' && !MODE) OWN.begin();
    run++; busy = false; sel = -1; acts = []; lastMove = null; hist = []; log = []; groundSq = -1;
    st = R.start(S.army); if (MODE) MODE.dress(st);
    unitEls.forEach(el => el.remove()); unitEls.clear();
    $('overlay').classList.remove('show');
    fx.innerHTML = '';
    const at = AT();
    addLog(S.side === 't' ? `${at.icon} You command ${at.the}. Get the chess king!` : S.side === 'c' ? `♟ You command the chess army. ${at.goal}` : `👥 Two players: ${st.turn === 't' ? at.the : 'the chess army'} moves first.`, S.side === 't' ? 't' : 'c');
    render(); save();
    next_();
  }
  // The start card: the battle you picked last with its sides, or (step 'modes') every battle there is
  // (your battle stays saved until you really start another one)
  const waiting = () => { const g = store.get('cvt-game', null); return g && g.st && !g.st.over && g.st.ply > 0 ? g : null; };
  const goBack = () => { endTutorial(); $('overlay').classList.remove('show'); resume(); saveS(); };
  const leaveOk = () => { const g = waiting(); return !g || g.st.ply < 3 || confirm(`Start a new battle? Your ${(ARMY_TEXT[g.st.army] || ARMY_TEXT.tanks).title} battle will be lost.`); };
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('overlay').classList.contains('show') && $('back')) goBack(); });
  function intro(step) {
    if (MODE && step !== 'modes') { MODE.open(); return; }
    run++; busy = false; closeChoice(); fx.innerHTML = '';   // (stops the computer's turn: it starts again when you come back)
    if (OWN && S.army === 'own' && step !== 'modes') { OWN.card(); showBoard(); return; }
    const back = waiting() ? '<button class="btn back" id="back">← Back to my battle</button>' : '';
    const at = ARMY_TEXT[S.army] || ARMY_TEXT.tanks, lessons = (TUTS[S.army] || TUT_TANKS).length, all = Object.entries(ARMY_TEXT);
    const won = store.get('cvt-modes', []);
    if (step === 'modes') {
      $('card').innerHTML = `${back}<h2>Pick a battle</h2>
        ${[true, false].map(isNew => `${NEWS.lessons && all.some(([, m]) => m.isNew) ? `<h3 class="modes-h">${isNew ? '✨ New: battles that bend the rules' : 'All the others'}</h3>` : ''}<div class="modes">${all.filter(([, m]) => !!m.isNew === isNew).map(([k, m]) => `<button data-army="${k}" class="${S.army === k ? 'on' : ''}" aria-label="${m.title}${won.includes(k) ? ', won' : ''}. ${m.goal}"><span class="emo">${m.icon}</span><b>${m.title.replace('Chess vs ', '')}</b><small>${m.goal}</small>${won.includes(k) ? '<i title="You won this one">🏆</i>' : ''}</button>`).join('')}</div>`).join('')}`;
      $('card').scrollTop = 0;
      $('card').querySelectorAll('[data-army]').forEach(b => b.onclick = () => { leaveMode(); S.army = b.dataset.army; saveS(); st = R.start(S.army); unitEls.forEach(el => el.remove()); unitEls.clear(); render(); intro(); });
    } else {
      $('card').innerHTML = `${back}<h2>${at.icon} ${at.title}</h2><p>${at.blurb}</p>
        <div class="sides">
          <button data-side="c" class="big-key${S[at.tutKey] ? ' first' : ''}"><span class="ic">♟</span><span><b>Play the chess army</b><small>${at.chessSub}</small></span></button>
          <button data-side="t" class="big-key"><span class="ic">${at.icon}</span><span><b>Play ${at.the}</b><small>${at.enemySub}</small></span></button>
          <button data-side="tut" class="big-key${S[at.tutKey] ? '' : ' first'}"><span class="ic">🎓</span><span><b>Learn to play</b><small>${S[at.tutKey] ? 'The tutorial again:' : 'New to this battle? Start here:'} ${lessons} short lessons.</small></span></button>
          <button data-side="2p" class="big-key"><span class="ic">👥</span><span><b>Two players</b><small>Take turns on this device.</small></span></button>
        </div>
        <div class="others"><button class="btn other" id="other">🗺️ ${all.length - 1} other battles${won.length ? ` (${won.length} won)` : ''}</button></div>`;
      $('card').scrollTop = 0;
      const keys = Object.values(MODES).map(m => m.invite()); if (keys.length) { const box = document.createElement('div'); box.className = 'more-keys'; box.append(...keys); $('card').querySelector('h2').before(box); }
      $('other').onclick = () => intro('modes');
      $('card').querySelectorAll('[data-side]').forEach(b => b.onclick = () => { if (b.dataset.side === 'tut') { startTutorial(); return; } if (!leaveOk()) return; S.side = b.dataset.side; S.seen = true; saveS(); newGame(); });
    }
    if (OWN) OWN.invite($('card'), step);
    if (MEDALS && step === 'modes') MEDALS.dress($('card'));
    if ($('back')) $('back').onclick = goBack;
    $('overlay').classList.add('show');
    showBoard();
  }
  // Brings the top of the board (or the lesson above it) back on the screen when it's scrolled away
  function showBoard() {
    const b = $('stage').getBoundingClientRect();
    if (b.top < -8 || b.top > innerHeight * .5) $('stage').scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
  }


  // ---------- the tutorial ----------
  // Short lessons, each on its own small battlefield. Some wait for you to do something (the glowing squares show
  // what), some show a tank in action. Squares are [x, y]: x counts up the board from the chess army's back row
  // (0 = bottom), y is the column (0 = left).
  const P = (x, y) => R.at(x, y);
  // ✏️ EDIT: the lessons
  const TUT_TANKS = [
    { title: 'Welcome to the battlefield', setup: 'start', wait: 'next',
      text: 'Your chess army is at the bottom. Seven tanks wait at the top, aiming at you. Destroy every tank to win. The tanks win if they destroy your king.' },
    { title: 'Move like in chess', setup: 'start', wait: 'act', glow: [[1, 6], [3, 6]], allow: a => a.from === P(1, 6) && a.to === P(3, 6),
      text: 'Your pieces move like chess pieces, and pawns march up the board, toward the tanks. Tap the glowing pawn, then the glowing square.',
      after: 'Nice! Pawns can move two squares on their first move, just like in chess.' },
    { title: 'Red squares are danger', setup: { c: 'start', move: [[1, 3, 3, 3]], turn: 't' }, wait: 'auto', auto: a => a.from === P(7, 3) && a.kind === 'fire',
      text: 'The red squares show where a loaded tank can shoot. This pawn just stepped onto a red square, in front of the IS-2. Watch…',
      after: 'Boom! Never stop on a red square. The ⟳2 on the IS-2 means it must reload for 2 turns before it can shoot again.' },
    { title: 'Get to know the tanks', setup: 'start', wait: 'selectTank', glow: [[7, 0], [7, 1], [7, 2], [7, 3], [7, 4], [7, 5], [7, 6]],
      text: 'Every tank is different. Tap any tank: the box next to the board says what it does. Tap a few!',
      after: 'Each tank has its own armor (the green bars), gun, range and reload. Tap any unit during a battle to check.' },
    { title: 'Hit a tank', setup: { c: [[0, 4, 'k'], [4, 5, 'n'], [1, 2, 'p'], [1, 6, 'p']], t: [[6, 6, 't34b'], [7, 1, 'is'], [7, 3, 't35']] },
      wait: 'act', glow: [[4, 5], [6, 6]], allow: a => a.from === P(4, 5) && a.to === P(6, 6),
      text: 'To hit a tank, move onto it. Your knight can reach the T-34. A knight hits for 2, and this T-34 has 2 armor. Tap the knight, then the tank.',
      after: 'Destroyed! When you finish a tank off, your piece takes its square.' },
    { title: 'Big tanks take several hits', setup: { c: [[0, 4, 'k'], [3, 4, 'b'], [4, 1, 'p'], [1, 6, 'p']], t: [[5, 2, 'kv'], [7, 7, 't34b'], [7, 5, 't35']] },
      wait: 'act', glow: [[3, 4], [5, 2]], allow: a => a.from === P(3, 4) && a.to === P(5, 2),
      text: 'The KV-2 has 3 armor. Your bishop hits for 2. Hit it!',
      after: 'It survived with 1 armor left, and your bishop stayed where it was. Hits: pawn 1, knight 2, bishop 2, king 2, rook 3, queen 4.' },
    { title: 'Finish it off', setup: 'keep', turn: 'c', wait: 'act', glow: [[4, 1], [5, 2]], allow: a => a.from === P(4, 1) && a.to === P(5, 2),
      text: 'Now finish the KV-2 with your pawn. Pawns hit diagonally forward, like a pawn capturing in chess.',
      after: 'Destroyed! Teamwork: several pieces hitting the same big tank.' },
    { title: 'Sneak behind them', setup: { c: [[0, 4, 'k'], [7, 6, 'r'], [1, 3, 'p'], [1, 5, 'p'], [0, 1, 'n']], t: [[5, 3, 'is'], [7, 0, 'kat'], [6, 7, 't34a']] },
      wait: 'act', glow: [[7, 6], [7, 3]], allow: a => a.from === P(7, 6) && a.to === P(7, 3),
      text: 'Most tanks only shoot forward, down the board at you. See how the IS-2\'s red squares are all in front of it? Move your rook behind it, to the glowing square.',
      after: 'Safe! Behind most tanks, nothing can hit you.' },
    { title: 'Hit it from behind', setup: 'keep', turn: 'c', wait: 'act', glow: [[7, 3], [5, 3]], allow: a => a.from === P(7, 3) && a.to === P(5, 3),
      text: 'Now attack the IS-2 from behind. Your rook hits for 3.',
      after: 'Destroyed! Going around the tanks is the smartest way to win.' },
    { title: 'Charge while they reload', setup: { c: [[0, 4, 'k'], [2, 1, 'q'], [1, 5, 'p'], [1, 6, 'p']], t: [[5, 4, 't34a', 3, 1], [7, 6, 't35'], [7, 1, 'bmp']] },
      wait: 'act', glow: [[2, 1], [5, 4]], allow: a => a.from === P(2, 1) && a.to === P(5, 4),
      text: 'This T-34-85 just fired, so it\'s reloading (⟳1) and can\'t shoot this turn. That\'s why it has no red squares. Charge it with your queen: she hits for 4!',
      after: 'Destroyed! Watch for the ⟳ badges: a reloading tank can\'t shoot back.' },
    { title: 'Watch out: the Katyusha', setup: { c: [[0, 4, 'k'], [6, 1, 'p'], [4, 3, 'q'], [1, 6, 'p']], t: [[7, 0, 'kat'], [7, 5, 't35']], turn: 't' },
      wait: 'auto', auto: a => a.from === P(7, 0) && a.kind === 'fire',
      text: 'The Katyusha fires rockets diagonally, 2 to 4 squares away, and they fly over everything. Your queen thinks the pawn protects her…',
      after: 'Hiding behind a piece doesn\'t help against rockets. Keep away from its diagonals.' },
    { title: 'Watch out: the KV-2', setup: { c: [[0, 1, 'k'], [4, 4, 'p'], [3, 4, 'n'], [1, 6, 'b']], t: [[6, 4, 'kv'], [7, 7, 't34b']], turn: 't' },
      wait: 'auto', auto: a => a.from === P(6, 4) && a.kind === 'fire',
      text: 'The KV-2\'s huge shell goes through the first piece and hits the one behind it too…',
      after: 'Two pieces with one shell! Don\'t line your pieces up in front of a KV-2.' },
    { title: 'Watch out: tanks run over pawns', setup: { c: [[0, 4, 'k'], [4, 6, 'p'], [0, 0, 'r']], t: [[6, 6, 't34b'], [7, 2, 'kv']], turn: 't' },
      wait: 'auto', auto: a => a.from === P(6, 6) && a.kind === 'crush',
      text: 'Heavy tanks (every tank except the BMP and the Katyusha) can drive right over a pawn…',
      after: 'Squashed! Pawns are safest next to bigger pieces that can hit back.' },
    { title: 'Protect your king', setup: 'start', wait: 'next', glow: [[0, 4]],
      text: 'If a tank destroys your king, you lose. You also lose if he\'s left all alone. Keep him behind your pawns and off the red squares.' },
    { title: 'Commanding the tanks', setup: { c: [[0, 4, 'k'], [4, 4, 'p'], [1, 2, 'p'], [2, 6, 'n']], t: [[6, 4, 't34a'], [7, 1, 'kv'], [7, 6, 't35']], turn: 't' },
      wait: 'act', glow: [[6, 4], [4, 4]], allow: a => a.from === P(6, 4) && a.kind === 'fire',
      text: 'You can command the tanks too. Each turn you pick ONE tank: drive it (dots) or fire at a target (red circles). Tap the T-34-85, then fire at the pawn.',
      after: 'Hit! Now that tank has to reload, so use a different one next turn.' },
    { title: 'You\'re ready!', setup: 'start', wait: 'done',
      text: 'That\'s everything. Swarm the tanks with the chess army, or take command of the tanks and hunt the king. Good luck, commander!' },
  ];
  // ✏️ EDIT: the lessons for Chess vs Aircraft
  const TUT_AIR = [
    { title: 'Chess vs Aircraft', setup: 'start', wait: 'next',
      text: 'Seven aircraft wait at the top. Your pieces hit them just like tanks, by moving onto them. Shoot them all down to win. They win if they get your king.' },
    { title: 'They fly over everything', setup: { c: [[0, 4, 'k'], [4, 2, 'p'], [4, 3, 'p'], [4, 4, 'p'], [0, 6, 'r']], t: [[6, 3, 'fighter'], [7, 6, 'heli'], [7, 0, 'b17']], turn: 't' },
      wait: 'auto', auto: a => a.from === P(6, 3) && a.to === P(2, 3) && a.kind === 'move',
      text: 'A wall of pawns can\'t stop an aircraft. Watch the fighter fly right over them…',
      after: 'Over the wall! Aircraft can reach anywhere, so keep your important pieces off the red squares.' },
    { title: 'The bombing run', setup: { c: [[0, 6, 'k'], [5, 2, 'p'], [4, 2, 'n'], [0, 0, 'r']], t: [[6, 2, 'b17'], [7, 6, 'gunship']], turn: 't' },
      wait: 'auto', auto: a => a.from === P(6, 2) && a.kind === 'run',
      text: 'The B-17 bomber flies 2 or 3 squares in a straight line and bombs every piece it passes over. Watch…',
      after: 'Two pieces in one run! Don\'t line your pieces up where the bomber can fly over them.' },
    { title: 'Kamikaze drones', setup: { c: [[0, 4, 'k'], [3, 5, 'q'], [1, 1, 'p']], t: [[6, 5, 'drone'], [7, 1, 'heli']], turn: 't' },
      wait: 'auto', auto: a => a.from === P(6, 5) && a.kind === 'dive',
      text: 'A drone dives into a piece up to 3 squares away in a straight line, and both are destroyed. Your queen is 3 squares away…',
      after: 'The drone and your queen are both gone. Keep your best pieces away from drones, or knock the drones out first: they only have 1 armor.' },
    { title: 'Shoot them down', setup: { c: [[0, 4, 'k'], [2, 6, 'r'], [1, 2, 'p']], t: [[6, 6, 'heli'], [7, 0, 'b17'], [7, 3, 'gunship']] },
      wait: 'act', glow: [[2, 6], [6, 6]], allow: a => a.from === P(2, 6) && a.to === P(6, 6),
      text: 'Your rook can reach the Mi-24 helicopter. A rook hits for 3, and the helicopter has 2 armor. Tap the rook, then the helicopter.',
      after: 'Shot down! Your pieces hit aircraft just like tanks: pawn 1, knight 2, bishop 2, king 2, rook 3, queen 4.' },
    { title: 'The gunship shoots sideways', setup: { c: [[0, 4, 'k'], [3, 2, 'b'], [1, 6, 'p']], t: [[5, 4, 'gunship'], [7, 0, 'fighter'], [7, 7, 'drone']] },
      wait: 'act', glow: [[3, 2], [5, 4]], allow: a => a.from === P(3, 2) && a.to === P(5, 4),
      text: 'The AC-130\'s guns stick out of its side, so it only shoots left and right across the board (see its red squares). Attack it diagonally with your bishop!',
      after: 'Hit! It has 1 armor left, and it can\'t shoot your bishop where it stands. Every aircraft has a blind side: tap them to find out.' },
    { title: 'You\'re ready!', setup: 'start', wait: 'done',
      text: 'Watch the red squares, spread your pieces out against bombs, and shoot down drones before they dive. Good luck, commander!' },
  ];
  const TUT_KAIJU = [
    { title: 'Chess vs Kaiju', setup: 'start', wait: 'next',
      text: 'A giant monster stands at the top of the board. It covers 4 squares and has 20 health. Keep hitting it until it falls. It wins if it gets your king.' },
    { title: 'Hit it anywhere', setup: { c: [[0, 4, 'k'], [2, 1, 'r'], [1, 6, 'p']], t: [[5, 1, 'kaiju', 20, 2]] },
      wait: 'act', glow: [[2, 1], [5, 1]], allow: a => a.from === P(2, 1) && a.to === P(5, 1),
      text: 'Move onto any of its 4 squares to hit it (your piece stays where it is). Tap your rook, then the Kaiju.',
      after: 'Hit for 3! Pawn 1, knight 2, bishop 2, king 2, rook 3, queen 4. Its health bar shows how much is left.' },
    { title: 'Stomp', setup: { c: [[0, 6, 'k'], [4, 2, 'p'], [4, 3, 'p'], [4, 4, 'b']], t: [[5, 2, 'kaiju', 20, 2]], turn: 't' },
      wait: 'auto', auto: a => a.kind === 'stomp' && a.anchor === P(4, 2),
      text: 'The Kaiju stomps 1 square in any direction and crushes the pawns under its feet. Watch…',
      after: 'Squashed! But it can\'t step on bigger pieces: knights, bishops, rooks, the queen and the king stand their ground and block it.' },
    { title: 'Atomic breath', setup: { c: [[0, 6, 'k'], [2, 3, 'n'], [1, 3, 'b']], t: [[5, 3, 'kaiju', 20, 0]], turn: 't' },
      wait: 'auto', auto: a => a.kind === 'breath' && a.to === P(2, 3),
      text: 'When its back spikes glow blue, it can breathe a beam up to 4 squares long, straight out from its sides. It burns the first piece in the way. Watch…',
      after: 'Only the knight was hit: the bishop behind it was safe. Now its spikes are dark while it recharges for 2 turns. The red squares show where the beam can reach.' },
    { title: 'Tail swipe', setup: { c: [[0, 0, 'k'], [3, 2, 'p'], [6, 5, 'p'], [4, 2, 'n']], t: [[4, 3, 'kaiju', 20, 0]], turn: 't' },
      wait: 'auto', auto: a => a.kind === 'swipe',
      text: 'Its tail hits every piece right next to it, all at once (it uses the same recharge as the breath). Watch…',
      after: 'Everything next to it was hit! Don\'t crowd around it: attack from far away with rooks, bishops and the queen.' },
    { title: 'It\'s slow', setup: { c: [[0, 6, 'k'], [1, 0, 'r']], t: [[5, 3, 'kaiju', 20, 2]], rest: true },
      wait: 'act', glow: [[1, 0], [1, 3]], allow: a => a.from === P(1, 0) && a.to === P(1, 3),
      text: 'After each move the Kaiju makes, you get TWO moves in a row. First, slide your rook under it to line up a shot.',
      after: 'And it\'s still your turn!' },
    { title: 'Move again', setup: 'keep', wait: 'act', glow: [[1, 3], [5, 3]], allow: a => a.from === P(1, 3) && a.to === P(5, 3),
      text: 'The Kaiju is still catching its breath, so you move again. Hit it with the rook!',
      after: 'Two moves for each of its moves: that\'s how a small army beats a giant.' },
    { title: 'It gets angry', setup: { c: [[0, 4, 'k'], [1, 4, 'q'], [1, 1, 'p']], t: [[5, 4, 'kaiju', 11, 1]] },
      wait: 'act', glow: [[1, 4], [5, 4]], allow: a => a.from === P(1, 4) && a.to === P(5, 4),
      text: 'At half health (10) the Kaiju gets angry: its eyes turn red and it stops resting, so you only get one move at a time. It has 11 health left. Hit it with your queen!',
      after: 'It\'s angry now! Finish it off before it reaches your king.' },
    { title: 'You\'re ready!', setup: 'start', wait: 'done',
      text: 'Stay out of the red squares, keep big pieces in front of your pawns to block its stomps, attack from far away, and use your double moves. Good luck, monster hunter!' },
  ];
  const TUT_ART = [
    { title: 'Chess vs Artillery', setup: 'start', wait: 'next',
      text: 'An artillery battery waits at the top: two howitzers (1 and 2), two forward observers with radios, a mortar, a sniper and a machine gun team. Knock them all out to win. They win if they get your king.' },
    { title: 'Spotters', setup: { c: [[0, 6, 'k'], [3, 2, 'n'], [1, 1, 'p']], t: [[5, 2, 'fo1'], [7, 6, 'how1']], turn: 't' },
      wait: 'auto', auto: a => a.from === P(7, 6) && a.kind === 'fire',
      text: 'A howitzer can fire anywhere on the board, but only at pieces a forward observer can see: everything within 2 squares of one (the red squares). Watch…',
      after: 'The observer radioed the target in! A howitzer reloads for 2 turns after each shot.' },
    { title: 'Blind the guns', setup: { c: [[0, 4, 'k'], [2, 0, 'b']], t: [[4, 2, 'fo1'], [7, 6, 'how1'], [7, 1, 'how2', 2, 1]] },
      wait: 'act', glow: [[2, 0], [4, 2]], allow: a => a.from === P(2, 0) && a.to === P(4, 2),
      text: 'Your bishop is in sight of the observer, and a howitzer is loaded. Knock out the observer first! Tap the bishop, then the observer.',
      after: 'Observer down! With no one to spot for them, the howitzers can\'t see your pieces any more (no red squares).' },
    { title: 'The mortar', setup: { c: [[0, 6, 'k'], [4, 3, 'r'], [5, 3, 'p']], t: [[7, 3, 'mortar'], [7, 7, 'how1']], turn: 't' },
      wait: 'auto', auto: a => a.from === P(7, 3) && a.to === P(4, 3),
      text: 'The mortar lobs a bomb over everything, 2 or 3 squares away in a straight line. Watch…',
      after: 'Right over the pawn! Pieces right next to the mortar are safe from it, so get close.' },
    { title: 'The sniper', setup: { c: [[0, 6, 'k'], [1, 4, 'q']], t: [[7, 4, 'sniper'], [7, 0, 'mg']], turn: 't' },
      wait: 'auto', auto: a => a.from === P(7, 4) && a.kind === 'fire',
      text: 'The sniper lies flat and shoots up to 6 squares in a straight line. Your queen thinks she\'s far enough away… Watch.',
      after: 'Sniped from across the board! A piece in between would have blocked the shot.' },
    { title: 'Charge the machine gun', setup: { c: [[0, 0, 'k'], [4, 3, 'n']], t: [[6, 4, 'mg'], [7, 7, 'fo2']] },
      wait: 'act', glow: [[4, 3], [6, 4]], allow: a => a.from === P(4, 3) && a.to === P(6, 4),
      text: 'The machine gun sprays bullets ahead and diagonally ahead, through 2 pieces in a row. But a knight can jump in from the side! Tap the knight, then the MG team.',
      after: 'Got it! A knight hits for 2, and the MG team had 2 health.' },
    { title: 'You\'re ready!', setup: 'start', wait: 'done',
      text: 'Hunt down the observers, stay out of the red squares, and rush the guns. Good luck, commander!' },
  ];
  const TUT_NIGHT = [
    { title: 'Chess vs Night Raid', setup: 'start', wait: 'next',
      text: 'It\'s night. Seven special forces raiders with night-vision goggles are out there somewhere, but you can only see 2 squares around your own pieces. Catch them all to win. They win if they get your king.' },
    { title: 'Shots from the dark', setup: { c: [[0, 6, 'k'], [3, 2, 'n'], [1, 5, 'p']], t: [[7, 2, 'nsniper'], [7, 6, 'op1']], turn: 't' },
      wait: 'auto', auto: a => a.from === P(7, 2) && a.kind === 'fire',
      text: 'Something is out there in the dark… Watch your knight.',
      after: 'A night sniper, hiding in the dark! The red squares still warn you where shots can land, but only near your pieces.' },
    { title: 'Light the way', setup: { c: [[0, 4, 'k'], [1, 0, 'r'], [1, 6, 'p']], t: [[5, 0, 'op1'], [7, 6, 'lead']] },
      wait: 'act', glow: [[1, 0], [3, 0]], allow: a => a.from === P(1, 0) && a.to === P(3, 0),
      text: 'Your pieces light up 2 squares around them. Move your rook up the board to see what\'s hiding there.',
      after: 'There\'s a raider!' },
    { title: 'Catch it', setup: 'keep', turn: 'c', wait: 'act', glow: [[3, 0], [5, 0]], allow: a => a.from === P(3, 0) && a.to === P(5, 0),
      text: 'Now you can see it. Take it out before it shoots: tap the rook, then the raider.',
      after: 'Caught one! A rook hits for 3, and raiders only have 1 health (the team leader has 2).' },
    { title: 'The breacher', setup: { c: [[0, 6, 'k'], [3, 3, 'p'], [3, 4, 'p'], [2, 3, 'n']], t: [[4, 4, 'breacher'], [7, 0, 'op2']], turn: 't' },
      wait: 'auto', auto: a => a.from === P(4, 4) && a.to === P(3, 4),
      text: 'The breacher blows up a piece right next to it, and the blast hits every piece next to that one too. Watch…',
      after: 'Three pieces in one blast! Don\'t bunch up in the dark.' },
    { title: 'You\'re ready!', setup: 'start', wait: 'done',
      text: 'Move your pieces together so they light each other\'s way, watch the red squares near them, and catch every raider. Good luck!' },
  ];
  const TUT_ENG = [
    { title: 'Chess vs Engineers', setup: 'start', wait: 'next',
      text: 'Combat engineers have buried mines somewhere in the middle of the board, and you can\'t see them! A piece that stops on a mine is blown up. Knock out all 7 enemy units to win.' },
    { title: 'Find the mines', setup: { c: [[0, 4, 'k'], [2, 3, 'p']], t: [[7, 7, 'dozer']], g: [[4, 3, 'mine'], [4, 6, 'mine']] },
      wait: 'act', glow: [[2, 3], [3, 3]], allow: a => a.from === P(2, 3) && a.to === P(3, 3),
      text: 'Your pieces spot any mine right next to them. Move your pawn up one square to look around.',
      after: 'A mine! Now you can see it. Don\'t stop on it (moving over it is fine), and tap it to see what it does.' },
    { title: 'Boom', setup: { c: [[0, 4, 'k'], [1, 2, 'r'], [1, 6, 'p']], t: [[7, 7, 'dozer']], g: [[4, 2, 'mine']] },
      wait: 'auto', auto: a => a.from === P(1, 2) && a.to === P(4, 2),
      text: 'Now watch what happens when your rook stops on a hidden mine…',
      after: 'Boom! The rook and the mine are both gone. Send pawns ahead first to find the mines.' },
    { title: 'Laying mines', setup: { c: [[0, 4, 'k'], [2, 1, 'n']], t: [[4, 3, 'eng1'], [7, 7, 'dozer']], turn: 't' }, showMines: true,
      wait: 'auto', auto: a => a.from === P(4, 3) && a.kind === 'lay',
      text: 'Engineers bury new mines right next to them. Watch Engineer 1…',
      after: 'It buried a mine. In a real battle you wouldn\'t see where (this time it\'s shown faded). An engineer can lay one every 2 turns, so catch them quickly!' },
    { title: 'Get the engineer', setup: { c: [[0, 4, 'k'], [2, 1, 'b']], t: [[4, 3, 'eng1'], [7, 7, 'dozer']] },
      wait: 'act', glow: [[2, 1], [4, 3]], allow: a => a.from === P(2, 1) && a.to === P(4, 3),
      text: 'Get that engineer before it lays more mines! Tap the bishop, then the engineer.',
      after: 'Got it! Engineers only have 1 health.' },
    { title: 'You\'re ready!', setup: 'start', wait: 'done',
      text: 'Send pawns first to find the mines, keep away from the flamethrower and the demolition tank\'s blast, and knock out every unit. Good luck!' },
  ];
  const TUT_TRENCH = [
    { title: 'Chess vs Trenches', setup: 'start', wait: 'next',
      text: 'Two lines of trenches face each other across no man\'s land, with barbed wire in front of the enemy\'s trench. Take the enemy trench: knock out all 7 units to win. They win if they get your king.' },
    { title: 'Take cover', setup: { c: [[0, 4, 'k'], [2, 3, 'p'], [4, 5, 'p']], t: [[6, 3, 'nest1'], [7, 0, 'officer']], g: 'army', turn: 't' },
      wait: 'auto', auto: a => a.from === P(6, 3) && a.kind === 'fire',
      text: 'Pieces in a trench are safe from guns that shoot straight. Watch the machine gun nest…',
      after: 'It could only hit the pawn out in the open. The one in the trench was safe!' },
    { title: 'Mortars', setup: { c: [[0, 6, 'k'], [2, 3, 'p']], t: [[6, 3, 'tmortar'], [7, 0, 'officer']], g: 'army', turn: 't' },
      wait: 'auto', auto: a => a.from === P(6, 3) && a.to === P(2, 3),
      text: 'But a mortar lobs its bombs high, so they drop right into a trench. Watch…',
      after: 'Mortars are the only thing that can hit pieces in a trench. Take them out!' },
    { title: 'Cut the wire', setup: { c: [[0, 4, 'k'], [4, 3, 'p']], t: [[7, 7, 'officer']], g: 'army' },
      wait: 'act', glow: [[4, 3], [5, 3]], allow: a => a.from === P(4, 3) && a.to === P(5, 3),
      text: 'Barbed wire blocks your pieces (knights can jump over it). Only a pawn marching straight into it can cut it. Tap the pawn, then the wire.',
      after: 'Snip! The way is open.' },
    { title: 'Over the top', setup: { c: [[0, 4, 'k'], [4, 0, 'n']], t: [[6, 1, 'rifle1'], [7, 7, 'officer']], g: 'army' },
      wait: 'act', glow: [[4, 0], [6, 1]], allow: a => a.from === P(4, 0) && a.to === P(6, 1),
      text: 'Units in a trench take 1 less damage. Your knight can jump the wire and hit the riflemen. Tap the knight, then the riflemen.',
      after: 'Got them! The knight hit for 2 − 1 = 1, just enough.' },
    { title: 'You\'re ready!', setup: 'start', wait: 'done',
      text: 'Keep your pieces in your trench while the machine guns are loaded, take out the mortar, cut the wire with pawns and storm the enemy trench. Good luck!' },
  ];
  const TUT_DRONES = [
    { title: 'Chess vs Drones', setup: 'start', wait: 'next',
      text: 'A drone swarm is coming: kamikaze drones, grenade drones, a jammer truck and a launcher truck full of spare drones. Bring them all down to win. They win if they get your king.' },
    { title: 'Kamikaze swarm', setup: { c: [[0, 6, 'k'], [3, 3, 'p'], [3, 4, 'n'], [2, 3, 'b']], t: [[5, 3, 'swd'], [7, 0, 'jammer']], turn: 't' },
      wait: 'auto', auto: a => a.from === P(5, 3) && a.kind === 'dive',
      text: 'A swarm drone dives into a piece up to 2 squares away and explodes, hitting every piece next to it too (the king only if he\'s the target). Watch…',
      after: 'Three pieces in one blast, and the drone is gone too. Don\'t bunch up!' },
    { title: 'Grenade drones', setup: { c: [[0, 6, 'k'], [3, 2, 'r']], t: [[4, 3, 'quad1'], [7, 0, 'jammer']], turn: 't' },
      wait: 'auto', auto: a => a.from === P(4, 3) && a.kind === 'fire',
      text: 'Grenade drones hover over everything and drop a grenade on a piece right next to them. Watch…',
      after: 'Keep your pieces away from them, or hit them first: they only have 1 health.' },
    { title: 'Jammed!', setup: { c: [[0, 6, 'k'], [2, 3, 'q'], [0, 1, 'n']], t: [[5, 3, 'jammer'], [7, 7, 'swd']], turn: 't' },
      wait: 'auto', auto: a => a.kind === 'jam' && a.to === P(2, 3),
      text: 'The jammer truck jams the radio of a piece up to 3 squares away. Watch your queen…',
      after: 'Your queen is jammed (⚡): she can\'t move on your next turn.' },
    { title: 'Move something else', setup: 'keep', turn: 'c', wait: 'act', glow: [[0, 1], [2, 2]], allow: a => a.from === P(0, 1) && a.to === P(2, 2),
      text: 'It\'s your turn, but the jammed queen can\'t move. Move the knight instead.',
      after: 'Next turn the queen is free again. Knock out the jammer to stop it for good!' },
    { title: 'Stop the launcher', setup: { c: [[0, 4, 'k'], [2, 3, 'r']], t: [[6, 3, 'launcher'], [7, 7, 'jammer']] },
      wait: 'act', glow: [[2, 3], [6, 3]], allow: a => a.from === P(2, 3) && a.to === P(6, 3),
      text: 'The launcher truck carries 4 more drones and sends one out every turn. Knock it out with your rook (it hits for 3)!',
      after: 'No more drones from that truck!' },
    { title: 'You\'re ready!', setup: 'start', wait: 'done',
      text: 'Spread out against the blasts, knock out the launcher and the jammer, and bring down every drone. Good luck!' },
  ];
  const TUT_PARA = [
    { title: 'Chess vs Paratroopers', setup: 'start', wait: 'next',
      text: 'Two transport planes are bringing paratroopers. Each carries 3 and drops them right next to itself, anywhere on the board. Catch every unit, and shoot down the planes, to win.' },
    { title: 'Airborne!', setup: { c: [[0, 4, 'k'], [2, 3, 'n'], [1, 6, 'p']], t: [[3, 4, 'plane1'], [7, 7, 'jeep']], turn: 't' },
      wait: 'auto', auto: a => a.kind === 'drop' && a.to === P(4, 4),
      text: 'A transport plane drops a paratrooper onto an empty square right next to it. Watch…',
      after: 'A paratrooper landed! On its next turn it can shoot 2 squares, so get it now.' },
    { title: 'Catch it', setup: 'keep', turn: 'c', wait: 'act', glow: [[2, 3], [4, 4]], allow: a => a.from === P(2, 3) && a.to === P(4, 4),
      text: 'Get it before it shoots! Tap the knight, then the paratrooper.',
      after: 'Caught it! Paratroopers only have 1 health.' },
    { title: 'Shoot down the plane', setup: { c: [[0, 4, 'k'], [1, 2, 'r']], t: [[5, 2, 'plane1'], [7, 7, 'jeep']] },
      wait: 'act', glow: [[1, 2], [5, 2]], allow: a => a.from === P(1, 2) && a.to === P(5, 2),
      text: 'This plane still has 3 paratroopers aboard (🪂3). Shoot it down with your rook, which hits for 3!',
      after: 'Shot down, with all 3 paratroopers still aboard!' },
    { title: 'The pack howitzer', setup: { c: [[0, 6, 'k'], [2, 3, 'b']], t: [[6, 3, 'packhow'], [7, 7, 'jeep']], turn: 't' },
      wait: 'auto', auto: a => a.from === P(6, 3) && a.kind === 'fire',
      text: 'The pack howitzer lobs shells over everything, 2 to 4 squares away in a straight line. Watch…',
      after: 'It can\'t hit pieces right next to it, so rush it!' },
    { title: 'You\'re ready!', setup: 'start', wait: 'done',
      text: 'Shoot down the planes before they drop everyone, keep guards near your king, and catch every paratrooper. Good luck!' },
  ];
  const TUT_MTN = [
    { title: 'Chess vs Mountains', setup: 'start', wait: 'next',
      text: 'A battle in the mountains, against 7 mountain units. Take the mountain: knock them all out to win. They win if they get your king.' },
    { title: 'Climbers', setup: { c: [[0, 4, 'k'], [2, 1, 'n'], [1, 6, 'p']], t: [[5, 2, 'alp1'], [7, 7, 'mgun']], g: [[4, 2, 'rock'], [5, 5, 'rock']], turn: 't' },
      wait: 'auto', auto: a => a.from === P(5, 2) && a.to === P(4, 2),
      text: 'Rocks block your pieces and straight shots, but alpine troops climb right up onto them. Watch…',
      after: 'Up on the rock! Your pieces can\'t climb up after it.' },
    { title: 'Knock it off the rock', setup: 'keep', turn: 'c', wait: 'act', glow: [[2, 1], [4, 2]], allow: a => a.from === P(2, 1) && a.to === P(4, 2),
      text: 'You can still hit a unit up on a rock from next to it (or with a knight\'s jump), for 1 less, and your piece stays where it is. Tap the knight, then the alpine troops.',
      after: 'Knocked off the rock! The knight hit for 2 − 1 = 1, which was enough.' },
    { title: 'Avalanche!', setup: { c: [[0, 6, 'k'], [3, 4, 'p'], [2, 4, 'b'], [1, 4, 'p']], t: [[5, 4, 'sapper'], [7, 0, 'mgun']], g: [[5, 4, 'rock']], turn: 't' },
      wait: 'auto', auto: a => a.kind === 'avalanche',
      text: 'Once per battle, the avalanche team sets off an avalanche from up on a rock, sweeping away every piece in the 3 squares below it. Watch…',
      after: 'Swept away! The pawn 4 squares down was safe. Keep out of the red squares below the avalanche team, or knock it out first.' },
    { title: 'You\'re ready!', setup: 'start', wait: 'done',
      text: 'Go around the rocks, hit climbers from beside their rocks, and watch out for the sniper and the avalanche. Good luck!' },
  ];
  const TUT_GAS = [
    { title: 'Chess vs Gas', setup: 'start', wait: 'next',
      text: 'Chemical troops with gas mortars and hazmat teams. Knock them all out to win. They win if they get your king.' },
    { title: 'Gas!', setup: { c: [[0, 6, 'k'], [3, 3, 'n'], [3, 4, 'p'], [0, 2, 'b']], t: [[6, 3, 'cm1'], [7, 7, 'haz1']], turn: 't' },
      wait: 'auto', auto: a => a.kind === 'gas' && a.to === P(3, 3),
      text: 'A gas mortar lobs a gas shell over everything. The cloud covers the target and the 4 squares next to it for 2 turns. Watch…',
      after: 'Your knight and pawn are stuck in the cloud: they can\'t move until it clears.' },
    { title: 'Stuck', setup: 'keep', turn: 'c', wait: 'act', glow: [[0, 2], [1, 3]], allow: a => a.from === P(0, 2) && a.to === P(1, 3),
      text: 'Pieces in the gas can\'t move, and nobody can walk into it. Move your bishop instead.',
      after: 'The cloud thins out each turn, and it\'s gone after 2.' },
    { title: 'Hazmat teams', setup: { c: [[0, 6, 'k'], [2, 3, 'p']], t: [[4, 3, 'haz1'], [7, 0, 'cm1']], g: [[3, 3, 'gas2'], [2, 3, 'gas2'], [3, 2, 'gas2'], [3, 4, 'gas2']], turn: 't' },
      wait: 'auto', auto: a => a.from === P(4, 3) && a.to === P(3, 3) && a.kind === 'move',
      text: 'Hazmat teams wear gas masks and sealed suits, so they walk right through the clouds. Watch…',
      after: 'It\'s inside the cloud. You can still hit a unit in the gas, but your piece will be stuck in there too.' },
    { title: 'Knock out the mortar', setup: { c: [[0, 4, 'k'], [2, 1, 'r']], t: [[6, 1, 'cm1'], [7, 7, 'haz1']] },
      wait: 'act', glow: [[2, 1], [6, 1]], allow: a => a.from === P(2, 1) && a.to === P(6, 1),
      text: 'A gas mortar needs 3 turns to reload. Knock it out with your rook!',
      after: 'No more gas from that one!' },
    { title: 'You\'re ready!', setup: 'start', wait: 'done',
      text: 'Spread out so one gas shell can\'t stop several pieces, knock out the gas mortars, and catch the hazmat teams. Good luck!' },
  ];
  const TUT_NAVY = [
    { title: 'Chess vs Navy', setup: 'start', wait: 'next',
      text: 'The top half of the board is the sea, full of warships. Sink the whole fleet to win. They win if they get your king.' },
    { title: 'Hit them across the water', setup: { c: [[0, 4, 'k'], [2, 1, 'r']], t: [[5, 1, 'destroyer1'], [7, 6, 'carrier']], g: 'army' },
      wait: 'act', glow: [[2, 1], [5, 1]], allow: a => a.from === P(2, 1) && a.to === P(5, 1),
      text: 'Your pieces can\'t go into the water, but they can hit a ship across it. Tap the rook, then the destroyer.',
      after: 'Sunk! Your rook hit for 3 and stayed on the shore.' },
    { title: 'Submarines', setup: { c: [[0, 4, 'k'], [1, 3, 'r'], [3, 2, 'p']], t: [[4, 3, 'sub1'], [7, 6, 'carrier']], g: 'army' },
      wait: 'act', glow: [[3, 2], [4, 3]], allow: a => a.from === P(3, 2) && a.to === P(4, 3),
      text: 'Submarines hide underwater: you can only hit one from right next to it. The rook can\'t reach it, but the pawn can! Tap the pawn, then the submarine.',
      after: 'Sunk! Your pawn stays on the shore.' },
    { title: 'Torpedo!', setup: { c: [[0, 6, 'k'], [1, 3, 'n']], t: [[5, 3, 'sub2'], [7, 6, 'carrier']], g: 'army', turn: 't' },
      wait: 'auto', auto: a => a.from === P(5, 3) && a.kind === 'fire',
      text: 'A submarine fires torpedoes straight down the board, up to 4 squares, even onto the land. Watch…',
      after: 'Keep your pieces out of the red lines below the submarines.' },
    { title: 'The carrier', setup: { c: [[0, 6, 'k'], [1, 1, 'p']], t: [[5, 4, 'carrier'], [7, 0, 'gunboat']], g: 'army', turn: 't' },
      wait: 'auto', auto: a => a.from === P(5, 4) && a.kind === 'drop',
      text: 'The aircraft carrier launches its 2 jets, and jets fly over the land too. Watch…',
      after: 'A jet! It has 1 health, and the carrier has no guns of its own.' },
    { title: 'You\'re ready!', setup: 'start', wait: 'done',
      text: 'Hit ships from the shore with your rooks, bishops and queen, use pawns against submarines, and sink the whole fleet. Good luck!' },
  ];
  const TUT_BEACH = [
    { title: 'Chess vs Beach Landing', setup: 'start', wait: 'next',
      text: 'A landing force is coming from the sea, at the top of the board. Beat it back: knock out every unit to win. They win if they get your king.' },
    { title: 'Landing!', setup: { c: [[0, 4, 'k'], [3, 2, 'n']], t: [[6, 3, 'lcvp1'], [7, 7, 'support']], g: 'army', turn: 't' },
      wait: 'auto', auto: a => a.kind === 'drop' && a.to === P(5, 3),
      text: 'A landing craft lets marines off onto the beach right next to it. Watch…',
      after: 'Marines on the beach! They can shoot 2 squares on their next turn.' },
    { title: 'Hold the beach', setup: 'keep', turn: 'c', wait: 'act', glow: [[3, 2], [5, 3]], allow: a => a.from === P(3, 2) && a.to === P(5, 3),
      text: 'Get them before they shoot! Tap the knight, then the marines.',
      after: 'Pushed back! Marines only have 1 health.' },
    { title: 'Sink the landing craft', setup: { c: [[0, 4, 'k'], [2, 1, 'r']], t: [[6, 1, 'lcvp1'], [7, 7, 'support']], g: 'army' },
      wait: 'act', glow: [[2, 1], [6, 1]], allow: a => a.from === P(2, 1) && a.to === P(6, 1),
      text: 'This landing craft still has 3 marines aboard. Sink it before it reaches the beach: tap the rook, then the landing craft.',
      after: 'Sunk, with all 3 marines still aboard!' },
    { title: 'You\'re ready!', setup: 'start', wait: 'done',
      text: 'Sink the landing craft before they unload, catch the marines on the beach, and watch out for the amphibious tanks and the destroyer\'s shells. Good luck!' },
  ];
  const TUT_AIRDEF = [
    { title: 'Chess vs Air Defense', setup: 'start', wait: 'next',
      text: 'An air defense base: a radar, missile launchers, a flak gun, an AA vehicle and attack helicopters. Knock them all out to win. They win if they get your king.' },
    { title: 'Radar lock', setup: { c: [[0, 6, 'k'], [5, 2, 'n'], [1, 1, 'p']], t: [[7, 3, 'radar'], [7, 7, 'sam1']], turn: 't' },
      wait: 'auto', auto: a => a.from === P(7, 7) && a.kind === 'fire',
      text: 'The radar sees everything 2 squares around it (the red squares), and a missile launcher can hit anything the radar sees, anywhere on the board. Watch…',
      after: 'Locked on and hit! A missile launcher needs 2 turns to reload.' },
    { title: 'Blind the missiles', setup: { c: [[0, 4, 'k'], [3, 0, 'b']], t: [[6, 3, 'radar'], [7, 7, 'sam1'], [7, 0, 'sam2', 2, 1]] },
      wait: 'act', glow: [[3, 0], [6, 3]], allow: a => a.from === P(3, 0) && a.to === P(6, 3),
      text: 'Knock out the radar and the missiles can\'t see anything! Tap the bishop, then the radar.',
      after: 'Radar down! The red squares are gone: the missiles are blind.' },
    { title: 'Attack helicopters', setup: { c: [[0, 6, 'k'], [2, 3, 'r']], t: [[4, 3, 'apache1'], [7, 0, 'radar']], turn: 't' },
      wait: 'auto', auto: a => a.from === P(4, 3) && a.kind === 'fire',
      text: 'Attack helicopters fly over everything and fire rockets 2 squares in any straight line. Watch…',
      after: 'Helicopters have 2 armor: a rook or the queen can bring one down in one hit.' },
    { title: 'You\'re ready!', setup: 'start', wait: 'done',
      text: 'Stay away from the radar\'s red squares, knock out the radar to blind the missiles, and bring down the helicopters. Good luck!' },
  ];
  const TUT_GUER = [
    { title: 'Chess vs Guerrillas', setup: 'start', wait: 'next',
      text: 'Guerrillas hide in the jungle. You can\'t see one until one of your pieces is right next to it. Catch them all to win. They win if they get your king.' },
    { title: 'Ambush!', setup: { c: [[0, 6, 'k'], [2, 3, 'n'], [1, 1, 'p']], t: [[4, 3, 'guer1'], [7, 7, 'technical']], g: [[4, 3, 'jungle'], [4, 4, 'jungle'], [5, 3, 'jungle']], turn: 't' },
      wait: 'auto', auto: a => a.from === P(4, 3) && a.kind === 'fire',
      text: 'Something is hiding in the jungle… Watch your knight.',
      after: 'An ambush! A guerrilla was hiding right there.' },
    { title: 'Search the jungle', setup: { c: [[0, 4, 'k'], [2, 1, 'p'], [1, 6, 'p']], t: [[4, 1, 'guer2'], [7, 7, 'technical']], g: [[4, 1, 'jungle'], [4, 2, 'jungle'], [5, 1, 'jungle']] },
      wait: 'act', glow: [[2, 1], [3, 1]], allow: a => a.from === P(2, 1) && a.to === P(3, 1),
      text: 'Move your pawn up, right next to the jungle, to see what\'s hiding there.',
      after: 'Found one!' },
    { title: 'Tunnels', setup: { c: [[0, 4, 'k'], [1, 1, 'p']], t: [[6, 1, 'guer3'], [7, 7, 'technical']], g: [[6, 1, 'tunnel'], [3, 6, 'tunnel']], turn: 't' },
      wait: 'auto', auto: a => a.from === P(6, 1) && a.tunnel,
      text: 'A guerrilla standing on a tunnel entrance can pop out of any other one. Watch…',
      after: 'It popped out right near your pieces! Stand a piece on a tunnel entrance to block it.' },
    { title: 'You\'re ready!', setup: 'start', wait: 'done',
      text: 'Move carefully through the jungle, check it with pawns first, block the tunnels and catch every guerrilla. Good luck!' },
  ];
  const TUT_SPIES = [
    { title: 'Chess vs Spies', setup: 'start', wait: 'next',
      text: 'A spy ring! Spies can turn your pieces into double agents that switch sides. Catch the whole spy ring (and every double agent) to win. They win if they get your king.' },
    { title: 'Turned!', setup: { c: [[0, 4, 'k'], [2, 3, 'n'], [1, 6, 'p']], t: [[5, 3, 'spy1'], [7, 7, 'spycar']], turn: 't' },
      wait: 'auto', auto: a => a.kind === 'turn' && a.to === P(2, 3),
      text: 'A spy can turn a chess piece up to 3 squares away (but never the king). Watch your knight…',
      after: 'Your knight is a double agent now (🕶️)! It moves and captures like a knight, but for the spies.' },
    { title: 'Catch the double agent', setup: { c: [[0, 4, 'k'], [1, 1, 'b']], t: [[3, 3, 'agent', 1, 0], [7, 7, 'spycar']] },
      wait: 'act', glow: [[1, 1], [3, 3]], allow: a => a.from === P(1, 1) && a.to === P(3, 3),
      text: 'A double agent has just 1 health. Catch it with your bishop!',
      after: 'Caught! Keep your pieces away from the spies (the red squares) so they can\'t be turned.' },
    { title: 'You\'re ready!', setup: 'start', wait: 'done',
      text: 'Catch the spies before they turn your best pieces, watch out for double agents, and round up the whole spy ring. Good luck!' },
  ];
  const TUT_SWARM = [
    { title: 'Chess vs The Swarm', setup: 'start', wait: 'next',
      text: 'An alien bug swarm crawls out of holes in the ground. Wipe it out to win. It wins if it gets your king.' },
    { title: 'Infection', setup: { c: [[0, 4, 'k'], [3, 3, 'n'], [1, 6, 'p'], [1, 1, 'b']], t: [[4, 4, 'crawler'], [7, 7, 'brood']], turn: 't' },
      wait: 'auto', auto: a => a.from === P(4, 4) && a.kind === 'fire',
      text: 'A crawler bites a piece right next to it, and the piece it destroys turns into a grub, on the swarm\'s side! Watch…',
      after: 'Your knight is a grub now! Keep your pieces away from crawlers.' },
    { title: 'Squash it', setup: 'keep', turn: 'c', wait: 'act', glow: [[1, 1], [3, 3]], allow: a => a.from === P(1, 1) && a.to === P(3, 3),
      text: 'Grubs and crawlers have just 1 health. Squash the grub with your bishop!',
      after: 'Squashed!' },
    { title: 'Bug holes', setup: { c: [[0, 4, 'k'], [1, 1, 'p']], t: [[5, 0, 'crawler'], [7, 7, 'brood']], g: [[5, 0, 'hole'], [3, 3, 'hole']], turn: 't' },
      wait: 'auto', auto: a => a.from === P(5, 0) && a.tunnel,
      text: 'Bugs dive into one hole and crawl out of another. Watch…',
      after: 'It came out much closer! Stand a piece on a hole to block it.' },
    { title: 'You\'re ready!', setup: 'start', wait: 'done',
      text: 'Squash crawlers before they bite, block the holes, take out the brood mother, and wipe out the swarm. Good luck!' },
  ];
  const TUT_ROBOTS = [
    { title: 'Chess vs Robots', setup: 'start', wait: 'next',
      text: 'A robot army run by its AI Core (the brain in the glass dome). Destroy the Core and every robot shuts down. Or scrap every robot. They win if they get your king.' },
    { title: 'Laser turrets', setup: { c: [[0, 4, 'k'], [3, 0, 'p'], [2, 0, 'n'], [1, 6, 'p']], t: [[7, 0, 'turret1'], [7, 7, 'core']], turn: 't' },
      wait: 'auto', auto: a => a.from === P(7, 0) && a.kind === 'fire',
      text: 'A laser turret can\'t move, but its beam goes all the way along its row or column, through 2 pieces in a row. Watch…',
      after: 'Zapped two at once! Keep out of the turrets\' red lines.' },
    { title: 'Repairs', setup: { c: [[0, 4, 'k'], [1, 1, 'p']], t: [[5, 3, 'bot1', 1], [6, 3, 'fixer'], [7, 7, 'core']], turn: 't' },
      wait: 'auto', auto: a => a.kind === 'repair',
      text: 'The repair drone fixes 1 damage on a robot right next to it. Watch…',
      after: 'Fixed! Knock out the repair drone (it only has 1 health), or your hits won\'t last.' },
    { title: 'Destroy the Core', setup: { c: [[0, 4, 'k'], [2, 3, 'r']], t: [[7, 3, 'core', 3], [6, 0, 'bot1']] },
      wait: 'act', glow: [[2, 3], [7, 3]], allow: a => a.from === P(2, 3) && a.to === P(7, 3),
      text: 'The AI Core has 3 armor left, and your rook hits for 3. Tap the rook, then the Core!',
      after: 'The AI Core is destroyed: every robot shuts down! That\'s how you win.' },
    { title: 'You\'re ready!', setup: 'start', wait: 'done',
      text: 'Dodge the laser lines, knock out the repair drone, and go for the AI Core. Good luck!' },
  ];
  const TUT_ALIENS = [
    { title: 'Chess vs Aliens', setup: 'start', wait: 'next',
      text: 'An alien invasion! Beat them all to win. They win if they get your king.' },
    { title: 'Invisible!', setup: { c: [[0, 6, 'k'], [2, 3, 'n'], [1, 0, 'p']], t: [[4, 3, 'cloak1'], [7, 7, 'tripod1']], turn: 't' },
      wait: 'auto', auto: a => a.from === P(4, 3) && a.kind === 'fire',
      text: 'Cloaked troopers are invisible until one of your pieces is right next to them… Watch your knight.',
      after: 'Zapped by something invisible!' },
    { title: 'Find it', setup: { c: [[0, 4, 'k'], [2, 1, 'p'], [1, 6, 'p']], t: [[4, 1, 'cloak2'], [7, 7, 'tripod1']] },
      wait: 'act', glow: [[2, 1], [3, 1]], allow: a => a.from === P(2, 1) && a.to === P(3, 1),
      text: 'Move your pawn up to look around.',
      after: 'There it is! Now it can\'t hide from that pawn.' },
    { title: 'Heat ray', setup: { c: [[0, 6, 'k'], [4, 2, 'p'], [3, 2, 'b']], t: [[7, 2, 'tripod1'], [7, 7, 'saucer']], turn: 't' },
      wait: 'auto', auto: a => a.from === P(7, 2) && a.kind === 'fire',
      text: 'A tripod\'s heat ray burns 2 pieces in a row, up to 4 squares along its row or column. Watch…',
      after: 'Two at once! Tripods have 4 armor and need 2 turns to recharge.' },
    { title: 'Tractor beam', setup: { c: [[0, 6, 'k'], [3, 3, 'q']], t: [[4, 4, 'saucer'], [7, 0, 'tripod1']], turn: 't' },
      wait: 'auto', auto: a => a.from === P(4, 4) && a.kind === 'fire',
      text: 'The flying saucer beams up a piece right next to it. Watch your queen…',
      after: 'Beamed up! Keep your best pieces away from the saucer.' },
    { title: 'You\'re ready!', setup: 'start', wait: 'done',
      text: 'Move carefully to find the cloaked troopers, stay out of the heat rays, and keep the saucer away from your queen. Good luck!' },
  ];
  const TUTS = { robots: TUT_ROBOTS, aliens: TUT_ALIENS, spies: TUT_SPIES, swarm: TUT_SWARM, airdef: TUT_AIRDEF, guerrilla: TUT_GUER, navy: TUT_NAVY, beach: TUT_BEACH, mountain: TUT_MTN, gas: TUT_GAS, drones: TUT_DRONES, para: TUT_PARA, tanks: TUT_TANKS, air: TUT_AIR, kaiju: TUT_KAIJU, artillery: TUT_ART, night: TUT_NIGHT, engineers: TUT_ENG, trenches: TUT_TRENCH };
  Object.assign(TUTS, NEWS.lessons(P));
  let TUT = TUT_TANKS;
  let tut = null;   // { i, ok, msg } while the tutorial runs
  function makePos(spec) {
    const army = Object.keys(TUTS).find(k => TUTS[k] === TUT) || 'tanks';
    if (spec === 'start' || (spec && spec.c === 'start')) {
      const s = R.start(army);
      for (const [fx, fy, tx, ty] of (spec.move || [])) { s.cells[P(tx, ty)] = s.cells[P(fx, fy)]; s.cells[P(fx, fy)] = null; }
      if (spec.turn) s.turn = spec.turn;
      return s;
    }
    const s = { cells: new Array(N * N).fill(null), turn: spec.turn || 'c', ply: 0, quiet: 0, over: null, army, rest: spec.rest };
    const g = spec.g === 'army' ? R.ARMIES[army].terrain : spec.g;   // the ground: the army's own, or a list of [x, y, kind]
    if (g) { s.terrain = new Array(N * N).fill(''); for (const [x, y, k] of g) s.terrain[P(x, y)] = k; }
    let id = 900;
    for (const [x, y, t, more] of spec.c) s.cells[P(x, y)] = { s: 'c', t, id: id++, ...more };
    for (const [x, y, k, hp, cd] of spec.t) {
      const u = { s: 't', k, hp: hp || R.TANKS[k].hp, cd: cd || 0, id: id++ }, big = R.TANKS[k].big;
      if (k === 'agent') u.as = 'n';
      if (R.TANKS[k].special && R.TANKS[k].special.cargo) u.cargo = R.TANKS[k].special.cargo;
      if (R.TANKS[k].special && R.TANKS[k].special.charges) u.charges = R.TANKS[k].special.charges;
      if (big) { u.big = big; u.at = P(x, y); }
      for (const c of R.foot(P(x, y), big)) s.cells[c] = u;
    }
    const H = R.ARMIES[army].hooks;   // the newer battles: rails, mirrors, trucks… (m: mirrors [x, y, 0 for / or 1 for \\], all: how many trucks there were)
    if (H && !s.terrain) s.terrain = new Array(N * N).fill('');
    if (H && H.start) H.start(s, true);
    for (const [x, y, o] of spec.m || []) { s.x.m[P(x, y)] = o; s.terrain[P(x, y)] = 'rock'; }
    if (spec.all) { s.x.all = spec.all; s.x.need = Math.min(2, spec.all); }
    return s;
  }
  function startTutorial() {
    if (S.army === 'own') S.army = 'tanks';   // (somebody's own battle has no lessons)
    TUT = TUTS[S.army] || TUT_TANKS;
    run++; busy = false; closeChoice(); fx.innerHTML = '';
    $('overlay').classList.remove('show');
    tut = { i: 0, ok: false, msg: '' };
    log = []; $('log').innerHTML = '';
    showStep(0);
  }
  function showStep(k) {
    run++; busy = false; closeChoice(); fx.innerHTML = '';
    const step = TUT[k];
    tut = { i: k, ok: step.wait === 'next', msg: '' };
    if (step.setup !== 'keep') { st = makePos(step.setup); unitEls.forEach(el => el.remove()); unitEls.clear(); }
    else { st = { ...st, turn: step.turn || st.turn, over: null }; }
    sel = -1; acts = []; lastMove = null; hist = [];
    log = []; $('log').innerHTML = '<li>Each lesson\'s events show up here.</li>';
    render(); drawCoach(); showBoard();
    if (step.wait === 'auto') {
      const my = run;
      setTimeout(() => {
        if (my !== run) return;
        const a = R.actions(st).find(step.auto);
        if (a) perform(a);
      }, 1600);
    }
  }
  // the lesson's action is done (or the demo has played)
  function tutDone(keepSel) {
    const step = TUT[tut.i];
    tut.ok = true; tut.msg = step.after || '';
    if (!keepSel) { sel = -1; acts = []; }
    render(); drawCoach();
    GS.sfx('pop');
  }
  function drawCoach() {
    const box = $('coach');
    box.hidden = !tut;
    document.body.classList.toggle('tutorial', !!tut);
    if (!tut) return;
    const step = TUT[tut.i], n = TUT.length;
    $('coach-step').textContent = `${tut.i + 1} of ${n}`;
    $('coach-fill').style.width = ((tut.i + 1) / n * 100) + '%';
    $('coach-title').textContent = step.title;
    $('coach-text').textContent = step.text;
    const msg = $('coach-msg');
    msg.textContent = tut.msg ? '✅ ' + tut.msg : step.wait === 'act' ? '👉 Tap the glowing squares.' : step.wait === 'auto' ? '👀 Watch the board…' : step.wait === 'selectTank' ? '👉 Tap a tank.' : '';
    msg.classList.toggle('ok', !!tut.msg);
    msg.classList.remove('nudge');
    placeCoach();
    if (step.wait === 'done') {
      $('coach-btns').innerHTML = `<button class="btn" id="coach-back">‹ Back</button><button class="btn primary" data-go="c">♟ Battle as the chess army</button><button class="btn primary" data-go="t">${AT().icon} Battle as ${AT().the}</button>`;
    } else {
      $('coach-btns').innerHTML = `${tut.i ? '<button class="btn" id="coach-back">‹ Back</button>' : ''}<button class="btn primary" id="coach-next"${tut.ok ? '' : ' disabled'}>${tut.ok ? 'Next ›' : step.wait === 'auto' ? 'Watch…' : 'Your turn…'}</button>`;
    }
  }
  // the coach card: beside the board on wide screens (so the whole board fits), right above it on phones
  const wide = matchMedia('(min-width: 881px)');
  function placeCoach() {
    const c = $('coach');
    if (wide.matches) { if (c.parentElement !== $('aside')) $('aside').prepend(c); }
    else if (c.parentElement !== $('stage')) $('stage').prepend(c);
  }
  wide.addEventListener('change', placeCoach);
  function endTutorial() {
    if (!tut) return;
    tut = null;
    drawCoach();
  }
  $('coach').addEventListener('click', e => {
    if (!tut) return;
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'coach-exit') { endTutorial(); resume(); return; }
    if (b.id === 'coach-next' && tut.ok) { if (tut.i + 1 < TUT.length) showStep(tut.i + 1); return; }
    if (b.id === 'coach-back') {
      let k = tut.i - 1;
      while (k > 0 && TUT[k].setup === 'keep') k--;   // a lesson that carries on from the one before it starts with that one
      showStep(Math.max(0, k));
      return;
    }
    if (b.dataset.go) { S.side = b.dataset.go; S[AT().tutKey] = true; saveS(); endTutorial(); newGame(); }
  });

  // ---------- input ----------
  clicks.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const i = +b.dataset.i;
    if (busy || st.over || !human(st.turn)) return;
    if (MODE && !tut && MODE.tap(i)) return;
    if (tut && tut.ok && TUT[tut.i].wait !== 'selectTank') return;   // (this lesson is done: on to the next one)
    closeChoice();
    const options = acts.filter(a => (a.to === i && !a.marks) || (a.hits && a.hits.includes(i)) || (a.marks && a.marks.includes(i))).sort((p, q) => (q.kind === 'fire') - (p.kind === 'fire'));
    if (sel >= 0 && options.length > 1) { askChoice(options, i); return; }
    if (sel >= 0 && options.length) { perform(options[0]); return; }
    const u = veiled(i) ? null : st.cells[i];   // (you can't see what's in the dark, or hiding in the jungle)
    if (u && u.s === st.turn && i !== sel) { sel = i; acts = R.actionsFrom(st, i); if (tut) acts = acts.filter(TUT[tut.i].allow || (() => false)); GS.sfx('click'); }
    else if (u && u.s !== st.turn) { sel = i; acts = []; }   // look at an enemy unit
    else { sel = -1; acts = []; }
    groundSq = !u && ground(i) ? i : -1;
    if (tut && TUT[tut.i].wait === 'selectTank' && u && u.s === 't') { tutDone(true); return; }
    if (tut && TUT[tut.i].wait === 'act' && u && !acts.length && u.s === st.turn) { const m = $('coach-msg'); m.textContent = '👉 Not that one: tap a glowing square.'; m.classList.remove('nudge'); void m.offsetWidth; m.classList.add('nudge'); }
    render();
  });
  // a tank that could either shoot a pawn or drive over it: ask which
  function closeChoice() { const c = document.querySelector('.choice'); if (c) c.remove(); }
  function askChoice(options, i) {
    const { x, y, s } = center(i), box = document.createElement('div');
    box.className = 'choice';
    box.style.left = Math.min(Math.max(x, 90), s * N - 90) + 'px'; box.style.top = Math.max(y - s * .35, 50) + 'px';
    const PROMO = { q: '♛ Queen', r: '♜ Rook', b: '♝ Bishop', n: '♞ Knight' };
    if (options.every(a => a.promo)) box.classList.add('promo');
    const label = a => a.promo ? PROMO[a.promo] : a.kind === 'castle' ? '🏰 Castle' : a.kind === 'enpassant' ? '♟ En passant' : SHOW && SHOW.isNew(st) && SHOW.LABEL[a.kind] ? SHOW.LABEL[a.kind] : ({ fire: '🎯 Fire', crush: '⛓ Run it over', breath: '🔥 Atomic breath', swipe: '🌀 Tail swipe', stomp: '🦶 Stomp', lay: '💣 Lay a mine', jam: '📡 Jam it', dive: '💥 Dive in', turn: '🕶️ Turn it', capture: '🎯 Capture', repair: '🔧 Repair', gas: '☣️ Gas shell', avalanche: '🏔️ Avalanche', drop: a.kind === 'drop' ? ({ swd: '🛸 Launch a drone', jet: '✈️ Launch a jet', marine: '🏖️ Land marines', railman: '🪖 Let a guard off', raptor: '🦖 Let a raptor out' }[R.TANKS[st.cells[a.from].k].special.unit] || '🪂 Drop a paratrooper') : '' })[a.kind] || (st.cells[a.from].big ? '🦶 Step here' : R.TANKS[st.cells[a.from].k].foot ? '🥾 Move here' : '🛞 Drive here');
    box.innerHTML = options.map((a, k) => `<button data-k="${k}">${label(a)}</button>`).join('');
    box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; closeChoice(); perform(options[+b.dataset.k]); });
    $('board').appendChild(box);
    box.querySelector('button').focus();
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeChoice(); });
  $('new').onclick = () => intro();
  $('undo').onclick = () => {
    if (busy || !hist.length) return;
    if (MODE && MODE.undo) MODE.undo();
    run++;
    let h;
    do { h = hist.pop(); } while (hist.length && S.side !== '2p' && !human(h.st.turn));
    st = h.st; log = h.log; lastMove = h.lastMove; sel = -1; acts = [];
    $('overlay').classList.remove('show');
    addLog('↶ Took back a move', st.turn);
    render(); save();
    next_();
  };
  document.querySelectorAll('[data-set]').forEach(g => g.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || S[g.dataset.set] === b.dataset.v || !leaveOk()) return;
    if (g.dataset.set === 'army') leaveMode();
    S[g.dataset.set] = b.dataset.v; saveS();
    newGame();
  }));
  const armySeg = document.querySelector('[data-set="army"]');
  armySeg.innerHTML = Object.entries(ARMY_TEXT).map(([k, m]) => `<button data-v="${k}" title="${m.title}">${m.icon} ${m.title.replace('Chess vs ', '')}</button>`).join('');
  $('danger').onchange = () => { S.danger = $('danger').checked; saveS(); render(); };
  addEventListener('resize', () => { fx.innerHTML = ''; });

  // the newer battles under "How to play"
  { const last = document.querySelector('#rules li[data-title="Chess vs Kaiju"]'); if (last) last.after(...Object.values(NEWS.TEXT).map(m => { const li = document.createElement('li'), b = document.createElement('b'); li.dataset.title = m.title; b.textContent = m.title + ': '; li.append(b, m.rules); return li; })); }

  // ---------- start: carry on with a saved battle, or pick a side ----------
  function resume() {
    run++; busy = false; sel = -1; acts = []; fx.innerHTML = '';
    let saved = store.get('cvt-game', null);
    const mode = saved && saved.st && Array.isArray(saved.mode) && MODES[saved.mode[0]];
    if (mode && mode.refresh(saved.mode[1])) MODE = mode; else { leaveMode(); if (OWN) OWN.refresh(); saved = store.get('cvt-game', null); }
    if (saved && saved.st && !saved.st.over) {
      S.side = saved.side; S.level = saved.level; S.army = saved.st.army || 'tanks';
      st = saved.st; hist = saved.hist || []; log = saved.log || []; lastMove = saved.lastMove || null;
      drawLog();
      unitEls.forEach(el => el.remove()); unitEls.clear();
      render();
      next_();
    } else {
      st = R.start(S.army); hist = []; log = []; lastMove = null;
      unitEls.forEach(el => el.remove()); unitEls.clear();
      render();
      addLog('The battle is about to begin.', 'c');
      intro();
    }
  }
  $('mode-pill').onclick = () => { if (tut) return; intro('modes'); };
  $('change-mode').onclick = () => $('mode-pill').onclick();

  // The board with the keyboard: the arrow keys move from square to square
  let cursor = P(1, 4);
  const cursorTo = i => { cursor = i; [...clicks.children].forEach(b => { b.tabIndex = +b.dataset.i === i ? 0 : -1; }); };
  cursorTo(cursor);
  clicks.addEventListener('focusin', e => { const b = e.target.closest('[data-i]'); if (b) cursorTo(+b.dataset.i); });
  clicks.addEventListener('keydown', e => {
    const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    if (e.key === 'Escape' && sel >= 0) { sel = -1; acts = []; render(); return; }
    if (!step) return;
    e.preventDefault();
    const { col, row } = toScreen(cursor), c = col + step[1], y = row + step[0];
    if (c < 0 || c >= N || y < 0 || y >= N) return;
    const next = [...clicks.children].find(b => { const s = toScreen(+b.dataset.i); return s.col === c && s.row === y; });
    cursorTo(+next.dataset.i); next.focus();
  });
  $('tutorial').onclick = () => { if (st && st.ply > 2 && !st.over && !tut && !confirm('Start the tutorial? Your battle is saved, and Exit brings you back to it.')) return; startTutorial(); };
  const G0 = { $, store, tankSVG, pieceSVG, unitHTML, GROUND, ARMY_TEXT, sound, saveS, newGame, intro, resume, goBack, waiting, leaveOk, get S() { return S; }, get st() { return st; }, get tut() { return tut; }, stop() { endTutorial(); run++; busy = false; closeChoice(); }, preview() { st = R.start(S.army); hist = []; log = []; lastMove = null; sel = -1; acts = []; unitEls.forEach(el => el.remove()); unitEls.clear(); render(); intro(); } };
  // the campaign and the battle of the day see a bit more of the game than the builder does
  const G1 = Object.defineProperties({}, { ...Object.getOwnPropertyDescriptors(G0), ...Object.getOwnPropertyDescriptors({
    get st() { return st; }, set st(v) { st = v; sel = -1; acts = []; }, get hist() { return hist; }, set hist(v) { hist = v; }, get log() { return log; }, get busy() { return busy; }, get lastMove() { return lastMove; }, set lastMove(v) { lastMove = v; },
    render, save, addLog, drawLog, explode, center, gameOver, next: next_, hidden: veiled, perform, human, modes: () => MODES, setLog(v) { log = v; drawLog(); }, get look() { return REPLAY && hist.length ? row => row.append(REPLAY.button()) : null; }, enter(m) { MODE = m; }, leave: leaveMode, push() { hist.push({ st, log: log.slice(), lastMove }); }, toScreen, get mode() { return MODE; },
  }) });
  if (window.CVT_CAMP && window.CVTMissions) MODES.camp = window.CVT_CAMP(G1);
  if (window.CVT_DAY && window.CVTMissions) MODES.day = window.CVT_DAY(G1); if (!MODES.day) delete MODES.day;
  if (window.CVT_REPLAY && $('hint')) REPLAY = window.CVT_REPLAY(G1);
  if (window.CVT_MEDALS) MEDALS = window.CVT_MEDALS(G1);
  G0.newGame = () => { const army = S.army; leaveMode(); S.army = army; saveS(); newGame(); };   // (a battle from the editor)
  OWN = window.CVT_BUILD && window.CVTOwn ? window.CVT_BUILD(G0) : null;
  resume();
  if (OWN) OWN.start();
  // …/#day and …/#campaign open these right away
  const fromHash = () => { const m = { '#day': MODES.day, '#campaign': MODES.camp }[location.hash]; if (m && !tut) { history.replaceState(null, '', location.pathname + location.search); m.open(); } };
  addEventListener('hashchange', fromHash); fromHash();
  window.CVTGame = { get own() { return OWN && OWN.test; }, get camp() { return MODES.camp && MODES.camp.test; }, get look() { return REPLAY; }, get medals() { return MEDALS; }, get day() { return MODES.day && MODES.day.test; }, get mode() { return MODE; }, get st() { return st; }, get busy() { return busy; }, get tut() { return tut; }, perform, newGame, startTutorial, showStep };   // for the automated tests
})();
