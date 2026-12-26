'use strict';
// Card Corner: which deal numbers can be won. The solver found a way for each of them (see solver.js), and the way was played again with the real rules.
// One letter stands for six deals in a row, so 'WIN.klondike1' says for the deals 1, 2, 3 … if they are in the list.
(function (root) {
  const WIN = {};
  const AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const has = (id, no) => { const t = WIN[id]; return !!t && no > 0 && no <= t.length * 6 && !!(AB.indexOf(t[(no - 1) / 6 | 0]) >> ((no - 1) % 6) & 1); };
  const lists = {};
  const list = id => lists[id] || (lists[id] = Array.from({ length: (WIN[id] || '').length * 6 }, (_, i) => i + 1).filter(no => has(id, no)));
  // ✏️ EDIT: the deal of the day: which game comes on which day (Sunday first), and how many cards or suits
  const WEEK = [['tripeaks', 1], ['klondike', 1], ['spider', 1], ['freecell', 1], ['pyramid', 1], ['golf', 1], ['yukon', 1]];
  // everybody gets the same one: day = days since 1970 where you are
  const today = () => { const d = new Date(); return Math.floor((d - d.getTimezoneOffset() * 6e4) / 864e5); };
  function daily(day) { const [g, v] = WEEK[(day + 4) % 7], l = list(g + v); return { g, v, no: l.length ? l[(day * 7919 + 13) % l.length] : 1 + day % 900, day }; }
  const Deals = { WIN, has, list, daily, today };
  if (typeof module !== 'undefined') module.exports = Deals; else root.Deals = Deals;
})(typeof self !== 'undefined' ? self : this);
