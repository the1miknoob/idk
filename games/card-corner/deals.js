'use strict';
// Card Corner: which deal numbers can be won. The solver found a way for each of them (see solver.js), and the way was played again with the real rules.
// One letter stands for six deals in a row, so 'WIN.klondike1' says for the deals 1, 2, 3 … if they are in the list.
(function (root) {
  const WIN = {};
  WIN.freecell1 = '________________________________________________________________________________________________________________________________________________7_____';
  WIN.golf1 = '7Xv5_vHBjEZIcfDdHv9JeDz5SOfq9_PCsDzu7TtI_HYePxDYyC-ujtTI8dZdp6uvwbwJXZ4rajocdlz4';
  WIN.golf2 = 'QABhnCAIIEJBAEDBCkgiABCAAAkgxZMASKBAICIIgGAEEAAAAIMKAAQIgRAApaKggZACVIggACQBWkBA';
  WIN.klondike1 = '_nv_H_7_F-9bf57__8881-ff_uX7zf719d9-yaX-f5Z7u_dvtn96v67_n_1f9t9_u_v9vtXu17_Wd9vela_ff7cbqfr93b3699ovv3z7fhw7Xr__r_3_OdXf__j-83G_7---____e__V__f9tv93-1';
  WIN.klondike3 = '_vl7H-xvhyZbapq4P8uW1bNZ-uH7zfb34dduiZX-Wpa76U8vt356_a9-n_Ud1t9_snL0vtTuky9fd_vWl4_XP7Mz8_L9mbX789tHv326dBkrXiu___8_IRXUv_zfmmCt4t8_1a__OrvV32a_t_dX-V';
  WIN.pyramid1 = 'TmevvjcXvPVARfbO25bRWZvXXbe19P1P1BH8_-r-tPki3uG4vLr7e1qn0wvYP7--JcaLp4_bd_zETjO8';
  WIN.spider1 = '________________________________________';
  WIN.spider2 = '7_7_7_______P__-3__-3___3______-t_f';
  WIN.tripeaks1 = '_77___f_3___-75fff___f_____f8ft__3av_3vu_--__4C3v_____9_189vdu_7m_v_9uUt_33_-v-_';
  WIN.yukon1 = '9n-_95t54O7nb792Unb1p_-3__7i_b_Pzn-v96tf-P56u9_z7y8v__9__ld__F7C9__LK-b43-3r32Lv6_O7983-3f23-X-2-1K9q3084-bs4VDzv6X3v3776Y_z_1ral_7_2L_1699-e35_Fdlz34';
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
