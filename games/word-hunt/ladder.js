// Word ladder: change one letter at a time to get from the top word to the gold one.
'use strict';
// start and goal of each day, 8 letters together (found and checked by a program: Mondays are short, Sundays are long)
WH.LADDERS = /*LADDERS*/'headtaillostfindhardsofthideseekeastwestcoldwarmgivetakewildtamemoonstarlionbearfastslowgoldleadsickwellcakemilkboatshiphandfootrainwindfishbirdlovehatebullbarncoatvestsnowmeltworkrestseedtreeleaffallrosevinefirecoldgoldcoinduckpondmilkcornmoontidebearwolfwavesanddoorlocklampdarkbirdnesthillpeakpathwalkfishhookballgamecalfbarnhoodcoatwakerestteamgoalhaircurlseedrosecorncakewolfmoonhouryeargoatmilkwavesurfneckheadsockshoebirdwingturnbackrisefallsandhillwalkhomekickballfishtankhandringsailwindcoldheatbelldoorfarmtowncityparkwallrooftidewavesoupbowlsoapfoamdawnduskhourweekleftsidelatesoonfootshoebeancornrockbandroomhomejumplandshutdoorringbellheadhoodtunesingtalemythtownroaddeeppoolboatsailnoonduskgatefarmherocapemaskfaceportshipraftlakeroofhomerainpondpastnexthandpalmrentcashgladtearcoolheatpearplumtowncityheadhairsellgiftdicerollbeansoupbowlmilkpickrosedivedeepfoodcookrocksandkingrulelakepondraindropharpsongshipdocklastnexttalltinylessmoredrumbeatbookreadwordpoembowldishboilsoupmanynonecelljailnosefacecoinbankteamworklakeboatbandsongpalmsandwoodfirechefcookdeermosshillrockbathpoolmaskcapeminegoldcalmwildwordgametalebooklionroarricebowlbankcashsockfoottoadpondbossteamkingfoolkindmeancookmealsongtunefireburnwandheromossrockhardeasyweakboldlimepearcardgamecalmlakekitewindcashcoinlongtallmuchmorepagebookcavedarkhalfpairbeanstemkinggoldzerofivesaferiskmythherowisewordcampfiredawnwaitwoodnailsilkwoolpostmailchinnosedicegamewipehomebarklunglefthalfnotecardcallchatsellshopnonesomebeancostbushrobeweakherolocksafecoalfiremaidcookwirecordcalmcafepeelbeadwoolyarntalkloudhopewishgiftcardhalffulllostruleleanbornmoondarkseedcornponyridehuntdeersafecashdoorweekhintpackwarmcooltentcampwolfhowlcavebearnailtoollamppineeasthalfloudcalmleadfleabellbathdeckcardcaperobedonecartheadflaglandhelpbossrampmillnotelionmanecoalgoldtakelifthangpondyellleftbeatwireclaygridfoolwiselosthomeballwordcookmessmintbeaktextwarmdomedusttinyhugebikeracewipecasehookshoericemeltdearkinddonehurtcoalminevaserosehandsomegoatleanballhearbeatchiplostbiterobekingkeeppeakleftpinewordmanewisefoamboatbakefuelholdtexttypebellpestpostwearkindhurtringherdbearcarthearformchattalkmovelanegoatzoomleadliftridelookheelpoleruledeckcalmfearmindbitemaskhintwildricelensmadewaveneckroadhandtextnotepestheadnearlostharpcornwisejumpyelllimecallyarndarkstarcaketalkbootdragtinymillrulenaillookteargolfsoftfearhopebearwesthintpolemosscardhikebornbullrobenametubecityfarmcostfortboilselllawnparkyellvaseauntbarkloafpoorcalltextshutrootwagehangmesslanerockclapweakbushbornpathstarglowtidytalenosecorncostdovemissjunkmilkpushtimepoetpagereadlampcarebumplacegoldrootcallpeargladfeedwoodcrowhourbilllandcasetoadmoondartgivedrawdropbowlfuelneatgiftcroplongmeltbeanhomemadehintwaitcartwildrainpartdirtrestvesttypehangharpcrowstoprosesavegoldnicetentrootbeatzeroneckrushboltpestnotenamehuntsaltlovebowlcuremeltnoonpackdishsellbakeyardmoveninepumpwall'/*END*/;
// the shortest way between two words
WH.way = (from, to, words) => {
  const prev = new Map([[from, null]]); let row = [from];
  while (row.length) { const next = []; for (const w of row) for (let i = 0; i < w.length; i++) for (let k = 97; k < 123; k++) { const x = w.slice(0, i) + String.fromCharCode(k) + w.slice(i + 1); if (x === to) { const out = [to]; for (let p = w; p; p = prev.get(p)) out.unshift(p); return out; } if (words.has(x) && !prev.has(x)) { prev.set(x, w); next.push(x); } } row = next; }
  return null;
};
WH.games.ladder = c => {
  const { E } = WH, i = c.no % (WH.LADDERS.length / 8), from = WH.LADDERS.substr(i * 8, 4), to = WH.LADDERS.substr(i * 8 + 4, 4), words = WH.common[4], all = WH.ok[4];
  const best = WH.way(from, to, words), par = best.length - 1, st = c.saved;
  const near = (a, b) => [...a].filter((l, k) => l !== b[k]).length === 1;
  st.w = Array.isArray(st.w) && st.w[0] === from && st.w.every((w, k) => typeof w === 'string' && all.has(w) && (!k || near(w, st.w[k - 1]))) ? st.w : [from];
  let sel = 0, over = false;
  const cur = () => st.w[st.w.length - 1], pick = last => { const d = [0, 1, 2, 3].filter(k => cur()[k] !== to[k]); sel = d.find(k => k !== last) ?? d[0] ?? 0; };
  c.play.classList.add('ladder'); const keys = WH.keyboard(false); pick();
  function render(fresh) {
    const n = st.w.length; c.play.style.setProperty('--n', Math.max(7, n + (over ? 0 : 2)));
    const rung = (w, cls, k) => { const r = E('div', 'rung ' + cls); [...w].forEach((l, j) => { const now = cls.includes('now'), t = E(now ? 'button' : 'i', 'tile' + (cls.includes('goal') ? ' goal' : l === to[j] ? ' hit' : '') + (now && j === sel ? ' sel' : '') + (k && l !== st.w[k - 1][j] ? ' new' : ''), l); if (now) { t.type = 'button'; t.setAttribute('aria-label', `Letter ${j + 1}, ${l.toUpperCase()}${l === to[j] ? ', already right' : ''}`); t.setAttribute('aria-pressed', j === sel); t.addEventListener('click', () => { sel = j; render(); GS.sfx('click'); }); } r.append(t); }); return r; };
    c.play.replaceChildren(...st.w.map((w, k) => rung(w, k === n - 1 && !over ? 'now' + (fresh ? ' fresh' : '') : k === n - 1 ? 'goal' : '', k)), ...(over ? [] : [E('div', 'rung gap', '· · ·'), rung(to, 'goal', 0)]));
    if (!over) c.line(n === 1 ? 'Tap a letter in the top word, then its new letter. Every step must be a word.' : `${n - 1} ${n === 2 ? 'step' : 'steps'} · the best way has ${par}`);
  }
  function step(w) {
    c.began(); const back = st.w.indexOf(w); if (back >= 0) st.w.length = back + 1; else st.w.push(w);
    pick(sel); c.save(); GS.tone(262 * Math.pow(1.122, Math.min(12, st.w.length)), .14, 'triangle', .16);
    if (w === to) { over = true; render(); return setTimeout(end, 500); }
    render(true); GS.say(`${w}. ${st.w.length - 1} steps.`);
  }
  function end(again) {
    const n = st.w.length - 1; keys.remove();
    c.end({ stars: n <= par ? 3 : n <= par + 2 ? 2 : 1, short: `${n} ${n === 1 ? 'step' : 'steps'} (best ${Math.min(n, par)})`, again: again === true, words: [to], title: n < par ? `${n} steps! You beat my best way` : n === par ? `${n} steps, the best way!` : `You made it in ${n} steps`, note: `${n > par ? 'A shorter way' : 'My way'}: ${best.join(' → ').toUpperCase()}` });
  }
  over = cur() === to; render(); if (over) end(true);
  return {
    key(k) {
      if (over) return false;
      if (k === 'Backspace') { if (st.w.length > 1) { st.w.pop(); pick(); c.save(); render(); GS.sfx('place'); } else GS.toast('This is the first word'); }
      else if (k === 'ArrowLeft' || k === 'ArrowRight') { sel = (sel + (k === 'ArrowLeft' ? 3 : 1)) % 4; render(); }
      else if (/^[a-z]$/.test(k)) { const w = cur().slice(0, sel) + k + cur().slice(sel + 1); if (w === cur()) return true; if (!all.has(w)) WH.shake(c.play.querySelector('.now'), `${w.toUpperCase()} isn't a word I know`); else step(w); }
      else return false;
      return true;
    },
    hint() { if (over) return; const way = WH.way(cur(), to, words) || WH.way(cur(), to, all); if (!way) return GS.toast('No way from here. Take a step back with ⌫'); st.h = (st.h || 0) + 1; c.save(); sel = [0, 1, 2, 3].find(k => way[1][k] !== cur()[k]); render(); c.line(`Next could be ${way[1].toUpperCase()}. ${way.length - 1} to go.`); GS.sfx('point'); },
  };
};
