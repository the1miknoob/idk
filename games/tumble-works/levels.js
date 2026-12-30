'use strict';
/* ✏️ EDIT: Tumble Works levels. Each one: [name, what to do, room size, what's fixed, what you get, one way to win, parts for 3 stars, a line when it's won].
   How parts are written stands in machine.js (parse and parseBar). After a change run the checker: node checks/tumble-works.js */
const WORLDS = [
  { name: 'Kitchen', ico: '🥕', k: 1, g: 1, levels: [
    ['Roll over', 'Get the ball into the basket.', '380x450', 'ball 100 60; funnel 285 335; basket 285 _', 'plank@15', 'plank 110 220 15', 1, 'The basket has never been happier.'],
    ['There and back', 'Turn the plank so the ball comes back.', '380x470', 'ball 60 50; plank 100 130 15; plank 170 370 -15; basket 60 _', 'plank@15', 'plank 290 270 -15', 1, 'Left, right, left. Breakfast is served.'],
    ['Boing', 'The basket sits on a shelf. Bounce up there.', '380x470', 'ball 80 60; plank 300 330; basket 300 _324', 'spring@15', 'spring 80 440 15', 1, 'Springs: the ball\'s favorite food.'],
    ['Heavy guest', 'Drop something heavy on the seesaw.', '380x480', 'seesaw 190 _; ball 126 420; basket 190 _', 'bowl', 'bowl 250 200', 1, 'One jumps in, the other jumps out.'],
    ['Pinball kitchen', 'Bounce it over the wall.', '400x480', 'ball 60 60; block 200 _; block 200 _440; block 200 _400; basket 330 _', 'bouncy@15 plank@15', 'bouncy 70 300 30', 1, 'Mind the jam jars.'],
  ] },
];
if (typeof module !== 'undefined') module.exports = { WORLDS };
