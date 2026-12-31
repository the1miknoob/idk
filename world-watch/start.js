// World Watch: the start. The globe first, then what's live, and the finer shapes last.
'use strict';
document.body.classList.toggle('calm', calm()); Globe.init($('globe'), $('pins')); sheet('half'); go('today'); nowLine(); setInterval(() => { if (document.hidden) return; nowLine(); Globe.draw(); }, 60000);
Globe.spin = !calm() && !location.hash; setTimeout(() => { Globe.spin = false; }, 40000);   // it turns by itself for a little while
loadCountries().then(() => { const came = fromLink(); if (!came && GS.dare && /^world-watch-/.test(GS.dare.id)) go('quiz', GS.dare.id.slice(12)); pins(); nowLine(); if (sec === 'today' && !tour) renderTab(); }).catch(() => { document.querySelector('#ask').hidden = false; ask('<b>The map didn\'t load.</b><button class="btn primary" onclick="location.reload()">↻ Try again</button>'); });
addEventListener('hashchange', () => { if (M.mode === 'flat' && window.Flat && Flat.own === location.hash) return; fromLink(); });
const later = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 2500 }) : f => setTimeout(f, 700);
later(() => { startFeeds(); need('past.js').then(() => { if (sec === 'today' && !tour) renderTab(); }).catch(() => {}); if (!(navigator.connection && navigator.connection.saveData)) setTimeout(() => getJSON('../games/quizberry/shapes.json').then(j => landsPromise.then(() => Globe.setFine(j))).catch(() => {}), 2500); });
