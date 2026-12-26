'use strict';
/* Crumbs, part 7: starting up (the menus come next) */
(() => { const C = Crumbs, [w, h] = C.roomFor(); C.load(() => Worlds.build('valley', w, h), 'Little valley'); C.party(); C.start(); window.__t = C; })();
