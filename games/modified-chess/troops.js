// Modified Chess: the drawings of the soldiers and their gear (for the artillery battery and the night raiders, and
// more modes to come). Side view, facing right (the page flips them to face the chess army), on a 100×100 square.
// Colors come from each unit's look in game.js: --tb uniform, --ts darker cloth, --tt dark gear and boots, --tw lenses.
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
  root.CVT_TROOPS = { SVG, soldier, prone };
})(typeof window !== 'undefined' ? window : globalThis);
