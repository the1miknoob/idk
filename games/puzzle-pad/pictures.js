'use strict';
// ✏️ EDIT: the hidden pictures. A dot is an empty cell, every letter is a color:
// k black, w white, s gray, r red, o orange, y yellow, g green, d dark green, c light blue, b blue, v violet, p pink, n brown.
// Want to add one? Draw it here, then check it: a picture only works if it can be solved line by line (the page skips it if not).
(G => {
  const P = {
    5: `Heart .r.r./rrrrr/rrrrr/.rrr./..r..
House ..r../.rrr./rrrrr/.yny./.yny.
Little tree ..g../.ggg./ggggg/..n../..n..
Mushroom .rrr./rrwrr/rrrrr/..w../..w..
Umbrella .vvv./vvvvv/..n../n.n../nnn..
Cat kk..k/kkkkk/kykyk/kkkkk/.kkk.
Crown y.y.y/y.y.y/yyyyy/yyyyy/.....
Sailboat ..w../..ww./.wwww/nnnnn/.nnn.
Fish b.bb./bbbbb/bbbkb/bbbbb/b.bb.
Cup rrrr./rrrrr/rrr.r/rrrrr/rrr..
Duck .yy../oyy../.yyyy/.yyyy/..o..
Flower .p.p./ppypp/.ppp./..g../.gg..
Lamp .yyy./yyyyy/..s../..s../.sss.
Key yyy../y.y../yyy../.y.../.yy..`,
    10: `Apple ......gg../.....gg.../..rr.nrr../.rrrrnrrr./rrwrrrrrrr/rwrrrrrrrr/rrrrrrrrrr/.rrrrrrrr./.rrrrrrrr./..rrr.rr..
Black cat kk.......k/kk......kk/kkkkkkkkkk/kkkkkkkkkk/kkyykkyykk/kkykkkkykk/kkkkppkkkk/.kkkkkkkk./..kkkkkk../...kkkk...
Rocket ....ww..../...wwww.../...wbbw.../...wbbw.../...wwww.../..rwwwwr../.rrwwwwrr./.rr.ww.rr./....oo..../....yy....
Boat ....n...../....nw..../....nww.../..w.nwww../.ww.nwwww./www.nwwwww/....n...../nnnnnnnnnn/.nnnnnnnn./bbbbbbbbbb
Fir tree ....yy..../....gg..../...gggg.../..gggggg../...gggg.../..ggrggg../.gggggrgg./ggrggggggg/....nn..../....nn....
Rubber duck ....yyy.../...yyyyy../...yykyyoo/...yyyyyo./y...yyy.../yy.yyyyyy./yyyyyyyyyy/.yyyyyyyy./..yyyyyy../...oo.oo..
Hot cocoa ..s..s..../...s..s.../..s..s..../nnnnnnnn../rrrrrrrrrr/rrwrrrrr.r/rrwrrrrr.r/rrrrrrrrrr/.rrrrrr.../sssssssss.
Owl nn.......n/nnnnnnnnnn/nwwwnnwwwn/nwkwnnwkwn/nwwwoowwwn/nnnnoonnnn/nnyyyyyynn/nnyyyyyynn/.nnnnnnnn./..oo..oo..
Butterfly vv......vv/vvvv..vvvv/vpvvkkvvpv/vppvkkvppv/.vvvkkvvv./..vvkkvv../.oookkooo./oooo..oooo/.ooo..ooo./..o....o..
Little car ........../...rrrrr../..rccrccr./.rrccrccrr/rrrrrrrrrr/yrrrrrrrrr/rrrrrrrrrr/.kkk..kkk./.kwk..kwk./..k....k..
Cactus ....gg..../....gg..g./.g..gg..g./.g..gg..g./.g..ggggg./.gggggg.../....gg..../....gg..../oooooooooo/.oooooooo.
Whale ......b.b./.......b../.......b../b...bbbbb./bb.bbbbbbb/.bbbbbbkbb/.bbbbbbbbb/.bbbbbbwww/..bbbwwww./..........
Penguin ...kkkk.../..kkkkkk../..kwkkwk../..kkookk../.kkwwwwkk./kkwwwwwwkk/kkwwwwwwkk/.kwwwwwwk./..kwwwwk../..oo..oo..
Snail ..nnnn..../.nnyynn..g/nnynnynn.g/nynyynyn.g/nynynnyngg/nnyynnnngg/.nnnnnn.gg/..gggggggg/.ggggggggg/..........
Ice cream ...pppp.../..pppppp../.pppwpppp./.pppppppp./.nnnnnnnn./..oooooo../..oyooyo../...oooo.../...oyoo.../....oo....
Guitar .......kk./.......nn./......nn../.....nn.../..oonn..../.ooooo..../ookkoo..../ookkooo.../.ooooo..../..ooo.....
Robot ....rr..../..ssssss../..scsscs../..ssssss../..ssrrss../s..ssss..s/ssssssssss/s.scyyss.s/..ssssss../..ss..ss..
Bee ...cc.cc../..cccccc../...cccc.../.yykyykyy./yyykyykyyk/ykykyykyyk/yyykyykyyk/.yykyykyy./...k..k.../..........
Strawberry ...gg.g.../..gggggg../.rrggggrr./rrrrggrrrr/rryrrrryrr/rrrryrrrrr/.rrrrrryr./..ryrrrr../...rrrr.../....rr....
Lighthouse ....rr..../...yyyy.../...yyyy.../...rrrr.../...wwww.../...rrrr.../..wwwwww../..rrrrrr../.nnnnnnnn./bbbbbbbbbb`,
    15: `Dinosaur .........ggggg./........ggggggg/........ggkgggg/........ggggggg/........ggggg../g.......gggggg./g......ggggg.../gg...ggggggggg./gggggggggggg.g./ggggggggggg..../.gggggggggg..../..gggggggg...../...ggg.ggg...../...gg...gg...../...ggg..ggg....
Castle b.............b/bb...bb.bb...bb/bb...bbbbb...bb/s....b...b....s/s.s..s.s.s..s.s/sss..sssss..sss/sss..sssss..sss/sssssssssssssss/ssksssssssssks./sssssssssssssss/sssssnnnnnsssss/ssssnnnnnnnssss/ssssnnnnnnnssss/ssssnnnynnnssss/ssssnnnnnnnssss
Turtle ....ddddd....../...ddgdgddd..../..dgddgdddgd.../.dddgddddgddd../.dgdddgdddddd.g/ddddgdddgdddggg/dddddddddddggkg/ggggggggggggggg/.ggggggggggg.../.ggg...ggg...../.gg.....gg...../.gg.....gg...../.............../.............../...............
Teapot .......y......./.....bbbbb...../....bbbbbbb..../..bbbbbbbbbbb../b.bbbbbbbbbbbb./bbbbbwbbbwbb.bb/bbbbwwwbwwwb..b/.bbbbwbbbwbb..b/..bbbbbbbbbb.bb/..bbbwbbbwbbbb./..bbwwwbwwwb.../...bbwbbbwb..../....bbbbbbb..../.....bbbbb...../...............
Balloon ....rrrrrrr..../..rryyyryyyrr../.rryyyyryyyyrr./.rryyyyryyyyrr./rrryyyyryyyyrrr/rrryyyyryyyyrrr/rrryyyyryyyyrrr/.rryyyyryyyyrr./.rrryyyryyyrrr./..rrryyryyrrr../...rrrrrrrrr.../....n..n..n..../.....n.n.n...../.....nnnnn...../.....nnnnn.....
Elephant ...sssss......./..sssssssssss../.sspppssssssss./.spppppsssssss./sspppppssssssss/kspppppssssssss/ssspppssssssss./sssssssssssss../ss.ssssssssss../ss.ssss..ssss../ss.sss....sss../ss.sss....sss../.s.www....www../.ss............/...............
Astronaut ....wwwwwww..../...wwwwwwwww.../..wwbbbbbbbww../..wbbbbcbbbbw../..wbbbccbbbbw../..wwbbbbbbbww../...wwwwwwwww.../....wwwwwww..../..wwwwwwwwwww../.wwwwrwbwywwww./.ww.wwwwwww.ww./.ww.wwwwwww.ww./.....www.www.../....www...www../....sss...sss..
Pineapple ...g...g..gg.../...gg..g..g..../..g..ggggg..g../...ggggggggg.../.....ggggg...../....ooyoyoo..../...oyooyooyo.../...ooyoyoyoo.../...oyoyoyoyo.../...ooyoyoyoo.../...oyoyoyoyo.../...ooyoyoyoo.../...oyooyooyo.../....ooyoyoo..../.....ooooo.....
Digger ........yy...../.......yyyy..../......yy..yy.../.yyyy.yy...yy../.yccyyyy....yy./.yccyyy......yk/.yyyyyyy....kkk/.yyyyyyyy..kkkk/yyyyyyyyy.kkkkk/yyyyyyyyy.k.k.k/kkkkkkkkkk...../kksksksskk...../kkkkkkkkkk...../.kkkkkkkk....../nnnnnnnnnnnnnnn
Fox oo...........oo/ooo.........ooo/okoo.......ooko/okkoo.....ookko/ooooooooooooooo/ooooooooooooooo/ooookooooookooo/wooookooooooooo/wwooooooooooww./wwwwoooooowwww./.wwwwwookwwww../..wwwwwkkwww.../...wwwwwwww..../....wwwwww...../......ww.......`,
    20: `Steam train ..............ss..../............ssss..../..........ssss....../.........sss......../..........s........./.kkkkkk...kk......../..kcckk...kk......kk/..kcckk...kk......kk/..kcckk..kkkk.....kk/..kkkkkrrrrrrrrrrrk./..kkkkkrrrrrrrrrrrrk/..kkkkkrryyyyyyyyrrk/..kkkkkrrrrrrrrrrrrk/..kkkkkrrrrrrrrrrrrk/.kkkkkkkkkkkkkkkkkkk/..kkkkk.kkkk.kkkk.kk/.kkyykkkkyykkkyykkkk/.kkyykkkkyykkkyykkk./..kkkk..kkkk.kkkk.../nnnnnnnnnnnnnnnnnnnn
Palm island ......ggg..ggg....../....gggggggggggg..../...ggg.ggggggg.ggg../..gg..gggnngggg..gg./..g..gg..nn..ggg..g./.....g..nnn....gg.../........nn......g.../.......nnn........../.......nn.........../......nnn....yyy..../......nn....yyyyy.../......nn....yyyyy.../.....nnn....yyyyy.../.....nn......yyy..../...yyyyyyyy........./.yyyyyyyyyyyyyy...../yyyyyyyyyyyyyyyyyy../bbbbbbbbbbbbbbbbbbbb/bbbccbbbbbccbbbbccbb/bbbbbbbbbbbbbbbbbbbb
Sleeping dog ..................../..................../..................../....nnn............./...nnnnnnnn........./..nnnnnnnnnn......../.nnnnnnnnnnnn......./.nn.nnnnnnkknnnnn.../nnn.nnnnnnnnnnnnnnn./nnn.nnkkknnnnnnnnnn./nnn.nnnnnnnnnnnnnnnn/kknnnnnnnnnnnnnnnnnn/kknnnnnnnnnnnnnnnnnn/.nnnnnnnwnnnnnnnnnnn/..nnnnnwwnnnnnnnnnnn/...wwwwwnnnnnwnnnnnn/.nnnnnnnnnnnnnwnnnnn/rrrrrrrrrrrrrrrrrrrr/rryyrryyrryyrryyrryy/rrrrrrrrrrrrrrrrrrrr
Big parrot .......rrrrr......../.....rrrrrrrrr....../....rrrrrrrrrrr...../....rrwwrrrrrrr...../...yywkwrrrrrrrr..../..yyywwwrrrrrrrr..../..yy.rrrrrrrrrrr..../..y..rrrrrrrrrrrr.../.....rrrryyyrrrrr.../.....rrryyyybbrrr.../.....rrrryybbbbrr.../......rrrrgbbbbbr.../......rrrrggbbbbb.../nnnnn.rrrrggbbbbbnnn/nnnnnnnnnnnnnnnnnnnn/.......kk.kk.bbbb.../..............rbbb../..............rrbbb./...............rrbb./................rrb.
Moon and owl ........yyyyyy....../......yyyyyyyyyy..../.....yyyyyyyyyyyy.../....yyyyyyyyyyyyyy../...yyyyyyyyyyyyyyyy./...yyynyyyyyyynyyyy./..yyyynnnnnnnnnyyyyy/..yyyynwwnnnwwnyyyyy/..yyyynwkwnwkwnyyyyy/..yyyynwwnonwwnyyyyy/..yyyynnnnonnnnyyyyy/..yyyynnnwnwnnnyyyyy/...yyynnwnwnwnnyyyy./...yyynnnwnwnnnyyyy./....yynnwnwnwnnyyy../.....ynnnnnnnnnyy.../......ynnnnnnnyy..../nnnnnnnoonnnoonnnnnn/nnnnnnnnnnnnnnnnnnnn/......yynnnnnn......`
  };
  G.PP.PICTURES = {}; for (const n in P) G.PP.PICTURES[n] = P[n].split('\n').map(l => { const i = l.lastIndexOf(' '); return [l.slice(0, i), ...l.slice(i + 1).split('/')]; });
})(typeof self !== 'undefined' ? self : globalThis);
