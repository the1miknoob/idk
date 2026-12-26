'use strict';
Panels.tasks = box => { box.append(el('p', {}, 'Tasks')); }; Panels.saved = box => { box.append(el('p', {}, 'Saved')); };
App.boot(); openTab('body');
