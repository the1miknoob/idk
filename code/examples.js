'use strict';
// ✏️ EDIT: the examples in the workshop. at: after how many ticks the little picture is taken
const EXAMPLES = [
  { name: 'Pictures', items: [
    { name: 'Good night', line: 'Shapes and a loop', tip: 'Change the numbers and look what happens. That’s the best way to learn.', code: "// The sky\nbackground('midnightblue');\ncircle(260, 45, 24, 'lightyellow');\n\n// 40 stars in random places\nfor (let i = 0; i < 40; i++) {\n  circle(random(0, 320), random(0, 130), random(1, 2), 'white');\n}\n\n// The hills\ncircle(70, 260, 120, 'darkgreen');\ncircle(230, 280, 130, 'green');\n\n// A house with a light in the window\nrect(95, 120, 50, 40, 'sienna');\nfor (let i = 0; i < 25; i++) {\n  line(120 - i, 96 + i, 120 + i, 96 + i, 'firebrick', 2);\n}\nrect(112, 132, 14, 14, 'gold');\n" },
  ] },
];
