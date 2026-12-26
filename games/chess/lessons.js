// The lessons. ✏️ EDIT: every step is one line:  kind | position (FEN) | goal | what the coach says | what he says when it's right
// go: collect the stars on these squares. do: play these moves (a / means both are fine; every second move is the other side's).
// tap: tap these squares. mate or queen: play it out against the computer, in at most this many moves.
// (tools: every step is checked by the chess brain, see the notes in learn.js)
const LESSONS = [
  ['The pieces', [
    ['Rook', `go | 8/8/8/8/8/8/8/R7 | a6 f6 | The rook moves in straight lines, as far as it likes. Collect the stars! | Easy, right?
go | 8/3P4/8/8/3R2P1/8/8/8 | g8 | It can't jump over other pieces. Find a way around. | Nice drive!`],
    ['Bishop', `go | 8/8/8/8/8/8/8/2B5 | g5 d8 | The bishop only moves slanted. Collect the stars! | Did you see? It never leaves its own color.
go | 8/8/8/8/8/4P3/8/2B5 | f4 | Your own pawn is in the way. Go around it. | Well done!`],
    ['Queen', `go | 8/8/8/8/8/8/8/3Q4 | d7 h3 a3 | The queen is the strongest: straight like a rook and slanted like a bishop. | She's everywhere!`],
    ['King', `go | 8/8/8/8/8/8/4K3/8 | d3 e4 | The king takes one small step, in any direction. | Step by step.
go | 8/8/8/8/8/2b5/8/6K1 | d1 | He may never step where he can be taken. The bishop looks along e1. Walk around that! | Safe and sound.`],
    ['Knight', `go | 8/8/8/8/8/8/8/1N6 | c3 e4 f6 | The knight goes two steps straight and one to the side, like an L. | That's the hardest piece, and you did it.
go | 8/8/8/8/3PPP2/3PNP2/3PPP2/8 | f5 g7 | And it's the only one that jumps over others! | Hop!
go | N7/8/8/8/8/8/8/8 | c7 d5 e3 f1 | Four stars, four jumps. | Knight master!`],
    ['Pawn', `go | 8/8/8/8/8/8/4P3/8 | e4 | A pawn walks forward, one step. From its first square it may take two. | Good start!
do | 8/8/8/3p4/4P3/8/8/8 w - - | exd5 | It walks straight, but it takes slanted. Take the black pawn. | Got it!
do | 8/P7/8/8/8/8/8/8 w - - | a8=Q | When a pawn gets to the far side, it turns into a queen. Go! | A new queen!`],
    ['Special moves', `do | 4k3/pppppppp/8/8/8/8/PPPPPPPP/4K2R w K - | O-O | Castling: the king jumps two squares to the rook, and the rook hops over him. Move your king two squares right. | Now he's safe behind his pawns.
do | r3k3/pppppppp/8/8/8/8/PPPPPPPP/R3K3 w Q - | O-O-O | It works on the other side too. | Great. You can only castle if neither piece has moved yet.
do | 4k3/8/8/3pP3/8/8/8/4K3 w - d6 | exd6 | Black's pawn just ran two steps, right past yours. You may still take it, as if it took only one step! | This rare trick is called "en passant".`],
  ]],
  ['Check and checkmate', [
    ['Out of check', `do | 6k1/5ppp/8/8/8/8/4q3/4K3 w - - | Kxe2 | Your king is in check! Way out one: take the attacker. | Yum, a queen.
do | 4r1k1/5ppp/8/8/8/8/3P1PPP/3QKB1R w - - | Be2 | Way out two: put something in between. Pick something cheap! | A good shield.
do | 3r2k1/5ppp/8/8/8/7P/5PP1/3r2K1 w - - | Kh2 | Way out three: run! | Phew.`],
    ['Checkmate', `do | 7k/8/5K2/8/8/8/8/6Q1 w - - | Qg7# | Checkmate: the king is in check and there is no way out. Your king can help the queen. | Checkmate! That's how you win.
do | 6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - | Rd8# | His own pawns lock the king in. Use that! | Mate on the last row. It happens a lot.
do | 6k1/R7/1R6/8/8/8/8/6K1 w - - | Rb8# | One rook closes a row, the other one gives check. | Like closing two doors.
do | 6rk/6pp/8/6N1/8/8/8/6K1 w - - | Nf7# | The king can't move at all. Who can jump over the wall? | Beautiful!
do | r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - | Qxf7# | The square f7 is weak: only the king guards it. | The famous four-move mate. Watch out for it yourself!`],
    ['Two rooks', `mate | 8/8/8/4k3/8/8/8/R5KR w - - | 14 | Mate with two rooks. Take turns: one rook guards a row, the other one checks on the next. Push him to the edge. | You closed all the doors!`],
  ]],
  ['Win pieces', [
    ['Free pieces', `tap | 6k1/2p2ppp/3b4/r2p4/4n3/8/5PPP/6K1 w - - | a5 | One black piece has no guard at all. Tap it. | Right! Always look for pieces without a guard.
do | 6k1/2p2ppp/3b4/r2p4/4n3/8/5PPP/4Q1K1 w - - | Qxa5 | Your queen can take two things. Which one is free? | A free rook. The knight had a guard.`],
    ['Fork', `do | q3k3/pp3ppp/8/3N4/8/8/PPP2PPP/6K1 w - - | Nc7+ Kd7 Nxa8 | One piece attacks two at once: that's a fork. Find the jump that hits king and queen. | The king had to move, and the queen was yours.
do | 6k1/5ppp/8/2n1b3/8/4P3/3P1PPP/6K1 w - - | d4 | Even a small pawn can do it. | Two pieces, and only one can run away.
do | 6k1/5pp1/7p/r7/8/8/5PPP/3Q2K1 w - - | Qd8+ Kh7 Qxa5 | The queen loves forks. Give check and look what else you attack. | A check and a free rook.`],
    ['Pin', `tap | 4k3/8/8/4n3/8/8/8/4R1K1 w - - | e5 | One black piece can't move, because the king is right behind it. Tap it. | That's a pin: the knight is stuck.
do | 4k3/ppp3pp/8/4q3/8/8/3B1PPP/R5K1 w - - | Re1 | Pin the queen to her king! | She can't leave the line. You win her for a rook.
do | 4k3/ppp2ppp/3p4/4n3/8/8/3P1PPP/4R1K1 w - - | d4/f4 | The knight is pinned. Attack it again, with something small. | It can't run, so it's lost.
do | 6k1/5pp1/6np/8/2B5/3Q4/5PPP/6K1 w - - | Qxg6 | The pawn on f7 looks like a guard, but your bishop pins it. | A pinned piece guards nothing!`],
    ['Skewer', `do | 8/8/8/q2k4/8/8/6PP/5R1K w - - | Rf5+ Kc4 Rxa5 | A skewer is a pin turned around: the big piece stands in front and has to go. | The king moved, the queen was gone.
do | r7/1k6/8/8/8/8/5P2/5BK1 w - - | Bg2+ Kb6 Bxa8 | Now with the bishop. Which slanted line has two black pieces on it? | Right through the king!`],
    ['Hidden attack', `do | 4k3/pp3ppp/1q6/4N3/8/8/5PPP/4R1K1 w - - | Nc4+ Kf8 Nxb6 | Your rook hides behind your knight. Move the knight, and the rook gives check. Where should the knight go? | Two attacks with one move!
do | 3q2k1/5ppp/8/8/8/3B4/5PPP/3R2K1 w - - | Bxh7+ Kxh7 Rxd8 | Your bishop stands in the way of your rook. Move it with check! | A queen for a bishop. Great trade.`],
    ['No more guards', `do | 2rr2k1/5ppp/8/8/8/8/3Q1PPP/3R2K1 w - - | Qxd8+ Rxd8 Rxd8# | The last row again. Count: you attack it twice, he guards it once. | You gave the queen and got the king.
do | 5rk1/5pp1/5n2/6B1/8/3Q4/2B2PPP/6K1 w - - | Bxf6 gxf6 Qh7# | You want mate on h7, but the knight guards it. So… | Take the guard away, then win.`],
  ]],
  ['The end of the game', [
    ['King and queen', `mate | 8/8/8/4k3/8/8/8/3QK3 w - - | 22 | Mate with the queen. Make his box smaller and smaller, then bring your king. Careful: he must always have a move, or it's a draw! | You can win any game that ends like this.`],
    ['King and rook', `mate | 4k3/8/3K4/8/8/8/8/7R w - - | 14 | Kings face to face, then the rook gives check from the side. | That's how it's done!
mate | 8/8/3k4/8/3K4/8/8/7R w - - | 30 | Now from the middle. The rook cuts him off, your king pushes him back, row by row. | Great patience! That's a real skill.`],
    ['King and pawn', `do | 8/8/4k3/8/8/4K3/4P3/8 w - - | Ke4 | Step right in front of the black king, one square between you. Now he has to step aside. | This is the most useful trick at the end of a game.
queen | 4k3/8/4K3/4P3/8/8/8/8 w - - | 12 | Bring the pawn home. First the king makes room, then the pawn walks. | A new queen, and the game is won.
do | 8/8/8/8/P4k2/8/8/K7 w - - | a5 | Can the black king catch your pawn? Draw a box from the pawn to the far side: he is outside of it. | Run! He is one step too late.
do | 8/8/8/8/p3K3/8/8/6k1 w - - | Kd3/Kd4 | Now you're the hunter. Step into the box. | You'll catch it just in time.`],
  ]],
  ['The start of the game', [
    ['Good first moves', `do | rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - | e4/d4 | Start in the middle. Send a middle pawn two steps. | Now your bishop and queen can breathe.
do | rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - | Nf3/Nc3 | Now a knight. Knights like to look at the middle. | A piece out, and it looks at the middle.
do | r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - | Bc4/Bb5 | Next: a bishop, so the way to castling is free. | Two pieces out in three moves.
do | r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - | O-O | And now bring your king to safety. | Middle, pieces, castle. That's the whole secret!`],
    ['Stop the quick mate', `do | r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - | g6/Qe7/Qf6 | You're Black. White wants to take on f7: checkmate! Stop it. | Danger over.
do | r1bqkbnr/pppp1p1p/2n3p1/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR b KQkq - | Nf6/Qf6 | The queen looks at f7 again. Close the line. | Your pieces come out, and the white queen only runs around.`],
  ]],
];
if (typeof module !== 'undefined') module.exports = LESSONS;
